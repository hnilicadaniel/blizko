import {
  supabase,
  generateGameCode,
  generateToken,
  REACTION_EMOJIS,
  type Game,
  type GameMode,
  type GuessState,
  type Mission,
  type Player,
} from './supabase'
import { WORD_TRAPS, ACTION_TRAPS } from '../data/missions'

export { REACTION_EMOJIS }
export type { GameMode } from './supabase'

// ---------------------------------------------------------------------------
// Session a archív (localStorage)
// ---------------------------------------------------------------------------

export const SESSION_KEY = 'blizko.session.v1'
export const ARCHIVE_KEY = 'blizko.archive.v1'

export interface Session {
  code: string
  token: string
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session
    if (parsed && typeof parsed.code === 'string' && typeof parsed.token === 'string') {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    /* archív/session nesmú pokaziť hru */
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
}

export interface ArchivePlayer {
  name: string
  score: number
  totalPoints: number
}

export interface ArchiveEntry {
  id: string
  code: string
  at: string
  round: number
  winners: string[]
  players: ArchivePlayer[]
}

export function loadArchive(): ArchiveEntry[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ArchiveEntry[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function storeArchive(entries: ArchiveEntry[]): void {
  try {
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(entries.slice(0, 20)))
  } catch {
    /* archív sa potichu preskočí */
  }
}

/** Uloží záznam večera; deduplikácia podľa id, max. 20, najnovšie prvé. */
export function saveArchiveEntry(entry: ArchiveEntry): ArchiveEntry[] {
  const list = loadArchive().filter((e) => e.id !== entry.id)
  list.unshift(entry)
  storeArchive(list)
  return list.slice(0, 20)
}

export function removeArchiveEntry(id: string): ArchiveEntry[] {
  const list = loadArchive().filter((e) => e.id !== id)
  storeArchive(list)
  return list
}

export function clearArchive(): ArchiveEntry[] {
  storeArchive([])
  return []
}

// ---------------------------------------------------------------------------
// Stav hry (odpoveď getState)
// ---------------------------------------------------------------------------

export interface PlayerView {
  id: string
  name: string
  score: number
  isHost: boolean
  isMe: boolean
  /** Testovací hráč (bot) — len v skúšobnom preview režimu Hádaj slovo. */
  isBot: boolean
  catches: number
  caught: number
  giveUps: number
  totalPoints: number
  totalCatches: number
  totalCaught: number
  totalGiveUps: number
}

export interface MyMissionView {
  id: string
  targetName: string
  text: string
  status: 'active' | 'pending'
  difficulty: 'lahka' | 'stredna' | 'tazka' | null
  isCustom: boolean
}

export interface IncomingView {
  missionId: string
  hunterName: string
  text: string
}

export interface FeedReactionView {
  emoji: string
  count: number
  mine: boolean
  names: string[]
}

export interface FeedItem {
  id: string
  hunterName: string
  targetName: string
  text: string
  at: string
  kind: 'catch' | 'giveup'
  round: number
  reactions: FeedReactionView[]
}

export interface CustomWordView {
  id: string
  word: string
  addedByName: string
  mine: boolean
}

/** Pohľad na režim Hádaj slovo — slovo vidí len opisujúci (v stave 'done' všetci). */
export interface GuessView {
  wordNo: number
  round: number
  status: 'guessing' | 'judging' | 'done'
  describerName: string
  isDescriber: boolean
  isEliminated: boolean
  /** Hádané slovo — len pre opisujúceho, ostatní dostanú null (v 'done' všetci). */
  word: string | null
  buzzedByName: string | null
  /** Koľko hráčov (okrem opisujúceho) ešte môže hádať toto slovo. */
  guessersLeft: number
  /** Opisujúci je testovací bot (len skúšobné preview). */
  describerIsBot: boolean
  /** Opisujúci už raz vymenil toto slovo. */
  swapped: boolean
  /** Meno hráča, ktorý je na rade s otázkou (null pri 2 hráčoch alebo bez poradia). */
  questionTurnName: string | null
  /** Koľko otázok už v tomto slove padlo. */
  questionsAsked: number
}

export interface GameState {
  gameId: string
  code: string
  mode: GameMode
  status: 'lobby' | 'playing' | 'finished'
  durationSeconds: number | null
  endsAt: string | null
  round: number
  /** Cieľové skóre režimu Hádaj slovo (null = bez cieľa). */
  targetScore: number | null
  me: { id: string; name: string; isHost: boolean; score: number }
  players: PlayerView[]
  customWords: CustomWordView[]
  myMission: MyMissionView | null
  incoming: IncomingView[]
  feed: FeedItem[]
  guess: GuessView | null
}

// ---------------------------------------------------------------------------
// Pomocky
// ---------------------------------------------------------------------------

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase()
}

export function validateName(name: string): string {
  const clean = name.trim()
  if (clean.length < 2) {
    throw new Error('Meno musí mať aspoň 2 znaky, nech ťa kamaráti spoznajú.')
  }
  if (clean.length > 20) {
    throw new Error('Meno môže mať najviac 20 znakov.')
  }
  return clean
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

async function fetchGame(code: string): Promise<Game> {
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('code', normalizeCode(code))
    .maybeSingle()
  if (error || !data) throw new Error('Hra s týmto kódom neexistuje.')
  return data as Game
}

async function fetchMe(gameId: string, token: string): Promise<Player> {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('game_id', gameId)
    .eq('token', token)
    .eq('active', true)
    .maybeSingle()
  if (error || !data) throw new Error('Tento telefón v hre nie je prihlásený.')
  return data as Player
}

async function fetchPlayers(gameId: string): Promise<Player[]> {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('game_id', gameId)
    .eq('active', true)
    .order('created_at', { ascending: true })
  if (error) throw new Error('Hru sa nepodarilo načítať.')
  return (data ?? []) as Player[]
}

async function fetchMissions(gameId: string): Promise<Mission[]> {
  const { data, error } = await supabase
    .from('missions')
    .select('*')
    .eq('game_id', gameId)
    .order('created_at', { ascending: true })
  if (error) throw new Error('Hru sa nepodarilo načítať.')
  return (data ?? []) as Mission[]
}

async function fetchDealtSet(gameId: string): Promise<Set<string>> {
  const { data } = await supabase.from('dealt_words').select('word').eq('game_id', gameId)
  return new Set(((data ?? []) as { word: string }[]).map((r) => r.word))
}

/** Lazy exspirácia časomiery: playing + koniec v minulosti → finished. */
async function expireIfNeeded(g: Game): Promise<Game> {
  if (g.status === 'playing' && g.ends_at && Date.now() >= Date.parse(g.ends_at)) {
    const { data } = await supabase
      .from('games')
      .update({ status: 'finished' })
      .eq('id', g.id)
      .select()
      .single()
    if (data) return data as Game
  }
  return g
}

interface LoadedGame {
  game: Game
  me: Player
}

async function loadGame(code: string, token: string, expire = true): Promise<LoadedGame> {
  let game = await fetchGame(code)
  if (expire) game = await expireIfNeeded(game)
  const me = await fetchMe(game.id, token)
  return { game, me }
}

function difficultyForWord(word: string): 'lahka' | 'stredna' | 'tazka' {
  const len = [...word].length
  if (len <= 5) return 'lahka'
  if (len <= 8) return 'stredna'
  return 'tazka'
}

const WORD_HINTS = [
  'Naveď rozhovor tak, aby padlo samo od seba.',
  'Spomeň tému, pri ktorej sa toto slovo prirodzene hodí.',
  'Rozprávaj o niečom, čo k tomu slovu vedie.',
  'Počkaj na správnu chvíľu a nasmeruj debatu k nemu.',
  'Polož cieľu otázku, na ktorú sa odpovedá týmto slovom.',
  'Začni príbeh, v ktorom sa toto slovo musí objaviť.',
]

const WORD_TRAP_SET = new Set(WORD_TRAPS.map((w) => w.toLowerCase()))

interface PickedTemplate {
  kind: 'word' | 'action'
  word: string | null
  difficulty: 'lahka' | 'stredna' | 'tazka' | null
  template: string
  dealtKey: string
}

function wordTemplate(word: string, targetName: string): string {
  const hint = pickRandom(WORD_HINTS)
  return `Dostaň hráča ${targetName} do situácie, v ktorej povie slovo „${word}“. ${hint}`
}

function customWordTemplate(word: string, targetName: string): string {
  return `Dostaň hráča ${targetName} do situácie, v ktorej povie slovo „${word}“. Toto slovo si pridala vaša partia — naveď rozhovor tak, aby padlo samo od seba.`
}

/**
 * Výber šablóny: najprv nepoužité vlastné slovo partie, potom knižnica.
 * Pri vyčerpaní celej knižnice sa dealt_words pre hru vymaže a pool ide odznova.
 */
async function pickTemplate(
  gameId: string,
  dealt: Set<string>,
  customWords: string[],
  targetName: string,
): Promise<PickedTemplate> {
  const unusedCustom = customWords.filter((w) => !dealt.has(`w:${w.toLowerCase()}`))
  if (unusedCustom.length > 0) {
    const word = pickRandom(unusedCustom)
    return {
      kind: 'word',
      word: word.toLowerCase(),
      difficulty: difficultyForWord(word),
      template: customWordTemplate(word, targetName),
      dealtKey: `w:${word.toLowerCase()}`,
    }
  }

  const isExhausted = (): boolean => {
    for (const w of WORD_TRAPS) if (!dealt.has(`w:${w.toLowerCase()}`)) return false
    for (const a of ACTION_TRAPS) if (!dealt.has(`a:${a}`)) return false
    return true
  }

  for (let attempt = 0; attempt < 200; attempt++) {
    const wantWord = Math.random() < WORD_TRAPS.length / (WORD_TRAPS.length + ACTION_TRAPS.length)
    if (wantWord) {
      const word = pickRandom(WORD_TRAPS)
      const key = `w:${word.toLowerCase()}`
      if (!dealt.has(key)) {
        return {
          kind: 'word',
          word: word.toLowerCase(),
          difficulty: difficultyForWord(word),
          template: wordTemplate(word, targetName),
          dealtKey: key,
        }
      }
    } else {
      const tpl = pickRandom(ACTION_TRAPS)
      const key = `a:${tpl}`
      if (!dealt.has(key)) {
        return {
          kind: 'action',
          word: null,
          difficulty: null,
          template: tpl.replace(/\{target\}/g, targetName),
          dealtKey: key,
        }
      }
    }
  }

  // Skoro vyčerpané: systematicky hľadaj nepoužitú šablónu.
  for (const word of WORD_TRAPS) {
    const key = `w:${word.toLowerCase()}`
    if (!dealt.has(key)) {
      return {
        kind: 'word',
        word: word.toLowerCase(),
        difficulty: difficultyForWord(word),
        template: wordTemplate(word, targetName),
        dealtKey: key,
      }
    }
  }
  for (const tpl of ACTION_TRAPS) {
    const key = `a:${tpl}`
    if (!dealt.has(key)) {
      return {
        kind: 'action',
        word: null,
        difficulty: null,
        template: tpl.replace(/\{target\}/g, targetName),
        dealtKey: key,
      }
    }
  }

  if (isExhausted()) {
    await supabase.from('dealt_words').delete().eq('game_id', gameId)
    dealt.clear()
    const word = pickRandom(WORD_TRAPS)
    return {
      kind: 'word',
      word: word.toLowerCase(),
      difficulty: difficultyForWord(word),
      template: wordTemplate(word, targetName),
      dealtKey: `w:${word.toLowerCase()}`,
    }
  }
  // Nemalo by nastať; poistka proti zaseknutiu.
  const word = pickRandom(WORD_TRAPS)
  return {
    kind: 'word',
    word: word.toLowerCase(),
    difficulty: difficultyForWord(word),
    template: wordTemplate(word, targetName),
    dealtKey: `w:${word.toLowerCase()}`,
  }
}

/** Rozdá jednu misiu lovcovi na cieľ a zapíše slovo do dealt_words. */
async function dealMission(
  gameId: string,
  hunterId: string,
  target: Player,
  round: number,
  dealt: Set<string>,
  customWords: string[],
): Promise<Mission> {
  const picked = await pickTemplate(gameId, dealt, customWords, target.name)
  const { data, error } = await supabase
    .from('missions')
    .insert({
      game_id: gameId,
      hunter_id: hunterId,
      target_id: target.id,
      kind: picked.kind,
      template: picked.template,
      word: picked.word,
      difficulty: picked.difficulty,
      status: 'active',
      round,
    })
    .select()
    .single()
  if (error || !data) throw new Error('Úlohu sa nepodarilo rozdať.')
  dealt.add(picked.dealtKey)
  await supabase
    .from('dealt_words')
    .upsert({ game_id: gameId, word: picked.dealtKey, round }, { onConflict: 'game_id,word' })
  return data as Mission
}

async function fetchCustomWordStrings(gameId: string): Promise<string[]> {
  const { data } = await supabase.from('custom_words').select('word').eq('game_id', gameId)
  return ((data ?? []) as { word: string }[]).map((r) => r.word)
}

function randomOtherPlayer(players: Player[], excludeId: string): Player | null {
  const others = players.filter((p) => p.id !== excludeId)
  if (others.length === 0) return null
  return pickRandom(others)
}

// ---------------------------------------------------------------------------
// Vytvorenie a pripojenie
// ---------------------------------------------------------------------------

/** Začiatok dnešného dňa v Europe/Bratislava ako ISO reťazec. */
function bratislavaDayStartISO(now = new Date()): string {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Bratislava',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZoneName: 'longOffset',
  })
  const parts = Object.fromEntries(dtf.formatToParts(now).map((p) => [p.type, p.value]))
  const offset = (parts.timeZoneName ?? 'GMT+01:00').replace('GMT', '')
  return `${parts.year}-${parts.month}-${parts.day}T00:00:00${offset}`
}

