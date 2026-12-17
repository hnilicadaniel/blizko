// Balík Súboja mozgov „03“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Témy ani správne odpovede sa neopakujú vnútri balíka ani voči
// ostatným balíčkom. Odkazuje len na existujúce banky. Pri obrázkových
// a hudobných otázkach sú pevné aj nesprávne možnosti, aby sa balík
// nemenil. Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK3_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 934 },
  { type: 'obrazkova', id: 612, options: ['Televízor', 'Klávesnica', 'Hrebeň', 'Rádio'] },
  { type: 'hudobna', id: 1610598785, options: ['Sestrička z Kramárov', 'Stužková', 'Voda, čo ma drží nad vodou', 'Čaba, neblázni'] },
  { type: 'zoradovacka', id: 2 },
]

export const SUBOJ_BALIK3_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 198 },
  { type: 'obrazkova', id: 1186, options: ['Peter Pellegrini', 'Zuzana Čaputová', 'Robert Fico', 'Ivan Gašparovič'] },
  { type: 'klasicka', id: 1003 },
  { type: 'hudobna', id: 1388335131, options: ['Trezor', 'Lásko', 'Dobrý kafe', 'Dvě láhve vína (Lajlalalaj)'] },
  { type: 'klasicka', id: 875 },
  { type: 'zoradovacka', id: 31 },
  { type: 'klasicka', id: 777 },
  { type: 'obrazkova', id: 990, options: ['Alexander Graham Bell', 'Charlie Chaplin', 'Giuseppe Verdi', 'Lech Wałęsa'] },
  { type: 'klasicka', id: 711 },
  { type: 'klasicka', id: 538 },
  // 2. kolo
  { type: 'klasicka', id: 242 },
  { type: 'obrazkova', id: 26, options: ['Netopier', 'Ťava jednohrbá', 'Kvoka', 'Korytnačka'] },
  { type: 'klasicka', id: 327 },
  { type: 'hudobna', id: 1329256166, options: ['L\'italiano', 'Mistletoe and Holly', 'The Payback', 'Only the Lonely'] },
  { type: 'klasicka', id: 179 },
  { type: 'zoradovacka', id: 36 },
  { type: 'klasicka', id: 117 },
  { type: 'obrazkova', id: 499, options: ['Palác parlamentu v Bukurešti', 'Biely dom', 'Hora Fudži', 'Loch Ness'] },
  { type: 'klasicka', id: 916 },
  { type: 'klasicka', id: 334 },
  // 3. kolo
  { type: 'klasicka', id: 687 },
  { type: 'obrazkova', id: 831, options: ['Jennifer Aniston', 'Nicki Minaj', 'Al Pacino', 'Timothée Chalamet'] },
  { type: 'klasicka', id: 1008 },
  { type: 'hudobna', id: 1440855997, options: ['Moves Like Jagger', 'everything i wanted', 'Hate Me', 'Circles'] },
  { type: 'klasicka', id: 71 },
  { type: 'zoradovacka', id: 39 },
  { type: 'klasicka', id: 634 },
  { type: 'klasicka', id: 148 },
  { type: 'klasicka', id: 297 },
  { type: 'klasicka', id: 282 },
  // 4. kolo
  { type: 'klasicka', id: 557 },
  { type: 'obrazkova', id: 308, options: ['Durian', 'Papája', 'Liči', 'Mučenka'] },
  { type: 'klasicka', id: 469 },
  { type: 'hudobna', id: 259987993, options: ['Since U Been Gone', 'Know Your Enemy', 'Just Dance', 'Fix You'] },
  { type: 'klasicka', id: 14 },
  { type: 'zoradovacka', id: 58 },
  { type: 'klasicka', id: 688 },
  { type: 'obrazkova', id: 86, options: ['Byvol domáci', 'Nosorožec indický', 'Kamzík vrchovský', 'Tarantuľa'] },
  { type: 'klasicka', id: 927 },
  { type: 'klasicka', id: 780 },
  // 5. kolo – finále
  { type: 'klasicka', id: 830 },
  { type: 'obrazkova', id: 301, options: ['Kokos', 'Mango', 'Lízanka', 'Kukurica'] },
  { type: 'klasicka', id: 284 },
  { type: 'hudobna', id: 1443127374, options: ['Na tebe závislý', 'Tá ne', 'Ľudia nie sú zlí', 'Anjelik môj'] },
  { type: 'klasicka', id: 863 },
  { type: 'zoradovacka', id: 22 },
  { type: 'klasicka', id: 983 },
  { type: 'zoradovacka', id: 4 },
  { type: 'klasicka', id: 496 },
  { type: 'zoradovacka', id: 42 },
]
