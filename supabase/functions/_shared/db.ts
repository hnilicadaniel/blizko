// Serverová strana ?BLIZKO! — typy DB riadkov a DB klient.
// Beží LEN na serveri (Supabase Edge Function / Cloudflare Pages
// Functions), nikdy v prehliadači. Jediná cesta k dátam vedie cez
// game-api, ktorá overí token hráča a vráti len redigovaný pohľad.
// Presun na Cloudflare (29. 12. 2026): ak je v prostredí D1 binding
// DB, použije sa D1 klient (cloudflare/d1-client.ts) s rovnakým
// query-builder API ako supabase-js; inak pôvodný Supabase klient.
// deno-lint-ignore-file no-explicit-any
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { envBinding, envGet } from './env.ts'
import { createD1Client } from '../../../cloudflare/d1-client.ts'

/** Serverový kľúč Supabase (len Supabase režim / podpisové fallbacky). */
export function resolveServiceKey(): string {
  const legacy = envGet('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy.startsWith('eyJ')) return legacy
  const raw = envGet('SUPABASE_SECRET_KEYS')
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      const values: unknown[] = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object'
          ? Object.values(parsed)
          : [parsed]
      for (const v of values) {
        if (typeof v === 'string' && v.startsWith('sb_secret_')) return v
      }
      for (const v of values) {
        if (typeof v === 'string' && v) return v
      }
    } catch (e) {
      console.error('SUPABASE_SECRET_KEYS sa nedá parsovať:', e)
      if (raw.startsWith('sb_secret_')) return raw
    }
  }
  return envGet('SUPABASE_SERVICE_ROLE_KEY')
}

export const SERVICE_ROLE_KEY = resolveServiceKey()

let cachedClient: any = null
let cachedBinding: unknown = null

