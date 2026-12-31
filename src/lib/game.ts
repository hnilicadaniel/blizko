// Tenký klient ?BLIZKO! — žiadna herná logika ani priamy prístup k tabuľkám.
// Všetky akcie idú cez Edge Function game-api (server), ktorá overí token
// hráča a vráti len redigovaný pohľad pre volajúceho; cudzie tajné slová,
// úlohy ani tokeny sa do telefónu nikdy nedostanú (12. 12. 2026).
// Herná logika žije v supabase/functions/_shared/game-core.ts.
// Tu ostávajú len: typy pohľadov, session/archív (localStorage),
// čisté pomocné funkcie pre UI a broadcast kreslenia Čmáranice.
import { supabase, type GameMode } from './supabase'
import { HADAJKTO_THEME_LABELS, type HadajKtoCharacter, type HadajKtoTheme } from '../data/hadajKtoCharacters'
import type { ChameleonCategory } from '../data/chameleonCategories'
import type { SymbolPreset, SymbolToggles, SymbolView } from './symbolLogic'
export type { SymbolPreset, SymbolToggles, SymbolView }

export { HADAJKTO_THEME_LABELS }
export type { HadajKtoCharacter, HadajKtoTheme }
export type { GameMode } from './supabase'
export const REACTION_EMOJIS = ['😂', '🤣', '🔥', '👏', '🎉', '😲', '❤️', '👍', '🙈', '🍺'] as const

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
  /** Kedy bola appka v tejto hre naposledy aktívna (ms). Staršie session
   *  ju nemajú — vtedy rozhoduje vek hry zo servera (createdAt). */
  lastSeenAt?: number
  /** Hra je pozastavená — 2h limit nečinnosti ju nesmie ukončiť. */
  paused?: boolean
}

/** Nečinnosť, po ktorej sa stará hra pri otvorení appky sama ukončí
 *  a hráč sa vráti domov (Daniel 12. 12. 2026: dve hodiny). */
export const SESSION_IDLE_LIMIT_MS = 2 * 60 * 60 * 1000

/** Záloha pre session bez lastSeenAt: hra staršia ako 12 hodín je určite
 *  včerajšia, aj keď pečiatka aktivity chýba. */
export const LEGACY_GAME_MAX_AGE_MS = 12 * 60 * 60 * 1000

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
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...session, lastSeenAt: session.lastSeenAt ?? Date.now() }),
    )
  } catch {
    /* archív/session nesmú pokaziť hru */
  }
}

/** Obnoví pečiatku aktivity session (max. raz za minútu, kvôli zápisom). */
export function touchSession(): void {
  const s = loadSession()
  if (!s) return
  const now = Date.now()
  if (s.lastSeenAt && now - s.lastSeenAt < 60_000) return
  saveSession({ ...s, lastSeenAt: now })
}

/** Je session po limite nečinnosti? Bez pečiatky rozhodne vek hry
 *  (createdAt zo servera); bez oboch sa session nechá tak. */
export function isSessionStale(session: Session, gameCreatedAt?: string | null): boolean {
  if (session.paused) return false
  const now = Date.now()
  if (session.lastSeenAt) return now - session.lastSeenAt > SESSION_IDLE_LIMIT_MS
  if (gameCreatedAt) {
    const created = Date.parse(gameCreatedAt)
    if (!Number.isNaN(created)) return now - created > LEGACY_GAME_MAX_AGE_MS
  }
  return false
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
  /** Režim hry (C9) — staršie záznamy ho nemajú, zobrazujú sa bez neho. */
  mode?: string
  /** Galéria kresieb Čmáranice (F3) — len lokálne, môže chýbať. */
  gallery?: ArchiveGalleryItem[]
  /** Testovacia partia — archív ju smie ukázať, štatistiky nikdy. */
  test?: boolean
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
  isBot: boolean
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
  points?: number
  special?: boolean
}

export type ClassicCategory = 'krcmove' | 'jemne' | 'odvazne' | 'rodinne'
export interface ClassicSettingsView {
  category: ClassicCategory
  noAlcohol: boolean
  nextSpecialAt: string | null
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
  /** Prihlásený na hádanie som ja (C5: tlačidlo „Omyl — zrušiť"). */
  isBuzzedByMe: boolean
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
  /** Kategória slova z knižnice (B13) — viditeľná všetkým, opisujúci ju
   *  na začiatku slova povie nahlas. Null pri 235 abstraktných slovách
   *  bez kategórie (vtedy sa kategória nehlási). */
  categoryLabel: string | null
  settings?: GuessSettings
  myAttemptsLeft?: number
  orderNames?: string[]
  eliminatedNames?: string[]
  neviemUsedThisRound?: boolean
  neviemFlash?: boolean
  secondHintUsed?: boolean
  categoryHintLabel?: string | null
  questionDeadline?: string | null
  lastPoints?: number | null
  lastDescriberPoints?: number | null
  bestGuesserName?: string | null
  bestGuesserCount?: number
  fewestQuestions?: number | null
  fewestQuestionsName?: string | null
}

export interface GuessSettings {
  difficulty: 'lahke' | 'mix' | 'tazke'
  categories: string[]
  questionSeconds: number | null
  questionLimit: number | null
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}

export interface GameState {
  gameId: string
  code: string
  mode: GameMode
  status: 'lobby' | 'playing' | 'finished'
  /** Kedy hra vznikla (ISO) — na spoznanie včerajšej hry pri session
   *  bez pečiatky aktivity. Starší server ju nemusí posielať. */
  createdAt?: string
  durationSeconds: number | null
  endsAt: string | null
  /** Hra začne až po intre; starší server ju nemusí posielať. */
  introUntil?: string | null
  /** Pauza zapnutá hostiteľom (31. 12. 2026) — časomiery stoja. */
  pause?: { byName: string; at: string } | null
  serverNow?: string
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
  guessSettings?: GuessSettings | null
  /** Pohľad na režim Chameleón — null mimo chameleónovej hry. */
  chameleon: ChameleonView | null
  /** Pohľad na režim Čmáranica — null mimo kresliacej hry / bez migrácie 0013. */
  kresli: KresliView | null
  /** Pohľad na režim Hádaj kto — null mimo duelu / bez migrácie 0014. */
  hadajkto: HadajKtoView | null
  /** Pohľad na režim Horúci symbol — null mimo hry / bez migrácie 0015. */
  asociacie: AsociacieView | null
  /** Pohľad na režim Neprezraď! — null mimo hry / bez migrácie 0015. */
  neprezrad: NeprezradView | null
  /** Pohľad na režim Krčmový kvíz — null mimo hry / bez migrácie 0015. */
  kviz: KvizView | null
  /** Pohľad na režim Hádaj pesničku — null mimo hry / bez migrácie 0021. */
  pesnicka: PesnickaView | null
  /** Pohľad na režim Čo je to? — null mimo hry / bez migrácie 0025. */
  obrazok: ObrazokView | null
  /** Hra je pozastavená pod minimom hráčov a čaká na návrat
   *  (13. 12. 2026). Starší server ju nemusí posielať. */
  waitingForPlayers?: { needed: number; current: number; min: number } | null
  classic?: ClassicSettingsView | null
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
  /** Nápovedy bota v aktuálnom kole (bot hovorí cez appku). */
  botClues?: { name: string; word: string; clueRound: number }[]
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
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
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
  botClues: { name: string; word: string; clueRound: number }[]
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
  detectiveName: string | null
  detectiveCount: number
  clueSeconds: number
  voteSeconds: number
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}


/** Fázy kola Čmáranice. */
export type KresliPhase = 'lobby' | 'picking' | 'drawing' | 'reveal' | 'finished'

/** Úroveň nápovedy (R7 + poznámky Daniela): žiadna / iba kategória /
 *  kategória + počet písmen (predvolená) / navyše prvé písmeno v polovici času. */
export type KresliHintLevel = 'none' | 'categoryOnly' | 'category' | 'letters'

/** Ťah kresby: farba (hex), hrúbka (normalizovaná na šírku plátna 0–1000)
 *  a body [x0,y0,x1,y1,…] v súradniciach 0–1000. Guma = ťah bielou. */
export interface KresliStroke {
  c: string
  w: number
  p: number[]
}

/** Segment živého ťahu v delta protokole Čmáranice. */
export interface KresliLiveSegment extends KresliStroke {
  i: number
  from: number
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
  /** Hlasovanie o najvtipnejšiu kresbu: id hráčov, ktorí dali 😂
   *  (hlasuje sa po každom kole v reveal, uhádnuté aj neuhádnuté). */
  funnyVotes?: string[]
  /** Hlasovanie ❤️ dobre nakreslené: id hráčov. */
  heartVotes?: string[]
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
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}

export interface KresliGalleryView {
  round: number
  word: string
  drawerName: string
  winnerName: string | null
  points: number
  seconds: number | null
  strokes: KresliStroke[] | null
  /** Počet 😂 hlasov za najvtipnejšiu kresbu. */
  funnyVotes: number
  /** Dal som tejto kresbe 😂 ja? */
  myFunnyVote: boolean
  /** Počet ❤️ hlasov za dobre nakreslené. */
  heartVotes: number
  myHeartVote: boolean
  /** Smiem hlasovať? (nie za vlastnú kresbu) */
  canVoteFunny: boolean
}

/** Klientsky pohľad na Čmáranicu — slovo aj ponuku vidí len kresliaci
 *  (v reveal/finished všetci); hádajúci dostanú len nápovedu podľa
 *  nastavenej úrovne. */
export interface KresliView {
  phase: KresliPhase
  round: number
  roundSeq: number
  drawerName: string | null
  /**
   * Id kresliaceho na kontrolu `from` v broadcast ťahoch.
   * Server (kresliView v game-core) ho posiela; voliteľné ostáva
   * len kvôli staršiemu serveru, vtedy sa `from` overuje nepriamo
   * (jednoznačná zhoda drawerName v zozname hráčov).
   */
  drawerId?: string | null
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
  /** Živé ťahy bežiaceho kola zo servera (záloha bez broadcastu
   *  na Cloudflare transporte); null mimo fázy drawing / starší
   *  server. Na Supabase transporte sa nepoužíva — ťahy idú
   *  broadcastom a server ich do view neposiela, kým ich tam
   *  kresliaci nenahrá akciou saveKresliLiveStrokes. */
  liveStrokes?: KresliStroke[] | null
  /** Verzia liveStrokes — starší snapshot sa zahodí. */
  liveStrokesUpdatedAt?: string | null
  liveStrokesSeq?: number | null
  liveStrokesEpoch?: number | null
  fastest: { name: string; seconds: number; word: string } | null
  bestDrawer: { name: string; count: number } | null
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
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
    /** Vyhraté kolá na hráča (brožúra 14. 12. 2026 bod 29). */
    roundsWon: { name: string; count: number }[]
    /** Najdlhšia séria výhier v rade (bod 26). */
    winStreak: { name: string; count: number } | null
    /** Najmenej vlastných otázok pri správnom uhádnutí (bod 25). */
    fewestQuestions: { name: string; questions: number } | null
  } | null
}


// ---------------------------------------------------------------------------
// Nové hry: 🔥 Horúci symbol (nahradil Na jednej vlne), 🤐 Neprezraď!, 🧠 Krčmový kvíz
// Rozhodnutia Daniela z brožúry brozurka-nove-hry-2. Stavy v JSONB stĺpcoch
// games.asociacie_state / neprezrad_state / kviz_state (migrácia 0015).
// ---------------------------------------------------------------------------

export type AsociaciePhase = 'lobby' | 'writing' | 'reveal' | 'finished'

export interface AsociacieGroup {
  key: string
  display: string
  playerIds: string[]
  pointsEach: number
}

export interface AsociacieState {
  version: number
  phase: AsociaciePhase
  round: number
  word: string
  usedWords: string[]
  answers: Record<string, { text: string; at: string }>
  endsAt: string | null
  // Nastavenia z lobby (hostiteľ): A2 C — cieľové skóre alebo počet kôl.
  lengthMode: 'target' | 'rounds'
  targetScore: number
  totalRounds: number
  writeSeconds: number
  groups: AsociacieGroup[]
  lastPoints: Record<string, number>
  uniqueCounts: Record<string, number>
  biggestMatch: { word: string; answer: string; count: number } | null
  decisive: boolean
  tiedIds: string[]
  /** Hostiteľ v odhalení uznal bod navyše (poznámka Daniela k A5). */
  hostAwardedTo: string | null
  winnerIds: string[]
}

