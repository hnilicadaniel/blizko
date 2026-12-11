-- Blizko: odbery push upozornení patria zariadeniu, nie hre.
-- 11. 12. 2026 po zmazaní všetkých hier zmizli aj odbery (cascade z hier),
-- takže broadcast „sme späť" nemal komu odísť. Táto tabuľka drží odber
-- zariadenia nezávisle od hry; push_subscriptions (nárok v hre) ostáva
-- bez zmeny, send-claim-push funguje ako doteraz.
-- device_id = náhodné ID zariadenia z localStorage (blizko.visitor.v1),
-- žiadne osobné údaje. Endpoint + kľúče sú citlivé — nikdy do logov/reportov.
create table if not exists public.device_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  device_id text not null unique,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.device_push_subscriptions enable row level security;

create policy "anon all" on public.device_push_subscriptions
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.device_push_subscriptions to anon, authenticated;

-- Prenes existujúce odbery z hier, nech zariadenia ostanú aj po ich zmazaní.
insert into public.device_push_subscriptions (device_id, endpoint, p256dh, auth)
select 'legacy-' || id::text, endpoint, p256dh, auth
from public.push_subscriptions
on conflict (endpoint) do nothing;
