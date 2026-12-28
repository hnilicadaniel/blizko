import { useEffect, useRef, useState } from 'react'
import { shareGameResult } from '../lib/shareResult'
import type { KtoView, PlayerView } from '../lib/game'
import { playFinale, playKtoReveal, playKtoVote } from '../lib/sounds'

let bottlePromise: Promise<string> | null = null
function loadBottleUrl() {
  if (!bottlePromise) {
    bottlePromise = fetch('/maskoti/flaska.b64.txt')
      .then((r) => {
        if (!r.ok) throw new Error('flaska')
        return r.text()
      })
      .then((t) => `data:image/webp;base64,${t.replace(/\s/g, '')}`)
    bottlePromise.catch(() => {
      bottlePromise = null
    })
  }
  return bottlePromise
}

/** Maskot Kto z nás? — zelená fľaša ukazujúca prstom (28. 12. 2026). */
function BottleMascot({ size = 92 }: { size?: number }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    loadBottleUrl()
      .then((u) => {
        if (alive) setUrl(u)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])
  if (!url) return null
  return (
    <img
      className="kto-mascot"
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{ height: size, width: 'auto' }}
    />
  )
}

export function KtoPanel({ view, players, acting, isHost, onVote, onNext, onRematch }: {
  view: KtoView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  onVote: (playerId: string) => void
  onNext: () => void
  onRematch: () => void
}) {
  const phaseRef = useRef(view.phase)
  useEffect(() => {
    if (phaseRef.current !== view.phase) {
      if (view.phase === 'reveal') playKtoReveal()
      if (view.phase === 'finished') playFinale()
      phaseRef.current = view.phase
    }
  }, [view.phase])
  const sorted = [...players].sort((a, b) => b.score - a.score)
  const [shareNote, setShareNote] = useState<string | null>(null)
  const shareResult = async () => {
    const medals = ['🥇', '🥈', '🥉']
    const r = await shareGameResult({
      title: '🍾 Kto z nás?',
      subtitle: view.winnerNames.length ? `Vyhráva ${view.winnerNames.join(' a ')}!` : 'Koniec hry!',
      lines: sorted.map((pl, i) => `${medals[i] ?? `${i + 1}.`} ${pl.name} — ${pl.score} b`),
      bg: ['#15803d', '#052e16'],
      fileName: 'kto-z-nas-vysledky.png',
    })
    setShareNote(r === 'downloaded' ? 'Obrázok stiahnutý a text skopírovaný ✓' : r === 'copied' ? 'Text výsledku skopírovaný ✓' : null)
  }
  return (
    <section className="card kto-panel">
      <div className="kto-panel-head">
        <BottleMascot size={76} />
        <p className="muted">🍾 Kto z nás? · kolo {view.round}/{view.totalRounds}</p>
      </div>
      {view.phase === 'voting' && (
        <>
          <h2 className="kto-question">{view.question}</h2>
          <p className="muted">Ťukni na hráča, na ktorého to najviac sedí. Hlas je tajný.</p>
          <div className="kto-grid">
            {players.filter((p) => !p.isMe).map((p) => (
              <button key={p.id} type="button" className="kto-player" disabled={acting || !!view.myVoteName}
                onClick={() => { playKtoVote(); onVote(p.id) }}>
                <span className="kto-avatar">🍾</span>
                <span>{p.name}{p.isMe ? ' (ty)' : ''}</span>
              </button>
            ))}
          </div>
          <p className="muted small">
            {view.myVoteName ? `Hlasoval si za: ${view.myVoteName}. ` : ''}
            Hlasovalo {view.votedCount}/{players.length}
            {view.votedNames.length ? ` (${view.votedNames.join(', ')})` : ''}
          </p>
          {isHost && view.votedCount > 0 && view.votedCount < players.length && (
            <button type="button" className="btn" disabled={acting} onClick={onNext}>
              ⏭️ Uzavrieť hlasovanie ({view.votedCount}/{players.length})
            </button>
          )}
        </>
      )}
      {(view.phase === 'reveal' || view.phase === 'finished') && (
        <>
          <h2 className="kto-question">{view.question}</h2>
          {view.topNames.length > 0 && (
            <p className="kto-top">🍾 Fľaša ukazuje na: <strong>{view.topNames.join(' a ')}</strong></p>
          )}
          <ul className="players kto-results">
            {view.results.map((r) => (
              <li key={r.name} className={r.top ? 'kto-result-top' : ''}>
                <span>{r.top ? '👑 ' : ''}{r.name}{r.mine ? ' ← tvoj hlas' : ''}</span>
                <span className="kto-bar-wrap"><span className="kto-bar" style={{ width: `${Math.max(8, (r.votes / Math.max(1, players.length)) * 100)}%` }} /></span>
                <strong>{r.votes}×</strong>
              </li>
            ))}
          </ul>
          {view.lastPoints.length > 0 && (
            <p className="muted small">Body: {view.lastPoints.map((x) => `${x.name} +${x.points}`).join(' · ')}</p>
          )}
          {view.phase === 'reveal' && (
            <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
              {view.round >= view.totalRounds ? '🏆 Finále' : '➡️ Ďalšia otázka'}
            </button>
          )}
        </>
      )}
      {view.phase === 'finished' && (
        <>
          <h2>🎉 {view.winnerNames.length ? `Vyhráva ${view.winnerNames.join(' a ')}!` : 'Koniec hry!'}</h2>
          {view.mostTitlesName && <p className="muted">🍾 Fľaša najčastejšie ukázala na: {view.mostTitlesName} ({view.mostTitlesCount}×)</p>}
          <ul className="players">
            {sorted.map((p, i) => (
              <li key={p.id}><span>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} {p.name}</span><strong>{p.score} b.</strong></li>
            ))}
          </ul>
          <button type="button" className="btn big" onClick={() => void shareResult()}>
            📤 Zdieľať výsledok
          </button>
          {shareNote && <p className="muted small">{shareNote}</p>}
          {isHost && <button type="button" className="btn primary big" disabled={acting} onClick={onRematch}>🔁 Ešte raz</button>}
        </>
      )}
    </section>
  )
}
