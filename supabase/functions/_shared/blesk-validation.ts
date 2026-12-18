// Kontrola slov pre ⚡ Bleskové slová (18. 12. 2026, Danielov pokyn:
// „treba to aj kontrolovať, aby slová dávali zmysel, lebo kvôli jednému
// preklepu to určí ako jedinečné“).
//
// Slovo sa uzná len vtedy, keď patrí do kategórie kola a začína na
// dané písmeno. Zdrojom je kategorizovaná banka ?BLIZKO! (3000 slov,
// chameleonWords.ts), slovenský slovník sk_SK (bleskDictionary.ts,
// slová 3–5 písmen zo Slovných schodov) a doplnkové zoznamy nižšie pre
// kategórie, ktoré banka nemá (mestá, krajiny, mená, športy, filmy…).
//
// Preklep sa neberie ako nové jedinečné slovo: ak je jednoznačne blízko
// uznanému slovu z kategórie, appka ho opraví naň a rovnaké slová sa
// spoja do jednej skupiny. Rovnako sa spoja tvary bez diakritiky,
// množné číslo a bežné varianty (mačky = mačka, pivko = pivo).
// Nezmysel, zlé písmeno a slovo z inej kategórie sa neuznajú a hráč
// dostane jasnú správu, aby si slovo stihol opraviť v časomiere.
import {
  CHAMELEON_WORDS,
  chameleonCategoryParent,
  type ChameleonCategory,
  type ChameleonParentCategory,
} from './data/chameleonWords.ts'
import { BLESK_DICT_WORDS } from './data/bleskDictionary.ts'

export interface BleskCategorySpec {
  label: string
  letters: string
  bank?: ChameleonCategory[]
  parents?: ChameleonParentCategory[]
  /** Doplnkové uznané slová, oddelené znakom | (môžu byť viacslovné). */
  extra?: string
}

