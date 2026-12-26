// Jednotkové testy Súboj médiá proxy (27. 12. 2026): URL buildery
// a čistá kontrola subojMediaTarget nad kviz_state — obrázok len
// pre obrazkova a kedykoľvek počas current, audio len pre hudobna
// a až po štarte časomiery alebo po odhalení (endpoint rolu
// nepozná, kľúč má aj verejný guest ping).
// Spustenie: node scripts/suboj-media-proxy.test.ts
// Čistá logika bez servera a databázy; ukážková URL je vymyslená.
import {
  isMediaKey,
  mediaKeyEquals,
  newMediaKey,
  subojAudioUrl,
  subojImageUrl,
  subojMediaTarget,
  type SubojMediaStateLike,
} from '../supabase/functions/_shared/media-proxy.ts'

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

const KEY = newMediaKey()
const OTHER_KEY = newMediaKey()
const PREVIEW = 'https://example.invalid/ukazka.m4a'

function state(
  question: Record<string, unknown>,
  current: Record<string, unknown> = {},
  extra: Record<string, unknown> = {},
): SubojMediaStateLike {
  return {
    suboj: true,
    current: { index: 0, practice: false, startedAt: null, revealed: false, mediaKey: KEY, ...current },
    questions: [question],
    practice: [{ type: 'obrazkova', imageId: 7 }],
    ...extra,
  }
}
const OBRAZKOVA = { type: 'obrazkova', imageId: 31 }
const HUDOBNA = { type: 'hudobna', previewUrl: PREVIEW }

console.log('Kľúče a URL buildery')
check('newMediaKey má tvar media kľúča', isMediaKey(KEY) && isMediaKey(OTHER_KEY))
check('rotácia: dva kľúče sa líšia', KEY !== OTHER_KEY && !mediaKeyEquals(KEY, OTHER_KEY))
check('mediaKeyEquals: rovnaký kľúč prejde', mediaKeyEquals(KEY, KEY))
const imgUrl = subojImageUrl('ZZTEST', KEY)
const audioUrl = subojAudioUrl('ZZTEST', KEY)
check('subojImageUrl: media=suboj-img + kód + kľúč, žiadne ?img=',
  imgUrl.includes('media=suboj-img') && imgUrl.includes('code=ZZTEST') &&
    imgUrl.includes(`key=${KEY}`) && !imgUrl.includes('img=31'), imgUrl)
check('subojAudioUrl: media=suboj-audio + kód + kľúč, žiadna Apple URL',
  audioUrl.includes('media=suboj-audio') && audioUrl.includes('code=ZZTEST') &&
    audioUrl.includes(`key=${KEY}`) && !audioUrl.includes('apple'), audioUrl)

console.log('Obrázok (suboj-img)')
const imgBefore = subojMediaTarget(state(OBRAZKOVA), KEY, 'suboj-img')
check('pred časomierou ide (TV + CSS dlaždice)',
  imgBefore?.kind === 'image' && imgBefore.imageId === 31)
check('počas časomiery aj po odhalení ide',
  subojMediaTarget(state(OBRAZKOVA, { startedAt: new Date().toISOString() }), KEY, 'suboj-img')?.kind === 'image' &&
    subojMediaTarget(state(OBRAZKOVA, { revealed: true }), KEY, 'suboj-img')?.kind === 'image')
check('cvičná otázka berie practice pole',
  (() => {
    const t = subojMediaTarget(state(HUDOBNA, { practice: true }), KEY, 'suboj-img')
    return t?.kind === 'image' && t.imageId === 7
  })())
check('hudobná otázka obrázok nevydá',
  subojMediaTarget(state(HUDOBNA, { startedAt: new Date().toISOString() }), KEY, 'suboj-img') === null)
check('obrazkova bez imageId nevydá',
  subojMediaTarget(state({ type: 'obrazkova' }), KEY, 'suboj-img') === null)

console.log('Audio (suboj-audio)')
check('pred časomierou nevydá ani so správnym kľúčom (guest ping)',
  subojMediaTarget(state(HUDOBNA), KEY, 'suboj-audio') === null)
const audioRunning = subojMediaTarget(
  state(HUDOBNA, { startedAt: new Date().toISOString() }), KEY, 'suboj-audio')
check('po štarte časomiery vydá previewUrl zo stavu',
  audioRunning?.kind === 'audio' && audioRunning.previewUrl === PREVIEW)
check('po odhalení vydá aj bez startedAt',
  subojMediaTarget(state(HUDOBNA, { revealed: true }), KEY, 'suboj-audio')?.kind === 'audio')
check('neplatný startedAt časomieru nerobí',
  subojMediaTarget(state(HUDOBNA, { startedAt: 'nie-datum' }), KEY, 'suboj-audio') === null)
check('obrázková otázka audio nevydá',
  subojMediaTarget(state(OBRAZKOVA, { startedAt: new Date().toISOString() }), KEY, 'suboj-audio') === null)
check('hudobna bez previewUrl nevydá',
  subojMediaTarget(state({ type: 'hudobna' }, { revealed: true }), KEY, 'suboj-audio') === null)

console.log('Kľúč, stav a hranice')
check('zlý kľúč nevydá nič',
  subojMediaTarget(state(OBRAZKOVA), OTHER_KEY, 'suboj-img') === null &&
    subojMediaTarget(state(HUDOBNA, { revealed: true }), OTHER_KEY, 'suboj-audio') === null)
check('starý večer bez mediaKey nevydá nič (fail closed)',
  subojMediaTarget(state(OBRAZKOVA, { mediaKey: null }), KEY, 'suboj-img') === null &&
    subojMediaTarget(state(OBRAZKOVA, { mediaKey: undefined }), KEY, 'suboj-img') === null)
check('nie je Súboj večer (suboj !== true)',
  subojMediaTarget(state(OBRAZKOVA, {}, { suboj: false }), KEY, 'suboj-img') === null &&
    subojMediaTarget(state(OBRAZKOVA, {}, { suboj: undefined }), KEY, 'suboj-img') === null)
check('bez current / bez stavu nevydá',
  subojMediaTarget(state(OBRAZKOVA, {}, { current: null }), KEY, 'suboj-img') === null &&
    subojMediaTarget(null, KEY, 'suboj-img') === null &&
    subojMediaTarget(undefined, KEY, 'suboj-audio') === null)
check('index mimo poľa / necelý index nevydá',
  subojMediaTarget(state(OBRAZKOVA, { index: 5 }), KEY, 'suboj-img') === null &&
    subojMediaTarget(state(OBRAZKOVA, { index: 0.5 }), KEY, 'suboj-img') === null &&
    subojMediaTarget(state(OBRAZKOVA, { index: -1 }), KEY, 'suboj-img') === null)
check('neznámy media typ nevydá',
  subojMediaTarget(state(OBRAZKOVA), KEY, 'pesnicka') === null &&
    subojMediaTarget(state(OBRAZKOVA), KEY, '') === null)

console.log(`\n${passed} prešlo, ${failed} zlyhalo`)
if (failed > 0) process.exit(1)
