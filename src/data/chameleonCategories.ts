// Kategórie a labely Chameleóna pre klienta (26. 12. 2026).
// Samotná banka slov žije len na serveri v
// supabase/functions/_shared/data/chameleonWords.ts — klient ju nesmie
// obsahovať, inak si hráč tajné slovo nájde v bundle. Tu sú len
// kategórie/labely, ktoré UI potrebuje na výber a zobrazenie.
// Rovnako kresliWords (Čmáranica) je len serverová kópia.

export type ChameleonParentCategory = 'zviera' | 'vec' | 'jedlo' | 'miesto' | 'osoba'

export type ChameleonCategory =
  | 'cicavec'
  | 'vtak'
  | 'ryba'
  | 'hmyz'
  | 'plaz'
  | 'hlavne-jedlo'
  | 'ovocie'
  | 'zelenina'
  | 'sladkost'
  | 'napoj'
  | 'pecivo'
  | 'syr-mliecne'
  | 'maso'
  | 'ingrediencia'
  | 'mesto-stavba'
  | 'priroda'
  | 'podnik'
  | 'domov'
  | 'historicke'
  | 'dopravne-miesto'
  | 'institucia'
  | 'povolanie'
  | 'sportovec'
  | 'umelec'
  | 'rozpravkova'
  | 'rodina'
  | 'vladca'
  | 'duchovny'
  | 'zdravotnik'
  | 'remeselnik'
  | 'domacnost'
  | 'dopravny'
  | 'hudobny'
  | 'oblecenie'
  | 'elektronika'
  | 'nastroj'
  | 'sportova-vec'
  | 'dokument'
  | 'kozmetika'
  | 'kuchyna'

export const CHAMELEON_CATEGORIES: ChameleonCategory[] = [
  'cicavec',
  'vtak',
  'ryba',
  'hmyz',
  'plaz',
  'hlavne-jedlo',
  'ovocie',
  'zelenina',
  'sladkost',
  'napoj',
  'pecivo',
  'syr-mliecne',
  'maso',
  'ingrediencia',
  'mesto-stavba',
  'priroda',
  'podnik',
  'domov',
  'historicke',
  'dopravne-miesto',
  'institucia',
  'povolanie',
  'sportovec',
  'umelec',
  'rozpravkova',
  'rodina',
  'vladca',
  'duchovny',
  'zdravotnik',
  'remeselnik',
  'domacnost',
  'dopravny',
  'hudobny',
  'oblecenie',
  'elektronika',
  'nastroj',
  'sportova-vec',
  'dokument',
  'kozmetika',
  'kuchyna',
]

export const CHAMELEON_CATEGORY_PARENT: Record<ChameleonCategory, ChameleonParentCategory> = {
  'cicavec': 'zviera',
  'vtak': 'zviera',
  'ryba': 'zviera',
  'hmyz': 'zviera',
  'plaz': 'zviera',
  'hlavne-jedlo': 'jedlo',
  'ovocie': 'jedlo',
  'zelenina': 'jedlo',
  'sladkost': 'jedlo',
  'napoj': 'jedlo',
  'pecivo': 'jedlo',
  'syr-mliecne': 'jedlo',
  'maso': 'jedlo',
  'ingrediencia': 'jedlo',
  'mesto-stavba': 'miesto',
  'priroda': 'miesto',
  'podnik': 'miesto',
  'domov': 'miesto',
  'historicke': 'miesto',
  'dopravne-miesto': 'miesto',
  'institucia': 'miesto',
  'povolanie': 'osoba',
  'sportovec': 'osoba',
  'umelec': 'osoba',
  'rozpravkova': 'osoba',
  'rodina': 'osoba',
  'vladca': 'osoba',
  'duchovny': 'osoba',
  'zdravotnik': 'osoba',
  'remeselnik': 'osoba',
  'domacnost': 'vec',
  'dopravny': 'vec',
  'hudobny': 'vec',
  'oblecenie': 'vec',
  'elektronika': 'vec',
  'nastroj': 'vec',
  'sportova-vec': 'vec',
  'dokument': 'vec',
  'kozmetika': 'vec',
  'kuchyna': 'vec',
}

export function chameleonCategoryParent(category: string): ChameleonParentCategory | null {
  if (category in CHAMELEON_CATEGORY_PARENT)
    return CHAMELEON_CATEGORY_PARENT[category as ChameleonCategory]
  // Staré vlastné slová v DB môžu mať ešte všeobecnú kategóriu.
  if (['zviera', 'vec', 'jedlo', 'miesto', 'osoba'].includes(category))
    return category as ChameleonParentCategory
  return null
}

export const CHAMELEON_CATEGORY_LABELS: Record<ChameleonCategory, string> = {
  'cicavec': '🐾 Cicavec',
  'vtak': '🐦 Vták',
  'ryba': '🐟 Ryba a vodný živočích',
  'hmyz': '🐜 Hmyz a drobný živočích',
  'plaz': '🦎 Plaz, obojživelník a bájne zviera',
  'hlavne-jedlo': '🍽️ Hlavné jedlo',
  'ovocie': '🍎 Ovocie',
  'zelenina': '🥕 Zelenina a huby',
  'sladkost': '🍰 Sladkosť a snack',
  'napoj': '🥤 Nápoj',
  'pecivo': '🥐 Pečivo',
  'syr-mliecne': '🧀 Syr a mliečne',
  'maso': '🥩 Mäso a údeniny',
  'ingrediencia': '🧂 Ingrediencia a korenie',
  'mesto-stavba': '🏙️ Mesto a stavba',
  'priroda': '🌲 Príroda',
  'podnik': '🏪 Podnik a obchod',
  'domov': '🏠 Domov a izba',
  'historicke': '🏰 Historické a posvätné miesto',
  'dopravne-miesto': '🚏 Miesto dopravy a cesty',
  'institucia': '🏛️ Inštitúcia a verejná budova',
  'povolanie': '💼 Povolanie',
  'sportovec': '🏅 Športovec',
  'umelec': '🎭 Umelec, herec a tvorca',
  'rozpravkova': '✨ Rozprávková a nadprirodzená bytosť',
  'rodina': '👨‍👩‍👧 Rodina a vzťahy',
  'vladca': '👑 Vládca, titul a hodnosť',
  'duchovny': '⛪ Duchovný',
  'zdravotnik': '🩺 Lekár a zdravotník',
  'remeselnik': '🔨 Remeselník',
  'domacnost': '🛋️ Domácnosť a nábytok',
  'dopravny': '🚗 Dopravný prostriedok',
  'hudobny': '🎸 Hudobný nástroj',
  'oblecenie': '👕 Oblečenie a doplnok',
  'elektronika': '📱 Elektronika a spotrebič',
  'nastroj': '🔧 Nástroj a náradie',
  'sportova-vec': '⚽ Športová a dopravná vec',
  'dokument': '📄 Dokument a tlačovina',
  'kozmetika': '💄 Kozmetika a hygiena',
  'kuchyna': '🍳 Kuchynská vec',
  // Staré všeobecné kategórie (vlastné slová uložené pred 13. 12. 2026).
  zviera: '🐾 Zviera',
  vec: '🧰 Vec',
  jedlo: '🍽️ Jedlo',
  miesto: '📍 Miesto',
  osoba: '🧑 Osoba',
} as Record<ChameleonCategory, string>

export interface ChameleonWord {
  word: string
  category: ChameleonCategory
}
