// Súboj mozgov — krčmový kvízový večer v ?BLIZKO! (brožúra 16. 12. 2026).
// Tri obrazovky: tím (jeden telefón na tím), moderátor a TV (obe zamknuté
// PIN-om). Hráči vidia len tímovú obrazovku; počas čakania a prestávok
// môžu hrať hry z ?BLIZKO!, počas otázky sú hry zamknuté.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import jsQR from 'jsqr'
import './suboj.css'
import {
  subojApi,
  subscribeSubojChanged,
  loadSubojSession,
  saveSubojSession,
  clearSubojSession,
  readSubojStats,
  recordSubojResult,
  SUBOJ_THEMES,
  BREAK_CHOICES,
  breakModeLabel,
  normalizeSubojView,
  type SubojSession,
  type SubojView,
  type SubojAnswerAck,
  type SubojArchive,
  type SubojLeague,
  type SubojCustomQuestionInput,
} from '../lib/suboj'
import { isTestMode } from '../lib/game'
import { soundEnabled } from '../lib/sounds'
import { bodWord, clovekWord, skPlural, timWord } from '../lib/sk'

export interface SubojProfile {
  name: string
  avatar: string
  color: string
}

interface Props {
  initialCode?: string
  profile: SubojProfile
  onClose: () => void
  /** Otvorí hru z ?BLIZKO! počas čakania/prestávky (návrat cez banner). */
  onPlayGame: (mode: string) => void
}

const LETTERS = ['A', 'B', 'C', 'D']
/** Inštruktážne video (Daniel 18. 12. 2026): moderátor ho tlačidlom
 *  v lobby pustí na TV. Súbor sa načítava len na TV/moderátorovi,
 *  tímy ho nesťahujú. */
const INTRO_VIDEO_FILE = '/suboj/instruktazne-video-v1.b64.txt'
const INTRO_VIDEO_POSTER_FILE = '/suboj/instruktazne-video-v1-poster.b64.txt'

/** Video aj poster sú v public/ ako base64 text (snapshot push na
 *  GitHub berie len UTF-8 súbory, ako intrá hier). Dekódujú sa raz
 *  a cachujú; sťahujú sa len na TV a u moderátora, tímy nie. */
let introVideoUrlPromise: Promise<string> | null = null
function loadIntroVideoUrl(): Promise<string> {
  if (!introVideoUrlPromise) {
    introVideoUrlPromise = fetch(INTRO_VIDEO_FILE)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('video'))))
      .then((t) => {
        const bin = atob(t.replace(/\s/g, ''))
        const bytes = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
        return URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }))
      })
    introVideoUrlPromise.catch(() => { introVideoUrlPromise = null })
  }
  return introVideoUrlPromise
}
let introPosterUrlPromise: Promise<string> | null = null
function loadIntroPosterUrl(): Promise<string> {
  if (!introPosterUrlPromise) {
    introPosterUrlPromise = fetch(INTRO_VIDEO_POSTER_FILE)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('poster'))))
      .then((t) => `data:image/jpeg;base64,${t.replace(/\s/g, '')}`)
    introPosterUrlPromise.catch(() => { introPosterUrlPromise = null })
  }
  return introPosterUrlPromise
}
const SHAPES = ['▲', '◆', '●', '■']
const ANSWER_CLS = ['a', 'b', 'c', 'd']

/** Pripravené balíčky rozdelené na kategórie (len moderátor pri vytváraní). */
const PACK_GROUPS: { label: string; test: (id: string) => boolean }[] = [
  { label: 'Všeobecné', test: (id) => /^balik\d+$/.test(id) },
  { label: '🇸🇰 Slovensko', test: (id) => /^balikSK\d+$/.test(id) },
  { label: '🎄 Vianočné', test: (id) => /^balikV\d+$/.test(id) },
  { label: '🖼️ Obrázkové', test: (id) => /^balikO\d+$/.test(id) },
  { label: '🎬 Filmy, rozprávky a seriály', test: (id) => /^balikF\d+$/.test(id) },
  { label: '🎵 Hudobné kvízy', test: (id) => /^balikM\d+$/.test(id) },
]

/** Body sú vždy celé čísla — žiadne desatinné čísla. */
function fmtPts(n: number): string {
  return String(Math.round(n))
}

const BREAK_GAMES: { mode: string; label: string; color: string }[] = [
  { mode: 'blizko', label: '🕵️ ?BLIZKO!', color: '#ffd23f' },
  { mode: 'hadaj', label: '🦜 Hádaj slovo', color: '#7be495' },
  { mode: 'chameleon', label: '🦎 Chameleón', color: '#69f0ae' },
  { mode: 'cmaranica', label: '✏️ Čmáranica', color: '#ff8a65' },
  { mode: 'hadajkto', label: '🔍 Hádaj kto', color: '#ff4fa3' },
  { mode: 'schody', label: '🐿️ Slovné schody', color: '#d4e157' },
  { mode: 'asociacie', label: '🔥 Horúci symbol', color: '#2dd4bf' },
  { mode: 'neprezrad', label: '🔒 Neprezraď!', color: '#90caf9' },
  { mode: 'kviz', label: '🦉 Krčmový kvíz', color: '#ffcc80' },
  { mode: 'pesnicka', label: '🎵 Hádaj pesničku', color: '#f48fb1' },
  { mode: 'obrazok', label: '🤖 Čo je to?', color: '#80deea' },
]

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : 'Niečo sa pokazilo — skúste to znova.'
}

/** Zvuky automatu (retro pípnutia) — rešpektujú vypnutý zvuk v profile. */
let audioCtx: AudioContext | null = null
function beep(freq: number, ms = 120, delay = 0, type: OscillatorType = 'square') {
  if (!soundEnabled()) return
  try {
    audioCtx = audioCtx ?? new AudioContext()
    const t = audioCtx.currentTime + delay
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.06, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000)
    osc.connect(gain).connect(audioCtx.destination)
    osc.start(t)
    osc.stop(t + ms / 1000)
  } catch {
    /* zvuk je doplnok */
  }
}
const sfx = {
  coin: () => { beep(988, 90); beep(1319, 160, 0.09) },
  start: () => { beep(523, 110); beep(659, 110, 0.11); beep(784, 180, 0.22) },
  correct: () => { beep(784, 110); beep(1047, 110, 0.11); beep(1319, 220, 0.22) },
  wrong: () => beep(196, 260, 0, 'sawtooth'),
  // Smutný chiptune, keď ani jeden tím neuhádne (Daniel 16. 12. 2026).
  sad: () => {
    const lead: [number, number][] = [[659,0],[622,0.35],[587,0.7],[523,1.05],[494,1.5],[440,1.95],[392,2.45]]
    lead.forEach(([f,d]) => beep(f, 420, d, 'triangle'))
    const bass: [number, number][] = [[131,0],[110,0.7],[98,1.4],[87,2.1]]
    bass.forEach(([f,d]) => beep(f, 650, d, 'sine'))
    beep(1568, 120, 0.2, 'sine'); beep(1319, 120, 0.9, 'sine'); beep(1047, 180, 1.7, 'sine')
  },
  tick: () => beep(1568, 50),
  fanfare: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, 170, i * 0.16)) },
  // Pixel-art / chiptune oslava najrýchlejšieho tímu (Daniel 16. 12. 2026):
  // štvorcová vlna ako staré arkádové automaty, asi 3,5 s, s basovou linkou.
  chiptune: () => {
    const lead: [number, number][] = [
      [659, 0], [784, 0.12], [988, 0.24], [1319, 0.36], [988, 0.55], [1319, 0.67],
      [1568, 0.86], [1319, 1.1], [1568, 1.22], [1976, 1.41], [1568, 1.65], [1976, 1.77],
      [2349, 1.96], [1976, 2.2], [2349, 2.32], [2637, 2.51], [3136, 2.85],
    ]
    lead.forEach(([f, d]) => beep(f, 150, d, 'square'))
    const bass: [number, number][] = [[131, 0], [196, 0.24], [262, 0.48], [196, 0.72], [131, 0.96], [196, 1.2], [262, 1.44], [330, 1.68], [392, 1.92], [262, 2.16], [392, 2.4], [523, 2.85]]
    bass.forEach(([f, d]) => beep(f, 200, d, 'triangle'))
    beep(4186, 500, 2.85, 'square')
  },
}

function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

// Avatary tímu (Daniel, 16. 12. 2026): len v5 pixel-art (20)
// + v6 kovové odznaky (20). Predchádzajúce sady sa nepoužívajú. Obrázky sú malé webp v public/ ako
// base64 text (ako maskoti), načítajú sa len raz a cachujú sa.
const TEAM_AVATARS: { id: string; file: string; label: string }[] = [
  { id: 'tim:pixel-joystick', file: '/timove-avatary/pixel-joystick.b64.txt', label: 'Joystick' },
  { id: 'tim:pixel-mimozemstan', file: '/timove-avatary/pixel-mimozemstan.b64.txt', label: 'Mimozemšťan' },
  { id: 'tim:pixel-raketa', file: '/timove-avatary/pixel-raketa.b64.txt', label: 'Raketa' },
  { id: 'tim:pixel-mec', file: '/timove-avatary/pixel-mec.b64.txt', label: 'Meč' },
  { id: 'tim:pixel-stit', file: '/timove-avatary/pixel-stit.b64.txt', label: 'Štít' },
  { id: 'tim:pixel-kluc', file: '/timove-avatary/pixel-kluc.b64.txt', label: 'Kľúč' },
  { id: 'tim:pixel-pivo', file: '/timove-avatary/pixel-pivo.b64.txt', label: 'Pivo' },
  { id: 'tim:pixel-pizza', file: '/timove-avatary/pixel-pizza.b64.txt', label: 'Pizza' },
  { id: 'tim:pixel-gitara', file: '/timove-avatary/pixel-gitara.b64.txt', label: 'Gitara' },
  { id: 'tim:pixel-sluchadla', file: '/timove-avatary/pixel-sluchadla.b64.txt', label: 'Slúchadlá' },
  { id: 'tim:pixel-kazeta', file: '/timove-avatary/pixel-kazeta.b64.txt', label: 'Kazeta' },
  { id: 'tim:pixel-televizor', file: '/timove-avatary/pixel-televizor.b64.txt', label: 'Televízor' },
  { id: 'tim:pixel-pretekarske-auto', file: '/timove-avatary/pixel-pretekarske-auto.b64.txt', label: 'Pretekárske auto' },
  { id: 'tim:pixel-motorka', file: '/timove-avatary/pixel-motorka.b64.txt', label: 'Motorka' },
  { id: 'tim:pixel-ninja', file: '/timove-avatary/pixel-ninja.b64.txt', label: 'Ninja' },
  { id: 'tim:pixel-carodejnicky-klobuk', file: '/timove-avatary/pixel-carodejnicky-klobuk.b64.txt', label: 'Čarodejnícky klobúk' },
  { id: 'tim:pixel-drak', file: '/timove-avatary/pixel-drak.b64.txt', label: 'Drak' },
  { id: 'tim:pixel-lebka', file: '/timove-avatary/pixel-lebka.b64.txt', label: 'Lebka' },
  { id: 'tim:pixel-srdce', file: '/timove-avatary/pixel-srdce.b64.txt', label: 'Srdce' },
  { id: 'tim:pixel-pohar', file: '/timove-avatary/pixel-pohar.b64.txt', label: 'Pohár' },
  { id: 'tim:kov-kompas', file: '/timove-avatary/kov-kompas.b64.txt', label: 'Kompas' },
  { id: 'tim:kov-kotva', file: '/timove-avatary/kov-kotva.b64.txt', label: 'Kotva' },
  { id: 'tim:kov-majak', file: '/timove-avatary/kov-majak.b64.txt', label: 'Maják' },
  { id: 'tim:kov-balon', file: '/timove-avatary/kov-balon.b64.txt', label: 'Balón' },
  { id: 'tim:kov-sachovy-kon', file: '/timove-avatary/kov-sachovy-kon.b64.txt', label: 'Šachový kôň' },
  { id: 'tim:kov-presypacie-hodiny', file: '/timove-avatary/kov-presypacie-hodiny.b64.txt', label: 'Presýpacie hodiny' },
  { id: 'tim:kov-lupa', file: '/timove-avatary/kov-lupa.b64.txt', label: 'Lupa' },
  { id: 'tim:kov-ziarovka', file: '/timove-avatary/kov-ziarovka.b64.txt', label: 'Žiarovka' },
  { id: 'tim:kov-magnet', file: '/timove-avatary/kov-magnet.b64.txt', label: 'Magnet' },
  { id: 'tim:kov-ozubene-koleso', file: '/timove-avatary/kov-ozubene-koleso.b64.txt', label: 'Ozubené koleso' },
  { id: 'tim:kov-teleskop', file: '/timove-avatary/kov-teleskop.b64.txt', label: 'Teleskop' },
  { id: 'tim:kov-globus', file: '/timove-avatary/kov-globus.b64.txt', label: 'Glóbus' },
  { id: 'tim:kov-kniha', file: '/timove-avatary/kov-kniha.b64.txt', label: 'Kniha' },
  { id: 'tim:kov-zvon', file: '/timove-avatary/kov-zvon.b64.txt', label: 'Zvon' },
  { id: 'tim:kov-diamant', file: '/timove-avatary/kov-diamant.b64.txt', label: 'Diamant' },
  { id: 'tim:kov-mesiac', file: '/timove-avatary/kov-mesiac.b64.txt', label: 'Mesiac' },
  { id: 'tim:kov-slnko', file: '/timove-avatary/kov-slnko.b64.txt', label: 'Slnko' },
  { id: 'tim:kov-kaktus', file: '/timove-avatary/kov-kaktus.b64.txt', label: 'Kaktus' },
  { id: 'tim:kov-huba', file: '/timove-avatary/kov-huba.b64.txt', label: 'Huba' },
  { id: 'tim:kov-papierove-lietadlo', file: '/timove-avatary/kov-papierove-lietadlo.b64.txt', label: 'Papierové lietadlo' },
]
const avatarUrlCache = new Map<string, Promise<string>>()
function loadAvatarUrl(file: string): Promise<string> {
  let pr = avatarUrlCache.get(file)
  if (!pr) {
    pr = fetch(file)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(file))))
      .then((t) => `data:image/webp;base64,${t.replace(/\s/g, '')}`)
    // Chyba sa necachuje — ďalšie vykreslenie avatara fetch zopakuje.
    pr.catch(() => avatarUrlCache.delete(file))
    avatarUrlCache.set(file, pr)
  }
  return pr
}

/** Avatar tímu; staré večery s emoji avatarom z profilu fungujú ďalej. */
function TeamAvatar({ avatar, size = 40 }: { avatar: string; size?: number }) {
  const safeAvatar = typeof avatar === 'string' && avatar ? avatar : '🧠'
  const def = TEAM_AVATARS.find((a) => a.id === safeAvatar)
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!def) return
    let alive = true
    loadAvatarUrl(def.file).then((u) => { if (alive) setUrl(u) }).catch(() => {})
    return () => { alive = false }
  }, [def?.file])
  if (!def) {
    return <span className="suboj-team-avatar" style={{ width: size, height: size, fontSize: size * 0.72 }} aria-hidden="true">{safeAvatar}</span>
  }
  if (!url) return <span className="suboj-team-avatar" style={{ width: size, height: size }} aria-hidden="true" />
  return <img className="suboj-team-avatar" src={url} alt={def.label} title={def.label} loading="lazy" draggable={false} style={{ width: size, height: size }} />
}

function defaultTeamAvatar(profileAvatar: string): string {
  return TEAM_AVATARS.some((a) => a.id === profileAvatar) ? profileAvatar : TEAM_AVATARS[0].id
}

function MascotBrain({ size = 110 }: { size?: number }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    fetch('/maskoti/mozog.b64.txt')
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('mozog'))))
      .then((t) => {
        if (alive) setUrl(`data:image/webp;base64,${t.replace(/\s/g, '')}`)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  if (!url) return <div style={{ fontSize: size * 0.8 }} aria-hidden="true">🧠</div>
  return <img src={url} alt="" aria-hidden="true" draggable={false} style={{ height: size, width: 'auto' }} />
}


/** Oslavná animácia najrýchlejšieho správneho tímu (Daniel 16. 12. 2026,
 *  ukážky schválené): asi 3,5 s, na TV aj telefónoch tímov. Svieti názov
 *  tímu, ktorý si hráči sami vybrali — nie názov avatara. */
function Celebration({ fastest, onSkip }: { fastest: NonNullable<SubojView['question']>['fastestCorrect']; onSkip?: () => void }) {
  if (!fastest) return null
  const pixels = Array.from({ length: 60 }, (_, i) => ({
    left: `${(i * 53) % 100}%`,
    delay: `${(i % 18) * 0.14}s`,
    size: 6 + (i % 4) * 4,
    color: ['#ffe600', '#ff4fa3', '#19d3da', '#37e08b', '#ff8c1a'][i % 5],
  }))
  const isBadge = typeof fastest.avatar === 'string' && fastest.avatar.startsWith('tim:kov-')
  return (
    <div
      className={`suboj-celebration${isBadge ? ' coin' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`Najrýchlejší tím ${fastest.teamName}. Kliknutím preskočiť na správnu odpoveď.`}
      onClick={onSkip}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSkip?.() }}
      style={{ cursor: 'pointer' }}
    >
      {pixels.map((px, i) => (
        <i key={i} style={{ left: px.left, width: px.size, height: px.size, background: px.color, animationDelay: px.delay }} />
      ))}
      <div className="suboj-celebration-inner">
        <div className="suboj-celebration-title">NAJRÝCHLEJŠÍ!</div>
        <div className="suboj-celebration-avatar" style={{ borderColor: fastest.color }}>
          <TeamAvatar avatar={fastest.avatar} size={240} />
        </div>
        <div className="suboj-celebration-team">{fastest.teamName}</div>
        <div className="suboj-celebration-sub">
          Správna odpoveď za {(fastest.ms / 1000).toFixed(1)} s{fastest.points > 0 ? ` · +${fmtPts(fastest.points)} b` : ''}
        </div>
        <div className="suboj-celebration-skip">Ťuknutím preskočiť na správnu odpoveď ›</div>
      </div>
    </div>
  )
}

/** Začiatočný odpočet 60 sekúnd (Daniel 16. 12. 2026): veľký na TV
 *  aj telefónoch tímov, s arkádovým zvukom. Server posiela koniec odpočtu
 *  (60..1, posledná sekunda ŠTART!). Moderátor ho vie preskočiť. */
function StartCountdown({ endsAt, now, onSkip }: { endsAt: string; now: number; onSkip?: () => void }) {
  const remain = Date.parse(endsAt) - now
  if (!Number.isFinite(remain) || remain <= 0) return null
  const step = remain > 1000 ? String(Math.min(60, Math.ceil((remain - 1000) / 1000))) : 'ŠTART!'
  return (
    <div className="suboj-countdown" role="status" aria-label={`Odpočet ${step}`}>
      <div key={step} className={`suboj-countdown-num${step === 'ŠTART!' ? ' start' : ''}`}>{step}</div>
      <div className="suboj-countdown-sub">Súboj mozgov</div>
      {onSkip && step !== 'ŠTART!' && (
        <button type="button" className="suboj-countdown-skip" onClick={onSkip}>
          ⏭️ Preskočiť odpočet
        </button>
      )}
    </div>
  )
}

/** Inštruktážne video na celú obrazovku so zvukom (Daniel 18. 12. 2026).
 *  Na TV ho spustí moderátor; po skončení sa TV vráti do lobby.
 *  Ak prehliadač zvukový autoplay zablokuje, ukáže veľké tlačidlo. */
function IntroVideo({
  endsAt,
  onEnded,
  onClose,
  paused = false,
  serverNowMs,
}: {
  endsAt?: string | null
  onEnded: () => void
  onClose?: () => void
  /** Aktuálny čas v serverových hodinách (korekcia hodín telefónu). */
  serverNowMs?: number
  /** Pozastavený večer: video stojí spolu s časomierou. */
  paused?: boolean
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [needsTap, setNeedsTap] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [poster, setPoster] = useState<string | undefined>(undefined)
  useEffect(() => {
    let alive = true
    loadIntroVideoUrl().then((u) => { if (alive) setUrl(u) }).catch(() => onEnded())
    loadIntroPosterUrl().then((u) => { if (alive) setPoster(u) }).catch(() => {})
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const v = videoRef.current
    if (!v || !url) return
    // TV, ktorá sa pripojila neskôr, skočí približne na miesto,
    // kde video práve je (serverové okno je 65 s, video má 60 s).
    if (endsAt) {
      const elapsed = ((serverNowMs ?? Date.now()) - (Date.parse(endsAt) - 65_000)) / 1000 - 1
      if (elapsed > 2 && elapsed < 55) {
        try { v.currentTime = elapsed } catch { /* seek je doplnok */ }
      }
    }
    if (!paused) v.play().catch(() => setNeedsTap(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endsAt, url])
  useEffect(() => {
    const v = videoRef.current
    if (!v || !url) return
    if (paused) v.pause()
    else v.play().catch(() => setNeedsTap(true))
  }, [paused, url])
  return (
    <div className="suboj-intro-video" role="dialog" aria-label="Inštruktážne video Súboj mozgov">
      {url ? (
        <video
          ref={videoRef}
          src={url}
          poster={poster}
          autoPlay
          playsInline
          preload="auto"
          onEnded={onEnded}
          onPlay={() => setNeedsTap(false)}
        />
      ) : (
        <div className="suboj-intro-video-loading">
          {poster && <img src={poster} alt="" aria-hidden="true" />}
          <p>🎬 Načítavam inštruktážne video…</p>
        </div>
      )}
      {needsTap && (
        <button
          type="button"
          className="suboj-intro-video-play"
          onClick={() => { void videoRef.current?.play().catch(() => {}) }}
        >
          ▶️ Prehrať inštruktážne video so zvukom
        </button>
      )}
      {onClose && (
        <button type="button" className="suboj-intro-video-close" aria-label="Zavrieť video" onClick={onClose}>
          ✕ Zavrieť
        </button>
      )}
    </div>
  )
}

/** Smutná animácia, keď ani jeden tím neuhádne (Daniel 16. 12. 2026):
 *  plačúci avatari tímov so slzami + smutný chiptune, asi 3 s. */
function SadReveal({ teams, onSkip }: { teams: SubojView['teams']; onSkip?: () => void }) {
  const shown = teams.slice(0, 8)
  return (
    <div
      className="suboj-sad"
      role="button"
      tabIndex={0}
      aria-label="Nikto neuhádol. Kliknutím preskočiť na správnu odpoveď."
      onClick={onSkip}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSkip?.() }}
      style={{ cursor: 'pointer' }}
    >
      <div className="suboj-sad-rain" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 0.22}s` }}>💧</i>
        ))}
      </div>
      <div className="suboj-sad-title">NIKTO NEUHÁDOL 😢</div>
      <div className="suboj-sad-avatars">
        {shown.map((tm) => (
          <div key={tm.id} className="suboj-sad-avatar">
            <TeamAvatar avatar={tm.avatar} size={150} />
            <span className="suboj-sad-tears" aria-hidden="true">💧💧</span>
            <span className="suboj-sad-team">{tm.name}</span>
          </div>
        ))}
      </div>
      <div className="suboj-sad-sub">Ťuknutím preskočiť na správnu odpoveď ›</div>
    </div>
  )
}

