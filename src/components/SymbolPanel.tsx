import { useEffect, useRef, useState } from 'react'
import type { PlayerView, SymbolView } from '../lib/game'
import {
  SYMBOL_COLORS,
  SYMBOL_COLORS_ACC,
  SYMBOL_SHAPES,
  SYMBOL_SHAPES_PL,
  symbolAssignments,
  symbolSegmentIndex,
  symbolTargetAt,
  symbolTickAt,
  type SymbolKind,
} from '../lib/symbolLogic'
import {
  playObrazokCorrect,
  playObrazokWrong,
  playWinJingle,
} from '../lib/sounds'
import { shareGameResult } from '../lib/shareResult'
import { useAutoAdvance } from '../lib/autoAdvance'
import { sekundaWord } from '../lib/sk'
import './symbol.css'

export const SYMBOL_HEX = ['#ef4444', '#3b82f6', '#eab308', '#22c55e', '#ec4899', '#6b7280']

/** Maskot chobotnice (Daniel schválil 18. 12. 2026), čisto vystrihnutý. */
let octopusPromise: Promise<string> | null = null
export function OctopusMascot({ size = 110 }: { size?: number }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!octopusPromise) {
      octopusPromise = fetch('/maskoti/chobotnica.b64.txt')
        .then((r) => { if (!r.ok) throw new Error('chobotnica'); return r.text() })
        .then((t) => `data:image/webp;base64,${t.replace(/\s/g, '')}`)
      octopusPromise.catch(() => { octopusPromise = null })
    }
    let alive = true
    octopusPromise.then((u) => { if (alive) setUrl(u) }).catch(() => {})
    return () => { alive = false }
  }, [])
  if (!url) return null
  return <img className="symbol-mascot" src={url} alt="" aria-hidden="true" draggable={false} style={{ height: size, width: 'auto' }} />
}

export function SymbolShape({
  shape,
  color,
  size = 120,
  golden = false,
}: {
  shape: number
  color: number
  size?: number
  golden?: boolean
}) {
  const fill = golden ? '#fbbf24' : SYMBOL_HEX[color]
  const common = {
    fill,
    stroke: 'rgba(0,0,0,0.55)',
    strokeWidth: 5,
    strokeLinejoin: 'round' as const,
  }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="symbol-shape">
      {shape === 0 && (
        <path
          d="M50 86 C20 62 10 44 10 30 C10 16 20 8 32 8 C42 8 48 14 50 20 C52 14 58 8 68 8 C80 8 90 16 90 30 C90 44 80 62 50 86 Z"
          {...common}
        />
      )}
      {shape === 1 && (
        <path
          d="M50 6 L61 38 L95 38 L67 58 L78 92 L50 71 L22 92 L33 58 L5 38 L39 38 Z"
          {...common}
        />
      )}
      {shape === 2 && <path d="M56 4 L18 56 L42 56 L34 96 L82 40 L56 40 Z" {...common} />}
      {shape === 3 && <circle cx="50" cy="50" r="42" {...common} />}
      {shape === 4 && <path d="M50 8 L94 88 L6 88 Z" {...common} />}
      {/* Vzor navyše, aby tvary šli rozlíšiť aj bez farieb. */}
      <circle cx="50" cy="50" r="7" fill="rgba(255,255,255,0.85)" />
    </svg>
  )
}

function kindIcon(kind: SymbolKind): string {
  if (kind === 'bomb') return '💣'
  if (kind === 'freeze') return '❄️'
  if (kind === 'joker') return '🃏'
  return ''
}

