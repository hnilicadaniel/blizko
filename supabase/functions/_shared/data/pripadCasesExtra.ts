// Prípad večera – prípady č. 11–50 (20. 12. 2026), vytvorené podľa zaklikanej brožúry.
// Serverová kópia (presunuté z klienta 26. 12. 2026): prípady ani
// riešenia nesmú byť v klientskom bundle, klient ich dostáva len
// cez game-api akcie za PIN tokenom (../pripad.ts).
// Príbehy prekopané 31. 12. 2026: dôkazy nemenujú páchateľa,
// dedukcia ide cez nepriame stopy, výpovede a časovú os.

export const CASES_11_20 = [
  {
    title: "Zmiznutý náhrdelník v hoteli Aurora",
    intro: "Večera v hoteli Aurora bola v plnom prúde, keď hostka z izby 214 zistila, že diamantový náhrdelník z jej trezora zmizol. Dvere neboli vypáčené, balkón zostal zamknutý a na chodbe sa pohybovali len zamestnanci. Niekto presne vedel, kedy bude izba prázdna.",
    suspects: [
      "Ema Vargová – recepčná",
      "Tomáš Belko – hotelový údržbár",
      "Nina Hrušková – chyžná",
      "Peter Slávik – organizátor večierka"
    ],
    culprit: 1,
    method: "Vnikol do izby náhradnou kartou údržby a náhrdelník vzal z trezora",
    methods: [
      "Vnikol do izby náhradnou kartou údržby a náhrdelník vzal z trezora",
      "Vyliezol do izby cez balkón zo susednej izby",
      "Ukradol náhrdelník hostke priamo počas večere",
      "Prezliekol sa za chyžnú a vošiel s upratovacím vozíkom"
    ],
    motive: "Chcel splatiť dlh z hazardných hier",
    motives: [
      "Chcel náhrdelník darovať svojej partnerke",
      "Chcel splatiť dlh z hazardných hier",
      "Chcel poškodiť povesť hotela",
      "Chcel náhrdelník predať ako rodinný šperk"
    ],
    place: "Izba 214",
    places: [
      "Hotelová reštaurácia",
      "Izba 214",
      "Recepcia",
      "Hotelová garáž"
    ],
    time: "20:40",
    times: [
      "18:15",
      "19:30",
      "20:40",
      "22:05"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Pri trezore zostal odtlačok pracovnej podrážky, ktorej v päte chýba jeden klin, a kvapka čierneho maziva. Stopa vedie od dverí k trezoru a späť, nie k balkónu."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na vnútornej strane dvierok trezora je čiastočný odtlačok palca s jazvou v tvare háčika cez bruško. V odtlačku sú zvyšky čierneho maziva, aké sa používa pri kotloch."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa veriteľovi z 19:12 znie: „Do piatka zoženiem všetko. Dnes večer, keď hostia odídu na večeru, to vybavím.“ Telefón sa v tom čase pripojil na wifi dielne údržby."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 20:39 zachytila postavu v pracovnom overale a šiltovke s debnou náradia vstupovať do izby 214. O 20:44 odchádza tou istou chodbou, debnu drží oboma rukami a mierne kríva na ľavú nohu."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Na rukavici veľkosti XL nájdenej v služobnej chodbe sú kovové piliny z trezora a čierne mazivo z kotolne. Rukavica je pre chyžné aj recepčnú príliš veľká."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Služobná chodba spája dielňu údržby s druhým poschodím mimo recepcie a výťahu pre hostí. Balkón susednej izby bol zamknutý zvnútra, takže tadiaľ nikto vojsť nemohol."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Záznam prístupov ukazuje o 20:39 použitie karty údržby číslo 7, jedinej karty, ktorá otvára aj kotolňu. Karty chyžných majú iný prefix a v ten večer izbu 214 neotvorili."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "20:15 sa začala večera, recepčná bola celý čas na recepcii pred kamerou a chyžná upratovala prvé poschodie s kolegyňou. Organizátor prednášal hosťom od 20:35 do 20:50, kým kotolňa, kde mala prebiehať oprava, bola o 20:40 prázdna a kotol bežal normálne."
      }
    ],
    statements: [
      "Od 20:00 do 21:00 som bola na recepcii a kartu údržby som nikomu nevydala, visí v dielni. Organizátora som o 20:10 videla ísť na druhé poschodie po mikrofón, ale pred večerou sa vrátil.",
      "Od 20:30 do 20:50 som v kotolni opravoval kotol a na druhé poschodie som vôbec nešiel. Debnu náradia som mal celý čas pri sebe v kotolni.",
      "Izbu 214 som upratovala ráno, večer som od 20:30 do 20:50 bola s kolegyňou na prvom poschodí. Moja karta otvára len izby na prvom poschodí a sponka pri trezore mi tam mohla vypadnúť ráno.",
      "Vedieť o náhrdelníku som vedel, hostka mi ho ukázala pred večerou, a o 20:10 som bol na druhom poschodí po mikrofón. Od 20:35 do 20:50 som však prednášal pred všetkými hosťami v reštaurácii."
    ],
    reveal: "Páchateľom je Tomáš Belko, hotelový údržbár. Kým hostia večerali, prešiel služobnou chodbou, o 20:39 otvoril izbu 214 kartou údržby číslo 7 a náhrdelník vzal z trezora, aby ho predal a splatil hazardný dlh. Jazva v odtlačku, mazivo, krívanie na kamere a karta otvárajúca aj kotolňu ukazujú naňho, hoci tvrdil, že opravoval kotol. Sponka chyžnej pochádzala z ranného upratovania, organizátor bol na poschodí ešte pred večerou a recepčná kartu údržby vôbec nevydáva."
  },
  {
    title: "Strieborný pohár zo školskej vitríny",
    intro: "Počas vyučovania zmizol z vitríny pri telocvični strieborný pohár, ktorý škola získala pred päťdesiatimi rokmi. Sklo zostalo celé, zámka nebola rozbitá a chodba bola takmer prázdna. Pohár mal o týždeň stáť na výstave k výročiu školy.",
    suspects: [
      "Zuzana Malá – riaditeľka školy",
      "Andrej Kmeť – učiteľ informatiky",
      "Milan Drevko – školník",
      "Sofia Rácová – maturantka"
    ],
    culprit: 2,
    method: "Odomkol vitrínu duplikátom kľúča a pohár odniesol v taške na náradie",
    methods: [
      "Rozbil sklo vitríny a pohár vytiahol rukou",
      "Ukradol pohár počas školského plesu",
      "Odomkol vitrínu duplikátom kľúča a pohár odniesol v taške na náradie",
      "Vymenil pohár za plastovú napodobeninu"
    ],
    motive: "Chcel pohár predať zberateľovi a splatiť pôžičku",
    motives: [
      "Chcel pohár vystaviť vo svojej triede",
      "Chcel sa pomstiť riaditeľke za zlé známky",
      "Chcel pohár predať zberateľovi a splatiť pôžičku",
      "Chcel pohár roztaviť na výrobu šperkov"
    ],
    place: "Vitrína pri telocvični",
    places: [
      "Riaditeľňa",
      "Počítačová učebňa",
      "Vitrína pri telocvični",
      "Školská jedáleň"
    ],
    time: "10:15",
    times: [
      "07:45",
      "10:15",
      "12:30",
      "15:50"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na zámke vitríny sú čerstvé škrabance a kovový prach, ale sklo ani rám nie sú poškodené. Vitrína sa teda otvorila kľúčom, nie násilím."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na vnútornej strane skla je odtlačok prsta v zelenej farbe, akou sa v to ráno natierali lavičky na dvore. Odtlačok je čerstvý a farba ešte nebola úplne suchá."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa zberateľovi z 09:48 znie: „Pohár bude dnes po desiatej voľný, cena platí, odovzdanie mimo školy.“ Telefón sa pripojil na školskú wifi v dielni školníka."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 10:12 zachytila postavu v pracovnom plášti so záplatou na lakti pri vitríne, tvár má odvrátenú od kamery. O 10:15 odchádza s veľkou taškou na náradie, ktorá jej teraz viditeľne ťahá rameno nadol."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Na popruhu tašky nájdenej pri dielni sú drobné častice striebra a zelená farba z lavičiek. Striebro zodpovedá povrchu chýbajúceho pohára."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Dielňa školníka susedí s vitrínou a chodba pred ňou je v slepom uhle kamery pri vchode. Z počítačovej učebne ani z triedy skúšky sa k vitríne nedá dostať bez prechodu okolo kamery."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Podľa zoznamu kľúčov existujú len dva duplikáty kľúča od vitríny. Riaditeľkin bol zapečatený v trezore a pečať je neporušená, druhý bol vydaný do dielne školníka."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Riaditeľka bola od 10:00 do 10:30 na porade, učiteľ informatiky učil od 09:55 do 10:40 a maturantka písala skúšku od 10:00 do 11:00. Rebrík na strechu zostal zamknutý v dielni a strecha bola po daždi nedotknutá."
      }
    ],
    statements: [
      "Od 10:00 do 10:30 som bola na porade s učiteľmi a môj duplikát kľúča bol zapečatený v trezore. Pečať si môžete skontrolovať, je neporušená.",
      "Celé dopoludnie som učil informatiku, od 09:55 do 10:40 som bol v počítačovej učebni so žiakmi. Záznam z učebne aj žiaci to potvrdia, hoci som sa ráno pri vitríne zastavil.",
      "Od desiatej som kontroloval strechu a k vitríne som sa ani nepriblížil. Tašku na náradie som niesol len do dielne, pohár som v nej nemal.",
      "Písala som maturitnú skúšku od 10:00 do 11:00 v triede plnej spolužiakov a z triedy som nevyšla. Ráno som sa pri vitríne fotila, preto tam môžu byť moje stopy, ale pohár som nevzala."
    ],
    reveal: "Páchateľom je Milan Drevko, školník. O 10:12 odomkol vitrínu duplikátom kľúča vydaným do jeho dielne a pohár odniesol v taške na náradie, aby ho predal zberateľovi a splatil pôžičku. Zelená farba v odtlačku, záplata na plášti, správa z wifi dielne a zamknutý rebrík vyvracajú jeho tvrdenie o streche. Riaditeľkin kľúč zostal zapečatený, učiteľ učil a maturantka písala skúšku; jej ranná fotografia pri vitríne bola len falošná stopa."
  },
  {
    title: "Prázdna obálka vo vlaku",
    intro: "Cestujúca nechala v kupé číslo 6 kabát s obálkou plnou hotovosti a odišla do jedálenského vozňa. Keď sa vrátila, obálka ležala na svojom mieste, no bola prázdna. Vlak medzitým nikde nezastavil a kupé nikto nemal otvoriť.",
    suspects: [
      "Róbert Vlk – sprievodca",
      "Helena Szabóová – cestujúca",
      "Ivan Petrák – čašník v jedálenskom vozni",
      "Laura Benková – študentka"
    ],
    culprit: 0,
    method: "Počas kontroly lístkov vymenil obálku s peniazmi za rovnakú prázdnu obálku",
    methods: [
      "Počas kontroly lístkov vymenil obálku s peniazmi za rovnakú prázdnu obálku",
      "Rozrezal cestujúcej tašku počas zastávky",
      "Ukradol peniaze z pokladne jedálenského vozňa",
      "Vzal obálku z batožinového priestoru nad sedadlami"
    ],
    motive: "Chcel zaplatiť drahú opravu svojho auta",
    motives: [
      "Chcel zaplatiť drahú opravu svojho auta",
      "Chcel peniaze darovať charite",
      "Chcel sa pomstiť cestujúcej za sťažnosť",
      "Chcel si kúpiť lístok na dovolenku"
    ],
    place: "Kupé číslo 6",
    places: [
      "Kupé číslo 6",
      "Jedálenský vozeň",
      "Nástupište stanice",
      "Batožinový vozeň"
    ],
    time: "18:22",
    times: [
      "17:10",
      "18:22",
      "19:05",
      "20:40"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Prázdna obálka má iný odtieň papiera a chýba na nej malá pečiatka, ktorú mala pôvodná obálka v rohu. Na chlopni je modrá čiara od služobného pera."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na vnútornej chlopni prázdnej obálky je odtlačok prsta v modrom atramente. Rovnakým atramentom sa značia skontrolované lístky v tomto vozni."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa do autoservisu zo 17:40 znie: „Opravu zaplatím zajtra v hotovosti, auto si prídem vyzdvihnúť po službe.“ Číslo v ten deň dostalo potvrdenie o službe v tomto vlaku."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera na chodbičke o 18:20 zachytila postavu v uniforme sprievodcu vstupovať do kupé číslo 6, tvár je mimo záberu. O 18:22 vychádza a v ruke drží dve podobné obálky."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Papier prázdnej obálky pochádza zo služobného bloku sprievodcov a atrament na nej je rovnaký ako na preštiknutých lístkoch z tohto vozňa. Bežné obálky cestujúcich taký papier nemajú."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Kupé číslo 6 leží hneď vedľa služobného oddielu sprievodcu a ďaleko od jedálenského vozňa. Čašník by musel prejsť okolo kamery na chodbičke, na zázname však nie je."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Rozpis služieb ukazuje, že v tomto vozni kontroloval lístky jediný sprievodca a čašník nemá kľúč od kupé. Posledný vozeň sa kontroloval až o 18:40."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Cestujúca sedela v jedálenskom vozni od 18:05 do 18:50, čašník tam obsluhoval hostí a študentka mala v susednom kupé videohovor od 18:10 do 18:35. Kontrola lístkov v kupé číslo 6 prebehla o 18:20."
      }
    ],
    statements: [
      "O 18:22 som kontroloval lístky v poslednom vozni a do kupé číslo 6 som vôbec nevstúpil. Obálky som sa nedotkol, cestujúcu som videl len pri nástupe.",
      "Obálku s malou pečiatkou v rohu som nechala vo vrecku kabáta a od 18:05 do 18:50 som sedela v jedálenskom vozni. Čašník mi tam nosil čaj a videl ma celý čas.",
      "Od 18:00 do 18:50 som obsluhoval hostí v jedálenskom vozni a do kupé som nešiel, kľúč od neho ani nemám. Cestujúca sedela pri okne a kabát nemala pri sebe.",
      "V susednom kupé som mala od 18:10 do 18:35 videohovor s mamou a z kupé som nevyšla. Na chodbičke som počula sprievodcu otvárať kupé číslo 6 a kontrolovať lístky."
    ],
    reveal: "Páchateľom je Róbert Vlk, sprievodca. Vopred si pripravil prázdnu obálku zo služobného bloku a o 18:20 ju počas kontroly lístkov v kupé číslo 6 vymenil za obálku s peniazmi, aby zaplatil opravu auta. Uniforma na kamere, atrament v odtlačku, papier zo služobného bloku a rozpis kontrol ukazujú naňho, hoci tvrdil, že bol v poslednom vozni. Študentka bola na videohovore, čašník nemal kľúč a cestujúca sedela v jedálenskom vozni."
  },
  {
    title: "Tri úle zmizli pred svitaním",
    intro: "Ráno chýbali na včelnici za stodolou tri plné úle a plot nebol poškodený. Psy v noci neštekali, akoby páchateľa poznali, a v blate zostali len stopy prívesu. Med z úľov mal ísť na predaj do mesta.",
    suspects: [
      "Marek Hrabovský – správca farmy",
      "Lucia Farkašová – veterinárka",
      "Ondrej Pál – susedný farmár",
      "Viktor Sýkora – sezónny pracovník"
    ],
    culprit: 3,
    method: "Naložil úle na príves a odviezol ich cez zadnú bránu po poľnej ceste",
    methods: [
      "Odniesol úle jeden po druhom cez hlavný dvor",
      "Ukryl úle v stodole pod senom",
      "Vypustil včely a úle spálil",
      "Naložil úle na príves a odviezol ich cez zadnú bránu po poľnej ceste"
    ],
    motive: "Chcel včelstvá aj med predať kupcovi z mesta",
    motives: [
      "Chcel včely zachrániť pred chorobou",
      "Chcel sa pomstiť susedovi za spor o plot",
      "Chcel med rozdať deťom v dedine",
      "Chcel včelstvá aj med predať kupcovi z mesta"
    ],
    place: "Včelnica za stodolou",
    places: [
      "Hlavný dvor farmy",
      "Maštaľ",
      "Sklad krmiva",
      "Včelnica za stodolou"
    ],
    time: "04:50",
    times: [
      "22:10",
      "00:35",
      "04:50",
      "07:20"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "V blate pri zadnej bráne sú stopy prívesu s jedným výrazne opotrebovaným kolesom, ktorému chýba kus vzoru. Vedľa nich je odtlačok čižmy veľkosti 45 s hlbokým zárezom v päte."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na zámke zadnej brány je čerstvý odtlačok prsta vo vosku a mede. Odtlačok patrí ruke, ktorá v tú noc manipulovala s úľmi bez rukavíc."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa kupcovi z 04:12 znie: „Tri úle budú pred svitaním pri zadnej bráne, príves je pripravený.“ Telefón sa pripojil na wifi ubytovne sezónnych pracovníkov."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 04:50 zachytila príves a postavu v žltej pracovnej bunde s reflexným pruhom pri zadnej bráne, tvár je zakrytá kapucňou. Psy pri bráne neštekali, len vrteli chvostmi."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Na prívesnej ploche prívesu zaparkovaného pri ubytovni pracovníkov sa našli vosk a peľ z chýbajúcich úľov. Pneumatika prívesu má presne to opotrebované koleso zo stôp v blate."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Poľná cesta od zadnej brány obchádza dedinu a vedie priamo k hlavnej ceste. Hlavný dvor farmy sníma kamera, na jej zázname v tú noc nikto nie je."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Kód od zadnej brány poznali podľa evidencie len správca farmy a sezónny pracovník. Kód bol zadaný o 04:44, šesť minút pred záznamom kamery."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Správca bol od 04:30 do 05:10 doma pred kamerou pri vchode, veterinárka ošetrovala kravu na inej farme od 04:00 do 05:30 a susedný farmár staval stánok na trhu od 04:00. Posteľ v ubytovni pracovníkov bola ráno nedotknutá a budík na nej zvonil o 04:00."
      }
    ],
    statements: [
      "Celú noc som bol doma a kamera pri vchode ma zachytila až ráno o šiestej. Kód zadnej brány som nikomu inému nedal, okrem sezónneho pracovníka ho poznám len ja.",
      "Mala som nočnú pohotovosť na farme v susednej dedine a od 04:00 do 05:30 som liečila chorú kravu. O úľoch som vedela, lebo som včely kontrolovala pre chorobu, ale v tú noc som na farme nebola.",
      "Od štvrtej som chystal stánok na rannom trhu a staval som ho s dvoma susedmi. So správcom máme spor o plot a príves mám tiež, ale moje kolesá sú nové a na trhu ma videlo veľa ľudí.",
      "Celú noc som spal v ubytovni a k včelnici som sa nepriblížil. Príves som v noci nepoužil, stál zaparkovaný pri ubytovni."
    ],
    reveal: "Páchateľom je Viktor Sýkora, sezónny pracovník. O 04:44 zadal kód zadnej brány, naložil tri úle na príves pri ubytovni a o 04:50 ich odviezol po poľnej ceste, aby včelstvá aj med predal kupcovi z mesta. Opotrebované koleso, správa z wifi ubytovne, vosk na prívese a nedotknutá posteľ vyvracajú jeho tvrdenie o spánku. Susedov príves má nové kolesá a bol na trhu, veterinárka ošetrovala kravu a správca bol doma pred kamerou; psy neštekali, lebo pracovníka poznali."
  },
  {
    title: "Zlatá minca, ktorá nebola zlatá",
    intro: "Pri pravidelnej kontrole v múzeu sa ukázalo, že vzácna zlatá minca vo vitríne je len pozlátená kópia. Originál zmizol bez rozbitia skla a alarm mlčal. Minca mala o týždeň cestovať na výstavu do zahraničia.",
    suspects: [
      "Pavel Urban – kurátor zbierky",
      "Klára Nemcová – reštaurátorka",
      "David Roth – nočný strážnik",
      "Miriam Balogová – sprievodkyňa"
    ],
    culprit: 1,
    method: "Počas čistenia nahradila originál pozlátenou kópiou",
    methods: [
      "Rozbila vitrínu v noci a mincu vzala",
      "Počas čistenia nahradila originál pozlátenou kópiou",
      "Ukradla mincu návštevníkovi z vrecka",
      "Vymenila mincu počas výstavy v inom meste"
    ],
    motive: "Súkromný zberateľ jej sľúbil veľkú odmenu za originál",
    motives: [
      "Chcela mincu nosiť ako prívesok",
      "Súkromný zberateľ jej sľúbil veľkú odmenu za originál",
      "Chcela dokázať, že múzeum má slabú ochranu",
      "Chcela mincu darovať škole"
    ],
    place: "Depozitár mincí",
    places: [
      "Vstupná hala múzea",
      "Depozitár mincí",
      "Kaviareň múzea",
      "Parkovisko pred múzeom"
    ],
    time: "15:30",
    times: [
      "09:00",
      "12:15",
      "15:30",
      "23:45"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Hrana kópie nemá drobný zárez, ktorý je na všetkých fotografiách originálu. Na okraji kópie je čerstvé lepidlo z podložky vitríny."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Vo vnútri vitríny je odtlačok prsta v čistiacom prostriedku na kovy s vôňou klinčekov. Taký prostriedok sa používa len v reštaurátorskej dielni, ostatní zamestnanci pracujú v rukaviciach."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa zberateľovi z 15:42 znie: „Originál je už vonku, odmenu chcem v hotovosti a bez dokladu.“ Telefón sa pripojil na wifi reštaurátorskej dielne."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 15:28 zachytila postavu v bielom plášti s podnosom na čistenie mincí vstupovať do depozitára, tvár zakrývajú vlasy. O 15:34 odchádza a podnos má zakrytý handričkou."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Kópia je z pozlátenej mosadze a na pinzete z reštaurátorskej dielne sa našli čiastočky zlata z originálu. Čistiaci prostriedok na pinzete vonia klinčekmi rovnako ako odtlačok vo vitríne."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Depozitár mincí susedí s reštaurátorskou dielňou a má s ňou spoločné dvere bez kamery. Zo vstupnej haly by páchateľ musel prejsť okolo kamery pri pokladni."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Protokol o čistení z 15:30 podpísala pracovníčka reštaurátorskej dielne a minca po jej práci nebola znovu odvážená. Kurátor protokol v ten deň vôbec neschvaľoval."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Kurátor prednášal návštevníkom od 15:00 do 16:00, sprievodkyňa sprevádzala školskú skupinu celé popoludnie a nočný strážnik nastupoval až o 22:00. Alarm depozitára bol v noci zapnutý a nikto ho nespustil."
      }
    ],
    statements: [
      "Od 15:00 do 16:00 som prednášal návštevníkom a do depozitára som vôbec nešiel. Protokol o čistení som v ten deň nepodpisoval, hoci mám k zbierke prístup.",
      "Mincu som o 15:30 len fotografovala cez sklo a vitrínu som neotvárala. Biely plášť nosím pri práci, ale podnos som v ten deň nemala.",
      "Do práce som nastúpil až o desiatej večer a alarm bol celý čas zapnutý. Kľúče od depozitára mám, ale popoludní som bol doma a kamera pri vchode ma zachytila až večer.",
      "Sprevádzala som školskú skupinu po expozícii celé popoludnie, deti aj učiteľka to potvrdia. Pri vitríne som bola ráno, preto tam môžu byť moje stopy, ale popoludní som bola so skupinou."
    ],
    reveal: "Páchateľkou je Klára Nemcová, reštaurátorka. Počas čistenia o 15:30 vymenila zlatú mincu za pozlátenú kópiu a originál odniesla pod handričkou na podnose, lebo jej súkromný zberateľ sľúbil veľkú odmenu. Odtlačok v klinčekovom prostriedku, biely plášť na kamere, zlaté čiastočky na pinzete a správa z wifi dielne ukazujú na ňu, hoci tvrdila, že len fotografovala cez sklo. Kurátor prednášal, sprievodkyňa bola so skupinou a strážnik nastúpil až v noci."
  },
  {
    title: "Tržba ukrytá v múke",
    intro: "Ráno chýbala v pekárni denná tržba z pokladničky v sklade múky. Dvere neboli vypáčené a v rozsypanej múke zostali stopy topánok. Peniaze mali ísť na výplaty, takže pekáreň čakalo ťažké ráno.",
    suspects: [
      "Anna Mlynarová – majiteľka pekárne",
      "Filip Duda – dodávateľ múky",
      "Samuel Rigo – pomocný pekár",
      "Tereza Vránová – predavačka"
    ],
    culprit: 2,
    method: "Ukryl pokladničku do prázdneho vreca od múky a vyniesol ju zadným východom",
    methods: [
      "Rozbil pokladňu v predajni pred zákazníkmi",
      "Ukradol tržbu z auta majiteľky",
      "Ukryl pokladničku do prázdneho vreca od múky a vyniesol ju zadným východom",
      "Vzal peniaze z vrecka predavačky"
    ],
    motive: "Chcel si nazbierať na zálohu za vlastnú pekáreň",
    motives: [
      "Chcel zaplatiť pokutu za parkovanie",
      "Chcel peniaze požičať sestre",
      "Chcel si nazbierať na zálohu za vlastnú pekáreň",
      "Chcel kúpiť nový bicykel"
    ],
    place: "Sklad múky",
    places: [
      "Predajňa pekárne",
      "Parkovisko pred pekárňou",
      "Sklad múky",
      "Kancelária majiteľky"
    ],
    time: "05:10",
    times: [
      "03:30",
      "05:10",
      "06:45",
      "09:20"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "V múke na podlahe sú stopy topánok veľkosti 44, ktoré vedú od miesta pokladničky k zadnému východu. V jednej podrážke je zaseknutý klinec, ktorý zanecháva bodku v každej stope."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na veku pokladničky, ktorá sa našla prázdna za skladom, je odtlačok prsta v zmesi múky a maku. Taká zmes vzniká len pri miesení makového cesta v tejto pekárni."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa kamarátovi zo 04:58 znie: „Na zálohu za vlastnú pekáreň mi chýba už len posledná suma, dnes to vyriešim.“ Telefón sa pripojil na wifi pekárne."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 05:10 zachytila postavu v pekárskom odeve a čiapke pri zadnom východe s plným vrecom, ktoré drží oboma rukami. Prázdne vrecia sa pritom vynášajú až popoludní a jednou rukou."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Na rukavici nájdenej pri zadnom východe je zmes múky a maku rovnaká ako v odtlačku na veku pokladničky. Rukavica je veľká a patrí k pekárskym odevom."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Sklad múky má vlastný zadný východ, ktorý nie je vidieť z predajne ani z ulice. Z predajne by páchateľ musel prejsť okolo kamery pri pokladni."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Podľa večernej inventúry prevzal pokladničku na uloženie do skladu pomocný pekár na rannej smene. Dodávateľ múky prístup do skladu nemá a predavačka nemá kľúč od skladu."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Majiteľka bola v noci doma, dodávateľ dodal múku až o 06:00 podľa GPS auta a predavačka prišla o 05:40 pred kamerou. Miesič cesta bol od 05:05 do 05:20 vypnutý, hoci cesto malo v tom čase kysnúť pod dohľadom."
      }
    ],
    statements: [
      "Večer som pokladničku odovzdala na uloženie do skladu a potom som odišla domov. Poistku mám, ale tržba mala ísť na výplaty a jej strata by pekáreň poškodila.",
      "Múku som doviezol až o šiestej, záznam GPS z auta to potvrdí, a do skladu som nevstúpil. Kľúč od dvora mám, ale od skladu múky nie.",
      "Od piatej som miesil cesto pri miesiči a do skladu múky som vôbec nešiel. Vrece, ktoré som vynášal, bolo prázdne a ľahké.",
      "Do práce som prišla o 05:40 a pokladnička už chýbala, sklad bol otvorený. Kľúč od skladu nemám a dlh, ktorý mám, splácam z výplaty."
    ],
    reveal: "Páchateľom je Samuel Rigo, pomocný pekár. Pokladničku, ktorú večer prevzal na uloženie, ukryl do prázdneho vreca od múky a o 05:10 ju vyniesol zadným východom, aby si nazbieral na zálohu za vlastnú pekáreň. Odtlačok v múke s makom, kamera s plným vrecom a inventúra ukazujú naňho a vypnutý miesič vyvracia jeho tvrdenie, že miesil cesto. Dodávateľ prišiel až o šiestej, predavačka o 05:40 a majiteľka bola doma."
  },
  {
    title: "Bedňa, ktorá odplávala navyše",
    intro: "Z prístavného móla číslo 3 zmizla v noci bedňa s drahou elektronikou. V systéme bola zapísaná ako prázdne obaly, no jej hmotnosť tomu vôbec nezodpovedala. Ráno mala bedňa odísť colnou kontrolou.",
    suspects: [
      "Boris Kráľ – žeriavnik",
      "Eva Lindnerová – colná deklarantka",
      "Martin Szabó – kapitán nákladnej lode",
      "Petra Hudecová – skladníčka"
    ],
    culprit: 0,
    method: "Žeriavom preložil bedňu na loď komplica a v systéme ju označil ako prázdne obaly",
    methods: [
      "Žeriavom preložil bedňu na loď komplica a v systéme ju označil ako prázdne obaly",
      "Odniesol bedňu na chrbte cez hlavnú bránu",
      "Ukryl bedňu pod plachtu v sklade",
      "Zhodil bedňu do vody pri móle"
    ],
    motive: "Mal dostať podiel z predaja ukradnutej elektroniky",
    motives: [
      "Mal dostať podiel z predaja ukradnutej elektroniky",
      "Chcel elektroniku darovať škole",
      "Chcel sa pomstiť kapitánovi za hádku",
      "Chcel bedňu použiť ako nábytok"
    ],
    place: "Mólo číslo 3",
    places: [
      "Mólo číslo 3",
      "Colná kancelária",
      "Paluba nákladnej lode",
      "Prístavný sklad"
    ],
    time: "23:15",
    times: [
      "20:00",
      "21:40",
      "23:15",
      "02:30"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na mieste bedne zostal popruh s modrou značkou, akú používa len obsluha veľkého žeriavu. Na popruhu je čerstvá farba z háku žeriavu."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na odrezanej plombe bedne je odtlačok prsta v hydraulickom oleji. Taký olej sa používa len v kabíne veľkého žeriavu, nie v sklade ani v colnej kancelárii."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa kapitánovi cudzej lode z 22:50 znie: „Bedňa bude o 23:15 na tvojej palube, v systéme ju označím ako obaly.“ Telefón sa pripojil na wifi kabíny žeriavu."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 23:15 zachytila veľký žeriav, ako presúva ťažkú bedňu z móla číslo 3 na čakajúcu loď. V kabíne žeriavu svieti svetlo a vidno siluetu s prilbou obsluhy."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Na nájdenej bedni je farba z háku veľkého žeriavu a hydraulický olej rovnaký ako v odtlačku na plombe. Bedňa sa teda presúvala žeriavom, nie ručne."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Mólo číslo 3 leží mimo dosahu colného skenera a v noci je tam len obsluha žeriavu. Z prístavného skladu sa k mólu dá dostať len cez bránu s kamerou."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Záznam žeriavu ukazuje prihlásenie obsluhy veľkého žeriavu o 23:08 a hmotnosť bedne 180 kilogramov zapísanú ako prázdne obaly. Colná deklarantka systém žeriavu neovláda a skladníčka k nemu nemá prístup."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Colná deklarantka bola celý večer v colnej kancelárii pred kamerou, kapitán zapisoval denník na svojej lodi s posádkou a skladníčka robila inventúru v sklade s kolegom. Odpočinková miestnosť obsluhy žeriavu bola o 23:15 prázdna."
      }
    ],
    statements: [
      "Žeriav celú noc stál a ja som spal v odpočinkovej miestnosti. Záznam žeriavu musí patriť niekomu inému, moje prihlásenie mohol použiť ktokoľvek.",
      "Celý večer som bola v colnej kancelárii pred kamerou a spracovávala doklady. Doklady k bedni som podpísala ešte pred polnocou, ale systém žeriavu neovládam.",
      "Bol som na svojej lodi a písal lodný denník, posádka to potvrdí. Cudzia loď, ktorá odplávala po 23:15, nebola moja a s kapitánom som sa hádal len o miesto pri móle.",
      "Robila som inventúru v sklade spolu s kolegom až do polnoci a bedňu sme tam nevideli. K žeriavu prístup nemám, modré popruhy používa len jeho obsluha."
    ],
    reveal: "Páchateľom je Boris Kráľ, žeriavnik. O 23:08 sa prihlásil do systému veľkého žeriavu, o 23:15 preložil bedňu na loď komplica a v systéme ju skryl ako prázdne obaly, lebo mal dostať podiel z predaja elektroniky. Správa z wifi kabíny, kamera so žeriavom a záznam o hmotnosti 180 kilogramov ukazujú naňho, hoci tvrdil, že spal. Deklarantka bola pred kamerou, kapitánova loď bola iná a skladníčka robila inventúru s kolegom."
  },
  {
    title: "Koruna zmizla počas prestávky",
    intro: "Počas prestávky premiérového predstavenia zmizla zo šatne hlavnej herečky zlatá koruna, najdôležitejšia rekvizita druhého dejstva. Bez nej hrozilo zrušenie premiéry pred plným hľadiskom. Dvere šatne neboli vypáčené.",
    suspects: [
      "Viktória Hroncová – hlavná herečka",
      "Adam Šimek – režisér",
      "Barbora Tóthová – garderobierka",
      "Oliver Fekete – náhradný herec"
    ],
    culprit: 3,
    method: "Počas prestávky ukryl korunu do rekvizitného kufra s dvojitým dnom",
    methods: [
      "Ukradol korunu priamo z javiska pred divákmi",
      "Predal korunu v divadelnom bufete",
      "Odniesol korunu cez hlavný vchod v taške",
      "Počas prestávky ukryl korunu do rekvizitného kufra s dvojitým dnom"
    ],
    motive: "Chcel sa pomstiť za to, že nedostal hlavnú úlohu, a zrušiť premiéru",
    motives: [
      "Chcel korunu darovať svojej dcére",
      "Chcel korunu predať zberateľovi",
      "Chcel korunu použiť na inú inscenáciu",
      "Chcel sa pomstiť za to, že nedostal hlavnú úlohu, a zrušiť premiéru"
    ],
    place: "Šatňa hlavnej herečky",
    places: [
      "Javisko",
      "Hľadisko divadla",
      "Divadelný bufet",
      "Šatňa hlavnej herečky"
    ],
    time: "20:05",
    times: [
      "18:30",
      "19:15",
      "20:05",
      "21:40"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Pri rekvizitnom kufri zostali zlaté trblietky z koruny a čerstvé škrabance na jeho zámke. V trblietkach je vlákno zeleného zamatu."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na vnútornej strane dvojitého dna kufra je odtlačok prsta v divadelnom líčidle. Líčidlo je rovnaké, aké používajú herci, nie garderobierka ani režisér."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa kamarátovi z 19:50 znie: „Premiéra bez koruny neprejde a režisér to oľutuje.“ Telefón sa pripojil na wifi zákulisia."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 20:05 zachytila postavu v kostýme náhradného kráľa so zeleným zamatovým plášťom, ako nesie rekvizitný kufor zo šatne hlavnej herečky. Tvár zakrýva plášť a koruna na hlave postavy chýba."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Na podšívke šatne sa našli vlákna zeleného zamatu z kostýmu náhradného herca a zlaté trblietky z koruny. Kostým hlavnej herečky je červený a garderobierka zamat nenosí."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Zákulisná chodba spája šatne mimo javiska a bufetu, takže páchateľ nemusel prechádzať pred divákmi. Z bufetu sa do šatní dá dostať len okolo kamery pri vchode."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Podľa zoznamu rekvizít bol kufor s dvojitým dnom pridelený náhradnému hercovi na jeho rekvizity. Garderobierka má iný kufor so zámkom a k dvojitému dnu kľúč nemá."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Hlavná herečka poskytovala od 20:00 do 20:15 rozhovor pred kamerami, režisér sedel v hľadisku s kritikmi a garderobierka šila kostým s kolegyňou. V bufete počas prestávky náhradného herca nikto nevidel a účtenky z bufetu jeho meno nemajú."
      }
    ],
    statements: [
      "Počas prestávky od 20:00 do 20:15 som poskytovala rozhovor novinárom pred kamerami a korunu som nechala v šatni. Predtým som ju mala na hlave celé prvé dejstvo.",
      "Celú prestávku som sedel v hľadisku a rozprával sa s kritikmi, do zákulisia som nešiel. S náhradným hercom sme sa hádali o hlavnú úlohu, ale premiéru som zrušiť nechcel.",
      "Šila som roztrhnutý kostým spolu s kolegyňou v garderóbe celú prestávku. Kufor s dvojitým dnom používa len náhradný herec, ja mám iný kufor so zámkom.",
      "Počas prestávky som bol v bufete a do šatní som vôbec nešiel. Kufor som niesol do skladu rekvizít ešte pred predstavením, koruna v ňom nebola."
    ],
    reveal: "Páchateľom je Oliver Fekete, náhradný herec. Počas prestávky o 20:05 vošiel v kostýme náhradného kráľa do šatne, ukryl korunu do kufra s dvojitým dnom a odniesol ho zákulisnou chodbou, aby zrušil premiéru a pomstil sa za stratenú hlavnú úlohu. Odtlačok v líčidle, zelený zamat na kamere aj v šatni a zoznam rekvizít ukazujú naňho, hoci tvrdil, že bol v bufete. Herečka bola pred kamerami, režisér v hľadisku a garderobierka šila s kolegyňou."
  },
  {
    title: "Rukopis, ktorý nahradila kópia",
    intro: "V knižnici sa ukázalo, že vzácny rukopis v študovni vzácnych tlačí je kvalitná kópia. Originál zmizol počas dňa a alarm pri východe mlčal. Rukopis mal o týždeň ísť na výstavu, takže zámena nemohla zostať skrytá.",
    suspects: [
      "Henrieta Poláková – knihovníčka",
      "Roman Ďuračka – archivár",
      "Cyril Mráz – bádateľ",
      "Diana Székelová – študentka"
    ],
    culprit: 2,
    method: "Vymenil rukopis za kópiu a originál ukryl do puzdra na notebook",
    methods: [
      "Rozbil vitrínu a rukopis vzal násilím",
      "Ukradol rukopis zo skladu počas noci",
      "Vymenil rukopis za kópiu a originál ukryl do puzdra na notebook",
      "Požičal si rukopis domov na falošný preukaz"
    ],
    motive: "Chcel originál predať súkromnému zberateľovi",
    motives: [
      "Chcel rukopis darovať univerzite",
      "Chcel z rukopisu odpísať báseň",
      "Chcel originál predať súkromnému zberateľovi",
      "Chcel rukopis zachrániť pred zničením"
    ],
    place: "Študovňa vzácnych tlačí",
    places: [
      "Vstupná hala knižnice",
      "Archív v suteréne",
      "Študovňa vzácnych tlačí",
      "Čitáreň časopisov"
    ],
    time: "14:20",
    times: [
      "10:00",
      "14:20",
      "16:45",
      "19:30"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na okraji strán kópie chýba vodoznak, ktorý má každá strana originálneho rukopisu. Okraje kópie sú čerstvo rezané a ešte voňajú tlačiarňou."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na ochrannom obale rukopisu je odtlačok prsta v modrom atramente z poznámkového pera. Také pero leží pri stole bádateľov, nie pri pulte knihovníčky."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa zberateľovi zo 14:35 znie: „Originál mám, stretnutie mimo knižnice ako sme sa dohodli.“ Telefón sa pripojil na wifi študovne vzácnych tlačí."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 14:20 zachytila muža v hnedom kabáte, ako vkladá hrubý zväzok do puzdra na notebook s nálepkou univerzity. Tvár zakrýva regál, ale puzdro aj kabát sú dobre viditeľné."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Atrament kópie je moderný a papier pochádza z tlačiarne v študovni, na rezačke zostali vlákna starého papiera z originálu. Kópia teda vznikla priamo v knižnici, nie vonku."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Študovňa vzácnych tlačí má jediný východ okolo pultu knihovníčky. Z archívu v suteréne sa do študovne dá dostať len cez tento východ."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Výpožičný lístok ukazuje, že rukopis bol v ten deň požičaný jedinému bádateľovi od 13:50 do 14:30 a vrátený bez kontroly vodoznaku. Knihovníčka ani archivár si ho v ten deň nepožičali."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Knihovníčka bola celé popoludnie pri pulte, archivár digitalizoval dokumenty s kolegom v suteréne a študentka sedela v skupinovej študovni pred kamerou. V študovni vzácnych tlačí bol od 14:15 do 14:25 len jeden čitateľ."
      }
    ],
    statements: [
      "Celé popoludnie som bola pri pulte a kontrolovala odchádzajúcich čitateľov. Rukopis si v ten deň požičal iba jeden bádateľ a vrátil ho až popoludní, vodoznak som pri vrátení neskontrolovala.",
      "Digitalizoval som dokumenty v archíve spolu s kolegom a študovňu som nenavštívil. Kľúče od archívu mám, ale rukopis som v ten deň v rukách nemal.",
      "Rukopis som vrátil ešte pred obedom a popoludní som v študovni nebol. Puzdro na notebook som mal prázdne, rukopis som doň nevkladal.",
      "Učila som sa v skupinovej študovni, kamera aj spolužiaci to potvrdia. Bádateľa v hnedom kabáte s puzdrom s nálepkou univerzity som videla v študovni ešte o 14:20."
    ],
    reveal: "Páchateľom je Cyril Mráz, bádateľ. Rukopis si požičal od 13:50, v študovni ho vymenil za kópiu vytlačenú na miestnej tlačiarni a o 14:20 originál odniesol v puzdre na notebook, aby ho predal súkromnému zberateľovi. Kamera s hnedým kabátom a puzdrom, moderný atrament kópie a výpožičný lístok ukazujú naňho, hoci tvrdil, že rukopis vrátil pred obedom. Knihovníčka bola pri pulte, archivár s kolegom v suteréne a študentka pred kamerou."
  },
  {
    title: "Pokladnička pod vianočným stromčekom",
    intro: "Počas rozsvietenia vianočného stromčeka zmizla zo stánku s medovníkmi charitatívna pokladnička plná príspevkov. Všetci pozerali na stromček a v snehu zostali len stopy medzi stánkami. Peniaze mali ísť deťom z detského domova.",
    suspects: [
      "Noemi Farkasová – predavačka medovníkov",
      "Hugo Baláž – predajca sviečok",
      "Karin Mészárosová – organizátorka trhu",
      "Leo Nagy – muzikant pri stromčeku"
    ],
    culprit: 1,
    method: "Počas rozsvietenia stromčeka vzal pokladničku a ukryl ju do krabice so sviečkami",
    methods: [
      "Ukradol pokladničku počas zatvárania trhu",
      "Počas rozsvietenia stromčeka vzal pokladničku a ukryl ju do krabice so sviečkami",
      "Vzal pokladničku z kancelárie organizátorky",
      "Odpojil pokladničku počas ohňostroja o polnoci"
    ],
    motive: "Chcel zaplatiť dlh za nájom svojho stánku",
    motives: [
      "Chcel peniaze rozdať hudobníkom",
      "Chcel zaplatiť dlh za nájom svojho stánku",
      "Chcel pokladničku darovať škole",
      "Chcel sa pomstiť organizátorke trhu"
    ],
    place: "Stánok s medovníkmi pri fontáne",
    places: [
      "Pódium pri stromčeku",
      "Stánok s medovníkmi pri fontáne",
      "Kancelária organizátorky",
      "Parkovisko za trhom"
    ],
    time: "19:30",
    times: [
      "17:00",
      "18:15",
      "19:30",
      "21:00"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "V snehu vedú stopy topánok s hviezdou v podrážke od stánku s medovníkmi priamo k stánku so sviečkami za fontánou. Stopy sú čerstvé a vedú len jedným smerom."
      },
      {
        icon: "🖐️",
        kind: "Odtlačok",
        text: "Na zámke pokladničky, ktorá sa našla prázdna za fontánou, je odtlačok prsta vo vosku. Voskom majú ruky len ľudia, ktorí celý deň manipulujú so sviečkami."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa správcovi trhu z 19:05 znie: „Dlh za nájom stánku zaplatím ešte dnes večer v hotovosti.“ Telefón sa pripojil na wifi stánku so sviečkami."
      },
      {
        icon: "🎥",
        kind: "Kamera",
        text: "Kamera o 19:30 zachytila postavu v červenej čiapke s brmbolcom pri stánku s medovníkmi, kým všetci ostatní pozerali na stromček. Postava nesie krabicu a odchádza smerom k fontáne."
      },
      {
        icon: "🧪",
        kind: "Laboratórium",
        text: "Na rukoväti pokladničky je vosk rovnaký ako sviečky z vedľajšieho stánku a na krabici za fontánou zostalo medovníkové korenie. Vosk aj korenie sa zmiešali, keď sa pokladnička ukrývala do krabice."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Stánok so sviečkami stojí hneď za fontánou v slepom uhle kamery pri pódiu. Od stánku s medovníkmi sa k nemu dá prejsť za pár sekúnd mimo záberu."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Podľa zoznamu dobrovoľníkov pomáhal zatvárať stánok s medovníkmi predajca sviečok a vedel, kde pokladnička stojí. Organizátorka ani muzikant prístup k pokladničke nemali."
      },
      {
        icon: "🕒",
        kind: "Časová os",
        text: "Predavačka medovníkov rozdávala čaj pred kamerou, organizátorka hovorila do mikrofónu pri stromčeku a muzikant hral na pódiu. Stánok so sviečkami bol od 19:25 do 19:40 zatvorený, hoci mal počas programu predávať."
      }
    ],
    statements: [
      "Pri rozsvietení stromčeka som rozdávala čaj návštevníkom pred kamerou a pokladnička stála pri pokladni. Predajca sviečok vedel, že tam zostáva aj počas programu, lebo mi pomáhal zatvárať stánok.",
      "Celý čas som predával sviečky vo svojom stánku a k medovníkom som nešiel. Krabicu so sviečkami som si pripravil na ráno, pokladničku som do nej nedával.",
      "Stála som pri stromčeku s mikrofónom a uvádzala program pred všetkými návštevníkmi. K pokladničke som prístup nemala a peniaze som počítala až po programe s predavačkou.",
      "Hral som na pódiu spolu s kapelou a videli ma stovky ľudí. Z pódia som videl, že stánok so sviečkami bol počas programu zatvorený a červenú čiapku s brmbolcom nosí predajca sviečok."
    ],
    reveal: "Páchateľom je Hugo Baláž, predajca sviečok. Využil rozsvietenie stromčeka, o 19:30 vzal pokladničku zo stánku s medovníkmi a ukryl ju do krabice so sviečkami za fontánou, aby zaplatil dlh za nájom stánku. Odtlačok vo vosku, červená čiapka na kamere, vosk na rukoväti a zatvorený stánok ukazujú naňho, hoci tvrdil, že predával sviečky. Predavačka bola pred kamerou, organizátorka pri mikrofóne a muzikant na pódiu."
  }
];

