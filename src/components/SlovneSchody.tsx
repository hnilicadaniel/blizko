// Slovné schody — sólo hra ?BLIZKO! (naživo od 11. 12. 2026).
// Postavené podľa rozhodnutí z brožúry (hra-slovne-schody, všetkých 20 nápadov).
// Bez bodov (bodovanie odmietnuté), bez par (odmietnuté), bez titulov (odmietnuté).
// Všetko beží lokálne v telefóne — hra funguje aj offline.

import { useEffect, useMemo, useRef, useState } from 'react'
import './slovne-schody.css'
import { skPlural } from '../lib/sk'
import {
  addHistoryEntry,
  canonicalWord,
  computeStats,
  dailyLadder,
  diffCount,
  hintNext,
  isReachable,
  ladderKey,
  loadDailyDone,
  loadHistory,
  loadSettings,
  loadUsedLadders,
  markDailyDone,
  markLadderUsed,
  neighborsOf,
  pickLadder,
  saveSettings,
  shortestPath,
  todayKey,
  type DesignStyle,
  type Ladder,
  type Obtiaznost,
  type Settings,
  type TaskResult,
  type TimeLimit,
} from '../lib/slovneSchody'
import {
  playBuzzer,
  playDing,
  playFinale,
  setSoundEnabled,
  unlockAudio,
} from '../lib/sounds'
import {
  isTestMode,
  isTestPlayerName,
  schodyDailyHint,
  startSchodyDaily,
  submitSchodyDailyResult,
} from '../lib/game'

/** Meno hráča z profilu (Viac → Profil), záloha posledné použité meno. */
function profileName(): string {
  try {
    const raw = localStorage.getItem('blizko-profile')
    const name = raw ? (JSON.parse(raw) as { name?: string }).name : ''
    return (name ?? '').trim() || (localStorage.getItem('blizko-last-name') ?? '').trim()
  } catch {
    return ''
  }
}

type Screen =
  | 'home'
  | 'setup'
  | 'play'
  | 'taskDone'
  | 'sessionDone'
  | 'freeSetup'
  | 'history'
  | 'stats'

interface ActiveTask {
  ladder: Ladder
  mode: 'session' | 'daily' | 'free'
  chain: string[]
  hintsUsed: number
  startedAt: number
  hintShown: string | null
  /** Podpísaný serverový token dennej úlohy; null = bez rebríčka
   *  (offline štart, lokálny fallback nápovedy, starý progress). */
  dailyToken?: string | null
}

// Rozrobená úloha sa ukladá do localStorage, aby po obnove stránky
// hráč pokračoval tam, kde skončil (13. 12. 2026). Kľúč číta aj
// App.tsx (SCHODY_PROGRESS_KEY) — po obnove otvorí rovno túto stránku.
const PROGRESS_KEY = 'blizko.schody.progress.v1'

interface SavedProgress {
  task: ActiveTask
  sessionLadders: Ladder[]
  sessionIndex: number
  sessionResults: TaskResult[]
  secondsLeft: number | null
  input: string
  savedAt: number
  dateKey: string
}

function loadProgress(): SavedProgress | null {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<SavedProgress>
    const t = p.task
    if (
      !t ||
      !t.ladder ||
      typeof t.ladder.start !== 'string' ||
      typeof t.ladder.goal !== 'string' ||
      !Array.isArray(t.chain) ||
      t.chain.length === 0 ||
      !t.chain.every((w) => typeof w === 'string') ||
      (t.mode !== 'session' && t.mode !== 'daily' && t.mode !== 'free')
    ) {
      return null
    }
    // Včerajšia denná úloha sa neobnovuje.
    if (t.mode === 'daily' && p.dateKey !== todayKey()) {
      localStorage.removeItem(PROGRESS_KEY)
      return null
    }
    const savedAt = typeof p.savedAt === 'number' ? p.savedAt : Date.now()
    return {
      task: {
        ...t,
        hintsUsed: typeof t.hintsUsed === 'number' ? t.hintsUsed : 0,
        hintShown: typeof t.hintShown === 'string' ? t.hintShown : null,
        dailyToken: typeof t.dailyToken === 'string' ? t.dailyToken : null,
        // Čas strávený mimo stránky sa do úlohy nepočíta.
        startedAt:
          (typeof t.startedAt === 'number' ? t.startedAt : savedAt) +
          Math.max(0, Date.now() - savedAt),
      },
      sessionLadders: Array.isArray(p.sessionLadders) ? p.sessionLadders : [],
      sessionIndex: typeof p.sessionIndex === 'number' ? p.sessionIndex : 0,
      sessionResults: Array.isArray(p.sessionResults) ? p.sessionResults : [],
      secondsLeft: typeof p.secondsLeft === 'number' ? p.secondsLeft : null,
      input: typeof p.input === 'string' ? p.input : '',
      savedAt,
      dateKey: typeof p.dateKey === 'string' ? p.dateKey : todayKey(),
    }
  } catch {
    return null
  }
}

function clearProgress(): void {
  try {
    localStorage.removeItem(PROGRESS_KEY)
  } catch {
    /* ignore */
  }
}

