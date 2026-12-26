// Horúci symbol (18. 12. 2026) — zdieľaná deterministická logika klienta
// aj servera. Symboly sa generujú zo seedu kola, takže všetky telefóny
// vidia v rovnakom čase rovnaký symbol na rovnakom telefóne bez toho,
// aby server musel každú sekundu zapisovať stav. Server pri ťuknutí
// prepočíta ten istý symbol a overí body.
// POZOR: identická kópia je v supabase/functions/_shared/symbol-logic.ts.

export const SYMBOL_COLORS = ['červená', 'modrá', 'žltá', 'zelená', 'ružová'] as const
export const SYMBOL_COLORS_ACC = ['červené', 'modré', 'žlté', 'zelené', 'ružové'] as const
export const SYMBOL_SHAPES = ['srdce', 'hviezda', 'blesk', 'kruh', 'trojuholník'] as const
export const SYMBOL_SHAPES_PL = ['srdcia', 'hviezdy', 'blesky', 'kruhy', 'trojuholníky'] as const

export type SymbolKind = 'normal' | 'bomb' | 'golden' | 'joker' | 'freeze'
export type SymbolMode = 'color' | 'shape' | 'both'
export type SymbolPreset = 'rychla' | 'klasika' | 'chaos'
export type SymbolPhase =
  | 'lobby'
  | 'countdown'
  | 'practice'
  | 'playing'
  | 'roundEnd'
  | 'finished'

export interface SymbolToggles {
  golden: boolean
  joker: boolean
  freeze: boolean
  bomb: boolean
}

export interface SymbolTarget {
  fromSec: number
  mode: SymbolMode
}

/** Cieľový symbol jedného hráča v segmente kola. */
export interface SymbolAssignment {
  color: number
  shape: number
}

export interface SymbolTickInfo {
  tick: number
  phoneIdx: number
  /** Hráč, ktorému symbol patrí (jeho cieľ), index do playerIds. */
  ownerIdx: number
  kind: SymbolKind
  color: number
  shape: number
}

export interface SymbolStats {
  correct: number
  wrong: number
  bombs: number
  golden: number
  freezes: number
}

export interface SymbolState {
  phase: SymbolPhase
  preset: SymbolPreset
  totalRounds: number
  toggles: SymbolToggles
  round: number
  seed: number
  tickMs: number
  /** Začiatok aktuálnej fázy (countdown/practice/playing) v ms epoch. */
  startedAt: number
  endsAt: number
  targets: SymbolTarget[]
  /** Poradie telefónov na stole (id hráčov zo štartu kola). */
  playerIds: string[]
  claims: Record<string, string>
  frozenUntil: Record<string, number>
  roundPoints: Record<string, number>
  stats: Record<string, SymbolStats>
  lastEvent: {
    seq: number
    kind: SymbolKind | 'wrong' | 'correct'
    playerId: string
    points: number
    tick: number
    frozenId?: string | null
  } | null
  winnerIds: string[]
  pausedAt?: number | null
}

export interface SymbolView {
  phase: SymbolPhase
  preset: SymbolPreset
  totalRounds: number
  toggles: SymbolToggles
  round: number
  seed: number
  tickMs: number
  startedAt: number
  endsAt: number
  targets: SymbolTarget[]
  playerIds: string[]
  claims: Record<string, string>
  frozenUntil: Record<string, number>
  roundPoints: { name: string; points: number }[]
  stats: { name: string; correct: number; wrong: number; bombs: number; golden: number; freezes: number }[]
  lastEvent: {
    seq: number
    kind: SymbolKind | 'wrong' | 'correct'
    name: string
    points: number
    tick: number
    frozenName: string | null
  } | null
  winnerNames: string[]
}

export function isSymbolPreset(v: unknown): v is SymbolPreset {
  return v === 'rychla' || v === 'klasika' || v === 'chaos'
}

/** Preset = počet kôl + špeciálne symboly. Jediné miesto pravdy —
 *  používa ho vytvorenie hry aj zmena presetu v lobby, aby sa preset
 *  vybraný pred vytvorením hry preniesol do lobby presne tak, ako
 *  keby ho hostiteľ klikol až v lobby. */
export function applySymbolPreset(state: SymbolState, preset: SymbolPreset): SymbolState {
  state.preset = preset
  if (preset === 'rychla') {
    state.totalRounds = 3
    state.toggles = { golden: false, joker: false, freeze: false, bomb: true }
  } else if (preset === 'klasika') {
    state.totalRounds = 5
    state.toggles = { golden: true, joker: true, freeze: false, bomb: true }
  } else {
    state.totalRounds = 5
    state.toggles = { golden: true, joker: true, freeze: true, bomb: true }
  }
  return state
}

export function emptySymbolState(): SymbolState {
  return {
    phase: 'lobby',
    preset: 'klasika',
    totalRounds: 5,
    // Musí sedieť s presetom 'klasika' vyššie (mráz je len v chaose) —
    // inak lobby ukazovala Klasiku, ale hralo sa so zapnutým mrazom.
    toggles: { golden: true, joker: true, freeze: false, bomb: true },
    round: 0,
    seed: 0,
    tickMs: 1000,
    startedAt: 0,
    endsAt: 0,
    targets: [],
    playerIds: [],
    claims: {},
    frozenUntil: {},
    roundPoints: {},
    stats: {},
    lastEvent: null,
    winnerIds: [],
  }
}

