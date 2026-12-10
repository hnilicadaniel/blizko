import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import jsQR from 'jsqr'
import * as game from './lib/game'
import type {
  ArchiveEntry,
  FeedItem,
  GameMode,
  GameState,
  GuessView,
  PlayerView,
  Session,
} from './lib/game'
import {
  playBuzzer,
  playDing,
  playFinale,
  playGong,
  playWinJingle,
  setSoundEnabled,
  soundEnabled,
  startHeartbeatLoop,
  startTicking,
  stopHeartbeatLoop,
  stopTicking,
  unlockAudio,
} from './lib/sounds'

const DOODLE_CHARS = [
  '❓', '⭐', '🍺', '🍷', '🎲', '🃏', '🎵', '🎸', '🍕', '🎉', '😂', '🔥', '👀', '🤫',
  '🎯', '🍀', '🌙', '💡', '🎤', '🥳', '🍻', '🎭', '♠️', '♥️', '♣️', '♦️', '🎶',
  '🍔', '🌮', '🍿', '🥂', '🎊', '✨', '💬', '🕵️', '🔍', '🎪', '🍩', '🧀', '🥜',
]

function Doodles() {
  const items = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        id: i,
        char: DOODLE_CHARS[i % DOODLE_CHARS.length],
        left: (i * 37.7 + 11) % 100,
        top: (i * 53.3 + 7) % 100,
        size: 18 + ((i * 13) % 26),
        duration: 9 + ((i * 7) % 12),
        delay: -((i * 3.1) % 14),
        rotate: ((i * 47) % 60) - 30,
      })),
    [],
  )
  return (
    <div className="doodles" aria-hidden="true">
      {items.map((d) => (
        <span
          key={d.id}
          className="doodle"
          style={{
            left: `${d.left}%`,
            top: `${d.top}%`,
            fontSize: d.size,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
            transform: `rotate(${d.rotate}deg)`,
          }}
        >
          {d.char}
        </span>
      ))}
    </div>
  )
}

function errMsg(e: unknown): string {
  if (e instanceof Error) return e.message
  return 'Niečo sa nepodarilo. Skús to ešte raz.'
}

function fmtClock(iso: string): string {
  return new Date(iso).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' })
}

