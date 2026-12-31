// Panel hry 🤖📸 Čo je to? (13. 12. 2026, brožúrka 36× áno).
// Obrázok sa odkrýva po dlaždiciach mriežky — odkrývanie riadi server
// časom (startedAt + rýchlosť + pauzy pri „Viem!") a klient celý
// obrázok nikdy nedostane: view nesie len URL už odkrytých dlaždíc
// (serverové výrezy s kľúčom kola). Ďalšiu dlaždicu si panel vyžiada
// podľa lokálneho času odkrytia (korekcia hodín cez serverNow),
// server ju ale vydá až po skutočnom čase odkrytia (403 = ešte nie,
// skúsi sa znova). Celý obrázok ide až po odhalení.
// Tipuje sa len písaním, správnosť vyhodnotí server (aj s preklepmi,
// bez diakritiky, pri osobách stačí priezvisko).
import { useEffect, useMemo, useRef, useState } from 'react'
import * as game from '../lib/game'
import type { PlayerView } from '../lib/game'
import {
  playFinale,
  playObrazokBuzz,
  playObrazokCorrect,
  playObrazokLastChance,
  playObrazokTile,
  playObrazokWrong,
  startTicking,
  stopTicking,
} from '../lib/sounds'
import { bodWord, sekundaWord } from '../lib/sk'

const DAILY_KEY = 'blizko.obrazok.daily.v1'

export interface ObrazokDailyRecord {
  day: string
  points: number
  correct: number
}

