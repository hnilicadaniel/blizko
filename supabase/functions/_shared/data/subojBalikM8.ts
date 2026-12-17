// Hudobný balík Súboja mozgov „M08“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M8_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorý z týchto nástrojov patrí medzi dychové?", options: ["Husle", "Klarinet", "Gitara", "Bubon"], correct: 1, difficulty: 1, fact: "Klarinet je drevený dychový nástroj s jednoduchým plátkom." },
  { type: 'obrazkova', id: 863, options: ["Ed Sheeran", "Adele", "Kanye West", "Bono"] },
  { type: 'hudobna', id: 1347894092, options: ["\"Heroes\"", "Sunny", "The Bitch Is Back", "Ma Baker"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte spevákov podľa roku narodenia od najstaršieho.", items: ["Frank Sinatra", "Johnny Cash", "Bob Dylan", "Bruce Springsteen"], notes: ["Narodil sa v roku 1915.", "Narodil sa v roku 1932.", "Narodil sa v roku 1941.", "Narodil sa v roku 1949."], difficulty: 1, fact: "Bob Dylan získal v roku 2016 Nobelovu cenu za literatúru." },
]

export const SUBOJ_BALIK_M8_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'hudobna', id: 1440761801, options: ["Wind of Change", "Supermassive Black Hole", "Madness", "Black Sabbath"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy Taylor Swift od najstaršieho po najnovší.", items: ["Fearless", "1989", "Folklore", "Midnights"], notes: ["Album vyšiel v roku 2008.", "Album vyšiel v roku 2014.", "Album vyšiel v roku 2020.", "Album vyšiel v roku 2022."], difficulty: 2, fact: "Album 1989 je pomenovaný podľa roku narodenia Taylor Swift." },
  { type: 'hudobna', id: 1443839935, options: ["Ľudia nie sú zlí", "Nebude to ľahké", "Stará dievka", "Žijeme len raz"] },
  { type: 'hudobna', id: 388128266, options: ["Can't Help Falling In Love", "Vivo per lei", "My Way", "She Believes in Me"] },
  { type: 'klasicka-vlastna', question: "Ktorý kľúč sa v klavírnej partitúre zvyčajne používa pre vyššie tóny?", options: ["Basový kľúč", "Husľový kľúč", "Altový kľúč", "Tenorový kľúč"], correct: 1, difficulty: 1, fact: "Husľový kľúč sa používa najmä pre vyššie tóny a označuje aj tón g." },
  { type: 'hudobna', id: 1792667027, options: ["Die with a Smile", "In the Stars", "Seba milovať viac", "Eyes Closed"] },
  { type: 'hudobna', id: 1440783625, options: ["Smells Like Teen Spirit", "She's All I Ever Had", "Girls & Boys", "Look Who's Talking"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte hudobné obdobia v chronologickom poradí od najstaršieho.", items: ["Barok", "Klasicizmus", "Romantizmus", "Impresionizmus"], notes: ["Barok trval približne od roku 1600 do roku 1750.", "Klasicizmus nasledoval v druhej polovici 18. storočia.", "Romantizmus dominoval v 19. storočí.", "Hudobný impresionizmus vznikol koncom 19. storočia."], difficulty: 1, fact: "Za priekopníkov hudobného impresionizmu sa považujú Claude Debussy a Maurice Ravel." },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ zložil kantátu „Carmina Burana“?", options: ["Paul Hindemith", "Kurt Weill", "Carl Orff", "Béla Bartók"], correct: 2, difficulty: 1, fact: "Carmina Burana z roku 1937 zhudobňuje stredoveké básne a otvára ju zbor O Fortuna." },
  { type: 'klasicka-vlastna', question: "Ktorá nórska skupina preslávila pieseň „Take On Me“?", options: ["a-ha", "Roxette", "Ace of Base", "The Cardigans"], correct: 0, difficulty: 1, fact: "Videoklip k piesni Take On Me je známy kreslenou animáciou vytvorenou technikou rotoskopie." },
  // 2. kolo
  { type: 'klasicka-vlastna', question: "Ktorá kapela vydala v roku 1977 album Rumours?", options: ["Fleetwood Mac", "Eagles", "The Doobie Brothers", "Boston"], correct: 0, difficulty: 2, fact: "Na albume Rumours sú hity Go Your Own Way a Dreams." },
  { type: 'hudobna', id: 1440783790, options: ["Something in the Way", "You're Still the One", "Come On Over Baby (All I Want Is You)", "(You Drive Me) Crazy"] },
  { type: 'hudobna', id: 1440816840, options: ["Take a Chance on Me", "One of These Nights", "Money, Money, Money", "Bohemian Rhapsody"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka naspievala pieseň „Woman in Love“?", options: ["Mariah Carey", "Céline Dion", "Whitney Houston", "Barbra Streisand"], correct: 3, difficulty: 1, fact: "Pieseň „Woman in Love“ naspievala Barbra Streisand a napísali ju Barry a Robin Gibbovci zo skupiny Bee Gees." },
  { type: 'obrazkova', id: 615, options: ["Slúchadlá", "Mikrofón", "Klavír", "Trúbka"] },
  { type: 'hudobna', id: 1652669243, options: ["Circle of Life", "Friend Like Me", "You've Got a Friend in Me", "Let It Go"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte skladateľov podľa roku narodenia od najstaršieho.", items: ["Franz Schubert", "Franz Liszt", "Richard Wagner", "Johannes Brahms"], notes: ["Narodil sa v roku 1797.", "Narodil sa v roku 1811.", "Narodil sa v roku 1813.", "Narodil sa v roku 1833."], difficulty: 2, fact: "Wagner sa oženil s Lisztovou dcérou Cosimou." },
  { type: 'klasicka-vlastna', question: "Kto je frontman slovenskej kapely No Name?", options: ["Igor Timko", "Ivan Tásler", "Miro Žbirka", "Vašo Patejdl"], correct: 0, difficulty: 1, fact: "Kapelu No Name založili v Košiciach bratia Timkovci." },
  { type: 'hudobna', id: 1016217388, options: ["Black Magic", "Waffle House", "Right Round", "Paris"] },
  { type: 'hudobna', id: 1440913387, options: ["Don't Go Breaking My Heart", "Stayin' Alive", "One of These Nights", "The Bitch Is Back"] },
  // 3. kolo
  { type: 'hudobna', id: 1725216031, options: ["Okano", "Vivo per lei", "Can't Help Falling In Love", "It's Not Goodbye"] },
  { type: 'hudobna', id: 1645128751, options: ["West End Girls", "Listen to Your Heart", "Rebel Yell", "Didn't We Almost Have It All"] },
  { type: 'obrazkova', id: 1300, options: ["Harry Styles", "Kazeta", "Madonna", "Morgan Freeman"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte slovenské kapely podľa roku ich vzniku od najstaršej.", items: ["Elán", "Team", "Hex", "No Name"], notes: ["Kapela vznikla v roku 1968.", "Kapela vznikla v roku 1980.", "Kapela vznikla v roku 1989.", "Kapela vznikla v roku 1996."], difficulty: 2, fact: "Kapela Team pochádza z Martina a jej frontmanom je Pavol Habera." },
  { type: 'klasicka-vlastna', question: "Ktorú pieseň naspievala Whitney Houston vo filme Osobný strážca?", options: ["My Heart Will Go On", "I Will Always Love You", "Unchained Melody", "Take My Breath Away"], correct: 1, difficulty: 2, fact: "Pieseň pôvodne napísala a naspievala country speváčka Dolly Parton." },
  { type: 'klasicka-vlastna', question: "Ktorý taliansky skladateľ zložil operu Aida?", options: ["Giacomo Puccini", "Giuseppe Verdi", "Gioachino Rossini", "Gaetano Donizetti"], correct: 1, difficulty: 2, fact: "Aida mala premiéru v Káhire v roku 1871." },
  { type: 'klasicka-vlastna', question: "Kto je bubeník kapely Metallica?", options: ["Dave Lombardo", "Nick Menza", "Lars Ulrich", "Charlie Benante"], correct: 2, difficulty: 2, fact: "Lars Ulrich založil Metallicu v roku 1981 spolu s Jamesom Hetfieldom." },
  { type: 'hudobna', id: 1737497080, options: ["Good Luck, Babe!", "Die with a Smile", "Bed Chem", "The Giver"] },
  { type: 'hudobna', id: 1440906513, options: ["Stan", "When You're Gone", "Behold a Lady", "Breakin' Dishes"] },
  { type: 'hudobna', id: 1533306740, options: ["Včielka", "Taká sa mi páči", "Dobrú noc má milá", "Zahučali hory"] },
  // 4. kolo
  { type: 'klasicka-vlastna', question: "Ako sa občianskym menom volá slovenský raper Rytmus?", options: ["Patrik Vrbovský", "Michal Straka", "Daniel Kapitán", "Vladimír Pčolinský"], correct: 0, difficulty: 2, fact: "Rytmus je spoluzakladateľ hiphopovej skupiny Kontrafakt." },
  { type: 'klasicka-vlastna', question: "Kto je frontman britskej kapely Muse?", options: ["Thom Yorke", "Chris Martin", "Matt Bellamy", "Bono"], correct: 2, difficulty: 2, fact: "Matt Bellamy je frontmanom kapely Muse, ktorá vznikla v roku 1994 v anglickom Teignmouthe." },
  { type: 'hudobna', id: 1440492772, options: ["Unchained Melody", "A Whole New World", "You'll Be In My Heart", "Hakuna Matata"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte piesne podľa roku vydania singla od najstaršej.", items: ["Hotel California", "Billie Jean", "Smells Like Teen Spirit", "Shape of You"], notes: ["Singel kapely Eagles vyšiel v roku 1977.", "Singel Michaela Jacksona vyšiel v roku 1983.", "Singel kapely Nirvana vyšiel v roku 1991.", "Singel Eda Sheerana vyšiel v roku 2017."], difficulty: 2, fact: "Smells Like Teen Spirit sa stala hymnou grungeovej generácie." },
  { type: 'obrazkova', id: 878, options: ["Snoop Dogg", "Kazeta", "Justin Bieber", "Bono"] },
  { type: 'hudobna', id: 1442259374, options: ["More Than a Woman", "Rasputin", "No Woman, No Cry", "Take a Chance on Me"] },
  { type: 'klasicka-vlastna', question: "Ktorý skladateľ zložil balet „Romeo a Júlia“?", options: ["Dmitrij Šostakovič", "Aram Chačaturian", "Dmitrij Kabalevskij", "Sergej Prokofiev"], correct: 3, difficulty: 2, fact: "Sergej Prokofiev zložil aj hudobnú rozprávku Peter a vlk." },
  { type: 'hudobna', id: 1380698354, options: ["Anděl", "Šaman", "Pohoda", "U nás na severu"] },
  { type: 'hudobna', id: 1442544683, options: ["Žily", "Ďakujem, že si", "Pomaranče z Kuby", "Kocka"] },
  { type: 'hudobna', id: 1051332672, options: ["Love in the Dark", "Love Runs Out", "Lights", "South of the Border"] },
  // 5. kolo – finále
  { type: 'hudobna', id: 1107334978, options: ["Back for Good", "Quit Playing Games (With My Heart)", "You're Still the One", "...Baby One More Time"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte opery podľa roku ich premiéry od najstaršej.", items: ["Don Giovanni", "Nabucco", "La traviata", "Madama Butterfly"], notes: ["Mozartova opera mala premiéru v roku 1787.", "Verdiho opera mala premiéru v roku 1842.", "Verdiho opera mala premiéru v roku 1853.", "Pucciniho opera mala premiéru v roku 1904."], difficulty: 3, fact: "Don Giovanni mal premiéru v Prahe a Mozart ho osobne dirigoval." },
  { type: 'hudobna', id: 617154363, options: ["Lose Yourself to Dance", "Hate Me", "Love in the Dark", "Happy"] },
  { type: 'obrazkova', id: 660, options: ["Ústna harmonika", "Mikrofón", "Reproduktor", "Kazeta"] },
  { type: 'klasicka-vlastna', question: "V ktorom roku bola založená Slovenská filharmónia?", options: ["1919", "1939", "1949", "1969"], correct: 2, difficulty: 3, fact: "Prvý koncert Slovenskej filharmónie sa konal 27. októbra 1949." },
  { type: 'hudobna', id: 463999430, options: ["Já se vznáším", "Je naprosto nezbytné", "Pohoda", "Pár přátel"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte jazzových hudobníkov podľa roku narodenia od najstaršieho.", items: ["Benny Goodman", "Django Reinhardt", "Billie Holiday", "Ella Fitzgerald"], notes: ["Narodil sa v roku 1909.", "Narodil sa v roku 1910.", "Narodila sa v roku 1915.", "Narodila sa v roku 1917."], difficulty: 3, fact: "Ellu Fitzgerald prezývali „prvá dáma piesne“ a Billie Holiday mala prezývku Lady Day." },
  { type: 'hudobna', id: 1440771494, options: ["Ich will", "Tuesday's Gone", "Madness", "Enter Sandman"] },
  { type: 'klasicka-vlastna', question: "Ktorá opera Jána Levoslava Bellu sa považuje za prvú slovenskú operu?", options: ["Kováč Wieland", "Krútňava", "Svätopluk", "Juro Jánošík"], correct: 0, difficulty: 3, fact: "Kováč Wieland mal premiéru v roku 1926 v Slovenskom národnom divadle." },
  { type: 'klasicka-vlastna', question: "Ktorý jazzový klavirista nahral album „The Köln Concert“?", options: ["Chick Corea", "Herbie Hancock", "Keith Jarrett", "Bill Evans"], correct: 2, difficulty: 3, fact: "The Köln Concert zachytáva improvizovaný sólový klavírny koncert z Kolína nad Rýnom v roku 1975." },
]
