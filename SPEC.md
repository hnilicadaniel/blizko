# Blizko — špecifikácia správania pre prestavbu na samostatný projekt

> Zdroj pravdy: existujúci web artifact Blizko (slug `blizko`, `~/workspace/ts-spaces/blizko/`),
> zdrojový kód servera (`server/src/actions.ts`, `server/src/schema.ts`) a klienta
> (`client/src/App.tsx`, `client/src/sounds.ts`, `client/src/api.ts`).
> Táto špecifikácia popisuje **správanie** (čo hra robí), nie implementáciu v Muse —
> pri prestavbe sa môže zmeniť technológia, ale správanie musí zostať rovnaké,
> pokiaľ nie je výslovne uvedené inak.

> **Zmeny 10. 12. 2026 — 8 schválených návrhov z brožúrky** (všetky naživo):
> 1. Hádaj slovo: tlačidlo „Chcem hádať" → „Viem slovo!".
> 2. Hádaj slovo: po skončení kola sa slovo ukáže všetkým hráčom (aj po správnom uhádnutí).
> 3. Hádaj slovo: poradie otázok môže posunúť ktorýkoľvek hráč, pred posunom sa klient opýta na potvrdenie („Naozaj chcete ďalšiu otázku?").
> 4. Hádaj slovo: keď partia stojí, opisujúci môže raz za slovo dať extra ústnu nápovedu.
> 5. Hádaj slovo: predvolené cieľové skóre je 10.
> 6. Hádaj slovo: séria 🔥 — počet slov uhádnutých po sebe bez prerušenia (nesprávne hádanie sériu vynuluje); ukladá sa do `guess_state.streaks` (migrácia 0011), plamienok sa ukazuje od série 2.
> 7. Klasika: nová misia nesmie mieriť na cieľ bezprostredne predchádzajúcej misie toho istého lovca (výber inak úplne náhodný).
> 8. Klasika: body sa pri potvrdení/vzdaní zapisujú aj do stĺpcov hráča (`players.score` = kolo, `players.total_points` = večer; migrácia 0010), aby prežili vymazanie misií pri odchode hráča; čítanie je `max(stĺpec, misie)` ako prechodná poistka pre hry rozohrané pred migráciou.

> **Zmena 12. 12. 2026 — serverové filtrovanie tajných dát:** herná logika
> beží na serveri v Edge Function `game-api`
> (`supabase/functions/_shared/game-core.ts`), klient (`src/lib/game.ts`)
> je tenký a dostáva len redigovaný pohľad pre volajúceho hráča. Token
> hráča sa v DB ukladá len ako SHA-256 hash (`players.token_hash`,
> migrácie 0018–0020), anon prístupy k herným tabuľkám sú zrušené,
> `postgres_changes` sa nepoužíva (len broadcast ping bez dát + polling)
> a banky kvízových/rozstrelových otázok žijú len na serveri.
> Návrh: `~/workspace/goals/blizko-web-app/files/navrh-serverove-filtrovanie-tajnych-dat.md`.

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
- Ak počas hry klesne počet hráčov pod minimum režimu (odchod/kick),
  hra sa **neukončí, ale pozastaví** (13. 12. 2026): časovače sa zmrazia,
  stav kola ostáva, appka ukazuje „Hra je pozastavená“ a po návrate hráča
  kódom+menom sa pokračuje. Hostiteľ môže pozastavenú hru ukončiť.
  Minimum: klasika/Hádaj slovo/Čmáranica/Hádaj kto 2, Chameleón/Na jednej vlne 3,
  Neprezraď! 2+2 v tímoch, Kvíz/Pesnička 1 (sólo). Výnimky: Hádaj kto
  odchod zápas ukončí (R10 B) a odchod remizujúceho v rozhodujúcom
  kole hry Na jednej vlne/Kvízu je kontumácia.
- Ak odídu všetci ľudia, **hra sa úplne vymaže** z databázy (vrátane
  `dealt_templates` a `custom_words`) — aj keď v nej ostal bot.
  Bot nikdy nie je hostiteľ; hostiteľstvo vždy prechádza na najskôr
  pripojeného človeka.
- Duplicitné meno aktívneho hráča (13. 12. 2026, migrácia 0022):
  `getState` obnovuje heartbeat `players.last_seen_at`; `rejoinGame`
  odmietne prevzatie hráča, ktorého telefón bol aktívny pred menej než
  30 s („je práve pripojený na inom telefóne“). Návrat po obnove stránky
  (session token) ani návrat kódom+menom po dlhšej nečinnosti sa nemení.

### 3.2 Stavy misie (`missions.status`)

```
  deal (štart / nová úloha)
        │
        ▼
   ┌────────┐  claimMission   ┌─────────┐
   │ active │ ──────────────► │ pending │
   └────────┘                 └────┬────┘
        ▲                         │ respondClaim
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

1. **Rozdanie:** pri štarte sa ciele vyberajú úplne náhodne; jedného
   hráča môže loviť aj viacero lovcov naraz.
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
| `isBot` | boolean, default false | nepoužívané — pozostatok odstráneného testovacieho režimu (9. dec 2026); v hre žiadni boti nie sú |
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
| 3 | `getState` | `code`, `token` | `StateResponse` (kap. 6.1) | prihlásený hráč; volá sa pollingom každé 3 s |
| 4 | `startGame` | `code`, `token` | `{ ok: true }` | len hostiteľ, len `lobby`, min. 2 hráči; náhodné rozdelenie cieľov, `startedAt = now`, status `playing` |
| 5 | `claimMission` | `code`, `token` | `{ ok: true }` | len `playing`; vlastná `active` misia → `pending` |
| 6 | `withdrawClaim` | `code`, `token` | `{ ok: true }` | len `playing`; vlastná `pending` misia → `active` |
| 7 | `giveUpMission` | `code`, `token` | `{ ok: true }` | len `playing`; vlastná `active`/`pending` misia → `given_up`, cieľ +1 bod, nová misia |
| 8 | `respondClaim` | `code`, `token`, `missionId`, `confirm: boolean` | `{ ok: true }` | len `playing`; len cieľ `pending` misie |
| 9 | `addReaction` | `code`, `token`, `missionId`, `emoji` (enum 10 emoji) | `{ ok: true }` | prihlásený hráč; len na `done`/`given_up` misiu; 1 reakcia na hráča a záznam (kap. 8.3) |
| 10 | `endGame` | `code`, `token` | `{ ok: true }` | len hostiteľ, len `playing` → `finished`; pri remíze spustí rozstrel (kap. 8.6) |
| 11 | `chooseTiebreak` | `code`, `token`, `kind` (`tictactoe` \| `quiz`) | `{ ok: true }` | len hostiteľ, len `finished` + fáza `choose` |
| 12 | `playTicTacToe` | `code`, `token`, `cell` (0–8) | `{ ok: true }` | len duelant, len keď je na rade, len voľné políčko |
| 13 | `nextTicTacToeRound` | `code`, `token` | `{ ok: true }` | len duelant alebo hostiteľ, len po dohranom kole |
| 14 | `answerQuiz` | `code`, `token`, `choice` (0–3) | `{ ok: true }` | len remizujúci hráč, jeden pokus na otázku, len do vypršania 20 s |
| 15 | `rematch` | `code`, `token` | `{ ok: true }` | len hostiteľ, len `finished`, min. 2 hráči; skóre na 0, `round + 1`, `startedAt = now`, náhodné rozdelenie cieľov |
| 16 | `leaveGame` | `code`, `token` | `{ ok: true }` | prihlásený hráč, kedykoľvek; trvalé odstránenie z hry |
| 17 | `kickPlayer` | `code`, `token`, `playerId` | `{ ok: true }` | len hostiteľ; nie seba samého; trvalé odstránenie iného hráča |
| 18 | `rejoinGame` | `code`, `name` (1–20) | `{ code, token, playerId }` | ktokoľvek; návrat podľa mena, v akejkoľvek fáze |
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
    id, name, score, isHost, isMe,
    catches, caught, giveUps,       // štatistiky AKTUÁLNEHO kola
    totalPoints, totalCatches, totalCaught, totalGiveUps, // kumulatívne za večer
  }],
  customWords: [{ id, word, addedByName, mine }],
  myMission: null | {               // len v stave playing; len VLASTNÁ misia
    id, targetName, text,
    status: "active" | "pending",
    difficulty: "lahka" | "stredna" | "tazka" | null,
    isCustom: boolean,              // je pasca slovo z vlastných slov partie?
  },
  canSwap: boolean,                 // výmena úlohy 1× za večer (len active misia, bez predošlej swapped)
  incoming: [{ missionId, text }],  // pending žiadosti, kde som cieľ (anonymné — bez mena lovca)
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

- **3000 slovných pascí** (word traps; 11. 12. 2026 rozšírené z 1500
  na Danielovo zadanie, nových 1500 slov má všetky kategórie): šablóna
  `Dostaň hráča {target} do situácie, v ktorej povie slovo „X“. <rada ako na to>.`
  Prvých ~200 má ručne písané rady, zvyšok generické rady z malého súboru
  variantov. Všetky sú genderovo neutrálne (`musí` + infinitív).
- **150 akčných pascí** (action traps): šablóna
  `Hráč {target} <musí urobiť niečo>…` (napr. zahrať si kameň–papier–nožnice,
  ťuknúť si pohárom, zaspievať kúsok piesne).
- Spolu **3150 šablón** v knižnici (3000 slovných + 150 akčných). Pri prestavbe sa knižnica
  prenesie ako dátový súbor (nie je súčasťou tejto špecifikácie; zdroj:
  pole `MISSIONS` v `server/src/actions.ts`).
- `{target}` sa pri rozdaní nahradí **menom cieľa**.

### 7.2 Rozdanie na štarte (náhodné)

- Ciele sa vyberajú **úplne náhodne** — každý hráč dostane misiu na
  náhodného iného hráča.
- Jedného hráča môže loviť aj viacero lovcov naraz; opačne niekoho
  nemusí loviť nikto, kým nedostane novú úlohu po splnení/vzdaní.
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

---

## 12. Lokálny archív hier

- **Len na zariadení** (localStorage `blizko.archive.v1`): záznamy sa
  nikam neposielajú a iná partia ich neuvidí.
- Ukladá sa automaticky vo chvíli, keď hra na danom telefóne prvýkrát
  ukáže stav `finished` (každý hráč si ukladá vlastnú kópiu).
- Záznam: kód hry, dátum a čas (`at`), číslo kola, víťazi kola (hráči
  s najvyšším `score` kola, ak `score > 0`; pri Neprezraď! a tímovej
  Čmáranici členovia víťazného tímu, pri Hádaj kto víťaz zápasu),
  zoznam hráčov s bodmi kola (`score`) a bodmi večera (`totalPoints`),
  režim hry (`mode`, od dávky 2 — staršie záznamy ho nemajú a zobrazujú
  sa bez neho) a pri Čmáranici galéria kresieb (posledných 12).
- **Deduplikácia:** `id` záznamu obsahuje kód, kolo a skóre všetkých
  hráčov; opakovaný save z pollingu nevytvorí duplicitu. Nový záznam
  vznikne pri ďalšom skončení (napr. po rematchi — s kumulatívnymi
  bodmi večera).
- **Max. 20 záznamov** (najnovšie prvé); staršie sa zahadzujú.
- V záložke Viac → Archív hier sa archív zobrazuje ako zoznam (kód, dátum/čas,
  režim hry, príp. „N hier za večer“, víťaz alebo neutrálne „Bez víťaza“,
  body hráčov, galéria kresieb). Pri `round > 1` sa body
  zobrazujú ako `totalPoints`, inak ako `score`.
- Každý záznam sa dá **vymazať jednotlivo** a celý archív **naraz** —
  oboje až po potvrdení v UI (dávka 2).
- Ak je úložisko plné / blokované, archív sa potichu preskočí — hra
  nikdy nesmie zlyhať kvôli archívu.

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
| Reakcia na neukončenú misiu | `Na toto nachytanie sa už nedá reagovať.` |
| End: nie hostiteľ | `Hru môže ukončiť len hostiteľ.` |
| Rematch: nie hostiteľ | `Novú hru môže spustiť len hostiteľ.` |
| Rematch: hra neskončila | `Nová hra sa dá spustiť až po skončení tejto.` |
| Kick: seba | `Seba vyhodiť nemôžeš — použi tlačidlo Odísť.` |
| Kick: hráč neexistuje | `Tento hráč už v hre nie je.` |
| Rejoin: meno neexistuje | `Žiadny hráč s týmto menom v tejto hre nie je.` |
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

Aktualizované 11. 12. 2026 (dávka 2): 9 hier, karusel stránok režimov,
profil, sticky lobby, potvrdenia akcií.

### 15.1 Domovská obrazovka

Tri obrazovky so spodnou lištou (`nav.bottom-nav`): **Domov** (🏠),
**Pravidlá** (📖), **Viac** (⋯). Viac je vždy vo fialovej téme ?BLIZKO!,
bez ohľadu na naposledy vybranú hru.

- **Domov — mriežka hier 3×3** (vždy po načítaní a po odchode z hry):
  logo ?BLIZKO! (žltý ?, biele BLIZKO, ružový !) + slogan na fialovom
  pozadí s doodles, tlačidlo **Pripojiť sa kódom** a 9 hrateľných
  dlaždíc (ikonka, názov, počet hráčov písmom aspoň 12 px):
  ?BLIZKO! (fialová, 2–10), Hádaj slovo (svetlomodrá, 2–10),
  Chameleón (zelená, 3–10, 🦎 v svetlom kruhu), Slovné schody
  (oranžová s tmavým textom, 1 hráč), Hádaj kto (magenta, 2 hráči),
  Čmáranica (tyrkysová, 2–10), Na jednej vlne (3–10), Neprezraď! (4–10),
  Krčmový kvíz (1–10, dá sa hrať aj sám). Žiadne „Už čoskoro" dlaždice. Nad mriežkou
  text „Ťukni na hru". Štatistiky na domove nie sú (len pod Viac).
- **Stránka režimu:** ťuknutie na dlaždicu otvorí farebnú stránku hry
  (téma, logo a slogan režimu, jedna veta o režime, maskot, bodky
  karuselu + nápoveda na swipe, **← Všetky hry**). Stránky všetkých
  9 hier tvoria **nekonečný karusel**: swipe do boku prepne na
  ďalšiu/predchádzajúcu hru vrátane témy, názvu aj pravidiel; bodky
  ukazujú pozíciu a ťuknutím sa dá skočiť priamo. Swipe rozlišuje
  vodorovný a zvislý pohyb (`touch-action: pan-y`, prah 48 px, prevaha
  vodorovnej osi, klik po swipe sa potlačí, swipe z formulárového
  poľa sa ignoruje). Vybraná hra sa pamätá (`blizko-home-mode`).
  Pri Slovných schodoch sa na stránke hrá rovno sólo hra (lazy chunk,
  načítavanie so spinnerom) a swipe je počas hrania vypnutý.
- Na stránke každého multiplayer režimu je **＋ Nová hra** s formulárom,
  tlačidlo **Pripojiť sa kódom** (vedie na pripájací formulár na
  mriežke; pripojenie je nezávislé od režimu, kód určí hru) a
  rozbaľovacia karta **📖 Pravidlá — <hra>** (predvolene otvorená).
- **Nová hra** (formulár): meno (max 20 znakov, počítadlo znakov,
  `autoCapitalize=words`, bez autokorektúry) + podľa režimu dĺžka hry
  (Bez limitu / 15 / 30 / 60 min — klasika a Hádaj slovo) a/alebo
  cieľové skóre (Hádaj slovo 5/10/15/Bez cieľa + veta „Hra skončí, čo
  príde skôr — cieľ alebo čas"; Chameleón 5/10/15/20; Čmáranica a
  Hádaj kto 5/10/15; Na jednej vlne/Neprezraď!/Kvíz nastavuje hostiteľ
  v lobby) + `Vytvoriť hru`.
- **Pripojiť sa kódom** (formulár): kód hry (4 znaky, veľké písmená,
  bez autokorektúry) + skenovanie QR kódu + meno s počítadlom znakov.
  Cez QR (`?code=XXXX`) sa pýta len meno a pripojenie prebehne bez
  potvrdzovania kódu.
- Meno sa predvyplní z profilu / poslednej hry (`blizko-last-name`).
- **Pravidlá** (obrazovka): farebný banner s logom hry v jej farbách
  + počet hráčov; téma pozadia podľa zobrazenej hry. Medzi pravidlami
  všetkých 9 hier sa listuje swipeom (cyklicky), šípkami ‹ › aj
  pilulkami (aktívna vyplnená farbou režimu). Predvolene sa otvoria na
  poslednom vybranom režime; listovanie vybranú hru na domove nemení.
  Každá hra má 5 pravidiel, prvé 3 zakrúžkované navrchu; v klasike aj
  rozbaľovacie FAQ; v Hádaj slovo poznámka o kategórii. Pravidlá
  obsahujú aj bodovanie a remízu v hlasovaní (Chameleón, vrátane
  2 chameleónov od 8 hráčov), vypadnutie, rotáciu opisujúcich
  a časomieru (Hádaj slovo) a presný popis náhodných cieľov (klasika:
  jeden hráč môže byť cieľom aj viacerých).
- **Viac** (vždy fialová): rozbaľovacie riadky — **👤 Profil** (meno,
  avatar a farba uložené len na zariadení; meno sa vyplní pri hre aj
  QR pripojení), **🔔 Upozornenia** (kap. 18), **📲 Pridať na plochu**
  (kap. 19), **📊 Štatistiky** (partie, hráči a návštevníci dnes,
  kap. 28), **ℹ️ O hre a podmienky** (copyright), **🐞 Nahlásiť chybu**,
  **🗄️ Archív hier** (kap. 12), **ℹ️ O hre**.
- Dekoratívne pozadie: plávajúce doodles vo farbách režimu, nízka
  opacita, bez interakcie. Obsah má padding podľa
  `env(safe-area-inset-*)`.
- Copyright pätička a úvodné animácie hier (kap. 29) sú súčasťou
  klienta; intro sa ukazuje pri štarte každej hry a dá sa preskočiť
  ťuknutím.

### 15.2 Herná obrazovka (spoločná hlavička)

- Kód hry, prepínač zvuku, nahlásenie chyby, tlačidlo **Odísť**
  (dvojkrokové potvrdenie).
- Stav sa obnovuje pollingom každé **3 s** a realtime kanálom; po
  vlastnej mutácii okamžitý refresh. Načítavanie ukazuje spinner.
- Chyba načítania → obrazovka s textom chyby, `Skúsiť znova` a `Späť
  na domovskú obrazovku`.
- Oznámenia (chyby akcií, návrat hráča, nový nárok) sú toast dole,
  zmizne po **2,5 s**.

### 15.3 Lobby

- Karta s kódom hry, QR kódom (vedie na `https://blizko.win/?code=XXXX`),
  kopírovaním a zdieľaním pozvánky; zoznam hráčov pri stole
  (hostiteľ môže vyhadzovať, v Chameleónovi pridať/odobrať bota,
  kap. 30); nastavenia režimu (mení hostiteľ, ostatní ich vidia);
  karta **🔔 Upozornenia** a panel vlastných slov tam, kde režim
  vlastné slová používa.
- Čakajúci (nehostitelia) vidia v lobby 3 zakrúžkované pravidlá hry.
- Dole je **sticky lišta** s tlačidlom **Spustiť hru** (hostiteľ,
  disabled kým nie je dosť hráčov) resp. textom o čakaní na hostiteľa
  — ostáva viditeľná pri scrollovaní nastavení.

### 15.4 Hra (playing)

- Každý režim má vlastný panel (klasika: karta tajnej úlohy; Hádaj
  slovo, Chameleón, Čmáranica, Hádaj kto, Na jednej vlne, Neprezraď!,
  Kvíz: vlastné panely podľa kapitol režimov); pod ním rebríček
  (okrem režimov s vlastným poradím) a v klasike feed.
- **Rebríček:** medaily podľa skóre (rovnaké skóre = rovnaká medaila,
  0 bodov bez medaily), korunka pre vedúceho, séria 🔥 v Hádaj slovo,
  v klasike štatistiky 🎯/😳/🏳️ s legendou pod rebríčkom.
- **Klasika:** sticky pásik ukazuje len časomieru (bez limitu sa
  nezobrazí). Karta „Tvoja tajná úloha" je predvolene rozmazaná
  (18 px), oko ju ukáže/skryje; tlačidlá `🎉 Podarilo sa mi to!`,
  výmena úlohy 1× za večer (s potvrdením), vzdanie sa (s potvrdením,
  cieľ +1 bod), pri čakaní na potvrdenie zrušenie žiadosti.
  Žiadosť „Nachytal ťa?" je anonymná (meno lovca sa cieľu neposiela);
  pri novom nároku cinkne, zavibruje, ukáže toast a stránka sa
  sama odscrolluje na kartu nároku (pulzujúci okraj); pripomenutie
  po 60 s najviac 1×.
- **Potvrdenia akcií:** hlas aj hádané slovo v Chameleónovi sa
  potvrdzujú pred odoslaním (hlas sa nedá zmeniť, jeden pokus);
  posun nápovedy v Chameleónovi je bez potvrdenia, keď je na rade
  sám hráč, inak s potvrdením; v Hádaj slovo má prihlásený hráč
  tlačidlo **Omyl — zrušiť prihlásenie** (kým opisujúci neposúdil)
  a posun otázky má potvrdenie vždy.
- Karta **🔔 Upozornenia** má tlačidlo **Nezobrazovať znova** —
  trvalé skrytie na zariadení (`blizko.pushcard.hidden`); vo Viac →
  Upozornenia sa karta ukáže vždy, keď si ju hráč otvorí sám.
- Vstupné polia (mená, kód, vlastné slová, tipy, názvy tímov) majú
  `autoCapitalize`/`autoCorrect=off`/`spellCheck=false` podľa typu
  a mená počítadlo znakov.

### 15.5 Koniec hry (finished)

- Režimy s vlastným finále (Chameleón vrátane posledného kola
  a najlepšieho chameleóna, Čmáranica, Hádaj kto, Na jednej vlne,
  Neprezraď!, Kvíz) ukazujú len svoje finále so zdieľaním výsledku
  ako obrázok a odvetou — generická karta **ODHALENÉ** a druhé
  (textové) zdieľanie sa pri nich nezobrazujú.
- Klasika a Hádaj slovo: karta ODHALENÉ + víťaz (pri remíze rozstrel,
  kap. 8.6; bez bodov neutrálny text), zdieľanie výsledkov večera
  (share alebo kopírovanie), rebríček kola a pri `round > 1` celkové
  poradie večera, v klasike nedokončené úlohy a feed „Ako to celé
  bolo" s reakciami; hostiteľ môže spustiť odvetu s tou istou
  partiou.

---

## 16. Bezpečnosť a tajnosť

- **Token je jediná autentifikácia.** Token sa generuje náhodne
  (`Math.random` + čas, base36) a ukladá sa do `localStorage` zariadenia.
  Kto pozná token, je daný hráč. Token sa nikdy nezobrazuje v UI.
- **Misia sa vracia len lovcovi** (a to len jeho vlastná, aktuálna).
  Cieľ vidí text misie len v `incoming` (keď má potvrdiť).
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
5. **Knižnica úloh:** 3150 šablón je súčasťou kódu
   (`MISSIONS`). Pri prestavbe ju preniesť ako dátový asset
   (JSON / seed); vlastné slová partie zostávajú v DB.
6. **Doména:** cieľom je nasadenie na `blizko.win`, kde dnes beží
   staršia slovná hra („Ako blízko si k tajnému slovu?“); nová párty
   hra ju má nahradiť až po dokončení a otestovaní.
7. **Rozsah:** žiadne prémiové funkcie, žiadne platené súkromné
   miestnosti (každá hra má vlastný kód = súkromná sama osebe),
   žiadne viazanie na lokalitu/wifi, archív len lokálny.
8. **Testovanie:** hra sa testuje živými simuláciami s vymyslenými
   menami (skripty + Playwright); testovací režim s botmi bol
   9. dec 2026 odstránený a do živej hry nepatrí.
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
  (lobby aj počas hry) a položka Upozornenia na obrazovke Viac aj mimo
  hry. Stav sa zisťuje pri načítaní appky, pri otvorení Viac aj pri
  vstupe do hry (`getPushState`); odchod z hry ho neresetuje na
  „unsupported", len ho obnoví. Systémový prompt sa ukáže len po ťuknutí
  na „Zapnúť upozornenia", nikdy automaticky. Po `granted`:
  `pushManager.subscribe` (`userVisibleOnly: true`,
  `applicationServerKey: VAPID_PUBLIC_KEY`). Vnútri hry nasleduje upsert
  do `push_subscriptions` na `(game_id, player_id)`; zapnutie z Viac bez
  hry vytvorí len odber v prehliadači a záznam do DB doplní
  `ensurePushRow` pri vstupe do hry. Stav „zapnuté" sa sleduje
  z `pushManager.getSubscription()`; pri vstupe do hry sa záznam v DB
  prípadne opraví (`ensurePushRow`). Odber v telefóne prežije aj odchod
  z hry: záznam v DB sa vymaže s hráčom (cascade), ale pri vstupe do
  ďalšej hry sa záznam obnoví (`ensurePushRow`); ak je povolenie udelené
  a odber v prehliadači chýba, vytvorí sa potichu bez promptu.
  Pri zlyhaní karta ukáže, v ktorom kroku to padlo (service worker /
  vytvorenie odberu / uloženie záznamu). Pri `denied` karta ukáže návod
  na zapnutie v nastaveniach telefónu/prehliadača.
  Na iPhone funguje push len v appke pridanej na plochu (kap. 19) — karta
  to v texte pripomína. „Nedostupné" sa ukáže len keď prehliadač push
  naozaj nepodporuje (`isPushSupported` false); vnútri hry sa karta
  vtedy nezobrazí vôbec.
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
- **Odbery patria zariadeniu** (migrácia 0017,
  `device_push_subscriptions` podľa `device_id` v localStorage):
  po zrušení hier odber ostane a správa všetkým zariadeniam ide
  poslať aj bez bežiacej hry. Karta upozornení v hre sa dá trvalo
  skryť tlačidlom „Nezobrazovať znova" (`blizko.pushcard.hidden`);
  vo Viac → Upozornenia ostáva dostupná.
- **Obmedzenia:** push notifikácia nie je natívny hovor — na zamknutej
  obrazovke je to banner s tlačidlami, nie celoobrazovková obrazovka hovoru.
  Doručenie závisí od prehliadača a systému; na iOS len v nainštalovanej PWA.

## 19. Pridanie appky na plochu

- Položka **📲 Pridať na plochu** v záložke Viac (kap. 15.1).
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

---

## 20. Režim 🦎 Chameleón (od 11. 12. 2026)

Impostor hra: jeden hráč je chameleón a ako jediný **nevie tajné slovo**.
Ostatní ho musia odhaliť — a chameleón sa musí tváriť, že slovo pozná.
Rozhodnutia z brožúry „Brožúrka – Chameleón" (11. 12. 2026, 35× áno, 1× nie)
prebíjajú návrh v1 tam, kde sa líšia.

### 20.1 Pravidlá

- **Hráči:** 3–10, štart len hostiteľ.
- **Slovo:** appka vyberie tajné slovo z kategorizovanej knižnice
  (`src/data/chameleonWords.ts`, 2764 slov: zviera 458, jedlo 603,
  miesto 545, osoba 510, vec 648; 235 slov bez jasnej kategórie sa
  do Chameleóna nedostane). Slovo „chameleón" je z výberu vylúčené
  (aj ako vlastné slovo partie, aj bez diakritiky) — tajným slovom
  nesmie byť zviera chameleón (Daniel 11. 12. 2026); v knižnici pre
  ostatné hry ostáva. Karta každého hráča je od začiatku kola
  rozmazaná a obsah sa ukáže len počas podržania. Chameleón vidí **len kategóriu**
  (zviera / vec / jedlo / miesto / osoba), nie slovo.
- **Obtiažnosť (F11):** Ľahké (krátke slová) / Mix (celá knižnica) /
  Ťažké (dlhé slová) — dĺžka podľa `difficultyForWord` z `game.ts`;
  predvolená Mix. Nastavuje hostiteľ v lobby.
- **Nápovedy:** každý po rade povie nahlas **presne jedno slovo**
  (R6 A). Poradie ukáže appka (zoznam, aktuálny hovoriaci zvýraznený,
  F6 A). Posun „Ďalšia nápoveda" môže ťuknúť ktokoľvek, s potvrdením
  (F2 A). Tlačidlo „Hlasovať" ukončí diskusiu skôr (R7 poznámka),
  tiež s potvrdením. Žiadne časomiery (F3 A, F4 A).
- **Hlasovanie:** tajné do konca (F1 A), hlasuje sa za kohokoľvek
  okrem seba; kliknutie pri hlase; pripomienka zvukom + vibráciou
  po 30 s nehlasujúcim (F5 A). Remíza → druhé kolo nápoved + nové
  hlasovanie (R5 A); druhá remíza po sebe → náhodný obvinený
  spomedzi remizujúcich. Chytený chameleón v druhom hlasovaní
  nehlasuje — tlačidlá sa mu nezobrazia (server to odmietal už
  predtým, UI to od 11. 12. 2026 aj skrýva).
- **Obvinený je chameleón:** jeden pokus uhádnuť slovo — napíše ho
  do appky, tá ho sama skontroluje bez diakritiky a veľkých písmen
  (F8 A, R8 A). Po odpovedi tlačidlo „Pokračovať" na okamžitý prechod
  (R1 poznámka). Uhádne → chameleóni vyhrávajú kolo. Neuhádne →
  vyhrávajú hlasujúci (alebo, pri dvoch chameleónoch, ide sa rovno
  do druhého hlasovania spomedzi zostávajúcich).
- **Obvinený nie je chameleón:** chameleóni vyhrávajú kolo hneď,
  slovo sa odhalí.
- **Dvaja chameleóni (R4 A):** len pri 8+ hráčoch, voľba partie
  v lobby (predvolené 1). Treba chytiť oboch; po chytení prvého
  (neuhádol) sa odhalí ako chytený a ide sa rovno do druhého
  hlasovania bez nového kola nápoved; ak ktorýkoľvek chytený uhádne
  slovo, chameleóni vyhrávajú.
- **Výber chameleóna (R7 B):** spravodlivá rotácia — každý raz, kým
  sa neprejde celé kolo; sledujú sa počty v `chameleon_state`,
  vyberá sa spomedzi hráčov s najmenším počtom, pri remíze náhodne
  (vzor: `pickDescriber` v `game.ts`).
- **Cieľové skóre (R3 B, R11):** 5 / 10 / 15 / 20, predvolené 10,
  na výber pred hrou. Remíza na konci = zdieľaná výhra dvoch
  víťazov (R12 zamietnuté — žiadny rozstrel).

### 20.2 Bodovanie (jednotný vzorec)

- Hlasy sa zaznamenávajú za každé hlasovanie v kole.
- Chameleón(i) dostanú **+1 za každého hráča**, ktorý v žiadnom
  hlasovaní kola nehlasoval za chameleóna (oklamaní) — R1 C + R2 C.
- Hráči, ktorí hlasovali za chameleóna, dostanú **+1 LEN vtedy**,
  keď kolo vyhrajú hlasujúci (všetci chameleóni chytení a žiaden
  neuhádol slovo); keď vyhrajú chameleóni, správni hlasujúci
  nedostanú nič.
- Po každom kole kontrola cieľového skóre (`total_points`, ako
  v Hádaj slovo) — pri dosiahnutí finále.

### 20.3 Priebeh kola

1. Rozdanie: všetci rovnaká diskrétna karta — kategória viditeľná
   všetkým, obsah rozmazaný, podržať na odhalenie. Chameleónovi sa
   po podržaní ukáže „Si chameleón" namiesto slova a v rohu
   kartičky má malú červenú bodku ako diskrétny znak. Žiadny červený
   baner (zrušené 11. 12. 2026 — prezrádzal chameleóna cez stôl);
   obrazovka chameleóna vyzerá zvonku rovnako ako ostatné (D11).
   Animácia: chameleón vystrelí jazyk a chytí muchu (D3 A).
2. Nápovedy po rade, potom hlasovanie.
3. Obvinenie a prípadné uhádnutie slova.
4. Odhalenie: veľké slovo s konfetami (D8 A), kto bol chameleón,
   kto hlasoval správne, body; fanfára (D6 B). Tlačidlo
   „Ďalšie kolo" (hostiteľ).
5. Finále (D12): víťaz s veľkým chameleónom a korunou, poradie
   všetkých hráčov, „najlepší chameleón večera" (kto najviac kôl
   prežil neodhalený), zdieľanie výsledku ako obrázok, rematch
   (hostiteľ, rovnaká partia, nový chameleón a slovo, F10 A).

