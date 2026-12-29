# Mapa presunu ?BLIZKO! zo Supabase na Cloudflare (Pages Functions + D1)

> Stav k 29. 12. 2026, len čítanie kódu v tomto repozitári. DB tabuľky a ich
> migrácia do D1 nie sú predmetom tejto mapy (rieši sa zvlášť). Nič tu nie je
> nasadené ani pushnuté.
>
> Poznámka k súbežnej práci: v kóde už počas mapovania vznikol
> `supabase/functions/_shared/env.ts` (jednotné `envGet()` / `envBinding()` —
> na Cloudflare vstupný bod nastaví `globalThis.__BLIZKO_ENV__ = env`) a
> `media-proxy.ts` už pozná `MEDIA_BASE_URL`. Mapa s tým počíta; zvyšok
> servera (`db.ts`, `sprava-download.ts`, `game-api/index.ts`,
> `send-claim-push`) v čase písania ešte číta `Deno.env` priamo.

## Zhrnutie — čo všetko dnes drží Supabase

| Oblasť | Supabase služba | Cloudflare náhrada | Obtiažnosť |
|---|---|---|---|
| Herná logika | Edge Function `game-api` (Deno) | Pages Function `/api/game-api` | stredná (Deno-izmy, viď §6/§7) |
| Push na nárok | Edge Function `send-claim-push` + **Database Webhook** na `missions` UPDATE | volať priamo z akcie `claimMission` (webhook netreba) | ľahká, ale nutná zmena knižnice (§5) |
| Realtime | Broadcast kanály `blizko-<gameId>`, `blizko-suboj-<KÓD>` | Durable Object (samostatný Worker) + WebSocket, alebo len polling | **najťažšia časť** (§2) |
| Storage | verejný bucket `sprava` (časti inštalátorov) | R2, alebo dočasne ponechať Supabase Storage | ľahká (§3) |
| Médiá | GET endpoint v `game-api` (imagescript) | ten istý kód vo Workers, prípadne CF Image Transformations | CPU limit 10 ms je riziko (§4) |
| Secrets | Edge Function secrets + automatické `SUPABASE_*` | Pages Variables and Secrets | hodnoty treba preniesť ručne (§1) |
| Klient | `@supabase/supabase-js` (invoke + realtime) | `fetch('/api/game-api')` + vlastný WS klient | ľahká (§6) |
| Auth / RLS | nepoužíva sa (anon prístupy zrušené migráciou 0019, tokeny rieši server) | nič | — |
| Cron / pg_net | v migráciách nie je | nič | — |

Dva najväčšie blokery celého presunu nie sú v kóde, ale v limitoch free plánu:

1. **100 000 požiadaviek/deň** (Workers + Pages Functions spolu, reset
   00:00 UTC). Súčasný polling Súboja mozgov (17 obrazoviek každých ~0,8–2 s)
   vie jeden dvojhodinový večer minúť celý denný limit sám (§2.4).
2. **10 ms CPU na požiadavku** (free). Dekódovanie obrázka imagescriptom a
   skladanie plátna 960×720 (blur, resize, JPEG encode) sa do 10 ms
   pravdepodobne nezmestí; aj bežné `getState`/`subojGetState` treba zmerať
   (§4, §7). Workers Paid (5 USD/mesiac) oba limity prakticky ruší
   (10 mil. požiadaviek/mesiac, CPU default 30 s) — rozhodnutie je na
   Danielovi, mapa počíta s free a ukazuje, čo treba zmeniť, aby free stačil.

---

## 1. Secrets a env premenné

### 1.1 Server — všetky čítania v `supabase/functions`

Názvy (hodnoty zámerne nikde v tejto mape nie sú):

| Premenná | Kde sa číta | Na čo | Povinná na CF? |
|---|---|---|---|
| `MAINTENANCE_PIN` | `_shared/maintenance-pin.ts`, `_shared/admin.ts` (`assertAdminPin`) | PIN údržby + admin PIN Windows programu (4–8 číslic) | áno |
| `MAINTENANCE_SIGNING_SECRET` | `_shared/maintenance-pin.ts` | HMAC podpis tokenu údržby (12 h); bez neho fallback na service kľúč | odporúčaná (nová náhodná) |
| `PRIPAD_PIN` | `_shared/pripad-pin.ts` | PIN hry Prípad večera; bez neho brána hádže chybu (fail closed) | áno |
| `PRIPAD_SIGNING_SECRET` | `_shared/pripad-pin.ts` | HMAC token Prípadu (12 h); fallback service kľúč | odporúčaná (nová náhodná) |
| `SUBOJ_DEFAULT_PIN` | `_shared/suboj.ts` | moderátorský PIN Súboja mozgov (platí pre všetky večery) | áno |
| `SCHODY_DAILY_SECRET` | `_shared/schody-daily.ts` | HMAC token dennej úlohy Slovných schodov; fallback service kľúč | odporúčaná (nová náhodná) |
| `VAPID_PUBLIC_KEY` | `_shared/admin.ts`, `send-claim-push/index.ts` | Web Push; musí byť pár s verejným kľúčom v `src/lib/push.ts` | áno (ak má ísť push) |
| `VAPID_PRIVATE_KEY` | `_shared/admin.ts`, `send-claim-push/index.ts` | Web Push podpis | áno (ak má ísť push) |
| `VAPID_SUBJECT` | `_shared/admin.ts`, `send-claim-push/index.ts` | VAPID `sub`, default `mailto:blizko@blizko.win` v kóde | nie (má default) |
| `SUPABASE_URL` | `_shared/db.ts`, `_shared/sprava-download.ts`, `game-api/index.ts` (pingChanged), `send-claim-push`, `media-proxy.ts` (stavba media URL) | adresa Supabase projektu; na Supabase ju dodáva runtime automaticky | **nie** — nahradiť (viď nižšie) |
| `SUPABASE_SERVICE_ROLE_KEY` | `_shared/db.ts`, `send-claim-push`, fallback podpisov v 3 PIN moduloch | service-role kľúč (obchádza RLS) | **nie** — na CF nemá existovať |
| `SUPABASE_SECRET_KEYS` | `_shared/db.ts`, `send-claim-push`, fallback podpisov | nový formát serverového kľúča (JSON) | **nie** |

Nové premenné, ktoré vznikajú presunom (nie sú to secrets):

