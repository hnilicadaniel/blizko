// Čistá logika hry Šarády (31. 12. 2026, zaklikaná brožúra 38/38).
// Bez databázy a siete — game-core.ts ju volá a body zapisuje hráčom.
// Pravidlá z brožúry: 3–10 hráčov, každý na svojom telefóne; tímy
// (2 tímy, body tímu, háda len tím predvádzajúceho) alebo každý sám
// (bod hádajúci aj predvádzajúci); predvádzajúci sa striedajú po
// poradí; pantomíma bez slov (nehlasové zvuky áno), kreslenie na
// telefóne, opis bez daného slova/koreňa; ukazovanie na veci
// v miestnosti zakázané; predvádzajúci si vyberá z troch kariet
// (spôsob + kategória + slovo za 1/2/3 body); hádanie nahlas,
// predvádzajúci potvrdí tlačidlom na hráča; 60 sekúnd; preskok bez
// trestu; ukončenie cieľovým skóre 10/15/20 alebo počtom kôl
// (všetci rovnako vystriedaní); emodži reakcie počas predvádzania.
// NIE z brožúry: jeden telefón, náhodná kategória appkou, písanie
// tipov, 90 s, preskok −1, vlastné slová partie.

import {
  pickSaradyWord,
  SARADY_CATEGORIES,
  type SaradyCategory,
} from './data/saradyWords.ts'

export type SaradyMethod = 'pantomima' | 'kreslenie' | 'opis'
export const SARADY_METHODS: SaradyMethod[] = ['pantomima', 'kreslenie', 'opis']
export const SARADY_TURN_SECONDS = 60
export const SARADY_REACTION_EMOJIS = ['😂', '🔥', '👏', '😮', '🤔', '❤️', '🎉', '👀']

export interface SaradyChoice {
  method: SaradyMethod
  category: SaradyCategory
  word: string
  points: 1 | 2 | 3
}

export interface SaradyStroke {
  c: string
  w: number
  p: number[]
}

export interface SaradyPlayerStats {
  guessed: number
  performed: number
  success: number
  skipped: number
}

export interface SaradyLastResult {
  word: string
  category: SaradyCategory
  method: SaradyMethod
  points: number
  performerId: string
  guesserId: string | null
  guessed: boolean
}

export interface SaradyState {
  phase: 'lobby' | 'picking' | 'performing' | 'reveal' | 'finished'
  playMode: 'teams' | 'solo'
  lengthMode: 'target' | 'rounds'
  targetScore: number
  /** Počet kôl = koľkokrát každý predvádza (všetci rovnako). */
  totalRounds: number
  categories: SaradyCategory[]
  familyMode: boolean
  /** Poradie predvádzania (id hráčov v poradí pripojenia). */
  order: string[]
  teamOf: Record<string, 0 | 1>
  teamScores: [number, number]
  /** Individuálne body (zrkadlo total_points, rozhoduje v sólo režime). */
  scores: Record<string, number>
  /** Index predvádzajúceho v order. */
  turnIdx: number
  turnSeq: number
  /** Tri karty na výber — TAJNÉ, vidí len predvádzajúci. */
  choices: SaradyChoice[] | null
  /** Vybraná karta — slovo vidí len predvádzajúci, v reveal všetci. */
  current: SaradyChoice | null
  endsAt: string | null
  usedWords: string[]
  strokes: SaradyStroke[]
  strokesSeq: number
  reactions: { playerId: string; emoji: string; at: number }[]
  stats: Record<string, SaradyPlayerStats>
  lastResult: SaradyLastResult | null
  winnerIds: string[]
  winnerTeam: 0 | 1 | null
  tie: boolean
}

