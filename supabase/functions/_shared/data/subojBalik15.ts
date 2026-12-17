// Všeobecný balík Súboja mozgov „15“ (17. 12. 2026).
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

export const SUBOJ_BALIK15_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 970 },
  { type: 'obrazkova', id: 636, options: ['Chladnička', 'Žehlička', 'Hrniec', 'Nôž'] },
  { type: 'hudobna', id: 1462052153, options: ['Srdce nehasnou', 'Každý ráno', 'Obuj si mé boty', 'Dlouhá noc'] },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď živočíchy od najmenšieho po najväčší počet nôh", items: ["Had","Sliepka","Pes","Pavúk"], notes: ["0 nôh","2 nohy","4 nohy","8 nôh"], difficulty: 1, fact: "Pavúky nie sú hmyz – okrem ôsmich nôh majú aj dve hlavné časti tela." },
]

export const SUBOJ_BALIK15_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 86 },
  { type: 'obrazkova', id: 830, options: ['Angelina Jolie', 'Sandra Bullock', 'Scarlett Johansson', 'Jennifer Aniston'] },
  { type: 'klasicka', id: 857 },
  { type: 'hudobna', id: 217271368, options: ['I Don\'t Want to Miss a Thing', 'Dream On', 'Cryin\'', 'A Whole New World'] },
  { type: 'klasicka', id: 883 },
  { type: 'zoradovacka-vlastna', category: "Jedlo", prompt: "Zoraď papriky od najmiernejšej po najpálivejšiu podľa Scovilleho stupnice", items: ["Sladká paprika","Jalapeño","Cayenne","Habanero"], notes: ["0 SHU","približne 5 000 SHU","približne 40 000 SHU","približne 300 000 SHU"], difficulty: 2, fact: "Pálivosť paprík spôsobuje látka kapsaicín a meria sa v Scovilleho jednotkách." },
  { type: 'klasicka', id: 819 },
  { type: 'obrazkova', id: 982, options: ['Isaac Newton', 'Marie Curieová-Skłodowska', 'Thomas Alva Edison', 'Albert Einstein'] },
  { type: 'klasicka', id: 978 },
  { type: 'klasicka', id: 151 },
  // 2. kolo
  { type: 'klasicka', id: 937 },
  { type: 'obrazkova', id: 316, options: ['Brokolica', 'Paradajka', 'Uhorka', 'Hrášok'] },
  { type: 'klasicka', id: 567 },
  { type: 'hudobna', id: 580708059, options: ['Kashmir', 'Stairway to Heaven', 'Yesterday', 'Enter Sandman'] },
  { type: 'klasicka', id: 186 },
  { type: 'zoradovacka-vlastna', category: "Jedlo", prompt: "Zoraď potraviny od najnižšieho po najvyšší obsah vody", items: ["Jablko","Jahoda","Dyňa červená","Uhorka"], notes: ["približne 86 % vody","približne 91 % vody","približne 92 % vody","približne 95 % vody"], difficulty: 2, fact: "Uhorka tvorí z približne 95 percent voda." },
  { type: 'klasicka', id: 212 },
  { type: 'obrazkova', id: 263, options: ['Pečené kura', 'Šunka', 'Steak', 'Rezeň'] },
  { type: 'klasicka', id: 948 },
  { type: 'klasicka', id: 867 },
  // 3. kolo
  { type: 'klasicka', id: 620 },
  { type: 'obrazkova', id: 683, options: ['Píla', 'Kotva', 'Teleskop', 'Šijací stroj'] },
  { type: 'klasicka', id: 805 },
  { type: 'hudobna', id: 1445855879, options: ['Say It Right', 'I\'m Like a Bird', 'Halo', 'Hey Ya!'] },
  { type: 'klasicka', id: 84 },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď cicavce od najľahšieho po najťažšieho podľa typickej hmotnosti", items: ["Netopier","Veverička stromová","Líška hrdzavá","Medveď hnedý"], notes: ["približne 10 g","približne 300 g","približne 6 kg","približne 300 kg"], difficulty: 2, fact: "Netopiere sú jediné cicavce, ktoré dokážu aktívne lietať." },
  { type: 'klasicka', id: 73 },
  { type: 'klasicka', id: 299 },
  { type: 'klasicka', id: 991 },
  { type: 'klasicka', id: 341 },
  // 4. kolo
  { type: 'klasicka', id: 263 },
  { type: 'obrazkova', id: 477, options: ['Manneken Pis', 'Reťazový most v Budapešti', 'Etna', 'Nyhavn'] },
  { type: 'klasicka', id: 539 },
  { type: 'hudobna', id: 252058375, options: ['Sarà perché ti amo', 'I Say a Little Prayer', 'Alors on danse', 'Can\'t Help Falling In Love'] },
  { type: 'klasicka', id: 25 },
  { type: 'zoradovacka-vlastna', category: "História", prompt: "Zoraď bitky od najstaršej po najnovšiu", items: ["Bitka pri Hastingse","Bitka pri Azincourte","Bitka pri Lepante","Bitka pri Waterloo"], notes: ["1066","1415","1571","1815"], difficulty: 3, fact: "Bitka pri Waterloo v roku 1815 definitívne ukončila vládu Napoleona Bonaparta." },
  { type: 'klasicka', id: 975 },
  { type: 'obrazkova', id: 127, options: ['Kondor veľký', 'Prepelica poľná', 'Kvoka', 'Jastrab lesný'] },
  { type: 'klasicka', id: 585 },
  { type: 'klasicka', id: 224 },
  // 5. kolo – finále
  { type: 'klasicka', id: 921 },
  { type: 'obrazkova', id: 967, options: ['Richard Wagner', 'Piotr Iľjič Čajkovskij', 'Giuseppe Verdi', 'Johann Sebastian Bach'] },
  { type: 'klasicka', id: 245 },
  { type: 'hudobna', id: 1440811846, options: ['Sun Is Shining', 'No Woman, No Cry', 'Crazy Baldhead', 'Don\'t Go Breaking My Heart'] },
  { type: 'klasicka', id: 210 },
  { type: 'zoradovacka-vlastna', category: "Šport", prompt: "Zoraď športy od najmenšieho po najväčší počet hráčov jedného tímu na ihrisku", items: ["Plážový volejbal","Basketbal","Hádzaná","Futbal"], notes: ["2 hráči","5 hráčov","7 hráčov","11 hráčov"], difficulty: 1, fact: "V hádzanej nastupuje jeden tím so siedmimi hráčmi vrátane brankára." },
  { type: 'klasicka', id: 698 },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď vajcia od najmenšieho po najväčšie podľa dĺžky", items: ["Vajce kolibríka","Slepačie vajce","Labutie vajce","Pštrosie vajce"], notes: ["približne 1 cm","približne 6 cm","približne 11 cm","približne 15 cm"], difficulty: 2, fact: "Pštrosie vajce je najväčším vajcom zo všetkých žijúcich vtákov." },
  { type: 'klasicka', id: 192 },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď vtáky od najkratšej po najdlhšiu typickú dĺžku života vo voľnej prírode", items: ["Vrabec domový","Holub domáci","Bocian biely","Papagáj ara"], notes: ["približne 3 roky","približne 6 rokov","približne 20 rokov","približne 50 rokov"], difficulty: 2, fact: "Papagáje ara patria k najdlhšie žijúcim vtákom." },
]
