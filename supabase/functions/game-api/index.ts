// Supabase Edge Function: game-api
// ---------------------------------------------------------------
// Jediná cesta klienta k herným dátam ?BLIZKO! (12. 12. 2026).
// Klient posiela POST {action, args} — akcie sú funkcie herného jadra
// (../_shared/game-core.ts). Funkcia beží so service-role kľúčom,
// jadro overí token hráča (v DB je len jeho SHA-256 hash) a vráti len
// redigovaný pohľad pre volajúceho. Cudzie tajné slová, úlohy, tokeny
// ani kódy cudzích hier sa do telefónu nikdy nedostanú; anon prístupy
// k tabuľkám ruší migrácia 0019.
// Po úspešnej mutácii pošle broadcast ping bez dát (event 'changed')
// na kanál hry, aby ostatné telefóny hneď obnovili stav.
// SUPABASE_URL a SUPABASE_SERVICE_ROLE_KEY dodáva Supabase automaticky.
// deno-lint-ignore-file no-explicit-any
import * as core from '../_shared/game-core.ts'
import { supabase, SERVICE_ROLE_KEY } from '../_shared/db.ts'
import { maintenanceTokenValid } from '../_shared/maintenance-pin.ts'
import { siteMaintenanceOn } from '../_shared/admin.ts'
import { handleMediaGet } from '../_shared/media-endpoint.ts'
import { handleSpravaDownload, handleSpravaDownloadVseobecne, handleSpravaUpload } from '../_shared/sprava-download.ts'

import { envGet } from '../_shared/env.ts'