export default function SubojMozgov({ initialCode, profile, onClose, onPlayGame }: Props) {
  const [session, setSession] = useState<SubojSession | null>(() => loadSubojSession())
  const [view, setView] = useState<SubojView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [intro, setIntro] = useState(true)
  const [lastOkAt, setLastOkAt] = useState(Date.now())
  const [acting, setActing] = useState(false)
  const [celebration, setCelebration] = useState<NonNullable<SubojView['question']>['fastestCorrect']>(null)
  const [sad, setSad] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  // Optimistické preskočenie odpočtu: UI skočí na ŠTART! hneď po kliknutí,
  // bez čakania na broadcast/polling (ten vedel meškať aj >15 s).
  const [countdownOverride, setCountdownOverride] = useState<string | null>(null)
  // Inštruktážne video: lokálne prehrávanie u moderátora (keď TV nie je
  // pripojená) a skrytie na TV po skončení, kým server čas nevymaže.
  const [localIntroVideo, setLocalIntroVideo] = useState(false)
  // Liga sezóny pre moderátora a TV (dávka 2) — tímy ju nedostanú.
  const [league, setLeague] = useState<SubojLeague | null>(null)
  const [dismissedIntroEndsAt, setDismissedIntroEndsAt] = useState<string | null>(null)
  const celebratedRef = useRef<string>('')
  const celebrationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const now = useNow(250)
  // Korekcia hodín telefónu voči serveru (serverNow z pohľadu, ako
  // v Čo je to?): časomiera/odpočet/prestávka sa počítajú v serverovom
  // čase, takže telefón s posunutými hodinami neukazuje iný čas než TV.
  // Bez serverNow od servera ostáva offset 0 (doterajšie správanie).
  const [clockOffsetMs, setClockOffsetMs] = useState(0)
  const viewServerNow = view?.serverNow
  useEffect(() => {
    if (!viewServerNow) return
    const parsed = Date.parse(viewServerNow)
    if (!Number.isFinite(parsed)) return
    const offset = parsed - Date.now()
    setClockOffsetMs((prev) => (Math.abs(offset - prev) > 250 ? offset : prev))
  }, [viewServerNow])
  const serverNowMs = now + clockOffsetMs
  const sessionRef = useRef(session)
  sessionRef.current = session
  const prevPhaseRef = useRef<string>('')
  const prevTimerRef = useRef<string | null>(null)
  const countdownEndsAt =
    countdownOverride &&
    view?.countdownEndsAt &&
    Date.parse(view.countdownEndsAt) > Date.parse(countdownOverride) + 2000
      ? countdownOverride
      : view?.countdownEndsAt
  useEffect(() => {
    if (!countdownOverride) return
    const id = setTimeout(() => setCountdownOverride(null), 6000)
    return () => clearTimeout(id)
  }, [countdownOverride])
  // Pozastavený večer (dávka 1): časomiera/prestávka sa vykresľujú
  // k okamihu pozastavenia, takže stoja; server pri pokračovaní
  // všetky časovače posunie o dĺžku pauzy.
  const pausedAtMs = view?.pausedAt ? Date.parse(view.pausedAt) : null
  const isPaused = !!view?.paused && pausedAtMs != null && Number.isFinite(pausedAtMs)
  const effectiveNow = isPaused ? (pausedAtMs as number) : serverNowMs
  const countdownDisplayEndsAt =
    isPaused && countdownEndsAt
      ? new Date(Date.parse(countdownEndsAt) + (serverNowMs - (pausedAtMs as number))).toISOString()
      : countdownEndsAt

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3600)
  }, [])

  const refreshInFlight = useRef(0)
  const refreshPending = useRef(false)
  const refreshPendingForce = useRef(false)
  const refreshSeq = useRef(0)
  // Verzia stavu, ktorú už máme — server pri nezmenenom stave vráti len
  // „bez zmeny“ (zrýchlenie pollingu pri 15 tímoch). Plný stav si
  // vypýtame aspoň každých 20 s (overenie tokenu + heartbeat tímu).
  const versionRef = useRef(0)
  const lastFullRef = useRef(0)
  // Počas obrázkovej otázky si plný stav pýtame každé ~3 s: TV tak
  // posiela heartbeat a tímy sa rýchlo dozvedia, keď TV vypadne a
  // obrázok sa má ukázať na telefónoch (poistka, Daniel 18. 12. 2026).
  const pictureQuestionRef = useRef(false)
  pictureQuestionRef.current =
    view?.question?.type === 'obrazkova' && !view.question.revealed
  const refresh = useCallback(async (forceFull = false) => {
    const s = sessionRef.current
    if (!s) return
    if (refreshInFlight.current > 0 && (!forceFull || refreshInFlight.current >= 2)) {
      // Ping prišiel počas dotazu — po jeho skončení dotiahni znova,
      // inak by zmena čakala na ďalší polling.
      refreshPending.current = true
      if (forceFull) refreshPendingForce.current = true
      return
    }
    // Vynútené dotiahnutie (ping/akcia) beží súbežne s pollingom, ktorý
    // mohol začať pred zmenou — inak sa na pomalý dotaz čakalo a otázka
    // sa na jednom zariadení ukázala o sekundy neskôr. Staršia odpoveď
    // novšiu verziu neprepíše (kontrola verzie nižšie).
    refreshInFlight.current += 1
    const seq = ++refreshSeq.current
    try {
      const fullEveryMs = pictureQuestionRef.current ? 3_000 : 20_000
      const known =
        !forceFull && versionRef.current > 0 && Date.now() - lastFullRef.current < fullEveryMs
          ? versionRef.current
          : undefined
      const v = await subojApi.getState(s.code, s.role, s.token, known)
      if ('unchanged' in v) {
        if (seq === refreshSeq.current) {
          setLastOkAt(Date.now())
          setError(null)
        }
        return
      }
      if ((v.version ?? 0) < versionRef.current) return
      versionRef.current = v.version ?? 0
      lastFullRef.current = Date.now()
      setView(v)
      setLastOkAt(Date.now())
      setError(null)
    } catch (e) {
      const msg = errMsg(e)
      if (/neexistuje/i.test(msg)) {
        // Reset/vymazanie večera moderátorom: všetky zariadenia samy
        // opustia starý večer a vrátia sa na vstup (Daniel 16. 12. 2026).
        clearSubojSession()
        versionRef.current = 0
        setView(null)
        setSession(null)
        setCelebration(null)
        setSad(false)
        setError(null)
        return
      }
      if (seq === refreshSeq.current) setError(msg)
    } finally {
      refreshInFlight.current -= 1
      if (refreshPending.current && refreshInFlight.current === 0) {
        refreshPending.current = false
        const force = refreshPendingForce.current
        refreshPendingForce.current = false
        void refresh(force)
      }
    }
  }, [])

  // Snapshot z broadcast pingu: verejný pohľad (bez správnej odpovede
  // pred odhalením) vykreslíme hneď a súkromné polia (moja odpoveď,
  // moderátorov set, kapitáni) si necháme z doterajšieho pohľadu.
  // Plný stav si aj tak dotiahneme na pozadí ako potvrdenie.
  const applyPingView = useCallback((raw: SubojView) => {
    const snap = normalizeSubojView(raw)
    if (!snap || snap.code !== sessionRef.current?.code) return
    if ((snap.version ?? 0) <= versionRef.current) return
    versionRef.current = snap.version ?? 0
    setView((prev) => {
      if (!prev) return prev
      const sameQ =
        !!prev.question &&
        !!snap.question &&
        prev.question.index === snap.question.index &&
        prev.question.practice === snap.question.practice
      const isHost = sessionRef.current?.role === 'host'
      return {
        ...prev,
        ...snap,
        myTeamId: prev.myTeamId,
        host: prev.host,
        teams: snap.teams.map((t) => ({
          ...t,
          captain: prev.teams.find((x) => x.id === t.id)?.captain ?? t.captain,
        })),
        breakVote: { ...snap.breakVote, myVote: prev.breakVote.myVote },
        tiebreak: snap.tiebreak
          ? { ...snap.tiebreak, myGuess: prev.tiebreak?.myGuess ?? null }
          : null,
        cmaranica: snap.cmaranica
          ? {
              ...snap.cmaranica,
              word:
                snap.cmaranica.state === 'revealed'
                  ? snap.cmaranica.word
                  : prev.cmaranica?.roundNo === snap.cmaranica.roundNo
                    ? prev.cmaranica.word
                    : null,
              isDrawer:
                prev.cmaranica?.roundNo === snap.cmaranica.roundNo
                  ? prev.cmaranica.isDrawer
                  : false,
            }
          : null,
        question: snap.question
          ? {
              ...snap.question,
              myAnswer: sameQ ? prev.question!.myAnswer : null,
              myPoints: snap.question.revealed
                ? (snap.question.points.find((x) => x.teamId === prev.myTeamId)?.points ?? null)
                : null,
              // Verejný ping obrázok pri bežiacej TV neobsahuje (patrí
              // len TV/moderátorovi a bez TV telefónom) — TV a
              // moderátor si ho nechajú z doterajšieho pohľadu.
              ...(sessionRef.current?.role !== 'team' &&
              sameQ &&
              !snap.question.imageUrl
                ? { imageUrl: prev.question!.imageUrl }
                : {}),
              // Moderátor vidí správnu odpoveď aj živé odpovede —
              // verejný snapshot ich pred odhalením nemá, necháme jeho.
              ...(isHost && sameQ && !snap.question.revealed
                ? {
                    correct: prev.question!.correct,
                    correctOrder: prev.question!.correctOrder,
                    correctItems: prev.question!.correctItems,
                    notes: prev.question!.notes,
                    fact: prev.question!.fact,
                    artist: prev.question!.artist,
                    previewUrl: prev.question!.previewUrl,
                    options: prev.question!.options,
                    optionsHidden: prev.question!.optionsHidden,
                    answers: prev.question!.answers,
                  }
                : {}),
            }
          : null,
      }
    })
    setLastOkAt(Date.now())
    setError(null)
  }, [])

  // Realtime ping zo servera po každej zmene večera — otázka/časomiera/
  // odhalenie sa na TV aj telefónoch zobrazia naraz, nie až pollingom.
  useEffect(() => {
    if (!session) return
    return subscribeSubojChanged(session.code, (payload) => {
      if (payload.view) applyPingView(payload.view)
      void refresh(true)
    })
  }, [session, refresh, applyPingView])

  // Adaptívny polling (zrýchlenie pre 15 tímov): ďalší dotaz až po
  // dokončení predchádzajúceho (žiadne prekrývanie pri pomalom serveri),
  // interval podľa fázy a náhodný rozptyl, aby 15 telefónov nebilo
  // server v rovnakom okamihu.
  const phaseRef = useRef<string>('')
  phaseRef.current = view?.phase ?? ''
  const teamCountRef = useRef(0)
  teamCountRef.current = view?.teams.length ?? 0
  const cmaranicaRef = useRef(false)
  cmaranicaRef.current = !!view?.cmaranica
  useEffect(() => {
    versionRef.current = 0
    lastFullRef.current = 0
    if (!session) return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | null = null
    const loop = async () => {
      await refresh()
      if (!alive) return
      const phase = phaseRef.current
      const many = teamCountRef.current >= 10
      // Počas otázky rýchlo (odhalenie/časomiera), inak pokojnejšie —
      // pri 15 tímoch by 17 obrazoviek každých 1,5 s server zahltilo.
      // „Bez zmeny“ odpovede sú lacné, interval je hlavne o latencii.
      const base =
        phase === 'question' || phase === 'practice'
          ? 800
          : phase === 'reveal'
            ? 1000
            : phase === 'break'
              ? cmaranicaRef.current
                ? 800
                : 2000
              : phase === 'finished'
                ? 5000
                : many
                  ? 2000
                  : 1500
      timer = setTimeout(() => void loop(), base + Math.random() * 300)
    }
    void loop()
    return () => {
      alive = false
      if (timer) clearTimeout(timer)
    }
  }, [session, refresh])

  useEffect(() => {
    const id = setTimeout(() => setIntro(false), 2600)
    return () => clearTimeout(id)
  }, [])

  // Zvuky + vibrovanie pri novej otázke, spustení časomiery a odhalení.
  useEffect(() => {
    if (!view) return
    const phaseKey = `${view.phase}:${view.question?.index ?? '-'}:${view.question?.practice ?? ''}`
    if (prevPhaseRef.current && prevPhaseRef.current !== phaseKey) {
      if (view.phase === 'question' || view.phase === 'practice') {
        sfx.coin()
        navigator.vibrate?.(120)
      }
      if (view.phase === 'reveal') {
        const mine = view.question?.myPoints
        if (mine != null && mine > 0) sfx.correct()
        else if (session?.role === 'team') sfx.wrong()
        else sfx.coin()
      }
      if (view.phase === 'finished') sfx.fanfare()
      if (view.phase === 'break') sfx.start()
    }
    prevPhaseRef.current = phaseKey
    const started = view.question?.startedAt ?? null
    if (started && started !== prevTimerRef.current) {
      sfx.start()
      navigator.vibrate?.([80, 60, 80])
    }
    prevTimerRef.current = started
  }, [view, session?.role])

  // Oslavná animácia najrýchlejšieho správneho tímu po odhalení:
  // TV aj telefóny tímov, asi 3,5 s, s chiptune hudbou. Nikto správne
  // = server pošle null a animácia sa preskočí.
  useEffect(() => {
    const q = view?.question
    if (!view || !q || !q.revealed || !q.fastestCorrect) return
    if (session?.role !== 'tv' && session?.role !== 'team') return
    const key = `${view.code}:${q.practice ? 'p' : 'q'}${q.index}`
    if (celebratedRef.current === key) return
    celebratedRef.current = key
    setCelebration(q.fastestCorrect)
    sfx.chiptune()
    navigator.vibrate?.([60, 40, 60, 40, 120])
    // Časovač NESMIE byť v cleanup-e efektu: view sa obnovuje pollingom
    // každých ~0,8 s, cleanup by timeout zrušil a oslava by visela navždy
    // (Daniel 16. 12. 2026 večer: nejde preskočiť, neukáže odpoveď).
    if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current)
    celebrationTimerRef.current = setTimeout(() => setCelebration(null), 3500)
  }, [view, session?.role])

  // Poistka synchronizácie: keď moderátor prejde na ďalšiu otázku/fázu,
  // oslava ani smutná animácia nesmú blokovať zariadenia (Daniel 16. 12. 2026
  // večer: TV aj mobil viseli na oslave, moderátor už bol na ďalšej otázke).
  useEffect(() => {
    const q = view?.question
    const key = view && q ? `${view.code}:${q.practice ? 'p' : 'q'}${q.index}` : ''
    if (celebration && (!q?.revealed || celebratedRef.current !== key)) {
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current)
      setCelebration(null)
    }
    if (sad && (!q?.revealed || sadRef.current !== `${view?.code}:q${q?.index}`)) {
      if (sadTimerRef.current) clearTimeout(sadTimerRef.current)
      setSad(false)
    }
  }, [view, celebration, sad])

  // Smutná animácia: po odhalení ani jeden tím správne (Daniel 16. 12. 2026).
  const sadRef = useRef<string>('')
  useEffect(() => {
    const q = view?.question
    if (!view || !q || !q.revealed || q.practice || q.fastestCorrect) return
    if (session?.role !== 'tv' && session?.role !== 'team') return
    if (q.teamCount === 0) return
    const key = `${view.code}:q${q.index}`
    if (sadRef.current === key) return
    sadRef.current = key
    setSad(true)
    sfx.sad()
    navigator.vibrate?.([120, 60, 120])
    if (sadTimerRef.current) clearTimeout(sadTimerRef.current)
    sadTimerRef.current = setTimeout(() => setSad(false), 3000)
  }, [view, session?.role])

  // Zvuk začiatočného odpočtu: pípnutie pri každom čísle, fanfára pri ŠTART.
  const countdownStepRef = useRef<string>('')
  useEffect(() => {
    if (isPaused) return
    const endsAt = countdownDisplayEndsAt
    if (!endsAt || (session?.role !== 'tv' && session?.role !== 'team' && session?.role !== 'host')) return
    const remain = Date.parse(endsAt) - (Date.now() + clockOffsetMs)
    if (!Number.isFinite(remain) || remain <= 0) return
    const step = remain > 1000 ? String(Math.min(60, Math.ceil((remain - 1000) / 1000))) : 'ŠTART!'
    const key = `${endsAt}:${step}`
    if (countdownStepRef.current === key) return
    countdownStepRef.current = key
    if (step === 'ŠTART!') { sfx.fanfare(); navigator.vibrate?.([80, 40, 160]) }
    else if (Number(step) <= 10) {
      // Arkádové pípanie najmä na konci odpočtu, čoraz vyššie.
      beep(660 + (10 - Number(step)) * 44, 180)
      navigator.vibrate?.(60)
    }
  }, [countdownDisplayEndsAt, now, clockOffsetMs, session?.role, isPaused])

  // Zvukový signál na TV v posledných 5 sekundách časomiery
  // (dávka 1): pípnutie každú sekundu, čoraz vyššie, na konci
  // dlhší tón. Len TV — telefóny tímov nepípajú všetky naraz.
  const lastTickRef = useRef<string>('')
  useEffect(() => {
    if (session?.role !== 'tv' || isPaused) return
    const q = view?.question
    if (!q || !q.startedAt || !q.endsAt || q.revealed) return
    const remainSec = Math.ceil((Date.parse(q.endsAt) - serverNowMs) / 1000)
    if (remainSec < 0 || remainSec > 5) return
    const key = `${view.code}:${q.practice ? 'p' : 'q'}${q.index}:${q.startedAt}:${remainSec}`
    if (lastTickRef.current === key) return
    lastTickRef.current = key
    if (remainSec === 0) beep(440, 420, 0, 'square')
    else beep(880 + (5 - remainSec) * 110, 140)
  }, [view, now, serverNowMs, session?.role, isPaused])

  // TV si inštruktážne video v lobby prednačíta, aby po stlačení
  // tlačidla moderátorom začalo hrať hneď. Tímy video nesťahujú.
  const introPreloadedRef = useRef(false)
  useEffect(() => {
    if (session?.role !== 'tv' || view?.phase !== 'lobby' || introPreloadedRef.current) return
    introPreloadedRef.current = true
    void loadIntroVideoUrl().catch(() => {})
    void loadIntroPosterUrl().catch(() => {})
  }, [session?.role, view?.phase])

  // Liga sa dotiahne pri vstupe moderátora/TV, pri zmene fázy (najmä
  // finále, kde sa večer práve zapísal do ligy) a potom každých 30 s.
  // Starší server bez dávky 2 ligu nepozná — vtedy sa jednoducho neukáže.
  const leaguePhase = view?.phase ?? ''
  useEffect(() => {
    if (!session || (session.role !== 'host' && session.role !== 'tv')) {
      setLeague(null)
      return
    }
    let alive = true
    const load = () => {
      subojApi.league(session.code, session.token)
        .then((l) => { if (alive) setLeague(l) })
        .catch(() => { if (alive) setLeague(null) })
    }
    load()
    const retry = leaguePhase === 'finished' ? setTimeout(load, 2500) : null
    const id = setInterval(load, 30_000)
    return () => {
      alive = false
      if (retry) clearTimeout(retry)
      clearInterval(id)
    }
  }, [session, leaguePhase])

  // TV celá obrazovka: tlačidlo zmizne po zapnutí, Esc ju ukončí.
  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  // Moderátor ukončil TV obrazovku: TV sa sama odpojí.
  useEffect(() => {
    if (session?.role === 'tv' && view?.tvEnded) {
      const id = setTimeout(() => leave(), 4000)
      return () => clearTimeout(id)
    }
  }, [session?.role, view?.tvEnded])

  // Štatistiky do profilu po finále (raz za večer).
  useEffect(() => {
    if (!view || view.phase !== 'finished' || session?.role !== 'team' || !view.myTeamId) return
    const me = view.teams.find((t) => t.id === view.myTeamId)
    if (me) recordSubojResult(view.code, me.score, view.winnerIds.includes(me.id))
  }, [view, session?.role])

  const act = useCallback(
    async (fn: () => Promise<void>, okMsg?: string) => {
      setActing(true)
      try {
        await fn()
        if (okMsg) showToast(okMsg)
        await refresh(true)
      } catch (e) {
        showToast(errMsg(e))
      } finally {
        setActing(false)
      }
    },
    [refresh, showToast],
  )

  const startSession = (s: SubojSession) => {
    saveSubojSession(s)
    setSession(s)
    setView(null)
  }

  const leave = () => {
    clearSubojSession()
    setSession(null)
    setView(null)
  }

  if (intro) {
    return (
      <div className="suboj-intro" onClick={() => setIntro(false)} role="button" aria-label="Preskočiť intro">
        <div>
          <MascotBrain size={190} />
          <h1 className="suboj-title">Súboj mozgov</h1>
          <p className="suboj-sub suboj-blink">Vhoď mincu · stlač štart</p>
          <p className="muted small" style={{ color: '#aab4e8' }}>Ťuknutím preskočíš</p>
        </div>
      </div>
    )
  }

  const weakSignal = session != null && now - lastOkAt > 6000
  // Počas otázky musí tím na telefóne vidieť všetky možnosti A–D naraz
  // bez posúvania — hlavička aj karta s kódom sa vtedy zmenšia.
  const compact =
    session?.role === 'team' &&
    view != null &&
    (view.phase === 'practice' || view.phase === 'question' || view.phase === 'reveal')

  return (
    <div className={`suboj ${session?.role === 'tv' ? 'tv' : ''} ${compact ? 'compact' : ''} ${session?.role === 'tv' && view && (view.phase === 'question' || view.phase === 'practice' || view.phase === 'reveal') ? 'tv-playing' : ''}`}>
      <div className="suboj-inner">
        <div className="suboj-top suboj-noprint">
          {session?.role !== 'tv' && (
            <button type="button" className="suboj-btn ghost" onClick={onClose}>
              ← ?BLIZKO!
            </button>
          )}
          {view && (view.phase === 'question' || view.phase === 'reveal') && (
            <span className="suboj-live-badge">● NAŽIVO</span>
          )}
          {weakSignal && <span className="suboj-chip">📶 Slabý signál — skúšam znova…</span>}
        </div>
        {session?.role === 'tv' && view && view.phase !== 'lobby' ? (
          /* Po začatí hry (Daniel 16. 12. 2026): malý QR vľavo pri mozgu
             a kód večera vpravo od názvu, nech sa neskoré tímy pripoja
             aj počas hry. Malé v hlavičke, otázky to neruší. */
          <div className="suboj-tv-header">
            <div
              className={`suboj-tv-header-qr${view.phase === 'break' ? ' break-hidden' : ''}`}
              aria-label={`QR kód na pripojenie, kód večera ${view.code}`}
            >
              <QRCodeSVG value={`https://blizko.win/?suboj=${view.code}`} size={76} level="M" />
            </div>
            <h1 className="suboj-title">🧠 Súboj mozgov</h1>
            <div className="suboj-tv-header-code">
              <span>Kód večera</span>
              <strong>{view.code}</strong>
            </div>
          </div>
        ) : (
          <>
            <h1 className="suboj-title">🧠 Súboj mozgov</h1>
            <p className="suboj-sub">Krčmový kvíz · blizko.win</p>
          </>
        )}

        {!session && (
          <EntryScreen
            initialCode={initialCode ?? ''}
            profile={profile}
            onSession={startSession}
            showToast={showToast}
          />
        )}

        {session && !view && (
          <div className="suboj-card">
            <p>{error ?? 'Načítavam večer…'}</p>
            {error && (
              <div className="suboj-row">
                <button type="button" className="suboj-btn" onClick={() => void refresh()}>
                  Skúsiť znova
                </button>
                <button type="button" className="suboj-btn ghost" onClick={leave}>
                  Odpojiť tento telefón
                </button>
              </div>
            )}
          </div>
        )}

        {session && view && (
          <EveningScreen
            session={session}
            view={view}
            now={effectiveNow}
            acting={acting}
            act={act}
            refresh={refresh}
            onLeave={leave}
            onPlayGame={onPlayGame}
            showToast={showToast}
            onPlayLocalIntroVideo={() => setLocalIntroVideo(true)}
            league={league}
          />
        )}
      </div>
      {session?.role === 'tv' && view?.tvEnded && (
        <div className="suboj-celebration" role="status">
          <div className="suboj-celebration-inner">
            <div className="suboj-celebration-title">TV obrazovka ukončená</div>
            <div className="suboj-celebration-sub">Moderátor ukončil TV obrazovku.</div>
          </div>
        </div>
      )}
      {session?.role === 'tv' && !isFullscreen && !view?.tvEnded && (
        <button
          type="button"
          className="suboj-fullscreen-btn suboj-noprint"
          onClick={() => void document.documentElement.requestFullscreen?.().catch(() => {})}
        >
          ⛶ Celá obrazovka
        </button>
      )}
      {session?.role === 'tv' && view && !view.tvEnded && view.tvDisplay && view.tvDisplay !== 'auto' && (
        <div className="suboj-tv-override">
          {view.tvDisplay === 'standings' ? (
            <Standings view={view} title="🏆 Poradie" />
          ) : view.tvDisplay === 'league' ? (
            league ? (
              <LeagueTable league={league} />
            ) : (
              <div className="suboj-card" style={{ textAlign: 'center' }}>
                <h2>🏆 Liga tímov</h2>
                <p>Načítavam tabuľku ligy…</p>
              </div>
            )
          ) : (
            <div className="suboj-card" style={{ textAlign: 'center' }}>
              <h2>☕ Prestávka</h2>
              <p>Objednajte si niečo dobré, o chvíľu pokračujeme. 🍺</p>
            </div>
          )}
        </div>
      )}
      {session?.role === 'tv' && !view?.tvEnded && (
        <button
          type="button"
          className="suboj-tv-cancel suboj-noprint"
          aria-label="Zrušiť hru"
          onClick={() => {
            if (window.confirm('Naozaj zrušiť túto hru/večer? Nedá sa vrátiť.')) {
              void subojApi.cancelFromTv(session.code, session.token)
                .then(() => leave())
                .catch(() => showToast('Hru sa nepodarilo zrušiť.'))
            }
          }}
        >
          ✕ Zrušiť hru
        </button>
      )}
      {session?.role === 'tv' &&
        view?.phase === 'lobby' &&
        view.introVideoEndsAt &&
        (isPaused || Date.parse(view.introVideoEndsAt) > serverNowMs) &&
        view.introVideoEndsAt !== dismissedIntroEndsAt && (
          <IntroVideo
            endsAt={view.introVideoEndsAt}
            paused={isPaused}
            serverNowMs={serverNowMs}
            onEnded={() => setDismissedIntroEndsAt(view.introVideoEndsAt ?? null)}
          />
        )}
      {localIntroVideo && (
        <IntroVideo
          onEnded={() => setLocalIntroVideo(false)}
          onClose={() => setLocalIntroVideo(false)}
        />
      )}
      {countdownDisplayEndsAt && (
        <StartCountdown
          endsAt={countdownDisplayEndsAt}
          now={serverNowMs}
          onSkip={
            session?.role === 'host' && !isPaused
              ? () => {
                  setCountdownOverride(new Date(serverNowMs + 1000).toISOString())
                  void subojApi
                    .stopCountdown(session.code, session.token)
                    .then(() => refresh(true))
                    .catch(() => {
                      setCountdownOverride(null)
                      showToast('Odpočet sa nepodarilo preskočiť.')
                    })
                }
              : undefined
          }
        />
      )}
      {sad && view && (
        <SadReveal
          teams={view.teams}
          onSkip={() => {
            if (sadTimerRef.current) clearTimeout(sadTimerRef.current)
            setSad(false)
          }}
        />
      )}
      {celebration && (
        <Celebration
          fastest={celebration}
          onSkip={() => {
            if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current)
            setCelebration(null)
          }}
        />
      )}
      {isPaused && view && !view.tvEnded && (
        <div className="suboj-paused-banner" role="status">
          <strong>⏸️ Večer je pozastavený</strong>
          <span>
            {session?.role === 'host'
              ? 'Časomiera stojí, tímy aj TV ostávajú pripojené.'
              : 'Moderátor večer pozastavil — časomiera stojí, o chvíľu pokračujeme.'}
          </span>
          {session?.role === 'host' && (
            <button
              type="button"
              className="suboj-btn green"
              disabled={acting}
              onClick={() => void act(() => subojApi.resumeEvening(view.code, session.token), 'Večer pokračuje!')}
            >
              ▶️ Pokračovať
            </button>
          )}
        </div>
      )}
      {view?.lastSkippedAt &&
        serverNowMs - Date.parse(view.lastSkippedAt) >= 0 &&
        serverNowMs - Date.parse(view.lastSkippedAt) < 7000 &&
        !view.tvEnded && (
          <div className="suboj-skipped-banner" role="status">
            ⏭️ Moderátor preskočil otázku — bez bodov, ideme na ďalšiu.
          </div>
        )}
      {session?.role === 'tv' &&
        view &&
        !view.tvEnded &&
        (view.phase === 'break' || view.tvDisplay === 'break') && (
          <div className="suboj-break-qr" aria-label={`QR kód na pripojenie, kód večera ${view.code}`}>
            <QRCodeSVG value={`https://blizko.win/?suboj=${view.code}`} size={92} level="M" />
            <span>{view.code}</span>
          </div>
        )}
      {toast && <div className="suboj-toast">{toast}</div>}
    </div>
  )
}

