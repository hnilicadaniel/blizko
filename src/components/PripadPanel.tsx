import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import './pripad.css'
import { bodWord } from '../lib/sk'
import {
  createPripadRoom,
  expertPripadAction,
  getPripadCase,
  getPripadHint,
  getPripadRoomState,
  judgePripad,
  leavePripadRoom,
  listPripadCases,
  pripadRoomAuth,
  syncPripadRoom,
  type PripadCaseMeta,
  type PripadCaseView,
  type PripadJudgeResult,
  type PripadRoomSession,
} from '../lib/pripad'

const QRCodeSVG = lazy(() =>
  import('qrcode.react').then((m) => ({ default: m.QRCodeSVG })),
)
import { isTestMode, isTestPlayerName } from '../lib/game'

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

type FlagshipConfig = {
  portraits: string[]
  rooms: { id: string; label: string; x: number; y: number; evidence: number[] }[]
  startRoom: string
  mapImage: string
  mapAlt: string
  codeRoom: string
  codeEvidence: number
  codeLockText: string
  labEvidence: number
  labPrereq: number
  labLockText: string
  phonePrereq: number
  clipPrefix: string
  pitches: number[]
  hotspots: { i: number; x: number; y: number; label: string }[]
  accuseGate: number
  /** Tvrdý limit (Expert) vs. základ 60 min a hra pokračuje (chata). */
  hardLimit: boolean
  revealClip?: string
}

/** Vlajkové prípady s dabingom: Expert krčma a Čaj o ôsmej (chata). */
const FLAGSHIP: Record<string, FlagshipConfig> = {
  expert: {
    portraits: ['expert-marta', 'expert-denis', 'expert-jozef', 'expert-elena'],
    rooms: [
      { id: 'sala', label: 'Sála', x: 24, y: 34, evidence: [10] },
      { id: 'kancelaria', label: 'Kancelária', x: 76, y: 22, evidence: [0, 1, 5, 6, 8] },
      { id: 'chodba', label: 'Chodba', x: 52, y: 68, evidence: [3, 2] },
      { id: 'sklad', label: 'Sklad 🔒', x: 16, y: 84, evidence: [9] },
      { id: 'dvor', label: 'Zadný dvor', x: 79, y: 72, evidence: [7, 11] },
    ],
    startRoom: 'kancelaria',
    mapImage: 'expert-mapa',
    mapAlt: 'Mapa krčmy',
    codeRoom: 'sklad',
    codeEvidence: 9,
    codeLockText: '🔒 Sklad je zamknutý na kód. Indícia ku kódu je v kancelárii na stene, kód zadáte na mape v sklade.',
    labEvidence: 4,
    labPrereq: 1,
    labLockText: '🔒 Laboratórna analýza vlákien ešte nebežala. Spustite ju v záložke Dôkazy (−5 min).',
    phonePrereq: 6,
    clipPrefix: 'expert',
    pitches: [1.05, 1.15, 0.85, 1.1],
    hotspots: [
      { i: 0, x: 78, y: 42, label: 'Trezor' },
      { i: 2, x: 52, y: 24, label: 'Kamera' },
      { i: 5, x: 38, y: 58, label: 'Účtovná kniha' },
      { i: 6, x: 62, y: 66, label: 'Telefón' },
      { i: 8, x: 22, y: 30, label: 'Kalendár' },
    ],
    accuseGate: 8,
    hardLimit: true,
  },
  chata: {
    portraits: ['chata-nina', 'chata-tomas', 'chata-petra', 'chata-marek', 'chata-lucia'],
    rooms: [
      { id: 'jedalen', label: 'Jedáleň', x: 26, y: 36, evidence: [2, 3, 5, 8, 13, 15] },
      { id: 'kuchyna', label: 'Kuchyňa', x: 74, y: 26, evidence: [1, 6, 7, 9] },
      { id: 'chodba', label: 'Chodba', x: 52, y: 62, evidence: [0, 4, 10, 14] },
      { id: 'pivnica', label: 'Pivnica 🔒', x: 18, y: 84, evidence: [12] },
      { id: 'podkrovie', label: 'Podkrovie', x: 80, y: 78, evidence: [11] },
    ],
    startRoom: 'jedalen',
    mapImage: 'chata-mapa',
    mapAlt: 'Mapa horskej chaty',
    codeRoom: 'pivnica',
    codeEvidence: 12,
    codeLockText: '🔒 Pivnica je zamknutá na kód. Indícia ku kódu je v jedálni na kalendári, kód zadáte na mape v pivnici.',
    labEvidence: 9,
    labPrereq: 1,
    labLockText: '🔒 Laboratórna analýza ešte nebežala. Spustite ju v záložke Dôkazy (−5 min).',
    phonePrereq: 2,
    clipPrefix: 'chata',
    pitches: [1.05, 0.9, 1.1, 0.95, 1.15],
    hotspots: [
      { i: 1, x: 72, y: 58, label: 'Šálka čaju' },
      { i: 0, x: 52, y: 22, label: 'Kamera' },
      { i: 5, x: 24, y: 34, label: 'Kalendár' },
      { i: 2, x: 62, y: 74, label: 'Telefón' },
      { i: 8, x: 36, y: 52, label: 'Fotografia' },
    ],
    accuseGate: 10,
    hardLimit: false,
    revealClip: 'chata-odhalenie',
  },
}
type StoryConfig = {
  prologue: string
  chapters: { title: string; text: string }[]
  evidenceStory: string[]
  closing: string
}

/** Príbehová vrstva (31. 12. 2026): prípad sa nehrá ako zoznam
 *  úloh, ale ako detektívny príbeh v štyroch kapitolách. Texty
 *  nič neprezrádzajú — len vedú hráča dejom a dávajú dôkazom
 *  význam v príbehu. Riešenie naďalej žije len na serveri. */
