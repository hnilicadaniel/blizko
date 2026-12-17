// Všeobecný balík Súboja mozgov „16“ (17. 12. 2026).
// Pevný, ručne skontrolovaný set: 4 cvičné + 5 kôl × 10 otázok.
// Hlavné otázky: 30 klasických, 8 obrázkových, 5 hudobných,
// 7 vlastných zoraďovačiek; obtiažnosť 15 ľahkých / 25 stredných /
// 10 ťažkých. Rozloženie kôl ako v balíku 02. Témy ani správne
// odpovede sa neopakujú vnútri balíka ani voči balíkom 01–10,
// F01–F10 a M01–M10. Bez slovenskej a vianočnej tematiky.
// Pri obrázkových a hudobných otázkach sú pevné aj nesprávne
// možnosti, aby sa balík nemenil. Súbor žije len na serveri,
// lebo poradie prezrádza odpovede.
import type { SubojBalikPolozka } from './subojBalik1.ts'

export const SUBOJ_BALIK16_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 323 },
  { type: 'obrazkova', id: 52, options: ['Veľryba modrá', 'Chobotnica', 'Medúza', 'Delfín skákavý'] },
  { type: 'hudobna', id: 1580754241, options: ['Dobrý kafe', 'Děkuju Ti', 'Na Ostří Nože', 'Pohoda'] },
  { type: 'zoradovacka-vlastna', category: "Jedlo", prompt: "Zoraď ovocie od najľahšieho po najťažšie podľa typickej hmotnosti", items: ["Čučoriedka","Jahoda","Jablko","Dyňa červená"], notes: ["približne 1 g","približne 15 g","približne 180 g","približne 5 kg"], difficulty: 1, fact: "Dyňa červená je z botanického hľadiska bobuľa, hoci môže vážiť niekoľko kilogramov." },
]