export interface TodayStats {
  games: number
  players: number
}

/** Koľko partií a hráčov dnes už hralo — len súčty, bez mien a kódov. */
export async function getTodayStats(): Promise<TodayStats | null> {
  try {
    const since = bratislavaDayStartISO()
    const [g, p] = await Promise.all([
      supabase.from('games').select('id', { count: 'exact', head: true }).gte('created_at', since),
      supabase
        .from('players')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', since)
        .eq('is_bot', false),
    ])
    if (g.error || p.error) return null
    return { games: g.count ?? 0, players: p.count ?? 0 }
  } catch {
    return null
  }
}

/** Nahlásenie chyby/problému — uloží sa do tabuľky bug_reports, vidí ho len Daniel. */
export async function reportBug(
  gameCode: string | null,
  playerName: string | null,
  message: string,
): Promise<boolean> {
  try {
    const { error } = await supabase.from('bug_reports').insert({
      game_code: gameCode,
      player_name: playerName,
      message: message.trim().slice(0, 2000),
    })
    return !error
  } catch {
    return false
  }
}

export async function createGame(
  name: string,
  durationSeconds: number | null,
  mode: GameMode = 'classic',
  targetScore: number | null = null,
): Promise<{ code: string; token: string; playerId: string }> {
  const clean = validateName(name)
  let code = ''
  let game: Game | null = null
  for (let attempt = 0; attempt < 8; attempt++) {
    code = generateGameCode()
    const { data, error } = await supabase
      .from('games')
      .insert({
        code,
        status: 'lobby',
        mode,
        duration_seconds: durationSeconds,
        ends_at: null,
        round: 1,
        // Cieľové skóre platí len pre režim Hádaj slovo; klasika ho ignoruje.
        target_score: mode === 'guess' ? targetScore : null,
      })
      .select()
      .single()
    if (!error && data) {
      game = data as Game
      break
    }
    // Kolízia kódu (unique) → skús znova; iná chyba → koniec.
    if (error && (error as { code?: string }).code !== '23505') {
      throw new Error('Hru sa nepodarilo vytvoriť.')
    }
  }
  if (!game) throw new Error('Hru sa nepodarilo vytvoriť.')

  const token = generateToken()
  const { data: player, error: playerError } = await supabase
    .from('players')
    .insert({
      game_id: game.id,
      name: clean,
      token,
      is_host: true,
      is_bot: false,
      active: true,
    })
    .select()
    .single()
  if (playerError || !player) throw new Error('Hráča sa nepodarilo pridať.')
  await supabase.from('games').update({ host_player_id: (player as Player).id }).eq('id', game.id)
  saveSession({ code, token })
  return { code, token, playerId: (player as Player).id }
}

