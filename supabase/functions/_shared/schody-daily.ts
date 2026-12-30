// Slovné schody — serverová relácia dennej úlohy proti podvodu
// v dennom rebríčku (26. 12. 2026).
//
// Predtým klient posielal len kroky/nápovedy/sekundy a server im
// veril (šlo nafúknuť body falošným submitom). Teraz:
//  - startSchodyDaily(name) vydá HMAC podpísaný token (kľúč zo
//    serverového secretu) s dňom (Europe/Bratislava), rebríkom dňa
//    (server počíta rovnako ako klient dailyLadder), časom vydania
//    a hints=0,
//  - schodyDailyHint(token, currentWord) vráti ďalšie slovo na
//    najkratšej ceste + nový token s hints+1 (čas vydania ostáva
//    pôvodný, nápoveda nereštartuje hodiny),
//  - submitSchodyDailyResult (game-core) vyžaduje token + celú
//    cestu a body/čas/hints berie len z tokenu a overenej cesty.
// Bez tokenu (offline) hra beží ďalej, len bez zápisu do rebríčka.
// deno-lint-ignore-file no-explicit-any
import { DICT_WORDS, LADDERS } from './data/slovneSchody.ts'
import { envGet } from './env.ts'

export interface SchodyDailyPayload {
  v: 1
  name: string
  /** Deň dennej úlohy YYYY-MM-DD (Europe/Bratislava). */
  day: string
  start: string
  goal: string
  length: number
  /** Čas vydania tokenu (ms) — z neho sa počíta čas v rebríčku. */
  iat: number
  hints: number
}

export interface SchodyDailySession {
  token: string
  day: string
  start: string
  goal: string
  length: number
}

const MAX_HINTS = 50
const MAX_STEPS = 200

const DICT_SET: Set<string> = new Set(DICT_WORDS.split(' '))


/**
 * Podpisový kľúč: prednostne vlastný secret SCHODY_DAILY_SECRET,
 * inak všeobecný serverový podpisový secret (Cloudflare), inak
 * serverový (service) kľúč Supabase. Nikdy sa neposiela klientovi.
 * Bez kľúča sa token nevydá a submit neprejde (fail closed).
 * (Na Cloudflare SCHODY_DAILY_SECRET chýbal a denná úloha preto
 * nevydávala token — opravené 30. 12. 2026.)
 */
function signingSecret(): string {
  const own = envGet('SCHODY_DAILY_SECRET').trim()
  if (own) return own
  const service = envGet('SERVICE_SIGNING_SECRET').trim()
  if (service) return service
  const session = envGet('SESSION_SIGNING_SECRET').trim()
  if (session) return session
  const legacy = envGet('SUPABASE_SERVICE_ROLE_KEY').trim()
  if (legacy) return legacy
  const raw = envGet('SUPABASE_SECRET_KEYS').trim()
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      const values: unknown[] = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object'
          ? Object.values(parsed)
          : [parsed]
      for (const v of values) if (typeof v === 'string' && v) return v
    } catch {
      if (raw.startsWith('sb_secret_')) return raw
    }
  }
  return ''
}

/** Dnešný dátum v Europe/Bratislava ako YYYY-MM-DD. */
export function schodyBratislavaDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bratislava',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

function shiftDay(day: string, deltaDays: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10)
}

/**
 * Rebrík dňa — presne rovnaký výpočet ako klient dailyLadder
 * (src/lib/slovneSchody.ts), len z kalendárneho dňa, nie z lokálneho
 * času telefónu: dĺžka rotuje 3/4/5, stredná obtiažnosť.
 */
export function schodyDailyLadderForDay(day: string): {
  start: string
  goal: string
  length: 3 | 4 | 5
} {
  const [y, m, d] = day.split('-').map(Number)
  const dayNum = Math.floor(Date.UTC(y, m - 1, d) / 86400000)
  const length = [3, 4, 5][((dayNum % 3) + 3) % 3] as 3 | 4 | 5
  const pool = LADDERS[String(length)].stredne
  const cycle = Math.floor(dayNum / 3)
  const idx = (((cycle * 17 + length) % pool.length) + pool.length) % pool.length
  const ladder = pool[idx]
  return { start: ladder.start, goal: ladder.goal, length }
}