export const BLESK_CATEGORY_SPECS: BleskCategorySpec[] = [
  { label: 'Zviera', letters: 'ABČDEFGHJKLMNPRSVZŽ', parents: ['zviera'], extra: 'pes|mačka|kôň|krava|prasa|ovca|koza|sliepka|kohút|kačka|hus|zajac|myš|potkan|had|žaba|ryba|vták|sova|orol|bocian|labuť|páv|papagáj|delfín|veľryba|žralok|chobotnica|medúza|slimák|motýľ|včela|mravec|pavúk|ježko|veverička|líška|korytnačka|krokodíl|hroch|žirafa|zebra|gorila|panda|koala|klokan|tučniak|krab|lev|tiger|vlk|medveď|jeleň|srna|diviak' },
  { label: 'Jedlo', letters: 'BČDEFGHJKLMNPRSTVZ', bank: ['hlavne-jedlo', 'ovocie', 'zelenina', 'sladkost', 'pecivo', 'syr-mliecne', 'maso', 'ingrediencia'], extra: 'pizza|burger|špagety|cestoviny|palacinky|chlieb|rožok|koláč|torta|zmrzlina|čokoláda|polievka|šalát|guláš|halušky|bryndza|klobása|rezeň|knedľa|pirohy|zemiak|paradajka|uhorka|mrkva|cibuľa|paprika|brokolica|karfiol|baklažán|kukurica|hrášok|fazuľa|šošovica|cícer|orech|mandle|arašidy|gaštan|jablko|hruška|banán|jahoda|malina|čučoriedka|černica|hrozno|melón|broskyňa|marhuľa|slivka|čerešňa|vajce|syr|maslo|med|džem|jogurt|tvaroh' },
  { label: 'Nápoj', letters: 'BCČKLMPRSTVZ', bank: ['napoj'], extra: 'pivo|víno|káva|čaj|limonáda|džús|voda|mlieko|kakao|šampanské|sekt|vodka|rum|whisky|gin|likér|borovička|slivovica|hruškovica|medovina|kofola|cola|sóda|mineralka|espresso|cappuccino|latte|mojito|aperol|prosecco|burčiak|mušt|sirup' },
  { label: 'Povolanie', letters: 'BCČDEFGHJKLMNPRSTVZ', bank: ['povolanie', 'remeselnik', 'zdravotnik', 'umelec', 'sportovec', 'duchovny'], extra: 'barman|čašník|kuchár|lekár|učiteľ|policajt|hasič|predavač|šofér|vodič|murár|elektrikár|inštalatér|tesár|stolár|maliar|spevák|herec|herečka|spisovateľ|novinár|fotograf|programátor|právnik|sudca|farmár|pekár|cukrár|mäsiar|kaderník|kozmetička|zdravotná sestra|veterinár|architekt|inžinier|mechanik|upratovačka|poštár|knihovník|tréner|rozhodca|moderátor|dizajnér|manažér|účtovník|bankár|realitný maklér' },
  { label: 'Mesto alebo obec', letters: 'ABČDEFGHJKLMNPRSTVZŽ', extra: 'Bratislava|Košice|Prešov|Žilina|Banská Bystrica|Nitra|Trnava|Trenčín|Martin|Poprad|Prievidza|Zvolen|Považská Bystrica|Nové Zámky|Michalovce|Spišská Nová Ves|Komárno|Levice|Bardejov|Liptovský Mikuláš|Ružomberok|Piešťany|Lučenec|Topoľčany|Čadca|Rimavská Sobota|Partizánske|Šaľa|Hlohovec|Brezno|Dunajská Streda|Pezinok|Dubnica nad Váhom|Vranov nad Topľou|Kysucké Nové Mesto|Malacky|Snina|Humenné|Senec|Nová Dubnica|Rožňava|Žiar nad Hronom|Dolný Kubín|Bánovce nad Bebravou|Trebišov|Galanta|Púchov|Handlová|Kežmarok|Stará Ľubovňa|Šamorín|Detva|Senica|Krupina|Skalica|Praha|Brno|Ostrava|Viedeň|Budapešť|Varšava|Krakov|Berlín|Mníchov|Paríž|Londýn|Rím|Miláno|Benátky|Madrid|Barcelona|Lisabon|Amsterdam|Brusel|Kodaň|Štokholm|Oslo|Helsinki|Dublin|Atény|Istanbul|Kyjev|Minsk|Moskva|New York|Los Angeles|Chicago|Toronto|Sydney|Tokio|Peking|Dubaj|Káhira' },
  { label: 'Vec v krčme', letters: 'BCČDEFGHJKLMNPRSTVZ', bank: ['napoj', 'kuchyna', 'domacnost', 'elektronika', 'dokument', 'oblecenie'], extra: 'pivo|krígeľ|pohár|fľaša|bar|barový pult|stôl|stolička|lavica|výčap|pípa|sud|podtácka|jedálny lístok|nápojový lístok|šipky|biliard|kulečník|televízor|hudobný automat|jukebox|popolník|sviečka|lampa|zrkadlo|obraz|hodiny|vešiak|kľúč|peňaženka|mobil|nabíjačka|kabelka|bunda|čiapka|rukavice|dáždnik|karty|kocky|domino|šach|noviny|časopis|servítka|tanier|príbor|lyžica|vidlička|nôž|hrnček|šálka|kanvica|termoska|dekorácia|vianočné svetielka' },
  { label: 'Vec v kuchyni', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['kuchyna', 'domacnost', 'elektronika'], extra: 'hrniec|panvica|tanier|miska|pohár|šálka|hrnček|lyžica|vidlička|nôž|naberačka|cedník|strúhadlo|valček|doska na krájanie|chladnička|mraznička|sporák|rúra|mikrovlnka|kanvica|kávovar|mixér|toster|umývačka riadu|drez|batéria|stôl|stolička|skrinka|polica|zásuvka|utierka|hubka|saponát|kôš|vrecko|fólia|papier na pečenie|forma na koláč|plech|teplomer|váha|otvárač|vývrtka|lis na cesnak|škrabka|metlička|sitko|lievik|odmerka|dóza|fľaša|pohár na zaváranie' },
  { label: 'Šport', letters: 'BCČDEFGHJKLMNPRSTVZ', extra: 'futbal|hokej|basketbal|volejbal|tenis|stolný tenis|badminton|hádzaná|rugby|americký futbal|bejzbal|softbal|golf|box|zápasenie|džudo|karate|taekwondo|šerm|lukostreľba|streľba|plávanie|potápanie|veslovanie|kanoistika|kajakovanie|cyklistika|beh|maratón|triatlon|gymnastika|atletika|skok do diaľky|skok do výšky|vrh guľou|hod oštepom|lyžovanie|snowboarding|korčuľovanie|krasokorčuľovanie|rýchlokorčuľovanie|biatlon|skoky na lyžiach|horolezectvo|lezectvo|turistika|jazdectvo|surfing|windsurfing|kitesurfing|plachtenie|šach|bowling|kolky|šipky|biliard|stolný futbal|florbal|lakros|kriket|pólo|vodné pólo|synchronizované plávanie|skateboarding|parkour|jóga|pilates|crossfit|vzpieranie|kulturistika|tanec|balet' },
  { label: 'Hudobný nástroj', letters: 'BCČFGHJKLMNPRSTVZ', bank: ['hudobny'], extra: 'gitara|klavír|husle|viola|violončelo|kontrabas|flauta|klarinet|hoboj|fagot|trúbka|trombón|lesný roh|tuba|saxofón|harmonika|akordeón|organ|čembalo|harfa|bubon|bicie|činely|xylofón|marimba|tamburína|kastanety|triangel|banjo|mandolína|ukulele|basgitara|elektrická gitara|syntetizátor|klávesy|gajdy|fujara|píšťalka|okarína|didgeridoo|balalajka|cimbal|citera' },
  { label: 'Film alebo seriál', letters: 'ABČDEFGHJKLMNPRSTVZ', extra: 'Titanic|Avatar|Matrix|Gladiátor|Forrest Gump|Pulp Fiction|Krstný otec|Pán prsteňov|Hobit|Harry Potter|Star Wars|Hviezdne vojny|Indiana Jones|James Bond|Batman|Superman|Spider-Man|Avengers|Jurský park|Terminátor|Votrelec|Predátor|Rocky|Rambo|Top Gun|Šialený Max|John Wick|Joker|Inception|Počiatok|Interstellar|Dunkirk|Oppenheimer|Barbie|Shrek|Madagaskar|Hľadá sa Nemo|Leví kráľ|Kráska a zviera|Aladin|Frozen|Ľadové kráľovstvo|Coco|Ratatouille|Hore|Wall-E|Toy Story|Príbeh hračiek|Mimoni|Ja zloduch|Kung Fu Panda|Ako si vycvičiť draka|Simpsonovci|Priatelia|Teória veľkého tresku|Ako som spoznal vašu mamu|Hra o tróny|Breaking Bad|Perníkový tatko|Stranger Things|Wednesday|Squid Game|Hra na oliheň|Zaklínač|Vikingovia|Peaky Blinders|Sherlock|Doktor House|Kriminálka|Panelák|Ordinácia v ružovej záhrade|Búrlivé víno|Susedia|Horná Dolná|Profesionáli|Mafstory|Perinbaba|Tri oriešky pre Popolušku|Soľ nad zlato|Pacho hybský zbojník|Jánošík|Fontána pre Zuzanu|Pelíšky|Vrchní prchni|Slunce seno jahody|Cirkus Humberto' },
  { label: 'Ovocie alebo zelenina', letters: 'ABČDEFGHJKLMNPRSTVZŽ', bank: ['ovocie', 'zelenina'], extra: 'jablko|hruška|banán|pomaranč|citrón|limetka|grep|ananás|mango|kiwi|jahoda|malina|černica|čučoriedka|hrozno|melón|broskyňa|marhuľa|slivka|čerešňa|višňa|figa|datľa|avokádo|papája|marakuja|granátové jablko|paradajka|uhorka|mrkva|cibuľa|cesnak|paprika|brokolica|karfiol|baklažán|cuketa|tekvica|kukurica|hrášok|fazuľa|šošovica|zemiak|batát|repa|redkvička|šalát|špenát|kapusta|kel|pór|zeler|petržlen|paštrnák|chren|reďkev|kôpor|bazalka|mäta|rozmarín|tymián|oregano' },
  { label: 'Dopravný prostriedok', letters: 'ABČDEFGHJKLMNPRSTVZ', bank: ['dopravny'], extra: 'auto|autobus|trolejbus|električka|vlak|metro|lietadlo|vrtuľník|loď|čln|jachta|plachetnica|ponorka|bicykel|motorka|skúter|kolobežka|elektrická kolobežka|kamión|dodávka|traktor|bagér|buldozér|žeriav|sanitka|hasičské auto|policajné auto|taxík|karavan|príves|koč|sane|lyže|snowboard|korčule|balón|vzducholoď|raketa|vesmírna loď|gondola|lanovka|výťah|eskalátor|segway|monowheel|trojkolka|štvorkolka|bugina|limuzína|kabriolet|pickup|minivan|mikrobus' },
  { label: 'Oblečenie', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['oblecenie'], extra: 'tričko|košeľa|blúzka|sveter|mikina|bunda|kabát|plášť|nohavice|rifle|šortky|sukňa|šaty|oblek|sako|vesta|pyžamo|župan|plavky|bikiny|spodná bielizeň|podprsenka|tielko|ponožky|pančuchy|topánky|tenisky|čižmy|sandále|papuče|lodičky|čiapka|klobúk|šiltovka|šál|rukavice|opasok|kravata|motýlik|kabelka|batoh|peňaženka|hodinky|okuliare|slnečné okuliare|náušnice|náhrdelník|prsteň|náramok|brošňa' },
  { label: 'Časť tela', letters: 'BCČDEFGHJKLMNPRSTVZŽ', extra: 'hlava|tvár|čelo|obočie|oko|ucho|nos|ústa|peru|pery|zub|jazyk|brada|líce|krk|rameno|paža|lakeť|predlaktie|zápästie|ruka|dlaň|prst|palec|necht|hrudník|chrbát|brucho|bok|pás|bedro|stehno|koleno|lýtko|členok|noha|chodidlo|päta|srdce|pľúca|pečeň|oblička|žalúdok|črevo|mozog|kosť|kĺb|sval|koža|vlas|vlasy|fúzy|brada|obočie|mihalnica|panva|rebrá|chrbtica|lebka|sánka|hltan|pažerák|priedušnica|bránica|žlčník|pankreas|slezina|močový mechúr|prostata|maternica' },
  { label: 'Vec v škole', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['dokument', 'nastroj', 'elektronika', 'domacnost'], extra: 'lavica|stolička|tabuľa|krieda|fixka|peračník|pero|ceruzka|guma|pravítko|kružidlo|uholník|zošit|kniha|učebnica|atlas|slovník|mapa|glóbus|batoh|taška|desiata|fľaša na vodu|počítač|notebook|tablet|projektor|plátno|tlačiareň|papier|nožnice|lepidlo|lepiaca páska|zošívačka|dierovačka|kalkulačka|hodiny|kalendár|nástenka|skrinka|vešiak|dvere|okno|radiátor|svetlo|kôš|metla|lopatka|rastlina|akvárium|klavír|gitara|lopta|žinenka|lavička|rebriny|švédska debna' },
  { label: 'Krajina', letters: 'ABČDEFGHIJKLMNPRSTVZ', extra: 'Slovensko|Česko|Poľsko|Maďarsko|Rakúsko|Nemecko|Francúzsko|Taliansko|Španielsko|Portugalsko|Holandsko|Belgicko|Luxembursko|Švajčiarsko|Dánsko|Nórsko|Švédsko|Fínsko|Island|Írsko|Británia|Anglicko|Škótsko|Wales|Grécko|Turecko|Chorvátsko|Slovinsko|Bosna a Hercegovina|Srbsko|Čierna Hora|Albánsko|Severné Macedónsko|Bulharsko|Rumunsko|Moldavsko|Ukrajina|Bielorusko|Rusko|Litva|Lotyšsko|Estónsko|Malta|Cyprus|Monako|Andorra|Lichtenštajnsko|San Maríno|Vatikán|USA|Kanada|Mexiko|Brazília|Argentína|Čile|Peru|Kolumbia|Venezuela|Ekvádor|Bolívia|Paraguaj|Uruguaj|Kuba|Jamajka|Bahamy|Japonsko|Čína|India|Pakistan|Bangladéš|Nepál|Thajsko|Vietnam|Kambodža|Laos|Mjanmarsko|Malajzia|Singapur|Indonézia|Filipíny|Južná Kórea|Severná Kórea|Mongolsko|Kazachstan|Uzbekistan|Turkménsko|Kirgizsko|Tadžikistan|Afganistan|Irán|Irak|Sýria|Libanon|Izrael|Jordánsko|Saudská Arábia|Jemen|Omán|Katar|Kuvajt|Bahrajn|Egypt|Líbya|Tunisko|Alžírsko|Maroko|Sudan|Etiópia|Keňa|Tanzánia|Uganda|Rwanda|Angola|Zambia|Zimbabwe|Botswana|Namíbia|Južná Afrika|Madagaskar|Nigéria|Ghana|Senegal|Mali|Čad|Niger|Kamerun|Gabon|Kongo|Somálsko|Eritrea|Džibutsko|Mauritánia|Guinea|Libéria|Sierra Leone|Pobrežie Slonoviny|Burkina Faso|Togo|Benin|Mozambik|Malawi|Lesotho|Eswatini|Maurícius|Seychely|Komory|Kapverdy|Svätý Tomáš a Princov ostrov|Rovníková Guinea|Stredoafrická republika|Južný Sudán|Burundi' },
  { label: 'Krstné meno', letters: 'ABČDEFGHIJKLMNPRSTVZŽ', extra: 'Adam|Adela|Adriana|Agáta|Alan|Albert|Alena|Alexandra|Alexej|Alfréd|Alžbeta|Amália|Amanda|Andrej|Andrea|Anita|Anna|Anton|Antonín|Barbora|Beáta|Bedrich|Belo|Benjamín|Bernard|Blanka|Bohdana|Bohumil|Boris|Branislav|Brigita|Bronislava|Bruno|Cecília|Ctibor|Cyril|Dagmar|Dalibor|Daniel|Daniela|Danka|Dávid|Denisa|Diana|Dominik|Dominika|Dora|Dorota|Dušan|Edita|Eduard|Elena|Eliška|Ema|Emília|Erik|Erika|Ernest|Estera|Eugen|Eva|Evelína|Fedor|Felix|Ferdinand|Filip|František|Františka|Frederik|Gabriel|Gabriela|Gertrúda|Gizela|Gustáv|Hana|Hedviga|Helena|Henrich|Herbert|Hilda|Hubert|Hugo|Ignác|Igor|Ilona|Imrich|Ingrid|Irena|Irma|Ivan|Ivana|Iveta|Ivo|Jacek|Jakub|Ján|Jana|Janka|Jarmila|Jaroslav|Jaroslava|Jasna|Jerguš|Jerzy|Jindřich|Jiří|Jozef|Jozefína|Júlia|Július|Juraj|Justína|Kamil|Kamila|Katarína|Katarzyna|Kazimír|Klára|Klaudia|Klement|Koloman|Konštantín|Kornel|Kornélia|Krištof|Kristína|Kvetoslava|Kveta|Ladislav|Ladislava|Laura|Lea|Lenka|Leoš|Libor|Libuša|Lídia|Liliana|Linda|Lívia|Ľubica|Ľubomír|Ľuboš|Ľudmila|Ľudovít|Lucia|Lucián|Ludmila|Ludvík|Lukáš|Lujza|Lydia|Magdaléna|Magda|Marek|Margita|Mária|Marián|Marianna|Marika|Marína|Mário|Marta|Martin|Martina|Mateusz|Matilda|Matúš|Maximilián|Michaela|Michal|Mikuláš|Milan|Milada|Milena|Miloš|Miloslav|Miloslava|Miriama|Miroslav|Miroslava|Monika|Nadežda|Natália|Natasha|Nela|Nikola|Nikolaj|Nina|Noemi|Norbert|Nora|Oľga|Oliver|Olivia|Ondrej|Oskar|Oto|Otília|Pavel|Pavol|Pavla|Pavlína|Peter|Petra|Petr|Petronela|Radoslav|Radoslava|Radovan|Rafael|Rastislav|Rebeka|Regina|Renáta|René|Richard|Rita|Róbert|Roberta|Rodrigo|Roland|Roman|Romana|Ronald|Rostislav|Rozália|Rudolf|Rudolfa|Rúfus|Ružena|Sabina|Salvador|Samuel|Šarlota|Sára|Sebastián|Šebastián|Silvester|Silvia|Šimon|Simona|Slavomír|Slavomíra|Soňa|Stanislav|Stanislava|Štefan|Štefánia|Stela|Štěpán|Svetlana|Sylvia|Tamara|Tatiana|Teodor|Teodora|Terézia|Tibor|Tichomír|Tímea|Tomáš|Tomislav|Toni|Tóno|Václav|Václava|Valéria|Valter|Vanda|Vanesa|Vasil|Vasilij|Věra|Veronika|Viktor|Viktória|Viliam|Vilma|Vincent|Viola|Violeta|Virgínia|Vít|Vítězslav|Vladimír|Vladimíra|Vladislav|Vladislava|Vlastimil|Vlastimila|Vojtech|Vojtěch|Vratislav|Xénia|Zdena|Zdeněk|Zdenka|Zdenko|Zita|Zlatica|Zlata|Zoe|Zoja|Zora|Zorka|Zuzana|Žaneta|Želmíra|Žofia' },
  { label: 'Činnosť (sloveso)', letters: 'BCČDEFGHJKLMNPRSTVZŽ', extra: 'behať|chodiť|skakať|plávať|potápať|veslovať|pádlovať|lyžovať|korčuľovať|bicyklovať|šoférovať|lietať|padať|stáť|sedieť|ležať|spať|snívať|jesť|piť|variť|piecť|smažiť|krájať|miešať|ochutnávať|čítať|písať|kresliť|maľovať|spievať|hrať|tancovať|počúvať|pozerať|rozprávať|hovoriť|kričať|šepkať|smiať sa|plakať|myslieť|učiť sa|pracovať|oddychovať|cestovať|nakupovať|predávať|platiť|šetriť|upratovať|čistiť|prať|žehliť|šiť|pletiť|háčkovať|stavať|opravovať|vŕtať|rezať|brúsiť|lepiť|strihať|česať|umývať|kúpať|sprchovať|holiť|líčiť|obliekať|vyzliekať|baliť|rozbaľovať|otvárať|zatvárať|zamkýnať|odomkýnať|hľadať|nachádzať|strácať|chytať|hádzať|kopať|biť|tlačiť|ťahať|zdvíhať|nosiť|voziť|posielať|prijímať|volať|telefonovať|fotografovať|filmovať|programovať|počítať|merať|vážiť|kresliť|modelovať|sochať|tesať|rybárčiť|poľovať|záhradníčiť|sadiť|polievať|kosiť|hrabať|zbierať|lovíť|kŕmiť|venčiť|hladkať|trénovať|cvičiť|posilňovať|naťahovať|meditovať|modliť sa|oslavovať|gratulovať|ďakovať|prosiť|pomáhať|zachraňovať|liečiť|operovať|vyšetriť|očkovať' },
  { label: 'Vec na dovolenke', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['oblecenie', 'domacnost', 'elektronika', 'sportova-vec', 'kuchyna', 'dokument', 'kozmetika'], extra: 'kufor|batoh|taška|pas|občiansky preukaz|leteňka|letenka|vstupenka|mapa|sprievodca|fotoaparát|kamera|mobil|nabíjačka|powerbanka|slúchadlá|okuliare|slnečné okuliare|klobúk|čiapka|šiltovka|plavky|bikiny|uterák|osuška|opaľovací krém|krém po opaľovaní|repelent|lieky|náplasť|zubná kefka|zubná pasta|šampón|mydlo|hrebeň|fén|holítko|parfum|deodorant|tričko|šortky|sukňa|šaty|sandále|tenisky|bunda|sveter|pyžamo|spodná bielizeň|ponožky|plážová taška|nafukovačka|lehátko|slnečník|potápačské okuliare|šnorchlovanie|plutvy|lopta|raketa|bedminton|frisbee|kniha|časopis|karty|domino|šach|gitara|reprák|reproduktor|termoska|fľaša na vodu|desiata|ovocie|sušienky|čokoláda|kľúče|peňaženka|peniaze|karta|poistenie|rezervácia|adresár|denník|pero|ceruzka' },
  { label: 'Hračka', letters: 'ABČDEFGHJKLMNPRSTVZ', bank: ['domacnost', 'elektronika', 'dokument', 'sportova-vec'], extra: 'bábika|plyšák|medvedík|autíčko|vláčik|lietadielko|loďka|lopta|balón|kocky|stavebnica|lego|puzzle|skladačka|domino|karty|šach|dáma|človeče nehnevaj sa|monopoly|scrabble|kolobežka|trojkolka|bicykel|hojdačka|šmýkľavka|pieskovisko|vedierko|lopatka|formičky|bublifuk|šarkan|jojo|káča|skákacia guma|švihadlo|obruč|kuželky|kolky|šipky|vodná pištoľ|meč|štít|koruna|maska|kostým|kuchynka|obchodík|doktorská súprava|náradie|bubon|xylofón|klávesy|gitara|trúbka|píšťalka|harmonika|kresliaca tabuľka|farbičky|fixky|vodové farby|plastelína|modelovacia hmota|nálepky|album|kniha|rozprávka|plyšová mačka|plyšový pes|plyšový zajac|plyšová opica|dinosaurus|robot|transformer|akčná figúrka|superhrdina|princezná|víla|čarodejník|pirát|kovboj|indián|rytier|drak|jednorožec' },
  { label: 'Strom alebo kvetina', letters: 'ABČDEFGHJKLMNPRSTVZŽ', extra: 'dub|buk|breza|javor|lipa|gaštan|borovica|smrek|jedľa|borievka|tis|vŕba|topoľ|jaseň|brest|jelša|hrab|čerešňa|jabloň|hruška|slivka|marhuľa|broskyňa|orech|lieska|figovník|olivovník|palma|banánovník|citrónovník|pomarančovník|magnólia|sakura|rododendron|azalka|orgován|jazmín|ruža|tulipán|narcis|hyacint|ľalia|iris|kosatec|pivonka|klinček|chryzantéma|astra|sedmokráska|púpava|mak|slnečnica|levanduľa|mäta|bazalka|rozmarín|tymián|oregano|petržlen|kôpor|pažítka|šalvia|medovka|harmanček|nechtík|fialka|konvalinka|snežienka|bleduľa|krokus|šafran|begónia|petúnia|muškát|fuchsia|hortenzia|gladiol|mečík|dália|georgína|cínia|aksamitnica|nevädza|vlčí mak|chrpa|zvonček|prvosienka|podbeľ|žihľava|bodliak|lopúch|pŕhľava|trstina|bambus|papraď|mach|lišajník|huba|hríb|dubák|kozák|masliak|bedľa|muchotrávka' },
  { label: 'Vec v kúpeľni', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['kozmetika', 'domacnost', 'kuchyna'], extra: 'vaňa|sprcha|umývadlo|záchod|bidet|zrkadlo|skrinka|polica|uterák|osuška|župan|papuče|zubná kefka|zubná pasta|zubná niť|ústna voda|mydlo|sprchový gél|šampón|kondicionér|pena do kúpeľa|soľ do kúpeľa|hubka|žinka|kefka na chrbát|hrebeň|kefa na vlasy|fén|kulma|žehlička na vlasy|holítko|pena na holenie|parfum|deodorant|krém|telové mlieko|opaľovací krém|vatové tampóny|vatové tyčinky|toaletný papier|vreckovky|kôš|práčka|sušička|kôš na bielizeň|vešiak|háčik|rohožka|záchodová kefa|čistiaci prostriedok|dezinfekcia|lieky|náplasť|teplomer|váha|manikúra|nožnice na nechty|pilník|lak na nechty|odlakovač|make-up|rúž|maskara|púder|očné tiene|kefka na make-up|špongia|pinzeta|zrkadielko' },
  { label: 'Značka auta', letters: 'ABČDEFGHIJKLMNPRSTVZ', extra: 'Škoda|Volkswagen|Audi|BMW|Mercedes-Benz|Mercedes|Opel|Ford|Toyota|Honda|Nissan|Mazda|Mitsubishi|Subaru|Suzuki|Hyundai|Kia|Peugeot|Citroën|Renault|Dacia|Fiat|Alfa Romeo|Lancia|Ferrari|Lamborghini|Maserati|Porsche|Volvo|Saab|Jaguar|Land Rover|Range Rover|Mini|Bentley|Rolls-Royce|Aston Martin|McLaren|Bugatti|Tesla|Chevrolet|Cadillac|Jeep|Dodge|Chrysler|GMC|Hummer|Lexus|Infiniti|Acura|Genesis|Seat|Cupra|Smart|DS|Alpine|Lotus|Morgan|Caterham|Koenigsegg|Pagani|Rimac|Lucid|Rivian|Polestar|BYD|MG|Chery|Geely|Great Wall|Haval|Tata|Mahindra|Proton|Perodua|SsangYong|KGM|Lada|UAZ|GAZ|Zastava|Daewoo|Rover|MG Rover|Vauxhall|Holden|Pontiac|Oldsmobile|Buick|Lincoln|Mercury|Plymouth|Saturn|Scion|Isuzu|Daihatsu|Foton|JAC|FAW|Dongfeng|Changan|BAIC|SAIC|Wuling|Hongqi|Nio|Xpeng|Li Auto|Zeekr|Ora|Wey|Tank|Lynk & Co|Exeed|Jetour|Omoda|Jaecoo' },
  { label: 'Rozprávková postava', letters: 'ABČDEFGHJKLMNPRSTVZŽ', bank: ['rozpravkova'], extra: 'Popoluška|Snehulienka|Šípková Ruženka|Červená čiapočka|Janko a Marienka|Hänsel|Gretel|Vlk|Babička|Poľovník|Princ|Princezná|Kráľ|Kráľovná|Víla|Čarodejnica|Čarodejník|Drak|Jednorožec|Pegas|Elf|Škriatok|Trpaslík|Obor|Troll|Goblin|Ork|Hobit|Gandalf|Frodo|Bilbo|Aragorn|Legolas|Gimli|Harry Potter|Hermiona|Ron Weasley|Dumbledore|Voldemort|Hagrid|Shrek|Fiona|Oslík|Kocúr v čižmách|Pinocchio|Geppetto|Peter Pan|Kapitán Hook|Tinker Bell|Zvonilka|Alica|Klobúčnik|Mačka Šklíba|Kráľovná sŕdc|Mickey Mouse|Minnie Mouse|Donald Duck|Goofy|Pluto|Winnie the Pooh|Macko Pú|Prasiatko|Tiger|Ijáčik|Krištof Robin|Bambi|Dumbo|Simba|Nala|Mufasa|Scar|Timon|Pumbaa|Ariel|Sebastian|Flounder|Ursula|Bella|Beast|Zviera|Aladin|Jasmína|Džin|Jafar|Mulan|Pocahontas|Tarzan|Jane|Hercules|Megara|Hades|Zeus|Poseidon|Aténa|Afrodita|Apolón|Artemis|Ares|Héfaistos|Hermes|Dionýz|Perzeus|Medúza|Minotaurus|Kentaur|Siréna|Fénix|Griffin|Bazilišok|Kraken|Leviatan|Valkýra|Thor|Loki|Odin|Freya|Balder|Heimdall|Fenrir|Jörmungandr|Santa Claus|Mikuláš|Ježiško|Veľkonočný zajac|Zubná víla|Perinbaba|Jakubko|Alžbetka|Zlatovláska|Jurko|Jánošík|Valibuk|Lomidrevo|Miesiželezo|Popolvár|Radúz|Mahuliena|Šťastný princ|Malá morská víla|Cínový vojačik|Škaredé káčatko|Palculienka|Kresadlo|Slávik|Cisárove nové šaty' },
  { label: 'Vec z prírody', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['priroda', 'ovocie', 'zelenina'], extra: 'strom|kvet|tráva|list|vetva|koreň|kôra|šiška|žaluď|gaštan|orech|semeno|plod|bobuľa|huba|hríb|mach|papraď|trstina|bambus|kameň|skala|balvan|piesok|štrk|hlina|blato|voda|rieka|potok|jazero|more|oceán|vodopád|prameň|studňa|ľad|sneh|dážď|krúpy|hmla|rosa|mráz|vietor|búrka|blesk|hrom|dúha|slnko|mesiac|hviezda|oblak|mrak|hora|kopec|údolie|jaskyňa|les|lúka|pole|púšť|ostrov|pláž|breh|útes|kaňon|sopka|gejzír|močiar|bažina|rybník|priehrada|ostrovček|polostrov|záliv|prieliv|ľadovec|snehuliak|vločka|kvapka|vlna|prúd|vír|peny|mušľa|koral|perla|jantár|diamant|rubín|smaragd|zlato|striebro|meď|železo|uhlie|soľ|krieda|vápenec|mramor|žula|čadič|pieskovec|bridlica' },
  { label: 'Sladkosť', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['sladkost'], extra: 'čokoláda|bonbón|cukrík|lízanka|zmrzlina|torta|koláč|buchta|bábovka|šiška|kobliha|donut|palacinka|lievanec|vafle|perník|medovník|sušienka|keks|oblátka|trubička|karamel|želé|gumený medvedík|marshmallow|penové cukríky|nugát|marcipán|pralinka|truffle|muffin|cupcake|brownie|cheesecake|tiramisu|panna cotta|crème brûlée|puding|želé torta|ovocný koláč|jablkový koláč|štrúdľa|závin|makovník|orechovník|lekvárový koláč|tvarohový koláč|syrový koláč|med|džem|marmeláda|nutella|arašidové maslo|karamelová omáčka|čokoládová omáčka|šľahačka|zmrzlinový pohár|sorbét|nanuk|ľadová drť|cukrová vata|popcorn|pražené mandle|kandizované ovocie|sušené ovocie|hrozienka|datle|figy|marhule|slivky' },
  { label: 'Vec v obývačke', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['domacnost', 'elektronika', 'dokument', 'nastroj'], extra: 'gauč|pohovka|kreslo|stolička|stôl|konferenčný stolík|televízor|televízia|reproduktor|soundbar|rádio|gramofón|platňa|CD prehrávač|DVD prehrávač|herná konzola|ovládač|knižnica|polica|skrinka|komoda|vitrína|obraz|fotografia|plagát|zrkadlo|hodiny|lampa|stojaca lampa|stropné svetlo|koberec|záclona|záves|žalúzie|roleta|vankúš|deka|prikrývka|rastlina|kvetináč|váza|sviečka|dekorácia|soška|miska|tácka|pohár|fľaša|kniha|časopis|noviny|album|šach|dáma|karty|domino|puzzle|gitara|klavír|husle|krb|radiátor|klimatizácia|ventilátor|čistička vzduchu|zvlhčovač|akvárium|terárium|klietka|peliešok|škrabadlo' },
  { label: 'Prídavné meno', letters: 'BCČDEFGHJKLMNPRSTVZŽ', extra: 'veľký|malý|dlhý|krátky|vysoký|nízky|široký|úzky|hrubý|tenký|ťažký|ľahký|silný|slabý|rýchly|pomalý|horúci|studený|teplý|chladný|mokrý|suchý|čistý|špinavý|nový|starý|mladý|krásny|škaredý|pekný|milý|zlý|dobrý|šťastný|smutný|veselý|nahnevaný|pokojný|nervózny|unavený|svieži|zdravý|chorý|hladný|smädný|plný|prázdny|otvorený|zatvorený|zapnutý|vypnutý|svetlý|tmavý|jasný|hlučný|tichý|hlasný|mäkký|tvrdý|hladký|drsný|ostrý|tupý|sladký|kyslý|horký|slaný|pikantný|chutný|nechutný|voňavý|smradľavý|biely|čierny|červený|modrý|zelený|žltý|ružový|fialový|oranžový|hnedý|sivý|zlatý|strieborný|farebný|pestrý|jednoduchý|zložitý|ľahký|ťažký|dôležitý|zaujímavý|nudný|zábavný|vážny|smiešny|divný|normálny|špeciálny|obyčajný|vzácny|lacný|drahý|bohatý|chudobný|slávny|neznámy|populárny|moderný|staromódny|tradičný|novodobý|bezpečný|nebezpečný|istý|neistý|pravdivý|nepravdivý|správny|nesprávny|možný|nemožný|potrebný|nepotrebný|užitočný|neužitočný|príjemný|nepríjemný|pohodlný|nepohodlný|mäkký|tvrdý|pevný|krehký|pružný|tuhý|tekutý|plynný|horľavý|nehorľavý|vodotesný|priehľadný|nepriehľadný|lesklý|matný|hrboľatý|rovný|krivý|okrúhly|hranatý|štvorcový|trojuholníkový|oválny|guľatý|plochý|dutý|plný|prázdny' },
  { label: 'Vec, ktorá je okrúhla', letters: 'BCČDEFGHJKLMNPRSTVZ', extra: 'lopta|balón|koleso|pneumatika|disk|tanier|miska|pohár|hrnček|šálka|pokrievka|minca|gombík|prsteň|náramok|hodiny|budík|zrkadlo|okno|dvere|stôl|stolička|vankúš|koláč|pizza|palacinka|lievanec|šiška|donut|bagel|pomaranč|citrón|jablko|melón|tekvica|paradajka|cibuľa|cesnak|vajce|orech|gaštan|bobuľa|hrozno|čerešňa|slivka|marhuľa|broskyňa|kiwi|avokádo|globus|glóbus|planéta|mesiac|slnko|hviezda|bublina|kvapka|perla|diamant|rubín|smaragd|kameň|skala|balvan|šiška|žaluď|semeno|plod|mušľa|koral|kruh|obruč|hoop|hula hoop|frisbee|disk|činka|závažie|kotúč|valec|bubon|tamburína|kastanety|triangel|gong|zvon|zvonce|rolnička|guľa|gulička|korálka|perla|diamant|rubín|smaragd|zlatá minca|strieborná minca|medaila|odznak|pečiatka|razítko|kľúč|zámok|visací zámok|skrutka|matica|podložka|ložisko|prevod|ozubené koleso|kladka|navijak|cievka|klbko|nit|šnúrka|guma|balónik|nafukovačka|plávacie koleso|záchranný kruh|veniec|koruna|diadém|čelenka|náhrdelník|retiazka|prívesok|medailón|brošňa|náušnica|piercing' },
  { label: 'Vec, ktorá robí hluk', letters: 'BCČDEFGHJKLMNPRSTVZŽ', bank: ['hudobny', 'dopravny', 'elektronika'], extra: 'bubon|bicie|činely|trúbka|trombón|saxofón|klarinet|flauta|husle|gitara|klavír|organ|harmonika|akordeón|gajdy|fujara|píšťalka|zvon|zvonce|rolnička|gong|tamburína|kastanety|triangel|xylofón|marimba|auto|motorka|autobus|kamión|traktor|bagér|buldozér|žeriav|vlak|električka|metro|lietadlo|vrtuľník|loď|čln|raketa|vesmírna loď|alarm|budík|telefón|mobil|počítač|tlačiareň|vysávač|práčka|sušička|umývačka riadu|mixér|kávovar|kanvica|fén|vŕtačka|brúska|píla|kladivo|sekera|zvonček|klaksón|klakson|húkačka|siréna|megafón|reproduktor|soundbar|rádio|televízor|gramofón|platňa|CD prehrávač|DVD prehrávač|herná konzola|ohňostroj|petarda|delo|puška|pištoľ|granát|bomba|výbušnina|blesk|hrom|búrka|vietor|dážď|krúpy|vodopád|rieka|potok|more|oceán|vlna|prúd|vír|gejzír|sopka|zemetrasenie|lavína|zosuv|pád|náraz|zrážka|výbuch|požiar|dym|plameň|iskra|elektrina|generátor|motor|výfuk|turbína|ventilátor|klimatizácia|radiátor|kotol|pec|krb|komín|dvere|okno|podlaha|schody|výťah|eskalátor|žeriav|výťah|lanovka|gondola|kolotoč|húsenková dráha|ruské kolo|autodróm|strelnica|bowling|kolky|šipky|biliard' },
]

