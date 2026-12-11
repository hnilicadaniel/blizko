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
import { CHAMELEON_WORDS, CHAMELEON_CATEGORY_LABELS, type ChameleonCategory } from '../data/chameleonWords'
import { TIEBREAK_QUESTIONS } from './tiebreakQuestions'
import { KRESLI_WORDS, kresliWordDifficulty, type KresliCategory } from '../data/kresliWords'
import {
  generateHadajKtoRoster,
  HADAJKTO_THEME_LABELS,
  type HadajKtoCharacter,
  type HadajKtoTheme,
} from '../data/hadajKtoCharacters'

export { HADAJKTO_THEME_LABELS }
export type { HadajKtoCharacter, HadajKtoTheme }

export { REACTION_EMOJIS }
export type { GameMode } from './supabase'

/** Maximálny počet hráčov v jednej hre (od 10. 12. 2026: 10, predtým 12). */
export const MAX_PLAYERS = 10

/** Časový limit na jednu vedomostnú otázku v rozstrele (sekundy). */
export const TIEBREAK_QUIZ_SECONDS = 20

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

export interface ArchiveGalleryItem {
  word: string
  drawerName: string
  winnerName: string | null
  strokes: KresliStroke[] | null
}

export interface ArchiveEntry {
  id: string
  code: string
  at: string
  round: number
  winners: string[]
  players: ArchivePlayer[]
  /** Galéria kresieb Čmáranice (F3) — len lokálne, môže chýbať. */
  gallery?: ArchiveGalleryItem[]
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
    // Galéria kresieb môže prekročiť kvótu localStorage — ulož aspoň
    // výsledky bez kresieb, archív nesmie pokaziť hru.
    try {
      const slim = entries.slice(0, 20).map((e) => ({ ...e, gallery: undefined }))
      localStorage.setItem(ARCHIVE_KEY, JSON.stringify(slim))
    } catch {
      /* archív sa potichu preskočí */
    }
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
  catches: number
  caught: number
  giveUps: number
  totalPoints: number
  totalCatches: number
  totalCaught: number
  totalGiveUps: number
  /** Séria 🔥 v režime Hádaj slovo (0 v klasike a bez migrácie 0011). */
  streak: number
  /** Odtlačok session tokenu (K5): zmení sa pri návrate hráča kódom+menom,
   *  aby ostatní videli toast „X sa vrátil do hry". Token samotný sa neposiela. */
  returnStamp: number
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
  /** Kategória (len v Chameleónovi; inde null). */
  category: string | null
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
  /** Opisujúci už raz vymenil toto slovo. */
  swapped: boolean
  /** Výmena slova je povolená len na začiatku slova (B1): pred prvým
   *  posunom otázky a pred vypadnutím kohokoľvek. */
  swapAllowed: boolean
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
  canSwap: boolean
  incoming: IncomingView[]
  feed: FeedItem[]
  /** Nedokončené (aktívne/čakajúce) úlohy aktuálneho kola — len na finále
   *  klasiky (B5), inak prázdne. */
  unfinished: { id: string; hunterName: string; targetName: string; text: string; status: string }[]
  /** Rozstrel pri remíze — null, keď hra neskončila remízou. */
  tiebreak: TiebreakView | null
  guess: GuessView | null
  /** Pohľad na režim Chameleón — null mimo chameleónovej hry. */
  chameleon: ChameleonView | null
  /** Pohľad na režim Čmáranica — null mimo kresliacej hry / bez migrácie 0013. */
  kresli: KresliView | null
  /** Pohľad na režim Hádaj kto — null mimo duelu / bez migrácie 0014. */
  hadajkto: HadajKtoView | null
}

/** Fázy chameleónového kola. */
export type ChameleonPhase = 'lobby' | 'clues' | 'voting' | 'accused' | 'reveal' | 'finished'

/** Obtiažnosť slov v Chameleónovi (F11): Ľahké = krátke slová, Mix = celá
 *  knižnica, Ťažké = dlhé slová. Dĺžka podľa difficultyForWord. */
export type ChameleonDifficulty = 'lahke' | 'mix' | 'tazke'

/** Stav chameleónovej hry v games.chameleon_state (JSONB, migrácia 0012). */
export interface ChameleonState {
  version: number
  phase: ChameleonPhase
  /** Id chameleónov aktuálneho kola. */
  chameleonIds: string[]
  word: string
  category: ChameleonCategory | ''
  /** Poradie nápoved (id hráčov) a index toho, kto je na rade. */
  clueOrder: string[]
  clueIdx: number
  /** Kolo nápoved v rámci kola hry (1 = prvé, 2 = po remíze). */
  clueRound: number
  /** Hlasy aktuálneho hlasovania: voterId -> targetId. */
  votes: Record<string, string>
  /** Kto v ktoromkoľvek hlasovaní kola hlasoval za chameleóna (na body). */
  votedForChameleon: Record<string, boolean>
  /** Číslo kola hry (1, 2, …). */
  round: number
  /** Spravodlivá rotácia (R7 B): koľkokrát bol hráč chameleónom. */
  chameleonCounts: Record<string, number>
  /** Koľko kôl hráč prežil ako neodhalený chameleón (D12: najlepší chameleón). */
  survivedRounds: Record<string, number>
  difficulty: ChameleonDifficulty
  chameleonCount: number
  /** Chytení chameleóni aktuálneho kola (pri dvoch chameleónoch). */
  caughtIds: string[]
  /** Obvinený hráč v aktuálnom kole. */
  accusedId: string | null
  /** Výsledok pokusu obvineného uhádnuť slovo. */
  guessResult: 'guessed' | 'missed' | null
  /** Vyhrali kolo chameleóni? (null, kým kolo neskončilo) */
  chameleonWon: boolean | null
  /** Body udelené na konci posledného kola: playerId -> body. */
  lastPoints: Record<string, number>
}

/** Klientsky pohľad na Chameleóna — slovo vidia len ne-chameleóni
 *  (v 'reveal'/'finished' všetci); mená chameleónov tiež až po odhalení. */
export interface ChameleonView {
  phase: ChameleonPhase
  round: number
  category: string | null
  categoryLabel: string | null
  /** Tajné slovo — len pre ne-chameleónov (v 'reveal'/'finished' pre všetkých). */
  word: string | null
  isChameleon: boolean
  chameleonCount: number
  difficulty: ChameleonDifficulty
  clueOrderNames: string[]
  clueIdx: number
  clueTurnName: string | null
  clueRound: number
  votedCount: number
  votersCount: number
  iVoted: boolean
  /** Chytený chameleón — v druhom hlasovaní už nehlasuje (UI mu skryje tlačidlá). */
  iAmCaught: boolean
  accusedName: string | null
  accusedIsMe: boolean
  guessResult: 'guessed' | 'missed' | null
  caughtNames: string[]
  /** Mená chameleónov — len v 'reveal'/'finished'. */
  chameleonNames: string[]
  chameleonWon: boolean | null
  /** Body z posledného kola: meno -> body (len v 'reveal'). */
  lastPoints: { name: string; points: number }[]
  /** Najlepší chameleón večera (D12) — najviac prežitých kôl. */
  bestSurvivorName: string | null
  bestSurvivorRounds: number
}


/** Fázy kola Čmáranice. */
export type KresliPhase = 'lobby' | 'picking' | 'drawing' | 'reveal' | 'finished'

/** Úroveň nápovedy (R7 + poznámka Daniela): žiadna / kategória + počet
 *  písmen (predvolená podľa návrhu) / navyše prvé písmeno v polovici času. */
export type KresliHintLevel = 'none' | 'category' | 'letters'

/** Ťah kresby: farba (hex), hrúbka (normalizovaná na šírku plátna 0–1000)
 *  a body [x0,y0,x1,y1,…] v súradniciach 0–1000. Guma = ťah bielou. */
export interface KresliStroke {
  c: string
  w: number
  p: number[]
}

export interface KresliChoice {
  word: string
  category: string
  points: number
}

export interface KresliGalleryEntry {
  round: number
  word: string
  category: string
  drawerId: string
  winnerId: string | null
  points: number
  /** Za koľko sekúnd sa uhádlo (null = neuhádnuté). */
  seconds: number | null
  /** Ťahy po skončení kola (galéria F3); null, kým ich kresliaci nenahrá. */
  strokes: KresliStroke[] | null
}

/** Stav hry Čmáranica v games.kresli_state (JSONB, migrácia 0013). */
export interface KresliState {
  version: number
  phase: KresliPhase
  round: number
  /** Poradové číslo rozdania kola — mení sa aj pri anulovaní kola
   *  s rovnakým číslom, aby klienti vyčistili plátno. */
  roundSeq: number
  drawerId: string | null
  /** Spravodlivá rotácia (R9 A): koľkokrát hráč kreslil. */
  drawerCounts: Record<string, number>
  prevDrawerId: string | null
  // Nastavenia z lobby (hostiteľ):
  roundSeconds: number
  difficulty: ChameleonDifficulty
  hintLevel: KresliHintLevel
  teamsEnabled: boolean
  /** Tímy (F8): playerId -> 0 | 1; prázdne bez tímov. */
  teamOf: Record<string, number>
  teamScores: [number, number]
  lastDrawerTeam: number | null
  /** Ponuka troch slov — TAJNÁ, vidí ju len kresliaci. */
  choices: KresliChoice[] | null
  /** Tajné slovo — len kresliaci (v reveal/finished všetci). */
  word: string | null
  category: string | null
  points: number
  pickEndsAt: string | null
  startedAt: string | null
  endsAt: string | null
  /** Zákaz tipovania po nesprávnom tipe (R5 A): playerId -> ISO čas konca. */
  lockouts: Record<string, string>
  /** Nesprávne tipy aktuálneho kola (zobrazujú sa partii). */
  guesses: { playerId: string; text: string; at: string }[]
  winnerId: string | null
  lastPoints: Record<string, number>
  lastSeconds: number | null
  /** Rozhodujúce kolo pri remíze na cieli (F9 C) — kreslia/hádajú len remizujúci. */
  decisive: boolean
  tiedIds: string[]
  gallery: KresliGalleryEntry[]
  /** Štatistiky finále (F6). */
  fastest: { playerId: string; seconds: number; word: string } | null
  drawerWins: Record<string, number>
}

export interface KresliGalleryView {
  round: number
  word: string
  drawerName: string
  winnerName: string | null
  points: number
  seconds: number | null
  strokes: KresliStroke[] | null
}

/** Klientsky pohľad na Čmáranicu — slovo aj ponuku vidí len kresliaci
 *  (v reveal/finished všetci); hádajúci dostanú len nápovedu podľa
 *  nastavenej úrovne. */
export interface KresliView {
  phase: KresliPhase
  round: number
  roundSeq: number
  drawerName: string | null
  isDrawer: boolean
  /** Smiem v tomto kole hádať? (nie kresliaci; v tímoch len tím kresliaceho;
   *  v rozhodujúcom kole len remizujúci) */
  canGuess: boolean
  roundSeconds: number
  difficulty: ChameleonDifficulty
  hintLevel: KresliHintLevel
  teamsEnabled: boolean
  /** Môj tím 0/1 (null bez tímov). */
  myTeam: number | null
  drawerTeam: number | null
  teamScores: [number, number]
  teamMembers: [string[], string[]]
  /** Ponuka troch slov — len kresliaci vo fáze picking. */
  choices: KresliChoice[] | null
  /** Tajné slovo — len kresliaci, v reveal/finished všetci. */
  word: string | null
  categoryLabel: string | null
  /** Počet písmen ako podčiarknutia (podľa úrovne nápovedy), inak null. */
  wordLength: number | null
  /** Prvé písmeno — len úroveň 'letters' a až v polovici času. */
  firstLetter: string | null
  points: number
  pickEndsAt: string | null
  startedAt: string | null
  endsAt: string | null
  /** Kedy mi skončí zákaz tipovania (null = môžem tipovať). */
  lockoutUntil: string | null
  lockedNames: string[]
  guesses: { name: string; text: string }[]
  winnerName: string | null
  lastPoints: { name: string; points: number }[]
  lastSeconds: number | null
  decisive: boolean
  tiedNames: string[]
  gallery: KresliGalleryView[]
  /** Kresliaci má po kole nahrať ťahy do galérie (chýbajú). */
  strokesMissing: boolean
  fastest: { name: string; seconds: number; word: string } | null
  bestDrawer: { name: string; count: number } | null
}

/** Fázy duelu Hádaj kto. */
export type HadajKtoPhase = 'lobby' | 'picking' | 'playing' | 'reveal' | 'finished'

export interface HadajKtoRoundRecord {
  round: number
  winnerId: string
  loserId: string
  /** Otázky položené v kole (interné — v UI až vo finále, F4 B). */
  questions: Record<string, number>
  /** Výhra správnym hádaním (true) alebo nesprávnym hádaním súpera (false);
   *  null pri výhre odchodom súpera (R10 B). */
  correctGuess: boolean | null
  points: number
}

/** Stav hry Hádaj kto v games.hadajkto_state (JSONB, migrácia 0014). */
export interface HadajKtoState {
  version: number
  phase: HadajKtoPhase
  /** Tematická sada postáv (F1 C) — hostiteľ vyberá v lobby. */
  theme: HadajKtoTheme
  round: number
  /** Poradové číslo rozdania kola — mení sa aj pri novom kole s rovnakým
   *  číslom, aby klienti vyčistili sklopenú dosku a poradie tvárí. */
  roundSeq: number
  /** Zostava 24 postáv aktuálneho kola (F1 B) — tá istá pre oboch hráčov. */
  roster: HadajKtoCharacter[]
  /** Seed generovania zostavy (uložený pre reprodukovateľnosť). */
  seed: string
  /** Tajné výbery: playerId -> id postavy. Súperov výber sa do klientského
   *  pohľadu dostane až v reveal/finished (hadajKtoView). */
  picks: Record<string, string | null>
  /** Kto začínal aktuálne kolo (R7 A: prvé náhodne, ďalšie porazený). */
  starterId: string | null
  turnPlayerId: string | null
  /** Otázky aktuálneho kola na hráča — interne pre bonus R8 a štatistiky,
   *  v UI skryté až do finále (F4 B). */
  questionCounts: Record<string, number>
  lastGuess: { byPlayerId: string; characterId: string; correct: boolean } | null
  roundWinnerId: string | null
  /** Body z posledného kola: playerId -> body (1, prípadne 2 s bonusom R8). */
  lastPoints: Record<string, number>
  history: HadajKtoRoundRecord[]
  /** Posledná emoji reakcia (F11 A) — seq rastie s každou reakciou. */
  reaction: { byPlayerId: string; emoji: string; seq: number } | null
  /** Víťaz zápasu; null, kým zápas beží alebo skončil bez víťaza (R10 B). */
  matchWinnerId: string | null
  /** Zápas ukončil explicitný odchod — zostávajúci vyhral len kolo (R10 B). */
  endedByLeave: boolean
  leftPlayerId: string | null
}

/** Klientsky pohľad na Hádaj kto — vlastný výber vidí len vlastník,
 *  súperov až v reveal/finished; počty otázok až vo finále (F4 B). */