export function emptySaradyState(): SaradyState {
  return {
    phase: 'lobby',
    playMode: 'teams',
    lengthMode: 'target',
    targetScore: 15,
    totalRounds: 2,
    categories: SARADY_CATEGORIES.map((c) => c.id),
    familyMode: false,
    order: [],
    teamOf: {},
    teamScores: [0, 0],
    scores: {},
    turnIdx: 0,
    turnSeq: 0,
    choices: null,
    current: null,
    endsAt: null,
    usedWords: [],
    strokes: [],
    strokesSeq: 0,
    reactions: [],
    stats: {},
    lastResult: null,
    winnerIds: [],
    winnerTeam: null,
    tie: false,
  }
}

function statsOf(s: SaradyState, id: string): SaradyPlayerStats {
  if (!s.stats[id]) s.stats[id] = { guessed: 0, performed: 0, success: 0, skipped: 0 }
  return s.stats[id]
}

export function saradyPerformerId(s: SaradyState): string | null {
  if (s.order.length === 0) return null
  return s.order[s.turnIdx % s.order.length] ?? null
}

/** Smie hráč v tomto ťahu hádať? V tímoch len tím predvádzajúceho. */
export function saradyCanGuess(s: SaradyState, playerId: string): boolean {
  const performer = saradyPerformerId(s)
  if (!performer || playerId === performer) return false
  if (!s.order.includes(playerId)) return false
  if (s.playMode === 'teams') return s.teamOf[playerId] === s.teamOf[performer]
  return true
}

function shuffled<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Tri karty na výber: každý spôsob raz (pantomíma/kreslenie/opis),
 * obtiažnosti 1/2/3, kategórie pokiaľ možno rôzne. Predvádzajúci si
 * jedným ťuknutím vyberá spôsob, kategóriu aj slovo — appka kategóriu
 * nevyberá náhodne za neho, ponúkne tri a rozhodne on.
 */
export function saradyMakeChoices(
  s: SaradyState,
  rng: () => number = Math.random,
): SaradyChoice[] {
  const cats = s.categories.length > 0 ? s.categories : SARADY_CATEGORIES.map((c) => c.id)
  const methods = shuffled(SARADY_METHODS, rng)
  const difficulties = shuffled([1, 2, 3] as const, rng)
  const used = new Set(s.usedWords.map((w) => w.toLowerCase()))
  const choices: SaradyChoice[] = []
  const usedCats = new Set<string>()
  for (let i = 0; i < 3; i++) {
    const difficulty = difficulties[i]
    const orderedCats = shuffled(cats, rng).sort(
      (a, b) => Number(usedCats.has(a)) - Number(usedCats.has(b)),
    )
    let picked: SaradyChoice | null = null
    for (const category of orderedCats) {
      const w = pickSaradyWord(category, difficulty, s.familyMode, used, rng)
      if (w) {
        picked = { method: methods[i], category, word: w.word, points: difficulty }
        break
      }
    }
    if (!picked) throw new Error('V banke Šarad chýbajú slová pre zvolené kategórie.')
    usedCats.add(picked.category)
    used.add(picked.word.toLowerCase())
    choices.push(picked)
  }
  // Karty zoradené podľa bodov, nech sa ľahko porovnávajú.
  return choices.sort((a, b) => a.points - b.points)
}

/** Štart hry: poradie, tímy striedavo podľa poradia, prvý vyberá. */
export function saradyStart(
  s: SaradyState,
  playerIds: string[],
  rng: () => number = Math.random,
): void {
  if (playerIds.length < 3) throw new Error('Na Šarády treba aspoň 3 hráčov.')
  // V tímoch musí mať každý tím aspoň 2 hráčov (predvádzajúci + hádač);
  // traja hráči hrajú režim každý sám.
  if (s.playMode === 'teams' && playerIds.length < 4) {
    throw new Error('Na tímy v Šaradách treba aspoň 4 hráčov — traja hrajte každý sám za seba.')
  }
  if (playerIds.length > 10) throw new Error('Šarády sú pre najviac 10 hráčov.')
  s.order = [...playerIds]
  s.teamOf = {}
  playerIds.forEach((id, i) => {
    s.teamOf[id] = (i % 2) as 0 | 1
  })
  s.teamScores = [0, 0]
  s.scores = {}
  s.stats = {}
  for (const id of playerIds) {
    s.scores[id] = 0
    statsOf(s, id)
  }
  s.turnIdx = 0
  s.turnSeq = 1
  s.usedWords = []
  s.lastResult = null
  s.winnerIds = []
  s.winnerTeam = null
  s.tie = false
  saradySetupPicking(s, rng)
}

