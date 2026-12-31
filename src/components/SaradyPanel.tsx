import { useEffect, useRef, useState } from 'react'
import type { KresliStroke, PlayerView, SaradyMethod, SaradyView } from '../lib/game'
import { playDing, playFinale, playGong } from '../lib/sounds'
import { SaradyMascotImg } from './gameIcons'
import './sarady.css'

/**
 * 🎭 Šarády (31. 12. 2026, zaklikaná brožúra 38/38).
 * Predvádzajúci si vyberá z troch kariet (spôsob + kategória + slovo
 * za 1/2/3 body), ostatní hádajú NAHLAS — nepíše sa (NIE z brožúry),
 * predvádzajúci potvrdí tlačidlom na hráča, ktorý uhádol. 60 sekúnd,
 * preskok bez trestu, ukazovanie na veci v miestnosti zakázané.
 */

const METHOD_META: Record<SaradyMethod, { icon: string; label: string; rule: string }> = {
  pantomima: {
    icon: '🤫',
    label: 'Pantomíma',
    rule: 'Bez slov — nehlasové zvuky (klopkanie, tlieskanie) sú povolené, slová nie.',
  },
  kreslenie: {
    icon: '✏️',
    label: 'Kreslenie',
    rule: 'Kresli na telefóne, ostatní vidia kresbu na svojich telefónoch. Bez písmen a číslic.',
  },
  opis: {
    icon: '💬',
    label: 'Opis',
    rule: 'Opisuj slovami, ale nesmieš povedať dané slovo ani jeho koreň.',
  },
}

const REACTIONS = ['😂', '🔥', '👏', '😮', '🤔', '❤️', '🎉', '👀']
const COLORS = ['#111827', '#dc2626', '#2563eb', '#16a34a', '#d97706', '#9333ea']

function drawStrokes(canvas: HTMLCanvasElement, strokes: KresliStroke[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#fffdf5'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const scale = canvas.width / 1000
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const st of strokes) {
    ctx.strokeStyle = st.c
    ctx.lineWidth = Math.max(2, st.w * scale)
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

function SaradyCanvas({
  strokes,
  editable,
  turnSeq,
  onSave,
}: {
  strokes: KresliStroke[]
  editable: boolean
  turnSeq: number
  onSave: (turnSeq: number, strokes: KresliStroke[]) => void
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  const localRef = useRef<KresliStroke[]>([])
  const drawingRef = useRef<KresliStroke | null>(null)
  const lastSentRef = useRef(0)
  const [color, setColor] = useState(COLORS[0])
  const colorRef = useRef(color)
  colorRef.current = color

  // Nový ťah = čisté plátno aj lokálne.
  useEffect(() => {
    localRef.current = []
    drawingRef.current = null
    if (ref.current) drawStrokes(ref.current, [])
  }, [turnSeq])

  // Hádači: kresba zo servera (polling). Predvádzajúci kreslí lokálne.
  useEffect(() => {
    if (!editable && ref.current) drawStrokes(ref.current, strokes)
  }, [strokes, editable])

  const pos = (e: React.PointerEvent) => {
    const rect = ref.current!.getBoundingClientRect()
    return [
      Math.round(Math.min(1000, Math.max(0, ((e.clientX - rect.left) / rect.width) * 1000))),
      Math.round(Math.min(1000, Math.max(0, ((e.clientY - rect.top) / rect.height) * 1000))),
    ]
  }
  const send = (force = false) => {
    const now = Date.now()
    if (!force && now - lastSentRef.current < 300) return
    lastSentRef.current = now
    onSave(turnSeq, localRef.current.map((s) => ({ c: s.c, w: s.w, p: [...s.p] })))
  }
  const redraw = () => {
    if (ref.current) drawStrokes(ref.current, localRef.current)
  }

  return (
    <div className="sarady-canvas-wrap">
      <canvas
        ref={ref}
        width={600}
        height={600}
        className="sarady-canvas"
        style={{ touchAction: editable ? 'none' : 'auto' }}
        aria-label={editable ? 'Kresliace plátno' : 'Kresba predvádzajúceho'}
        onPointerDown={
          editable
            ? (e) => {
                e.preventDefault()
                ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
                const [x, y] = pos(e)
                drawingRef.current = { c: colorRef.current, w: 10, p: [x, y] }
                localRef.current = [...localRef.current, drawingRef.current]
                redraw()
              }
            : undefined
        }
        onPointerMove={
          editable
            ? (e) => {
                const cur = drawingRef.current
                if (!cur) return
                const [x, y] = pos(e)
                const n = cur.p.length
                if (Math.abs(cur.p[n - 2] - x) + Math.abs(cur.p[n - 1] - y) < 4) return
                cur.p.push(x, y)
                redraw()
                send()
              }
            : undefined
        }
        onPointerUp={
          editable
            ? () => {
                drawingRef.current = null
                send(true)
              }
            : undefined
        }
        onPointerCancel={
          editable
            ? () => {
                drawingRef.current = null
                send(true)
              }
            : undefined
        }
      />
      {editable && (
        <div className="sarady-tools">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`sarady-color${color === c ? ' active' : ''}`}
              style={{ background: c }}
              aria-label={`Farba ${c}`}
              onClick={() => setColor(c)}
            />
          ))}
          <button
            type="button"
            className="btn ghost small"
            onClick={() => {
              localRef.current = localRef.current.slice(0, -1)
              redraw()
              send(true)
            }}
          >
            ↩️ Späť
          </button>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => {
              localRef.current = []
              redraw()
              send(true)
            }}
          >
            🗑️ Vymazať
          </button>
        </div>
      )}
    </div>
  )
}

