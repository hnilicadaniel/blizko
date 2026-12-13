// Kresliteľné slová pre režim 🎨 Čmáranica (11. 12. 2026).
// Odvodené z kategorizovanej knižnice Chameleóna (chameleonWords.ts):
// konkrétne podkategórie okrem osôb (povolanie, športovec, umelec…)
// (konkrétne povolania/postavy sa kreslia aj hádajú ťažko) a slová bez
// kategórie tiež. Spolu 2254 slov (2764 kategorizovaných − 510 osôb;
// po audite 13. 12. 2026, pôvodný komentár uvádzal o 1 viac).
import { CHAMELEON_WORDS, chameleonCategoryParent, type ChameleonCategory } from './chameleonWords.ts'

export type KresliCategory = ChameleonCategory

export interface KresliWord {
  word: string
  category: KresliCategory
}

export const KRESLI_WORDS: KresliWord[] = CHAMELEON_WORDS.filter(
  (w): w is KresliWord => chameleonCategoryParent(w.category) !== 'osoba',
)

/** Náročnosť kreslenia 1–3 (body za slovo): dĺžka + kategória.
 *  Miesto je o stupeň ťažšie (hrad áno, „križovatka" ťažšie). */
export function kresliWordDifficulty(w: KresliWord): 1 | 2 | 3 {
  const len = [...w.word].length
  let d = len <= 5 ? 1 : len <= 8 ? 2 : 3
  if (chameleonCategoryParent(w.category) === 'miesto') d = Math.min(3, d + 1)
  return d as 1 | 2 | 3
}