| Premenná | Na čo |
|---|---|
| `MEDIA_BASE_URL` | základ media URL vo view, napr. `https://blizko.win/api/game-api` (kód v `media-proxy.ts` ho už číta z `__BLIZKO_ENV__`) |
| `DB` (binding) | D1 databáza — nie je to textová premenná, ale binding (§8) |
| `SPRAVA_BUCKET` (binding, ak R2) | R2 bucket s inštalátormi (§3) |
| príp. `ROOMS` (binding, ak Durable Objects) | DO namespace pre realtime (§2) |

### 1.2 Dôležité detaily k secretom

- **Hodnoty sa zo Supabase nedajú prečítať späť** — dashboard ukazuje len
  názvy. PIN-y (`MAINTENANCE_PIN`, `PRIPAD_PIN`, `SUBOJ_DEFAULT_PIN`) musí
  do Cloudflare zadať Daniel (pozná ich). Ak by niektorý nepoznal, nastaví
  sa nový a starý prestane platiť všade (aj vo Windows programe, kde sa PIN
  zadáva ručne — v programe uložený nie je).
- **Podpisové secrety** (`MAINTENANCE_SIGNING_SECRET`,
  `PRIPAD_SIGNING_SECRET`, `SCHODY_DAILY_SECRET`): z kódu sa nedá zistiť, či
  sú v Supabase vôbec nastavené — ak nie, podpisovalo sa service kľúčom,
  ktorý na Cloudflare nebude. Riešenie: na Cloudflare nastaviť všetky tri
  ako nové náhodné dlhé reťazce. Dôsledok: tokeny vydané pred presunom
  prestanú platiť (údržba/Prípad 12 h, denná úloha Schodov) — počas údržby
  to nevadí, len sa PIN zadá znova. **Bez aspoň jedného podpisového secretu
  na každej bráne je brána fail-closed** (token sa nevydá), takže toto nie
  je voliteľné, ak sa fallback na `SUPABASE_*` z kódu odstráni.
- **VAPID pár**: verejný kľúč je natvrdo v klientovi (`src/lib/push.ts`),
  súkromný len ako Supabase secret. Ak Daniel hodnotu `VAPID_PRIVATE_KEY`
  nemá odloženú mimo Supabase, pár sa nedá zachovať: treba vygenerovať nový,
  vymeniť verejný kľúč v `push.ts` a **všetky existujúce push odbery
  zaniknú** (prehliadače sa musia prihlásiť znova — klient to vie potichu,
  ak je povolenie udelené, viď efekt v `App.tsx`). Toto je jediný secret,
  ktorého strata má viditeľný dopad na hráčov; overiť pred presunom.
- `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`/`SUPABASE_SECRET_KEYS` na
  Cloudflare **nenastavovať**. Ak by kód po presune ešte niekde čítal
  fallback podpis zo service kľúča a premenná by existovala, ticho by sa
  použila — preto ich v CF prostredí vôbec nemať a fallbacky z kódu
  odstrániť.
- Token na nahrávanie častí inštalátora (`x-sprava-token`) nie je env
  premenná — v `sprava-download.ts` je len jeho SHA-256 hash. Presunom sa
  nemení, netreba nič nastavovať (ale pri R2 variante §3 ostáva rovnaký).

### 1.3 Klient — `VITE_` premenné

Len dve, obe v `src/lib/supabase.ts`: `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY` (vzor v `.env.example`). Po presune klient žiadnu
`VITE_` premennú nepotrebuje (volá relatívne `/api/game-api`), takže
v Cloudflare Pages build nastaveniach netreba nastavovať nič a `.env` sa
môže prestať používať. Anon kľúč tým prestáva byť vo verejnom bundle —
dnes tam je (224 KB `vendor-supabase` chunk), po presune chunk zmizne celý.

---

## 2. Realtime broadcast

### 2.1 Ako to funguje dnes

Tri kanály, všetky Supabase Realtime Broadcast (nie `postgres_changes` —
payload by niesol tajné dáta):

1. **`blizko-<gameId>`** (uuid hry) — `src/lib/game.ts: subscribeToGame`.
   Dva eventy:
   - `changed` (prázdny payload) — „stiahni si stav“. Posiela ho server po
     každej mutácii (`pingChanged` v `game-api/index.ts` cez
     `POST /realtime/v1/api/broadcast` so service kľúčom) a ako poistku aj
     klient po vlastnej akcii (`sendChangedPing`).
   - `kresli` — živé ťahy Čmáranice klient↔klient: `strokes` (dávky každých
     ~70 ms počas kreslenia, `App.tsx: sendSegment`), `clear`,
     `snapshot-request`/`snapshot` (neskorý príchod / obnova plátna).
2. **`blizko-suboj-<KÓD>`** — `src/lib/suboj.ts: subscribeSubojChanged`, len
   `changed`. Server pinguje po každej `suboj*` mutácii; payload sa zámerne
   ignoruje (kanál nie je autentifikovaný), ping len spustí refresh
   overeného stavu.

Serverový ping navyše pre bežné hry robí **extra DB dotaz** (kód → uuid hry)
a jeden fetch na Realtime API po každej mutácii; beží cez
`EdgeRuntime.waitUntil`, takže odpoveď nezdržiava.

### 2.2 Polling ako záloha (už existuje)

Broadcast je dnes len urýchľovač — polling beží vždy, bez ohľadu naň:

| Obrazovka | Interval | Kde |
|---|---|---|
| Bežná hra (`getState`) | každé **2 s** (pri zlyhaniach 4→6→8 s) | `App.tsx` polling efekt |
| Súboj mozgov (`subojGetState`, „unchanged“ verzia) | otázka **0,8 s**, reveal 1 s, break 2 s (Čmáranica 0,8 s), lobby 1,5–2 s, finished 5 s, + jitter 0–300 ms | `SubojMozgov.tsx` adaptívny polling |
| Domov: `getSiteStatus` | 30 s | `App.tsx` |
| Domov: Súboj NAŽIVO odznak (`subojLiveStatus`) | 15 s | `App.tsx` |
| Domov: dnešné štatistiky | 30 s | `App.tsx` |
| Banner návratu do Súboja (tím mimo kvízu) | 4 s | `App.tsx` |

### 2.3 Čo sa bez broadcastu rozbije

