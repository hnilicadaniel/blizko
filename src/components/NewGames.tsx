// Panely troch nových hier (11. 12. 2026): 💭 Na jednej vlne, 🤐 Neprezraď!,
// 🧠 Krčmový kvíz. Rozhodnutia Daniela z brožúry brozurka-nove-hry-2.
import { useEffect, useRef, useState } from 'react'
import * as game from '../lib/game'
import type { PlayerView } from '../lib/game'
import {
  playBuzzer,
  playDing,
  playFinale,
  playWinJingle,
  startTicking,
  stopTicking,
} from '../lib/sounds'

function useCountdown(endsAt: string | null): number | null {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!endsAt) return
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [endsAt])
  if (!endsAt) return null
  return Math.max(0, Math.ceil((Date.parse(endsAt) - now) / 1000))
}

function bodWord(n: number): string {
  return n === 1 ? 'bod' : n >= 2 && n <= 4 ? 'body' : 'bodov'
}

/** Zdieľanie výsledku ako obrázok (canvas) — vzor ostatných režimov. */
async function shareResultImage(opts: {
  title: string
  subtitle: string
  lines: string[]
  bg: [string, string]
  fileName: string
}): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 1000
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const grad = ctx.createLinearGradient(0, 0, 0, 1000)
  grad.addColorStop(0, opts.bg[0])
  grad.addColorStop(1, opts.bg[1])
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 800, 1000)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.font = '900 64px system-ui, sans-serif'
  ctx.fillText(opts.title, 400, 140)
  ctx.font = '700 34px system-ui, sans-serif'
  ctx.fillText(opts.subtitle, 400, 210)
  ctx.font = '600 32px system-ui, sans-serif'
  opts.lines.slice(0, 14).forEach((line, i) => {
    ctx.fillText(line, 400, 320 + i * 52)
  })
  ctx.font = '700 30px system-ui, sans-serif'
  ctx.fillText('?BLIZKO! · blizko.win', 400, 930)
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
  if (!blob) return
  const file = new File([blob], opts.fileName, { type: 'image/png' })
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ files: [file], title: opts.title })
      return
    } catch {
      /* zrušené zdieľanie → stiahnutie */
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = opts.fileName
  a.click()
  URL.revokeObjectURL(url)
}

// --- Maskoti ---------------------------------------------------------------

/** Iskriaci mozog (AD1 C). */
export function BrainSparkSvg({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <path
        d="M60 22 C48 12 30 18 28 34 C16 40 14 58 24 66 C20 80 32 92 46 90 C52 98 68 98 74 90 C88 92 100 80 96 66 C106 58 104 40 92 34 C90 18 72 12 60 22 Z"
        fill="#c4b5fd"
        stroke="#6d28d9"
        strokeWidth="4"
      />
      <path d="M60 24 V88 M38 44 q10 6 4 16 M82 44 q-10 6 -4 16 M44 72 q8-6 16 0" stroke="#6d28d9" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <circle cx="48" cy="56" r="4" fill="#312e81" />
      <circle cx="72" cy="56" r="4" fill="#312e81" />
      <path d="M50 70 q10 7 20 0" stroke="#312e81" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M18 22 l3 8 8 3 -8 3 -3 8 -3-8 -8-3 8-3z M102 14 l2.4 6.4 6.4 2.4 -6.4 2.4 -2.4 6.4 -2.4-6.4 -6.4-2.4 6.4-2.4z M104 84 l2 5.4 5.4 2 -5.4 2 -2 5.4 -2-5.4 -5.4-2 5.4-2z" fill="#facc15" />
    </svg>
  )
}

/** Zámok s očami (ND1 C). */
export function LockEyesSvg({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M38 52 V38 a22 22 0 0 1 44 0 v14" fill="none" stroke="#1f2937" strokeWidth="10" />
      <rect x="24" y="50" width="72" height="56" rx="12" fill="#dc2626" stroke="#7f1d1d" strokeWidth="4" />
      <path d="M24 66 h72 M24 90 h72" stroke="#111827" strokeWidth="7" opacity="0.55" />
      <circle cx="46" cy="76" r="8" fill="#fff" />
      <circle cx="74" cy="76" r="8" fill="#fff" />
      <circle cx="49" cy="76" r="3.6" fill="#111827" />
      <circle cx="77" cy="76" r="3.6" fill="#111827" />
      <circle cx="60" cy="95" r="5" fill="#111827" />
      <rect x="57.5" y="95" width="5" height="9" rx="2" fill="#111827" />
    </svg>
  )
}

