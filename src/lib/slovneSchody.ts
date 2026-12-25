// Slovné schody — logika sólo hry (čisto klientská, bez servera).
// Overenie slov: slovník sk_SK (variant B nápadu g5-kontrola).
// Rebríky: vopred vygenerované, štart aj cieľ z 1500-slovnej knižnice ?BLIZKO!.

import { DICT_WORDS, LADDERS, type Ladder, type Obtiaznost } from '../data/slovneSchody'

export type { Ladder, Obtiaznost }

const DICT_SET: Set<string> = new Set(DICT_WORDS.split(' '))
// Mapa: slovo bez diakritiky -> kanonické tvary zo slovníka (na zhovievavé zadávanie
// z mobilnej klávesnice bez diakritiky, napr. „macka" -> „mačka").
const STRIPPED_MAP: Map<string, string[]> = new Map()
for (const w of DICT_SET) {
  const key = stripDiacritics(w)
  const arr = STRIPPED_MAP.get(key)
  if (arr) arr.push(w)
  else STRIPPED_MAP.set(key, [w])
}

export function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export function normalizeInput(s: string): string {
  return s.trim().toLowerCase()
}

/** Nájde kanonický tvar slova v slovníku, alebo null. Presná zhoda má prednosť,
 *  inak sa skúsi zhoda bez diakritiky. */
export function canonicalWord(input: string): string | null {
  const w = normalizeInput(input)
  if (!w) return null
  if (DICT_SET.has(w)) return w
  const cands = STRIPPED_MAP.get(stripDiacritics(w))
  if (!cands || cands.length === 0) return null
  // Ak je viac kandidátov (napr. „sala" -> sala/sála?), vezmi prvý abecedne.
  return [...cands].sort()[0]
}

export function diffCount(a: string, b: string): number {
  if (a.length !== b.length) return -1
  let n = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++
  return n
}

// --- Graf susedov (slová líšiace sa v jednom písmene), per dĺžka, lenivý cache ---
const graphCache = new Map<number, Map<string, string[]>>()

export function neighborsOf(word: string): string[] {
  const len = word.length
  let g = graphCache.get(len)
  if (!g) {
    g = new Map<string, string[]>()
    const byPattern = new Map<string, string[]>()
    for (const w of DICT_SET) {
      if (w.length !== len) continue
      for (let i = 0; i < len; i++) {
        const key = `${i}:${w.slice(0, i)}_${w.slice(i + 1)}`
        const arr = byPattern.get(key)
        if (arr) arr.push(w)
        else byPattern.set(key, [w])
      }
    }
    for (const w of DICT_SET) {
      if (w.length !== len) continue
      const set = new Set<string>()
      for (let i = 0; i < len; i++) {
        const key = `${i}:${w.slice(0, i)}_${w.slice(i + 1)}`
        for (const c of byPattern.get(key) ?? []) if (c !== w) set.add(c)
      }
      g.set(w, [...set].sort())
    }
    graphCache.set(len, g)
  }
  return g.get(word) ?? []
}

/** Najkratšia cesta (BFS) zo slova `from` do `to`, alebo null. */
export function shortestPath(from: string, to: string): string[] | null {
  if (from === to) return [from]
  const prev = new Map<string, string | null>([[from, null]])
  const queue: string[] = [from]
  for (let qi = 0; qi < queue.length; qi++) {
    const cur = queue[qi]
    for (const nb of neighborsOf(cur)) {
      if (prev.has(nb)) continue
      prev.set(nb, cur)
      if (nb === to) {
        const path = [to]
        let p: string | null = prev.get(to) ?? null
        while (p !== null) {
          path.push(p)
          p = prev.get(p) ?? null
        }
        return path.reverse()
      }
      queue.push(nb)
    }
  }
  return null
}

/** Ďalší krok nápovedy: prvé slovo na najkratšej ceste od `from` k `to`. */
export function hintNext(from: string, to: string): string | null {
  const path = shortestPath(from, to)
  return path && path.length > 1 ? path[1] : null
}

export function isReachable(from: string, to: string): boolean {
  return shortestPath(from, to) !== null
}

// --- Výber rebríkov ---
export function ladderKey(l: Ladder): string {
  return `${l.start}>${l.goal}`
}

export function pickLadder(
  length: 3 | 4 | 5,
  difficulty: Obtiaznost,
  exclude: Set<string>,
): Ladder {
  const pool = LADDERS[String(length)][difficulty]
  const fresh = pool.filter((l) => !exclude.has(ladderKey(l)))
  const arr = fresh.length > 0 ? fresh : pool
  return arr[Math.floor(Math.random() * arr.length)]
}

