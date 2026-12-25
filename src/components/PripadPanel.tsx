import { useEffect, useMemo, useRef, useState } from 'react'
import './pripad.css'
import { PRIPAD_CASES_11_50, PRIPAD_EXTRA_11_50 } from './pripadCasesExtra'
import { bodWord, skPlural } from '../lib/sk'

/** Prípad večera (20. 12. 2026) — detektívna kooperatívna hra podľa
 *  zaklikanej brožúry brozura-pripad-vecera (50 rozhodnutí).
 *  1–10 hráčov pri jednom telefóne (aj sólo), dôkazy rozdelené medzi
 *  hráčov, ale každý môže nahliadnuť. Dlaždica je zablokovaná ako
 *  Už čoskoro; v test režime (?test=1) sa dá hrať, štatistiky sa nehýbu.
 *  Bez QR, bez rodinného režimu, bez ukladania rozohraného prípadu,
 *  bez kapitol. TV neskôr. */

type CaseDef = {
  title: string
  intro: string
  suspects: string[]
  culprit: number
  method: string
  methods: string[]
  motive: string
  motives: string[]
  place: string
  places: string[]
  time: string
  times: string[]
  evidence: { icon: string; kind: string; text: string }[]
  statements: string[]
  reveal: string
  premium?: boolean
}

const ev = (icon: string, kind: string, text: string) => ({ icon, kind, text })

