// Hudobný balík Súboja mozgov „M04“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M4_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorá skupina naspievala skladbu „With or Without You“?", options: ["R.E.M.", "The Cure", "Oasis", "U2"], correct: 3, difficulty: 1, fact: "Skladba vyšla v roku 1987 na albume The Joshua Tree." },
  { type: 'obrazkova', id: 858, options: ["Taylor Swift", "Enrique Iglesias", "Reproduktor", "Chris Martin"] },
  { type: 'hudobna', id: 1442959426, options: ["I Feel Love", "The Bitch Is Back", "Crazy Baldhead", "Money, Money, Money"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď skladby podľa roku vydania od najstaršej.", items: ["Beat It", "Like a Prayer", "...Baby One More Time", "Umbrella"], notes: ["1983", "1989", "1998", "2007"], difficulty: 1, fact: "Gitarové sólo v skladbe Beat It nahral Eddie Van Halen." },
]

export const SUBOJ_BALIK_M4_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'hudobna', id: 1442996689, options: ["Losing My Religion", "Stop", "Genie in a Bottle", "All I Have to Give"] },
  { type: 'hudobna', id: 1440840841, options: ["Vivo per lei", "Big Boys", "Jailhouse Rock", "Jolene"] },
  { type: 'hudobna', id: 1581087034, options: ["Shivers", "Seba milovať viac", "In the Stars", "Angels Like You"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď speváčky podľa roku narodenia od najstaršej.", items: ["Ella Fitzgerald", "Aretha Franklin", "Whitney Houston", "Beyoncé"], notes: ["1917", "1942", "1963", "1981"], difficulty: 1, fact: "Aretha Franklin je známa aj ako kráľovná soulu." },
  { type: 'klasicka-vlastna', question: "Koľko strún majú husle?", options: ["Štyri struny", "Tri struny", "Päť strún", "Osem strún"], correct: 0, difficulty: 1, fact: "Husle sa ladia G–D–A–E." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď skladateľov podľa roku narodenia od najstaršieho.", items: ["Joseph Haydn", "Franz Schubert", "Johannes Brahms", "Gustav Mahler"], notes: ["1732", "1797", "1833", "1860"], difficulty: 2, fact: "Joseph Haydn sa považuje za otca symfónie aj sláčikového kvarteta." },
  { type: 'hudobna', id: 1731354949, options: ["Mám ťa rád", "Nevrav mi, aký som", "Ľudia nie sú zlí", "Mám na teba chuť"] },
  { type: 'hudobna', id: 1377826892, options: ["Sweet Child O' Mine", "Is This Love", "Child in Time", "Can't Stand Losing You"] },
  { type: 'klasicka-vlastna', question: "Kto napísal a pôvodne naspieval skladbu „Hallelujah“?", options: ["Paul Simon", "Leonard Cohen", "Neil Young", "Tom Waits"], correct: 1, difficulty: 1, fact: "Skladba vyšla v roku 1984 na albume Various Positions." },
  { type: 'klasicka-vlastna', question: "Ktorá slovenská skupina naspievala pieseň „Ty a tvoja sestra“?", options: ["Desmod", "Horkýže Slíže", "Polemic", "No Name"], correct: 3, difficulty: 1, fact: "Skupina No Name pochádza z Košíc a jej spevákom je Igor Timko." },
  // 2. kolo
  { type: 'hudobna', id: 635770202, options: ["Hotel California", "One of These Nights", "Ma Baker", "No Woman, No Cry"] },
  { type: 'klasicka-vlastna', question: "Na ktorom albume skupiny Queen vyšla skladba „Bohemian Rhapsody“?", options: ["A Day at the Races", "News of the World", "Innuendo", "A Night at the Opera"], correct: 3, difficulty: 2, fact: "Album A Night at the Opera vyšiel v roku 1975." },
  { type: 'hudobna', id: 1631123484, options: ["Boom, Boom, Boom, Boom!!", "Picture of You", "All That She Wants", "All I Have to Give"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď albumy skupiny U2 podľa roku vydania od najstaršieho.", items: ["Boy", "War", "The Joshua Tree", "Achtung Baby"], notes: ["1980", "1983", "1987", "1991"], difficulty: 2, fact: "Album The Joshua Tree obsahuje skladbu With or Without You." },
  { type: 'klasicka-vlastna', question: "Ktorý český spevák naspieval pieseň „Stín katedrál“?", options: ["Jiří Korn", "Václav Neckář", "Petr Novák", "Michal Tučný"], correct: 1, difficulty: 1, fact: "Václav Neckář bol členom skupiny Golden Kids spolu s Martou Kubišovou a Helenou Vondráčkovou." },
  { type: 'hudobna', id: 714571946, options: ["Can You Feel the Love Tonight", "I Don't Want to Miss a Thing", "You've Got a Friend in Me", "Summer Nights"] },
  { type: 'hudobna', id: 1442259731, options: ["Night Fever", "Crazy Baldhead", "\"Heroes\"", "Stayin' Alive"] },
  { type: 'hudobna', id: 1461478389, options: ["Sucker", "Ain't My Fault", "TiK ToK", "Waffle House"] },
  { type: 'klasicka-vlastna', question: "Kto naspieval skladbu „Stay With Me“?", options: ["Madonna", "Katy Perry", "Sam Smith", "Rihanna"], correct: 2, difficulty: 1, fact: "Skladba „Stay With Me“ vyšla v roku 2014 na albume In the Lonely Hour." },
  { type: 'obrazkova', id: 657, options: ["Saxofón", "Vinylová platňa", "Ústna harmonika", "Rádio"] },
  // 3. kolo
  { type: 'hudobna', id: 201274644, options: ["Crazy in Love", "What I've Done", "Fix You", "How You Remind Me"] },
  { type: 'hudobna', id: 539447094, options: ["That's Amore", "Fall on Me", "La vie en rose", "The Payback"] },
  { type: 'klasicka-vlastna', question: "Ktorá slovenská speváčka naspievala pieseň „Pokoj v duši“?", options: ["Zuzana Smatanová", "Jana Kirschner", "Katarína Knechtová", "Mária Čírová"], correct: 1, difficulty: 2, fact: "Jana Kirschner pochádza z Martina." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď hudobné žánre podľa obdobia ich vzniku od najstaršieho.", items: ["Reggae", "Punk rock", "Techno", "Dubstep"], notes: ["60. roky 20. storočia", "70. roky 20. storočia", "80. roky 20. storočia", "prelom 20. a 21. storočia"], difficulty: 2, fact: "Reggae vzniklo na Jamajke." },
  { type: 'klasicka-vlastna', question: "Ktorý nástroj patrí medzi drevené dychové nástroje, hoci sa dnes často vyrába z kovu?", options: ["Trúbka", "Lesný roh", "Trombón", "Priečna flauta"], correct: 3, difficulty: 2, fact: "Priečna flauta patrí medzi drevené dychové nástroje podľa spôsobu tvorby tónu." },
  { type: 'obrazkova', id: 658, options: ["Flauta", "Slúchadlá", "Harmonika", "Harfa"] },
  { type: 'hudobna', id: 349286433, options: ["How Will I Know", "Forever Young", "Maria Magdalena", "Ballerina Girl"] },
  { type: 'hudobna', id: 1824324836, options: ["Golden", "APT.", "Let Somebody Go", "Angels Like You"] },
  { type: 'klasicka-vlastna', question: "Kto zložil operu „Carmen“?", options: ["Georges Bizet", "Giacomo Puccini", "Richard Wagner", "Gioachino Rossini"], correct: 0, difficulty: 2, fact: "Carmen mala premiéru v Paríži v roku 1875." },
  { type: 'hudobna', id: 1559563038, options: ["Dnes večer vám zábavu hráme", "Kopala studienku", "Červené jabĺčko", "Ej, padá, padá rosička"] },
  // 4. kolo
  { type: 'klasicka-vlastna', question: "Ktorá skupina vydala album „OK Computer“?", options: ["Blur", "Oasis", "Radiohead", "The Verve"], correct: 2, difficulty: 2, fact: "Album OK Computer vyšiel v roku 1997." },
  { type: 'obrazkova', id: 874, options: ["Mick Jagger", "Elton John", "Robbie Williams", "Mariah Carey"] },
  { type: 'hudobna', id: 387193955, options: ["Danger Zone", "Can You Feel the Love Tonight", "Ghostbusters", "Circle of Life"] },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ je známy klavírnymi nokturnami, napríklad Nokturnom v Es dur, op. 9 č. 2?", options: ["Franz Liszt", "Frédéric Chopin", "Robert Schumann", "Felix Mendelssohn Bartholdy"], correct: 1, difficulty: 2, fact: "Chopin skomponoval 21 nokturn pre sólový klavír." },
  { type: 'hudobna', id: 523223723, options: ["After the Love Has Gone", "The Bitch Is Back", "Step into Christmas", "Bohemian Rhapsody"] },
  { type: 'hudobna', id: 1440934255, options: ["Look What You Made Me Do", "Love Runs Out", "That's What I Like", "Locked Out of Heaven"] },
  { type: 'hudobna', id: 1594881962, options: ["Cesta do rozprávky", "Duša a ja", "Anjelik môj", "Anča si drahá ako Volvo"] },
  { type: 'klasicka-vlastna', question: "Ktorá česká skupina naspievala pieseň „Slunečný hrob“?", options: ["Blue Effect", "Olympic", "Katapult", "Pražský výběr"], correct: 0, difficulty: 2, fact: "Pieseň Slunečný hrob spieva Vladimír Mišík." },
  { type: 'hudobna', id: 1395179942, options: ["Zvonky štěstí", "Sbohem, lásko", "Sen", "Malá dáma"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď víťazné skladby Eurovízie podľa roku víťazstva od najstaršej.", items: ["Poupée de cire, poupée de son", "Diva", "Euphoria", "Toy"], notes: ["1965", "1998", "2012", "2018"], difficulty: 2, fact: "Skladbu Euphoria naspievala švédska speváčka Loreen." },
  // 5. kolo – finále
  { type: 'obrazkova', id: 1303, options: ["Nicki Minaj", "Kazeta", "Ed Sheeran", "Elton John"] },
  { type: 'hudobna', id: 1533360544, options: ["Na Orave dobre", "V hlbokej doline", "Urvala sia struna", "Červené jabĺčko"] },
  { type: 'hudobna', id: 693474367, options: ["Alkohol", "Vánoční", "Není Nám Už Sedmnáct", "Holubí dům"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď opery podľa roku premiéry od najstaršej.", items: ["Dido a Aeneas", "Čarovná flauta", "Lohengrin", "Madama Butterfly"], notes: ["1689", "1791", "1850", "1904"], difficulty: 3, fact: "Operu Čarovná flauta zložil Wolfgang Amadeus Mozart." },
  { type: 'hudobna', id: 1577636695, options: ["Woman", "Go Easy", "Eyes Closed", "Espresso"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď albumy Boba Dylana podľa roku vydania od najstaršieho.", items: ["The Freewheelin' Bob Dylan", "Highway 61 Revisited", "Blood on the Tracks", "Time Out of Mind"], notes: ["1963", "1965", "1975", "1997"], difficulty: 3, fact: "Album Highway 61 Revisited otvára skladba Like a Rolling Stone." },
  { type: 'klasicka-vlastna', question: "Kto zložil operu „Wozzeck“?", options: ["Arnold Schönberg", "Alban Berg", "Anton Webern", "Paul Hindemith"], correct: 1, difficulty: 3, fact: "Opera Wozzeck mala premiéru v Berlíne v roku 1925 a vychádza z hry Georga Büchnera." },
  { type: 'hudobna', id: 1519233540, options: ["Nevrav mi, aký som", "Chrán svoje bláznovstvá", "Unikát", "Cesty II. triedy"] },
  { type: 'klasicka-vlastna', question: "Ktorý slovenský skladateľ zložil operu „Juro Jánošík“?", options: ["Andrej Očenáš", "Šimon Jurovský", "Ján Cikker", "Tibor Frešo"], correct: 2, difficulty: 3, fact: "Opera Juro Jánošík mala premiéru v roku 1954 v Slovenskom národnom divadle v Bratislave." },
  { type: 'klasicka-vlastna', question: "Ktorý album Johna Coltranea z roku 1965 tvorí štvordielna jazzová suita?", options: ["Giant Steps", "Blue Train", "My Favorite Things", "A Love Supreme"], correct: 3, difficulty: 3, fact: "Štyri časti suity A Love Supreme sa volajú Acknowledgement, Resolution, Pursuance a Psalm." },
]