export interface AsociacieView {
  phase: AsociaciePhase
  round: number
  word: string
  endsAt: string | null
  lengthMode: 'target' | 'rounds'
  targetScore: number
  totalRounds: number
  writeSeconds: number
  myAnswer: string | null
  answeredCount: number
  answeredNames: string[]
  canAnswer: boolean
  decisive: boolean
  tiedNames: string[]
  groups: { display: string; names: string[]; pointsEach: number; mine: boolean }[]
  lastPoints: { name: string; points: number }[]
  hostAwardedName: string | null
  mostOriginalName: string | null
  mostOriginalCount: number
  biggestMatch: { word: string; answer: string; count: number } | null
  winnerNames: string[]
  kto: KtoView | null
  symbol: SymbolView | null
  blesk: BleskView | null
  bingo: BingoView | null
  faraon: FaraonView | null
  sarady: SaradyView | null
  clovece: CloveceView | null
}
export type CloveceSpeed = 'slow' | 'normal' | 'fast'
export interface CloveceView {
  phase: 'lobby' | 'playing' | 'finished'
  botCount: number
  speed: CloveceSpeed
  spectatorIds: string[]
  spectatorNames: string[]
  isSpectator: boolean
  track: number
  order: {
    id: string; name: string; color: string; colorName: string
    isBot: boolean; pawns: number[]; homeCount: number; place: number | null
  }[]
  currentId: string | null
  currentName: string | null
  isMyTurn: boolean
  currentIsBot: boolean
  dice: number | null
  attemptsLeft: number
  legalPawns: number[]
  placements: { id: string; name: string }[]
  lastMove: {
    playerId: string; pawn: number; from: number; to: number; dice: number
    capturedId: string | null; at: number; playerName: string; capturedName: string | null
  } | null
  lastRoll: { playerId: string; dice: number; at: number; playerName: string } | null
  reactions: { name: string; emoji: string; at: number }[]
  winnerNames: string[]
}
export type SaradyMethod = 'pantomima' | 'kreslenie' | 'opis'
export type SaradyCategory =
  | 'zvierata' | 'povolania' | 'filmy' | 'jedla' | 'sporty' | 'krcmove' | 'prislovia'
export const SARADY_CATEGORIES: { id: SaradyCategory; label: string }[] = [
  { id: 'zvierata', label: '🐾 Zvieratá' },
  { id: 'povolania', label: '💼 Povolania' },
  { id: 'filmy', label: '🎬 Filmy' },
  { id: 'jedla', label: '🍽️ Jedlá' },
  { id: 'sporty', label: '⚽ Športy' },
  { id: 'krcmove', label: '🍻 Krčmové a párty frázy' },
  { id: 'prislovia', label: '📜 Príslovia a porekadlá' },
]
export interface SaradyView {
  phase: 'lobby' | 'picking' | 'performing' | 'reveal' | 'finished'
  playMode: 'teams' | 'solo'
  lengthMode: 'target' | 'rounds'
  targetScore: number
  totalRounds: number
  categories: SaradyCategory[]
  familyMode: boolean
  performerId: string | null
  performerName: string | null
  order: { id: string; name: string; team: 0 | 1 | null }[]
  teamScores: [number, number]
  teamMembers: [string[], string[]]
  myTeam: 0 | 1 | null
  canGuess: boolean
  turnSeq: number
  choices: { method: SaradyMethod; category: SaradyCategory; categoryLabel: string; word: string; points: number }[] | null
  method: SaradyMethod | null
  category: SaradyCategory | null
  categoryLabel: string | null
  points: number | null
  word: string | null
  endsAt: string | null
  strokes: KresliStroke[]
  strokesSeq: number
  reactions: { name: string; emoji: string; at: number }[]
  guesserIds: string[]
  lastResult: {
    word: string
    categoryLabel: string
    method: SaradyMethod
    points: number
    performerName: string
    guesserName: string | null
    guessed: boolean
  } | null
  stats: { id: string; name: string; guessed: number; performed: number; success: number; skipped: number }[]
  bestPerformerNames: string[]
  winnerNames: string[]
  winnerTeam: 0 | 1 | null
  tie: boolean
}
export interface BleskView {
  phase: 'lobby' | 'writing' | 'reveal' | 'finished'
  round: number
  totalRounds: number
  category: string
  letter: string
  endsAt: string | null
  myAnswer: string | null
  myOriginal: string | null
  myCorrected: boolean
  answeredCount: number
  answeredNames: string[]
  results: { name: string; text: string; canonical: string; corrected: boolean; points: number; unique: boolean; fastest: boolean; mine: boolean }[]
  winnerNames: string[]
  mostUniqueName: string | null
  mostUniqueCount: number
}
export type BingoPattern = 'any' | 'row' | 'column' | 'diagonal' | 'corners' | 'x' | 'frame' | 'full'
export interface BingoClaim {
  playerId: string
  name: string
  place: number
  pattern: Exclude<BingoPattern, 'any'>
  patternLabel: string
  cardIndex: number
  cells: number[]
  card: number[]
  points: number
  drawnCount: number
  at: string
}
export interface BingoView {
  phase: 'lobby' | 'ready' | 'drawing' | 'roundEnd' | 'finished'
  round: number
  totalRounds: number
  lengthMode: 'rounds' | 'target'
  targetScore: number
  cardsPerPlayer: 1 | 2
  tempoSeconds: number
  pattern: BingoPattern
  patternLabel: string
  myCards: number[][]
  myMarked: number[]
  drawn: number[]
  current: number | null
  currentLabel: string | null
  golden: number[]
  paused: boolean
  nextDrawAt: string | null
  claims: BingoClaim[]
  myPenaltyLeft: number
  solo: boolean
  appCard: number[] | null
  appMarked: number[]
  appScore: number
  winnerNames: string[]
  lastPoints: { name: string; points: number }[]
}
export type FaraonSuit = 'srdce' | 'gula' | 'zalud' | 'zelen'
export type FaraonRank = '7' | '8' | '9' | '10' | 'dolnik' | 'hornik' | 'kral' | 'eso'
export interface FaraonCard {
  suit: FaraonSuit
  rank: FaraonRank
}
export interface FaraonSeatView {
  id: string
  name: string
  isBot: boolean
  cardCount: number
  isTurn: boolean
  isDealer: boolean
  roundWins: number
  isFinished?: boolean
  finishPlace?: number | null
  nextHandSize?: number
}
export interface FaraonMoveView {
  seq: number
  kind: 'play' | 'draw' | 'penalty' | 'stand' | 'defense' | 'leave' | 'return'
  cards: FaraonCard[]
  drew?: number
  chosenSuit?: FaraonSuit | null
  pendingCount?: number
  skippedNames?: string[]
  at: string
  name: string
  isBot: boolean
  mine: boolean
  returnedName?: string | null
}
export interface FaraonView {
  phase: 'lobby' | 'playing' | 'roundEnd' | 'finished'
  round: number
  totalRounds: number
  decisive: boolean
  solo: boolean
  myHand: FaraonCard[]
  seats: FaraonSeatView[]
  topCard: FaraonCard | null
  activeSuit: FaraonSuit | null
  deckCount: number
  pileCount: number
  myTurn: boolean
  inRound: boolean
  pending: { kind: 'seven' | 'eso'; count: number } | null
  pendingForMe: boolean
  finishedNames?: string[]
  roundLoserName?: string | null
  roundLoserNextHandSize?: number | null
  lastMoves: FaraonMoveView[]
  roundWinnerName: string | null
  winnerNames: string[]
  eveningStats: {
    name: string
    isBot: boolean
    roundWins: number
    roundLosses?: number
    nextHandSize?: number
    sevens: number
    biggestPenalty: number
    horniks: number
  }[]
  fastestRound: { name: string; seconds: number } | null
}
export interface KtoView {
  phase: 'lobby' | 'voting' | 'reveal' | 'finished'
  round: number
  totalRounds: number
  question: string
  myVoteName: string | null
  votedCount: number
  votedNames: string[]
  results: { name: string; votes: number; top: boolean; mine: boolean }[]
  lastPoints: { name: string; points: number }[]
  topNames: string[]
  winnerNames: string[]
  mostTitlesName: string | null
  mostTitlesCount: number
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}

export type NeprezradPhase = 'lobby' | 'turn' | 'turnEnd' | 'finished'

export interface NeprezradTurnCard {
  word: string
  result: 'guessed' | 'forbidden' | 'skipped'
}

export interface NeprezradState {
  version: number
  phase: NeprezradPhase
  teamOf: Record<string, number>
  teamNames: [string, string]
  teamScores: [number, number]
  targetScore: number
  turnSeconds: number
  difficulty: ChameleonDifficulty
  turnTeam: number
  describerId: string | null
  guardId: string | null
  describerCounts: Record<string, number>
  guardCounts: Record<string, number>
  /** Aktuálna karta — v UI ju vidí len opisujúci a strážca. */
  card: { word: string; forbidden: string[] } | null
  cardStartedAt: string | null
  usedWords: string[]
  endsAt: string | null
  turnCards: NeprezradTurnCard[]
  skipsUsed: number
  turnScore: number
  turnsPlayed: [number, number]
  decisive: boolean
  decisiveScores: [number | null, number | null]
  describerStats: Record<string, number>
  guardStats: Record<string, number>
  longestWord: { word: string; seconds: number } | null
  lastEvent: { kind: 'guessed' | 'forbidden' | 'skipped' | 'turnEnd'; seq: number } | null
  reaction: { byPlayerId: string; emoji: string; seq: number } | null
  winnerTeam: number | null
  tieWinners: boolean
  annulled: boolean
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}

export interface NeprezradView {
  phase: NeprezradPhase
  teamNames: [string, string]
  teamScores: [number, number]
  teamMembers: [string[], string[]]
  myTeam: number | null
  targetScore: number
  turnSeconds: number
  difficulty: ChameleonDifficulty
  turnTeam: number
  describerName: string | null
  guardName: string | null
  isDescriber: boolean
  isGuard: boolean
  /** Karta — len opisujúci a strážca počas ťahu. */
  card: { word: string; forbidden: string[] } | null
  endsAt: string | null
  turnCards: NeprezradTurnCard[]
  skipsUsed: number
  turnScore: number
  decisive: boolean
  lastEvent: { kind: string; seq: number } | null
  reaction: { byName: string; emoji: string; seq: number; mine: boolean } | null
  bestDescriberName: string | null
  bestDescriberCount: number
  strictestGuardName: string | null
  strictestGuardCount: number
  longestWord: { word: string; seconds: number } | null
  winnerTeam: number | null
  tieWinners: boolean
  annulled: boolean
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}

export type KvizPhase = 'lobby' | 'question' | 'reveal' | 'finished'

export interface KvizState {
  version: number
  phase: KvizPhase
  lengthMode: 'questions' | 'target'
  totalQuestions: number
  targetScore: number
  questionSeconds: number
  difficulty: ChameleonDifficulty
  questionIds: number[]
  qIndex: number
  answers: Record<string, { choice: number; at: string }>
  endsAt: string | null
  questionStartedAt: string | null
  fiftyUsed: Record<string, boolean>
  fiftyHidden: Record<string, number[]>
  streaks: Record<string, number>
  correctCounts: Record<string, number>
  categoryCorrect: Record<string, Record<string, number>>
  fastest: { playerId: string; ms: number; question: string } | null
  lastPoints: Record<string, number>
  decisive: boolean
  tiedIds: string[]
  winnerIds: string[]
  /** Id otázok, ktoré hostiteľ nedávno videl (KF6) — pri výbere sa vynechajú. */
  seenIds: number[]
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}

