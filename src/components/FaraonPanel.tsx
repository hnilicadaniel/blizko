import { useEffect, useMemo, useRef, useState } from 'react'
import { shareGameResult } from '../lib/shareResult'
import type {
  FaraonCard,
  FaraonMoveView,
  FaraonRank,
  FaraonSuit,
  FaraonView,
  PlayerView,
} from '../lib/game'
import {
  playFaraonCard,
  playFaraonDefense,
  playFaraonDraw,
  playFaraonEso,
  playFaraonHornik,
  playFaraonSeven,
  playFinale,
  soundEnabled,
} from '../lib/sounds'
import './faraon.css'

/**
 * 👑 Faraón (25. 12. 2026, brožúra brozura-faraon).
 * Slovenský balíček kreslený v SVG (srdce/guľa/žaluď/zeleň), egyptská
 * téma lapis + zlato. Hrateľné karty sa NEzvýrazňujú (brožúra: nie) —
 * zdvihne sa len karta, ktorú si hráč sám vyberie ťuknutím.
 */

export const FARAON_SUIT_LABELS: Record<FaraonSuit, string> = {
  srdce: 'srdce',
  gula: 'guľa',
  zalud: 'žaluď',
  zelen: 'zeleň',
}
export const FARAON_RANK_LABELS: Record<FaraonRank, string> = {
  '7': 'sedma',
  '8': 'osma',
  '9': 'devina',
  '10': 'desina',
  dolnik: 'dolník',
  hornik: 'horník',
  kral: 'kráľ',
  eso: 'eso',
}
const RANK_SHORT: Record<FaraonRank, string> = {
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  dolnik: 'D',
  hornik: 'H',
  kral: 'K',
  eso: 'E',
}
const SUITS: FaraonSuit[] = ['srdce', 'gula', 'zalud', 'zelen']

export function faraonCardName(c: FaraonCard): string {
  return `${FARAON_SUIT_LABELS[c.suit]} ${FARAON_RANK_LABELS[c.rank]}`
}

const cardKey = (c: FaraonCard) => `${c.suit}:${c.rank}`

/** Znak farby slovenskej karty ako SVG (srdce ♥, guľa ●, žaluď, zeleň). */
export function FaraonSuitSvg({ suit, size = 44 }: { suit: FaraonSuit; size?: number }) {
  if (suit === 'srdce') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <radialGradient id="faraon-srdce-g" cx="35%" cy="25%" r="80%">
            <stop offset="0%" stopColor="#ff8a7a" />
            <stop offset="45%" stopColor="#e11d2e" />
            <stop offset="100%" stopColor="#8f1020" />
          </radialGradient>
        </defs>
        <path
          d="M50 90 C18 64 7 46 7 29 C7 14 19 5 32 5 C42 5 48 11 50 20 C52 11 58 5 68 5 C81 5 93 14 93 29 C93 46 82 64 50 90 Z"
          fill="url(#faraon-srdce-g)"
          stroke="#6d0d18"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <ellipse cx="31" cy="24" rx="11" ry="7" fill="#fff" opacity=".45" transform="rotate(-24 31 24)" />
      </svg>
    )
  }
  if (suit === 'gula') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <radialGradient id="faraon-gula-g" cx="32%" cy="26%" r="82%">
            <stop offset="0%" stopColor="#ffe1a8" />
            <stop offset="38%" stopColor="#f59e0b" />
            <stop offset="78%" stopColor="#d94f04" />
            <stop offset="100%" stopColor="#8a2d08" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill="url(#faraon-gula-g)" stroke="#6d2406" strokeWidth="4" />
        <path d="M18 67 Q50 48 82 67" fill="none" stroke="#fff7ed" strokeWidth="4" opacity=".55" />
        <path d="M50 9 Q34 50 50 91 M50 9 Q66 50 50 91" fill="none" stroke="#7c2d12" strokeWidth="3" opacity=".38" />
        <circle cx="34" cy="30" r="10" fill="#fff" opacity=".72" />
      </svg>
    )
  }
  if (suit === 'zalud') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id="faraon-zalud-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e7b873" />
            <stop offset="55%" stopColor="#b97832" />
            <stop offset="100%" stopColor="#7c4517" />
          </linearGradient>
        </defs>
        <path d="M52 4 q7 9 -2 17" stroke="#4a2b10" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M17 35 Q50 12 83 35 Q80 55 64 56 L36 56 Q20 55 17 35 Z" fill="#6b3f18" stroke="#3f240d" strokeWidth="4" strokeLinejoin="round" />
        <path d="M25 36 Q50 24 75 36 M29 47 Q50 38 71 47" stroke="#d6a65c" strokeWidth="3" fill="none" opacity=".8" />
        <path d="M33 56 L67 56 Q66 84 50 96 Q34 84 33 56 Z" fill="url(#faraon-zalud-g)" stroke="#4a2b10" strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="42" cy="70" rx="6" ry="12" fill="#fff" opacity=".28" transform="rotate(12 42 70)" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="faraon-zelen-g" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#166534" />
          <stop offset="55%" stopColor="#22a447" />
          <stop offset="100%" stopColor="#86efac" />
        </linearGradient>
      </defs>
      <path
        d="M88 8 C48 12 20 36 14 76 C12 89 18 94 29 91 C65 81 88 54 88 8 Z"
        fill="url(#faraon-zelen-g)"
        stroke="#0f3d22"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M20 88 C38 58 58 34 84 14" stroke="#0f3d22" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M38 62 Q52 60 63 48 M31 74 Q47 73 59 61 M50 45 Q63 42 72 31" stroke="#dcfce7" strokeWidth="3" fill="none" opacity=".65" strokeLinecap="round" />
    </svg>
  )
}

