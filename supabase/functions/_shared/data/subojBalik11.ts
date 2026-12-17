// Všeobecný balík Súboja mozgov „11“ (17. 12. 2026).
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

export const SUBOJ_BALIK11_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 769 },
  { type: 'obrazkova', id: 209, options: ['Lasagne', 'Pizza', 'Hranolky', 'Sendvič'] },
  { type: 'hudobna', id: 269573303, options: ['Thriller', 'Beat It', 'Smooth Criminal', 'Dirty Diana'] },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď vtáky od najľahšieho po najťažšieho podľa typickej hmotnosti", items: ["Kolibrík","Sýkorka veľká","Drozd čierny","Bocian biely"], notes: ["približne 3 g","približne 18 g","približne 100 g","približne 3,5 kg"], difficulty: 1, fact: "Kolibrík váži len pár gramov, kým bocian biely môže vážiť viac než tri kilogramy." },
]

export const SUBOJ_BALIK11_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 754 },
  { type: 'obrazkova', id: 856, options: ['Jackie Chan', 'Robert De Niro', 'Leonardo DiCaprio', 'Sylvester Stallone'] },
  { type: 'klasicka', id: 965 },
  { type: 'hudobna', id: 299699599, options: ['Never Forget', 'How Deep Is Your Love', 'Back for Good', 'All That She Wants'] },
  { type: 'klasicka', id: 387 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď ázijské štáty od najmenšieho po najväčší podľa rozlohy", items: ["Japonsko","Thajsko","India","Čína"], notes: ["377 975 km²","513 120 km²","3 287 263 km²","približne 9,6 mil. km²"], difficulty: 2, fact: "Čína je rozlohou tretím najväčším štátom sveta po Rusku a Kanade." },
  { type: 'klasicka', id: 94 },
  { type: 'obrazkova', id: 27, options: ['Žaba', 'Korytnačka', 'Krokodíl', 'Had'] },
  { type: 'klasicka', id: 838 },
  { type: 'klasicka', id: 395 },
  // 2. kolo
  { type: 'klasicka', id: 147 },
  { type: 'obrazkova', id: 412, options: ['Šikmá veža v Pise', 'Pražský hrad', 'Edinburský hrad', 'Hrad Wawel'] },
  { type: 'klasicka', id: 69 },
  { type: 'hudobna', id: 388155876, options: ['You Got It', 'Only the Lonely', 'Alors on danse', 'I Say a Little Prayer'] },
  { type: 'klasicka', id: 1004 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď ázijské rieky od najkratšej po najdlhšiu", items: ["Ganga","Eufrat","Mekong","Jang-c’-ťiang"], notes: ["2 525 km","2 800 km","4 350 km","6 300 km"], difficulty: 2, fact: "Jang-c’-ťiang je najdlhšou riekou Ázie." },
  { type: 'klasicka', id: 527 },
  { type: 'obrazkova', id: 480, options: ['Berlínsky múr', 'Times Square', 'Buckinghamský palác', 'Socha Krista Spasiteľa'] },
  { type: 'klasicka', id: 394 },
  { type: 'klasicka', id: 194 },
  // 3. kolo
  { type: 'klasicka', id: 520 },
  { type: 'obrazkova', id: 94, options: ['Lemur kata', 'Pavián', 'Gibon', 'Mandril'] },
  { type: 'klasicka', id: 889 },
  { type: 'hudobna', id: 947701032, options: ['Under the Bridge', 'Thunderstruck', 'Yesterday', 'Wind of Change'] },
  { type: 'klasicka', id: 832 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď africké vrchy od najnižšieho po najvyšší", items: ["Toubkal","Rwenzori","Mount Kenya","Kilimandžáro"], notes: ["4 167 m","5 109 m","5 199 m","5 895 m"], difficulty: 2, fact: "Kilimandžáro je najvyšším vrchom Afriky a zároveň najvyššou voľne stojacou horou sveta." },
  { type: 'klasicka', id: 898 },
  { type: 'klasicka', id: 208 },
  { type: 'klasicka', id: 406 },
  { type: 'klasicka', id: 885 },
  // 4. kolo
  { type: 'klasicka', id: 807 },
  { type: 'obrazkova', id: 992, options: ['Alan Turing', 'Sigmund Freud', 'Galileo Galilei', 'Martin Luther'] },
  { type: 'klasicka', id: 182 },
  { type: 'hudobna', id: 1110087159, options: ['Alone', 'Mi Chico', 'We Don\'t Talk Anymore', 'What Makes You Beautiful'] },
  { type: 'klasicka', id: 640 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď chemické prvky od najskôr objaveného po najneskôr objavený", items: ["Fosfor","Kyslík","Hliník","Rádium"], notes: ["objavený 1669","objavený 1774","objavený 1825","objavený 1898"], difficulty: 3, fact: "Fosfor objavil alchymista Hennig Brand pri pokusoch s močom a jeho názov znamená nositeľ svetla." },
  { type: 'klasicka', id: 183 },
  { type: 'obrazkova', id: 372, options: ['Shakshuka', 'Empanada', 'Pad thai', 'Ceviche'] },
  { type: 'klasicka', id: 632 },
  { type: 'klasicka', id: 1000 },
  // 5. kolo – finále
  { type: 'klasicka', id: 741 },
  { type: 'obrazkova', id: 752, options: ['3D tlačiareň', 'Procesor', 'Headset virtuálnej reality', 'Vinylová platňa'] },
  { type: 'klasicka', id: 16 },
  { type: 'hudobna', id: 1741842048, options: ['Eyes Closed', 'Shivers', 'Go Easy', 'BIRDS OF A FEATHER'] },
  { type: 'klasicka', id: 239 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď európske rieky od najkratšej po najdlhšiu", items: ["Temža","Seina","Rýn","Dunaj"], notes: ["346 km","777 km","1 233 km","približne 2 850 km"], difficulty: 1, fact: "Dunaj preteká desiatimi štátmi, čo je najviac zo všetkých riek sveta." },
  { type: 'klasicka', id: 91 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď hlavné mestá od najnižšej po najvyššiu nadmorskú výšku", items: ["Amsterdam","Berlín","Praha","Madrid"], notes: ["približne 2 m n. m.","približne 34 m n. m.","približne 235 m n. m.","približne 667 m n. m."], difficulty: 2, fact: "Madrid patrí medzi najvyššie položené hlavné mestá Európskej únie." },
  { type: 'klasicka', id: 314 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď púšte od najmenšej po najväčšiu podľa rozlohy", items: ["Púšť Namib","Atacama","Mojave","Kalahari"], notes: ["približne 81 000 km²","približne 105 000 km²","približne 124 000 km²","približne 900 000 km²"], difficulty: 2, fact: "Atacama v Čile patrí k najsuchším miestam na Zemi." },
]