const ACTIONS: Record<string, (...args: any[]) => Promise<any>> = {
  registerVisit: core.registerVisit,
  getTodayStats: core.getTodayStats,
  // Prehľad návštevnosti + zálohy pre Daniela (dávka 4, PIN).
  getTrafficOverview: core.getTrafficOverview,
  exportBackup: core.exportBackup,
  restoreBackup: core.restoreBackup,
  importBackup: core.importBackup,
  getStats: core.getStats,
  getDailyLeaderboard: core.getDailyLeaderboard,
  // Slovné schody denná úloha: podpísaný token + serverová nápoveda.
  startSchodyDaily: core.startSchodyDaily,
  schodyDailyHint: core.schodyDailyHint,
  submitSchodyDailyResult: core.submitSchodyDailyResult,
  reportBug: core.reportBug,
  createGame: core.createGame,
  joinGame: core.joinGame,
  rejoinGame: core.rejoinGame,
  getState: core.getState,
  startGame: core.startGame,
  rematch: core.rematch,
  buzzToGuess: core.buzzToGuess,
  cancelBuzz: core.cancelBuzz,
  judgeGuess: core.judgeGuess,
  nextGuessWord: core.nextGuessWord,
  swapGuessWord: core.swapGuessWord,
  nextQuestion: core.nextQuestion,
  updateGuessSettings: core.updateGuessSettings,
  guessNeviem: core.guessNeviem,
  guessHint: core.guessHint,
  updateChameleonSettings: core.updateChameleonSettings,
  updateClassicSettings: core.updateClassicSettings,
  addChameleonBot: core.addChameleonBot,
  removeChameleonBot: core.removeChameleonBot,
  chameleonBotTurn: core.chameleonBotTurn,
  nextChameleonClue: core.nextChameleonClue,
  startChameleonVoting: core.startChameleonVoting,
  voteChameleon: core.voteChameleon,
  guessChameleonWord: core.guessChameleonWord,
  continueAfterChameleonGuess: core.continueAfterChameleonGuess,
  nextChameleonRound: core.nextChameleonRound,
  cancelChameleonRound: core.cancelChameleonRound,
  updateKresliSettings: core.updateKresliSettings,
  pickKresliWord: core.pickKresliWord,
  submitKresliGuess: core.submitKresliGuess,
  nextKresliRound: core.nextKresliRound,
  cancelKresliRound: core.cancelKresliRound,
  saveKresliStrokes: core.saveKresliStrokes,
  saveKresliLiveStrokes: core.saveKresliLiveStrokes,
  getKresliLiveStrokes: core.getKresliLiveStrokes,
  saveKresliLiveDelta: core.saveKresliLiveDelta,
  getKresliLiveDelta: core.getKresliLiveDelta,
  kresliSignalSend: core.kresliSignalSend,
  kresliSignalPoll: core.kresliSignalPoll,
  voteKresliFunny: core.voteKresliFunny,
  updateHadajKtoSettings: core.updateHadajKtoSettings,
  pickHadajKtoCharacter: core.pickHadajKtoCharacter,
  answerHadajKtoQuestion: core.answerHadajKtoQuestion,
  guessHadajKtoCharacter: core.guessHadajKtoCharacter,
  nextHadajKtoRound: core.nextHadajKtoRound,
  reactHadajKto: core.reactHadajKto,
  updateSymbolSettings: core.updateSymbolSettings,
  tapSymbol: core.tapSymbol,
  advanceSymbol: core.advanceSymbol,
  initKto: core.initKto,
  updateKtoSettings: core.updateKtoSettings,
  voteKto: core.voteKto,
  nextKtoRound: core.nextKtoRound,
  initBlesk: core.initBlesk,
  updateBleskSettings: core.updateBleskSettings,
  submitBleskWord: core.submitBleskWord,
  revealBleskRound: core.revealBleskRound,
  nextBleskRound: core.nextBleskRound,
  initBingo: core.initBingo,
  updateBingoSettings: core.updateBingoSettings,
  bingoDrawControl: core.bingoDrawControl,
  markBingoNumber: core.markBingoNumber,
  claimBingo: core.claimBingo,
  nextBingoRound: core.nextBingoRound,
  initSarady: core.initSarady,
  updateSaradySettings: core.updateSaradySettings,
  pickSaradyCard: core.pickSaradyCard,
  skipSaradyWord: core.skipSaradyWord,
  confirmSaradyGuess: core.confirmSaradyGuess,
  nextSaradyTurn: core.nextSaradyTurn,
  reactSarady: core.reactSarady,
  saveSaradyStrokes: core.saveSaradyStrokes,
  initClovece: core.initClovece,
  updateCloveceSettings: core.updateCloveceSettings,
  setCloveceSpectator: core.setCloveceSpectator,
  cloveceRoll: core.cloveceRoll,
  cloveceMove: core.cloveceMove,
  cloveceBotStep: core.cloveceBotStep,
  reactClovece: core.reactClovece,
  initFaraon: core.initFaraon,
  updateFaraonSettings: core.updateFaraonSettings,
  faraonPlay: core.faraonPlay,
  faraonDraw: core.faraonDraw,
  faraonAccept: core.faraonAccept,
  nextFaraonRound: core.nextFaraonRound,
  updateNeprezradSettings: core.updateNeprezradSettings,
  neprezradCardResult: core.neprezradCardResult,
  endNeprezradTurnEarly: core.endNeprezradTurnEarly,
  nextNeprezradTurn: core.nextNeprezradTurn,
  reactNeprezrad: core.reactNeprezrad,
  updateKvizSettings: core.updateKvizSettings,
  answerKviz: core.answerKviz,
  useKvizFifty: core.useKvizFifty,
  nextKvizQuestion: core.nextKvizQuestion,
  updatePesnickaSettings: core.updatePesnickaSettings,
  buzzPesnicka: core.buzzPesnicka,
  cancelPesnickaBuzz: core.cancelPesnickaBuzz,
  skipPesnickaSegment: core.skipPesnickaSegment,
  revealPesnicka: core.revealPesnicka,
  searchPesnicka: core.searchPesnicka,
  guessPesnicka: core.guessPesnicka,
  nextPesnickaRound: core.nextPesnickaRound,
  updateObrazokSettings: core.updateObrazokSettings,
  buzzObrazok: core.buzzObrazok,
  guessObrazok: core.guessObrazok,
  confirmObrazokTypo: core.confirmObrazokTypo,
  nextObrazokRound: core.nextObrazokRound,
  claimMission: core.claimMission,
  withdrawClaim: core.withdrawClaim,
  giveUpMission: core.giveUpMission,
  swapMission: core.swapMission,
  respondClaim: core.respondClaim,
  addReaction: core.addReaction,
  endGame: core.endGame,
  chooseTiebreak: core.chooseTiebreak,
  playTicTacToe: core.playTicTacToe,
  nextTicTacToeRound: core.nextTicTacToeRound,
  answerQuiz: core.answerQuiz,
  pauseGame: core.pauseGame,
  resumeGame: core.resumeGame,
  leaveGame: core.leaveGame,
  kickPlayer: core.kickPlayer,
  addCustomWord: core.addCustomWord,
  savePushSubscription: core.savePushSubscription,
  saveDevicePushSubscription: core.saveDevicePushSubscription,
  deletePushSubscriptions: core.deletePushSubscriptions,
  // Prípad večera: vstup len s PIN-om zo serverového secretu; prípady
  // aj riešenia vydáva server len s HMAC tokenom z pripadVerifyPin.
  pripadVerifyPin: core.pripadVerifyPin,
  pripadListCases: core.pripadListCases,
  pripadGetCase: core.pripadGetCase,
  pripadHint: core.pripadHint,
  pripadJudge: core.pripadJudge,
  pripadExpertAction: core.pripadExpertAction,
  // Miestnosť Prípadu: hostiteľ po PIN-e vytvorí kód, partia sa
  // pripája kódom a menom bez PIN-u, vyšetrovanie sa synchronizuje.
  pripadRoomInfo: core.pripadRoomInfo,
  pripadCreateRoom: core.pripadCreateRoom,
  pripadJoinRoom: core.pripadJoinRoom,
  pripadRoomState: core.pripadRoomState,
  pripadRoomSync: core.pripadRoomSync,
  pripadLeaveRoom: core.pripadLeaveRoom,
  // Údržba celej stránky: vstup len s PIN-om zo serverového secretu.
  maintenanceVerifyPin: core.maintenanceVerifyPin,
  // Admin akcie Windows programu (PIN údržby): údržba, hry, push.
  getSiteStatus: core.getSiteStatus,
  adminGetSettings: core.adminGetSettings,
  adminSetMaintenance: core.adminSetMaintenance,
  adminSetGameEnabled: core.adminSetGameEnabled,
  adminSendPush: core.adminSendPush,
  // Dopyty z blizko.win/subojmozgov do Kalendára večerov v programe.
  adminListSubojDopyty: core.adminListSubojDopyty,
  // Stráženie hlásení chýb: len počet + čas posledného, bez textu.
  bugReportStats: core.bugReportStats,
  // Súboj mozgov (16. 12. 2026)
  subojVerifyPin: core.subojVerifyPin,
  subojCreateEvening: core.subojCreateEvening,
  subojUnlock: core.subojUnlock,
  subojJoinTeam: core.subojJoinTeam,
  subojRejoinTeam: core.subojRejoinTeam,
  subojGetState: core.subojGetState,
  subojUpdateSettings: core.subojUpdateSettings,
  subojRegenerateSet: core.subojRegenerateSet,
  subojReplaceQuestion: core.subojReplaceQuestion,
  subojAddVenueQuestion: core.subojAddVenueQuestion,
  subojOpenBreakVote: core.subojOpenBreakVote,
  subojVoteBreak: core.subojVoteBreak,
  subojCloseBreakVote: core.subojCloseBreakVote,
  subojStartPractice: core.subojStartPractice,
  subojStartEvening: core.subojStartEvening,
  subojStartTimer: core.subojStartTimer,
  subojAnswer: core.subojAnswer,
  subojReveal: core.subojReveal,
  subojNext: core.subojNext,
  subojSkipQuestion: core.subojSkipQuestion,
  subojPauseEvening: core.subojPauseEvening,
  subojResumeEvening: core.subojResumeEvening,
  subojTieGuess: core.subojTieGuess,
  subojTieReveal: core.subojTieReveal,
  subojAdjustScore: core.subojAdjustScore,
  subojRemoveTeam: core.subojRemoveTeam,
  subojRateQuestion: core.subojRateQuestion,
  subojSubmitTeamQuestion: core.subojSubmitTeamQuestion,
  subojApproveTeamQuestion: core.subojApproveTeamQuestion,
  subojCmaranicaStart: core.subojCmaranicaStart,
  subojCmaranicaStrokes: core.subojCmaranicaStrokes,
  subojCmaranicaBuzz: core.subojCmaranicaBuzz,
  subojCmaranicaJudge: core.subojCmaranicaJudge,
  subojEndEvening: core.subojEndEvening,
  subojEndTv: core.subojEndTv,
  subojSetTvDisplay: core.subojSetTvDisplay,
  subojCancelFromTv: core.subojCancelFromTv,
  subojStartCountdown: core.subojStartCountdown,
  subojStopCountdown: core.subojStopCountdown,
  subojStartIntroVideo: core.subojStartIntroVideo,
  subojStopIntroVideo: core.subojStopIntroVideo,
  subojDeleteEvening: core.subojDeleteEvening,
  subojNewGame: core.subojNewGame,
  subojLiveStatus: core.subojLiveStatus,
  subojHighScores: core.subojHighScores,
  // Archív moderátora (dávka 2): história, vlastné otázky, liga/sezóna.
  subojArchive: core.subojArchive,
  subojLeague: core.subojLeague,
  subojSaveCustomQuestion: core.subojSaveCustomQuestion,
  subojDeleteCustomQuestion: core.subojDeleteCustomQuestion,
  subojUseCustomQuestion: core.subojUseCustomQuestion,
  subojNewSeason: core.subojNewSeason,
  // Editor balíčkov (Windows program, moderátorský PIN ako prvý argument).
  subojEditorPacks: core.subojEditorPacks,
  subojEditorGetPack: core.subojEditorGetPack,
  subojEditorSaveQuestion: core.subojEditorSaveQuestion,
  subojEditorResetQuestion: core.subojEditorResetQuestion,
  subojEditorCreatePack: core.subojEditorCreatePack,
  subojEditorRenamePack: core.subojEditorRenamePack,
  subojEditorDeletePack: core.subojEditorDeletePack,
  subojEditorAddQuestion: core.subojEditorAddQuestion,
  subojEditorDeleteQuestion: core.subojEditorDeleteQuestion,
}