const PRIPAD_CASES_BASE: CaseDef[] = [
  {
    title: 'Zmiznutý poklad krčmy',
    intro: 'Z trezoru v krčme zmizla obálka s tržbou z celého týždňa. Trezor nie je poškodený a kľúč mali len štyria ľudia.',
    suspects: ['Fero – čašník', 'Zuzka – kuchárka', 'Peťo – údržbár', 'Milan – štamgast'],
    culprit: 2,
    method: 'Odomkol trezor náhradným kľúčom',
    methods: ['Odomkol trezor náhradným kľúčom', 'Vypáčil trezor páčidlom', 'Ukradol obálku z baru', 'Vymenil obálku za prázdnu'],
    motive: 'Dlh z hazardných hier',
    motives: ['Dlh z hazardných hier', 'Pomsta majiteľovi', 'Chcel zaplatiť dovolenku', 'Žiarlivosť na kolegu'],
    place: 'Kancelária za barom',
    places: ['Kancelária za barom', 'Kuchyňa', 'Sklad sudov', 'Terasa'],
    time: '23:40',
    times: ['21:15', '22:30', '23:40', '00:20'],
    evidence: [
      ev('📸', 'Fotografia', 'Na fotke z oslavy je v pozadí otvorená kancelária. Na vešiaku visí len pracovná bunda údržbára.'),
      ev('🖐️', 'Odtlačok', 'Na trezore je čerstvý odtlačok palca s jazvou. Zuzka aj Fero majú ruky bez jaziev.'),
      ev('💬', 'Správy', 'Správa z neznámeho čísla: „Do piatku vráť, čo dlhuješ, inak bude zle.“ Prišla jednému zo zamestnancov.'),
      ev('🎥', 'Kamera', 'Kamera nad barom o 23:40 zachytila tieň muža s náradím smerujúceho do kancelárie.'),
      ev('🧪', 'Laboratórium', 'Na zámke trezoru našli kovový prach z čerstvo vybrúseného kľúča.'),
      ev('🗺️', 'Mapa', 'Plán krčmy: do kancelárie sa dá dostať len cez bar alebo zadné dvere zo skladu. Zadné dvere boli zamknuté zvnútra.'),
      ev('📄', 'Dokument', 'Zoznam kľúčov: náhradný kľúč od trezoru si pred týždňom požičal údržbár na „kontrolu zámky“.'),
      ev('⏱️', 'Časová os', '22:30 záverečná · 23:10 Fero odchádza · 23:40 kamera · 00:05 Zuzka zamyká kuchyňu.'),
    ],
    statements: [
      'Fero: „O 23:10 som odišiel domov, to potvrdí aj taxikár.“',
      'Zuzka: „Celý večer som bola v kuchyni, kanceláriu som ani nevidela.“',
      'Peťo: „Po záverečnej som šiel hneď domov, v krčme som už nebol.“',
      'Milan: „Sedel som pri bare do záverečnej a potom som šiel pešo domov.“',
    ],
    reveal: 'Peťo si dal vybrúsiť náhradný kľúč, keď si ho požičal na kontrolu zámky. O 23:40 sa vrátil zadnými dverami, odomkol trezor a obálkou chcel splatiť dlh z hazardu.',
  },
  {
    title: 'Sabotovaný jukebox',
    intro: 'Pred veľkým koncertným večerom niekto prestrihol káble jukeboxu a ukradol z neho pokladničku s mincami.',
    suspects: ['Nina – speváčka', 'Oto – zvukár', 'Rado – majiteľ', 'Ema – barmanka'],
    culprit: 1,
    method: 'Prestrihol káble a otvoril pokladničku servisným kľúčom',
    methods: ['Prestrihol káble a otvoril pokladničku servisným kľúčom', 'Rozbil sklo jukeboxu', 'Odpojil jukebox zo zásuvky', 'Vymenil pokladničku'],
    motive: 'Chcel, aby koncert zrušili',
    motives: ['Chcel, aby koncert zrušili', 'Potreboval mince na automat', 'Pomsta speváčke', 'Nehoda pri upratovaní'],
    place: 'Pódium pri jukeboxe',
    places: ['Pódium pri jukeboxe', 'Bar', 'Šatňa', 'Sklad'],
    time: '18:05',
    times: ['16:40', '17:20', '18:05', '19:30'],
    evidence: [
      ev('📸', 'Fotografia', 'Fotka pódia z 18:00: pri jukeboxe stojí kufrík s náradím zvukára.'),
      ev('🖐️', 'Odtlačok', 'Na pokladničke sú odtlačky v rukaviciach, len jeden holý odtlačok na servisnom zámke.'),
      ev('💬', 'Správy', 'Oto písal kamarátovi: „Dnes ten koncert proste nebude, uvidíš.“'),
      ev('🎥', 'Kamera', 'Kamera o 18:05 ukazuje postavu pri jukeboxe, tvár zakrýva šiltovka.'),
      ev('🧪', 'Laboratórium', 'Káble boli prestrihnuté štikacími kliešťami, aké používajú zvukári.'),
      ev('🗺️', 'Mapa', 'Pódium je vidieť len z baru. Ema bola celý čas za barom a nikoho cudzieho nevidela.'),
      ev('📄', 'Dokument', 'Servisný kľúč od jukeboxu má len majiteľ a zvukár. Majiteľ bol v tom čase na úrade.'),
      ev('⏱️', 'Časová os', '16:40 skúška · 17:20 Nina odchádza · 18:05 kamera · 19:30 koncert.'),
    ],
    statements: [
      'Nina: „Po skúške som odišla, vrátila som sa až na koncert.“',
      'Oto: „Jukeboxu som sa ani nedotkol, riešil som len mikrofóny.“',
      'Rado: „Bol som na úrade, mám potvrdenie s časom.“',
      'Ema: „Za barom som bola celý čas, na pódium išiel len jeden človek z personálu.“',
    ],
    reveal: 'Oto prestrihol káble a servisným kľúčom vybral mince, aby koncert vyzeral ako sabotáž a zrušili ho. Bál sa, že Nina odhalí jeho chyby v ozvučení.',
  },
  {
    title: 'Falošný lístok do tomboly',
    intro: 'Hlavnú cenu tomboly – sud piva – si prišiel vyzdvihnúť človek s lístkom, ktorý nikdy nebol predaný.',
    suspects: ['Igor – organizátor', 'Lena – predavačka lístkov', 'Tomáš – výherca', 'Vera – účtovníčka'],
    culprit: 1,
    method: 'Vytlačila si vlastný lístok s výherným číslom',
    methods: ['Vytlačila si vlastný lístok s výherným číslom', 'Ukradla výherný lístok', 'Prepísala číslo na lístku', 'Podplatila organizátora'],
    motive: 'Chcela sud pre bratovu oslavu',
    motives: ['Chcela sud pre bratovu oslavu', 'Dlh v krčme', 'Žart', 'Pomsta organizátorovi'],
    place: 'Stánok s lístkami',
    places: ['Stánok s lístkami', 'Pódium', 'Kancelária', 'Sklad cien'],
    time: '20:15',
    times: ['18:00', '19:10', '20:15', '21:45'],
    evidence: [
      ev('📸', 'Fotografia', 'Výherný lístok má iný odtieň papiera než ostatné lístky z tomboly.'),
      ev('🖐️', 'Odtlačok', 'Na lístku je odtlačok prsta s modrým atramentom z pečiatky stánku.'),
      ev('💬', 'Správy', 'Lena písala bratovi: „Sud na oslavu bude, nemusíš nič kupovať.“'),
      ev('🎥', 'Kamera', 'Kamera pri stánku o 20:15: predavačka je sama a niečo tlačí na malej tlačiarni.'),
      ev('🧪', 'Laboratórium', 'Atrament na výhernom lístku je z atramentovej tlačiarne, ostatné lístky sú z laserovej.'),
      ev('🗺️', 'Mapa', 'Výherné číslo bolo vyžrebované na pódiu, ale lístok sa objavil až o hodinu neskôr.'),
      ev('📄', 'Dokument', 'Zoznam predaných lístkov: výherné číslo v ňom vôbec nie je.'),
      ev('⏱️', 'Časová os', '19:10 žrebovanie · 20:15 kamera pri stánku · 21:45 Tomáš si pýta sud.'),
    ],
    statements: [
      'Igor: „Číslo som žreboval verejne, lístky som netlačil.“',
      'Lena: „Lístky som len predávala, tlačiareň v stánku ani nefunguje.“',
      'Tomáš: „Lístok mi dala kamarátka, myslel som, že je pravý.“',
      'Vera: „Zoznam predaných čísel som kontrolovala dvakrát.“',
    ],
    reveal: 'Lena si po žrebovaní vytlačila lístok s výherným číslom a dala ho Tomášovi, aby sud skončil na bratovej oslave a podozrenie padlo naňho.',
  },
  {
    title: 'Zmiznutý recept',
    intro: 'Z kuchyne reštaurácie zmizol tajný recept na omáčku, podľa ktorej je podnik známy v celom okrese.',
    suspects: ['Šéfkuchár Bruno', 'Kuchárka Mia', 'Čašník Denis', 'Majiteľka Sara'],
    culprit: 3,
    method: 'Odfotila recept a originál spálila',
    methods: ['Odfotila recept a originál spálila', 'Ukradla zošit s receptami', 'Prepísala recept s chybou', 'Schovala recept do mrazničky'],
    motive: 'Chcela recept predať konkurencii',
    motives: ['Chcela recept predať konkurencii', 'Žiarlivosť na šéfkuchára', 'Chcela zvýšiť plat', 'Nehoda'],
    place: 'Kancelária majiteľky',
    places: ['Kancelária majiteľky', 'Kuchyňa', 'Bar', 'Sklad potravín'],
    time: '14:20',
    times: ['11:00', '12:30', '14:20', '16:00'],
    evidence: [
      ev('📸', 'Fotografia', 'V koši v kancelárii sú zvyšky spáleného papiera s okrajom rukopisu šéfkuchára.'),
      ev('🖐️', 'Odtlačok', 'Na zásuvke so zošitom je odtlačok s lakom na nechty.'),
      ev('💬', 'Správy', 'Sara písala majiteľovi konkurenčnej reštaurácie: „Mám niečo, čo vás bude zaujímať. Cena dohodou.“'),
      ev('🎥', 'Kamera', 'Kamera v chodbe o 14:20: do kancelárie vchádza len majiteľka.'),
      ev('🧪', 'Laboratórium', 'Popol v koši obsahuje zvyšky papiera rovnakého typu ako zošit s receptami.'),
      ev('🗺️', 'Mapa', 'Zošit bol v zamknutej zásuvke v kuchyni. Kľúč má šéfkuchár a majiteľka.'),
      ev('📄', 'Dokument', 'Bruno bol v tom čase na trhu, má účtenky s časmi.'),
      ev('⏱️', 'Časová os', '11:00 Bruno na trh · 14:20 kamera · 16:00 recept chýba.'),
    ],
    statements: [
      'Bruno: „Recept je môj život, nikdy by som ho nezničil.“',
      'Mia: „V kuchyni som bola celý deň, do kancelárie nechodím.“',
      'Denis: „Ja som len nosil taniere, zošit som nikdy nevidel.“',
      'Sara: „Do kancelárie som išla len pre faktúry, receptu som sa nedotkla.“',
    ],
    reveal: 'Sara recept odfotila, originál spálila v kancelárii a kópiu chcela predať konkurencii, lebo reštaurácia bola v strate.',
  },
  {
    title: 'Ukradnutý bicykel',
    intro: 'Pred krčmou zmizol drahý bicykel zamknutý na stojane. Zámka zostala neporušená na zemi.',
    suspects: ['Majiteľ bicykla Hugo', 'Kuriérka Bibi', 'Opravár bicyklov Cyro', 'Štamgast Ďuro'],
    culprit: 2,
    method: 'Odomkol zámku kódom, ktorý poznal z opravy',
    methods: ['Odomkol zámku kódom, ktorý poznal z opravy', 'Prestrihol zámku', 'Naložil bicykel do auta', 'Vymenil bicykel za iný'],
    motive: 'Chcel bicykel predať po častiach',
    motives: ['Chcel bicykel predať po častiach', 'Chcel sa len previezť', 'Pomsta Hugovi', 'Stávka s kamarátmi'],
    place: 'Stojan pred krčmou',
    places: ['Stojan pred krčmou', 'Dvor', 'Garáž', 'Ulica za rohom'],
    time: '21:50',
    times: ['20:00', '20:45', '21:50', '22:30'],
    evidence: [
      ev('📸', 'Fotografia', 'Zámka na zemi je nepoškodená a otvorená kódom, nie prestrihnutá.'),
      ev('🖐️', 'Odtlačok', 'Na zámke je mastný odtlačok, aký zostáva po práci s reťazou bicykla.'),
      ev('💬', 'Správy', 'Cyro ponúkal na internete „takmer nové kolesá a rám“ ešte v ten večer.'),
      ev('🎥', 'Kamera', 'Kamera o 21:50: muž v montérkach odomyká bicykel bez náhlenia.'),
      ev('🧪', 'Laboratórium', 'Na stojane je čerstvá kvapka oleja na reťaz.'),
      ev('🗺️', 'Mapa', 'Bicykel zmizol smerom k dielni opravára, nie k hlavnej ceste.'),
      ev('📄', 'Dokument', 'Účtenka z opravy: Hugo si u Cyra nechal nastaviť kód zámky a Cyro si ho zapísal.'),
      ev('⏱️', 'Časová os', '20:00 Hugo zamyká · 21:50 kamera · 22:30 bicykel chýba.'),
    ],
    statements: [
      'Hugo: „Kód poznám len ja… a možno ten, kto mi zámku nastavoval.“',
      'Bibi: „Ja som len prešla okolo s balíkom, bicyklov sa nedotýkam.“',
      'Cyro: „Večer som bol doma, dielňa bola zavretá.“',
      'Ďuro: „Sedel som vnútri, von som vyšiel až po záverečnej.“',
    ],
    reveal: 'Cyro poznal kód z opravy, bicykel pokojne odomkol a chcel ho rozpredať po častiach.',
  },
  {
    title: 'Podpálený altánok',
    intro: 'V záhrade penziónu zhorel altánok. Požiar vznikol na jednom mieste a hasiči našli zvyšky urýchľovača.',
    suspects: ['Záhradník Emil', 'Hostka Fany', 'Majiteľ penziónu Gustáv', 'Susedia Hana'],
    culprit: 3,
    method: 'Poliala drevo benzínom a zapálila',
    methods: ['Poliala drevo benzínom a zapálila', 'Nechala horieť sviečku', 'Skrat v osvetlení', 'Ohňostroj'],
    motive: 'Spor o hluk z altánku',
    motives: ['Spor o hluk z altánku', 'Poistný podvod', 'Pomsta záhradníkovi', 'Nehoda pri grilovaní'],
    place: 'Altánok v záhrade',
    places: ['Altánok v záhrade', 'Terasa penziónu', 'Plot susedov', 'Sklad náradia'],
    time: '02:10',
    times: ['23:00', '00:30', '02:10', '03:45'],
    evidence: [
      ev('📸', 'Fotografia', 'Pri plote je čerstvo pošliapaná tráva smerom od domu susedov k altánku.'),
      ev('🖐️', 'Odtlačok', 'Na kanistri nájdenom za plotom sú odtlačky v záhradných rukaviciach s kvetinovým vzorom.'),
      ev('💬', 'Správy', 'Hana písala na obecné fórum: „Ak ten altánok ešte raz bude hučať do noci, postarám sa o to.“'),
      ev('🎥', 'Kamera', 'Kamera penziónu o 02:10 zachytila postavu prichádzajúcu od plotu susedov.'),
      ev('🧪', 'Laboratórium', 'Urýchľovač je benzín z kosačky, akú majú susedia. Penzión používa elektrickú kosačku.'),
      ev('🗺️', 'Mapa', 'Altánok je najbližšie k domu Hany, od penziónu ho delí celý pozemok.'),
      ev('📄', 'Dokument', 'Sťažnosti na hluk z altánku podala Hana trikrát za mesiac.'),
      ev('⏱️', 'Časová os', '23:00 hostia odchádzajú · 02:10 kamera · 02:25 požiar hlásený.'),
    ],
    statements: [
      'Emil: „Náradie som zamkol, benzín v penzióne ani nemáme.“',
      'Fany: „Spala som, zobudil ma až zápach dymu.“',
      'Gustáv: „Altánok som mal poistený, ale zarábal mi viac, než by dala poistka.“',
      'Hana: „V noci som spala, o požiari som sa dozvedela ráno.“',
    ],
    reveal: 'Hana po mesiacoch sťažností na hluk poliala altánok benzínom z kosačky a zapálila ho o 02:10.',
  },
  {
    title: 'Stratený prsteň',
    intro: 'Na svadobnej oslave zmizol zásnubný prsteň z tanierika pri umývadle v dámskej toalete.',
    suspects: ['Družička Kika', 'Fotograf Leo', 'Upratovačka Marta', 'Svedkyňa Nela'],
    culprit: 0,
    method: 'Schovala prsteň do kabelky',
    methods: ['Schovala prsteň do kabelky', 'Spláchla prsteň do odtoku', 'Vymenila prsteň za bižutériu', 'Schovala prsteň do kytice'],
    motive: 'Žiarlivosť na nevestu',
    motives: ['Žiarlivosť na nevestu', 'Dlh', 'Žart', 'Chcela prsteň predať'],
    place: 'Dámska toaleta',
    places: ['Dámska toaleta', 'Sála', 'Šatňa', 'Terasa'],
    time: '22:05',
    times: ['20:30', '21:15', '22:05', '23:00'],
    evidence: [
      ev('📸', 'Fotografia', 'Fotka z oslavy o 22:10: Kika drží kabelku pevne pri tele a pozerá do zeme.'),
      ev('🖐️', 'Odtlačok', 'Na tanieriku je odtlačok s trblietavým lakom, aký mala len družička.'),
      ev('💬', 'Správy', 'Kika písala kamarátke: „Ona si ho nezaslúži, to mal byť môj večer.“'),
      ev('🎥', 'Kamera', 'Kamera na chodbe o 22:05: do toalety vchádza Kika, vychádza o tri minúty. Nikto iný tam nebol.'),
      ev('🧪', 'Laboratórium', 'V odtoku umývadla prsteň nie je, odtok bol čistý.'),
      ev('🗺️', 'Mapa', 'Tanierik bol len v dámskej toalete, fotograf Leo tam vstúpiť nemohol bez povšimnutia.'),
      ev('📄', 'Dokument', 'Upratovačka Marta mala v tom čase prestávku, potvrdzuje to dochádzka.'),
      ev('⏱️', 'Časová os', '21:15 nevesta odkladá prsteň · 22:05 kamera · 22:20 prsteň chýba.'),
    ],
    statements: [
      'Kika: „Na toalete som bola len upraviť si make-up.“',
      'Leo: „Fotil som sálu, na dámsku toaletu som ani nešiel.“',
      'Marta: „Mala som prestávku v kuchyni, toalety som upratovala až ráno.“',
      'Nela: „Celý čas som bola pri neveste v sále.“',
    ],
    reveal: 'Kika zo žiarlivosti schovala prsteň do kabelky, keď bola na toalete sama.',
  },
  {
    title: 'Vykradnutá pokladňa kina',
    intro: 'Z pokladne malého kina zmizla večerná tržba. Dvere neboli poškodené a alarm sa nespustil.',
    suspects: ['Premietač Ondro', 'Pokladníčka Paula', 'Upratovač Robo', 'Divák Šimon'],
    culprit: 0,
    method: 'Vypol alarm kódom a otvoril pokladňu náhradným kľúčom',
    methods: ['Vypol alarm kódom a otvoril pokladňu náhradným kľúčom', 'Rozbil výkladné okienko', 'Ukradol tržbu z kabelky pokladníčky', 'Schoval sa v sále po zatvorení'],
    motive: 'Chcel zaplatiť opravu auta',
    motives: ['Chcel zaplatiť opravu auta', 'Pomsta majiteľovi kina', 'Stávka', 'Dlh z kariet'],
    place: 'Pokladňa kina',
    places: ['Pokladňa kina', 'Premietacia kabína', 'Sála', 'Bufet'],
    time: '23:15',
    times: ['21:00', '22:00', '23:15', '00:00'],
    evidence: [
      ev('📸', 'Fotografia', 'Na podlahe pri pokladni je kúsok filmového pásu.'),
      ev('🖐️', 'Odtlačok', 'Na klávesnici alarmu je odtlačok prsta s olejom z premietačky.'),
      ev('💬', 'Správy', 'Ondro písal servisu: „Auto zaplatím zajtra, peniaze už budem mať.“'),
      ev('🎥', 'Kamera', 'Kamera o 23:15 ukazuje muža vchádzajúceho z premietacej kabíny k pokladni.'),
      ev('🧪', 'Laboratórium', 'Olej na klávesnici je rovnaký ako olej v premietačke.'),
      ev('🗺️', 'Mapa', 'Z kabíny vedie chodba priamo k pokladni, mimo kamery v hale.'),
      ev('📄', 'Dokument', 'Kód alarmu pozná majiteľ, Paula a Ondro. Paula bola v tom čase doma, potvrdzuje to susedka.'),
      ev('⏱️', 'Časová os', '22:00 koniec filmu · 22:20 Paula odchádza · 23:15 kamera · ráno tržba chýba.'),
    ],
    statements: [
      'Ondro: „Po filme som išiel hneď domov, kabínu som zamkol.“',
      'Paula: „Tržbu som nechala v pokladni ako vždy a odišla som.“',
      'Robo: „Upratoval som až ráno, v noci som tam nebol.“',
      'Šimon: „Po filme som odišiel s ostatnými divákmi.“',
    ],
    reveal: 'Ondro po filme zostal v kabíne, kódom vypol alarm a náhradným kľúčom vybral tržbu na opravu auta.',
    premium: true,
  },
  {
    title: 'Otrava v čajovni',
    intro: 'Hostka čajovne skončila v nemocnici po čaji, do ktorého niekto primiešal silné lieky na spanie.',
    suspects: ['Majiteľka čajovne Táňa', 'Čašník Uroš', 'Hostka Vanda', 'Kuchár Viktor'],
    culprit: 2,
    method: 'Primiešala lieky do šálky, keď čašník nepozeral',
    methods: ['Primiešala lieky do šálky, keď čašník nepozeral', 'Podala lieky v koláči', 'Vymenila čajové vrecúško', 'Naliala lieky do kanvice'],
    motive: 'Spor o dedičstvo',
    motives: ['Spor o dedičstvo', 'Žiarlivosť', 'Pomsta majiteľke', 'Nehoda'],
    place: 'Stôl pri okne',
    places: ['Stôl pri okne', 'Kuchyňa', 'Barový pult', 'Záhrada čajovne'],
    time: '16:40',
    times: ['15:00', '15:50', '16:40', '17:30'],
    evidence: [
      ev('📸', 'Fotografia', 'Fotka z čajovne: Vanda sedí oproti hostke a ruku má nad jej šálkou.'),
      ev('🖐️', 'Odtlačok', 'Na šálke sú okrem hostky odtlačky Vandinej ruky.'),
      ev('💬', 'Správy', 'Vanda písala bratovi: „Ak sestra nebude môcť podpísať, dom zostane mne.“'),
      ev('🎥', 'Kamera', 'Kamera o 16:40: Vanda sa nakláňa nad stôl, kým je hostka na toalete.'),
      ev('🧪', 'Laboratórium', 'Lieky v čaji sú rovnaké, aké Vanda berie na predpis.'),
      ev('🗺️', 'Mapa', 'Čaj sa pripravoval v kuchyni pre celý stôl, lieky boli len v jednej šálke.'),
      ev('📄', 'Dokument', 'Hostka a Vanda sú sestry a súdia sa o rodičovský dom.'),
      ev('⏱️', 'Časová os', '15:50 čaj podaný · 16:40 kamera · 17:30 hostke je zle.'),
    ],
    statements: [
      'Táňa: „Čaj pripravujeme v kuchyni, do šálok nič nepridávame.“',
      'Uroš: „Šálky som niesol na tácke, ničoho som si nevšimol.“',
      'Vanda: „Sestre som chcela len pomôcť, nič som jej do čaju nedala.“',
      'Viktor: „Bol som v kuchyni, k stolom nechodím.“',
    ],
    reveal: 'Vanda primiešala sestre vlastné lieky na spanie, aby nemohla podpísať dohodu o dedičstve.',
    premium: true,
  },
  {
    title: 'Ukradnutá trofej',
    intro: 'Z vitríny športového klubu zmizla zlatá trofej z majstrovstiev. Vitrína bola ráno zamknutá a nepoškodená.',
    suspects: ['Tréner Xaver', 'Hráč Yvona', 'Správca Zdeno', 'Novinárka Alma'],
    culprit: 2,
    method: 'Odomkol vitrínu správcovským kľúčom a trofej schoval do skladu',
    methods: ['Odomkol vitrínu správcovským kľúčom a trofej schoval do skladu', 'Rozbil sklo vitríny', 'Ukradol trofej počas oslavy', 'Vymenil trofej za kópiu'],
    motive: 'Chcel trofej predať zberateľovi',
    motives: ['Chcel trofej predať zberateľovi', 'Pomsta trénerovi', 'Žart', 'Chcel trofej doma'],
    place: 'Vitrína v hale klubu',
    places: ['Vitrína v hale klubu', 'Šatňa', 'Sklad náradia', 'Kancelária trénera'],
    time: '05:30',
    times: ['22:00', '23:30', '05:30', '07:00'],
    evidence: [
      ev('📸', 'Fotografia', 'Na prachu vo vitríne je čerstvý odtlačok trofeje a stopa po rukavici.'),
      ev('🖐️', 'Odtlačok', 'Na zámke vitríny je odtlačok kľúča, nie poškodenie. Vitrínu niekto odomkol.'),
      ev('💬', 'Správy', 'Zdeno písal zberateľovi: „Mám kus, o ktorý ste mali záujem. Diskrétne.“'),
      ev('🎥', 'Kamera', 'Kamera o 05:30: správca vchádza do haly s veľkou taškou, hoci prácu začína o siedmej.'),
      ev('🧪', 'Laboratórium', 'V sklade náradia našli zlatý prach z leštenia trofeje.'),
      ev('🗺️', 'Mapa', 'Kľúč od vitríny má tréner a správca. Tréner bol na sústredení mimo mesta.'),
      ev('📄', 'Dokument', 'Dochádzka: Zdeno prišiel o 05:30, o dve hodiny skôr než zvyčajne.'),
      ev('⏱️', 'Časová os', '22:00 hala zamknutá · 05:30 kamera · 07:00 trofej chýba.'),
    ],
    statements: [
      'Xaver: „Bol som na sústredení, kľúč mám so sebou.“',
      'Yvona: „Trofej je aj moja, nikdy by som ju neukradla.“',
      'Zdeno: „Prišiel som skôr, lebo som chcel upratať halu.“',
      'Alma: „Písala som článok o klube, do haly som sa nedostala.“',
    ],
    reveal: 'Zdeno vitrínu odomkol správcovským kľúčom, trofej schoval do skladu a chcel ju predať zberateľovi.',
    premium: true,
  },
]

