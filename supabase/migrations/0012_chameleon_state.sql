-- 0012: Režim 🦎 Chameleón (11. 12. 2026).
-- Stav chameleónovej hry (JSONB) + kategória vlastných slov partie
-- + povolenie hodnoty 'chameleon' v games.mode (CHECK z migrácie 0003).
-- Bez týchto stĺpcov kód funguje v degradovanom režime: getState vráti
-- chameleon: null a štart chameleónovej hry ukáže zrozumiteľnú hlášku
-- (pozri startChameleonRound / parseChameleon v src/lib/game.ts).
-- Bez rozšírenia CHECK sa chameleónová hra nedá ani vytvoriť
-- (23514 games_mode_check).
alter table public.games
  add column if not exists chameleon_state jsonb;

alter table public.custom_words
  add column if not exists category text;

alter table public.games drop constraint if exists games_mode_check;
alter table public.games add constraint games_mode_check
  check (mode in ('classic', 'guess', 'chameleon'));
