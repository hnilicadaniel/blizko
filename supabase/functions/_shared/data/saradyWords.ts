// Banka hry Šarády (31. 12. 2026, zaklikaná brožúra 38/38).
// LEN SERVER: tajné slovo sa hádajúcim do klienta nikdy neposiela,
// klient dostane len kategóriu/spôsob a body (predvádzajúci aj slovo).
// Kategórie podľa brožúry: zvieratá, povolania, filmy, jedlá, športy,
// krčmové/párty frázy, slovenské príslovia a porekadlá. Zvieratá,
// povolania a jedlá sa berú z existujúcej serverovej knižnice
// (chameleonWords.ts, auditovaná 13. 12. 2026), filmy/športy/frázy/
// príslovia sú vlastné zoznamy nižšie. Všetko splniteľné v sede pri
// stole: predvádza sa rukami, kreslením alebo opisom, nič sa nemusí
// robiť postojačky ani s rekvizitami.
// Obtiažnosť 1/2/3 = body. Pri prevzatých slovách ju určuje dĺžka
// (ako v Čmáranici), pri vlastných zoznamoch je zaradená ručne.
// adult = alkoholové/dospelácke: rodinný režim ich vyradí.

import { CHAMELEON_WORDS, chameleonCategoryParent } from './chameleonWords.ts'

export type SaradyCategory =
  | 'zvierata'
  | 'povolania'
  | 'filmy'
  | 'jedla'
  | 'sporty'
  | 'krcmove'
  | 'prislovia'

export const SARADY_CATEGORIES: { id: SaradyCategory; label: string }[] = [
  { id: 'zvierata', label: '🐾 Zvieratá' },
  { id: 'povolania', label: '💼 Povolania' },
  { id: 'filmy', label: '🎬 Filmy' },
  { id: 'jedla', label: '🍽️ Jedlá' },
  { id: 'sporty', label: '⚽ Športy' },
  { id: 'krcmove', label: '🍻 Krčmové a párty frázy' },
  { id: 'prislovia', label: '📜 Príslovia a porekadlá' },
]

export interface SaradyWord {
  word: string
  category: SaradyCategory
  difficulty: 1 | 2 | 3
  adult?: boolean
}

function byLength(word: string): 1 | 2 | 3 {
  const len = [...word].length
  return len <= 5 ? 1 : len <= 8 ? 2 : 3
}

// Alkoholové nápoje z kategórie napoj (rodinný režim ich vyradí).
// Nealkoholické nápoje (káva, čaj, limonáda…) ostávajú v jedlách.
const ALCOHOL = new Set([
  'absint', 'amaretto', 'aperol', 'baileys', 'becherovka', 'borovička',
  'bourbon', 'brandy', 'burčiak', 'cabernet', 'caipirinha', 'campari',
  'chardonnay', 'cider', 'cointreau', 'daiquiri', 'demänovka', 'fernet',
  'frizzante', 'gin', 'grappa', 'grog', 'hruškovica', 'jägermeister',
  'kahlua', 'lambrusco', 'likér', 'limoncello', 'madeira', 'margarita',
  'marhuľovica', 'martini', 'medovina', 'merlot', 'metaxa', 'mezcal',
  'mojito', 'negroni', 'pinot', 'pivo', 'prosecco', 'punč', 'pálenka',
  'raki', 'rizling', 'rosé', 'rum', 'sambuca', 'sauvignon', 'sekt',
  'slivovica', 'tequila', 'tramín', 'vermút', 'vodka', 'víno', 'whisky',
  'čerešňovica', 'šampanské',
])

const fromLibrary: SaradyWord[] = []
for (const w of CHAMELEON_WORDS) {
  const parent = chameleonCategoryParent(w.category)
  if (parent === 'zviera') {
    fromLibrary.push({ word: w.word, category: 'zvierata', difficulty: byLength(w.word) })
  } else if (
    w.category === 'povolanie' ||
    w.category === 'remeselnik' ||
    w.category === 'zdravotnik'
  ) {
    fromLibrary.push({ word: w.word, category: 'povolania', difficulty: byLength(w.word) })
  } else if (parent === 'jedlo') {
    fromLibrary.push({
      word: w.word,
      category: 'jedla',
      difficulty: byLength(w.word),
      ...(ALCOHOL.has(w.word) ? { adult: true } : {}),
    })
  }
}

