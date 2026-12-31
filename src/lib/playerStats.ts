// Štatistiky hráča a nastavenie rozmazania tajných kariet — všetko len
// na zariadení (localStorage), žiadne osobné údaje na server.
// Štatistika sa zapíše pri skončení hry (finále), raz za hru —
// deduplikácia podľa id záznamu archívu (kód:kolo:skóre hráčov).

import type { ArchiveEntry } from './game'

export const STATS_KEY = 'blizko-stats-v1'
export const BLUR_KEY = 'blizko-blur-secret'
export const INTRO_KEY = 'blizko-intro-enabled'
// História Slovných schodov (sólo) — čítame len počty, slovník sa
// do hlavného bundlu neťahá.
const SCHODY_HISTORY_KEY = 'blizko.schody.history.v1'

export interface ModeStats {
  games: number
  wins: number
  points: number
  catches: number
  /** Uhádnuté slová (Šarády). */
  guessed?: number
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
          guessed: num(m?.guessed),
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
  /** Uhádnuté slová v tejto hre (Šarády). */
  guessed?: number
  at?: string
  /** Testovacia partia sa do profilových štatistík nikdy nezapíše. */
  test?: boolean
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
  m.guessed = (m.guessed ?? 0) + (r.guessed ?? 0)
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
  if (r.test) return null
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
    if (entry.test || entry.players.some((p) => /^zz/i.test(p.name.trim()))) continue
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

// ---------------------------------------------------------------------------
// Intrá hier (nastavenie v profile, Daniel 28. 12. 2026) — predvolene zapnuté,
// vypnuté sa ukladá len na tomto zariadení.
// ---------------------------------------------------------------------------

export function readIntroEnabled(): boolean {
  try {
    return localStorage.getItem(INTRO_KEY) !== 'off'
  } catch {
    return true
  }
}

export function saveIntroEnabled(on: boolean): void {
  try {
    localStorage.setItem(INTRO_KEY, on ? 'on' : 'off')
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------------------
// Odznaky v profile (dávka 3, 18. 12. 2026) — odvodzujú sa zo štatistík
// uložených na zariadení, nič navyše sa neukladá ani neposiela na server.
// ---------------------------------------------------------------------------

export interface PlayerBadge {
  id: string
  icon: string
  label: string
  /** Čo treba na získanie, napr. „Odohraj 10 hier“. */
  hint: string
  earned: boolean
  /** Postup k odznaku (aktuálne / cieľ), orezaný na cieľ. */
  progress: number
  target: number
}

export interface BadgeExtras {
  schodyCompleted: number
  subojEvenings: number
  subojWins: number
}

export function computeBadges(stats: PlayerStats, extras: BadgeExtras): PlayerBadge[] {
  const modesPlayed = Object.values(stats.modes).filter((m) => m.games > 0).length
  const defs: {
    id: string
    icon: string
    label: string
    hint: string
    value: number
    target: number
  }[] = [
    { id: 'prva-hra', icon: '🎲', label: 'Prvá hra', hint: 'Odohraj prvú hru', value: stats.totalGames, target: 1 },
    { id: 'hry-10', icon: '🎯', label: 'Rozbehnutý', hint: 'Odohraj 10 hier', value: stats.totalGames, target: 10 },
    { id: 'hry-25', icon: '🃏', label: 'Stálica stola', hint: 'Odohraj 25 hier', value: stats.totalGames, target: 25 },
    { id: 'hry-50', icon: '👑', label: 'Legenda partie', hint: 'Odohraj 50 hier', value: stats.totalGames, target: 50 },
    { id: 'hry-100', icon: '💎', label: 'Stovka', hint: 'Odohraj 100 hier', value: stats.totalGames, target: 100 },
    { id: 'prva-vyhra', icon: '🏆', label: 'Prvá výhra', hint: 'Vyhraj prvú hru', value: stats.totalWins, target: 1 },
    { id: 'vyhry-5', icon: '🥇', label: 'Víťazný typ', hint: 'Vyhraj 5 hier', value: stats.totalWins, target: 5 },
    { id: 'vyhry-10', icon: '🌟', label: 'Šampión', hint: 'Vyhraj 10 hier', value: stats.totalWins, target: 10 },
    { id: 'vyhry-25', icon: '🚀', label: 'Nezastaviteľný', hint: 'Vyhraj 25 hier', value: stats.totalWins, target: 25 },
    { id: 'seria-3', icon: '🔥', label: 'Na vlne', hint: 'Vyhraj 3 hry za sebou', value: stats.bestStreak, target: 3 },
    { id: 'seria-5', icon: '🌋', label: 'Ohnivá séria', hint: 'Vyhraj 5 hier za sebou', value: stats.bestStreak, target: 5 },
    { id: 'body-50', icon: '⭐', label: 'Zberač bodov', hint: 'Nazbieraj 50 bodov', value: stats.totalPoints, target: 50 },
    { id: 'body-200', icon: '💰', label: 'Bodový magnát', hint: 'Nazbieraj 200 bodov', value: stats.totalPoints, target: 200 },
    { id: 'body-500', icon: '🏦', label: 'Bodová banka', hint: 'Nazbieraj 500 bodov', value: stats.totalPoints, target: 500 },
    { id: 'lovec-10', icon: '🕵️', label: 'Lovec', hint: 'Nachytaj 10 hráčov v ?BLIZKO!', value: stats.totalCatches, target: 10 },
    { id: 'lovec-30', icon: '🦊', label: 'Majster lovu', hint: 'Nachytaj 30 hráčov v ?BLIZKO!', value: stats.totalCatches, target: 30 },
    { id: 'vsestranny-3', icon: '🌈', label: 'Všestranný', hint: 'Odohraj 3 rôzne hry', value: modesPlayed, target: 3 },
    { id: 'vsestranny-6', icon: '🎪', label: 'Cirkusant', hint: 'Odohraj 6 rôznych hier', value: modesPlayed, target: 6 },
    { id: 'schody-10', icon: '🪜', label: 'Schody hore', hint: 'Dokonči 10 Slovných schodov', value: extras.schodyCompleted, target: 10 },
    { id: 'suboj-1', icon: '🧠', label: 'Mozog v akcii', hint: 'Odohraj večer Súboja mozgov', value: extras.subojEvenings, target: 1 },
    { id: 'suboj-vyhra', icon: '🎓', label: 'Víťaz súboja', hint: 'Vyhraj večer Súboja mozgov', value: extras.subojWins, target: 1 },
  ]
  return defs.map((d) => ({
    id: d.id,
    icon: d.icon,
    label: d.label,
    hint: d.hint,
    earned: d.value >= d.target,
    progress: Math.min(d.value, d.target),
    target: d.target,
  }))
}
