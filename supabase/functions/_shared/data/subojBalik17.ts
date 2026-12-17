// Všeobecný balík Súboja mozgov „17“ (17. 12. 2026).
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

export const SUBOJ_BALIK17_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 919 },
  { type: 'obrazkova', id: 1009, options: ['Krištof Kolumbus', 'Neil Armstrong', 'Jurij Gagarin', 'Marco Polo'] },
  { type: 'hudobna', id: 1076060806, options: ['In the Air Tonight', 'You\'ll Be In My Heart', 'Against All Odds (Take a Look at Me Now)', 'Cheri Cheri Lady'] },
  { type: 'zoradovacka-vlastna', category: "Doprava", prompt: "Zoraď spôsoby dopravy od najpomalšieho po najrýchlejší podľa bežnej rýchlosti", items: ["Chôdza","Bicykel","Osobný vlak","Dopravné lietadlo"], notes: ["približne 5 km/h","približne 20 km/h","približne 120 km/h","približne 900 km/h"], difficulty: 1, fact: "Dopravné lietadlá letia vo výške okolo 10 kilometrov rýchlosťou približne 900 km/h." },
]

export const SUBOJ_BALIK17_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 619 },
  { type: 'obrazkova', id: 733, options: ['Šarkan', 'Plyšový medvedík', 'Darček', 'Hracie karty'] },
  { type: 'klasicka', id: 289 },
  { type: 'hudobna', id: 1440618281, options: ['Let It Go', 'A Whole New World', '(I\'ve Had) The Time of My Life', 'Shallow'] },
  { type: 'klasicka', id: 416 },
  { type: 'zoradovacka-vlastna', category: "Vesmír", prompt: "Zoraď planéty od najkratšieho po najdlhší deň podľa doby rotácie", items: ["Jupiter","Saturn","Neptún","Urán"], notes: ["deň trvá približne 10 hodín","deň trvá približne 11 hodín","deň trvá približne 16 hodín","deň trvá približne 17 hodín"], difficulty: 2, fact: "Jupiter má najkratší deň zo všetkých planét slnečnej sústavy." },
  { type: 'klasicka', id: 19 },
  { type: 'obrazkova', id: 260, options: ['Steak', 'Klobása', 'Saláma', 'Šunka'] },
  { type: 'klasicka', id: 441 },
  { type: 'klasicka', id: 873 },
  // 2. kolo
  { type: 'klasicka', id: 31 },
  { type: 'obrazkova', id: 691, options: ['Veterná turbína', 'Pneumatika', 'Rebrík', 'Baterka'] },
  { type: 'klasicka', id: 570 },
  { type: 'hudobna', id: 1440827162, options: ['Take Me to Church', 'Happy', 'Rolling in the Deep', 'Summer'] },
  { type: 'klasicka', id: 98 },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď ľudské kosti od najkratšej po najdlhšiu", items: ["Strmienok","Kľúčna kosť","Ramenná kosť","Stehenná kosť"], notes: ["približne 3 mm","približne 15 cm","približne 30 cm","približne 48 cm"], difficulty: 2, fact: "Strmienok v uchu je najmenšou kosťou ľudského tela." },
  { type: 'klasicka', id: 243 },
  { type: 'obrazkova', id: 283, options: ['Citrón', 'Broskyňa', 'Limetka', 'Kiwi'] },
  { type: 'klasicka', id: 429 },
  { type: 'klasicka', id: 191 },
  // 3. kolo
  { type: 'klasicka', id: 512 },
  { type: 'obrazkova', id: 584, options: ['Veže Petronas', 'Zakázané mesto', 'Westminsterský palác', 'La Rambla'] },
  { type: 'klasicka', id: 888 },
  { type: 'hudobna', id: 1440773907, options: ['I Gotta Feeling', 'Without Me', 'Viva La Vida', 'Holiday'] },
  { type: 'klasicka', id: 787 },
  { type: 'zoradovacka-vlastna', category: "Vesmír", prompt: "Zoraď objekty od najbližšieho po najvzdialenejší od Zeme", items: ["Mesiac","Slnko","Proxima Centauri","Stred Mliečnej cesty"], notes: ["približne 384 000 km","približne 150 mil. km","približne 4,2 svetelného roka","približne 26 000 svetelných rokov"], difficulty: 2, fact: "Stred našej galaxie je od Zeme vzdialený približne 26 000 svetelných rokov." },
  { type: 'klasicka', id: 335 },
  { type: 'klasicka', id: 839 },
  { type: 'klasicka', id: 912 },
  { type: 'klasicka', id: 843 },
  // 4. kolo
  { type: 'klasicka', id: 608 },
  { type: 'obrazkova', id: 1121, options: ['Saddám Husajn', 'Ľudovít XIV.', 'Che Guevara', 'Kráľovná Viktória'] },
  { type: 'klasicka', id: 981 },
  { type: 'hudobna', id: 690517209, options: ['La vie en rose', 'My Way', 'Vivo per lei', 'I Got You (I Feel Good)'] },
  { type: 'klasicka', id: 628 },
  { type: 'zoradovacka-vlastna', category: "História", prompt: "Zoraď filozofov od najskôr narodeného po najneskôr narodeného", items: ["Konfucius","Sokrates","Platón","Aristoteles"], notes: ["narodený približne 551 pred n. l.","narodený približne 470 pred n. l.","narodený približne 428 pred n. l.","narodený 384 pred n. l."], difficulty: 3, fact: "Platón bol žiakom Sokrata a Aristoteles zasa žiakom Platóna." },
  { type: 'klasicka', id: 878 },
  { type: 'obrazkova', id: 102, options: ['Mravenčiar veľký', 'Ksukol', 'Nutria riečna', 'Luskúň'] },
  { type: 'klasicka', id: 152 },
  { type: 'klasicka', id: 660 },
  // 5. kolo – finále
  { type: 'klasicka', id: 90 },
  { type: 'obrazkova', id: 757, options: ['Krosná', 'Hrnčiarsky kruh', 'Periskop', 'Kolovrat'] },
  { type: 'klasicka', id: 399 },
  { type: 'hudobna', id: 1006930300, options: ['Moje Malá Premiéra', 'Jednu malou chvíli', 'Srdce nehasnou', 'Chci zas v tobě spát'] },
  { type: 'klasicka', id: 401 },
  { type: 'zoradovacka-vlastna', category: "História", prompt: "Zoraď udalosti od najstaršej po najnovšiu", items: ["Plavba Krištofa Kolumba do Ameriky","Začiatok prvej svetovej vojny","Koniec druhej svetovej vojny","Pristátie človeka na Mesiaci"], notes: ["1492","1914","1945","1969"], difficulty: 1, fact: "Medzi koncom druhej svetovej vojny a pristátím na Mesiaci uplynulo len 24 rokov." },
  { type: 'klasicka', id: 597 },
  { type: 'zoradovacka-vlastna', category: "Vesmír", prompt: "Zoraď planéty od najnižšej po najvyššiu priemernú teplotu povrchu", items: ["Neptún","Urán","Mars","Venuša"], notes: ["približne −200 °C","približne −195 °C","približne −65 °C","približne 464 °C"], difficulty: 2, fact: "Venuša je najhorúcejšou planétou slnečnej sústavy pre svoj hustý skleníkový efekt." },
  { type: 'klasicka', id: 740 },
  { type: 'zoradovacka-vlastna', category: "Všeobecné", prompt: "Zoraď jednotky hmotnosti od najľahšej po najťažšiu", items: ["Gram","Unca","Libra","Kilogram"], notes: ["1 g","približne 28 g","približne 454 g","1 000 g"], difficulty: 2, fact: "Jedna libra má šestnásť uncí." },
]
