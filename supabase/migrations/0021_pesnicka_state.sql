-- Migrácia 0021: Hádaj pesničku (12. 12. 2026)
-- Stav hry v JSONB stĺpci games.pesnicka_state + rozšírenie
-- games_mode_check o režim 'pesnicka'. Banka pesničiek žije len
-- na serveri (supabase/functions/_shared/data/pesnicky.ts), ukážky
-- sa streamujú z Apple CDN (lookup country=SK), nikdy sa neukladajú.
-- Po migrácii treba redeploynúť Edge Function game-api.
alter table public.games
  add column if not exists pesnicka_state jsonb;

alter table public.games drop constraint if exists games_mode_check;
alter table public.games add constraint games_mode_check
  check (mode in ('classic', 'guess', 'chameleon', 'kresli', 'hadajkto', 'asociacie', 'neprezrad', 'kviz', 'pesnicka'));

-- K herným tabuľkám sa dostane len service role (game-api) — migrácia
-- 0019 zrušila anon granty, toto prístup servera potvrdzuje explicitne.
grant select, insert, update, delete on public.games to service_role;
