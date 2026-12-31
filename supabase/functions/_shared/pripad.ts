// Prípad večera na serveri (26. 12. 2026): prípady aj riešenia žijú
// len tu (data/pripadCasesBase.ts + data/pripadCasesExtra.ts), v
// klientskom bundle nie sú. Klient dostane prípad až po PIN-e
// (pripad-pin.ts vydá HMAC token) a bez riešenia: culprit/method/
// motive/place/time/reveal/lie/key sa vydajú až v pripadJudge po
// podaní obvinenia. Možnosti obvinenia (methods/motives/places/times)
// a doplňujúce otázky (followups) idú s prípadom, ako doteraz v UI.
import { assertPripadToken } from './pripad-pin.ts'
import type { Game, Player } from './db.ts'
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
  method: 'Otvoriť trezor správnym kódom',
  methods: [
    'Otvoriť trezor správnym kódom',
    'Vypáčiť trezor páčidlom',
    'Vziať peniaze, kým bol trezor otvorený',
    'Vymeniť obálku s tržbou za prázdnu',
  ],
  motive: 'Splatiť dlhy pod hrozbou exekútora',
  motives: [
    'Splatiť dlhy pod hrozbou exekútora',
    'Pomstiť sa Marte',
    'Získať peniaze na hazard',
    'Poškodiť krčmu',
  ],
  place: 'Kancelária pri trezore',
  places: ['Kancelária pri trezore', 'Sklad', 'Sála pri bare', 'Zadný dvor'],
  time: '21:37',
  times: ['21:20', '21:30', '21:37', '21:45'],
  evidence: [
    { icon: '🔐', kind: 'Fotografia', text: 'Trezor je otvorený a prázdny, zámok ani dvere nie sú poškodené. Záznam trezora: 21:36 dva neúspešné pokusy o kód, ktoré sa líšili len poslednou číslicou, a 21:37 trezor otvorený správnym kódom. Na číselníku je čiastočný odtlačok palca s jazvou. Záznam trezora sa bežne nekontroluje, Marta ho pozrela až dnes.' },
    { icon: '🫆', kind: 'Odtlačok', text: 'Čiastočný odtlačok palca s výraznou jazvou cez stred, z číselníka trezora. Sám osebe nikoho neusvedčí, ale laboratórium ho vie porovnať s kartami zamestnancov.' },
    { icon: '📹', kind: 'Kamera', text: '21:37 postava v modrej pracovnej bunde údržby pri trezore, tvár má odvrátenú od kamery · 21:39 postava odchádza smerom k skladu · Denis aj Marta sú v tom čase na kamere v sále pri hosťoch, Marta o 21:37 stojí pri bare' },
    { icon: '🕐', kind: 'Časová os', text: '21:05 Elena posiela Marte nový kód trezora (správa v Martinom telefóne) · 21:10 Marta kód v trezore prestaví, vkladá tržbu a obálky s 8 000 € na výplaty a zamyká trezor (podľa Marty) · 21:15 Elena odchádza hlavným vchodom (vstupná kamera) · 21:20 Denis v kancelárii s účtenkami, trezor je zatvorený a kancelária odomknutá ako celý večer (podľa Denisa) · 21:30 údržbár odchádza zadnými dverami skladu a vraj ide domov (jeho výpoveď) · 21:34 Denis berie zo skladu prepravky (jeho doplňujúca odpoveď) · 21:36 dva neúspešné pokusy o kód trezora (záznam trezora) · 21:37 postava v bunde pri trezore a trezor sa otvára, Marta aj Denis sú v sále (kamery) · 21:39 postava smeruje k skladu (kamera) · 21:45 Marta nachádza prázdny trezor (podľa Marty)' },
    { icon: '🧪', kind: 'Laboratórium', text: 'Na hrane trezora zostali modré vlákna, akoby sa o ňu niekto oprel rukávom bundy. Vzorka čaká na porovnanie v laboratóriu.' },
    { icon: '📒', kind: 'Dokument', text: 'Účtovná kniha: minulý mesiac chýbalo v trezore spolu 480 €, vždy po malých sumách a vždy krátko po pondelkovej zmene kódu. Marta rozdiely pripisovala chybám pri počítaní. Výplaty sa do trezora vkladajú vždy v pondelok večer v obálkach, takže personál vie, kedy je v ňom najviac hotovosti. Elena rozdiely našla až dnes pri mesačnej uzávierke, zapísala ako „rozdiel na prešetrenie“ a Marte to hneď povedala. V knihe opráv je navyše záznam spred mesiaca, tesne pred prvým chýbajúcim rozdielom: v kancelárii sa opravoval radiátor a Marta si pamätá, že pri oprave otvárala trezor a kód zadávala pred opravárom. Výplaty sa personálu rozdávajú až po záverečnej, preto obálky celý večer ležia v trezore.' },
    { icon: '💬', kind: 'Správy', text: 'Martin telefón, ktorý sama dala vyšetrovaniu k dispozícii. Elena Marte o 21:05: „Nový kód platí od dnešného večera. Nikomu ho nehovor.“ Pred dvoma týždňami sa jej Elena pýtala: „Mám ti aj tento pondelok zmeniť len posledné číslo a zvyšok nechať rovnaký? Raz na to doplatíme.“ Marta odpísala: „Áno, prosím. Inak si ho nezapamätám.“ Jedna staršia správa je v telefóne zmazaná — Marta vraví, že ju zmazala ako zbytočnú — a dá sa obnoviť zo zálohy.' },
    { icon: '👣', kind: 'Fotografia', text: 'Zadný dvor: v čerstvom blate vedú stopy ťažkých pracovných topánok od zadných dverí skladu k plotu a staršie, čiastočne prekryté aj späť k dverám, akoby niekto vonku čakal a potom sa vrátil dnu. Hlavným vchodom v tom čase nikto neodišiel.' },
    { icon: '🗓️', kind: 'Dokument', text: 'Kalendár na stene kancelárie: „Krčma založená 1974.“ Pondelky má Marta zakrúžkované červenou — deň, keď sa mení kód trezora. Pod kalendárom je jej poznámka: „Kód skladu: prvé dve číslice roku založenia a za nimi posledné dve obrátené.“' },
    { icon: '🧥', kind: 'Fotografia', text: 'Fotografia zo skladu, ktorý Marta po objavení prázdneho trezora sama zamkla kódom a odvtedy doň nikto nevošiel. Na vešiaku visí jediná modrá pracovná bunda údržby, veľkosť XL. Na rukáve má rozmazané blato — podľa Marty tam blato včera nebolo. Vo vrecku je prázdna výplatná obálka a upomienka: „Dlžná suma 7 850 €. Splátka do piatka, inak exekútor vymáha celý dlh naraz.“' },
    { icon: '💸', kind: 'Správy', text: 'Denis dlží kamarátovi 2 000 €. Správy v jeho telefóne ukazujú dohodnuté splátky — prvú zaplatil v piatok a kamarát mu poďakoval, že drží slovo.' },
    { icon: '👜', kind: 'Kamera', text: '21:15 Elena odchádza hlavným vchodom s kabelkou · vstupná kamera ju do 21:45 nezachytila vrátiť sa hlavným vchodom. Či sa dalo vrátiť inak, tento záznam sám osebe nevylučuje.' },
  ],
  statements: [
    'O 21:10 som vložila do trezora tržbu aj 8 000 € na výplaty a trezor som zamkla. Kód poznáme len ja a Elena. O 21:45 som išla po výplatné obálky a trezor bol otvorený a prázdny. Nikto z nás by to neurobil. Nikto.',
    'Celý večer som bol v sále, hostia ma videli. Do kancelárie som vošiel len raz, o 21:20, odniesť účtenky. Trezora som sa ani nedotkol. A áno, dlžím peniaze. Ale nekradnem.',
    'Opravoval som zadné dvere skladu. O 21:30 som odišiel a o 21:35 som už bol doma, bývam za rohom. Do kancelárie som večer vôbec nevošiel. Trezor som naposledy videl minulý týždeň.',
    'Kód som Marte poslala správou o 21:05, meníme ho každý pondelok. O 21:15 som odišla hlavným vchodom. V účtovníctve chýba ešte 480 € z minulého mesiaca. To som si všimla až dnes.',
  ],
  reveal: 'Páchateľom je Jozef, údržbár. Kód trezora videl už pred mesiacom, keď v kancelárii opravoval radiátor a Marta pri ňom trezor otvárala — presne pred prvým chýbajúcim rozdielom v účtovnej knihe. Minulý týždeň pri oprave zámku kancelárie si ho len overil: základ kódu sa nemenil, Elena Marte každý pondelok mení len poslednú číslicu, lebo inak by si ho Marta nezapamätala. Správu, v ktorej Marte písal, že pri otváraní trezora pozeral inde, Marta zmazala ako zbytočnú; zo zálohy telefónu sa obnovila a ukazuje, že o kóde vedel. Novú poslednú číslicu však nepoznal. Preto záznam trezora ukazuje o 21:36 dva neúspešné pokusy líšiace sa len poslednou číslicou: skúšal ju po jednej, kým tretí pokus o 21:37 nesedel. Hádanie poslednej číslice sedí na toho, kto poznal len starý kód — Marta aj Elena nový kód poznali presne, tie by hádať nemuseli, a Marta je o 21:37 navyše na kamere v sále pri bare. Rovnako si minulý mesiac po každej pondelkovej zmene kód dohádal a bral z trezora malé sumy — spolu 480 €, ktoré Marta pripisovala chybám pri počítaní, záznam trezora nekontrolovala a Elena ich našla až pri mesačnej uzávierke a hneď ich Marte oznámila. Dnes bol pondelok, v trezore ležali obálky s výplatami, ktoré sa rozdávajú až po záverečnej, a Jozefovi hrozil exekútor, že ak do piatka nezaplatí splátku, bude vymáhať celý dlh 7 850 € naraz — takmer presne toľko, koľko bolo v obálkach. O 21:30 domov neodišiel: zadné dvere skladu, ktoré opravoval, si nechal len na západke, vyšiel na dvor a počkal v tme. Denis bol o 21:34 v sklade po prepravky a bunda tam ešte visela, Jozefa vonku však nevidel; tento odskok zo sály vo výpovedi vynechal zo strachu, že jeho vlastné dlhy a prítomnosť v sklade ho urobia hlavným podozrivým. Bundu si teda niekto vzal až po 21:34. Keď Denis odišiel, Jozef vošiel zadnými dverami, obliekol si jedinú pracovnú bundu údržby, aby zakryl postavu a mal kam strčiť obálky, a blatom z rúk si pritom rozmazal rukáv. V kancelárii, ktorá bola podľa Denisa odomknutá ako celý večer, otvoril trezor, vzal všetky obálky s výplatami aj večernú tržbu a tvár mal odvrátenú od kamery. Kamera ho zachytila o 21:37, dve minúty po čase, keď už mal byť doma, a Denisa aj Martu v tom čase vidieť v sále pri hosťoch. O 21:39 sa Jozef vrátil do skladu, z obálok vybral hotovosť do vreciek, bundu zavesil späť na vešiak a jednu prázdnu výplatnú obálku vo vrecku zabudol; upomienku o dlhu tam nosil celý týždeň a ostatné prázdne obálky odniesol s hotovosťou domov za roh. Zo skladu ušiel cez zadný dvor k plotu, preto sú v blate stopy oboma smermi aj čerstvé smerom k plotu. Keď Marta o 21:45 našla prázdny trezor, sklad sama zamkla kódom a zavolala všetkých štyroch späť do sály — aj Jozefa, ktorý sa vrátil, aby nevzbudil podozrenie. Úprimne: odtlačok, vlákna, blato na rukáve ani stopy na dvore sa presne datovať nedajú a samy osebe by Jozefa neusvedčili. Rozhoduje ich spojenie s časovou osou — hádanie poslednej číslice, kamera o 21:37, Denisovo pozorovanie bundy o 21:34 a bunda s obálkou a upomienkou v zamknutom sklade. Denis síce dlží peniaze, ale splátky platí a v čase krádeže bol v sále. Elena kód poslala a odišla; vstupná kamera ju síce nevylučuje úplne, no nový kód poznala presne a chýbajúcich 480 € sama oznámila. Marta kód poznala presne a o 21:37 bola v sále, takže by poslednú číslicu nehádala. Reťaz ukazuje na jediného človeka: údržbára, ktorý tvrdil, že o 21:35 už bol doma.',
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
    { icon: '📹', kind: 'Kamera', text: 'Kamera na chodbe sníma dvere kuchyne len na okraji záberu. 19:40 postava v červenej bunde vchádza do kuchyne, tvár má odvrátenú · 19:42 postava z kuchyne odchádza. Iná kamera na chate nie je — jedáleň ani kuchyňu nesníma žiadna.' },
    { icon: '🫆', kind: 'Odtlačok', text: 'Na okraji Viktorovej šálky je čiastočný odtlačok palca v mede, akoby niekto miešal med a šálku pritom držal za okraj. Med sa na chate dávkuje kvapkadlom, takže reči o „kvapke medu“ sú pri varení čaju bežné. Sám osebe odtlačok nikoho neusvedčí, ale laboratórium ho vie porovnať.' },
    { icon: '📱', kind: 'Správy', text: 'Viktorov telefón, ktorý zostal pri krbe a chatárka ho odovzdala vyšetrovaniu. Developer mu o 18:50 písal: „Zmluvu podpíšeme zajtra ráno o deviatej cez videohovor, búrka podpis nezastaví. Ponuku držím len do desiatej, potom kupujem pozemok pod vlekom a vaša chata pôjde do dražby.“ V samotnej zmluve o dražbe nič nie je — hrozba dražbou vyzerá ako nátlakový bluf. Jedna staršia správa je zmazaná, dá sa obnoviť.' },
    { icon: '🕐', kind: 'Časová os', text: 'O predaji chaty sa hovorilo už včera večer, všetci na chate o ňom vedeli · 19:30 chatárka varí bylinkový čaj pre Viktora aj pre seba · 19:39 chatárka mieša Viktorovi med a odchádza prestrieť do jedálne · 19:40 postava v červenej bunde v kuchyni pri podnose — čaj už bol pripravený, tu sa čin len dokončil preložením šálok · 19:42 postava z kuchyne odchádza · 19:45 Viktor si berie šálku s odkazom a pije čaj v jedálni · 20:15 Viktor skolabuje a všetci piati sú pri ňom · 20:20 lekárka po telefóne len podozrieva sedatívum, isté to bude až po rozbore: Viktor má spať a zobudí sa najskôr predpoludním, spomienky na večer mu môžu chýbať' },
    { icon: '🗺️', kind: 'Mapa', text: 'Mapa chaty zo zásuvky chatárky — nie je vyvesená pre hostí a hosť ju bežne nevidí: jedáleň, kuchyňa, chodba, pivnica a podkrovie. Z pivnice vedie do podkrovia stará tajná chodba za sudmi. Vedia o nej len domáci: Viktor, chatárka a jej brat, lyžiarsky inštruktor.' },
    { icon: '🗓️', kind: 'Dokument', text: 'Kalendár v jedálni: „Chata založená 1962.“ Pod ním je drobným písmom, nenápadne ako poznámka pre domácich, dopísané: „Kód pivnice: rok založenia odzadu.“' },
    { icon: '✍️', kind: 'Dokument', text: 'Na podnose stáli dve rovnaké šálky a pri tej vpredu ležal odkaz „čaj bez cukru, len med“. Je písaný napodobneným rukopisom, ťahy sú neisté, ako keď niekto píše ľavou rukou, aby jeho rukopis nespoznali. Chatárka píše zoznamy pravou rukou a úplne inak. Viktorova šálka bola navyše označená lyžičkou položenou krížom cez podšálku, aby sa šálky nepomiešali. Druhá šálka zostala na podnose v kuchyni, čaj v nej vychladol nedotknutý.' },
    { icon: '🎧', kind: 'Zvuková nahrávka', text: 'Lucia dala k dispozícii nahrávku z telefónu, ktorý ležal na poličke pri dverách do kuchyne, teda bližšie ku kuchyni než ku krbu. Počuť vietor za oknom, o 19:39 cinkne z kuchyne lyžička o šálku a ženský hlas potichu povie: „Ešte kvapku medu.“ Potom počuť kroky smerom do jedálne a o 19:40 v jedálni zreteľne telefonuje Petra — jej hlas je na nahrávke pri krbe, ďaleko od kuchyne.' },
    { icon: '📸', kind: 'Fotografia', text: 'Fotografia z Luciinho fotoaparátu, ktorý sama poskytla, z jedálne z 19:43. Lucia fotila od krbu a dvere na chodbu mala za chrbtami, preto sú vidieť len v odraze okna — a v nich postava v červenej bunde a na nohách výrazné pruhované lyžiarske ponožky a topánky, aké nosí inštruktor. Tvár v odraze nevidieť.' },
    { icon: '🧪', kind: 'Laboratórium', text: 'Vo zvyšku čaju z Viktorovej šálky je na hladine olejovitý film a čaj vonia sladko po mede aj po niečom horkom. Na okraji šálky aj na podnose zostali červené vlákna. Šálka zostala neumytá, lebo po kolapse sa všetci starali o Viktora a do kuchyne sa nikto nedostal bez povšimnutia ostatných. Vzorka čaká na laboratórium.' },
    { icon: '🧾', kind: 'Dokument', text: 'Bloček z lekárne z inštruktorského batohu v chodbe, ktorý jeho majiteľ sám otvoril pred ostatnými: kvapky na spanie, kúpené včera spolu s medom a bylinkovým čajom pre chatu. Kvapky boli medzi bežným nákupom, akoby si ich nikto nemal všimnúť.' },
    { icon: '📦', kind: 'Fotografia', text: 'V podkroví, kam sa dá dostať len tajnou chodbou z pivnice, je za krabicami schovaná Viktorova kópia zmluvy s developerom, ktorá chýbala zo stola v jedálni, a takmer prázdna fľaštička od kvapiek na spanie — chýba z nej asi tretina. Oboje je položené naraz, akoby to tam niekto odniesol v zhone. Podkrovné okno je zvonku zasnežené a neporušené, ako ukázala kontrola o 20:25, takže tadiaľ nikto nevošiel ani neodišiel.' },
    { icon: '🍾', kind: 'Fotografia', text: 'V pivnici chýba fľaša slivovice a na polici sú čerstvé odtlačky v prachu. Pivnica bola cez deň otvorená a na noc sa zamkla kódom, ktorý poznajú len domáci. Marekove dlhy dokladá upomienka, ktorú mal v batohu, a večer pil len vodu, hoci tvrdil, že nepije vôbec. Chýbajúca fľaša slivovice sa neskôr našla pod jeho posteľou — stopa slivovice je tým uzavretá a s čajom nesúvisí.' },
    { icon: '💬', kind: 'Správy', text: 'Petra sama ukázala svoj telefón. Developerovi písala, aby Viktora netlačil do podpisu, že chatu kúpi sama a súrodencov nechá na chate bývať aj pracovať. Čakala na schválenie úveru, ktoré malo prísť zajtra predpoludním, a súrodenci o jej úvere vedeli — hovorilo sa o ňom už včera. Viktorovi čítala správy, kým bol na terase, a vedela o zajtrajšom podpise.' },
    { icon: '🧥', kind: 'Fotografia', text: 'V chodbe visia dve mokré bundy: Luciina červená, zvonku celá mokrá od snehu a vnútri suchá, a vedľa nej inštruktorova vlastná, mokrá od odhŕňania snehu pri vchode. Na radiátore v chodbe schnú mokré pruhované lyžiarske ponožky, aké vidieť na fotografii z 19:43. Lucia večer fotila hostí bez dovolenia na súťaž.' },
    { icon: '📄', kind: 'Dokument', text: 'Kópie zmluvy ležali na rôznych miestach: na stole v jedálni zostala developerova kópia predbežnej zmluvy a Viktorova kópia zo stola zmizla. Developer kúpi chatu a chatárka s bratom inštruktorom, ktorí na chate bývajú aj pracujú, majú do mesiaca odísť z bývania aj z práce. O predaji sa na chate hovorilo už včera, podpis Viktora na zmluve chýba a ponuka developera platí len do zajtra do desiatej.' },
  ],
  statements: [
    'Viktorovi som o pol ôsmej uvarila bylinkový čaj, ako každý večer. Šálku som nechala na podnose v kuchyni a išla som prestrieť do jedálne. Keď o štvrť na deväť skolaboval, boli sme pri ňom všetci. Ja som hneď volala lekárku. Viktor je pre mňa ako rodina, nikdy by som mu neublížila.',
    'Celý večer som odhŕňal sneh pri vchode, búrka nás úplne odrezala. Do kuchyne som vošiel len po suché ponožky. Viktor pil čaj v jedálni a vyzeral v pohode. Potom zrazu zbledol a zosunul sa zo stoličky. Nina ho chytila ako prvá.',
    'S Marekom sme sedeli pri krbe. Viktor prišiel s čajom o trištvrte na osem a rozprával o predaji chaty. Bol veselý, nič mu nebolo. O štvrť na deväť sa mu zatočila hlava. Všetci sme boli v jedálni, nikto sa k jeho šálke ani nepriblížil.',
    'Ja som celý večer prehrával v kartách a pil som len vodu, čestné pionierske. Viktorov čaj voňal ako lúka po daždi, bylinky a med. Keď skolaboval, myslel som si, že je to vtip. Nebolo. A áno, som nervózny, ale ja som mu do čaju nič nedal.',
    'Fotila som búrku z terasy, kým sa dalo. Moja červená bunda visela celý večer v chodbe, mokrá od snehu. Viktor pil čaj pri krbe a smial sa. Až potom zaspal tak tvrdo, že sme ho nevedeli zobudiť. To nebol obyčajný spánok.',
  ],
  reveal: 'Čaj otrávila Nina, chatárka, ktorá celý večer pomáhala s vyšetrovaním — a pomáhal jej brat Tomáš. Súrodenci na chate bývajú aj pracujú a predaj developerovi by ich do mesiaca pripravil o domov aj prácu. Zmluva sa mala podpísať zajtra ráno o deviatej a developerova ponuka platí len do desiatej; potom by chata išla do dražby. Petra chcela chatu kúpiť sama a nechať ich tam, ale na schválenie úveru čakala do zajtra predpoludním. Ak by Viktor ráno prespal podpis, developer by odišiel a Petra by dostala šancu. Preto nešlo o jed, len o kvapky na spanie, ktoré Tomáš včera kúpil v lekárni spolu s medom a čajom pre chatu. O 19:30 Nina uvarila bylinkový čaj pre Viktora aj pre seba a na podnos postavila dve rovnaké šálky. Do Viktorovej, bez cukru a len s medom, dala kvapky a med zamiešala; preto je na okraji šálky jej odtlačok v mede a v Luciinej nahrávke o 19:39 počuť lyžičku a jej tiché „Ešte kvapku medu“. Potom odišla prestrieť do jedálne, aby ju všetci videli. Šálky však boli rovnaké a Viktor si mohol vziať nesprávnu. Preto o 19:40 vošiel do kuchyne Tomáš v Luciinej červenej bunde — jeho vlastná bola mokrá od odhŕňania snehu a kamera mala ukázať Luciu. Preložil šálky tak, aby tá s kvapkami stála vpredu, a priložil k nej odkaz „čaj bez cukru, len med“, napísaný ľavou rukou napodobneným rukopisom, aby si Viktor vybral práve tú a rukopis nepatril nikomu z nich. Kamera ho zachytila o 19:40 až 19:42 a fotografia z 19:43 ukazuje v odraze okna červenú bundu, ale aj pruhované inštruktorské ponožky a topánky. O 19:45 si Viktor vzal šálku s odkazom a pil čaj v jedálni, veselý a v pohode. Kvapky zabrali pomaly: skolaboval až o 20:15, keď boli pri ňom všetci piati. Alibi na čas kolapsu majú všetci — zločin sa však stal o 19:40 v kuchyni. Keď ostatní Viktora ukladali, Nina v panike odniesla prázdnu fľaštičku aj Viktorovu kópiu zmluvy do podkrovia tajnou chodbou z pivnice, dúfajúc, že ráno nebude čo podpísať a fľaštičku nikto nenájde. Nevedela, že druhá kópia zmluvy zostala na stole v jedálni. Petra síce čítala Viktorovi správy a písala developerovi, ale jej plán potreboval Viktora pri vedomí, aby podpísal jej ponuku. Marek ukradol z pivnice slivovicu a dlží peniaze, no večer sedel pri kartách v jedálni. Lucia fotila hostí bez dovolenia, ale jej bunda bola len požičaná a mokrá visela v chodbe. Laboratórium to uzavrelo: vo zvyšku čaju sú kvapky na spanie, odtlačok v mede patrí Nine a červené vlákna sú z Luciinej bundy, ktorú mal oblečenú Tomáš.',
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
    codeOkText: 'Zámok cvakol. Sklad je otvorený — na vešiaku visí modrá pracovná bunda.',
    evasive: 'Čo vám mám povedať? Odišiel som o 21:30 a o päť minút som bol doma. V kancelárii som nebol.',
    evasiveClip: 'expert-otazka-2b',
    clipPrefix: 'expert',
    labText: 'Laboratórium: čiastočný odtlačok má jazvu cez stred a sedí s kartou zamestnanca s jazvou na palci. Modré vlákna z hrany trezora sú z pracovnej bundy údržby.',
    phoneText: 'Zmazaná správa obnovená zo zálohy Martinho telefónu — Marta ju zmazala ako zbytočnú. Údržbár písal Marte minulý týždeň po oprave zámku: „Zámok kancelárie drží. A neboj sa — keď si otvárala trezor, pozeral som inde.“',
    hints: [
      'Kamera o 21:37 je kľúč. Porovnajte ju s Denisovým pozorovaním zo skladu o 21:34 a s výpoveďou toho, kto tvrdí, že o 21:35 už bol doma.',
      'Trezor nebol vypáčený a záznam ukazuje pokusy líšiace sa len poslednou číslicou. Kto videl starý kód a ako Marta kód mení? Pýtajte sa Marty a Eleny a pozrite telefón v kancelárii.',
      'Spojte odtlačok s jazvou, vlákna z bundy údržby a bundu v sklade. Sklad otvorí kód z kalendára v kancelárii.',
    ],
    scene: 'expert-scena',
  },
  chata: {
    def: CHATA_CASE,
    extra: CHATA_EXTRA,
    confront: { 0: [11], 1: [0, 8, 10], 2: [13], 3: [12], 4: [14] },
    code: '2691',
    codeOkText: 'Zámok cvakol. Pivnica je otvorená — a za sudmi je tajná chodba do podkrovia.',
    evasive: 'Čo vám mám povedať? Čaj som uvarila ako vždy a Viktorovi som hneď pomáhala. Nič viac neviem.',
    evasiveClip: 'chata-otazka-0b',
    clipPrefix: 'chata',
    labText: 'Laboratórium: odtlačok v mede na šálke sedí s kartou osoby, ktorá miešala med. Vo zvyšku čaju sú kvapky na spanie — sedatívum, nie jed — a ležia pod vrstvou medu, zamiešané do čaju už pri miešaní o 19:39, nie pridané neskôr na povrch. Červené vlákna sú z lyžiarskej bundy.',
    phoneText: 'Zmazaná správa obnovená. Developer písal Viktorovi: „A tí dvaja súrodenci nech si balia veci. Výpoveď z bývania aj práce platí do mesiaca od podpisu. Zajtra ráno o deviatej.“',
    hints: [
      'Porovnajte čas kolapsu s časom, keď sa čaj pripravoval a podával. Alibi na jednu chvíľu nemusí platiť na druhú.',
      'Bunda na kamere nemusí patriť tomu, komu sa zdá. Porovnajte fotografiu, odkaz na podnose a veci v chodbe.',
      'Indícia ku kódu pivnice je v jedálni. Mapa chaty zo zásuvky ukáže aj miesta, kam hostia bežne nechodia.',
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
  const idx = caseIndex === undefined || caseIndex === null ? PRIPAD_EXPERT_INDEX : Number(caseIndex)
  const { c } = caseAt(idx)
  await assertPripadAccess(token, idx)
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
/** Zamieša možnosti obvinenia pri vydaní prípadu, aby správna
 *  možnosť nebola vždy na rovnakom mieste zoznamu. */
function shuffled<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export async function pripadGetCase(token: string, index: number) {
  const { c, extra, index: i } = caseAt(index)
  await assertPripadAccess(token, i)
  const mix = !flagshipOf(c)
  return {
    index: i,
    title: c.title,
    intro: c.intro,
    suspects: c.suspects,
    methods: mix ? shuffled(c.methods) : c.methods,
    motives: mix ? shuffled(c.motives) : c.motives,
    places: mix ? shuffled(c.places) : c.places,
    times: mix ? shuffled(c.times) : c.times,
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
  const { c, extra, index: i } = caseAt(index)
  await assertPripadAccess(token, i)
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
  const { c, extra, index: i } = caseAt(index)
  await assertPripadAccess(token, i)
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

// ---------------------------------------------------------------------------
// Miestnosť Prípadu večera (31. 12. 2026): Daniel sa sťažoval, že sa
// k nemu hráči nemôžu pripojiť — Prípad bol len na jednom telefóne
// (mená oddelené čiarkou) a ostatných zastavila PIN brána. Teraz
// hostiteľ po PIN-e vytvorí miestnosť s kódom ako v ostatných hrách,
// partia sa pripojí kódom a menom BEZ PIN-u (PIN je rovnaký aj pre
// údržbu a moderátora, nesmie sa rozdávať) a vyšetrovanie sa všetkým
// synchronizuje cez snapshot v games.asociacie_state.pripad.
// Miestnosť žije v tabuľkách games/players (režim asociacie), takže
// netreba migráciu; bežné akcie hier ju odmietnu (guard v game-core),
// aby kód z domova neskončil v lobby Horúceho symbolu.
// Hosťovský prístup k prípadu: auth 'room:KÓD:tokenHráča' platí len
// pre prípad, ktorý miestnosť práve hrá — zoznam prípadov ani iné
// prípady si hosť bez PIN-u nevytiahne.
// ---------------------------------------------------------------------------

export interface PripadRoomState {
  version: number
  /** Snapshot vyšetrovania z klientského panela (otvorené dôkazy,
   *  časomiera ako endsAt, konfrontácie, obvinenie, výsledok…). */
  snapshot: Record<string, unknown> | null
  createdAt: string
}

function roomOf(game: Game): PripadRoomState | null {
  if (game.mode !== 'asociacie') return null
  const raw = (game.asociacie_state as { pripad?: unknown } | null)?.pripad
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<PripadRoomState>
  return {
    version: typeof r.version === 'number' ? r.version : 0,
    snapshot: r.snapshot && typeof r.snapshot === 'object'
      ? (r.snapshot as Record<string, unknown>)
      : null,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : game.created_at,
  }
}

/** Je táto hra miestnosťou Prípadu? (guard pre bežné akcie hier) */
export function isPripadRoomGame(game: Game): boolean {
  return roomOf(game) !== null
}

/** DB modul sa načítava lenivo: pripad.ts importuje aj jednotkový
 *  test v node, kde jsr:@supabase/supabase-js z db.ts neexistuje. */
let dbMod: typeof import('./db.ts') | null = null
async function db(): Promise<typeof import('./db.ts')> {
  dbMod ??= await import('./db.ts')
  return dbMod
}

function bratislavaDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bratislava',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

async function bumpStats(games: number, players: number, day = bratislavaDay()): Promise<void> {
  try {
    await (await db()).supabase.rpc('increment_daily_stats', { p_day: day, p_games: games, p_players: players })
  } catch {
    // Štatistika je len doplnok — ticho ignorovať.
  }
}

const isTestName = (name: string) => /^zz/i.test(name.trim())
const isTestPlayer = (testMode: unknown, name: string) => testMode === true || isTestName(name)

/** Testovacia partia sa do štatistík neráta nikdy (Daniel 31. 12.
 *  2026) — ak test vstúpi do započítanej miestnosti, spätne sa
 *  odpočíta partia aj hráči pred ním, ako v ostatných hrách. */
async function markRoomTestAndUncount(game: Game, playersBefore: Player[]): Promise<void> {
  if (game.is_test) return
  try {
    const { data, error } = await (await db()).supabase
      .from('games')
      .update({ is_test: true })
      .eq('id', game.id)
      .or('is_test.is.null,is_test.eq.false')
      .select('id')
      .maybeSingle()
    if (error || !data) return
    game.is_test = true
    const byDay = new Map<string, { games: number; players: number }>()
    const add = (day: string, g: number, p: number) => {
      const row = byDay.get(day) ?? { games: 0, players: 0 }
      row.games += g
      row.players += p
      byDay.set(day, row)
    }
    add(bratislavaDay(new Date(game.created_at)), -1, 0)
    for (const pl of playersBefore) {
      if (pl.is_bot || isTestName(pl.name)) continue
      add(bratislavaDay(new Date(pl.created_at)), 0, -1)
    }
    await Promise.all([...byDay.entries()].map(([day, row]) => bumpStats(row.games, row.players, day)))
  } catch {
    // Odpočet je poistka, nie dôvod zhodiť pripojenie.
  }
}

function validateRoomName(name: unknown): string {
  const clean = typeof name === 'string' ? name.trim() : ''
  if (clean.length < 2) throw new Error('Meno musí mať aspoň 2 znaky, nech ťa kamaráti spoznajú.')
  if (clean.length > 20) throw new Error('Meno môže mať najviac 20 znakov.')
  return clean
}

async function fetchRoomGame(code: unknown): Promise<{ game: Game; room: PripadRoomState }> {
  if (!(await db()).isValidGameCode(code)) throw new Error('Miestnosť s týmto kódom neexistuje.')
  const { data, error } = await (await db()).supabase
    .from('games')
    .select('*')
    .eq('code', String(code).trim().toUpperCase())
    .maybeSingle()
  const room = data ? roomOf(data as Game) : null
  if (error || !data || !room) throw new Error('Miestnosť s týmto kódom neexistuje.')
  return { game: data as Game, room }
}

async function fetchRoomPlayers(gameId: string, activeOnly = true): Promise<Player[]> {
  let q = (await db()).supabase.from('players').select('*').eq('game_id', gameId)
  if (activeOnly) q = q.eq('active', true)
  const { data, error } = await q.order('created_at', { ascending: true })
  if (error) throw new Error('Miestnosť sa nepodarilo načítať.')
  return (data ?? []) as Player[]
}

async function touchRoomPlayer(playerId: string): Promise<void> {
  try {
    await (await db()).supabase.from('players').update({ last_seen_at: new Date().toISOString() }).eq('id', playerId)
  } catch {
    // Bez stĺpca heartbeat len chýba, pripojenie beží ďalej.
  }
}

async function authRoomPlayer(
  code: unknown,
  playerToken: unknown,
): Promise<{ game: Game; room: PripadRoomState; me: Player }> {
  const { game, room } = await fetchRoomGame(code)
  if (typeof playerToken !== 'string' || !playerToken) {
    throw new Error('Tento telefón v miestnosti nie je prihlásený.')
  }
  const { data, error } = await (await db()).supabase
    .from('players')
    .select('*')
    .eq('game_id', game.id)
    .eq('token_hash', await (await db()).hashToken(playerToken))
    .eq('active', true)
    .maybeSingle()
  if (error || !data) throw new Error('Tento telefón v miestnosti nie je prihlásený.')
  return { game, room, me: data as Player }
}

/** Prístup k prípadu: PIN token (hostiteľ/sólo) alebo hosťovský
 *  'room:KÓD:token' — ten platí len pre prípad, ktorý miestnosť
 *  práve hrá podľa snapshotu. */
async function assertPripadAccess(auth: string, caseIndex: number): Promise<void> {
  if (typeof auth === 'string' && auth.startsWith('room:')) {
    const rest = auth.slice('room:'.length)
    const sep = rest.indexOf(':')
    if (sep < 0) throw new Error('Prístup do miestnosti vypršal — pripoj sa znova kódom.')
    const { room } = await authRoomPlayer(rest.slice(0, sep), rest.slice(sep + 1))
    const current = room.snapshot?.caseIdx
    if (typeof current !== 'number' || current !== caseIndex) {
      throw new Error('Tento prípad vaša miestnosť práve nehrá.')
    }
    return
  }
  await assertPripadToken(auth)
}

/** Patrí kód miestnosti Prípadu? Domovské „Pripojiť sa kódom“ aj QR
 *  podľa toho hosťa pošlú do Prípadu namiesto bežnej hry. */
export async function pripadRoomInfo(code: string): Promise<{ isPripad: boolean }> {
  if (!(await db()).isValidGameCode(code)) return { isPripad: false }
  const { data } = await (await db()).supabase
    .from('games')
    .select('mode, asociacie_state')
    .eq('code', String(code).trim().toUpperCase())
    .maybeSingle()
  return { isPripad: !!data && roomOf(data as Game) !== null }
}

/** Hostiteľ (po PIN-e) vytvorí miestnosť a dostane kód pre partiu. */
export async function pripadCreateRoom(
  token: string,
  name: string,
  testMode?: boolean,
): Promise<{ code: string; playerToken: string; playerId: string; name: string; isHost: boolean }> {
  await assertPripadToken(token)
  const clean = validateRoomName(name)
  let game: Game | null = null
  let code = ''
  for (let attempt = 0; attempt < 8; attempt++) {
    code = (await db()).generateGameCode()
    const { data, error } = await (await db()).supabase
      .from('games')
      .insert({
        code,
        status: 'lobby',
        mode: 'asociacie',
        duration_seconds: null,
        ends_at: null,
        round: 1,
        target_score: null,
        asociacie_state: {
          pripad: { version: 0, snapshot: null, createdAt: new Date().toISOString() },
        },
      })
      .select()
      .single()
    if (!error && data) {
      game = data as Game
      break
    }
    if (error && (error as { code?: string }).code !== '23505') {
      console.error('pripadCreateRoom insert zlyhal:', JSON.stringify(error))
      throw new Error('Miestnosť sa nepodarilo vytvoriť.')
    }
  }
  if (!game) throw new Error('Miestnosť sa nepodarilo vytvoriť.')
  const playerToken = (await db()).generateToken()
  const { data: player, error: playerError } = await (await db()).supabase
    .from('players')
    .insert({
      game_id: game.id,
      name: clean,
      token_hash: await (await db()).hashToken(playerToken),
      is_host: true,
      is_bot: false,
      active: true,
    })
    .select()
    .single()
  if (playerError || !player) throw new Error('Hráča sa nepodarilo pridať.')
  await (await db()).supabase.from('games').update({ host_player_id: (player as Player).id }).eq('id', game.id)
  await touchRoomPlayer((player as Player).id)
  if (isTestPlayer(testMode, clean)) {
    await (await db()).supabase.from('games').update({ is_test: true }).eq('id', game.id)
  } else {
    await bumpStats(1, 1)
  }
  return { code, playerToken, playerId: (player as Player).id, name: clean, isHost: true }
}

/** Pripojenie partie kódom a menom — bez PIN-u, aj počas vyšetrovania
 *  (neskorý hosť skočí rovno do rozbehnutého prípadu). Rovnaké meno
 *  po odpojení/refreshi sa vráti na svoje miesto, aktívne meno
 *  druhý telefón nepreberie. */
export async function pripadJoinRoom(
  code: string,
  name: string,
  testMode?: boolean,
): Promise<{ code: string; playerToken: string; playerId: string; name: string; isHost: boolean }> {
  const clean = validateRoomName(name)
  const { game } = await fetchRoomGame(code)
  const all = await fetchRoomPlayers(game.id, false)
  const active = all.filter((p) => p.active && !p.is_bot)
  const existing = all.find((p) => !p.is_bot && p.name.toLowerCase() === clean.toLowerCase())
  const joiningTest = isTestPlayer(testMode, clean)
  const alreadyTest = game.is_test === true || all.some((p) => !p.is_bot && isTestName(p.name))

  if (existing) {
    const lastSeen = existing.last_seen_at ? Date.parse(existing.last_seen_at) : 0
    if (existing.active && Date.now() - lastSeen < 90_000) {
      throw new Error('Toto meno už v miestnosti je. Vyber si iné.')
    }
    // Návrat po refreshi/odpojení: nový token, rovnaké miesto aj hostiteľstvo.
    const playerToken = (await db()).generateToken()
    const { error } = await (await db()).supabase
      .from('players')
      .update({ token_hash: await (await db()).hashToken(playerToken), active: true })
      .eq('id', existing.id)
    if (error) throw new Error('Pripojenie sa nepodarilo — skús to znova.')
    await touchRoomPlayer(existing.id)
    if (joiningTest && !alreadyTest) {
      await markRoomTestAndUncount(game, all.filter((p) => p.id !== existing.id))
    }
    return {
      code: game.code,
      playerToken,
      playerId: existing.id,
      name: existing.name,
      isHost: existing.is_host,
    }
  }

  if (active.length >= 10) throw new Error('Miestnosť je plná (najviac 10 hráčov).')
  const playerToken = (await db()).generateToken()
  const { data: player, error } = await (await db()).supabase
    .from('players')
    .insert({
      game_id: game.id,
      name: clean,
      token_hash: await (await db()).hashToken(playerToken),
      is_host: false,
      is_bot: false,
      active: true,
    })
    .select()
    .single()
  if (error || !player) throw new Error('Hráča sa nepodarilo pridať.')
  // Rekontrola kapacity po inserte (súbežné pripojenia).
  const after = await fetchRoomPlayers(game.id)
  if (after.filter((p) => !p.is_bot).length > 10) {
    await (await db()).supabase.from('players').delete().eq('id', (player as Player).id)
    throw new Error('Miestnosť je plná (najviac 10 hráčov).')
  }
  await touchRoomPlayer((player as Player).id)
  if (joiningTest || alreadyTest) {
    if (joiningTest && !alreadyTest) await markRoomTestAndUncount(game, all)
  } else {
    await bumpStats(0, 1)
  }
  return { code: game.code, playerToken, playerId: (player as Player).id, name: clean, isHost: false }
}

/** Stav miestnosti pre polling panela: hráči + snapshot vyšetrovania. */
export async function pripadRoomState(code: string, playerToken: string) {
  const { game, room, me } = await authRoomPlayer(code, playerToken)
  await touchRoomPlayer(me.id)
  const players = await fetchRoomPlayers(game.id)
  return {
    code: game.code,
    status: game.status,
    me: { id: me.id, name: me.name, isHost: me.is_host },
    players: players
      .filter((p) => !p.is_bot)
      .map((p) => ({ id: p.id, name: p.name, isHost: p.is_host })),
    version: room.version,
    snapshot: room.snapshot,
  }
}

/** Zápis snapshotu vyšetrovania. Verzia rastie s každou akciou
 *  ktoréhokoľvek hráča; starší zápis (súbeh dvoch telefónov) server
 *  odmietne vrátením aktuálnej verzie a klient si stav dotiahne. */
export async function pripadRoomSync(
  code: string,
  playerToken: string,
  version: number,
  snapshot: Record<string, unknown> | null,
): Promise<{ version: number; accepted: boolean }> {
  const { game, room, me } = await authRoomPlayer(code, playerToken)
  // Pauza (31. 12. 2026): zapnúť/vypnúť ju smie len hostiteľ a počas
  // nej server odmieta zápisy vyšetrovania od ostatných — časomiera
  // stojí (snapshot nesie pausedLeft namiesto endsAt).
  const wasPaused = room.snapshot?.paused === true
  const isPaused = snapshot?.paused === true
  if (wasPaused !== isPaused && !me.is_host) {
    return { version: room.version, accepted: false }
  }
  if (wasPaused && isPaused && !me.is_host) {
    return { version: room.version, accepted: false }
  }
  const v = Number(version)
  if (!Number.isInteger(v) || v <= room.version) {
    return { version: room.version, accepted: false }
  }
  if (snapshot !== null && (typeof snapshot !== 'object' || Array.isArray(snapshot))) {
    throw new Error('Neplatný stav vyšetrovania.')
  }
  if (snapshot && JSON.stringify(snapshot).length > 60_000) {
    throw new Error('Stav vyšetrovania je príliš veľký.')
  }
  const caseIdx = snapshot?.caseIdx
  if (caseIdx !== null && caseIdx !== undefined) caseAt(caseIdx)
  const status = snapshot?.result ? 'finished' : caseIdx != null ? 'playing' : 'lobby'
  const next: PripadRoomState = { ...room, version: v, snapshot }
  // CAS na verzii: zápis prejde len, ak medzitým nikto nezapísal novší.
  const { data, error } = await (await db()).supabase
    .from('games')
    .update({ asociacie_state: { pripad: next }, status })
    .eq('id', game.id)
    .eq('asociacie_state->pripad->>version', String(room.version))
    .select('id')
    .maybeSingle()
  if (error) throw new Error('Stav sa nepodarilo uložiť — skús to znova.')
  if (!data) {
    const fresh = await fetchRoomGame(code)
    return { version: fresh.room.version, accepted: false }
  }
  return { version: v, accepted: true }
}

/** Odchod z miestnosti. Hostiteľstvo prejde na najskôr pripojeného,
 *  prázdna miestnosť sa zmaže. */
export async function pripadLeaveRoom(code: string, playerToken: string): Promise<{ ok: boolean }> {
  const { game, me } = await authRoomPlayer(code, playerToken)
  await (await db()).supabase.from('players').update({ active: false, is_host: false }).eq('id', me.id)
  const remaining = (await fetchRoomPlayers(game.id)).filter((p) => !p.is_bot)
  if (remaining.length === 0) {
    await (await db()).supabase.from('games').delete().eq('id', game.id)
    return { ok: true }
  }
  if (me.is_host && !remaining.some((p) => p.is_host)) {
    await (await db()).supabase.from('players').update({ is_host: true }).eq('id', remaining[0].id)
    await (await db()).supabase.from('games').update({ host_player_id: remaining[0].id }).eq('id', game.id)
  }
  return { ok: true }
}
