-- 0019: serverové filtrovanie tajných dát, krok 5 (uzavretie).
-- POZOR: spúšťať až keď je Edge Function game-api nasadená, nový tenký
-- klient je vonku a všetky režimy sú na ňom živé overené, a keď práve
-- nikto nehrá. Od tohto momentu starý (cacheovaný) klient prestane
-- fungovať — k tabuľkám sa dostane len service role (game-api a
-- send-claim-push). RLS ostáva zapnutá bez politík = zamknuté, presne
-- ako daily_visitors. Návrat späť = opätovné pridanie politík a grantov
-- (viď migrácie 0001–0017).
-- Návrh: workspace/goals/blizko-web-app/files/navrh-serverove-filtrovanie-tajnych-dat.md

-- Zrušenie politík „anon all" na herných a push tabuľkách.
drop policy if exists "anon all" on public.games;
drop policy if exists "anon all" on public.players;
drop policy if exists "anon all" on public.missions;
drop policy if exists "anon all" on public.reactions;
drop policy if exists "anon all" on public.custom_words;
drop policy if exists "anon all" on public.dealt_words;
drop policy if exists "anon all" on public.guess_state;
drop policy if exists "anon all" on public.guess_hints;
drop policy if exists "anon all" on public.daily_stats;
drop policy if exists "anon all" on public.push_subscriptions;
drop policy if exists "anon all" on public.device_push_subscriptions;
-- Hlásenia chýb zapisuje už len server (game-api), anon insert netreba.
drop policy if exists "anon insert bug_reports" on public.bug_reports;

-- Odobratie grantov — bez nich PostgREST s anon kľúčom vráti 403.
revoke all on public.games from anon, authenticated;
revoke all on public.players from anon, authenticated;
revoke all on public.missions from anon, authenticated;
revoke all on public.reactions from anon, authenticated;
revoke all on public.custom_words from anon, authenticated;
revoke all on public.dealt_words from anon, authenticated;
revoke all on public.guess_state from anon, authenticated;
revoke all on public.guess_hints from anon, authenticated;
revoke all on public.daily_stats from anon, authenticated;
revoke all on public.daily_visitors from anon, authenticated;
revoke all on public.push_subscriptions from anon, authenticated;
revoke all on public.device_push_subscriptions from anon, authenticated;
revoke all on public.bug_reports from anon, authenticated;

-- Realtime postgres_changes by posielalo celý riadok vrátane tajomstiev —
-- tabuľky von z publikácie (klient odoberá len broadcast ping bez dát
-- a ťahy Čmáranice).
do $$
declare
  t text;
begin
  foreach t in array array['games','players','missions','reactions','custom_words','guess_state','guess_hints']
  loop
    if exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime drop table public.%I', t);
    end if;
  end loop;
end;
$$;

-- RPC volá už len server so service-role kľúčom.
revoke execute on function public.increment_daily_stats(date, integer, integer)
  from public, anon, authenticated;
grant execute on function public.increment_daily_stats(date, integer, integer)
  to service_role;
revoke execute on function public.register_visit(text)
  from public, anon, authenticated;
grant execute on function public.register_visit(text)
  to service_role;
