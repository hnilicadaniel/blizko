# Blizko — špecifikácia správania pre prestavbu na samostatný projekt

> Zdroj pravdy: existujúci web artifact Blizko (slug `blizko`, `~/workspace/ts-spaces/blizko/`),
> zdrojový kód servera (`server/src/actions.ts`, `server/src/schema.ts`) a klienta
> (`client/src/App.tsx`, `client/src/sounds.ts`, `client/src/api.ts`).
> Táto špecifikácia popisuje **správanie** (čo hra robí), nie implementáciu v Muse —
> pri prestavbe sa môže zmeniť technológia, ale správanie musí zostať rovnaké,
> pokiaľ nie je výslovne uvedené inak.

---

## 1. Prehľad hry

**Blizko** je tajná párty hra pre partiu pri jednom stole (ideálne v krčme).
Každý hráč dostane **tajnú úlohu na iného hráča** (napr. dostať ho k tomu, aby
povedal slovo „sneh“, alebo si s ním zahrať kameň–papier–nožnice). Úlohu plní
nenápadne počas večera. Keď sa mu podarí, nahlási to v appke a **cieľ to musí
na svojom telefóne potvrdiť** (alebo odmietnuť). Potvrdenie = 1 bod pre lovca
a nová úloha. Kto má na konci najviac bodov, vyhráva večer.

- Žiadne účty ani heslá — stačí telefón s internetom a 4-písmenový kód hry.
- Hra prebieha v reálnom čase na viacerých telefónoch naraz; stav sa
  synchronizuje cez server (v súčasnej implementácii polling `getState`
  každé 3 s; pri prestavbe je povolené nahradiť real-time kanálom, napr.
  WebSocket/SSE, bez zmeny správania).
- Jazyk UI aj všetkých textov: **slovenčina**.
- Hra je na celý večer, nejde v nej o čas (okrem voliteľnej časomiery).

---

## 2. Súčasný technologický základ (na nahradenie)

| Vrstva | Súčasnosť | Poznámka k prestavbe |
|---|---|---|
| Klient | React + TypeScript, TanStack Query | Akákoľvek SPA; zachovať obrazovky a toky |
| Server | Serverové akcie (`defineAction`, zod validácia) | Nahradiť vlastným API (REST / RPC); zoznam akcií v kap. 6 |
| Databáza | SQLite cez Drizzle ORM (`app.db`) | Akákoľvek relačná DB; dátový model v kap. 5 |
| Zvuky | Syntetizované Web Audio API, žiadne audio súbory | Zachovať (kap. 10) alebo nahradiť ekvivalentnými samplami |
| QR kód | Knižnica `qrcode` (generovanie data-URL) | Akákoľvek QR knižnica |
| Lokálne dáta | `localStorage` v prehliadači | Zachovať kľúče a formát, ak je to možné (kap. 12) |

---

## 3. Stavový diagram

### 3.1 Stavy hry (`games.status`)

```
            createGame
   ┌─────────────────────┐
   │        lobby        │◄───────────────┐
   └────────┬────────────┘                │
            │ startGame (host, ≥ 2 hráči) │
            ▼                             │ rematch (host, len z finished)
   ┌─────────────────────┐                │
   │       playing       │────────────────┘
   └────────┬────────────┘
            │ endGame (host) / vypršanie časomiery /
            │ odchod hráčov pod 2 (počas hry)
            ▼
   ┌─────────────────────┐
   │      finished       │
   └─────────────────────┘
```

- **lobby** — hra vytvorená, hráči sa pripájajú kódom. Úlohy sa ešte nerozdávajú.
- **playing** — rozdali sa tajné úlohy, beží hra (prípadne časomiera).
- **finished** — hra skončená, odhalia sa výsledky a celá história večera.
  Z `finished` sa dá ísť len do novej hry cez **rematch** (rovnaká partia,
  rovnaký kód, `round + 1`).
- Ak počas hry klesne počet hráčov pod 2 (odchod/kick), hra sa **automaticky
  ukončí** (`finished`).
- Ak odídu všetci hráči, **hra sa úplne vymaže** z databázy (vrátane
  `dealt_templates` a `custom_words`).

### 3.2 Stavy misie (`missions.status`)

```
  deal (štart / nová úloha)
        │
        ▼
   ┌────────┐  claimMission   ┌─────────┐
   │ active │ ──────────────► │ pending │
   └────────┘                 └────┬────┘
        ▲                         │ respondClaim / simulateBotResponse
        │                         ├─ odmietnutie ──► active (lovec hrá ďalej s tou istou úlohou)
        │                         └─ potvrdenie ───► done (+1 bod lovec, nová úloha)
        │
        │ withdrawClaim (lovec stiahne žiadosť)
        └─────────────────────────┘
  giveUpMission (z active AJ z pending):
        active/pending ──► given_up (+1 bod cieľ, nová úloha pre lovca)
```

- Každý hráč má v danom momente **maximálne jednu** aktívnu/čakajúcu misiu.
- `done` a `given_up` sú koncové stavy; misia sa už nemení.
- `completedAt` sa nastavuje pri `done` aj `given_up`.

### 3.3 Prechody pri časomiere

- Časomiera beží od `startedAt`. Keď `now >= startedAt + dĺžka`, hra sa
  ukončí sama (**lazy exspirácia** — pozri kap. 9.3).
- Exspirácia sa vyhodnocuje pri každom volaní `getState` a takmer všetkých
  akcií (okrem `addReaction`), takže hra sa ukončí aj bez toho, aby niekto
  niečo stlačil — najneskôr pri najbližšom pollingu ktoréhokoľvek hráča.

---

## 4. Pravidlá hry (stručne)

1. **Rozdanie:** pri štarte sa hráči zamiešajú do kruhu (ring); každý loví
   ďalšieho v kruhu. Vo dvojici lovia jeden druhého.
2. **Tajnosť:** svoju misiu vidí len lovec na svojom telefóne. Cieľ ju uvidí
   až vo chvíli, keď má potvrdiť nahlásenie. Nikto iný ju nevidí nikdy.
3. **Nahlásenie:** lovec ťukne „Podarilo sa mi to!“ → misia je `pending`,
   cieľ dostane žiadosť o potvrdenie.
4. **Potvrdenie:** cieľ potvrdí (pravda) alebo odmietne (nestalo sa).
   Potvrdenie = **+1 bod lovec** a lovec dostane hneď novú misiu na
   náhodného iného hráča. Odmietnutie = lovec hrá ďalej s tou istou misiou.
5. **Stiahnutie žiadosti:** lovec môže čakajúcu žiadosť zrušiť (misia späť
   na `active`).
6. **Vzdanie sa:** lovec sa môže vzdať aktívnej AJ čakajúcej misie.
   **Cieľ dostane 1 bod** a lovec dostane novú misiu. Vzdanie sa je
   dvojkrokové (potvrdenie „Naozaj sa vzdávaš?“).