const EXTRA_BY_CATEGORY: Record<string, string> = {
  'Časť tela': 'biceps|triceps|kvadriceps|hamstring|lýtkový sval|brušný sval|prsný sval|chrbtový sval|ramenný sval|trapéz|deltoid|gluteus|achillova šľacha|šľacha|väz|chrupavka|meniskus|platnička|stavec|rebrá|hrudná kosť|kľúčna kosť|lopatka|panvová kosť|stehenná kosť|holenná kosť| lýtková kosť|členková kosť|zápästná kosť|prstová kosť|lebka|sánka|horná čeľusť|dolná čeľusť|nosná kosť|lícna kosť|očnica|spánková kosť|temenná kosť|čelová kosť|tylová kosť|jazylka|hrtan|hlasivky|priedušky|priedušničky|alveoly|pohrudnica|osrdcovník|aorta|tepna|žila|kapilára|lymfatická uzlina|mandle|adenoidy|štítna žľaza|prištítne telieska|nadoblička|hypofýza|epifýza|hypotalamus|mozoček|miecha|nerv|neuron|synapsa|rohovka|dúhovka|zrenica|šošovka|sietnica|zrakový nerv|bubienok|kladivko|nákovka|strmienok|slimák|polkruhové kanáliky|nosová dutina|čelová dutina|čeľustná dutina|ústna dutina|hltan|pažerák|žalúdok|dvanástnik|tenké črevo|hrubé črevo|slepé črevo|konečník|pečeň|žlčník|žlčovod|pankreas|slezina|oblička|močovod|močový mechúr|močová rúra|prostata|semenník|nadsemenník|vaječník|vajcovod|maternica|pošva|penis|vulva|klitoris|prsník|bradavka|pupok|trieslo|podpazušie|lakťová jamka|podkolenná jamka|členok|nárt|klenba|prsty na nohe|palec na nohe|malíček|prstenník|prostredník|ukazovák|palec|dlaň|chrbát ruky|nechtové lôžko|kutikula|póry|potná žľaza|mazová žľaza|vlasový folikul|mihalnica|obočie|viečko|spojivka|slzná žľaza',
  'Hudobný nástroj': 'elektrická basgitara|akustická gitara|klasická gitara|dvanásťstrunová gitara|lap steel gitara|rezonátorová gitara|bendžo|mandolína|ukulele|balalajka|domra|bouzouki|sitar|tabla|djembe|konga|bongo|timbales|surdo|repique|caixa|agogô|berimbau|cajón|bodhrán|darbuka|doumbek|frame drum|ocean drum|rain stick|shaker|maracas|claves|guiro|cowbell|woodblock|temple block|vibrafón|marimba|xylofón|glockenspiel|celesta|tubular bells|chimes|crotales|antique cymbals|finger cymbals|castanets|tambourine|triangle|gong|tam-tam|wind chimes|kalimba|mbira|steel drum|hang drum|handpan|tongue drum|didgeridoo|alphorn|shofar|conch|ocarina|recorder|tin whistle|penny whistle|low whistle|bansuri|shakuhachi|ney|duduk|zurna|suona|sheng|erhu|pipa|guzheng|yangqin|koto|shamisen|biwa|gayageum|geomungo|haegeum|dan tranh|dan bau|khene|ranat|khim|phin|khaen|morchang|morsing|jaw harp|mouth harp|harmonica|melodica|accordion|concertina|bandoneón|harmonium|pump organ|reed organ|pipe organ|theatre organ|hammond organ|synthesizer|mellotron|theremin|ondes martenot|keytar|vocoder|talkbox',
  'Šport': 'squash|raketbal|padel|beach volejbal|plážový volejbal|nohejbal|futsal|malý futbal|plážový futbal|bandy|hokejbal|inline hokej|pozemný hokej|vodné pólo|synchronizované plávanie|skoky do vody|diaľkové plávanie|otvorené plávanie|moderný päťboj|športová gymnastika|rytmická gymnastika|akrobatická gymnastika|trampolína|športový aerobik|fitness|kulturistika|silový trojboj|vzpieranie|preťahovanie lanom|armwrestling|prehadzovaná|vybíjaná|frisbee|ultimate frisbee|diskgolf|footgolf|minigolf|kroket|petang|boccia|bowling|kolky|šipky|biliard|snooker|stolný futbal|air hockey|šach|dáma|go|bridge|poker|scrabble|orientačný beh|trailový beh|beh do vrchu|beh na lyžiach|zjazdové lyžovanie|slalom|obrovský slalom|super-G|zjazd|kombinácia|skicross|snowboardcross|halfpipe|slopestyle|big air|moguls|aerials|skoky na lyžiach|severská kombinácia|biatlon|rýchlokorčuľovanie|short track|krasokorčuľovanie|synchrónne korčuľovanie|ľadový hokej|bandy|saně|boby|skeleton|psie záprahy|skijöring|ľadolezectvo|drytooling|bouldering|športové lezenie|lezenie na rýchlosť|lezenie na obtiažnosť|via ferrata|kanoying|rafting|divoká voda|slalom na divokej vode|zjazd na divokej vode|veslovanie|jachting|windsurfing|kitesurfing|surfing|bodyboarding|skimboarding|wakeboarding|vodné lyžovanie|potápanie|freediving|šnorchlovanie|podvodné ragby|podvodný hokej|plutvové plávanie|záchranárske plávanie|moderný tanec|štandardné tance|latinskoamerické tance|breakdance|hip hop|balet|jazz dance|step|írske tance|ľudové tance',
  'Film alebo seriál': 'Casablanca|Občan Kane|Kmotr|Krstný otec II|Taxikár|Čata|Apokalypsa|Full Metal Jacket|Olověná vesta|Zachráňte vojaka Ryana|Schindlerov zoznam|Pianista|Život je krásny|Amélia z Montmartru|Nedotknuteľní|Kráľova reč|Birdman|La La Land|Whiplash|Parazit|Oldboy|Spirited Away|Cesta do fantázie|Môj sused Totoro|Princezná Mononoke|Your Name|Tvoje meno|Demon Slayer|Naruto|One Piece|Dragon Ball|Pokémon|Digimon|Yu-Gi-Oh|Beyblade|Avatar Legenda o Aangovi|Rick a Morty|South Park|Family Guy|Americký tatko|Bobove burgery|BoJack Horseman|Archer|Futurama|Beavis a Butt-Head|Kráľ kopca|SpongeBob|Špongia Bob|Patrik|Sandy|Squidward|Mr Krabs|Plankton|Gary|Tom a Jerry|Buggs Bunny|Looney Tunes|Scooby-Doo|Flinstonovci|Jetsonovci|Ružový panter|Garfield|Snoopy|Charlie Brown|Mumínkovci|Šmolkovia|Asterix a Obelix|Lucky Luke|Tintin|Pipi Dlhá Pančucha|Emil z Lönnebergy|Deti z Bullerbynu|Ronia dcéra zbojníka|Bratia Levie srdce|Nekonečný príbeh|Willow|Labyrint|Temný kryštál|Gremlins|E.T. mimozemšťan|Blízke stretnutia tretieho druhu|Deň nezávislosti|Muži v čiernom|Krotitelia duchov|Návrat do budúcnosti|Jurský svet|King Kong|Godzilla|Pacific Rim|Transformers|Rýchlo a zbesilo|Mission Impossible|Jason Bourne|Bourneov mýtus|Bourneovo ultimátum|Skyfall|Casino Royale|Spectre|Nie je čas zomrieť|Zlaté oko|Diamanty sú večné|Goldfinger|Dr No|Srdečné pozdravy z Ruska|Thunderball|Žiješ len dvakrát|V tajnej službe Jej Veličenstva|Muž so zlatou zbraňou|Špión ktorý ma miloval|Moonraker|Len pre tvoje oči|Chobotnička|Vyhliadka na smrť|Dych života|Povolenie zabíjať|Zajtrajšok nikdy neumiera|Jeden svet nestačí|Dnes neumieraj|Quantum of Solace',
  'Oblečenie': 'bomber|parka|vetrovka|softshellka|fleece|rolák|polokošeľa|košeľa s krátkym rukávom|košeľa s dlhým rukávom|halenka|tunika|body|korzet|podprsenka|športová podprsenka|tielko|náterlník|termoprádlo|legíny|pančucháče|podkolienky|ponožky|podkolienky|bielizeň|boxerky|slipy|nohavičky|tangá|plavky|plavecké šortky|neoprén|potápačský oblek|skafander|uniforma|pracovný odev|montérky|overal|kombinéza|tepláky|tepláková súprava|športová súprava|dres|cyklistický dres|lyžiarska bunda|lyžiarske nohavice|snowboardové nohavice|pršiplášť|pončo|pláštenka|vetrovka|bunda do dažďa|kožuch|kožená bunda|džínsová bunda|rifľová bunda|manšestrové nohavice|plátené nohavice|šortky|bermudy|kapri nohavice|legíny|jeggins|skinny rifle|straight rifle|bootcut rifle|flare rifle|mom rifle|boyfriend rifle|wide leg nohavice|palazzo nohavice|culottes|sukňa|mini sukňa|midi sukňa|maxi sukňa|plisovaná sukňa|ceruzková sukňa|á-čková sukňa|zavinovacia sukňa|šaty|večerné šaty|koktejlové šaty|svadobné šaty|plesové šaty|letné šaty|zimné šaty|pletené šaty|košeľové šaty|zavinovacie šaty|šaty bez ramienok|šaty s odhalenými ramenami|overal|kombinéza|romper|playsuit|jumpsuit',
  'Ovocie alebo zelenina': 'mandarínka|klementínka|pomelo|grapefruit|limetka|kumkvat|bergamot|yuzu|budhova ruka|durian|rambutan|mangostan|liči|longan|pitahaya|dračie ovocie|passion fruit|marakuja|granadilla|tamarind|guava|feijoa|kiwano|rohatý melón|čierny melón|žltý melón|vodný melón|galia melón|kantalup|medový melón|papája|mango|ananás|banán|plantain|kokos|avokádo|oliva|kapary|artičoka|špargľa|bambusové výhonky|sójové klíčky|mungo klíčky|alfalfa klíčky|reďkovka|daikon|vodnica|kvaka|topinambur|sladký zemiak|jam|maniok|taro|eddo|okro|okra|baklažán|thajský baklažán|japonský baklažán|čínsky baklažán|biely baklažán|pruhovaný baklažán|paprika|chilli paprička|jalapeño|habanero|scotch bonnet|bird eye chilli|cayenne|poblano|anaheim|serrano|fresno|shishito|padrón|banana pepper|bell pepper|sladká paprika|maďarská paprika|kapia|paradajka|cherry paradajka|hroznová paradajka|rímska paradajka|hovädzia paradajka|žltá paradajka|čierna paradajka|zelená paradajka|tomatillo|mochovka|physalis|zemná čerešňa|kapská egreš|egreš|ríbezle|čierne ríbezle|červené ríbezle|biele ríbezle|josta|aronia|brusnica|klikva|čučoriedka|černica|malina|ostružina|jahoda|lesná jahoda|morusa|moruša|figa|datľa|sušená slivka|hrozienko|korintka|sultánka|brusnica|klikva|čučoriedka|černica|malina|ostružina|jahoda|lesná jahoda|morusa|moruša|figa|datľa|sušená slivka|hrozienko|korintka|sultánka',
}

