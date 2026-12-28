// Editor balíčkov Súboja mozgov — čistá logika bez DB a siete
// (28. 12. 2026). Úložisko a akcie sú v suboj.ts; tu je len to, čo sa
// dá otestovať samostatne: kategórie pevných balíčkov, kľúč prepisu
// (override), validácia otázky z editora, šablónová otázka nového
// vlastného balíčka a kontrola vyplnenosti pred hraním.
//
// Tvar otázky editora (Q) je rovnaký pre pevné aj vlastné balíčky:
// {type, category, question, options, correct, items, notes, fact,
// difficulty, artist, edited}. Uložená podoba (override / vlastný
// balíček) je tá istá bez `edited` — to sa dopočíta pri čítaní.

export type SubojEditorQType = 'klasicka' | 'obrazkova' | 'hudobna' | 'zoradovacka'

export interface SubojEditorStoredQuestion {
  type: SubojEditorQType
  category: string
  question: string
  /** Možnosti A–D; pri zoraďovačke prázdne pole. */
  options: string[]
  /** Index správnej možnosti 0–3; pri zoraďovačke -1. */
  correct: number
  /** Zoraďovačka: 4 položky v správnom poradí; inak prázdne pole. */
  items: string[]
  /** Zoraďovačka: poznámky k položkám (roky/hodnoty), ukážu sa pri odhalení. */
  notes: string[]
  fact: string
  difficulty: 1 | 2 | 3
  /** Len hudobná otázka; inak prázdny reťazec. */
  artist: string
}

export interface SubojEditorQuestion extends SubojEditorStoredQuestion {
  /** True, ak otázku moderátor prepísal oproti pôvodnému balíčku
   *  (pri vlastnom balíčku vždy false — tam je uložená podoba originál). */
  edited: boolean
}

export interface SubojEditorCustomPack {
  id: string
  label: string
  practice: SubojEditorStoredQuestion[]
  questions: SubojEditorStoredQuestion[]
}

export interface SubojEditorStore {
  blizkoSubojEditor: true
  version: number
  /** Prepisy pevných balíčkov, kľúč `${packId}:${practice?'p':'q'}:${index}`. */
  overrides: Record<string, SubojEditorStoredQuestion>
  customPacks: SubojEditorCustomPack[]
}

/** Kategória pevného balíčka podľa id; null = nie je pevný balíček. */
export function fixedPackCategory(packId: string): string | null {
  if (/^balikSK\d+$/.test(packId)) return 'Slovensko'
  if (/^balikV\d+$/.test(packId)) return 'Vianočné'
  if (/^balikO\d+$/.test(packId)) return 'Obrázkové'
  if (/^balikF\d+$/.test(packId)) return 'Filmy'
  if (/^balikM\d+$/.test(packId)) return 'Hudobné'
  if (/^balik\d+$/.test(packId)) return 'Všeobecné'
  return null
}

export function isCustomPackId(packId: unknown): boolean {
  return typeof packId === 'string' && /^vlastny-[a-z0-9]{4,24}$/.test(packId)
}

export function editorOverrideKey(packId: string, practice: boolean, index: number): string {
  return `${packId}:${practice ? 'p' : 'q'}:${index}`
}

// Značka nevyplnenej šablóny. Šablónová otázka tvarovo prejde
// validáciou (editor ju vie uložiť aj bez zmeny), ale balíček s ňou
// sa nedá hrať — generateSet to odmietne zrozumiteľnou chybou.
export const EDITOR_TEMPLATE_MARK = '— doplň'

