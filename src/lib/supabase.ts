import { createClient } from '@supabase/supabase-js'

// Klientsky Supabase klient slúži už len na:
//  - volanie Edge Function game-api (herná logika beží na serveri),
//  - Realtime Broadcast (ping 'changed' bez dát + ťahy Čmáranice).
// Priamy prístup k herným tabuľkám klient nemá — anon politiky a granty
// ruší migrácia 0019, takže tajné dáta sa do telefónu nedostanú.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  console.warn(
    'Blizko: chýba VITE_SUPABASE_URL alebo VITE_SUPABASE_ANON_KEY. Skopíruj .env.example do .env a doplň hodnoty.',
  )
}

export const supabase = createClient(url ?? '', anonKey ?? '')

/** Herný režim: 'classic' = tajné úlohy, 'guess' = Hádaj slovo,
 *  'chameleon' = Chameleón, 'kresli' = Čmáranica, 'hadajkto' = Hádaj kto,
 *  'asociacie' = Asociácie, 'neprezrad' = Neprezraď!, 'kviz' = Krčmový kvíz,
 *  'pesnicka' = Hádaj pesničku, 'obrazok' = Čo je to?. */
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
