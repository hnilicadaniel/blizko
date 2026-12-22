// 🎱 Bingo (22. 12. 2026) — čistá logika podľa zaklikanej brožúry
// brozura-bingo (65 rozhodnutí: 57 áno, 6 nie, 2 neskôr).
// Karta 5×5, čísla 1–75 v stĺpcoch B/I/N/G/O, stred zadarmo (hviezda).
// Výhry: rad, stĺpec, obe diagonály, štyri rohy, X, rámik, celá karta;
// v špeciálnom kole hostiteľ vyberie jeden vzor.

export type BingoPattern =
  | 'any'
  | 'row'
  | 'column'
  | 'diagonal'
  | 'corners'
  | 'x'
  | 'frame'
  | 'full'

export const BINGO_PATTERN_LABELS: Record<BingoPattern, string> = {
  any: 'Akýkoľvek vzor',
  row: 'Rad',
  column: 'Stĺpec',
  diagonal: 'Diagonála',
  corners: 'Štyri rohy',
  x: 'Tvar X',
  frame: 'Rámik',
  full: 'Celá karta',
}

/** Body za vzor (brožúra: rad/stĺpec 10, diagonála 15, celá karta 50). */
export const BINGO_PATTERN_POINTS: Record<Exclude<BingoPattern, 'any'>, number> = {
  row: 10,
  column: 10,
  diagonal: 15,
  corners: 15,
  x: 30,
  frame: 40,
  full: 50,
}

export function bingoLetter(n: number): string {
  if (n <= 15) return 'B'
  if (n <= 30) return 'I'
  if (n <= 45) return 'N'
  if (n <= 60) return 'G'
  return 'O'
}

function shuffledNums(from: number, to: number): number[] {
  const a: number[] = []
  for (let n = from; n <= to; n++) a.push(n)
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Karta ako 25 políčok po riadkoch; stred (index 12) je 0 = hviezda. */
export function makeBingoCard(): number[] {
  const cols = [
    shuffledNums(1, 15).slice(0, 5),
    shuffledNums(16, 30).slice(0, 5),
    shuffledNums(31, 45).slice(0, 5),
    shuffledNums(46, 60).slice(0, 5),
    shuffledNums(61, 75).slice(0, 5),
  ]
  const card: number[] = []
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) card.push(r === 2 && c === 2 ? 0 : cols[c][r])
  }
  return card
}

export interface BingoWin {
  pattern: Exclude<BingoPattern, 'any'>
  /** Indexy políčok 0–24, ktoré vzor tvoria. */
  cells: number[]
  points: number
}

const ROWS: number[][] = [0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c))
const COLS: number[][] = [0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c))
const DIAGS: number[][] = [
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
]
const CORNERS = [0, 4, 20, 24]
const X_CELLS = [0, 4, 6, 8, 12, 16, 18, 20, 24]
const FRAME = ROWS[0].concat(ROWS[4], [5, 9, 10, 14, 15, 19])
const FULL = Array.from({ length: 25 }, (_, i) => i)

function patternSets(pattern: Exclude<BingoPattern, 'any'>): number[][] {
  switch (pattern) {
    case 'row':
      return ROWS
    case 'column':
      return COLS
    case 'diagonal':
      return DIAGS
    case 'corners':
      return [CORNERS]
    case 'x':
      return [X_CELLS]
    case 'frame':
      return [FRAME]
    case 'full':
      return [FULL]
  }
}

/**
 * Najlepšia (najviac bodovaná) hotová výhra na karte podľa označených
 * čísel. Stredná hviezda platí vždy. Pri vzore 'any' platia všetky vzory.
 */
export function bingoWin(
  card: number[],
  marked: ReadonlySet<number>,
  pattern: BingoPattern,
): BingoWin | null {
  const done = (idx: number) => idx === 12 || marked.has(card[idx])
  const patterns: Exclude<BingoPattern, 'any'>[] =
    pattern === 'any'
      ? ['full', 'frame', 'x', 'diagonal', 'corners', 'row', 'column']
      : [pattern]
  let best: BingoWin | null = null
  for (const p of patterns) {
    for (const cells of patternSets(p)) {
      if (cells.every(done)) {
        const points = BINGO_PATTERN_POINTS[p]
        if (!best || points > best.points) best = { pattern: p, cells: [...cells], points }
      }
    }
  }
  return best
}

/** Rýchlostný bonus: čím menej vylosovaných čísel, tým viac bodov. */
export function bingoSpeedBonus(drawnCount: number): number {
  if (drawnCount <= 12) return 10
  if (drawnCount <= 20) return 7
  if (drawnCount <= 30) return 5
  if (drawnCount <= 40) return 3
  if (drawnCount <= 50) return 1
  return 0
}

/** Podiel bodov podľa miesta v kole: 1. miesto plné, 2. a 3. menej. */
export function bingoPlacePoints(base: number, place: number): number {
  if (place <= 1) return base
  if (place === 2) return Math.round(base * 0.6)
  return Math.round(base * 0.3)
}
