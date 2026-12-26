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
import { maintenanceActive, maintenanceTokenValid } from '../_shared/maintenance-pin.ts'
import { handleMediaGet } from '../_shared/media-endpoint.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''

const ACTIONS: Record<string, (...args: any[]) => Promise<any>> = {
  registerVisit: core.registerVisit,
  getTodayStats: core.getTodayStats,
  // Prehľad návštevnosti + zálohy pre Daniela (dávka 4, PIN).
  getTrafficOverview: core.getTrafficOverview,
  exportBackup: core.exportBackup,
  restoreBackup: core.restoreBackup,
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
  // Údržba celej stránky: vstup len s PIN-om zo serverového secretu.
  maintenanceVerifyPin: core.maintenanceVerifyPin,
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
}

// Akcie, po ktorých netreba pingovať ostatné telefóny (čítanie / mimo hry).
const NO_PING = new Set([
  'registerVisit',
  'getTodayStats',
  // PIN akcie dávky 4 nesmú pingovať (PIN by skončil v názve kanála).
  'getTrafficOverview',
  'exportBackup',
  'restoreBackup',
  'getStats',
  'getDailyLeaderboard',
  // Schody daily: prvý argument je meno/token — nesmie pingovať.
  'startSchodyDaily',
  'schodyDailyHint',
  'submitSchodyDailyResult',
  'reportBug',
  'getState',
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
  'maintenanceVerifyPin',
  'subojVerifyPin',
  'subojArchive',
  'subojLeague',
  'subojSaveCustomQuestion',
  'subojDeleteCustomQuestion',
  'subojNewSeason',
])

// Jednoduchý rate-limit v pamäti izolátu: enumerácia kódov hier a
// spam zakladania hier. Limity sú zámerne voľné — partia pri stole
// zdieľa jednu IP (krčmová wifi) a polling getState beží každé 3 s.
const hits = new Map<string, number[]>()
function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  arr.push(now)
  hits.set(key, arr)
  if (hits.size > 5000) hits.clear()
  return arr.length > limit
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
    await fetch(`${SUPABASE_URL}/realtime/v1/api/broadcast`, {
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method === 'GET') {
    // Médium Čo je to? / Hádaj pesničku: dlaždice a orezaná ukážka
    // s kľúčom kola, overené voči stavu hry v DB (media-endpoint.ts).
    // Celé médium pred odhalením nevydá; starý ?img=<id> je 404.
    const mediaResponse = await handleMediaGet(req, CORS)
    if (mediaResponse) return mediaResponse
    return Response.json({ ok: true, function: 'game-api' }, { headers: CORS })
  }
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS })
  }

  let payload: any
  try {
    payload = await req.json()
  } catch (e) {
    console.error('Neplatný JSON payload:', e)
    return Response.json({ error: 'Neplatná požiadavka.' }, { status: 400, headers: CORS })
  }
  const action = payload?.action as string
  const args = Array.isArray(payload?.args) ? payload.args : null
  const fn = ACTIONS[action]
  if (!fn || !args) {
    return Response.json({ error: 'Neznáma akcia.' }, { status: 400, headers: CORS })
  }

  // Údržba (26. 12. 2026): kým je nastavený secret MAINTENANCE_PIN,
  // všetky akcie okrem overenia PIN-u vyžadujú platný token brány.
  if (
    action !== 'maintenanceVerifyPin' && maintenanceActive() &&
    !(await maintenanceTokenValid(payload?.maintenanceToken))
  ) {
    return Response.json({ error: 'Prebieha údržba.' }, { status: 403, headers: CORS })
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (
    (action === 'joinGame' || action === 'rejoinGame') &&
    rateLimited(`join:${ip}`, 60, 60_000)
  ) {
    return Response.json(
      { error: 'Príliš veľa pokusov — počkaj chvíľu a skús znova.' },
      { status: 429, headers: CORS },
    )
  }
  if (
    (action === 'submitSchodyDailyResult' || action === 'startSchodyDaily' ||
      action === 'schodyDailyHint') &&
    rateLimited(`schody-daily:${ip}`, 60, 60_000)
  ) {
    return Response.json(
      { error: 'Príliš veľa pokusov — počkaj chvíľu a skús znova.' },
      { status: 429, headers: CORS },
    )
  }
  if (
    (action === 'pripadVerifyPin' || action === 'maintenanceVerifyPin' || action === 'subojVerifyPin' || action === 'subojCreateEvening' ||
      action === 'subojUnlock' || action === 'subojArchive' ||
      action === 'subojSaveCustomQuestion' || action === 'subojDeleteCustomQuestion' ||
      action === 'subojNewSeason' || action === 'getTrafficOverview' ||
      action === 'exportBackup' || action === 'restoreBackup') &&
    rateLimited(`suboj-pin:${ip}`, 30, 60_000)
  ) {
    return Response.json(
      { error: 'Príliš veľa pokusov — počkaj chvíľu a skús znova.' },
      { status: 429, headers: CORS },
    )
  }
  if (action === 'createGame' && rateLimited(`create:${ip}`, 30, 60_000)) {
    return Response.json(
      { error: 'Príliš veľa pokusov — počkaj chvíľu a skús znova.' },
      { status: 429, headers: CORS },
    )
  }
  try {
    const result = await fn(...args)
    // Akcia môže vrátiť verejný snapshot stavu pre broadcast ping —
    // klient ho vykreslí hneď, bez ďalšieho getState čítania. Snapshot
    // sa volajúcemu nevracia (moderátor si stav dotiahne ako doteraz).
    let pingPayload: Record<string, unknown> = {}
    let responseResult: unknown = result ?? null
    if (result && typeof result === 'object' && '__subojPing' in (result as Record<string, unknown>)) {
      pingPayload = (result as { __subojPing: Record<string, unknown> }).__subojPing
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
        const ping = pingChanged(code, action, pingPayload)
        const runtime = (globalThis as any).EdgeRuntime
        if (runtime?.waitUntil) runtime.waitUntil(ping)
        else await ping
      }
    }
    return Response.json({ result: responseResult }, { headers: CORS })
  } catch (e) {
    console.error(`Akcia ${action} zlyhala:`, e)
    const message = e instanceof Error ? e.message : 'Niečo sa pokazilo — skús to znova.'
    // Neúspešné hádanie kódov (neexistujúca hra / cudzí token) sa počíta
    // do limitu, aby enumerácia kódov nebola praktická.
    if (
      message.includes('neexistuje') ||
      message.includes('nie je prihlásený') ||
      message.includes('Žiadny hráč')
    ) {
      rateLimited(`failcount:${ip}`, 60, 300_000)
      const arr = hits.get(`failcount:${ip}`) ?? []
      if (arr.length > 60) {
        return Response.json(
          { error: 'Príliš veľa pokusov — počkaj chvíľu a skús znova.' },
          { status: 429, headers: CORS },
        )
      }
    }
    return Response.json({ error: message }, { status: 400, headers: CORS })
  }
})
