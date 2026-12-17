// Hudobný balík Súboja mozgov „M09“ – kategória hudobné kvízy (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 24 hudobných ukážok, 15 klasických hudobných,
// 4 obrázkové a 7 zoraďovačiek; obtiažnosť 15/25/10.
// Súbor žije len na serveri, lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK_M9_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka-vlastna', question: "Ktorá speváčka naspievala pieseň „Waka Waka (This Time for Africa)“?", options: ["Shakira", "Shania Twain", "Beyoncé", "Jennifer Lopez"], correct: 0, difficulty: 1, fact: "„Waka Waka“ bola oficiálnou piesňou majstrovstiev sveta vo futbale v Južnej Afrike v roku 2010." },
  { type: 'obrazkova', id: 866, options: ["Ariana Grande", "Ed Sheeran", "Adele", "Miley Cyrus"] },
  { type: 'hudobna', id: 1440844700, options: ["You're the One That I Want", "Take My Breath Away", "I See the Light", "Summer Nights"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte piesne podľa roku vydania od najstaršej po najnovšiu.", items: ["Rock Around the Clock", "(I Can't Get No) Satisfaction", "Billie Jean", "Gangnam Style"], notes: ["1954 – Bill Haley & His Comets", "1965 – The Rolling Stones", "1983 – Michael Jackson", "2012 – PSY"], difficulty: 1, fact: "„Gangnam Style“ bolo prvým videom na YouTube, ktoré dosiahlo miliardu pozretí." },
]

export const SUBOJ_BALIK_M9_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka-vlastna', question: "Ktorá speváčka spieva hit „Shake It Off“?", options: ["Selena Gomez", "Taylor Swift", "Miley Cyrus", "Katy Perry"], correct: 1, difficulty: 1, fact: "„Shake It Off“ vyšla v roku 2014 na albume 1989." },
  { type: 'hudobna', id: 1442264443, options: ["Na Ostří Nože", "Každý ráno", "Šrouby a matice", "Je naprosto nezbytné"] },
  { type: 'klasicka-vlastna', question: "Ktorý slovenský spevák spieva pieseň „Kristínka iba spí“?", options: ["Peter Nagy", "Pavol Hammel", "Miro Žbirka", "Vašo Patejdl"], correct: 0, difficulty: 1, fact: "„Kristínka iba spí“ patrí medzi najznámejšie piesne Petra Nagya." },
  { type: 'hudobna', id: 6778928204, options: ["Mi Chico", "TiK ToK", "Birthday", "I'll Be There"] },
  { type: 'hudobna', id: 269573341, options: ["Beat It", "Listen to Your Heart", "Cheri Cheri Lady", "Ballerina Girl"] },
  { type: 'hudobna', id: 504994461, options: ["Y.M.C.A.", "\\\"Heroes\\\"", "Take a Chance on Me", "Voulez-Vous"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka preslávila pieseň „Umbrella“?", options: ["Alicia Keys", "Pink", "Rihanna", "Kelly Clarkson"], correct: 2, difficulty: 1, fact: "„Umbrella“ vyšla v roku 2007 na albume Good Girl Gone Bad a hosťuje v nej Jay-Z." },
  { type: 'hudobna', id: 1440819170, options: ["Dark Horse", "2U", "Thinking About You", "Love Runs Out"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte noty podľa dĺžky trvania od najkratšej po najdlhšiu.", items: ["Šestnástinová nota", "Osminová nota", "Štvrťová nota", "Polová nota"], notes: ["trvá šestnástinu celej noty", "trvá osminu celej noty", "trvá štvrtinu celej noty", "trvá polovicu celej noty"], difficulty: 1, fact: "Každá z týchto nôt trvá dvakrát dlhšie než nota pred ňou." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte slovenské kapely podľa roku založenia od najstaršej po najnovšiu.", items: ["Elán", "Team", "Hex", "Para"], notes: ["založená v roku 1968", "založená v roku 1980", "založená v roku 1989", "založená v roku 1995"], difficulty: 2, fact: "Kapela Elán vznikla v Bratislave, Team v Martine a Hex aj Para v Bratislave." },
  // 2. kolo
  { type: 'hudobna', id: 1680799490, options: ["Cryin'", "Is This Love", "Supermassive Black Hole", "Tuesday's Gone"] },
  { type: 'hudobna', id: 1385853771, options: ["Není Nám Už Sedmnáct", "Vánoce na míru", "Oh L'amour", "Bon soir mademoiselle Paris"] },
  { type: 'klasicka-vlastna', question: "Ktorá metalová kapela nahrala baladu „Nothing Else Matters“?", options: ["Iron Maiden", "Black Sabbath", "AC/DC", "Metallica"], correct: 3, difficulty: 1, fact: "„Nothing Else Matters“ vyšla v roku 1991 na albume Metallica, známom aj ako Black Album." },
  { type: 'obrazkova', id: 862, options: ["Adele", "Paul McCartney", "Rádio", "Jennifer Lopez"] },
  { type: 'hudobna', id: 1533350780, options: ["Ty ja a môj brat (Sklíčka)", "Atlantída", "Ty a tvoja sestra", "Relatívny pokoj"] },
  { type: 'hudobna', id: 1445732931, options: ["Hakuna Matata", "I'll Make a Man Out of You", "What a Feeling", "I Don't Want to Miss a Thing"] },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka spieva pieseň „Levitating“?", options: ["Dua Lipa", "Lizzo", "Billie Eilish", "Camila Cabello"], correct: 0, difficulty: 1, fact: "„Levitating“ pochádza z albumu Future Nostalgia z roku 2020." },
  { type: 'klasicka-vlastna', question: "Kto bol spevákom slovenskej kapely Hex?", options: ["Marián Greksa", "Peter Dudák", "Igor Timko", "Jožo Ráž"], correct: 1, difficulty: 2, fact: "Peter „Ďuďo“ Dudák bol frontmanom kapely Hex až do svojej smrti v roku 2014." },
  { type: 'hudobna', id: 296016893, options: ["Halo", "Goodbye My Lover", "The Real Slim Shady", "Same Mistake"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte albumy speváčky Madonna podľa roku vydania od najstaršieho po najnovší.", items: ["Like a Virgin", "True Blue", "Ray of Light", "Confessions on a Dance Floor"], notes: ["vyšiel v roku 1984", "vyšiel v roku 1986", "vyšiel v roku 1998", "vyšiel v roku 2005"], difficulty: 2, fact: "Album Ray of Light získal štyri ceny Grammy." },
  // 3. kolo
  { type: 'hudobna', id: 1435551062, options: ["The Christmas Song (Merry Christmas to You)", "Je veux", "She Believes in Me", "Senza una donna"] },
  { type: 'hudobna', id: 1138111699, options: ["Taká sa mi páči", "Okolo súče", "Prší, prší", "Anička dušička"] },
  { type: 'obrazkova', id: 616, options: ["Mikrofón", "Gitara", "Saxofón", "Reproduktor"] },
  { type: 'hudobna', id: 1440638151, options: ["How Far I'll Go", "Can You Feel the Love Tonight", "Není nutno", "We Don't Talk About Bruno"] },
  { type: 'klasicka-vlastna', question: "Kto zložil valčík „Na krásnom modrom Dunaji“?", options: ["Johann Strauss mladší", "Franz Lehár", "Johannes Brahms", "Richard Strauss"], correct: 0, difficulty: 2, fact: "Valčík Johanna Straussa mladšieho mal premiéru v roku 1867." },
  { type: 'klasicka-vlastna', question: "Z ktorej krajiny pochádza speváčka Björk?", options: ["Nórsko", "Fínsko", "Dánsko", "Island"], correct: 3, difficulty: 2, fact: "Björk pochádza z Islandu a pred sólovou kariérou spievala v kapele The Sugarcubes." },
  { type: 'klasicka-vlastna', question: "Ktorý hudobník vydal album o Ziggy Stardustovi?", options: ["Elton John", "Lou Reed", "David Bowie", "Iggy Pop"], correct: 2, difficulty: 2, fact: "Album The Rise and Fall of Ziggy Stardust and the Spiders from Mars vyšiel v roku 1972." },
  { type: 'hudobna', id: 858517168, options: ["Photograph", "Believer", "Happy", "Next to Me"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte skladateľov podľa roku narodenia od najstaršieho po najmladšieho.", items: ["Claudio Monteverdi", "Henry Purcell", "Georg Philipp Telemann", "Carl Philipp Emanuel Bach"], notes: ["narodil sa v roku 1567", "narodil sa v roku 1659", "narodil sa v roku 1681", "narodil sa v roku 1714"], difficulty: 2, fact: "Carl Philipp Emanuel Bach bol synom Johanna Sebastiana Bacha." },
  { type: 'hudobna', id: 1544268298, options: ["willow", "Bass Persuades", "Domov", "LUNCH"] },
  // 4. kolo
  { type: 'hudobna', id: 1440666111, options: ["Bring Me to Life", "How You Remind Me", "Somewhere I Belong", "Know Your Enemy"] },
  { type: 'hudobna', id: 1380708109, options: ["Non Stop", "Tramtaryje", "Šrouby a matice", "Vánoce na míru"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte víťazné piesne Eurovízie podľa roku víťazstva od najstaršej po najnovšiu.", items: ["Waterloo", "Making Your Mind Up", "Ne partez pas sans moi", "Euphoria"], notes: ["vyhrala v roku 1974", "vyhrala v roku 1981", "vyhrala v roku 1988", "vyhrala v roku 2012"], difficulty: 2, fact: "Pieseň „Ne partez pas sans moi“ spievala Céline Dion za Švajčiarsko." },
  { type: 'klasicka-vlastna', question: "Ktorá speváčka vydala album Back to Black?", options: ["Duffy", "Amy Winehouse", "Lily Allen", "Florence Welch"], correct: 1, difficulty: 2, fact: "Album Back to Black vyšiel v roku 2006 a obsahuje hit „Rehab“." },
  { type: 'hudobna', id: 322693064, options: ["Sweet Dreams (Are Made of This)", "I Wanna Dance with Somebody (Who Loves Me)", "Heaven Can Wait", "Dance with Me"] },
  { type: 'obrazkova', id: 877, options: ["Kanye West", "Robbie Williams", "Rihanna", "Kazeta"] },
  { type: 'hudobna', id: 1308543489, options: ["Come On Over Baby (All I Want Is You)", "Pour que tu m’aimes encore", "All That She Wants", "Look Who's Talking"] },
  { type: 'hudobna', id: 304572809, options: ["Right Round", "Marvin Gaye", "Ain't My Fault", "Want to Want Me"] },
  { type: 'klasicka-vlastna', question: "Kto je frontmanom slovenskej kapely IMT Smile?", options: ["Martin Višňovský", "Tomáš Sloboda", "Ivan Tásler", "Peter Lipa"], correct: 2, difficulty: 2, fact: "Ivan Tásler je spevák, gitarista a hlavný autor piesní kapely IMT Smile." },
  { type: 'klasicka-vlastna', question: "Kto zložil skladbu „Rhapsody in Blue“?", options: ["Aaron Copland", "Leonard Bernstein", "Duke Ellington", "George Gershwin"], correct: 3, difficulty: 2, fact: "Gershwinova „Rhapsody in Blue“ mala premiéru v roku 1924 a spája jazz s klasickou hudbou." },
  // 5. kolo – finále
  { type: 'hudobna', id: 1386962875, options: ["Saxana", "Never Ending Story", "Summer Nights", "Shallow"] },
  { type: 'hudobna', id: 186065422, options: ["The River", "Purple Rain", "Listen to Your Heart", "Dance with Me"] },
  { type: 'klasicka-vlastna', question: "Ktorá skladateľka a klaviristka bola manželkou Roberta Schumanna?", options: ["Clara Schumannová", "Fanny Henselová", "Alma Mahlerová", "Cosima Wagnerová"], correct: 0, difficulty: 3, fact: "Clara Schumannová, rodená Wiecková, patrila k najvýznamnejším klaviristkám 19. storočia." },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte opery podľa roku premiéry od najstaršej po najnovšiu.", items: ["Orfeo", "Dido a Aeneas", "Figarova svadba", "Tristan a Isolda"], notes: ["premiéra v roku 1607", "premiéra okolo roku 1689", "premiéra v roku 1786", "premiéra v roku 1865"], difficulty: 3, fact: "Monteverdiho Orfeo patrí medzi najstaršie opery, ktoré sa dodnes pravidelne uvádzajú." },
  { type: 'hudobna', id: 315611301, options: ["Know Your Enemy", "Fix You", "When You're Gone", "How You Remind Me"] },
  { type: 'zoradovacka-vlastna', prompt: "Zoraďte jazzových hudobníkov podľa roku narodenia od najstaršieho po najmladšieho.", items: ["Duke Ellington", "Louis Armstrong", "Charlie Parker", "John Coltrane"], notes: ["narodil sa v roku 1899", "narodil sa v roku 1901", "narodil sa v roku 1920", "narodil sa v roku 1926"], difficulty: 3, fact: "Charlie Parker bol jedným zo zakladateľov jazzového štýlu bebop." },
  { type: 'klasicka-vlastna', question: "Ktorý slovenský spevák dosiahol najlepšie umiestnenie Slovenska vo finále Eurovízie?", options: ["Kamil Mikulčík", "Max Jason Mai", "Marcel Palonder", "Maťo Ďurinda"], correct: 2, difficulty: 3, fact: "Marcel Palonder skončil v roku 1996 s piesňou „Kým nás máš“ na 18. mieste, čo je najlepšie slovenské umiestnenie vo finále Eurovízie." },
  { type: 'klasicka-vlastna', question: "Ktorý americký skladateľ napísal dielo Music for 18 Musicians?", options: ["Philip Glass", "Steve Reich", "John Cage", "Terry Riley"], correct: 1, difficulty: 3, fact: "Steve Reich je jedným z priekopníkov hudobného minimalizmu a Music for 18 Musicians dokončil v roku 1976." },
  { type: 'obrazkova', id: 722, options: ["Kazeta", "Kontrabas", "Saxofón", "Husle"] },
  { type: 'hudobna', id: 1440811245, options: ["The Man Comes Around", "99 Luftballons", "E Ritorno Da Te", "Think"] },
]