export const SUBOJ_BALIK16_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 763 },
  { type: 'obrazkova', id: 855, options: ['Sylvester Stallone', 'Harry Styles', 'Tom Hanks', 'Al Pacino'] },
  { type: 'klasicka', id: 962 },
  { type: 'hudobna', id: 553356946, options: ['Rasputin', 'Ma Baker', 'Sunny', '"Heroes"'] },
  { type: 'klasicka', id: 169 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď hlavné mestá od najbližšieho po najvzdialenejšie od Paríža vzdušnou čiarou", items: ["Brusel","Londýn","Berlín","Rím"], notes: ["približne 264 km","približne 343 km","približne 878 km","približne 1 105 km"], difficulty: 2, fact: "Londýn je od Paríža vzdušnou čiarou bližšie než Berlín aj Rím." },
  { type: 'klasicka', id: 358 },
  { type: 'obrazkova', id: 37, options: ['Šimpanz', 'Orangutan', 'Gorila', 'Lemur kata'] },
  { type: 'klasicka', id: 96 },
  { type: 'klasicka', id: 20 },
  // 2. kolo
  { type: 'klasicka', id: 924 },
  { type: 'obrazkova', id: 432, options: ['Socha slobody', 'Schönbrunn', 'Opera v Sydney', 'Louvre'] },
  { type: 'klasicka', id: 1005 },
  { type: 'hudobna', id: 217633978, options: ['Don\'t Be Cruel', 'Can\'t Help Falling In Love', 'Jailhouse Rock', 'Suspicious Minds'] },
  { type: 'klasicka', id: 915 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď európske jazerá od najmenšieho po najväčšie podľa rozlohy", items: ["Ženevské jazero","Balaton","Vänern","Ladožské jazero"], notes: ["580 km²","594 km²","5 650 km²","17 700 km²"], difficulty: 2, fact: "Ladožské jazero v Rusku je najväčším jazerom Európy." },
  { type: 'klasicka', id: 362 },
  { type: 'obrazkova', id: 989, options: ['Thomas Alva Edison', 'Nikola Tesla', 'Isaac Newton', 'Walt Disney'] },
  { type: 'klasicka', id: 107 },
  { type: 'klasicka', id: 674 },
  // 3. kolo
  { type: 'klasicka', id: 172 },
  { type: 'obrazkova', id: 353, options: ['Piña colada', 'Prosecco', 'Koňak', 'Margarita'] },
  { type: 'klasicka', id: 752 },
  { type: 'hudobna', id: 1161504043, options: ['That\'s What I Like', 'Locked Out of Heaven', 'Versace on the Floor', 'Happy'] },
  { type: 'klasicka', id: 150 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď japonské ostrovy od najmenšieho po najväčší podľa rozlohy", items: ["Šikoku","Kjúšú","Hokkaidó","Honšú"], notes: ["18 800 km²","36 782 km²","83 424 km²","227 960 km²"], difficulty: 2, fact: "Na ostrove Honšú leží Tokio aj hora Fudži." },
  { type: 'klasicka', id: 622 },
  { type: 'klasicka', id: 156 },
  { type: 'klasicka', id: 882 },
  { type: 'klasicka', id: 996 },
  // 4. kolo
  { type: 'klasicka', id: 514 },
  { type: 'obrazkova', id: 110, options: ['Straka čiernozobá', 'Kivi', 'Orol bielohlavý', 'Emu hnedý'] },
  { type: 'klasicka', id: 301 },
  { type: 'hudobna', id: 1440745782, options: ['Paint It, Black', 'You Can\'t Always Get What You Want', 'Anybody Seen My Baby?', 'Fear of the Dark'] },
  { type: 'klasicka', id: 691 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď vedcov od najskôr narodeného po najneskôr narodeného", items: ["Galileo Galilei","Isaac Newton","Charles Darwin","Marie Curieová"], notes: ["narodený 1564","narodený 1643","narodený 1809","narodená 1867"], difficulty: 3, fact: "Marie Curieová získala Nobelovu cenu v dvoch rôznych vedných odboroch." },
  { type: 'klasicka', id: 298 },
  { type: 'obrazkova', id: 553, options: ['Kláštor Paro Taktsang', 'Bagan', 'Veľká mešita šejka Zayeda', 'Palác Gyeongbokgung'] },
  { type: 'klasicka', id: 837 },
  { type: 'klasicka', id: 743 },
  // 5. kolo – finále
  { type: 'klasicka', id: 33 },
  { type: 'obrazkova', id: 740, options: ['Periskop', 'Astroláb', 'Krosná', 'Hrnčiarsky kruh'] },
  { type: 'klasicka', id: 825 },
  { type: 'hudobna', id: 665416551, options: ['Stripped', 'Never Let Me Down Again', 'Thriller', 'Listen to Your Heart'] },
  { type: 'klasicka', id: 392 },
  { type: 'zoradovacka-vlastna', category: "Príroda", prompt: "Zoraď zvieratá od najkratšej po najdlhšiu typickú dĺžku života", items: ["Králik domáci","Mačka domáca","Kôň domáci","Papagáj ara"], notes: ["približne 9 rokov","približne 15 rokov","približne 28 rokov","približne 50 rokov"], difficulty: 1, fact: "Veľké papagáje ara sa môžu dožiť aj päťdesiatich rokov." },
  { type: 'klasicka', id: 79 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď africké štáty od najmenej ľudnatého po najľudnatejší", items: ["Keňa","Egypt","Etiópia","Nigéria"], notes: ["približne 57 mil. obyvateľov","približne 116 mil. obyvateľov","približne 129 mil. obyvateľov","približne 232 mil. obyvateľov"], difficulty: 2, fact: "Nigéria je najľudnatejším štátom Afriky." },
  { type: 'klasicka', id: 647 },
  { type: 'zoradovacka-vlastna', category: "Všeobecné", prompt: "Zoraď jednotky dĺžky od najkratšej po najdlhšiu", items: ["Palec","Stopa","Yard","Míľa"], notes: ["2,54 cm","30,48 cm","91,44 cm","1 609 m"], difficulty: 2, fact: "Jedna míľa má 1 760 yardov." },
]
