// Balík Súboja mozgov „10“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// ostatným balíčkom. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK10_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 177 },
  { type: 'obrazkova', id: 254, options: ['Maslo', 'Šampanské', 'Žemle', 'Steak'] },
  { type: 'hudobna', id: 1437590670, options: ['Zatancuj si so mnou', 'Vyrobená pre mňa', 'Pokoj v duši', 'Nenahraditeľná'] },
  { type: 'zoradovacka', id: 66 },
]

export const SUBOJ_BALIK10_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 201 },
  { type: 'obrazkova', id: 119, options: ['Morka domáca', 'Králik', 'Sliepka', 'Kôň'] },
  { type: 'klasicka', id: 868 },
  { type: 'hudobna', id: 1442451502, options: ['Šrouby do hlavy', 'Srdce nehasnou', 'Malá dáma', 'Šrouby a matice'] },
  { type: 'klasicka', id: 145 },
  { type: 'zoradovacka', id: 57 },
  { type: 'klasicka', id: 742 },
  { type: 'obrazkova', id: 589, options: ['Bicykel', 'Auto', 'Vlak', 'Raketa'] },
  { type: 'klasicka', id: 62 },
  { type: 'klasicka', id: 810 },
  // 2. kolo
  { type: 'klasicka', id: 768 },
  { type: 'obrazkova', id: 579, options: ['Westminsterský palác', 'Helsinská katedrála', 'Veľkonočný ostrov', 'Etna'] },
  { type: 'klasicka', id: 959 },
  { type: 'hudobna', id: 493614933, options: ['What Makes You Beautiful', 'I\'m Not the Only One', 'Get Busy', 'Give Me Everything'] },
  { type: 'klasicka', id: 905 },
  { type: 'zoradovacka', id: 5 },
  { type: 'klasicka', id: 10 },
  { type: 'obrazkova', id: 1319, options: ['Nicole Kidman', 'Charlize Theron', 'Halle Berry', 'Cameron Diaz'] },
  { type: 'klasicka', id: 244 },
  { type: 'klasicka', id: 582 },
  // 3. kolo
  { type: 'klasicka', id: 485 },
  { type: 'obrazkova', id: 1217, options: ['Andrej Sládkovič', 'Emília Vášáryová', 'Mária Čírová', 'Matej Cifra'] },
  { type: 'klasicka', id: 621 },
  { type: 'hudobna', id: 1707794439, options: ['Žijeme len raz', 'Držím ti miesto', 'Bez obáv', 'Ty ja a môj brat (Sklíčka)'] },
  { type: 'klasicka', id: 739 },
  { type: 'zoradovacka', id: 69 },
  { type: 'klasicka', id: 831 },
  { type: 'klasicka', id: 370 },
  { type: 'klasicka', id: 782 },
  { type: 'klasicka', id: 972 },
  // 4. kolo
  { type: 'klasicka', id: 918 },
  { type: 'obrazkova', id: 1018, options: ['Franklin Delano Roosevelt', 'Kráľovná Viktória', 'Fidel Castro', 'Frank Sinatra'] },
  { type: 'klasicka', id: 160 },
  { type: 'hudobna', id: 1440904267, options: ['Pour Some Sugar on Me', 'Knockin\' on Heaven\'s Door', 'Poison', 'Comfortably Numb'] },
  { type: 'klasicka', id: 278 },
  { type: 'zoradovacka', id: 70 },
  { type: 'klasicka', id: 474 },
  { type: 'obrazkova', id: 162, options: ['Termit', 'Kunka červenobruchá', 'Mandril', 'Ježura'] },
  { type: 'klasicka', id: 363 },
  { type: 'klasicka', id: 312 },
  // 5. kolo – finále
  { type: 'klasicka', id: 190 },
  { type: 'obrazkova', id: 570, options: ['Údolie Wadi Rum', 'Kráter Ngorongoro', 'Delta Okavanga', 'Plaza Mayor v Madride'] },
  { type: 'klasicka', id: 922 },
  { type: 'hudobna', id: 1236883400, options: ['Crying in the Club', 'Thinking About You', 'In My Blood', 'Versace on the Floor'] },
  { type: 'klasicka', id: 642 },
  { type: 'zoradovacka', id: 72 },
  { type: 'klasicka', id: 993 },
  { type: 'zoradovacka', id: 75 },
  { type: 'klasicka', id: 253 },
  { type: 'zoradovacka', id: 80 },
]
