// Hudobný balík Súboja mozgov „M07“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M7_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorý bicí nástroj tvorí okrúhly rám s blanou a kovovými plieškami?", options: ["Tamburína", "Kastanety", "Marakasy", "Triangel"], correct: 0, difficulty: 1, fact: "Kovové pliešky tamburíny pri hraní štrngajú a dopĺňajú zvuk blany." },
  { type: 'obrazkova', id: 860, options: ["Rihanna", "Taylor Swift", "Miley Cyrus", "Vinylová platňa"] },
  { type: 'hudobna', id: 585972803, options: ["All I Want for Christmas Is You", "Look Who's Talking", "It's All Coming Back to Me Now", "Never Forget"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy kapely The Beatles od najstaršieho po najnovší.", items: ["Please Please Me", "Rubber Soul", "Sgt. Pepper's Lonely Hearts Club Band", "Abbey Road"], notes: ["Album vyšiel v roku 1963.", "Album vyšiel v roku 1965.", "Album vyšiel v roku 1967.", "Album vyšiel v roku 1969."], difficulty: 1, fact: "Abbey Road bol posledný album, ktorý The Beatles nahrali, hoci Let It Be vyšiel až po ňom." },
]

export const SUBOJ_BALIK_M7_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka-vlastna', question: "Z ktorého anglického mesta pochádza kapela Oasis?", options: ["Leeds", "Sheffield", "Manchester", "Newcastle"], correct: 2, difficulty: 1, fact: "Bratia Liam a Noel Gallagherovci, zakladatelia Oasis, pochádzajú z Manchestru." },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ napísal slávne „Uhorské tance“?", options: ["Franz Schubert", "Johannes Brahms", "Robert Schumann", "Felix Mendelssohn Bartholdy"], correct: 1, difficulty: 1, fact: "Brahmsových Uhorských tancov je 21 a pôvodne ich napísal pre klavír štvorručne." },
  { type: 'klasicka-vlastna', question: "Ktorý štvorstrunový nástroj sa preslávil na Havaji?", options: ["Mandolína", "Ukulele", "Balalajka", "Banjo"], correct: 1, difficulty: 1, fact: "Ukulele má zvyčajne štyri struny a preslávilo sa najmä na Havaji." },
  { type: 'hudobna', id: 188261029, options: ["Whenever, Wherever", "Violet Hill", "Cheekah Bow Bow (That Computer Song)", "Fix You"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte skladateľov podľa roku narodenia od najstaršieho.", items: ["Antonio Vivaldi", "Johann Sebastian Bach", "Joseph Haydn", "Frédéric Chopin"], notes: ["Narodil sa v roku 1678.", "Narodil sa v roku 1685.", "Narodil sa v roku 1732.", "Narodil sa v roku 1810."], difficulty: 1, fact: "Vivaldi aj Bach patrili k vrcholným predstaviteľom barokovej hudby." },
  { type: 'hudobna', id: 1174246963, options: ["Never Let Me Down Again", "How Will I Know", "Club Tropicana", "Rebel Yell"] },
  { type: 'hudobna', id: 1691351229, options: ["Malá dáma", "Dvě láhve vína (Lajlalalaj)", "Dobrý kafe", "Nenávratná"] },
  { type: 'hudobna', id: 1652782418, options: ["Get Busy", "Bom Bidi Bom", "For You", "I'll Be There"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy Michaela Jacksona od najstaršieho po najnovší.", items: ["Off the Wall", "Thriller", "Bad", "Dangerous"], notes: ["Album vyšiel v roku 1979.", "Album vyšiel v roku 1982.", "Album vyšiel v roku 1987.", "Album vyšiel v roku 1991."], difficulty: 2, fact: "Z albumu Bad pochádza až päť singlov, ktoré dosiahli prvé miesto amerického rebríčka." },
  { type: 'hudobna', id: 1476727675, options: ["Telephone", "Despacito", "Love in the Dark", "Hate Me"] },
  // 2. kolo
  { type: 'obrazkova', id: 1297, options: ["Katy Perry", "Elton John", "Snoop Dogg", "Shakira"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte kapely podľa roku ich vzniku od najstaršej.", items: ["The Rolling Stones", "Led Zeppelin", "Queen", "U2"], notes: ["Kapela vznikla v roku 1962.", "Kapela vznikla v roku 1968.", "Kapela vznikla v roku 1970.", "Kapela vznikla v roku 1976."], difficulty: 2, fact: "U2 vznikli v Dubline, keď mali ich členovia ešte len okolo pätnásť rokov." },
  { type: 'hudobna', id: 895127014, options: ["Don't Look Back in Anger", "Back for Good", "Come On Over Baby (All I Want Is You)", "Girls & Boys"] },
  { type: 'klasicka-vlastna', question: "V ktorej krajine sa v prístavných štvrtiach Buenos Aires zrodilo tango?", options: ["Brazília", "Čile", "Peru", "Argentína"], correct: 3, difficulty: 1, fact: "Tango vzniklo koncom 19. storočia v oblasti Río de la Plata." },
  { type: 'hudobna', id: 6781027645, options: ["Bohemian Rhapsody", "Don't Go Breaking My Heart", "Take a Chance on Me", "Rasputin"] },
  { type: 'hudobna', id: 692552019, options: ["Hodinový hotel", "Zůstaň tu se mnou (Za sny)", "Lásko", "Okno mé lásky"] },
  { type: 'klasicka-vlastna', question: "Kto je frontman slovenskej kapely Elán?", options: ["Peter Nagy", "Richard Müller", "Jožo Ráž", "Pavol Habera"], correct: 2, difficulty: 1, fact: "Jožo Ráž je spevák, basgitarista a zakladajúci člen kapely Elán." },
  { type: 'hudobna', id: 1526194192, options: ["Mr. Brightside", "Madness", "Crazy Crazy Nights", "Pour Some Sugar on Me"] },
  { type: 'hudobna', id: 690488634, options: ["Mám ťa v hlave", "Pokoj v duši", "Kúpim si pekný deň", "Láska"] },
  { type: 'klasicka-vlastna', question: "Ktorý spevák vydal album „Born in the U.S.A.“?", options: ["Bruce Springsteen", "Tom Petty", "Bryan Adams", "John Mellencamp"], correct: 0, difficulty: 2, fact: "Album Born in the U.S.A. vyšiel v roku 1984." },
  // 3. kolo
  { type: 'hudobna', id: 714521166, options: ["The Gambler", "I Got You (I Feel Good)", "99 Luftballons", "Vivo per lei"] },
  { type: 'klasicka-vlastna', question: "Kto bol spevákom britskej kapely Queen?", options: ["David Bowie", "Freddie Mercury", "Robert Plant", "Mick Jagger"], correct: 1, difficulty: 2, fact: "Freddie Mercury sa narodil ako Farrokh Bulsara na Zanzibare." },
  { type: 'hudobna', id: 1793654652, options: ["The Abyss", "Die with a Smile", "APT.", "traitor"] },
  { type: 'klasicka-vlastna', question: "Ktorý z týchto drevených dychových nástrojov znie najnižšie?", options: ["Pikola", "Hoboj", "Fagot", "Anglický roh"], correct: 2, difficulty: 2, fact: "Fagot má dvojitý plátok a dlhú, prehnutú trubicu." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte víťazné piesne Eurovízie podľa roku víťazstva od najstaršej.", items: ["Waterloo", "Making Your Mind Up", "Euphoria", "Arcade"], notes: ["Pieseň skupiny ABBA vyhrala v roku 1974.", "Pieseň skupiny Bucks Fizz vyhrala v roku 1981.", "Pieseň speváčky Loreen vyhrala v roku 2012.", "Pieseň Duncana Laurencea vyhrala v roku 2019."], difficulty: 2, fact: "Loreen vyhrala Eurovíziu dvakrát, v rokoch 2012 a 2023." },
  { type: 'hudobna', id: 1014680813, options: ["Mariša", "Anka, Anka", "Tancuj tancuj", "A čija to chyža"] },
  { type: 'hudobna', id: 1445882358, options: ["Bad Blood", "I Miss You", "All of Me", "South of the Border"] },
  { type: 'obrazkova', id: 870, options: ["Jennifer Lopez", "Mariah Carey", "Ed Sheeran", "Shakira"] },
  { type: 'klasicka-vlastna', question: "Ktorý český skladateľ zložil operu „Její pastorkyňa“?", options: ["Bohuslav Martinů", "Zdeněk Fibich", "Josef Suk", "Leoš Janáček"], correct: 3, difficulty: 2, fact: "Libreto opery Jej pastorkyňa vychádza z divadelnej hry Gabriely Preissovej." },
  { type: 'hudobna', id: 1473595061, options: ["Never Ending Story", "Severní vítr", "Summer Nights", "Kdepak, ty ptáčku, hnízdo máš?"] },
  // 4. kolo
  { type: 'hudobna', id: 1440723739, options: ["The Real Slim Shady", "Behold a Lady", "How You Remind Me", "Umbrella"] },
  { type: 'hudobna', id: 299699601, options: ["How Deep Is Your Love", "Something in the Way", "Genie in a Bottle", "Man on the Moon"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte slovenských interpretov podľa roku narodenia od najstaršieho.", items: ["Peter Nagy", "Richard Müller", "Jana Kirschner", "Celeste Buckingham"], notes: ["Narodil sa v roku 1959.", "Narodil sa v roku 1961.", "Narodila sa v roku 1978.", "Narodila sa v roku 1995."], difficulty: 2, fact: "Richard Müller pôsobil aj ako frontman kapely Banket." },
  { type: 'klasicka-vlastna', question: "Ktorý kanadský pesničkár napísal pieseň „Heart of Gold“?", options: ["Bryan Adams", "Neil Young", "Gordon Lightfoot", "Bruce Cockburn"], correct: 1, difficulty: 2, fact: "Pieseň Heart of Gold vyšla v roku 1972 na albume Harvest." },
  { type: 'hudobna', id: 1440902023, options: ["Rebel Yell", "Beat It", "Purple Rain", "You Keep Me Hangin' On"] },
  { type: 'klasicka-vlastna', question: "Z ktorého slovenského mesta pochádza kapela Horkýže Slíže?", options: ["Žilina", "Banská Bystrica", "Prešov", "Nitra"], correct: 3, difficulty: 2, fact: "Horkýže Slíže vznikli v Nitre v roku 1992." },
  { type: 'obrazkova', id: 881, options: ["Bono", "Madonna", "Adele", "Reproduktor"] },
  { type: 'klasicka-vlastna', question: "Ktorý spevák je prezývaný krstný otec soulu (Godfather of Soul)?", options: ["Ray Charles", "Sam Cooke", "Otis Redding", "James Brown"], correct: 3, difficulty: 2, fact: "Medzi najznámejšie piesne Jamesa Browna patrí I Got You (I Feel Good)." },
  { type: 'hudobna', id: 1440814674, options: ["Bang Bang", "Timber", "Only Want You", "The Greatest"] },
  { type: 'hudobna', id: 1440816444, options: ["Voulez-Vous", "Y.M.C.A.", "After the Love Has Gone", "Rasputin"] },
  // 5. kolo – finále
  { type: 'hudobna', id: 1853104436, options: ["Nobody's Girl", "Un día (One Day)", "Eyes Closed", "The Abyss"] },
  { type: 'klasicka-vlastna', question: "Kto vyhral vôbec prvý ročník Eurovision Song Contest v roku 1956?", options: ["Lys Assia", "Corry Brokken", "Domenico Modugno", "André Claveau"], correct: 0, difficulty: 3, fact: "Švajčiarka Lys Assia vyhrala prvú Eurovíziu s piesňou Refrain." },
  { type: 'hudobna', id: 1363056699, options: ["Prší, prší", "Anka, Anka", "Na Orave dobre", "A čija to chyža"] },
  { type: 'hudobna', id: 1443642658, options: ["V cudzom meste", "Pocta Majakovskému (Pocta rebelom)", "Unikát", "Ďakujem, že si"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte opery podľa roku ich premiéry od najstaršej.", items: ["Figarova svadba", "Carmen", "Tosca", "Turandot"], notes: ["Mozartova opera mala premiéru v roku 1786.", "Bizetova opera mala premiéru v roku 1875.", "Pucciniho opera mala premiéru v roku 1900.", "Pucciniho opera mala premiéru v roku 1926."], difficulty: 3, fact: "Turandot zostala po Pucciniho smrti nedokončená a jej finále dopísal Franco Alfano." },
  { type: 'klasicka-vlastna', question: "Do ktorého cyklu symfonických básní patrí Smetanova Vltava?", options: ["Má vlast", "Slovanské tance", "Z nového světa", "Tábor"], correct: 0, difficulty: 3, fact: "Cyklus Má vlast tvorí šesť symfonických básní a Vltava je druhou z nich." },
  { type: 'obrazkova', id: 1296, options: ["Mariah Carey", "Miley Cyrus", "Bruno Mars", "Katy Perry"] },
  { type: 'hudobna', id: 1469581280, options: ["Maggie May", "\"Heroes\"", "I Feel Love", "Money, Money, Money"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy kapely Pink Floyd od najstaršieho po najnovší.", items: ["The Piper at the Gates of Dawn", "Meddle", "Wish You Were Here", "The Wall"], notes: ["Album vyšiel v roku 1967.", "Album vyšiel v roku 1971.", "Album vyšiel v roku 1975.", "Album vyšiel v roku 1979."], difficulty: 3, fact: "Debutový album Pink Floyd produkoval Norman Smith, bývalý zvukár The Beatles." },
  { type: 'klasicka-vlastna', question: "V ktorom roku vyšiel album The Dark Side of the Moon kapely Pink Floyd?", options: ["1969", "1971", "1973", "1977"], correct: 2, difficulty: 3, fact: "The Dark Side of the Moon z roku 1973 patrí medzi najpredávanejšie albumy hudobnej histórie." },
]