export function saradySetupPicking(s: SaradyState, rng: () => number = Math.random): void {
  s.phase = 'picking'
  s.current = null
  s.endsAt = null
  s.strokes = []
  s.strokesSeq = 0
  s.reactions = []
  s.choices = saradyMakeChoices(s, rng)
  for (const c of s.choices) {
    if (!s.usedWords.includes(c.word.toLowerCase())) {
      s.usedWords = [...s.usedWords, c.word.toLowerCase()].slice(-400)
    }
  }
}

/** Predvádzajúci vybral kartu — začína 60 sekúnd. */
export function saradyChoose(s: SaradyState, index: number, now = Date.now()): void {
  if (s.phase !== 'picking' || !s.choices) throw new Error('Práve sa nevyberá karta.')
  const choice = s.choices[index]
  if (!choice) throw new Error('Taká karta v ponuke nie je.')
  s.current = choice
  s.choices = null
  s.phase = 'performing'
  s.endsAt = new Date(now + SARADY_TURN_SECONDS * 1000).toISOString()
  s.strokes = []
  s.strokesSeq = 0
  s.reactions = []
  const performer = saradyPerformerId(s)
  if (performer) statsOf(s, performer).performed += 1
}

/**
 * Preskok slova bez trestu: nové slovo z tej istej kategórie a za tie
 * isté body, časomiera beží ďalej (inak by sa dalo preskakovať donekonečna).
 */
export function saradySkip(s: SaradyState, rng: () => number = Math.random): void {
  if (s.phase !== 'performing' || !s.current) throw new Error('Práve sa nepredvádza.')
  const used = new Set(s.usedWords.map((w) => w.toLowerCase()))
  const w = pickSaradyWord(s.current.category, s.current.points, s.familyMode, used, rng)
  if (!w) throw new Error('V tejto kategórii už ďalšie slovo nie je.')
  s.current = { ...s.current, word: w.word }
  s.usedWords = [...s.usedWords, w.word.toLowerCase()].slice(-400)
  s.strokes = []
  s.strokesSeq += 1
  const performer = saradyPerformerId(s)
  if (performer) statsOf(s, performer).skipped += 1
}

/**
 * Predvádzajúci potvrdil hráča, ktorý uhádol nahlas. Body dostane
 * hádajúci aj predvádzajúci; v tímoch navyše ich tím. Vráti body
 * na zápis hráčom (total_points).
 */
export function saradyConfirmGuess(
  s: SaradyState,
  guesserId: string,
): Record<string, number> {
  if (s.phase !== 'performing' || !s.current) throw new Error('Práve sa nepredvádza.')
  const performer = saradyPerformerId(s)
  if (!performer) throw new Error('Chýba predvádzajúci.')
  if (!saradyCanGuess(s, guesserId)) {
    throw new Error(
      s.playMode === 'teams'
        ? 'V tímoch háda len tím predvádzajúceho.'
        : 'Tento hráč v tomto ťahu hádať nemôže.',
    )
  }
  const points = s.current.points
  s.scores[guesserId] = (s.scores[guesserId] ?? 0) + points
  s.scores[performer] = (s.scores[performer] ?? 0) + points
  if (s.playMode === 'teams') {
    const team = s.teamOf[performer] ?? 0
    s.teamScores[team] += points
  }
  statsOf(s, guesserId).guessed += 1
  statsOf(s, performer).success += 1
  s.lastResult = {
    word: s.current.word,
    category: s.current.category,
    method: s.current.method,
    points,
    performerId: performer,
    guesserId,
    guessed: true,
  }
  s.phase = 'reveal'
  s.endsAt = null
  return { [guesserId]: points, [performer]: points }
}

