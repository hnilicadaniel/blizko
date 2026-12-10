-- 0005: Hádaj slovo v2 — cieľové skóre, výmena slova, poradie otázok.
-- LEN pre návrh vo vetve navrh-hadaj-slovo (preview). Aplikovať PRED nasadením
-- preview vetvy — kód v2 zapisuje do týchto stĺpcov pri vytvorení hry aj pri
-- rozdaní slova, takže bez tejto migrácie by zlyhalo vytvorenie hry aj štart.

-- Cieľové skóre hry (len režim guess; null = bez cieľa, klasika ignoruje).
alter table public.games
  add column if not exists target_score integer;

-- Stav hádania jedného slova (tabuľka guess_state):
-- swapped = opisujúci už raz vymenil toto slovo (max. 1× za slovo).
-- question_order = poradie otázok, id hádajúcich v náhodnom poradí.
-- question_idx = index do question_order, kto je na rade s otázkou.
alter table public.guess_state
  add column if not exists swapped boolean not null default false,
  add column if not exists question_order uuid[] not null default '{}',
  add column if not exists question_idx integer not null default 0;