export interface KvizView {
  phase: KvizPhase
  lengthMode: 'questions' | 'target'
  totalQuestions: number
  targetScore: number
  questionSeconds: number
  difficulty: ChameleonDifficulty | 'stupajuca'
  questionDifficulty: number | null
  fact: string | null
  factImage: string | null
  qNumber: number
  questionId: number | null
  category: string | null
  question: string | null
  options: string[]
  /** Správna možnosť — len v reveal/finished. */
  correct: number | null
  myChoice: number | null
  myHidden: number[]
  fiftyUsed: boolean
  answeredCount: number
  canAnswer: boolean
  endsAt: string | null
  answers: { name: string; choice: number; correct: boolean }[]
  lastPoints: { name: string; points: number }[]
  streaks: { name: string; streak: number }[]
  decisive: boolean
  tiedNames: string[]
  winnerNames: string[]
  bestCategory: { name: string; category: string; count: number } | null
  fastest: { name: string; seconds: number; question: string } | null
  /** Denná výzva (sólo): zapnutá v lobby / práve aktívna / jej deň. */
  daily: boolean
  dailyActive: boolean
  dailyDay: string | null
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}

// ---------------------------------------------------------------------------
// 🎵 Hádaj pesničku (12. 12. 2026) — banka aj tajná pesnička žijú len
// na serveri; klient pred odhalením dostane len proxy URL ukážky
// s kľúčom kola a server vydá len povolený úsek (audioUrl).
// Stav v games.pesnicka_state (migrácia 0021).
// ---------------------------------------------------------------------------

export const PESNICKA_SEGMENTS = [0.5, 1, 2, 5, 10, 15]
/** Čas na tip po ťuknutí „Viem!" (sekundy, stráži server). */
export const PESNICKA_BUZZ_SECONDS = 30
export const PESNICKA_POINTS = [10, 8, 6, 4, 2, 1]
export const PESNICKA_DIFFICULTIES = [
  { v: 1, label: 'Ľahké' },
  { v: 2, label: 'Stredné' },
  { v: 3, label: 'Ťažké' },
  { v: 4, label: 'Expert' },
  { v: 5, label: 'Nemožné' },
]
/** Kategórie banky (len názvy na lobby — pesničky samotné sú na serveri). */
export const PESNICKA_CATEGORIES = [
  'Slovenské hity',
  'České hity',
  'Zahraničné',
  '70s',
  '80s',
  '90s',
  '2000s',
  '2010s',
  'Súčasné',
  'Rozprávky a filmy',
  'Rock',
  'Pop',
  'Ľudovky',
]

export type PesnickaPhase = 'lobby' | 'round' | 'reveal' | 'finished'

export interface PesnickaView {
  phase: PesnickaPhase
  category: string
  /** Zapnuté žánre z lobby (viac možností). */
  categories: string[]
  difficulty: number
  difficultyLabel: string
  lengthMode: 'rounds' | 'target'
  totalRounds: number
  targetScore: number
  daily: boolean
  dailyActive: boolean
  dailyDay: string | null
  round: number
  segmentIdx: number
  segmentSeconds: number
  segmentPoints: number
  maxSegmentIdx: number
  /** Proxy URL ukážky (orezaná na úsek; po odhalení celých 30 s). */
  audioUrl: string | null
  buzzedByName: string | null
  buzzedByMe: boolean
  /** Koniec 30 s na tip (ISO) — null, keď nikto netipuje. */
  buzzEndsAt: string | null
  /** Mne v tomto kole vypršal čas — znova tipovať nemôžem. */
  buzzBlockedMe: boolean
  /** Mená hráčov, ktorým v tomto kole vypršal čas na tip. */
  buzzTimedOutNames: string[]
  guesses: { name: string; title: string; artist: string; correct: boolean }[]
  streaks: { name: string; streak: number }[]
  correctCounts: { name: string; count: number }[]
  lastPoints: { name: string; points: number }[]
  revealed: {
    title: string
    artist: string
    category: string
    artworkUrl: string | null
    trackViewUrl: string | null
    byName: string | null
    points: number
  } | null
  winnerNames: string[]
  best: { name: string; points: number; segmentSeconds: number; title: string } | null
}

export interface PesnickaSearchResult {
  trackId: number
  title: string
  artist: string
  artworkUrl: string | null
}

// ---------------------------------------------------------------------------
// 🤖📸 Čo je to? (13. 12. 2026) — banka aj tajný obrázok žijú len na
// serveri; klient pred odhalením dostane len URL odkrytých dlaždíc
// (serverové výrezy), kategóriu a časy odkrývania.
// Stav v games.obrazok_state (migrácia 0025).
// ---------------------------------------------------------------------------

export const OBRAZOK_COLS = 6
export const OBRAZOK_ROWS = 5
export const OBRAZOK_TILES = OBRAZOK_COLS * OBRAZOK_ROWS
export const OBRAZOK_BUZZ_SECONDS = 10
export const OBRAZOK_LAST_CHANCE_SECONDS = 5
export const OBRAZOK_DAILY_ROUNDS = 5

export type ObrazokSpeed = 'pomala' | 'stredna' | 'rychla'
export type ObrazokDifficultyMode = 'lahke' | 'stredne' | 'tazke' | 'miesane'
export type ObrazokKategoria =
  | 'zvierata'
  | 'jedla'
  | 'miesta'
  | 'veci'
  | 'znami'
  | 'historicke'
  | 'slovenske'

/** Kategórie banky (len popisky na lobby — obrázky sú na serveri). */
export const OBRAZOK_CATEGORIES: { id: ObrazokKategoria; label: string; icon: string }[] = [
  { id: 'zvierata', label: 'Zvieratá', icon: '🦁' },
  { id: 'jedla', label: 'Jedlá', icon: '🍕' },
  { id: 'miesta', label: 'Miesta', icon: '🗺️' },
  { id: 'veci', label: 'Veci', icon: '🧸' },
  { id: 'znami', label: 'Známi ľudia', icon: '⭐' },
  { id: 'historicke', label: 'Historické', icon: '🏛️' },
  { id: 'slovenske', label: 'Slovenské', icon: '🇸🇰' },
]

export type ObrazokPhase = 'lobby' | 'round' | 'last' | 'reveal' | 'finished'

export interface ObrazokView {
  phase: ObrazokPhase
  speed: ObrazokSpeed
  difficultyMode: ObrazokDifficultyMode
  categories: ObrazokKategoria[]
  category: ObrazokKategoria | null
  categoryLabel: string | null
  difficulty: number
  difficultyLabel: string
  lengthMode: 'rounds' | 'target'
  totalRounds: number
  targetScore: number
  daily: boolean
  dailyActive: boolean
  dailyDay: string | null
  round: number
  /** URL odkrytých dlaždíc podľa indexu 0..29 (null = zakrytá). */
  tiles: (string | null)[]
  cols: number
  rows: number
  totalTiles: number
  tileOrder: number[]
  startedAt: string | null
  pausedMs: number
  pauseStartedAt: string | null
  revealTotalMs: number
  serverNow: string
  revealedCount: number
  revealedPct: number
  pointsNow: number
  buzzQueueNames: string[]
  buzzedByName: string | null
  buzzedByMe: boolean
  myQueuePosition: number | null
  buzzEndsAt: string | null
  eliminatedNames: string[]
  eliminatedMe: boolean
  lastChanceEndsAt: string | null
  lastChanceGuessedMe: boolean
  /** Môj čakajúci preklep na potvrdenie — návrh vidím len ja. */
  typoConfirmMe: { guessText: string; suggestion: string } | null
  guesses: { name: string; text: string; correct: boolean; lastChance: boolean; timedOut: boolean }[]
  streaks: { name: string; streak: number }[]
  correctCounts: { name: string; count: number }[]
  lastPoints: { name: string; points: number }[]
  revealed: {
    name: string
    category: ObrazokKategoria
    categoryLabel: string
    img: string | null
    byName: string | null
    points: number
    revealedPct: number
  } | null
  gallery: {
    round: number
    img: string | null
    name: string
    categoryLabel: string
    byName: string | null
    points: number
    revealedPct: number
  }[]
  winnerNames: string[]
  best: { name: string; points: number; revealedPct: number; title: string } | null
}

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
  /** Text otázky a možnosti posiela server — banka otázok (aj so správnymi
   *  odpoveďami) žije len na serveri, nie v klientskom bundli. */
  question: string | null
  options: string[]
  deadline: string
  answeredIds: string[]
  myChoice: number | null
  /** Či bola MOJA odpoveď správna (len pre mňa, hneď po odpovedi);
   *  správny index ostatní vidia až po uzavretí otázky. */
  myCorrect: boolean | null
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

export interface TodayStats {
  games: number
  players: number
}

// ---------------------------------------------------------------------------
// Volanie servera
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Odolnosť pri slabom signáli (dávka 4, 18. 12. 2026)
// ---------------------------------------------------------------------------
// V krčme býva slabá wifi aj dáta: požiadavka bez časového limitu vedela
// visieť desiatky sekúnd a polling ich medzitým nakopil. Preto:
//  - každé volanie má timeout (čítanie 8 s, akcia 12 s),
//  - čítacie (idempotentné) akcie sa pri výpadku raz zopakujú,
//  - akcie sa NIKDY neopakujú automaticky (mohli na serveri prejsť,
//    len odpoveď nedorazila) — po chybe si appka dotiahne čerstvý stav,
//  - stav spojenia (online / slabé / offline) sleduje UI a ukáže
//    nenápadný banner; po návrate spojenia sa hra obnoví sama.

export type ConnectionStatus = 'online' | 'weak' | 'offline'

let connectionStatus: ConnectionStatus =
  typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online'
const connectionListeners = new Set<(s: ConnectionStatus) => void>()
let lastConnectionSuccessAt = 0

function setConnectionStatus(next: ConnectionStatus): void {
  if (connectionStatus === next) return
  connectionStatus = next
  for (const fn of [...connectionListeners]) {
    try {
      fn(next)
    } catch {
      /* listener nesmie pokaziť volanie */
    }
  }
}

export function getConnectionStatus(): ConnectionStatus {
  return connectionStatus
}

export function onConnectionChange(fn: (s: ConnectionStatus) => void): () => void {
  connectionListeners.add(fn)
  return () => {
    connectionListeners.delete(fn)
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => setConnectionStatus('offline'))
  window.addEventListener('online', () => {
    // Spojenie je späť — kým neprejde prvé volanie, berieme ho ako slabé.
    if (connectionStatus === 'offline') setConnectionStatus('weak')
  })
}

/** Chyba spojenia (timeout / výpadok siete), nie chyba hry zo servera. */
export class ConnectionError extends Error {
  constructor(message = '📡 Slabé spojenie — skús to o chvíľu znova, hra na teba počká.') {
    super(message)
    this.name = 'ConnectionError'
  }
}

export function isConnectionError(e: unknown): boolean {
  return (
    e instanceof ConnectionError ||
    (typeof navigator !== 'undefined' && !navigator.onLine) ||
    (e instanceof Error &&
      /failed to fetch|networkerror|load failed|fetch failed|aborted|timeout/i.test(e.message))
  )
}

/** Čítacie akcie bez vedľajšieho účinku — bezpečné zopakovať po výpadku.
 *  Akcie s PIN-om tu zámerne nie sú (opakovaný zlý PIN by míňal rate-limit).
 *  updateSymbolSettings je idempotentné (preset aj prepínače sa zapisujú
 *  ako absolútne hodnoty), takže opakovanie po výpadku preset v lobby
 *  prenesie namiesto toho, aby kliknutie ticho zlyhalo. */
const RETRYABLE_ACTIONS = new Set([
  'getSiteStatus',
  'getState',
  'getTodayStats',
  'getDailyLeaderboard',
  'registerVisit',
  'searchPesnicka',
  'subojGetState',
  'subojLiveStatus',
  'subojHighScores',
  'updateSymbolSettings',
  'pripadRoomInfo',
  'pripadRoomState',
])

// Presun servera na Cloudflare (29. 12. 2026): prepni na 'cloudflare'
// až keď bude na Cloudflare D1 databáza + secrets a /api/health ich
// ukáže ako nastavené. Dovtedy beží server na Supabase.
const GAME_API_TRANSPORT: 'supabase' | 'cloudflare' = 'cloudflare'

/** Beží klient proti Cloudflare (/api/game-api)? Vtedy sa nesmú
 *  otvárať Supabase broadcast kanály (žiadny Supabase egress) —
 *  synchronizáciu robí polling a ťahy Čmáranice záloha cez
 *  game-api akciu saveKresliLiveStrokes (pozri nižšie). */
export function isCloudflareTransport(): boolean {
  return GAME_API_TRANSPORT === 'cloudflare'
}

