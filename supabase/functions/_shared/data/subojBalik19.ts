// Všeobecný balík Súboja mozgov „19“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 vlastných zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných /
// 10 ťažkých. Rozloženie kôl ako v balíku 02. Témy ani správne
// odpovede sa neopakujú vnútri balíka ani voči balíkom 01–10,
// F01–F10 a M01–M10. Bez slovenskej a vianočnej tematiky.
// Pri obrázkových a hudobných otázkach sú pevné aj nesprávne
// možnosti, aby sa balík nemenil. Súbor žije len na serveri,
// lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK19_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 568 },
  { type: 'obrazkova', id: 631, options: ['Pohár', 'Panvica', 'Nôž', 'Kanvica'] },
  { type: 'hudobna', id: 1385983697, options: ['Pár přátel', 'Malá dáma', 'Discopříběh', 'Zůstaň tu se mnou (Za sny)'] },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď európske štáty od najmenej ľudnatého po najľudnatejší", items: ["Island","Írsko","Holandsko","Španielsko"], notes: ["približne 0,4 mil. obyvateľov","približne 5,3 mil. obyvateľov","približne 18 mil. obyvateľov","približne 48 mil. obyvateľov"], difficulty: 1, fact: "Na Islande žije menej ľudí než v mnohých európskych veľkomestách." },
]

export const SUBOJ_BALIK19_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 317 },
  { type: 'obrazkova', id: 629, options: ['Lyžica', 'Vidlička', 'Chladnička', 'Hrniec'] },
  { type: 'klasicka', id: 516 },
  { type: 'hudobna', id: 258670797, options: ['Più bella cosa', 'L\'aurora', 'I Got You (I Feel Good)', 'Hurt'] },
  { type: 'klasicka', id: 502 },
  { type: 'zoradovacka-vlastna', category: "Umenie", prompt: "Zoraď maliarov od najskôr narodeného po najneskôr narodeného", items: ["Michelangelo Buonarroti","Caravaggio","Francisco Goya","Claude Monet"], notes: ["narodený 1475","narodený 1571","narodený 1746","narodený 1840"], difficulty: 2, fact: "Claude Monet dal svojím obrazom Impresia, východ slnka názov celému impresionizmu." },
  { type: 'klasicka', id: 411 },
  { type: 'obrazkova', id: 38, options: ['Orangutan', 'Gorila', 'Šimpanz', 'Pavián'] },
  { type: 'klasicka', id: 776 },
  { type: 'klasicka', id: 823 },
  // 2. kolo
  { type: 'klasicka', id: 385 },
  { type: 'obrazkova', id: 673, options: ['Kabelka', 'Okuliare', 'Šál', 'Šaty'] },
  { type: 'klasicka', id: 503 },
  { type: 'hudobna', id: 572528772, options: ['Because of You', 'Since U Been Gone', 'Viva La Vida', 'Lose Yourself'] },
  { type: 'klasicka', id: 307 },
  { type: 'zoradovacka-vlastna', category: "Literatúra", prompt: "Zoraď spisovateľky od najskôr narodenej po najneskôr narodenú", items: ["Jane Austenová","Charlotte Brontëová","Agatha Christie","J. K. Rowlingová"], notes: ["narodená 1775","narodená 1816","narodená 1890","narodená 1965"], difficulty: 2, fact: "Agatha Christie je najpredávanejšou autorkou beletrie všetkých čias." },
  { type: 'klasicka', id: 430 },
  { type: 'obrazkova', id: 231, options: ['Cheesecake', 'Vafle', 'Sušienky', 'Donut'] },
  { type: 'klasicka', id: 678 },
  { type: 'klasicka', id: 376 },
  // 3. kolo
  { type: 'klasicka', id: 37 },
  { type: 'obrazkova', id: 1326, options: ['Monica Bellucci', 'Jenna Ortega', 'Natalie Portman', 'Sydney Sweeney'] },
  { type: 'klasicka', id: 560 },
  { type: 'hudobna', id: 714526100, options: ['Friend Like Me', 'A Whole New World', 'You\'re the One That I Want', 'Circle of Life'] },
  { type: 'klasicka', id: 400 },
  { type: 'zoradovacka-vlastna', category: "Umenie", prompt: "Zoraď sochy od najnižšej po najvyššiu podľa výšky samotnej sochy", items: ["Dávid od Michelangela","Kristus Spasiteľ v Riu","Socha slobody","Matka vlasť vo Volgograde"], notes: ["5,2 m","30 m","46 m","52 m"], difficulty: 2, fact: "Socha Matka vlasť vo Volgograde meria s mečom až 85 metrov." },
  { type: 'klasicka', id: 869 },
  { type: 'klasicka', id: 982 },
  { type: 'klasicka', id: 596 },
  { type: 'klasicka', id: 251 },
  // 4. kolo
  { type: 'klasicka', id: 39 },
  { type: 'obrazkova', id: 507, options: ['Florentský dóm', 'Sixtínska kaplnka', 'Parthenón', 'Katedrála svätého Pavla v Londýne'] },
  { type: 'klasicka', id: 536 },
  { type: 'hudobna', id: 191035851, options: ['Poison', 'Love\'s a Loaded Gun', 'Sweet Child O\' Mine', 'Wind of Change'] },
  { type: 'klasicka', id: 745 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď moria od najmenšieho po najväčšie podľa rozlohy", items: ["Kaspické more","Baltské more","Čierne more","Stredozemné more"], notes: ["približne 371 000 km²","približne 377 000 km²","približne 436 000 km²","približne 2,5 mil. km²"], difficulty: 3, fact: "Kaspické more je v skutočnosti najväčším jazerom sveta." },
  { type: 'klasicka', id: 89 },
  { type: 'obrazkova', id: 95, options: ['Gibon', 'Mandril', 'Pavián', 'Lemur kata'] },
  { type: 'klasicka', id: 917 },
  { type: 'klasicka', id: 842 },
  // 5. kolo – finále
  { type: 'klasicka', id: 369 },
  { type: 'obrazkova', id: 993, options: ['Ada Lovelaceová', 'Dmitrij Mendelejev', 'Ibn Síná', 'Max Planck'] },
  { type: 'klasicka', id: 976 },
  { type: 'hudobna', id: 261648942, options: ['Temperature', 'Get Busy', 'Give Me Everything', 'I\'m Not the Only One'] },
  { type: 'klasicka', id: 727 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď kovy od najnižšej po najvyššiu teplotu topenia", items: ["Ortuť","Cín","Hliník","Železo"], notes: ["−39 °C","232 °C","660 °C","1 538 °C"], difficulty: 1, fact: "Ortuť je jediný kov, ktorý je pri bežnej izbovej teplote tekutý." },
  { type: 'klasicka', id: 346 },
  { type: 'zoradovacka-vlastna', category: "Technológie", prompt: "Zoraď videohry od najstaršej po najnovšiu podľa vydania", items: ["Pong","Tetris","Super Mario Bros.","Minecraft"], notes: ["1972","1984","1985","2011"], difficulty: 2, fact: "Tetris vytvoril v roku 1984 sovietsky programátor Alexej Pažitnov." },
  { type: 'klasicka', id: 402 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď teploty od najnižšej po najvyššiu", items: ["Topenie ľadu","Telesná teplota človeka","Var vody","Topenie hliníka"], notes: ["0 °C","približne 37 °C","100 °C","660 °C"], difficulty: 2, fact: "Voda vrie pri bežnom tlaku pri 100 °C, na vysokých horách však pri nižšej teplote." },
]
