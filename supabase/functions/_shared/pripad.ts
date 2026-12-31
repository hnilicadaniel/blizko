// Prípad večera na serveri (26. 12. 2026): prípady aj riešenia žijú
// len tu (data/pripadCasesBase.ts + data/pripadCasesExtra.ts), v
// klientskom bundle nie sú. Klient dostane prípad až po PIN-e
// (pripad-pin.ts vydá HMAC token) a bez riešenia: culprit/method/
// motive/place/time/reveal/lie/key sa vydajú až v pripadJudge po
// podaní obvinenia. Možnosti obvinenia (methods/motives/places/times)
// a doplňujúce otázky (followups) idú s prípadom, ako doteraz v UI.
import { assertPripadToken } from './pripad-pin.ts'
import {
  CASE_EXTRA_BASE,
  PRIPAD_CASES_BASE,
  type PripadCaseDef,
  type PripadCaseExtra,
} from './data/pripadCasesBase.ts'
import { PRIPAD_CASES_11_50, PRIPAD_EXTRA_11_50 } from './data/pripadCasesExtra.ts'

/** Expert prípad (31. 12. 2026) — vlajkový prípad nového dizajnu:
 *  12 dôkazov, falošné stopy, dabované výpovede v klientovi,
 *  tvrdý limit 60 minút a jediné obvinenie rieši klientský panel.
 *  Riešenie žije len tu na serveri ako pri ostatných prípadoch. */
