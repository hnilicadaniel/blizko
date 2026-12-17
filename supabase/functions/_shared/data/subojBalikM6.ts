// Hudobný balík Súboja mozgov „M06“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M6_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorá kapela naspievala pieseň Hotel California?", options: ["Fleetwood Mac", "Eagles", "The Doobie Brothers", "Boston"], correct: 1, difficulty: 1, fact: "Hotel California vyšla v roku 1977 a gitarové sólo na konci piesne patrí medzi najslávnejšie v rockovej histórii." },
  { type: 'obrazkova', id: 861, options: ["Lady Gaga", "Harry Styles", "Selena Gomez", "Britney Spears"] },
  { type: 'hudobna', id: 1440821643, options: ["Without Me", "Halo", "Same Mistake", "Underneath Your Clothes"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte piesne podľa roku vydania od najstaršej po najnovšiu.", items: ["Hound Dog", "Respect", "Billie Jean", "Rolling in the Deep"], notes: ["1956 – Elvis Presley", "1967 – Aretha Franklin", "1983 – Michael Jackson", "2010 – Adele"], difficulty: 1, fact: "Pieseň Respect pôvodne napísal a naspieval Otis Redding, verzia Arethy Franklin sa však stala hymnou hnutia za občianske práva." },
]

export const SUBOJ_BALIK_M6_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'hudobna', id: 380081396, options: ["Tam, kde sa neumiera", "Cesta do rozprávky", "Kapely starnú", "Relatívny pokoj"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka spieva hit „Havana“?", options: ["Selena Gomez", "Ariana Grande", "Billie Eilish", "Camila Cabello"], correct: 3, difficulty: 1, fact: "Singel „Havana“ vyšiel v roku 2017 a neskôr sa objavil na albume Camila." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy kapely Queen podľa roku vydania od najstaršieho po najnovší.", items: ["Queen II", "A Night at the Opera", "The Game", "Innuendo"], notes: ["1974", "1975", "1980", "1991"], difficulty: 2, fact: "Album The Game obsahuje hity Another One Bites the Dust a Crazy Little Thing Called Love." },
  { type: 'hudobna', id: 1481507900, options: ["My Heart Will Go On", "This Is Me", "Jdi za štěstím", "How Far I'll Go"] },
  { type: 'hudobna', id: 580708180, options: ["Stairway to Heaven", "Mr. Brightside", "Let's Get Rocked", "Black Sabbath"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte sláčikové nástroje od najnižšie znejúceho po najvyššie znejúci.", items: ["Kontrabas", "Violončelo", "Viola", "Husle"], notes: ["najväčší a najnižšie znejúci", "znie o oktávu vyššie než kontrabas", "o niečo väčšia než husle", "najmenší a najvyššie znejúci"], difficulty: 1, fact: "Husle, viola, violončelo a kontrabas tvoria spolu sláčikovú sekciu symfonického orchestra." },
  { type: 'klasicka-vlastna', question: "Ktorý strunový nástroj má pedále a hrá sa brnkaním prstami na struny?", options: ["Harfa", "Lutna", "Banjo", "Mandolína"], correct: 0, difficulty: 1, fact: "Koncertná pedálová harfa má 47 strún a sedem pedálov na ladenie tónov." },
  { type: 'hudobna', id: 1062400330, options: ["Jolene", "You Got It", "Only the Lonely", "E Ritorno Da Te"] },
  { type: 'klasicka-vlastna', question: "Z ktorého anglického mesta pochádza kapela The Beatles?", options: ["Londýn", "Manchester", "Liverpool", "Birmingham"], correct: 2, difficulty: 1, fact: "The Beatles začínali v liverpoolskom klube The Cavern, kde odohrali takmer 300 vystúpení." },
  { type: 'hudobna', id: 1750307079, options: ["Taste", "My Only Vice", "The Giver", "In the Stars"] },
  // 2. kolo
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte speváčky podľa roku narodenia od najskôr narodenej po najneskôr narodenú.", items: ["Aretha Franklin", "Madonna", "Whitney Houston", "Beyoncé"], notes: ["narodená v roku 1942", "narodená v roku 1958", "narodená v roku 1963", "narodená v roku 1981"], difficulty: 2, fact: "Aretha Franklin bola v roku 1987 ako prvá žena uvedená do Rock and Roll Hall of Fame." },
  { type: 'hudobna', id: 1774799818, options: ["Hey Ya!", "Cheekah Bow Bow (That Computer Song)", "Same Mistake", "Underneath Your Clothes"] },
  { type: 'hudobna', id: 1445669197, options: ["You're Still the One", "Losing My Religion", "Come On Over Baby (All I Want Is You)", "No Matter What"] },
  { type: 'hudobna', id: 381237322, options: ["TiK ToK", "Latch", "Sucker", "Cheap Thrills"] },
  { type: 'hudobna', id: 723398317, options: ["2 Become 1", "Animal Instinct", "No Matter What", "Who Do You Think You Are"] },
  { type: 'klasicka-vlastna', question: "Ktorý spevák je známy ako kráľ rock and rollu?", options: ["Chuck Berry", "Buddy Holly", "Elvis Presley", "Little Richard"], correct: 2, difficulty: 1, fact: "Elvis Presley predal počas kariéry viac než miliardu nahrávok po celom svete." },
  { type: 'klasicka-vlastna', question: "Ktorá britská kapela naspievala hity Yellow a Viva la Vida?", options: ["Oasis", "Radiohead", "Muse", "Coldplay"], correct: 3, difficulty: 1, fact: "Coldplay vznikli v roku 1997 na londýnskej univerzite UCL, kde sa členovia spoznali počas štúdia." },
  { type: 'hudobna', id: 651871679, options: ["Dreams", "Step into Christmas", "Money, Money, Money", "Moonage Daydream"] },
  { type: 'klasicka-vlastna', question: "Ktorý slovenský spevák naspieval pieseň Atlantída?", options: ["Peter Nagy", "Miroslav Žbirka", "Pavol Hammel", "Vašo Patejdl"], correct: 1, difficulty: 2, fact: "Miroslav Žbirka, prezývaný Meky, pôsobil pred sólovou kariérou v kapele Modus." },
  { type: 'obrazkova', id: 1298, options: ["Miley Cyrus", "Ariana Grande", "Taylor Swift", "The Weeknd"] },
  // 3. kolo
  { type: 'hudobna', id: 1728384747, options: ["Na Kráľovej holi", "Bači Jašov", "Brnkaná zo Zemplína", "Dobrú noc má milá"] },
  { type: 'klasicka-vlastna', question: "Ktorá kapela vydala album „Dookie“ s hitom „Basket Case“?", options: ["Blink-182", "The Offspring", "Green Day", "Sum 41"], correct: 2, difficulty: 2, fact: "Album Dookie vyšiel v roku 1994." },
  { type: 'hudobna', id: 590427450, options: ["What I've Done", "Sweet Dreams", "Rock Your Body", "I Gotta Feeling"] },
  { type: 'hudobna', id: 1739659141, options: ["CHIHIRO", "Bed Chem", "Let Somebody Go", "Shivers"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka a raperka vydala v roku 2021 album „Planet Her“?", options: ["Megan Thee Stallion", "Doja Cat", "Nicki Minaj", "Cardi B"], correct: 1, difficulty: 2, fact: "Na albume Planet Her hosťujú okrem iných Ariana Grande a The Weeknd." },
  { type: 'hudobna', id: 193085066, options: ["Careless Whisper", "Whenever You Need Somebody", "Smooth Criminal", "Sweet Sixteen"] },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ skomponoval symfóniu „Titan“?", options: ["Gustav Mahler", "Anton Bruckner", "Johannes Brahms", "Richard Strauss"], correct: 0, difficulty: 2, fact: "Symfónia „Titan“ je prvou symfóniou Gustava Mahlera a premiéru mala v Budapešti v roku 1889." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte interpretov podľa roku narodenia od najskôr narodeného po najneskôr narodeného.", items: ["Karel Gott", "Marika Gombitová", "Richard Müller", "Kristína"], notes: ["narodený v roku 1939", "narodená v roku 1956", "narodený v roku 1961", "narodená v roku 1987"], difficulty: 2, fact: "Marika Gombitová a Richard Müller spolu naspievali duet Tlaková níž." },
  { type: 'hudobna', id: 638039622, options: ["Đurđevdan je, a ja nisam s onom koju volim", "Bamboléo", "Georgia On My Mind", "Alors on danse"] },
  { type: 'obrazkova', id: 875, options: ["Eminem", "Kanye West", "Lady Gaga", "Taylor Swift"] },
  // 4. kolo
  { type: 'hudobna', id: 840431938, options: ["Didn't We Almost Have It All", "Dirty Diana", "Somebody", "Forever Young"] },
  { type: 'klasicka-vlastna', question: "Ktorý hudobný žáner preslávil jamajský spevák Bob Marley?", options: ["Ska", "Reggae", "Calypso", "Dancehall"], correct: 1, difficulty: 2, fact: "Reggae vzniklo na Jamajke koncom 60. rokov a v roku 2018 ho UNESCO zapísalo na zoznam nehmotného kultúrneho dedičstva." },
  { type: 'obrazkova', id: 873, options: ["Paul McCartney", "Britney Spears", "Mick Jagger", "Morgan Freeman"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte hudobné žánre podľa obdobia vzniku od najstaršieho po najnovší.", items: ["Blues", "Rock and roll", "Disco", "Techno"], notes: ["vzniklo koncom 19. storočia na juhu USA", "vznikol v 50. rokoch 20. storočia", "vzniklo začiatkom 70. rokov 20. storočia", "vzniklo v 80. rokoch 20. storočia v Detroite"], difficulty: 2, fact: "Techno vzniklo v Detroite a jeho zakladateľmi boli Juan Atkins, Derrick May a Kevin Saunderson." },
  { type: 'klasicka-vlastna', question: "Ktorý člen skupiny The Police je autorom piesne „Every Breath You Take“?", options: ["Stewart Copeland", "Andy Summers", "Sting", "Henry Padovani"], correct: 2, difficulty: 2, fact: "Pieseň „Every Breath You Take“ napísal Sting a vyšla v roku 1983 na albume Synchronicity." },
  { type: 'hudobna', id: 716341186, options: ["California Gurls", "Thinking About You", "Crying in the Club", "Hate Me"] },
  { type: 'hudobna', id: 1437333914, options: ["You'll Be In My Heart", "Beauty and the Beast", "Friend Like Me", "Hakuna Matata"] },
  { type: 'klasicka-vlastna', question: "Ktorá česká speváčka naspievala hit „Láska je láska“?", options: ["Helena Vondráčková", "Marta Kubišová", "Iveta Bartošová", "Lucie Bílá"], correct: 3, difficulty: 2, fact: "Lucie Bílá sa vlastným menom volá Hana Zaňáková." },
  { type: 'hudobna', id: 1862662879, options: ["Is This Love", "Stairway to Heaven", "La Grange", "Can't Stand Losing You"] },
  { type: 'hudobna', id: 1610601403, options: ["Tanečnice z Lúčnice", "Víno z Tesca", "Duša a ja", "Najrýchlejsí z rýchlych"] },
  // 5. kolo – finále
  { type: 'klasicka-vlastna', question: "V ktorom roku zomrel spevák Freddie Mercury?", options: ["1989", "1990", "1991", "1993"], correct: 2, difficulty: 3, fact: "Freddie Mercury zomrel 24. novembra 1991 vo veku 45 rokov, deň po tom, ako verejne oznámil, že má AIDS." },
  { type: 'hudobna', id: 1440845801, options: ["Lady Marmalade", "Holiday", "Behold a Lady", "I'm Like a Bird"] },
  { type: 'hudobna', id: 1440639422, options: ["I See the Light", "Není nutno", "Severní vítr", "Be Our Guest"] },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ skomponoval balet Labutie jazero?", options: ["Igor Stravinskij", "Sergej Prokofiev", "Piotr Iľjič Čajkovskij", "Nikolaj Rimskij-Korsakov"], correct: 2, difficulty: 3, fact: "Labutie jazero malo premiéru v Moskve v roku 1877, no úspech zožala až upravená verzia z roku 1895." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy Davida Bowieho podľa roku vydania od najstaršieho po najnovší.", items: ["Space Oddity", "Hunky Dory", "Low", "Let's Dance"], notes: ["1969", "1971", "1977", "1983"], difficulty: 3, fact: "Album Low nahral Bowie v Berlíne v spolupráci s producentom Brianom Enom." },
  { type: 'obrazkova', id: 723, options: ["Vinylová platňa", "Klavír", "Kazeta", "Mikrofón"] },
  { type: 'hudobna', id: 1436155795, options: ["Fall on Me", "She Believes in Me", "Sarà perché ti amo", "Big Boys"] },
  { type: 'hudobna', id: 1172997026, options: ["Marvin Gaye", "Bom Bidi Bom", "Get Busy", "I'll Be There"] },
  { type: 'klasicka-vlastna', question: "Ktorý jazzový saxofonista nahral album „Giant Steps“?", options: ["Charlie Parker", "John Coltrane", "Cannonball Adderley", "Sonny Rollins"], correct: 1, difficulty: 3, fact: "Album Giant Steps vyšiel v roku 1960." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte skladateľov podľa roku úmrtia od najskôr zomrelého po najneskôr zomrelého.", items: ["Franz Schubert", "Robert Schumann", "Johannes Brahms", "Igor Stravinskij"], notes: ["zomrel v roku 1828", "zomrel v roku 1856", "zomrel v roku 1897", "zomrel v roku 1971"], difficulty: 3, fact: "Schubert zomrel vo veku 31 rokov, no stihol skomponovať viac než 600 piesní." },
]