const ALIASES: Record<string, string> = {
  kacka: 'kačica', kacer: 'kačica', kaciatko: 'kačica',
  pivko: 'pivo', pivecko: 'pivo', vinko: 'víno', kaficko: 'káva', cajik: 'čaj',
  rajcina: 'paradajka', rajciny: 'paradajka', okurka: 'uhorka', okurky: 'uhorka',
  brambor: 'zemiak', krumpla: 'zemiak', kvetak: 'karfiol', lilek: 'baklažán',
  broskev: 'broskyňa', merunka: 'marhuľa', svestka: 'slivka', tresne: 'čerešňa',
  cocka: 'šošovica', cizrna: 'cícer', fistasiky: 'arašidy', juice: 'džús',
  bajk: 'bicykel', bike: 'bicykel', motocykel: 'motorka', letadlo: 'lietadlo',
  korab: 'loď', mobil: 'telefón', smartfon: 'telefón', komputer: 'počítač',
  notebook: 'počítač', laptop: 'počítač', telka: 'televízor', tv: 'televízor',
  fotak: 'fotoaparát', kamera: 'fotoaparát', housle: 'husle', piano: 'klavír',
  bubny: 'bicie', mic: 'lopta', psik: 'pes', psicek: 'pes', fena: 'pes',
  stena: 'pes', steniatko: 'pes', kocur: 'mačka', maciatko: 'mačka',
  macicka: 'mačka', macik: 'mačka', byk: 'krava', bik: 'krava', telca: 'krava',
  tele: 'krava', baran: 'ovca', jahna: 'ovca', cap: 'koza', kozla: 'koza',
  kobyla: 'kôň', zrieba: 'kôň', konik: 'kôň', levica: 'lev', tigrica: 'tiger',
  vlcica: 'vlk', medvedica: 'medveď', macko: 'medveď', lan: 'jeleň',
  srnec: 'srna', srnka: 'srna', brav: 'prasa', svina: 'prasa', osipana: 'prasa',
  prasiatko: 'prasa', vepr: 'prasa', kura: 'sliepka', kurca: 'sliepka',
  kralik: 'zajac', myska: 'myš', krysa: 'potkan', zabka: 'žaba', zmija: 'had',
  sovicka: 'sova', orlica: 'orol', labutka: 'labuť', pavica: 'páv',
  papagajik: 'papagáj', delfinik: 'delfín', velrybka: 'veľryba', zralocik: 'žralok',
  chobotnicka: 'chobotnica', meduzka: 'medúza', slimacik: 'slimák',
  motylik: 'motýľ', vcelka: 'včela', mravcek: 'mravec', pavucik: 'pavúk',
  jez: 'ježko', veverica: 'veverička', lisiak: 'líška', korytnaciak: 'korytnačka',
  krokodyl: 'krokodíl', hrosik: 'hroch', zirafka: 'žirafa', zebricka: 'zebra',
  gorilka: 'gorila', pandicka: 'panda', koalka: 'koala', klokanica: 'klokan',
  tucniacik: 'tučniak', krabik: 'krab', rybka: 'ryba', vtacik: 'vták',
  psy: 'pes', kone: 'kôň', kravy: 'krava', ovce: 'ovca', kozy: 'koza',
  sliepky: 'sliepka', kohuty: 'kohút', kacky: 'kačka', husi: 'hus',
  zajace: 'zajac', mysi: 'myš', hady: 'had', zaby: 'žaba', ryby: 'ryba',
  vtaky: 'vták', sovy: 'sova', orly: 'orol', bociany: 'bocian', labute: 'labuť',
  pavy: 'páv', papagaje: 'papagáj', delfiny: 'delfín', velryby: 'veľryba',
  zraloky: 'žralok', chobotnice: 'chobotnica', meduzy: 'medúza', slimaky: 'slimák',
  motyle: 'motýľ', vcely: 'včela', mravce: 'mravec', pavuky: 'pavúk',
  jezkovia: 'ježko', vevericky: 'veverička', lisky: 'líška', korytnacky: 'korytnačka',
  krokodily: 'krokodíl', hrochy: 'hroch', zirafy: 'žirafa', zebry: 'zebra',
  gorily: 'gorila', pandy: 'panda', koaly: 'koala', klokany: 'klokan',
  tucniaky: 'tučniak', kraby: 'krab', levy: 'lev', tigre: 'tiger', vlci: 'vlk',
  medvede: 'medveď', jelene: 'jeleň', srny: 'srna', diviaky: 'diviak',
}