7. **Výmena úlohy 1× za večer:** lovec si môže vymeniť aktívnu úlohu
   zadarmo — stará misia sa označí `swapped`, cieľ nedostane bod a lovec
   dostane novú misiu. Po výmene tlačidlo zmizne; druhá výmena v tej
   istej hre nie je možná (chyba „Úlohu si už raz vymenil.").
8. **Nová misia po splnení/vzdaní/výmene** je vždy proti **náhodnému inému hráčovi**
   (nie sebe samému; cieľ sa môže opakovať).
9. **Koniec:** hostiteľ ukončí hru, alebo vyprší časomiera. Vyhráva hráč
   s najviac bodmi v danom kole; pri remíze nasleduje rozstrel (kap. 8.5).
10. **Rematch:** nová hra s tou istou partiou a kódom; skóre kola sa
   resetuje na 0, história večera zostáva.
11. **Žiadne slovo sa za celý večer nezopakuje** — ani v odvetách (kap. 7.4).

---

## 5. Dátový model

### 5.1 `games` — jedna hra (večer)

| Stĺpec | Typ | Poznámka |
|---|---|---|
| `id` | integer, PK, autoincrement | |
| `code` | text, UNIQUE | 4 znaky, pozri kap. 11.1 |
| `status` | enum `lobby` / `playing` / `finished` | default `lobby` |
| `durationMinutes` | integer, nullable | minútová dĺžka (legacy; `null` = bez limitu) |
| `durationSeconds` | integer, nullable | presná dĺžka v sekundách; **autoritativna** |
| `round` | integer, default 1 | kolo večera: 1 = prvá hra, +1 pri každom rematchi |
| `startedAt` | timestamp (ms), nullable | čas štartu kola; resetuje sa pri rematchi |
| `createdAt` | timestamp (ms) | |
| `tiebreak_state` | jsonb, nullable | stav rozstrelu pri remíze (kap. 8.6); migrácia 0009; null = žiadny rozstrel |

### 5.2 `players` — jeden hráč v hre

| Stĺpec | Typ | Poznámka |
|---|---|---|
| `id` | integer, PK, autoincrement | |
| `gameId` | integer, FK → games.id | |
| `name` | text | min. 2, max. 20 znakov; v rámci hry jedinečné (case-insensitive) |
| `token` | text, UNIQUE | tajný token zariadenia; **autentifikácia hráča**, uložený v `localStorage` |
| `isHost` | boolean, default false | práve jeden hostiteľ v hre |
| `isBot` | boolean, default false | testovací hráč bez telefónu (kap. 13) |
| `score` | integer, default 0 | body **aktuálneho kola**; pri rematchi sa resetuje na 0 |
| `createdAt` | timestamp (ms) | |

- `score` je **denormalizované** skóre kola (inkrementuje sa pri potvrdení
  a pri vzdaní sa protivníka). Kumulatívne body večera sa počítajú z misií
  (pozri kap. 8.2) — `score` po rematchi už neodráža predchádzajúce kolá.
- Poradie hráčov (kde záleží): podľa `id` vzostupne = poradie pripojenia.

### 5.3 `missions` — jedna rozdaná tajná úloha

| Stĺpec | Typ | Poznámka |
|---|---|---|
| `id` | integer, PK, autoincrement | |
| `gameId` | integer, FK → games.id | |
| `hunterId` | integer, FK → players.id | lovec |
| `targetId` | integer, FK → players.id | cieľ |
| `text` | text | hotový text úlohy s dosadeným menom cieľa |
| `status` | enum `active` / `pending` / `done` / `given_up` | default `active` |
| `round` | integer, default 1 | kolo večera, v ktorom bola úloha rozdaná |
| `createdAt` | timestamp (ms) | |
| `completedAt` | timestamp (ms), nullable | čas dokončenia / vzdania sa |

- `text` obsahuje meno cieľa už dosadené (placeholder `{target}` sa
  nahrádza pri rozdaní). Šablóna sa spätne neodvodzuje z textu okrem
  extrakcie pasce slova (kap. 7.3).
- Históriu misií **nemažú** ani rematch, ani odchod bežného hráča mimo
  jeho vlastných misií (pozri kap. 11.4).

### 5.4 `customWords` — vlastné slová partie

| Stĺpec | Typ | Poznámka |
|---|---|---|
| `id` | integer, PK, autoincrement | |
| `gameId` | integer, FK → games.id | |
| `word` | text | slovo pridané partiou (2–24 znakov) |
| `addedById` | integer, FK → players.id | kto slovo pridal |
| `createdAt` | timestamp (ms) | |

- Max. **50 vlastných slov na hru** (večer).
- Pri odchode hráča sa mažú ním pridané slová.

### 5.5 `dealtTemplates` — ochrana proti opakovaniu slov

| Stĺpec | Typ | Poznámka |
|---|---|---|
| `id` | integer, PK, autoincrement | |
| `gameId` | integer, FK → games.id | |
| `templateKey` | text | kľúč šablóny (pozri nižšie) |
| `createdAt` | timestamp (ms) | |

- Kľúč: `w:<malé písmená pasce slova>` pre slovné pasce,
  `a:<celý text šablóny>` pre akčné pasce.
- Viaže sa na **hru (večer), nie na kolo** — preto sa slovo neopakuje ani
  v odvetách.
- Ak sa vyčerpá celá knižnica, tabuľka sa pre danú hru **vymaže** a pool
  sa začne odznova (kap. 7.4).

### 5.6 `reactions` — emoji reakcie na záznamy vo feede

| Stĺpec | Typ | Poznámka |
|---|---|---|
| `id` | integer, PK, autoincrement | |
| `gameId` | integer, FK → games.id | |
| `missionId` | integer, FK → missions.id | záznam vo feede (`done` / `given_up`) |
| `playerId` | integer, FK → players.id | kto reagoval |
| `emoji` | text | jedno z 10 povolených emoji (kap. 8.3) |
| `createdAt` | timestamp (ms) | |

- **Jeden hráč = najviac jedna reakcia na jeden záznam** (nie je to
  databázový unique kľúč, vynucuje to logika akcie `addReaction`:
  najprv sa vymažú všetky doterajšie reakcie hráča na daný záznam).

### 5.8 `push_subscriptions` — odber push upozornení na nárok (kap. 18)

| Stĺpec | Typ / poznámka |
|---|---|
| `id` | `uuid` PK, `gen_random_uuid()` |
| `game_id` | `uuid` FK → `games(id)` `on delete cascade` |
| `player_id` | `uuid` FK → `players(id)` `on delete cascade` |
| `endpoint` | `text` — push endpoint prehliadača (citlivé, nikdy nelogovať) |
| `p256dh` | `text` (base64url) — kľúč odberu (citlivé, nikdy nelogovať) |
| `auth` | `text` (base64url) — kľúč odberu (citlivé, nikdy nelogovať) |
| `created_at` | `timestamptz`, default `now()` |

Jeden odber na hráča v jednej hre: `unique (game_id, player_id)`. RLS „anon all"
+ GRANTy ako pri ostatných tabuľkách. Odber sa ukladá pri zapnutí upozornení
v appke (`src/lib/push.ts`); záznam v DB sa sám vymaže s hrou/hráčom
(cascade), ale odber v telefóne prežije odchod z hry a prenesie sa do
ďalšej hry (`ensurePushRow`, prípadne tiché obnovenie pri `granted`).
Do Realtime publikácie sa nepridáva.

### 5.9 Klientske lokálne dáta (`localStorage`)

| Kľúč | Obsah |
|---|---|
| `blizko.session.v1` | `{ code: string, token: string }` — aktuálna session; po odchode z hry sa maže |
| `blizko.archive.v1` | pole `ArchiveEntry` (max. 20, najnovšie prvé) — lokálny archív večerov (kap. 12) |
| `blizko.sound.v1` | `"on"` / `"off"` — prepínač zvukov; default zapnuté (absencia kľúča = zapnuté) |
| `blizko-last-name` | meno z poslednej hry — predvyplní sa vo formulároch „Nová hra" aj „Pripojiť sa" |
| `blizko-install-card-dismissed` | `"1"` — karta „Pridať na plochu" bola zavretá, už sa nezobrazuje |

`ArchiveEntry`: `{ id, code, at (ISO), round, winners: string[], players: [{ name, score, totalPoints }] }`.
`id` = `${code}:${round}:${hráčId}.${score}.${totalPoints},…` (deduplikácia
opakovaného uloženia pri pollingu).

---

## 6. Zoznam akcií (API)

Všetky akcie prijímajú `code` (4 znaky, case-insensitive — normalizuje sa
na veľké písmená) a väčšina aj `token` (tajný token hráča). Chyby sú
v slovenčine, vo forme textovej správy (presné znenia v kap. 14).

| # | Akcia | Vstup | Výstup | Kto / kedy |
|---|---|---|---|---|
| 1 | `createGame` | `name` (2–20), `durationMinutes?` (int 5–480, nullable), `durationSeconds?` (int 10–28800, nullable) | `{ code, token, playerId }` | ktokoľvek; vytvorí hru v `lobby`, volajúci je hostiteľ |
| 2 | `joinGame` | `code`, `name` (2–20) | `{ code, token, playerId }` | len v `lobby`; meno jedinečné; max. 10 hráčov |
| 3 | `addTestPlayers` | `code`, `token` | `{ ok: true }` | len hostiteľ, len `lobby`; doplní stôl na 2 hráčov botmi |
| 4 | `getState` | `code`, `token` | `StateResponse` (kap. 6.1) | prihlásený hráč; volá sa pollingom každé 3 s |
| 5 | `startGame` | `code`, `token` | `{ ok: true }` | len hostiteľ, len `lobby`, min. 2 hráči; rozdá ring, `startedAt = now`, status `playing` |
| 6 | `claimMission` | `code`, `token` | `{ ok: true }` | len `playing`; vlastná `active` misia → `pending` |
| 7 | `withdrawClaim` | `code`, `token` | `{ ok: true }` | len `playing`; vlastná `pending` misia → `active` |
| 8 | `giveUpMission` | `code`, `token` | `{ ok: true }` | len `playing`; vlastná `active`/`pending` misia → `given_up`, cieľ +1 bod, nová misia |
| 9 | `respondClaim` | `code`, `token`, `missionId`, `confirm: boolean` | `{ ok: true }` | len `playing`; len cieľ `pending` misie |
| 10 | `simulateBotResponse` | `code`, `token`, `missionId`, `confirm` | `{ ok: true }` | len hostiteľ, len `playing`; odpoveď za bota-cieľa `pending` misie |
| 11 | `simulateBotClaim` | `code`, `token` | `{ ok: true }` | len hostiteľ, len `playing`; bot loviaci hostiteľa „nachytá“ hostiteľa (jeho `active` misia → `pending`) |
| 12 | `simulateBotVsBot` | `code`, `token`, `missionId` | `{ ok: true }` | len hostiteľ, len `playing`; `active` misia bot→bot sa odohrá ako potvrdená |
| 13 | `addReaction` | `code`, `token`, `missionId`, `emoji` (enum 10 emoji) | `{ ok: true }` | prihlásený hráč; len na `done`/`given_up` misiu; 1 reakcia na hráča a záznam (kap. 8.3) |
| 14 | `endGame` | `code`, `token` | `{ ok: true }` | len hostiteľ, len `playing` → `finished`; pri remíze spustí rozstrel (kap. 8.6) |
| 15 | `chooseTiebreak` | `code`, `token`, `kind` (`tictactoe` \| `quiz`) | `{ ok: true }` | len hostiteľ, len `finished` + fáza `choose` |
| 16 | `playTicTacToe` | `code`, `token`, `cell` (0–8) | `{ ok: true }` | len duelant, len keď je na rade, len voľné políčko |
| 17 | `nextTicTacToeRound` | `code`, `token` | `{ ok: true }` | len duelant alebo hostiteľ, len po dohranom kole |
| 18 | `answerQuiz` | `code`, `token`, `choice` (0–3) | `{ ok: true }` | len remizujúci hráč, jeden pokus na otázku, len do vypršania 20 s |
| 15 | `rematch` | `code`, `token` | `{ ok: true }` | len hostiteľ, len `finished`, min. 2 hráči; skóre na 0, `round + 1`, `startedAt = now`, nový ring |
| 16 | `leaveGame` | `code`, `token` | `{ ok: true }` | prihlásený hráč, kedykoľvek; trvalé odstránenie z hry |
| 17 | `kickPlayer` | `code`, `token`, `playerId` | `{ ok: true }` | len hostiteľ; nie seba samého; trvalé odstránenie iného hráča |
| 18 | `rejoinGame` | `code`, `name` (1–20) | `{ code, token, playerId }` | ktokoľvek; návrat podľa mena, v akejkoľvek fáze; botov nie |
| 19 | `addCustomWord` | `code`, `token`, `word` (2–24, regex `^[\p{L}][\p{L}\s'-]*$`) | `{ ok: true }` | prihlásený hráč; v `lobby` aj `playing`, nie vo `finished` |

Po každej mutačnej akcii klient invaliduje `getState` (okamžitý refresh
namiesto čakania na polling).

### 6.1 `getState` — odpoveď (`StateResponse`)

Vráti **len to, čo volajúci hráč smie vidieť** (tajnosť je serverová,
nie len skrytie v UI):

```ts
{
  status: "lobby" | "playing" | "finished",
  durationMinutes: number | null,
  durationSeconds: number | null,   // zrkadlené z minút, ak sekundy nie sú
  endsAt: string | null,            // ISO čas konca časomiery, alebo null
  round: number,                    // aktuálne kolo večera
  me: { id, name, isHost, score },  // score = body aktuálneho kola
  players: [{                       // zoradení: score ↓, catches ↓, id ↑
    id, name, score, isHost, isBot, isMe,
    catches, caught, giveUps,       // štatistiky AKTUÁLNEHO kola
    totalPoints, totalCatches, totalCaught, totalGiveUps, // kumulatívne za večer
  }],
  customWords: [{ id, word, addedByName, mine }],
  myMission: null | {               // len v stave playing; len VLASTNÁ misia
    id, targetName, targetIsBot, text,
    status: "active" | "pending",
    difficulty: "lahka" | "stredna" | "tazka" | null,
    isCustom: boolean,              // je pasca slovo z vlastných slov partie?
  },
  canSwap: boolean,                 // výmena úlohy 1× za večer (len active misia, bez predošlej swapped)
  incoming: [{ missionId, text }],  // pending žiadosti, kde som cieľ (anonymné — bez mena lovca)
  test: null | {                    // len pre hostiteľa, ak sú v hre boti, len počas playing
    botPending: [{ missionId, hunterName, targetName, text }],
    botHuntingMeName: string | null,
    botVsBotMissionId: number | null,
  },
  feed: [{                          // potvrdené/vzdané misie
    id, hunterName, targetName, text, at (ISO),
    kind: "catch" | "giveup",
    round: number,
    reactions: [{ emoji, count, mine, names: string[] }], // všetkých 10 emoji, aj s count 0
  }],
}
```

- **Feed počas hry:** len aktuálne kolo, najviac **8 najnovších** záznamov.
- **Feed po skončení:** celý večer (všetky kolá), najviac **200** záznamov.
  Zoradenie: podľa `completedAt` zostupne.
- `myMission`: hľadá sa medzi vlastnými misiami (max. 10 najnovších) prvá
  s `active` alebo `pending`. Ak žiadna, `null` (UI zobrazí „Tvoja úloha
  sa práve rozdáva…“).
- `incoming`: všetky `pending` misie, kde je volajúci cieľom, vzostupne
  podľa `id`.
- `players[].score` je skóre aktuálneho kola; kumulatívne body večera sú
  v `totalPoints` (počítané z misií všetkých kôl, kap. 8.2).
- Volanie `getState` najprv vykoná exspiráciu časomiery (kap. 9.3).

### 6.2 Spoločné pravidlá akcií

- Neexistujúca hra (kód) → chyba `Hra s týmto kódom neexistuje.`
- Neplatný / cudzí token → chyba `Tento telefón v hre nie je prihlásený.`
- Akcia mimo povoleného stavu → chyba podľa tabuľky (kap. 14).
- `loadGame` normalizuje kód na veľké písmená (pripojenie funguje aj
  s malými písmenami).

---

## 7. Tajné úlohy a ich rozdávanie

### 7.1 Knižnica úloh

- **1500 slovných pascí** (word traps): šablóna
  `Dostaň hráča {target} do situácie, v ktorej povie slovo „X“. <rada ako na to>.`
  Prvých ~200 má ručne písané rady, zvyšok generické rady z malého súboru
  variantov. Všetky sú genderovo neutrálne (`musí` + infinitív).
- **150 akčných pascí** (action traps): šablóna
  `Hráč {target} <musí urobiť niečo>…` (napr. zahrať si kameň–papier–nožnice,
  ťuknúť si pohárom, zaspievať kúsok piesne).
- Spolu **1650 šablón** v serverovej knižnici. Pri prestavbe sa knižnica
  prenesie ako dátový súbor (nie je súčasťou tejto špecifikácie; zdroj:
  pole `MISSIONS` v `server/src/actions.ts`).
- `{target}` sa pri rozdaní nahradí **menom cieľa**.

### 7.2 Rozdanie na štarte (ring)

- Hráči sa zamiešajú (Fisher–Yates shuffle).
- Hráč `i` loví hráča `(i+1) mod n`. Každý je lovcom práve jedného
  a cieľom práve jedného hráča. Vo dvojici lovia jeden druhého.
- Každý dostane jednu misiu vybranú podľa kap. 7.4.

### 7.3 Obtiažnosť

- Len pre **slovné pasce**; určuje sa z dĺžky pasce slova (počet znakov):
  - `≤ 5` → `lahka` (Ľahká)
  - `6–8` → `stredna` (Stredná)
  - `> 8` → `tazka` (Ťažká)
- Akčné pasce majú `difficulty: null` (žiadny odznak).
- Pasce slovo sa z textu extrahuje regexom na `povie slovo „…“`.

### 7.4 Výber šablóny a zákaz opakovania

Poradie pri výbere novej misie:

1. **Vlastné slová partie** — náhodné nepoužité vlastné slovo (ak nejaké
   je). Vlastné slovo sa rozdáva ako slovná pasca so šablónou:
   `Dostaň hráča {target} do situácie, v ktorej povie slovo „X“. Toto slovo si pridala vaša partia — naveď rozhovor tak, aby padlo samo od seba.`
2. **Knižnica** — náhodná šablóna, ktorá **ešte nebola rozdaná v tejto hre**.
3. **Vyčerpanie:** ak už boli rozdané všetky šablóny, `dealt_templates`
   sa pre hru vymaže a pool sa začne odznova.

- Kontrola prebieha cez `dealt_templates` (kap. 5.5); kľúč je pasca slovo
  (malé písmená) pre slovné pasce a celý text šablóny pre akčné.
- Keďže `dealt_templates` sa viaže na hru (nie kolo) a rematch hru
  nemaže, **žiadne slovo sa nezopakuje počas celého večera vrátane odviet**.
- Každé rozdané slovo sa okamžite zapíše do `dealt_templates`.

### 7.5 Nová misia po splnení / vzdaní / odchode

- Po potvrdení (`done`) alebo vzdaní sa (`given_up`) dostane lovec hneď
  novú misiu proti **náhodnému inému hráčovi** (výber z ostatných hráčov,
  cieľ sa môže opakovať).
- Po odchode/kicku hráča dostanú lovci, ktorí ho lovili (s `active` alebo
  `pending` misiou), novú misiu proti náhodnému zostávajúcemu hráčovi.
- Nová misia sa rozdáva aj vtedy, keď je cieľom bot.

### 7.6 Vlastné slová partie

- Pridať môže **ktokoľvek pri stole**, v `lobby` aj počas `playing`,
  nie po skončení hry (`finished` → chyba).
- Validácia: 2–24 znakov; povolené len písmená (vrátane diakritiky),
  medzery, apostrof a spojovník: regex `^[\p{L}][\p{L}\s'-]*$`.
  Viacnásobné medzery sa zlúčia na jednu.
- Duplicita (case-insensitive) voči **knižnici** → chyba
  `Toto slovo už v knižnici úloh je — vyber iné.`
- Duplicita voči **inému vlastnému slovu** v hre → chyba
  `Toto slovo už vaša partia pridala.`
- Limit **50 vlastných slov na hru** → chyba
  `Vaša partia už pridala 50 vlastných slov — to na večer stačí.`
- Zoznam vlastných slov vidia **všetci hráči** (vrátane mena toho, kto
  slovo pridal, a príznaku `mine`), ale nikto nevie, kto bude koho na
  ktoré slovo loviť.
- V `myMission` je príznak `isCustom`, ak je pasca slovo vlastné slovo
  partie (UI zobrazí odznak „Vlastné slovo partie“).

---

## 8. Potvrdzovanie, bodovanie, rebríček, reakcie

### 8.1 Bodovanie — prehľad

| Udalosť | Body |
|---|---|
| Cieľ **potvrdí** nahlásenie | **+1 lovec** |
| Cieľ **odmietne** nahlásenie | 0 (lovec hrá ďalej s tou istou úlohou) |
| Lovec sa **vzdá** úlohy | **+1 cieľ** (lovec 0) |
| Lovec stiahne žiadosť | 0 |

- Body sa pripisujú do `players.score` (skóre aktuálneho kola) aj do
  kumulatívnych štatistík počítaných z misií.
- Remíza na prvom mieste (2+ hráčov s rovnakým najvyšším skóre > 0) spúšťa
  rozstrel (kap. 8.5) — víťaza večera určí minihra, nie spoločné víťazstvo.

### 8.2 Štatistiky hráča (v `getState`)

Z misií so stavom `done` / `given_up`:

- **Aktuálne kolo** (`catches`, `caught`, `giveUps`): len misie s
  `round = aktuálne kolo`.
  - `catches` = počet `done` misií, kde je hráč lovcom.
  - `caught` = počet `done` misií, kde je hráč cieľom.
  - `giveUps` = počet `given_up` misií, kde je hráč lovcom.
- **Celý večer** (`totalPoints`, `totalCatches`, `totalCaught`,
  `totalGiveUps`): všetky kolá.
  - `totalPoints` = `done` ako lovec (+1) + `given_up` ako cieľ (+1).
  - `totalCatches` / `totalCaught` / `totalGiveUps` analogicky k vyššie.

### 8.3 Rebríček večera (Scoreboard)

- **Počas hry:** poradie podľa `score` (kolo) ↓, potom `catches` ↓,
  potom `id` ↑. Zobrazuje sa: poradie (1.–3. miesto zvýraznené),
  meno, počet nachytaní (`catches`), koľkokrát bol nachytaný (`caught`),
  koľkokrát sa vzdal (`giveUps`, len ak > 0), body. Aktuálny hráč je
  zvýraznený, vedúci hráč(i) s `score > 0` majú korunku.
- **Po skončení:** rovnaký rebríček pre dané kolo (`detailed`), plus —
  ak `round > 1` — druhý rebríček **„Celkové poradie večera“** podľa
  `totalPoints` ↓, `totalCatches` ↓, `id` ↑.
- **Tituly večera** (len v detailnom zobrazení po skončení a len ak
  je hodnota > 0): *Najlepší lovec* (najviac `catches`),
  *Najčastejšie nachytaný* (najviac `caught`), *Najviac vzdaní*
  (najviac `giveUps`). Pri rovnosti vyhráva prvý v poradí triedenia.
- **Víťaz kola:** hráč(i) s najvyšším `score` v kole, ak `score > 0`.
  UI texty: 0 víťazov → „Nikto nikoho nenachytal“; 1 → „Večer vyhráva X!“;
  viac → rozstrel (kap. 8.5); po jeho rozhodnutí → „Večer vyhráva X!“
  + detail rozstrelu.

### 8.4 Feed „Už sa stalo pri stole“ / „Ako to celé bolo“

- Každá `done` misia = záznam „**X nachytal hráča Y**“; každá
  `given_up` misia = záznam „**X sa vzdal úlohy na hráča Y — Y získava
  1 bod**“. `swapped` misie sa vo feede neobjavujú vôbec.
- Zobrazuje sa čas dokončenia (`HH:MM`, `sk-SK`) a pri
  viac-kolových večeroch aj číslo kola („Kolo N“). Text úlohy je
  predvolene zbalený — pod každým záznamom je tlačidlo
  `Zobraziť úlohu` / `Skryť úlohu` (stav rozbalenia je lokálny,
  pre každú položku zvlášť).
- Po skončení hry feed odhaľuje **všetky** úlohy večera — „kto koho celý
  večer lovil“ (texty tiež zbalené, na jedno ťuknutie).

### 8.5 Reakcie na nachytanie

- **10 emoji:** 😂 🤣 🔥 👏 🎉 😲 ❤️ 👍 🙈 🍺 (konštanta
  `REACTION_EMOJIS`, v tomto poradí).
- Každý hráč má na **jeden záznam vo feede najviac jednu reakciu**:
  - ťuknutie na iné emoji = **výmena** reakcie,
  - ťuknutie na to isté emoji = **zrušenie** reakcie,
  - ťuknutie na emoji bez reakcie = pridanie.
- Reagovať sa dá len na `done` / `given_up` misiu; inak chyba
  `Na toto nachytanie sa už nedá reagovať.`
- Reakcie sa dajú pridávať aj **po skončení hry**.
- UI zobrazuje pri každom emoji počet reakcií, zvýraznenie vlastnej
  reakcie a mená reagujúcich (tooltip + textový súhrn pod lištou).
- Reakcie sa mažú spolu s misiou/hráčom pri odchode (kap. 11.4).

### 8.6 Rozstrel pri remíze (od 10. 12. 2026)

- **Kedy:** hra skončí (hostiteľ ju ukončí alebo vyprší časomiera) a 2+
  hráčov má rovnaký najvyšší počet bodov v kole, pričom to skóre je > 0.
  Pri skóre 0 pre všetkých platí „Nikto nikoho nenachytal" a rozstrel sa
  nespúšťa.
- **Stav:** `games.status` zostáva `finished`; stav rozstrelu žije v
  `games.tiebreak_state` (JSONB, migrácia 0009, null = žiadny rozstrel).
  Fázy: `choose` → `tictactoe` | `quiz` → `done` (alebo `cancelled`).
  Bez migrácie sa rozstrel nespustí a hra skončí so spoločným víťazstvom
  ako doteraz.
- **Výber minihry:** hostiteľ na obrazovke remízy (tlačidlá `🎯 Piškvorky`
  / `❓ Vedomostná otázka`). Ostatní vidia „Čaká sa, kým hostiteľ vyberie
  rozstrel…".
- **Piškvorky:** doska 3×3, best-of-3 (prvý s 2 víťaznými kolami), remízové
  kolo sa opakuje. Symboly ✕/◯ sa pred každým kolom losujú, začína ✕.
  Po 3 remízových kolách za sebou sa celý rozstrel prepne na vedomostnú
  otázku pre všetkých remizujúcich. Pri 3+ remizujúcich pavúk
  (vyraďovačka) s náhodným žrebom; pri nepárnom počte jeden hráč dostane
  voľný žreb do ďalšieho kola. Doska je naživo aj pre divákov.
- **Vedomostná otázka:** otázka naraz všetkým remizujúcim, 4 možnosti,
  jeden pokus na otázku, limit 20 s. Prvá správna odpoveď vyhráva;
  „kto prvý" určuje poradie úspešných zápisov v DB (optimistická
  konkurencia cez `tiebreak_state.version`), nie hodiny na telefónoch.
  Nikto správne = ďalšia otázka (deterministický výber z banky, otázky
  sa v jednej hre neopakujú). Správna odpoveď sa klientom neposiela,
  kým je otázka otvorená. Banka: 110 otázok ako dátový súbor v kóde
  (`src/lib/tiebreakQuestions.ts`), rovnaký princíp ako knižnica slov.