const EXPERT_CASE: PripadCaseDef = {
  title: 'Zmiznutý poklad krčmy',
  intro: 'Trezor je prázdny, zámok neporušený. Zmizlo 8 000 € na výplaty a jeden zo štyroch ľudí klame. Máte 60 minút a jediné obvinenie.',
  suspects: ['Marta – krčmárka', 'Denis – čašník', 'Jozef – údržbár', 'Elena – účtovníčka'],
  culprit: 2,
  method: 'Otvoril trezor správnym kódom',
  methods: [
    'Otvoril trezor správnym kódom',
    'Vypáčil trezor páčidlom',
    'Vzal peniaze, kým bol trezor otvorený',
    'Vymenil obálku s tržbou za prázdnu',
  ],
  motive: 'Dlhy a hrozba exekútora',
  motives: [
    'Dlhy a hrozba exekútora',
    'Pomsta Marte',
    'Závislosť od hazardu',
    'Chcel krčmu poškodiť',
  ],
  place: 'Kancelária pri trezore',
  places: ['Kancelária pri trezore', 'Sklad', 'Sála pri bare', 'Zadný dvor'],
  time: '21:37',
  times: ['21:20', '21:30', '21:37', '21:45'],
  evidence: [
    { icon: '🔐', kind: 'Fotografia', text: 'Trezor je otvorený a prázdny, zámok ani dvere nie sú poškodené. Záznam trezora: 21:36 dva neúspešné pokusy o kód, 21:37 trezor otvorený správnym kódom. Na číselníku je čiastočný odtlačok palca s jazvou.' },
    { icon: '🫆', kind: 'Odtlačok', text: 'Čiastočný odtlačok palca s výraznou jazvou cez stred. Sám osebe nikoho neusvedčí, ale laboratórium ho vie porovnať s kartami zamestnancov.' },
    { icon: '📹', kind: 'Kamera', text: '21:37 postava v modrej pracovnej bunde pri trezore, tvár nevidieť · 21:39 postava odchádza smerom k skladu · v sále je v tom čase na kamere Denis pri hosťoch' },
    { icon: '🕐', kind: 'Časová os', text: '21:05 Elena posiela Marte nový kód · 21:10 Marta vkladá peniaze a zamyká trezor · 21:15 Elena odchádza hlavným vchodom · 21:20 Denis v kancelárii s účtenkami · 21:30 Jozef vraj odchádza domov · 21:37 postava pri trezore · 21:45 Marta nachádza prázdny trezor' },
    { icon: '🧪', kind: 'Laboratórium', text: 'Modré vlákna na hrane trezora sú z pracovnej bundy údržby. Takú bundu má v krčme pridelenú Jozef.' },
    { icon: '📒', kind: 'Dokument', text: 'Účtovná kniha: minulý mesiac chýbalo v trezore 480 € po malých sumách. Elena to dnes zapísala ako „rozdiel na prešetrenie“ a Marte to hneď povedala.' },
    { icon: '💬', kind: 'Správy', text: 'Zaistený telefón z kancelárie. Správa od Eleny Marte o 21:05: „Nový kód platí od dnešného večera. Nikomu ho nehovor.“ Jedna staršia správa v telefóne je zmazaná, dá sa obnoviť.' },
    { icon: '👣', kind: 'Fotografia', text: 'Zadný dvor: v blate vedú stopy ťažkých pracovných topánok od zadných dverí skladu k plotu. Jedna stopa má výrazný zárez v podpätku.' },
    { icon: '🗓️', kind: 'Dokument', text: 'Kalendár na stene kancelárie: „Krčma založená 1974.“ Martina poznámka pod ním: „Kód skladu: prvé dve číslice roku založenia a za nimi posledné dve obrátené.“' },
    { icon: '🧥', kind: 'Fotografia', text: 'V sklade visí Jozefova modrá pracovná bunda, na rukáve má čerstvé blato. Vo vrecku je prázdna výplatná obálka a upomienka: „Splátka do piatka, inak exekútor.“' },
    { icon: '💸', kind: 'Správy', text: 'Denis dlží kamarátovi 2 000 €. Správy v jeho telefóne ukazujú dohodnuté splátky — prvú zaplatil v piatok a kamarát mu poďakoval.' },
    { icon: '👜', kind: 'Kamera', text: '21:15 Elena odchádza hlavným vchodom s kabelkou · vstupná kamera ju do 21:45 nezachytila vrátiť sa. Do kancelárie sa po odchode nevrátila.' },
  ],
  statements: [
    'O 21:10 som vložila do trezora tržbu aj 8 000 € na výplaty a trezor som zamkla. Kód poznáme len ja a Elena. O 21:45 som išla po výplatné obálky a trezor bol otvorený a prázdny. Nikto z nás by to neurobil. Nikto.',
    'Celý večer som bol v sále, hostia ma videli. Do kancelárie som vošiel len raz, o 21:20, odniesť účtenky. Trezora som sa ani nedotkol. A áno, dlžím peniaze. Ale nekradnem.',
    'Opravoval som zadné dvere skladu. O 21:30 som odišiel a o 21:35 som už bol doma, bývam za rohom. Do kancelárie som večer vôbec nevošiel. Trezor som naposledy videl minulý týždeň.',
    'Kód som Marte poslala správou o 21:05, meníme ho každý pondelok. O 21:15 som odišla hlavným vchodom. V účtovníctve chýba ešte 480 € z minulého mesiaca. To som si všimla až dnes.',
  ],
  reveal: 'Páchateľom je Jozef. Minulý týždeň opravoval zámok kancelárie a zapamätal si starý kód trezora, keď ho Marta otvárala pri ňom. Nový kód sa od starého líšil len poslednou číslicou, preto záznam trezora ukazuje dva neúspešné pokusy o 21:36 a úspech o 21:37. Po 21:30 domov neodišiel — počkal pri zadnom dvore, vzal si zo skladu modrú bundu, otvoril trezor a vzal 8 000 € na splátku, ktorá hrozila exekútorom. Bundu s prázdnou obálkou vrátil do skladu a ušiel cez zadný dvor. Prezradil ho odtlačok s jazvou, vlákna z bundy, kamera o 21:37 — dve minúty po čase, keď už mal byť doma — a upomienka vo vrecku bundy. Aj tých 480 € z minulého mesiaca si z trezora bral on, po malých sumách, vždy s kódom, ktorý sa menil len v poslednej číslici.',
  premium: true,
}

