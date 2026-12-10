-- Blizko: nový herný režim „Hádaj slovo"
-- Jeden hráč (opisujúci) dostane náhodné slovo, ostatní ho hádajú za pomoci
-- nápovedí. Body režimu sa zapisujú do players.total_points (klasika tento
-- stĺpec nepoužíva — skóre klasiky sa počíta z misií).
-- Prístup: rovnaký vzor ako 0001 — RLS „anon all" + GRANTy + Realtime.

-- Režim hry: 'classic' = tajné úlohy (pôvodná hra), 'guess' = Hádaj slovo.
alter table public.games
  add column mode text not null default 'classic'
  check (mode in ('classic', 'guess'));

-- Stav hádania jedného slova: jeden riadok na hru ---------------------------
create table public.guess_state (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null unique references public.games (id) on delete cascade,
  describer_id uuid not null references public.players (id) on delete cascade,
  word text not null,
  word_no integer not null default 1,
  round integer not null default 1,
  status text not null default 'hinting'
    check (status in ('hinting', 'guessing', 'judging', 'done')),
  buzzed_by uuid references public.players (id) on delete set null,
  eliminated uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Nápovedy opisujúceho: jedna na kolo daného slova ---------------------------
create table public.guess_hints (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  word_no integer not null default 1,
  round integer not null default 1,
  text text not null,
  created_at timestamptz not null default now()
);

create index guess_hints_game_idx on public.guess_hints (game_id, word_no, round);

-- RLS -------------------------------------------------------------------------
alter table public.guess_state enable row level security;
alter table public.guess_hints enable row level security;

create policy "anon all" on public.guess_state
  for all to anon, authenticated using (true) with check (true);
create policy "anon all" on public.guess_hints
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.guess_state to anon, authenticated;
grant select, insert, update, delete on public.guess_hints to anon, authenticated;

-- Realtime: zmeny stavu a nové nápovedy sa musia prejaviť na všetkých telefónoch
alter publication supabase_realtime add table public.guess_state;
alter publication supabase_realtime add table public.guess_hints;