- **Čmáranica (bežná hra): živé kreslenie úplne.** Ťahy počas kreslenia
  existujú len v broadcast správach. Do DB sa ukladajú až po zdvihnutí
  prsta (`saveKresliStrokes`, len do galérie) a view hry ťahy bežiaceho
  kola hádačom neposiela. Bez broadcastu hádači vidia prázdne plátno až do
  konca kola. Snapshot mechanizmus (neskorý príchod) je tiež broadcast.
  Toto je jediná funkcia, ktorá bez realtime kanála **nefunguje vôbec**.
- **Ostatné hry:** nič sa nerozbije, len sa zmeny ukážu s oneskorením do
  ~2 s (polling). Pri hrách s buzzom (Hádaj slovo, Hádaj pesničku, Čo je
  to?) je 2 s citeľné, ale hrateľné — presne tak to fungovalo pred
  zavedením pingov.
- **Súboj mozgov:** otázka/odhalenie/časomiera sa zobrazia s rozptylom do
  ~1–2 s medzi obrazovkami namiesto naraz. Komentár v kóde pripomína, že
  pred pingmi sa otázka zobrazovala s 1–5 s oneskorením a na každom
  zariadení inokedy — pre TV + telefóny je to viditeľný regres, hoci
  funkčne večer prebehne. Čmáranica v Súboji (prestávka) broadcast
  nepotrebuje — ťahy idú akciou `subojCmaranicaStrokes` do stavu a
  pollujú sa každých 0,8 s.

### 2.4 Prepočet voči limitu 100 000 požiadaviek/deň

Každý polling dotaz aj každá akcia aj každé médium = 1 požiadavka Pages
Function. Statické súbory sa nerátajú.

| Scenár | Požiadaviek |
|---|---|
| Súboj: 17 obrazoviek, fáza otázky (0,8 s + jitter ≈ 0,95 s) | ~64 000 / hod |
| Súboj: reveal (1 s + jitter) | ~53 000 / hod |
| Súboj: lobby (1,5–2 s + jitter) | ~30 000 / hod |
| **Súboj: jeden 2-hodinový večer (mix fáz)** | **~90 000–120 000 — celý denný limit** |
| Bežná hra: 10 hráčov, polling 2 s | 18 000 / hod (4 h večer = 72 000) |
| Bežná hra: 5 hráčov, 3 h | ~27 000 |
| Otvorený domov (1 záložka: 15 s + 30 s + 30 s) | ~480 / hod |
| Čo je to?: 30 dlaždíc × 10 hráčov na kolo | 300 / kolo (+ plný obrázok) |
| Čmáranica ťahy, keby išli cez HTTP POST (70 ms) | ~51 000 / hod len kresliaci — **nezmysel, musí ísť cez WebSocket** |

K tomu broadcast-triggered refreshy (každý ping = ďalší `getState`/
`subojGetState` na každej obrazovke, navyše k pollingu), akcie hráčov,
médiá Súboja (obrázok/audio na každú obrazovku) a retry pri slabom signáli
(čítacie akcie sa opakujú 2×).

**Záver: s dnešným pollingom free plán nestačí na Súboj mozgov a len tesne
na väčšiu partiu.** Broadcast sám o sebe nič neušetrí — dnes beží popri
pollingu. Úspora vznikne až kombináciou: WebSocket kanál + **spomalenie
pollingu, kým je WS pripojený** (napr. heartbeat 10–15 s namiesto 0,8–2 s;
pri výpadku WS návrat na rýchly polling). Potom Súboj večer = 17 obrazoviek
× (3600/12) × 2 h ≈ 10 000 požiadaviek + akcie/médiá — pohodlne v limite.
Rovnako bežná hra 10 hráčov: polling 2 s → 10 s pri živom WS = 3 600/hod.

Pozor na heartbeat väzby: `getState` obnovuje `last_seen_at` (najviac raz
za 10 s), Súboj TV heartbeat (2 s) a tímový heartbeat (15 s) a „plný stav
aspoň každých 20 s“ — spomalenie pollingu musí tieto mechanizmy
rešpektovať (TV vypadnutie sa pozná z heartbeatov), nie len natiahnuť
interval naslepo.

### 2.5 Náhrady — posúdenie

**A. Durable Objects + WebSocket (odporúčané).**
- Jedna DO trieda „miestnosť“ (SQLite-backed, na free pláne povolená),
  inštancia podľa názvu kanála (`blizko-<gameId>` / `blizko-suboj-<KÓD>`).
  Klient sa pripojí na `wss://blizko.win/api/room/<kanál>` (Pages Function
  upgrade prepošle na DO cez binding), server po mutácii pošle do DO
  `changed`, kresliaci posiela `kresli` správy cez WS a DO ich rozpošle
  ostatným — presne dnešná sémantika vrátane neautentifikovaného kanála
  (payload sa ignoruje, ťahy sa validujú na príjme ako dnes).
- **DO trieda sa nedá definovať v Pages projekte** — musí žiť v samostatnom
  Workeri (nasadenie cez wrangler, nie dashboard), Pages Function naň má
  len binding. Je to jediný kus infraštruktúry navyše.
- Účtovanie: otvorenie WS = 1 požiadavka, prichádzajúce správy 20:1,
  odchádzajúce zadarmo, hibernácia (Hibernation API) = idle miestnosť
  neplatí duration. Ťahy Čmáranice ~14 správ/s = ~0,7 „požiadavky“/s.
  Free: 100 000 DO požiadaviek/deň + 13 000 GB-s/deň — pre Blizko dosť.
- Bezpečnosť: kanál ostáva neautentifikovaný ako dnes (kto pozná gameId/
  kód, vie poslať falošný ping/ťahy). Dnešné obrany (ignorovať payload,
  kontrola `from`, stropy v `App.tsx`) sa prenesú 1:1. Voliteľne sa dá
  pridať overenie tokenu pri upgrade — zlepšenie, nie podmienka presunu.

**B. SSE (Server-Sent Events) z Pages Function — neodporúčané.**
Jedna dlhá HTTP odpoveď na klienta vyzerá lacno (1 požiadavka), ale Pages
Function nevie fan-out naprieč izolátmi: mutácia v jednom izoláte nemá ako
osloviť SSE spojenia držané v iných. Bez DO by SSE handler musel sám
pollovať D1 (verzia stavu) v slučke — CPU a D1 riadky sa rátajú, spojenia
majú časové limity a Čmáranica ťahy klient→server cez SSE nejdú vôbec
(museli by ísť POSTmi = §2.4 nezmysel). SSE teda rieši len `changed`
pingy a aj to zle.