const EXPERT_EXTRA: PripadCaseExtra = {
  lie: 2,
  key: [0, 1, 2, 4, 9],
  followups: [
    'Kód? Počkajte... Jozef minulý týždeň opravoval zámok kancelárie. Stála som pri ňom, keď som otvárala trezor. Mohol si ten starý kód zapamätať. A na palci má jazvu od píly.',
    'O 21:34 som bol v sklade po prepravky. Jozefova modrá bunda tam ešte visela, ale Jozefa som nevidel. Myslel som si, že už odišiel domov.',
    'Dobre... v kancelárii som bol. Ale len som skontroloval, či trezor drží. Peniaze som nebral. Prisahám.',
    'Tých 480 € som našla až dnes pri mesačnej uzávierke a hneď som to Marte povedala. Chýbali po malých sumách celý mesiac. A nový kód? Ten sa od starého líši len poslednou číslicou, Marta si inak žiadny nepamätá.',
  ],
}

/** Expert mechaniky žijú len na serveri (31. 12. 2026): správne
 *  konfrontácie, kód skladu aj texty úloh (laboratórium, telefón)
 *  nesmú byť v klientskom bundle, inak z neho ide prečítať riešenie.
 *  Klient sa pýta cez pripadExpertAction a dostane len výsledok. */
const EXPERT_CONFRONT: Record<number, number[]> = { 0: [6], 1: [10], 2: [1, 2, 4, 9], 3: [5] }
const EXPERT_STORAGE_CODE = '1947'
const EXPERT_EVASIVE =
  'Čo vám mám povedať? Odišiel som o 21:30 a o päť minút som bol doma. V kancelárii som nebol.'

export type PripadExpertResult = {
  ok: boolean
  /** Text do dialógu detektíva / doplňujúca odpoveď. */
  text: string
  /** Dabovaný klip z public/pripad-dabing, ak odpoveď má dabing. */
  clip?: string
}

/** Jedna Expert akcia: followup | confront | code | lab | phone.
 *  Doplňujúca odpoveď páchateľa sa bez konfrontácie nevydá — na
 *  obyčajnú otázku uhýba, priznanie príde až po konfrontácii
 *  s kľúčovým dôkazom. */
export async function pripadExpertAction(
  token: string,
  action: string,
  a?: unknown,
  b?: unknown,
): Promise<PripadExpertResult> {
  await assertPripadToken(token)
  const suspect = Number(a)
  if (action === 'followup') {
    if (!Number.isInteger(suspect) || suspect < 0 || suspect > 3) {
      throw new Error('Taký podozrivý neexistuje.')
    }
    if (suspect === EXPERT_CASE.culprit) {
      return { ok: true, text: EXPERT_EVASIVE, clip: 'expert-otazka-2b' }
    }
    return { ok: true, text: EXPERT_EXTRA.followups[suspect], clip: `expert-otazka-${suspect}` }
  }
  if (action === 'confront') {
    const evIdx = Number(b)
    if (!Number.isInteger(suspect) || suspect < 0 || suspect > 3 ||
      !Number.isInteger(evIdx) || evIdx < 0 || evIdx >= EXPERT_CASE.evidence.length) {
      throw new Error('Taká konfrontácia neexistuje.')
    }
    if ((EXPERT_CONFRONT[suspect] ?? []).includes(evIdx)) {
      return { ok: true, text: EXPERT_EXTRA.followups[suspect], clip: `expert-otazka-${suspect}` }
    }
    return { ok: false, text: 'Táto konfrontácia nikam neviedla. Podozrivý len pokrčil plecami.' }
  }
  if (action === 'code') {
    if (typeof a === 'string' && a.trim() === EXPERT_STORAGE_CODE) {
      return { ok: true, text: 'Zámok cvakol. Sklad je otvorený — pozrite sa, čo visí na vešiaku.' }
    }
    return { ok: false, text: 'Zlý kód. Alarm potichu pípol a čas beží ďalej.' }
  }
  if (action === 'lab') {
    return {
      ok: true,
      text: 'Laboratórium: odtlačok je čiastočný, ale jazva cez stred sedí s kartou zamestnanca, ktorý má na palci jazvu. Vlákna z hrany trezora sú z pracovnej bundy údržby.',
    }
  }
  if (action === 'phone') {
    return {
      ok: true,
      text: 'Zmazaná správa obnovená. Jozef písal Marte minulý týždeň: „Zámok kancelárie je opravený. Kód som si nezapamätal, neboj sa.“',
    }
  }
  throw new Error('Taká akcia neexistuje.')
}

