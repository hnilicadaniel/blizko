-- Migrácia 0025: Čo je to? (13. 12. 2026)
-- Stav hry v JSONB stĺpci games.obrazok_state + rozšírenie
-- games_mode_check o režim 'obrazok' a denných výziev
-- (daily_challenge_results.kind) o 'obrazok'. Banka obrázkov žije len
-- na serveri (supabase/functions/_shared/data/obrazky.ts) — názov ani
-- aliasy tajného obrázka sa klientom pred odhalením neposielajú.
-- Po migrácii treba redeploynúť Edge Function game-api.
alter table public.games
  add column if not exists obrazok_state jsonb;

alter table public.games drop constraint if exists games_mode_check;
alter table public.games add constraint games_mode_check
  check (mode in ('classic', 'guess', 'chameleon', 'kresli', 'hadajkto', 'asociacie', 'neprezrad', 'kviz', 'pesnicka', 'obrazok'));

-- Denná výzva Čo je to? (kind = 'obrazok') — tabuľka z migrácie 0024.
-- Ak 0024 ešte nebežala, tento blok sa preskočí a rebríček ostane
-- „pripravuje sa" ako doteraz (kód je voči tomu tolerantný).
do $$
begin
  if to_regclass('public.daily_challenge_results') is not null then
    alter table public.daily_challenge_results
      drop constraint if exists daily_challenge_results_kind_check;
    alter table public.daily_challenge_results
      add constraint daily_challenge_results_kind_check
      check (kind in ('schody', 'kviz', 'pesnicka', 'obrazok'));
  end if;
end $$;

-- K herným tabuľkám sa dostane len service role (game-api) — migrácia
-- 0019 zrušila anon granty, toto prístup servera potvrdzuje explicitne.
grant select, insert, update, delete on public.games to service_role;
do $$
begin
  if to_regclass('public.daily_challenge_results') is not null then
    execute 'grant select, insert, update, delete on public.daily_challenge_results to service_role';
  end if;
end $$;
