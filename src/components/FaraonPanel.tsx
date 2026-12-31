import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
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
 * Ľudový výšivkový balíček podľa schváleného návrhu 3 (srdce/zlatá
 * guľa/žaluď/zeleň, postavy v kroji, rímske čísla), egyptská téma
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

/** Letiaca karta nad stolom: od hráča na kopu alebo z balíčka k hráčovi. */
interface CardFlight {
  id: string
  card: FaraonCard | null // null = rub karty (ťahanie z balíčka)
  from: { x: number; y: number }
  to: { x: number; y: number }
  delay: number // ms, ťahy idú postupne za sebou
}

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

/** Klasický mariášový znak podľa Danielovej referencie (25. 12. 2026). */
export function FaraonSuitSvg({ suit, size = 44 }: { suit: FaraonSuit; size?: number }) {
  if (suit === 'srdce') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 94 C14 68 5 48 7 29 C9 12 22 4 34 6 C44 8 49 14 50 23 C51 14 56 8 66 6 C78 4 91 12 93 29 C95 48 86 68 50 94 Z" fill="#e30613" stroke="#7f0008" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M50 23 C47 42 47 68 50 90 C34 72 18 54 13 36 C24 47 39 49 50 40 C61 49 76 47 87 36 C82 54 66 72 50 90" fill="#b3000f" opacity=".5" />
      </svg>
    )
  }
  if (suit === 'gula') {
    // Guľa: žltá guľa s červeným pásom a zelenou ozdobou dole.
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="46" r="38" fill="#ffd400" stroke="#7c4a03" strokeWidth="4" />
        <path d="M13 38 Q50 52 87 38 L87 56 Q50 70 13 56 Z" fill="#e30613" stroke="#7f0008" strokeWidth="3" />
        <path d="M24 66 Q32 56 40 66 Q44 56 50 64 Q56 56 60 66 Q68 56 76 66 Q72 82 50 84 Q28 82 24 66Z" fill="#1d9e4b" stroke="#0b3d24" strokeWidth="3" strokeLinejoin="round" />
        <path d="M50 64 L50 82 M38 68 Q44 74 50 76 M62 68 Q56 74 50 76" stroke="#0b3d24" strokeWidth="2.5" fill="none" />
        <ellipse cx="34" cy="24" rx="12" ry="7" fill="#fff7d6" opacity=".8" transform="rotate(-24 34 24)" />
        <circle cx="50" cy="92" r="6" fill="none" stroke="#e30613" strokeWidth="5" />
      </svg>
    )
  }
  if (suit === 'zalud') {
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <path d="M54 2 q9 9 -1 19" stroke="#3f240d" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M12 40 Q50 10 88 40 Q85 63 64 64 L36 64 Q15 63 12 40 Z" fill="#5d7a1e" stroke="#2f420c" strokeWidth="4" strokeLinejoin="round" />
        <path d="M22 42 Q50 26 78 42 M27 54 Q50 42 73 54 M37 29 L33 61 M50 25 L50 63 M63 29 L67 61" stroke="#a8c256" strokeWidth="3" fill="none" opacity=".8" />
        <path d="M31 64 L69 64 Q68 88 50 98 Q32 88 31 64 Z" fill="#c98a3d" stroke="#4a2b10" strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="41" cy="76" rx="5" ry="10" fill="#fff" opacity=".3" transform="rotate(10 41 76)" />
      </svg>
    )
  }
  // Zeleň: list napoly zelený, napoly žltý.
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 3 L50 88 C30 84 14 66 15 42 C16 24 30 10 50 3 Z" fill="#1d9e4b" stroke="#0b3d24" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M50 3 C70 10 84 24 85 42 C86 66 70 84 50 88 Z" fill="#ffd400" stroke="#7c4a03" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M50 6 L50 96" stroke="#5b4a03" strokeWidth="4" strokeLinecap="round" />
      <path d="M50 28 Q34 24 26 36 M50 28 Q66 24 74 36 M50 52 Q32 49 24 62 M50 52 Q68 49 76 62" stroke="#0b3d24" strokeWidth="2.5" fill="none" opacity=".55" strokeLinecap="round" />
      <path d="M50 92 q-12 8 -20 2" stroke="#8a5a12" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  )
}

/** Rozloženie znakov na číselných kartách 7–10 ako na skutočných kartách. */
const PIP_LAYOUTS: Record<string, [number, number][]> = {
  '7': [[28, 18], [72, 18], [50, 34], [28, 50], [72, 50], [28, 82], [72, 82]],
  '8': [[28, 16], [72, 16], [28, 39], [72, 39], [28, 61], [72, 61], [28, 84], [72, 84]],
  '9': [[28, 15], [72, 15], [28, 38], [72, 38], [50, 50], [28, 62], [72, 62], [28, 85], [72, 85]],
  '10': [[28, 14], [72, 14], [50, 27], [28, 40], [72, 40], [28, 60], [72, 60], [50, 73], [28, 86], [72, 86]],
}

/** Ľudová postava dolníka, horníka a kráľa zo schváleného návrhu 3. */
const faceArtCache: Record<string, Promise<string>> = {}
function faceArtUrl(rank: string): Promise<string> {
  // Chyba sa necachuje: odmietnutý promise (aj HTTP chyba, ktorej telo
  // by sa inak uložilo ako „obrázok") sa z cache vyhodí a ďalšie
  // vykreslenie karty skúsi fetch znova.
  faceArtCache[rank] ??= fetch(`/karty/${rank}.b64.txt`)
    .then((r) => {
      if (!r.ok) throw new Error(rank)
      return r.text()
    })
    .then((b64) => `data:image/webp;base64,${b64.trim()}`)
  faceArtCache[rank].catch(() => {
    delete faceArtCache[rank]
  })
  return faceArtCache[rank]
}

