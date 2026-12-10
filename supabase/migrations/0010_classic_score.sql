-- 0010: Klasika — body kola ako stĺpec players.score (návrh č. 8).
-- Doteraz sa body klasiky počítali len z misií; keď hráč odišiel, jeho misie
-- sa zmazali a zostávajúcim hráčom padli body aj na finálnej obrazovke
-- (víťaz kontumácie/rozstrelu ukázal 0 bodov).
-- Odteraz sa body zapisujú do players.score (kolo) a players.total_points
-- (večer) priamo pri potvrdení/vzdaní; kód číta max(stĺpec, misie), takže
-- hry rozohrané pred migráciou sa nezmenia. Pri odvete sa score vynuluje.
alter table public.players
  add column if not exists score integer not null default 0;