export async function joinGame(
  code: string,
  name: string,
): Promise<{ code: string; token: string; playerId: string }> {
  const clean = validateName(name)
  const game = await fetchGame(code)
  if (game.status !== 'lobby') {
    throw new Error('Táto hra už beží — pripojiť sa dá len pred štartom.')
  }
  const players = await fetchPlayers(game.id)
  if (players.length >= 12) throw new Error('Hra je plná (najviac 12 hráčov).')
  if (players.some((p) => p.name.toLowerCase() === clean.toLowerCase())) {
    throw new Error('Toto meno už v hre je. Vyber si iné.')
  }
  const token = generateToken()
  const { data: player, error } = await supabase
    .from('players')
    .insert({
      game_id: game.id,
      name: clean,
      token,
      is_host: false,
      is_bot: false,
      active: true,
    })
    .select()
    .single()
  if (error || !player) throw new Error('Hráča sa nepodarilo pridať.')
  const upper = normalizeCode(code)
  saveSession({ code: upper, token })
  return { code: upper, token, playerId: (player as Player).id }
}

export async function rejoinGame(
  code: string,
  name: string,
): Promise<{ code: string; token: string; playerId: string }> {
  const clean = name.trim()
  const game = await fetchGame(code)
  const players = await fetchPlayers(game.id)
  const found = players.find((p) => p.name.toLowerCase() === clean.toLowerCase())
  if (!found) throw new Error('Žiadny hráč s týmto menom v tejto hre nie je.')
  const upper = normalizeCode(code)
  saveSession({ code: upper, token: found.token })
  return { code: upper, token: found.token, playerId: found.id }
}

// ---------------------------------------------------------------------------
// getState — len to, čo volajúci smie vidieť
// ---------------------------------------------------------------------------

interface PlayerStats {
  catches: number
  caught: number
  giveUps: number
  totalPoints: number
  totalCatches: number
  totalCaught: number
  totalGiveUps: number
  score: number
}

function computeStats(playerId: string, missions: Mission[], round: number): PlayerStats {
  let catches = 0
  let caught = 0
  let giveUps = 0
  let roundGivenUpTarget = 0
  let totalPoints = 0
  let totalCatches = 0
  let totalCaught = 0
  let totalGiveUps = 0
  for (const m of missions) {
    if (m.status === 'done') {
      if (m.hunter_id === playerId) {
        totalCatches++
        totalPoints++
        if (m.round === round) catches++
      }
      if (m.target_id === playerId) {
        totalCaught++
        if (m.round === round) caught++
      }
    } else if (m.status === 'given_up') {
      if (m.hunter_id === playerId) {
        totalGiveUps++
        if (m.round === round) giveUps++
      }
      if (m.target_id === playerId) {
        totalPoints++
        if (m.round === round) roundGivenUpTarget++
      }
    }
  }
  return {
    catches,
    caught,
    giveUps,
    totalPoints,
    totalCatches,
    totalCaught,
    totalGiveUps,
    score: catches + roundGivenUpTarget,
  }
}

