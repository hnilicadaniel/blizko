// Testy editora balíčkov Súboja mozgov (28. 12. 2026).
// Čistá logika zo suboj-editor.ts + akcie zo suboj.ts nad falošnou
// in-memory DB (esbuild bundle so stubom db.ts) — žiadna sieť, žiadna
// skutočná databáza. PIN nižšie je vymyslený testovací, nie skutočný.
// Spustenie: node scripts/suboj-editor.test.ts
import { build } from 'esbuild'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  cleanEditorQuestion,
  customPackRounds,
  customPackUnfilled,
  editorOverrideKey,
  editorTemplateQuestion,
  fixedPackCategory,
  isCustomPackId,
  normalizeEditorStore,
} from '../supabase/functions/_shared/suboj-editor.ts'

let passed = 0
let failed = 0
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++
    console.log(`  ✓ ${name}`)
  } else {
    failed++
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`)
  }
}
async function checkThrows(
  name: string,
  fn: () => Promise<unknown>,
  includes = '',
): Promise<void> {
  try {
    await fn()
    check(name, false, 'nevyhodilo chybu')
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    check(name, !includes || msg.includes(includes), msg)
  }
}
function checkThrowsSync(name: string, fn: () => unknown, includes = ''): void {
  try {
    fn()
    check(name, false, 'nevyhodilo chybu')
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    check(name, !includes || msg.includes(includes), msg)
  }
}

console.log('Čistá logika editora')
check('kategórie podľa id', fixedPackCategory('balik7') === 'Všeobecné'
  && fixedPackCategory('balikSK3') === 'Slovensko'
  && fixedPackCategory('balikV2') === 'Vianočné'
  && fixedPackCategory('balikO9') === 'Obrázkové'
  && fixedPackCategory('balikF4') === 'Filmy'
  && fixedPackCategory('balikM10') === 'Hudobné'
  && fixedPackCategory('mix') === null
  && fixedPackCategory('vlastny-abc123') === null)
check('kľúč prepisu', editorOverrideKey('balik1', true, 2) === 'balik1:p:2'
  && editorOverrideKey('balikSK1', false, 49) === 'balikSK1:q:49')
check('id vlastného balíčka', isCustomPackId('vlastny-0123abcdef45')
  && !isCustomPackId('balik1') && !isCustomPackId('vlastny-XYZ'))
check('kolá vlastného balíčka', customPackRounds(50) === 5
  && customPackRounds(23) === 3 && customPackRounds(10) === 1
  && customPackRounds(11) === 2)
const template = editorTemplateQuestion(1)
check('šablóna prejde validáciou, ale je nevyplnená',
  cleanEditorQuestion(template).question === template.question
  && customPackUnfilled({ id: 'vlastny-aaaa', label: 'X', practice: [template], questions: [template] })?.count === 2)
checkThrowsSync('validácia: chýbajúca možnosť', () => cleanEditorQuestion({
  type: 'klasicka', category: 'X', question: 'Otázka?', options: ['A', 'B', 'C', ''],
  correct: 0, fact: 'Fakt.', difficulty: 1,
}), '4 možnosti')
checkThrowsSync('validácia: rovnaké možnosti', () => cleanEditorQuestion({
  type: 'klasicka', category: 'X', question: 'Otázka?', options: ['A', 'a', 'B', 'C'],
  correct: 0, fact: 'Fakt.', difficulty: 1,
}), 'rôzne')
checkThrowsSync('validácia: correct mimo rozsahu', () => cleanEditorQuestion({
  type: 'klasicka', category: 'X', question: 'Otázka?', options: ['A', 'B', 'C', 'D'],
  correct: 4, fact: 'Fakt.', difficulty: 1,
}), 'správnu možnosť')
checkThrowsSync('validácia: chýbajúca zaujímavosť', () => cleanEditorQuestion({
  type: 'klasicka', category: 'X', question: 'Otázka?', options: ['A', 'B', 'C', 'D'],
  correct: 0, fact: ' ', difficulty: 1,
}), 'zaujímavosť')
checkThrowsSync('validácia: obtiažnosť', () => cleanEditorQuestion({
  type: 'klasicka', category: 'X', question: 'Otázka?', options: ['A', 'B', 'C', 'D'],
  correct: 0, fact: 'Fakt.', difficulty: 5,
}), 'Obtiažnosť')
checkThrowsSync('validácia: dlhá otázka', () => cleanEditorQuestion({
  type: 'klasicka', category: 'X', question: 'x'.repeat(401), options: ['A', 'B', 'C', 'D'],
  correct: 0, fact: 'Fakt.', difficulty: 1,
}), 'príliš dlhý')
checkThrowsSync('validácia: hudobná bez interpreta', () => cleanEditorQuestion({
  type: 'hudobna', category: 'X', question: 'Ktorá pesnička hrá?',
  options: ['A', 'B', 'C', 'D'], correct: 0, fact: 'Fakt.', difficulty: 1, artist: '',
}), 'interpreta')
const zorad = cleanEditorQuestion({
  type: 'zoradovacka', category: 'X', question: 'Zoraď od najstaršieho',
  items: ['A', 'B', 'C', 'D'], notes: ['1900'], correct: 2,
  fact: 'Fakt.', difficulty: 3,
})
check('zoraďovačka: correct -1, poznámky doplnené na 4',
  zorad.correct === -1 && zorad.options.length === 0 && zorad.notes.length === 4)
checkThrowsSync('validácia: zoraďovačka 3 položky', () => cleanEditorQuestion({
  type: 'zoradovacka', category: 'X', question: 'Zoraď?', items: ['A', 'B', 'C'],
  fact: 'Fakt.', difficulty: 1,
}), '4 položky')
const normalized = normalizeEditorStore({
  blizkoSubojEditor: true,
  version: 7,
  overrides: {
    'balik1:q:0': template,
    'balik1:q:1': { type: 'neznamy' },
    'zly-kluc': template,
  },
  customPacks: [
    { id: 'vlastny-aaaa1111', label: 'Môj', practice: [template], questions: [template, { zle: 1 }] },
    { id: 'balik1', label: 'Cudzí', practice: [], questions: [] },
  ],
})
check('normalizácia úložiska zahodí poškodené záznamy',
  normalized.version === 7
  && Object.keys(normalized.overrides).length === 1
  && normalized.customPacks.length === 1
  && normalized.customPacks[0].questions.length === 1)

// --- Akcie nad falošnou DB -------------------------------------------------

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const PIN = '1357' // vymyslený testovací PIN
;(globalThis as any).Deno = {
  env: { get: (k: string) => (k === 'SUBOJ_DEFAULT_PIN' ? PIN : undefined) },
}
;(globalThis as any).__fakeGames = new Map()
let itunesCalls = 0
;(globalThis as any).fetch = async (url: string) => {
  itunesCalls++
  const id = Number(new URL(url).searchParams.get('id'))
  return {
    ok: true,
    json: async () => ({
      results: [{ trackId: id, previewUrl: 'https://example.invalid/ukazka.m4a' }],
    }),
  }
}

const DB_STUB = `
const rows = () => globalThis.__fakeGames
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)))
class Query {
  constructor() { this.op = 'select'; this.filters = []; this.payload = null; this.returning = false }
  select() { if (this.op !== 'select') this.returning = true; return this }
  eq(col, val) { this.filters.push([col, val]); return this }
  insert(row) { this.op = 'insert'; this.payload = row; return this }
  update(row) { this.op = 'update'; this.payload = row; return this }
  delete() { this.op = 'delete'; return this }
  match(row) {
    return this.filters.every(([c, v]) =>
      c === 'kviz_state->>version'
        ? String(row.kviz_state?.version) === String(v)
        : row[c] === v)
  }
  exec() {
    const all = [...rows().values()]
    if (this.op === 'insert') {
      if (rows().has(this.payload.code)) return { data: null, error: { code: '23505' } }
      const row = { id: 'id-' + this.payload.code, ...clone(this.payload) }
      rows().set(row.code, row)
      return { data: this.returning ? { id: row.id } : null, error: null }
    }
    if (this.op === 'update') {
      const row = all.find((r) => this.match(r))
      if (!row) return { data: null, error: null }
      Object.assign(row, clone(this.payload))
      return { data: this.returning ? { id: row.id } : null, error: null }
    }
    if (this.op === 'delete') {
      for (const row of all.filter((r) => this.match(r))) rows().delete(row.code)
      return { data: null, error: null }
    }
    const row = all.find((r) => this.match(r))
    return { data: row ? clone(row) : null, error: null }
  }
  maybeSingle() { return Promise.resolve(this.exec()) }
  then(resolve, reject) { return Promise.resolve(this.exec()).then(resolve, reject) }
}
export const supabase = {
  from: () => new Query(),
  rpc: async () => ({ data: null, error: { message: 'rpc v teste nie je' } }),
}
export function generateGameCode() {
  const letters = 'ABCDEFGHJKMNPQRSTUVXYZ'
  let code = ''
  for (let i = 0; i < 6; i++) code += letters[Math.floor(Math.random() * letters.length)]
  return code
}
export function generateToken() {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, '0')).join('')
}
export async function hashToken(token) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
export function isValidGameCode(code) {
  return typeof code === 'string' && /^[A-Z0-9]{4,6}$/.test(code.trim().toUpperCase())
}
`

const outDir = mkdtempSync(path.join(tmpdir(), 'suboj-editor-test-'))
const outfile = path.join(outDir, 'suboj.bundle.mjs')
await build({
  stdin: {
    contents: `export * from ${JSON.stringify(path.join(root, 'supabase/functions/_shared/suboj.ts'))}`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile,
  logLevel: 'silent',
  plugins: [
    {
      name: 'stub-db',
      setup(b) {
        b.onResolve({ filter: /\/db\.ts$/ }, () => ({ path: 'db-stub', namespace: 'stub' }))
        b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: DB_STUB, loader: 'ts' }))
      },
    },
  ],
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const core: any = await import(outfile)
const fakeGames = (): Map<string, any> => (globalThis as any).__fakeGames
const editorRow = () => fakeGames().get('BLIZKO-SUBOJ-EDITOR')

console.log('Editor akcie (falošná DB)')
await checkThrows('nesprávny PIN odmietnutý', () => core.subojEditorPacks('9999'), 'PIN')
const packsResult = await core.subojEditorPacks(PIN)
check('70 pevných balíčkov', packsResult.packs.length === 70
  && packsResult.packs.every((p: any) => !p.custom && p.questions === 50 && p.practice === 4))
const categories = [...new Set(packsResult.packs.map((p: any) => p.category))]
check('kategórie pevných balíčkov',
  JSON.stringify(categories) === JSON.stringify(
    ['Všeobecné', 'Slovensko', 'Vianočné', 'Obrázkové', 'Filmy', 'Hudobné']),
  categories.join(','))
check('počty podľa kategórií',
  packsResult.packs.filter((p: any) => p.category === 'Všeobecné').length === 20
  && packsResult.packs.filter((p: any) => p.category === 'Hudobné').length === 10)
check('úložisko vzniklo v zázname BLIZKO-SUBOJ-EDITOR',
  editorRow()?.kviz_state?.blizkoSubojEditor === true)

itunesCalls = 0
let allResolved = true
let musicHasArtist = true
for (const pack of packsResult.packs) {
  const full = await core.subojEditorGetPack(PIN, pack.id)
  if (full.practice.length !== 4 || full.questions.length !== 50) allResolved = false
  for (const q of [...full.practice, ...full.questions]) {
    if (!q.question || !q.fact || q.edited !== false) allResolved = false
    if (q.type === 'zoradovacka' && (q.items.length !== 4 || q.correct !== -1)) allResolved = false
    if (q.type !== 'zoradovacka' && q.options.length !== 4) allResolved = false
    if (q.type === 'hudobna' && !q.artist) musicHasArtist = false
  }
}
check('všetkých 70 balíčkov sa rozlíši (4 + 50, texty, možnosti)', allResolved)
check('hudobné otázky majú interpreta z banky', musicHasArtist)
check('editor nevolá iTunes', itunesCalls === 0, `${itunesCalls} volaní`)

// Prepis pevného balíčka + hra s prepisom (O01 je bez hudobných = bez siete)
const o1 = await core.subojEditorGetPack(PIN, 'balikO1')
const editedQ = { ...o1.questions[0], question: 'Upravená otázka editora?', fact: 'Upravená zaujímavosť.' }
await core.subojEditorSaveQuestion(PIN, 'balikO1', false, 0, editedQ)
const o1After = await core.subojEditorGetPack(PIN, 'balikO1')
check('prepis sa aplikuje v editore (edited=true)',
  o1After.questions[0].edited === true
  && o1After.questions[0].question === 'Upravená otázka editora?'
  && o1After.questions[1].edited === false)
const packsAfterEdit = await core.subojEditorPacks(PIN)
check('zoznam ukazuje počet prepísaných',
  packsAfterEdit.packs.find((p: any) => p.id === 'balikO1')?.edited === 1)
await checkThrows('zmena typu pevnej otázky odmietnutá',
  () => core.subojEditorSaveQuestion(PIN, 'balikO1', false, 0, { ...editedQ, type: 'klasicka' }),
  'Typ otázky')
await checkThrows('neplatná otázka odmietnutá',
  () => core.subojEditorSaveQuestion(PIN, 'balikO1', false, 0, { ...editedQ, options: ['A', 'B', 'C', ''] }),
  '4 možnosti')
const evening = await core.subojCreateEvening(PIN, 'Testovací podnik', 'balikO1', true)
const eveningRow = fakeGames().get(evening.code)
const q0 = eveningRow.kviz_state.questions[0]
check('hra: prepis aplikovaný, source=moderator, médium zachované',
  q0.question === 'Upravená otázka editora?'
  && q0.fact === 'Upravená zaujímavosť.'
  && q0.source === 'moderator'
  && typeof q0.imageId === 'number'
  && q0.imageReveal === true
  && eveningRow.kviz_state.themeLabel === 'O01 test'
  && eveningRow.kviz_state.settings.rounds === 5)
await core.subojEditorResetQuestion(PIN, 'balikO1', false, 0)
const o1Reset = await core.subojEditorGetPack(PIN, 'balikO1')
check('reset vráti pôvodnú otázku',
  o1Reset.questions[0].edited === false
  && o1Reset.questions[0].question === o1.questions[0].question)

// Vlastný balíček zo šablón
const created = await core.subojEditorCreatePack(PIN, 'Môj balíček', '')
check('vlastný balíček: id a názov',
  /^vlastny-[a-f0-9]{12}$/.test(created.id) && created.label === 'Môj balíček')
const customFull = await core.subojEditorGetPack(PIN, created.id)
check('šablóny 4 cvičné + 50 hlavných',
  customFull.custom === true && customFull.category === 'Vlastné'
  && customFull.practice.length === 4 && customFull.questions.length === 50)
await checkThrows('nevyplnený balíček sa nedá hrať',
  () => core.subojCreateEvening(PIN, 'Podnik', created.id, true), 'nie je vyplnený')
await checkThrows('obrázková do vlastného balíčka odmietnutá',
  () => core.subojEditorSaveQuestion(PIN, created.id, false, 0,
    { ...customFull.questions[0], type: 'obrazkova' }), 'len textové')
const added = await core.subojEditorAddQuestion(PIN, created.id, false)
check('pridanie otázky vráti index', added.index === 50)
await core.subojEditorDeleteQuestion(PIN, created.id, false, added.index)
await checkThrows('z pevného balíčka sa otázky nemažú',
  () => core.subojEditorDeleteQuestion(PIN, 'balik1', false, 0), 'nemažú')
await core.subojEditorRenamePack(PIN, created.id, 'Premenovaný balíček')
check('premenovanie vlastného balíčka',
  (await core.subojEditorGetPack(PIN, created.id)).label === 'Premenovaný balíček')
await checkThrows('pevný balíček sa nepremenuje',
  () => core.subojEditorRenamePack(PIN, 'balik1', 'X'), 'premenovať nedá')

// Vyplnenie vlastného balíčka cez editor akcie a hranie
const fill = (n: number) => ({
  type: 'klasicka', category: 'Test', question: `Testovacia otázka ${n}?`,
  options: [`Správna ${n}`, `Zlá A${n}`, `Zlá B${n}`, `Zlá C${n}`],
  correct: 0, items: [], notes: [], fact: `Zaujímavosť ${n}.`,
  difficulty: 2, artist: '',
})
for (let i = 0; i < 4; i++) await core.subojEditorSaveQuestion(PIN, created.id, true, i, fill(100 + i))
for (let i = 0; i < 50; i++) await core.subojEditorSaveQuestion(PIN, created.id, false, i, fill(i + 1))
// Jedna zoraďovačka do vlastného balíčka
await core.subojEditorSaveQuestion(PIN, created.id, false, 49, {
  type: 'zoradovacka', category: 'Test', question: 'Zoraď písmená',
  options: [], correct: -1, items: ['A', 'B', 'C', 'D'],
  notes: ['1', '2', '3', '4'], fact: 'Abeceda.', difficulty: 1, artist: '',
})
const customEvening = await core.subojCreateEvening(PIN, 'Podnik', created.id, true)
const customRow = fakeGames().get(customEvening.code)
check('vlastný balíček hrateľný: 5 kôl × 10, source=moderator, unikátne kľúče',
  customRow.kviz_state.theme === created.id
  && customRow.kviz_state.themeLabel === 'Premenovaný balíček'
  && customRow.kviz_state.settings.rounds === 5
  && customRow.kviz_state.settings.perRound === 10
  && customRow.kviz_state.questions.length === 50
  && customRow.kviz_state.questions.every((q: any) => q.source === 'moderator')
  && new Set(customRow.kviz_state.questions.map((q: any) => q.key)).size === 50
  && customRow.kviz_state.questions[49].type === 'zoradovacka')

// Skrátenie balíčka na 23 otázok -> nová hra má 3 kolá, nastavenia ich nerozbijú
for (let i = 0; i < 27; i++) {
  const full = await core.subojEditorGetPack(PIN, created.id)
  await core.subojEditorDeleteQuestion(PIN, created.id, false, full.questions.length - 1)
}
await core.subojNewGame(customEvening.code, customEvening.hostToken, created.id)
const afterNewGame = fakeGames().get(customEvening.code).kviz_state
check('nová hra s vlastným balíčkom: kolá podľa počtu otázok',
  afterNewGame.settings.rounds === 3 && afterNewGame.settings.perRound === 10
  && afterNewGame.questions.length === 23 && afterNewGame.phase === 'lobby')
await core.subojUpdateSettings(customEvening.code, customEvening.hostToken,
  { rounds: 7, perRound: 15, breakMinutes: 4 })
const afterSettings = fakeGames().get(customEvening.code).kviz_state
check('updateSettings kolá vlastného balíčka nerozbije',
  afterSettings.settings.rounds === 3 && afterSettings.settings.perRound === 10
  && afterSettings.settings.breakMinutes === 4
  && afterSettings.questions.length === 23)
await core.subojEditorSaveQuestion(PIN, created.id, false, 0, fill(999))
await core.subojRegenerateSet(customEvening.code, customEvening.hostToken)
check('regenerate dotiahne aktuálnu podobu z editora',
  fakeGames().get(customEvening.code).kviz_state.questions[0].question === 'Testovacia otázka 999?')
await checkThrows('výmena otázky vo vlastnom balíčku odmietnutá',
  () => core.subojReplaceQuestion(customEvening.code, customEvening.hostToken, 0), 'editore')
await checkThrows('otázka podniku do vlastného balíčka odmietnutá',
  () => core.subojAddVenueQuestion(customEvening.code, customEvening.hostToken,
    { question: 'Otázka podniku?', options: ['A', 'B', 'C', 'D'], correct: 0 }), 'editore')

// Minimá pri mazaní
for (let i = 0; i < 13; i++) {
  const full = await core.subojEditorGetPack(PIN, created.id)
  await core.subojEditorDeleteQuestion(PIN, created.id, false, full.questions.length - 1)
}
await checkThrows('hlavné otázky nejdú pod 10',
  () => core.subojEditorDeleteQuestion(PIN, created.id, false, 0), 'aspoň 10')
for (let i = 0; i < 3; i++) await core.subojEditorDeleteQuestion(PIN, created.id, true, 0)
await checkThrows('cvičné otázky nejdú pod 1',
  () => core.subojEditorDeleteQuestion(PIN, created.id, true, 0), 'aspoň 1')

// Kópia pevného balíčka s médiami -> klasické textové so značkou
const copied = await core.subojEditorCreatePack(PIN, '', 'balikO2')
const copiedFull = await core.subojEditorGetPack(PIN, copied.id)
check('kópia obrázkového balíčka: klasické textové, názov kópie',
  copied.label === 'O02 (kópia)'
  && copiedFull.questions.every((q: any) => q.type === 'klasicka')
  && copiedFull.questions[0].question.includes('bez obrázka'))
await checkThrows('kópia s médiami sa bez prepísania nedá hrať',
  () => core.subojCreateEvening(PIN, 'Podnik', copied.id, true), 'nie je vyplnený')
const copiedCustom = await core.subojEditorCreatePack(PIN, 'Kópia vlastného', created.id)
check('kópia vlastného balíčka',
  (await core.subojEditorGetPack(PIN, copiedCustom.id)).questions.length === 10)
await checkThrows('kópia neexistujúceho zdroja odmietnutá',
  () => core.subojEditorCreatePack(PIN, 'X', 'balik999'), 'nenašiel')

// Zmazanie + neexistujúci vlastný balíček ako téma padne na mix
await core.subojEditorDeletePack(PIN, copied.id)
await checkThrows('zmazaný balíček sa nenačíta',
  () => core.subojEditorGetPack(PIN, copied.id), 'nenašiel')
await checkThrows('pevný balíček sa nezmáže',
  () => core.subojEditorDeletePack(PIN, 'balik1'), 'zmazať nedá')
const mixEvening = await core.subojCreateEvening(PIN, 'Podnik', 'vlastny-neexistuje1', true)
check('neexistujúci vlastný balíček ako téma = mix',
  fakeGames().get(mixEvening.code).kviz_state.theme === 'mix')

console.log(`\n${passed} prešlo, ${failed} zlyhalo`)
if (failed > 0) process.exit(1)
