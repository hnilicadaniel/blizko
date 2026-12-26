// Panel hry 🎵 Hádaj pesničku (12. 12. 2026).
// Ukážka hrá z telefónu hostiteľa (ostatné sú ovládače). Dĺžku úseku
// stráži server — proxy URL s kľúčom kola vydá len orezaných
// 0,5/1/2/5/10/15 s podľa aktuálneho úseku, klientský stop timer je
// len poistka. Tipuje sa vyhľadávaním cez server (iTunes,
// country=SK), správnosť vyhodnotí server. Po odhalení ukážka
// dohrá celá (audioUrl sa zmení na seg=full).
import { useEffect, useRef, useState } from 'react'
import * as game from '../lib/game'
import type { PlayerView } from '../lib/game'
import {
  clearMediaSession,
  playFinale,
  playPesnickaBuzz,
  playPesnickaCorrect,
  playPesnickaScratch,
  playPesnickaWrong,
  startTicking,
  stopTicking,
} from '../lib/sounds'
import { bodWord, sekundaWord } from '../lib/sk'

const DAILY_KEY = 'blizko.pesnicka.daily.v1'

export interface PesnickaDailyRecord {
  day: string
  points: number
  title: string
  artist: string
}

/** Lokálny výsledok dnešnej dennej výzvy (len toto zariadenie). */
export function readPesnickaDaily(): PesnickaDailyRecord | null {
  try {
    const raw = localStorage.getItem(DAILY_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PesnickaDailyRecord
    return parsed && typeof parsed.day === 'string' ? parsed : null
  } catch {
    return null
  }
}

/** Odpočet do konca 30 s na tip (vzor NewGames). */
function useCountdown(endsAt: string | null): number | null {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!endsAt) return
    setNow(Date.now())
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [endsAt])
  if (!endsAt) return null
  return Math.max(0, Math.ceil((Date.parse(endsAt) - now) / 1000))
}