- **Kontumácia:** odchod remizujúceho hráča počas rozstrelu — súper
  v dueli postupuje (walkover); ak ostane jediný remizujúci, vyhráva;
  ak odídu všetci, rozstrel sa zruší (`cancelled`) a platí spoločné
  víťazstvo. Odchod diváka rozstrel neovplyvní.
- **Koniec rozstrelu:** víťaz večera + detail (`Piškvorky 2:1 na kolá` /
  `Vedomostná otázka č. N` / `Kontumácia — …`) + „remíza bola N bodov".
  Odveta (`rematch`) je počas aktívneho rozstrelu zablokovaná a po
  rozhodnutí rozstrel vymaže. Archív (lokálny) sa po rozhodnutí
  prepíše na jedného víťaza.

---

## 9. Časomiera

### 9.1 Voľby pri vytvorení hry

| Voľba v UI | `durationSeconds` | `durationMinutes` |
|---|---|---|
| Bez limitu | `null` | `null` |
| 15 min | `900` | `15` |
| 30 min | `1800` | `30` |
| 60 min | `3600` | `60` |

- API limity: `durationSeconds` 900–28800 s; `durationMinutes` 5–480 min.
- Ak je zadané `durationSeconds`, je **autoritativne**; `durationMinutes`
  sa dopočíta (`round(s/60)`, len ak `s >= 60`, inak `null`).
  Ak je zadané len `durationMinutes`, sekundy sa dopočítajú (`min * 60`).
