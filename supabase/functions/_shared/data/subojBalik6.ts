// Balík Súboja mozgov „06“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// ostatným balíčkom. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK6_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 700 },
  { type: 'obrazkova', id: 634, options: ['Panvica', 'Šálka', 'Autobus', 'Rubikova kocka'] },
  { type: 'hudobna', id: 1384676350, options: ['Dej mi víc své lásky', 'Plakala', 'Discopříběh', 'Pár přátel'] },
  { type: 'zoradovacka', id: 61 },
]

export const SUBOJ_BALIK6_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 203 },
  { type: 'obrazkova', id: 206, options: ['Hranolky', 'Limonáda', 'Jogurt', 'Sušienky'] },
  { type: 'klasicka', id: 176 },
  { type: 'hudobna', id: 539446936, options: ['Hit the Road Jack', 'I Say a Little Prayer', 'Jolene', 'My Way'] },
  { type: 'klasicka', id: 762 },
  { type: 'zoradovacka', id: 67 },
  { type: 'klasicka', id: 814 },
  { type: 'obrazkova', id: 18, options: ['Líška hrdzavá', 'Medúza', 'Koala', 'Had'] },
  { type: 'klasicka', id: 460 },
  { type: 'klasicka', id: 910 },
  // 2. kolo
  { type: 'klasicka', id: 143 },
  { type: 'obrazkova', id: 520, options: ['La Rambla', 'Socha moai', 'Mount Rushmore', 'Karlovy Vary'] },
  { type: 'klasicka', id: 262 },
  { type: 'hudobna', id: 1658644941, options: ['Dream On', 'Smoke on the Water', 'Yesterday', 'Everlong'] },
  { type: 'klasicka', id: 858 },
  { type: 'zoradovacka', id: 13 },
  { type: 'klasicka', id: 990 },
  { type: 'obrazkova', id: 1134, options: ['Beckovský hrad', 'Ľubovniansky hrad', 'Slovenský raj', 'Zvolenský zámok'] },
  { type: 'klasicka', id: 308 },
  { type: 'klasicka', id: 701 },
  // 3. kolo
  { type: 'klasicka', id: 188 },
  { type: 'obrazkova', id: 1046, options: ['Prince', 'Mao Ce-tung', 'Coco Chanel', 'Franz Kafka'] },
  { type: 'klasicka', id: 856 },
  { type: 'hudobna', id: 737053283, options: ['Timber', 'Alone', 'Faded', 'Cheap Thrills'] },
  { type: 'klasicka', id: 487 },
  { type: 'zoradovacka', id: 30 },
  { type: 'klasicka', id: 49 },
  { type: 'klasicka', id: 681 },
  { type: 'klasicka', id: 338 },
  { type: 'klasicka', id: 942 },
  // 4. kolo
  { type: 'klasicka', id: 530 },
  { type: 'obrazkova', id: 842, options: ['Anne Hathaway', 'Zendaya', 'Nicole Kidman', 'Charlize Theron'] },
  { type: 'klasicka', id: 986 },
  { type: 'hudobna', id: 1442544512, options: ['Ďakujem, že si', 'Si pre mňa best', 'Malá nočná búrka', 'Kráľovná bielych tenisiek'] },
  { type: 'klasicka', id: 51 },
  { type: 'zoradovacka', id: 49 },
  { type: 'klasicka', id: 537 },
  { type: 'obrazkova', id: 369, options: ['Pad thai', 'Raclette', 'Carpaccio', 'Escargot'] },
  { type: 'klasicka', id: 92 },
  { type: 'klasicka', id: 648 },
  // 5. kolo – finále
  { type: 'klasicka', id: 500 },
  { type: 'obrazkova', id: 201, options: ['Nutria riečna', 'Kvoka', 'Jastrab lesný', 'Ježura'] },
  { type: 'klasicka', id: 884 },
  { type: 'hudobna', id: 298575248, options: ['No Scrubs', 'Thank U', '(You Drive Me) Crazy', 'No Matter What'] },
  { type: 'klasicka', id: 594 },
  { type: 'zoradovacka', id: 28 },
  { type: 'klasicka', id: 661 },
  { type: 'zoradovacka', id: 74 },
  { type: 'klasicka', id: 844 },
  { type: 'zoradovacka', id: 41 },
]
