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
 * Tradičný slovenský balíček kreslený vlastným SVG (srdce/guľa ako
 * zvonček/žaluď/zeleň, ľudové postavy, rímske čísla), egyptská téma
 * lapis + zlato okolo stola. Hrateľné karty sa NEzvýrazňujú —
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
  '7': 'VII',
  '8': 'VIII',
  '9': 'IX',
  '10': 'X',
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

/** Slovenské skloňovanie po číslovke: 1 karta, 2–4 karty, 0 a 5+ kariet. */
function plural(n: number, one: string, few: string, many: string): string {
  return n === 1 ? one : n >= 2 && n <= 4 ? few : many
}
const cardsWord = (n: number) => plural(n, 'karta', 'karty', 'kariet')
const cardsAcc = (n: number) => plural(n, 'kartu', 'karty', 'kariet')
const sevensWord = (n: number) => plural(n, 'sedmička', 'sedmičky', 'sedmičiek')
const horniksWord = (n: number) => plural(n, 'horník', 'horníky', 'horníkov')
const winsWord = (n: number) =>
  `${n} ${plural(n, 'víťazstvo', 'víťazstvá', 'víťazstiev')} v ${n === 1 ? 'kole' : 'kolách'}`
const lossesWord = (n: number) => `${n} ${plural(n, 'prehra', 'prehry', 'prehier')}`

/** Znak tradičnej slovenskej karty ako vlastné SVG. */
export function FaraonSuitSvg({ suit, size = 44 }: { suit: FaraonSuit; size?: number }) {
  if (suit === 'srdce') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 92 C16 66 6 47 7 29 C8 13 20 4 33 5 C43 6 49 12 50 21 C51 12 57 6 67 5 C80 4 92 13 93 29 C94 47 84 66 50 92 Z" fill="#d92323" stroke="#5f0d12" strokeWidth="4" strokeLinejoin="round" />
        <path d="M50 21 C46 38 46 62 50 88 C38 72 22 55 15 38 C25 48 39 50 50 42 C61 50 75 48 85 38 C78 55 62 72 50 88" fill="#b30f1d" opacity=".55" />
        <ellipse cx="30" cy="23" rx="11" ry="6" fill="#fff" opacity=".5" transform="rotate(-24 30 23)" />
      </svg>
    )
  }
  if (suit === 'gula') {
    // Guľa ako jasný zvonček: zlaté telo, červený pás, srdce zvona
    // dole a očko hore — bez zelenej bázy, aby sa nemýlila so žaluďom.
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="10" r="7" fill="none" stroke="#5f3b08" strokeWidth="5" />
        <path d="M50 15 C34 15 27 30 27 48 C27 60 22 68 14 74 L86 74 C78 68 73 60 73 48 C73 30 66 15 50 15 Z" fill="#f7c948" stroke="#5f3b08" strokeWidth="4" strokeLinejoin="round" />
        <path d="M50 15 C66 15 73 30 73 48 C73 60 78 68 86 74 L50 74 Z" fill="#e8a317" opacity=".75" />
        <path d="M28 52 Q50 60 72 52 L76 64 Q50 72 24 64 Z" fill="#d92323" stroke="#7a1010" strokeWidth="3" strokeLinejoin="round" />
        <path d="M14 74 L86 74 L90 84 Q50 92 10 84 Z" fill="#f2b705" stroke="#5f3b08" strokeWidth="4" strokeLinejoin="round" />
        <path d="M38 24 C33 33 32 43 33 52" stroke="#fff7d6" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".9" />
        <line x1="50" y1="84" x2="50" y2="90" stroke="#5f3b08" strokeWidth="4" strokeLinecap="round" />
        <circle cx="50" cy="94" r="6" fill="#d92323" stroke="#7a1010" strokeWidth="3" />
      </svg>
    )
  }
  if (suit === 'zalud') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <path d="M53 3 q8 9 -1 18" stroke="#3f240d" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M14 38 Q50 12 86 38 Q83 60 64 61 L36 61 Q17 60 14 38 Z" fill="#6b3f18" stroke="#33200c" strokeWidth="4" strokeLinejoin="round" />
        <path d="M24 39 Q50 25 76 39 M28 51 Q50 40 72 51 M38 28 L34 58 M50 24 L50 60 M62 28 L66 58" stroke="#d6a65c" strokeWidth="3" fill="none" opacity=".75" />
        <path d="M32 61 L68 61 Q67 86 50 97 Q33 86 32 61 Z" fill="#c98a3d" stroke="#4a2b10" strokeWidth="4" strokeLinejoin="round" />
        <path d="M50 61 L50 94" stroke="#8a5a20" strokeWidth="3" opacity=".55" />
        <ellipse cx="41" cy="74" rx="5" ry="11" fill="#fff" opacity=".3" transform="rotate(10 41 74)" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 4 C78 20 88 48 76 72 C66 91 50 98 50 98 C50 98 34 91 24 72 C12 48 22 20 50 4 Z" fill="#1d9e4b" stroke="#0b3d24" strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 10 L50 94" stroke="#0b3d24" strokeWidth="4" strokeLinecap="round" />
      <path d="M50 28 Q34 24 26 36 M50 28 Q66 24 74 36 M50 50 Q32 47 24 60 M50 50 Q68 47 76 60 M50 72 Q38 70 31 79 M50 72 Q62 70 69 79" stroke="#bbf7c9" strokeWidth="3" fill="none" opacity=".75" strokeLinecap="round" />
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