// Akcie, po ktorých netreba pingovať ostatné telefóny (čítanie / mimo hry).
const NO_PING = new Set([
  'registerVisit',
  'getTodayStats',
  // PIN akcie dávky 4 nesmú pingovať (PIN by skončil v názve kanála).
  'getTrafficOverview',
  'exportBackup',
  'restoreBackup',
  'importBackup',
  'getStats',
  'getDailyLeaderboard',
  // Schody daily: prvý argument je meno/token — nesmie pingovať.
  'startSchodyDaily',
  'schodyDailyHint',
  'submitSchodyDailyResult',
  'reportBug',
  'getState',
  // Živé ťahy Čmáranice (Cloudflare): delta segmenty každých ~80 ms
  // a hádači ich berú rýchlym pollingom — ping po každom segmente
  // by len vyvolával refresh búrku.
  'saveKresliLiveStrokes',
  // Ťahy kreslenia Šarad: polling ako Čmáranica, bez ping búrky.
  'saveSaradyStrokes',
  'getKresliLiveStrokes',
  'saveKresliLiveDelta',
  'getKresliLiveDelta',
  'kresliSignalSend',
  'kresliSignalPoll',
  'searchPesnicka',
  'savePushSubscription',
  'saveDevicePushSubscription',
  'deletePushSubscriptions',
  'subojGetState',
  'subojLiveStatus',
  'subojHighScores',
  // Akcie s PIN-om ako prvým argumentom nesmú pingovať — kód pre ping
  // sa berie z prvého argumentu a PIN by skončil v názve kanála.
  'pripadVerifyPin',
  // Token Prípadu večera je prvý argument — nesmie pingovať (token
  // by skončil v názve kanála).
  'pripadListCases',
  'pripadGetCase',
  'pripadHint',
  'pripadJudge',
  'pripadExpertAction',
  // Miestnosť Prípadu: prvý argument je PIN token alebo kód miestnosti
  // a panel polluje stav — ping netreba, token nesmie do kanála.
  'pripadRoomInfo',
  'pripadCreateRoom',
  'pripadJoinRoom',
  'pripadRoomState',
  'pripadRoomSync',
  'pripadLeaveRoom',
  'maintenanceVerifyPin',
  'getSiteStatus',
  'adminGetSettings',
  'adminSetMaintenance',
  'adminSetGameEnabled',
  'adminSendPush',
  'adminListSubojDopyty',
  'bugReportStats',
  'subojVerifyPin',
  'subojArchive',
  'subojLeague',
  'subojSaveCustomQuestion',
  'subojDeleteCustomQuestion',
  'subojNewSeason',
  // Editor balíčkov: PIN je prvý argument, nesmie pingovať.
  'subojEditorPacks',
  'subojEditorGetPack',
  'subojEditorSaveQuestion',
  'subojEditorResetQuestion',
  'subojEditorCreatePack',
  'subojEditorRenamePack',
  'subojEditorDeletePack',
  'subojEditorAddQuestion',
  'subojEditorDeleteQuestion',
])

