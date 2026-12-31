import { useEffect, useMemo, useRef, useState } from 'react'
import { shareGameResult } from '../lib/shareResult'
import {
  isTestMode,
  isTestPlayerName,
  type BingoClaim,
  type BingoView,
  type PlayerView,
} from '../lib/game'
import { playFinale } from '../lib/sounds'
import { useAutoAdvance } from '../lib/autoAdvance'
import { skPlural } from '../lib/sk'
import './bingo.css'

/**
 * 🎱 Bingo (22. 12. 2026, brožúra brozura-bingo).
 * Číslo sa ukáže veľké ako loptička z osudia, NEČÍTA sa nahlas a appka
 * ho na karte nezvýrazňuje (poznámky/nie Daniela). Zvuk len pri BINGU.
 */

const LETTERS = ['B', 'I', 'N', 'G', 'O']
const STATS_KEY = 'blizko-bingo-stats-v1'

interface BingoStats {
  wins: number
  fastest: number | null
  seen: string[]
}

function readStats(): BingoStats {
  try {
    const raw = localStorage.getItem(STATS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BingoStats>
      return {
        wins: parsed.wins ?? 0,
        fastest: parsed.fastest ?? null,
        seen: Array.isArray(parsed.seen) ? parsed.seen.slice(-50) : [],
      }
    }
  } catch {
    /* ignore */
  }
  return { wins: 0, fastest: null, seen: [] }
}

function BingoCard({
  card,
  marked,
  drawn,
  golden,
  winCells,
  onTap,
  small,
}: {
  card: number[]
  marked: Set<number>
  drawn: Set<number>
  golden: Set<number>
  winCells?: Set<number>
  onTap?: (n: number) => void
  small?: boolean
}) {
  return (
    <div className={`bingo-card${small ? ' bingo-card-small' : ''}`} role="grid" aria-label="Bingo karta">
      {LETTERS.map((l) => (
        <div key={l} className="bingo-card-letter" aria-hidden="true">
          {l}
        </div>
      ))}
      {card.map((n, i) => {
        if (n === 0) {
          return (
            <div
              key={i}
              className={`bingo-cell bingo-cell-free${winCells?.has(i) ? ' bingo-cell-win' : ''}`}
              aria-label="Stred zadarmo"
            >
              ⭐
            </div>
          )
        }
        const isMarked = marked.has(n)
        const isDrawn = drawn.has(n)
        const cls = [
          'bingo-cell',
          isMarked ? 'bingo-cell-marked' : '',
          golden.has(n) ? 'bingo-cell-golden' : '',
          winCells?.has(i) ? 'bingo-cell-win' : '',
        ]
          .filter(Boolean)
          .join(' ')
        if (!onTap) {
          return (
            <div key={i} className={cls}>
              {n}
            </div>
          )
        }
        return (
          <button
            key={i}
            type="button"
            className={cls}
            disabled={!isDrawn}
            aria-pressed={isMarked}
            aria-label={`Číslo ${n}${isMarked ? ', označené' : ''}`}
            onClick={() => onTap(n)}
          >
            {n}
          </button>
        )
      })}
    </div>
  )
}

