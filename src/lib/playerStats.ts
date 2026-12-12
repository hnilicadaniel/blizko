// Štatistiky hráča a nastavenie rozmazania tajných kariet — všetko len
// na zariadení (localStorage), žiadne osobné údaje na server.
// Štatistika sa zapíše pri skončení hry (finále), raz za hru —
// deduplikácia podľa id záznamu archívu (kód:kolo:skóre hráčov).

import type { ArchiveEntry } from './game'

export const STATS_KEY = 'blizko-stats-v1'
export const BLUR_KEY = 'blizko-blur-secret'
// História Slovných schodov (sólo) — čítame len počty, slovník sa
// do hlavného bundlu neťahá.
const SCHODY_HISTORY_KEY = 'blizko.schody.history.v1'

export interface ModeStats {
  games: number
  wins: number
  points: number
  catches: number
}

export interface PlayerStats {
  version: 1
  totalGames: number
  totalWins: number
  totalPoints: number
  /** Koľkokrát som nachytal niekoho (klasika). */
  totalCatches: number
  /** Koľkokrát nachytali mňa (klasika). */
  totalCaught: number
  /** Aktuálna séria výhier za sebou. */
  currentStreak: number
  bestStreak: number
  modes: Record<string, ModeStats>
  /** Id už započítaných hier (proti dvojitému zápisu po obnovení). */
  counted: string[]
  lastPlayedAt: string | null
}

export function emptyStats(): PlayerStats {
  return {
    version: 1,
    totalGames: 0,
    totalWins: 0,
    totalPoints: 0,
    totalCatches: 0,
    totalCaught: 0,
    currentStreak: 0,
    bestStreak: 0,
    modes: {},
    counted: [],
    lastPlayedAt: null,
  }
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0
}

/** Načíta štatistiky; null = na zariadení ešte žiadne nie sú. */
export function readStats(): PlayerStats | null {
  try {
    const raw = localStorage.getItem(STATS_KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<PlayerStats>
    const s = emptyStats()
    s.totalGames = num(p.totalGames)
    s.totalWins = num(p.totalWins)
    s.totalPoints = num(p.totalPoints)
    s.totalCatches = num(p.totalCatches)
    s.totalCaught = num(p.totalCaught)
    s.currentStreak = num(p.currentStreak)
    s.bestStreak = num(p.bestStreak)
    s.lastPlayedAt = typeof p.lastPlayedAt === 'string' ? p.lastPlayedAt : null
    if (p.modes && typeof p.modes === 'object') {
      for (const [mode, m] of Object.entries(p.modes as Record<string, Partial<ModeStats>>)) {
        s.modes[mode] = {
          games: num(m?.games),
          wins: num(m?.wins),
          points: num(m?.points),
          catches: num(m?.catches),
        }
      }
    }
    if (Array.isArray(p.counted)) {
      s.counted = p.counted.filter((x): x is string => typeof x === 'string').slice(-300)
    }
    return s
  } catch {
    return null
  }
}

function storeStats(s: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify({ ...s, counted: s.counted.slice(-300) }))
  } catch {
    /* štatistiky nesmú pokaziť hru */
  }
}

export interface GameResult {
  /** Id záznamu archívu — rovnaké ako v archíve hier. */
  id: string
  mode: string
  /** true = výhra, false = prehra, null = bez víťaza/remíza (séria sa nemení). */
  won: boolean | null
  points: number
  catches: number
  caught: number
  at?: string
}

function applyResult(s: PlayerStats, r: GameResult): void {
  s.totalGames += 1
  s.totalPoints += r.points
  s.totalCatches += r.catches
  s.totalCaught += r.caught
  if (r.won === true) {
    s.totalWins += 1
    s.currentStreak += 1
    s.bestStreak = Math.max(s.bestStreak, s.currentStreak)
  } else if (r.won === false) {
    s.currentStreak = 0
  }
  const m = s.modes[r.mode] ?? { games: 0, wins: 0, points: 0, catches: 0 }
  m.games += 1
  m.points += r.points
  m.catches += r.catches
  if (r.won === true) m.wins += 1
  s.modes[r.mode] = m
  s.counted.push(r.id)
  s.lastPlayedAt = r.at ?? new Date().toISOString()
}

/**
 * Zapíše výsledok skončenej hry. Vráti nové štatistiky, alebo null,
 * keď už táto hra započítaná bola (obnovenie finále a pod.).
 */
export function recordGameResult(r: GameResult): PlayerStats | null {
  const s = readStats() ?? emptyStats()
  if (s.counted.includes(r.id)) return null
  applyResult(s, r)
  storeStats(s)
  return s
}

/**
 * Jednorazové naplnenie z lokálneho archívu hier (staršie hry spred
 * štatistík): započíta záznamy, v ktorých figuruje meno z profilu.
 * Nachytenia archív neukladá, tie ostanú 0. Vráti null, keď sa nič
 * nenašlo — vtedy sa nič neuloží a skúsi sa to znova po nastavení mena.
 */
export function seedStatsFromArchive(name: string, archive: ArchiveEntry[]): PlayerStats | null {
  const clean = name.trim()
  if (!clean) return null
  const s = emptyStats()
  // Archív je najnovšie prvé; séria sa počíta od najstaršej hry.
  for (const entry of [...archive].reverse()) {
    const me = entry.players.find((p) => p.name === clean)
    if (!me) continue
    applyResult(s, {
      id: entry.id,
      mode: entry.mode ?? 'classic',
      won: entry.winners.length > 0 ? entry.winners.includes(clean) : null,
      points: me.score,
      catches: 0,
      caught: 0,
      at: entry.at,
    })
  }
  if (s.totalGames === 0) return null
  storeStats(s)
  return s
}

export function resetStats(): PlayerStats {
  const s = emptyStats()
  storeStats(s)
  return s
}

/** Počty zo sólo Slovných schodov (ich vlastná lokálna história). */
export function readSchodyCounts(): { total: number; completed: number } {
  try {
    const raw = localStorage.getItem(SCHODY_HISTORY_KEY)
    if (!raw) return { total: 0, completed: 0 }
    const list = JSON.parse(raw) as { completed?: boolean }[]
    if (!Array.isArray(list)) return { total: 0, completed: 0 }
    return { total: list.length, completed: list.filter((h) => h?.completed).length }
  } catch {
    return { total: 0, completed: 0 }
  }
}

// ---------------------------------------------------------------------------
// Rozmazanie tajných kariet (nastavenie v profile)
// ---------------------------------------------------------------------------

export type BlurLevel = 'strong' | 'soft' | 'off'

export const BLUR_PX: Record<BlurLevel, string> = {
  strong: '18px',
  soft: '8px',
  off: '0px',
}

export function readBlurLevel(): BlurLevel {
  try {
    const v = localStorage.getItem(BLUR_KEY)
    return v === 'soft' || v === 'off' ? v : 'strong'
  } catch {
    return 'strong'
  }
}

export function saveBlurLevel(level: BlurLevel): void {
  try {
    localStorage.setItem(BLUR_KEY, level)
  } catch {
    /* ignore */
  }
  applyBlurLevel(level)
}

/** Nastaví CSS premennú, ktorú používajú .blurred a .hk-blurred. */
export function applyBlurLevel(level: BlurLevel): void {
  try {
    document.documentElement.style.setProperty('--secret-blur', BLUR_PX[level])
  } catch {
    /* ignore */
  }
}
