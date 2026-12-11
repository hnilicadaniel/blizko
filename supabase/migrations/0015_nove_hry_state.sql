-- Migrácia 0015: tri nové hry (Asociácie, Neprezraď!, Krčmový kvíz)
-- Stavy hier v JSONB stĺpcoch + rozšírenie games_mode_check.
alter table public.games
  add column if not exists asociacie_state jsonb,
  add column if not exists neprezrad_state jsonb,
  add column if not exists kviz_state jsonb;

alter table public.games drop constraint if exists games_mode_check;
alter table public.games add constraint games_mode_check
  check (mode in ('classic', 'guess', 'chameleon', 'kresli', 'hadajkto', 'asociacie', 'neprezrad', 'kviz'));
