-- Blizko: výmena úlohy 1× za večer — nový status misie 'swapped'.
-- Vymenená misia sa neobjaví vo feede ani v štatistikách (tie počítajú
-- len done/given_up) a myCurrentMission ju automaticky vylúči.
alter table public.missions drop constraint if exists missions_status_check;
alter table public.missions add constraint missions_status_check
  check (status in ('active', 'pending', 'done', 'given_up', 'swapped'));