### 20.4 Odchody (F9 C)

- Chameleón odíde počas kola → kolo sa zruší bez bodov a začne nové
  s novým chameleónom (neprezradiť, že odídený bol chameleón).
- Bežný hráč odíde → kolo sa dohrá bez neho (nápoveda preskočená,
  hlas prepadne).
- Hostiteľ odíde → hostiteľom najskôr pripojený zostávajúci.
- Počet klesne pod 3 počas hry → hra sa pozastaví a čaká na návrat
  hráča (kolo vrátane hlasovania ostáva zachované); hostiteľ môže
  hru ukončiť.
- Odídu všetci → hra sa vymaže (existujúce správanie).

### 20.5 Dátový model

- `games.mode = 'chameleon'`; `games.target_score` (5/10/15/20);
  `games.duration_seconds = null` (bez časomiery).
- `games.chameleon_state` (jsonb, migrácia 0012):
  `{ version, phase: 'lobby'|'clues'|'voting'|'accused'|'reveal'|'finished',
  chameleonIds, word, category, clueOrder, clueIdx, clueRound, votes,
  votedForChameleon, round, chameleonCounts, survivedRounds, difficulty,
  chameleonCount, caughtIds, accusedId, guessResult, chameleonWon, lastPoints }`.
  Stav sa zapíše už pri vytvorení hry (`emptyChameleonState()`,
  fáza `'lobby'`) — lobby preto vidí nastavenia hneď a nesvieti
  falošné varovanie o migrácii (oprava 11. 12. 2026: `createGame`
  predtým stav neinicializoval a lobby nastavenia nezobrazila).