- Časomiera sa nedá meniť po vytvorení hry.

### 9.2 Beh časomiery

- Čas beží **od štartu hry** (`startedAt`). V lobby sa čas neodpočítava.
- Klient odpočítava lokálne každú sekundu z `endsAt` (`startedAt + dĺžka`)
  a zobrazuje `M:SS` (napr. `14:59`). Po vypršaní zobrazí `0:00` a text
  „Čas vypršal — hra sa vyhodnocuje…“.
- V poslednej minúte sa hlavička s misiou zvýrazní (pulzovanie).
- Pri rematchi sa `startedAt` nastaví na `now` — rovnaká dĺžka platí
  znova pre nové kolo.

### 9.3 Automatické ukončenie

- `gameEndsAt = startedAt + durationSeconds` (alebo `durationMinutes * 60`
  ako legacy fallback, ak sekundy nie sú). Bez dĺžky = `null` (bez limitu).
- `expireIfNeeded`: ak je hra `playing` a `now >= gameEndsAt`, status sa
  prepne na `finished`. Volá sa na začiatku `getState` a takmer všetkých
  akcií (okrem `addReaction`).
- Hra ukončená vypršaním času sa správa rovnako ako ukončená hostiteľom
  (odhalenie, rebríček, archív, rematch).

---