const CASES: PripadCaseDef[] = [...PRIPAD_CASES_BASE, ...(PRIPAD_CASES_11_50 as PripadCaseDef[]), EXPERT_CASE]
const EXTRA: PripadCaseExtra[] = [...CASE_EXTRA_BASE, ...(PRIPAD_EXTRA_11_50 as PripadCaseExtra[]), EXPERT_EXTRA]

/** Index Expert prípadu (posledný v zozname). */
export const PRIPAD_EXPERT_INDEX = CASES.length - 1

/** Scéna fotografie podľa prostredia prípadu (presunuté z klienta,
 *  aby klient nemusel poznať miesto činu c.place). Vracia len názov
 *  obrázka z public/pripad-dokazy, nie miesto samotné. */
function sceneFor(hay: string): string {
  const h = hay.toLowerCase()
  const rules: [RegExp, string][] = [
    [/orchide|skleník|botanick/, 'sklenik'],
    [/vianočn|stromček/, 'trh-vianoce'],
    [/hotel|kúpeľ|medailón|prsteň|svadb/, 'hotel'],
    [/škol|vitrín|internát|klubovň|medaila|šatn/, 'skola'],
    [/vlak|kupé|reštauračn.*voz|jedálensk/, 'vlak'],
    [/múk|pekár|recept|kuchyn|čajovň/, 'pekaren'],
    [/divadl|korun|cirkus|husle|koncert|film|kino|jukebox|vstupenk|tombol/, 'divadlo'],
    [/múze|minc|meteorit|observat|galér|obraz|starožit|váza/, 'muzeum'],
    [/bedň|prístav|loď|maják|breh/, 'pristav'],
    [/rukopis|knižnic|knih/, 'kniznica'],
    [/sneh|chata|lyžiar|jaskyň|vlek/, 'chata'],
    [/fľaš|víno|pivnic|pivovar/, 'pivnica'],
    [/pneumatik|servis|bicykel|hangár|tablet|garáž/, 'servis'],
    [/úľ|farma|vajce|kapor|rybník|altánok|záhrad|zoo/, 'farma'],
    [/zámok|zbrojnic|prilb|brnen|smaragd|hrad/, 'hrad'],
    [/rádio|hlas v éteri|štúdi/, 'radio'],
    [/kazeta|tržnic|trh/, 'trznica'],
  ]
  for (const [re, name] of rules) if (re.test(h)) return name
  return 'krcma'
}

function caseAt(index: unknown): { c: PripadCaseDef; extra: PripadCaseExtra; index: number } {
  const i = Number(index)
  if (!Number.isInteger(i) || i < 0 || i >= CASES.length) {
    throw new Error('Taký prípad neexistuje.')
  }
  return { c: CASES[i], extra: EXTRA[i], index: i }
}

/** Zoznam spisov: len metadata na výber prípadu, nič z riešenia. */
export async function pripadListCases(token: string) {
  await assertPripadToken(token)
  return CASES.map((c, index) => ({
    index,
    title: c.title,
    intro: c.intro,
    premium: c.premium === true,
    expert: index === PRIPAD_EXPERT_INDEX,
    scene: index === PRIPAD_EXPERT_INDEX ? 'expert-scena' : sceneFor(`${c.title} ${c.place} ${c.intro}`),
  }))
}

/** Prípad na hranie bez riešenia (bez culprit/method/motive/place/
 *  time/reveal/lie/key). keyCount je len počet kľúčových dôkazov na
 *  zobrazenie „?/3“ — ktoré to sú, sa prezradí až v pripadJudge. */