/** Doplnky ku každému prípadu: ktorá výpoveď klame, kľúčové dôkazy
 *  (indexy) a doplňujúce otázky pri výsluchu pre každého podozrivého. */
const CASE_EXTRA_BASE: { lie: number; key: number[]; followups: string[] }[] = [
  {
    lie: 2, key: [3, 4, 6],
    followups: [
      'Taxikár potvrdil, že Fero nastúpil o 23:12 pred krčmou a vystúpil doma.',
      'Zuzka ukázala objednávky z kuchyne až do 00:05, kuchyňu neopustila.',
      'Peťo nevie vysvetliť, prečo má na topánkach prach zo skladu sudov.',
      'Milanov účet ukazuje posledné pivo o 22:25, potom odišiel.',
    ],
  },
  {
    lie: 1, key: [2, 4, 6],
    followups: [
      'Nina má fotky zo skúšky aj z cesty domov, vrátila sa až o 19:15.',
      'Oto tvrdí, že štikacie kliešte stratil, ale v kufríku mu žiadne nechýbajú.',
      'Rado ukázal potvrdenie z úradu s časom 18:02.',
      'Ema si pamätá, že na pódium išiel muž so šiltovkou a kufríkom.',
    ],
  },
  {
    lie: 1, key: [0, 3, 4],
    followups: [
      'Igor žreboval pred plnou sálou, číslo videlo sto ľudí.',
      'Lena nevie vysvetliť, prečo bola tlačiareň v stánku teplá.',
      'Tomáš priznal, že lístok dostal od Leny „ako prekvapenie“.',
      'Vera ukázala zoznam predaných čísel, výherné v ňom chýba.',
    ],
  },
  {
    lie: 3, key: [2, 3, 0],
    followups: [
      'Bruno má účtenky z trhu z celého dopoludnia.',
      'Mia bola na kamere v kuchyni bez prestávky.',
      'Denis nosil taniere, k zásuvke so zošitom sa nedostal.',
      'Sara nevie vysvetliť popol v koši ani správu konkurencii.',
    ],
  },
  {
    lie: 2, key: [0, 2, 7],
    followups: [
      'Hugo priznal, že kód zámky pozná aj opravár, ktorý ju nastavoval.',
      'Bibi má záznam o doručení balíka na druhej strane ulice.',
      'Cyro nevie vysvetliť inzerát na kolesá z toho istého večera.',
      'Ďuro bol na kamere vnútri krčmy celý večer.',
    ],
  },
  {
    lie: 3, key: [2, 4, 5],
    followups: [
      'Emil ukázal zamknutý sklad náradia, benzín v ňom nie je.',
      'Fany zobudil až dym, jej izba je na opačnej strane penziónu.',
      'Gustáv ukázal účtovníctvo – altánok mu zarábal viac než poistka.',
      'Hana nevie vysvetliť kanister s kvetinovými rukavicami za plotom.',
    ],
  },
  {
    lie: 0, key: [1, 3, 2],
    followups: [
      'Kika tvrdí, že kabelku mala celý večer pri sebe a nikomu ju neukáže.',
      'Leo fotil sálu, na chodbe pri toaletách ho kamera nezachytila.',
      'Marta bola na prestávke v kuchyni, potvrdili to kuchári.',
      'Nela bola pri neveste, vidieť ju na desiatkach fotiek.',
    ],
  },
  {
    lie: 0, key: [1, 3, 2],
    followups: [
      'Ondro nevie vysvetliť olej z premietačky na klávesnici alarmu.',
      'Paula bola doma, susedka ju videla prísť o 22:35.',
      'Robo prišiel až ráno, dochádzka to potvrdzuje.',
      'Šimon odišiel s divákmi, lístok má odložený.',
    ],
  },
  {
    lie: 2, key: [3, 4, 2],
    followups: [
      'Táňa ukázala, že čaj sa varí v jednej kanvici pre celý stôl.',
      'Uroš niesol šálky na tácke, lieky boli len v jednej.',
      'Vanda nevie vysvetliť správu bratovi o podpise a dome.',
      'Viktor bol v kuchyni, k stolom nechodí.',
    ],
  },
  {
    lie: 2, key: [2, 3, 4],
    followups: [
      'Xaver bol na sústredení, kľúč od vitríny má so sebou.',
      'Yvona trofej sama vyhrala, jej meno je na nej vyryté.',
      'Zdeno nevie vysvetliť správu zberateľovi ani skorý príchod.',
      'Alma sa do haly nedostala, písala len z tlačovej miestnosti.',
    ],
  },
]


