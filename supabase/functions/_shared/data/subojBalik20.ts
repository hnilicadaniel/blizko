// Všeobecný balík Súboja mozgov „20“ (17. 12. 2026).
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

export const SUBOJ_BALIK20_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 955 },
  { type: 'obrazkova', id: 627, options: ['Nôž', 'Lyžica', 'Práčka', 'Pohár'] },
  { type: 'hudobna', id: 1411628233, options: ['Believer', 'Next to Me', 'Sugar', 'Summer'] },
  { type: 'zoradovacka-vlastna', category: "Stavby", prompt: "Zoraď stavby od najnižšej po najvyššiu", items: ["Socha slobody","Elizabeth Tower (Big Ben)","Eiffelova veža","Burdž Chalífa"], notes: ["93 m vrátane podstavca","96 m","330 m","828 m"], difficulty: 1, fact: "Burdž Chalífa v Dubaji je najvyššou budovou sveta a meria 828 metrov." },
]

export const SUBOJ_BALIK20_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 291 },
  { type: 'obrazkova', id: 343, options: ['Pivo', 'Vodka', 'Šampanské', 'Whisky'] },
  { type: 'klasicka', id: 877 },
  { type: 'hudobna', id: 1469581184, options: ['I Got You (I Feel Good)', 'The Payback', 'Vivo per lei', 'Hit the Road Jack'] },
  { type: 'klasicka', id: 174 },
  { type: 'zoradovacka-vlastna', category: "Jedlo", prompt: "Zoraď nápoje od najnižšieho po najvyšší typický obsah alkoholu", items: ["Pivo","Víno","Portské víno","Vodka"], notes: ["približne 5 %","približne 12 %","približne 20 %","približne 40 %"], difficulty: 2, fact: "Portské víno je fortifikované, preto má výrazne viac alkoholu než bežné víno." },
  { type: 'klasicka', id: 953 },
  { type: 'obrazkova', id: 1013, options: ['Abraham Lincoln', 'Kleopatra', 'Martin Luther King', 'Princezná Diana'] },
  { type: 'klasicka', id: 184 },
  { type: 'klasicka', id: 433 },
  // 2. kolo
  { type: 'klasicka', id: 83 },
  { type: 'obrazkova', id: 767, options: ['Mikina', 'Šaty', 'Ponožky', 'Peňaženka'] },
  { type: 'klasicka', id: 609 },
  { type: 'hudobna', id: 1440838314, options: ['Simple Man', 'Tuesday\'s Gone', 'Yesterday', 'Stairway to Heaven'] },
  { type: 'klasicka', id: 532 },
  { type: 'zoradovacka-vlastna', category: "Jedlo", prompt: "Zoraď nápoje od najnižšieho po najvyšší obsah kofeínu na 100 ml", items: ["Coca-Cola","Zelený čaj","Filtrovaná káva","Espresso"], notes: ["približne 10 mg","približne 15 mg","približne 40 mg","približne 200 mg"], difficulty: 2, fact: "Espresso má na 100 ml najviac kofeínu, no pije sa ho len malá šálka." },
  { type: 'klasicka', id: 78 },
  { type: 'obrazkova', id: 53, options: ['Žralok biely', 'Kapor rybničný', 'Pstruh dúhový', 'Sumec veľký'] },
  { type: 'klasicka', id: 979 },
  { type: 'klasicka', id: 161 },
  // 3. kolo
  { type: 'klasicka', id: 554 },
  { type: 'obrazkova', id: 1325, options: ['Salma Hayek', 'Jenna Ortega', 'Zendaya', 'Monica Bellucci'] },
  { type: 'klasicka', id: 352 },
  { type: 'hudobna', id: 217939769, options: ['Quit Playing Games (With My Heart)', 'I Want It That Way', 'All I Have to Give', 'It\'s Gotta Be You'] },
  { type: 'klasicka', id: 367 },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď ryby od najkratšej po najdlhšiu podľa typickej dĺžky tela", items: ["Pstruh dúhový","Šťuka severná","Sumec veľký","Žralok veľrybí"], notes: ["približne 50 cm","približne 1 m","približne 3 m","približne 12 m"], difficulty: 2, fact: "Žralok veľrybí je najväčšou rybou sveta, no živí sa najmä planktónom." },
  { type: 'klasicka', id: 987 },
  { type: 'klasicka', id: 590 },
  { type: 'klasicka', id: 926 },
  { type: 'klasicka', id: 403 },
  // 4. kolo
  { type: 'klasicka', id: 671 },
  { type: 'obrazkova', id: 511, options: ['Vezuv', 'Manneken Pis', 'Taipei 101', 'Palm Jumeirah'] },
  { type: 'klasicka', id: 728 },
  { type: 'hudobna', id: 6842175191, options: ['Neon Churches', 'Nobody\'s There', 'Faded', 'What Makes You Beautiful'] },
  { type: 'klasicka', id: 15 },
  { type: 'zoradovacka-vlastna', category: "Vesmír", prompt: "Zoraď hviezdy od najbližšej po najvzdialenejšiu od Zeme", items: ["Slnko","Proxima Centauri","Sírius","Vega"], notes: ["približne 150 mil. km","približne 4,2 svetelného roka","približne 8,6 svetelného roka","približne 25 svetelných rokov"], difficulty: 3, fact: "Svetlo zo Slnka letí na Zem približne osem minút." },
  { type: 'klasicka', id: 302 },
  { type: 'obrazkova', id: 273, options: ['Pho', 'Minestrone', 'Miso polievka', 'Tom yum'] },
  { type: 'klasicka', id: 155 },
  { type: 'klasicka', id: 344 },
  // 5. kolo – finále
  { type: 'klasicka', id: 900 },
  { type: 'obrazkova', id: 977, options: ['Alexandre Dumas', 'Fiodor Dostojevskij', 'C. S. Lewis', 'Charles Dickens'] },
  { type: 'klasicka', id: 980 },
  { type: 'hudobna', id: 1148642452, options: ['Against All Odds (Take a Look at Me Now)', 'In the Air Tonight', 'You\'ll Be In My Heart', 'Take On Me'] },
  { type: 'klasicka', id: 153 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď ostrovy v Stredozemnom mori od najmenšieho po najväčší podľa rozlohy", items: ["Mallorca","Cyprus","Sardínia","Sicília"], notes: ["3 640 km²","9 251 km²","24 100 km²","25 711 km²"], difficulty: 1, fact: "Sicília je najväčším ostrovom v Stredozemnom mori." },
  { type: 'klasicka', id: 404 },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď zvieratá od najkratšej po najdlhšiu dobu gravidity", items: ["Králik domáci","Mačka domáca","Ovca domáca","Kôň domáci"], notes: ["približne 31 dní","približne 65 dní","približne 147 dní","približne 340 dní"], difficulty: 2, fact: "Gravidita kobyly trvá približne jedenásť mesiacov." },
  { type: 'klasicka', id: 340 },
  { type: 'zoradovacka-vlastna', category: "Technológie", prompt: "Zoraď automobilky od najstaršej po najnovšiu podľa založenia firmy", items: ["Peugeot","Renault","Ford","Toyota"], notes: ["firma založená 1810","založená 1899","založená 1903","založená 1937"], difficulty: 2, fact: "Firma Peugeot vznikla v roku 1810 a spočiatku vyrábala mlynčeky a náradie." },
]