**C. Len polling (bez realtime) — núdzový/minimálny variant.**
Funguje okamžite, nula novej infraštruktúry, ale: Čmáranica bez živého
kreslenia (rozbitá hra), Súboj s rozptylom obrazoviek a — paradoxne —
**najväčšia spotreba požiadaviek**, lebo polling musí ostať rýchly.
Zrýchlenie pollingu pod dnešné hodnoty limit len zhorší. Dáva zmysel len
ako dočasný stav počas presunu, nie ako cieľ.

**Odporúčanie:** A (DO + WS) + spomalenie pollingu pri živom WS. Ak sa DO
Worker z nejakého dôvodu nestihne, presun môže ísť live s C a Čmáranica
dočasne vypnutá cez admin prepínač hier — ale Súboj večer na free pláne
bez spomalenia pollingu limit vyčerpá tak či tak (§2.4), takže buď DO,
alebo Workers Paid, alebo vedomé riziko, že večer o ~22:00 UTC+1 (reset
00:00 UTC) API prestane odpovedať.

---

## 3. Storage — inštalátory (`sprava-download.ts`)

### 3.1 Čo presne robí dnes

Inštalátor Správy ?BLIZKO! má ~84 MB — do Pages assetu sa nevojde (max
25 MiB/súbor), preto je v Supabase Storage vo **verejnom buckete `sprava`**
rozdelený na binárne časti po 11,25 MB (`<verzia>/setup-01.bin` …
`setup-08.bin`). Edge Function časti pri sťahovaní streamuje poskladané do
jedného `.exe`:

- `GET .../game-api/sprava/Blizko-Sprava-<verzia>-Setup.exe` — všeobecná
  verzia: zoznam častí zistí cez Storage list API (service kľúč), časti
  ťahá z verejných URL bucketu a posiela ako jeden stream s
  `Content-Length` a `Content-Disposition`. (V kóde je aj natvrdo zapísaná
  staršia verzia 2.1.0 — všeobecná cesta ju prekrýva.)
- `POST .../game-api/sprava-upload/<verzia>/setup-NN.bin` — nahrávanie
  častí novej verzie, chránené hlavičkou `x-sprava-token` (v kóde len
  SHA-256 hash), časť max 20 MB, zápis do bucketu service kľúčom
  (`x-upsert`).
- **Fakturačný program** používa ten istý mechanizmus pod fiktívnou
  „verziou“ 82.2.0 (viď `public/faktury-version.json`) — názov súboru je
  tiež `Blizko-Sprava-82.2.0-Setup.exe`, len manifest je iný.

### 3.2 Kto aké URL používa

- Windows programy čítajú manifesty z Pages: `https://blizko.win/sprava-version.json`
  a `.../faktury-version.json` (statické súbory v `public/`, `no-store`).
  V manifeste je `url`/`setupUrl` **natvrdo na Supabase adresu**
  (`https://<ref>.supabase.co/functions/v1/game-api/sprava/...?v=...`)
  a `sha256`, ktorým program stiahnutý súbor overí pred spustením.
- Klient (web) Storage nepoužíva vôbec.
- Nahrávanie častí robí Daniel/Pivko skriptom cez `sprava-upload` endpoint
  s tokenom (mimo tohto repozitára).

Dôležité: manifest je na blizko.win, takže **staré nainštalované programy
si novú adresu stiahnu samy** — stačí v manifeste prepísať URL na
Cloudflare a aktualizácia pôjde po novom, bez zásahu do programov. SHA-256
overenie ostáva, takže ani vymenený súbor sa nenainštaluje.

### 3.3 Náhrada: R2 vs. ponechať Supabase

**R2 (odporúčané, ak sa má Supabase vypnúť úplne):**
- Bucket napr. `sprava`, binding `SPRAVA_BUCKET` na Pages Function.
  Časti sa nemusia deliť — R2 zvládne 84 MB objekt vcelku; endpoint potom
  len streamuje jeden objekt (alebo rovno presmeruje na verejnú R2 doménu).
  Upload endpoint prepísať na `bucket.put()` s tým istým tokenom, limit
  časti môže ostať.
- Free: 10 GB-mesiac, 1 mil. Class A + 10 mil. Class B operácií/mesiac,
  egress zadarmo. Dve verzie inštalátorov (~170 MB) sú hlboko pod limitom.
- **Pozor:** aktivácia R2 vyžaduje v dashboarde pridať platobnú metódu
  (aj pre free využívanie) — to vie urobiť len Daniel v prehliadači.
- Existujúce časti treba do R2 preniesť (stiahnuť zo Supabase bucketu a
  nahrať) — vrátane fakturačnej „82.2.0“. Alebo nahrať celé `.exe` nanovo.

**Ponechať Supabase Storage (dočasne):**
- Endpoint na Cloudflare môže časti naďalej ťahať z verejného Supabase
  bucketu (verejné URL nepotrebujú kľúč) — funguje bez R2 a bez platobnej
  metódy. Upload by ale potreboval service kľúč Supabase ako secret na CF
  (nechceme, §1.2) alebo by nahrávanie ostalo cez starú Edge Function.
- Znamená to držať Supabase projekt živý len kvôli bucketu; free projekt sa
  po nečinnosti pauzuje, čo by aktualizácie programu ticho rozbilo.

**Odporúčanie:** R2, jeden objekt na verziu, manifesty prepísať na
`https://blizko.win/api/game-api/sprava/...` (alebo verejnú R2 adresu).
Kým R2 nebude aktivované, môže endpoint dočasne proxyovať verejný Supabase
bucket — je to pár riadkov a aktualizácie programov prežijú presun.

---

## 4. Médiá (`media-endpoint.ts` + `media-proxy.ts`)

### 4.1 Odkiaľ sa médiá ťahajú

Žiadne médium nie je v Supabase Storage. Endpoint je chránený proxy:

| Typ | Zdroj | Spracovanie na serveri |
|---|---|---|
| `obrazok-tile/full/gallery` (Čo je to?) | Wikimedia (`*.wikimedia.org`, URL z banky `data/obrazky.ts` alebo stavu hry) | stiahnuť (max 10 MB), dekódovať imagescriptom, zložiť plátno 960×720 (rozmazané pozadie cover+blur+stmavenie, popredie contain), vyrezať dlaždicu 160×144, JPEG encode q82/85 |
| `suboj-img` (obrázková otázka) | Wikimedia podľa `imageId` z banky | to isté plátno, celý obrázok |
| `pesnicka` (Hádaj pesničku) | Apple preview (`*.apple.com`/`*.mzstatic.com`, max 4 MB) | `trimM4aToSeconds` — čistý JS orez M4A na povolené sekundy, Range/ETag podpora |
| `suboj-audio` (hudobná otázka) | Apple preview | bez orezu, len časová brána |