/**
 * Token platí pre dnešok; včerajší sa ešte prijme (úloha začatá
 * pred polnocou, dokončená po nej — zapíše sa do dňa tokenu).
 */
export function schodyDailyDayAcceptable(day: string, now = new Date()): boolean {
  const today = schodyBratislavaDay(now)
  return day === today || day === shiftDay(today, -1)
}

// --- HMAC token: base64url(JSON).base64url(HMAC-SHA256) ---

function b64urlEncode(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function b64urlDecode(s: string): Uint8Array | null {
  try {
    const b64 = s.replaceAll('-', '+').replaceAll('_', '/')
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data))
  return b64urlEncode(new Uint8Array(sig))
}

function sameString(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  return diff === 0
}

async function signPayload(payload: SchodyDailyPayload): Promise<string | null> {
  const secret = signingSecret()
  if (!secret) return null
  const body = b64urlEncode(new TextEncoder().encode(JSON.stringify(payload)))
  return `${body}.${await hmac(secret, `blizko-schody-daily:${body}`)}`
}

/** Overí podpis aj tvar tokenu; neplatný/falošný/starý formát → null. */
export async function verifySchodyDailyToken(
  token: unknown,
): Promise<SchodyDailyPayload | null> {
  try {
    if (typeof token !== 'string' || token.length > 2000) return null
    const dot = token.lastIndexOf('.')
    if (dot <= 0) return null
    const body = token.slice(0, dot)
    const sig = token.slice(dot + 1)
    const secret = signingSecret()
    if (!secret || !sig) return null
    if (!sameString(sig, await hmac(secret, `blizko-schody-daily:${body}`))) return null
    const bytes = b64urlDecode(body)
    if (!bytes) return null
    const p = JSON.parse(new TextDecoder().decode(bytes)) as Partial<SchodyDailyPayload>
    if (
      p.v !== 1 ||
      typeof p.name !== 'string' ||
      p.name.trim().length < 2 ||
      p.name.trim().length > 20 ||
      typeof p.day !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(p.day) ||
      typeof p.start !== 'string' ||
      typeof p.goal !== 'string' ||
      typeof p.length !== 'number' ||
      typeof p.iat !== 'number' ||
      !Number.isFinite(p.iat) ||
      typeof p.hints !== 'number' ||
      !Number.isInteger(p.hints) ||
      p.hints < 0 ||
      p.hints > MAX_HINTS
    ) {
      return null
    }
    // Rebrík v tokene musí byť presne rebrík daného dňa.
    const ladder = schodyDailyLadderForDay(p.day)
    if (p.start !== ladder.start || p.goal !== ladder.goal || p.length !== ladder.length) {
      return null
    }
    return p as SchodyDailyPayload
  } catch {
    return null
  }
}

/**
 * Štart dennej úlohy: vydá podpísaný token pre dnešný rebrík.
 * Testovací režim / meno „Zz…“ / neplatné meno / chýbajúci secret
 * → null (klient hrá ďalej bez rebríčka).
 */
export async function startSchodyDaily(
  name: string,
  testMode?: boolean,
): Promise<SchodyDailySession | null> {
  const clean = String(name ?? '').trim().replace(/\s+/g, ' ')
  if (testMode === true || clean.length < 2 || clean.length > 20 || /^zz/i.test(clean)) {
    return null
  }
  const day = schodyBratislavaDay()
  const ladder = schodyDailyLadderForDay(day)
  const payload: SchodyDailyPayload = {
    v: 1,
    name: clean,
    day,
    start: ladder.start,
    goal: ladder.goal,
    length: ladder.length,
    iat: Date.now(),
    hints: 0,
  }
  const token = await signPayload(payload)
  if (!token) return null
  return { token, day, start: ladder.start, goal: ladder.goal, length: ladder.length }
}

// --- Graf susedov (slová líšiace sa v jednom písmene), ako klient ---

const graphCache = new Map<number, Map<string, string[]>>()

