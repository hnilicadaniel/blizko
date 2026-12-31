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


/** Druhý vlajkový prípad (31. 12. 2026) podľa hlasovania brožúry
 *  Prípad večera 2 (Daniel 79/79, téma Horská chata): otrávený čaj,
 *  obeť prežije bez spomienok, 5 podozrivých, dvaja spolupáchatelia,
 *  najmenej podozrivá pomáha vyšetrovaniu, prezlečenie, alibi platí
 *  na čas kolapsu, ale zločin sa stal skôr. 60 minút je základ —
 *  rýchlejšie riešenie patrí do top tabuľky, po limite hra pokračuje. */
const CHATA_CASE: PripadCaseDef = {
  title: 'Čaj o ôsmej',
  intro: 'Horská chata, snehová búrka a päť ľudí, ktorí nemôžu odísť. Majiteľ chaty Viktor po večernom čaji skolaboval. Prežil, ale z celého večera si nič nepamätá. Niekto mu do čaju niečo dal. Máte 60 minút ako základ a jediné obvinenie.',
  suspects: ['Nina – chatárka', 'Tomáš – lyžiarsky inštruktor', 'Petra – hosť', 'Marek – hosť', 'Lucia – fotografka'],
  culprit: 0,
  method: 'Kvapky na spanie v bylinkovom čaji',
  methods: [
    'Kvapky na spanie v bylinkovom čaji',
    'Prášok v polievke pri večeri',
    'Sedatívum v slivovici z pivnice',
    'Lieky rozdrvené v dezerte',
  ],
  motive: 'Zabrániť predaju chaty developerovi',
  motives: [
    'Zabrániť predaju chaty developerovi',
    'Pomsta za starý spor o pozemok',
    'Chcel chatu kúpiť lacnejšie',
    'Žiarlivosť na Viktorovu priateľku',
  ],
  place: 'Kuchyňa chaty',
  places: ['Kuchyňa chaty', 'Jedáleň pri krbe', 'Pivnica', 'Terasa'],
  time: '19:40',
  times: ['19:30', '19:40', '19:45', '20:15'],
  evidence: [
    { icon: '📹', kind: 'Kamera', text: 'Kamera na chodbe má slepý uhol pri kuchyni. 19:42 postava v červenej bunde vchádza do kuchyne, tvár nevidieť · 19:44 odchádza · 20:15 sú na zázname z jedálne všetci piati pri Viktorovi.' },
    { icon: '🫆', kind: 'Odtlačok', text: 'Na Viktorovej šálke je čiastočný odtlačok palca v mede. Sám osebe nikoho neusvedčí, ale laboratórium ho vie porovnať.' },
    { icon: '📱', kind: 'Správy', text: 'Viktorov telefón. Správa od developera o 18:50: „Zmluvu podpíšeme zajtra ráno o deviatej, ako sme sa dohodli.“ Jedna staršia správa je zmazaná, dá sa obnoviť.' },
    { icon: '🕐', kind: 'Časová os', text: '19:30 Nina varí bylinkový čaj · 19:40 šálka čaká na podnose v kuchyni · 19:45 Viktor pije čaj v jedálni · 20:15 Viktor skolabuje, všetci piati sú pri ňom · 20:20 lekárka po telefóne: sedatívum, spánok, ráno si nebude nič pamätať' },
    { icon: '🗺️', kind: 'Mapa', text: 'Mapa chaty: jedáleň, kuchyňa, chodba, pivnica a podkrovie. Z pivnice vedie do podkrovia stará tajná chodba za sudmi, o ktorej vedia len domáci.' },
    { icon: '🗓️', kind: 'Dokument', text: 'Kalendár v jedálni: „Chata založená 1962.“ Pod ním rukou dopísané: „Kód pivnice: rok založenia odzadu.“' },
    { icon: '✍️', kind: 'Dokument', text: 'Odkaz na podnose „čaj bez cukru, len med“ je písaný napodobneným rukopisom, ťahy sú neisté ako od ľavej ruky. Nina píše zoznamy pravou a úplne inak.' },
    { icon: '🎧', kind: 'Zvuková nahrávka', text: 'Lucia nahrávala vietor za oknom. V pozadí o 19:41 cinkne lyžička o šálku a ženský hlas potichu povie: „Ešte kvapku medu.“' },
    { icon: '📸', kind: 'Fotografia', text: 'Fotografia jedálne z 19:45. Pri priblížení je v odraze okna vidieť postavu v červenej bunde a na nohách výrazné lyžiarske ponožky s pruhmi, aké nosí inštruktor.' },
    { icon: '🧪', kind: 'Laboratórium', text: 'Červené vlákna na okraji šálky sú z lyžiarskej bundy. V zvyšku čaju laboratórium našlo sedatívum — kvapky na spanie, nie jed.' },
    { icon: '🧾', kind: 'Dokument', text: 'Bloček z lekárne v Tomášovom batohu: kvapky na spanie, kúpené včera. Suma na bločku nesedí so súčtom položiek o dve eurá, akoby niekto bloček upravoval.' },
    { icon: '📦', kind: 'Fotografia', text: 'V podkroví, kam sa dá dostať len tajnou chodbou z pivnice, je za krabicami schovaná predbežná zmluva s developerom a prázdna fľaštička od kvapiek na spanie.' },
    { icon: '🍾', kind: 'Fotografia', text: 'V pivnici chýba fľaša slivovice a na polici sú čerstvé odtlačky v prachu. Marek dlží peniaze a večer pil len vodu, hoci tvrdil, že nepije vôbec.' },
    { icon: '💬', kind: 'Správy', text: 'Petra písala developerovi, že chatu kúpi sama, ak Viktor predaj odloží. Viktorovi čítala správy, kým bol na terase.' },
    { icon: '🧥', kind: 'Fotografia', text: 'Luciina červená bunda visí v chodbe, zvonku celá mokrá od snehu a vnútri suchá. Lucia fotila hostí bez dovolenia na súťaž.' },
    { icon: '📄', kind: 'Dokument', text: 'Predbežná zmluva: developer kúpi chatu a Nina s Tomášom, ktorí na chate bývajú aj pracujú, majú do mesiaca odísť. Podpis Viktora na zmluve chýba.' },
  ],
  statements: [
    'Viktorovi som o pol ôsmej uvarila bylinkový čaj, ako každý večer. Šálku som nechala na podnose v kuchyni a išla som prestrieť do jedálne. Keď o štvrť na deväť skolaboval, boli sme pri ňom všetci. Ja som hneď volala lekárku. Viktor je pre mňa ako rodina, nikdy by som mu neublížila.',
    'Celý večer som odhŕňal sneh pri vchode, búrka nás úplne odrezala. Do kuchyne som vošiel len po suché ponožky. Viktor pil čaj v jedálni a vyzeral v pohode. Potom zrazu zbledol a zosunul sa zo stoličky. Nina ho chytila ako prvá.',
    'S Marekom sme sedeli pri krbe. Viktor prišiel s čajom o trištvrte na osem a rozprával o predaji chaty. Bol veselý, nič mu nebolo. O štvrť na deväť sa mu zatočila hlava. Všetci sme boli v jedálni, nikto sa k jeho šálke ani nepriblížil.',
    'Ja som celý večer prehrával v kartách a pil som len vodu, čestné pionierske. Viktorov čaj voňal ako lúka po daždi, bylinky a med. Keď skolaboval, myslel som si, že je to vtip. Nebolo. A áno, som nervózny, ale ja som mu do čaju nič nedal.',
    'Fotila som búrku z terasy, kým sa dalo. Moja červená bunda visela celý večer v chodbe, mokrá od snehu. Viktor pil čaj pri krbe a smial sa. Až potom zaspal tak tvrdo, že sme ho nevedeli zobudiť. To nebol obyčajný spánok.',
  ],
  reveal: 'Čaj otrávila Nina, chatárka, ktorá celý večer pomáhala s vyšetrovaním. S bratom Tomášom by predajom chaty prišli o domov aj prácu. Tomáš si obliekol Luciinu červenú bundu a v kuchyni o 19:40 prehodil šálky, aby tá s kvapkami skončila pred Viktorom. Všetci mali alibi na čas kolapsu 20:15, lebo zločin sa stal o 35 minút skôr. Zmluvu aj fľaštičku Nina schovala v podkroví, kam vedie tajná chodba z pivnice. Prezradili ich kamera so slepým uhlom, odraz v okne na Luciinej fotke, nahrávka s lyžičkou a zmluva v podkroví.',
  premium: true,
}