const STORY: Record<string, StoryConfig> = {
  expert: {
    prologue: 'Marta vám zavolala o trištvrte na desať. Trezor v kancelárii bol otvorený a prázdny, zámok neporušený a chýbali všetky obálky s 8 000 € na výplaty aj večerná tržba — v trezore nezostala ani jedna obálka. Polícii už volala, sklad po objavení sama zamkla kódom, aby odtiaľ nič nezmizlo, a všetkých štyroch ľudí, ktorí boli večer nablízku, zavolala späť do sály — kým polícia dorazí, nikto z krčmy neodíde. Marta vám verí a vy ste najbližšie: máte 60 minút, kým prípad prevezme polícia a obvinenie už nebude vaše. Jeden zo štyroch je páchateľ.',
    chapters: [
      { title: 'Prázdny trezor', text: 'Začnite v kancelárii pri trezore. Záznam pokusov o kód a odtlačok na číselníku povedia, či sem niekto vošiel silou, alebo s vedomosťou, ktorú nemal mať.' },
      { title: 'Stopy a klamstvá', text: 'Kamera, časová os a výpovede si začínajú odporovať. Všímajte si minúty: kto bol kde medzi 21:30 a 21:45.' },
      { title: 'Slučka sa sťahuje', text: 'Vlákna, telefón a účtovná kniha spájajú dnešný večer s minulým mesiacom. Chýba ešte sklad — a kód, ktorý k nemu vedie, visí v kancelárii na stene.' },
      { title: 'Jediné obvinenie', text: 'Reťaz stôp je takmer celá. Ešte raz si na nástenke spojte odtlačok, kameru a bundu — obvinenie máte len jedno.' },
    ],
    evidenceStory: [
      'Trezor nebol vypáčený. Niekto poznal kód takmer celý — a zvyšok si dohádal.',
      'Odtlačok s jazvou na číselníku. Drobná stopa, ktorá môže patriť len jednému človeku.',
      'Kamera videla bundu údržby, nie tvár. Čas 21:37 však hovorí veľa.',
      'Minúta po minúte: kód, peniaze, odchody a prázdny trezor. Jedna minúta nesedí s výpoveďou.',
      'Modré vlákna na hrane trezora. Niekto sa oň oprel rukávom bundy.',
      '480 € po malých sumách, vždy po zmene kódu. Toto nebola prvá návšteva trezora.',
      'Správa o novom kóde, staré varovanie a jedna zmazaná. Telefón si pamätá aj to, čo ľudia taja.',
      'Stopy pracovných topánok od skladu k plotu. Únik neviedol hlavným vchodom.',
      'Kalendár s rokom založenia a zakrúžkovanými pondelkami ukrýva kľúč ku skladu.',
      'Bunda s blatom, prázdna obálka a upomienka vo vrecku. Sklad ukrýva viac než prepravky.',
      'Denisove dlhy vyzerajú podozrivo, kým sa nepozriete na splátky a na kameru zo sály.',
      'Elena odišla o 21:15 hlavným vchodom. Či sa mohla vrátiť inak, záznam sám nevylučuje.',
    ],
    closing: 'Hotovosť aj ostatné prázdne obálky sa našli u páchateľa doma za rohom a výplaty aj tržba sa vrátili do trezora. Krčma opäť stíchla. Trezor sa dá zamknúť novým kódom — tentoraz celým, nielen poslednou číslicou. Dôvera sa však opravuje dlhšie než zámok.',
  },
  chata: {
    prologue: 'Na chatu ste prišli ako hosť a snehová búrka vás odrezala spolu s ostatnými. Sedíte pri krbe v jedálni, odkiaľ vidíte na dvere kuchyne aj chodby. Chatárka Nina s bratom Tomášom tu bývajú aj pracujú, hosťami sú Petra a Marek a fotografka Lucia. Večer Nina prestierala v jedálni, Tomáš odhŕňal sneh pri vchode, Petra s Marekom sedeli pri krbe a Lucia fotila búrku. Viktor pil večerný čaj pri krbe a o pol hodiny sa zosunul zo stoličky. Prežil, ale z večera si nič nepamätá a lekárka po telefóne len podozrieva sedatívum — isté to bude až po rozbore — a vraví, že sa zobudí najskôr predpoludním a do rána sa k chate nikto nedostane. Nina vám pomáha vyšetrovať, ukazuje vám miestnosti a odovzdala vám aj Viktorov telefón. Kým sa cesty uvoľnia, pravda je len medzi piatimi ľuďmi pri krbe — a vy ste jediný pri stole, kto nemá čo tajiť.',
    chapters: [
      { title: 'Čaj o ôsmej', text: 'Viktor spí a búrka vonku neutícha. Začnite pri šálke a časovej osi večera.' },
      { title: 'Päť ľudí, päť tajomstiev', text: 'Každý pri stole niečo tají. Nie každé tajomstvo je však zločin — porovnávajte výpovede s dôkazmi.' },
      { title: 'Minúty, ktoré rozhodujú', text: 'Časy v príbehu nemusia znamenať to, čo sa na prvý pohľad zdá. Pozorne si prejdite celý večer minútu po minúte.' },
      { title: 'Jediné obvinenie', text: 'Ešte raz si na nástenke spojte dôkazy, ktorým veríte — obvinenie máte len jedno.' },
    ],
    evidenceStory: [
      'Kamera na chodbe zachytila červenú bundu, nie tvár.',
      'Odtlačok v mede na okraji šálky — stopa po ruke, ktorá miešala med.',
      'Developerova správa o zajtrajšom podpise a jedna zmazaná správa.',
      'Časová os večera od varenia čaju po kolaps.',
      'Mapa chaty zo zásuvky chatárky, nie pre hostí.',
      'Kalendár v jedálni s nenápadnou poznámkou pre domácich.',
      'Odkaz pri šálke a lyžička položená krížom.',
      'V nahrávke vetra cinkne lyžička a zaznie tiché „Ešte kvapku medu“.',
      'Fotografia z jedálne a odraz dverí v okne.',
      'Olejovitý film na zvyšku čaju a červené vlákna. Laboratórium povie zvyšok.',
      'Bloček z lekárne z batohu v chodbe.',
      'V podkroví čaká schovaná kópia zmluvy a fľaštička.',
      'Chýbajúca slivovica v pivnici — stopa, ktorá sa neskôr uzavrela.',
      'Petrine správy, ktoré sama ukázala na svojom telefóne.',
      'Dve mokré bundy v chodbe a ponožky schnúce na radiátore.',
      'Kópia zmluvy na stole v jedálni a druhá, ktorá zo stola zmizla.',
    ],
    closing: 'Búrka ustala a Viktor sa prebudil až predpoludním, keď už developerova lehota vypršala. Na večer si nespomenul — ale vy už viete, čo sa o 19:40 v kuchyni naozaj stalo.',
  },
}

const GENERIC_CHAPTERS = [
  { title: 'Miesto činu', text: 'Príbeh sa začína tam, kde sa niečo pokazilo. Preskúmajte miesto a otvorte prvý dôkaz.' },
  { title: 'Stopy a klamstvá', text: 'Dôkazy pribúdajú, ale výpovede k nim nesedia. Jedna z nich klame.' },
  { title: 'Slučka sa sťahuje', text: 'Detaily začínajú tvoriť jeden obraz. Hľadajte dôkaz, ktorý všetko spojí.' },
  { title: 'Jediné obvinenie', text: 'Príbeh sa blíži ku koncu. Obvinenie máte len jedno — podajte ho až s istotou.' },
]

function allPartsOkForGrade(verdict: PripadJudgeResult, hintCount: number, leftSec: number): string {
  const all = verdict.parts.every((p) => p.ok)
  return all && hintCount === 0 && leftSec >= 15 * 60 ? 'S' : all ? 'A' : verdict.parts[0]?.ok ? 'B' : 'C'
}

function genericEvidenceStory(kind: string): string {
  switch (kind) {
    case 'Odtlačok': return 'Odtlačok prsta. Drobná stopa, ktorá môže patriť len jednému človeku.'
    case 'Kamera': return 'Záznam z kamery. Obraz neklame — treba ho len správne prečítať.'
    case 'Časová os': return 'Časy, ktoré musia sedieť s výpoveďami. Stačí jeden nesúlad.'
    case 'Laboratórium': return 'Laboratórna správa premení podozrenie na dôkaz.'
    case 'Správy': return 'Správy v telefóne si pamätajú aj to, čo ľudia nahlas nepovedia.'
    case 'Dokument': return 'Dokument zo spisu. Papier znesie veľa, ale čísla a podpisy prezrádzajú.'
    case 'Mapa': return 'Mapa miesta činu ukazuje, kadiaľ sa dalo prísť a odísť.'
    case 'Fotografia': return 'Fotografia zachytila viac, než si páchateľ myslel.'
    default: return 'Ďalší kúsok príbehu zapadá do skladačky.'
  }
}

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