export interface HadajKtoView {
  phase: HadajKtoPhase
  theme: HadajKtoTheme
  round: number
  roundSeq: number
  roster: HadajKtoCharacter[]
  /** Moja tajná postava (id), null pred výberom. */
  myPickId: string | null
  /** Súper si už vybral (bez toho, koho). */
  opponentPicked: boolean
  opponentName: string | null
  /** Súperova postava (id) — len v reveal/finished. */
  opponentPickId: string | null
  /** Moja postava pri odhalení je myPickId; mená hráčov oboch postáv: */
  myName: string
  turnName: string | null
  isMyTurn: boolean
  starterName: string | null
  lastGuess: { byName: string; characterId: string; correct: boolean } | null
  roundWinnerName: string | null
  iWonRound: boolean | null
  lastPoints: { name: string; points: number }[]
  reaction: { byName: string; emoji: string; seq: number; mine: boolean } | null
  matchWinnerName: string | null
  iWonMatch: boolean | null
  endedByLeave: boolean
  leftName: string | null
  /** Štatistiky zápasu (F8 A) — len vo finále, inak null. */
  stats: {
    rounds: number
    avgQuestionsPerRound: number
    avgQuestions: { name: string; avg: number }[]
    fastestRound: { round: number; winnerName: string; questions: number } | null
  } | null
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

/** Všetci hráči vrátane odídených (active=false) — len na zobrazenie mien
 *  v histórii večera (K2). Do poradia ani hry odídení nepatria (E3). */
async function fetchAllPlayers(gameId: string): Promise<Player[]> {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('game_id', gameId)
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

/** Lazy exspirácia časomiery: playing + koniec v minulosti → finished.
 *  Pri remíze na prvom mieste sa namiesto obyčajného konca spustí rozstrel. */
async function expireIfNeeded(g: Game): Promise<Game> {
  if (g.status === 'playing' && g.ends_at && Date.now() >= Date.parse(g.ends_at)) {
    try {
      const [players, missions] = await Promise.all([fetchPlayers(g.id), fetchMissions(g.id)])
      if (await tryStartTiebreak(g, players, missions)) {
        const { data } = await supabase.from('games').select('*').eq('id', g.id).single()
        if (data) return data as Game
        return { ...g, status: 'finished' }
      }
    } catch {
      // Rozstrel sa nepodaril — hra sa aj tak ukončí ako doteraz.
    }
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

/** Náhodný iný hráč okrem predchádzajúceho cieľa lovca (návrh č. 7):
 *  tá istá dvojica sa nesmie opakovať dvakrát po sebe. Keď iný hráč
 *  nezostane (napr. pri 2 hráčoch), berie sa jediný iný hráč. */
function randomOtherPlayerNoRepeat(
  players: Player[],
  excludeId: string,
  prevTargetId: string | null,
): Player | null {
  const others = players.filter((p) => p.id !== excludeId)
  if (others.length === 0) return null
  const fresh = prevTargetId ? others.filter((p) => p.id !== prevTargetId) : others
  return pickRandom(fresh.length > 0 ? fresh : others)
}

/** Cieľ bezprostredne predchádzajúcej misie lovca (najnovšia misia
 *  podľa vytvorenia) — null, keď lovec ešte žiadnu misiu nemal. */
async function latestMissionTargetId(gameId: string, hunterId: string): Promise<string | null> {
  const { data } = await supabase
    .from('missions')
    .select('target_id')
    .eq('game_id', gameId)
    .eq('hunter_id', hunterId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return (data as { target_id?: string } | null)?.target_id ?? null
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

/** Dnešný dátum v Europe/Bratislava ako YYYY-MM-DD (kľúč denného počítadla). */
function bratislavaDayString(now = new Date()): string {
  const dtf = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bratislava',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return dtf.format(now)
}

/**
 * Pripočíta odohrané hry/hráčov do denného počítadla. Počítadlo prežije
 * vymazanie hry (keď poslední hráči odídu), takže štatistiky už neklesajú.
 * Nikdy nevyhodí chybu — štatistika nesmie pokaziť vytvorenie hry ani pripojenie.
 */
async function bumpDailyStats(games: number, players: number): Promise<void> {
  try {
    await supabase.rpc('increment_daily_stats', {
      p_day: bratislavaDayString(),
      p_games: games,
      p_players: players,
    })
  } catch {
    // Štatistika je len doplnok — ticho ignorovať.
  }
}

export interface TodayStats {
  games: number
  players: number
}

/** Koľko partií a hráčov dnes už hralo — len súčty, bez mien a kódov. */
export async function getTodayStats(): Promise<TodayStats | null> {
  try {
    // Najprv denné počítadlo — prežije aj vymazanie hry po odchode hráčov.
    const day = bratislavaDayString()
    const { data, error } = await supabase
      .from('daily_stats')
      .select('games, players')
      .eq('day', day)
      .maybeSingle()
    if (!error && data) return { games: data.games, players: data.players }
    // Záloha (kým nie je migrácia 0004 nasadená): počítanie riadkov v DB.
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
        // Hádaj kto je bez časomiery (R9 A) bez ohľadu na vstup.
        duration_seconds: mode === 'hadajkto' ? null : durationSeconds,
        ends_at: null,
        round: 1,
        // Cieľové skóre platí pre režim Hádaj slovo a Chameleón; klasika ho ignoruje.
        // Normalizácia (B2): „Bez cieľa" (null) patrí len do Hádaj slovo —
        // Chameleón bez cieľa by nikdy neskončil finále, dostane predvolených 10.
        // Hodnoty mimo ponuky režimu (napr. 20 v Hádaj slovo) sa tiež vrátia na 10.
        target_score:
          mode === 'chameleon'
            ? targetScore != null && [5, 10, 15, 20].includes(targetScore)
              ? targetScore
              : 10
            : mode === 'guess'
              ? targetScore === null || [5, 10, 15].includes(targetScore)
                ? targetScore
                : 10
              : mode === 'kresli' || mode === 'hadajkto'
                ? targetScore != null && [5, 10, 15].includes(targetScore)
                  ? targetScore
                  : 10
                : null,
        // Chameleón: stav sa zapíše hneď pri vytvorení (fáza 'lobby'), aby
        // lobby zobrazila nastavenia (obtiažnosť, cieľ, počet chameleónov)
        // a nesvietilo falošné varovanie o chýbajúcej migrácii.
        ...(mode === 'chameleon' ? { chameleon_state: emptyChameleonState() } : {}),
        // Čmáranica: stav sa zapíše hneď pri vytvorení (fáza 'lobby'),
        // aby lobby zobrazila nastavenia — poučenie z Chameleóna.
        ...(mode === 'kresli' ? { kresli_state: emptyKresliState() } : {}),
        // Hádaj kto: stav sa zapíše hneď pri vytvorení (fáza 'lobby'),
        // aby lobby zobrazila nastavenia (cieľ, tematická sada).
        ...(mode === 'hadajkto' ? { hadajkto_state: emptyHadajKtoState() } : {}),
      })
      .select()
      .single()
    if (!error && data) {
      game = data as Game
      break
    }
    // Kolízia kódu (unique) → skús znova; iná chyba → koniec.
    if (error && (error as { code?: string }).code !== '23505') {
      // Chameleón bez migrácie 0012: CHECK na games.mode odmietne hodnotu
      // 'chameleon' (23514), alebo stĺpec chameleon_state neexistuje
      // (42703 / PGRST204) — zrozumiteľná hláška namiesto všeobecnej.
      if (
        mode === 'chameleon' &&
        ((error as { code?: string }).code === '23514' || isMissingChameleonColumn(error))
      ) {
        throw new Error(CHAMELEON_MISSING_MIGRATION_MSG)
      }
      // Čmáranica bez migrácie 0013: CHECK na games.mode odmietne hodnotu
      // 'kresli' (23514), alebo stĺpec kresli_state neexistuje
      // (42703 / PGRST204) — zrozumiteľná hláška, ostatné režimy bežia ďalej.
      if (
        mode === 'kresli' &&
        ((error as { code?: string }).code === '23514' || isMissingKresliColumn(error))
      ) {
        throw new Error(KRESLI_MISSING_MIGRATION_MSG)
      }
      // Hádaj kto bez migrácie 0014: CHECK na games.mode odmietne hodnotu
      // 'hadajkto' (23514), alebo stĺpec hadajkto_state neexistuje
      // (42703 / PGRST204) — zrozumiteľná hláška, ostatné režimy bežia ďalej.
      if (
        mode === 'hadajkto' &&
        ((error as { code?: string }).code === '23514' || isMissingHadajKtoColumn(error))
      ) {
        throw new Error(HADAJKTO_MISSING_MIGRATION_MSG)
      }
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
  await bumpDailyStats(1, 1)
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
  // Hádaj kto je duel presne pre dvoch — tretí hráč sa nepripojí.
  if (game.mode === 'hadajkto' && players.length >= 2) {
    throw new Error('Hádaj kto je už plná — hrajú len dvaja hráči.')
  }
  if (players.length >= MAX_PLAYERS) throw new Error('Hra je plná (najviac 10 hráčov).')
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
  await bumpDailyStats(0, 1)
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
  // K5 (bez PINu, rozhodnutie Daniela): návrat kódom+menom vydá nový token.
  // Ostatným sa tým zmení returnStamp hráča a appka im ukáže toast
  // „X sa vrátil do hry" — prevzatie cudzieho miesta tak partia uvidí.
  // Staré zariadenie s pôvodným tokenom prestane fungovať.
  const token = generateToken()
  const { error } = await supabase.from('players').update({ token }).eq('id', found.id)
  if (error) throw new Error('Návrat do hry sa nepodaril — skús to znova.')
  const upper = normalizeCode(code)
  saveSession({ code: upper, token })
  return { code: upper, token, playerId: found.id }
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
  // Čmáranica: lenivé uzavretie výberu slova / kola po vypršaní času
  // (polling všetkých hráčov) — potom čerstvý stav hry.
  if (game.mode === 'kresli' && game.status === 'playing') {
    if (await expireKresliIfNeeded(game)) {
      game = await fetchGame(code)
    }
  }
  const me = await fetchMe(game.id, token)
  const [players, allPlayers, missions, customWordsRaw, guessStateRaw] = await Promise.all([
    fetchPlayers(game.id),
    fetchAllPlayers(game.id),
    fetchMissions(game.id),
    supabase.from('custom_words').select('*').eq('game_id', game.id).order('created_at'),
    supabase.from('guess_state').select('*').eq('game_id', game.id).maybeSingle(),
  ])
  const guessStateRow = (guessStateRaw.data as GuessState | null) ?? null
  const customWords = ((customWordsRaw.data ?? []) as {
    id: string
    word: string
    added_by: string | null
    category?: string | null
  }[])
  // Mená sa berú aj od odídených hráčov (K2 história), poradie len aktívni.
  const playerById = new Map(allPlayers.map((p) => [p.id, p]))
  const statsById = new Map(players.map((p) => [p.id, computeStats(p.id, missions, game.round)]))
  // Séria 🔥 (návrh č. 6) — len v režime Hádaj slovo, z guess_state.streaks.
  const streaks = (guessStateRow?.streaks ?? {}) as Record<string, number>

  const playerViews: PlayerView[] = players
    .map((p) => {
      const s = statsById.get(p.id) ?? computeStats(p.id, missions, game.round)
      // Klasika (návrh č. 8): body sa zapisujú aj do stĺpcov hráča
      // (score = kolo, total_points = večer) priamo pri potvrdení/vzdaní,
      // aby prežili vymazanie misií pri odchode hráča. max() je prechodná
      // poistka pre hry rozohrané pred migráciou 0010 — ich stĺpce sú 0
      // a body sa dovtedy počítajú z misií ako doteraz.
      const score =
        game.mode === 'guess' || game.mode === 'chameleon' || game.mode === 'kresli' || game.mode === 'hadajkto'
          ? p.total_points
          : Math.max(p.score ?? 0, s.score)
      const totalPoints =
        game.mode === 'guess' || game.mode === 'chameleon' || game.mode === 'kresli' || game.mode === 'hadajkto'
          ? p.total_points
          : Math.max(p.total_points ?? 0, s.totalPoints)
      return {
        id: p.id,
        name: p.name,
        score,
        isHost: p.is_host,
        isMe: p.id === me.id,
        catches: s.catches,
        caught: s.caught,
        giveUps: s.giveUps,
        totalPoints,
        totalCatches: s.totalCatches,
        totalCaught: s.totalCaught,
        totalGiveUps: s.totalGiveUps,
        streak: game.mode === 'guess' ? (streaks[p.id] ?? 0) : 0,
        returnStamp: hashSeed(p.token),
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
    category: w.category ?? null,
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
      swapped: guessStateRow.swapped ?? false,
      swapAllowed:
        !(guessStateRow.swapped ?? false) &&
        guessStateRow.eliminated.length === 0 &&
        guessStateRow.question_idx === 0 &&
        guessStateRow.round === 1,
      questionTurnName: showOrder ? (playerById.get(orderIds[qIdx])?.name ?? null) : null,
      questionsAsked: (guessStateRow.round - 1) * orderIds.length + qIdx,
    }
  }

  const meStats = statsById.get(me.id) ?? computeStats(me.id, missions, game.round)
  // Výmena úlohy 1× za večer: povolená len s aktívnou misiou a bez predošlej
  // 'swapped' misie v tejto hre.
  const canSwap =
    game.status === 'playing' &&
    myMissionRow !== null &&
    myMissionRow.status === 'active' &&
    !missions.some((m) => m.hunter_id === me.id && m.status === 'swapped')
  // Rozstrel: lenivé uzavretie otázky po vypršaní limitu (polling všetkých hráčov).
  const tb = await maybeCloseQuiz(game)
  // Režim Chameleón: stav kola — slovo vidia len ne-chameleóni
  // (v 'reveal'/'finished' všetci), mená chameleónov až po odhalení.
  let chameleon: ChameleonView | null = null
  if (game.mode === 'chameleon') {
    chameleon = chameleonView(
      parseChameleon(game.chameleon_state),
      me,
      allPlayers,
      new Set(players.map((p) => p.id)),
    )
  }
  const meScore =
    game.mode === 'guess' || game.mode === 'chameleon' || game.mode === 'kresli' || game.mode === 'hadajkto'
      ? me.total_points
      : Math.max(me.score ?? 0, meStats.score)
  // Režim Čmáranica: slovo aj ponuku vidí len kresliaci (kresliView).
  let kresli: KresliView | null = null
  if (game.mode === 'kresli') {
    kresli = kresliView(parseKresli(game.kresli_state), me, allPlayers)
  }
  // Režim Hádaj kto: vlastný výber vidí len vlastník, súperov až
  // v reveal/finished (hadajKtoView).
  let hadajkto: HadajKtoView | null = null
  if (game.mode === 'hadajkto') {
    hadajkto = hadajKtoView(parseHadajKto(game.hadajkto_state), me, allPlayers)
  }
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
    canSwap,
    incoming,
    feed,
    unfinished:
      game.mode === 'classic' && game.status === 'finished'
        ? missions
            .filter(
              (m) =>
                (m.status === 'active' || m.status === 'pending') && m.round === game.round,
            )
            .sort((a, b) => a.created_at.localeCompare(b.created_at))
            .map((m) => ({
              id: m.id,
              hunterName: playerById.get(m.hunter_id)?.name ?? '???',
              targetName: playerById.get(m.target_id)?.name ?? '???',
              text: m.template,
              status: m.status,
            }))
        : [],
    tiebreak: tiebreakView(tb, me.id),
    guess,
    chameleon,
    kresli,
    hadajkto,
  }
}

// ---------------------------------------------------------------------------
// Štart a rematch
// ---------------------------------------------------------------------------

/** Rozdanie úloh na začiatku hry (aj pri odvete) — výber cieľa je úplne
 *  náhodný: každý lovec dostane náhodného iného hráča, takže jedného
 *  hráča môže loviť aj viacero lovcov naraz (a naopak, niekoho nemusí
 *  loviť nikto — kým nedostane novú úlohu po splnení/vzdaní). */
async function dealInitialMissions(
  gameId: string,
  players: Player[],
  round: number,
): Promise<void> {
  const dealt = await fetchDealtSet(gameId)
  const customWords = await fetchCustomWordStrings(gameId)
  for (const hunter of players) {
    // Návrh č. 7: pri odvete sa tá istá dvojica neopakuje hneď dvakrát po sebe.
    const prevTargetId = await latestMissionTargetId(gameId, hunter.id)
    const target = randomOtherPlayerNoRepeat(players, hunter.id, prevTargetId)
    if (!target) continue
    await dealMission(gameId, hunter.id, target, round, dealt, customWords)
  }
}

export async function startGame(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru môže spustiť len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Hra už beží.')
  const players = await fetchPlayers(game.id)
  if (players.length < 2) throw new Error('Na hru treba aspoň 2 hráčov.')
  if (game.mode === 'chameleon') {
    if (players.length < 3) throw new Error('Na Chameleóna treba aspoň 3 hráčov.')
    const prev = parseChameleon(game.chameleon_state)
    await startChameleonRound(game.id, players, {
      difficulty: prev?.difficulty ?? 'mix',
      chameleonCount: players.length >= 8 ? (prev?.chameleonCount ?? 1) : 1,
    })
  } else if (game.mode === 'kresli') {
    const prev = parseKresli(game.kresli_state)
    if (!prev) throw new Error(KRESLI_MISSING_MIGRATION_MSG)
    await startKresliRound(game, players, prev)
  } else if (game.mode === 'hadajkto') {
    if (players.length !== 2) {
      throw new Error('Hádaj kto hrajú presne dvaja hráči — počkaj na súpera.')
    }
    const prev = parseHadajKto(game.hadajkto_state)
    if (!prev) throw new Error(HADAJKTO_MISSING_MIGRATION_MSG)
    await startHadajKtoRound(game, players, prev, {
      round: 1,
      starterId: pickRandom(players).id,
    })
  } else if (game.mode === 'guess') {
    await startGuessWord(game.id, players)
  } else {
    await dealInitialMissions(game.id, players, game.round)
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
  const tb = parseTiebreak(game.tiebreak_state)
  if (tb && tb.phase !== 'done' && tb.phase !== 'cancelled') {
    throw new Error('Najprv dokončite rozstrel.')
  }
  const players = await fetchPlayers(game.id)
  if (players.length < 2) throw new Error('Na hru treba aspoň 2 hráčov.')
  const nextRound = game.round + 1
  if (game.mode === 'chameleon') {
    if (players.length < 3) throw new Error('Na Chameleóna treba aspoň 3 hráčov.')
    // Nový večer: rozdané chameleónové slová preč, body na nulu, kolo č. 1.
    await supabase.from('dealt_words').delete().eq('game_id', game.id).like('word', 'c:%')
    try {
      await supabase.from('players').update({ total_points: 0, score: 0 }).eq('game_id', game.id)
    } catch {
      /* stĺpce ešte nemusia existovať */
    }
    const prev = parseChameleon(game.chameleon_state)
    await startChameleonRound(game.id, players, {
      difficulty: prev?.difficulty ?? 'mix',
      chameleonCount: players.length >= 8 ? (prev?.chameleonCount ?? 1) : 1,
    })
  } else if (game.mode === 'kresli') {
    // Odveta (F7): body aj galéria na nulu, nastavenia z lobby ostávajú,
    // rozdané kresliace slová preč, kreslí sa od kola č. 1.
    const prev = parseKresli(game.kresli_state)
    if (!prev) throw new Error(KRESLI_MISSING_MIGRATION_MSG)
    try {
      await supabase.from('players').update({ total_points: 0, score: 0 }).eq('game_id', game.id)
    } catch {
      /* stĺpce ešte nemusia existovať */
    }
    await supabase.from('dealt_words').delete().eq('game_id', game.id).like('word', 'k:%')
    const fresh = emptyKresliState()
    fresh.roundSeconds = prev.roundSeconds
    fresh.difficulty = prev.difficulty
    fresh.hintLevel = prev.hintLevel
    fresh.teamsEnabled = prev.teamsEnabled
    fresh.version = prev.version
    await startKresliRound(game, players, fresh)
  } else if (game.mode === 'hadajkto') {
    // Odveta (F9 A): rovnaká dvojica, body aj štatistiky na nulu,
    // tematická sada ostáva, nová zostava postáv, začína náhodne (R7 A).
    if (players.length !== 2) {
      throw new Error('Odveta v Hádaj kto potrebuje oboch hráčov.')
    }
    const prev = parseHadajKto(game.hadajkto_state)
    if (!prev) throw new Error(HADAJKTO_MISSING_MIGRATION_MSG)
    try {
      await supabase.from('players').update({ total_points: 0, score: 0 }).eq('game_id', game.id)
    } catch {
      /* stĺpce ešte nemusia existovať */
    }
    const fresh = emptyHadajKtoState()
    fresh.theme = prev.theme
    fresh.version = prev.version
    fresh.roundSeq = prev.roundSeq
    await startHadajKtoRound(game, players, fresh, {
      round: 1,
      starterId: pickRandom(players).id,
    })
  } else if (game.mode === 'guess') {
    // Nový večer: body na nulu (B2 — ako v Chameleónovi), starý stav aj
    // rozdané hádacie slová preč, začína sa od slova č. 1.
    try {
      await supabase.from('players').update({ total_points: 0, score: 0 }).eq('game_id', game.id)
    } catch {
      /* stĺpce ešte nemusia existovať */
    }
    await supabase.from('guess_state').delete().eq('game_id', game.id)
    await supabase.from('dealt_words').delete().eq('game_id', game.id).like('word', 'g:%')
    await startGuessWord(game.id, players)
  } else {
    await dealInitialMissions(game.id, players, nextRound)
    // Nové kolo: body kola sa vynulujú (návrh č. 8 — stĺpec score,
    // migrácia 0010). Bez stĺpca sa nič nedeje, body kola sa počítajú z misií.
    try {
      await supabase.from('players').update({ score: 0 }).eq('game_id', game.id)
    } catch {
      /* stĺpec score ešte neexistuje */
    }
  }
  const endsAt =
    game.duration_seconds != null
      ? new Date(Date.now() + game.duration_seconds * 1000).toISOString()
      : null
  // Stav rozstrelu sa pri odvete vymaže — len keď stĺpec existuje (tb !== null).
  const patch: Record<string, unknown> = { status: 'playing', round: nextRound, ends_at: endsAt }
  if (tb) patch.tiebreak_state = null
  const { error } = await supabase.from('games').update(patch).eq('id', game.id)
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
  // Séria 🔥 sa prenáša z predchádzajúceho slova (návrh č. 6).
  const streaks = (current?.streaks ?? {}) as Record<string, number>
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
    .upsert({ ...row, describer_counts: nextCounts, streaks }, { onConflict: 'game_id' })
  if (first.error) {
    // Stĺpce describer_counts (migrácia 0008) alebo streaks (migrácia 0011)
    // ešte nemusia existovať — hra musí fungovať aj bez nich, len bez
    // spravodlivej rotácie a bez série.
    const retry = await supabase.from('guess_state').upsert(row, { onConflict: 'game_id' })
    if (retry.error) throw new Error('Slovo sa nepodarilo rozdať.')
    console.warn(
      'Hádaj slovo: stĺpec guess_state.describer_counts alebo streaks chýba (migrácie 0008/0011) — rotácia opisujúcich a séria sú vypnuté.',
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

/** Zapíše stav hádania aj so sériami; keď stĺpec streaks ešte neexistuje
 *  (migrácia 0011), zopakuje zápis bez neho — posúdenie sa nesmie pokaziť. */
async function updateGuessStateWithStreaks(
  id: string,
  patch: Record<string, unknown>,
  streaks: Record<string, number>,
): Promise<void> {
  const { error } = await supabase
    .from('guess_state')
    .update({ ...patch, streaks })
    .eq('id', id)
  if (!error) return
  const retry = await supabase.from('guess_state').update(patch).eq('id', id)
  if (retry.error) throw new Error('Posúdenie sa nepodarilo.')
}

/** Jadro posúdenia hádania — volá ho opisujúci. Predpokladá, že stav je 'judging'
 *  a niekto sa prihlásil.
 *  Boduje sa len hádanie: bod získa len ten, kto slovo uhádne; opisujúci neboduje.
 *  Séria 🔥 (návrh č. 6): správne uhádnutie sériu predĺži o 1, nesprávne
 *  ju vynuluje; opisovanie sériu nemení. */
async function applyGuessJudgement(
  game: Game,
  guesserId: string,
  correct: boolean,
): Promise<void> {
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  const players = await fetchPlayers(game.id)
  const streaks = { ...((state.streaks ?? {}) as Record<string, number>) }
  if (correct) {
    // Bod len hádajúcemu; slovo sa odhalí (stav 'done').
    streaks[guesserId] = (streaks[guesserId] ?? 0) + 1
    await addGuessPoints(guesserId, 1)
    await updateGuessStateWithStreaks(state.id, { status: 'done' }, streaks)
    return
  }
  // Nesprávne: hádajúci vypadáva z tohto slova a jeho séria sa vynuluje.
  streaks[guesserId] = 0
  const eliminated = [...state.eliminated, guesserId]
  const guessersLeft = players.filter(
    (p) => p.id !== state.describer_id && !eliminated.includes(p.id),
  )
  if (guessersLeft.length === 0) {
    // Vypadli všetci — nikto neboduje, slovo sa odhalí.
    await updateGuessStateWithStreaks(
      state.id,
      { status: 'done', buzzed_by: null, eliminated },
      streaks,
    )
    return
  }
  // Hádanie pokračuje pre zvyšných; kolo sa nemení — kolo je cyklus otázok
  // a posúva sa len tlačidlom „Ďalšia otázka" (nextQuestion).
  await updateGuessStateWithStreaks(
    state.id,
    { status: 'guessing', buzzed_by: null, eliminated },
    streaks,
  )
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
 *  volá ho opisujúci alebo hostiteľ.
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
  // B1: výmena je len na začiatok slova — po prvom posune otázky alebo
  // vypadnutí hráča už nie (vypadnutých by oživila a dala by sa použiť
  // takticky uprostred hádania).
  if (state.eliminated.length > 0 || state.question_idx > 0 || state.round > 1) {
    throw new Error('Slovo sa dá vymeniť len na začiatku, kým ešte nepadla žiadna otázka.')
  }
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

/** Spoločný posun poradia otázok (používa nextQuestion). */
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

/** Poradie otázok posunie ktorýkoľvek hráč pri stole (návrh č. 3):
 *  appka ústne otázky nepočuje a opisujúci na ťuknutie občas zabudne.
 *  Keď sa poradie otočí celé dokola, pripočíta sa kolo. Vypadnutí
 *  hráči sa preskakujú. Poradie je pomôcka, nie brána — pýtať a hádať
 *  sa dá vždy. Proti náhodným kliknutiam sa klient pred posunom
 *  opýta na potvrdenie. */
export async function nextQuestion(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.status !== 'guessing') throw new Error('Otázky sa posúvajú len počas hádania.')
  const players = await fetchPlayers(game.id)
  await advanceQuestionForState(state, players)
}

// ---------------------------------------------------------------------------
// Režim 🦎 Chameleón (od 11. 12. 2026)
// ---------------------------------------------------------------------------
// Bodovanie (jednotný vzorec): hlasy sa zbierajú za každé hlasovanie kola.
// Na konci kola chameleóni dostanú +1 za každého hráča, ktorý v žiadnom
// hlasovaní kola nehlasoval za chameleóna (oklamaní). Hráči, ktorí
// hlasovali za chameleóna, dostanú +1 LEN keď vyhrajú hlasujúci (všetci
// chameleóni chytení a žiaden neuhádol slovo). Chameleón vyhráva kolo,
// keď obvinený nie je chameleón, alebo chytený chameleón uhádne slovo.

export const CHAMELEON_MISSING_MIGRATION_MSG =
  'Chameleón ešte nie je pripravený — v Supabase treba spustiť migráciu 0012: v dashboarde Supabase otvor SQL Editor, vlož obsah súboru supabase/migrations/0012_chameleon_state.sql a stlač Run.'

/** Porovnanie slov bez diakritiky a veľkých písmen. */
export function normalizeChameleonWord(w: string): string {
  return w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
}

function isMissingChameleonColumn(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  const code = (e as { code?: string })?.code ?? ''
  return code === 'PGRST204' || code === '42703' || msg.includes('chameleon_state')
}

function parseChameleon(raw: unknown): ChameleonState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<ChameleonState>
  if (typeof s.version !== 'number' || typeof s.phase !== 'string') return null
  return s as ChameleonState
}

function cloneChameleon(s: ChameleonState): ChameleonState {
  return JSON.parse(JSON.stringify(s)) as ChameleonState
}

async function fetchChameleonState(gameId: string): Promise<ChameleonState | null> {
  try {
    const { data, error } = await supabase
      .from('games')
      .select('chameleon_state')
      .eq('id', gameId)
      .maybeSingle()
    if (error) return null
    return parseChameleon((data as { chameleon_state: unknown } | null)?.chameleon_state)
  } catch {
    return null
  }
}

/** Verziou strážený zápis stavu chameleóna (vzor: updateTiebreak).
 *  Vráti nový stav, alebo null keď stav zmizol / stĺpec neexistuje.
 *  Chyba z mutate (napr. neplatná akcia) sa prepošle volajúcemu. */
async function updateChameleon(
  gameId: string,
  mutate: (s: ChameleonState) => ChameleonState | null,
  tries = 5,
): Promise<ChameleonState | null> {
  for (let attempt = 0; attempt < tries; attempt++) {
    const current = await fetchChameleonState(gameId)
    if (!current) return null
    const next = mutate(cloneChameleon(current))
    if (!next) return current
    next.version = current.version + 1
    const { data: updated, error: upErr } = await supabase
      .from('games')
      .update({ chameleon_state: next })
      .eq('id', gameId)
      .eq('chameleon_state->>version', String(current.version))
      .select('chameleon_state')
      .maybeSingle()
    if (upErr) {
      if (isMissingChameleonColumn(upErr)) return null
      throw upErr
    }
    if (updated) {
      return parseChameleon((updated as { chameleon_state: unknown }).chameleon_state)
    }
    // 0 riadkov = verzia sa medzitým zmenila → znova s čerstvým stavom.
  }
  throw new Error('Stav Chameleóna sa nepodarilo aktualizovať — skús to znova.')
}

function emptyChameleonState(): ChameleonState {
  return {
    version: 1,
    phase: 'lobby',
    chameleonIds: [],
    word: '',
    category: '',
    clueOrder: [],
    clueIdx: 0,
    clueRound: 1,
    votes: {},
    votedForChameleon: {},
    round: 0,
    chameleonCounts: {},
    survivedRounds: {},
    difficulty: 'mix',
    chameleonCount: 1,
    caughtIds: [],
    accusedId: null,
    guessResult: null,
    chameleonWon: null,
    lastPoints: {},
  }
}

/** Klientsky pohľad na Chameleóna (serverová tajnosť slova). */
function chameleonView(
  state: ChameleonState | null,
  me: Player,
  players: Player[],
  activeIds?: Set<string>,
): ChameleonView | null {
  if (!state) return null
  const byId = new Map(players.map((p) => [p.id, p]))
  const isCham = state.chameleonIds.includes(me.id)
  const revealed = state.phase === 'reveal' || state.phase === 'finished'
  // Hlasujú len aktívni hráči; mená (aj odídených) sa berú zo všetkých.
  const voters = players.filter(
    (p) => (!activeIds || activeIds.has(p.id)) && !state.caughtIds.includes(p.id),
  )
  const best = Object.entries(state.survivedRounds).sort((a, b) => b[1] - a[1])[0]
  return {
    phase: state.phase,
    round: state.round,
    category: state.category ? state.category : null,
    categoryLabel: state.category
      ? CHAMELEON_CATEGORY_LABELS[state.category as ChameleonCategory]
      : null,
    word: !isCham || revealed ? state.word || null : null,
    isChameleon: isCham,
    chameleonCount: state.chameleonCount,
    difficulty: state.difficulty,
    clueOrderNames: state.clueOrder.map((id) => byId.get(id)?.name ?? '???'),
    clueIdx: state.clueIdx,
    clueTurnName: byId.get(state.clueOrder[state.clueIdx])?.name ?? null,
    clueRound: state.clueRound,
    votedCount: Object.keys(state.votes).filter(
      (id) => byId.has(id) && (!activeIds || activeIds.has(id)),
    ).length,
    votersCount: voters.length,
    iVoted: state.votes[me.id] != null,
    iAmCaught: state.caughtIds.includes(me.id),
    accusedName: state.accusedId ? (byId.get(state.accusedId)?.name ?? '???') : null,
    accusedIsMe: state.accusedId === me.id,
    guessResult: state.guessResult,
    caughtNames: state.caughtIds.map((id) => byId.get(id)?.name ?? '???'),
    chameleonNames: revealed ? state.chameleonIds.map((id) => byId.get(id)?.name ?? '???') : [],
    chameleonWon: state.chameleonWon,
    lastPoints: Object.entries(state.lastPoints)
      .map(([id, points]) => ({ name: byId.get(id)?.name ?? '???', points }))
      .filter((p) => p.points > 0)
      .sort((a, b) => b.points - a.points),
    bestSurvivorName:
      best && best[1] > 0 ? (byId.get(best[0])?.name ?? null) : null,
    bestSurvivorRounds: best ? best[1] : 0,
  }
}

/** Spravodlivá rotácia chameleónov (R7 B, vzor: pickDescriber): najprv tí,
 *  čo boli chameleónom najmenejkrát; v rámci remíz náhodne; predchádzajúci
 *  chameleón(i) až ako posledná možnosť. */
function pickChameleons(
  players: Player[],
  counts: Record<string, number>,
  prevIds: string[],
  n: number,
): Player[] {
  const min = Math.min(...players.map((p) => counts[p.id] ?? 0))
  const pool = players.filter((p) => (counts[p.id] ?? 0) === min)
  const ordered = [...shuffle(pool.filter((p) => !prevIds.includes(p.id))), ...shuffle(pool.filter((p) => prevIds.includes(p.id)))]
  return ordered.slice(0, Math.min(n, players.length))
}

/** Slovo z kategorizovanej knižnice podľa obtiažnosti (F11), bez opakovania
 *  v hre (prefix `c:` v dealt_words). Najprv nepoužité vlastné slovo
 *  partie s kategóriou, potom knižnica. */
async function pickChameleonWord(
  gameId: string,
  difficulty: ChameleonDifficulty,
): Promise<{ word: string; category: ChameleonCategory }> {
  const dealt = await fetchDealtSet(gameId)
  try {
    const { data } = await supabase
      .from('custom_words')
      .select('word, category')
      .eq('game_id', gameId)
    const customs = ((data ?? []) as { word: string; category?: string | null }[]).filter(
      (r) => r.category && !dealt.has(`c:${r.word.toLowerCase()}`),
    )
    if (customs.length > 0) {
      const c = pickRandom(customs)
      await supabase
        .from('dealt_words')
        .upsert({ game_id: gameId, word: `c:${c.word.toLowerCase()}`, round: 1 }, { onConflict: 'game_id,word' })
      return { word: c.word.toLowerCase(), category: c.category as ChameleonCategory }
    }
  } catch {
    // Stĺpec category ešte neexistuje (migrácia 0012) — vlastné slová sa preskočia.
  }
  const byDiff = (w: { word: string }): boolean => {
    if (difficulty === 'mix') return true
    const d = difficultyForWord(w.word)
    return difficulty === 'lahke' ? d === 'lahka' : d === 'tazka'
  }
  let pool = CHAMELEON_WORDS.filter((w) => byDiff(w) && !dealt.has(`c:${w.word}`))
  if (pool.length === 0) {
    await supabase.from('dealt_words').delete().eq('game_id', gameId).like('word', 'c:%')
    pool = CHAMELEON_WORDS.filter(byDiff)
  }
  const picked = pickRandom(pool)
  await supabase
    .from('dealt_words')
    .upsert({ game_id: gameId, word: `c:${picked.word}`, round: 1 }, { onConflict: 'game_id,word' })
  return picked
}

/** Rozdá nové kolo: chameleón(i) rotáciou + nové slovo. Pri sameRound
 *  (anulovanie kola, odchod chameleóna) sa číslo kola nemení. */
async function startChameleonRound(
  gameId: string,
  players: Player[],
  opts: { difficulty: ChameleonDifficulty; chameleonCount: number },
  prev: ChameleonState | null = null,
  sameRound = false,
): Promise<ChameleonState> {
  const counts = { ...(prev?.chameleonCounts ?? {}) }
  const chams = pickChameleons(players, counts, prev?.chameleonIds ?? [], opts.chameleonCount)
  for (const c of chams) counts[c.id] = (counts[c.id] ?? 0) + 1
  const picked = await pickChameleonWord(gameId, opts.difficulty)
  const state: ChameleonState = {
    version: (prev?.version ?? 0) + 1,
    phase: 'clues',
    chameleonIds: chams.map((c) => c.id),
    word: picked.word,
    category: picked.category,
    clueOrder: shuffle(players.map((p) => p.id)),
    clueIdx: 0,
    clueRound: 1,
    votes: {},
    votedForChameleon: {},
    round: sameRound && prev ? prev.round : (prev?.round ?? 0) + 1,
    chameleonCounts: counts,
    survivedRounds: { ...(prev?.survivedRounds ?? {}) },
    difficulty: opts.difficulty,
    chameleonCount: opts.chameleonCount,
    caughtIds: [],
    accusedId: null,
    guessResult: null,
    chameleonWon: null,
    lastPoints: {},
  }
  const { error } = await supabase
    .from('games')
    .update({ chameleon_state: state })
    .eq('id', gameId)
  if (error) {
    if (isMissingChameleonColumn(error)) throw new Error(CHAMELEON_MISSING_MIGRATION_MSG)
    throw new Error('Kolo sa nepodarilo rozdať.')
  }
  return state
}

/** Pripočíta hráčovi body v Chameleónovi (players.total_points, ako v Hádaj slovo). */
async function addChameleonPoints(playerId: string, points: number): Promise<void> {
  const { data } = await supabase.from('players').select('total_points').eq('id', playerId).single()
  const current = (data as { total_points?: number } | null)?.total_points ?? 0
  await supabase
    .from('players')
    .update({ total_points: current + points })
    .eq('id', playerId)
}

/** Body na konci kola (jednotný vzorec): chameleóni +1 za každého
 *  oklamaného (ne-chameleón, čo v žiadnom hlasovaní kola nehlasoval
 *  za chameleóna); správni hlasujúci +1 LEN keď vyhrajú hlasujúci. */
async function scoreChameleonRound(
  state: ChameleonState,
  players: Player[],
  chameleonWon: boolean,
): Promise<Record<string, number>> {
  const points: Record<string, number> = {}
  const chams = new Set(state.chameleonIds)
  if (chameleonWon) {
    const fooled = players.filter((p) => !chams.has(p.id) && !state.votedForChameleon[p.id])
    for (const id of state.chameleonIds) points[id] = fooled.length
  } else {
    for (const p of players) {
      if (!chams.has(p.id) && state.votedForChameleon[p.id]) points[p.id] = 1
    }
  }
  for (const [id, pts] of Object.entries(points)) {
    if (pts > 0) await addChameleonPoints(id, pts)
  }
  return points
}

/** Uzavretie kola: body + odhalenie + prípadné finále pri cieľovom skóre.
 *  Volá sa len z fáz 'accused' (po odpovedi) alebo 'voting' (obvinený
 *  nie je chameleón). Pri súbežnom volaní boduje len prvé volanie. */
async function revealChameleonRound(
  game: Game,
  chameleonWon: boolean,
  guessResult: 'guessed' | 'missed' | null,
): Promise<ChameleonState | null> {
  const fresh = await fetchChameleonState(game.id)
  if (!fresh || (fresh.phase !== 'accused' && fresh.phase !== 'voting')) return fresh
  const players = await fetchPlayers(game.id)
  const points = await scoreChameleonRound(fresh, players, chameleonWon)
  const survived = { ...fresh.survivedRounds }
  for (const id of fresh.chameleonIds) {
    if (!fresh.caughtIds.includes(id)) survived[id] = (survived[id] ?? 0) + 1
  }
  const updated = await updateChameleon(game.id, (s) => {
    if (s.phase !== 'accused' && s.phase !== 'voting') return null
    s.phase = 'reveal'
    s.chameleonWon = chameleonWon
    s.guessResult = guessResult
    s.lastPoints = points
    s.survivedRounds = survived
    return s
  })
  if (!updated) return null
  const target = game.target_score ?? null
  if (target != null) {
    const freshPlayers = await fetchPlayers(game.id)
    if (freshPlayers.some((p) => p.total_points >= target)) {
      await updateChameleon(game.id, (s) => {
        s.phase = 'finished'
        return s
      })
      await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    }
  }
  return updated
}

/** Nastavenia Chameleóna v lobby (hostiteľ): cieľové skóre, obtiažnosť,
 *  počet chameleónov. Ukladá sa do games.target_score + chameleon_state. */
export async function updateChameleonSettings(
  code: string,
  token: string,
  opts: {
    targetScore?: number | null
    difficulty?: ChameleonDifficulty
    chameleonCount?: number
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  if (opts.targetScore !== undefined) {
    const { error } = await supabase
      .from('games')
      .update({ target_score: opts.targetScore })
      .eq('id', game.id)
    if (error) throw new Error('Nastavenia sa nepodarilo uložiť.')
  }
  if (opts.difficulty !== undefined || opts.chameleonCount !== undefined) {
    const next = parseChameleon(game.chameleon_state) ?? emptyChameleonState()
    if (opts.difficulty !== undefined) next.difficulty = opts.difficulty
    if (opts.chameleonCount !== undefined) next.chameleonCount = opts.chameleonCount
    const { error } = await supabase
      .from('games')
      .update({ chameleon_state: next })
      .eq('id', game.id)
    if (error && !isMissingChameleonColumn(error)) {
      throw new Error('Nastavenia sa nepodarilo uložiť.')
    }
    // Chýbajúci stĺpec: nastavenia ostávajú len u hostiteľa; štart aj tak
    // zahlási migráciu zrozumiteľne.
  }
}

/** Posun poradia nápoved (ktokoľvek, s potvrdením na klientovi — F2 A).
 *  Po poslednej nápovede sa ide rovno hlasovať. */
export async function nextChameleonClue(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  const updated = await updateChameleon(game.id, (s) => {
    if (s.phase !== 'clues') throw new Error('Nápovedy práve nebežia.')
    s.clueIdx += 1
    if (s.clueIdx >= s.clueOrder.length) {
      s.phase = 'voting'
      s.votes = {}
    }
    return s
  })
  if (!updated) throw new Error('Posun nápovedy sa nepodaril.')
}

/** Skoré ukončenie diskusie — tlačidlo „Hlasovať" počas nápoved (R7 B),
 *  ktokoľvek, s potvrdením na klientovi. */
export async function startChameleonVoting(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  const updated = await updateChameleon(game.id, (s) => {
    if (s.phase !== 'clues') throw new Error('Hlasovanie sa dá spustiť len počas nápoved.')
    s.phase = 'voting'
    s.votes = {}
    return s
  })
  if (!updated) throw new Error('Hlasovanie sa nepodarilo spustiť.')
}

/** Hlasovanie za chameleóna — tajné, jeden hlas, nie za seba. */
export async function voteChameleon(code: string, token: string, targetId: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  const state = await fetchChameleonState(game.id)
  if (!state || state.phase !== 'voting') throw new Error('Hlasovanie práve nebeží.')
  if (targetId === me.id) throw new Error('Za seba sa hlasovať nedá.')
  if (state.caughtIds.includes(me.id)) throw new Error('Chytený chameleón už nehlasuje.')
  if (state.votes[me.id]) throw new Error('Už si hlasoval.')
  if (state.caughtIds.includes(targetId)) throw new Error('Za chyteného chameleóna sa už nehlasuje.')
  const players = await fetchPlayers(game.id)
  if (!players.some((p) => p.id === targetId)) throw new Error('Tento hráč už v hre nie je.')
  const updated = await updateChameleon(game.id, (s) => {
    if (s.phase !== 'voting') return null
    s.votes = { ...s.votes, [me.id]: targetId }
    return s
  })
  if (!updated) throw new Error('Hlas sa nepodarilo odovzdať.')
  await resolveChameleonVoting(game)
}

/** Vyhodnotenie hlasovania, keď odhlasovali všetci: remíza → druhé kolo
 *  nápoved + nové hlasovanie (R5 A); inak obvinenie. */
async function resolveChameleonVoting(game: Game): Promise<void> {
  const state = await fetchChameleonState(game.id)
  if (!state || state.phase !== 'voting') return
  const players = await fetchPlayers(game.id)
  const active = new Set(players.map((p) => p.id))
  const voters = players.filter((p) => !state.caughtIds.includes(p.id))
  const votes = Object.entries(state.votes).filter(
    ([v, t]) => active.has(v) && active.has(t) && !state.caughtIds.includes(t),
  )
  if (votes.length < voters.length) return
  const tally = new Map<string, number>()
  for (const [, t] of votes) tally.set(t, (tally.get(t) ?? 0) + 1)
  const max = Math.max(...tally.values())
  const top = [...tally.entries()].filter(([, n]) => n === max).map(([id]) => id)
  const votedFor = { ...state.votedForChameleon }
  for (const [v, t] of votes) if (state.chameleonIds.includes(t)) votedFor[v] = true
  if (top.length > 1) {
    if (state.clueRound === 1) {
      await updateChameleon(game.id, (s) => {
        s.clueRound = 2
        s.clueOrder = shuffle(players.map((p) => p.id))
        s.clueIdx = 0
        s.phase = 'clues'
        s.votes = {}
        s.votedForChameleon = votedFor
        return s
      })
      return
    }
    // Druhá remíza po sebe — náhodný obvinený spomedzi remizujúcich.
    await accuseChameleon(game, pickRandom(top), votedFor)
    return
  }
  await accuseChameleon(game, top[0], votedFor)
}

/** Obvinenie: chameleón → fáza 'accused' (jeden pokus uhádnuť slovo);
 *  ne-chameleón → chameleóni vyhrávajú hneď a slovo sa odhalí. */
async function accuseChameleon(
  game: Game,
  accusedId: string,
  votedFor: Record<string, boolean>,
): Promise<void> {
  const state = await fetchChameleonState(game.id)
  if (!state || state.phase !== 'voting') return
  if (state.chameleonIds.includes(accusedId)) {
    await updateChameleon(game.id, (s) => {
      if (s.phase !== 'voting') return null
      s.accusedId = accusedId
      s.phase = 'accused'
      s.votedForChameleon = votedFor
      s.caughtIds = [...new Set([...s.caughtIds, accusedId])]
      return s
    })
  } else {
    await updateChameleon(game.id, (s) => {
      if (s.phase !== 'voting') return null
      s.accusedId = accusedId
      s.votedForChameleon = votedFor
      return s
    })
    await revealChameleonRound(game, true, null)
  }
}

/** Obvinený chameleón háda slovo — jeden pokus, appka skontroluje (F8 A).
 *  Odpoveď sa len zapíše; na odhalenie / druhé hlasovanie sa prejde
 *  tlačidlom „Pokračovať" (R1 poznámka). */
export async function guessChameleonWord(code: string, token: string, word: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  const state = await fetchChameleonState(game.id)
  if (!state || state.phase !== 'accused' || state.accusedId !== me.id) {
    throw new Error('Teraz nehádaš slovo ty.')
  }
  if (!state.chameleonIds.includes(me.id)) {
    throw new Error('Slovo háda len obvinený chameleón.')
  }
  if (state.guessResult !== null) throw new Error('Slovo si už hádal.')
  const clean = word.trim()
  if (clean.length < 2) throw new Error('Napíš slovo, ktoré si myslíš, že je tajné.')
  const correct = normalizeChameleonWord(clean) === normalizeChameleonWord(state.word)
  const updated = await updateChameleon(game.id, (s) => {
    if (s.phase !== 'accused' || s.accusedId !== me.id || s.guessResult !== null) return null
    s.guessResult = correct ? 'guessed' : 'missed'
    return s
  })
  if (!updated) throw new Error('Hádanie sa nepodarilo.')
}

/** Tlačidlo „Pokračovať" po odpovedi obvineného: uhádol → odhalenie
 *  (chameleóni vyhrávajú); neuhádol a zostal nechytený chameleón →
 *  druhé hlasovanie spomedzi zostávajúcich; neuhádol a všetci chytení →
 *  odhalenie (vyhrávajú hlasujúci). */
export async function continueAfterChameleonGuess(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  const state = await fetchChameleonState(game.id)
  if (!state || state.phase !== 'accused' || state.guessResult === null) {
    throw new Error('Ešte nie je čo odhaliť.')
  }
  if (state.guessResult === 'guessed') {
    await revealChameleonRound(game, true, 'guessed')
    return
  }
  const remaining = state.chameleonIds.filter((id) => !state.caughtIds.includes(id))
  if (remaining.length > 0) {
    await updateChameleon(game.id, (s) => {
      if (s.phase !== 'accused' || s.guessResult !== 'missed') return null
      s.phase = 'voting'
      s.votes = {}
      s.accusedId = null
      s.guessResult = null
      return s
    })
    return
  }
  await revealChameleonRound(game, false, 'missed')
}

/** Ďalšie kolo (hostiteľ, z odhalenia) — nový chameleón rotáciou, nové slovo. */
export async function nextChameleonRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Ďalšie kolo spúšťa hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  const state = await fetchChameleonState(game.id)
  if (!state || state.phase !== 'reveal') throw new Error('Kolo ešte neskončilo.')
  const players = await fetchPlayers(game.id)
  if (players.length < 3) throw new Error('Na Chameleóna treba aspoň 3 hráčov.')
  await startChameleonRound(
    game.id,
    players,
    { difficulty: state.difficulty, chameleonCount: state.chameleonCount },
    state,
  )
}

/** Anulovanie kola (hostiteľ, F12) — bez bodov, nové slovo aj chameleón. */
export async function cancelChameleonRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Kolo môže anulovať len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  const state = await fetchChameleonState(game.id)
  if (!state || !['clues', 'voting', 'accused'].includes(state.phase)) {
    throw new Error('Kolo sa teraz nedá anulovať.')
  }
  const players = await fetchPlayers(game.id)
  await startChameleonRound(
    game.id,
    players,
    { difficulty: state.difficulty, chameleonCount: state.chameleonCount },
    state,
    true,
  )
}

/** Odchod hráča v Chameleónovi (F9 C): chameleón odíde počas kola → kolo
 *  sa potichu zruší a začne nové (neprezradiť, že odídený bol chameleón);
 *  bežný hráč odíde → kolo sa dohrá bez neho; pod 3 hráčov → koniec hry.
 *  Hráč sa nemaže, len deaktivuje (K2) — mená v odhalení/finále ostanú. */
async function handleChameleonLeave(game: Game, player: Player): Promise<void> {
  const players = await fetchPlayers(game.id)
  const remaining = players.filter((p) => p.id !== player.id)
  await supabase.from('players').update({ active: false, is_host: false }).eq('id', player.id)
  if (remaining.length === 0) {
    await supabase.from('games').delete().eq('id', game.id)
    return
  }
  if (player.is_host) {
    const nextHost = remaining[0]
    await supabase.from('players').update({ is_host: true }).eq('id', nextHost.id)
    await supabase.from('games').update({ host_player_id: nextHost.id }).eq('id', game.id)
  }
  if (game.status !== 'playing') return
  const state = await fetchChameleonState(game.id)
  if (!state) return
  if (remaining.length < 3) {
    await updateChameleon(game.id, (s) => {
      s.phase = 'finished'
      return s
    }).catch(() => null)
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    return
  }
  // K4: obvinený chameleón odíde pred hádaním = slovo neuhádol, partia
  // vyhráva kolo (predtým jeho tím vyhral vrátane bodov za oklamaných).
  if (state.phase === 'accused' && state.accusedId === player.id) {
    if (state.guessResult === 'guessed') {
      // Slovo už uhádol, len nestihol ťuknúť Pokračovať — výhra platí.
      await revealChameleonRound(game, true, 'guessed')
      return
    }
    if (state.guessResult === 'missed') {
      const uncaught = state.chameleonIds.filter((id) => !state.caughtIds.includes(id))
      if (uncaught.length > 0) {
        // Ako po ťuknutí Pokračovať: druhé hlasovanie na druhého chameleóna.
        await updateChameleon(game.id, (s) => {
          if (s.phase !== 'accused') return null
          s.phase = 'voting'
          s.votes = {}
          s.accusedId = null
          s.guessResult = null
          s.clueOrder = s.clueOrder.filter((id) => id !== player.id)
          return s
        }).catch(() => null)
        return
      }
      await revealChameleonRound(game, false, 'missed')
      return
    }
    // Ešte nehádal: kolo pre partiu. Všetci chameleóni sa označia za
    // chytených, aby sa nikomu nezapočítalo „prežité" kolo.
    await updateChameleon(game.id, (s) => {
      if (s.phase !== 'accused') return null
      s.caughtIds = [...new Set([...s.caughtIds, ...s.chameleonIds])]
      return s
    }).catch(() => null)
    await revealChameleonRound(game, false, 'missed')
    return
  }
  const isCham =
    state.chameleonIds.includes(player.id) && !state.caughtIds.includes(player.id)
  if (isCham && ['clues', 'voting', 'accused'].includes(state.phase)) {
    await startChameleonRound(
      game.id,
      remaining,
      { difficulty: state.difficulty, chameleonCount: state.chameleonCount },
      state,
      true,
    ).catch(() => undefined)
    return
  }
  await updateChameleon(game.id, (s) => {
    const removedIdx = s.clueOrder.indexOf(player.id)
    s.clueOrder = s.clueOrder.filter((id) => id !== player.id)
    if (removedIdx >= 0 && removedIdx < s.clueIdx) s.clueIdx -= 1
    if (s.clueIdx >= s.clueOrder.length) s.clueIdx = Math.max(0, s.clueOrder.length - 1)
    // K1: zneplatni aj hlasy NA odchádzajúceho — dotknutí hlasujú znova,
    // inak hlasovanie navždy čaká na hlasy, ktoré sa nepočítajú.
    for (const [voter, target] of Object.entries(s.votes)) {
      if (voter === player.id || target === player.id) delete s.votes[voter]
    }
    delete s.votedForChameleon[player.id]
    return s
  }).catch(() => null)
  const fresh = await fetchChameleonState(game.id)
  if (!fresh) return
  if (fresh.phase === 'voting') {
    await resolveChameleonVoting(game)
  }
}

// ---------------------------------------------------------------------------
// Režim 🎨 Čmáranica — kreslenie a hádanie (11. 12. 2026)
// Rozhodnutia z brožúry brozurka-kresli-a-hadaj prebíjajú návrh v1:
// 2–10 hráčov, výber z troch slov 1/2/3 body (15 s, potom stredné),
// čas kola 45/60/90 s (predvolené 60), hádanie písaním v appke,
// nesprávny tip = 5 s zákaz, body bez bonusu + kresliaci +1,
// úroveň nápovedy voliteľná v lobby, cieľ 5/10/15 (predvolené 10),
// spravodlivá rotácia kresliaceho, živá kresba cez Realtime Broadcast,
// nástroje, galéria + zdieľanie + archív, vlastné slová s kategóriou
// (autor ich nekreslí), obtiažnosť Ľahké/Mix/Ťažké, štatistiky finále,
// odveta, tímy pri 6+ (voliteľné), remíza na cieli = rozhodujúce
// kolo kreslenia medzi remizujúcimi. Žiadne zvuky pre tento režim (D8 NIE).
// ---------------------------------------------------------------------------

export const KRESLI_MISSING_MIGRATION_MSG =
  'Čmáranica ešte nie je pripravená — v Supabase treba spustiť migráciu 0013: v dashboarde Supabase otvor SQL Editor, vlož obsah súboru supabase/migrations/0013_kresli_state.sql a stlač Run. Ostatné hry fungujú ďalej.'

/** Porovnanie tipu so slovom: bez diakritiky, veľkých písmen a medzier. */
export function normalizeKresliGuess(w: string): string {
  return w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function isMissingKresliColumn(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  const code = (e as { code?: string })?.code ?? ''
  return code === 'PGRST204' || code === '42703' || msg.includes('kresli_state')
}

function parseKresli(raw: unknown): KresliState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<KresliState>
  if (typeof s.version !== 'number' || typeof s.phase !== 'string') return null
  return s as KresliState
}

function cloneKresli(s: KresliState): KresliState {
  return JSON.parse(JSON.stringify(s)) as KresliState
}

async function fetchKresliState(gameId: string): Promise<KresliState | null> {
  try {
    const { data, error } = await supabase
      .from('games')
      .select('kresli_state')
      .eq('id', gameId)
      .maybeSingle()
    if (error) return null
    return parseKresli((data as { kresli_state: unknown } | null)?.kresli_state)
  } catch {
    return null
  }
}

/** Verziou strážený zápis stavu Čmáranice (vzor: updateChameleon).
 *  Vráti { state, changed } — changed=false, keď mutate vrátil null
 *  (akcia už nie je platná, napr. kolo medzitým skončilo) alebo stav
 *  chýba. Chyba z mutate sa prepošle volajúcemu. */
async function updateKresli(
  gameId: string,
  mutate: (s: KresliState) => KresliState | null,
  tries = 5,
): Promise<{ state: KresliState | null; changed: boolean }> {
  for (let attempt = 0; attempt < tries; attempt++) {
    const current = await fetchKresliState(gameId)
    if (!current) return { state: null, changed: false }
    const next = mutate(cloneKresli(current))
    if (!next) return { state: current, changed: false }
    next.version = current.version + 1
    const { data: updated, error: upErr } = await supabase
      .from('games')
      .update({ kresli_state: next })
      .eq('id', gameId)
      .eq('kresli_state->>version', String(current.version))
      .select('kresli_state')
      .maybeSingle()
    if (upErr) {
      if (isMissingKresliColumn(upErr)) return { state: null, changed: false }
      throw upErr
    }
    if (updated) {
      return {
        state: parseKresli((updated as { kresli_state: unknown }).kresli_state),
        changed: true,
      }
    }
    // 0 riadkov = verzia sa medzitým zmenila → znova s čerstvým stavom.
  }
  throw new Error('Stav Čmáranice sa nepodarilo aktualizovať — skús to znova.')
}

function emptyKresliState(): KresliState {
  return {
    version: 1,
    phase: 'lobby',
    round: 0,
    roundSeq: 0,
    drawerId: null,
    drawerCounts: {},
    prevDrawerId: null,
    roundSeconds: 60,
    difficulty: 'mix',
    hintLevel: 'category',
    teamsEnabled: false,
    teamOf: {},
    teamScores: [0, 0],
    lastDrawerTeam: null,
    choices: null,
    word: null,
    category: null,
    points: 0,
    pickEndsAt: null,
    startedAt: null,
    endsAt: null,
    lockouts: {},
    guesses: [],
    winnerId: null,
    lastPoints: {},
    lastSeconds: null,
    decisive: false,
    tiedIds: [],
    gallery: [],
    fastest: null,
    drawerWins: {},
  }
}

/** Smiem hádať? Kresliaci nie; v tímoch len tím kresliaceho (F8);
 *  v rozhodujúcom kole len remizujúci (F9 C). */
function kresliCanGuess(state: KresliState, playerId: string): boolean {
  if (!state.drawerId || playerId === state.drawerId) return false
  if (state.decisive && state.tiedIds.length > 0 && !state.tiedIds.includes(playerId)) {
    return false
  }
  if (state.teamsEnabled && Object.keys(state.teamOf).length > 0) {
    return state.teamOf[playerId] != null && state.teamOf[playerId] === state.teamOf[state.drawerId]
  }
  return true
}

/** Klientsky pohľad na Čmáranicu (tajnosť slova aj ponuky). */
function kresliView(
  state: KresliState | null,
  me: Player,
  players: Player[],
): KresliView | null {
  if (!state) return null
  const byId = new Map(players.map((p) => [p.id, p]))
  const isDrawer = state.drawerId === me.id
  const revealed = state.phase === 'reveal' || state.phase === 'finished'
  const hintOn = state.hintLevel !== 'none'
  let firstLetter: string | null = null
  if (
    state.hintLevel === 'letters' &&
    state.phase === 'drawing' &&
    state.word &&
    state.startedAt &&
    state.endsAt
  ) {
    const half = (Date.parse(state.startedAt) + Date.parse(state.endsAt)) / 2
    if (Date.now() >= half) firstLetter = [...state.word][0] ?? null
  }
  const now = Date.now()
  const lockedNames = Object.entries(state.lockouts)
    .filter(([, until]) => Date.parse(until) > now)
    .map(([id]) => byId.get(id)?.name ?? '???')
  const bestDrawerEntry = Object.entries(state.drawerWins).sort((a, b) => b[1] - a[1])[0]
  const lastGallery = state.gallery[state.gallery.length - 1]
  return {
    phase: state.phase,
    round: state.round,
    roundSeq: state.roundSeq ?? 0,
    drawerName: state.drawerId ? (byId.get(state.drawerId)?.name ?? '???') : null,
    isDrawer,
    canGuess: state.phase === 'drawing' && kresliCanGuess(state, me.id),
    roundSeconds: state.roundSeconds,
    difficulty: state.difficulty,
    hintLevel: state.hintLevel,
    teamsEnabled: state.teamsEnabled,
    myTeam: state.teamOf[me.id] ?? null,
    drawerTeam: state.drawerId ? (state.teamOf[state.drawerId] ?? null) : null,
    teamScores: state.teamScores,
    teamMembers: [
      Object.entries(state.teamOf).filter(([, t]) => t === 0).map(([id]) => byId.get(id)?.name ?? '???'),
      Object.entries(state.teamOf).filter(([, t]) => t === 1).map(([id]) => byId.get(id)?.name ?? '???'),
    ],
    choices: isDrawer && state.phase === 'picking' ? state.choices : null,
    word: isDrawer || revealed ? state.word : null,
    categoryLabel:
      state.category && (isDrawer || revealed || hintOn)
        ? (CHAMELEON_CATEGORY_LABELS[state.category as ChameleonCategory] ?? state.category)
        : null,
    wordLength:
      state.word && (isDrawer || revealed || hintOn) ? [...state.word.replace(/\s/g, '')].length : null,
    firstLetter: isDrawer ? null : firstLetter,
    points: state.points,
    pickEndsAt: state.pickEndsAt,
    startedAt: state.startedAt,
    endsAt: state.endsAt,
    lockoutUntil:
      state.lockouts[me.id] && Date.parse(state.lockouts[me.id]) > now
        ? state.lockouts[me.id]
        : null,
    lockedNames,
    guesses: state.guesses.map((g) => ({
      name: byId.get(g.playerId)?.name ?? '???',
      text: g.text,
    })),
    winnerName: state.winnerId ? (byId.get(state.winnerId)?.name ?? '???') : null,
    lastPoints: Object.entries(state.lastPoints)
      .map(([id, points]) => ({ name: byId.get(id)?.name ?? '???', points }))
      .filter((p) => p.points > 0)
      .sort((a, b) => b.points - a.points),
    lastSeconds: state.lastSeconds,
    decisive: state.decisive,
    tiedNames: state.tiedIds.map((id) => byId.get(id)?.name ?? '???'),
    // Ťahy galérie sa posielajú len pre posledné kolo a vo finále —
    // inak by každý polling (3 s) ťahal celú galériu večera.
    gallery: state.gallery.map((g, i) => ({
      round: g.round,
      word: g.word,
      drawerName: byId.get(g.drawerId)?.name ?? '???',
      winnerName: g.winnerId ? (byId.get(g.winnerId)?.name ?? '???') : null,
      points: g.points,
      seconds: g.seconds,
      strokes:
        state.phase === 'finished' || i === state.gallery.length - 1 ? g.strokes : null,
    })),
    strokesMissing: !!(
      (isDrawer || me.is_host) &&
      revealed &&
      lastGallery &&
      lastGallery.round === state.round &&
      lastGallery.strokes === null
    ),
    fastest: state.fastest
      ? {
          name: byId.get(state.fastest.playerId)?.name ?? '???',
          seconds: state.fastest.seconds,
          word: state.fastest.word,
        }
      : null,
    bestDrawer:
      bestDrawerEntry && bestDrawerEntry[1] > 0
        ? { name: byId.get(bestDrawerEntry[0])?.name ?? '???', count: bestDrawerEntry[1] }
        : null,
  }
}

/** Ponuka troch slov 1/2/3 body (R2 A) podľa obtiažnosti hry (F5):
 *  Ľahké posúva ponuku k ľahším slovám, Ťažké k ťažším; body ostávajú
 *  1/2/3 podľa pozície. Vlastné slovo partie s kategóriou (F4) sa môže
 *  objaviť v ponuke — nikdy pre svojho autora a nikdy kategória osoba.
 *  Slová sa v rámci večera neopakujú (prefix `k:` v dealt_words). */
async function generateKresliChoices(
  gameId: string,
  drawerId: string,
  difficulty: ChameleonDifficulty,
): Promise<KresliChoice[]> {
  const dealt = await fetchDealtSet(gameId)
  const shift = difficulty === 'lahke' ? -1 : difficulty === 'tazke' ? 1 : 0
  const used = new Set<string>()
  const choices: KresliChoice[] = []

  // Vlastné slová partie (max. jedno v ponuke, na pozícii podľa náročnosti).
  let customChoice: KresliChoice | null = null
  try {
    const { data } = await supabase
      .from('custom_words')
      .select('word, category, added_by')
      .eq('game_id', gameId)
    const customs = ((data ?? []) as { word: string; category?: string | null; added_by: string | null }[]).filter(
      (r) =>
        r.category &&
        r.category !== 'osoba' &&
        r.added_by !== drawerId &&
        !dealt.has(`k:${r.word.toLowerCase()}`),
    )
    if (customs.length > 0) {
      const c = pickRandom(customs)
      const word = c.word.toLowerCase()
      const d = kresliWordDifficulty({ word, category: c.category as KresliCategory })
      customChoice = { word, category: c.category as string, points: d }
    }
  } catch {
    // Stĺpec category ešte neexistuje — vlastné slová sa preskočia.
  }

  for (const points of [1, 2, 3]) {
    if (customChoice && customChoice.points === points) {
      choices.push(customChoice)
      used.add(customChoice.word)
      customChoice = null
      continue
    }
    const want = Math.min(3, Math.max(1, points + shift)) as 1 | 2 | 3
    let pool = KRESLI_WORDS.filter(
      (w) => kresliWordDifficulty(w) === want && !dealt.has(`k:${w.word}`) && !used.has(w.word),
    )
    if (pool.length === 0) {
      pool = KRESLI_WORDS.filter(
        (w) => kresliWordDifficulty(w) === want && !used.has(w.word),
      )
    }
    if (pool.length === 0) pool = KRESLI_WORDS.filter((w) => !used.has(w.word))
    const picked = pickRandom(pool)
    used.add(picked.word)
    choices.push({ word: picked.word, category: picked.category, points })
  }
  return choices
}

/** Výber kresliaceho: spravodlivá rotácia (R9 A), v tímoch striedanie
 *  tímov (F8), v rozhodujúcom kole len remizujúci (F9 C). */
function pickKresliDrawer(
  players: Player[],
  state: KresliState,
  decisive: boolean,
  tiedIds: string[],
): Player {
  let pool = players
  if (state.teamsEnabled && Object.keys(state.teamOf).length > 0) {
    // Tímy sa striedajú aj v rozhodujúcom kole (remíza tímov).
    const nextTeam = state.lastDrawerTeam === 0 ? 1 : 0
    const teamPool = players.filter((p) => state.teamOf[p.id] === nextTeam)
    if (teamPool.length > 0) pool = teamPool
  } else if (decisive && tiedIds.length > 0) {
    const tied = players.filter((p) => tiedIds.includes(p.id))
    if (tied.length > 0) pool = tied
  }
  return pickDescriber(pool, state.drawerCounts, state.prevDrawerId)
}

/** Rozdá nové kolo Čmáranice: kresliaci rotáciou + ponuka troch slov.
 *  prev = predchádzajúci stav (nastavenia, galéria, štatistiky);
 *  sameRound pri anulovaní/odchode kresliaceho číslo kola nemení. */
async function startKresliRound(
  game: Game,
  players: Player[],
  prev: KresliState,
  opts: { decisive?: boolean; tiedIds?: string[]; sameRound?: boolean } = {},
): Promise<KresliState> {
  const state = cloneKresli(prev)
  // Tímy (F8): len pri 6+ hráčoch; rozdelenie striedavo podľa poradia
  // pripojenia, vyvážené. Pri ďalších kolách sa tímy nemenia, len sa
  // doplnia noví hráči do menšieho tímu.
  if (state.teamsEnabled && players.length >= 6) {
    const counts: [number, number] = [0, 0]
    for (const p of players) {
      const t = state.teamOf[p.id]
      if (t === 0 || t === 1) counts[t]++
    }
    for (const p of players) {
      if (state.teamOf[p.id] !== 0 && state.teamOf[p.id] !== 1) {
        const t = counts[0] <= counts[1] ? 0 : 1
        state.teamOf[p.id] = t
        counts[t]++
      }
    }
  } else if (state.round === 0) {
    // Tímy zapnuté, ale partia je malá — hra beží bez tímov.
    state.teamsEnabled = false
    state.teamOf = {}
  }
  const decisive = opts.decisive ?? false
  const tiedIds = opts.tiedIds ?? []
  const drawer = pickKresliDrawer(players, state, decisive, tiedIds)
  state.drawerCounts = {
    ...state.drawerCounts,
    [drawer.id]: (state.drawerCounts[drawer.id] ?? 0) + 1,
  }
  state.prevDrawerId = drawer.id
  if (state.teamsEnabled && state.teamOf[drawer.id] != null) {
    state.lastDrawerTeam = state.teamOf[drawer.id]
  }
  state.phase = 'picking'
  state.roundSeq = (state.roundSeq ?? 0) + 1
  state.round = opts.sameRound ? Math.max(1, state.round) : state.round + 1
  state.drawerId = drawer.id
  state.choices = await generateKresliChoices(game.id, drawer.id, state.difficulty)
  state.word = null
  state.category = null
  state.points = 0
  state.pickEndsAt = new Date(Date.now() + 15000).toISOString()
  state.startedAt = null
  state.endsAt = null
  state.lockouts = {}
  state.guesses = []
  state.winnerId = null
  state.lastPoints = {}
  state.lastSeconds = null
  state.decisive = decisive
  state.tiedIds = tiedIds
  state.version = prev.version + 1
  const { error } = await supabase
    .from('games')
    .update({ kresli_state: state })
    .eq('id', game.id)
  if (error) {
    if (isMissingKresliColumn(error)) throw new Error(KRESLI_MISSING_MIGRATION_MSG)
    throw new Error('Kolo sa nepodarilo rozdať.')
  }
  return state
}

/** Nastavenia Čmáranice v lobby (hostiteľ): čas kola, cieľové skóre,
 *  obtiažnosť, úroveň nápovedy, tímy. */
export async function updateKresliSettings(
  code: string,
  token: string,
  opts: {
    targetScore?: number
    roundSeconds?: number
    difficulty?: ChameleonDifficulty
    hintLevel?: KresliHintLevel
    teamsEnabled?: boolean
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'kresli') throw new Error('Toto nie je režim Čmáranica.')
  if (opts.targetScore !== undefined) {
    if (![5, 10, 15].includes(opts.targetScore)) throw new Error('Cieľové skóre je 5, 10 alebo 15.')
    const { error } = await supabase
      .from('games')
      .update({ target_score: opts.targetScore })
      .eq('id', game.id)
    if (error) throw new Error('Nastavenia sa nepodarilo uložiť.')
  }
  const next = parseKresli(game.kresli_state) ?? emptyKresliState()
  if (opts.roundSeconds !== undefined) {
    if (![45, 60, 90].includes(opts.roundSeconds)) throw new Error('Čas kola je 45, 60 alebo 90 sekúnd.')
    next.roundSeconds = opts.roundSeconds
  }
  if (opts.difficulty !== undefined) next.difficulty = opts.difficulty
  if (opts.hintLevel !== undefined) next.hintLevel = opts.hintLevel
  if (opts.teamsEnabled !== undefined) next.teamsEnabled = opts.teamsEnabled
  next.version = (parseKresli(game.kresli_state)?.version ?? 0) + 1
  const { error } = await supabase
    .from('games')
    .update({ kresli_state: next })
    .eq('id', game.id)
  if (error) {
    if (isMissingKresliColumn(error)) throw new Error(KRESLI_MISSING_MIGRATION_MSG)
    throw new Error('Nastavenia sa nepodarilo uložiť.')
  }
}

/** Výber slova kresliacim (index 0–2); po 15 s sa vezme stredné (R2 A) —
 *  auto-výber vie spustiť ktokoľvek cez expireKresliIfNeeded. */
async function applyKresliPick(game: Game, index: number): Promise<boolean> {
  const state = await fetchKresliState(game.id)
  if (!state || state.phase !== 'picking' || !state.choices) return false
  const choice = state.choices[Math.min(2, Math.max(0, index))]
  if (!choice) return false
  const now = Date.now()
  const { changed } = await updateKresli(game.id, (s) => {
    if (s.phase !== 'picking' || !s.choices) return null
    s.word = choice.word
    s.category = choice.category
    s.points = choice.points
    s.choices = null
    s.phase = 'drawing'
    s.startedAt = new Date(now).toISOString()
    s.endsAt = new Date(now + s.roundSeconds * 1000).toISOString()
    s.pickEndsAt = null
    return s
  })
  if (changed) {
    await supabase
      .from('dealt_words')
      .upsert(
        { game_id: game.id, word: `k:${choice.word.toLowerCase()}`, round: 1 },
        { onConflict: 'game_id,word' },
      )
  }
  return changed
}

export async function pickKresliWord(
  code: string,
  token: string,
  index: number,
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'kresli') throw new Error('Toto nie je režim Čmáranica.')
  const state = await fetchKresliState(game.id)
  if (!state || state.phase !== 'picking') throw new Error('Slovo sa práve nevyberá.')
  if (state.drawerId !== me.id) throw new Error('Slovo vyberá kresliaci.')
  const ok = await applyKresliPick(game, index)
  if (!ok) throw new Error('Výber slova sa nepodaril — skús to znova.')
}

/** Uzavretie kola: body (R6 B), galéria, štatistiky, finále pri cieli
 *  alebo rozhodujúce kolo pri remíze (F9 C). Boduje len prvé volanie —
 *  prechod fázy je verziou strážený. */
async function endKresliRound(game: Game, winnerId: string | null): Promise<boolean> {
  const before = await fetchKresliState(game.id)
  if (!before || before.phase !== 'drawing' || !before.word || !before.drawerId) return false
  const seconds =
    winnerId && before.startedAt
      ? Math.max(0, Math.round((Date.now() - Date.parse(before.startedAt)) / 1000))
      : null
  const points: Record<string, number> = {}
  if (winnerId) {
    points[winnerId] = before.points
    points[before.drawerId] = (points[before.drawerId] ?? 0) + 1
  }
  const { state: after, changed } = await updateKresli(game.id, (s) => {
    if (s.phase !== 'drawing' || !s.word || !s.drawerId) return null
    s.phase = 'reveal'
    s.winnerId = winnerId
    s.lastPoints = points
    s.lastSeconds = seconds
    s.gallery = [
      ...s.gallery,
      {
        round: s.round,
        word: s.word,
        category: s.category ?? '',
        drawerId: s.drawerId,
        winnerId,
        points: s.points,
        seconds,
        strokes: null,
      },
    ].slice(-24)
    if (winnerId && seconds != null) {
      if (!s.fastest || seconds < s.fastest.seconds) {
        s.fastest = { playerId: winnerId, seconds, word: s.word }
      }
      s.drawerWins = { ...s.drawerWins, [s.drawerId]: (s.drawerWins[s.drawerId] ?? 0) + 1 }
    }
    if (winnerId && s.teamsEnabled && s.teamOf[s.drawerId] != null) {
      const t = s.teamOf[s.drawerId]
      const scores: [number, number] = [...s.teamScores]
      scores[t] += s.points + 1
      s.teamScores = scores
    }
    return s
  })
  if (!changed || !after) return false
  for (const [id, pts] of Object.entries(points)) {
    if (pts > 0) await addGuessPoints(id, pts)
  }
  // Finále / rozhodujúce kolo.
  const target = game.target_score ?? 10
  if (after.teamsEnabled && Object.keys(after.teamOf).length > 0) {
    const [a, b] = after.teamScores
    if (Math.max(a, b) >= target) {
      if (a === b) {
        // Remíza tímov na cieli: rozhodujúce kolo, kreslí druhý tím
        // a háda len on — prvý uhádnutý tím vyhráva večer.
        const players = await fetchPlayers(game.id)
        const tied = players.map((p) => p.id)
        await updateKresli(game.id, (s) => {
          s.decisive = true
          s.tiedIds = tied
          return s
        }).catch(() => null)
      } else {
        await finishKresliGame(game)
      }
    }
    return true
  }
  const players = await fetchPlayers(game.id)
  const max = players.length > 0 ? Math.max(...players.map((p) => p.total_points)) : 0
  if (max >= target) {
    const tied = players.filter((p) => p.total_points === max)
    if (tied.length > 1) {
      await updateKresli(game.id, (s) => {
        s.decisive = true
        s.tiedIds = tied.map((p) => p.id)
        return s
      }).catch(() => null)
    } else {
      await finishKresliGame(game)
    }
  }
  return true
}

async function finishKresliGame(game: Game): Promise<void> {
  await updateKresli(game.id, (s) => {
    s.phase = 'finished'
    s.decisive = false
    return s
  }).catch(() => null)
  await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
}

/** Tip písaním v appke (R4 B): appka porovná bez diakritiky, veľkých
 *  písmen a medzier. Nesprávny tip = 5 s zákaz ďalšieho (R5 A). */
export async function submitKresliGuess(
  code: string,
  token: string,
  guess: string,
): Promise<'correct' | 'wrong'> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'kresli') throw new Error('Toto nie je režim Čmáranica.')
  await expireKresliIfNeeded(game)
  const state = await fetchKresliState(game.id)
  if (!state || state.phase !== 'drawing' || !state.word) {
    throw new Error('Kolo práve nebeží.')
  }
  if (state.drawerId === me.id) throw new Error('Kresliaci neháda — kresli!')
  if (!kresliCanGuess(state, me.id)) {
    throw new Error(
      state.decisive
        ? 'Rozhodujúce kolo hádajú len remizujúci.'
        : 'Toto kolo háda len tím kresliaceho.',
    )
  }
  const clean = guess.trim().replace(/\s+/g, ' ')
  if (clean.length < 2) throw new Error('Napíš svoj tip.')
  if (clean.length > 40) throw new Error('Tip je príliš dlhý.')
  const lockUntil = state.lockouts[me.id]
  if (lockUntil && Date.parse(lockUntil) > Date.now()) {
    const left = Math.ceil((Date.parse(lockUntil) - Date.now()) / 1000)
    throw new Error(`Po nesprávnom tipe počkaj ešte ${left} s.`)
  }
  if (normalizeKresliGuess(clean) === normalizeKresliGuess(state.word)) {
    const ended = await endKresliRound(game, me.id)
    if (!ended) throw new Error('Kolo medzitým skončilo.')
    return 'correct'
  }
  await updateKresli(game.id, (s) => {
    if (s.phase !== 'drawing') return null
    s.lockouts = { ...s.lockouts, [me.id]: new Date(Date.now() + 5000).toISOString() }
    s.guesses = [...s.guesses, { playerId: me.id, text: clean, at: new Date().toISOString() }].slice(-30)
    return s
  })
  return 'wrong'
}

/** Lenivé uzavretie: výber slova po 15 s → stredné; kolo po čase →
 *  odhalenie bez bodov. Volá sa z getState (polling) aj z akcií. */
async function expireKresliIfNeeded(game: Game): Promise<boolean> {
  const state = await fetchKresliState(game.id)
  if (!state) return false
  const now = Date.now()
  if (state.phase === 'picking' && state.pickEndsAt && now >= Date.parse(state.pickEndsAt)) {
    return applyKresliPick(game, 1)
  }
  if (state.phase === 'drawing' && state.endsAt && now >= Date.parse(state.endsAt)) {
    return endKresliRound(game, null)
  }
  return false
}

/** Ďalšie kolo z odhalenia (kresliaci alebo hostiteľ; UI pridáva
 *  automatický posun po 10 s ako v Hádaj slovo). */
export async function nextKresliRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'kresli') throw new Error('Toto nie je režim Čmáranica.')
  const state = await fetchKresliState(game.id)
  if (!state || state.phase !== 'reveal') throw new Error('Kolo ešte neskončilo.')
  if (!me.is_host && state.drawerId !== me.id) {
    throw new Error('Ďalšie kolo spúšťa kresliaci alebo hostiteľ.')
  }
  const players = await fetchPlayers(game.id)
  if (players.length < 2) throw new Error('Na Čmáranicu treba aspoň 2 hráčov.')
  await startKresliRound(game, players, state, {
    decisive: state.decisive,
    tiedIds: state.tiedIds,
  })
}

/** Anulovanie kola hostiteľom — bez bodov, nové slovo aj kresliaci. */
export async function cancelKresliRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Kolo môže anulovať len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'kresli') throw new Error('Toto nie je režim Čmáranica.')
  const state = await fetchKresliState(game.id)
  if (!state || (state.phase !== 'picking' && state.phase !== 'drawing')) {
    throw new Error('Kolo sa teraz nedá anulovať.')
  }
  const players = await fetchPlayers(game.id)
  if (players.length < 2) throw new Error('Na Čmáranicu treba aspoň 2 hráčov.')
  await startKresliRound(game, players, state, {
    decisive: state.decisive,
    tiedIds: state.tiedIds,
    sameRound: true,
  })
}

/** Kresliaci po kole nahrá ťahy do galérie (F3). Ťahy sa počas kola
 *  do DB nezapisujú (Broadcast, F1 A) — sem prídu až na konci kola. */
export async function saveKresliStrokes(
  code: string,
  token: string,
  round: number,
  strokes: KresliStroke[],
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'kresli') throw new Error('Toto nie je režim Čmáranica.')
  const clean = sanitizeKresliStrokes(strokes)
  await updateKresli(game.id, (s) => {
    const entry = s.gallery.find((g) => g.round === round)
    if (!entry || (entry.drawerId !== me.id && !me.is_host) || entry.strokes !== null) return null
    entry.strokes = clean
    return s
  })
}

