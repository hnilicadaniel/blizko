// Všeobecný balík Súboja mozgov „13“ (17. 12. 2026).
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

export const SUBOJ_BALIK13_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 423 },
  { type: 'obrazkova', id: 253, options: ['Mlieko', 'Maslo', 'Syr', 'Jogurt'] },
  { type: 'hudobna', id: 430455317, options: ['Cheri Cheri Lady', 'Brother Louie', 'The Best', 'Summer of \'69'] },
  { type: 'zoradovacka-vlastna', category: "Vesmír", prompt: "Zoraď planéty od najkratšieho po najdlhší rok", items: ["Zem","Mars","Jupiter","Saturn"], notes: ["rok trvá 365 dní","rok trvá 687 dní","rok trvá približne 12 rokov","rok trvá približne 29 rokov"], difficulty: 1, fact: "Jeden rok na Saturne trvá takmer 29 pozemských rokov." },
]

export const SUBOJ_BALIK13_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 505 },
  { type: 'obrazkova', id: 829, options: ['Scarlett Johansson', 'Julia Roberts', 'Angelina Jolie', 'Emma Watson'] },
  { type: 'klasicka', id: 966 },
  { type: 'hudobna', id: 1441164805, options: ['Yesterday', 'Hey Jude', 'Wind of Change', 'Stairway to Heaven'] },
  { type: 'klasicka', id: 881 },
  { type: 'zoradovacka-vlastna', category: "Šport", prompt: "Zoraď futbalové reprezentácie od najskôr získaného po najneskôr získaný prvý titul majstra sveta", items: ["Uruguaj","Taliansko","Nemecko","Anglicko"], notes: ["prvý titul 1930","prvý titul 1934","prvý titul 1954","prvý titul 1966"], difficulty: 2, fact: "Prvé majstrovstvá sveta vo futbale v roku 1930 vyhral domáci Uruguaj." },
  { type: 'klasicka', id: 561 },
  { type: 'obrazkova', id: 437, options: ['Veľký kaňon', 'Machu Picchu', 'Niagarské vodopády', 'Mount Everest'] },
  { type: 'klasicka', id: 783 },
  { type: 'klasicka', id: 785 },
  // 2. kolo
  { type: 'klasicka', id: 808 },
  { type: 'obrazkova', id: 954, options: ['Vincent van Gogh', 'Pablo Picasso', 'Leonardo da Vinci', 'Michelangelo Buonarroti'] },
  { type: 'klasicka', id: 205 },
  { type: 'hudobna', id: 203133177, options: ['Pour que tu m’aimes encore', 'My Heart Will Go On', 'It\'s All Coming Back to Me Now', '...Baby One More Time'] },
  { type: 'klasicka', id: 938 },
  { type: 'zoradovacka-vlastna', category: "Šport", prompt: "Zoraď mestá od najstaršieho po najnovšie podľa prvého usporiadania zimných olympijských hier", items: ["Chamonix","St. Moritz","Lake Placid","Garmisch-Partenkirchen"], notes: ["1924","1928","1932","1936"], difficulty: 2, fact: "Prvé zimné olympijské hry sa konali v roku 1924 vo francúzskom Chamonix." },
  { type: 'klasicka', id: 925 },
  { type: 'obrazkova', id: 256, options: ['Slanina', 'Rezeň', 'Šunka', 'Steak'] },
  { type: 'klasicka', id: 911 },
  { type: 'klasicka', id: 796 },
  // 3. kolo
  { type: 'klasicka', id: 968 },
  { type: 'obrazkova', id: 448, options: ['Terakotová armáda', 'Veže Petronas', 'Malá morská víla', 'Mount Rushmore'] },
  { type: 'klasicka', id: 675 },
  { type: 'hudobna', id: 974503191, options: ['Sweet Little Something', 'Obuj si mé boty', 'Plakala', 'Marie'] },
  { type: 'klasicka', id: 330 },
  { type: 'zoradovacka-vlastna', category: "História", prompt: "Zoraď udalosti od najstaršej po najnovšiu", items: ["Potopenie Titanicu","Začiatok prvej svetovej vojny","Krach na newyorskej burze","Začiatok druhej svetovej vojny"], notes: ["1912","1914","1929","1939"], difficulty: 2, fact: "Titanic sa potopil v apríli 1912 počas svojej prvej plavby." },
  { type: 'klasicka', id: 623 },
  { type: 'klasicka', id: 984 },
  { type: 'klasicka', id: 694 },
  { type: 'klasicka', id: 548 },
  // 4. kolo
  { type: 'klasicka', id: 292 },
  { type: 'obrazkova', id: 1051, options: ['Kurt Cobain', 'Frank Sinatra', 'Louis Armstrong', 'Jimi Hendrix'] },
  { type: 'klasicka', id: 896 },
  { type: 'hudobna', id: 1411627254, options: ['Next to Me', 'Believer', 'Perfect', 'Hello'] },
  { type: 'klasicka', id: 521 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď africké rieky od najkratšej po najdlhšiu", items: ["Zambezi","Niger","Kongo","Níl"], notes: ["2 574 km","4 180 km","4 700 km","približne 6 650 km"], difficulty: 3, fact: "Rieka Kongo je najhlbšou riekou sveta, miestami hlbokou viac než 200 metrov." },
  { type: 'klasicka', id: 909 },
  { type: 'obrazkova', id: 191, options: ['Hroch malý', 'Nosorožec indický', 'Okapi', 'Saiga'] },
  { type: 'klasicka', id: 581 },
  { type: 'klasicka', id: 894 },
  // 5. kolo – finále
  { type: 'klasicka', id: 834 },
  { type: 'obrazkova', id: 753, options: ['Headset virtuálnej reality', '3D tlačiareň', 'Procesor', 'Reproduktor'] },
  { type: 'klasicka', id: 28 },
  { type: 'hudobna', id: 1545341251, options: ['Afterglow', 'Shivers', 'Perfect', 'Photograph'] },
  { type: 'klasicka', id: 709 },
  { type: 'zoradovacka-vlastna', category: "Vynálezy", prompt: "Zoraď míľniky od najstaršieho po najnovší", items: ["Prvá trvalá fotografia","Telefón","Prvý rádiový prenos","Prvá televízna demonštrácia"], notes: ["1826","1876","1895","1926"], difficulty: 1, fact: "Prvú trvalú fotografiu vytvoril Nicéphore Niépce v roku 1826 a expozícia trvala niekoľko hodín." },
  { type: 'klasicka', id: 650 },
  { type: 'zoradovacka-vlastna', category: "História", prompt: "Zoraď udalosti studenej vojny od najstaršej po najnovšiu", items: ["Vznik NATO","Začiatok kórejskej vojny","Kubánska raketová kríza","Pád Berlínskeho múru"], notes: ["1949","1950","1962","1989"], difficulty: 2, fact: "Berlínsky múr rozdeľoval mesto od roku 1961 až do svojho pádu v roku 1989." },
  { type: 'klasicka', id: 218 },
  { type: 'zoradovacka-vlastna', category: "História", prompt: "Zoraď rímskych cisárov od najskôr nastúpeného po najneskôr nastúpeného", items: ["Augustus","Tiberius","Nero","Traján"], notes: ["nastúpil 27 pred n. l.","nastúpil 14 n. l.","nastúpil 54 n. l.","nastúpil 98 n. l."], difficulty: 2, fact: "Augustus bol prvým rímskym cisárom a vládol viac než štyridsať rokov." },
]
