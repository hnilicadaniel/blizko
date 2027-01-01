// ♟️ Človeče nehnevaj sa — herný panel (31. 12. 2026, brožúra 35/35).
// Klasická farebná doska (nie čierno-zlatá), UI okolo tmavé ako
// zvyšok Blizka. Dosky podľa schválených návrhov (31. 12. 2026):
// 2–4 hráči vždy štvorhráčska krížová doska s veľkými kruhovými
// domčekmi v rohoch (prázdny domček ostane prázdny), 5–6 hráčov
// väčšia kruhová šesťhráčska doska.
// Animácia hodu kockou, figúrka skáče po políčkach (prechod podľa
// rýchlosti animácií z nastavení), zvuk hodu a vyhodenia.
import { useEffect, useRef } from 'react'
import type { CloveceView } from '../lib/game'
import { playCapture, playDiceRoll, playFinale } from '../lib/sounds'
import './clovece.css'

const REACTIONS = ['😂', '😱', '🔥', '👏', '😡', '🍀', '🎲', '🏆']
const SPEED_MS = { slow: 1400, normal: 900, fast: 450 } as const


const SLOT_COLORS = ['#dc2626', '#2563eb', '#16a34a', '#eab308', '#9333ea', '#f97316']
const SLOT_LIGHT = ['#fee2e2', '#dbeafe', '#dcfce7', '#fef9c3', '#f3e8ff', '#ffedd5']
const WOOD = '#92400e'
const CREAM = '#fcf4dc'

type Pt = { x: number; y: number }
const cell4 = (c: number, r: number): Pt => ({ x: ((c + 0.5) * 100) / 11, y: ((r + 0.5) * 100) / 11 })
const polar = (angleDeg: number, radius: number): Pt => {
  const a = (angleDeg * Math.PI) / 180
  return { x: 50 + radius * Math.cos(a), y: 50 + radius * Math.sin(a) }
}

// Dráha štvorhráčskej dosky (40 políčok, kríž 11×11). Štarty:
// červený abs 0 = (4,1), modrý 10 = (9,4), zelený 20 = (6,9),
// žltý 30 = (1,6) — v smere hodinových ručičiek.
const TRACK4: [number, number][] = [
  [4, 1], [4, 0], [5, 0], [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [7, 4], [8, 4],
  [9, 4], [10, 4], [10, 5], [10, 6], [9, 6], [8, 6], [7, 6], [6, 6], [6, 7], [6, 8],
  [6, 9], [6, 10], [5, 10], [4, 10], [4, 9], [4, 8], [4, 7], [4, 6], [3, 6], [2, 6],
  [1, 6], [0, 6], [0, 5], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2],
]
const HOME4: [number, number][][] = [
  [[5, 1], [5, 2], [5, 3], [5, 4]],
  [[9, 5], [8, 5], [7, 5], [6, 5]],
  [[5, 9], [5, 8], [5, 7], [5, 6]],
  [[1, 5], [2, 5], [3, 5], [4, 5]],
]
const CORNER4: Pt[] = [
  { x: 14.1, y: 14.1 }, { x: 85.9, y: 14.1 }, { x: 85.9, y: 85.9 }, { x: 14.1, y: 85.9 },
]
const HOME6_RADII = [23.1, 18.4, 13.8, 9.6]

function boardSlots(view: CloveceView): 4 | 6 {
  return view.order.length > 4 || view.track > 40 ? 6 : 4
}

function trackCellPos(slots: 4 | 6, abs: number): Pt {
  if (slots === 4) {
    const [c, r] = TRACK4[((abs % 40) + 40) % 40]
    return cell4(c, r)
  }
  return polar(-90 + abs * 6, 28.3)
}

function homeCellPos(slots: 4 | 6, playerIdx: number, k: number): Pt {
  if (slots === 4) {
    const [c, r] = HOME4[playerIdx][k]
    return cell4(c, r)
  }
  return polar(-90 + playerIdx * 60, HOME6_RADII[k])
}

