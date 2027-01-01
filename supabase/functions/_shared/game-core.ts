// Herné jadro ?BLIZKO! — celá herná logika všetkých režimov.
// Beží LEN na serveri (Edge Function game-api, Deno) so service-role
// prístupom do DB. Klient (src/lib/game.ts) je tenký: posiela akcie
// {action, args} a dostáva späť len redigovaný GameState volajúceho
// hráča, takže cudzie tajné slová, úlohy ani tokeny sa do telefónu
// nikdy nedostanú. Logika je presunutá 1:1 z pôvodného klientského
// game.ts (12. 12. 2026); mení sa len overenie tokenu (hash v DB)
// a to, že session/archív (localStorage) ostávajú na klientovi.
// deno-lint-ignore-file no-explicit-any
import {
  supabase,
  generateGameCode,
  generateToken,
  hashToken,
  isValidGameCode,
  REACTION_EMOJIS,
  type Game,
  type GameMode,
  type GuessState,
  type Mission,
  type Player,
} from './db.ts'
import { WORD_TRAPS, ACTION_TRAPS, ACTION_TRAPS_NEW50, ACTION_TRAPS_XMAS, ACTION_TRAPS_DUO, SPECIAL_MISSIONS } from './data/missions.ts'
import {
  CHAMELEON_WORDS,
  CHAMELEON_WORD_MAP,
  CHAMELEON_CATEGORY_LABELS,
  chameleonCategoryParent,
  type ChameleonCategory,
} from './data/chameleonWords.ts'
import { TIEBREAK_QUESTIONS } from './data/tiebreakQuestions.ts'
import {
  applySymbolPreset,
  emptySymbolState,
  isSymbolPreset,
  symbolAssignments,
  symbolMatchesAssignment,
  symbolModeForRound,
  symbolSegmentIndex,
  symbolTargetAt,
  symbolTickAt,
  type SymbolPreset,
  type SymbolState,
  type SymbolTarget,
  type SymbolToggles,
  type SymbolView,
} from './symbol-logic.ts'
import { KRESLI_WORDS, kresliWordDifficulty, type KresliCategory } from './data/kresliWords.ts'
import { bleskGroupKey, bleskRoundOptions, validateBleskWord } from './blesk-validation.ts'
import {
  schodyDailyDayAcceptable,
  schodyDailyPoints,
  validateSchodyDailyPath,
  verifySchodyDailyToken,
} from './schody-daily.ts'
export { startSchodyDaily, schodyDailyHint } from './schody-daily.ts'
import {
  BINGO_PATTERN_LABELS,
  bingoLetter,
  bingoPlacePoints,
  bingoSpeedBonus,
  bingoWin,
  makeBingoCard,
  type BingoPattern,
} from './bingo-logic.ts'
export type { BingoPattern }
import {
  acceptFaraonPending,
  dealFaraonRound,
  drawFaraonTurn,
  emptyFaraonStats,
  faraonBotTurn,
  faraonNextHandSize,
  playFaraonCards,
  removeFaraonPlayer,
  FARAON_SUITS,
  type FaraonCard,
  type FaraonMove,
  type FaraonPlayerStats,
  type FaraonRoundState,
  type FaraonSuit,
} from './faraon-logic.ts'
export type { FaraonCard, FaraonSuit }
import {
  emptySaradyState,
  saradyBestPerformers,
  saradyCanGuess,
  saradyChoose,
  saradyConfirmGuess,
  saradyNextTurn,
  saradyPerformerId,
  saradyRemovePlayer,
  saradySkip,
  saradyStart,
  saradyTimeout,
  SARADY_REACTION_EMOJIS,
  type SaradyMethod,
  type SaradyState,
} from './sarady-logic.ts'
import { SARADY_CATEGORIES, saradyCategoryLabel, type SaradyCategory } from './data/saradyWords.ts'
import {
  cloveceBotChoose,
  cloveceCurrentId,
  cloveceLegalMoves,
  cloveceMove as cloveceMoveLogic,
  cloveceRemovePlayer,
  cloveceRoll as cloveceRollLogic,
  cloveceStandings,
  emptyCloveceState,
  cloveceStart,
  CLOVECE_COLORS,
  CLOVECE_COLOR_NAMES,
  CLOVECE_REACTION_EMOJIS,
  type CloveceSpeed,
  type CloveceState,
} from './clovece-logic.ts'
export type { SaradyCategory, SaradyMethod }
import { NEPREZRAD_CARDS } from './data/neprezradCards.ts'
import { KVIZ_QUESTIONS } from './data/kvizQuestions.ts'
import { KVIZ_FACT_IMAGES } from './data/kvizFactImages.ts'
import { PESNICKY, PESNICKY_CATEGORIES, type Pesnicka } from './data/pesnicky.ts'
import { OBRAZKY, type Obrazok, type ObrazokKategoria } from './data/obrazky.ts'
import {
  newMediaKey,
  obrazokFullUrl,
  obrazokGalleryUrl,
  obrazokRevealedTileCount,
  obrazokTileUrl,
  OBRAZOK_REVEAL_MS_BY_SPEED,
  OBRAZOK_TILE_COLS,
  OBRAZOK_TILE_ROWS,
  pesnickaAudioUrl,
  PESNICKA_SEGMENT_SECONDS,
} from './media-proxy.ts'
import {
  generateHadajKtoRoster,
  HADAJKTO_THEME_LABELS,
  type HadajKtoCharacter,
  type HadajKtoTheme,
} from './data/hadajKtoCharacters.ts'

export { HADAJKTO_THEME_LABELS }
export type { HadajKtoCharacter, HadajKtoTheme }

export { REACTION_EMOJIS }

// Súboj mozgov (16. 12. 2026): krčmový kvízový večer v režime kviz
// so stavom v kviz_state (príznak suboj) — logika v suboj.ts.
import { assertModeratorPin, isSubojGame } from './suboj.ts'
import { envBinding } from './env.ts'
export { pripadVerifyPin } from './pripad-pin.ts'
export { pripadListCases, pripadGetCase, pripadHint, pripadJudge, pripadExpertAction, pripadRoomInfo, pripadCreateRoom, pripadJoinRoom, pripadRoomState, pripadRoomSync, pripadLeaveRoom } from './pripad.ts'
import { isPripadRoomGame } from './pripad.ts'
export { maintenanceVerifyPin } from './maintenance-pin.ts'
export { getSiteStatus, adminGetSettings, adminSetMaintenance, adminSetGameEnabled, adminSendPush, adminListSubojDopyty, bugReportStats } from './admin.ts'
import { getSiteStatus as _getSiteStatus } from './admin.ts'
import { sendClaimPushDirect } from './claim-push.ts'
export {
  subojVerifyPin,
  subojCreateEvening,
  subojUnlock,
  subojJoinTeam,
  subojRejoinTeam,
  subojGetState,
  subojUpdateSettings,
  subojRegenerateSet,
  subojReplaceQuestion,
  subojAddVenueQuestion,
  subojOpenBreakVote,
  subojVoteBreak,
  subojCloseBreakVote,
  subojStartPractice,
  subojStartEvening,
  subojStartTimer,
  subojAnswer,
  subojReveal,
  subojNext,
  subojSkipQuestion,
  subojPauseEvening,
  subojResumeEvening,
  subojTieGuess,
  subojTieReveal,
  subojAdjustScore,
  subojRemoveTeam,
  subojRateQuestion,
  subojSubmitTeamQuestion,
  subojApproveTeamQuestion,
  subojCmaranicaStart,
  subojCmaranicaStrokes,
  subojCmaranicaBuzz,
  subojCmaranicaJudge,
  subojEndEvening,
  subojEndTv, subojSetTvDisplay, subojCancelFromTv, subojStartCountdown, subojStopCountdown,
  subojStartIntroVideo, subojStopIntroVideo,
  subojDeleteEvening, subojNewGame,
  subojLiveStatus,
  subojHighScores,
  subojArchive, subojLeague, subojSaveCustomQuestion, subojDeleteCustomQuestion,
  subojUseCustomQuestion, subojNewSeason,
  // Editor balíčkov (Windows program): prepisy pevných + vlastné balíčky.
  subojEditorPacks, subojEditorGetPack, subojEditorSaveQuestion,
  subojEditorResetQuestion, subojEditorCreatePack, subojEditorRenamePack,
  subojEditorDeletePack, subojEditorAddQuestion, subojEditorDeleteQuestion,
} from './suboj.ts'

const SUBOJ_GUARD_MSG =
  'Tento kód patrí večeru Súboj mozgov — pripojte sa cez dlaždicu „Súboj mozgov" na domovskej obrazovke.'
export type { GameMode } from './db.ts'

/** Maximálny počet hráčov v jednej hre (od 10. 12. 2026: 10, predtým 12). */
export const MAX_PLAYERS = 10

/** Intro sa prehráva pri otvorení stránky hry, nie pri štarte
 *  (Daniel 13. 12. 2026) — pri štarte sa naň nečaká. */
export const INTRO_DELAY_MS: Record<GameMode, number> = {
  classic: 0, guess: 0, chameleon: 0, kresli: 0, hadajkto: 0,
  asociacie: 0, neprezrad: 0, kviz: 0, pesnicka: 0, obrazok: 0,
}

/** Časový limit na jednu vedomostnú otázku v rozstrele (sekundy). */
export const TIEBREAK_QUIZ_SECONDS = 20

// ---------------------------------------------------------------------------
// Session a archív (localStorage)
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
  /** Body za splnenie (brožúra 14. 12. 2026 bod 4): ťažká +2, inak +1. */
  points: number
  /** Špeciálna misia špeciálneho kola (bod 8). */
  special: boolean
}

export type ClassicCategory = 'krcmove' | 'jemne' | 'odvazne' | 'rodinne'
export interface ClassicSettingsView {
  category: ClassicCategory
  noAlcohol: boolean
  /** Kedy príde ďalšie špeciálne kolo (ISO), null mimo hry. */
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
  settings: GuessSettings
  myAttemptsLeft: number
  orderNames: string[]
  eliminatedNames: string[]
  neviemUsedThisRound: boolean
  neviemFlash: boolean
  secondHintUsed: boolean
  categoryHintLabel: string | null
  questionDeadline: string | null
  lastPoints: number | null
  lastDescriberPoints: number | null
  bestGuesserName: string | null
  bestGuesserCount: number
  fewestQuestions: number | null
  fewestQuestionsName: string | null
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
  /** Kedy hra vznikla (ISO) — klient podľa nej spozná včerajšiu hru
   *  pri session bez pečiatky aktivity a sám odíde domov. */
  createdAt: string
  durationSeconds: number | null
  endsAt: string | null
  /** Hra začne až po intre (Daniel 13. 12. 2026, všetky hry):
   *  dovtedy server odmieta herné akcie a časovače stoja. */
  introUntil: string | null
  /** Pauza zapnutá hostiteľom — časomiery stoja, akcie odmieta server. */
  pause: { byName: string; at: string } | null
  serverNow: string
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
  guessSettings: GuessSettings | null
  /** Pohľad na režim Chameleón — null mimo chameleónovej hry. */
  chameleon: ChameleonView | null
  /** Pohľad na režim Čmáranica — null mimo kresliacej hry / bez migrácie 0013. */
  kresli: KresliView | null
  /** Pohľad na režim Hádaj kto — null mimo duelu / bez migrácie 0014. */
  hadajkto: HadajKtoView | null
  /** Pohľad na režim Asociácie — null mimo hry / bez migrácie 0015. */
  asociacie: AsociacieView | null
  /** Pohľad na režim Neprezraď! — null mimo hry / bez migrácie 0015. */
  neprezrad: NeprezradView | null
  /** Pohľad na režim Krčmový kvíz — null mimo hry / bez migrácie 0015. */
  kviz: KvizView | null
  /** Pohľad na režim Hádaj pesničku — null mimo hry / bez migrácie 0021. */
  pesnicka: PesnickaView | null
  /** Pohľad na režim Čo je to? — null mimo hry / bez migrácie 0025. */
  obrazok: ObrazokView | null
  /** Hra beží, ale počet hráčov klesol pod minimum režimu — hra je
   *  pozastavená a čaká na návrat hráča (13. 12. 2026). null = hrá sa. */
  waitingForPlayers: { needed: number; current: number; min: number } | null
  /** Nastavenia klasiky (brožúra 14. 12. 2026); null mimo klasiky. */
  classic: ClassicSettingsView | null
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
  correctVotes?: Record<string, number>
  clueSeconds?: number
  voteSeconds?: number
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
  /** Zmrazené časovače pri pozastavení pod minimom (13. 12. 2026). */
  pausedRemainingMs?: number | null
  pickPausedRemainingMs?: number | null
  /** Rozhodujúce kolo pri remíze na cieli (F9 C) — kreslia/hádajú len remizujúci. */
  decisive: boolean
  tiedIds: string[]
  gallery: KresliGalleryEntry[]
  /** Štatistiky finále (F6). */
  fastest: { playerId: string; seconds: number; word: string } | null
  drawerWins: Record<string, number>
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
  /** Živé ťahy bežiaceho kola (záloha bez broadcastu, Cloudflare
   *  presun 29. 12. 2026): kresliaci ich nahráva akciou
   *  saveKresliLiveStrokes a view ich hádačom posiela pri pollingu.
   *  Na Supabase transporte sa nenahrávajú (ťahy idú broadcastom),
   *  takže pole ostáva prázdne. Platí len pre roundSeq, ktorý
   *  nesie — staršie kolo sa do view nikdy nedostane. */
  liveStrokes?: {
    roundSeq: number
    strokes: KresliStroke[]
    updatedAt: string
    /** Poradie zápisov v kole — delta protokol (30. 12. 2026). */
    seq?: number
    /** Mení sa pri vymazaní/resetovaní plátna; delta z inej epochy
     *  sa nesmie pripojiť na starú kresbu. */
    epoch?: number
  } | null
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
  /** Id kresliaceho — klient podľa neho overuje `from` v broadcast
   *  ťahoch Čmáranice (kanál nie je autentifikovaný). Id hráčov
   *  vidia všetci v hre, nie je to tajný údaj. */
  drawerId: string | null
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
  /** Živé ťahy bežiaceho kola zo servera (len fáza drawing a len
   *  keď ich kresliaci nahral — Cloudflare záloha bez broadcastu). */
  liveStrokes: KresliStroke[] | null
  /** Verzia liveStrokes (updatedAt snapshotu) — klient podľa nej
   *  zahodí starší snapshot z pomalšieho pollingu, aby kresba
   *  neskákala dozadu. */
  liveStrokesUpdatedAt: string | null
  liveStrokesSeq: number | null
  liveStrokesEpoch: number | null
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
// Tri nové hry (11. 12. 2026): 💭 Asociácie, 🤐 Neprezraď!, 🧠 Krčmový kvíz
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
  /** 12. hra Kto z nás? (13. 12. 2026) — beží v asociacie_state. */
  kto?: KtoState | null
  /** Horúci symbol (18. 12. 2026) — nahradil Na jednej vlne. */
  symbol?: SymbolState | null
  /** 13. hra Bleskové slová (18. 12. 2026, dávka 5) — beží v asociacie_state,
   *  dlaždica zablokovaná ako Už čoskoro, kým Daniel neschváli. */
  blesk?: BleskState | null
  /** Bingo (22. 12. 2026, brožúra brozura-bingo) — beží v asociacie_state,
   *  dlaždica zablokovaná ako Už čoskoro, kým Daniel neschváli otvorenie. */
  bingo?: BingoState | null
  /** Faraón (25. 12. 2026, brožúra brozura-faraon) — kartová hra
   *  v asociacie_state, dlaždica zablokovaná ako Už čoskoro. */
  faraon?: FaraonState | null
  /** Šarády (31. 12. 2026, brožúra 38/38) — beží v asociacie_state,
   *  dlaždica zablokovaná ako Už čoskoro, kým Daniel neotvorí. */
  sarady?: SaradyState | null
  /** Človeče nehnevaj sa (31. 12. 2026, brožúra 35/35) — v asociacie_state. */
  clovece?: CloveceState | null
  /** Pauza celej hry (31. 12. 2026) — žije v asociacie_state pre
   *  všetky režimy (klasika tam má nastavenia, ostatné ho nepoužívajú). */
  pause?: PauseState | null
  /** Zmrazený časovač písania pri pozastavení pod minimom. */
  pausedRemainingMs?: number | null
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

export interface CloveceView {
  phase: CloveceState['phase']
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
  lastMove: (CloveceState['lastMove'] & { playerName: string; capturedName: string | null }) | null
  lastRoll: (CloveceState['lastRoll'] & { playerName: string }) | null
  reactions: { name: string; emoji: string; at: number }[]
  winnerNames: string[]
}

export interface SaradyView {
  phase: SaradyState['phase']
  playMode: SaradyState['playMode']
  lengthMode: SaradyState['lengthMode']
  targetScore: number
  totalRounds: number
  categories: SaradyCategory[]
  familyMode: boolean
  performerId: string | null
  performerName: string | null
  /** Poradie predvádzania (mená) a tímy hráčov. */
  order: { id: string; name: string; team: 0 | 1 | null }[]
  teamScores: [number, number]
  teamMembers: [string[], string[]]
  myTeam: 0 | 1 | null
  canGuess: boolean
  turnSeq: number
  /** Tri karty na výber — len predvádzajúci vo fáze picking. */
  choices: { method: SaradyMethod; category: SaradyCategory; categoryLabel: string; word: string; points: number }[] | null
  /** Spôsob/kategória/body aktuálneho ťahu — vidia všetci. */
  method: SaradyMethod | null
  category: SaradyCategory | null
  categoryLabel: string | null
  points: number | null
  /** Tajné slovo — len predvádzajúci, v reveal/finished všetci. */
  word: string | null
  endsAt: string | null
  strokes: { c: string; w: number; p: number[] }[]
  strokesSeq: number
  reactions: { name: string; emoji: string; at: number }[]
  /** Hráči, ktorých predvádzajúci môže potvrdiť (hádači ťahu). */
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
export interface BleskState {
  phase: 'lobby' | 'writing' | 'reveal' | 'finished'
  round: number
  totalRounds: number
  category: string
  letter: string
  used: string[]
  answers: Record<string, { text: string; canonical?: string; corrected?: boolean; at: string }>
  endsAt: string | null
  lastPoints: Record<string, number>
  uniqueCounts: Record<string, number>
  winnerIds: string[]
}
export interface BleskView {
  phase: BleskState['phase']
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
export interface BingoState {
  phase: 'lobby' | 'ready' | 'drawing' | 'roundEnd' | 'finished'
  round: number
  totalRounds: number
  lengthMode: 'rounds' | 'target'
  targetScore: number
  cardsPerPlayer: 1 | 2
  tempoSeconds: number
  pattern: BingoPattern
  /** Karty hráčov: playerId -> karty (každá 25 čísel, stred 0). */
  cards: Record<string, number[][]>
  /** Označené čísla hráčov (ručne ťuknutím, len vylosované). */
  marked: Record<string, number[]>
  drawn: number[]
  golden: number[]
  paused: boolean
  nextDrawAt: string | null
  claims: BingoClaim[]
  /** Trest za falošné BINGO: hráč nesmie označovať do tohto počtu losovaní. */
  penaltyUntil: Record<string, number>
  falseClaims: Record<string, number>
  /** Sólo proti appke: karta appky, označuje sa sama. */
  solo: boolean
  appCard: number[] | null
  appScore: number
  winnerIds: string[]
  lastPoints: Record<string, number>
}
export interface BingoView {
  phase: BingoState['phase']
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
export interface FaraonState {
  phase: 'lobby' | 'playing' | 'roundEnd' | 'finished'
  round: number
  /** Počet kôl z lobby: 1/3/5 (predvolene 3). */
  totalRounds: number
  /** Rozhodujúce kolo po remíze na víťazstvá kôl. */
  decisive: boolean
  /** Sólo: 1 človek proti 3 botom appky (boti žijú len v tomto stave). */
  solo: boolean
  bots: { id: string; name: string }[]
  dealerId: string | null
  /** Rozbehnuté kolo (ruky, balíček, kôpka) — len na serveri. */
  table: FaraonRoundState | null
  /** Víťazstvá kôl podľa hráča (žiadne body). */
  roundWins: Record<string, number>
  /** Prehry kôl (posledný s kartami) podľa hráča. */
  roundLosses: Record<string, number>
  /** Koľko kariet dostane hráč v ďalšom kole (porazený o jednu menej). */
  nextHandSizes: Record<string, number>
  roundWinnerId: string | null
  roundLoserId: string | null
  winnerIds: string[]
  /** Štatistiky večera (sedmy, najväčší trest, horníci). */
  stats: Record<string, FaraonPlayerStats>
  fastestRound: { playerId: string; seconds: number } | null
}
export interface FaraonSeatView {
  id: string
  name: string
  isBot: boolean
  cardCount: number
  isTurn: boolean
  isDealer: boolean
  roundWins: number
  /** Už dohral (bez kariet), červená sedma ho ešte môže vrátiť. */
  isFinished: boolean
  /** Poradie dohrania v kole (1 = prvý), null kým hrá. */
  finishPlace: number | null
  /** Koľko kariet dostane v ďalšom kole (porazený o jednu menej). */
  nextHandSize: number
}
export interface FaraonMoveView extends Omit<FaraonMove, 'playerId' | 'returnedId' | 'skippedIds'> {
  skippedNames?: string[]
  name: string
  isBot: boolean
  mine: boolean
  /** Meno hráča vráteného červenou sedmou (kind 'return'). */
  returnedName: string | null
}
export interface FaraonView {
  phase: FaraonState['phase']
  round: number
  totalRounds: number
  decisive: boolean
  solo: boolean
  /** Len vlastná ruka — cudzie ruky sa telefónom neposielajú. */
  myHand: FaraonCard[]
  seats: FaraonSeatView[]
  topCard: FaraonCard | null
  activeSuit: FaraonSuit | null
  deckCount: number
  pileCount: number
  myTurn: boolean
  /** Som v rozbehnutom kole (nie len čakám na ďalšie). */
  inRound: boolean
  pending: { kind: 'seven' | 'eso'; count: number } | null
  pendingForMe: boolean
  /** Dohraní hráči, ktorých červená sedma ešte môže vrátiť (+3 karty). */
  finishedNames: string[]
  /** Porazený kola — posledný s kartami. */
  roundLoserName: string | null
  /** Koľko kariet dostane porazený v ďalšom kole. */
  roundLoserNextHandSize: number | null
  lastMoves: FaraonMoveView[]
  roundWinnerName: string | null
  winnerNames: string[]
  /** Štatistiky večera pre finále. */
  eveningStats: {
    name: string
    isBot: boolean
    roundWins: number
    roundLosses: number
    nextHandSize: number
    sevens: number
    biggestPenalty: number
    horniks: number
  }[]
  fastestRound: { name: string; seconds: number } | null
}
export interface KtoState {
  phase: 'lobby' | 'voting' | 'reveal' | 'finished'
  round: number
  totalRounds: number
  question: string
  used: string[]
  votes: Record<string, string>
  counts: Record<string, number>
  lastPoints: Record<string, number>
  topIds: string[]
  winnerIds: string[]
  titles: Record<string, number>
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}
export interface KtoView {
  phase: KtoState['phase']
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
  /** Zmrazený časovač ťahu pri pozastavení pod minimom tímu. */
  pausedRemainingMs?: number | null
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
/** Obtiažnosť kvízu — 'stupajuca' (Daniel 14. 12. 2026, predvolená v lobby):
 *  otázky idú od najľahších po najťažšie. */
export type KvizDifficulty = ChameleonDifficulty | 'stupajuca'

export interface KvizState {
  version: number
  phase: KvizPhase
  lengthMode: 'questions' | 'target'
  totalQuestions: number
  targetScore: number
  questionSeconds: number
  difficulty: KvizDifficulty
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
  pausedRemainingMs?: number | null
  /** Denná výzva zapnutá v lobby (platí len sólo, 13. 12. 2026):
   *  rovnakých 15 otázok pre všetkých v daný deň. */
  daily?: boolean
  dailyActive?: boolean
  dailyDay?: string | null
  /** Súčet časov odpovedí hráča (ms) — rozhoduje pri rovnosti bodov
   *  v rebríčku dennej výzvy. */
  answerMs?: Record<string, number>
  /** Rodinný režim (dávka 3): bez alkoholu a nevhodného obsahu. */
  familyMode?: boolean
}

export interface KvizView {
  phase: KvizPhase
  lengthMode: 'questions' | 'target'
  totalQuestions: number
  targetScore: number
  questionSeconds: number
  difficulty: KvizDifficulty
  /** Obtiažnosť aktuálnej otázky 1–3 (pri stúpajúcej vidno rast). */
  questionDifficulty: number | null
  /** Krátka zaujímavosť — len po odhalení odpovede. */
  fact: string | null
  /** Obrázok k zaujímavosti na celú obrazovku — len po odhalení. */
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

export type PesnickaPhase = 'lobby' | 'round' | 'reveal' | 'finished'

/** Tajná pesnička kola — žije len v serverovom stave vrátane Apple
 *  previewUrl; klientovi ide len proxy URL s kľúčom kola a server
 *  vydá ukážku orezanú na povolený úsek (pozri pesnickaView). */
export interface PesnickaSongState {
  id: number
  title: string
  artist: string
  category: string
  difficulty: number
  previewUrl: string
  artworkUrl: string | null
  trackViewUrl: string | null
}

export interface PesnickaGuess {
  playerId: string
  title: string
  artist: string
  correct: boolean
  at: string
}

export interface PesnickaState {
  version: number
  phase: PesnickaPhase
  /** Kategória z lobby: 'mix' alebo kategória z banky pesničiek.
   *  Starý formát — nový výber žánrov je v categories. */
  category: string
  /** Zapnuté žánre z lobby (Daniel 13. 12. 2026: viac možností,
   *  nie len jeden). Všetky zapnuté = mix. */
  categories?: string[]
  /** Aktuálna obtiažnosť kola 1 (Ľahké) až 5 (Nemožné, max úsek 5 s) —
   *  rastie sama počas hry, v lobby sa nevyberá. */
  difficulty: number
  lengthMode: 'rounds' | 'target'
  totalRounds: number
  targetScore: number
  /** Denná výzva zapnutá v lobby (platí len sólo). */
  daily: boolean
  dailyActive: boolean
  dailyDay: string | null
  round: number
  usedIds: number[]
  song: PesnickaSongState | null
  /** Neuhádnuteľný kľúč kola pre media proxy (rotuje každé kolo);
   *  v starších stavoch pred 26. 12. 2026 chýba. */
  mediaKey?: string | null
  /** Index aktuálneho úseku ukážky (0 = 0,5 s … 5 = 15 s). */
  segmentIdx: number
  /** Kto ťukol „Viem!" a tipuje. */
  buzzedBy: string | null
  /** Koniec 30 s na tip po ťuknutí „Viem!" (ISO, serverový čas). */
  buzzEndsAt: string | null
  /** Hráči, ktorým v tomto kole vypršal čas na tip — znova tipovať
   *  v tomto kole nemôžu, kolo pokračuje pre ostatných. */
  buzzTimedOutIds: string[]
  guesses: PesnickaGuess[]
  streaks: Record<string, number>
  correctCounts: Record<string, number>
  lastPoints: Record<string, number>
  revealedBy: string | null
  best: { playerId: string; points: number; segmentSeconds: number; title: string } | null
  winnerIds: string[]
}

export interface PesnickaView {
  phase: PesnickaPhase
  category: string
  /** Zapnuté žánre z lobby. */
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
  /** Proxy URL ukážky s kľúčom kola — server vydá len povolený
   *  úsek (po odhalení celých 30 s), Apple previewUrl nikdy. */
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
  /** Odhalená pesnička — len v reveal/finished. */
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

export type ObrazokPhase = 'lobby' | 'round' | 'last' | 'reveal' | 'finished'

/** Rýchlosť odkrývania dlaždíc z lobby (O2 C). */
export type ObrazokSpeed = 'pomala' | 'stredna' | 'rychla'

/** Profil obtiažnosti z lobby (K8) — obtiažnosť počas hry rastie. */
export type ObrazokDifficultyMode = 'lahke' | 'stredne' | 'tazke' | 'miesane'

/** Tajný obrázok kola — žije len v serverovom stave, klientovi sa
 *  pred odhalením posielajú len URL odkrytých dlaždíc + kategória
 *  (pozri obrazokView). Názov, aliasy ani img URL nikdy. */
export interface ObrazokPictureState {
  id: string
  name: string
  aliases: string[]
  category: ObrazokKategoria
  difficulty: number
  img: string
}

export interface ObrazokGuess {
  playerId: string
  text: string
  correct: boolean
  at: string
  /** Tip v poslednej šanci (5 s po úplnom odkrytí, B5). */
  lastChance: boolean
  /** Čas na tip vypršal (B4) — text je vtedy prázdny. */
  timedOut?: boolean
}

/** Čakajúce potvrdenie preklepu (Daniel 31. 12. 2026): tip bol
 *  tesne vedľa správneho názvu (Hlobus → Glóbus), appka sa hráča
 *  opýta „Mali ste na mysli: …?" a tip platí až po jeho Áno.
 *  Návrh vidí len ten hráč (obrazokView.typoConfirmMe). Bez
 *  potvrdenia do confirmEndsAt sa tip počíta ako nesprávny. */
export interface ObrazokTypoConfirm {
  playerId: string
  guessText: string
  suggestion: string
  lastChance: boolean
  confirmEndsAt: string
}

export interface ObrazokGalleryItem {
  round: number
  img: string
  name: string
  category: ObrazokKategoria
  byId: string | null
  points: number
  /** Koľko % obrázka bolo odkrytých pri uhádnutí (100 = nikto). */
  revealedPct: number
}

export interface ObrazokState {
  version: number
  phase: ObrazokPhase
  speed: ObrazokSpeed
  difficultyMode: ObrazokDifficultyMode
  /** Zapnuté kategórie z lobby (K8) — aspoň jedna. */
  categories: ObrazokKategoria[]
  lengthMode: 'rounds' | 'target'
  totalRounds: number
  targetScore: number
  /** Denná výzva zapnutá v lobby (platí len sólo, R3). */
  daily: boolean
  dailyActive: boolean
  dailyDay: string | null
  round: number
  usedIds: string[]
  picture: ObrazokPictureState | null
  /** Neuhádnuteľný kľúč kola pre dlaždice/celý obrázok (rotuje
   *  každé kolo); v starších stavoch pred 26. 12. 2026 chýba. */
  mediaKey?: string | null
  /** Kľúč galérie pre už odhalené obrázky (rotuje pri štarte hry). */
  galleryKey?: string | null
  /** Obtiažnosť aktuálneho kola 1–3 (rastie počas hry, K8). */
  difficulty: number
  /** Náhodné poradie odkrývania dlaždíc (permutácia 0..29, O5 A). */
  tileOrder: number[]
  /** Štart odkrývania kola (ISO, serverový čas). */
  startedAt: string | null
  /** Súčet pauz odkrývania (buzz fronta, O3) v ms. */
  pausedMs: number
  /** Začiatok bežiacej pauzy (ISO) — null, keď sa odkrýva. */
  pauseStartedAt: string | null
  /** Fronta prihlásených „Viem!" (B6): prvý tipuje, ďalší čakajú.
   *  revealedCount = odkryté dlaždice v momente buzzu (body 5→1). */
  buzzQueue: { playerId: string; at: string; revealedCount: number }[]
  /** Koniec 10 s na tip aktívneho hráča (ISO, serverový čas, B4). */
  buzzEndsAt: string | null
  /** Hráči, čo v kole tipovali zle / vypršal im čas — v kole už
   *  nehádajú (B3), v poslednej šanci áno (B5). */
  eliminatedIds: string[]
  /** Koniec 5 s poslednej šance po úplnom odkrytí (ISO, O4+B5). */
  lastChanceEndsAt: string | null
  /** Kto už v poslednej šanci tipoval (jeden pokus). */
  lastChanceGuessedIds: string[]
  guesses: ObrazokGuess[]
  /** Nepotvrdené preklepy čakajúce na Áno/Nie hráča. */
  typoConfirms?: ObrazokTypoConfirm[]
  streaks: Record<string, number>
  correctCounts: Record<string, number>
  lastPoints: Record<string, number>
  revealedBy: string | null
  revealedPct: number | null
  best: { playerId: string; points: number; revealedPct: number; name: string } | null
  gallery: ObrazokGalleryItem[]
  winnerIds: string[]
  /** Súčet časov kôl dennej výzvy (ms) — tiebreak umiestnenia. */
  dailyMs: number
}

export interface ObrazokView {
  phase: ObrazokPhase
  speed: ObrazokSpeed
  difficultyMode: ObrazokDifficultyMode
  categories: ObrazokKategoria[]
  /** Kategória aktuálneho obrázka — viditeľná od začiatku (O6). */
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
  /** URL odkrytých dlaždíc podľa indexu 0..29 (null = ešte
   *  zakrytá). Celý obrázok pred odhalením klient nedostane. */
  tiles: (string | null)[]
  cols: number
  rows: number
  totalTiles: number
  tileOrder: number[]
  /** Časy odkrývania (server): klient z nich počíta odkryté dlaždice
   *  synchronizovane; serverNow slúži na korekciu hodín telefónu. */
  startedAt: string | null
  pausedMs: number
  pauseStartedAt: string | null
  revealTotalMs: number
  serverNow: string
  revealedCount: number
  revealedPct: number
  /** Body za správny tip pri buzznutí práve teraz (5→1, B2). */
  pointsNow: number
  buzzQueueNames: string[]
  buzzedByName: string | null
  buzzedByMe: boolean
  /** Moja pozícia vo fronte: 0 = tipujem, >0 = čakám, null = nie som. */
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
  /** Odhalený obrázok — len v reveal/finished. */
  revealed: {
    name: string
    category: ObrazokKategoria
    categoryLabel: string
    /** Proxy URL celého obrázka (kľúč kola), null v starom stave. */
    img: string | null
    byName: string | null
    points: number
    revealedPct: number
  } | null
  gallery: {
    round: number
    /** Proxy URL s kľúčom galérie, nikdy priama Wikimedia URL. */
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
  if (!isValidGameCode(code)) throw new Error('Hra s týmto kódom neexistuje.')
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
    .eq('token_hash', await hashToken(token))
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

// ---------------------------------------------------------------------------
// Heartbeat, minimum hráčov a hostiteľ (opravy 13. 12. 2026)
// ---------------------------------------------------------------------------

/** Ako dlho po poslednej aktivite telefónu sa hráč berie ako aktívne
 *  pripojený. Polling beží každé 2 s, takže 30 s pokryje aj krátky
 *  výpadok siete; návrat kódom+menom po dlhšej nečinnosti prejde. */
const ACTIVE_WINDOW_MS = 30_000

/** Heartbeat hráča (migrácia 0022). Bez stĺpca ticho zlyhá — ochrana
 *  proti duplicitnému menu sa zapne až po migrácii. */
async function touchLastSeen(playerId: string): Promise<void> {
  try {
    await supabase
      .from('players')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', playerId)
  } catch {
    /* bez migrácie 0022 heartbeat neexistuje */
  }
}

/** Minimum aktívnych hráčov (vrátane bota) na hranie režimu.
 *  Kvíz, pesnička a Čo je to? sa hrajú aj sólo, Hádaj kto je duel dvoch. */
function minPlayersFor(mode: GameMode, subMin: number | null = null): number {
  // Kto z nás? a Bleskové slová bežia v režime asociacie od 2 hráčov,
  // Bingo aj sólo proti appke (1); Horúci symbol ostáva 3–10.
  if (subMin != null) return subMin
  switch (mode) {
    case 'chameleon':
    case 'asociacie':
      return 3
    case 'neprezrad':
      return 4
    case 'kviz':
    case 'pesnicka':
    case 'obrazok':
      return 1
    default:
      return 2
  }
}

/** Je hra pod minimom? Neprezraď! navyše potrebuje aspoň 2 v každom tíme. */
function belowMinimum(
  mode: GameMode,
  players: Player[],
  teamOf?: Record<string, number> | null,
  subMin: number | null = null,
): boolean {
  if (players.length < minPlayersFor(mode, subMin)) return true
  if (mode === 'neprezrad' && teamOf) {
    const sizes = [0, 1].map((t) => players.filter((p) => (teamOf[p.id] ?? 0) === t).length)
    if (sizes[0] < 2 || sizes[1] < 2) return true
  }
  return false
}

function isKtoGame(game: Game): boolean {
  const st = parseModeState<AsociacieState>(game.asociacie_state)
  return game.mode === 'asociacie' && !!(st?.kto || st?.blesk || st?.bingo || st?.faraon || st?.sarady || st?.clovece)
}
/** Minimum hráčov podhry v asociacie_state: Bingo 1 (sólo), Faraón
 *  sólo 1 / partia 2, inak 2. Po konci kola Faraóna stačí 1 (hostiteľ
 *  posunie ďalšie kolo, prípadne sólo proti botom). */
function subGameMin(game: Game): number | null {
  if (game.mode !== 'asociacie') return null
  const st = parseModeState<AsociacieState>(game.asociacie_state)
  if (st?.bingo) return 1
  if (st?.faraon) {
    if (st.faraon.solo || st.faraon.phase !== 'playing') return 1
    return 2
  }
  if (st?.sarady) return 3
  if (st?.clovece) return 1
  if (st?.kto || st?.blesk) return 2
  if (isPripadRoomGame(game)) return 1
  return null
}
function isBingoGame(game: Game): boolean {
  if (game.mode !== 'asociacie') return false
  const st = parseModeState<AsociacieState>(game.asociacie_state)
  return !!st?.bingo
}
function isFaraonGame(game: Game): boolean {
  if (game.mode !== 'asociacie') return false
  const st = parseModeState<AsociacieState>(game.asociacie_state)
  return !!st?.faraon
}
function isSaradyGame(game: Game): boolean {
  if (game.mode !== 'asociacie') return false
  const st = parseModeState<AsociacieState>(game.asociacie_state)
  return !!st?.sarady
}
function isCloveceGame(game: Game): boolean {
  if (game.mode !== 'asociacie') return false
  const st = parseModeState<AsociacieState>(game.asociacie_state)
  return !!st?.clovece
}
const PRIPAD_ROOM_GUARD_MSG =
  'Toto je miestnosť Prípadu večera — pripoj sa cez dlaždicu Prípad večera kódom od hostiteľa.'

const WAITING_MSG =
  'Hra je pozastavená — čaká sa na návrat hráča (kódom a rovnakým menom). Hostiteľ ju môže medzitým ukončiť.'

/** Akcia, ktorá posúva hru, sa pod minimom hráčov nevykoná. */
async function assertEnoughPlayers(game: Game): Promise<Player[]> {
  const players = await fetchPlayers(game.id)
  if (belowMinimum(game.mode, players, null, subGameMin(game))) throw new Error(WAITING_MSG)
  return players
}

/** Bot nikdy nie je hostiteľ: ak žiadny aktívny človek hostiteľom nie
 *  je (napr. stará zaseknutá hra s botom-hostiteľom), hostiteľom sa
 *  stane najskôr pripojený človek. Vráti id hostiteľa alebo null. */
async function ensureHumanHost(gameId: string, players: Player[]): Promise<string | null> {
  const humans = players.filter((p) => !p.is_bot)
  if (humans.length === 0) return null
  const host = humans.find((p) => p.is_host)
  if (host) return host.id
  const next = humans[0]
  await supabase.from('players').update({ is_host: false }).eq('game_id', gameId).eq('is_bot', true)
  await supabase.from('players').update({ is_host: true }).eq('id', next.id)
  await supabase.from('games').update({ host_player_id: next.id }).eq('id', gameId)
  return next.id
}

/** Po odchode hráča: ak nezostal žiadny človek, hra sa celá vymaže
 *  (aj keď v nej ostal bot — bot sám hru nedrží). Inak hostiteľstvo
 *  prejde na najskôr pripojeného človeka, nikdy na bota.
 *  Vráti true, keď sa hra vymazala. */
async function transferHostAfterLeave(
  game: Game,
  remaining: Player[],
  leavingWasHost: boolean,
): Promise<boolean> {
  const humans = remaining.filter((p) => !p.is_bot)
  if (humans.length === 0) {
    await supabase.from('games').delete().eq('id', game.id)
    return true
  }
  if (leavingWasHost || !humans.some((p) => p.is_host)) {
    await ensureHumanHost(game.id, remaining.map((p) => ({ ...p, is_host: false })))
  }
  return false
}

/** Zmrazenie hernej časomiery pri pozastavení pod minimom (migrácia
 *  0022). Bez stĺpca update zlyhá a časomiera beží ako doteraz. */
async function freezeGameTimer(game: Game): Promise<void> {
  if (game.status !== 'playing' || !game.ends_at) return
  const remaining = Math.max(0, Date.parse(game.ends_at) - Date.now())
  await supabase
    .from('games')
    .update({ ends_at: null, paused_remaining_ms: remaining })
    .eq('id', game.id)
}

/** Obnovenie zmrazenej časomiery po návrate hráča nad minimum. */
async function resumeGameTimer(game: Game): Promise<void> {
  if (game.status !== 'playing' || game.ends_at) return
  const remaining = game.paused_remaining_ms
  if (remaining == null) return
  await supabase
    .from('games')
    .update({
      ends_at: new Date(Date.now() + remaining).toISOString(),
      paused_remaining_ms: null,
    })
    .eq('id', game.id)
}

interface PausableTimer {
  endsAt: string | null
  pausedRemainingMs?: number | null
}

function freezeModeTimer(s: PausableTimer): void {
  if (!s.endsAt) return
  s.pausedRemainingMs = Math.max(0, Date.parse(s.endsAt) - Date.now())
  s.endsAt = null
}

function resumeModeTimer(s: PausableTimer): boolean {
  if (s.endsAt || s.pausedRemainingMs == null) return false
  s.endsAt = new Date(Date.now() + s.pausedRemainingMs).toISOString()
  s.pausedRemainingMs = null
  return true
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
  if (pauseOf(g)) return g
  if (g.status === 'playing' && g.ends_at && Date.now() >= Date.parse(g.ends_at)) {
    // Pozastavená hra pod minimom hráčov časomierou neskončí.
    const activeNow = await fetchPlayers(g.id).catch(() => [] as Player[])
    if (activeNow.length > 0 && belowMinimum(g.mode, activeNow, null, subGameMin(g))) {
      await freezeGameTimer(g)
      return { ...g, ends_at: null }
    }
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

// --- ⏸️ Pauza do každej hry (31. 12. 2026, Daniel) -----------------------
// Hostiteľ zapne/vypne pauzu, všetkým sa ukáže obrazovka Pauza.
// Časomiery stoja: pri pokračovaní sa všetky deadline v stave hry
// posunú o dĺžku pauzy, takže hra beží presne tam, kde stála.
// Server počas pauzy odmieta herné akcie (loadGame), okrem
// pokračovania, odchodu, ukončenia hostiteľom a čítania stavu.
// Súboj mozgov má vlastnú pauzu večera (suboj.ts), Prípad večera
// pauzu v snapshote miestnosti (pripad.ts) — obe rovnaké správanie.
export interface PauseState {
  byId: string
  byName: string
  at: string
}
const PAUSE_MSG = 'Hra je pozastavená — hostiteľ ju musí najprv pokračovať.'

function pauseOf(game: Game): PauseState | null {
  const raw = (game.asociacie_state as { pause?: unknown } | null)?.pause
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Partial<PauseState>
  if (typeof p.at !== 'string' || typeof p.byName !== 'string') return null
  return { byId: typeof p.byId === 'string' ? p.byId : '', byName: p.byName, at: p.at }
}

const PAUSE_SHIFT_KEYS = new Set([
  'endsAt', 'pickEndsAt', 'nextDrawAt', 'buzzEndsAt', 'lastChanceEndsAt',
  'confirmEndsAt', 'deadline', 'nextSpecialAt', 'startedAt',
  'questionStartedAt', 'cardStartedAt', 'introUntil', 'ends_at',
  'intro_until', 'breakEndsAt', 'countdownEndsAt',
])

/** Posunie všetky deadline/štarty v JSON stave o dĺžku pauzy.
 *  Časy odpovedí (at) sa neposúvajú — elapsed pred pauzou ostáva
 *  správny a po pauze sa počíta od posunutého štartu. */
function shiftDeadlines(node: unknown, shiftMs: number): void {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const item of node) shiftDeadlines(item, shiftMs)
    return
  }
  const obj = node as Record<string, unknown>
  for (const [key, value] of Object.entries(obj)) {
    if (PAUSE_SHIFT_KEYS.has(key)) {
      if (typeof value === 'string' && value) {
        const t = Date.parse(value)
        if (!Number.isNaN(t)) obj[key] = new Date(t + shiftMs).toISOString()
        continue
      }
      if (typeof value === 'number' && value > 1e11) {
        obj[key] = value + shiftMs
        continue
      }
    }
    shiftDeadlines(value, shiftMs)
  }
}

const PAUSE_STATE_COLUMNS = [
  'chameleon_state', 'kresli_state', 'hadajkto_state', 'asociacie_state',
  'neprezrad_state', 'kviz_state', 'pesnicka_state', 'obrazok_state',
  'tiebreak_state',
] as const

/** Zapíše/vymaže pauzu. V asociacie režime cez CAS updateModeState,
 *  inak zlúčením do asociacie_state (klasika tam má nastavenia). */
async function writePause(game: Game, pause: PauseState | null, shiftMs = 0): Promise<void> {
  if (game.mode === 'asociacie') {
    await updateModeState<AsociacieState>(game.id, 'asociacie_state', (st) => {
      if (shiftMs > 0) shiftDeadlines(st, shiftMs)
      st.pause = pause
      return st
    })
  } else {
    const { data } = await supabase
      .from('games').select('asociacie_state').eq('id', game.id).maybeSingle()
    const current = ((data as { asociacie_state?: unknown } | null)?.asociacie_state ?? {}) as Record<string, unknown>
    const next = { ...current }
    if (shiftMs > 0) shiftDeadlines(next, shiftMs)
    if (pause) next.pause = pause
    else delete next.pause
    await supabase.from('games').update({ asociacie_state: next }).eq('id', game.id)
  }
  if (shiftMs > 0) {
    // Deadline v ostatných stavoch režimov + hlavná časomiera hry.
    for (const column of PAUSE_STATE_COLUMNS) {
      if (column === 'asociacie_state') continue
      const raw = (game as unknown as Record<string, unknown>)[column]
      if (!raw || typeof raw !== 'object') continue
      const next = cloneModeState(raw) as Record<string, unknown>
      shiftDeadlines(next, shiftMs)
      if (typeof next.version === 'number') next.version = (next.version as number) + 1
      await supabase.from('games').update({ [column]: next }).eq('id', game.id)
    }
    const patch: Record<string, unknown> = {}
    if (game.ends_at) patch.ends_at = new Date(Date.parse(game.ends_at) + shiftMs).toISOString()
    if (game.intro_until) patch.intro_until = new Date(Date.parse(game.intro_until) + shiftMs).toISOString()
    if (Object.keys(patch).length) {
      await supabase.from('games').update(patch).eq('id', game.id)
    }
  }
}

/** Hostiteľ zapne pauzu (len počas hry). */
export async function pauseGame(code: string, token: string): Promise<void> {
  const game = await fetchGame(code)
  if (isSubojGame(game)) throw new Error(SUBOJ_GUARD_MSG)
  if (isPripadRoomGame(game)) throw new Error(PRIPAD_ROOM_GUARD_MSG)
  const me = await fetchMe(game.id, token)
  if (!me.is_host) throw new Error('Pauzu zapína len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Pauza sa dá zapnúť len počas hry.')
  if (pauseOf(game)) return
  await writePause(game, { byId: me.id, byName: me.name, at: new Date().toISOString() })
}

/** Hostiteľ pokračuje: deadline sa posunú o dĺžku pauzy. */
export async function resumeGame(code: string, token: string): Promise<void> {
  const game = await fetchGame(code)
  if (isSubojGame(game)) throw new Error(SUBOJ_GUARD_MSG)
  if (isPripadRoomGame(game)) throw new Error(PRIPAD_ROOM_GUARD_MSG)
  const me = await fetchMe(game.id, token)
  if (!me.is_host) throw new Error('Pokračovať môže len hostiteľ.')
  const pause = pauseOf(game)
  if (!pause) return
  const shiftMs = Math.max(0, Date.now() - Date.parse(pause.at))
  await writePause(game, null, shiftMs)
}

interface LoadedGame {
  game: Game
  me: Player
}

async function loadGame(
  code: string,
  token: string,
  expire = true,
  allowPaused = false,
): Promise<LoadedGame> {
  let game = await fetchGame(code)
  if (isSubojGame(game)) throw new Error(SUBOJ_GUARD_MSG)
  if (isPripadRoomGame(game)) throw new Error(PRIPAD_ROOM_GUARD_MSG)
  // Pauza: herné akcie server odmieta, časomiery stoja (žiadna
  // exspirácia počas pauzy). Pokračovanie/odchod/ukončenie idú mimo.
  if (!allowPaused && game.status === 'playing' && pauseOf(game)) {
    throw new Error(PAUSE_MSG)
  }
  if (expire && !pauseOf(game)) game = await expireIfNeeded(game)
  // Brána intra: počas intra žiadne herné akcie (odchod/ukončenie
  // idú mimo loadGame alebo so statusom mimo 'playing').
  if (
    expire &&
    game.status === 'playing' &&
    game.intro_until &&
    Date.now() < Date.parse(game.intro_until)
  ) {
    throw new Error('Hra začne, až keď skončí intro.')
  }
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


// ---------------------------------------------------------------------------
// Klasika — nastavenia z brožúry 14. 12. 2026 (body 8, 9, 11, 12)
// Nastavenia žijú v games.asociacie_state (v klasike inak nepoužívaný
// JSONB stĺpec), aby nebolo treba migráciu. Tvar: { classic: {...} }.
// ---------------------------------------------------------------------------

interface ClassicSettings {
  category: ClassicCategory
  noAlcohol: boolean
  startedAt: string | null
  specialRound: number
}

function classicSettings(game: Game): ClassicSettings {
  const raw = (game.asociacie_state as { classic?: Partial<ClassicSettings> } | null)?.classic
  return {
    category: (['krcmove', 'jemne', 'odvazne', 'rodinne'] as const).includes(raw?.category as ClassicCategory)
      ? (raw!.category as ClassicCategory)
      : 'krcmove',
    noAlcohol: raw?.noAlcohol === true,
    startedAt: typeof raw?.startedAt === 'string' ? raw.startedAt : null,
    specialRound: typeof raw?.specialRound === 'number' ? raw.specialRound : 0,
  }
}

async function fetchClassicSettings(gameId: string): Promise<ClassicSettings> {
  const { data } = await supabase.from('games').select('asociacie_state').eq('id', gameId).maybeSingle()
  return classicSettings({ asociacie_state: (data as { asociacie_state?: unknown } | null)?.asociacie_state } as Game)
}

async function saveClassicSettings(gameId: string, next: ClassicSettings): Promise<void> {
  await supabase.from('games').update({ asociacie_state: { classic: next } }).eq('id', gameId)
}

export async function updateClassicSettings(
  code: string,
  token: string,
  opts: { category?: ClassicCategory; noAlcohol?: boolean; targetScore?: number | null },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'classic') throw new Error('Nastavenia platia len pre ?BLIZKO!')
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa menia v lobby.')
  const cur = classicSettings(game)
  if (opts.category && ['krcmove', 'jemne', 'odvazne', 'rodinne'].includes(opts.category)) cur.category = opts.category
  if (typeof opts.noAlcohol === 'boolean') cur.noAlcohol = opts.noAlcohol
  await saveClassicSettings(game.id, cur)
  if (opts.targetScore !== undefined) {
    const t = opts.targetScore != null && [5, 10, 15].includes(opts.targetScore) ? opts.targetScore : null
    await supabase.from('games').update({ target_score: t }).eq('id', game.id)
  }
}

const ALCOHOL_WORDS = ['pohár', 'pripi', 'prípit', 'napil', 'pivo', 'víno', 'alkohol', 'krígeľ', 'panák', 'ochutnať a povedať „mňam']
const ALCOHOL_TRAP_WORDS = new Set(['pivo', 'víno', 'krígeľ', 'panák', 'šampanské', 'vodka', 'rum', 'whisky', 'gin', 'tequila', 'likér', 'sekt', 'prosecco'])
// Rodinný režim (dávka 3, 18. 12. 2026): obsah bez alkoholu, fajčenia,
// hazardu a nevhodných slov — pre hry s deťmi. Porovnáva sa bez diakritiky,
// kmene slov (piv- chytí pivo aj pivný), krátke slová presne (gin, rum),
// aby nevypadli nevinné slová ako pizza alebo vina.
const FAMILY_BLOCK_STEMS = [
  'alkohol', 'piv', 'krcm', 'panak', 'krigel', 'vodk', 'sampansk', 'prosecco',
  'sekt', 'liker', 'tequil', 'whisky', 'borovick', 'slivovic', 'hruskovic',
  'palen', 'destil', 'opit', 'opil', 'pripit', 'napit', 'barman', 'vinar',
  'vinic', 'vinohrad', 'cigaret', 'cigar', 'fajc', 'tabak', 'nikotin',
  'drog', 'marihuan', 'hasis', 'kokain', 'heroin', 'hazard', 'kasin',
  'rulet', 'poker', 'stavk', 'loteri', 'erotik', 'porn', 'nahot',
  'podprsenk', 'hovn', 'srack', 'curak', 'kokot',
]
const FAMILY_BLOCK_WORDS = new Set([
  'gin', 'rum', 'bar', 'sex', 'pica', 'nahy', 'naha', 'nahe',
  'vino', 'vina', 'vinu', 'vine', 'vinom', 'vinny', 'vinna', 'vinne',
])
const FAMILY_BLOCK_PHRASES = [
  'dalsie kolo', 'este jedno', 'bola moja posledna', 'tancovat na stole',
  'o tretej rano',
]
function normalizeFamilyText(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}
export function isFamilySafeText(text: string): boolean {
  const norm = normalizeFamilyText(text)
  if (FAMILY_BLOCK_PHRASES.some((ph) => norm.includes(ph))) return false
  const tokens = norm.split(/[^a-z]+/).filter(Boolean)
  return !tokens.some(
    (t) => FAMILY_BLOCK_WORDS.has(t) || FAMILY_BLOCK_STEMS.some((stem) => t.startsWith(stem)),
  )
}

const BOLD_WORDS = ['grimas', 'vyplaziť', 'taneč', 'zatancovať', 'vlny', 'vzdušný bozk', 'palec dole', 'servítku na hlave', 'zloduch', 'tučniaka', 'citrón', 'robot']
const GENTLE_EXCLUDE = [...BOLD_WORDS, 'zakrič', 'zapískať', 'zaspievať', 'dupnúť', 'zatlieskať']

function actionPool(settings: ClassicSettings, playerCount: number): string[] {
  let pool = [...ACTION_TRAPS, ...ACTION_TRAPS_NEW50]
  // Bod 17: vianočný balík len v decembri (vianočný dizajn).
  if (new Date().getMonth() === 11) pool = [...pool, ...ACTION_TRAPS_XMAS]
  // Bod 18: úlohy pre dvoch, keď hrajú len dvaja.
  if (playerCount === 2) pool = [...pool, ...ACTION_TRAPS_DUO, ...ACTION_TRAPS_DUO]
  if (settings.noAlcohol || settings.category === 'rodinne') {
    pool = pool.filter((t) => !ALCOHOL_WORDS.some((w) => t.toLowerCase().includes(w)))
  }
  if (settings.category === 'jemne' || settings.category === 'rodinne') {
    pool = pool.filter((t) => !GENTLE_EXCLUDE.some((w) => t.toLowerCase().includes(w)))
  }
  if (settings.category === 'odvazne') {
    const bold = pool.filter((t) => BOLD_WORDS.some((w) => t.toLowerCase().includes(w)))
    pool = [...pool, ...bold, ...bold]
  }
  return pool
}

function wordPool(settings: ClassicSettings): string[] {
  if (!settings.noAlcohol && settings.category !== 'rodinne') return WORD_TRAPS
  return WORD_TRAPS.filter((w) => !ALCOHOL_TRAP_WORDS.has(w.toLowerCase()))
}

/** Body za misiu (bod 4): ťažká +2, ľahká/stredná +1. */
function missionPoints(difficulty: string | null, template?: string): number {
  if (template?.startsWith('Špeciálna misia:')) return 2
  return difficulty === 'tazka' ? 2 : 1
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
  settings: ClassicSettings = { category: 'krcmove', noAlcohol: false, startedAt: null, specialRound: 0 },
  playerCount = 4,
): Promise<PickedTemplate> {
  const words = wordPool(settings)
  const actions = actionPool(settings, playerCount)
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
    for (const w of words) if (!dealt.has(`w:${w.toLowerCase()}`)) return false
    for (const a of actions) if (!dealt.has(`a:${a}`)) return false
    return true
  }

  for (let attempt = 0; attempt < 200; attempt++) {
    const wantWord = Math.random() < words.length / (words.length + actions.length)
    if (wantWord) {
      const word = pickRandom(words)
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
      const tpl = pickRandom(actions)
      const key = `a:${tpl}`
      if (!dealt.has(key)) {
        return {
          kind: 'action',
          word: null,
          difficulty: tpl.length > 150 ? 'tazka' : 'stredna',
          template: tpl.replace(/\{target\}/g, targetName),
          dealtKey: key,
        }
      }
    }
  }

  // Skoro vyčerpané: systematicky hľadaj nepoužitú šablónu.
  for (const word of words) {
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
  for (const tpl of actions) {
    const key = `a:${tpl}`
    if (!dealt.has(key)) {
      return {
        kind: 'action',
        word: null,
        difficulty: tpl.length > 150 ? 'tazka' : 'stredna',
        template: tpl.replace(/\{target\}/g, targetName),
        dealtKey: key,
      }
    }
  }

  if (isExhausted()) {
    await supabase.from('dealt_words').delete().eq('game_id', gameId)
    dealt.clear()
    const word = pickRandom(words)
    return {
      kind: 'word',
      word: word.toLowerCase(),
      difficulty: difficultyForWord(word),
      template: wordTemplate(word, targetName),
      dealtKey: `w:${word.toLowerCase()}`,
    }
  }
  // Nemalo by nastať; poistka proti zaseknutiu.
  const word = pickRandom(words)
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
  settings?: ClassicSettings,
  playerCount?: number,
): Promise<Mission> {
  const picked = await pickTemplate(gameId, dealt, customWords, target.name, settings, playerCount)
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
/**
 * Testovací režim (Daniel 13. 12. 2026): testy sa nesmú rátať do
 * štatistík. Klient posiela príznak testMode (zapína sa cez ?test=1,
 * uložený v localStorage 'blizko-test-mode'); poistkou navyše je
 * konvencia testovacích mien začínajúcich na „Zz".
 */
function isTestName(name: string): boolean {
  return /^zz/i.test(name.trim())
}

function isTestPlayer(testMode: unknown, name: string): boolean {
  return testMode === true || isTestName(name)
}

async function bumpDailyStats(
  games: number,
  players: number,
  day: string = bratislavaDayString(),
): Promise<void> {
  try {
    await supabase.rpc('increment_daily_stats', {
      p_day: day,
      p_games: games,
      p_players: players,
    })
  } catch {
    // Štatistika je len doplnok — ticho ignorovať.
  }
}

/**
 * Označí partiu ako testovaciu a spätne odpočíta už započítanú partiu
 * aj hráčov, ak testovací hráč vstúpil až do bežnej partie. Daniel
 * 31. 12. 2026: testy sa do štatistík nesmú počítať nikdy — ani vtedy,
 * keď sa test pripojí k hre, ktorá už v počítadle je. Atomický prechod
 * is_test false/null -> true zabezpečí, že odpočet urobí len prvý test.
 */
async function markGameTestAndUncount(
  game: Game,
  playersBeforeTest: Player[],
): Promise<boolean> {
  if (game.is_test) return false
  try {
    const { data, error } = await supabase
      .from('games')
      .update({ is_test: true })
      .eq('id', game.id)
      .or('is_test.is.null,is_test.eq.false')
      .select('id')
      .maybeSingle()
    if (error || !data) return false
    game.is_test = true

    const byDay = new Map<string, { games: number; players: number }>()
    const add = (day: string, games: number, players: number) => {
      const row = byDay.get(day) ?? { games: 0, players: 0 }
      row.games += games
      row.players += players
      byDay.set(day, row)
    }
    add(bratislavaDayString(new Date(game.created_at)), -1, 0)
    for (const player of playersBeforeTest) {
      if (player.is_bot || isTestName(player.name)) continue
      add(bratislavaDayString(new Date(player.created_at)), 0, -1)
    }
    await Promise.all(
      [...byDay.entries()].map(([day, row]) => bumpDailyStats(row.games, row.players, day)),
    )
    return true
  } catch {
    return false
  }
}

export interface TodayStats {
  games: number
  players: number
}

/** Počítadlo návštevníkov (migrácia 0016): ID zariadenia posiela klient,
 *  RPC zapíše návštevu raz za deň a vráti dnešný počet. Pri chybe null. */
export async function registerVisit(
  visitorId: string,
  testMode?: boolean,
): Promise<number | null> {
  try {
    if (typeof visitorId !== 'string' || visitorId.length < 4 || visitorId.length > 100) return null
    if (testMode === true) {
      // Testovací režim: návšteva sa nezapíše, vráti sa len dnešný počet.
      const { count, error } = await supabase
        .from('daily_visitors')
        .select('visitor_id', { count: 'exact', head: true })
        .eq('day', bratislavaDayString())
      return error ? null : (count ?? 0)
    }
    const { data, error } = await supabase.rpc('register_visit', { p_visitor_id: visitorId })
    if (error || typeof data !== 'number') return null
    // Denná záloha dôležitých dát (dávka 4) — prvá návšteva dňa ju
    // spustí, ďalšie kontroly sú v pamäti izolátu zadarmo.
    await maybeDailyBackup()
    return data
  } catch {
    return null
  }
}

/** Koľko partií a hráčov dnes už hralo — len súčty, bez mien a kódov. */
export async function getTodayStats(): Promise<TodayStats | null> {
  try {
    const day = bratislavaDayString()
    const { data, error } = await supabase
      .from('daily_stats')
      .select('games, players')
      .eq('day', day)
      .maybeSingle()
    if (!error && data) return { games: data.games, players: data.players }
    const since = bratislavaDayStartISO()
    // Záložné počítanie (kým dnešný riadok daily_stats neexistuje) nesmie
    // rátať testovacie hry ani hráčov v nich — ani bežné meno, ktoré sa
    // pripojilo do testovacej partie, ani partiu s hráčom „Zz…“.
    const [g, p] = await Promise.all([
      supabase
        .from('games')
        .select('id, is_test')
        .gte('created_at', since)
        .limit(10000),
      supabase
        .from('players')
        .select('game_id, name, is_bot')
        .gte('created_at', since)
        .limit(10000),
    ])
    if (g.error || p.error) return null
    const todayGames = (g.data ?? []) as { id: string; is_test?: boolean }[]
    const todayPlayers = (p.data ?? []) as {
      game_id: string
      name: string
      is_bot: boolean
    }[]
    const testGameIds = new Set(todayGames.filter((row) => row.is_test).map((row) => row.id))
    for (const player of todayPlayers) {
      if (!player.is_bot && isTestName(player.name)) testGameIds.add(player.game_id)
    }
    // Hráč sa dnes mohol pripojiť aj do včerajšej testovacej partie.
    const todayGameIds = new Set(todayGames.map((row) => row.id))
    const unknownGameIds = [
      ...new Set(
        todayPlayers.map((player) => player.game_id).filter((id) => !todayGameIds.has(id)),
      ),
    ]
    if (unknownGameIds.length > 0) {
      const older = await supabase
        .from('games')
        .select('id, is_test')
        .in('id', unknownGameIds)
        .limit(10000)
      if (older.error) return null
      for (const row of (older.data ?? []) as { id: string; is_test?: boolean }[]) {
        if (row.is_test) testGameIds.add(row.id)
      }
    }
    return {
      games: todayGames.filter((row) => !testGameIds.has(row.id)).length,
      players: todayPlayers.filter(
        (player) =>
          !player.is_bot && !isTestName(player.name) && !testGameIds.has(player.game_id),
      ).length,
    }
  } catch {
    return null
  }
}

/** Alias pre starší nasadený game-api index, ktorý volá core.getStats(). */
export const getStats = getTodayStats

// ---------------------------------------------------------------------------
// Prehľad návštevnosti + automatické zálohy (dávka 4, 18. 12. 2026)
// ---------------------------------------------------------------------------
// Daniel zaklikal: prehľad, koľko ľudí chodí na blizko.win a hrá (bez
// osobných údajov), a automatické zálohy dôležitých dát, ktoré sa dajú
// obnoviť. Supabase free plán automatické zálohy databázy nemá, preto:
//  - server raz denne (pri prvej návšteve dňa) uloží snímku dôležitých
//    tabuliek do samostatného záznamu BLIZKO-ZALOHY (rovnaký vzor ako
//    archív Súboja mozgov), drží posledných 14 denných snímok,
//  - snímka obsahuje: daily_stats, počty návštevníkov za deň (nie ich
//    ID), denný rebríček a denné výzvy, hlásenia chýb a archív Súboja
//    mozgov (história večerov, liga, vlastné otázky),
//  - prehľad aj zálohy sú za moderátorským PIN-om (len pre Daniela),
//    záloha sa dá stiahnuť ako JSON mimo Supabase a obnoviť jedným
//    ťuknutím; obnova prepíše súčasné dáta tými zo snímky.
// Bežné rozohrané hry sa nezálohujú — sú krátkodobé a po odchode
// hráčov sa aj tak mažú.

const BACKUP_CODE = 'BLIZKO-ZALOHY'
const BACKUP_MAX_SNAPSHOTS = 14

interface BackupSnapshot {
  at: string
  day: string
  counts: Record<string, number>
  bytes: number
  data: {
    dailyStats: unknown[]
    visitorsPerDay: Record<string, number>
    dailyResults: unknown[]
    dailyChallengeResults: unknown[]
    bugReports: unknown[]
    subojArchive: unknown
    /** Editor balíčkov Súboja (prepisy + vlastné balíčky); staré
     *  snímky ho nemajú a obnova ho vtedy preskočí. */
    subojEditor?: unknown
  }
}

interface BackupStore {
  blizkoBackups: true
  version: number
  snapshots: BackupSnapshot[]
}

async function fetchBackupStore(): Promise<{ id: string; store: BackupStore }> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, error } = await supabase
      .from('games')
      .select('id, code, kviz_state')
      .eq('code', BACKUP_CODE)
      .maybeSingle()
    if (!error && data) {
      const raw = (data.kviz_state ?? {}) as Partial<BackupStore>
      return {
        id: data.id as string,
        store: {
          blizkoBackups: true,
          version: typeof raw.version === 'number' ? raw.version : 1,
          snapshots: Array.isArray(raw.snapshots) ? (raw.snapshots as BackupSnapshot[]) : [],
        },
      }
    }
    if (error && (error as { code?: string }).code !== 'PGRST116') {
      throw new Error('Zálohy sa nepodarilo načítať.')
    }
    const store: BackupStore = { blizkoBackups: true, version: 1, snapshots: [] }
    const { data: inserted, error: insertError } = await supabase
      .from('games')
      .insert({
        code: BACKUP_CODE,
        status: 'finished',
        mode: 'kviz',
        duration_seconds: null,
        ends_at: null,
        round: 1,
        target_score: null,
        kviz_state: store,
        is_test: true,
      })
      .select('id')
      .maybeSingle()
    if (!insertError && inserted) return { id: inserted.id as string, store }
    if ((insertError as { code?: string } | null)?.code !== '23505') {
      throw new Error('Zálohy sa nepodarilo vytvoriť.')
    }
  }
  throw new Error('Zálohy sa nepodarilo načítať.')
}

async function buildBackupSnapshot(): Promise<BackupSnapshot> {
  const [stats, visitors, results, challenges, bugs, archive] = await Promise.all([
    supabase.from('daily_stats').select('day, games, players').order('day', { ascending: true }),
    supabase.from('daily_visitors').select('day').limit(100000),
    supabase.from('daily_results').select('*').order('day', { ascending: false }).limit(10000),
    supabase.from('daily_challenge_results').select('*').limit(10000),
    supabase.from('bug_reports').select('*').order('created_at', { ascending: false }).limit(1000),
    supabase.from('games').select('kviz_state').eq('code', 'SUBOJ-ARCHIV').maybeSingle(),
  ])
  const editor = await supabase
    .from('games').select('kviz_state').eq('code', 'BLIZKO-SUBOJ-EDITOR').maybeSingle()
  const visitorsPerDay: Record<string, number> = {}
  for (const row of (visitors.data ?? []) as { day: string }[]) {
    visitorsPerDay[row.day] = (visitorsPerDay[row.day] ?? 0) + 1
  }
  const data: BackupSnapshot['data'] = {
    dailyStats: stats.data ?? [],
    visitorsPerDay,
    dailyResults: results.data ?? [],
    dailyChallengeResults: challenges.data ?? [],
    bugReports: bugs.data ?? [],
    subojArchive: archive.data?.kviz_state ?? null,
    subojEditor: editor.data?.kviz_state ?? null,
  }
  return {
    at: new Date().toISOString(),
    day: bratislavaDayString(),
    counts: {
      dailyStats: data.dailyStats.length,
      visitorsDays: Object.keys(visitorsPerDay).length,
      dailyResults: data.dailyResults.length,
      dailyChallengeResults: data.dailyChallengeResults.length,
      bugReports: data.bugReports.length,
      subojArchive: data.subojArchive ? 1 : 0,
      subojEditor: data.subojEditor ? 1 : 0,
    },
    bytes: JSON.stringify(data).length,
    data,
  }
}

let lastBackupCheckAt = 0

/** Automatická záloha: prvá návšteva dňa ju vytvorí, počas dňa sa
 *  obnoví, keď je staršia než 3 hodiny (kontrola max. raz za 30 minút
 *  na izolát); force (prehľad/export) ju obnoví vždy. Nová snímka sa
 *  pridá navrch a staršie ostávajú — keby sa dáta pokazili, Daniel
 *  obnoví staršiu. Rovnaká snímka sa neukladá dvakrát.
 *  Nikdy nevyhodí chybu do volajúceho. */
export async function maybeDailyBackup(force = false): Promise<void> {
  try {
    if (!force && Date.now() - lastBackupCheckAt < 30 * 60 * 1000) return
    lastBackupCheckAt = Date.now()
    const today = bratislavaDayString()
    for (let attempt = 0; attempt < 5; attempt++) {
      const { id, store } = await fetchBackupStore()
      const latest = store.snapshots[0]
      if (
        !force &&
        latest &&
        latest.day === today &&
        Date.now() - Date.parse(latest.at) < 3 * 60 * 60 * 1000
      ) {
        return
      }
      const snapshot = await buildBackupSnapshot()
      if (latest && JSON.stringify(latest.data) === JSON.stringify(snapshot.data)) return
      const next: BackupStore = {
        blizkoBackups: true,
        version: store.version + 1,
        snapshots: [snapshot, ...store.snapshots].slice(0, BACKUP_MAX_SNAPSHOTS),
      }
      const { data: updated, error } = await supabase
        .from('games')
        .update({ kviz_state: next })
        .eq('id', id)
        .eq('kviz_state->>version', String(store.version))
        .select('id')
        .maybeSingle()
      if (error) return
      if (updated) return
      // Súbežná záloha z iného izolátu — skús znova s čerstvou verziou.
    }
  } catch {
    /* záloha je poistka, nesmie pokaziť návštevu ani prehľad */
  }
}

function dayStringOffset(baseDay: string, offsetDays: number): string {
  const d = new Date(`${baseDay}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

export interface TrafficOverview {
  days: { day: string; visitors: number; games: number; players: number }[]
  totals: { visitors: number; games: number; players: number }
  last7: { visitors: number; games: number; players: number }
  last30: { visitors: number; games: number; players: number }
  activeGames: number
  activePlayers: number
  modesToday: Record<string, number>
  backups: { at: string; day: string; counts: Record<string, number>; bytes: number }[]
}

/** Prehľad návštevnosti pre Daniela — len súčty, žiadne mená ani ID
 *  návštevníkov. Za moderátorským PIN-om. */
export async function getTrafficOverview(pin: string): Promise<TrafficOverview> {
  assertModeratorPin(pin)
  await maybeDailyBackup(true)
  const today = bratislavaDayString()
  const since30 = dayStringOffset(today, -29)
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  const [stats30, visitors30, statsAll, visitorsAll, recentGames, todayGames, backupStore] =
    await Promise.all([
      supabase.from('daily_stats').select('day, games, players').gte('day', since30),
      supabase.from('daily_visitors').select('day').gte('day', since30).limit(100000),
      supabase.from('daily_stats').select('games, players'),
      supabase.from('daily_visitors').select('day', { count: 'exact', head: true }),
      supabase
        .from('games')
        .select('id, mode, is_test, created_at')
        .gte('created_at', twoHoursAgo),
      supabase
        .from('games')
        .select('id, mode, is_test, created_at')
        .gte('created_at', bratislavaDayStartISO()),
      fetchBackupStore().catch(() => null),
    ])
  const statsByDay = new Map<string, { games: number; players: number }>()
  for (const row of (stats30.data ?? []) as { day: string; games: number; players: number }[]) {
    statsByDay.set(row.day, { games: row.games, players: row.players })
  }
  const visitorsByDay = new Map<string, number>()
  for (const row of (visitors30.data ?? []) as { day: string }[]) {
    visitorsByDay.set(row.day, (visitorsByDay.get(row.day) ?? 0) + 1)
  }
  const dayRow = (day: string) => ({
    day,
    visitors: visitorsByDay.get(day) ?? 0,
    games: statsByDay.get(day)?.games ?? 0,
    players: statsByDay.get(day)?.players ?? 0,
  })
  const days = Array.from({ length: 14 }, (_, i) => dayRow(dayStringOffset(today, i - 13)))
  const sumRange = (n: number) => {
    const acc = { visitors: 0, games: 0, players: 0 }
    for (let i = 0; i < n; i++) {
      const r = dayRow(dayStringOffset(today, -i))
      acc.visitors += r.visitors
      acc.games += r.games
      acc.players += r.players
    }
    return acc
  }
  const totals = { visitors: visitorsAll.count ?? 0, games: 0, players: 0 }
  for (const row of (statsAll.data ?? []) as { games: number; players: number }[]) {
    totals.games += row.games
    totals.players += row.players
  }
  const recent = (recentGames.data ?? []) as { id: string; is_test?: boolean }[]
  const todayGameRows = (todayGames.data ?? []) as {
    id: string
    mode: string
    is_test?: boolean
  }[]
  const testGameIds = new Set(
    [...recent, ...todayGameRows].filter((g) => g.is_test).map((g) => g.id),
  )
  const candidateGameIds = [...new Set([...recent, ...todayGameRows].map((g) => g.id))]
  let candidatePlayers: { game_id: string; name: string; is_bot: boolean }[] = []
  if (candidateGameIds.length > 0) {
    const { data } = await supabase
      .from('players')
      .select('game_id, name, is_bot')
      .in('game_id', candidateGameIds)
      .limit(10000)
    candidatePlayers = (data ?? []) as typeof candidatePlayers
    for (const player of candidatePlayers) {
      if (!player.is_bot && isTestName(player.name)) testGameIds.add(player.game_id)
    }
  }
  const active = recent.filter((g) => !testGameIds.has(g.id))
  const activeIds = new Set(active.map((g) => g.id))
  const activePlayers = candidatePlayers.filter(
    (player) =>
      activeIds.has(player.game_id) && !player.is_bot && !isTestName(player.name),
  ).length
  const modesToday: Record<string, number> = {}
  for (const g of todayGameRows) {
    if (testGameIds.has(g.id)) continue
    modesToday[g.mode] = (modesToday[g.mode] ?? 0) + 1
  }
  return {
    days,
    totals,
    last7: sumRange(7),
    last30: sumRange(30),
    activeGames: active.length,
    activePlayers,
    modesToday,
    backups: (backupStore?.store.snapshots ?? []).map((s) => ({
      at: s.at,
      day: s.day,
      counts: s.counts,
      bytes: s.bytes,
    })),
  }
}

/** Stiahnutie zálohy mimo Supabase (JSON) — len s PIN-om. */
export async function exportBackup(pin: string, at?: string | null): Promise<unknown> {
  assertModeratorPin(pin)
  if (!at) await maybeDailyBackup(true)
  const { store } = await fetchBackupStore()
  const snapshot = at
    ? store.snapshots.find((s) => s.at === at)
    : store.snapshots[0]
  if (!snapshot) throw new Error('Zatiaľ žiadna záloha — prvá vznikne pri najbližšej návšteve.')
  return {
    app: '?BLIZKO!',
    kind: 'server-backup',
    exportedAt: new Date().toISOString(),
    snapshot,
  }
}

/** Je hodnota obyčajný JSON objekt (nie pole, nie null)? */
function isBackupRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Overí tvar snímky zálohy (snapshot z exportBackup, prípadne celý
 *  export { snapshot: … }) a vráti jej data. Pri zlom tvare vyhodí
 *  zrozumiteľnú chybu ešte pred zápisom — import nesmie časť dát
 *  zapísať a až potom zlyhať na tvare zvyšku. */
function validateBackupSnapshot(snapshot: unknown): BackupSnapshot['data'] {
  const candidate =
    isBackupRecord(snapshot) && isBackupRecord(snapshot.snapshot)
      ? snapshot.snapshot
      : snapshot
  if (!isBackupRecord(candidate) || !isBackupRecord(candidate.data)) {
    throw new Error(
      'Neplatný tvar zálohy: čakám snapshot z exportBackup s objektom data ' +
        '(data.dailyStats, data.dailyResults, data.dailyChallengeResults, ' +
        'data.bugReports, data.subojArchive, data.subojEditor).',
    )
  }
  const data = candidate.data
  const arrayFields = [
    'dailyStats',
    'dailyResults',
    'dailyChallengeResults',
    'bugReports',
  ] as const
  for (const field of arrayFields) {
    const rows = data[field]
    if (!Array.isArray(rows)) {
      throw new Error(`Neplatný tvar zálohy: data.${field} musí byť pole.`)
    }
    for (let i = 0; i < rows.length; i++) {
      if (!isBackupRecord(rows[i])) {
        throw new Error(`Neplatný tvar zálohy: data.${field}[${i}] musí byť objekt.`)
      }
    }
  }
  for (const field of ['subojArchive', 'subojEditor'] as const) {
    const value = data[field]
    // undefined = staršia snímka bez archívu/editora — obnova preskočí.
    if (value !== null && value !== undefined && !isBackupRecord(value)) {
      throw new Error(`Neplatný tvar zálohy: data.${field} musí byť objekt alebo null.`)
    }
  }
  return {
    dailyStats: data.dailyStats as unknown[],
    visitorsPerDay: isBackupRecord(data.visitorsPerDay)
      ? (data.visitorsPerDay as Record<string, number>)
      : {},
    dailyResults: data.dailyResults as unknown[],
    dailyChallengeResults: data.dailyChallengeResults as unknown[],
    bugReports: data.bugReports as unknown[],
    subojArchive: data.subojArchive ?? null,
    subojEditor: data.subojEditor ?? null,
  }
}

/** Zapíše dáta snímky do aktuálnej DB (Supabase aj Cloudflare D1 —
 *  obe idú cez rovnaké supabase rozhranie). Zdieľa ju restoreBackup
 *  (snímka zo serverového úložiska) aj importBackup (snímka od
 *  volajúceho). Počty návštevníkov sa obnoviť nedajú (ID zariadení
 *  sa nezálohujú), ich história ostáva v stiahnutej zálohe. */
async function applyBackupData(
  data: BackupSnapshot['data'],
): Promise<{ restored: Record<string, number> }> {
  const restored: Record<string, number> = {}
  const upsert = async (
    table: string,
    rows: unknown[],
    onConflict: string,
    stripId = false,
  ): Promise<void> => {
    if (rows.length === 0) {
      restored[table] = 0
      return
    }
    const clean = (rows as Record<string, unknown>[]).map((r) => {
      if (!stripId) return r
      const { id: _id, ...rest } = r
      return rest
    })
    // Po častiach: celá snímka naraz by na D1 znamenala batch
    // s tisíckami statementov a na Supabase obrovský PostgREST payload.
    const CHUNK = 200
    for (let i = 0; i < clean.length; i += CHUNK) {
      const { error } = await supabase
        .from(table)
        .upsert(clean.slice(i, i + CHUNK), { onConflict })
      if (error) throw new Error(`Obnova tabuľky ${table} zlyhala.`)
    }
    restored[table] = clean.length
  }
  const restoreGameState = async (
    code: string,
    value: unknown,
    restoredKey: string,
    errorMessage: string,
  ): Promise<void> => {
    if (!value) return
    const { data: existing } = await supabase
      .from('games')
      .select('id')
      .eq('code', code)
      .maybeSingle()
    if (existing) {
      const { error } = await supabase
        .from('games')
        .update({ kviz_state: value })
        .eq('id', existing.id)
      if (error) throw new Error(errorMessage)
    } else {
      const { error } = await supabase.from('games').insert({
        code,
        status: 'finished',
        mode: 'kviz',
        duration_seconds: null,
        ends_at: null,
        round: 1,
        target_score: null,
        kviz_state: value,
        is_test: true,
      })
      if (error) throw new Error(errorMessage)
    }
    restored[restoredKey] = 1
  }
  await upsert('daily_stats', data.dailyStats, 'day')
  await upsert('daily_results', data.dailyResults, 'game_id,player_id,round_no', true)
  await upsert(
    'daily_challenge_results',
    data.dailyChallengeResults,
    'day,kind,name_key',
    true,
  )
  await upsert('bug_reports', data.bugReports, 'id')
  await restoreGameState(
    'SUBOJ-ARCHIV',
    data.subojArchive,
    'subojArchive',
    'Obnova archívu Súboja mozgov zlyhala.',
  )
  await restoreGameState(
    'BLIZKO-SUBOJ-EDITOR',
    data.subojEditor,
    'subojEditor',
    'Obnova editora balíčkov Súboja mozgov zlyhala.',
  )
  return { restored }
}

/** Obnova zo zálohy — prepíše súčasné dáta snímkou zo serverového
 *  úložiska. Len s PIN-om. */
export async function restoreBackup(
  pin: string,
  at: string,
): Promise<{ restored: Record<string, number> }> {
  assertModeratorPin(pin)
  const { store } = await fetchBackupStore()
  const snapshot = store.snapshots.find((s) => s.at === at) ?? store.snapshots[0]
  if (!snapshot) throw new Error('Záloha sa nenašla.')
  return applyBackupData(validateBackupSnapshot(snapshot))
}

/** Import zálohy od volajúceho (snapshot z exportBackup, prípadne
 *  celý export { snapshot: … }) do aktuálnej DB — napr. prenos dát
 *  zo Supabase na Cloudflare D1. Rovnaká obnova ako restoreBackup,
 *  len snímka nepríde zo serverového úložiska. Len s moderátorským
 *  PIN-om (rovnaká kontrola ako restoreBackup). */
export async function importBackup(
  pin: string,
  snapshot: unknown,
): Promise<{ restored: Record<string, number> }> {
  assertModeratorPin(pin)
  return applyBackupData(validateBackupSnapshot(snapshot))
}

// ---------------------------------------------------------------------------
// Denný rebríček + denné výzvy (Daniel 13. 12. 2026, migrácia 0024)
// ---------------------------------------------------------------------------
// Rebríček dňa: body a výhry zo všetkých skončených hier dnešného dňa
// (Europe/Bratislava) + body z dennej úlohy Slovných schodov (sólo hra
// bez serverovej partie). Denné výzvy majú vlastné umiestnenie zvlášť:
// Slovné schody, Krčmový kvíz a Hádaj pesničku. Streak = počet dní po
// sebe (končiac dnes, prípadne včera), v ktorých hráč splnil aspoň
// jednu dennú výzvu. Len mená hráčov — žiadne osobné údaje ani kódy
// hier. Testovacie hry (is_test) a mená „Zz…" sa nikdy nezapisujú.
// Kým nie je migrácia 0024 aplikovaná, zápisy ticho zlyhajú a
// getDailyLeaderboard vráti ready=false — hry bežia ďalej.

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
  /** false = migrácia 0024 ešte nie je v Supabase (rebríček sa pripravuje). */
  ready: boolean
  overall: DailyLeaderboardEntry[]
  challenges: Record<DailyChallengeKind, DailyChallengeEntry[]>
}

function leaderboardNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

/** Je výsledok a lepší než b? Viac bodov, pri rovnosti rýchlejší čas. */
function challengeResultBetter(
  a: { points: number; seconds: number | null },
  b: { points: number; seconds: number | null },
): boolean {
  if (a.points !== b.points) return a.points > b.points
  return (a.seconds ?? Number.POSITIVE_INFINITY) < (b.seconds ?? Number.POSITIVE_INFINITY)
}

/** Zapíše najlepší výsledok dennej výzvy hráča (keep-best, ticho pri chybe). */
async function recordDailyChallengeResult(
  kind: DailyChallengeKind,
  name: string,
  points: number,
  seconds: number | null,
  detail: string | null,
  day: string = bratislavaDayString(),
): Promise<void> {
  try {
    const clean = name.trim().slice(0, 20)
    if (clean.length < 2 || isTestName(clean)) return
    const key = leaderboardNameKey(clean)
    const { data: existing, error } = await supabase
      .from('daily_challenge_results')
      .select('id, points, seconds')
      .eq('day', day)
      .eq('kind', kind)
      .eq('name_key', key)
      .maybeSingle()
    if (error) return
    const next = { points: Math.round(points), seconds }
    if (existing) {
      if (
        challengeResultBetter(next, {
          points: existing.points ?? 0,
          seconds: existing.seconds != null ? Number(existing.seconds) : null,
        })
      ) {
        // CAS na pôvodné hodnoty: súbežný lepší výsledok sa neprepíše.
        let q = supabase
          .from('daily_challenge_results')
          .update({ ...next, name: clean, detail, updated_at: new Date().toISOString() })
          .eq('id', existing.id)
          .eq('points', existing.points ?? 0)
        q = existing.seconds == null ? q.is('seconds', null) : q.eq('seconds', existing.seconds)
        await q
      }
      return
    }
    await supabase.from('daily_challenge_results').insert({
      day,
      kind,
      name: clean,
      name_key: key,
      points: next.points,
      seconds,
      detail,
    })
  } catch {
    // Rebríček je doplnok — nikdy nesmie pokaziť hru.
  }
}

// Hry, ktorých výsledok už tento izolát zapísal (gameId:round) —
// polling finále potom nerobí žiadne ďalšie dotazy.
const recordedDailyGames = new Set<string>()
const dailyRecordRetryAt = new Map<string, number>()

/**
 * Zapíše výsledok skončenej hry do denného rebríčka (raz na hru a kolo,
 * idempotentne cez unikátny kľúč). Volá sa lenivo z getState pri finále
 * a poistne z rematch pred vynulovaním bodov. Pri prebiehajúcom
 * rozstrele čaká na víťaza. Denná výzva kvízu/pesničky sa zapíše aj do
 * svojho rebríčka umiestnenia (aj Čo je to?).
 */
async function recordFinishedGame(
  game: Game,
  players: Player[],
  missions: Mission[],
): Promise<void> {
  try {
    if (game.status !== 'finished') return
    if ((game as { is_test?: boolean }).is_test) return
    const cacheKey = `${game.id}:${game.round}`
    if (recordedDailyGames.has(cacheKey)) return
    if ((dailyRecordRetryAt.get(cacheKey) ?? 0) > Date.now()) return
    const tb = parseTiebreak(game.tiebreak_state)
    if (tb && tb.phase !== 'done' && tb.phase !== 'cancelled') return
    // Faraón nemá denný rebríček (brožúra brozura-faraon: nie) a hrá
    // sa bez bodov — do denných výsledkov sa nezapisuje.
    if (isFaraonGame(game)) {
      recordedDailyGames.add(cacheKey)
      return
    }

    // Stačí jeden testovací hráč „Zz…“ a celá partia je testovacia:
    // do rebríčka sa nezapíše ani bežný hráč z tej istej partie.
    if (players.some((p) => !p.is_bot && isTestName(p.name))) {
      recordedDailyGames.add(cacheKey)
      return
    }
    const humans = players.filter((p) => !p.is_bot)
    if (humans.length === 0) {
      recordedDailyGames.add(cacheKey)
      return
    }
    const scoreOf = (p: Player): number =>
      game.mode === 'classic'
        ? Math.max(p.score ?? 0, computeStats(p.id, missions, game.round).score)
        : (p.total_points ?? 0)
    const scores = new Map(humans.map((p) => [p.id, scoreOf(p)]))
    const max = Math.max(...scores.values())
    const winnerIds =
      tb?.phase === 'done' && tb.winnerId
        ? new Set([tb.winnerId])
        : new Set(max > 0 ? humans.filter((p) => scores.get(p.id) === max).map((p) => p.id) : [])

    const { data: existing, error: existError } = await supabase
      .from('daily_results')
      .select('id')
      .eq('game_id', game.id)
      .eq('round_no', game.round)
      .limit(1)
    if (existError) {
      // Bez migrácie 0024 skúšaj znova najskôr o minútu.
      dailyRecordRetryAt.set(cacheKey, Date.now() + 60_000)
      return
    }
    if (!existing || existing.length === 0) {
      const day = bratislavaDayString()
      const rows = humans.map((p) => ({
        day,
        game_id: game.id,
        player_id: p.id,
        round_no: game.round,
        mode: game.mode,
        name: p.name,
        name_key: leaderboardNameKey(p.name),
        points: scores.get(p.id) ?? 0,
        is_winner: winnerIds.has(p.id),
      }))
      const { error } = await supabase
        .from('daily_results')
        .upsert(rows, { onConflict: 'game_id,player_id,round_no', ignoreDuplicates: true })
      if (error) {
        dailyRecordRetryAt.set(cacheKey, Date.now() + 60_000)
        return
      }
    }
    recordedDailyGames.add(cacheKey)

    // Denné výzvy zo serverových hier (sólo): kvíz a pesnička.
    const solo = humans.length === 1 ? humans[0] : null
    if (solo && game.mode === 'kviz') {
      const st = parseModeState<KvizState>(game.kviz_state)
      if (st?.dailyActive && st.dailyDay) {
        const correct = st.correctCounts?.[solo.id] ?? scores.get(solo.id) ?? 0
        const ms = st.answerMs?.[solo.id]
        await recordDailyChallengeResult(
          'kviz',
          solo.name,
          scores.get(solo.id) ?? 0,
          typeof ms === 'number' && ms > 0 ? Math.round(ms / 100) / 10 : null,
          `${correct}/${st.totalQuestions} správne`,
          st.dailyDay,
        )
      }
    }
    if (solo && game.mode === 'pesnicka') {
      const st = parseModeState<PesnickaState>(game.pesnicka_state)
      if (st?.dailyActive && st.dailyDay) {
        const points = scores.get(solo.id) ?? 0
        const segment = PESNICKA_SEGMENTS[st.segmentIdx] ?? null
        await recordDailyChallengeResult(
          'pesnicka',
          solo.name,
          points,
          points > 0 ? segment : null,
          points > 0 && segment != null
            ? `uhádnuté z ${String(segment).replace('.', ',')} s ukážky`
            : 'neuhádnuté',
          st.dailyDay,
        )
      }
    }
    if (solo && game.mode === 'obrazok') {
      const st = parseModeState<ObrazokState>(game.obrazok_state)
      if (st?.dailyActive && st.dailyDay) {
        const correct = st.correctCounts?.[solo.id] ?? 0
        await recordDailyChallengeResult(
          'obrazok',
          solo.name,
          scores.get(solo.id) ?? 0,
          typeof st.dailyMs === 'number' && st.dailyMs > 0
            ? Math.round(st.dailyMs / 100) / 10
            : null,
          `${correct}/${OBRAZOK_DAILY_ROUNDS} uhádnuté`,
          st.dailyDay,
        )
      }
    }
  } catch {
    // Rebríček je doplnok — nikdy nesmie pokaziť hru.
  }
}

/**
 * Výsledok dennej úlohy Slovných schodov (26. 12. 2026: serverová
 * relácia proti podvodu, schody-daily.ts). Vyžaduje HMAC podpísaný
 * token zo startSchodyDaily + celú cestu hráča; server overí podpis,
 * deň, meno z tokenu a cestu v slovníku (štart→cieľ, každý krok
 * 1 písmeno, bez opakovaní). Čas sa počíta z vydania tokenu, hints
 * z tokenu, body z krokov overenej cesty: 100 − 5 za krok − 10 za
 * nápovedu, min. 10. Starý nepodpísaný submit (kroky/hints/sekundy
 * od klienta) sa odmietne — token ani cesta v ňom nesedia.
 * V testovacom režime a pri mene „Zz…" sa nič nezapíše.
 */
export async function submitSchodyDailyResult(
  name: string,
  token: unknown,
  path: unknown,
  testMode?: boolean,
): Promise<boolean> {
  try {
    const clean = validateName(String(name ?? ''))
    if (isTestPlayer(testMode, clean)) return false
    const payload = await verifySchodyDailyToken(token)
    if (!payload || !schodyDailyDayAcceptable(payload.day)) return false
    if (leaderboardNameKey(payload.name) !== leaderboardNameKey(clean)) return false
    const checked = validateSchodyDailyPath(payload, path)
    if (!checked) return false
    const { completed, steps } = checked
    const hints = payload.hints
    const rawSecs = Math.round((Date.now() - payload.iat) / 1000)
    if (rawSecs < -60 || rawSecs > 86400) return false
    const secs = Math.max(0, rawSecs)
    // Plausibilita: dokončená denná úloha trvá aspoň pár sekúnd na
    // krok (riešenie nájdené vopred offline sa nedá zapísať okamžite).
    if (completed && secs < Math.max(5, steps * 2)) return false
    const points = schodyDailyPoints(steps, hints, completed)
    await recordDailyChallengeResult(
      'schody',
      clean,
      points,
      completed ? secs : null,
      completed
        ? `${steps} ${steps === 1 ? 'krok' : steps >= 2 && steps <= 4 ? 'kroky' : 'krokov'}${
            hints > 0 ? `, ${hints} ${hints === 1 ? 'nápoveda' : 'nápovedy'}` : ', bez nápovedy'
          }`
        : 'nedokončené',
      payload.day,
    )
    return true
  } catch {
    return false
  }
}

/** Dátum YYYY-MM-DD posunutý o dni (čistá kalendárna aritmetika v UTC). */
function shiftDayString(day: string, deltaDays: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays))
  return dt.toISOString().slice(0, 10)
}

/**
 * Denný rebríček: celkové poradie dnešných hráčov + umiestnenia v
 * denných výzvach (schody/kviz/pesnicka) + streaky. Len mená a body.
 */
export async function getDailyLeaderboard(): Promise<DailyLeaderboard> {
  const day = bratislavaDayString()
  const empty: DailyLeaderboard = {
    day,
    ready: false,
    overall: [],
    challenges: { schody: [], kviz: [], pesnicka: [], obrazok: [] },
  }
  try {
    const since = shiftDayString(day, -59)
    const [resultsRes, challengesRes, historyRes] = await Promise.all([
      supabase
        .from('daily_results')
        .select('name, name_key, points, is_winner, created_at')
        .eq('day', day)
        .order('created_at', { ascending: true })
        .limit(2000),
      supabase
        .from('daily_challenge_results')
        .select('kind, name, name_key, points, seconds, detail, updated_at')
        .eq('day', day)
        .limit(2000),
      supabase
        .from('daily_challenge_results')
        .select('name_key, day')
        .gte('day', since)
        .lte('day', day)
        .limit(10000),
    ])
    if (resultsRes.error || challengesRes.error || historyRes.error) return empty

    // Streak: dni po sebe s aspoň jednou dennou výzvou, končiac dnes
    // alebo včera (dnešná výzva ešte môže prísť, séria sa netrhá).
    const daysByName = new Map<string, Set<string>>()
    for (const row of historyRes.data ?? []) {
      if (isTestName(String(row.name_key ?? ''))) continue
      const set = daysByName.get(row.name_key) ?? new Set<string>()
      set.add(row.day)
      daysByName.set(row.name_key, set)
    }
    const streakOf = (key: string): number => {
      const days = daysByName.get(key)
      if (!days || days.size === 0) return 0
      let cursor = days.has(day) ? day : shiftDayString(day, -1)
      if (!days.has(cursor)) return 0
      let streak = 0
      while (days.has(cursor)) {
        streak++
        cursor = shiftDayString(cursor, -1)
      }
      return streak
    }

    // Celkové poradie: body a výhry zo skončených hier + body z denných
    // schodov (sólo hra nemá serverovú partiu, kvíz/pesnička už v hrách sú).
    const overallMap = new Map<
      string,
      { name: string; points: number; wins: number; games: number }
    >()
    for (const row of resultsRes.data ?? []) {
      if (isTestName(String(row.name ?? row.name_key ?? ''))) continue
      const entry =
        overallMap.get(row.name_key) ?? { name: row.name, points: 0, wins: 0, games: 0 }
      entry.name = row.name
      entry.points += row.points ?? 0
      entry.wins += row.is_winner ? 1 : 0
      entry.games += 1
      overallMap.set(row.name_key, entry)
    }
    const challenges: Record<DailyChallengeKind, DailyChallengeEntry[]> = {
      schody: [],
      kviz: [],
      pesnicka: [],
      obrazok: [],
    }
    const challengeRows = [...(challengesRes.data ?? [])].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points
      const sa = a.seconds != null ? Number(a.seconds) : Number.POSITIVE_INFINITY
      const sb = b.seconds != null ? Number(b.seconds) : Number.POSITIVE_INFINITY
      if (sa !== sb) return sa - sb
      return String(a.updated_at ?? '').localeCompare(String(b.updated_at ?? ''))
    })
    for (const row of challengeRows) {
      if (isTestName(String(row.name ?? row.name_key ?? ''))) continue
      const kind = row.kind as DailyChallengeKind
      if (!challenges[kind]) continue
      challenges[kind].push({
        rank: 0,
        name: row.name,
        points: row.points ?? 0,
        seconds: row.seconds != null ? Number(row.seconds) : null,
        detail: row.detail ?? null,
        streak: streakOf(row.name_key),
      })
      if (kind === 'schody' && (row.points ?? 0) > 0) {
        const entry =
          overallMap.get(row.name_key) ?? { name: row.name, points: 0, wins: 0, games: 0 }
        entry.name = row.name
        entry.points += row.points ?? 0
        entry.games += 1
        overallMap.set(row.name_key, entry)
      }
    }
    for (const kind of Object.keys(challenges) as DailyChallengeKind[]) {
      challenges[kind] = challenges[kind].slice(0, 50)
      challenges[kind].forEach((e, i) => {
        e.rank =
          i > 0 &&
          e.points === challenges[kind][i - 1].points &&
          e.seconds === challenges[kind][i - 1].seconds
            ? challenges[kind][i - 1].rank
            : i + 1
      })
    }
    const overall = [...overallMap.entries()]
      .map(([key, e]) => ({ ...e, streak: streakOf(key), rank: 0 }))
      .sort((a, b) => b.points - a.points || b.wins - a.wins || b.games - a.games || a.name.localeCompare(b.name, 'sk'))
      .slice(0, 50)
    overall.forEach((e, i) => {
      e.rank =
        i > 0 && e.points === overall[i - 1].points && e.wins === overall[i - 1].wins
          ? overall[i - 1].rank
          : i + 1
    })
    return { day, ready: true, overall, challenges }
  } catch {
    return empty
  }
}

/**
 * Nahlásenie chyby/problému — uloží sa do tabuľky bug_reports, vidí ho
 * len Daniel. Email je nepovinný (13. 12. 2026): ak ho hráč vyplní,
 * Daniel mu môže odpovedať. Kým nie je aplikovaná migrácia 0023
 * (stĺpec email), hlásenie sa uloží aj bez emailu, aby sa nestratilo.
 */
export async function reportBug(
  gameCode: string | null,
  playerName: string | null,
  message: string,
  email?: string | null,
): Promise<boolean> {
  try {
    const cleanEmail =
      typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? email.trim().slice(0, 200)
        : null
    const row = {
      game_code: gameCode,
      player_name: playerName,
      message: String(message ?? '').trim().slice(0, 2000),
    }
    const { error } = await supabase
      .from('bug_reports')
      .insert(cleanEmail ? { ...row, email: cleanEmail } : row)
    if (!error) return true
    if (cleanEmail) {
      const retry = await supabase.from('bug_reports').insert(row)
      return !retry.error
    }
    return false
  } catch {
    return false
  }
}

export async function createGame(
  name: string,
  durationSeconds: number | null,
  mode: GameMode = 'classic',
  targetScore: number | null = null,
  testMode?: boolean,
  // Horúci symbol: preset vybraný na obrazovke vytvorenia hry. Zapíše
  // sa rovno do počiatočného stavu, aby ho lobby ukázala (predtým sa
  // výber z rýchleho štartu do lobby nepreniesol a ostala Klasika).
  symbolPreset?: unknown,
): Promise<{ code: string; token: string; playerId: string }> {
  const clean = validateName(name)
  // Admin vypnutie hry (28. 12. 2026): server odmietne vytvorenie
  // vypnutej hry (test režim ostáva). Režimy Kto z nás/Blesk/Bingo/
  // Faraón zdieľajú serverový režim asociacie — tie blokuje klient.
  if (!testMode) {
    const modeToKey: Record<string, string> = {
      classic: 'blizko', guess: 'hadaj', chameleon: 'chameleon',
      kresli: 'cmaranica', hadajkto: 'hadajkto', neprezrad: 'neprezrad',
      kviz: 'kviz', pesnicka: 'pesnicka', obrazok: 'obrazok',
    }
    const key = modeToKey[mode]
    if (key) {
      const status = await _getSiteStatus().catch(() => null)
      if (status?.disabledGames.includes(key)) {
        throw new Error('Táto hra je momentálne vypnutá.')
      }
    }
  }
  if (mode === 'guess' && !(targetScore === null || [5, 10, 15].includes(targetScore))) {
    throw new Error('Cieľové skóre Hádaj slovo je 5, 10, 15 alebo bez cieľa.')
  }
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
        // Normalizácia (nočný test 13. 12. 2026): záporná/obrovská
        // časomiera cez API by hru okamžite ukončila alebo nikdy;
        // platné sú len hodnoty z UI (10 s test, 15/30/60 min).
        duration_seconds:
          mode === 'hadajkto' || mode === 'asociacie' || mode === 'neprezrad' || mode === 'kviz' || mode === 'pesnicka' || mode === 'obrazok'
            ? null
            : durationSeconds != null && [10, 900, 1800, 3600].includes(durationSeconds)
              ? durationSeconds
              : null,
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
                : mode === 'classic'
                  ? targetScore != null && [5, 10, 15].includes(targetScore)
                    ? targetScore
                    : null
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
        // Tri nové hry (migrácia 0015): stav hneď pri vytvorení, aby lobby
        // zobrazila nastavenia a nesvietilo falošné varovanie o migrácii.
        ...(mode === 'asociacie'
          ? { asociacie_state: emptyAsociacieState(isSymbolPreset(symbolPreset) ? symbolPreset : 'klasika') }
          : {}),
        ...(mode === 'neprezrad' ? { neprezrad_state: emptyNeprezradState() } : {}),
        ...(mode === 'kviz' ? { kviz_state: emptyKvizState() } : {}),
        // Hádaj pesničku (migrácia 0021): stav hneď pri vytvorení,
        // aby lobby zobrazila nastavenia.
        ...(mode === 'pesnicka' ? { pesnicka_state: emptyPesnickaState() } : {}),
        // Čo je to? (migrácia 0025): stav hneď pri vytvorení,
        // aby lobby zobrazila nastavenia.
        ...(mode === 'obrazok' ? { obrazok_state: emptyObrazokState() } : {}),
        // Klasika: nastavenia brožúry 14. 12. 2026 v asociacie_state.
        ...(mode === 'classic'
          ? { asociacie_state: { classic: { category: 'krcmove', noAlcohol: false, startedAt: null, specialRound: 0 } } }
          : {}),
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
      if (
        (mode === 'asociacie' || mode === 'neprezrad' || mode === 'kviz') &&
        ((error as { code?: string }).code === '23514' || isMissingNewGamesColumn(error))
      ) {
        throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
      }
      if (
        mode === 'pesnicka' &&
        ((error as { code?: string }).code === '23514' || isMissingPesnickaColumn(error))
      ) {
        throw new Error(PESNICKA_MISSING_MIGRATION_MSG)
      }
      if (
        mode === 'obrazok' &&
        ((error as { code?: string }).code === '23514' || isMissingObrazokColumn(error))
      ) {
        throw new Error(OBRAZOK_MISSING_MIGRATION_MSG)
      }
      console.error('createGame insert games zlyhal:', JSON.stringify(error))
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
      token_hash: await hashToken(token),
      is_host: true,
      is_bot: false,
      active: true,
    })
    .select()
    .single()
  if (playerError || !player) throw new Error('Hráča sa nepodarilo pridať.')
  await supabase.from('games').update({ host_player_id: (player as Player).id }).eq('id', game.id)
  await touchLastSeen((player as Player).id)
  if (isTestPlayer(testMode, clean)) {
    // Testovacia hra sa neráta do denného rebríčka (migrácia 0024;
    // pred ňou update ticho zlyhá a poistkou ostávajú mená „Zz…").
    await supabase.from('games').update({ is_test: true }).eq('id', game.id)
  } else {
    await bumpDailyStats(1, 1)
  }
  return { code, token, playerId: (player as Player).id }
}

export async function joinGame(
  code: string,
  name: string,
  testMode?: boolean,
): Promise<{ code: string; token: string; playerId: string }> {
  const clean = validateName(name)
  const game = await fetchGame(code)
  if (isSubojGame(game)) throw new Error(SUBOJ_GUARD_MSG)
  if (isPripadRoomGame(game)) throw new Error(PRIPAD_ROOM_GUARD_MSG)
  // Bingo (brožúra d5): pripojiť sa dá aj počas rozohratej hry,
  // nový hráč dostane vlastnú kartu.
  if (game.status !== 'lobby' && !(game.status === 'playing' && isBingoGame(game))) {
    throw new Error('Táto hra už beží — pripojiť sa dá len pred štartom.')
  }
  const players = await fetchPlayers(game.id)
  // Hádaj kto je duel presne pre dvoch — tretí hráč sa nepripojí.
  if (game.mode === 'hadajkto' && players.length >= 2) {
    throw new Error('Hádaj kto je už plná — hrajú len dvaja hráči.')
  }
  // Faraón je pre 2–5 hráčov (sólo proti botom) — šiesty sa nepripojí.
  if (isFaraonGame(game) && players.filter((p) => !p.is_bot).length >= 5) {
    throw new Error('Faraón je už plný — hrajú najviac 5 hráči.')
  }
  if (players.filter((p) => !p.is_bot).length >= MAX_PLAYERS) throw new Error('Hra je plná (najviac 10 hráčov).')
  if (players.some((p) => p.name.toLowerCase() === clean.toLowerCase())) {
    throw new Error('Toto meno už v hre je. Vyber si iné.')
  }
  const token = generateToken()
  const { data: player, error } = await supabase
    .from('players')
    .insert({
      game_id: game.id,
      name: clean,
      token_hash: await hashToken(token),
      is_host: false,
      is_bot: false,
      active: true,
    })
    .select()
    .single()
  if (error || !player) throw new Error('Hráča sa nepodarilo pridať.')
  // Rekontrola po inserte: súbežné joiny obišli kapacitu aj duplicitu
  // mena (kontroly vyššie bežia na snapshot). Neskorší vlastný riadok
  // sa zmaže a join sa odmietne.
  {
    const after = await fetchPlayers(game.id)
    const humans = after.filter((pl) => !pl.is_bot)
    const myIdx = humans.findIndex((pl) => pl.id === (player as Player).id)
    const limit =
      game.mode === 'hadajkto' ? 2 : isFaraonGame(game) ? 5 : MAX_PLAYERS
    const dupEarlier = after.some(
      (pl) =>
        pl.id !== (player as Player).id &&
        pl.name.toLowerCase() === clean.toLowerCase() &&
        after.findIndex((x) => x.id === pl.id) < after.findIndex((x) => x.id === (player as Player).id),
    )
    if (myIdx >= limit || dupEarlier) {
      await supabase.from('players').delete().eq('id', (player as Player).id)
      throw new Error(dupEarlier ? 'Toto meno už v hre je. Vyber si iné.' : 'Hra je plná.')
    }
  }
  await touchLastSeen((player as Player).id)
  if (game.status === 'playing' && isBingoGame(game)) {
    await ensureBingoCards(game.id, [(player as Player).id]).catch(() => null)
  }
  // Stará zaseknutá hra, kde hostiteľom ostal bot: nový hráč (človek)
  // hostiteľstvo prevezme, aby mohol štartovať / bota odobrať.
  await ensureHumanHost(game.id, [...players, player as Player])
  const joiningTest = isTestPlayer(testMode, clean)
  const alreadyTestGame =
    game.is_test === true || players.some((p) => !p.is_bot && isTestName(p.name))
  if (joiningTest || alreadyTestGame) {
    // Testovacia partia sa do štatistík neráta nikdy. Ak test vstúpil
    // do už započítanej partie, markGameTestAndUncount ju aj s hráčmi
    // spätne odpočíta; bežný hráč v testovacej partii sa nepripočíta.
    const allBeforeTest = (await fetchAllPlayers(game.id)).filter(
      (p) => p.id !== (player as Player).id,
    )
    await markGameTestAndUncount(game, allBeforeTest)
  } else {
    await bumpDailyStats(0, 1)
  }
  const upper = normalizeCode(code)
  return { code: upper, token, playerId: (player as Player).id }
}

/**
 * D1: zaradenie vráteného hráča späť do bežiacej hry podľa režimu.
 * Hráč bol pri odchode len deaktivovaný (active=false), takže body aj
 * história večera ostávajú; tu sa len doplní do aktuálneho kola tak,
 * aby kolo nezaseklo a aby nemal výhodu z toho, čo medzitým videl.
 * Chyba zaradenia nesmie pokaziť samotný návrat — v najhoršom prípade
 * hráč počká na ďalšie kolo.
 */
async function restoreReturnedPlayer(game: Game, player: Player): Promise<void> {
  if (game.status !== 'playing') return
  try {
    const players = await fetchPlayers(game.id)
    if (game.mode === 'classic') {
      // Aktívna/čakajúca misia sa pri odchode zmazala — vrátený lovec
      // dostane novú na náhodného hráča (ostatní si svoje nechávajú).
      const missions = await fetchMissions(game.id)
      // Novú misiu dostane vrátený aj každý, komu misia pri odchode
      // cieľa zanikla a hra medzitým stála pod minimom (pozastavená).
      if (players.length >= 2) {
        const dealt = await fetchDealtSet(game.id)
        const customWords = await fetchCustomWordStrings(game.id)
        for (const hunter of players) {
          const hasMission = missions.some(
            (m) =>
              m.hunter_id === hunter.id && (m.status === 'active' || m.status === 'pending'),
          )
          if (hasMission) continue
          const prevTargetId = await latestMissionTargetId(game.id, hunter.id)
          const target = randomOtherPlayerNoRepeat(players, hunter.id, prevTargetId)
          if (target) {
            await dealMission(game.id, hunter.id, target, game.round, dealt, customWords)
          }
        }
      }
      return
    }
    if (game.mode === 'guess') {
      // Vrátený sa pridá na koniec poradia otázok aktuálneho slova
      // (opisujúci ním byť nemôže — odchod opisujúceho rozdal nové slovo).
      const gs = await fetchGuessState(game.id)
      if (!gs || gs.describer_id === player.id || gs.status === 'done') return
      const order = gs.question_order ?? []
      if (!order.includes(player.id) && !gs.eliminated.includes(player.id)) {
        await supabase
          .from('guess_state')
          .update({ question_order: [...order, player.id] })
          .eq('id', gs.id)
      }
      return
    }
    if (game.mode === 'chameleon') {
      // Vrátený nie je chameleón aktuálneho kola (odchod chameleóna kolo
      // reštartoval bez neho), slovo vidí ako ostatní. Do poradia nápoved
      // sa pridá na koniec, hlasovať môže hneď — inak by hlasovanie
      // čakalo na hráča, ktorý hlasovať nemôže.
      await updateChameleon(game.id, (st) => {
        if (st.phase === 'clues' && !st.clueOrder.includes(player.id)) {
          st.clueOrder = [...st.clueOrder, player.id]
        }
        return st
      }).catch(() => null)
      return
    }
    if (game.mode === 'kresli') {
      // V tímoch sa vrátený zaradí do menšieho tímu, aby smel hádať;
      // v rozhodujúcom kole hádať nesmie (nie je remizujúci) — počká.
      await updateKresli(game.id, (st) => {
        if (st.teamsEnabled && st.teamOf[player.id] == null) {
          const sizes = [0, 1].map(
            (t) => players.filter((p) => st.teamOf[p.id] === t).length,
          )
          st.teamOf[player.id] = sizes[0] <= sizes[1] ? 0 : 1
        }
        return st
      }).catch(() => null)
      return
    }
    if (game.mode === 'neprezrad') {
      // Tím vráteného pri odchode ostal v stave; ak chýba, menší tím.
      await updateModeState<NeprezradState>(game.id, 'neprezrad_state', (st) => {
        if (st.teamOf[player.id] == null) {
          const sizes = [0, 1].map(
            (t) => players.filter((p) => (st.teamOf[p.id] ?? 0) === t).length,
          )
          st.teamOf[player.id] = sizes[0] <= sizes[1] ? 0 : 1
        }
        return st
      }).catch(() => null)
      return
    }
    if (game.mode === 'asociacie' && isBingoGame(game)) {
      await ensureBingoCards(game.id, [player.id]).catch(() => null)
      return
    }
    // Asociácie a Krčmový kvíz: vrátený môže odpovedať na aktuálnu
    // otázku/slovo hneď (odpočet beží ďalej), ďalšie kolá ho berú
    // automaticky. Hádaj kto: odchod zápas ukončil, návrat je len
    // do lobby. Netreba nič dopĺňať.
  } catch {
    // Zaradenie zlyhalo — hráč je aktívny a od ďalšieho kola hrá normálne.
  }
}

/** Po návrate hráča: ak je hra znova nad minimom, rozmraz časovače
 *  pozastavené pri poklese pod minimum (hernú časomieru aj časovač
 *  kola režimu). Pod minimom sa nič nemení — hra čaká ďalej. */
async function resumePausedTimers(game: Game): Promise<void> {
  if (game.status !== 'playing') return
  const players = await fetchPlayers(game.id)
  const fresh = await fetchGame(game.code)
  if (game.mode === 'neprezrad') {
    const st = parseModeState<NeprezradState>(fresh.neprezrad_state)
    if (belowMinimum(game.mode, players, st?.teamOf)) return
  } else if (belowMinimum(game.mode, players, null, subGameMin(fresh))) {
    return
  }
  await resumeGameTimer(fresh)
  if (game.mode === 'asociacie') {
    await updateModeState<AsociacieState>(game.id, 'asociacie_state', (st) => {
      let changed = resumeModeTimer(st)
      if (st.symbol?.pausedAt) {
        const delta = Date.now() - st.symbol.pausedAt
        st.symbol.startedAt += delta
        st.symbol.endsAt += delta
        for (const k of Object.keys(st.symbol.frozenUntil)) st.symbol.frozenUntil[k] += delta
        st.symbol.pausedAt = null
        st.endsAt = new Date(st.symbol.endsAt).toISOString()
        changed = true
      }
      return changed ? st : null
    }).catch(() => null)
  } else if (game.mode === 'kviz') {
    await updateModeState<KvizState>(game.id, 'kviz_state', (st) =>
      resumeModeTimer(st) ? st : null,
    ).catch(() => null)
  } else if (game.mode === 'neprezrad') {
    await updateModeState<NeprezradState>(game.id, 'neprezrad_state', (st) =>
      resumeModeTimer(st) ? st : null,
    ).catch(() => null)
  } else if (game.mode === 'kresli') {
    await updateKresli(game.id, (st) => {
      let changed = resumeModeTimer(st)
      if (!st.pickEndsAt && st.pickPausedRemainingMs != null) {
        st.pickEndsAt = new Date(Date.now() + st.pickPausedRemainingMs).toISOString()
        st.pickPausedRemainingMs = null
        changed = true
      }
      return changed ? st : null
    }).catch(() => null)
  }
}

export async function rejoinGame(
  code: string,
  name: string,
  testMode?: boolean,
): Promise<{ code: string; token: string; playerId: string }> {
  const clean = name.trim()
  const game = await fetchGame(code)
  if (isSubojGame(game)) throw new Error(SUBOJ_GUARD_MSG)
  if (isPripadRoomGame(game)) throw new Error(PRIPAD_ROOM_GUARD_MSG)
  // D1: hľadá sa aj medzi odídenými (active=false) — návrat po odchode
  // do bežiacej hry. Aktívny hráč s tým istým menom má prednosť.
  const all = await fetchAllPlayers(game.id)
  const matches = all.filter((p) => p.name.toLowerCase() === clean.toLowerCase())
  const found = matches.find((p) => p.active) ?? matches[0]
  if (!found) throw new Error('Žiadny hráč s týmto menom v tejto hre nie je.')
  if (found.is_bot) {
    throw new Error('Toto meno patrí botovi — vyber si iné meno.')
  }
  // Duplicitné meno aktívneho hráča (13. 12. 2026): kým je pôvodný
  // telefón pripojený (heartbeat z pollingu), druhé zariadenie miesto
  // neprevezme — pôvodný telefón by prestal fungovať bez hlášky.
  // Návrat po obnove stránky beží cez session token (nie rejoin) a
  // návrat kódom+menom po výpadku prejde, keď heartbeat zostarne.
  if (
    found.active &&
    found.last_seen_at &&
    Date.now() - Date.parse(found.last_seen_at) < ACTIVE_WINDOW_MS
  ) {
    throw new Error(
      `Hráč „${found.name}“ je práve pripojený na inom telefóne. Ak je to tvoj telefón, počkaj chvíľu a skús znova — inak si vyber iné meno.`,
    )
  }
  const returning = !found.active
  if (returning) {
    // E3: kto odišiel pred koncom, vo finále ani archíve neostáva —
    // do skončenej hry sa vrátiť nedá.
    if (game.status === 'finished') {
      throw new Error('Táto hra už skončila — vrátiť sa do nej nedá.')
    }
    const activeCount = all.filter((p) => p.active && !p.is_bot).length
    if (game.mode === 'hadajkto' && activeCount >= 2) {
      throw new Error('Hádaj kto je už plná — hrajú len dvaja hráči.')
    }
    if (activeCount >= MAX_PLAYERS) {
      throw new Error('Hra je plná (najviac 10 hráčov).')
    }
  }
  // K5/E2 (bez PINu, rozhodnutie Daniela): návrat kódom+menom vydá nový
  // token. Ostatným sa tým zmení returnStamp hráča a appka im ukáže toast
  // „X sa vrátil do hry" — prevzatie cudzieho miesta tak partia uvidí.
  // Staré zariadenie s pôvodným tokenom prestane fungovať. Hostiteľstvo
  // sa návratom nevracia — hostiteľom ostáva ten, kto ho prevzal.
  const token = generateToken()
  // CAS na pôvodný token_hash + active: dva súbežné návraty vydajú
  // token len víťazovi, druhý dostane chybu namiesto tichého prepísania.
  let rejoinQ = supabase
    .from('players')
    .update({ token_hash: await hashToken(token), active: true })
    .eq('id', found.id)
    .eq('active', found.active)
  rejoinQ = found.token_hash
    ? rejoinQ.eq('token_hash', found.token_hash)
    : rejoinQ.is('token_hash', null)
  const { data: rejoined, error } = await rejoinQ.select('id').maybeSingle()
  if (error || !rejoined) throw new Error('Návrat do hry sa nepodaril — skús to znova.')
  await touchLastSeen(found.id)
  if (
    isTestPlayer(testMode, found.name) ||
    all.some((p) => !p.is_bot && isTestName(p.name))
  ) {
    await markGameTestAndUncount(game, all)
  }
  // Ak hostiteľom ostal bot (stará zaseknutá hra), vrátený človek
  // hostiteľstvo získa späť cez ensureHumanHost.
  await ensureHumanHost(game.id, await fetchPlayers(game.id))
  if (returning) await restoreReturnedPlayer(game, found)
  await resumePausedTimers(game).catch(() => undefined)
  const upper = normalizeCode(code)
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
  let roundPoints = 0
  let totalPoints = 0
  let totalCatches = 0
  let totalCaught = 0
  let totalGiveUps = 0
  for (const m of missions) {
    if (m.status === 'done') {
      if (m.hunter_id === playerId) {
        totalCatches++
        totalPoints += missionPoints(m.difficulty, m.template)
        if (m.round === round) { catches++; roundPoints += missionPoints(m.difficulty, m.template) }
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
      // Bod 5 (14. 12. 2026): vzdanie sa už cieľu bod nedáva.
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
    score: roundPoints,
  }
}


/** Bod 8: každých 30 min špeciálne kolo — všetci naraz dostanú
 *  špeciálnu misiu za +2 body namiesto aktuálnej (čakajúce nároky
 *  ostávajú). Lenivé spustenie z getState pollingu. */
async function maybeSpecialRound(game: Game): Promise<void> {
  if (game.mode !== 'classic' || game.status !== 'playing') return
  // Čerstvé nastavenia (snapshot z getState mohol byť starý) a najprv
  // počet hráčov — kolo sa nesmie spotrebovať, keď sa nerozdá.
  const cs = await fetchClassicSettings(game.id)
  const base = cs.startedAt ? Date.parse(cs.startedAt) : Date.parse(game.created_at)
  if (!Number.isFinite(base)) return
  const due = Math.floor((Date.now() - base) / (30 * 60 * 1000))
  if (due <= cs.specialRound) return
  const players = await fetchPlayers(game.id)
  if (players.length < 2) return
  // Atomický claim kola: súbežné pollingy všetkých telefónov vidia
  // splatné kolo naraz — rozdáva len víťaz, inak sa misie mazali
  // a rozdávali viackrát.
  const next = { ...cs, specialRound: due }
  const { data: claimed } = await supabase
    .from('games')
    .update({ asociacie_state: { classic: next } })
    .eq('id', game.id)
    .eq('asociacie_state->classic->>specialRound', String(cs.specialRound))
    .select('id')
    .maybeSingle()
  if (!claimed) return
  const missions = await fetchMissions(game.id)
  for (const hunter of players) {
    const cur = missions
      .filter((m) => m.hunter_id === hunter.id && (m.status === 'active' || m.status === 'pending'))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
    if (cur?.status === 'pending') continue
    if (cur) await supabase.from('missions').delete().eq('id', cur.id)
    const prevTargetId = cur?.target_id ?? null
    const target = randomOtherPlayerNoRepeat(players, hunter.id, prevTargetId)
    if (!target) continue
    const tpl = pickRandom(SPECIAL_MISSIONS)
    await supabase.from('missions').insert({
      game_id: game.id,
      hunter_id: hunter.id,
      target_id: target.id,
      kind: 'action',
      template: tpl.replace(/\{target\}/g, target.name),
      word: null,
      difficulty: 'tazka',
      status: 'active',
      round: game.round,
    })
  }
}

export async function getState(code: string, token: string): Promise<GameState> {
  let game = await fetchGame(code)
  if (isSubojGame(game)) throw new Error(SUBOJ_GUARD_MSG)
  if (isPripadRoomGame(game)) throw new Error(PRIPAD_ROOM_GUARD_MSG)
  const pausedNow = !!pauseOf(game)
  if (!pausedNow) {
    game = await expireIfNeeded(game)
    await maybeSpecialRound(game).catch(() => undefined)
  }
  // Čmáranica: lenivé uzavretie výberu slova / kola po vypršaní času
  // (polling všetkých hráčov) — potom čerstvý stav hry.
  if (!pausedNow && game.mode === 'kresli' && game.status === 'playing') {
    if (await expireKresliIfNeeded(game)) {
      game = await fetchGame(code)
    }
  }
  // Nové hry: lenivé uzavretie kola/otázky/ťahu po vypršaní času.
  if (
    (game.mode === 'asociacie' ||
      game.mode === 'neprezrad' ||
      game.mode === 'kviz' ||
      game.mode === 'pesnicka' ||
      game.mode === 'obrazok') &&
    game.status === 'playing' &&
    !pausedNow
  ) {
    if (await expireNewGamesIfNeeded(game)) {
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
  // Heartbeat (migrácia 0022): obnovuj najviac raz za 10 s, aby
  // rejoinGame vedel, že tento telefón je práve pripojený.
  if (
    !me.last_seen_at ||
    Date.now() - Date.parse(me.last_seen_at) > 10_000
  ) {
    await touchLastSeen(me.id)
  }
  // Bot nikdy nie je hostiteľ — starú zaseknutú hru oprav hneď pri
  // načítaní (hostiteľom sa stane najskôr pripojený človek).
  if (
    players.some((p) => !p.is_bot) &&
    !players.some((p) => !p.is_bot && p.is_host)
  ) {
    const hostId = await ensureHumanHost(game.id, players)
    for (const p of players) p.is_host = p.id === hostId
    me.is_host = me.id === hostId
  }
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
        game.mode === 'guess' || game.mode === 'chameleon' || game.mode === 'kresli' || game.mode === 'hadajkto' || game.mode === 'asociacie' || game.mode === 'neprezrad' || game.mode === 'kviz' || game.mode === 'pesnicka' || game.mode === 'obrazok'
          ? p.total_points
          : Math.max(p.score ?? 0, s.score)
      const totalPoints =
        game.mode === 'guess' || game.mode === 'chameleon' || game.mode === 'kresli' || game.mode === 'hadajkto' || game.mode === 'asociacie' || game.mode === 'neprezrad' || game.mode === 'kviz' || game.mode === 'pesnicka' || game.mode === 'obrazok'
          ? p.total_points
          : Math.max(p.total_points ?? 0, s.totalPoints)
      return {
        id: p.id,
        name: p.name,
        score,
        isHost: p.is_host,
        isMe: p.id === me.id,
        isBot: !!p.is_bot,
        catches: s.catches,
        caught: s.caught,
        giveUps: s.giveUps,
        totalPoints,
        totalCatches: s.totalCatches,
        totalCaught: s.totalCaught,
        totalGiveUps: s.totalGiveUps,
        streak: game.mode === 'guess' ? (streaks[p.id] ?? 0) : 0,
        returnStamp: hashSeed(p.token_hash ?? p.id),
      }
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      if (b.catches !== a.catches) return b.catches - a.catches
      const pa = playerById.get(a.id)
      const pb = playerById.get(b.id)
      return (pa?.created_at ?? '').localeCompare(pb?.created_at ?? '')
    })

  // Denný rebríček: výsledok skončenej hry sa zapíše raz (idempotentne)
  // pri prvom načítaní finále; testovacie hry sa nezapisujú.
  if (game.status === 'finished') {
    await recordFinishedGame(game, players, missions)
  }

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
      points: missionPoints(myMissionRow.difficulty, myMissionRow.template),
      special: myMissionRow.template.startsWith('Špeciálna misia:'),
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
  // Aj vo finále (nočný test 13. 12. 2026): po ukončení hostiteľom sa
  // slovo odhalí všetkým, predtým guess vo finále chýbal úplne.
  if (game.mode === 'guess' && game.status !== 'lobby' && guessStateRow) {
    const isDescriber = guessStateRow.describer_id === me.id
    const isDone = guessStateRow.status === 'done' || game.status === 'finished'
    const orderIds = (guessStateRow.question_order ?? []) as string[]
    // Poradie otázok sa ukazuje len keď sa má kto striedať (aspoň 2 hádajúci).
    const showOrder = orderIds.length > 1
    const qIdx = Math.min(guessStateRow.question_idx ?? 0, Math.max(0, orderIds.length - 1))
    const gMeta = guessMeta(guessStateRow)
    const gCat = CHAMELEON_WORD_MAP[guessStateRow.word.toLowerCase()]
    const bestEntry = Object.entries(gMeta.stats.guessed).sort((a,b)=>b[1]-a[1])[0]
    guess = {
      settings: gMeta.settings,
      myAttemptsLeft: Math.max(0, 2 - (gMeta.attempts[me.id] ?? 0)),
      orderNames: orderIds.map((id) => playerById.get(id)?.name ?? '???'),
      eliminatedNames: guessStateRow.eliminated.map((id) => playerById.get(id)?.name ?? '???'),
      neviemUsedThisRound: gMeta.neviemRounds.includes(guessStateRow.round),
      neviemFlash: gMeta.neviemFlashRound === guessStateRow.round,
      secondHintUsed: gMeta.secondHintUsed,
      categoryHintLabel: gMeta.categoryHintUsed && gCat ? CHAMELEON_CATEGORY_LABELS[gCat] : null,
      questionDeadline: gMeta.settings.questionSeconds && guessStateRow.status === 'guessing'
        ? new Date(gMeta.questionStartedAt + gMeta.settings.questionSeconds * 1000).toISOString() : null,
      lastPoints: gMeta.last?.points ?? null,
      lastDescriberPoints: gMeta.last?.describerPoints ?? null,
      bestGuesserName: bestEntry ? (playerById.get(bestEntry[0])?.name ?? null) : null,
      bestGuesserCount: bestEntry?.[1] ?? 0,
      fewestQuestions: gMeta.stats.fewest,
      fewestQuestionsName: gMeta.stats.fewestBy ? (playerById.get(gMeta.stats.fewestBy)?.name ?? null) : null,
      wordNo: guessStateRow.word_no,
      round: guessStateRow.round,
      // Starý stav 'hinting' z prvej verzie návrhu sa berie ako hádanie,
      // aby sa rozohraná hra po obnovení stránky nezasekla bez tlačidla.
      status: isDone
        ? 'done'
        : (guessStateRow.status as string) === 'hinting'
          ? 'guessing'
          : guessStateRow.status,
      describerName: playerById.get(guessStateRow.describer_id)?.name ?? '???',
      isDescriber,
      isEliminated: guessStateRow.eliminated.includes(me.id),
      word: isDescriber || isDone ? guessStateRow.word : null,
      buzzedByName: guessStateRow.buzzed_by
        ? (playerById.get(guessStateRow.buzzed_by)?.name ?? '???')
        : null,
      isBuzzedByMe: guessStateRow.buzzed_by === me.id,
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
      // B13: kategória sa odvodí z knižnice podľa slova — netreba stĺpec
      // v DB. Abstraktné slová bez kategórie dostanú null.
      categoryLabel: gCat ? GUESS_PARENT_LABELS[chameleonCategoryParent(gCat) ?? ''] ?? null : null,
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
    game.mode === 'guess' || game.mode === 'chameleon' || game.mode === 'kresli' || game.mode === 'hadajkto' || game.mode === 'asociacie' || game.mode === 'neprezrad' || game.mode === 'kviz' || game.mode === 'pesnicka' || game.mode === 'obrazok'
      ? me.total_points
      : Math.max(me.score ?? 0, meStats.score)
  // Režim Čmáranica: slovo aj ponuku vidí len kresliaci (kresliView).
  let kresli: KresliView | null = null
  if (game.mode === 'kresli') {
    const kresliState = parseKresli(game.kresli_state)
    // Živé ťahy žijú v malej tabuľke kresli_live — snapshot vo view
    // (poistka popri delta pollingu) sa preto preberá odtiaľ.
    if (
      kresliState &&
      kresliState.phase === 'drawing' &&
      kresliState.drawerId !== me.id
    ) {
      const liveRow = await fetchKresliLiveRow(game.id)
      if (liveRow && liveRow.roundSeq === (kresliState.roundSeq ?? 0)) {
        kresliState.liveStrokes = liveRow
      }
    }
    kresli = kresliView(kresliState, me, allPlayers)
  }
  // Režim Hádaj kto: vlastný výber vidí len vlastník, súperov až
  // v reveal/finished (hadajKtoView).
  let hadajkto: HadajKtoView | null = null
  if (game.mode === 'hadajkto') {
    hadajkto = hadajKtoView(parseHadajKto(game.hadajkto_state), me, allPlayers)
  }
  let asociacie: AsociacieView | null = null
  if (game.mode === 'asociacie') {
    asociacie = asociacieView(parseModeState<AsociacieState>(game.asociacie_state), me, allPlayers)
  }
  let neprezrad: NeprezradView | null = null
  if (game.mode === 'neprezrad') {
    neprezrad = neprezradView(parseModeState<NeprezradState>(game.neprezrad_state), me, allPlayers)
  }
  let kviz: KvizView | null = null
  if (game.mode === 'kviz') {
    kviz = kvizView(parseModeState<KvizState>(game.kviz_state), me, allPlayers)
  }
  let pesnicka: PesnickaView | null = null
  if (game.mode === 'pesnicka') {
    pesnicka = pesnickaView(parseModeState<PesnickaState>(game.pesnicka_state), me, allPlayers, game.code)
  }
  let obrazok: ObrazokView | null = null
  if (game.mode === 'obrazok') {
    obrazok = obrazokView(parseModeState<ObrazokState>(game.obrazok_state), me, allPlayers, game.code)
  }
  // Pozastavenie pod minimom hráčov (13. 12. 2026): hra neskončila,
  // čaká na návrat. Neprezraď! počíta chýbajúcich do tímov.
  let waitingForPlayers: GameState['waitingForPlayers'] = null
  if (game.status === 'playing') {
    if (game.mode === 'neprezrad') {
      const st = parseModeState<NeprezradState>(game.neprezrad_state)
      const sizes = [0, 1].map(
        (t) => players.filter((p) => (st?.teamOf[p.id] ?? 0) === t).length,
      )
      const needed = Math.max(0, 2 - sizes[0]) + Math.max(0, 2 - sizes[1])
      if (needed > 0) {
        waitingForPlayers = { needed, current: players.length, min: 4 }
      }
    } else if (players.length < minPlayersFor(game.mode, subGameMin(game))) {
      waitingForPlayers = {
        needed: minPlayersFor(game.mode, subGameMin(game)) - players.length,
        current: players.length,
        min: minPlayersFor(game.mode, subGameMin(game)),
      }
    }
  }
  return {
    gameId: game.id,
    code: game.code,
    mode: game.mode,
    status: game.status,
    createdAt: game.created_at,
    durationSeconds: game.duration_seconds,
    endsAt: game.ends_at,
    introUntil: game.intro_until ?? null,
    pause: (() => {
      const p = pauseOf(game)
      return p ? { byName: p.byName, at: p.at } : null
    })(),
    serverNow: new Date().toISOString(),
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
    guessSettings: game.mode === 'guess' ? guessMeta(guessStateRow).settings : null,
    chameleon,
    kresli,
    hadajkto,
    asociacie,
    neprezrad,
    kviz,
    pesnicka,
    obrazok,
    waitingForPlayers,
    classic:
      game.mode === 'classic'
        ? (() => {
            const cs = classicSettings(game)
            const base = cs.startedAt ? Date.parse(cs.startedAt) : Date.parse(game.created_at)
            return {
              category: cs.category,
              noAlcohol: cs.noAlcohol,
              nextSpecialAt:
                game.status === 'playing' && Number.isFinite(base)
                  ? new Date(base + (cs.specialRound + 1) * 30 * 60 * 1000).toISOString()
                  : null,
            }
          })()
        : null,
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
  const settings = await fetchClassicSettings(gameId)
  for (const hunter of players) {
    // Návrh č. 7: pri odvete sa tá istá dvojica neopakuje hneď dvakrát po sebe.
    const prevTargetId = await latestMissionTargetId(gameId, hunter.id)
    const target = randomOtherPlayerNoRepeat(players, hunter.id, prevTargetId)
    if (!target) continue
    await dealMission(gameId, hunter.id, target, round, dealt, customWords, settings, players.length)
  }
}

export async function startGame(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru môže spustiť len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Hra už beží.')
  const players = await fetchPlayers(game.id)
  const introDelayMs = INTRO_DELAY_MS[game.mode] ?? 9000
  // Krčmový kvíz, Hádaj pesničku a Čo je to? sa dajú hrať aj sám (1–10).
  if (game.mode !== 'kviz' && game.mode !== 'pesnicka' && game.mode !== 'obrazok' && !isBingoGame(game) && !isFaraonGame(game) && !isCloveceGame(game) && players.length < 2) throw new Error('Na hru treba aspoň 2 hráčov.')
  // CAS claim lobby -> playing: dvojklik Štart rozdával dvakrát.
  // Pri chybe rozdávania sa status vráti do lobby.
  const { data: claimedStart } = await supabase
    .from('games')
    .update({ status: 'playing' })
    .eq('id', game.id)
    .eq('status', 'lobby')
    .select('id')
    .maybeSingle()
  if (!claimedStart) throw new Error('Hra už beží.')
  try {
    if (game.mode === 'chameleon') {
      if (players.length < 3) throw new Error('Na Chameleóna treba aspoň 3 hráčov.')
      const prev = parseChameleon(game.chameleon_state)
      await startChameleonRound(game.id, players, {
        difficulty: prev?.difficulty ?? 'mix',
        chameleonCount: players.length >= 8 ? (prev?.chameleonCount ?? 1) : 1,
        familyMode: prev?.familyMode ?? false,
        clueSeconds: prev?.clueSeconds ?? 0,
        voteSeconds: prev?.voteSeconds ?? 0,
      })
    } else if (game.mode === 'kresli') {
      const prev = parseKresli(game.kresli_state)
      if (!prev) throw new Error(KRESLI_MISSING_MIGRATION_MSG)
      await startKresliRound(game, players, prev, { introDelayMs })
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
    } else if (game.mode === 'asociacie') {
      const prev = parseModeState<AsociacieState>(game.asociacie_state)
      if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
      if (!prev.kto && !prev.blesk && !prev.bingo && !prev.faraon && !prev.sarady && !prev.clovece && players.length < 3) throw new Error('Na Horúci symbol treba aspoň 3 hráčov.')
      if (prev.sarady && players.length < 3) throw new Error('Na Šarády treba aspoň 3 hráčov.')
      if (prev.clovece && players.filter((pl) => !prev.clovece!.spectatorIds.includes(pl.id)).length > 6) throw new Error('Človeče je pre najviac 6 hráčov (diváci sa nepočítajú).')
      if (prev.faraon && players.length > 5) throw new Error('Faraón je pre najviac 5 hráčov.')
      if (prev.clovece) await startCloveceGame(game, players, prev)
      else if (prev.sarady) await startSaradyGame(game, players, prev)
      else if (prev.faraon) await startFaraonGame(game, players, prev)
      else if (prev.bingo) await startBingoGame(game, players, prev)
      else if (prev.blesk) await startBleskGame(game, players, prev)
      else if (prev.kto) await startKtoGame(game, players, prev)
      else await startSymbolGame(game, players, prev, introDelayMs)
    } else if (game.mode === 'neprezrad') {
      if (players.length < 4) throw new Error('Na Neprezraď! treba aspoň 4 hráčov (dva tímy).')
      const prev = parseModeState<NeprezradState>(game.neprezrad_state)
      if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
      await startNeprezradGame(game, players, prev, introDelayMs)
    } else if (game.mode === 'kviz') {
      const prev = parseModeState<KvizState>(game.kviz_state)
      if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
      await startKvizGame(game, players, prev, introDelayMs)
    } else if (game.mode === 'pesnicka') {
      const prev = parseModeState<PesnickaState>(game.pesnicka_state)
      if (!prev) throw new Error(PESNICKA_MISSING_MIGRATION_MSG)
      await startPesnickaGame(game, players, prev)
    } else if (game.mode === 'obrazok') {
      const prev = parseModeState<ObrazokState>(game.obrazok_state)
      if (!prev) throw new Error(OBRAZOK_MISSING_MIGRATION_MSG)
      await startObrazokGame(game, players, prev)
    } else if (game.mode === 'guess') {
      await startGuessWord(game.id, players)
    } else {
      const cs = classicSettings(game)
      cs.startedAt = new Date().toISOString()
      cs.specialRound = 0
      await saveClassicSettings(game.id, cs)
      await dealInitialMissions(game.id, players, game.round)
    }
    const endsAt =
      game.duration_seconds != null
        ? new Date(Date.now() + introDelayMs + game.duration_seconds * 1000).toISOString()
        : null
    const introUntil = new Date(Date.now() + introDelayMs).toISOString()
    // paused_remaining_ms sa čistí: stará zmrazená časomiera by sa
    // inak neskôr obnovila a hru nečakane ukončila.
    let { error } = await supabase
      .from('games')
      .update({ status: 'playing', ends_at: endsAt, intro_until: introUntil, paused_remaining_ms: null })
      .eq('id', game.id)
    if (error) {
      // Bez migrácie 0026 stĺpec intro_until neexistuje — hra beží ako predtým.
      ;({ error } = await supabase
        .from('games')
        .update({ status: 'playing', ends_at: endsAt, paused_remaining_ms: null })
        .eq('id', game.id))
    }
    if (error) {
      ;({ error } = await supabase
        .from('games')
        .update({ status: 'playing', ends_at: endsAt })
        .eq('id', game.id))
    }
    if (error) throw new Error('Hru sa nepodarilo spustiť.')
  } catch (e) {
    await supabase.from('games').update({ status: 'lobby' }).eq('id', game.id).eq('status', 'playing')
    throw e
  }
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
  if (game.mode !== 'kviz' && game.mode !== 'pesnicka' && game.mode !== 'obrazok' && !isBingoGame(game) && !isFaraonGame(game) && !isCloveceGame(game) && players.length < 2) throw new Error('Na hru treba aspoň 2 hráčov.')
  // Poistka denného rebríčka: zapíš výsledok, kým odveta vynuluje body
  // (zvyčajne už zapísaný z finále cez getState, vtedy je to no-op).
  await recordFinishedGame(game, players, await fetchMissions(game.id))
  const introDelayMs = INTRO_DELAY_MS[game.mode] ?? 9000
  const nextRound = game.round + 1
  // CAS claim finished -> playing s novým kolom: dvojklik Odveta
  // resetoval a rozdával dvakrát. Pri chybe sa vráti finished.
  const { data: claimedRematch } = await supabase
    .from('games')
    .update({ status: 'playing', round: nextRound })
    .eq('id', game.id)
    .eq('status', 'finished')
    .eq('round', game.round)
    .select('id')
    .maybeSingle()
  if (!claimedRematch) throw new Error('Nová hra už beží.')
  try {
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
        familyMode: prev?.familyMode ?? false,
        clueSeconds: prev?.clueSeconds ?? 0,
        voteSeconds: prev?.voteSeconds ?? 0,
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
      fresh.familyMode = prev.familyMode
      fresh.version = prev.version
      // roundSeq musí rásť monotónne aj cez odvetu: telefóny si podľa neho
      // ukladajú lokálnu kópiu ťahov (blizko-kresli-strokes-<hra>-<roundSeq>).
      // Reset na 0 by nové kolá zrazil so starými kľúčmi a na plátno by sa
      // obnovili kresby z predchádzajúcej hry (hlásené 11. 12. 2026).
      fresh.roundSeq = prev.roundSeq ?? 0
      await startKresliRound(game, players, fresh, { introDelayMs })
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
    } else if (game.mode === 'pesnicka') {
      // Odveta: body na nulu, nastavenia z lobby ostávajú.
      try {
        await supabase.from('players').update({ total_points: 0, score: 0 }).eq('game_id', game.id)
      } catch {
        /* stĺpce ešte nemusia existovať */
      }
      const prev = parseModeState<PesnickaState>(game.pesnicka_state)
      if (!prev) throw new Error(PESNICKA_MISSING_MIGRATION_MSG)
      const fresh = emptyPesnickaState()
      fresh.category = prev.category
      fresh.categories = prev.categories ? [...prev.categories] : undefined
      fresh.difficulty = prev.difficulty
      fresh.lengthMode = prev.lengthMode
      fresh.totalRounds = prev.totalRounds
      fresh.targetScore = prev.targetScore
      fresh.daily = prev.daily
      fresh.version = prev.version
      await startPesnickaGame(game, players, fresh)
    } else if (game.mode === 'obrazok') {
      // Odveta: body na nulu, nastavenia z lobby ostávajú.
      try {
        await supabase.from('players').update({ total_points: 0, score: 0 }).eq('game_id', game.id)
      } catch {
        /* stĺpce ešte nemusia existovať */
      }
      const prev = parseModeState<ObrazokState>(game.obrazok_state)
      if (!prev) throw new Error(OBRAZOK_MISSING_MIGRATION_MSG)
      const fresh = emptyObrazokState()
      fresh.speed = prev.speed
      fresh.difficultyMode = prev.difficultyMode
      fresh.categories = [...prev.categories]
      fresh.lengthMode = prev.lengthMode
      fresh.totalRounds = prev.totalRounds
      fresh.targetScore = prev.targetScore
      fresh.daily = prev.daily
      fresh.version = prev.version
      await startObrazokGame(game, players, fresh)
    } else if (
      game.mode === 'asociacie' ||
      game.mode === 'neprezrad' ||
      game.mode === 'kviz'
    ) {
      // Odveta nových hier: body na nulu, nastavenia (a tímy v Neprezraď!)
      // ostávajú, hra sa rozbehne od začiatku.
      try {
        await supabase.from('players').update({ total_points: 0, score: 0 }).eq('game_id', game.id)
      } catch {
        /* stĺpce ešte nemusia existovať */
      }
      if (game.mode === 'asociacie') {
        const prev = parseModeState<AsociacieState>(game.asociacie_state)
        if (!prev?.kto && !prev?.blesk && !prev?.bingo && !prev?.faraon && !prev?.sarady && !prev?.clovece && players.length < 3) throw new Error('Na Horúci symbol treba aspoň 3 hráčov.')
        if (prev.sarady && players.length < 3) throw new Error('Odveta v Šaradách potrebuje aspoň 3 hráčov.')
        if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
        if (prev.faraon && players.length > 5) throw new Error('Faraón je pre najviac 5 hráčov.')
        const fresh = emptyAsociacieState()
        fresh.version = prev.version
        if (prev.clovece) {
          fresh.clovece = {
            ...emptyCloveceState(),
            botCount: prev.clovece.botCount,
            speed: prev.clovece.speed,
            spectatorIds: [...prev.clovece.spectatorIds],
          }
          await startCloveceGame(game, players, fresh)
        } else if (prev.sarady) {
          // Odvetná hra jedným klikom: tá istá partia a nastavenia.
          fresh.sarady = {
            ...emptySaradyState(),
            playMode: prev.sarady.playMode,
            lengthMode: prev.sarady.lengthMode,
            targetScore: prev.sarady.targetScore,
            totalRounds: prev.sarady.totalRounds,
            categories: [...prev.sarady.categories],
            familyMode: prev.sarady.familyMode,
          }
          await startSaradyGame(game, players, fresh)
        } else if (prev.faraon) {
          fresh.faraon = { ...emptyFaraonState(), totalRounds: prev.faraon.totalRounds }
          await startFaraonGame(game, players, fresh)
        } else if (prev.bingo) {
          fresh.bingo = {
            ...emptyBingoState(),
            totalRounds: prev.bingo.totalRounds,
            lengthMode: prev.bingo.lengthMode,
            targetScore: prev.bingo.targetScore,
            cardsPerPlayer: prev.bingo.cardsPerPlayer,
            tempoSeconds: prev.bingo.tempoSeconds,
            pattern: prev.bingo.pattern,
          }
          await startBingoGame(game, players, fresh)
        } else if (prev.blesk) {
          fresh.blesk = { ...emptyBleskState(), totalRounds: prev.blesk.totalRounds }
          await startBleskGame(game, players, fresh)
        } else if (prev.kto) {
          fresh.kto = { ...emptyKtoState(), totalRounds: prev.kto.totalRounds, familyMode: !!prev.kto.familyMode }
          await startKtoGame(game, players, fresh)
        } else {
          // Odveta: rovnaká partia a nastavenia, odpočet 5 s pred cvičením.
          if (prev.symbol) {
            fresh.symbol = {
              ...emptySymbolState(),
              preset: prev.symbol.preset,
              totalRounds: prev.symbol.totalRounds,
              toggles: { ...prev.symbol.toggles },
            }
          }
          await startSymbolGame(game, players, fresh, 2000)
        }
      } else if (game.mode === 'neprezrad') {
        if (players.length < 4) throw new Error('Na Neprezraď! treba aspoň 4 hráčov (dva tímy).')
        const prev = parseModeState<NeprezradState>(game.neprezrad_state)
        if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
        const fresh = emptyNeprezradState()
        fresh.teamOf = { ...prev.teamOf }
        fresh.teamNames = [...prev.teamNames] as [string, string]
        fresh.targetScore = prev.targetScore
        fresh.turnSeconds = prev.turnSeconds
        fresh.difficulty = prev.difficulty
        fresh.familyMode = prev.familyMode
        fresh.version = prev.version
        await startNeprezradGame(game, players, fresh, introDelayMs)
      } else {
        const prev = parseModeState<KvizState>(game.kviz_state)
        if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
        const fresh = emptyKvizState()
        fresh.lengthMode = prev.lengthMode
        fresh.totalQuestions = prev.totalQuestions
        fresh.targetScore = prev.targetScore
        fresh.questionSeconds = prev.questionSeconds
        fresh.difficulty = prev.difficulty
        fresh.seenIds = [...(prev.seenIds ?? []), ...(prev.questionIds ?? [])].slice(-300)
        fresh.daily = prev.daily
        fresh.familyMode = prev.familyMode
        fresh.version = prev.version
        await startKvizGame(game, players, fresh, introDelayMs)
      }
    } else if (game.mode === 'guess') {
      // Nový večer: body na nulu (B2 — ako v Chameleónovi), starý stav aj
      // rozdané hádacie slová preč, začína sa od slova č. 1.
      try {
        await supabase.from('players').update({ total_points: 0, score: 0 }).eq('game_id', game.id)
      } catch {
        /* stĺpce ešte nemusia existovať */
      }
      const prevGuess = await fetchGuessState(game.id)
      const keepSettings = guessMeta(prevGuess).settings
      await supabase.from('guess_state').delete().eq('game_id', game.id)
      await supabase.from('dealt_words').delete().eq('game_id', game.id).like('word', 'g:%')
      await startGuessWord(game.id, players, keepSettings)
    } else {
      // Klasika: časovanie špeciálnych kôl od nuly, inak po odvete
      // špeciálne kolo naskočilo hneď.
      const cs = classicSettings(game)
      cs.startedAt = new Date().toISOString()
      cs.specialRound = 0
      await saveClassicSettings(game.id, cs)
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
        ? new Date(Date.now() + introDelayMs + game.duration_seconds * 1000).toISOString()
        : null
    // Stav rozstrelu sa pri odvete vymaže — len keď stĺpec existuje (tb !== null).
    const patch: Record<string, unknown> = {
      status: 'playing',
      round: nextRound,
      ends_at: endsAt,
      intro_until: new Date(Date.now() + introDelayMs).toISOString(),
      paused_remaining_ms: null,
    }
    if (tb) patch.tiebreak_state = null
    let { error } = await supabase.from('games').update(patch).eq('id', game.id)
    if (error) {
      delete patch.intro_until
      ;({ error } = await supabase.from('games').update(patch).eq('id', game.id))
    }
    if (error) {
      delete patch.paused_remaining_ms
      ;({ error } = await supabase.from('games').update(patch).eq('id', game.id))
    }
    if (error) throw new Error('Novú hru sa nepodarilo spustiť.')
  } catch (e) {
    await supabase
      .from('games')
      .update({ status: 'finished', round: game.round })
      .eq('id', game.id)
      .eq('status', 'playing')
      .eq('round', nextRound)
    throw e
  }
}

// ---------------------------------------------------------------------------
// Režim Hádaj slovo
// ---------------------------------------------------------------------------

export const GUESS_PARENT_CATEGORIES = ['zviera', 'vec', 'jedlo', 'miesto', 'osoba']
const GUESS_PARENT_LABELS: Record<string, string> = {
  zviera: '🐾 Zviera', vec: '🧰 Vec', jedlo: '🍽️ Jedlo', miesto: '📍 Miesto', osoba: '🧑 Osoba',
}
export function defaultGuessSettings(): GuessSettings {
  return { difficulty: 'mix', categories: [...GUESS_PARENT_CATEGORIES], questionSeconds: null, questionLimit: null, familyMode: false }
}
interface GuessMeta {
  settings: GuessSettings
  attempts: Record<string, number>
  neviemRounds: number[]
  neviemFlashRound: number | null
  secondHintUsed: boolean
  categoryHintUsed: boolean
  stats: { guessed: Record<string, number>; fewest: number | null; fewestBy: string | null }
  last: { points: number; describerPoints: number } | null
  questionStartedAt: number
}
function guessMeta(state: GuessState | null): GuessMeta {
  const raw = ((state?.streaks ?? {}) as any).__hs ?? {}
  const d = defaultGuessSettings()
  const settings = { ...d, ...(raw.settings ?? {}) }
  if (!['lahke','mix','tazke'].includes(settings.difficulty)) settings.difficulty = 'mix'
  settings.categories = Array.isArray(settings.categories) && settings.categories.length
    ? settings.categories.filter((c: string) => GUESS_PARENT_CATEGORIES.includes(c)) : [...GUESS_PARENT_CATEGORIES]
  if (!settings.categories.length) settings.categories = [...GUESS_PARENT_CATEGORIES]
  settings.questionSeconds = settings.questionSeconds === 30 ? 30 : null
  settings.questionLimit = [10,20,30].includes(settings.questionLimit) ? settings.questionLimit : null
  settings.familyMode = settings.familyMode === true
  return {
    settings,
    attempts: raw.attempts ?? {},
    neviemRounds: raw.neviemRounds ?? [],
    neviemFlashRound: raw.neviemFlashRound ?? null,
    secondHintUsed: !!raw.secondHintUsed,
    categoryHintUsed: !!raw.categoryHintUsed,
    stats: raw.stats ?? { guessed: {}, fewest: null, fewestBy: null },
    last: raw.last ?? null,
    questionStartedAt: raw.questionStartedAt ?? Date.now(),
  }
}
function streaksWithMeta(state: GuessState | null, meta: GuessMeta): Record<string, unknown> {
  return { ...((state?.streaks ?? {}) as Record<string, unknown>), __hs: meta }
}
function questionsAskedOf(state: GuessState): number {
  const order = state.question_order ?? []
  return order.length ? (state.round - 1) * order.length + Math.min(state.question_idx ?? 0, order.length - 1) : 0
}
async function fetchGuessState(gameId: string): Promise<GuessState | null> {
  const { data } = await supabase
    .from('guess_state')
    .select('*')
    .eq('game_id', gameId)
    .maybeSingle()
  return (data as GuessState | null) ?? null
}

/** Náhodné slovo z knižnice, bez opakovania v rámci hry (kľúč g:slovo). */
async function pickGuessWord(gameId: string, settings: GuessSettings = defaultGuessSettings()): Promise<string> {
  const dealt = await fetchDealtSet(gameId)
  const pool = WORD_TRAPS.filter((w) => {
    if (settings.familyMode && !isFamilySafeText(w)) return false
    const cat = CHAMELEON_WORD_MAP[w.toLowerCase()]
    if (!cat) return settings.categories.length >= 5
    if (!settings.categories.includes(chameleonCategoryParent(cat) ?? '')) return false
    const d = difficultyForWord(w)
    return settings.difficulty === 'mix' || (settings.difficulty === 'lahke' ? d === 'lahka' : d === 'tazka')
  })
  const usable = pool.length ? pool : settings.familyMode ? WORD_TRAPS.filter((w) => isFamilySafeText(w)) : WORD_TRAPS
  const unused = usable.filter((w) => !dealt.has(`g:${w.toLowerCase()}`))
  let word: string
  if (unused.length === 0) {
    // Knižnica vyčerpaná (len hádacie slová) — pool ide odznova.
    await supabase.from('dealt_words').delete().eq('game_id', gameId).like('word', 'g:%')
    word = pickRandom(usable)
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
async function startGuessWord(gameId: string, players: Player[], keepSettings?: GuessSettings): Promise<void> {
  if (players.length < 2) return
  const current = await fetchGuessState(gameId)
  const counts = (current?.describer_counts ?? {}) as Record<string, number>
  const describer = pickDescriber(players, counts, current?.describer_id)
  const nextCounts = { ...counts, [describer.id]: (counts[describer.id] ?? 0) + 1 }
  const meta = guessMeta(current)
  if (keepSettings) meta.settings = keepSettings
  const word = await pickGuessWord(gameId, meta.settings)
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
  const streaks = streaksWithMeta(current, {
    ...meta, attempts: {}, neviemRounds: [], neviemFlashRound: null,
    secondHintUsed: false, categoryHintUsed: false, last: null, questionStartedAt: Date.now(),
  })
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
  await addPointsCas(playerId, points, false)
}

/** Hádajúci sa prihlási, že vie slovo — prvý stlačený hráč háda. */
export async function buzzToGuess(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  await assertEnoughPlayers(game)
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

/** Prihlásený hráč si to rozmyslel („Omyl — zrušiť", C5): vráti stav
 *  do hádania bez vypadnutia a bez zmeny sérií. Podmienený update —
 *  ak medzitým opisujúci posúdil, zrušenie neprejde. */
export async function cancelBuzz(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  const state = await fetchGuessState(game.id)
  if (!state || state.status !== 'judging' || state.buzzed_by !== me.id) {
    throw new Error('Práve nie si prihlásený na hádanie.')
  }
  const { data, error } = await supabase
    .from('guess_state')
    .update({ status: 'guessing', buzzed_by: null })
    .eq('id', state.id)
    .eq('status', 'judging')
    .eq('buzzed_by', me.id)
    .select()
  if (error || !data || data.length === 0) {
    throw new Error('Zrušenie sa nepodarilo — opisujúci už posudzuje.')
  }
}

/** Zapíše stav hádania aj so sériami; keď stĺpec streaks ešte neexistuje
 *  (migrácia 0011), zopakuje zápis bez neho — posúdenie sa nesmie pokaziť. */
async function updateGuessStateWithStreaks(
  id: string,
  patch: Record<string, unknown>,
  streaks: Record<string, unknown>,
  // CAS podmienky (napr. status='judging' a buzzed_by): zápis prejde len
  // víťazovi súbehu. Vráti false, keď podmienka už nesedí.
  expect?: Record<string, unknown>,
): Promise<boolean> {
  const apply = async (body: Record<string, unknown>) => {
    let q = supabase.from('guess_state').update(body).eq('id', id)
    for (const [k, v] of Object.entries(expect ?? {})) {
      q = v == null ? q.is(k, null) : q.eq(k, v)
    }
    return q.select('id').maybeSingle()
  }
  const first = await apply({ ...patch, streaks })
  if (!first.error) return !!first.data
  const retry = await apply(patch)
  if (retry.error) throw new Error('Posúdenie sa nepodarilo.')
  return !!retry.data
}

/** Jadro posúdenia hádania — volá ho opisujúci. Predpokladá, že stav je 'judging'
 *  a niekto sa prihlásil.
 *  Boduje sa len hádanie: bod získa len ten, kto slovo uhádne; opisujúci neboduje.
 *  Séria 🔥 (návrh č. 6, B12/E5): správne uhádnutie sériu predĺži o 1
 *  a vynuluje série všetkých ostatných; nesprávne vynuluje sériu
 *  hádajúceho. */
async function applyGuessJudgement(
  game: Game,
  guesserId: string,
  correct: boolean,
): Promise<void> {
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  const players = await fetchPlayers(game.id)
  const meta = guessMeta(state)
  const streaks: Record<string, unknown> = { ...((state.streaks ?? {}) as Record<string, unknown>) }
  const questions = questionsAskedOf(state)
  if (correct) {
    // Bod len hádajúcemu; slovo sa odhalí (stav 'done').
    // B12/E5: cudzie uhádnutie vynuluje série všetkých ostatných —
    // séria je počet slov uhádnutých po sebe bez toho, aby medzitým
    // uhádol niekto iný.
    for (const p of players) {
      if (p.id !== guesserId) streaks[p.id] = 0
    }
    streaks[guesserId] = (Number(streaks[guesserId]) || 0) + 1
    const hintPenalty = (meta.secondHintUsed ? 1 : 0) + (meta.categoryHintUsed ? 1 : 0)
    const points = Math.max(0, (questions <= 3 ? 2 : 1) - hintPenalty)
    meta.stats.guessed[guesserId] = (meta.stats.guessed[guesserId] ?? 0) + 1
    if (meta.stats.fewest === null || questions < meta.stats.fewest) {
      meta.stats.fewest = questions; meta.stats.fewestBy = guesserId
    }
    meta.last = { points, describerPoints: 1 }
    streaks.__hs = meta
    // Najprv CAS claim judging -> done, až potom body: dvojité posúdenie
    // (dvojklik opisujúceho) predtým pripísalo body dvakrát.
    const claimed = await updateGuessStateWithStreaks(
      state.id,
      { status: 'done' },
      streaks,
      { status: 'judging', buzzed_by: guesserId },
    )
    if (!claimed) throw new Error('Hádanie už bolo posúdené.')
    await addGuessPoints(guesserId, points)
    await addGuessPoints(state.describer_id, 1)
    return
  }
  // Nesprávne: každý má 2 pokusy, vypadáva až po druhom.
  streaks[guesserId] = 0
  meta.attempts[guesserId] = (meta.attempts[guesserId] ?? 0) + 1
  streaks.__hs = meta
  const eliminated = meta.attempts[guesserId] >= 2 ? [...state.eliminated, guesserId] : [...state.eliminated]
  const guessersLeft = players.filter(
    (p) => p.id !== state.describer_id && !eliminated.includes(p.id),
  )
  if (guessersLeft.length === 0) {
    // Vypadli všetci — nikto neboduje, slovo sa odhalí.
    const claimed = await updateGuessStateWithStreaks(
      state.id,
      { status: 'done', buzzed_by: null, eliminated },
      { ...streaks, __hs: { ...meta, last: { points: 0, describerPoints: 0 } } },
      { status: 'judging', buzzed_by: guesserId },
    )
    if (!claimed) throw new Error('Hádanie už bolo posúdené.')
    return
  }
  // Hádanie pokračuje pre zvyšných; kolo sa nemení — kolo je cyklus otázok
  // a posúva sa len tlačidlom „Ďalšia otázka" (nextQuestion).
  const claimed = await updateGuessStateWithStreaks(
    state.id,
    { status: 'guessing', buzzed_by: null, eliminated },
    streaks,
    { status: 'judging', buzzed_by: guesserId },
  )
  if (!claimed) throw new Error('Hádanie už bolo posúdené.')
}

/** Opisujúci posúdi hádanie: správne = bod len hádajúcemu, nesprávne = vypadnutie.
 *  Slovo sa po posúdení neodhalí hneď novým slovom, ale stavom 'done' —
 *  stôl si ho pozrie a ďalšie slovo sa spustí samo po 10 sekundách. */
export async function judgeGuess(code: string, token: string, correct: boolean): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  await assertEnoughPlayers(game)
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
  await assertEnoughPlayers(game)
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
  // Claim done -> guessing: dvojklik nesmie preskočiť slovo ani
  // dvakrát započítať opisujúceho do rotácie.
  const { data: claimedWord } = await supabase
    .from('guess_state')
    .update({ status: 'guessing', buzzed_by: null })
    .eq('id', state.id)
    .eq('status', 'done')
    .select('id')
    .maybeSingle()
  if (!claimedWord) throw new Error('Ďalšie slovo už beží.')
  await startGuessWord(game.id, players)
}

/** Opisujúci vymení slovo, ktoré nepozná — raz za slovo, bez bodov.
 *  Staré slovo zostáva v dealt_words, takže sa v hre už nezopakuje. */
export async function swapGuessWord(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  await assertEnoughPlayers(game)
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
  const meta = guessMeta(state)
  const word = await pickGuessWord(game.id, meta.settings)
  const questionOrder = shuffle(players.filter((p) => p.id !== me.id).map((p) => p.id))
  const { data: swapped, error } = await supabase
    .from('guess_state')
    .update({
      streaks: streaksWithMeta(state, { ...meta, attempts: {}, neviemRounds: [], neviemFlashRound: null, secondHintUsed: false, categoryHintUsed: false, last: null, questionStartedAt: Date.now() }),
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
    .eq('status', 'guessing')
    .eq('swapped', false)
    .select('id')
    .maybeSingle()
  if (error) throw new Error('Slovo sa nepodarilo vymeniť.')
  if (!swapped) throw new Error('Slovo už bolo vymenené.')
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
  const meta = guessMeta(state)
  const askedAfter = (next.round - 1) * order.length + next.question_idx
  meta.questionStartedAt = Date.now()
  if (meta.settings.questionLimit !== null && askedAfter >= meta.settings.questionLimit) {
    meta.last = { points: 0, describerPoints: 0 }
    const { error } = await supabase.from('guess_state')
      .update({ ...next, status: 'done', buzzed_by: null, streaks: streaksWithMeta(state, meta) }).eq('id', state.id)
    if (error) throw new Error('Slovo sa nepodarilo uzavrieť.')
    return
  }
  const { error } = await supabase.from('guess_state')
    .update({ ...next, streaks: streaksWithMeta(state, meta) }).eq('id', state.id)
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
  await assertEnoughPlayers(game)
  const state = await fetchGuessState(game.id)
  if (!state) throw new Error('Slovo sa práve rozdáva — skús to o chvíľu.')
  if (state.status !== 'guessing') throw new Error('Otázky sa posúvajú len počas hádania.')
  const players = await fetchPlayers(game.id)
  await advanceQuestionForState(state, players)
}

export async function updateGuessSettings(code: string, token: string, opts: Partial<GuessSettings>): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'guess') throw new Error('Toto nie je režim Hádaj slovo.')
  if (opts.difficulty !== undefined && !['lahke','mix','tazke'].includes(opts.difficulty)) throw new Error('Obtiažnosť je ľahké, mix alebo ťažké.')
  if (opts.categories !== undefined && (!Array.isArray(opts.categories) || !opts.categories.length || opts.categories.some((c) => !GUESS_PARENT_CATEGORIES.includes(c)))) throw new Error('Vyber aspoň jednu kategóriu.')
  if (opts.questionSeconds !== undefined && !(opts.questionSeconds === null || opts.questionSeconds === 30)) throw new Error('Čas na otázku je bez limitu alebo 30 sekúnd.')
  if (opts.questionLimit !== undefined && !(opts.questionLimit === null || [10,20,30].includes(opts.questionLimit))) throw new Error('Limit otázok je bez limitu, 10, 20 alebo 30.')
  if (opts.familyMode !== undefined && typeof opts.familyMode !== 'boolean') throw new Error('Rodinný režim je zapnutý alebo vypnutý.')
  const state = await fetchGuessState(game.id)
  const meta = guessMeta(state)
  meta.settings = { ...meta.settings, ...opts }
  if (state) {
    const { error } = await supabase.from('guess_state').update({ streaks: streaksWithMeta(state, meta) }).eq('id', state.id)
    if (error) throw new Error('Nastavenia sa nepodarilo uložiť.')
  } else {
    const { error } = await supabase.from('guess_state').insert({
      game_id: game.id, describer_id: me.id, word: '', word_no: 0, round: 1,
      status: 'done', buzzed_by: null, eliminated: [], swapped: false,
      question_order: [], question_idx: 0, describer_counts: {}, streaks: { __hs: meta },
    })
    if (error) throw new Error('Nastavenia sa nepodarilo uložiť.')
  }
}

export async function guessNeviem(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'guess' || game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const state = await fetchGuessState(game.id)
  if (!state || state.describer_id !== me.id) throw new Error('„Neviem“ hovorí len opisujúci.')
  if (state.status !== 'guessing') throw new Error('Práve sa nepýta.')
  const meta = guessMeta(state)
  if (meta.neviemRounds.includes(state.round)) throw new Error('„Neviem“ už v tomto kole padlo.')
  meta.neviemRounds = [...meta.neviemRounds, state.round]
  meta.neviemFlashRound = state.round
  const { error } = await supabase.from('guess_state').update({ streaks: streaksWithMeta(state, meta) }).eq('id', state.id)
  if (error) throw new Error('Nepodarilo sa.')
  const players = await fetchPlayers(game.id)
  const fresh = await fetchGuessState(game.id)
  if (fresh) await advanceQuestionForState(fresh, players)
}

export async function guessHint(code: string, token: string, kind: 'second' | 'category'): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'guess' || game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const state = await fetchGuessState(game.id)
  if (!state || state.describer_id !== me.id) throw new Error('Nápovedu dáva len opisujúci.')
  if (state.status !== 'guessing') throw new Error('Nápoveda sa dá dať len počas hádania.')
  const meta = guessMeta(state)
  if (kind === 'second') {
    if (meta.secondHintUsed) throw new Error('Druhá nápoveda už padla.')
    meta.secondHintUsed = true
  } else if (kind === 'category') {
    if (meta.categoryHintUsed) throw new Error('Presná kategória už je odhalená.')
    meta.categoryHintUsed = true
  } else throw new Error('Neznáma nápoveda.')
  const { error } = await supabase.from('guess_state').update({ streaks: streaksWithMeta(state, meta) }).eq('id', state.id)
  if (error) throw new Error('Nápovedu sa nepodarilo uložiť.')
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
 *  Vráti nový stav, alebo null keď stav zmizol / stĺpec neexistuje /
 *  mutate vrátil null (akcia už neplatí — súbeh vyhral iný klient).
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
    // B8: mutate vrátil null = akcia už nie je platná (iný klient bol
    // rýchlejší). Vrátiť null, nie current — volajúci tak vie, že
    // súbeh nevyhral (predtým sa to nedalo rozlíšiť a body sa
    // pripisovali dvakrát).
    if (!next) return null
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
    botClues: [],
    votes: {},
    votedForChameleon: {},
    round: 0,
    chameleonCounts: {},
    survivedRounds: {},
    difficulty: 'mix',
    chameleonCount: 1,
    familyMode: false,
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
  const detective = Object.entries(state.correctVotes ?? {}).sort((a, b) => b[1] - a[1])[0]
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
    botClues: state.botClues ?? [],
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
    detectiveName: detective && detective[1] > 0 ? (byId.get(detective[0])?.name ?? null) : null,
    detectiveCount: detective ? detective[1] : 0,
    clueSeconds: state.clueSeconds ?? 0,
    voteSeconds: state.voteSeconds ?? 0,
    familyMode: !!state.familyMode,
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
  // B15: pool sa rozširuje po vrstvách podľa počtu chameleónstiev,
  // kým nemá aspoň n hráčov (predtým sa bralo len minimum — pri
  // 2 chameleónoch a jedinom hráčovi s minimom vyšiel len jeden).
  // V rámci vrstvy idú predchádzajúci chameleóni až nakoniec.
  const layers = [...new Set(players.map((p) => counts[p.id] ?? 0))].sort((a, b) => a - b)
  const ordered: Player[] = []
  for (const layer of layers) {
    if (ordered.length >= n) break
    const pool = players.filter((p) => (counts[p.id] ?? 0) === layer)
    ordered.push(
      ...shuffle(pool.filter((p) => !prevIds.includes(p.id))),
      ...shuffle(pool.filter((p) => prevIds.includes(p.id))),
    )
  }
  return ordered.slice(0, Math.min(n, players.length))
}

/** Slovo z kategorizovanej knižnice podľa obtiažnosti (F11), bez opakovania
 *  v hre (prefix `c:` v dealt_words). B3: vlastné slová partie sa miešajú
 *  do spoločného poolu s knižnicou bez prednosti (predtým vlastné slovo
 *  vyhralo vždy — autor vedel, že jeho slovo príde, a mohol si ho pridať
 *  aj počas hry). Autor vybraného vlastného slova sa vracia, aby ho
 *  rozdávanie vylúčilo z chameleónov pre toto slovo. */
async function pickChameleonWord(
  gameId: string,
  difficulty: ChameleonDifficulty,
  familyMode = false,
): Promise<{ word: string; category: ChameleonCategory; authorId: string | null }> {
  const dealt = await fetchDealtSet(gameId)
  let customs: { word: string; category: ChameleonCategory; authorId: string | null }[] = []
  try {
    const { data } = await supabase
      .from('custom_words')
      .select('word, category, added_by')
      .eq('game_id', gameId)
    customs = (
      (data ?? []) as { word: string; category?: string | null; added_by: string | null }[]
    )
      .filter(
        (r) =>
          r.category &&
          !dealt.has(`c:${r.word.toLowerCase()}`) &&
          // „chameleón" (aj bez diakritiky) nesmie byť tajným slovom (Daniel 11. 12. 2026).
          normalizeChameleonWord(r.word) !== 'chameleon' &&
          (!familyMode || isFamilySafeText(r.word)),
      )
      .map((r) => ({
        word: r.word.toLowerCase(),
        category: r.category as ChameleonCategory,
        authorId: r.added_by,
      }))
  } catch {
    // Stĺpec category ešte neexistuje (migrácia 0012) — vlastné slová sa preskočia.
  }
  const byDiff = (w: { word: string }): boolean => {
    // Poistka: „chameleón" nikdy nie je tajné slovo, ani keby sa vrátil do dát.
    if (normalizeChameleonWord(w.word) === 'chameleon') return false
    if (familyMode && !isFamilySafeText(w.word)) return false
    if (difficulty === 'mix') return true
    const d = difficultyForWord(w.word)
    return difficulty === 'lahke' ? d === 'lahka' : d === 'tazka'
  }
  const library = CHAMELEON_WORDS.filter((w) => byDiff(w) && !dealt.has(`c:${w.word}`)).map(
    (w) => ({ word: w.word, category: w.category, authorId: null as string | null }),
  )
  let pool = [...library, ...customs]
  if (pool.length === 0) {
    await supabase.from('dealt_words').delete().eq('game_id', gameId).like('word', 'c:%')
    pool = CHAMELEON_WORDS.filter(byDiff).map((w) => ({
      word: w.word,
      category: w.category,
      authorId: null as string | null,
    }))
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
  opts: { difficulty: ChameleonDifficulty; chameleonCount: number; familyMode?: boolean; clueSeconds?: number; voteSeconds?: number },
  prev: ChameleonState | null = null,
  sameRound = false,
): Promise<ChameleonState> {
  const counts = { ...(prev?.chameleonCounts ?? {}) }
  if (sameRound && prev) {
    // B15: anulované kolo (zrušenie hostiteľom / odchod chameleóna) sa
    // do rotácie nepočíta — chameleónom anulovaného kola sa počet
    // vráti o 1, inak by boli v rotácii znevýhodnení.
    for (const id of prev.chameleonIds) {
      counts[id] = Math.max(0, (counts[id] ?? 0) - 1)
    }
  }
  const familyMode = opts.familyMode ?? prev?.familyMode ?? false
  const picked = await pickChameleonWord(gameId, opts.difficulty, familyMode)
  // B3: autor vlastného slova nesmie byť chameleónom pre svoje slovo
  // (slovo pozná). Pri aspoň 3 hráčoch a najviac 2 chameleónoch
  // vždy zostane dosť kandidátov.
  const candidates = picked.authorId
    ? players.filter((p) => p.id !== picked.authorId)
    : players
  const chams = pickChameleons(
    candidates.length >= opts.chameleonCount ? candidates : players,
    counts,
    prev?.chameleonIds ?? [],
    opts.chameleonCount,
  )
  for (const c of chams) counts[c.id] = (counts[c.id] ?? 0) + 1
  // Verzia musí rásť monotónne aj pri štarte/odvete bez prev, inak
  // CAS zápisy ostatných klientov sedeli na starej verzii.
  const curVersion = prev?.version ?? (await fetchChameleonState(gameId))?.version ?? 0
  const state: ChameleonState = {
    version: curVersion + 1,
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
    correctVotes: { ...(prev?.correctVotes ?? {}) },
    clueSeconds: opts.clueSeconds ?? prev?.clueSeconds ?? 0,
    voteSeconds: opts.voteSeconds ?? prev?.voteSeconds ?? 0,
    difficulty: opts.difficulty,
    chameleonCount: opts.chameleonCount,
    familyMode,
    caughtIds: [],
    accusedId: null,
    guessResult: null,
    chameleonWon: null,
    lastPoints: {},
  }
  let startQ = supabase.from('games').update({ chameleon_state: state }).eq('id', gameId)
  if (curVersion > 0) startQ = startQ.eq('chameleon_state->>version', String(curVersion))
  const { data: startedRow, error } = await startQ.select('id').maybeSingle()
  if (error) {
    if (isMissingChameleonColumn(error)) throw new Error(CHAMELEON_MISSING_MIGRATION_MSG)
    throw new Error('Kolo sa nepodarilo rozdať.')
  }
  if (!startedRow) throw new Error('Stav hry sa medzitým zmenil — skús to znova.')
  return state
}

/** Pripočíta hráčovi body v Chameleónovi (players.total_points, ako v Hádaj slovo). */
async function addChameleonPoints(playerId: string, points: number): Promise<void> {
  await addPointsCas(playerId, points, false)
}

/** Body na konci kola (jednotný vzorec) — čistý výpočet bez zápisu:
 *  chameleóni +1 za každého oklamaného (ne-chameleón, čo v žiadnom
 *  hlasovaní kola nehlasoval za chameleóna), ale len keď chameleón
 *  kolo vyhrá; správni hlasujúci +1 vždy — aj keď väčšina obviní
 *  niekoho iného alebo chytený chameleón uhádne slovo (hlásenie
 *  Mischell 13. 12. 2026: označila chameleóna a nedostala bod). */
function chameleonRoundPoints(
  state: ChameleonState,
  players: Player[],
  chameleonWon: boolean,
  guessResult?: 'guessed' | 'missed' | null,
): Record<string, number> {
  const points: Record<string, number> = {}
  const chams = new Set(state.chameleonIds)
  if (chameleonWon) {
    const fooled = players.filter((p) => !chams.has(p.id) && !state.votedForChameleon[p.id])
    for (const id of state.chameleonIds) points[id] = fooled.length
    // Brožúra 14. 12. 2026 bod 4: chytený chameleón, ktorý uhádne slovo,
    // dostane aspoň +1, aj keď nikoho neoklamal.
    if (guessResult === 'guessed' && state.accusedId && chams.has(state.accusedId)) {
      points[state.accusedId] = Math.max(points[state.accusedId] ?? 0, 1)
    }
  }
  for (const p of players) {
    if (!chams.has(p.id) && state.votedForChameleon[p.id]) points[p.id] = 1
  }
  return points
}

/** Uzavretie kola: body + odhalenie + prípadné finále pri cieľovom skóre.
 *  Volá sa len z fáz 'accused' (po odpovedi) alebo 'voting' (obvinený
 *  nie je chameleón). B8: najprv sa CAS zápisom prepne fáza na 'reveal'
 *  a body pripíše len víťaz súbehu — predtým sa bodovalo pred prepnutím
 *  a poistka nefungovala (updateChameleon vracal current), takže súbežné
 *  volania (napr. dvaja hráči ťuknú Pokračovať) bodovali dvakrát. */
async function revealChameleonRound(
  game: Game,
  chameleonWon: boolean,
  guessResult: 'guessed' | 'missed' | null,
): Promise<ChameleonState | null> {
  const fresh = await fetchChameleonState(game.id)
  if (!fresh || (fresh.phase !== 'accused' && fresh.phase !== 'voting')) return fresh
  const players = await fetchPlayers(game.id)
  // Body aj prežité kolá sa počítajú vnútri mutácie z čerstvého stavu,
  // aby sedeli so stavom, ktorý CAS zápis skutočne prepne.
  let points: Record<string, number> = {}
  const claimed = await updateChameleon(game.id, (s) => {
    if (s.phase !== 'accused' && s.phase !== 'voting') return null
    points = chameleonRoundPoints(s, players, chameleonWon, guessResult)
    const correct = { ...(s.correctVotes ?? {}) }
    for (const p of players) if (!s.chameleonIds.includes(p.id) && s.votedForChameleon[p.id]) correct[p.id] = (correct[p.id] ?? 0) + 1
    s.correctVotes = correct
    const survived = { ...s.survivedRounds }
    for (const id of s.chameleonIds) {
      // B14: počíta sa aj uhádnutie slova po chytení — chytený chameleón,
      // ktorý slovo uhádol, kolo prežil rovnako ako neodhalený.
      const guessedAfterCaught = guessResult === 'guessed' && s.accusedId === id
      if (!s.caughtIds.includes(id) || guessedAfterCaught) {
        survived[id] = (survived[id] ?? 0) + 1
      }
    }
    s.survivedRounds = survived
    s.phase = 'reveal'
    s.chameleonWon = chameleonWon
    s.guessResult = guessResult
    s.lastPoints = points
    return s
  })
  if (!claimed) return fetchChameleonState(game.id)
  // Súbeh som vyhral ja — až teraz pripísať body hráčom.
  for (const [id, pts] of Object.entries(points)) {
    if (pts > 0) await addChameleonPoints(id, pts)
  }
  const target = game.target_score ?? null
  if (target != null) {
    const freshPlayers = await fetchPlayers(game.id)
    if (freshPlayers.some((p) => p.total_points >= target)) {
      await updateChameleon(game.id, (s) => {
        if (s.phase !== 'reveal') return null
        s.phase = 'finished'
        return s
      })
      await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    }
  }
  return claimed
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
    clueSeconds?: number
    voteSeconds?: number
    familyMode?: boolean
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  // Validácia (nočný test 13. 12. 2026): bez nej šlo cez API nastaviť
  // cieľ null/0/999 (hra by nikdy neskončila), neplatnú obtiažnosť
  // aj 5 chameleónov pri 4 hráčoch. UI posiela len platné hodnoty.
  if (opts.targetScore !== undefined && ![5, 10, 15, 20].includes(opts.targetScore as number)) {
    throw new Error('Cieľové skóre je 5, 10, 15 alebo 20.')
  }
  if (opts.difficulty !== undefined && !['lahke', 'mix', 'tazke'].includes(opts.difficulty)) {
    throw new Error('Obtiažnosť je ľahké, mix alebo ťažké.')
  }
  if (opts.chameleonCount !== undefined && ![1, 2].includes(opts.chameleonCount)) {
    throw new Error('Počet chameleónov je 1 alebo 2.')
  }
  if (opts.clueSeconds !== undefined && ![0, 20].includes(opts.clueSeconds)) throw new Error('Čas na nápovedu je bez limitu alebo 20 s.')
  if (opts.voteSeconds !== undefined && ![0, 30].includes(opts.voteSeconds)) throw new Error('Čas na hlasovanie je bez limitu alebo 30 s.')
  if (opts.targetScore !== undefined) {
    const { error } = await supabase
      .from('games')
      .update({ target_score: opts.targetScore })
      .eq('id', game.id)
    if (error) throw new Error('Nastavenia sa nepodarilo uložiť.')
  }
  if (opts.difficulty !== undefined || opts.chameleonCount !== undefined || opts.clueSeconds !== undefined || opts.voteSeconds !== undefined || opts.familyMode !== undefined) {
    const existing = parseChameleon(game.chameleon_state)
    // Klon: next.version++ nesmie prepísať existing.version, inak CAS
    // podmienka nižšie čaká novú verziu a zápis ticho neprejde (30. 12. 2026).
    const next = existing ? cloneChameleon(existing) : emptyChameleonState()
    if (opts.difficulty !== undefined) next.difficulty = opts.difficulty
    if (opts.chameleonCount !== undefined) next.chameleonCount = opts.chameleonCount
    if (opts.clueSeconds !== undefined) next.clueSeconds = opts.clueSeconds
    if (opts.voteSeconds !== undefined) next.voteSeconds = opts.voteSeconds
    if (opts.familyMode !== undefined) next.familyMode = opts.familyMode === true
    if (existing) next.version = existing.version + 1
    let settingsQ = supabase.from('games').update({ chameleon_state: next }).eq('id', game.id)
    if (existing) settingsQ = settingsQ.eq('chameleon_state->>version', String(existing.version))
    const { error } = await settingsQ
    if (error && !isMissingChameleonColumn(error)) {
      throw new Error('Nastavenia sa nepodarilo uložiť.')
    }
    // Chýbajúci stĺpec: nastavenia ostávajú len u hostiteľa; štart aj tak
    // zahlási migráciu zrozumiteľne.
  }
}

/** Bot do Chameleóna (Daniel 11. 12. 2026): keď chcú hrať iba dvaja,
 *  hostiteľ v lobby pridá tretieho bota. Bot je bežný hráč v tabuľke
 *  players (is_bot), jeho ťahy vykonáva hostiteľov telefón. */
export async function addChameleonBot(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Bota pridáva len hostiteľ.')
  if (game.mode !== 'chameleon') throw new Error('Bot je len pre Chameleóna.')
  if (game.status !== 'lobby') throw new Error('Bot sa pridáva pred štartom hry.')
  const players = await fetchPlayers(game.id)
  if (players.some((p) => p.is_bot)) throw new Error('Bot už pri stole je.')
  const { error } = await supabase.from('players').insert({
    game_id: game.id,
    name: 'Robo 🤖',
    token_hash: await hashToken(generateToken()),
    is_host: false,
    is_bot: true,
    active: true,
  })
  if (error) throw new Error('Bota sa nepodarilo pridať.')
}

export async function removeChameleonBot(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Bota odoberá len hostiteľ.')
  if (game.mode !== 'chameleon') throw new Error('Bot je len pre Chameleóna.')
  if (game.status !== 'lobby') throw new Error('Bot sa odoberá pred štartom hry.')
  const players = await fetchPlayers(game.id)
  const bot = players.find((p) => p.is_bot)
  if (!bot) return
  const { error } = await supabase.from('players').delete().eq('id', bot.id)
  if (error) throw new Error('Bota sa nepodarilo odobrať.')
}

const BOT_GENERIC_CLUES: Record<string, string[]> = {
  zviera: ['les', 'srsť', 'chvost', 'príroda', 'labky'],
  vec: ['dom', 'ruky', 'každý deň', 'vec', 'používanie'],
  jedlo: ['chuť', 'kuchyňa', 'tanier', 'hlad', 'recept'],
  miesto: ['cesta', 'ľudia', 'vonku', 'výlet', 'mapa'],
  osoba: ['človek', 'práca', 'meno', 'priateľ', 'život'],
}

function botCategoryWord(state: ChameleonState, excludeSecret: boolean): string {
  const pool = CHAMELEON_WORDS.filter(
    (w) =>
      w.category === state.category &&
      normalizeChameleonWord(w.word) !== 'chameleon' &&
      (!excludeSecret || normalizeChameleonWord(w.word) !== normalizeChameleonWord(state.word)),
  )
  return pool.length > 0 ? pickRandom(pool).word : 'niečo'
}

/** Jeden ťah bota — volá hostiteľov klient s oneskorením. Vráti true,
 *  ak bot niečo urobil. Bezpečné volať opakovane (stav sa kontroluje). */
export async function chameleonBotTurn(code: string, token: string): Promise<boolean> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host || game.mode !== 'chameleon' || game.status !== 'playing') return false
  const players = await fetchPlayers(game.id)
  if (players.length < 3) return false
  const bot = players.find((p) => p.is_bot)
  if (!bot) return false
  const state = await fetchChameleonState(game.id)
  if (!state) return false
  // Nápoveda: bot je na rade v kole nápoved.
  if (state.phase === 'clues' && state.clueOrder[state.clueIdx] === bot.id) {
    const isCham = state.chameleonIds.includes(bot.id)
    const clue = isCham
      ? pickRandom(BOT_GENERIC_CLUES[chameleonCategoryParent(state.category) ?? ''] ?? ['niečo'])
      : botCategoryWord(state, true)
    const updated = await updateChameleon(game.id, (s) => {
      if (s.phase !== 'clues' || s.clueOrder[s.clueIdx] !== bot.id) return null
      s.botClues = [...(s.botClues ?? []), { name: bot.name, word: clue, clueRound: s.clueRound }]
      s.clueIdx += 1
      if (s.clueIdx >= s.clueOrder.length) {
        s.phase = 'voting'
        s.votes = {}
      }
      return s
    })
    return !!updated
  }
  // Hlasovanie: bot hlasuje náhodne za iného hráča (nie za seba/chyteného).
  if (
    state.phase === 'voting' &&
    !state.votes[bot.id] &&
    !state.caughtIds.includes(bot.id)
  ) {
    const targets = players.filter((p) => p.id !== bot.id && !state.caughtIds.includes(p.id))
    if (targets.length === 0) return false
    const target = pickRandom(targets)
    const updated = await updateChameleon(game.id, (s) => {
      if (s.phase !== 'voting' || s.votes[bot.id]) return null
      s.votes = { ...s.votes, [bot.id]: target.id }
      return s
    })
    if (!updated) return false
    await resolveChameleonVoting(game)
    return true
  }
  // Chytený bot-chameleón háda slovo z kategórie.
  if (state.phase === 'accused' && state.accusedId === bot.id && state.guessResult === null) {
    const guess = botCategoryWord(state, false)
    const correct = normalizeChameleonWord(guess) === normalizeChameleonWord(state.word)
    const updated = await updateChameleon(game.id, (s) => {
      if (s.phase !== 'accused' || s.accusedId !== bot.id || s.guessResult !== null) return null
      s.guessResult = correct ? 'guessed' : 'missed'
      return s
    })
    return !!updated
  }
  return false
}

/** Posun poradia nápoved (ktokoľvek, s potvrdením na klientovi — F2 A).
 *  Po poslednej nápovede sa ide rovno hlasovať. */
export async function nextChameleonClue(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'chameleon') throw new Error('Toto nie je režim Chameleón.')
  await assertEnoughPlayers(game)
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
  await assertEnoughPlayers(game)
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
  await assertEnoughPlayers(game)
  const state = await fetchChameleonState(game.id)
  if (!state || state.phase !== 'voting') throw new Error('Hlasovanie práve nebeží.')
  if (targetId === me.id) throw new Error('Za seba sa hlasovať nedá.')
  if (state.caughtIds.includes(me.id)) throw new Error('Chytený chameleón už nehlasuje.')
  if (state.votes[me.id]) throw new Error('Už si hlasoval.')
  if (state.caughtIds.includes(targetId)) throw new Error('Za chyteného chameleóna sa už nehlasuje.')
  const players = await fetchPlayers(game.id)
  if (!players.some((p) => p.id === targetId)) throw new Error('Tento hráč už v hre nie je.')
  // Kontroly aj vnútri CAS mutácie: tie vyššie bežia na snapshot spred
  // zápisu — súbežný druhý hlas by prvý prepísal a hlas na medzitým
  // chyteného hráča by prešiel.
  const updated = await updateChameleon(game.id, (s) => {
    if (s.phase !== 'voting') return null
    if (s.votes[me.id]) return null
    if (s.caughtIds.includes(me.id) || s.caughtIds.includes(targetId)) return null
    s.votes = { ...s.votes, [me.id]: targetId }
    return s
  })
  if (!updated) throw new Error('Hlas sa nepodarilo odovzdať.')
  await resolveChameleonVoting(game)
}

/** Vyhodnotenie hlasovania, keď odhlasovali všetci: remíza → druhé kolo
 *  nápoved + nové hlasovanie (R5 A); inak obvinenie. */
async function resolveChameleonVoting(game: Game): Promise<void> {
  const players = await fetchPlayers(game.id)
  // Tally sa počíta vnútri CAS mutácie z čerstvých hlasov: snapshot spred
  // zápisu mohol byť zastaraný (oneskorený retry po novom hlasovaní
  // resetoval hlasy alebo obvinil podľa starého výsledku).
  let outcome: { accusedId: string; votedFor: Record<string, boolean> } | null = null
  const updated = await updateChameleon(game.id, (s) => {
    outcome = null
    if (s.phase !== 'voting') return null
    const active = new Set(players.map((p) => p.id))
    const voters = players.filter((p) => !s.caughtIds.includes(p.id))
    const votes = Object.entries(s.votes).filter(
      ([v, t]) => active.has(v) && active.has(t) && !s.caughtIds.includes(t),
    )
    if (votes.length < voters.length) return null
    const tally = new Map<string, number>()
    for (const [, t] of votes) tally.set(t, (tally.get(t) ?? 0) + 1)
    const max = Math.max(...tally.values())
    const top = [...tally.entries()].filter(([, n]) => n === max).map(([id]) => id)
    const votedFor = { ...s.votedForChameleon }
    for (const [v, t] of votes) if (s.chameleonIds.includes(t)) votedFor[v] = true
    if (top.length > 1 && s.clueRound === 1) {
      s.clueRound = 2
      s.clueOrder = shuffle(players.map((p) => p.id))
      s.clueIdx = 0
      s.phase = 'clues'
      s.votes = {}
      s.votedForChameleon = votedFor
      return s
    }
    // Druhá remíza po sebe — náhodný obvinený spomedzi remizujúcich.
    outcome = { accusedId: top.length > 1 ? pickRandom(top) : top[0], votedFor }
    return null
  })
  if (updated || !outcome) return
  const { accusedId, votedFor } = outcome as { accusedId: string; votedFor: Record<string, boolean> }
  await accuseChameleon(game, accusedId, votedFor)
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
  await assertEnoughPlayers(game)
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
  await assertEnoughPlayers(game)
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
  await assertEnoughPlayers(game)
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
  // Bez ľudí sa hra vymaže (aj s botom); hostiteľom je vždy človek.
  if (await transferHostAfterLeave(game, remaining, player.is_host)) return
  if (game.status !== 'playing') return
  const state = await fetchChameleonState(game.id)
  if (!state) return
  if (remaining.length < 3) {
    // Pod minimom sa hra neukončí — pozastaví sa a čaká na návrat
    // hráča (13. 12. 2026). Kolo (slovo, chameleóni, obvinený) ostáva
    // zachované; odchádzajúci vypadne len z poradia nápoved a hlasov,
    // aby po návrate mohol hlasovať znova. Hostiteľ môže hru ukončiť.
    await freezeGameTimer(game)
    await updateChameleon(game.id, (s) => {
      const removedIdx = s.clueOrder.indexOf(player.id)
      s.clueOrder = s.clueOrder.filter((id) => id !== player.id)
      if (removedIdx >= 0 && removedIdx < s.clueIdx) s.clueIdx -= 1
      if (s.clueIdx >= s.clueOrder.length) s.clueIdx = Math.max(0, s.clueOrder.length - 1)
      for (const [voter, target] of Object.entries(s.votes)) {
        if (voter === player.id || target === player.id) delete s.votes[voter]
      }
      return s
    }).catch(() => null)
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

/** Odsekne bežnú príponu variantu: windsurfing → windsurf,
 *  surfovanie → surf, windsurfer → windsurf. Krátky základ
 *  (pud z pudingu) sa neodsekáva. */
// Základy, pri ktorých je anglická prípona -ing/-er/-arka bežný
// variant (windsurfing = windsurf). Pri slovenských slovách sa
// neodsekáva — ložiskoing ≠ ložisko (test 13. 12. 2026).
const KRESLI_ING_BASES = new Set([
  'windsurf', 'surf', 'skateboard', 'snowboard', 'paddleboard',
  'kitesurf', 'bodyboard', 'longboard', 'roller', 'jogging',
  'shopping', 'camping', 'rafting', 'kayak', 'boulder',
])

function kresliVariantBase(w: string): string {
  for (const suf of ['ovanie', 'ovania', 'ovaniu']) {
    if (w.endsWith(suf)) {
      const base = w.slice(0, -suf.length)
      if (KRESLI_ING_BASES.has(base)) return base
    }
  }
  for (const suf of ['ing', 'arka', 'er']) {
    if (w.endsWith(suf)) {
      const base = w.slice(0, -suf.length)
      if (KRESLI_ING_BASES.has(base)) return base
    }
  }
  return w
}

/**
 * Sedí tip na tajné slovo Čmáranice? Okrem presnej zhody (bez
 * diakritiky/medzier) uznáva aj bežné varianty s príponou
 * (windsurfing = windsurf — Daniel 13. 12. 2026, tip mu neuznalo),
 * gramatické tvary, synonymá/zdrobneniny (kačka = kačica, ako
 * v Čo je to?) a drobný preklep. Samotná časť zloženého slova
 * nestačí (surf ≠ windsurf).
 */
export function kresliGuessMatches(guess: string, word: string): boolean {
  const g = normalizeKresliGuess(guess)
  const c = normalizeKresliGuess(word)
  if (!g || !c) return false
  if (g === c) return true
  if (kresliVariantBase(g) === kresliVariantBase(c)) return true
  // Gramatický tvar len pri dlhších slovách a dlhom kmene —
  // rýľy ≠ rýľ, uchá ≠ ucháň (test 13. 12. 2026).
  if (
    obrazokStem(g).length >= 4 &&
    obrazokStem(g) === obrazokStem(c)
  ) return true
  if (obrazokVariantMatch(g, c)) return true
  const tol = c.length <= 5 ? 0 : c.length <= 9 ? 1 : 2
  return (
    tol > 0 &&
    g[0] === c[0] &&
    Math.abs(g.length - c.length) <= tol &&
    levenshtein(g, c) <= tol
  )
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
    familyMode: false,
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
  const lengthHintOn = state.hintLevel === 'category' || state.hintLevel === 'letters'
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
    drawerId: state.drawerId,
    isDrawer,
    canGuess: state.phase === 'drawing' && kresliCanGuess(state, me.id),
    roundSeconds: state.roundSeconds,
    difficulty: state.difficulty,
    hintLevel: state.hintLevel,
    teamsEnabled: state.teamsEnabled,
    familyMode: !!state.familyMode,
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
      state.word && (isDrawer || revealed || lengthHintOn)
        ? [...state.word.replace(/\s/g, '')].length
        : null,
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
      funnyVotes: (g.funnyVotes ?? []).length,
      myFunnyVote: (g.funnyVotes ?? []).includes(me.id),
      heartVotes: (g.heartVotes ?? []).length,
      myHeartVote: (g.heartVotes ?? []).includes(me.id),
      canVoteFunny: g.drawerId !== me.id,
    })),
    strokesMissing: !!(
      (isDrawer || me.is_host) &&
      revealed &&
      lastGallery &&
      lastGallery.round === state.round &&
      lastGallery.strokes === null
    ),
    // Živé ťahy len počas kreslenia a len z aktuálneho kola —
    // v picking by prezradili plátno pred štartom, v reveal už
    // kresbu nesie galéria. Kresliacemu sa neposielajú (má vlastné
    // plátno), šetrí to polling.
    liveStrokes:
      state.phase === 'drawing' &&
      !isDrawer &&
      state.liveStrokes &&
      state.liveStrokes.roundSeq === (state.roundSeq ?? 0)
        ? state.liveStrokes.strokes
        : null,
    liveStrokesUpdatedAt:
      state.phase === 'drawing' &&
      !isDrawer &&
      state.liveStrokes &&
      state.liveStrokes.roundSeq === (state.roundSeq ?? 0)
        ? state.liveStrokes.updatedAt
        : null,
    liveStrokesSeq:
      state.phase === 'drawing' &&
      !isDrawer &&
      state.liveStrokes &&
      state.liveStrokes.roundSeq === (state.roundSeq ?? 0)
        ? (state.liveStrokes.seq ?? 0)
        : null,
    liveStrokesEpoch:
      state.phase === 'drawing' &&
      !isDrawer &&
      state.liveStrokes &&
      state.liveStrokes.roundSeq === (state.roundSeq ?? 0)
        ? (state.liveStrokes.epoch ?? 0)
        : null,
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
  familyMode = false,
): Promise<KresliChoice[]> {
  const dealt = await fetchDealtSet(gameId)
  const shift = difficulty === 'lahke' ? -1 : difficulty === 'tazke' ? 1 : 0
  const used = new Set<string>()
  const choices: KresliChoice[] = []

  // Vlastné slová partie (max. jedno v ponuke, na pozícii podľa náročnosti).
  let customChoice: KresliChoice | null = null
  // Rodinný režim: vlastné slová partie sa nepoužijú (nevieme ich overiť).
  try {
    if (familyMode) throw new Error('family')
    const { data } = await supabase
      .from('custom_words')
      .select('word, category, added_by')
      .eq('game_id', gameId)
    const customs = ((data ?? []) as { word: string; category?: string | null; added_by: string | null }[]).filter(
      (r) =>
        r.category &&
        chameleonCategoryParent(r.category) !== 'osoba' &&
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
    const familyOk = (w: { word: string }) => !familyMode || isFamilySafeText(w.word)
    let pool = KRESLI_WORDS.filter(
      (w) => familyOk(w) && kresliWordDifficulty(w) === want && !dealt.has(`k:${w.word}`) && !used.has(w.word),
    )
    if (pool.length === 0) {
      pool = KRESLI_WORDS.filter(
        (w) => familyOk(w) && kresliWordDifficulty(w) === want && !used.has(w.word),
      )
    }
    if (pool.length === 0) pool = KRESLI_WORDS.filter((w) => familyOk(w) && !used.has(w.word))
    const picked = pickRandom(pool)
    used.add(picked.word)
    choices.push({ word: picked.word, category: picked.category, points })
  }
  return choices
}

/** Výber kresliaceho: postupné striedanie všetkých hráčov v poradí
 *  pripojenia (Daniel 23. 12. 2026) — bez ohľadu na body aj na to,
 *  koľkokrát už kto kreslil. V tímoch sa striedajú tímy (F8) a v rámci
 *  tímu hráči postupne; v rozhodujúcom kole len remizujúci (F9 C),
 *  tiež postupne. players prichádzajú zoradení podľa created_at. */
export function pickKresliDrawer(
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
  // Kotva = posledný kresliaci z tohto okruhu (pri tímoch z tohto tímu,
  // pri remíze z remizujúcich); ďalší v poradí kreslí teraz. Pri
  // anulovanom kole / odchode kresliaceho je kotvou on, takže poradie
  // pokračuje hráčom za ním a nikto sa nepreskočí ani neopakuje.
  const poolIds = new Set(pool.map((p) => p.id))
  let anchorId: string | null =
    state.prevDrawerId && poolIds.has(state.prevDrawerId) ? state.prevDrawerId : null
  if (!anchorId) {
    for (let i = state.gallery.length - 1; i >= 0; i--) {
      if (poolIds.has(state.gallery[i].drawerId)) {
        anchorId = state.gallery[i].drawerId
        break
      }
    }
  }
  if (!anchorId) return pool[0]
  const idx = pool.findIndex((p) => p.id === anchorId)
  return pool[(idx + 1) % pool.length]
}

/** Rozdá nové kolo Čmáranice: kresliaci rotáciou + ponuka troch slov.
 *  prev = predchádzajúci stav (nastavenia, galéria, štatistiky);
 *  sameRound pri anulovaní/odchode kresliaceho číslo kola nemení. */
async function startKresliRound(
  game: Game,
  players: Player[],
  prev: KresliState,
  opts: { decisive?: boolean; tiedIds?: string[]; sameRound?: boolean; introDelayMs?: number } = {},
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
  state.choices = await generateKresliChoices(game.id, drawer.id, state.difficulty, !!state.familyMode)
  state.word = null
  state.category = null
  state.points = 0
  state.pickEndsAt = new Date(Date.now() + (opts.introDelayMs ?? 0) + 15000).toISOString()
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
  const { data: startedRow, error } = await supabase
    .from('games')
    .update({ kresli_state: state })
    .eq('id', game.id)
    .eq('kresli_state->>version', String(prev.version))
    .select('id')
    .maybeSingle()
  if (error) {
    if (isMissingKresliColumn(error)) throw new Error(KRESLI_MISSING_MIGRATION_MSG)
    throw new Error('Kolo sa nepodarilo rozdať.')
  }
  if (!startedRow) throw new Error('Stav hry sa medzitým zmenil — skús to znova.')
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
    familyMode?: boolean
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
  // Klon: next.version++ nesmie prepísať prevKresli.version (CAS nižšie).
  const parsedKresli = parseKresli(game.kresli_state)
  const next = parsedKresli ? cloneKresli(parsedKresli) : emptyKresliState()
  if (opts.roundSeconds !== undefined) {
    if (![45, 60, 90].includes(opts.roundSeconds)) throw new Error('Čas kola je 45, 60 alebo 90 sekúnd.')
    next.roundSeconds = opts.roundSeconds
  }
  // Validácia (nočný test 13. 12. 2026): neplatná obtiažnosť/nápoveda
  // sa cez API uložila a lobby ju potom nevedela zobraziť.
  if (opts.difficulty !== undefined) {
    if (!['lahke', 'mix', 'tazke'].includes(opts.difficulty)) {
      throw new Error('Obtiažnosť je ľahké, mix alebo ťažké.')
    }
    next.difficulty = opts.difficulty
  }
  if (opts.hintLevel !== undefined) {
    if (!['none', 'categoryOnly', 'category', 'letters'].includes(opts.hintLevel)) {
      throw new Error('Nápoveda je žiadna, iba kategória, kategória + písmená alebo + prvé písmeno.')
    }
    next.hintLevel = opts.hintLevel
  }
  if (opts.teamsEnabled !== undefined) next.teamsEnabled = opts.teamsEnabled === true
  if (opts.familyMode !== undefined) next.familyMode = opts.familyMode === true
  const prevKresli = parseKresli(game.kresli_state)
  next.version = (prevKresli?.version ?? 0) + 1
  let kresliSettingsQ = supabase.from('games').update({ kresli_state: next }).eq('id', game.id)
  if (prevKresli) kresliSettingsQ = kresliSettingsQ.eq('kresli_state->>version', String(prevKresli.version))
  const { error } = await kresliSettingsQ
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
  const now = Date.now()
  // Slovo sa berie z čerstvého stavu vnútri CAS mutácie — starý výber
  // nesmie nastaviť slovo z predchádzajúceho kola do nového.
  let pickedWord: string | null = null
  const { changed } = await updateKresli(game.id, (s) => {
    pickedWord = null
    if (s.phase !== 'picking' || !s.choices) return null
    const choice = s.choices[Math.min(2, Math.max(0, index))]
    if (!choice) return null
    pickedWord = choice.word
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
  if (changed && pickedWord) {
    await supabase
      .from('dealt_words')
      .upsert(
        { game_id: game.id, word: `k:${(pickedWord as string).toLowerCase()}`, round: 1 },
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
  await assertEnoughPlayers(game)
  const state = await fetchKresliState(game.id)
  if (!state || state.phase !== 'picking') throw new Error('Slovo sa práve nevyberá.')
  if (state.drawerId !== me.id) throw new Error('Slovo vyberá kresliaci.')
  const ok = await applyKresliPick(game, index)
  if (!ok) throw new Error('Výber slova sa nepodaril — skús to znova.')
}

/** Uzavretie kola: body (R6 B), galéria, štatistiky, finále pri cieli
 *  alebo rozhodujúce kolo pri remíze (F9 C). Boduje len prvé volanie —
 *  prechod fázy je verziou strážený. */
/** Uzavretie kola v rámci CAS mutácie (fáza, galéria, štatistiky,
 *  tímové body); vráti body na pripísanie po úspešnom zápise. */
function closeKresliRound(
  s: KresliState,
  winnerId: string | null,
  seconds: number | null,
): Record<string, number> {
  const points: Record<string, number> = {}
  if (winnerId && s.drawerId) {
    points[winnerId] = s.points
    points[s.drawerId] = (points[s.drawerId] ?? 0) + 1
  }
  s.phase = 'reveal'
  s.winnerId = winnerId
  s.lastPoints = points
  s.lastSeconds = seconds
  s.gallery = [
    ...s.gallery,
    {
      round: s.round,
      word: s.word ?? '',
      category: s.category ?? '',
      drawerId: s.drawerId ?? '',
      winnerId,
      points: s.points,
      seconds,
      strokes: null,
    },
  ].slice(-24)
  if (winnerId && seconds != null && s.drawerId) {
    if (!s.fastest || seconds < s.fastest.seconds) {
      s.fastest = { playerId: winnerId, seconds, word: s.word ?? '' }
    }
    s.drawerWins = { ...s.drawerWins, [s.drawerId]: (s.drawerWins[s.drawerId] ?? 0) + 1 }
  }
  if (winnerId && s.teamsEnabled && s.drawerId && s.teamOf[s.drawerId] != null) {
    const t = s.teamOf[s.drawerId]
    const scores: [number, number] = [...s.teamScores]
    scores[t] += s.points + 1
    s.teamScores = scores
  }
  return points
}

/** Po uzavretí kola: pripísať body a vyhodnotiť finále / rozhodujúce
 *  kolo pri remíze (F9 C). */
async function afterKresliRound(
  game: Game,
  after: KresliState,
  points: Record<string, number>,
): Promise<void> {
  for (const [id, pts] of Object.entries(points)) {
    if (pts > 0) await addGuessPoints(id, pts)
  }
  const target = game.target_score ?? 10
  if (after.teamsEnabled && Object.keys(after.teamOf).length > 0) {
    const [a, b] = after.teamScores
    if (Math.max(a, b) >= target) {
      if (a === b) {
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
    return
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
}

async function endKresliRound(game: Game, winnerId: string | null): Promise<boolean> {
  let points: Record<string, number> = {}
  const { state: after, changed } = await updateKresli(game.id, (s) => {
    points = {}
    if (s.phase !== 'drawing' || !s.word || !s.drawerId) return null
    const seconds =
      winnerId && s.startedAt
        ? Math.max(0, Math.round((Date.now() - Date.parse(s.startedAt)) / 1000))
        : null
    points = closeKresliRound(s, winnerId, seconds)
    return s
  })
  if (!changed || !after) return false
  await afterKresliRound(game, after, points)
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
  await assertEnoughPlayers(game)
  await expireKresliIfNeeded(game)
  const clean = guess.trim().replace(/\s+/g, ' ')
  if (clean.length < 2) throw new Error('Napíš svoj tip.')
  if (clean.length > 40) throw new Error('Tip je príliš dlhý.')
  // Validácia (fáza, kresliaci, oprávnenie, lockout, čas) aj zápis
  // v jednej CAS mutácii: kontroly na snapshot pred zápisom obišli
  // 5 s lockout súbežnými tipmi a správny tip po nesprávnom prešiel.
  let outcome: 'correct' | 'wrong' | null = null
  let points: Record<string, number> = {}
  const { state: after, changed } = await updateKresli(game.id, (s) => {
    outcome = null
    points = {}
    if (s.phase !== 'drawing' || !s.word) return null
    if (s.endsAt && Date.now() > Date.parse(s.endsAt)) return null
    if (s.drawerId === me.id) throw new Error('Kresliaci neháda — kresli!')
    if (!kresliCanGuess(s, me.id)) {
      throw new Error(
        s.decisive
          ? 'Rozhodujúce kolo hádajú len remizujúci.'
          : 'Toto kolo háda len tím kresliaceho.',
      )
    }
    const lockUntil = s.lockouts[me.id]
    if (lockUntil && Date.parse(lockUntil) > Date.now()) {
      const left = Math.ceil((Date.parse(lockUntil) - Date.now()) / 1000)
      throw new Error(`Po nesprávnom tipe počkaj ešte ${left} s.`)
    }
    if (kresliGuessMatches(clean, s.word)) {
      const seconds = s.startedAt
        ? Math.max(0, Math.round((Date.now() - Date.parse(s.startedAt)) / 1000))
        : null
      points = closeKresliRound(s, me.id, seconds)
      outcome = 'correct'
      return s
    }
    s.lockouts = { ...s.lockouts, [me.id]: new Date(Date.now() + 5000).toISOString() }
    s.guesses = [...s.guesses, { playerId: me.id, text: clean, at: new Date().toISOString() }].slice(-30)
    outcome = 'wrong'
    return s
  })
  if (!changed || !outcome) throw new Error('Kolo práve nebeží.')
  if (outcome === 'correct' && after) await afterKresliRound(game, after, points)
  return outcome
}

/** Lenivé uzavretie: výber slova po 15 s → stredné; kolo po čase →
 *  odhalenie bez bodov. Volá sa z getState (polling) aj z akcií. */
async function expireKresliIfNeeded(game: Game): Promise<boolean> {
  const state = await fetchKresliState(game.id)
  if (!state) return false
  // Pozastavená hra pod minimom sa časom neposúva.
  if ((await fetchPlayers(game.id)).length < 2) return false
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

/** Živé ťahy majú vlastnú malú D1 tabuľku kresli_live (jeden riadok
 *  na hru). Predtým sa každých ~50–80 ms prepisoval celý JSON stav
 *  hry vrátane galérie a zvyšovala sa verzia stavu, takže tipy
 *  hráčov narážali na CAS konflikty a zápis bol zbytočne ťažký.
 *  Tabuľka sa vytvorí lenivo pri prvom použití v isolate; ak sa to
 *  nepodarí, ostáva stará cesta cez kresli_state.liveStrokes. */
let kresliLiveTableReady: Promise<boolean> | null = null
function ensureKresliLiveTable(db: {
  prepare: (sql: string) => { run: () => Promise<unknown> }
}): Promise<boolean> {
  if (!kresliLiveTableReady) {
    kresliLiveTableReady = (async () => {
      try {
        await db.prepare(
          `CREATE TABLE IF NOT EXISTS kresli_live (
             game_id TEXT PRIMARY KEY,
             round_seq INTEGER,
             seq INTEGER,
             epoch INTEGER,
             strokes TEXT,
             updated_at TEXT
           )`,
        ).run()
        return true
      } catch {
        kresliLiveTableReady = null
        return false
      }
    })()
  }
  return kresliLiveTableReady
}

/** Riadok kresli_live pre snapshot vo view hry; null mimo D1,
 *  pri chýbajúcej tabuľke aj pri akejkoľvek chybe (view potom
 *  použije starý liveStrokes z kresli_state, ak tam je). */
async function fetchKresliLiveRow(
  gameId: string,
): Promise<NonNullable<KresliState['liveStrokes']> | null> {
  const db = envBinding('DB')
  if (!db || typeof db.prepare !== 'function') return null
  try {
    if (!(await ensureKresliLiveTable(db))) return null
    const row = await db.prepare(
      `SELECT round_seq, seq, epoch, strokes, updated_at
         FROM kresli_live WHERE game_id = ? LIMIT 1`,
    ).bind(gameId).first()
    if (!row || typeof row.strokes !== 'string') return null
    return {
      roundSeq: typeof row.round_seq === 'number' ? row.round_seq : 0,
      strokes: JSON.parse(row.strokes) as KresliStroke[],
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : '',
      seq: typeof row.seq === 'number' ? row.seq : 0,
      epoch: typeof row.epoch === 'number' ? row.epoch : 0,
    }
  } catch {
    return null
  }
}

/** Ľahká autentifikácia pre živé ťahy. Na Cloudflare jeden D1 dotaz
 *  spojí hru aj hráča podľa tokenu a vytiahne len polia, ktoré živý
 *  kanál potrebuje (fáza, kresliaci, kolo, verzia) plus riadok
 *  kresli_live — nie celý kresli_state s galériou predošlých kôl.
 *  Mimo D1 dva paralelné dotazy. */
async function loadKresliLive(
  code: string,
  token: string,
): Promise<{ gameId: string; playerId: string; state: KresliState | null; paused: boolean } | null> {
  if (!isValidGameCode(code) || typeof token !== 'string' || !token) return null
  const tokenHash = await hashToken(token)
  const db = envBinding('DB')
  if (db && typeof db.prepare === 'function') {
    try {
      const tableReady = await ensureKresliLiveTable(db)
      const row = await db.prepare(
        `SELECT g.id AS game_id, p.id AS player_id,
                json_extract(g.data, '$.kresli_state.phase') AS phase,
                json_extract(g.data, '$.kresli_state.drawerId') AS drawer_id,
                json_extract(g.data, '$.kresli_state.roundSeq') AS round_seq,
                json_extract(g.data, '$.kresli_state.version') AS version,
                json_extract(g.data, '$.kresli_state.liveStrokes') AS legacy_live,
                json_extract(g.data, '$.asociacie_state.pause.at') AS pause_at
                ${tableReady
                  ? `, kl.round_seq AS kl_round, kl.seq AS kl_seq,
                     kl.epoch AS kl_epoch, kl.strokes AS kl_strokes,
                     kl.updated_at AS kl_updated`
                  : ''}
           FROM games g
           JOIN players p
             ON p.game_id = g.id AND p.token_hash = ? AND p.active = 1
           ${tableReady ? 'LEFT JOIN kresli_live kl ON kl.game_id = g.id' : ''}
          WHERE g.code = ? AND g.mode = 'kresli'
          LIMIT 1`,
      ).bind(tokenHash, normalizeCode(code)).first()
      if (!row) return null
      let state: KresliState | null = null
      if (typeof row.phase === 'string' && typeof row.version === 'number') {
        const roundSeq = typeof row.round_seq === 'number' ? row.round_seq : 0
        let liveStrokes: KresliState['liveStrokes']
        if (tableReady && row.kl_round === roundSeq && typeof row.kl_strokes === 'string') {
          liveStrokes = {
            roundSeq,
            strokes: JSON.parse(row.kl_strokes) as KresliStroke[],
            updatedAt: typeof row.kl_updated === 'string' ? row.kl_updated : '',
            seq: typeof row.kl_seq === 'number' ? row.kl_seq : 0,
            epoch: typeof row.kl_epoch === 'number' ? row.kl_epoch : 0,
          }
        } else if (row.legacy_live) {
          liveStrokes = (typeof row.legacy_live === 'string'
            ? JSON.parse(row.legacy_live)
            : row.legacy_live) as KresliState['liveStrokes']
        }
        state = {
          phase: row.phase,
          drawerId: typeof row.drawer_id === 'string' ? row.drawer_id : null,
          roundSeq,
          version: row.version,
          liveStrokes,
        } as KresliState
      }
      return {
        gameId: String(row.game_id),
        playerId: String(row.player_id),
        state,
        paused: typeof row.pause_at === 'string',
      }
    } catch {
      // D1 fast-path nesmie pokaziť hru — nižšie všeobecná cesta.
    }
  }
  const [gameRes, playerRes] = await Promise.all([
    supabase.from('games').select('id, mode, kresli_state, asociacie_state').eq('code', normalizeCode(code)).maybeSingle(),
    supabase.from('players').select('id, game_id').eq('token_hash', tokenHash).eq('active', true).maybeSingle(),
  ])
  const game = gameRes.data as { id: string; mode: string; kresli_state: unknown; asociacie_state: unknown } | null
  const player = playerRes.data as { id: string; game_id: string } | null
  if (!game || game.mode !== 'kresli' || !player || player.game_id !== game.id) return null
  return { gameId: game.id, playerId: player.id, state: parseKresli(game.kresli_state), paused: !!pauseOf(game as Game) }
}

interface KresliLiveSegment extends KresliStroke {
  /** Index ťahu na plátne. */
  i: number
  /** Index prvého bodu segmentu; pri predĺžení ťahu je to predošlý
   *  bod (prekrytie), aby sa čiara dala dokresliť bez medzery. */
  from: number
}

interface KresliLiveDeltaPayload {
  reset?: boolean
  epoch?: number | null
  baseCounts?: number[]
  segments?: KresliLiveSegment[]
  strokes?: KresliStroke[]
}

function kresliPointCounts(strokes: KresliStroke[]): number[] {
  return strokes.map((st) => Math.floor(st.p.length / 2))
}

function validKresliCounts(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length > 300) return null
  const out: number[] = []
  let total = 0
  for (const n of value) {
    if (!Number.isInteger(n) || n < 0 || n > 2500) return null
    total += n
    if (total > 2500) return null
    out.push(n)
  }
  return out
}

function sameKresliCounts(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((n, i) => n === b[i])
}

/** Aplikuje delta segmenty na aktuálne plátno. Vráti null pri
 *  nesúlade základu — klient vtedy pošle celé plátno ako reset. */
function applyKresliLiveDelta(
  current: KresliStroke[],
  payload: KresliLiveDeltaPayload,
): KresliStroke[] | null {
  const baseCounts = validKresliCounts(payload.baseCounts)
  if (!baseCounts || !sameKresliCounts(baseCounts, kresliPointCounts(current))) {
    return null
  }
  if (!Array.isArray(payload.segments) || payload.segments.length > 64) return null
  const next = current.map((st) => ({ c: st.c, w: st.w, p: [...st.p] }))
  let totalPoints = kresliPointCounts(next).reduce((sum, n) => sum + n, 0)
  for (const raw of payload.segments) {
    if (!raw || !Number.isInteger(raw.i) || !Number.isInteger(raw.from)) return null
    if (raw.i < 0 || raw.i > next.length || next.length > 300) return null
    const clean = sanitizeKresliStrokes([raw])[0]
    if (!clean) return null
    if (raw.i === next.length) {
      if (raw.from !== 0 || next.length >= 300) return null
      totalPoints += Math.floor(clean.p.length / 2)
      if (totalPoints > 2500) return null
      next.push(clean)
      continue
    }
    const target = next[raw.i]
    const targetPoints = Math.floor(target.p.length / 2)
    // Predĺžiť sa smie len posledný známy bod; farba/hrúbka musia sedieť.
    if (
      raw.from !== Math.max(0, targetPoints - 1) ||
      clean.c !== target.c ||
      clean.w !== target.w ||
      clean.p.length < 4 ||
      clean.p[0] !== target.p[target.p.length - 2] ||
      clean.p[1] !== target.p[target.p.length - 1]
    ) {
      return null
    }
    const added = Math.floor(clean.p.length / 2) - 1
    totalPoints += added
    if (totalPoints > 2500) return null
    target.p.push(...clean.p.slice(2))
  }
  return next
}

/** Zapíše liveStrokes bez ďalšieho čítania celého stavu. Na D1 ide
 *  zápis do malej tabuľky kresli_live; podmienka EXISTS v tom istom
 *  príkaze stráži, že kolo medzitým neskončilo a kresliaci sa
 *  nezmenil, a verzia herného stavu sa už kvôli ťahom nezvyšuje.
 *  Záloha: JSON cesta liveStrokes + CAS verzia v riadku hry. */
async function writeKresliLive(
  live: { gameId: string; state: KresliState },
  nextLive: NonNullable<KresliState['liveStrokes']>,
): Promise<boolean> {
  const version = live.state.version
  const db = envBinding('DB')
  if (db && typeof db.prepare === 'function') {
    try {
      if (await ensureKresliLiveTable(db)) {
        const updated = await db.prepare(
          `INSERT INTO kresli_live
             (game_id, round_seq, seq, epoch, strokes, updated_at)
           SELECT ?, ?, ?, ?, ?, ?
            WHERE EXISTS (
              SELECT 1 FROM games
               WHERE id = ?
                 AND json_extract(data, '$.kresli_state.phase') = 'drawing'
                 AND json_extract(data, '$.kresli_state.drawerId') = ?
                 AND json_extract(data, '$.kresli_state.roundSeq') = ?
            )
           ON CONFLICT(game_id) DO UPDATE SET
             round_seq = excluded.round_seq,
             seq = excluded.seq,
             epoch = excluded.epoch,
             strokes = excluded.strokes,
             updated_at = excluded.updated_at`,
        ).bind(
          live.gameId,
          nextLive.roundSeq,
          nextLive.seq ?? 0,
          nextLive.epoch ?? 0,
          JSON.stringify(nextLive.strokes),
          nextLive.updatedAt,
          live.gameId,
          live.state.drawerId,
          nextLive.roundSeq,
        ).run()
        return Number(updated?.meta?.changes ?? 0) > 0
      }
    } catch {
      // Nižšie záložný CAS zápis do riadku hry.
    }
    try {
      const updated = await db.prepare(
        `UPDATE games
            SET data = json_set(
                  data,
                  '$.kresli_state.liveStrokes', json(?),
                  '$.kresli_state.version', ?
                ),
                kresli_version = ?
          WHERE id = ? AND kresli_version = ?`,
      ).bind(
        JSON.stringify(nextLive),
        version + 1,
        String(version + 1),
        live.gameId,
        String(version),
      ).run()
      return Number(updated?.meta?.changes ?? 0) > 0
    } catch {
      // Nižšie všeobecný CAS zápis.
    }
  }
  // live.state môže byť odľahčený (len polia živého kanála) —
  // záložný zápis celého stavu si preto najprv načíta plný stav,
  // aby galériu a ostatné polia neprepísal prázdnymi.
  const full = await fetchKresliState(live.gameId)
  if (!full) return false
  const nextState = cloneKresli(full)
  nextState.liveStrokes = nextLive
  nextState.version = full.version + 1
  const { data, error } = await supabase
    .from('games')
    .update({ kresli_state: nextState })
    .eq('id', live.gameId)
    .eq('kresli_state->>version', String(full.version))
    .select('id')
    .maybeSingle()
  if (error) throw error
  return Boolean(data)
}

/** Spoločný zápis živých ťahov: celé plátno (starý klient/reset)
 *  alebo delta nových bodov (rýchly protokol). Len kresliaci, len
 *  fáza drawing a len aktuálne kolo — inak ticho nič, aby oneskorený
 *  zápis neprepísal nové kolo. Pri CAS konflikte sa delta znova
 *  aplikuje na čerstvý stav, takže tip hráča kresbu nezastaví. */
async function saveKresliLiveInternal(
  code: string,
  token: string,
  roundSeq: number,
  payload: KresliLiveDeltaPayload,
): Promise<{
  applied: boolean
  updatedAt: string | null
  seq: number
  epoch: number
  counts: number[]
}> {
  const empty = { applied: false, updatedAt: null, seq: 0, epoch: 0, counts: [] as number[] }
  for (let attempt = 0; attempt < 4; attempt++) {
    const live = await loadKresliLive(code, token)
    if (!live?.state || live.paused) return empty
    const state = live.state
    if (
      state.phase !== 'drawing' ||
      state.drawerId !== live.playerId ||
      (state.roundSeq ?? 0) !== roundSeq
    ) {
      return empty
    }
    const prev = state.liveStrokes?.roundSeq === roundSeq ? state.liveStrokes : null
    const current = prev?.strokes ?? []
    const prevSeq = prev?.seq ?? 0
    const prevEpoch = prev?.epoch ?? 0
    let nextStrokes: KresliStroke[] | null
    let nextEpoch = prevEpoch
    if (payload.reset) {
      nextStrokes = sanitizeKresliStrokes(payload.strokes ?? [])
      nextEpoch = prevEpoch + 1
    } else {
      if ((payload.epoch ?? 0) !== prevEpoch) {
        return {
          applied: false,
          updatedAt: prev?.updatedAt ?? null,
          seq: prevSeq,
          epoch: prevEpoch,
          counts: kresliPointCounts(current),
        }
      }
      nextStrokes = applyKresliLiveDelta(current, payload)
      if (!nextStrokes) {
        // Idempotencia pri neistom D1 potvrdení: predchádzajúci pokus
        // mohol deltu zapísať, ale overovacie čítanie ešte videlo
        // starý stav. Ak aktuálne plátno presne zodpovedá výsledku
        // tejto delty (počty, farby, hrúbky aj posledné body), je
        // už aplikovaná a klient nemusí posielať reset.
        const baseCounts = validKresliCounts(payload.baseCounts)
        const expected = baseCounts ? [...baseCounts] : null
        let alreadyApplied = Boolean(expected && Array.isArray(payload.segments))
        if (expected && Array.isArray(payload.segments)) {
          for (const raw of payload.segments) {
            const clean = sanitizeKresliStrokes([raw])[0]
            if (!clean || !Number.isInteger(raw.i) || raw.i < 0 || raw.i > expected.length) {
              alreadyApplied = false
              break
            }
            const points = Math.floor(clean.p.length / 2)
            if (raw.i === expected.length) expected.push(points)
            else expected[raw.i] += Math.max(0, points - 1)
            const savedStroke = current[raw.i]
            if (
              !savedStroke ||
              savedStroke.c !== clean.c ||
              savedStroke.w !== clean.w ||
              savedStroke.p[savedStroke.p.length - 2] !== clean.p[clean.p.length - 2] ||
              savedStroke.p[savedStroke.p.length - 1] !== clean.p[clean.p.length - 1]
            ) {
              alreadyApplied = false
              break
            }
          }
          if (!sameKresliCounts(expected, kresliPointCounts(current))) {
            alreadyApplied = false
          }
        }
        return {
          applied: alreadyApplied,
          updatedAt: prev?.updatedAt ?? null,
          seq: prevSeq,
          epoch: prevEpoch,
          counts: kresliPointCounts(current),
        }
      }
      // Bez nových bodov netreba zápis ani zvýšenie seq.
      if (sameKresliCounts(kresliPointCounts(nextStrokes), kresliPointCounts(current))) {
        return {
          applied: true,
          updatedAt: prev?.updatedAt ?? null,
          seq: prevSeq,
          epoch: prevEpoch,
          counts: kresliPointCounts(current),
        }
      }
    }
    const nextLive = {
      roundSeq,
      strokes: nextStrokes,
      updatedAt: new Date().toISOString(),
      seq: prevSeq + 1,
      epoch: nextEpoch,
    }
    if (await writeKresliLive({ gameId: live.gameId, state }, nextLive)) {
      return {
        applied: true,
        updatedAt: nextLive.updatedAt,
        seq: nextLive.seq,
        epoch: nextLive.epoch,
        counts: kresliPointCounts(nextStrokes),
      }
    }
    // D1 vie pri UPDATE vrátiť neisté potvrdenie aj vtedy, keď zápis
    // prebehol (živý test 30. 12. 2026: seq sa zvýšilo, ale meta
    // hlásila 0 zmien). Ak je presne tento snapshot už uložený, je
    // delta aplikovaná — inak by klient zbytočne posielal reset.
    const verify = await loadKresliLive(code, token)
    const saved = verify?.state?.liveStrokes
    if (
      saved &&
      saved.roundSeq === roundSeq &&
      (saved.seq ?? 0) === nextLive.seq &&
      (saved.epoch ?? 0) === nextLive.epoch &&
      JSON.stringify(saved.strokes) === JSON.stringify(nextLive.strokes)
    ) {
      return {
        applied: true,
        updatedAt: saved.updatedAt,
        seq: nextLive.seq,
        epoch: nextLive.epoch,
        counts: kresliPointCounts(nextStrokes),
      }
    }
    // Verzia sa medzitým zmenila (napr. tip) — skús na čerstvom stave.
  }
  return empty
}

/** Starší protokol: kresliaci nahrá celé plátno. Ostáva pre klientov
 *  z cache; nový klient používa saveKresliLiveDelta. */
export async function saveKresliLiveStrokes(
  code: string,
  token: string,
  roundSeq: number,
  strokes: KresliStroke[],
): Promise<void> {
  await saveKresliLiveInternal(code, token, roundSeq, {
    reset: true,
    strokes: Array.isArray(strokes) ? strokes : [],
  })
}

/** Rýchly protokol: kresliaci posiela len nové body každých ~50 ms. */
export async function saveKresliLiveDelta(
  code: string,
  token: string,
  roundSeq: number,
  payload: KresliLiveDeltaPayload,
): Promise<{
  applied: boolean
  updatedAt: string | null
  seq: number
  epoch: number
  counts: number[]
}> {
  return await saveKresliLiveInternal(
    code,
    token,
    roundSeq,
    payload && typeof payload === 'object' ? payload : {},
  )
}

/** Staršie ľahké čítanie celého plátna pre klientov z cache. */
export async function getKresliLiveStrokes(
  code: string,
  token: string,
  roundSeq: number,
  knownUpdatedAt?: string | null,
): Promise<{ updatedAt: string | null; strokes: KresliStroke[] | null }> {
  const live = await loadKresliLive(code, token)
  if (!live) return { updatedAt: null, strokes: null }
  const state = live.state
  if (
    !state ||
    state.phase !== 'drawing' ||
    state.drawerId === live.playerId ||
    (state.roundSeq ?? 0) !== roundSeq ||
    !state.liveStrokes ||
    state.liveStrokes.roundSeq !== roundSeq
  ) {
    return { updatedAt: null, strokes: null }
  }
  if (knownUpdatedAt && knownUpdatedAt === state.liveStrokes.updatedAt) {
    return { updatedAt: state.liveStrokes.updatedAt, strokes: null }
  }
  return { updatedAt: state.liveStrokes.updatedAt, strokes: state.liveStrokes.strokes }
}

/** Rýchle čítanie pre hádačov: podľa počtov bodov na ich plátne
 *  vráti len chýbajúce segmenty, nie celé plátno. Po vymazaní
 *  (iná epocha) alebo pri nesúlade vráti reset s celým plátnom. */
export async function getKresliLiveDelta(
  code: string,
  token: string,
  roundSeq: number,
  knownSeq?: number | null,
  knownEpoch?: number | null,
  knownCounts?: number[] | null,
): Promise<{
  updatedAt: string | null
  seq: number
  epoch: number
  reset: boolean
  strokes: KresliStroke[] | null
  segments: KresliLiveSegment[] | null
  counts: number[]
}> {
  const empty = {
    updatedAt: null,
    seq: 0,
    epoch: 0,
    reset: false,
    strokes: null,
    segments: null,
    counts: [] as number[],
  }
  const live = await loadKresliLive(code, token)
  if (!live?.state) return empty
  const state = live.state
  if (
    state.phase !== 'drawing' ||
    state.drawerId === live.playerId ||
    (state.roundSeq ?? 0) !== roundSeq ||
    !state.liveStrokes ||
    state.liveStrokes.roundSeq !== roundSeq
  ) {
    return empty
  }
  const current = state.liveStrokes.strokes
  const counts = kresliPointCounts(current)
  const seq = state.liveStrokes.seq ?? 0
  const epoch = state.liveStrokes.epoch ?? 0
  const base = {
    updatedAt: state.liveStrokes.updatedAt,
    seq,
    epoch,
    counts,
  }
  const known = validKresliCounts(knownCounts ?? [])
  if (
    known &&
    (knownSeq ?? -1) === seq &&
    (knownEpoch ?? 0) === epoch &&
    sameKresliCounts(known, counts)
  ) {
    return { ...base, reset: false, strokes: null, segments: null }
  }
  const canDelta = Boolean(
    known &&
    (knownEpoch ?? 0) === epoch &&
    known.length <= counts.length &&
    known.every((n, i) => i === known.length - 1 ? n <= counts[i] : n === counts[i]),
  )
  if (!canDelta || !known) {
    return { ...base, reset: true, strokes: current, segments: null }
  }
  const segments: KresliLiveSegment[] = []
  for (let i = 0; i < current.length; i++) {
    const knownPoints = i < known.length ? known[i] : 0
    if (counts[i] <= knownPoints) continue
    const from = knownPoints > 0 ? knownPoints - 1 : 0
    segments.push({
      i,
      from,
      c: current[i].c,
      w: current[i].w,
      p: current[i].p.slice(from * 2),
    })
  }
  return { ...base, reset: false, strokes: null, segments }
}

/* Živý kanál Čmáranice (WebRTC, 30. 12. 2026): ťahy idú priamo
   z telefónu kresliaceho do telefónov hádačov cez RTCDataChannel
   (odozva jednotky ms na spoločnej Wi-Fi), server slúži len ako
   signalizačná schránka na výmenu offer/answer/ICE pri nadviazaní
   spojenia. Delta polling vyššie ostáva záloha pre telefóny, kde
   sa priame spojenie nepodarí (NAT bez TURN) alebo starý klient.
   Správy žijú v malej D1 tabuľke kresli_signal a po 15 minútach
   sa mažú; smer je prísne kresliaci ↔ hádač aktuálneho kola. */
let kresliSignalTableReady: Promise<boolean> | null = null
function ensureKresliSignalTable(db: {
  prepare: (sql: string) => { run: () => Promise<unknown> }
}): Promise<boolean> {
  if (!kresliSignalTableReady) {
    kresliSignalTableReady = (async () => {
      try {
        await db.prepare(
          `CREATE TABLE IF NOT EXISTS kresli_signal (
             id INTEGER PRIMARY KEY AUTOINCREMENT,
             game_id TEXT,
             round_seq INTEGER,
             from_id TEXT,
             to_id TEXT,
             kind TEXT,
             payload TEXT,
             created_at INTEGER
           )`,
        ).run()
        await db.prepare(
          `CREATE INDEX IF NOT EXISTS kresli_signal_to
             ON kresli_signal (game_id, to_id, id)`,
        ).run()
        return true
      } catch {
        kresliSignalTableReady = null
        return false
      }
    })()
  }
  return kresliSignalTableReady
}

const KRESLI_SIGNAL_KINDS = new Set(['hello', 'offer', 'answer', 'ice'])

/** Signalizačná správa WebRTC. hello/answer posiela hádač
 *  kresliacemu, offer kresliaci hádačovi, ice oboma smermi.
 *  Payload je SDP/ICE JSON ako text, strop 24 kB. */
export async function kresliSignalSend(
  code: string,
  token: string,
  roundSeq: number,
  toId: string,
  kind: string,
  payload: string,
): Promise<{ ok: boolean }> {
  const fail = { ok: false }
  if (!KRESLI_SIGNAL_KINDS.has(kind)) return fail
  if (typeof toId !== 'string' || !toId || toId.length > 64) return fail
  if (typeof payload !== 'string' || payload.length > 24000) return fail
  const live = await loadKresliLive(code, token)
  if (!live?.state || live.paused) return fail
  const state = live.state
  if (
    (state.phase !== 'picking' && state.phase !== 'drawing') ||
    (state.roundSeq ?? 0) !== roundSeq ||
    !state.drawerId ||
    toId === live.playerId
  ) {
    return fail
  }
  const iAmDrawer = state.drawerId === live.playerId
  if (kind === 'offer' && !iAmDrawer) return fail
  if ((kind === 'hello' || kind === 'answer') && iAmDrawer) return fail
  // Jedna strana musí byť kresliaci, druhá konkrétny hádač.
  if (iAmDrawer ? toId === state.drawerId : toId !== state.drawerId) return fail
  const db = envBinding('DB')
  if (!db || typeof db.prepare !== 'function') return fail
  try {
    if (!(await ensureKresliSignalTable(db))) return fail
    const member = await db.prepare(
      `SELECT id FROM players WHERE id = ? AND game_id = ? AND active = 1 LIMIT 1`,
    ).bind(toId, live.gameId).first()
    if (!member) return fail
    const now = Date.now()
    await db.prepare(
      `DELETE FROM kresli_signal WHERE game_id = ? AND created_at < ?`,
    ).bind(live.gameId, now - 15 * 60_000).run()
    await db.prepare(
      `INSERT INTO kresli_signal
         (game_id, round_seq, from_id, to_id, kind, payload, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).bind(live.gameId, roundSeq, live.playerId, toId, kind, payload, now).run()
    return { ok: true }
  } catch {
    return fail
  }
}

/** Vyzdvihnutie signalizačných správ adresovaných volajúcemu
 *  (id > afterId, len aktuálne kolo). Klient polluje len počas
 *  nadväzovania spojenia, potom zriedka. */
export async function kresliSignalPoll(
  code: string,
  token: string,
  roundSeq: number,
  afterId: number,
): Promise<{
  messages: { id: number; from: string; kind: string; payload: string }[]
}> {
  const empty = { messages: [] }
  const live = await loadKresliLive(code, token)
  if (!live?.state) return empty
  const state = live.state
  if (
    (state.phase !== 'picking' && state.phase !== 'drawing') ||
    (state.roundSeq ?? 0) !== roundSeq
  ) {
    return empty
  }
  const db = envBinding('DB')
  if (!db || typeof db.prepare !== 'function') return empty
  try {
    if (!(await ensureKresliSignalTable(db))) return empty
    const after = Number.isFinite(afterId) ? Math.max(0, Math.floor(afterId)) : 0
    const res = await db.prepare(
      `SELECT id, from_id, kind, payload FROM kresli_signal
        WHERE game_id = ? AND to_id = ? AND round_seq = ? AND id > ?
        ORDER BY id ASC LIMIT 60`,
    ).bind(live.gameId, live.playerId, roundSeq, after).all()
    const rows = Array.isArray(res?.results) ? res.results : []
    return {
      messages: rows
        .filter((r: any) => typeof r?.payload === 'string')
        .map((r: any) => ({
          id: typeof r.id === 'number' ? r.id : 0,
          from: String(r.from_id ?? ''),
          kind: String(r.kind ?? ''),
          payload: r.payload as string,
        })),
    }
  } catch {
    return empty
  }
}

/** Hlasovanie o najvtipnejšiu kresbu 😂 — po každom kole v reveal
 *  (uhádnuté aj neuhádnuté) aj vo finále v galérii. Prepínač:
 *  druhé ťuknutie hlas zruší. Za vlastnú kresbu sa nehlasuje. */
export async function voteKresliFunny(
  code: string,
  token: string,
  round: number,
  kind: 'funny' | 'heart' = 'funny',
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'kresli') throw new Error('Toto nie je režim Čmáranica.')
  const state = await fetchKresliState(game.id)
  if (!state || (state.phase !== 'reveal' && state.phase !== 'finished')) {
    throw new Error('Hlasovať sa dá po skončení kola.')
  }
  const entry = state.gallery.find((g) => g.round === round)
  if (!entry) throw new Error('Taká kresba v galérii nie je.')
  if (entry.drawerId === me.id) throw new Error('Za vlastnú kresbu sa nehlasuje.')
  await updateKresli(game.id, (s) => {
    if (s.phase !== 'reveal' && s.phase !== 'finished') return null
    const e = s.gallery.find((g) => g.round === round)
    if (!e || e.drawerId === me.id) return null
    const key = kind === 'heart' ? 'heartVotes' : 'funnyVotes'
    const votes = e[key] ?? []
    e[key] = votes.includes(me.id)
      ? votes.filter((id) => id !== me.id)
      : [...votes, me.id]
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
  // Bez ľudí sa hra vymaže (aj s botom); hostiteľom je vždy človek.
  if (await transferHostAfterLeave(game, remaining, player.is_host)) return
  if (game.status !== 'playing') return
  const state = await fetchKresliState(game.id)
  if (!state) return
  if (remaining.length < 2) {
    // Pod minimom sa hra pozastaví (13. 12. 2026): časovače kola sa
    // zmrazia, kresliaci aj slovo ostávajú — po návrate sa pokračuje.
    await freezeGameTimer(game)
    await updateKresli(game.id, (s) => {
      freezeModeTimer(s)
      if (s.pickEndsAt) {
        s.pickPausedRemainingMs = Math.max(0, Date.parse(s.pickEndsAt) - Date.now())
        s.pickEndsAt = null
      }
      return s
    }).catch(() => null)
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
    // Brožúra 14. 12. 2026: vyhraté kolá, séria výhier, najmenej otázok.
    const wonMap = new Map<string, number>()
    let streakId = ''
    let streakLen = 0
    let bestStreak = { id: '', count: 0 }
    let fewest: { id: string; questions: number } | null = null
    for (const h of state.history) {
      wonMap.set(h.winnerId, (wonMap.get(h.winnerId) ?? 0) + 1)
      if (h.winnerId === streakId) streakLen += 1
      else { streakId = h.winnerId; streakLen = 1 }
      if (streakLen > bestStreak.count) bestStreak = { id: streakId, count: streakLen }
      if (h.correctGuess) {
        const q = h.questions[h.winnerId] ?? 0
        if (!fewest || q < fewest.questions) fewest = { id: h.winnerId, questions: q }
      }
    }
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
      roundsWon: [...wonMap.entries()].map(([id, count]) => ({
        name: nameOf(id) ?? '???',
        count,
      })),
      winStreak: bestStreak.count > 1
        ? { name: nameOf(bestStreak.id) ?? '???', count: bestStreak.count }
        : null,
      fewestQuestions: fewest
        ? { name: nameOf(fewest.id) ?? '???', questions: fewest.questions }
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
  await addPointsCas(playerId, points, true)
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
  const { data: startedRow, error } = await supabase
    .from('games')
    .update({ hadajkto_state: state })
    .eq('id', game.id)
    .eq('hadajkto_state->>version', String(prev.version))
    .select('id')
    .maybeSingle()
  if (error) {
    if (isMissingHadajKtoColumn(error)) throw new Error(HADAJKTO_MISSING_MIGRATION_MSG)
    throw new Error('Kolo Hádaj kto sa nepodarilo rozdávať.')
  }
  if (!startedRow) throw new Error('Stav hry sa medzitým zmenil — skús to znova.')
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
    if (!['krcma', 'sport', 'rozpravka', 'pirati'].includes(opts.theme)) {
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
      .eq('hadajkto_state->>version', String(prev.version))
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
  // Bez ľudí sa hra vymaže (aj s botom); hostiteľom je vždy človek.
  if (await transferHostAfterLeave(game, remaining, player.is_host)) return
  if (game.status !== 'playing') return
  const state = await fetchHadajKtoState(game.id)
  if (!state) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    return
  }
  const winner = remaining[0]
  // Fáza sa posudzuje vnútri CAS mutácie: snapshot mohol byť z fázy
  // picking/playing, kým skutočný stav už bol reveal — bod navyše.
  let roundRunning = false
  const { changed } = await updateHadajKto(game.id, (s) => {
    roundRunning = s.phase === 'picking' || s.phase === 'playing'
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
// Tri nové hry: implementácia (Asociácie, Neprezraď!, Krčmový kvíz)
// Rozhodnutia Daniela z brožúry brozurka-nove-hry-2 (11. 12. 2026):
// Asociácie A1 B (bod za každého zhodného), A2 C (cieľ alebo kolá),
// A3 B (rozhodujúce kolo), A4 A (celá knižnica), A5 C (spájanie podľa
// koreňa) + hostiteľ môže v odhalení uznať bod navyše; AF1/AF2 NIE,
// AF3–AF5 áno, AF6 B (kategória sa neukazuje), AF7 A (20/30/45 s).
// Kvíz K1 B (1 bod), K2 C (otázky alebo cieľ), K3 A (bez tímov),
// K4 A (50:50 raz), K5 A (mix kategórií), KF1–KF7 áno.
// Neprezraď N1 A (len tímy 4–10), N2 A (vždy 5 zakázaných), N3 C (jedno
// preskočenie zadarmo, ďalšie −1), N4 A (rozhodujúci ťah, potom dvaja
// víťazi), N5 A (−1 za zakázané), NF1 NIE, NF2 A (vlastné názvy tímov),
// NF3 A (45/60/90 s), NF4–NF7 áno.
// ---------------------------------------------------------------------------

export const NEW_GAMES_MISSING_MIGRATION_MSG =
  'Nové hry ešte nie sú pripravené — v Supabase treba spustiť migráciu 0015: v dashboarde Supabase otvor SQL Editor, vlož obsah súboru supabase/migrations/0015_nove_hry_state.sql a stlač Run. Ostatné hry fungujú ďalej.'

function isMissingNewGamesColumn(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  const code = (e as { code?: string })?.code ?? ''
  return (
    code === 'PGRST204' ||
    code === '42703' ||
    msg.includes('asociacie_state') ||
    msg.includes('neprezrad_state') ||
    msg.includes('kviz_state')
  )
}

type ModeStateColumn = 'asociacie_state' | 'neprezrad_state' | 'kviz_state' | 'pesnicka_state' | 'obrazok_state'

function parseModeState<T extends { version: number; phase: string }>(raw: unknown): T | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<T>
  if (typeof s.version !== 'number' || typeof s.phase !== 'string') return null
  return s as T
}

function cloneModeState<T>(s: T): T {
  return JSON.parse(JSON.stringify(s)) as T
}

async function fetchModeState<T extends { version: number; phase: string }>(
  gameId: string,
  column: ModeStateColumn,
): Promise<T | null> {
  try {
    const { data, error } = await supabase
      .from('games')
      .select(column)
      .eq('id', gameId)
      .maybeSingle()
    if (error) return null
    return parseModeState<T>((data as Record<string, unknown> | null)?.[column])
  } catch {
    return null
  }
}

/** Verziou strážený zápis stavu nového režimu (vzor: updateHadajKto). */
async function updateModeState<T extends { version: number; phase: string }>(
  gameId: string,
  column: ModeStateColumn,
  mutate: (s: T) => T | null,
  // Nočný test 13. 12. 2026: pri 9–10 hráčoch odpovedajúcich naraz
  // (Krčmový kvíz) 5 pokusov nestačilo a odpoveď padla s chybou
  // „Stav hry sa nepodarilo aktualizovať". Viac pokusov + jitter.
  tries = 30,
): Promise<{ state: T | null; changed: boolean }> {
  for (let attempt = 0; attempt < tries; attempt++) {
    const current = await fetchModeState<T>(gameId, column)
    if (!current) return { state: null, changed: false }
    const next = mutate(cloneModeState(current))
    if (!next) return { state: current, changed: false }
    next.version = current.version + 1
    const { data: updated, error: upErr } = await supabase
      .from('games')
      .update({ [column]: next })
      .eq('id', gameId)
      .eq(`${column}->>version`, String(current.version))
      .select(column)
      .maybeSingle()
    if (upErr) {
      if (isMissingNewGamesColumn(upErr) || isMissingPesnickaColumn(upErr) || isMissingObrazokColumn(upErr)) {
        return { state: null, changed: false }
      }
      throw upErr
    }
    if (updated) {
      return {
        state: parseModeState<T>((updated as Record<string, unknown>)[column]),
        changed: true,
      }
    }
    // Konflikt verzie (niekto zapísal skôr) — krátky náhodný odstup,
    // nech sa súbežné zápisy rozložia a ďalší pokus prejde.
    if (attempt + 1 < tries) {
      await new Promise((r) => setTimeout(r, 15 + Math.random() * 60))
    }
  }
  throw new Error('Stav hry sa nepodarilo aktualizovať — skús to znova.')
}

async function writeModeState(
  gameId: string,
  column: ModeStateColumn,
  state: { version: number },
): Promise<void> {
  // CAS: volajúci vždy zapisujú prev.version + 1 zo snapshotu, ktorý
  // čítali. Bez verziového filtra súbežný zápis (dvojklik Štart/Odveta,
  // nastavenia proti hlasom) prepísal čerstvejší stav starším a verzia
  // išla dozadu — ďalšie CAS zápisy potom sedeli na zlej verzii.
  const { data: updated, error } = await supabase
    .from('games')
    .update({ [column]: state })
    .eq('id', gameId)
    .eq(`${column}->>version`, String(state.version - 1))
    .select('id')
    .maybeSingle()
  if (error) {
    if (column === 'pesnicka_state' && isMissingPesnickaColumn(error)) {
      throw new Error(PESNICKA_MISSING_MIGRATION_MSG)
    }
    if (column === 'obrazok_state' && isMissingObrazokColumn(error)) {
      throw new Error(OBRAZOK_MISSING_MIGRATION_MSG)
    }
    if (isMissingNewGamesColumn(error)) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
    throw new Error('Hru sa nepodarilo rozdávať.')
  }
  if (!updated) {
    throw new Error('Stav hry sa medzitým zmenil — skús to znova.')
  }
}

/**
 * CAS pripísanie bodov hráčovi: read-modify-write strážené pôvodnými
 * hodnotami total_points (a score), pri konflikte nový pokus s čerstvými
 * hodnotami. Bez toho súbežné body tomu istému hráčovi (dve potvrdené
 * misie, symbol + odhalenie) jeden zápis stratili. Bez stĺpca score
 * (migrácia 0010) sa zapisuje len total_points.
 */
async function addPointsCas(
  playerId: string,
  points: number,
  includeScore: boolean,
): Promise<void> {
  if (points === 0) return
  let withScore = includeScore
  for (let attempt = 0; attempt < 12; attempt++) {
    const { data, error } = await supabase
      .from('players')
      .select(withScore ? 'total_points, score' : 'total_points')
      .eq('id', playerId)
      .maybeSingle()
    if (error || !data) {
      if (withScore) { withScore = false; continue }
      return
    }
    const row = data as { total_points?: number | null; score?: number | null }
    const oldTotal = row.total_points ?? null
    const oldScore = withScore ? (row.score ?? null) : null
    const patch: Record<string, number> = {
      total_points: (oldTotal ?? 0) + points,
    }
    if (withScore) patch.score = (oldScore ?? 0) + points
    let q = supabase.from('players').update(patch).eq('id', playerId)
    q = oldTotal == null ? q.is('total_points', null) : q.eq('total_points', oldTotal)
    if (withScore) q = oldScore == null ? q.is('score', null) : q.eq('score', oldScore)
    const { data: updated, error: upErr } = await q.select('id').maybeSingle()
    if (upErr) {
      if (withScore) { withScore = false; continue }
      return
    }
    if (updated) return
    if (attempt + 1 < 12) {
      await new Promise((r) => setTimeout(r, 10 + Math.random() * 50))
    }
  }
}

/** Body nových režimov: total_points aj score (vzor ostatných režimov). */
async function addPlayerPoints(playerId: string, points: number): Promise<void> {
  await addPointsCas(playerId, points, true)
}

async function applyPoints(points: Record<string, number>): Promise<void> {
  for (const [id, pts] of Object.entries(points)) {
    if (pts !== 0) await addPlayerPoints(id, pts)
  }
}

/** Id hráčov s najvyšším skóre (aspoň 1 bod), inak prázdne. */
function leadersOf(players: Player[]): string[] {
  if (players.length === 0) return []
  const max = Math.max(...players.map((p) => p.total_points))
  if (max <= 0) return []
  return players.filter((p) => p.total_points === max).map((p) => p.id)
}

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Férová rotácia: hráč s najmenším počítadlom (remízy náhodne). */
function fairPick(players: Player[], counts: Record<string, number>): Player {
  const min = Math.min(...players.map((p) => counts[p.id] ?? 0))
  return pickRandom(players.filter((p) => (counts[p.id] ?? 0) === min))
}

function nameMap(players: Player[]): Map<string, string> {
  return new Map(players.map((p) => [p.id, p.name]))
}

// --- 💭 Asociácie ----------------------------------------------------------

function emptyAsociacieState(symbolPreset: SymbolPreset = 'klasika'): AsociacieState {
  return {
    version: 0,
    phase: 'lobby',
    round: 0,
    word: '',
    usedWords: [],
    answers: {},
    endsAt: null,
    lengthMode: 'rounds',
    targetScore: 10,
    totalRounds: 5,
    writeSeconds: 30,
    groups: [],
    lastPoints: {},
    uniqueCounts: {},
    biggestMatch: null,
    decisive: false,
    tiedIds: [],
    hostAwardedTo: null,
    winnerIds: [],
    symbol: applySymbolPreset(emptySymbolState(), symbolPreset),
  }
}

// --- 🔥 Horúci symbol (18. 12. 2026, brožúra brozura-posun-to) -----------
// Nahradil hru Na jednej vlne. Telefóny ležia na stole, symbol sa asi na
// sekundu zobrazí na jednom z telefónov a každý hráč kliká na svoj cieľový
// symbol kdekoľvek na stole. Žiadne potiahnutia ani posúvanie susedovi.
// Symboly generuje deterministicky symbol-logic.ts zo seedu kola, server
// pri ťuknutí prepočíta ten istý symbol a pripíše body.

function symbolOf(s: AsociacieState): SymbolState {
  if (!s.symbol) s.symbol = emptySymbolState()
  return s.symbol
}

function makeSymbolTargets(
  round: number,
  totalRounds: number,
  seconds: number,
  changing: boolean,
): SymbolTarget[] {
  const mode = symbolModeForRound(round, totalRounds)
  const starts = changing ? [0, 20, 40].filter((x) => x < seconds) : [0]
  return starts.map((fromSec) => ({ fromSec, mode }))
}

function setupSymbolPhase(
  s: AsociacieState,
  players: Player[],
  phase: 'practice' | 'playing',
  delayMs = 0,
): void {
  const sym = symbolOf(s)
  const seconds = phase === 'practice' ? 15 : 60
  sym.phase = phase
  sym.seed = Math.floor(Math.random() * 2 ** 31)
  sym.tickMs = sym.preset === 'chaos' && phase === 'playing' ? 800 : 1000
  sym.startedAt = Date.now() + delayMs
  sym.endsAt = sym.startedAt + seconds * 1000
  sym.targets = makeSymbolTargets(
    phase === 'practice' ? 1 : sym.round,
    sym.totalRounds,
    seconds,
    phase === 'playing' && sym.preset !== 'rychla',
  )
  sym.playerIds = players.map((p) => p.id)
  sym.claims = {}
  sym.frozenUntil = {}
  sym.roundPoints = {}
  sym.lastEvent = null
  s.phase = 'writing'
  s.endsAt = new Date(sym.endsAt).toISOString()
}

function finishSymbolRound(s: AsociacieState, players: Player[]): boolean {
  const sym = symbolOf(s)
  if (sym.phase === 'practice') {
    sym.round = 1
    setupSymbolPhase(s, players, 'playing')
    return false
  }
  if (sym.round >= sym.totalRounds) {
    sym.phase = 'finished'
    const max = Math.max(0, ...players.map((p) => p.total_points))
    sym.winnerIds =
      max > 0 ? players.filter((p) => p.total_points === max).map((p) => p.id) : []
    s.phase = 'finished'
    s.winnerIds = sym.winnerIds
    s.endsAt = null
    return true
  }
  sym.phase = 'roundEnd'
  s.phase = 'reveal'
  s.endsAt = null
  return false
}

function symbolView(
  state: AsociacieState | null,
  players: Player[],
): SymbolView | null {
  if (!state?.symbol || state.kto || state.blesk || state.bingo || state.faraon || state.sarady || state.clovece) return null
  const sym = state.symbol
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  return {
    phase: sym.phase,
    preset: sym.preset,
    totalRounds: sym.totalRounds,
    toggles: sym.toggles,
    round: sym.round,
    seed: sym.seed,
    tickMs: sym.tickMs,
    startedAt: sym.startedAt,
    endsAt: sym.endsAt,
    targets: sym.targets,
    playerIds: sym.playerIds,
    claims: sym.claims,
    frozenUntil: sym.frozenUntil,
    roundPoints: Object.entries(sym.roundPoints).map(([id, points]) => ({
      name: nameOf(id),
      points,
    })),
    stats: Object.entries(sym.stats).map(([id, st]) => ({ name: nameOf(id), ...st })),
    lastEvent: sym.lastEvent
      ? {
          seq: sym.lastEvent.seq,
          kind: sym.lastEvent.kind,
          name: nameOf(sym.lastEvent.playerId),
          points: sym.lastEvent.points,
          tick: sym.lastEvent.tick,
          frozenName: sym.lastEvent.frozenId ? nameOf(sym.lastEvent.frozenId) : null,
        }
      : null,
    winnerNames: sym.winnerIds.map(nameOf),
  }
}

function asociacieView(
  state: AsociacieState | null,
  me: Player,
  players: Player[],
): AsociacieView | null {
  if (!state) return null
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  return {
    phase: state.phase,
    round: state.sarady?.turnSeq ?? state.faraon?.round ?? state.bingo?.round ?? state.symbol?.round ?? state.round,
    word: '',
    endsAt: state.endsAt,
    lengthMode: state.lengthMode,
    targetScore: state.targetScore,
    totalRounds: state.sarady?.totalRounds ?? state.faraon?.totalRounds ?? state.bingo?.totalRounds ?? state.symbol?.totalRounds ?? state.totalRounds,
    writeSeconds: state.writeSeconds,
    myAnswer: null,
    answeredCount: 0,
    answeredNames: [],
    canAnswer: false,
    decisive: false,
    tiedNames: [],
    groups: [],
    lastPoints: [],
    hostAwardedName: null,
    mostOriginalName: null,
    mostOriginalCount: 0,
    biggestMatch: null,
    winnerNames: (state.clovece?.winnerIds ?? state.sarady?.winnerIds ?? state.faraon?.winnerIds ?? state.bingo?.winnerIds ?? state.symbol?.winnerIds ?? state.winnerIds ?? []).map((id) => (state.clovece ? cloveceNameOf(state, players, id) : state.faraon ? faraonNameOf(state, players, id) : nameOf(id))),
    kto: ktoView(state, me, players),
    symbol: symbolView(state, players),
    blesk: bleskView(state, me, players),
    bingo: bingoView(state, me, players),
    faraon: faraonView(state, me, players),
    sarady: saradyView(state, me, players),
    clovece: cloveceView(state, me, players),
  }
}

async function startSymbolGame(
  game: Game,
  players: Player[],
  prev: AsociacieState,
  delayMs = 0,
): Promise<void> {
  const state = cloneModeState(prev)
  const sym = symbolOf(state)
  sym.round = 0
  sym.stats = {}
  sym.winnerIds = []
  state.winnerIds = []
  // Odpočet pred cvičením: partia si položí telefóny na stôl.
  setupSymbolPhase(state, players, 'practice', delayMs + 3000)
  sym.phase = 'countdown'
  state.version = prev.version + 1
  await writeModeState(game.id, 'asociacie_state', state)
}

export async function updateSymbolSettings(
  code: string,
  token: string,
  opts: {
    preset?: SymbolPreset
    toggles?: Partial<SymbolToggles>
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'asociacie') throw new Error('Toto nie je režim Horúci symbol.')
  const prev = parseModeState<AsociacieState>(game.asociacie_state)
  if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
  if (prev.kto || prev.blesk || prev.bingo || prev.faraon || prev.sarady || prev.clovece) throw new Error('Toto nie je režim Horúci symbol.')
  const next = cloneModeState(prev)
  const sym = symbolOf(next)
  // Neplatný preset z API nesmie ticho spadnúť do chaosu (else vetva).
  if (opts.preset) {
    if (!isSymbolPreset(opts.preset)) throw new Error('Neplatný preset Horúceho symbolu.')
    applySymbolPreset(sym, opts.preset)
  }
  if (opts.toggles) sym.toggles = { ...sym.toggles, ...opts.toggles }
  next.version = prev.version + 1
  await writeModeState(game.id, 'asociacie_state', next)
}

/** Ťuknutie na symbol na ktoromkoľvek telefóne na stole. */
export async function tapSymbol(
  code: string,
  token: string,
  tick: number,
): Promise<{ kind: string; points: number }> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'asociacie') throw new Error('Toto nie je režim Horúci symbol.')
  const players = await fetchPlayers(game.id)
  if (players.length < 3) throw new Error(WAITING_MSG)
  let result = { kind: 'wrong', points: 0 }
  let pointsByPlayer: Record<string, number> = {}
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    pointsByPlayer = {}
    result = { kind: 'wrong', points: 0 }
    if (s.kto || s.blesk || s.bingo || s.faraon || s.sarady || s.clovece) return null
    const sym = symbolOf(s)
    const now = Date.now()
    // Odpočet pred cvičením sa po uplynutí sám prepne na cvičenie.
    if (sym.phase === 'countdown' && now >= sym.startedAt) sym.phase = sym.round === 0 ? 'practice' : 'playing'
    if (sym.phase !== 'practice' && sym.phase !== 'playing') return null
    if (now < sym.startedAt || now > sym.endsAt + 300) return null
    const expectedTick = Math.floor((now - sym.startedAt) / sym.tickMs)
    // Tolerancia na oneskorenie siete: ťuknutie na práve zobrazený
    // symbol alebo ten tesne pred ním.
    if (tick !== expectedTick && tick !== expectedTick - 1) return null
    const key = `${sym.phase}:${sym.round}:${tick}`
    if (sym.claims[key]) return null
    const info = symbolTickAt(
      sym.seed,
      sym.phase === 'practice' ? 0 : sym.round,
      tick,
      sym.playerIds.length,
      sym.targets,
      sym.toggles,
      sym.tickMs,
    )
    const elapsedSec = (tick * sym.tickMs) / 1000
    const target = symbolTargetAt(sym.targets, elapsedSec)
    const segment = symbolSegmentIndex(sym.targets, elapsedSec)
    const assignments = symbolAssignments(
      sym.seed,
      sym.phase === 'practice' ? 0 : sym.round,
      segment,
      sym.playerIds.length,
      target.mode,
    )
    const finale = sym.phase === 'playing' && sym.round >= sym.totalRounds
    const mult = finale ? 2 : 1
    // Body idú hráčovi, ktorému symbol patrí, nech ho ťukne ktokoľvek
    // (telefóny ležia na stole). Špeciály a bomba patria majiteľovi
    // telefónu, na ktorom sa zobrazili.
    const phoneOwnerId = sym.playerIds[info.phoneIdx] ?? me.id
    let points = 0
    let kind: string = info.kind
    let frozenId: string | null = null
    let scorerIds: string[] = [phoneOwnerId]
    if (info.kind === 'bomb') points = -3
    else if (info.kind === 'golden') points = 3 * mult
    else if (info.kind === 'joker') points = 1 * mult
    else if (info.kind === 'freeze') {
      const opponents = players.filter((p) => p.id !== phoneOwnerId)
      if (opponents.length > 0) {
        frozenId = pickRandom(opponents).id
        sym.frozenUntil = { ...sym.frozenUntil, [frozenId]: now + 3000 }
      }
    } else {
      const matching =
        info.color === 5
          ? []
          : sym.playerIds.filter((_, i) =>
              symbolMatchesAssignment(info, assignments[i], target.mode),
            )
      if (matching.length > 0) {
        points = 1 * mult
        kind = 'correct'
        scorerIds = matching
      } else {
        points = -1
        kind = 'wrong'
      }
    }
    if (points > 0) {
      scorerIds = scorerIds.filter((id) => (sym.frozenUntil[id] ?? 0) <= now)
      if (scorerIds.length === 0) points = 0
    }
    sym.claims = { ...sym.claims, [key]: me.id }
    if (sym.phase === 'playing') {
      for (const scorerId of scorerIds) {
        pointsByPlayer[scorerId] = (pointsByPlayer[scorerId] ?? 0) + points
        sym.roundPoints = {
          ...sym.roundPoints,
          [scorerId]: (sym.roundPoints[scorerId] ?? 0) + points,
        }
        const st = sym.stats[scorerId] ?? { correct: 0, wrong: 0, bombs: 0, golden: 0, freezes: 0 }
        if (kind === 'correct' || kind === 'joker') st.correct += 1
        if (kind === 'wrong') st.wrong += 1
        if (kind === 'bomb') st.bombs += 1
        if (kind === 'golden') st.golden += 1
        if (kind === 'freeze') st.freezes += 1
        sym.stats = { ...sym.stats, [scorerId]: st }
      }
    }
    sym.lastEvent = {
      seq: (sym.lastEvent?.seq ?? 0) + 1,
      kind: kind as never,
      playerId: scorerIds[0] ?? me.id,
      points: sym.phase === 'playing' ? points : 0,
      tick,
      frozenId,
    }
    result = { kind, points: sym.phase === 'playing' ? points : 0 }
    return s
  })
  if (!changed) throw new Error('Symbol už zmizol alebo ho niekto stihol skôr.')
  await applyPoints(pointsByPlayer)
  return result
}

/** Posun hry: preskočenie cvičenia, ďalšie kolo po poradí, uzavretie kola. */
export async function advanceSymbol(
  code: string,
  token: string,
  intent?: 'timeout' | 'next' | 'skipPractice',
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'asociacie') throw new Error('Toto nie je režim Horúci symbol.')
  const players = await fetchPlayers(game.id)
  let finished = false
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    finished = false
    if (s.kto || s.blesk || s.bingo || s.faraon || s.sarady || s.clovece) return null
    const sym = symbolOf(s)
    const now = Date.now()
    if (sym.phase === 'countdown' && now >= sym.startedAt) {
      sym.phase = sym.round === 0 ? 'practice' : 'playing'
      return s
    }
    if (
      sym.phase === 'practice' &&
      (now >= sym.endsAt || (intent === 'skipPractice' && me.is_host))
    ) {
      sym.round = 1
      setupSymbolPhase(s, players, 'playing', now < sym.endsAt ? 2000 : 0)
      return s
    }
    if (sym.phase === 'playing' && now >= sym.endsAt) {
      finished = finishSymbolRound(s, players)
      return s
    }
    // Ďalšie kolo smie spustiť len hostiteľ tlačidlom ('next'). Automatické
    // timeout volania všetkých telefónov po konci kola nesmú poradie
    // preskočiť (18. 12. 2026: oneskorené hostiteľovo volanie po hosťovom
    // uzavretí kola rovno odštartovalo ďalšie kolo). Starý klient bez
    // intentu smie ďalej až 3 s po konci kola.
    if (
      sym.phase === 'roundEnd' &&
      me.is_host &&
      (intent === 'next' || (!intent && now > sym.endsAt + 3000))
    ) {
      sym.round += 1
      setupSymbolPhase(s, players, 'playing', 2000)
      sym.phase = 'countdown'
      // Odpočet pred ďalším kolom: startedAt je štart kola, endsAt jeho koniec.
      return s
    }
    return null
  })
  if (!changed) throw new Error('Kolo ešte beží.')
  if (finished) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
}


// --- 👉 Kto z nás? (12. hra, Pivko 13. 12. 2026) -------------------------
const KTO_QUESTIONS = [
  'Kto z nás najčastejšie mešká?',
  'Kto z nás by prežil najdlhšie na opustenom ostrove?',
  'Kto z nás najhlasnejšie spieva v sprche?',
  'Kto z nás by si ako prvý objednal ďalšie kolo?',
  'Kto z nás najčastejšie stratí telefón?',
  'Kto z nás by vyhral v jedení halušiek?',
  'Kto z nás sa najrýchlejšie urazí?',
  'Kto z nás by bol najlepší prezident?',
  'Kto z nás najčastejšie zabudne narodeniny?',
  'Kto z nás by sa stratil aj s navigáciou?',
  'Kto z nás najdlhšie vydrží bez telefónu?',
  'Kto z nás by ako prvý zaspal na párty?',
  'Kto z nás má najväčší neporiadok v aute?',
  'Kto z nás by vyhral tanečnú súťaž?',
  'Kto z nás najčastejšie hovorí „ešte jedno a idem“?',
  'Kto z nás by bol najlepší barman?',
  'Kto z nás sa najčastejšie smeje na vlastných vtipoch?',
  'Kto z nás by prežil týždeň bez kávy?',
  'Kto z nás najrýchlejšie minie výplatu?',
  'Kto z nás by ako prvý skočil do studenej vody?',
  'Kto z nás najčastejšie kontroluje chladničku?',
  'Kto z nás by vyhral v pretláčaní rukou?',
  'Kto z nás má najhorší hudobný vkus?',
  'Kto z nás by bol najlepší detektív?',
  'Kto z nás najčastejšie zaspí pri filme?',
  'Kto z nás by sa stal milionárom?',
  'Kto z nás najdlhšie rozpráva príbeh?',
  'Kto z nás by ako prvý zabudol, prečo prišiel do miestnosti?',
  'Kto z nás najčastejšie povie „to bola moja posledná“?',
  'Kto z nás by vyhral súťaž v karaoke?',
  'Kto z nás má najväčšiu zbierku zbytočností?',
  'Kto z nás by bol najlepší kuchár?',
  'Kto z nás najčastejšie mešká do práce?',
  'Kto z nás by sa ako prvý pohádal s navigáciou?',
  'Kto z nás najdlhšie vydrží mlčať?',
  'Kto z nás by vyhral v hádaní pesničiek?',
  'Kto z nás najčastejšie zje posledný kúsok?',
  'Kto z nás by bol najhorší šofér na dlhej ceste?',
  'Kto z nás sa najrýchlejšie spriatelí s cudzím človekom?',
  'Kto z nás by ako prvý stratil kľúče?',
  'Kto z nás najčastejšie pozerá do telefónu pri stole?',
  'Kto z nás by vyhral v jedení pálivého?',
  'Kto z nás má najdivnejšie sny?',
  'Kto z nás by bol najlepší učiteľ?',
  'Kto z nás najčastejšie zabudne dáždnik?',
  'Kto z nás by prežil hororový film ako prvý?',
  'Kto z nás najhlasnejšie kýcha?',
  'Kto z nás by ako prvý začal tancovať na stole?',
  'Kto z nás najčastejšie kupuje veci, čo nepotrebuje?',
  'Kto z nás by vyhral v behu na autobus?',
  'Kto z nás má najlepšie výhovorky?',
  'Kto z nás by bol najprísnejší rodič?',
  'Kto z nás najčastejšie zaspí na gauči?',
  'Kto z nás by sa ako prvý priznal k chybe?',
  'Kto z nás najdlhšie vyberá film na večer?',
  'Kto z nás by vyhral v stolnom futbale?',
  'Kto z nás najčastejšie hovorí „ja som to hovoril“?',
  'Kto z nás by bol najlepší sprievodca po meste?',
  'Kto z nás má najväčší apetít po polnoci?',
  'Kto z nás by ako prvý vyskúšal extrémny šport?',
  'Kto z nás najčastejšie zabúda mená ľudí?',
  'Kto z nás by vyhral súťaž o najhorší vtip?',
  'Kto z nás sa najrýchlejšie červená?',
  'Kto z nás by bol najlepší kamarát do dažďa?',
  'Kto z nás najčastejšie prejedá nervy?',
  'Kto z nás by ako prvý objednal pizzu o tretej ráno?',
  'Kto z nás má najdlhší spánok cez víkend?',
  'Kto z nás by vyhral v pamätaní si textov pesničiek?',
  'Kto z nás najčastejšie stratí ponožku?',
  'Kto z nás by bol najhorší spolubývajúci?',
  'Kto z nás sa najčastejšie smeje v nevhodnej chvíli?',
  'Kto z nás by ako prvý vyhral v lotérii a hneď to minul?',
  'Kto z nás najdlhšie vydrží v saune?',
  'Kto z nás by bol najlepší moderátor kvízu?',
  'Kto z nás najčastejšie kontroluje počasie?',
  'Kto z nás by sa ako prvý stratil v nákupnom centre?',
  'Kto z nás má najväčšie srdce?',
  'Kto z nás by vyhral v jedení citróna bez grimasy?',
  'Kto z nás najčastejšie hovorí nahlas svoje myšlienky?',
  'Kto z nás by bol najlepší kapitán lode?',
  'Kto z nás najrýchlejšie zje celú čokoládu?',
  'Kto z nás by ako prvý začal spievať ľudovky?',
  'Kto z nás má najhoršiu orientáciu v priestore?',
  'Kto z nás by vyhral v pretekoch na kolobežke?',
  'Kto z nás najčastejšie zabudne vypnúť svetlo?',
  'Kto z nás by bol najvtipnejší stand-up komik?',
  'Kto z nás sa najdlhšie sprchuje?',
  'Kto z nás by ako prvý vyskúšal nové jedlo?',
  'Kto z nás najčastejšie pije vodu z cudzieho pohára?',
  'Kto z nás by vyhral v hode šípkami?',
  'Kto z nás má najväčšiu trpezlivosť?',
  'Kto z nás by bol najlepší hasič?',
  'Kto z nás najčastejšie zaspí s telefónom v ruke?',
  'Kto z nás by ako prvý začal plánovať dovolenku?',
  'Kto z nás najdlhšie rozpráva po telefóne?',
  'Kto z nás by vyhral v jedení zmrzliny?',
  'Kto z nás sa najrýchlejšie nahnevá v zápche?',
  'Kto z nás by bol najhorší kaderník?',
  'Kto z nás najčastejšie zabudne, kde zaparkoval?',
  'Kto z nás by ako prvý skočil do bazéna oblečený?',
  'Kto z nás má najväčší talent na napodobňovanie?',
  'Kto z nás by vyhral v súťaži o najdlhší smiech?',
  'Kto z nás najčastejšie hovorí „počkaj, ešte niečo“?',
  'Kto z nás by bol najlepší sprievodca v krčme?',
  'Kto z nás sa najčastejšie budí pred budíkom?',
  'Kto z nás by ako prvý zjedol posledný chips?',
  'Kto z nás má najlepšiu pamäť na tváre?',
  'Kto z nás by vyhral v pretekoch v jedení langoša?',
  'Kto z nás najčastejšie mešká na stretnutie s nami?',
  'Kto z nás by bol najodvážnejší v tme?',
  'Kto z nás sa najčastejšie ospravedlňuje?',
  'Kto z nás by ako prvý začal hrať na gitare pri ohni?',
  'Kto z nás má najväčší poriadok v taške?',
  'Kto z nás by vyhral v hádaní filmových hlášok?',
  'Kto z nás najčastejšie zabudne nabíjačku?',
  'Kto z nás by bol najlepší rozhodca?',
  'Kto z nás sa najdlhšie rozhoduje v reštaurácii?',
  'Kto z nás by ako prvý prišiel na pomoc o polnoci?',
  'Kto z nás má najväčší smiech v miestnosti?',
  'Kto z nás by vyhral v súťaži o najlepšiu grimasu?',
  'Kto z nás najčastejšie hovorí pravdu, aj keď bolí?',
  'Kto z nás by bol kráľom alebo kráľovnou večera?',
]
function emptyKtoState(): KtoState {
  return { phase: 'lobby', round: 0, totalRounds: 10, question: '', used: [], votes: {}, counts: {}, lastPoints: {}, topIds: [], winnerIds: [], titles: {}, familyMode: false }
}
function setupKtoRound(k: KtoState): void {
  const bank = k.familyMode ? KTO_QUESTIONS.filter((x) => isFamilySafeText(x)) : KTO_QUESTIONS
  const pool = bank.filter((x) => !k.used.includes(x))
  k.question = pickRandom(pool.length ? pool : bank)
  k.used = [...k.used, k.question]
  k.votes = {}; k.counts = {}; k.lastPoints = {}; k.topIds = []
  k.phase = 'voting'
}
function revealKto(k: KtoState): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const t of Object.values(k.votes)) counts[t] = (counts[t] ?? 0) + 1
  k.counts = counts
  const max = Math.max(0, ...Object.values(counts))
  k.topIds = Object.entries(counts).filter(([, c]) => c === max && max > 0).map(([id]) => id)
  const points: Record<string, number> = {}
  for (const [voter, target] of Object.entries(k.votes)) {
    if (voter !== target && k.topIds.includes(target)) points[voter] = (points[voter] ?? 0) + 1
  }
  for (const id of k.topIds) {
    points[id] = (points[id] ?? 0) + 2
    k.titles = { ...k.titles, [id]: (k.titles[id] ?? 0) + 1 }
  }
  k.lastPoints = points
  k.phase = 'reveal'
  return points
}
function ktoView(state: AsociacieState | null, me: Player, players: Player[]): KtoView | null {
  const k = state?.kto
  if (!k) return null
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  const revealed = k.phase === 'reveal' || k.phase === 'finished'
  const titleEntries = Object.entries(k.titles ?? {}).sort((a, b) => b[1] - a[1])
  return {
    phase: k.phase, round: k.round, totalRounds: k.totalRounds, question: k.question,
    myVoteName: k.votes?.[me.id] ? nameOf(k.votes[me.id]) : null,
    votedCount: Object.keys(k.votes ?? {}).length,
    votedNames: Object.keys(k.votes ?? {}).map(nameOf),
    results: revealed ? Object.entries(k.counts ?? {}).map(([id, votes]) => ({ name: nameOf(id), votes, top: k.topIds.includes(id), mine: k.votes?.[me.id] === id })).sort((a, b) => b.votes - a.votes) : [],
    lastPoints: revealed ? Object.entries(k.lastPoints ?? {}).map(([id, points]) => ({ name: nameOf(id), points })) : [],
    topNames: revealed ? k.topIds.map(nameOf) : [],
    winnerNames: (k.winnerIds ?? []).map(nameOf),
    mostTitlesName: titleEntries[0] ? nameOf(titleEntries[0][0]) : null,
    mostTitlesCount: titleEntries[0]?.[1] ?? 0,
    familyMode: !!k.familyMode,
  }
}
async function startKtoGame(game: Game, players: Player[], prev: AsociacieState): Promise<void> {
  const state = cloneModeState(prev)
  const total = prev.kto?.totalRounds ?? 10
  state.kto = { ...emptyKtoState(), totalRounds: total, round: 1, familyMode: !!prev.kto?.familyMode }
  setupKtoRound(state.kto)
  state.phase = 'writing'; state.round = 1
  state.version = prev.version + 1
  await writeModeState(game.id, 'asociacie_state', state)
  void players
}
export async function initKto(code: string, token: string): Promise<void> {
  // Daniel hru odblokoval 18. 12. 2026.
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru zakladá hostiteľ.')
  if (game.mode !== 'asociacie' || game.status !== 'lobby') throw new Error('Kto z nás? sa zakladá pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => { s.kto = emptyKtoState(); return s })
}
export async function updateKtoSettings(code: string, token: string, opts: { totalRounds?: number; familyMode?: boolean }): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.kto) return null
    if (opts.totalRounds !== undefined) {
      if (![5, 10, 15].includes(opts.totalRounds)) throw new Error('Počet kôl je 5, 10 alebo 15.')
      s.kto.totalRounds = opts.totalRounds
    }
    if (opts.familyMode !== undefined) s.kto.familyMode = opts.familyMode === true
    return s
  })
}
export async function voteKto(code: string, token: string, targetId: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  const players = await fetchPlayers(game.id)
  if (players.length < 2) throw new Error(WAITING_MSG)
  if (!players.some((p) => p.id === targetId)) throw new Error('Taký hráč tu nie je.')
  if (targetId === me.id) throw new Error('Za seba sa hlasovať nedá.')
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    points = {}
    if (!s.kto || s.kto.phase !== 'voting' || s.kto.votes[me.id]) return null
    s.kto.votes = { ...s.kto.votes, [me.id]: targetId }
    if (players.every((p) => s.kto!.votes[p.id])) points = revealKto(s.kto)
    return s
  })
  if (!changed) throw new Error('Už si hlasoval, alebo kolo práve nebeží.')
  await applyPoints(points)
}
export async function nextKtoRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  const players = await fetchPlayers(game.id)
  let finished = false
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    points = {}
    finished = false
    if (!s.kto) return null
    if (s.kto.phase === 'voting') {
      if (!me.is_host || Object.keys(s.kto.votes).length === 0) return null
      points = revealKto(s.kto)
      return s
    }
    if (s.kto.phase !== 'reveal') return null
    if (s.kto.round >= s.kto.totalRounds) {
      s.kto.phase = 'finished'; s.phase = 'finished'
      s.kto.winnerIds = leadersOf(players); s.winnerIds = s.kto.winnerIds
      finished = true
    } else {
      s.kto.round += 1; s.round = s.kto.round
      setupKtoRound(s.kto)
    }
    return s
  })
  if (!changed) throw new Error('Kolo ešte neskončilo.')
  await applyPoints(points)
  if (finished) await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
}

// --- ⚡ Bleskové slová (13. hra, dávka 5, 18. 12. 2026) ----------------------
// Kategória + písmeno, 30 sekúnd na jedno slovo. Jedinečné slovo +3,
// rovnaké ako niekto iný +1, najrýchlejšie jedinečné ešte +1 bleskový
// bonus. Appka kontroluje, či slovo patrí do kategórie a na písmeno
// (banka ?BLIZKO! + slovenský slovník + doplnkové zoznamy); preklep
// opraví na uznané slovo, aby sa nerátal ako jedinečné. Dlaždica je
// zablokovaná ako Už čoskoro, kým Daniel hru neschváli; v test režime
// (?test=1) sa dá otestovať.
function emptyBleskState(): BleskState {
  return { phase: 'lobby', round: 0, totalRounds: 8, category: '', letter: '', used: [], answers: {}, endsAt: null, lastPoints: {}, uniqueCounts: {}, winnerIds: [] }
}
function setupBleskRound(b: BleskState): void {
  // Len kategórie a písmená s dosť uznanými slovami, aby kolo
  // nebolo nemožné po zavedení kontroly slov.
  const pool = bleskRoundOptions(b.used)
  const picked = pickRandom(pool)
  b.category = picked.category
  b.letter = picked.letter
  b.used = [...b.used, b.category]
  b.answers = {}; b.lastPoints = {}
  b.endsAt = new Date(Date.now() + 30000).toISOString()
  b.phase = 'writing'
}
function revealBlesk(b: BleskState): Record<string, number> {
  const groups = new Map<string, string[]>()
  for (const [id, a] of Object.entries(b.answers)) {
    const key = bleskGroupKey(a.canonical ?? a.text)
    groups.set(key, [...(groups.get(key) ?? []), id])
  }
  const points: Record<string, number> = {}
  let fastestUnique: string | null = null
  let fastestAt = Infinity
  for (const [id, a] of Object.entries(b.answers)) {
    const unique = (groups.get(bleskGroupKey(a.canonical ?? a.text)) ?? []).length === 1
    points[id] = unique ? 3 : 1
    if (unique) {
      b.uniqueCounts = { ...b.uniqueCounts, [id]: (b.uniqueCounts[id] ?? 0) + 1 }
      const at = Date.parse(a.at)
      if (at < fastestAt) { fastestAt = at; fastestUnique = id }
    }
  }
  if (fastestUnique) points[fastestUnique] += 1
  b.lastPoints = points
  b.endsAt = null
  b.phase = 'reveal'
  return points
}
function bleskView(state: AsociacieState | null, me: Player, players: Player[]): BleskView | null {
  const b = state?.blesk
  if (!b) return null
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  const revealed = b.phase === 'reveal' || b.phase === 'finished'
  const groups = new Map<string, number>()
  for (const a of Object.values(b.answers ?? {})) { const key = bleskGroupKey(a.canonical ?? a.text); groups.set(key, (groups.get(key) ?? 0) + 1) }
  const sorted = Object.entries(b.answers ?? {}).sort((x, y) => Date.parse(x[1].at) - Date.parse(y[1].at))
  const fastestId = sorted.find(([, a]) => groups.get(bleskGroupKey(a.canonical ?? a.text)) === 1)?.[0] ?? null
  const uniqueEntries = Object.entries(b.uniqueCounts ?? {}).sort((x, y) => y[1] - x[1])
  return {
    phase: b.phase, round: b.round, totalRounds: b.totalRounds,
    category: b.category, letter: b.letter, endsAt: b.endsAt,
    myAnswer: b.answers?.[me.id]?.canonical ?? b.answers?.[me.id]?.text ?? null,
    myOriginal: b.answers?.[me.id]?.text ?? null,
    myCorrected: !!b.answers?.[me.id]?.corrected,
    answeredCount: Object.keys(b.answers ?? {}).length,
    answeredNames: Object.keys(b.answers ?? {}).map(nameOf),
    results: revealed ? sorted.map(([id, a]) => ({
      name: nameOf(id), text: a.text, canonical: a.canonical ?? a.text, corrected: !!a.corrected,
      points: b.lastPoints?.[id] ?? 0,
      unique: groups.get(bleskGroupKey(a.canonical ?? a.text)) === 1, fastest: id === fastestId, mine: id === me.id,
    })) : [],
    winnerNames:
      b.phase === 'finished' && b.solo && b.appScore > Math.max(0, ...players.map((p) => p.total_points))
        ? ['Appka']
        : (b.winnerIds ?? []).map(nameOf),
    mostUniqueName: uniqueEntries[0] ? nameOf(uniqueEntries[0][0]) : null,
    mostUniqueCount: uniqueEntries[0]?.[1] ?? 0,
  }
}
async function startBleskGame(game: Game, players: Player[], prev: AsociacieState): Promise<void> {
  const state = cloneModeState(prev)
  const total = prev.blesk?.totalRounds ?? 8
  state.blesk = { ...emptyBleskState(), totalRounds: total, round: 1 }
  setupBleskRound(state.blesk)
  state.phase = 'writing'; state.round = 1
  state.version = prev.version + 1
  await writeModeState(game.id, 'asociacie_state', state)
  void players
}
export async function initBlesk(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru zakladá hostiteľ.')
  if (game.mode !== 'asociacie' || game.status !== 'lobby') throw new Error('Bleskové slová sa zakladajú pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => { s.blesk = emptyBleskState(); return s })
}
export async function updateBleskSettings(code: string, token: string, opts: { totalRounds?: number }): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.blesk) return null
    if (opts.totalRounds !== undefined) {
      if (![5, 8, 12].includes(opts.totalRounds)) throw new Error('Počet kôl je 5, 8 alebo 12.')
      s.blesk.totalRounds = opts.totalRounds
    }
    return s
  })
}
export async function submitBleskWord(code: string, token: string, text: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  const players = await fetchPlayers(game.id)
  if (players.length < 2) throw new Error(WAITING_MSG)
  const clean = String(text ?? '').trim().replace(/\s+/g, ' ')
  if (clean.length < 2 || clean.length > 30) throw new Error('Slovo musí mať 2–30 znakov.')
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    points = {}
    if (!s.blesk || s.blesk.phase !== 'writing' || s.blesk.answers[me.id]) return null
    if (s.blesk.endsAt && Date.now() > Date.parse(s.blesk.endsAt)) return null
    const validation = validateBleskWord(s.blesk.category, s.blesk.letter, clean)
    if (!validation.ok) throw new Error(validation.message)
    s.blesk.answers = {
      ...s.blesk.answers,
      [me.id]: { text: clean, canonical: validation.canonical, corrected: validation.corrected, at: new Date().toISOString() },
    }
    if (players.every((pl) => s.blesk!.answers[pl.id])) points = revealBlesk(s.blesk)
    return s
  })
  if (!changed) throw new Error('Už si odpovedal, alebo kolo práve nebeží.')
  await applyPoints(points)
}
export async function revealBleskRound(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    points = {}
    if (!s.blesk || s.blesk.phase !== 'writing') return null
    if (s.blesk.endsAt && Date.now() < Date.parse(s.blesk.endsAt)) return null
    points = revealBlesk(s.blesk)
    return s
  })
  if (!changed) throw new Error('Kolo ešte beží.')
  await applyPoints(points)
}
export async function nextBleskRound(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  const players = await fetchPlayers(game.id)
  let finished = false
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    finished = false
    if (!s.blesk || s.blesk.phase !== 'reveal') return null
    if (s.blesk.round >= s.blesk.totalRounds) {
      s.blesk.phase = 'finished'; s.phase = 'finished'
      s.blesk.winnerIds = leadersOf(players); s.winnerIds = s.blesk.winnerIds
      finished = true
    } else {
      s.blesk.round += 1; s.round = s.blesk.round
      setupBleskRound(s.blesk)
    }
    return s
  })
  if (!changed) throw new Error('Kolo ešte neskončilo.')
  if (finished) await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
}


// --- 🎱 Bingo (22. 12. 2026, brožúra brozura-bingo) -----------------------
// 1–10 hráčov (sólo proti appke), karta 5×5, čísla 1–75 (B/I/N/G/O),
// stred zadarmo. Hostiteľ spúšťa hru aj losovanie, tempo nastaví on,
// losovanie sa dá pozastaviť. Číslo sa ukáže veľké, NEČÍTA sa nahlas
// (poznámka Daniela). Hráč označuje sám ťuknutím, len vylosované čísla,
// chybné označenie vie zrušiť; appka číslo na karte NEzvýrazňuje (nie).
// Výhry: rad/stĺpec 10 b, diagonála 15 b, rohy 15 b, X 30 b, rámik 40 b,
// celá karta 50 b + rýchlostný bonus. Tlačidlo BINGO! appka skontroluje;
// falošné BINGO = vynechá ďalšie 3 losovania. Hrá sa o 1.–3. miesto,
// rovnaký počet losovaní = rovnaké miesto (obaja vyhrajú). Kolá 1/3/5
// alebo cieľové skóre. Zlaté číslo občas dá +5 tomu, kto ho má na karte.
// Bez tímov, bez výmeny karty, bez žolíka, bez dennej výzvy (nie);
// TV a moderátorská obrazovka neskôr; tematické bingo neskôr.

function emptyBingoState(): BingoState {
  return {
    phase: 'lobby', round: 0, totalRounds: 3, lengthMode: 'rounds', targetScore: 100,
    cardsPerPlayer: 1, tempoSeconds: 5, pattern: 'any',
    cards: {}, marked: {}, drawn: [], golden: [], paused: false, nextDrawAt: null,
    claims: [], penaltyUntil: {}, falseClaims: {},
    solo: false, appCard: null, appScore: 0, winnerIds: [], lastPoints: {},
  }
}

function bingoPlacesNeeded(b: BingoState, playerCount: number): number {
  if (b.solo) return 1
  return Math.min(3, Math.max(1, playerCount))
}

function setupBingoRound(b: BingoState, players: Player[]): void {
  b.cards = {}
  b.marked = {}
  for (const pl of players) {
    b.cards[pl.id] = Array.from({ length: b.cardsPerPlayer }, () => makeBingoCard())
    b.marked[pl.id] = []
  }
  b.solo = players.length === 1
  b.appCard = b.solo ? makeBingoCard() : null
  b.drawn = []
  b.golden = []
  b.claims = []
  b.penaltyUntil = {}
  b.falseClaims = {}
  b.lastPoints = {}
  b.paused = false
  b.nextDrawAt = null
  b.phase = 'ready'
}

async function startBingoGame(game: Game, players: Player[], prev: AsociacieState): Promise<void> {
  const state = cloneModeState(prev)
  const keep = prev.bingo ?? emptyBingoState()
  state.bingo = { ...emptyBingoState(), ...keep, round: 1, appScore: 0, winnerIds: [] }
  state.symbol = null
  setupBingoRound(state.bingo, players)
  state.phase = 'writing'
  state.round = 1
  state.winnerIds = []
  state.version = prev.version + 1
  await writeModeState(game.id, 'asociacie_state', state)
}

/** Nový/vrátený hráč počas hry dostane kartu (brožúra d5). */
async function ensureBingoCards(gameId: string, playerIds: string[]): Promise<void> {
  await updateModeState<AsociacieState>(gameId, 'asociacie_state', (s) => {
    if (!s.bingo || s.bingo.phase === 'lobby' || s.bingo.phase === 'finished') return null
    let changed = false
    for (const id of playerIds) {
      if (!s.bingo.cards[id]) {
        s.bingo.cards[id] = Array.from({ length: s.bingo.cardsPerPlayer }, () => makeBingoCard())
        s.bingo.marked[id] = s.bingo.marked[id] ?? []
        changed = true
      }
    }
    return changed ? s : null
  })
}

function bingoView(state: AsociacieState | null, me: Player, players: Player[]): BingoView | null {
  const b = state?.bingo
  if (!b) return null
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  const current = b.drawn.length ? b.drawn[b.drawn.length - 1] : null
  return {
    phase: b.phase, round: b.round, totalRounds: b.totalRounds,
    lengthMode: b.lengthMode, targetScore: b.targetScore,
    cardsPerPlayer: b.cardsPerPlayer, tempoSeconds: b.tempoSeconds,
    pattern: b.pattern, patternLabel: BINGO_PATTERN_LABELS[b.pattern],
    myCards: b.cards[me.id] ?? [], myMarked: b.marked[me.id] ?? [],
    drawn: b.drawn, current,
    currentLabel: current != null ? `${bingoLetter(current)} ${current}` : null,
    golden: b.golden, paused: b.paused, nextDrawAt: b.nextDrawAt,
    claims: b.claims,
    myPenaltyLeft: Math.max(0, (b.penaltyUntil[me.id] ?? 0) - b.drawn.length),
    solo: b.solo, appCard: b.appCard,
    appMarked: b.solo ? b.drawn.filter((n) => b.appCard?.includes(n)) : [],
    appScore: b.appScore,
    winnerNames: (b.winnerIds ?? []).map(nameOf),
    lastPoints: Object.entries(b.lastPoints ?? {}).map(([id, points]) => ({ name: nameOf(id), points })),
  }
}

export async function initBingo(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru zakladá hostiteľ.')
  if (game.mode !== 'asociacie' || game.status !== 'lobby') throw new Error('Bingo sa zakladá pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    s.bingo = emptyBingoState()
    s.symbol = null
    return s
  })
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
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.bingo) return null
    if (opts.totalRounds !== undefined) {
      if (![1, 3, 5].includes(opts.totalRounds)) throw new Error('Počet kôl je 1, 3 alebo 5.')
      s.bingo.totalRounds = opts.totalRounds
    }
    if (opts.lengthMode !== undefined) {
      if (!['rounds', 'target'].includes(opts.lengthMode)) throw new Error('Neznámy režim dĺžky hry.')
      s.bingo.lengthMode = opts.lengthMode
    }
    if (opts.targetScore !== undefined) {
      if (![50, 100, 150].includes(opts.targetScore)) throw new Error('Cieľové skóre je 50, 100 alebo 150.')
      s.bingo.targetScore = opts.targetScore
    }
    if (opts.cardsPerPlayer !== undefined) {
      if (![1, 2].includes(opts.cardsPerPlayer)) throw new Error('Počet kariet je 1 alebo 2.')
      s.bingo.cardsPerPlayer = opts.cardsPerPlayer
    }
    if (opts.tempoSeconds !== undefined) {
      if (![3, 5, 8, 12].includes(opts.tempoSeconds)) throw new Error('Tempo je 3, 5, 8 alebo 12 sekúnd.')
      s.bingo.tempoSeconds = opts.tempoSeconds
    }
    if (opts.pattern !== undefined) {
      if (!(opts.pattern in BINGO_PATTERN_LABELS)) throw new Error('Neznámy vzor.')
      s.bingo.pattern = opts.pattern
    }
    return s
  })
}

/** Hostiteľ spustí/pozastaví/obnoví losovanie, alebo vylosuje hneď. */
export async function bingoDrawControl(
  code: string,
  token: string,
  action: 'start' | 'pause' | 'resume' | 'drawNow',
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Losovanie ovláda hostiteľ.')
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  const players = await fetchPlayers(game.id)
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    points = {}
    const b = s.bingo
    if (!b) return null
    if (action === 'start') {
      if (b.phase !== 'ready') return null
      b.phase = 'drawing'
      b.paused = false
      points = drawBingoNumber(b, players)
      return s
    }
    if (b.phase !== 'drawing') return null
    if (action === 'pause') {
      if (b.paused) return null
      b.paused = true
      b.nextDrawAt = null
      return s
    }
    if (action === 'resume') {
      if (!b.paused) return null
      b.paused = false
      b.nextDrawAt = new Date(Date.now() + b.tempoSeconds * 1000).toISOString()
      return s
    }
    // drawNow — automatické losovanie z telefónu hostiteľa po tempe.
    // Tempo vynucuje server: pred nextDrawAt sa nelosuje (spam tlačidla
    // by vylosoval všetky čísla naraz); malá tolerancia na sieť/hodiny.
    if (b.paused) return null
    if (b.nextDrawAt && Date.now() < Date.parse(b.nextDrawAt) - 250) return null
    points = drawBingoNumber(b, players)
    return s
  })
  if (!changed) throw new Error('Losovanie teraz nejde posunúť.')
  await applyPoints(points)
}

/** Vylosuje jedno číslo; vráti body za zlaté číslo. Môže ukončiť kolo. */
function drawBingoNumber(b: BingoState, players: Player[]): Record<string, number> {
  const points: Record<string, number> = {}
  if (b.drawn.length >= 75) {
    b.phase = 'roundEnd'
    b.nextDrawAt = null
    return points
  }
  const remaining: number[] = []
  for (let n = 1; n <= 75; n++) if (!b.drawn.includes(n)) remaining.push(n)
  const n = remaining[Math.floor(Math.random() * remaining.length)]
  b.drawn = [...b.drawn, n]
  // Zlaté číslo občas (asi každé 12. losovanie): +5 tomu, kto ho má na karte.
  if (b.drawn.length % 12 === 0) {
    b.golden = [...b.golden, n]
    for (const pl of players) {
      if ((b.cards[pl.id] ?? []).some((card) => card.includes(n))) {
        points[pl.id] = (points[pl.id] ?? 0) + 5
        b.lastPoints[pl.id] = (b.lastPoints[pl.id] ?? 0) + 5
      }
    }
    if (b.solo && b.appCard?.includes(n)) b.appScore += 5
  }
  // Sólo: appka si označuje sama a BINGO zakričí hneď, keď vzor má.
  if (b.solo && b.appCard && b.claims.length === 0) {
    const win = bingoWin(b.appCard, new Set(b.drawn), b.pattern)
    if (win) {
      const pts = bingoPlacePoints(win.points + bingoSpeedBonus(b.drawn.length), 1)
      b.appScore += pts
      b.claims = [{
        playerId: 'app', name: 'Appka', place: 1, pattern: win.pattern,
        patternLabel: BINGO_PATTERN_LABELS[win.pattern], cardIndex: 0,
        cells: win.cells, card: b.appCard, points: pts,
        drawnCount: b.drawn.length, at: new Date().toISOString(),
      }]
      b.phase = 'roundEnd'
      b.nextDrawAt = null
      return points
    }
  }
  if (b.drawn.length >= 75) {
    b.phase = 'roundEnd'
    b.nextDrawAt = null
  } else {
    b.nextDrawAt = new Date(Date.now() + b.tempoSeconds * 1000).toISOString()
  }
  return points
}

/** Hráč si sám označí/zruší vylosované číslo na svojej karte. */
export async function markBingoNumber(code: string, token: string, n: number): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  if (!Number.isInteger(n) || n < 1 || n > 75) throw new Error('Zlé číslo.')
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    const b = s.bingo
    if (!b || (b.phase !== 'drawing' && b.phase !== 'ready')) return null
    if (!b.cards[me.id]) {
      b.cards[me.id] = Array.from({ length: b.cardsPerPlayer }, () => makeBingoCard())
      b.marked[me.id] = []
    }
    if (!b.cards[me.id].some((card) => card.includes(n))) return null
    if (!b.drawn.includes(n)) return null
    if ((b.penaltyUntil[me.id] ?? 0) > b.drawn.length) return null
    const marked = new Set(b.marked[me.id] ?? [])
    if (marked.has(n)) marked.delete(n)
    else marked.add(n)
    b.marked[me.id] = [...marked]
    return s
  })
  if (!changed) {
    throw new Error('Toto číslo sa teraz nedá označiť — buď ešte nepadlo, nie je na tvojej karte, alebo vynechávaš losovania po falošnom BINGU.')
  }
}

/** Veľké tlačidlo BINGO! — appka výhru skontroluje. */
export async function claimBingo(code: string, token: string): Promise<{ ok: boolean; message: string }> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  const players = await fetchPlayers(game.id)
  let result = { ok: false, message: 'BINGO neplatí.' }
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    // Reset pri každom CAS pokuse: inak po konflikte zostali body
    // z prvého pokusu a pripísali sa aj pri „už platí“/penalte (phantom).
    points = {}
    result = { ok: false, message: 'BINGO neplatí.' }
    const b = s.bingo
    if (!b) return null
    // Duplicitné BINGO! (dvojklik / súbeh s posledným miestom, ktoré
    // kolo ukončilo) nesmie skončiť chybou ani druhým ukončením:
    // vlastné platné BINGO platí aj po konci kola.
    if (b.claims.some((c) => c.playerId === me.id)) {
      result = { ok: true, message: 'Tvoje BINGO už platí.' }
      return null
    }
    if (b.phase !== 'drawing') {
      result = {
        ok: false,
        message: b.phase === 'roundEnd' || b.phase === 'finished' ? 'Kolo už skončilo.' : 'Losovanie ešte nebeží.',
      }
      return null
    }
    if ((b.penaltyUntil[me.id] ?? 0) > b.drawn.length) {
      result = { ok: false, message: `Po falošnom BINGU vynechávaš ešte ${(b.penaltyUntil[me.id] ?? 0) - b.drawn.length} losovaní.` }
      return null
    }
    const marked = new Set(b.marked[me.id] ?? [])
    let best: { win: NonNullable<ReturnType<typeof bingoWin>>; cardIndex: number } | null = null
    ;(b.cards[me.id] ?? []).forEach((card, cardIndex) => {
      const win = bingoWin(card, marked, b.pattern)
      if (win && (!best || win.points > best.win.points)) best = { win, cardIndex }
    })
    if (!best) {
      // Falošné BINGO: trest — vynechá ďalšie 3 losovania.
      b.penaltyUntil[me.id] = b.drawn.length + 3
      b.falseClaims[me.id] = (b.falseClaims[me.id] ?? 0) + 1
      result = { ok: false, message: 'Falošné BINGO! Vynechávaš ďalšie 3 losovania.' }
      return s
    }
    const found = best as { win: NonNullable<ReturnType<typeof bingoWin>>; cardIndex: number }
    // Rovnaký počet losovaní ako predchádzajúce BINGO = rovnaké miesto.
    const sameDraw = b.claims.filter((c) => c.drawnCount === b.drawn.length)
    const place = sameDraw.length ? sameDraw[0].place : new Set(b.claims.map((c) => c.place)).size + 1
    const pts = bingoPlacePoints(found.win.points + bingoSpeedBonus(b.drawn.length), place)
    b.claims = [...b.claims, {
      playerId: me.id, name: me.name, place, pattern: found.win.pattern,
      patternLabel: BINGO_PATTERN_LABELS[found.win.pattern], cardIndex: found.cardIndex,
      cells: found.win.cells, card: b.cards[me.id][found.cardIndex], points: pts,
      drawnCount: b.drawn.length, at: new Date().toISOString(),
    }]
    b.lastPoints[me.id] = (b.lastPoints[me.id] ?? 0) + pts
    points = { [me.id]: pts }
    result = { ok: true, message: `BINGO! ${BINGO_PATTERN_LABELS[found.win.pattern]} za ${pts} bodov.` }
    const places = new Set(b.claims.map((c) => c.place)).size
    if (places >= bingoPlacesNeeded(b, players.length)) {
      b.phase = 'roundEnd'
      b.nextDrawAt = null
    }
    return s
  })
  if (!changed && !result.ok && result.message === 'BINGO neplatí.') {
    throw new Error('BINGO sa teraz nedá zakričať.')
  }
  await applyPoints(points)
  return result
}

/** Hostiteľ posunie hru po konci kola: ďalšie kolo alebo finále. */
export async function nextBingoRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Ďalšie kolo spúšťa hostiteľ.')
  if (game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  // Idempotencia: opakované volanie po finále (dvojklik, retry po
  // výpadku, druhý telefón hostiteľa) hru neukončí druhý raz ani
  // neskončí chybou — finále už prebehlo.
  if (game.status === 'finished') {
    const st = parseModeState<AsociacieState>(game.asociacie_state)
    if (st?.bingo?.phase === 'finished') return
    throw new Error('Hra práve nebeží.')
  }
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const players = await fetchPlayers(game.id)
  let finished = false
  let alreadyAdvanced = false
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    finished = false
    alreadyAdvanced = false
    const b = s.bingo
    if (!b) return null
    // Kolo už posunulo predchádzajúce volanie (ready/drawing ďalšieho
    // kola, prípadne finished): duplicitné volanie je no-op, nie chyba
    // a nie druhé ukončenie. CAS v updateModeState zároveň zaručí, že
    // zo súbežných volaní prejde len jedno.
    if (b.phase !== 'roundEnd') {
      alreadyAdvanced = true
      return null
    }
    const maxScore = Math.max(0, ...players.map((p) => p.total_points))
    const targetReached = b.lengthMode === 'target' && maxScore >= b.targetScore
    const roundsDone = b.lengthMode === 'rounds' && b.round >= b.totalRounds
    if (targetReached || roundsDone) {
      b.phase = 'finished'
      b.winnerIds = leadersOf(players)
      s.phase = 'finished'
      s.winnerIds = b.winnerIds
      finished = true
    } else {
      b.round += 1
      s.round = b.round
      setupBingoRound(b, players)
    }
    return s
  })
  if (!changed) {
    if (alreadyAdvanced) return
    throw new Error('Kolo ešte neskončilo.')
  }
  if (finished) {
    // Remíza na konci → rozstrel ako v ostatných hrách (brožúra d65).
    const freshPlayers = await fetchPlayers(game.id)
    const scores = new Map(freshPlayers.map((p) => [p.id, p.total_points]))
    if (!(await tryStartTiebreak(game, freshPlayers, [], scores))) {
      await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    }
  }
}


// --- ♟️ Človeče nehnevaj sa (31. 12. 2026, brožúra 35/35) ----------------
// 2–6 hráčov, každý na svojom telefóne; 2–4 vždy klasická
// štvorhráčska doska (40), 5–6 väčšia šesťhráčska (60). Sólo s
// výberom počtu botov, diváci len pozerajú (napr. TV). Klasické
// pravidlá: šestka = nasadenie + hod navyše, tri pokusy na šestku
// kým sú všetky figúrky doma, vyhadzovanie, blokáda vlastných
// figúrok, odraz od konca cieľa, na domček súpera sa nestáva, výhra = 4 v cieli,
// dohráva sa o 2. a 3. miesto. Bez časového limitu a bez
// automatického ťahu. Dlaždica zablokovaná ako Už čoskoro.

function cloveceNameOf(state: AsociacieState, players: Player[], id: string): string {
  const names = nameMap(players)
  if (names.has(id)) return names.get(id)!
  const botIdx = state.clovece?.botIds.indexOf(id) ?? -1
  return botIdx >= 0 ? `Bot ${botIdx + 1}` : '???'
}

async function startCloveceGame(game: Game, players: Player[], prev: AsociacieState): Promise<void> {
  const state = cloneModeState(prev)
  const keep = prev.clovece ?? emptyCloveceState()
  state.clovece = {
    ...emptyCloveceState(),
    botCount: keep.botCount,
    speed: keep.speed,
    spectatorIds: keep.spectatorIds.filter((id) => players.some((p) => p.id === id)),
  }
  state.symbol = null
  cloveceStart(state.clovece, players.map((p) => p.id))
  state.phase = 'writing'
  state.round = 1
  state.winnerIds = []
  state.version = prev.version + 1
  await writeModeState(game.id, 'asociacie_state', state)
}

function cloveceView(state: AsociacieState | null, me: Player, players: Player[]): CloveceView | null {
  const s = state?.clovece
  if (!s) return null
  const nameOf = (id: string) => cloveceNameOf(state!, players, id)
  const currentId = cloveceCurrentId(s)
  const legal = s.phase === 'playing' && s.dice !== null && currentId
    ? cloveceLegalMoves(s, currentId, s.dice).map((m) => m.pawn)
    : []
  return {
    phase: s.phase,
    botCount: s.botCount,
    speed: s.speed,
    spectatorIds: s.spectatorIds,
    spectatorNames: s.spectatorIds.map(nameOf),
    isSpectator: s.spectatorIds.includes(me.id) ||
      (s.phase !== 'lobby' && !s.order.includes(me.id)),
    track: s.track,
    order: s.order.map((id, i) => ({
      id,
      name: nameOf(id),
      color: CLOVECE_COLORS[i % CLOVECE_COLORS.length],
      colorName: CLOVECE_COLOR_NAMES[i % CLOVECE_COLOR_NAMES.length],
      isBot: s.botIds.includes(id),
      pawns: s.pawns[id] ?? [-1, -1, -1, -1],
      homeCount: (s.pawns[id] ?? []).filter((p) => p >= s.track).length,
      place: s.placements.includes(id) ? s.placements.indexOf(id) + 1 : null,
    })),
    currentId,
    currentName: currentId ? nameOf(currentId) : null,
    isMyTurn: currentId === me.id,
    currentIsBot: !!currentId && s.botIds.includes(currentId),
    dice: s.dice,
    attemptsLeft: s.attemptsLeft,
    legalPawns: legal,
    placements: s.placements.map((id) => ({ id, name: nameOf(id) })),
    lastMove: s.lastMove
      ? { ...s.lastMove, playerName: nameOf(s.lastMove.playerId),
          capturedName: s.lastMove.capturedId ? nameOf(s.lastMove.capturedId) : null }
      : null,
    lastRoll: s.lastRoll
      ? { ...s.lastRoll, playerName: nameOf(s.lastRoll.playerId) }
      : null,
    reactions: s.reactions.map((r) => ({ name: nameOf(r.playerId), emoji: r.emoji, at: r.at })),
    winnerNames: (s.winnerIds ?? []).map(nameOf),
  }
}

export async function initClovece(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru zakladá hostiteľ.')
  if (game.mode !== 'asociacie' || game.status !== 'lobby') throw new Error('Človeče sa zakladá pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    s.clovece = emptyCloveceState()
    s.symbol = null
    return s
  })
}

export async function updateCloveceSettings(
  code: string,
  token: string,
  opts: { botCount?: number; speed?: string },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.clovece) return null
    if (opts.botCount !== undefined) {
      if (![1, 2, 3, 4, 5].includes(opts.botCount)) throw new Error('Počet botov je 1 až 5.')
      s.clovece.botCount = opts.botCount
    }
    if (opts.speed !== undefined) {
      if (!['slow', 'normal', 'fast'].includes(opts.speed)) throw new Error('Neznáma rýchlosť animácií.')
      s.clovece.speed = opts.speed as CloveceSpeed
    }
    return s
  })
}

/** Divák len pozerá dosku (napr. TV) — prepínač v lobby, nie hostiteľ. */
export async function setCloveceSpectator(code: string, token: string, spectator: boolean): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'lobby') throw new Error('Divákom sa dá stať len pred štartom.')
  if (me.is_host && spectator) throw new Error('Hostiteľ nemôže byť divák — hru musí niekto spustiť.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.clovece) return null
    s.clovece.spectatorIds = spectator
      ? [...new Set([...s.clovece.spectatorIds, me.id])]
      : s.clovece.spectatorIds.filter((id) => id !== me.id)
    return s
  })
}

/** Hod kockou hráča na ťahu. */
export async function cloveceRoll(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.clovece || s.clovece.phase !== 'playing') return null
    if (cloveceCurrentId(s.clovece) !== me.id) return null
    cloveceRollLogic(s.clovece, 1 + Math.floor(Math.random() * 6))
    return s
  })
  if (!changed) throw new Error('Teraz hádže iný hráč.')
}

/** Pohyb figúrkou, ktorú si hráč vybral (žiadny automatický ťah). */
export async function cloveceMove(code: string, token: string, pawn: number): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  let finished = false
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    finished = false
    if (!s.clovece || s.clovece.phase !== 'playing') return null
    if (cloveceCurrentId(s.clovece) !== me.id) return null
    cloveceMoveLogic(s.clovece, pawn)
    finished = s.clovece.phase === 'finished'
    if (finished) {
      s.phase = 'finished'
      s.winnerIds = (s.clovece.winnerIds ?? []).filter((id) => !s.clovece!.botIds.includes(id))
    }
    return s
  })
  if (!changed) throw new Error('Touto figúrkou sa teraz pohnúť nedá.')
  if (finished) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
}

/**
 * Jeden krok bota (hod alebo pohyb) — spúšťa hostiteľov telefón
 * v intervale podľa rýchlosti animácií, aby partia stíhala sledovať
 * kocku a skákanie figúrky. Idempotentné: ak bot nie je na ťahu,
 * nič sa nestane.
 */
export async function cloveceBotStep(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) return
  if (game.status !== 'playing' || game.mode !== 'asociacie') return
  let finished = false
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    finished = false
    if (!s.clovece || s.clovece.phase !== 'playing') return null
    const current = cloveceCurrentId(s.clovece)
    if (!current || !s.clovece.botIds.includes(current)) return null
    if (s.clovece.dice === null) {
      cloveceRollLogic(s.clovece, 1 + Math.floor(Math.random() * 6))
    } else {
      const pawn = cloveceBotChoose(s.clovece, current, s.clovece.dice)
      if (pawn === null) return null
      cloveceMoveLogic(s.clovece, pawn)
    }
    finished = s.clovece.phase === 'finished'
    if (finished) {
      s.phase = 'finished'
      s.winnerIds = (s.clovece.winnerIds ?? []).filter((id) => !s.clovece!.botIds.includes(id))
    }
    return s
  })
  if (finished) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
}

/** Emodži reakcia počas hry (aj diváci). */
export async function reactClovece(code: string, token: string, emoji: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  if (!CLOVECE_REACTION_EMOJIS.includes(emoji)) throw new Error('Neznáma reakcia.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.clovece || s.clovece.phase !== 'playing') return null
    const last = s.clovece.reactions[s.clovece.reactions.length - 1]
    if (last && last.playerId === me.id && Date.now() - last.at < 700) return null
    s.clovece.reactions = [...s.clovece.reactions.slice(-29), { playerId: me.id, emoji, at: Date.now() }]
    return s
  })
}


// --- 🎭 Šarády (31. 12. 2026, zaklikaná brožúra 38/38) -------------------
// 3–10 hráčov, každý na svojom telefóne, beží v asociacie_state.
// Tímy (body tímu, háda len tím predvádzajúceho) alebo každý sám
// (bod hádajúci aj predvádzajúci). Predvádzajúci sa striedajú po
// poradí a vyberajú si z troch kariet (pantomíma/kreslenie/opis ×
// kategória × slovo za 1/2/3 body) — kategóriu appka nevyberá sama.
// Hádanie nahlas, predvádzajúci potvrdí tlačidlom na hráča, 60 s,
// preskok bez trestu, cieľ 10/15/20 alebo počet kôl. Banka je len
// na serveri (data/saradyWords.ts); tajné slovo ide len predvádzajúcemu.
// Dlaždica zablokovaná ako Už čoskoro (Bingo/Bleskové slová), v test
// režime hrateľná.

async function startSaradyGame(game: Game, players: Player[], prev: AsociacieState): Promise<void> {
  const state = cloneModeState(prev)
  const keep = prev.sarady ?? emptySaradyState()
  state.sarady = {
    ...emptySaradyState(),
    playMode: keep.playMode,
    lengthMode: keep.lengthMode,
    targetScore: keep.targetScore,
    totalRounds: keep.totalRounds,
    categories: [...keep.categories],
    familyMode: keep.familyMode,
  }
  state.symbol = null
  // Poradie predvádzania = poradie pripojenia (fetchPlayers ho drží).
  saradyStart(state.sarady, players.map((p) => p.id))
  state.phase = 'writing'
  state.round = 1
  state.winnerIds = []
  state.version = prev.version + 1
  await writeModeState(game.id, 'asociacie_state', state)
}

function saradyView(state: AsociacieState | null, me: Player, players: Player[]): SaradyView | null {
  const s = state?.sarady
  if (!s) return null
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  const performerId = saradyPerformerId(s)
  const isPerformer = performerId === me.id
  const revealWord = s.phase === 'reveal' || s.phase === 'finished'
  return {
    phase: s.phase,
    playMode: s.playMode,
    lengthMode: s.lengthMode,
    targetScore: s.targetScore,
    totalRounds: s.totalRounds,
    categories: s.categories,
    familyMode: s.familyMode,
    performerId,
    performerName: performerId ? nameOf(performerId) : null,
    order: s.order.map((id) => ({ id, name: nameOf(id), team: s.teamOf[id] ?? null })),
    teamScores: s.teamScores,
    teamMembers: [
      s.order.filter((id) => s.teamOf[id] === 0).map(nameOf),
      s.order.filter((id) => s.teamOf[id] === 1).map(nameOf),
    ],
    myTeam: s.teamOf[me.id] ?? null,
    canGuess: saradyCanGuess(s, me.id),
    turnSeq: s.turnSeq,
    choices:
      isPerformer && s.phase === 'picking' && s.choices
        ? s.choices.map((c) => ({
            method: c.method,
            category: c.category,
            categoryLabel: saradyCategoryLabel(c.category),
            word: c.word,
            points: c.points,
          }))
        : null,
    method: s.current?.method ?? null,
    category: s.current?.category ?? null,
    categoryLabel: s.current ? saradyCategoryLabel(s.current.category) : null,
    points: s.current?.points ?? null,
    word: s.current && (isPerformer || revealWord) ? s.current.word : null,
    endsAt: s.endsAt,
    strokes: s.current?.method === 'kreslenie' ? s.strokes : [],
    strokesSeq: s.strokesSeq,
    reactions: s.reactions.map((r) => ({ name: nameOf(r.playerId), emoji: r.emoji, at: r.at })),
    guesserIds: s.order.filter((id) => saradyCanGuess(s, id)),
    lastResult: s.lastResult
      ? {
          word: s.lastResult.word,
          categoryLabel: saradyCategoryLabel(s.lastResult.category),
          method: s.lastResult.method,
          points: s.lastResult.points,
          performerName: nameOf(s.lastResult.performerId),
          guesserName: s.lastResult.guesserId ? nameOf(s.lastResult.guesserId) : null,
          guessed: s.lastResult.guessed,
        }
      : null,
    stats: s.order.map((id) => ({
      id,
      name: nameOf(id),
      guessed: s.stats[id]?.guessed ?? 0,
      performed: s.stats[id]?.performed ?? 0,
      success: s.stats[id]?.success ?? 0,
      skipped: s.stats[id]?.skipped ?? 0,
    })),
    bestPerformerNames: saradyBestPerformers(s).map(nameOf),
    winnerNames: (s.winnerIds ?? []).map(nameOf),
    winnerTeam: s.winnerTeam,
    tie: s.tie,
  }
}

export async function initSarady(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru zakladá hostiteľ.')
  if (game.mode !== 'asociacie' || game.status !== 'lobby') throw new Error('Šarády sa zakladajú pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    s.sarady = emptySaradyState()
    s.symbol = null
    return s
  })
}

export async function updateSaradySettings(
  code: string,
  token: string,
  opts: {
    playMode?: 'teams' | 'solo'
    lengthMode?: 'target' | 'rounds'
    targetScore?: number
    totalRounds?: number
    categories?: string[]
    familyMode?: boolean
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.sarady) return null
    if (opts.playMode !== undefined) {
      if (!['teams', 'solo'].includes(opts.playMode)) throw new Error('Neznámy režim Šarad.')
      s.sarady.playMode = opts.playMode
    }
    if (opts.lengthMode !== undefined) {
      if (!['target', 'rounds'].includes(opts.lengthMode)) throw new Error('Neznámy režim dĺžky hry.')
      s.sarady.lengthMode = opts.lengthMode
    }
    if (opts.targetScore !== undefined) {
      if (![10, 15, 20].includes(opts.targetScore)) throw new Error('Cieľové skóre je 10, 15 alebo 20.')
      s.sarady.targetScore = opts.targetScore
    }
    if (opts.totalRounds !== undefined) {
      if (![1, 2, 3].includes(opts.totalRounds)) throw new Error('Počet kôl je 1, 2 alebo 3.')
      s.sarady.totalRounds = opts.totalRounds
    }
    if (opts.categories !== undefined) {
      const valid = SARADY_CATEGORIES.map((c) => c.id) as string[]
      const cats = [...new Set(opts.categories)].filter((c) => valid.includes(c)) as SaradyCategory[]
      if (cats.length === 0) throw new Error('Zapni aspoň jednu kategóriu.')
      s.sarady.categories = cats
    }
    if (opts.familyMode !== undefined) s.sarady.familyMode = Boolean(opts.familyMode)
    return s
  })
}

/** Predvádzajúci si vybral kartu z troch — začína 60 sekúnd. */
export async function pickSaradyCard(code: string, token: string, index: number): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  await assertEnoughPlayers(game)
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.sarady || s.sarady.phase !== 'picking') return null
    if (saradyPerformerId(s.sarady) !== me.id) return null
    saradyChoose(s.sarady, index)
    return s
  })
  if (!changed) throw new Error('Kartu teraz vybrať nejde — vyberá predvádzajúci.')
}

/** Preskok slova bez trestu (nové slovo, čas beží ďalej). */
export async function skipSaradyWord(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.sarady || s.sarady.phase !== 'performing') return null
    if (saradyPerformerId(s.sarady) !== me.id) return null
    if (saradyTimeout(s.sarady)) return s
    saradySkip(s.sarady)
    return s
  })
  if (!changed) throw new Error('Slovo teraz preskočiť nejde.')
}

/**
 * Predvádzajúci tlačidlom potvrdí hráča, ktorý uhádol nahlas.
 * Dvojklik je idempotentný: po odhalení sa body druhý raz nepripíšu.
 */
export async function confirmSaradyGuess(
  code: string,
  token: string,
  guesserId: string,
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  let points: Record<string, number> = {}
  let alreadyDone = false
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    points = {}
    alreadyDone = false
    if (!s.sarady) return null
    if (saradyPerformerId(s.sarady) !== me.id) return null
    if (s.sarady.phase === 'reveal' && s.sarady.lastResult?.guesserId === guesserId) {
      alreadyDone = true
      return null
    }
    if (s.sarady.phase !== 'performing') return null
    if (saradyTimeout(s.sarady)) return s
    points = saradyConfirmGuess(s.sarady, guesserId)
    return s
  })
  if (!changed && !alreadyDone) throw new Error('Uhádnutie teraz potvrdiť nejde.')
  await applyPoints(points)
}

/** Ďalší ťah po odhalení (hostiteľ alebo ďalší predvádzajúci) / finále. */
export async function nextSaradyTurn(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  if (game.status === 'finished') {
    const st = parseModeState<AsociacieState>(game.asociacie_state)
    if (st?.sarady?.phase === 'finished') return
    throw new Error('Hra práve nebeží.')
  }
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  await assertEnoughPlayers(game)
  let finished = false
  let alreadyAdvanced = false
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    finished = false
    alreadyAdvanced = false
    if (!s.sarady) return null
    if (s.sarady.phase !== 'reveal') {
      alreadyAdvanced = true
      return null
    }
    // Posunúť smie hostiteľ, predvádzajúci alebo ďalší v poradí.
    const performer = saradyPerformerId(s.sarady)
    const nextIdx = (s.sarady.turnIdx + 1) % Math.max(1, s.sarady.order.length)
    const nextId = s.sarady.order[nextIdx]
    if (!me.is_host && me.id !== performer && me.id !== nextId) return null
    finished = saradyNextTurn(s.sarady)
    if (finished) {
      s.phase = 'finished'
      s.winnerIds = s.sarady.winnerIds
    }
    return s
  })
  if (!changed) {
    if (alreadyAdvanced) return
    throw new Error('Ďalší ťah teraz spustiť nejde.')
  }
  if (finished) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
}

/** Emodži reakcia počas predvádzania (hádači, nie predvádzajúci). */
export async function reactSarady(code: string, token: string, emoji: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') throw new Error('Hra práve nebeží.')
  if (!SARADY_REACTION_EMOJIS.includes(emoji)) throw new Error('Neznáma reakcia.')
  const { changed } = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.sarady || s.sarady.phase !== 'performing') return null
    if (saradyPerformerId(s.sarady) === me.id) return null
    const now = Date.now()
    const mine = s.sarady.reactions.filter((r) => r.playerId === me.id)
    if (mine.length > 0 && now - mine[mine.length - 1].at < 700) return null
    s.sarady.reactions = [...s.sarady.reactions, { playerId: me.id, emoji, at: now }].slice(-30)
    return s
  })
  if (!changed) throw new Error('Reakciu teraz poslať nejde.')
}

/**
 * Ťahy kreslenia predvádzajúceho (ako Čmáranica: súradnice 0–1000).
 * Ostatní ich vidia cez polling getState; akcia nepinguje (NO_PING),
 * klient posiela najviac každých ~300 ms a len pri zmene.
 */
export async function saveSaradyStrokes(
  code: string,
  token: string,
  turnSeq: number,
  strokes: { c: string; w: number; p: number[] }[],
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') return
  const clean = sanitizeKresliStrokes(Array.isArray(strokes) ? strokes : [])
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.sarady || s.sarady.phase !== 'performing') return null
    if (s.sarady.current?.method !== 'kreslenie') return null
    if (saradyPerformerId(s.sarady) !== me.id) return null
    if (s.sarady.turnSeq !== turnSeq) return null
    s.sarady.strokes = clean
    s.sarady.strokesSeq += 1
    return s
  })
}

// --- 👑 Faraón (25. 12. 2026, brožúra brozura-faraon) -------------------
// Kartová hra so slovenským balíčkom (32 kariet) v asociacie_state,
// dlaždica zablokovaná ako Už čoskoro, kým Daniel neschváli otvorenie.
// 2–5 hráčov, sólo 1 človek proti 3 botom appky (boti do partie nie).
// 5 kariet na ruku, rovnaká farba/hodnota, viac kariet rovnakej hodnoty
// naraz (účinky sa sčítajú). Špeciálne len sedma (+3 a nehrá, reťaz),
// eso (stojí, reťaz), horník divoký (volí farbu) a zelený dolník ako
// obrana proti sedmovému trestu. Všetci dohrajú do konca, posledný
// s kartami kolo prehráva a v ďalšom má o jednu kartu menej; červená
// sedma vracia ktoréhokoľvek dohraného hráča. Žiadne body a žiadny
// výber počtu kôl: víťaz kola je prvý bez kariet, hrá sa kolo za kolom.
// Bez denného rebríčka, TV, tímov a chaosu.
// Cudzie ruky sa telefónom neposielajú — len vlastná + počty kariet.

const FARAON_BOTS = [
  { id: 'bot1', name: '🤖 Imhotep' },
  { id: 'bot2', name: '🤖 Kleopatra' },
  { id: 'bot3', name: '🤖 Tutanchamón' },
]

function emptyFaraonState(): FaraonState {
  return {
    phase: 'lobby',
    round: 0,
    totalRounds: 3,
    decisive: false,
    solo: false,
    bots: [],
    dealerId: null,
    table: null,
    roundWins: {},
    roundLosses: {},
    nextHandSizes: {},
    roundWinnerId: null,
    roundLoserId: null,
    winnerIds: [],
    stats: {},
    fastestRound: null,
  }
}

/** Meno hráča Faraóna vrátane botov appky. */
function faraonNameOf(state: AsociacieState, players: Player[], id: string): string {
  return (
    players.find((p) => p.id === id)?.name ??
    state.faraon?.bots.find((b) => b.id === id)?.name ??
    '???'
  )
}

function faraonStatsOf(f: FaraonState, playerId: string) {
  if (!f.stats[playerId]) f.stats[playerId] = emptyFaraonStats()
  return f.stats[playerId]
}

function applyFaraonMoveStats(
  f: FaraonState,
  playerId: string,
  r: { sevens: number; horniks: number },
  drewPenalty = 0,
): void {
  const st = faraonStatsOf(f, playerId)
  st.sevens += r.sevens
  st.horniks += r.horniks
  if (drewPenalty > st.biggestPenalty) st.biggestPenalty = drewPenalty
}

/**
 * Uzavrie kolo, ak už má víťaza: zapíše víťazstvo kola a najrýchlejšie
 * kolo. Počet kôl sa nevyberá — hrá sa kolo za kolom bez konca.
 * Vráti vždy false (celá hra sa sama neukončí).
 */
function finishFaraonRoundIfWon(s: AsociacieState): boolean {
  const f = s.faraon
  if (!f || f.phase !== 'playing' || !f.table?.winnerId) return false
  const winnerId = f.table.winnerId
  f.roundWinnerId = winnerId
  f.roundWins[winnerId] = (f.roundWins[winnerId] ?? 0) + 1
  // Porazený (posledný s kartami) má v ďalšom kole o jednu kartu menej.
  f.roundLosses = f.roundLosses ?? {}
  f.nextHandSizes = f.nextHandSizes ?? {}
  f.roundLoserId = f.table.loserId ?? null
  if (f.roundLoserId) {
    f.roundLosses[f.roundLoserId] = (f.roundLosses[f.roundLoserId] ?? 0) + 1
    const startedWith = f.table.handSizes?.[f.roundLoserId] ?? 5
    f.nextHandSizes[f.roundLoserId] = faraonNextHandSize(startedWith)
  }
  const seconds = Math.max(
    1,
    Math.round((Date.now() - Date.parse(f.table.startedAt)) / 1000),
  )
  if (!f.fastestRound || seconds < f.fastestRound.seconds) {
    f.fastestRound = { playerId: winnerId, seconds }
  }
  // Bez počtu kôl (Daniel 25. 12. 2026): hrá sa kolo za kolom,
  // prehrávajúci má v ďalšom kole o kartu menej, hra sama neskončí.
  f.phase = 'roundEnd'
  s.phase = 'reveal'
  return false
}

/** Boti appky dohrajú svoje ťahy, kým nie je na ťahu človek / koniec kola. */
function runFaraonBots(s: AsociacieState): boolean {
  const f = s.faraon
  if (!f?.solo || f.phase !== 'playing' || !f.table) return false
  let guard = 0
  while (
    f.table &&
    !f.table.winnerId &&
    f.bots.some((b) => b.id === f.table!.turnId) &&
    guard < 300
  ) {
    guard++
    const botId = f.table.turnId
    const r = faraonBotTurn(f.table, botId)
    applyFaraonMoveStats(f, botId, r, r.drewPenalty)
  }
  return finishFaraonRoundIfWon(s)
}

/** Rozdá kolo Faraóna pre aktuálnu partiu (sólo = človek + 3 boti). */
function setupFaraonRound(f: FaraonState, players: Player[]): void {
  f.solo = players.length === 1
  f.bots = f.solo ? FARAON_BOTS.map((b) => ({ ...b })) : []
  const participants = [...players.map((p) => p.id), ...f.bots.map((b) => b.id)]
  if (!f.dealerId || !participants.includes(f.dealerId)) {
    // Prvé kolo: v sólo rozdáva posledný bot (začína človek),
    // v partii rozdáva hostiteľ (začína hráč po ňom).
    f.dealerId = f.solo ? f.bots[f.bots.length - 1].id : players[0].id
  }
  f.table = dealFaraonRound(participants, f.dealerId, undefined, f.nextHandSizes ?? {})
  f.roundWinnerId = null
  f.roundLoserId = null
  f.phase = 'playing'
}

async function startFaraonGame(
  game: Game,
  players: Player[],
  prev: AsociacieState,
): Promise<void> {
  const state = cloneModeState(prev)
  const keep = prev.faraon ?? emptyFaraonState()
  state.faraon = { ...emptyFaraonState(), totalRounds: keep.totalRounds, round: 1 }
  state.symbol = null
  state.kto = null
  state.blesk = null
  state.bingo = null
  setupFaraonRound(state.faraon, players)
  runFaraonBots(state)
  state.phase = state.faraon.phase === 'finished' ? 'finished' : 'writing'
  state.round = 1
  state.winnerIds = []
  state.version = prev.version + 1
  await writeModeState(game.id, 'asociacie_state', state)
}

function faraonView(
  state: AsociacieState | null,
  me: Player,
  players: Player[],
): FaraonView | null {
  const f = state?.faraon
  if (!state || !f) return null
  const nameOf = (id: string) => faraonNameOf(state, players, id)
  const isBot = (id: string) => f.bots.some((b) => b.id === id)
  const table = f.table
  const seatIds = table ? table.order : [...players.map((p) => p.id), ...f.bots.map((b) => b.id)]
  const statsIds = [
    ...new Set([
      ...seatIds,
      ...Object.keys(f.roundWins),
      ...Object.keys(f.stats),
    ]),
  ]
  return {
    phase: f.phase,
    round: f.round,
    totalRounds: f.totalRounds,
    decisive: f.decisive,
    solo: f.solo,
    myHand: table?.hands[me.id] ? [...table.hands[me.id]] : [],
    seats: seatIds.map((id) => ({
      id,
      name: nameOf(id),
      isBot: isBot(id),
      cardCount: table?.hands[id]?.length ?? 0,
      isTurn: !!table && table.turnId === id && f.phase === 'playing',
      isDealer: f.dealerId === id,
      roundWins: f.roundWins[id] ?? 0,
      isFinished: !!table && (table.finishedIds ?? []).includes(id),
      finishPlace: table && (table.finishedIds ?? []).includes(id)
        ? (table.finishedIds ?? []).indexOf(id) + 1
        : null,
      nextHandSize: f.nextHandSizes?.[id] ?? 5,
    })),
    topCard: table && table.pile.length ? table.pile[table.pile.length - 1] : null,
    activeSuit: table?.activeSuit ?? null,
    deckCount: table?.deck.length ?? 0,
    pileCount: table?.pile.length ?? 0,
    myTurn: !!table && table.turnId === me.id && f.phase === 'playing',
    inRound: !!table && table.order.includes(me.id),
    pending: table?.pending ?? null,
    pendingForMe: !!table?.pending && table.turnId === me.id,
    finishedNames: (table?.finishedIds ?? []).map(nameOf),
    roundLoserName: f.roundLoserId ? nameOf(f.roundLoserId) : null,
    roundLoserNextHandSize: f.roundLoserId
      ? (f.nextHandSizes?.[f.roundLoserId] ?? null)
      : null,
    lastMoves: (table?.moves ?? []).map((m) => ({
      seq: m.seq,
      kind: m.kind,
      cards: m.cards,
      drew: m.drew,
      chosenSuit: m.chosenSuit ?? null,
      pendingCount: m.pendingCount,
      skippedNames: (m.skippedIds ?? []).map(nameOf),
      at: m.at,
      name: nameOf(m.playerId),
      isBot: isBot(m.playerId),
      mine: m.playerId === me.id,
      returnedName: m.returnedId ? nameOf(m.returnedId) : null,
    })),
    roundWinnerName: f.roundWinnerId ? nameOf(f.roundWinnerId) : null,
    winnerNames: f.winnerIds.map(nameOf),
    eveningStats: statsIds
      .map((id) => ({
        name: nameOf(id),
        isBot: isBot(id),
        roundWins: f.roundWins[id] ?? 0,
        roundLosses: f.roundLosses?.[id] ?? 0,
        nextHandSize: f.nextHandSizes?.[id] ?? 5,
        sevens: f.stats[id]?.sevens ?? 0,
        biggestPenalty: f.stats[id]?.biggestPenalty ?? 0,
        horniks: f.stats[id]?.horniks ?? 0,
      }))
      .sort((a, b) => b.roundWins - a.roundWins),
    fastestRound: f.fastestRound
      ? { name: nameOf(f.fastestRound.playerId), seconds: f.fastestRound.seconds }
      : null,
  }
}

export async function initFaraon(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Hru zakladá hostiteľ.')
  if (game.mode !== 'asociacie' || game.status !== 'lobby') {
    throw new Error('Faraón sa zakladá pred štartom.')
  }
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    s.faraon = emptyFaraonState()
    s.symbol = null
    s.kto = null
    s.blesk = null
    s.bingo = null
    return s
  })
}

export async function updateFaraonSettings(
  code: string,
  token: string,
  opts: { totalRounds?: number },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
    if (!s.faraon) return null
    // Počet kôl sa už nevyberá — starý klient ho môže poslať, ignoruje sa.
    void opts
    return s
  })
}

/** Spoločný rámec akcií Faraóna: po ťahu človeka dohrájú boti (sólo). */
async function faraonAction(
  code: string,
  token: string,
  act: (s: AsociacieState, me: Player) => void,
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing' || game.mode !== 'asociacie') {
    throw new Error('Hra práve nebeží.')
  }
  let finished = false
  const { changed } = await updateModeState<AsociacieState>(
    game.id,
    'asociacie_state',
    (s) => {
      finished = false
      if (!s.faraon || s.faraon.phase !== 'playing' || !s.faraon.table) return null
      act(s, me)
      finished = finishFaraonRoundIfWon(s) || runFaraonBots(s)
      return s
    },
  )
  if (!changed) throw new Error('Teraz sa hrať nedá — kolo už skončilo.')
  if (finished) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
}

/** Položí karty (jednu alebo viac rovnakej hodnoty); po horníkovi farba. */
export async function faraonPlay(
  code: string,
  token: string,
  cards: FaraonCard[],
  chosenSuit?: FaraonSuit | null,
  returnTargetId?: string | null,
): Promise<void> {
  if (!Array.isArray(cards) || cards.length === 0 || cards.length > 4) {
    throw new Error('Vyber karty, ktoré chceš položiť.')
  }
  for (const c of cards) {
    if (
      !c ||
      !FARAON_SUITS.includes(c.suit) ||
      !['7', '8', '9', '10', 'dolnik', 'hornik', 'kral', 'eso'].includes(c.rank)
    ) {
      throw new Error('Neznáma karta.')
    }
  }
  if (chosenSuit != null && !FARAON_SUITS.includes(chosenSuit)) {
    throw new Error('Neznáma farba.')
  }
  await faraonAction(code, token, (s, me) => {
    const r = playFaraonCards(s.faraon!.table!, me.id, cards, chosenSuit ?? null, returnTargetId ?? null)
    applyFaraonMoveStats(s.faraon!, me.id, r)
  })
}

/** Potiahne 1 kartu a ťah končí (potiahnutú hneď položiť nesmie). */
export async function faraonDraw(code: string, token: string): Promise<void> {
  await faraonAction(code, token, (s, me) => {
    drawFaraonTurn(s.faraon!.table!, me.id)
  })
}

/** Prijme čakajúci účinok: berie trestné karty alebo stojí. */
export async function faraonAccept(code: string, token: string): Promise<void> {
  await faraonAction(code, token, (s, me) => {
    const drew = acceptFaraonPending(s.faraon!.table!, me.id)
    applyFaraonMoveStats(s.faraon!, me.id, { sevens: 0, horniks: 0 }, drew)
  })
}

/** Hostiteľ posunie hru po konci kola: ďalšie (rozhodujúce) kolo. */
export async function nextFaraonRound(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Ďalšie kolo spúšťa hostiteľ.')
  if (game.status !== 'playing' || game.mode !== 'asociacie') {
    throw new Error('Hra práve nebeží.')
  }
  const players = await fetchPlayers(game.id)
  if (players.length > 5) throw new Error('Faraón je pre najviac 5 hráčov.')
  let finished = false
  const { changed } = await updateModeState<AsociacieState>(
    game.id,
    'asociacie_state',
    (s) => {
      finished = false
      const f = s.faraon
      if (!f || f.phase !== 'roundEnd') return null
      // Rozdávajúci sa posúva každé kolo na ďalšieho pri stole.
      const prevOrder = f.table?.order ?? []
      const participants = [
        ...players.map((p) => p.id),
        ...(players.length === 1 ? FARAON_BOTS.map((b) => b.id) : []),
      ]
      const dealerIdx = prevOrder.indexOf(f.dealerId ?? '')
      let nextDealer: string | null = null
      for (let i = 1; i <= prevOrder.length; i++) {
        const cand = prevOrder[(dealerIdx + i) % prevOrder.length]
        if (participants.includes(cand)) {
          nextDealer = cand
          break
        }
      }
      f.dealerId = nextDealer
      f.round += 1
      s.round = f.round
      setupFaraonRound(f, players)
      s.phase = 'writing'
      finished = runFaraonBots(s)
      return s
    },
  )
  if (!changed) throw new Error('Kolo ešte neskončilo.')
  if (finished) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
}

// --- 🤐 Neprezraď! ---------------------------------------------------------

function emptyNeprezradState(): NeprezradState {
  return {
    version: 1,
    phase: 'lobby',
    teamOf: {},
    teamNames: ['Červení', 'Modrí'],
    teamScores: [0, 0],
    targetScore: 20,
    turnSeconds: 60,
    difficulty: 'mix',
    familyMode: false,
    turnTeam: 0,
    describerId: null,
    guardId: null,
    describerCounts: {},
    guardCounts: {},
    card: null,
    cardStartedAt: null,
    usedWords: [],
    endsAt: null,
    turnCards: [],
    skipsUsed: 0,
    turnScore: 0,
    turnsPlayed: [0, 0],
    decisive: false,
    decisiveScores: [null, null],
    describerStats: {},
    guardStats: {},
    longestWord: null,
    lastEvent: null,
    reaction: null,
    winnerTeam: null,
    tieWinners: false,
    annulled: false,
  }
}

function drawNeprezradCard(s: NeprezradState): void {
  const used = new Set(s.usedWords.map((w) => w.toLowerCase()))
  const familyOk = (c: (typeof NEPREZRAD_CARDS)[number]) =>
    !s.familyMode || (isFamilySafeText(c.word) && c.forbidden.every((f) => isFamilySafeText(f)))
  let pool = NEPREZRAD_CARDS.filter((c) => familyOk(c) && !used.has(c.word.toLowerCase()))
  if (s.difficulty === 'lahke') pool = pool.filter((c) => c.difficulty === 'lahka')
  if (s.difficulty === 'tazke') pool = pool.filter((c) => c.difficulty === 'tazka')
  if (pool.length === 0) {
    s.usedWords = []
    pool = NEPREZRAD_CARDS.filter((c) =>
      familyOk(c) &&
      (s.difficulty === 'lahke'
        ? c.difficulty === 'lahka'
        : s.difficulty === 'tazke'
          ? c.difficulty === 'tazka'
          : true),
    )
  }
  const card = pickRandom(pool)
  s.card = { word: card.word, forbidden: [...card.forbidden] }
  s.usedWords = [...s.usedWords, card.word]
  s.cardStartedAt = new Date().toISOString()
}

function setupNeprezradTurn(s: NeprezradState, players: Player[], delayMs = 0): void {
  const team = players.filter((p) => (s.teamOf[p.id] ?? 0) === s.turnTeam)
  const other = players.filter((p) => (s.teamOf[p.id] ?? 0) !== s.turnTeam)
  const describer = fairPick(team, s.describerCounts)
  const guard = fairPick(other, s.guardCounts)
  s.describerId = describer.id
  s.guardId = guard.id
  s.describerCounts = {
    ...s.describerCounts,
    [describer.id]: (s.describerCounts[describer.id] ?? 0) + 1,
  }
  s.guardCounts = { ...s.guardCounts, [guard.id]: (s.guardCounts[guard.id] ?? 0) + 1 }
  s.phase = 'turn'
  s.turnCards = []
  s.skipsUsed = 0
  s.turnScore = 0
  s.endsAt = new Date(Date.now() + delayMs + (s.decisive ? 30 : s.turnSeconds) * 1000).toISOString()
  drawNeprezradCard(s)
}

function endNeprezradTurn(s: NeprezradState): void {
  s.phase = 'turnEnd'
  s.card = null
  s.endsAt = null
  s.turnsPlayed = [
    s.turnsPlayed[0] + (s.turnTeam === 0 ? 1 : 0),
    s.turnsPlayed[1] + (s.turnTeam === 1 ? 1 : 0),
  ] as [number, number]
  s.lastEvent = { kind: 'turnEnd', seq: (s.lastEvent?.seq ?? 0) + 1 }
}

function neprezradView(
  state: NeprezradState | null,
  me: Player,
  players: Player[],
): NeprezradView | null {
  if (!state) return null
  const names = nameMap(players)
  const nameOf = (id: string | null | undefined) => (id ? (names.get(id) ?? '???') : null)
  const active = players.filter((p) => p.active)
  const members: [string[], string[]] = [[], []]
  for (const p of active) {
    const t = state.teamOf?.[p.id]
    if (t === 0 || t === 1) members[t].push(p.name)
  }
  const bestDesc = Object.entries(state.describerStats ?? {}).sort((a, b) => b[1] - a[1])[0]
  const bestGuard = Object.entries(state.guardStats ?? {}).sort((a, b) => b[1] - a[1])[0]
  const iSeeCard =
    state.phase === 'turn' && (state.describerId === me.id || state.guardId === me.id)
  return {
    phase: state.phase,
    teamNames: state.teamNames,
    teamScores: state.teamScores,
    teamMembers: members,
    myTeam: state.teamOf?.[me.id] ?? null,
    targetScore: state.targetScore,
    turnSeconds: state.turnSeconds,
    difficulty: state.difficulty,
    familyMode: !!state.familyMode,
    turnTeam: state.turnTeam,
    describerName: nameOf(state.describerId),
    guardName: nameOf(state.guardId),
    isDescriber: state.describerId === me.id,
    isGuard: state.guardId === me.id,
    card: iSeeCard ? state.card : null,
    endsAt: state.endsAt,
    turnCards: state.turnCards ?? [],
    skipsUsed: state.skipsUsed ?? 0,
    turnScore: state.turnScore ?? 0,
    decisive: !!state.decisive,
    lastEvent: state.lastEvent ?? null,
    reaction: state.reaction
      ? {
          byName: nameOf(state.reaction.byPlayerId) ?? '???',
          emoji: state.reaction.emoji,
          seq: state.reaction.seq,
          mine: state.reaction.byPlayerId === me.id,
        }
      : null,
    bestDescriberName: bestDesc ? nameOf(bestDesc[0]) : null,
    bestDescriberCount: bestDesc?.[1] ?? 0,
    strictestGuardName: bestGuard ? nameOf(bestGuard[0]) : null,
    strictestGuardCount: bestGuard?.[1] ?? 0,
    longestWord: state.longestWord ?? null,
    winnerTeam: state.winnerTeam ?? null,
    tieWinners: !!state.tieWinners,
    annulled: !!state.annulled,
  }
}

async function startNeprezradGame(
  game: Game,
  players: Player[],
  prev: NeprezradState,
  delayMs = 0,
): Promise<void> {
  const state = cloneModeState(prev)
  // Nerozdelení hráči sa doplnia striedavo do menšieho tímu.
  const teamOf: Record<string, number> = {}
  for (const p of players) {
    if (prev.teamOf[p.id] === 0 || prev.teamOf[p.id] === 1) teamOf[p.id] = prev.teamOf[p.id]
  }
  for (const p of players) {
    if (teamOf[p.id] === undefined) {
      const c0 = Object.values(teamOf).filter((t) => t === 0).length
      const c1 = Object.values(teamOf).filter((t) => t === 1).length
      teamOf[p.id] = c0 <= c1 ? 0 : 1
    }
  }
  const sizes = [0, 1].map((t) => players.filter((p) => teamOf[p.id] === t).length)
  if (sizes[0] < 2 || sizes[1] < 2) {
    throw new Error('Každý tím potrebuje aspoň 2 hráčov — rozdeľ partiu v lobby.')
  }
  state.teamOf = teamOf
  state.teamScores = [0, 0]
  state.turnsPlayed = [0, 0]
  state.usedWords = []
  state.describerCounts = {}
  state.guardCounts = {}
  state.describerStats = {}
  state.guardStats = {}
  state.longestWord = null
  state.decisive = false
  state.decisiveScores = [null, null]
  state.winnerTeam = null
  state.tieWinners = false
  state.annulled = false
  state.reaction = null
  state.turnTeam = Math.random() < 0.5 ? 0 : 1
  setupNeprezradTurn(state, players, delayMs)
  state.version = prev.version + 1
  await writeModeState(game.id, 'neprezrad_state', state)
}

export async function updateNeprezradSettings(
  code: string,
  token: string,
  opts: {
    targetScore?: number
    turnSeconds?: number
    difficulty?: ChameleonDifficulty
    teamNames?: [string, string]
    assign?: { playerId: string; team: number }
    shuffleTeams?: boolean
    familyMode?: boolean
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'neprezrad') throw new Error('Toto nie je režim Neprezraď!.')
  const prev = parseModeState<NeprezradState>(game.neprezrad_state)
  if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
  const next = cloneModeState(prev)
  if (opts.targetScore !== undefined) {
    if (![15, 20, 30].includes(opts.targetScore)) throw new Error('Cieľ je 15, 20 alebo 30 bodov.')
    next.targetScore = opts.targetScore
  }
  if (opts.turnSeconds !== undefined) {
    if (![45, 60, 90].includes(opts.turnSeconds)) throw new Error('Čas ťahu je 45, 60 alebo 90 sekúnd.')
    next.turnSeconds = opts.turnSeconds
  }
  if (opts.difficulty) {
    if (!['lahke', 'mix', 'tazke', 'stupajuca'].includes(opts.difficulty)) {
      throw new Error('Obtiažnosť je stúpajúca, ľahké, mix alebo ťažké.')
    }
    next.difficulty = opts.difficulty
  }
  if (opts.teamNames) {
    const clean = opts.teamNames.map((n) => n.trim().slice(0, 20)) as [string, string]
    if (clean.some((n) => n.length < 2)) throw new Error('Názov tímu musí mať aspoň 2 znaky.')
    next.teamNames = clean
  }
  if (opts.assign) {
    if (opts.assign.team !== 0 && opts.assign.team !== 1) throw new Error('Neznámy tím.')
    next.teamOf = { ...next.teamOf, [opts.assign.playerId]: opts.assign.team }
  }
  if (opts.shuffleTeams) {
    const players = shuffled(await fetchPlayers(game.id))
    next.teamOf = Object.fromEntries(players.map((p, i) => [p.id, i % 2]))
  }
  if (opts.familyMode !== undefined) next.familyMode = opts.familyMode === true
  next.version = prev.version + 1
  await writeModeState(game.id, 'neprezrad_state', next)
}

export async function neprezradCardResult(
  code: string,
  token: string,
  result: 'guessed' | 'forbidden' | 'skipped',
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'neprezrad') throw new Error('Toto nie je režim Neprezraď!.')
  {
    const st = parseModeState<NeprezradState>(game.neprezrad_state)
    if (belowMinimum(game.mode, await fetchPlayers(game.id), st?.teamOf)) {
      throw new Error(WAITING_MSG)
    }
  }
  const { changed } = await updateModeState<NeprezradState>(game.id, 'neprezrad_state', (s) => {
    if (s.phase !== 'turn' || !s.card) return null
    // Čas ťahu stráži server: po endsAt sa karta už nezapočíta, aj keď
    // lenivé uzavretie z pollingu ešte neprebehlo.
    if (s.endsAt && Date.now() > Date.parse(s.endsAt)) {
      throw new Error('Čas ťahu už vypršal.')
    }
    if (result === 'forbidden') {
      if (s.guardId !== me.id) throw new Error('Zakázané slovo hlási strážca zo súperného tímu.')
    } else if (s.describerId !== me.id) {
      throw new Error('Karty ovláda opisujúci.')
    }
    let delta = 0
    if (result === 'guessed') {
      delta = 1
      if (s.describerId) {
        s.describerStats = {
          ...s.describerStats,
          [s.describerId]: (s.describerStats[s.describerId] ?? 0) + 1,
        }
      }
      if (s.cardStartedAt) {
        const seconds = Math.max(
          1,
          Math.round((Date.now() - Date.parse(s.cardStartedAt)) / 1000),
        )
        if (!s.longestWord || seconds > s.longestWord.seconds) {
          s.longestWord = { word: s.card.word, seconds }
        }
      }
    } else if (result === 'forbidden') {
      delta = -1
      if (s.guardId) {
        s.guardStats = {
          ...s.guardStats,
          [s.guardId]: (s.guardStats[s.guardId] ?? 0) + 1,
        }
      }
    } else {
      // N3 C: jedno preskočenie zadarmo, ďalšie −1.
      delta = s.skipsUsed === 0 ? 0 : -1
      s.skipsUsed += 1
    }
    s.turnCards = [...s.turnCards, { word: s.card.word, result }]
    s.turnScore += delta
    const scores: [number, number] = [...s.teamScores] as [number, number]
    scores[s.turnTeam] = Math.max(0, scores[s.turnTeam] + delta)
    s.teamScores = scores
    s.lastEvent = { kind: result, seq: (s.lastEvent?.seq ?? 0) + 1 }
    drawNeprezradCard(s)
    return s
  })
  if (!changed) throw new Error('Ťah práve nebeží.')
}

export async function endNeprezradTurnEarly(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'neprezrad') throw new Error('Toto nie je režim Neprezraď!.')
  {
    const st = parseModeState<NeprezradState>(game.neprezrad_state)
    if (belowMinimum(game.mode, await fetchPlayers(game.id), st?.teamOf)) {
      throw new Error(WAITING_MSG)
    }
  }
  const { changed } = await updateModeState<NeprezradState>(game.id, 'neprezrad_state', (s) => {
    if (s.phase !== 'turn') return null
    if (!me.is_host && s.describerId !== me.id) {
      throw new Error('Ťah môže ukončiť opisujúci alebo hostiteľ.')
    }
    endNeprezradTurn(s)
    return s
  })
  if (!changed) throw new Error('Ťah práve nebeží.')
}

export async function nextNeprezradTurn(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'neprezrad') throw new Error('Toto nie je režim Neprezraď!.')
  const players = await fetchPlayers(game.id)
  {
    const st = parseModeState<NeprezradState>(game.neprezrad_state)
    if (belowMinimum(game.mode, players, st?.teamOf)) throw new Error(WAITING_MSG)
  }
  let finished = false
  const { changed } = await updateModeState<NeprezradState>(game.id, 'neprezrad_state', (s) => {
    finished = false
    if (s.phase !== 'turnEnd') return null
    s.annulled = false
    if (s.decisive) {
      const scores: [number | null, number | null] = [...s.decisiveScores] as [
        number | null,
        number | null,
      ]
      scores[s.turnTeam] = s.turnScore
      s.decisiveScores = scores
      const other = 1 - s.turnTeam
      if (scores[other] === null) {
        s.turnTeam = other
        setupNeprezradTurn(s, players)
        return s
      }
      s.phase = 'finished'
      if (scores[0] === scores[1]) {
        s.winnerTeam = null
        s.tieWinners = true
      } else {
        s.winnerTeam = (scores[0] ?? 0) > (scores[1] ?? 0) ? 0 : 1
      }
      finished = true
      return s
    }
    const equalTurns = s.turnsPlayed[0] === s.turnsPlayed[1]
    const max = Math.max(s.teamScores[0], s.teamScores[1])
    if (equalTurns && max >= s.targetScore) {
      if (s.teamScores[0] === s.teamScores[1]) {
        // N4 A: rozhodujúci ťah oboch tímov (30 s), potom dvaja víťazi.
        s.decisive = true
        s.decisiveScores = [null, null]
        s.turnTeam = 1 - s.turnTeam
        setupNeprezradTurn(s, players)
        return s
      }
      s.phase = 'finished'
      s.winnerTeam = s.teamScores[0] > s.teamScores[1] ? 0 : 1
      finished = true
      return s
    }
    s.turnTeam = 1 - s.turnTeam
    setupNeprezradTurn(s, players)
    return s
  })
  if (!changed) throw new Error('Ťah ešte neskončil.')
  if (finished) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
}

export async function reactNeprezrad(
  code: string,
  token: string,
  emoji: string,
): Promise<void> {
  if (!(REACTION_EMOJIS as readonly string[]).includes(emoji)) {
    throw new Error('Táto reakcia nie je v ponuke.')
  }
  const { game, me } = await loadGame(code, token)
  if (game.mode !== 'neprezrad') throw new Error('Toto nie je režim Neprezraď!.')
  await updateModeState<NeprezradState>(game.id, 'neprezrad_state', (s) => {
    s.reaction = { byPlayerId: me.id, emoji, seq: (s.reaction?.seq ?? 0) + 1 }
    return s
  })
}

// --- 🧠 Krčmový kvíz -------------------------------------------------------

function emptyKvizState(): KvizState {
  return {
    version: 1,
    phase: 'lobby',
    lengthMode: 'questions',
    totalQuestions: 15,
    targetScore: 10,
    questionSeconds: 20,
    difficulty: 'stupajuca',
    questionIds: [],
    qIndex: 0,
    answers: {},
    endsAt: null,
    questionStartedAt: null,
    fiftyUsed: {},
    fiftyHidden: {},
    streaks: {},
    correctCounts: {},
    categoryCorrect: {},
    fastest: null,
    lastPoints: {},
    decisive: false,
    tiedIds: [],
    winnerIds: [],
    seenIds: [],
    daily: false,
    dailyActive: false,
    dailyDay: null,
    answerMs: {},
    familyMode: false,
  }
}

/** Počet otázok dennej výzvy Krčmového kvízu. */
export const KVIZ_DAILY_QUESTIONS = 15

/**
 * Otázky dennej výzvy kvízu — deterministicky podľa dňa
 * (Europe/Bratislava), rovnaké pre všetkých hráčov v daný deň
 * a v rovnakom poradí, bez ohľadu na nastavenia lobby.
 */
function kvizDailyQuestionIds(day: string): number[] {
  let seed = hashSeed(`kviz-daily-${day}`)
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const ids = KVIZ_QUESTIONS.map((q) => q.id).sort((a, b) => a - b)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  // Denná výzva tiež stúpa od najľahšej po najťažšiu (14. 12. 2026).
  return ids
    .slice(0, KVIZ_DAILY_QUESTIONS)
    .sort((a, b) => (kvizQuestionById(a)?.difficulty ?? 2) - (kvizQuestionById(b)?.difficulty ?? 2))
}

function kvizQuestionById(id: number) {
  return KVIZ_QUESTIONS.find((q) => q.id === id) ?? null
}

function setupKvizQuestion(s: KvizState, delayMs = 0): void {
  s.phase = 'question'
  s.answers = {}
  s.fiftyHidden = {}
  s.lastPoints = {}
  s.questionStartedAt = new Date(Date.now() + delayMs).toISOString()
  s.endsAt = new Date(Date.now() + delayMs + s.questionSeconds * 1000).toISOString()
}

/** Uzavrie otázku do odhalenia a vráti body na pripísanie (K1 B: 1 bod). */
function revealKviz(s: KvizState, players: Player[]): Record<string, number> {
  const q = kvizQuestionById(s.questionIds[s.qIndex])
  const points: Record<string, number> = {}
  if (q) {
    for (const p of players) {
      const ans = s.answers[p.id]
      if (ans && s.questionStartedAt) {
        const ms = Math.max(
          0,
          Math.min(s.questionSeconds * 1000, Date.parse(ans.at) - Date.parse(s.questionStartedAt)),
        )
        s.answerMs = { ...(s.answerMs ?? {}), [p.id]: (s.answerMs?.[p.id] ?? 0) + ms }
      }
      const correct = !!ans && ans.choice === q.correct
      if (correct) {
        points[p.id] = 1
        s.streaks = { ...s.streaks, [p.id]: (s.streaks[p.id] ?? 0) + 1 }
        s.correctCounts = { ...s.correctCounts, [p.id]: (s.correctCounts[p.id] ?? 0) + 1 }
        const cats = { ...(s.categoryCorrect[p.id] ?? {}) }
        cats[q.category] = (cats[q.category] ?? 0) + 1
        s.categoryCorrect = { ...s.categoryCorrect, [p.id]: cats }
        if (ans && s.questionStartedAt) {
          const ms = Date.parse(ans.at) - Date.parse(s.questionStartedAt)
          if (ms >= 0 && (!s.fastest || ms < s.fastest.ms)) {
            s.fastest = { playerId: p.id, ms, question: q.question }
          }
        }
      } else {
        s.streaks = { ...s.streaks, [p.id]: 0 }
      }
    }
  }
  s.lastPoints = points
  s.phase = 'reveal'
  s.endsAt = null
  return points
}

// Obrázok k zaujímavosti kvízu (Daniel 14. 12. 2026: vyskočí na celú
// obrazovku aj s obrázkom; teľa malo mačku, gravitácia traktor a hlavné
// mesto hrad Devín — preto žiadny náhodný obrázok z kategórie).
// Mapa KVIZ_FACT_IMAGES je vygenerovaná pre každú otázku zvlášť:
// presná zhoda s bankou Čo je to?, presný článok Wikipédie k správnej
// odpovedi, synonymá (teľa -> krava, gravitácia Mesiaca -> Mesiac).
// Otázka bez istého obrázka sa ukáže bez obrázka, nie s nesprávnym.
function kvizFactImage(q: { id: number }): string | null {
  return KVIZ_FACT_IMAGES[q.id] ?? null
}

function kvizView(
  state: KvizState | null,
  me: Player,
  players: Player[],
): KvizView | null {
  if (!state) return null
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  const q =
    state.phase === 'lobby' ? null : kvizQuestionById(state.questionIds?.[state.qIndex] ?? -1)
  const revealed = state.phase === 'reveal' || state.phase === 'finished'
  let bestCategory: KvizView['bestCategory'] = null
  for (const [pid, cats] of Object.entries(state.categoryCorrect ?? {})) {
    for (const [category, count] of Object.entries(cats)) {
      if (!bestCategory || count > bestCategory.count) {
        bestCategory = { name: nameOf(pid), category, count }
      }
    }
  }
  return {
    phase: state.phase,
    lengthMode: state.lengthMode,
    totalQuestions: state.totalQuestions,
    targetScore: state.targetScore,
    questionSeconds: state.questionSeconds,
    difficulty: state.difficulty ?? 'stupajuca',
    questionDifficulty: q?.difficulty ?? null,
    fact:
      revealed && q
        ? (q.fact ?? `Správna odpoveď je „${q.options[q.correct]}“ — kategória ${q.category}.`)
        : null,
    factImage: revealed && q && state.phase === 'reveal' ? kvizFactImage(q) : null,
    qNumber: state.qIndex + 1,
    questionId: q?.id ?? null,
    category: q?.category ?? null,
    question: q?.question ?? null,
    options: q ? [...q.options] : [],
    correct: revealed && q ? q.correct : null,
    myChoice: state.answers?.[me.id]?.choice ?? null,
    myHidden: state.fiftyHidden?.[me.id] ?? [],
    fiftyUsed: !!state.fiftyUsed?.[me.id],
    answeredCount: Object.keys(state.answers ?? {}).length,
    canAnswer:
      state.phase === 'question' &&
      state.answers?.[me.id] === undefined &&
      (!state.decisive || state.tiedIds.includes(me.id)),
    endsAt: state.endsAt,
    answers: revealed
      ? Object.entries(state.answers ?? {}).map(([id, a]) => ({
          name: nameOf(id),
          choice: a.choice,
          correct: !!q && a.choice === q.correct,
        }))
      : [],
    lastPoints: revealed
      ? Object.entries(state.lastPoints ?? {}).map(([id, points]) => ({
          name: nameOf(id),
          points,
        }))
      : [],
    streaks: Object.entries(state.streaks ?? {})
      .filter(([, n]) => n >= 2)
      .map(([id, streak]) => ({ name: nameOf(id), streak })),
    decisive: !!state.decisive,
    tiedNames: (state.tiedIds ?? []).map(nameOf),
    winnerNames: (state.winnerIds ?? []).map(nameOf),
    bestCategory,
    fastest: state.fastest
      ? {
          name: nameOf(state.fastest.playerId),
          seconds: Math.round(state.fastest.ms / 100) / 10,
          question: state.fastest.question,
        }
      : null,
    daily: !!state.daily,
    dailyActive: !!state.dailyActive,
    dailyDay: state.dailyDay ?? null,
    familyMode: !!state.familyMode,
  }
}

async function startKvizGame(
  game: Game,
  players: Player[],
  prev: KvizState,
  delayMs = 0,
): Promise<void> {
  const state = cloneModeState(prev)
  // Denná výzva je sólo — s partiou sa hrá bežný kvíz. Otázky sú
  // rovnaké pre všetkých v daný deň (deterministicky podľa dátumu).
  state.dailyActive = !!state.daily && players.length === 1
  state.dailyDay = state.dailyActive ? bratislavaDayString() : null
  if (state.dailyActive && state.dailyDay) {
    state.lengthMode = 'questions'
    state.totalQuestions = KVIZ_DAILY_QUESTIONS
    state.questionIds = kvizDailyQuestionIds(state.dailyDay)
    state.qIndex = 0
    state.fiftyUsed = {}
    state.streaks = {}
    state.correctCounts = {}
    state.categoryCorrect = {}
    state.fastest = null
    state.decisive = false
    state.tiedIds = []
    state.winnerIds = []
    state.answerMs = {}
    setupKvizQuestion(state, delayMs)
    state.version = prev.version + 1
    await writeModeState(game.id, 'kviz_state', state)
    return
  }
  if (!state.difficulty) state.difficulty = 'stupajuca'
  // Rodinný režim: otázka, možnosti aj zaujímavosť bez alkoholu a
  // nevhodných tém (názov kategórie sa nefiltruje). Denná výzva vyššie
  // ostáva rovnaká pre všetkých.
  const familyOk = (q: (typeof KVIZ_QUESTIONS)[number]) =>
    !state.familyMode ||
    (isFamilySafeText(q.question) &&
      q.options.every((o) => isFamilySafeText(o)) &&
      (!q.fact || isFamilySafeText(q.fact)))
  let pool = KVIZ_QUESTIONS.filter((q) =>
    familyOk(q) &&
    (state.difficulty === 'lahke'
      ? q.difficulty === 1
      : state.difficulty === 'tazke'
        ? q.difficulty === 3
        : true),
  )
  const seen = new Set(state.seenIds ?? [])
  const fresh = pool.filter((q) => !seen.has(q.id))
  if (fresh.length >= 30) pool = fresh
  const count = state.lengthMode === 'questions' ? state.totalQuestions : 80
  if (state.difficulty === 'stupajuca') {
    // Stúpajúca obtiažnosť: tretina ľahkých, tretina stredných,
    // tretina ťažkých — v tomto poradí, vnútri úrovne náhodne.
    const tiers = [1, 2, 3].map((d) => shuffled(pool.filter((q) => q.difficulty === d)))
    const per = Math.ceil(count / 3)
    const picked = [
      ...tiers[0].slice(0, per),
      ...tiers[1].slice(0, per),
      ...tiers[2].slice(0, count - 2 * per > 0 ? count - 2 * per : per),
    ].slice(0, count)
    // Keby niektorá úroveň nestačila, doplň zvyšok a zoraď podľa obtiažnosti.
    if (picked.length < count) {
      const used = new Set(picked.map((q) => q.id))
      picked.push(...shuffled(pool.filter((q) => !used.has(q.id))).slice(0, count - picked.length))
      picked.sort((a, b) => a.difficulty - b.difficulty)
    }
    state.questionIds = picked.map((q) => q.id)
  } else {
    state.questionIds = shuffled(pool)
      .slice(0, count)
      .map((q) => q.id)
  }
  state.qIndex = 0
  state.fiftyUsed = {}
  state.streaks = {}
  state.correctCounts = {}
  state.categoryCorrect = {}
  state.fastest = null
  state.decisive = false
  state.tiedIds = []
  state.winnerIds = []
  state.answerMs = {}
  setupKvizQuestion(state, delayMs)
  state.version = prev.version + 1
  await writeModeState(game.id, 'kviz_state', state)
  void players
}

export async function updateKvizSettings(
  code: string,
  token: string,
  opts: {
    lengthMode?: 'questions' | 'target'
    totalQuestions?: number
    targetScore?: number
    questionSeconds?: number
    difficulty?: KvizDifficulty
    seenIds?: number[]
    daily?: boolean
    familyMode?: boolean
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'kviz') throw new Error('Toto nie je režim Krčmový kvíz.')
  const prev = parseModeState<KvizState>(game.kviz_state)
  if (!prev) throw new Error(NEW_GAMES_MISSING_MIGRATION_MSG)
  const next = cloneModeState(prev)
  if (opts.lengthMode) next.lengthMode = opts.lengthMode
  if (opts.totalQuestions !== undefined) {
    if (![10, 15, 20].includes(opts.totalQuestions)) {
      throw new Error('Počet otázok je 10, 15 alebo 20.')
    }
    next.totalQuestions = opts.totalQuestions
  }
  if (opts.targetScore !== undefined) {
    if (![5, 10, 15].includes(opts.targetScore)) throw new Error('Cieľ je 5, 10 alebo 15 bodov.')
    next.targetScore = opts.targetScore
  }
  if (opts.questionSeconds !== undefined) {
    if (![15, 20, 30].includes(opts.questionSeconds)) {
      throw new Error('Čas na odpoveď je 15, 20 alebo 30 sekúnd.')
    }
    next.questionSeconds = opts.questionSeconds
  }
  if (opts.difficulty) next.difficulty = opts.difficulty
  if (opts.seenIds) {
    next.seenIds = [...new Set([...(next.seenIds ?? []), ...opts.seenIds])].slice(-300)
  }
  if (opts.daily !== undefined) next.daily = !!opts.daily
  if (opts.familyMode !== undefined) next.familyMode = opts.familyMode === true
  next.version = prev.version + 1
  await writeModeState(game.id, 'kviz_state', next)
}

export async function answerKviz(
  code: string,
  token: string,
  choice: number,
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'kviz') throw new Error('Toto nie je režim Krčmový kvíz.')
  if (![0, 1, 2, 3].includes(choice)) throw new Error('Neznáma odpoveď.')
  const players = await fetchPlayers(game.id)
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<KvizState>(game.id, 'kviz_state', (s) => {
    points = {}
    if (s.phase !== 'question') return null
    if (s.decisive && !s.tiedIds.includes(me.id)) {
      throw new Error('Rozhodujúcu otázku hrajú len remizujúci.')
    }
    if (s.answers[me.id]) return null
    // Nočný test 13. 12. 2026: odpoveď po limite server prijal, kým
    // reveal nespustil polling. Limit stráži server.
    if (s.endsAt && Date.now() > Date.parse(s.endsAt)) {
      throw new Error('Čas na odpoveď už vypršal.')
    }
    s.answers = { ...s.answers, [me.id]: { choice, at: new Date().toISOString() } }
    const eligible = s.decisive ? players.filter((p) => s.tiedIds.includes(p.id)) : players
    if (eligible.every((p) => s.answers[p.id])) {
      points = revealKviz(s, players)
    }
    return s
  })
  if (!changed) throw new Error('Odpoveď už máš odoslanú, alebo otázka práve nebeží.')
  await applyPoints(points)
}

export async function useKvizFifty(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'kviz') throw new Error('Toto nie je režim Krčmový kvíz.')
  const { changed } = await updateModeState<KvizState>(game.id, 'kviz_state', (s) => {
    if (s.phase !== 'question') return null
    if (s.fiftyUsed[me.id]) throw new Error('Záchranné koleso 50:50 si už použil.')
    if (s.answers[me.id]) throw new Error('Po odpovedi sa koleso použiť nedá.')
    const q = kvizQuestionById(s.questionIds[s.qIndex])
    if (!q) return null
    const wrong = shuffled([0, 1, 2, 3].filter((i) => i !== q.correct))
    s.fiftyUsed = { ...s.fiftyUsed, [me.id]: true }
    s.fiftyHidden = { ...s.fiftyHidden, [me.id]: wrong.slice(0, 2) }
    return s
  })
  if (!changed) throw new Error('Otázka práve nebeží.')
}

export async function nextKvizQuestion(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'kviz') throw new Error('Toto nie je režim Krčmový kvíz.')
  const players = await fetchPlayers(game.id)
  let finished = false
  const { changed } = await updateModeState<KvizState>(game.id, 'kviz_state', (s) => {
    finished = false
    if (s.phase !== 'reveal') return null
    const advance = () => {
      s.qIndex += 1
      if (s.qIndex >= s.questionIds.length) {
        // Banka vyčerpaná — doplň náhodné otázky mimo doterajších.
        const used = new Set(s.questionIds)
        const extra = shuffled(KVIZ_QUESTIONS.filter((q) =>
          !used.has(q.id) &&
          (!s.familyMode ||
            (isFamilySafeText(q.question) &&
              q.options.every((o) => isFamilySafeText(o)) &&
              (!q.fact || isFamilySafeText(q.fact)))),
        ))
          .slice(0, 20)
          .map((q) => q.id)
        s.questionIds = [...s.questionIds, ...extra]
      }
      setupKvizQuestion(s)
    }
    if (s.decisive) {
      const q = kvizQuestionById(s.questionIds[s.qIndex])
      const correctTied = s.tiedIds
        .filter((id) => q && s.answers[id]?.choice === q.correct)
        .sort((a, b) => (s.answers[a]?.at ?? '').localeCompare(s.answers[b]?.at ?? ''))
      if (correctTied.length > 0) {
        s.phase = 'finished'
        s.winnerIds = [correctTied[0]]
        finished = true
        return s
      }
      advance()
      return s
    }
    const max = Math.max(...players.map((p) => p.total_points))
    const leaders = players.filter((p) => p.total_points === max).map((p) => p.id)
    const endReached =
      s.lengthMode === 'questions'
        ? s.qIndex + 1 >= s.totalQuestions
        : max >= s.targetScore
    if (s.dailyActive && endReached) {
      // Denná výzva: koniec po všetkých otázkach aj s 0 bodmi,
      // rozhodujúca otázka sa nehrá (umiestnenie rieši rebríček).
      s.phase = 'finished'
      s.winnerIds = max > 0 ? leaders : []
      finished = true
      return s
    }
    if (endReached && max > 0) {
      // Brožúra 14. 12. 2026 bod 31 = NIE rozstrelu: pri remíze
      // vyhrávajú všetci remizujúci spolu, rozhodujúca otázka sa nehrá.
      s.phase = 'finished'
      s.winnerIds = leaders
      finished = true
      return s
    }
    advance()
    return s
  })
  if (!changed) throw new Error('Otázka ešte neskončila.')
  if (finished) {
    await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
  }
}

// --- 🎵 Hádaj pesničku -----------------------------------------------------
// Rozhodnutia Daniela z brožúry (12. 12. 2026): 32× áno, 2× nie —
// bez rozstrelu (remíza = viacerí víťazi) a Nemožné max 5 s.
// Banka 615 pesničiek žije len na serveri (data/pesnicky.ts); klient
// pred odhalením dostane len proxy URL s kľúčom kola a server vydá
// ukážku orezanú na povolený úsek (media-endpoint.ts), nikdy názov,
// interpreta, obal ani Apple previewUrl. Lookup ukážky (aj
// vyhľadávanie vždy country=SK), nikdy sa neukladá. Tip vyhodnotí
// server podľa trackId (alebo normalizovaný názov+interpret).

export const PESNICKA_SEGMENTS = PESNICKA_SEGMENT_SECONDS
/** Čas na tip po ťuknutí „Viem!" — Daniel 12. 12. 2026 večer (noc). */
export const PESNICKA_BUZZ_SECONDS = 30
export const PESNICKA_POINTS = [10, 8, 6, 4, 2, 1]
export const PESNICKA_DIFFICULTY_LABELS = ['', 'Ľahké', 'Stredné', 'Ťažké', 'Expert', 'Nemožné']

export const PESNICKA_MISSING_MIGRATION_MSG =
  'Hádaj pesničku ešte nie je pripravené — v Supabase treba spustiť migráciu 0021: v dashboarde Supabase otvor SQL Editor, vlož obsah súboru supabase/migrations/0021_pesnicka_state.sql a stlač Run, potom redeployni game-api. Ostatné hry fungujú ďalej.'

function isMissingPesnickaColumn(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  const code = (e as { code?: string })?.code ?? ''
  return code === 'PGRST204' || code === '42703' || msg.includes('pesnicka_state')
}

/** Najdlhší povolený úsek: Nemožné (5) končí na 5 s, ostatné na 15 s. */
function pesnickaMaxSegmentIdx(difficulty: number): number {
  return difficulty >= 5 ? 3 : PESNICKA_SEGMENTS.length - 1
}

/** Obtiažnosť sa v lobby nevyberá — všetky úrovne sú v jednej hre:
 *  prvé kolo Ľahké, obtiažnosť rastie a posledné kolo je Nemožné.
 *  Pri počte kôl sa kolá rozložia rovnomerne cez úrovne 1–5
 *  (10 kôl = 2+2+2+2+2, 15 = 3+3+3+3+3, 20 = 4+4+4+4+4).
 *  Pri cieľovom skóre rastie každé dve kolá a ostane na Nemožnom. */
export function pesnickaDifficultyForRound(
  lengthMode: 'rounds' | 'target',
  totalRounds: number,
  round: number,
): number {
  if (lengthMode === 'rounds') {
    const total = Math.max(1, totalRounds)
    return Math.min(5, 1 + Math.floor(((round - 1) * 5) / total))
  }
  return Math.min(5, 1 + Math.floor((round - 1) / 2))
}

/** Zapnuté žánre stavu — nový zoznam, inak starý jeden žáner,
 *  inak všetky (mix). */
function pesnickaCategories(s: PesnickaState): string[] {
  const cats = (s.categories ?? []).filter((c) => PESNICKY_CATEGORIES.includes(c))
  if (cats.length > 0) return cats
  if (s.category && s.category !== 'mix' && PESNICKY_CATEGORIES.includes(s.category)) {
    return [s.category]
  }
  return [...PESNICKY_CATEGORIES]
}

function emptyPesnickaState(): PesnickaState {
  return {
    version: 1,
    phase: 'lobby',
    category: 'mix',
    categories: [...PESNICKY_CATEGORIES],
    difficulty: 1,
    lengthMode: 'rounds',
    totalRounds: 10,
    targetScore: 30,
    daily: false,
    dailyActive: false,
    dailyDay: null,
    round: 0,
    usedIds: [],
    song: null,
    mediaKey: null,
    segmentIdx: 0,
    buzzedBy: null,
    buzzEndsAt: null,
    buzzTimedOutIds: [],
    guesses: [],
    streaks: {},
    correctCounts: {},
    lastPoints: {},
    revealedBy: null,
    best: null,
    winnerIds: [],
  }
}

/** Ukážka z banky — previewUrl je overená a uložená pri skladbe,
 *  štart kola teda nezávisí od Apple API (z Cloudflare Workers
 *  lookup 30. 12. 2026 opakovane zlyhával a hra nešla spustiť). */
async function lookupPesnickaPreview(
  song: Pesnicka,
): Promise<PesnickaSongState | null> {
  if (!song.previewUrl) return null
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    category: song.category,
    difficulty: song.difficulty,
    previewUrl: song.previewUrl,
    artworkUrl: song.artworkUrl
      ? song.artworkUrl.replace('60x60', '600x600')
      : null,
    trackViewUrl: null,
  }
}

/** Deterministický výber dennej výzvy — rovnaká pesnička pre všetkých
 *  v daný deň (Europe/Bratislava), bez ohľadu na nastavenia lobby. */
function pesnickaDailySong(day: string): Pesnicka {
  const sorted = [...PESNICKY].sort((a, b) => a.id - b.id)
  let h = 0
  for (let i = 0; i < day.length; i++) h = (h * 31 + day.charCodeAt(i)) >>> 0
  return sorted[h % sorted.length]
}

/**
 * Vyberie pesničku kola a overí lookupom, že ukážka hrá. Pool sa
 * postupne rozširuje (kategória+obtiažnosť → kategória → obtiažnosť →
 * všetko), použité pesničky sa v rámci hry neopakujú. Pri zlyhaní
 * lookupu skúsi ďalších kandidátov (max 10), inak hodí chybu.
 */
async function pickPesnickaSong(s: PesnickaState): Promise<PesnickaSongState> {
  let candidates: Pesnicka[]
  if (s.dailyActive && s.dailyDay) {
    const sorted = [...PESNICKY].sort((a, b) => a.id - b.id)
    const first = pesnickaDailySong(s.dailyDay)
    const start = sorted.findIndex((p) => p.id === first.id)
    candidates = Array.from({ length: 10 }, (_, i) => sorted[(start + i) % sorted.length])
  } else {
    const used = new Set(s.usedIds ?? [])
    const cats = new Set(pesnickaCategories(s))
    const pools = [
      PESNICKY.filter((p) => cats.has(p.category) && p.difficulty === s.difficulty),
      PESNICKY.filter((p) => cats.has(p.category)),
      PESNICKY.filter((p) => p.difficulty === s.difficulty),
      PESNICKY,
    ]
    let pool: Pesnicka[] = []
    for (const p of pools) {
      const fresh = p.filter((song) => !used.has(song.id))
      if (fresh.length > 0) {
        pool = fresh
        break
      }
    }
    if (pool.length === 0) {
      // Banka (v zvolenom výbere) vyčerpaná — pool ide odznova.
      s.usedIds = []
      pool = pools[pools.length - 1]
    }
    candidates = shuffled(pool).slice(0, 10)
  }
  for (const cand of candidates) {
    const song = await lookupPesnickaPreview(cand)
    if (song) {
      s.usedIds = [...(s.usedIds ?? []), song.id]
      return song
    }
  }
  throw new Error(
    'Ukážku pesničky sa nepodarilo načítať z Apple Music — skús to o chvíľu znova.',
  )
}

function setupPesnickaRound(s: PesnickaState, song: PesnickaSongState): void {
  s.phase = 'round'
  s.song = song
  s.mediaKey = newMediaKey()
  s.segmentIdx = 0
  s.buzzedBy = null
  s.buzzEndsAt = null
  s.buzzTimedOutIds = []
  s.guesses = []
  s.lastPoints = {}
  s.revealedBy = null
}

function pesnickaView(
  state: PesnickaState | null,
  me: Player,
  players: Player[],
  code: string,
): PesnickaView | null {
  if (!state) return null
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  const revealed = state.phase === 'reveal' || state.phase === 'finished'
  const song = state.song ?? null
  // Vypršaný tip sa ukazuje ako uvoľnený aj pred lenivým zápisom
  // (getState ho zapíše cez expireNewGamesIfNeeded).
  const buzzExpired =
    state.phase === 'round' &&
    !!state.buzzedBy &&
    !!state.buzzEndsAt &&
    Date.now() >= Date.parse(state.buzzEndsAt)
  const timedOutIds = [
    ...(state.buzzTimedOutIds ?? []),
    ...(buzzExpired && state.buzzedBy && !(state.buzzTimedOutIds ?? []).includes(state.buzzedBy)
      ? [state.buzzedBy]
      : []),
  ]
  const segmentIdx = Math.min(state.segmentIdx ?? 0, PESNICKA_SEGMENTS.length - 1)
  const cats = pesnickaCategories(state)
  return {
    phase: state.phase,
    category: cats.length >= PESNICKY_CATEGORIES.length ? 'mix' : cats.join(', '),
    categories: cats,
    difficulty: state.difficulty,
    difficultyLabel: PESNICKA_DIFFICULTY_LABELS[state.difficulty] ?? '',
    lengthMode: state.lengthMode,
    totalRounds: state.totalRounds,
    targetScore: state.targetScore,
    daily: !!state.daily,
    dailyActive: !!state.dailyActive,
    dailyDay: state.dailyDay ?? null,
    round: state.round,
    segmentIdx,
    segmentSeconds: PESNICKA_SEGMENTS[segmentIdx],
    segmentPoints: PESNICKA_POINTS[segmentIdx],
    maxSegmentIdx: pesnickaMaxSegmentIdx(state.difficulty),
    // Pred odhalením ide klientovi len proxy URL s kľúčom kola —
    // server vydá ukážku orezanú na segmentIdx, po odhalení celú.
    // Apple previewUrl, názov, interpret ani obal sa neposielajú.
    audioUrl:
      song && state.phase !== 'lobby' && state.mediaKey
        ? pesnickaAudioUrl(code, state.mediaKey, revealed ? 'full' : segmentIdx)
        : null,
    buzzedByName: state.buzzedBy && !buzzExpired ? nameOf(state.buzzedBy) : null,
    buzzedByMe: state.buzzedBy === me.id && !buzzExpired,
    buzzEndsAt: state.buzzedBy && !buzzExpired ? (state.buzzEndsAt ?? null) : null,
    buzzBlockedMe: timedOutIds.includes(me.id),
    buzzTimedOutNames: timedOutIds.map(nameOf),
    guesses: (state.guesses ?? []).map((g) => ({
      name: nameOf(g.playerId),
      title: g.title,
      artist: g.artist,
      correct: g.correct,
    })),
    streaks: Object.entries(state.streaks ?? {})
      .filter(([, n]) => n >= 2)
      .map(([id, streak]) => ({ name: nameOf(id), streak })),
    correctCounts: Object.entries(state.correctCounts ?? {})
      .filter(([, n]) => n > 0)
      .map(([id, count]) => ({ name: nameOf(id), count })),
    lastPoints: revealed
      ? Object.entries(state.lastPoints ?? {}).map(([id, points]) => ({
          name: nameOf(id),
          points,
        }))
      : [],
    revealed:
      revealed && song
        ? {
            title: song.title,
            artist: song.artist,
            category: song.category,
            artworkUrl: song.artworkUrl,
            trackViewUrl: song.trackViewUrl,
            byName: state.revealedBy ? nameOf(state.revealedBy) : null,
            points: state.revealedBy ? (state.lastPoints?.[state.revealedBy] ?? 0) : 0,
          }
        : null,
    winnerNames: (state.winnerIds ?? []).map(nameOf),
    best: state.best
      ? {
          name: nameOf(state.best.playerId),
          points: state.best.points,
          segmentSeconds: state.best.segmentSeconds,
          title: state.best.title,
        }
      : null,
  }
}

async function startPesnickaGame(
  game: Game,
  players: Player[],
  prev: PesnickaState,
): Promise<void> {
  const state = cloneModeState(prev)
  state.round = 1
  state.usedIds = []
  state.streaks = {}
  state.correctCounts = {}
  state.best = null
  state.winnerIds = []
  // Denná výzva je sólo — s partiou sa hrá bežná hra.
  state.dailyActive = !!state.daily && players.length === 1
  state.dailyDay = state.dailyActive ? bratislavaDayString() : null
  state.difficulty = pesnickaDifficultyForRound(state.lengthMode, state.totalRounds, 1)
  const song = await pickPesnickaSong(state)
  if (state.dailyActive) state.difficulty = song.difficulty
  setupPesnickaRound(state, song)
  state.version = prev.version + 1
  await writeModeState(game.id, 'pesnicka_state', state)
}

export async function updatePesnickaSettings(
  code: string,
  token: string,
  opts: {
    category?: string
    categories?: string[]
    difficulty?: number
    lengthMode?: 'rounds' | 'target'
    totalRounds?: number
    targetScore?: number
    daily?: boolean
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'pesnicka') throw new Error('Toto nie je režim Hádaj pesničku.')
  const prev = parseModeState<PesnickaState>(game.pesnicka_state)
  if (!prev) throw new Error(PESNICKA_MISSING_MIGRATION_MSG)
  const next = cloneModeState(prev)
  if (opts.categories !== undefined) {
    const cats = [...new Set(opts.categories)].filter((c) =>
      PESNICKY_CATEGORIES.includes(c),
    )
    if (cats.length === 0) throw new Error('Zapnutý musí byť aspoň jeden žáner.')
    next.categories = cats
    next.category = cats.length >= PESNICKY_CATEGORIES.length ? 'mix' : cats[0]
  } else if (opts.category !== undefined) {
    if (opts.category !== 'mix' && !PESNICKY_CATEGORIES.includes(opts.category)) {
      throw new Error('Neznáma kategória pesničiek.')
    }
    next.category = opts.category
    next.categories =
      opts.category === 'mix' ? [...PESNICKY_CATEGORIES] : [opts.category]
  }
  // Obtiažnosť sa v lobby nevyberá — rastie sama od Ľahkého po
  // Nemožné v rámci jednej hry (pesnickaDifficultyForRound).
  if (opts.lengthMode) next.lengthMode = opts.lengthMode
  if (opts.totalRounds !== undefined) {
    if (![10, 15, 20].includes(opts.totalRounds)) {
      throw new Error('Počet kôl je 10, 15 alebo 20.')
    }
    next.totalRounds = opts.totalRounds
  }
  if (opts.targetScore !== undefined) {
    if (![20, 30, 50].includes(opts.targetScore)) {
      throw new Error('Cieľ je 20, 30 alebo 50 bodov.')
    }
    next.targetScore = opts.targetScore
  }
  if (opts.daily !== undefined) next.daily = !!opts.daily
  next.version = prev.version + 1
  await writeModeState(game.id, 'pesnicka_state', next)
}

/** Vypršanie 30 s na tip: tipovanie sa uvoľní ostatným a hráč,
 *  ktorému čas vypršal, v tomto kole znova tipovať nemôže. */
function expirePesnickaBuzz(s: PesnickaState, now = Date.now()): boolean {
  if (s.phase !== 'round' || !s.buzzedBy || !s.buzzEndsAt) return false
  if (now < Date.parse(s.buzzEndsAt)) return false
  if (!(s.buzzTimedOutIds ?? []).includes(s.buzzedBy)) {
    s.buzzTimedOutIds = [...(s.buzzTimedOutIds ?? []), s.buzzedBy]
  }
  s.buzzedBy = null
  s.buzzEndsAt = null
  return true
}

async function expirePesnickaBuzzIfNeeded(gameId: string): Promise<boolean> {
  const { changed } = await updateModeState<PesnickaState>(gameId, 'pesnicka_state', (s) =>
    expirePesnickaBuzz(s) ? s : null,
  )
  return changed
}

/** „Viem!" — prvý prihlásený tipuje, má na tip 30 sekúnd. */
export async function buzzPesnicka(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'pesnicka') throw new Error('Toto nie je režim Hádaj pesničku.')
  await expirePesnickaBuzzIfNeeded(game.id)
  const { changed } = await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
    if (s.phase !== 'round') return null
    if (s.buzzedBy === me.id) return null
    if ((s.buzzTimedOutIds ?? []).includes(me.id)) {
      throw new Error('V tomto kole už tipovať nemôžeš — tipovať môžu ostatní.')
    }
    if (s.buzzedBy) throw new Error('Už tipuje niekto iný — počkaj, kým dotipuje.')
    s.buzzedBy = me.id
    s.buzzEndsAt = new Date(Date.now() + PESNICKA_BUZZ_SECONDS * 1000).toISOString()
    return s
  })
  if (!changed) throw new Error('Kolo práve nebeží, alebo už tipuješ.')
}

/** Tipujúci sa vzdá slova — tipovať môže znova ktokoľvek. */
export async function cancelPesnickaBuzz(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'pesnicka') throw new Error('Toto nie je režim Hádaj pesničku.')
  const { changed } = await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
    if (s.phase !== 'round' || s.buzzedBy !== me.id) return null
    if (!(s.buzzTimedOutIds ?? []).includes(me.id)) s.buzzTimedOutIds = [...(s.buzzTimedOutIds ?? []), me.id]
    s.buzzedBy = null
    s.buzzEndsAt = null
    return s
  })
  if (!changed) throw new Error('Práve netipuješ.')
}

/** Skip predĺži ukážku o ďalší úsek — len hostiteľ (v sólo hráč).
 *  Na najdlhšom úseku Skip kolo uzavrie odhalením bez víťaza. */
export async function skipPesnickaSegment(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Skip môže stlačiť len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'pesnicka') throw new Error('Toto nie je režim Hádaj pesničku.')
  const { changed } = await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
    if (s.phase !== 'round') return null
    if (s.segmentIdx < pesnickaMaxSegmentIdx(s.difficulty)) {
      s.segmentIdx += 1
      // Dlhšia ukážka = nová šanca tipovať aj pre toho, komu čas vypršal
      // (inak by v sólo hre ostal zablokovaný celé kolo).
      s.buzzedBy = null
      s.buzzEndsAt = null
      s.buzzTimedOutIds = []
    } else {
      // Najdlhšia ukážka je vonku a nikto neuhádol — odhalenie.
      s.phase = 'reveal'
      s.revealedBy = null
      s.lastPoints = {}
      s.buzzedBy = null
      s.buzzEndsAt = null
    }
    return s
  })
  if (!changed) throw new Error('Kolo práve nebeží.')
}

/** Hostiteľ (v sólo hráč) pesničku rovno odhalí — napr. keď čas na tip
 *  vypršal a nikto už tipovať nemôže/nemá. Kolo sa uzavrie bez víťaza. */
export async function revealPesnicka(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Odhalit pesničku môže len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'pesnicka') throw new Error('Toto nie je režim Hádaj pesničku.')
  const { changed } = await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
    if (s.phase !== 'round') return null
    s.phase = 'reveal'
    s.revealedBy = null
    s.lastPoints = {}
    s.buzzedBy = null
    s.buzzEndsAt = null
    return s
  })
  if (!changed) throw new Error('Kolo práve nebeží.')
}

export interface PesnickaSearchResult {
  trackId: number
  title: string
  artist: string
  artworkUrl: string | null
}

/** Vyhľadávanie tipu v serverovej banke pesničiek (bez Apple API —
 *  z Cloudflare Workers bolo nedostupné/rate-limitované). Hľadá bez
 *  diakritiky v názve aj interpretovi, všetky slová dotazu musia sedieť. */
export async function searchPesnicka(
  code: string,
  token: string,
  query: string,
): Promise<PesnickaSearchResult[]> {
  const { game } = await loadGame(code, token)
  if (game.mode !== 'pesnicka') throw new Error('Toto nie je režim Hádaj pesničku.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const q = pesnickaNormalize(String(query ?? '').slice(0, 60))
  if (q.length < 2) return []
  const words = q.split(' ')
  const scored: { score: number; song: Pesnicka }[] = []
  for (const song of PESNICKY) {
    const title = pesnickaNormalize(song.title)
    const artist = pesnickaNormalize(song.artist)
    const hay = `${title} ${artist}`
    if (!words.every((w) => hay.includes(w))) continue
    let score = 0
    if (title === q) score += 100
    else if (title.startsWith(q)) score += 60
    else if (title.includes(q)) score += 40
    if (artist === q) score += 50
    else if (artist.startsWith(q)) score += 30
    else if (artist.includes(q)) score += 20
    scored.push({ score, song })
  }
  scored.sort((a, b) => b.score - a.score || a.song.title.localeCompare(b.song.title, 'sk'))
  return scored.slice(0, 8).map(({ song }) => ({
    trackId: song.id,
    title: song.title,
    artist: song.artist,
    artworkUrl: song.artworkUrl,
  }))
}

/** Normalizácia názvu/interpreta na porovnanie tipu: bez diakritiky,
 *  interpunkcie a doplnkov v zátvorkách (feat., remaster, live…). */
export function pesnickaNormalize(raw: string): string {
  return String(raw ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\b(feat|ft|featuring)\b.*$/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

/** Sedí tip na tajnú pesničku? trackId, alebo normalizovaný názov
 *  a interpret (interpret bez bodu navyše — len potvrdzuje zhodu). */
export function pesnickaGuessMatches(
  song: { id: number; title: string; artist: string },
  trackId: number,
  title: string,
  artist: string,
): boolean {
  if (trackId === song.id) return true
  const t = pesnickaNormalize(title)
  if (!t || t !== pesnickaNormalize(song.title)) return false
  const a = pesnickaNormalize(artist)
  const sa = pesnickaNormalize(song.artist)
  if (!a || !sa) return true
  return a === sa || a.includes(sa) || sa.includes(a)
}

/**
 * Tip tipujúceho hráča. Správny = body podľa aktuálneho úseku,
 * séria 🔥 a odhalenie. Nesprávny = −1 bod, séria padá a hráč
 * môže tipovať znova (slovo mu ostáva).
 */
export async function guessPesnicka(
  code: string,
  token: string,
  trackId: number,
  title: string,
  artist: string,
): Promise<'correct' | 'wrong'> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'pesnicka') throw new Error('Toto nie je režim Hádaj pesničku.')
  const cleanTitle = String(title ?? '').trim().slice(0, 120)
  const cleanArtist = String(artist ?? '').trim().slice(0, 120)
  if (!cleanTitle) throw new Error('Vyber pesničku z vyhľadávania.')
  await expirePesnickaBuzzIfNeeded(game.id)
  let result: 'correct' | 'wrong' = 'wrong'
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
    points = {}
    result = 'wrong'
    if (s.phase !== 'round' || !s.song) return null
    if (s.buzzedBy !== me.id) {
      if ((s.buzzTimedOutIds ?? []).includes(me.id)) {
        throw new Error(
          `V tomto kole už tipovať nemôžeš — tipovať môžu ostatní.`,
        )
      }
      throw new Error('Najprv ťukni „Viem!" — tipuje len prihlásený hráč.')
    }
    const dup = (s.guesses ?? []).some(
      (g) =>
        !g.correct &&
        pesnickaNormalize(g.title) === pesnickaNormalize(cleanTitle) &&
        pesnickaNormalize(g.artist) === pesnickaNormalize(cleanArtist),
    )
    if (dup) throw new Error('Túto pesničku už niekto tipoval — skús inú.')
    const correct = pesnickaGuessMatches(s.song, Number(trackId) || 0, cleanTitle, cleanArtist)
    s.guesses = [
      ...(s.guesses ?? []),
      {
        playerId: me.id,
        title: cleanTitle,
        artist: cleanArtist,
        correct,
        at: new Date().toISOString(),
      },
    ]
    if (correct) {
      const pts = PESNICKA_POINTS[Math.min(s.segmentIdx, PESNICKA_POINTS.length - 1)]
      points = { [me.id]: pts }
      s.lastPoints = points
      s.revealedBy = me.id
      s.phase = 'reveal'
      s.buzzedBy = null
      s.buzzEndsAt = null
      s.streaks = { ...s.streaks, [me.id]: (s.streaks[me.id] ?? 0) + 1 }
      s.correctCounts = { ...s.correctCounts, [me.id]: (s.correctCounts[me.id] ?? 0) + 1 }
      if (!s.best || pts > s.best.points) {
        s.best = {
          playerId: me.id,
          points: pts,
          segmentSeconds: PESNICKA_SEGMENTS[Math.min(s.segmentIdx, PESNICKA_SEGMENTS.length - 1)],
          title: s.song.title,
        }
      }
      result = 'correct'
    } else {
      points = { [me.id]: -1 }
      s.streaks = { ...s.streaks, [me.id]: 0 }
      if (!(s.buzzTimedOutIds ?? []).includes(me.id)) s.buzzTimedOutIds = [...(s.buzzTimedOutIds ?? []), me.id]
      s.buzzedBy = null
      s.buzzEndsAt = null
      result = 'wrong'
    }
    return s
  })
  if (!changed) throw new Error('Kolo práve nebeží.')
  await applyPoints(points)
  return result
}

/** Ďalšia pesnička, alebo finále (cieľ / počet kôl / denná výzva).
 *  Bez rozstrelu — pri remíze vyhrávajú viacerí. */
export async function nextPesnickaRound(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'pesnicka') throw new Error('Toto nie je režim Hádaj pesničku.')
  const prev = parseModeState<PesnickaState>(game.pesnicka_state)
  if (!prev) throw new Error(PESNICKA_MISSING_MIGRATION_MSG)
  if (prev.phase !== 'reveal') throw new Error('Pesnička ešte nie je odhalená.')
  const players = await fetchPlayers(game.id)
  const max = players.length > 0 ? Math.max(...players.map((p) => p.total_points)) : 0
  const endReached =
    prev.dailyActive ||
    (prev.lengthMode === 'rounds' ? prev.round >= prev.totalRounds : max >= prev.targetScore)
  if (endReached) {
    let finished = false
    const { changed } = await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
      finished = false
      if (s.phase !== 'reveal') return null
      s.phase = 'finished'
      s.winnerIds = leadersOf(players)
      finished = true
      return s
    })
    if (!changed) throw new Error('Pesnička ešte nie je odhalená.')
    if (finished) {
      await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    }
    return
  }
  // Nová pesnička sa vyberie (s lookupom) ešte pred zápisom stavu;
  // verziou strážený zápis rozhodne, ak dvaja ťuknú naraz.
  const draft = cloneModeState(prev)
  draft.round = prev.round + 1
  draft.difficulty = pesnickaDifficultyForRound(draft.lengthMode, draft.totalRounds, draft.round)
  const song = await pickPesnickaSong(draft)
  const { changed } = await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
    if (s.phase !== 'reveal') return null
    s.usedIds = draft.usedIds
    s.round += 1
    s.difficulty = pesnickaDifficultyForRound(s.lengthMode, s.totalRounds, s.round)
    setupPesnickaRound(s, song)
    return s
  })
  if (!changed) throw new Error('Ďalšia pesnička už beží.')
}

// --- 🤖📸 Čo je to? --------------------------------------------------------
// Rozhodnutia Daniela z brožúrky (13. 12. 2026): 36× áno, 0× nie.
// Obrázok sa odkrýva po dlaždiciach mriežky v náhodnom poradí (O1 C,
// O5 A), rýchlosť volí hostiteľ v lobby (O2 C), pri „Viem!" sa
// odkrývanie pauzne (O3) a fronta buzzov čaká (B6). Bez limitu, kým
// nie je obrázok celý + 5 s posledná šanca pre všetkých (O4 + poznámka,
// B5). Tipuje sa len písaním, appka uzná diakritiku, preklepy aj
// gramatiku, pri osobách stačí priezvisko (B1, B7). Body 5→1 podľa
// odkrytia (B2), nesprávny tip = v kole koniec (B3), 10 s na tip (B4),
// séria 🔥 + bonusový bod za každú ďalšiu správnu (R6), finále
// s galériou (R7), denná výzva sólo (R3), rozstrel pri remíze (R5).
// Intro animácia sa do hry nedáva, kým ju Daniel neschváli ako video
// (R9); maskot je zatiaľ emoji 🤖📸 (N2 C).
// Banka obrázkov žije len na serveri (data/obrazky.ts); klient pred
// odhalením dostane len URL odkrytých dlaždíc (serverové výrezy
// s kľúčom kola, media-endpoint.ts), kategóriu a časy/poradie —
// celý obrázok, názov ani aliasy sa neposielajú (obrazokView).

export const OBRAZOK_COLS = OBRAZOK_TILE_COLS
export const OBRAZOK_ROWS = OBRAZOK_TILE_ROWS
export const OBRAZOK_TILES = OBRAZOK_COLS * OBRAZOK_ROWS
/** Celkový čas odkrytia celého obrázka podľa rýchlosti (O2 C). */
export const OBRAZOK_REVEAL_MS: Record<ObrazokSpeed, number> =
  OBRAZOK_REVEAL_MS_BY_SPEED as Record<ObrazokSpeed, number>
/** Čas na tip po ťuknutí „Viem!" (B4 A). */
export const OBRAZOK_BUZZ_SECONDS = 10
/** Posledná šanca po úplnom odkrytí (O4 + Danielova poznámka). */
export const OBRAZOK_LAST_CHANCE_SECONDS = 5
/** Intro video trvá 10 s — prvé kolo sa rozbehne až po ňom
 *  (Daniel 13. 12. 2026: hra začne, až keď intro skončí).
 *  12 s = video + načítanie/polling u hostí; dovtedy 0 dlaždíc
 *  a „Viem!" server odmietne, preskočenie intra nedá náskok. */
export const OBRAZOK_INTRO_DELAY_MS = 0
/** Denná výzva = sada 5 obrázkov, rovnaká pre všetkých (R3). */
export const OBRAZOK_DAILY_ROUNDS = 5

export const OBRAZOK_CATEGORY_LABELS: Record<ObrazokKategoria, string> = {
  zvierata: 'Zvieratá',
  jedla: 'Jedlá',
  miesta: 'Miesta',
  veci: 'Veci',
  znami: 'Známi ľudia',
  historicke: 'Historické',
  slovenske: 'Slovenské',
}
export const OBRAZOK_CATEGORIES = Object.keys(
  OBRAZOK_CATEGORY_LABELS,
) as ObrazokKategoria[]

export const OBRAZOK_MISSING_MIGRATION_MSG =
  'Čo je to? ešte nie je pripravené — v Supabase treba spustiť migráciu 0025: v dashboarde Supabase otvor SQL Editor, vlož obsah súboru supabase/migrations/0025_obrazok_state.sql a stlač Run, potom redeployni game-api. Ostatné hry fungujú ďalej.'

function isMissingObrazokColumn(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? '')
  const code = (e as { code?: string })?.code ?? ''
  return code === 'PGRST204' || code === '42703' || msg.includes('obrazok_state')
}

/** Body 5→1 podľa podielu odkrytia v momente buzzu (B2 B). */
export function obrazokPointsForRevealed(revealedCount: number): number {
  const pct = revealedCount / OBRAZOK_TILES
  if (pct <= 0.2) return 5
  if (pct <= 0.4) return 4
  if (pct <= 0.6) return 3
  if (pct <= 0.8) return 2
  return 1
}

/**
 * Obtiažnosť kola 1–3 — rastie počas hry (K8). Profil z lobby:
 * Ľahké pritvrdí až ku koncu (1→2), Stredné začína na 2 a končí na 3,
 * Ťažké je ťažké od začiatku, Miešané rastie 1→2→3 cez celú hru.
 */
export function obrazokDifficultyForRound(
  mode: ObrazokDifficultyMode,
  lengthMode: 'rounds' | 'target',
  totalRounds: number,
  round: number,
): number {
  const frac =
    lengthMode === 'rounds'
      ? totalRounds > 1
        ? (round - 1) / (totalRounds - 1)
        : 0
      : Math.min(1, (round - 1) / 8)
  switch (mode) {
    case 'lahke':
      return frac < 2 / 3 ? 1 : 2
    case 'stredne':
      return frac < 0.6 ? 2 : 3
    case 'tazke':
      return 3
    case 'miesane':
      return frac < 1 / 3 ? 1 : frac < 2 / 3 ? 2 : 3
  }
}

function emptyObrazokState(): ObrazokState {
  return {
    version: 1,
    phase: 'lobby',
    speed: 'stredna',
    difficultyMode: 'miesane',
    categories: [...OBRAZOK_CATEGORIES],
    lengthMode: 'rounds',
    totalRounds: 10,
    targetScore: 20,
    daily: false,
    dailyActive: false,
    dailyDay: null,
    round: 0,
    usedIds: [],
    picture: null,
    mediaKey: null,
    galleryKey: null,
    difficulty: 1,
    tileOrder: [],
    startedAt: null,
    pausedMs: 0,
    pauseStartedAt: null,
    buzzQueue: [],
    buzzEndsAt: null,
    eliminatedIds: [],
    lastChanceEndsAt: null,
    lastChanceGuessedIds: [],
    guesses: [],
    typoConfirms: [],
    streaks: {},
    correctCounts: {},
    lastPoints: {},
    revealedBy: null,
    revealedPct: null,
    best: null,
    gallery: [],
    winnerIds: [],
    dailyMs: 0,
  }
}

/** Efektívna rýchlosť — denná výzva má pre všetkých strednú (R3). */
function obrazokSpeed(s: ObrazokState): ObrazokSpeed {
  return s.dailyActive ? 'stredna' : s.speed
}

function obrazokRevealTotalMs(s: ObrazokState): number {
  return OBRAZOK_REVEAL_MS[obrazokSpeed(s)]
}

/** Koľko dlaždíc je odkrytých — riadi server časom (startedAt +
 *  rýchlosť + pauzy), klient si to len zobrazuje. */
export function obrazokRevealedCount(s: ObrazokState, now = Date.now()): number {
  // Spoločný výpočet s media endpointom (media-proxy.ts), aby view
  // a vydávanie dlaždíc nikdy nepočítali odkrytie inak.
  return obrazokRevealedTileCount(s, now)
}

/** Kedy bude obrázok celý odkrytý (ms epoch), ak sa práve odkrýva. */
function obrazokFullRevealAt(s: ObrazokState): number | null {
  if (!s.startedAt || s.pauseStartedAt) return null
  return Date.parse(s.startedAt) + (s.pausedMs ?? 0) + obrazokRevealTotalMs(s)
}

/** Deterministický generátor pre dennú výzvu (rovnaká sada aj poradie
 *  dlaždíc pre všetkých v daný deň). */
function obrazokRng(seed: string): () => number {
  let h = hashSeed(seed) || 1
  return () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0
    return h / 4294967296
  }
}

function obrazokShuffledTiles(seed: string | null): number[] {
  const tiles = Array.from({ length: OBRAZOK_TILES }, (_, i) => i)
  const rand = seed ? obrazokRng(seed) : Math.random
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
  }
  return tiles
}

/** Sada dennej výzvy: 5 obrázkov, obtiažnosť 1,1,2,2,3 (R3 + K8). */
function obrazokDailyPictures(day: string): Obrazok[] {
  const sorted = [...OBRAZKY].sort((a, b) => String(a.id).localeCompare(String(b.id)))
  const rand = obrazokRng(`obrazok-daily-${day}`)
  const used = new Set<string>()
  const out: Obrazok[] = []
  for (const difficulty of [1, 1, 2, 2, 3]) {
    const pool = sorted.filter(
      (o) => o.difficulty === difficulty && !used.has(String(o.id)),
    )
    const fallback = sorted.filter((o) => !used.has(String(o.id)))
    const pickFrom = pool.length > 0 ? pool : fallback
    if (pickFrom.length === 0) break
    const pick = pickFrom[Math.floor(rand() * pickFrom.length)]
    used.add(String(pick.id))
    out.push(pick)
  }
  return out
}

/**
 * Vyberie obrázok kola. Pool sa postupne rozširuje (zapnuté kategórie
 * + obtiažnosť kola → kategórie → obtiažnosť → všetko), použité
 * obrázky sa v rámci hry neopakujú.
 */
function pickObrazok(s: ObrazokState): ObrazokPictureState {
  if (OBRAZKY.length === 0) {
    throw new Error('Banka obrázkov je prázdna — Čo je to? sa nedá spustiť.')
  }
  let pick: Obrazok
  if (s.dailyActive && s.dailyDay) {
    const set = obrazokDailyPictures(s.dailyDay)
    pick = set[Math.min(s.round - 1, set.length - 1)] ?? set[0]
  } else {
    const used = new Set(s.usedIds ?? [])
    const cats = new Set(s.categories ?? OBRAZOK_CATEGORIES)
    const pools = [
      OBRAZKY.filter((o) => cats.has(o.category) && o.difficulty === s.difficulty),
      OBRAZKY.filter((o) => cats.has(o.category)),
      OBRAZKY.filter((o) => o.difficulty === s.difficulty),
      OBRAZKY,
    ]
    let pool: Obrazok[] = []
    for (const p of pools) {
      const fresh = p.filter((o) => !used.has(String(o.id)))
      if (fresh.length > 0) {
        pool = fresh
        break
      }
    }
    if (pool.length === 0) {
      s.usedIds = []
      pool = pools[pools.length - 1]
    }
    pick = pickRandom(pool)
  }
  s.usedIds = [...(s.usedIds ?? []), String(pick.id)]
  return {
    id: String(pick.id),
    name: pick.name,
    aliases: [...(pick.aliases ?? [])],
    category: pick.category,
    difficulty: pick.difficulty,
    img: pick.img,
  }
}

function setupObrazokRound(
  s: ObrazokState,
  picture: ObrazokPictureState,
  delayMs = 0,
): void {
  s.phase = 'round'
  s.picture = picture
  s.mediaKey = newMediaKey()
  s.difficulty = picture.difficulty
  s.tileOrder = obrazokShuffledTiles(
    s.dailyActive && s.dailyDay ? `obrazok-tiles-${s.dailyDay}-${s.round}` : null,
  )
  // Prvé kolo: startedAt je až po intre, odkrývanie dovtedy stojí.
  s.startedAt = new Date(Date.now() + delayMs).toISOString()
  s.pausedMs = 0
  s.pauseStartedAt = null
  s.buzzQueue = []
  s.buzzEndsAt = null
  s.eliminatedIds = []
  s.lastChanceEndsAt = null
  s.lastChanceGuessedIds = []
  s.guesses = []
  s.typoConfirms = []
  s.lastPoints = {}
  s.revealedBy = null
  s.revealedPct = null
}

/** Uzavrie kolo odhalením: body (základ + bonus za sériu 🔥 R6),
 *  galéria (R7), série ostatných padajú. Vráti udelené body. */
function finalizeObrazokRound(
  s: ObrazokState,
  winnerId: string | null,
  basePoints: number,
  revealedPct: number,
  elapsedMs: number,
): Record<string, number> {
  const streakBefore = winnerId ? (s.streaks[winnerId] ?? 0) : 0
  const points = winnerId ? basePoints + streakBefore : 0
  const awarded: Record<string, number> = winnerId ? { [winnerId]: points } : {}
  s.phase = 'reveal'
  s.revealedBy = winnerId
  s.revealedPct = revealedPct
  s.lastPoints = awarded
  s.buzzQueue = []
  s.buzzEndsAt = null
  s.pauseStartedAt = null
  s.lastChanceEndsAt = null
  s.typoConfirms = []
  const streaks: Record<string, number> = {}
  for (const id of Object.keys(s.streaks ?? {})) streaks[id] = 0
  if (winnerId) {
    streaks[winnerId] = streakBefore + 1
    s.correctCounts = {
      ...s.correctCounts,
      [winnerId]: (s.correctCounts[winnerId] ?? 0) + 1,
    }
    if (
      !s.best ||
      revealedPct < s.best.revealedPct ||
      (revealedPct === s.best.revealedPct && points > s.best.points)
    ) {
      s.best = {
        playerId: winnerId,
        points,
        revealedPct,
        name: s.picture?.name ?? '',
      }
    }
  }
  s.streaks = streaks
  if (s.picture && !(s.gallery ?? []).some((g) => g.round === s.round)) {
    s.gallery = [
      ...(s.gallery ?? []),
      {
        round: s.round,
        img: s.picture.img,
        name: s.picture.name,
        category: s.picture.category,
        byId: winnerId,
        points,
        revealedPct,
      },
    ]
  }
  if (s.dailyActive) s.dailyMs = (s.dailyMs ?? 0) + Math.max(0, Math.round(elapsedMs))
  return awarded
}

/**
 * Ak už hádali všetci (a nikto neuhádol), obrázok sa odhalí hneď
 * (Daniel 31. 12. 2026) — nečaká sa na úplné odkrytie ani na
 * koniec poslednej šance. V kole to znamená, že všetci hráči sú
 * po nesprávnom tipe vonku a fronta je prázdna; v poslednej šanci,
 * že všetci už tipovali. Čakajúci preklep odhalenie blokuje, kým
 * ho hráč nepotvrdí alebo nevyprší.
 */
function obrazokRevealIfAllGuessed(
  s: ObrazokState,
  playerIds: string[] | null,
  now: number,
): boolean {
  if (!playerIds || playerIds.length === 0) return false
  if ((s.typoConfirms ?? []).length > 0) return false
  if (s.phase === 'round') {
    if ((s.buzzQueue ?? []).length > 0) return false
    const eliminated = new Set(s.eliminatedIds ?? [])
    if (!playerIds.every((id) => eliminated.has(id))) return false
    const revealedCount = obrazokRevealedCount(s, now)
    finalizeObrazokRound(
      s,
      null,
      0,
      Math.round((revealedCount / OBRAZOK_TILES) * 100),
      (revealedCount / OBRAZOK_TILES) * obrazokRevealTotalMs(s),
    )
    return true
  }
  if (s.phase === 'last') {
    const guessed = new Set(s.lastChanceGuessedIds ?? [])
    if (!playerIds.every((id) => guessed.has(id))) return false
    const lastElapsed =
      obrazokRevealTotalMs(s) +
      Math.max(
        0,
        OBRAZOK_LAST_CHANCE_SECONDS * 1000 -
          (s.lastChanceEndsAt ? Date.parse(s.lastChanceEndsAt) - now : 0),
      )
    finalizeObrazokRound(s, null, 0, 100, lastElapsed)
    return true
  }
  return false
}

/** Nesprávny tip: záznam, séria padá, v kole hráč vypadáva a
 *  možnosť dostane ďalší z fronty (B6); keď už hádali všetci,
 *  kolo sa hneď odhalí. */
function applyObrazokWrongGuess(
  s: ObrazokState,
  playerId: string,
  text: string,
  lastChance: boolean,
  now: number,
  playerIds: string[] | null,
): void {
  s.guesses = [
    ...(s.guesses ?? []),
    { playerId, text, correct: false, at: new Date(now).toISOString(), lastChance },
  ]
  s.streaks = { ...s.streaks, [playerId]: 0 }
  if (lastChance) {
    s.lastChanceGuessedIds = [
      ...new Set([...(s.lastChanceGuessedIds ?? []), playerId]),
    ]
  } else {
    s.eliminatedIds = [...new Set([...(s.eliminatedIds ?? []), playerId])]
    s.buzzQueue = (s.buzzQueue ?? []).filter((q) => q.playerId !== playerId)
    if (s.buzzQueue.length > 0) {
      s.buzzEndsAt = new Date(now + OBRAZOK_BUZZ_SECONDS * 1000).toISOString()
    } else {
      s.buzzEndsAt = null
      if (s.pauseStartedAt) {
        s.pausedMs = (s.pausedMs ?? 0) + Math.max(0, now - Date.parse(s.pauseStartedAt))
        s.pauseStartedAt = null
      }
    }
  }
  obrazokRevealIfAllGuessed(s, playerIds, now)
}

/**
 * Lenivé uzavretie časov kola (polling všetkých hráčov):
 * vypršaný tip (B4) posunie frontu (B6), úplné odkrytie otvorí
 * 5 s poslednú šancu (O4), jej vypršanie kolo odhalí bez víťaza.
 * Nepotvrdený preklep po lehote platí ako nesprávny tip a keď už
 * hádali všetci, odhalí sa hneď (playerIds = aktuálni hráči).
 * Mutuje klon stavu; vráti true, keď sa niečo zmenilo.
 */
function expireObrazokState(
  s: ObrazokState,
  now = Date.now(),
  playerIds: string[] | null = null,
): boolean {
  let changed = false
  if (s.phase === 'round' || s.phase === 'last') {
    const pending = s.typoConfirms ?? []
    const expired = pending.filter((p) => now >= Date.parse(p.confirmEndsAt))
    if (expired.length > 0) {
      s.typoConfirms = pending.filter((p) => now < Date.parse(p.confirmEndsAt))
      for (const p of expired) {
        if (s.phase !== 'round' && s.phase !== 'last') break
        applyObrazokWrongGuess(s, p.playerId, p.guessText, p.lastChance, now, playerIds)
      }
      changed = true
    }
    if (obrazokRevealIfAllGuessed(s, playerIds, now)) return true
  }
  if (s.phase === 'round') {
    const active = (s.buzzQueue ?? [])[0]
    if (active && s.buzzEndsAt && now >= Date.parse(s.buzzEndsAt)) {
      // Čas na tip vypršal = nesprávny tip (B4): bez bodu, ale hráč
      // môže hádať ďalej (Daniel 13. 12. 2026); možnosť dostane
      // ďalší prihlásený z fronty (B6).
      s.guesses = [
        ...(s.guesses ?? []),
        {
          playerId: active.playerId,
          text: '',
          correct: false,
          at: new Date(now).toISOString(),
          lastChance: false,
          timedOut: true,
        },
      ]
      s.streaks = { ...s.streaks, [active.playerId]: 0 }
      s.eliminatedIds = [...new Set([...(s.eliminatedIds ?? []), active.playerId])]
      s.buzzQueue = (s.buzzQueue ?? []).slice(1)
      if (s.buzzQueue.length > 0) {
        s.buzzEndsAt = new Date(now + OBRAZOK_BUZZ_SECONDS * 1000).toISOString()
      } else {
        // Fronta prázdna — odkrývanie pokračuje (pauza O3 končí).
        s.buzzEndsAt = null
        if (s.pauseStartedAt) {
          s.pausedMs = (s.pausedMs ?? 0) + Math.max(0, now - Date.parse(s.pauseStartedAt))
          s.pauseStartedAt = null
        }
      }
      // Ak už hádali (alebo im vypršal čas) všetci, odhaľ hneď.
      obrazokRevealIfAllGuessed(s, playerIds, now)
      return true
    }
    if ((s.buzzQueue ?? []).length === 0 && obrazokRevealedCount(s, now) >= OBRAZOK_TILES) {
      const fullAt = obrazokFullRevealAt(s) ?? now
      const lastEnds = fullAt + OBRAZOK_LAST_CHANCE_SECONDS * 1000
      if (now >= lastEnds) {
        finalizeObrazokRound(
          s,
          null,
          0,
          100,
          obrazokRevealTotalMs(s) + OBRAZOK_LAST_CHANCE_SECONDS * 1000,
        )
      } else {
        s.phase = 'last'
        s.lastChanceEndsAt = new Date(lastEnds).toISOString()
      }
      return true
    }
    return changed
  }
  if (s.phase === 'last' && s.lastChanceEndsAt && now >= Date.parse(s.lastChanceEndsAt)) {
    finalizeObrazokRound(
      s,
      null,
      0,
      100,
      obrazokRevealTotalMs(s) + OBRAZOK_LAST_CHANCE_SECONDS * 1000,
    )
    return true
  }
  return changed
}

async function expireObrazokIfNeeded(gameId: string): Promise<boolean> {
  const playerIds = (await fetchPlayers(gameId)).map((p) => p.id)
  const { changed } = await updateModeState<ObrazokState>(gameId, 'obrazok_state', (s) =>
    expireObrazokState(s, Date.now(), playerIds) ? s : null,
  )
  return changed
}

function obrazokView(
  state: ObrazokState | null,
  me: Player,
  players: Player[],
  code: string,
): ObrazokView | null {
  if (!state) return null
  const names = nameMap(players)
  const nameOf = (id: string) => names.get(id) ?? '???'
  const now = Date.now()
  // Efektívna posledná šanca aj pred lenivým zápisom (getState ho
  // zapíše cez expireNewGamesIfNeeded) — 5 s okno sa nesmie stratiť
  // čakaním na polling.
  let phase = state.phase
  let lastChanceEndsAt = state.lastChanceEndsAt ?? null
  if (
    phase === 'round' &&
    (state.buzzQueue ?? []).length === 0 &&
    obrazokRevealedCount(state, now) >= OBRAZOK_TILES
  ) {
    const fullAt = obrazokFullRevealAt(state) ?? now
    const lastEnds = fullAt + OBRAZOK_LAST_CHANCE_SECONDS * 1000
    if (now < lastEnds) {
      phase = 'last'
      lastChanceEndsAt = new Date(lastEnds).toISOString()
    }
  }
  const revealed = phase === 'reveal' || phase === 'finished'
  const picture = state.picture ?? null
  const revealedCount = obrazokRevealedCount(state, now)
  const queue = state.buzzQueue ?? []
  const myQueueIdx = queue.findIndex((q) => q.playerId === me.id)
  return {
    phase,
    speed: obrazokSpeed(state),
    difficultyMode: state.difficultyMode,
    categories: [...(state.categories ?? OBRAZOK_CATEGORIES)],
    category: picture && phase !== 'lobby' ? picture.category : null,
    categoryLabel:
      picture && phase !== 'lobby'
        ? (OBRAZOK_CATEGORY_LABELS[picture.category] ?? picture.category)
        : null,
    difficulty: state.difficulty,
    difficultyLabel: ['', 'Ľahké', 'Stredné', 'Ťažké'][state.difficulty] ?? '',
    lengthMode: state.lengthMode,
    totalRounds: state.totalRounds,
    targetScore: state.targetScore,
    daily: !!state.daily,
    dailyActive: !!state.dailyActive,
    dailyDay: state.dailyDay ?? null,
    round: state.round,
    // Pred odhalením idú klientovi len URL už odkrytých dlaždíc
    // (server ich vydá len po overení kľúča a času odkrytia) —
    // celý obrázok, názov ani aliasy sa neposielajú.
    tiles: Array.from({ length: OBRAZOK_TILES }, (_, tile) =>
      picture &&
        state.mediaKey &&
        (phase === 'round' || phase === 'last') &&
        (state.tileOrder ?? []).slice(0, revealedCount).includes(tile)
        ? obrazokTileUrl(code, state.mediaKey, tile)
        : null
    ),
    cols: OBRAZOK_COLS,
    rows: OBRAZOK_ROWS,
    totalTiles: OBRAZOK_TILES,
    tileOrder: [...(state.tileOrder ?? [])],
    startedAt: state.startedAt ?? null,
    pausedMs: state.pausedMs ?? 0,
    pauseStartedAt: state.pauseStartedAt ?? null,
    revealTotalMs: obrazokRevealTotalMs(state),
    serverNow: new Date(now).toISOString(),
    revealedCount,
    revealedPct: Math.round((revealedCount / OBRAZOK_TILES) * 100),
    pointsNow:
      queue.length > 0
        ? obrazokPointsForRevealed(queue[0].revealedCount)
        : obrazokPointsForRevealed(revealedCount),
    buzzQueueNames: queue.map((q) => nameOf(q.playerId)),
    buzzedByName: queue.length > 0 ? nameOf(queue[0].playerId) : null,
    buzzedByMe: queue.length > 0 && queue[0].playerId === me.id,
    myQueuePosition: myQueueIdx >= 0 ? myQueueIdx : null,
    buzzEndsAt: queue.length > 0 ? (state.buzzEndsAt ?? null) : null,
    eliminatedNames: (state.eliminatedIds ?? []).map(nameOf),
    eliminatedMe: (state.eliminatedIds ?? []).includes(me.id),
    lastChanceEndsAt: phase === 'last' ? lastChanceEndsAt : null,
    lastChanceGuessedMe: (state.lastChanceGuessedIds ?? []).includes(me.id),
    // Návrh opravy preklepu vidí len hráč, ktorý tipoval — ostatným
    // sa názov obrázka pred odhalením neposiela.
    typoConfirmMe: (() => {
      if (phase !== 'round' && phase !== 'last') return null
      const pending = (state.typoConfirms ?? []).find((p) => p.playerId === me.id)
      return pending
        ? { guessText: pending.guessText, suggestion: pending.suggestion }
        : null
    })(),
    guesses: (state.guesses ?? []).map((g) => ({
      name: nameOf(g.playerId),
      text: g.text,
      correct: g.correct,
      lastChance: !!g.lastChance,
      timedOut: !!g.timedOut,
    })),
    streaks: Object.entries(state.streaks ?? {})
      .filter(([, n]) => n >= 2)
      .map(([id, streak]) => ({ name: nameOf(id), streak })),
    correctCounts: Object.entries(state.correctCounts ?? {})
      .filter(([, n]) => n > 0)
      .map(([id, count]) => ({ name: nameOf(id), count })),
    lastPoints: revealed
      ? Object.entries(state.lastPoints ?? {}).map(([id, points]) => ({
          name: nameOf(id),
          points,
        }))
      : [],
    revealed:
      revealed && picture
        ? {
            name: picture.name,
            category: picture.category,
            categoryLabel:
              OBRAZOK_CATEGORY_LABELS[picture.category] ?? picture.category,
            img: state.mediaKey ? obrazokFullUrl(code, state.mediaKey) : null,
            byName: state.revealedBy ? nameOf(state.revealedBy) : null,
            points: state.revealedBy ? (state.lastPoints?.[state.revealedBy] ?? 0) : 0,
            revealedPct: state.revealedPct ?? 100,
          }
        : null,
    gallery: (state.gallery ?? []).map((g) => ({
      round: g.round,
      // Nikdy priama Wikimedia URL (názov súboru = odpoveď pre
      // ďalšie kolá); len proxy s kľúčom galérie.
      img: state.galleryKey ? obrazokGalleryUrl(code, state.galleryKey, g.round) : null,
      name: g.name,
      categoryLabel: OBRAZOK_CATEGORY_LABELS[g.category] ?? g.category,
      byName: g.byId ? nameOf(g.byId) : null,
      points: g.points,
      revealedPct: g.revealedPct,
    })),
    winnerNames: (state.winnerIds ?? []).map(nameOf),
    best: state.best
      ? {
          name: nameOf(state.best.playerId),
          points: state.best.points,
          revealedPct: state.best.revealedPct,
          title: state.best.name,
        }
      : null,
  }
}

async function startObrazokGame(
  game: Game,
  players: Player[],
  prev: ObrazokState,
): Promise<void> {
  const state = cloneModeState(prev)
  state.round = 1
  state.usedIds = []
  state.streaks = {}
  state.correctCounts = {}
  state.best = null
  state.gallery = []
  state.galleryKey = newMediaKey()
  state.winnerIds = []
  state.dailyMs = 0
  // Denná výzva je sólo — s partiou sa hrá bežná hra.
  state.dailyActive = !!state.daily && players.length === 1
  state.dailyDay = state.dailyActive ? bratislavaDayString() : null
  state.difficulty = state.dailyActive
    ? 1
    : obrazokDifficultyForRound(state.difficultyMode, state.lengthMode, state.totalRounds, 1)
  const picture = pickObrazok(state)
  setupObrazokRound(state, picture, OBRAZOK_INTRO_DELAY_MS)
  state.version = prev.version + 1
  await writeModeState(game.id, 'obrazok_state', state)
}

export async function updateObrazokSettings(
  code: string,
  token: string,
  opts: {
    speed?: ObrazokSpeed
    difficultyMode?: ObrazokDifficultyMode
    categories?: string[]
    lengthMode?: 'rounds' | 'target'
    totalRounds?: number
    targetScore?: number
    daily?: boolean
  },
): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (!me.is_host) throw new Error('Nastavenia mení len hostiteľ.')
  if (game.status !== 'lobby') throw new Error('Nastavenia sa dajú meniť len pred štartom.')
  if (game.mode !== 'obrazok') throw new Error('Toto nie je režim Čo je to?.')
  const prev = parseModeState<ObrazokState>(game.obrazok_state)
  if (!prev) throw new Error(OBRAZOK_MISSING_MIGRATION_MSG)
  const next = cloneModeState(prev)
  if (opts.speed !== undefined) {
    if (!['pomala', 'stredna', 'rychla'].includes(opts.speed)) {
      throw new Error('Neznáma rýchlosť odkrývania.')
    }
    next.speed = opts.speed
  }
  if (opts.difficultyMode !== undefined) {
    if (!['lahke', 'stredne', 'tazke', 'miesane'].includes(opts.difficultyMode)) {
      throw new Error('Neznáma obtiažnosť.')
    }
    next.difficultyMode = opts.difficultyMode
  }
  if (opts.categories !== undefined) {
    const cats = [...new Set(opts.categories)].filter((c) =>
      (OBRAZOK_CATEGORIES as string[]).includes(c),
    ) as ObrazokKategoria[]
    if (cats.length === 0) throw new Error('Zapnutá musí byť aspoň jedna kategória.')
    next.categories = cats
  }
  if (opts.lengthMode) next.lengthMode = opts.lengthMode
  if (opts.totalRounds !== undefined) {
    if (![5, 10, 15].includes(opts.totalRounds)) {
      throw new Error('Počet kôl je 5, 10 alebo 15.')
    }
    next.totalRounds = opts.totalRounds
  }
  if (opts.targetScore !== undefined) {
    if (![10, 20, 30].includes(opts.targetScore)) {
      throw new Error('Cieľ je 10, 20 alebo 30 bodov.')
    }
    next.targetScore = opts.targetScore
  }
  if (opts.daily !== undefined) next.daily = !!opts.daily
  next.version = prev.version + 1
  await writeModeState(game.id, 'obrazok_state', next)
}

/** „Viem!" — server rozhodne poradie, ďalší čakajú vo fronte (B6).
 *  Odkrývanie sa pauzne, kým fronta nie je prázdna (O3). */
export async function buzzObrazok(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'obrazok') throw new Error('Toto nie je režim Čo je to?.')
  await expireObrazokIfNeeded(game.id)
  const { changed } = await updateModeState<ObrazokState>(game.id, 'obrazok_state', (s) => {
    expireObrazokState(s)
    if (s.phase === 'last') {
      throw new Error('Obrázok je celý odkrytý — posledná šanca: tipuj rovno písaním!')
    }
    if (s.phase !== 'round') return null
    if (s.startedAt && Date.now() < Date.parse(s.startedAt)) {
      throw new Error('Hra začne, až keď skončí intro.')
    }
    if ((s.eliminatedIds ?? []).includes(me.id)) {
      throw new Error('Po nesprávnom tipe v tomto kole už tipovať nemôžeš — počkaj na poslednú šancu.')
    }
    if ((s.buzzQueue ?? []).some((q) => q.playerId === me.id)) {
      throw new Error('Už si prihlásený — čakáš vo fronte.')
    }
    const now = Date.now()
    const first = (s.buzzQueue ?? []).length === 0
    s.buzzQueue = [
      ...(s.buzzQueue ?? []),
      { playerId: me.id, at: new Date(now).toISOString(), revealedCount: obrazokRevealedCount(s, now) },
    ]
    if (first) {
      s.pauseStartedAt = new Date(now).toISOString()
      s.buzzEndsAt = new Date(now + OBRAZOK_BUZZ_SECONDS * 1000).toISOString()
    }
    return s
  })
  if (!changed) throw new Error('Kolo práve nebeží.')
}

/** Normalizácia tipu: bez diakritiky a interpunkcie (B7). */
export function obrazokNormalize(raw: string): string {
  return String(raw ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

/** Hrubý slovenský kmeň slova — gramatické tvary (B1): Eiffelovej
 *  veže ≈ Eiffelova veža, hradu ≈ hrad. */
function obrazokStem(word: string): string {
  let w = word
  const suffixes = [
    'ovej', 'ovho', 'ovmu', 'ovych', 'ovym', 'ovu', 'ova', 'ove', 'ovy',
    'eho', 'emu', 'ych', 'ym', 'ej', 'om', 'ou', 'ach', 'ami', 'ov',
    'u', 'a', 'e', 'i', 'o', 'y',
  ]
  for (const suf of suffixes) {
    if (w.length - suf.length >= 3 && w.endsWith(suf)) {
      w = w.slice(0, -suf.length)
      break
    }
  }
  return w
}

function obrazokStemmed(normalized: string): string {
  return normalized.split(' ').map(obrazokStem).join(' ')
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(
        dp[j] + 1,
        dp[j - 1] + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      prev = tmp
    }
  }
  return dp[b.length]
}

/**
 * Bežné varianty/synonymá (normalizované, bez diakritiky): hráč pri
 * stole povie kačka/káčer namiesto kačica, pivko namiesto pivo,
 * rajčina namiesto paradajka a pod. (Daniel 13. 12. 2026 — Kačka aj
 * Káčer mu neuznalo.) Ak tip aj názov/alias patria do rovnakej
 * skupiny, tip platí. Skupiny zámerne nespájajú samostatné obrázky
 * (sliepka ≠ kohút, jeleň ≠ srna, žaba ≠ ropucha).
 */
const OBRAZOK_VARIANTY: string[][] = [
  ['kacica', 'kacka', 'kacer', 'kaciatko', 'kacatko'],
  ['hus', 'gunar', 'huska'],
  ['krava', 'byk', 'bik', 'telca', 'tele', 'telicka'],
  ['ovca', 'baran', 'jahna', 'jahniatko', 'ovecka'],
  ['koza', 'cap', 'kozla', 'kozliatko', 'kozicka'],
  ['kon', 'kobyla', 'zrieba', 'zriebatko', 'konik'],
  ['pes', 'fena', 'stena', 'steniatko', 'psik', 'psicek'],
  ['macka', 'kocur', 'maciatko', 'macicka', 'macik'],
  ['lev', 'levica', 'lvi', 'lvice'],
  ['tiger', 'tigrica', 'tigrik'],
  ['vlk', 'vlcica', 'vlca', 'vlcik'],
  ['medved', 'medvedica', 'medvedik', 'macko'],
  ['jelen', 'lan', 'jelenik'],
  ['srna', 'srnec', 'srnka', 'srnca'],
  ['diviak', 'diviacica', 'diviacik'],
  ['prasa', 'brav', 'svina', 'osipana', 'prasiatko', 'prasiacko', 'vepr'],
  ['sliepka', 'kura', 'kurca', 'kurciatko', 'slepice'],
  ['kohut', 'kohutik'],
  ['zajac', 'kralik', 'zajacik', 'kralicek'],
  ['mys', 'myska', 'mysicka'],
  ['potkan', 'krysa'],
  ['zaba', 'zabka', 'zabiak'],
  ['had', 'zmija', 'hadik'],
  ['sova', 'sovicka'],
  ['orol', 'orlica'],
  ['bocian', 'bocianik'],
  ['labut', 'labutka'],
  ['pav', 'pavica'],
  ['papagaj', 'papagajik'],
  ['delfin', 'delfinik'],
  ['velryba', 'velrybka'],
  ['zralok', 'zralocik'],
  ['chobotnica', 'chobotnicka'],
  ['meduza', 'meduzka'],
  ['slimak', 'slimacik'],
  ['motyl', 'motylik'],
  ['vcela', 'vcelka', 'vcelicka'],
  ['mravec', 'mravcek'],
  ['pavuk', 'pavucik'],
  ['lienka', 'lienoska'],
  ['jezko', 'jez'],
  ['vevericka', 'veverica'],
  ['liska', 'lisiak', 'liska'],
  ['korytnacka', 'korytnaciak'],
  ['krokodil', 'krokodyl'],
  ['hroch', 'hrosik'],
  ['zirafa', 'zirafka'],
  ['zebra', 'zebricka'],
  ['gorila', 'gorilka'],
  ['panda', 'pandicka'],
  ['koala', 'koalka'],
  ['klokan', 'klokanica'],
  ['tucniak', 'tucniacik'],
  ['krab', 'krabik'],
  ['ryba', 'rybka', 'rybicka'],
  ['vtak', 'vtacik', 'vtacatko'],
  ['zemiak', 'brambor', 'krumpla', 'zemiacik'],
  ['hranolky', 'hranolceky', 'hranolky'],
  ['cestoviny', 'pasta'],
  ['palacinky', 'palacinka'],
  ['chlieb', 'chlebik'],
  ['donut', 'donuty', 'kobliha', 'siska'],
  ['torta', 'dorta', 'torticka'],
  ['zmrzlina', 'zmrzka'],
  ['cokolada', 'coko', 'cokoladka'],
  ['bonbony', 'cukriky', 'bonbon'],
  ['lizanka', 'lizatko'],
  ['popcorn', 'pukance'],
  ['susienky', 'keksy', 'susienka', 'keksik'],
  ['dzem', 'marmelada'],
  ['vajce', 'vajicko'],
  ['klobasa', 'klobaska'],
  ['rezen', 'rizek', 'schnitzel', 'rezencek'],
  ['knedle', 'knedla', 'knedlik'],
  ['pirohy', 'pirozky'],
  ['polievka', 'polivka', 'polievocka'],
  ['jablko', 'jablicko'],
  ['hruska', 'hrusticka'],
  ['banan', 'bananik'],
  ['jahoda', 'jahodka'],
  ['malina', 'malinka'],
  ['cucoriedka', 'borovka', 'cucoriedky', 'boruvky'],
  ['cernica', 'ostruzina', 'cernice'],
  ['hrozno', 'hroznicko'],
  ['melon', 'dyna'],
  ['broskyna', 'broskev'],
  ['marhula', 'merunka'],
  ['slivka', 'svestka'],
  ['ceresna', 'tresne', 'ceresne'],
  ['paradajka', 'rajcina', 'paradajky', 'rajciny'],
  ['uhorka', 'okurka', 'uhorky'],
  ['mrkva', 'mrkvicka'],
  ['cibula', 'cibulka'],
  ['paprika', 'papricka'],
  ['brokolica', 'brokolicka'],
  ['karfiol', 'kvetak'],
  ['baklazan', 'lilek'],
  ['kukurica', 'kukuricka'],
  ['hrasok', 'hrasek'],
  ['fazula', 'fazolka'],
  ['sosovica', 'cocka'],
  ['cicer', 'cizrna'],
  ['orech', 'oriesok'],
  ['mandle', 'mandlicka'],
  ['arasidy', 'fistasiky'],
  ['gastan', 'gastanko'],
  ['kava', 'kaficko'],
  ['caj', 'cajik'],
  ['pivo', 'pivko', 'pivecko'],
  ['vino', 'vinko'],
  ['sampanske', 'sekt'],
  ['limonada', 'limo'],
  ['dzus', 'juice'],
  ['gulas', 'gulasik'],
  ['halusky', 'halusocky'],
  ['trdelnik', 'trdlo'],
  ['auto', 'auticko', 'automobil'],
  ['bicykel', 'bajk', 'bike'],
  ['motorka', 'motocykel'],
  ['lietadlo', 'letadlo'],
  ['lod', 'lodka', 'korab'],
  ['vlak', 'vlacik'],
  ['dom', 'domcek', 'chalupa'],
  ['strom', 'stromcek'],
  ['kvet', 'kvetina', 'kvietok'],
  ['slnko', 'slunko'],
  ['mesiac', 'luna'],
  ['hviezda', 'hviezdicka'],
  ['srdce', 'srdiecko'],
  ['kniha', 'knizka'],
  ['telefon', 'mobil', 'smartfon'],
  ['pocitac', 'komputer', 'notebook', 'laptop'],
  ['televizor', 'telka', 'tv'],
  ['fotoaparat', 'fotak', 'kamera'],
  ['gitara', 'gitaricka'],
  ['husle', 'housle'],
  ['klavir', 'piano'],
  ['bicie', 'bubny'],
  ['lopta', 'lopticka', 'mic'],
]

/** Príliš všeobecné slová — samotné z viacslovného názvu nestačia. */
const OBRAZOK_VSEOBECNE = new Set([
  'veza', 'hrad', 'most', 'socha', 'hora', 'ostrov', 'mesto', 'namestie',
  'chram', 'katedrala', 'bazilika', 'palac', 'muzeum', 'park', 'budova',
  'polievka', 'salat', 'maslo', 'caj', 'vino', 'dzus', 'kral', 'kralovna',
  'princ', 'princezna', 'svaty', 'svata', 'velky', 'velka', 'maly', 'mala',
  'novy', 'nova', 'stary', 'stara', 'biely', 'biela', 'cierny', 'cierna',
  'cerveny', 'cervena', 'morsky', 'morska', 'morske', 'domaci', 'domaca',
  'lesny', 'lesna', 'polny', 'polna', 'divy', 'diva', 'americky', 'americka',
])

function obrazokVariantMatch(guess: string, candidate: string): boolean {
  const gTokens = guess.split(' ')
  const cTokens = candidate.split(' ')
  for (const skupina of OBRAZOK_VARIANTY) {
    const gHit = skupina.some((v) => v === guess || gTokens.includes(v))
    if (!gHit) continue
    if (skupina.some((v) => v === candidate || cTokens.includes(v))) return true
  }
  return false
}

/**
 * Sedí písaný tip na tajný obrázok? (B1 + B7) Bez diakritiky,
 * drobný preklep podľa dĺžky (Levenshtein), gramatické tvary cez
 * kmene, aliasy, bežné varianty/synonymá (kačka = kačica), hlavné
 * slovo z viacslovného názvu (kačica = Kačica mandarínska) a pri
 * osobách (známi/historické) stačí priezvisko.
 */
export function obrazokGuessMatches(
  picture: { name: string; aliases: string[]; category: string },
  guess: string,
): boolean {
  const g = obrazokNormalize(guess)
  if (!g) return false
  const candidates = [picture.name, ...(picture.aliases ?? [])]
  // Pri osobách stačí priezvisko (posledné slovo mena aj aliasov).
  if (picture.category === 'znami' || picture.category === 'historicke') {
    for (const c of [...candidates]) {
      const words = obrazokNormalize(c).split(' ')
      if (words.length >= 2) candidates.push(words[words.length - 1])
    }
  }
  const gStem = obrazokStemmed(g)
  const gTokens = new Set(g.split(' '))
  for (const raw of candidates) {
    const c = obrazokNormalize(raw)
    if (!c) continue
    if (g === c || gStem === obrazokStemmed(c)) return true
    // Bežný variant/synonymum (kačka/káčer = kačica, pivko = pivo).
    if (obrazokVariantMatch(g, c)) return true
    // Tip obsahuje celé meno aj s doplnkom („Eiffelova veža v Paríži").
    const cTokens = c.split(' ')
    if (cTokens.length >= 2 && cTokens.every((t) => gTokens.has(t))) return true
    // Hlavné slovo z viacslovného názvu stačí (kačica pri Kačici
    // mandarínskej, hviezda pri morskej hviezde) — okrem príliš
    // všeobecných slov (veža, hrad, polievka…).
    if (cTokens.length >= 2 && gTokens.size === 1) {
      const [gToken] = [...gTokens]
      if (
        cTokens.some(
          (t) =>
            t.length >= 4 &&
            !OBRAZOK_VSEOBECNE.has(t) &&
            (t === gToken || obrazokStem(t) === obrazokStem(gToken)),
        )
      ) {
        return true
      }
    }
    // Drobný preklep: tolerancia podľa dĺžky, prvé písmeno sedí.
    const gc = g.replace(/ /g, '')
    const cc = c.replace(/ /g, '')
    const tol = cc.length <= 3 ? 0 : cc.length <= 6 ? 1 : cc.length <= 12 ? 2 : 3
    if (
      tol > 0 &&
      gc[0] === cc[0] &&
      Math.abs(gc.length - cc.length) <= tol &&
      levenshtein(gc, cc) <= tol
    ) {
      return true
    }
    const gs = gStem.replace(/ /g, '')
    const cs = obrazokStemmed(c).replace(/ /g, '')
    if (
      tol > 0 &&
      gs[0] === cs[0] &&
      Math.abs(gs.length - cs.length) <= tol &&
      levenshtein(gs, cs) <= tol
    ) {
      return true
    }
  }
  return false
}

/**
 * Návrh opravy preklepu (Daniel 31. 12. 2026): tip, ktorý
 * obrazokGuessMatches neuznal, ale je tesne vedľa názvu/aliasu
 * (Hlobus → Glóbus — prvé písmeno zle), sa hráčovi ponúkne na
 * potvrdenie „Mali ste na mysli: Glóbus?". Rovnaká tolerancia
 * ako pri automatickom uznaní preklepu, len bez podmienky, že
 * prvé písmeno sedí; prehodené susedné písmená sa počítajú ako
 * jeden preklep. Vracia kanonický názov obrázka, inak null.
 */
export function obrazokTypoSuggestion(
  picture: { name: string; aliases: string[]; category: string },
  guess: string,
): string | null {
  if (obrazokGuessMatches(picture, guess)) return null
  const g = obrazokNormalize(guess).replace(/ /g, '')
  if (g.length < 3) return null
  const candidates = new Set<string>()
  for (const raw of [picture.name, ...(picture.aliases ?? [])]) {
    const c = obrazokNormalize(raw)
    if (!c) continue
    candidates.add(c.replace(/ /g, ''))
    // Hlavné slovo / priezvisko z viacslovného názvu.
    for (const token of c.split(' ')) {
      if (token.length >= 4 && !OBRAZOK_VSEOBECNE.has(token)) candidates.add(token)
    }
  }
  for (const c of candidates) {
    const tol = c.length <= 6 ? 1 : c.length <= 12 ? 2 : 3
    if (Math.abs(g.length - c.length) > tol) continue
    let dist = levenshtein(g, c)
    if (dist > tol && g.length === c.length) {
      // Prehodené susedné písmená (golbus → globus) = jeden preklep.
      const diff = [...g].map((ch, i) => (ch === c[i] ? -1 : i)).filter((i) => i >= 0)
      if (
        diff.length === 2 &&
        diff[1] === diff[0] + 1 &&
        g[diff[0]] === c[diff[1]] &&
        g[diff[1]] === c[diff[0]]
      ) {
        dist = 1
      }
    }
    if (dist <= tol) return picture.name
  }
  return null
}

/** Lehota na potvrdenie preklepu — v kole aj v poslednej šanci
 *  má hráč dosť času ťuknúť Áno/Nie, hra dovtedy čaká. */
export const OBRAZOK_TYPO_CONFIRM_SECONDS = 15

/**
 * Písaný tip. V kole tipuje aktívny z fronty (10 s, B4); nesprávny
 * tip je bez bodu a možnosť dostane ďalší vo fronte (B6). V
 * poslednej šanci tipujú všetci naraz, správne je za 1 bod (B5).
 * Správny tip kolo odhalí. Tesný preklep (Hlobus) sa najprv ponúkne
 * na potvrdenie (výsledok 'typo', Daniel 31. 12. 2026) — tip sa
 * zapíše až po Áno/Nie v confirmObrazokTypo. Keď už hádali
 * všetci, obrázok sa odhalí hneď.
 */
export async function guessObrazok(
  code: string,
  token: string,
  text: string,
): Promise<'correct' | 'wrong' | 'typo'> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'obrazok') throw new Error('Toto nie je režim Čo je to?.')
  const clean = String(text ?? '').trim().slice(0, 60)
  if (!clean) throw new Error('Napíš tip — čo je na obrázku?')
  await expireObrazokIfNeeded(game.id)
  const playerIds = (await fetchPlayers(game.id)).map((p) => p.id)
  let result: 'correct' | 'wrong' | 'typo' = 'wrong'
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<ObrazokState>(game.id, 'obrazok_state', (s) => {
    points = {}
    result = 'wrong'
    const now = Date.now()
    expireObrazokState(s, now, playerIds)
    if (!s.picture) return null
    if ((s.typoConfirms ?? []).some((p) => p.playerId === me.id)) {
      throw new Error('Najprv potvrď, či si mal/a na mysli navrhnuté slovo.')
    }
    if (s.phase === 'last') {
      if ((s.lastChanceGuessedIds ?? []).includes(me.id)) throw new Error('V poslednej šanci máš len jeden tip.')
      const correct = obrazokGuessMatches(s.picture, clean)
      if (correct) {
        s.lastChanceGuessedIds = [...(s.lastChanceGuessedIds ?? []), me.id]
        s.guesses = [
          ...(s.guesses ?? []),
          { playerId: me.id, text: clean, correct, at: new Date(now).toISOString(), lastChance: true },
        ]
        const lastElapsed =
          obrazokRevealTotalMs(s) +
          Math.max(
            0,
            OBRAZOK_LAST_CHANCE_SECONDS * 1000 -
              (s.lastChanceEndsAt ? Date.parse(s.lastChanceEndsAt) - now : 0),
          )
        points = finalizeObrazokRound(s, me.id, 1, 100, lastElapsed)
        result = 'correct'
        return s
      }
      const suggestion = obrazokTypoSuggestion(s.picture, clean)
      if (suggestion) {
        const confirmEndsAt = now + OBRAZOK_TYPO_CONFIRM_SECONDS * 1000
        s.typoConfirms = [
          ...(s.typoConfirms ?? []),
          {
            playerId: me.id,
            guessText: clean,
            suggestion,
            lastChance: true,
            confirmEndsAt: new Date(confirmEndsAt).toISOString(),
          },
        ]
        // Posledná šanca sa predĺži, kým hráč preklep nepotvrdí.
        if (!s.lastChanceEndsAt || Date.parse(s.lastChanceEndsAt) < confirmEndsAt) {
          s.lastChanceEndsAt = new Date(confirmEndsAt).toISOString()
        }
        result = 'typo'
        return s
      }
      applyObrazokWrongGuess(s, me.id, clean, true, now, playerIds)
      result = 'wrong'
      return s
    }
    if (s.phase !== 'round') return null
    const active = (s.buzzQueue ?? [])[0]
    if (!active || active.playerId !== me.id) {
      if ((s.buzzQueue ?? []).some((q) => q.playerId === me.id)) {
        throw new Error('Čakáš vo fronte — tipuje hráč pred tebou.')
      }
      throw new Error('Najprv ťukni „Viem!" — tipuje len prihlásený hráč.')
    }
    const correct = obrazokGuessMatches(s.picture, clean)
    if (correct) {
      s.guesses = [
        ...(s.guesses ?? []),
        { playerId: me.id, text: clean, correct, at: new Date(now).toISOString(), lastChance: false },
      ]
      const pct = Math.round((active.revealedCount / OBRAZOK_TILES) * 100)
      const elapsed = (active.revealedCount / OBRAZOK_TILES) * obrazokRevealTotalMs(s)
      points = finalizeObrazokRound(
        s,
        me.id,
        obrazokPointsForRevealed(active.revealedCount),
        pct,
        elapsed,
      )
      result = 'correct'
      return s
    }
    const suggestion = obrazokTypoSuggestion(s.picture, clean)
    if (suggestion) {
      const confirmEndsAt = now + OBRAZOK_TYPO_CONFIRM_SECONDS * 1000
      s.typoConfirms = [
        ...(s.typoConfirms ?? []),
        {
          playerId: me.id,
          guessText: clean,
          suggestion,
          lastChance: false,
          confirmEndsAt: new Date(confirmEndsAt).toISOString(),
        },
      ]
      // Čas na tip beží ďalej ako lehota na potvrdenie; odkrývanie
      // ostáva zastavené, kým hráč neodpovie.
      s.buzzEndsAt = new Date(confirmEndsAt).toISOString()
      result = 'typo'
      return s
    }
    // Nesprávny tip: bez bodu, možnosť dostane ďalší prihlásený
    // z fronty (B6); ak už hádali všetci, obrázok sa odhalí hneď.
    applyObrazokWrongGuess(s, me.id, clean, false, now, playerIds)
    result = 'wrong'
    return s
  })
  if (!changed) throw new Error('Kolo práve nebeží.')
  await applyPoints(points)
  return result
}

/**
 * Potvrdenie preklepu (Daniel 31. 12. 2026): Áno = hráč skutočne
 * myslel navrhnuté slovo, tip platí ako správny; Nie = pôvodný
 * tip bol nesprávny so všetkými dôsledkami (vypadnutie z kola /
 * minutá posledná šanca, prípadne okamžité odhalenie, ak už
 * hádali všetci).
 */
export async function confirmObrazokTypo(
  code: string,
  token: string,
  accept: boolean,
): Promise<'correct' | 'wrong'> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'obrazok') throw new Error('Toto nie je režim Čo je to?.')
  await expireObrazokIfNeeded(game.id)
  const playerIds = (await fetchPlayers(game.id)).map((p) => p.id)
  let result: 'correct' | 'wrong' = 'wrong'
  let points: Record<string, number> = {}
  const { changed } = await updateModeState<ObrazokState>(game.id, 'obrazok_state', (s) => {
    points = {}
    result = 'wrong'
    const now = Date.now()
    expireObrazokState(s, now, playerIds)
    const pending = (s.typoConfirms ?? []).find((p) => p.playerId === me.id)
    if (!pending || !s.picture) return null
    s.typoConfirms = (s.typoConfirms ?? []).filter((p) => p.playerId !== me.id)
    if (!accept) {
      applyObrazokWrongGuess(s, me.id, pending.guessText, pending.lastChance, now, playerIds)
      result = 'wrong'
      return s
    }
    s.guesses = [
      ...(s.guesses ?? []),
      {
        playerId: me.id,
        text: `${pending.guessText} → ${pending.suggestion}`,
        correct: true,
        at: new Date(now).toISOString(),
        lastChance: pending.lastChance,
      },
    ]
    if (pending.lastChance) {
      s.lastChanceGuessedIds = [...(s.lastChanceGuessedIds ?? []), me.id]
      const lastElapsed =
        obrazokRevealTotalMs(s) +
        Math.max(
          0,
          OBRAZOK_LAST_CHANCE_SECONDS * 1000 -
            (s.lastChanceEndsAt ? Date.parse(s.lastChanceEndsAt) - now : 0),
        )
      points = finalizeObrazokRound(s, me.id, 1, 100, lastElapsed)
    } else {
      const active = (s.buzzQueue ?? [])[0]
      const revealedCount = active?.playerId === me.id
        ? active.revealedCount
        : obrazokRevealedCount(s, now)
      const pct = Math.round((revealedCount / OBRAZOK_TILES) * 100)
      const elapsed = (revealedCount / OBRAZOK_TILES) * obrazokRevealTotalMs(s)
      points = finalizeObrazokRound(
        s,
        me.id,
        obrazokPointsForRevealed(revealedCount),
        pct,
        elapsed,
      )
    }
    result = 'correct'
    return s
  })
  if (!changed) throw new Error('Žiadny preklep na potvrdenie — lehota možno vypršala.')
  await applyPoints(points)
  return result
}

/** Rozstrel pri remíze na konci Čo je to? (R5) — rovnaké minihry
 *  ako klasika (piškvorky / vedomostná otázka, vyberá hostiteľ). */
async function tryStartObrazokTiebreak(game: Game, players: Player[]): Promise<boolean> {
  try {
    if (players.length < 2) return false
    const max = Math.max(...players.map((p) => p.total_points))
    if (max <= 0) return false
    const tied = players.filter((p) => p.total_points === max)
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
    console.warn('Rozstrel Čo je to? sa nepodarilo spustiť:', e)
    return false
  }
}

/** Ďalší obrázok, alebo finále (kolá / cieľ / denná výzva).
 *  Pri remíze nasleduje rozstrel (R5). */
export async function nextObrazokRound(code: string, token: string): Promise<void> {
  const { game } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode !== 'obrazok') throw new Error('Toto nie je režim Čo je to?.')
  await expireObrazokIfNeeded(game.id)
  const prev = parseModeState<ObrazokState>(
    (await fetchGame(code)).obrazok_state,
  )
  if (!prev) throw new Error(OBRAZOK_MISSING_MIGRATION_MSG)
  if (prev.phase !== 'reveal') throw new Error('Obrázok ešte nie je odhalený.')
  const players = await fetchPlayers(game.id)
  const max = players.length > 0 ? Math.max(...players.map((p) => p.total_points)) : 0
  const endReached = prev.dailyActive
    ? prev.round >= OBRAZOK_DAILY_ROUNDS
    : prev.lengthMode === 'rounds'
      ? prev.round >= prev.totalRounds
      : max >= prev.targetScore
  if (endReached) {
    let finished = false
    const { changed } = await updateModeState<ObrazokState>(game.id, 'obrazok_state', (s) => {
      finished = false
      if (s.phase !== 'reveal') return null
      s.phase = 'finished'
      s.winnerIds = leadersOf(players)
      finished = true
      return s
    })
    if (!changed) throw new Error('Obrázok ešte nie je odhalený.')
    if (finished) {
      // Remíza (nie denná sólo výzva) → rozstrel ako ostatné hry (R5).
      if (!prev.dailyActive && (await tryStartObrazokTiebreak(game, players))) return
      await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
    }
    return
  }
  const draft = cloneModeState(prev)
  draft.round = prev.round + 1
  draft.difficulty = draft.dailyActive
    ? [1, 1, 2, 2, 3][Math.min(draft.round - 1, OBRAZOK_DAILY_ROUNDS - 1)]
    : obrazokDifficultyForRound(
        draft.difficultyMode,
        draft.lengthMode,
        draft.totalRounds,
        draft.round,
      )
  const picture = pickObrazok(draft)
  const { changed } = await updateModeState<ObrazokState>(game.id, 'obrazok_state', (s) => {
    if (s.phase !== 'reveal') return null
    s.usedIds = draft.usedIds
    s.round += 1
    s.difficulty = draft.difficulty
    setupObrazokRound(s, picture)
    return s
  })
  if (!changed) throw new Error('Ďalší obrázok už beží.')
}


// --- Spoločné: lenivé uzavretie časov + odchod hráča ----------------------

async function expireNewGamesIfNeeded(game: Game): Promise<boolean> {
  try {
    if (game.mode === 'asociacie') {
      const st = parseModeState<AsociacieState>(game.asociacie_state)
      if (st?.sarady) {
        // Šarády: po 60 s sa ťah uzavrie ako neuhádnutý (polling hráčov).
        if (st.sarady.phase !== 'performing' || !st.sarady.endsAt || Date.now() < Date.parse(st.sarady.endsAt)) return false
        const { changed } = await updateModeState<AsociacieState>(
          game.id,
          'asociacie_state',
          (s2) => {
            if (!s2.sarady || !saradyTimeout(s2.sarady)) return null
            return s2
          },
        )
        return changed
      }
      if (!st?.symbol || st.kto || st.blesk || st.bingo || st.faraon) return false
      const sym = st.symbol
      const now = Date.now()
      const due =
        (sym.phase === 'countdown' && now >= sym.startedAt) ||
        ((sym.phase === 'practice' || sym.phase === 'playing') && now >= sym.endsAt)
      if (!due) return false
      const players = await fetchPlayers(game.id)
      if (players.length < 3) return false
      let finished = false
      const { changed } = await updateModeState<AsociacieState>(
        game.id,
        'asociacie_state',
        (s) => {
          finished = false
          if (s.kto || s.blesk || s.bingo || s.faraon || s.sarady || s.clovece || !s.symbol) return null
          const y = s.symbol
          const n = Date.now()
          if (y.phase === 'countdown' && n >= y.startedAt) {
            y.phase = y.round === 0 ? 'practice' : 'playing'
            return s
          }
          if ((y.phase === 'practice' || y.phase === 'playing') && n >= y.endsAt) {
            finished = finishSymbolRound(s, players)
            return s
          }
          return null
        },
      )
      if (changed && finished) {
        await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
      }
      return changed
    }
    if (game.mode === 'kviz') {
      if (isSubojGame(game)) return false
      const st = parseModeState<KvizState>(game.kviz_state)
      if (!st || st.phase !== 'question' || !st.endsAt || Date.now() < Date.parse(st.endsAt)) {
        return false
      }
      const players = await fetchPlayers(game.id)
      let points: Record<string, number> = {}
      const { changed } = await updateModeState<KvizState>(game.id, 'kviz_state', (s) => {
        points = {}
        if (s.phase !== 'question' || !s.endsAt || Date.now() < Date.parse(s.endsAt)) return null
        points = revealKviz(s, players)
        return s
      })
      if (changed) await applyPoints(points)
      return changed
    }
    if (game.mode === 'pesnicka') {
      const st = parseModeState<PesnickaState>(game.pesnicka_state)
      if (!st || st.phase !== 'round' || !st.buzzedBy || !st.buzzEndsAt || Date.now() < Date.parse(st.buzzEndsAt)) {
        return false
      }
      return await expirePesnickaBuzzIfNeeded(game.id)
    }
    if (game.mode === 'obrazok') {
      const st = parseModeState<ObrazokState>(game.obrazok_state)
      if (!st || (st.phase !== 'round' && st.phase !== 'last')) return false
      // Lenivé uzavretie: vypršaný tip, úplné odkrytie → posledná
      // šanca, jej vypršanie → odhalenie (expireObrazokState).
      const probe = cloneModeState(st)
      if (!expireObrazokState(probe)) return false
      return await expireObrazokIfNeeded(game.id)
    }
    if (game.mode === 'neprezrad') {
      const st = parseModeState<NeprezradState>(game.neprezrad_state)
      if (!st || st.phase !== 'turn' || !st.endsAt || Date.now() < Date.parse(st.endsAt)) {
        return false
      }
      const players = await fetchPlayers(game.id)
      if (belowMinimum(game.mode, players, st.teamOf)) return false
      const { changed } = await updateModeState<NeprezradState>(
        game.id,
        'neprezrad_state',
        (s) => {
          if (s.phase !== 'turn' || !s.endsAt || Date.now() < Date.parse(s.endsAt)) return null
          endNeprezradTurn(s)
          return s
        },
      )
      return changed
    }
  } catch {
    return false
  }
  return false
}

async function handleNewGamesLeave(game: Game, player: Player): Promise<void> {
  const players = await fetchPlayers(game.id)
  const remaining = players.filter((p) => p.id !== player.id)
  await supabase.from('players').update({ active: false, is_host: false }).eq('id', player.id)
  // Bez ľudí sa hra vymaže (aj s botom); hostiteľom je vždy človek.
  if (await transferHostAfterLeave(game, remaining, player.is_host)) return
  if (game.status !== 'playing') return

  if (game.mode === 'asociacie') {
    let points: Record<string, number> = {}
    let finished = false
    const leaveRes = await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
      points = {}
      finished = false
      if (s.phase === 'finished') return null
      if (s.clovece) {
        cloveceRemovePlayer(s.clovece, player.id)
        if (s.clovece.phase === 'finished') {
          s.phase = 'finished'
          s.winnerIds = (s.clovece.winnerIds ?? []).filter((id) => !s.clovece!.botIds.includes(id))
          finished = true
        }
        return s
      }
      if (s.sarady) {
        // Odídený hráč vypadne z poradia aj tímu; ak predvádzal,
        // ťah sa zruší a vyberá ďalší v poradí.
        saradyRemovePlayer(s.sarady, player.id)
        return s
      }
      if (s.faraon) {
        // Faraón: karty odídeného sa vyradia a hra beží ďalej pre
        // zvyšok partie; keď ostane jediný, vyhráva kolo a ďalšie
        // kolo môže ísť sólo proti botom. V sólo hre odchod človeka
        // hru vymaže už transferHostAfterLeave vyššie.
        if (s.faraon.table && s.faraon.phase === 'playing') {
          removeFaraonPlayer(s.faraon.table, player.id)
          finished = finishFaraonRoundIfWon(s) || runFaraonBots(s)
        }
        return s
      }
      if (s.blesk) {
        // Bleskové slová: odpoveď odídeného ostáva (jedinečnosť), ale
        // kolo sa odhalí, keď už odpovedali všetci zostávajúci.
        if (
          s.blesk.phase === 'writing' &&
          remaining.length >= 2 &&
          remaining.every((pl) => s.blesk!.answers[pl.id])
        ) {
          points = revealBlesk(s.blesk)
        }
        return s
      }
      if (s.bingo) {
        // Bingo: karty odídeného preč (žiadne zlaté body do prázdna);
        // už získané miesta v claims ostávajú.
        delete s.bingo.cards[player.id]
        delete s.bingo.marked[player.id]
        return s
      }
      if (s.kto) {
        // Kto z nás? (2–10): hlas odídeného aj hlasy zaňho preč; ak už
        // hlasovali všetci zostávajúci (aj dvaja), kolo sa odhalí.
        delete s.kto.votes[player.id]
        for (const [voter, target] of Object.entries(s.kto.votes)) {
          if (target === player.id) delete s.kto.votes[voter]
        }
        if (
          s.kto.phase === 'voting' &&
          remaining.length >= 2 &&
          remaining.every((p) => s.kto!.votes[p.id])
        ) {
          points = revealKto(s.kto)
        }
        return s
      }
      // Horúci symbol: odídený telefón prestane svietiť od ďalšieho kola
      // (playerIds kola ostávajú, aby sa symboly neposunuli); pod minimom
      // sa hra pozastaví a čaká na návrat.
      if (remaining.length < 3 && s.symbol && s.symbol.phase !== 'finished') {
        freezeModeTimer(s)
        if (!s.symbol.pausedAt) s.symbol.pausedAt = Date.now()
      }
      return s
    }).catch(() => null)
    // Body/status len keď CAS zápis skutočne prešiel — inak by sa
    // pripísali body z pokusu, ktorý súbeh prehral (stale points).
    if (leaveRes?.changed) {
      await applyPoints(points)
      if (finished) {
        await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
      }
    }
    return
  }

  if (game.mode === 'kviz') {
    let points: Record<string, number> = {}
    let finished = false
    const leaveRes = await updateModeState<KvizState>(game.id, 'kviz_state', (s) => {
      points = {}
      finished = false
      if (s.phase === 'finished') return null
      delete s.answers[player.id]
      const wasTied = s.tiedIds.includes(player.id)
      s.tiedIds = s.tiedIds.filter((id) => id !== player.id)
      if (s.decisive && wasTied && s.tiedIds.length < 2) {
        // Rozhodujúca otázka: odchod remizujúceho = kontumácia.
        s.phase = 'finished'
        s.winnerIds = s.tiedIds.length === 1 ? s.tiedIds : leadersOf(remaining)
        finished = true
        return s
      }
      // Kvíz sa hrá aj sólo (1–10 hráčov): po odchode súpera zvyšok
      // partie (aj jediný hráč) pokračuje, hra sa neukončí.
      if (s.phase === 'question') {
        const eligible = s.decisive
          ? remaining.filter((p) => s.tiedIds.includes(p.id))
          : remaining
        if (eligible.length > 0 && eligible.every((p) => s.answers[p.id])) {
          points = revealKviz(s, remaining)
        }
      }
      return s
    }).catch(() => null)
    if (leaveRes?.changed) {
      await applyPoints(points)
      if (finished) {
        await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
      }
    }
    return
  }

  if (game.mode === 'pesnicka') {
    // Hra beží ďalej aj pre jedného hráča (sólo); tipujúci odídený
    // uvoľní slovo ostatným.
    await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
      if (s.phase === 'finished') return null
      if (s.buzzedBy === player.id) {
        s.buzzedBy = null
        s.buzzEndsAt = null
      }
      return s
    }).catch(() => null)
    return
  }

  if (game.mode === 'obrazok') {
    // Hra beží ďalej aj pre jedného hráča (sólo, minimum 1); odídený
    // vypadne z fronty buzzov — ak tipoval, možnosť dostane ďalší,
    // ak fronta ostane prázdna, odkrývanie pokračuje.
    await updateModeState<ObrazokState>(game.id, 'obrazok_state', (s) => {
      if (s.phase === 'finished') return null
      const now = Date.now()
      expireObrazokState(s, now)
      const wasActive = (s.buzzQueue ?? [])[0]?.playerId === player.id
      s.buzzQueue = (s.buzzQueue ?? []).filter((q) => q.playerId !== player.id)
      if (wasActive && s.phase === 'round') {
        if (s.buzzQueue.length > 0) {
          s.buzzEndsAt = new Date(now + OBRAZOK_BUZZ_SECONDS * 1000).toISOString()
        } else {
          s.buzzEndsAt = null
          if (s.pauseStartedAt) {
            s.pausedMs = (s.pausedMs ?? 0) + Math.max(0, now - Date.parse(s.pauseStartedAt))
            s.pauseStartedAt = null
          }
        }
      }
      // Posledná šanca: ak už tipovali všetci zostávajúci, odhalenie.
      if (
        s.phase === 'last' &&
        remaining.length > 0 &&
        remaining.every((p) => (s.lastChanceGuessedIds ?? []).includes(p.id))
      ) {
        finalizeObrazokRound(
          s,
          null,
          0,
          100,
          obrazokRevealTotalMs(s) + OBRAZOK_LAST_CHANCE_SECONDS * 1000,
        )
      }
      return s
    }).catch(() => null)
    return
  }

  // Neprezraď!
  await updateModeState<NeprezradState>(game.id, 'neprezrad_state', (s) => {
    if (s.phase === 'finished') return null
    const sizes = [0, 1].map(
      (t) => remaining.filter((p) => (s.teamOf[p.id] ?? 0) === t).length,
    )
    if (sizes[0] < 2 || sizes[1] < 2) {
      // Tím pod 2 hráčmi: hra sa pozastaví a čaká na návrat
      // (13. 12. 2026) — ťah, karta aj body ostávajú, časovač sa
      // zmrazí. Hostiteľ môže hru medzitým ukončiť.
      freezeModeTimer(s)
      return s
    }
    if (s.phase === 'turn' && (s.describerId === player.id || s.guardId === player.id)) {
      // Ťah sa anuluje bez bodov a opisuje ďalší v rotácii (návrh).
      const scores: [number, number] = [...s.teamScores] as [number, number]
      scores[s.turnTeam] = Math.max(0, scores[s.turnTeam] - s.turnScore)
      s.teamScores = scores
      setupNeprezradTurn(s, remaining)
      s.annulled = true
    }
    return s
  }).catch(() => null)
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
    await addPointsCas(playerId, points, true)
  } catch {
    // Body sa stratia len vtedy, keď zlyhá aj CAS zápis — misia je už hotová.
  }
}

/** Nová misia pre lovca po splnení/vzdaní — náhodný iný hráč,
 *  okrem cieľa bezprostredne predchádzajúcej misie (návrh č. 7). */
async function dealNextMission(gameId: string, hunter: Player, round: number): Promise<void> {
  const players = await fetchPlayers(gameId)
  const settings = await fetchClassicSettings(gameId)
  if (players.length < 2) return
  const prevTargetId = await latestMissionTargetId(gameId, hunter.id)
  const target = randomOtherPlayerNoRepeat(players, hunter.id, prevTargetId)
  if (!target) return
  const dealt = await fetchDealtSet(gameId)
  const customWords = await fetchCustomWordStrings(gameId)
  await dealMission(gameId, hunter.id, target, round, dealt, customWords, settings, players.length)
}

export async function claimMission(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  await assertEnoughPlayers(game)
  const mission = await myCurrentMission(game.id, me.id)
  if (!mission || mission.status !== 'active') {
    throw new Error('Nemáš aktívnu úlohu na nahlásenie.')
  }
  const { data: claimed, error } = await supabase
    .from('missions')
    .update({ status: 'pending' })
    .eq('id', mission.id)
    .eq('status', 'active')
    .select('id')
    .maybeSingle()
  if (error || !claimed) throw new Error('Nahlásenie sa nepodarilo.')
  // Cloudflare (D1): push cieľovi priamo, Database Webhook tam nie
  // je. Na Supabase je to no-op a push pošle webhook ako doteraz,
  // takže dvojitý push nevznikne. Best-effort — chyba pushu claim
  // nezhodí; čaká sa naň, aby ho Workers po odpovedi nezabil.
  await sendClaimPushDirect(mission)
}

export async function withdrawClaim(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  const mission = await myCurrentMission(game.id, me.id)
  if (!mission || mission.status !== 'pending') {
    throw new Error('Nemáš čakajúcu žiadosť o potvrdenie.')
  }
  const { data: withdrawn, error } = await supabase
    .from('missions')
    .update({ status: 'active' })
    .eq('id', mission.id)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle()
  if (error || !withdrawn) throw new Error('Stiahnutie žiadosti sa nepodarilo.')
}

export async function giveUpMission(code: string, token: string): Promise<void> {
  const { game, me } = await loadGame(code, token)
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  await assertEnoughPlayers(game)
  const mission = await myCurrentMission(game.id, me.id)
  if (!mission) throw new Error('Nemáš úlohu, ktorej by si sa mohol vzdať.')
  // CAS na pôvodný status: dvojité vzdanie nesmie rozdať dve nové misie.
  const { data: givenUp, error } = await supabase
    .from('missions')
    .update({ status: 'given_up', completed_at: new Date().toISOString() })
    .eq('id', mission.id)
    .eq('status', mission.status)
    .select('id')
    .maybeSingle()
  if (error || !givenUp) throw new Error('Vzdanie sa nepodarilo.')
  // Bod 5 (14. 12. 2026): cieľ pri vzdaní bod nedostane, lovec má novú misiu.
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
  await assertEnoughPlayers(game)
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
  const { data: swappedRow, error } = await supabase
    .from('missions')
    .update({ status: 'swapped' })
    .eq('id', mission.id)
    .eq('status', 'active')
    .select('id')
    .maybeSingle()
  if (error || !swappedRow) throw new Error('Výmenu úlohy sa nepodarilo.')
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
    // CAS pending -> done: dvojité potvrdenie pripísalo body dvakrát
    // a rozdalo lovcovi dve misie.
    const { data: doneRow, error } = await supabase
      .from('missions')
      .update({ status: 'done', completed_at: new Date().toISOString() })
      .eq('id', missionId)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle()
    if (error || !doneRow) throw new Error('Táto žiadosť už nie je aktuálna.')
    const hunter = (await supabase
      .from('players')
      .select('*')
      .eq('id', (mission as Mission).hunter_id)
      .single()).data as Player | null
    if (hunter) {
      // Bod 4: ťažká misia +2, inak +1. Bod sa zapíše hráčovi, aby
      // prežil aj vymazanie misií pri odchode.
      const pts = missionPoints((mission as Mission).difficulty, (mission as Mission).template)
      await addClassicPoints(hunter.id, pts)
      // Bod 9: cieľové skóre presetu — kto ho dosiahne, večer končí.
      if (game.mode === 'classic' && game.target_score != null) {
        const playersNow = await fetchPlayers(game.id)
        const top = Math.max(...playersNow.map((pl) => pl.total_points), 0)
        if (top >= game.target_score) {
          const missionsNow = await fetchMissions(game.id)
          if (!(await tryStartTiebreak(game, playersNow, missionsNow))) {
            await supabase.from('games').update({ status: 'finished' }).eq('id', game.id)
          }
          return
        }
      }
      await dealNextMission(game.id, hunter, game.round)
    }
  } else {
    const { data: rejectedRow, error } = await supabase
      .from('missions')
      .update({ status: 'active' })
      .eq('id', missionId)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle()
    if (error || !rejectedRow) throw new Error('Táto žiadosť už nie je aktuálna.')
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
  const { game, me } = await loadGame(code, token, true, true)
  if (!me.is_host) throw new Error('Hru môže ukončiť len hostiteľ.')
  if (game.status !== 'playing') throw new Error('Hra práve nebeží.')
  if (game.mode === 'chameleon') {
    // Predčasný koniec hostiteľom (nočný test 13. 12. 2026): bez fázy
    // finished ostalo slovo aj chameleón vo finále skryté a UI ukázalo
    // generickú kartu namiesto chameleónového finále.
    await updateChameleon(game.id, (s) => {
      s.phase = 'finished'
      return s
    }).catch(() => null)
  }
  if (game.mode === 'guess') {
    // Predčasný koniec: aktuálne slovo sa uzavrie ako 'done', aby ho
    // finále odhalilo všetkým (getState ho v stave finished posiela).
    await supabase
      .from('guess_state')
      .update({ status: 'done' })
      .eq('game_id', game.id)
      .then(() => undefined, () => undefined)
  }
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
  if (game.mode === 'pesnicka') {
    // Predčasný koniec hostiteľom: odhalí pesničku, víťaz podľa skóre
    // (bez rozstrelu — pri remíze viacerí).
    const playersNow = await fetchPlayers(game.id)
    await updateModeState<PesnickaState>(game.id, 'pesnicka_state', (s) => {
      s.phase = 'finished'
      s.winnerIds = leadersOf(playersNow)
      return s
    }).catch(() => null)
  }
  if (game.mode === 'obrazok') {
    // Predčasný koniec hostiteľom: odhalí obrázok do galérie, víťaz
    // podľa skóre; pri remíze rozstrel (R5).
    const playersNow = await fetchPlayers(game.id)
    await updateModeState<ObrazokState>(game.id, 'obrazok_state', (s) => {
      if ((s.phase === 'round' || s.phase === 'last') && s.picture) {
        finalizeObrazokRound(s, null, 0, 100, obrazokRevealTotalMs(s))
      }
      s.phase = 'finished'
      s.winnerIds = leadersOf(playersNow)
      return s
    }).catch(() => null)
    if (await tryStartObrazokTiebreak(game, playersNow)) return
  }
  if (game.mode === 'asociacie' || game.mode === 'neprezrad' || game.mode === 'kviz') {
    // Predčasný koniec hostiteľom: fáza finished odhalí stav; víťaz podľa
    // aktuálneho skóre (pri remíze viacerí / oba tímy).
    const playersNow = await fetchPlayers(game.id)
    if (game.mode === 'asociacie') {
      await updateModeState<AsociacieState>(game.id, 'asociacie_state', (s) => {
        s.phase = 'finished'
        s.winnerIds = leadersOf(playersNow)
        if (s.clovece) {
          s.clovece.phase = 'finished'
          const standings = cloveceStandings(s.clovece)
          s.clovece.placements = standings.slice(0, 3)
          s.clovece.winnerIds = standings.slice(0, 1)
          s.winnerIds = s.clovece.winnerIds.filter((id) => !s.clovece!.botIds.includes(id))
        }
        if (s.symbol && !s.kto && !s.faraon && !s.sarady && !s.clovece) {
          s.symbol.phase = 'finished'
          s.symbol.winnerIds = s.winnerIds
        }
        if (s.kto) {
          s.kto.phase = 'finished'
          s.kto.winnerIds = s.winnerIds
        }
        if (s.blesk) {
          s.blesk.phase = 'finished'
          s.blesk.winnerIds = s.winnerIds
        }
        if (s.sarady) {
          // Predčasný koniec: víťaz podľa tímov/bodov ako vo finále.
          s.sarady.phase = 'finished'
          s.sarady.endsAt = null
          if (s.sarady.playMode === 'teams') {
            const [ta, tb2] = s.sarady.teamScores
            s.sarady.tie = ta === tb2
            s.sarady.winnerTeam = ta === tb2 ? null : ta > tb2 ? 0 : 1
            s.sarady.winnerIds =
              s.sarady.winnerTeam === null
                ? [...s.sarady.order]
                : s.sarady.order.filter((id) => s.sarady!.teamOf[id] === s.sarady!.winnerTeam)
          } else {
            s.sarady.winnerIds = leadersOf(playersNow)
            s.sarady.tie = s.sarady.winnerIds.length > 1
          }
          s.winnerIds = s.sarady.winnerIds
        }
        if (s.bingo) {
          s.bingo.phase = 'finished'
          s.bingo.winnerIds = s.winnerIds
          s.bingo.nextDrawAt = null
        }
        if (s.faraon) {
          // Faraón sa hrá bez bodov — víťaz podľa víťazstiev kôl.
          s.faraon.phase = 'finished'
          const max = Math.max(0, ...Object.values(s.faraon.roundWins))
          s.faraon.winnerIds =
            max > 0
              ? Object.entries(s.faraon.roundWins)
                  .filter(([, wins]) => wins === max)
                  .map(([id]) => id)
              : []
          s.winnerIds = s.faraon.winnerIds.filter((id) =>
            playersNow.some((pl) => pl.id === id),
          )
        }
        return s
      }).catch(() => null)
    } else if (game.mode === 'kviz') {
      await updateModeState<KvizState>(game.id, 'kviz_state', (s) => {
        s.phase = 'finished'
        s.winnerIds = leadersOf(playersNow)
        return s
      }).catch(() => null)
    } else {
      await updateModeState<NeprezradState>(game.id, 'neprezrad_state', (s) => {
        s.phase = 'finished'
        s.winnerTeam =
          s.teamScores[0] === s.teamScores[1] ? null : s.teamScores[0] > s.teamScores[1] ? 0 : 1
        s.tieWinners = s.teamScores[0] === s.teamScores[1]
        return s
      }).catch(() => null)
    }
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
  scoreOverride?: Map<string, number>,
): Promise<boolean> {
  try {
    const scores = scoreOverride ?? new Map(players.map((p) => [p.id, computeStats(p.id, missions, game.round).score]))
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
    const bankQ = TIEBREAK_QUESTIONS.find((qq) => qq.id === q.questionId)
    quiz = {
      questionNo: q.questionNo,
      questionId: q.questionId,
      question: bankQ?.question ?? null,
      options: bankQ ? [...bankQ.options] : [],
      deadline: q.deadline,
      answeredIds: q.answers.map((a) => a.playerId),
      myChoice: myAnswer ? myAnswer.choice : null,
      myCorrect: myAnswer && bankQ ? myAnswer.choice === bankQ.correct : null,
      closed: q.closed,
      correctIndex: q.closed ? (bankQ?.correct ?? null) : null,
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
  // Atomický claim odchodu: dvojitý leave/kick spracuje len víťaz,
  // inak sa misie/slová rozdali dvakrát a body pripísali dvakrát.
  // Handlery nižšie si hráčov načítajú už bez odídeného (remaining
  // vychádza rovnako, filter podľa id je neškodný).
  const { data: claimedLeave } = await supabase
    .from('players')
    .update({ active: false, is_host: false })
    .eq('id', player.id)
    .eq('active', true)
    .select('id')
    .maybeSingle()
  if (!claimedLeave) return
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
  // Tri nové hry, Hádaj pesničku a Čo je to? majú vlastnú logiku odchodu.
  if (game.mode === 'asociacie' || game.mode === 'neprezrad' || game.mode === 'kviz' || game.mode === 'pesnicka' || game.mode === 'obrazok') {
    await handleNewGamesLeave(game, player)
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

  // Bez ľudí sa hra vymaže; hostiteľom je vždy človek, nikdy bot.
  if (await transferHostAfterLeave(game, remaining, player.is_host)) return

  if (game.status === 'playing') {
    if (remaining.length < 2) {
      // Pod minimom sa hra pozastaví a čaká na návrat hráča
      // (13. 12. 2026) — časomiera sa zmrazí, stav kola ostáva.
      await freezeGameTimer(game)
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
  if (isSubojGame(game)) throw new Error(SUBOJ_GUARD_MSG)
  const me = await fetchMe(game.id, token)
  await removePlayerFromGame(game, me)
}

export async function kickPlayer(code: string, token: string, playerId: string): Promise<void> {
  const { game, me } = await loadGame(code, token, false, true)
  if (!me.is_host) throw new Error('Hráčov môže vyhadzovať len hostiteľ.')
  if (playerId === me.id) throw new Error('Seba vyhodiť nemôžeš — použi tlačidlo Odísť.')
  const players = await fetchPlayers(game.id)
  const target = players.find((p) => p.id === playerId)
  if (!target) throw new Error('Tento hráč už v hre nie je.')
  if (target.is_bot) throw new Error('Bota odober tlačidlom v lobby Chameleóna.')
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
  if (game.mode === 'kresli' && category && chameleonCategoryParent(category) === 'osoba') {
    throw new Error('Osoby sa v Čmáranici nekreslia — vyber inú kategóriu.')
  }
  const clean = word.trim().replace(/\s+/g, ' ')
  if (game.mode === 'chameleon' && normalizeChameleonWord(clean) === 'chameleon') {
    throw new Error('Slovo „chameleón" sa v tejto hre nedá použiť — vyber iné.')
  }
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
// Push odbery (serverovo — tabuľky push_subscriptions a
// device_push_subscriptions nie sú pre anon prístupné)
// ---------------------------------------------------------------------------

export interface PushSubscriptionData {
  endpoint: string
  p256dh: string
  auth: string
}

function validPushSub(sub: PushSubscriptionData): boolean {
  return (
    !!sub &&
    typeof sub.endpoint === 'string' &&
    sub.endpoint.startsWith('https://') &&
    sub.endpoint.length <= 1000 &&
    typeof sub.p256dh === 'string' &&
    sub.p256dh.length > 0 &&
    sub.p256dh.length <= 500 &&
    typeof sub.auth === 'string' &&
    sub.auth.length > 0 &&
    sub.auth.length <= 500
  )
}

/** Uloží push odber overeného hráča (kód + token) pre jeho hru. */
export async function savePushSubscription(
  code: string,
  token: string,
  sub: PushSubscriptionData,
): Promise<boolean> {
  if (!validPushSub(sub)) return false
  const { game, me } = await loadGame(code, token, false)
  const { error } = await supabase.from('push_subscriptions').upsert(
    { game_id: game.id, player_id: me.id, endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
    { onConflict: 'game_id,player_id' },
  )
  return !error
}

/** Uloží odber zariadenia (nezávisle od hry); device_id je bearer identifikátor zariadenia. */
export async function saveDevicePushSubscription(
  deviceId: string,
  sub: PushSubscriptionData,
): Promise<boolean> {
  if (!validPushSub(sub)) return false
  if (typeof deviceId !== 'string' || deviceId.length < 4 || deviceId.length > 100) return false
  const row = {
    device_id: deviceId,
    endpoint: sub.endpoint,
    p256dh: sub.p256dh,
    auth: sub.auth,
    updated_at: new Date().toISOString(),
  }
  const { error } = await supabase
    .from('device_push_subscriptions')
    .upsert(row, { onConflict: 'device_id' })
  if (!error) return true
  // Rovnaký endpoint už môže existovať pod iným device_id — aktualizuj podľa endpointu.
  const { error: error2 } = await supabase
    .from('device_push_subscriptions')
    .update(row)
    .eq('endpoint', sub.endpoint)
  return !error2
}

/** Vypnutie upozornení: zmaže odber hráča aj zariadenia. */
export async function deletePushSubscriptions(
  code: string | null,
  token: string | null,
  deviceId: string,
): Promise<boolean> {
  try {
    if (code && token) {
      const { game, me } = await loadGame(code, token, false)
      await supabase
        .from('push_subscriptions')
        .delete()
        .eq('game_id', game.id)
        .eq('player_id', me.id)
    }
    if (typeof deviceId === 'string' && deviceId.length >= 4 && deviceId.length <= 100) {
      await supabase.from('device_push_subscriptions').delete().eq('device_id', deviceId)
    }
    return true
  } catch {
    return false
  }
}