const SUIT_ACCENT: Record<FaraonSuit, string> = {
  srdce: '#c9182b',
  gula: '#d95d06',
  zalud: '#7c4517',
  zelen: '#178a43',
}

/** Rozloženie znakov na číselných kartách 7–10 ako na skutočných kartách. */
const PIP_LAYOUTS: Record<string, [number, number][]> = {
  '7': [[28, 18], [72, 18], [50, 34], [28, 50], [72, 50], [28, 82], [72, 82]],
  '8': [[28, 16], [72, 16], [28, 39], [72, 39], [28, 61], [72, 61], [28, 84], [72, 84]],
  '9': [[28, 15], [72, 15], [28, 38], [72, 38], [50, 50], [28, 62], [72, 62], [28, 85], [72, 85]],
  '10': [[28, 14], [72, 14], [50, 27], [28, 40], [72, 40], [28, 60], [72, 60], [50, 73], [28, 86], [72, 86]],
}

/** Portrét dolníka, horníka a kráľa v egyptskom zlatom ráme. */
function FaraonFaceArt({ card, big }: { card: FaraonCard; big?: boolean }) {
  const accent = SUIT_ACCENT[card.suit]
  const isKing = card.rank === 'kral'
  const isHornik = card.rank === 'hornik'
  return (
    <svg
      className="faraon-face-art"
      width={big ? 72 : 54}
      height={big ? 86 : 64}
      viewBox="0 0 100 118"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`faraon-robe-${card.suit}-${card.rank}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
      </defs>
      <path d="M18 116 Q22 78 50 72 Q78 78 82 116 Z" fill={`url(#faraon-robe-${card.suit}-${card.rank})`} stroke="#7c4a03" strokeWidth="3" />
      <path d="M35 82 L50 104 L65 82 L58 76 L50 88 L42 76 Z" fill="#f5c542" opacity=".92" />
      <circle cx="50" cy="49" r="24" fill="#f2c79b" stroke="#8a5a2b" strokeWidth="3" />
      <path d="M34 43 Q50 30 66 43 Q64 60 50 68 Q36 60 34 43Z" fill="#f7d7b5" opacity=".65" />
      <circle cx="41" cy="49" r="3" fill="#1f2937" />
      <circle cx="59" cy="49" r="3" fill="#1f2937" />
      <path d="M42 62 Q50 67 58 62" fill="none" stroke="#8a3b12" strokeWidth="3" strokeLinecap="round" />
      {isKing ? (
        <>
          <path d="M25 34 L32 12 L43 28 L50 8 L57 28 L68 12 L75 34 Q50 42 25 34Z" fill="#f5c542" stroke="#92400e" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="50" cy="29" r="5" fill={accent} stroke="#fff7ed" strokeWidth="2" />
          <path d="M34 68 Q50 78 66 68 L62 82 Q50 88 38 82Z" fill="#e5e7eb" opacity=".9" />
        </>
      ) : isHornik ? (
        <>
          <path d="M25 38 Q28 12 50 10 Q72 12 75 38 Q50 29 25 38Z" fill="#1d4ed8" stroke="#f5c542" strokeWidth="4" strokeLinejoin="round" />
          <path d="M50 10 Q62 -4 78 3 Q67 14 55 17Z" fill="#e11d48" stroke="#881337" strokeWidth="2" />
          <path d="M50 10 Q39 -5 23 2 Q34 14 46 17Z" fill="#22a447" stroke="#14532d" strokeWidth="2" />
          <circle cx="50" cy="27" r="6" fill="#f5c542" stroke="#92400e" strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M26 38 Q31 15 50 14 Q69 15 74 38 Q50 30 26 38Z" fill={accent} stroke="#7c4a03" strokeWidth="3" strokeLinejoin="round" />
          <path d="M28 36 Q50 28 72 36" fill="none" stroke="#f5c542" strokeWidth="5" strokeLinecap="round" />
          <circle cx="50" cy="24" r="5" fill="#f5c542" stroke="#92400e" strokeWidth="2" />
        </>
      )}
    </svg>
  )
}

function PlayingCard({
  card,
  selected,
  onTap,
  big,
  dealIndex,
}: {
  card: FaraonCard
  selected?: boolean
  onTap?: () => void
  big?: boolean
  dealIndex?: number
}) {
  const cls = [
    'faraon-card',
    `faraon-card-suit-${card.suit}`,
    `faraon-card-rank-${card.rank}`,
    big ? 'faraon-card-big' : '',
    selected ? 'faraon-card-selected' : '',
    card.rank === 'hornik' ? 'faraon-card-hornik' : '',
    card.suit === 'zelen' && card.rank === 'dolnik' ? 'faraon-card-defense' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const pips = PIP_LAYOUTS[card.rank]
  const inner = (
    <>
      <span className="faraon-card-frame" aria-hidden="true" />
      <span className="faraon-card-corner">
        <strong>{RANK_SHORT[card.rank]}</strong>
        <FaraonSuitSvg suit={card.suit} size={big ? 20 : 15} />
      </span>
      {pips ? (
        <span className="faraon-card-pips" aria-hidden="true">
          {pips.map(([x, y], i) => (
            <span
              key={i}
              className="faraon-card-pip"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <FaraonSuitSvg suit={card.suit} size={big ? 25 : 19} />
            </span>
          ))}
        </span>
      ) : card.rank === 'eso' ? (
        <span className="faraon-card-center faraon-card-eso-art">
          <span className="faraon-eso-rays" aria-hidden="true" />
          <FaraonSuitSvg suit={card.suit} size={big ? 68 : 50} />
          <span className="faraon-card-rank">eso</span>
        </span>
      ) : (
        <span className="faraon-card-center faraon-card-face">
          <FaraonFaceArt card={card} big={big} />
          <span className="faraon-card-rank">{FARAON_RANK_LABELS[card.rank]}</span>
          {card.rank === 'hornik' && (
            <span className="faraon-hornik-suits" aria-hidden="true">
              {SUITS.map((suit) => (
                <FaraonSuitSvg key={suit} suit={suit} size={big ? 15 : 12} />
              ))}
            </span>
          )}
          {card.suit === 'zelen' && card.rank === 'dolnik' && (
            <span className="faraon-card-shield" aria-hidden="true">🛡️</span>
          )}
        </span>
      )}
      <span className="faraon-card-corner faraon-card-corner-br">
        <strong>{RANK_SHORT[card.rank]}</strong>
        <FaraonSuitSvg suit={card.suit} size={big ? 20 : 15} />
      </span>
    </>
  )
  const style =
    dealIndex != null ? { animationDelay: `${dealIndex * 0.09}s` } : undefined
  if (!onTap) {
    return (
      <div className={cls} style={style} aria-label={faraonCardName(card)}>
        {inner}
      </div>
    )
  }
  return (
    <button
      type="button"
      className={cls}
      style={style}
      aria-pressed={!!selected}
      aria-label={`${faraonCardName(card)}${selected ? ', vybraná' : ''}`}
      onClick={onTap}
    >
      {inner}
    </button>
  )
}

function moveText(m: FaraonMoveView): string {
  const who = m.mine ? 'Ty' : m.name
  switch (m.kind) {
    case 'play': {
      const cards = m.cards.map(faraonCardName).join(' + ')
      const suit = m.chosenSuit
        ? ` a určil farbu pre ďalšieho hráča: ${FARAON_SUIT_LABELS[m.chosenSuit]}`
        : ''
      const pending =
        m.pendingCount && m.cards[0]?.rank === '7'
          ? ` — ďalší berie ${m.pendingCount}!`
          : m.cards[0]?.rank === 'eso' && m.skippedNames?.length
            ? ` — ❄️ stoja: ${m.skippedNames.join(', ')}!`
            : ''
      return `${who} ${m.mine ? 'si položil' : 'položil'} ${cards}${suit}${pending}`
    }
    case 'defense':
      return `🛡️ ${who} ${m.mine ? 'si sa ubránil' : 'sa ubránil'} zeleným dolníkom — trest padá!`
    case 'return':
      return `❤️ ${who} ${m.mine ? 'si vrátil' : 'vrátil'} červenou sedmou hráča ${m.returnedName ?? ''} do hry — berie si ${m.drew ?? 3} karty!`
    case 'draw':
      return `${who} ${m.mine ? 'si potiahol' : 'potiahol'} kartu`
    case 'penalty':
      return `${who} ${m.mine ? 'berieš' : 'berie'} ${m.drew ?? m.pendingCount ?? 0} kariet za sedmu`
    case 'stand':
      return `❄️ Stoja: ${(m.skippedNames?.length ? m.skippedNames : [who]).join(', ')}`
    case 'leave':
      return `${who} odišiel z hry`
  }
}

/**
 * Jemná egyptská hudba: WebAudio loop v hijaz stupnici (D Eb F# G A Bb C),
 * tiché brnkanie + hlboký tón. Vypínateľná tlačidlom v paneli.
 */
function useFaraonMusic(on: boolean): void {
  useEffect(() => {
    if (!on || !soundEnabled()) return
    let ctx: AudioContext | null = null
    let timer: number | null = null
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new AC()
    } catch {
      return
    }
    const master = ctx.createGain()
    master.gain.value = 0.05
    master.connect(ctx.destination)
    // Hijaz na D: D4 Eb4 F#4 G4 A4 Bb4 C5 D5 — pomalá melódia tam a späť.
    const scale = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33]
    const melody = [0, 2, 3, 2, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 2]
    let step = 0
    const pluck = (freq: number, at: number, gain: number, dur: number) => {
      if (!ctx) return
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.value = freq
      g.gain.setValueAtTime(0, at)
      g.gain.linearRampToValueAtTime(gain, at + 0.03)
      g.gain.exponentialRampToValueAtTime(0.001, at + dur)
      osc.connect(g)
      g.connect(master)
      osc.start(at)
      osc.stop(at + dur + 0.05)
    }
    const tick = () => {
      if (!ctx) return
      if (ctx.state !== 'running') void ctx.resume()
      const t = ctx.currentTime + 0.05
      pluck(scale[melody[step % melody.length]], t, 0.5, 1.1)
      if (step % 8 === 0) pluck(73.42, t, 0.55, 3.4) // hlboké D
      if (step % 8 === 4) pluck(110.0, t, 0.35, 2.6) // A
      step++
    }
    tick()
    timer = window.setInterval(tick, 620)
    return () => {
      if (timer) window.clearInterval(timer)
      if (ctx) void ctx.close().catch(() => undefined)
    }
  }, [on])
}