async function callGameApiOnce(
  action: string,
  args: unknown[],
  timeoutMs: number,
): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let data: unknown
  let error: unknown
  const requestBody = {
    action,
    args,
    // Token PIN brány údržby (ak je stránka uzavretá) — bez neho
    // server počas údržby odmietne všetky herné akcie.
    maintenanceToken: (() => {
      try {
        return sessionStorage.getItem('blizko-maintenance-token')
      } catch {
        return null
      }
    })(),
  }
  try {
    if (GAME_API_TRANSPORT === 'cloudflare') {
      // Cloudflare Pages Functions: rovnaký protokol {action, args}
      // -> {result} / {error} ako Supabase Edge Function.
      const res = await fetch('/api/game-api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      })
      const parsed = (await res.json().catch(() => null)) as
        | { result?: unknown; error?: string }
        | null
      if (!res.ok || parsed?.error) {
        throw new Error(parsed?.error || 'Server hry neodpovedá — skús to o chvíľu znova.')
      }
      return parsed?.result
    }
    const res = await supabase.functions.invoke('game-api', {
      body: requestBody,
      signal: controller.signal,
    })
    data = res.data
    error = res.error
  } catch (e) {
    // Chyba hry zo servera (hláška) nie je chyba spojenia.
    if (GAME_API_TRANSPORT === 'cloudflare' && e instanceof Error && e.message && !controller.signal.aborted) {
      throw e
    }
    // Abort (timeout) aj sieťová chyba prídu ako výnimka.
    throw new ConnectionError()
  } finally {
    clearTimeout(timer)
  }
  if (error) {
    // Edge Function vracia chyby ako {error: 'hláška'} so statusom 400 —
    // supabase-js ich balí do FunctionsHttpError, hláška je v tele odpovede
    // a error.context je Response. Pri sieťovej chybe/aborte (timeout)
    // je to ale FunctionsFetchError a error.context je pôvodná fetch
    // chyba (Error), ktorá clone()/json() nemá — bez tejto kontroly
    // volanie ctx.clone() hodilo „u.clone is not a function" a prekrylo
    // skutočnú príčinu (hlásené pri ukončení Horúceho symbolu).
    const ctx = (error as { context?: unknown }).context
    let serverMessage: string | null = null
    if (
      ctx != null &&
      typeof ctx === 'object' &&
      typeof (ctx as Response).json === 'function'
    ) {
      try {
        const res = ctx as Response
        const body = typeof res.clone === 'function' ? res.clone() : res
        const parsed = (await body.json()) as { error?: unknown }
        if (typeof parsed?.error === 'string' && parsed.error) {
          serverMessage = parsed.error
        }
      } catch {
        // Telo odpovede sa nedá prečítať — nižšie ConnectionError.
      }
    }
    if (serverMessage) throw new Error(serverMessage)
    // Bez tela odpovede = server/sieť neodpovedá, nie chyba hry.
    throw new ConnectionError('Server hry neodpovedá — skús to o chvíľu znova.')
  }
  const payload = data as { result?: unknown; error?: string } | null
  if (payload?.error) throw new Error(payload.error)
  return payload?.result
}

/** Zavolá akciu game-api; slovenská chybová hláška servera sa hodí ako Error (ako doteraz). */
export async function callGameApi(action: string, args: unknown[]): Promise<unknown> {
  const retryable = RETRYABLE_ACTIONS.has(action)
  const attempts = retryable ? 2 : 1
  let lastError: unknown = null
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) {
      // Krátka pauza pred opakovaním čítania (slabý signál sa často chytí).
      await new Promise((r) => setTimeout(r, 700))
    }
    const startedAt = Date.now()
    try {
      const result = await callGameApiOnce(action, args, retryable ? 8000 : 12000)
      lastConnectionSuccessAt = Date.now()
      // Pomalá odpoveď (> 4 s) = slabý signál, aj keď prešla.
      setConnectionStatus(Date.now() - startedAt > 4000 ? 'weak' : 'online')
      return result
    } catch (e) {
      lastError = e
      if (!isConnectionError(e)) {
        // Server odpovedal chybou hry — spojenie funguje.
        lastConnectionSuccessAt = Date.now()
        setConnectionStatus('online')
        throw e
      }
      setConnectionStatus(
        typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'weak',
      )
    }
  }
  throw lastError instanceof Error ? lastError : new ConnectionError()
}

/** Kedy naposledy prešlo volanie na server (ms epoch, 0 = zatiaľ nikdy). */
export function lastConnectionSuccess(): number {
  return lastConnectionSuccessAt
}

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

/**
 * Testovací režim (Daniel 13. 12. 2026): testy sa nesmú rátať do
 * štatistík (partie, hráči, návštevníci). Zapne sa otvorením
 * https://blizko.win/?test=1 — príznak sa uloží do localStorage
 * ('blizko-test-mode') a platí pre celé zariadenie/kontext, kým sa
 * nevypne cez ?test=0. Klient príznak posiela serveru pri vytvorení
 * hry a pripojení (game-api vtedy nepočíta daily_stats) a návštevu
 * v testovacom režime vôbec neregistruje (daily_visitors).
 * Poistka navyše: server nepočíta ani hráčov s menom začínajúcim
 * na „Zz" (konvencia testovacích mien).
 */
export const TEST_MODE_KEY = 'blizko-test-mode'

/** Konvencia testovacích mien/tímov: začínajú na „Zz“. */
export function isTestPlayerName(name: string): boolean {
  return /^zz/i.test(name.trim())
}

export function isTestMode(): boolean {
  try {
    const param = new URLSearchParams(window.location.search).get('test')
    if (param === '1') {
      localStorage.setItem(TEST_MODE_KEY, '1')
      return true
    }
    if (param === '0') {
      localStorage.removeItem(TEST_MODE_KEY)
      return false
    }
    return localStorage.getItem(TEST_MODE_KEY) === '1'
  } catch {
    return false
  }
}

/** Počítadlo návštevníkov: náhodné ID zariadenia z localStorage, zápis robí server. */

/** Stav stránky zo servera: údržba + vypnuté hry (admin, 28. 12. 2026). */
export interface SiteStatus { maintenance: boolean; disabledGames: string[] }
export async function getSiteStatus(): Promise<SiteStatus> {
  const r = (await callGameApi('getSiteStatus', [])) as SiteStatus
  return { maintenance: Boolean(r?.maintenance), disabledGames: Array.isArray(r?.disabledGames) ? r.disabledGames : [] }
}

export async function registerVisit(): Promise<number | null> {
  try {
    const KEY = 'blizko.visitor.v1'
    let id = localStorage.getItem(KEY)
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
      localStorage.setItem(KEY, id)
    }
    // V testovacom režime server návštevu nezapíše, vráti len počet.
    const result = await callGameApi('registerVisit', [id, isTestMode()])
    return typeof result === 'number' ? result : null
  } catch {
    return null
  }
}

export async function getTodayStats(): Promise<TodayStats | null> {
  return await callGameApi('getTodayStats', []) as TodayStats | null
}

// --- Prehľad návštevnosti + zálohy pre Daniela (dávka 4, 18. 12. 2026) ---
// Len súčty bez osobných údajov (návštevníci/hry/hráči za deň), chránené
// moderátorským PIN-om Súboja mozgov — prehľad je len pre Daniela.

export interface TrafficDay {
  day: string
  visitors: number
  games: number
  players: number
}

export interface BackupInfo {
  at: string
  day: string
  /** Počty záznamov v zálohe podľa tabuliek. */
  counts: Record<string, number>
  bytes: number
}

export interface TrafficOverview {
  days: TrafficDay[]
  totals: { visitors: number; games: number; players: number }
  last7: { visitors: number; games: number; players: number }
  last30: { visitors: number; games: number; players: number }
  /** Práve bežiace hry (posledné 2 hodiny, bez testovacích). */
  activeGames: number
  activePlayers: number
  /** Hry podľa režimu dnes (len tie, čo sú ešte v DB). */
  modesToday: Record<string, number>
  backups: BackupInfo[]
}

export async function getTrafficOverview(pin: string): Promise<TrafficOverview> {
  return (await callGameApi('getTrafficOverview', [pin])) as TrafficOverview
}

/** Stiahne najnovšiu (alebo vybranú) serverovú zálohu ako JSON objekt. */
export async function exportBackup(pin: string, at?: string): Promise<unknown> {
  return await callGameApi('exportBackup', [pin, at ?? null])
}

/** Obnoví dáta zo zálohy (prepíše súčasné štatistiky/archív Súboja). */
export async function restoreBackup(
  pin: string,
  at: string,
): Promise<{ restored: Record<string, number> }> {
  return (await callGameApi('restoreBackup', [pin, at])) as {
    restored: Record<string, number>
  }
}

// --- Denný rebríček + denné výzvy (13. 12. 2026, migrácia 0024) ---
export type DailyChallengeKind = 'schody' | 'kviz' | 'pesnicka' | 'obrazok'

export interface DailyLeaderboardEntry {
  rank: number
  name: string
  points: number
  wins: number
  games: number
  /** Séria dní po sebe s dennou výzvou (0 = žiadna). */
  streak: number
}

export interface DailyChallengeEntry {
  rank: number
  name: string
  points: number
  seconds: number | null
  detail: string | null
  streak: number
}

export interface DailyLeaderboard {
  day: string
  /** false = rebríček sa ešte pripravuje (migrácia 0024 v Supabase). */
  ready: boolean
  overall: DailyLeaderboardEntry[]
  challenges: Record<DailyChallengeKind, DailyChallengeEntry[]>
}

export async function getDailyLeaderboard(): Promise<DailyLeaderboard | null> {
  try {
    return (await callGameApi('getDailyLeaderboard', [])) as DailyLeaderboard
  } catch {
    // Starší server akciu ešte nepozná (pred redeployom game-api) —
    // ukáž „pripravuje sa" namiesto chyby spojenia.
    return {
      day: '',
      ready: false,
      overall: [],
      challenges: { schody: [], kviz: [], pesnicka: [], obrazok: [] },
    }
  }
}

/** Serverová relácia dennej úlohy Slovných schodov (podpísaný token). */
export interface SchodyDailySession {
  token: string
  day: string
  start: string
  goal: string
  length: number
}

/**
 * Pri štarte dennej úlohy vyžiada podpísaný token zo servera.
 * Offline / bez mena / testovací režim → null a hra beží ďalej
 * bez zápisu do denného rebríčka.
 */
export async function startSchodyDaily(
  name: string,
): Promise<SchodyDailySession | null> {
  if (isTestMode() || !name.trim()) return null
  try {
    return (await callGameApi('startSchodyDaily', [
      name.trim(),
      false,
    ])) as SchodyDailySession | null
  } catch {
    return null
  }
}

/**
 * Nápoveda v dennej úlohe cez server: vráti ďalšie slovo a nový
 * token s navýšenými hints. null = server nedostupný/neplatný
 * token (klient použije lokálny fallback bez rebríčka).
 */
export async function schodyDailyHint(
  token: string,
  currentWord: string,
): Promise<{ word: string; token: string; hints: number } | null> {
  if (isTestMode() || !token) return null
  try {
    return (await callGameApi('schodyDailyHint', [token, currentWord])) as {
      word: string
      token: string
      hints: number
    } | null
  } catch {
    return null
  }
}

/**
 * Výsledok dennej úlohy Slovných schodov do rebríčka dennej výzvy.
 * Posiela sa podpísaný token + celá cesta; body, čas aj hints
 * počíta/overuje server. Bez tokenu sa nič neposiela.
 */
