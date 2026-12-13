-- Hra začne až po intre (Daniel 13. 12. 2026, všetkých 11 hier):
-- server do intro_until odmieta herné akcie a časovače prvého kola
-- sú posunuté za intro.
alter table public.games add column if not exists intro_until timestamptz;