function own(
  category: SaradyCategory,
  lists: [string[], string[], string[]],
  adultWords: string[] = [],
): SaradyWord[] {
  const adult = new Set(adultWords)
  const out: SaradyWord[] = []
  lists.forEach((list, i) => {
    for (const word of list) {
      out.push({
        word,
        category,
        difficulty: (i + 1) as 1 | 2 | 3,
        ...(adult.has(word) ? { adult: true } : {}),
      })
    }
  })
  return out
}

// --- 🎬 Filmy (slovenské názvy, ako ich partia pozná) -----------------
const FILMY = own('filmy', [
  [
    'Titanic', 'Avatar', 'Shrek', 'Harry Potter', 'Sám doma', 'Mrazík',
    'Batman', 'Spider-Man', 'Superman', 'Frozen', 'Hľadá sa Nemo',
    'Lev kráľ', 'Mimoni', 'Madagaskar', 'Doba ľadová', 'Kung Fu Panda',
    'Piráti z Karibiku', 'James Bond', 'Rambo', 'Rocky', 'Terminátor',
    'Jurský park', 'E.T. mimozemšťan', 'Forrest Gump', 'Vykúpenie z väznice Shawshank',
    'Krstný otec', 'Pulp Fiction', 'Matrix', 'Gladiátor', 'Braveheart',
    'Pán prsteňov', 'Hobit', 'Hviezdne vojny', 'Indiana Jones',
    'Návrat do budúcnosti', 'Krotitelia duchov', 'Top Gun', 'Dirty Dancing',
    'Pretty Woman', 'Pelíšky', 'Vesničko má středisková', 'Slunce, seno, jahody',
    'Tři oříšky pro Popelku', 'Perinbaba', 'Soľ nad zlato',
  ],
  [
    'Zelená míľa', 'Schindlerov zoznam', 'Zachráňte vojaka Ryana',
    'Temný rytier', 'Počiatok', 'Interstellar', 'Gravitácia', 'Marťan',
    'Votrelec', 'Predátor', 'Čeľuste', 'Psycho', 'Osvietenie',
    'Mlčanie jahniat', 'Sedem', 'Klub bitkárov', 'Americká krása',
    'Requiem za sen', 'Trainspotting', 'Amélia z Montmartru',
    'Nedotknuteľní', 'Bohovia sa museli zblázniť', 'Štvrtá hviezda',
    'Čiara', 'Trhlina', 'Sviňa', 'Invalid', 'Kandidát', 'Únos',
    'Obchod na korze', 'Jánošík', 'Zbojník Jurko', 'Pacho, hybský zbojník',
    'S tebou ma baví svet', 'Marečku, podejte mi pero', 'Jáchyme, hoď ho do stroje',
    'Vrchní, prchni', 'Postřižiny', 'Ostře sledované vlaky', 'Hoří, má panenko',
    'Kráľ Šumavy', 'Posledný Mohykán', 'Tanec s vlkmi', 'Statečné srdce',
    'Vojak Ryan', 'Čierna labuť', 'La La Land', 'Bohemian Rhapsody',
  ],
  [
    'Mulholland Drive', 'Memento', 'Donnie Darko', 'Eternal Sunshine',
    'Blade Runner', '2001: Vesmírna odysea', 'Mechanický pomaranč',
    'Taxikár', 'Zúriaci býk', 'Goodfellas', 'Casino', 'Heat',
    'L.A. Prísne tajné', 'Zodiac', 'Väzňovia', 'Sicario', 'Parazit',
    'Starý chlapec', 'Spomienky na vraždu', 'Sedem samurajov',
    'Rašómon', 'Tokijský príbeh', 'Stalker', 'Andrej Rubľov',
    'Persona', 'Siedma pečať', 'Divoké jahody', 'Osem a pol',
    'Sladký život', 'Zväčšenina', 'Diskrétny pôvab buržoázie',
    'Pravidlá hry', 'Hirošima, moja láska', 'Vlani v Marienbade',
    'Slávnosť v botanickej záhrade', 'Vtáčkovia, siroty a blázni',
    '322', 'Obrazy starého sveta', 'Slnko v sieti', 'Kým sa skončí táto noc',
    'Drak sa vracia', 'Zmluva s diablom', 'Noc s mačkou', 'Boxer a smrť',
  ],
])