export const EXTRA_11_20 = [
  {
    lie: 1,
    key: [
      1,
      3,
      6
    ],
    followups: [
      "Karta číslo 7 patrí údržbe a otvára aj kotolňu; ja ju nevydávam a v dielni visí na háku pri dverách.",
      "Jazvu na palci mám z práce a trezorov sa pri opravách dotýkam, ale v izbe 214 som v ten večer nebol.",
      "Tomáš kríva na ľavú nohu od starého úrazu a minulý týždeň si v kotolni porezal palec. Mokré stopy pracovných topánok som videla smerom k služobnej chodbe.",
      "Z reštaurácie som počas prednášky nikoho s debnou nevidel, všetci hostia sedeli pri stoloch. Mikrofón som si bral z izby na druhom poschodí ešte pred večerou."
    ]
  },
  {
    lie: 2,
    key: [
      1,
      3,
      6
    ],
    followups: [
      "Záplatu na lakti má pracovný plášť školníka, nosí ho každý deň. Môj duplikát bol zapečatený a pečať je dodnes neporušená.",
      "Lavičky na dvore v to ráno natieral školník, ja som bol od 09:55 v učebni so žiakmi. Zelenú farbu mal na rukách ešte na obede.",
      "Tašku som niesol len do dielne a bola v nej len vŕtačka. Na strechu som liezol iným rebríkom, ten v dielni nepoužívam.",
      "Počas skúšky som z triedy vôbec nevyšla a učiteľka nás celý čas sledovala. Pri vitríne som sa fotila ešte pred ôsmou."
    ]
  },
  {
    lie: 0,
    key: [
      1,
      3,
      4
    ],
    followups: [
      "Do kupé číslo 6 som vstúpil len na kontrolu lístkov, obálky som sa nedotkol. Modré pero nosí každý sprievodca.",
      "Pôvodná obálka mala malú pečiatku v rohu, tá prázdna ju nemá. V jedálenskom vozni som sedela od 18:05 do 18:50.",
      "Cestujúca sedela v jedálenskom vozni celý čas a sprievodcovia si lístky značia modrým perom. Ja také pero ani kľúč od kupé nemám.",
      "Na chodbičke som počula sprievodcu, ako o 18:20 otvára kupé číslo 6. Videohovor s mamou trval do 18:35 a záznam ho potvrdí."
    ]
  },
  {
    lie: 3,
    key: [
      0,
      2,
      4
    ],
    followups: [
      "Žlté bundy s reflexným pruhom nosia sezónni pracovníci, moja je zelená. Kód brány som okrem seba dal len sezónnemu pracovníkovi.",
      "Na inej farme som bola až do rána, záznam o ošetrení kravy od 04:00 do 05:30 to potvrdí. Včely som kontrolovala pre chorobu, ale úle som neodvážala.",
      "Na trhu som bol od štvrtej a stánok som staval s dvoma susedmi. Môj príves má nové pneumatiky, stopy v blate mu nepatria.",
      "Príves som v noci nepoužil a žltú bundu nosí každý pracovník. V ubytovni som spal, len posteľ som ráno nestihol ustlať."
    ]
  },
  {
    lie: 1,
    key: [
      1,
      3,
      4
    ],
    followups: [
      "Biely plášť a podnos na čistenie mincí používa len reštaurátorka. Po čistení som mincu nekontroloval, spoliehal som sa na protokol.",
      "Vitrínu som otvorila len na fotografovanie a mincu som nevymieňala. Klinčekový prostriedok používam každý deň, preto môže byť všade.",
      "Alarm depozitára bol v noci zapnutý a nikto ho nespustil. Do práce som prišiel až o 22:00, kamera pri vchode to potvrdí.",
      "Školská skupina bola so mnou v expozícii celé popoludnie a učiteľka nás počítala pri každej vitríne. Reštaurátorka vonia klinčekovým prostriedkom, cítiť ju na chodbe."
    ]
  },
  {
    lie: 2,
    key: [
      1,
      3,
      6
    ],
    followups: [
      "Pokladničku som večer odovzdala pomocnému pekárovi na uloženie do skladu, podpísal inventúru. Sama som odišla domov pred zatvorením.",
      "Múku som doviezol až o šiestej a do skladu som nevstúpil, GPS auta to potvrdí. Kľúč mám len od dvora, nie od skladu.",
      "Vrece, ktoré som vynášal, bolo prázdne a ľahké, držal som ho oboma rukami len zo zvyku. Miesič som vypol, lebo cesto už bolo hotové.",
      "Makové cesto miesi len pomocný pekár, ja predávam v predajni a do skladu kľúč nemám. Keď som o 05:40 prišla, sklad už bol otvorený."
    ]
  },
  {
    lie: 0,
    key: [
      2,
      3,
      6
    ],
    followups: [
      "Žeriav som v noci nespustil, záznam musí patriť niekomu inému. Modré popruhy používam, ale mohol si ich vziať ktokoľvek z móla.",
      "Doklady k bedni som spracovala ešte pred polnocou v kancelárii pred kamerou. Systém žeriavu neovládam a prihlásenie obsluhy nepoznám.",
      "Cudzia loď odplávala krátko po 23:15 bez colnej kontroly, moja loď zostala pri móle. Posádka ma videla písať denník celý večer.",
      "V sklade som bola s kolegom a bedňu sme tam nevideli. Modré popruhy a hydraulický olej patria len obsluhe veľkého žeriavu."
    ]
  },
  {
    lie: 3,
    key: [
      1,
      3,
      6
    ],
    followups: [
      "Korunu som nechala v šatni len počas prestávky, predtým som ju mala na hlave. Rozhovor s novinármi trval od 20:00 do 20:15 pred kamerami.",
      "Z hľadiska som videl, že do zákulisia počas prestávky nikto cudzí nešiel. Náhradný herec sa na mňa hneval, lebo hlavnú úlohu nedostal.",
      "Kufor s dvojitým dnom používa len náhradný herec na svoje rekvizity a zelený zamatový plášť je súčasťou jeho kostýmu. Ja som celú prestávku šila s kolegyňou.",
      "Kufor som niesol do skladu rekvizít, koruna v ňom nebola. V bufete som bol, len si ma nikto nevšimol, lebo som stál vzadu."
    ]
  },
  {
    lie: 2,
    key: [
      3,
      4,
      6
    ],
    followups: [
      "Rukopis si v ten deň požičal iba jeden bádateľ a vrátil ho až popoludní bez kontroly vodoznaku. Pri pulte som bola celé popoludnie.",
      "V archíve som bol s kolegom a študovňu som nenavštívil, digitalizácia má časové záznamy. Kľúče od archívu som nikomu nedal.",
      "Puzdro na notebook som mal prázdne, rukopis som doň nevkladal. Hnedý kabát nosí veľa ľudí, nielen ja.",
      "Bádateľa v hnedom kabáte som videla v študovni ešte o 14:20, puzdro mal s nálepkou univerzity. Ja som sedela v skupinovej študovni pred kamerou."
    ]
  },
  {
    lie: 1,
    key: [
      1,
      3,
      4
    ],
    followups: [
      "Pokladnička stála pri pokladni a predajca sviečok vedel, že tam zostáva aj počas programu. Čaj som rozdávala pred kamerou celý čas.",
      "Krabicu so sviečkami som si pripravil na ráno, pokladničku som do nej nedával. Stánok som zatvoril len na chvíľu, aby som si oddýchol.",
      "Pri rozsvietení stromčeka som stála pri mikrofóne pred všetkými návštevníkmi. Zoznam dobrovoľníkov ukazuje, kto pomáhal zatvárať stánok s medovníkmi.",
      "Z pódia som videl, že stánok so sviečkami bol počas programu zatvorený. Červenú čiapku s brmbolcom nosí predajca sviečok, my v kapele máme čierne."
    ]
  }
];