Autorizácia: kód hry + neuhádnuteľný kľúč kola v URL, endpoint vždy čerstvo
overí stav v DB (fáza, odkryté dlaždice, segment). Media URL stavia server
do view (`media-proxy.ts`), základ dnes zo `SUPABASE_URL`, po presune
z `MEDIA_BASE_URL` (už pripravené). Ďalšie externé volania servera:
iTunes Search/Lookup API (`game-core.ts`, `suboj.ts`) — obyčajný fetch,
vo Workers bez problémov.

Cache v pamäti izolátu: zložené plátna (LRU 6 × ~2,7 MB RGBA + dlaždice),
audio (4 originály, 24 orezov). Vo Workers izoláty žijú kratšie a je ich
viac (viac PoP), takže cache hit rate klesne — každé minutie = nové
stiahnutie + dekódovanie. Odpovede majú `Cache-Control: private`, takže
CDN cache nepomôže (URL nesie kľúč kola — zámerne).

### 4.2 Pobeží to vo Workers?

- **`npm:` importy nie.** Workers bundler (wrangler/Pages build) `npm:` ani
  `jsr:` špecifikátory nepozná. `import('npm:imagescript@4.5.1')` treba
  zmeniť na bežný balík v `package.json` (`imagescript`) a importovať
  staticky/dynamicky cez bundler. Samotná knižnica je čistý TypeScript bez
  WASM a natívnych častí a deklaruje podporu Cloudflare Workers — kód
  `Image.decode/resize/blur/composite/extract/encodeJPEG` sa nemení.
  Balík pridá ~160 KB (gzip) do bundle (§7).
- **CPU 10 ms je hlavné riziko.** Dekódovanie JPEG (thumb z Wikimedia,
  stovky KB), resize 2×, blur 18 na 960×720, composite a JPEG encode
  v čistom JS je práca rádovo desiatky až stovky ms CPU — na free pláne
  požiadavka pravdepodobne padne na CPU limit (chyba 1102) pri prvom
  zložení plátna. Ďalšie dlaždice z cache izolátu sú lacné (extract +
  encode malej dlaždice — aj to môže byť >10 ms). Audio trim je len
  prepis MP4 boxov, to je lacné a prejde.
- **Alternatívy pre obrázky:**
  1. **Cloudflare Image Transformations** (`fetch(url, {cf:{image:{...}}})`
     alebo `/cdn-cgi/image/...`): transformácia beží mimo Worker CPU.
     Free 5 000 unikátnych transformácií/mesiac (unikátna = obrázok +
     parametre; dlaždica = crop parametre, takže 1 obrázok Čo je to? =
     30 dlaždíc + full = 31 transformácií; ~160 kôl/mesiac zadarmo).
     Nevie ale zložiť dnešné plátno (blur pozadie + contain popredie =
     dve vrstvy; `draw` kompozícia je len v platenom Images bindingu).
     Znamenalo by to zjednodušiť vzhľad (napr. cover crop bez blur
     pozadia) — vizuálna zmena, rozhoduje Daniel. Vyžaduje zapnúť
     Transformations pre zónu blizko.win v dashboarde a povoliť externé
     zdroje (Wikimedia).
  2. **Predpripraviť dlaždice mimo requestu** — napr. pri vytvorení kola
     ich zložiť raz a uložiť do R2/KV; prvý request ale stále niekde musí
     zaplatiť CPU (ten istý problém, len presunutý).
  3. **Workers Paid** — CPU limit prakticky zmizne, imagescript ostáva
     ako je. Najmenšia zmena kódu.
- Rate-limit v pamäti izolátu (1200/min/IP) vo Workers chráni slabšie
  (viac izolátov) — rovnaký problém ako pri PIN limitoch, viď §7.

**Odporúčanie:** najprv zmerať skutočné CPU `imageResponse` v `wrangler dev`
/ na preview nasadení. Ak free nestačí (pravdepodobné), rozhodnúť medzi
Image Transformations so zjednodušeným plátnom a Workers Paid. Audio časť
presunúť bez zmien.

---

## 5. Push (`admin.ts`, `send-claim-push`)

### 5.1 Dnešný stav

Dve miesta posielajú Web Push cez `npm:web-push@3.6.7`:

1. **`send-claim-push`** — samostatná Edge Function volaná **Database
   Webhookom** pri UPDATE `missions` do `pending` (nárok „ako hovor“).
   Webhook sa konfiguruje v Supabase dashboarde (tabuľka, event, URL,
   Authorization hlavička) — v repozitári o ňom je len komentár.
   Funkcia payloadu neverí, misiu overí v DB, dedupe 120 s v pamäti.
2. **`adminSendPush`** v `_shared/admin.ts` — oznam všetkým zariadeniam
   z Windows programu (do 500 odberov, sekvenčne jeden po druhom).

Odbery ukladá `game-api` (`savePushSubscription`,
`saveDevicePushSubscription`) do tabuliek — to je DB časť, presúva sa s D1.
Klient (`src/lib/push.ts`, `public/sw.js`) je štandardný Push API, Supabase
nepotrebuje.

### 5.2 Vo Workers

- **`web-push` npm balík vo Workers spoľahlivo nepobeží** — stojí na Node
  `crypto` a `https` moduloch. S `nodejs_compat` flagom časť vecí prejde,
  ale historicky sa to lámalo (https.request, hlavičky, query stringy
  v endpointoch). Nespoliehať sa na to.
- **Náhrada:** WebCrypto implementácia Web Push (VAPID ES256 JWT + RFC 8291
  `aes128gcm` šifrovanie cez `crypto.subtle` + `fetch`). Existujú malé
  balíky stavané presne na to (napr. `@block65/webcrypto-web-push`,
  `@pushforge/builder`, `@portable/web-push` — všetky pár KB, gzip), alebo
  vlastná implementácia (~200 riadkov, je to štandardný protokol).
  Existujúce odbery aj VAPID pár ostanú platné (ak sa zachová súkromný
  kľúč, §1.2) — mení sa len odosielacia knižnica.