/** Vypršal čas: nikto neuhádol, slovo sa odhalí, body nikto nedostane. */
export function saradyTimeout(s: SaradyState): boolean {
  if (s.phase !== 'performing' || !s.current || !s.endsAt) return false
  if (Date.now() < Date.parse(s.endsAt)) return false
  const performer = saradyPerformerId(s)
  s.lastResult = {
    word: s.current.word,
    category: s.current.category,
    method: s.current.method,
    points: s.current.points,
    performerId: performer ?? '',
    guesserId: null,
    guessed: false,
  }
  s.phase = 'reveal'
  s.endsAt = null
  return true
}

function saradyFinish(s: SaradyState): void {
  s.phase = 'finished'
  s.choices = null
  s.endsAt = null
  if (s.playMode === 'teams') {
    const [a, b] = s.teamScores
    s.tie = a === b
    s.winnerTeam = a === b ? null : a > b ? 0 : 1
    s.winnerIds =
      s.winnerTeam === null
        ? [...s.order]
        : s.order.filter((id) => s.teamOf[id] === s.winnerTeam)
  } else {
    const max = Math.max(0, ...s.order.map((id) => s.scores[id] ?? 0))
    s.winnerTeam = null
    s.winnerIds = max > 0 ? s.order.filter((id) => (s.scores[id] ?? 0) === max) : []
    s.tie = s.winnerIds.length > 1
  }
}

/** Je hra po tomto ťahu na konci? (cieľ dosiahnutý / všetci vystriedaní) */
export function saradyShouldFinish(s: SaradyState): boolean {
  if (s.lengthMode === 'target') {
    if (s.playMode === 'teams') return Math.max(...s.teamScores) >= s.targetScore
    return s.order.some((id) => (s.scores[id] ?? 0) >= s.targetScore)
  }
  return s.order.every((id) => (s.stats[id]?.performed ?? 0) >= s.totalRounds)
}

/**
 * Ďalší ťah po odhalení: buď finále, alebo ďalší predvádzajúci
 * v poradí vyberá kartu. Vráti true, keď hra skončila.
 */
export function saradyNextTurn(s: SaradyState, rng: () => number = Math.random): boolean {
  if (s.phase !== 'reveal') throw new Error('Ťah ešte neskončil.')
  if (saradyShouldFinish(s)) {
    saradyFinish(s)
    return true
  }
  s.turnIdx = (s.turnIdx + 1) % s.order.length
  s.turnSeq += 1
  saradySetupPicking(s, rng)
  return false
}

/** Najlepší predvádzajúci: najviac úspešne predvedených slov. */
export function saradyBestPerformers(s: SaradyState): string[] {
  const max = Math.max(0, ...s.order.map((id) => s.stats[id]?.success ?? 0))
  if (max === 0) return []
  return s.order.filter((id) => (s.stats[id]?.success ?? 0) === max)
}

/**
 * Hráč odišiel počas hry: vyradí sa z poradia aj tímu. Ak predvádzal,
 * ťah sa zruší a vyberá ďalší v poradí. Pod 3 hráčmi hra čaká
 * (minimum rieši game-core), tu sa len uprace stav.
 */
export function saradyRemovePlayer(
  s: SaradyState,
  playerId: string,
  rng: () => number = Math.random,
): void {
  const idx = s.order.indexOf(playerId)
  if (idx < 0) return
  const wasPerformer = saradyPerformerId(s) === playerId
  s.order = s.order.filter((id) => id !== playerId)
  delete s.teamOf[playerId]
  if (s.order.length === 0) return
  if (idx < s.turnIdx) s.turnIdx -= 1
  s.turnIdx = s.turnIdx % s.order.length
  if (wasPerformer && (s.phase === 'picking' || s.phase === 'performing')) {
    s.turnSeq += 1
    saradySetupPicking(s, rng)
  }
}