const CHATA_EXTRA: PripadCaseExtra = {
  lie: 0,
  key: [0, 3, 8, 11, 15],
  followups: [
    'Dobre... do čaju som dala kvapky na spanie. Len aby Viktor zaspal a ráno nepodpísal predaj chaty developerovi. Nechcela som mu ublížiť, prisahám. Chata je náš domov, môj aj Tomášov. Zmluvu som schovala v podkroví.',
    'Dobre, priznávam. Vzal som si Luciinu červenú bundu, moja bola celá mokrá. V kuchyni som bol, ale len som preložil šálky na podnose, aby sa nepomiešali. Aspoň tak som si to hovoril.',
    'Áno, čítala som Viktorovi správy a písala som developerovi. Chcela som chatu kúpiť sama, za rozumnú cenu. Ale otráviť ho? To by som nikdy neurobila. Mne by jeho podpis pomohol, nie jeho spánok.',
    'Dobre, dobre. Ukradol som z pivnice fľašu slivovice a dlžím peniaze. To je moja hanba. Ale do čaju som nič nedal, ja som pil vodu a prehrával v kartách ako vždy.',
    'Fotila som hostí bez dovolenia na súťaž, to je pravda. Ale bundu som si večer neobliekla, visela mokrá v chodbe. Niekto si ju vzal. Na fotke z jedálne je v odraze okna vidieť aj jeho topánky.',
  ],
}