export const PRIPAD_CASES: CaseDef[] = [...PRIPAD_CASES_BASE, ...(PRIPAD_CASES_11_50 as CaseDef[])]
const CASE_EXTRA = [...CASE_EXTRA_BASE, ...PRIPAD_EXTRA_11_50]

const HINTS = [
  'Porovnaj časovú os s výpoveďami – jedna výpoveď nesedí s časom.',
  'Pozri sa na dokument a mapu: kto mal prístup na miesto činu?',
  'Laboratórium a odtlačok ukazujú na konkrétnu osobu alebo jej prácu.',
]

function speak(text: string, pitch = 1, onEnd?: () => void) {
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'sk-SK'
    u.rate = 0.95
    u.pitch = pitch
    const voices = window.speechSynthesis.getVoices()
    const sk = voices.find((v) => v.lang.toLowerCase().startsWith('sk'))
      ?? voices.find((v) => v.lang.toLowerCase().startsWith('cs'))
    if (sk) u.voice = sk
    if (onEnd) { u.onend = onEnd; u.onerror = onEnd }
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  } catch {
    onEnd?.()
  }
}

function stopSpeak() {
  try { window.speechSynthesis.cancel() } catch { /* ignore */ }
}

/** Fotografie dôkazov (public/pripad-dokazy/*.b64.txt) — skutočné
 *  fotorealistické scény a makro odtlačky, nie ikonky na žltej ploche. */
const exhibitCache = new Map<string, Promise<string>>()
function exhibitUrl(name: string): Promise<string> {
  let hit = exhibitCache.get(name)
  if (!hit) {
    hit = fetch(`/pripad-dokazy/${name}.b64.txt`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text() })
      .then((t) => `data:image/webp;base64,${t.trim()}`)
    // Chyba sa necachuje — ďalšie otvorenie dôkazu fetch zopakuje.
    hit.catch(() => exhibitCache.delete(name))
    exhibitCache.set(name, hit)
  }
  return hit
}

function ExhibitImage({ name, alt }: { name: string; alt: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let alive = true
    exhibitUrl(name).then((u) => { if (alive) setSrc(u) }).catch(() => { /* zostane tmavé pozadie */ })
    return () => { alive = false }
  }, [name])
  return src
    ? <img className="pripad-exhibit-img" src={src} alt={alt} />
    : <span className="pripad-exhibit-loading">📷 Vyvolávam fotografiu…</span>
}

/** Scéna fotografie podľa prostredia prípadu. */
function sceneFor(hay: string): string {
  const h = hay.toLowerCase()
  const rules: [RegExp, string][] = [
    [/orchide|skleník|botanick/, 'sklenik'],
    [/vianočn|stromček/, 'trh-vianoce'],
    [/hotel|kúpeľ|medailón|prsteň|svadb/, 'hotel'],
    [/škol|vitrín|internát|klubovň|medaila|šatn/, 'skola'],
    [/vlak|kupé|reštauračn.*voz|jedálensk/, 'vlak'],
    [/múk|pekár|recept|kuchyn|čajovň/, 'pekaren'],
    [/divadl|korun|cirkus|husle|koncert|film|kino|jukebox|vstupenk|tombol/, 'divadlo'],
    [/múze|minc|meteorit|observat|galér|obraz|starožit|váza/, 'muzeum'],
    [/bedň|prístav|loď|maják|breh/, 'pristav'],
    [/rukopis|knižnic|knih/, 'kniznica'],
    [/sneh|chata|lyžiar|jaskyň|vlek/, 'chata'],
    [/fľaš|víno|pivnic|pivovar/, 'pivnica'],
    [/pneumatik|servis|bicykel|hangár|tablet|garáž/, 'servis'],
    [/úľ|farma|vajce|kapor|rybník|altánok|záhrad|zoo/, 'farma'],
    [/zámok|zbrojnic|prilb|brnen|smaragd|hrad/, 'hrad'],
    [/rádio|hlas v éteri|štúdi/, 'radio'],
    [/kazeta|tržnic|trh/, 'trznica'],
  ]
  for (const [re, name] of rules) if (re.test(h)) return name
  return 'krcma'
}

