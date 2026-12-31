-- 0028: testovacia partia sa do štatistík nepočíta nikdy (Daniel
-- 31. 12. 2026). Ak testovací hráč vstúpi do už započítanej partie,
-- server ju označí ako testovaciu a pôvodné počty spätne odpočíta.
-- Odpočet nesmie vytvoriť záporné štatistiky.

create or replace function public.increment_daily_stats(p_day date, p_games integer, p_players integer)
returns void
language sql
security definer
as $$
  insert into public.daily_stats (day, games, players)
  values (p_day, greatest(0, p_games), greatest(0, p_players))
  on conflict (day) do update set
    games = greatest(0, public.daily_stats.games + excluded.games),
    players = greatest(0, public.daily_stats.players + excluded.players);
$$;

revoke execute on function public.increment_daily_stats(date, integer, integer)
  from anon, authenticated;
grant execute on function public.increment_daily_stats(date, integer, integer)
  to service_role;