function fmtCountdown(ms: number): string {
  if (ms <= 0) return '0:00'
  const total = Math.floor(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function fmtArchiveDate(iso: string): string {
  return new Date(iso).toLocaleString('sk-SK', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function difficultyLabel(d: 'lahka' | 'stredna' | 'tazka' | null): string | null {
  if (d === 'lahka') return 'Ľahká'
  if (d === 'stredna') return 'Stredná'
  if (d === 'tazka') return 'Ťažká'
  return null
}

function durationLabel(seconds: number | null): string {
  if (seconds == null) return 'Bez časového limitu — hru ukončí hostiteľ.'
  return `${Math.round(seconds / 60)} minút`
}

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Ako sa hrá',
    a: 'Každý hráč dostane tajnú úlohu na iného hráča pri stole — napríklad dostať ho k tomu, aby povedal slovo „sneh“. Úlohu plníš nenápadne počas večera. Keď sa ti podarí, nahlásiš to v appke a cieľ to musí na svojom telefóne potvrdiť.',
  },
  {
    q: 'Pripojenie kódom',
    a: 'Hostiteľ vytvorí hru a ukáže ostatným 4-písmenový kód. Každý si v appke ťukne na „Pripojiť sa“, zadá kód a svoje meno. Žiadne účty ani heslá netreba.',
  },
  {
    q: 'Od 2 hráčov',
    a: 'Hrať sa dá už vo dvojici — vtedy lovíte jeden druhého. Pri stole môže byť najviac 12 hráčov.',
  },
  {
    q: 'Tajné úlohy',
    a: 'Svoju misiu vidíš len ty na svojom telefóne. Cieľ ju uvidí až vo chvíli, keď má potvrdiť tvoje nahlásenie. Nikto iný ju nevidí nikdy — až do záverečného odhalenia.',
  },
  {
    q: 'Potvrdzovanie',
    a: 'Keď nahlásiš splnenie úlohy, cieľ dostane žiadosť „Nachytal ťa?“ a odpovie „Áno, je to pravda“ alebo „Nie, nestalo sa“. Potvrdenie znamená bod pre teba, odmietnutie znamená, že hráš ďalej s tou istou úlohou.',
  },
  {
    q: 'Body',
    a: 'Potvrdené nachytanie = 1 bod pre lovca. Keď sa lovec vzdá úlohy, 1 bod dostane cieľ. Vyhráva ten, kto má na konci najviac bodov. Pri remíze vyhráva viac hráčov naraz.',
  },
  {
    q: 'Vzdanie sa',
    a: 'Ak sa ti úloha nedarí, môžeš sa jej vzdať — aj keď čakáš na potvrdenie. Cieľ vtedy dostane 1 bod a ty hneď dostaneš novú úlohu na náhodného hráča.',
  },
  {
    q: 'Časomiera',
    a: 'Pri vytvorení hry si partia môže zvoliť časový limit (15, 30 alebo 60 minút) alebo hrať bez limitu — vtedy hru ukončí hostiteľ. V poslednej minúte zaznie gong a tikajú hodiny.',
  },
  {
    q: 'Rebríček večera',
    a: 'Počas hry vidíš priebežné poradie kola. Po skončení sa ukáže aj celkové poradie večera, ak ste hrali viac kôl, a tituly ako Najlepší lovec či Najčastejšie nachytaný.',
  },
  {
    q: 'Reakcie na nachytanie',
    a: 'Na každý záznam vo feede môžeš dať jednu emoji reakciu. Ťuknutie na iné emoji reakciu vymení, ťuknutie na to isté ju zruší. Reagovať sa dá aj po skončení hry.',
  },
  {
    q: 'Vlastné slová partie',
    a: 'Partia si môže pridať vlastné slová (napríklad interné vtipy), ktoré sa potom objavujú ako slovné pasce. Slovo musí mať 2–24 znakov a nesmie byť už v knižnici. Maximum je 50 vlastných slov na večer.',
  },
]

function Scoreboard({
  players,
  title,
  byTotal,
  detailed,
  hideStats,
}: {
  players: PlayerView[]
  title: string
  byTotal?: boolean
  detailed?: boolean
  hideStats?: boolean
}) {
  const sorted = useMemo(() => {
    const arr = [...players]
    if (byTotal) {
      arr.sort((a, b) => b.totalPoints - a.totalPoints || b.totalCatches - a.totalCatches)
    }
    return arr
  }, [players, byTotal])
  const points = (p: PlayerView) => (byTotal ? p.totalPoints : p.score)
  const medals = ['🥇', '🥈', '🥉']
  const max = sorted.length > 0 ? points(sorted[0]) : 0
  const titles: { label: string; name: string }[] = []
  if (detailed) {
    const bestCatcher = [...players].sort((a, b) => b.catches - a.catches)[0]
    const mostCaught = [...players].sort((a, b) => b.caught - a.caught)[0]
    const mostGiveUps = [...players].sort((a, b) => b.giveUps - a.giveUps)[0]
    if (bestCatcher && bestCatcher.catches > 0)
      titles.push({ label: 'Najlepší lovec', name: bestCatcher.name })
    if (mostCaught && mostCaught.caught > 0)
      titles.push({ label: 'Najčastejšie nachytaný', name: mostCaught.name })
    if (mostGiveUps && mostGiveUps.giveUps > 0)
      titles.push({ label: 'Najviac vzdaní', name: mostGiveUps.name })
  }
  return (
    <section className="card">
      <h2>{title}</h2>
      {sorted.length === 0 && <p className="muted">Zatiaľ nikto.</p>}
      <ol className="scoreboard">
        {sorted.map((p, i) => (
          <li key={p.id} className={p.isMe ? 'me' : ''}>
            <span className="rank">{i < 3 ? medals[i] : `${i + 1}.`}</span>
            <span className="sb-name">
              {p.name}
              {max > 0 && points(p) === max && <span className="crown" title="Vedie"> 👑</span>}
              {p.isHost && <span className="badge">Hostiteľ</span>}
              {p.isMe && <span className="badge you">Ty</span>}
            </span>
            <span className="sb-stats">
              {!hideStats && (
                <>
                  🎯 {byTotal ? p.totalCatches : p.catches} · 😳 {byTotal ? p.totalCaught : p.caught}
                  {(byTotal ? p.totalGiveUps : p.giveUps) > 0 &&
                    ` · 🏳️ ${byTotal ? p.totalGiveUps : p.giveUps}`}
                </>
              )}
            </span>
            <span className="sb-points">
              {points(p)} {points(p) === 1 ? 'bod' : points(p) >= 2 && points(p) <= 4 ? 'body' : 'bodov'}
            </span>
          </li>
        ))}
      </ol>
      {titles.length > 0 && (
        <div className="titles">
          {titles.map((t) => (
            <p key={t.label}>
              <strong>{t.label}:</strong> {t.name}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}

function Feed({
  feed,
  showRound,
  onReact,
}: {
  feed: FeedItem[]
  showRound: boolean
  onReact: (missionId: string, emoji: string) => void
}) {
  if (feed.length === 0) {
    return (
      <section className="card">
        <h2>Už sa stalo pri stole</h2>
        <p className="muted">Zatiaľ sa nič nestalo… ale večer je ešte mladý. 🤫</p>
      </section>
    )
  }
  return (
    <section className="card">
      <h2>Už sa stalo pri stole</h2>
      <ul className="feed">
        {feed.map((item) => (
          <li key={item.id} className="feed-item">
            <p className="feed-head">
              {item.kind === 'catch' ? (
                <>
                  <strong>{item.hunterName}</strong> nachytal hráča <strong>{item.targetName}</strong>
                </>
              ) : (
                <>
                  <strong>{item.hunterName}</strong> sa vzdal úlohy na hráča{' '}
                  <strong>{item.targetName}</strong> — {item.targetName} získava 1 bod
                </>
              )}
              {showRound && <span className="badge">Kolo {item.round}</span>}
              <span className="feed-time">{fmtClock(item.at)}</span>
            </p>
            <p className="feed-text">{item.text}</p>
            <div className="reactions">
              {item.reactions.map((r) => (
                <button
                  key={r.emoji}
                  type="button"
                  className={`reaction ${r.mine ? 'mine' : ''}`}
                  title={r.names.length > 0 ? r.names.join(', ') : r.emoji}
                  onClick={() => onReact(item.id, r.emoji)}
                >
                  {r.emoji} {r.count > 0 ? r.count : ''}
                </button>
              ))}
            </div>
            {item.reactions.some((r) => r.names.length > 0) && (
              <p className="reaction-names">
                {item.reactions
                  .filter((r) => r.names.length > 0)
                  .map((r) => `${r.emoji} ${r.names.join(', ')}`)
                  .join(' · ')}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function CustomWordsPanel({
  words,
  canAdd,
  onAdd,
}: {
  words: GameState['customWords']
  canAdd: boolean
  onAdd: (word: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!input.trim() || busy) return
    setBusy(true)
    try {
      await onAdd(input)
      setInput('')
    } catch {
      /* chyba sa ukáže ako toast v App */
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="card">
      <button type="button" className="card-toggle" onClick={() => setOpen((o) => !o)}>
        <span>Vlastné slová partie ({words.length}/50)</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="card-body">
          <p className="muted">
            Pridaj slovo, ktoré má partia dostať z niekoho von — napríklad interný vtip.
            Objaví sa ako slovná pasca.
          </p>
          {canAdd && (
            <div className="row">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Napr. kapustnica"
                maxLength={24}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void submit()
                }}
              />
              <button type="button" className="btn small" disabled={busy} onClick={() => void submit()}>
                Pridať
              </button>
            </div>
          )}
          {words.length === 0 ? (
            <p className="muted">Zatiaľ žiadne vlastné slová.</p>
          ) : (
            <ul className="word-list">
              {words.map((w) => (
                <li key={w.id}>
                  <strong>{w.mine ? w.word : '•••••'}</strong>
                  <span className="muted">
                    {' '}
                    — {w.mine ? 'ty' : w.addedByName}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

function GuessModePanel({
  guess,
  acting,
  isHost,
  onBuzz,
  onJudge,
  onNextWord,
  onSwap,
  onNextQuestion,
}: {
  guess: GuessView
  acting: boolean
  isHost: boolean
  onBuzz: () => void
  onJudge: (correct: boolean) => void
  onNextWord: () => void
  onSwap: () => void
  onNextQuestion: () => void
}) {
  const guessed = guess.status === 'done' && guess.buzzedByName != null
  // Slovo opisujúceho je predvolene rozmazané — ukáže sa len na podržanie (prvok K).
  const [wordHeld, setWordHeld] = useState(false)
  useEffect(() => {
    setWordHeld(false)
  }, [guess.wordNo])
  // Po odhalení slova sa nové slovo spustí samo po 10 sekundách.
  // Odpočítavanie vidia všetci; zavolať ho smie len opisujúci,
  // alebo hostiteľ, keď opisuje bot (server to aj tak kontroluje).
  const canAdvance = guess.isDescriber || (isHost && guess.describerIsBot)
  const [countdown, setCountdown] = useState(10)
  const autoFiredRef = useRef(false)
  useEffect(() => {
    if (guess.status !== 'done') {
      autoFiredRef.current = false
      setCountdown(10)
      return
    }
    setCountdown(10)
    autoFiredRef.current = false
    const id = window.setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000)
    return () => window.clearInterval(id)
  }, [guess.status, guess.wordNo])
  useEffect(() => {
    if (guess.status === 'done' && countdown === 0 && canAdvance && !autoFiredRef.current) {
      autoFiredRef.current = true
      onNextWord()
    }
  }, [countdown, guess.status, canAdvance, onNextWord])
  return (
    <section className="card">
      <h2>
        🔍 Hádaj slovo · slovo {guess.wordNo} · {guess.round}. kolo
      </h2>
      {guess.status === 'done' ? (
        <div className="reveal-box">
          {guessed ? (
            <p>
              🎉 Slovo bolo: <strong className="guess-word">{guess.word?.toUpperCase()}</strong> —
              uhádol ho {guess.buzzedByName}! +1 {guess.buzzedByName}
            </p>
          ) : (
            <p>
              😅 Slovo bolo: <strong className="guess-word">{guess.word?.toUpperCase()}</strong> —
              nikto ho neuhádol.
            </p>
          )}
          <p className="muted">⏳ Nové slovo o {countdown} s…</p>
          {canAdvance ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={onNextWord}>
              ➡️ Ďalšie slovo
            </button>
          ) : (
            <p className="muted">Nové slovo sa spustí samo.</p>
          )}
        </div>
      ) : guess.isDescriber ? (
        <>
          <p className="muted">Ty opisuješ slovo — ostatní ho hádajú.</p>
          <p
            className={`big-code guess-word guess-word-hold${wordHeld ? '' : ' blurred'}`}
            onPointerDown={() => setWordHeld(true)}
            onPointerUp={() => setWordHeld(false)}
            onPointerLeave={() => setWordHeld(false)}
            onPointerCancel={() => setWordHeld(false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {guess.word}
          </p>
          {!wordHeld && (
            <p className="muted small">
              👆 Podrž slovo, aby si ho videl — inak je skryté pred zvedavými očami.
            </p>
          )}
          {guess.status === 'guessing' && guess.guessersLeft === 1 && (
            <p className="last-guesser-box">
              ⚠️ Zostal už len jeden hádajúci! Všetko alebo nič — ak to neuhádne,
              slovo končí bez bodu.
            </p>
          )}
          <p className="muted">Na otázky odpovedaj len áno alebo nie.</p>
          {guess.questionTurnName && (
            <>
              <p className="muted">
                💬 Na rade s otázkou: <strong>{guess.questionTurnName}</strong>
              </p>
              <p className="muted small">Otázok v tomto slove: {guess.questionsAsked}</p>
            </>
          )}
          {guess.status === 'guessing' && (
            <div className="row">
              {guess.questionTurnName && (
                <button type="button" className="btn small" disabled={acting} onClick={onNextQuestion}>
                  Ďalšia otázka ➡️
                </button>
              )}
              {!guess.swapped && (
                <button type="button" className="btn ghost small" disabled={acting} onClick={onSwap}>
                  🔄 Neviem toto slovo — vymeniť
                </button>
              )}
            </div>
          )}
          {guess.status === 'judging' && (
            <div className="judge-box">
              <p>
                <strong>{guess.buzzedByName}</strong> sa prihlásil, že vie slovo!
              </p>
              <p className="muted small">Povedal ti slovo ústne — je správne?</p>
              <div className="row">
                <button
                  type="button"
                  className="btn primary"
                  disabled={acting}
                  onClick={() => onJudge(true)}
                >
                  ✅ SPRÁVNE
                </button>
                <button
                  type="button"
                  className="btn danger"
                  disabled={acting}
                  onClick={() => onJudge(false)}
                >
                  ❌ NESPRÁVNE
                </button>
              </div>
            </div>
          )}
          {guess.status === 'guessing' && (
            <p className="muted">Čaká sa, kým sa niekto prihlási, že vie slovo…</p>
          )}
        </>
      ) : (
        <>
          <p className="muted">
            Slovo opisuje <strong>{guess.describerName}</strong>. Každý má v kole jednu otázku
            — pýtaj sa ústne, opisujúci odpovedá len áno alebo nie. Keď si myslíš, že slovo
            vieš, prihlás sa tlačidlom.
          </p>
          {guess.questionTurnName && (
            <>
              <p className="muted">
                💬 Na rade s otázkou: <strong>{guess.questionTurnName}</strong>
              </p>
              <p className="muted small">Otázok v tomto slove: {guess.questionsAsked}</p>
            </>
          )}
          {guess.swapped && <p className="muted small">Opisujúci vymenil slovo.</p>}
          {guess.isEliminated ? (
            <p className="eliminated-box">
              😔 Vypadol si z tohto slova — počkaj na ďalšie slovo.
            </p>
          ) : (
            <>
              {guess.status === 'guessing' && (
                <>
                  {guess.guessersLeft === 1 && (
                    <p className="last-guesser-box">
                      ⚠️ Zostal si sám! Všetko alebo nič — ak to neuhádneš, slovo
                      končí bez bodu.
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn primary big"
                    disabled={acting}
                    onClick={onBuzz}
                  >
                    🙋 Chcem hádať
                  </button>
                </>
              )}
              {guess.status === 'judging' && (
                <p className="muted">
                  <strong>{guess.buzzedByName}</strong> sa prihlásil, čaká sa na posúdenie.
                </p>
              )}
            </>
          )}
        </>
      )}
      <p className="muted small">
        Ešte hádajú {guess.guessersLeft}{' '}
        {guess.guessersLeft === 1 ? 'hráč' : guess.guessersLeft >= 2 && guess.guessersLeft <= 4 ? 'hráči' : 'hráčov'}.
        Uhádnuté slovo = bod pre hádajúceho.
      </p>
    </section>
  )
}

/** Testovací panel pre botov — LEN skúšobné preview režimu Hádaj slovo.
 *  Host ovláda botov, aby si hru mohol vyskúšať aj sám. V živej hre nie je. */
function TestPanel({
  guess,
  acting,
  onBotBuzz,
  onBotJudge,
  onBotNextQuestion,
}: {
  guess: GuessView
  acting: boolean
  onBotBuzz: () => void
  onBotJudge: (correct: boolean) => void
  onBotNextQuestion: () => void
}) {
  return (
    <section className="card test-panel">
      <h2>🧪 Test — boti</h2>
      <p className="muted small">
        Len v skúšobnom preview. Boti sú tu len na to, aby si si hru vyskúšal aj sám.
      </p>
      {guess.status === 'guessing' && (
        <div className="row">
          <button type="button" className="btn small" disabled={acting} onClick={onBotBuzz}>
            🤖 Bot sa prihlási
          </button>
          {guess.describerIsBot && (
            <button type="button" className="btn ghost small" disabled={acting} onClick={onBotNextQuestion}>
              ➡️ Otázka za bota
            </button>
          )}
        </div>
      )}
      {guess.status === 'judging' && guess.describerIsBot && (
        <div className="row">
          <button type="button" className="btn primary small" disabled={acting} onClick={() => onBotJudge(true)}>
            🤖 Bot: SPRÁVNE
          </button>
          <button type="button" className="btn danger small" disabled={acting} onClick={() => onBotJudge(false)}>
            🤖 Bot: NESPRÁVNE
          </button>
        </div>
      )}
      {guess.status === 'judging' && !guess.describerIsBot && (
        <p className="muted small">
          Prihlásil sa {guess.buzzedByName} — posúď to tlačidlami SPRÁVNE / NESPRÁVNE vyššie.
        </p>
      )}
      {guess.status === 'done' && (
        <p className="muted small">Slovo skončilo — nové slovo sa spustí samo o 10 s.</p>
      )}
    </section>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [state, setState] = useState<GameState | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [acting, setActing] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [soundOn, setSoundOn] = useState(soundEnabled())

  // Domovská obrazovka
  const [name, setName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [joinName, setJoinName] = useState('')
  const [todayStats, setTodayStats] = useState<{ games: number; players: number } | null>(null)
  const [bugOpen, setBugOpen] = useState(false)
  const [bugText, setBugText] = useState('')
  const [bugSent, setBugSent] = useState(false)
  const [bugSending, setBugSending] = useState(false)
  const [bugError, setBugError] = useState('')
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

  useEffect(() => {
    if (!scanOpen) return
    let cancelled = false
    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        scanStreamRef.current = stream
        const video = scanVideoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        const tick = () => {
          const canvas = scanCanvasRef.current
          if (!video || !canvas || video.readyState < 2) {
            scanRafRef.current = requestAnimationFrame(tick)
            return
          }
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
            const found = jsQR(data.data, data.width, data.height)
            if (found?.data) {
              const code = found.data.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)
              if (code.length === 4) {
                setJoinCode(code)
                stopScan()
                return
              }
            }
          }
          scanRafRef.current = requestAnimationFrame(tick)
        }
        scanRafRef.current = requestAnimationFrame(tick)
      } catch {
        setScanError('Fotoaparát sa nepodarilo zapnúť. Skontroluj povolenie pre fotoaparát, alebo kód zadaj ručne.')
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
  }, [scanOpen, stopScan])
  const [duration, setDuration] = useState<string>('none')
  const [targetScore, setTargetScore] = useState<number | null>(10)
  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const [modeOpen, setModeOpen] = useState(false)
  const [selectedMode, setSelectedMode] = useState<GameMode>('classic')
  const [faqOpen, setFaqOpen] = useState<number | null>(null)
  const [archive, setArchive] = useState<ArchiveEntry[]>(() => game.loadArchive())

  // Herná obrazovka
  const [censored, setCensored] = useState(false)
  const [giveUpConfirm, setGiveUpConfirm] = useState(false)
  const [leaveConfirm, setLeaveConfirm] = useState(false)
  const [endConfirm, setEndConfirm] = useState(false)
  const [kickId, setKickId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(Date.now())

  const sessionRef = useRef<Session | null>(null)
  const refreshSeq = useRef(0)
  const firstLoadDone = useRef(false)
  const seenIncomingRef = useRef<Set<string>>(new Set())
  const incomingInitRef = useRef(false)
  const prevStatusRef = useRef<string | null>(null)
  const prevGuessRef = useRef<{ status: string; wordNo: number; buzzedBy: string | null } | null>(
    null,
  )
  const gongPlayedRef = useRef(false)
  const stateKeyRef = useRef('')
  const archiveSavedRef = useRef('')

  const showToast = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(t)
  }, [toast])

  const refresh = useCallback(async () => {
    const s = sessionRef.current
    if (!s) return
    const seq = ++refreshSeq.current
    try {
      const next = await game.getState(s.code, s.token)
      if (seq !== refreshSeq.current) return
      setState(next)
      setLoadError(null)
    } catch (e) {
      if (seq !== refreshSeq.current) return
      setLoadError(errMsg(e))
    } finally {
      if (!firstLoadDone.current) {
        firstLoadDone.current = true
        setLoading(false)
      }
    }
  }, [])

  // Obnova session pri otvorení appky + odomknutie zvuku prvým dotykom.
  useEffect(() => {
    const onInteract = () => unlockAudio()
    window.addEventListener('pointerdown', onInteract)
    window.addEventListener('keydown', onInteract)
    const s = game.loadSession()
    if (s) {
      sessionRef.current = s
      setSession(s)
      void refresh()
    } else {
      setLoading(false)
    }
    return () => {
      window.removeEventListener('pointerdown', onInteract)
      window.removeEventListener('keydown', onInteract)
    }
  }, [refresh])

  // Dnešné štatistiky na domovskej obrazovke (len keď nie si v hre) — obnovujú sa každých 30 s.
  useEffect(() => {
    if (session) return
    let alive = true
    const load = () => {
      void game.getTodayStats().then((s) => {
        if (alive) setTodayStats(s)
      })
    }
    load()
    const timer = window.setInterval(load, 30000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [session])

  // Polling každé 3 s + Realtime.
  useEffect(() => {
    if (!session) return
    const t = window.setInterval(() => void refresh(), 3000)
    return () => window.clearInterval(t)
  }, [session, refresh])

  useEffect(() => {
    if (!session || !state?.gameId) return
    const unsub = game.subscribeToGame(state.gameId, () => void refresh())
    return unsub
  }, [state?.gameId, session, refresh])

  // Tikanie časomiery (lokálne odpočítavanie každú sekundu).
  useEffect(() => {
    if (!state || state.status !== 'playing' || !state.endsAt) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [state?.status, state?.endsAt])

  // Zvuky podľa prechodov stavu (SPEC kap. 10).
  useEffect(() => {
    if (!state) return
    const key = `${state.code}:${state.round}`
    if (stateKeyRef.current !== key) {
      stateKeyRef.current = key
      seenIncomingRef.current = new Set()
      incomingInitRef.current = false
      prevStatusRef.current = state.status
      gongPlayedRef.current = false
    }
    // Záverečná fanfára: len pri prechode playing → finished po vypršaní časomiery,
    // alebo v režime Hádaj slovo po dosiahnutí cieľového skóre.
    const timerExpired = state.endsAt != null && Date.parse(state.endsAt) <= Date.now()
    const target = state.targetScore
    const targetReached =
      state.mode === 'guess' &&
      target != null &&
      state.players.some((p) => p.score >= target)
    if (
      prevStatusRef.current === 'playing' &&
      state.status === 'finished' &&
      (timerExpired || targetReached)
    ) {
      playFinale()
    }
    prevStatusRef.current = state.status

    // Napínavá slučka: len pri NOVEJ žiadosti; tá z prvého načítania je tichá.
    const ids = new Set(state.incoming.map((i) => i.missionId))
    if (!incomingInitRef.current) {
      ids.forEach((id) => seenIncomingRef.current.add(id))
      incomingInitRef.current = true
    } else {
      const fresh = [...ids].filter((id) => !seenIncomingRef.current.has(id))
      if (fresh.length > 0) startHeartbeatLoop()
      ids.forEach((id) => seenIncomingRef.current.add(id))
    }
    if (ids.size === 0) stopHeartbeatLoop()

    // Gong + tikanie v poslednej minúte (aj pri pripojení do nej).
    if (state.status === 'playing' && state.endsAt) {
      const rem = Date.parse(state.endsAt) - Date.now()
      if (rem <= 60000 && rem > 0 && !gongPlayedRef.current) {
        gongPlayedRef.current = true
        playGong()
        startTicking()
      }
      if (rem <= 0) stopTicking()
    } else {
      stopTicking()
    }
  }, [state])

  // Zvuky režimu Hádaj slovo podľa prechodov stavu slova (len raz na prechod).
  useEffect(() => {
    const g = state?.guess
    if (!state || state.mode !== 'guess' || !g) {
      prevGuessRef.current = null
      return
    }
    const prev = prevGuessRef.current
    const cur = { status: g.status, wordNo: g.wordNo, buzzedBy: g.buzzedByName }
    if (prev && prev.wordNo === g.wordNo) {
      if (prev.status === 'guessing' && g.status === 'judging') {
        // Niekto sa prihlásil — ding na všetkých telefónoch, opisujúcemu aj vibrácia.
        playDing()
        if (g.isDescriber && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([120, 60, 120])
        }
      } else if (g.status === 'done' && (prev.status === 'judging' || prev.status === 'guessing')) {
        // Slovo skončilo — uhádnuté = fanfára, neuhádnuté = buzzer.
        if (g.buzzedByName) playWinJingle()
        else playBuzzer()
      }
    }
    prevGuessRef.current = cur
  }, [state])

  // Lokálny archív: uložiť pri prvom zobrazení finished v danom kole.
  useEffect(() => {
    if (!state || state.status !== 'finished') return
    const key = `${state.code}:${state.round}`
    if (archiveSavedRef.current === key) return
    archiveSavedRef.current = key
    const max = state.players.length > 0 ? Math.max(...state.players.map((p) => p.score)) : 0
    const winners = max > 0 ? state.players.filter((p) => p.score === max).map((p) => p.name) : []
    const entry: ArchiveEntry = {
      id: `${state.code}:${state.round}:${state.players
        .map((p) => `${p.id}.${p.score}.${p.totalPoints}`)
        .join(',')}`,
      code: state.code,
      at: new Date().toISOString(),
      round: state.round,
      winners,
      players: state.players.map((p) => ({ name: p.name, score: p.score, totalPoints: p.totalPoints })),
    }
    setArchive(game.saveArchiveEntry(entry))
  }, [state])

  // Potvrdenie vzdania sa sa resetuje pri zmene misie.
  useEffect(() => {
    setGiveUpConfirm(false)
  }, [state?.myMission?.id])

  const enterGame = useCallback(
    (s: Session) => {
      sessionRef.current = s
      firstLoadDone.current = false
      setLoading(true)
      setState(null)
      setLoadError(null)
      setSession(s)
      void refresh()
    },
    [refresh],
  )

  const goHome = useCallback(() => {
    game.clearSession()
    sessionRef.current = null
    setSession(null)
    setState(null)
    setLoadError(null)
    setLeaveConfirm(false)
    setEndConfirm(false)
    setKickId(null)
    stopHeartbeatLoop()
    stopTicking()
  }, [])

  async function runAction(fn: () => Promise<void>) {
    if (acting) return
    setActing(true)
    try {
      await fn()
      await refresh()
    } catch (e) {
      showToast(errMsg(e))
    } finally {
      setActing(false)
    }
  }

  const handleCreate = () => {
    const cleanName = name.trim()
    if (cleanName.length < 2) {
      showToast('Meno musí mať aspoň 2 znaky, nech ťa kamaráti spoznajú.')
      return
    }
    const seconds = duration === 'none' ? null : Number(duration)
    const mode = selectedMode
    void runAction(async () => {
      const res = await game.createGame(cleanName, seconds, mode, mode === 'guess' ? targetScore : null)
      enterGame({ code: res.code, token: res.token })
    })
  }

  const handleJoin = () => {
    const code = joinCode.trim().toUpperCase()
    if (code.length !== 4) {
      showToast('Kód hry má 4 písmená — nájdeš ho na telefóne hostiteľa.')
      return
    }
    const cleanName = joinName.trim()
    if (cleanName.length < 2) {
      showToast('Meno musí mať aspoň 2 znaky, nech ťa kamaráti spoznajú.')
      return
    }
    void runAction(async () => {
      try {
        // Najprv návrat podľa mena (existujúci hráč), inak nové pripojenie.
        const res = await game.rejoinGame(code, cleanName)
        enterGame({ code: res.code, token: res.token })
      } catch (e) {
        if (e instanceof Error && e.message.includes('Žiadny hráč s týmto menom')) {
          const res = await game.joinGame(code, cleanName)
          enterGame({ code: res.code, token: res.token })
        } else {
          throw e
        }
      }
    })
  }

  const toggleSound = () => {
    const next = !soundOn
    setSoundEnabled(next)
    setSoundOn(next)
    if (!next) {
      stopHeartbeatLoop()
      stopTicking()
    }
  }

  const copyCode = async () => {
    if (!state) return
    try {
      await navigator.clipboard.writeText(state.code)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = state.code
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2500)
  }

  const shareGame = async () => {
    if (!state) return
    const text = `Pridaj sa k mojej hre ?BLIZKO! Otvor appku ?BLIZKO!, ťukni na „Pripojiť sa“ a zadaj kód ${state.code}.`
    if (navigator.share) {
      try {
        await navigator.share({ text })
      } catch {
        /* zrušené zdieľanie */
      }
    } else {
      await copyCode()
    }
  }

  const respond = (missionId: string, confirm: boolean) => {
    if (!session) return
    void runAction(async () => {
      await game.respondClaim(session.code, session.token, missionId, confirm)
      stopHeartbeatLoop()
      if (confirm) playBuzzer()
      else playWinJingle()
    })
  }

  const submitBug = () => {
    const msg = bugText.trim()
    if (msg.length < 3) {
      setBugError('Napíš prosím, čo sa stalo.')
      return
    }
    setBugSending(true)
    setBugError('')
    void game
      .reportBug(session?.code ?? null, (state?.me.name ?? joinName.trim()) || null, msg)
      .then((ok) => {
        setBugSending(false)
        if (ok) {
          setBugSent(true)
          setBugText('')
        } else {
          setBugError('Hlásenie sa nepodarilo odoslať. Skús to znova.')
        }
      })
  }

  const openBugForm = () => {
    setBugOpen(true)
    setBugSent(false)
    setBugError('')
  }

  const addCustomWord = async (word: string) => {
    if (!session) return
    try {
      await game.addCustomWord(session.code, session.token, word)
      await refresh()
    } catch (e) {
      showToast(errMsg(e))
      throw e
    }
  }

  const onReact = (missionId: string, emoji: string) => {
    if (!session) return
    void runAction(async () => {
      await game.addReaction(session.code, session.token, missionId, emoji)
    })
  }

  const buzzToGuess = () => {
    if (!session) return
    void runAction(async () => {
      await game.buzzToGuess(session.code, session.token)
    })
  }

  const judgeGuess = (correct: boolean) => {
    if (!session) return
    // Zvuk (fanfára/buzzer) hrá prechod stavu slova na 'done' — pozri efekt vyššie.
    void runAction(async () => {
      await game.judgeGuess(session.code, session.token, correct)
    })
  }

  const nextGuessWord = () => {
    if (!session) return
    void runAction(async () => {
      await game.nextGuessWord(session.code, session.token)
    })
  }

  const swapGuessWord = () => {
    if (!session) return
    void runAction(async () => {
      await game.swapGuessWord(session.code, session.token)
    })
  }

  const nextQuestion = () => {
    if (!session) return
    void runAction(async () => {
      await game.nextQuestion(session.code, session.token)
    })
  }

  // Testovací boti — len skúšobné preview režimu Hádaj slovo.
  const addTestPlayers = () => {
    if (!session) return
    void runAction(async () => {
      await game.addTestPlayers(session.code, session.token)
    })
  }

  const simulateBotBuzz = () => {
    if (!session) return
    void runAction(async () => {
      await game.simulateBotBuzz(session.code, session.token)
    })
  }

  const simulateBotJudge = (correct: boolean) => {
    if (!session) return
    void runAction(async () => {
      await game.simulateBotJudge(session.code, session.token, correct)
    })
  }

  const simulateBotNextQuestion = () => {
    if (!session) return
    void runAction(async () => {
      await game.simulateBotNextQuestion(session.code, session.token)
    })
  }

  const winnersText = (s: GameState): string => {
    const max = s.players.length > 0 ? Math.max(...s.players.map((p) => p.score)) : 0
    if (max <= 0) return 'Nikto nikoho nenachytal'
    const winners = s.players.filter((p) => p.score === max)
    if (winners.length === 1) return `Večer vyhráva ${winners[0].name}!`
    return `Remíza na vrchole: ${winners.map((w) => w.name).join(' a ')}`
  }

  const bodWord = (n: number) => (n === 1 ? 'bod' : n >= 2 && n <= 4 ? 'body' : 'bodov')

  /** Víťazi režimu Hádaj slovo (body = total_points, v PlayerView.score). */
  const guessWinners = (s: GameState): { names: string; points: number } | null => {
    if (s.mode !== 'guess') return null
    const max = s.players.length > 0 ? Math.max(...s.players.map((p) => p.score)) : 0
    if (max <= 0) return null
    const winners = s.players.filter((p) => p.score === max)
    return { names: winners.map((w) => w.name).join(' a '), points: max }
  }

  const finishedGuessWinners = state && state.status === 'finished' ? guessWinners(state) : null

  // -------------------------------------------------------------------------
  // Domovská obrazovka
  // -------------------------------------------------------------------------
  const bugModal = bugOpen && (
    <div className="bug-overlay" role="dialog" aria-label="Nahlásiť chybu">
      <div className="card bug-modal">
        <h2>🐞 Nahlásiť chybu alebo problém</h2>
        {bugSent ? (
          <>
            <p>Ďakujeme! Hlásenie je odoslané, pozriem sa na to.</p>
            <button type="button" className="btn primary big" onClick={() => setBugOpen(false)}>
              Zavrieť
            </button>
          </>
        ) : (
          <>
            <p className="muted small">Čo sa stalo? Napíš, čo nefungovalo, a kedy — čím presnejšie, tým lepšie.</p>
            <textarea
              value={bugText}
              onChange={(e) => setBugText(e.target.value)}
              placeholder="Napr. Po potvrdení sa mi nezobrazila nová úloha…"
              rows={5}
              maxLength={2000}
            />
            {bugError && <p className="error">{bugError}</p>}
            <div className="row">
              <button type="button" className="btn primary big" disabled={bugSending} onClick={submitBug}>
                {bugSending ? 'Odosielam…' : 'Odoslať hlásenie'}
              </button>
              <button type="button" className="btn ghost" onClick={() => setBugOpen(false)}>
                Zrušiť
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )

  if (!session) {
    return (
      <div className="app">
        <Doodles />
        <main className="content">
          <header className="hero">
            <h1><span className="q-mark">?</span>BLIZKO<span className="q-excl">!</span></h1>
            <div className="stamp">PRÍSNE TAJNÉ</div>
            <p className="rhyme">
              V Blízku ste si všetci blízko, tajnú úlohu si však drž nízko — každý loví
              niekoho iného a nikto nevie, kto loví jeho.
            </p>
            <p className="muted">
              Tajná párty hra pre partiu pri stole. Každý dostane tajnú úlohu na iného
              hráča — a nikto nevie, kto loví jeho.
            </p>
          </header>

          <section className="panel">
            <button
              type="button"
              className="panel-header"
              onClick={() => setModeOpen((o) => !o)}
            >
              <span>🎮 Režim hry</span>
              <span>{modeOpen ? '▲' : '▼'}</span>
            </button>
            {modeOpen && (
              <div className="panel-body">
                <div className="pills">
                  <button
                    type="button"
                    className={`pill ${selectedMode === 'classic' ? 'active' : ''}`}
                    onClick={() => setSelectedMode('classic')}
                  >
                    🎯 Klasika
                  </button>
                  <button
                    type="button"
                    className={`pill ${selectedMode === 'guess' ? 'active' : ''}`}
                    onClick={() => setSelectedMode('guess')}
                  >
                    🔍 Hádaj slovo
                  </button>
                </div>
                <p className="muted small">
                  {selectedMode === 'classic'
                    ? 'Tajné úlohy na iného hráča — lovíš, cieľ potvrdzuje, zbieraš body.'
                    : 'Jeden hráč opisuje slovo, ostatní ho hádajú. Uhádnuté slovo dá bod len hádajúcemu.'}
                </p>
              </div>
            )}
          </section>

          <section className="panel">
            <button
              type="button"
              className="panel-header"
              onClick={() => setCreateOpen((o) => !o)}
            >
              <span>🎲 Nová hra</span>
              <span>{createOpen ? '▲' : '▼'}</span>
            </button>
            {createOpen && (
              <div className="panel-body">
                <label>
                  Tvoje meno
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Napr. Daniel"
                    maxLength={20}
                  />
                </label>
                <p className="label">Dĺžka hry</p>
                <div className="pills">
                  {[
                    { v: 'none', label: 'Bez limitu' },
                    { v: '900', label: '15 min' },
                    { v: '1800', label: '30 min' },
                    { v: '3600', label: '60 min' },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      className={`pill ${duration === opt.v ? 'active' : ''}`}
                      onClick={() => setDuration(opt.v)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {selectedMode === 'guess' && (
                  <>
                    <p className="label">Cieľové skóre — kto prvý dosiahne cieľ, vyhráva večer</p>
                    <div className="pills">
                      {[
                        { v: 5 as number | null, label: '5 bodov' },
                        { v: 10 as number | null, label: '10 bodov' },
                        { v: 15 as number | null, label: '15 bodov' },
                        { v: null as number | null, label: 'Bez cieľa' },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          className={`pill ${targetScore === opt.v ? 'active' : ''}`}
                          onClick={() => setTargetScore(opt.v)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <button type="button" className="btn primary big" disabled={acting} onClick={handleCreate}>
                  Vytvoriť hru
                </button>
              </div>
            )}
          </section>

          <section className="panel">
            <button
              type="button"
              className="panel-header"
              onClick={() => setJoinOpen((o) => !o)}
            >
              <span>🚪 Pripojiť sa</span>
              <span>{joinOpen ? '▲' : '▼'}</span>
            </button>
            {joinOpen && (
              <div className="panel-body">
                <label>
                  Kód hry
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="XXXX"
                    maxLength={4}
                    className="code-input"
                  />
                </label>
                <button type="button" className="btn ghost big" onClick={() => { setScanError(''); setScanOpen(true) }}>
                  📷 Naskenovať QR kód
                </button>
                {scanOpen && (
                  <div className="scanner">
                    <video ref={scanVideoRef} playsInline muted />
                    <canvas ref={scanCanvasRef} hidden />
                    <p className="muted small">Namier QR kód hry z hostiteľovho telefónu.</p>
                    <button type="button" className="btn ghost" onClick={stopScan}>
                      Zrušiť skenovanie
                    </button>
                  </div>
                )}
                {scanError && <p className="error">{scanError}</p>}
                <label>
                  Tvoje meno
                  <input
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="Napr. Daniel"
                    maxLength={20}
                  />
                </label>
                <p className="muted small">
                  Ak si v tejto hre už hral a vypadol si, zadaj rovnaké meno a kód — vrátiš
                  sa presne tam, kde si skončil.
                </p>
                <button type="button" className="btn primary big" disabled={acting} onClick={handleJoin}>
                  Pripojiť sa ku hre
                </button>
              </div>
            )}
          </section>

          <section className="card rules-card">
            <h2>📖 Pravidlá</h2>
            <div className="card-body">
                <ol className="steps">
                  <li>
                    <strong>1.</strong> Dostaneš tajnú úlohu na iného hráča — nenápadne ho
                    k nej doveď počas večera.
                  </li>
                  <li>
                    <strong>2.</strong> Keď sa ti podarí, ťukni na „Podarilo sa mi to!“ a cieľ
                    to na svojom telefóne potvrdí.
                  </li>
                  <li>
                    <strong>3.</strong> Potvrdenie = 1 bod pre teba a nová úloha. Kto má na
                    konci najviac bodov, vyhráva večer.
                  </li>
                </ol>
                <ul className="faq">
                  {FAQ.map((item, i) => (
                    <li key={item.q}>
                      <button
                        type="button"
                        className="faq-q"
                        onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                      >
                        <span>{item.q}</span>
                        <span>{faqOpen === i ? '▲' : '▼'}</span>
                      </button>
                      {faqOpen === i && <p className="faq-a">{item.a}</p>}
                    </li>
                  ))}
                </ul>
              </div>
          </section>

          {todayStats && todayStats.games > 0 && (
            <section className="stats-strip" aria-label="Dnešné štatistiky">
              <div>
                <strong>{todayStats.players}</strong>
                <span>{todayStats.players === 1 ? 'hráč' : todayStats.players >= 2 && todayStats.players <= 4 ? 'hráči' : 'hráčov'} dnes</span>
              </div>
              <div>
                <strong>{todayStats.games}</strong>
                <span>{todayStats.games === 1 ? 'partia' : todayStats.games >= 2 && todayStats.games <= 4 ? 'partie' : 'partií'} dnes</span>
              </div>
            </section>
          )}
          {todayStats && todayStats.games === 0 && (
            <p className="center muted">Dnes zatiaľ nikto nehral — buďte prví! 🎉</p>
          )}

          <p className="center">
            <button type="button" className="link-btn bug-link" onClick={openBugForm}>
              <span className="bug-emoji">🐞</span> Nahlásiť chybu alebo problém
            </button>
          </p>

          {archive.length > 0 && (
            <section className="card">
              <h2>🗄️ Archív hier</h2>
              <p className="muted small">Len na tomto zariadení — iná partia ho nevidí.</p>
              <ul className="archive">
                {archive.map((entry) => (
                  <li key={entry.id} className="archive-item">
                    <div>
                      <p>
                        <strong>{entry.code}</strong> · {fmtArchiveDate(entry.at)}
                        {entry.round > 1 && ` · ${entry.round} hier za večer`}
                      </p>
                      <p className="muted small">
                        {entry.winners.length > 0
                          ? `🏆 ${entry.winners.join(', ')}`
                          : 'Nikto nikoho nenachytal'}
                      </p>
                      <p className="muted small">
                        {entry.players
                          .map(
                            (p) =>
                              `${p.name}: ${entry.round > 1 ? p.totalPoints : p.score} bodov`,
                          )
                          .join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Vymazať záznam"
                      onClick={() => setArchive(game.removeArchiveEntry(entry.id))}
                    >
                      🗑️
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn ghost small"
                onClick={() => setArchive(game.clearArchive())}
              >
                Vymazať celý archív
              </button>
            </section>
          )}
        </main>
        {toast && <div className="toast">{toast}</div>}
        {bugModal}
      </div>
    )
  }

  // -------------------------------------------------------------------------
  // Herná obrazovka
  // -------------------------------------------------------------------------
  const remainingMs =
    state?.status === 'playing' && state.endsAt ? Date.parse(state.endsAt) - now : null
  const lastMinute = remainingMs != null && remainingMs <= 60000 && remainingMs > 0
  const expired = remainingMs != null && remainingMs <= 0

  return (
    <div className="app">
      <Doodles />
      <main className="content">
        <header className="game-header">
          <span className="game-code">🎲 {state?.code ?? session.code}</span>
          <span className="header-actions">
            <button
              type="button"
              className="icon-btn"
              title={soundOn ? 'Vypnúť zvuky' : 'Zapnúť zvuky'}
              onClick={toggleSound}
            >
              {soundOn ? '🔊' : '🔇'}
            </button>
            <button type="button" className="icon-btn" title="Nahlásiť chybu alebo problém" onClick={openBugForm}>
              🐞
            </button>
            {leaveConfirm ? (
              <>
                <button
                  type="button"
                  className="btn danger small"
                  onClick={() => {
                    if (!session) return
                    const s = session
                    void runAction(async () => {
                      await game.leaveGame(s.code, s.token)
                      goHome()
                    })
                  }}
                >
                  Naozaj odísť
                </button>
                <button type="button" className="btn ghost small" onClick={() => setLeaveConfirm(false)}>
                  Zostať
                </button>
              </>
            ) : (
              <button type="button" className="btn ghost small" onClick={() => setLeaveConfirm(true)}>
                Odísť
              </button>
            )}
          </span>
        </header>

        {loading && !state && !loadError && <p className="center muted">Načítavam hru…</p>}

        {loadError && (
          <section className="card center">
            <h2>Niečo sa nepodarilo</h2>
            <p>{loadError}</p>
            <p className="muted small">
              Ak ťa hostiteľ vyhodil, domovská obrazovka je správna cesta. Ak ti len vypadlo
              pripojenie, zadaj rovnaké meno a kód a vrátiš sa do hry.
            </p>
            <div className="row center-row">
              <button type="button" className="btn primary" onClick={() => void refresh()}>
                Skúsiť znova
              </button>
              <button type="button" className="btn ghost" onClick={goHome}>
                Späť na domovskú obrazovku
              </button>
            </div>
          </section>
        )}

        {state && state.status === 'lobby' && (
          <>
            <section className="card center lobby-card">
              <p className="muted">Kód hry — ukáž ho partii</p>
              <p className="big-code">{state.code}</p>
              <div className="qr">
                <QRCodeSVG value={state.code} size={132} fgColor="#171233" bgColor="#ffffff" />
              </div>
              <p className="muted small">QR kód ukazuje len kód hry — zadá sa v appke.</p>
              <div className="row center-row">
                <button type="button" className="btn" onClick={() => void copyCode()}>
                  {copied ? 'Skopírované ✓' : 'Kopírovať kód'}
                </button>
                {typeof navigator.share === 'function' && (
                  <button type="button" className="btn ghost" onClick={() => void shareGame()}>
                    Zdieľať
                  </button>
                )}
              </div>
              <p className="muted">⏱️ {durationLabel(state.durationSeconds)}</p>
              <p className="muted">
                {state.mode === 'guess' ? '🔍 Režim: Hádaj slovo' : '🎯 Režim: Klasika'}
              </p>
            </section>

            <section className="card">
              <h2>Pri stole ({state.players.length}/12)</h2>
              <ul className="players">
                {state.players.map((p) => (
                  <li key={p.id}>
                    <span>
                      {p.name}
                      {p.isHost && <span className="badge">Hostiteľ</span>}
                      {p.isMe && <span className="badge you">Ty</span>}
                      {p.isBot && <span className="badge test">Test</span>}
                    </span>
                    {state.me.isHost && !p.isMe && (
                      <>
                        {kickId === p.id ? (
                          <span className="row">
                            <button
                              type="button"
                              className="btn danger small"
                              onClick={() => {
                                if (!session) return
                                const s = session
                                const pid = p.id
                                setKickId(null)
                                void runAction(async () => {
                                  await game.kickPlayer(s.code, s.token, pid)
                                })
                              }}
                            >
                              Vyhodiť
                            </button>
                            <button type="button" className="btn ghost small" onClick={() => setKickId(null)}>
                              Zrušiť
                            </button>
                          </span>
                        ) : (
                          <button type="button" className="btn ghost small" onClick={() => setKickId(p.id)}>
                            Vyhodiť
                          </button>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
              {state.players.length === 2 && state.mode === 'classic' && (
                <p className="muted">
                  Hráte vo dvojici: lovíte jeden druhého — ale tajnú úlohu toho druhého
                  nepoznáte.
                </p>
              )}
              {state.mode === 'guess' && (
                <>
                  <p className="muted">
                    Režim Hádaj slovo: jeden z vás dostane slovo a ostatní ho budú hádať
                    za pomoci ústnych nápovedí.
                    {state.targetScore != null &&
                      ` Cieľ: ${state.targetScore} bodov — kto prvý dosiahne cieľ, vyhráva večer.`}
                  </p>
                  <p className="muted small">
                    <strong>Domáce pravidlá:</strong> opisujúci začne každé slovo tým,
                    že nahlas povie kategóriu — zviera, vec, jedlo, miesto alebo osoba.
                    Opisujúci smie výnimočne odpovedať „neviem", keď na otázku naozaj
                    nevie odpoveď.
                  </p>
                </>
              )}
            </section>

            {state.mode === 'classic' && (
              <CustomWordsPanel words={state.customWords} canAdd onAdd={addCustomWord} />
            )}

            {state.mode === 'guess' && state.me.isHost && state.players.filter((p) => p.isBot).length < 2 && (
              <button type="button" className="btn ghost big" disabled={acting} onClick={addTestPlayers}>
                🧪 Pridať testovacích hráčov (hrám sám)
              </button>
            )}

            {state.me.isHost ? (
              <button
                type="button"
                className="btn primary big"
                disabled={state.players.length < 2 || acting}
                onClick={() => {
                  if (!session) return
                  const s = session
                  void runAction(async () => {
                    await game.startGame(s.code, s.token)
                  })
                }}
              >
                Spustiť hru
              </button>
            ) : (
              <p className="center muted">Čaká sa, kým hostiteľ spustí hru…</p>
            )}
            {state.me.isHost && state.players.length < 2 && (
              <p className="center muted small">Na hru treba aspoň 2 hráčov.</p>
            )}
          </>
        )}

        {state && state.status === 'playing' && (
          <>
            {state.mode === 'guess' &&
              (state.guess ? (
                <GuessModePanel
                  guess={state.guess}
                  acting={acting}
                  isHost={state.me.isHost}
                  onBuzz={buzzToGuess}
                  onJudge={judgeGuess}
                  onNextWord={nextGuessWord}
                  onSwap={swapGuessWord}
                  onNextQuestion={nextQuestion}
                />
              ) : (
                <p className="center muted">Slovo sa práve rozdáva…</p>
              ))}
            {state.mode === 'guess' && state.me.isHost && state.guess && (
              <TestPanel
                guess={state.guess}
                acting={acting}
                onBotBuzz={simulateBotBuzz}
                onBotJudge={simulateBotJudge}
                onBotNextQuestion={simulateBotNextQuestion}
              />
            )}
            {state.mode === 'classic' && (
            <div className={`sticky-mission ${lastMinute ? 'pulse' : ''}`}>
              {state.myMission ? (
                <>
                  <div className="sticky-text">
                    <span className="sticky-label">🎯 Tvoj cieľ: </span>
                    <strong className={censored ? 'blurred' : ''}>{state.myMission.targetName}</strong>
                    {difficultyLabel(state.myMission.difficulty) && (
                      <span className="badge">{difficultyLabel(state.myMission.difficulty)}</span>
                    )}
                    {state.myMission.isCustom && <span className="badge custom">Vlastné slovo partie</span>}
                    <p className={`sticky-mission-text ${censored ? 'blurred' : ''}`}>
                      {state.myMission.text}
                    </p>
                  </div>
                  <div className="timer">
                    {state.endsAt ? (
                      expired ? (
                        <span>Čas vypršal — hra sa vyhodnocuje…</span>
                      ) : (
                        <span>⏱️ {fmtCountdown(remainingMs ?? 0)}</span>
                      )
                    ) : (
                      <span>♾️ Bez limitu</span>
                    )}
                  </div>
                </>
              ) : (
                <p className="muted">Tvoja úloha sa práve rozdáva…</p>
              )}
            </div>
            )}

            {state.mode === 'classic' &&
              state.incoming.map((inc) => (
              <section key={inc.missionId} className="card incoming-card">
                <h2>😱 Nachytal ťa?</h2>
                <p>
                  <strong>{inc.hunterName}</strong> tvrdí, že sa mu podarilo nachytať ťa.
                </p>
                <p className="mission-text">{inc.text}</p>
                <div className="row">
                  <button
                    type="button"
                    className="btn primary"
                    disabled={acting}
                    onClick={() => respond(inc.missionId, true)}
                  >
                    Áno, je to pravda
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    disabled={acting}
                    onClick={() => respond(inc.missionId, false)}
                  >
                    Nie, nestalo sa
                  </button>
                </div>
              </section>
            ))}

            {state.mode === 'classic' && (
            <section className="card dossier">
              <div className="dossier-head">
                <h2>🕵️ Tvoja tajná úloha</h2>
                <button
                  type="button"
                  className="icon-btn"
                  title={censored ? 'Zobraziť úlohu' : 'Skryť úlohu'}
                  onClick={() => setCensored((c) => !c)}
                >
                  {censored ? '🙈' : '👁️'}
                </button>
              </div>
              {state.myMission ? (
                <>
                  <p className="dossier-target">
                    Cieľ: <strong className={censored ? 'blurred' : ''}>{state.myMission.targetName}</strong>
                    {difficultyLabel(state.myMission.difficulty) && (
                      <span className="badge">{difficultyLabel(state.myMission.difficulty)}</span>
                    )}
                    {state.myMission.isCustom && (
                      <span className="badge custom">Vlastné slovo partie</span>
                    )}
                  </p>
                  <p className={`mission-text ${censored ? 'blurred' : ''}`}>{state.myMission.text}</p>
                  <p className="muted small">
                    {censored
                      ? 'Úloha je skrytá — ťukni na oko, aby si ju znova videl.'
                      : 'Nikomu ju neukazuj — ani cieľu!'}
                  </p>
                  {state.myMission.status === 'active' ? (
                    <button
                      type="button"
                      className="btn primary big"
                      disabled={acting}
                      onClick={() => {
                        if (!session) return
                        const s = session
                        void runAction(async () => {
                          await game.claimMission(s.code, s.token)
                        })
                      }}
                    >
                      🎉 Podarilo sa mi to!
                    </button>
                  ) : (
                    <div className="pending-box">
                      <p>
                        ⏳ Čaká sa na potvrdenie hráča <strong>{state.myMission.targetName}</strong>.
                      </p>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          if (!session) return
                          const s = session
                          void runAction(async () => {
                            await game.withdrawClaim(s.code, s.token)
                          })
                        }}
                      >
                        Zrušiť žiadosť o potvrdenie
                      </button>
                    </div>
                  )}
                  {!giveUpConfirm ? (
                    <button type="button" className="link-btn danger-text" onClick={() => setGiveUpConfirm(true)}>
                      Vzdať sa úlohy — cieľ dostane 1 bod
                    </button>
                  ) : (
                    <div className="giveup-box">
                      <p>
                        <strong>Naozaj sa vzdávaš?</strong> {state.myMission.targetName} dostane
                        1 bod a ty dostaneš novú úlohu.
                      </p>
                      <div className="row">
                        <button
                          type="button"
                          className="btn danger"
                          disabled={acting}
                          onClick={() => {
                            if (!session) return
                            const s = session
                            setGiveUpConfirm(false)
                            void runAction(async () => {
                              await game.giveUpMission(s.code, s.token)
                            })
                          }}
                        >
                          Áno, vzdať sa
                        </button>
                        <button type="button" className="btn ghost" onClick={() => setGiveUpConfirm(false)}>
                          Ešte to skúsim
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="muted">Tvoja úloha sa práve rozdáva…</p>
              )}
            </section>
            )}

            {state.mode === 'classic' && (
              <CustomWordsPanel words={state.customWords} canAdd onAdd={addCustomWord} />
            )}
            <Scoreboard players={state.players} title="🏆 Rebríček večera" hideStats={state.mode === 'guess'} />
            {state.mode === 'classic' && (
              <Feed feed={state.feed} showRound={state.round > 1} onReact={onReact} />
            )}

            {state.me.isHost && (
              <div className="card center">
                {!endConfirm ? (
                  <button type="button" className="btn danger" onClick={() => setEndConfirm(true)}>
                    Ukončiť hru a odhaliť výsledky
                  </button>
                ) : (
                  <div>
                    <p>
                      <strong>Naozaj ukončiť hru?</strong> Odhalia sa všetky úlohy a výsledky
                      večera.
                    </p>
                    <div className="row center-row">
                      <button
                        type="button"
                        className="btn danger"
                        disabled={acting}
                        onClick={() => {
                          if (!session) return
                          const s = session
                          setEndConfirm(false)
                          void runAction(async () => {
                            await game.endGame(s.code, s.token)
                          })
                        }}
                      >
                        Áno, ukončiť
                      </button>
                      <button type="button" className="btn ghost" onClick={() => setEndConfirm(false)}>
                        Ešte hrať
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {state && state.status === 'finished' && (
          <>
            <section className="card center reveal-card">
              <div className="stamp">ODHALENÉ</div>
              <h2>🎉 {winnersText(state)}</h2>
              {state.round > 1 && <p className="muted">To bola {state.round}. hra tohto večera…</p>}
            </section>

            {finishedGuessWinners && (
              <section className="card center winner-banner">
                <h2>
                  🏆 Víťaz večera: {finishedGuessWinners.names} — {finishedGuessWinners.points}{' '}
                  {bodWord(finishedGuessWinners.points)}!
                </h2>
                {state.targetScore != null && (
                  <p className="muted">Cieľ bol {state.targetScore} bodov.</p>
                )}
              </section>
            )}

            <Scoreboard players={state.players} title="🏆 Poradie kola" detailed hideStats={state.mode === 'guess'} />
            {state.round > 1 && (
              <Scoreboard players={state.players} title="🌟 Celkové poradie večera" byTotal hideStats={state.mode === 'guess'} />
            )}

            {state.mode === 'classic' && (
              <section className="card">
                <h2>📜 Ako to celé bolo</h2>
                <Feed feed={state.feed} showRound={state.round > 1} onReact={onReact} />
              </section>
            )}

            {state.me.isHost ? (
              <button
                type="button"
                className="btn primary big"
                disabled={acting}
                onClick={() => {
                  if (!session) return
                  const s = session
                  void runAction(async () => {
                    await game.rematch(s.code, s.token)
                  })
                }}
              >
                🔄 Hrať znova s tou istou partiou
              </button>
            ) : (
              <p className="center muted">
                Ak chcete hrať znova, hostiteľ môže rozdávať nové úlohy.
              </p>
            )}
          </>
        )}

        <p className="center">
          <button type="button" className="link-btn bug-link" onClick={openBugForm}>
            <span className="bug-emoji">🐞</span> Nahlásiť chybu alebo problém
          </button>
        </p>
      </main>
      {toast && <div className="toast">{toast}</div>}
      {bugModal}
    </div>
  )
}
