-- Blizko: rozstrel pri remíze — stav rozstrelu ako JSONB na hre
-- Žiadna nová tabuľka: stav (fáza, pavúk, doska piškvoriek, otázka, odpovede)
-- žije v jednom stĺpci games.tiebreak_state (null = žiadny rozstrel).
-- RLS „anon all", GRANTy aj Realtime pre tabuľku games už existujú (0001),
-- takže nový stĺpec je prístupný rovnako ako zvyšok hry.
-- Pred aplikovaním tejto migrácie kód degraduje: pri remíze hra skončí
-- ako doteraz so spoločným víťazstvom (tryStartTiebreak vráti false).
alter table public.games
  add column if not exists tiebreak_state jsonb;
