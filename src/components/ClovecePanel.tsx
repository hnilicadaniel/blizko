// ♟️ Človeče nehnevaj sa — herný panel (31. 12. 2026, brožúra 35/35).
// Klasická farebná doska (nie čierno-zlatá), UI okolo tmavé ako
// zvyšok Blizka. Doska podľa počtu hráčov: 10 políčok na hráča.
// Animácia hodu kockou, figúrka skáče po políčkach (prechod podľa
// rýchlosti animácií z nastavení), zvuk hodu a vyhodenia.
import { useEffect, useRef } from 'react'
import type { CloveceView } from '../lib/game'
import { playCapture, playDiceRoll, playFinale } from '../lib/sounds'
import './clovece.css'

const REACTIONS = ['😂', '😱', '🔥', '👏', '😡', '🍀', '🎲', '🏆']
const SPEED_MS = { slow: 1400, normal: 900, fast: 450 } as const

function trackPos(track: number, abs: number): { x: number; y: number } {
  const min = 11
  const side = 78
  const perimeter = side * 4
  let d = ((abs % track) / track) * perimeter
  if (d < side) return { x: min + d, y: min }
  d -= side
  if (d < side) return { x: min + side, y: min + d }
  d -= side
  if (d < side) return { x: min + side - d, y: min + side }
  d -= side
  return { x: min, y: min + side - d }
}

function pawnPos(
  view: CloveceView,
  playerIdx: number,
  progress: number,
  pawnIdx: number,
): { x: number; y: number } {
  const startAbs = playerIdx * 10
  const start = trackPos(view.track, startAbs)
  if (progress === -1) {
    // Základňa: štyri miesta smerom von od štartu.
    const dx = start.x - 50
    const dy = start.y - 50
    const len = Math.hypot(dx, dy) || 1
    const bx = start.x + (dx / len) * 2
    const by = start.y + (dy / len) * 2
    const ox = (pawnIdx % 2 === 0 ? -1 : 1) * 3.4
    const oy = (pawnIdx < 2 ? -1 : 1) * 3.4
    return {
      x: Math.max(4, Math.min(96, bx + ox)),
      y: Math.max(4, Math.min(96, by + oy)),
    }
  }
  if (progress >= view.track) {
    const k = progress - view.track
    const t = (k + 1) / 5.6
    return { x: start.x + (50 - start.x) * t, y: start.y + (50 - start.y) * t }
  }
  return trackPos(view.track, startAbs + progress)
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

  const starts = new Set(view.order.map((_, i) => i * 10))
  const cellCounts = new Map<string, number>()
  const pawnEls: React.ReactNode[] = []
  view.order.forEach((player, pi) => {
    player.pawns.forEach((progress, pawnIdx) => {
      const pos = pawnPos(view, pi, progress, pawnIdx)
      const key = `${Math.round(pos.x * 2)}:${Math.round(pos.y * 2)}`
      const seen = cellCounts.get(key) ?? 0
      cellCounts.set(key, seen + 1)
      const offset = seen === 0 ? { x: 0, y: 0 } : { x: (seen % 2 ? 1.8 : -1.8), y: seen > 1 ? 1.8 : -1.2 }
      const legal = view.isMyTurn && view.dice !== null && view.legalPawns.includes(pawnIdx) &&
        player.id === myId
      const justMoved = view.lastMove?.playerId === player.id && view.lastMove?.pawn === pawnIdx
      pawnEls.push(
        <g
          key={`${player.id}-${pawnIdx}`}
          className={`clovece-pawn${legal ? ' legal' : ''}${justMoved ? ' just-moved' : ''}`}
          style={{
            transform: `translate(${pos.x + offset.x}px, ${pos.y + offset.y}px)`,
            transitionDuration: `${Math.round(SPEED_MS[view.speed] * 0.7)}ms`,
          }}
          onClick={legal && !acting ? () => onMove(pawnIdx) : undefined}
          role={legal ? 'button' : undefined}
          aria-label={legal ? `Pohnúť figúrkou ${pawnIdx + 1}` : undefined}
        >
          <circle cx="0" cy="-1.6" r="2.1" fill={player.color} stroke="#171233" strokeWidth="0.55" />
          <path d="M-1.7 0.2 Q0 1 1.7 0.2 L2.5 3.4 Q0 4.3 -2.5 3.4 Z" fill={player.color} stroke="#171233" strokeWidth="0.55" strokeLinejoin="round" />
          <circle cx="-0.7" cy="-2.3" r="0.55" fill="#fff" opacity="0.8" />
        </g>,
      )
    })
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
          <rect x="1.5" y="1.5" width="97" height="97" rx="7" fill="#fdf6e3" stroke="#92400e" strokeWidth="1.6" />
          {view.order.map((player, pi) => {
            const start = trackPos(view.track, pi * 10)
            return (
              <g key={`home-${player.id}`}>
                {[0, 1, 2, 3].map((k) => {
                  const t = (k + 1) / 5.6
                  return (
                    <rect
                      key={k}
                      x={start.x + (50 - start.x) * t - 2.7}
                      y={start.y + (50 - start.y) * t - 2.7}
                      width="5.4" height="5.4" rx="1.4"
                      fill={player.color} opacity="0.75" stroke="#171233" strokeWidth="0.4"
                    />
                  )
                })}
              </g>
            )
          })}
          {Array.from({ length: view.track }, (_, abs) => {
            const pos = trackPos(view.track, abs)
            const startIdx = view.order.findIndex((_, i) => i * 10 === abs)
            return (
              <g key={abs}>
                <circle
                  cx={pos.x} cy={pos.y} r="3.1"
                  fill={startIdx >= 0 ? view.order[startIdx].color : '#ffffff'}
                  stroke="#171233" strokeWidth="0.45"
                />
                {starts.has(abs) && (
                  <text x={pos.x} y={pos.y + 1.5} textAnchor="middle" fontSize="4.4" fill="#fff">★</text>
                )}
              </g>
            )
          })}
          <circle cx="50" cy="50" r="7.5" fill="#f5c542" stroke="#92400e" strokeWidth="1" />
          <text x="50" y="53.6" textAnchor="middle" fontSize="9">🏆</text>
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