/** Očistenie a ohraničenie ťahov pred zápisom do galérie. */
export function sanitizeKresliStrokes(strokes: KresliStroke[]): KresliStroke[] {
  if (!Array.isArray(strokes)) return []
  const out: KresliStroke[] = []
  let totalPoints = 0
  for (const st of strokes.slice(0, 300)) {
    if (!st || typeof st.c !== 'string' || !Array.isArray(st.p)) continue
    const p: number[] = []
    for (let i = 0; i + 1 < st.p.length && totalPoints < 2500; i += 2) {
      const x = Math.round(Math.min(1000, Math.max(0, Number(st.p[i]) || 0)))
      const y = Math.round(Math.min(1000, Math.max(0, Number(st.p[i + 1]) || 0)))
      p.push(x, y)
      totalPoints++
    }
    if (p.length >= 2) {
      out.push({
        c: /^#[0-9a-fA-F]{6}$/.test(st.c) ? st.c : '#111827',
        w: Math.min(60, Math.max(2, Number(st.w) || 8)),
        p,
      })
    }
  }
  return out
}

/** Odchod hráča v Čmáranici: kresliaci odíde počas kola → kolo sa zruší
 *  bez bodov a kreslí ďalší; hádajúci odíde → hrá sa ďalej; pod 2
 *  hráčov hra končí. Hráč sa len deaktivuje (K2). */