export async function getState(code: string, token: string): Promise<GameState> {
  let game = await fetchGame(code)
  game = await expireIfNeeded(game)
  const me = await fetchMe(game.id, token)
  const [players, missions, customWordsRaw, guessStateRaw] = await Promise.all([
    fetchPlayers(game.id),
    fetchMissions(game.id),
    supabase.from('custom_words').select('*').eq('game_id', game.id).order('created_at'),
    supabase.from('guess_state').select('*').eq('game_id', game.id).maybeSingle(),
  ])
  const guessStateRow = (guessStateRaw.data as GuessState | null) ?? null
  const customWords = ((customWordsRaw.data ?? []) as {
    id: string
    word: string
    added_by: string | null
  }[])
  const playerById = new Map(players.map((p) => [p.id, p]))
  const statsById = new Map(players.map((p) => [p.id, computeStats(p.id, missions, game.round)]))

  const playerViews: PlayerView[] = players
    .map((p) => {
      const s = statsById.get(p.id) ?? computeStats(p.id, missions, game.round)
      // Režim Hádaj slovo: body sa zapisujú do players.total_points,
      // klasika tento stĺpec nepoužíva (skóre počíta z misií).
      const score = game.mode === 'guess' ? p.total_points : s.score
      const totalPoints = game.mode === 'guess' ? p.total_points : s.totalPoints
      return {
        id: p.id,
        name: p.name,
        score,
        isHost: p.is_host,
        isMe: p.id === me.id,
        isBot: p.is_bot,
        catches: s.catches,
        caught: s.caught,
        giveUps: s.giveUps,
        totalPoints,
        totalCatches: s.totalCatches,
        totalCaught: s.totalCaught,
        totalGiveUps: s.totalGiveUps,
      }
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      if (b.catches !== a.catches) return b.catches - a.catches
      const pa = playerById.get(a.id)
      const pb = playerById.get(b.id)
      return (pa?.created_at ?? '').localeCompare(pb?.created_at ?? '')
    })

  const customWordSet = new Set(customWords.map((w) => w.word.toLowerCase()))
  const customWordViews: CustomWordView[] = customWords.map((w) => ({
    id: w.id,
    word: w.word,
    addedByName: w.added_by ? (playerById.get(w.added_by)?.name ?? 'niekto') : 'niekto',
    mine: w.added_by === me.id,
  }))

  // Vlastná misia: najnovšia active/pending.
  const myMissions = missions
    .filter((m) => m.hunter_id === me.id && (m.status === 'active' || m.status === 'pending'))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  const myMissionRow = myMissions[0] ?? null
  let myMission: MyMissionView | null = null
  if (myMissionRow && game.status === 'playing') {
    const target = playerById.get(myMissionRow.target_id)
    myMission = {
      id: myMissionRow.id,
      targetName: target?.name ?? '???',
      text: myMissionRow.template,
      status: myMissionRow.status as 'active' | 'pending',
      difficulty: myMissionRow.difficulty,
      isCustom: myMissionRow.word ? customWordSet.has(myMissionRow.word.toLowerCase()) : false,
    }
  }

  const incoming: IncomingView[] = missions
    .filter((m) => m.target_id === me.id && m.status === 'pending')
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((m) => ({
      missionId: m.id,
      hunterName: playerById.get(m.hunter_id)?.name ?? '???',
      text: m.template,
    }))

  // Feed: dokončené/vzdané misie.
  const finishedMissions = missions
    .filter((m) => m.status === 'done' || m.status === 'given_up')
    .sort((a, b) => (b.completed_at ?? b.created_at).localeCompare(a.completed_at ?? a.created_at))
  const feedMissions =
    game.status === 'finished'
      ? finishedMissions.slice(0, 200)
      : finishedMissions.filter((m) => m.round === game.round).slice(0, 8)

  let reactionsByMission = new Map<string, { emoji: string; player_id: string }[]>()
  if (feedMissions.length > 0) {
    const { data } = await supabase
      .from('reactions')
      .select('mission_id, emoji, player_id')
      .in(
        'mission_id',
        feedMissions.map((m) => m.id),
      )
    for (const r of (data ?? []) as { mission_id: string; emoji: string; player_id: string }[]) {
      const list = reactionsByMission.get(r.mission_id) ?? []
      list.push({ emoji: r.emoji, player_id: r.player_id })
      reactionsByMission.set(r.mission_id, list)
    }
  }

  const feed: FeedItem[] = feedMissions.map((m) => {
    const list = reactionsByMission.get(m.id) ?? []
    return {
      id: m.id,
      hunterName: playerById.get(m.hunter_id)?.name ?? '???',
      targetName: playerById.get(m.target_id)?.name ?? '???',
      text: m.template,
      at: m.completed_at ?? m.created_at,
      kind: m.status === 'done' ? 'catch' : 'giveup',
      round: m.round,
      reactions: REACTION_EMOJIS.map((emoji) => {
        const mine = list.some((r) => r.emoji === emoji && r.player_id === me.id)
        const names = list
          .filter((r) => r.emoji === emoji)
          .map((r) => playerById.get(r.player_id)?.name ?? '???')
        return { emoji, count: names.length, mine, names }
      }),
    }
  })

  // Režim Hádaj slovo: stav aktuálneho slova — slovo vidí len opisujúci,
  // po skončení slova (stav 'done') ho vidia všetci (odhalenie).
  let guess: GuessView | null = null
  if (game.mode === 'guess' && game.status === 'playing' && guessStateRow) {
    const isDescriber = guessStateRow.describer_id === me.id
    const isDone = guessStateRow.status === 'done'
    const orderIds = (guessStateRow.question_order ?? []) as string[]
    // Poradie otázok sa ukazuje len keď sa má kto striedať (aspoň 2 hádajúci).
    const showOrder = orderIds.length > 1
    const qIdx = Math.min(guessStateRow.question_idx ?? 0, Math.max(0, orderIds.length - 1))
    guess = {
      wordNo: guessStateRow.word_no,
      round: guessStateRow.round,
      // Starý stav 'hinting' z prvej verzie návrhu sa berie ako hádanie,
      // aby sa rozohraná hra po obnovení stránky nezasekla bez tlačidla.
      status:
        (guessStateRow.status as string) === 'hinting' ? 'guessing' : guessStateRow.status,
      describerName: playerById.get(guessStateRow.describer_id)?.name ?? '???',
      isDescriber,
      isEliminated: guessStateRow.eliminated.includes(me.id),
      word: isDescriber || isDone ? guessStateRow.word : null,
      buzzedByName: guessStateRow.buzzed_by
        ? (playerById.get(guessStateRow.buzzed_by)?.name ?? '???')
        : null,
      guessersLeft: players.filter(
        (p) => p.id !== guessStateRow.describer_id && !guessStateRow.eliminated.includes(p.id),
      ).length,
      describerIsBot: playerById.get(guessStateRow.describer_id)?.is_bot ?? false,
      swapped: guessStateRow.swapped ?? false,
      questionTurnName: showOrder ? (playerById.get(orderIds[qIdx])?.name ?? null) : null,
      questionsAsked: (guessStateRow.round - 1) * orderIds.length + qIdx,
    }
  }

  const meStats = statsById.get(me.id) ?? computeStats(me.id, missions, game.round)
  const meScore = game.mode === 'guess' ? me.total_points : meStats.score
  return {
    gameId: game.id,
    code: game.code,
    mode: game.mode,
    status: game.status,
    durationSeconds: game.duration_seconds,
    endsAt: game.ends_at,
    round: game.round,
    targetScore: game.target_score ?? null,
    me: { id: me.id, name: me.name, isHost: me.is_host, score: meScore },
    players: playerViews,
    customWords: customWordViews,
    myMission,
    incoming,
    feed,
    guess,
  }
}

// ---------------------------------------------------------------------------
// Štart a rematch
// ---------------------------------------------------------------------------

async function dealRing(
  gameId: string,
  players: Player[],
  round: number,
): Promise<void> {
  const ring = shuffle(players)
  const dealt = await fetchDealtSet(gameId)
  const customWords = await fetchCustomWordStrings(gameId)
  for (let i = 0; i < ring.length; i++) {
    const hunter = ring[i]
    const target = ring[(i + 1) % ring.length]
    await dealMission(gameId, hunter.id, target, round, dealt, customWords)
  }
}

export async function startGame(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru môže spustiť len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Hra už beží.')
  const players = await fetchPlayers(game.id)
  if (players.length < 2) throw new Error('Na hru treba aspoň 2 hráčov.')
  if (game.mode === 'guess') {
    await startGuessWord(game.id, players)
  } else {
    await dealRing(game.id, players, game.round)
  }
  const endsAt =
    game.duration_seconds != null
      ? new Date(Date.now() + game.duration_seconds * 1000).toISOString()
      : null
  const { error } = await supabase
    .from('games')
    .update({ status: 'playing', ends_at: endsAt })
    .eq('id', game.id)
  if (error) throw new Error('Hru sa nepodarilo spustiť.')
}