/** Sova s okuliarmi a krígľom (KD1 A). */
export function OwlBeerSvg({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="56" cy="64" rx="34" ry="40" fill="#92400e" />
      <ellipse cx="56" cy="76" rx="22" ry="26" fill="#fde68a" />
      <path d="M28 36 l10 10 M84 36 l-10 10" stroke="#92400e" strokeWidth="8" strokeLinecap="round" />
      <circle cx="42" cy="52" r="13" fill="#fff" />
      <circle cx="70" cy="52" r="13" fill="#fff" />
      <circle cx="42" cy="52" r="5" fill="#111827" />
      <circle cx="70" cy="52" r="5" fill="#111827" />
      <circle cx="42" cy="52" r="15" fill="none" stroke="#facc15" strokeWidth="3.5" />
      <circle cx="70" cy="52" r="15" fill="none" stroke="#facc15" strokeWidth="3.5" />
      <path d="M57 52 h-2 M27 50 l-8-4 M85 50 l8-4" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M50 66 h12 l-6 8z" fill="#f59e0b" />
      <g>
        <rect x="88" y="70" width="20" height="28" rx="3" fill="#f59e0b" stroke="#92400e" strokeWidth="3" />
        <path d="M108 76 h6 a6 6 0 0 1 0 14 h-6" fill="none" stroke="#92400e" strokeWidth="4" />
        <circle cx="93" cy="68" r="6" fill="#fff7ed" />
        <circle cx="102" cy="66" r="7" fill="#fff7ed" />
        <circle cx="97" cy="71" r="5" fill="#fff7ed" />
      </g>
      <path d="M24 78 q-12 8 -6 20 M88 78 q6 4 8 10" stroke="#92400e" strokeWidth="8" fill="none" strokeLinecap="round" />
    </svg>
  )
}

// --- 💭 Na jednej vlne ----------------------------------------------------------

