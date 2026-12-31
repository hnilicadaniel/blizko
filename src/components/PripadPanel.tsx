import { useEffect, useMemo, useRef, useState } from 'react'
import './pripad.css'
import { bodWord } from '../lib/sk'
import {
  expertPripadAction,
  getPripadCase,
  getPripadHint,
  judgePripad,
  listPripadCases,
  type PripadCaseMeta,
  type PripadCaseView,
  type PripadJudgeResult,
} from '../lib/pripad'

/** Prípad večera — nový dizajn ako počítačová detektívna hra
 *  (31. 12. 2026, podľa schválenej grafiky): tmavá filmová scéna,
 *  herný HUD, mapa miesta, inventár dôkazov, výsluch s dabingom,
 *  nástenka s červenou niťou a jediné obvinenie.
 *  Vlajkový Expert prípad „Zmiznutý poklad krčmy“: tvrdý limit
 *  60 minút, 12 dôkazov, falošné stopy, presuny a analýzy stoja
 *  čas, kód skladu, konfrontácie a dabované výpovede (ElevenLabs,
 *  každý podozrivý vlastný hlas). Archív 50 prípadov beží v tom
 *  istom dizajne s hlasovým čítaním prehliadača.
 *  Prípady aj riešenia žijú len na serveri; panel ich sťahuje cez
 *  game-api s HMAC tokenom z PIN brány. */

const EXPERT_PORTRAITS = ['expert-marta', 'expert-denis', 'expert-jozef', 'expert-elena']
/** Miestnosti Expert mapy a dôkazy, ktoré sa v nich nájdu. */
const EXPERT_ROOMS = [
  { id: 'sala', label: 'Sála', x: 24, y: 34, evidence: [10] },
  { id: 'kancelaria', label: 'Kancelária', x: 76, y: 22, evidence: [0, 1, 5, 6, 8] },
  { id: 'chodba', label: 'Chodba', x: 52, y: 68, evidence: [3, 2] },
  { id: 'sklad', label: 'Sklad 🔒', x: 16, y: 84, evidence: [9] },
  { id: 'dvor', label: 'Zadný dvor', x: 79, y: 72, evidence: [7, 11] },
] as const
// Správne konfrontácie, kód skladu aj texty úloh Expert prípadu
// žijú len na serveri (pripadExpertAction) — v klientskom bundle
// by z nich šlo prečítať riešenie.

function speak(text: string, pitch = 1, onEnd?: () => void) {
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'sk-SK'
    u.rate = 0.95
    u.pitch = pitch
    const voices = window.speechSynthesis.getVoices()
    const sk = voices.find((v) => v.lang.toLowerCase().startsWith('sk'))
      ?? voices.find((v) => v.lang.toLowerCase().startsWith('cs'))
    if (sk) u.voice = sk
    if (onEnd) { u.onend = onEnd; u.onerror = onEnd }
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  } catch {
    onEnd?.()
  }
}

function stopSpeak() {
  try { window.speechSynthesis.cancel() } catch { /* ignore */ }
}

/** Obrázky a dabing ako base64 text v public/ (rovnaký vzor ako
 *  ostatné médiá — snapshot push binárky neberie). */
const mediaCache = new Map<string, Promise<string>>()
function mediaUrl(path: string, mime: string): Promise<string> {
  let hit = mediaCache.get(path)
  if (!hit) {
    hit = fetch(path)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text() })
      .then((t) => `data:${mime};base64,${t.trim()}`)
    hit.catch(() => mediaCache.delete(path))
    mediaCache.set(path, hit)
  }
  return hit
}

function ExhibitImage({ name, alt, className }: { name: string; alt: string; className?: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let alive = true
    mediaUrl(`/pripad-dokazy/${name}.b64.txt`, 'image/webp')
      .then((u) => { if (alive) setSrc(u) })
      .catch(() => { /* zostane tmavé pozadie */ })
    return () => { alive = false }
  }, [name])
  return src
    ? <img className={className ?? 'pripad-exhibit-img'} src={src} alt={alt} />
    : <span className="pripad-exhibit-loading">📷 Vyvolávam fotografiu…</span>
}

function fingerprintFor(text: string): string {
  const h = text.toLowerCase()
  if (/jazv/.test(h)) return 'expert-odtlacok'
  if (/lak|trbliet|šálk|tanier|pohár/.test(h)) return 'odtlacok-salka'
  if (/atrament|pečiat|líst|obálk|papier/.test(h)) return 'odtlacok-obalka'
  if (/rukavic/.test(h)) return 'odtlacok-rukavica'
  if (/skl|vitrín/.test(h)) return 'odtlacok-sklo'
  return 'odtlacok-trezor'
}

function labFor(text: string): string {
  const h = text.toLowerCase()
  if (/vlákn|bunda|údržb/.test(h)) return 'expert-lab'
  if (/atrament|papier|obálk|líst|etik|glazúr|pigment|lak|farba|lepidl/.test(h)) return 'lab-papier'
  if (/peľ|vosk|med|zemin|substrát|šupin|popol|múk|mak|kvasnic|kultúr|voda|bahno|olej|benzín|liek|čaj|víno|prášok|čistiac|eukalypt|chlórovan|živic/.test(h)) return 'lab-vlakna'
  if (/kvap|vzork|rozbor|analýz|teplot|zvuk|záznam systému|súbor/.test(h)) return 'lab-kvapalina'
  return 'lab-kov'
}