/** Expert mechaniky žijú len na serveri (31. 12. 2026): správne
 *  konfrontácie, kód skladu aj texty úloh (laboratórium, telefón)
 *  nesmú byť v klientskom bundle, inak z neho ide prečítať riešenie.
 *  Klient sa pýta cez pripadExpertAction a dostane len výsledok. */
type FlagshipMechanics = {
  def: PripadCaseDef
  extra: PripadCaseExtra
  confront: Record<number, number[]>
  code: string
  codeOkText: string
  evasive: string
  evasiveClip: string
  clipPrefix: string
  labText: string
  phoneText: string
  hints: string[]
  scene: string
}

const FLAGSHIP: Record<string, FlagshipMechanics> = {
  expert: {
    def: EXPERT_CASE,
    extra: EXPERT_EXTRA,
    confront: { 0: [6], 1: [10], 2: [1, 2, 4, 9], 3: [5] },
    code: '1947',
    codeOkText: 'Zámok cvakol. Sklad je otvorený — pozrite sa, čo visí na vešiaku.',
    evasive: 'Čo vám mám povedať? Odišiel som o 21:30 a o päť minút som bol doma. V kancelárii som nebol.',
    evasiveClip: 'expert-otazka-2b',
    clipPrefix: 'expert',
    labText: 'Laboratórium: odtlačok je čiastočný, ale jazva cez stred sedí s kartou zamestnanca, ktorý má na palci jazvu. Vlákna z hrany trezora sú z pracovnej bundy údržby.',
    phoneText: 'Zmazaná správa obnovená. Jozef písal Marte minulý týždeň: „Zámok kancelárie je opravený. Kód som si nezapamätal, neboj sa.“',
    hints: [
      'Kamera o 21:37 je kľúč. Porovnajte ju s výpoveďou toho, kto tvrdí, že o 21:35 už bol doma.',
      'Trezor nebol vypáčený a záznam ukazuje neúspešné pokusy o kód. Kto videl starý kód a o koľko sa nový líši? Pýtajte sa Marty a Eleny.',
      'Spojte odtlačok s jazvou, vlákna a bundu v sklade. Sklad otvorí kód z kalendára v kancelárii.',
    ],
    scene: 'expert-scena',
  },
  chata: {
    def: CHATA_CASE,
    extra: CHATA_EXTRA,
    confront: { 0: [1, 7, 11], 1: [0, 8, 10], 2: [13], 3: [12], 4: [14] },
    code: '2691',
    codeOkText: 'Zámok cvakol. Pivnica je otvorená — a za sudmi je tajná chodba do podkrovia.',
    evasive: 'Čo vám mám povedať? Čaj som uvarila ako vždy a Viktorovi som hneď pomáhala. Nič viac neviem.',
    evasiveClip: 'chata-otazka-0b',
    clipPrefix: 'chata',
    labText: 'Laboratórium: odtlačok v mede na šálke patrí Nine. V zvyšku čaju sú kvapky na spanie a červené vlákna z lyžiarskej bundy.',
    phoneText: 'Zmazaná správa obnovená. Developer písal Viktorovi: „Ak Nina s bratom robia problémy, výpoveď z bývania platí do mesiaca. Podpis zajtra ráno.“',
    hints: [
      'Všetci majú alibi na 20:15, keď Viktor skolaboval. Čo ak sa zločin stal skôr? Pozrite časovú os.',
      'Červená bunda na kamere nie je Lucia. Hľadajte, komu patria ponožky v odraze okna na fotografii.',
      'Kód pivnice je rok založenia chaty odzadu. Z pivnice vedie tajná chodba do podkrovia.',
    ],
    scene: 'chata-scena',
  },
}