export async function submitSchodyDailyResult(
  name: string,
  token: string,
  path: string[],
): Promise<boolean> {
  if (isTestMode() || !name.trim() || !token || path.length === 0) return false
  try {
    return (await callGameApi('submitSchodyDailyResult', [
      name.trim(),
      token,
      path,
      false,
    ])) as boolean
  } catch {
    return false
  }
}
export async function reportBug(gameCode: string | null,
  playerName: string | null,
  message: string,
  email: string | null = null,): Promise<boolean> {
  return await callGameApi('reportBug', [gameCode, playerName, message, email]) as boolean
}
export async function createGame(name: string,
  durationSeconds: number | null,
  mode: GameMode = 'classic',
  targetScore: number | null = null,
  // Horúci symbol: preset z obrazovky vytvorenia hry, server ho zapíše
  // rovno do počiatočného stavu lobby.
  symbolPreset: SymbolPreset | null = null,): Promise<{ code: string; token: string; playerId: string }> {
  const result = await callGameApi('createGame', [name, durationSeconds, mode, targetScore, isTestMode(), symbolPreset]) as { code: string; token: string; playerId: string }
  saveSession({ code: result.code, token: result.token })
  return result
}
export async function joinGame(code: string,
  name: string,): Promise<{ code: string; token: string; playerId: string }> {
  const result = await callGameApi('joinGame', [code, name, isTestMode()]) as { code: string; token: string; playerId: string }
  saveSession({ code: result.code, token: result.token })
  return result
}
export async function rejoinGame(code: string,
  name: string,): Promise<{ code: string; token: string; playerId: string }> {
  const result = await callGameApi('rejoinGame', [code, name, isTestMode()]) as { code: string; token: string; playerId: string }
  saveSession({ code: result.code, token: result.token })
  return result
}
export async function getState(code: string, token: string): Promise<GameState> {
  return await callGameApi('getState', [code, token]) as GameState
}
export async function startGame(code: string, token: string): Promise<void> {
  await callGameApi('startGame', [code, token])
}
export async function rematch(code: string, token: string): Promise<void> {
  await callGameApi('rematch', [code, token])
}
export async function buzzToGuess(code: string, token: string): Promise<void> {
  await callGameApi('buzzToGuess', [code, token])
}
export async function cancelBuzz(code: string, token: string): Promise<void> {
  await callGameApi('cancelBuzz', [code, token])
}
export async function judgeGuess(code: string, token: string, correct: boolean): Promise<void> {
  await callGameApi('judgeGuess', [code, token, correct])
}
export async function nextGuessWord(code: string, token: string): Promise<void> {
  await callGameApi('nextGuessWord', [code, token])
}
export async function swapGuessWord(code: string, token: string): Promise<void> {
  await callGameApi('swapGuessWord', [code, token])
}
export async function nextQuestion(code: string, token: string): Promise<void> {
  await callGameApi('nextQuestion', [code, token])
}
export async function updateGuessSettings(code: string, token: string, opts: Partial<GuessSettings>): Promise<void> {
  await callGameApi('updateGuessSettings', [code, token, opts])
}
export async function guessNeviem(code: string, token: string): Promise<void> {
  await callGameApi('guessNeviem', [code, token])
}
export async function guessHint(code: string, token: string, kind: 'second' | 'category'): Promise<void> {
  await callGameApi('guessHint', [code, token, kind])
}
export async function updateClassicSettings(code: string, token: string,
  opts: { category?: ClassicCategory; noAlcohol?: boolean; targetScore?: number | null }): Promise<void> {
  await callGameApi('updateClassicSettings', [code, token, opts])
}
export async function updateChameleonSettings(code: string,
  token: string,
  opts: {
    targetScore?: number | null
    difficulty?: ChameleonDifficulty
    chameleonCount?: number
    clueSeconds?: number
    voteSeconds?: number
    familyMode?: boolean
  },): Promise<void> {
  await callGameApi('updateChameleonSettings', [code, token, opts])
}
export async function addChameleonBot(code: string, token: string): Promise<void> {
  await callGameApi('addChameleonBot', [code, token])
}
export async function removeChameleonBot(code: string, token: string): Promise<void> {
  await callGameApi('removeChameleonBot', [code, token])
}
export async function chameleonBotTurn(code: string, token: string): Promise<boolean> {
  return await callGameApi('chameleonBotTurn', [code, token]) as boolean
}
export async function nextChameleonClue(code: string, token: string): Promise<void> {
  await callGameApi('nextChameleonClue', [code, token])
}
export async function startChameleonVoting(code: string, token: string): Promise<void> {
  await callGameApi('startChameleonVoting', [code, token])
}
export async function voteChameleon(code: string, token: string, targetId: string): Promise<void> {
  await callGameApi('voteChameleon', [code, token, targetId])
}
export async function guessChameleonWord(code: string, token: string, word: string): Promise<void> {
  await callGameApi('guessChameleonWord', [code, token, word])
}
export async function continueAfterChameleonGuess(code: string, token: string): Promise<void> {
  await callGameApi('continueAfterChameleonGuess', [code, token])
}
export async function nextChameleonRound(code: string, token: string): Promise<void> {
  await callGameApi('nextChameleonRound', [code, token])
}
export async function cancelChameleonRound(code: string, token: string): Promise<void> {
  await callGameApi('cancelChameleonRound', [code, token])
}
export async function updateKresliSettings(code: string,
  token: string,
  opts: {
    targetScore?: number
    roundSeconds?: number
    difficulty?: ChameleonDifficulty
    hintLevel?: KresliHintLevel
    teamsEnabled?: boolean
    familyMode?: boolean
  },): Promise<void> {
  await callGameApi('updateKresliSettings', [code, token, opts])
}
export async function pickKresliWord(code: string,
  token: string,
  index: number,): Promise<void> {
  await callGameApi('pickKresliWord', [code, token, index])
}
export async function submitKresliGuess(code: string,
  token: string,
  guess: string,): Promise<'correct' | 'wrong'> {
  return await callGameApi('submitKresliGuess', [code, token, guess]) as 'correct' | 'wrong'
}
export async function nextKresliRound(code: string, token: string): Promise<void> {
  await callGameApi('nextKresliRound', [code, token])
}
export async function cancelKresliRound(code: string, token: string): Promise<void> {
  await callGameApi('cancelKresliRound', [code, token])
}
export async function saveKresliStrokes(code: string,
  token: string,
  round: number,
  strokes: KresliStroke[],): Promise<void> {
  await callGameApi('saveKresliStrokes', [code, token, round, strokes])
}
export async function voteKresliFunny(code: string,
token: string,
  round: number,
  kind: 'funny' | 'heart' = 'funny',): Promise<void> {
  await callGameApi('voteKresliFunny', [code, token, round, kind])
}
export async function updateHadajKtoSettings(code: string,
  token: string,
  opts: { targetScore?: number; theme?: HadajKtoTheme },): Promise<void> {
  await callGameApi('updateHadajKtoSettings', [code, token, opts])
}
export async function pickHadajKtoCharacter(code: string,
  token: string,
  characterId: string,): Promise<void> {
  await callGameApi('pickHadajKtoCharacter', [code, token, characterId])
}
export async function answerHadajKtoQuestion(code: string,
  token: string,
  _answer: boolean,): Promise<void> {
  await callGameApi('answerHadajKtoQuestion', [code, token, _answer])
}
export async function guessHadajKtoCharacter(code: string,
  token: string,
  characterId: string,): Promise<'correct' | 'wrong'> {
  return await callGameApi('guessHadajKtoCharacter', [code, token, characterId]) as 'correct' | 'wrong'
}
export async function nextHadajKtoRound(code: string, token: string): Promise<void> {
  await callGameApi('nextHadajKtoRound', [code, token])
}
export async function reactHadajKto(code: string,
  token: string,
  emoji: string,): Promise<void> {
  await callGameApi('reactHadajKto', [code, token, emoji])
}
export async function updateSymbolSettings(code: string, token: string,
  opts: { preset?: SymbolPreset; toggles?: Partial<SymbolToggles> },): Promise<void> {
  await callGameApi('updateSymbolSettings', [code, token, opts])
}
export async function tapSymbol(code: string, token: string,
  tick: number,): Promise<{ kind: string; points: number }> {
  return await callGameApi('tapSymbol', [code, token, tick]) as { kind: string; points: number }
}
export async function advanceSymbol(
  code: string,
  token: string,
  intent: 'timeout' | 'next' | 'skipPractice' = 'timeout',
): Promise<void> {
  await callGameApi('advanceSymbol', [code, token, intent])
}
export async function initKto(code: string, token: string): Promise<void> {
  await callGameApi('initKto', [code, token])
}
export async function updateKtoSettings(code: string, token: string, opts: { totalRounds?: number; familyMode?: boolean }): Promise<void> {
  await callGameApi('updateKtoSettings', [code, token, opts])
}
export async function voteKto(code: string, token: string, targetId: string): Promise<void> {
  await callGameApi('voteKto', [code, token, targetId])
}
export async function nextKtoRound(code: string, token: string): Promise<void> {
  await callGameApi('nextKtoRound', [code, token])
}
export async function initBlesk(code: string, token: string): Promise<void> {
  await callGameApi('initBlesk', [code, token])
}
export async function updateBleskSettings(code: string, token: string, opts: { totalRounds?: number }): Promise<void> {
  await callGameApi('updateBleskSettings', [code, token, opts])
}
export async function submitBleskWord(code: string, token: string, text: string): Promise<void> {
  await callGameApi('submitBleskWord', [code, token, text])
}
export async function revealBleskRound(code: string, token: string): Promise<void> {
  await callGameApi('revealBleskRound', [code, token])
}
export async function nextBleskRound(code: string, token: string): Promise<void> {
  await callGameApi('nextBleskRound', [code, token])
}
export async function initBingo(code: string, token: string): Promise<void> {
  await callGameApi('initBingo', [code, token])
}
export async function updateBingoSettings(
  code: string,
  token: string,
  opts: {
    totalRounds?: number
    lengthMode?: 'rounds' | 'target'
    targetScore?: number
    cardsPerPlayer?: 1 | 2
    tempoSeconds?: number
    pattern?: BingoPattern
  },
): Promise<void> {
  await callGameApi('updateBingoSettings', [code, token, opts])
}
export async function bingoDrawControl(
  code: string,
  token: string,
  action: 'start' | 'pause' | 'resume' | 'drawNow',
): Promise<void> {
  await callGameApi('bingoDrawControl', [code, token, action])
}
export async function markBingoNumber(code: string, token: string, n: number): Promise<void> {
  await callGameApi('markBingoNumber', [code, token, n])
}
export async function claimBingo(
  code: string,
  token: string,
): Promise<{ ok: boolean; message: string }> {
  return (await callGameApi('claimBingo', [code, token])) as { ok: boolean; message: string }
}
export async function nextBingoRound(code: string, token: string): Promise<void> {
  await callGameApi('nextBingoRound', [code, token])
}
export async function initSarady(code: string, token: string): Promise<void> {
  await callGameApi('initSarady', [code, token])
}
export async function updateSaradySettings(
  code: string,
  token: string,
  opts: {
    playMode?: 'teams' | 'solo'
    lengthMode?: 'target' | 'rounds'
    targetScore?: number
    totalRounds?: number
    categories?: SaradyCategory[]
    familyMode?: boolean
  },
): Promise<void> {
  await callGameApi('updateSaradySettings', [code, token, opts])
}
export async function pickSaradyCard(code: string, token: string, index: number): Promise<void> {
  await callGameApi('pickSaradyCard', [code, token, index])
}
export async function skipSaradyWord(code: string, token: string): Promise<void> {
  await callGameApi('skipSaradyWord', [code, token])
}
export async function confirmSaradyGuess(code: string, token: string, guesserId: string): Promise<void> {
  await callGameApi('confirmSaradyGuess', [code, token, guesserId])
}
export async function nextSaradyTurn(code: string, token: string): Promise<void> {
  await callGameApi('nextSaradyTurn', [code, token])
}
export async function reactSarady(code: string, token: string, emoji: string): Promise<void> {
  await callGameApi('reactSarady', [code, token, emoji])
}
export async function pauseGame(code: string, token: string): Promise<void> {
  await callGameApi('pauseGame', [code, token])
}
export async function resumeGame(code: string, token: string): Promise<void> {
  await callGameApi('resumeGame', [code, token])
}
export async function initClovece(code: string, token: string): Promise<void> {
  await callGameApi('initClovece', [code, token])
}
export async function updateCloveceSettings(
  code: string, token: string,
  opts: { botCount?: number; speed?: CloveceSpeed },
): Promise<void> {
  await callGameApi('updateCloveceSettings', [code, token, opts])
}
export async function setCloveceSpectator(code: string, token: string, spectator: boolean): Promise<void> {
  await callGameApi('setCloveceSpectator', [code, token, spectator])
}
export async function cloveceRoll(code: string, token: string): Promise<void> {
  await callGameApi('cloveceRoll', [code, token])
}
export async function cloveceMove(code: string, token: string, pawn: number): Promise<void> {
  await callGameApi('cloveceMove', [code, token, pawn])
}
export async function cloveceBotStep(code: string, token: string): Promise<void> {
  await callGameApi('cloveceBotStep', [code, token])
}
export async function reactClovece(code: string, token: string, emoji: string): Promise<void> {
  await callGameApi('reactClovece', [code, token, emoji])
}
export async function saveSaradyStrokes(
  code: string,
  token: string,
  turnSeq: number,
  strokes: KresliStroke[],
): Promise<void> {
  await callGameApi('saveSaradyStrokes', [code, token, turnSeq, strokes])
}
export async function initFaraon(code: string, token: string): Promise<void> {
  await callGameApi('initFaraon', [code, token])
}
export async function updateFaraonSettings(
  code: string,
  token: string,
  opts: { totalRounds?: number },
): Promise<void> {
  await callGameApi('updateFaraonSettings', [code, token, opts])
}
export async function faraonPlay(
  code: string,
  token: string,
  cards: FaraonCard[],
  chosenSuit?: FaraonSuit | null,
  returnTargetId?: string | null,
): Promise<void> {
  await callGameApi('faraonPlay', [code, token, cards, chosenSuit ?? null, returnTargetId ?? null])
}
export async function faraonDraw(code: string, token: string): Promise<void> {
  await callGameApi('faraonDraw', [code, token])
}
export async function faraonAccept(code: string, token: string): Promise<void> {
  await callGameApi('faraonAccept', [code, token])
}
export async function nextFaraonRound(code: string, token: string): Promise<void> {
  await callGameApi('nextFaraonRound', [code, token])
}
export async function updateNeprezradSettings(code: string,
  token: string,
  opts: {
    targetScore?: number
    turnSeconds?: number
    difficulty?: ChameleonDifficulty
    teamNames?: [string, string]
    assign?: { playerId: string; team: number }
    shuffleTeams?: boolean
    familyMode?: boolean
  },): Promise<void> {
  await callGameApi('updateNeprezradSettings', [code, token, opts])
}
export async function neprezradCardResult(code: string,
  token: string,
  result: 'guessed' | 'forbidden' | 'skipped',): Promise<void> {
  await callGameApi('neprezradCardResult', [code, token, result])
}
export async function endNeprezradTurnEarly(code: string, token: string): Promise<void> {
  await callGameApi('endNeprezradTurnEarly', [code, token])
}
export async function nextNeprezradTurn(code: string, token: string): Promise<void> {
  await callGameApi('nextNeprezradTurn', [code, token])
}
export async function reactNeprezrad(code: string,
  token: string,
  emoji: string,): Promise<void> {
  await callGameApi('reactNeprezrad', [code, token, emoji])
}
export async function updateKvizSettings(code: string,
  token: string,
  opts: {
    lengthMode?: 'questions' | 'target'
    totalQuestions?: number
    targetScore?: number
    questionSeconds?: number
    difficulty?: ChameleonDifficulty | 'stupajuca'
    seenIds?: number[]
    daily?: boolean
    familyMode?: boolean
  },): Promise<void> {
  await callGameApi('updateKvizSettings', [code, token, opts])
}
export async function answerKviz(code: string,
  token: string,
  choice: number,): Promise<void> {
  await callGameApi('answerKviz', [code, token, choice])
}
export async function useKvizFifty(code: string, token: string): Promise<void> {
  await callGameApi('useKvizFifty', [code, token])
}
export async function nextKvizQuestion(code: string, token: string): Promise<void> {
  await callGameApi('nextKvizQuestion', [code, token])
}
export async function updatePesnickaSettings(code: string,
token: string,
  opts: {
    category?: string
    categories?: string[]
    difficulty?: number
    lengthMode?: 'rounds' | 'target'
    totalRounds?: number
    targetScore?: number
    daily?: boolean
  },): Promise<void> {
  await callGameApi('updatePesnickaSettings', [code, token, opts])
}
export async function buzzPesnicka(code: string, token: string): Promise<void> {
  await callGameApi('buzzPesnicka', [code, token])
}
export async function cancelPesnickaBuzz(code: string, token: string): Promise<void> {
  await callGameApi('cancelPesnickaBuzz', [code, token])
}
export async function skipPesnickaSegment(code: string, token: string): Promise<void> {
  await callGameApi('skipPesnickaSegment', [code, token])
}
export async function revealPesnicka(code: string, token: string): Promise<void> {
  await callGameApi('revealPesnicka', [code, token])
}
export async function searchPesnicka(code: string,
token: string,
  query: string,): Promise<PesnickaSearchResult[]> {
  return await callGameApi('searchPesnicka', [code, token, query]) as PesnickaSearchResult[]
}
export async function guessPesnicka(code: string,
token: string,
  trackId: number,
  title: string,
  artist: string,): Promise<'correct' | 'wrong'> {
  return await callGameApi('guessPesnicka', [code, token, trackId, title, artist]) as 'correct' | 'wrong'
}
export async function nextPesnickaRound(code: string, token: string): Promise<void> {
  await callGameApi('nextPesnickaRound', [code, token])
}
export async function updateObrazokSettings(code: string,
token: string,
  opts: {
    speed?: ObrazokSpeed
    difficultyMode?: ObrazokDifficultyMode
    categories?: ObrazokKategoria[]
    lengthMode?: 'rounds' | 'target'
    totalRounds?: number
    targetScore?: number
    daily?: boolean
  },): Promise<void> {
  await callGameApi('updateObrazokSettings', [code, token, opts])
}
export async function buzzObrazok(code: string, token: string): Promise<void> {
  await callGameApi('buzzObrazok', [code, token])
}
export async function guessObrazok(code: string,
token: string,
  text: string,): Promise<'correct' | 'wrong' | 'typo'> {
  return await callGameApi('guessObrazok', [code, token, text]) as 'correct' | 'wrong' | 'typo'
}
/** Potvrdenie preklepu: Áno = tip platí ako správny, Nie = nesprávny. */
export async function confirmObrazokTypo(
  code: string,
  token: string,
  accept: boolean,
): Promise<'correct' | 'wrong'> {
  return await callGameApi('confirmObrazokTypo', [code, token, accept]) as 'correct' | 'wrong'
}
export async function nextObrazokRound(code: string, token: string): Promise<void> {
  await callGameApi('nextObrazokRound', [code, token])
}
export async function claimMission(code: string, token: string): Promise<void> {
  await callGameApi('claimMission', [code, token])
}
export async function withdrawClaim(code: string, token: string): Promise<void> {
  await callGameApi('withdrawClaim', [code, token])
}
export async function giveUpMission(code: string, token: string): Promise<void> {
  await callGameApi('giveUpMission', [code, token])
}
export async function swapMission(code: string, token: string): Promise<void> {
  await callGameApi('swapMission', [code, token])
}
export async function respondClaim(code: string,
  token: string,
  missionId: string,
  confirm: boolean,): Promise<void> {
  await callGameApi('respondClaim', [code, token, missionId, confirm])
}
export async function addReaction(code: string,
  token: string,
  missionId: string,
  emoji: string,): Promise<void> {
  await callGameApi('addReaction', [code, token, missionId, emoji])
}
export async function endGame(code: string, token: string): Promise<void> {
  await callGameApi('endGame', [code, token])
}
export async function chooseTiebreak(code: string,
  token: string,
  kind: TiebreakKind,): Promise<void> {
  await callGameApi('chooseTiebreak', [code, token, kind])
}
export async function playTicTacToe(code: string, token: string, cell: number): Promise<void> {
  await callGameApi('playTicTacToe', [code, token, cell])
}
export async function nextTicTacToeRound(code: string, token: string): Promise<void> {
  await callGameApi('nextTicTacToeRound', [code, token])
}
export async function answerQuiz(code: string, token: string, choice: number): Promise<void> {
  await callGameApi('answerQuiz', [code, token, choice])
}
export async function leaveGame(code: string, token: string): Promise<void> {
  await callGameApi('leaveGame', [code, token])
}
export async function kickPlayer(code: string, token: string, playerId: string): Promise<void> {
  await callGameApi('kickPlayer', [code, token, playerId])
}
export async function addCustomWord(code: string,
  token: string,
  word: string,
  category?: string | null,): Promise<void> {
  await callGameApi('addCustomWord', [code, token, word, category])
}