// --- ⚽ Športy ---------------------------------------------------------
const SPORTY = own('sporty', [
  [
    'futbal', 'hokej', 'tenis', 'basketbal', 'volejbal', 'plávanie',
    'beh', 'cyklistika', 'lyžovanie', 'korčuľovanie', 'box', 'karate',
    'judo', 'golf', 'bowling', 'šípky', 'biliard', 'šach', 'stolný tenis',
    'bedminton', 'hádzaná', 'atletika', 'gymnastika', 'veslovanie',
    'kanoistika', 'horolezectvo', 'rybolov', 'poľovníctvo', 'jazdectvo',
    'motokros', 'formulové preteky', 'skateboarding', 'snowboarding',
    'surfovanie', 'potápanie', 'parašutizmus', 'lukostreľba', 'šerm',
    'zápasenie', 'vzpieranie', 'triatlon', 'maratón', 'sprint',
  ],
  [
    'biatlon', 'bežecké lyžovanie', 'skoky na lyžiach', 'krasokorčuľovanie',
    'rýchlokorčuľovanie', 'sánkovanie', 'boby', 'curling', 'florbal',
    'futsal', 'plážový volejbal', 'nohejbal', 'squash', 'padel',
    'americký futbal', 'ragby', 'baseball', 'softbal', 'kriket',
    'lakros', 'vodné pólo', 'synchronizované plávanie', 'skoky do vody',
    'moderný päťboj', 'športová streľba', 'taekwondo', 'kung-fu',
    'aikido', 'sumo', 'mma', 'kickbox', 'thajský box', 'capoeira',
    'parkour', 'bouldering', 'orientačný beh', 'športový tanec',
    'krasojazda', 'drezúra', 'dostihy', 'preteky chrtov',
  ],
  [
    'hurling', 'kabaddi', 'sepak takraw', 'bossaball', 'footgolf',
    'discgolf', 'petanque', 'boccia', 'goalball', 'showdown',
    'floorball vozíčkarov', 'para hokej', 'boccia párov', 'tchoukball',
    'korfbal', 'netbal', 'rounders', 'pesäpallo', 'bandy', 'rinkball',
    'podvodné ragby', 'podvodný hokej', 'extrémne žehlenie',
    'súťaž v nosení manželky', 'hod gumákom', 'hod kladivom',
    'hod oštepom', 'vrh guľou', 'skok o žrdi', 'trojskok',
    'chôdza na 50 kilometrov', 'desaťboj', 'sedemboj', 'rýchla chôdza',
    'športové lezenie na rýchlosť', 'drytooling', 'freediving',
    'apnoe', 'synchronizované korčuľovanie', 'short track',
  ],
])