- `custom_words.category` (text, migrácia 0012): pri pridávaní
  v chameleónovej hre povinný výber kategórie; vlastné slová bez
  kategórie sa v Chameleónovi nepoužijú.
- Body: `players.total_points` (ako v Hádaj slovo); slová bez
  opakovania v hre, prefix `c:` v `dealt_words`.
- Tajnosť je serverová: `getState` vráti slovo len ne-chameleónom
  (v 'reveal'/'finished' všetkým) a mená chameleónov len po odhalení.
- Bez migrácie 0012: `getState` vráti `chameleon: null` a štart
  chameleónovej hry ukáže zrozumiteľnú slovenskú hlášku
  (`CHAMELEON_MISSING_MIGRATION_MSG`), nie pád.

### 20.6 Dizajn a zvuky

- Zelená téma D1 A (tmavozelená `#14532d` → svetlozelená `#22c55e`),
  tlačidlá tmavozelené `#166534` (D9 A), logo „🦎 Chameleón"
  farebné písmená s tieňom ako ?BLIZKO! (D10 A).
- Maskot: trojica malých chameleónov na domove (D2 B); doodles len
  chameleónie (v2 §4: malí chameleóni, listy/konáriky, muchy, oči).
- Zvuky (Web Audio, `src/lib/sounds.ts`): rozdanie šuchnutie,
  chameleón tichý tón + vibrácia, cinknutie na rade, kliknutie pri
  hlase, dramatický tón keď odhlasujú všetci, fanfára pri odhalení,
  temnejší tón keď vyhrá chameleón, fanfára vo finále.