// ---------------------------------------------------------------------------
// Realtime broadcast (len pingy a kreslenie — žiadne dáta z tabuliek)
// ---------------------------------------------------------------------------

export interface KresliBroadcast {
  kind: 'strokes' | 'clear' | 'snapshot-request' | 'snapshot'
  round: number
  /** Id odosielateľa (kresliaci pri ťahoch/snapshote). */
  from: string
  strokes?: KresliStroke[]
  /** Poradie ťahu v kole a kumulatívny počet jeho bodov po tomto
   *  segmente — hádač podľa nich zahodí duplicitný segment, keď
   *  ten istý úsek dorazí aj záložným delta pollingom. */
  sid?: number
  pts?: number
}

type KresliBroadcastHandler = (msg: KresliBroadcast) => void
const kresliHandlers = new Map<string, Set<KresliBroadcastHandler>>()
const gameChannels = new Map<string, ReturnType<typeof supabase.channel>>()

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

/** Ping ostatným telefónom po vlastnej akcii, aby si hneď obnovili
 *  stav (server posiela rovnaký ping, toto je poistka, keď serverový
 *  broadcast nedorazí — synchronizácia 13. 12. 2026). */
export function sendChangedPing(gameId: string): void {
  if (isCloudflareTransport()) return
  const channel = gameChannels.get(gameId)
  if (!channel) return
  void channel.send({ type: 'broadcast', event: 'changed', payload: {} })
}

/** Odošle správu Čmáranice živým kanálom. Na Cloudflare ide priamo
 *  cez WebRTC datachannel telefón → telefón (pozri startKresliRtc
 *  nižšie); keď spojenie ešte nie je / zlyhalo, ťahy doručí záložný
 *  delta polling (queueKresliLiveStrokes). Na Supabase transporte
 *  ostáva pôvodný broadcast kanál. */
export function sendKresliBroadcast(gameId: string, msg: KresliBroadcast): void {
  if (isCloudflareTransport()) {
    kresliRtcSend(gameId, msg)
    return
  }
  const channel = gameChannels.get(gameId)
  if (!channel) return
  void channel.send({ type: 'broadcast', event: 'kresli', payload: msg })
}

/* Živý kanál Čmáranice cez WebRTC (Cloudflare, 30. 12. 2026):
   kresliaci má ku každému hádačovi RTCDataChannel a ťahy idú
   priamo medzi telefónmi — odozva jednotky ms na spoločnej Wi-Fi
   namiesto ~150–250 ms cez serverový polling. Server (game-api
   akcie kresliSignalSend/Poll) slúži len ako signalizačná
   schránka na výmenu offer/answer/ICE pri nadviazaní; STUN je
   verejný, TURN nemáme — kde priame spojenie cez NAT neprejde,
   ostáva záložný delta polling a hra beží ako doteraz.
   Spojenie sa nadväzuje už vo fáze výberu slova, aby pri štarte
   kreslenia bolo hotové. */
interface KresliRtcPeer {
  pc: RTCPeerConnection
  dc: RTCDataChannel | null
  open: boolean
  createdAt: number
  pendingIce: RTCIceCandidateInit[]
}

interface KresliRtcSession {
  gameId: string
  roundSeq: number
  myId: string
  isDrawer: boolean
  drawerId: string | null
  peers: Map<string, KresliRtcPeer>
  lastSignalId: number
  stopped: boolean
  pollTimer: ReturnType<typeof setTimeout> | null
  helloTimer: ReturnType<typeof setTimeout> | null
  gotOffer: boolean
  onPeers: (openPeers: number) => void
}

let kresliRtc: KresliRtcSession | null = null

const KRESLI_RTC_ICE: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
]

function kresliRtcOpenCount(s: KresliRtcSession): number {
  let n = 0
  for (const p of s.peers.values()) if (p.open) n++
  return n
}

function kresliRtcNotify(s: KresliRtcSession): void {
  try {
    s.onPeers(kresliRtcOpenCount(s))
  } catch {
    /* callback nesmie pokaziť kanál */
  }
}