async function handleKresliLeave(game: Game, player: Player): Promise<void> {
  const players = await fetchPlayers(game.id)
  const remaining = players.filter((p) => p.id !== player.id)
  await supabase.from('players').update({ active: false, is_host: false }).eq('id', player.id)
  if (remaining.length === 0) {
    await supabase.from('games').delete().eq('id', game.id)
    return
  }
  if (player.is_host) {
    const nextHost = remaining[0]
    await supabase.from('players').update({ is_host: true }).eq('id', nextHost.id)
    await supabase.from('games').update({ host_player_id: nextHost.id }).eq('id', game.id)
  }
  if (game.status !== 'playing') return
  const state = await fetchKresliState(game.id)
  if (!state) return
  if (remaining.length < 2) {
    await updateKresli(game.id, (s) => {
      s.phase = 'finished'
      return s
    }).catch(() => null)
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    return
  }
  // Odídený vypadne z tímov aj z remizujúcich; ak v rozhodujúcom kole
  // ostane jediný remizujúci, vyhráva kontumáciou.
  const cleaned = await updateKresli(game.id, (s) => {
    delete s.teamOf[player.id]
    s.tiedIds = s.tiedIds.filter((id) => id !== player.id)
    delete s.lockouts[player.id]
    return s
  }).catch(() => null)
  const fresh = cleaned?.state ?? state
  if (fresh.decisive && fresh.tiedIds.length === 1 && !fresh.teamsEnabled) {
    await finishKresliGame(game)
    return
  }
  if (fresh.drawerId === player.id && (fresh.phase === 'picking' || fresh.phase === 'drawing')) {
    // Kolo sa zruší bez bodov; kreslí ďalší v rotácii.
    await startKresliRound(game, remaining, fresh, {
      decisive: fresh.decisive,
      tiedIds: fresh.tiedIds,
      sameRound: true,
    }).catch(() => undefined)
    return
  }
  // Hádajúci odišiel: ak už nemá kto hádať (napr. jediný spoluhráč
  // v tíme kresliaceho), kolo sa uzavrie bez bodov s odhalením.
  if (fresh.phase === 'drawing') {
    const guessers = remaining.filter((p) => kresliCanGuess(fresh, p.id))
    if (guessers.length === 0) {
      await endKresliRound(game, null).catch(() => false)
    }
  }
}