export const CASES_21_30 = [
  {
    title: "Trezor pod snehom",
    intro: "Počas snehovej búrky zmizlo z trezora horskej chaty 4 200 eur určených na opravu strechy. Dvere kancelárie ani trezor neboli poškodené a vonku zúrila metelica, takže páchateľ musel byť niekto z personálu. Bez peňazí hrozilo, že strecha zimu neprežije.",
    suspects: [
      "Elena Hrušková – chatárka",
      "Tomáš Benda – horský vodca",
      "Nina Kováčová – kuchárka",
      "Marek Sýkora – údržbár"
    ],
    culprit: 3,
    method: "otvoril trezor skopírovaným kľúčom",
    methods: [
      "vypáčil zámok trezora skrutkovačom",
      "otvoril trezor skopírovaným kľúčom",
      "použil pôvodný kľúč chatárky",
      "vošiel do kancelárie oknom a trezor odomkol kódom"
    ],
    motive: "potreboval splatiť dlh z hazardných hier",
    motives: [
      "chcel sa pomstiť za zníženie platu",
      "potreboval splatiť dlh z hazardných hier",
      "chcel peniaze pre konkurenčnú chatu",
      "potreboval zaplatiť drahú operáciu psa"
    ],
    place: "kancelária chaty",
    places: [
      "pivnica chaty",
      "sklad lyží",
      "kancelária chaty",
      "jedáleň chaty"
    ],
    time: "21:40",
    times: [
      "19:15",
      "20:05",
      "22:30",
      "21:40"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Pri dverách kancelárie sa roztopil sneh z topánky, ktorej chýbal jeden hrot. Mokrá stopa vedie od dielne, nie od vonkajších dverí."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "V dielni sa našla vosková forma kľúča od trezora s odtlačkom palca s jazvou v tvare háčika. Na vosku je borovicová živica, aká sa používa pri oprave lyží v dielni."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa veriteľovi z 20:58 znie: „Do polnoci ti vrátim všetko. Dnes večer to konečne vybavím.“ Telefón sa pripojil na wifi dielne."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera na chodbe o 21:40 zachytila postavu v žltom nepremokavom plášti so záplatou na rukáve vstupovať do kancelárie, tvár zakrýva kapucňa. O päť minút odchádza smerom k dielni."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Vosk z formy obsahuje borovicovú živicu rovnakú ako na rukaviciach v dielni a kovové piliny z odliateho kľúča. Kľúč bol teda odliaty priamo na chate."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Sneh pri všetkých vonkajších dverách a oknách bol nedotknutý. Do kancelárie sa dalo dostať len vnútornou chodbou z dielne, nie zvonku cez metelicu."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Záznam generátora ukazuje, že celý večer bežal bez poruchy a nikto ho neopravoval. Pôvodný kľúč od trezora zostal celý večer pri chatárke v jedálni."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Chatárka mala od 21:30 do 22:00 videohovor v jedálni, horský vodca ošetroval zraneného hosťa do 22:00 a kuchárka je na kamere v kuchyni. Dielňa bola od 21:25 do 21:55 prázdna, hoci tam mala prebiehať oprava."
      }
    ],
    statements: [
      "Pôvodný kľúč od trezora som mala celý večer pri sebe a z jedálne som neodišla, od 21:30 do 22:00 som mala videohovor. Kľúč som nikomu nepožičala, hoci ležal na mojom stole v kancelárii.",
      "Ošetroval som hosťa s vyvrtnutým členkom a pri ňom som bol až do desiatej. Potom som počul kroky na chodbe, ale hosťa som nemohol nechať samého.",
      "V kuchyni som pripravovala večeru pre celú chatu a kamera ma tam vidí celý večer. Z kuchyne som videla žltý plášť prejsť okolo dverí, myslela som si, že niekto ide von.",
      "Celý večer som v kôlni opravoval generátor a do kancelárie som vôbec nevkročil. Žltý plášť nosím, ale v ten večer som ho mal zavesený v dielni."
    ],
    reveal: "Páchateľom je Marek Sýkora, údržbár. V dielni si odlil kópiu kľúča od trezora a o 21:40 vo svojom žltom plášti vošiel vnútornou chodbou do kancelárie, aby peniazmi splatil dlh z hazardných hier. Vosková forma s jazvou v odtlačku, záplata na plášti a záznam generátora ukazujú naňho a vyvracajú jeho tvrdenie o oprave generátora. Chatárka mala kľúč pri sebe, vodca ošetroval hosťa a kuchárka bola na kamere."
  },
  {
    title: "Fľaša, ktorá omladla",
    intro: "Pred aukciou vo vinárni sa zistilo, že vzácna fľaša vína z roku 1968 je naplnená mladým vínom. Pravá fľaša zmizla z archívnej pivnice bez poškodenia zámku. Aukcia mala zachrániť vináreň pred dlhmi.",
    suspects: [
      "Andrej Varga – someliér",
      "Lucia Petrášová – majiteľka vinárne",
      "Petra Illésová – čašníčka",
      "Jozef Mráz – dodávateľ korkov"
    ],
    culprit: 0,
    method: "vymenil pravú fľašu za naplnenú kópiu s prenesenou etiketou",
    methods: [
      "vymenil pravú fľašu za naplnenú kópiu s prenesenou etiketou",
      "vypil víno a fľašu znova naplnil z demižóna",
      "rozbil pravú fľašu a zlomky schoval do suda",
      "odniesol fľašu v debne s prázdnymi fľašami"
    ],
    motive: "chcel pravú fľašu predať súkromnému zberateľovi",
    motives: [
      "chcel pravú fľašu predať súkromnému zberateľovi",
      "chcel poškodiť povesť vinárne",
      "potreboval víno na rodinnú oslavu",
      "chcel dokázať, že aukcia je podvod"
    ],
    place: "archívna pivnica vinárne",
    places: [
      "ochutnávacia miestnosť",
      "archívna pivnica vinárne",
      "kuchyňa vinárne",
      "dvor za vinárňou"
    ],
    time: "18:20",
    times: [
      "16:45",
      "19:30",
      "18:20",
      "21:10"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na falošnej fľaši vidno pod etiketou drobné bubliny lepidla a čerstvo odretý okraj papiera. Etiketa teda bola prenesená z inej fľaše."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Na hrdle falošnej fľaše, pod novým voskom, je odtlačok prsta s jazvou od vývrtky. Odtlačok je v lepidle, ktorým sa prenášala etiketa."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa zberateľovi zo 17:55 znie: „Originál z roku 1968 budete mať v piatok. Platba v hotovosti, bez dokladu.“ Telefón sa pripojil na wifi kancelárie someliéra."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera o 18:20 zachytila muža v zástere someliéra, ako z archívnej pivnice vynáša debnu, tvár zakrýva debna. O päť minút sa vracia bez debny smerom k servisnému výťahu."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Rozbor ukázal, že víno vo fľaši má najviac tri roky a lepidlo na etikete bolo nanesené pred niekoľkými dňami. Vosk na hrdle pochádza z bežného skladu, nie z archívu."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Z archívnej pivnice vedie servisný výťah priamo do kancelárie someliéra. Iní zamestnanci k výťahu ani do kancelárie kľúč nemajú."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Inventárny súpis potvrdzuje, že číslo pečate na falošnej fľaši nepatrí do archívu, ale do bežného skladu, ktorý spravuje someliér. Majiteľka ani čašníčka do bežného skladu prístup nemajú."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Majiteľka viedla od 18:00 do 19:00 ochutnávku pred dvadsiatimi ľuďmi, čašníčka obsluhovala hostí a dodávateľ korkov odišiel o 17:00 podľa vrátnika. Archívna pivnica bola o 18:20 otvorená len pre jednu osobu."
      }
    ],
    statements: [
      "Do archívnej pivnice som v ten deň vôbec nevkročil a celý čas som bol pri hosťoch. Debnu som vynášal len s prázdnymi fľašami z bežného skladu.",
      "Ochutnávku som viedla pred dvadsiatimi ľuďmi od 18:00 do 19:00 a odísť som nemohla. Dlhy vinárne sú veľké, ale fľašu som predať nechcela, aukcia ju mala zachrániť.",
      "Celý večer som nosila poháre medzi kuchyňou a sálou a do archívu kľúč nemám. Someliéra som videla ísť k servisnému výťahu s debnou v rukách.",
      "Korky som vyložil a o piatej som odišiel domov, vrátnik to potvrdí. Korky, ktoré som dodal, boli na bežné víno, nie na archívne fľaše."
    ],
    reveal: "Páchateľom je Andrej Varga, someliér. Preniesol etiketu z pravej fľaše na kópiu naplnenú mladým vínom a originál o 18:20 vyniesol z archívnej pivnice v debne, aby ho predal súkromnému zberateľovi. Odtlačok s jazvou od vývrtky, zástera na kamere, mladé víno a čerstvé lepidlo ukazujú naňho, hoci tvrdil, že v pivnici nebol. Majiteľka viedla ochutnávku, čašníčka obsluhovala a dodávateľ odišiel o piatej."
  },
  {
    title: "Nové pneumatiky, staré štítky",
    intro: "V autoservise sa po zatvorení vymenili štyri nové pneumatiky za opotrebované s prelepenými štítkami. Zákazník si zámenu všimol až pri preberaní auta a nové pneumatiky zmizli. Servis čakal, že zákazník odíde spokojný.",
    suspects: [
      "Róbert Farkaš – majiteľ servisu",
      "Dávid Szabó – mechanik",
      "Monika Tóthová – recepčná",
      "Ivan Kráľ – zákazník"
    ],
    culprit: 1,
    method: "prelepil štítky a nové pneumatiky odviezol zadnou bránou",
    methods: [
      "odniesol pneumatiky cez zákaznícku čakáreň",
      "prelepil štítky a nové pneumatiky odviezol zadnou bránou",
      "schoval pneumatiky do zákazníkovho auta",
      "vymenil pneumatiky už pri dodávke od výrobcu"
    ],
    motive: "chcel nové pneumatiky predať cez inzerát",
    motives: [
      "chcel poškodiť majiteľa servisu",
      "chcel nové pneumatiky predať cez inzerát",
      "potreboval pneumatiky na vlastné auto",
      "chcel zakryť chybu pri objednávke"
    ],
    place: "sklad pneumatík",
    places: [
      "zákaznícka čakáreň",
      "dielňa s zdvihákmi",
      "kancelária servisu",
      "sklad pneumatík"
    ],
    time: "20:10",
    times: [
      "17:40",
      "20:10",
      "18:25",
      "22:05"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na fotografii z dvora sa v okne skladu odráža dodávka s otvorenými zadnými dverami a zakrytou značkou. V odraze vidno pneumatiky naložené v dodávke."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Na vnútornej strane prelepeného štítka je odtlačok palca v lepidle a motorovom oleji. Taký olej majú na rukách len mechanici z dielne, nie recepčná ani zákazník."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa kupujúcemu z 20:25 znie: „Štyri úplne nové gumy, zajtra ich môžete mať, cena platí.“ Telefón sa pripojil na wifi dielne."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera o 20:10 zachytila postavu v pracovnej kombinéze mechanika s reflexným pruhom, ako nakladá pneumatiky do dodávky pri zadnej bráne. Tvár zakrýva šiltovka a postava sa pohybuje ako človek, ktorý sklad pozná."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Lepidlo na štítkoch je rovnaké ako lepidlo zo spreja z dielne a na štítkoch je motorový olej. Štítky sa teda prelepovali priamo v servise, nie u výrobcu."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Zadná brána vedie priamo zo skladu pneumatík na bočnú ulicu mimo kamier. Kľúč od nej majú len majiteľ servisu a mechanik, recepčná ani zákazník ho nemajú."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Skladová evidencia ukazuje, že nové pneumatiky boli prijaté ráno a ich kódy niekto večer ručne prepísal. Rukopis sa zhoduje s pracovnými listami mechanika, nie s písmom recepčnej."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Majiteľ bol o 20:10 na porade dodávateľov, recepčná doma a zákazník v kine s rodinou. Telefón mechanika sa o 20:05 pripojil k sieti pri servise, hoci mal ležať chorý doma."
      }
    ],
    statements: [
      "Bol som na porade dodávateľov, je z nej zápis aj fotografia, a zadnú bránu som zamkol osobne. Kľúč od nej mal okrem mňa len mechanik.",
      "Celý večer som ležal chorý doma a do servisu som sa ani nepriblížil. Dodávku som mal požičanú kamarátovi, ja som mal horúčku.",
      "Po šiestej som odišla domov a sklad som zamkla spolu s majiteľom. Mechanik sa ráno pýtal, kedy prídu nové pneumatiky a kde budú uložené.",
      "Auto som si nechal v servise a večer som bol s rodinou v kine. Štítky na pneumatikách vyzerali nové, ale guma bola úplne zjazdená, nové gumy zadarmo som nechcel."
    ],
    reveal: "Páchateľom je Dávid Szabó, mechanik. Po zatvorení prelepil štítky na opotrebované pneumatiky a nové o 20:10 odviezol zo skladu zadnou bránou v dodávke, aby ich predal cez inzerát. Odtlačok v oleji, kombinéza na kamere a zadná brána, ku ktorej mal kľúč len on a majiteľ na porade, ukazujú naňho. Choroba doma bola výhovorka, ktorú vyvracia telefón pri servise aj správa kupujúcemu. Recepčná odišla o šiestej a zákazník bol v kine."
  },
  {
    title: "Vajce, ktoré zmizlo pred úsvitom",
    intro: "Z voliéry vzácnych ar v zoologickej záhrade zmizlo pred otvorením čerstvo znesené vajce. Dvere voliéry boli zamknuté a alarm sa nespustil. Vajce malo byť prvým mláďaťom po desiatich rokoch.",
    suspects: [
      "Silvia Antalová – veterinárka",
      "Peter Urban – ošetrovateľ vtákov",
      "Katarína Véghová – fotografka prírody",
      "Ondrej Balog – údržbár"
    ],
    culprit: 2,
    method: "použila skopírovanú vstupnú kartu a vajce ukryla v termotaške na objektívy",
    methods: [
      "preliezla plot voliéry počas kŕmenia",
      "schovala vajce do vedra s krmivom",
      "použila skopírovanú vstupnú kartu a vajce ukryla v termotaške na objektívy",
      "vymenila vajce za umelé pri čistení hniezda"
    ],
    motive: "chcela vajce predať súkromnému chovateľovi",
    motives: [
      "chcela vajce zachrániť pred dravcami",
      "chcela dokázať slabé zabezpečenie zoo",
      "chcela vajce predať súkromnému chovateľovi",
      "potrebovala vajce na vedecký výskum"
    ],
    place: "voliéra ar",
    places: [
      "veterinárna ambulancia",
      "voliéra ar",
      "sklad krmiva",
      "vstupná brána zoo"
    ],
    time: "06:35",
    times: [
      "05:50",
      "07:20",
      "06:35",
      "08:10"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Pri hniezde zostalo červené pierko ary a v hline odtlačok nohy statívu. Statívy používajú fotografi, zamestnanci zoo ich pri voliére nemajú."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Na dvierkach hniezdnej búdky je odtlačok prsta v červenom laku na nechty. Zamestnanci pracujú pri vtákoch v rukaviciach a lak nepoužívajú."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa chovateľovi z 06:10 znie: „Vajce budem mať v utorok ráno. Priprav si vyhrievaný box a hotovosť.“ Telefón sa pripojil na wifi pri servisnom vchode zoo."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera pri servisnom vchode o 06:35 zachytila ženu so statívom a termotaškou na objektívy, tvár zakrýva šál. Zoo bola ešte zatvorená a návštevníci dnu nemali byť."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Na nohe statívu nájdeného pri voliére sú vlákna výstelky hniezda ar a červené pierko. Statív teda stál priamo pri hniezdnej búdke, nie na návštevníckej trase."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Servisná chodba vedie od bočného vchodu priamo k voliére ar mimo všetkých návštevníckych trás. Z hlavnej brány by páchateľ musel prejsť okolo kamier pri pokladni."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Záznam vstupov ukazuje o 06:31 použitie karty ošetrovateľa, ktorý mal v ten deň voľno, a karta vyslala dva signály naraz. Karta bola teda skopírovaná a ošetrovateľ vtákov bol v tom čase pri tučniakoch."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Veterinárka bola od 06:00 pri operácii jeleňa, ošetrovateľ kŕmil tučniaky pred kamerou a údržbár opravoval vstupnú bránu. Na parkovisku pri servisnom vchode stálo od 06:20 auto s fotografickým vybavením."
      }
    ],
    statements: [
      "Od šiestej som operovala jeleňa a celý tím to potvrdí. Vajce ary má veľkú hodnotu pre chovateľov, preto sme ho strážili, ale k voliére som v to ráno nešla.",
      "Kŕmil som tučniaky pred kamerou a návštevníci ma už čakali pri výbehu. Svoju kartu som mal pri sebe, niekto ju musel skopírovať skôr, keď som ju nechal v šatni.",
      "Do zoo som prišla až po otvorení a ráno som spala doma. Termotašku mám na objektívy a vyhrievanie používam proti rose, statív nosím všade.",
      "Opravoval som vstupnú bránu a od voliér som bol ďaleko. Pri bráne som nikoho nevidel, servisný vchod je na druhej strane zoo."
    ],
    reveal: "Páchateľkou je Katarína Véghová, fotografka prírody. Skopírovala si vstupnú kartu ošetrovateľa, o 06:35 vošla servisnou chodbou do voliéry ar a vajce ukryla vo vyhrievanej termotaške na objektívy, aby ho predala súkromnému chovateľovi. Odtlačok v červenom laku, statív na kamere aj pri hniezde a skopírovaná karta ukazujú na ňu, hoci tvrdila, že spala doma. Veterinárka operovala, ošetrovateľ bol pri tučniakoch a údržbár pri bráne."
  },
  {
    title: "Pohár v brnení",
    intro: "Z vitríny na hrade zmizol pred nočnou prehliadkou strieborný pohár zo 17. storočia. Sklo vitríny nebolo rozbité a alarm mlčal, akoby ho niekto vedome vypol. Pohár bol najcennejším kusom zbierky.",
    suspects: [
      "Alžbeta Kmeťová – kastelánka",
      "Filip Horváth – sprievodca",
      "Jana Szarkaová – reštaurátorka",
      "Viktor Németh – nočný strážnik"
    ],
    culprit: 1,
    method: "vypol alarm svojím kódom a pohár skryl do repliky brnenia",
    methods: [
      "rozbil sklo vitríny a utiekol cez nádvorie",
      "vypol alarm svojím kódom a pohár skryl do repliky brnenia",
      "vymenil pohár za kópiu počas čistenia",
      "odniesol pohár v debne s kostýmami"
    ],
    motive: "chcel pohár predať starožitníkovi a splatiť dlhy",
    motives: [
      "chcel pohár vrátiť rodine pôvodných majiteľov",
      "chcel pohár predať starožitníkovi a splatiť dlhy",
      "chcel dokázať, že alarm hradu nefunguje",
      "potreboval pohár ako rekvizitu na divadlo"
    ],
    place: "rytierska sála",
    places: [
      "hradná kaplnka",
      "rytierska sála",
      "sklad kostýmov",
      "nádvorie hradu"
    ],
    time: "17:45",
    times: [
      "15:20",
      "17:45",
      "19:05",
      "21:30"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na vitríne vidno v prachu odtlačok rukavice s vyšitým znakom sprievodcov. Také rukavice nosia len sprievodcovia hradu, nie reštaurátorka ani strážnik."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Vo vnútri repliky brnenia, kde sa pohár našiel, je odtlačok prsta v striebornej leštenke. Leštenka je rovnaká, akou bol pohár ošetrený pred prehliadkou."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa starožitníkovi zo 17:20 znie: „Strieborný kúsok zo 17. storočia budem mať dnes večer. Cena ako sme sa dohodli.“ Telefón sa pripojil na wifi sprievodcovskej miestnosti."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera o 17:45 zachytila postavu v uniforme sprievodcu vstupovať do rytierskej sály, tvár zakrýva stĺp. O päť minút postava odchádza smerom k replike brnenia pri východe."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Na rukavici nájdenej pri brnení sú stopy striebornej leštenky a vyšitý znak sprievodcov. Rukavica patrí k uniforme sprievodcu, nie k dielni reštaurátorky."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Z rytierskej sály vedú služobné schody priamo k brneniu pri východe, kadiaľ chodia len sprievodcovia s návštevníkmi. Nádvorie sníma kamera a o 17:45 bolo prázdne."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Záznam alarmu ukazuje vypnutie o 17:43 kódom sprievodcu na službe. Kastelánka má iný kód a reštaurátorka ani strážnik kód alarmu nemajú."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Kastelánka bola o 17:45 na porade v meste, reštaurátorka reštaurovala obraz pred kamerou v dielni a nočný strážnik nastupoval až o 20:00. Nádvorie bolo o 17:45 prázdne, hoci tam mal niekto stáť."
      }
    ],
    statements: [
      "Na porade v meste som bola až do šiestej, zápis to potvrdí. Kód alarmu má každý sprievodca vlastný a môj kód v ten večer použitý nebol.",
      "Celý čas som bol na nádvorí a do rytierskej sály som nevkročil. Do sály som možno nakukol, ale pohára som sa ani nedotkol.",
      "Reštaurovala som obraz v dielni a kamera ma tam vidí celý čas. Leštenku na striebro používam, ale rukavice so znakom sprievodcov nenosím.",
      "Službu som začínal až o ôsmej večer a dovtedy som bol doma. Keď som nastúpil, brnenie pri východe stálo trochu inak než zvyčajne."
    ],
    reveal: "Páchateľom je Filip Horváth, sprievodca. O 17:43 vypol alarm vlastným kódom, o 17:45 vzal strieborný pohár z vitríny v rytierskej sále a skryl ho do repliky brnenia, odkiaľ ho chcel po prehliadke vyniesť a predať starožitníkovi, aby splatil dlhy. Uniforma na kamere, služobné schody k brneniu a záznam alarmu ukazujú naňho, hoci tvrdil, že bol na nádvorí. Kastelánka bola v meste, reštaurátorka pred kamerou a strážnik nastúpil až večer."
  },
  {
    title: "Falošný hlas v éteri",
    intro: "Počas ranného živého vysielania rádia zaznelo falošné oznámenie o uzavretí hlavného mosta a nahrávka dôležitého rozhovoru zmizla zo servera. Poslucháči spanikárili a most bol zbytočne upchatý. Rádio čelilo sťažnostiam aj pokute.",
    suspects: [
      "Simona Belková – moderátorka",
      "Karol Juhász – šéfredaktor",
      "Beáta Ondrejková – reportérka",
      "Martin Varga – technický producent"
    ],
    culprit: 3,
    method: "prihlásil sa cudzím účtom, vymazal rozhovor a naplánoval falošnú nahrávku",
    methods: [
      "zavolal do štúdia a vydával sa za políciu",
      "prehral falošné oznámenie z mobilu v štúdiu",
      "hackol server rádia zvonku cez internet",
      "prihlásil sa cudzím účtom, vymazal rozhovor a naplánoval falošnú nahrávku"
    ],
    motive: "chcel sa pomstiť za zrušenie svojej relácie",
    motives: [
      "chcel zvýšiť počúvanosť rádia",
      "chcel získať miesto moderátorky",
      "chcel zakryť vlastnú chybu v rozhovore",
      "chcel sa pomstiť za zrušenie svojej relácie"
    ],
    place: "réžia štúdia B",
    places: [
      "štúdio A",
      "redakčná miestnosť",
      "chodba rádia",
      "réžia štúdia B"
    ],
    time: "07:12",
    times: [
      "06:30",
      "08:00",
      "07:12",
      "09:15"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na monitore v réžii sa odráža rozmazaná postava s okuliarmi s hrubým rámom a károvanou košeľou. Tvár nie je viditeľná, ale košeľa a okuliare sú výrazné."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Na klávesnici v réžii štúdia B sú čerstvé odtlačky prstov v prachu z technickej chodby. Réžia sa v ten deň nemala používať a upratovačka ju ráno vyčistila."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa kolegovi z večera predtým znie: „Keď mi zrušili reláciu, zajtra ráno budú mať o zábavu postarané.“ Číslo patrilo zamestnancovi, ktorému vedenie zrušilo reláciu."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera o 07:12 zachytila postavu v károvanej košeli s okuliarmi a slúchadlami vstupovať do réžie štúdia B, tvár zakrývajú slúchadlá. O desať minút postava odchádza technickou chodbou."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Zvuková analýza ukázala, že falošné oznámenie nahovoril upravený hlas s pauzami a výslovnosťou zhodnými s nahrávkami zrušenej relácie technického producenta. V pozadí nahrávky hučí klimatizácia réžie štúdia B."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Réžia štúdia B je prepojená len s technickou chodbou, ku ktorej má prístup výlučne technický personál. Moderátorka ani reportérka do technickej chodby kľúč nemajú."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Záznam prihlásení ukazuje použitie účtu reportérky z počítača v réžii o 07:12, zatiaľ čo reportérka bola v teréne. Jej heslo poznal z minulosti len technický personál, ktorý jej nastavoval počítač."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Moderátorka bola o 07:12 naživo v štúdiu A, šéfredaktor na porade vedenia a reportérka robila živý vstup pri moste od 07:05 do 07:20. Réžia štúdia B mala byť v tom čase prázdna."
      }
    ],
    statements: [
      "Bola som naživo v éteri v štúdiu A a tisíce poslucháčov ma počuli. Falošné oznámenie zaznelo presne medzi dvoma pesničkami z playlistu, ja som ho nepustila.",
      "Sedel som na porade vedenia, zápis je k dispozícii. Technickému producentovi som reláciu zrušil pre nízku počúvanosť a veľmi sa hneval, ale do réžie som nešiel.",
      "Bola som pri moste a robila som živý vstup do vysielania od 07:05 do 07:20. Svoje heslo som nikomu nedala, technický producent ho poznal z minulosti, keď mi nastavoval počítač.",
      "Ráno som bol doma a do rádia som prišiel až na deviatú. Okuliare v odraze môžu byť kohokoľvek a károvanú košeľu nosí veľa ľudí."
    ],
    reveal: "Páchateľom je Martin Varga, technický producent. O 07:12 vošiel technickou chodbou do réžie štúdia B, prihlásil sa účtom reportérky, vymazal rozhovor a naplánoval vlastnú falošnú nahrávku o uzavretí mosta, aby sa pomstil za zrušenie svojej relácie. Károvaná košeľa na kamere, zvuková analýza hlasu a záznam prihlásení ukazujú naňho, hoci tvrdil, že bol doma. Moderátorka vysielala naživo, šéfredaktor bol na porade a reportérkin účet bol zneužitý, kým bola pri moste."
  },
  {
    title: "Kazeta z tržnice",
    intro: "Na mestskej tržnici zmizla počas krátkeho výpadku svetla pokladničná kazeta s tržbou stánku s medom. Namiesto nej zostala prázdna kazeta z iného stánku. Tržba mala ísť na nájom a zásoby na zimu.",
    suspects: [
      "Ľubomír Kelemen – predavač kvetov",
      "Anna Dobiášová – predavačka medu",
      "Štefan Lakatoš – správca tržnice",
      "Veronika Pappová – predavačka zeleniny"
    ],
    culprit: 0,
    method: "počas výpadku svetla vymenil plnú kazetu za prázdnu",
    methods: [
      "počas výpadku svetla vymenil plnú kazetu za prázdnu",
      "ukradol kazetu v noci po zatvorení tržnice",
      "vzal peniaze priamo z pokladne pred zákazníkmi",
      "schoval kazetu do debny s medovými pohármi"
    ],
    motive: "potreboval zaplatiť dlh za nájom svojho stánku",
    motives: [
      "potreboval zaplatiť dlh za nájom svojho stánku",
      "chcel Annu vyhnať z tržnice",
      "potreboval peniaze na novú dodávku kvetov",
      "chcel dokázať, že správca kradne"
    ],
    place: "sklad za stánkami",
    places: [
      "sklad za stánkami",
      "stánok s medom",
      "kancelária správcu",
      "parkovisko tržnice"
    ],
    time: "13:05",
    times: [
      "13:05",
      "11:40",
      "14:20",
      "16:00"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na prázdnej kazete zostal odtlačok ruky v žltom peľe z ľalií. Ľalie predáva len stánok s kvetmi, pri mede ani zelenine taký peľ nie je."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Na vnútornej strane veka prázdnej kazety je odtlačok prsta v žltom peľe a včelom vosku. Peľ aj vosk sa zmiešali, keď sa kazety vymieňali."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa správcovi tržnice z rána znie: „Nájom zaplatím dnes poobede, určite. Už mám spôsob, ako na to.“ Telefón sa pripojil na wifi stánku s kvetmi."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera v sklade za stánkami o 13:02 zachytila postavu v zelenej zástere predavača kvetov s kazetou v ruke, tvár zakrýva debna kvetov. O 13:05 vypadlo svetlo a o 13:07 postava odchádza s kazetou ukrytou pod zásterou."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Na zástere nájdenej v sklade sú včelí vosk, med a žltý peľ z ľalií. Zástera patrí k stánku s kvetmi, nie k stánku s medom ani zeleninou."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Sklad za stánkami spája stánok s kvetmi a stánok s medom úzkou chodbou, kam zákazníci nemajú prístup. Zo stánku so zeleninou sa do skladu dá dostať len okolo kamery pri vchode."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Prázdna kazeta patrí podľa čísla k stánku s kvetmi a plná kazeta stánku s medom chýba. Správca tržnice kazety nevydáva a čísla kaziet eviduje len pri stánkoch."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Predavačka medu obsluhovala o 13:05 zákazníkov pred kamerou, správca riešil výpadok v rozvodni a predavačka zeleniny bola na obede mimo tržnice. Sklad za stánkami bol o 13:02 otvorený len pre predavačov."
      }
    ],
    statements: [
      "Celý čas som bol pri svojich kvetoch a kazetu som mal pri sebe. Peľ z ľalií mám všade, kazeta sa ho mohla dotknúť náhodou, keď som ju odkladal.",
      "Obsluhovala som zákazníkov pred kamerou a od stánku som sa nepohla. Kazetu som mala v sklade len pár minút, kým som obsluhovala zákazníkov pri mede.",
      "Keď vypadlo svetlo, bol som v rozvodni a nahadzoval som poistky. Predavač kvetov mi dlhoval nájom už druhý mesiac a hrozilo mu vystúpenie zo stánku.",
      "Na obed som odišla do bistra oproti a čašník ma pozná, bola som tam s kamarátkou. Dlh mám tiež, ale kazetu som nevzala a do skladu som z môjho stánku prístup nemala."
    ],
    reveal: "Páchateľom je Ľubomír Kelemen, predavač kvetov. V sklade za stánkami si pripravil prázdnu kazetu zo svojho stánku a o 13:05 počas výpadku svetla ju vymenil za plnú kazetu stánku s medom, aby zaplatil dlh za nájom. Peľ z ľalií na kazete, zelená zástera na kamere a číslo kazety stánku s kvetmi ukazujú naňho, hoci tvrdil, že bol pri kvetoch. Predavačka medu bola pred kamerou, správca v rozvodni a predavačka zeleniny na obede."
  },
  {
    title: "Medaila z mokrej šatne",
    intro: "Z uzamknutej skrinky na plavárni zmizla zlatá medaila mladého plavca po finále mestských pretekov. Skrinka nebola vypáčená a medaila sa nenašla ani pri kontrole tašiek. Pre plavca to bola prvá zlatá medaila v živote.",
    suspects: [
      "Norbert Hudec – tréner",
      "Tímea Farkasová – plavkyňa",
      "Adam Bartoš – plavčík",
      "Renáta Szűcsová – pokladníčka"
    ],
    culprit: 2,
    method: "otvoril skrinku servisným kľúčom a medailu schoval do záchranárskeho vaku",
    methods: [
      "vypáčil skrinku skrutkovačom",
      "vzal medailu priamo z pódia pri odovzdávaní",
      "otvoril skrinku servisným kľúčom a medailu schoval do záchranárskeho vaku",
      "vymenil medailu za čokoládovú napodobeninu"
    ],
    motive: "chcel medailu predať zberateľovi športových trofejí",
    motives: [
      "chcel medailu pre vlastnú zbierku",
      "chcel potrestať plavca za aroganciu",
      "chcel medailu predať zberateľovi športových trofejí",
      "potreboval medailu ako zálohu na dlh"
    ],
    place: "šatňa personálu",
    places: [
      "bazénová hala",
      "pokladňa plavárne",
      "šatňa personálu",
      "sauna"
    ],
    time: "19:50",
    times: [
      "18:15",
      "20:40",
      "19:50",
      "17:30"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na mokrej podlahe pri skrinkách zostali odtlačky bosých nôh s jazvou na päte. Stopy vedú od skrinky do šatne personálu, nie k sprchám."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Na vnútornej strane dvierok skrinky je odtlačok prsta v chlórovanej vode. Odtlačok je čerstvý a voda z neho ešte nestihla vyschnúť."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa zberateľovi z 19:35 znie: „Zlatá z mestského finále bude dnes večer u mňa. Priprav si hotovosť.“ Telefón sa pripojil na wifi šatne personálu."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera o 19:50 zachytila postavu v červenom tričku plavčíka so záchranárskym vakom vchádzať do šatne personálu, tvár zakrýva uterák. Bazén bol v tom čase bez dozoru."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Vo vnútri záchranárskeho vaku nájdeného v šatni personálu sa našli zlaté šupinky z medaily a chlórovaná voda. Vak patrí plavčíkovi na službe, nie trénerovi ani pokladníčke."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Šatňa personálu je jediná miestnosť, kam sa dá zo šatní prejsť bez kamier a prístup majú len zamestnanci. Tréner bol pri novinároch a pokladníčka pri pokladni, takže zostáva zamestnanec pri bazéne."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Záznam servisných kľúčov ukazuje, že kľúč od skriniek si o 19:45 vzal plavčík na službe a vrátil ho o 19:58. Tréner ani pokladníčka kľúč v ten večer nemali."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Tréner bol o 19:50 pri rozhovore s novinármi, plavkyňa v sprche s ostatnými plavkyňami a pokladníčka pri pokladni pred kamerou. Bazén bol od 19:48 do 19:55 bez dozoru, hoci mal byť strážený."
      }
    ],
    statements: [
      "Po finále som dával rozhovor novinárom pri bazéne a do šatní som nešiel. Servisný kľúč od skriniek majú len plavčíci a správca, ja ho nemám.",
      "Bola som v sprche s ostatnými dievčatami a medailu som ani nevidela. Plavčíka som po finále pri bazéne vôbec nevidela, hoci tam mal strážiť.",
      "Celý čas som strážil bazén a do šatní som vôbec nešiel. Záchranársky vak som nosil, lebo som ho kontroloval pred ďalším dňom.",
      "Pri pokladni som počítala tržbu a kamera ma tam vidí celý večer. Plavčík sa ma pýtal, kedy sa šatne po pretekoch zamykajú."
    ],
    reveal: "Páchateľom je Adam Bartoš, plavčík. O 19:45 si vzal servisný kľúč, o 19:50 otvoril skrinku a medailu schoval do záchranárskeho vaku v šatni personálu, aby ju predal zberateľovi trofejí. Červené tričko na kamere, šatňa personálu bez kamier a záznam servisných kľúčov ukazujú naňho, hoci tvrdil, že strážil bazén. Tréner bol pri novinároch, plavkyňa v sprche a pokladníčka pred kamerou."
  },
  {
    title: "Vstupenky navyše",
    intro: "Na hudobný festival sa objavilo dvesto falošných vstupeniek, ktoré boli na nerozoznanie od pravých. V tlačiarni, kde sa vstupenky tlačili, chýbal záznam jednej nočnej úlohy. Festival čelil preplnenému areálu a stratám.",
    suspects: [
      "Gustáv Molnár – majiteľ tlačiarne",
      "Eva Krajčovičová – tlačiarenka",
      "Rastislav Fehér – skladník papiera",
      "Dominik Szabó – grafik"
    ],
    culprit: 3,
    method: "po smene vytlačil vstupenky navyše a vymazal záznam úlohy",
    methods: [
      "skopíroval vstupenky na domácej tlačiarni",
      "ukradol hotové vstupenky zo skladu",
      "predal vstupenky určené na reklamáciu",
      "po smene vytlačil vstupenky navyše a vymazal záznam úlohy"
    ],
    motive: "chcel vstupenky predať načierno pred festivalom",
    motives: [
      "chcel dokázať, že tlačiareň je ľahko zneužiteľná",
      "potreboval vstupenky pre kamarátov zadarmo",
      "chcel poškodiť organizátora festivalu",
      "chcel vstupenky predať načierno pred festivalom"
    ],
    place: "tlačová hala",
    places: [
      "sklad papiera",
      "grafické štúdio",
      "kancelária majiteľa",
      "tlačová hala"
    ],
    time: "23:15",
    times: [
      "21:00",
      "23:15",
      "22:30",
      "00:40"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na falošných vstupenkách je pod UV svetlom odtlačok pečiatky s malou chybou v písmene. Takú chybu má len razidlo z grafického štúdia tlačiarne."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Na ovládacom paneli tlačového stroja sú čerstvé odtlačky prstov v tlačiarenskej farbe. Grafik stroj bežne neobsluhuje, tlačiarenka bola v tú noc preč."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa známemu z 23:40 znie: „Mám dvesto lístkov na festival, polovičná cena, nikomu ani slovo.“ Telefón sa pripojil na wifi grafického štúdia."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera o 23:15 zachytila postavu v mikine s logom grafického štúdia v tlačovej hale, tvár zakrýva kapucňa. Postava nesie balík vstupeniek smerom k zadnému východu."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Atrament na falošných vstupenkách je z rovnakej šarže, aká sa v tlačiarni používala len v tú noc, a pečiatka má chybu razidla grafického štúdia. Vstupenky teda vznikli v tlačiarni, nie doma."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Tlačová hala má zadný východ na dvor bez kamier, kadiaľ sa dal balík vstupeniek nenápadne vyniesť. Z grafického štúdia sa do haly dá dostať bez prechodu okolo kamery pri vchode."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Počítadlo tlačového stroja ukazuje o dvesto výtlačkov viac, než je v evidencii úloh, a záznam vymazalo prihlásenie grafického štúdia. Tlačiarenka bola vo vlaku a majiteľ doma."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Majiteľ bol o 23:15 doma, tlačiarenka na nočnom vlaku na školenie a skladník papiera v sklade pred kamerou. Grafické štúdio malo byť od 20:00 prázdne a zamknuté."
      }
    ],
    statements: [
      "V noci som bol doma a tlačiareň som zamkol o desiatej. Počítadlo stroja sa nedá oklamať, dvesto výtlačkov navyše tam naozaj je.",
      "Cestovala som nočným vlakom na školenie a lístok mám pri sebe. Grafik poznal obsluhu stroja, učil sa ju odo mňa minulý rok, ale v tú noc som tam nebola.",
      "Celú noc som inventarizoval papier v sklade a kamera to potvrdí. Papier na vstupenky chýbal presne na dvesto kusov, ale do tlačovej haly som nešiel.",
      "Odišiel som domov o ôsmej a do tlačiarne som sa už nevrátil. Kamerový záznam musí byť z iného dňa, mikinu s logom štúdia nosí veľa ľudí."
    ],
    reveal: "Páchateľom je Dominik Szabó, grafik. Zostal po smene v tlačiarni, o 23:15 vytlačil v tlačovej hale dvesto vstupeniek navyše, opečiatkoval ich razidlom grafického štúdia a vymazal záznam úlohy, aby vstupenky predal načierno pred festivalom. Mikina na kamere, atrament z nočnej šarže a počítadlo stroja ukazujú naňho, hoci tvrdil, že odišiel o ôsmej. Majiteľ bol doma, tlačiarenka vo vlaku a skladník pred kamerou."
  },
  {
    title: "Meteorit, ktorý bol z plastu",
    intro: "V observatóriu sa pred výstavou zistilo, že vzácny meteorit vo vitríne je len plastová maketa. Pravý meteorit zmizol bez poškodenia zámku vitríny. Výstava mala prilákať návštevníkov z celého kraja.",
    suspects: [
      "Henrich Vaško – riaditeľ observatória",
      "Laura Benková – astronómka",
      "Milan Országh – technik ďalekohľadu",
      "Zuzana Kerekesová – sprievodkyňa"
    ],
    culprit: 1,
    method: "vymenila meteorit za maketu a pravý ukryla v puzdre na okuláre",
    methods: [
      "rozbila vitrínu a utiekla cez kupolu",
      "vymenila meteorit za maketu a pravý ukryla v puzdre na okuláre",
      "odniesla meteorit v batohu počas prehliadky",
      "schovala meteorit do pivnice observatória"
    ],
    motive: "chcela meteorit predať zberateľovi a financovať svoj výskum",
    motives: [
      "chcela meteorit zachrániť pred zlým skladovaním",
      "chcela meteorit predať zberateľovi a financovať svoj výskum",
      "chcela dokázať, že meteorit je falošný",
      "potrebovala meteorit na prednášku v zahraničí"
    ],
    place: "kupola observatória",
    places: [
      "prednášková sála",
      "kupola observatória",
      "knižnica observatória",
      "dvor observatória"
    ],
    time: "02:20",
    times: [
      "23:50",
      "02:20",
      "01:10",
      "04:30"
    ],
    evidence: [
      {
        icon: "📸",
        kind: "Fotografia",
        text: "Na makete meteoritu zostal odtlačok rukavice s hviezdnym vzorom. Také rukavice nosia pri práci s ďalekohľadom, nie sprievodcovia ani riaditeľ."
      },
      {
        icon: "🫆",
        kind: "Odtlačok",
        text: "Na vnútornej strane vitríny je odtlačok prsta v živici, z ktorej je vyrobená maketa. Živicu používajú na modely planét, nie na údržbu ďalekohľadu."
      },
      {
        icon: "💬",
        kind: "Správy",
        text: "Správa zberateľovi z 01:55 znie: „Pravý kus budete mať v sobotu. Peniaze pôjdu na môj výskum, nikto sa nič nedozvie.“ Telefón sa pripojil na wifi pracovne astronómky."
      },
      {
        icon: "📹",
        kind: "Kamera",
        text: "Kamera o 02:20 zachytila postavu v tmavom svetri s hviezdnym vzorom s puzdrom na okuláre v kupole, tvár zakrýva tieň ďalekohľadu. Postava odchádza úzkym schodiskom smerom k pracovni astronómky."
      },
      {
        icon: "🔬",
        kind: "Laboratórium",
        text: "Maketa je zo živice a farby z pracovne astronómky a na rukavici nájdenej v kupole sú kovové čiastočky z pravého meteoritu. Forma meteoritu zostala v pracovni medzi modelmi planét."
      },
      {
        icon: "🗺️",
        kind: "Mapa",
        text: "Z kupoly vedie úzke schodisko priamo do pracovne astronómky mimo hlavnej chodby s kamerami. Z prednáškovej sály ani knižnice sa do kupoly bez kamery dostať nedá."
      },
      {
        icon: "📄",
        kind: "Dokument",
        text: "Záznam ďalekohľadu ukazuje, že o 02:20 bol ďalekohľad namierený na Mesiac z účtu astronómky. Riaditeľ bol v tom čase na konferencii a technik doma."
      },
      {
        icon: "⏱️",
        kind: "Časová os",
        text: "Riaditeľ bol o 02:20 na konferencii v inom meste, technik ďalekohľadu doma a sprievodkyňa mala voľno u rodičov. Kupola mala byť v noci prázdna a zamknutá."
      }
    ],
    statements: [
      "Bol som na konferencii v inom meste a hotelový účet to potvrdí. Kľúč od vitríny mám len ja, astronómka si ho mohla skopírovať z môjho stola.",
      "Celú noc som pozorovala oblohu z domu a v observatóriu som nebola. Puzdro na okuláre nosím stále, meteorit by sa doň ani nezmestil.",
      "Po večernej údržbe som odišiel domov a spal som. Živicové formy si astronómka vyrábala na modely planét pre deti, ja živicu nepoužívam.",
      "Mala som voľno a celý víkend som bola u rodičov. Astronómka sa ma pýtala, kedy bude výstava meteoritu pre verejnosť a či bude vitrína zamknutá."
    ],
    reveal: "Páchateľkou je Laura Benková, astronómka. V pracovni vyrobila živicovú maketu, o 02:20 v kupole vymenila meteorit vo vitríne a pravý ukryla v puzdre na okuláre, aby ho predala zberateľovi a financovala svoj výskum. Odtlačok v živici, sveter s hviezdnym vzorom na kamere a maketa z jej pracovne ukazujú na ňu, hoci tvrdila, že pozorovala z domu. Riaditeľ bol na konferencii, technik doma a sprievodkyňa u rodičov."
  }
];