const MUSIC_KEY = 'blizko-faraon-music-v1'

export function FaraonPanel({
  view,
  players,
  myId,
  acting,
  isHost,
  onPlay,
  onDraw,
  onAccept,
  onNext,
  onRematch,
}: {
  view: FaraonView
  players: PlayerView[]
  myId: string
  acting: boolean
  isHost: boolean
  onPlay: (cards: FaraonCard[], chosenSuit: FaraonSuit | null) => Promise<string | null>
  onDraw: () => Promise<string | null>
  onAccept: () => Promise<string | null>
  onNext: () => void
  onRematch: () => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  const [pickingSuit, setPickingSuit] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shareNote, setShareNote] = useState<string | null>(null)
  const [effect, setEffect] = useState<'shake' | 'freeze' | 'suit' | null>(null)
  const [musicOn, setMusicOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MUSIC_KEY) !== 'off'
    } catch {
      return true
    }
  })
  useFaraonMusic(musicOn && view.phase !== 'finished')

  const handKeys = useMemo(() => view.myHand.map(cardKey).join(','), [view.myHand])
  // Po zmene ruky (ťah prebehol) výber zruš.
  useEffect(() => {
    setSelected([])
    setPickingSuit(false)
  }, [handKeys])

  // Poradie označenia zachováme; server si sediacu kartu pri viacerých
  // kartách rovnakej hodnoty presunie dopredu, takže na ňom nezáleží.
  const selectedCards = selected
    .map((k) => view.myHand.find((c) => cardKey(c) === k))
    .filter((c): c is FaraonCard => !!c)
  const toggleCard = (card: FaraonCard) => {
    if (!view.myTurn || acting) return
    setError(null)
    setPickingSuit(false)
    setSelected((prev) => {
      const k = cardKey(card)
      if (prev.includes(k)) return prev.filter((x) => x !== k)
      // Naraz len karty rovnakej hodnoty — iná hodnota výber nahradí.
      const sameRank = view.myHand
        .filter((c) => prev.includes(cardKey(c)))
        .every((c) => c.rank === card.rank)
      return sameRank && prev.length > 0 ? [...prev, k] : [k]
    })
  }

  const doPlay = async (chosenSuit: FaraonSuit | null) => {
    const err = await onPlay(selectedCards, chosenSuit)
    if (err) setError(err)
    else {
      setSelected([])
      setPickingSuit(false)
    }
  }
  const playClicked = () => {
    if (selectedCards.length === 0) return
    const isHornik = selectedCards[0].rank === 'hornik'
    const isLast = selectedCards.length === view.myHand.length
    if (isHornik && !isLast) setPickingSuit(true)
    else void doPlay(null)
  }

  // Efekty, zvuky a vibrácie podľa posledného ťahu.
  const lastMove = view.lastMoves[view.lastMoves.length - 1]
  const seenSeqRef = useRef<number | null>(null)
  const wasMyTurnRef = useRef(view.myTurn)
  useEffect(() => {
    if (seenSeqRef.current === null) {
      seenSeqRef.current = lastMove?.seq ?? 0
      return
    }
    if (!lastMove || lastMove.seq === seenSeqRef.current) return
    seenSeqRef.current = lastMove.seq
    if (lastMove.kind === 'play' && lastMove.cards[0]?.rank === '7') {
      setEffect('shake')
      playFaraonSeven()
    } else if (lastMove.kind === 'play' && lastMove.cards[0]?.rank === 'eso') {
      setEffect('freeze')
      playFaraonEso()
    } else if (lastMove.kind === 'play' && lastMove.cards[0]?.rank === 'hornik') {
      setEffect('suit')
      playFaraonHornik()
    } else if (lastMove.kind === 'defense') {
      playFaraonDefense()
    } else if (lastMove.kind === 'draw' || lastMove.kind === 'penalty') {
      playFaraonDraw()
    } else if (lastMove.kind === 'play') {
      playFaraonCard()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastMove?.seq])
  useEffect(() => {
    if (!effect) return
    const t = window.setTimeout(() => setEffect(null), 900)
    return () => window.clearTimeout(t)
  }, [effect])
  useEffect(() => {
    if (view.myTurn && !wasMyTurnRef.current) {
      // Vibrácia pri ťahu; pri treste/státí silnejšia.
      try {
        navigator.vibrate?.(view.pendingForMe ? [90, 60, 90, 60, 160] : 70)
      } catch {
        /* ignore */
      }
    }
    wasMyTurnRef.current = view.myTurn
  }, [view.myTurn, view.pendingForMe])
  const finishedRef = useRef(false)
  useEffect(() => {
    if (view.phase === 'finished' && !finishedRef.current) {
      finishedRef.current = true
      playFinale()
    }
    if (view.phase !== 'finished') finishedRef.current = false
  }, [view.phase])

  const toggleMusic = () => {
    setMusicOn((prev) => {
      const next = !prev
      try {
        localStorage.setItem(MUSIC_KEY, next ? 'on' : 'off')
      } catch {
        /* ignore */
      }
      return next
    })
  }

  const shareResult = async () => {
    const r = await shareGameResult({
      title: '👑 Faraón',
      subtitle: view.winnerNames.length
        ? `Vyhráva ${view.winnerNames.join(' a ')}!`
        : 'Koniec hry!',
      lines: view.eveningStats.map(
        (s2, i) => `${i + 1}. ${s2.name} — ${s2.roundWins}× víťaz kola`,
      ),
      bg: ['#1e3a8a', '#0b1026'],
      fileName: 'faraon-vysledky.png',
    })
    setShareNote(
      r === 'downloaded'
        ? 'Obrázok stiahnutý a text skopírovaný ✓'
        : r === 'copied'
          ? 'Text výsledku skopírovaný ✓'
          : null,
    )
  }

  const turnSeat = view.seats.find((s2) => s2.isTurn)
  const superlative = (
    label: string,
    pick: (s2: FaraonView['eveningStats'][number]) => number,
    unit: string,
  ) => {
    const best = [...view.eveningStats].sort((a, b) => pick(b) - pick(a))[0]
    if (!best || pick(best) <= 0) return null
    return (
      <li key={label}>
        <span>{label}</span>
        <strong>
          {best.name} ({pick(best)} {unit})
        </strong>
      </li>
    )
  }

  return (
    <section
      className={`card faraon-panel${effect ? ` faraon-effect-${effect}` : ''}${
        view.activeSuit ? ` faraon-suit-${view.activeSuit}` : ''
      }`}
    >
      <div className="faraon-head">
        <p className="muted">
          👑 Faraón · kolo {view.round}
          {view.decisive ? ' (rozhodujúce!)' : `/${view.totalRounds}`}
          {view.solo ? ' · sólo proti botom' : ''}
        </p>
        <button
          type="button"
          className="btn ghost small"
          aria-pressed={musicOn}
          onClick={toggleMusic}
          title={musicOn ? 'Vypnúť egyptskú hudbu' : 'Zapnúť egyptskú hudbu'}
        >
          {musicOn ? '🎵 Hudba' : '🔇 Hudba'}
        </button>
      </div>

      {/* Hráči pri stole: len počty kariet, ruky ostatných sú tajné. */}
      <div className="faraon-seats" aria-label="Hráči pri stole">
        {view.seats.map((seat) => (
          <div
            key={seat.id}
            className={`faraon-seat${seat.isTurn ? ' faraon-seat-turn' : ''}${
              seat.id === myId ? ' faraon-seat-me' : ''
            }`}
          >
            <span className="faraon-seat-name">
              {seat.name}
              {seat.id === myId ? ' (ty)' : ''}
            </span>
            <span className="faraon-seat-cards" aria-label={`${seat.cardCount} kariet`}>
              🂠 ×{seat.cardCount}
            </span>
            <span className="faraon-seat-meta">
              {seat.roundWins > 0 && <>👑×{seat.roundWins} </>}
              {seat.isDealer && 'rozdáva'}
              {seat.isFinished && view.phase === 'playing' && ' · skončil/a ❤️?'}
              {seat.isTurn && view.phase === 'playing' && ' · na ťahu'}
            </span>
          </div>
        ))}
      </div>

      {(view.phase === 'playing' || view.phase === 'roundEnd') && view.topCard && (
        <div className="faraon-table">
          <div className="faraon-deck" aria-label={`Balíček: ${view.deckCount} kariet`}>
            <div className="faraon-card-back" aria-hidden="true">
              <span>▲</span>
            </div>
            <span className="muted small">{view.deckCount}</span>
          </div>
          <div className="faraon-pile">
            <PlayingCard card={view.topCard} big />
            {view.activeSuit && view.activeSuit !== view.topCard.suit && (
              <span className="faraon-active-suit">
                ďalší hráč hrá farbu <FaraonSuitSvg suit={view.activeSuit} size={18} />{' '}
                {FARAON_SUIT_LABELS[view.activeSuit]}
              </span>
            )}
          </div>
        </div>
      )}

      {view.phase === 'playing' && (
        <>
          {view.finishedName && (
            <p className="faraon-pending" role="alert">
              ❤️ {view.finishedName} skončil/a bez kariet — červená (srdcová) sedma ho/ju
              ešte môže vrátiť do hry, berie si potom 3 karty. Zostáva{' '}
              {view.returnTurnsLeft ?? 0}{' '}
              {(view.returnTurnsLeft ?? 0) === 1 ? 'ťah' : 'ťahy'}.
            </p>
          )}
          {view.pending && (
            <p className="faraon-pending" role="alert">
              {view.pending.kind === 'seven'
                ? `⚠️ Sedmový trest +${view.pending.count} — ${
                    view.pendingForMe
                      ? 'polož sedmu, zeleného dolníka 🛡️, alebo ber karty!'
                      : `čaká na hráča ${turnSeat?.name ?? ''}`
                  }`
                : `❄️ Eso — ${
                    view.pendingForMe
                      ? 'polož ďalšie eso, alebo stojíš!'
                      : `${turnSeat?.name ?? ''} stojí`
                  }`}
            </p>
          )}
          <p className="faraon-turn-note" aria-live="polite">
            {view.myTurn
              ? view.pendingForMe
                ? 'Si na ťahu — vyrieš trest/státie.'
                : 'Si na ťahu! Polož kartu rovnakej farby alebo hodnoty, viac kariet rovnakej hodnoty naraz, alebo potiahni.'
              : view.inRound
                ? `Na ťahu je ${turnSeat?.name ?? '…'}.`
                : 'Do tohto kola už nezasiahneš — zapojíš sa od ďalšieho kola.'}
          </p>

          {view.inRound && (
            <>
              <div className="faraon-hand" aria-label="Tvoje karty">
                {view.myHand.map((card, i) => (
                  <PlayingCard
                    key={cardKey(card)}
                    card={card}
                    dealIndex={i}
                    selected={selected.includes(cardKey(card))}
                    onTap={view.myTurn ? () => toggleCard(card) : undefined}
                  />
                ))}
                {view.myHand.length === 0 && <p className="muted">Žiadne karty 🎉</p>}
              </div>

              {pickingSuit ? (
                <div className="faraon-suit-picker" role="group" aria-label="Vyber novú farbu">
                  <p className="faraon-suit-picker-title">🎭 Ty určuješ farbu pre ďalšieho hráča</p><p className="muted">Horník mení farbu — vyber, aká farba bude platiť:</p>
                  <div className="row center-row">
                    {SUITS.map((suit) => (
                      <button
                        key={suit}
                        type="button"
                        className="btn faraon-suit-btn"
                        disabled={acting}
                        onClick={() => void doPlay(suit)}
                      >
                        <FaraonSuitSvg suit={suit} size={30} />
                        {FARAON_SUIT_LABELS[suit]}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="btn ghost"
                      disabled={acting}
                      onClick={() => setPickingSuit(false)}
                    >
                      Späť
                    </button>
                  </div>
                </div>
              ) : (
                view.myTurn && (
                  <div className="row center-row faraon-actions">
                    <button
                      type="button"
                      className="btn primary big"
                      disabled={acting || selectedCards.length === 0}
                      onClick={playClicked}
                    >
                      Položiť{selectedCards.length > 1 ? ` ${selectedCards.length} karty` : ' kartu'}
                    </button>
                    {!view.pendingForMe && (
                      <button
                        type="button"
                        className="btn big"
                        disabled={acting}
                        onClick={() => {
                          void onDraw().then((err) => setError(err))
                        }}
                      >
                        🂠 Ťahať kartu
                      </button>
                    )}
                    {view.pendingForMe && (
                      <button
                        type="button"
                        className="btn danger big"
                        disabled={acting}
                        onClick={() => {
                          void onAccept().then((err) => setError(err))
                        }}
                      >
                        {view.pending?.kind === 'seven'
                          ? `Beriem +${view.pending.count} kariet`
                          : '❄️ Stojím'}
                      </button>
                    )}
                  </div>
                )
              )}
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
            </>
          )}
        </>
      )}

      {view.lastMoves.length > 0 && view.phase !== 'finished' && (
        <ul className="faraon-moves" aria-label="Posledné ťahy">
          {[...view.lastMoves].slice(-6).reverse().map((m) => (
            <li key={m.seq} className={m.mine ? 'faraon-move-mine' : ''}>
              {moveText(m)}
            </li>
          ))}
        </ul>
      )}

      {view.phase === 'roundEnd' && (
        <>
          <h2>
            🏆 Kolo {view.round} vyhráva {view.roundWinnerName ?? '—'}!
          </h2>
          {view.decisive && (
            <p className="muted">
              Remíza na víťazstvá kôl — nasleduje rozhodujúce kolo, kým nebude víťaz.
            </p>
          )}
          <ul className="players">
            {view.eveningStats.map((s2) => (
              <li key={s2.name}>
                <span>{s2.name}</span>
                <strong>👑 {s2.roundWins}× víťaz kola</strong>
              </li>
            ))}
          </ul>
          {isHost ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
              {view.decisive ? '⚔️ Rozhodujúce kolo' : '➡️ Ďalšie kolo'}
            </button>
          ) : (
            <p className="muted">Čaká sa na hostiteľa…</p>
          )}
        </>
      )}

      {view.phase === 'finished' && (
        <>
          <div className="faraon-confetti" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: `${(i * 41) % 100}%`,
                  animationDelay: `${(i % 8) * 0.18}s`,
                  background: ['#f5c542', '#1d4ed8', '#f8fafc', '#38bdf8'][i % 4],
                }}
              />
            ))}
          </div>
          <h2>
            👑{' '}
            {view.winnerNames.length
              ? `Faraónom večera je ${view.winnerNames.join(' a ')}!`
              : 'Koniec hry!'}
          </h2>
          <ul className="players">
            {view.eveningStats.map((s2, i) => (
              <li key={s2.name}>
                <span>
                  {i === 0 ? '👑' : `${i + 1}.`} {s2.name}
                </span>
                <strong>{s2.roundWins}× víťaz kola</strong>
              </li>
            ))}
          </ul>
          <h3>📊 Štatistiky večera</h3>
          <ul className="players">
            {superlative('🃏 Najviac sedmiel', (s2) => s2.sevens, 'sedmiel')}
            {superlative('💥 Najväčší prijatý trest', (s2) => s2.biggestPenalty, 'kariet')}
            {superlative('🎭 Najviac horníkov', (s2) => s2.horniks, 'horníkov')}
            {view.fastestRound && (
              <li>
                <span>⚡ Najrýchlejšie kolo</span>
                <strong>
                  {view.fastestRound.name} ({view.fastestRound.seconds} s)
                </strong>
              </li>
            )}
          </ul>
          <button type="button" className="btn big" onClick={() => void shareResult()}>
            📤 Zdieľať výsledok
          </button>
          {shareNote && <p className="muted small">{shareNote}</p>}
          {isHost && (
            <button type="button" className="btn primary big" disabled={acting} onClick={onRematch}>
              🔁 Ešte raz
            </button>
          )}
          {!isHost && players.length > 1 && (
            <p className="muted">Odveta je na hostiteľovi.</p>
          )}
        </>
      )}

      <details className="faraon-rules">
        <summary>📖 Pravidlá Faraóna</summary>
        <ul>
          <li>Každý dostane 5 kariet, začína hráč po rozdávajúcom.</li>
          <li>Prikľadá sa rovnaká farba alebo hodnota; viac kariet rovnakej hodnoty naraz ide tiež.</li>
          <li>Keď nemáš hrateľnú kartu, potiahneš 1 a ťah končí.</li>
          <li><strong>Sedma</strong> — ďalší berie 3 karty a nehrá. Sedmy sa reťazia (3/6/9…). Obrana: <strong>zelený dolník</strong> 🛡️ trest celý zruší.</li>
          <li><strong>Červená (srdcová) sedma</strong> ❤️ vracia do hry hráča, ktorý skončil v poslednom kole — kým ostatní nemali všetci svoj ťah. Ide vtedy na čokoľvek a vrátený hráč si berie 3 karty.</li>
          <li><strong>Eso</strong> — každé eso zastaví iného hráča po tebe: 1 eso = stojí ďalší, 2 esá = stoja dvaja, 3 esá = traja. Nikto nestojí viackrát.</li>
          <li><strong>Horník</strong> je divoký — položí sa na čokoľvek a ten, čo ho položí, určuje farbu pre ďalšieho hráča.</li>
          <li>Kolo vyhráva prvý bez kariet. Po zvolenom počte kôl vyhráva najviac víťazstiev kôl; pri remíze rozhodujúce kolo.</li>
        </ul>
      </details>
    </section>
  )
}