- **Webhook zanikne:** na D1 žiadny Database Webhook nie je. Push na nárok
  sa pošle priamo z akcie `claimMission` po úspešnom update (cez
  `ctx.waitUntil`, nech nezdržiava odpoveď; dedupe netreba — akcia beží
  raz, CAS update `active→pending` je sám o sebe dedupe). Je to
  jednoduchšie a spoľahlivejšie než webhook.
- `adminSendPush` sekvenčne posiela až 500 pushov v jednej požiadavke —
  vo Workers: subrequest limit free je 50 na požiadavku, takže 500 odberov
  v jednej invokácii **neprejde** (ani CPU/časovo). Treba dávkovanie
  (napr. posielať po častiach cez viac volaní z programu, alebo Queue —
  Queues sú na free pláne obmedzené; najjednoduchšie: endpoint pošle
  prvých N a program zavolá znova s kurzorom). Pri dnešnom počte zariadení
  to možno ešte nebolí, ale strop 50 subrequestov platí hneď.
- Push endpointy sú cudzie URL z DB — validácia (https, dĺžky) v kóde už
  je, preniesť.

---

## 6. Klient a vstupný bod servera

### 6.1 Klient (`src/lib/supabase.ts`, `game.ts`, `suboj.ts`)

Supabase klient dnes robí presne dve veci (komentár v `supabase.ts`):
volanie `game-api` a Realtime broadcast. Priamy prístup k tabuľkám klient
nemá. Zmeny:

1. `callGameApiOnce` v `src/lib/game.ts`: namiesto
   `supabase.functions.invoke('game-api', {body, signal})` obyčajný
   `fetch('/api/game-api', {method:'POST', headers:{'Content-Type':
   'application/json'}, body: JSON.stringify({action, args,
   maintenanceToken}), signal})`. Server vracia rovnaký tvar
   `{result}` / `{error}` so statusom 400 — chybová vetva sa zjednoduší
   (netreba rozbaľovať `FunctionsHttpError.context`), retry/timeout/
   ConnectionError logika ostáva.
2. `subscribeToGame` / `sendChangedPing` / `sendKresliBroadcast` /
   `onKresliBroadcast` a `subscribeSubojChanged`: nahradiť WebSocket
   klientom na DO miestnosť (§2.5A) s reconnectom (dnes reconnect rieši
   supabase-js + `reconnectNonce` v `App.tsx`). Rozhranie funkcií zachovať,
   `App.tsx` a `SubojMozgov.tsx` sa nemenia. Ak sa pôjde variantom len
   polling, tieto funkcie budú no-op a Čmáranica príde o živé kreslenie.
3. `src/lib/supabase.ts` zmazať (typ `GameMode` presunúť), odstrániť
   `@supabase/supabase-js` z `package.json` — klientsky bundle schudne
   o 224 KB vendor chunk.
4. `index.html`: odstrániť `preconnect`/`dns-prefetch` na Supabase doménu.
5. `public/sw.js`: komentáre o Supabase; funkčne netreba meniť — POST sa
   neinterceptuje a GET `/api/game-api?media=...` nie je shell asset, takže
   ide na sieť (overiť po presune, že sa médiá nekešujú v SW).
6. `vite.config.ts`: `manualChunks` pravidlo pre `@supabase` odstrániť.
7. `MIGRATION_MAINTENANCE` v `src/main.tsx` po presune odstrániť (údržbu
   opäť riadi server cez `getSiteStatus`).

### 6.2 Server — Deno-izmy, ktoré vo Workers neexistujú

| Miesto | Dnes | Náhrada |
|---|---|---|
| `game-api/index.ts`, `send-claim-push` | `Deno.serve(handler)` | Pages Function `onRequest` v generovanom catch-all `functions/api/[[path]].js` (jeden bundle; guard vo vstupnom bode pustí len `/api/game-api` a `/api/game-api/*`, ostatné `/api/*` je 404 JSON, `health.ts` je špecifickejší); `send-claim-push` zanikne (§5.2) |
| `db.ts`, `sprava-download.ts`, `game-api/index.ts` | `Deno.env.get(...)` pri importe (modulové konštanty) | `envGet()` z `_shared/env.ts` — pozor: env je vo Workers dostupné až v request kontexte, nie pri importe modulu; modulové konštanty typu `const SUPABASE_URL = ...` treba zmeniť na čítanie vnútri funkcií |
| `db.ts` | `jsr:@supabase/supabase-js@2` | D1 vrstva (mimo tejto mapy) |
| `admin.ts`, `send-claim-push` | `npm:web-push@3.6.7` | WebCrypto push (§5.2) |
| `media-endpoint.ts` | dynamický `import('npm:imagescript@4.5.1')` | npm balík `imagescript` v dependencies (§4.2) |
| `game-api/index.ts`, `suboj.ts` | `EdgeRuntime.waitUntil` | `ctx.waitUntil` z Pages Function kontextu (treba ho pretiahnuť do jadra alebo globálu podobne ako `__BLIZKO_ENV__`; bez toho ping/heartbeat beží `void`/await — funkčne prejde, len pomalšie a hrozí ukončenie po odpovedi) |
| `game-api/index.ts: pingChanged` | fetch na Supabase Realtime broadcast API + DB dotaz na uuid | volanie DO miestnosti (§2.5A); pre Súboj kanál podľa kódu, pre hry podľa gameId — kód→uuid dotaz ostáva, ak sa kanál pomenuje podľa uuid; pomenovanie podľa kódu hry by dotaz ušetrilo, ale kód je kratší/hádateľnejší než uuid (kanál je neautentifikovaný — dnešná voľba uuid je bezpečnostná) |
| `game-api/index.ts: clientIp` | `cf-connecting-ip` > `sb-forwarded-for` > posledné XFF | vo Workers je `cf-connecting-ip` spoľahlivé (nastavuje ho Cloudflare), `sb-forwarded-for` vetvu odstrániť |
| rate-limity, cache, dedupe v pamäti izolátu | 1 izolát Supabase (resp. pár) | veľa izolátov/PoP — limity sú slabšie (§7) |

CORS: klient volá rovnaký origin, takže `Access-Control-Allow-Origin: *`
už netreba pre web; Windows program volá API z desktopu (nie prehliadač,
CORS sa ho netýka). Ponechanie CORS hlavičiek ničomu neškodí, zúženie je
bezpečnostné zlepšenie.

