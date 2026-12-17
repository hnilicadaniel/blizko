// Hudobný balík Súboja mozgov „M02“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M2_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorú speváčku preslávila pieseň „Believe“?", options: ["Cher", "Cyndi Lauper", "Debbie Harry", "Bonnie Tyler"], correct: 0, difficulty: 1, fact: "Pieseň „Believe“ vyšla v roku 1998 a preslávila aj výrazný efekt autotune v speve Cher." },
  { type: 'obrazkova', id: 867, options: ["Billie Eilish", "Selena Gomez", "Harry Styles", "Taylor Swift"] },
  { type: 'hudobna', id: 590423282, options: ["Somewhere I Belong", "Hey Ya!", "Right Now (Na Na Na)", "The Real Slim Shady"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď hudobníkov podľa roku narodenia od najstaršieho po najmladšieho.", items: ["Elvis Presley", "Bob Marley", "David Bowie", "Prince"], notes: ["1935", "1945", "1947", "1958"], difficulty: 1, fact: "Elvis Presley sa narodil v roku 1935, Bob Marley v roku 1945, David Bowie v roku 1947 a Prince v roku 1958." },
]

export const SUBOJ_BALIK_M2_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka-vlastna', question: "Kto zložil „Malú nočnú hudbu“?", options: ["Antonio Salieri", "Christoph Willibald Gluck", "Wolfgang Amadeus Mozart", "Carl Maria von Weber"], correct: 2, difficulty: 1, fact: "Wolfgang Amadeus Mozart zložil „Malú nočnú hudbu“ v roku 1787." },
  { type: 'hudobna', id: 1739659142, options: ["BIRDS OF A FEATHER", "Woman", "In the Stars", "Provenza"] },
  { type: 'klasicka-vlastna', question: "Ktorý nástroj má zvyčajne šesť strún?", options: ["Balalajka", "Gitara", "Cimbal", "Viola"], correct: 1, difficulty: 1, fact: "Klasická aj akustická gitara má zvyčajne šesť strún." },
  { type: 'hudobna', id: 1533357170, options: ["Vyznanie", "V piatok podvečer", "Jeden kabát, jedna koža, jedna tvár", "Žijeme len raz"] },
  { type: 'hudobna', id: 1469433633, options: ["(I've Had) The Time of My Life", "Friend Like Me", "Kdepak, ty ptáčku, hnízdo máš?", "I Don't Want to Miss a Thing"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď skupiny podľa roku vzniku od najstaršej po najnovšiu.", items: ["The Rolling Stones", "Deep Purple", "AC/DC", "Metallica"], notes: ["1962", "1968", "1973", "1981"], difficulty: 2, fact: "The Rolling Stones vznikli v roku 1962, Deep Purple v roku 1968, AC/DC v roku 1973 a Metallica v roku 1981." },
  { type: 'klasicka-vlastna', question: "Ktorý slovenský spevák spieva pieseň „Čardáš dvoch sŕdc“?", options: ["Karol Duchoň", "Peter Stašák", "Dušan Grúň", "Ivan Krajíček"], correct: 0, difficulty: 1, fact: "„Čardáš dvoch sŕdc“ patrí medzi najznámejšie piesne slovenského speváka Karola Duchoňa." },
  { type: 'hudobna', id: 1440858717, options: ["My Way", "Jeanny", "That'll Be the Day", "I Will Always Love You"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď piesne podľa roku vydania od najstaršej po najnovšiu.", items: ["Waterloo", "Mamma Mia", "Fernando", "Gimme! Gimme! Gimme!"], notes: ["1974", "1975", "1976", "1979"], difficulty: 1, fact: "„Waterloo“ vyšla v roku 1974, „Mamma Mia“ v roku 1975, „Fernando“ v roku 1976 a „Gimme! Gimme! Gimme!“ v roku 1979." },
  { type: 'hudobna', id: 594061861, options: ["The Chain", "Don't Go Breaking My Heart", "One of These Nights", "Money, Money, Money"] },
  // 2. kolo
  { type: 'hudobna', id: 699665410, options: ["Girls & Boys", "Look Who's Talking", "Wannabe", "It's All Coming Back to Me Now"] },
  { type: 'klasicka-vlastna', question: "Ktorý z týchto nástrojov je dychový?", options: ["Viola", "Trúbka", "Cimbal", "Violončelo"], correct: 1, difficulty: 1, fact: "Trúbka je plechový dychový nástroj; zvuk vzniká vibráciou pier hráča v náustku." },
  { type: 'hudobna', id: 1122773680, options: ["Viva La Vida", "Breakin' Dishes", "Say It Right", "Crazy in Love"] },
  { type: 'hudobna', id: 979947187, options: ["Fear of the Dark", "Do I Wanna Know?", "Highway Star", "You Can't Always Get What You Want"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď skladateľov podľa roku narodenia od najstaršieho po najmladšieho.", items: ["Felix Mendelssohn", "Robert Schumann", "Franz Liszt", "Giuseppe Verdi"], notes: ["1809", "1810", "1811", "1813"], difficulty: 2, fact: "Felix Mendelssohn sa narodil v roku 1809, Robert Schumann v roku 1810, Franz Liszt v roku 1811 a Giuseppe Verdi v roku 1813." },
  { type: 'klasicka-vlastna', question: "Ktorá skupina nahrala pieseň „Smoke on the Water“?", options: ["Black Sabbath", "Aerosmith", "Deep Purple", "Kiss"], correct: 2, difficulty: 2, fact: "„Smoke on the Water“ nahrala skupina Deep Purple a vyšla v roku 1972 na albume Machine Head; pieseň opisuje požiar kasína v Montreux." },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka spieva pieseň „Girl on Fire“?", options: ["Rihanna", "Shakira", "Jennifer Lopez", "Alicia Keys"], correct: 3, difficulty: 1, fact: "Pieseň „Girl on Fire“ spieva Alicia Keys a vyšla v roku 2012 na rovnomennom albume." },
  { type: 'obrazkova', id: 868, options: ["Dua Lipa", "Kazeta", "Jennifer Lopez", "Taylor Swift"] },
  { type: 'hudobna', id: 1440861526, options: ["No Woman, No Cry", "Night Fever", "Stayin' Alive", "\"Heroes\""] },
  { type: 'hudobna', id: 1440620921, options: ["Heart Attack", "Temperature", "Hey Baby (Drop It to the Floor)", "Marvin Gaye"] },
  // 3. kolo
  { type: 'hudobna', id: 551515763, options: ["Smooth Criminal", "The River", "How Will I Know", "All Through the Night"] },
  { type: 'obrazkova', id: 871, options: ["Madonna", "Eminem", "Enrique Iglesias", "Kazeta"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka bola vedúcou speváčkou skupiny The Supremes?", options: ["Diana Ross", "Gladys Knight", "Dionne Warwick", "Tina Turner"], correct: 0, difficulty: 2, fact: "Diana Ross bola vedúcou speváčkou skupiny The Supremes, ktorá preslávila napríklad pieseň „Baby Love“ z roku 1964." },
  { type: 'hudobna', id: 1084410406, options: ["A ja taká dzivočka", "Prší, prší", "V záhradôčke pod okienkom", "Poľana, Poľana"] },
  { type: 'hudobna', id: 188260898, options: ["Underneath Your Clothes", "The Real Slim Shady", "Because of You", "What I've Done"] },
  { type: 'hudobna', id: 1538003644, options: ["Physical", "The Giver", "Patient Zero", "Angels Like You"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď spevákov podľa roku narodenia od najstaršieho po najmladšieho.", items: ["Louis Armstrong", "Frank Sinatra", "Nat King Cole", "Sam Cooke"], notes: ["1901", "1915", "1919", "1931"], difficulty: 2, fact: "Louis Armstrong sa narodil v roku 1901, Frank Sinatra v roku 1915, Nat King Cole v roku 1919 a Sam Cooke v roku 1931." },
  { type: 'hudobna', id: 1512944637, options: ["Bamboléo", "Je veux", "You Never Can Tell", "The Man Comes Around"] },
  { type: 'klasicka-vlastna', question: "Ktorá skupina spieva pieseň „Enjoy the Silence“?", options: ["The Cure", "New Order", "Pet Shop Boys", "Depeche Mode"], correct: 3, difficulty: 2, fact: "„Enjoy the Silence“ je pieseň skupiny Depeche Mode z albumu Violator z roku 1990." },
  { type: 'klasicka-vlastna', question: "Kto zložil hudbu k dráme „Peer Gynt“?", options: ["Jean Sibelius", "Carl Nielsen", "Edvard Grieg", "Antonín Dvořák"], correct: 2, difficulty: 2, fact: "Edvard Grieg zložil hudbu k Ibsenovej dráme „Peer Gynt“; jej najznámejšou časťou je „V sieni kráľa hôr“." },
  // 4. kolo
  { type: 'hudobna', id: 1487738283, options: ["Into the Unknown", "Reflection", "Beauty and the Beast", "Try Everything"] },
  { type: 'hudobna', id: 1533364995, options: ["Voňavky dievčat", "Kráľovná bielych tenisiek", "Nevrav mi, aký som", "Ľudia nie sú zlí"] },
  { type: 'hudobna', id: 1443932379, options: ["Ballerina Girl", "Beat It", "Whenever You Need Somebody", "Smooth Criminal"] },
  { type: 'hudobna', id: 1440819542, options: ["Crazy Crazy Nights", "Pour Some Sugar on Me", "Learn to Fly", "Paint It, Black"] },
  { type: 'klasicka-vlastna', question: "Ktorý slovenský spevák spieva pieseň „Po schodoch“?", options: ["Miroslav Žbirka", "Pavol Habera", "Richard Müller", "Vašo Patejdl"], correct: 2, difficulty: 2, fact: "Pieseň „Po schodoch“ spieva Richard Müller a patrí medzi jeho najznámejšie skladby z 80. rokov." },
  { type: 'obrazkova', id: 879, options: ["Jay-Z", "Taylor Swift", "Kanye West", "Dua Lipa"] },
  { type: 'klasicka-vlastna', question: "Ako sa nazýva hranie na strunovom nástroji prstami namiesto sláčika?", options: ["Staccato", "Pizzicato", "Legato", "Vibrato"], correct: 1, difficulty: 2, fact: "Pri pizzicate hráč brnká na struny prstami namiesto toho, aby na ne hral sláčikom." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď hudobné festivaly podľa roku prvého ročníka od najstaršieho po najnovší.", items: ["Woodstock", "Glastonbury Festival", "Rock in Rio", "Coachella"], notes: ["1969", "1970", "1985", "1999"], difficulty: 2, fact: "Festival Woodstock sa prvýkrát konal v roku 1969, Glastonbury Festival v roku 1970, Rock in Rio v roku 1985 a Coachella v roku 1999." },
  { type: 'klasicka-vlastna', question: "V ktorej newyorskej štvrti sa v roku 1973 odohrala párty DJ-a Kool Herca, považovaná za začiatok hip hopu?", options: ["Queens", "Brooklyn", "Bronx", "Harlem"], correct: 2, difficulty: 2, fact: "Párty DJ-a Kool Herca sa konala 11. augusta 1973 v newyorskom Bronxe a často sa považuje za začiatok hip hopu." },
  { type: 'hudobna', id: 1440829606, options: ["What Do You Mean?", "Perfect", "Counting Stars", "Photograph"] },
  // 5. kolo – finále
  { type: 'klasicka-vlastna', question: "Ktorý jazzový klavirista založil skupinu Return to Forever?", options: ["Herbie Hancock", "Keith Jarrett", "Chick Corea", "Bill Evans"], correct: 2, difficulty: 3, fact: "Chick Corea založil jazzrockovú skupinu Return to Forever v roku 1972." },
  { type: 'klasicka-vlastna', question: "Kto zložil operu „Hrad kniežaťa Modrofúza“?", options: ["Zoltán Kodály", "Béla Bartók", "Leoš Janáček", "Bohuslav Martinů"], correct: 1, difficulty: 3, fact: "„Hrad kniežaťa Modrofúza“ je jediná opera Bélu Bartóka a premiéru mala v Budapešti v roku 1918." },
  { type: 'hudobna', id: 1440885694, options: ["That Don't Impress Me Much", "Picture of You", "Smells Like Teen Spirit", "No Scrubs"] },
  { type: 'obrazkova', id: 662, options: ["Kontrabas", "Saxofón", "Ústna harmonika", "Vinylová platňa"] },
  { type: 'hudobna', id: 1487502476, options: ["everything i wanted", "Thinking About You", "Despacito", "Lose Yourself to Dance"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď jazzové albumy podľa roku vydania od najstaršieho po najnovší.", items: ["Time Out", "A Love Supreme", "Bitches Brew", "Head Hunters"], notes: ["1959", "1965", "1970", "1973"], difficulty: 3, fact: "Album Time Out vyšiel v roku 1959, A Love Supreme v roku 1965, Bitches Brew v roku 1970 a Head Hunters v roku 1973." },
  { type: 'hudobna', id: 474491700, options: ["Still Loving You", "I Just Want You", "The Number of the Beast", "Kashmir"] },
  { type: 'klasicka-vlastna', question: "Ktorá slovenská šansoniérka spieva pieseň „Čerešne“?", options: ["Eva Olmerová", "Marta Kubišová", "Hana Hegerová", "Helena Vondráčková"], correct: 2, difficulty: 3, fact: "Hana Hegerová bola slovenská šansoniérka pôsobiaca najmä v Prahe a „Čerešne“ patria medzi jej známe piesne." },
  { type: 'hudobna', id: 539447269, options: ["Georgia On My Mind", "Alors on danse", "What a Wonderful World", "Più bella cosa"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraď diela klasickej hudby podľa roku vzniku alebo premiéry od najstaršieho po najnovšie.", items: ["Štyri ročné obdobia", "Symfónia č. 40 g mol", "Osudová symfónia", "Labutie jazero"], notes: ["1723", "1788", "1808", "1877"], difficulty: 3, fact: "„Štyri ročné obdobia“ vznikli okolo roku 1723, Symfónia č. 40 g mol v roku 1788, „Osudová symfónia“ mala premiéru v roku 1808 a balet „Labutie jazero“ v roku 1877." },
]