export const EXTRA_21_30 = [
  {
    lie: 3,
    key: [
      1,
      3,
      6
    ],
    followups: [
      "Kľúč od trezora som nikdy nikomu nepožičala, údržbár ho však videl na mojom stole v kancelárii. Videohovor v jedálni trval do 22:00.",
      "Zraneného hosťa som ošetroval do desiatej, potom som počul kroky na chodbe. Žltý plášť so záplatou nosí údržbár, my vodcovia máme červené bundy.",
      "Z kuchyne som videla žltý plášť prejsť okolo dverí smerom ku kancelárii. Údržbár si minulý týždeň v dielni porezal palec a má na ňom jazvu.",
      "Generátor síce bežal, ale ja som ho len kontroloval. Do kancelárie som nešiel, prisahám, plášť si mohol vziať ktokoľvek z dielne."
    ]
  },
  {
    lie: 0,
    key: [
      1,
      3,
      4
    ],
    followups: [
      "Debnu som vynášal len s prázdnymi fľašami, do archívu som vošiel omylom a hneď som vyšiel. Jazvu od vývrtky má každý someliér.",
      "Someliér mal od archívu vlastný kľúč, nikto iný ho nemal. Ochutnávku som viedla pred dvadsiatimi ľuďmi celý večer.",
      "Videla som someliéra ísť k servisnému výťahu s debnou v rukách o 18:20. Ja som nosila poháre medzi kuchyňou a sálou.",
      "Korky, ktoré som dodal, boli na bežné víno, nie na archívne fľaše. O piatej som odišiel a vrátnik ma zapísal."
    ]
  },
  {
    lie: 1,
    key: [
      1,
      3,
      5
    ],
    followups: [
      "Zadnú bránu som zamkol osobne, kľúč mal okrem mňa len mechanik. Na porade dodávateľov som bol celý večer, zápis to potvrdí.",
      "Dodávku som mal požičanú kamarátovi, ja som ležal doma s horúčkou. Kombinézu s reflexným pruhom nosí každý mechanik v servise.",
      "Mechanik sa ráno pýtal, kedy prídu nové pneumatiky a kde budú uložené. Ja som po šiestej odišla domov a sklad som zamkla s majiteľom.",
      "Štítky na pneumatikách vyzerali nové, ale guma bola úplne zjazdená. V kine som bol s rodinou, lístky mám pri sebe."
    ]
  },
  {
    lie: 2,
    key: [
      1,
      3,
      6
    ],
    followups: [
      "Vajce ary má veľkú hodnotu pre chovateľov, preto sme ho strážili. Fotografka, ktorá k nám chodí, nosí červený lak na nechty, my pracujeme v rukaviciach.",
      "Svoju kartu som mal pri sebe, niekto ju musel skopírovať skôr v šatni. Pri tučniakoch som bol pred kamerou celé ráno.",
      "Termotašku mám na objektívy a vyhrievanie používam proti rose. Do zoo som prišla až po otvorení, statív mám stále pri sebe.",
      "Pri bráne som nikoho nevidel, servisný vchod je na druhej strane. Auto s fotografickým vybavením stálo pri servisnom vchode už pred pol siedmou."
    ]
  },
  {
    lie: 1,
    key: [
      3,
      5,
      6
    ],
    followups: [
      "Kód alarmu má každý sprievodca vlastný a v ten večer bol použitý kód sprievodcu na službe. Na porade v meste som bola až do šiestej.",
      "Do sály som možno nakukol, ale pohára som sa ani nedotkol. Rukavice so znakom nosí každý sprievodca, nielen ja.",
      "Leštenku na striebro používame len my dvaja so sprievodcom, ale ja som bola v dielni pred kamerou. Rukavice so znakom sprievodcov nenosím.",
      "Keď som nastúpil o ôsmej, brnenie pri východe stálo trochu inak než zvyčajne. Dovtedy som bol doma a kód alarmu nemám."
    ]
  },
  {
    lie: 3,
    key: [
      3,
      4,
      6
    ],
    followups: [
      "Falošné oznámenie zaznelo presne medzi dvoma pesničkami z playlistu a ja som bola naživo v štúdiu A. Károvanú košeľu a okuliare s hrubým rámom nosí technický producent.",
      "Technickému producentovi som reláciu zrušil pre nízku počúvanosť, veľmi sa hneval. Ja som sedel na porade vedenia celé ráno.",
      "Svoje heslo som nikomu nedala, technický producent ho poznal z minulosti. Pri moste som robila živý vstup od 07:05 do 07:20.",
      "Okuliare v odraze môžu byť kohokoľvek, ja som bol doma v posteli. Do réžie štúdia B som v ten deň vôbec nešiel."
    ]
  },
  {
    lie: 0,
    key: [
      0,
      3,
      6
    ],
    followups: [
      "Peľ z ľalií mám všade, kazeta sa ho mohla dotknúť náhodou. Kazetu som mal pri sebe celý čas a do skladu som nešiel.",
      "Kazetu som mala v sklade len pár minút, kým som obsluhovala zákazníkov. Pred kamerou som bola celý čas pri mede.",
      "Predavač kvetov mi dlhoval nájom už druhý mesiac a hrozilo mu vystúpenie zo stánku. Ja som bol v rozvodni a nahadzoval poistky.",
      "V bistre som bola s kamarátkou, čašník si nás pamätá. Zo stánku so zeleninou sa do skladu dá dostať len okolo kamery."
    ]
  },
  {
    lie: 2,
    key: [
      3,
      5,
      6
    ],
    followups: [
      "Servisný kľúč od skriniek majú len plavčíci a správca, ja som dával rozhovor novinárom. Do šatní som po finále nešiel.",
      "Plavčíka som po finále pri bazéne vôbec nevidela a jazvu na päte má on, chodí bosý. Ja som bola v sprche s dievčatami.",
      "Záchranársky vak som nosil, lebo som ho kontroloval pred ďalším dňom. Bazén som strážil celý čas, len som si odskočil po uterák.",
      "Plavčík sa ma pýtal, kedy sa šatne po pretekoch zamykajú. Pri pokladni som počítala tržbu pred kamerou celý večer."
    ]
  },
  {
    lie: 3,
    key: [
      3,
      4,
      6
    ],
    followups: [
      "Počítadlo stroja sa nedá oklamať, dvesto výtlačkov navyše tam naozaj je. Tlačiareň som zamkol o desiatej a bol som doma.",
      "Grafik poznal obsluhu stroja, učil sa ju odo mňa minulý rok. Ja som cestovala nočným vlakom a lístok mám pri sebe.",
      "Papier na vstupenky chýbal presne na dvesto kusov a ja som bol v sklade pred kamerou. Do tlačovej haly som v noci nešiel.",
      "Kamerový záznam musí byť z iného dňa, ja som bol doma. Mikinu s logom štúdia nosí veľa ľudí, nielen ja."
    ]
  },
  {
    lie: 1,
    key: [
      1,
      3,
      4
    ],
    followups: [
      "Kľúč od vitríny mám len ja, astronómka si ho mohla skopírovať z môjho stola. Na konferencii som bol celé dva dni, hotelový účet to potvrdí.",
      "Puzdro na okuláre nosím stále, meteorit by sa doň ani nezmestil. Živicové modely vyrábam pre deti, nie na krádež.",
      "Živicové formy si astronómka vyrábala na modely planét pre deti a sveter s hviezdnym vzorom nosí ona. Ja som po údržbe odišiel domov.",
      "Astronómka sa ma pýtala, kedy bude výstava meteoritu pre verejnosť. Ja som mala voľno a bola som u rodičov celý víkend."
    ]
  }
];