// Rate-limit v pamäti izolátu: enumerácia kódov hier, hádanie PIN-u
// a spam. Limity počítajú so zdieľanou IP partie pri stole (krčmová
// wifi) a s pollingom: Súboj mozgov počas otázky polluje každých
// 0,8 s zo 17 obrazoviek (~1 300/min na jednu IP), preto je join
// bucket aj všeobecný strop dimenzovaný vysoko a skutočná ochrana
// proti enumerácii/hádaniu je failcount nižšie — počíta len
// ZLYHANIA a po opakovaných zlyhaniach blokuje akciu ešte pred
// jej vykonaním. Úspešný polling sa do failcountu nikdy neráta.
// Limiter je len v pamäti izolátu (Supabase ich vie mať viac),
// takže je to spomalenie, nie tvrdá hranica — pozri zvyškové riziká.
const MAX_BODY_BYTES = 512 * 1024
// importBackup nesie celú snímku zálohy (daily_results až 10 000
// riadkov + archív Súboja mozgov) — do 512 KB sa zmestiť nemusí,
// preto má vlastný, väčší strop. Ostatné akcie nad 512 KB dostanú
// 413 ako doteraz; akcia sa pozná až z prečítaného tela, takže sa
// strop pre ne kontroluje po prečítaní (čítanie je streamované
// a tvrdý strop nižšie platí pre všetky).
const IMPORT_BACKUP_MAX_BODY_BYTES = 8 * 1024 * 1024
const MAX_BUCKETS = 5000

