// Druhý poriadny balík Súboja mozgov „02“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// balíku 01 test. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK2_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 610 },
  { type: 'obrazkova', id: 212, options: ['Sushi', 'Ramen', 'Kebab', 'Lasagne'] },
  { type: 'hudobna', id: 456794433, options: ['Eye of the Tiger', 'Burning Heart', 'Is This Love', 'American Heartbeat'] },
  { type: 'zoradovacka', id: 47 },
]

export const SUBOJ_BALIK2_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 455 },
  { type: 'obrazkova', id: 411, options: ['Koloseum', 'Šikmá veža v Pise', 'Brandenburská brána', 'Big Ben'] },
  { type: 'klasicka', id: 657 },
  { type: 'hudobna', id: 1533361695, options: ['Dnes', 'Pravda víťazí', 'Skúsime to cez vesmír', 'Láska útočí'] },
  { type: 'klasicka', id: 471 },
  { type: 'zoradovacka', id: 3 },
  { type: 'klasicka', id: 664 },
  { type: 'obrazkova', id: 69, options: ['Rys ostrovid', 'Jaguár americký', 'Puma americká', 'Hyena škvrnitá'] },
  { type: 'klasicka', id: 535 },
  { type: 'klasicka', id: 591 },
  // 2. kolo
  { type: 'klasicka', id: 504 },
  { type: 'obrazkova', id: 1131, options: ['Bojnický zámok', 'Oravský hrad', 'Trenčiansky hrad', 'Bratislavský hrad'] },
  { type: 'klasicka', id: 726 },
  { type: 'hudobna', id: 1422955211, options: ['Livin\' On a Prayer', 'You Give Love a Bad Name', 'Wanted Dead or Alive', 'Always'] },
  { type: 'klasicka', id: 574 },
  { type: 'zoradovacka', id: 10 },
  { type: 'klasicka', id: 719 },
  { type: 'obrazkova', id: 214, options: ['Burrito', 'Taco', 'Kebab', 'Sendvič'] },
  { type: 'klasicka', id: 625 },
  { type: 'klasicka', id: 542 },
  // 3. kolo
  { type: 'klasicka', id: 751 },
  { type: 'obrazkova', id: 709, options: ['Mona Lisa', 'Dievča s perlovou náušnicou', 'Výkrik', 'Hviezdna noc'] },
  { type: 'klasicka', id: 801 },
  { type: 'hudobna', id: 457369238, options: ['Mám Jednu Ruku Dlouhou', 'František', 'Krtek', 'Nad stádem koní'] },
  { type: 'klasicka', id: 772 },
  { type: 'zoradovacka', id: 24 },
  { type: 'klasicka', id: 824 },
  { type: 'klasicka', id: 901 },
  { type: 'klasicka', id: 855 },
  { type: 'klasicka', id: 692 },
  // 4. kolo
  { type: 'klasicka', id: 954 },
  { type: 'obrazkova', id: 957, options: ['Salvador Dalí', 'Claude Monet', 'Rembrandt van Rijn', 'Raffael Santi'] },
  { type: 'klasicka', id: 482 },
  { type: 'hudobna', id: 1437353056, options: ['Rhythm Is a Dancer', 'The Power', 'Ooops Up', 'Colour of Love'] },
  { type: 'klasicka', id: 529 },
  { type: 'zoradovacka', id: 32 },
  { type: 'klasicka', id: 588 },
  { type: 'obrazkova', id: 93, options: ['Okapi', 'Antilopa', 'Gazela', 'Zebra'] },
  { type: 'klasicka', id: 603 },
  { type: 'klasicka', id: 725 },
  // 5. kolo – finále
  { type: 'klasicka', id: 864 },
  { type: 'obrazkova', id: 367, options: ['Bibimbap', 'Pad thai', 'Kimchi', 'Biriani'] },
  { type: 'klasicka', id: 971 },
  { type: 'hudobna', id: 1441133277, options: ['Hey Jude', 'Let It Be', 'Yesterday', 'Come Together'] },
  { type: 'klasicka', id: 695 },
  { type: 'zoradovacka', id: 46 },
  { type: 'klasicka', id: 493 },
  { type: 'zoradovacka', id: 53 },
  { type: 'klasicka', id: 841 },
  { type: 'zoradovacka', id: 43 },
]