export async function pripadGetCase(token: string, index: number) {
  await assertPripadToken(token)
  const { c, extra, index: i } = caseAt(index)
  return {
    index: i,
    title: c.title,
    intro: c.intro,
    suspects: c.suspects,
    methods: c.methods,
    motives: c.motives,
    places: c.places,
    times: c.times,
    evidence: c.evidence,
    statements: c.statements,
    // Expert: doplňujúce odpovede vydáva až pripadExpertAction,
    // inak by priznanie páchateľa prišlo s prípadom zadarmo.
    followups: c === EXPERT_CASE ? [] : extra.followups,
    premium: c.premium === true,
    expert: i === PRIPAD_EXPERT_INDEX,
    scene: i === PRIPAD_EXPERT_INDEX ? 'expert-scena' : sceneFor(`${c.title} ${c.place} ${c.intro}`),
    keyCount: extra.key.length,
    hintCount: 3,
  }
}

/** Text nápovedy zo servera; hintNo je 1..3 (poradie obálok). */
export async function pripadHint(token: string, index: number, hintNo: number) {
  await assertPripadToken(token)
  const { c, extra } = caseAt(index)
  const hints = c === EXPERT_CASE
    ? [
      'Kamera o 21:37 je kľúč. Porovnajte ju s výpoveďou toho, kto tvrdí, že o 21:35 už bol doma.',
      'Trezor nebol vypáčený a záznam ukazuje neúspešné pokusy o kód. Kto videl starý kód a o koľko sa nový líši? Pýtajte sa Marty a Eleny.',
      'Spojte odtlačok s jazvou, vlákna a bundu v sklade. Sklad otvorí kód z kalendára v kancelárii.',
    ]
    : [
      'Porovnaj časovú os s výpoveďami – jedna výpoveď nesedí s časom.',
      `Kľúčové sú dôkazy: ${extra.key.map((i) => c.evidence[i].kind).join(', ')}. Otvorte ich a pripnite na nástenku.`,
      'Jedna výpoveď klame – pri výsluchu sa pýtajte doplňujúce otázky a porovnajte odpovede s dôkazmi.',
    ]
  const n = Number(hintNo)
  if (!Number.isInteger(n) || n < 1 || n > hints.length) {
    throw new Error('Taká nápoveda neexistuje.')
  }
  return { hintNo: n, text: hints[n - 1] }
}

export type PripadChoice = {
  culprit: string
  method: string
  motive: string
  place: string
  time: string
}

/** Vyhodnotí obvinenie na serveri a až teraz vydá riešenie.
 *  baseScore je súčet bodov za časti (správna +body, zlá −5) ako
 *  doteraz v klientovi; bonus za rýchlosť a odpočet nápovedí si
 *  klient pripočíta sám (pozná čas, obtiažnosť a počet nápovedí). */
export async function pripadJudge(token: string, index: number, choice: PripadChoice) {
  await assertPripadToken(token)
  const { c, extra } = caseAt(index)
  const pick = (v: unknown) => (typeof v === 'string' ? v : '')
  const chosen = {
    culprit: pick(choice?.culprit),
    method: pick(choice?.method),
    motive: pick(choice?.motive),
    place: pick(choice?.place),
    time: pick(choice?.time),
  }
  if (!chosen.culprit || !chosen.method || !chosen.motive || !chosen.place || !chosen.time) {
    throw new Error('Vyplňte všetkých 5 častí obvinenia.')
  }
  const solution = {
    culprit: c.suspects[c.culprit],
    method: c.method,
    motive: c.motive,
    place: c.place,
    time: c.time,
  }
  const parts = [
    { name: 'Páchateľ', ok: chosen.culprit === solution.culprit, points: 40 },
    { name: 'Spôsob', ok: chosen.method === solution.method, points: 20 },
    { name: 'Motív', ok: chosen.motive === solution.motive, points: 20 },
    { name: 'Miesto', ok: chosen.place === solution.place, points: 10 },
    { name: 'Čas', ok: chosen.time === solution.time, points: 10 },
  ]
  const baseScore = parts.reduce((s, p) => s + (p.ok ? p.points : -5), 0)
  return {
    parts,
    baseScore,
    solution,
    reveal: c.reveal,
    lie: extra.lie,
    key: extra.key,
  }
}