## 21. Dávka 1 opráv z revízie (11. 12. 2026)

Kritické opravy pred večerným testom (K1–K6, B1, B2, B4–B7, B9, B16,
C2 len text, C6, C10, C11). Danielove rozhodnutia: všetko opraviť okrem
E2 (návrat len kódom+menom ostáva, bez PINu) a E3 (odídený vo finále/
archíve neostáva, história ostatných sa nemaže).

- **K1 Chameleón hlasovanie:** pri odchode hráča sa zneplatnia aj hlasy
  NA neho — dotknutí hlasujú znova, hlasovanie sa nezasekne. Hostiteľ má
  „Anulovať kolo" vo všetkých fázach (nápovedy, hlasovanie, obvinenie).
- **K2 história večera:** odchod/kick maže len aktívne/čakajúce misie;
  dokončené/vzdané misie, reakcie aj vlastné slová ostávajú. Hráč sa
  nemaže, len deaktivuje (`players.active=false`) — mená v histórii sa
  zobrazujú z jeho záznamu, v poradiach/archíve odídený nie je (E3).
  Žiadna migrácia nebola potrebná. Tým sa mení kap. 11.4 bod 1 a 6:
  odchod je trvalý (návrat kódom+menom odídeného nenájde, v lobby sa
  môže pripojiť ako nový hráč s rovnakým menom).
- **K3 Hádaj slovo:** po odchode, ak nezostal aktívny hádajúci, slovo sa
  uzavrie ako neuhádnuté s odhalením (stav `done`, auto-štart ďalšieho
  slova po 10 s ako pri bežnom odhalení).
- **K4 Chameleón:** odchod obvineného chameleóna pred hádaním = slovo
  neuhádol, partia vyhráva kolo (body správnym hlasujúcim). Ak už
  uhádol, výhra platí; ak neuhádol a zostal druhý chameleón, nasleduje
  druhé hlasovanie ako po tlačidle Pokračovať.
- **K5 návrat hráča:** `rejoinGame` vydá nový token (staré zariadenie
  prestane fungovať); ostatným sa zmení odtlačok session hráča
  (`returnStamp`, token sa neposiela) a appka ukáže toast
  „X sa vrátil do hry". Žiadny PIN (rozhodnutie Daniela). Tým sa mení
  kap. 11.5: nevracia sa existujúci token, ale nový.
- **K6 QR/deep link/zdieľanie:** QR v lobby kóduje
  `https://blizko.win/?code=XXXX`; appka parameter `code` predvyplní a
  otvorí pripojenie (skener v appke rozumie URL aj starému QR len
  s kódom). Zdieľaný text obsahuje odkaz aj správny názov tlačidla
  „Pripojiť sa kódom"; FAQ aktualizované.
- **B1 výmena slova (Hádaj slovo):** len na začiatku slova — pred prvým
  posunom otázky a pred vypadnutím kohokoľvek (server aj UI); vypadnutých
  tak výmena neoživí.
- **B2 nastavenia režimov:** cieľové skóre sa drží zvlášť pre Hádaj slovo
  a Chameleóna (UI) a normalizuje sa aj pri vytvorení hry (server):
  „Bez cieľa" patrí len do Hádaj slovo, Chameleón bez platného cieľa
  dostane 10, hodnota mimo ponuky režimu sa vráti na 10. Odveta nuluje
  body vo všetkých režimoch (Hádaj slovo dovtedy body nenulovalo;
  klasika nuluje body kola, celkové body večera ostávajú).
- **B4 varovanie pri odchode:** potvrdenie znie „Naozaj odísť? Do tejto
  hry sa už nebudeš môcť vrátiť." (návrat po odchode rieši až D1).
- **B5 nedokončené úlohy:** finále klasiky ukazuje sekciu „Nedokončené
  úlohy" — aktívne/čakajúce úlohy aktuálneho kola (kto lovil koho a čo).
- **B6 skrytá úloha:** tajná úloha je predvolene rozmazaná, oko ju ukáže;
  voľba sa pamätá pre konkrétnu misiu (localStorage
  `blizko-mission-hidden`), takže skrytie prežije reload a nová misia
  začína znova skrytá.
- **B7 posledné kolo Chameleóna:** finálová karta ukazuje odhalenie
  posledného kola (slovo, chameleón, výsledok, body).
- **B9 ďalšie slovo:** spustiť ho vie opisujúci aj hostiteľ (auto-štart
  aj tlačidlo).
- **B16 potvrdenia:** výmena úlohy aj nárok („Podarilo sa mi to!") majú
  potvrdenie — nárok prezradí úlohu cieľu, preto sa potvrdzuje tiež.
- **C2:** na domove pri mriežke je text „Ťukni na hru" (nič iné na
  dlaždiciach sa nemenilo — rozhodnutie Daniela).
- **C6:** karta Upozornenia sa v Hádaj slovo a Chameleónovi nezobrazuje
  (len klasika a Viac).