// ---------------------------------------------------------------------------
// Režim 🕵️ Hádaj kto — duel pre dvoch (11. 12. 2026)
// Rozhodnutia z brožúry brozurka-hadaj-kto prebíjajú návrh v1:
// magenta téma s neónovými akcentmi, detektív s lupou, 24 postáv 4×6,
// vlastný tajný výber (+ Náhodná), rovnaká postava oboch povolená,
// otázky ústne áno/nie, odpovedajúci ťukne ÁNO/NIE a posunie ťah,
// nesprávne hádanie = okamžitá prehra kola, cieľ 5/10/15 (predvolené 10),
// prvé kolo začína náhodne, ďalšie porazený, +1 bod navyše za správne
// uhádnutie do 5 otázok vrátane, bez časomiery, explicitný odchod =
// zostávajúci vyhráva len aktuálne kolo a zápas skončí bez víťaza (R10 B).
// Zostava sa generuje z čŕt každé kolo (F1 B) v tematickej sade z lobby
// (F1 C); poradie tvárí je na každom telefóne iné (F2 B, klient), sklápanie
// len ručné a lokálne (F3 A), počítadlo otázok až vo finále (F4 B),
// žiadny záznam odpovedí v UI (F5 C), ticho pri sklápaní aj ÁNO/NIE
// (D7 C, F6 C), vibrácia pri tvojom ťahu (F7 A), štatistiky + zdieľanie
// obrázka vo finále (F8 A), odveta (F9 A), emoji reakcie (F11 A),
// črty textom na podržanie (F12 A). Žiadne fotky/vlastné postavy (F10 NIE).
// ---------------------------------------------------------------------------

