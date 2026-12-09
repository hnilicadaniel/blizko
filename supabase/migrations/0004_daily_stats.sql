-- 0004: denné počítadlo odohraných hier a hráčov.
-- Štatistiky na domovskej obrazovke doteraz počítali riadky v tabuľkách
-- games/players. Keď poslední hráči odídu z hry, hra sa z DB úplne vymaže
-- (removePlayerFromGame, SPEC 11.4), takže počítadlo klesalo. Toto počítadlo
-- prežije vymazanie hry — pri vytvorení hry a pri pripojení hráča sa len
-- pripočíta a nikdy sa nemaže.

create table if not exists public.daily_stats (
  day date primary key,
  games integer not null default 0,
  players integer not null default 0
);

alter table public.daily_stats enable row level security;

drop policy if exists "anon all" on public.daily_stats;
create policy "anon all" on public.daily_stats for all using (true) with check (true);

grant select, insert, update, delete on public.daily_stats to anon, authenticated;

create or replace function public.increment_daily_stats(p_day date, p_games integer, p_players integer)
returns void
language sql
security definer
as $$
  insert into public.daily_stats (day, games, players)
  values (p_day, p_games, p_players)
  on conflict (day) do update set
    games = public.daily_stats.games + excluded.games,
    players = public.daily_stats.players + excluded.players;
$$;

grant execute on function public.increment_daily_stats(date, integer, integer) to anon, authenticated;

-- Seed: dnešný riadok so stavom, ktorý je práve v DB, aby hry odohrané
-- pred nasadením tejto migrácie v štatistikách nechýbali.
insert into public.daily_stats (day, games, players)
select
  (now() at time zone 'Europe/Bratislava')::date,
  (select count(*) from public.games
    where created_at >= (((now() at time zone 'Europe/Bratislava')::date)::timestamp at time zone 'Europe/Bratislava')),
  (select count(*) from public.players
    where created_at >= (((now() at time zone 'Europe/Bratislava')::date)::timestamp at time zone 'Europe/Bratislava')
      and is_bot = false)
on conflict (day) do nothing;
