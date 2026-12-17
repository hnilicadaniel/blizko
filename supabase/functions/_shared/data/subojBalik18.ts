// Všeobecný balík Súboja mozgov „18“ (17. 12. 2026).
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

export const SUBOJ_BALIK18_PRACTICE: SubojBalikPolozka[] = [
  { type: 'klasicka', id: 761 },
  { type: 'obrazkova', id: 595, options: ['Raketa', 'Traktor', 'Električka', 'Taxi'] },
  { type: 'hudobna', id: 83445997, options: ['Like a Prayer', 'Like a Virgin', 'Express Yourself', 'Never Let Me Down Again'] },
  { type: 'zoradovacka-vlastna', category: "Veda", prompt: "Zoraď farby dúhy od vonkajšieho okraja po vnútorný", items: ["Červená","Oranžová","Žltá","Zelená"], notes: ["1. farba dúhy","2. farba dúhy","3. farba dúhy","4. farba dúhy"], difficulty: 1, fact: "Dúha má sedem farieb a červená je vždy na jej vonkajšom okraji." },
]

export const SUBOJ_BALIK18_QUESTIONS: SubojBalikPolozka[] = [
  // 1. kolo
  { type: 'klasicka', id: 853 },
  { type: 'obrazkova', id: 455, options: ['Veľká pyramída v Gíze', 'Katedrála Notre-Dame', 'Tádž Mahal', 'Bazilika svätého Petra'] },
  { type: 'klasicka', id: 29 },
  { type: 'hudobna', id: 1473319246, options: ['It\'s All Coming Back to Me Now', 'My Heart Will Go On', 'Pour que tu m’aimes encore', 'Genie in a Bottle'] },
  { type: 'klasicka', id: 961 },
  { type: 'zoradovacka-vlastna', category: "Šport", prompt: "Zoraď tenisové grandslamové turnaje od najstaršieho po najnovší podľa vzniku", items: ["Wimbledon","US Open","Roland Garros","Australian Open"], notes: ["vznik 1877","vznik 1881","vznik 1891","vznik 1905"], difficulty: 2, fact: "Wimbledon je najstarším tenisovým turnajom sveta a hrá sa na tráve." },
  { type: 'klasicka', id: 605 },
  { type: 'obrazkova', id: 1060, options: ['Pelé', 'Muhammad Ali', 'Diego Maradona', 'Ayrton Senna'] },
  { type: 'klasicka', id: 21 },
  { type: 'klasicka', id: 396 },
  // 2. kolo
  { type: 'klasicka', id: 767 },
  { type: 'obrazkova', id: 693, options: ['Bager', 'Auto', 'Autobus', 'Vlak'] },
  { type: 'klasicka', id: 815 },
  { type: 'hudobna', id: 1164757333, options: ['Footloose', 'Danger Zone', 'Can You Feel the Love Tonight', 'My Heart Will Go On'] },
  { type: 'klasicka', id: 305 },
  { type: 'zoradovacka-vlastna', category: "Šport", prompt: "Zoraď bežecké vzdialenosti od najkratšej po najdlhšiu", items: ["Beh na 5 km","Beh na 10 km","Polmaratón","Maratón"], notes: ["5 km","10 km","21,1 km","42,2 km"], difficulty: 2, fact: "Maratón meria presne 42,195 kilometra." },
  { type: 'klasicka', id: 988 },
  { type: 'obrazkova', id: 1109, options: ['Bruce Lee', 'Charlie Chaplin', 'Sean Connery', 'Marilyn Monroe'] },
  { type: 'klasicka', id: 333 },
  { type: 'klasicka', id: 547 },
  // 3. kolo
  { type: 'klasicka', id: 890 },
  { type: 'obrazkova', id: 1107, options: ['Clint Eastwood', 'Sophia Lorenová', 'Brigitte Bardotová', 'Hugh Grant'] },
  { type: 'klasicka', id: 569 },
  { type: 'hudobna', id: 6781027640, options: ['Killer Queen', 'Bohemian Rhapsody', 'Love of My Life', 'Smoke on the Water'] },
  { type: 'klasicka', id: 300 },
  { type: 'zoradovacka-vlastna', category: "História", prompt: "Zoraď francúzskych panovníkov od najskôr nastúpeného po najneskôr nastúpeného", items: ["Ľudovít XIV.","Ľudovít XVI.","Napoleon Bonaparte","Napoleon III."], notes: ["nastúpil 1643","nastúpil 1774","cisárom od 1804","cisárom od 1852"], difficulty: 2, fact: "Ľudovít XIV. vládol 72 rokov, najdlhšie zo všetkých európskych panovníkov." },
  { type: 'klasicka', id: 360 },
  { type: 'klasicka', id: 696 },
  { type: 'klasicka', id: 375 },
  { type: 'klasicka', id: 846 },
  // 4. kolo
  { type: 'klasicka', id: 206 },
  { type: 'obrazkova', id: 271, options: ['Cibuľová polievka', 'Boršč', 'Tom yum', 'Minestrone'] },
  { type: 'klasicka', id: 303 },
  { type: 'hudobna', id: 42016266, options: ['It\'s Not Goodbye', 'E Ritorno Da Te', 'My Way', 'Can\'t Help Falling In Love'] },
  { type: 'klasicka', id: 65 },
  { type: 'zoradovacka-vlastna', category: "Jazyky", prompt: "Zoraď jazyky od najmenšieho po najväčší počet rodených hovoriacich", items: ["Francúzština","Japončina","Ruština","Španielčina"], notes: ["približne 80 mil.","približne 125 mil.","približne 150 mil.","približne 500 mil."], difficulty: 3, fact: "Španielčina je po mandarínskej čínštine druhým najrozšírenejším materinským jazykom sveta." },
  { type: 'klasicka', id: 439 },
  { type: 'obrazkova', id: 537, options: ['Horseshoe Bend', 'Torres del Paine', 'Sossusvlei', 'Lofoty'] },
  { type: 'klasicka', id: 22 },
  { type: 'klasicka', id: 914 },
  // 5. kolo – finále
  { type: 'klasicka', id: 217 },
  { type: 'obrazkova', id: 176, options: ['Lamantín', 'Dugong', 'Narval', 'Beluga'] },
  { type: 'klasicka', id: 949 },
  { type: 'hudobna', id: 1787366359, options: ['Omluva', 'Pohoda', 'Je naprosto nezbytné', 'Jednu malou chvíli'] },
  { type: 'klasicka', id: 633 },
  { type: 'zoradovacka-vlastna', category: "Geografia", prompt: "Zoraď kontinenty od najmenej ľudnatého po najľudnatejší", items: ["Antarktída","Oceánia","Severná Amerika","Ázia"], notes: ["bez trvalých obyvateľov","približne 45 mil. obyvateľov","približne 600 mil. obyvateľov","približne 4,8 mld. obyvateľov"], difficulty: 1, fact: "V Ázii žije viac než polovica všetkých ľudí na Zemi." },
  { type: 'klasicka', id: 595 },
  { type: 'zoradovacka-vlastna', category: "História", prompt: "Zoraď revolúcie od najstaršej po najnovšiu", items: ["Americká revolúcia","Francúzska revolúcia","Októbrová revolúcia v Rusku","Iránska revolúcia"], notes: ["1776","1789","1917","1979"], difficulty: 2, fact: "Francúzska revolúcia sa začala dobytím Bastily v roku 1789." },
  { type: 'klasicka', id: 285 },
  { type: 'zoradovacka-vlastna', category: "Všeobecné", prompt: "Zoraď formáty papiera od najmenšieho po najväčší podľa plochy", items: ["A5","A4","A3","A2"], notes: ["148 × 210 mm","210 × 297 mm","297 × 420 mm","420 × 594 mm"], difficulty: 2, fact: "Každý formát radu A má dvojnásobnú plochu oproti nasledujúcemu menšiemu." },
]