export function editorTemplateQuestion(n: number): SubojEditorStoredQuestion {
  return {
    type: 'klasicka',
    category: 'Vlastný balíček',
    question: `Nevyplnená otázka ${n} ${EDITOR_TEMPLATE_MARK} text otázky`,
    options: [
      `Správna možnosť ${EDITOR_TEMPLATE_MARK}`,
      `Nesprávna možnosť 1 ${EDITOR_TEMPLATE_MARK}`,
      `Nesprávna možnosť 2 ${EDITOR_TEMPLATE_MARK}`,
      `Nesprávna možnosť 3 ${EDITOR_TEMPLATE_MARK}`,
    ],
    correct: 0,
    items: [],
    notes: [],
    fact: `Zaujímavosť ${EDITOR_TEMPLATE_MARK} text po odhalení`,
    difficulty: 2,
    artist: '',
  }
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function cleanList(value: unknown): string[] {
  return Array.isArray(value) ? value.map((v) => cleanText(v)) : []
}

// Dĺžkové limity sú zámerne nad maximami bánk (otázka 175, možnosť 62,
// zaujímavosť 164 znakov), aby sa nezmenená otázka z balíčka dala
// v editore vždy uložiť, ale záznam v DB nerástol bez hraníc.
export const EDITOR_LIMITS = {
  question: 400,
  option: 160,
  item: 160,
  note: 160,
  fact: 600,
  category: 80,
  artist: 160,
  label: 60,
} as const

/**
 * Overí a očistí otázku z editora. Vyhodí slovenskú chybu, ktorú
 * editor ukáže moderátorovi. `category` prázdna = doplní sa
 * 'Všeobecné' (volajúci pre pevný balíček predvyplní pôvodnú).
 */
export function cleanEditorQuestion(raw: unknown): SubojEditorStoredQuestion {
  const q = (raw ?? {}) as Record<string, unknown>
  const type = cleanText(q.type) as SubojEditorQType
  if (!['klasicka', 'obrazkova', 'hudobna', 'zoradovacka'].includes(type)) {
    throw new Error('Otázka má neznámy typ.')
  }
  const question = cleanText(q.question)
  if (question.length < 3) throw new Error('Otázka potrebuje text aspoň 3 znaky.')
  if (question.length > EDITOR_LIMITS.question) {
    throw new Error(`Text otázky je príliš dlhý (najviac ${EDITOR_LIMITS.question} znakov).`)
  }
  const category = cleanText(q.category) || 'Všeobecné'
  if (category.length > EDITOR_LIMITS.category) {
    throw new Error(`Kategória je príliš dlhá (najviac ${EDITOR_LIMITS.category} znakov).`)
  }
  const fact = cleanText(q.fact)
  if (!fact) throw new Error('Otázka potrebuje zaujímavosť po odhalení.')
  if (fact.length > EDITOR_LIMITS.fact) {
    throw new Error(`Zaujímavosť je príliš dlhá (najviac ${EDITOR_LIMITS.fact} znakov).`)
  }
  const difficulty = Math.round(Number(q.difficulty))
  if (difficulty !== 1 && difficulty !== 2 && difficulty !== 3) {
    throw new Error('Obtiažnosť musí byť 1, 2 alebo 3.')
  }
  const artist = cleanText(q.artist)
  if (artist.length > EDITOR_LIMITS.artist) {
    throw new Error(`Interpret je príliš dlhý (najviac ${EDITOR_LIMITS.artist} znakov).`)
  }
  if (type === 'zoradovacka') {
    const items = cleanList(q.items)
    if (items.length !== 4 || items.some((i) => !i)) {
      throw new Error('Zoraďovačka potrebuje všetky 4 položky v správnom poradí.')
    }
    if (items.some((i) => i.length > EDITOR_LIMITS.item)) {
      throw new Error(`Položka zoraďovačky je príliš dlhá (najviac ${EDITOR_LIMITS.item} znakov).`)
    }
    if (new Set(items.map((i) => i.toLowerCase())).size !== 4) {
      throw new Error('Položky zoraďovačky musia byť navzájom rôzne.')
    }
    const notesRaw = cleanList(q.notes)
    if (notesRaw.length > 4) throw new Error('Zoraďovačka môže mať najviac 4 poznámky.')
    if (notesRaw.some((n) => n.length > EDITOR_LIMITS.note)) {
      throw new Error(`Poznámka je príliš dlhá (najviac ${EDITOR_LIMITS.note} znakov).`)
    }
    const notes = [...notesRaw, '', '', '', ''].slice(0, 4)
    return {
      type, category, question, options: [], correct: -1,
      items, notes, fact, difficulty, artist: '',
    }
  }
  const options = cleanList(q.options)
  if (options.length !== 4 || options.some((o) => !o)) {
    throw new Error('Otázka potrebuje všetky 4 možnosti A–D.')
  }
  if (options.some((o) => o.length > EDITOR_LIMITS.option)) {
    throw new Error(`Možnosť je príliš dlhá (najviac ${EDITOR_LIMITS.option} znakov).`)
  }
  if (new Set(options.map((o) => o.toLowerCase())).size !== 4) {
    throw new Error('Možnosti A–D musia byť navzájom rôzne.')
  }
  const correct = Math.round(Number(q.correct))
  if (!(correct >= 0 && correct <= 3)) {
    throw new Error('Označ správnu možnosť A–D.')
  }
  if (type === 'hudobna' && !artist) {
    throw new Error('Hudobná otázka potrebuje interpreta.')
  }
  return {
    type, category, question, options, correct,
    items: [], notes: [], fact, difficulty,
    artist: type === 'hudobna' ? artist : '',
  }
}

/**
 * Tolerantná normalizácia uloženej otázky (čítanie z DB): poškodený
 * záznam vráti null, aby hra mohla fail-open hrať originál a editor
 * poškodený prepis ignoroval, namiesto pádu celého balíčka.
 */
export function normalizeStoredQuestion(raw: unknown): SubojEditorStoredQuestion | null {
  try {
    return cleanEditorQuestion(raw)
  } catch {
    return null
  }
}

export function emptyEditorStore(): SubojEditorStore {
  return { blizkoSubojEditor: true, version: 1, overrides: {}, customPacks: [] }
}

export function normalizeEditorStore(raw: unknown): SubojEditorStore {
  const base = emptyEditorStore()
  if (!raw || typeof raw !== 'object') return base
  const r = raw as Record<string, unknown>
  const overrides: Record<string, SubojEditorStoredQuestion> = {}
  if (r.overrides && typeof r.overrides === 'object') {
    for (const [key, value] of Object.entries(r.overrides as Record<string, unknown>)) {
      const q = normalizeStoredQuestion(value)
      if (q && /^[a-zA-Z0-9]+:[pq]:\d+$/.test(key)) overrides[key] = q
    }
  }
  const customPacks: SubojEditorCustomPack[] = []
  if (Array.isArray(r.customPacks)) {
    for (const item of r.customPacks) {
      const p = (item ?? {}) as Record<string, unknown>
      if (!isCustomPackId(p.id)) continue
      const norm = (list: unknown): SubojEditorStoredQuestion[] =>
        (Array.isArray(list) ? list : [])
          .map((q) => normalizeStoredQuestion(q))
          .filter((q): q is SubojEditorStoredQuestion => q !== null)
      customPacks.push({
        id: p.id as string,
        label: cleanText(p.label).slice(0, EDITOR_LIMITS.label) || 'Vlastný balíček',
        practice: norm(p.practice),
        questions: norm(p.questions),
      })
    }
  }
  return {
    blizkoSubojEditor: true,
    version: typeof r.version === 'number' && r.version >= 1 ? Math.round(r.version) : 1,
    overrides,
    customPacks,
  }
}

/** Otázka je ešte šablóna / neúplná, takže sa balíček nedá hrať. */
export function editorQuestionUnfilled(q: SubojEditorStoredQuestion): boolean {
  const texts = [q.question, q.fact, ...q.options, ...q.items]
  if (texts.some((t) => t.includes(EDITOR_TEMPLATE_MARK))) return true
  return normalizeStoredQuestion(q) === null
}

/**
 * Kontrola vyplnenosti vlastného balíčka pred hraním. Vráti popis
 * prvej nevyplnenej otázky a ich počet, alebo null, ak je balíček
 * hrateľný. Vlastný balíček nesie len textové otázky — obrázková /
 * hudobná bez média by večer rozbila, preto sa ráta ako nevyplnená.
 */
export function customPackUnfilled(
  pack: SubojEditorCustomPack,
): { count: number; first: string } | null {
  let count = 0
  let first = ''
  const scan = (list: SubojEditorStoredQuestion[], practice: boolean) => {
    list.forEach((q, i) => {
      const bad =
        editorQuestionUnfilled(q) || q.type === 'obrazkova' || q.type === 'hudobna'
      if (bad) {
        count++
        if (!first) {
          first = practice ? `cvičná otázka č. ${i + 1}` : `hlavná otázka č. ${i + 1}`
        }
      }
    })
  }
  scan(pack.practice, true)
  scan(pack.questions, false)
  if (pack.practice.length === 0 || pack.questions.length === 0) {
    return { count: Math.max(count, 1), first: first || 'balíček nemá otázky' }
  }
  return count > 0 ? { count, first } : null
}

/** Počet kôl vlastného balíčka: 10 otázok na kolo, posledné môže byť kratšie. */
export function customPackRounds(questionCount: number): number {
  return Math.max(1, Math.ceil(questionCount / 10))
}
