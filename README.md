# Blízko — tajná párty hra

Tajná párty hra pre partiu pri stole v krčme. Každý hráč dostane inú tajnú
úlohu na iného hráča — napríklad dostať cieľ k slovu „sneh". Keď sa úloha
podarí, lovec ju nahlási a cieľ ju musí na svojom telefóne potvrdiť alebo
odmietnuť. Potvrdenie = bod pre lovca a hneď nová úloha. Hrá sa od 2 hráčov,
celá po slovensky.

> V Blízku ste si všetci blízko, tajnú úlohu si však drž nízko — každý loví
> niekoho iného a nikto nevie, kto loví jeho.

## Funkcie

- Hra od 2 hráčov (max. 12), pripojenie 4-písmenovým kódom, QR kód, kopírovanie a zdieľanie kódu
- Tajné úlohy vidí len ich lovec (cieľ až pri potvrdzovaní)
- Knižnica 1500 slovných úloh + 150 akčných úloh, obtiažnosť, žiadne slovo sa za večer nezopakuje
- Vlastné slová partie (max. 50), rozdávajú sa prednostne
- Potvrdzovanie, vzdanie sa (+1 bod pre cieľ), stiahnutie žiadosti
- Voliteľná časomiera: bez limitu / 15 / 30 / 60 min + 10 s test; gong a tikanie v poslednej minúte, fanfáry na konci
- Zvuky (syntetizované WebAudio): napínavá zvučka pri žiadosti o potvrdenie, smiech pri potvrdení, fanfára pri odmietnutí
- Rebríček večera s medailami a titulmi, história večera naprieč odvetami
- Reakcie na nachytanie (10 emoji, 1 na hráča a záznam)
- Odchod z hry, vyhodenie hráča, automatické odovzdanie hostiteľa, návrat do hry menom a kódom
- Testovací režim s botmi pre hostiteľa (len na testovanie, do ostrej verzie nepatrí)
- Archív hier len lokálny na zariadení — cudzia partia nevidí tvoju hru ani výsledky
- Pravidlá ako rozbaľovacie FAQ na domovskej obrazovke

## Technológie

- Frontend: Vite + React 18 + TypeScript
- Backend: Supabase (Postgres + Realtime) — hry, hráči, misie, reakcie, vlastné slová
- Žiadny vlastný server; prístup je anonymný, tajomstvom hry je kód hry

## Rozbehnutie lokálne

```bash
npm install
cp .env.example .env   # doplň VITE_SUPABASE_URL a VITE_SUPABASE_ANON_KEY
npm run dev            # http://localhost:5173
npm run build          # produkčný build do dist/
```

## Supabase: migrácia

Projekt: `bypdqwpazoehwtzpaokq` (`https://bypdqwpazoehwtzpaokq.supabase.co`)

1. V Supabase Dashboard otvor svoj projekt → **SQL Editor**.
2. Spusti obsah súboru `supabase/migrations/0001_init.sql`.
   Vytvorí tabuľky `games`, `players`, `missions`, `reactions`,
   `custom_words`, `dealt_words`, zapne RLS s politikami pre anonymný
   prístup a zapne Realtime pre živé skóre a feed.
3. V **Project Settings → API** skopíruj `URL` a `anon public` kľúč do `.env`:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
   Nikdy nikam nedávaj `service_role` kľúč — do repozitára ani do frontendu nepatrí.

Alebo cez Supabase CLI (v priečinku projektu):

```bash
npx supabase link --project-ref bypdqwpazoehwtzpaokq
npx supabase db push
```

## Nasadenie na blizko.win

1. `npm run build` — vznikne `dist/`.
2. Obsah `dist/` nasaď na statický hosting (napr. Vercel, Netlify alebo
   GitHub Pages). Príklad s Vercelom:
   ```bash
   npx vercel --prod
   ```
   V hostingu nastav premenné prostredia `VITE_SUPABASE_URL`
   a `VITE_SUPABASE_ANON_KEY` (rovnaké ako v `.env`).
3. Doménu `blizko.win` nasmeruj na hosting:
   - vo Verceli: Project → Settings → Domains → pridaj `blizko.win`
     a podľa pokynov nastav DNS záznamy u registrátora domény
     (A záznam / CNAME na hosting).
   - Po overení DNS bude hra bežať priamo na `https://blizko.win`.
4. Stará slovná hra na `blizko.win` sa týmto nahradí — jej kód je
   zálohovaný mimo tohto repozitára.

## Štruktúra

```
src/
  App.tsx            celé UI (domov, lobby, hra, koniec, archív)
  main.tsx           vstupný bod
  index.css          indigovo-fialová téma, doodles
  data/missions.ts   knižnica: 1500 slov + 150 akčných úloh
  lib/supabase.ts    Supabase klient, typy, generovanie kódu
  lib/game.ts        herná logika (19 akcií)
  lib/sounds.ts      syntetizované zvuky (WebAudio)
supabase/migrations/ SQL migrácia
SPEC.md              kompletná špecifikácia správania hry
```