/** Ľudová postava dolníka, horníka a kráľa — vlastná kresba v SVG. */
function FaraonFaceArt({ card, big }: { card: FaraonCard; big?: boolean }) {
  const accent = SUIT_ACCENT[card.suit]
  const isKing = card.rank === 'kral'
  const isHornik = card.rank === 'hornik'
  const coat = isKing ? '#8f1d2c' : isHornik ? '#1d5c38' : '#2456a6'
  const trim = '#f2c14e'
  return (
    <svg className="faraon-face-art" width={big ? 76 : 58} height={big ? 104 : 80} viewBox="0 0 100 136" aria-hidden="true">
      {/* Krajina za postavou */}
      <rect x="3" y="3" width="94" height="130" rx="7" fill="#f7ead0" />
      <circle cx="79" cy="20" r="9" fill="#f7c948" stroke="#b45309" strokeWidth="2" />
      <path d="M3 58 L28 34 L45 52 L62 30 L97 58 L97 133 L3 133 Z" fill="#b9d6a5" />
      <path d="M3 82 Q30 70 55 82 T97 80 L97 133 L3 133 Z" fill="#e8cf8f" />
      <path d="M6 104 Q34 96 58 104 T95 102 M6 118 Q34 110 58 118 T95 116" stroke="#b98a3c" strokeWidth="2" fill="none" opacity=".7" />
      {/* Nohy a čižmy */}
      <path d="M40 96 L37 124 L46 124 L49 102 L53 124 L62 124 L59 96 Z" fill="#31456e" stroke="#1c2b47" strokeWidth="2" strokeLinejoin="round" />
      <path d="M34 124 L47 124 L47 130 L31 130 Q31 124 34 124Z M52 124 L65 124 Q68 124 68 130 L52 130Z" fill="#24150c" />
      {/* Kabát / vesta */}
      <path d="M34 52 Q50 44 66 52 L70 99 Q50 106 30 99 Z" fill={coat} stroke="#24150c" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M42 50 L50 76 L58 50 L53 47 L50 58 L47 47Z" fill="#fff7e0" stroke="#8a5a2b" strokeWidth="1.5" />
      <path d="M34 66 Q50 72 66 66 M32 88 Q50 95 68 88" stroke={trim} strokeWidth="3" fill="none" />
      <circle cx="50" cy="82" r="3" fill={trim} /><circle cx="50" cy="92" r="3" fill={trim} />
      {/* Ruky a rekvizita podľa hodnosti */}
      <path d="M35 56 Q22 68 24 84" stroke={coat} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M65 56 Q78 66 76 80" stroke={coat} strokeWidth="9" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="86" r="5" fill="#f0bd8d" stroke="#8a5a2b" strokeWidth="1.5" />
      <circle cx="76" cy="82" r="5" fill="#f0bd8d" stroke="#8a5a2b" strokeWidth="1.5" />
      {isKing ? (
        <>
          <path d="M76 82 L84 48" stroke="#8a5a12" strokeWidth="4" strokeLinecap="round" />
          <circle cx="85" cy="44" r="6" fill={trim} stroke="#8a5a12" strokeWidth="2" />
          <path d="M18 92 Q24 84 31 92 L29 108 Q23 112 18 106Z" fill="#8a5a2b" stroke="#4a2b10" strokeWidth="2" />
        </>
      ) : isHornik ? (
        <>
          <path d="M24 86 L16 122" stroke="#6b3f18" strokeWidth="4" strokeLinecap="round" />
          <path d="M70 74 Q88 70 90 58 Q78 58 72 66Z" fill="#e8b64c" stroke="#8a5a12" strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M76 82 L88 104" stroke="#6b3f18" strokeWidth="4" strokeLinecap="round" />
          <path d="M82 96 L94 92 L92 110 L80 112Z" fill="#a9742f" stroke="#4a2b10" strokeWidth="2" />
        </>
      )}
      {/* Hlava */}
      <circle cx="50" cy="36" r="15" fill="#f0bd8d" stroke="#8a5a2b" strokeWidth="2" />
      <circle cx="45" cy="36" r="1.8" fill="#24150c" /><circle cx="55" cy="36" r="1.8" fill="#24150c" />
      <path d="M45 44 Q50 47 55 44" stroke="#8a3b12" strokeWidth="2" fill="none" strokeLinecap="round" />
      {isKing ? (
        <>
          <path d="M36 42 Q38 58 50 61 Q62 58 64 42 Q57 50 50 49 Q43 50 36 42Z" fill="#e8e2d4" stroke="#9a8f7a" strokeWidth="1.5" />
          <path d="M33 27 L37 10 L45 21 L50 7 L55 21 L63 10 L67 27 Q50 32 33 27Z" fill={trim} stroke="#8a5a12" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="50" cy="23" r="3.5" fill={accent} stroke="#fff7e0" strokeWidth="1.2" />
        </>
      ) : isHornik ? (
        <>
          <path d="M32 29 Q36 13 50 13 Q64 13 68 29 Q50 23 32 29Z" fill="#24402e" stroke="#12251a" strokeWidth="2" />
          <path d="M62 16 Q76 4 84 10 Q74 20 64 21Z" fill="#d92323" stroke="#7f1d1d" strokeWidth="1.5" />
          <path d="M38 46 Q50 52 62 46 L60 53 Q50 57 40 53Z" fill="#5b3a1e" opacity=".85" />
        </>
      ) : (
        <>
          <path d="M33 28 Q38 14 50 14 Q62 14 67 28 Q50 22 33 28Z" fill={accent} stroke="#4a2b10" strokeWidth="2" />
          <path d="M34 27 Q50 21 66 27" stroke={trim} strokeWidth="3" fill="none" />
        </>
      )}
      {/* Znak farby v rohoch scény */}
      <g transform="translate(4 4) scale(.22)"><FaraonSuitSvg suit={card.suit} size={100} /></g>
      <g transform="translate(74 108) scale(.22)"><FaraonSuitSvg suit={card.suit} size={100} /></g>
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
        ? ` a určuje farbu pre ďalšieho hráča: ${FARAON_SUIT_LABELS[m.chosenSuit]}`
        : ''
      const pending =
        m.pendingCount && m.cards[0]?.rank === '7'
          ? ` — ďalší hráč si berie ${m.pendingCount} ${cardsAcc(m.pendingCount)}!`
          : m.cards[0]?.rank === 'eso' && m.skippedNames?.length
            ? ` — ❄️ ${m.skippedNames.length === 1 ? 'stojí' : 'stoja'}: ${m.skippedNames.join(', ')}!`
            : ''
      return `${who} ${m.mine ? 'pokladáš' : 'pokladá'} ${cards}${suit}${pending}`
    }
    case 'defense': {
      const cards = m.cards.length ? m.cards.map(faraonCardName).join(' + ') : 'zelený dolník'
      return `🛡️ ${who} ${m.mine ? 'sa brániš' : 'sa bráni'} (${cards}) — trest padá!`
    }
    case 'return': {
      const drew = m.drew ?? 3
      return `❤️ ${who} ${m.mine ? 'vraciaš' : 'vracia'} červenou sedmou hráča ${m.returnedName ?? ''} do hry — berie si ${drew} ${cardsAcc(drew)}!`
    }
    case 'draw':
      return `${who} ${m.mine ? 'ťaháš' : 'ťahá'} kartu`
    case 'penalty': {
      const drew = m.drew ?? m.pendingCount ?? 0
      return `${who} ${m.mine ? 'berieš' : 'berie'} si ${drew} ${cardsAcc(drew)} za sedmu`
    }
    case 'stand': {
      const names = m.skippedNames?.length ? m.skippedNames : [who]
      return `❄️ ${names.length === 1 ? 'Stojí' : 'Stoja'}: ${names.join(', ')}`
    }
    case 'leave':
      return `${who} opúšťa hru`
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
  onPlay: (cards: FaraonCard[], chosenSuit: FaraonSuit | null, returnTargetId?: string | null) => Promise<string | null>
  onDraw: () => Promise<string | null>
  onAccept: () => Promise<string | null>
  onNext: () => void
  onRematch: () => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  const [pickingSuit, setPickingSuit] = useState(false)
  const [pickingReturn, setPickingReturn] = useState(false)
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
    setPickingReturn(false)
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
    setPickingReturn(false)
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

  const finishedSeats = view.seats.filter((seat) => seat.isFinished)
  const doPlay = async (chosenSuit: FaraonSuit | null, returnTargetId?: string | null) => {
    const err = await onPlay(selectedCards, chosenSuit, returnTargetId)
    if (err) setError(err)
    else {
      setSelected([])
      setPickingSuit(false)
      setPickingReturn(false)
    }
  }
  const playClicked = () => {
    if (selectedCards.length === 0) return
    const isHornik = selectedCards[0].rank === 'hornik'
    const isLast = selectedCards.length === view.myHand.length
    const isRedSeven = selectedCards.some((c) => c.suit === 'srdce' && c.rank === '7')
    if (isRedSeven && finishedSeats.length > 1) setPickingReturn(true)
    else if (isHornik && !isLast) setPickingSuit(true)
    else void doPlay(null, isRedSeven ? (finishedSeats[0]?.id ?? null) : null)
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
        (s2, i) => `${i + 1}. ${s2.name} — ${winsWord(s2.roundWins)}`,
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
    unit: (n: number) => string,
  ) => {
    const best = [...view.eveningStats].sort((a, b) => pick(b) - pick(a))[0]
    if (!best || pick(best) <= 0) return null
    return (
      <li key={label}>
        <span>{label}</span>
        <strong>
          {best.name} ({pick(best)} {unit(pick(best))})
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
            <span className="faraon-seat-cards" aria-label={`${seat.cardCount} ${cardsWord(seat.cardCount)}`}>
              🂠 ×{seat.cardCount}
            </span>
            <span className="faraon-seat-meta">
              {seat.roundWins > 0 && <>👑 {winsWord(seat.roundWins)} </>}
              {(seat.nextHandSize ?? 5) < 5 &&
                <>· ďalšie kolo {seat.nextHandSize} {cardsWord(seat.nextHandSize ?? 0)} </>}
              {seat.isDealer && '· rozdáva'}
              {seat.isFinished && view.phase === 'playing' &&
                ` · bez kariet${seat.finishPlace ? ` (${seat.finishPlace}.)` : ''} ❤️?`}
              {seat.isTurn && view.phase === 'playing' && ' · na ťahu'}
            </span>
          </div>
        ))}
      </div>

      {(view.phase === 'playing' || view.phase === 'roundEnd') && view.topCard && (
        <div className="faraon-table">
          <div className="faraon-deck" aria-label={`Balíček: ${view.deckCount} ${cardsWord(view.deckCount)}`}>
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
          {(view.finishedNames?.length ?? 0) > 0 && (
            <p className="faraon-pending" role="alert">
              ❤️ Bez kariet: {view.finishedNames!.join(', ')}. Hrá sa ďalej,
              kým nezostane posledný hráč s kartami — ten kolo prehráva.
              Červená (srdcová) sedma môže kohokoľvek z nich vrátiť do hry,
              berie si potom 3 karty.
            </p>
          )}
          {view.pending && (
            <p className="faraon-pending" role="alert">
              {view.pending.kind === 'seven'
                ? `⚠️ Sedmový trest +${view.pending.count} — ${
                    view.pendingForMe
                      ? 'polož sedmu, zeleného dolníka 🛡️ (aj s ďalšími dolníkmi), alebo ber karty!'
                      : `čaká sa na ťah: ${turnSeat?.name ?? ''}`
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

              {pickingReturn ? (
                <div className="faraon-suit-picker" role="group" aria-label="Vyber hráča na návrat">
                  <p className="faraon-suit-picker-title">❤️ Koho vrátiš červenou sedmou?</p>
                  <p className="muted">Vrátený hráč si berie 3 karty a hrá ďalej:</p>
                  <div className="row center-row">
                    {finishedSeats.map((seat) => (
                      <button
                        key={seat.id}
                        type="button"
                        className="btn faraon-suit-btn"
                        disabled={acting}
                        onClick={() => void doPlay(null, seat.id)}
                      >
                        {seat.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="btn ghost"
                      disabled={acting}
                      onClick={() => setPickingReturn(false)}
                    >
                      Späť
                    </button>
                  </div>
                </div>
              ) : pickingSuit ? (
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
                      Položiť {selectedCards.length} {cardsAcc(selectedCards.length)}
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
                          ? `Beriem si ${view.pending.count} ${cardsAcc(view.pending.count)}`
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
          {view.roundLoserName && (
            <p className="faraon-pending" role="alert">
              💀 {view.roundLoserName} zostáva ako posledný hráč s kartami
              a kolo prehráva — v ďalšom kole dostane o jednu kartu menej
              {view.roundLoserNextHandSize
                ? ` (${view.roundLoserNextHandSize} ${cardsAcc(view.roundLoserNextHandSize)})`
                : ''}
              .
            </p>
          )}
          <ul className="players">
            {view.eveningStats.map((s2) => (
              <li key={s2.name}>
                <span>{s2.name}</span>
                <strong>
                  👑 {winsWord(s2.roundWins)}
                  {(s2.roundLosses ?? 0) > 0 && <> · 💀 {lossesWord(s2.roundLosses ?? 0)}</>}
                  {(s2.nextHandSize ?? 5) < 5 &&
                    <> · ďalšie kolo {s2.nextHandSize} {cardsWord(s2.nextHandSize ?? 0)}</>}
                </strong>
              </li>
            ))}
          </ul>
          {isHost ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
              ➡️ Ďalšie kolo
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
                <strong>{winsWord(s2.roundWins)}</strong>
              </li>
            ))}
          </ul>
          <h3>📊 Štatistiky večera</h3>
          <ul className="players">
            {superlative('🃏 Najviac sedmičiek', (s2) => s2.sevens, sevensWord)}
            {superlative('💥 Najväčší prijatý trest', (s2) => s2.biggestPenalty, cardsWord)}
            {superlative('🎭 Najviac horníkov', (s2) => s2.horniks, horniksWord)}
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
          <li>Prikladá sa rovnaká farba alebo hodnota; viac kariet rovnakej hodnoty naraz ide tiež.</li>
          <li>Keď nemáš hrateľnú kartu, potiahneš 1 a ťah končí.</li>
          <li><strong>Sedma</strong> — ďalší berie 3 karty a nehrá. Sedmy sa reťazia (3/6/9…). Obrana: <strong>zelený dolník</strong> 🛡️ trest celý zruší a môžeš k nemu priložiť aj ďalších dolníkov naraz.</li>
          <li><strong>Červená (srdcová) sedma</strong> ❤️ vracia do hry ktoréhokoľvek už dohraného hráča. Ide vtedy na čokoľvek a vrátený hráč si berie 3 karty.</li>
          <li><strong>Eso</strong> — každé eso zastaví iného hráča po tebe: 1 eso = stojí ďalší, 2 esá = stoja dvaja, 3 esá = traja. Nikto nestojí viackrát.</li>
          <li><strong>Horník</strong> je divoký — položí sa na čokoľvek a ten, čo ho položí, určuje farbu pre ďalšieho hráča.</li>
          <li>Všetci dohrajú do konca. Kolo vyhráva prvý bez kariet, posledný hráč s kartami kolo prehráva a v ďalšom kole dostane o jednu kartu menej. Hrá sa kolo za kolom, kým partia sama neskončí.</li>
        </ul>
      </details>
    </section>
  )
}