function Exhibit({ kind, icon, text, scene, expert }: { kind: string; icon: string; text: string; scene: string; expert?: boolean }) {
  if (kind === 'Odtlačok') {
    return (
      <div className="pripad-exhibit fingerprint">
        <ExhibitImage name={fingerprintFor(text)} alt="Makro fotografia odtlačku prsta" />
        <span className="pripad-exhibit-tag">odtlačok · zväčšené</span>
      </div>
    )
  }
  if (kind === 'Fotografia' || kind === 'Kamera' || kind === 'Dokument') {
    const img = expert && kind === 'Kamera' ? 'expert-scena' : scene
    return (
      <div className={`pripad-exhibit photo${kind === 'Kamera' ? ' camera' : ''}`}>
        <ExhibitImage name={img} alt={kind === 'Kamera' ? 'Záznam z kamery z miesta činu' : 'Fotografia z miesta činu'} />
        {kind === 'Kamera' && <>
          <span className="rec">● REC</span>
          <span className="camera-cam">CAM 01</span>
          <span className="camera-motion">POHYB</span>
        </>}
        <span className="pripad-exhibit-tag">{kind === 'Kamera' ? 'záznam z kamery' : kind === 'Dokument' ? 'dokument zo spisu' : 'fotografia zo spisu'}</span>
      </div>
    )
  }
  if (kind === 'Správy') {
    const quoted = text.match(/„([^“]{4,})“/)?.[1]
    return (
      <div className="pripad-exhibit chat">
        <div className="phone-frame">
          <div className="phone-head"><span>●</span> Zaistený telefón <small>správy</small></div>
          <div className="bubble in">{quoted ?? text}</div>
          <div className="bubble meta">doručené · bez odpovede</div>
        </div>
        <span className="pripad-exhibit-tag">správy z telefónu</span>
      </div>
    )
  }
  if (kind === 'Mapa') {
    return (
      <div className="pripad-exhibit photo">
        <ExhibitImage name="expert-mapa" alt="Mapa miesta činu" />
        <span className="pripad-exhibit-tag">mapa miesta</span>
      </div>
    )
  }
  if (kind === 'Časová os') {
    const events = [...text.matchAll(/(\d{1,2}:\d{2})\s*([^·;.]+)/g)].map((m) => [m[1], m[2].trim()] as const)
    return (
      <div className="pripad-exhibit timeline">
        {events.length >= 2 ? (
          <ol className="timeline-list">
            {events.map(([t, what]) => <li key={t + what}><strong>{t}</strong><span>{what}</span></li>)}
          </ol>
        ) : <p className="timeline-note">{text}</p>}
        <span className="pripad-exhibit-tag">časová os udalostí</span>
      </div>
    )
  }
  if (kind === 'Laboratórium') {
    return (
      <div className="pripad-exhibit photo lab-photo">
        <ExhibitImage name={labFor(text)} alt="Fotografia laboratórneho rozboru dôkazu" />
        <span className="pripad-exhibit-tag">laboratórny rozbor</span>
      </div>
    )
  }
  return (
    <div className="pripad-exhibit lab" aria-hidden="true">
      <span className="pripad-exhibit-icon">{icon}</span>
      <span className="lab-lines"><i /><i /><i /></span>
      <span className="pripad-exhibit-tag">laboratórna správa</span>
    </div>
  )
}

function SuspectFace({ name, index, expert, big }: { name: string; index: number; expert?: boolean; big?: boolean }) {
  if (expert && EXPERT_PORTRAITS[index]) {
    return (
      <span className={`suspect-photo${big ? ' big' : ''}`} aria-hidden="true">
        <ExhibitImage name={EXPERT_PORTRAITS[index]} alt="" className="suspect-photo-img" />
      </span>
    )
  }
  const clean = name.split('–')[0].trim()
  const initials = clean.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span className={`suspect-face hue-${index % 4}${big ? ' big' : ''}`} aria-hidden="true">
      <span className="suspect-silhouette" />
      <span className="suspect-initials">{initials}</span>
    </span>
  )
}

function defaultDetectiveName(): string {
  try {
    const raw = localStorage.getItem('blizko-profile')
    const name = raw ? (JSON.parse(raw) as { name?: string }).name : null
    return (name ?? '').trim() || (localStorage.getItem('blizko-last-name') ?? '').trim() || 'Detektív'
  } catch {
    return 'Detektív'
  }
}

type Tab = 'scena' | 'mapa' | 'dokazy' | 'vypovede' | 'nastenka' | 'zapisnik' | 'obvinit'

