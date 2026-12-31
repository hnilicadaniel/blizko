// Klient Prípadu večera: prípady aj riešenia žijú len na serveri.
// PIN sa overuje na serveri (Supabase secret), v klientovi sa
// neukladá; server po overení vydá HMAC token, ktorý drží len
// pamäť stránky (App.tsx) a posiela sa ako prvý argument akcií.
import { callGameApi } from './game'

/** Metadata spisu na výber prípadu (bez čohokoľvek z riešenia). */
export type PripadCaseMeta = {
  index: number
  title: string
  intro: string
  premium: boolean
  /** Vlajkový Expert prípad s dabingom a tvrdým limitom 60 minút. */
  expert?: boolean
  /** Vlajkový prípad s dabingom a mechanikami: 'expert' | 'chata'. */
  flagship?: string | null
  /** Názov obrázka scény z public/pripad-dokazy (určuje server). */
  scene: string
}

/** Prípad na hranie bez riešenia — culprit/method/motive/place/time/
 *  reveal/lie/key server vydá až v judgePripad po obvinení. */
export type PripadCaseView = {
  index: number
  title: string
  intro: string
  suspects: string[]
  methods: string[]
  motives: string[]
  places: string[]
  times: string[]
  evidence: { icon: string; kind: string; text: string }[]
  statements: string[]
  /** Archív: doplňujúce odpovede s prípadom. Expert: prázdne,
   *  odpovede vydáva server cez expertPripadAction. */
  followups: string[]
  premium: boolean
  expert?: boolean
  flagship?: string | null
  scene: string
  /** Len počet kľúčových dôkazov; ktoré to sú, prezradí až judge. */
  keyCount: number
  hintCount: number
}

export type PripadChoice = {
  culprit: string
  method: string
  motive: string
  place: string
  time: string
}

export type PripadJudgeResult = {
  parts: { name: string; ok: boolean; points: number }[]
  /** Body za časti obvinenia; bonus za rýchlosť a odpočet nápovedí
   *  si panel pripočíta sám. */
  baseScore: number
  solution: PripadChoice
  reveal: string
  /** Index klamúcej výpovede. */
  lie: number
  /** Indexy kľúčových dôkazov. */
  key: number[]
}

/** Overí PIN na serveri a vráti HMAC token (platnosť určuje server). */
export async function verifyPripadPin(pin: string): Promise<string> {
  const res = (await callGameApi('pripadVerifyPin', [pin])) as { token: string }
  return res.token
}

export async function listPripadCases(token: string): Promise<PripadCaseMeta[]> {
  return (await callGameApi('pripadListCases', [token])) as PripadCaseMeta[]
}

export async function getPripadCase(token: string, index: number): Promise<PripadCaseView> {
  return (await callGameApi('pripadGetCase', [token, index])) as PripadCaseView
}

/** Text nápovedy zo servera; hintNo je 1..hintCount. */
export async function getPripadHint(token: string, index: number, hintNo: number): Promise<string> {
  const res = (await callGameApi('pripadHint', [token, index, hintNo])) as { text: string }
  return res.text
}

export async function judgePripad(
  token: string,
  index: number,
  choice: PripadChoice,
): Promise<PripadJudgeResult> {
  return (await callGameApi('pripadJudge', [token, index, choice])) as PripadJudgeResult
}

/** Výsledok Expert akcie zo servera (konfrontácie, kód skladu,
 *  laboratórium, telefón, doplňujúce odpovede). Správne odpovede
 *  aj kód skladu žijú len na serveri, nie v klientskom bundle. */
export type PripadExpertResult = { ok: boolean; text: string; clip?: string }

export async function expertPripadAction(
  token: string,
  action: 'followup' | 'confront' | 'code' | 'lab' | 'phone',
  a?: string | number,
  b?: number,
  caseIndex?: number,
): Promise<PripadExpertResult> {
  return (await callGameApi('pripadExpertAction', [token, action, a, b, caseIndex])) as PripadExpertResult
}

/** Miestnosť Prípadu večera (31. 12. 2026): hostiteľ po PIN-e
 *  vytvorí kód, partia sa pripojí kódom a menom bez PIN-u a
 *  vyšetrovanie sa všetkým synchronizuje cez snapshot. */
export type PripadRoomSession = {
  code: string
  playerToken: string
  playerId: string
  name: string
  isHost: boolean
}

export type PripadRoomView = {
  code: string
  status: string
  me: { id: string; name: string; isHost: boolean }
  players: { id: string; name: string; isHost: boolean }[]
  version: number
  snapshot: Record<string, unknown> | null
}

/** Auth reťazec hosťa pre akcie prípadu — platí len pre prípad,
 *  ktorý miestnosť práve hrá. */
export function pripadRoomAuth(session: PripadRoomSession): string {
  return `room:${session.code}:${session.playerToken}`
}

export async function pripadRoomInfo(code: string): Promise<boolean> {
  const res = (await callGameApi('pripadRoomInfo', [code])) as { isPripad: boolean }
  return res.isPripad === true
}

export async function createPripadRoom(
  token: string,
  name: string,
  testMode: boolean,
): Promise<PripadRoomSession> {
  return (await callGameApi('pripadCreateRoom', [token, name, testMode])) as PripadRoomSession
}

export async function joinPripadRoom(
  code: string,
  name: string,
  testMode: boolean,
): Promise<PripadRoomSession> {
  return (await callGameApi('pripadJoinRoom', [code, name, testMode])) as PripadRoomSession
}

export async function getPripadRoomState(session: PripadRoomSession): Promise<PripadRoomView> {
  return (await callGameApi('pripadRoomState', [session.code, session.playerToken])) as PripadRoomView
}

export async function syncPripadRoom(
  session: PripadRoomSession,
  version: number,
  snapshot: Record<string, unknown> | null,
): Promise<{ version: number; accepted: boolean }> {
  return (await callGameApi('pripadRoomSync', [
    session.code,
    session.playerToken,
    version,
    snapshot,
  ])) as { version: number; accepted: boolean }
}

export async function leavePripadRoom(session: PripadRoomSession): Promise<void> {
  await callGameApi('pripadLeaveRoom', [session.code, session.playerToken])
}
