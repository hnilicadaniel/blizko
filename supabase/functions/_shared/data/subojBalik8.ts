// Balík Súboja mozgov „08“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// ostatným balíčkom. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK8_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 354 },
  { type: 'obrazkova', id: 674, options: ['Peňaženka', 'Pohár', 'Klobúk', 'Kľúč'] },
  { type: 'hudobna', id: 1444872841, options: ['Alors on danse', 'What a Wonderful World', 'Hurt', 'Jailhouse Rock'] },
  { type: 'zoradovacka', id: 65 },
]

export const SUBOJ_BALIK8_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 654 },
  { type: 'obrazkova', id: 505, options: ['Fontána di Trevi', 'Opera v Sydney', 'Londýnske oko', 'Budova maďarského parlamentu'] },
  { type: 'klasicka', id: 326 },
  { type: 'hudobna', id: 693474352, options: ['Plakala', 'Dlouhá noc', 'Obuj si mé boty', 'Chci zas v tobě spát'] },
  { type: 'klasicka', id: 57 },
  { type: 'zoradovacka', id: 21 },
  { type: 'klasicka', id: 459 },
  { type: 'obrazkova', id: 204, options: ['Pizza', 'Jogurt', 'Sendvič', 'Slivka'] },
  { type: 'klasicka', id: 770 },
  { type: 'klasicka', id: 615 },
  // 2. kolo
  { type: 'klasicka', id: 933 },
  { type: 'obrazkova', id: 137, options: ['Tuniak modroplutvý', 'Orka dravá', 'Ustrica', 'Pavián'] },
  { type: 'klasicka', id: 566 },
  { type: 'hudobna', id: 1507915914, options: ['Tá ne', 'Ty a tvoja sestra', 'Zatancuj si so mnou', 'Technotronic Flow'] },
  { type: 'klasicka', id: 424 },
  { type: 'zoradovacka', id: 48 },
  { type: 'klasicka', id: 533 },
  { type: 'obrazkova', id: 1195, options: ['Michal Martikán', 'Ladislav Chudík', 'Šimon Nemec', 'Jozef Murgaš'] },
  { type: 'klasicka', id: 490 },
  { type: 'klasicka', id: 525 },
  // 3. kolo
  { type: 'klasicka', id: 272 },
  { type: 'obrazkova', id: 1059, options: ['Elizabeth Taylor', 'Michail Gorbačov', 'Alan Turing', 'Louis Armstrong'] },
  { type: 'klasicka', id: 631 },
  { type: 'hudobna', id: 1495360252, options: ['Birthday', 'Neon Churches', 'I\'ll Be There', 'Right Round'] },
  { type: 'klasicka', id: 587 },
  { type: 'zoradovacka', id: 18 },
  { type: 'klasicka', id: 653 },
  { type: 'klasicka', id: 393 },
  { type: 'klasicka', id: 892 },
  { type: 'klasicka', id: 786 },
  // 4. kolo
  { type: 'klasicka', id: 833 },
  { type: 'obrazkova', id: 847, options: ['Zendaya', 'Nicole Kidman', 'Charlize Theron', 'Halle Berry'] },
  { type: 'klasicka', id: 985 },
  { type: 'hudobna', id: 1433910694, options: ['Black Sabbath', 'Tuesday\'s Gone', 'Child in Time', 'You and Your Friend'] },
  { type: 'klasicka', id: 861 },
  { type: 'zoradovacka', id: 25 },
  { type: 'klasicka', id: 126 },
  { type: 'obrazkova', id: 247, options: ['Brie', 'Kuracie tikka masala', 'Crème brûlée', 'Shakshuka'] },
  { type: 'klasicka', id: 829 },
  { type: 'klasicka', id: 541 },
  // 5. kolo – finále
  { type: 'klasicka', id: 249 },
  { type: 'obrazkova', id: 515, options: ['Cinque Terre', 'Jemaa el-Fnaa', 'Alcázar v Segovii', 'Moherské útesy'] },
  { type: 'klasicka', id: 798 },
  { type: 'hudobna', id: 1299856916, options: ['This Is Me', 'Into the Unknown', 'We Don\'t Talk About Bruno', 'Footloose'] },
  { type: 'klasicka', id: 593 },
  { type: 'zoradovacka', id: 54 },
  { type: 'klasicka', id: 283 },
  { type: 'zoradovacka', id: 77 },
  { type: 'klasicka', id: 643 },
  { type: 'zoradovacka', id: 52 },
]