export const CASES_31_40 = [
  {
    title: "Medailón z kúpeľného trezoru",
    intro: "Večer v kúpeľnom dome voňal eukalyptom a chlórom a po poslednom programe zostala recepcia na pár minút prázdna. Hosťka, ktorá si do trezoru uložila zlatý medailón po starej mame, našla po návrate len prázdnu priehradku. Trezor nebol vypáčený a v budove boli už len štyria zamestnanci.",
    suspects: ["Elena Vargová – recepčná", "Marek Slanina – masér", "Petra Kováčiková – fyzioterapeutka", "Jozef Hruška – údržbár"],
    culprit: 1,
    method: "Otvoril trezor náhradným kľúčom a medailón ukryl medzi čisté uteráky",
    methods: ["Rozbil okno kancelárie a trezor vypáčil skrutkovačom", "Otvoril trezor náhradným kľúčom a medailón ukryl medzi čisté uteráky", "Vymenil medailón za napodobeninu už pri jeho prevzatí", "Ukryl sa v bazéne a do kancelárie vošiel vetracou šachtou"],
    motive: "Potreboval rýchlo splatiť dlh za prenájom masérne",
    motives: ["Chcel sa pomstiť hosťke za sťažnosť na kúpeľný dom", "Potreboval rýchlo splatiť dlh za prenájom masérne", "Chcel medailón darovať svojej dcére k narodeninám", "Chcel dokázať, že zabezpečenie kúpeľov je slabé"],
    place: "Kancelária za recepciou kúpeľného domu",
    places: ["Masérňa na prvom poschodí", "Šatňa pri bazéne", "Kancelária za recepciou kúpeľného domu", "Kotolňa v suteréne"],
    time: "21:40",
    times: ["19:15", "20:30", "22:50", "21:40"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "Na dlažbe pri trezore sa leskne vlhký odtlačok sandálu s tenkým remienkom a vedľa neho leží tyrkysová niť. Žiadna stopa ťažkej topánky ani lodičky tam nie je." },
      { icon: "👆", kind: "Odtlačok", text: "Na vnútornej strane dvierok trezoru zostal čiastočný odtlačok palca v tenkej vrstve voňavého oleja. Niekto trezor otváral holou, nedávno namastenou rukou." },
      { icon: "💬", kind: "Správy", text: "Na telefóne zabudnutom v zamestnaneckej šatni svieti popoludňajšia upomienka: dlh za prenájom pracovného priestoru treba uhradiť do rána, inak priestor pripadne inému. Odpoveď znie: „Do polnoci to vybavím.“ Meno majiteľa telefónu na displeji nie je." },
      { icon: "🎥", kind: "Kamera", text: "Kamera na chodbe zachytila o 21:38 postavu, ktorej tvár zakrýva veľký balík tyrkysových uterákov. Vidieť len sandále s tenkým remienkom. O 21:42 sa tá istá postava vracia smerom od recepcie už bez balíka." },
      { icon: "🧪", kind: "Laboratórium", text: "Olej z trezoru je eukalyptová masážna zmes a tyrkysová niť pochádza z uterákov, ktoré sa používajú v masérňach. Pri bazéne majú uteráky bielu farbu a na cvičenie sa používa mentolový gél." },
      { icon: "🗺️", kind: "Mapa", text: "Servisná chodba spája poschodie s masérňami a šatňou priamo s kanceláriou za recepciou. Z kotolne ani od bazéna sa do nej nedá vstúpiť bez prechodu okolo kamery pri schodisku, ktorá v tom čase nikoho nezachytila." },
      { icon: "📄", kind: "Dokument", text: "V knihe kľúčov chýba podpis pri náhradnom kľúči od trezoru. Kľúč visel v uzamknutej skrinke na poschodí s masérňami a ráno sa našiel zavesený háčikom nahor, hoci večer ho recepčná uložila háčikom nadol." },
      { icon: "🕐", kind: "Časová os", text: "21:32 recepčná odišla k vchodu privítať oneskorených hostí. 21:38 postava s balíkom uterákov vošla do servisnej chodby. 21:40 bol trezor otvorený. 21:44 sa recepčná vrátila a zistila stratu." },
    ],
    statements: [
      "Od 21:30 som bola pri vchode s dvoma hosťami a zapisovala som ich do knihy, podpisy aj kamera pri dverách to potvrdzujú. Nosím čierne lodičky a náhradný kľúč som večer zavesila do skrinky háčikom nadol.",
      "Po poslednej masáži o 21:20 som si v šatni prezul sandále a išiel som len k bazénu po zabudnutú fľašu. K recepcii som vôbec nešiel a žiadne uteráky som v ten večer neprenášal.",
      "Od 21:15 do 22:00 som viedla cvičenie v bazéne pred šiestimi hosťami a z vody som vyšla až po ohlásení krádeže. Nosím biele bazénové šľapky a pri cvičení používam mentolový gél, nie masážny olej.",
      "Celý večer som opravoval čerpadlo v kotolni a každých desať minút som zapisoval tlak do denníka. Mám ťažké pracovné topánky a ruky mi voňali strojovým olejom, nie eukalyptom.",
    ],
    reveal: "Páchateľom je Marek Slanina. Kamera síce neukazuje tvár, ale sandále s tenkým remienkom, balík tyrkysových uterákov z masérní a eukalyptový olej na trezore sedia len na neho: Petra bola v bazéne v bielych šľapkách s mentolovým gélom, Elena v lodičkách pri hosťoch a Jozef v ťažkých topánkach v kotolni. O 21:38 prešiel Marek servisnou chodbou, náhradným kľúčom otvoril trezor a medailón ukryl medzi uteráky, ktoré nechal pri recepcii. Telefón v šatni s upomienkou za prenájom masérne vysvetľuje prečo: dlh musel splatiť do rána. Jeho tvrdenie, že k recepcii nešiel a uteráky neprenášal, vyvracia kamera.",
  },
  {
    title: "Tablet z hangára číslo dva",
    intro: "Pred úsvitom bolo na malom letisku ticho, len v rose sa leskli stopy a z veže znelo hlásenie počasia. Navigačný tablet leteckej školy, pripravený na ranný výcvik, zmizol z držiaka v hangári číslo dva bez jediného poškodeného zámku. Prví žiaci mali doraziť až o hodinu.",
    suspects: ["Nina Balogová – dispečerka", "Tomáš Urban – inštruktor lietania", "Lucia Ferková – správkyňa hangárov", "Rastislav Múdry – letecký mechanik"],
    culprit: 3,
    method: "Vošiel bočnými dverami pomocou servisného kódu a tablet ukryl v skrinke na náradie",
    methods: ["Prekĺzol dovnútra cez otvorený strešný svetlík", "Požičal si tablet na let a zabudol ho v lietadle", "Vošiel bočnými dverami pomocou servisného kódu a tablet ukryl v skrinke na náradie", "Rozrezal zámku hangára a tablet odniesol cez hlavnú bránu"],
    motive: "Chcel tablet predať a zaplatiť opravu vlastného lietadla",
    motives: ["Chcel tablet predať a zaplatiť opravu vlastného lietadla", "Chcel zabrániť rannému výcviku svojho rivala", "Chcel si z tabletu stiahnuť skúšobné otázky", "Chcel tablet darovať synovi na hranie"],
    place: "Hangár číslo dva",
    places: ["Riadiaca veža", "Hangár číslo dva", "Učebňa leteckej školy", "Parkovisko pred letiskom"],
    time: "05:50",
    times: ["05:50", "07:20", "04:10", "09:35"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "V rose vedú stopy pracovných topánok od bočných dverí hangára smerom k dielni. V ľavej stope je hlboký zárez naprieč podrážkou a v pravej sa leskne čierna šmuha maziva." },
      { icon: "👆", kind: "Odtlačok", text: "Na prázdnom držiaku tabletu zostal odtlačok prsta so stopou čierneho maziva, aké sa používa pri údržbe motorov. Tablet niekto vyberal rukou, ktorá nedávno pracovala na motore." },
      { icon: "💬", kind: "Správy", text: "Na telefóne s krytom s nálepkou vrtule, zabudnutom večer v dielni, je správa odoslaná o 21:14: „Zajtra budem mať navigačný tablet na predaj, len bez dokladov. Ozvi sa ráno.“ Komu telefón patrí, správa neprezrádza." },
      { icon: "🎥", kind: "Kamera", text: "Kamera pri dielni zachytila o 05:47 postavu v oranžovej reflexnej veste s roztrhnutým ľavým rukávom a s ortézou na pravom zápästí. Nesie plochý predmet zabalený v handre a tvár má odvrátenú od kamery." },
      { icon: "🧪", kind: "Laboratórium", text: "Na handre nájdenej v skrinke na náradie sa našli kovové piliny a mazivo zhodné s látkou na držiaku tabletu. Handra predtým slúžila pri práci na motore." },
      { icon: "🗺️", kind: "Mapa", text: "Bočné dvere hangára vedú priamo k dielni a z veže na ne nie je vidieť. Hlavný vchod aj učebňa sú pod kamerami a v tom čase nimi nikto neprešiel." },
      { icon: "📄", kind: "Dokument", text: "Záznam prístupov ukazuje, že o 05:49 bol na bočných dverách zadaný servisný kód. Kód sa mení každý mesiac a poznajú ho len dvaja ľudia z údržby; externý servis v ten deň na letisku vôbec nebol." },
      { icon: "🕐", kind: "Časová os", text: "05:35 z veže začalo vysielanie počasia každých pätnásť minút. 05:47 kamera zachytila postavu s plochým predmetom. 05:49 bol zadaný servisný kód a o 05:50 tablet zmizol. 06:05 sa našiel prázdny držiak." },
    ],
    statements: [
      "Od 05:30 som bola vo veži a každých pätnásť minút som vysielala správu o počasí, záznam vysielania to potvrdzuje. Nosím žltú vestu a servisný kód bočných dverí nepoznám.",
      "Do 06:00 som bol v učebni a pripravoval som mapy na výcvik, potom som v hangári našiel prázdny držiak. Mám modrú bundu bez vesty a servisný kód mechanikov som nikdy nepoznal.",
      "Ráno som odomykala len hlavnú bránu a kanceláriu a o 05:50 som bola s dodávateľom paliva pri cisterne, dodací list to potvrdzuje. Moja zelená vesta je celá a hangár číslo dva som neotvárala.",
      "Do dielne som prišiel až o 06:30, predtým som bol doma. Oranžovú vestu s roztrhnutým rukávom a ortézu na zápästí nosím, to je pravda, ale tablet som nikdy nedržal v ruke.",
    ],
    reveal: "Tablet ukradol Rastislav Múdry. Postava na kamere má jeho oranžovú vestu s roztrhnutým rukávom aj ortézu na pravom zápästí, stopy v rose nesú zárez jeho podrážky a mazivo z motora, a telefón s nálepkou vrtule v dielni sľuboval tablet na predaj už večer predtým. Nina vysielala z veže, Lucia bola pri cisterne a Tomáš v učebni bez znalosti servisného kódu. O 05:49 vošiel Rastislav bočnými dverami, tablet zabalil do handry a ukryl ho v skrinke na náradie, aby ho predal a zaplatil opravu vlastného lietadla. Jeho tvrdenie, že prišiel až o 06:30, vyvracia kamera aj záznam kódu.",
  },
  {
    title: "Materská kultúra z pivovaru",
    intro: "V chladiacej pivnici remeselného pivovaru to voňalo chmeľom a kvasnicami a v sklenenej nádobe bublala materská kultúra, z ktorej sa varí najznámejšie pivo podniku. Ráno bola nádoba prázdna a dvere pivnice nepoškodené. Bez kultúry by sa výroba zastavila na celé týždne.",
    suspects: ["Ondrej Kráľ – hlavný sládok", "Simona Pavlíková – laborantka", "Filip Drotár – šofér rozvozu", "Katarína Weissová – majiteľka pivovaru"],
    culprit: 2,
    method: "Preniesol kultúru v termoske cez nakladaciu rampu do rozvozovej dodávky",
    methods: ["Vylial kultúru do kanalizácie počas čistenia nádrží", "Preniesol kultúru v termoske cez nakladaciu rampu do rozvozovej dodávky", "Zamkol kultúru do sudu a odoslal ju ako bežnú objednávku", "Vymenil označenia nádob, aby kultúra skončila v odpade"],
    motive: "Chcel kultúru predať konkurenčnému pivovaru",
    motives: ["Chcel kultúru predať konkurenčnému pivovaru", "Chcel prinútiť majiteľku zvýšiť mu plat", "Chcel si doma uvariť rovnaké pivo pre priateľov", "Chcel zakryť chybu pri poslednej várke"],
    place: "Chladiaca pivnica pivovaru",
    places: ["Varňa", "Degustačná miestnosť", "Chladiaca pivnica pivovaru", "Kancelária majiteľky"],
    time: "02:15",
    times: ["23:40", "02:15", "05:05", "18:30"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "Pri nakladacej rampe stojí modrá termoska s nálepkou s číslom dodávky 4. Na jej viečku je čerstvá kvapka svetlej kvasnicovej peny, hoci termoska má slúžiť len na čaj pre posádku." },
      { icon: "👆", kind: "Odtlačok", text: "Na dverách chladiaceho boxu sa našiel odtlačok pracovnej rukavice, ktorej chýba hrot na palci. Rukavica bola nedávno v chlade a na povrchu zostala vlhká stopa." },
      { icon: "💬", kind: "Správy", text: "Z telefónu zabudnutého v kabíne dodávky číslo 4 odišla o 01:40 správa: „Kultúru budem mať o druhej. Priprav peniaze a chladničku, prídem cez rampu.“ Príjemca je uložený len ako „konkurencia“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera na rampe zachytila o 02:17 postavu v šiltovke, ako ukladá modrú termosku do dodávky číslo 4. Tvár zakrýva šilt a rozvoz mal začať až o šiestej ráno." },
      { icon: "🧪", kind: "Laboratórium", text: "Vzorka peny z viečka termosky obsahuje presne tú istú kvasnicovú kultúru, ktorá chýba z chladiacej pivnice. Bežné pivné kvasnice z varne majú iný profil." },
      { icon: "🗺️", kind: "Mapa", text: "Z chladiacej pivnice vedie na rampu krátka chodba mimo varne. Túto trasu používajú pri nočnom nakladaní len ľudia od rozvozu; z kancelárie ani z varne sa na ňu nedá dostať bez prechodu okolo kamery." },
      { icon: "📄", kind: "Dokument", text: "Rozvozový list bol prepísaný: nočný výjazd je dopísaný iným perom a číslo tachometra nesedí s údajom z predchádzajúceho večera. Podpis pri dopísanom riadku je nečitateľný." },
      { icon: "🕐", kind: "Časová os", text: "01:50 bola kultúra skontrolovaná a zapísaná jej teplota. 02:10 sa otvorila pivnica. 02:15 kultúra zmizla. 02:17 postava naložila termosku do dodávky číslo 4." },
    ],
    statements: [
      "Večer som bol doma a o polnoci som telefonoval s dodávateľom chmeľu, záznam hovoru to potvrdzuje. Kľúč od pivnice mám, ale dodávkou číslo 4 nejazdím a pracovné rukavice nenosím.",
      "Kultúru som o 01:50 skontrolovala, zapísala teplotu a odišla som taxíkom domov, účtenka je z 01:55. V laboratóriu nosím tenké jednorazové rukavice, nie pracovné.",
      "V noci som v pivovare vôbec nebol a dodávku som si vzal až ráno. Šiltovku nosím a rukavice s chýbajúcim hrotom na palci mám tiež, ale termosku na rampe som nikdy nevidel.",
      "Do jednej som bola v kancelárii na videohovore s účtovníčkou a potom som zamkla hlavný vchod a odišla domov. Kľúč od pivnice som mala pri sebe a na rampu som nešla.",
    ],
    reveal: "Kultúru ukradol Filip Drotár. Telefón v dodávke číslo 4, ktorou jazdí len on, sľuboval konkurencii kultúru o druhej, kamera ho v šiltovke zachytila s modrou termoskou o 02:17 a odtlačok rukavice s chýbajúcim hrotom palca zostal na chladiacom boxe. Simona odišla taxíkom už o 01:55, Katarína bola na videohovore a Ondrej doma pri telefóne. Filip vošiel chodbou z rampy, kultúru prelial do termosky a ukryl ju v dodávke pre konkurenčný pivovar. Prepísaný rozvozový list mal nočný výjazd zakryť.",
  },
  {
    title: "Obraz, ktorý odišiel v obale na plagáty",
    intro: "Po zatvorení mestskej galérie zostal v depozitári len prázdny rám malého, ale cenného obrazu pripraveného na výstavu. Alarm mlčal a sklo nebolo rozbité. Obraz zmizol v krátkej chvíli medzi zatvorením a odchodom posledných zamestnancov.",
    suspects: ["Adam Révész – reštaurátor", "Marta Ilavská – kurátorka", "Peter Szabó – pracovník ostrahy", "Anna Kmeťová – sprievodkyňa"],
    culprit: 0,
    method: "Zabalil obraz do obalu na plagáty a vyniesol ho zamestnaneckým východom",
    methods: ["Zabalil obraz do obalu na plagáty a vyniesol ho zamestnaneckým východom", "Ukryl obraz za veľkú tapisériu vo výstavnej sále", "Poslal obraz poštou ako falošnú výpožičku", "Vyrezal plátno z rámu a schoval ho do dáždnika"],
    motive: "Chcel obraz predať súkromnému zberateľovi a splatiť svoje dlhy",
    motives: ["Chcel obraz vystaviť pod vlastným menom", "Chcel zabrániť výstave, s ktorou nesúhlasil", "Chcel obraz predať súkromnému zberateľovi a splatiť svoje dlhy", "Chcel kurátorku pripraviť o pracovné miesto"],
    place: "Depozitár galérie",
    places: ["Vstupná hala", "Depozitár galérie", "Kaviareň galérie", "Výstavná sála"],
    time: "18:20",
    times: ["16:45", "20:10", "18:20", "12:30"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "Na stole v depozitári leží prázdny rám a vedľa neho kúsok hnedej baliacej pásky. Rovnaká páska sa našla aj pri zamestnaneckom východe, akoby tam niekto balík ešte narýchlo dolepoval." },
      { icon: "👆", kind: "Odtlačok", text: "Na zadnej strane rámu zostal odtlačok prsta v čerstvom reštaurátorskom laku. Rámu sa niekto dotýkal rukou, ktorá v ten deň pracovala s lakom, a lak ešte nebol suchý." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v reštaurátorskej dielni odišla popoludní správa: „Dnes večer budem mať pre vás malý obraz bez papierov. Cena platí len do zajtra.“ Príjemca je uložený len pod iniciálkami." },
      { icon: "🎥", kind: "Kamera", text: "Kamera pri zamestnaneckom východe zachytila o 18:24 postavu v pracovnej zástere so škvrnou od farby, ako nesie dlhý obal na plagáty. Obal jej zakrýva tvár a pri príchode do práce taký obal nikto nemal." },
      { icon: "🧪", kind: "Laboratórium", text: "Vlákna z hnedej pásky obsahujú rovnaký pigment a lak, aké sa používajú na chýbajúcom obraze. Páska sa s obrazom musela dotknúť ešte pred odnesením." },
      { icon: "🗺️", kind: "Mapa", text: "Z depozitára sa dá zamestnaneckým východom odísť bez prechodu cez vstupnú halu. Východ otvára len čipová karta zamestnanca a záznam ukazuje jedno otvorenie o 18:24." },
      { icon: "📄", kind: "Dokument", text: "V protokole o manipulácii s obrazom je o 18:05 podpis, ktorý sa nedá prečítať, a poznámka „kontrola laku“. V ten deň sa lak na obraze oficiálne nekontroloval a nikto takú prácu nenahlásil." },
      { icon: "🕐", kind: "Časová os", text: "18:00 galéria zatvorila pre verejnosť. 18:05 niekto podpísal protokol v depozitári. 18:20 obraz zmizol z rámu. 18:24 postava s obalom na plagáty odišla zamestnaneckým východom." },
    ],
    statements: [
      "Celé popoludnie som bol vo svojej dielni v pracovnej zástere a do depozitára som vôbec nešiel. Obal na plagáty som niesol len preto, že som si domov bral vlastné výkresy.",
      "Od 17:45 do 19:00 som viedla prednášku pre dvadsať návštevníkov vo výstavnej sále a záznam prednášky to dokazuje. S lakom nepracujem a čip od depozitára nemám.",
      "O 18:20 som robil obchôdzku vstupnej haly a kontroloval zámky, kamera ma ukazuje pri hlavnom vchode. Pracovnú zásteru nenosím a do depozitára som v ten deň nevstúpil.",
      "Po zatvorení som sprevádzala poslednú skupinu ku šatni a odišla som hlavným vchodom. Čipovú kartu od depozitára nemám a obaly na plagáty používam len pri výstavách v hale.",
    ],
    reveal: "Obraz ukradol Adam Révész. Odtlačok v čerstvom laku na ráme, postava v pracovnej zástere s obalom na plagáty o 18:24 a telefón v reštaurátorskej dielni sľubujúci obraz bez papierov tvoria jeden reťazec. Marta prednášala pred dvadsiatimi ľuďmi, Peter bol pri hlavnom vchode a Anna nemá čip od depozitára. Adam o 18:05 podpísal protokol, obraz vybral z rámu, zabalil ho hnedou páskou do obalu a vyniesol zamestnaneckým východom, aby ho predal zberateľovi a splatil dlhy. Jeho tvrdenie, že v obale mal vlastné výkresy, vyvracia pigment a lak na páske.",
  },
  {
    title: "Pokladnička z klubovne internátu",
    intro: "V klubovni vysokoškolského internátu sa celý semester zbierali peniaze na spoločný výlet a pokladnička bola takmer plná. Krátko pred polnocou zmizla z uzamknutej miestnosti bez poškodených dverí. V budove bolo v noci len niekoľko ľudí.",
    suspects: ["Viera Poláková – vychovávateľka", "Nikola Hroncová – študentka", "Dávid Kollár – študent", "Štefan Beňo – správca internátu"],
    culprit: 3,
    method: "Otvoril klubovňu správcovským kľúčom a pokladničku ukryl do skrine s čistiacimi prostriedkami",
    methods: ["Vyliezol do klubovne cez pootvorené okno", "Požičal si kartu spolubývajúceho a peniaze vzal z pokladničky", "Otvoril klubovňu správcovským kľúčom a pokladničku ukryl do skrine s čistiacimi prostriedkami", "Vymenil pokladničku za rovnakú prázdnu počas upratovania"],
    motive: "Chcel peniazmi zaplatiť opravu svojho auta",
    motives: ["Chcel kúpiť lístky na koncert pre celú chodbu", "Chcel peniazmi zaplatiť opravu svojho auta", "Chcel výlet zrušiť, lebo s ním nesúhlasil", "Chcel peniaze požičať sestre na učebnice"],
    place: "Klubovňa vysokoškolského internátu",
    places: ["Jedáleň internátu", "Klubovňa vysokoškolského internátu", "Práčovňa v suteréne", "Vrátnica"],
    time: "23:10",
    times: ["21:00", "23:10", "01:25", "19:40"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "Na prahu klubovne je stopa gumenej podrážky a kvapka modrého čistiaceho prostriedku. Rovnaká stopa vedie po chodbe ku skrini s čistiacimi prostriedkami a tam sa stráca." },
      { icon: "👆", kind: "Odtlačok", text: "Na viečku pokladničky, nájdenej neskôr v skrini s čistiacimi prostriedkami, zostal odtlačok palca s tenkou jazvou naprieč bruškom. Pokladničku niekto prenášal holou rukou a ukryl ju medzi fľašami." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v správcovskej kancelárii odišla večer správa automechanikovi: „Zajtra ráno ti zaplatím celú opravu v hotovosti, peniaze už budem mať.“ Odosielateľ sa v správe nepredstavuje." },
      { icon: "🎥", kind: "Kamera", text: "Kamera na chodbe zachytila o 23:08 postavu so zväzkom kľúčov s červeným príveskom pri dverách klubovne. Tvár je v tieni a o štyri minúty neskôr postava odchádza smerom ku skrini s čistiacimi prostriedkami." },
      { icon: "🧪", kind: "Laboratórium", text: "Modrá látka z prahu klubovne je rovnaký čistiaci prostriedok, aký sa používa zo skrine na chodbe. Na rukaviciach nájdených v tej istej skrini je ho čerstvá vrstva." },
      { icon: "🗺️", kind: "Mapa", text: "Skriňa s čistiacimi prostriedkami je len niekoľko metrov od klubovne a z vrátnice na ňu nie je vidieť. Študenti do nej nemajú prístup a jej kľúč je na tom istom zväzku ako kľúč od klubovne." },
      { icon: "📄", kind: "Dokument", text: "V zozname kľúčov je zapísané, že kľúč číslo 7 od klubovne aj skrine bol vydaný len jednému zamestnancovi a náhradný je zapečatený u riaditeľky. Vychovávateľka má vlastný strieborný kľúč len od klubovne, nie od skrine." },
      { icon: "🕐", kind: "Časová os", text: "22:50 pokladnička bola odovzdaná a zamknutá v klubovni. 23:08 postava s červeným príveskom vošla ku klubovni. 23:10 pokladnička zmizla. 23:20 bola zistená strata." },
    ],
    statements: [
      "Pokladničku som o 22:50 zamkla v klubovni svojím strieborným kľúčom a potom som bola na vrátnici s nočnou službou. Kľúč som mala celý čas vo vrecku a od skrine s čistiacimi prostriedkami kľúč nemám.",
      "Peniaze som počítala pred vychovávateľkou a pokladničku som jej odovzdala. Potom som odišla na izbu a učila som sa so spolubývajúcou až do polnoci, žiadny kľúč od klubovne nemám.",
      "Celý večer som bol v knižnici a vrátil som sa až o 23:40, vstupná karta aj knihovníčka to potvrdzujú. Do klubovne som v noci vôbec nešiel.",
      "Po desiatej som už bol doma a do internátu som sa v noci nevrátil. Zväzok kľúčov s červeným príveskom je môj, to áno, ale nechal som ho v kancelárii a jazvu na palci mám z práce.",
    ],
    reveal: "Pokladničku vzal Štefan Beňo. Kamera ukazuje jeho zväzok kľúčov s červeným príveskom, odtlačok palca s jazvou zostal na viečku a modrý čistiaci prostriedok viedol od klubovne k jeho skrini, do ktorej študenti ani vychovávateľka nemajú kľúč. Viera bola na vrátnici, Nikola sa učila so spolubývajúcou a Dávid bol v knižnici. Štefan o 23:08 otvoril klubovňu kľúčom číslo 7, pokladničku ukryl medzi čistiace prostriedky a peniaze chcel ráno zaplatiť automechanikovi, ako sľubovala správa z jeho kancelárie. Jeho tvrdenie, že bol doma, vyvracia kamera aj odtlačok.",
  },
  {
    title: "Trofejný kapor pred pretekmi",
    intro: "Noc pred rybárskymi pretekmi ležala nad rybníkom hmla a v ohradenej sádke pomaly krúžil trofejný kapor, hlavná atrakcia podujatia. Ráno bola sádka prázdna, plot nepoškodený a ostatné ryby na mieste. Kapor zmizol ešte pred svitaním.",
    suspects: ["Jana Medveďová – organizátorka pretekov", "Boris Lipka – rybársky hospodár", "Roman Farkaš – predavač v bufete", "Eva Šimková – dobrovoľná ochrankyňa prírody"],
    culprit: 1,
    method: "Odomkol sádku náhradným kľúčom a kapra odviezol v nádrži na prívese",
    methods: ["Pretrhol sieť a kapra vytiahol člnom cez rybník", "Odomkol sádku náhradným kľúčom a kapra odviezol v nádrži na prívese", "Vypustil vodu zo sádky a kapra vzal v podberáku", "Ukryl kapra v mraziacom boxe bufetu"],
    motive: "Chcel kapra predať súkromnému majiteľovi rybníka",
    motives: ["Chcel kapra vypustiť do voľnej prírody", "Chcel kapra predať súkromnému majiteľovi rybníka", "Chcel preteky zrušiť, lebo sa bál búrky", "Chcel kapra darovať zoologickej záhrade"],
    place: "Ohradená sádka pri rybníku",
    places: ["Bufet pri hrádzi", "Ohradená sádka pri rybníku", "Lodenica", "Parkovisko pre pretekárov"],
    time: "04:30",
    times: ["22:15", "04:30", "06:50", "19:05"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "V mokrej tráve pri sádke sú stopy úzkych pneumatík prívesu a odtlačok vysokej čižmy s hlbokým vzorom. Stopy vedú od sádky po poľnej ceste za hrádzu, nie k hlavnému parkovisku." },
      { icon: "👆", kind: "Odtlačok", text: "Na zámke sádky zostal odtlačok prsta v rybárskej rukavici so stopou krmiva. Zámku otváral niekto, kto v ten večer pripravoval krmivo pre ryby." },
      { icon: "💬", kind: "Správy", text: "Z telefónu zabudnutého v lodenici odišla o 03:55 správa: „Kapor bude o pol piatej naložený. Príves postav za hrádzu, aby ho nebolo vidieť.“ Príjemca je uložený len ako „rybník“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera na hrádzi zachytila o 04:34 auto s prívesom a veľkou nádržou, v ktorej špliecha voda. Vodič má klobúk stiahnutý do čela a poznávaciu značku zakrýva blato." },
      { icon: "🧪", kind: "Laboratórium", text: "Voda a šupina nájdená pri sádke pochádzajú z kapra chovaného v sádke; šupina má rovnaké nezvyčajné sfarbenie ako trofejný kapor a v nádrži na prívese by po ňom zostala rovnaká stopa." },
      { icon: "🗺️", kind: "Mapa", text: "Od sádky vedie poľná cesta za hrádzu mimo hlavného parkoviska. Túto skratku poznajú len ľudia, ktorí sa o rybník starajú celý rok; od bufetu ani z parkoviska sa na ňu nedá dostať bez prechodu okolo kamery." },
      { icon: "📄", kind: "Dokument", text: "Evidencia kľúčov ukazuje, že náhradný kľúč od sádky si večer prevzal jeden človek a ráno ho vrátil mokrý. Podpis pri prevzatí je rozmazaný od vody a nedá sa prečítať." },
      { icon: "🕐", kind: "Časová os", text: "04:10 kontrola pri sádke potvrdila, že kapor tam ešte bol. 04:30 bola zámka odomknutá. 04:34 auto s prívesom odišlo za hrádzu. 05:15 bola zistená strata." },
    ],
    statements: [
      "Noc pred pretekmi som bola doma a pripravovala som štartovné čísla, správy pretekárom to potvrdzujú. Na rybník som prišla až o 05:15 a hneď som ohlásila stratu kapra.",
      "Na rybník som prišiel až o šiestej ráno a príves som v noci vôbec nepoužil. Vysoké čižmy a klobúk nosím a krmivo som večer pripravoval, ale náhradný kľúč som mal doma v zásuvke.",
      "Do polnoci som upratoval bufet a potom som spal v karavane pri parkovisku. Kamera pri karavane ukazuje, že som z neho do rána nevyšiel a príves nemám.",
      "O 04:10 som počas kontroly videla kapra v sádke a zapísala som to do denníka. Potom som pokračovala po hrádzi opačným smerom a stretla som hliadku, ktorá to potvrdí.",
    ],
    reveal: "Kapra ukradol Boris Lipka. Stopy vysokých čižiem a prívesu, rukavica s krmivom na zámke a vodič v klobúku na kamere o 04:34 sedia na neho; telefón v lodenici navyše sľuboval kapra naloženého o pol piatej. Jana bola doma pri štartovných číslach, Roman spal v karavane pod kamerou a Eva o 04:10 kapra ešte videla a odišla opačným smerom k hliadke. Boris náhradným kľúčom odomkol sádku, kapra naložil do nádrže na prívese a poľnou cestou ho odviezol kupcovi. Jeho tvrdenie, že prišiel až o šiestej, vyvracia kamera aj mokrý vrátený kľúč.",
  },
  {
    title: "Prsteň z cirkusovej šatne",
    intro: "Počas prestávky večerného predstavenia stíchla manéž a v šatni artistov zostala len otvorená prázdna škatuľka. Vzácny prsteň hlavnej akrobatky zmizol zo zamknutej šatne, kam sa diváci nemohli dostať. Predstavenie muselo pokračovať, akoby sa nič nestalo.",
    suspects: ["Viktor Lano – kúzelník", "Sára Belková – akrobatka", "Michal Huba – ošetrovateľ koní", "Denisa Králiková – pokladníčka"],
    culprit: 0,
    method: "Ukryl prsteň do falošného dna kufra na rekvizity",
    methods: ["Ukryl prsteň do falošného dna kufra na rekvizity", "Prehodil prsteň cez okno šatne komplicovi", "Zašil prsteň do kostýmu akrobatky", "Ukryl prsteň v krmive pre kone"],
    motive: "Chcel prsteň predať a založiť si vlastné vystúpenie",
    motives: ["Chcel akrobatku prinútiť odísť z cirkusu", "Chcel prsteň použiť ako rekvizitu v novom triku", "Chcel prsteň predať a založiť si vlastné vystúpenie", "Chcel sa pomstiť riaditeľovi cirkusu"],
    place: "Šatňa artistov v cirkusovom šapite",
    places: ["Pokladňa pri vchode", "Stajňa za šapitom", "Šatňa artistov v cirkusovom šapite", "Manéž"],
    time: "20:50",
    times: ["18:15", "20:50", "22:30", "16:40"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "Na podlahe šatne ležia zlaté trblietky a vedľa nich otvorená prázdna škatuľka od prsteňa. Trblietky sú ploché a okrúhle, nie ako hviezdičky z akrobatkinho kostýmu." },
      { icon: "👆", kind: "Odtlačok", text: "Na falošnom dne kufra na rekvizity, nájdeného v prípravni, zostal odtlačok palca v zlatých trblietkach. Niekto falošné dno nedávno otváral a niečo pod neho ukladal." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v prípravni odišla pred predstavením správa záložni: „Dnes večer prinesiem zlatý prsteň so zeleným kameňom. Potrebujem peniaze na vlastnú šou.“ Odosielateľ sa nepodpísal." },
      { icon: "🎥", kind: "Kamera", text: "Kamera v zákulisí zachytila o 20:48 postavu v veste s plochými zlatými trblietkami, ako vchádza do šatne artistov. Tvár má odvrátenú a v ruke drží kufor na rekvizity." },
      { icon: "🧪", kind: "Laboratórium", text: "Vo falošnom dne kufra sa našli zelené čiastočky z kameňa prsteňa a ploché zlaté trblietky. Prsteň tam musel byť ukrytý aspoň krátko po krádeži." },
      { icon: "🗺️", kind: "Mapa", text: "Šatňa artistov je spojená s prípravňou krátkou chodbou mimo kamery pri manéži. Z pokladne ani zo stajne sa do nej nedá prísť bez prechodu okolo kamery v zákulisí, ktorá v tom čase nikoho iného nezachytila." },
      { icon: "📄", kind: "Dokument", text: "Program predstavenia ukazuje, že počas prestávky od 20:40 do 21:00 bolo jedno číslo mimo manéže a jeho účinkujúci čakal v prípravni. Ostatní boli v tom čase na svojich miestach pred divákmi alebo pri koňoch." },
      { icon: "🕐", kind: "Časová os", text: "20:40 začala prestávka. 20:48 postava v trblietavej veste vošla do šatne. 20:50 prsteň zmizol. 20:55 bola nájdená prázdna škatuľka." },
    ],
    statements: [
      "Počas prestávky som čakal pri manéži a do šatne artistov som vôbec nešiel. Vestu s plochými zlatými trblietkami a kufor na rekvizity mám, ale kufor som mal celý čas pri sebe a nikto sa ho nedotkol.",
      "Prsteň som pred predstavením uložila do škatuľky v šatni. Počas prestávky som bola v manéži na nácviku pred divákmi a môj kostým má trblietky v tvare hviezdičiek.",
      "Celú prestávku som bol v stajni a ošetroval som koňa so zranenou nohou, veterinárka bola pri mne. Do šatne som nešiel a trblietavý kostým nemám.",
      "Od začiatku predstavenia som predávala lístky a po prestávke som počítala tržbu s riaditeľom. Do zákulisia som vôbec nešla a kufor na rekvizity nemám.",
    ],
    reveal: "Prsteň ukradol Viktor Lano. Ploché zlaté trblietky z jeho vesty ležali pri prázdnej škatuľke, kamera ho v tej veste s kufrom zachytila vchádzať do šatne o 20:48 a vo falošnom dne kufra zostali zelené čiastočky z kameňa. Sára bola v manéži pred divákmi, Michal s veterinárkou v stajni a Denisa pri pokladni s riaditeľom. Viktor počas prestávky vošiel chodbou z prípravne, prsteň ukryl do falošného dna a chcel ho večer predať záložni, aby si založil vlastné vystúpenie, ako sľubovala správa z prípravne. Jeho tvrdenie, že čakal pri manéži, vyvracia kamera.",
  },
  {
    title: "Obálka z nočného trezoru",
    intro: "Krátko po zatvorení malej pobočky banky zostala v trezore len prázdna obálka s číslom rannej zásielky. Zapečatená obálka s hotovosťou na prevoz zmizla bez poškodeného trezoru a bez alarmu. Niekto z prítomných musel poznať poriadok v trezorovej miestnosti.",
    suspects: ["Henrich Molnár – riaditeľ pobočky", "Iveta Gašparová – finančná poradkyňa", "Klaudia Nemcová – pokladníčka", "Roman Štefánik – technik bankomatu"],
    culprit: 2,
    method: "Vymenila zapečatenú obálku za prázdnu s rovnakým číslom",
    methods: ["Odomkla trezor kódom riaditeľa a hotovosť vzala v taške", "Vymenila zapečatenú obálku za prázdnu s rovnakým číslom", "Ukryla obálku v bankomate počas jeho údržby", "Poslala obálku do inej pobočky bez záznamu"],
    motive: "Chcela hotovosťou zakryť vlastnú chybu v účtoch",
    motives: ["Chcela riaditeľa pripraviť o miesto", "Chcela hotovosť použiť na dovolenku", "Chcela hotovosťou zakryť vlastnú chybu v účtoch", "Chcela pomôcť klientovi splatiť úver"],
    place: "Trezorová miestnosť malej pobočky banky",
    places: ["Poradenská kancelária", "Priestor bankomatu", "Trezorová miestnosť malej pobočky banky", "Vstupná hala pobočky"],
    time: "17:35",
    times: ["15:20", "17:35", "19:10", "08:45"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "Na stole v trezorovej miestnosti leží prázdna obálka s číslom pôvodnej zásielky. Jej pečať je nalepená nakrivo a posledná číslica čísla je prepísaná modrým perom." },
      { icon: "👆", kind: "Odtlačok", text: "Na vnútornej strane prázdnej obálky zostal odtlačok prsta s modrým atramentom. Obálku niekto pripravoval rukou, ktorá v ten deň veľa písala modrým perom." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného pri pokladni odišla po zatvorení správa: „Ak zajtra nebude sedieť pokladňa, som skončila. Musím to dnes nejako dorovnať.“ Príjemkyňa je uložená len ako „kolegyňa“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera zachytila o 17:33 postavu v svetri s vyhrnutými rukávmi, ako v trezorovej miestnosti vymieňa dve rovnaké obálky. Jednu vložila do trezoru a druhú do zásuvky; tvár je mimo záberu." },
      { icon: "🧪", kind: "Laboratórium", text: "Lepidlo a modrý atrament na prázdnej obálke pochádzajú zo stola číslo 2 pri pokladni, nie z centrálneho skladu banky. Sedmička v čísle je napísaná s vodorovnou čiarkou." },
      { icon: "🗺️", kind: "Mapa", text: "Trezorová miestnosť susedí len s pokladňou. Z poradenskej kancelárie ani od bankomatu sa do nej nedá vstúpiť bez záznamu prístupovej karty a taký záznam v tom čase chýba." },
      { icon: "📄", kind: "Dokument", text: "Evidencia pečatí ukazuje, že číslo na prázdnej obálke bolo prepísané a pôvodné číslo je v knihe zapísané dvakrát, raz s inou poslednou číslicou. Rukopis v knihe má sedmičky s vodorovnou čiarkou." },
      { icon: "🕐", kind: "Časová os", text: "17:20 pobočka bola zamknutá pre verejnosť. 17:33 postava vymenila obálky. 17:35 pôvodná obálka zmizla. 17:45 všetci zamestnanci odišli." },
    ],
    statements: [
      "Po zatvorení som bol na videohovore s centrálou a do trezorovej miestnosti som nešiel, záznam hovoru trvá až do 17:50. Píšem čiernym perom a sedmičky bez čiarky.",
      "Od 17:00 som mala schôdzku s klientom v poradenskej kancelárii a odišla som s ním hlavným vchodom. Prístup do trezorovej miestnosti nemám a pri pokladni nesedávam.",
      "Obálku som pripravila ešte pred zatvorením pri svojom stole číslo 2 a potom som už do trezorovej miestnosti nešla. Modrým perom píšem a sedmičku robím s čiarkou, ale žiadnu druhú obálku som nemala.",
      "Bankomat som opravoval do 17:15 a potom som odišiel, servisný záznam aj kamera pri vchode to potvrdzujú. Do trezorovej miestnosti prístup nemám.",
    ],
    reveal: "Obálku vymenila Klaudia Nemcová. Modrý atrament a sedmička s čiarkou na prepísanom čísle, lepidlo zo stola číslo 2 a správa od pokladne o nesediacej pokladni vedú k nej; kamera o 17:33 ukazuje výmenu obálok v trezorovej miestnosti. Henrich bol na videohovore, Iveta s klientom bez prístupu a Roman odišiel už o 17:15. Klaudia pripravila prázdnu obálku s rovnakým číslom, pôvodnú ukryla vo svojej zásuvke a hotovosťou chcela zakryť vlastnú chybu v účtoch. Jej tvrdenie, že po zatvorení do trezorovej miestnosti nešla, vyvracia kamera aj evidencia pečatí.",
  },
  {
    title: "Vzácna orchidea zo skleníka",
    intro: "Skoro ráno, ešte pred otvorením predajne, zmizla zo súkromného pestovateľského skleníka vzácna orchidea pripravená na výstavu. Sklo nebolo rozbité a ostatné rastliny zostali nedotknuté. Po orchidei zostal len prázdny kvetináč a pár lupienkov pri servisnom vchode.",
    suspects: ["Laura Benková – botanička", "Oľga Tóthová – správkyňa skleníka", "Nina Kráľová – dobrovoľníčka", "Samuel Drahoš – záhradník"],
    culprit: 3,
    method: "Preniesol orchideu v prepravke na sadenice cez servisný vchod",
    methods: ["Spustil orchideu lanom cez strešné okno skleníka", "Ukryl orchideu medzi kompostom v záhradnom vozíku", "Preniesol orchideu v prepravke na sadenice cez servisný vchod", "Vymenil orchideu za podobnú rastlinu z predajne"],
    motive: "Chcel orchideu predať súkromnému zberateľovi",
    motives: ["Chcel orchideu predať súkromnému zberateľovi", "Chcel výstavu zrušiť, lebo nesúhlasil s jej témou", "Chcel orchideu darovať matke k sviatku", "Chcel dokázať, že skleník nie je bezpečný"],
    place: "Tropický pestovateľský skleník",
    places: ["Predajňa rastlín", "Tropický pestovateľský skleník", "Kancelária správkyne", "Vonkajšie záhony"],
    time: "06:10",
    times: ["06:10", "08:30", "21:45", "12:15"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "Na zemi pri servisnom vchode je čerstvá stopa prepravky a niekoľko kvetných lupienkov vzácnej orchidey. Stopa vedie od tropického skleníka priamo na zásobovacie parkovisko." },
      { icon: "👆", kind: "Odtlačok", text: "Na prázdnom kvetináči zostal odtlačok pracovnej rukavice so stopou špeciálneho substrátu pre orchidey. Rastlinu niekto vyberal v rukaviciach, ktoré sa používajú pri presádzaní." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v šatni zamestnancov odišla večer správa: „Orchidea bude ráno o šiestej pripravená. Prines hotovosť a nikoho so sebou neber.“ Príjemca je uložený len ako „zberateľ“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera pri servisnom vchode zachytila o 06:12 postavu v zelenej čiapke s prepravkou na sadenice prikrytou plachtou. V prepravke sa črtala vysoká rastlina a tvár zakrýva šilt čiapky." },
      { icon: "🧪", kind: "Laboratórium", text: "Peľ a substrát z prepravky nájdenej pri parkovisku sa zhodujú so vzácnou orchideou zo skleníka, nie s bežnými sadenicami z vonkajších záhonov." },
      { icon: "🗺️", kind: "Mapa", text: "Servisný vchod vedie z tropického skleníka priamo na zásobovacie parkovisko. Hlavný vchod pre návštevníkov bol v tom čase zamknutý a predajňa ešte zatvorená." },
      { icon: "📄", kind: "Dokument", text: "Záznam prístupov ukazuje, že o 06:05 bol na servisnom vchode použitý čip končiaci číslom 47. Ostatné čipy sa v ten deň prihlásili až po siedmej hodine." },
      { icon: "🕐", kind: "Časová os", text: "05:55 nočný strážnik skontroloval orchideu na mieste. 06:05 čip 47 otvoril servisný vchod. 06:10 orchidea zmizla. 06:12 postava v zelenej čiapke odišla s prepravkou." },
    ],
    statements: [
      "Do skleníka som prišla až o 07:30 a hneď som si všimla prázdne miesto po orchidei. Ráno som bola doma a pripravovala prednášku, môj čip končí číslom 12.",
      "O šiestej som bola na porade vedenia pestovateľstva v inej budove a zápis z porady to potvrdzuje. Môj čip končí číslom 08 a zelenú čiapku nenosím.",
      "Ako dobrovoľníčka nemám čip od servisného vchodu. Prišla som až o ôsmej a pomáhala som pri vonkajších záhonoch, prepravku som v ten deň nedržala.",
      "Ráno som do skleníka vôbec nešiel a prepravku som niesol len s obyčajnými sadenicami. Zelenú čiapku nosím a môj čip končí číslom 47, ale orchideu som nevidel.",
    ],
    reveal: "Orchideu ukradol Samuel Drahoš. Servisný vchod otvoril o 06:05 jeho čip končiaci 47, kamera o 06:12 ukazuje postavu v jeho zelenej čiapke s prepravkou a peľ v prepravke patrí vzácnej orchidei. Laura prišla až o 07:30, Oľga bola na porade v inej budove a Nina čip vôbec nemá. Samuel rastlinu ukryl v prepravke na sadenice, vyniesol ju servisným vchodom a chcel ju predať zberateľovi, ktorému večer písal z telefónu v šatni. Jeho tvrdenie, že v skleníku nebol, vyvracia záznam čipu aj kamera.",
  },
  {
    title: "Historická prilba zo zbrojnice",
    intro: "Počas večerného cvičenia hasičov na dvore zmizla zo skladu výstroje historická prilba, ktorá mala byť vystavená na oslavách založenia zboru. Skrinka s prilbou nebola vypáčená. Kým všetci cvičili vonku, niekto vošiel dovnútra.",
    suspects: ["Peter Vlček – veliteľ zboru", "Martin Šebesta – mechanik vozidiel", "Lucia Hanzelová – dobrovoľná hasička", "Karol Fiala – správca zbrojnice"],
    culprit: 1,
    method: "Ukryl prilbu do športovej tašky a vyniesol ju cez dielňu",
    methods: ["Ukryl prilbu do športovej tašky a vyniesol ju cez dielňu", "Zabalil prilbu do hadice a uložil ju do zásahového auta", "Prehodil prilbu cez plot zbrojnice komplicovi", "Zamkol prilbu do skrinky na náradie a kľúč zahodil"],
    motive: "Chcel prilbu predať zberateľovi a splatiť dlh",
    motives: ["Chcel prilbu nosiť na vlastných oslavách", "Chcel prilbu predať zberateľovi a splatiť dlh", "Chcel veliteľa pripraviť o dôveru zboru", "Chcel prilbu požičať do múzea v susednej obci"],
    place: "Sklad výstroje hasičskej zbrojnice",
    places: ["Dvor zbrojnice", "Sklad výstroje hasičskej zbrojnice", "Zasadacia miestnosť", "Garáž zásahových áut"],
    time: "19:45",
    times: ["17:30", "21:20", "19:45", "15:10"],
    evidence: [
      { icon: "📸", kind: "Fotografia", text: "Na podlahe skladu je čerstvá stopa motorového oleja a odtlačok pracovnej topánky. Stopa vedie zo skladu bočnou chodbou do dielne a tam sa stráca medzi škvrnami od opráv." },
      { icon: "👆", kind: "Odtlačok", text: "Na vnútornej strane skrinky s prilbou zostal odtlačok prsta v motorovom oleji. Skrinku otváral niekto, kto mal ruky od práce na motore a neutrel si ich." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v dielni odišla pred cvičením správa: „Historickú prilbu budem mať dnes večer. Zaplatíš hneď a bez otázok.“ Príjemca je uložený len ako „zberateľ“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera pri dielni zachytila o 19:47 postavu v montérkach so športovou taškou, ktorá mala okrúhly tvar prilby. Na cvičenie tá istá postava prišla s taškou naplocho zloženou." },
      { icon: "🧪", kind: "Laboratórium", text: "V športovej taške nájdenej v dielni sa našli mosadzné čiastočky a leštiaca pasta rovnaké ako na historickej prilbe. Taška predtým slúžila len na športové oblečenie." },
      { icon: "🗺️", kind: "Mapa", text: "Zo skladu výstroje vedie do dielne bočná chodba, ktorú počas cvičenia nikto nesledoval. Z dvora ani zo zasadacej miestnosti sa do nej nedá vojsť nepozorovane." },
      { icon: "📄", kind: "Dokument", text: "V knihe výstroje je o 19:40 zápis o prevzatí kľúča od skladu s nečitateľným podpisom. Kľúč bol vrátený až po cvičení a v knihe chýba poznámka, na čo bol použitý." },
      { icon: "🕐", kind: "Časová os", text: "19:30 začalo cvičenie na dvore. 19:40 niekto prevzal kľúč od skladu. 19:45 prilba zmizla. 19:47 postava v montérkach odišla cez dielňu so športovou taškou." },
    ],
    statements: [
      "Celé cvičenie som viedol na dvore a videlo ma dvanásť hasičov. Do skladu som vošiel až po cvičení, keď sme zistili, že prilba chýba, a montérky som nemal.",
      "Počas cvičenia som bol len pri zásahovom aute na dvore a do skladu som vôbec nešiel. Montérky a športovú tašku mám, to áno, ale taška bola prázdna a ruky som mal čisté.",
      "Od začiatku cvičenia som bola pri hadiciach na dvore s ostatnými hasičmi. Kľúč od skladu som nikdy nemala a do dielne som nešla.",
      "Počas cvičenia som pripravoval občerstvenie v zasadacej miestnosti a zapisoval účasť. Zo zasadacej miestnosti som odišiel až po ohlásení straty.",
    ],
    reveal: "Prilbu ukradol Martin Šebesta. Odtlačok v motorovom oleji v skrinke, postava v montérkach s okrúhlou športovou taškou na kamere o 19:47 a mosadzné čiastočky v taške v dielni sedia na neho; telefón v dielni navyše sľuboval prilbu zberateľovi ešte pred cvičením. Peter viedol cvičenie pred dvanástimi hasičmi, Lucia bola pri hadiciach a Karol v zasadacej miestnosti. Martin o 19:40 prevzal kľúč od skladu, prilbu ukryl do tašky a vyniesol ju cez dielňu, aby ju predal a splatil dlh. Jeho tvrdenie, že bol len pri aute, vyvracia kamera aj kniha výstroje.",
  },
];

