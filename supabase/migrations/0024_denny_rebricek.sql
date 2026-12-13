-- Migrácia 0024: denný rebríček + denné výzvy (13. 12. 2026)
-- Danielovo zadanie: denný rebríček všetkých hráčov, čo dnes hrali,
-- a rebríček umiestnenia v dennej výzve zvlášť pre Slovné schody,
-- Krčmový kvíz a Hádaj pesničku + séria dní po sebe s dennou výzvou.
--
-- daily_results: jeden riadok na hráča a skončenú hru (kolo). Zapisuje
-- len game-api (service role) pri prvom načítaní finále; unikátny kľúč
-- (game_id, player_id, round_no) bráni duplicitám pri pollingu aj po
-- odvete (round_no rastie). Len meno hráča a body — žiadne osobné údaje,
-- žiadne kódy hier. Testovacie hry (games.is_test / mená „Zz…") sa
-- nezapisujú.
--
-- daily_challenge_results: najlepší výsledok hráča v dennej výzve
-- daného dňa (kind = schody | kviz | pesnicka), unikátne
-- (day, kind, name_key). Z histórie sa počíta aj streak dní po sebe.
--
-- games.is_test: hra vytvorená/pripojená v testovacom režime (?test=1)
-- sa do rebríčka neráta, aj keď mená nezačínajú na „Zz".
--
-- Tabuľky anon nečíta ani nezapisuje priamo (RLS bez policy) — len cez
-- game-api, ktorá vráti len mená, body a umiestnenia.
-- Po migrácii treba redeploynúť Edge Function game-api na najnovší
-- commit (raw GitHub importy). Kód je voči chýbajúcej migrácii
-- tolerantný: rebríček vráti prázdny a hry bežia ďalej.

alter table public.games
  add column if not exists is_test boolean not null default false;

create table if not exists public.daily_results (
  id bigint generated always as identity primary key,
  day date not null,
  game_id uuid not null,
  player_id uuid not null,
  round_no integer not null default 1,
  mode text not null,
  name text not null,
  name_key text not null,
  points integer not null default 0,
  is_winner boolean not null default false,
  created_at timestamptz not null default now(),
  unique (game_id, player_id, round_no)
);

create index if not exists daily_results_day_idx
  on public.daily_results (day, name_key);

alter table public.daily_results enable row level security;

create table if not exists public.daily_challenge_results (
  id bigint generated always as identity primary key,
  day date not null,
  kind text not null check (kind in ('schody', 'kviz', 'pesnicka')),
  name text not null,
  name_key text not null,
  points integer not null default 0,
  seconds numeric,
  detail text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (day, kind, name_key)
);

create index if not exists daily_challenge_results_day_idx
  on public.daily_challenge_results (day, kind);

create index if not exists daily_challenge_results_name_idx
  on public.daily_challenge_results (name_key, day);

alter table public.daily_challenge_results enable row level security;

grant select, insert, update, delete on public.daily_results to service_role;
grant select, insert, update, delete on public.daily_challenge_results to service_role;
grant select, insert, update, delete on public.games to service_role;
