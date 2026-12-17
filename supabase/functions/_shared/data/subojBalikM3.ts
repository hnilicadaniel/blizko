// Hudobný balík Súboja mozgov „M03“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M3_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorý sláčikový nástroj je najmenší a najvyššie znejúci v symfonickom orchestri?", options: ["Viola", "Husle", "Violončelo", "Mandolína"], correct: 1, difficulty: 1, fact: "Husle majú štyri struny ladené v kvintách g – d – a – e." },
  { type: 'obrazkova', id: 656, options: ["Trúbka", "Rádio", "Klavír", "Flauta"] },
  { type: 'hudobna', id: 723398294, options: ["Wannabe", "Genie in a Bottle", "Come On Over Baby (All I Want Is You)", "You're Still the One"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď albumy skupiny ABBA podľa roku vydania od najstaršieho.", items: ["Ring Ring", "Waterloo", "Arrival", "Super Trouper"], notes: ["1973", "1974", "1976", "1980"], difficulty: 1, fact: "Album Arrival obsahuje skladbu Dancing Queen." },
]

export const SUBOJ_BALIK_M3_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka-vlastna', question: "Ktorá slovenská rocková skupina naspievala pieseň „Pravda víťazí“?", options: ["Hex", "Polemic", "Tublatanka", "Desmod"], correct: 2, difficulty: 1, fact: "Skupinu Tublatanka vedie spevák a gitarista Maťo Ďurinda." },
  { type: 'klasicka-vlastna', question: "Kto naspieval skladbu „Shape of You“?", options: ["Justin Bieber", "Shawn Mendes", "Ed Sheeran", "Charlie Puth"], correct: 2, difficulty: 1, fact: "Skladba vyšla v roku 2017 na albume ÷." },
  { type: 'hudobna', id: 1533306733, options: ["Dva duby", "Brnkaná zo Zemplína", "Taká sa mi páči", "Urvala sia struna"] },
  { type: 'hudobna', id: 1196294581, options: ["Faded", "Give Me Everything", "TiK ToK", "Made You Look"] },
  { type: 'hudobna', id: 1445882174, options: ["Blank Space", "Hey Brother", "Love Runs Out", "Despacito"] },
  { type: 'hudobna', id: 1441154437, options: ["Umbrella", "The Real Slim Shady", "Sweet Dreams", "Crazy in Love"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď skladby podľa roku vydania od najstaršej.", items: ["Imagine", "Dancing Queen", "Billie Jean", "Wannabe"], notes: ["1971", "1976", "1983", "1996"], difficulty: 1, fact: "Skladbu Imagine naspieval John Lennon." },
  { type: 'hudobna', id: 6844176737, options: ["Last Christmas", "Express Yourself", "Sweet Dreams (Are Made of This)", "Whenever You Need Somebody"] },
  { type: 'klasicka-vlastna', question: "Koľko strún má klasická gitara?", options: ["Päť strún", "Sedem strún", "Dvanásť strún", "Šesť strún"], correct: 3, difficulty: 1, fact: "Klasická gitara sa zvyčajne ladí E–A–D–G–H–E." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď skladateľov podľa roku narodenia od najstaršieho.", items: ["Johann Sebastian Bach", "Wolfgang Amadeus Mozart", "Frédéric Chopin", "Claude Debussy"], notes: ["1685", "1756", "1810", "1862"], difficulty: 2, fact: "Chopin je známy najmä klavírnymi skladbami, napríklad nokturnami a etudami." },
  // 2. kolo
  { type: 'hudobna', id: 1533367345, options: ["Držím ti miesto", "Zaľúbil sa chlapec", "V piatok podvečer", "Kráľovná bielych tenisiek"] },
  { type: 'hudobna', id: 6831620221, options: ["Tango", "Jednu malou chvíli", "Holubí dům", "Srdce nehasnou"] },
  { type: 'klasicka-vlastna', question: "Na ktorom albume skupiny Pink Floyd vyšla skladba „Wish You Were Here“?", options: ["The Wall", "Animals", "Wish You Were Here", "Meddle"], correct: 2, difficulty: 2, fact: "Album Wish You Were Here vyšiel v roku 1975." },
  { type: 'hudobna', id: 1248907400, options: ["Každý ráno", "Holubí dům", "Sbohem, lásko", "Pár přátel"] },
  { type: 'hudobna', id: 1440768566, options: ["Doctor Jones", "My Oh My", "No Matter What", "No Scrubs"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka naspievala hit „Bad Guy“?", options: ["Billie Eilish", "Lorde", "Charli XCX", "Halsey"], correct: 0, difficulty: 1, fact: "Pieseň „Bad Guy“ vyšla v roku 2019 na albume When We All Fall Asleep, Where Do We Go?" },
  { type: 'obrazkova', id: 865, options: ["Justin Bieber", "Harry Styles", "Selena Gomez", "Paul McCartney"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka naspievala skladbu „Rolling in the Deep“?", options: ["Amy Winehouse", "Adele", "Duffy", "Florence Welch"], correct: 1, difficulty: 1, fact: "Skladba otvára album 21 z roku 2011." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď albumy Davida Bowieho podľa roku vydania od najstaršieho.", items: ["Hunky Dory", "Aladdin Sane", "Heroes", "Let's Dance"], notes: ["1971", "1973", "1977", "1983"], difficulty: 2, fact: "Album Heroes nahral David Bowie v Berlíne." },
  { type: 'hudobna', id: 273714640, options: ["Chop Suey!", "Kashmir", "Highway Star", "Comfortably Numb"] },
  // 3. kolo
  { type: 'hudobna', id: 1440818672, options: ["Team", "Circles", "Love in the Dark", "Send My Love (To Your New Lover)"] },
  { type: 'hudobna', id: 1560735421, options: ["traitor", "Bejby", "The Giver", "Shivers"] },
  { type: 'klasicka-vlastna', question: "Ktorá slovenská speváčka naspievala pieseň „Unikát“?", options: ["Celeste Buckingham", "Mária Čírová", "Emma Drobná", "Tina"], correct: 1, difficulty: 2, fact: "Mária Čírová pochádza z Trnavy." },
  { type: 'hudobna', id: 1468035248, options: ["You've Got a Friend in Me", "Ghostbusters", "Skyfall", "How Far I'll Go"] },
  { type: 'klasicka-vlastna', question: "Kto zložil operu „Tosca“?", options: ["Gioachino Rossini", "Gaetano Donizetti", "Vincenzo Bellini", "Giacomo Puccini"], correct: 3, difficulty: 2, fact: "Opera Tosca mala premiéru v Ríme v roku 1900." },
  { type: 'hudobna', id: 1797395991, options: ["Brnkaná zo Zemplína", "Anka, Anka", "Včielka", "Okolo súče"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď hudobné žánre podľa obdobia ich vzniku od najstaršieho.", items: ["Blues", "Jazz", "Rock and roll", "Hip-hop"], notes: ["koniec 19. storočia", "začiatok 20. storočia", "50. roky 20. storočia", "70. roky 20. storočia"], difficulty: 2, fact: "Hip-hop vznikol v 70. rokoch 20. storočia v newyorskom Bronxe." },
  { type: 'hudobna', id: 997479696, options: ["Only the Lonely", "I Will Always Love You", "The Payback", "My Way"] },
  { type: 'klasicka-vlastna', question: "Ktorý drevený dychový nástroj rozozvučí dvojitý plátok a v orchestri často udáva ladiaci tón a?", options: ["Pikola", "Roh", "Tuba", "Hoboj"], correct: 3, difficulty: 2, fact: "Plátok hoboja sa vyrába z dvoch tenkých plátkov trstiny." },
  { type: 'obrazkova', id: 1299, options: ["Selena Gomez", "Harry Styles", "Madonna", "Enrique Iglesias"] },
  // 4. kolo
  { type: 'hudobna', id: 1440856647, options: ["Latch", "Made You Look", "Waffle House", "Marvin Gaye"] },
  { type: 'klasicka-vlastna', question: "Kto zložil cyklus „Štyri ročné obdobia“?", options: ["Georg Philipp Telemann", "Antonio Vivaldi", "Arcangelo Corelli", "Tomaso Albinoni"], correct: 1, difficulty: 2, fact: "Štyri ročné obdobia tvoria štyri husľové koncerty." },
  { type: 'klasicka-vlastna', question: "Kto naspieval českú pieseň „Holubí dům“?", options: ["Petr Spálený", "Karel Černoch", "Jiří Schelinger", "Jiří Korn"], correct: 2, difficulty: 2, fact: "Hudbu k piesni zložil Jaroslav Uhlíř a text napísal Zdeněk Svěrák." },
  { type: 'obrazkova', id: 876, options: ["Drake", "Adele", "Bruno Mars", "Mariah Carey"] },
  { type: 'hudobna', id: 1484999360, options: ["Step into Christmas", "One of These Nights", "Maggie May", "Hotel California"] },
  { type: 'hudobna', id: 1614626878, options: ["It's My Life", "Walking in Memphis", "Doctor Jones", "She's All I Ever Had"] },
  { type: 'klasicka-vlastna', question: "Ktorá skupina vydala album „Nevermind“?", options: ["Pearl Jam", "Soundgarden", "Alice in Chains", "Nirvana"], correct: 3, difficulty: 2, fact: "Album Nevermind vyšiel v roku 1991 a obsahuje skladbu Smells Like Teen Spirit." },
  { type: 'hudobna', id: 712213834, options: ["Maria Magdalena", "Against All Odds (Take a Look at Me Now)", "Rebel Yell", "Heaven Can Wait"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď české skladby podľa roku vydania od najstaršej.", items: ["Jožin z bažin", "Holky z naší školky", "Šrouby a matice", "Cesta"], notes: ["1977", "1982", "2011", "2013"], difficulty: 2, fact: "Pieseň Jožin z bažin naspieval Ivan Mládek." },
  { type: 'hudobna', id: 1123076826, options: ["Fix You", "Halo", "Say It Right", "Viva La Vida"] },
  // 5. kolo – finále
  { type: 'zoradovacka-vlastna', prompt: "Zoraď opery podľa roku premiéry od najstaršej.", items: ["Don Giovanni", "Nabucco", "La traviata", "Tosca"], notes: ["1787", "1842", "1853", "1900"], difficulty: 3, fact: "Operu Don Giovanni zložil Wolfgang Amadeus Mozart a premiéru mala v Prahe." },
  { type: 'hudobna', id: 1440814787, options: ["The Payback", "Vivo per lei", "She Believes in Me", "That's Amore"] },
  { type: 'hudobna', id: 252606598, options: ["Rock Your Body", "Right Now (Na Na Na)", "Fix You", "Say It Right"] },
  { type: 'obrazkova', id: 617, options: ["Reproduktor", "Saxofón", "Rádio", "Husle"] },
  { type: 'klasicka-vlastna', question: "Kto zložil balet „Coppélia“?", options: ["Adolphe Adam", "Ludwig Minkus", "Léo Delibes", "Cesare Pugni"], correct: 2, difficulty: 3, fact: "Balet Coppélia mal premiéru v Paríži v roku 1870." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď albumy skupiny Led Zeppelin podľa roku vydania od najstaršieho.", items: ["Led Zeppelin II", "Houses of the Holy", "Physical Graffiti", "Presence"], notes: ["1969", "1973", "1975", "1976"], difficulty: 3, fact: "Album Led Zeppelin II obsahuje skladbu Whole Lotta Love." },
  { type: 'klasicka-vlastna', question: "Ktorý album Milesa Davisa z roku 1959 je míľnikom modálneho jazzu?", options: ["Kind of Blue", "Birth of the Cool", "Bitches Brew", "Sketches of Spain"], correct: 0, difficulty: 3, fact: "Album Kind of Blue otvára skladba So What." },
  { type: 'hudobna', id: 1440816971, options: ["Money, Money, Money", "Bohemian Rhapsody", "Y.M.C.A.", "I Feel Love"] },
  { type: 'hudobna', id: 1699102826, options: ["Be Our Guest", "Part of Your World", "What a Feeling", "Danger Zone"] },
  { type: 'klasicka-vlastna', question: "Ktorý slovenský skladateľ zložil operu „Kováč Wieland“?", options: ["Ján Levoslav Bella", "Alexander Moyzes", "Dezider Kardoš", "Ladislav Burlas"], correct: 0, difficulty: 3, fact: "Kováč Wieland sa považuje za prvú slovenskú operu a premiéru mal v Bratislave v roku 1933." },
]
