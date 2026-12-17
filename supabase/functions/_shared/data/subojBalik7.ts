// Balík Súboja mozgov „07“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// ostatným balíčkom. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK7_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 676 },
  { type: 'obrazkova', id: 456, options: ['Veľká sfinga v Gíze', 'Tádž Mahal', 'Víťazný oblúk', 'Londýnske oko'] },
  { type: 'hudobna', id: 1440787908, options: ['Smoke on the Water', 'Wind of Change', 'Enter Sandman', 'Yesterday'] },
  { type: 'zoradovacka', id: 64 },
]

export const SUBOJ_BALIK7_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 895 },
  { type: 'obrazkova', id: 762, options: ['Kravata', 'Šaty', 'Plyšový medvedík', 'Darček'] },
  { type: 'klasicka', id: 722 },
  { type: 'hudobna', id: 1442237236, options: ['Nebude to ľahké', 'Mám na teba chuť', 'Poďme sa zachrániť', 'Pokoj v duši'] },
  { type: 'klasicka', id: 558 },
  { type: 'zoradovacka', id: 17 },
  { type: 'klasicka', id: 149 },
  { type: 'obrazkova', id: 61, options: ['Včela medonosná', 'Pštros dvojprstý', 'Kačica', 'Nosorožec'] },
  { type: 'klasicka', id: 618 },
  { type: 'klasicka', id: 759 },
  // 2. kolo
  { type: 'klasicka', id: 456 },
  { type: 'obrazkova', id: 303, options: ['Figa', 'Gouda', 'Kešu', 'Zemiakový šalát'] },
  { type: 'klasicka', id: 940 },
  { type: 'hudobna', id: 933583588, options: ['I Say a Little Prayer', 'Più bella cosa', 'Vivo per lei', 'Jailhouse Rock'] },
  { type: 'klasicka', id: 817 },
  { type: 'zoradovacka', id: 23 },
  { type: 'klasicka', id: 434 },
  { type: 'obrazkova', id: 1229, options: ['Juraj Kemka', 'Petra Polnišová', 'Matej Cifra', 'Ladislav Chudík'] },
  { type: 'klasicka', id: 626 },
  { type: 'klasicka', id: 66 },
  // 3. kolo
  { type: 'klasicka', id: 328 },
  { type: 'obrazkova', id: 970, options: ['Jane Austenová', 'Coco Chanel', 'Platón', 'Saddám Husajn'] },
  { type: 'klasicka', id: 540 },
  { type: 'hudobna', id: 1230412154, options: ['Potkal jsem tě po letech', 'Každý ráno', 'Na Ostří Nože', 'Je naprosto nezbytné'] },
  { type: 'klasicka', id: 778 },
  { type: 'zoradovacka', id: 20 },
  { type: 'klasicka', id: 575 },
  { type: 'klasicka', id: 733 },
  { type: 'klasicka', id: 891 },
  { type: 'klasicka', id: 398 },
  // 4. kolo
  { type: 'klasicka', id: 129 },
  { type: 'obrazkova', id: 1309, options: ['Denzel Washington', 'Brigitte Bardotová', 'Charlize Theron', 'Nicole Kidman'] },
  { type: 'klasicka', id: 435 },
  { type: 'hudobna', id: 1082506273, options: ['Cheap Thrills', 'Steal My Girl', 'Bom Bidi Bom', 'Bang Bang'] },
  { type: 'klasicka', id: 880 },
  { type: 'zoradovacka', id: 34 },
  { type: 'klasicka', id: 215 },
  { type: 'obrazkova', id: 377, options: ['Empanada', 'Tom yum', 'Ceviche', 'Raclette'] },
  { type: 'klasicka', id: 944 },
  { type: 'klasicka', id: 599 },
  // 5. kolo – finále
  { type: 'klasicka', id: 703 },
  { type: 'obrazkova', id: 194, options: ['Mamba čierna', 'Gibon', 'Prepelica poľná', 'Ksukol'] },
  { type: 'klasicka', id: 345 },
  { type: 'hudobna', id: 1446014714, options: ['99 Luftballons', 'Jeanny', 'Ci sarà', 'Everyday'] },
  { type: 'klasicka', id: 67 },
  { type: 'zoradovacka', id: 45 },
  { type: 'klasicka', id: 795 },
  { type: 'zoradovacka', id: 78 },
  { type: 'klasicka', id: 139 },
  { type: 'zoradovacka', id: 79 },
]