export const HADAJKTO_MISSING_MIGRATION_MSG =
  'Hádaj kto ešte nie je pripravené — v Supabase treba spustiť migráciu 0014: v dashboarde Supabase otvor SQL Editor, vlož obsah súboru supabase/migrations/0014_hadajkto_state.sql a stlač Run. Ostatné hry fungujú ďalej.'

function isMissingHadajKtoColumn(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  const code = (e as { code?: string })?.code ?? ''
  return code === 'PGRST204' || code === '42703' || msg.includes('hadajkto_state')
}

function parseHadajKto(raw: unknown): HadajKtoState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<HadajKtoState>
  if (typeof s.version !== 'number' || typeof s.phase !== 'string') return null
  return s as HadajKtoState
}

function cloneHadajKto(s: HadajKtoState): HadajKtoState {
  return JSON.parse(JSON.stringify(s)) as HadajKtoState
}

async function fetchHadajKtoState(gameId: string): Promise<HadajKtoState | null> {
  try {
    const { data, error } = await supabase
      .from('games')
      .select('hadajkto_state')
      .eq('id', gameId)
      .maybeSingle()
    if (error) return null
    return parseHadajKto((data as { hadajkto_state: unknown } | null)?.hadajkto_state)
  } catch {
    return null
  }
}

/** Verziou strážený zápis stavu Hádaj kto (vzor: updateKresli). */
async function updateHadajKto(
  gameId: string,
  mutate: (s: HadajKtoState) => HadajKtoState | null,
  tries = 5,
): Promise<{ state: HadajKtoState | null; changed: boolean }> {
  for (let attempt = 0; attempt < tries; attempt++) {
    const current = await fetchHadajKtoState(gameId)
    if (!current) return { state: null, changed: false }
    const next = mutate(cloneHadajKto(current))
    if (!next) return { state: current, changed: false }
    next.version = current.version + 1
    const { data: updated, error: upErr } = await supabase
      .from('games')
      .update({ hadajkto_state: next })
      .eq('id', gameId)
      .eq('hadajkto_state->>version', String(current.version))
      .select('hadajkto_state')
      .maybeSingle()
    if (upErr) {
      if (isMissingHadajKtoColumn(upErr)) return { state: null, changed: false }
      throw upErr
    }
    if (updated) {
      return {
        state: parseHadajKto((updated as { hadajkto_state: unknown }).hadajkto_state),
        changed: true,
      }
    }
    // 0 riadkov = verzia sa medzitým zmenila → znova s čerstvým stavom.
  }
  throw new Error('Stav Hádaj kto sa nepodarilo aktualizovať — skús to znova.')
}

function emptyHadajKtoState(): HadajKtoState {
  return {
    version: 1,
    phase: 'lobby',
    theme: 'krcma',
    round: 0,
    roundSeq: 0,
    roster: [],
    seed: '',
    picks: {},
    starterId: null,
    turnPlayerId: null,
    questionCounts: {},
    lastGuess: null,
    roundWinnerId: null,
    lastPoints: {},
    history: [],
    reaction: null,
    matchWinnerId: null,
    endedByLeave: false,
    leftPlayerId: null,
  }
}

/** Klientsky pohľad na Hádaj kto (tajnosť výberov aj počtov otázok). */
function hadajKtoView(
  state: HadajKtoState | null,
  me: Player,
  players: Player[],
): HadajKtoView | null {
  if (!state) return null
  const byId = new Map(players.map((p) => [p.id, p]))
  const opponent = players.find((p) => p.id !== me.id && p.active) ??
    players.find((p) => p.id !== me.id)
  const revealed = state.phase === 'reveal' || state.phase === 'finished'
  const nameOf = (id: string | null | undefined) => (id ? (byId.get(id)?.name ?? '???') : null)
  let stats: HadajKtoView['stats'] = null
  if (state.phase === 'finished' && state.history.length > 0) {
    const rounds = state.history.length
    const totalQ = state.history.reduce(
      (sum, h) => sum + Object.values(h.questions).reduce((a, b) => a + b, 0),
      0,
    )
    const perPlayer = new Map<string, number>()
    for (const h of state.history) {
      for (const [id, q] of Object.entries(h.questions)) {
        perPlayer.set(id, (perPlayer.get(id) ?? 0) + q)
      }
    }
    const fastest = [...state.history].sort(
      (a, b) =>
        Object.values(a.questions).reduce((x, y) => x + y, 0) -
        Object.values(b.questions).reduce((x, y) => x + y, 0),
    )[0]
    stats = {
      rounds,
      avgQuestionsPerRound: Math.round((totalQ / rounds) * 10) / 10,
      avgQuestions: [...perPlayer.entries()].map(([id, q]) => ({
        name: nameOf(id) ?? '???',
        avg: Math.round((q / rounds) * 10) / 10,
      })),
      fastestRound: fastest
        ? {
            round: fastest.round,
            winnerName: nameOf(fastest.winnerId) ?? '???',
            questions: Object.values(fastest.questions).reduce((a, b) => a + b, 0),
          }
        : null,
    }
  }
  return {
    phase: state.phase,
    theme: state.theme,
    round: state.round,
    roundSeq: state.roundSeq ?? 0,
    roster: state.roster ?? [],
    myPickId: state.picks?.[me.id] ?? null,
    opponentPicked: opponent ? !!(state.picks?.[opponent.id]) : false,
    opponentName: opponent?.name ?? null,
    opponentPickId: revealed && opponent ? (state.picks?.[opponent.id] ?? null) : null,
    myName: me.name,
    turnName: nameOf(state.turnPlayerId),
    isMyTurn: state.phase === 'playing' && state.turnPlayerId === me.id,
    starterName: nameOf(state.starterId),
    lastGuess: state.lastGuess
      ? {
          byName: nameOf(state.lastGuess.byPlayerId) ?? '???',
          characterId: state.lastGuess.characterId,
          correct: state.lastGuess.correct,
        }
      : null,
    roundWinnerName: nameOf(state.roundWinnerId),
    iWonRound: state.roundWinnerId ? state.roundWinnerId === me.id : null,
    lastPoints: Object.entries(state.lastPoints ?? {})
      .map(([id, points]) => ({ name: nameOf(id) ?? '???', points }))
      .filter((p) => p.points > 0),
    reaction: state.reaction
      ? {
          byName: nameOf(state.reaction.byPlayerId) ?? '???',
          emoji: state.reaction.emoji,
          seq: state.reaction.seq,
          mine: state.reaction.byPlayerId === me.id,
        }
      : null,
    matchWinnerName: nameOf(state.matchWinnerId),
    iWonMatch: state.matchWinnerId ? state.matchWinnerId === me.id : null,
    endedByLeave: !!state.endedByLeave,
    leftName: nameOf(state.leftPlayerId),
    stats,
  }
}

/** Body Hádaj kto: total_points (zápas) aj score (vzor ostatných režimov). */
async function addHadajKtoPoints(playerId: string, points: number): Promise<void> {
  const { data } = await supabase
    .from('players')
    .select('total_points, score')
    .eq('id', playerId)
    .single()
  const row = data as { total_points?: number; score?: number } | null
  await supabase
    .from('players')
    .update({ total_points: (row?.total_points ?? 0) + points })
    .eq('id', playerId)
  // score je len zrkadlo pre poradia; bez stĺpca (pred migráciou 0010)
  // sa chyba ticho ignoruje, total_points už je zapísané.
  await supabase
    .from('players')
    .update({ score: (row?.score ?? 0) + points })
    .eq('id', playerId)
}

/** Rozdá nové kolo: nová generovaná zostava (F1 B) v zvolenej sade (F1 C),
 *  obaja naraz tajný výber. prev nesie nastavenia a históriu zápasu. */
async function startHadajKtoRound(
  game: Game,
  players: Player[],
  prev: HadajKtoState,
  opts: { round: number; starterId: string },
): Promise<HadajKtoState> {
  const state = cloneHadajKto(prev)
  state.phase = 'picking'
  state.round = opts.round
  state.roundSeq = (prev.roundSeq ?? 0) + 1
  state.seed = `${game.id}:${state.roundSeq}:${Date.now()}:${Math.random().toString(36).slice(2)}`
  state.roster = generateHadajKtoRoster(state.theme, state.seed)
  state.picks = Object.fromEntries(players.map((p) => [p.id, null]))
  state.starterId = opts.starterId
  state.turnPlayerId = null
  state.questionCounts = Object.fromEntries(players.map((p) => [p.id, 0]))
  state.lastGuess = null
  state.roundWinnerId = null
  state.lastPoints = {}
  state.matchWinnerId = null
  state.endedByLeave = false
  state.leftPlayerId = null
  state.version = prev.version + 1
  const { error } = await supabase
    .from('games')
    .update({ hadajkto_state: state })
    .eq('id', game.id)
  if (error) {
    if (isMissingHadajKtoColumn(error)) throw new Error(HADAJKTO_MISSING_MIGRATION_MSG)
    throw new Error('Kolo Hádaj kto sa nepodarilo rozdávať.')
  }
  return state
}

/** Nastavenia Hádaj kto v lobby (hostiteľ): cieľové skóre a tematická sada. */
export async function updateHadajKtoSettings(
  code: string,
  token: string,
  opts: { targetScore?: number; theme?: HadajKtoTheme },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'hadajkto') throw new Error('Toto nie je režim Hádaj kto.')
  if (opts.targetScore !== undefined) {
    if (![5, 10, 15].includes(opts.targetScore)) {
      throw new Error('Cieľové skóre je 5, 10 alebo 15.')
    }
    const { error } = await supabase
      .from('games')
      .update({ target_score: opts.targetScore })
      .eq('id', game.id)
    if (error) throw new Error('Nastavenia sa nepodarilo uložiť.')
  }
  if (opts.theme !== undefined) {
    if (!['krcma', 'sport', 'rozpravka'].includes(opts.theme)) {
      throw new Error('Neznáma sada postáv.')
    }
    const prev = parseHadajKto(game.hadajkto_state)
    if (!prev) throw new Error(HADAJKTO_MISSING_MIGRATION_MSG)
    const next = cloneHadajKto(prev)
    next.theme = opts.theme
    next.version = prev.version + 1
    const { error } = await supabase
      .from('games')
      .update({ hadajkto_state: next })
      .eq('id', game.id)
    if (error) {
      if (isMissingHadajKtoColumn(error)) throw new Error(HADAJKTO_MISSING_MIGRATION_MSG)
      throw new Error('Nastavenia sa nepodarilo uložiť.')
    }
  }
}

/** Tajný výber postavy (R2 A). Rovnaká postava oboch je povolená (R3 A) —
 *  appka výber nikdy neodmietne kvôli súperovi, nič sa neprezradí.
 *  Keď vyberú obaja, kolo sa rozbehne a ťah má začínajúci hráč (R7 A). */
export async function pickHadajKtoCharacter(
  code: string,
  token: string,
  characterId: string,
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'hadajkto') throw new Error('Toto nie je režim Hádaj kto.')
  const players = await fetchPlayers(game.id)
  const { changed } = await updateHadajKto(game.id, (s) => {
    if (s.phase !== 'picking') return null
    if (!s.roster.some((c) => c.id === characterId)) {
      throw new Error('Táto postava v zostave nie je.')
    }
    if (s.picks[me.id]) return null
    s.picks = { ...s.picks, [me.id]: characterId }
    if (players.every((p) => s.picks[p.id])) {
      s.phase = 'playing'
      s.turnPlayerId = s.starterId ?? players[0].id
    }
    return s
  })
  if (!changed) throw new Error('Postavu si už vybral, alebo kolo práve nebeží.')
}

/** Odpoveď na ústnu otázku (R4 A): odpovedajúci (nie hráč na ťahu) ťukne
 *  ÁNO/NIE, otázka sa započíta pýtajúcemu a ťah prejde na odpovedajúceho.
 *  Odpoveď sa v UI nikde nezobrazuje ako záznam (F5 C). */
export async function answerHadajKtoQuestion(
  code: string,
  token: string,
  _answer: boolean,
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'hadajkto') throw new Error('Toto nie je režim Hádaj kto.')
  const { changed } = await updateHadajKto(game.id, (s) => {
    if (s.phase !== 'playing' || !s.turnPlayerId) return null
    if (s.turnPlayerId === me.id) {
      throw new Error('Teraz sa pýtaš ty — odpovedá súper.')
    }
    const asker = s.turnPlayerId
    s.questionCounts = {
      ...s.questionCounts,
      [asker]: (s.questionCounts[asker] ?? 0) + 1,
    }
    s.turnPlayerId = me.id
    return s
  })
  if (!changed) throw new Error('Kolo práve nebeží.')
}

/** Hádanie postavy hráčom na ťahu. Kontrola proti súperovmu tajnému výberu
 *  prebehne tu (klient výsledok vopred nepozná). Správne = výhra kola
 *  +1 bod, do 5 otázok vrátane +1 bonus navyše (R8 A). Nesprávne =
 *  okamžitá prehra kola, bod má súper (R5 A). Pri cieli zápas končí. */