export function SaradyPanel({
  view,
  players,
  myId,
  acting,
  isHost,
  onPick,
  onSkip,
  onConfirm,
  onNext,
  onReact,
  onSaveStrokes,
  onRematch,
}: {
  view: SaradyView
  players: PlayerView[]
  myId: string
  acting: boolean
  isHost: boolean
  onPick: (index: number) => void
  onSkip: () => void
  onConfirm: (guesserId: string) => void
  onNext: () => void
  onReact: (emoji: string) => void
  onSaveStrokes: (turnSeq: number, strokes: KresliStroke[]) => void
  onRematch: () => void
}) {
  const isPerformer = view.performerId === myId
  const sorted = [...players].sort((a, b) => b.score - a.score)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (view.phase !== 'performing') return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [view.phase, view.turnSeq])
  const secondsLeft = view.endsAt
    ? Math.max(0, Math.ceil((Date.parse(view.endsAt) - now) / 1000))
    : null

  // Zvuky: ding pri uhádnutí, gong pri vypršaní, fanfára vo finále.
  const lastResultKey = view.lastResult
    ? `${view.turnSeq}:${view.lastResult.word}:${view.lastResult.guessed}`
    : null
  const soundRef = useRef<string | null>(null)
  useEffect(() => {
    if (view.phase === 'reveal' && lastResultKey && soundRef.current !== lastResultKey) {
      soundRef.current = lastResultKey
      if (view.lastResult?.guessed) playDing()
      else playGong()
    }
    if (view.phase === 'finished' && soundRef.current !== 'finished') {
      soundRef.current = 'finished'
      playFinale()
    }
  }, [view.phase, lastResultKey, view.lastResult])

  const nextPerformerName = (() => {
    if (view.order.length === 0) return null
    const idx = view.order.findIndex((o) => o.id === view.performerId)
    return view.order[(idx + 1) % view.order.length]?.name ?? null
  })()
  const canAdvance =
    isHost ||
    isPerformer ||
    view.order[(view.order.findIndex((o) => o.id === view.performerId) + 1) % Math.max(1, view.order.length)]?.id === myId

  const scoreLine =
    view.playMode === 'teams' ? (
      <div className="sarady-teams" aria-label="Skóre tímov">
        {[0, 1].map((t) => (
          <div key={t} className={`sarady-team sarady-team-${t}${view.myTeam === t ? ' mine' : ''}`}>
            <strong>
              {t === 0 ? '🟡 Tím A' : '🩷 Tím B'} · {view.teamScores[t]} b.
            </strong>
            <span>{view.teamMembers[t].join(', ')}</span>
          </div>
        ))}
      </div>
    ) : (
      <ul className="players sarady-scores">
        {sorted.map((p) => (
          <li key={p.id} className={p.id === view.performerId ? 'sarady-performing' : ''}>
            <span>
              {p.id === view.performerId ? '🎭 ' : ''}
              {p.name}
            </span>
            <strong>{p.score} b.</strong>
          </li>
        ))}
      </ul>
    )

  return (
    <section className="card sarady-panel">
      <p className="muted">
        🎭 Šarády · {view.playMode === 'teams' ? 'tímy' : 'každý sám'} ·{' '}
        {view.lengthMode === 'target'
          ? `cieľ ${view.targetScore} b.`
          : `${view.totalRounds} ${view.totalRounds === 1 ? 'kolo' : 'kolá'} (každý predvádza ${view.totalRounds}×)`}
        {view.familyMode ? ' · 👨‍👩‍👧 rodinný režim' : ''}
      </p>

      {view.phase === 'picking' && (
        <>
          <h2>
            {isPerformer
              ? '🎭 Vyber si kartu'
              : `🎭 ${view.performerName ?? 'Predvádzajúci'} si vyberá kartu…`}
          </h2>
          {isPerformer && view.choices ? (
            <>
              <p className="muted">
                Tri karty: spôsob, kategória a slovo za 1, 2 alebo 3 body. Vyberáš ty —
                appka ti kategóriu nevyberie.
              </p>
              <div className="sarady-choices">
                {view.choices.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    className="sarady-choice"
                    disabled={acting}
                    onClick={() => onPick(i)}
                  >
                    <span className="sarady-choice-method">
                      {METHOD_META[c.method].icon} {METHOD_META[c.method].label}
                    </span>
                    <span className="sarady-choice-cat">{c.categoryLabel}</span>
                    <span className="sarady-choice-word">{c.word}</span>
                    <span className="sarady-choice-points">+{c.points} {c.points === 1 ? 'bod' : 'body'}</span>
                  </button>
                ))}
              </div>
              <p className="muted small">
                🚫 Ukazovanie na veci v miestnosti je zakázané. Všetko sa dá splniť v sede
                pri stole.
              </p>
            </>
          ) : (
            <div className="sarady-waiting">
              <SaradyMascotImg size={130} />
              <p className="muted">
                {view.playMode === 'teams'
                  ? view.canGuess
                    ? 'Tvoj tím bude hádať — priprav sa!'
                    : 'Háda súperný tím, vy sledujete.'
                  : 'Priprav sa hádať nahlas!'}
              </p>
            </div>
          )}
          {scoreLine}
        </>
      )}

      {view.phase === 'performing' && view.method && (
        <>
          <div className="sarady-turn-head">
            <span className="sarady-method-chip">
              {METHOD_META[view.method].icon} {METHOD_META[view.method].label}
            </span>
            <span className="sarady-cat-chip">{view.categoryLabel}</span>
            <span className="sarady-points-chip">+{view.points} b.</span>
            <span
              className={`sarady-timer${secondsLeft !== null && secondsLeft <= 10 ? ' urgent' : ''}`}
              aria-live="polite"
            >
              ⏱️ {secondsLeft ?? 60}
            </span>
          </div>
          <p className="muted small">{METHOD_META[view.method].rule}</p>
          <p className="muted small">🚫 Neukazuj na veci v miestnosti.</p>

          {isPerformer ? (
            <>
              <div className="sarady-secret">
                <span>🔒 Tajné slovo — vidíš len ty</span>
                <strong>{view.word}</strong>
              </div>
              {view.method === 'kreslenie' && (
                <SaradyCanvas
                  strokes={view.strokes}
                  editable
                  turnSeq={view.turnSeq}
                  onSave={onSaveStrokes}
                />
              )}
              <h3>✅ Kto uhádol nahlas?</h3>
              <div className="sarady-guessers">
                {view.guesserIds.map((id) => {
                  const p = players.find((pl) => pl.id === id)
                  return (
                    <button
                      key={id}
                      type="button"
                      className="btn primary sarady-guesser-btn"
                      disabled={acting}
                      onClick={() => onConfirm(id)}
                    >
                      🎉 {p?.name ?? 'Hráč'}
                    </button>
                  )
                })}
              </div>
              <button type="button" className="btn ghost big" disabled={acting} onClick={onSkip}>
                ⏭️ Preskočiť slovo (bez trestu)
              </button>
            </>
          ) : (
            <>
              <h2>
                {view.canGuess
                  ? '🗣️ Hádajte nahlas!'
                  : `👀 ${view.performerName ?? 'Predvádzajúci'} predvádza súpernému tímu`}
              </h2>
              {view.method === 'kreslenie' && (
                <SaradyCanvas
                  strokes={view.strokes}
                  editable={false}
                  turnSeq={view.turnSeq}
                  onSave={onSaveStrokes}
                />
              )}
              <div className="sarady-reactions" aria-label="Reakcie">
                {REACTIONS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    className="sarady-reaction-btn"
                    aria-label={`Reakcia ${e}`}
                    onClick={() => onReact(e)}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </>
          )}

          {view.reactions.length > 0 && (
            <p className="sarady-reaction-feed" aria-live="polite">
              {view.reactions.slice(-8).map((r, i) => (
                <span key={`${r.at}-${i}`}>
                  {r.emoji} {r.name}{' '}
                </span>
              ))}
            </p>
          )}
          {scoreLine}
        </>
      )}

      {view.phase === 'reveal' && view.lastResult && (
        <>
          <h2>
            {view.lastResult.guessed
              ? `🎉 Uhádnuté! ${view.lastResult.guesserName} +${view.lastResult.points} b.`
              : '⏰ Čas vypršal, nikto neuhádol'}
          </h2>
          <div className="sarady-secret">
            <span>
              {METHOD_META[view.lastResult.method].icon} {view.lastResult.categoryLabel} ·
              predvádzal/a {view.lastResult.performerName}
            </span>
            <strong>{view.lastResult.word}</strong>
          </div>
          {view.lastResult.guessed && (
            <p className="muted">
              Body dostáva hádajúci aj predvádzajúci
              {view.playMode === 'teams' ? ' a ich tím' : ''}: +{view.lastResult.points} b.
            </p>
          )}
          {scoreLine}
          {canAdvance ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
              ➡️ Ďalší predvádza: {nextPerformerName}
            </button>
          ) : (
            <p className="muted">Ďalší predvádza {nextPerformerName}…</p>
          )}
        </>
      )}

      {view.phase === 'finished' && (
        <>
          <h2>
            🎉{' '}
            {view.tie
              ? 'Remíza!'
              : view.playMode === 'teams'
                ? `Vyhráva ${view.winnerTeam === 0 ? '🟡 Tím A' : '🩷 Tím B'}!`
                : view.winnerNames.length
                  ? `Vyhráva ${view.winnerNames.join(' a ')}!`
                  : 'Koniec hry!'}
          </h2>
          <div className="sarady-waiting">
            <SaradyMascotImg size={130} />
          </div>
          {view.playMode === 'teams' ? (
            scoreLine
          ) : (
            <div className="sarady-podium" aria-label="Stupne víťazov">
              {sorted.slice(0, 3).map((p, i) => (
                <div key={p.id} className={`sarady-podium-step sarady-podium-${i + 1}`}>
                  <span>{['🥇', '🥈', '🥉'][i]}</span>
                  <strong>{p.name}</strong>
                  <span>{p.score} b.</span>
                </div>
              ))}
            </div>
          )}
          {view.bestPerformerNames.length > 0 && (
            <p className="sarady-best">
              🎭 Najlepší predvádzajúci: <strong>{view.bestPerformerNames.join(' a ')}</strong>
            </p>
          )}
          <h3>📊 Štatistiky večera</h3>
          <ul className="players">
            {view.stats.map((st) => (
              <li key={st.id}>
                <span>{st.name}</span>
                <strong>
                  uhádol {st.guessed}× · predviedol {st.success}/{st.performed}
                </strong>
              </li>
            ))}
          </ul>
          {isHost ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={onRematch}>
              🔁 Odvetná hra (tá istá partia a nastavenia)
            </button>
          ) : (
            <p className="muted">Odvetnú hru môže spustiť hostiteľ jedným klikom.</p>
          )}
        </>
      )}
    </section>
  )
}
