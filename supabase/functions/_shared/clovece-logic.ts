// Človeče nehnevaj sa — čistá logika (31. 12. 2026, brožúra 35/35:
// 23 ÁNO, 11 NIE, 1 NESKÔR). Bez databázy, testovateľná v node.
//
// Doska: 2–4 hráči vždy klasická štvorhráčska (40 políčok, aj keď
// hrajú len traja), 5–6 hráčov väčšia šesťhráčska (60 políčok).
// Každý má 4 figúrky, cieľový
// domček 4 políčka. Postup figúrky: -1 domček (základňa), 0..track-1
// okruh od vlastného štartu, track..track+3 cieľový domček.
// Prehodenie konca cieľa = odraz naspäť (presný hod je NESKÔR).
//
// Blokovanie (interpretácia brožúry): vlastné figúrky sa nesmú
// prekrývať — na vlastnú figúrku sa nedá stúpiť a na okruhu sa cez
// ňu nedá ani prejsť (blokáda). V cieľovom domčeku sa cez vlastnú
// figúrku prejsť smie (inak by sa domček nedal zaplniť), stúpiť na
// ňu nie. Na domček súpera sa nestáva (Daniel, 31. 12. 2026): ťah
// končiaci na súperovom štartovacom políčku nie je dovolený.
// Prejsť cez neho sa smie, vlastný štart je v poriadku.

export type CloveceSpeed = 'slow' | 'normal' | 'fast'

export interface CloveceLastMove {
  playerId: string
  pawn: number
  from: number
  to: number
  dice: number
  capturedId: string | null
  at: number
}

export interface CloveceState {
  phase: 'lobby' | 'playing' | 'finished'
  /** Počet botov pre sólo hru (1 človek + boti); v partii sa ignoruje. */
  botCount: number
  speed: CloveceSpeed
  /** Diváci v lobby (len pozerajú dosku, napr. TV). */
  spectatorIds: string[]
  /** Poradie hráčov vrátane botov (id 'bot:1'…). */
  order: string[]
  botIds: string[]
  track: number
  pawns: Record<string, number[]>
  currentIdx: number
  dice: number | null
  /** Zostávajúce pokusy na šestku, kým sú všetky figúrky doma. */
  attemptsLeft: number
  /** Umiestnenia v poradí dokončenia (1., 2., 3. miesto…). */
  placements: string[]
  lastMove: CloveceLastMove | null
  lastRoll: { playerId: string; dice: number; at: number } | null
  reactions: { playerId: string; emoji: string; at: number }[]
  winnerIds: string[]
}

export const CLOVECE_REACTION_EMOJIS = ['😂', '😱', '🔥', '👏', '😡', '🍀', '🎲', '🏆']
export const CLOVECE_COLORS = ['#dc2626', '#2563eb', '#16a34a', '#eab308', '#9333ea', '#f97316']
export const CLOVECE_COLOR_NAMES = ['červená', 'modrá', 'zelená', 'žltá', 'fialová', 'oranžová']

export function emptyCloveceState(): CloveceState {
  return {
    phase: 'lobby',
    botCount: 3,
    speed: 'normal',
    spectatorIds: [],
    order: [],
    botIds: [],
    track: 40,
    pawns: {},
    currentIdx: 0,
    dice: null,
    attemptsLeft: 0,
    placements: [],
    lastMove: null,
    lastRoll: null,
    reactions: [],
    winnerIds: [],
  }
}

export function cloveceCurrentId(s: CloveceState): string | null {
  return s.order[s.currentIdx] ?? null
}

export function cloveceStart(s: CloveceState, humanIds: string[]): void {
  const players = humanIds.filter((id) => !s.spectatorIds.includes(id))
  if (players.length < 1) throw new Error('Na Človeče treba aspoň jedného hráča.')
  // Boti len sólo (brožúra: sólo proti botom s výberom počtu; NIE je
  // dopĺňanie voľných miest v partii).
  const bots = players.length === 1 ? Math.max(1, Math.min(5, s.botCount)) : 0
  const total = players.length + bots
  if (total < 2) throw new Error('Na Človeče treba aspoň 2 hráčov (alebo sólo proti botom).')
  if (total > 6) throw new Error('Človeče je pre najviac 6 hráčov.')
  s.botIds = Array.from({ length: bots }, (_, i) => `bot:${i + 1}`)
  s.order = [...players, ...s.botIds]
  s.track = total <= 4 ? 40 : 60
  s.pawns = {}
  for (const id of s.order) s.pawns[id] = [-1, -1, -1, -1]
  s.currentIdx = 0
  s.dice = null
  s.placements = []
  s.lastMove = null
  s.lastRoll = null
  s.winnerIds = []
  s.phase = 'playing'
  s.attemptsLeft = cloveceAttemptsFor(s, s.order[0])
}

