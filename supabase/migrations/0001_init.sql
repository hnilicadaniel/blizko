-- Blizko: počiatočná migrácia
-- Tabuľky: hry, hráči, misie, reakcie, vlastné slová, rozdané slová (vylúčenie opakovaní za večer)
-- Prístup: anonymný (anon key), tajomstvom hry je 4-písmenový kód. RLS je zapnuté
-- s politikami, ktoré povoľujú anon prístup — kto pozná kód hry, môže hrať.
-- Archív hier je len lokálny na zariadení (localStorage), nie v týchto tabuľkách.

create extension if not exists "pgcrypto";

-- Hry -----------------------------------------------------------------------
create table public.games (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'finished')),
  host_player_id uuid,
  duration_seconds integer,
  ends_at timestamptz,
  round integer not null default 1,
  created_at timestamptz not null default now()
);

-- Hráči ---------------------------------------------------------------------
create table public.players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  name text not null,
  token text not null,
  is_host boolean not null default false,
  is_bot boolean not null default false,
  active boolean not null default true,
  total_points integer not null default 0,
  created_at timestamptz not null default now()
);

-- Meno hráča: aspoň 2 znaky, v rámci jednej hry jedinečné (medzi aktívnymi hráčmi)
create unique index players_game_name_unique on public.players (game_id, lower(name)) where active;

-- Misie ---------------------------------------------------------------------
create table public.missions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  hunter_id uuid not null references public.players (id) on delete cascade,
  target_id uuid not null references public.players (id) on delete cascade,
  kind text not null check (kind in ('word', 'action')),
  template text not null,
  word text,
  difficulty text check (difficulty in ('lahka', 'stredna', 'tazka')),
  status text not null default 'active'
    check (status in ('active', 'pending', 'done', 'given_up', 'swapped')),
  round integer not null default 1,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Reakcie na potvrdené nachytanie / vzdanie sa --------------------------------
-- Jeden hráč má na jeden záznam najviac jednu reakciu.
create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (mission_id, player_id)
);

-- Vlastné slová partie --------------------------------------------------------
create table public.custom_words (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  word text not null,
  added_by uuid references public.players (id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index custom_words_game_word_unique on public.custom_words (game_id, lower(word));

-- Rozdané slová za večer — žiadne slovo sa za večer nezopakuje ----------------
create table public.dealt_words (
  game_id uuid not null references public.games (id) on delete cascade,
  word text not null,
  round integer not null default 1,
  created_at timestamptz not null default now(),
  primary key (game_id, word)
);

-- Indexy ----------------------------------------------------------------------
create index missions_game_idx on public.missions (game_id, status);
create index players_game_idx on public.players (game_id, active);
create index reactions_mission_idx on public.reactions (mission_id);

-- RLS -------------------------------------------------------------------------
alter table public.games enable row level security;
alter table public.players enable row level security;
alter table public.missions enable row level security;
alter table public.reactions enable row level security;
alter table public.custom_words enable row level security;
alter table public.dealt_words enable row level security;

-- Párty hra: kód hry je jediným tajomstvom, anonymný klient smie čítať
-- aj zapisovať všetko potrebné na hranie.
create policy "anon all" on public.games
  for all to anon, authenticated using (true) with check (true);
create policy "anon all" on public.players
  for all to anon, authenticated using (true) with check (true);
create policy "anon all" on public.missions
  for all to anon, authenticated using (true) with check (true);
create policy "anon all" on public.reactions
  for all to anon, authenticated using (true) with check (true);
create policy "anon all" on public.custom_words
  for all to anon, authenticated using (true) with check (true);
create policy "anon all" on public.dealt_words
  for all to anon, authenticated using (true) with check (true);

-- Realtime: živé skóre, feed a žiadosti o potvrdenie ---------------------------
-- Dôležité: RLS politiky samy nestačia — rola anon (a authenticated) potrebuje
-- aj GRANTy na úrovni tabuliek, inak Supabase vráti "permission denied".
grant select, insert, update, delete on public.games to anon, authenticated;
grant select, insert, update, delete on public.players to anon, authenticated;
grant select, insert, update, delete on public.missions to anon, authenticated;
grant select, insert, update, delete on public.reactions to anon, authenticated;
grant select, insert, update, delete on public.custom_words to anon, authenticated;
grant select, insert, update, delete on public.dealt_words to anon, authenticated;

alter publication supabase_realtime add table public.games;
alter publication supabase_realtime add table public.players;
alter publication supabase_realtime add table public.missions;
alter publication supabase_realtime add table public.reactions;
alter publication supabase_realtime add table public.custom_words;
