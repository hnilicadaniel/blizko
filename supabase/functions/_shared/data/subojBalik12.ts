// Všeobecný balík Súboja mozgov „12“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 vlastných zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných /
// 10 ťažkých. Rozloženie kôl ako v balíku 02. Témy ani správne
// odpovede sa neopakujú vnútri balíka ani voči balíkom 01–10,
// F01–F10 a M01–M10. Bez slovenskej a vianočnej tematiky.
// Pri obrázkových a hudobných otázkach sú pevné aj nesprávne
// možnosti, aby sa balík nemenil. Súbor žije len na serveri,
// lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK12_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 146 },
  { type: 'obrazkova', id: 994, options: ['Stephen Hawking', 'Marie Curieová-Skłodowska', 'Charles Darwin', 'Albert Einstein'] },
  { type: 'hudobna', id: 840431935, options: ['I Wanna Dance with Somebody (Who Loves Me)', 'How Will I Know', 'Didn\'t We Almost Have It All', 'Listen to Your Heart'] },
  { type: 'zoradovacka-vlastna', category: "Šport", prompt: "Zoraď lopty od najmenšej po najväčšiu podľa priemeru", items: ["Loptička na stolný tenis","Tenisová loptička","Hádzanárska lopta","Basketbalová lopta"], notes: ["priemer 40 mm","priemer približne 6,7 cm","priemer približne 19 cm","priemer približne 24 cm"], difficulty: 1, fact: "Basketbalová lopta má priemer približne 24 cm, teda asi šesťkrát väčší než loptička na stolný tenis." },
]

export const SUBOJ_BALIK12_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 104 },
  { type: 'obrazkova', id: 820, options: ['Brad Pitt', 'Sylvester Stallone', 'Jason Statham', 'Dwayne Johnson'] },
  { type: 'klasicka', id: 960 },
  { type: 'hudobna', id: 283567164, options: ['I Want It That Way', 'Quit Playing Games (With My Heart)', 'All I Have to Give', 'It\'s Gotta Be You'] },
  { type: 'klasicka', id: 604 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď chemické prvky od najmenšej po najväčšiu atómovú hmotnosť", items: ["Vodík","Hélium","Uhlík","Kyslík"], notes: ["približne 1","približne 4","približne 12","približne 16"], difficulty: 2, fact: "Vodík je najľahším a zároveň najrozšírenejším prvkom vo vesmíre." },
  { type: 'klasicka', id: 142 },
  { type: 'obrazkova', id: 289, options: ['Jahoda', 'Mango', 'Slivka', 'Pomaranč'] },
  { type: 'klasicka', id: 339 },
  { type: 'klasicka', id: 781 },
  // 2. kolo
  { type: 'klasicka', id: 1001 },
  { type: 'obrazkova', id: 628, options: ['Vidlička', 'Práčka', 'Šálka', 'Žehlička'] },
  { type: 'klasicka', id: 173 },
  { type: 'hudobna', id: 992221997, options: ['Supermassive Black Hole', 'Madness', 'Yesterday', 'Stairway to Heaven'] },
  { type: 'klasicka', id: 366 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď prostredia od najnižšej po najvyššiu rýchlosť zvuku", items: ["Vzduch","Voda","Oceľ","Diamant"], notes: ["približne 343 m/s","približne 1 480 m/s","približne 5 960 m/s","približne 12 000 m/s"], difficulty: 2, fact: "Zvuk sa vo vode šíri viac než štyrikrát rýchlejšie než vo vzduchu." },
  { type: 'klasicka', id: 690 },
  { type: 'obrazkova', id: 433, options: ['Empire State Building', 'Karlov most', 'Budova maďarského parlamentu', 'Dubrovník'] },
  { type: 'klasicka', id: 108 },
  { type: 'klasicka', id: 315 },
  // 3. kolo
  { type: 'klasicka', id: 93 },
  { type: 'obrazkova', id: 140, options: ['Piraňa', 'Tuniak modroplutvý', 'Úhor európsky', 'Klaun očkatý'] },
  { type: 'klasicka', id: 513 },
  { type: 'hudobna', id: 1535124827, options: ['I\'m Like a Bird', 'Say It Right', 'Whenever, Wherever', 'Hey Ya!'] },
  { type: 'klasicka', id: 180 },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď stromy od najnižšieho po najvyšší podľa typickej výšky", items: ["Jabloň","Dub","Smrek","Sekvoja vždyzelená"], notes: ["približne 5 m","približne 30 m","približne 50 m","viac než 100 m"], difficulty: 2, fact: "Najvyššie sekvoje vždyzelené presahujú 115 metrov a patria k najvyšším stromom sveta." },
  { type: 'klasicka', id: 437 },
  { type: 'klasicka', id: 50 },
  { type: 'klasicka', id: 372 },
  { type: 'klasicka', id: 549 },
  // 4. kolo
  { type: 'klasicka', id: 34 },
  { type: 'obrazkova', id: 1001, options: ['Aristoteles', 'Platón', 'Sokrates', 'Pytagoras'] },
  { type: 'klasicka', id: 361 },
  { type: 'hudobna', id: 1386091039, options: ['Sbohem, lásko', 'Jó, třešně zrály', 'Jasná zpráva', 'Discopříběh'] },
  { type: 'klasicka', id: 1006 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď hlavné mestá od najnižšej po najvyššiu nadmorskú výšku", items: ["Mexico City","Bogotá","Quito","La Paz"], notes: ["približne 2 240 m n. m.","približne 2 640 m n. m.","približne 2 850 m n. m.","približne 3 640 m n. m."], difficulty: 3, fact: "La Paz patrí medzi najvyššie položené hlavné mestá sveta." },
  { type: 'klasicka', id: 790 },
  { type: 'obrazkova', id: 389, options: ['Musaka', 'Empanada', 'Bibimbap', 'Tempura'] },
  { type: 'klasicka', id: 870 },
  { type: 'klasicka', id: 641 },
  // 5. kolo – finále
  { type: 'klasicka', id: 332 },
  { type: 'obrazkova', id: 739, options: ['Sextant', 'Hrnčiarsky kruh', 'Kolovrat', 'Astroláb'] },
  { type: 'klasicka', id: 946 },
  { type: 'hudobna', id: 1621221910, options: ['In the Stars', 'Taste', 'BIRDS OF A FEATHER', 'Bass Persuades'] },
  { type: 'klasicka', id: 32 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď hlavné mestá od najsevernejšieho po najjužnejšie", items: ["Reykjavík","Oslo","Varšava","Atény"], notes: ["Island","Nórsko","Poľsko","Grécko"], difficulty: 1, fact: "Reykjavík je najsevernejším hlavným mestom suverénneho štátu na svete." },
  { type: 'klasicka', id: 662 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď objekty od najmenšieho po najväčší", items: ["Vírus","Baktéria","Červená krvinka","Ľudský vlas (hrúbka)"], notes: ["približne 100 nm","približne 2 µm","približne 7 µm","približne 70 µm"], difficulty: 2, fact: "Červená krvinka je niekoľkonásobne väčšia než bežná baktéria." },
  { type: 'klasicka', id: 281 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď prvky od najnižšej po najvyššiu teplotu topenia", items: ["Kyslík","Ortuť","Sodík","Olovo"], notes: ["−218 °C","−39 °C","98 °C","327 °C"], difficulty: 2, fact: "Sodík sa topí už pri 98 °C a s vodou reaguje veľmi prudko." },
]
