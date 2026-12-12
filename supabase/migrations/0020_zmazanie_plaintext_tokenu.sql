-- 0020: serverové filtrovanie tajných dát, krok 6 (upratanie).
-- Spúšťať až po 0019 a živom overení, keď je isté, že plaintext token
-- už nič nečíta ani nezapisuje (starý klient je po 0019 aj tak odrezaný).
-- V DB potom ostane len SHA-256 hash tokenu.

-- Poistka: doplň hash všade, kde by ešte chýbal, a over úplnosť.
update public.players
set token_hash = encode(digest(token, 'sha256'), 'hex')
where token is not null and token_hash is null;

drop trigger if exists players_sync_token_hash on public.players;
drop function if exists public.sync_player_token_hash();

alter table public.players drop column if exists token;
alter table public.players alter column token_hash set not null;

create unique index if not exists players_game_token_hash_unique
  on public.players (game_id, token_hash);
