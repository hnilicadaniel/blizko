-- Migrácia 0022: heartbeat hráča + pozastavenie časomiery (13. 12. 2026)
-- players.last_seen_at: game-api ho obnovuje pri getState (polling),
-- aby rejoinGame odmietol prevzatie aktívne pripojeného hráča rovnakým
-- menom z iného telefónu. Návrat po výpadku/obnove stránky (session
-- token v telefóne) tým nie je dotknutý; návrat kódom+menom po viac
-- než 30 s nečinnosti funguje ako doteraz (bez PINu).
-- games.paused_remaining_ms: keď počet hráčov počas hry klesne pod
-- minimum režimu, hra sa neukončí, ale pozastaví — časomiera sa
-- zmrazí (ends_at = null, zvyšok sem) a po návrate hráča pokračuje.
-- Kód game-api je voči chýbajúcim stĺpcom tolerantný, takže migrácia
-- môže bežať pred aj po redeployi; ochrana/pauza časomiery sa zapne
-- až po nej. Po migrácii treba redeploynúť Edge Function game-api
-- (ak ešte beží starý commit).
alter table public.players
  add column if not exists last_seen_at timestamptz;

alter table public.games
  add column if not exists paused_remaining_ms bigint;

grant select, insert, update, delete on public.players to service_role;
grant select, insert, update, delete on public.games to service_role;