- **C10/C11 texty:** gramatika štatistík/archívu/bodov, „+1 bod",
  „párty", úvodzovky, placeholder mena „Napr. Ferko"; zmazané meta vety
  (podnadpis Viac, pätička domova, „Nič netreba rozbaľovať na domove");
  push návod odkazuje na Viac, O hre opisuje všetky režimy, lobby
  „Režim: ?BLIZKO!", žargón „nárok" nahradený „Keď ťa niekto nachytá",
  obtiažnosť slov vysvetlená jednou vetou. „Verzia 1.0.0" bola natvrdo
  v kóde — odstránená.

## 22. Režim 🎨 Čmáranica — kreslenie a hádanie (od 11. 12. 2026)

Štvrtý hrateľný režim; zapĺňa jednu dlaždicu „Nová hra" na domove
(mriežka ostáva 9 dlaždíc). Návrh `navrh-rezimu-kresli-a-hadaj-v1.md`,
rozhodnutia z brožúry `brozurka-kresli-a-hadaj` návrh prebíjajú.

### 22.1 Pravidlá (rozhodnutia Daniela)

- **2–10 hráčov** (R1 B). Kresliaci si vyberá **z troch slov za 1/2/3
  body**, na výber má **15 s**, potom sa vezme stredné (R2 A).
- **Čas kola 45/60/90 s**, predvolené 60, nastavuje hostiteľ v lobby
  (R3 B). **Cieľové skóre 5/10/15**, predvolené 10 (R8 A).
- **Hádanie písaním v appke** (R4 B): appka porovná tip so slovom bez
  diakritiky, veľkých písmen a medzier. **Nesprávny tip = 5 s zákaz**
  ďalšieho tipu (R5 A); nesprávne tipy sa ukazujú partii.
- **Body bez bonusu** (R6 B): hádajúci body slova, kresliaci **+1**,
  ak niekto uhádne. Nikto neuhádne = nikto neboduje, slovo sa odhalí.
- **Nápoveda voliteľná v lobby** (R7 C + poznámka Daniela): žiadna /
  kategória + počet písmen (predvolená podľa návrhu) / navyše prvé
  písmeno v polovici času kola.
- **Spravodlivá rotácia kresliaceho** (R9 A, počítadlo ako opisujúci
  v Hádaj slovo; predchádzajúci kresliaci až ako posledná možnosť).
- Tri zakrúžkované pravidlá (R10): „Žiadne písmená ani čísla",
  „Kresliaci nerozpráva", „Tip platí len po odoslaní v appke".
- **Remíza na cieli = rozhodujúce kolo kreslenia medzi remizujúcimi**
  (F9 C): kreslia a hádajú len remizujúci, body platia ako v bežnom
  kole; kým je na vrchole remíza, rozhodujúce kolá pokračujú. Ak
  odídu všetci remizujúci okrem jedného, vyhráva ten, čo ostal.
- Odhalenie kola: slovo, kresba, kto uhádol a za koľko sekúnd, body;
  ďalšie kolo tlačidlom (kresliaci/hostiteľ) aj automaticky po 10 s.

### 22.2 Funkcie

- **Živá kresba cez Supabase Realtime Broadcast** na existujúcom kanáli
  hry `blizko-${gameId}` (F1 A), bez zápisu do DB počas kola: ťahy
  v dávkach ~70 ms, súradnice normalizované 0–1000, guma = biely ťah,
  „Vymazať všetko" = broadcast príkaz. Obnovený/neskorý hráč si vyžiada
  **snapshot** a kresliaci pošle všetky ťahy naraz; lokálna kópia ťahov
  v localStorage prežije obnovenie stránky.
- **Nástroje** (F2): 8 farieb, 2 hrúbky, guma, vymazať všetko
  (s potvrdením). Plátno ako list papiera (D6), kresba vzniká plynulo.
- **Galéria kresieb vo finále + zdieľanie ako obrázok + archív** (F3):
  ťahy sa do stavu hry uložia až po skončení kola (nahrá ich kresliaci,
  prípadne hostiteľ z lokálnej kópie), galéria drží posledných 24 kôl;
  do lokálneho archívu ide posledných 12 kresieb so zriedenými ťahmi.
- **Vlastné slová partie s kategóriou** (F4): kategória osoba sa
  nekreslí; autor vlastného slova ho nedostane na kreslenie. V ponuke
  je najviac jedno vlastné slovo, na pozícii podľa jeho náročnosti.
- **Obtiažnosť Ľahké/Mix/Ťažké v lobby** (F5): posúva ponuku slov
  k ľahším/ťažším, body 1/2/3 podľa pozície ostávajú.
- **Štatistiky finále** (F6): najrýchlejšie uhádnutie, najlepší
  kresliaci (najviac uhádnutých kresieb), najvtipnejšia neuhádnutá
  kresba. **Odveta** (F7) ako v ostatných režimoch — nastavenia
  z lobby ostávajú, body aj galéria sa nulujú.
- **Tímy pri 6+ hráčoch** (F8, voliteľné nastavenie v lobby): dva tímy
  striedavo podľa poradia pripojenia, kresliaci kreslí len pre svoj tím
  (druhý tím plátno nevidí a neháda), tímy sa v kreslení striedajú,
  tím získava body slova +1 za kresliaceho, cieľ platí pre tímové
  skóre; remíza tímov na cieli = rozhodujúce kolo (kreslí druhý tím).
  Pri menej ako 6 hráčoch hra beží bez tímov. Plátno sa druhému tímu
  skrýva v UI — ťahy technicky tečú broadcastom všetkým (dôvera partie
  pri stole, ako pri ostatných tajnostiach v klientskom kóde).

### 22.3 Slová

`src/data/kresliWords.ts` odvodené z `chameleonWords.ts`: kategórie
zviera/vec/jedlo/miesto, **bez kategórie osoba** a bez slov bez
kategórie — spolu **2255 kresliteľných slov**. Náročnosť 1–3 z dĺžky
slova, miesto o stupeň ťažšie (pooly 541/1053/661). Slová sa v rámci
večera neopakujú (prefix `k:` v `dealt_words`).

### 22.4 Technika a tajnosť

- **Migrácia 0013** (`supabase/migrations/0013_kresli_state.sql`):
  `games.kresli_state` jsonb + `games_mode_check` rozšírený o `'kresli'`.
  Stav sa zapíše už pri vytvorení hry (fáza `lobby`) — poučenie
  z Chameleóna. **Pred migráciou** je kód bezpečný pre ostatné režimy
  a vytvorenie Čmáranice skončí zrozumiteľnou hláškou
  `KRESLI_MISSING_MIGRATION_MSG`, nie pádom; `getState` vracia
  `kresli: null`.
- **Tajné slovo aj ponuka troch slov sa posielajú len kresliacemu**
  (`kresliView`, vzor `chameleonView`); hádajúci dostanú len nápovedu
  podľa nastavenej úrovne, prvé písmeno až v polovici času.
- Fázy: `lobby → picking → drawing → reveal → finished`. Lenivé
  uzavretie po čase v `getState` (polling): výber po 15 s → stredné
  slovo, kolo po čase → odhalenie bez bodov. Prechody sú verziou
  strážené (`updateKresli`), boduje len prvé uzavretie kola.
- Odchody: kresliaci odíde počas kola → kolo sa zruší bez bodov
  a kreslí ďalší (rovnaké číslo kola, nové `roundSeq` vyčistí plátna);
  hádajúci odíde → hrá sa ďalej, ak nemá kto hádať, kolo sa uzavrie
  bez bodov; pod 2 hráčov sa hra pozastaví (časovače zmrazené) a čaká
  na návrat. Hostiteľ má „Anulovať kolo".
- Body v `players.total_points` ako Hádaj slovo/Chameleón.

### 22.5 Dizajn

Tyrkysová téma (D1 A, `#0f766e → #2dd4bf`, tlačidlá `#0d9488`, akcent
zlatá), maskot **štetec s tvárou a kvapkou** (D2 A, vlastné SVG), logo
biele písmená s farebnými škvrnami od farby (D3 B), názov **Čmáranica**
(D4 C), doodles štetce/palety/čmáranice (D5), plátno ako list papiera
(D6), animácia odhalenia — prelistovanie skicára, slovo vyskočí,
konfety (D7). **Žiadne zvuky pre tento režim** (D8 NIE) — `sounds.ts`
sa nemenil.

## 23. Režim 🕵️ Hádaj kto — duel pre dvoch (od 11. 12. 2026)

Návrh: `navrh-rezimu-hadaj-kto-v1.md`; rozhodnutia z brožúry
`brozurka-hadaj-kto` (D1–D8, R1–R10, F1–F12) prebíjajú návrh tam, kde
sa líšia. Dlaždica „Hra pre dvoch" je po nasadení hrateľná **Hádaj kto**
(🕵️, 2 hráči, magenta); stránka režimu, pravidlá aj pripojenie kódom
sú súčasťou nekonečného karuselu stránok aj pravidiel (kap. 15.1,
poradie ?BLIZKO! → Hádaj slovo → Chameleón → Hádaj kto → Čmáranica).

### 23.1 Pravidlá (rozhodnutia Daniela)

- **Presne 2 hráči** (R1 A: mriežka 24 postáv 4×6); tretí sa
  nepripojí („Hádaj kto je už plná — hrajú len dvaja hráči.").
  Lobby: kód + QR, nastavenia hostiteľa (cieľové skóre, tematická
  sada), štart až pri dvoch hráčoch.
- **Tajný výber** obaja naraz z mriežky + tlačidlo **Náhodná** (R2 A);
  **rovnaká postava oboch je povolená** (R3 A) — appka výber nikdy
  neodmietne kvôli súperovi, nič sa neprezradí.
- **Otázky sú ústne áno/nie, nič sa nepíše.** Odpovedajúci ťukne
  **ÁNO/NIE** a tým posunie ťah (R4 A); otázka sa započíta
  pýtajúcemu (interne). Indikátor ťahu + počet zostávajúcich
  podozrivých na vlastnej doske.
- **Hádam!** namiesto otázky: výber postavy + potvrdenie, kontrola
  proti súperovmu výberu prebehne v `guessHadajKtoCharacter`
  (klient výsledok vopred nepozná). **Nesprávne hádanie = okamžitá
  prehra kola** (R5 A), bod má súper. Správne = výhra kola +1 bod
  a **+1 bod navyše za uhádnutie do 5 otázok vrátane** (R8 A, víťaz
  kola môže dostať 2 body).
- **Cieľové skóre 5/10/15** ako ostatné režimy, predvolené 10 (R6 B).
  **Prvé kolo začína náhodne, ďalšie porazený** (R7 A). **Bez
  časomiery** (R9 A, `duration_seconds` je vždy null).
- **Explicitný odchod** (R10 B): zostávajúci vyhráva len aktuálne
  kolo (+1 bod, ak kolo bežalo), zápas sa ukončí **bez celkového
  víťaza** (`endedByLeave`, archív bez víťaza, žiadna odveta).
  V lobby odchod zápas neukončí — zostávajúci čaká na nového súpera.
  Výpadok spojenia odchod nie je; session aj sklopená doska sa obnovia.
- Po kole odhalenie oboch postáv, body a skóre; **Ďalšie kolo**
  ťukne ktorýkoľvek z dvojice. Pri cieli finále so štatistikami
  a tlačidlom **Odveta** (F9 A, rovnaká dvojica, spúšťa hostiteľ
  ako rematch ostatných režimov; body aj štatistiky na nulu, sada
  ostáva, nová zostava, začína náhodne).

### 23.2 Postavy a funkcie

- **Generované zostavy + tematické sady (F1 B + C):** každé kolo nová
  zostava 24 postáv z kombinácií čŕt (`src/data/hadajKtoCharacters.ts`),
  hostiteľ v lobby vyberá sadu **Krčmová partia / Športovci /
  Rozprávkové postavy** (mená, paleta odevu a tematický doplnok:
  motýlik/šál/retiazka, čelenka/medaila/číslo na drese,
  koruna/mašľa/špicaté uši). Generovanie je vyvážené kvótami
  z návrhu kap. 2.2 (12 žien + 12 mužov; vlasy 6/6/5/3/2/2, dlhé 8,
  okuliare 8, pokrývka 17/2/2/3, brada 5, fúzy 5, náušnice 6,
  tmavšia pleť 6, odev 5/5/5/4/5, pehy 6, úsmev so zubami 8,
  doplnok 8), každá postava je jedinečná kombinácia čŕt a obaja
  hráči majú tú istú zostavu (roster + seed uložené v stave).
  Mená sú vymyslené. **Žiadne fotky/vlastné postavy (F10 NIE).**
- **Parametrické SVG tváre** z čŕt (`CharacterFace` v `App.tsx`),
  žiadne externé obrázky.
- **Poradie tvárí premiešané na každom telefóne inak** (F2 B),
  stabilné pre hráča počas kola (seed z hry, rozdania a id hráča).
- **Sklápanie len ručné ťukaním, dá sa vrátiť** (F3 A); doska je
  čisto lokálna v `localStorage` (kľúč podľa hry, rozdania a hráča),
  súper ju nevidí a server ju nepozná.
- **Počítadlo otázok skryté počas hry, ukáže sa až vo finále**
  (F4 B; interné počítanie pre bonus a štatistiky áno).
  **Žiadny záznam odpovedí v UI** (F5 C). **Ticho pri sklápaní
  (D7 C) aj pri ÁNO/NIE (F6 C).** **Vibrácia pri tvojom ťahu** (F7 A).
- **Finále (F8 A):** priemerný počet otázok na kolo (aj na hráča),
  najrýchlejšie kolo (najmenej otázok spolu) a zdieľanie výsledku
  ako obrázok (canvas, vzor Chameleóna).
- **Emoji reakcie ako v klasike** (F11 A): rad emoji, súperovi sa
  ukáže bublina s reakciou (posledná reakcia v stave, `seq`).
- **Podržaním tváre črty textom** (F12 A; ťuknutie = sklopenie/
  výber, podržanie 450 ms = črty; vlastná pripnutá postava sa
  podržaním odrozmaže, D5 A).

### 23.3 Technika a tajnosť

- **Migrácia 0014** (`supabase/migrations/0014_hadajkto_state.sql`):
  `games.hadajkto_state` jsonb + `games_mode_check` rozšírený
  o `'hadajkto'` popri classic/guess/chameleon/kresli. Stav sa zapíše
  už pri vytvorení hry (fáza `lobby`). **Pred migráciou** je kód
  bezpečný pre ostatné režimy a vytvorenie/štart Hádaj kto skončí
  zrozumiteľnou hláškou `HADAJKTO_MISSING_MIGRATION_MSG`, nie pádom;
  `getState` vracia `hadajkto: null`.
- Fázy: `lobby → picking → playing → reveal → finished`. Prechody sú
  verziou strážené (`updateHadajKto`, vzor `updateKresli`), boduje
  len prvé uzavretie kola. Body v `players.total_points` aj
  `players.score` (vzor ostatných režimov; `getState` berie
  `total_points`). Pri cieli vždy vedie víťaz kola (boduje len on),
  remíza zápasu nemôže vzniknúť.
- **Tajný výber sa v UI posiela len vlastníkovi** (`hadajKtoView`:
  `myPickId`; súperov `opponentPickId` až v reveal/finished, počty
  otázok a štatistiky až vo finále) — známy kompromis celého riadku
  hry (kap. 16) sa nezhoršuje. Akcie: `createGame('hadajkto')`,
  `joinGame` (strop 2), `updateHadajKtoSettings`,
  `pickHadajKtoCharacter`, `answerHadajKtoQuestion`,
  `guessHadajKtoCharacter`, `nextHadajKtoRound`, `reactHadajKto`,
  `rematch`, odchod (R10 B).

### 23.4 Dizajn

Magenta s neónovými akcentmi (D1 C, `#86198f → #e879f9`, neónová
tyrkysová), maskot **detektív s lupou** + farebné logo 🕵️ Hádaj kto
(D2 A, vlastné SVG), doodles tváre/lupy/otázniky (D3 A), sklopená
karta **3D flip chrbtom s veľkým ?** (D4 A), vlastná postava
pripnutá hore rozmazaná (D5 A), **lupa priblíži víťaznú tvár** pri
odhalení (D6 B), primárne tlačidlá **biele s ružovým textom**
(D8 C), ÁNO zelené / NIE červené. Zvuky len existujúce
(win jingle/buzzer/finále), `sounds.ts` sa nemenil.

## 24. Režim 🪜 Slovné schody — sólo hra (od 11. 12. 2026)

### 24.1 Pravidlá (rozhodnutia Daniela)

- **1 hráč, čisto lokálne** — hra nevytvára záznam v DB, nemení
  `daily_stats`, funguje aj offline. Denná úloha, štatistiky,
  história, použité rebríky a nastavenia sa ukladajú len do
  `localStorage` telefónu (`blizko.schody.*.v1`).
- Cieľ: od štartového slova k cieľovému zmenou **práve jedného
  písmena** v každom kroku; každé medzislovo musí byť v slovníku.
  Dĺžka slov 3/4/5 na výber, obtiažnosť Ľahká/Stredná/Ťažká,
  počet úloh v hre 1/3/5 (predvolene 5), voliteľný časový limit
  (bez limitu / 5 min na úlohu / 60 s na krok).
- Kontrola slov: slovník **sk_SK** (14 945 slov 3–5 písmen,
  schválený variant „všetky slovenské slová"); zadávanie je
  zhovievavé k diakritike („macka" → „mačka"). 360 vopred
  vygenerovaných rebríkov, štart aj cieľ z pôvodnej 1500-slovnej časti
  knižnice (knižnica má od 11. 12. 2026 spolu 3000 slov).
- **Bez bodovania, bez páru, bez titulov** (Daniel odmietol).
  Nápoveda ukáže ďalší krok najkratšieho riešenia.
- **Denná úloha** (rovnaká pre všetkých, dĺžka rotuje 3/4/5),
  **voľné schody** (vlastný štart aj cieľ), štatistiky vrátane
  série dní a grafu 14 dní, história s detailom (vlastné aj
  najkratšie riešenie), zdieľanie výsledku ako obrázok.
- Dizajn prepínateľný **Zoznam / Schody / Cesta** (Daniel chcel
  aj možnosť C navyše), zvuky len existujúce (`sounds.ts`).

### 24.2 Technika a dizajn

- Komponent `src/components/SlovneSchody.tsx` sa načítava
  **lazy** (`React.lazy`) až po otvorení hry — slovník
  (`src/data/slovneSchody.ts`, ~139 kB) je v samostatnom chunku
  a nespomalí štart ostatných hier. Logika
  `src/lib/slovneSchody.ts` (BFS najkratšia cesta, graf susedov
  s lenivým cache per dĺžka slova).
- Žiadna migrácia DB. Dlaždica „Slovné schody" (1 hráč) je
  hrateľná, hra je v nekonečnom karuseli stránok aj pravidiel
  v poradí …Chameleón → Slovné schody → Hádaj kto…; počas
  hrania sa karusel swipeom neprepne.
- Oranžová téma podľa dlaždice (`#fdba74 → #ea580c`), logo
  🪜 Slovné schody, doodles písmená/schody.

## 25. Režim 💭 Na jednej vlne (od 11. 12. 2026; do 13. 12. 2026 Asociácie)

### 25.1 Pravidlá (rozhodnutia Daniela z brožúry brozurka-nove-hry-2)

- **3–10 hráčov.** Appka ukáže slovo z celej knižnice 3000 slov vrátane
  abstraktných (A4 A), kategória sa neukazuje (AF6 B). Každý tajne napíše
  **jedno slovo** — prvú asociáciu; čas na písanie 20/30/45 s, predvolene
  30 (AF7 A). Kto nenapíše, kolo vynechá.
- Odhalenie zoskupí zhody. Bodovanie **A1 B**: bod za každého zhodného
  hráča (zhoda s jedným = 1, s dvoma = 2, jedinečná = 0). Podobné tvary
  appka spája podľa koreňa slova (A5 C, `asociacieStem` — normalizácia bez
  diakritiky + orezanie bežných koncoviek); pri nezhode môže hostiteľ raz
  za kolo uznať bod navyše (poznámka Daniela).
- Dĺžka **A2 C**: cieľové skóre 10/15/20 (predvolene 15) alebo počet kôl
  10/15/20 (predvolene 15) — voľba v lobby. Remíza na konci: rozhodujúce
  kolo remizujúcich (A3 B), opakuje sa, kým sa nerozhodne.
- Finále: víťaz, najoriginálnejší hráč (AF3, najviac jedinečných
  asociácií), najväčšia zhoda večera, zdieľanie výsledku ako obrázok
  (AF4), odveta (AF5). Bez vlastných slov partie (AF1 NIE) a bez dvojice
  na rovnakej vlne (AF2 NIE).
- Odchod hráča: hra beží ďalej; pod 3 hráčmi sa pozastaví (časovač
  písania zmrazený) a čaká na návrat. Hostiteľ sa presúva na najskôr
  pripojeného.

### 25.2 Technika a dizajn

- Režim `asociacie`, stav v `games.asociacie_state` (JSONB, migrácia
  0015), zapísaný už pri vytvorení hry. Fázy lobby/writing/reveal/
  finished; uzavretie kola po čase je lenivé (polling), body sa zapisujú
  do `players.total_points` aj `score`. Odpovede ostatných sa do
  klientského pohľadu dostanú až v reveal/finished.
- Dizajn: modrofialová s hviezdami (AD2 C), maskot iskriaci mozog
  (AD1 C, vlastné SVG), doodles bubliny/hviezdy, pri odhalení zhody len
  vibrácia (AD3 B).

## 26. Režim 🤐 Neprezraď! (od 11. 12. 2026)

### 26.1 Pravidlá (rozhodnutia Daniela)

- **4–10 hráčov, dva tímy** (N1 A — pod 4 sa nedá hrať). Hostiteľ v lobby
  rozdeľuje tímy (ťuknutím alebo náhodne), tímy majú vlastné názvy
  (NF2 A, predvolene Červení/Modrí), cieľ 15/20/30 (predvolene 20), čas
  ťahu 45/60/90 s (NF3 A, predvolene 60), obtiažnosť kariet
  Ľahké/Mix/Ťažké.
- Opisujúci (férová rotácia v tíme) dostane kartu: **slovo + vždy 5
  zakázaných slov** (N2 A). Tú istú kartu vidí strážca zo súperného tímu
  (férová rotácia), ostatní kartu nevidia. Opisovanie aj hádanie je
  ústne. Uhádnuté **+1**, povedané zakázané slovo **−1** (N5 A, hlási
  strážca), preskočenie jedno zadarmo, ďalšie −1 (N3 C). Skóre tímu
  neklesne pod nulu.
- Tímy sa striedajú, dohrá sa celé kolo (rovnaký počet ťahov). Remíza na
  cieli: rozhodujúci ťah oboch tímov po 30 s, potom dvaja víťazi (N4 A).
- Finále: víťazný tím, najlepší opisovač, najprísnejší strážca, slovo
  večera (NF4), zdieľanie výsledku ako obrázok (NF5), odveta s tými
  istými tímami (NF6), emoji reakcie počas ťahu (NF7). Bez vlastných
  slov partie (NF1 NIE).
- Odchod opisujúceho/strážcu počas ťahu: ťah sa anuluje bez bodov a
  opisuje ďalší v rotácii. Ak tím klesne pod 2 hráčov, hra sa pozastaví
  (ťah, karta aj body ostávajú, časovač zmrazený) a čaká na návrat;
  hostiteľ ju môže ukončiť.

### 26.2 Obsah, technika a dizajn

- Karty v `src/data/neprezradCards.ts`: slová z knižnice 3000, každé
  s 5 najzrejmejšími zakázanými asociáciami a obtiažnosťou
  (lahka/stredna/tazka). Karty sa v hre neopakujú, kým sa pool
  nevyčerpá.
- Režim `neprezrad`, stav v `games.neprezrad_state` (migrácia 0015).
  Fázy lobby/turn/turnEnd/finished; koniec ťahu po čase lenivý.
  Aktuálna karta sa do klientského pohľadu dostane len opisujúcemu a
  strážcovi.
- Dizajn: červená s čiernymi pruhmi ako výstražná páska (ND2 B), maskot
  zámok s očami (ND1 C, vlastné SVG), bzučiak pri zakázanom slove a
  fanfára pri uhádnutí (ND3 A).

## 27. Režim 🧠 Krčmový kvíz (od 11. 12. 2026)

### 27.1 Pravidlá (rozhodnutia Daniela)

- **2–10 hráčov, každý sám** (K3 A). Všetci odpovedajú naraz ťuknutím na
  1 zo 4 možností; čas na odpoveď 15/20/30 s (predvolene 20), odpoveď sa
  nedá zmeniť, kto neodpovie, má 0. Správna odpoveď **1 bod** (K1 B),
  séria správnych odpovedí 🔥 (KF2).
- Dĺžka **K2 C**: počet otázok 10/15/20 (predvolene 15) alebo cieľové
  skóre 5/10/15 (predvolene 10). Kategórie vždy náhodný mix (K5 A),
  obtiažnosť Ľahké/Mix/Ťažké v lobby (KF7).
- Záchranné koleso **50:50 raz za hru** pre každého (K4 A) — skryje dve
  nesprávne možnosti len tomu hráčovi.
- Remíza na konci: rozhodujúce otázky len pre remizujúcich, prvá správna
  odpoveď vyhráva; keď netrafí nikto, ďalšia otázka.
- Finále: pódium prvých troch, najlepšia kategória, najrýchlejšia
  odpoveď (KF3), zdieľanie výsledku ako obrázok (KF4), odveta (KF5).
  Appka si v telefóne pamätá nedávno videné otázky (KF6, localStorage
  hostiteľa sa v lobby pošle do stavu a pri výbere sa vynechajú).
- Odchod hráča: hra beží ďalej; ak ostane jeden, vyhráva.

### 27.2 Obsah, technika a dizajn

- Banka v `src/data/kvizQuestions.ts`: 450 otázok (110 z rozstrelu +
  340 nových) v 11 kategóriách vrátane „Krčmové zaujímavosti" (KF1),
  každá s obtiažnosťou 1–3. Správne odpovede sú v bundli — známy
  kompromis (kap. 16); do klientského pohľadu sa správna možnosť
  dostane až v reveal/finished a časový limit robí hľadanie v bundli
  nepraktickým.
- Režim `kviz`, stav v `games.kviz_state` (migrácia 0015). Fázy
  lobby/question/reveal/finished; uzavretie otázky po čase lenivé.
- Dizajn podľa KD2 a poznámky Daniela: **farba piva, stúpajúce bublinky
  a pivná pena úplne hore** (namiesto doodles), maskot sova s okuliarmi
  a krígľom (KD1 A, vlastné SVG), ding pri správnej a bzučiak pri
  nesprávnej odpovedi + tikot v posledných sekundách (KD3 A + B).

Všetky tri hry sú dlaždicami v mriežke domova 3×3 (už bez „Už čoskoro"
dlaždíc) a sú zaradené do nekonečného karuselu stránok aj pravidiel.
Bez migrácie 0015 nové hry pri vytvorení ukážu zrozumiteľnú hlášku a
ostatné režimy bežia ďalej.

## 28. Počítadlo návštevníkov (od 11. 12. 2026)

- Jednoduché súkromné počítanie: unikátne zariadenie raz za deň.
  Náhodné ID v `localStorage` (`blizko.visitor.v1`), žiadne osobné
  údaje, žiadne cookies tretích strán.
- Pri načítaní appky klient zavolá RPC `register_visit(p_visitor_id)`
  (migrácia 0016, tabuľka `daily_visitors(day, visitor_id)`), ktorá
  návštevu dňa (Europe/Bratislava) zapíše a vráti dnešný počet
  návštevníkov. Tabuľku anon priamo nečíta ani nezapisuje (RLS bez
  policy), prístup je len cez RPC (security definer).
- Pod **Viac → Štatistiky** sa zobrazí „Dnes: X návštevníkov" popri
  počte partií a hráčov. Bez migrácie 0016 appka beží normálne a
  počítadlo sa jednoducho nezobrazí.

## 29. Úvodné animácie hier (od 11. 12. 2026)

- Pri spustení každej z 9 hier (prechod lobby → playing všetkým
  hráčom, vrátane odvety; pri Slovných schodoch pri štarte úlohy)
  sa ukáže krátke intro na celú obrazovku v téme hry: maskot
  v pohybe, efekty pozadia, nápis hry s odrazom, asi 3,6 s: animácia scény, potom sa zjaví názov hry a plynulým fade/zoom prechodom sa prejde do hry.
- Ťuknutím sa preskočí; pri `prefers-reduced-motion` sa nezobrazí.
  Intro je len vizuálna vrstva nad už bežiacou hrou — nič neblokuje
  okrem vlastného ťuknutia na preskočenie.

## 30. Bot v Chameleónovi (od 11. 12. 2026)

- Keď chcú hrať iba dvaja, hostiteľ v lobby tlačidlom pridá bota
  „Robo 🤖" (dá sa aj odobrať); minimálny počet 3 sa splní
  s 2 ľuďmi + botom. Bot sa nepočíta do limitu 10 ľudských hráčov.
- Bot dostane kartu ako hráč (vrátane rotácie chameleóna), v kole
  nápovedí povie jedno slovo cez appku (príbuzné z kategórie, ako
  chameleón všeobecné), hlasuje náhodne za iného hráča a ako chytený
  chameleón háda slovo z kategórie. Ťahy vykonáva hostiteľov telefón
  s malým oneskorením; funguje aj po obnovení stránky hostiteľa.

## 31. Dávka 2 opráv z revízie (11. 12. 2026)

- **B3:** vlastné slová v Chameleónovi sa miešajú do poolu s knižnicou
  bez prednosti; autor slova nemôže byť chameleónom pre svoje slovo.
  Pridávanie počas hry ostáva povolené.
- **B8:** uzavretie kola Chameleóna najprv CAS zápisom prepne fázu na
  reveal a body pripíše len víťaz súbehu; `updateChameleon` pri
  neplatnej akcii vracia `null` (nie current).
- **B11/E7/E8:** doplnené pravidlá (bodovanie a remíza Chameleóna,
  2 chameleóni od 8 hráčov, vypadnutie/rotácia/časomiera Hádaj slovo,
  náhodné ciele klasiky), Viac vždy fialové, veta „Hra skončí, čo
  príde skôr — cieľ alebo čas" vo formulári aj pravidlách Hádaj slovo,
  tlačidlo Pripojiť sa kódom na stránkach všetkých multiplayer režimov.
- **B12/E5:** cudzie uhádnutie v Hádaj slovo vynuluje série ostatných.
- **B14:** najlepší chameleón počíta aj uhádnutie po chytení; pri
  maxime 0 sa vo finále zobrazí vysvetľujúci text.
- **B15:** výber chameleónov rozširuje pool po vrstvách podľa počtu
  chameleónstiev, kým nemá aspoň n hráčov; anulované kolo sa do
  rotácie nepočíta (dekrement počtov anulovaných chameleónov).
- **C3:** sticky lišta Spustiť hru v lobby; čakajúcim 3 zakrúžkované
  pravidlá.
- **C4:** nový nárok = toast + auto-scroll na kartu + pulzujúci okraj;
  PushCard trvalé skrytie „Nezobrazovať znova".
- **C5:** potvrdenie hlasu a hádaného slova v Chameleónovi, „Omyl —
  zrušiť prihlásenie" v Hádaj slovo (`cancelBuzz`), posun nápovedy bez
  potvrdenia pri vlastnom ťahu.
- **C7:** režimy s vlastným finále bez zdvojenej ODHALENÉ karty a
  druhého zdieľania; medaily podľa skóre, rovnaké skóre rovnaká
  medaila, 0 bodov bez medaily.
- **C8:** kontrast dlaždíc Chameleón (tmavší gradient, 🦎 v svetlom
  kruhu) a Slovné schody (tmavý text), písmo počtu hráčov 12 px,
  reveal/judge box svetlé pozadie s tmavým textom, toast 2,5 s.
- **C9/E9:** legenda 🎯/😳/🏳️ pod rebríček, archív s režimom hry
  (spätne kompatibilný), potvrdenie mazania, neutrálny text „Bez
  víťaza", input atribúty, počítadlo znakov mena, spinner načítavania.
- **C12:** prepísaná kap. 15 podľa súčasného stavu, aktualizované
  kap. 12 a 18.

## 32. Dávka 3 opráv z revízie (12. 12. 2026)

- **D1/E2/E3:** hráč sa pri odchode/kicku vo všetkých režimoch len
  deaktivuje (`players.active=false`), nikdy nemaže — body, misie
  (dokončené/vzdané), reakcie aj mená v histórii večera ostávajú.
  Návrat kódom + rovnakým menom (`rejoinGame`) nájde aj odídeného,
  reaktivuje ho s novým tokenom (ostatní vidia toast „X sa vrátil do
  hry", bez PINu) a zaradí späť do bežiacej hry: klasika = nová tajná
  úloha, Hádaj slovo = koniec poradia otázok, Chameleón = koniec
  poradia nápoved (hlasovať môže hneď, chameleónom aktuálneho kola
  nie je), Čmáranica/Neprezraď! = menší tím, Na jednej vlne/Kvíz =
  odpovedá hneď. Hostiteľstvo sa návratom nevracia. Do skončenej hry
  sa odídený vrátiť nedá a vo finále/archíve neostáva (E3). Plná hra
  (10 aktívnych, Hádaj kto 2) návrat odmietne. Bez migrácie.
- **D2/E8:** stránka režimu je vstupná — pripojenie kódom (formulár
  vrátane QR skenu) priamo na nej, počet hráčov pod popisom, 3
  zakrúžkované pravidlá viditeľné stále, zvyšné pravidlá + FAQ sa
  rozbalia tlačidlom.
- **D4:** téma a doodles režimu aj v hernej obrazovke (Hádaj slovo
  dostalo modré pozadie/karty/pilulky ako stránka režimu; ostatné
  režimy tému už mali); karty vo Viac jednotné (rozbalené telo =
  karta v štýle riadku, šípka sa otáča).
- **D5:** prístupnosť — `aria-expanded` (FAQ, Viac, formuláre,
  pravidlá), `aria-pressed` (pilulky nastavení, navigácia, profil),
  toasty `role="status"` + `aria-live="polite"`, viditeľný focus,
  dotykové plochy min. 44 px, `prefers-reduced-motion` zastaví
  doodles/bublinky/konfety/animácie.
- **B10:** offline škrupina — service worker (popri push) kešuje
  vstupnú stránku, manifest, ikony a statické súbory appky;
  navigácia network-first s fallbackom na škrupinu, resp. slovenskú
  offline hlášku. Dáta Supabase sa nekešujú. Chyba spojenia sa
  v toastóch hlási ako chyba spojenia; štatistiky majú chybový stav
  namiesto večného načítavania.
- **B13:** kategória v Hádaj slovo — odvodí sa z kategorizovanej
  knižnice podľa slova (bez stĺpca v DB), viditeľná všetkým,
  opisujúci ju povie nahlas. 235 abstraktných slov bez kategórie
  kategóriu neukazuje.
- **B17:** hostiteľ vie hráča vyhodiť aj počas klasickej hry
  (karta „Pri stole" pod rebríčkom, s potvrdením); vyhodený sa môže
  vrátiť podľa D1.
- **E9:** archív ukladá všetky režimy (pole `mode`, víťaz vrátane
  tímových režimov a Hádaj kto po odchode) — overené v dávke 3,
  bez zmeny.
- **D3** (online/offline prítomnosť) Daniel zrušil — nerobí sa.

## 33. Profil: štatistiky a nastavenia (12. 12. 2026)

- **Avatar a farba** (rozšírené 13. 12. 2026): maskoti všetkých hier
  (papagáj, chameleón, ceruzka, detektív, veverička, mozog, zámok,
  sova, vinyl — ukladajú sa ako `maskot:<súbor>`), 36 emoji a
  18 farieb; všetko len na zariadení (`blizko-profile`).

- **Štatistiky hráča** vo Viac → Profil, len na zariadení
  (`localStorage blizko-stats-v1`, `src/lib/playerStats.ts`): odohrané
  hry, výhry (aj %), body spolu, aktuálna/najlepšia séria výhier,
  nachytenia a koľkokrát ťa nachytali; tabuľka podľa režimov
  (hry/výhry/body) + Slovné schody zo svojej lokálnej histórie
  (úlohy/dokončené). Žiadne osobné údaje na server.
- Zápis pri skončení hry (finále), raz za hru — deduplikácia podľa id
  záznamu archívu; pri remíze sa čaká na rozhodnutie rozstrelu.
  Víťaz podľa rovnakých pravidiel ako archív (tímové režimy, Hádaj kto
  po odchode = bez víťaza); remíza/bez víťaza sériu nemení.
  Prvý raz sa štatistiky naplnia z lokálneho archívu podľa mena
  v profile (nachytenia archív nemá, ostanú 0). Vymazanie tlačidlom
  v profile (s potvrdením).
- **Nastavenia v profile:** zvuky zap/vyp (prepínač, rovnaké
  `blizko.sound.v1` ako ikona v hre), upozornenia (zapnúť/vypnúť —
  vypnutie zruší odber v prehliadači aj záznam zariadenia),
  rozmazanie tajných kariet Silné (18 px, predvolené) / Jemné (8 px) /
  Žiadne (`blizko-blur-secret`, CSS premenná `--secret-blur` pre
  `.blurred` a `.hk-blurred`; podržanie na odhalenie ostáva).

## 34. Režim 🎵 Hádaj pesničku (od 12. 12. 2026)

### 34.1 Pravidlá (rozhodnutia Daniela z brožúry: 32× áno, 2× nie)

- **1–10 hráčov** (sólo aj partia). Ukážka hrá na telefóne hostiteľa
  (ostatné telefóny sú ovládače; nehostiteľ si ju môže prehrať aj
  u seba tlačidlom „Prehrať aj u mňa"). Najprv **0,5 s za 10 bodov**,
  **Skip** (len hostiteľ, v sólo hráč) ukážku predĺži na 1/2/5/10/15 s
  za 8/6/4/2/1 bodov. Na najdlhšom úseku Skip kolo uzavrie odhalením
  bez víťaza. Dĺžku úseku stráži klient (stop presne po segmente).
- Kto vie, ťukne **„Viem!"** a tipuje **vyhľadávaním v appke**; na tip
  má **30 sekúnd** (od 13. 12. 2026, Danielovo zadanie z večera
  12. 12.). Čas stráži server (`buzzEndsAt` v stave, lenivé vypršanie
  pri pollingu aj pred tipom/ďalším prihlásením); nesprávny tip čas
  neresetuje. Po vypršaní sa tipovanie uvoľní ostatným a hráč, ktorému
  čas vypršal, v tomto kole znova tipovať nemôže (`buzzTimedOutIds`,
  reset pri novom kole); kolo pokračuje ďalej. Tipuje len prihlásený
  hráč, slova sa môže vzdať (vzdanie čas neruší pre ostatných —
  prihlásiť sa môže ktokoľvek vrátane neho, s novými 30 s).
  **Správny tip** = body podľa aktuálneho úseku + séria 🔥, odhalí sa
  názov, interpret, obal a odkaz na Apple Music a ukážka dohrá celá.
  **Nesprávny tip = −1 bod**, séria padá a hráč môže tipovať znova.
  Interpret body navyše nedáva.
- Lobby (hostiteľ): **kategória** Mix + 13 kategórií banky.
  **Obtiažnosť sa nevyberá** — všetky úrovne sú v jednej hre:
  prvé kolo Ľahké, obtiažnosť rastie a posledné kolo je Nemožné
  (pri počte kôl sa kolá rozložia rovnomerne cez úrovne 1–5;
  pri cieľovom skóre rastie každé dve kolá; **Nemožné max 5 s**),
  **dĺžka**: počet kôl 10/15/20 (predvolene 10) alebo cieľové skóre
  20/30/50 (predvolene 30). **Bez rozstrelu** (rozhodnutie „nie") —
  pri remíze na konci vyhrávajú viacerí.
- **Denná výzva sólo**: v lobby (alebo pri vytvorení hry) sa zapne
  denná výzva — jedna pesnička, rovnaká pre všetkých v daný deň
  (deterministicky podľa dátumu Europe/Bratislava), výsledok sa
  uloží len lokálne v telefóne (`blizko.pesnicka.daily.v1`) a ukáže
  sa na stránke režimu. S partiou sa hrá bežná hra.
- Odchod hráča: hra beží ďalej aj pre jedného; tipujúci odídený
  uvoľní slovo; hostiteľstvo prechádza ako inde. Predčasný koniec
  hostiteľom odhalí pesničku, víťaz podľa skóre.

### 34.2 Obsah, technika a tajnosť

- Banka **615 pesničiek** v 13 kategóriách, obtiažnosť 1–5, len na
  serveri: `supabase/functions/_shared/data/pesnicky.ts` (id = iTunes
  trackId, názvy/interpreti sú odpovede — nikdy v klientskom bundli).
- Režim `pesnicka`, stav v `games.pesnicka_state` (**migrácia 0021**,
  po nej redeploy game-api). Fázy lobby/round/reveal/finished.
- Server pri kole vyberie pesničku (kategória+obtiažnosť, pool sa
  pri nedostatku rozširuje, v rámci hry bez opakovania) a ukážku
  získa **lookupom `itunes.apple.com/lookup?id=…&country=SK`**
  (country=SK je nutné). Klientom pred odhalením posiela **len
  previewUrl + dĺžku úseku** — názov, interpret ani obal sa
  neposielajú (redigovaný pohľad `pesnickaView`).
- Vyhľadávanie tipu ide cez **server proxy** na iTunes Search API
  (country=SK, limit 8, krátka pamäť výsledkov kvôli limitu
  ~20 volaní/min). Tip vyhodnotí server porovnaním **trackId**,
  alebo normalizovaného názvu+interpreta (bez diakritiky a doplnkov
  v zátvorkách).
- Ukážky sa **nikdy neukladajú**, streamujú sa priamo z Apple CDN;
  pri odhalení sa ukáže obal + odkaz na Apple Music s atribúciou.
- Dizajn: ružovo-fialový neón, maskot **vinyl** (vystrihnutý z
  generovaného obrázka, `public/maskoti/vinyl.b64.txt`, pobehuje hore
  ako ostatní), doodles noty/platne, intro animácia, zvuky (scratch,
  zvonček „Viem!", správny/nesprávny tip). Domov je mriežka **3×4**
  (desať hier), dlaždica Hádaj pesničku v strede štvrtého radu
  s odznakom „Nová hra" podľa makety A. Hra je v karuseli stránok
  režimov aj pravidiel.
- Bez migrácie 0021 hra pri vytvorení ukáže zrozumiteľnú hlášku
  a ostatné režimy bežia ďalej.

## 35. Testovací režim — testy sa nerátajú do štatistík (13. 12. 2026)

- Daniel: automatické testy nesmú zvyšovať štatistiky (partie, hráči,
  návštevníci). Zapnutie: otvoriť **`https://blizko.win/?test=1`** —
  príznak sa uloží do localStorage (`blizko-test-mode` = `1`), parameter
  sa vyčistí z adresy a režim platí pre celý prehliadač/kontext, kým sa
  nevypne cez **`?test=0`**. V Playwright testoch stačí prvý `goto` na
  `https://blizko.win/?test=1` (alebo pred načítaním nastaviť
  localStorage `blizko-test-mode` = `1`).
- Klient v testovacom režime: návštevu vôbec neregistruje
  (`registerVisit` nevolá server → `daily_visitors` nerastie) a pri
  vytvorení hry / pripojení posiela serveru príznak `testMode`
  (game-api vtedy nepočíta `daily_stats`).
- Poistka na serveri: nepočíta sa ani hráč s menom začínajúcim na
  **„Zz"** (konvencia vymyslených testovacích mien), aj keby test
  príznak zabudol zapnúť.
- Serverová časť je v `supabase/functions/_shared/game-core.ts`
  (`isTestPlayer`, `createGame`/`joinGame`/`registerVisit`) — platí až
  po redeployi game-api. Klientská časť (návštevníci) platí hneď po
  nasadení klienta.

## 36. Denný rebríček + denné výzvy (13. 12. 2026)

- Daniel: „Sprav ešte aj denný rebríček všetkých hráčov čo dnes hrali
  a taký rebríček umiestnenia na dennej hre" + denná výzva aj do
  Krčmového kvízu + séria dní po sebe (streak).
- **Viac → Rebríček** (`src/components/Rebricek.tsx`): záložky
  🏆 Celkovo (body a výhry zo všetkých skončených hier dnešného dňa
  Europe/Bratislava + body z denných schodov) a umiestnenie v denných
  výzvach zvlášť: 🐿️ Slovné schody, 🦉 Krčmový kvíz, 🎵 Hádaj
  pesničku. Medaily, zvýraznenie vlastného mena z profilu, maskoti
  hier, pri mene **🔥 streak** = dni po sebe s aspoň jednou dennou
  výzvou (končiac dnes alebo včera; vlastná séria aj v hlavičke).
  Rebríček sa o polnoci vynuluje (deň podľa Europe/Bratislava).
- **Tri denné výzvy** (všetky sólo, rovnaké pre všetkých v daný deň):
  Slovné schody denná úloha (body počíta server: 100 − 5/krok
  − 10/nápoveda, min. 10; výsledok posiela klient po dohraní pod menom
  z profilu), Krčmový kvíz denná výzva (nová: prepínač pri vytvorení
  aj v lobby, rovnakých **15 otázok** deterministicky podľa dátumu,
  koniec aj s 0 bodmi, pri rovnosti bodov rozhoduje súčet časov
  odpovedí) a Hádaj pesničku denná výzva (jedna pesnička dňa, body
  podľa úseku ukážky). Umiestnenie = najlepší výsledok dňa (keep-best).
- Zápis výsledkov robí server (`recordFinishedGame` v game-core):
  lenivo pri prvom načítaní finále cez getState, poistne v rematch
  pred vynulovaním bodov; idempotentne cez unikátny kľúč
  (game_id, player_id, round_no), pri rozstrele čaká na víťaza.
  Akcie game-api: `getDailyLeaderboard`, `submitSchodyDailyResult`
  (rate-limit na IP). Len mená a body — žiadne osobné údaje ani kódy
  hier; tajné dáta sa neposielajú.
- Testy sa nerátajú: mená „Zz…" ani hry z testovacieho režimu
  (`games.is_test`, nastavuje createGame/joinGame pri `?test=1`).
- **Migrácia 0024** (`0024_denny_rebricek.sql`): tabuľky
  `daily_results` a `daily_challenge_results` (RLS bez policy, len
  service role cez game-api) + `games.is_test`. Kým nie je aplikovaná
  a game-api redeploynutá, rebríček ukazuje „pripravuje sa" a hry
  bežia ďalej (kód je voči chýbajúcej migrácii tolerantný).

## 37. Režim 🤖📸 Čo je to? (od 13. 12. 2026)

- Postavené podľa Danielových rozhodnutí z brožúrky (36× áno, 0× nie).
  Názov **Čo je to?**, maskot robot s kamerou namiesto hlavy (zatiaľ
  emoji 🤖📸, čistý maskot sa dorobí po schválení), tyrkysová farba
  a doodles fotoaparátov/otáznikov, dlaždica s rozpixelovaným otáznikom
  a maskotom (11. dlaždica, široká cez 2 stĺpce v mriežke 3×4),
  logo režimu vo farbe hry, pravidlá predvolene zatvorené.
- **Pravidlá:** obrázok sa odkrýva po dlaždiciach mriežky 6×5
  v náhodnom poradí, kategória je viditeľná od začiatku (pri osobách
  len kategória). Hostiteľ v lobby zvolí rýchlosť odkrývania
  pomalá/stredná/rýchla (celé odkrytie 75/45/30 s). Bez limitu, kým
  nie je celý obrázok; po úplnom odkrytí beží ešte viditeľná posledná
  časomiera **5 sekúnd** — posledná šanca pre všetkých naraz,
  správne za 1 bod.
- **Tipovanie len písaním** v appke (bez výberu možností): kto vie,
  ťukne „Viem!", odkrývanie sa zastaví a má **10 sekúnd** na tip;
  vypršanie = nesprávny tip. Body **5→1** podľa podielu odkrytia
  v momente buzzu (do 20 % = 5, …, nad 80 % = 1). Nesprávny tip je
  bez bodu, ale hráč môže hádať ďalej (Daniel 13. 12. 2026).
  Prvého rozhodne server; keď ťuknú
  viacerí, vznikne **fronta buzzov** — ak prvý tipne zle, možnosť
  dostane ďalší prihlásený. Appka uzná tip bez diakritiky, s drobným
  preklepom aj v inom gramatickom tvare (fuzzy porovnanie:
  normalizácia diakritiky, Levenshtein tolerancia podľa dĺžky,
  aliasy; pri osobách stačí priezvisko).
- **Kategórie** (všetky, hostiteľ ich v lobby zapína/vypína, aspoň
  jedna): Zvieratá, Jedlá, Miesta, Veci, Známi ľudia, Historické,
  Slovenské. **Obtiažnosť rastie počas hry**; hostiteľ zvolí
  Ľahké/Stredné/Ťažké/Miešané. Banka 1000+ obrázkov je len na serveri
  (`supabase/functions/_shared/data/obrazky.ts`).
- **Režim:** 1–10 hráčov, synchronizované odkrývanie, pripojenie
  kódom; sólo. Koniec podľa počtu kôl (5/10/15) alebo cieľového
  skóre (10/20/30) — vyberá hostiteľ. Remíza = rozstrel ako ostatné
  hry. Séria 🔥 + bonusový bod za každú ďalšiu správnu v sérii.
  Finále s galériou obrázkov (čo to bolo, kto uhádol, body, %
  odkrytia) a zdieľanie výsledku ako obrázok.
- **Denná výzva** (sólo): rovnaká sada **5 obrázkov** pre všetkých
  (deterministicky podľa dňa, obtiažnosti 1,1,2,2,3, stredná
  rýchlosť), umiestnenie v rebríčku (Viac → Rebríček → 🤖📸 Čo je
  to?), séria dní; zápis do `daily_challenge_results`
  kind `'obrazok'` cez `recordFinishedGame` (testovací režim a mená
  „Zz…" sa nerátajú).
- **Zvuky:** odkrytie dlaždice, „Viem!", správne/nesprávne, posledná
  šanca — vypínateľné v profile ako ostatné.
- **Intro animácia zatiaľ NIE je v hre** — pridá sa až po Danielovom
  schválení videa. Čistý obrázok maskota sa dorobí po schválení.
- **Technika:** mode `'obrazok'`, stav v `games.obrazok_state` JSONB,
  **migrácia 0025** (`0025_obrazok_state.sql`: stĺpec +
  `games_mode_check` vrátane `'obrazok'` + kind check denných výziev
  rozšírený o `'obrazok'` + granty service_role). Server
  v `game-core.ts`, akcie game-api: `updateObrazokSettings`,
  `buzzObrazok`, `guessObrazok`, `nextObrazokRound`. Klient
  `src/components/ObrazokPanel.tsx`. Tajnosť: názov a aliasy obrázka
  sa pred odhalením klientom neposielajú — len img URL, kategória,
  poradie dlaždíc, fáza a časy; odkrývanie riadi server časom
  (`startedAt` + rýchlosť + pauzy pri buzz). Kým migrácia 0025 nie je
  aplikovaná a game-api redeploynutá, lobby ukazuje „ešte nie je
  pripravené" a ostatné hry bežia ďalej.