/** Výber témy/balíka — rovnaký pri vytváraní večera aj pri novej hre. */
function ThemePicker({ theme, setTheme }: { theme: string; setTheme: (t: string) => void }) {
  return (
    <>
      <label>Téma večera</label>
      <div className="suboj-pills">
        {SUBOJ_THEMES.filter((t) => !t.id.startsWith('balik')).map((t) => (
          <button
            key={t.id}
            type="button"
            className={`suboj-pill ${theme === t.id ? 'active' : ''}`}
            onClick={() => setTheme(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <details className="suboj-prepared-packs">
        <summary>
          📦 Pripravené balíčky
          {theme.startsWith('balik') && (
            <span> · vybrané: {SUBOJ_THEMES.find((t) => t.id === theme)?.label.replace('📦 ', '')}</span>
          )}
        </summary>
        {PACK_GROUPS.map((g) => (
          <div key={g.label} className="suboj-pack-group">
            <h4>{g.label}</h4>
            <div className="suboj-pills">
              {SUBOJ_THEMES.filter((t) => g.test(t.id)).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`suboj-pill ${theme === t.id ? 'active' : ''}`}
                  onClick={() => setTheme(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </details>
    </>
  )
}

// ---------------------------------------------------------------------------
// Vstup: tím / moderátor / TV. Hráči moderátora ani TV bez PIN-u nevidia.
// ---------------------------------------------------------------------------

function EntryScreen({
  initialCode,
  profile,
  onSession,
  showToast,
}: {
  initialCode: string
  profile: SubojProfile
  onSession: (s: SubojSession) => void
  showToast: (m: string) => void
}) {
  const [tab, setTab] = useState<'tim' | 'moderator' | 'tv'>('tim')
  const [code, setCode] = useState(initialCode.toUpperCase())
  const [teamName, setTeamName] = useState('')
  const [members, setMembers] = useState(4)
  const [teamAvatar, setTeamAvatar] = useState(() => defaultTeamAvatar(profile.avatar))
  const [pin, setPin] = useState('')
  // Brána pred kartou moderátora aj TV (Daniel, 17. 12. 2026): po
  // stlačení záložky sa hneď pýta PIN a bez správneho PIN-u sa karta
  // vôbec neukáže. Overený PIN sa drží len v pamäti obrazovky.
  const [gateTab, setGateTab] = useState<'moderator' | 'tv' | null>(null)
  const [gatePin, setGatePin] = useState('')
  const [verifiedPin, setVerifiedPin] = useState('')
  const [venue, setVenue] = useState('')
  const [theme, setTheme] = useState('balik1')
  const [busy, setBusy] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [scanError, setScanError] = useState('')
  const scanVideoRef = useRef<HTMLVideoElement | null>(null)
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const scanStreamRef = useRef<MediaStream | null>(null)
  const scanRafRef = useRef(0)
  const stopScan = useCallback(() => {
    cancelAnimationFrame(scanRafRef.current)
    scanStreamRef.current?.getTracks().forEach((t) => t.stop())
    scanStreamRef.current = null
    setScanOpen(false)
  }, [])
  const [high, setHigh] = useState<{ venue: string; at: string; winners: { name: string; score: number }[] }[]>([])
  // Archív moderátora po overení PIN-u (dávka 2): história, vlastné
  // otázky a liga. Bez PIN-u sa nenačíta ani neukáže.
  const [archive, setArchive] = useState<SubojArchive | null>(null)
  const [archiveError, setArchiveError] = useState<string | null>(null)
  const [archiveBusy, setArchiveBusy] = useState(false)
  useEffect(() => {
    if (tab !== 'moderator' || !verifiedPin) return
    let alive = true
    setArchiveError(null)
    subojApi.archiveByPin(verifiedPin)
      .then((a) => { if (alive) setArchive(a) })
      .catch(() => {
        if (alive) {
          setArchive(null)
          setArchiveError('Archív sa nepodarilo načítať — server ho možno ešte nemá nasadený. Večer vieš vytvoriť aj bez neho.')
        }
      })
    return () => { alive = false }
  }, [tab, verifiedPin])
  const archiveAct = async (fn: () => Promise<SubojArchive>, okMsg: string): Promise<boolean> => {
    setArchiveBusy(true)
    try {
      setArchive(await fn())
      showToast(okMsg)
      return true
    } catch (e) {
      showToast(errMsg(e))
      return false
    } finally {
      setArchiveBusy(false)
    }
  }
  const stats = readSubojStats()

  useEffect(() => {
    subojApi.highScores().then(setHigh).catch(() => {})
  }, [])

  // Foťáčik na QR kód pri vytváraní tímu (Daniel 16. 12. 2026): kamera
  // telefónu naskenuje QR z TV, kód sa vyplní a tím sa pripojí.
  useEffect(() => {
    if (!scanOpen) return
    let cancelled = false
    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera')
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return }
        scanStreamRef.current = stream
        const video = scanVideoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        const tick = () => {
          const canvas = scanCanvasRef.current
          if (!video || !canvas || video.readyState < 2) { scanRafRef.current = requestAnimationFrame(tick); return }
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
            const found = jsQR(data.data, data.width, data.height)
            if (found?.data) {
              const fromUrl = found.data.match(/[?&](?:suboj|code)=([A-Za-z0-9]{4})/)
              const scanned = fromUrl ? fromUrl[1].toUpperCase() : found.data.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)
              if (scanned.length === 4) {
                stopScan()
                setCode(scanned)
                if (teamName.trim().length >= 2) {
                  void run(async () => {
                    const r = await subojApi.joinTeam(scanned, teamName.trim(), profile.color, teamAvatar, profile.name, members)
                    onSession({ code: scanned, role: 'team', token: r.token, teamId: r.teamId, teamName: teamName.trim(), at: Date.now() })
                  })
                } else {
                  showToast(`Kód ${scanned} vyplnený — doplň názov tímu a pripoj sa.`)
                }
                return
              }
            }
          }
          scanRafRef.current = requestAnimationFrame(tick)
        }
        scanRafRef.current = requestAnimationFrame(tick)
      } catch {
        setScanError('Fotoaparát sa nepodarilo zapnúť — kamera je odmietnutá alebo nedostupná. Povoľ fotoaparát pre túto stránku, alebo kód večera zadaj ručne.')
        setScanOpen(false)
      }
    }
    void start()
    return () => {
      cancelled = true
      cancelAnimationFrame(scanRafRef.current)
      scanStreamRef.current?.getTracks().forEach((t) => t.stop())
      scanStreamRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanOpen, stopScan])

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      showToast(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div style={{ textAlign: 'center' }}>
        <MascotBrain size={120} />
      </div>
      <div className="suboj-card">
        <p style={{ marginTop: 0 }}>
          Kvízový večer v krčme: tímy 2–6 ľudí, jeden telefón na tím, moderátor číta otázky
          a spúšťa časomieru (20 s, hudobná otázka 30 s a ukážka hrá sama). Počas čakania a prestávok hráte hry z ?BLIZKO!.
          <strong> Štartovné je zatiaľ zadarmo.</strong>
        </p>
        {stats && stats.evenings > 0 && (
          <p className="muted small">
            Tvoje štatistiky: {stats.evenings}× večer · {stats.wins}× výhra · najlepšie {stats.best} b
          </p>
        )}
        <div className="suboj-pills" role="tablist" aria-label="Kto si">
          <button type="button" className={`suboj-pill ${tab === 'tim' && !gateTab ? 'active' : ''}`} onClick={() => { setGateTab(null); setTab('tim') }}>
            👥 Sme tím
          </button>
          <button type="button" className={`suboj-pill ${tab === 'moderator' || gateTab === 'moderator' ? 'active' : ''}`} onClick={() => { setGatePin(''); setGateTab('moderator') }}>
            🎤 Moderátor
          </button>
          <button type="button" className={`suboj-pill ${tab === 'tv' || gateTab === 'tv' ? 'active' : ''}`} onClick={() => { setGatePin(''); setGateTab('tv') }}>
            📺 TV obrazovka
          </button>
        </div>

        {gateTab && (
          <>
            <h3>{gateTab === 'moderator' ? '🎤 Moderátor' : '📺 TV obrazovka'}</h3>
            <p className="muted">Sem sa dostane iba osoba s moderátorským PIN-om.</p>
            <label htmlFor="suboj-gate-pin">Moderátorský PIN</label>
            <input
              id="suboj-gate-pin"
              type="password"
              inputMode="numeric"
              autoFocus
              value={gatePin}
              onChange={(e) => setGatePin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="Zadaj moderátorský PIN"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && gatePin.length >= 4 && !busy) {
                  document.getElementById('suboj-gate-btn')?.click()
                }
              }}
            />
            <button
              id="suboj-gate-btn"
              type="button"
              className="suboj-btn big"
              disabled={busy || gatePin.length < 4}
              onClick={() =>
                void run(async () => {
                  await subojApi.verifyPin(gatePin)
                  setVerifiedPin(gatePin)
                  setPin(gatePin)
                  setTab(gateTab)
                  setGateTab(null)
                  setGatePin('')
                })
              }
            >
              🔐 Odomknúť
            </button>
          </>
        )}

        {!gateTab && tab === 'tim' && (
          <>
            <label htmlFor="suboj-code">Kód večera (z TV obrazovky alebo QR)</label>
            <div className="suboj-code-row">
              <input
                id="suboj-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))}
                placeholder="ABCD"
                autoCapitalize="characters"
                style={{ textAlign: 'center', fontSize: 30, letterSpacing: 8, fontFamily: 'Courier New, monospace' }}
              />
              <button
                type="button"
                className="suboj-btn suboj-qr-btn"
                aria-label="Naskenovať QR kód fotoaparátom"
                title="Naskenovať QR kód"
                onClick={() => { setScanError(''); setScanOpen(true) }}
              >
                📷
              </button>
            </div>
            {scanError && <p className="suboj-scan-error" role="alert">{scanError}</p>}
            {scanOpen && (
              <div className="suboj-scan">
                <video ref={scanVideoRef} playsInline muted />
                <canvas ref={scanCanvasRef} hidden />
                <p>Namier fotoaparát na QR kód na TV obrazovke.</p>
                <button type="button" className="suboj-btn ghost" onClick={stopScan}>Zrušiť skenovanie</button>
              </div>
            )}
            <label htmlFor="suboj-team">Názov tímu</label>
            <input
              id="suboj-team"
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value.slice(0, 24))}
              placeholder="Napr. Pivné mozgy"
            />
            <label>Koľko vás je pri stole? (2–6)</label>
            <div className="suboj-pills">
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`suboj-pill ${members === n ? 'active' : ''}`}
                  onClick={() => setMembers(n)}
                >
                  {n} {clovekWord(n)}
                </button>
              ))}
            </div>
            <label>Avatar tímu (vyberte si svoj)</label>
            <div className="suboj-avatar-grid" role="radiogroup" aria-label="Avatar tímu">
              {TEAM_AVATARS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={teamAvatar === a.id}
                  className={`suboj-avatar-pick ${teamAvatar === a.id ? 'active' : ''}`}
                  onClick={() => setTeamAvatar(a.id)}
                  title={a.label}
                >
                  <TeamAvatar avatar={a.id} size={52} />
                  <span>{a.label}</span>
                </button>
              ))}
            </div>
            <p className="muted small">
              Farba tímu sa vezme z tvojho profilu ?BLIZKO!
              {profile.name ? ` (${profile.name})` : ''}.
            </p>
            <button
              type="button"
              className="suboj-btn big"
              disabled={busy || code.length !== 4 || teamName.trim().length < 2}
              onClick={() =>
                void run(async () => {
                  const r = await subojApi.joinTeam(
                    code,
                    teamName.trim(),
                    profile.color,
                    teamAvatar,
                    profile.name,
                    members,
                  )
                  onSession({ code, role: 'team', token: r.token, teamId: r.teamId, teamName: teamName.trim(), at: Date.now() })
                })
              }
            >
              Pripojiť tím do kvízu
            </button>
            <button
              type="button"
              className="suboj-btn ghost big"
              style={{ marginTop: 10 }}
              disabled={busy || code.length !== 4 || teamName.trim().length < 2}
              onClick={() =>
                void run(async () => {
                  const r = await subojApi.rejoinTeam(code, teamName.trim())
                  onSession({ code, role: 'team', token: r.token, teamId: r.teamId, teamName: teamName.trim(), at: Date.now() })
                })
              }
            >
              Už hráme — vrátiť sa (iný telefón)
            </button>
          </>
        )}

        {!gateTab && tab === 'moderator' && (
          <>
            <h3>Nový večer</h3>
            <label htmlFor="suboj-venue">Podnik / miesto</label>
            <input
              id="suboj-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value.slice(0, 60))}
              placeholder="Napr. Krčma pod hrádzou"
            />
            <ThemePicker theme={theme} setTheme={setTheme} />
            <button
              type="button"
              className="suboj-btn big"
              disabled={busy || !verifiedPin}
              onClick={() =>
                void run(async () => {
                  const r = await subojApi.createEvening(verifiedPin, venue.trim(), theme)
                  onSession({ code: r.code, role: 'host', token: r.hostToken, at: Date.now() })
                })
              }
            >
              🎤 Vytvoriť večer
            </button>
            <h3 style={{ marginTop: 22 }}>Pokračovať v existujúcom večeri</h3>
            <label htmlFor="suboj-code2">Kód večera</label>
            <input
              id="suboj-code2"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))}
              placeholder="ABCD"
              autoCapitalize="characters"
            />
            <label htmlFor="suboj-pin2">Moderátorský PIN</label>
            <input
              id="suboj-pin2"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="Zadaj moderátorský PIN"
            />
            <button
              type="button"
              className="suboj-btn ghost big"
              disabled={busy || code.length !== 4 || pin.length < 4}
              onClick={() =>
                void run(async () => {
                  const r = await subojApi.unlock(code, pin, 'host')
                  onSession({ code, role: 'host', token: r.token, at: Date.now() })
                })
              }
            >
              Odomknúť moderátora PIN-om
            </button>
            <ModeratorArchive
              archive={archive}
              archiveError={archiveError}
              busy={archiveBusy || busy}
              onSave={(q) =>
                archiveAct(
                  () => subojApi.saveCustomByPin(verifiedPin, q),
                  q.id ? 'Vlastná otázka upravená.' : 'Vlastná otázka uložená do knižnice.',
                )
              }
              onDelete={async (id) => {
                await archiveAct(() => subojApi.deleteCustomByPin(verifiedPin, id), 'Vlastná otázka zmazaná.')
              }}
              onNewSeason={async () => {
                await archiveAct(() => subojApi.newSeasonByPin(verifiedPin), 'Nová sezóna ligy začala — body od nuly.')
              }}
            />
          </>
        )}

        {!gateTab && tab === 'tv' && (
          <>
            <p className="muted">
              TV obrazovku odomkne moderátor svojím PIN-om. Hráči ju na telefónoch nevidia.
              Telku pripoj HDMI káblom z notebooku a otvor blizko.win.
            </p>
            <label htmlFor="suboj-code3">Kód večera</label>
            <input
              id="suboj-code3"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))}
              placeholder="ABCD"
              autoCapitalize="characters"
            />
            <label htmlFor="suboj-pin3">Moderátorský PIN</label>
            <input
              id="suboj-pin3"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="Zadaj moderátorský PIN"
            />
            <button
              type="button"
              className="suboj-btn big"
              disabled={busy || code.length !== 4 || pin.length < 4}
              onClick={() =>
                void run(async () => {
                  const r = await subojApi.unlock(code, pin, 'tv')
                  onSession({ code, role: 'tv', token: r.token, at: Date.now() })
                })
              }
            >
              📺 Odomknúť TV obrazovku
            </button>
          </>
        )}
      </div>

      <div className="suboj-card">
        <h3>📖 Ako sa hrá</h3>
        <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.55 }}>
          <li>Predvolene 5 kôl × 10 otázok, kategórie nie sú pevné — klasické, obrázkové, hudobné aj zoraďovacie otázky sa miešajú kdekoľvek.</li>
          <li>Moderátor prečíta otázku a spustí časomieru (20 s, hudobná otázka 30 s a ukážka hrá sama na TV); až vtedy sa zobrazia možnosti A–D.</li>
          <li>Správna odpoveď 10 b + bonus za rýchlosť podľa poradia správnych odpovedí: najrýchlejší +5, ďalší +4, +3, +2, +1. Finále (posledné kolo): základ 20 b + rovnaký bonus. Maximum 850 b.</li>
          <li>Prvá odpoveď je konečná. Bez žolíka. Remízu o víťaza rozhodne tipovačka.</li>
          <li>Počas čakania a prestávok hráte hry z ?BLIZKO!; prestávkové body sa do kvízu nerátajú.</li>
        </ul>
      </div>

      {high.length > 0 && (
        <div className="suboj-card">
          <h3>🏆 High-scores — víťazi posledných večerov</h3>
          <div className="suboj-teams">
            {high.map((h, i) => (
              <div key={i} className="suboj-team">
                <span>{h.winners.map((w) => w.name).join(' + ')}</span>
                <span className="muted small">{h.venue}</span>
                <span className="score">{fmtPts(h.winners[0]?.score ?? 0)} b</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// Zdieľané časti: poradie, otázka, prestávka
// ---------------------------------------------------------------------------

function Standings({ view, title }: { view: SubojView; title?: string }) {
  const medals = ['🥇', '🥈', '🥉']
  // Medaily až do tabuľky po prvom kole (Daniel 16. 12. 2026) —
  // pri pripájaní/v lobby sa pri tímoch nezobrazujú.
  const showMedals = view.teams.some((t) => t.roundScores.length > 0)
  return (
    <div className="suboj-card">
      <h2>{title ?? '📊 Poradie'}</h2>
      {view.teams.length === 0 && <p className="muted">Zatiaľ žiadny tím. Pripojte sa kódom {view.code}.</p>}
      <div className="suboj-teams">
        {view.teams.map((t, i) => (
          <div key={t.id} className="suboj-team" style={t.id === view.myTeamId ? { borderColor: '#ffe600' } : undefined}>
            <span className="suboj-medal">{showMedals ? (medals[i] ?? `${i + 1}.`) : `${i + 1}.`}</span>
            <TeamAvatar avatar={t.avatar} size={44} />
            <span className="suboj-dot" style={{ background: t.color }} />
            <span>
              <strong>{t.name}</strong>
              {t.id === view.myTeamId ? ' (vy)' : ''}
              {/* Mená kapitánov sa v tabuľke tímov neukazujú (Daniel 16. 12. 2026). */}
              <span className="muted small"> · {t.members} {clovekWord(t.members)}</span>
            </span>
            <span className="score">{fmtPts(t.score)} b</span>
          </div>
        ))}
      </div>
      {view.teams.some((t) => t.roundScores.length > 0) && (
        <p className="muted small">
          Body za kolá:{' '}
          {view.teams
            .map((t) => `${t.name}: ${t.roundScores.map((n) => fmtPts(n)).join(' + ') || '0'}`)
            .join(' · ')}
        </p>
      )}
    </div>
  )
}


// ---------------------------------------------------------------------------
// Archív moderátora (dávka 2, 18. 12. 2026): história večerov, vlastné
// otázky a liga/sezóna. Históriu a vlastné otázky vidí len moderátor
// s PIN-om; tabuľku ligy aj TV obrazovka. Tímy z toho nevidia nič.
// ---------------------------------------------------------------------------

function fmtDateSk(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('sk-SK', {
    day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Europe/Bratislava',
  })
}

function LeagueTable({ league }: { league: SubojLeague }) {
  const medals = ['🥇', '🥈', '🥉']
  return (
    <div className="suboj-card">
      <h2>🏆 Liga tímov — sezóna č. {league.season.number}</h2>
      <p className="muted small" style={{ marginTop: 0 }}>
        Body tímov sčítané cez večery sezóny (od {fmtDateSk(league.season.startedAt)} ·{' '}
        {league.evenings} {league.evenings === 1 ? 'večer' : league.evenings >= 2 && league.evenings <= 4 ? 'večery' : 'večerov'}).
        Tím sa v lige pozná podľa názvu.
      </p>
      {league.rows.length === 0 ? (
        <p className="muted">V tejto sezóne zatiaľ žiadny skončený večer — liga sa naplní po prvom finále.</p>
      ) : (
        <div className="suboj-teams">
          {league.rows.map((r, i) => (
            <div key={`${r.name}-${i}`} className="suboj-team">
              <span className="suboj-medal">{medals[i] ?? `${i + 1}.`}</span>
              <TeamAvatar avatar={r.avatar} size={44} />
              <span className="suboj-dot" style={{ background: r.color }} />
              <span>
                <strong>{r.name}</strong>
                <span className="muted small">
                  {' '}· {r.evenings}× večer · {r.wins}× výhra · najlepšie {fmtPts(r.best)} b
                </span>
              </span>
              <span className="score">{fmtPts(r.points)} b</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function HistoryList({ archive }: { archive: SubojArchive }) {
  if (archive.history.length === 0) {
    return <p className="muted">Zatiaľ žiadny skončený večer v histórii. Po finále sa sem večer zapíše sám.</p>
  }
  return (
    <div>
      {archive.history.map((h) => (
        <details key={h.id} className="suboj-history-entry">
          <summary>
            📅 {fmtDateSk(h.date)} · {h.venue || 'bez podniku'} · 📦 {h.pack} ·{' '}
            {h.teams.length} {timWord(h.teams.length)}
            {h.winners.length > 0 ? ` · 🏆 ${h.winners.join(' + ')}` : ''}
          </summary>
          <div className="suboj-teams" style={{ marginTop: 8 }}>
            {h.teams.map((t) => (
              <div key={`${h.id}-${t.place}-${t.name}`} className="suboj-team">
                <span className="suboj-medal">{t.winner ? '🏆' : `${t.place}.`}</span>
                <TeamAvatar avatar={t.avatar} size={40} />
                <span className="suboj-dot" style={{ background: t.color }} />
                <span>
                  <strong>{t.name}</strong>
                  <span className="muted small">
                    {' '}· {t.members} {clovekWord(t.members)} · {t.correct} {skPlural(t.correct, 'správna', 'správne', 'správnych')}
                    {t.roundScores.length > 0 ? ` · kolá ${t.roundScores.map((n) => fmtPts(n)).join(' + ')}` : ''}
                  </span>
                </span>
                <span className="score">{fmtPts(t.score)} b</span>
              </div>
            ))}
          </div>
          <p className="muted small">Kód večera {h.code}</p>
        </details>
      ))}
    </div>
  )
}

function CustomQuestionsManager({
  archive,
  busy,
  onSave,
  onDelete,
  onUse,
  canUse,
}: {
  archive: SubojArchive
  busy: boolean
  onSave: (q: SubojCustomQuestionInput) => Promise<boolean>
  onDelete: (id: string) => Promise<void>
  onUse?: (id: string) => Promise<void>
  canUse?: boolean
}) {
  const [form, setForm] = useState<SubojCustomQuestionInput>({
    question: '', options: ['', '', '', ''], correct: 0, fact: '', category: '',
  })
  const valid =
    form.question.trim().length >= 5 &&
    form.options.every((o) => o.trim().length > 0) &&
    new Set(form.options.map((o) => o.trim().toLowerCase())).size === 4
  const reset = () =>
    setForm({ question: '', options: ['', '', '', ''], correct: 0, fact: '', category: '' })
  return (
    <div>
      <p className="muted small">
        Vlastné otázky moderátora sa ukladajú do knižnice a vieš ich použiť v ďalších večeroch.
        {onUse
          ? canUse
            ? ' V tomto večeri sa zaradená otázka nahradí za jednu otázku setu (aj v pevnom balíčku).'
            : ' Do bežiaceho večera sa už zaraďovať nedá — len v lobby pred štartom.'
          : ' Po vytvorení večera ich v lobby zaradíš tlačidlom Použiť v tomto večeri.'}
      </p>
      <h4 style={{ margin: '10px 0 4px' }}>{form.id ? '✏️ Upraviť vlastnú otázku' : '➕ Nová vlastná otázka'}</h4>
      <input
        type="text"
        value={form.question}
        onChange={(e) => setForm({ ...form, question: e.target.value.slice(0, 200) })}
        placeholder="Text otázky"
        aria-label="Text vlastnej otázky"
      />
      {form.options.map((opt, i) => (
        <div key={i} className="suboj-row suboj-option-row" style={{ alignItems: 'center' }}>
          <button
            type="button"
            className={`suboj-pill ${form.correct === i ? 'active' : ''}`}
            onClick={() => setForm({ ...form, correct: i })}
            aria-label={`Možnosť ${LETTERS[i]} je správna`}
          >
            {LETTERS[i]}{form.correct === i ? ' ✓' : ''}
          </button>
          <input
            type="text"
            value={opt}
            onChange={(e) => {
              const options = [...form.options]
              options[i] = e.target.value.slice(0, 80)
              setForm({ ...form, options })
            }}
            placeholder={`Možnosť ${LETTERS[i]}`}
            aria-label={`Možnosť ${LETTERS[i]}`}
          />
        </div>
      ))}
      <div className="suboj-row">
        <input
          type="text"
          value={form.category ?? ''}
          onChange={(e) => setForm({ ...form, category: e.target.value.slice(0, 40) })}
          placeholder="Kategória (nepovinné)"
          aria-label="Kategória vlastnej otázky"
        />
        <input
          type="text"
          value={form.fact ?? ''}
          onChange={(e) => setForm({ ...form, fact: e.target.value.slice(0, 300) })}
          placeholder="Zaujímavosť po odhalení (nepovinné)"
          aria-label="Zaujímavosť vlastnej otázky"
        />
      </div>
      <div className="suboj-row">
        <button
          type="button"
          className="suboj-btn green"
          disabled={busy || !valid}
          onClick={() =>
            void onSave(form).then((ok) => {
              if (ok) reset()
            })
          }
        >
          {form.id ? '💾 Uložiť úpravu' : '💾 Uložiť vlastnú otázku'}
        </button>
        {form.id && (
          <button type="button" className="suboj-btn ghost" disabled={busy} onClick={reset}>
            Zrušiť úpravu
          </button>
        )}
      </div>
      <h4 style={{ margin: '16px 0 6px' }}>Knižnica vlastných otázok ({archive.customQuestions.length})</h4>
      {archive.customQuestions.length === 0 && (
        <p className="muted small">Zatiaľ žiadna vlastná otázka.</p>
      )}
      {archive.customQuestions.map((q) => (
        <div key={q.id} className="suboj-setitem">
          <strong>{q.question}</strong>
          <div className="muted small">
            {q.options.map((o, i) => `${LETTERS[i]} ${o}${i === q.correct ? ' ✓' : ''}`).join(' · ')}
          </div>
          <div className="muted small">
            {q.category}
            {q.fact ? ` · 💡 ${q.fact}` : ''}
            {q.usedCount > 0
              ? ` · použitá ${q.usedCount}×${q.lastUsedAt ? ` (naposledy ${fmtDateSk(q.lastUsedAt)})` : ''}`
              : ' · zatiaľ nepoužitá'}
          </div>
          <div className="suboj-row" style={{ marginTop: 6 }}>
            {onUse && (
              <button
                type="button"
                className="suboj-btn green"
                disabled={busy || !canUse}
                onClick={() => void onUse(q.id)}
              >
                🎯 Použiť v tomto večeri
              </button>
            )}
            <button
              type="button"
              className="suboj-pill"
              disabled={busy}
              onClick={() =>
                setForm({
                  id: q.id, question: q.question, options: [...q.options],
                  correct: q.correct, fact: q.fact, category: q.category,
                })
              }
            >
              ✏️ Upraviť
            </button>
            <button
              type="button"
              className="suboj-pill"
              disabled={busy}
              onClick={() => {
                if (window.confirm('Zmazať túto vlastnú otázku z knižnice?')) void onDelete(q.id)
              }}
            >
              🗑️ Zmazať
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

function ModeratorArchive({
  archive,
  archiveError,
  busy,
  onSave,
  onDelete,
  onUse,
  canUse,
  onNewSeason,
}: {
  archive: SubojArchive | null
  archiveError: string | null
  busy: boolean
  onSave: (q: SubojCustomQuestionInput) => Promise<boolean>
  onDelete: (id: string) => Promise<void>
  onUse?: (id: string) => Promise<void>
  canUse?: boolean
  onNewSeason: () => Promise<void>
}) {
  if (!archive) {
    return (
      <div style={{ marginTop: 18 }}>
        <h3>🗂️ Archív moderátora</h3>
        <p className="muted small">
          {archiveError ?? 'Načítavam históriu večerov, vlastné otázky a ligu…'}
        </p>
      </div>
    )
  }
  return (
    <div style={{ marginTop: 18 }}>
      <h3>🗂️ Archív moderátora</h3>
      <p className="muted small">
        Vidí len moderátor s PIN-om. Tímy históriu ani vlastné otázky nevidia;
        tabuľku ligy vieš ukázať aj na TV.
      </p>
      <details>
        <summary>🏆 Liga a sezóna (sezóna č. {archive.season.number})</summary>
        <LeagueTable league={archive.league} />
        <button
          type="button"
          className="suboj-btn ghost"
          disabled={busy}
          onClick={() => {
            if (
              window.confirm(
                'Začať novú sezónu ligy? Body tímov sa budú počítať od nuly, história večerov ostáva zachovaná.',
              )
            ) {
              void onNewSeason()
            }
          }}
        >
          🆕 Začať novú sezónu
        </button>
      </details>
      <details>
        <summary>📜 História večerov ({archive.history.length})</summary>
        <HistoryList archive={archive} />
      </details>
      <details>
        <summary>✍️ Vlastné otázky ({archive.customQuestions.length})</summary>
        <CustomQuestionsManager
          archive={archive}
          busy={busy}
          onSave={onSave}
          onDelete={onDelete}
          onUse={onUse}
          canUse={canUse}
        />
      </details>
    </div>
  )
}

/**
 * Odkrývanie obrázka po častiach ako v hre Čo je to? (Daniel
 * 18. 12. 2026): mriežka 6 × 5 dlaždíc s otáznikmi sa počas časomiery
 * postupne odkrýva v náhodnom poradí, rovnakom na TV aj telefónoch
 * (poradie je deterministické zo seedu otázky). Úplne odkryté je
 * v poslednej pätine času. Moderátor a odhalenie vidia ostrý obrázok.
 */
const REVEAL_COLS = 6
const REVEAL_ROWS = 5
function tileOrder(seed: string): number[] {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
  const tiles = Array.from({ length: REVEAL_COLS * REVEAL_ROWS }, (_, i) => i)
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
  }
  return tiles
}

function TileRevealImage({
  src,
  seed,
  revealedCount,
  full,
}: {
  src: string
  seed: string
  revealedCount: number
  full?: boolean
}) {
  const order = tileOrder(seed)
  const revealed = new Set(order.slice(0, revealedCount))
  const total = REVEAL_COLS * REVEAL_ROWS
  return (
    <span className={`suboj-qimg-wrap${full ? ' full' : ''}`}>
      <img
        className={full ? undefined : 'suboj-qimg shrunk'}
        src={src}
        alt="Obrázková úloha"
        draggable={false}
      />
      {revealedCount < total && (
        <span
          className="obrazok-tiles"
          style={{
            gridTemplateColumns: `repeat(${REVEAL_COLS}, 1fr)`,
            gridTemplateRows: `repeat(${REVEAL_ROWS}, 1fr)`,
          }}
          aria-hidden="true"
        >
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`obrazok-tile${revealed.has(i) ? ' revealed' : ''}`}>
              {!revealed.has(i) && <span className="obrazok-tile-q">?</span>}
            </span>
          ))}
        </span>
      )}
    </span>
  )
}

function QuestionCard({
  view,
  session,
  now,
  act,
  acting,
}: {
  view: SubojView
  session: SubojSession
  now: number
  act: (fn: () => Promise<void>, ok?: string) => Promise<void>
  acting: boolean
}) {
  const q = view.question
  // Zoraďovačka klikaním zhora dole (Daniel 16. 12. 2026): prvé kliknutie
  // = prvé miesto, žiadne šípky. picked = indexy v kliknutom poradí.
  const [picked, setPicked] = useState<number[]>([])
  const [rated, setRated] = useState(false)
  // Automatická poistka: tím hneď po ťuknutí vidí, čo ťukol, a server
  // vráti potvrdenie, čo zapísal (text + čas). Moderátor nič nesleduje.
  const [pendingLabel, setPendingLabel] = useState<string | null>(null)
  const [ack, setAck] = useState<SubojAnswerAck | null>(null)
  const [tappedLabel, setTappedLabel] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const qKey = q ? `${q.practice ? 'p' : 'q'}${q.index}` : ''
  useEffect(() => {
    setPicked([])
    setRated(false)
    setPendingLabel(null)
    setAck(null)
    setTappedLabel(null)
  }, [qKey])
  // Hudobná ukážka hrá sama po spustení časomiery na TV a moderátorovi
  // (Daniel 18. 12. 2026) — tímy hádajú, na ich telefónoch nehrá, aby
  // sa zvuk nebil z viacerých zariadení. Tlačidlo ostáva ako záloha,
  // keď prehliadač autoplay zablokuje. Pri odhalení ukážka stíchne.
  const previewUrl = q?.previewUrl ?? null
  const timerStartedAt = q?.startedAt ?? null
  const qRevealed = q?.revealed ?? false
  const eveningPaused = !!view.paused
  const previewStartedForRef = useRef<string | null>(null)
  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    if (qRevealed || eveningPaused) {
      a.pause()
      return
    }
    if (previewUrl && timerStartedAt && session.role !== 'team') {
      // Po pauze ukážka pokračuje tam, kde stála — od začiatku hrá
      // len pri novej časomiere.
      if (previewStartedForRef.current !== timerStartedAt) {
        previewStartedForRef.current = timerStartedAt
        a.currentTime = 0
      }
      void a.play().catch(() => {})
    }
  }, [previewUrl, timerStartedAt, qRevealed, session.role, eveningPaused])
  if (!q) return null

  const endsMs = q.endsAt ? Date.parse(q.endsAt) : null
  const remainMs = endsMs != null ? Math.max(0, endsMs - now) : null
  const remainSec = remainMs != null ? Math.ceil(remainMs / 1000) : null
  const pct = remainMs != null ? Math.min(100, (remainMs / (q.seconds * 1000)) * 100) : 100
  // Obrázkové otázky vrátane O balíkov (Daniel 18. 12. 2026): obrázok
  // sa počas časomiery odkrýva po častiach ako v Čo je to? — dlaždice
  // miznú postupne, úplne odkryté je v poslednej pätine času. Pred
  // časomierou je zakrytý celý. Moderátor a odhalenie vidia ostrý.
  const tileReveal = q.type === 'obrazkova' && !!q.imageUrl && !q.revealed && session.role !== 'host'
  const revealedTiles = !tileReveal
    ? REVEAL_COLS * REVEAL_ROWS
    : q.startedAt && remainMs != null
      ? Math.min(
          REVEAL_COLS * REVEAL_ROWS,
          Math.floor(
            Math.max(0, Math.min(1, (q.seconds * 1000 - remainMs) / (q.seconds * 1000 * 0.8))) *
              REVEAL_COLS *
              REVEAL_ROWS,
          ),
        )
      : 0
  const tileSeed = `${view.code}-${q.practice ? 'p' : 'q'}${q.index}-${q.imageUrl ?? ''}`
  // Obrázková otázka na TV (Daniel 18. 12. 2026): obrázok na celú
  // obrazovku bez možností A–D aj počas časomiery, odkrýva sa po
  // dlaždiciach. Na telefóne tímu obrázok nie je (Daniel 18. 12. 2026
  // večer) — len otázka a možnosti A–D, obrázok sledujú na TV a
  // server tímu imageUrl ani neposiela. Poistka: keď TV nie je
  // pripojená alebo vypadne, server obrázok pošle aj na telefóny
  // (imageOnPhones) a ukáže sa s dlaždicami aj možnosťami.
  const tvPicture = session.role === 'tv' && q.type === 'obrazkova' && !!q.imageUrl && !q.revealed
  const isTeam = session.role === 'team'
  const teamPictureHidden = isTeam && q.type === 'obrazkova' && !q.imageOnPhones
  const answered = q.myAnswer != null
  const canAnswer =
    isTeam && !!q.startedAt && !q.revealed && !answered && !view.paused &&
    (remainMs == null || remainMs > 0)

  const submitAnswer = (choice: number | number[], label: string, meta: { optionText?: string; optionTexts?: string[] }) => {
    setTappedLabel(label)
    setPendingLabel(label)
    void act(async () => {
      try {
        const r = await subojApi.answer(view.code, session.token, choice, {
          ...meta,
          questionIndex: q.index,
          practice: q.practice,
        })
        if (r?.ack) setAck(r.ack)
      } finally {
        setPendingLabel(null)
      }
    })
  }


  return (
    <div className={`suboj-card${q.revealed ? ' revealed' : ''}`}>
      <div className="suboj-qmeta">
        <span className="suboj-chip">
          {q.practice ? `Cvičná ${q.numberInRound}/4` : `${q.round}. kolo · otázka ${q.numberInRound}/${q.perRound}`}
        </span>
        <span className="suboj-chip">{q.category}</span>
        <span className="suboj-chip">{'⭐'.repeat(q.difficulty)}</span>
        {q.finale && <span className="suboj-chip finale">🏁 Finále ×2</span>}
        <span className="suboj-chip">Odpovedalo {q.answeredCount}/{q.teamCount}</span>
      </div>

      {q.imageUrl && !teamPictureHidden && !q.revealed && session.role !== 'host' && (!q.startedAt || tvPicture) ? (
        /* Obrázková otázka pred časomierou (Daniel 16. 12. 2026): obrázok
           na celú obrazovku na TV aj mobile; po spustení časomiery sa
           zmenší a zobrazia sa odpovede A–D. Moderátorovi celá obrazovka
           blokovala ovládanie (hotdog, 16. 12. večer) — jemu sa obrázok
           ukazuje zmenšený v karte a tlačidlá ostávajú viditeľné. */
        <div className={`suboj-qimg-full${tvPicture ? ' tv-picture' : ''}`}>
          {tileReveal ? (
            <TileRevealImage src={q.imageUrl} seed={tileSeed} revealedCount={revealedTiles} full />
          ) : (
            <img src={q.imageUrl} alt="Obrázková úloha" draggable={false} />
          )}
          <div className="suboj-qimg-caption">{q.question}</div>
          {tvPicture && q.startedAt && remainSec != null && (
            <>
              <div className={`suboj-qimg-timer${remainSec <= 5 ? ' low' : ''}`}>{remainSec}</div>
              <div className="suboj-qimg-progress" aria-hidden="true"><div style={{ width: `${pct}%` }} /></div>
              <div className="suboj-qimg-answered">Odpovedalo {q.answeredCount}/{q.teamCount}</div>
            </>
          )}
        </div>
      ) : (
        <>
          {q.imageUrl &&
            !teamPictureHidden &&
            (tileReveal ? (
              <TileRevealImage src={q.imageUrl} seed={tileSeed} revealedCount={revealedTiles} />
            ) : (
              <img className="suboj-qimg shrunk" src={q.imageUrl} alt="Obrázková úloha" draggable={false} />
            ))}
          <p className="suboj-question">{q.question}</p>
        </>
      )}

      {q.type === 'hudobna' && q.previewUrl && (
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <audio ref={audioRef} src={q.previewUrl} preload="auto" />
          <button
            type="button"
            className="suboj-btn"
            onClick={() => {
              const a = audioRef.current
              if (a) {
                a.currentTime = 0
                void a.play().catch(() => {})
              }
            }}
          >
            ▶️ Prehrať ukážku
          </button>
          {q.revealed && q.artist && <p className="muted small">Interpret: {q.artist}</p>}
        </div>
      )}

      {!tvPicture && !q.startedAt && !q.revealed && (
        <div className="suboj-hidden-options">
          🎤 Moderátor číta otázku…
          <br />
          Možnosti A–D sa zobrazia, keď spustí {q.seconds}-sekundovú časomieru.
        </div>
      )}

      {!tvPicture && q.startedAt && !q.revealed && remainSec != null && (
        <>
          <div className="suboj-timer-num">{view.paused ? `⏸️ ${remainSec}` : remainSec}</div>
          <div className={`suboj-timer ${remainSec <= 5 ? 'low' : ''}`} aria-hidden="true">
            <div style={{ width: `${pct}%` }} />
          </div>
        </>
      )}

      {!tvPicture && q.type !== 'zoradovacka' && q.options.length > 0 && (
        <div className="suboj-answers">
          {q.options.map((opt, i) => {
            const mine = answered && q.myAnswer === i
            const isCorrect = q.revealed && q.correct === i
            const cls = [
              'suboj-answer',
              ANSWER_CLS[i],
              mine && !q.revealed ? 'selected' : '',
              isCorrect ? 'correct' : '',
              q.revealed && mine && !isCorrect ? 'mine-wrong' : '',
              q.revealed && !isCorrect && !mine ? 'dim' : '',
            ].join(' ')
            return (
              <button
                key={i}
                type="button"
                className={cls}
                disabled={!canAnswer || acting}
                onClick={() => submitAnswer(i, `${LETTERS[i]} — ${opt}`, { optionText: opt })}
              >
                <span className="letter">{SHAPES[i]} {LETTERS[i]}</span>
                <span className="suboj-answer-text">{opt}</span>
                {q.revealed && mine && isCorrect && <span className="suboj-answer-badge good">Vaša odpoveď ✓</span>}
                {q.revealed && mine && !isCorrect && <span className="suboj-answer-badge bad">Vaša odpoveď ✗</span>}
                {q.revealed && !mine && isCorrect && <span className="suboj-answer-badge good">Správna odpoveď</span>}
              </button>
            )
          })}
        </div>
      )}

      {q.type === 'zoradovacka' && q.options.length > 0 && !q.revealed && (
        <>
          {canAnswer && (
            <p className="suboj-order-hint">
              Klikajte na odpovede v poradí zhora dole — prvé kliknutie je prvé miesto.
              ({picked.length}/{q.options.length})
            </p>
          )}
          <div className="suboj-order">
            {(answered && Array.isArray(q.myAnswer) ? q.myAnswer : picked).map((displayIdx, pos) => (
              <div key={displayIdx} className="suboj-order-item picked">
                <span className="pos">{pos + 1}</span>
                <span>{q.options[displayIdx]}</span>
              </div>
            ))}
            {!answered && q.options.map((opt, displayIdx) =>
              picked.includes(displayIdx) ? null : (
                <button
                  key={displayIdx}
                  type="button"
                  className="suboj-order-item suboj-order-pick"
                  disabled={!canAnswer || acting}
                  onClick={() => setPicked((prev) => (prev.includes(displayIdx) ? prev : [...prev, displayIdx]))}
                >
                  <span className="pos">{picked.length + 1}?</span>
                  <span>{opt}</span>
                </button>
              ),
            )}
          </div>
          {canAnswer && picked.length > 0 && (
            <div className="suboj-row" style={{ marginTop: 12 }}>
              <button type="button" className="suboj-btn ghost" onClick={() => setPicked((prev) => prev.slice(0, -1))}>
                ↩️ Vrátiť posledné kliknutie
              </button>
              <button type="button" className="suboj-btn ghost" onClick={() => setPicked([])}>
                🧹 Začať znova
              </button>
            </div>
          )}
          {canAnswer && picked.length === q.options.length && (
            <button
              type="button"
              className="suboj-btn big"
              style={{ marginTop: 12 }}
              disabled={acting}
              onClick={() =>
                submitAnswer(picked, picked.map((d) => q.options[d]).join(' → '), {
                  optionTexts: picked.map((d) => q.options[d]),
                })
              }
            >
              Odoslať poradie
            </button>
          )}
        </>
      )}

      {q.type === 'zoradovacka' && q.revealed && q.correctItems && (
        <div className="suboj-order">
          {q.correctItems.map((item, pos) => (
            <div key={pos} className="suboj-order-item">
              <span className="pos">{pos + 1}</span>
              <span>
                {item}
                {q.notes?.[pos] ? <span className="muted"> — {q.notes[pos]}</span> : null}
              </span>
            </div>
          ))}
        </div>
      )}

      {isTeam && pendingLabel && !q.revealed && (
        <p style={{ textAlign: 'center', fontWeight: 900, fontSize: 19 }}>
          ⏳ Odosielam vašu odpoveď: {pendingLabel}…
        </p>
      )}
      {isTeam && answered && !pendingLabel && !q.revealed && (
        <p style={{ textAlign: 'center', fontWeight: 900, fontSize: 19 }}>
          {ack
            ? `✅ Server zapísal: ${ack.optionText ?? (ack.optionTexts ?? []).join(' → ')} · čas ${(ack.ms / 1000).toFixed(1).replace('.', ',')} s. Prvá odpoveď je konečná.`
            : `✅ Odpoveď zapísaná${tappedLabel ? `: ${tappedLabel}` : ''}. Prvá odpoveď je konečná — čakajte na odhalenie.`}
          {ack && tappedLabel && ack.optionText && !tappedLabel.endsWith(ack.optionText) && (
            <span style={{ display: 'block', color: '#ffd23f' }}>
              Appka zápis sama opravila na možnosť, ktorú ste ťukli — moderátor nemusí nič robiť.
            </span>
          )}
        </p>
      )}

      {q.revealed && (
        <>
          {isTeam && q.myPoints != null && (
            <p style={{ textAlign: 'center', fontSize: 26, fontWeight: 900, color: q.myPoints > 0 ? '#37e08b' : '#ff8fa3' }}>
              {q.practice ? 'Cvičná otázka — bez bodov.' : q.myPoints > 0 ? `+${fmtPts(q.myPoints)} ${bodWord(q.myPoints)}! 🎉` : 'Bez bodov.'}
            </p>
          )}
          {isTeam && q.type !== 'zoradovacka' && typeof q.myAnswer === 'number' && q.correct != null && (
            <p className="suboj-reveal-summary">
              {q.myAnswer === q.correct
                ? `Vybrali ste ${LETTERS[q.myAnswer]} — ${q.options[q.myAnswer]}. Správne! ✓`
                : `Vybrali ste ${LETTERS[q.myAnswer]} — ${q.options[q.myAnswer]}. Správna odpoveď je ${LETTERS[q.correct]} — ${q.options[q.correct]}.`}
            </p>
          )}
          {q.fact && (
            <div className="suboj-fact">
              {q.factImage && <img src={q.factImage} alt="" draggable={false} />}
              <p>💡 {q.fact}</p>
            </div>
          )}
          {q.points.length > 0 && (
            <p className="muted" style={{ textAlign: 'center' }}>
              {q.points
                .slice()
                .sort((a, b) => b.points - a.points)
                .map((p) => `${p.teamName} +${fmtPts(p.points)}`)
                .join(' · ')}
            </p>
          )}
          {isTeam && !q.practice && !rated && (
            <div style={{ textAlign: 'center' }}>
              <span className="muted small">Ako sa vám otázka páčila? </span>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  className="suboj-pill"
                  style={{ padding: '6px 10px' }}
                  onClick={() => {
                    setRated(true)
                    void act(() => subojApi.rateQuestion(view.code, session.token, s), 'Ďakujeme za hodnotenie.')
                  }}
                >
                  {'⭐'.repeat(s)}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function BreakGames({ onPlayGame }: { onPlayGame: (mode: string) => void }) {
  return (
    <div className="suboj-card">
      <h2>🎮 Hry z ?BLIZKO! počas čakania</h2>
      <p className="muted small">
        Zahrajte si so stolom, kým kvíz pokračuje. Hry sú počas otázky zamknuté
        a prestávkové body sa do kvízu nerátajú — je to len minihra.
        Pred koncom prestávky vás appka sama vráti do kvízu.
      </p>
      <div className="suboj-games">
        {BREAK_GAMES.map((g) => (
          <button
            key={g.mode}
            type="button"
            className="suboj-game-tile"
            style={{ background: g.color }}
            onClick={() => onPlayGame(g.mode)}
          >
            {g.label}
          </button>
        ))}
      </div>
    </div>
  )
}

interface Stroke { c: string; w: number; p: number[] }

function drawStrokes(canvas: HTMLCanvasElement, strokes: Stroke[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const scale = canvas.width / 1000
  for (const st of strokes) {
    ctx.strokeStyle = st.c
    ctx.lineWidth = Math.max(1, st.w * scale)
    ctx.beginPath()
    for (let i = 0; i + 1 < st.p.length; i += 2) {
      const x = st.p[i] * scale
      const y = st.p[i + 1] * scale
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    if (st.p.length === 2) ctx.lineTo(st.p[0] * scale + 0.1, st.p[1] * scale + 0.1)
    ctx.stroke()
  }
}

function CmaranicaPanel({
  view,
  session,
  act,
  acting,
}: {
  view: SubojView
  session: SubojSession
  act: (fn: () => Promise<void>, ok?: string) => Promise<void>
  acting: boolean
}) {
  const c = view.cmaranica
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const localStrokes = useRef<Stroke[]>([])
  const drawing = useRef<Stroke | null>(null)
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [color, setColor] = useState('#111827')

  useEffect(() => {
    if (canvasRef.current && c) {
      if (!c.isDrawer) localStrokes.current = c.strokes as Stroke[]
      drawStrokes(canvasRef.current, (c.isDrawer ? localStrokes.current : c.strokes) as Stroke[])
    }
  }, [c])

  useEffect(() => {
    localStrokes.current = []
  }, [c?.roundNo])

  if (!c) {
    if (session.role !== 'host') return null
    return (
      <div className="suboj-card">
        <h2>🎨 Čmáranica na TV</h2>
        <p className="muted small">
          Náhodný tím kreslí na telefóne, kresba sa premieta na TV a háda celá krčma.
          Minihra bez bodov.
        </p>
        <button
          type="button"
          className="suboj-btn big"
          disabled={acting}
          onClick={() => void act(() => subojApi.cmaranicaStart(view.code, session.token))}
        >
          Vylosovať kresliaceho
        </button>
      </div>
    )
  }

  const toPoint = (e: React.PointerEvent) => {
    const rect = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect()
    return [
      Math.round(((e.clientX - rect.left) / rect.width) * 1000),
      Math.round(((e.clientY - rect.top) / rect.height) * 750),
    ]
  }
  const scheduleSend = () => {
    if (sendTimer.current) return
    sendTimer.current = setTimeout(() => {
      sendTimer.current = null
      void subojApi
        .cmaranicaStrokes(view.code, session.token, localStrokes.current.slice(-300))
        .catch(() => {})
    }, 350)
  }

  return (
    <div className="suboj-card">
      <h2>🎨 Čmáranica na TV — kreslí tím {c.drawerTeamName}</h2>
      {c.isDrawer && c.state === 'drawing' && (
        <p style={{ fontSize: 20 }}>
          Tvoje tajné slovo: <strong style={{ color: '#ffe600' }}>{c.word}</strong>{' '}
          <span className="muted small">(kategória {c.category}) — kresli, nehovor!</span>
        </p>
      )}
      {!c.isDrawer && c.state === 'drawing' && (
        <p className="muted">Kategória: {c.category}. Hádajte nahlas — kto vie, prihlási sa tlačidlom.</p>
      )}
      {c.state === 'revealed' && (
        <p style={{ fontSize: 22, fontWeight: 900 }}>🎉 Bolo to: {c.word}</p>
      )}
      <div className="suboj-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={1000}
          height={750}
          onPointerDown={(e) => {
            if (!c.isDrawer || c.state !== 'drawing') return
            ;(e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId)
            const [x, y] = toPoint(e)
            drawing.current = { c: color, w: 10, p: [x, y] }
            localStrokes.current = [...localStrokes.current, drawing.current]
            if (canvasRef.current) drawStrokes(canvasRef.current, localStrokes.current)
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return
            const [x, y] = toPoint(e)
            drawing.current.p.push(x, y)
            if (canvasRef.current) drawStrokes(canvasRef.current, localStrokes.current)
            scheduleSend()
          }}
          onPointerUp={() => {
            drawing.current = null
            scheduleSend()
          }}
        />
      </div>
      {c.isDrawer && c.state === 'drawing' && (
        <div className="suboj-pills" style={{ marginTop: 10 }}>
          {['#111827', '#e21b3c', '#1368ce', '#26890c', '#d89e00', '#7b1fa2'].map((col) => (
            <button
              key={col}
              type="button"
              aria-label={`Farba ${col}`}
              className={`suboj-pill ${color === col ? 'active' : ''}`}
              style={{ background: col, width: 46, height: 40 }}
              onClick={() => setColor(col)}
            />
          ))}
          <button
            type="button"
            className="suboj-pill"
            onClick={() => {
              localStrokes.current = []
              if (canvasRef.current) drawStrokes(canvasRef.current, [])
              scheduleSend()
            }}
          >
            🧹 Zmazať
          </button>
        </div>
      )}
      {session.role === 'team' && !c.isDrawer && c.state === 'drawing' && (
        <button
          type="button"
          className="suboj-btn big"
          style={{ marginTop: 12 }}
          disabled={acting || c.buzzes.some((b) => b.teamId === view.myTeamId)}
          onClick={() => void act(() => subojApi.cmaranicaBuzz(view.code, session.token), 'Prihlásení! Povedzte tip nahlas.')}
        >
          🙋 Vieme odpoveď!
        </button>
      )}
      {c.buzzes.length > 0 && (
        <p className="muted">
          Prihlásení v poradí: {c.buzzes.map((b, i) => `${i + 1}. ${b.teamName}`).join(' · ')}
        </p>
      )}
      {session.role === 'host' && (
        <div className="suboj-row" style={{ marginTop: 10 }}>
          {c.state === 'drawing' && c.buzzes.length > 0 && (
            <>
              <button
                type="button"
                className="suboj-btn green"
                disabled={acting}
                onClick={() => void act(() => subojApi.cmaranicaJudge(view.code, session.token, true))}
              >
                ✅ {c.buzzes[0].teamName} uhádli
              </button>
              <button
                type="button"
                className="suboj-btn danger"
                disabled={acting}
                onClick={() => void act(() => subojApi.cmaranicaJudge(view.code, session.token, false))}
              >
                ❌ Nie — ďalší prihlásený
              </button>
            </>
          )}
          <button
            type="button"
            className="suboj-btn ghost"
            disabled={acting}
            onClick={() => void act(() => subojApi.cmaranicaStart(view.code, session.token))}
          >
            🎲 Ďalší kresliaci
          </button>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Večer podľa fázy a roly
// ---------------------------------------------------------------------------

function EveningScreen({
  session,
  view,
  now,
  acting,
  act,
  refresh,
  onLeave,
  onPlayGame,
  showToast,
  onPlayLocalIntroVideo,
  league,
}: {
  session: SubojSession
  view: SubojView
  now: number
  acting: boolean
  act: (fn: () => Promise<void>, ok?: string) => Promise<void>
  refresh: () => Promise<void>
  onLeave: () => void
  onPlayGame: (mode: string) => void
  showToast: (m: string) => void
  onPlayLocalIntroVideo: () => void
  league: SubojLeague | null
}) {
  const isHost = session.role === 'host'
  const isTv = session.role === 'tv'
  const isTeam = session.role === 'team'
  const joinUrl = `https://blizko.win/?suboj=${view.code}`
  const breakRemain =
    view.phase === 'break' && view.breakEndsAt
      ? Math.max(0, Math.ceil((Date.parse(view.breakEndsAt) - now) / 1000))
      : null
  const [tieGuess, setTieGuess] = useState('')
  const [teamQ, setTeamQ] = useState({ text: '', options: ['', '', '', ''], correct: 0 })

  return (
    <>
      {!(isTv && view.phase !== 'lobby') && (
      <div className="suboj-card suboj-code-card" style={{ textAlign: 'center' }}>
        <div className="muted small">
          {view.venue ? `${view.venue} · ` : ''}Kód večera
          {view.test ? ' · TEST' : ''}
          {isHost ? ' · 🎤 moderátor' : isTv ? ' · 📺 TV' : session.teamName ? ` · tím ${session.teamName}` : ''}
        </div>
        <div className="suboj-code">{view.code}</div>
        {(isHost || isTv || view.phase === 'lobby') && (
          <>
            <div className="suboj-qr">
              <QRCodeSVG value={joinUrl} size={isTv ? 240 : 170} level="M" />
            </div>
            <p className="muted small">
              Naskenujte QR a pripojte tím priamo do kvízu — alebo otvorte blizko.win,
              dlaždica Súboj mozgov na domovskej obrazovke a zadajte kód.
            </p>
          </>
        )}
      </div>
      )}

      {view.phase === 'lobby' && (
        <>
          <Standings view={view} title="👥 Pripojené tímy" />
          {view.breakVote.open && isTeam && (
            <div className="suboj-card">
              <h2>🗳️ Hlasovanie stolov: ako často prestávky?</h2>
              <div className="suboj-pills">
                {BREAK_CHOICES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`suboj-pill ${view.breakVote.myVote === c.id ? 'active' : ''}`}
                    onClick={() => void act(() => subojApi.voteBreak(view.code, session.token, c.id), 'Hlas započítaný.')}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <p className="muted small">
                {BREAK_CHOICES.map((c) => `${c.label}: ${view.breakVote.counts[c.id] ?? 0}`).join(' · ')}
                {' '}· hlasovalo {view.breakVote.votedCount}/{view.teams.length} {timWord(view.teams.length)}.
                Moderátor môže výsledok zmeniť.
              </p>
            </div>
          )}
          {view.breakVote.result && !view.breakVote.open && (
            <p style={{ textAlign: 'center' }} className="muted">
              Prestávky: <strong>{breakModeLabel(view.breakVote.result)}</strong>
            </p>
          )}
          {isTeam && (
            <>
              <p style={{ textAlign: 'center', fontSize: 19 }}>
                ⏳ Čakáte na štart kvízu. Zatiaľ si zahrajte hry z ?BLIZKO! pri stole.
              </p>
              <BreakGames onPlayGame={onPlayGame} />
              <CmaranicaPanel view={view} session={session} act={act} acting={acting} />
            </>
          )}
          {isTv && (
            <p style={{ textAlign: 'center', fontSize: 26 }}>
              Pripojte svoje tímy kódom <strong>{view.code}</strong> — začíname čoskoro! 🍺
            </p>
          )}
          {isTv && league && league.rows.length > 0 && <LeagueTable league={league} />}
        </>
      )}

      {(view.phase === 'practice' || view.phase === 'question' || view.phase === 'reveal') && (
        <QuestionCard view={view} session={session} now={now} act={act} acting={acting} />
      )}

      {view.phase === 'standings' && (
        <>
          <Standings view={view} title="📊 Poradie po kole" />
          <p style={{ textAlign: 'center' }} className="muted">
            {view.breakAfterRound != null
              ? 'Nasleduje prestávka — moderátor ju spustí.'
              : 'Čaká sa na moderátora, ďalšie kolo začína čoskoro.'}
          </p>
          {isTeam && <BreakGames onPlayGame={onPlayGame} />}
          {(isTeam || isTv) && <CmaranicaPanel view={view} session={session} act={act} acting={acting} />}
        </>
      )}

      {view.phase === 'break' && (
        <>
          <div className="suboj-card" style={{ textAlign: 'center' }}>
            <h2>🍺 Prestávka</h2>
            {breakRemain != null && (
              <>
                <div className="suboj-timer-num">
                  {Math.floor(breakRemain / 60)}:{String(breakRemain % 60).padStart(2, '0')}
                </div>
                {breakRemain <= 30 && breakRemain > 10 && (
                  <p style={{ color: '#ffb3c1', fontWeight: 900 }}>⚠️ Prestávka končí o {breakRemain} s — vráťte sa k telefónom!</p>
                )}
                {breakRemain <= 10 && (
                  <p style={{ color: '#ffe600', fontWeight: 900 }}>🧠 Kvíz pokračuje o {breakRemain} s!</p>
                )}
              </>
            )}
            <p className="muted">Objednajte si, zahrajte hry z ?BLIZKO! alebo hádajte Čmáranicu na TV.</p>
          </div>
          <Standings view={view} />
          {(isTeam || isTv) && <CmaranicaPanel view={view} session={session} act={act} acting={acting} />}
          {isTeam && <BreakGames onPlayGame={onPlayGame} />}
        </>
      )}

      {view.phase === 'tiebreak' && view.tiebreak && (
        <div className="suboj-card" style={{ textAlign: 'center' }}>
          <h2>🤝 Remíza o víťaza — tipovačka</h2>
          <p className="suboj-question">{view.tiebreak.question}</p>
          {isTeam && view.myTeamId && view.tiebreak.tiedIds.includes(view.myTeamId) && view.tiebreak.myGuess == null && (
            <>
              <input
                type="number"
                value={tieGuess}
                onChange={(e) => setTieGuess(e.target.value)}
                placeholder="Tip v metroch"
                style={{ textAlign: 'center', fontSize: 26 }}
              />
              <button
                type="button"
                className="suboj-btn big"
                disabled={acting || !tieGuess}
                onClick={() => void act(() => subojApi.tieGuess(view.code, session.token, Number(tieGuess)), 'Tip odoslaný.')}
              >
                Odoslať tip
              </button>
            </>
          )}
          {isTeam && view.tiebreak.myGuess != null && <p>✅ Váš tip: {view.tiebreak.myGuess} m</p>}
          {isTeam && view.myTeamId && !view.tiebreak.tiedIds.includes(view.myTeamId) && (
            <p className="muted">Tipujú len remizujúce tímy. Držte palce!</p>
          )}
          <Standings view={view} />
        </div>
      )}

      {view.phase === 'finished' && (
        <Finale view={view} session={session} showToast={showToast} />
      )}
      {view.phase === 'finished' && (isTv || isHost) && league && league.rows.length > 0 && (
        <LeagueTable league={league} />
      )}

      {isTeam && view.phase === 'finished' && (
        <details className="suboj-card">
          <summary>💡 Poslať otázku od tímu na ďalší večer</summary>
          <p className="muted small">Kvíz sa skončil — navrhnite otázku na ďalší večer. Moderátor ju schváli a môže sa objaviť v ďalšom kvíze.</p>
          <input
            type="text"
            value={teamQ.text}
            onChange={(e) => setTeamQ({ ...teamQ, text: e.target.value })}
            placeholder="Text otázky"
          />
          {teamQ.options.map((opt, i) => (
            <div key={i} className="suboj-row" style={{ alignItems: 'center' }}>
              <button
                type="button"
                className={`suboj-pill ${teamQ.correct === i ? 'active' : ''}`}
                onClick={() => setTeamQ({ ...teamQ, correct: i })}
                aria-label={`Možnosť ${LETTERS[i]} je správna`}
              >
                {LETTERS[i]}{teamQ.correct === i ? ' ✓' : ''}
              </button>
              <input
                type="text"
                value={opt}
                onChange={(e) => {
                  const options = [...teamQ.options]
                  options[i] = e.target.value
                  setTeamQ({ ...teamQ, options })
                }}
                placeholder={`Možnosť ${LETTERS[i]}`}
              />
            </div>
          ))}
          <button
            type="button"
            className="suboj-btn"
            disabled={acting}
            onClick={() =>
              void act(
                () => subojApi.submitTeamQuestion(view.code, session.token, teamQ.text, teamQ.options, teamQ.correct),
                'Otázka odoslaná moderátorovi.',
              )
            }
          >
            Odoslať otázku
          </button>
        </details>
      )}

      {isHost && (
        <HostPanel
          session={session}
          view={view}
          acting={acting}
          act={act}
          refresh={refresh}
          showToast={showToast}
          onPlayLocalIntroVideo={onPlayLocalIntroVideo}
        />
      )}

      {session.role !== 'tv' && (
        <div className="suboj-row suboj-noprint" style={{ marginTop: 18 }}>
          <button type="button" className="suboj-btn ghost" onClick={onLeave}>
            Odpojiť tento telefón
          </button>
        </div>
      )}
      <p className="muted small" style={{ textAlign: 'center' }}>
        {isTestMode() ? 'Testovací režim — štatistiky sa nepočítajú. ' : ''}
        Štartovné zatiaľ zadarmo.
      </p>
    </>
  )
}

function Finale({
  view,
  session,
  showToast,
}: {
  view: SubojView
  session: SubojSession
  showToast: (m: string) => void
}) {
  const winners = view.teams.filter((t) => view.winnerIds.includes(t.id))
  const top3 = view.teams.slice(0, 3)
  const heights = [150, 105, 75]
  const order = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3
  const confetti = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        delay: `${(i % 20) * 0.18}s`,
        duration: `${2.6 + (i % 10) * 0.35}s`,
        color: ['#ffe600', '#ff4fa3', '#19d3da', '#37e08b', '#ff8c1a'][i % 5],
      })),
    [],
  )
  const photoRef = useRef<HTMLInputElement | null>(null)
  const [makingImage, setMakingImage] = useState(false)

  // Výsledok večera na zdieľanie (dávka 1): obrázok s pódiom a celým
  // poradím, tlačidlá zdieľať/stiahnuť po finále. Kreslí sa na canvas
  // vrátane avatarov tímov na pódiu.
  const makeResultImage = async (): Promise<Blob | null> => {
    const W = 1080
    const H = 1600
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const grad = ctx.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, '#0a1030')
    grad.addColorStop(0.55, '#141448')
    grad.addColorStop(1, '#12082e')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)
    // Hviezdy ako na TV obrazovke.
    const starColors = ['#ffffff', '#ffe27a', '#9be7ff', '#ffb3d9']
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = starColors[i % starColors.length]
      ctx.globalAlpha = 0.35 + ((i * 37) % 60) / 100
      ctx.fillRect((i * 197) % W, (i * 311) % H, i % 5 === 0 ? 4 : 2, i % 5 === 0 ? 4 : 2)
    }
    ctx.globalAlpha = 1
    ctx.strokeStyle = '#ff8c1a'
    ctx.lineWidth = 16
    ctx.strokeRect(8, 8, W - 16, H - 16)
    ctx.strokeStyle = '#19d3da'
    ctx.lineWidth = 5
    ctx.strokeRect(28, 28, W - 56, H - 56)
    ctx.textAlign = 'center'
    const fitFont = (text: string, weight: number, size: number, family: string, maxWidth: number) => {
      let px = size
      ctx.font = `${weight} ${px}px ${family}`
      while (ctx.measureText(text).width > maxWidth && px > 18) {
        px -= 2
        ctx.font = `${weight} ${px}px ${family}`
      }
      return px
    }
    ctx.font = '64px sans-serif'
    ctx.fillText('🧠', W / 2, 108)
    ctx.fillStyle = '#ffe600'
    ctx.shadowColor = '#ff6a00'
    ctx.shadowOffsetX = 5
    ctx.shadowOffsetY = 5
    fitFont('SÚBOJ MOZGOV', 900, 84, '"Courier New", monospace', W - 140)
    ctx.fillText('SÚBOJ MOZGOV', W / 2, 196)
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 0
    const dateText = new Date().toLocaleDateString('sk-SK', {
      day: 'numeric', month: 'long', year: 'numeric',
    })
    ctx.fillStyle = '#9be7ff'
    fitFont(`${view.venue ? `${view.venue} · ` : ''}${dateText}`, 700, 38, 'sans-serif', W - 140)
    ctx.fillText(`${view.venue ? `${view.venue} · ` : ''}${dateText}`, W / 2, 252)
    const winnerText =
      winners.length > 0
        ? `🏆 Víťaz: ${winners.map((t) => t.name).join(' + ')}`
        : '🏆 Výsledok večera'
    ctx.fillStyle = '#ffffff'
    fitFont(winnerText, 900, 52, 'sans-serif', W - 120)
    ctx.fillText(winnerText, W / 2, 326)

    // Pódium: 2. – 1. – 3. miesto s avatarom, medailou a bodmi.
    const podiumBase = 862
    const slots = [
      { team: top3[1], place: 2, x: 210, blockH: 172, color: '#cfd8dc' },
      { team: top3[0], place: 1, x: W / 2, blockH: 242, color: '#ffd23f' },
      { team: top3[2], place: 3, x: W - 210, blockH: 122, color: '#ffab91' },
    ]
    for (const slot of slots) {
      if (!slot.team) continue
      const t = slot.team
      const blockTop = podiumBase - slot.blockH
      // Avatar nad stupienkom.
      const avatarSize = slot.place === 1 ? 158 : 128
      const avatarY = blockTop - avatarSize - 118
      const def = TEAM_AVATARS.find((a) => a.id === t.avatar)
      let drawn = false
      if (def) {
        try {
          const url = await loadAvatarUrl(def.file)
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const im = new Image()
            im.onload = () => resolve(im)
            im.onerror = reject
            im.src = url
          })
          ctx.drawImage(img, slot.x - avatarSize / 2, avatarY, avatarSize, avatarSize)
          drawn = true
        } catch {
          drawn = false
        }
      }
      if (!drawn) {
        ctx.font = `${avatarSize * 0.8}px sans-serif`
        ctx.fillText(t.avatar && !t.avatar.startsWith('tim:') ? t.avatar : '🧠', slot.x, avatarY + avatarSize * 0.82)
      }
      ctx.font = '54px sans-serif'
      ctx.fillText(['🥇', '🥈', '🥉'][slot.place - 1], slot.x, blockTop - 64)
      ctx.fillStyle = '#ffffff'
      fitFont(t.name, 900, 40, 'sans-serif', 300)
      ctx.fillText(t.name, slot.x, blockTop - 18)
      ctx.fillStyle = slot.color
      ctx.fillRect(slot.x - 150, blockTop, 300, slot.blockH)
      ctx.strokeStyle = '#000000'
      ctx.lineWidth = 5
      ctx.strokeRect(slot.x - 150, blockTop, 300, slot.blockH)
      ctx.fillStyle = '#141414'
      const placeFont = Math.min(80, Math.round(slot.blockH * 0.42))
      ctx.font = `900 ${placeFont}px "Courier New", monospace`
      ctx.fillText(String(slot.place), slot.x, blockTop + placeFont + 16)
      ctx.font = '900 38px sans-serif'
      ctx.fillText(`${fmtPts(t.score)} b`, slot.x, blockTop + slot.blockH - 22)
    }

    // Celé poradie pod pódiom.
    ctx.fillStyle = '#ffe600'
    ctx.font = '900 42px "Courier New", monospace'
    ctx.fillText('KONEČNÉ PORADIE', W / 2, 932)
    const rows = view.teams.slice(0, 15)
    const rowH = rows.length > 10 ? 37 : 46
    rows.forEach((t, i) => {
      const y = 982 + i * rowH
      const isWinner = view.winnerIds.includes(t.id)
      if (isWinner) {
        ctx.fillStyle = 'rgba(255,210,63,0.16)'
        ctx.fillRect(90, y - 31, W - 180, rowH)
      }
      ctx.fillStyle = t.color || '#ffd23f'
      ctx.beginPath()
      ctx.arc(140, y - 12, 13, 0, Math.PI * 2)
      ctx.fill()
      ctx.textAlign = 'left'
      ctx.fillStyle = '#ffffff'
      fitFont(`${i + 1}. ${t.name}`, isWinner ? 900 : 700, 36, 'sans-serif', W - 430)
      ctx.fillText(`${i + 1}. ${t.name}`, 175, y)
      ctx.textAlign = 'right'
      ctx.fillStyle = '#ffe600'
      ctx.font = '900 38px "Courier New", monospace'
      ctx.fillText(`${fmtPts(t.score)} b`, W - 120, y)
      ctx.textAlign = 'center'
    })
    ctx.fillStyle = '#9be7ff'
    ctx.font = '700 36px sans-serif'
    ctx.fillText('blizko.win · ?BLIZKO!', W / 2, H - 56)
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  }

  const downloadResultImage = async () => {
    setMakingImage(true)
    try {
      const blob = await makeResultImage()
      if (!blob) throw new Error('canvas')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `suboj-mozgov-vysledok-${view.code}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      showToast('Obrázok s výsledkom je stiahnutý.')
    } catch {
      showToast('Obrázok sa nepodarilo vytvoriť.')
    } finally {
      setMakingImage(false)
    }
  }

  const shareResultImage = async () => {
    setMakingImage(true)
    try {
      const blob = await makeResultImage()
      if (!blob) throw new Error('canvas')
      const file = new File([blob], `suboj-mozgov-vysledok-${view.code}.png`, { type: 'image/png' })
      const text = `🧠 Súboj mozgov${view.venue ? ` (${view.venue})` : ''}: vyhral tím ${winners.map((t) => t.name).join(' + ')} s ${fmtPts(winners[0]?.score ?? 0)} ${skPlural(winners[0]?.score ?? 0, 'bodom', 'bodmi', 'bodmi')}! 🏆 blizko.win`
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Súboj mozgov — výsledok večera', text })
      } else if (navigator.share) {
        await navigator.share({ title: 'Súboj mozgov — výsledok večera', text })
        showToast('Obrázok si stiahni tlačidlom nižšie.')
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 4000)
        showToast('Zdieľanie tu nie je dostupné — obrázok je stiahnutý.')
      }
    } catch (e) {
      if ((e as { name?: string })?.name !== 'AbortError') {
        showToast('Zdieľanie sa nepodarilo — skús stiahnuť obrázok.')
      }
    } finally {
      setMakingImage(false)
    }
  }

  const makeWinnerPhoto = (file: File) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 1080
      canvas.height = 1350
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#0a1030'
      ctx.fillRect(0, 0, 1080, 1350)
      const scale = Math.max(1080 / img.width, 1050 / img.height)
      const w = img.width * scale
      const h = img.height * scale
      ctx.drawImage(img, (1080 - w) / 2, (1050 - h) / 2, w, h)
      ctx.strokeStyle = '#ff8c1a'
      ctx.lineWidth = 18
      ctx.strokeRect(9, 9, 1062, 1332)
      ctx.strokeStyle = '#19d3da'
      ctx.lineWidth = 6
      ctx.strokeRect(30, 30, 1020, 1290)
      ctx.fillStyle = '#ffe600'
      ctx.font = '900 64px "Courier New", monospace'
      ctx.textAlign = 'center'
      ctx.fillText('SÚBOJ MOZGOV', 540, 1150)
      ctx.fillStyle = '#ffffff'
      ctx.font = '900 54px sans-serif'
      ctx.fillText(winners.map((t) => t.name).join(' + ') || 'Víťazi', 540, 1225)
      ctx.fillStyle = '#9be7ff'
      ctx.font = '700 36px sans-serif'
      ctx.fillText(`${fmtPts(winners[0]?.score ?? 0)} ${bodWord(winners[0]?.score ?? 0)} · blizko.win`, 540, 1285)
      const a = document.createElement('a')
      a.href = canvas.toDataURL('image/png')
      a.download = 'suboj-mozgov-vitazi.png'
      a.click()
      showToast('Fotka víťazov s rámom je stiahnutá.')
    }
    img.src = URL.createObjectURL(file)
  }

  return (
    <>
      <div className="suboj-confetti" aria-hidden="true">
        {confetti.map((c, i) => (
          <i key={i} style={{ left: c.left, background: c.color, animationDelay: c.delay, animationDuration: c.duration }} />
        ))}
      </div>
      <div className="suboj-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 64 }}>🏆</div>
        <h2 style={{ fontSize: 34 }}>
          {winners.length > 0 ? `Víťaz: ${winners.map((t) => t.name).join(' + ')}` : 'Večer skončil'}
        </h2>
        {view.tiebreak?.answer != null && view.tiebreak.tiedIds.length > 1 && (
          <p className="muted">Tipovačka: Kriváň meria {view.tiebreak.answer} m.</p>
        )}
        <div className="suboj-podium">
          {order.map((t) => {
            const place = view.teams.indexOf(t)
            return (
              <div key={t.id} className="step">
                <div style={{ fontSize: 30 }}>{['🥇', '🥈', '🥉'][place] ?? ''}</div>
                <div><TeamAvatar avatar={t.avatar} size={72} /></div>
                <strong>{t.name}</strong>
                <div className="muted small">{fmtPts(t.score)} b</div>
                <div
                  className="block"
                  style={{
                    height: heights[place] ?? 60,
                    background: ['#ffd23f', '#cfd8dc', '#ffab91'][place] ?? '#90caf9',
                  }}
                >
                  {place + 1}
                </div>
              </div>
            )
          })}
        </div>
        <div className="suboj-row">
          <button
            type="button"
            className="suboj-btn green"
            disabled={makingImage}
            onClick={() => void shareResultImage()}
          >
            📤 Zdieľať výsledok (obrázok s pódiom)
          </button>
          <button
            type="button"
            className="suboj-btn"
            disabled={makingImage}
            onClick={() => void downloadResultImage()}
          >
            ⬇️ Stiahnuť obrázok
          </button>
        </div>
        <div className="suboj-row" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="suboj-btn ghost"
            onClick={() => {
              const text = `🧠 Súboj mozgov${view.venue ? ` (${view.venue})` : ''}: vyhral tím ${winners.map((t) => t.name).join(' + ')} s ${fmtPts(winners[0]?.score ?? 0)} ${skPlural(winners[0]?.score ?? 0, 'bodom', 'bodmi', 'bodmi')}! 🏆 blizko.win`
              void navigator.clipboard?.writeText(text).then(
                () => showToast('Text výsledku skopírovaný.'),
                () => showToast(text),
              )
            }}
          >
            📋 Kopírovať výsledok
          </button>
          <button type="button" className="suboj-btn ghost" onClick={() => photoRef.current?.click()}>
            📸 Fotka víťazov s rámom
          </button>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) makeWinnerPhoto(f)
            }}
          />
        </div>
        {session.role === 'team' && view.myTeamId && (
          <p className="muted">
            Váš výsledok: {fmtPts(view.teams.find((t) => t.id === view.myTeamId)?.score ?? 0)} b ·{' '}
            {view.teams.findIndex((t) => t.id === view.myTeamId) + 1}. miesto
          </p>
        )}
      </div>
      <Standings view={view} title="🏁 Konečné poradie" />
    </>
  )
}

// ---------------------------------------------------------------------------
// Moderátorský panel — veľké tlačidlá, živé odpovede, kontrola setu,
// scenár, plagát, zálohy a núdzové tlačidlá.
// ---------------------------------------------------------------------------

function HostPanel({
  session,
  view,
  acting,
  act,
  refresh,
  showToast,
  onPlayLocalIntroVideo,
}: {
  session: SubojSession
  view: SubojView
  acting: boolean
  act: (fn: () => Promise<void>, ok?: string) => Promise<void>
  refresh: () => Promise<void>
  showToast: (m: string) => void
  onPlayLocalIntroVideo: () => void
}) {
  const code = view.code
  const token = session.token
  const q = view.question
  const [venueQ, setVenueQ] = useState({ question: '', options: ['', '', '', ''], correct: 0, fact: '' })
  const [poster, setPoster] = useState({ date: '', time: '19:00', place: view.venue })
  const [checklist, setChecklist] = useState<Record<string, boolean>>({})
  const [introPoster, setIntroPoster] = useState<string | null>(null)
  // Nová hra v tom istom večeri (Daniel 18. 12. 2026): výber balíka/témy
  // bez odpájania tímov a TV. Predvolene ďalší balíček po aktuálnom.
  const [newGameOpen, setNewGameOpen] = useState(false)
  // Archív moderátora (dávka 2) cez host token — história, vlastné
  // otázky (s použitím v tomto večeri) a liga/sezóna.
  const [archive, setArchive] = useState<SubojArchive | null>(null)
  const [archiveError, setArchiveError] = useState<string | null>(null)
  const [archiveBusy, setArchiveBusy] = useState(false)
  const loadArchive = useCallback(async () => {
    try {
      setArchive(await subojApi.archiveByHost(code, token))
      setArchiveError(null)
    } catch {
      setArchive(null)
      setArchiveError('Archív sa nepodarilo načítať — server ho možno ešte nemá nasadený.')
    }
  }, [code, token])
  useEffect(() => {
    void loadArchive()
  }, [loadArchive, view.phase])
  const archiveAct = async (fn: () => Promise<SubojArchive>, okMsg: string): Promise<boolean> => {
    setArchiveBusy(true)
    try {
      setArchive(await fn())
      showToast(okMsg)
      return true
    } catch (e) {
      showToast(errMsg(e))
      return false
    } finally {
      setArchiveBusy(false)
    }
  }
  const [newTheme, setNewTheme] = useState(() => {
    const m = view.theme.match(/^(balik(?:SK|V|O|M|F)?)(\d+)$/)
    if (m) {
      const next = `${m[1]}${Number(m[2]) + 1}`
      if (SUBOJ_THEMES.some((t) => t.id === next)) return next
    }
    return 'mix'
  })
  useEffect(() => {
    if (view.phase !== 'lobby') return
    let alive = true
    loadIntroPosterUrl().then((u) => { if (alive) setIntroPoster(u) }).catch(() => {})
    return () => { alive = false }
  }, [view.phase])

  const nextLabel =
    view.phase === 'practice'
      ? 'Ďalšia cvičná otázka →'
      : view.phase === 'question'
        ? 'Odhaľ odpoveď'
        : view.phase === 'reveal'
          ? 'Ďalej →'
          : view.phase === 'standings'
            ? view.breakAfterRound != null
              ? '🍺 Spustiť prestávku'
              : 'Ďalšie kolo →'
            : view.phase === 'break'
              ? 'Ukončiť prestávku skôr'
              : null

  const posterText = `🧠 SÚBOJ MOZGOV — krčmový kvíz${poster.place ? ` v ${poster.place}` : ''}!
📅 ${poster.date || 'dátum'} o ${poster.time}
👥 Tímy 2–6 ľudí, jeden telefón na tím. Štartovné zatiaľ zadarmo.
🎮 Počas prestávok hry z ?BLIZKO! a Čmáranica na TV.
Pripojte sa na blizko.win → dlaždica Súboj mozgov na domovskej obrazovke.`

  const exportResults = () => {
    const data = {
      code: view.code,
      venue: view.venue,
      exportedAt: new Date().toISOString(),
      teams: view.teams,
      winnerIds: view.winnerIds,
      log: view.host?.log ?? [],
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `suboj-mozgov-${view.code}-vysledky.json`
    a.click()
    showToast('Záloha výsledkov stiahnutá.')
  }

  return (
    <div className="suboj-card suboj-noprint">
      <h2>🎤 Moderátor</h2>
      {(view.host?.alerts ?? []).length > 0 && (
        <p className="suboj-reveal-summary" style={{ borderColor: '#ffd23f' }}>
          🤖 {(view.host?.alerts ?? [])[(view.host?.alerts ?? []).length - 1]}
        </p>
      )}
      {view.host?.lastAudit && !view.host.lastAudit.practice && view.phase === 'reveal' && (
        <p className="muted small">
          {view.host.lastAudit.ok
            ? '✅ Automatická kontrola bodov po tejto otázke: všetko sedí, nemusíš nič sledovať ani pridávať.'
            : '🤖 Automatická kontrola body sama opravila, nemusíš nič robiť.'}
        </p>
      )}

      {view.phase === 'lobby' && (
        <div className="suboj-intro-video-card">
          {introPoster ? (
            <img src={introPoster} alt="" aria-hidden="true" loading="lazy" />
          ) : (
            <div className="suboj-intro-video-thumb" aria-hidden="true">🎬</div>
          )}
          <div>
            <strong>🎬 Inštruktážne video</strong>
            <p className="muted small">
              {view.introVideoEndsAt
                ? 'Video práve beží na TV obrazovke.'
                : view.tvConnected
                  ? 'TV je pripojená — video sa prehrá na nej na celú obrazovku so zvukom.'
                  : 'TV nie je pripojená — video sa prehrá na tomto zariadení.'}
            </p>
            {view.introVideoEndsAt ? (
              <button
                type="button"
                className="suboj-btn"
                disabled={acting}
                onClick={() => void act(() => subojApi.stopIntroVideo(code, token), 'Video zastavené, TV je späť v lobby.')}
              >
                ⏹️ Zastaviť video na TV
              </button>
            ) : (
              <button
                type="button"
                className="suboj-btn green"
                disabled={acting}
                onClick={() =>
                  void act(async () => {
                    const r = await subojApi.startIntroVideo(code, token)
                    if (r.tvConnected) {
                      showToast('Inštruktážne video beží na TV.')
                    } else {
                      showToast('TV nie je pripojená — video prehrávam na tomto zariadení.')
                      onPlayLocalIntroVideo()
                    }
                  })
                }
              >
                ▶️ Spustiť inštruktážne video (60 s)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hlavné ovládanie — veľké tlačidlá */}
      <div className="suboj-row">
        {view.phase === 'lobby' && (
          <>
            <button
              type="button"
              className="suboj-btn green"
              disabled={acting}
              onClick={() => void act(() => subojApi.startPractice(code, token))}
            >
              🧪 Cvičné otázky (z každého typu)
            </button>
            <button
              type="button"
              className="suboj-btn"
              disabled={acting || view.teams.length === 0 || !!view.paused}
              onClick={() => void act(() => subojApi.startEvening(code, token), 'Večer spustený!')}
            >
              ▶️ Štart večera
            </button>
          </>
        )}
        {(view.phase === 'question' || view.phase === 'practice') && q && !q.startedAt && !q.revealed && (
          <button
            type="button"
            className="suboj-btn green"
            disabled={acting || !!view.paused}
            onClick={() => void act(() => subojApi.startTimer(code, token))}
          >
            ⏱️ Prečítané — spustiť {q.seconds} s časomieru
          </button>
        )}
        {(view.phase === 'lobby' || view.phase === 'standings' || view.phase === 'break') && (
          <button
            type="button"
            className="suboj-btn green"
            disabled={acting || !!view.paused}
            onClick={() => void act(() => subojApi.startCountdown(code, token), 'Odpočet 60 sekúnd beží!')}
          >
            ⏳ Začiatočný odpočet 60 sekúnd
          </button>
        )}
        {nextLabel && (
          <button
            type="button"
            className="suboj-btn"
            disabled={acting || !!view.paused}
            onClick={() => void act(() => subojApi.next(code, token))}
          >
            {nextLabel}
          </button>
        )}
        {(view.phase === 'question' || view.phase === 'practice') && q && !q.revealed && (
          <button
            type="button"
            className="suboj-btn ghost"
            disabled={acting}
            onClick={() => {
              if (
                window.confirm(
                  'Preskočiť túto otázku? Nikto za ňu nedostane body a pôjde sa rovno na ďalšiu.',
                )
              ) {
                void act(() => subojApi.skipQuestion(code, token), 'Otázka preskočená — bez bodov.')
              }
            }}
          >
            ⏭️ Preskočiť otázku (bez bodov)
          </button>
        )}
        {view.phase !== 'finished' &&
          (view.paused ? (
            <button
              type="button"
              className="suboj-btn green"
              disabled={acting}
              onClick={() => void act(() => subojApi.resumeEvening(code, token), 'Večer pokračuje!')}
            >
              ▶️ Pokračovať vo večeri
            </button>
          ) : (
            <button
              type="button"
              className="suboj-btn ghost"
              disabled={acting}
              onClick={() =>
                void act(
                  () => subojApi.pauseEvening(code, token),
                  'Večer pozastavený — časomiera stojí, tímy aj TV ostávajú pripojené.',
                )
              }
            >
              ⏸️ Pozastaviť večer
            </button>
          ))}
        {view.phase === 'tiebreak' && (
          <button
            type="button"
            className="suboj-btn"
            disabled={acting || !!view.paused}
            onClick={() => void act(() => subojApi.tieReveal(code, token))}
          >
            Vyhodnotiť tipovačku
          </button>
        )}
      </div>

      {q && (view.phase === 'question' || view.phase === 'practice' || view.phase === 'reveal') && (
        <div style={{ marginTop: 12 }}>
          <strong>Živé odpovede ({q.answeredCount}/{q.teamCount}):</strong>
          {q.answers.length === 0 && <span className="muted"> zatiaľ nikto</span>}
          <div className="suboj-teams" style={{ marginTop: 6 }}>
            {q.answers.map((a) => (
              <div key={a.teamId} className="suboj-team">
                <TeamAvatar avatar={view.teams.find((t) => t.id === a.teamId)?.avatar ?? '🧠'} size={36} />
                <span className="suboj-dot" style={{ background: a.color }} />
                <span>{a.teamName}</span>
                <span className="muted small">
                  {Array.isArray(a.choice)
                    ? 'poradie odoslané'
                    : `${LETTERS[a.choice as number]} — ${q.options[a.choice as number] ?? ''}`}
                  {' '}· {(a.ms / 1000).toFixed(1)} s
                </span>
                {a.points != null && <span className="score">+{fmtPts(a.points)}</span>}
              </div>
            ))}
          </div>
          <p className="muted small">
            Správna odpoveď:{' '}
            <strong style={{ color: '#37e08b' }}>
              {q.type === 'zoradovacka'
                ? (q.correctItems ?? []).join(' → ')
                : q.correct != null
                  ? `${LETTERS[q.correct]} — ${q.options[q.correct]}`
                  : '—'}
            </strong>
          </p>
        </div>
      )}

      {/* Nová hra bez odpájania večera (Daniel 18. 12. 2026) */}
      <div style={{ marginTop: 14 }}>
        {!newGameOpen ? (
          <button
            type="button"
            className="suboj-btn green"
            disabled={acting}
            onClick={() => setNewGameOpen(true)}
          >
            🆕 Nová hra (nový balíček / téma)
          </button>
        ) : (
          <div className="suboj-card" style={{ margin: 0 }}>
            <h3 style={{ marginTop: 0 }}>🆕 Nová hra</h3>
            <p className="muted small">
              Vyber nový balíček alebo tému. Tímy aj TV ostanú pripojené, kód večera sa
              nemení, body sa vynulujú a začne sa znova z lobby.
              {view.phase !== 'lobby' && view.phase !== 'finished'
                ? ' Pozor: bežiaca hra sa tým ukončí.'
                : ''}
            </p>
            <ThemePicker theme={newTheme} setTheme={setNewTheme} />
            <div className="suboj-row" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="suboj-btn green"
                disabled={acting}
                onClick={() => {
                  const label =
                    SUBOJ_THEMES.find((t) => t.id === newTheme)?.label.replace('📦 ', '') ?? newTheme
                  const warn =
                    view.phase === 'question' || view.phase === 'practice' || view.phase === 'reveal'
                      ? 'Práve beží otázka — nová hra ju ukončí. '
                      : view.phase !== 'lobby' && view.phase !== 'finished'
                        ? 'Bežiaca hra sa ukončí. '
                        : ''
                  if (
                    window.confirm(
                      `${warn}Spustiť novú hru (${label})? Body všetkých tímov sa vynulujú, tímy aj TV ostanú pripojené a pokračuje sa z lobby.`,
                    )
                  ) {
                    void (async () => {
                      try {
                        await subojApi.newGame(code, token, newTheme)
                        setNewGameOpen(false)
                        showToast('Nová hra pripravená v lobby — tímy aj TV ostali pripojené.')
                        await refresh()
                      } catch (e) {
                        showToast(errMsg(e))
                      }
                    })()
                  }
                }}
              >
                ▶️ Spustiť novú hru
              </button>
              <button
                type="button"
                className="suboj-btn ghost"
                disabled={acting}
                onClick={() => setNewGameOpen(false)}
              >
                Zrušiť
              </button>
            </div>
          </div>
        )}
      </div>

      <ModeratorArchive
        archive={archive}
        archiveError={archiveError}
        busy={archiveBusy || acting}
        canUse={view.phase === 'lobby'}
        onSave={(q) =>
          archiveAct(
            () => subojApi.saveCustomByHost(code, token, q),
            q.id ? 'Vlastná otázka upravená.' : 'Vlastná otázka uložená do knižnice.',
          )
        }
        onDelete={async (id) => {
          await archiveAct(() => subojApi.deleteCustomByHost(code, token, id), 'Vlastná otázka zmazaná.')
        }}
        onUse={async (id) => {
          setArchiveBusy(true)
          try {
            const placed = await subojApi.useCustomQuestion(code, token, id)
            showToast(
              `Vlastná otázka zaradená ako otázka ${placed.index + 1} (${placed.round}. kolo).`,
            )
            await loadArchive()
            await refresh()
          } catch (e) {
            showToast(errMsg(e))
          } finally {
            setArchiveBusy(false)
          }
        }}
        onNewSeason={async () => {
          await archiveAct(() => subojApi.newSeasonByHost(code, token), 'Nová sezóna ligy začala — body od nuly.')
        }}
      />

      {(view.phase === 'break' || view.phase === 'lobby' || view.phase === 'standings') && (
        <CmaranicaPanel view={view} session={session} act={act} acting={acting} />
      )}

      {view.phase === 'lobby' && (
        <>
          <h3 style={{ marginTop: 18 }}>⚙️ Nastavenia večera</h3>
          <div className="suboj-row">
            <div>
              <label>Kolá</label>
              <div className="suboj-pills">
                {[3, 4, 5, 6, 7].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`suboj-pill ${view.settings.rounds === n ? 'active' : ''}`}
                    onClick={() => void act(() => subojApi.updateSettings(code, token, { rounds: n }))}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label>Otázok v kole</label>
              <div className="suboj-pills">
                {[5, 8, 10, 12, 15].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`suboj-pill ${view.settings.perRound === n ? 'active' : ''}`}
                    onClick={() => void act(() => subojApi.updateSettings(code, token, { perRound: n }))}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label>Prestávka (min)</label>
              <div className="suboj-pills">
                {[3, 5, 7, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`suboj-pill ${view.settings.breakMinutes === n ? 'active' : ''}`}
                    onClick={() => void act(() => subojApi.updateSettings(code, token, { breakMinutes: n }))}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <label>Téma večera</label>
          <div className="suboj-pills">
            {SUBOJ_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`suboj-pill ${view.theme === t.id ? 'active' : ''}`}
                onClick={() => void act(() => subojApi.updateSettings(code, token, { theme: t.id }))}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="muted small">
            {view.theme.startsWith('balik')
              ? `${SUBOJ_THEMES.find((t) => t.id === view.theme)?.label.replace('📦 ', '')} je pevný skontrolovaný set 5 kôl × 10 otázok + 4 cvičné. Otázky sa v ňom nemenia.`
              : 'Predvolene 5 kôl × 10 otázok bez pevných kategórií; typy otázok sa miešajú kdekoľvek. Zmena kôl/témy pregeneruje set.'}{' '}
            Večer trvá do 2 hodín.
          </p>

          <h3>🗳️ Prestávky</h3>
          {!view.breakVote.open ? (
            <div className="suboj-row">
              <button
                type="button"
                className="suboj-btn ghost"
                disabled={acting}
                onClick={() => void act(() => subojApi.openBreakVote(code, token), 'Hlasovanie otvorené na telefónoch tímov.')}
              >
                Otvoriť hlasovanie stolov
              </button>
              {BREAK_CHOICES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`suboj-pill ${view.breakVote.result === c.id ? 'active' : ''}`}
                  onClick={() => void act(() => subojApi.closeBreakVote(code, token, c.id))}
                >
                  {c.label}
                </button>
              ))}
              <button
                type="button"
                className={`suboj-pill ${view.breakVote.result === 'ziadne' ? 'active' : ''}`}
                onClick={() => void act(() => subojApi.closeBreakVote(code, token, 'ziadne'))}
              >
                Bez prestávok
              </button>
            </div>
          ) : (
            <div className="suboj-row">
              <span className="muted">
                Hlasuje sa: {BREAK_CHOICES.map((c) => `${c.label} ${view.breakVote.counts[c.id] ?? 0}`).join(' · ')}
              </span>
              <button
                type="button"
                className="suboj-btn"
                disabled={acting}
                onClick={() => void act(() => subojApi.closeBreakVote(code, token), 'Prestávky rozhodnuté.')}
              >
                Uzavrieť hlasovanie
              </button>
            </div>
          )}

          <details>
            <summary>✅ Kontrola setu otázok ({view.host?.questions.length ?? 0}) — schváľ pred večerom</summary>
            <p className="muted small">
              {view.theme.startsWith('balik')
                ? `${SUBOJ_THEMES.find((t) => t.id === view.theme)?.label.replace('📦 ', '')} je pevný a skontrolovaný; tu si ho moderátor môže celý pozrieť aj so správnymi odpoveďami a zaujímavosťami.`
                : 'Otázky musí pred večerom skontrolovať moderátor. Nevhodnú vymeň, celý set vieš pregenerovať. Témy sa v rámci večera neopakujú.'}
            </p>
            {!view.theme.startsWith('balik') && (
              <button
                type="button"
                className="suboj-btn ghost"
                disabled={acting}
                onClick={() => void act(() => subojApi.regenerateSet(code, token), 'Nový set vygenerovaný.')}
              >
                🎲 Pregenerovať celý set
              </button>
            )}
            <div className="suboj-setlist" style={{ marginTop: 10 }}>
              {(view.host?.questions ?? []).map((hq) => (
                <div key={hq.index} className="suboj-setitem">
                  <strong>
                    {hq.index + 1}. [{hq.round}. kolo · {hq.type} · {hq.category} · {'⭐'.repeat(hq.difficulty)}
                    {hq.source !== 'banka' ? ` · ${hq.source}` : ''}]
                  </strong>{' '}
                  {hq.question}
                  <div className="muted small">
                    {hq.type === 'zoradovacka'
                      ? (hq.items ?? []).map((it, i) => `${it} (${hq.notes?.[i] ?? ''})`).join(' → ')
                      : hq.options.map((o, i) => `${LETTERS[i]} ${o}${i === hq.correct ? ' ✓' : ''}`).join(' · ')}
                  </div>
                  <div className="muted small">💡 {hq.fact}</div>
                  {hq.rating && (
                    <div className="muted small">
                      Hodnotenie tímov: {(hq.rating.sum / hq.rating.count).toFixed(1)} ⭐ ({hq.rating.count}×)
                    </div>
                  )}
                  {!view.theme.startsWith('balik') && (
                    <button
                      type="button"
                      className="suboj-pill"
                      style={{ padding: '5px 12px', marginTop: 4 }}
                      disabled={acting}
                      onClick={() => void act(() => subojApi.replaceQuestion(code, token, hq.index), 'Otázka vymenená.')}
                    >
                      🔄 Vymeniť
                    </button>
                  )}
                </div>
              ))}
            </div>
          </details>

          <details>
            <summary>🍺 Otázka podniku (zopár otázok zamiešaných do kvízu)</summary>
            <input
              type="text"
              value={venueQ.question}
              onChange={(e) => setVenueQ({ ...venueQ, question: e.target.value })}
              placeholder="Text otázky podniku"
            />
            {venueQ.options.map((opt, i) => (
              <div key={i} className="suboj-row" style={{ alignItems: 'center' }}>
                <button
                  type="button"
                  className={`suboj-pill ${venueQ.correct === i ? 'active' : ''}`}
                  onClick={() => setVenueQ({ ...venueQ, correct: i })}
                >
                  {LETTERS[i]}{venueQ.correct === i ? ' ✓' : ''}
                </button>
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const options = [...venueQ.options]
                    options[i] = e.target.value
                    setVenueQ({ ...venueQ, options })
                  }}
                  placeholder={`Možnosť ${LETTERS[i]}`}
                />
              </div>
            ))}
            <input
              type="text"
              value={venueQ.fact}
              onChange={(e) => setVenueQ({ ...venueQ, fact: e.target.value })}
              placeholder="Zaujímavosť po odhalení (nepovinné)"
            />
            <button
              type="button"
              className="suboj-btn"
              disabled={acting}
              onClick={() =>
                void act(
                  () => subojApi.addVenueQuestion(code, token, venueQ),
                  'Otázka podniku zamiešaná do kvízu.',
                )
              }
            >
              Pridať otázku podniku
            </button>
          </details>
        </>
      )}

      {(view.host?.teamQuestions ?? []).some((t) => t.status === 'nova') && (
        <>
          <h3>💡 Otázky od tímov na schválenie</h3>
          {(view.host?.teamQuestions ?? [])
            .filter((t) => t.status === 'nova')
            .map((t) => (
              <div key={t.id} className="suboj-setitem">
                <strong>{t.teamName}:</strong> {t.text}
                <div className="muted small">
                  {t.options.map((o, i) => `${LETTERS[i]} ${o}${i === t.correct ? ' ✓' : ''}`).join(' · ')}
                </div>
                <div className="suboj-row" style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    className="suboj-btn green"
                    disabled={acting}
                    onClick={() => void act(() => subojApi.approveTeamQuestion(code, token, t.id, true), 'Schválené.')}
                  >
                    Schváliť
                  </button>
                  <button
                    type="button"
                    className="suboj-btn danger"
                    disabled={acting}
                    onClick={() => void act(() => subojApi.approveTeamQuestion(code, token, t.id, false), 'Zamietnuté.')}
                  >
                    Zamietnuť
                  </button>
                </div>
              </div>
            ))}
        </>
      )}

      <details>
        <summary>👥 Tímy — núdzová úprava bodov a odstránenie</summary>
        <div className="suboj-teams">
          {view.teams.map((t) => (
            <div key={t.id} className="suboj-team">
              <TeamAvatar avatar={t.avatar} size={40} />
              <span className="suboj-dot" style={{ background: t.color }} />
              <span>{t.name}</span>
              <span className="score">{fmtPts(t.score)} b</span>
              <button type="button" className="suboj-pill" onClick={() => void act(() => subojApi.adjustScore(code, token, t.id, 5))}>+5</button>
              <button type="button" className="suboj-pill" onClick={() => void act(() => subojApi.adjustScore(code, token, t.id, -5))}>−5</button>
              <button
                type="button"
                className="suboj-pill"
                onClick={() => {
                  if (window.confirm(`Odstrániť tím ${t.name}?`)) {
                    void act(() => subojApi.removeTeam(code, token, t.id), 'Tím odstránený.')
                  }
                }}
              >
                🗑️
              </button>
            </div>
          ))}
        </div>
        <p className="muted small">Body počíta a kontroluje appka sama po každej otázke. Ručná úprava je len núdzová na reklamácie — zapíše sa do logu večera.</p>
      </details>

      <details>
        <summary>📋 Kontrolný zoznam a záložný plán</summary>
        {[
          'TV/notebook pripojený cez HDMI, obraz čitateľný z najvzdialenejšieho stola',
          'Zvuk z notebooku/TV ide, hudobná ukážka je počuť',
          'Set otázok skontrolovaný a schválený',
          'QR kód a kód večera viditeľné na TV',
          'Nabíjačka pre moderátorský telefón',
          'Záloha: hotspot v telefóne pripravený, scenár vytlačený (offline plán)',
          'Test zariadenia: jeden tím pripojený a cvičná otázka prešla',
        ].map((item) => (
          <label key={item} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '6px 0', color: '#f4f6ff' }}>
            <input
              type="checkbox"
              checked={!!checklist[item]}
              onChange={(e) => setChecklist({ ...checklist, [item]: e.target.checked })}
              style={{ width: 24, height: 24 }}
            />
            {item}
          </label>
        ))}
        <p className="muted small">
          Bez internetu: scenár (otázky so správnymi odpoveďami) vytlač pred večerom —
          tlačidlo nižšie. Tímy môžu odpovedať na papier a body zapíšeš úpravou bodov.
          Hotspot z moderátorského telefónu je záloha pre TV aj tímy.
        </p>
        <div className="suboj-row">
          <button type="button" className="suboj-btn ghost" onClick={() => window.print()}>
            🖨️ Vytlačiť scenár (offline záloha)
          </button>
          <button type="button" className="suboj-btn ghost" onClick={exportResults}>
            💾 Záloha výsledkov (JSON)
          </button>
        </div>
      </details>

      <details>
        <summary>🪧 Plagát a texty pre podnik</summary>
        <div className="suboj-row">
          <div>
            <label>Dátum</label>
            <input type="text" value={poster.date} onChange={(e) => setPoster({ ...poster, date: e.target.value })} placeholder="piatok 19. decembra" />
          </div>
          <div>
            <label>Čas</label>
            <input type="text" value={poster.time} onChange={(e) => setPoster({ ...poster, time: e.target.value })} />
          </div>
          <div>
            <label>Miesto</label>
            <input type="text" value={poster.place} onChange={(e) => setPoster({ ...poster, place: e.target.value })} />
          </div>
        </div>
        <div
          style={{
            background: 'linear-gradient(180deg,#0a1030,#12082e)',
            border: '4px solid #ff8c1a',
            borderRadius: 16,
            padding: 22,
            textAlign: 'center',
          }}
        >
          <MascotBrain size={110} />
          <div className="suboj-title">Súboj mozgov</div>
          <p style={{ fontSize: 20, margin: '6px 0' }}>
            Krčmový kvíz{poster.place ? ` · ${poster.place}` : ''}
            <br />
            {poster.date || 'dátum'} o {poster.time}
          </p>
          <p className="muted">Tímy 2–6 · jeden telefón na tím · štartovné zadarmo</p>
          <div className="suboj-qr">
            <QRCodeSVG value={`https://blizko.win/?suboj=${code}`} size={150} level="M" />
          </div>
          <p className="muted small">blizko.win → dlaždica Súboj mozgov na domovskej obrazovke</p>
        </div>
        <div className="suboj-row" style={{ marginTop: 10 }}>
          <button
            type="button"
            className="suboj-btn"
            onClick={() =>
              void navigator.clipboard?.writeText(posterText).then(
                () => showToast('Text plagátu skopírovaný.'),
                () => showToast('Kopírovanie zlyhalo.'),
              )
            }
          >
            📋 Kopírovať text na sociálne siete
          </button>
          <button
            type="button"
            className="suboj-btn ghost"
            onClick={() =>
              void navigator.clipboard
                ?.writeText(
                  `Dobrý deň, v ${poster.place || 'podniku'} sme odohrali Súboj mozgov (${view.teams.length} ${timWord(view.teams.length)}). Víťaz: ${view.teams[0]?.name ?? '—'} (${fmtPts(view.teams[0]?.score ?? 0)} b). Ďakujeme za priestor — ďalší termín radi dohodneme. Tím BLIZKO, blizko.win`,
                )
                .then(
                  () => showToast('Správa podniku skopírovaná.'),
                  () => showToast('Kopírovanie zlyhalo.'),
                )
            }
          >
            ✉️ Správa podniku po večeri
          </button>
        </div>
      </details>

      <details>
        <summary>📜 Scenár moderátora a log večera</summary>
        <ol style={{ lineHeight: 1.6, paddingLeft: 22 }}>
          <li>Privítaj tímy, ukáž QR kód a kód {code} na TV.</li>
          <li>Hlasovanie o prestávkach, potom cvičné otázky z každého typu.</li>
          <li>Každú otázku prečítaj nahlas, až potom spusti časomieru — možnosti sa zobrazia tímom aj na TV.</li>
          <li>Po odhalení prečítaj zaujímavosť. Poradie ukáž po každom kole.</li>
          <li>Prestávky: hry z ?BLIZKO! a Čmáranica na TV (bez bodov).</li>
          <li>Finále má dvojnásobné body. Remízu rozhodne tipovačka (výška Kriváňa).</li>
          <li>Vyhlás víťaza, fotka s rámom, poďakuj podniku.</li>
        </ol>
        <div className="suboj-setlist">
          {(view.host?.log ?? []).map((line, i) => (
            <div key={i} className="suboj-setitem">{line}</div>
          ))}
        </div>
        <button type="button" className="suboj-btn ghost" onClick={() => void refresh()}>
          Obnoviť stav
        </button>
      </details>

      <h3 style={{ marginTop: 18 }}>🆘 Núdzové tlačidlá</h3>
      <div className="suboj-row">
        <button
          type="button"
          className="suboj-btn ghost"
          disabled={acting || !!view.paused}
          onClick={() => void act(() => subojApi.reveal(code, token), 'Otázka odhalená.')}
        >
          Odhaľ hneď
        </button>
        <button
          type="button"
          className="suboj-btn ghost"
          disabled={acting}
          onClick={() => {
            if (window.confirm('Ukončiť večer a vyhlásiť poradie?')) {
              void act(() => subojApi.endEvening(code, token), 'Večer ukončený.')
            }
          }}
        >
          Ukončiť večer
        </button>
        <div className="suboj-card">
          <h3>📺 Ovládanie TV obrazovky</h3>
          <p className="suboj-note">
            Prepni, čo telka ukazuje. Celú obrazovku bez adresného riadka vie zapnúť len
            tlačidlo „⛶ Celá obrazovka“ priamo na telke (prehliadač to na diaľku nedovolí) —
            ťukni naň na TV, Esc ju ukončí.
          </p>
          <div className="suboj-row">
            {([
              ['auto', '🧠 Kvíz'],
              ['standings', '🏆 Poradie'],
              ['league', '🥇 Liga'],
              ['break', '☕ Prestávka'],
            ] as const).map(([d, label]) => (
              <button
                key={d}
                type="button"
                className={`suboj-btn small ${(view.tvDisplay ?? 'auto') === d ? 'primary' : 'ghost'}`}
                disabled={acting}
                onClick={() => void act(() => subojApi.setTvDisplay(code, token, d), 'TV prepnutá.')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="suboj-btn ghost"
          disabled={acting}
          onClick={() => {
            if (window.confirm('Ukončiť obrazovku TV? Telka sa odpojí od večera.')) {
              void act(() => subojApi.endTv(code, token), 'TV obrazovka ukončená.')
            }
          }}
        >
          📺 Ukončiť obrazovku TV
        </button>
        <button
          type="button"
          className="suboj-btn danger"
          disabled={acting}
          onClick={() => {
            if (window.confirm('Resetovať celý večer? Vypne sa na všetkých zariadeniach (TV, tímy aj moderátor) a budete môcť vytvoriť nový večer nanovo. Nedá sa vrátiť.')) {
              void act(async () => {
                await subojApi.deleteEvening(code, token)
                clearSubojSession()
                window.location.reload()
              })
            }
          }}
        >
          🔄 Resetovať celý večer
        </button>
      </div>
      <p className="muted small">
        Aktualizácie appky robíme mimo večerov. Chybu nahlás cez Viac → Nahlásiť chybu
        v ?BLIZKO! a uveď kód večera {code}.
      </p>
    </div>
  )
}