export async function rematch(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Novú hru môže spustiť len hostiteľ.')
  if (game.status !== 'finished') throw new Error('Nová hra sa dá spustiť až po skončení tejto.')
  const players = await fetchPlayers(game.id)
  if (players.length < 2) throw new Error('Na hru treba aspoň 2 hráčov.')
  const nextRound = game.round + 1
  if (game.mode === 'guess') {
    // Nový večer: starý stav aj rozdané hádacie slová preč, začína sa od slova č. 1.
    await supabase.from('guess_state').delete().eq('game_id', game.id)
    await supabase.from('dealt_words').delete().eq('game_id', game.id).like('word', 'g:%')
    await startGuessWord(game.id, players)
  } else {
    await dealRing(game.id, players, nextRound)
  }
  const endsAt =
    game.duration_seconds != null
      ? new Date(Date.now() + game.duration_seconds * 1000).toISOString()
      : null
  const { error } = await supabase
    .from('games')
    .update({ status: 'playing', round: nextRound, ends_at: endsAt })
    .eq('id', game.id)
  if (error) throw new Error('Novú hru sa nepodarilo spustiť.')
}

// ---------------------------------------------------------------------------
// Režim Hádaj slovo
// ---------------------------------------------------------------------------

async function fetchGuessState(gameId: string): Promise<GuessState | null> {
  const { data } = await supabase
    .from('guess_state')
    .select('*')
    .eq('game_id', gameId)
    .maybeSingle()
  return (data as GuessState | null) ?? null
}

/** Náhodné slovo z knižnice, bez opakovania v rámci hry (kľúč g:slovo). */
async function pickGuessWord(gameId: string): Promise<string> {
  const dealt = await fetchDealtSet(gameId)
  const unused = WORD_TRAPS.filter((w) => !dealt.has(`g:${w.toLowerCase()}`))
  let word: string
  if (unused.length === 0) {
    // Knižnica vyčerpaná (len hádacie slová) — pool ide odznova.
    await supabase.from('dealt_words').delete().eq('game_id', gameId).like('word', 'g:%')
    word = pickRandom(WORD_TRAPS)
  } else {
    word = pickRandom(unused)
  }
  const clean = word.toLowerCase()
  await supabase
    .from('dealt_words')
    .upsert({ game_id: gameId, word: `g:${clean}`, round: 1 }, { onConflict: 'game_id,word' })
  return clean
}

/** Spravodlivá rotácia opisujúcich (prvok E): najprv tí, čo opisovali
 *  najmenej; v rámci remíz náhodne; predchádzajúci opisujúci až ako
 *  posledná možnosť (aby sa neopakovala tá istá osoba hneď dvakrát). */
export function pickDescriber(
  players: Player[],
  counts: Record<string, number>,
  prevDescriberId?: string | null,
): Player {
  const min = Math.min(...players.map((p) => counts[p.id] ?? 0))
  let candidates = players.filter((p) => (counts[p.id] ?? 0) === min)
  const notPrev = candidates.filter((p) => p.id !== prevDescriberId)
  if (notPrev.length > 0) candidates = notPrev
  return pickRandom(candidates)
}

/** Začne nové slovo: opisujúci podľa spravodlivej rotácie (prvok E) + nové slovo. */
async function startGuessWord(gameId: string, players: Player[]): Promise<void> {
  if (players.length < 2) return
  const current = await fetchGuessState(gameId)
  const counts = (current?.describer_counts ?? {}) as Record<string, number>
  const describer = pickDescriber(players, counts, current?.describer_id)
  const nextCounts = { ...counts, [describer.id]: (counts[describer.id] ?? 0) + 1 }
  const word = await pickGuessWord(gameId)
  const nextWordNo = (current?.word_no ?? 0) + 1
  // Číslo slova = počet doteraz rozdaných hádacích slov (vrátane tohto).
  // Keď opisujúci odíde a stav zmizne (kaskáda), číslo takto pokračuje
  // namiesto návratu na 1. Po rematchi sa g: záznamy mažú, takže nový
  // večer začína od slova č. 1.
  const { count: dealtGuessCount } = await supabase
    .from('dealt_words')
    .select('word', { count: 'exact', head: true })
    .eq('game_id', gameId)
    .like('word', 'g:%')
  const wordNo = dealtGuessCount && dealtGuessCount > 0 ? dealtGuessCount : nextWordNo
  // Poradie otázok: hádajúci v náhodnom poradí, opisujúci sa nepýta.
  const questionOrder = shuffle(players.filter((p) => p.id !== describer.id).map((p) => p.id))
  const row = {
    game_id: gameId,
    describer_id: describer.id,
    word,
    word_no: wordNo,
    round: 1,
    status: 'guessing',
    buzzed_by: null,
    eliminated: [],
    swapped: false,
    question_order: questionOrder,
    question_idx: 0,
  }
  const first = await supabase
    .from('guess_state')
    .upsert({ ...row, describer_counts: nextCounts }, { onConflict: 'game_id' })
  if (first.error) {
    // Stĺpec describer_counts ešte nemusí existovať (migrácia 0008) —
    // hra musí fungovať aj bez neho, len bez spravodlivej rotácie.
    const retry = await supabase.from('guess_state').upsert(row, { onConflict: 'game_id' })
    if (retry.error) throw new Error('Slovo sa nepodarilo rozdať.')
    console.warn(
      'Hádaj slovo: stĺpec guess_state.describer_counts chýba (migrácia 0008) — rotácia opisujúcich je vypnutá.',
    )
  }
}

/** Pripočíta hráčovi body (režim Hádaj slovo zapisuje do players.total_points). */
async function addGuessPoints(playerId: string, points: number): Promise<void> {
  const { data } = await supabase.from('players').select('total_points').eq('id', playerId).single()
  const current = (data as { total_points?: number } | null)?.total_points ?? 0
  await supabase
    .from('players')
    .update({ total_points: current + points })
    .eq('id', playerId)
}

/** Hádajúci sa prihlási, že vie slovo — prvý stlačený hráč háda. */
export async function buzzToGuess(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.describer_id === me.id) throw new Error('Opisujúci neháda svoje vlastné slovo.')
  if (state.eliminated.includes(me.id)) throw new Error('Z tohto slova si už vypadol.')
  if (state.status !== 'guessing') throw new Error('Práve sa nedá hádať — skús to o chvíľu.')
  // Podmienený update: ak medzitým niekto stlačil skôr, update nič nezmení.
  const { data, error } = await supabase
    .from('guess_state')
    .update({ status: 'judging', buzzed_by: me.id })
    .eq('id', state.id)
    .eq('status', 'guessing')
    .select()
  if (error || !data || data.length === 0) {
    throw new Error('Prihlásenie sa nepodarilo — niekto bol rýchlejší.')
  }
}

/** Jadro posúdenia hádania — spoločné pre opisujúceho aj pre testovacieho
 *  bota (simulateBotJudge). Predpokladá, že stav je 'judging' a niekto sa prihlásil.
 *  Boduje sa len hádanie: bod získa len ten, kto slovo uhádne; opisujúci neboduje. */