function neighborsOf(word: string): string[] {
  const len = word.length
  let g = graphCache.get(len)
  if (!g) {
    g = new Map<string, string[]>()
    const byPattern = new Map<string, string[]>()
    for (const w of DICT_SET) {
      if (w.length !== len) continue
      for (let i = 0; i < len; i++) {
        const key = `${i}:${w.slice(0, i)}_${w.slice(i + 1)}`
        const arr = byPattern.get(key)
        if (arr) arr.push(w)
        else byPattern.set(key, [w])
      }
    }
    for (const w of DICT_SET) {
      if (w.length !== len) continue
      const set = new Set<string>()
      for (let i = 0; i < len; i++) {
        const key = `${i}:${w.slice(0, i)}_${w.slice(i + 1)}`
        for (const c of byPattern.get(key) ?? []) if (c !== w) set.add(c)
      }
      g.set(w, [...set].sort())
    }
    graphCache.set(len, g)
  }
  return g.get(word) ?? []
}

/** Ďalšie slovo na najkratšej ceste z `from` do `to`, alebo null. */
function hintNextWord(from: string, to: string): string | null {
  if (from === to) return null
  const prev = new Map<string, string | null>([[from, null]])
  const queue: string[] = [from]
  for (let qi = 0; qi < queue.length; qi++) {
    const cur = queue[qi]
    for (const nb of neighborsOf(cur)) {
      if (prev.has(nb)) continue
      prev.set(nb, cur)
      if (nb === to) {
        let node = to
        while (prev.get(node) !== from) {
          const p = prev.get(node)
          if (p == null) return null
          node = p
        }
        return node
      }
      queue.push(nb)
    }
  }
  return null
}

/**
 * Nápoveda v dennej úlohe: overí token, vráti ďalšie slovo a nový
 * token s hints+1 (pôvodný iat ostáva). Neplatný token / slovo mimo
 * slovníka / cieľ už dosiahnutý / nedosiahnuteľný → null bez
 * navýšenia hints.
 */
export async function schodyDailyHint(
  token: unknown,
  currentWord: unknown,
): Promise<{ word: string; token: string; hints: number } | null> {
  const payload = await verifySchodyDailyToken(token)
  if (!payload || !schodyDailyDayAcceptable(payload.day)) return null
  if (payload.hints >= MAX_HINTS) return null
  const cur = String(currentWord ?? '').trim().toLowerCase()
  if (cur.length !== payload.length || !DICT_SET.has(cur) || cur === payload.goal) {
    return null
  }
  const word = hintNextWord(cur, payload.goal)
  if (!word) return null
  const next: SchodyDailyPayload = { ...payload, hints: payload.hints + 1 }
  const nextToken = await signPayload(next)
  if (!nextToken) return null
  return { word, token: nextToken, hints: next.hints }
}

/**
 * Overí celú cestu hráča: štart z tokenu, každé slovo v slovníku,
 * každý krok presne 1 písmeno, bez opakovaní. completed len keď
 * cesta končí v cieli tokenu; nedokončená platná cesta má 0 bodov.
 */
export function validateSchodyDailyPath(
  payload: SchodyDailyPayload,
  path: unknown,
): { completed: boolean; steps: number } | null {
  if (!Array.isArray(path) || path.length < 1 || path.length > MAX_STEPS + 1) return null
  const words: string[] = []
  for (const w of path) {
    if (typeof w !== 'string') return null
    const word = w.trim().toLowerCase()
    if (word.length !== payload.length || !DICT_SET.has(word)) return null
    words.push(word)
  }
  if (words[0] !== payload.start) return null
  if (new Set(words).size !== words.length) return null
  for (let i = 1; i < words.length; i++) {
    let diff = 0
    for (let j = 0; j < payload.length; j++) if (words[i - 1][j] !== words[i][j]) diff++
    if (diff !== 1) return null
  }
  return { completed: words[words.length - 1] === payload.goal, steps: words.length - 1 }
}

/** Body dennej úlohy: 100 − 5 za krok − 10 za nápovedu, min. 10. */
export function schodyDailyPoints(steps: number, hints: number, completed: boolean): number {
  return completed ? Math.max(10, 100 - steps * 5 - hints * 10) : 0
}