interface HitBucket {
  times: number[]
  windowMs: number
}
const hits = new Map<string, HitBucket>()

/** Prune namiesto clear(): expirované buckety preč, ak ich je stále
 *  priveľa (rotácia IP adries), najstaršie vložené preč. Nikdy sa
 *  nemaže všetko naraz — clear() by útočníkovi resetoval všetky
 *  limity vrátane failcountu. */
function pruneHits(now: number, keepKey: string): void {
  if (hits.size <= MAX_BUCKETS) return
  for (const [key, bucket] of hits) {
    bucket.times = bucket.times.filter((t) => now - t < bucket.windowMs)
    if (bucket.times.length === 0) hits.delete(key)
  }
  for (const key of hits.keys()) {
    if (hits.size <= MAX_BUCKETS - 1000) break
    if (key !== keepKey) hits.delete(key)
  }
}

function recentHits(key: string, windowMs: number): number {
  const bucket = hits.get(key)
  if (!bucket) return 0
  const now = Date.now()
  bucket.times = bucket.times.filter((t) => now - t < windowMs)
  if (bucket.times.length === 0) hits.delete(key)
  return bucket.times.length
}

function recordHit(key: string, windowMs: number, cap: number): number {
  const now = Date.now()
  let bucket = hits.get(key)
  if (!bucket) {
    bucket = { times: [], windowMs }
    hits.set(key, bucket)
  }
  bucket.windowMs = windowMs
  bucket.times = bucket.times.filter((t) => now - t < windowMs)
  // Strop uložených časov na bucket: nad limitom už presný počet
  // netreba a pole nesmie rásť s počtom požiadaviek útočníka.
  if (bucket.times.length <= cap) bucket.times.push(now)
  pruneHits(now, key)
  return bucket.times.length
}

function rateLimited(key: string, limit: number, windowMs: number): boolean {
  return recordHit(key, windowMs, limit) > limit
}

/** Dôveryhodná IP klienta: cf-connecting-ip (nastavuje Cloudflare
 *  edge) > sb-forwarded-for (nastavuje Supabase gateway) > POSLEDNÁ
 *  položka x-forwarded-for. Prvé položky x-forwarded-for si vie
 *  klient podvrhnúť sám, poslednú pripája najbližší proxy. */
function clientIp(req: Request): string {
  const clean = (v: string | undefined): string =>
    v && /^[0-9a-fA-F:.]{3,64}$/.test(v) ? v.toLowerCase() : 'unknown'
  const cf = req.headers.get('cf-connecting-ip')?.split(',')[0]?.trim()
  if (cf) return clean(cf)
  const sb = req.headers.get('sb-forwarded-for')?.split(',')[0]?.trim()
  if (sb) return clean(sb)
  const xff = (req.headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
  if (xff.length > 0) return clean(xff[xff.length - 1])
  return 'unknown'
}

/** Prečíta JSON telo so stropom IMPORT_BACKUP_MAX_BODY_BYTES
 *  (streaming, takže obrovské telo sa celé nenačíta do pamäte)
 *  a vráti aj počet bajtov — prísnejší strop MAX_BODY_BYTES pre
 *  ostatné akcie než importBackup sa kontroluje po prečítaní.
 *  Najväčšia legitímna bežná požiadavka sú ťahy Čmáranice (server
 *  ich sám capuje na 20 000 čísel), 512 KB je s rezervou. */
async function readJsonCapped(
  req: Request,
): Promise<{ ok: true; value: any; bytes: number } | { ok: false; tooLarge: boolean }> {
  const declared = Number(req.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > IMPORT_BACKUP_MAX_BODY_BYTES) {
    return { ok: false, tooLarge: true }
  }
  if (!req.body) return { ok: false, tooLarge: false }
  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > IMPORT_BACKUP_MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {})
      return { ok: false, tooLarge: true }
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)), bytes: total }
  } catch {
    return { ok: false, tooLarge: false }
  }
}