function baseCenter(slots: 4 | 6, playerIdx: number): Pt {
  return slots === 4 ? CORNER4[playerIdx] : polar(-90 + playerIdx * 60, 37)
}

function baseSpotPos(slots: 4 | 6, playerIdx: number, pawnIdx: number): Pt {
  const center = baseCenter(slots, playerIdx)
  const off = slots === 4 ? 5.7 : 3.6
  return {
    x: center.x + (pawnIdx % 2 === 0 ? -off : off),
    y: center.y + (pawnIdx < 2 ? -off : off),
  }
}

function pawnPlacement(
  view: CloveceView,
  slots: 4 | 6,
  playerIdx: number,
  progress: number,
  pawnIdx: number,
): { pos: Pt; key: string } {
  if (progress === -1) {
    return { pos: baseSpotPos(slots, playerIdx, pawnIdx), key: `base-${playerIdx}-${pawnIdx}` }
  }
  if (progress >= view.track) {
    const k = Math.min(3, progress - view.track)
    return { pos: homeCellPos(slots, playerIdx, k), key: `home-${playerIdx}-${k}` }
  }
  const abs = (playerIdx * 10 + progress) % view.track
  return { pos: trackCellPos(slots, abs), key: `track-${abs}` }
}

function Dice({ value, rollAt }: { value: number | null; rollAt: number }) {
  const pips: Record<number, [number, number][]> = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[26, 26], [50, 50], [74, 74]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
    6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
  }
  return (
    <svg
      key={rollAt}
      className={`clovece-dice${value ? ' rolling' : ''}`}
      viewBox="0 0 100 100"
      role="img"
      aria-label={value ? `Kocka: ${value}` : 'Kocka'}
    >
      <rect x="4" y="4" width="92" height="92" rx="18" fill="#fffdf5" stroke="#92400e" strokeWidth="4" />
      {(value ? pips[value] : []).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="11" fill={value === 6 ? '#dc2626' : '#171233'} />
      ))}
      {!value && <text x="50" y="62" textAnchor="middle" fontSize="34">🎲</text>}
    </svg>
  )
}