function resolveClient(): any {
  const binding = envBinding('DB')
  if (binding) {
    if (cachedBinding !== binding) {
      cachedBinding = binding
      cachedClient = createD1Client(binding)
    }
    return cachedClient
  }
  if (!cachedClient || cachedBinding) {
    cachedBinding = null
    const url = envGet('SUPABASE_URL')
    if (!url || !SERVICE_ROLE_KEY) {
      console.error('game-api: chýba DB binding aj Supabase konfigurácia')
    }
    cachedClient = createClient(url, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return cachedClient
}

/** DB klient s supabase-js API; backend sa vyberá pri prvom použití
 *  podľa prostredia (D1 binding na Cloudflare, inak Supabase). */
export const supabase: any = new Proxy({}, {
  get(_target, prop) {
    const client = resolveClient()
    const value = client[prop]
    return typeof value === 'function' ? value.bind(client) : value
  },
})

export type GameStatus = 'lobby' | 'playing' | 'finished'

/** Herný režim: 'classic' = tajné úlohy, 'guess' = Hádaj slovo,
 *  'chameleon' = Chameleón, 'kresli' = Čmáranica, 'hadajkto' = Hádaj kto. */
export type GameMode =
  | 'classic'
  | 'guess'
  | 'chameleon'
  | 'kresli'
  | 'hadajkto'
  | 'asociacie'
  | 'neprezrad'
  | 'kviz'
  | 'pesnicka'
  | 'obrazok'

export interface Game {
  id: string
  code: string
  status: GameStatus
  mode: GameMode
  host_player_id: string | null
  duration_seconds: number | null
  ends_at: string | null
  /** Hra začne až po intre (migrácia 0026); pred ňou undefined. */
  intro_until?: string | null
  round: number
  /** Cieľové skóre režimu Hádaj slovo (null = bez cieľa); klasika ignoruje. */
  target_score: number | null
  created_at: string
  /** Testovacia hra (?test=1, migrácia 0024) — neráta sa do denného
   *  rebríčka. Pred migráciou stĺpec neexistuje (undefined). */
  is_test?: boolean
  /** Zvyšok časomiery pri pozastavení hry pod minimom hráčov
   *  (migrácia 0022); null = časomiera beží / hra nie je pozastavená.
   *  Pred migráciou stĺpec neexistuje — kód s tým počíta. */
  paused_remaining_ms?: number | null
  /** Stav rozstrelu pri remíze (JSONB, migrácia 0009). null = žiadny rozstrel.
   *  Tvar: TiebreakState z game.ts. Pred migráciou stĺpec v DB neexistuje
   *  a select('*') ho nevráti — kód s tým počíta (undefined → null). */
  tiebreak_state: unknown
  /** Stav chameleónovej hry (JSONB, migrácia 0012). null = žiadny chameleón.
   *  Tvar: ChameleonState z game.ts. Pred migráciou stĺpec v DB neexistuje
   *  a select('*') ho nevráti — kód s tým počíta (undefined → null). */
  chameleon_state: unknown
  /** Stav hry Čmáranica (JSONB, migrácia 0013). null = žiadna Čmáranica.
   *  Tvar: KresliState z game.ts. Pred migráciou stĺpec v DB neexistuje
   *  a select('*') ho nevráti — kód s tým počíta (undefined → null). */
  kresli_state: unknown
  /** Stav hry Hádaj kto (JSONB, migrácia 0014). null = žiadne Hádaj kto.
   *  Tvar: HadajKtoState z game.ts. Pred migráciou stĺpec v DB neexistuje
   *  a select('*') ho nevráti — kód s tým počíta (undefined → null). */
  hadajkto_state: unknown
  /** Stav hry Asociácie (JSONB, migrácia 0015). null = žiadne Asociácie. */
  asociacie_state: unknown
  /** Stav hry Neprezraď! (JSONB, migrácia 0015). null = žiadne Neprezraď!. */
  neprezrad_state: unknown
  /** Stav hry Krčmový kvíz (JSONB, migrácia 0015). null = žiadny kvíz. */
  kviz_state: unknown
  /** Stav hry Hádaj pesničku (JSONB, migrácia 0021). null = žiadna pesnička. */
  pesnicka_state: unknown
  /** Stav hry Čo je to? (JSONB, migrácia 0025). null = žiadny obrázok. */
  obrazok_state: unknown
}

export interface Player {
  id: string
  game_id: string
  name: string
  /** SHA-256 hash session tokenu (migrácia 0018); plaintext token server neukladá. */
  token_hash: string | null
  is_host: boolean
  is_bot: boolean
  active: boolean
  total_points: number
  /** Body aktuálneho kola v klasickom režime (návrh č. 8, migrácia 0010).
   *  Chýba, kým nie je migrácia aplikovaná — vtedy sa body kola počítajú z misií. */
  score?: number
  created_at: string
  /** Posledná aktivita telefónu hráča (heartbeat z getState, migrácia
   *  0022) — rejoinGame podľa nej odmietne prevzatie aktívneho hráča.
   *  Pred migráciou stĺpec neexistuje — kód s tým počíta. */
  last_seen_at?: string | null
}

export type MissionKind = 'word' | 'action'
export type MissionStatus = 'active' | 'pending' | 'done' | 'given_up' | 'swapped'

export interface Mission {
  id: string
  game_id: string
  hunter_id: string
  target_id: string
  kind: MissionKind
  template: string
  word: string | null
  difficulty: 'lahka' | 'stredna' | 'tazka' | null
  status: MissionStatus
  round: number
  completed_at: string | null
  created_at: string
}

export interface Reaction {
  id: string
  mission_id: string
  player_id: string
  emoji: string
  created_at: string
}

export interface CustomWord {
  id: string
  game_id: string
  word: string
  added_by: string | null
  /** Kategória slova (migrácia 0012) — povinná pri pridávaní v Chameleónovi. */
  category?: string | null
  created_at: string
}

/** Stav hádania jedného slova v režime Hádaj slovo (tabuľka guess_state). */
export type GuessStatus = 'guessing' | 'judging' | 'done'

export interface GuessState {
  id: string
  game_id: string
  describer_id: string
  word: string
  word_no: number
  round: number
  status: GuessStatus
  buzzed_by: string | null
  eliminated: string[]
  /** Opisujúci už raz vymenil toto slovo (max. 1× za slovo). */
  swapped: boolean
  /** Poradie otázok: id hádajúcich v náhodnom poradí (bez opisujúceho). */
  question_order: string[]
  /** Index do question_order — kto je na rade s otázkou. */
  question_idx: number
  /** Počítadlo opisovaní na hráča v rámci hry (spravodlivá rotácia, prvok E).
   *  Chýba, kým nie je aplikovaná migrácia 0008. */
  describer_counts?: Record<string, number> | null
  /** Séria 🔥: id hráča -> počet slov uhádnutých po sebe bez prerušenia
   *  (nesprávne hádanie sériu vynuluje). Chýba, kým nie je aplikovaná
   *  migrácia 0011 — vtedy sa séria nezobrazuje. */
  streaks?: Record<string, number> | null
  created_at: string
}


export const REACTION_EMOJIS = ['😂', '🤣', '🔥', '👏', '🎉', '😲', '❤️', '👍', '🙈', '🍺'] as const

/**
 * 6-znakový kód hry (bez ľahko zameniteľných písmen), kryptograficky
 * náhodný. Rejection sampling: bajty od najväčšieho násobku dĺžky
 * abecedy sa zahodia, aby modulo nevytváralo skreslenie (prvé písmená
 * by inak boli pravdepodobnejšie a kód ľahšie hádnuteľný).
 * Staré 4-znakové kódy bežiacich hier ostávajú platné — prijíma ich
 * isValidGameCode aj klient (4–6 znakov).
 */
export function generateGameCode(): string {
  const letters = 'ABCDEFGHJKMNPQRSTUVXYZ'
  const limit = Math.floor(256 / letters.length) * letters.length
  let code = ''
  while (code.length < 6) {
    const buf = new Uint8Array(12)
    crypto.getRandomValues(buf)
    for (const b of buf) {
      if (b >= limit) continue
      code += letters[b % letters.length]
      if (code.length === 6) break
    }
  }
  return code
}

/** Tvar kódu hry/večera: nové 6-znakové aj staré 4-znakové (aj 5). */
export function isValidGameCode(code: unknown): code is string {
  return typeof code === 'string' && /^[A-Z0-9]{4,6}$/.test(code.trim().toUpperCase())
}

/** Nový session token hráča: 32 náhodných bajtov (base64url). V DB sa ukladá len jeho SHA-256 hash. */
export function generateToken(): string {
  const buf = new Uint8Array(32)
  crypto.getRandomValues(buf)
  let bin = ''
  buf.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** SHA-256 hash tokenu (hex) — rovnaký výpočet ako migrácia 0018 v SQL. */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