export function symbolModeForRound(round: number, totalRounds: number): SymbolMode {
  if (round <= 1) return 'color'
  if (round >= totalRounds) return 'both'
  return 'shape'
}

function hash32(seed: number, round: number, tick: number, salt: number): number {
  let x = (seed ^ Math.imul(round + 1, 0x9e3779b1) ^ Math.imul(tick + 1, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35)) >>> 0
  x ^= x >>> 16
  x = Math.imul(x, 0x7feb352d) >>> 0
  x ^= x >>> 15
  x = Math.imul(x, 0x846ca68b) >>> 0
  x ^= x >>> 16
  return x >>> 0
}

function rand01(seed: number, round: number, tick: number, salt: number): number {
  return hash32(seed, round, tick, salt) / 4294967296
}

export function symbolTargetAt(targets: SymbolTarget[], elapsedSec: number): SymbolTarget {
  let cur = targets[0] ?? { fromSec: 0, mode: 'color' as SymbolMode }
  for (const t of targets) if (elapsedSec >= t.fromSec) cur = t
  return cur
}

export function symbolSegmentIndex(targets: SymbolTarget[], elapsedSec: number): number {
  let idx = 0
  targets.forEach((t, i) => {
    if (elapsedSec >= t.fromSec) idx = i
  })
  return idx
}

/** Cieľové symboly hráčov v segmente — deterministicky zo seedu.
 *  Každý hráč zbiera svoj vlastný symbol (farbu / tvar / kombináciu). */
export function symbolAssignments(
  seed: number,
  round: number,
  segment: number,
  playerCount: number,
  mode: SymbolMode,
): SymbolAssignment[] {
  const n = Math.max(1, playerCount)
  const order = (salt: number) =>
    Array.from({ length: 5 }, (_, i) => i).sort(
      (a, b) => hash32(seed, round, segment * 31 + a, salt) - hash32(seed, round, segment * 31 + b, salt),
    )
  const colors = order(11)
  const shapes = order(12)
  return Array.from({ length: n }, (_, i) => {
    if (mode === 'color') return { color: colors[i % 5], shape: shapes[i % 5] }
    if (mode === 'shape') return { color: colors[i % 5], shape: shapes[i % 5] }
    // Kombinácia farba+tvar je pre každého jedinečná (5×5).
    return { color: colors[i % 5], shape: shapes[Math.floor(i / 5) % 5] }
  })
}

export function symbolMatchesAssignment(
  tick: Pick<SymbolTickInfo, 'color' | 'shape'>,
  assignment: SymbolAssignment,
  mode: SymbolMode,
): boolean {
  if (mode === 'color') return tick.color === assignment.color
  if (mode === 'shape') return tick.shape === assignment.shape
  return tick.color === assignment.color && tick.shape === assignment.shape
}

/** Symbol pre daný tick kola. Rovnaký výsledok na klientovi aj serveri. */
export function symbolTickAt(
  seed: number,
  round: number,
  tick: number,
  playerCount: number,
  targets: SymbolTarget[],
  toggles: SymbolToggles,
  tickMs: number,
): SymbolTickInfo {
  const n = Math.max(1, playerCount)
  let phoneIdx = Math.floor(rand01(seed, round, tick, 1) * n) % n
  if (tick > 0 && n > 1) {
    const prev = Math.floor(rand01(seed, round, tick - 1, 1) * n) % n
    if (phoneIdx === prev) phoneIdx = (phoneIdx + 1) % n
  }
  const ownerIdx = Math.floor(rand01(seed, round, tick, 6) * n) % n
  const elapsedSec = (tick * tickMs) / 1000
  const target = symbolTargetAt(targets, elapsedSec)
  const segment = symbolSegmentIndex(targets, elapsedSec)
  const assignments = symbolAssignments(seed, round, segment, n, target.mode)
  const mine = assignments[ownerIdx]
  const roll = rand01(seed, round, tick, 2)
  let kind: SymbolKind = 'normal'
  let acc = 0
  const specials: [SymbolKind, boolean, number][] = [
    ['bomb', toggles.bomb, 0.09],
    ['golden', toggles.golden, 0.045],
    ['joker', toggles.joker, 0.045],
    ['freeze', toggles.freeze, 0.045],
  ]
  for (const [k, on, p] of specials) {
    if (!on) continue
    acc += p
    if (roll < acc) {
      kind = k
      break
    }
  }
  let color = Math.floor(rand01(seed, round, tick, 3) * 5) % 5
  let shape = Math.floor(rand01(seed, round, tick, 4) * 5) % 5
  if (kind === 'normal') {
    const roll2 = rand01(seed, round, tick, 5)
    if (roll2 < 0.55) {
      // Symbol majiteľa — ten ho má ťuknúť kdekoľvek na stole.
      color = mine.color
      shape = mine.shape
    } else if (roll2 < 0.8 && n > 1) {
      // Symbol iného hráča — ťuknutie mu daruje bod.
      const other = assignments[(ownerIdx + 1 + Math.floor(rand01(seed, round, tick, 7) * (n - 1))) % n]
      color = other.color
      shape = other.shape
    } else {
      // Sivý symbol nepatrí nikomu — ťuknutie je zlé ťuknutie (−1).
      color = 5
    }
  }
  return { tick, phoneIdx, ownerIdx, kind, color, shape }
}
