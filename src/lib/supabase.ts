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

export interface Game {
  id: string
  code: string
  status: GameStatus
  host_player_id: string | null
  duration_seconds: number | null
  ends_at: string | null
  round: number
  created_at: string
  /** Stav rozstrelu pri remíze (JSONB, migrácia 0009). null = žiadny rozstrel.
   *  Tvar: TiebreakState z game.ts. Pred migráciou stĺpec v DB neexistuje
   *  a select('*') ho nevráti — kód s tým počíta (undefined → null). */
  tiebreak_state: unknown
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