**Windows program Správa ?BLIZKO!** (mimo tohto repozitára) volá admin/
editor/dopyty akcie — predpokladá sa, že má Supabase URL `game-api`
natvrdo v kóde (z tohto repozitára sa to nedá overiť). Po presune potrebuje
novú verziu s adresou `https://blizko.win/api/game-api`, doručenú cez
manifest aktualizácií (§3.2) — teda **novú verziu programu treba vydať
ešte pred vypnutím Supabase**, inak starý program po presune admin akcie
nestiahne (aktualizáciu samotnú áno, tá ide cez manifest na blizko.win).
Rovnako fakturačný program, ak niečo volá (pravdepodobne len manifest).

---

## 7. Bundle a limity Workers free

### 7.1 Veľkosť

- Serverový bundle dnes: `game-api.bundle.mjs` **2,8 MB minifikovaný,
  769 KB gzip** (esbuild, `npm:`/`jsr:` externé). Väčšinu tvoria dátové
  banky (`_shared/data` ~2,5 MB zdroja: 70 balíčkov Súboja, otázky, slová).
- Limit veľkosti Workeru: historicky 3 MB **komprimované** (free), novšie
  dokumentácia uvádza 64 MiB — v oboch prípadoch je 769 KB gzip hlboko pod
  limitom, aj po pridaní imagescriptu (~160 KB gzip) a push knižnice
  (pár KB) a po odobratí supabase-js. **Veľkosť nie je problém.**
- Problém môže byť **startup/parse čas** 2,8 MB JS a inicializácia bánk pri
  studenom izoláte (limit startupu ~1 s; parse 2,8 MB minifikovaného kódu
  je rádovo desiatky ms, banky sú dátové literály). Overiť na preview.
  Ak by to bolelo: banky načítať lenivo podľa akcie (dynamický import
  balíčkov Súboja až pri `suboj*` akciách) — Pages Functions bundluje do
  jedného súboru, ale lazy import oddiali parse dátových modulov.
- Klientsky bundle: 1,6 MB assetov, z toho vendor-supabase 224 KB zmizne.

### 7.2 Limity free plánu a riziká pre Blizko

| Limit (free) | Hodnota | Dopad |
|---|---|---|
| Požiadavky Workers + Pages Functions | **100 000/deň** (účet, reset 00:00 UTC) | **hlavné riziko** — §2.4; po vyčerpaní API vracia chyby do polnoci UTC |
| CPU na požiadavku | **10 ms** (čakanie na fetch/D1 sa neráta) | obrázky takmer isto cez (§4.2); `getState`/`subojGetState` (parse veľkých JSON stavov, skladanie view, štatistiky) treba zmerať; JSON parse stavu Súboja s otázkami môže byť sám o sebe milisekundy |
| Subrequesty | 50 / požiadavku | `adminSendPush` 500 odberov neprejde (§5.2); sťahovanie častí inštalátora (8 fetchov) OK, po R2 1; media fetch + retry OK |
| Pamäť izolátu | 128 MB | cache plátien 6×~3 MB + audio OK |
| D1 | 5 mil. riadkov čítaných/deň, 100 tis. zapísaných/deň, 500 MB/DB | polling `getState` číta hru+hráčov+misií+… (desiatky riadkov) a zapisuje heartbeat max raz/10 s/hráč; Súboj heartbeat TV/tímov zapisuje celý `kviz_state`. Pri spomalenom pollingu (§2.4) v limite; pri dnešnom pollingu by skôr padol limit požiadaviek než D1 |
| R2 | 10 GB-mes., 1 mil. A / 10 mil. B operácií/mes. | inštalátory hlboko pod |
| Durable Objects | 100 tis. požiadaviek/deň, 13 000 GB-s/deň, len SQLite-backed | WS miestnosti s hibernáciou v limite (§2.5A) |
| Image Transformations | 5 000 unikátnych/mesiac | len ak variant §4.2/1 |
| Pages statika | neobmedzene, súbor max 25 MiB | inštalátor sa do assetov nevojde (preto R2, §3) |

Ďalšie riziká presunu:

- **Rate-limity v pamäti izolátu** (PIN failcount 12/10 min, enumerácia
  kódov, všeobecné stropy v `game-api/index.ts`, media 1200/min) budú vo
  Workers podstatne slabšie — požiadavky z jednej IP môžu obsluhovať rôzne
  izoláty/PoP, každý s vlastným počítadlom. Hádanie PIN-u a enumerácia
  kódov hier sa tým zrýchli. Náhrady: Cloudflare Rate Limiting pravidlo na
  `/api/game-api` (free plán má obmedzené možnosti), počítadlá v DO/KV
  (KV zápisy sú na free len 1 000/deň — na failcount by stačili, na
  všeobecné limity nie), alebo akceptovať a spoliehať sa na dĺžku kódov
  (6 znakov) a PIN failcount ako spomalenie. Rozhodnúť vedome, nie ticho.
- **Admin cache nastavení** (5 s v pamäti) a podobné izolátové cache:
  nekonzistentnosť medzi izolátmi je neškodná (pár sekúnd), len s tým
  počítať pri testovaní („vypol som hru a stále ide“).
- **Časové limity dlhých odpovedí:** streamovanie 84 MB inštalátora cez
  Pages Function — CPU sa pri streamovaní takmer nemíňa, wall-clock limit
  pre HTTP odpoveď prakticky nie je; z R2 to bude rýchlejšie než skladanie
  častí zo Supabase.
- **Výpadok po vyčerpaní limitu** je tvrdý (chyby do 00:00 UTC), nie
  spomalenie. Ak sa ostane na free, oplatí sa mať v programe/klientovi
  zrozumiteľnú hlášku a vedieť, že Workers Paid (5 USD/mes.) je okamžitý
  únikový východ bez zmeny kódu.

---

## 8. Presný zoznam krokov v Cloudflare dashboarde

Cloudflare connector nie je pripojený, takže toto musí urobiť človek
(Daniel, prípadne Pivko cez prehliadač s jeho prihlásením). Poradie je
navrhnuté tak, aby sa dalo testovať na preview pred prepnutím produkcie.
Názvy bindingov sú návrh — musia sedieť s kódom, ktorý sa nasadí.

### 8.1 D1 databáza