// --- 🍻 Krčmové a párty frázy (v sede pri stole) ----------------------
const KRCMOVE_ADULT = [
  'objednávanie ďalšieho piva', 'runda pre celý stôl', 'prípitok na zdravie',
  'panák na rozlúčku', 'borovička po jedle', 'pivo na ex', 'poldeci do druhej nohy',
  'zapíjanie výhry', 'zapíjanie prehry', 'krčmová hádka o politike',
  'spievanie ľudovky po polnoci', 'tancovanie na stole', 'opitý telefonát bývalej',
  'zabudnutý účet', 'platenie na sekeru', 'výhovorka pred manželkou',
  'cesta domov po štyroch', 'ranná opica', 'vyprošťovák', 'posledné pivo',
  'ešte jedno a ideme', 'barman, ktorý pozná tvoju objednávku',
  'hádka, kto platí rundu', 'stávka o pivo', 'prehratá stávka',
  'krčmový filozof', 'rozprávanie o starých časoch', 'vychvaľovanie sa',
  'žiarlivostná scéna', 'balenie pri bare', 'odmietnutý tanec',
  'karaoke po troch pivách', 'falošný spev', 'objímanie cudzích ľudí',
  'sľubovanie, že od zajtra nepiješ', 'hľadanie kľúčov od domu',
  'spánok na stole', 'zvracanie do kvetináča', 'stratený mobil v krčme',
  'zabudnutá bunda v krčme', 'plánovanie podnikania pri pive',
  'filozofovanie o zmysle života o tretej ráno',
]
const KRCMOVE = own(
  'krcmove',
  [
    [
      'platenie účtu', 'objednávanie jedla', 'čakanie na čašníka',
      'hľadanie voľného stola', 'rezervácia stola', 'pozeranie futbalu v telke',
      'fandenie pri zápase', 'hádka o futbale', 'hraní šípok', 'hraní biliardu',
      'kartová hra pri stole', 'rozprávanie vtipu', 'smiech celej partie',
      'fotenie partie', 'selfie s kamarátmi', 'narodeninová oslava',
      'sfúknutie sviečok na torte', 'rozbaľovanie darčeka', 'prípitok nealko',
      'tancovanie pri stole', 'karaoke', 'spievanie refrénu', 'tlieskanie do rytmu',
      'hraní na gitare', 'rozprávanie príhody z dovolenky', 'ukazovanie fotiek z dovolenky',
      'hádanie, kto príde neskoro', 'čakanie na oneskorenca', 'telefonovanie kamarátovi',
      'písanie správy pod stolom', 'hľadanie signálu', 'nabíjanie mobilu v krčme',
      'dohadovanie odvozu domov', 'volanie taxíka', 'lúčenie sa pri dverách',
      'objímanie na rozlúčku', 'sľub, že sa čoskoro stretneme', 'plánovanie výletu',
      'dohadovanie grilovačky', 'spomínanie na školu', 'rozprávanie o práci',
      'sťažovanie sa na šéfa', 'chválenie jedla', 'ochutnávanie cudzieho jedla',
      'kradnutie hranoliek z cudzieho taniera', 'posledný kúsok pizze',
      'hádka o posledný kúsok', 'delenie sa o dezert',
    ],
    [
      'objednávanie ďalšieho piva', 'runda pre celý stôl', 'prípitok na zdravie',
      'panák na rozlúčku', 'borovička po jedle', 'pivo na ex',
      'zapíjanie výhry', 'zapíjanie prehry', 'krčmová hádka o politike',
      'spievanie ľudovky po polnoci', 'opitý telefonát bývalej',
      'zabudnutý účet', 'platenie na sekeru', 'výhovorka pred manželkou',
      'ranná opica', 'posledné pivo', 'ešte jedno a ideme',
      'hádka, kto platí rundu', 'stávka o pivo', 'prehratá stávka',
      'krčmový filozof', 'rozprávanie o starých časoch', 'vychvaľovanie sa',
      'karaoke po troch pivách', 'falošný spev', 'objímanie cudzích ľudí',
      'hľadanie kľúčov od domu', 'stratený mobil v krčme', 'zabudnutá bunda v krčme', 'plánovanie podnikania pri pive',
  'filozofovanie o zmysle života o tretej ráno',
      'rozprávanie vtipu, ktorý nikto nepochopil', 'vtip bez pointy',
      'smiech na vlastnom vtipe', 'opakovanie tej istej príhody',
      'prerušovanie rozprávača', 'dokončovanie cudzej vety',
      'hádka o tom, ako to naozaj bolo', 'ukazovanie jazvy',
      'chválenie sa starým autom', 'porovnávanie mobilov',
      'ukazovanie videa mačky', 'posielanie meme do skupiny',
      'čítanie správ nahlas', 'hlasová správa od mamy',
    ],
    [
      'poldeci do druhej nohy', 'tancovanie na stole', 'cesta domov po štyroch',
      'vyprošťovák', 'barman, ktorý pozná tvoju objednávku',
      'žiarlivostná scéna', 'balenie pri bare', 'odmietnutý tanec',
      'sľubovanie, že od zajtra nepiješ', 'spánok na stole',
      'zvracanie do kvetináča', 'filozofovanie o zmysle života o tretej ráno',
      'plánovanie podnikania pri pive', 'vymýšľanie názvu kapely',
      'sľubovanie spoločnej dovolenky, ktorá nikdy nebude',
      'dohadovanie svadby po dvoch týždňoch známosti',
      'rozoberanie vzťahov celej partie', 'tajné dohadovanie prekvapenia',
      'predstieranie, že počúvaš', 'prikyvovanie bez počúvania',
      'hľadanie výhovorky na odchod', 'nenápadný útek z oslavy',
      'schovávanie sa pred bývalým', 'predstieranie telefonátu',
      'hľadanie toalety v cudzom byte', 'zamknutý na záchode',
      'rozliaty nápoj na nohavice', 'kečup na bielej košeli',
      'čkanie, ktoré nechce prestať', 'kýchanie do cudzieho jedla',
      'škvrna od vína na obruse', 'rozbitý pohár', 'prevrhnutá stolička',
      'zaseknutý zips', 'topánka, ktorá tlačí', 'tancovanie v ponožkách',
      'spev, pri ktorom susedia búchajú na stenu',
      'polnočné objednávanie pizze', 'hľadanie otvorenej benzínky',
      'dohadovanie, kto šoféruje domov', 'losovanie o šoféra',
    ],
  ],
  KRCMOVE_ADULT,
)