async function kresliSignalSend(
  roundSeq: number,
  toId: string,
  kind: 'hello' | 'offer' | 'answer' | 'ice',
  payload: string,
): Promise<void> {
  const session = loadSession()
  if (!session) return
  try {
    await callGameApi('kresliSignalSend', [
      session.code,
      session.token,
      roundSeq,
      toId,
      kind,
      payload,
    ])
  } catch {
    /* signalizácia je best-effort, záloha je delta polling */
  }
}

function kresliRtcDeliver(s: KresliRtcSession, peerId: string, raw: unknown): void {
  if (typeof raw !== 'string' || raw.length > 200_000) return
  let msg: KresliBroadcast
  try {
    msg = JSON.parse(raw) as KresliBroadcast
  } catch {
    return
  }
  if (!msg || typeof msg !== 'object') return
  // Odosielateľa určuje spojenie, nie obsah správy.
  msg.from = peerId
  const handlers = kresliHandlers.get(s.gameId)
  if (!handlers) return
  for (const h of [...handlers]) {
    try {
      h(msg)
    } catch {
      /* handler nesmie pokaziť kanál */
    }
  }
}

function kresliRtcWireChannel(
  s: KresliRtcSession,
  peerId: string,
  peer: KresliRtcPeer,
  dc: RTCDataChannel,
): void {
  peer.dc = dc
  dc.onopen = () => {
    peer.open = true
    kresliRtcNotify(s)
    // Hádač si hneď po spojení vyžiada snapshot, keby kreslenie
    // už bežalo (neskorý príchod / obnova stránky).
    if (!s.isDrawer && s.drawerId) {
      kresliRtcSend(s.gameId, {
        kind: 'snapshot-request',
        round: s.roundSeq,
        from: s.myId,
      })
    }
  }
  dc.onclose = () => {
    peer.open = false
    kresliRtcNotify(s)
  }
  dc.onmessage = (e) => kresliRtcDeliver(s, peerId, e.data)
}

function kresliRtcDropPeer(s: KresliRtcSession, peerId: string): void {
  const peer = s.peers.get(peerId)
  if (!peer) return
  s.peers.delete(peerId)
  try {
    peer.dc?.close()
  } catch { /* ignore */ }
  try {
    peer.pc.close()
  } catch { /* ignore */ }
  kresliRtcNotify(s)
  // Hádač po páde spojenia znova ohlási hello — kresliaci vytvorí
  // nové spojenie. Kresliaci len čaká na hello.
  if (!s.isDrawer && !s.stopped && s.drawerId) {
    s.gotOffer = false
    kresliRtcHelloLoop(s)
  }
}

function kresliRtcNewPeer(s: KresliRtcSession, peerId: string): KresliRtcPeer {
  const pc = new RTCPeerConnection({ iceServers: KRESLI_RTC_ICE })
  const peer: KresliRtcPeer = {
    pc,
    dc: null,
    open: false,
    createdAt: Date.now(),
    pendingIce: [],
  }
  s.peers.set(peerId, peer)
  pc.onicecandidate = (e) => {
    if (!e.candidate || s.stopped) return
    void kresliSignalSend(
      s.roundSeq,
      peerId,
      'ice',
      JSON.stringify(e.candidate.toJSON()),
    )
  }
  pc.onconnectionstatechange = () => {
    const st = pc.connectionState
    if (st === 'failed' || st === 'closed') {
      kresliRtcDropPeer(s, peerId)
    } else if (st === 'disconnected') {
      // Krátky výpadok Wi-Fi sa vie sám zotaviť; až keď trvá,
      // spojenie zahodíme a nadviažeme nanovo.
      window.setTimeout(() => {
        if (!s.stopped && s.peers.get(peerId) === peer &&
            pc.connectionState === 'disconnected') {
          kresliRtcDropPeer(s, peerId)
        }
      }, 4000)
    }
  }
  if (!s.isDrawer) {
    pc.ondatachannel = (e) => kresliRtcWireChannel(s, peerId, peer, e.channel)
  }
  return peer
}

async function kresliRtcApplyIce(
  peer: KresliRtcPeer,
  payload: string,
): Promise<void> {
  let cand: RTCIceCandidateInit
  try {
    cand = JSON.parse(payload) as RTCIceCandidateInit
  } catch {
    return
  }
  if (!peer.pc.remoteDescription) {
    peer.pendingIce.push(cand)
    return
  }
  try {
    await peer.pc.addIceCandidate(cand)
  } catch {
    /* neplatný kandidát spojenie nepokazí */
  }
}

async function kresliRtcFlushIce(peer: KresliRtcPeer): Promise<void> {
  const pending = peer.pendingIce
  peer.pendingIce = []
  for (const cand of pending) {
    try {
      await peer.pc.addIceCandidate(cand)
    } catch {
      /* ignore */
    }
  }
}

/** Kresliaci: hádač sa ohlásil — vytvor spojenie a pošli offer. */
async function kresliRtcOnHello(s: KresliRtcSession, guesserId: string): Promise<void> {
  const existing = s.peers.get(guesserId)
  if (existing) {
    // Opakované hello počas nadväzovania / pri otvorenom spojení
    // ignoruj; staré neotvorené spojenie nahraď novým.
    if (existing.open || Date.now() - existing.createdAt < 10_000) return
    kresliRtcDropPeer(s, guesserId)
  }
  const peer = kresliRtcNewPeer(s, guesserId)
  const dc = peer.pc.createDataChannel('kresli', { ordered: true })
  kresliRtcWireChannel(s, guesserId, peer, dc)
  try {
    const offer = await peer.pc.createOffer()
    await peer.pc.setLocalDescription(offer)
    if (s.stopped) return
    await kresliSignalSend(s.roundSeq, guesserId, 'offer', JSON.stringify(offer))
  } catch {
    kresliRtcDropPeer(s, guesserId)
  }
}

/** Hádač: offer od kresliaceho — odpovedz answerom. */
async function kresliRtcOnOffer(s: KresliRtcSession, payload: string): Promise<void> {
  if (!s.drawerId) return
  s.gotOffer = true
  const existing = s.peers.get(s.drawerId)
  if (existing?.open) return
  if (existing) kresliRtcDropPeer(s, s.drawerId)
  const peer = kresliRtcNewPeer(s, s.drawerId)
  try {
    const offer = JSON.parse(payload) as RTCSessionDescriptionInit
    await peer.pc.setRemoteDescription(offer)
    await kresliRtcFlushIce(peer)
    const answer = await peer.pc.createAnswer()
    await peer.pc.setLocalDescription(answer)
    if (s.stopped) return
    await kresliSignalSend(s.roundSeq, s.drawerId, 'answer', JSON.stringify(answer))
  } catch {
    kresliRtcDropPeer(s, s.drawerId)
  }
}

async function kresliRtcOnSignal(
  s: KresliRtcSession,
  msg: { from: string; kind: string; payload: string },
): Promise<void> {
  if (s.stopped || !msg.from || msg.from === s.myId) return
  if (s.isDrawer) {
    if (msg.kind === 'hello') {
      await kresliRtcOnHello(s, msg.from)
    } else if (msg.kind === 'answer') {
      const peer = s.peers.get(msg.from)
      if (!peer) return
      try {
        await peer.pc.setRemoteDescription(
          JSON.parse(msg.payload) as RTCSessionDescriptionInit,
        )
        await kresliRtcFlushIce(peer)
      } catch {
        kresliRtcDropPeer(s, msg.from)
      }
    } else if (msg.kind === 'ice') {
      const peer = s.peers.get(msg.from)
      if (peer) await kresliRtcApplyIce(peer, msg.payload)
    }
  } else {
    if (msg.from !== s.drawerId) return
    if (msg.kind === 'offer') {
      await kresliRtcOnOffer(s, msg.payload)
    } else if (msg.kind === 'ice') {
      const peer = s.peers.get(msg.from)
      if (peer) await kresliRtcApplyIce(peer, msg.payload)
      else {
        // ICE pred offerom: podrž ho v dočasnom peerovi bez PC by
        // nešlo — offer chodí cez tú istú schránku skôr (poradie
        // id), takže sem sa legitímne nedostaneme.
      }
    }
  }
}

function kresliRtcHelloLoop(s: KresliRtcSession): void {
  if (s.stopped || s.isDrawer || !s.drawerId) return
  if (s.helloTimer) return
  const tick = () => {
    s.helloTimer = null
    if (s.stopped || s.gotOffer || kresliRtcOpenCount(s) > 0) return
    void kresliSignalSend(s.roundSeq, s.drawerId!, 'hello', '')
    s.helloTimer = setTimeout(tick, 3000)
  }
  tick()
}

function kresliRtcPollLoop(s: KresliRtcSession): void {
  const tick = async () => {
    if (s.stopped) return
    const session = loadSession()
    let delay = 600
    if (session && document.visibilityState === 'visible') {
      try {
        const result = (await callGameApi('kresliSignalPoll', [
          session.code,
          session.token,
          s.roundSeq,
          s.lastSignalId,
        ])) as {
          messages?: { id: number; from: string; kind: string; payload: string }[]
        } | null
        const messages = Array.isArray(result?.messages) ? result.messages : []
        for (const msg of messages) {
          if (typeof msg.id === 'number' && msg.id > s.lastSignalId) {
            s.lastSignalId = msg.id
          }
          await kresliRtcOnSignal(s, msg)
          if (s.stopped) return
        }
      } catch {
        delay = 2000
      }
    }
    // Keď je spojenie hotové, signalizáciu stačí kontrolovať
    // zriedka (nový hádač / obnova spojenia); kresliaci polluje
    // častejšie, lebo nevie, koľko hádačov ešte príde.
    if (kresliRtcOpenCount(s) > 0) delay = s.isDrawer ? 1500 : 4000
    s.pollTimer = setTimeout(() => void tick(), delay)
  }
  void tick()
}

/** Spustí živý WebRTC kanál pre aktuálne kolo Čmáranice.
 *  Vráti funkciu na zastavenie. Len Cloudflare transport; inde
 *  no-op (Supabase broadcast). onPeers hlási počet otvorených
 *  spojení, aby klient vedel spomaliť záložný polling. */
export function startKresliRtc(opts: {
  gameId: string
  roundSeq: number
  myId: string
  isDrawer: boolean
  drawerId: string | null
  onPeers: (openPeers: number) => void
}): () => void {
  if (!isCloudflareTransport() || typeof RTCPeerConnection === 'undefined') {
    return () => {}
  }
  if (!opts.isDrawer && !opts.drawerId) return () => {}
  if (kresliRtc) stopKresliRtcSession(kresliRtc)
  const s: KresliRtcSession = {
    gameId: opts.gameId,
    roundSeq: opts.roundSeq,
    myId: opts.myId,
    isDrawer: opts.isDrawer,
    drawerId: opts.drawerId,
    peers: new Map(),
    lastSignalId: 0,
    stopped: false,
    pollTimer: null,
    helloTimer: null,
    gotOffer: false,
    onPeers: opts.onPeers,
  }
  kresliRtc = s
  kresliRtcPollLoop(s)
  kresliRtcHelloLoop(s)
  return () => stopKresliRtcSession(s)
}

function stopKresliRtcSession(s: KresliRtcSession): void {
  if (s.stopped) return
  s.stopped = true
  if (s.pollTimer) clearTimeout(s.pollTimer)
  if (s.helloTimer) clearTimeout(s.helloTimer)
  for (const peerId of [...s.peers.keys()]) {
    const peer = s.peers.get(peerId)
    try {
      peer?.dc?.close()
    } catch { /* ignore */ }
    try {
      peer?.pc.close()
    } catch { /* ignore */ }
  }
  s.peers.clear()
  if (kresliRtc === s) kresliRtc = null
  kresliRtcNotify(s)
}

/** Pošle správu cez otvorené WebRTC spojenia aktuálneho kola.
 *  Kresliaci všetkým hádačom, hádač len kresliacemu. */
function kresliRtcSend(gameId: string, msg: KresliBroadcast): void {
  const s = kresliRtc
  if (!s || s.stopped || s.gameId !== gameId || msg.round !== s.roundSeq) return
  let text: string
  try {
    text = JSON.stringify(msg)
  } catch {
    return
  }
  for (const peer of s.peers.values()) {
    if (!peer.open || !peer.dc) continue
    // Pri zahltenom kanáli segment preskoč — ďalší segment nesie
    // novšie body a záložný polling rozdiel dorovná.
    if (peer.dc.bufferedAmount > 256_000) continue
    try {
      peer.dc.send(text)
    } catch {
      /* spojenie medzitým padlo, onclose to uprace */
    }
  }
}

