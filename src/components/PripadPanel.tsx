import { useEffect, useMemo, useRef, useState } from 'react'
import './pripad.css'
import { bodWord, skPlural } from '../lib/sk'
import {
  getPripadCase,
  getPripadHint,
  judgePripad,
  listPripadCases,
  type PripadCaseMeta,
  type PripadCaseView,
  type PripadJudgeResult,
} from '../lib/pripad'

/** Prípad večera (20. 12. 2026) — detektívna kooperatívna hra podľa
 *  zaklikanej brožúry brozura-pripad-vecera (50 rozhodnutí).
 *  1–10 hráčov pri jednom telefóne (aj sólo), dôkazy rozdelené medzi
 *  hráčov, ale každý môže nahliadnuť. Bez QR, bez rodinného režimu,
 *  bez ukladania rozohraného prípadu, bez kapitol. TV neskôr.
 *  Prípady aj riešenia žijú len na serveri (26. 12. 2026): panel ich
 *  sťahuje cez game-api s HMAC tokenom z PIN brány (prop token),
 *  riešenie vydá server až po podaní obvinenia. */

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

/** Fotografie dôkazov (public/pripad-dokazy/*.b64.txt) — skutočné
 *  fotorealistické scény a makro odtlačky, nie ikonky na žltej ploche. */
const exhibitCache = new Map<string, Promise<string>>()
function exhibitUrl(name: string): Promise<string> {
  let hit = exhibitCache.get(name)
  if (!hit) {
    hit = fetch(`/pripad-dokazy/${name}.b64.txt`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text() })
      .then((t) => `data:image/webp;base64,${t.trim()}`)
    // Chyba sa necachuje — ďalšie otvorenie dôkazu fetch zopakuje.
    hit.catch(() => exhibitCache.delete(name))
    exhibitCache.set(name, hit)
  }
  return hit
}

function ExhibitImage({ name, alt }: { name: string; alt: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let alive = true
    exhibitUrl(name).then((u) => { if (alive) setSrc(u) }).catch(() => { /* zostane tmavé pozadie */ })
    return () => { alive = false }
  }, [name])
  return src
    ? <img className="pripad-exhibit-img" src={src} alt={alt} />
    : <span className="pripad-exhibit-loading">📷 Vyvolávam fotografiu…</span>
}

/** Makro odtlačok podľa toho, na čom sa našiel. */
function fingerprintFor(text: string): string {
  const h = text.toLowerCase()
  if (/jazv/.test(h)) return 'odtlacok-jazva'
  if (/lak|trbliet|šálk|tanier|pohár/.test(h)) return 'odtlacok-salka'
  if (/atrament|pečiat|líst|obálk|papier/.test(h)) return 'odtlacok-obalka'
  if (/rukavic/.test(h)) return 'odtlacok-rukavica'
  if (/skl|vitrín/.test(h)) return 'odtlacok-sklo'
  return 'odtlacok-trezor'
}

/** Vizuálny exponát dôkazu podľa druhu – skutočná fotografia miesta,
 *  makro odtlačok, záznam z kamery ako fotka s REC (bez času, aby
 *  neprezradil čas činu; scéna príde zo servera, nie z miesta činu). */
function CameraPerson() {
  const [src, setSrc] = useState('')
  useEffect(() => { let alive = true; exhibitUrl('kamera-postava').then((u) => { if (alive) setSrc(u) }).catch(() => {}); return () => { alive = false } }, [])
  return src ? <img className="camera-person-img" src={src} alt="" /> : null
}

function labFor(text: string): string {
  const h = text.toLowerCase()
  if (/atrament|papier|obálk|líst|etik|glazúr|pigment|lak|farba|lepidl/.test(h)) return 'lab-papier'
  if (/vlákn|peľ|vosk|med|zemin|substrát|šupin|popol|múk|mak|kvasnic|kultúr|voda|bahno|olej|benzín|liek|čaj|víno|prášok|čistiac|eukalypt|chlórovan|živic/.test(h)) return 'lab-vlakna'
  if (/kvap|vzork|rozbor|analýz|teplot|zvuk|záznam systému|súbor/.test(h)) return 'lab-kvapalina'
  return 'lab-kov'
}

