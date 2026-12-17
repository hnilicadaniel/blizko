// Hudobný balík Súboja mozgov „M01“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M1_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorá skupina nahrala pieseň „Hey Jude“?", options: ["The Who", "The Beatles", "The Kinks", "The Beach Boys"], correct: 1, difficulty: 1, fact: "„Hey Jude“ vyšla v roku 1968 ako singel skupiny The Beatles a patrí medzi jej najznámejšie skladby." },
  { type: 'obrazkova', id: 655, options: ["Klavír", "Mikrofón", "Flauta", "Saxofón"] },
  { type: 'hudobna', id: 362133505, options: ["Everlong", "Let's Get Rocked", "Still Loving You", "You and Your Friend"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď skladateľov podľa roku narodenia od najstaršieho po najmladšieho.", items: ["Antonio Vivaldi", "Georg Friedrich Händel", "Joseph Haydn", "Franz Schubert"], notes: ["1678", "1685", "1732", "1797"], difficulty: 1, fact: "Antonio Vivaldi sa narodil v roku 1678, Georg Friedrich Händel v roku 1685, Joseph Haydn v roku 1732 a Franz Schubert v roku 1797." },
]

export const SUBOJ_BALIK_M1_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka-vlastna', question: "Ktorá skupina nahrala pieseň „(I Can't Get No) Satisfaction“?", options: ["The Rolling Stones", "The Who", "The Kinks", "The Beach Boys"], correct: 0, difficulty: 1, fact: "„(I Can't Get No) Satisfaction“ vyšla v roku 1965 a jej gitarový riff patrí medzi najznámejšie v rockovej hudbe." },
  { type: 'klasicka-vlastna', question: "Kto je frontman slovenskej skupiny Team?", options: ["Vašo Patejdl", "Pavol Habera", "Richard Müller", "Miroslav Žbirka"], correct: 1, difficulty: 1, fact: "Pavol Habera je frontmanom skupiny Team, medzi ktorej najznámejšie piesne patrí „Reklama na ticho“." },
  { type: 'klasicka-vlastna', question: "Ktorá skupina spieva pieseň „Stayin' Alive“?", options: ["Boney M.", "ABBA", "Bee Gees", "Roxette"], correct: 2, difficulty: 1, fact: "„Stayin' Alive“ skupiny Bee Gees vyšla v roku 1977 a preslávila ju aj filmová Horúčka sobotňajšej noci." },
  { type: 'hudobna', id: 1440823965, options: ["Summer of '69", "The River", "Never Let Me Down Again", "Stripped"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď slovenské skupiny podľa roku vzniku od najstaršej po najnovšiu.", items: ["Prúdy", "Modus", "Collegium Musicum", "Team"], notes: ["1963", "1967", "1969", "1980"], difficulty: 2, fact: "Prúdy vznikli v roku 1963, Modus v roku 1967, Collegium Musicum v roku 1969 a Team v roku 1980." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď piesne podľa roku vydania od najstaršej po najnovšiu.", items: ["Love Me Do", "Help!", "Hey Jude", "Let It Be"], notes: ["1962", "1965", "1968", "1970"], difficulty: 1, fact: "„Love Me Do“ vyšla v roku 1962, „Help!“ v roku 1965, „Strawberry Fields Forever“ v roku 1967 a „Let It Be“ v roku 1970." },
  { type: 'hudobna', id: 1440814433, options: ["I'm Not the Only One", "Cheap Thrills", "Alone", "Made You Look"] },
  { type: 'hudobna', id: 1243117299, options: ["Anka, Anka", "Brnkaná zo Zemplína", "Na Kráľovej holi", "Dva duby"] },
  { type: 'hudobna', id: 1308542773, options: ["Genie in a Bottle", "Boom, Boom, Boom, Boom!!", "Look Who's Talking", "Girls & Boys"] },
  { type: 'hudobna', id: 1442451339, options: ["Chci zas v tobě spát", "U nás na severu", "Zvonky štěstí", "Marie"] },
  // 2. kolo
  { type: 'hudobna', id: 1728071989, options: ["La Grange", "The Number of the Beast", "Crazy Crazy Nights", "Let's Get Rocked"] },
  { type: 'klasicka-vlastna', question: "Kto zložil 9. symfóniu, ktorej záverečná časť obsahuje „Ódu na radosť“?", options: ["Carl Maria von Weber", "Hector Berlioz", "Ludwig van Beethoven", "Camille Saint-Saëns"], correct: 2, difficulty: 2, fact: "Ludwig van Beethoven dokončil svoju 9. symfóniu v roku 1824; v záverečnej časti zhudobnil Schillerovu „Ódu na radosť“." },
  { type: 'hudobna', id: 692182256, options: ["Bon soir mademoiselle Paris", "Svaz českých bohémů", "Pohoda", "Děkuju Ti"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď albumy podľa roku vydania od najstaršieho po najnovší.", items: ["Abbey Road", "The Wall", "Thriller", "Nevermind"], notes: ["1969", "1979", "1982", "1991"], difficulty: 2, fact: "Abbey Road vyšiel v roku 1969, The Wall v roku 1979, Thriller v roku 1982 a Nevermind v roku 1991." },
  { type: 'klasicka-vlastna', question: "Do ktorej skupiny nástrojov patria husle?", options: ["Dychové nástroje", "Strunové nástroje", "Klávesové nástroje", "Elektronické nástroje"], correct: 1, difficulty: 1, fact: "Husle sú strunový nástroj; zvuk vzniká najmä rozochvením strún sláčikom." },
  { type: 'obrazkova', id: 869, options: ["Shakira", "Nicki Minaj", "The Weeknd", "Gitara"] },
  { type: 'hudobna', id: 403037877, options: ["Rolling in the Deep", "I Miss You", "Despacito", "Thinking About You"] },
  { type: 'hudobna', id: 6774118996, options: ["Bez obáv", "Aj keby...", "Nechajte si ju!", "Tá ne"] },
  { type: 'hudobna', id: 388127937, options: ["Jailhouse Rock", "Don't Be Cruel", "Bamboléo", "Jeanny"] },
  { type: 'klasicka-vlastna', question: "Ktorá švédska skupina spieva pieseň „Dancing Queen“?", options: ["Boney M.", "Bee Gees", "ABBA", "Roxette"], correct: 2, difficulty: 1, fact: "Švédska skupina ABBA vydala pieseň „Dancing Queen“ v roku 1976." },
  // 3. kolo
  { type: 'klasicka-vlastna', question: "Kto zložil symfóniu „S úderom kotlov“?", options: ["Joseph Haydn", "Wolfgang Amadeus Mozart", "Ludwig van Beethoven", "Franz Schubert"], correct: 0, difficulty: 2, fact: "Joseph Haydn zložil svoju Symfóniu č. 94 „S úderom kotlov“ pre Londýn, kde mala premiéru v roku 1792." },
  { type: 'hudobna', id: 1440638155, options: ["You're Welcome", "My Heart Will Go On", "Under the Sea", "Reflection"] },
  { type: 'hudobna', id: 1440559604, options: ["Lights", "Happier", "Take Me to Church", "I Miss You"] },
  { type: 'hudobna', id: 1762481342, options: ["Domov", "Provenza", "BIRDS OF A FEATHER", "Patient Zero"] },
  { type: 'hudobna', id: 1488309367, options: ["Urvala sia struna", "Taká sa mi páči", "Prší, prší", "Dnes večer vám zábavu hráme"] },
  { type: 'obrazkova', id: 859, options: ["Beyoncé", "Harry Styles", "Robbie Williams", "Elton John"] },
  { type: 'klasicka-vlastna', question: "Ktorý český spevák spieva pieseň „Lady Carneval“?", options: ["Waldemar Matuška", "Karel Gott", "Václav Neckář", "Jiří Korn"], correct: 1, difficulty: 2, fact: "„Lady Carneval“ spieva Karel Gott; pieseň vyšla v roku 1968 a text k nej napísal Jiří Štaidl." },
  { type: 'hudobna', id: 1468986490, options: ["You Never Can Tell", "Mistletoe and Holly", "Bamboléo", "Ci sarà"] },
  { type: 'klasicka-vlastna', question: "Ktorá slovenská skupina spieva pieseň „Voda, čo ma drží nad vodou“?", options: ["Tublatanka", "Desmod", "Inekafe", "Elán"], correct: 3, difficulty: 2, fact: "„Voda, čo ma drží nad vodou“ je pieseň skupiny Elán z albumu Hodina slovenčiny z roku 1986." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď nástroje podľa zvyčajného počtu strún od najmenšieho po najväčší.", items: ["Ukulele", "Päťstrunové banjo", "Mandolína", "Koncertná harfa"], notes: ["4 struny", "5 strún", "8 strún", "47 strún"], difficulty: 2, fact: "Ukulele má zvyčajne 4 struny, päťstrunové banjo 5, mandolína 8 a moderná koncertná harfa 47 strún." },
  // 4. kolo
  { type: 'zoradovacka-vlastna', prompt: "Zoraď speváčky podľa roku narodenia od najstaršej po najmladšiu.", items: ["Ella Fitzgerald", "Nina Simone", "Tina Turner", "Whitney Houston"], notes: ["1917", "1933", "1939", "1963"], difficulty: 2, fact: "Ella Fitzgerald sa narodila v roku 1917, Nina Simone v roku 1933, Tina Turner v roku 1939 a Whitney Houston v roku 1963." },
  { type: 'hudobna', id: 1039797279, options: ["Moonage Daydream", "Dreams", "The Chain", "Sun Is Shining"] },
  { type: 'hudobna', id: 724614202, options: ["Stop", "Something in the Way", "All I Have to Give", "Thank U"] },
  { type: 'hudobna', id: 714604040, options: ["Goodbye My Lover", "Right Now (Na Na Na)", "Halo", "Lose Yourself"] },
  { type: 'hudobna', id: 1304581952, options: ["Vánoce na míru", "Děkuju Ti", "Marie", "Šrouby a matice"] },
  { type: 'hudobna', id: 693610832, options: ["Save a Prayer", "The Best", "West End Girls", "Smooth Criminal"] },
  { type: 'klasicka-vlastna', question: "V ktorom americkom meste sa na prelome 19. a 20. storočia formoval jazz?", options: ["Chicago", "New Orleans", "Nashville", "Detroit"], correct: 1, difficulty: 2, fact: "Jazz sa formoval v New Orleanse spojením blues, ragtimu, pochodových kapiel a ďalších hudobných vplyvov." },
  { type: 'klasicka-vlastna', question: "Kto zložil symfóniu „Z Nového světa“?", options: ["Josef Suk", "Leoš Janáček", "Bohuslav Martinů", "Antonín Dvořák"], correct: 3, difficulty: 2, fact: "Antonín Dvořák zložil svoju 9. symfóniu „Z Nového světa“ v roku 1893 počas pobytu v Spojených štátoch." },
  { type: 'klasicka-vlastna', question: "Kto zložil piesňový cyklus „Zimná cesta“?", options: ["Robert Schumann", "Felix Mendelssohn", "Franz Schubert", "Johannes Brahms"], correct: 2, difficulty: 2, fact: "Franz Schubert zložil „Zimnú cestu“ v roku 1827; cyklus tvorí 24 piesní na básne Wilhelma Müllera." },
  { type: 'obrazkova', id: 1301, options: ["The Weeknd", "Shakira", "Drake", "Jennifer Lopez"] },
  // 5. kolo – finále
  { type: 'hudobna', id: 1615585012, options: ["Matilda", "Let Somebody Go", "CHIHIRO", "Bejby"] },
  { type: 'klasicka-vlastna', question: "Ktorý album skupiny Pink Floyd z roku 1973 obsahuje skladby „Time“ a „Money“?", options: ["Animals", "The Dark Side of the Moon", "Wish You Were Here", "Meddle"], correct: 1, difficulty: 3, fact: "Album The Dark Side of the Moon skupiny Pink Floyd vyšiel v roku 1973 a obsahuje aj skladby „Time“ a „Money“." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď opery podľa roku premiéry od najstaršej po najnovšiu.", items: ["Don Giovanni", "Carmen", "Tosca", "Turandot"], notes: ["1787", "1875", "1900", "1926"], difficulty: 3, fact: "Opera Don Giovanni mala premiéru v roku 1787, Carmen v roku 1875, Tosca v roku 1900 a Turandot v roku 1926." },
  { type: 'obrazkova', id: 1302, options: ["Post Malone", "Nicki Minaj", "Katy Perry", "Reproduktor"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď piesne podľa roku vydania od najstaršej po najnovšiu.", items: ["Strangers in the Night", "My Way", "Imagine", "Hotel California"], notes: ["1966", "1969", "1971", "1976"], difficulty: 3, fact: "„Strangers in the Night“ vyšla v roku 1966, „My Way“ v roku 1969, „Imagine“ v roku 1971 a „Hotel California“ v roku 1976." },
  { type: 'klasicka-vlastna', question: "Kto zložil Brandenburské koncerty?", options: ["Johann Sebastian Bach", "Georg Philipp Telemann", "Johann Pachelbel", "Arcangelo Corelli"], correct: 0, difficulty: 3, fact: "Johann Sebastian Bach venoval šesť Brandenburských koncertov brandenburskému markgrófovi Christianovi Ludwigovi v roku 1721." },
  { type: 'klasicka-vlastna', question: "Kto zložil operu „Krútňava“?", options: ["Ján Cikker", "Alexander Moyzes", "Eugen Suchoň", "Ladislav Burlas"], correct: 2, difficulty: 3, fact: "Operu „Krútňava“ zložil Eugen Suchoň; premiéru mala v roku 1949 v Slovenskom národnom divadle." },
  { type: 'hudobna', id: 1462377739, options: ["Severní vítr", "Circle of Life", "Dělání", "Can You Feel the Love Tonight"] },
  { type: 'hudobna', id: 1380280643, options: ["Jediný a jediná", "Tam, kde sa neumiera", "Ty a tvoja sestra", "Linda"] },
  { type: 'hudobna', id: 1368003583, options: ["Anička dušička", "Od Očovej do mlyna", "Mariša", "Zahučali hory"] },
]