/* Živé ťahy Čmáranice bez broadcastu (Cloudflare):
   kresliaci posiela každých ~50 ms len nové body (delta segmenty),
   hádači si každých ~60 ms pýtajú len chýbajúce segmenty. Celé
   plátno ide len na začiatku kola, po vymazaní a pri nesúlade
   základu. Starý snapshot protokol ostáva ako záloha, keby nový
   klient narazil na starší server počas nasadzovania. */
const KRESLI_LIVE_INTERVAL_MS = 50

interface KresliLiveBase {
  code: string
  roundSeq: number
  epoch: number
  counts: number[]
  meta: { c: string; w: number; firstX: number; firstY: number; lastX: number; lastY: number }[]
}

let kresliLivePending: {
  roundSeq: number
  strokes: KresliStroke[]
  forceReset: boolean
} | null = null
let kresliLiveTimer: ReturnType<typeof setTimeout> | null = null
let kresliLiveInFlight = false
let kresliLiveLastSentAt = 0
let kresliLiveBase: KresliLiveBase | null = null
let kresliLiveDeltaUnsupported = false

function kresliCounts(strokes: KresliStroke[]): number[] {
  return strokes.map((st) => Math.floor(st.p.length / 2))
}

function kresliBaseFrom(
  code: string,
  roundSeq: number,
  epoch: number,
  strokes: KresliStroke[],
): KresliLiveBase {
  return {
    code,
    roundSeq,
    epoch,
    counts: kresliCounts(strokes),
    meta: strokes.map((st) => ({
      c: st.c,
      w: st.w,
      firstX: st.p[0] ?? 0,
      firstY: st.p[1] ?? 0,
      lastX: st.p[st.p.length - 2] ?? 0,
      lastY: st.p[st.p.length - 1] ?? 0,
    })),
  }
}

function cleanKresliSegment(
  i: number,
  from: number,
  st: KresliStroke,
): KresliLiveSegment | null {
  const clean = sanitizeKresliStrokes([{ c: st.c, w: st.w, p: st.p.slice(from * 2) }])[0]
  return clean ? { i, from, ...clean } : null
}

/** Zaradí najnovšie plátno na odoslanie. Pri pohybe prsta sa volá
 *  často; skutočný zápis beží najviac raz za 50 ms a vždy nesie
 *  najnovšie body, takže sa nič nestráca ani nehromadí fronta. */
export function queueKresliLiveStrokes(
  roundSeq: number,
  strokes: KresliStroke[],
  force = false,
): void {
  if (!isCloudflareTransport()) return
  const forceReset = Boolean(
    force && strokes.length === 0,
  ) || Boolean(kresliLivePending?.forceReset && kresliLivePending.roundSeq === roundSeq)
  kresliLivePending = { roundSeq, strokes, forceReset }
  const flush = () => {
    kresliLiveTimer = null
    if (kresliLiveInFlight || !kresliLivePending) return
    const wait = force
      ? 0
      : KRESLI_LIVE_INTERVAL_MS - (Date.now() - kresliLiveLastSentAt)
    if (wait > 0) {
      kresliLiveTimer = setTimeout(flush, wait)
      return
    }
    const pending = kresliLivePending
    kresliLivePending = null
    const session = loadSession()
    if (!session) return
    // Snapshot v čase odoslania — strokesRef sa medzitým ďalej mení.
    const snapshot = pending.strokes.map((st) => ({
      c: st.c,
      w: st.w,
      p: [...st.p],
    }))
    const base =
      kresliLiveBase &&
      kresliLiveBase.code === session.code &&
      kresliLiveBase.roundSeq === pending.roundSeq
        ? kresliLiveBase
        : null
    let payload: {
      reset: boolean
      epoch: number
      baseCounts: number[]
      segments: KresliLiveSegment[]
      strokes: KresliStroke[]
    } | null = null
    if (base && !pending.forceReset && snapshot.length >= base.counts.length) {
      const segments: KresliLiveSegment[] = []
      let valid = true
      for (let i = 0; i < snapshot.length; i++) {
        const st = snapshot[i]
        const points = Math.floor(st.p.length / 2)
        if (i < base.counts.length) {
          const meta = base.meta[i]
          if (
            points < base.counts[i] ||
            st.c !== meta.c ||
            st.w !== meta.w ||
            st.p[0] !== meta.firstX ||
            st.p[1] !== meta.firstY ||
            (base.counts[i] > 0 &&
              (st.p[(base.counts[i] - 1) * 2] !== meta.lastX ||
                st.p[(base.counts[i] - 1) * 2 + 1] !== meta.lastY))
          ) {
            valid = false
            break
          }
          if (points > base.counts[i]) {
            const segment = cleanKresliSegment(
              i,
              Math.max(0, base.counts[i] - 1),
              st,
            )
            if (!segment) {
              valid = false
              break
            }
            segments.push(segment)
          }
        } else {
          const segment = cleanKresliSegment(i, 0, st)
          if (!segment) {
            valid = false
            break
          }
          segments.push(segment)
        }
      }
      if (valid) {
        payload = {
          reset: false,
          epoch: base.epoch,
          baseCounts: base.counts,
          segments,
          strokes: [],
        }
      }
    }
    if (!payload) {
      payload = {
        reset: true,
        epoch: base?.epoch ?? 0,
        baseCounts: [],
        segments: [],
        strokes: sanitizeKresliStrokes(snapshot),
      }
    }
    // Bez nových bodov netreba sieťový zápis.
    if (
      !payload.reset &&
      payload.segments.length === 0 &&
      !kresliLivePending
    ) {
      return
    }
    kresliLiveInFlight = true
    kresliLiveLastSentAt = Date.now()
    let sendFailed = false
    const send = async () => {
      if (!kresliLiveDeltaUnsupported) {
        try {
          const result = await callGameApi('saveKresliLiveDelta', [
            session.code,
            session.token,
            pending.roundSeq,
            payload,
          ]) as {
            applied?: unknown
            epoch?: unknown
            counts?: unknown
          } | null
          const counts = Array.isArray(result?.counts)
            ? result.counts.filter((n): n is number => typeof n === 'number')
            : []
          const expected = kresliCounts(
            payload.reset ? payload.strokes : snapshot,
          )
          // D1 vie zápis vykonať, ale potvrdenie vrátiť ako
          // applied=false (živý test 30. 12. 2026). Keď server
          // hlási presne očakávané počty bodov v rovnakej epoche,
          // delta je uložená a netreba posielať celé plátno; ak by
          // body nesedeli, ďalší segment server odmietne a príde reset.
          if (
            counts.length === expected.length &&
            counts.every((n, i) => n === expected[i]) &&
            (result?.applied === true ||
              (typeof result?.epoch === 'number' &&
                result.epoch === (payload.reset ? payload.epoch + 1 : payload.epoch)))
          ) {
            kresliLiveBase = kresliBaseFrom(
              session.code,
              pending.roundSeq,
              typeof result.epoch === 'number' ? result.epoch : payload.epoch,
              payload.reset ? payload.strokes : snapshot,
            )
            return
          }
          // Server má iný základ (napr. obnova stránky) — celé plátno.
          kresliLiveBase = null
          if (!kresliLivePending) {
            kresliLivePending = {
              roundSeq: pending.roundSeq,
              strokes: pending.strokes,
              forceReset: true,
            }
          } else {
            kresliLivePending.forceReset = true
          }
          return
        } catch (e) {
          if (!(e instanceof Error) || !e.message.includes('Neznáma akcia')) {
            throw e
          }
          kresliLiveDeltaUnsupported = true
        }
      }
      await callGameApi('saveKresliLiveStrokes', [
        session.code,
        session.token,
        pending.roundSeq,
        sanitizeKresliStrokes(snapshot),
      ])
      kresliLiveBase = kresliBaseFrom(
        session.code,
        pending.roundSeq,
        0,
        sanitizeKresliStrokes(snapshot),
      )
    }
    void send()
      .catch(() => {
        sendFailed = true
        /* ďalší segment/reset o chvíľu stav aj tak prepíše */
        kresliLiveBase = null
        if (!kresliLivePending) {
          kresliLivePending = {
            roundSeq: pending.roundSeq,
            strokes: pending.strokes,
            forceReset: true,
          }
        }
      })
      .finally(() => {
        kresliLiveInFlight = false
        if (kresliLivePending && !kresliLiveTimer) {
          kresliLiveTimer = setTimeout(flush, sendFailed ? 300 : 0)
        }
      })
  }
  if (!kresliLiveTimer && !kresliLiveInFlight) {
    kresliLiveTimer = setTimeout(flush, force ? 0 : 0)
  }
}

export interface KresliLiveDeltaResult {
  updatedAt: string | null
  seq: number
  epoch: number
  reset: boolean
  strokes: KresliStroke[] | null
  segments: KresliLiveSegment[] | null
  counts: number[]
}

/** Ľahké čítanie chýbajúcich segmentov pre hádačov. Vráti null pri
 *  chybe spojenia (klient vtedy chvíľu počká), inak aj prázdnu
 *  odpoveď bez zmeny. */
export async function fetchKresliLiveDelta(
  roundSeq: number,
  knownSeq: number | null,
  knownEpoch: number | null,
  knownCounts: number[],
  knownUpdatedAt: string | null,
): Promise<KresliLiveDeltaResult | null> {
  if (!isCloudflareTransport()) return null
  const session = loadSession()
  if (!session) return null
  if (!kresliLiveDeltaUnsupported) {
    try {
      const result = await callGameApi('getKresliLiveDelta', [
        session.code,
        session.token,
        roundSeq,
        knownSeq,
        knownEpoch,
        knownCounts,
      ])
      if (!result || typeof result !== 'object') return null
      const r = result as Record<string, unknown>
      return {
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : null,
        seq: typeof r.seq === 'number' ? r.seq : 0,
        epoch: typeof r.epoch === 'number' ? r.epoch : 0,
        reset: r.reset === true,
        strokes: Array.isArray(r.strokes) ? (r.strokes as KresliStroke[]) : null,
        segments: Array.isArray(r.segments)
          ? (r.segments as KresliLiveSegment[])
          : null,
        counts: Array.isArray(r.counts)
          ? r.counts.filter((n): n is number => typeof n === 'number')
          : [],
      }
    } catch (e) {
      if (!(e instanceof Error) || !e.message.includes('Neznáma akcia')) {
        return null
      }
      kresliLiveDeltaUnsupported = true
    }
  }
  // Záloha pre starší server: celé plátno ako reset.
  try {
    const result = await callGameApi('getKresliLiveStrokes', [
      session.code,
      session.token,
      roundSeq,
      knownUpdatedAt,
    ])
    if (!result || typeof result !== 'object') return null
    const r = result as { updatedAt?: unknown; strokes?: unknown }
    const strokes = Array.isArray(r.strokes) ? (r.strokes as KresliStroke[]) : null
    return {
      updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : null,
      seq: knownSeq ?? 0,
      epoch: knownEpoch ?? 0,
      reset: Boolean(strokes),
      strokes,
      segments: null,
      counts: strokes ? kresliCounts(strokes) : knownCounts,
    }
  } catch {
    return null
  }
}

/**
 * Prihlási odber zmien hry. Server po každej mutácii pošle broadcast ping
 * bez dát (event 'changed') a klient si stav stiahne cez game-api.
 * postgres_changes sa nepoužíva — payload by niesol celý riadok vrátane
 * tajomstiev. Polling v App.tsx ostáva ako poistka.
 */
export function subscribeToGame(gameId: string, onChange: () => void): () => void {
  // Cloudflare transport: žiadny Supabase kanál (egress), zmeny
  // prinesie polling v App.tsx (2 s) a ťahy Čmáranice liveStrokes
  // vo view. onChange sa zámerne nevolá — polling beží vždy.
  if (isCloudflareTransport()) return () => {}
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
    .on('broadcast', { event: 'changed' }, () => onChange())
    .subscribe()
  gameChannels.set(gameId, channel)
  return () => {
    if (gameChannels.get(gameId) === channel) gameChannels.delete(gameId)
    void supabase.removeChannel(channel)
  }
}