/** Lokálny výsledok dnešnej dennej výzvy (len toto zariadenie). */
export function readObrazokDaily(): ObrazokDailyRecord | null {
  try {
    const raw = localStorage.getItem(DAILY_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ObrazokDailyRecord
    return parsed && typeof parsed.day === 'string' ? parsed : null
  } catch {
    return null
  }
}

/** Zdieľanie výsledku ako obrázok (canvas) — vzor Hádaj pesničku (R8). */
async function shareResultImage(opts: {
  title: string
  subtitle: string
  lines: string[]
  fileName: string
}): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 1000
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const grad = ctx.createLinearGradient(0, 0, 0, 1000)
  grad.addColorStop(0, '#0891b2')
  grad.addColorStop(1, '#164e63')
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

export function ObrazokPanel({
  view,
  players,
  acting,
  isHost,
  tiebreakWinnerName,
  onBuzz,
  onGuess,
  onConfirmTypo,
  onNext,
  onRematch,
}: {
  view: game.ObrazokView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  /** Víťaz rozstrelu pri remíze (R5) — má prednosť pred winnerNames. */
  tiebreakWinnerName?: string | null
  onBuzz: () => void
  onGuess: (text: string) => Promise<'correct' | 'wrong' | 'typo' | null>
  onConfirmTypo: (accept: boolean) => Promise<'correct' | 'wrong' | null>
  onNext: () => void
  onRematch: () => void
}) {
  const [guess, setGuess] = useState('')
  const [wrongMsg, setWrongMsg] = useState('')
  const [sharing, setSharing] = useState(false)
  const [imgError, setImgError] = useState(false)
  const [failedTiles, setFailedTiles] = useState<ReadonlySet<string>>(new Set())
  const tileRetryTimer = useRef<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const me = players.find((p) => p.isMe)
  const solo = players.length === 1
  const sorted = [...players].sort((a, b) => b.totalPoints - a.totalPoints)
  const streakOf = (name: string) => view.streaks.find((s) => s.name === name)?.streak ?? 0

  // Korekcia hodín telefónu voči serveru (serverNow z pohľadu).
  const serverOffset = useMemo(
    () => Date.parse(view.serverNow) - Date.now(),
    [view.serverNow],
  )
  const serverNow = now + serverOffset

  // Lokálne tiknutie počas kola / poslednej šance (dlaždice + odpočty).
  useEffect(() => {
    if (view.phase !== 'round' && view.phase !== 'last') return
    setNow(Date.now())
    const t = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(t)
  }, [view.phase, view.round])

  // Odkryté dlaždice podľa serverových časov (startedAt + pauzy).
  const revealedCount = useMemo(() => {
    if (view.phase === 'last' || view.phase === 'reveal' || view.phase === 'finished') {
      return view.totalTiles
    }
    if (view.phase !== 'round' || !view.startedAt) return 0
    const end = view.pauseStartedAt ? Date.parse(view.pauseStartedAt) : serverNow
    const activeMs = Math.max(0, end - Date.parse(view.startedAt) - view.pausedMs)
    const perTile = view.revealTotalMs / view.totalTiles
    return Math.min(view.totalTiles, Math.floor(activeMs / perTile))
  }, [view, serverNow])
  const revealedPct = Math.round((revealedCount / view.totalTiles) * 100)
  const revealedSet = useMemo(
    () => new Set(view.tileOrder.slice(0, revealedCount)),
    [view.tileOrder, revealedCount],
  )

  // Efektívna posledná šanca aj lokálne: obrázok je celý odkrytý a
  // beží 5 s okno, hoci server fázu 'last' ešte nezapísal (polling).
  const fullRevealAt =
    view.startedAt && !view.pauseStartedAt
      ? Date.parse(view.startedAt) + view.pausedMs + view.revealTotalMs
      : null
  const localLastEndsAt =
    view.phase === 'round' &&
    view.buzzQueueNames.length === 0 &&
    revealedCount >= view.totalTiles &&
    fullRevealAt !== null
      ? fullRevealAt + game.OBRAZOK_LAST_CHANCE_SECONDS * 1000
      : null
  const isLast =
    view.phase === 'last' || (localLastEndsAt !== null && serverNow < localLastEndsAt)
  const lastEndsAt = view.lastChanceEndsAt
    ? Date.parse(view.lastChanceEndsAt)
    : localLastEndsAt
  const lastLeft =
    isLast && lastEndsAt !== null
      ? Math.max(0, Math.ceil((lastEndsAt - serverNow) / 1000))
      : null
  const buzzLeft = view.buzzEndsAt
    ? Math.max(0, Math.ceil((Date.parse(view.buzzEndsAt) - serverNow) / 1000))
    : null
  // Prvé kolo čaká na koniec intra (Daniel 13. 12. 2026) — server
  // posunul startedAt, dovtedy sa nič neodkrýva a nedá sa buzznúť.
  const introWaitLeft =
    view.phase === 'round' && view.startedAt && serverNow < Date.parse(view.startedAt)
      ? Math.ceil((Date.parse(view.startedAt) - serverNow) / 1000)
      : null

  // Nové kolo: vyčisti tip aj chybu obrázka.
  useEffect(() => {
    setGuess('')
    setWrongMsg('')
    setImgError(false)
    setFailedTiles(new Set())
  }, [view.round])

  // Zvuky: odkrytie dlaždice, „Viem!", posledná šanca, odhalenie.
  const prevCount = useRef<{ round: number; count: number }>({ round: view.round, count: revealedCount })
  useEffect(() => {
    const prev = prevCount.current
    if (prev.round === view.round && revealedCount > prev.count && view.phase === 'round') {
      playObrazokTile()
    }
    prevCount.current = { round: view.round, count: revealedCount }
  }, [revealedCount, view.round, view.phase])

  const prevPhase = useRef(view.phase)
  const prevBuzzed = useRef(view.buzzedByName)
  const prevLast = useRef(isLast)
  useEffect(() => {
    if (isLast && !prevLast.current) playObrazokLastChance()
    prevLast.current = isLast
  }, [isLast])
  useEffect(() => {
    if (prevPhase.current !== view.phase) {
      if (view.phase === 'reveal') {
        if (view.revealed?.byName && me && view.revealed.byName === me.name) {
          playObrazokCorrect()
        } else if (!view.revealed?.byName) {
          playObrazokWrong()
        }
      } else if (view.phase === 'finished') {
        playFinale()
        if (view.dailyActive && view.dailyDay && solo && me) {
          try {
            const record: ObrazokDailyRecord = {
              day: view.dailyDay,
              points: me.totalPoints,
              correct: view.correctCounts.find((c) => c.name === me.name)?.count ?? 0,
            }
            localStorage.setItem(DAILY_KEY, JSON.stringify(record))
          } catch {
            /* lokálne skóre nesmie pokaziť hru */
          }
        }
      }
    }
    prevPhase.current = view.phase
  }, [view.phase, view.revealed, view.dailyActive, view.dailyDay, view.correctCounts, solo, me])

  useEffect(() => {
    if (view.buzzedByName && view.buzzedByName !== prevBuzzed.current && !view.buzzedByMe) {
      playObrazokBuzz()
    }
    prevBuzzed.current = view.buzzedByName
  }, [view.buzzedByName, view.buzzedByMe])

  // Tikanie v posledných sekundách tipu / poslednej šance.
  useEffect(() => {
    const urgent =
      (view.buzzedByMe && buzzLeft !== null && buzzLeft <= 3 && buzzLeft > 0) ||
      (isLast && lastLeft !== null && lastLeft <= 3 && lastLeft > 0)
    if (urgent) startTicking()
    else stopTicking()
    return () => stopTicking()
  }, [view.buzzedByMe, buzzLeft, isLast, lastLeft])

  const submitGuess = () => {
    const text = guess.trim()
    if (!text || acting) return
    void onGuess(text).then((res) => {
      if (res === 'wrong') {
        playObrazokWrong()
        setWrongMsg(
`❌ „${text}" to nie je — v tomto kole už tipovať nemôžeš.`,
        )
        setGuess('')
      } else if (res === 'correct' || res === 'typo') {
        // Pri preklepe sa ukáže „Mali ste na mysli: …?" z view —
        // tip sa zapíše až po potvrdení Áno/Nie.
        setWrongMsg('')
        setGuess('')
      }
    })
  }

  const confirmTypo = (accept: boolean) => {
    if (acting) return
    const pending = view.typoConfirmMe
    void onConfirmTypo(accept).then((res) => {
      if (res === 'wrong') {
        playObrazokWrong()
        if (pending) {
          setWrongMsg(
`❌ „${pending.guessText}" to nie je — v tomto kole už tipovať nemôžeš.`,
          )
        }
      } else if (res === 'correct') {
        setWrongMsg('')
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

  // URL dlaždice: zo view (serverom potvrdená odkrytá), alebo
  // odvodená z známej dlaždice pre práve lokálne odkrytú — server
  // ju vydá len, keď čas odkrytia naozaj nastal.
  const knownTileUrl = view.tiles.find((t): t is string => !!t) ?? null
  const tileUrlFor = (i: number): string | null => {
    if (view.tiles[i]) return view.tiles[i]
    if (!knownTileUrl || !revealedSet.has(i)) return null
    try {
      const u = new URL(knownTileUrl)
      u.searchParams.set('t', String(i))
      return u.toString()
    } catch {
      return knownTileUrl.replace(/([?&]t=)\d+/, `$1${i}`)
    }
  }
  const onTileError = (i: number) => {
    const id = `${view.round}-${i}`
    setFailedTiles((prev) => new Set(prev).add(id))
    // Server mohol byť o chvíľu pozadu za lokálnym časom — o 700 ms
    // sa dlaždice skúsia znova (úspešné idú z cache prehliadača).
    if (tileRetryTimer.current === null) {
      tileRetryTimer.current = window.setTimeout(() => {
        tileRetryTimer.current = null
        setFailedTiles(new Set())
      }, 700)
    }
  }

  const picture = (revealedName: string | null) => (
    <div
      className="obrazok-stage"
      role="img"
      aria-label={
        revealedName
          ? `Obrázok: ${revealedName}`
          : `Tajný obrázok, kategória ${view.categoryLabel ?? ''}, odkrytých ${revealedPct} %`
      }
    >
      {view.phase === 'reveal' && view.revealed?.img && !imgError ? (
        <img
          className="obrazok-img"
          src={view.revealed.img}
          alt=""
          draggable={false}
          onError={() => setImgError(true)}
        />
      ) : view.phase === 'reveal' ? (
        <div className="obrazok-img obrazok-img-fallback" aria-hidden="true">
          🤖📸
        </div>
      ) : (
        <div
          className="obrazok-tiles"
          style={{
            gridTemplateColumns: `repeat(${view.cols}, 1fr)`,
            gridTemplateRows: `repeat(${view.rows}, 1fr)`,
          }}
          aria-hidden="true"
        >
          {Array.from({ length: view.totalTiles }, (_, i) => {
            const url = tileUrlFor(i)
            const show = !!url && !failedTiles.has(`${view.round}-${i}`)
            return (
              <span
                key={`${view.round}-${i}`}
                className={`obrazok-tile${show ? ' has-img' : ''}`}
              >
                {show ? (
                  <img
                    className="obrazok-tile-img"
                    src={url}
                    alt=""
                    draggable={false}
                    onError={() => onTileError(i)}
                  />
                ) : (
                  <span className="obrazok-tile-q">?</span>
                )}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )

  if (view.phase === 'finished') {
    const winners = tiebreakWinnerName ? [tiebreakWinnerName] : view.winnerNames
    const podium = sorted.slice(0, 3)
    return (
      <section className="card center newgame-panel obrazok-panel">
        <h2>🤖📸 Čo je to? — finále</h2>
        <p className="newgame-winner">
          {winners.length > 0
            ? `🏆 Vyhráva ${winners.join(' a ')}!`
            : 'Hra skončila bez víťaza.'}
        </p>
        {view.dailyActive && me && (
          <p className="muted">
            📅 Denná výzva: {me.totalPoints} {bodWord(me.totalPoints)} ·{' '}
            {view.correctCounts.find((c) => c.name === me.name)?.count ?? 0}/
            {game.OBRAZOK_DAILY_ROUNDS} uhádnuté. Umiestnenie nájdeš vo Viac →
            Rebríček → Čo je to?.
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
            ⚡ Najrýchlejšie oko: <strong>{view.best.name}</strong> uhádol/a „
            {view.best.title}" už pri {view.best.revealedPct} % odkrytia za{' '}
            {view.best.points} {bodWord(view.best.points)}.
          </p>
        )}
        {view.correctCounts.length > 0 && (
          <p className="muted">
            🎯 Uhádnuté obrázky:{' '}
            {view.correctCounts.map((c) => `${c.name} ×${c.count}`).join(' · ')}
          </p>
        )}
        {view.gallery.length > 0 && (
          <>
            <h3 className="obrazok-gallery-title">🖼️ Galéria obrázkov</h3>
            <div className="obrazok-gallery">
              {view.gallery.map((g) => (
                <figure key={g.round} className="obrazok-gallery-item">
                  {g.img ? (
                    <img src={g.img} alt={g.name} loading="lazy" draggable={false} />
                  ) : (
                    <div className="obrazok-gallery-fallback" aria-hidden="true">🤖📸</div>
                  )}
                  <figcaption>
                    <strong>{g.name}</strong>
                    <span>
                      {g.categoryLabel} ·{' '}
                      {g.byName
                        ? `${g.byName} za ${g.points} ${bodWord(g.points)} (${g.revealedPct} %)`
                        : 'nikto neuhádol'}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </>
        )}
        <div className="row center-row">
          <button
            type="button"
            className="btn"
            disabled={sharing}
            onClick={() => {
              setSharing(true)
              void shareResultImage({
                title: '🤖📸 Čo je to?',
                subtitle:
                  winners.length > 0
                    ? `Vyhráva ${winners.join(' a ')}!`
                    : 'Výsledky večera',
                lines: sorted.map(
                  (p, i) => `${i + 1}. ${p.name} — ${p.totalPoints} ${bodWord(p.totalPoints)}`,
                ),
                fileName: 'co-je-to-vysledok.png',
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

  const canGuess =
    (view.phase === 'round' && view.buzzedByMe && !isLast) || (isLast && !view.lastChanceGuessedMe)
  const guessExpired = view.buzzedByMe && buzzLeft !== null && buzzLeft <= 0 && !isLast

  return (
    <section className="card center newgame-panel obrazok-panel">
      <h2>
        🤖📸 Čo je to? — kolo {view.round}
        {view.dailyActive
          ? `/${game.OBRAZOK_DAILY_ROUNDS}`
          : view.lengthMode === 'rounds'
            ? `/${view.totalRounds}`
            : ''}
      </h2>
      <p className="obrazok-meta">
        {view.dailyActive && <span className="obrazok-chip">📅 Denná výzva</span>}
        {view.categoryLabel && (
          <span className="obrazok-chip obrazok-chip-category">
            Kategória: {view.categoryLabel}
          </span>
        )}
        <span className="obrazok-chip">{view.difficultyLabel}</span>
        {view.lengthMode === 'target' && !view.dailyActive && (
          <span className="obrazok-chip">Cieľ {view.targetScore} {bodWord(view.targetScore)}</span>
        )}
      </p>

      {picture(view.phase === 'reveal' ? (view.revealed?.name ?? null) : null)}

      {(view.phase === 'round' || isLast) && (
        <>
          <div className="obrazok-progress" aria-hidden="true">
            <span style={{ width: `${revealedPct}%` }} />
          </div>
          <p className="obrazok-points-chip">
            {isLast
              ? `⏰ Posledná šanca — ${lastLeft ?? 0} s · správne za 1 bod`
              : `Odkryté ${revealedPct} % · teraz za ${view.pointsNow} ${bodWord(view.pointsNow)}`}
          </p>
        </>
      )}

      {view.guesses.length > 0 && (
        <ul className="obrazok-guesses">
          {view.guesses.map((g, i) => (
            <li key={i} className={g.correct ? 'correct' : 'wrong'}>
              {g.correct ? '✅' : '❌'} {g.name}:{' '}
              {g.timedOut ? '⏰ čas vypršal' : g.text}
              {g.lastChance ? ' (posledná šanca)' : ''}
            </li>
          ))}
        </ul>
      )}

      {(view.phase === 'round' || isLast) && (
        <>
          {view.buzzedByName && !isLast && buzzLeft !== null && (
            <div
              className={`obrazok-buzz-timer${buzzLeft <= 3 ? ' low' : ''}`}
              role="timer"
              aria-label={`Na tip zostáva ${buzzLeft} ${sekundaWord(buzzLeft)}`}
            >
              <span className="obrazok-buzz-timer-text">
                ⏱ {buzzLeft} s{view.buzzedByMe ? ' na tvoj tip' : ' na tip'}
              </span>
              <span className="obrazok-buzz-timer-track">
                <span
                  className="obrazok-buzz-timer-fill"
                  style={{
                    width: `${Math.min(100, (buzzLeft / game.OBRAZOK_BUZZ_SECONDS) * 100)}%`,
                  }}
                />
              </span>
            </div>
          )}
          {isLast && lastLeft !== null && (
            <div
              className={`obrazok-buzz-timer${lastLeft <= 3 ? ' low' : ''}`}
              role="timer"
              aria-label={`Posledná šanca, zostáva ${lastLeft} ${sekundaWord(lastLeft)}`}
            >
              <span className="obrazok-buzz-timer-text">
                ⏰ Posledná šanca: {lastLeft} s — tipujú všetci!
              </span>
              <span className="obrazok-buzz-timer-track">
                <span
                  className="obrazok-buzz-timer-fill"
                  style={{
                    width: `${Math.min(100, (lastLeft / game.OBRAZOK_LAST_CHANCE_SECONDS) * 100)}%`,
                  }}
                />
              </span>
            </div>
          )}

          {wrongMsg && <p className="obrazok-wrong">{wrongMsg}</p>}

          {view.typoConfirmMe ? (
            <div
              className="obrazok-typo-confirm"
              role="alertdialog"
              aria-label={`Mali ste na mysli: ${view.typoConfirmMe.suggestion}?`}
            >
              <p className="obrazok-buzzed">
                Mali ste na mysli: {view.typoConfirmMe.suggestion}?
              </p>
              <p className="muted small">
                Napísané: „{view.typoConfirmMe.guessText}". Ak áno, tip platí
                ako správny.
              </p>
              <div className="row center-row">
                <button
                  type="button"
                  className="btn primary big"
                  disabled={acting}
                  onClick={() => confirmTypo(true)}
                >
                  ✅ Áno
                </button>
                <button
                  type="button"
                  className="btn big"
                  disabled={acting}
                  onClick={() => confirmTypo(false)}
                >
                  Nie
                </button>
              </div>
            </div>
          ) : canGuess && !guessExpired ? (
            <div className="obrazok-guess-form">
              <p className="obrazok-buzzed">
                {isLast ? '⏰ Posledná šanca — čo je to?' : '🙋 Tipuješ ty — čo je to?'}
              </p>
              <div className="row obrazok-guess-row">
                <input
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitGuess()
                  }}
                  placeholder="Napíš tip… (bez diakritiky stačí)"
                  maxLength={60}
                  autoFocus
                  autoCapitalize="words"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-label="Tvoj tip"
                />
                <button
                  type="button"
                  className="btn primary"
                  disabled={acting || !guess.trim()}
                  onClick={submitGuess}
                >
                  Tipnúť
                </button>
              </div>
              <p className="muted small">
                Appka uzná aj preklepy a gramatiku
                {view.category === 'znami' || view.category === 'historicke'
                  ? '; pri osobách stačí priezvisko.'
                  : '.'}
              </p>
            </div>
          ) : isLast ? (
            <p className="obrazok-buzzed">
'⏰ Posledná šanca beží…'
            </p>
          ) : view.myQueuePosition !== null && view.myQueuePosition > 0 ? (
            <p className="obrazok-buzzed">
              🙋 Si vo fronte ({view.myQueuePosition + 1}. v poradí) — ak{' '}
              {view.buzzedByName} tipne zle, tipuješ ty.
            </p>
          ) : view.buzzedByName ? (
            <p className="obrazok-buzzed">
              🙋 {view.buzzedByName} vie! Tipuje…
              {view.buzzQueueNames.length > 1 &&
                ` Vo fronte: ${view.buzzQueueNames.slice(1).join(', ')}.`}
            </p>
          ) : view.eliminatedMe ? (
            <p className="obrazok-buzzed">❌ Po nesprávnom tipe v tomto kole už tipovať nemôžeš — počkaj na poslednú šancu.</p>
          ) : introWaitLeft !== null ? (
            <p className="obrazok-buzzed">
              🎬 Hra začne o {introWaitLeft} s — po intre sa obrázok začne odkrývať.
            </p>
          ) : (
            <div className="obrazok-viem-wrap">
              <button
                type="button"
                className="btn primary big obrazok-viem"
                disabled={acting}
                onClick={onBuzz}
              >
                🙋 Viem!
              </button>
              <p className="muted small">
                Odkrývanie sa zastaví a máš {game.OBRAZOK_BUZZ_SECONDS} {sekundaWord(game.OBRAZOK_BUZZ_SECONDS)} na
písaný tip. Nesprávny tip je bez bodu a v tomto kole už tipovať nemôžeš.
              </p>
            </div>
          )}
        </>
      )}

      {view.phase === 'reveal' && view.revealed && (
        <>
          <p className="obrazok-revealed-name">{view.revealed.name}</p>
          <p className="obrazok-revealed-meta">{view.revealed.categoryLabel}</p>
          <p className="newgame-winner">
            {view.revealed.byName
              ? `🎉 ${view.revealed.byName} uhádol/a pri ${view.revealed.revealedPct} % odkrytia za ${view.revealed.points} ${bodWord(view.revealed.points)}!`
              : 'Nikto neuhádol — obrázok je odhalený.'}
          </p>
          <button type="button" className="btn primary big" disabled={acting} onClick={onNext}>
            {view.dailyActive && view.round >= game.OBRAZOK_DAILY_ROUNDS
              ? 'Dokončiť dennú výzvu →'
              : 'Ďalší obrázok →'}
          </button>
        </>
      )}

      {scoreboard}
    </section>
  )
}
