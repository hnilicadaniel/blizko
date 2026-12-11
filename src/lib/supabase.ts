import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  console.warn(
    'Blizko: chýba VITE_SUPABASE_URL alebo VITE_SUPABASE_ANON_KEY. Skopíruj .env.example do .env a doplň hodnoty.',
  )
}

export const supabase = createClient(url ?? '', anonKey ?? '')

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

export interface Game {
  id: string
  code: string
  status: GameStatus
  mode: GameMode
  host_player_id: string | null
  duration_seconds: number | null
  ends_at: string | null
  round: number
  /** Cieľové skóre režimu Hádaj slovo (null = bez cieľa); klasika ignoruje. */
  target_score: number | null
  created_at: string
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
}

export interface Player {
  id: string
  game_id: string
  name: string
  token: string
  is_host: boolean
  is_bot: boolean
  active: boolean
  total_points: number
  /** Body aktuálneho kola v klasickom režime (návrh č. 8, migrácia 0010).
   *  Chýba, kým nie je migrácia aplikovaná — vtedy sa body kola počítajú z misií. */
  score?: number
  created_at: string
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

/** 4-písmenový kód hry (bez ľahko zameniteľných písmen). */
export function generateGameCode(): string {
  const letters = 'ABCDEFGHJKMNPQRSTUVXYZ'
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += letters[Math.floor(Math.random() * letters.length)]
  }
  return code
}

/** Token session hráča, uložený lokálne v zariadení. */
export function generateToken(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export const REACTION_EMOJIS = ['😂', '🤣', '🔥', '👏', '🎉', '😲', '❤️', '👍', '🙈', '🍺'] as const