function FaraonFaceArt({ card, big }: { card: FaraonCard; big?: boolean }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let live = true
    faceArtUrl(card.rank).then((url) => live && setSrc(url)).catch(() => {})
    return () => {
      live = false
    }
  }, [card.rank])
  return (
    <span className="faraon-face-art-wrap">
      <img
        className="faraon-face-art"
        src={src || undefined}
        alt=""
        width={big ? 76 : 58}
        height={big ? 104 : 80}
        draggable={false}
      />
      <span className="faraon-face-suit" aria-hidden="true">
        <FaraonSuitSvg suit={card.suit} size={big ? 22 : 17} />
      </span>
    </span>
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

  // Animácie kariet: panel a miesta na stole, odkiaľ/kam karty letia.
  const panelRef = useRef<HTMLElement | null>(null)
  const seatRefs = useRef(new Map<string, HTMLDivElement>())
  const deckRef = useRef<HTMLDivElement | null>(null)
  const pileRef = useRef<HTMLDivElement | null>(null)
  const handRef = useRef<HTMLDivElement | null>(null)
  const [flights, setFlights] = useState<CardFlight[]>([])
  const flightEndRef = useRef(0)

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
    const prevSeq = seenSeqRef.current
    seenSeqRef.current = lastMove.seq
    // Karty letia po stole: položené od hráča na kopu, ťahané
    // z balíčka k hráčovi. Viac ťahov naraz (boti) ide postupne,
    // aby bolo vidieť každú kartu zvlášť.
    try {
      const panel = panelRef.current
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (panel && !reduced) {
        const pr = panel.getBoundingClientRect()
        const center = (el: Element | null | undefined) => {
          if (!el) return null
          const r = el.getBoundingClientRect()
          return { x: r.left - pr.left + r.width / 2, y: r.top - pr.top + r.height / 2 }
        }
        const seatCenter = (name: string, mine: boolean) => {
          if (mine) return center(handRef.current) ?? center(seatRefs.current.get(myId))
          const seat = view.seats.find((x) => x.name === name)
          return seat ? center(seatRefs.current.get(seat.id)) : null
        }
        const pile = center(pileRef.current)
        const deck = center(deckRef.current)
        const now = performance.now()
        let cursor = Math.max(0, flightEndRef.current - now)
        const fresh: CardFlight[] = []
        for (const m of view.lastMoves.filter((x) => x.seq > prevSeq)) {
          if (m.kind === 'play' || m.kind === 'defense' || m.kind === 'return') {
            const from = seatCenter(m.name, m.mine)
            if (from && pile) {
              m.cards.forEach((card, i) =>
                fresh.push({ id: `${m.seq}-p${i}`, card, from, to: pile, delay: cursor + i * 110 }),
              )
              cursor += 520 + Math.max(0, m.cards.length - 1) * 110
            }
            if (m.kind === 'return' && m.returnedName && deck) {
              const to = seatCenter(m.returnedName, false)
              if (to) {
                for (let i = 0; i < Math.min(m.drew ?? 3, 3); i++)
                  fresh.push({ id: `${m.seq}-r${i}`, card: null, from: deck, to, delay: cursor + i * 110 })
                cursor += 520
              }
            }
          } else if (m.kind === 'draw' || m.kind === 'penalty') {
            const to = seatCenter(m.name, m.mine)
            const n = Math.min(m.kind === 'penalty' ? (m.drew ?? m.pendingCount ?? 1) : 1, 6)
            if (deck && to) {
              for (let i = 0; i < n; i++)
                fresh.push({ id: `${m.seq}-d${i}`, card: null, from: deck, to, delay: cursor + i * 110 })
              cursor += 520 + Math.max(0, n - 1) * 110
            }
          }
        }
        if (fresh.length) {
          flightEndRef.current = now + cursor + 650
          setFlights((prev) => [...prev, ...fresh].slice(-24))
          const ids = new Set(fresh.map((f) => f.id))
          window.setTimeout(
            () => setFlights((prev) => prev.filter((f) => !ids.has(f.id))),
            cursor + 700,
          )
        }
      }
    } catch {
      /* animácia je len vizuálna, hra beží aj bez nej */
    }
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
      ref={panelRef}
      className={`card faraon-panel${effect ? ` faraon-effect-${effect}` : ''}${
        view.activeSuit ? ` faraon-suit-${view.activeSuit}` : ''
      }`}
    >
      {flights.map((f) => (
        <div
          key={f.id}
          className="faraon-flight"
          aria-hidden="true"
          style={
            {
              '--fx': `${f.from.x}px`,
              '--fy': `${f.from.y}px`,
              '--tx': `${f.to.x}px`,
              '--ty': `${f.to.y}px`,
              animationDelay: `${f.delay}ms`,
            } as CSSProperties
          }
        >
          {f.card ? (
            <PlayingCard card={f.card} big />
          ) : (
            <div className="faraon-card-back faraon-flight-back">
              <span>▲</span>
            </div>
          )}
        </div>
      ))}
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
            ref={(el) => {
              if (el) seatRefs.current.set(seat.id, el)
              else seatRefs.current.delete(seat.id)
            }}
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
          <div className="faraon-deck" ref={deckRef} aria-label={`Balíček: ${view.deckCount} ${cardsWord(view.deckCount)}`}>
            <div className="faraon-card-back" aria-hidden="true">
              <span>▲</span>
            </div>
            <span className="muted small">{view.deckCount}</span>
          </div>
          <div className="faraon-pile" ref={pileRef}>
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
              <div className="faraon-hand" ref={handRef} aria-label="Tvoje karty">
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