// --- 📜 Slovenské príslovia a porekadlá --------------------------------
const PRISLOVIA = own('prislovia', [
  [
    'Bez práce nie sú koláče', 'Kto druhému jamu kope, sám do nej spadne',
    'Ráno múdrejšie večera', 'Dvakrát meraj a raz rež',
    'Kto sa smeje naposledy, ten sa smeje najlepšie',
    'Jablko nepadá ďaleko od stromu', 'Tichá voda brehy myje',
    'Kto neskoro chodí, sám sebe škodí', 'Lepší vrabec v hrsti ako holub na streche',
    'Čo môžeš urobiť dnes, neodkladaj na zajtra', 'Kto hľadá, nájde',
    'Hlad je najlepší kuchár', 'Zdravie je najväčšie bohatstvo',
    'Čas sú peniaze', 'Peniaze nie sú všetko', 'Láska hory prenáša',
    'Kde je vôľa, tam je cesta', 'Trpezlivosť ruže prináša',
    'Pomaly ďalej zájdeš', 'Kto rýchlo dáva, dvakrát dáva',
    'Darovanému koňovi na zuby nepozeraj', 'Všade dobre, doma najlepšie',
    'Aká matka, taká Katka', 'Aký otec, taký syn', 'Vrana k vrane sadá',
    'Rovný rovného si hľadá', 'Protiklady sa priťahujú',
    'Čo oči nevidia, srdce nebolí', 'Ďaleko od očí, ďaleko od srdca',
    'Kto mlčí, ten svedčí', 'Mlčať je zlato', 'Slovo robí chlapa',
    'Sľuby sa sľubujú, blázni sa radujú', 'Kto klame, ten kradne',
    'Lož má krátke nohy', 'Pravda vždy vyjde najavo',
    'Nechváľ deň pred večerom', 'Nerob druhým to, čo nechceš, aby robili tebe',
    'Kto chce psa biť, palicu si nájde', 'Pes, ktorý šteká, nehryzie',
    'Keď vtáčka lapajú, pekne mu spievajú', 'Hovoriť striebro, mlčať zlato',
    'Kto sa bojí, nesmie do lesa', 'Strach má veľké oči',
    'Odvážnemu šťastie praje', 'Šťastie praje pripraveným',
  ],
  [
    'Kto šetrí, má za tri', 'Groš ku grošu, budú zlaté dukáty',
    'Lakomec aj vlastnej duše ľutuje', 'Bohatstvo bez zdravia je nič',
    'Chudoba cti netratí', 'Kto nemá v hlave, má v pätách',
    'Múdry sa učí na cudzích chybách', 'Hlupák sa učí na vlastných',
    'Človek sa učí celý život', 'Opakovanie je matka múdrosti',
    'Kniha je najlepší priateľ', 'Bez vetra sa ani lístok nepohne',
    'Po búrke vyjde slnko', 'Každý mrak má strieborný okraj',
    'Nádej umiera posledná', 'Kto čaká, ten sa dočká',
    'Čo sa vlečie, neutečie', 'Dobrá vec sa sama chváli',
    'Samochvála smrdí', 'Skromnosť zdobí človeka',
    'Pýcha predchádza pád', 'Kto vysoko lieta, nízko padá',
    'Nie je všetko zlato, čo sa blyští', 'Šaty robia človeka',
    'Podľa peria poznáš vtáka', 'Vlk v ovčom rúchu',
    'Mačka, ktorá chodí sama', 'Kúpiť mačku vo vreci',
    'Nekupuj mačku vo vreci', 'Vrece sa našlo, mačka sa stratila',
    'Koľko rečí vieš, toľkokrát si človekom', 'Cudzie jazyky otvárajú dvere',
    'Domov nie je miesto, ale pocit', 'Cesta je cieľ',
    'Kto cestuje, ten žije', 'Doma je doma', 'Cudzina chleba nedá',
    'Hosť do domu, Boh do domu', 'Hosť a ryba na tretí deň smrdia',
    'Priateľ v núdzi je skutočný priateľ', 'V núdzi poznáš priateľa',
    'Falošný priateľ je horší ako nepriateľ', 'Lepší jeden priateľ ako sto známych',
    'Kto má priateľov, má poklad', 'Samota je zlý radca',
    'Dvaja sú pár, traja sú dav', 'Viac hláv, viac rozumu',
  ],
  [
    'Kto seje vietor, žne búrku', 'Ako si ustelieš, tak budeš spať',
    'Čo zaseješ, to zožneš', 'Kto chce žať, musí siať',
    'Bez sejby niet žatvy', 'Zrno k zrnu a bude miera',
    'Kvapka ku kvapke a bude more', 'Kameň po kameni a bude hrad',
    'Pomaly sa aj slimák dostane do cieľa', 'Korytnačka predbehne zajaca',
    'Kto beží za dvoma zajacmi, nechytí ani jedného',
    'Lepšie je mať menej a byť šťastný', 'Menej je niekedy viac',
    'Jednoduchosť je krása', 'Krása je v oku pozorovateľa',
    'Láska je slepá', 'Srdcu nerozkážeš', 'Stará láska nehrdzavie',
    'Prvá láska sa nezabúda', 'Čas zahojí všetky rany',
    'Čo ťa nezabije, to ťa posilní', 'Ťažké časy tvoria silných ľudí',
    'Bez bolesti niet zisku', 'Každý začiatok je ťažký',
    'Prvý krok je najťažší', 'Kto sa vzdáva, nikdy nevyhrá',
    'Víťazstvo patrí vytrvalým', 'Prehra je učiteľka víťazstva',
    'Chyby sú dôkazom, že sa snažíš', 'Nikto nie je dokonalý',
    'Aj majster tesár sa niekedy utne', 'Aj kôň má štyri nohy a potkne sa',
    'Kto nič nerobí, nič nepokazí', 'Práca šľachtí človeka',
    'Záhaľka je matka všetkých nerestí', 'Lenivosť je matka chudoby',
    'Kto skoro vstáva, tomu Boh dáva', 'Ranné vtáča ďalej doskáče',
    'Kto neskoro vstáva, tomu sa nič nepodarí', 'Deň má 24 hodín pre každého',
    'Čas letí ako voda', 'Čas sa nedá vrátiť', 'Minulosť nezmeníš',
    'Budúcnosť je v tvojich rukách', 'Osud praje odvážnym',
    'Náhoda je blbec', 'Všetko zlé je na niečo dobré',
  ],
])

const seen = new Set<string>()
export const SARADY_WORDS: SaradyWord[] = [
  ...fromLibrary,
  ...FILMY,
  ...SPORTY,
  ...KRCMOVE,
  ...PRISLOVIA,
].filter((w) => {
  const key = `${w.category}:${w.word.toLowerCase()}`
  if (seen.has(key)) return false
  seen.add(key)
  return true
})

export function saradyCategoryLabel(id: string): string {
  return SARADY_CATEGORIES.find((c) => c.id === id)?.label ?? id
}

/** Jedno slovo z kategórie a obtiažnosti; used sa vynecháva, kým sa dá. */
export function pickSaradyWord(
  category: SaradyCategory,
  difficulty: 1 | 2 | 3,
  familyMode: boolean,
  used: Set<string>,
  rng: () => number = Math.random,
): SaradyWord | null {
  const pool = SARADY_WORDS.filter(
    (w) =>
      w.category === category &&
      w.difficulty === difficulty &&
      (!familyMode || !w.adult),
  )
  if (pool.length === 0) return null
  const fresh = pool.filter((w) => !used.has(w.word.toLowerCase()))
  const from = fresh.length > 0 ? fresh : pool
  return from[Math.floor(rng() * from.length)]
}