## 10. Zvuky

Všetky zvuky sú **syntetizované cez Web Audio API** (oscilátory, filtre,
obálky) — žiadne audio súbory. Spoločný `AudioContext` sa odomkne pri
prvej interakcii používateľa (`pointerdown` / `keydown`), inak by
prehliadač zvuky blokoval. Prepínač zvuku je v hlavičke hernej obrazovky
(ikona reproduktora); stav v `localStorage` (`blizko.sound.v1`, default
zapnuté). Každá zvuková funkcia pred hraním kontroluje prepínač.

| Zvuk | Kedy sa prehrá | Popis |
|---|---|---|
| **Napätie (suspense loop)** | Keď na telefón príde **nová** žiadosť o potvrdenie (niekto tvrdí, že ma nachytal) | 4-sekundová fráza v slučke, kým hráč neodpovie / žiadosť nezmizne / zvuk sa nevypne. D-molový drone (D3/A3/D4/F4 + disonantné Eb4, píla cez low-pass filter), stúpajúce tóny D4–F4–A4, D5 shimmer, „srdcový tep“ (knocky, ktoré sa zrýchľujú). Slučka sa re-triggeruje každých 3,9 s. |
| **Smiech** | Cieľ **potvrdí**, že bol nachytaný (na jeho telefóne) | Syntetizovaný smiech: séria „ha“ pulzov (píla s rýchlym poklesom výšky cez dva formanty ~730 Hz a ~1090 Hz + šumový nádych), s náhodným jitterom. |
| **Víťazná fanfára (win jingle)** | Cieľ **odmietne** nahlásenie (na jeho telefóne) | „Ta-daa“: C5–E5–G5, potom akord C6+E6+G6 + iskra C7. |
| **Gong** | Pri vstupe do **poslednej minúty** časomiery (raz; aj pri pripojení sa do už bežiacej poslednej minúty) | Zvon/gong: základ E3 + neharmonické parciály (2×, 2,74×, 3,76×, 5,43×) s vlastným dozvukom + úder paličky. |
| **Tikanie hodín** | Od gongu (posledná minúta) až do konca hry | Raz za sekundu krátky blip, striedavo 1900 Hz / 1400 Hz („tik-tak“). Zastaví sa pri konci hry / odchode z obrazovky. |
| **Záverečná fanfára (finale)** | Keď časomiera vyprší a hra sa prepne `playing → finished` — **na telefóne každého hráča** | „Ta-ta-ta tadááá“: 3 krátke údery G4, stúpanie na C5, držaný C-dur akord (C5+E5+G5+C6) ~1,6 s + tichý gong C3 pod ním. |

**Ochrany proti falošnému prehratiu:**

- **Suspense:** prehrá sa len pri **novej** žiadosti (porovnanie množiny
  `missionId` s už videnými). Žiadosť, ktorá čaká už v prvom načítanom
  `playing` stave, je tichá (appka sa na ňu len otvorila). Odpoveď,
  stiahnutie žiadosti, odchod z hry alebo vypnutie zvuku slučku zastaví.
- **Finale:** len ak predchádzajúci stav na **tomto telefóne** bol
  `playing` a `endsAt` je už v minulosti. Hra ukončená hostiteľom ručne
  alebo hra bez limitu fanfáru **nedostane**. Rematch resetuje ochranu,
  takže ďalšia časovaná hra má vlastnú fanfáru.

---

## 11. Lobby, pripojenie, hráči

### 11.1 Kód hry

- **4 znaky** z abecedy `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (bez `I`, `L`,
  `O`, `0`, `1` — aby sa nedali pomýliť).
- Generuje sa náhodne; pri kolízii s existujúcim kódom sa skúša znova
  (max. 8 pokusov).
- Kód je **jedinečný** medzi hrami; vyhľadávanie je case-insensitive.

### 11.2 Lobby

- Zobrazuje: veľký kód, tlačidlo **Kopírovať kód** (clipboard;
  potvrdenie „Skopírované“ na 2,5 s), tlačidlo **Zdieľať** (Web Share API,
  len ak je dostupné; text: `Pridaj sa k mojej hre Blízko! Otvor appku Blízko, ťukni na „Pripojiť sa“ a zadaj kód XXXX.`),
  **QR kód** (kóduje len samotný text kódu, 220 px zdroj, zobrazený
  132×132, tmavá `#171233` na bielej; naskenovanie ukáže kód, ktorý
  hráč zadá v appke — QR **nie je** priamy odkaz do hry).
- Informácia o časomiere (dĺžka alebo „Bez časového limitu — hru ukončí
  hostiteľ.“).
- Zoznam hráčov pri stole s odznakmi Hostiteľ / Test a (pre hostiteľa)
  tlačidlom Vyhodiť s dvojkrokovým potvrdením.
- Panel vlastných slov (kap. 7.6).
- Pri **2 hráčoch** sa zobrazí poznámka: „Hráte vo dvojici: lovíte jeden
  druhého — ale tajnú úlohu toho druhého nepoznáte.“
- **Spustiť hru** (len hostiteľ, len pri ≥ 2 hráčoch; inak je tlačidlo
  neaktívne + vysvetlenie).
- Nehostiteľ vidí „Čaká sa, kým hostiteľ spustí hru…“.

### 11.3 Kontrola mien

- Meno: **min. 2 znaky, max. 20 znakov** (po orezaní bielych znakov).
  Klient kontroluje min. 2 znaky pred odoslaním; server validuje
  `trim().min(2).max(20)` (zod).
- V rámci jednej hry musia byť mená **jedinečné (case-insensitive)** —
  pri pokuse o duplicitu chyba `Toto meno už v hre je. Vyber si iné.`
- Max. **10 hráčov** v hre → chyba `Hra je plná (najviac 10 hráčov).`
- Pripojenie do rozbehnutej / skončenej hry → chyba
  `Táto hra už beží — pripojiť sa dá len pred štartom.`
- `rejoinGame` akceptuje meno od 1 znaku (ide o vyhľadanie existujúceho
  hráča, nie o vytvorenie nového).

### 11.4 Odchod / kick / odovzdanie hostiteľa

Spoločná logika `removePlayerFromGame` (používa `leaveGame` aj `kickPlayer`):

1. Vymažú sa **všetky misie** hráča (ako lovca aj ako cieľa) a **reakcie**
   na tieto misie, **reakcie dané hráčom** a **ním pridané vlastné slová**.
2. Lovci, ktorí mali na odchádzajúceho hráča `active`/`pending` misiu,
   dostanú novú misiu proti náhodnému zostávajúcemu hráčovi (len počas
   `playing`).
3. Ak odchádza **hostiteľ**, hostiteľom sa stane **najskoršie pripojený**
   zostávajúci hráč (najnižšie `id`).
4. Ak počas `playing` zostane **menej ako 2 hráči**, hra sa ukončí
   (`finished`).
5. Ak nezostane **nikto**, hra sa úplne vymaže (aj `dealt_templates`
   a `custom_words`).
6. Odchod je **trvalý** — hráč sa nemôže vrátiť rovnakým tokenom
   (jeho záznam je preč); môže sa pripojiť znova len cez `joinGame`
   (v lobby) ako nový hráč, ak je ešte `lobby`.

