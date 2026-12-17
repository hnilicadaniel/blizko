// Balík Súboja mozgov „05“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// ostatným balíčkom. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK5_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 519 },
  { type: 'obrazkova', id: 420, options: ['Staromestský orloj', 'Nyhavn', 'Mount Rushmore', 'Veľký čínsky múr'] },
  { type: 'hudobna', id: 1440808985, options: ['Superstition', 'Stand By Me', 'After the Love Has Gone', 'Y.M.C.A.'] },
  { type: 'zoradovacka', id: 19 },
]

export const SUBOJ_BALIK5_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 697 },
  { type: 'obrazkova', id: 1341, options: ['Ana de Armas', 'Ian McKellen', 'Harry Styles', 'Chris Hemsworth'] },
  { type: 'klasicka', id: 806 },
  { type: 'hudobna', id: 1443321938, options: ['Keď sa láska podarí', 'Kocka', 'Mám ťa v hlave', 'Fajn'] },
  { type: 'klasicka', id: 56 },
  { type: 'zoradovacka', id: 50 },
  { type: 'klasicka', id: 555 },
  { type: 'obrazkova', id: 1135, options: ['Čachtický hrad', 'Oravský hrad', 'Spišský hrad', 'Trenčiansky hrad'] },
  { type: 'klasicka', id: 467 },
  { type: 'klasicka', id: 311 },
  // 2. kolo
  { type: 'klasicka', id: 872 },
  { type: 'obrazkova', id: 704, options: ['Kotva', 'Posteľ', 'Kontrabas', 'Džínsy'] },
  { type: 'klasicka', id: 427 },
  { type: 'hudobna', id: 956024318, options: ['Uptown Funk', 'Believer', 'everything i wanted', 'Green Light'] },
  { type: 'klasicka', id: 219 },
  { type: 'zoradovacka', id: 35 },
  { type: 'klasicka', id: 936 },
  { type: 'obrazkova', id: 328, options: ['Vlašský orech', 'Guláš', 'Zelený čaj', 'Limetka'] },
  { type: 'klasicka', id: 270 },
  { type: 'klasicka', id: 115 },
  // 3. kolo
  { type: 'klasicka', id: 438 },
  { type: 'obrazkova', id: 1029, options: ['Vladimir Lenin', 'Dmitrij Mendelejev', 'Immanuel Kant', 'Diego Maradona'] },
  { type: 'klasicka', id: 162 },
  { type: 'hudobna', id: 574051407, options: ['Thunderstruck', 'Pour Some Sugar on Me', 'Stairway to Heaven', 'Dream On'] },
  { type: 'klasicka', id: 666 },
  { type: 'zoradovacka', id: 29 },
  { type: 'klasicka', id: 611 },
  { type: 'klasicka', id: 932 },
  { type: 'klasicka', id: 849 },
  { type: 'klasicka', id: 589 },
  // 4. kolo
  { type: 'klasicka', id: 871 },
  { type: 'obrazkova', id: 196, options: ['Svišť vrchovský', 'Kačica mandarínska', 'Gepard štíhly', 'Lemur kata'] },
  { type: 'klasicka', id: 792 },
  { type: 'hudobna', id: 1397664400, options: ['C\'est la vie', 'Oh L\'amour', 'Šrouby a matice', 'Chci zas v tobě spát'] },
  { type: 'klasicka', id: 264 },
  { type: 'zoradovacka', id: 15 },
  { type: 'klasicka', id: 432 },
  { type: 'obrazkova', id: 1284, options: ['Červený Kláštor', 'Hrad Devín', 'Oravský hrad', 'Spišský hrad'] },
  { type: 'klasicka', id: 181 },
  { type: 'klasicka', id: 779 },
  // 5. kolo – finále
  { type: 'klasicka', id: 157 },
  { type: 'obrazkova', id: 1314, options: ['Anthony Hopkins', 'Elton John', 'Lady Gaga', 'Chris Hemsworth'] },
  { type: 'klasicka', id: 133 },
  { type: 'hudobna', id: 1442942024, options: ['Colors of the Wind', 'Danger Zone', 'Reflection', 'How Far I\'ll Go'] },
  { type: 'klasicka', id: 248 },
  { type: 'zoradovacka', id: 11 },
  { type: 'klasicka', id: 329 },
  { type: 'zoradovacka', id: 38 },
  { type: 'klasicka', id: 639 },
  { type: 'zoradovacka', id: 44 },
]
