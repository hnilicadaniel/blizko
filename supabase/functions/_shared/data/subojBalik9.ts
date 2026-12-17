// Balík Súboja mozgov „09“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// ostatným balíčkom. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK9_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 171 },
  { type: 'obrazkova', id: 728, options: ['Rubikova kocka', 'Nôž', 'Hokejka', 'Helma'] },
  { type: 'hudobna', id: 1616296264, options: ['Jednu malou chvíli', 'Je naprosto nezbytné', 'Jasná zpráva', 'Malá dáma'] },
  { type: 'zoradovacka', id: 62 },
]

export const SUBOJ_BALIK9_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 663 },
  { type: 'obrazkova', id: 398, options: ['Bryndzové halušky', 'Saláma', 'Limetka', 'Melón'] },
  { type: 'klasicka', id: 712 },
  { type: 'hudobna', id: 1440811252, options: ['Hurt', 'Più bella cosa', 'Vivo per lei', 'Jailhouse Rock'] },
  { type: 'klasicka', id: 818 },
  { type: 'zoradovacka', id: 55 },
  { type: 'klasicka', id: 347 },
  { type: 'obrazkova', id: 408, options: ['Eiffelova veža', 'Nápis Hollywood', 'Víťazný oblúk', 'Aténska akropola'] },
  { type: 'klasicka', id: 116 },
  { type: 'klasicka', id: 103 },
  // 2. kolo
  { type: 'klasicka', id: 616 },
  { type: 'obrazkova', id: 58, options: ['Homár', 'Koral', 'Orol bielohlavý', 'Pstruh dúhový'] },
  { type: 'klasicka', id: 758 },
  { type: 'hudobna', id: 693481194, options: ['Silný refrén', 'Zatancuj si so mnou', 'Vyrobená pre mňa', 'Pokoj v duši'] },
  { type: 'klasicka', id: 956 },
  { type: 'zoradovacka', id: 63 },
  { type: 'klasicka', id: 531 },
  { type: 'obrazkova', id: 1327, options: ['Jean Reno', 'Joaquin Phoenix', 'Sydney Sweeney', 'Clint Eastwood'] },
  { type: 'klasicka', id: 571 },
  { type: 'klasicka', id: 828 },
  // 3. kolo
  { type: 'klasicka', id: 630 },
  { type: 'obrazkova', id: 1146, options: ['Nitriansky hrad', 'Televízna veža Kamzík', 'Dobšinská ľadová jaskyňa', 'Ľubovniansky hrad'] },
  { type: 'klasicka', id: 473 },
  { type: 'hudobna', id: 1440899491, options: ['For You', 'I\'ll Be There', 'Right Round', 'TiK ToK'] },
  { type: 'klasicka', id: 669 },
  { type: 'zoradovacka', id: 71 },
  { type: 'klasicka', id: 771 },
  { type: 'klasicka', id: 110 },
  { type: 'klasicka', id: 364 },
  { type: 'klasicka', id: 738 },
  // 4. kolo
  { type: 'klasicka', id: 431 },
  { type: 'obrazkova', id: 1067, options: ['Louis Pasteur', 'Jimi Hendrix', 'Archimedes', 'Peter Veľký'] },
  { type: 'klasicka', id: 159 },
  { type: 'hudobna', id: 1442237253, options: ['Baroko', 'Naše hriechy', 'Anjelik môj', 'Láska'] },
  { type: 'klasicka', id: 238 },
  { type: 'zoradovacka', id: 73 },
  { type: 'klasicka', id: 584 },
  { type: 'obrazkova', id: 131, options: ['Muréna', 'Manta veľká', 'Tarantuľa', 'Hroch malý'] },
  { type: 'klasicka', id: 489 },
  { type: 'klasicka', id: 791 },
  // 5. kolo – finále
  { type: 'klasicka', id: 904 },
  { type: 'obrazkova', id: 557, options: ['Chrám Tanah Lot', 'Guggenheimovo múzeum v Bilbau', 'Moherské útesy', 'Delta Okavanga'] },
  { type: 'klasicka', id: 374 },
  { type: 'hudobna', id: 355893426, options: ['The Final Countdown', 'Wanted Dead or Alive', 'Like a Virgin', 'It\'s a Sin'] },
  { type: 'klasicka', id: 710 },
  { type: 'zoradovacka', id: 76 },
  { type: 'klasicka', id: 45 },
  { type: 'zoradovacka', id: 68 },
  { type: 'klasicka', id: 845 },
  { type: 'zoradovacka', id: 40 },
]