export const EXTRA_31_40 = [
  {
    lie: 1,
    key: [3, 4, 2],
    followups: [
      "Elena doplní, že náhradný kľúč večer zavesila háčikom nadol a ráno visel naopak. Hostia pri vchode potvrdia, že od nich počas krádeže neodišla a mala čierne lodičky.",
      "Marek tvrdí, že balík uterákov niesol len do práčovne. Práčovňa je však opačným smerom, než ukazuje kamera, a v ten večer bola zamknutá; na otázku o eukalyptovom oleji len pokrčí plecami.",
      "Petra ukáže rozpis cvičenia v bazéne a hostia potvrdia, že z vody vyšla až po ohlásení krádeže. Jej uteráky sú biele a mentolový gél má stále pri bazéne.",
      "Jozef predloží denník tlaku z kotolne so zápismi každých desať minút. Jeho ťažké topánky a strojový olej na rukách nesedia na stopu pri trezore.",
    ],
  },
  {
    lie: 3,
    key: [7, 3, 2],
    followups: [
      "Nina predloží záznam vysielania počasia každých pätnásť minút. Medzi hláseniami nemala čas odísť z veže do hangára a späť a jej vesta je žltá.",
      "Tomáš ukáže prípravu máp v učebni a potvrdí, že servisný kód mechanikov nikdy nepoznal. Modrú bundu mal na sebe celé ráno.",
      "Lucia predloží dodací list paliva podpísaný o 05:50 pri cisterne, ďaleko od hangára číslo dva. Jej zelená vesta nemá roztrhnutý rukáv.",
      "Rastislav tvrdí, že oranžovú vestu v to ráno požičal neznámemu brigádnikovi. Na letisku však žiadny brigádnik nebol, ortézu má stále na zápästí a na zárez v podrážke nevie odpovedať.",
    ],
  },
  {
    lie: 2,
    key: [2, 3, 4],
    followups: [
      "Ondrej ukáže záznam hovoru s dodávateľom chmeľu a potvrdí, že dodávkou číslo 4 nejazdí. Kľúč od pivnice mal pri sebe doma.",
      "Simona predloží taxikárovu účtenku z 01:55 a záznam teploty kultúry, ktorý zapísala tesne pred odchodom. Jej jednorazové rukavice zostali v laboratóriu.",
      "Filip tvrdí, že správu o kultúre písal len zo žartu. Nevie však vysvetliť termosku s kultúrou pri dodávke číslo 4, prepísaný rozvozový list ani rukavicu s chýbajúcim hrotom.",
      "Katarína ukáže záznam videohovoru s účtovníčkou a potvrdí, že hlavný vchod zamkla až po odchode Simony. Na rampu v noci nešla.",
    ],
  },
  {
    lie: 0,
    key: [7, 3, 1],
    followups: [
      "Adam tvrdí, že protokol v depozitári podpísal omylom a obal niesol prázdny. Nevie vysvetliť lak na ráme, pigment na páske ani správu z telefónu v dielni.",
      "Marta predloží záznam prednášky, na ktorom je počas krádeže viditeľná vo výstavnej sále pred dvadsiatimi návštevníkmi.",
      "Peter ukáže záznam obchôdzky pri hlavnom vchode presne v čase, keď obraz zmizol. Pracovnú zásteru v ten deň nemal.",
      "Anna potvrdí, že nemá čip od depozitára a po zatvorení odišla hlavným vchodom so skupinou návštevníkov.",
    ],
  },
  {
    lie: 3,
    key: [3, 1, 6],
    followups: [
      "Viera ukáže svoj strieborný kľúč a nočná služba potvrdí, že bola na vrátnici. Od skrine s čistiacimi prostriedkami kľúč nemá.",
      "Nikola predloží potvrdenie o odovzdaní pokladničky a spolubývajúca potvrdí spoločné učenie do polnoci.",
      "Dávid predloží vstupnú kartu z knižnice a knihovníčka potvrdí jeho prítomnosť až do 23:40.",
      "Štefan tvrdí, že na kamere je len podobný muž s podobným zväzkom kľúčov. Nevie však vysvetliť odtlačok palca s jazvou na pokladničke ani správu automechanikovi.",
    ],
  },
  {
    lie: 1,
    key: [2, 3, 4],
    followups: [
      "Jana ukáže pripravené štartovné čísla a správy, ktoré v noci posielala z domu pretekárom. Na rybník prišla až o 05:15.",
      "Boris tvrdí, že príves požičal kamarátovi. Kamarát to poprie a na otázku o mokrom náhradnom kľúči a správe z lodenice Boris len mlčí.",
      "Roman predloží záznam z kamery pri karavane, podľa ktorého z neho do rána nevyšiel. Príves ani nádrž nemá.",
      "Eva ukáže zápis z kontroly o 04:10 a hliadka potvrdí, že ju potom stretla na hrádzi opačným smerom od sádky.",
    ],
  },
  {
    lie: 0,
    key: [3, 2, 4],
    followups: [
      "Viktor tvrdí, že do šatne vošiel len po vodu. V šatni však voda nie je a vo falošnom dne jeho kufra sa našli čiastočky z prsteňa aj ploché trblietky z jeho vesty.",
      "Sára potvrdí, že prsteň uložila do škatuľky pred predstavením a počas prestávky bola v manéži pred divákmi. Jej kostým má hviezdičkové trblietky.",
      "Michal predloží záznam veterinárky o ošetrení koňa presne počas prestávky. Do zákulisia šatne nešiel.",
      "Denisa ukáže pokladničný záznam a riaditeľ potvrdí, že s ňou počítal tržbu. Kufor na rekvizity nemá.",
    ],
  },
  {
    lie: 2,
    key: [3, 6, 2],
    followups: [
      "Henrich predloží záznam videohovoru s centrálou, ktorý trval počas celej krádeže. Píše čiernym perom.",
      "Iveta ukáže záznam schôdzky s klientom a klient potvrdí jej odchod hlavným vchodom. Prístup do trezorovej miestnosti nemá.",
      "Klaudia tvrdí, že druhá obálka bola len cvičná. Nevie vysvetliť prepísané číslo so sedmičkou s čiarkou ani to, prečo pôvodná obálka skončila v jej zásuvke.",
      "Roman predloží servisný záznam bankomatu a kamerový záznam svojho odchodu pred pol šiestou.",
    ],
  },
  {
    lie: 3,
    key: [6, 3, 2],
    followups: [
      "Laura ukáže rozpracovanú prednášku a záznam príchodu do záhrady o 07:30. Jej čip končí číslom 12.",
      "Oľga predloží zápis z porady správy záhrady, ktorá sa konala v inej budove. Jej čip končí číslom 08.",
      "Nina potvrdí, že nemá čip od servisného vchodu a prišla až o ôsmej k vonkajším záhonom.",
      "Samuel tvrdí, že prepravku niesol len s obyčajnými sadenicami. Peľ vzácnej orchidey v prepravke, čip 47 a jeho zelená čiapka na kamere to vyvracajú a na správu zberateľovi neodpovedá.",
    ],
  },
  {
    lie: 1,
    key: [6, 3, 2],
    followups: [
      "Peter predloží zoznam účastníkov cvičenia, ktorí ho videli na dvore počas celej krádeže. Montérky nemal.",
      "Martin tvrdí, že kľúč od skladu prevzal len na kontrolu náradia. Nevie vysvetliť mosadzné čiastočky v taške, olej v skrinke ani správu z telefónu v dielni.",
      "Lucia potvrdí, že bola pri hadiciach na dvore a kľúč od skladu nikdy nemala.",
      "Karol ukáže zoznam účastníkov, ktorý zapisoval v zasadacej miestnosti počas cvičenia, a občerstvenie, ktoré tam pripravoval.",
    ],
  },
];