function Exhibit({ kind, icon, text, scene }: { kind: string; icon: string; text: string; scene: string }) {
  if (kind === 'Odtlačok') {
    return (
      <div className="pripad-exhibit fingerprint">
        <ExhibitImage name={fingerprintFor(text)} alt="Makro fotografia odtlačku prsta" />
        <span className="pripad-exhibit-tag">odtlačok · zväčšené</span>
      </div>
    )
  }
  if (kind === 'Fotografia' || kind === 'Kamera' || kind === 'Dokument') {
    return (
      <div className={`pripad-exhibit photo${kind === 'Kamera' ? ' camera' : ''}`}>
        <ExhibitImage name={scene} alt={kind === 'Kamera' ? 'Záznam z kamery z miesta činu' : 'Fotografia z miesta činu'} />
        {kind === 'Kamera' && <>
          <span className="rec">● REC</span>
          <span className="camera-cam">CAM 01</span>
          <span className="camera-person" aria-hidden="true">
            <CameraPerson />
          </span>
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
          <div className="phone-head"><span>●</span> Neznáme číslo <small>zaistený telefón</small></div>
          <div className="bubble in">{quoted ?? text}</div>
          <div className="bubble meta">doručené · bez odpovede</div>
        </div>
        <span className="pripad-exhibit-tag">správy z telefónu</span>
      </div>
    )
  }
  if (kind === 'Mapa') {
    return (
      <div className="pripad-exhibit map">
        <svg viewBox="0 0 320 170" role="img" aria-label="Plán miesta činu">
          <rect x="8" y="8" width="304" height="154" rx="6" className="plan-wall" />
          <path d="M8 88 H180 M180 8 V162 M180 112 H312 M92 88 V162" className="plan-wall" />
          <path d="M30 140 H140 V52 H262" className="plan-route" />
          <circle cx="262" cy="52" r="10" className="plan-x" /><path d="M256 46 L268 58 M268 46 L256 58" className="plan-xline" />
          <circle cx="30" cy="140" r="6" className="plan-start" />
          <text x="24" y="34" className="plan-label">VSTUP</text>
          <text x="200" y="34" className="plan-label">MIESTO ČINU</text>
          <text x="24" y="112" className="plan-label">CHODBA</text>
          <text x="200" y="140" className="plan-label">ÚNIKOVÁ CESTA?</text>
        </svg>
        <span className="pripad-exhibit-tag">plán miesta činu</span>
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

function SuspectFace({ name, index }: { name: string; index: number }) {
  const clean = name.split('–')[0].trim()
  const initials = clean.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span className={`suspect-face hue-${index % 4}`} aria-hidden="true">
      <span className="suspect-silhouette" />
      <span className="suspect-initials">{initials}</span>
    </span>
  )
}

/** Obálka s voskovou pečaťou – nápoveda a riešenie ako vo fyzickom spise. */
function Envelope({ label, sub, onClick, disabled }: { label: string; sub: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="pripad-envelope" onClick={onClick} disabled={disabled}>
      <span className="envelope-flap" aria-hidden="true" />
      <span className="envelope-seal" aria-hidden="true">?</span>
      <span className="envelope-label">{label}</span>
      <small>{sub}</small>
    </button>
  )
}

/** Karta podozrivého ako osobný list zo spisu: meno, rola, poznámka. */
function SuspectCard({ name, index, trust }: { name: string; index: number; trust?: string }) {
  const [person, role] = name.split('–').map((x) => x.trim())
  return (
    <article className={`pripad-suspect${trust === 'neverim' ? ' doubted' : ''}${trust === 'verim' ? ' trusted' : ''}`}>
      <span className="suspect-no">OSOBA č. {index + 1}</span>
      <div className="suspect-main">
        <SuspectFace name={name} index={index} />
        <dl className="suspect-fields">
          <div><dt>MENO</dt><dd>{person}</dd></div>
          <div><dt>ROLA</dt><dd>{role ?? '—'}</dd></div>
          <div><dt>POZN.</dt><dd>{trust === 'neverim' ? '🚩 neveríte mu/jej' : trust === 'verim' ? '✅ veríte mu/jej' : 'alibi v záložke Výpovede'}</dd></div>
        </dl>
      </div>
    </article>
  )
}

function defaultDetectiveName(): string {
  // Predvyplní sa meno z profilu/poslednej hry ako v ostatných hrách;
  // testovacie „ZzDetektív" patrilo len do testov, nie hráčom.
  try {
    const raw = localStorage.getItem('blizko-profile')
    const name = raw ? (JSON.parse(raw) as { name?: string }).name : null
    return (name ?? '').trim() || (localStorage.getItem('blizko-last-name') ?? '').trim() || 'Detektív'
  } catch {
    return 'Detektív'
  }
}

export default function PripadPanel({ token, onTokenExpired }: {
  /** HMAC token z PIN brány (len v pamäti stránky, pozri App.tsx). */
  token: string
  /** Token vypršal/neplatí — App znova ukáže PIN bránu. */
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
  const [tab, setTab] = useState<'spis' | 'dokazy' | 'vypovede' | 'os' | 'nastenka' | 'obvinit'>('spis')
  const [opened, setOpened] = useState<Set<number>>(new Set())
  const [pinned, setPinned] = useState<Set<number>>(new Set())
  const [notes, setNotes] = useState('')
  const [hints, setHints] = useState<string[]>([])
  const [hintBusy, setHintBusy] = useState(false)
  const [hintError, setHintError] = useState('')
  const [left, setLeft] = useState(0)
  const [paused, setPaused] = useState(false)
  const [music, setMusic] = useState(false)
  const [choice, setChoice] = useState({ culprit: '', method: '', motive: '', place: '', time: '' })
  const [result, setResult] = useState<null | { score: number; verdict: PripadJudgeResult }>(null)
  const [judgeBusy, setJudgeBusy] = useState(false)
  const [judgeError, setJudgeError] = useState('')
  const [playing, setPlaying] = useState<number | null>(null)
  const [showText, setShowText] = useState<Set<number>>(new Set())
  const [asked, setAsked] = useState<Set<number>>(new Set())
  const [trust, setTrust] = useState<Record<number, 'verim' | 'neverim'>>({})
  const [evFilter, setEvFilter] = useState<'vsetky' | 'otvorene' | 'pripnute'>('vsetky')
  const [caseQuery, setCaseQuery] = useState('')
  const [zoom, setZoom] = useState<number | null>(null)
  const [ownRows, setOwnRows] = useState<{ time: string; what: string }[]>([])
  const [ownTime, setOwnTime] = useState('')
  const [ownWhat, setOwnWhat] = useState('')
  const audioRef = useRef<{ ctx: AudioContext; oscs: OscillatorNode[]; gain: GainNode } | null>(null)

  const players = useMemo(
    () => names.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
    [names],
  )
  const weekCase = cases?.length
    ? Math.floor(Date.now() / (7 * 24 * 3600 * 1000)) % cases.length
    : -1
  const c = caseData
  const hintCost = difficulty === 'ľahká' ? 3 : difficulty === 'ťažká' ? 8 : 5
  const hintsUsed = hints.length
  // Ktoré dôkazy sú kľúčové, vie len server; počet nájdených sa ukáže
  // až po obvinení, dovtedy „?/3“.
  const keyFound = result ? result.verdict.key.filter((i) => opened.has(i)).length : null

  const onTokenExpiredRef = useRef(onTokenExpired)
  onTokenExpiredRef.current = onTokenExpired
  /** Chyba zo servera: vypršaný token vráti PIN bránu, inak hláška. */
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
    // fail číta callback cez ref, závisí len od tokenu a retry počítadla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, listReload])

  useEffect(() => {
    if (!c || paused || result) return
    const id = window.setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id)
          setTab('obvinit')
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [c, paused, result])

  useEffect(() => () => {
    try { window.speechSynthesis.cancel() } catch { /* ignore */ }
    audioRef.current?.ctx.close().catch(() => undefined)
  }, [])

  const toggleMusic = () => {
    if (music) {
      audioRef.current?.gain.gain.setTargetAtTime(0, audioRef.current.ctx.currentTime, 0.2)
      setMusic(false)
      return
    }
    try {
      if (!audioRef.current) {
        const ctx = new AudioContext()
        const gain = ctx.createGain()
        gain.gain.value = 0
        gain.connect(ctx.destination)
        // tichý mollový akord (A–C–E) ako napätá hudba na pozadí
        const oscs = [110, 130.81, 164.81, 220].map((f, i) => {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          osc.type = i === 0 ? 'triangle' : 'sine'
          osc.frequency.value = f
          g.gain.value = i === 0 ? 0.5 : 0.22
          const lfo = ctx.createOscillator()
          const lfoGain = ctx.createGain()
          lfo.frequency.value = 0.07 + i * 0.03
          lfoGain.gain.value = 0.08
          lfo.connect(lfoGain).connect(g.gain)
          osc.connect(g).connect(gain)
          osc.start(); lfo.start()
          return osc
        })
        audioRef.current = { ctx, oscs, gain }
      }
      void audioRef.current.ctx.resume()
      audioRef.current.gain.gain.setTargetAtTime(0.02, audioRef.current.ctx.currentTime, 0.4)
      setMusic(true)
    } catch {
      setMusic(false)
    }
  }

  const start = async (i: number) => {
    if (loadingCase !== null) return
    setLoadingCase(i)
    setCaseError('')
    try {
      const data = await getPripadCase(token, i)
      setCaseData(data)
      setCaseIdx(i)
      setTab('spis')
      setOpened(difficulty === 'ľahká' ? new Set([0, 7]) : new Set())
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
      setLeft(minutes * 60)
      setPaused(false)
      setChoice({ culprit: '', method: '', motive: '', place: '', time: '' })
      setResult(null)
      setJudgeError('')
      speak(`Prípad večera. ${data.title}. ${data.intro}`)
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
    stopSpeak()
    setPlaying(null)
  }

  const openHint = async () => {
    if (!c || caseIdx === null || hintBusy || hints.length >= c.hintCount) return
    setHintBusy(true)
    setHintError('')
    try {
      const hintText = await getPripadHint(token, caseIdx, hints.length + 1)
      setHints((h) => [...h, hintText])
    } catch (e) {
      fail(e, setHintError)
    } finally {
      setHintBusy(false)
    }
  }

  const accuse = async () => {
    if (!c || caseIdx === null || judgeBusy) return
    setJudgeBusy(true)
    setJudgeError('')
    try {
      const verdict = await judgePripad(token, caseIdx, choice)
      const speed = Math.round(20 * (left / (minutes * 60)))
      const score = Math.max(0, verdict.baseScore + speed - hintsUsed * hintCost)
      setResult({ score, verdict })
      speak(score >= 80 ? 'Výborne, prípad je vyriešený.' : 'Obvinenie je podané. Pozrite si odhalenie prípadu.')
    } catch (e) {
      fail(e, setJudgeError)
    } finally {
      setJudgeBusy(false)
    }
  }

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const stars = result ? (result.score >= 90 ? 5 : result.score >= 70 ? 4 : result.score >= 50 ? 3 : result.score >= 30 ? 2 : 1) : 0

  if (!c) {
    return (
      <section className="pripad-panel">
        <p className="pripad-tape">DÔKAZNÝ SPIS · 50 PRÍPADOV</p>
        <h2>🗂️ Prípad večera</h2>
        <p>Spolupracujte ako detektívi: dôkazy, výpovede a audiozáznamy vás dovedú k páchateľovi. 1–10 hráčov, aj sólo.</p>
        <label>
          Hráči (mená oddelené čiarkou, max 10)
          <input value={names} onChange={(e) => setNames(e.target.value)} maxLength={200} />
        </label>
        <p className="label">Dĺžka vyšetrovania (tvrdý limit)</p>
        <div className="pills">
          {[30, 60, 90].map((m) => (
            <button key={m} type="button" className={`pill${minutes === m ? ' active' : ''}`} onClick={() => setMinutes(m)}>
              {m} minút
            </button>
          ))}
        </div>
        <p className="label">Obtiažnosť</p>
        <div className="pills">
          {(['ľahká', 'stredná', 'ťažká'] as const).map((d) => (
            <button key={d} type="button" className={`pill${difficulty === d ? ' active' : ''}`} onClick={() => setDifficulty(d)}>
              {d}
            </button>
          ))}
        </div>
        <p className="label">Vyber prípad ({cases?.length ?? 50} prípadov, týždenný prípad je zvýraznený)</p>
        <label>
          Hľadať prípad
          <input value={caseQuery} onChange={(e) => setCaseQuery(e.target.value)} placeholder="napr. hotel, vlak, trofej…" maxLength={80} />
        </label>
        {listError ? (
          <p className="pripad-pause" role="alert">
            {listError}{' '}
            <button type="button" className="btn ghost small" onClick={() => setListReload((r) => r + 1)}>Skúsiť znova</button>
          </p>
        ) : !cases ? (
          <p className="muted"><span className="spinner" aria-hidden="true" /> Načítavam spisy zo servera…</p>
        ) : null}
        {caseError && <p className="pripad-pause" role="alert">{caseError}</p>}
        <div className="pripad-cases">
          {(cases ?? []).filter((k) => !caseQuery.trim() || `${k.title} ${k.intro}`.toLocaleLowerCase('sk').includes(caseQuery.trim().toLocaleLowerCase('sk'))).map((k) => { const i = k.index; return (
            <button key={k.title} type="button" className={`pripad-case${i === weekCase ? ' weekly' : ''}`} disabled={loadingCase !== null} aria-busy={loadingCase === i} onClick={() => void start(i)}>
              <span className="case-cover-top"><span>SPIS · PRÍPAD {String(i + 1).padStart(2, '0')}{i === weekCase ? ' · 📅 TÝŽDENNÝ' : ''}{k.premium ? ' · ⭐ PRÉMIOVÝ' : ''}</span><span className="case-stamp">PRÍSNE TAJNÉ</span></span>
              <strong>{k.title}</strong>
              <span className="case-photo"><ExhibitImage name={k.scene} alt="" /></span>
              <small>{k.intro}</small>
              <span className="case-meta"><span>👥 1–10</span><span>⏱️ 30–90 min</span><span>🔎 8 dôkazov</span><span>🎙️ 4 výpovede</span></span>
              {loadingCase === i && <span className="muted small">Otváram spis…</span>}
            </button>
          )})}
        </div>
        <p className="muted small">Testovacia verzia je zadarmo vrátane prémiových prípadov. Prémiové prípady sú označené hviezdičkou.</p>
      </section>
    )
  }

  return (
    <section className="pripad-panel">
      <p className="pripad-tape">DÔKAZNÝ SPIS · PRÍPAD Č. {String((caseIdx ?? 0) + 1).padStart(2, '0')}</p>
      <h2>{c.title}</h2>
      <div className="pripad-bar">
        <span className={left < 300 ? 'pripad-timer low' : 'pripad-timer'}>⏱️ {mm}:{ss}</span>
        <button type="button" className="btn ghost small" onClick={() => setPaused((p) => !p)}>
          {paused ? '▶️ Pokračovať' : '☕ Prestávka'}
        </button>
        <button type="button" className="btn ghost small" onClick={toggleMusic}>
          {music ? '🔇 Hudba' : '🎵 Hudba'}
        </button>
        <button type="button" className="btn ghost small" onClick={closeCase}>← Spisy</button>
      </div>
      {paused && <p className="pripad-pause">☕ Prestávka – časomiera stojí.</p>}
      {left === 0 && !result && <p className="pripad-pause">⏰ Tvrdý limit vypršal – podajte obvinenie.</p>}

      <nav className="pripad-tabs" aria-label="Spis">
        {([
          ['spis', '🗂️ Spis'],
          ['dokazy', '🔎 Dôkazy'],
          ['vypovede', '🎙️ Výpovede'],
          ['os', '🕐 Časová os'],
          ['nastenka', '📌 Nástenka'],
          ['obvinit', '⚖️ Obviniť'],
        ] as const).map(([t, label]) => (
          <button key={t} type="button" className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{label}</button>
        ))}
      </nav>

      {tab === 'spis' && (
        <div>
          <article className="pripad-doc">
            <header className="doc-head"><span>VYŠETROVACÍ SPIS</span><span className="case-stamp">PRÍSNE TAJNÉ</span></header>
            <table className="doc-table"><tbody>
              <tr><th>PRÍPAD</th><td>{c.title}</td></tr>
              <tr><th>SPIS č.</th><td>{String((caseIdx ?? 0) + 1).padStart(2, '0')} / Prípad večera</td></tr>
              <tr><th>PODOZRIVÍ</th><td>{c.suspects.map((x) => x.split('–')[0].trim()).join(', ')}</td></tr>
              <tr><th>OBSAH</th><td>8 dôkazov · 4 výpovede · odborná správa · časová os · obálka s riešením</td></tr>
            </tbody></table>
            <p className="doc-intro">{c.intro}</p>
          </article>
          <div className="pripad-meta">
            <span>👥 {players.length || 1} {skPlural(players.length || 1, 'detektív', 'detektívi', 'detektívov')}</span>
            <span>🔎 dôkazy {opened.size}/8</span>
            <span>🗝️ kľúčové {keyFound ?? '?'}/{c.keyCount}</span>
            <span>📌 pripnuté {pinned.size}</span>
          </div>
          <p className="label">Podozriví</p>
          <div className="pripad-suspects">
            {c.suspects.map((s, i) => <SuspectCard key={s} name={s} index={i} trust={trust[i]} />)}
          </div>
          {(() => {
            const labIdx = c.evidence.findIndex((e) => e.kind === 'Laboratórium')
            const lab = labIdx >= 0 ? c.evidence[labIdx] : null
            return (
              <article className="pripad-doc report">
                <header className="doc-head"><span>ODBORNÁ SPRÁVA PRE VYŠETROVATEĽA</span><span>D-{String(labIdx + 1).padStart(2, '0')}</span></header>
                {lab && opened.has(labIdx) ? (
                  <>
                    <table className="doc-table"><tbody>
                      <tr><th>PREDMET</th><td>laboratórny rozbor zaisteného dôkazu</td></tr>
                      <tr><th>NÁLEZ</th><td>{lab.text}</td></tr>
                      <tr><th>ZÁVER</th><td>Nález porovnajte s výpoveďami a časovou osou. Jedna výpoveď s ním nebude sedieť.</td></tr>
                    </tbody></table>
                    <p className="doc-sign">vypracoval: laboratórium · podpis: <em>nečitateľný</em></p>
                  </>
                ) : (
                  <p className="doc-sealed">🔒 Správa je zapečatená. Sprístupní sa po otvorení laboratórneho dôkazu v záložke Dôkazy.</p>
                )}
              </article>
            )
          })()}
          <p className="muted">Dôkazy sú rozdelené medzi hráčov ({players.join(', ') || 'detektív'}), ale každý môže nahliadnuť do všetkých. Rozhodnite, komu veriť – jedna výpoveď klame.</p>
          <button type="button" className="btn primary" onClick={() => setTab('dokazy')}>Otvoriť dôkazy</button>
          <div className="pripad-hint">
            <Envelope
              label="NÁPOVEDA"
              sub={hintsUsed >= c.hintCount ? 'obálka je prázdna' : hintBusy ? 'otváram obálku…' : `otvoriť za ${hintCost} ${bodWord(hintCost)} (${hintsUsed}/${c.hintCount})`}
              disabled={hintBusy || hintsUsed >= c.hintCount}
              onClick={() => void openHint()}
            />
            {hintError && <p className="pripad-pause" role="alert">{hintError}</p>}
            {hints.map((h) => <p key={h} className="hint-letter">✉️ {h}</p>)}
          </div>
        </div>
      )}

      {tab === 'dokazy' && (
        <div>
          <div className="pripad-progress" role="progressbar" aria-valuenow={opened.size} aria-valuemax={8}>
            <span style={{ width: `${(opened.size / 8) * 100}%` }} />
          </div>
          <p className="muted small">Otvorené dôkazy {opened.size}/8 · kľúčové nájdené {keyFound ?? '?'}/{c.keyCount}</p>
          <div className="pills">
            {([['vsetky', 'Všetky'], ['otvorene', 'Otvorené'], ['pripnute', '📌 Pripnuté']] as const).map(([f, label]) => (
              <button key={f} type="button" className={`pill${evFilter === f ? ' active' : ''}`} onClick={() => setEvFilter(f)}>{label}</button>
            ))}
          </div>
        <div className="pripad-evidence">
          {c.evidence.map((e, i) => {
            if (evFilter === 'otvorene' && !opened.has(i)) return null
            if (evFilter === 'pripnute' && !pinned.has(i)) return null
            const labLocked = difficulty === 'ťažká' && e.kind === 'Laboratórium' && opened.size < 4 && !opened.has(i)
            const owner = players.length ? players[i % players.length] : 'detektív'
            return (
              <article key={e.kind} className="pripad-card">
                <header><span>{e.icon} D-{String(i + 1).padStart(2, '0')} · {e.kind}</span><small>u hráča: {owner}</small></header>
                {opened.has(i) ? (
                  <>
                    <button type="button" className="exhibit-zoom" onClick={() => setZoom(i)} aria-label={`Zväčšiť dôkaz ${e.kind}`}>
                      <Exhibit kind={e.kind} icon={e.icon} text={e.text} scene={c.scene} />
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
                  <button
                    type="button"
                    className="sealed-evidence"
                    disabled={labLocked}
                    onClick={() => setOpened((o) => new Set(o).add(i))}
                  >
                    <span className="sealed-stamp">ZAPEČATENÉ</span>
                    <span>{labLocked ? '🔒 Laboratórium: najprv otvorte 4 dôkazy' : 'Otvoriť dôkaz'}</span>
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
          <p className="muted">Vypočúvanie podozrivých. Audiozáznam prečíta dabing; pýtajte sa doplňujúce otázky a rozhodnite, komu veriť. Jedna výpoveď klame.</p>
          {c.statements.map((s, i) => (
            <article key={s} className={`pripad-card${trust[i] === 'neverim' ? ' doubted' : ''}`}>
              <header className="statement-head"><SuspectFace name={c.suspects[i]} index={i} /><span>ZÁPISNICA V-{i + 1} · {c.suspects[i]}</span>{playing === i && <span className="pripad-rec">● PREHRÁVA</span>}</header>
              <div className={`pripad-wave${playing === i ? ' playing' : ''}`} aria-hidden="true">
                {[38,72,50,92,64,34,84,46,66,98,40,74,52,88,60,36,70,48,94,58,42,80,54,68].map((h, j) => <span key={j} style={{ height: `${h}%`, animationDelay: `${j * 0.07}s` }} />)}
              </div>
              {(difficulty !== 'ťažká' || showText.has(i)) && <p>{s}</p>}
              <div className="pripad-actions">
                {playing === i ? (
                  <button type="button" className="btn ghost small" onClick={() => { stopSpeak(); setPlaying(null) }}>⏹️ Zastaviť</button>
                ) : (
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => { setPlaying(i); speak(s, [0.85, 1.15, 0.95, 1.05][i % 4], () => setPlaying(null)) }}
                  >
                    ▶️ Prehrať audiozáznam
                  </button>
                )}
                {difficulty === 'ťažká' && (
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
                  disabled={asked.has(i)}
                  onClick={() => setAsked((a) => new Set(a).add(i))}
                >
                  ❓ Doplňujúca otázka
                </button>
              </div>
              {asked.has(i) && <p className="pripad-followup">🔎 {c.followups[i]}</p>}
              <p className="doc-sign">vypovedal/a vlastnými slovami · podpis: <em>{c.suspects[i].split('–')[0].trim()}</em></p>
              <div className="pripad-actions">
                <span className="muted small">Komu veriť?</span>
                <button
                  type="button"
                  className={`pill${trust[i] === 'verim' ? ' active' : ''}`}
                  onClick={() => setTrust((t) => ({ ...t, [i]: 'verim' }))}
                >
                  ✅ Verím
                </button>
                <button
                  type="button"
                  className={`pill${trust[i] === 'neverim' ? ' active' : ''}`}
                  onClick={() => setTrust((t) => ({ ...t, [i]: 'neverim' }))}
                >
                  🚩 Neverím
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'os' && (() => {
        const tlIdx = c.evidence.findIndex((e) => e.kind === 'Časová os')
        const tl = tlIdx >= 0 ? c.evidence[tlIdx] : null
        const events = tl ? [...tl.text.matchAll(/(\d{1,2}:\d{2})\s*([^·;.]+)/g)].map((m) => [m[1], m[2].trim()] as const) : []
        return (
          <article className="pripad-doc">
            <header className="doc-head"><span>ČASOVÁ OS · DOPLŇ SÁM</span><span>D-{String(tlIdx + 1).padStart(2, '0')}</span></header>
            <p className="muted small">Pri každom čase si zapíš zdroj – a hlavne to, či sa mu dá veriť.</p>
            {tl && opened.has(tlIdx) ? (
              <table className="doc-table timeline-table"><thead><tr><th>ČAS</th><th>ČO SA STALO</th><th>ZDROJ</th></tr></thead><tbody>
                {events.map(([t, what]) => <tr key={t + what}><td><strong>{t}</strong></td><td>{what}</td><td>D-{String(tlIdx + 1).padStart(2, '0')}</td></tr>)}
                {ownRows.map((r, i) => <tr key={i} className="own-row"><td><strong>{r.time}</strong></td><td>{r.what}</td><td>vlastná poznámka</td></tr>)}
              </tbody></table>
            ) : (
              <p className="doc-sealed">🔒 Časová os je zapečatená. Sprístupní sa po otvorení dôkazu Časová os v záložke Dôkazy.</p>
            )}
            <div className="own-row-form">
              <input value={ownTime} onChange={(e) => setOwnTime(e.target.value)} placeholder="čas, napr. 23:40" maxLength={12} aria-label="Čas vlastného záznamu" />
              <input value={ownWhat} onChange={(e) => setOwnWhat(e.target.value)} placeholder="čo sa stalo podľa vás…" maxLength={120} aria-label="Vlastný záznam do časovej osi" />
              <button type="button" className="btn ghost small" disabled={!ownTime.trim() || !ownWhat.trim()} onClick={() => { setOwnRows((r) => [...r, { time: ownTime.trim(), what: ownWhat.trim() }]); setOwnTime(''); setOwnWhat('') }}>✏️ Doplniť</button>
            </div>
          </article>
        )
      })()}

      {tab === 'nastenka' && (
        <div className="pripad-board">
          <p><strong>📌 Nástenka</strong> – pripnuté dôkazy spojené červenou niťou. Kľúčové nájdené {keyFound ?? '?'}/{c.keyCount}.</p>
          <div className="pripad-board-suspects">
            {c.suspects.map((s, i) => (
              <article key={s} className="pripad-board-suspect">
                <SuspectFace name={s} index={i} />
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
                <Exhibit kind={c.evidence[i].kind} icon={c.evidence[i].icon} text={c.evidence[i].text} scene={c.scene} />
                <p>{c.evidence[i].text}</p>
              </article>
            </div>
          ))}
          <label>
            Poznámky detektívov
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="Kto klame? Čo nesedí s časovou osou?" />
          </label>
        </div>
      )}

      {tab === 'obvinit' && !result && (
        <div className="pripad-accuse">
          <p>⚖️ Obvinenie máte len <strong>1 pokus</strong>. Čiastočné body za každú správnu časť, bonus za rýchlosť, trest za zlé časti.</p>
          <div className="accuse-progress" aria-label="Vyplnené časti obvinenia">
            {(['culprit','method','motive','place','time'] as const).map((k) => <span key={k} className={choice[k] ? 'done' : ''} />)}
          </div>
          <p className="muted small">Vyplnené {Object.values(choice).filter(Boolean).length}/5 častí obvinenia. Pred podaním si skontrolujte nástenku.</p>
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
          <Envelope
            label="RIEŠENIE"
            sub={judgeBusy ? 'overujem obvinenie…' : !choice.culprit || !choice.method || !choice.motive || !choice.place || !choice.time ? 'vyplňte všetkých 5 častí a obálka sa otvorí' : 'podať obvinenie a otvoriť obálku'}
            disabled={judgeBusy || !choice.culprit || !choice.method || !choice.motive || !choice.place || !choice.time}
            onClick={() => void accuse()}
          />
          {judgeError && <p className="pripad-pause" role="alert">{judgeError}</p>}
        </div>
      )}

      {result && (
        <div className="pripad-result">
          <p className={`result-stamp ${result.score >= 80 ? 'solved' : 'unsolved'}`}>{result.score >= 80 ? 'VYRIEŠENÉ' : 'ODHALENIE'}</p>
          <h3>{result.score >= 80 ? '🎉 Prípad vyriešený!' : '🗂️ Odhalenie prípadu'}</h3>
          <p className="pripad-stars" aria-label={`Hodnotenie ${stars} z 5`}>{'⭐'.repeat(stars)}{'☆'.repeat(5 - stars)}</p>
          <p><strong>{result.score} {bodWord(result.score)}</strong> (vrátane bonusu za rýchlosť a odpočtu nápovedí)</p>
          <ul>
            {result.verdict.parts.map((p) => <li key={p.name}>{p.ok ? '✅' : '❌'} {p.name}</li>)}
          </ul>
          <p><strong>Páchateľ:</strong> {result.verdict.solution.culprit} · {result.verdict.solution.method} · {result.verdict.solution.motive} · {result.verdict.solution.place} · {result.verdict.solution.time}</p>
          <p>
            🤥 Klamala výpoveď: <strong>{c.suspects[result.verdict.lie]}</strong>
            {trust[result.verdict.lie] === 'neverim' ? ' – správne ste jej/mu neverili! 🚩' : trust[result.verdict.lie] === 'verim' ? ' – a vy ste jej/mu verili…' : ''}
            <br />🗝️ Kľúčové dôkazy: {result.verdict.key.map((i) => c.evidence[i].kind).join(', ')} (našli ste {keyFound ?? 0}/{result.verdict.key.length})
          </p>
          <article className="pripad-doc solution-letter"><header className="doc-head"><span>OBÁLKA S RIEŠENÍM · OTVORENÁ</span></header><p>{result.verdict.reveal}</p></article>
          <button type="button" className="btn primary" onClick={closeCase}>Ďalší prípad</button>
        </div>
      )}
      {zoom !== null && (
        <div className="pripad-lightbox" role="dialog" aria-modal="true" aria-label="Zväčšený dôkaz" onClick={() => setZoom(null)}>
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>{c.evidence[zoom].icon} D-{String(zoom + 1).padStart(2, '0')} · {c.evidence[zoom].kind}</strong>
              <button type="button" className="btn ghost small" onClick={() => setZoom(null)}>✕ Zavrieť</button>
            </header>
            <Exhibit kind={c.evidence[zoom].kind} icon={c.evidence[zoom].icon} text={c.evidence[zoom].text} scene={c.scene} />
            <p>{c.evidence[zoom].text}</p>
          </div>
        </div>
      )}
    </section>
  )
}