const DIFF_LABEL: Record<Obtiaznost, string> = {
  lahke: 'Ľahká',
  stredne: 'Stredná',
  tazke: 'Ťažká',
}

const DESIGN_LABEL: Record<DesignStyle, string> = {
  list: 'Zoznam',
  stairs: 'Schody',
  path: 'Cesta',
}

function fmtTime(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds)
  return `${Math.floor(s / 60)}:${`${s % 60}`.padStart(2, '0')}`
}

export default function SlovneSchody({
  onPlayingChange,
  introPaused = false,
}: {
  onPlayingChange?: (playing: boolean) => void
  /** Intro beží — úloha sa rozbehne až po ňom (13. 12. 2026). */
  introPaused?: boolean
}) {
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  // Rozrobená úloha z pred obnovenia stránky (13. 12. 2026).
  const [restored] = useState<SavedProgress | null>(() => loadProgress())
  // Slovné schody nesmú štartovať hneď — najprv nastavenia (30. 12. 2026).
  // Aj rozrobená úloha sa len ponúkne na pokračovanie v nastaveniach.
  const [screen, setScreen] = useState<Screen>('setup')
  const [setupIntent, setSetupIntent] = useState<'session' | 'daily'>('session')
  const [history, setHistory] = useState<TaskResult[]>(() => loadHistory())
  const [dailyDoneMap, setDailyDoneMap] = useState<Record<string, boolean>>(() =>
    loadDailyDone(),
  )
  const [sessionLadders, setSessionLadders] = useState<Ladder[]>(
    () => restored?.sessionLadders ?? [],
  )
  const [sessionIndex, setSessionIndex] = useState(() => restored?.sessionIndex ?? 0)
  const [sessionResults, setSessionResults] = useState<TaskResult[]>(
    () => restored?.sessionResults ?? [],
  )
  const [task, setTask] = useState<ActiveTask | null>(() => restored?.task ?? null)
  const [lastResult, setLastResult] = useState<TaskResult | null>(null)
  const [input, setInput] = useState(() => restored?.input ?? '')
  const [error, setError] = useState<string | null>(null)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    () => restored?.secondsLeft ?? null,
  )
  const [freeStart, setFreeStart] = useState('')
  const [freeGoal, setFreeGoal] = useState('')
  const [freeError, setFreeError] = useState<string | null>(null)
  const [freeLength, setFreeLength] = useState<3 | 4 | 5>(4)
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null)
  const [shareState, setShareState] = useState<string | null>(null)
  const [hintPending, setHintPending] = useState(false)
  const [paused, setPaused] = useState(false)
  const pausedAtRef = useRef<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const prevSoundRef = useRef<boolean | null>(null)

  const daily = useMemo(() => dailyLadder(), [])

  useEffect(() => {
    onPlayingChange?.(screen === 'play')
    return () => onPlayingChange?.(false)
  }, [screen, onPlayingChange])
  const dailyDoneToday = dailyDoneMap[todayKey()] === true

  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock)
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])

  useEffect(() => {
    // Pri otvorení hry ticho — potvrdzovacie cinknutie len keď hráč
    // zvuky ručne zapne prepínačom (zmena vypnuté → zapnuté).
    const toggledOn = prevSoundRef.current === false && settings.sound
    prevSoundRef.current = settings.sound
    setSoundEnabled(settings.sound, { silent: !toggledOn })
    saveSettings(settings)
  }, [settings])

  // Časomiera: odpočítava len počas hrania a nie počas intra.
  useEffect(() => {
    if (screen !== 'play' || !task || settings.timeLimit === 'off' || introPaused || paused) return
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev === null ? prev : Math.max(0, prev - 1)))
    }, 1000)
    return () => window.clearInterval(id)
  }, [screen, task?.ladder.start, settings.timeLimit, introPaused, paused])

  // Čas strávený v intre sa do úlohy neráta.
  const introPausedAtRef = useRef<number | null>(null)
  useEffect(() => {
    if (introPaused) {
      introPausedAtRef.current = Date.now()
    } else if (introPausedAtRef.current !== null) {
      const shift = Date.now() - introPausedAtRef.current
      introPausedAtRef.current = null
      setTask((t) => (t ? { ...t, startedAt: t.startedAt + shift } : t))
    }
  }, [introPaused])

  // Vypršanie limitu rieši samostatný efekt (nie v updateri setState).
  useEffect(() => {
    if (screen === 'play' && task && secondsLeft === 0) {
      failTask('Čas vypršal.')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft])

  // Rozrobená úloha sa priebežne ukladá — obnova stránky ju nestratí.
  useEffect(() => {
    if (screen !== 'play' || !task) return
    try {
      const saved: SavedProgress = {
        task,
        sessionLadders,
        sessionIndex,
        sessionResults,
        secondsLeft,
        input,
        savedAt: Date.now(),
        dateKey: todayKey(),
      }
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(saved))
    } catch {
      /* ignore */
    }
  }, [screen, task, sessionLadders, sessionIndex, sessionResults, secondsLeft, input])

  function updateSettings(patch: Partial<Settings>) {
    setSettings((s) => ({ ...s, ...patch }))
  }

  function startTask(
    ladder: Ladder,
    mode: ActiveTask['mode'],
    dailyToken: string | null = null,
  ) {
    setTask({
      ladder,
      mode,
      chain: [ladder.start],
      hintsUsed: 0,
      startedAt: Date.now(),
      hintShown: null,
      dailyToken,
    })
    setInput('')
    setError(null)
    setSecondsLeft(
      settings.timeLimit === 'task5'
        ? 300
        : settings.timeLimit === 'step60'
          ? 60
          : null,
    )
    setScreen('play')
    window.setTimeout(() => inputRef.current?.focus(), 50)
  }

  function startSession() {
    const used = new Set(loadUsedLadders())
    const ladders: Ladder[] = []
    for (let i = 0; i < settings.sessionTasks; i++) {
      const l = pickLadder(settings.length, settings.difficulty, used)
      ladders.push(l)
      used.add(ladderKey(l))
    }
    setSessionLadders(ladders)
    setSessionIndex(0)
    setSessionResults([])
    startTask(ladders[0], 'session')
  }

  async function startDaily() {
    // Denný rebríček: najprv podpísaný token zo servera (rebrík dňa
    // počíta server rovnako ako klient; ak sa líši — iné časové
    // pásmo telefónu — hrá sa serverový). Offline/bez mena token
    // nepríde a úloha beží ďalej bez zápisu do rebríčka.
    const name = profileName()
    const session = name ? await startSchodyDaily(name) : null
    if (session && (session.start !== daily.ladder.start || session.goal !== daily.ladder.goal)) {
      startTask(
        { start: session.start, goal: session.goal, steps: 0, solution: [], libWords: 0 },
        'daily',
        session.token,
      )
    } else {
      startTask(daily.ladder, 'daily', session?.token ?? null)
    }
  }

  function finishTask(completed: boolean, failReason?: string, chainOverride?: string[]) {
    if (!task) return
    const seconds = Math.round((Date.now() - task.startedAt) / 1000)
    const playerPath = chainOverride ?? task.chain
    const sp = shortestPath(task.ladder.start, task.ladder.goal)
    const result: TaskResult = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: todayKey(),
      mode: task.mode,
      start: task.ladder.start,
      goal: task.ladder.goal,
      length: task.ladder.start.length,
      difficulty: settings.difficulty,
      stepsUsed: Math.max(0, playerPath.length - 1),
      hintsUsed: task.hintsUsed,
      seconds,
      completed,
      playerPath,
      shortestPath: sp,
    }
    // Test sa do lokálnej histórie/štatistík ani dennej série nepočíta.
    const testRun = isTestMode() || isTestPlayerName(profileName())
    if (!testRun) {
      const h = addHistoryEntry(result)
      setHistory(h)
    }
    markLadderUsed(task.ladder)
    if (!testRun && task.mode === 'daily' && completed) {
      markDailyDone(todayKey())
      setDailyDoneMap(loadDailyDone())
    }
    if (task.mode === 'daily' && task.dailyToken) {
      // Denný rebríček: podpísaný token + celá cesta na server
      // (body, čas aj hints overuje server). Bez tokenu (offline
      // štart / lokálny fallback) sa do rebríčka nič nezapíše.
      const name = profileName()
      if (name) {
        void submitSchodyDailyResult(name, task.dailyToken, playerPath)
      }
    }
    if (completed) playFinale()
    clearProgress()
    setLastResult(result)
    setTask(null)
    setSecondsLeft(null)
    if (failReason) setError(failReason)
    setScreen('taskDone')
  }

  function failTask(reason: string) {
    playBuzzer()
    finishTask(false, reason)
  }

  function submitStep() {
    if (!task) return
    const prev = task.chain[task.chain.length - 1]
    const word = canonicalWord(input)
    const len = task.ladder.start.length
    if (!word) {
      playBuzzer()
      setError('Toto slovo nepoznám — skús iné.')
      return
    }
    if (word.length !== len) {
      playBuzzer()
      setError(`Slovo musí mať ${len} ${skPlural(len, 'písmeno', 'písmená', 'písmen')}.`)
      return
    }
    if (word === prev) {
      playBuzzer()
      setError('To je to isté slovo — zmeň jedno písmeno.')
      return
    }
    if (task.chain.includes(word)) {
      playBuzzer()
      setError('Toto slovo už v schodoch je.')
      return
    }
    if (diffCount(prev, word) !== 1) {
      playBuzzer()
      setError('Zmeň práve jedno písmeno.')
      return
    }
    const chain = [...task.chain, word]
    playDing()
    setError(null)
    setInput('')
    if (word === task.ladder.goal) {
      setTask({ ...task, chain })
      finishTask(true, undefined, chain)
      return
    }
    setTask({ ...task, chain, hintShown: null })
    if (settings.timeLimit === 'step60') setSecondsLeft(60)
    window.setTimeout(() => inputRef.current?.focus(), 50)
  }

  function undoStep() {
    if (!task || task.chain.length <= 1) return
    setTask({ ...task, chain: task.chain.slice(0, -1), hintShown: null })
    setError(null)
    setInput('')
  }

  async function useHint() {
    if (!task || task.hintShown || hintPending) return
    const cur = task.chain[task.chain.length - 1]
    if (task.mode === 'daily' && task.dailyToken) {
      // Nápoveda dennej úlohy cez server — hints sa počítajú
      // v podpísanom tokene, klient ich nevie zatajiť.
      setHintPending(true)
      const res = await schodyDailyHint(task.dailyToken, cur)
      setHintPending(false)
      if (res) {
        setTask((t) =>
          t && t.mode === 'daily'
            ? {
                ...t,
                dailyToken: res.token,
                hintsUsed: res.hints,
                hintShown: t.chain[t.chain.length - 1] === cur ? res.word : t.hintShown,
              }
            : t,
        )
        return
      }
      // Fallback: server nedostupný → lokálna nápoveda, ale token
      // sa zahodí (hra pokračuje bez rebríčka), aby hints v tokene
      // nepodhodnotili body.
      setTask((t) => {
        if (!t || t.mode !== 'daily' || t.hintShown) return t
        const next = hintNext(t.chain[t.chain.length - 1], t.ladder.goal)
        return next
          ? { ...t, dailyToken: null, hintShown: next, hintsUsed: t.hintsUsed + 1 }
          : t
      })
      return
    }
    const next = hintNext(cur, task.ladder.goal)
    if (!next) return
    setTask({ ...task, hintShown: next, hintsUsed: task.hintsUsed + 1 })
  }

  function nextAfterTask() {
    if (!lastResult) return
    if (lastResult.mode === 'session' && sessionIndex + 1 < sessionLadders.length) {
      setSessionResults((r) => [...r, lastResult])
      const ni = sessionIndex + 1
      setSessionIndex(ni)
      startTask(sessionLadders[ni], 'session')
    } else if (lastResult.mode === 'session') {
      setSessionResults((r) => [...r, lastResult])
      setScreen('sessionDone')
    } else {
      setScreen('home')
    }
  }

  function startFree() {
    const start = canonicalWord(freeStart)
    const goal = canonicalWord(freeGoal)
    if (!start || !goal) {
      setFreeError('Obidve slová musia byť skutočné slová.')
      return
    }
    if (start.length !== freeLength || goal.length !== freeLength) {
      setFreeError(`Obidve slová musia mať ${freeLength} ${skPlural(freeLength, 'písmeno', 'písmená', 'písmen')}.`)
      return
    }
    if (start === goal) {
      setFreeError('Štart a cieľ sa musia líšiť.')
      return
    }
    if (!isReachable(start, goal)) {
      setFreeError(
        'Z tohto štartu sa k tomuto cieľu nedá dostať — skús iný cieľ.',
      )
      return
    }
    setFreeError(null)
    startTask({ start, goal, steps: 0, solution: [], libWords: 0 }, 'free')
  }

  function randomFreeStart() {
    const base = pickLadder(freeLength, 'stredne', new Set()).start
    const options = [base, ...neighborsOf(base)]
    setFreeStart(options[Math.floor(Math.random() * options.length)])
  }

  async function shareResults() {
    setShareState('Pripravujem obrázok…')
    try {
      const results =
        sessionResults.length > 0 ? sessionResults : lastResult ? [lastResult] : []
      const canvas = drawShareImage(results)
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, 'image/png'),
      )
      if (!blob) throw new Error('Obrázok sa nevytvoril.')
      const file = new File([blob], 'slovne-schody.png', { type: 'image/png' })
      if (
        typeof navigator.share === 'function' &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          files: [file],
          title: 'Slovné schody — ?BLIZKO!',
        })
        setShareState('Zdieľané ✓')
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'slovne-schody.png'
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 5000)
        setShareState('Obrázok stiahnutý ✓')
      }
    } catch (e) {
      setShareState(
        e instanceof Error && e.name === 'AbortError'
          ? null
          : 'Zdieľanie sa nepodarilo — skús znova.',
      )
    }
  }

  const stats = useMemo(() => computeStats(history), [history])

  return (
    <div className="sc-embed">
      <div className="sc-main">
        {screen === 'home' && (
          <div className="card sc-card">
            <h1>Slovné schody</h1>
            <p className="sc-lead">
              Dostaň sa od štartového slova k cieľovému — v každom kroku zmeň
              práve jedno písmeno a každé medzislovo musí byť skutočné slovo.
            </p>
            <p className="sc-example">
              Napríklad: PES → MES → MED
            </p>
            <div className="sc-buttons">
              <button type="button" className="btn primary big" onClick={() => { setSetupIntent('session'); setScreen('setup') }}>
                ▶ Hrať
              </button>
              <button
                type="button"
                className="btn big"
                onClick={dailyDoneToday ? () => setScreen('stats') : () => { setSetupIntent('daily'); setScreen('setup') }}
              >
                📅 Denná úloha{dailyDoneToday ? ' ✓ hotová' : ''}
              </button>
              <button type="button" className="btn big" onClick={() => setScreen('freeSetup')}>
                🪜 Voľné schody
              </button>
              <button type="button" className="btn big" onClick={() => setScreen('history')}>
                📜 História
              </button>
              <button type="button" className="btn big" onClick={() => setScreen('stats')}>
                📊 Štatistiky
              </button>
            </div>
            <p className="sc-foot">
              📅 Denná úloha sa ráta do rebríčka (Viac → Rebríček → Schody) aj do
              série dní po sebe 🔥.
            </p>
            <p className="sc-foot">
              Sólo hra ?BLIZKO! — funguje aj offline, všetko ostáva v tvojom telefóne.
            </p>
          </div>
        )}

        {screen === 'setup' && (
          <div className="card sc-card">
            <h1>{setupIntent === 'daily' ? '📅 Denná úloha' : 'Nová hra'}</h1>
            <p className="sc-lead">Najprv nastavenia, hra sa začne až tlačidlom nižšie.</p>
            {setupIntent === 'daily' && (
              <p className="sc-hint">Denná úloha je rovnaká pre všetkých — dĺžka a obtiažnosť sa nemenia, nastavíš si časový limit, vzhľad a zvuky.</p>
            )}
            {restored && task && (
              <div className="sc-buttons">
                <button type="button" className="btn big" onClick={() => setScreen('play')}>
                  ↩ Pokračovať v rozrobenej úlohe
                </button>
              </div>
            )}
            {setupIntent === 'session' && (
              <>
            <Picker
              label="Dĺžka slov"
              options={[
                { value: 3, label: '3 písmená' },
                { value: 4, label: '4 písmená' },
                { value: 5, label: '5 písmen' },
              ]}
              value={settings.length}
              onChange={(v) => updateSettings({ length: v as 3 | 4 | 5 })}
            />
            <Picker
              label="Obtiažnosť"
              options={[
                { value: 'lahke', label: 'Ľahká (2–3 kroky)' },
                { value: 'stredne', label: 'Stredná (4–5 krokov)' },
                { value: 'tazke', label: 'Ťažká (6+ krokov)' },
              ]}
              value={settings.difficulty}
              onChange={(v) => updateSettings({ difficulty: v as Obtiaznost })}
            />
            <Picker
              label="Počet úloh v hre"
              options={[
                { value: 1, label: '1 úloha' },
                { value: 3, label: '3 úlohy' },
                { value: 5, label: '5 úloh' },
              ]}
              value={settings.sessionTasks}
              onChange={(v) => updateSettings({ sessionTasks: v as 1 | 3 | 5 })}
            />
            <p className="sc-hint">Štandardná hra má 5 úloh (asi 15 minút).</p>
              </>
            )}
            <Picker
              label="Časový limit"
              options={[
                { value: 'off', label: 'Bez limitu' },
                { value: 'task5', label: '5 minút na úlohu' },
                { value: 'step60', label: '60 sekúnd na krok' },
              ]}
              value={settings.timeLimit}
              onChange={(v) => updateSettings({ timeLimit: v as TimeLimit })}
            />
            <Picker
              label="Vzhľad schodov"
              options={[
                { value: 'list', label: 'Zoznam' },
                { value: 'stairs', label: 'Schody' },
                { value: 'path', label: 'Cesta' },
              ]}
              value={settings.design}
              onChange={(v) => updateSettings({ design: v as DesignStyle })}
            />
            <div className="sc-row">
              <span>Zvuky</span>
              <button
                type="button"
                className="btn"
                onClick={() => updateSettings({ sound: !settings.sound })}
              >
                {settings.sound ? '🔊 Zapnuté' : '🔇 Vypnuté'}
              </button>
            </div>
            <div className="sc-buttons">
              <button
                type="button"
                className="btn primary big"
                onClick={setupIntent === 'daily' ? () => void startDaily() : startSession}
              >
                {setupIntent === 'daily' ? 'Začať dennú úlohu' : 'Začať hru'}
              </button>
              <button type="button" className="btn" onClick={() => setScreen('home')}>
                Späť
              </button>
            </div>
          </div>
        )}

        {screen === 'play' && task && (
          <div className="card sc-card">
            <div className="sc-playhead">
              <span>
                {task.mode === 'session'
                  ? `Úloha ${sessionIndex + 1} z ${sessionLadders.length}`
                  : task.mode === 'daily'
                    ? '📅 Denná úloha'
                    : '🪜 Voľné schody'}
              </span>
              {secondsLeft !== null && (
                <span className={secondsLeft <= 30 ? 'sc-timer-low' : 'sc-timer'}>
                  ⏱ {fmtTime(secondsLeft)}
                </span>
              )}
              <button type="button" className="btn ghost small" onClick={() => {
                if (!paused) {
                  pausedAtRef.current = Date.now()
                  setPaused(true)
                } else {
                  const shift = pausedAtRef.current ? Date.now() - pausedAtRef.current : 0
                  pausedAtRef.current = null
                  setTask((t) => (t ? { ...t, startedAt: t.startedAt + shift } : t))
                  setPaused(false)
                }
              }}>
                {paused ? '▶️ Pokračovať' : '⏸️ Pauza'}
              </button>
            </div>
            {paused && (
              <section className="pause-overlay card center" role="status" aria-label="Pauza">
                <h2>⏸️ Pauza</h2>
                <p>Časomiera stojí, pokračuje sa presne tam, kde sa prestalo.</p>
              </section>
            )}
            <div className="sc-endpoints">
              <div className="sc-endpoint">
                <span className="sc-endpoint-label">ŠTART</span>
                <span className="sc-endpoint-word">{task.ladder.start}</span>
              </div>
              <div className="sc-arrow">→</div>
              <div className="sc-endpoint">
                <span className="sc-endpoint-label">CIEĽ</span>
                <span className="sc-endpoint-word">{task.ladder.goal}</span>
              </div>
            </div>
            <ChainView chain={task.chain} design={settings.design} />
            <div className="sc-design-switch">
              <span>Vzhľad:</span>
              {(['list', 'stairs', 'path'] as DesignStyle[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`btn small ${settings.design === d ? 'primary' : ''}`}
                  onClick={() => updateSettings({ design: d })}
                >
                  {DESIGN_LABEL[d]}
                </button>
              ))}
            </div>
            <form
              className="sc-form"
              onSubmit={(e) => {
                e.preventDefault()
                submitStep()
              }}
            >
              <input
                ref={inputRef}
                className="sc-input"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  setError(null)
                }}
                disabled={paused}
                placeholder={paused ? 'Pauza…' : 'Napíš ďalšie slovo…'}
                maxLength={task.ladder.start.length}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
              />
              <button type="submit" className="btn primary big">
                Pridať krok
              </button>
            </form>
            {error && <p className="sc-error">{error}</p>}
            <div className="sc-row">
              <button type="button" className="btn" onClick={useHint} disabled={hintPending}>
                {hintPending ? '💡 Nápoveda…' : '💡 Nápoveda'}
              </button>
              <button type="button" className="btn" onClick={undoStep} disabled={task.chain.length <= 1}>
                ↩ Krok späť
              </button>
              <span className="sc-muted">
                Krokov: {task.chain.length - 1}
                {task.hintsUsed > 0 ? ` · Nápovedy: ${task.hintsUsed}` : ''}
              </span>
            </div>
            {task.hintShown && (
              <button
                type="button"
                className="sc-hint-box"
                onClick={() => setInput(task.hintShown ?? '')}
              >
                💡 Skús: <strong>{task.hintShown}</strong> (ťukni pre doplnenie)
              </button>
            )}
            <button
              type="button"
              className="btn sc-quit"
              onClick={() => {
                clearProgress()
                setTask(null)
                setScreen('home')
              }}
            >
              Ukončiť úlohu
            </button>
          </div>
        )}

        {screen === 'taskDone' && lastResult && (
          <div className="card sc-card">
            {lastResult.completed ? (
              <>
                <Confetti />
                <h1>🎉 Hotovo!</h1>
                <p className="sc-lead">
                  {lastResult.start} → {lastResult.goal}
                </p>
                <p>
                  Zvládol/a si to za <strong>{lastResult.stepsUsed} {skPlural(lastResult.stepsUsed, 'krok', 'kroky', 'krokov')}</strong>
                  {lastResult.hintsUsed > 0 &&
                    ` s ${lastResult.hintsUsed} ${skPlural(lastResult.hintsUsed, 'nápovedou', 'nápovedami', 'nápovedami')}`}
                  . Čas: {fmtTime(lastResult.seconds)}.
                </p>
              </>
            ) : (
              <>
                <h1>Úloha sa nepodarila</h1>
                <p className="sc-lead">
                  {lastResult.start} → {lastResult.goal}
                </p>
                {error && <p className="sc-error">{error}</p>}
              </>
            )}
            <div className="sc-solution">
              <p className="sc-muted">Tvoje riešenie:</p>
              <p className="sc-path">{lastResult.playerPath.join(' → ')}</p>
              {lastResult.shortestPath &&
                (lastResult.mode !== 'daily' || lastResult.completed) &&
                lastResult.shortestPath.join(' ') !== lastResult.playerPath.join(' ') && (
                  <>
                    <p className="sc-muted">Najkratšie riešenie:</p>
                    <p className="sc-path">{lastResult.shortestPath.join(' → ')}</p>
                  </>
                )}
            </div>
            <div className="sc-buttons">
              <button type="button" className="btn primary big" onClick={nextAfterTask}>
                {lastResult.mode === 'session' &&
                sessionIndex + 1 < sessionLadders.length
                  ? 'Ďalšia úloha'
                  : lastResult.mode === 'session'
                    ? 'Zhrnutie hry'
                    : 'Domov'}
              </button>
            </div>
          </div>
        )}

        {screen === 'sessionDone' && (
          <div className="card sc-card">
            <h1>Zhrnutie hry</h1>
            <p className="sc-lead">
              Dokončené úlohy:{' '}
              {sessionResults.filter((r) => r.completed).length} z{' '}
              {sessionResults.length}
            </p>
            {sessionResults.map((r) => (
              <p key={r.id} className="sc-summary-row">
                {r.completed ? '✓' : '✗'} {r.start} → {r.goal} ·{' '}
                {r.stepsUsed} {skPlural(r.stepsUsed, 'krok', 'kroky', 'krokov')} · {fmtTime(r.seconds)}
              </p>
            ))}
            <div className="sc-buttons">
              <button type="button" className="btn primary big" onClick={shareResults}>
                📤 Zdieľať výsledok ako obrázok
              </button>
              {shareState && <p className="sc-muted">{shareState}</p>}
              <button type="button" className="btn big" onClick={() => { setSetupIntent('session'); setScreen('setup') }}>
                Hrať znova
              </button>
              <button type="button" className="btn" onClick={() => setScreen('home')}>
                Domov
              </button>
            </div>
          </div>
        )}

        {screen === 'freeSetup' && (
          <div className="card sc-card">
            <h1>Voľné schody</h1>
            <p className="sc-lead">
              Zvoľ si vlastný cieľ — appka skontroluje, či sa k nemu dá dostať.
            </p>
            <Picker
              label="Dĺžka slov"
              options={[
                { value: 3, label: '3 písmená' },
                { value: 4, label: '4 písmená' },
                { value: 5, label: '5 písmen' },
              ]}
              value={freeLength}
              onChange={(v) => setFreeLength(v as 3 | 4 | 5)}
            />
            <label className="sc-label">
              Štartové slovo
              <input
                className="sc-input"
                value={freeStart}
                onChange={(e) => setFreeStart(e.target.value)}
                placeholder="napr. pes"
                maxLength={freeLength}
                autoCapitalize="off"
                autoComplete="off"
              />
            </label>
            <button type="button" className="btn" onClick={randomFreeStart}>
              🎲 Náhodný štart
            </button>
            <label className="sc-label">
              Cieľové slovo (tvoj vlastný cieľ)
              <input
                className="sc-input"
                value={freeGoal}
                onChange={(e) => setFreeGoal(e.target.value)}
                placeholder="napr. les"
                maxLength={freeLength}
                autoCapitalize="off"
                autoComplete="off"
              />
            </label>
            {freeError && <p className="sc-error">{freeError}</p>}
            <div className="sc-buttons">
              <button type="button" className="btn primary big" onClick={startFree}>
                Začať voľné schody
              </button>
              <button type="button" className="btn" onClick={() => setScreen('home')}>
                Späť
              </button>
            </div>
          </div>
        )}

        {screen === 'history' && (
          <div className="card sc-card">
            <h1>História</h1>
            {history.length === 0 ? (
              <p className="sc-muted">Zatiaľ si nehral žiadne schody.</p>
            ) : (
              history.map((h) => (
                <div key={h.id} className="sc-history-item">
                  <button
                    type="button"
                    className="sc-history-head"
                    onClick={() =>
                      setExpandedHistory(expandedHistory === h.id ? null : h.id)
                    }
                  >
                    <span>
                      {h.completed ? '✓' : '✗'} {h.date} ·{' '}
                      {h.mode === 'daily'
                        ? 'Denná úloha'
                        : h.mode === 'free'
                          ? 'Voľné schody'
                          : 'Hra'}{' '}
                      · {h.start} → {h.goal}
                    </span>
                    <span className="sc-muted">
                      {h.stepsUsed} kr. · {fmtTime(h.seconds)}
                    </span>
                  </button>
                  {expandedHistory === h.id && (
                    <div className="sc-solution">
                      <p className="sc-muted">Tvoje riešenie:</p>
                      <p className="sc-path">{h.playerPath.join(' → ')}</p>
                      {h.shortestPath &&
                        (h.mode !== 'daily' || h.completed || h.date !== todayKey()) &&
                        h.shortestPath.join(' ') !== h.playerPath.join(' ') && (
                          <>
                            <p className="sc-muted">Najkratšie riešenie:</p>
                            <p className="sc-path">{h.shortestPath.join(' → ')}</p>
                          </>
                        )}
                      <p className="sc-muted">
                        Nápovedy: {h.hintsUsed} · Obtiažnosť:{' '}
                        {DIFF_LABEL[h.difficulty]}
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
            <button type="button" className="btn" onClick={() => setScreen('home')}>
              Domov
            </button>
          </div>
        )}

        {screen === 'stats' && (
          <div className="card sc-card">
            <h1>Štatistiky</h1>
            <div className="sc-stat-grid">
              <div className="sc-stat">
                <span className="sc-stat-num">{stats.completed}</span>
                <span>dokončených úloh</span>
              </div>
              <div className="sc-stat">
                <span className="sc-stat-num">
                  {stats.avgSteps > 0 ? stats.avgSteps.toFixed(1) : '—'}
                </span>
                <span>priemer krokov na úlohu</span>
              </div>
              <div className="sc-stat">
                <span className="sc-stat-num">{stats.totalHints}</span>
                <span>použitých nápoved</span>
              </div>
              <div className="sc-stat">
                <span className="sc-stat-num">
                  {stats.dailyStreak > 0 ? `🔥 ${stats.dailyStreak}` : '—'}
                </span>
                <span>dní dennej úlohy po sebe</span>
              </div>
            </div>
            <h2>Posledných 14 dní</h2>
            <div className="sc-graph">
              {stats.days.map((d) => (
                <div key={d.date} className="sc-bar-col">
                  <div
                    className="sc-bar"
                    style={{
                      height: `${Math.min(100, d.count * 20 + (d.count > 0 ? 8 : 0))}px`,
                    }}
                    title={`${d.label} ${d.count}`}
                  />
                  <span className="sc-bar-label">{d.label}</span>
                  <span className="sc-bar-count">{d.count > 0 ? d.count : ''}</span>
                </div>
              ))}
            </div>
            <p className="sc-muted">
              Denná úloha dnes:{' '}
              {dailyDoneToday ? '✓ hotová' : `čaká — ${daily.ladder.start} → ${daily.ladder.goal}`}
            </p>
            <button type="button" className="btn" onClick={() => setScreen('home')}>
              Domov
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function Picker<T extends string | number>(props: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="sc-picker">
      <span className="sc-label">{props.label}</span>
      <div className="sc-picker-options">
        {props.options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            className={`btn small ${props.value === o.value ? 'primary' : ''}`}
            onClick={() => props.onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function ChainView(props: { chain: string[]; design: DesignStyle }) {
  const { chain, design } = props
  if (design === 'list') {
    return (
      <ol className="sc-chain-list">
        {chain.map((w, i) => (
          <li key={`${w}-${i}`} className={i === chain.length - 1 ? 'sc-current' : ''}>
            {w}
          </li>
        ))}
      </ol>
    )
  }
  if (design === 'path') {
    return (
      <div className="sc-chain-path">
        {chain.map((w, i) => (
          <div
            key={`${w}-${i}`}
            className={`sc-path-step ${i % 2 === 0 ? 'left' : 'right'} ${
              i === chain.length - 1 ? 'sc-current' : ''
            }`}
          >
            <span className="sc-path-num">{i + 1}</span>
            <span className="sc-path-word">{w}</span>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="sc-chain-stairs">
      {chain.map((w, i) => (
        <div
          key={`${w}-${i}`}
          className={`sc-stair ${i === chain.length - 1 ? 'sc-current' : ''}`}
          style={{ marginLeft: `${Math.min(i, 8) * 22}px` }}
        >
          <span className="sc-stair-num">{i + 1}</span>
          <span className="sc-stair-word">{w}</span>
        </div>
      ))}
    </div>
  )
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: ((i * 13) % 10) / 10,
        color: ['#facc15', '#ec4899', '#16a34a', '#60a5fa', '#f97316'][i % 5],
        size: 8 + ((i * 7) % 8),
        round: i % 3 === 0,
      })),
    [],
  )
  return (
    <div className="sc-confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            background: p.color,
            width: `${p.size}px`,
            height: `${p.size * 0.6}px`,
            borderRadius: p.round ? '50%' : '2px',
          }}
        />
      ))}
    </div>
  )
}

/** Obrázok výsledku na zdieľanie (variant C nápadu g5-zdielanie). */
function drawShareImage(results: TaskResult[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const grad = ctx.createLinearGradient(0, 0, 0, 1350)
  grad.addColorStop(0, '#1e1b4b')
  grad.addColorStop(0.55, '#312e81')
  grad.addColorStop(1, '#4c1d95')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1080, 1350)
  ctx.fillStyle = '#facc15'
  ctx.font = '900 64px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('?BLIZKO!', 540, 130)
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 72px system-ui, sans-serif'
  ctx.fillText('Slovné schody', 540, 220)
  ctx.font = '400 36px system-ui, sans-serif'
  ctx.fillStyle = '#e5e0f5'
  const done = results.filter((r) => r.completed).length
  ctx.fillText(`Dokončené úlohy: ${done} z ${results.length}`, 540, 300)
  let y = 400
  ctx.textAlign = 'left'
  for (const r of results.slice(0, 5)) {
    ctx.font = '700 44px system-ui, sans-serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText(`${r.completed ? '✓' : '✗'}  ${r.start.toUpperCase()} → ${r.goal.toUpperCase()}`, 90, y)
    ctx.font = '400 34px system-ui, sans-serif'
    ctx.fillStyle = '#c7c2e8'
    ctx.fillText(
      `${r.stepsUsed} ${skPlural(r.stepsUsed, 'krok', 'kroky', 'krokov')} · ${fmtTime(r.seconds)}${r.hintsUsed > 0 ? ` · ${r.hintsUsed} ${skPlural(r.hintsUsed, 'nápoveda', 'nápovedy', 'nápovedí')}` : ''}`,
      90,
      y + 52,
    )
    y += 130
  }
  const first = results[0]
  if (first) {
    ctx.font = '400 32px system-ui, sans-serif'
    ctx.fillStyle = '#c7c2e8'
    ctx.textAlign = 'center'
    const path = first.playerPath.join(' → ').toUpperCase()
    ctx.fillText(path.slice(0, 60), 540, y + 40)
  }
  ctx.fillStyle = '#facc15'
  ctx.font = '800 40px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('Hraj aj ty — blizko.win', 540, 1260)
  return canvas
}