function SuspectFace({ name, index, expert, big, portraits }: { name: string; index: number; expert?: boolean; big?: boolean; portraits?: string[] }) {
  const portrait = portraits?.[index]
  if (portrait) {
    return (
      <span className={`suspect-photo${big ? ' big' : ''}`} aria-hidden="true">
        <ExhibitImage name={portrait} alt="" className="suspect-photo-img" />
      </span>
    )
  }
  void expert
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

export default function PripadPanel({ token, roomSession, onRoomSession, onTokenExpired }: {
  /** PIN token hostiteľa/sóla; hosť miestnosti ho nemá (null). */
  token: string | null
  /** Miestnosť partie, ak je hráč pripojený kódom. */
  roomSession?: PripadRoomSession | null
  onRoomSession?: (s: PripadRoomSession | null) => void
  onTokenExpired: () => void
}) {
  const [party, setParty] = useState<PripadRoomSession | null>(roomSession ?? null)
  const [roomPlayers, setRoomPlayers] = useState<{ id: string; name: string; isHost: boolean }[]>([])
  const [roomBusy, setRoomBusy] = useState(false)
  const [roomError, setRoomError] = useState('')
  /** Auth pre akcie prípadu: PIN token, alebo hosťovský prístup
   *  miestnosti (platí len pre práve hraný prípad). */
  const auth = token ?? (party ? pripadRoomAuth(party) : '')
  const canStart = !party || party.isHost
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
  /** Výsledok laboratórnej analýzy — po nej sa text dôkazu aktualizuje. */
  const [labResult, setLabResult] = useState('')
  const [phoneDone, setPhoneDone] = useState(false)
  const [confronted, setConfronted] = useState<Set<number>>(new Set())
  /** Expert doplňujúce odpovede zo servera podľa podozrivého. */
  const [expertAnswers, setExpertAnswers] = useState<Record<number, string>>({})
  const [actionBusy, setActionBusy] = useState(false)
  const [dialogue, setDialogue] = useState('')
  const [penalties, setPenalties] = useState(0)
  const [weatherBlocked, setWeatherBlocked] = useState(false)
  const [dubbing, setDubbing] = useState(() => {
    try { return localStorage.getItem('blizko-pripad-dabing') !== 'off' } catch { return true }
  })
  const [topTimes, setTopTimes] = useState<{ name: string; seconds: number; grade: string }[]>(() => {
    try { return JSON.parse(localStorage.getItem('blizko-pripad-top-chata') ?? '[]') } catch { return [] }
  })
  const [storyLog, setStoryLog] = useState<string[]>([])
  /** Intro najprv, časomiera až potom: kým hráč po intre neklikne
   *  na začatie vyšetrovania, čas stojí a akcie sú zamknuté. */
  const [introDone, setIntroDone] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  // Synchrónne zámky proti dvojkliku: stav (opened/labDone/actionBusy)
  // sa aktualizuje až po prekreslení, takže rýchle dvojkliknutie na
  // odtlačok či laboratórium stihlo strhnúť čas dvakrát.
  const openedRef = useRef<Set<number>>(new Set())
  const actionBusyRef = useRef(false)
  const labDoneRef = useRef(false)
  const phoneDoneRef = useRef(false)
  const codeSolvedRef = useRef(false)
  const hintBusyRef = useRef(false)
  const judgeBusyRef = useRef(false)
  const visitedRoomsRef = useRef<Set<string>>(new Set())
  // Synchronizácia miestnosti: verzia snapshotu, časomiera ako
  // absolútny koniec (endsAt) a poistka proti ozvene vlastného zápisu.
  const roomVersionRef = useRef(0)
  const roomSnapshotJsonRef = useRef('')
  const applyingRemoteUntilRef = useRef(0)
  const endsAtRef = useRef<number | null>(null)
  const pausedLeftRef = useRef<number | null>(null)
  const caseIdxRef = useRef<number | null>(null)
  /** Snapshot sa smie zapisovať až po prvom načítaní miestnosti —
   *  inak by čerstvo pripojený hosť prepísal vyšetrovanie prázdnym
   *  počiatočným stavom skôr, než mu polling dotiahne ten pravý. */
  const roomReadyRef = useRef(false)
  const roomPollFailsRef = useRef(0)
  const addStory = (line: string) =>
    setStoryLog((log) => (log[log.length - 1] === line ? log : [...log, line]))

  const players = useMemo(
    () => party
      ? roomPlayers.map((p) => p.name)
      : names.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
    [names, party, roomPlayers],
  )
  const c = caseData
  const flag = c?.flagship ? FLAGSHIP[c.flagship] : undefined
  const expert = !!flag
  const chata = c?.flagship === 'chata'
  /** Text dôkazu; po laboratórnej analýze nesie aj jej výsledok. */
  const evText = (i: number): string =>
    c && flag && i === flag.labEvidence && labResult
      ? `${c.evidence[i].text} Po analýze: ${labResult}`
      : c?.evidence[i].text ?? ''
  const totalMinutes = expert ? 60 : minutes
  const hintCost = expert ? 5 : difficulty === 'ľahká' ? 3 : difficulty === 'ťažká' ? 8 : 5
  const keyFound = result ? result.verdict.key.filter((i) => opened.has(i)).length : null
  const expertMeta = cases?.find((k) => k.flagship === 'expert')
  const chataMeta = cases?.find((k) => k.flagship === 'chata')
  const archiveCases = (cases ?? []).filter((k) => !k.flagship)

  const onTokenExpiredRef = useRef(onTokenExpired)
  onTokenExpiredRef.current = onTokenExpired
  const fail = (e: unknown, setError: (msg: string) => void) => {
    const msg = e instanceof Error ? e.message : 'Niečo sa pokazilo — skús to znova.'
    if (msg.includes('vypršal') && token) onTokenExpiredRef.current()
    else setError(msg)
  }

  useEffect(() => {
    if (!token) return
    let alive = true
    setListError('')
    listPripadCases(token)
      .then((cs) => { if (alive) setCases(cs) })
      .catch((e) => { if (alive) fail(e, setListError) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, listReload])

  // Časomiera beží od absolútneho konca (endsAt), aby všetky
  // telefóny v miestnosti videli rovnaký čas aj po pripojení
  // uprostred vyšetrovania. Sólo hra si endsAt nastaví pri intre.
  useEffect(() => {
    if (!c || !introDone || paused || result || timedOut) return
    const tick = () => {
      if (endsAtRef.current == null) return
      const s = Math.ceil((endsAtRef.current - Date.now()) / 1000)
      if (s <= 0 && c.flagship !== 'chata') {
        setLeft(0)
        if (c.flagship) setTimedOut(true)
        else setTab('obvinit')
        return
      }
      setLeft(s)
    }
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [c, introDone, paused, result, timedOut])

  useEffect(() => () => {
    stopSpeak()
    audioRef.current?.pause()
  }, [])

  /** Strhne čas za akciu (Expert režim) a ukáže hlášku v dialógu. */
  const spendTime = (mins: number, msg: string) => {
    if (endsAtRef.current != null) endsAtRef.current -= mins * 60_000
    if (pausedLeftRef.current != null) pausedLeftRef.current -= mins * 60
    setLeft((s) => (chata ? s - mins * 60 : Math.max(0, s - mins * 60)))
    setPenalties((p) => p + mins)
    setDialogue(`${msg} (−${mins} min)`)
  }

  /** Dabovaný klip z public/pripad-dabing; pri chybe číta prehliadač. */
  const playClip = async (clip: string, fallbackText: string, pitch = 1) => {
    if (!dubbing) return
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
    if (loadingCase !== null || !canStart) return
    setLoadingCase(i)
    setCaseError('')
    try {
      const data = await getPripadCase(auth, i)
      setCaseData(data)
      setCaseIdx(i)
      caseIdxRef.current = i
      endsAtRef.current = null
      pausedLeftRef.current = null
      setTab('scena')
      const preOpened = !data.expert && difficulty === 'ľahká' ? new Set([0, 7]) : new Set<number>()
      openedRef.current = new Set(preOpened)
      setOpened(preOpened)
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
      setLeft((data.flagship ? 60 : minutes) * 60)
      setPaused(false)
      setTimedOut(false)
      setChoice({ culprit: '', method: '', motive: '', place: '', time: '' })
      setResult(null)
      setJudgeError('')
      setRoom(data.flagship ? FLAGSHIP[data.flagship].startRoom : 'kancelaria')
      visitedRoomsRef.current = new Set(data.flagship ? [FLAGSHIP[data.flagship].startRoom] : [])
      setWeatherBlocked(false)
      setCodeInput('')
      setCodeSolved(false); codeSolvedRef.current = false
      setLabDone(false); labDoneRef.current = false
      setLabResult('')
      setPhoneDone(false); phoneDoneRef.current = false
      actionBusyRef.current = false
      setStoryLog([data.flagship ? STORY[data.flagship].prologue : data.intro])
      setIntroDone(false)
      setConfronted(new Set())
      setExpertAnswers({})
      setPenalties(0)
      setDialogue(data.intro)
      if (data.flagship) void playClip(`${FLAGSHIP[data.flagship].clipPrefix}-intro`, data.intro)
      else speak(`Prípad večera. ${data.title}. ${data.intro}`)
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      setLoadingCase(null)
    }
  }

  const closeCase = () => {
    if (party && !party.isHost) { void leaveRoom(); return }
    setCaseIdx(null)
    caseIdxRef.current = null
    endsAtRef.current = null
    pausedLeftRef.current = null
    setCaseData(null)
    setResult(null)
    setHints([])
    setTimedOut(false)
    stopAudio()
  }

  // --- Miestnosť partie (31. 12. 2026) ---
  // Hostiteľ po PIN-e vytvorí kód, ostatní sa pripoja kódom a menom
  // bez PIN-u. Každá akcia ktoréhokoľvek hráča sa zapíše ako
  // snapshot vyšetrovania a ostatné telefóny si ho do 2 s dotiahnu,
  // takže všetci vidia rovnaké dôkazy, čas aj obvinenie.
  const createRoom = async () => {
    if (!token || roomBusy) return
    setRoomBusy(true)
    setRoomError('')
    try {
      const hostName = players[0] || defaultDetectiveName()
      const session = await createPripadRoom(token, hostName, isTestMode())
      roomVersionRef.current = 0
      roomSnapshotJsonRef.current = ''
      roomReadyRef.current = true
      setParty(session)
      setRoomPlayers([{ id: session.playerId, name: session.name, isHost: true }])
      onRoomSession?.(session)
    } catch (e) {
      setRoomError(e instanceof Error ? e.message : 'Miestnosť sa nepodarilo vytvoriť.')
    } finally {
      setRoomBusy(false)
    }
  }

  const leaveRoom = async () => {
    if (!party) return
    const session = party
    setParty(null)
    setRoomPlayers([])
    roomReadyRef.current = false
    roomVersionRef.current = 0
    roomSnapshotJsonRef.current = ''
    onRoomSession?.(null)
    // Hosť bez PIN-u sa vráti na bránu, hostiteľ pokračuje sólo.
    setCaseIdx(null)
    caseIdxRef.current = null
    setCaseData(null)
    setResult(null)
    stopAudio()
    try { await leavePripadRoom(session) } catch { /* odchod je lokálny aj bez servera */ }
  }

  /** Snapshot celého vyšetrovania na synchronizáciu miestnosti. */
  const buildSnapshot = (): Record<string, unknown> => ({
    caseIdx,
    minutes,
    difficulty,
    introDone,
    endsAt: endsAtRef.current,
    pausedLeft: pausedLeftRef.current,
    paused,
    timedOut,
    leftSec: left,
    opened: [...opened],
    pinned: [...pinned],
    hints,
    room,
    codeSolved,
    labDone,
    labResult,
    phoneDone,
    confronted: [...confronted],
    asked: [...asked],
    expertAnswers,
    trust,
    storyLog,
    dialogue,
    penalties,
    weatherBlocked,
    choice,
    result,
    notes,
    ownRows,
  })

  /** Aplikuje snapshot z iného telefónu (bez ozveny späť na server). */
  const applySnapshot = async (snap: Record<string, unknown>) => {
    applyingRemoteUntilRef.current = Date.now() + 1500
    const numArr = (v: unknown): number[] =>
      Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []
    const nextCase = typeof snap.caseIdx === 'number' ? snap.caseIdx : null
    if (typeof snap.minutes === 'number') setMinutes(snap.minutes)
    if (snap.difficulty === 'ľahká' || snap.difficulty === 'stredná' || snap.difficulty === 'ťažká') {
      setDifficulty(snap.difficulty)
    }
    endsAtRef.current = typeof snap.endsAt === 'number' ? snap.endsAt : null
    pausedLeftRef.current = typeof snap.pausedLeft === 'number' ? snap.pausedLeft : null
    setPaused(snap.paused === true)
    setTimedOut(snap.timedOut === true)
    setIntroDone(snap.introDone === true)
    if (endsAtRef.current != null && snap.introDone === true && !snap.result) {
      setLeft(Math.ceil((endsAtRef.current - Date.now()) / 1000))
    } else if (typeof snap.leftSec === 'number') {
      setLeft(snap.leftSec)
    }
    const openedNext = new Set(numArr(snap.opened))
    openedRef.current = new Set(openedNext)
    setOpened(openedNext)
    setPinned(new Set(numArr(snap.pinned)))
    setHints(Array.isArray(snap.hints) ? snap.hints.filter((h): h is string => typeof h === 'string') : [])
    if (typeof snap.room === 'string') setRoom(snap.room)
    setCodeSolved(snap.codeSolved === true)
    codeSolvedRef.current = snap.codeSolved === true
    setLabDone(snap.labDone === true)
    labDoneRef.current = snap.labDone === true
    setLabResult(typeof snap.labResult === 'string' ? snap.labResult : '')
    setPhoneDone(snap.phoneDone === true)
    phoneDoneRef.current = snap.phoneDone === true
    setConfronted(new Set(numArr(snap.confronted)))
    setAsked(new Set(numArr(snap.asked)))
    setExpertAnswers(
      snap.expertAnswers && typeof snap.expertAnswers === 'object'
        ? (snap.expertAnswers as Record<number, string>)
        : {},
    )
    setTrust(
      snap.trust && typeof snap.trust === 'object'
        ? (snap.trust as Record<number, 'verim' | 'neverim'>)
        : {},
    )
    setStoryLog(Array.isArray(snap.storyLog) ? snap.storyLog.filter((x): x is string => typeof x === 'string') : [])
    setDialogue(typeof snap.dialogue === 'string' ? snap.dialogue : '')
    setPenalties(typeof snap.penalties === 'number' ? snap.penalties : 0)
    setWeatherBlocked(snap.weatherBlocked === true)
    if (snap.choice && typeof snap.choice === 'object') {
      setChoice(snap.choice as typeof choice)
    }
    setResult(
      snap.result && typeof snap.result === 'object'
        ? (snap.result as { score: number; verdict: PripadJudgeResult })
        : null,
    )
    if (typeof snap.notes === 'string') setNotes(snap.notes)
    setOwnRows(
      Array.isArray(snap.ownRows)
        ? (snap.ownRows as { time: string; what: string }[])
        : [],
    )
    if (nextCase !== caseIdxRef.current) {
      caseIdxRef.current = nextCase
      setCaseIdx(nextCase)
      if (nextCase === null) {
        setCaseData(null)
        stopAudio()
      } else {
        try {
          const data = await getPripadCase(auth, nextCase)
          if (caseIdxRef.current === nextCase) {
            setCaseData(data)
            setTab('scena')
            visitedRoomsRef.current = new Set(
              data.flagship ? [FLAGSHIP[data.flagship].startRoom] : [],
            )
          }
        } catch (e) {
          fail(e, setCaseError)
        }
      }
    }
  }

  // Polling miestnosti: hráči + novší snapshot z iného telefónu.
  useEffect(() => {
    if (!party) return
    let alive = true
    const poll = async () => {
      try {
        const view = await getPripadRoomState(party)
        if (!alive) return
        roomReadyRef.current = true
        roomPollFailsRef.current = 0
        setRoomPlayers(view.players)
        if (view.me.isHost !== party.isHost) {
          const next = { ...party, isHost: view.me.isHost }
          setParty(next)
          onRoomSession?.(next)
        }
        if (view.version > roomVersionRef.current && view.snapshot) {
          roomVersionRef.current = view.version
          roomSnapshotJsonRef.current = JSON.stringify(view.snapshot)
          await applySnapshot(view.snapshot)
        } else if (view.version > roomVersionRef.current) {
          roomVersionRef.current = view.version
        }
      } catch (e) {
        // Výpadok siete: ďalší poll o 2 s to dobehne. Miestnosť, ktorá
        // už neexistuje (hostiteľ ju zrušil), hosťa po pár pokusoch
        // pustí späť na bránu namiesto večného čakania.
        const msg = e instanceof Error ? e.message : ''
        if (msg.includes('neexistuje') || msg.includes('nie je prihlásený')) {
          roomPollFailsRef.current += 1
          if (roomPollFailsRef.current >= 3 && alive) {
            setRoomError('Miestnosť už neexistuje — hostiteľ ju zrušil.')
            void leaveRoom()
          }
        }
      }
    }
    void poll()
    const id = window.setInterval(() => void poll(), 2000)
    return () => { alive = false; window.clearInterval(id) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [party?.code, party?.playerToken])

  // Zápis snapshotu po každej akcii (debounce, bez ozveny z pollingu).
  useEffect(() => {
    if (!party || !roomReadyRef.current) return
    if (Date.now() < applyingRemoteUntilRef.current) return
    const snap = buildSnapshot()
    const json = JSON.stringify(snap)
    if (json === roomSnapshotJsonRef.current) return
    const id = window.setTimeout(() => {
      if (Date.now() < applyingRemoteUntilRef.current) return
      const version = roomVersionRef.current + 1
      void syncPripadRoom(party, version, snap)
        .then((res) => {
          if (res.accepted) {
            roomVersionRef.current = res.version
            roomSnapshotJsonRef.current = json
          } else if (res.version > roomVersionRef.current) {
            // Súbeh dvoch telefónov: novší stav si dotiahne polling.
            roomVersionRef.current = res.version
            roomSnapshotJsonRef.current = ''
          }
        })
        .catch(() => { /* ďalšia akcia/polling stav dobehne */ })
    }, 350)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    party, caseIdx, minutes, difficulty, introDone, paused, timedOut,
    opened, pinned, hints, room, codeSolved, labDone, labResult,
    phoneDone, confronted, asked, expertAnswers, trust, storyLog,
    dialogue, penalties, weatherBlocked, choice, result, notes, ownRows,
  ])

  const openHint = async () => {
    if (!c || caseIdx === null || !introDone || hintBusy || hintBusyRef.current || hints.length >= c.hintCount) return
    hintBusyRef.current = true
    setHintBusy(true)
    setHintError('')
    try {
      const hintText = await getPripadHint(auth, caseIdx, hints.length + 1)
      setHints((h) => [...h, hintText])
      if (expert) spendTime(5, 'Nápoveda z centrály.')
    } catch (e) {
      fail(e, setHintError)
    } finally {
      hintBusyRef.current = false
      setHintBusy(false)
    }
  }

  const accuse = async () => {
    if (!c || caseIdx === null || judgeBusy || judgeBusyRef.current || timedOut) return
    judgeBusyRef.current = true
    setJudgeBusy(true)
    setJudgeError('')
    try {
      const verdict = await judgePripad(auth, caseIdx, choice)
      const speed = Math.round((expert ? 10 : 20) * Math.max(0, left / (totalMinutes * 60)))
      const score = Math.min(100, Math.max(0, verdict.baseScore + speed - (expert ? 0 : hints.length * hintCost)))
      endsAtRef.current = null
      pausedLeftRef.current = null
      setResult({ score, verdict })
      stopAudio()
      if (
        chata &&
        verdict.parts[0]?.ok &&
        !isTestMode() &&
        !players.some((name) => isTestPlayerName(name))
      ) {
        const seconds = 60 * 60 - left
        const entry = { name: players.join(', ') || 'Detektív', seconds, grade: allPartsOkForGrade(verdict, hints.length, left) }
        setTopTimes((prev) => {
          const next = [...prev, entry].sort((a, b) => a.seconds - b.seconds).slice(0, 10)
          try { localStorage.setItem('blizko-pripad-top-chata', JSON.stringify(next)) } catch { /* ignore */ }
          return next
        })
      }
      if (flag?.revealClip && dubbing) void playClip(flag.revealClip, verdict.reveal)
      else if (dubbing) speak(score >= 80 ? 'Výborne, prípad je vyriešený.' : 'Obvinenie je podané. Pozrite si odhalenie prípadu.')
    } catch (e) {
      fail(e, setJudgeError)
    } finally {
      judgeBusyRef.current = false
      setJudgeBusy(false)
    }
  }

  /** Expert: dôkaz zamknutý za kódom skladu / laboratórnou analýzou. */
  const evidenceLocked = (i: number): string | null => {
    if (!c) return null
    if (flag) {
      const ownerRoom = flag.rooms.find((r) => r.evidence.includes(i))
      if (ownerRoom && ownerRoom.id !== room && i !== flag.labEvidence) {
        return `📍 Tento dôkaz je v miestnosti ${ownerRoom.label.replace(' 🔒', '')}. Presuňte sa tam na mape (−2 min).`
      }
      if (i === flag.codeEvidence && !codeSolved) return flag.codeLockText
      if (chata && i === 11 && !codeSolved) return '🔒 Do podkrovia sa dostanete len tajnou chodbou z pivnice. Najprv otvorte pivnicu kódom.'
      if (i === flag.labEvidence && !labDone) return flag.labLockText
      return null
    }
    if (difficulty === 'ťažká' && c.evidence[i].kind === 'Laboratórium' && opened.size < 4 && !opened.has(i)) {
      return '🔒 Laboratórium: najprv otvorte 4 dôkazy'
    }
    return null
  }

  const openEvidence = (i: number, free = false) => {
    if (!c || opened.has(i) || openedRef.current.has(i)) return
    if (!introDone) { setDialogue('Najprv si vypočujte intro príbehu. Časomiera sa spustí až po kliknutí na Začať vyšetrovanie.'); return }
    const lock = evidenceLocked(i)
    if (lock) { setDialogue(lock); return }
    openedRef.current.add(i)
    setOpened((o) => new Set(o).add(i))
    addStory(c.flagship ? STORY[c.flagship].evidenceStory[i] ?? genericEvidenceStory(c.evidence[i].kind) : genericEvidenceStory(c.evidence[i].kind))
    // Expert: preskúmanie dôkazu stojí minútu, nech sa neoplatí
    // otvárať všetko naslepo. Úlohy (lab/sklad) majú vlastnú cenu.
    if (expert && !free) spendTime(1, evText(i))
    else setDialogue(evText(i))
  }

  const moveRoom = (id: string) => {
    if (id === room || !flag || !introDone) return
    if (chata && id === 'podkrovie' && !codeSolved) {
      setDialogue('🔒 Do podkrovia vedie len tajná chodba z pivnice. Pivnica je zamknutá na kód.')
      return
    }
    setRoom(id)
    const r = flag.rooms.find((x) => x.id === id)
    if (!visitedRoomsRef.current.has(id)) {
      visitedRoomsRef.current.add(id)
      addStory(`Prvýkrát vstupujete do miestnosti ${r?.label.replace(' 🔒', '') ?? id}. Pozrite sa, čo tu príbeh ukryl.`)
    }
    if (chata && !weatherBlocked && opened.size >= 6) {
      setWeatherBlocked(true)
      spendTime(5, `🌨️ Vietor zavalil chodbu snehom a presun do miestnosti ${r?.label.replace(' 🔒', '') ?? id} trval dlhšie.`)
      return
    }
    spendTime(2, `Presun: ${r?.label.replace(' 🔒', '') ?? id}.`)
  }

  const tryCode = async () => {
    if (actionBusy || actionBusyRef.current || codeSolvedRef.current) return
    actionBusyRef.current = true
    setActionBusy(true)
    try {
      const r = await expertPripadAction(auth, 'code', codeInput.trim(), undefined, caseIdx ?? undefined)
      if (r.ok) {
        codeSolvedRef.current = true
        setCodeSolved(true)
        addStory(chata ? 'Pivnica je otvorená a za sudmi čaká tajná chodba do podkrovia.' : 'Sklad je otvorený. To, čo visí na vešiaku, mení celý príbeh.')
        if (c?.flagship && flag) addStory(STORY[c.flagship].evidenceStory[flag.codeEvidence] ?? '')
        if (flag) { openedRef.current.add(flag.codeEvidence); setOpened((o) => new Set(o).add(flag.codeEvidence)) }
        setDialogue(`${r.text} ${flag ? c?.evidence[flag.codeEvidence].text ?? '' : ''}`)
      } else {
        setCodeInput('')
        spendTime(5, r.text)
      }
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      actionBusyRef.current = false
      setActionBusy(false)
    }
  }

  /** Expert úloha zo servera: laboratórium / obnovenie správy. */
  const expertTask = async (action: 'lab' | 'phone') => {
    if (actionBusy || actionBusyRef.current) return
    if (action === 'lab' && labDoneRef.current) return
    if (action === 'phone' && phoneDoneRef.current) return
    actionBusyRef.current = true
    setActionBusy(true)
    try {
      const r = await expertPripadAction(auth, action, undefined, undefined, caseIdx ?? undefined)
      if (action === 'lab') {
        labDoneRef.current = true
        setLabDone(true)
        setLabResult(r.text)
        addStory('Laboratórium prehovorilo. Stopa, ktorá bola len podozrením, je teraz dôkazom.')
        if (c?.flagship && flag) addStory(STORY[c.flagship].evidenceStory[flag.labEvidence] ?? '')
        if (flag) { openedRef.current.add(flag.labEvidence); setOpened((o) => new Set(o).add(flag.labEvidence)) }
      } else {
        phoneDoneRef.current = true
        setPhoneDone(true)
        addStory('Zmazaná správa je späť. Niekto dúfal, že ju už nikto neuvidí.')
      }
      spendTime(5, r.text)
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      actionBusyRef.current = false
      setActionBusy(false)
    }
  }

  /** Doplňujúca otázka: Expert odpoveď vydá server (−2 min),
   *  páchateľ bez konfrontácie uhýba. Archív ako doteraz. */
  const askFollowup = async (i: number) => {
    if (!c || asked.has(i) || actionBusy || actionBusyRef.current) return
    if (!expert) {
      setAsked((a) => new Set(a).add(i))
      return
    }
    actionBusyRef.current = true
    setActionBusy(true)
    try {
      const r = await expertPripadAction(auth, 'followup', i, undefined, caseIdx ?? undefined)
      setAsked((a) => new Set(a).add(i))
      setExpertAnswers((m) => ({ ...m, [i]: r.text }))
      spendTime(2, r.text)
      if (r.clip) void playClip(r.clip, r.text, flag?.pitches[i] ?? 1)
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      actionBusyRef.current = false
      setActionBusy(false)
    }
  }

  const confront = async (suspect: number, evIdx: number) => {
    if (!c || actionBusy || actionBusyRef.current) return
    actionBusyRef.current = true
    setActionBusy(true)
    try {
      const r = await expertPripadAction(auth, 'confront', suspect, evIdx, caseIdx ?? undefined)
      if (r.ok) {
        setConfronted((s) => new Set(s).add(suspect))
        setAsked((a) => new Set(a).add(suspect))
        setExpertAnswers((m) => ({ ...m, [suspect]: r.text }))
        setTrust((t) => ({ ...t, [suspect]: 'neverim' }))
        addStory(`Konfrontácia zlomila klamstvo. ${c.suspects[suspect].split('–')[0].trim()} mení výpoveď a príbeh sa posúva ďalej.`)
        setDialogue(`Konfrontácia zabrala. ${c.suspects[suspect].split('–')[0].trim()} mení výpoveď: ${r.text}`)
        if (r.clip) void playClip(r.clip, r.text, flag?.pitches[suspect] ?? 1)
      } else {
        spendTime(3, r.text)
      }
    } catch (e) {
      fail(e, setCaseError)
    } finally {
      actionBusyRef.current = false
      setActionBusy(false)
    }
  }

  const overtime = left < 0
  const absLeft = Math.abs(left)
  const mm = String(Math.floor(absLeft / 60)).padStart(2, '0')
  const ss = String(absLeft % 60).padStart(2, '0')
  const clock = `${overtime ? '+' : ''}${mm}:${ss}`
  const elapsedSec = totalMinutes * 60 - left
  const elapsedClock = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(elapsedSec % 60).padStart(2, '0')}`
  const allPartsOk = result?.verdict.parts.every((p) => p.ok) ?? false
  const culpritOk = result?.verdict.parts[0]?.ok ?? false
  const grade = !result ? ''
    : chata
      ? allPartsOk && hints.length === 0 && left >= 15 * 60 ? 'S'
        : allPartsOk ? 'A'
        : culpritOk && result.score >= 70 ? 'B'
        : result.score >= 50 ? 'C' : 'F'
      : expert
      ? allPartsOk && hints.length === 0 && left >= 20 * 60 ? 'S'
        : allPartsOk ? 'A'
        : culpritOk && result.score >= 70 ? 'B'
        : result.score >= 50 ? 'C' : 'F'
      : result.score >= 95 ? 'S' : result.score >= 85 ? 'A' : result.score >= 70 ? 'B' : result.score >= 50 ? 'C' : 'F'
  const objective = !c ? ''
    : result ? 'Prípad uzavretý.'
    : !introDone ? 'Vypočujte si intro príbehu. Časomiera zatiaľ stojí.'
    : opened.size === 0 ? (expert ? 'Preskúmajte miestnosť, v ktorej stojíte, a otvorte prvý dôkaz.' : 'Preskúmajte miesto činu a otvorte prvý dôkaz.')
    : flag && opened.has(flag.labPrereq) && !labDone ? 'Odtlačok máte. Pošlite ho do laboratória v záložke Dôkazy (−5 min).'
    : flag && !codeSolved && opened.size >= 3 ? (chata ? 'Nájdite kód pivnice (indícia je v jedálni) a otvorte ju na mape.' : 'Nájdite kód skladu (indícia je v kancelárii) a otvorte ho na mape.')
    : flag && confronted.size === 0 && opened.size >= 4 ? 'Vypočujte podozrivých a konfrontujte toho, komu dôkaz nesedí s výpoveďou.'
    : flag && opened.size >= flag.accuseGate && confronted.size > 0 ? 'Máte dosť dôkazov na obvinenie. Môžete obviniť, alebo ešte zbierať istotu.'
    : opened.size < c.evidence.length ? 'Prechádzajte miestnosti na mape, zbierajte dôkazy a spájajte ich na nástenke.'
    : 'Máte všetky dôkazy. Podajte jediné obvinenie.'
  const chapters = c?.flagship ? STORY[c.flagship].chapters : GENERIC_CHAPTERS
  const chapterIdx = !c ? 0
    : result || (flag ? opened.size >= flag.accuseGate && confronted.size > 0 : opened.size >= c.evidence.length) ? 3
    : opened.size >= Math.ceil(c.evidence.length * 2 / 3) ? 2
    : opened.size >= Math.max(1, Math.ceil(c.evidence.length / 3)) ? 1
    : 0
  const chapter = chapters[chapterIdx]

  if (!c && party && !token) {
    // Hosť bez PIN-u: čaká, kým hostiteľ vyberie prípad. Kód aj
    // hráči sú vidieť, prípad sa otvorí sám zo snapshotu.
    return (
      <section className="pripad-panel">
        <div className="pripad-roombox">
          <p className="pripad-kicker">MIESTNOSŤ PRÍPADU VEČERA</p>
          <p className="pripad-room-code">{party.code}</p>
          <p>Si pripojený ako <strong>{party.name}</strong>. {party.isHost
            ? 'Si hostiteľ, ale PIN ti vypršal alebo si obnovil stránku — odíď z miestnosti a zadaj PIN znova, prípad potom vyberieš ty.'
            : 'PIN netreba — vyšetrovanie sa ti otvorí samo, keď hostiteľ vyberie prípad.'}</p>
          <p className="label">👥 Pripojení hráči ({roomPlayers.length}/10)</p>
          <div className="pripad-room-players">
            {roomPlayers.map((pl) => (
              <span key={pl.id} className="pripad-room-player">{pl.isHost ? '👑 ' : ''}{pl.name}</span>
            ))}
            {roomPlayers.length === 0 && <span className="pripad-muted">Načítavam hráčov…</span>}
          </div>
          {!party.isHost && <p className="pripad-muted"><span className="spinner" aria-hidden="true" /> Čaká sa na hostiteľa…</p>}
          {roomError && <p className="pripad-alert" role="alert">{roomError}</p>}
          {caseError && <p className="pripad-alert" role="alert">{caseError}</p>}
          <button type="button" className="btn ghost" onClick={() => void leaveRoom()}>🚪 Odísť z miestnosti</button>
        </div>
      </section>
    )
  }

  if (!c) {
    return (
      <section className="pripad-panel">
        <div className="pripad-roombox">
          <p className="pripad-kicker">👥 HRAŤ S PARTIOU NA VIACERÝCH TELEFÓNOCH</p>
          {!party ? (
            <>
              <p>Vytvor miestnosť a ukáž partii kód. Ostatní sa pripoja kódom a menom — <strong>PIN im netreba</strong> a vyšetrovanie budete mať všetci rovnaké na každom telefóne.</p>
              <button type="button" className="btn pripad-start" disabled={roomBusy} onClick={() => void createRoom()}>
                {roomBusy ? 'Vytváram miestnosť…' : '🔑 Vytvoriť miestnosť pre partiu'}
              </button>
            </>
          ) : (
            <>
              <p className="pripad-muted small">Kód miestnosti — ukáž ho partii (pripojenie kódom na domovskej obrazovke alebo cez Prípad večera):</p>
              <p className="pripad-room-code">{party.code}</p>
              <div className="pripad-room-qr">
                <Suspense fallback={null}>
                  <QRCodeSVG value={`https://blizko.win/?code=${party.code}`} size={132} fgColor="#171233" bgColor="#ffffff" />
                </Suspense>
              </div>
              <p className="pripad-muted small">Alebo nech partia naskenuje QR fotoaparátom — stačí zadať meno.</p>
              <p className="label">👥 Pripojení hráči ({roomPlayers.length}/10)</p>
              <div className="pripad-room-players">
                {roomPlayers.map((pl) => (
                  <span key={pl.id} className="pripad-room-player">{pl.isHost ? '👑 ' : ''}{pl.name}</span>
                ))}
                {roomPlayers.length === 0 && <span className="pripad-muted">Zatiaľ len ty — čaká sa na partiu…</span>}
              </div>
              <p className="pripad-muted small">Vyber prípad nižšie a partii sa otvorí na všetkých telefónoch naraz.</p>
              <button type="button" className="btn ghost small" onClick={() => void leaveRoom()}>🚪 Zrušiť miestnosť</button>
            </>
          )}
          {roomError && <p className="pripad-alert" role="alert">{roomError}</p>}
        </div>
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

        <div className="pripad-hero">
          <ExhibitImage name="chata-scena" alt="" className="pripad-hero-img" />
          <div className="pripad-hero-shade" />
          <div className="pripad-hero-text">
            <p className="pripad-kicker">DRUHÝ PRÍPAD · DABING · 60:00 ZÁKLAD</p>
            <h2>Čaj o ôsmej</h2>
            <p>Horská chata, snehová búrka a päť ľudí, ktorí nemôžu odísť. Majiteľ po večernom čaji skolaboval, prežil, ale nič si nepamätá. Kto dá skôr ako za 60 minút, patrí do top tabuľky. Po limite hra pokračuje ďalej.</p>
            <div className="pripad-hero-meta">
              <span>👥 1–10 hráčov</span><span>⏱️ základ 60 min</span><span>🔎 16 dôkazov</span><span>🎙️ dabované výpovede</span><span>⭐ 2,99 €</span>
            </div>
            <button
              type="button"
              className="btn pripad-start"
              disabled={!chataMeta || loadingCase !== null}
              aria-busy={chataMeta !== undefined && loadingCase === chataMeta.index}
              onClick={() => chataMeta && void start(chataMeta.index)}
            >
              {loadingCase !== null && chataMeta && loadingCase === chataMeta.index ? 'Otváram prípad…' : '▶ Začať Čaj o ôsmej'}
            </button>
            <p className="pripad-muted small">Prvý prípad je zadarmo, druhý bude za 2,99 € s prístupom cez kód na e-mail. Zatiaľ je v testovaní zadarmo.</p>
            {topTimes.length > 0 && (
              <div className="pripad-top">
                <p className="label">🏆 Top tabuľka — Čaj o ôsmej</p>
                <ol>
                  {topTimes.map((t, i) => (
                    <li key={i}>{t.name} — {String(Math.floor(t.seconds / 60)).padStart(2, '0')}:{String(t.seconds % 60).padStart(2, '0')}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>

        {!party && (
          <label className="pripad-field">
            Hráči na tomto telefóne (mená oddelené čiarkou, max 10)
            <input value={names} onChange={(e) => setNames(e.target.value)} maxLength={200} />
          </label>
        )}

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

  const roomDef = flag?.rooms.find((r) => r.id === room)

  return (
    <section className="pripad-panel in-game">
      <header className="pripad-hud">
        <div className="hud-title">
          <span className="hud-kicker">{chata ? 'DRUHÝ PRÍPAD' : expert ? 'EXPERT PRÍPAD' : `SPIS č. ${String((caseIdx ?? 0) + 1).padStart(2, '0')}`}</span>
          <strong>{c.title}</strong>
        </div>
        <div className="hud-stats">
          <span className={left < 300 && introDone ? 'hud-timer low' : 'hud-timer'}>{introDone ? `⏱️ ${clock}${chata && overtime ? ' nad limit' : ''}` : `⏸️ intro · ${clock}`}</span>
          <span>🔎 {opened.size}/{c.evidence.length}</span>
          <span>🗝️ {keyFound ?? '?'}/{c.keyCount}</span>
          <span>👥 {players.length || 1}</span>
          {party && <span>🔑 {party.code}</span>}
        </div>
        <div className="hud-actions">
          {expert && (
            <button type="button" className="btn ghost small" onClick={() => {
              const next = !dubbing
              setDubbing(next)
              try { localStorage.setItem('blizko-pripad-dabing', next ? 'on' : 'off') } catch { /* ignore */ }
              if (!next) stopAudio()
            }}>
              {dubbing ? '🔊 Dabing zapnutý' : '🔇 Dabing vypnutý'}
            </button>
          )}
          {canStart && (
            <button type="button" className="btn ghost small" onClick={() => {
              if (!paused) { pausedLeftRef.current = left; endsAtRef.current = null }
              else { endsAtRef.current = Date.now() + left * 1000; pausedLeftRef.current = null }
              setPaused((p) => !p)
            }}>
              {paused ? '▶️ Pokračovať' : '⏸️ Pauza'}
            </button>
          )}
          <button type="button" className="btn ghost small" onClick={closeCase}>{party && !party.isHost ? '🚪 Odísť z miestnosti' : '← Spisy'}</button>
        </div>
      </header>
      <p className="hud-objective">🎯 {introDone ? objective : 'Vypočujte si intro príbehu. Časomiera zatiaľ stojí.'}</p>
      {paused && (
        <section className="pripad-alert" role="status" aria-label="Pauza">
          <h3>⏸️ Pauza</h3>
          <p>Časomiera stojí. {party && !party.isHost
            ? 'Pokračovať môže hostiteľ.'
            : 'Pokračuje sa presne tam, kde sa prestalo.'}</p>
          {canStart && (
            <button type="button" className="btn pripad-start" onClick={() => {
              endsAtRef.current = Date.now() + left * 1000
              pausedLeftRef.current = null
              setPaused(false)
            }}>
              ▶️ Pokračovať
            </button>
          )}
        </section>
      )}
      {timedOut && !result && (
        <div className="pripad-timeout" role="alert">
          <h3>⏰ Čas vypršal</h3>
          <p>60 minút je preč a obvinenie nepadlo. Páchateľ medzitým zmizol aj s peniazmi. Expert prípad zvládnu len tí najlepší — skúste to znova a šetrite čas na presunoch a analýzach.</p>
          {canStart
            ? <button type="button" className="btn pripad-start" onClick={() => caseIdx !== null && void start(caseIdx)}>↻ Skúsiť znova</button>
            : <p className="pripad-muted">Hostiteľ môže prípad spustiť znova.</p>}
          <button type="button" className="btn ghost" onClick={closeCase}>{party && !party.isHost ? '🚪 Odísť z miestnosti' : '← Spisy'}</button>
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
          <button key={t} type="button" className={tab === t ? 'active' : ''} disabled={!introDone && t !== 'scena'} onClick={() => setTab(t)}>{label}</button>
        ))}
      </nav>

      {tab === 'scena' && (
        <div className="pripad-scene-wrap">
          <article className="pripad-chapter">
            <p className="pripad-kicker">KAPITOLA {chapterIdx + 1} / 4</p>
            <h3>{chapter.title}</h3>
            <p>{opened.size === 0 ? (c.flagship ? STORY[c.flagship].prologue : c.intro) : chapter.text}</p>
            {!introDone && (
              <div className="pripad-actions">
                <button type="button" className="btn pripad-start" onClick={() => { stopAudio(); endsAtRef.current = Date.now() + left * 1000; pausedLeftRef.current = null; setIntroDone(true); addStory('Vyšetrovanie sa začalo. Časomiera beží.') }}>
                  ▶ Začať vyšetrovanie — spustiť časomieru
                </button>
                <span className="pripad-muted small">⏸️ Čas zatiaľ stojí, intro si môžete vypočuť celé.</span>
              </div>
            )}
            <div className="chapter-dots" aria-label={`Kapitola ${chapterIdx + 1} zo 4`}>
              {chapters.map((ch, i) => <span key={ch.title} className={i <= chapterIdx ? 'done' : ''} />)}
            </div>
          </article>
          <div className="pripad-scene">
            <ExhibitImage name={c.scene} alt="Miesto činu" className="pripad-scene-img" />
            {(flag
              ? flag.hotspots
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
              {flag && dubbing && (
                playing === `${flag.clipPrefix}-intro`
                  ? <button type="button" className="btn ghost small" onClick={stopAudio}>⏹️ Zastaviť dabing</button>
                  : <button type="button" className="btn ghost small" onClick={() => void playClip(`${flag.clipPrefix}-intro`, c.intro)}>▶️ Prehrať úvod (dabing)</button>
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
                <button key={s} type="button" disabled={!introDone} className={`pripad-suspect${trust[i] === 'neverim' ? ' doubted' : ''}`} onClick={() => setTab('vypovede')}>
                  <SuspectFace name={s} index={i} expert={expert} big portraits={flag?.portraits} />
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
              disabled={!introDone || hintBusy || hints.length >= c.hintCount}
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
            <ExhibitImage name={flag?.mapImage ?? 'expert-mapa'} alt={flag?.mapAlt ?? 'Mapa'} className="pripad-map-img" />
            {(flag?.rooms ?? []).map((r) => (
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
          {flag && room === flag.codeRoom && !codeSolved && (
            <div className="pripad-codebox">
              <p>🔒 <strong>{chata ? 'Pivnica' : 'Sklad'} je zamknutá na štvorciferný kód.</strong> {chata ? 'Indícia je v jedálni na kalendári.' : 'Indícia je v kancelárii na stene.'} Zlý kód stojí 5 minút.</p>
              <div className="code-row">
                <input
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  inputMode="numeric"
                  placeholder="••••"
                  aria-label="Kód zámku"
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
                disabled={labDone || !opened.has(flag?.labPrereq ?? 1) || actionBusy}
                onClick={() => void expertTask('lab')}
              >
                🧪 Laboratórna analýza (−5 min){labDone ? ' ✅' : !opened.has(flag?.labPrereq ?? 1) ? ' · najprv odtlačok' : ''}
              </button>
              <button
                type="button"
                className="btn ghost small"
                disabled={phoneDone || !opened.has(flag?.phonePrereq ?? 6) || actionBusy}
                onClick={() => void expertTask('phone')}
              >
                📱 Obnoviť zmazanú správu (−5 min){phoneDone ? ' ✅' : !opened.has(flag?.phonePrereq ?? 6) ? ' · najprv telefón' : ''}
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
                  <header><span>{e.icon} D-{String(i + 1).padStart(2, '0')} · {e.kind}</span>{players.length > 1 && <small>u hráča: {owner}</small>}</header>
                  {opened.has(i) ? (
                    <>
                      <button type="button" className="exhibit-zoom" onClick={() => setZoom(i)} aria-label={`Zväčšiť dôkaz ${e.kind}`}>
                        <Exhibit kind={e.kind} icon={e.icon} text={evText(i)} scene={c.scene} expert={expert} />
                        <span className="zoom-hint">🔍 ťukni pre zväčšenie</span>
                      </button>
                      <p>{evText(i)}</p>
                      <p className="story-note">📖 {c.flagship ? STORY[c.flagship].evidenceStory[i] ?? genericEvidenceStory(e.kind) : genericEvidenceStory(e.kind)}</p>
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
                      <small>D-{String(i + 1).padStart(2, '0')} · {e.kind}{players.length > 1 ? ` · u hráča: ${owner}` : ''}</small>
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
            const clip = `${flag?.clipPrefix ?? 'expert'}-vypoved-${i}`
            const qClip = `${flag?.clipPrefix ?? 'expert'}-otazka-${i}`
            return (
              <article key={s} className={`pripad-card interrogation${trust[i] === 'neverim' ? ' doubted' : ''}`}>
                <div className="interrogation-main">
                  <SuspectFace name={c.suspects[i]} index={i} expert={expert} big portraits={flag?.portraits} />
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
                          onClick={() => expert ? void playClip(clip, s, flag?.pitches[i] ?? 1) : (setPlaying(clip), speak(s, [0.85, 1.15, 0.95, 1.05][i % 4], () => setPlaying(null)))}
                        >
                          ▶️ {expert ? (dubbing ? 'Prehrať dabing' : 'Dabing je vypnutý') : 'Prehrať audiozáznam'}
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
          {c.flagship === 'expert' && <ExhibitImage name="expert-podozrivi" alt="Podozriví" className="board-lineup" />}
          <div className="pripad-board-suspects">
            {c.suspects.map((s, i) => (
              <article key={s} className="pripad-board-suspect">
                <SuspectFace name={s} index={i} expert={expert} portraits={flag?.portraits} />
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
                <Exhibit kind={c.evidence[i].kind} icon={c.evidence[i].icon} text={evText(i)} scene={c.scene} expert={expert} />
                <p>{evText(i)}</p>
              </article>
            </div>
          ))}
        </div>
      )}

      {tab === 'zapisnik' && (
        <div className="pripad-notebook">
          <h3>📓 Zápisník detektíva</h3>
          <p className="label">📖 Príbeh vyšetrovania — kapitola {chapterIdx + 1}: {chapter.title}</p>
          <ol className="story-log">
            {storyLog.map((line, i) => <li key={i}>{line}</li>)}
          </ol>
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
          <article className="pripad-chapter">
            <p className="pripad-kicker">POSLEDNÁ KAPITOLA</p>
            <h3>{chapters[3].title}</h3>
            <p>{chapters[3].text}</p>
          </article>
          <p>⚖️ Obvinenie máte len <strong>jedno</strong>. {expert ? 'Zlé obvinenie znamená koniec prípadu — žiadny druhý pokus.' : 'Čiastočné body za každú správnu časť, bonus za rýchlosť.'}</p>
          <div className="accuse-progress" aria-label="Vyplnené časti obvinenia">
            {(['culprit', 'method', 'motive', 'place', 'time'] as const).map((k) => <span key={k} className={choice[k] ? 'done' : ''} />)}
          </div>
          <p className="pripad-muted small">Vyplnené {Object.values(choice).filter(Boolean).length}/5 častí. Pred podaním si skontrolujte nástenku a zápisník.</p>
          {flag && (opened.size < flag.accuseGate || confronted.size === 0) && (
            <p className="pripad-alert">⚖️ Obvinenie sa podáva až s dôkazmi: otvorených {opened.size}/{flag.accuseGate} dôkazov a aspoň jedna úspešná konfrontácia ({confronted.size}/1). Hádanie naslepo tu neprejde.</p>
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
            disabled={judgeBusy || !choice.culprit || !choice.method || !choice.motive || !choice.place || !choice.time || (!!flag && (opened.size < flag.accuseGate || confronted.size === 0))}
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
            {chata ? ` · čas riešenia ${elapsedClock}${overtime ? ' (nad 60 min, hra pokračovala)' : ' — pod 60 min, patrí do top tabuľky 🏆'}` : ` · zostávajúci čas ${clock}`}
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
            <header className="doc-head"><span>EPILÓG — ODHALENIE PRÍPADU</span></header>
            <p>{result.verdict.reveal}</p>
            {c.flagship && <p className="story-note">📖 {STORY[c.flagship].closing}</p>}
          </article>
          {chata && topTimes.length > 0 && (
            <div className="pripad-top">
              <p className="label">🏆 Top tabuľka — Čaj o ôsmej</p>
              <ol>
                {topTimes.map((t, i) => (
                  <li key={i}>{t.name} — {String(Math.floor(t.seconds / 60)).padStart(2, '0')}:{String(t.seconds % 60).padStart(2, '0')}</li>
                ))}
              </ol>
            </div>
          )}
          <div className="pripad-actions">
            {canStart && <button type="button" className="btn pripad-start" onClick={() => caseIdx !== null && void start(caseIdx)}>↻ Hrať znova</button>}
            <button type="button" className="btn ghost" onClick={closeCase}>{party && !party.isHost ? '🚪 Odísť z miestnosti' : 'Ďalší prípad'}</button>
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
            <Exhibit kind={c.evidence[zoom].kind} icon={c.evidence[zoom].icon} text={evText(zoom)} scene={c.scene} expert={expert} />
            <p>{evText(zoom)}</p>
          </div>
        </div>
      )}
    </section>
  )
}
