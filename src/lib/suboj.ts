// Klient Súboja mozgov — tenké volania game-api akcií suboj*
// (server: supabase/functions/_shared/suboj.ts). Session večera sa ukladá
// do localStorage, telefón si tím/moderátora/TV pamätá aj po obnove.
import { callGameApi, isCloudflareTransport, isTestMode, isTestPlayerName } from './game'
import { supabase } from './supabase'

/**
 * Realtime ping o zmene večera (synchronizácia zariadení 16. 12. 2026):
 * server po každej mutácii pošle broadcast na kanál
 * `blizko-suboj-<KÓD>` a obrazovka si hneď dotiahne stav cez game-api,
 * namiesto čakania na ďalší polling (otázka sa zobrazovala s 1–5 s
 * oneskorením a na každom zariadení inokedy). Polling ostáva poistka.
 *
 * BEZPEČNOSŤ: payload broadcastu sa ZÁMERNE ignoruje. Kanál nie je
 * autentifikovaný — ktokoľvek, kto pozná kód večera, vie poslať
 * falošný `changed` s vymysleným `view` (falošná otázka, odhalenie,
 * body či správna odpoveď). Ping preto slúži len ako signál na
 * refresh; vykresľuje sa výhradne stav z overeného getState volania
 * (kód + token roly), nikdy dáta z broadcastu.
 */
export function subscribeSubojChanged(code: string, onChange: () => void): () => void {
  // Cloudflare transport: žiadny Supabase kanál (egress) —
  // adaptívny polling v SubojMozgov.tsx (0,8–2 s podľa fázy)
  // je vtedy jediná synchronizácia a stačí.
  if (isCloudflareTransport()) return () => {}
  const channel = supabase
    .channel(`blizko-suboj-${code.trim().toUpperCase()}`)
    .on('broadcast', { event: 'changed' }, () => onChange())
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}

export type SubojRole = 'host' | 'tv' | 'team'
export type SubojPhase =
  | 'lobby' | 'practice' | 'question' | 'reveal' | 'standings' | 'break' | 'tiebreak' | 'finished'

export interface SubojSession {
  code: string
  role: SubojRole
  token: string
  teamId?: string
  teamName?: string
  at: number
}

const SESSION_KEY = 'blizko-suboj-session'
export const SUBOJ_STATS_KEY = 'blizko-suboj-stats'

export function loadSubojSession(): SubojSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as SubojSession
    if (typeof s?.code !== 'string' || typeof s?.token !== 'string') return null
    if (s.role !== 'host' && s.role !== 'tv' && s.role !== 'team') return null
    // Večer starší ako 12 hodín je určite včerajší.
    if (Date.now() - (s.at ?? 0) > 12 * 60 * 60 * 1000) return null
    return s
  } catch {
    return null
  }
}

export function saveSubojSession(s: SubojSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...s, at: Date.now() }))
  } catch {
    /* ignore */
  }
}

export function clearSubojSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
}

export interface SubojStats {
  evenings: number
  wins: number
  points: number
  best: number
  lastCode: string
}

export function readSubojStats(): SubojStats | null {
  try {
    const raw = localStorage.getItem(SUBOJ_STATS_KEY)
    return raw ? (JSON.parse(raw) as SubojStats) : null
  } catch {
    return null
  }
}

