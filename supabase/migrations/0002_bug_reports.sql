-- Blizko: hlásenia chýb od hráčov
-- Hlásenie vidí len Daniel v Supabase (dashboard / SQL), hráči cudzie hlásenia nevidia.

create table public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  game_code text,
  player_name text,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.bug_reports enable row level security;

-- Hráč (anon) môže hlásenie len odoslať, nie čítať cudzie.
create policy "anon insert bug_reports" on public.bug_reports
  for insert to anon with check (true);

grant insert on public.bug_reports to anon, authenticated;
