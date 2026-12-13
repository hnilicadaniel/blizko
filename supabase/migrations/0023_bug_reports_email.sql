-- 0023: nepovinný email pri hlásení chyby (Daniel 13. 12. 2026).
-- Ak hráč vo formulári „Nahlásiť chybu" vyplní email, uloží sa
-- s hlásením, aby mu Daniel mohol odpovedať. Bez emailu ostáva
-- hlásenie anonymné. Po migrácii redeploy game-api.

alter table public.bug_reports
  add column if not exists email text;