async function applyGuessJudgement(
  game: Game,
  guesserId: string,
  correct: boolean,
): Promise<void> {
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  const players = await fetchPlayers(game.id)
  if (correct) {
    // Bod len hádajúcemu; slovo sa odhalí (stav 'done').
    await addGuessPoints(guesserId, 1)
    const { error } = await supabase
      .from('guess_state')
      .update({ status: 'done' })
      .eq('id', state.id)
    if (error) throw new Error('Posúdenie sa nepodarilo.')
    return
  }
  // Nesprávne: hádajúci vypadáva z tohto slova.
  const eliminated = [...state.eliminated, guesserId]
  const guessersLeft = players.filter(
    (p) => p.id !== state.describer_id && !eliminated.includes(p.id),
  )
  if (guessersLeft.length === 0) {
    // Vypadli všetci — nikto neboduje, slovo sa odhalí.
    const { error } = await supabase
      .from('guess_state')
      .update({ status: 'done', buzzed_by: null, eliminated })
      .eq('id', state.id)
    if (error) throw new Error('Posúdenie sa nepodarilo.')
    return
  }
  // Hádanie pokračuje pre zvyšných; kolo sa nemení — kolo je cyklus otázok
  // a posúva sa len tlačidlom „Ďalšia otázka" (nextQuestion).
  const { error } = await supabase
    .from('guess_state')
    .update({ status: 'guessing', buzzed_by: null, eliminated })
    .eq('id', state.id)
  if (error) throw new Error('Posúdenie sa nepodarilo.')
}

/** Opisujúci posúdi hádanie: správne = bod len hádajúcemu, nesprávne = vypadnutie.
 *  Slovo sa po posúdení neodhalí hneď novým slovom, ale stavom 'done' —
 *  stôl si ho pozrie a ďalšie slovo sa spustí samo po 10 sekundách. */
export async function judgeGuess(code: string, token: string, correct: boolean): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.describer_id !== me.id) throw new Error('Hádanie posudzuje len opisujúci.')
  if (state.status !== 'judging' || !state.buzzed_by) {
    throw new Error('Nikto sa práve neprihlásil na hádanie.')
  }
  await applyGuessJudgement(game, state.buzzed_by, correct)
}

/** Po odhalení slova sa ďalšie slovo spustí samo po 10 sekundách —
 *  volá ho opisujúci alebo hostiteľ (hostiteľ aj vtedy, keď opisuje bot).
 *  Ak niekto dosiahol cieľové skóre, hra sa namiesto nového slova ukončí. */
export async function nextGuessWord(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.describer_id !== me.id && !me.is_host) {
    throw new Error('Ďalšie slovo spúšťa opisujúci alebo hostiteľ.')
  }
  if (state.status !== 'done') throw new Error('Slovo ešte neskončilo.')
  const players = await fetchPlayers(game.id)
  const target = game.target_score ?? null
  if (target != null && players.some((p) => p.total_points >= target)) {
    // Cieľ dosiahnutý — hra sa ukončí namiesto nového slova.
    const { error } = await supabase
      .from('games')
      .update({ status: 'finished' })
      .eq('id', game.id)
    if (error) throw new Error('Hru sa nepodarilo ukončiť.')
    return
  }
  await startGuessWord(game.id, players)
}

/** Opisujúci vymení slovo, ktoré nepozná — raz za slovo, bez bodov.
 *  Staré slovo zostáva v dealt_words, takže sa v hre už nezopakuje. */
export async function swapGuessWord(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.describer_id !== me.id) throw new Error('Slovo môže vymeniť len opisujúci.')
  if (state.status !== 'guessing') throw new Error('Slovo sa dá vymeniť len počas hádania.')
  if (state.swapped) throw new Error('Slovo sa dá vymeniť len raz.')
  const players = await fetchPlayers(game.id)
  const word = await pickGuessWord(game.id)
  const questionOrder = shuffle(players.filter((p) => p.id !== me.id).map((p) => p.id))
  const { error } = await supabase
    .from('guess_state')
    .update({
      word,
      round: 1,
      eliminated: [],
      buzzed_by: null,
      status: 'guessing',
      swapped: true,
      question_order: questionOrder,
      question_idx: 0,
    })
    .eq('id', state.id)
  if (error) throw new Error('Slovo sa nepodarilo vymeniť.')
}

/** Vypočíta ďalší ukazovateľ poradia otázok (preskakuje vypadnutých).
 *  Vráti null, keď sa niet kam posunúť (všetci vypadnutí — to sa počas
 *  hádania nestane, vtedy je stav 'done'). */
function advanceQuestionPointer(state: GuessState): { question_idx: number; round: number } | null {
  const order = state.question_order ?? []
  if (order.length === 0) return null
  let idx = state.question_idx
  let round = state.round
  for (let step = 1; step <= order.length; step++) {
    const next = idx + step
    const candIdx = next % order.length
    if (!state.eliminated.includes(order[candIdx])) {
      idx = candIdx
      if (next >= order.length) round = state.round + 1
      return { question_idx: idx, round }
    }
  }
  return null
}

/** Spoločný posun poradia otázok (používajú nextQuestion aj simulateBotNextQuestion). */
async function advanceQuestionForState(state: GuessState, players: Player[]): Promise<void> {
  const order = [...(state.question_order ?? [])]
  // Staré rozohrané hry poradie ešte nemajú — postav ho nanovo.
  if (order.length === 0) {
    const fresh = shuffle(players.filter((p) => p.id !== state.describer_id).map((p) => p.id))
    const { error } = await supabase
      .from('guess_state')
      .update({ question_order: fresh, question_idx: 0 })
      .eq('id', state.id)
    if (error) throw new Error('Poradie sa nepodarilo nastaviť.')
    return
  }
  const next = advanceQuestionPointer(state)
  if (!next) return
  const { error } = await supabase.from('guess_state').update(next).eq('id', state.id)
  if (error) throw new Error('Poradie sa nepodarilo posunúť.')
}

/** Opisujúci posunie poradie otázok na ďalšieho hráča. Keď sa poradie
 *  otočí celé dokola, pripočíta sa kolo. Vypadnutí hráči sa preskakujú.
 *  Poradie je pomôcka, nie brána — pýtať a hádať sa dá vždy. */
export async function nextQuestion(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.describer_id !== me.id) throw new Error('Otázky posúva len opisujúci.')
  if (state.status !== 'guessing') throw new Error('Otázky sa posúvajú len počas hádania.')
  const players = await fetchPlayers(game.id)
  await advanceQuestionForState(state, players)
}

// ---------------------------------------------------------------------------
// Testovací hráči (boti) — LEN skúšobný draft režim Hádaj slovo
// ---------------------------------------------------------------------------
// Boti patria len do preview vetvy navrh-hadaj-slovo, aby si Daniel mohol
// režim vyskúšať aj sám. Živá hra na blizko.win je bez botov.

/** Host pridá do lobby testovacích hráčov (botov), celkom najviac 2. */
export async function addTestPlayers(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Testovacích hráčov môže pridať len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Testovacích hráčov ide pridať len pred štartom.')
  if (game.mode !== 'guess') throw new Error('Testovací hráči sú len pre režim Hádaj slovo.')
  const players = await fetchPlayers(game.id)
  const bots = players.filter((p) => p.is_bot)
  if (bots.length >= 2) throw new Error('Testovací hráči už sú v hre.')
  if (players.length + (2 - bots.length) > 12) throw new Error('Hra je plná (najviac 12 hráčov).')
  const existingNames = new Set(players.map((p) => p.name.toLowerCase()))
  let n = bots.length + 1
  for (let i = bots.length; i < 2; i++) {
    let botName = `Testovací kamarát ${n}`
    while (existingNames.has(botName.toLowerCase())) {
      n++
      botName = `Testovací kamarát ${n}`
    }
    n++
    existingNames.add(botName.toLowerCase())
    const { error } = await supabase.from('players').insert({
      game_id: game.id,
      name: botName,
      token: generateToken(),
      is_host: false,
      is_bot: true,
      active: true,
    })
    if (error) throw new Error('Testovacích hráčov sa nepodarilo pridať.')
  }
}

