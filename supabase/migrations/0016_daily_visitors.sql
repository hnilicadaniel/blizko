-- 0016: počítadlo návštevníkov — unikátne zariadenie raz za deň.
-- Súkromné: náhodné ID z localStorage telefónu, žiadne osobné údaje,
-- žiadne cookies tretích strán. Tabuľku anon nečíta ani nezapisuje priamo,
-- len cez RPC register_visit (security definer), ktorá návštevu zapíše
-- a vráti dnešný počet návštevníkov.

create table if not exists public.daily_visitors (
  day date not null,
  visitor_id text not null,
  primary key (day, visitor_id)
);

alter table public.daily_visitors enable row level security;

-- Žiadna policy pre anon/authenticated: priamy prístup je zakázaný,
-- zapisuje a počíta len funkcia nižšie.

create or replace function public.register_visit(p_visitor_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'Europe/Bratislava')::date;
  v_count integer;
begin
  if p_visitor_id is null or length(p_visitor_id) < 8 or length(p_visitor_id) > 64 then
    return null;
  end if;
  insert into public.daily_visitors (day, visitor_id)
  values (v_day, p_visitor_id)
  on conflict (day, visitor_id) do nothing;
  select count(*)::integer into v_count
  from public.daily_visitors
  where day = v_day;
  return v_count;
end;
$$;

grant execute on function public.register_visit(text) to anon, authenticated;