export function bleskNormalize(text: string): string {
  return String(text ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

function stemToken(word: string): string {
  let w = word
  const suffixes = [
    'oviach', 'oviam', 'oviu', 'ovia', 'ovie', 'ovy', 'ova', 'ove', 'ovu', 'ov',
    'iach', 'iam', 'iu', 'ia', 'ie', 'ii',
    'ami', 'ach', 'om', 'ou', 'ej', 'ym', 'ych', 'eho', 'emu',
    'a', 'e', 'i', 'o', 'u', 'y',
  ]
  for (const suf of suffixes) {
    if (w.length - suf.length >= 3 && w.endsWith(suf)) {
      w = w.slice(0, -suf.length)
      break
    }
  }
  return w
}

function verbStem(word: string): string {
  let w = word
  const suffixes = [
    'ovavaju', 'ovavame', 'ovavate', 'ovavam', 'ovavas', 'ovava',
    'avaju', 'avame', 'avate', 'avam', 'avas', 'ava',
    'ievaju', 'ievame', 'ievate', 'ievam', 'ievas', 'ieva',
    'avaju', 'avame', 'avate', 'avam', 'avas', 'ava',
    'ovat', 'avat', 'ievat', 'uvat', 'at', 'et', 'it', 'ut', 'yt',
    'aju', 'ame', 'ate', 'am', 'as', 'a',
    'eju', 'eme', 'ete', 'em', 'es', 'e',
    'iju', 'ime', 'ite', 'im', 'is', 'i',
    'uju', 'ume', 'ute', 'um', 'us', 'u',
  ]
  for (const suf of suffixes) {
    if (w.length - suf.length >= 3 && w.endsWith(suf)) {
      w = w.slice(0, -suf.length)
      break
    }
  }
  return w
}

function stemOf(normalized: string, category: string): string {
  if (category === 'Činnosť (sloveso)') {
    return normalized.split(' ').map(verbStem).join(' ')
  }
  return normalized.split(' ').map(stemToken).join(' ')
}

function damerau(a: string, b: string): number {
  if (a === b) return 0
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1)
      }
    }
  }
  return dp[a.length][b.length]
}