function flagshipOf(c: PripadCaseDef): string | null {
  for (const [name, m] of Object.entries(FLAGSHIP)) if (m.def === c) return name
  return null
}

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
  caseIndex?: unknown,
): Promise<PripadExpertResult> {
  await assertPripadToken(token)
  const idx = caseIndex === undefined || caseIndex === null ? PRIPAD_EXPERT_INDEX : Number(caseIndex)
  const { c } = caseAt(idx)
  const flag = flagshipOf(c)
  if (!flag) throw new Error('Taká akcia neexistuje.')
  const m = FLAGSHIP[flag]
  const suspect = Number(a)
  const maxSuspect = c.suspects.length - 1
  if (action === 'followup') {
    if (!Number.isInteger(suspect) || suspect < 0 || suspect > maxSuspect) {
      throw new Error('Taký podozrivý neexistuje.')
    }
    if (suspect === c.culprit) {
      return { ok: true, text: m.evasive, clip: m.evasiveClip }
    }
    return { ok: true, text: m.extra.followups[suspect], clip: `${m.clipPrefix}-otazka-${suspect}` }
  }
  if (action === 'confront') {
    const evIdx = Number(b)
    if (!Number.isInteger(suspect) || suspect < 0 || suspect > maxSuspect ||
      !Number.isInteger(evIdx) || evIdx < 0 || evIdx >= c.evidence.length) {
      throw new Error('Taká konfrontácia neexistuje.')
    }
    if ((m.confront[suspect] ?? []).includes(evIdx)) {
      return { ok: true, text: m.extra.followups[suspect], clip: `${m.clipPrefix}-otazka-${suspect}` }
    }
    return { ok: false, text: 'Táto konfrontácia nikam neviedla. Podozrivý len pokrčil plecami.' }
  }
  if (action === 'code') {
    if (typeof a === 'string' && a.trim() === m.code) {
      return { ok: true, text: m.codeOkText }
    }
    return { ok: false, text: 'Zlý kód. Alarm potichu pípol a čas beží ďalej.' }
  }
  if (action === 'lab') return { ok: true, text: m.labText }
  if (action === 'phone') return { ok: true, text: m.phoneText }
  throw new Error('Taká akcia neexistuje.')
}

const CASES: PripadCaseDef[] = [...PRIPAD_CASES_BASE, ...(PRIPAD_CASES_11_50 as PripadCaseDef[]), EXPERT_CASE, CHATA_CASE]
const EXTRA: PripadCaseExtra[] = [...CASE_EXTRA_BASE, ...(PRIPAD_EXTRA_11_50 as PripadCaseExtra[]), EXPERT_EXTRA, CHATA_EXTRA]

/** Index Expert prípadu a druhého vlajkového prípadu Čaj o ôsmej. */
export const PRIPAD_EXPERT_INDEX = CASES.length - 2
export const PRIPAD_CHATA_INDEX = CASES.length - 1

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
    flagship: flagshipOf(c),
    scene: flagshipOf(c) ? FLAGSHIP[flagshipOf(c) as string].scene : sceneFor(`${c.title} ${c.place} ${c.intro}`),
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
    followups: flagshipOf(c) ? [] : extra.followups,
    premium: c.premium === true,
    expert: i === PRIPAD_EXPERT_INDEX,
    flagship: flagshipOf(c),
    scene: flagshipOf(c) ? FLAGSHIP[flagshipOf(c) as string].scene : sceneFor(`${c.title} ${c.place} ${c.intro}`),
    keyCount: extra.key.length,
    hintCount: 3,
  }
}

/** Text nápovedy zo servera; hintNo je 1..3 (poradie obálok). */
export async function pripadHint(token: string, index: number, hintNo: number) {
  await assertPripadToken(token)
  const { c, extra } = caseAt(index)
  const flag = flagshipOf(c)
  const hints = flag
    ? FLAGSHIP[flag].hints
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