function segLabel(sec: number): string {
  return `${String(sec).replace('.', ',')} s`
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
      await navigator.share({ files: [file], title: opts.title, text: [opts.title, opts.subtitle, ...opts.lines, 'Hrajte aj vy: https://blizko.win/'].join('\n') })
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

export function PesnickaPanel({
  view,
  players,
  acting,
  isHost,
  onBuzz,
  onCancelBuzz,
  onSkip,
  onReveal,
  onSearch,
  onGuess,
  onNext,
  onRematch,
}: {
  view: game.PesnickaView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  onBuzz: () => void
  onCancelBuzz: () => void
  onSkip: () => void
  onReveal: () => void
  onSearch: (query: string) => Promise<game.PesnickaSearchResult[]>
  onGuess: (track: game.PesnickaSearchResult) => Promise<'correct' | 'wrong' | null>
  onNext: () => void
  onRematch: () => void
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const stopTimerRef = useRef<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<game.PesnickaSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [wrongMsg, setWrongMsg] = useState('')
  const [sharing, setSharing] = useState(false)
  const buzzLeft = useCountdown(
    view.phase === 'round' ? (view.buzzEndsAt ?? null) : null,
  )
  const buzzExpiredLocal = buzzLeft !== null && buzzLeft <= 0
  const me = players.find((p) => p.isMe)
  const solo = players.length === 1
  const sorted = [...players].sort((a, b) => b.totalPoints - a.totalPoints)
  const streakOf = (name: string) => view.streaks.find((s) => s.name === name)?.streak ?? 0

  // Po zastavení ukážky zdroj úplne uvoľníme a vyčistíme media
  // session — inak iOS ďalej zobrazuje prehrávanie z blizko.win
  // v Dynamic Islande a na zamknutej obrazovke (Daniel 12. 12. 2026).
  const stopAudio = () => {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current)
      stopTimerRef.current = null
    }
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      try {
        audio.currentTime = 0
      } catch {
        /* ignore */
      }
      audio.removeAttribute('src')
      audio.load()
    }
    clearMediaSession()
    setPlaying(false)
  }

  const ensureSrc = (audio: HTMLAudioElement): boolean => {
    if (!view.audioUrl) return false
    if (audio.getAttribute('src') !== view.audioUrl) {
      audio.src = view.audioUrl
      audio.load()
    }
    return true
  }

  // Nové kolo / nový úsek / odchod z panelu: ukážka sa zastaví.
  useEffect(() => {
    stopAudio()
    setQuery('')
    setResults([])
    setWrongMsg('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.round, view.segmentIdx])
  useEffect(() => () => stopAudio(), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onHide = () => stopAudio()
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Zvuky pri prechodoch a denná výzva do lokálneho skóre.
  const prevPhase = useRef(view.phase)
  const prevBuzzed = useRef(view.buzzedByName)
  useEffect(() => {
    if (prevPhase.current !== view.phase) {
      if (view.phase === 'reveal') {
        if (view.revealed?.byName && me && view.revealed.byName === me.name) {
          playPesnickaCorrect()
        } else if (!view.revealed?.byName) {
          playPesnickaScratch()
        }
        // Ukážka po odhalení dohrá celá (30 s) — len na telefóne
        // hostiteľa / v sólo, aby nehralo osem telefónov naraz.
        if ((isHost || solo) && view.audioUrl) {
          const audio = audioRef.current
          if (audio && ensureSrc(audio)) {
            try {
              audio.currentTime = 0
            } catch {
              /* ignore */
            }
            audio
              .play()
              .then(() => setPlaying(true))
              .catch(() => setPlaying(false))
          }
        }
        if (view.dailyActive && view.dailyDay && view.revealed && solo) {
          try {
            const record: PesnickaDailyRecord = {
              day: view.dailyDay,
              points: view.revealed.points,
              title: view.revealed.title,
              artist: view.revealed.artist,
            }
            localStorage.setItem(DAILY_KEY, JSON.stringify(record))
          } catch {
            /* lokálne skóre nesmie pokaziť hru */
          }
        }
      } else if (view.phase === 'finished') {
        playFinale()
      } else if (view.phase === 'round') {
        playPesnickaScratch()
      }
    }
    prevPhase.current = view.phase
  }, [view.phase, view.revealed, view.audioUrl, view.dailyActive, view.dailyDay, isHost, solo, me])

  useEffect(() => {
    if (view.buzzedByName && view.buzzedByName !== prevBuzzed.current && !view.buzzedByMe) {
      playPesnickaBuzz()
    }
    prevBuzzed.current = view.buzzedByName
  }, [view.buzzedByName, view.buzzedByMe])

  // Tikanie v posledných 5 sekundách tipu — len tipujúcemu.
  useEffect(() => {
    if (view.buzzedByMe && buzzLeft !== null && buzzLeft <= 5 && buzzLeft > 0) {
      startTicking()
    } else {
      stopTicking()
    }
    return () => stopTicking()
  }, [view.buzzedByMe, buzzLeft])

  // Vyhľadávanie tipu (debounce) — len keď tipujem ja. Každý dotaz má
  // poradové číslo: pomalšia staršia odpoveď nesmie prepísať výsledky
  // novšieho dotazu (search race), ani po zmazaní textu / strate tipu.
  const searchSeqRef = useRef(0)
  useEffect(() => {
    const seq = ++searchSeqRef.current
    if (!view.buzzedByMe || view.phase !== 'round') {
      setSearching(false)
      return
    }
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setSearchError('')
      setSearching(false)
      return
    }
    setSearching(true)
    const t = window.setTimeout(() => {
      onSearch(q)
        .then((r) => {
          if (searchSeqRef.current !== seq) return
          setResults(r)
          setSearchError(r.length === 0 ? 'Nič sa nenašlo — skús iný názov alebo interpreta.' : '')
        })
        .catch((e: unknown) => {
          if (searchSeqRef.current !== seq) return
          setResults([])
          setSearchError(e instanceof Error ? e.message : 'Vyhľadávanie zlyhalo.')
        })
        .finally(() => {
          if (searchSeqRef.current === seq) setSearching(false)
        })
    }, 350)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, view.buzzedByMe, view.phase, view.round])

  const playSegment = () => {
    const audio = audioRef.current
    if (!audio || !view.audioUrl) return
    if (playing) {
      stopAudio()
      return
    }
    if (!ensureSrc(audio)) return
    try {
      audio.currentTime = 0
    } catch {
      /* ignore */
    }
    audio
      .play()
      .then(() => {
        setPlaying(true)
        // Poistka: stop presne po segmente (server aj tak vydá
        // len orezanú ukážku na povolené sekundy).
        stopTimerRef.current = window.setTimeout(stopAudio, view.segmentSeconds * 1000)
      })
      .catch(() => setPlaying(false))
  }

  const playFull = () => {
    const audio = audioRef.current
    if (!audio || !view.audioUrl) return
    if (playing) {
      stopAudio()
      return
    }
    if (!ensureSrc(audio)) return
    try {
      audio.currentTime = 0
    } catch {
      /* ignore */
    }
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false))
  }

  const submitGuess = (track: game.PesnickaSearchResult) => {
    void onGuess(track).then((res) => {
      if (res === 'wrong') {
        playPesnickaWrong()
        setWrongMsg(`❌ „${track.title}" to nie je. −1 bod — v tomto kole už tipovať nemôžeš.`)
        setQuery('')
        setResults([])
      } else if (res === 'correct') {
        setWrongMsg('')
        setQuery('')
        setResults([])
      }
    })
  }

  const scoreboard = (
    <ol className="scoreboard compact">
      {sorted.map((p) => (
        <li key={p.id} className={p.isMe ? 'me' : ''}>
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
  )

  if (view.phase === 'finished') {
    const podium = sorted.slice(0, 3)
    return (
      <section className="card center newgame-panel pesnicka-panel">
        <h2>🎵 Hádaj pesničku — finále</h2>
        <p className="newgame-winner">
          {view.winnerNames.length > 0
            ? `🏆 Vyhráva ${view.winnerNames.join(' a ')}!`
            : 'Hra skončila bez víťaza.'}
        </p>
        {view.dailyActive && view.revealed && (
          <p className="muted">
            📅 Denná výzva: {view.revealed.points} {bodWord(view.revealed.points)} —{' '}
            {view.revealed.title} ({view.revealed.artist})
          </p>
        )}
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
        {scoreboard}
        {view.best && (
          <p className="muted">
            ⚡ Najrýchlejšie ucho: <strong>{view.best.name}</strong> uhádol/a „{view.best.title}"
            už po {segLabel(view.best.segmentSeconds)} za {view.best.points}{' '}
            {bodWord(view.best.points)}.
          </p>
        )}
        {view.correctCounts.length > 0 && (
          <p className="muted">
            🎯 Uhádnuté pesničky:{' '}
            {view.correctCounts.map((c) => `${c.name} ×${c.count}`).join(' · ')}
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
                title: '🎵 Hádaj pesničku',
                subtitle:
                  view.winnerNames.length > 0
                    ? `Vyhráva ${view.winnerNames.join(' a ')}!`
                    : 'Výsledky večera',
                lines: sorted.map(
                  (p, i) => `${i + 1}. ${p.name} — ${p.totalPoints} ${bodWord(p.totalPoints)}`,
                ),
                bg: ['#db2777', '#2e1065'],
                fileName: 'hadaj-pesnicku-vysledok.png',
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

  const atMaxSegment = view.segmentIdx >= view.maxSegmentIdx
  return (
    <section className="card center newgame-panel pesnicka-panel">
      <h2>
        🎵 Hádaj pesničku — kolo {view.round}
        {view.lengthMode === 'rounds' && !view.dailyActive ? `/${view.totalRounds}` : ''}
      </h2>
      <p className="pesnicka-meta">
        <span>
          {view.dailyActive
            ? '📅 Denná výzva'
            : (view.categories?.length ?? 0) >= game.PESNICKA_CATEGORIES.length
              ? 'Mix kategórií'
              : (view.categories ?? [view.category]).join(', ')}
        </span>
        {view.lengthMode === 'target' && !view.dailyActive && (
          <span>Cieľ {view.targetScore} {bodWord(view.targetScore)}</span>
        )}
      </p>

      {/* Úrovne ako v Guess the song: aktuálna svieti, ostatné sú tlmené. */}
      <div className="pesnicka-levels" role="group" aria-label="Úroveň obtiažnosti">
        {game.PESNICKA_DIFFICULTIES.map((d) => (
          <span
            key={d.v}
            className={`pesnicka-level level-${d.v}${
              d.v === view.difficulty ? ' current' : d.v < view.difficulty ? ' done' : ''
            }`}
            aria-current={d.v === view.difficulty ? 'true' : undefined}
          >
            {d.label}
          </span>
        ))}
      </div>

      {/* Línia sekúnd pod úrovňami: úseky oddelené čiarami, vyplnené po aktuálny. */}
      <div className="pesnicka-line" role="group" aria-label="Úseky ukážky">
        {game.PESNICKA_SEGMENTS.map((sec, i) => (
          <div
            key={sec}
            className={`pesnicka-line-seg${i <= view.segmentIdx ? ' filled' : ''}${
              i === view.segmentIdx ? ' current' : ''
            }${i > view.maxSegmentIdx ? ' locked' : ''}`}
            style={{ flexGrow: [1, 1.4, 2, 3.4, 4.6, 5.6][i] }}
          >
            <span className="pesnicka-line-fill" />
            <span className="pesnicka-line-label">
              {segLabel(sec)}
              <small>{game.PESNICKA_POINTS[i]} b</small>
            </span>
          </div>
        ))}
      </div>
      {view.difficulty >= 5 && view.phase === 'round' && (
        <p className="muted small">Nemožné: najdlhšia ukážka je 5 s.</p>
      )}

      {view.audioUrl && (
        <audio ref={audioRef} preload="none" onEnded={stopAudio} />
      )}

      {view.phase === 'round' && (
        <>
          <div className={`pesnicka-vinyl${playing ? ' spinning' : ''}`} aria-hidden="true">
            <span className="pesnicka-vinyl-label">?</span>
          </div>
          {isHost || solo ? (
            <>
              <button
                type="button"
                className="pesnicka-play"
                disabled={!view.audioUrl}
                onClick={playSegment}
                aria-label={`Prehrať ukážku ${segLabel(view.segmentSeconds)}`}
              >
                {playing ? '■' : '▶'}
              </button>
              <p className="pesnicka-segment-chip">
                {segLabel(view.segmentSeconds)} · {view.segmentPoints}{' '}
                {bodWord(view.segmentPoints)}
              </p>
              {!solo && <p className="muted small">Ukážka hrá na tvojom telefóne — si reprák partie. 🔊</p>}
            </>
          ) : (
            <>
              <p className="muted">🔊 Ukážka hrá na telefóne hostiteľa — počúvaj!</p>
              <p className="pesnicka-segment-chip">
                {segLabel(view.segmentSeconds)} · {view.segmentPoints}{' '}
                {bodWord(view.segmentPoints)}
              </p>
              <button
                type="button"
                className="btn ghost small"
                disabled={!view.audioUrl}
                onClick={playSegment}
              >
                {playing ? '■ Zastaviť' : '▶ Prehrať aj u mňa'}
              </button>
            </>
          )}

          {view.guesses.length > 0 && (
            <ul className="pesnicka-guesses">
              {view.guesses.map((g, i) => (
                <li key={i} className={g.correct ? 'correct' : 'wrong'}>
                  {g.correct ? '✅' : '❌'} {g.name}: {g.title}
                  {g.artist ? ` — ${g.artist}` : ''}
                </li>
              ))}
            </ul>
          )}

          {(view.buzzedByName || view.buzzedByMe) && buzzLeft !== null && (
            <div
              className={`pesnicka-buzz-timer${buzzLeft <= 5 ? ' low' : ''}`}
              role="timer"
              aria-label={`Na tip zostáva ${buzzLeft} ${sekundaWord(buzzLeft)}`}
            >
              <span className="pesnicka-buzz-timer-text">
                ⏱ {buzzLeft} s{view.buzzedByMe ? ' na tvoj tip' : ' na tip'}
              </span>
              <span className="pesnicka-buzz-timer-track">
                <span
                  className="pesnicka-buzz-timer-fill"
                  style={{
                    width: `${Math.min(100, (buzzLeft / game.PESNICKA_BUZZ_SECONDS) * 100)}%`,
                  }}
                />
              </span>
            </div>
          )}

          <div className="pesnicka-actions">
          {view.buzzedByMe && !buzzExpiredLocal ? (
            <div className="pesnicka-search">
              <p className="pesnicka-buzzed">🙋 Tipuješ ty — nájdi pesničku:</p>
              {wrongMsg && <p className="pesnicka-wrong">{wrongMsg}</p>}
              <input
                disabled={buzzExpiredLocal}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Názov pesničky alebo interpret…"
                maxLength={60}
                autoFocus
                autoCapitalize="words"
                autoCorrect="off"
                spellCheck={false}
                aria-label="Vyhľadávanie pesničky"
              />
              {searching && <p className="muted small">Hľadám…</p>}
              {searchError && !searching && <p className="muted small">{searchError}</p>}
              <ul className="pesnicka-results">
                {results.map((r) => (
                  <li key={r.trackId}>
                    <button
                      type="button"
                      className="pesnicka-result"
                      disabled={acting || buzzExpiredLocal}
                      onClick={() => submitGuess(r)}
                    >
                      {r.artworkUrl ? (
                        <img src={r.artworkUrl} alt="" width={44} height={44} />
                      ) : (
                        <span className="pesnicka-result-icon">🎵</span>
                      )}
                      <span className="pesnicka-result-text">
                        <strong>{r.title}</strong>
                        <span>{r.artist}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn ghost small"
                disabled={acting}
                onClick={onCancelBuzz}
              >
                Neviem — prenechať tipovanie ostatným
              </button>
            </div>
          ) : view.buzzedByName && !buzzExpiredLocal ? (
            <p className="pesnicka-buzzed">🙋 {view.buzzedByName} vie! Tipuje…</p>
          ) : view.buzzBlockedMe || (view.buzzedByMe && buzzExpiredLocal) ? (
            <div>
              <p className="pesnicka-buzzed pesnicka-timed-out">
                ⏰ V tomto kole už tipovať nemôžeš.
                {solo
                  ? ' Skipom predĺž ukážku a tipuj znova, alebo pesničku odhaľ.'
                  : ' Tipovať môžu ostatní.'}
              </p>
              {isHost && (
                <button
                  type="button"
                  className="btn primary big"
                  disabled={acting}
                  onClick={onReveal}
                >
                  👁 Odhaľ pesničku
                </button>
              )}
            </div>
          ) : (
            <div className="pesnicka-viem-wrap">
              <button
                type="button"
                className="btn primary big pesnicka-viem"
                disabled={acting}
                onClick={onBuzz}
              >
                🙋 Viem!
              </button>
              <p className="muted small pesnicka-viem-note">
                Po ťuknutí máš {game.PESNICKA_BUZZ_SECONDS} {sekundaWord(game.PESNICKA_BUZZ_SECONDS)} na tip.
                {(view.buzzTimedOutNames ?? []).length > 0 &&
                  ` Už nemôžu tipovať: ${(view.buzzTimedOutNames ?? []).join(', ')}.`}
              </p>
            </div>
          )}

          {isHost ? (
            <button
              type="button"
              className="btn ghost big pesnicka-skip"
              disabled={acting}
              onClick={onSkip}
            >
              ⏭ Skip
              <small>
                {atMaxSegment
                  ? 'odhaliť pesničku'
                  : `na ${segLabel(game.PESNICKA_SEGMENTS[view.segmentIdx + 1])}`}
              </small>
            </button>
          ) : (
            <p className="muted small">Skip (dlhšiu ukážku) môže stlačiť len hostiteľ.</p>
          )}
          </div>
        </>
      )}

      {view.phase === 'reveal' && view.revealed && (
        <>
          {view.revealed.artworkUrl ? (
            <img
              className="pesnicka-artwork"
              src={view.revealed.artworkUrl}
              alt={`Obal: ${view.revealed.title}`}
            />
          ) : (
            <div className="pesnicka-vinyl" aria-hidden="true">
              <span className="pesnicka-vinyl-label">🎵</span>
            </div>
          )}
          <p className="pesnicka-revealed-title">{view.revealed.title}</p>
          <p className="pesnicka-revealed-artist">
            {view.revealed.artist} · {view.revealed.category}
          </p>
          <p className="newgame-winner">
            {view.revealed.byName
              ? `🎉 ${view.revealed.byName} uhádol/a za ${view.revealed.points} ${bodWord(
                  view.revealed.points,
                )}!`
              : 'Nikto neuhádol — pesnička je odhalená.'}
          </p>
          {view.guesses.length > 0 && (
            <ul className="pesnicka-guesses">
              {view.guesses.map((g, i) => (
                <li key={i} className={g.correct ? 'correct' : 'wrong'}>
                  {g.correct ? '✅' : '❌'} {g.name}: {g.title}
                  {g.artist ? ` — ${g.artist}` : ''}
                </li>
              ))}
            </ul>
          )}
          <div className="row center-row">
            <button
              type="button"
              className="btn ghost"
              disabled={!view.audioUrl}
              onClick={playFull}
            >
              {playing ? '■ Zastaviť ukážku' : '▶ Prehrať ukážku'}
            </button>
            {view.revealed.trackViewUrl && (
              <a
                className="btn ghost"
                href={view.revealed.trackViewUrl}
                target="_blank"
                rel="noreferrer"
              >
                🍎 Apple Music
              </a>
            )}
          </div>
          <p className="muted small">Ukážka a obal: Apple Music (iTunes).</p>
          <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
            {view.dailyActive ? 'Dokončiť dennú výzvu →' : 'Ďalšia pesnička →'}
          </button>
        </>
      )}

      {scoreboard}
    </section>
  )
}