interface Candidate {
  display: string
  norm: string
  stem: string
}

const poolCache = new Map<string, Candidate[]>()
let knownWords: Set<string> | null = null
let bankWords: Set<string> | null = null

function candidatesFor(spec: BleskCategorySpec): Candidate[] {
  const cached = poolCache.get(spec.label)
  if (cached) return cached
  const byNorm = new Map<string, Candidate>()
  const add = (display: string) => {
    const clean = display.trim().replace(/\s+/g, ' ')
    const norm = bleskNormalize(clean)
    if (!norm || norm.length < 2) return
    const existing = byNorm.get(norm)
    // Preferuj tvar s diakritikou / veľkým písmenom (vlastné mená).
    const score = (s: string) => (/[áäčďéíľĺňóôŕšťúýž]/i.test(s) ? 2 : 0) + (/^[A-ZÁÄČĎÉÍĽĹŇÓÔŔŠŤÚÝŽ]/.test(s) ? 1 : 0)
    if (!existing || score(clean) > score(existing.display)) {
      byNorm.set(norm, { display: clean, norm, stem: stemOf(norm, spec.label) })
    }
  }
  for (const w of CHAMELEON_WORDS) {
    if (spec.bank?.includes(w.category)) add(w.word)
    else if (spec.parents?.includes(chameleonCategoryParent(w.category) as ChameleonParentCategory)) add(w.word)
  }
  for (const w of (spec.extra ?? '').split('|')) if (w.trim()) add(w)
  for (const w of (EXTRA_BY_CATEGORY[spec.label] ?? '').split('|')) if (w.trim()) add(w)
  const list = [...byNorm.values()].sort((a, b) => a.norm.localeCompare(b.norm))
  poolCache.set(spec.label, list)
  return list
}