- `kickPlayer`: len hostiteľ, len iného hráča (seba vyhodiť nemôže —
  chyba `Seba vyhodiť nemôžeš — použi tlačidlo Odísť.`). Kick funguje
  v lobby aj počas hry.
- `leaveGame`: ktokoľvek, v akejkoľvek fáze. Klient po odchode vymaže
  lokálnu session. Potvrdenie je dvojkrokové („Naozaj odísť“ / „Zostať“).
- Kick aj odchod počas hry sú viditeľné ostatným pri najbližšom pollingu
  (rebríček, zoznam hráčov, prípadne nové misie).

### 11.5 Návrat do hry (session recovery)

- Session (`{ code, token }`) sa ukladá do `localStorage` pri vytvorení /
  pripojení; pri otvorení appky sa automaticky obnoví (hráč je rovno
  v hre, bez zadávania kódu).
- Ak session zlyhá (napr. hráč bol vyhodený — `getState` vráti chybu),
  UI ponúkne návrat na domovskú obrazovku a opätovné pripojenie.
- **Návrat podľa mena:** na domovskej obrazovke pri zadávaní kódu a mena
  sa najprv skúsi `rejoinGame` (meno sa musí zhodovať case-insensitive
  s existujúcim hráčom v hre, v akejkoľvek fáze). Ak sa meno nenájde
  (chyba obsahuje `Žiadny hráč s týmto menom`), volá sa `joinGame`
  (nový hráč v lobby).
- `rejoinGame` vráti **existujúci token** hráča — hráč pokračuje presne
  tam, kde skončil (vrátane tajnej misie a bodov).
- **Botov nie je možné rejoinuť** — chyba
  `Toto meno patrí testovaciemu hráčovi bez telefónu.`

---

## 12. Lokálny archív hier

- **Len na zariadení** (localStorage `blizko.archive.v1`): záznamy sa
  nikam neposielajú a iná partia ich neuvidí.
- Ukladá sa automaticky vo chvíli, keď hra na danom telefóne prvýkrát
  ukáže stav `finished` (každý hráč si ukladá vlastnú kópiu).
- Záznam: kód hry, dátum a čas (`at`), číslo kola, víťazi kola (hráči
  s najvyšším `score` kola, ak `score > 0`), zoznam hráčov s bodmi kola
  (`score`) a bodmi večera (`totalPoints`).
- **Deduplikácia:** `id` záznamu obsahuje kód, kolo a skóre všetkých
  hráčov; opakovaný save z pollingu nevytvorí duplicitu. Nový záznam
  vznikne pri ďalšom skončení (napr. po rematchi — s kumulatívnymi
  bodmi večera).
- **Max. 20 záznamov** (najnovšie prvé); staršie sa zahadzujú.
- Na domovskej obrazovke sa archív zobrazuje ako zoznam (kód, dátum/čas,
  príp. „N hier za večer“, víťaz, body hráčov). Pri `round > 1` sa body
  zobrazujú ako `totalPoints`, inak ako `score`.
- Každý záznam sa dá **vymazať jednotlivo**; celý archív sa dá
  **vymazať naraz**.
- Ak je úložisko plné / blokované, archív sa potichu preskočí — hra
  nikdy nesmie zlyhať kvôli archívu.

---

## 13. Testovací režim s botmi

Určený pre hostiteľa, ktorý si chce hru preklikať sám (bez kamarátov).

### 13.1 Pridanie botov

- `addTestPlayers`: len hostiteľ, len v `lobby`. Doplní stôl na **2 hráčov**
  (ak je pri stole 1 hráč, pridá 1 bota; ak 0 — teoreticky — 2 botov).
- Ak sú už ≥ 2 hráči → chyba
  `Pri stole už máte dosť hráčov na spustenie hry.`
- Mená botov: `Testovací kamarát 1`, `Testovací kamarát 2`, … (prvé voľné
  číslo, aby meno nekolidovalo s existujúcimi hráčmi).
- Bot má `isBot: true` a token s prefixom `bot-`. Bot nemá telefón,
  nemá session, nedá sa rejoinuť.
- V UI majú boti odznak „Test“.

### 13.2 Testovací panel (počas hry)

- Zobrazí sa **len hostiteľovi** a len ak sú v hre boti (`test` v `getState`).
- Obsahuje:
  1. **Čakajúce potvrdenia za botov** (`botPending`): každá `pending`
     misia, ktorej cieľom je bot — hostiteľ za bota **potvrdí** alebo
     **odmietne** (`simulateBotResponse`). Potvrdenie boduje lovca a
     rozdá mu novú misiu úplne rovnako ako skutočná odpoveď cieľa.
  2. **Bot ma loví** (`botHuntingMeName`): ak má bot `active` misiu na
     hostiteľa, hostiteľ môže spustiť **simuláciu nachytania**
     (`simulateBotClaim`) — botova misia sa prepne na `pending` a
     hostiteľovi príde normálna žiadosť o potvrdenie, na ktorú odpovie
     ako skutočný cieľ (aj so zvukmi).
  3. **Bot vs. bot** (`botVsBotMissionId`): jedna `active` misia medzi
     dvoma botmi sa dá **odohrať ako splnená** (`simulateBotVsBot`) —
     bot-lovec získa bod a novú misiu.
- Ak nie je čo simulovať, panel zobrazí návod („Splň svoju úlohu a klikni
  „Podarilo sa mi to!“ — ak je tvoj cieľ testovací hráč, jeho potvrdenie
  sa objaví tu.“).
- Všetky tri simulačné akcie sú **len pre hostiteľa** a len počas
  `playing`; `simulateBotResponse` odmietne misiu, ktorej cieľ nie je bot;
  `simulateBotVsBot` odmietne misiu, kde nie sú botmi lovec aj cieľ.

---

## 14. Chybové hlášky (slovenčina)

Presné znenia zo servera (klient ich zobrazuje doslovne):

| Situácia | Hlásenie |
|---|---|
| Neexistujúci kód | `Hra s týmto kódom neexistuje.` |
| Neplatný token | `Tento telefón v hre nie je prihlásený.` |
| Pripojenie mimo lobby | `Táto hra už beží — pripojiť sa dá len pred štartom.` |
| Duplicitné meno | `Toto meno už v hre je. Vyber si iné.` |
| Plná hra (10) | `Hra je plná (najviac 10 hráčov).` |
| Štart: nie hostiteľ | `Hru môže spustiť len hostiteľ.` |
| Štart: už beží | `Hra už beží.` |
| Štart / rematch: málo hráčov | `Na hru treba aspoň 2 hráčov.` |
| Akcia mimo hry | `Hra práve nebeží.` |
| Claim bez aktívnej misie | `Nemáš aktívnu úlohu na nahlásenie.` |
| Withdraw bez čakajúcej | `Nemáš čakajúcu žiadosť o potvrdenie.` |
| Give-up bez úlohy | `Nemáš úlohu, ktorej by si sa mohol vzdať.` |
| Odpoveď na neaktuálnu žiadosť | `Táto žiadosť už nie je aktuálna.` |
| Boti: nie hostiteľ | `Testovacích hráčov môže pridať len hostiteľ.` / `Testovaciu hru ovláda len hostiteľ.` |
| Boti: mimo lobby | `Testovací hráči sa dajú pridať len pred štartom hry.` |
| Boti: dosť hráčov | `Pri stole už máte dosť hráčov na spustenie hry.` |
| Sim: cieľ nie je bot | `Odpovedať sa dá len za testovacieho hráča.` |
| Sim: žiadny bot ma neloví | `Žiadny testovací hráč ťa práve neloví.` |
| Sim: misia nie je bot-vs-bot | `Odohrať sa dá len úloha medzi testovacími hráčmi.` |
| Reakcia na neukončenú misiu | `Na toto nachytanie sa už nedá reagovať.` |
| End: nie hostiteľ | `Hru môže ukončiť len hostiteľ.` |
| Rematch: nie hostiteľ | `Novú hru môže spustiť len hostiteľ.` |
| Rematch: hra neskončila | `Nová hra sa dá spustiť až po skončení tejto.` |
| Kick: seba | `Seba vyhodiť nemôžeš — použi tlačidlo Odísť.` |
| Kick: hráč neexistuje | `Tento hráč už v hre nie je.` |
| Rejoin: meno neexistuje | `Žiadny hráč s týmto menom v tejto hre nie je.` |
| Rejoin: meno patrí botovi | `Toto meno patrí testovaciemu hráčovi bez telefónu.` |
| Vlastné slovo po konci | `Hra už skončila — slová sa pridávajú pred hrou alebo počas nej.` |
| Vlastné slovo = slovo z knižnice | `Toto slovo už v knižnici úloh je — vyber iné.` |
| Vlastné slovo = duplicita | `Toto slovo už vaša partia pridala.` |
| Vlastné slová: limit 50 | `Vaša partia už pridala 50 vlastných slov — to na večer stačí.` |
| Vlastné slovo: zlý formát | `Slovo môže obsahovať len písmená, medzery a spojovníky.` |
| Vytvorenie hry zlyhalo | `Hru sa nepodarilo vytvoriť.` / `Hráča sa nepodarilo pridať.` |

