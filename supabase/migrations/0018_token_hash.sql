-- 0018: serverové filtrovanie tajných dát, krok 1 (prípravná, spätne kompatibilná).
-- Token hráča sa v DB ukladá už len ako SHA-256 hash (players.token_hash);
-- plaintext token pozná len telefón hráča a server ho porovnáva hashom
-- (Edge Function game-api). Starý klient funguje ďalej: token stĺpec
-- ostáva a trigger z neho hash dopočítava, kým sa tabuľky neuzavrú
-- (0019) a plaintext nezmaže (0020).
-- Návrh: workspace/goals/blizko-web-app/files/navrh-serverove-filtrovanie-tajnych-dat.md

create extension if not exists "pgcrypto";

alter table public.players add column if not exists token_hash text;

-- Naplnenie hashmi dnešných tokenov — existujúce session prežijú.
update public.players
set token_hash = encode(digest(token, 'sha256'), 'hex')
where token is not null and token_hash is null;

-- Nový serverový kód plaintext token nezapisuje.
alter table public.players alter column token drop not null;

create index if not exists players_game_token_hash_idx
  on public.players (game_id, token_hash);

-- Prechodné obdobie: starý (cacheovaný) klient zapisuje plaintext token
-- pri vytvorení/pripojení/návrate — trigger z neho dopočíta hash, aby
-- hráč fungoval aj v novom klientovi. Serverové zápisy (len token_hash,
-- token sa nemení) trigger necháva na pokoji.
create or replace function public.sync_player_token_hash()
returns trigger
language plpgsql
as $$
begin
  if new.token is not null
     and (tg_op = 'INSERT' or old.token is distinct from new.token) then
    new.token_hash := encode(digest(new.token, 'sha256'), 'hex');
  end if;
  return new;
end;
$$;

drop trigger if exists players_sync_token_hash on public.players;
create trigger players_sync_token_hash
  before insert or update on public.players
  for each row execute function public.sync_player_token_hash();
