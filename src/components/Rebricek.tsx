// Denný rebríček (Daniel 13. 12. 2026): celkové poradie hráčov, čo dnes
// hrali, + umiestnenie v denných výzvach zvlášť pre Slovné schody,
// Krčmový kvíz, Hádaj pesničku a Čo je to?. Pri mene sa ukazuje aj séria dní po
// sebe s dennou výzvou (🔥). Dáta len mená a body — cez game-api.
import { useCallback, useEffect, useState } from 'react'
import {
  getDailyLeaderboard,
  type DailyChallengeKind,
  type DailyLeaderboard,
} from '../lib/game'
import { skPlural } from '../lib/sk'

type Tab = 'celkovo' | DailyChallengeKind

const TABS: { id: Tab; label: string; mascot: string | null; hint: string }[] = [
  {
    id: 'celkovo',
    label: '🏆 Celkovo',
    mascot: null,
    hint: 'Body a výhry zo všetkých dnešných hier (aj denných schodov).',
  },
  {
    id: 'schody',
    label: '🐿️ Schody',
    mascot: 'vevericka',
    hint: 'Denná úloha Slovných schodov — rovnaká pre všetkých, body za kroky a nápovedy.',
  },
  {
    id: 'kviz',
    label: '🦉 Kvíz',
    mascot: 'sova',
    hint: 'Denná výzva Krčmového kvízu — rovnakých 15 otázok pre všetkých.',
  },
  {
    id: 'pesnicka',
    label: '🎵 Pesnička',
    mascot: 'vinyl',
    hint: 'Denná výzva Hádaj pesničku — jedna pesnička dňa, body podľa dĺžky ukážky.',
  },
  {
    id: 'obrazok',
    label: '🤖📸 Čo je to?',
    mascot: null,
    hint: 'Denná výzva Čo je to? — rovnakých 5 obrázkov pre všetkých, body podľa odkrytia.',
  },
]

const MEDALS = ['🥇', '🥈', '🥉']

function pointsLabel(n: number): string {
  return n === 1 ? 'bod' : n >= 2 && n <= 4 ? 'body' : 'bodov'
}

function streakLabel(n: number): string {
  return n === 1 ? 'deň' : n >= 2 && n <= 4 ? 'dni' : 'dní'
}

/** Maskot záložky (public/maskoti/*.b64.txt, ako na stránkach hier). */
function TabMascot({ name }: { name: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    fetch(`/maskoti/${name}.b64.txt`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(name))))
      .then((t) => {
        if (alive) setUrl(`data:image/webp;base64,${t.replace(/\s/g, '')}`)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [name])
  if (!url) return null
  return <img className="rebricek-mascot" src={url} alt="" aria-hidden="true" draggable={false} />
}

export function Rebricek({ myName }: { myName: string }) {
  const [data, setData] = useState<DailyLeaderboard | null>(null)
  const [failed, setFailed] = useState(false)
  const [tab, setTab] = useState<Tab>('celkovo')

  const load = useCallback(() => {
    setFailed(false)
    getDailyLeaderboard()
      .then((d) => {
        if (d) setData(d)
        else setFailed(true)
      })
      .catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const myKey = myName.trim().toLowerCase()
  const isMe = (name: string) => myKey.length > 0 && name.trim().toLowerCase() === myKey
  const activeTab = TABS.find((t) => t.id === tab) ?? TABS[0]

  // Moja séria dní po sebe (z ktoréhokoľvek zoznamu, kde som).
  const myStreak = data
    ? Math.max(
        0,
        ...data.overall.filter((e) => isMe(e.name)).map((e) => e.streak),
        ...Object.values(data.challenges)
          .flat()
          .filter((e) => isMe(e.name))
          .map((e) => e.streak),
      )
    : 0

  return (
    <div className="rebricek">
      <div className="rebricek-head">
        {activeTab.mascot && <TabMascot name={activeTab.mascot} />}
        <div>
          <strong>Denný rebríček</strong>
          <p className="muted small">{activeTab.hint}</p>
          {myStreak > 0 && (
            <p className="rebricek-streak">
              🔥 Tvoja séria: {myStreak} {streakLabel(myStreak)} po sebe s dennou výzvou
            </p>
          )}
        </div>
        <button type="button" className="btn ghost small" onClick={load} aria-label="Obnoviť rebríček">
          ↻
        </button>
      </div>

      <div className="pills rebricek-tabs" role="tablist" aria-label="Rebríček">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`pill ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!data && !failed && (
        <p className="muted">
          <span className="spinner" aria-hidden="true" /> Načítavam rebríček…
        </p>
      )}
      {failed && !data && (
        <p className="muted">📡 Rebríček sa nepodarilo načítať — skontroluj spojenie a skús ↻.</p>
      )}
      {data && !data.ready && (
        <p className="muted">
          🏆 Rebríček sa ešte pripravuje — body sa začnú rátať po najbližšej aktualizácii servera.
        </p>
      )}

      {data?.ready && tab === 'celkovo' && (
        data.overall.length === 0 ? (
          <p className="muted">Dnes ešte nikto nedohral žiadnu hru — buď prvý na vrchole! 🎉</p>
        ) : (
          <ol className="rebricek-list">
            {data.overall.map((e) => (
              <li key={`${e.rank}-${e.name}`} className={`rebricek-row${isMe(e.name) ? ' me' : ''}`}>
                <span className="rebricek-rank">{MEDALS[e.rank - 1] ?? `${e.rank}.`}</span>
                <span className="rebricek-name">
                  {e.name}
                  {e.streak >= 2 && <span className="rebricek-fire" title={`Séria ${e.streak} ${skPlural(e.streak, 'deň', 'dni', 'dní')} po sebe`}> 🔥{e.streak}</span>}
                </span>
                <span className="rebricek-meta muted small">
                  {e.wins > 0 && <>🏆 {e.wins}× · </>}
                  {e.games} {e.games === 1 ? 'hra' : e.games >= 2 && e.games <= 4 ? 'hry' : 'hier'}
                </span>
                <span className="rebricek-points">
                  {e.points} {pointsLabel(e.points)}
                </span>
              </li>
            ))}
          </ol>
        )
      )}

      {data?.ready && tab !== 'celkovo' && (
        (data.challenges[tab] ?? []).length === 0 ? (
          <p className="muted">Dnešnú dennú výzvu ešte nikto nesplnil — skús ju a budeš prvý! 📅</p>
        ) : (
          <ol className="rebricek-list">
            {(data.challenges[tab] ?? []).map((e) => (
              <li key={`${e.rank}-${e.name}`} className={`rebricek-row${isMe(e.name) ? ' me' : ''}`}>
                <span className="rebricek-rank">{MEDALS[e.rank - 1] ?? `${e.rank}.`}</span>
                <span className="rebricek-name">
                  {e.name}
                  {e.streak >= 2 && <span className="rebricek-fire" title={`Séria ${e.streak} ${skPlural(e.streak, 'deň', 'dni', 'dní')} po sebe`}> 🔥{e.streak}</span>}
                </span>
                <span className="rebricek-meta muted small">
                  {e.detail ?? ''}
                  {e.seconds != null && (
                    <>
                      {e.detail ? ' · ' : ''}⏱ {String(e.seconds).replace('.', ',')} s
                    </>
                  )}
                </span>
                <span className="rebricek-points">
                  {e.points} {pointsLabel(e.points)}
                </span>
              </li>
            ))}
          </ol>
        )
      )}

      <p className="muted small">
        Rebríček sa každý deň o polnoci vynuluje. 🔥 = séria dní po sebe s dennou výzvou.
      </p>
    </div>
  )
}
