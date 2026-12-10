-- 0011: Hádaj slovo — séria 🔥 (návrh č. 6).
-- Mapa id hráča -> počet slov uhádnutých po sebe bez prerušenia
-- (nesprávne hádanie sériu vynuluje; opisovanie ju nemení).
-- Bez tohto stĺpca kód funguje bez série (pozri applyGuessJudgement
-- a startGuessWord v src/lib/game.ts — zápis sa zopakuje bez stĺpca).
alter table public.guess_state
  add column if not exists streaks jsonb not null default '{}';