export function BingoPanel({
  view,
  players,
  myId,
  gameId,
  acting,
  isHost,
  onDrawControl,
  onMark,
  onClaim,
  onNext,
  onRematch,
}: {
  view: BingoView
  players: PlayerView[]
  myId: string
  gameId: string
  acting: boolean
  isHost: boolean
  onDrawControl: (
    action: 'start' | 'pause' | 'resume' | 'drawNow',
    auto?: boolean,
  ) => Promise<string | null>
  onMark: (n: number) => void
  onClaim: () => Promise<string | null>
  onNext: () => Promise<string | null>
  onRematch: () => void
}) {
  const [claimMsg, setClaimMsg] = useState<string | null>(null)
  // Jedno odoslanie „Ďalšie kolo / Finále“ na kolo: po úspechu tlačidlo
  // ostáva vypnuté, kým refresh neprinesie nové kolo/finále (inak by
  // druhý ťuk na ešte viditeľné tlačidlo ukončenie zopakoval). Pri
  // chybe sa znova povolí.
  const [nextSentFor, setNextSentFor] = useState<string | null>(null)
  const nextKey = `${view.round}:${view.phase}`
  const [shareNote, setShareNote] = useState<string | null>(null)
  const [stats, setStats] = useState<BingoStats>(() => readStats())
  const claimsRef = useRef(view.claims.length)
  const drawnSet = new Set(view.drawn)
  const markedSet = new Set(view.myMarked)
  const goldenSet = new Set(view.golden)
  const myClaim = view.claims.find((c) => c.playerId === myId) ?? null
  const sorted = [...players].sort((a, b) => b.score - a.score)

  // Fanfára len pri BINGU (poznámka Daniela k zvuku).
  useEffect(() => {
    if (view.claims.length > claimsRef.current) playFinale()
    claimsRef.current = view.claims.length
  }, [view.claims.length])

  // Štatistiky hráča: počet výhier a najrýchlejšie bingo (lokálne).
  useEffect(() => {
    if (!myClaim || myClaim.place !== 1) return
    if (isTestMode() || players.some((p) => !p.isBot && isTestPlayerName(p.name))) return
    const key = `${gameId}:${view.round}:${myClaim.at}`
    setStats((prev) => {
      if (prev.seen.includes(key)) return prev
      const next: BingoStats = {
        wins: prev.wins + 1,
        fastest:
          prev.fastest == null ? myClaim.drawnCount : Math.min(prev.fastest, myClaim.drawnCount),
        seen: [...prev.seen, key].slice(-50),
      }
      try {
        localStorage.setItem(STATS_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }, [myClaim, gameId, view.round])

  // Automatické losovanie: telefón hostiteľa po tempe posunie ďalšie číslo.
  // Pri zlyhaní sa losovanie opakuje, kým nextDrawAt ostáva rovnaké.
  const drawDelayMs = useMemo(
    () => (view.nextDrawAt ? Math.max(0, Date.parse(view.nextDrawAt) - Date.now()) : 0),
    [view.nextDrawAt],
  )
  useAutoAdvance({
    active: isHost && view.phase === 'drawing' && !view.paused && !!view.nextDrawAt,
    key: `bingo-draw:${view.round}:${view.nextDrawAt}`,
    delayMs: drawDelayMs,
    retryMs: 1500,
    action: () => onDrawControl('drawNow', true),
  })

  const shareResult = async () => {
    const medals = ['🥇', '🥈', '🥉']
    const r = await shareGameResult({
      title: '🎱 Bingo',
      subtitle: view.winnerNames.length
        ? `Vyhráva ${view.winnerNames.join(' a ')}!`
        : 'Koniec hry!',
      lines: sorted.map((pl, i) => `${medals[i] ?? `${i + 1}.`} ${pl.name} — ${pl.score} b`),
      bg: ['#831843', '#1c0510'],
      fileName: 'bingo-vysledky.png',
    })
    setShareNote(
      r === 'downloaded'
        ? 'Obrázok stiahnutý a text skopírovaný ✓'
        : r === 'copied'
          ? 'Text výsledku skopírovaný ✓'
          : null,
    )
  }

  const claimLine = (c: BingoClaim) => (
    <li key={`${c.playerId}-${c.at}`} className="bingo-claim">
      <span>
        {c.place === 1 ? '🥇' : c.place === 2 ? '🥈' : '🥉'} <strong>{c.name}</strong> —{' '}
        {c.patternLabel} po {c.drawnCount} číslach
      </span>
      <strong>+{c.points} b</strong>
    </li>
  )

  return (
    <section className="card bingo-panel">
      {(view.claims.length > 0 || view.phase === 'finished') && (
        <div className="bingo-confetti" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <span
              key={i}
              style={{
                left: `${(i * 41) % 100}%`,
                animationDelay: `${(i % 8) * 0.18}s`,
                background: ['#f43f5e', '#facc15', '#38bdf8', '#4ade80', '#c084fc'][i % 5],
              }}
            />
          ))}
        </div>
      )}
      <p className="muted">
        🎱 Bingo · kolo {view.round}
        {view.lengthMode === 'rounds' ? `/${view.totalRounds}` : ` · cieľ ${view.targetScore} b`} ·{' '}
        vzor: <strong>{view.patternLabel}</strong>
        {view.solo ? ' · sólo proti appke' : ''}
      </p>

      {view.phase === 'ready' && (
        <>
          <h2>Karty sú rozdané! 🎱</h2>
          <p className="muted">
            {isHost
              ? 'Keď bude partia pripravená, spusti losovanie. Čísla budú padať automaticky.'
              : 'Čaká sa, kým hostiteľ spustí losovanie.'}
          </p>
          {isHost && (
            <button
              type="button"
              className="btn primary big"
              disabled={acting}
              onClick={() => onDrawControl('start')}
            >
              ▶️ Spustiť losovanie
            </button>
          )}
        </>
      )}

      {(view.phase === 'drawing' || view.phase === 'roundEnd') && (
        <>
          <div className="bingo-ball-wrap" aria-live="polite">
            {view.current != null ? (
              <div key={view.drawn.length} className="bingo-ball">
                <span className="bingo-ball-letter">{view.currentLabel?.split(' ')[0]}</span>
                <span className="bingo-ball-number">{view.current}</span>
                {goldenSet.has(view.current) && <span className="bingo-ball-golden">⭐ zlaté +5</span>}
              </div>
            ) : (
              <div className="bingo-ball bingo-ball-waiting">
                <span className="bingo-ball-number">?</span>
              </div>
            )}
            <p className="muted small">
              Vylosovaných {view.drawn.length}/75 · tempo {view.tempoSeconds} s
              {view.paused ? ' · ⏸️ pozastavené' : ''}
            </p>
          </div>

          {view.drawn.length > 0 && (
            <div className="bingo-history" aria-label="História vylosovaných čísel">
              {view.drawn.map((n) => (
                <span
                  key={n}
                  className={`bingo-history-chip${n === view.current ? ' bingo-history-current' : ''}${goldenSet.has(n) ? ' bingo-history-golden' : ''}`}
                >
                  {n}
                </span>
              ))}
            </div>
          )}

          {isHost && view.phase === 'drawing' && (
            <div className="row center-row bingo-host-controls">
              {view.paused ? (
                <button
                  type="button"
                  className="btn primary"
                  disabled={acting}
                  onClick={() => onDrawControl('resume')}
                >
                  ▶️ Pokračovať v losovaní
                </button>
              ) : (
                <button
                  type="button"
                  className="btn"
                  disabled={acting}
                  onClick={() => onDrawControl('pause')}
                >
                  ⏸️ Pozastaviť
                </button>
              )}
              <button
                type="button"
                className="btn ghost"
                disabled={acting || view.paused}
                onClick={() => onDrawControl('drawNow')}
              >
                🎱 Ďalšie číslo hneď
              </button>
            </div>
          )}
        </>
      )}

      {view.myCards.map((card, idx) => (
        <div key={idx} className="bingo-my-card">
          {view.myCards.length > 1 && <p className="muted small">Karta {idx + 1}</p>}
          <BingoCard
            card={card}
            marked={markedSet}
            drawn={drawnSet}
            golden={goldenSet}
            winCells={
              myClaim && myClaim.cardIndex === idx ? new Set(myClaim.cells) : undefined
            }
            onTap={view.phase === 'drawing' ? onMark : undefined}
          />
        </div>
      ))}

      {view.solo && view.appCard && (
        <div className="bingo-app-card">
          <p className="muted small">🤖 Karta appky · appka má {view.appScore} b</p>
          <BingoCard
            card={view.appCard}
            marked={new Set(view.appMarked)}
            drawn={drawnSet}
            golden={goldenSet}
            winCells={
              view.claims[0]?.playerId === 'app' ? new Set(view.claims[0].cells) : undefined
            }
            small
          />
        </div>
      )}

      {view.phase === 'drawing' && !myClaim && (
        <>
          {view.myPenaltyLeft > 0 ? (
            <p className="bingo-penalty" role="alert">
              🚫 Po falošnom BINGU vynechávaš ešte {view.myPenaltyLeft}{' '}
              {view.myPenaltyLeft === 1 ? 'losovanie' : 'losovaní'}.
            </p>
          ) : (
            <button
              type="button"
              className="btn bingo-claim-btn"
              disabled={acting}
              onClick={() => {
                void onClaim().then((msg) => setClaimMsg(msg))
              }}
            >
              🎱 BINGO!
            </button>
          )}
          {claimMsg && (
            <p className="muted" role="status">
              {claimMsg}
            </p>
          )}
          <p className="muted small">
            Označuj si vylosované čísla ťuknutím. Keď máš vzor, zakrič BINGO! — appka ho
            skontroluje. Falošné BINGO = vynecháš 3 losovania.
          </p>
        </>
      )}

      {view.claims.length > 0 && (
        <>
          <h3>🏆 BINGO v tomto kole</h3>
          <ul className="players">{view.claims.map(claimLine)}</ul>
          {view.phase === 'roundEnd' &&
            view.claims
              .filter((c) => c.playerId !== myId && c.playerId !== 'app')
              .map((c) => (
                <div key={`card-${c.playerId}-${c.at}`} className="bingo-winner-card">
                  <p className="muted small">
                    Víťazná karta: {c.name} ({c.patternLabel})
                  </p>
                  <BingoCard
                    card={c.card}
                    marked={drawnSet}
                    drawn={drawnSet}
                    golden={goldenSet}
                    winCells={new Set(c.cells)}
                    small
                  />
                </div>
              ))}
        </>
      )}

      {view.phase === 'roundEnd' && (
        <>
          <h2>Koniec kola {view.round}</h2>
          <ul className="players">
            {sorted.map((p, i) => (
              <li key={p.id}>
                <span>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} {p.name}
                </span>
                <strong>{p.score} b.</strong>
              </li>
            ))}
            {view.solo && (
              <li>
                <span>🤖 Appka</span>
                <strong>{view.appScore} b.</strong>
              </li>
            )}
          </ul>
          {isHost ? (
            <button
              type="button"
              className="btn primary big"
              disabled={acting || nextSentFor === nextKey}
              onClick={() => {
                setNextSentFor(nextKey)
                void onNext().then((err) => {
                  if (err) setNextSentFor(null)
                })
              }}
            >
              {view.lengthMode === 'rounds' && view.round >= view.totalRounds
                ? '🏆 Finále'
                : '➡️ Ďalšie kolo'}
            </button>
          ) : (
            <p className="muted">Čaká sa na hostiteľa…</p>
          )}
        </>
      )}

      {view.phase === 'finished' && (
        <>
          <h2>
            🎉{' '}
            {view.winnerNames.length
              ? `Vyhráva ${view.winnerNames.join(' a ')}!`
              : 'Koniec hry!'}
          </h2>
          <div className="bingo-podium" aria-label="Stupne víťazov">
            {sorted.slice(0, 3).map((p, i) => (
              <div key={p.id} className={`bingo-podium-step bingo-podium-${i + 1}`}>
                <span className="bingo-podium-medal">{['🥇', '🥈', '🥉'][i]}</span>
                <span className="bingo-podium-name">{p.name}</span>
                <strong>{p.score} b.</strong>
              </div>
            ))}
          </div>
          <ul className="players">
            {sorted.map((p, i) => (
              <li key={p.id}>
                <span>
                  {i + 1}. {p.name}
                </span>
                <strong>{p.score} b.</strong>
              </li>
            ))}
            {view.solo && (
              <li>
                <span>🤖 Appka</span>
                <strong>{view.appScore} b.</strong>
              </li>
            )}
          </ul>
          <p className="muted small">
            📊 Tvoje štatistiky: výhier {stats.wins}
            {stats.fastest != null ? ` · najrýchlejšie bingo po ${stats.fastest} ${skPlural(stats.fastest, 'čísle', 'číslach', 'číslach')}` : ''}
          </p>
          <button type="button" className="btn big" onClick={() => void shareResult()}>
            📤 Zdieľať výsledok
          </button>
          {shareNote && <p className="muted small">{shareNote}</p>}
          {isHost && (
            <button type="button" className="btn primary big" disabled={acting} onClick={onRematch}>
              🔁 Ešte raz
            </button>
          )}
        </>
      )}
    </section>
  )
}