export function AsociaciePanel({
  view,
  players,
  acting,
  isHost,
  onSubmit,
  onNext,
  onAward,
  onRematch,
}: {
  view: game.AsociacieView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  onSubmit: (text: string) => void
  onNext: () => void
  onAward: (playerId: string) => void
  onRematch: () => void
}) {
  const [text, setText] = useState('')
  const [sharing, setSharing] = useState(false)
  const left = useCountdown(view.phase === 'writing' ? view.endsAt : null)
  const prevPhase = useRef(view.phase)
  useEffect(() => {
    if (prevPhase.current !== view.phase) {
      if (view.phase === 'reveal') {
        // AD3 B: len vibrácia pri odhalení zhody.
        const mine = view.groups.find((g) => g.mine)
        if (mine && mine.pointsEach > 0 && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([120, 60, 120])
        }
      } else if (view.phase === 'finished') {
        playFinale()
      } else if (view.phase === 'writing') {
        setText('')
      }
    }
    prevPhase.current = view.phase
  }, [view.phase, view.groups])

  const sorted = [...players].sort((a, b) => b.totalPoints - a.totalPoints)

  if (view.phase === 'finished') {
    return (
      <section className="card center newgame-panel">
        <BrainSparkSvg size={72} />
        <h2>💭 Na jednej vlne — finále</h2>
        <p className="newgame-winner">
          {view.winnerNames.length > 0
            ? `🏆 Vyhráva ${view.winnerNames.join(' a ')}!`
            : 'Hra skončila bez víťaza.'}
        </p>
        <ol className="scoreboard">
          {sorted.map((p, i) => (
            <li key={p.id} className={p.isMe ? 'me' : ''}>
              <span className="rank">{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}</span>
              <span className="sb-name">
                {p.name}
                {p.isMe && <span className="badge you">Ty</span>}
              </span>
              <span className="sb-points">
                {p.totalPoints} {bodWord(p.totalPoints)}
              </span>
            </li>
          ))}
        </ol>
        {view.mostOriginalName && view.mostOriginalCount > 0 && (
          <p className="muted">
            🎨 Najoriginálnejší hráč: <strong>{view.mostOriginalName}</strong> (
            {view.mostOriginalCount}× jedinečná asociácia)
          </p>
        )}
        {view.biggestMatch && (
          <p className="muted">
            🌊 Najväčšia zhoda: pri slove „{view.biggestMatch.word}“ napísalo „
            {view.biggestMatch.answer}“ až {view.biggestMatch.count} hráčov.
          </p>
        )}
        <div className="row center-row">
          <button
            type="button"
            className="btn"
            disabled={sharing}
            onClick={() => {
              setSharing(true)
              void shareResultImage({
                title: '💭 Na jednej vlne',
                subtitle:
                  view.winnerNames.length > 0
                    ? `Vyhráva ${view.winnerNames.join(' a ')}!`
                    : 'Výsledky večera',
                lines: sorted.map((p, i) => `${i + 1}. ${p.name} — ${p.totalPoints} ${bodWord(p.totalPoints)}`),
                bg: ['#7c3aed', '#312e81'],
                fileName: 'na-jednej-vlne-vysledok.png',
              }).finally(() => setSharing(false))
            }}
          >
            📤 Zdieľať výsledok
          </button>
          {isHost && (
            <button type="button" className="btn primary" disabled={acting} onClick={onRematch}>
              🔄 Odveta
            </button>
          )}
        </div>
      </section>
    )
  }

  return (
    <section className="card center newgame-panel">
      <h2>
        💭 Na jednej vlne — kolo {view.round}
        {view.lengthMode === 'rounds' && !view.decisive ? `/${view.totalRounds}` : ''}
      </h2>
      {view.decisive && (
        <p className="newgame-decisive">
          ⚔️ Rozhodujúce kolo — hrajú len {view.tiedNames.join(' a ')}.
        </p>
      )}
      <p className="muted small">
        {view.lengthMode === 'target'
          ? `Cieľ: ${view.targetScore} bodov. Bod máš za každého hráča, s ktorým sa zhodneš.`
          : `Hrá sa ${view.totalRounds} kôl. Bod máš za každého hráča, s ktorým sa zhodneš.`}
      </p>
      <p className="asociacie-word">{view.word}</p>

      {view.phase === 'writing' && (
        <>
          {left !== null && (
            <p className={`newgame-timer${left <= 5 ? ' pulse' : ''}`}>⏱️ {left} s<span className="timer-bar" style={{ width: `${Math.min(100, (left / 30) * 100)}%` }} /></p>
          )}
          {view.myAnswer ? (
            <p>
              Tvoja asociácia: <strong>{view.myAnswer}</strong> ✓
              <br />
              <span className="muted small">
                Čaká sa na ostatných ({view.answeredCount} odoslaných)…
              </span>
            </p>
          ) : view.canAnswer ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (text.trim()) onSubmit(text.trim())
              }}
            >
              <label>
                Prvé slovo, čo ti napadne
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Jedno slovo…"
                  maxLength={24}
                  autoComplete="off"
                />
              </label>
              <button type="submit" className="btn primary big" disabled={acting || !text.trim()}>
                Odoslať tajne
              </button>
            </form>
          ) : (
            <p className="muted">V rozhodujúcom kole píšu len remizujúci — ty sleduj. 👀</p>
          )}
          {view.answeredNames.length > 0 && (
            <p className="muted small">Už napísali: {view.answeredNames.join(', ')}</p>
          )}
        </>
      )}

      {view.phase === 'reveal' && (
        <>
          <div className="asociacie-groups">
            {view.groups.map((g) => (
              <div
                key={g.display + g.names.join(',')}
                className={`asociacie-group${g.pointsEach > 0 ? ' matched' : ''}${g.mine ? ' mine' : ''}`}
              >
                <strong>{g.display}</strong>
                <span>{g.names.join(', ')}</span>
                <span className="asociacie-points">
                  {g.pointsEach > 0 ? `+${g.pointsEach} ${bodWord(g.pointsEach)} každému` : 'jedinečná — 0 bodov'}
                </span>
              </div>
            ))}
            {view.groups.length === 0 && <p className="muted">Nikto nič nenapísal. 🤷</p>}
          </div>
          {view.hostAwardedName && (
            <p className="muted small">Hostiteľ uznal bod navyše: {view.hostAwardedName} +1</p>
          )}
          {isHost && !view.hostAwardedName && (
            <div className="asociacie-award">
              <p className="muted small">
                Nezhoda pri spájaní? Hostiteľ môže raz za kolo uznať bod navyše:
              </p>
              <div className="pills">
                {players.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="pill"
                    disabled={acting}
                    onClick={() => onAward(p.id)}
                  >
                    +1 {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
            Ďalšie slovo →
          </button>
        </>
      )}

      <ol className="scoreboard compact">
        {sorted.map((p) => (
          <li key={p.id} className={p.isMe ? 'me' : ''}>
            <span className="sb-name">
              {p.name}
              {p.isMe && <span className="badge you">Ty</span>}
            </span>
            <span className="sb-points points-pop" key={p.totalPoints}>
              {p.totalPoints} {bodWord(p.totalPoints)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

// --- 🤐 Neprezraď! ---------------------------------------------------------

export function NeprezradPanel({
  view,
  players,
  acting,
  isHost,
  onResult,
  onEndTurn,
  onNextTurn,
  onReact,
  onRematch,
}: {
  view: game.NeprezradView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  onResult: (result: 'guessed' | 'forbidden' | 'skipped') => void
  onEndTurn: () => void
  onNextTurn: () => void
  onReact: (emoji: string) => void
  onRematch: () => void
}) {
  const [sharing, setSharing] = useState(false)
  const [reactionShown, setReactionShown] = useState(false)
  const [forbiddenFlash, setForbiddenFlash] = useState(false)
  const left = useCountdown(view.phase === 'turn' ? view.endsAt : null)
  const eventSeq = view.lastEvent?.seq ?? 0
  const prevEvent = useRef(eventSeq)
  useEffect(() => {
    if (eventSeq !== prevEvent.current) {
      prevEvent.current = eventSeq
      // ND3 A: bzučiak pri zakázanom slove, fanfára pri uhádnutí.
      if (view.lastEvent?.kind === 'forbidden') {
        playBuzzer()
        setForbiddenFlash(true)
        window.setTimeout(() => setForbiddenFlash(false), 600)
      }
      else if (view.lastEvent?.kind === 'guessed') playWinJingle()
      else if (view.lastEvent?.kind === 'turnEnd') playDing()
    }
  }, [eventSeq, view.lastEvent?.kind])
  const reactionSeq = view.reaction?.seq ?? 0
  useEffect(() => {
    if (!reactionSeq) return
    setReactionShown(true)
    const t = window.setTimeout(() => setReactionShown(false), 2800)
    return () => window.clearTimeout(t)
  }, [reactionSeq])
  const prevPhase = useRef(view.phase)
  useEffect(() => {
    if (prevPhase.current !== 'finished' && view.phase === 'finished') playFinale()
    prevPhase.current = view.phase
  }, [view.phase])

  const scoreLine = (
    <div className="neprezrad-scores">
      {[0, 1].map((t) => (
        <div
          key={t}
          className={`neprezrad-team team-${t}${view.phase === 'turn' && view.turnTeam === t ? ' active' : ''}`}
        >
          <strong>{view.teamNames[t]}</strong>
          <span className="neprezrad-team-score">{view.teamScores[t]}</span>
          <span className="muted small">{view.teamMembers[t].join(', ') || '—'}</span>
        </div>
      ))}
    </div>
  )

  if (view.phase === 'finished') {
    const winnerLine = view.tieWinners
      ? '🤝 Remíza — víťazi sú oba tímy!'
      : view.winnerTeam !== null
        ? `🏆 Vyhráva tím ${view.teamNames[view.winnerTeam]}!`
        : 'Hra skončila.'
    return (
      <section className="card center newgame-panel">
        <LockEyesSvg size={72} />
        <h2>🤐 Neprezraď! — finále</h2>
        <p className="newgame-winner">{winnerLine}</p>
        {scoreLine}
        {view.bestDescriberName && view.bestDescriberCount > 0 && (
          <p className="muted">
            🗣️ Najlepší opisovač: <strong>{view.bestDescriberName}</strong> (
            {view.bestDescriberCount} uhádnutých slov)
          </p>
        )}
        {view.strictestGuardName && view.strictestGuardCount > 0 && (
          <p className="muted">
            🛡️ Najprísnejší strážca: <strong>{view.strictestGuardName}</strong> (
            {view.strictestGuardCount}× chytil zakázané slovo)
          </p>
        )}
        {view.longestWord && (
          <p className="muted">
            🐢 Slovo večera: „{view.longestWord.word}“ — hádalo sa {view.longestWord.seconds} s.
          </p>
        )}
        <div className="row center-row">
          <button
            type="button"
            className="btn"
            disabled={sharing}
            onClick={() => {
              setSharing(true)
              void shareResultImage({
                title: '🤐 Neprezraď!',
                subtitle: winnerLine.replace(/^[^\p{L}]+/u, ''),
                lines: [
                  `${view.teamNames[0]} — ${view.teamScores[0]} ${bodWord(view.teamScores[0])}`,
                  `${view.teamNames[1]} — ${view.teamScores[1]} ${bodWord(view.teamScores[1])}`,
                  ...players.map((p) => p.name),
                ],
                bg: ['#dc2626', '#450a0a'],
                fileName: 'neprezrad-vysledok.png',
              }).finally(() => setSharing(false))
            }}
          >
            📤 Zdieľať výsledok
          </button>
          {isHost && (
            <button type="button" className="btn primary" disabled={acting} onClick={onRematch}>
              🔄 Odveta
            </button>
          )}
        </div>
      </section>
    )
  }

  return (
    <section
      className={`card center newgame-panel${forbiddenFlash ? ' neprezrad-forbidden-flash' : ''}`}
    >
      <h2>🤐 Neprezraď!</h2>
      <p className="muted small">Cieľ: {view.targetScore} bodov · ťah {view.turnSeconds} s</p>
      {scoreLine}
      {view.decisive && (
        <p className="newgame-decisive">⚔️ Rozhodujúci ťah — každý tím má 30 sekúnd.</p>
      )}
      {view.annulled && view.phase === 'turn' && (
        <p className="muted small">Predošlý ťah sa anuloval (odchod hráča) — opisuje ďalší.</p>
      )}
      {reactionShown && view.reaction && (
        <p className="reaction-bubble">
          {view.reaction.emoji} <span className="muted small">{view.reaction.byName}</span>
        </p>
      )}

      {view.phase === 'turn' && (
        <>
          <p>
            Opisuje <strong>{view.describerName}</strong> pre tím{' '}
            <strong>{view.teamNames[view.turnTeam]}</strong>
            {view.guardName && (
              <>
                {' '}· stráži <strong>{view.guardName}</strong>
              </>
            )}
          </p>
          {left !== null && (
            <p className={`newgame-timer${left <= 10 ? ' pulse' : ''}`}>⏱️ {left} s<span className="timer-bar" style={{ width: `${Math.min(100, (left / 90) * 100)}%` }} /></p>
          )}
          <p className="muted small">
            Body z tohto ťahu: {view.turnScore > 0 ? `+${view.turnScore}` : view.turnScore}
          </p>

          {view.card ? (
            <div className="neprezrad-card">
              <p className="neprezrad-word">{view.card.word}</p>
              <p className="muted small">🚫 Nesmieš povedať:</p>
              <ul className="neprezrad-forbidden">
                {view.card.forbidden.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
              {view.isDescriber && (
                <div className="neprezrad-actions">
                  <button
                    type="button"
                    className="btn primary big"
                    disabled={acting}
                    onClick={() => onResult('guessed')}
                  >
                    ✅ Uhádli! +1
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    disabled={acting}
                    onClick={() => onResult('skipped')}
                  >
                    ⏭️ Preskočiť {view.skipsUsed === 0 ? '(zadarmo)' : '(−1 bod)'}
                  </button>
                </div>
              )}
              {view.isGuard && (
                <button
                  type="button"
                  className="btn danger big"
                  disabled={acting}
                  onClick={() => onResult('forbidden')}
                >
                  🚨 Povedal zakázané! −1
                </button>
              )}
              <p className="muted small">
                {view.isDescriber
                  ? 'Opisuj ústne — zakázané slová ani ich korene nesmieš vysloviť.'
                  : 'Stráž opisujúceho. Keď povie zakázané slovo, ťukni tlačidlo.'}
              </p>
            </div>
          ) : (
            <p className="muted">
              {view.myTeam === view.turnTeam
                ? 'Hádaj nahlas, čo opisuje váš opisujúci! 🗣️'
                : 'Súperný tím opisuje — počúvaj a smej sa. 🍿'}
            </p>
          )}

          {view.turnCards.length > 0 && (
            <ul className="neprezrad-turncards">
              {view.turnCards.map((c, i) => (
                <li key={`${c.word}-${i}`} className={`result-${c.result}`}>
                  {c.result === 'guessed' ? '✅' : c.result === 'forbidden' ? '🚨' : '⏭️'} {c.word}
                </li>
              ))}
            </ul>
          )}

          {(isHost || view.isDescriber) && (
            <button type="button" className="link-btn" disabled={acting} onClick={onEndTurn}>
              Ukončiť ťah skôr
            </button>
          )}
        </>
      )}

      {view.phase === 'turnEnd' && (
        <>
          <h3>Koniec ťahu tímu {view.teamNames[view.turnTeam]}</h3>
          <p>
            Získal {view.turnScore > 0 ? `+${view.turnScore}` : view.turnScore}{' '}
            {bodWord(Math.abs(view.turnScore))}.
          </p>
          {view.turnCards.length > 0 && (
            <ul className="neprezrad-turncards">
              {view.turnCards.map((c, i) => (
                <li key={`${c.word}-${i}`} className={`result-${c.result}`}>
                  {c.result === 'guessed' ? '✅' : c.result === 'forbidden' ? '🚨' : '⏭️'} {c.word}
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn primary big" disabled={acting} onClick={onNextTurn}>
            Ďalší ťah →
          </button>
        </>
      )}

      <div className="reaction-row" aria-label="Reakcie">
        {game.REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            className="reaction-btn"
            disabled={acting}
            onClick={() => onReact(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
    </section>
  )
}

// --- 🧠 Krčmový kvíz -------------------------------------------------------

const KVIZ_SEEN_KEY = 'blizko.kviz.seen.v1'

export function readKvizSeen(): number[] {
  try {
    const raw = localStorage.getItem(KVIZ_SEEN_KEY)
    const parsed = raw ? (JSON.parse(raw) as number[]) : []
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : []
  } catch {
    return []
  }
}

function rememberKvizSeen(id: number): void {
  try {
    const seen = [...new Set([...readKvizSeen(), id])].slice(-300)
    localStorage.setItem(KVIZ_SEEN_KEY, JSON.stringify(seen))
  } catch {
    /* pamäť otázok nesmie pokaziť hru */
  }
}

export function KvizPanel({
  view,
  players,
  acting,
  isHost,
  onAnswer,
  onFifty,
  onNext,
  onRematch,
}: {
  view: game.KvizView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  onAnswer: (choice: number) => void
  onFifty: () => void
  onNext: () => void
  onRematch: () => void
}) {
  const [sharing, setSharing] = useState(false)
  const left = useCountdown(view.phase === 'question' ? view.endsAt : null)
  const prevPhase = useRef(view.phase)
  useEffect(() => {
    if (prevPhase.current !== view.phase) {
      if (view.phase === 'reveal') {
        // KD3 A: ding pri správnej, bzučiak pri nesprávnej.
        if (view.myChoice !== null && view.correct !== null) {
          if (view.myChoice === view.correct) playDing()
          else playBuzzer()
        }
        if (view.questionId !== null) rememberKvizSeen(view.questionId)
      } else if (view.phase === 'finished') {
        playFinale()
      }
    }
    prevPhase.current = view.phase
  }, [view.phase, view.myChoice, view.correct, view.questionId])

  // KD3 B (pridané podľa poznámky Daniela): tikot v posledných sekundách.
  useEffect(() => {
    if (view.phase === 'question' && left !== null && left <= 5 && left > 0 && view.myChoice === null) {
      startTicking()
    } else {
      stopTicking()
    }
    return () => stopTicking()
  }, [view.phase, left, view.myChoice])

  const [autoLeft, setAutoLeft] = useState<number | null>(null)
  const [factClosedFor, setFactClosedFor] = useState<number | null>(null)
  // onNext je nová funkcia pri každom renderi App (polling každé 2 s).
  // Keby bola v závislostiach efektu, odpočet by sa reštartoval skôr,
  // než dobehne 2,5 s, a ďalšia otázka by sa nikdy nespustila
  // (Danielovo video 14. 12. 2026). Preto ide cez ref.
  const onNextRef = useRef(onNext)
  onNextRef.current = onNext
  useEffect(() => {
    if (view.phase !== 'reveal' || !isHost) {
      setAutoLeft(null)
      return
    }
    setAutoLeft(6)
    const started = Date.now()
    let attempts = 0
    let nextFireAt = started + 6000
    const id = window.setInterval(() => {
      const now = Date.now()
      if (attempts === 0) setAutoLeft(Math.max(0, (nextFireAt - now) / 1000))
      if (now >= nextFireAt) {
        attempts += 1
        if (attempts >= 4) {
          window.clearInterval(id)
          setAutoLeft(null)
          return
        }
        // Ak server akciu odmietne a fáza ostane reveal, skús znova
        // o 3 s (max 3 pokusy), nech hra neostane visieť.
        nextFireAt = now + 3000
        setAutoLeft(null)
        onNextRef.current()
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [view.phase, view.qNumber, isHost])
  const sorted = [...players].sort((a, b) => b.totalPoints - a.totalPoints)
  const streakOf = (name: string) => view.streaks.find((s) => s.name === name)?.streak ?? 0

  if (view.phase === 'finished') {
    const podium = sorted.slice(0, 3)
    return (
      <section className="card center newgame-panel">
        <OwlBeerSvg size={72} />
        <h2>🧠 Krčmový kvíz — finále</h2>
        {view.dailyActive && (
          <p className="muted">
            📅 Denná výzva splnená — umiestnenie nájdeš vo Viac → Rebríček → Kvíz. 🔥
          </p>
        )}
        <p className="newgame-winner">
          {view.winnerNames.length > 0
            ? `🏆 Vyhráva ${view.winnerNames.join(' a ')}!`
            : 'Hra skončila bez víťaza.'}
        </p>
        <div className="kviz-podium">
          {podium.map((p, i) => (
            <div key={p.id} className={`kviz-podium-step step-${i + 1}`}>
              <span className="kviz-podium-medal">{['🥇', '🥈', '🥉'][i]}</span>
              <strong>{p.name}</strong>
              <span>
                {p.totalPoints} {bodWord(p.totalPoints)}
              </span>
            </div>
          ))}
        </div>
        <ol className="scoreboard">
          {sorted.map((p, i) => (
            <li key={p.id} className={p.isMe ? 'me' : ''}>
              <span className="rank">{i + 1}.</span>
              <span className="sb-name">
                {p.name}
                {streakOf(p.name) >= 2 && <span className="streak"> 🔥{streakOf(p.name)}</span>}
                {p.isMe && <span className="badge you">Ty</span>}
              </span>
              <span className="sb-points">
                {p.totalPoints} {bodWord(p.totalPoints)}
              </span>
            </li>
          ))}
        </ol>
        {view.bestCategory && view.bestCategory.count > 0 && (
          <p className="muted">
            📚 Najlepšia kategória: <strong>{view.bestCategory.name}</strong> —{' '}
            {view.bestCategory.category} ({view.bestCategory.count} správnych)
          </p>
        )}
        {view.fastest && (
          <p className="muted">
            ⚡ Najrýchlejšia odpoveď: <strong>{view.fastest.name}</strong> za{' '}
            {view.fastest.seconds} s.
          </p>
        )}
        <div className="row center-row">
          <button
            type="button"
            className="btn"
            disabled={sharing}
            onClick={() => {
              setSharing(true)
              void shareResultImage({
                title: '🧠 Krčmový kvíz',
                subtitle:
                  view.winnerNames.length > 0
                    ? `Vyhráva ${view.winnerNames.join(' a ')}!`
                    : 'Výsledky večera',
                lines: sorted.map(
                  (p, i) => `${i + 1}. ${p.name} — ${p.totalPoints} ${bodWord(p.totalPoints)}`,
                ),
                bg: ['#b45309', '#451a03'],
                fileName: 'krcmovy-kviz-vysledok.png',
              }).finally(() => setSharing(false))
            }}
          >
            📤 Zdieľať výsledok
          </button>
          {isHost && (
            <button type="button" className="btn primary" disabled={acting} onClick={onRematch}>
              🔄 Odveta
            </button>
          )}
        </div>
      </section>
    )
  }

  return (
    <section className="card center newgame-panel">
      <h2>
        🧠 Krčmový kvíz — otázka {view.qNumber}
        {view.lengthMode === 'questions' && !view.decisive ? `/${view.totalQuestions}` : ''}
      </h2>
      {view.dailyActive && (
        <p className="muted small">
          📅 Denná výzva — rovnaké otázky pre všetkých dnes, umiestnenie vo Viac → Rebríček.
        </p>
      )}
      {view.decisive && (
        <p className="newgame-decisive">
          ⚔️ Rozhodujúca otázka — prvá správna odpoveď remizujúcich ({view.tiedNames.join(' a ')})
          vyhráva.
        </p>
      )}
      {view.category && (
        <p className="kviz-category">
          {view.category}
          {view.questionDifficulty ? ` · ${'⭐'.repeat(view.questionDifficulty)}` : ''}
          {view.difficulty === 'stupajuca' ? ' · 📈 stúpajúca' : ''}
        </p>
      )}
      <p className="kviz-question">{view.question}</p>
      {view.phase === 'question' && left !== null && (
        <p className={`newgame-timer${left <= 5 ? ' pulse' : ''}`}>⏱️ {left} s<span className="timer-bar" style={{ width: `${Math.min(100, (left / 30) * 100)}%` }} /></p>
      )}

      <div className="kviz-options">
        {view.options.map((opt, i) => {
          const hidden = view.myHidden.includes(i)
          const isMine = view.myChoice === i
          const isCorrect = view.correct === i
          const revealed = view.phase === 'reveal'
          return (
            <button
              key={i}
              type="button"
              className={`kviz-option${isMine ? ' mine locked' : ''}${revealed && isCorrect ? ' correct' : ''}${revealed && isMine && !isCorrect ? ' wrong' : ''}${hidden ? ' hidden-opt' : ''}`}
              disabled={acting || !view.canAnswer || hidden}
              onClick={() => onAnswer(i)}
            >
              <span className="kviz-letter">{'ABCD'[i]}</span>
              <span>{hidden ? '—' : opt}</span>
              {revealed && isCorrect && <span>✅</span>}
              {revealed && isMine && !isCorrect && <span>❌</span>}
            </button>
          )
        })}
      </div>

      {view.phase === 'question' && (
        <>
          {view.myChoice !== null ? (
            <p className="muted">
              Odpoveď odoslaná ✓ Čaká sa na ostatných ({view.answeredCount} odpovedí)…
            </p>
          ) : view.canAnswer ? (
            !view.fiftyUsed && (
              <button type="button" className="btn ghost" disabled={acting} onClick={onFifty}>
                🛟 Záchranné koleso 50:50 (1× za hru)
              </button>
            )
          ) : (
            <p className="muted">Rozhodujúcu otázku hrajú len remizujúci — ty sleduj. 👀</p>
          )}
        </>
      )}

      {view.phase === 'reveal' && (
        <>
          {view.fact && <p className="kviz-fact">💡 {view.fact}</p>}
          {view.answers.length > 0 && (
            <ul className="kviz-answers">
              {view.answers.map((a) => (
                <li key={a.name} className={a.correct ? 'correct' : 'wrong'}>
                  {a.correct ? '✅' : '❌'} {a.name} — {'ABCD'[a.choice]}
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
            {autoLeft!=null?`Ďalšia otázka o ${autoLeft.toFixed(1)} s →`:'Ďalšia otázka →'}
          </button>
        </>
      )}


      {view.phase === 'reveal' && view.fact && factClosedFor !== view.qNumber && (
        <div className="kviz-fact-full" role="dialog" aria-label="Zaujímavosť">
          {view.factImage && (
            <img className="kviz-fact-full-img" src={view.factImage} alt="" />
          )}
          <div className="kviz-fact-full-body">
            <p className="kviz-fact-full-eyebrow">💡 Zaujímavosť{view.category ? ` · ${view.category}` : ''}</p>
            {view.correct !== null && (
              <p className="kviz-fact-full-answer">✅ {view.options[view.correct]}</p>
            )}
            <p className="kviz-fact-full-text">{view.fact}</p>
            {view.answers.length > 0 && (
              <p className="kviz-fact-full-answers">
                {view.answers.map((a) => `${a.correct ? '✅' : '❌'} ${a.name}`).join(' · ')}
              </p>
            )}
            {isHost ? (
              <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
                {autoLeft != null ? `Ďalšia otázka o ${autoLeft.toFixed(1)} s →` : 'Ďalšia otázka →'}
              </button>
            ) : (
              <button type="button" className="btn primary big" onClick={() => setFactClosedFor(view.qNumber)}>
                Pokračovať →
              </button>
            )}
          </div>
          <button
            type="button"
            className="kviz-fact-full-close"
            aria-label="Zavrieť zaujímavosť"
            onClick={() => setFactClosedFor(view.qNumber)}
          >
            ✕
          </button>
        </div>
      )}

      <ol className="scoreboard compact">
        {sorted.map((p) => (
          <li key={p.id} className={p.isMe ? 'me' : ''}>
            <span className="sb-name">
              {p.name}
              {streakOf(p.name) >= 2 && <span className="streak"> 🔥{streakOf(p.name)}</span>}
              {p.isMe && <span className="badge you">Ty</span>}
            </span>
            <span className="sb-points points-pop" key={p.totalPoints}>
              {p.totalPoints} {bodWord(p.totalPoints)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