export const CASES_41_50 = [
  {
    title: "Smaragd zo zámockej vitríny",
    intro: "Počas večernej prehliadky zámku sa v knižnici leskla vitrína so smaragdovým náhrdelníkom, ktorý mal ráno putovať na výstavu. Keď návštevníci odišli, vo vitríne ležala len napodobenina a alarm sa ani raz nespustil. Sklo zostalo nepoškodené, takže zlodej poznal zámok aj bezpečnostný kód.",
    suspects: ["Ondrej Varga – kastelán", "Lenka Hrušková – reštaurátorka", "Tomáš Belko – sprievodca", "Marta Kováčová – kuchárka"],
    culprit: 1,
    method: "Vymenila náhrdelník za repliku a alarm vypla kódom z reštaurátorskej dielne",
    methods: ["Rozbila sklo vitríny a utiekla cez okno", "Vymenila náhrdelník za repliku a alarm vypla kódom z reštaurátorskej dielne", "Ukryla náhrdelník v kuchynskom vozíku", "Odpojila elektrinu v celom zámku"],
    motive: "Chcela splatiť dlh za svoju súkromnú dielňu",
    motives: ["Žiarlila na kastelána", "Chcela splatiť dlh za svoju súkromnú dielňu", "Chcela prekaziť výstavu", "Potrebovala náhrdelník na svadbu"],
    place: "Knižnica zámku",
    places: ["Zámocká kaplnka", "Knižnica zámku", "Zámocká kuchyňa", "Veža zámku"],
    time: "21:40",
    times: ["19:15", "20:05", "21:40", "23:10"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Na fotografii vitríny z 21:52 sa v skle odráža žena v modrom pracovnom plášti s malou drevenou škatuľkou v ruke. Tvár jej zakrýva odlesk svetla." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na vnútornej strane zámky vitríny je čerstvý odtlačok palca v tenkej vrstve reštaurátorského lepidla. Vitrínu otváral niekto, kto v ten deň pracoval s lepidlom." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v reštaurátorskej dielni odišla o 22:03 správa: „Zajtra ti dlh vrátim celý, už mám riešenie.“ Odosielateľka sa v správe nepredstavuje." },
      { icon: "🎥", kind: "Kamera", text: "Kamera na chodbe zachytila o 21:38 ženu v modrom pracovnom plášti vstupovať do knižnice a o 21:46 vychádzať s kabelkou, ktorú predtým nemala. Tvár má sklonenú k zemi." },
      { icon: "🧪", kind: "Laboratórium", text: "Na replike vo vitríne našli laboranti čerstvé zvyšky reštaurátorského lepidla, ktoré používa len zámocká dielňa. Replika bola slepená len pred pár hodinami." },
      { icon: "🗺️", kind: "Mapa", text: "Plán zámku ukazuje, že z knižnice vedie do dielne úzka chodba mimo hlavnej kamery, ktorú pozná len personál. Z kuchyne ani z kaplnky sa do knižnice nedá dostať bez prechodu okolo kamery." },
      { icon: "📄", kind: "Dokument", text: "V dielni leží banková upomienka bez viditeľného mena adresáta: ak dlh za súkromnú dielňu nebude do konca týždňa zaplatený, hrozí exekúcia. Obálka bola otvorená v ten istý deň." },
      { icon: "⏱️", kind: "Časová os", text: "Alarm bol vypnutý presne o 21:40 kódom dielne a o 21:44 znova zapnutý. V tom čase bola skupina návštevníkov v kaplnke a v kuchyni sa pripravovala večera." },
    ],
    statements: [
      "Celý večer som bol pri bráne s návštevníkmi a kód dielne nepoznám. Do knižnice som po 20. hodine nevkročil a modrý plášť nenosím.",
      "Po 21. hodine som už bola doma a vitríny sa nedotýkam, starám sa len o obrazy. Modrý pracovný plášť nosím v dielni a obrazy som večer kontrolovala do 21:00.",
      "O 21:40 som viedol skupinu dvanástich ľudí v kaplnke, potvrdí to záznam z kamery. Kód dielne nepoznám a do knižnice som nešiel.",
      "Od 21:00 som pripravovala večeru v kuchyni v bielej zástere a kuchynský personál ma tam videl bez prestávky. Kód dielne ani kľúč od vitríny nemám.",
    ],
    reveal: "Páchateľkou je Lenka Hrušková. Žena v modrom pracovnom plášti na fotografii aj kamere, odtlačok palca v reštaurátorskom lepidle v zámke a alarm vypnutý kódom dielne o 21:40 sedia na ňu. Ondrej bol pri bráne bez kódu, Tomáš v kaplnke s dvanástimi ľuďmi a Marta v kuchyni v bielej zástere. Lenka vymenila náhrdelník za repliku slepenú jej lepidlom, originál si odniesla v kabelke bočnou chodbou a dlh za súkromnú dielňu chcela splatiť z jeho predaja, ako naznačuje upomienka aj správa z dielne. Jej tvrdenie, že bola doma, vyvracia kamera.",
    premium: true,
  },
  {
    title: "Kryštál z hlbokej jaskyne",
    intro: "V neprístupnej Sieni ticha objavil výskumný tím vzácny ametystový kryštál, ktorý mal putovať do múzea. Pri návrate na povrch bol prepravný box podozrivo ľahký rovnako ako predtým, ale vnútri ležal len obyčajný kameň rovnakej hmotnosti. Kryštál musel zmiznúť počas prestávky hlboko pod zemou.",
    suspects: ["Peter Šoltés – vedúci expedície", "Nina Krajčová – geologička", "Róbert Farkaš – jaskynný sprievodca", "Silvia Medveďová – fotografka"],
    culprit: 2,
    method: "Počas prestávky vymenil kryštál za kameň a ukryl ho vo svojej výbave",
    methods: ["Zhodil kryštál do podzemnej rieky", "Ukradol kryštál až v múzeu", "Počas prestávky vymenil kryštál za kameň a ukryl ho vo svojej výbave", "Predal kryštál inému tímu pri vchode"],
    motive: "Chcel kryštál predať súkromnému zberateľovi",
    motives: ["Chcel kryštál predať súkromnému zberateľovi", "Bál sa, že objav ohrozí jaskyňu", "Chcel sa pomstiť vedúcemu expedície", "Potreboval kryštál na vedecký pokus"],
    place: "Sieň ticha v jaskyni",
    places: ["Vchod do jaskyne", "Sieň ticha v jaskyni", "Podzemná rieka", "Parkovisko pred jaskyňou"],
    time: "15:20",
    times: ["11:00", "13:45", "15:20", "18:30"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Fotografia z prestávky ukazuje postavu v červenej prilbe s nálepkou blesku pri otvorenom prepravnom boxe. Je otočená chrbtom a ruky má vnútri boxu." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na náhradnom kameni sú odtlačky prstov v jaskynnom bahne a na jeho hrane fialová šmuha. Kameň niekto do boxu vkladal rukami od bahna z tej istej siene." },
      { icon: "💬", kind: "Správy", text: "V telefóne zabudnutom v batohu pri vchode do jaskyne je správa: „Mám kus, aký si ešte nevidel. Cena platí, ozvem sa po výstupe.“ Príjemca je uložený len ako „zberateľ“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera pri vchode zaznamenala o 17:05 postavu v červenej prilbe, ako z batoha prekladá ťažký balík do auta na parkovisku. Poznávaciu značku zakrýva blato." },
      { icon: "🧪", kind: "Laboratórium", text: "Bahno na kameni pochádza zo Siene ticha a na rukaviciach nájdených pri bočnej chodbe našli fialové čiastočky ametystu. Rukavice patrili niekomu z expedície." },
      { icon: "🗺️", kind: "Mapa", text: "Mapa expedície ukazuje bočnú chodbu zo Siene ticha, kde sa dá kryštál počas prestávky nepozorovane ukryť. Chodbu poznal len ten, kto tím jaskyňou viedol; ostatní sa držali vyznačenej trasy." },
      { icon: "📄", kind: "Dokument", text: "Zoznam výbavy dokazuje, že si ráno jeden člen tímu vzal navyše pevné vrecko, ktoré pri kontrole na povrchu chýbalo. Podpis pri vrecku je nečitateľný." },
      { icon: "⏱️", kind: "Časová os", text: "Box bol skontrolovaný o 15:05 a znova až o 15:35. Medzitým bola prestávka v Sieni ticha a merania pri podzemnej rieke prebiehali v rovnakom čase." },
    ],
    statements: [
      "Kryštál som osobne vložil do boxu a zapečatil ho o 15:05. Počas prestávky som meral teplotu pri rieke spolu s Ninou a červenú prilbu nemám.",
      "Celú prestávku som s Petrom zapisovala merania pri rieke. K boxu som sa vrátila až so všetkými o 15:35 a bočnú chodbu nepoznám.",
      "Pri boxe som vôbec nebol, sedel som pri vchode do bočnej chodby a jedol som. Červenú prilbu s nálepkou blesku nosím a bočnú chodbu poznám z tímu najlepšie.",
      "Fotila som výzdobu siene a na jednej snímke som zachytila aj box a postavu v červenej prilbe. Z jaskyne som vyšla medzi prvými a batoh som mala len s fotoaparátom.",
    ],
    reveal: "Kryštál ukradol Róbert Farkaš. Postava v červenej prilbe s nálepkou blesku pri otvorenom boxe, rukavice s fialovými čiastočkami pri bočnej chodbe, ktorú poznal len sprievodca, a ťažký balík prekladaný do auta o 17:05 tvoria jeden reťazec. Peter a Nina merali pri rieke a Silvia fotila sieň. Róbert počas prestávky vymenil kryštál za kameň rovnakej hmotnosti, ukryl ho v pevnom vrecku vo výbave a na povrchu ho preložil do auta, aby ho predal zberateľovi. Jeho tvrdenie, že pri boxe nebol, vyvracia fotografia.",
    premium: true,
  },
  {
    title: "Zmiznuté zábery filmového štábu",
    intro: "V posledný deň nakrúcania oslavoval štáb koniec práce, kým v strižni na produkčnom počítači nezostali namiesto kľúčových záberov záverečnej scény len prázdne súbory. Bez záberov by musel štáb drahú scénu nakrúcať znova. Niekto z prítomných mal dôvod film poškodiť práve v tú noc.",
    suspects: ["Adam Král – režisér", "Eva Szabóová – strihačka", "Martin Duda – kameraman", "Katarína Poláková – producentka"],
    culprit: 0,
    method: "Zábery zmazal vlastným prístupom a kópiu ukryl na záložnom disku",
    methods: ["Polial počítač kávou", "Zábery zmazal vlastným prístupom a kópiu ukryl na záložnom disku", "Ukradol kameru z pľacu", "Vymenil pamäťové karty pred nakrúcaním"],
    motive: "Chcel donútiť producentku, aby mu schválila drahšie pretáčanie konca",
    motives: ["Chcela získať zábery pre konkurenciu", "Chcel donútiť producentku, aby mu schválila drahšie pretáčanie konca", "Chcel zakryť vlastnú chybu kamery", "Chcela film úplne zastaviť"],
    place: "Strižňa na pľaci",
    places: ["Maskérňa", "Strižňa na pľaci", "Herecká šatňa", "Parkovisko štábu"],
    time: "22:15",
    times: ["18:00", "20:30", "22:15", "00:40"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Fotografia z oslavy konca nakrúcania ukazuje o 22:10 postavu v čiernej mikine s bielym pruhom pri dverách strižne s malým čiernym diskom v ruke. Tvár jej zakrýva tieň." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na klávesnici produkčného počítača sú čerstvé odtlačky prstov a stopy po káve z oslavy. Počítač niekto používal počas oslavy, hoci strižňa mala byť zamknutá." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného na stole pri strižni odišla o 21:50 správa: „Ak záver zmizne, bude musieť povoliť nový koniec. Uvidíš.“ Príjemca je uložený len ako „asistent“." },
      { icon: "🎥", kind: "Kamera", text: "Bezpečnostná kamera zachytila postavu v čiernej mikine s bielym pruhom vstupovať do strižne o 22:12 a vychádzať o 22:21. Nikto iný tam v tom čase nebol a tvár je odvrátená." },
      { icon: "🧪", kind: "Laboratórium", text: "Technici obnovili záznam systému: súbory o 22:15 zmazal účet AD-01 a súčasne sa kopírovali na externý disk. Účty štábu sa prideľujú podľa iniciálok a poradia v tíme." },
      { icon: "🗺️", kind: "Mapa", text: "Plán pľacu ukazuje, že strižňa má len jeden vchod, ktorý sníma kamera; okná boli zamknuté zvnútra. Kto zmazal zábery, musel vojsť dverami medzi 22:12 a 22:21." },
      { icon: "📄", kind: "Dokument", text: "V produkčných papieroch je písomné zamietnutie žiadosti o drahé pretáčanie záveru filmu z toho istého dňa. Podpis žiadateľa je nečitateľný a rozpočet bol podľa dokumentu vyčerpaný." },
      { icon: "⏱️", kind: "Časová os", text: "Zábery boli skontrolované o 21:30, zmazané o 22:15 a chýbajúce zistili o 22:40. Medzitým prebiehala oslava a večera mimo pľacu." },
    ],
    statements: [
      "Do strižne som v noci vôbec nešiel, oslavoval som s hercami v čiernej mikine s bielym pruhom. Nový koniec mi producentka v ten deň zamietla, to je pravda, ale do strižne som nešiel.",
      "Zábery som o 21:30 skontrolovala a zamkla strižňu. Potom som bola na večeri s Katarínou mimo pľacu a môj účet je EV-02.",
      "Po nakrúcaní som čistil kamery v sklade a svedkovia ma tam videli do polnoci. Účet v strižni nemám a čiernu mikinu s pruhom nenosím.",
      "Žiadosť o pretáčanie som zamietla, lebo rozpočet bol vyčerpaný. Večer som strávila s Evou mimo pľacu a do strižne som nešla.",
    ],
    reveal: "Zábery zmazal režisér Adam Král. Postava v jeho čiernej mikine s bielym pruhom vošla do strižne o 22:12, systém zaznamenal zmazanie účtom AD-01 o 22:15 a telefón pri strižni predtým sľuboval, že zmiznutie záveru donúti producentku povoliť nový koniec. Eva bola na večeri s Katarínou a Martin čistil kamery v sklade pred svedkami. Adam si kópiu odniesol na malom čiernom disku a chcel tak získať drahšie pretáčanie, ktoré mu v ten deň zamietli. Jeho tvrdenie, že do strižne nešiel, vyvracia kamera aj záznam systému.",
    premium: true,
  },
  {
    title: "Kufrík z reštauračného vozňa",
    intro: "Počas nočnej jazdy vlakom si cestujúca položila kufrík so šperkami k stolu v reštauračnom vozni a na minútu odišla. Keď sa vrátila, kufrík bol preč a vlak medzi dvoma stanicami nezastavil. Ukryť ho musel niekto, kto bol vo vozni prítomný.",
    suspects: ["Juraj Hlinka – čašník", "Barbora Kissová – kuchárka", "Filip Novotný – sprievodca", "Zuzana Malá – cestujúca"],
    culprit: 0,
    method: "Kufrík počas obsluhy posunul pod obrus a neskôr ho ukryl v sklade vozňa",
    methods: ["Vyhodil kufrík z okna vlaku", "Kufrík počas obsluhy posunul pod obrus a neskôr ho ukryl v sklade vozňa", "Vymenil kufrík za svoj batoh na stanici", "Schoval kufrík pod sedadlo v inom vozni"],
    motive: "Potreboval peniaze na hazardné dlhy",
    motives: ["Chcela šperky nosiť na ples", "Potreboval peniaze na hazardné dlhy", "Chcel sa pomstiť cestujúcej", "Myslel si, že kufrík patrí jemu"],
    place: "Reštauračný vozeň vlaku",
    places: ["Nástupište stanice", "Reštauračný vozeň vlaku", "Kuchynka vozňa", "Kupe prvej triedy"],
    time: "23:05",
    times: ["21:20", "22:00", "23:05", "00:15"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Cestujúci odfotil večeru o 23:02; na snímke ruka s manžetovým gombíkom v tvare kotvy drží podnos a druhá ruka siaha pod obrus pri kufríku. Tvár obsluhujúceho je mimo záberu." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na rukoväti nájdeného kufríka sú čerstvé odtlačky prstov a stopa po čaji. Kufrík niekto prenášal holou rukou krátko po podávaní nápojov." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v sklade vozňa odišla o 23:40 správa: „Dnes dlh splatím, vo vlaku sa mi pošťastilo.“ Príjemca je uložený len ako „známy“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera vozňa ukazuje o 23:12 postavu v zástere, ako nesie pod obrusom ukrytý hranatý predmet do skladu. Tvár zakrýva podnos a vlak v tom čase stále išiel." },
      { icon: "🧪", kind: "Laboratórium", text: "Na zástere nájdenej v sklade vozňa našli zlaté čiastočky z poškodeného zapínania kufríka. Zástera bola po krádeži narýchlo odložená medzi obrusy." },
      { icon: "🗺️", kind: "Mapa", text: "Plán vozňa ukazuje, že do skladu majú kľúč len dvaja ľudia z obsluhy vozňa. Kuchynka je na opačnom konci a z nej sa do skladu nedá prejsť bez prechodu okolo kamery." },
      { icon: "📄", kind: "Dokument", text: "V skrinke v sklade vozňa leží výpis z účtu bez viditeľného mena: vysoké hazardné dlhy a tri upomienky z posledného mesiaca. Skrinka patrí obsluhe reštauračného vozňa." },
      { icon: "⏱️", kind: "Časová os", text: "Kufrík bol pri stole o 23:00, o 23:05 chýbal a vlak zastavil až o 23:50. Medzitým sa kontrolovali lístky o tri vozne ďalej a v kuchynke sa pripravovali objednávky." },
    ],
    statements: [
      "Kufríka som sa ani nedotkol, obsluhoval som len druhú stranu vozňa. Manžetové gombíky v tvare kotvy a zásteru nosím, to áno, a čaj som podával pri okne.",
      "Celý čas som bola v kuchynke a pripravovala objednávky, kamerový záznam to potvrdzuje. Do skladu som v noci nešla, hoci kľúč od neho mám.",
      "O 23:05 som kontroloval lístky o tri vozne ďalej, čo dokazuje môj záznamník. Do reštauračného vozňa som v tom čase vôbec neprišiel.",
      "Kufrík som mala pri nohách a odišla som len na minútu umyť si ruky. Obsluha mi medzitým priniesla čaj a keď som sa vrátila, kufrík chýbal.",
    ],
    reveal: "Kufrík ukradol čašník Juraj Hlinka. Ruka s jeho manžetovým gombíkom v tvare kotvy siaha na fotografii pod obrus, kamera o 23:12 ukazuje postavu v zástere s hranatým predmetom do skladu a na zástere zostali zlaté čiastočky zo zapínania. Barbora bola celý čas v kuchynke pod kamerou, Filip kontroloval lístky o tri vozne ďalej a Zuzana odišla len na minútu. Juraj o 23:05 kufrík pod obrusom posunul zo stola, neskôr ho ukryl v sklade a hazardné dlhy chcel splatiť zo šperkov, ako naznačuje výpis aj správa zo skladu. Jeho tvrdenie, že sa kufríka nedotkol, vyvracia fotografia.",
    premium: true,
  },
  {
    title: "Zhasnutý maják",
    intro: "Počas búrky na skalnatom pobreží maják na dvadsať minút zhasol a rybárska loď takmer narazila na útes. Technik neskôr zistil, že svetlo niekto vypol ručne a poškodil záložný spínač, aby výpadok vyzeral ako porucha. V tú noc bol pri majáku len málokto.",
    suspects: ["Ivan Brezina – správca majáka", "Petra Vargová – meteorologička", "Dávid Šimko – rybár", "Lucia Ferková – turistka"],
    culprit: 2,
    method: "Vypol hlavné svetlo a poškodil záložný spínač skrutkovačom",
    methods: ["Prestrihol kábel pri pobreží", "Vypol hlavné svetlo a poškodil záložný spínač skrutkovačom", "Zakryl svetlo plachtou", "Vylial do generátora vodu"],
    motive: "Chcel, aby konkurenčná loď zmeškala ranný výkup rýb",
    motives: ["Chcela odfotiť búrku bez svetla", "Chcel, aby konkurenčná loď zmeškala ranný výkup rýb", "Chcel dokázať, že maják je zbytočný", "Bála sa, že svetlo priťahuje blesky"],
    place: "Lampáreň majáka",
    places: ["Prístav", "Lampáreň majáka", "Meteorologická stanica", "Rybárska chata"],
    time: "01:30",
    times: ["23:00", "00:15", "01:30", "03:45"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Fotografia majáka z 01:28 ukazuje pri dverách lampárne vysokého muža v žltom rybárskom plášti s kapucňou a vysokých čižmách. Tvár mu zakrýva dážď." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na poškodenom spínači je odtlačok prsta v rybárskom oleji. Spínač poškodzoval niekto, kto mal ruky od rýb a nepoužil rukavice." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v rybárskej chate odišla o 00:50 správa: „Ak tí z druhej lode dnes zablúdia, výkup je náš.“ Príjemca je uložený len ako „brat“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera prístavu zachytila o 01:10 postavu v žltom plášti odchádzať jedinou cestou k majáku a vracať sa o 01:55. Tvár zakrýva kapucňa." },
      { icon: "🧪", kind: "Laboratórium", text: "Kovové piliny na spínači zodpovedajú skrutkovaču nájdenému pri rybárskej chate a na jeho čepeli sú zvyšky čerstvej farby z lampárne." },
      { icon: "🗺️", kind: "Mapa", text: "Mapa pobrežia ukazuje, že od prístavu k majáku vedie len jedna cesta, ktorú sníma kamera; iná trasa bola počas búrky zaplavená." },
      { icon: "📄", kind: "Dokument", text: "Pravidlá výkupu dokazujú, že loď, ktorá nepríde do 06:00, stráca miesto a jej úlovok preberá ďalšia posádka. Konkurenčná loď mala v tú noc namierené práve k útesu." },
      { icon: "⏱️", kind: "Časová os", text: "Svetlo zhaslo o 01:30 a správca ho obnovil o 01:50. Medzitým sa na meteorologickej stanici zapisovali údaje o búrke každých päť minút." },
    ],
    statements: [
      "Bol som v služobnej miestnosti a o 01:50 som svetlo znova zapol. Do lampárne som pred výpadkom nešiel a žltý rybársky plášť nenosím.",
      "Celú noc som zapisovala údaje o búrke na stanici a moje merania majú časové pečiatky každých päť minút. K majáku som nešla.",
      "Od polnoci som spal v rybárskej chate a k majáku som vôbec nešiel. Žltý plášť a vysoké čižmy mám, to áno, a sušili sa v chate pri peci.",
      "Fotila som búrku z chodníka v červenom pršiplášti a na snímke som si až neskôr všimla muža v žltom plášti pri majáku. Do lampárne som nevstúpila.",
    ],
    reveal: "Maják vypol rybár Dávid Šimko. Vysoký muž v žltom plášti a čižmách na fotografii aj kamere, odtlačok v rybárskom oleji na spínači a správa z chaty o konkurenčnej lodi sedia na neho. Ivan svetlo o 01:50 znova zapol zo služobnej miestnosti, Petra zapisovala merania každých päť minút a Lucia fotila v červenom pršiplášti. Dávid o 01:30 v lampárni zhasol svetlo a skrutkovačom poškodil záložný spínač, aby konkurenčná loď zablúdila a zmeškala ranný výkup. Jeho tvrdenie, že spal v chate, vyvracia kamera prístavu.",
    premium: true,
  },
  {
    title: "Falošná váza v starožitníctve",
    intro: "Vzácna porcelánová váza, ktorú starožitníctvo predalo zberateľovi, sa pri odovzdaní ukázala ako lacná napodobenina. Originál musel niekto vymeniť počas týždňa, keď váza čakala v uzamknutej vitríne na odvoz. Vitrína sa otvárala len zriedka a vždy z konkrétneho dôvodu.",
    suspects: ["Helena Urbanová – majiteľka obchodu", "Viktor Lacko – predavač", "Simona Rybárová – odhadkyňa", "Oto Mráz – reštaurátor porcelánu"],
    culprit: 3,
    method: "Pri čistení vymenil originál za vlastnú napodobeninu",
    methods: ["Rozbil originál a črepy zahodil", "Pri čistení vymenil originál za vlastnú napodobeninu", "Predal originál cez internet z obchodu", "Ukryl originál v pivnici obchodu"],
    motive: "Chcel originál predať inému zberateľovi za vyššiu cenu",
    motives: ["Chcela obchod zavrieť", "Chcel originál predať inému zberateľovi za vyššiu cenu", "Chcela dokázať, že váza je falošná", "Potreboval vázu ako dar"],
    place: "Dielňa reštaurátora",
    places: ["Výklad obchodu", "Dielňa reštaurátora", "Pivnica obchodu", "Kancelária majiteľky"],
    time: "16:45",
    times: ["10:00", "13:30", "16:45", "19:20"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Na fotografii z dielne sú vedľa seba dve takmer rovnaké vázy; jedna má na dne čerstvú značku dielne a druhá starú značku výrobcu. Fotografia vznikla v stredu popoludní." },
      { icon: "🖐️", kind: "Odtlačok", text: "Vo vnútri napodobeniny je odtlačok prsta v zaschnutej glazúre. Napodobeninu niekto tvaroval holou rukou ešte pred vypálením v peci." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v dielni odišla správa: „Originál mám u seba, obchod dostane kópiu. Stretneme sa v piatok.“ Príjemca je uložený len ako „zberateľ“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera obchodu ukazuje o 16:45 postavu odchádzať z dielne s veľkou taškou, hoci ráno prišla len s malým kufríkom. Tvár zakrýva golier kabáta." },
      { icon: "🧪", kind: "Laboratórium", text: "Rozbor glazúry potvrdil, že napodobenina vznikla nedávno v peci v dielni, nie pred dvesto rokmi. Glazúra má rovnaké zloženie ako vzorky z tej pece." },
      { icon: "🗺️", kind: "Mapa", text: "Plán obchodu ukazuje, že vitrína sa otvárala len pri čistení v dielni; do dielne mal v stredu prístup len jeden človek a z predajne sa tam nedá dostať bez prechodu okolo kamery." },
      { icon: "📄", kind: "Dokument", text: "Kniha opráv dokazuje, že váza bola prevzatá na čistenie a vrátená až o dva dni, hoci čistenie trvá hodinu. Podpis pri prevzatí je nečitateľný." },
      { icon: "⏱️", kind: "Časová os", text: "Originál bol overený v pondelok podľa značky na dne, čistenie prebehlo v stredu o 16:45 a v piatok už bola vo vitríne napodobenina." },
    ],
    statements: [
      "Vázu som predala v dobrej viere a vitrínu otváram len pred svedkami. O výmene som nič nevedela a do dielne v stredu nešla.",
      "Vo vitríne som vázu videl každý deň, ale nikdy som ju nevyberal. Kľúč od dielne nemám a pec na porcelán nepoužívam.",
      "Originál som v pondelok osobne overila podľa starej značky na dne. Potom som bola na služobnej ceste a do obchodu som sa vrátila až v piatok.",
      "Vázu som len vyčistil a hneď vrátil, veľkú tašku nosím na náradie. Pec v dielni používam na opravy porcelánu a veľkú tašku mám na náradie.",
    ],
    reveal: "Originál vymenil reštaurátor Oto Mráz. Dve vázy na fotografii z dielne, odtlačok prsta v glazúre napodobeniny a rozbor potvrdzujúci čerstvú pec v dielni sedia na neho; kamera ho o 16:45 zachytila odchádzať s veľkou taškou. Helena otvárala vitrínu len pred svedkami, Viktor nemá kľúč od dielne a Simona bola od pondelka na služobnej ceste. Oto pri čistení nahradil originál vlastnou napodobeninou a originál si odniesol, aby ho predal inému zberateľovi drahšie, ako sľubovala správa z dielne. Jeho tvrdenie, že vázu hneď vrátil, vyvracia kniha opráv s dvojdňovým prevzatím.",
    premium: true,
  },
  {
    title: "Ukradnuté husle pred koncertom",
    intro: "Hodinu pred slávnostným koncertom zmizli z uzamknutej šatne vzácne husle sólistky. Puzdro zostalo na mieste, ale bolo prázdne a dvere šatne neboli poškodené. Zlodej musel použiť náhradný kľúč a poznať chodby koncertnej siene.",
    suspects: ["Klára Vargová – sólistka", "Boris Tóth – ladič nástrojov", "Adriana Szűcsová – manažérka siene", "Michal Ondrejka – violončelista"],
    culprit: 1,
    method: "Otvoril šatňu náhradným kľúčom a husle ukryl v puzdre na náradie",
    methods: ["Vylomil dvere šatne", "Otvoril šatňu náhradným kľúčom a husle ukryl v puzdre na náradie", "Ukradol celé puzdro z javiska", "Vymenil husle za cvičné počas skúšky"],
    motive: "Chcel husle predať, aby zaplatil dlhy svojej dielne",
    motives: ["Chcela zrušiť koncert", "Chcel husle predať, aby zaplatil dlhy svojej dielne", "Žiarlil na sólistku", "Chcela husle požičať dcére"],
    place: "Šatňa sólistky",
    places: ["Koncertné javisko", "Šatňa sólistky", "Foyer siene", "Skúšobňa orchestra"],
    time: "18:10",
    times: ["16:30", "17:20", "18:10", "19:00"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Fotografia z chodby o 18:12 ukazuje postavu v hnedom svetri vychádzať zo šatne sólistky s dlhým puzdrom na náradie. Je otočená chrbtom ku kamere." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na zámke šatne je čerstvý odtlačok palca so stopou kolofónie. Šatňu otváral niekto, kto v ten deň pracoval s nástrojmi a slákmi." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v ladičovej dielni odišla o 18:30 správa: „Mám nástroj, o akom sme hovorili. Dnes večer ho prinesiem.“ Príjemca je uložený len ako „priekupník“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera chodby zaznamenala postavu v hnedom svetri vstupovať do šatne o 18:08 a vychádzať o 18:13 s dlhým puzdrom. Nikto iný tam v tom čase nebol." },
      { icon: "🧪", kind: "Laboratórium", text: "V puzdre na náradie nájdenom v dielni našli kolofóniu a vlákna z výstelky puzdra vzácnych huslí. Husle v ňom museli byť uložené aspoň krátko." },
      { icon: "🗺️", kind: "Mapa", text: "Plán siene ukazuje, že náhradný kľúč od šatní visí v ladičovej dielni, kam má prístup len jeden človek. Z foyer ani zo skúšobne sa do dielne nedá dostať bez prechodu okolo kamery." },
      { icon: "📄", kind: "Dokument", text: "Súpis kľúčov dokazuje, že náhradný kľúč bol v ten večer použitý a vrátený až po koncerte. V dielni leží aj upomienka za dlhy dielne bez viditeľného mena." },
      { icon: "⏱️", kind: "Časová os", text: "Husle boli uložené o 17:50, zmiznutie zistili o 18:25 a medzitým bola šatňa otvorená len raz, o 18:10. Orchester v tom čase cvičil v skúšobni." },
    ],
    statements: [
      "Husle som uložila do šatne o 17:50 a odišla na skúšku. Keď som sa o 18:25 vrátila, puzdro bolo prázdne a hnedý sveter nenosím.",
      "K šatniam som vôbec nešiel, celý večer som ladil klavír v sieni. Hnedý sveter a puzdro na náradie mám, to áno, a klavír som ladil pred koncertom.",
      "Počas príprav som bola vo foyer s hosťami a kľúč od šatne som nikomu nedala. Do ladičovej dielne prístup nemám.",
      "Od 17:30 som cvičil v skúšobni s celým orchestrom, takže ma videlo tridsať ľudí. K šatni sólistky som nešiel.",
    ],
    reveal: "Husle ukradol ladič Boris Tóth. Postava v jeho hnedom svetri s dlhým puzdrom na fotografii aj kamere, odtlačok s kolofóniou na zámke a vlákna z výstelky v puzdre na náradie tvoria jeden reťazec. Klára bola na skúške, Adriana vo foyer s hosťami a Michal v skúšobni pred tridsiatimi ľuďmi. Boris náhradným kľúčom z dielne otvoril šatňu o 18:10, husle ukryl v puzdre na náradie a chcel ich večer predať priekupníkovi, aby zaplatil dlhy dielne. Jeho tvrdenie, že celý večer ladil klavír, vyvracia kamera chodby.",
    premium: true,
  },
  {
    title: "Sabotáž na lyžiarskom vleku",
    intro: "Ráno pred pretekmi sa lanový vlek v lyžiarskom stredisku zastavil a preteky museli o dve hodiny odložiť. Technik zistil, že niekto v noci uvoľnil poistku motora a odpojil snímač, aby porucha vyzerala ako opotrebovanie. Strojovňa bola zamknutá a svahy ešte prázdne.",
    suspects: ["Rastislav Kuna – vedúci vleku", "Natália Bérešová – pretekárka", "Štefan Pál – údržbár", "Veronika Hložná – trénerka"],
    culprit: 3,
    method: "Uvoľnila poistku motora a odpojila snímač vleku",
    methods: ["Prerezala lano vleku", "Nasypala do motora piesok", "Uvoľnila poistku motora a odpojila snímač vleku", "Ukradla ovládací panel vleku"],
    motive: "Chcela odložiť preteky, lebo jej zverenkyňa nebola fit",
    motives: ["Chcel ušetriť na údržbe", "Chcela odložiť preteky, lebo jej zverenkyňa nebola fit", "Chcel zvýšiť cenu lístkov", "Bála sa pretekov"],
    place: "Strojovňa vleku",
    places: ["Štart pretekov", "Strojovňa vleku", "Chata strediska", "Parkovisko strediska"],
    time: "05:40",
    times: ["22:30", "03:15", "05:40", "08:00"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Automatická fotografia z fotopasce o 05:38 zachytila ženu v červenej bunde s bielym pruhom pri strojovni. Kapucňa jej zakrýva tvár a v ruke drží rukavice." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na odpojenom snímači je odtlačok prsta v čerstvom mazive. Snímač odpojoval niekto holou rukou, ktorá sa dotkla motora." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného na chate trénerov odišla večer správa: „Ak sa preteky posunú, stihneš sa doliečiť. Nechaj to na mňa.“ Príjemkyňa je uložená len ako „zverenkyňa“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera pri vleku ukazuje ženu v červenej bunde s bielym pruhom vstupovať do strojovne o 05:36 a vychádzať o 05:47. Tvár má odvrátenú od kamery." },
      { icon: "🧪", kind: "Laboratórium", text: "Na rukaviciach nájdených pri chate trénerov našli rovnaké mazivo, aké sa používa len v strojovni vleku. Rukavice boli ešte vlhké od snehu." },
      { icon: "🗺️", kind: "Mapa", text: "Mapa strediska ukazuje, že k strojovni vedie z chaty trénerov skratka mimo osvetlených svahov. Z dediny ani od štartu sa tam nedá dostať bez prechodu okolo kamery." },
      { icon: "📄", kind: "Dokument", text: "Na chate leží lekárska správa bez viditeľného mena: zranené koleno, preteky v ten deň neodporúčané. Správa bola vystavená deň pred pretekmi." },
      { icon: "⏱️", kind: "Časová os", text: "Vlek bol skontrolovaný o 22:00 v poriadku, poistka bola uvoľnená okolo 05:40 a poruchu zistili o 07:30. Medzitým sa pretekárky pripravovali na štarte." },
    ],
    statements: [
      "Večer som vlek skontroloval a zamkol strojovňu o 22:00. Ráno som prišiel až o siedmej, keď už poruchu hlásili, a červenú bundu nenosím.",
      "V noci som spala na chate a ráno som sa pripravovala na štarte s ostatnými pretekárkami. Do strojovne som nešla a mazivo na rukaviciach nemám.",
      "Do strojovne som v noci nešiel, bol som doma v dedine. Poistku by som nikdy neuvoľnil a k vleku som prišiel až po zistení poruchy.",
      "Celé ráno som bola so zverenkynou na chate a k vleku som sa ani nepriblížila. Červenú bundu s bielym pruhom nosím, to áno, a jej koleno ju bolelo už deň predtým.",
    ],
    reveal: "Vlek sabotovala trénerka Veronika Hložná. Žena v jej červenej bunde s bielym pruhom na fotopasci aj kamere, mazivo zo strojovne na rukaviciach pri chate trénerov a správa zverenkyne o doliečení sedia na ňu. Rastislav strojovňu večer zamkol a prišiel až o siedmej, Natália sa pripravovala na štarte a Štefan bol doma v dedine. Veronika o 05:40 v strojovni uvoľnila poistku a odpojila snímač, aby preteky odložili a jej zranená zverenkyňa získala čas, ako dokazuje lekárska správa. Jej tvrdenie, že bola celé ráno na chate, vyvracia kamera.",
    premium: true,
  },
  {
    title: "Orchidea z botanickej záhrady",
    intro: "Z uzamknutého skleníka botanickej záhrady zmizla vzácna čierna orchidea, ktorá kvitne len raz za niekoľko rokov. Dvere neboli poškodené a rastlina zmizla v noci pred jej slávnostným predstavením verejnosti. Ráno zostal len prázdny kvetináč a vlhká stopa na chodníku.",
    suspects: ["Milan Zajac – hlavný záhradník", "Iveta Kráľová – botanička", "Denis Oravec – nočný strážnik", "Paula Švecová – sprievodkyňa"],
    culprit: 1,
    method: "Orchideu odniesla v prepravke na sadenice počas večernej kontroly",
    methods: ["Rozbila sklo skleníka", "Orchideu odniesla v prepravke na sadenice počas večernej kontroly", "Predala orchideu priamo v skleníku", "Zakopala orchideu v záhrade"],
    motive: "Chcela orchideu predať súkromnému pestovateľovi",
    motives: ["Chcel orchideu zachrániť pred návštevníkmi", "Chcela orchideu predať súkromnému pestovateľovi", "Zaspal počas služby", "Chcela orchideu odfotiť"],
    place: "Tropický skleník",
    places: ["Vchod záhrady", "Tropický skleník", "Kancelária záhradníkov", "Jazierko v záhrade"],
    time: "20:25",
    times: ["17:00", "18:40", "20:25", "23:50"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Fotografia z večernej kontroly ukazuje ženu v zelenom plášti pri orchidei s prázdnou prepravkou; o desať minút neskôr je prepravka zakrytá plachtou a žena odchádza bočným vchodom." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na prázdnom kvetináči sú čerstvé odtlačky prstov v tropickej zemine. Rastlinu niekto vyberal holými rukami počas večernej kontroly." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v kancelárii záhradníkov odišla správa: „Čierna kráska je pripravená. Prines peniaze zajtra ráno.“ Príjemca je uložený len ako „pestovateľ“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera skleníka zachytila o 20:25 ženu v zelenom plášti vkladať orchideu do prepravky a odchádzať bočným vchodom. Tvár zakrýva list veľkej rastliny." },
      { icon: "🧪", kind: "Laboratórium", text: "V aute na parkovisku zamestnancov našli peľ a zeminu z tropického skleníka, ktorá sa inde v záhrade nepoužíva. Poznávaciu značku auta zakrývalo blato." },
      { icon: "🗺️", kind: "Mapa", text: "Plán záhrady ukazuje, že bočný vchod skleníka vedie priamo na parkovisko zamestnancov a sníma ho len jedna kamera. Hlavný vchod bol po zatvorení zamknutý." },
      { icon: "📄", kind: "Dokument", text: "Kniha vstupov dokazuje, že si večer niekto požičal kľúč od skleníka a vrátil ho až ráno. Podpis pri kľúči je nečitateľný a čas prevzatia je 20:15." },
      { icon: "⏱️", kind: "Časová os", text: "Orchidea bola na mieste o 20:00, večerná kontrola prebehla o 20:25 a ráno o 07:00 už chýbala. Medzitým prebiehali nočné obchôdzky záhrady." },
    ],
    statements: [
      "Skleník som zamkol o 19:00 a kľúč odovzdal strážnikovi. Doma som bol celý večer a zelený plášť nenosím.",
      "Orchideu som večer len skontrolovala cez sklo, nedotkla som sa jej a hneď som odišla domov. Zelený plášť nosím pri práci, to áno, ale prepravku som nemala.",
      "Celú noc som obchádzal záhradu a do skleníka som nevstúpil; moje záznamy z obchôdzok to potvrdzujú. Kľúč od skleníka som večer prevzal od hlavného záhradníka.",
      "Po zatvorení záhrady som odišla s návštevníkmi a v skleníku som v ten deň vôbec nebola. Zelený plášť ani prepravku nemám.",
    ],
    reveal: "Orchideu ukradla botanička Iveta Kráľová. Žena v jej zelenom plášti na fotografii aj kamere o 20:25, odtlačky v tropickej zemine na kvetináči a peľ v aute na parkovisku zamestnancov tvoria jeden reťazec. Milan skleník zamkol o 19:00 a odišiel domov, Denis celú noc obchádzal záhradu a Paula odišla s návštevníkmi. Iveta si o 20:15 požičala kľúč, počas večernej kontroly vložila orchideu do prepravky a odniesla ju bočným vchodom, aby ju predala súkromnému pestovateľovi. Jej tvrdenie, že orchideu kontrolovala len cez sklo, vyvracia kamera.",
    premium: true,
  },
  {
    title: "Tržba z nočného klubu",
    intro: "Po sobotnej párty chýbala v trezore nočného klubu polovica tržby, hoci trezor nebol poškodený a kód poznali len štyria ľudia. Peniaze zmizli medzi zatvorením klubu a ranným odvozom tržby do banky. V kancelárii zostala len prázdna obálka a vôňa dymu z parketu.",
    suspects: ["Roman Balog – majiteľ klubu", "Kristína Farkašová – barmanka", "Ľuboš Gajdoš – dídžej", "Tímea Nagyová – účtovníčka"],
    culprit: 2,
    method: "Trezor otvoril kódom odpozorovaným z kabíny a časť tržby ukryl v kufri na platne",
    methods: ["Vylomil trezor páčidlom", "Ukradol peniaze priamo z pokladne", "Trezor otvoril kódom odpozorovaným z kabíny a časť tržby ukryl v kufri na platne", "Vymenil obálky s tržbou v banke"],
    motive: "Potreboval peniaze na vlastné nahrávacie štúdio",
    motives: ["Chcel klub predať", "Chcela vyššiu výplatu", "Potreboval peniaze na vlastné nahrávacie štúdio", "Chcela zakryť chybu v účtovníctve"],
    place: "Kancelária klubu",
    places: ["Tanečný parket", "Kancelária klubu", "Bar klubu", "Šatňa hostí"],
    time: "04:20",
    times: ["01:00", "02:45", "04:20", "07:30"],
    evidence: [
      { icon: "📷", kind: "Fotografia", text: "Fotografia z párty ukazuje postavu so slúchadlami okolo krku pri dverách kancelárie, ako sleduje zadávanie kódu trezora. Tvár jej zakrýva farebné svetlo." },
      { icon: "🖐️", kind: "Odtlačok", text: "Na klávesnici trezora je čerstvý odtlačok prsta so stopou fluorescenčného prášku. Trezor otváral niekto, kto sa predtým dotkol označených bankoviek." },
      { icon: "💬", kind: "Správy", text: "Z telefónu položeného v kabíne odišla o 04:50 správa: „Štúdio bude! Peniaze už mám, nepýtaj sa odkiaľ.“ Príjemca je uložený len ako „kamarát“." },
      { icon: "🎥", kind: "Kamera", text: "Kamera chodby zachytila postavu so slúchadlami okolo krku vstupovať do kancelárie o 04:17 a vychádzať o 04:26 s ťažkým kufrom na platne. Tvár je odvrátená." },
      { icon: "🧪", kind: "Laboratórium", text: "Na bankovkách nájdených v kufri na platne v kabíne sú stopy fluorescenčného prášku, ktorým klub označuje tržbu. Kufor bol po párty nezvyčajne ťažký." },
      { icon: "🗺️", kind: "Mapa", text: "Plán klubu ukazuje, že z kabíny je priamy výhľad na klávesnicu trezora v kancelárii, keď sú dvere pootvorené. Z baru ani zo šatne kód vidieť nemožno." },
      { icon: "📄", kind: "Dokument", text: "Účtovný záznam dokazuje, že tržba bola o 03:30 spočítaná celá a do trezora vložená pred svedkami. Ráno polovica chýbala, hoci trezor nebol poškodený." },
      { icon: "⏱️", kind: "Časová os", text: "Klub zatvorili o 04:00, trezor bol otvorený o 04:20 a chýbajúce peniaze zistili o 07:30. Medzitým odišla obsluha baru taxíkom." },
    ],
    statements: [
      "Tržbu som o 03:30 vložil do trezora pred Kristínou a Tímeou a potom som odišiel domov. Slúchadlá okolo krku nenosím a kufor na platne nemám.",
      "Pri počítaní tržby som bola a po zatvorení som odišla taxíkom, potvrdí to kamera pri bare. Do kancelárie som po zatvorení nešla.",
      "Po párty som hneď odišiel domov a do kancelárie som vôbec nevstúpil. Slúchadlá a kufor na platne mám, to áno, ale kód trezora nepoznám.",
      "Tržbu som zaúčtovala a ráno som zistila, že polovica chýba. Trezor som v noci neotvárala a v kabíne som nebola.",
    ],
    reveal: "Tržbu ukradol dídžej Ľuboš Gajdoš. Postava s jeho slúchadlami okolo krku sledovala zadávanie kódu, kamera ju o 04:17 zachytila vstupovať do kancelárie a vychádzať s ťažkým kufrom na platne a bankovky v kufri niesli fluorescenčný prášok klubu. Roman vložil tržbu pred svedkami a odišiel, Kristína odišla taxíkom a Tímea tržbu len zaúčtovala. Ľuboš kód odpozoroval z kabíny, o 04:20 trezor otvoril a peniaze ukryl v kufri, aby si zaplatil nahrávacie štúdio, ako sľubovala správa z kabíny. Jeho tvrdenie, že hneď odišiel domov, vyvracia kamera chodby.",
    premium: true,
  },
];