export async function guessHadajKtoCharacter(
  code: string,
  token: string,
  characterId: string,
): Promise<'correct' | 'wrong'> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'hadajkto') throw new Error('Toto nie je režim Hádaj kto.')
  const players = await fetchPlayers(game.id)
  const opponent = players.find((p) => p.id !== me.id)
  if (!opponent) throw new Error('Súper v hre nie je.')
  let result: 'correct' | 'wrong' = 'wrong'
  let winnerId = ''
  let points = 0
  const { changed } = await updateHadajKto(game.id, (s) => {
    if (s.phase !== 'playing') return null
    if (s.turnPlayerId !== me.id) throw new Error('Hádať môže len hráč na ťahu.')
    if (!s.roster.some((c) => c.id === characterId)) {
      throw new Error('Táto postava v zostave nie je.')
    }
    const correct = s.picks[opponent.id] === characterId
    result = correct ? 'correct' : 'wrong'
    winnerId = correct ? me.id : opponent.id
    const loserId = correct ? opponent.id : me.id
    points = correct && (s.questionCounts[me.id] ?? 0) <= 5 ? 2 : 1
    s.phase = 'reveal'
    s.turnPlayerId = null
    s.lastGuess = { byPlayerId: me.id, characterId, correct }
    s.roundWinnerId = winnerId
    s.lastPoints = { [winnerId]: points }
    s.history = [
      ...s.history,
      {
        round: s.round,
        winnerId,
        loserId,
        questions: { ...s.questionCounts },
        correctGuess: correct,
        points,
      },
    ]
    return s
  })
  if (!changed) throw new Error('Kolo medzitým skončilo.')
  await addHadajKtoPoints(winnerId, points)
  // Finále pri cieľovom skóre — boduje len víťaz kola, takže pri cieli
  // vždy vedie a remíza zápasu nemôže vzniknúť.
  const freshPlayers = await fetchPlayers(game.id)
  const winner = freshPlayers.find((p) => p.id === winnerId)
  const target = game.target_score ?? 10
  if (winner && winner.total_points >= target) {
    await updateHadajKto(game.id, (s) => {
      if (s.phase !== 'reveal') return null
      s.phase = 'finished'
      s.matchWinnerId = winnerId
      return s
    }).catch(() => null)
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
  return result
}

/** Ďalšie kolo z odhalenia — začína porazený predošlého kola (R7 A),
 *  nová generovaná zostava. Ťuknúť môže ktorýkoľvek z dvojice. */
export async function nextHadajKtoRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'hadajkto') throw new Error('Toto nie je režim Hádaj kto.')
  const state = await fetchHadajKtoState(game.id)
  if (!state || state.phase !== 'reveal') throw new Error('Kolo ešte neskončilo.')
  const players = await fetchPlayers(game.id)
  if (players.length !== 2) throw new Error('Hádaj kto hrajú presne dvaja hráči.')
  const loser = players.find((p) => p.id !== state.roundWinnerId) ?? me
  await startHadajKtoRound(game, players, state, {
    round: state.round + 1,
    starterId: loser.id,
  })
}

/** Emoji reakcia súperovi (F11 A, ako v klasike). */
export async function reactHadajKto(
  code: string,
  token: string,
  emoji: string,
): Promise<void> {
  if (!(REACTION_EMOJIS as readonly string[]).includes(emoji)) {
    throw new Error('Táto reakcia nie je v ponuke.')
  }
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'hadajkto') throw new Error('Toto nie je režim Hádaj kto.')
  await updateHadajKto(game.id, (s) => {
    s.reaction = { byPlayerId: me.id, emoji, seq: (s.reaction?.seq ?? 0) + 1 }
    return s
  })
}

/** Explicitný odchod v Hádaj kto (R10 B): zostávajúci vyhráva len aktuálne
 *  kolo (+1 bod, ak kolo bežalo), zápas sa ukončí bez celkového víťaza.
 *  V lobby odchod zápas neukončí — zostávajúci čaká na nového súpera.
 *  Výpadok spojenia odchod nie je; session aj doska sa obnovia. */
async function handleHadajKtoLeave(game: Game, player: Player): Promise<void> {
  const players = await fetchPlayers(game.id)
  const remaining = players.filter((p) => p.id !== player.id)
  await supabase.from('players').update({ active: false, is_host: false }).eq('id', player.id)
  if (remaining.length === 0) {
    await supabase.from('games').delete().eq('id', game.id)
    return
  }
  if (player.is_host) {
    const nextHost = remaining[0]
    await supabase.from('players').update({ is_host: true }).eq('id', nextHost.id)
    await supabase.from('games').update({ host_player_id: nextHost.id }).eq('id', game.id)
  }
  if (game.status !== 'playing') return
  const state = await fetchHadajKtoState(game.id)
  if (!state) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    return
  }
  const winner = remaining[0]
  const roundRunning = state.phase === 'picking' || state.phase === 'playing'
  const { changed } = await updateHadajKto(game.id, (s) => {
    if (s.phase === 'finished') return null
    if (roundRunning) {
      s.roundWinnerId = winner.id
      s.lastPoints = { [winner.id]: 1 }
      s.history = [
        ...s.history,
        {
          round: s.round,
          winnerId: winner.id,
          loserId: player.id,
          questions: { ...s.questionCounts },
          correctGuess: null,
          points: 1,
        },
      ]
    }
    s.phase = 'finished'
    s.turnPlayerId = null
    s.matchWinnerId = null
    s.endedByLeave = true
    s.leftPlayerId = player.id
    return s
  }).catch(() => ({ state: null, changed: false }))
  if (changed && roundRunning) await addHadajKtoPoints(winner.id, 1)
  await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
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

/** Pripočíta hráčovi body v klasickom režime (návrh č. 8): total_points
 *  (celkový počet bodov večera) vždy; score (body aktuálneho kola) len
 *  keď stĺpec players.score existuje (migrácia 0010).
 *  Nikdy nevyhodí chybu — bodovanie nesmie pokaziť potvrdenie ani vzdanie
 *  sa (stav misie je už zapísaný). */
async function addClassicPoints(playerId: string, points: number): Promise<void> {
  try {
    const { data } = await supabase.from('players').select('total_points').eq('id', playerId).single()
    const total = ((data as { total_points?: number } | null)?.total_points ?? 0) + points
    await supabase.from('players').update({ total_points: total }).eq('id', playerId)
  } catch {
    // Body sa stratia len vtedy, keď zlyhá aj zápis total_points — misia je už hotová.
  }
  try {
    const { data } = await supabase.from('players').select('score').eq('id', playerId).single()
    const row = data as { score?: number } | null
    if (row && typeof row.score === 'number') {
      await supabase.from('players').update({ score: row.score + points }).eq('id', playerId)
    }
  } catch {
    // Stĺpec score ešte neexistuje (migrácia 0010) — body kola sa počítajú z misií.
  }
}

/** Nová misia pre lovca po splnení/vzdaní — náhodný iný hráč,
 *  okrem cieľa bezprostredne predchádzajúcej misie (návrh č. 7). */
async function dealNextMission(gameId: string, hunter: Player, round: number): Promise<void> {
  const players = await fetchPlayers(gameId)
  if (players.length < 2) return
  const prevTargetId = await latestMissionTargetId(gameId, hunter.id)
  const target = randomOtherPlayerNoRepeat(players, hunter.id, prevTargetId)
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
  // Cieľ dostane +1 bod — zapíše sa hráčovi (návrh č. 8), aby prežil
  // aj vymazanie misií pri odchode; lovec dostane novú misiu.
  await addClassicPoints(mission.target_id, 1)
  await dealNextMission(game.id, me, game.round)
}

/**
 * Výmena úlohy 1× za večer (zadarmo — na rozdiel od vzdania sa cieľ
 * nedostane bod). Aktuálna misia sa označí statusom 'swapped' a lovec
 * dostane novú misiu rovnakou logikou ako po splnení/vzdaní.
 * Vyžaduje migráciu 0006 (status 'swapped' v CHECK obmedzení).
 */
export async function swapMission(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const mission = await myCurrentMission(game.id, me.id)
  if (!mission || mission.status !== 'active') {
    throw new Error('Nemáš aktívnu úlohu na výmenu.')
  }
  const { data: swapped } = await supabase
    .from('missions')
    .select('id')
    .eq('game_id', game.id)
    .eq('hunter_id', me.id)
    .eq('status', 'swapped')
    .limit(1)
    .maybeSingle()
  if (swapped) throw new Error('Úlohu si už raz vymenil.')
  const { error } = await supabase
    .from('missions')
    .update({ status: 'swapped' })
    .eq('id', mission.id)
  if (error) throw new Error('Výmenu úlohy sa nepodarilo.')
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
    if (hunter) {
      // Návrh č. 8: bod sa zapíše hráčovi, aby prežil aj vymazanie misií pri odchode.
      await addClassicPoints(hunter.id, 1)
      await dealNextMission(game.id, hunter, game.round)
    }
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
  if (game.mode === 'kresli') {
    // Predčasný koniec hostiteľom: fáza finished odhalí slovo aj galériu;
    // rozstrel klasiky sa Čmáranice netýka (remízu na cieli rieši F9 C).
    await updateKresli(game.id, (s) => {
      s.phase = 'finished'
      return s
    }).catch(() => null)
  }
  if (game.mode === 'hadajkto') {
    // Predčasný koniec hostiteľom: fáza finished odhalí obe postavy;
    // víťazom zápasu je hráč s vyšším skóre (pri remíze nikto).
    const playersNow = await fetchPlayers(game.id)
    const sorted = [...playersNow].sort((a, b) => b.total_points - a.total_points)
    const leader =
      sorted.length > 0 && (sorted.length === 1 || sorted[0].total_points > sorted[1].total_points)
        ? sorted[0].id
        : null
    await updateHadajKto(game.id, (s) => {
      s.phase = 'finished'
      s.matchWinnerId = leader
      return s
    }).catch(() => null)
  }
  // Remíza na prvom mieste → rozstrel; inak obyčajný koniec ako doteraz.
  const [players, missions] = await Promise.all([fetchPlayers(game.id), fetchMissions(game.id)])
  if (game.mode === 'classic' && (await tryStartTiebreak(game, players, missions))) return
  const { error } = await supabase
    .from('games')
    .update({ status: 'finished' })
    .eq('id', game.id)
  if (error) throw new Error('Hru sa nepodarilo ukončiť.')
}

// ---------------------------------------------------------------------------
// Rozstrel pri remíze (od 10. 12. 2026)
// ---------------------------------------------------------------------------
// Keď hra skončí remízou na prvom mieste (2+ hráčov s rovnakým najvyšším
// skóre > 0), status je 'finished' a navyše sa nastaví games.tiebreak_state
// (JSONB, migrácia 0009). Rozstrel má fázy: choose → tictactoe | quiz → done
// (alebo cancelled, keď odídu všetci remizujúci). Bez migrácie stĺpec
// neexistuje — vtedy tryStartTiebreak zlyhá ticho a hra skončí ako doteraz
// (spoločné víťazstvo). Zápisy stavu používajú optimistickú konkurenciu
// cez `version` (filter tiebreak_state->>version), aby sa pri súbežných
// odpovediach/ťahoch nestratil ani jeden zápis.

export type TiebreakPhase = 'choose' | 'tictactoe' | 'quiz' | 'done' | 'cancelled'
export type TiebreakKind = 'tictactoe' | 'quiz'

export interface BracketDuel {
  a: string
  /** null = voľný žreb (bye): hráč a postupuje bez duelu. */
  b: string | null
  winnerId: string | null
}

export interface TicTacToeDuel {
  a: string
  b: string
  /** 9 políčok: '' | 'X' | 'O'. */
  board: string[]
  xId: string
  turnId: string
  roundsWon: Record<string, number>
  roundNo: number
  drawsInRow: number
  roundOver: boolean
  roundWinnerId: string | null
  roundDraw: boolean
}

export interface QuizAnswer {
  playerId: string
  choice: number
}

export interface QuizState {
  questionNo: number
  questionId: number
  deadline: string
  answers: QuizAnswer[]
  usedIds: number[]
  closed: boolean
  winnerId: string | null
}

export interface TiebreakState {
  version: number
  tiedIds: string[]
  tiedScore: number
  phase: TiebreakPhase
  kind: TiebreakKind | null
  winnerId: string | null
  winDetail: string | null
  bracket: { rounds: BracketDuel[][]; currentRound: number; currentDuel: number } | null
  duel: TicTacToeDuel | null
  quiz: QuizState | null
}

/** Klientsky pohľad na otázku — bez správnej odpovede, kým je otvorená. */
export interface TiebreakQuizView {
  questionNo: number
  questionId: number
  deadline: string
  answeredIds: string[]
  myChoice: number | null
  closed: boolean
  correctIndex: number | null
  winnerId: string | null
}

export interface TiebreakView {
  tiedIds: string[]
  tiedScore: number
  phase: TiebreakPhase
  kind: TiebreakKind | null
  winnerId: string | null
  winDetail: string | null
  bracket: TiebreakState['bracket']
  duel: TicTacToeDuel | null
  quiz: TiebreakQuizView | null
}

function parseTiebreak(raw: unknown): TiebreakState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<TiebreakState>
  if (typeof s.version !== 'number' || !Array.isArray(s.tiedIds) || typeof s.phase !== 'string') {
    return null
  }
  return s as TiebreakState
}

/** Chyba „stĺpec neexistuje" (PostgREST PGRST204) — rozstrel ešte nie je
 *  namigrovaný; volajúci má degradovať na staré správanie, nie padať. */
function isMissingTiebreakColumn(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  const code = (e as { code?: string })?.code ?? ''
  return code === 'PGRST204' || msg.includes('tiebreak_state')
}

function cloneTiebreak(tb: TiebreakState): TiebreakState {
  return JSON.parse(JSON.stringify(tb)) as TiebreakState
}

/** Verziou strážený zápis stavu rozstrelu. Vráti nový stav, alebo null keď
 *  rozstrel medzitým zmizol / stĺpec neexistuje. Pri konflikte verzie
 *  (0 riadkov) skúsi znova s čerstvým stavom. */
async function updateTiebreak(
  gameId: string,
  mutate: (tb: TiebreakState) => TiebreakState | null,
  tries = 5,
): Promise<TiebreakState | null> {
  for (let attempt = 0; attempt < tries; attempt++) {
    const { data, error } = await supabase
      .from('games')
      .select('tiebreak_state')
      .eq('id', gameId)
      .maybeSingle()
    if (error) {
      if (isMissingTiebreakColumn(error)) return null
      throw error
    }
    const current = parseTiebreak((data as { tiebreak_state: unknown } | null)?.tiebreak_state)
    if (!current) return null
    const next = mutate(cloneTiebreak(current))
    if (!next) return current
    next.version = current.version + 1
    const { data: updated, error: upErr } = await supabase
      .from('games')
      .update({ tiebreak_state: next })
      .eq('id', gameId)
      .eq('tiebreak_state->>version', String(current.version))
      .select('tiebreak_state')
      .maybeSingle()
    if (upErr) {
      if (isMissingTiebreakColumn(upErr)) return null
      throw upErr
    }
    if (updated) {
      return parseTiebreak((updated as { tiebreak_state: unknown }).tiebreak_state)
    }
    // 0 riadkov = verzia sa medzitým zmenila → znova s čerstvým stavom.
  }
  throw new Error('Rozstrel sa nepodarilo aktualizovať — skús to znova.')
}