export default function PripadPanel({ token, onTokenExpired }: {
  token: string
  onTokenExpired: () => void
}) {
  const [names, setNames] = useState(defaultDetectiveName)
  const [minutes, setMinutes] = useState(60)
  const [difficulty, setDifficulty] = useState<'ľahká' | 'stredná' | 'ťažká'>('stredná')
  const [cases, setCases] = useState<PripadCaseMeta[] | null>(null)
  const [listError, setListError] = useState('')
  const [listReload, setListReload] = useState(0)
  const [caseIdx, setCaseIdx] = useState<number | null>(null)
  const [caseData, setCaseData] = useState<PripadCaseView | null>(null)
  const [loadingCase, setLoadingCase] = useState<number | null>(null)
  const [caseError, setCaseError] = useState('')
  const [tab, setTab] = useState<Tab>('scena')
  const [opened, setOpened] = useState<Set<number>>(new Set())
  const [pinned, setPinned] = useState<Set<number>>(new Set())
  const [notes, setNotes] = useState('')
  const [hints, setHints] = useState<string[]>([])
  const [hintBusy, setHintBusy] = useState(false)
  const [hintError, setHintError] = useState('')
  const [left, setLeft] = useState(0)
  const [paused, setPaused] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [choice, setChoice] = useState({ culprit: '', method: '', motive: '', place: '', time: '' })
  const [result, setResult] = useState<null | { score: number; verdict: PripadJudgeResult }>(null)
  const [judgeBusy, setJudgeBusy] = useState(false)
  const [judgeError, setJudgeError] = useState('')
  const [playing, setPlaying] = useState<string | null>(null)
  const [showText, setShowText] = useState<Set<number>>(new Set())
  const [asked, setAsked] = useState<Set<number>>(new Set())
  const [trust, setTrust] = useState<Record<number, 'verim' | 'neverim'>>({})
  const [evFilter, setEvFilter] = useState<'vsetky' | 'otvorene' | 'pripnute'>('vsetky')
  const [caseQuery, setCaseQuery] = useState('')
  const [zoom, setZoom] = useState<number | null>(null)
  const [ownRows, setOwnRows] = useState<{ time: string; what: string }[]>([])
  const [ownTime, setOwnTime] = useState('')
  const [ownWhat, setOwnWhat] = useState('')
  // Expert mechaniky
  const [room, setRoom] = useState<string>('kancelaria')
  const [codeInput, setCodeInput] = useState('')
  const [codeSolved, setCodeSolved] = useState(false)
  const [labDone, setLabDone] = useState(false)
  const [phoneDone, setPhoneDone] = useState(false)
  const [confronted, setConfronted] = useState<Set<number>>(new Set())
  /** Expert doplňujúce odpovede zo servera podľa podozrivého. */
  const [expertAnswers, setExpertAnswers] = useState<Record<number, string>>({})
  const [actionBusy, setActionBusy] = useState(false)
  const [dialogue, setDialogue] = useState('')
  const [penalties, setPenalties] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const players = useMemo(
    () => names.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
    [names],
  )
  const c = caseData
  const expert = c?.expert === true
  const totalMinutes = expert ? 60 : minutes
  const hintCost = expert ? 5 : difficulty === 'ľahká' ? 3 : difficulty === 'ťažká' ? 8 : 5
  const keyFound = result ? result.verdict.key.filter((i) => opened.has(i)).length : null
  const expertMeta = cases?.find((k) => k.expert)
  const archiveCases = (cases ?? []).filter((k) => !k.expert)

  const onTokenExpiredRef = useRef(onTokenExpired)
  onTokenExpiredRef.current = onTokenExpired
  const fail = (e: unknown, setError: (msg: string) => void) => {
    const msg = e instanceof Error ? e.message : 'Niečo sa pokazilo — skús to znova.'
    if (msg.includes('vypršal')) onTokenExpiredRef.current()
    else setError(msg)
  }

  useEffect(() => {
    let alive = true
    setListError('')
    listPripadCases(token)
      .then((cs) => { if (alive) setCases(cs) })
      .catch((e) => { if (alive) fail(e, setListError) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, listReload])

  useEffect(() => {
    if (!c || paused || result || timedOut) return
    const id = window.setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id)
          if (c.expert) setTimedOut(true)
          else setTab('obvinit')
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [c, paused, result, timedOut])

  useEffect(() => () => {
    stopSpeak()
    audioRef.current?.pause()
  }, [])

  /** Strhne čas za akciu (Expert režim) a ukáže hlášku v dialógu. */
  const spendTime = (mins: number, msg: string) => {
    setLeft((s) => Math.max(0, s - mins * 60))
    setPenalties((p) => p + mins)
    setDialogue(`${msg} (−${mins} min)`)
  }

  /** Dabovaný klip z public/pripad-dabing; pri chybe číta prehliadač. */
  const playClip = async (clip: string, fallbackText: string, pitch = 1) => {
    stopSpeak()
    audioRef.current?.pause()
    setPlaying(clip)
    try {
      const url = await mediaUrl(`/pripad-dabing/${clip}.b64.txt?v=3`, 'audio/mpeg')
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => setPlaying(null)
      audio.onerror = () => { setPlaying(null); speak(fallbackText, pitch) }
      await audio.play()
    } catch {
      setPlaying(null)
      speak(fallbackText, pitch)
    }
  }

  const stopAudio = () => {
    stopSpeak()
    audioRef.current?.pause()
    setPlaying(null)
  }

  const start = async (i: number) => {
    if (loadingCase !== null) return
    setLoadingCase(i)
    setCaseError('')
    try {
      const data = await getPripadCase(token, i)
      setCaseData(data)
      setCaseIdx(i)
      setTab('scena')
      setOpened(!data.expert && difficulty === 'ľahká' ? new Set([0, 7]) : new Set())
      setPinned(new Set())
      setPlaying(null)
      setShowText(new Set())
      setAsked(new Set())
      setTrust({})
      setEvFilter('vsetky')
      setOwnRows([]); setOwnTime(''); setOwnWhat('')
      setNotes('')
      setHints([])
      setHintError('')
      setLeft((data.expert ? 60 : minutes) * 60)
      setPaused(false)
      setTimedOut(false)
      setChoice({ culprit: '', method: '', motive: '', place: '', time: '' })
      setResult(null)
      setJudgeError('')
      setRoom('kancelaria')
      setCodeInput('')
      setCodeSolved(false)
      setLabDone(false)
      setPhoneDone(false)
      setConfronted(new Set())
      setExpertAnswers({})
      setPenalties(0)
      setDialogue(data.intro)
      if (data.expert) void playClip('expert-intro', data.intro)
      else speak(`Prípad večera. ${data.title}. ${data.intro}`)
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      setLoadingCase(null)
    }
  }

  const closeCase = () => {
    setCaseIdx(null)
    setCaseData(null)
    setResult(null)
    setHints([])
    setTimedOut(false)
    stopAudio()
  }

  const openHint = async () => {
    if (!c || caseIdx === null || hintBusy || hints.length >= c.hintCount) return
    setHintBusy(true)
    setHintError('')
    try {
      const hintText = await getPripadHint(token, caseIdx, hints.length + 1)
      setHints((h) => [...h, hintText])
      if (expert) spendTime(5, 'Nápoveda z centrály.')
    } catch (e) {
      fail(e, setHintError)
    } finally {
      setHintBusy(false)
    }
  }

  const accuse = async () => {
    if (!c || caseIdx === null || judgeBusy || timedOut) return
    setJudgeBusy(true)
    setJudgeError('')
    try {
      const verdict = await judgePripad(token, caseIdx, choice)
      const speed = Math.round((expert ? 10 : 20) * (left / (totalMinutes * 60)))
      const score = Math.min(100, Math.max(0, verdict.baseScore + speed - (expert ? 0 : hints.length * hintCost)))
      setResult({ score, verdict })
      stopAudio()
      speak(score >= 80 ? 'Výborne, prípad je vyriešený.' : 'Obvinenie je podané. Pozrite si odhalenie prípadu.')
    } catch (e) {
      fail(e, setJudgeError)
    } finally {
      setJudgeBusy(false)
    }
  }

  /** Expert: dôkaz zamknutý za kódom skladu / laboratórnou analýzou. */
  const evidenceLocked = (i: number): string | null => {
    if (!c) return null
    if (expert) {
      if (i === 9 && !codeSolved) return '🔒 Sklad je zamknutý na kód. Indícia ku kódu je v kancelárii na stene, kód zadáte na mape v sklade.'
      if (i === 4 && !labDone) return '🔒 Laboratórna analýza vlákien ešte nebežala. Spustite ju v záložke Dôkazy (−5 min).'
      return null
    }
    if (difficulty === 'ťažká' && c.evidence[i].kind === 'Laboratórium' && opened.size < 4 && !opened.has(i)) {
      return '🔒 Laboratórium: najprv otvorte 4 dôkazy'
    }
    return null
  }

  const openEvidence = (i: number, free = false) => {
    if (!c || opened.has(i)) return
    const lock = evidenceLocked(i)
    if (lock) { setDialogue(lock); return }
    setOpened((o) => new Set(o).add(i))
    // Expert: preskúmanie dôkazu stojí minútu, nech sa neoplatí
    // otvárať všetko naslepo. Úlohy (lab/sklad) majú vlastnú cenu.
    if (expert && !free) spendTime(1, c.evidence[i].text)
    else setDialogue(c.evidence[i].text)
  }

  const moveRoom = (id: string) => {
    if (id === room) return
    setRoom(id)
    const r = EXPERT_ROOMS.find((x) => x.id === id)
    spendTime(2, `Presun: ${r?.label.replace(' 🔒', '') ?? id}.`)
  }

  const tryCode = async () => {
    if (actionBusy) return
    setActionBusy(true)
    try {
      const r = await expertPripadAction(token, 'code', codeInput.trim())
      if (r.ok) {
        setCodeSolved(true)
        setOpened((o) => new Set(o).add(9))
        setDialogue(`${r.text} ${c?.evidence[9].text ?? ''}`)
      } else {
        setCodeInput('')
        spendTime(5, r.text)
      }
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      setActionBusy(false)
    }
  }

  /** Expert úloha zo servera: laboratórium / obnovenie správy. */
  const expertTask = async (action: 'lab' | 'phone') => {
    if (actionBusy) return
    setActionBusy(true)
    try {
      const r = await expertPripadAction(token, action)
      if (action === 'lab') {
        setLabDone(true)
        setOpened((o) => new Set(o).add(4))
      } else {
        setPhoneDone(true)
      }
      spendTime(5, r.text)
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      setActionBusy(false)
    }
  }

  /** Doplňujúca otázka: Expert odpoveď vydá server (−2 min),
   *  páchateľ bez konfrontácie uhýba. Archív ako doteraz. */
  const askFollowup = async (i: number) => {
    if (!c || asked.has(i) || actionBusy) return
    if (!expert) {
      setAsked((a) => new Set(a).add(i))
      return
    }
    setActionBusy(true)
    try {
      const r = await expertPripadAction(token, 'followup', i)
      setAsked((a) => new Set(a).add(i))
      setExpertAnswers((m) => ({ ...m, [i]: r.text }))
      spendTime(2, r.text)
      if (r.clip) void playClip(r.clip, r.text, [1.05, 1.15, 0.85, 1.1][i])
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      setActionBusy(false)
    }
  }

  const confront = async (suspect: number, evIdx: number) => {
    if (!c || actionBusy) return
    setActionBusy(true)
    try {
      const r = await expertPripadAction(token, 'confront', suspect, evIdx)
      if (r.ok) {
        setConfronted((s) => new Set(s).add(suspect))
        setAsked((a) => new Set(a).add(suspect))
        setExpertAnswers((m) => ({ ...m, [suspect]: r.text }))
        setTrust((t) => ({ ...t, [suspect]: 'neverim' }))
        setDialogue(`Konfrontácia zabrala. ${c.suspects[suspect].split('–')[0].trim()} mení výpoveď: ${r.text}`)
        if (r.clip) void playClip(r.clip, r.text, [1.05, 1.15, 0.85, 1.1][suspect])
      } else {
        spendTime(3, r.text)
      }
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      setActionBusy(false)
    }
  }

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const allPartsOk = result?.verdict.parts.every((p) => p.ok) ?? false
  const culpritOk = result?.verdict.parts[0]?.ok ?? false
  const grade = !result ? ''
    : expert
      ? allPartsOk && hints.length === 0 && left >= 20 * 60 ? 'S'
        : allPartsOk ? 'A'
        : culpritOk && result.score >= 70 ? 'B'
        : result.score >= 50 ? 'C' : 'F'
      : result.score >= 95 ? 'S' : result.score >= 85 ? 'A' : result.score >= 70 ? 'B' : result.score >= 50 ? 'C' : 'F'
  const objective = !c ? ''
    : result ? 'Prípad uzavretý.'
    : opened.size === 0 ? 'Preskúmajte miesto činu a otvorte prvý dôkaz.'
    : expert && !codeSolved ? 'Nájdite kód skladu a otvorte ho. Indícia je v kancelárii.'
    : expert && confronted.size === 0 ? 'Konfrontujte podozrivého s dôkazom, ktorý mu nesedí.'
    : opened.size < c.evidence.length ? 'Zbierajte dôkazy, vypočúvajte a spájajte ich na nástenke.'
    : 'Máte všetky dôkazy. Podajte jediné obvinenie.'

  if (!c) {
    return (
      <section className="pripad-panel">
        <div className="pripad-hero">
          <ExhibitImage name="expert-scena" alt="" className="pripad-hero-img" />
          <div className="pripad-hero-shade" />
          <div className="pripad-hero-text">
            <p className="pripad-kicker">EXPERT PRÍPAD · DABING · 60:00</p>
            <h2>Zmiznutý poklad krčmy</h2>
            <p>Trezor je prázdny, zámok neporušený a jeden zo štyroch ľudí klame. Len tí najlepší to stihnú za 60 minút. Jedno obvinenie, žiadny druhý pokus.</p>
            <div className="pripad-hero-meta">
              <span>👥 1–10 hráčov</span><span>⏱️ tvrdý limit 60 min</span><span>🔎 12 dôkazov</span><span>🎙️ dabované výpovede</span>
            </div>
            <button
              type="button"
              className="btn pripad-start"
              disabled={!expertMeta || loadingCase !== null}
              aria-busy={expertMeta !== undefined && loadingCase === expertMeta.index}
              onClick={() => expertMeta && void start(expertMeta.index)}
            >
              {loadingCase !== null && expertMeta && loadingCase === expertMeta.index ? 'Otváram prípad…' : '▶ Začať Expert prípad'}
            </button>
            {listError && (
              <p className="pripad-alert" role="alert">
                {listError}{' '}
                <button type="button" className="btn ghost small" onClick={() => setListReload((r) => r + 1)}>Skúsiť znova</button>
              </p>
            )}
            {!cases && !listError && <p className="pripad-muted"><span className="spinner" aria-hidden="true" /> Načítavam spisy zo servera…</p>}
          </div>
        </div>

        <label className="pripad-field">
          Hráči (mená oddelené čiarkou, max 10)
          <input value={names} onChange={(e) => setNames(e.target.value)} maxLength={200} />
        </label>

        <h3 className="pripad-archive-title">Archív prípadov</h3>
        <p className="pripad-muted">50 prípadov v novom dizajne. Pri archíve si volíte dĺžku a obtiažnosť.</p>
        <div className="pripad-settings">
          <div>
            <p className="label">Dĺžka vyšetrovania</p>
            <div className="pills">
              {[30, 60, 90].map((m) => (
                <button key={m} type="button" className={`pill${minutes === m ? ' active' : ''}`} onClick={() => setMinutes(m)}>
                  {m} minút
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Obtiažnosť</p>
            <div className="pills">
              {(['ľahká', 'stredná', 'ťažká'] as const).map((d) => (
                <button key={d} type="button" className={`pill${difficulty === d ? ' active' : ''}`} onClick={() => setDifficulty(d)}>
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
        <label className="pripad-field">
          Hľadať prípad
          <input value={caseQuery} onChange={(e) => setCaseQuery(e.target.value)} placeholder="napr. hotel, vlak, trofej…" maxLength={80} />
        </label>
        {caseError && <p className="pripad-alert" role="alert">{caseError}</p>}
        <div className="pripad-cases">
          {archiveCases
            .filter((k) => !caseQuery.trim() || `${k.title} ${k.intro}`.toLocaleLowerCase('sk').includes(caseQuery.trim().toLocaleLowerCase('sk')))
            .map((k) => (
              <button key={k.index} type="button" className="pripad-case" disabled={loadingCase !== null} aria-busy={loadingCase === k.index} onClick={() => void start(k.index)}>
                <span className="case-photo"><ExhibitImage name={k.scene} alt="" /></span>
                <span className="case-body">
                  <span className="case-no">SPIS č. {String(k.index + 1).padStart(2, '0')}{k.premium ? ' · ⭐ PRÉMIOVÝ' : ''}</span>
                  <strong>{k.title}</strong>
                  <small>{k.intro}</small>
                  <span className="case-meta"><span>👥 1–10</span><span>🔎 8 dôkazov</span><span>🎙️ 4 výpovede</span></span>
                  {loadingCase === k.index && <span className="pripad-muted small">Otváram spis…</span>}
                </span>
              </button>
            ))}
        </div>
        <p className="pripad-muted small">Testovacia verzia je zadarmo vrátane prémiových prípadov.</p>
      </section>
    )
  }

  const roomDef = EXPERT_ROOMS.find((r) => r.id === room)

  return (
    <section className="pripad-panel in-game">
      <header className="pripad-hud">
        <div className="hud-title">
          <span className="hud-kicker">{expert ? 'EXPERT PRÍPAD' : `SPIS č. ${String((caseIdx ?? 0) + 1).padStart(2, '0')}`}</span>
          <strong>{c.title}</strong>
        </div>
        <div className="hud-stats">
          <span className={left < 300 ? 'hud-timer low' : 'hud-timer'}>⏱️ {mm}:{ss}</span>
          <span>🔎 {opened.size}/{c.evidence.length}</span>
          <span>🗝️ {keyFound ?? '?'}/{c.keyCount}</span>
          <span>👥 {players.length || 1}</span>
        </div>
        <div className="hud-actions">
          {!expert && (
            <button type="button" className="btn ghost small" onClick={() => setPaused((p) => !p)}>
              {paused ? '▶️ Pokračovať' : '☕ Prestávka'}
            </button>
          )}
          <button type="button" className="btn ghost small" onClick={closeCase}>← Spisy</button>
        </div>
      </header>
      <p className="hud-objective">🎯 {objective}</p>
      {paused && <p className="pripad-alert">☕ Prestávka – časomiera stojí.</p>}
      {timedOut && !result && (
        <div className="pripad-timeout" role="alert">
          <h3>⏰ Čas vypršal</h3>
          <p>60 minút je preč a obvinenie nepadlo. Páchateľ medzitým zmizol aj s peniazmi. Expert prípad zvládnu len tí najlepší — skúste to znova a šetrite čas na presunoch a analýzach.</p>
          <button type="button" className="btn pripad-start" onClick={() => caseIdx !== null && void start(caseIdx)}>↻ Skúsiť znova</button>
          <button type="button" className="btn ghost" onClick={closeCase}>← Spisy</button>
        </div>
      )}

      <nav className="pripad-tabs" aria-label="Vyšetrovanie">
        {([
          ['scena', '🎬 Scéna'],
          ...(expert ? [['mapa', '🗺️ Mapa'] as const] : []),
          ['dokazy', '🔎 Dôkazy'],
          ['vypovede', '🎙️ Výsluch'],
          ['nastenka', '📌 Nástenka'],
          ['zapisnik', '📓 Zápisník'],
          ['obvinit', '⚖️ Obviniť'],
        ] as [Tab, string][]).map(([t, label]) => (
          <button key={t} type="button" className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{label}</button>
        ))}
      </nav>

      {tab === 'scena' && (
        <div className="pripad-scene-wrap">
          <div className="pripad-scene">
            <ExhibitImage name={c.scene} alt="Miesto činu" className="pripad-scene-img" />
            {(expert
              ? [
                { i: 0, x: 78, y: 42, label: 'Trezor' },
                { i: 2, x: 52, y: 24, label: 'Kamera' },
                { i: 5, x: 38, y: 58, label: 'Účtovná kniha' },
                { i: 6, x: 62, y: 66, label: 'Telefón' },
                { i: 8, x: 22, y: 30, label: 'Kalendár' },
              ]
              : c.evidence.slice(0, 5).map((e, i) => ({ i, x: 18 + i * 16, y: 30 + (i % 3) * 18, label: e.kind }))
            ).map((h) => (
              <button
                key={h.i}
                type="button"
                className={`scene-hotspot${opened.has(h.i) ? ' found' : ''}`}
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
                aria-label={`Preskúmať: ${h.label}`}
                onClick={() => { openEvidence(h.i); setTab('dokazy') }}
              >
                <span className="hotspot-dot" />
                <span className="hotspot-label">{h.label}</span>
              </button>
            ))}
          </div>
          <div className="pripad-dialogue">
            <span className="dialogue-who">🕵️ Detektív</span>
            <p>{dialogue || c.intro}</p>
            <div className="pripad-actions">
              {expert && (
                playing === 'expert-intro'
                  ? <button type="button" className="btn ghost small" onClick={stopAudio}>⏹️ Zastaviť dabing</button>
                  : <button type="button" className="btn ghost small" onClick={() => void playClip('expert-intro', c.intro)}>▶️ Prehrať úvod (dabing)</button>
              )}
              <button type="button" className="btn ghost small" onClick={() => setTab(expert ? 'mapa' : 'dokazy')}>
                {expert ? '🗺️ Otvoriť mapu' : '🔎 Otvoriť dôkazy'}
              </button>
            </div>
          </div>
          <p className="label">Podozriví</p>
          <div className="pripad-suspects">
            {c.suspects.map((s, i) => {
              const [person, role] = s.split('–').map((x) => x.trim())
              return (
                <button key={s} type="button" className={`pripad-suspect${trust[i] === 'neverim' ? ' doubted' : ''}`} onClick={() => setTab('vypovede')}>
                  <SuspectFace name={s} index={i} expert={expert} big />
                  <strong>{person}</strong>
                  <small>{role}</small>
                  <span>{trust[i] === 'neverim' ? '🚩 neveríte' : trust[i] === 'verim' ? '✅ veríte' : '❔ bez názoru'}</span>
                </button>
              )
            })}
          </div>
          <div className="pripad-hintbox">
            <button
              type="button"
              className="btn ghost"
              disabled={hintBusy || hints.length >= c.hintCount}
              onClick={() => void openHint()}
            >
              💡 Nápoveda z centrály ({hints.length}/{c.hintCount}){expert ? ' · −5 min' : ` · −${hintCost} ${bodWord(hintCost)}`}
            </button>
            {hintError && <p className="pripad-alert" role="alert">{hintError}</p>}
            {hints.map((h) => <p key={h} className="hint-letter">💡 {h}</p>)}
          </div>
        </div>
      )}

      {tab === 'mapa' && expert && (
        <div>
          <div className="pripad-map">
            <ExhibitImage name="expert-mapa" alt="Mapa krčmy" className="pripad-map-img" />
            {EXPERT_ROOMS.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`map-room${room === r.id ? ' here' : ''}`}
                style={{ left: `${r.x}%`, top: `${r.y}%` }}
                onClick={() => moveRoom(r.id)}
              >
                {room === r.id ? '📍 ' : ''}{r.label}
              </button>
            ))}
          </div>
          <p className="pripad-muted small">Každý presun medzi miestnosťami stojí 2 minúty. Ste v miestnosti: <strong>{roomDef?.label.replace(' 🔒', '')}</strong>.</p>
          {dialogue && <div className="pripad-dialogue"><span className="dialogue-who">🕵️ Detektív</span><p>{dialogue}</p></div>}
          {room === 'sklad' && !codeSolved && (
            <div className="pripad-codebox">
              <p>🔒 <strong>Sklad je zamknutý na štvorciferný kód.</strong> Indícia je v kancelárii na stene. Zlý kód stojí 5 minút.</p>
              <div className="code-row">
                <input
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  inputMode="numeric"
                  placeholder="••••"
                  aria-label="Kód skladu"
                />
                <button type="button" className="btn pripad-start" disabled={codeInput.length !== 4 || actionBusy} onClick={() => void tryCode()}>Odomknúť</button>
              </div>
            </div>
          )}
          <p className="label">Dôkazy v tejto miestnosti</p>
          <div className="room-evidence">
            {(roomDef?.evidence ?? []).map((i) => (
              <button key={i} type="button" className="btn ghost" onClick={() => { openEvidence(i); setTab('dokazy') }}>
                {opened.has(i) ? '✅' : '🔎'} {c.evidence[i].icon} {c.evidence[i].kind}
              </button>
            ))}
            {(roomDef?.evidence.length ?? 0) === 0 && <p className="pripad-muted">Tu nič nie je. Presuňte sa ďalej.</p>}
          </div>
        </div>
      )}

      {tab === 'dokazy' && (
        <div>
          <div className="pripad-progress" role="progressbar" aria-valuenow={opened.size} aria-valuemax={c.evidence.length}>
            <span style={{ width: `${(opened.size / c.evidence.length) * 100}%` }} />
          </div>
          <p className="pripad-muted small">Otvorené dôkazy {opened.size}/{c.evidence.length} · kľúčové nájdené {keyFound ?? '?'}/{c.keyCount}{expert ? ` · otvorenie dôkazu −1 min` : ''}{expert && penalties > 0 ? ` · stratený čas ${penalties} min` : ''}</p>
          {expert && (
            <div className="pripad-actions">
              <button
                type="button"
                className="btn ghost small"
                disabled={labDone || !opened.has(1) || actionBusy}
                onClick={() => void expertTask('lab')}
              >
                🧪 Laboratórna analýza (−5 min){labDone ? ' ✅' : !opened.has(1) ? ' · najprv odtlačok' : ''}
              </button>
              <button
                type="button"
                className="btn ghost small"
                disabled={phoneDone || !opened.has(6) || actionBusy}
                onClick={() => void expertTask('phone')}
              >
                📱 Obnoviť zmazanú správu (−5 min){phoneDone ? ' ✅' : !opened.has(6) ? ' · najprv telefón' : ''}
              </button>
            </div>
          )}
          {dialogue && <div className="pripad-dialogue"><span className="dialogue-who">🕵️ Detektív</span><p>{dialogue}</p></div>}
          <div className="pills">
            {([['vsetky', 'Všetky'], ['otvorene', 'Otvorené'], ['pripnute', '📌 Pripnuté']] as const).map(([f, label]) => (
              <button key={f} type="button" className={`pill${evFilter === f ? ' active' : ''}`} onClick={() => setEvFilter(f)}>{label}</button>
            ))}
          </div>
          <div className="pripad-evidence">
            {c.evidence.map((e, i) => {
              if (evFilter === 'otvorene' && !opened.has(i)) return null
              if (evFilter === 'pripnute' && !pinned.has(i)) return null
              const lock = evidenceLocked(i)
              const owner = players.length ? players[i % players.length] : 'detektív'
              return (
                <article key={`${e.kind}-${i}`} className="pripad-card">
                  <header><span>{e.icon} D-{String(i + 1).padStart(2, '0')} · {e.kind}</span><small>u hráča: {owner}</small></header>
                  {opened.has(i) ? (
                    <>
                      <button type="button" className="exhibit-zoom" onClick={() => setZoom(i)} aria-label={`Zväčšiť dôkaz ${e.kind}`}>
                        <Exhibit kind={e.kind} icon={e.icon} text={e.text} scene={c.scene} expert={expert} />
                        <span className="zoom-hint">🔍 ťukni pre zväčšenie</span>
                      </button>
                      <p>{e.text}</p>
                      <button
                        type="button"
                        className="btn ghost small"
                        onClick={() => setPinned((p) => { const n = new Set(p); if (n.has(i)) n.delete(i); else n.add(i); return n })}
                      >
                        {pinned.has(i) ? '📌 Odopnúť z nástenky' : '📌 Pripnúť na nástenku'}
                      </button>
                    </>
                  ) : (
                    <button type="button" className="sealed-evidence" onClick={() => openEvidence(i)}>
                      <span className="sealed-stamp">{lock ? 'ZAMKNUTÉ' : 'ZAPEČATENÉ'}</span>
                      <span>{lock ?? 'Otvoriť dôkaz'}</span>
                      <small>D-{String(i + 1).padStart(2, '0')} · {e.kind} · u hráča: {owner}</small>
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'vypovede' && (
        <div>
          <p className="pripad-muted">
            {expert
              ? 'Výsluch s dabingom — každý podozrivý má vlastný hlas. Doplňujúca otázka stojí 2 minúty, konfrontácia so správnym dôkazom zlomí klamára, zlá stojí 3 minúty.'
              : 'Vypočúvanie podozrivých. Pýtajte sa doplňujúce otázky a rozhodnite, komu veriť. Jedna výpoveď klame.'}
          </p>
          {dialogue && <div className="pripad-dialogue"><span className="dialogue-who">🕵️ Detektív</span><p>{dialogue}</p></div>}
          {c.statements.map((s, i) => {
            const clip = `expert-vypoved-${i}`
            const qClip = `expert-otazka-${i}`
            return (
              <article key={s} className={`pripad-card interrogation${trust[i] === 'neverim' ? ' doubted' : ''}`}>
                <div className="interrogation-main">
                  <SuspectFace name={c.suspects[i]} index={i} expert={expert} big />
                  <div className="interrogation-body">
                    <header className="statement-head">
                      <span>🎙️ {c.suspects[i]}</span>
                      {(playing === clip || playing === qClip) && <span className="pripad-rec">● PREHRÁVA</span>}
                    </header>
                    <div className={`pripad-wave${playing === clip || playing === qClip ? ' playing' : ''}`} aria-hidden="true">
                      {[38, 72, 50, 92, 64, 34, 84, 46, 66, 98, 40, 74, 52, 88, 60, 36, 70, 48, 94, 58, 42, 80, 54, 68].map((h, j) => <span key={j} style={{ height: `${h}%`, animationDelay: `${j * 0.07}s` }} />)}
                    </div>
                    {(expert || difficulty !== 'ťažká' || showText.has(i)) && <p>{s}</p>}
                    <div className="pripad-actions">
                      {playing === clip ? (
                        <button type="button" className="btn ghost small" onClick={stopAudio}>⏹️ Zastaviť</button>
                      ) : (
                        <button
                          type="button"
                          className="btn ghost small"
                          onClick={() => expert ? void playClip(clip, s, [1.05, 1.15, 0.85, 1.1][i]) : (setPlaying(clip), speak(s, [0.85, 1.15, 0.95, 1.05][i % 4], () => setPlaying(null)))}
                        >
                          ▶️ {expert ? 'Prehrať dabing' : 'Prehrať audiozáznam'}
                        </button>
                      )}
                      {!expert && difficulty === 'ťažká' && (
                        <button
                          type="button"
                          className="btn ghost small"
                          onClick={() => setShowText((t) => { const n = new Set(t); if (n.has(i)) n.delete(i); else n.add(i); return n })}
                        >
                          {showText.has(i) ? 'Skryť prepis' : 'Zobraziť prepis'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn ghost small"
                        disabled={asked.has(i) || actionBusy}
                        onClick={() => void askFollowup(i)}
                      >
                        ❓ Doplňujúca otázka{expert ? ' (−2 min)' : ''}
                      </button>
                    </div>
                    {asked.has(i) && (expert ? expertAnswers[i] : c.followups[i]) && (
                      <p className="pripad-followup">🔎 {expert ? expertAnswers[i] : c.followups[i]}</p>
                    )}
                    {expert && (
                      <div className="confront-row">
                        <span className="pripad-muted small">Konfrontovať s dôkazom:</span>
                        <div className="pills">
                          {[...opened].map((evIdx) => (
                            <button key={evIdx} type="button" className="pill" disabled={actionBusy} onClick={() => void confront(i, evIdx)}>
                              {c.evidence[evIdx].icon} {c.evidence[evIdx].kind}
                            </button>
                          ))}
                          {opened.size === 0 && <span className="pripad-muted small">najprv otvorte nejaký dôkaz</span>}
                        </div>
                        {confronted.has(i) && <p className="confront-ok">✅ Konfrontácia zabrala.</p>}
                      </div>
                    )}
                    <div className="pripad-actions">
                      <span className="pripad-muted small">Komu veriť?</span>
                      <button type="button" className={`pill${trust[i] === 'verim' ? ' active' : ''}`} onClick={() => setTrust((t) => ({ ...t, [i]: 'verim' }))}>✅ Verím</button>
                      <button type="button" className={`pill${trust[i] === 'neverim' ? ' active' : ''}`} onClick={() => setTrust((t) => ({ ...t, [i]: 'neverim' }))}>🚩 Neverím</button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {tab === 'nastenka' && (
        <div className="pripad-board">
          <p><strong>📌 Nástenka dôkazov</strong> — fotografie spojené červenou niťou. Kľúčové nájdené {keyFound ?? '?'}/{c.keyCount}.</p>
          {expert && <ExhibitImage name="expert-podozrivi" alt="Podozriví" className="board-lineup" />}
          <div className="pripad-board-suspects">
            {c.suspects.map((s, i) => (
              <article key={s} className="pripad-board-suspect">
                <SuspectFace name={s} index={i} expert={expert} />
                <strong>{s}</strong>
                <span>{trust[i] === 'neverim' ? '🚩 PODOZRIVÝ?' : trust[i] === 'verim' ? '✅ dôveryhodný' : '❔ bez názoru'}</span>
              </article>
            ))}
          </div>
          {pinned.size === 0 && <p>Zatiaľ žiadny pripnutý dôkaz. Dôkazy pripnete v záložke Dôkazy.</p>}
          {[...pinned].map((i, pos) => (
            <div key={i}>
              {pos > 0 && <div className="pripad-string" aria-hidden="true" />}
              <article className="pripad-card pinned">
                <header><span>{c.evidence[i].icon} {c.evidence[i].kind}</span><span className="pripad-stamp">DÔKAZ</span></header>
                <Exhibit kind={c.evidence[i].kind} icon={c.evidence[i].icon} text={c.evidence[i].text} scene={c.scene} expert={expert} />
                <p>{c.evidence[i].text}</p>
              </article>
            </div>
          ))}
        </div>
      )}

      {tab === 'zapisnik' && (
        <div className="pripad-notebook">
          <h3>📓 Zápisník detektíva</h3>
          <p className="label">Dedukcia</p>
          <div className="deduc-grid">
            {([
              ['culprit', 'KTO', c.suspects],
              ['method', 'AKO', c.methods],
              ['motive', 'PREČO', c.motives],
            ] as const).map(([key, label, opts]) => (
              <label key={key} className="pripad-field">
                {label}
                <select value={choice[key]} onChange={(e) => setChoice((ch) => ({ ...ch, [key]: e.target.value }))}>
                  <option value="">— zatiaľ neviem —</option>
                  {opts.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p className="label">Miery podozrenia</p>
          {c.suspects.map((s, i) => (
            <div key={s} className="suspicion-row">
              <span>{s}</span>
              <span className="suspicion-bar"><i style={{ width: trust[i] === 'neverim' ? '90%' : trust[i] === 'verim' ? '15%' : '50%' }} /></span>
              <span>{trust[i] === 'neverim' ? '🚩' : trust[i] === 'verim' ? '✅' : '❔'}</span>
            </div>
          ))}
          <p className="label">Vlastná časová os</p>
          {ownRows.length > 0 && (
            <table className="doc-table"><tbody>
              {ownRows.map((r, i) => <tr key={i}><td><strong>{r.time}</strong></td><td>{r.what}</td></tr>)}
            </tbody></table>
          )}
          <div className="own-row-form">
            <input value={ownTime} onChange={(e) => setOwnTime(e.target.value)} placeholder="čas, napr. 21:37" maxLength={12} aria-label="Čas vlastného záznamu" />
            <input value={ownWhat} onChange={(e) => setOwnWhat(e.target.value)} placeholder="čo sa stalo podľa vás…" maxLength={120} aria-label="Vlastný záznam do časovej osi" />
            <button type="button" className="btn ghost small" disabled={!ownTime.trim() || !ownWhat.trim()} onClick={() => { setOwnRows((r) => [...r, { time: ownTime.trim(), what: ownWhat.trim() }]); setOwnTime(''); setOwnWhat('') }}>✏️ Doplniť</button>
          </div>
          <label className="pripad-field">
            Poznámky detektívov
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="Kto klame? Čo nesedí s časovou osou?" />
          </label>
        </div>
      )}

      {tab === 'obvinit' && !result && !timedOut && (
        <div className="pripad-accuse">
          <p>⚖️ Obvinenie máte len <strong>jedno</strong>. {expert ? 'Zlé obvinenie znamená koniec prípadu — žiadny druhý pokus.' : 'Čiastočné body za každú správnu časť, bonus za rýchlosť.'}</p>
          <div className="accuse-progress" aria-label="Vyplnené časti obvinenia">
            {(['culprit', 'method', 'motive', 'place', 'time'] as const).map((k) => <span key={k} className={choice[k] ? 'done' : ''} />)}
          </div>
          <p className="pripad-muted small">Vyplnené {Object.values(choice).filter(Boolean).length}/5 častí. Pred podaním si skontrolujte nástenku a zápisník.</p>
          {expert && (opened.size < 8 || confronted.size === 0) && (
            <p className="pripad-alert">⚖️ Expert obvinenie sa podáva až s dôkazmi: otvorených {opened.size}/8 dôkazov a aspoň jedna úspešná konfrontácia ({confronted.size}/1). Hádanie naslepo tu neprejde.</p>
          )}
          {([
            ['culprit', 'Páchateľ', c.suspects],
            ['method', 'Spôsob', c.methods],
            ['motive', 'Motív', c.motives],
            ['place', 'Miesto', c.places],
            ['time', 'Čas', c.times],
          ] as const).map(([key, label, opts]) => (
            <div key={key} className="accuse-step">
              <p className="label">{label}</p>
              <div className="pills">
                {opts.map((o) => (
                  <button
                    key={o}
                    type="button"
                    className={`pill${choice[key] === o ? ' active' : ''}`}
                    onClick={() => setChoice((ch) => ({ ...ch, [key]: o }))}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            className="btn pripad-accuse-btn"
            disabled={judgeBusy || !choice.culprit || !choice.method || !choice.motive || !choice.place || !choice.time || (expert && (opened.size < 8 || confronted.size === 0))}
            onClick={() => void accuse()}
          >
            {judgeBusy ? 'Overujem obvinenie…' : '⚖️ Podať jediné obvinenie'}
          </button>
          {judgeError && <p className="pripad-alert" role="alert">{judgeError}</p>}
        </div>
      )}

      {result && (
        <div className="pripad-result">
          <p className={`result-stamp ${result.score >= 80 && culpritOk ? 'solved' : 'unsolved'}`}>{result.score >= 80 && culpritOk ? 'VYRIEŠENÉ' : 'ODHALENIE'}</p>
          <div className="result-grade" aria-label={`Hodnotenie ${grade}`}>{grade}</div>
          <h3>{result.score >= 80 && culpritOk ? '🎉 Prípad vyriešený!' : '🗂️ Odhalenie prípadu'}</h3>
          <p>
            <strong>{result.score} {bodWord(result.score)}</strong>
            {' · zostávajúci čas '}{mm}:{ss}
            {' · dôkazy '}{opened.size}/{c.evidence.length}
            {' · nápovedy '}{hints.length}
            {expert && penalties > 0 ? ` · stratený čas ${penalties} min` : ''}
          </p>
          <ul className="result-parts">
            {result.verdict.parts.map((p) => <li key={p.name}>{p.ok ? '✅' : '❌'} {p.name}</li>)}
          </ul>
          <p><strong>Páchateľ:</strong> {result.verdict.solution.culprit} · {result.verdict.solution.method} · {result.verdict.solution.motive} · {result.verdict.solution.place} · {result.verdict.solution.time}</p>
          <p>
            🤥 Klamala výpoveď: <strong>{c.suspects[result.verdict.lie]}</strong>
            {trust[result.verdict.lie] === 'neverim' ? ' – správne ste jej/mu neverili! 🚩' : trust[result.verdict.lie] === 'verim' ? ' – a vy ste jej/mu verili…' : ''}
            <br />🗝️ Kľúčové dôkazy: {result.verdict.key.map((i) => c.evidence[i].kind).join(', ')} (našli ste {keyFound ?? 0}/{result.verdict.key.length})
          </p>
          <article className="pripad-doc solution-letter">
            <header className="doc-head"><span>ODHALENIE PRÍPADU</span></header>
            <p>{result.verdict.reveal}</p>
          </article>
          <div className="pripad-actions">
            <button type="button" className="btn pripad-start" onClick={() => caseIdx !== null && void start(caseIdx)}>↻ Hrať znova</button>
            <button type="button" className="btn ghost" onClick={closeCase}>Ďalší prípad</button>
          </div>
        </div>
      )}

      {zoom !== null && (
        <div className="pripad-lightbox" role="dialog" aria-modal="true" aria-label="Zväčšený dôkaz" onClick={() => setZoom(null)}>
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>{c.evidence[zoom].icon} D-{String(zoom + 1).padStart(2, '0')} · {c.evidence[zoom].kind}</strong>
              <button type="button" className="btn ghost small" onClick={() => setZoom(null)}>✕ Zavrieť</button>
            </header>
            <Exhibit kind={c.evidence[zoom].kind} icon={c.evidence[zoom].icon} text={c.evidence[zoom].text} scene={c.scene} expert={expert} />
            <p>{c.evidence[zoom].text}</p>
          </div>
        </div>
      )}
    </section>
  )
}