export const EXTRA_41_50 = [
  {
    lie: 1,
    key: [1, 3, 7],
    followups: [
      "Ondrej predloží záznam od brány, kde bol s návštevníkmi aj o 21:40. Kód dielne nepozná a do knižnice po 20. hodine nevstúpil.",
      "Lenka tvrdí, že modrý plášť si mohol požičať ktokoľvek. Nevie však vysvetliť odtlačok palca v lepidle v zámke ani správu o dlhu z dielne.",
      "Tomáš predloží zoznam dvanástich návštevníkov z kaplnky a kamerový záznam prehliadky o 21:40.",
      "Marta ukáže kuchynský rozpis a personál potvrdí, že v bielej zástere pripravovala večeru bez prestávky.",
    ],
  },
  {
    lie: 2,
    key: [0, 2, 5],
    followups: [
      "Peter ukáže zápis o zapečatení boxu o 15:05 a merania pri rieke, ktoré zapisoval s Ninou.",
      "Nina predloží záznam meraní z prestávky a potvrdí, že k boxu sa vrátila až o 15:35 so všetkými.",
      "Róbert tvrdí, že pri boxe len prechádzal. Nevie vysvetliť fotografiu v červenej prilbe pri otvorenom boxe ani ťažký balík prekladaný do auta.",
      "Silvia predloží všetky snímky z prestávky; na jednej je postava v červenej prilbe pri boxe a ona sama fotila výzdobu siene.",
    ],
  },
  {
    lie: 0,
    key: [2, 3, 4],
    followups: [
      "Adam tvrdí, že čiernu mikinu s pruhom nosí polovica štábu. Nevie vysvetliť účet AD-01, disk v ruke ani správu o novom konci.",
      "Eva predloží záznam kontroly záberov o 21:30 a účet z večere s Katarínou mimo pľacu.",
      "Martin ukáže svedkov zo skladu kamier, ktorí ho tam videli do polnoci. Účet v strižni nemá.",
      "Katarína predloží písomné zamietnutie pretáčania a potvrdí večeru s Evou mimo pľacu.",
    ],
  },
  {
    lie: 0,
    key: [0, 3, 7],
    followups: [
      "Juraj tvrdí, že pod obrus siahal len po servítku. Nevie vysvetliť hranatý predmet pod obrusom na kamere ani zlaté čiastočky na zástere.",
      "Barbora predloží kamerový záznam z kuchynky, kde pripravovala objednávky počas celej jazdy. Do skladu nešla.",
      "Filip ukáže záznamník kontroly lístkov o tri vozne ďalej presne o 23:05.",
      "Zuzana potvrdí, že od stola odišla len na minútu a obsluha jej medzitým priniesla čaj.",
    ],
  },
  {
    lie: 2,
    key: [1, 3, 6],
    followups: [
      "Ivan predloží záznam služby a potvrdí, že svetlo o 01:50 znova zapol. Pred výpadkom v lampárni nebol.",
      "Petra ukáže merania o búrke s časovými pečiatkami každých päť minút počas celej noci.",
      "Dávid tvrdí, že žltý plášť mu z chaty niekto vzal. Nevie vysvetliť odtlačok v rybárskom oleji na spínači ani správu o druhej lodi.",
      "Lucia predloží fotografiu z 01:28 v červenom pršiplášti; muž v žltom plášti je na nej pri dverách lampárne.",
    ],
  },
  {
    lie: 3,
    key: [1, 2, 4],
    followups: [
      "Helena potvrdí, že vitrínu otvárala len pred svedkami a v stredu do dielne nešla.",
      "Viktor ukáže, že kľúč od dielne nemá a vázu z vitríny nikdy nevyberal. Pec nepoužíva.",
      "Simona predloží záznam overenia originálu v pondelok a doklady zo služobnej cesty do piatka.",
      "Oto tvrdí, že veľkú tašku mal len na náradie. Nevie vysvetliť odtlačok v glazúre, dve vázy na fotografii ani správu zberateľovi.",
    ],
  },
  {
    lie: 1,
    key: [3, 4, 7],
    followups: [
      "Klára potvrdí uloženie huslí o 17:50 a nález prázdneho puzdra o 18:25. Hnedý sveter nemá.",
      "Boris tvrdí, že do šatne vošiel len skontrolovať zámku. Nevie vysvetliť vlákna z výstelky v puzdre ani správu priekupníkovi.",
      "Adriana potvrdí pobyt vo foyer s hosťami a to, že kľúč od šatne nikomu nedala.",
      "Michal predloží svedectvo orchestra zo skúšobne, kde cvičil od 17:30 pred tridsiatimi ľuďmi.",
    ],
  },
  {
    lie: 3,
    key: [0, 3, 5],
    followups: [
      "Rastislav predloží záznam kontroly vleku o 22:00 a zamknutia strojovne. Ráno prišiel až o siedmej.",
      "Natália potvrdí prípravu na štarte s ostatnými pretekárkami a to, že do strojovne nešla.",
      "Štefan potvrdí pobyt doma v dedine a príchod k vleku až po zistení poruchy.",
      "Veronika tvrdí, že červenú bundu si ráno požičala iná trénerka. Nevie vysvetliť mazivo na rukaviciach pri chate ani lekársku správu o kolene.",
    ],
  },
  {
    lie: 1,
    key: [2, 3, 6],
    followups: [
      "Milan potvrdí zamknutie skleníka o 19:00 a odovzdanie kľúča strážnikovi. Zelený plášť nemá.",
      "Iveta tvrdí, že prepravku niesla len s náradím. Nevie vysvetliť orchideu vkladnú do prepravky na kamere ani správu pestovateľovi.",
      "Denis predloží záznamy nočných obchôdzok záhrady a potvrdí, že do skleníka nevstúpil.",
      "Paula potvrdí odchod s návštevníkmi po zatvorení a to, že v skleníku v ten deň nebola.",
    ],
  },
  {
    lie: 2,
    key: [1, 3, 4],
    followups: [
      "Roman potvrdí vloženie tržby o 03:30 pred Kristínou a Tímeou a odchod domov.",
      "Kristína predloží záznam kamery pri bare a taxíka po zatvorení klubu.",
      "Ľuboš tvrdí, že kufor bol ťažký od platní. Nevie vysvetliť označené bankovky v kufri ani správu o štúdiu z kabíny.",
      "Tímea predloží účtovný záznam celej tržby z 03:30 a potvrdí, že trezor v noci neotvárala.",
    ],
  },
];

export const PRIPAD_CASES_11_50 = [...CASES_11_20, ...CASES_21_30, ...CASES_31_40, ...CASES_41_50]

export const PRIPAD_EXTRA_11_50 = [...EXTRA_11_20, ...EXTRA_21_30, ...EXTRA_31_40, ...EXTRA_41_50]