function hashSeed(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Deterministický výber otázky (rovnaký vstup → rovnaká otázka), aby
 *  súbežné uzavretie otázky z viacerých telefónov dalo rovnaký výsledok. */
function pickQuestionId(usedIds: number[], seedStr: string): number {
  const used = new Set(usedIds)
  const available = TIEBREAK_QUESTIONS.map((q) => q.id).filter((id) => !used.has(id))
  const pool = available.length > 0 ? available : TIEBREAK_QUESTIONS.map((q) => q.id)
  return pool[hashSeed(seedStr) % pool.length]
}

function newQuiz(gameId: string, questionNo: number, usedIds: number[]): QuizState {
  const questionId = pickQuestionId(usedIds, `${gameId}:${questionNo}`)
  return {
    questionNo,
    questionId,
    deadline: new Date(Date.now() + TIEBREAK_QUIZ_SECONDS * 1000).toISOString(),
    answers: [],
    usedIds: [...usedIds, questionId],
    closed: false,
    winnerId: null,
  }
}

const TTT_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

function tttWinner(board: string[]): 'X' | 'O' | null {
  for (const [a, b, c] of TTT_LINES) {
    if (board[a] !== '' && board[a] === board[b] && board[a] === board[c]) {
      return board[a] as 'X' | 'O'
    }
  }
  return null
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Jedno kolo pavúka: náhodné dvojice; pri nepárnom počte posledný hráč
 *  dostane voľný žreb (bye) — jeho duel má winnerId hneď nastavené. */
function buildBracketRound(ids: string[]): BracketDuel[] {
  const s = shuffle(ids)
  const duels: BracketDuel[] = []
  for (let i = 0; i < s.length; i += 2) {
    if (i + 1 < s.length) duels.push({ a: s[i], b: s[i + 1], winnerId: null })
    else duels.push({ a: s[i], b: null, winnerId: s[i] })
  }
  return duels
}

function initDuel(a: string, b: string): TicTacToeDuel {
  const xId = Math.random() < 0.5 ? a : b
  return {
    a,
    b,
    board: Array(9).fill(''),
    xId,
    turnId: xId,
    roundsWon: {},
    roundNo: 1,
    drawsInRow: 0,
    roundOver: false,
    roundWinnerId: null,
    roundDraw: false,
  }
}

/** Po víťazovi duelu: posun pavúka (ďalší duel / ďalšie kolo / šampión).
 *  Vráti, ako sa rozstrel posunul. */
function advanceBracket(
  tb: TiebreakState,
  duelWinnerId: string,
): 'continue' | 'champion' | 'cancelled' {
  const bracket = tb.bracket
  if (!bracket) return 'cancelled'
  const round = bracket.rounds[bracket.currentRound]
  round[bracket.currentDuel].winnerId = duelWinnerId
  const nextIdx = round.findIndex((d) => d.winnerId === null)
  if (nextIdx !== -1) {
    bracket.currentDuel = nextIdx
    const next = round[nextIdx]
    tb.duel = next.b ? initDuel(next.a, next.b) : null
    return 'continue'
  }
  // Kolo dohrané — víťazi postupujú (len tí, čo sú ešte v hre).
  const winners = round
    .map((d) => d.winnerId)
    .filter((id): id is string => id !== null && tb.tiedIds.includes(id))
  if (winners.length === 0) {
    tb.phase = 'cancelled'
    tb.duel = null
    return 'cancelled'
  }
  if (winners.length === 1) {
    tb.phase = 'done'
    tb.winnerId = winners[0]
    tb.duel = null
    return 'champion'
  }
  const nextRound = buildBracketRound(winners)
  bracket.rounds.push(nextRound)
  bracket.currentRound = bracket.rounds.length - 1
  const firstIdx = nextRound.findIndex((d) => d.winnerId === null)
  bracket.currentDuel = firstIdx
  const first = nextRound[firstIdx]
  tb.duel = first.b ? initDuel(first.a, first.b) : null
  return 'continue'
}

/** Odchod remizujúceho hráča počas rozstrelu: kontumácia. */
function applyTiebreakLeave(tb: TiebreakState, playerId: string): void {
  tb.tiedIds = tb.tiedIds.filter((id) => id !== playerId)
  if (tb.quiz) tb.quiz.answers = tb.quiz.answers.filter((a) => a.playerId !== playerId)
  if (tb.tiedIds.length === 0) {
    tb.phase = 'cancelled'
    tb.duel = null
    return
  }
  if (tb.tiedIds.length === 1) {
    tb.phase = 'done'
    tb.winnerId = tb.tiedIds[0]
    tb.winDetail = 'Kontumácia — ostatní remizujúci odišli'
    tb.duel = null
    return
  }
  if (tb.phase === 'tictactoe' && tb.bracket && tb.duel) {
    const duel = tb.duel
    if (duel.a === playerId || duel.b === playerId) {
      const opponent = duel.a === playerId ? duel.b : duel.a
      const res = advanceBracket(tb, opponent)
      if (res === 'champion') tb.winDetail = 'Kontumácia — súper odišiel'
      return
    }
  }
  if (tb.phase === 'tictactoe' && tb.bracket) {
    // Odchod z čakajúceho duelu v aktuálnom kole → súper postupuje.
    const round = tb.bracket.rounds[tb.bracket.currentRound]
    for (const d of round) {
      if (d.winnerId === null && (d.a === playerId || d.b === playerId)) {
        d.winnerId = d.a === playerId ? (d.b ?? d.a) : d.a
      }
    }
  }
}

/** Spustenie rozstrelu pri remíze (2+ hráčov s rovnakým najvyšším skóre > 0).
 *  Vráti true, keď sa rozstrel spustil. Nikdy nevyhodí chybu — pri akomkoľvek
 *  probléme (aj chýbajúcom stĺpci pred migráciou) vráti false a hra skončí
 *  ako doteraz so spoločným víťazstvom. */
async function tryStartTiebreak(
  game: Game,
  players: Player[],
  missions: Mission[],
): Promise<boolean> {
  try {
    const scores = new Map(players.map((p) => [p.id, computeStats(p.id, missions, game.round).score]))
    const max = players.length > 0 ? Math.max(...players.map((p) => scores.get(p.id) ?? 0)) : 0
    if (max <= 0) return false
    const tied = players.filter((p) => (scores.get(p.id) ?? 0) === max)
    if (tied.length < 2) return false
    const state: TiebreakState = {
      version: 1,
      tiedIds: tied.map((p) => p.id),
      tiedScore: max,
      phase: 'choose',
      kind: null,
      winnerId: null,
      winDetail: null,
      bracket: null,
      duel: null,
      quiz: null,
    }
    const { error } = await supabase
      .from('games')
      .update({ status: 'finished', tiebreak_state: state })
      .eq('id', game.id)
    if (error) {
      if (isMissingTiebreakColumn(error)) return false
      throw error
    }
    return true
  } catch (e) {
    console.warn('Rozstrel sa nepodarilo spustiť:', e)
    return false
  }
}

/** Hostiteľ vyberie minihru rozstrelu na obrazovke remízy. */
export async function chooseTiebreak(
  code: string,
  token: string,
  kind: TiebreakKind,
): Promise<void> {
  const { game, me } = await loadGame(code, token, false)
  if (!me.is_host) throw new Error('Rozstrel vyberá hostiteľ.')
  if (game.status !== 'finished') throw new Error('Rozstrel sa dá vybrať až po skončení hry.')
  if (kind !== 'tictactoe' && kind !== 'quiz') throw new Error('Neznáma minihra rozstrelu.')
  const updated = await updateTiebreak(game.id, (tb) => {
    if (tb.phase !== 'choose') throw new Error('Rozstrel už bol vybraný.')
    tb.kind = kind
    if (kind === 'tictactoe') {
      const round = buildBracketRound(tb.tiedIds)
      tb.bracket = { rounds: [round], currentRound: 0, currentDuel: 0 }
      const first = round[0]
      tb.duel = first.b ? initDuel(first.a, first.b) : null
      tb.phase = 'tictactoe'
    } else {
      tb.quiz = newQuiz(game.id, 1, [])
      tb.phase = 'quiz'
    }
    return tb
  })
  if (!updated) throw new Error('Rozstrel práve nie je dostupný.')
}

/** Ťah v piškvorkách: len duelant, len keď je na rade, len na voľné políčko. */
export async function playTicTacToe(code: string, token: string, cell: number): Promise<void> {
  const { game, me } = await loadGame(code, token, false)
  if (game.status !== 'finished') throw new Error('Rozstrel práve nebeží.')
  if (!Number.isInteger(cell) || cell < 0 || cell > 8) throw new Error('Zlé políčko.')
  const updated = await updateTiebreak(game.id, (tb) => {
    if (tb.phase !== 'tictactoe' || !tb.duel) throw new Error('Piškvorky práve nebežia.')
    const duel = tb.duel
    if (duel.roundOver) throw new Error('Kolo sa skončilo — čaká sa na ďalšie.')
    if (me.id !== duel.a && me.id !== duel.b) throw new Error('V tomto dueli nehráš.')
    if (duel.turnId !== me.id) throw new Error('Teraz nie si na rade.')
    if (duel.board[cell] !== '') throw new Error('Toto políčko je už obsadené.')
    const symbol = me.id === duel.xId ? 'X' : 'O'
    duel.board[cell] = symbol
    const win = tttWinner(duel.board)
    if (win) {
      const winnerId = win === 'X' ? duel.xId : duel.xId === duel.a ? duel.b : duel.a
      const loserId = winnerId === duel.a ? duel.b : duel.a
      duel.roundOver = true
      duel.roundWinnerId = winnerId
      duel.roundDraw = false
      duel.roundsWon[winnerId] = (duel.roundsWon[winnerId] ?? 0) + 1
      if (duel.roundsWon[winnerId] >= 2) {
        const res = advanceBracket(tb, winnerId)
        if (res === 'champion') {
          tb.winDetail = `Piškvorky ${duel.roundsWon[winnerId]}:${duel.roundsWon[loserId] ?? 0} na kolá`
        }
      }
    } else if (duel.board.every((c) => c !== '')) {
      duel.roundOver = true
      duel.roundWinnerId = null
      duel.roundDraw = true
      duel.drawsInRow += 1
      if (duel.drawsInRow >= 3) {
        // Tri remízy za sebou — rozhodne vedomostná otázka pre všetkých remizujúcich.
        tb.kind = 'quiz'
        tb.phase = 'quiz'
        tb.duel = null
        tb.bracket = null
        tb.quiz = newQuiz(game.id, 1, [])
      }
    } else {
      duel.turnId = duel.turnId === duel.a ? duel.b : duel.a
    }
    return tb
  })
  if (!updated) throw new Error('Rozstrel práve nie je dostupný.')
}

/** Spustenie ďalšieho kola piškvoriek po dohranom kole (duelant alebo hostiteľ). */
export async function nextTicTacToeRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token, false)
  if (game.status !== 'finished') throw new Error('Rozstrel práve nebeží.')
  const updated = await updateTiebreak(game.id, (tb) => {
    if (tb.phase !== 'tictactoe' || !tb.duel) throw new Error('Piškvorky práve nebežia.')
    const duel = tb.duel
    if (!duel.roundOver) throw new Error('Kolo ešte neskončilo.')
    if ((duel.roundsWon[duel.a] ?? 0) >= 2 || (duel.roundsWon[duel.b] ?? 0) >= 2) {
      throw new Error('Duel je už rozhodnutý.')
    }
    const isDuelist = me.id === duel.a || me.id === duel.b
    if (!isDuelist && !me.is_host) {
      throw new Error('Ďalšie kolo môže spustiť len duelant alebo hostiteľ.')
    }
    const next = initDuel(duel.a, duel.b)
    next.roundsWon = { ...duel.roundsWon }
    next.roundNo = duel.roundNo + 1
    next.drawsInRow = duel.drawsInRow
    tb.duel = next
    return tb
  })
  if (!updated) throw new Error('Rozstrel práve nie je dostupný.')
}

/** Odpoveď na vedomostnú otázku: jeden pokus, prvá správna vyhráva.
 *  Poradie odpovedí určuje poradie úspešných zápisov (version guard). */
export async function answerQuiz(code: string, token: string, choice: number): Promise<void> {
  const { game, me } = await loadGame(code, token, false)
  if (game.status !== 'finished') throw new Error('Rozstrel práve nebeží.')
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) throw new Error('Zlá odpoveď.')
  const updated = await updateTiebreak(game.id, (tb) => {
    if (tb.phase !== 'quiz' || !tb.quiz) throw new Error('Vedomostná otázka práve nebeží.')
    const quiz = tb.quiz
    if (quiz.closed) throw new Error('Otázka je už uzavretá.')
    if (!tb.tiedIds.includes(me.id)) throw new Error('V rozstrele nehráš.')
    if (quiz.answers.some((a) => a.playerId === me.id)) {
      throw new Error('Na túto otázku si už odpovedal.')
    }
    if (Date.now() > Date.parse(quiz.deadline)) throw new Error('Čas na otázku vypršal.')
    quiz.answers.push({ playerId: me.id, choice })
    const correct = TIEBREAK_QUESTIONS.find((q) => q.id === quiz.questionId)?.correct
    if (choice === correct) {
      quiz.closed = true
      quiz.winnerId = me.id
      tb.phase = 'done'
      tb.winnerId = me.id
      tb.winDetail = `Vedomostná otázka č. ${quiz.questionNo}`
    }
    return tb
  })
  if (!updated) throw new Error('Rozstrel práve nie je dostupný.')
}

/** Lenivé uzavretie otázky po vypršaní 20 s (volá sa z getState pri pollingu).
 *  Rozhoduje prvá správna odpoveď v poradí zápisov; inak ďalšia otázka. */
async function maybeCloseQuiz(game: Game): Promise<TiebreakState | null> {
  const tb = parseTiebreak(game.tiebreak_state)
  if (!tb || tb.phase !== 'quiz' || !tb.quiz || tb.quiz.closed) return tb
  if (Date.now() <= Date.parse(tb.quiz.deadline)) return tb
  const updated = await updateTiebreak(game.id, (t) => {
    const q = t.quiz
    if (!q || q.closed) return null
    if (Date.now() <= Date.parse(q.deadline)) return null
    const correct = TIEBREAK_QUESTIONS.find((qq) => qq.id === q.questionId)?.correct
    const firstRight = q.answers.find(
      (a) => a.choice === correct && t.tiedIds.includes(a.playerId),
    )
    if (firstRight) {
      q.closed = true
      q.winnerId = firstRight.playerId
      t.phase = 'done'
      t.winnerId = firstRight.playerId
      t.winDetail = `Vedomostná otázka č. ${q.questionNo}`
      return t
    }
    t.quiz = newQuiz(game.id, q.questionNo + 1, q.usedIds)
    return t
  })
  return updated ?? tb
}

/** Klientsky pohľad na rozstrel — bez správnej odpovede, kým je otázka otvorená. */
function tiebreakView(tb: TiebreakState | null, meId: string): TiebreakView | null {
  if (!tb) return null
  let quiz: TiebreakQuizView | null = null
  if (tb.quiz) {
    const q = tb.quiz
    const myAnswer = q.answers.find((a) => a.playerId === meId)
    quiz = {
      questionNo: q.questionNo,
      questionId: q.questionId,
      deadline: q.deadline,
      answeredIds: q.answers.map((a) => a.playerId),
      myChoice: myAnswer ? myAnswer.choice : null,
      closed: q.closed,
      correctIndex: q.closed
        ? (TIEBREAK_QUESTIONS.find((qq) => qq.id === q.questionId)?.correct ?? null)
        : null,
      winnerId: q.winnerId,
    }
  }
  return {
    tiedIds: tb.tiedIds,
    tiedScore: tb.tiedScore,
    phase: tb.phase,
    kind: tb.kind,
    winnerId: tb.winnerId,
    winDetail: tb.winDetail,
    bracket: tb.bracket,
    duel: tb.duel,
    quiz,
  }
}

/** Spoločná logika odchodu/kicku (SPEC 11.4). */
async function removePlayerFromGame(game: Game, player: Player): Promise<void> {
  // Rozstrel: odchod remizujúceho hráča = kontumácia (ešte pred mazaním
  // misií, aby sa stav rozstrelu stihol aktualizovať). Chyba rozstrelu
  // nesmie pokaziť odchod.
  if (game.status === 'finished') {
    await updateTiebreak(game.id, (t) => {
      if (t.phase !== 'choose' && t.phase !== 'tictactoe' && t.phase !== 'quiz') return null
      if (!t.tiedIds.includes(player.id)) return null
      applyTiebreakLeave(t, player.id)
      return t
    }).catch(() => undefined)
  }
  // Chameleón má vlastnú logiku odchodu (F9 C) — misie tu nie sú.
  if (game.mode === 'chameleon') {
    await handleChameleonLeave(game, player)
    return
  }
  // Čmáranica má vlastnú logiku odchodu — misie tu nie sú.
  if (game.mode === 'kresli') {
    await handleKresliLeave(game, player)
    return
  }
  // Hádaj kto má vlastnú logiku odchodu (R10 B) — misie tu nie sú.
  if (game.mode === 'hadajkto') {
    await handleHadajKtoLeave(game, player)
    return
  }
  const players = await fetchPlayers(game.id)
  const missions = await fetchMissions(game.id)
  // Lovci, ktorí mali na odchádzajúceho active/pending misiu, dostanú novú.
  const affectedHunterIds = [...new Set(
    missions
      .filter((m) => m.target_id === player.id && (m.status === 'active' || m.status === 'pending'))
      .map((m) => m.hunter_id),
  )]
  const remaining = players.filter((p) => p.id !== player.id)

  // K2: mažú sa len aktívne/čakajúce misie hráča (ako lovca aj cieľa).
  // Dokončené/vzdané misie, reakcie aj vlastné slová ostávajú a hráč sa
  // len deaktivuje (active=false), aby história večera vrátane mien
  // prežila odchod. Odídený nie je v poradiach ani archíve (E3) a
  // návrat kódom+menom ho nenájde (fetchPlayers berie len aktívnych).
  await supabase
    .from('missions')
    .delete()
    .eq('game_id', game.id)
    .eq('hunter_id', player.id)
    .in('status', ['active', 'pending'])
  await supabase
    .from('missions')
    .delete()
    .eq('game_id', game.id)
    .eq('target_id', player.id)
    .in('status', ['active', 'pending'])
  await supabase.from('players').update({ active: false, is_host: false }).eq('id', player.id)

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
      if (!gs || gs.describer_id === player.id) {
        // Opisujúci odišiel — nové slovo pre zvyšok partie.
        await startGuessWord(game.id, remaining)
        return
      }
      const updates: {
        status?: 'guessing' | 'done'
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
      // K3: ak po odchode nezostal aktívny hádajúci (ostatní vypadli),
      // slovo sa uzavrie ako neuhádnuté s odhalením — ďalšie slovo sa
      // spustí samo po 10 s ako pri bežnom odhalení (opisujúci/hostiteľ).
      const eliminatedAfter = updates.eliminated ?? gs.eliminated
      const guessersLeft = remaining.filter(
        (p) => p.id !== gs.describer_id && !eliminatedAfter.includes(p.id),
      )
      if (gs.status !== 'done' && guessersLeft.length === 0) {
        updates.status = 'done'
        updates.buzzed_by = null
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
      // Návrh č. 7: nová misia nesmie mieriť na cieľ bezprostredne
      // predchádzajúcej misie toho istého lovca.
      const prevTargetId = await latestMissionTargetId(game.id, hunter.id)
      const target = randomOtherPlayerNoRepeat(remaining, hunter.id, prevTargetId)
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

export async function addCustomWord(
  code: string,
  token: string,
  word: string,
  category?: string | null,
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status === 'finished') {
    throw new Error('Hra už skončila — slová sa pridávajú pred hrou alebo počas nej.')
  }
  if (game.mode === 'chameleon' && !category) {
    throw new Error('V Chameleónovi vyber ku slovu aj kategóriu.')
  }
  if (game.mode === 'kresli' && !category) {
    throw new Error('V Čmáranici vyber ku slovu aj kategóriu.')
  }
  if (game.mode === 'kresli' && category === 'osoba') {
    throw new Error('Kategória Osoba sa v Čmáranici nekreslí — vyber inú kategóriu.')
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
  const insert: Record<string, unknown> = { game_id: game.id, word: clean, added_by: me.id }
  if (category) insert.category = category
  const { error } = await supabase.from('custom_words').insert(insert)
  if (error) {
    if (category && (error as { code?: string }).code === 'PGRST204') {
      // Stĺpec category ešte neexistuje (migrácia 0012) — slovo bez kategórie.
      const retry = await supabase
        .from('custom_words')
        .insert({ game_id: game.id, word: clean, added_by: me.id })
      if (retry.error) throw new Error('Slovo sa nepodarilo pridať.')
      return
    }
    throw new Error('Slovo sa nepodarilo pridať.')
  }
}

// ---------------------------------------------------------------------------
// Realtime
// ---------------------------------------------------------------------------

// Živá kresba Čmáranice (F1 A): ťahy idú cez Realtime Broadcast na tom
// istom kanáli hry, bez zápisu do DB. Handlery sa registrujú osobitne,
// kanál ich rozposiela; odosielanie používa ten istý kanál.
export interface KresliBroadcast {
  kind: 'strokes' | 'clear' | 'snapshot-request' | 'snapshot'
  round: number
  /** Id odosielateľa (kresliaci pri ťahoch/snapshote). */
  from: string
  strokes?: KresliStroke[]
}

type KresliBroadcastHandler = (msg: KresliBroadcast) => void
const kresliHandlers = new Map<string, Set<KresliBroadcastHandler>>()
const gameChannels = new Map<string, ReturnType<typeof supabase.channel>>()

/** Prihlási odber živých ťahov Čmáranice; vráti funkciu na odhlásenie. */
export function onKresliBroadcast(
  gameId: string,
  handler: KresliBroadcastHandler,
): () => void {
  let set = kresliHandlers.get(gameId)
  if (!set) {
    set = new Set()
    kresliHandlers.set(gameId, set)
  }
  set.add(handler)
  return () => {
    set.delete(handler)
  }
}

/** Odošle broadcast správu Čmáranice (ťahy v dávkach 50–100 ms). */
export function sendKresliBroadcast(gameId: string, msg: KresliBroadcast): void {
  const channel = gameChannels.get(gameId)
  if (!channel) return
  void channel.send({ type: 'broadcast', event: 'kresli', payload: msg })
}

/** Prihlási odber zmien hry; vráti funkciu na odhlásenie. */
export function subscribeToGame(gameId: string, onChange: () => void): () => void {
  const channel = supabase
    .channel(`blizko-${gameId}`)
    .on('broadcast', { event: 'kresli' }, ({ payload }) => {
      const handlers = kresliHandlers.get(gameId)
      if (!handlers) return
      for (const h of [...handlers]) {
        try {
          h(payload as KresliBroadcast)
        } catch {
          /* handler nesmie pokaziť kanál */
        }
      }
    })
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
  gameChannels.set(gameId, channel)
  return () => {
    if (gameChannels.get(gameId) === channel) gameChannels.delete(gameId)
    void supabase.removeChannel(channel)
  }
}