/** Makro odtlačok podľa toho, na čom sa našiel. */
function fingerprintFor(text: string): string {
  const h = text.toLowerCase()
  if (/jazv/.test(h)) return 'odtlacok-jazva'
  if (/lak|trbliet|šálk|tanier|pohár/.test(h)) return 'odtlacok-salka'
  if (/atrament|pečiat|líst|obálk|papier/.test(h)) return 'odtlacok-obalka'
  if (/rukavic/.test(h)) return 'odtlacok-rukavica'
  if (/skl|vitrín/.test(h)) return 'odtlacok-sklo'
  return 'odtlacok-trezor'
}

/** Vizuálny exponát dôkazu podľa druhu – skutočná fotografia miesta,
 *  makro odtlačok, záznam z kamery ako fotka s REC… */
function CameraPerson() {
  const [src, setSrc] = useState('')
  useEffect(() => { let alive = true; exhibitUrl('kamera-postava').then((u) => { if (alive) setSrc(u) }).catch(() => {}); return () => { alive = false } }, [])
  return src ? <img className="camera-person-img" src={src} alt="" /> : null
}

function labFor(text: string): string {
  const h = text.toLowerCase()
  if (/atrament|papier|obálk|líst|etik|glazúr|pigment|lak|farba|lepidl/.test(h)) return 'lab-papier'
  if (/vlákn|peľ|vosk|med|zemin|substrát|šupin|popol|múk|mak|kvasnic|kultúr|voda|bahno|olej|benzín|liek|čaj|víno|prášok|čistiac|eukalypt|chlórovan|živic/.test(h)) return 'lab-vlakna'
  if (/kvap|vzork|rozbor|analýz|teplot|zvuk|záznam systému|súbor/.test(h)) return 'lab-kvapalina'
  return 'lab-kov'
}

function Exhibit({ kind, icon, text, scene, time }: { kind: string; icon: string; text: string; scene: string; time: string }) {
  if (kind === 'Odtlačok') {
    return (
      <div className="pripad-exhibit fingerprint">
        <ExhibitImage name={fingerprintFor(text)} alt="Makro fotografia odtlačku prsta" />
        <span className="pripad-exhibit-tag">odtlačok · zväčšené</span>
      </div>
    )
  }
  if (kind === 'Fotografia' || kind === 'Kamera' || kind === 'Dokument') {
    return (
      <div className={`pripad-exhibit photo${kind === 'Kamera' ? ' camera' : ''}`}>
        <ExhibitImage name={scene} alt={kind === 'Kamera' ? 'Záznam z kamery z miesta činu' : 'Fotografia z miesta činu'} />
        {kind === 'Kamera' && <>
          <span className="rec">● REC {time}</span>
          <span className="camera-cam">CAM 01</span>
          <span className="camera-person" aria-hidden="true">
            <CameraPerson />
          </span>
          <span className="camera-motion">POHYB</span>
        </>}
        <span className="pripad-exhibit-tag">{kind === 'Kamera' ? 'záznam z kamery' : kind === 'Dokument' ? 'dokument zo spisu' : 'fotografia zo spisu'}</span>
      </div>
    )
  }
  if (kind === 'Správy') {
    const quoted = text.match(/„([^“]{4,})“/)?.[1]
    return (
      <div className="pripad-exhibit chat">
        <div className="phone-frame">
          <div className="phone-head"><span>●</span> Neznáme číslo <small>zaistený telefón</small></div>
          <div className="bubble in">{quoted ?? text}</div>
          <div className="bubble meta">doručené · bez odpovede</div>
        </div>
        <span className="pripad-exhibit-tag">správy z telefónu</span>
      </div>
    )
  }
  if (kind === 'Mapa') {
    return (
      <div className="pripad-exhibit map">
        <svg viewBox="0 0 320 170" role="img" aria-label="Plán miesta činu">
          <rect x="8" y="8" width="304" height="154" rx="6" className="plan-wall" />
          <path d="M8 88 H180 M180 8 V162 M180 112 H312 M92 88 V162" className="plan-wall" />
          <path d="M30 140 H140 V52 H262" className="plan-route" />
          <circle cx="262" cy="52" r="10" className="plan-x" /><path d="M256 46 L268 58 M268 46 L256 58" className="plan-xline" />
          <circle cx="30" cy="140" r="6" className="plan-start" />
          <text x="24" y="34" className="plan-label">VSTUP</text>
          <text x="200" y="34" className="plan-label">MIESTO ČINU</text>
          <text x="24" y="112" className="plan-label">CHODBA</text>
          <text x="200" y="140" className="plan-label">ÚNIKOVÁ CESTA?</text>
        </svg>
        <span className="pripad-exhibit-tag">plán miesta činu</span>
      </div>
    )
  }
  if (kind === 'Časová os') {
    const events = [...text.matchAll(/(\d{1,2}:\d{2})\s*([^·;.]+)/g)].map((m) => [m[1], m[2].trim()] as const)
    return (
      <div className="pripad-exhibit timeline">
        {events.length >= 2 ? (
          <ol className="timeline-list">
            {events.map(([t, what]) => <li key={t + what}><strong>{t}</strong><span>{what}</span></li>)}
          </ol>
        ) : <p className="timeline-note">{text}</p>}
        <span className="pripad-exhibit-tag">časová os udalostí</span>
      </div>
    )
  }
  if (kind === 'Laboratórium') {
    return (
      <div className="pripad-exhibit photo lab-photo">
        <ExhibitImage name={labFor(text)} alt="Fotografia laboratórneho rozboru dôkazu" />
        <span className="pripad-exhibit-tag">laboratórny rozbor</span>
      </div>
    )
  }
  return (
    <div className="pripad-exhibit lab" aria-hidden="true">
      <span className="pripad-exhibit-icon">{icon}</span>
      <span className="lab-lines"><i /><i /><i /></span>
      <span className="pripad-exhibit-tag">laboratórna správa</span>
    </div>
  )
}

function SuspectFace({ name, index }: { name: string; index: number }) {
  const clean = name.split('–')[0].trim()
  const initials = clean.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span className={`suspect-face hue-${index % 4}`} aria-hidden="true">
      <span className="suspect-silhouette" />
      <span className="suspect-initials">{initials}</span>
    </span>
  )
}

/** Obálka s voskovou pečaťou – nápoveda a riešenie ako vo fyzickom spise. */
function Envelope({ label, sub, onClick, disabled }: { label: string; sub: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="pripad-envelope" onClick={onClick} disabled={disabled}>
      <span className="envelope-flap" aria-hidden="true" />
      <span className="envelope-seal" aria-hidden="true">?</span>
      <span className="envelope-label">{label}</span>
      <small>{sub}</small>
    </button>
  )
}

/** Karta podozrivého ako osobný list zo spisu: meno, rola, poznámka. */
function SuspectCard({ name, index, trust }: { name: string; index: number; trust?: string }) {
  const [person, role] = name.split('–').map((x) => x.trim())
  return (
    <article className={`pripad-suspect${trust === 'neverim' ? ' doubted' : ''}${trust === 'verim' ? ' trusted' : ''}`}>
      <span className="suspect-no">OSOBA č. {index + 1}</span>
      <div className="suspect-main">
        <SuspectFace name={name} index={index} />
        <dl className="suspect-fields">
          <div><dt>MENO</dt><dd>{person}</dd></div>
          <div><dt>ROLA</dt><dd>{role ?? '—'}</dd></div>
          <div><dt>POZN.</dt><dd>{trust === 'neverim' ? '🚩 neveríte mu/jej' : trust === 'verim' ? '✅ veríte mu/jej' : 'alibi v záložke Výpovede'}</dd></div>
        </dl>
      </div>
    </article>
  )
}

function defaultDetectiveName(): string {
  // Predvyplní sa meno z profilu/poslednej hry ako v ostatných hrách;
  // testovacie „ZzDetektív" patrilo len do testov, nie hráčom.
  try {
    const raw = localStorage.getItem('blizko-profile')
    const name = raw ? (JSON.parse(raw) as { name?: string }).name : null
    return (name ?? '').trim() || (localStorage.getItem('blizko-last-name') ?? '').trim() || 'Detektív'
  } catch {
    return 'Detektív'
  }
}