export function SymbolPanel({
  view,
  players,
  myId,
  isHost,
  acting,
  serverNow,
  soundOn,
  onTap,
  onAdvance,
  onRematch,
}: {
  view: SymbolView
  players: PlayerView[]
  myId: string
  isHost: boolean
  acting: boolean
  serverNow?: string
  soundOn: boolean
  onTap: (tick: number) => void
  onAdvance: (intent: 'timeout' | 'next' | 'skipPractice') => Promise<string | null>
  onRematch: () => void
}) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const offsetRef = useRef(0)
  useEffect(() => {
    if (serverNow) offsetRef.current = Date.parse(serverNow) - Date.now()
  }, [serverNow])
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now() + offsetRef.current), 50)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    if (view.phase === 'finished' || view.phase === 'lobby') return
    let sentinel: { release(): Promise<void> } | null = null
    let alive = true
    const acquire = async () => {
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock
        if (wl && document.visibilityState === 'visible') sentinel = await wl.request('screen')
      } catch { /* bez wake locku hra beží ďalej */ }
    }
    const onVis = () => { if (alive && document.visibilityState === 'visible' && !sentinel) void acquire() }
    void acquire()
    document.addEventListener('visibilitychange', onVis)
    return () => { alive = false; document.removeEventListener('visibilitychange', onVis); void sentinel?.release().catch(() => {}) }
  }, [view.phase])

  const lastSeqRef = useRef(0)
  const [flash, setFlash] = useState<string | null>(null)
  const [shareNote, setShareNote] = useState<string | null>(null)
  useEffect(() => {
    const ev = view.lastEvent
    if (!ev || ev.seq === lastSeqRef.current) return
    lastSeqRef.current = ev.seq
    const label =
      ev.kind === 'bomb'
        ? `💥 Bomba! ${ev.name} ${ev.points}`
        : ev.kind === 'freeze'
          ? `❄️ ${ev.frozenName ?? ''} je zmrazený!`
          : ev.kind === 'golden'
            ? `⭐ Zlatý symbol! ${ev.name} +${ev.points}`
            : ev.kind === 'wrong'
              ? `❌ ${ev.name} ${ev.points}`
              : `✅ ${ev.name} +${ev.points}`
    setFlash(label)
    if (soundOn) {
      if (ev.kind === 'wrong' || ev.kind === 'bomb') playObrazokWrong()
      else playObrazokCorrect()
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(ev.kind === 'bomb' ? [80, 40, 80] : 40)
      }
    }
    const t = window.setTimeout(() => setFlash(null), 1400)
    return () => window.clearTimeout(t)
  }, [view.lastEvent, soundOn])

  // Timeout posun sa pri zlyhaní opakuje, kým fáza/kolo ostávajú rovnaké.
  const timeoutDue =
    ((view.phase === 'practice' || view.phase === 'playing') && nowMs >= view.endsAt) ||
    (view.phase === 'countdown' && nowMs >= view.startedAt)
  useAutoAdvance({
    active: timeoutDue,
    key: `symbol-timeout:${view.phase}:${view.round}:${view.endsAt}:${view.startedAt}`,
    delayMs: 0,
    retryMs: 1500,
    action: () => onAdvance('timeout'),
  })

  const me = players.find((p) => p.id === myId)
  const myIdx = view.playerIds.indexOf(myId)
  const sorted = [...players].sort((a, b) => b.score - a.score)

  if (view.phase === 'finished') {
    return (
      <section className="card center symbol-card">
        <div className="symbol-confetti" aria-hidden="true">🎉⭐🎊💣🎉</div>
        <OctopusMascot size={130} />
        <h2>🏆 {view.winnerNames.length ? view.winnerNames.join(' a ') : 'Bez víťaza'}</h2>
        <p className="muted">Horúci symbol — konečné poradie</p>
        <ol className="symbol-podium">
          {sorted.map((p, i) => (
            <li key={p.id} className={i === 0 ? 'symbol-podium-first' : ''}>
              <span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} {p.name}{p.id === myId ? ' (ty)' : ''}</span>
              <strong>{p.score} b</strong>
            </li>
          ))}
        </ol>
        {view.stats.length > 0 && (
          <ul className="symbol-stats">
            {view.stats.map((st) => (
              <li key={st.name}>
                {st.name}: ✅ {st.correct} · ❌ {st.wrong} · 💣 {st.bombs} · ⭐ {st.golden} · ❄️ {st.freezes}
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="btn big"
          onClick={() => {
            const medals = ['🥇', '🥈', '🥉']
            void shareGameResult({
              title: '🔥 Horúci symbol',
              subtitle: view.winnerNames.length ? `Vyhráva ${view.winnerNames.join(' a ')}!` : 'Koniec hry!',
              lines: sorted.map((pl, i) => `${medals[i] ?? `${i + 1}.`} ${pl.name} — ${pl.score} b`),
              bg: ['#0f766e', '#831843'],
              fileName: 'horuci-symbol-vysledky.png',
            }).then((r) =>
              setShareNote(r === 'downloaded' ? 'Obrázok stiahnutý a text skopírovaný ✓' : r === 'copied' ? 'Text výsledku skopírovaný ✓' : null),
            )
          }}
        >
          📤 Zdieľať výsledok
        </button>
        {shareNote && <p className="muted small">{shareNote}</p>}
        {isHost ? (
          <button type="button" className="btn primary big" disabled={acting} onClick={() => { if (soundOn) playWinJingle(); onRematch() }}>
            🔄 Odveta — rovnaká partia
          </button>
        ) : (
          <p className="muted">Odveta môže spustiť hostiteľ.</p>
        )}
      </section>
    )
  }

  if (view.phase === 'roundEnd') {
    const roundMap = new Map(view.roundPoints.map((r) => [r.name, r.points]))
    return (
      <section className="card center symbol-card">
        <OctopusMascot size={90} />
        <h2>🏁 Koniec {view.round}. kola</h2>
        <ol className="symbol-podium">
          {sorted.map((p, i) => (
            <li key={p.id}>
              <span>{i + 1}. {p.name}{p.id === myId ? ' (ty)' : ''}</span>
              <strong>{p.score} b{roundMap.has(p.name) ? ` (${(roundMap.get(p.name) ?? 0) >= 0 ? '+' : ''}${roundMap.get(p.name)})` : ''}</strong>
            </li>
          ))}
        </ol>
        {view.round + 1 >= view.totalRounds && (
          <p className="symbol-finale-note">🔥 Posledné kolo = dvojnásobné body!</p>
        )}
        {isHost ? (
          <button type="button" className="btn primary big" disabled={acting} onClick={() => onAdvance('next')}>
            ▶️ Ďalšie kolo ({view.round + 1}/{view.totalRounds})
          </button>
        ) : (
          <p className="muted">Ďalšie kolo spustí hostiteľ.</p>
        )}
      </section>
    )
  }

  const phase =
    view.phase === 'countdown' && nowMs >= view.startedAt
      ? view.round === 0
        ? 'practice'
        : 'playing'
      : view.phase
  const elapsedSec = Math.max(0, (nowMs - view.startedAt) / 1000)
  const target = symbolTargetAt(view.targets, elapsedSec)
  const segment = symbolSegmentIndex(view.targets, elapsedSec)
  const assignments = symbolAssignments(
    view.seed,
    phase === 'practice' ? 0 : view.round,
    segment,
    Math.max(1, view.playerIds.length),
    target.mode,
  )
  const myTarget = myIdx >= 0 ? assignments[myIdx] : assignments[0]
  const targetText =
    target.mode === 'color'
      ? `Zbieraj ${SYMBOL_COLORS_ACC[myTarget.color]}!`
      : target.mode === 'shape'
        ? `Zbieraj ${SYMBOL_SHAPES_PL[myTarget.shape]}!`
        : `Zbieraj ${SYMBOL_COLORS_ACC[myTarget.color]} ${SYMBOL_SHAPES_PL[myTarget.shape]}!`
  const totalSec = Math.max(1, (view.endsAt - view.startedAt) / 1000)
  const leftSec = Math.max(0, Math.ceil((view.endsAt - nowMs) / 1000))
  const tick = Math.floor((nowMs - view.startedAt) / view.tickMs)
  const info =
    phase === 'practice' || phase === 'playing'
      ? symbolTickAt(
          view.seed,
          phase === 'practice' ? 0 : view.round,
          Math.max(0, tick),
          Math.max(1, view.playerIds.length),
          view.targets,
          view.toggles,
          view.tickMs,
        )
      : null
  const claimKey = info ? `${phase}:${view.round}:${info.tick}` : ''
  const claimed = info ? !!view.claims[claimKey] : false
  const onMyPhone = info != null && info.phoneIdx === myIdx
  const frozenLeft = Math.max(0, Math.ceil(((view.frozenUntil[myId] ?? 0) - nowMs) / 1000))
  const finale = phase === 'playing' && view.round >= view.totalRounds

  return (
    <section className="card center symbol-card">
      <div className="symbol-head">
        <span>
          {phase === 'practice'
            ? '🧪 Cvičné kolo'
            : phase === 'countdown'
              ? '📱 Položte telefóny na stôl!'
              : `🔥 Kolo ${view.round}/${view.totalRounds}${finale ? ' · FINÁLE ×2' : ''}`}
        </span>
        <strong>{me ? `${me.score} b` : ''}</strong>
      </div>
      <div className="symbol-target">
        <SymbolShape shape={target.mode === 'color' ? 3 : myTarget.shape} color={target.mode === 'shape' ? 5 : myTarget.color} size={54} />
        <div>
          <strong>{targetText}</strong>
          <span className="muted small">
            {target.mode === 'color' ? `Tvoja farba: ${SYMBOL_COLORS[myTarget.color]}` : target.mode === 'shape' ? `Tvoj tvar: ${SYMBOL_SHAPES[myTarget.shape]}` : `Tvoj symbol: ${SYMBOL_COLORS[myTarget.color]} ${SYMBOL_SHAPES[myTarget.shape]}`} — klikaj naň na ktoromkoľvek telefóne na stole!
          </span>
        </div>
      </div>
      <div className="symbol-timer" aria-label={`Ostáva ${leftSec} ${sekundaWord(leftSec)}`}>
        <div
          className="symbol-timer-bar"
          style={{ width: `${Math.max(0, Math.min(100, (leftSec / totalSec) * 100))}%` }}
        />
        <span>{phase === 'countdown' ? Math.max(0, Math.ceil((view.startedAt - nowMs) / 1000)) : leftSec} s</span>
      </div>

      {frozenLeft > 0 && <p className="muted small">❄️ Si zmrazený ešte {frozenLeft} s — body teraz nedostaneš.</p>}
      {phase === 'countdown' ? (
        <div className="symbol-stage symbol-stage-wait">
          <div className="symbol-countdown">{Math.max(1, Math.ceil((view.startedAt - nowMs) / 1000))}</div>
          <p>Telefóny na stôl, obrazovkou hore. Symboly budú blikať na rôznych telefónoch!</p>
        </div>
      ) : onMyPhone && info && !claimed ? (
        <button
          type="button"
          className={`symbol-stage symbol-stage-tap${info.kind === 'bomb' ? ' symbol-stage-bomb' : ''}`}
          onClick={() => onTap(info.tick)}
          aria-label="Ťuknúť na symbol"
        >
          {info.kind === 'normal' || info.kind === 'golden' ? (
            <SymbolShape shape={info.shape} color={info.color} size={190} golden={info.kind === 'golden'} />
          ) : (
            <span className="symbol-big-emoji">{kindIcon(info.kind)}</span>
          )}
          <span className="symbol-stage-hint">
            {info.kind === 'bomb'
              ? '💣 Bomba! Neklikaj!'
              : info.kind === 'golden'
                ? '⭐ Zlatý symbol +3!'
                : info.kind === 'joker'
                  ? '🃏 Žolík +1!'
                  : info.kind === 'freeze'
                    ? '❄️ Mráz pre súpera!'
                    : info.color === 5
                      ? 'Sivý symbol nepatrí nikomu — neklikať!'
                      : 'Ťukni, ak je to tvoj symbol!'}
          </span>
        </button>
      ) : (
        <div className="symbol-stage symbol-stage-wait">
          <div className="symbol-big-emoji">👀</div>
          <p><strong>Sleduj stôl!</strong></p>
          <p className="muted small">
            {claimed
              ? 'Symbol už niekto stihol…'
              : 'Symbol práve svieti na inom telefóne. Ak je tvoj, rýchlo naň klikni tam!'}
          </p>
        </div>
      )}

      {flash && <div className="symbol-flash" role="status">{flash}</div>}
      {phase === 'practice' && isHost && (
        <button type="button" className="btn ghost" disabled={acting} onClick={() => onAdvance('skipPractice')}>
          ⏭️ Preskočiť cvičné kolo
        </button>
      )}
      <ol className="symbol-mini-scores">
        {sorted.map((p) => (
          <li key={p.id} className={p.id === myId ? 'me' : ''}>
            {p.name} <strong>{p.score}</strong>
          </li>
        ))}
      </ol>
    </section>
  )
}