function allKnownWords(): Set<string> {
  if (knownWords) return knownWords
  const set = new Set<string>()
  for (const w of BLESK_DICT_WORDS.split(' ')) {
    const n = bleskNormalize(w)
    if (n) set.add(n)
  }
  for (const w of CHAMELEON_WORDS) set.add(bleskNormalize(w.word))
  for (const spec of BLESK_CATEGORY_SPECS) {
    for (const c of candidatesFor(spec)) set.add(c.norm)
  }
  for (const alias of Object.keys(ALIASES)) set.add(alias)
  knownWords = set
  return set
}

function allBankWords(): Set<string> {
  if (bankWords) return bankWords
  bankWords = new Set(CHAMELEON_WORDS.map((w) => bleskNormalize(w.word)))
  return bankWords
}

function letterCompatible(display: string, letter: string): boolean {
  // Z a Ž (rovnako C a Č, S a Š…) sú rôzne písmená kola. Hráč môže
  // písať bez diakritiky, ale kanonické slovo musí začínať presne
  // písmenom kola.
  return display.trim().charAt(0).toLowerCase() === letter.trim().charAt(0).toLowerCase()
}

export function bleskCandidates(category: string, letter: string): string[] {
  const spec = BLESK_CATEGORY_SPECS.find((s) => s.label === category)
  if (!spec) return []
  return candidatesFor(spec)
    .filter((c) => letterCompatible(c.display, letter))
    .map((c) => c.display)
}

