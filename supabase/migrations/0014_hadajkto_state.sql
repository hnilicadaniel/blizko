-- 0014: Režim 🕵️ Hádaj kto — hra pre dvoch (11. 12. 2026).
-- Stav duelu (JSONB) + povolenie hodnoty 'hadajkto' v games.mode
-- (CHECK z migrácie 0013). Bez týchto zmien kód funguje v degradovanom
-- režime: getState vráti hadajkto: null a vytvorenie/štart Hádaj kto ukáže
-- zrozumiteľnú hlášku (pozri HADAJKTO_MISSING_MIGRATION_MSG v src/lib/game.ts).
-- Bez rozšírenia CHECK sa hra Hádaj kto nedá ani vytvoriť
-- (23514 games_mode_check). Sklopená doska každého hráča je čisto lokálna
-- (localStorage), do DB sa ukladá len zostava postáv, tajné výbery,
-- ťah a štatistiky zápasu.
alter table public.games
  add column if not exists hadajkto_state jsonb;

alter table public.games drop constraint if exists games_mode_check;
alter table public.games add constraint games_mode_check
  check (mode in ('classic', 'guess', 'chameleon', 'kresli', 'hadajkto'));