/** Test: náhodný bot-hádajúci sa prihlási, že vie slovo. Len host. */
export async function simulateBotBuzz(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Bota môže ovládať len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.status !== 'guessing') throw new Error('Práve sa nedá hádať.')
  const players = await fetchPlayers(game.id)
  const bots = players.filter(
    (p) => p.is_bot && p.id !== state.describer_id && !state.eliminated.includes(p.id),
  )
  if (bots.length === 0) throw new Error('Žiaden bot teraz nemôže hádať.')
  const bot = pickRandom(bots)
  const { data, error } = await supabase
    .from('guess_state')
    .update({ status: 'judging', buzzed_by: bot.id })
    .eq('id', state.id)
    .eq('status', 'guessing')
    .select()
  if (error || !data || data.length === 0) {
    throw new Error('Prihlásenie bota sa nepodarilo — niekto bol rýchlejší.')
  }
}

/** Test: bot-opisujúci posúdi hádanie (host klikne za neho). Len host. */
export async function simulateBotJudge(code: string, token: string, correct: boolean): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Bota môže ovládať len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.status !== 'judging' || !state.buzzed_by) {
    throw new Error('Nikto sa práve neprihlásil na hádanie.')
  }
  const players = await fetchPlayers(game.id)
  const describer = players.find((p) => p.id === state.describer_id)
  if (!describer?.is_bot) throw new Error('Opisujúci nie je bot — posúď to sám.')
  await applyGuessJudgement(game, state.buzzed_by, correct)
}

/** Test: host posunie poradie otázok za bota-opisujúceho. Len host. */
export async function simulateBotNextQuestion(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Bota môže ovládať len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.status !== 'guessing') throw new Error('Otázky sa posúvajú len počas hádania.')
  const players = await fetchPlayers(game.id)
  const describer = players.find((p) => p.id === state.describer_id)
  if (!describer?.is_bot) throw new Error('Opisujúci nie je bot — posuň otázku sám.')
  await advanceQuestionForState(state, players)
}

// ---------------------------------------------------------------------------
// Misie: claim / withdraw / give up / respond
// ---------------------------------------------------------------------------

