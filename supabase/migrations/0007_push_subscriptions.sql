-- Blizko: push upozornenia na nárok („ako hovor").
-- Jeden odber na hráča v jednej hre (unique game_id + player_id).
-- Odber sa maže sám s hrou aj s hráčom (on delete cascade).
-- Odber sa ukladá pri zapnutí upozornení v appke (src/lib/push.ts),
-- odosiela ho Edge Function send-claim-push pri prechode misie do 'pending'.
-- POZOR: endpoint + kľúče (p256dh, auth) sú citlivé údaje — nikdy ich
-- nevypisuj do logov ani do reportov. Politika „anon all" je rovnaká ako
-- pri ostatných tabuľkách hry (jediným tajomstvom je kód hry).
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  unique (game_id, player_id)
);

alter table public.push_subscriptions enable row level security;

create policy "anon all" on public.push_subscriptions
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.push_subscriptions to anon, authenticated;