// Akcie pripájania a čítania stavu večera — jeden join bucket.
// subojGetState je v ňom kvôli enumerácii kódov večerov, limit je
// preto dimenzovaný na polling 17 obrazoviek (pozri vyššie).
const JOIN_ACTIONS = new Set([
  'joinGame',
  'rejoinGame',
  'pripadRoomInfo',
  'pripadJoinRoom',
  'pripadRoomState',
  'subojJoinTeam',
  'subojRejoinTeam',
  'subojGetState',
])
// Akcie, ktoré overujú PIN (alebo host token archívu) — prísnejší
// limit + vlastný failcount len zo zlyhaní PIN-u.
const PIN_ACTIONS = new Set([
  'pripadVerifyPin',
  'maintenanceVerifyPin',
  'adminGetSettings',
  'adminSetMaintenance',
  'adminSetGameEnabled',
  'adminSendPush',
  'getSiteStatus',
  'adminGetSettings',
  'adminSetMaintenance',
  'adminSetGameEnabled',
  'adminSendPush',
  'subojVerifyPin',
  'subojCreateEvening',
  'subojUnlock',
  'subojArchive',
  'subojSaveCustomQuestion',
  'subojDeleteCustomQuestion',
  'subojNewSeason',
  'subojEditorPacks',
  'subojEditorGetPack',
  'subojEditorSaveQuestion',
  'subojEditorResetQuestion',
  'subojEditorCreatePack',
  'subojEditorRenamePack',
  'subojEditorDeletePack',
  'subojEditorAddQuestion',
  'subojEditorDeleteQuestion',
  'getTrafficOverview',
  'exportBackup',
  'restoreBackup',
  'importBackup',
])
const SCHODY_DAILY_ACTIONS = new Set([
  'submitSchodyDailyResult',
  'startSchodyDaily',
  'schodyDailyHint',
])
// Failcount brána platí pre pripájanie, nie pre polling stavu:
// keby zmazaný večer/hra nechali 17 obrazoviek pollovať neexistujúci
// kód, ich zlyhania by zamkli pripájanie celej zdieľanej wifi.
// Polling akcie preto failcount ani nenapĺňajú, ani ich neblokuje;
// v join buckete (rate limit) subojGetState ostáva.
const FAILCOUNT_GATED_ACTIONS = new Set([
  'joinGame',
  'rejoinGame',
  'pripadJoinRoom',
  'subojJoinTeam',
  'subojRejoinTeam',
])
const POLLING_ACTIONS = new Set(['getState', 'subojGetState', 'pripadRoomState'])
// Živé ťahy Čmáranice: kresliaci ~12,5/s + hádači adaptívne od
// 10/s. Pri spoločnej Wi-Fi zdieľa partia jednu IP, všeobecný strop
// 3 600/min by rýchly kanál pri väčšej partii sám zadusil — preto
// vlastný bucket a vyňatie zo všeobecného. Akcie sú autentifikované
// tokenom hráča a server segmenty prísne capuje.
const KRESLI_LIVE_ACTIONS = new Set([
  'saveKresliLiveStrokes',
  // Ťahy kreslenia Šarad: polling ako Čmáranica, bez ping búrky.
  'saveSaradyStrokes',
  'getKresliLiveStrokes',
  'saveKresliLiveDelta',
  'getKresliLiveDelta',
  'kresliSignalSend',
  'kresliSignalPoll',
])
const KRESLI_LIVE_LIMIT = 15000 // živé ťahy / min / IP
const PUSH_DEVICE_ACTIONS = new Set([
  'saveDevicePushSubscription',
  'deletePushSubscriptions',
])

const GENERAL_LIMIT = 3600 // všetky akcie / min / IP (všeobecný strop)
const JOIN_LIMIT = 2400 // join bucket / min / IP (polling Súboja)
const PIN_LIMIT = 20 // PIN akcie / min / IP
const PIN_FAIL_LIMIT = 12 // zlyhania PIN-u / 10 min -> blok pred akciou
const PIN_FAIL_WINDOW_MS = 10 * 60_000
const FAIL_LIMIT = 60 // enumerácia kódov/tokenov: zlyhania / 5 min
const FAIL_WINDOW_MS = 5 * 60_000

function isPinFailure(action: string, message: string): boolean {
  return (
    PIN_ACTIONS.has(action) &&
    message.includes('PIN') &&
    !message.includes('nie je nastavený')
  )
}

function isEnumerationFailure(message: string): boolean {
  return [
    's týmto kódom neexistuje',
    'nie je prihlásený',
    'Žiadny hráč',
    'Žiadny tím',
    'nie je pripojený ako tím',
    'Tím neexistuje',
    'zamknutá PIN-om',
    'zamknutá moderátorským',
  ].some((part) => message.includes(part))
}

