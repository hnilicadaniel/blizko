// Všeobecný balík Súboja mozgov „14“ (17. 12. 2026).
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

export const SUBOJ_BALIK14_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 897 },
  { type: 'obrazkova', id: 602, options: ['Batoh', 'Zubná kefka', 'Pohovka', 'Zapaľovač'] },
  { type: 'hudobna', id: 1083498436, options: ['Až to se mnu sekne', 'U nás na severu', 'Discopříběh', 'Šrouby a matice'] },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď hlavné mestá od najzápadnejšieho po najvýchodnejšie", items: ["Lisabon","Madrid","Paríž","Berlín"], notes: ["Portugalsko","Španielsko","Francúzsko","Nemecko"], difficulty: 1, fact: "Lisabon je najzápadnejším hlavným mestom pevninskej Európy." },
]

export const SUBOJ_BALIK14_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 422 },
  { type: 'obrazkova', id: 852, options: ['George Clooney', 'Al Pacino', 'Leonardo DiCaprio', 'Keanu Reeves'] },
  { type: 'klasicka', id: 357 },
  { type: 'hudobna', id: 572179973, options: ['Locked Out of Heaven', 'That\'s What I Like', 'Versace on the Floor', 'Uptown Funk'] },
  { type: 'klasicka', id: 613 },
  { type: 'zoradovacka-vlastna', category: "Literatúra", prompt: "Zoraď knihy od najstaršej po najnovšiu podľa prvého vydania", items: ["Don Quijote","Pýcha a predsudok","Moby Dick","1984"], notes: ["1605","1813","1851","1949"], difficulty: 2, fact: "Román 1984 Georgea Orwella vyšiel v roku 1949 a dal svetu pojem Veľký brat." },
  { type: 'klasicka', id: 803 },
  { type: 'obrazkova', id: 663, options: ['Basketbalová lopta', 'Hokejka', 'Snowboard', 'Futbalová lopta'] },
  { type: 'klasicka', id: 187 },
  { type: 'klasicka', id: 835 },
  // 2. kolo
  { type: 'klasicka', id: 418 },
  { type: 'obrazkova', id: 11, options: ['Sliepka', 'Páv korunkatý', 'Tučniak cisársky', 'Plameniak ružový'] },
  { type: 'klasicka', id: 518 },
  { type: 'hudobna', id: 663097965, options: ['Do I Wanna Know?', 'Stairway to Heaven', 'Yesterday', 'Smoke on the Water'] },
  { type: 'klasicka', id: 77 },
  { type: 'zoradovacka-vlastna', category: "Umenie", prompt: "Zoraď obrazy od najstaršieho po najnovší podľa dokončenia", items: ["Posledná večera","Dievča s perlovou náušnicou","Slnečnice","Guernica"], notes: ["dokončená 1498","dokončené približne 1665","dokončené 1888","dokončená 1937"], difficulty: 2, fact: "Guernicu namaľoval Pablo Picasso v roku 1937 ako reakciu na bombardovanie baskického mesta." },
  { type: 'klasicka', id: 903 },
  { type: 'obrazkova', id: 65, options: ['Gepard štíhly', 'Leopard', 'Tiger', 'Vlk'] },
  { type: 'klasicka', id: 523 },
  { type: 'klasicka', id: 163 },
  // 3. kolo
  { type: 'klasicka', id: 287 },
  { type: 'obrazkova', id: 969, options: ['Charles Dickens', 'J. R. R. Tolkien', 'Victor Hugo', 'Jules Verne'] },
  { type: 'klasicka', id: 414 },
  { type: 'hudobna', id: 710663012, options: ['It\'s a Sin', 'West End Girls', 'Cheri Cheri Lady', 'Listen to Your Heart'] },
  { type: 'klasicka', id: 397 },
  { type: 'zoradovacka-vlastna', category: "Stavby", prompt: "Zoraď stavby od najskôr dokončenej po najneskôr dokončenú", items: ["Katedrála Notre-Dame v Paríži","Chrám svätého Petra v Ríme","Tádž Mahal","Eiffelova veža"], notes: ["hlavná časť dokončená 1345","dokončený 1626","dokončený 1653","dokončená 1889"], difficulty: 2, fact: "Eiffelova veža bola postavená ako vstupná brána svetovej výstavy v roku 1889." },
  { type: 'klasicka', id: 440 },
  { type: 'klasicka', id: 789 },
  { type: 'klasicka', id: 598 },
  { type: 'klasicka', id: 876 },
  // 4. kolo
  { type: 'klasicka', id: 261 },
  { type: 'obrazkova', id: 695, options: ['Kombajn', 'Umelý satelit', 'Žeriav', 'Karavan'] },
  { type: 'klasicka', id: 158 },
  { type: 'hudobna', id: 1434877965, options: ['Everyday', 'Jailhouse Rock', 'Più bella cosa', 'Vivo per lei'] },
  { type: 'klasicka', id: 583 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď juhoamerické štáty od najmenšieho po najväčší podľa rozlohy", items: ["Uruguaj","Ekvádor","Čile","Peru"], notes: ["176 215 km²","283 561 km²","756 102 km²","1 285 216 km²"], difficulty: 3, fact: "Čile je dlhé viac než 4 300 kilometrov, no priemerne široké len okolo 175 kilometrov." },
  { type: 'klasicka', id: 774 },
  { type: 'obrazkova', id: 383, options: ['Panna cotta', 'Crème brûlée', 'Sacherova torta', 'Éclair'] },
  { type: 'klasicka', id: 684 },
  { type: 'klasicka', id: 929 },
  // 5. kolo – finále
  { type: 'klasicka', id: 246 },
  { type: 'obrazkova', id: 541, options: ['Kaňon Bryce', 'Denali', 'Moherské útesy', 'Údolie Wadi Rum'] },
  { type: 'klasicka', id: 840 },
  { type: 'hudobna', id: 220385946, options: ['Sunny', 'Rasputin', 'Ma Baker', 'Don\'t Go Breaking My Heart'] },
  { type: 'klasicka', id: 46 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď európske štáty od najmenšieho po najväčší podľa rozlohy", items: ["Monako","Malta","Luxembursko","Belgicko"], notes: ["približne 2 km²","316 km²","2 586 km²","30 528 km²"], difficulty: 1, fact: "Monako je po Vatikáne druhým najmenším štátom sveta." },
  { type: 'klasicka', id: 847 },
  { type: 'zoradovacka-vlastna', category: "Vynálezy", prompt: "Zoraď vynálezy a objavy od najstaršieho po najnovší", items: ["Newcomenov parný stroj","Dynamit","Fotografický film Kodak","Objav röntgenových lúčov"], notes: ["1712","1867","1888","1895"], difficulty: 2, fact: "Alfred Nobel si dynamit dal patentovať v roku 1867 a neskôr založil Nobelove ceny." },
  { type: 'klasicka', id: 866 },
  { type: 'zoradovacka-vlastna', category: "Všeobecné", prompt: "Zoraď firmy od najstaršej po najnovšiu podľa založenia", items: ["Coca-Cola Company","Ford","Adidas","Apple"], notes: ["založená 1892","založená 1903","založená 1949","založená 1976"], difficulty: 2, fact: "Firmu Adidas založil v roku 1949 Adolf Dassler, prezývaný Adi." },
]