function allInBase(s: CloveceState, id: string): boolean {
  return (s.pawns[id] ?? []).every((p) => p === -1)
}

function cloveceAttemptsFor(s: CloveceState, id: string): number {
  return allInBase(s, id) ? 3 : 1
}

export function cloveceStartOffset(s: CloveceState, id: string): number {
  return s.order.indexOf(id) * 10
}

/** Absolútne políčko okruhu, alebo null (domček/cieľ). */
export function cloveceAbsolute(s: CloveceState, id: string, progress: number): number | null {
  if (progress < 0 || progress >= s.track) return null
  return (cloveceStartOffset(s, id) + progress) % s.track
}

function isSafeCell(s: CloveceState, abs: number): boolean {
  return s.order.some((id) => cloveceStartOffset(s, id) === abs)
}

/** Štartovacie políčko (domček) niektorého súpera daného hráča. */
function isOpponentStart(s: CloveceState, id: string, abs: number): boolean {
  return s.order.some((other) => other !== id && cloveceStartOffset(s, other) === abs)
}

/** Cieľ postupu po hode vrátane odrazu od konca cieľa. */
export function cloveceTarget(s: CloveceState, from: number, dice: number): number {
  if (from === -1) return 0
  const max = s.track + 3
  let to = from + dice
  if (to > max) to = max - (to - max)
  return to
}

export interface CloveceMove {
  pawn: number
  from: number
  to: number
  captures: string | null
}

export function cloveceLegalMoves(s: CloveceState, id: string, dice: number): CloveceMove[] {
  const moves: CloveceMove[] = []
  const own = s.pawns[id] ?? []
  for (let pawn = 0; pawn < 4; pawn++) {
    const from = own[pawn]
    if (from === -1 && dice !== 6) continue
    const to = cloveceTarget(s, from, dice)
    if (to === from) continue
    // Vlastné figúrky sa neprekrývajú.
    if (own.some((p, i) => i !== pawn && p === to)) continue
    // Blokáda na okruhu: cez vlastnú figúrku sa nedá prejsť.
    if (from >= 0 && to > from && to < s.track) {
      let blocked = false
      for (let step = from + 1; step < to; step++) {
        if (own.some((p, i) => i !== pawn && p === step)) blocked = true
      }
      if (blocked) continue
    }
    const abs = cloveceAbsolute(s, id, to)
    // Na domček súpera sa nestáva.
    if (abs !== null && isOpponentStart(s, id, abs)) continue
    let captures: string | null = null
    if (abs !== null && !isSafeCell(s, abs)) {
      for (const other of s.order) {
        if (other === id) continue
        if ((s.pawns[other] ?? []).some((p) => cloveceAbsolute(s, other, p) === abs)) {
          captures = other
        }
      }
    }
    moves.push({ pawn, from, to, captures })
  }
  return moves
}

function advanceTurn(s: CloveceState): void {
  s.dice = null
  for (let i = 0; i < s.order.length; i++) {
    s.currentIdx = (s.currentIdx + 1) % s.order.length
    const id = s.order[s.currentIdx]
    if (!s.placements.includes(id)) break
  }
  s.attemptsLeft = cloveceAttemptsFor(s, cloveceCurrentId(s) ?? '')
}

/**
 * Hod kockou. Vracia legal moves; prázdne = ťah sa sám posúva ďalej
 * (žiadny možný ťah nie je automatický ťah — len preskočenie).
 */
export function cloveceRoll(s: CloveceState, dice: number): CloveceMove[] {
  if (s.phase !== 'playing') throw new Error('Hra Človeče práve nebeží.')
  if (s.dice !== null) throw new Error('Najprv pohni figúrkou.')
  const id = cloveceCurrentId(s)
  if (!id) throw new Error('Nikto nie je na ťahu.')
  s.lastRoll = { playerId: id, dice, at: Date.now() }
  const moves = cloveceLegalMoves(s, id, dice)
  if (moves.length === 0) {
    // Tri pokusy na šestku, kým sú všetky figúrky doma.
    if (allInBase(s, id) && dice !== 6 && s.attemptsLeft > 1) {
      s.attemptsLeft -= 1
      return []
    }
    advanceTurn(s)
    return []
  }
  s.dice = dice
  return moves
}