async function pingChanged(code: string, action = '', payload: Record<string, unknown> = {}): Promise<void> {
  try {
    // Súboj mozgov počúva podľa kódu večera — ping ide hneď, bez DB
    // dotazu na uuid hry (ten ping zbytočne zdržoval o jedno čítanie).
    let topics: string[]
    if (action.startsWith('suboj')) {
      topics = [`blizko-suboj-${code}`]
    } else {
      const { data } = await supabase.from('games').select('id').eq('code', code).maybeSingle()
      if (!data?.id) return
      topics = [`blizko-${data.id}`]
    }
    const supabaseUrl = envGet('SUPABASE_URL')
    if (!supabaseUrl) return // Cloudflare: broadcast zatiaľ nahrádza polling klienta
    await fetch(`${supabaseUrl}/realtime/v1/api/broadcast`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: topics.map((topic) => ({ topic, event: 'changed', payload, private: false })),
      }),
    })
  } catch (e) {
    console.error('pingChanged zlyhal:', e)
    // Ping je len urýchľovač — polling v appke stav aj tak obnoví.
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}

export async function handleGameApiRequest(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method === 'GET') {
    // Médium Čo je to? / Hádaj pesničku: dlaždice a orezaná ukážka
    // s kľúčom kola, overené voči stavu hry v DB (media-endpoint.ts).
    // Celé médium pred odhalením nevydá; starý ?img=<id> je 404.
    const mediaResponse = await handleMediaGet(req, CORS)
    if (mediaResponse) return mediaResponse
    // Inštalátor Správy ?BLIZKO! pre automatickú aktualizáciu programu:
    // GET .../game-api/sprava/Blizko-Sprava-<verzia>-Setup.exe
    const spravaResponse = handleSpravaDownload(req, CORS) ?? await handleSpravaDownloadVseobecne(req, CORS)
    if (spravaResponse) return spravaResponse
    return Response.json({ ok: true, function: 'game-api' }, { headers: CORS })
  }
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS })
  }
  // Nahratie častí inštalátora Správy ?BLIZKO! (token, sprava-download.ts).
  const uploadResponse = await handleSpravaUpload(req, CORS)
  if (uploadResponse) return uploadResponse

  const body = await readJsonCapped(req)
  if (!body.ok) {
    return body.tooLarge
      ? Response.json({ error: 'Požiadavka je príliš veľká.' }, { status: 413, headers: CORS })
      : Response.json({ error: 'Neplatná požiadavka.' }, { status: 400, headers: CORS })
  }
  const payload = body.value
  const action = payload?.action as string
  if (action !== 'importBackup' && body.bytes > MAX_BODY_BYTES) {
    return Response.json({ error: 'Požiadavka je príliš veľká.' }, { status: 413, headers: CORS })
  }
  const args = Array.isArray(payload?.args) ? payload.args : null
  const fn = typeof action === 'string' ? ACTIONS[action] : undefined
  if (!fn || !args) {
    return Response.json({ error: 'Neznáma akcia.' }, { status: 400, headers: CORS })
  }

  const ip = clientIp(req)
  const tooMany = () =>
    Response.json(
      { error: 'Príliš veľa pokusov — počkaj chvíľu a skús znova.' },
      { status: 429, headers: CORS },
    )

  // Failcount pre-check: po opakovaných zlyhaniach sa akcia vôbec
  // nevykoná (počítajú sa len zlyhania, zaznamenané v catch nižšie).
  if (PIN_ACTIONS.has(action) && recentHits(`pinfail:${ip}`, PIN_FAIL_WINDOW_MS) >= PIN_FAIL_LIMIT) {
    return tooMany()
  }
  if (FAILCOUNT_GATED_ACTIONS.has(action) && recentHits(`failcount:${ip}`, FAIL_WINDOW_MS) >= FAIL_LIMIT) {
    return tooMany()
  }

  // Buckety: všeobecný strop pre všetko + špecifické limity.
  // Hodnotia sa všetky príslušné (každý si zapíše hit), až potom 429.
  let limited = KRESLI_LIVE_ACTIONS.has(action)
    ? rateLimited(`kresli-live:${ip}`, KRESLI_LIVE_LIMIT, 60_000)
    : rateLimited(`all:${ip}`, GENERAL_LIMIT, 60_000)
  if (JOIN_ACTIONS.has(action)) {
    limited = rateLimited(`join:${ip}`, JOIN_LIMIT, 60_000) || limited
  }
  if (PIN_ACTIONS.has(action)) {
    limited = rateLimited(`pin:${ip}`, PIN_LIMIT, 60_000) || limited
  }
  if (action === 'adminListSubojDopyty') {
    // Bez PIN-u, ale s vlastným stropom proti hromadnému sťahovaniu.
    // 120/min je ďaleko nad automatickou synchronizáciou programu.
    limited = rateLimited(`dopyty:${ip}`, 120, 60_000) || limited
  }
  if (SCHODY_DAILY_ACTIONS.has(action)) {
    limited = rateLimited(`schody-daily:${ip}`, 60, 60_000) || limited
  }
  if (action === 'createGame') {
    limited = rateLimited(`create:${ip}`, 30, 60_000) || limited
  }
  if (action === 'bugReportStats') {
    // Stráženie volá 2× denne; strop je len proti zneužitiu.
    limited = rateLimited(`bug-stats:${ip}`, 60, 60_000) || limited
  }
  if (action === 'reportBug') {
    limited = rateLimited(`report-bug:${ip}`, 5, 60 * 60_000) || limited
  }
  if (action === 'registerVisit') {
    limited = rateLimited(`register-visit:${ip}`, 60, 60_000) || limited
  }
  if (PUSH_DEVICE_ACTIONS.has(action)) {
    limited = rateLimited(`push-device:${ip}`, 20, 60_000) || limited
  }
  if (limited) return tooMany()

  // Údržba (26. 12. 2026): kým je nastavený secret MAINTENANCE_PIN,
  // všetky akcie okrem overenia PIN-u vyžadujú platný token brány.
  const ADMIN_OR_PUBLIC = new Set([
    'maintenanceVerifyPin', 'getSiteStatus', 'adminGetSettings',
    'adminSetMaintenance', 'adminSetGameEnabled', 'adminSendPush', 'adminListSubojDopyty',
    // Stráženie hlásení musí vidieť počet aj počas údržby.
    'bugReportStats',
    // Editor balíčkov je chránený moderátorským PIN-om a Daniel ho
    // používa z Windows programu aj počas údržby stránky.
    'subojEditorPacks', 'subojEditorGetPack', 'subojEditorSaveQuestion',
    'subojEditorResetQuestion', 'subojEditorCreatePack',
    'subojEditorRenamePack', 'subojEditorDeletePack',
    'subojEditorAddQuestion', 'subojEditorDeleteQuestion',
  ])
  if (
    !ADMIN_OR_PUBLIC.has(action) && (await siteMaintenanceOn()) &&
    !(await maintenanceTokenValid(payload?.maintenanceToken))
  ) {
    return Response.json({ error: 'Prebieha údržba.' }, { status: 403, headers: CORS })
  }

  try {
    const result = await fn(...args)
    // Broadcast ping nesie vždy len prázdny payload {} — žiadny
    // snapshot stavu (view) do neautentifikovaného kanála nepatrí;
    // klient si stav dotiahne overenou akciou. __subojPing z výsledku
    // sa volajúcemu nevracia a jeho obsah sa zahodí.
    let responseResult: unknown = result ?? null
    if (result && typeof result === 'object' && '__subojPing' in (result as Record<string, unknown>)) {
      const { __subojPing: _ping, ...rest } = result as Record<string, unknown>
      responseResult = Object.keys(rest).length > 0 ? rest : null
    }
    if (!NO_PING.has(action)) {
      // Kód hry je pri väčšine akcií prvý argument; pri createGame je vo výsledku.
      const code =
        action === 'createGame' || action === 'subojCreateEvening'
          ? (result as { code?: string })?.code
          : typeof args[0] === 'string'
            ? args[0].trim().toUpperCase()
            : null
      // Poistka: do názvu kanála smie len tvar kódu hry (nie PIN/token
      // z prvého argumentu akcie, ktorá by zabudla byť v NO_PING).
      if (code && /^[A-Z0-9-]{3,16}$/.test(code)) {
        const ping = pingChanged(code, action, {})
        const runtime = (globalThis as any).EdgeRuntime
        if (runtime?.waitUntil) runtime.waitUntil(ping)
        else await ping
      }
    }
    return Response.json({ result: responseResult }, { headers: CORS })
  } catch (e) {
    console.error(`Akcia ${action} zlyhala:`, e)
    const message = e instanceof Error ? e.message : 'Niečo sa pokazilo — skús to znova.'
    // Do failcountu sa rátajú len zlyhania: hádanie PIN-u zvlášť,
    // enumerácia kódov/tokenov zvlášť. Blok príde pred ďalšou
    // akciou (pre-check vyššie), táto odpoveď ostáva pôvodná chyba.
    if (isPinFailure(action, message)) {
      recordHit(`pinfail:${ip}`, PIN_FAIL_WINDOW_MS, PIN_FAIL_LIMIT)
    } else if (!POLLING_ACTIONS.has(action) && isEnumerationFailure(message)) {
      recordHit(`failcount:${ip}`, FAIL_WINDOW_MS, FAIL_LIMIT)
    }
    return Response.json({ error: message }, { status: 400, headers: CORS })
  }
}

// Supabase Edge Function vstup; na Cloudflare volá handleGameApiRequest
// vstupný bod cloudflare/game-api-entry.ts (pri builde zbalený
// do functions/api/[[path]].js).
const denoGlobal = (globalThis as any).Deno
if (denoGlobal?.serve) denoGlobal.serve(handleGameApiRequest)