/** Kategórie a písmená, pri ktorých je dosť uznaných slov na kolo. */
export function bleskRoundOptions(used: string[]): { category: string; letter: string }[] {
  const options: { category: string; letter: string }[] = []
  for (const spec of BLESK_CATEGORY_SPECS) {
    if (used.includes(spec.label)) continue
    for (const letter of spec.letters) {
      if (bleskCandidates(spec.label, letter).length >= 5) {
        options.push({ category: spec.label, letter })
      }
    }
  }
  if (options.length) return options
  // Záloha: všetky kategórie, písmená s aspoň jedným uznaným slovom.
  for (const spec of BLESK_CATEGORY_SPECS) {
    for (const letter of spec.letters) {
      if (bleskCandidates(spec.label, letter).length >= 1) {
        options.push({ category: spec.label, letter })
      }
    }
  }
  return options
}

export type BleskValidation =
  | { ok: true; canonical: string; corrected: boolean }
  | { ok: false; message: string; suggestions: string[] }

/**
 * Overí slovo pre kategóriu a písmeno kola. Pri úspechu vráti kanonický
 * tvar (na zoskupenie rovnakých slov); corrected=true, keď appka opravila
 * preklep alebo tvar slova.
 */
export function validateBleskWord(category: string, letter: string, raw: string): BleskValidation {
  const original = String(raw ?? '').trim().replace(/\s+/g, ' ')
  const norm = bleskNormalize(original)
  const spec = BLESK_CATEGORY_SPECS.find((s) => s.label === category)
  if (!spec || !norm) {
    return { ok: false, message: 'Napíš jedno slovo, ktoré dáva zmysel.', suggestions: [] }
  }
  const first = bleskNormalize(letter).charAt(0)
  const typedFirst = original.charAt(0).toLowerCase()
  const letterFirst = letter.trim().charAt(0).toLowerCase()
  if (norm.charAt(0) !== first || (typedFirst !== letterFirst && /[áäčďéíľĺňóôŕšťúýž]/.test(typedFirst))) {
    return {
      ok: false,
      message: `„${original}“ neuznané: slovo musí začínať na písmeno ${letter}. Oprav ho, čas beží.`,
      suggestions: [],
    }
  }
  const pool = candidatesFor(spec).filter((c) => letterCompatible(c.display, letter))
  const byNorm = new Map(pool.map((c) => [c.norm, c]))

  // Presná zhoda (aj bez diakritiky).
  const exact = byNorm.get(norm)
  if (exact) {
    return { ok: true, canonical: exact.display, corrected: bleskNormalize(exact.display) !== norm || exact.display.toLowerCase() !== original.toLowerCase() }
  }

  // Bežný variant / synonymum / nepravidelné množné číslo.
  const aliasTarget = ALIASES[norm]
  if (aliasTarget) {
    const target = byNorm.get(bleskNormalize(aliasTarget))
    if (target) return { ok: true, canonical: target.display, corrected: true }
  }

  // Gramatický tvar: množné číslo, rod, slovesný tvar — len keď je
  // kmeň jednoznačný.
  const stem = stemOf(norm, category)
  const stemMatches = pool.filter((c) => c.stem === stem && c.norm !== norm)
  const uniqueStem = [...new Map(stemMatches.map((c) => [c.norm, c])).values()]
  if (uniqueStem.length === 1) {
    return { ok: true, canonical: uniqueStem[0].display, corrected: true }
  }

  const known = allKnownWords().has(norm) || allBankWords().has(norm)

  // Preklep: jednoznačne najbližšie uznané slovo z kategórie.
  // Skutočné slovo z inej kategórie sa neopravuje na iné slovo.
  if (!known) {
    const compact = norm.replace(/ /g, '')
    let best: Candidate[] = []
    let bestDist = Infinity
    for (const c of pool) {
      const cc = c.norm.replace(/ /g, '')
      const tol = Math.max(cc.length, compact.length) <= 2 ? 0 : Math.max(cc.length, compact.length) <= 8 ? 1 : 2
      if (!tol || Math.abs(cc.length - compact.length) > tol) continue
      const d = damerau(compact, cc)
      if (d > tol) continue
      if (d < bestDist) {
        bestDist = d
        best = [c]
      } else if (d === bestDist) {
        best.push(c)
      }
    }
    const uniqueBest = [...new Map(best.map((c) => [c.norm, c])).values()]
    if (uniqueBest.length === 1) {
      return { ok: true, canonical: uniqueBest[0].display, corrected: true }
    }
    if (uniqueBest.length > 1) {
      const suggestions = uniqueBest.slice(0, 3).map((c) => c.display)
      return {
        ok: false,
        message: `„${original}“ neuznané: vyzerá to na preklep. Myslel si ${suggestions.map((s) => `„${s}“`).join(' alebo ')}? Oprav ho, čas beží.`,
        suggestions,
      }
    }
  }

  // Návrhy na opravu aj pri neuznanom slove.
  const compact = norm.replace(/ /g, '')
  const suggestions = pool
    .map((c) => ({ c, d: damerau(compact, c.norm.replace(/ /g, '')) }))
    .filter((x) => x.d <= 2)
    .sort((a, b) => a.d - b.d || a.c.norm.localeCompare(b.c.norm))
    .slice(0, 3)
    .map((x) => x.c.display)

  if (known) {
    return {
      ok: false,
      message: `„${original}“ neuznané: do kategórie ${category} na písmeno ${letter} nepatrí. Skús iné slovo, čas beží.`,
      suggestions: [],
    }
  }
  return {
    ok: false,
    message: suggestions.length
      ? `„${original}“ neuznané: appka ho nepozná ako slovo z kategórie ${category}. Myslel si ${suggestions.map((s) => `„${s}“`).join(' alebo ')}? Oprav ho, čas beží.`
      : `„${original}“ neuznané: appka ho nepozná ako slovenské slovo z kategórie ${category}. Skús iné slovo, čas beží.`,
    suggestions,
  }
}

/** Kľúč na zoskupenie rovnakých slov pri odhalení. */
export function bleskGroupKey(canonical: string): string {
  return bleskNormalize(canonical)
}
