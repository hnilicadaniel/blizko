// Balík Súboja mozgov „04“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// ostatným balíčkom. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK4_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 294 },
  { type: 'obrazkova', id: 988, options: ['Nikola Tesla', 'Thomas Alva Edison', 'Isaac Newton', 'Charles Darwin'] },
  { type: 'hudobna', id: 1442954275, options: ['Ty a já', 'Svaz českých bohémů', 'Houby magický', 'Františkovy Lázně'] },
  { type: 'zoradovacka', id: 9 },
]

export const SUBOJ_BALIK4_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 324 },
  { type: 'obrazkova', id: 479, options: ['Budova Reichstagu', 'Horseshoe Bend', 'Tokijská veža', 'Mont Saint-Michel'] },
  { type: 'klasicka', id: 178 },
  { type: 'hudobna', id: 1571968728, options: ['Wherever I May Roam', 'Supermassive Black Hole', 'Enter Sandman', 'Simple Man'] },
  { type: 'klasicka', id: 480 },
  { type: 'zoradovacka', id: 1 },
  { type: 'klasicka', id: 64 },
  { type: 'obrazkova', id: 843, options: ['Natalie Portman', 'Brigitte Bardotová', 'Angelina Jolie', 'Hugh Jackman'] },
  { type: 'klasicka', id: 862 },
  { type: 'klasicka', id: 52 },
  // 2. kolo
  { type: 'klasicka', id: 939 },
  { type: 'obrazkova', id: 1124, options: ['Bratislavský hrad', 'Devínsky hrad', 'Nitriansky hrad', 'Zvolenský zámok'] },
  { type: 'klasicka', id: 221 },
  { type: 'hudobna', id: 1442990560, options: ['Le Freak', 'Sunny', 'I Feel Love', 'Hotel California'] },
  { type: 'klasicka', id: 517 },
  { type: 'zoradovacka', id: 56 },
  { type: 'klasicka', id: 964 },
  { type: 'obrazkova', id: 405, options: ['Slivovica', 'Margarita', 'Citrón', 'Biriani'] },
  { type: 'klasicka', id: 337 },
  { type: 'klasicka', id: 579 },
  // 3. kolo
  { type: 'klasicka', id: 269 },
  { type: 'obrazkova', id: 646, options: ['Posteľ', 'Surfovacia doska', 'Šál', 'Plyšový medvedík'] },
  { type: 'klasicka', id: 382 },
  { type: 'hudobna', id: 688895787, options: ['Vráť mi tie hviezdy', 'Nechajte si ju!', 'Vyrobená pre mňa', 'Nenahraditeľná'] },
  { type: 'klasicka', id: 543 },
  { type: 'zoradovacka', id: 26 },
  { type: 'klasicka', id: 417 },
  { type: 'klasicka', id: 373 },
  { type: 'klasicka', id: 114 },
  { type: 'klasicka', id: 247 },
  // 4. kolo
  { type: 'klasicka', id: 753 },
  { type: 'obrazkova', id: 19, options: ['Jeleň lesný', 'Morská korytnačka', 'Pásavec', 'Surikata vlnkavá'] },
  { type: 'klasicka', id: 645 },
  { type: 'hudobna', id: 395182171, options: ['Gyöngyhajú Lány', 'Je veux', 'Cheek to Cheek', 'Georgia On My Mind'] },
  { type: 'klasicka', id: 168 },
  { type: 'zoradovacka', id: 27 },
  { type: 'klasicka', id: 826 },
  { type: 'obrazkova', id: 200, options: ['Ondatra pižmová', 'Morská korytnačka', 'Hyena škvrnitá', 'Orol bielohlavý'] },
  { type: 'klasicka', id: 893 },
  { type: 'klasicka', id: 989 },
  // 5. kolo – finále
  { type: 'klasicka', id: 223 },
  { type: 'obrazkova', id: 1227, options: ['Maroš Kramár', 'Milan Lasica', 'Július Satinský', 'Marián Labuda'] },
  { type: 'klasicka', id: 943 },
  { type: 'hudobna', id: 1201058113, options: ['Lush Life', 'We Don\'t Talk Anymore', 'Timber', 'Latch'] },
  { type: 'klasicka', id: 481 },
  { type: 'zoradovacka', id: 37 },
  { type: 'klasicka', id: 524 },
  { type: 'zoradovacka', id: 14 },
  { type: 'klasicka', id: 775 },
  { type: 'zoradovacka', id: 59 },
]
