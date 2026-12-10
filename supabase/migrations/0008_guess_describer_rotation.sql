-- 0008: Hádaj slovo — spravodlivá rotácia opisujúcich (prvok E).
-- LEN pre návrh vo vetve navrh-hadaj-slovo (preview).
-- Počítadlo opisovaní na hráča v rámci hry (mapa id hráča -> počet slov,
-- ktoré opisoval). Kód pri rozdaní slova vyberá opisujúceho najprv
-- spomedzi tých, čo opisovali najmenej; bez tohto stĺpca kód padne
-- späť na náhodný výber (pozri startGuessWord v src/lib/game.ts).
alter table public.guess_state
  add column if not exists describer_counts jsonb not null default '{}';