1. Dashboard → **Storage & databases → D1 SQL Database → Create database**.
2. Názov napr. `blizko` (location hint: Western Europe, ak ponúkne).
3. Schému a dáta naplniť podľa DB migračného plánu (mimo tejto mapy) —
   cez D1 **Console** záložku (SQL) alebo wrangler z počítača.
4. Pages projekt → **Settings → Bindings → Add → D1 database**:
   Variable name `DB`, vybrať databázu `blizko`. Pridať pre **Production**
   aj **Preview** (preview môže mieriť na samostatnú testovaciu DB, ak sa
   vytvorí druhá; inak zdieľa produkčnú — pozor pri testovaní).

### 8.2 Secrets a premenné (Pages projekt → Settings → Variables and Secrets)

Pridať ako **Secret** (šifrované), pre Production aj Preview zvlášť
(hodnoty pre preview môžu byť testovacie PIN-y):

- [ ] `MAINTENANCE_PIN` — Danielov PIN údržby/adminu
- [ ] `PRIPAD_PIN` — PIN Prípadu večera
- [ ] `SUBOJ_DEFAULT_PIN` — moderátorský PIN Súboja
- [ ] `MAINTENANCE_SIGNING_SECRET` — nový náhodný dlhý reťazec
- [ ] `PRIPAD_SIGNING_SECRET` — nový náhodný dlhý reťazec
- [ ] `SCHODY_DAILY_SECRET` — nový náhodný dlhý reťazec
- [ ] `VAPID_PUBLIC_KEY` — z existujúceho páru (rovnaký ako v `src/lib/push.ts`)
- [ ] `VAPID_PRIVATE_KEY` — z existujúceho páru (ak sa nedá získať, nový pár + zmena klienta, §1.2)
- [ ] `VAPID_SUBJECT` — voliteľné, default je v kóde
- [ ] `MEDIA_BASE_URL` — obyčajná premenná (nie secret):
      `https://blizko.win/api/game-api`

**Nenastavovať:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
`SUPABASE_SECRET_KEYS`, `VITE_SUPABASE_*`.

Po pridaní/zmene premenných treba **znova nasadiť** (retry deployment),
aby sa prejavili.

### 8.3 R2 (inštalátory, §3.3)

1. Dashboard → **R2 Object Storage** → ak nie je aktivované, aktivovať
   (**vyžaduje platobnú metódu**, aj pre free využívanie).
2. **Create bucket** `sprava` (location: Europe, ak ponúkne).
3. Nahrať inštalátory (celé `.exe` pre aktuálnu verziu Správy aj
   fakturačný program; staré verzie netreba, manifest ukazuje len na
   najnovšiu).
4. Pages projekt → **Settings → Bindings → Add → R2 bucket**:
   Variable name `SPRAVA_BUCKET`, bucket `sprava` (Production + Preview).
5. Verejnú R2 doménu netreba zapínať, ak sťahovanie pôjde cez Pages
   Function binding (odporúčané — ostáva token na upload a jednotná URL).

### 8.4 Durable Objects (realtime, §2.5A) — čiastočne mimo dashboardu

1. DO trieda sa **nedá vytvoriť v dashboarde** — samostatný Worker
   s triedou miestnosti sa nasadí cez wrangler z počítača (SQLite-backed
   trieda, `new_sqlite_classes` migrácia v konfigurácii Workera).
2. Potom Pages projekt → **Settings → Bindings → Add → Durable Object
   namespace**: Variable name napr. `ROOMS`, vybrať nasadený Worker a jeho
   triedu.
3. Bez kroku 1 sa binding nedá pridať — toto je vec, ktorá „len cez
   dashboard“ nejde.

### 8.5 Voliteľné podľa zvolených variantov

- **Image Transformations** (ak variant §4.2/1): Dashboard → **Images →
  Transformations** → zóna `blizko.win` → Enable; v Sources povoliť
  externé zdroje (Wikimedia domény).
- **Workers Paid** (ak sa rozhodne preň): Dashboard → **Workers & Pages →
  Plans** → upgrade (5 USD/mes., platobná metóda). Ruší prakticky limity
  požiadaviek aj CPU.
- **Rate Limiting pravidlo** na `/api/game-api` (ak sa posilní ochrana
  PIN-ov, §7): zóna `blizko.win` → **Security → WAF → Rate limiting rules**
  (free plán: obmedzený počet pravidiel a možností).

### 8.6 Čo bez dashboardu (resp. bez Danielovho účtu) nejde

- Vytvorenie D1 databázy a jej bindingu na Pages projekt.
- Zadanie secretov (hodnoty pozná len Daniel; zo Supabase sa prečítať
  nedajú).
- Aktivácia R2 a vytvorenie bucketu + bindingu (platobná metóda).
- Binding Durable Object namespace na Pages (samotná trieda sa nasadzuje
  wranglerom, ale binding a účet sú dashboardové).
- Zapnutie Image Transformations pre zónu, upgrade na Workers Paid,
  WAF/rate-limit pravidlá.
- Vypnutie/zmazanie Supabase projektu na konci (a predtým stiahnutie
  častí inštalátorov z bucketu `sprava`, ak sa neprenášajú celé `.exe`
  odinakiaľ).

Naopak, bez dashboardu ide (kód + wrangler/git): Pages Functions kód,
DO Worker, klient, manifesty, upload inštalátorov cez nový endpoint.

---

## 9. Odporúčané poradie presunu (stručne)

1. Dashboard: D1 + binding, secrets (§8.1–8.2). Rozhodnúť free vs. Paid
   a realtime variant (§2.5) — od toho závisí kód.
2. Kód: `/api/game-api` Pages Function (D1 vrstva zvlášť), klient na
   `fetch`, push cez WebCrypto + `claimMission`, médiá (zmerať CPU).
3. Realtime: DO Worker + WS klient + spomalenie pollingu pri živom WS.
4. R2 + manifesty na nové URL; nová verzia Windows programu s novou API
   adresou vydať cez starý manifest ešte pred vypnutím Supabase.
5. Test na preview (vrátane Čmáranice ťahov, Súboj večera na 17
   obrazovkách, dlaždíc Čo je to?, pushu, aktualizácie programu).
6. Produkcia: odstrániť `MIGRATION_MAINTENANCE`, sledovať spotrebu
   požiadaviek/CPU v dashboarde (Workers & Pages → Metrics).
7. Až po pár dňoch prevádzky: vypnúť Supabase (Edge Functions, webhook,
   Storage bucket, projekt).
