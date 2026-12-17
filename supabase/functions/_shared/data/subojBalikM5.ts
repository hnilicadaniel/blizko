// Hudobný balík Súboja mozgov „M05“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M5_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorá kapela naspievala pieseň „Counting Stars“?", options: ["OneRepublic", "Maroon 5", "The Script", "Train"], correct: 0, difficulty: 1, fact: "Pieseň Counting Stars vyšla na albume Native z roku 2013." },
  { type: 'obrazkova', id: 864, options: ["Bruno Mars", "Elton John", "The Weeknd", "Taylor Swift"] },
  { type: 'hudobna', id: 1440844694, options: ["Summer Nights", "Danger Zone", "I Don't Want to Miss a Thing", "Shallow"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte piesne podľa roku vydania od najstaršej po najnovšiu.", items: ["Love Me Do", "Bohemian Rhapsody", "Smells Like Teen Spirit", "Despacito"], notes: ["1962 – prvý singel The Beatles", "1975 – Queen", "1991 – Nirvana", "2017 – Luis Fonsi a Daddy Yankee"], difficulty: 1, fact: "Despacito bolo prvým videom na YouTube, ktoré prekonalo hranicu troch miliárd pozretí." },
]

export const SUBOJ_BALIK_M5_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka-vlastna', question: "Kto spieva hit „Blinding Lights“?", options: ["Post Malone", "Drake", "The Weeknd", "Justin Bieber"], correct: 2, difficulty: 1, fact: "Singel Blinding Lights vyšiel v roku 2019 a neskôr sa objavil na albume After Hours." },
  { type: 'hudobna', id: 863835363, options: ["Happy", "In My Blood", "Bailando", "Blank Space"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte spevácke hlasy od najnižšieho po najvyšší.", items: ["Bas", "Barytón", "Tenor", "Soprán"], notes: ["najnižší mužský hlas", "mužský hlas medzi basom a tenorom", "najvyšší bežný mužský hlas", "najvyšší ženský hlas"], difficulty: 1, fact: "Medzi tenorom a sopránom leží ešte ženský hlas alt a mezzosoprán." },
  { type: 'hudobna', id: 463999357, options: ["Je naprosto nezbytné", "Pár přátel", "Pohoda", "Jasná zpráva"] },
  { type: 'hudobna', id: 1792434919, options: ["Listen to Your Heart", "It's a Sin", "Purple Rain", "Sweet Sixteen"] },
  { type: 'hudobna', id: 1442259185, options: ["Stayin' Alive", "Take a Chance on Me", "Night Fever", "Go Your Own Way"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy The Beatles podľa roku vydania od najstaršieho po najnovší.", items: ["Please Please Me", "Rubber Soul", "Sgt. Pepper's Lonely Hearts Club Band", "Abbey Road"], notes: ["1963", "1965", "1967", "1969"], difficulty: 2, fact: "Album Sgt. Pepper's Lonely Hearts Club Band sa považuje za jeden z prvých konceptuálnych albumov v histórii rocku." },
  { type: 'klasicka-vlastna', question: "Koľko strún má klasická gitara?", options: ["Štyri", "Päť", "Šesť", "Osem"], correct: 2, difficulty: 1, fact: "Šesť strún klasickej gitary sa najčastejšie ladí na tóny E, A, D, G, H a E." },
  { type: 'hudobna', id: 1041127302, options: ["We Don't Talk Anymore", "Mi Chico", "Birthday", "Made You Look"] },
  { type: 'klasicka-vlastna', question: "Z ktorej krajiny pochádza popová skupina ABBA?", options: ["Nórsko", "Dánsko", "Fínsko", "Švédsko"], correct: 3, difficulty: 1, fact: "ABBA pochádza zo Štokholmu a v roku 1974 vyhrala Eurovíziu s piesňou Waterloo." },
  // 2. kolo
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte skladateľov podľa roku narodenia od najskôr narodeného po najneskôr narodeného.", items: ["Johann Sebastian Bach", "Ludwig van Beethoven", "Frédéric Chopin", "Claude Debussy"], notes: ["narodený v roku 1685", "narodený v roku 1770", "narodený v roku 1810", "narodený v roku 1862"], difficulty: 2, fact: "Bach a Händel sa narodili v tom istom roku 1685, len asi 130 kilometrov od seba." },
  { type: 'klasicka-vlastna', question: "Kto je autor piesne Imagine?", options: ["Paul McCartney", "Bob Dylan", "Elton John", "John Lennon"], correct: 3, difficulty: 1, fact: "Imagine vyšla v roku 1971 na rovnomennom sólovom albume Johna Lennona." },
  { type: 'hudobna', id: 1533363917, options: ["Pravda víťazí", "Ty ja a môj brat (Sklíčka)", "Unikát", "Len s nou"] },
  { type: 'hudobna', id: 1161539473, options: ["Holiday", "Stan", "Behold a Lady", "Underneath Your Clothes"] },
  { type: 'hudobna', id: 1434371887, options: ["Shallow", "I See the Light", "I Don't Want to Miss a Thing", "A Whole New World"] },
  { type: 'hudobna', id: 1384666843, options: ["Síla Starejch Vín", "Svaz českých bohémů", "Plakala", "Až to se mnu sekne"] },
  { type: 'klasicka-vlastna', question: "Ktorá slovenská kapela naspievala pieseň „V piatok podvečer“?", options: ["Polemic", "Hex", "Desmod", "Horkýže Slíže"], correct: 1, difficulty: 2, fact: "Kapela Hex vznikla v Bratislave v roku 1989." },
  { type: 'hudobna', id: 1389971325, options: ["Knockin' on Heaven's Door", "Let's Get Rocked", "Learn to Fly", "Shot in the Dark"] },
  { type: 'klasicka-vlastna', question: "Ktorý hudobný nástroj sa rozozvučí údermi paličiek na drevené doštičky rôznej dĺžky?", options: ["Tamburína", "Kastanety", "Triangel", "Xylofón"], correct: 3, difficulty: 1, fact: "Názov xylofón pochádza z gréckych slov pre drevo a zvuk." },
  { type: 'obrazkova', id: 1295, options: ["Britney Spears", "Ed Sheeran", "Vinylová platňa", "Lady Gaga"] },
  // 3. kolo
  { type: 'obrazkova', id: 872, options: ["Elton John", "Beyoncé", "Britney Spears", "Justin Bieber"] },
  { type: 'hudobna', id: 1594677760, options: ["We Don't Talk About Bruno", "Hakuna Matata", "Reflection", "Friend Like Me"] },
  { type: 'hudobna', id: 1750307088, options: ["Bed Chem", "Bass Persuades", "Sun Goes Down", "My Only Vice"] },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ skomponoval symfonickú báseň „Finlandia“?", options: ["Edvard Grieg", "Carl Nielsen", "Sergej Rachmaninov", "Jean Sibelius"], correct: 3, difficulty: 2, fact: "Finlandia vznikla v roku 1899 a stala sa symbolom fínskeho národného obrodenia." },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka vydala album „Born to Die“?", options: ["Lana Del Rey", "Ellie Goulding", "Marina", "Lorde"], correct: 0, difficulty: 2, fact: "Album Born to Die vyšiel v roku 2012." },
  { type: 'hudobna', id: 1684770801, options: ["Poľana, Poľana", "Horela Ľipka", "Okolo súče", "Od Očovej do mlyna"] },
  { type: 'hudobna', id: 1438412002, options: ["Senza una donna", "Blue Christmas", "Jolene", "That'll Be the Day"] },
  { type: 'klasicka-vlastna', question: "Ktorý spevák vydal album Thriller, najpredávanejší album všetkých čias?", options: ["Prince", "Stevie Wonder", "Michael Jackson", "George Michael"], correct: 2, difficulty: 2, fact: "Album Thriller vyšiel v roku 1982 a obsahuje hity Billie Jean a Beat It." },
  { type: 'hudobna', id: 1440852679, options: ["One Last Time", "Green Light", "All of Me", "Lose Yourself to Dance"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte slovenské kapely podľa roku vzniku od najstaršej po najmladšiu.", items: ["Elán", "Team", "Hex", "I.M.T. Smile"], notes: ["vznikla v roku 1968", "vznikla v roku 1980", "vznikla v roku 1989", "vznikla v roku 1992"], difficulty: 2, fact: "I.M.T. Smile založili v Prešove bratia Ivan a Miro Táslerovci." },
  // 4. kolo
  { type: 'klasicka-vlastna', question: "Kto pôvodne napísal pieseň „Nothing Compares 2 U“?", options: ["George Michael", "Sting", "Prince", "Bruce Springsteen"], correct: 2, difficulty: 2, fact: "Pieseň napísal Prince a celosvetovo ju v roku 1990 preslávila Sinéad O’Connor." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte víťazné piesne Eurovízie podľa roku víťazstva od najstaršej po najnovšiu.", items: ["Waterloo", "Euphoria", "Heroes", "Arcade"], notes: ["1974 – ABBA za Švédsko", "2012 – Loreen za Švédsko", "2015 – Måns Zelmerlöw za Švédsko", "2019 – Duncan Laurence za Holandsko"], difficulty: 2, fact: "Švédsko vyhralo Eurovíziu sedemkrát, rovnako ako Írsko, čo je historický rekord súťaže." },
  { type: 'klasicka-vlastna', question: "Ktorý hudobný žáner vznikol začiatkom 20. storočia v New Orleans?", options: ["Country", "Reggae", "Flamenco", "Jazz"], correct: 3, difficulty: 2, fact: "Jazz vznikol spojením blues, ragtimu a európskej hudby v afroamerických komunitách New Orleans." },
  { type: 'klasicka-vlastna', question: "Ktorá kapela vydala album The Dark Side of the Moon?", options: ["Genesis", "Yes", "Pink Floyd", "King Crimson"], correct: 2, difficulty: 2, fact: "Album z roku 1973 sa v americkom rebríčku Billboard 200 udržal viac než 900 týždňov." },
  { type: 'hudobna', id: 322848569, options: ["Purple Rain", "Smooth Criminal", "Dance with Me", "Listen to Your Heart"] },
  { type: 'hudobna', id: 1440742169, options: ["Right Now (Na Na Na)", "The Real Slim Shady", "Burn", "What I've Done"] },
  { type: 'hudobna', id: 6781023655, options: ["Love of My Life", "Rasputin", "Sunny", "Lyin' Eyes"] },
  { type: 'hudobna', id: 1376767301, options: ["I'll Be There", "Heart Attack", "Sucker", "Bom Bidi Bom"] },
  { type: 'obrazkova', id: 1304, options: ["Enrique Iglesias", "Elton John", "Drake", "Shakira"] },
  { type: 'hudobna', id: 1537128132, options: ["Vánoční", "Oh L'amour", "Nenávratná", "Sweet Little Something"] },
  // 5. kolo – finále
  { type: 'klasicka-vlastna', question: "V ktorom roku vyšiel album Abbey Road od The Beatles?", options: ["1967", "1968", "1969", "1970"], correct: 2, difficulty: 3, fact: "Abbey Road bol posledný album, ktorý The Beatles nahrali spoločne, hoci Let It Be vyšiel až po ňom." },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ skomponoval suitu „Vodná hudba“?", options: ["Georg Philipp Telemann", "Henry Purcell", "Arcangelo Corelli", "Georg Friedrich Händel"], correct: 3, difficulty: 3, fact: "Vodná hudba zaznela v roku 1717 počas plavby kráľa Juraja I. po Temži." },
  { type: 'obrazkova', id: 659, options: ["Harmonika", "Kazeta", "Harfa", "Husle"] },
  { type: 'hudobna', id: 1440735506, options: ["Animal Instinct", "Walking in Memphis", "She's All I Ever Had", "Something in the Way"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy kapely Pink Floyd podľa roku vydania od najstaršieho po najnovší.", items: ["The Piper at the Gates of Dawn", "Meddle", "Animals", "The Wall"], notes: ["1967", "1971", "1977", "1979"], difficulty: 3, fact: "Debutový album Pink Floyd vznikol ešte s pôvodným frontmanom Sydom Barrettom." },
  { type: 'hudobna', id: 430455318, options: ["Brother Louie", "Stripped", "Sweet Sixteen", "Dance with Me"] },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ skomponoval operu „Pelleas a Melisanda“?", options: ["Gabriel Fauré", "Claude Debussy", "Camille Saint-Saëns", "Erik Satie"], correct: 1, difficulty: 3, fact: "Pelleas a Melisanda je Debussyho jediná dokončená opera a premiéru mala v Paríži v roku 1902." },
  { type: 'hudobna', id: 1376115725, options: ["In My Blood", "California Gurls", "Rather Be", "Take Me to Church"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte opery podľa roku premiéry od najstaršej po najnovšiu.", items: ["Don Giovanni", "Carmen", "Tosca", "Turandot"], notes: ["premiéra v roku 1787 v Prahe", "premiéra v roku 1875 v Paríži", "premiéra v roku 1900 v Ríme", "premiéra v roku 1926 v Miláne"], difficulty: 3, fact: "Operu Turandot Giacomo Puccini nedokončil, po jeho smrti ju dopísal Franco Alfano." },
  { type: 'hudobna', id: 1443100723, options: ["Beautiful Day", "Fear of the Dark", "Enter Sandman", "Yesterday"] },
]