export function ClovecePanel({
  view,
  myId,
  acting,
  isHost,
  onRoll,
  onMove,
  onBotStep,
  onReact,
  onRematch,
}: {
  view: CloveceView
  myId: string
  acting: boolean
  isHost: boolean
  onRoll: () => void
  onMove: (pawn: number) => void
  onBotStep: () => void
  onReact: (emoji: string) => void
  onRematch: () => void
}) {
  const soundRef = useRef<string>('')
  useEffect(() => {
    const rollKey = view.lastRoll ? `r${view.lastRoll.at}` : ''
    if (rollKey && soundRef.current !== rollKey) {
      soundRef.current = rollKey
      playDiceRoll()
    }
    const capKey = view.lastMove?.capturedId ? `c${view.lastMove.at}` : ''
    if (capKey && soundRef.current !== capKey) {
      soundRef.current = capKey
      playCapture()
    }
    if (view.phase === 'finished' && soundRef.current !== 'finished') {
      soundRef.current = 'finished'
      playFinale()
    }
    if (view.phase === 'playing' && soundRef.current === 'finished') soundRef.current = ''
  }, [view.lastRoll, view.lastMove, view.phase])

  // Boti ťahajú krok za krokom z hostiteľovho telefónu, aby partia
  // stíhala sledovať kocku a skákanie figúrky.
  useEffect(() => {
    if (!isHost || view.phase !== 'playing' || !view.currentIsBot) return
    const t = window.setTimeout(onBotStep, SPEED_MS[view.speed])
    return () => window.clearTimeout(t)
  }, [isHost, view.phase, view.currentIsBot, view.currentId, view.dice, view.speed, onBotStep])

  const slots = boardSlots(view)
  const placements = view.order.flatMap((player, pi) =>
    player.pawns.map((progress, pawnIdx) => ({
      player, pawnIdx,
      ...pawnPlacement(view, slots, pi, progress, pawnIdx),
    })),
  )
  const cellTotals = new Map<string, number>()
  for (const pl of placements) cellTotals.set(pl.key, (cellTotals.get(pl.key) ?? 0) + 1)
  const cellSeen = new Map<string, number>()
  const pawnEls: React.ReactNode[] = placements.map(({ player, pawnIdx, pos, key }) => {
    const total = cellTotals.get(key) ?? 1
    const seen = cellSeen.get(key) ?? 0
    cellSeen.set(key, seen + 1)
    const spread = slots === 4 ? 1.9 : 1.35
    const offset = total === 1
      ? { x: 0, y: 0 }
      : total === 2
        ? { x: seen === 0 ? -spread : spread, y: 0 }
        : { x: (seen % 2 === 0 ? -spread : spread), y: seen < 2 ? -spread * 0.8 : spread * 0.8 }
    const baseScale = slots === 4 ? 0.95 : 0.62
    const scale = baseScale * (total === 1 ? 1 : 0.78)
    const legal = view.isMyTurn && view.dice !== null && view.legalPawns.includes(pawnIdx) &&
      player.id === myId
    const justMoved = view.lastMove?.playerId === player.id && view.lastMove?.pawn === pawnIdx
    return (
      <g
        key={`${player.id}-${pawnIdx}`}
        className={`clovece-pawn${legal ? ' legal' : ''}${justMoved ? ' just-moved' : ''}`}
        style={{
          transform: `translate(${pos.x + offset.x}px, ${pos.y + offset.y}px) scale(${scale})`,
          transitionDuration: `${Math.round(SPEED_MS[view.speed] * 0.7)}ms`,
        }}
        onClick={legal && !acting ? () => onMove(pawnIdx) : undefined}
        role={legal ? 'button' : undefined}
        aria-label={legal ? `Pohnúť figúrkou ${pawnIdx + 1}` : undefined}
      >
        {legal && <circle cx="0" cy="0" r="4.6" fill="transparent" />}
        <ellipse cx="0" cy="3.7" rx="2.3" ry="0.8" fill="rgba(0,0,0,0.25)" />
        <path d="M-2.2 3.4 L2.2 3.4 L0.95 0.1 L-0.95 0.1 Z" fill={player.color} stroke="#fff" strokeWidth="0.55" strokeLinejoin="round" />
        <circle cx="0" cy="-1.7" r="2.05" fill={player.color} stroke="#fff" strokeWidth="0.55" />
        <circle cx="-0.7" cy="-2.4" r="0.55" fill="#fff" opacity="0.85" />
      </g>
    )
  })

  return (
    <section className="card clovece-panel" aria-label="Človeče nehnevaj sa">
      <div className="clovece-players">
        {view.order.map((p) => (
          <div
            key={p.id}
            className={`clovece-player${view.currentId === p.id && view.phase === 'playing' ? ' current' : ''}`}
            style={{ borderColor: p.color }}
          >
            <span className="clovece-dot" style={{ background: p.color }} />
            <strong>{p.name}{p.id === myId ? ' (ty)' : ''}</strong>
            <span>
              {p.place ? `${p.place}. miesto 🏅` : view.currentId === p.id && view.phase === 'playing'
                ? 'NA ŤAHU' : `doma ${p.homeCount}/4`}
            </span>
          </div>
        ))}
      </div>
      {view.spectatorNames.length > 0 && (
        <p className="muted small center">👀 Diváci: {view.spectatorNames.join(', ')}</p>
      )}

      <div className="clovece-board-wrap">
        <svg className="clovece-board" viewBox="0 0 100 100" role="img" aria-label="Doska Človeče">
          {slots === 4 ? (
            <>
              <rect x="0.8" y="0.8" width="98.4" height="98.4" rx="6" fill={WOOD} />
              <rect x="2.2" y="2.2" width="95.6" height="95.6" rx="5" fill={CREAM} />
              {[18, 30, 42, 58, 70, 82].map((y) => (
                <line key={y} x1="5" y1={y} x2="95" y2={y + 1.6} stroke="#d2b482" strokeWidth="0.45" opacity="0.5" />
              ))}
            </>
          ) : (
            <>
              <circle cx="50" cy="50" r="49.2" fill={WOOD} />
              <circle cx="50" cy="50" r="47.4" fill={CREAM} />
              {Array.from({ length: 6 }, (_, i) => {
                const a0 = -90 + i * 60 - 30
                const p1 = polar(a0, 47.4)
                const p2 = polar(a0 + 60, 47.4)
                return (
                  <path
                    key={i}
                    d={`M50 50 L${p1.x} ${p1.y} A47.4 47.4 0 0 1 ${p2.x} ${p2.y} Z`}
                    fill={SLOT_LIGHT[i]} opacity="0.55"
                  />
                )
              })}
              <circle cx="50" cy="50" r="47.4" fill="none" stroke={WOOD} strokeWidth="0.7" />
            </>
          )}

          {/* Domčeky všetkých miest dosky (prázdne ostávajú prázdne). */}
          {Array.from({ length: slots }, (_, pi) => {
            const center = baseCenter(slots, pi)
            const baseR = slots === 4 ? 13.4 : 8.8
            const spotR = slots === 4 ? 4.1 : 2.7
            return (
              <g key={`base-${pi}`}>
                <circle cx={center.x} cy={center.y} r={baseR} fill={slots === 4 ? SLOT_LIGHT[pi] : '#ffffff'}
                  stroke={SLOT_COLORS[pi]} strokeWidth={slots === 4 ? 1 : 0.85} />
                {slots === 4 && (
                  <circle cx={center.x} cy={center.y} r={baseR - 2.4} fill="none"
                    stroke={SLOT_COLORS[pi]} strokeWidth="0.35" />
                )}
                {[0, 1, 2, 3].map((k) => {
                  const spot = baseSpotPos(slots, pi, k)
                  return (
                    <circle key={k} cx={spot.x} cy={spot.y} r={spotR}
                      fill={slots === 4 ? '#ffffff' : SLOT_LIGHT[pi]}
                      stroke={SLOT_COLORS[pi]} strokeWidth="0.55" />
                  )
                })}
              </g>
            )
          })}

          {/* Cieľové rady do stredu. */}
          {Array.from({ length: slots }, (_, pi) =>
            [0, 1, 2, 3].map((k) => {
              const pos = homeCellPos(slots, pi, k)
              return (
                <circle key={`home-${pi}-${k}`} cx={pos.x} cy={pos.y} r={slots === 4 ? 3.7 : 2.1}
                  fill={SLOT_COLORS[pi]} stroke="#ffffff" strokeWidth="0.45" />
              )
            }),
          )}

          {/* Dráha; štartovacie políčka vo farbách miest dosky. */}
          {Array.from({ length: slots === 4 ? 40 : 60 }, (_, abs) => {
            const pos = trackCellPos(slots, abs)
            const isStart = abs % 10 === 0
            const slotIdx = abs / 10
            return (
              <g key={abs}>
                <circle cx={pos.x} cy={pos.y} r={slots === 4 ? 3.7 : 1.95}
                  fill={isStart ? SLOT_COLORS[slotIdx] : '#ffffff'}
                  stroke={isStart ? '#ffffff' : '#82738f'} strokeWidth="0.45" />
                {isStart && (
                  <text x={pos.x} y={pos.y + (slots === 4 ? 1.35 : 0.95)} textAnchor="middle"
                    fontSize={slots === 4 ? 4 : 2.7} fontWeight="bold" fill="#fff">★</text>
                )}
              </g>
            )
          })}

          {slots === 4 && ([[5, 0, 0], [10, 5, 90], [5, 10, 180], [0, 5, 270]] as const).map(([c, r, rot]) => {
            const pos = cell4(c, r)
            return (
              <text key={`${c}-${r}`} x={pos.x} y={pos.y + 1.1} textAnchor="middle" fontSize="3.2"
                fill="#96825a" transform={`rotate(${rot} ${pos.x} ${pos.y})`}>➤</text>
            )
          })}

          {/* Stred dosky. */}
          {slots === 4 ? (
            <>
              {[0, 1, 2, 3].map((i) => {
                const a0 = -135 + i * 90
                const p1 = polar(a0, 7.6)
                const p2 = polar(a0 + 90, 7.6)
                return (
                  <path key={i}
                    d={`M50 50 L${p1.x} ${p1.y} A7.6 7.6 0 0 1 ${p2.x} ${p2.y} Z`}
                    fill={SLOT_COLORS[i]} stroke="#ffffff" strokeWidth="0.45" />
                )
              })}
              <circle cx="50" cy="50" r="3.9" fill="#ffd700" stroke={WOOD} strokeWidth="0.55" />
              <text x="50" y="51.5" textAnchor="middle" fontSize="4.4" fontWeight="bold" fill={WOOD}>★</text>
            </>
          ) : (
            <>
              <polygon
                points={Array.from({ length: 6 }, (_, i) => {
                  const pt = polar(-90 + i * 60, 6.8)
                  return `${pt.x},${pt.y}`
                }).join(' ')}
                fill="#ffd700" stroke={WOOD} strokeWidth="0.55" strokeLinejoin="round"
              />
              <text x="50" y="51.7" textAnchor="middle" fontSize="5" fontWeight="bold" fill={WOOD}>★</text>
            </>
          )}
          {pawnEls}
        </svg>
      </div>

      {view.phase === 'playing' && (
        <>
          <div className="clovece-turn">
            <Dice value={view.dice ?? view.lastRoll?.dice ?? null} rollAt={view.lastRoll?.at ?? 0} />
            <div>
              {view.lastRoll && (
                <p className="clovece-roll-text">
                  {view.lastRoll.playerName} hodil <strong>{view.lastRoll.dice}</strong>
                  {view.lastRoll.dice === 6 ? ' 🎉' : ''}
                </p>
              )}
              {view.lastMove?.capturedName && (
                <p className="clovece-capture">💥 {view.lastMove.playerName} vyhodil {view.lastMove.capturedName}!</p>
              )}
              <p className="muted">
                {view.isSpectator
                  ? `👀 Pozeráš ako divák. Na ťahu je ${view.currentName ?? '…'}.`
                  : view.isMyTurn
                    ? view.dice === null
                      ? view.attemptsLeft > 1
                        ? `Si na ťahu — všetky figúrky máš doma, máš ešte ${view.attemptsLeft} pokusy na šestku.`
                        : 'Si na ťahu — hoď kockou.'
                      : 'Vyber figúrku, ktorou pohneš (svieti).'
                    : `Na ťahu je ${view.currentName ?? '…'}${view.currentIsBot ? ' 🤖' : ''}.`}
              </p>
            </div>
          </div>
          {view.isMyTurn && view.dice === null && (
            <button type="button" className="btn primary big" disabled={acting} onClick={onRoll}>
              🎲 Hodiť kockou
            </button>
          )}
          <div className="clovece-reactions" role="group" aria-label="Reakcie">
            {REACTIONS.map((emoji) => (
              <button key={emoji} type="button" className="clovece-reaction-btn" onClick={() => onReact(emoji)}>
                {emoji}
              </button>
            ))}
          </div>
          {view.reactions.length > 0 && (
            <p className="clovece-reaction-feed">
              {view.reactions.slice(-5).map((r, i) => (
                <span key={`${r.at}-${i}`}>{r.emoji} {r.name}{'  '}</span>
              ))}
            </p>
          )}
        </>
      )}

      {view.phase === 'finished' && (
        <div className="center">
          <h2>🏆 {view.winnerNames[0] ?? 'Koniec hry'} vyhráva!</h2>
          <ol className="clovece-placements">
            {view.placements.map((p, i) => (
              <li key={p.id}>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} {p.name}</li>
            ))}
          </ol>
          {isHost ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={onRematch}>
              🔁 Odvetná hra
            </button>
          ) : (
            <p className="muted">Odvetu môže spustiť hostiteľ, alebo si založ novú hru dole.</p>
          )}
        </div>
      )}
    </section>
  )
}