export function todayKey(d = new Date()): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** Denná úloha: rovnaká pre všetkých (dĺžka rotuje 3/4/5 podľa dňa, stredná obtiažnosť). */
export function dailyLadder(d = new Date()): { ladder: Ladder; length: 3 | 4 | 5 } {
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
  const length = [3, 4, 5][((day % 3) + 3) % 3] as 3 | 4 | 5
  const pool = LADDERS[String(length)].stredne
  const cycle = Math.floor(day / 3)
  const idx = (((cycle * 17 + length) % pool.length) + pool.length) % pool.length
  return { ladder: pool[idx], length }
}

// --- Ukladanie (localStorage) ---
export type DesignStyle = 'list' | 'stairs' | 'path'
export type TimeLimit = 'off' | 'task5' | 'step60'

export interface Settings {
  length: 3 | 4 | 5
  difficulty: Obtiaznost
  sessionTasks: 1 | 3 | 5
  timeLimit: TimeLimit
  design: DesignStyle
  sound: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  length: 4,
  difficulty: 'stredne',
  sessionTasks: 5,
  timeLimit: 'off',
  design: 'stairs',
  sound: true,
}

export interface TaskResult {
  id: string
  date: string // YYYY-MM-DD
  mode: 'session' | 'daily' | 'free'
  start: string
  goal: string
  length: number
  difficulty: Obtiaznost
  stepsUsed: number
  hintsUsed: number
  seconds: number
  completed: boolean
  playerPath: string[]
  shortestPath: string[] | null
}

const SETTINGS_KEY = 'blizko.schody.settings.v1'
const HISTORY_KEY = 'blizko.schody.history.v1'
const USED_KEY = 'blizko.schody.used.v1'
const DAILY_KEY = 'blizko.schody.daily.v1'

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

export function loadSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...readJSON<Partial<Settings>>(SETTINGS_KEY, {}) }
}

export function saveSettings(s: Settings): void {
  writeJSON(SETTINGS_KEY, s)
}

export function loadHistory(): TaskResult[] {
  return readJSON<TaskResult[]>(HISTORY_KEY, [])
}

export function addHistoryEntry(entry: TaskResult): TaskResult[] {
  const h = [entry, ...loadHistory()].slice(0, 100)
  writeJSON(HISTORY_KEY, h)
  return h
}

export function loadUsedLadders(): string[] {
  return readJSON<string[]>(USED_KEY, [])
}

export function markLadderUsed(l: Ladder): void {
  const used = loadUsedLadders()
  used.push(ladderKey(l))
  writeJSON(USED_KEY, used.slice(-200))
}

export function loadDailyDone(): Record<string, boolean> {
  return readJSON<Record<string, boolean>>(DAILY_KEY, {})
}

export function markDailyDone(dateKey: string): void {
  writeJSON(DAILY_KEY, { ...loadDailyDone(), [dateKey]: true })
}

/** Štatistiky: súhrn + graf posledných 14 dní (dokončené úlohy za deň). */
export interface DayStat {
  date: string
  label: string
  count: number
}

export function computeStats(history: TaskResult[]): {
  total: number
  completed: number
  avgSteps: number
  totalHints: number
  dailyStreak: number
  days: DayStat[]
} {
  const total = history.length
  const done = history.filter((h) => h.completed)
  const completed = done.length
  const avgSteps =
    completed > 0 ? done.reduce((s, h) => s + h.stepsUsed, 0) / completed : 0
  const totalHints = history.reduce((s, h) => s + h.hintsUsed, 0)
  // Graf: posledných 14 dní.
  const days: DayStat[] = []
  const byDay = new Map<string, number>()
  for (const h of done) byDay.set(h.date, (byDay.get(h.date) ?? 0) + 1)
  const today = new Date()
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = todayKey(d)
    days.push({
      date: key,
      label: `${d.getDate()}.${d.getMonth() + 1}.`,
      count: byDay.get(key) ?? 0,
    })
  }
  // Séria dní s dennou úlohou (dozadu od dnes / včera).
  const dailyDone = loadDailyDone()
  let streak = 0
  const cursor = new Date(today)
  if (!dailyDone[todayKey(cursor)]) cursor.setDate(cursor.getDate() - 1)
  while (dailyDone[todayKey(cursor)]) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return { total, completed, avgSteps, totalHints, dailyStreak: streak, days }
}
