// Prvý poriadny balík Súboja mozgov (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných / 10 ťažkých.
// Odkazuje len na existujúce banky. Pri obrázkových a hudobných
// otázkach sú pevné aj nesprávne možnosti, aby sa balík nemenil.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.

export type SubojBalikPolozka =
  | { type: 'klasicka'; id: number }
  | { type: 'obrazkova'; id: number; options: [string, string, string, string] }
  | { type: 'hudobna'; id: number; options: [string, string, string, string] }
  | { type: 'zoradovacka'; id: number }
  | { type: 'klasicka-vlastna'; category?: string; question: string; options: [string, string, string, string]; correct: number; difficulty: 1 | 2 | 3; fact: string }
  | { type: 'obrazkova-vlastna'; category: string; id: number; question: string; options: [string, string, string, string]; difficulty: 1 | 2 | 3; fact: string }
  | { type: 'hudobna-vlastna'; category: string; id: number; title: string; artist: string; options: [string, string, string, string]; difficulty: 1 | 2 | 3; fact: string }
  | { type: 'zoradovacka-vlastna'; category?: string; prompt: string; items: [string, string, string, string]; notes: [string, string, string, string]; difficulty: 1 | 2 | 3; fact: string }

export const SUBOJ_BALIK1_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 40 },
  { type: 'obrazkova', id: 653, options: ['Gitara', 'Husle', 'Klavír', 'Trúbka'] },
  { type: 'hudobna', id: 1440816837, options: ['Dancing Queen', 'Waterloo', 'Mamma Mia', 'Fernando'] },
  { type: 'zoradovacka', id: 7 },
]

export const SUBOJ_BALIK1_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 461 },
  { type: 'obrazkova', id: 443, options: ['Machu Picchu', 'Angkor Vat', 'Petra', 'Stonehenge'] },
  { type: 'klasicka', id: 528 },
  { type: 'hudobna', id: 380907765, options: ['Take On Me', 'The Sun Always Shines on T.V.', 'Hunting High and Low', 'Cry Wolf'] },
  { type: 'klasicka', id: 553 },
  { type: 'zoradovacka', id: 33 },
  { type: 'klasicka', id: 677 },
  { type: 'obrazkova', id: 104, options: ['Vtákopysk divný', 'Ježura', 'Vydra', 'Bobor'] },
  { type: 'klasicka', id: 705 },
  { type: 'klasicka', id: 851 },
  // 2. kolo
  { type: 'klasicka', id: 511 },
  { type: 'obrazkova', id: 1190, options: ['Peter Sagan', 'Tadej Pogačar', 'Mark Cavendish', 'Chris Froome'] },
  { type: 'klasicka', id: 586 },
  { type: 'hudobna', id: 1610604303, options: ['Bosorka', 'Stužková', 'Amnestia na neveru', 'Čaba, neblázni'] },
  { type: 'klasicka', id: 624 },
  { type: 'zoradovacka', id: 16 },
  { type: 'klasicka', id: 773 },
  { type: 'obrazkova', id: 211, options: ['Paella', 'Rizoto', 'Kuskus', 'Guláš'] },
  { type: 'klasicka', id: 592 },
  { type: 'klasicka', id: 1010 },
  // 3. kolo
  { type: 'klasicka', id: 607 },
  { type: 'obrazkova', id: 959, options: ['Frida Kahlo', 'Georgia O’Keeffe', 'Tamara de Lempicka', 'Leonora Carrington'] },
  { type: 'klasicka', id: 486 },
  { type: 'hudobna', id: 734835677, options: ['Zelená', 'Dá dá dá', 'Modlitba pro partu', 'Na kovárně to je nářez'] },
  { type: 'klasicka', id: 656 },
  { type: 'zoradovacka', id: 6 },
  { type: 'klasicka', id: 707 },
  { type: 'obrazkova', id: 100, options: ['Pásavec', 'Mravčiar', 'Leňochod', 'Jazvec'] },
  { type: 'klasicka', id: 827 },
  { type: 'klasicka', id: 799 },
  // 4. kolo
  { type: 'klasicka', id: 717 },
  { type: 'obrazkova', id: 712, options: ['Kompas', 'Barometer', 'Stopky', 'Ďalekohľad'] },
  { type: 'klasicka', id: 534 },
  { type: 'hudobna', id: 895127012, options: ['Wonderwall', 'Don’t Look Back in Anger', 'Champagne Supernova', 'Live Forever'] },
  { type: 'klasicka', id: 755 },
  { type: 'zoradovacka', id: 12 },
  { type: 'klasicka', id: 627 },
  { type: 'obrazkova', id: 528, options: ['Trolltunga', 'Preikestolen', 'Kjeragbolten', 'Geirangerfjord'] },
  { type: 'klasicka', id: 836 },
  { type: 'klasicka', id: 689 },
  // 5. kolo – finále
  { type: 'klasicka', id: 820 },
  { type: 'zoradovacka', id: 8 },
  { type: 'klasicka', id: 907 },
  { type: 'hudobna', id: 294461792, options: ['No One', 'If I Ain’t Got You', 'Fallin’', 'Girl on Fire'] },
  { type: 'klasicka', id: 854 },
  { type: 'zoradovacka', id: 51 },
  { type: 'klasicka', id: 928 },
  { type: 'klasicka', id: 495 },
  { type: 'zoradovacka', id: 60 },
  { type: 'klasicka', id: 974 },
]