export function cloveceMove(s: CloveceState, pawn: number): CloveceLastMove {
  if (s.phase !== 'playing' || s.dice === null) throw new Error('Najprv hoď kockou.')
  const id = cloveceCurrentId(s)!
  const dice = s.dice
  const move = cloveceLegalMoves(s, id, dice).find((m) => m.pawn === pawn)
  if (!move) throw new Error('Touto figúrkou sa teraz pohnúť nedá.')
  s.pawns[id][pawn] = move.to
  let capturedId: string | null = null
  const abs = cloveceAbsolute(s, id, move.to)
  if (abs !== null && move.captures) {
    for (const other of s.order) {
      if (other === id) continue
      s.pawns[other] = s.pawns[other].map((p) =>
        cloveceAbsolute(s, other, p) === abs ? -1 : p,
      )
    }
    capturedId = move.captures
  }
  const last: CloveceLastMove = {
    playerId: id, pawn, from: move.from, to: move.to, dice, capturedId, at: Date.now(),
  }
  s.lastMove = last
  s.dice = null
  // Výhra hráča = všetky 4 figúrky v cieli; dohráva sa o 2. a 3. miesto.
  if (s.pawns[id].every((p) => p >= s.track) && !s.placements.includes(id)) {
    s.placements.push(id)
  }
  const remaining = s.order.filter((x) => !s.placements.includes(x))
  if (s.placements.length >= 3 || remaining.length <= 1) {
    if (remaining.length === 1 && s.placements.length < 3) s.placements.push(remaining[0])
    s.phase = 'finished'
    s.winnerIds = s.placements.length ? [s.placements[0]] : []
    return last
  }
  // Hod 6 = hod navyše (aj po nasadení z domčeka).
  if (dice === 6 && !s.placements.includes(id)) {
    s.attemptsLeft = cloveceAttemptsFor(s, id)
    return last
  }
  advanceTurn(s)
  return last
}

/** Heuristika bota: nasadiť > vyhodiť > do cieľa > najďalej vpredu. */
export function cloveceBotChoose(s: CloveceState, id: string, dice: number): number | null {
  const moves = cloveceLegalMoves(s, id, dice)
  if (!moves.length) return null
  const score = (m: CloveceMove): number =>
    (m.from === -1 ? 100 : 0) +
    (m.captures ? 80 : 0) +
    (m.to >= s.track ? 40 : 0) +
    m.to
  return [...moves].sort((a, b) => score(b) - score(a))[0].pawn
}

export function cloveceRemovePlayer(s: CloveceState, id: string): void {
  s.spectatorIds = s.spectatorIds.filter((x) => x !== id)
  if (s.phase !== 'playing' || !s.order.includes(id)) return
  const wasCurrent = cloveceCurrentId(s) === id
  const idx = s.order.indexOf(id)
  s.order = s.order.filter((x) => x !== id)
  delete s.pawns[id]
  s.placements = s.placements.filter((x) => x !== id)
  if (s.currentIdx > idx) s.currentIdx -= 1
  if (s.currentIdx >= s.order.length) s.currentIdx = 0
  const humansLeft = s.order.filter((x) => !s.botIds.includes(x))
  if (s.order.length < 2 || humansLeft.length === 0) {
    s.phase = 'finished'
    s.winnerIds = s.placements.length ? [s.placements[0]] : s.order.slice(0, 1)
    return
  }
  if (wasCurrent) {
    s.dice = null
    if (s.placements.includes(cloveceCurrentId(s) ?? '')) advanceTurn(s)
    else s.attemptsLeft = cloveceAttemptsFor(s, cloveceCurrentId(s) ?? '')
  }
}

/** Poradie pre predčasné ukončenie hostiteľom: najviac figúrok v cieli,
 *  potom súčet postupu. */
export function cloveceStandings(s: CloveceState): string[] {
  const score = (id: string): number =>
    (s.pawns[id] ?? []).reduce(
      (sum, p) => sum + (p === -1 ? 0 : p + 1) + (p >= s.track ? 1000 : 0),
      0,
    )
  return [...s.order].sort((a, b) => score(b) - score(a))
}