Klientské (UI) hlášky: meno < 2 znaky →
`Meno musí mať aspoň 2 znaky, nech ťa kamaráti spoznajú.`; kód ≠ 4 znaky →
`Kód hry má 4 písmená — nájdeš ho na telefóne hostiteľa.`; vlastné slovo
< 2 znaky → `Slovo musí mať aspoň 2 znaky.`; všeobecná chyba načítania →
`Niečo sa nepodarilo. Skús to ešte raz.` (globálny text) / `Hru sa
nepodarilo načítať.` + detail + `Skúsiť znova`.

---

## 15. Klientské správanie (obrazovky a interakcie)

### 15.1 Domovská obrazovka

- Nadpis BLÍZKO + slogan „Prísne tajné“; krátky popis hry.
- Rozbaľovací blok **🎮 Režim hry** (úplne prvý): zoznam režimov
  ?BLIZKO! (malé logo vo farbách veľkého, aktívny režim), 💬 Hádaj slovo
  (odznak „Už čoskoro", poznámka „(nemusí fungovať správne, prebieha
  testovanie)") a 🦎 Chameleón (odznak „Už čoskoro"). Klik prepne tému
  domovskej obrazovky (klasická fialová / svetlomodrá Hádaj slovo /
  zelená Chameleón); výber sa pamätá v `localStorage`
  (`blizko-home-mode`). V téme Hádaj slovo panely Nová hra a Pripojiť sa
  ukazujú len „Už čoskoro" a Pravidlá sa vymenia za pravidlá Hádaj slovo;
  v téme Chameleón ostane len panel Režim hry a veľké červené „UŽ ČOSKORO".
  Témy sa týkajú len domovskej obrazovky, hrateľnosť sa nemení.
- Dva rozbaľovacie bloky: **Nová hra** (meno + dĺžka hry + `Vytvoriť hru`)
  a **Pripojiť sa** (kód + meno + `Pripojiť sa ku hre`).
- Meno sa pamätá: po úspešnom vytvorení hry aj po úspešnom pripojení sa
  orezané meno uloží do `localStorage` (`blizko-last-name`) a pri ďalšom
  otvorení domovskej obrazovky sa predvyplní v oboch formulároch.
- Sekcia **Archív hier** (len ak sú záznamy) a sekcia **Pravidlá**
  (3 kroky + 11 rozbaľovacích pravidiel: Ako sa hrá, Pripojenie kódom,
  Od 2 hráčov, Tajné úlohy, Potvrdzovanie, Body, Vzdanie sa, Časomiera,
  Rebríček večera, Reakcie na nachytanie, Vlastné slová partie).