/** Štatistiky do profilu — zapíše sa raz za večer (podľa kódu). */
export function recordSubojResult(
  code: string,
  points: number,
  won: boolean,
  teamName = '',
): void {
  // Testovací režim ani testovací tím „Zz…“ sa do profilu nepočítajú.
  if (isTestMode() || isTestPlayerName(teamName)) return
  try {
    const prev = readSubojStats() ?? { evenings: 0, wins: 0, points: 0, best: 0, lastCode: '' }
    if (prev.lastCode === code) return
    const next: SubojStats = {
      evenings: prev.evenings + 1,
      wins: prev.wins + (won ? 1 : 0),
      points: prev.points + points,
      best: Math.max(prev.best, points),
      lastCode: code,
    }
    localStorage.setItem(SUBOJ_STATS_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}

export interface SubojTeamView {
  id: string
  name: string
  color: string
  avatar: string
  captain: string
  members: number
  score: number
  roundScores: number[]
  correct: number
  fastestMs: number | null
  joinedAt: string
}

export interface SubojQuestionView {
  index: number
  practice: boolean
  round: number
  rounds: number
  perRound: number
  numberInRound: number
  total: number
  finale: boolean
  type: 'klasicka' | 'obrazkova' | 'hudobna' | 'zoradovacka'
  category: string
  question: string
  difficulty: number
  imageUrl: string | null
  /** Poistka: bez pripojenej TV server posiela obrázok aj na telefóny tímov. */
  imageOnPhones?: boolean
  /** Obrázkové balíčky O01–O10: obrázok sa postupne odkrýva z rozmazania. */
  imageReveal?: boolean
  previewUrl: string | null
  options: string[]
  optionsHidden: boolean
  startedAt: string | null
  endsAt: string | null
  seconds: number
  revealed: boolean
  correct: number | null
  correctOrder?: number[] | null
  correctItems: string[] | null
  notes: string[] | null
  fact: string | null
  factImage: string | null
  artist: string | null
  answeredCount: number
  teamCount: number
  myAnswer: number | number[] | null
  myPoints: number | null
  fastestCorrect: { teamId: string; teamName: string; avatar: string; color: string; ms: number; points: number } | null
  answers: { teamId: string; teamName: string; color: string; choice: number | number[]; ms: number; points: number | null }[]
  points: { teamId: string; teamName: string; points: number }[]
}

export interface SubojView {
  code: string
  version: number
  /** Serverový čas pri vzniku pohľadu (ISO) — korekcia hodín telefónu,
   * ako serverNow v Čo je to?. Starší server ho nemusí posielať. */
  serverNow?: string
  phase: SubojPhase
  venue: string
  theme: string
  /** Názov pevného/vlastného balíčka; pri témach null. Starší server
   *  ho nemusí posielať. */
  themeLabel?: string | null
  test: boolean
  settings: { rounds: number; perRound: number; breakMinutes: number }
  breakVote: {
    open: boolean
    result: string | null
    counts: Record<string, number>
    myVote: string | null
    votedCount: number
  }
  teams: SubojTeamView[]
  myTeamId: string | null
  question: SubojQuestionView | null
  nextIndex: number
  totalQuestions: number
  breakEndsAt: string | null
  breakAfterRound: number | null
  cmaranica: {
    drawerTeamId: string
    drawerTeamName: string
    category: string
    word: string | null
    strokes: { c: string; w: number; p: number[] }[]
    buzzes: { teamId: string; teamName: string; at: string }[]
    state: 'drawing' | 'revealed'
    roundNo: number
    isDrawer: boolean
  } | null
  winnerIds: string[]
  tvEnded: boolean
  tvDisplay?: 'auto' | 'standings' | 'break' | 'league'
  countdownEndsAt?: string | null
  /** Inštruktážne video beží na TV do tohto času (Daniel 18. 12. 2026). */
  introVideoEndsAt?: string | null
  /** TV obrazovka je práve pripojená (heartbeat zo servera). */
  tvConnected?: boolean
  /** Pozastavený večer (dávka 1): časomiera stojí, tímy aj TV ostávajú. */
  paused?: boolean
  pausedAt?: string | null
  /** Posledné preskočenie otázky bez bodov (oznam na obrazovkách). */
  lastSkippedAt?: string | null
  tiebreak: {
    question: string
    tiedIds: string[]
    guesses: Record<string, number>
    myGuess: number | null
    answer: number | null
  } | null
  host: {
    questions: {
      index: number
      round: number
      type: string
      category: string
      question: string
      options: string[]
      correct: number
      items: string[] | null
      notes: string[] | null
      fact: string
      difficulty: number
      source: string
      rating: { sum: number; count: number } | null
    }[]
    practice: { type: string; question: string; options: string[]; correct: number; items: string[] | null }[]
    alerts: string[]
    lastAudit: { questionIndex: number; practice: boolean; at: string; ok: boolean; fixes: string[] } | null
    teamQuestions: {
      id: string
      teamName: string
      text: string
      options: string[]
      correct: number
      at: string
      status: string
    }[]
    log: string[]
  } | null
}

async function call<T>(action: string, args: unknown[]): Promise<T> {
  return (await callGameApi(action, args)) as T
}

/**
 * Obranná normalizácia pohľadu večera (16. 12. 2026): večer vytvorený
 * staršou verziou nemusí mať všetky nové polia (avatar, fastestCorrect,
 * tvDisplay…) a chýbajúce/neznáme hodnoty nesmú zhodiť vykreslenie.
 */
export function normalizeSubojView(v: SubojView): SubojView {
  if (!v || typeof v !== 'object') return v
  const arr = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : [])
  const num = (x: unknown, d = 0): number => (typeof x === 'number' && Number.isFinite(x) ? x : d)
  const str = (x: unknown, d = ''): string => (typeof x === 'string' ? x : d)
  v.teams = arr<SubojTeamView>(v.teams).map((t) => ({
    ...t,
    name: str(t?.name, 'Tím'),
    color: str(t?.color, '#ffd23f'),
    avatar: str(t?.avatar, '🧠') || '🧠',
    captain: str(t?.captain),
    members: num(t?.members, 2),
    score: Math.round(num(t?.score)),
    roundScores: arr<number>(t?.roundScores).map((n) => Math.round(num(n))),
    correct: num(t?.correct),
    fastestMs: typeof t?.fastestMs === 'number' ? t.fastestMs : null,
  }))
  v.winnerIds = arr<string>(v.winnerIds)
  v.settings = {
    rounds: num(v.settings?.rounds, 5),
    perRound: num(v.settings?.perRound, 10),
    breakMinutes: num(v.settings?.breakMinutes, 5),
  }
  if (v.breakVote) {
    v.breakVote.counts =
      v.breakVote.counts && typeof v.breakVote.counts === 'object' ? v.breakVote.counts : {}
    v.breakVote.votedCount = num(v.breakVote.votedCount)
  }
  if (v.question) {
    const q = v.question
    q.imageOnPhones = q.imageOnPhones === true
    q.options = arr<string>(q.options).map((o) => str(o))
    q.answers = arr(q.answers)
    q.points = arr(q.points).map((x:any)=>({...x, points: Math.round(num(x?.points))}))
    q.correctItems = Array.isArray(q.correctItems) ? q.correctItems.map((o) => str(o)) : null
    q.notes = Array.isArray(q.notes) ? q.notes.map((o) => str(o)) : null
    if (q.fastestCorrect) {
      q.fastestCorrect = {
        ...q.fastestCorrect,
        teamName: str(q.fastestCorrect.teamName, 'Tím'),
        avatar: str(q.fastestCorrect.avatar, '🧠') || '🧠',
        color: str(q.fastestCorrect.color, '#ffd23f'),
        ms: num(q.fastestCorrect.ms),
        points: Math.round(num(q.fastestCorrect.points)),
      }
    }
  }
  if (v.cmaranica) {
    v.cmaranica.strokes = arr(v.cmaranica.strokes)
    v.cmaranica.buzzes = arr(v.cmaranica.buzzes)
  }
  if (v.host) {
    v.host.alerts = arr<string>(v.host.alerts).map((o) => str(o))
    if (!v.host.lastAudit || typeof v.host.lastAudit !== 'object') v.host.lastAudit = null
    v.host.questions = arr(v.host.questions)
    v.host.practice = arr(v.host.practice)
    v.host.teamQuestions = arr(v.host.teamQuestions)
    v.host.log = arr<string>(v.host.log).map((o) => str(o))
  }
  v.tvEnded = v.tvEnded === true
  if (typeof v.introVideoEndsAt !== 'string') v.introVideoEndsAt = null
  if (typeof v.pausedAt !== 'string') v.pausedAt = null
  v.paused = v.paused === true || !!v.pausedAt
  if (typeof v.lastSkippedAt !== 'string') v.lastSkippedAt = null
  v.tvConnected = v.tvConnected === true
  if (v.tvDisplay !== 'standings' && v.tvDisplay !== 'break' && v.tvDisplay !== 'league') v.tvDisplay = 'auto'
  if (typeof v.countdownEndsAt !== 'string') v.countdownEndsAt = null
  return v
}

export interface SubojAnswerAck {
  questionIndex: number
  practice: boolean
  choice: number | number[]
  optionText: string | null
  optionTexts: string[] | null
  ms: number
  at: string
  corrected: boolean
}

// --- Archív moderátora (dávka 2): história, vlastné otázky, liga ---
export interface SubojHistoryTeam {
  name: string
  avatar: string
  color: string
  members: number
  score: number
  correct: number
  roundScores: number[]
  place: number
  winner: boolean
}
export interface SubojHistoryEntry {
  id: string
  code: string
  date: string
  venue: string
  theme: string
  pack: string
  seasonId: string
  teams: SubojHistoryTeam[]
  winners: string[]
}
export interface SubojCustomQuestion {
  id: string
  question: string
  options: string[]
  correct: number
  fact: string
  category: string
  createdAt: string
  updatedAt: string
  usedCount: number
  lastUsedAt: string | null
}
export interface SubojLeagueRow {
  name: string
  avatar: string
  color: string
  points: number
  evenings: number
  wins: number
  best: number
  lastDate: string
}
export interface SubojLeague {
  season: { id: string; number: number; startedAt: string }
  rows: SubojLeagueRow[]
  evenings: number
}
export interface SubojArchive {
  season: { id: string; number: number; startedAt: string }
  history: SubojHistoryEntry[]
  customQuestions: SubojCustomQuestion[]
  league: SubojLeague
}
export interface SubojCustomQuestionInput {
  id?: string
  question: string
  options: string[]
  correct: number
  fact?: string
  category?: string
}

/** Balíček z editora (Windows program): pevný aj vlastný. Pri
 *  vytváraní večera sa ponúkajú vlastné (custom=true), theme = id. */
export interface SubojEditorPackMeta {
  id: string
  label: string
  category: string
  custom: boolean
  questions: number
  practice: number
  /** Počet prepísaných otázok pevného balíčka. */
  edited: number
}

export const subojApi = {
  verifyPin: (pin: string) => call<{ ok: true }>('subojVerifyPin', [pin]),
  editorPacks: (pin: string) =>
    call<{ packs: SubojEditorPackMeta[] }>('subojEditorPacks', [pin]),
  createEvening: (pin: string, venue: string, theme: string) =>
    call<{ code: string; hostToken: string }>('subojCreateEvening', [pin, venue, theme, isTestMode()]),
  unlock: (code: string, pin: string, role: 'host' | 'tv') =>
    call<{ token: string; role: 'host' | 'tv' }>('subojUnlock', [code, pin, role]),
  joinTeam: (code: string, name: string, color: string, avatar: string, captain: string, members: number) =>
    call<{ teamId: string; token: string }>('subojJoinTeam', [code, name, color, avatar, captain, members, isTestMode()]),
  rejoinTeam: (code: string, name: string) =>
    call<{ teamId: string; token: string }>('subojRejoinTeam', [code, name, isTestMode()]),
  // knownVersion: server vráti { unchanged: true }, ak sa stav nezmenil
  // (zrýchlenie pollingu pri 15 tímoch); bez verzie vždy plný pohľad.
  getState: async (code: string, role: string, token: string, knownVersion?: number) => {
    const v = await call<SubojView | { unchanged: true; version: number }>('subojGetState', [
      code,
      role,
      token,
      knownVersion ?? null,
    ])
    return v && 'unchanged' in v ? v : normalizeSubojView(v as SubojView)
  },
  updateSettings: (code: string, token: string, opts: Record<string, unknown>) =>
    call<void>('subojUpdateSettings', [code, token, opts]),
  regenerateSet: (code: string, token: string) => call<void>('subojRegenerateSet', [code, token]),
  replaceQuestion: (code: string, token: string, index: number) =>
    call<void>('subojReplaceQuestion', [code, token, index]),
  addVenueQuestion: (code: string, token: string, q: Record<string, unknown>) =>
    call<void>('subojAddVenueQuestion', [code, token, q]),
  openBreakVote: (code: string, token: string) => call<void>('subojOpenBreakVote', [code, token]),
  voteBreak: (code: string, token: string, choice: string) =>
    call<void>('subojVoteBreak', [code, token, choice]),
  closeBreakVote: (code: string, token: string, override?: string) =>
    call<void>('subojCloseBreakVote', [code, token, override ?? null]),
  startPractice: (code: string, token: string) => call<void>('subojStartPractice', [code, token]),
  startEvening: (code: string, token: string) => call<void>('subojStartEvening', [code, token]),
  startTimer: (code: string, token: string) => call<void>('subojStartTimer', [code, token]),
  // Server vráti potvrdenie zapísanej odpovede (text + čas) — tím hneď
  // vidí, čo sa zapísalo, moderátor nemusí nič sledovať.
  answer: (
    code: string,
    token: string,
    choice: number | number[],
    meta?: { optionText?: string; optionTexts?: string[]; questionIndex: number; practice: boolean },
  ) => call<{ ack: SubojAnswerAck | null } | null>('subojAnswer', [code, token, choice, meta ?? null]),
  reveal: (code: string, token: string) => call<void>('subojReveal', [code, token]),
  next: (code: string, token: string) => call<void>('subojNext', [code, token]),
  skipQuestion: (code: string, token: string) => call<void>('subojSkipQuestion', [code, token]),
  pauseEvening: (code: string, token: string) => call<void>('subojPauseEvening', [code, token]),
  resumeEvening: (code: string, token: string) => call<void>('subojResumeEvening', [code, token]),
  tieGuess: (code: string, token: string, guess: number) =>
    call<void>('subojTieGuess', [code, token, guess]),
  tieReveal: (code: string, token: string) => call<void>('subojTieReveal', [code, token]),
  adjustScore: (code: string, token: string, teamId: string, delta: number) =>
    call<void>('subojAdjustScore', [code, token, teamId, delta]),
  removeTeam: (code: string, token: string, teamId: string) =>
    call<void>('subojRemoveTeam', [code, token, teamId]),
  rateQuestion: (code: string, token: string, stars: number) =>
    call<void>('subojRateQuestion', [code, token, stars]),
  submitTeamQuestion: (code: string, token: string, text: string, options: string[], correct: number) =>
    call<void>('subojSubmitTeamQuestion', [code, token, text, options, correct]),
  approveTeamQuestion: (code: string, token: string, id: string, approve: boolean) =>
    call<void>('subojApproveTeamQuestion', [code, token, id, approve]),
  cmaranicaStart: (code: string, token: string) => call<void>('subojCmaranicaStart', [code, token]),
  cmaranicaStrokes: (code: string, token: string, strokes: unknown[]) =>
    call<void>('subojCmaranicaStrokes', [code, token, strokes]),
  cmaranicaBuzz: (code: string, token: string) => call<void>('subojCmaranicaBuzz', [code, token]),
  cmaranicaJudge: (code: string, token: string, correct: boolean) =>
    call<void>('subojCmaranicaJudge', [code, token, correct]),
  endEvening: (code: string, token: string) => call<void>('subojEndEvening', [code, token]),
  endTv: (code: string, token: string) => call<void>('subojEndTv', [code, token]),
  setTvDisplay: (code: string, token: string, display: string) => call<void>('subojSetTvDisplay', [code, token, display]),
  cancelFromTv: (code: string, token: string) => call<void>('subojCancelFromTv', [code, token]),
  startCountdown: (code: string, token: string) => call<void>('subojStartCountdown', [code, token]),
  stopCountdown: (code: string, token: string) => call<void>('subojStopCountdown', [code, token]),
  startIntroVideo: (code: string, token: string) =>
    call<{ tvConnected: boolean }>('subojStartIntroVideo', [code, token]),
  stopIntroVideo: (code: string, token: string) => call<void>('subojStopIntroVideo', [code, token]),
  deleteEvening: (code: string, token: string) => call<void>('subojDeleteEvening', [code, token]),
  // Nová hra v tom istom večeri: nový balíček/téma, body od nuly,
  // tímy a TV ostávajú pripojené (Daniel 18. 12. 2026).
  newGame: (code: string, token: string, theme: string) =>
    call<void>('subojNewGame', [code, token, theme]),
  liveStatus: () => call<{ live: boolean; teams: number }>('subojLiveStatus', []),
  highScores: () =>
    call<{ code: string; venue: string; at: string; winners: { name: string; score: number }[] }[]>(
      'subojHighScores',
      [],
    ),
  // Archív moderátora: pred večerom PIN-om, počas večera host tokenom.
  // Testovací režim má vlastný archív — Zz tímy skutočnú históriu/ligu
  // nikdy nepošpinia.
  archiveByPin: (pin: string) => call<SubojArchive>('subojArchive', [pin, '', '', isTestMode()]),
  archiveByHost: (code: string, token: string) =>
    call<SubojArchive>('subojArchive', ['', code, token, isTestMode()]),
  league: (code: string, token: string) => call<SubojLeague>('subojLeague', [code, token]),
  saveCustomByPin: (pin: string, q: SubojCustomQuestionInput) =>
    call<SubojArchive>('subojSaveCustomQuestion', [pin, '', '', q, isTestMode()]),
  saveCustomByHost: (code: string, token: string, q: SubojCustomQuestionInput) =>
    call<SubojArchive>('subojSaveCustomQuestion', ['', code, token, q, isTestMode()]),
  deleteCustomByPin: (pin: string, id: string) =>
    call<SubojArchive>('subojDeleteCustomQuestion', [pin, '', '', id, isTestMode()]),
  deleteCustomByHost: (code: string, token: string, id: string) =>
    call<SubojArchive>('subojDeleteCustomQuestion', ['', code, token, id, isTestMode()]),
  useCustomQuestion: (code: string, token: string, id: string) =>
    call<{ index: number; round: number }>('subojUseCustomQuestion', [code, token, id]),
  newSeasonByPin: (pin: string) =>
    call<SubojArchive>('subojNewSeason', [pin, '', '', isTestMode()]),
  newSeasonByHost: (code: string, token: string) =>
    call<SubojArchive>('subojNewSeason', ['', code, token, isTestMode()]),
}

export const SUBOJ_THEMES: { id: string; label: string }[] = [
  { id: 'balik1', label: '📦 01 test' },
  { id: 'balik2', label: '📦 02' },
  { id: 'balik3', label: '📦 03' },
  { id: 'balik4', label: '📦 04' },
  { id: 'balik5', label: '📦 05' },
  { id: 'balik6', label: '📦 06' },
  { id: 'balik7', label: '📦 07' },
  { id: 'balik8', label: '📦 08' },
  { id: 'balik9', label: '📦 09' },
  { id: 'balik10', label: '📦 10' },
  { id: 'balik11', label: '📦 11 test' },
  { id: 'balik12', label: '📦 12' },
  { id: 'balik13', label: '📦 13' },
  { id: 'balik14', label: '📦 14' },
  { id: 'balik15', label: '📦 15' },
  { id: 'balik16', label: '📦 16' },
  { id: 'balik17', label: '📦 17' },
  { id: 'balik18', label: '📦 18' },
  { id: 'balik19', label: '📦 19' },
  { id: 'balik20', label: '📦 20' },
  { id: 'balikSK1', label: '📦 SK01 test' },
  { id: 'balikSK2', label: '📦 SK02' },
  { id: 'balikSK3', label: '📦 SK03' },
  { id: 'balikSK4', label: '📦 SK04' },
  { id: 'balikSK5', label: '📦 SK05' },
  { id: 'balikSK6', label: '📦 SK06' },
  { id: 'balikSK7', label: '📦 SK07' },
  { id: 'balikSK8', label: '📦 SK08' },
  { id: 'balikSK9', label: '📦 SK09' },
  { id: 'balikSK10', label: '📦 SK10' },
  { id: 'balikV1', label: '📦 V01 test' },
  { id: 'balikV2', label: '📦 V02' },
  { id: 'balikV3', label: '📦 V03' },
  { id: 'balikV4', label: '📦 V04' },
  { id: 'balikV5', label: '📦 V05' },
  { id: 'balikV6', label: '📦 V06' },
  { id: 'balikV7', label: '📦 V07' },
  { id: 'balikV8', label: '📦 V08' },
  { id: 'balikV9', label: '📦 V09' },
  { id: 'balikV10', label: '📦 V10' },
  { id: 'balikO1', label: '📦 O01 test' },
  { id: 'balikO2', label: '📦 O02' },
  { id: 'balikO3', label: '📦 O03' },
  { id: 'balikO4', label: '📦 O04' },
  { id: 'balikO5', label: '📦 O05' },
  { id: 'balikO6', label: '📦 O06' },
  { id: 'balikO7', label: '📦 O07' },
  { id: 'balikO8', label: '📦 O08' },
  { id: 'balikO9', label: '📦 O09' },
  { id: 'balikO10', label: '📦 O10' },
  { id: 'balikM1', label: '📦 M01' },
  { id: 'balikM2', label: '📦 M02' },
  { id: 'balikM3', label: '📦 M03' },
  { id: 'balikM4', label: '📦 M04' },
  { id: 'balikM5', label: '📦 M05' },
  { id: 'balikM6', label: '📦 M06' },
  { id: 'balikM7', label: '📦 M07' },
  { id: 'balikM8', label: '📦 M08' },
  { id: 'balikM9', label: '📦 M09' },
  { id: 'balikM10', label: '📦 M10' },
  { id: 'balikF1', label: '📦 F01' },
  { id: 'balikF2', label: '📦 F02' },
  { id: 'balikF3', label: '📦 F03' },
  { id: 'balikF4', label: '📦 F04' },
  { id: 'balikF5', label: '📦 F05' },
  { id: 'balikF6', label: '📦 F06' },
  { id: 'balikF7', label: '📦 F07' },
  { id: 'balikF8', label: '📦 F08' },
  { id: 'balikF9', label: '📦 F09' },
  { id: 'balikF10', label: '📦 F10' },
  { id: 'mix', label: '🎲 Mix všetkého' },
  { id: 'slovensko', label: '🇸🇰 Slovensko' },
  { id: 'sport', label: '⚽ Šport' },
  { id: 'film', label: '🎬 Film a TV' },
  { id: 'hudba', label: '🎵 Hudba' },
  { id: 'veda', label: '🔬 Veda' },
  { id: 'historia', label: '🏛️ História' },
  { id: 'priroda', label: '🦁 Príroda a zvieratá' },
]

export const BREAK_CHOICES: { id: string; label: string; desc: string }[] = [
  { id: 'kazde', label: 'Po každom kole', desc: 'Krátka prestávka po každom kole' },
  { id: 'dve-styri', label: 'Po 2. a 4. kole', desc: 'Dve dlhšie prestávky (odporúčané)' },
  { id: 'polovica', label: 'Jedna v polovici', desc: 'Jedna prestávka uprostred večera' },
]

export function breakModeLabel(mode: string | null): string {
  if (mode === 'kazde') return 'po každom kole'
  if (mode === 'dve-styri') return 'po 2. a 4. kole'
  if (mode === 'polovica') return 'jedna v polovici'
  if (mode === 'ziadne') return 'bez prestávok'
  return 'ešte nerozhodnuté'
}
