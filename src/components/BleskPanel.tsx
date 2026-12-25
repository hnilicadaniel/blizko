import { useEffect, useMemo, useRef, useState } from 'react'
import { shareGameResult } from '../lib/shareResult'
import type { BleskView, PlayerView } from '../lib/game'
import { playFinale, playKtoReveal } from '../lib/sounds'
import { useAutoAdvance } from '../lib/autoAdvance'

/** ⚡ Bleskové slová (13. hra, dávka 5) — kategória + písmeno, 30 s na slovo. */
export function BleskPanel({ view, players, acting, isHost, onSubmit, onReveal, onNext, onRematch }: {
  view: BleskView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  onSubmit: (text: string) => Promise<string | null>
  onReveal: () => Promise<string | null>
  onNext: () => void
  onRematch: () => void
}) {
  const [text, setText] = useState('')
  const [reject, setReject] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [now, setNow] = useState(Date.now())
  const phaseRef = useRef(view.phase)
  useEffect(() => {
    if (phaseRef.current !== view.phase) {
      if (view.phase === 'reveal') playKtoReveal()
      if (view.phase === 'finished') playFinale()
      if (view.phase === 'writing') { setText(''); setReject(null) }
      phaseRef.current = view.phase
    }
  }, [view.phase])
  useEffect(() => {
    if (view.phase !== 'writing' || !view.endsAt) return
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [view.phase, view.endsAt])
  const remaining = view.endsAt ? Math.max(0, Math.ceil((Date.parse(view.endsAt) - now) / 1000)) : 0
  // Po uplynutí 30 s odhalenie opakujeme, kým sa nepodarí.
  const revealDelayMs = useMemo(
    () => (view.endsAt ? Math.max(0, Date.parse(view.endsAt) - Date.now()) : 0),
    [view.endsAt, view.round],
  )
  useAutoAdvance({
    active: view.phase === 'writing' && !!view.endsAt,
    key: `blesk-writing:${view.round}:${view.endsAt}`,
    delayMs: revealDelayMs,
    action: () => onReveal(),
  })
  const sorted = [...players].sort((a, b) => b.score - a.score)
  const [shareNote, setShareNote] = useState<string | null>(null)
  const shareResult = async () => {
    const medals = ['🥇', '🥈', '🥉']
    const r = await shareGameResult({
      title: '⚡ Bleskové slová',
      subtitle: view.winnerNames.length ? `Vyhráva ${view.winnerNames.join(' a ')}!` : 'Koniec hry!',
      lines: sorted.map((pl, i) => `${medals[i] ?? `${i + 1}.`} ${pl.name} — ${pl.score} b`),
      bg: ['#7c2d12', '#1c0a00'],
      fileName: 'bleskove-slova-vysledky.png',
    })
    setShareNote(r === 'downloaded' ? 'Obrázok stiahnutý a text skopírovaný ✓' : r === 'copied' ? 'Text výsledku skopírovaný ✓' : null)
  }
  return (
    <section className="card blesk-panel">
      <p className="muted">⚡ Bleskové slová · kolo {view.round}/{view.totalRounds}</p>
      {view.phase === 'writing' && (
        <>
          <h2 className="blesk-category">{view.category}</h2>
          <p className="blesk-letter" aria-label={`Písmeno ${view.letter}`}>{view.letter}</p>
          <p className="muted">
            Napíš jedno slovo z kategórie na písmeno <strong>{view.letter}</strong>.
            Jedinečné slovo +3, rovnaké ako iný hráč +1, najrýchlejšie jedinečné ešte +1.
          </p>
          <p className={`blesk-timer${remaining <= 5 ? ' blesk-timer-low' : ''}`}>⏱️ {remaining} s</p>
          {view.myAnswer ? (
            <p className="blesk-my">
              {view.myCorrected && view.myOriginal && view.myOriginal !== view.myAnswer ? (
                <>Appka opravila „{view.myOriginal}“ na <strong>{view.myAnswer}</strong> ✓</>
              ) : (
                <>Tvoje slovo: <strong>{view.myAnswer}</strong> ✓</>
              )}
            </p>
          ) : (
            <form
              className="blesk-form"
              onSubmit={(e) => {
                e.preventDefault()
                const word = text.trim()
                if (word.length < 2 || checking) return
                setChecking(true)
                void onSubmit(word).then((error) => {
                  setChecking(false)
                  setReject(error)
                })
              }}
            >
              <input
                value={text}
                onChange={(e) => { setText(e.target.value); setReject(null) }}
                placeholder={`Slovo na ${view.letter}…`}
                maxLength={30}
                autoCapitalize="words"
                autoCorrect="off"
                spellCheck={false}
                aria-label="Tvoje slovo"
              />
              <button type="submit" className="btn primary big" disabled={acting || checking || text.trim().length < 2}>
                {checking ? '⏳ Kontrolujem…' : reject ? '⚡ Opraviť a odoslať' : '⚡ Odoslať'}
              </button>
              {reject && (
                <p className="blesk-reject" role="alert">
                  ❌ {reject}
                </p>
              )}
            </form>
          )}
          <p className="muted small">
            Odpovedalo {view.answeredCount}/{players.length}
            {view.answeredNames.length ? ` (${view.answeredNames.join(', ')})` : ''}
          </p>
        </>
      )}
      {(view.phase === 'reveal' || view.phase === 'finished') && (
        <>
          <h2 className="blesk-category">{view.category} · {view.letter}</h2>
          {view.results.length === 0 ? (
            <p className="muted">Nikto nestihol odpovedať. 🙈</p>
          ) : (
            <ul className="players blesk-results">
              {view.results.map((r) => (
                <li key={r.name} className={r.unique ? 'blesk-result-unique' : ''}>
                  <span>
                    {r.fastest ? '⚡ ' : ''}<strong>{r.canonical ?? r.text}</strong> — {r.name}
                    {r.corrected && r.text !== (r.canonical ?? r.text) ? <span className="blesk-corrected"> (napísal „{r.text}“, appka opravila)</span> : null}
                    {r.mine ? ' (ty)' : ''}{r.unique ? ' · jedinečné' : ' · rovnaké'}
                  </span>
                  <strong>+{r.points}</strong>
                </li>
              ))}
            </ul>
          )}
          <p className="muted small">Appka skontrolovala kategóriu aj písmeno. Preklepy a skoro rovnaké slová sa rátajú ako rovnaké, nie jedinečné. ⚡</p>
          {view.phase === 'reveal' && (
            <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
              {view.round >= view.totalRounds ? '🏆 Finále' : '➡️ Ďalšie kolo'}
            </button>
          )}
        </>
      )}
      {view.phase === 'finished' && (
        <>
          <h2>🎉 {view.winnerNames.length ? `Vyhráva ${view.winnerNames.join(' a ')}!` : 'Koniec hry!'}</h2>
          {view.mostUniqueName && (
            <p className="muted">🦊 Najviac jedinečných slov: {view.mostUniqueName} ({view.mostUniqueCount}×)</p>
          )}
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