- Karta **📱 Pridaj si ?BLIZKO! na plochu** (pod Pravidlami, nad štatistikami):
  prečo (celá obrazovka, rýchlejšie otváranie, upozornenia fungujú
  až po pridaní) + návod iPhone (Zdieľať → „Pridať na plochu") a Android
  (menu ⋮ → „Pridať na plochu" / „Inštalovať aplikáciu"); na Androide/Chromu
  aj natívne tlačidlo „Inštalovať" (beforeinstallprompt). Zatvárateľná (×),
  zatvorenie sa pamätá (`blizko-install-card-dismissed`); v nainštalovanej
  appke (standalone) sa nezobrazuje vôbec (kap. 19).
- Dekoratívne pozadie: 180 plávajúcich doodles (otázniky, noty, hviezdy,
  ikony piva, kociek, gitary…) — čisto vizuálne, nízka opacita, bez
  interakcie, na všetkých obrazovkách. V téme Hádaj slovo sú doodles
  modré (💬 ❓ 🤔 🗣️…), v téme Chameleón chameleónie (🦎 🌿 🍃…).
- Obsah má horný padding podľa `env(safe-area-inset-top)` (a dolný podľa
  `env(safe-area-inset-bottom)`), aby v nainštalovanej appke na iPhone
  hlavička neležala pod priesvitným stavovým riadkom.

### 15.2 Herná obrazovka (spoločná hlavička)

- Kód hry, prepínač zvuku, tlačidlo **Odísť** (dvojkrokové).
- Stav sa obnovuje pollingom `getState` každé **3 s**; po vlastnej
  mutácii okamžitý refresh.
- Chyba načítania → obrazovka s textom chyby, `Skúsiť znova` a `Späť na
  domovskú obrazovku` (+ vysvetlenie, že po kicku je domov správna cesta
  a po vypadnutí stačí zadať rovnaké meno a kód).
- Oznámenia o chybách akcií sa zobrazujú ako toast dole (zmizne po 5 s).

### 15.3 Lobby (kap. 11.2)

- Karta **🔔 Upozornenia** (kap. 18): zobrazí sa po vstupe do hry,
  kým si ich hráč nezapne; po zapnutí sa skryje. Keď prehliadač push
  nepodporuje, nezobrazí sa vôbec.

### 15.4 Hra (playing)

- Karta **🔔 Upozornenia** (kap. 18) — rovnaká ako v lobby, pod
  kartou „Tvoja tajná úloha".

- **Sticky hlavička s misiou:** len cieľ, obtiažnosť, odznak vlastného
  slova + odpočítavanie časomiery vpravo. Text úlohy v nej NIE JE — je
  len v karte „Tvoja tajná úloha" (dossier). Meno cieľa je v hlavičke
  predvolene zamaskované (`blur`), vedľa neho je tlačidlo oka
  (🙈 = skryté, ťuknutím sa ukáže; 👁️ = viditeľné, ťuknutím sa znova
  zamaskuje) — len toto oko ovláda meno v hlavičke; oko v karte úlohy
  naň nemá vplyv. V poslednej minúte pulzuje; po vypršaní text
  o vyhodnocovaní.
- **Žiadosti o potvrdenie** (každá ako výrazná karta): „Nachytal ťa?“
  + anonymne „Niekto tvrdí, že sa mu podarilo nachytať ťa." (meno lovca sa
  cieľu vôbec neposiela ani nezobrazuje, aby lovec nebol prezradený ani pri
  odmietnutí) + plný text úlohy + tlačidlá `Áno, je to pravda`
  / `Nie, nestalo sa`. Odpoveď okamžite zastaví suspense slučku;
  potvrdenie prehrá smiech, odmietnutie víťaznú fanfáru.
  Nová žiadosť navyše cinkne („ding-dong") a telefón zavibruje
  (`[200, 100, 200]`, aj pri vypnutom zvuku); žiadosť z prvého načítania
  je tichá. Ak cieľ do 60 s neodpovie, telefón znova zavibruje a cinkne
  (najviac 1× za žiadosť); po odpovedi sa pripomenutie zruší.
- **Karta tajnej úlohy** („dossier“): cieľ veľkým písmom, odznak
  obtiažnosti, odznak vlastného slova, plný text; tlačidlo
  **Skryť úlohu / Zobraziť úlohu** (cenzúra — `blur` textu aj cieľa
  len v tejto karte; tlačidlá zostávajú viditeľné; na meno v sticky
  hlavičke nemá vplyv — to má vlastné oko).
- **Ak je misia `active`:** veľké tlačidlo `Podarilo sa mi to!`
  a pod ním (len keď `canSwap`) ghost tlačidlo `🔄 Vymeniť úlohu (ostáva 1×)`
  — výmena úlohy 1× za večer zadarmo (kap. 4, bod 7); po výmene zmizne.
- **Ak je misia `pending`:** text o čakaní na potvrdenie cieľa
  (alebo poznámka, že potvrdenie za bota sa simuluje v testovacom
  paneli) + odkaz `Zrušiť žiadosť o potvrdenie`.
- **Vzdanie sa:** odkaz `Vzdať sa úlohy — cieľ dostane 1 bod` →
  potvrdzovacia karta s textom, že cieľ dostane 1 bod a lovec novú
  úlohu; tlačidlá `Áno, vzdať sa` / `Ešte to skúsim`. Potvrdenie sa
  resetuje pri zmene misie (`mission.id`).
- **Testovací panel** (kap. 13.2), **panel vlastných slov**,
  **rebríček večera**, **feed** s reakciami, pre hostiteľa dole
  `Ukončiť hru a odhaliť výsledky` (dvojkrokové).

### 15.5 Koniec hry (finished)

- „Odhalené“ + víťaz kola (alebo „Nikto nikoho nenachytal“ / rozstrel pri remíze).
- Pri `round > 1`: poznámka „To bola N. hra tohto večera…“.
- Rebríček kola (detailný, s titulmi) + pri `round > 1` celkové
  poradie večera.
- Tlačidlo `📤 Zdieľať výsledky večera` (pre všetkých hráčov, nielen
  hostiteľa): text „?BLIZKO! — výsledky večera 🏆" + poradie
  „1. Meno — X bodov" (správne skloňovanie bod/bodov) + tituly večera
  (Najlepší lovec atď.) + „Hrali sme na blizko.win". Ak je dostupné
  `navigator.share`, použije sa; inak sa text skopíruje do schránky
  a tlačidlo na 2 s ukáže „Skopírované ✓".
- Feed **všetkých** misií večera („Ako to celé bolo“) s reakciami
  (reakcie fungujú aj po konci).
- Hostiteľ: tlačidlo `Hrať znova s tou istou partiou` (rematch).
  Nehostiteľ: „Ak chcete hrať znova, hostiteľ môže rozdávať nové úlohy.“

---

## 16. Bezpečnosť a tajnosť

- **Token je jediná autentifikácia.** Token sa generuje náhodne
  (`Math.random` + čas, base36) a ukladá sa do `localStorage` zariadenia.
  Kto pozná token, je daný hráč. Token sa nikdy nezobrazuje v UI.
- **Misia sa vracia len lovcovi** (a to len jeho vlastná, aktuálna).
  Cieľ vidí text misie len v `incoming` (keď má potvrdiť) a v testovacom
  paneli hostiteľa (za botov).
- Feed po skončení odhaľuje všetky texty — to je zámer (odhalenie);
  texty sú predvolene zbalené, na jedno ťuknutie na „Zobraziť úlohu".
- Počas hry feed **neodhaľuje** aktívne misie — len dokončené/vzdané.
- Vlastné slová sú verejné pre stôl, ale mapovanie slovo → lovec/cieľ
  nie je nikde viditeľné.
- Žiadne osobné údaje okrem mien hráčov; žiadne účty, žiadne heslá.
- Archív je lokálny na zariadení; cudzia partia ho nevidí.

## 17. Poznámky k prestavbe na samostatný projekt

1. **API:** 19 akcií z kap. 6 je zmluva. Odporúča sa REST (alebo RPC
   s rovnakými názvami) + autentifikácia `code + token` v každej
   požiadavke. Validácie (zod schémy) prebrať 1:1 vrátane limitov.
2. **Real-time:** polling (3 s) sa môže nahradiť WebSocketom/SSE.
   Pozor na serverové „lazy“ správanie: exspirácia časomiery, fanfára
   a suspense slučka sú naviazané na polling/pozorovanie prechodu
   stavov na klientovi — pri push modeli ich treba prepočítať
   (exspirácia musí nastať aj bez aktívneho klienta; fanfára musí
   zaznieť raz na každom pripojenom telefóne).
3. **Čas:** všetky časy sú serverové (`startedAt`, `endsAt`,
   `completedAt`); klient len odpočítava z `endsAt`. Pozor na
   časové pásmo pri zobrazení (`sk-SK`, `HH:MM`).
4. **Dátová migrácia:** existujúce hry žijú v `app.db` (SQLite) v
   artifacte. Ak sa majú preniesť, migrovať tabuľky z kap. 5
   (vrátane `dealt_templates`, aby sa slová neopakovali).
5. **Knižnica úloh:** 1650 šablón je súčasťou serverového kódu
   (`MISSIONS`). Pri prestavbe ju preniesť ako dátový asset
   (JSON / seed); vlastné slová partie zostávajú v DB.
6. **Doména:** cieľom je nasadenie na `blizko.win`, kde dnes beží
   staršia slovná hra („Ako blízko si k tajnému slovu?“); nová párty
   hra ju má nahradiť až po dokončení a otestovaní.
7. **Rozsah:** žiadne prémiové funkcie, žiadne platené súkromné
   miestnosti (každá hra má vlastný kód = súkromná sama osebe),
   žiadne viazanie na lokalitu/wifi, archív len lokálny.
8. **Testovanie:** zachovať testovací režim s botmi (kap. 13) — je to
   hlavný spôsob, ako hru otestovať bez partie.
9. **Vzhľad:** živý, farebný, s plávajúcimi doodles (kap. 15.1);
   poslovenčené bežné slová (hotdog, refresh…) sú v poriadku.

---

## 18. Push upozornenia na nárok („ako hovor")

Cieľ: keď lovec nahlási splnenie a cieľ má zamknutú obrazovku alebo je
v inej aplikácii, telefón rozsvieti obrazovku, zazvoní, zavibruje a ukáže
upozornenie s dvoma tlačidlami. Presný vzhľad prichádzajúceho hovoru webová
appka nevie — najbližšie dosiahnuteľné je push upozornenie.

- **Klient** (`src/lib/push.ts`, `public/sw.js`, registrácia v `src/main.tsx`):
  service worker `sw.js` (statický v `public/`, Vite ho skopíruje do `dist/`).
  `push` event zobrazí notifikáciu: title „?BLIZKO! — Nachytal ťa?", body
  „Niekto tvrdí, že sa mu podarilo nachytať ťa.", ikona/badge `/icon-192.png`,
  vibrácia `[200, 100, 200, 100, 400]`, `tag: 'blizko-claim'`,
  `requireInteraction: true`, akcie `✅ Nachytal ma` / `❌ Nie`.
  `notificationclick` zatvorí upozornenie a otvorí/preberie appku (`/`).
  Service worker NEMÁ token hráča, preto zo seba nikdy nič nezapisuje do DB —
  odpoveď na nárok hráč potvrdí až v appke na karte „Nachytal ťa?".
- **Prihlásenie na odber:** karta „🔔 Upozornenia" po vstupe do hry
  (lobby aj počas hry). Systémový prompt sa ukáže len po ťuknutí na „Zapnúť
  upozornenia", nikdy automaticky. Po `granted`: `pushManager.subscribe`
  (`userVisibleOnly: true`, `applicationServerKey: VAPID_PUBLIC_KEY`) →
  upsert do `push_subscriptions` na `(game_id, player_id)`. Stav „zapnuté"
  sa sleduje z `pushManager.getSubscription()`; pri vstupe do hry sa záznam
  v DB prípadne opraví (`ensurePushRow`). Odber v telefóne prežije aj
  odchod z hry: záznam v DB sa vymaže s hráčom (cascade), ale pri vstupe
  do ďalšej hry sa záznam obnoví (`ensurePushRow`); ak je povolenie
  udelené a odber v prehliadači chýba, vytvorí sa potichu bez promptu.
  Pri zlyhaní karta ukáže, v ktorom kroku to padlo (service worker /
  vytvorenie odberu / uloženie záznamu).
  Na iPhone funguje push len v appke pridanej na plochu (kap. 19) — karta
  to v texte pripomína. Keď prehliadač push nepodporuje, karta sa nezobrazí.
- **VAPID:** verejný kľúč je konštanta `VAPID_PUBLIC_KEY` v `src/lib/push.ts`.
  Súkromný kľúč je LEN secret Edge Function `VAPID_PRIVATE_KEY` — nikdy
  v repozitári, migrácii ani logoch. Verejný a súkromný kľúč musia byť
  z jedného páru (`npx web-push generate-vapid-keys`); pri výmene páru
  sa menia obe miesta naraz.
- **Odosielateľ:** Edge Function `send-claim-push`
  (`supabase/functions/send-claim-push/index.ts`, Deno, knižnica `web-push`
  cez `npm:` import) + Database Webhook na `missions` (UPDATE). Funkcia
  ignoruje updaty, ktoré nie sú do `'pending'`; pre cieľového hráča načíta
  najnovší odber z `push_subscriptions` a pošle Web Push
  (`{title, body, url:'/'}`). Endpointy, ktoré vrátia 404/410, vymaže
  z tabuľky. Vráti JSON `{sent: true/false, reason}` (`not-pending` /
  `no-subscription` / `expired` / `send-error` / `misconfigured` / `bad-record`).
  Secrety funkcie: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
  (napr. `mailto:blizko@blizko.win`); `SUPABASE_URL` a
  `SUPABASE_SERVICE_ROLE_KEY` dodáva Supabase automaticky.
- **Obmedzenia:** push notifikácia nie je natívny hovor — na zamknutej
  obrazovke je to banner s tlačidlami, nie celoobrazovková obrazovka hovoru.
  Doručenie závisí od prehliadača a systému; na iOS len v nainštalovanej PWA.

## 19. Pridanie appky na plochu

- Karta **📱 Pridaj si ?BLIZKO! na plochu** na domovskej obrazovke (kap. 15.1).
- Dôvody: celá obrazovka bez lišty prehliadača, rýchlejšie otváranie,
  upozornenia (kap. 18) fungujú na iPhone až po pridaní na plochu.
- Návod: iPhone — Zdieľať (štvorec so šípkou hore) → „Pridať na plochu";
  Android — menu ⋮ → „Pridať na plochu" (alebo „Inštalovať aplikáciu").
- Natívne tlačidlo „Inštalovať" sa zobrazí, len keď prehliadač vyvolá
  `beforeinstallprompt` (Chrome/Android); v Safari sa neukazuje nikdy.
- Zatvorenie karty sa pamätá v `localStorage`
  (`blizko-install-card-dismissed`); v nainštalovanej appke
  (`display-mode: standalone` alebo iOS `navigator.standalone`) sa karta
  nezobrazuje vôbec.