export default function PripadPanel() {
  const [names, setNames] = useState(defaultDetectiveName)
  const [minutes, setMinutes] = useState(60)
  const [difficulty, setDifficulty] = useState<'ľahká' | 'stredná' | 'ťažká'>('stredná')
  const [caseIdx, setCaseIdx] = useState<number | null>(null)
  const [tab, setTab] = useState<'spis' | 'dokazy' | 'vypovede' | 'os' | 'nastenka' | 'obvinit'>('spis')
  const [opened, setOpened] = useState<Set<number>>(new Set())
  const [pinned, setPinned] = useState<Set<number>>(new Set())
  const [notes, setNotes] = useState('')
  const [hintsUsed, setHintsUsed] = useState(0)
  const [left, setLeft] = useState(0)
  const [paused, setPaused] = useState(false)
  const [music, setMusic] = useState(false)
  const [choice, setChoice] = useState({ culprit: '', method: '', motive: '', place: '', time: '' })
  const [result, setResult] = useState<null | { score: number; parts: [string, boolean][] }>(null)
  const [playing, setPlaying] = useState<number | null>(null)
  const [showText, setShowText] = useState<Set<number>>(new Set())
  const [asked, setAsked] = useState<Set<number>>(new Set())
  const [trust, setTrust] = useState<Record<number, 'verim' | 'neverim'>>({})
  const [evFilter, setEvFilter] = useState<'vsetky' | 'otvorene' | 'pripnute'>('vsetky')
  const [caseQuery, setCaseQuery] = useState('')
  const [zoom, setZoom] = useState<number | null>(null)
  const [ownRows, setOwnRows] = useState<{ time: string; what: string }[]>([])
  const [ownTime, setOwnTime] = useState('')
  const [ownWhat, setOwnWhat] = useState('')
  const audioRef = useRef<{ ctx: AudioContext; oscs: OscillatorNode[]; gain: GainNode } | null>(null)

  const players = useMemo(
    () => names.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
    [names],
  )
  const weekCase = Math.floor(Date.now() / (7 * 24 * 3600 * 1000)) % PRIPAD_CASES.length
  const c = caseIdx !== null ? PRIPAD_CASES[caseIdx] : null
  const extra = caseIdx !== null ? CASE_EXTRA[caseIdx] : null
  const hintCost = difficulty === 'ľahká' ? 3 : difficulty === 'ťažká' ? 8 : 5
  const caseHints = c && extra ? [
    HINTS[0],
    `Kľúčové sú dôkazy: ${extra.key.map((i) => c.evidence[i].kind).join(', ')}. Otvorte ich a pripnite na nástenku.`,
    `Jedna výpoveď klame – pri výsluchu sa pýtajte doplňujúce otázky a porovnajte odpovede s dôkazmi.`,
  ] : HINTS
  const keyFound = extra ? extra.key.filter((i) => opened.has(i)).length : 0

  useEffect(() => {
    if (!c || paused || result) return
    const id = window.setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id)
          setTab('obvinit')
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [c, paused, result])

  useEffect(() => () => {
    try { window.speechSynthesis.cancel() } catch { /* ignore */ }
    audioRef.current?.ctx.close().catch(() => undefined)
  }, [])

  const toggleMusic = () => {
    if (music) {
      audioRef.current?.gain.gain.setTargetAtTime(0, audioRef.current.ctx.currentTime, 0.2)
      setMusic(false)
      return
    }
    try {
      if (!audioRef.current) {
        const ctx = new AudioContext()
        const gain = ctx.createGain()
        gain.gain.value = 0
        gain.connect(ctx.destination)
        // tichý mollový akord (A–C–E) ako napätá hudba na pozadí
        const oscs = [110, 130.81, 164.81, 220].map((f, i) => {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          osc.type = i === 0 ? 'triangle' : 'sine'
          osc.frequency.value = f
          g.gain.value = i === 0 ? 0.5 : 0.22
          const lfo = ctx.createOscillator()
          const lfoGain = ctx.createGain()
          lfo.frequency.value = 0.07 + i * 0.03
          lfoGain.gain.value = 0.08
          lfo.connect(lfoGain).connect(g.gain)
          osc.connect(g).connect(gain)
          osc.start(); lfo.start()
          return osc
        })
        audioRef.current = { ctx, oscs, gain }
      }
      void audioRef.current.ctx.resume()
      audioRef.current.gain.gain.setTargetAtTime(0.02, audioRef.current.ctx.currentTime, 0.4)
      setMusic(true)
    } catch {
      setMusic(false)
    }
  }

  const start = (i: number) => {
    setCaseIdx(i)
    setTab('spis')
    setOpened(difficulty === 'ľahká' ? new Set([0, 7]) : new Set())
    setPinned(new Set())
    setPlaying(null)
    setShowText(new Set())
    setAsked(new Set())
    setTrust({})
    setEvFilter('vsetky')
    setOwnRows([]); setOwnTime(''); setOwnWhat('')
    setNotes('')
    setHintsUsed(0)
    setLeft(minutes * 60)
    setPaused(false)
    setChoice({ culprit: '', method: '', motive: '', place: '', time: '' })
    setResult(null)
    speak(`Prípad večera. ${PRIPAD_CASES[i].title}. ${PRIPAD_CASES[i].intro}`)
  }

  const accuse = () => {
    if (!c) return
    const parts: [string, boolean, number][] = [
      ['Páchateľ', choice.culprit === c.suspects[c.culprit], 40],
      ['Spôsob', choice.method === c.method, 20],
      ['Motív', choice.motive === c.motive, 20],
      ['Miesto', choice.place === c.place, 10],
      ['Čas', choice.time === c.time, 10],
    ]
    const base = parts.reduce((s, [, ok, pts]) => s + (ok ? pts : -5), 0)
    const speed = Math.round(20 * (left / (minutes * 60)))
    const score = Math.max(0, base + speed - hintsUsed * hintCost)
    setResult({ score, parts: parts.map(([n, ok]) => [n, ok]) })
    speak(score >= 80 ? 'Výborne, prípad je vyriešený.' : 'Obvinenie je podané. Pozrite si odhalenie prípadu.')
  }

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const stars = result ? (result.score >= 90 ? 5 : result.score >= 70 ? 4 : result.score >= 50 ? 3 : result.score >= 30 ? 2 : 1) : 0

  if (!c) {
    return (
      <section className="pripad-panel">
        <p className="pripad-tape">DÔKAZNÝ SPIS · 50 PRÍPADOV</p>
        <h2>🗂️ Prípad večera</h2>
        <p>Spolupracujte ako detektívi: dôkazy, výpovede a audiozáznamy vás dovedú k páchateľovi. 1–10 hráčov, aj sólo.</p>
        <label>
          Hráči (mená oddelené čiarkou, max 10)
          <input value={names} onChange={(e) => setNames(e.target.value)} maxLength={200} />
        </label>
        <p className="label">Dĺžka vyšetrovania (tvrdý limit)</p>
        <div className="pills">
          {[30, 60, 90].map((m) => (
            <button key={m} type="button" className={`pill${minutes === m ? ' active' : ''}`} onClick={() => setMinutes(m)}>
              {m} minút
            </button>
          ))}
        </div>
        <p className="label">Obtiažnosť</p>
        <div className="pills">
          {(['ľahká', 'stredná', 'ťažká'] as const).map((d) => (
            <button key={d} type="button" className={`pill${difficulty === d ? ' active' : ''}`} onClick={() => setDifficulty(d)}>
              {d}
            </button>
          ))}
        </div>
        <p className="label">Vyber prípad (50 prípadov, týždenný prípad je zvýraznený)</p>
        <label>
          Hľadať prípad
          <input value={caseQuery} onChange={(e) => setCaseQuery(e.target.value)} placeholder="napr. hotel, vlak, trofej…" maxLength={80} />
        </label>
        <div className="pripad-cases">
          {PRIPAD_CASES.map((k, i) => ({ k, i })).filter(({ k }) => !caseQuery.trim() || `${k.title} ${k.intro}`.toLocaleLowerCase('sk').includes(caseQuery.trim().toLocaleLowerCase('sk'))).map(({ k, i }) => (
            <button key={k.title} type="button" className={`pripad-case${i === weekCase ? ' weekly' : ''}`} onClick={() => start(i)}>
              <span className="case-cover-top"><span>SPIS · PRÍPAD {String(i + 1).padStart(2, '0')}{i === weekCase ? ' · 📅 TÝŽDENNÝ' : ''}{k.premium ? ' · ⭐ PRÉMIOVÝ' : ''}</span><span className="case-stamp">PRÍSNE TAJNÉ</span></span>
              <strong>{k.title}</strong>
              <span className="case-photo"><ExhibitImage name={sceneFor(`${k.title} ${k.place} ${k.intro}`)} alt="" /></span>
              <small>{k.intro}</small>
              <span className="case-meta"><span>👥 1–10</span><span>⏱️ 30–90 min</span><span>🔎 8 dôkazov</span><span>🎙️ 4 výpovede</span></span>
            </button>
          ))}
        </div>
        <p className="muted small">Testovacia verzia je zadarmo vrátane prémiových prípadov. Prémiové prípady sú označené hviezdičkou.</p>
      </section>
    )
  }

  return (
    <section className="pripad-panel">
      <p className="pripad-tape">DÔKAZNÝ SPIS · PRÍPAD Č. {String((caseIdx ?? 0) + 1).padStart(2, '0')}</p>
      <h2>{c.title}</h2>
      <div className="pripad-bar">
        <span className={left < 300 ? 'pripad-timer low' : 'pripad-timer'}>⏱️ {mm}:{ss}</span>
        <button type="button" className="btn ghost small" onClick={() => setPaused((p) => !p)}>
          {paused ? '▶️ Pokračovať' : '☕ Prestávka'}
        </button>
        <button type="button" className="btn ghost small" onClick={toggleMusic}>
          {music ? '🔇 Hudba' : '🎵 Hudba'}
        </button>
        <button type="button" className="btn ghost small" onClick={() => setCaseIdx(null)}>← Spisy</button>
      </div>
      {paused && <p className="pripad-pause">☕ Prestávka – časomiera stojí.</p>}
      {left === 0 && !result && <p className="pripad-pause">⏰ Tvrdý limit vypršal – podajte obvinenie.</p>}

      <nav className="pripad-tabs" aria-label="Spis">
        {([
          ['spis', '🗂️ Spis'],
          ['dokazy', '🔎 Dôkazy'],
          ['vypovede', '🎙️ Výpovede'],
          ['os', '🕐 Časová os'],
          ['nastenka', '📌 Nástenka'],
          ['obvinit', '⚖️ Obviniť'],
        ] as const).map(([t, label]) => (
          <button key={t} type="button" className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{label}</button>
        ))}
      </nav>

      {tab === 'spis' && (
        <div>
          <article className="pripad-doc">
            <header className="doc-head"><span>VYŠETROVACÍ SPIS</span><span className="case-stamp">PRÍSNE TAJNÉ</span></header>
            <table className="doc-table"><tbody>
              <tr><th>PRÍPAD</th><td>{c.title}</td></tr>
              <tr><th>SPIS č.</th><td>{String((caseIdx ?? 0) + 1).padStart(2, '0')} / Prípad večera</td></tr>
              <tr><th>PODOZRIVÍ</th><td>{c.suspects.map((x) => x.split('–')[0].trim()).join(', ')}</td></tr>
              <tr><th>OBSAH</th><td>8 dôkazov · 4 výpovede · odborná správa · časová os · obálka s riešením</td></tr>
            </tbody></table>
            <p className="doc-intro">{c.intro}</p>
          </article>
          <div className="pripad-meta">
            <span>👥 {players.length || 1} {skPlural(players.length || 1, 'detektív', 'detektívi', 'detektívov')}</span>
            <span>🔎 dôkazy {opened.size}/8</span>
            <span>🗝️ kľúčové {keyFound}/{extra?.key.length ?? 0}</span>
            <span>📌 pripnuté {pinned.size}</span>
          </div>
          <p className="label">Podozriví</p>
          <div className="pripad-suspects">
            {c.suspects.map((s, i) => <SuspectCard key={s} name={s} index={i} trust={trust[i]} />)}
          </div>
          {(() => {
            const labIdx = c.evidence.findIndex((e) => e.kind === 'Laboratórium')
            const lab = labIdx >= 0 ? c.evidence[labIdx] : null
            return (
              <article className="pripad-doc report">
                <header className="doc-head"><span>ODBORNÁ SPRÁVA PRE VYŠETROVATEĽA</span><span>D-{String(labIdx + 1).padStart(2, '0')}</span></header>
                {lab && opened.has(labIdx) ? (
                  <>
                    <table className="doc-table"><tbody>
                      <tr><th>PREDMET</th><td>laboratórny rozbor zaisteného dôkazu</td></tr>
                      <tr><th>NÁLEZ</th><td>{lab.text}</td></tr>
                      <tr><th>ZÁVER</th><td>Nález porovnajte s výpoveďami a časovou osou. Jedna výpoveď s ním nebude sedieť.</td></tr>
                    </tbody></table>
                    <p className="doc-sign">vypracoval: laboratórium · podpis: <em>nečitateľný</em></p>
                  </>
                ) : (
                  <p className="doc-sealed">🔒 Správa je zapečatená. Sprístupní sa po otvorení laboratórneho dôkazu v záložke Dôkazy.</p>
                )}
              </article>
            )
          })()}
          <p className="muted">Dôkazy sú rozdelené medzi hráčov ({players.join(', ') || 'detektív'}), ale každý môže nahliadnuť do všetkých. Rozhodnite, komu veriť – jedna výpoveď klame.</p>
          <button type="button" className="btn primary" onClick={() => setTab('dokazy')}>Otvoriť dôkazy</button>
          <div className="pripad-hint">
            <Envelope
              label="NÁPOVEDA"
              sub={hintsUsed >= caseHints.length ? 'obálka je prázdna' : `otvoriť za ${hintCost} ${bodWord(hintCost)} (${hintsUsed}/${caseHints.length})`}
              disabled={hintsUsed >= caseHints.length}
              onClick={() => setHintsUsed((h) => h + 1)}
            />
            {caseHints.slice(0, hintsUsed).map((h) => <p key={h} className="hint-letter">✉️ {h}</p>)}
          </div>
        </div>
      )}

      {tab === 'dokazy' && (
        <div>
          <div className="pripad-progress" role="progressbar" aria-valuenow={opened.size} aria-valuemax={8}>
            <span style={{ width: `${(opened.size / 8) * 100}%` }} />
          </div>
          <p className="muted small">Otvorené dôkazy {opened.size}/8 · kľúčové nájdené {keyFound}/{extra?.key.length ?? 0}</p>
          <div className="pills">
            {([['vsetky', 'Všetky'], ['otvorene', 'Otvorené'], ['pripnute', '📌 Pripnuté']] as const).map(([f, label]) => (
              <button key={f} type="button" className={`pill${evFilter === f ? ' active' : ''}`} onClick={() => setEvFilter(f)}>{label}</button>
            ))}
          </div>
        <div className="pripad-evidence">
          {c.evidence.map((e, i) => {
            if (evFilter === 'otvorene' && !opened.has(i)) return null
            if (evFilter === 'pripnute' && !pinned.has(i)) return null
            const labLocked = difficulty === 'ťažká' && e.kind === 'Laboratórium' && opened.size < 4 && !opened.has(i)
            const owner = players.length ? players[i % players.length] : 'detektív'
            return (
              <article key={e.kind} className="pripad-card">
                <header><span>{e.icon} D-{String(i + 1).padStart(2, '0')} · {e.kind}</span><small>u hráča: {owner}</small></header>
                {opened.has(i) ? (
                  <>
                    <button type="button" className="exhibit-zoom" onClick={() => setZoom(i)} aria-label={`Zväčšiť dôkaz ${e.kind}`}>
                      <Exhibit kind={e.kind} icon={e.icon} text={e.text} scene={sceneFor(`${c.title} ${c.place} ${c.intro}`)} time={c.time} />
                      <span className="zoom-hint">🔍 ťukni pre zväčšenie</span>
                    </button>
                    <p>{e.text}</p>
                    <button
                      type="button"
                      className="btn ghost small"
                      onClick={() => setPinned((p) => { const n = new Set(p); if (n.has(i)) n.delete(i); else n.add(i); return n })}
                    >
                      {pinned.has(i) ? '📌 Odopnúť z nástenky' : '📌 Pripnúť na nástenku'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="sealed-evidence"
                    disabled={labLocked}
                    onClick={() => setOpened((o) => new Set(o).add(i))}
                  >
                    <span className="sealed-stamp">ZAPEČATENÉ</span>
                    <span>{labLocked ? '🔒 Laboratórium: najprv otvorte 4 dôkazy' : 'Otvoriť dôkaz'}</span>
                    <small>D-{String(i + 1).padStart(2, '0')} · {e.kind} · u hráča: {owner}</small>
                  </button>
                )}
              </article>
            )
          })}
        </div>
        </div>
      )}

      {tab === 'vypovede' && (
        <div>
          <p className="muted">Vypočúvanie podozrivých. Audiozáznam prečíta dabing; pýtajte sa doplňujúce otázky a rozhodnite, komu veriť. Jedna výpoveď klame.</p>
          {c.statements.map((s, i) => (
            <article key={s} className={`pripad-card${trust[i] === 'neverim' ? ' doubted' : ''}`}>
              <header className="statement-head"><SuspectFace name={c.suspects[i]} index={i} /><span>ZÁPISNICA V-{i + 1} · {c.suspects[i]}</span>{playing === i && <span className="pripad-rec">● PREHRÁVA</span>}</header>
              <div className={`pripad-wave${playing === i ? ' playing' : ''}`} aria-hidden="true">
                {[38,72,50,92,64,34,84,46,66,98,40,74,52,88,60,36,70,48,94,58,42,80,54,68].map((h, j) => <span key={j} style={{ height: `${h}%`, animationDelay: `${j * 0.07}s` }} />)}
              </div>
              {(difficulty !== 'ťažká' || showText.has(i)) && <p>{s}</p>}
              <div className="pripad-actions">
                {playing === i ? (
                  <button type="button" className="btn ghost small" onClick={() => { stopSpeak(); setPlaying(null) }}>⏹️ Zastaviť</button>
                ) : (
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => { setPlaying(i); speak(s, [0.85, 1.15, 0.95, 1.05][i % 4], () => setPlaying(null)) }}
                  >
                    ▶️ Prehrať audiozáznam
                  </button>
                )}
                {difficulty === 'ťažká' && (
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => setShowText((t) => { const n = new Set(t); if (n.has(i)) n.delete(i); else n.add(i); return n })}
                  >
                    {showText.has(i) ? 'Skryť prepis' : 'Zobraziť prepis'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn ghost small"
                  disabled={asked.has(i)}
                  onClick={() => setAsked((a) => new Set(a).add(i))}
                >
                  ❓ Doplňujúca otázka
                </button>
              </div>
              {asked.has(i) && extra && <p className="pripad-followup">🔎 {extra.followups[i]}</p>}
              <p className="doc-sign">vypovedal/a vlastnými slovami · podpis: <em>{c.suspects[i].split('–')[0].trim()}</em></p>
              <div className="pripad-actions">
                <span className="muted small">Komu veriť?</span>
                <button
                  type="button"
                  className={`pill${trust[i] === 'verim' ? ' active' : ''}`}
                  onClick={() => setTrust((t) => ({ ...t, [i]: 'verim' }))}
                >
                  ✅ Verím
                </button>
                <button
                  type="button"
                  className={`pill${trust[i] === 'neverim' ? ' active' : ''}`}
                  onClick={() => setTrust((t) => ({ ...t, [i]: 'neverim' }))}
                >
                  🚩 Neverím
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'os' && (() => {
        const tlIdx = c.evidence.findIndex((e) => e.kind === 'Časová os')
        const tl = tlIdx >= 0 ? c.evidence[tlIdx] : null
        const events = tl ? [...tl.text.matchAll(/(\d{1,2}:\d{2})\s*([^·;.]+)/g)].map((m) => [m[1], m[2].trim()] as const) : []
        return (
          <article className="pripad-doc">
            <header className="doc-head"><span>ČASOVÁ OS · DOPLŇ SÁM</span><span>D-{String(tlIdx + 1).padStart(2, '0')}</span></header>
            <p className="muted small">Pri každom čase si zapíš zdroj – a hlavne to, či sa mu dá veriť.</p>
            {tl && opened.has(tlIdx) ? (
              <table className="doc-table timeline-table"><thead><tr><th>ČAS</th><th>ČO SA STALO</th><th>ZDROJ</th></tr></thead><tbody>
                {events.map(([t, what]) => <tr key={t + what}><td><strong>{t}</strong></td><td>{what}</td><td>D-{String(tlIdx + 1).padStart(2, '0')}</td></tr>)}
                {ownRows.map((r, i) => <tr key={i} className="own-row"><td><strong>{r.time}</strong></td><td>{r.what}</td><td>vlastná poznámka</td></tr>)}
              </tbody></table>
            ) : (
              <p className="doc-sealed">🔒 Časová os je zapečatená. Sprístupní sa po otvorení dôkazu Časová os v záložke Dôkazy.</p>
            )}
            <div className="own-row-form">
              <input value={ownTime} onChange={(e) => setOwnTime(e.target.value)} placeholder="čas, napr. 23:40" maxLength={12} aria-label="Čas vlastného záznamu" />
              <input value={ownWhat} onChange={(e) => setOwnWhat(e.target.value)} placeholder="čo sa stalo podľa vás…" maxLength={120} aria-label="Vlastný záznam do časovej osi" />
              <button type="button" className="btn ghost small" disabled={!ownTime.trim() || !ownWhat.trim()} onClick={() => { setOwnRows((r) => [...r, { time: ownTime.trim(), what: ownWhat.trim() }]); setOwnTime(''); setOwnWhat('') }}>✏️ Doplniť</button>
            </div>
          </article>
        )
      })()}

      {tab === 'nastenka' && (
        <div className="pripad-board">
          <p><strong>📌 Nástenka</strong> – pripnuté dôkazy spojené červenou niťou. Kľúčové nájdené {keyFound}/{extra?.key.length ?? 0}.</p>
          <div className="pripad-board-suspects">
            {c.suspects.map((s, i) => (
              <article key={s} className="pripad-board-suspect">
                <SuspectFace name={s} index={i} />
                <strong>{s}</strong>
                <span>{trust[i] === 'neverim' ? '🚩 PODOZRIVÝ?' : trust[i] === 'verim' ? '✅ dôveryhodný' : '❔ bez názoru'}</span>
              </article>
            ))}
          </div>
          {pinned.size === 0 && <p>Zatiaľ žiadny pripnutý dôkaz. Dôkazy pripnete v záložke Dôkazy.</p>}
          {[...pinned].map((i, pos) => (
            <div key={i}>
              {pos > 0 && <div className="pripad-string" aria-hidden="true" />}
              <article className="pripad-card pinned">
                <header><span>{c.evidence[i].icon} {c.evidence[i].kind}</span><span className="pripad-stamp">DÔKAZ</span></header>
                <Exhibit kind={c.evidence[i].kind} icon={c.evidence[i].icon} text={c.evidence[i].text} scene={sceneFor(`${c.title} ${c.place} ${c.intro}`)} time={c.time} />
                <p>{c.evidence[i].text}</p>
              </article>
            </div>
          ))}
          <label>
            Poznámky detektívov
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="Kto klame? Čo nesedí s časovou osou?" />
          </label>
        </div>
      )}

      {tab === 'obvinit' && !result && (
        <div className="pripad-accuse">
          <p>⚖️ Obvinenie máte len <strong>1 pokus</strong>. Čiastočné body za každú správnu časť, bonus za rýchlosť, trest za zlé časti.</p>
          <div className="accuse-progress" aria-label="Vyplnené časti obvinenia">
            {(['culprit','method','motive','place','time'] as const).map((k) => <span key={k} className={choice[k] ? 'done' : ''} />)}
          </div>
          <p className="muted small">Vyplnené {Object.values(choice).filter(Boolean).length}/5 častí obvinenia. Pred podaním si skontrolujte nástenku.</p>
          {([
            ['culprit', 'Páchateľ', c.suspects],
            ['method', 'Spôsob', c.methods],
            ['motive', 'Motív', c.motives],
            ['place', 'Miesto', c.places],
            ['time', 'Čas', c.times],
          ] as const).map(([key, label, opts]) => (
            <div key={key} className="accuse-step">
              <p className="label">{label}</p>
              <div className="pills">
                {opts.map((o) => (
                  <button
                    key={o}
                    type="button"
                    className={`pill${choice[key] === o ? ' active' : ''}`}
                    onClick={() => setChoice((ch) => ({ ...ch, [key]: o }))}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Envelope
            label="RIEŠENIE"
            sub={!choice.culprit || !choice.method || !choice.motive || !choice.place || !choice.time ? 'vyplňte všetkých 5 častí a obálka sa otvorí' : 'podať obvinenie a otvoriť obálku'}
            disabled={!choice.culprit || !choice.method || !choice.motive || !choice.place || !choice.time}
            onClick={accuse}
          />
        </div>
      )}

      {result && (
        <div className="pripad-result">
          <p className={`result-stamp ${result.score >= 80 ? 'solved' : 'unsolved'}`}>{result.score >= 80 ? 'VYRIEŠENÉ' : 'ODHALENIE'}</p>
          <h3>{result.score >= 80 ? '🎉 Prípad vyriešený!' : '🗂️ Odhalenie prípadu'}</h3>
          <p className="pripad-stars" aria-label={`Hodnotenie ${stars} z 5`}>{'⭐'.repeat(stars)}{'☆'.repeat(5 - stars)}</p>
          <p><strong>{result.score} {bodWord(result.score)}</strong> (vrátane bonusu za rýchlosť a odpočtu nápovedí)</p>
          <ul>
            {result.parts.map(([n, ok]) => <li key={n}>{ok ? '✅' : '❌'} {n}</li>)}
          </ul>
          <p><strong>Páchateľ:</strong> {c.suspects[c.culprit]} · {c.method} · {c.motive} · {c.place} · {c.time}</p>
          {extra && (
            <p>
              🤥 Klamala výpoveď: <strong>{c.suspects[extra.lie]}</strong>
              {trust[extra.lie] === 'neverim' ? ' – správne ste jej/mu neverili! 🚩' : trust[extra.lie] === 'verim' ? ' – a vy ste jej/mu verili…' : ''}
              <br />🗝️ Kľúčové dôkazy: {extra.key.map((i) => c.evidence[i].kind).join(', ')} (našli ste {keyFound}/{extra.key.length})
            </p>
          )}
          <article className="pripad-doc solution-letter"><header className="doc-head"><span>OBÁLKA S RIEŠENÍM · OTVORENÁ</span></header><p>{c.reveal}</p></article>
          <button type="button" className="btn primary" onClick={() => setCaseIdx(null)}>Ďalší prípad</button>
        </div>
      )}
      {zoom !== null && (
        <div className="pripad-lightbox" role="dialog" aria-modal="true" aria-label="Zväčšený dôkaz" onClick={() => setZoom(null)}>
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>{c.evidence[zoom].icon} D-{String(zoom + 1).padStart(2, '0')} · {c.evidence[zoom].kind}</strong>
              <button type="button" className="btn ghost small" onClick={() => setZoom(null)}>✕ Zavrieť</button>
            </header>
            <Exhibit kind={c.evidence[zoom].kind} icon={c.evidence[zoom].icon} text={c.evidence[zoom].text} scene={sceneFor(`${c.title} ${c.place} ${c.intro}`)} time={c.time} />
            <p>{c.evidence[zoom].text}</p>
          </div>
        </div>
      )}
    </section>
  )
}
