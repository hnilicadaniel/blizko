// Hudobný balík Súboja mozgov „M10“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M10_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorý spevák spieva hit „24K Magic“?", options: ["Bruno Mars", "The Weeknd", "Pharrell Williams", "Jason Derulo"], correct: 0, difficulty: 1, fact: "„24K Magic“ vyšla v roku 2016 na rovnomennom albume Bruna Marsa." },
  { type: 'obrazkova', id: 661, options: ["Harfa", "Saxofón", "Husle", "Gitara"] },
  { type: 'hudobna', id: 1193701400, options: ["Perfect", "Kiss and Make Up", "Dark Horse", "Take Me to Church"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte nástroje podľa zvyčajného počtu strún od najmenšieho po najväčší.", items: ["Husle", "Gitara", "Mandolína", "Harfa"], notes: ["majú 4 struny", "má zvyčajne 6 strún", "má zvyčajne 8 strún", "má zvyčajne 47 strún"], difficulty: 1, fact: "Koncertná pedálová harfa má zvyčajne 47 strún a sedem pedálov." },
]

export const SUBOJ_BALIK_M10_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte tempové označenia od najpomalšieho po najrýchlejšie.", items: ["Largo", "Andante", "Allegro", "Presto"], notes: ["veľmi pomaly a široko", "miernym krokom", "rýchlo a veselo", "veľmi rýchlo"], difficulty: 1, fact: "Tempové označenia v klasickej hudbe pochádzajú prevažne z taliančiny." },
  { type: 'klasicka-vlastna', question: "Ktorá slovenská speváčka spieva pieseň „Horehronie“?", options: ["Mária Čírová", "Katarína Knechtová", "Zuzana Smatanová", "Kristína"], correct: 3, difficulty: 1, fact: "Kristína reprezentovala s piesňou „Horehronie“ Slovensko na Eurovízii v roku 2010." },
  { type: 'klasicka-vlastna', question: "Ktorá kapela nahrala hit „Believer“?", options: ["OneRepublic", "Maroon 5", "Imagine Dragons", "The Script"], correct: 2, difficulty: 1, fact: "„Believer“ pochádza z albumu Evolve kapely Imagine Dragons z roku 2017." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte členov kapely The Beatles podľa dátumu narodenia od najstaršieho po najmladšieho.", items: ["Ringo Starr", "John Lennon", "Paul McCartney", "George Harrison"], notes: ["narodil sa v júli 1940", "narodil sa v októbri 1940", "narodil sa v roku 1942", "narodil sa v roku 1943"], difficulty: 2, fact: "Všetci štyria členovia The Beatles sa narodili v Liverpoole." },
  { type: 'hudobna', id: 1484413134, options: ["Ghostbusters", "We Don't Talk About Bruno", "A Whole New World", "Circle of Life"] },
  { type: 'hudobna', id: 1442545289, options: ["Ty a tvoja sestra", "Unikát", "Tanečnice z Lúčnice", "Baránok"] },
  { type: 'hudobna', id: 1571968519, options: ["Enter Sandman", "Knockin' on Heaven's Door", "Learn to Fly", "Still Loving You"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka spieva pieseň „thank u, next“?", options: ["Selena Gomez", "Ariana Grande", "Demi Lovato", "Halsey"], correct: 1, difficulty: 1, fact: "Album thank u, next Ariany Grande vyšiel v roku 2019." },
  { type: 'hudobna', id: 6807197459, options: ["Bass Persuades", "Espresso", "Golden", "LUNCH"] },
  { type: 'hudobna', id: 1440787254, options: ["What a Wonderful World", "Moskau", "Okano", "That'll Be the Day"] },
  // 2. kolo
  { type: 'hudobna', id: 273143820, options: ["...Baby One More Time", "Losing My Religion", "Quit Playing Games (With My Heart)", "Boom, Boom, Boom, Boom!!"] },
  { type: 'hudobna', id: 73255043, options: ["Forever Young", "Somebody", "Summer of '69", "Stripped"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte slovenských spevákov podľa roku narodenia od najstaršieho po najmladšieho.", items: ["Miroslav Žbirka", "Marika Gombitová", "Richard Müller", "Miro Jaroš"], notes: ["narodil sa v roku 1952", "narodila sa v roku 1956", "narodil sa v roku 1961", "narodil sa v roku 1978"], difficulty: 2, fact: "Miroslav Žbirka a Marika Gombitová spolu pôsobili v kapele Modus." },
  { type: 'hudobna', id: 1630437329, options: ["Made You Look", "Right Round", "The Greatest", "Give Me Everything"] },
  { type: 'klasicka-vlastna', question: "Ktorý jamajský spevák spieva pieseň „No Woman, No Cry“?", options: ["Jimmy Cliff", "Bob Marley", "Peter Tosh", "Shaggy"], correct: 1, difficulty: 1, fact: "„No Woman, No Cry“ vyšla v roku 1974 na albume Natty Dread skupiny Bob Marley and the Wailers." },
  { type: 'obrazkova', id: 654, options: ["Husle", "Harfa", "Trúbka", "Mikrofón"] },
  { type: 'hudobna', id: 161525222, options: ["Miami", "Never Forget", "Don't Look Back in Anger", "Something in the Way"] },
  { type: 'hudobna', id: 1440903439, options: ["Lose Yourself", "Love Story", "Behold a Lady", "Cheekah Bow Bow (That Computer Song)"] },
  { type: 'klasicka-vlastna', question: "Kto je frontmanom britskej kapely The Cure?", options: ["Morrissey", "Dave Gahan", "Robert Smith", "Ian McCulloch"], correct: 2, difficulty: 2, fact: "Robert Smith je spevákom, gitaristom a hlavným autorom piesní kapely The Cure." },
  { type: 'klasicka-vlastna', question: "Ktorý hudobný nástroj má klávesy aj mechy?", options: ["Akordeón", "Klavír", "Organ", "Čembalo"], correct: 0, difficulty: 1, fact: "Pri hre na akordeón hudobník mechmi vháňa vzduch cez jazýčky, ktoré vytvárajú tón." },
  // 3. kolo
  { type: 'hudobna', id: 214475478, options: ["How You Remind Me", "Viva La Vida", "Lady Marmalade", "Violet Hill"] },
  { type: 'hudobna', id: 6830804785, options: ["Seba milovať viac", "Provenza", "Patient Zero", "Good Luck, Babe!"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka vydala debutový album Come Away with Me?", options: ["Diana Krall", "Norah Jones", "Katie Melua", "Madeleine Peyroux"], correct: 1, difficulty: 2, fact: "Album Come Away with Me vyšiel v roku 2002 a získal cenu Grammy za album roka." },
  { type: 'hudobna', id: 1463095115, options: ["Under the Sea", "(I've Had) The Time of My Life", "Try Everything", "My Heart Will Go On"] },
  { type: 'klasicka-vlastna', question: "V ktorej slovenskej kapele spievala Katarína Knechtová?", options: ["Hex", "Para", "Desmod", "Peha"], correct: 3, difficulty: 2, fact: "Katarína Knechtová bola speváčkou prešovskej kapely Peha pred začiatkom svojej sólovej kariéry." },
  { type: 'hudobna', id: 1442381877, options: ["Kopala studienku", "Poľana, Poľana", "A čija to chyža", "Anička dušička"] },
  { type: 'obrazkova', id: 613, options: ["Rádio", "Mikrofón", "Reproduktor", "Slúchadlá"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte rockové kapely podľa roku založenia od najstaršej po najnovšiu.", items: ["The Rolling Stones", "Pink Floyd", "Led Zeppelin", "Queen"], notes: ["založená v roku 1962", "založená v roku 1965", "založená v roku 1968", "založená v roku 1970"], difficulty: 2, fact: "Všetky štyri kapely vznikli v Anglicku." },
  { type: 'hudobna', id: 693461512, options: ["Je veux", "Con la misma piedra", "Santé", "E Ritorno Da Te"] },
  { type: 'klasicka-vlastna', question: "Kto zložil orchestrálnu skladbu „Boléro“?", options: ["Maurice Ravel", "Claude Debussy", "Igor Stravinskij", "Sergej Prokofiev"], correct: 0, difficulty: 2, fact: "Ravelovo „Boléro“ z roku 1928 je postavené na stále sa opakujúcej melódii a postupne silnejúcom orchestri." },
  // 4. kolo
  { type: 'klasicka-vlastna', question: "Ktorá slovenská speváčka vydala album „Zodiak“?", options: ["Celeste Buckingham", "Emma Drobná", "Katarína Knechtová", "Dominika Mirgová"], correct: 2, difficulty: 2, fact: "Album Zodiak Kataríny Knechtovej vyšiel v roku 2012." },
  { type: 'hudobna', id: 456488553, options: ["Komplikovaná", "Zatancuj si so mnou", "Linda", "Cesta do rozprávky"] },
  { type: 'hudobna', id: 963057778, options: ["All of Me", "Bad Blood", "Circles", "Lose Yourself to Dance"] },
  { type: 'hudobna', id: 1352375440, options: ["Svaz českých bohémů", "Šaman", "Nelítám nízko", "Tramtaryje"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte piesne podľa roku vydania singla od najstaršej po najnovšiu.", items: ["Imagine", "Stayin' Alive", "Sweet Child O' Mine", "...Baby One More Time"], notes: ["singel vyšiel v roku 1971", "singel vyšiel v roku 1977", "singel vyšiel v roku 1988", "singel vyšiel v roku 1998"], difficulty: 2, fact: "„...Baby One More Time“ bol debutovým singlom Britney Spears." },
  { type: 'klasicka-vlastna', question: "Ktorý hudobník spoluzaložil virtuálnu kapelu Gorillaz?", options: ["Thom Yorke", "Alex Turner", "Damon Albarn", "Liam Gallagher"], correct: 2, difficulty: 2, fact: "Damon Albarn založil Gorillaz v roku 1998 spolu s výtvarníkom Jamiem Hewlettom." },
  { type: 'klasicka-vlastna', question: "Ktorá stredoveká skladateľka napísala hudobnú drámu Ordo Virtutum?", options: ["Hildegarda z Bingenu", "Beatriz de Dia", "Kassia", "Anna Komnéna"], correct: 0, difficulty: 3, fact: "Hildegarda z Bingenu bola benediktínska opátka a skladateľka pôsobiaca v 12. storočí." },
  { type: 'obrazkova', id: 880, options: ["Chris Martin", "Adele", "Gitara", "Britney Spears"] },
  { type: 'hudobna', id: 206897937, options: ["Club Tropicana", "All Through the Night", "The Reflex", "Sweet Dreams (Are Made of This)"] },
  { type: 'hudobna', id: 693227538, options: ["Here I Go Again", "Fortunate Son", "Madness", "Beautiful Day"] },
  // 5. kolo – finále
  { type: 'klasicka-vlastna', question: "Ktorý slovenský skladateľ napísal operu „Martin a slnko“?", options: ["Tibor Frešo", "Alexander Moyzes", "Dezider Kardoš", "Ladislav Burlas"], correct: 0, difficulty: 3, fact: "Tibor Frešo pôsobil aj ako dirigent Opery Slovenského národného divadla." },
  { type: 'klasicka-vlastna', question: "Ktorý jazzový klavirista zložil skladbu „Round Midnight“?", options: ["Bill Evans", "Dave Brubeck", "Oscar Peterson", "Thelonious Monk"], correct: 3, difficulty: 2, fact: "„'Round Midnight“ Theloniousa Monka patrí medzi najhranejšie jazzové štandardy." },
  { type: 'hudobna', id: 1533351675, options: ["Len s nou", "Ľudia nie sú zlí", "Do batôžka", "Mám v p... na lehátku"] },
  { type: 'hudobna', id: 1536966409, options: ["Angels Like You", "Matilda", "Let Somebody Go", "Nobody's Girl"] },
  { type: 'obrazkova', id: 1305, options: ["Robbie Williams", "Madonna", "Ed Sheeran", "Ariana Grande"] },
  { type: 'hudobna', id: 1482360732, options: ["Zahučali hory", "Horela Ľipka", "Na Kráľovej holi", "Tancuj tancuj"] },
  { type: 'hudobna', id: 1207120538, options: ["Paris", "Heart Attack", "Made You Look", "Only Want You"] },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ napísal Kvartet pre koniec času v zajateckom tábore?", options: ["Dmitrij Šostakovič", "Olivier Messiaen", "Béla Bartók", "Paul Hindemith"], correct: 1, difficulty: 3, fact: "Messiaenov Kvartet pre koniec času mal premiéru v roku 1941 v nemeckom zajateckom tábore Stalag VIII-A." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy podľa roku, v ktorom získali cenu Grammy za album roka, od najstaršieho ocenenia po najnovšie.", items: ["Rumours", "Thriller", "Jagged Little Pill", "25"], notes: ["cenu získal v roku 1978", "cenu získal v roku 1984", "cenu získal v roku 1996", "cenu získal v roku 2017"], difficulty: 3, fact: "Album 25 je tretím štúdiovým albumom speváčky Adele." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte skladateľky podľa roku narodenia od najstaršej po najmladšiu.", items: ["Fanny Henselová", "Ethel Smythová", "Amy Beachová", "Nadia Boulangerová"], notes: ["narodila sa v roku 1805", "narodila sa v roku 1858", "narodila sa v roku 1867", "narodila sa v roku 1887"], difficulty: 3, fact: "Nadia Boulangerová bola významnou učiteľkou kompozície a medzi jej žiakov patril aj Aaron Copland." },
]
