-- 0013: Režim 🎨 Čmáranica — kreslenie a hádanie (11. 12. 2026).
-- Stav kresliacej hry (JSONB) + povolenie hodnoty 'kresli' v games.mode
-- (CHECK z migrácie 0012). Bez týchto zmien kód funguje v degradovanom
-- režime: getState vráti kresli: null a vytvorenie/štart Čmáranice ukáže
-- zrozumiteľnú hlášku (pozri KRESLI_MISSING_MIGRATION_MSG v src/lib/game.ts).
-- Bez rozšírenia CHECK sa hra Čmáranica nedá ani vytvoriť
-- (23514 games_mode_check). Živé ťahy kresby idú cez Realtime Broadcast,
-- do DB sa ukladajú až po skončení kola (galéria) — migrácia na ne netreba.
alter table public.games
  add column if not exists kresli_state jsonb;

alter table public.games drop constraint if exists games_mode_check;
alter table public.games add constraint games_mode_check
  check (mode in ('classic', 'guess', 'chameleon', 'kresli'));