async function myCurrentMission(gameId: string, meId: string): Promise<Mission | null> {
  const { data } = await supabase
    .from('missions')
    .select('*')
    .eq('game_id', gameId)
    .eq('hunter_id', meId)
    .in('status', ['active', 'pending'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return (data as Mission | null) ?? null
}

/** Nová misia pre lovca po splnení/vzdaní — náhodný iný hráč. */
async function dealNextMission(gameId: string, hunter: Player, round: number): Promise<void> {
  const players = await fetchPlayers(gameId)
  if (players.length < 2) return
  const target = randomOtherPlayer(players, hunter.id)
  if (!target) return
  const dealt = await fetchDealtSet(gameId)
  const customWords = await fetchCustomWordStrings(gameId)
  await dealMission(gameId, hunter.id, target, round, dealt, customWords)
}

export async function claimMission(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const mission = await myCurrentMission(game.id, me.id)
  if (!mission || mission.status !== 'active') {
    throw new Error('Nemáš aktívnu úlohu na nahlásenie.')
  }
  const { error } = await supabase
    .from('missions')
    .update({ status: 'pending' })
    .eq('id', mission.id)
  if (error) throw new Error('Nahlásenie sa nepodarilo.')
}

export async function withdrawClaim(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const mission = await myCurrentMission(game.id, me.id)
  if (!mission || mission.status !== 'pending') {
    throw new Error('Nemáš čakajúcu žiadosť o potvrdenie.')
  }
  const { error } = await supabase
    .from('missions')
    .update({ status: 'active' })
    .eq('id', mission.id)
  if (error) throw new Error('Stiahnutie žiadosti sa nepodarilo.')
}

export async function giveUpMission(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const mission = await myCurrentMission(game.id, me.id)
  if (!mission) throw new Error('Nemáš úlohu, ktorej by si sa mohol vzdať.')
  const { error } = await supabase
    .from('missions')
    .update({ status: 'given_up', completed_at: new Date().toISOString() })
    .eq('id', mission.id)
  if (error) throw new Error('Vzdanie sa nepodarilo.')
  // Cieľ dostane +1 bod (počíta sa z misií) a lovec novú misiu.
  await dealNextMission(game.id, me, game.round)
}

async function resolveClaim(
  missionId: string,
  confirm: boolean,
  game: Game,
): Promise<void> {
  if (confirm) {
    const { data: mission } = await supabase
      .from('missions')
      .select('*')
      .eq('id', missionId)
      .single()
    if (!mission) throw new Error('Táto žiadosť už nie je aktuálna.')
    const { error } = await supabase
      .from('missions')
      .update({ status: 'done', completed_at: new Date().toISOString() })
      .eq('id', missionId)
    if (error) throw new Error('Potvrdenie sa nepodarilo.')
    const hunter = (await supabase
      .from('players')
      .select('*')
      .eq('id', (mission as Mission).hunter_id)
      .single()).data as Player | null
    if (hunter) await dealNextMission(game.id, hunter, game.round)
  } else {
    const { error } = await supabase
      .from('missions')
      .update({ status: 'active' })
      .eq('id', missionId)
    if (error) throw new Error('Odmietnutie sa nepodarilo.')
  }
}

export async function respondClaim(
  code: string,
  token: string,
  missionId: string,
  confirm: boolean,
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const { data } = await supabase.from('missions').select('*').eq('id', missionId).maybeSingle()
  const mission = (data as Mission | null) ?? null
  if (!mission || mission.game_id !== game.id || mission.status !== 'pending' || mission.target_id !== me.id) {
    throw new Error('Táto žiadosť už nie je aktuálna.')
  }
  await resolveClaim(missionId, confirm, game)
}

// ---------------------------------------------------------------------------
// Reakcie, koniec hry, odchod, vlastné slová
// ---------------------------------------------------------------------------

export async function addReaction(
  code: string,
  token: string,
  missionId: string,
  emoji: string,
): Promise<void> {
  if (!(REACTION_EMOJIS as readonly string[]).includes(emoji)) {
    throw new Error('Na toto nachytanie sa už nedá reagovať.')
  }
  // addReaction zámerne nevolá exspiráciu (reakcie fungujú aj po konci).
  const game = await fetchGame(code)
  const me = await fetchMe(game.id, token)
  const { data } = await supabase.from('missions').select('*').eq('id', missionId).maybeSingle()
  const mission = (data as Mission | null) ?? null
  if (!mission || mission.game_id !== game.id || (mission.status !== 'done' && mission.status !== 'given_up')) {
    throw new Error('Na toto nachytanie sa už nedá reagovať.')
  }
  const { data: existing } = await supabase
    .from('reactions')
    .select('*')
    .eq('mission_id', missionId)
    .eq('player_id', me.id)
    .maybeSingle()
  if (existing) {
    await supabase.from('reactions').delete().eq('id', (existing as { id: string }).id)
    // Ťuknutie na to isté emoji = zrušenie reakcie.
    if ((existing as { emoji: string }).emoji === emoji) return
  }
  const { error } = await supabase
    .from('reactions')
    .insert({ mission_id: missionId, player_id: me.id, emoji })
  if (error) throw new Error('Reakciu sa nepodarilo pridať.')
}

export async function endGame(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru môže ukončiť len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const { error } = await supabase
    .from('games')
    .update({ status: 'finished' })
    .eq('id', game.id)
  if (error) throw new Error('Hru sa nepodarilo ukončiť.')
}

/** Spoločná logika odchodu/kicku (SPEC 11.4). */
async function removePlayerFromGame(game: Game, player: Player): Promise<void> {
  const players = await fetchPlayers(game.id)
  const missions = await fetchMissions(game.id)
  // Lovci, ktorí mali na odchádzajúceho active/pending misiu, dostanú novú.
  const affectedHunterIds = [...new Set(
    missions
      .filter((m) => m.target_id === player.id && (m.status === 'active' || m.status === 'pending'))
      .map((m) => m.hunter_id),
  )]
  const remaining = players.filter((p) => p.id !== player.id)

  // Misie hráča (ako lovca aj cieľa) + reakcie na ne (kaskáda) + jeho reakcie
  // + ním pridané vlastné slová sa mažú.
  await supabase.from('missions').delete().eq('game_id', game.id).eq('hunter_id', player.id)
  await supabase.from('missions').delete().eq('game_id', game.id).eq('target_id', player.id)
  await supabase.from('reactions').delete().eq('player_id', player.id)
  await supabase.from('custom_words').delete().eq('game_id', game.id).eq('added_by', player.id)
  await supabase.from('players').delete().eq('id', player.id)

  if (remaining.length === 0) {
    // Nikto nezostal — hra sa úplne vymaže.
    await supabase.from('games').delete().eq('id', game.id)
    return
  }

  if (player.is_host) {
    const nextHost = remaining[0]
    await supabase.from('players').update({ is_host: true }).eq('id', nextHost.id)
    await supabase.from('games').update({ host_player_id: nextHost.id }).eq('id', game.id)
  }

  if (game.status === 'playing') {
    if (remaining.length < 2) {
      await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
      return
    }
    if (game.mode === 'guess') {
      const gs = await fetchGuessState(game.id)
      if (!gs) {
        // Opisujúci odišiel — jeho riadok zmazala kaskáda; nové slovo pre zvyšok.
        await startGuessWord(game.id, remaining)
        return
      }
      const updates: {
        status?: 'guessing'
        buzzed_by?: null
        eliminated?: string[]
        question_order?: string[]
        question_idx?: number
      } = {}
      if (gs.buzzed_by === player.id && gs.status === 'judging') {
        // Hádajúci, ktorý sa prihlásil, odišiel — hádanie sa znova otvorí.
        updates.status = 'guessing'
        updates.buzzed_by = null
      }
      if (gs.eliminated.includes(player.id)) {
        updates.eliminated = gs.eliminated.filter((id) => id !== player.id)
      }
      // Odchádzajúci vypadne aj z poradia otázok; ukazovateľ sa posunie,
      // aby neukazoval mimo poľa ani na hráča, ktorý už nie je pri stole.
      const order = gs.question_order ?? []
      if (order.includes(player.id)) {
        const filtered = order.filter((id) => id !== player.id)
        const removedIdx = order.indexOf(player.id)
        let qIdx = gs.question_idx
        if (removedIdx < qIdx) qIdx -= 1
        qIdx = filtered.length > 0 ? Math.max(0, Math.min(qIdx, filtered.length - 1)) : 0
        updates.question_order = filtered
        updates.question_idx = qIdx
      }
      if (Object.keys(updates).length > 0) {
        await supabase.from('guess_state').update(updates).eq('id', gs.id)
      }
      return
    }
    const dealt = await fetchDealtSet(game.id)
    const customWords = await fetchCustomWordStrings(game.id)
    for (const hunterId of affectedHunterIds) {
      const hunter = remaining.find((p) => p.id === hunterId)
      if (!hunter) continue
      const target = randomOtherPlayer(remaining, hunter.id)
      if (!target) continue
      await dealMission(game.id, hunter.id, target, game.round, dealt, customWords)
    }
  }
}

export async function leaveGame(code: string, token: string): Promise<void> {
  const game = await fetchGame(code)
  const me = await fetchMe(game.id, token)
  await removePlayerFromGame(game, me)
  clearSession()
}

export async function kickPlayer(code: string, token: string, playerId: string): Promise<void> {
  const { game, me } = await loadGame(code, token, false)
  if (!me.is_host) throw new Error('Hráčov môže vyhadzovať len hostiteľ.')
  if (playerId === me.id) throw new Error('Seba vyhodiť nemôžeš — použi tlačidlo Odísť.')
  const players = await fetchPlayers(game.id)
  const target = players.find((p) => p.id === playerId)
  if (!target) throw new Error('Tento hráč už v hre nie je.')
  await removePlayerFromGame(game, target)
}

export async function addCustomWord(code: string, token: string, word: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status === 'finished') {
    throw new Error('Hra už skončila — slová sa pridávajú pred hrou alebo počas nej.')
  }
  const clean = word.trim().replace(/\s+/g, ' ')
  if (clean.length < 2) throw new Error('Slovo musí mať aspoň 2 znaky.')
  if (clean.length > 24) throw new Error('Slovo môže obsahovať len písmená, medzery a spojovníky.')
  if (!/^[\p{L}][\p{L}\s'-]*$/u.test(clean)) {
    throw new Error('Slovo môže obsahovať len písmená, medzery a spojovníky.')
  }
  if (WORD_TRAP_SET.has(clean.toLowerCase())) {
    throw new Error('Toto slovo už v knižnici úloh je — vyber iné.')
  }
  const existing = await fetchCustomWordStrings(game.id)
  if (existing.some((w) => w.toLowerCase() === clean.toLowerCase())) {
    throw new Error('Toto slovo už vaša partia pridala.')
  }
  if (existing.length >= 50) {
    throw new Error('Vaša partia už pridala 50 vlastných slov — to na večer stačí.')
  }
  const { error } = await supabase
    .from('custom_words')
    .insert({ game_id: game.id, word: clean, added_by: me.id })
  if (error) throw new Error('Slovo sa nepodarilo pridať.')
}

// ---------------------------------------------------------------------------
// Realtime
// ---------------------------------------------------------------------------

/** Prihlási odber zmien hry; vráti funkciu na odhlásenie. */
export function subscribeToGame(gameId: string, onChange: () => void): () => void {
  const channel = supabase
    .channel(`blizko-${gameId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'games', filter: `id=eq.${gameId}` },
      onChange,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'players', filter: `game_id=eq.${gameId}` },
      onChange,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'missions', filter: `game_id=eq.${gameId}` },
      onChange,
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, onChange)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'custom_words', filter: `game_id=eq.${gameId}` },
      onChange,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'guess_state', filter: `game_id=eq.${gameId}` },
      onChange,
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
