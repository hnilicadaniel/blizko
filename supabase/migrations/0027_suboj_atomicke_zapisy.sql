-- 0027: Súboj mozgov — atomické zápisy pre 15 tímov (16. 12. 2026).
-- Odpoveď, hlas o prestávkach a pripojenie tímu sa zapíšu jedným UPDATE
-- s row lockom priamo v Postgrese, takže 15 súbežných tímov sa nebije
-- o verziu celého stavu večera cez HTTP retry v Edge Function.
-- Volá ich len game-api so service role; anon/authenticated nemajú prístup.
-- Kým migrácia nie je aplikovaná, game-api padá späť na starý zápis.

create or replace function public.suboj_join_team(
  p_code text,
  p_team jsonb,
  p_color text,
  p_palette jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  st jsonb;
  active_count int;
  chosen_color text;
  new_team jsonb;
begin
  select kviz_state into st
  from public.games
  where code = p_code and kviz_state ->> 'suboj' = 'true'
  for update;
  if st is null then
    return jsonb_build_object('error', 'Večer s týmto kódom neexistuje. Skontroluj kód na TV obrazovke.');
  end if;
  if st ->> 'phase' = 'finished' then
    return jsonb_build_object('error', 'Tento večer už skončil.');
  end if;
  select count(*) into active_count
  from jsonb_array_elements(coalesce(st -> 'teams', '[]'::jsonb)) t
  where coalesce((t ->> 'removed')::boolean, false) = false;
  if active_count >= 15 then
    return jsonb_build_object('error', 'Večer je plný (najviac 15 tímov).');
  end if;
  if exists (
    select 1
    from jsonb_array_elements(coalesce(st -> 'teams', '[]'::jsonb)) t
    where coalesce((t ->> 'removed')::boolean, false) = false
      and lower(t ->> 'name') = lower(p_team ->> 'name')
  ) then
    return jsonb_build_object('error', 'Tím s týmto názvom už hrá. Vyberte si iný názov.');
  end if;

  if p_color ~ '^#[0-9a-fA-F]{6}$' and not exists (
    select 1
    from jsonb_array_elements(coalesce(st -> 'teams', '[]'::jsonb)) t
    where coalesce((t ->> 'removed')::boolean, false) = false
      and t ->> 'color' = p_color
  ) then
    chosen_color := p_color;
  else
    select c into chosen_color
    from jsonb_array_elements_text(p_palette) c
    where not exists (
      select 1
      from jsonb_array_elements(coalesce(st -> 'teams', '[]'::jsonb)) t
      where coalesce((t ->> 'removed')::boolean, false) = false
        and t ->> 'color' = c
    )
    limit 1;
    if chosen_color is null then
      chosen_color := p_palette ->> (active_count % jsonb_array_length(p_palette));
    end if;
  end if;

  new_team := p_team || jsonb_build_object(
    'color', chosen_color,
    'score', 0,
    'roundScores', '[]'::jsonb,
    'correct', 0,
    'fastestMs', null,
    'joinedAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'lastSeenAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  );
  st := jsonb_set(st, '{teams}', coalesce(st -> 'teams', '[]'::jsonb) || jsonb_build_array(new_team));
  st := jsonb_set(st, '{log}', coalesce(st -> 'log', '[]'::jsonb) ||
    jsonb_build_array('Tím „' || (p_team ->> 'name') || '" sa pripojil (' || (p_team ->> 'members') || ' ľudí).'));
  st := jsonb_set(st, '{version}', to_jsonb(coalesce((st ->> 'version')::int, 0) + 1));
  update public.games set kviz_state = st where code = p_code;
  return jsonb_build_object('ok', true, 'teamId', p_team ->> 'id');
end;
$$;

create or replace function public.suboj_vote_break(
  p_code text,
  p_token_hash text,
  p_choice text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  st jsonb;
  team_id text;
begin
  select kviz_state into st
  from public.games
  where code = p_code and kviz_state ->> 'suboj' = 'true'
  for update;
  if st is null then
    return jsonb_build_object('error', 'Večer s týmto kódom neexistuje. Skontroluj kód na TV obrazovke.');
  end if;
  select t ->> 'id' into team_id
  from jsonb_array_elements(coalesce(st -> 'teams', '[]'::jsonb)) t
  where coalesce((t ->> 'removed')::boolean, false) = false
    and t ->> 'tokenHash' = p_token_hash
  limit 1;
  if team_id is null then
    return jsonb_build_object('error', 'Tento telefón nie je pripojený ako tím. Pripoj sa kódom večera.');
  end if;
  if coalesce((st -> 'breakVote' ->> 'open')::boolean, false) = false then
    return jsonb_build_object('error', 'Hlasovanie o prestávkach práve nebeží.');
  end if;
  st := jsonb_set(st, array['breakVote', 'votes', team_id], to_jsonb(p_choice));
  st := jsonb_set(st, '{version}', to_jsonb(coalesce((st ->> 'version')::int, 0) + 1));
  update public.games set kviz_state = st where code = p_code;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.suboj_answer(
  p_code text,
  p_token_hash text,
  p_choice jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  st jsonb;
  team_id text;
  cur jsonb;
  q jsonb;
  started timestamptz;
  ends timestamptz;
  secs int;
  ms int;
  active_count int;
  answered_count int;
begin
  select kviz_state into st
  from public.games
  where code = p_code and kviz_state ->> 'suboj' = 'true'
  for update;
  if st is null then
    return jsonb_build_object('error', 'Večer s týmto kódom neexistuje. Skontroluj kód na TV obrazovke.');
  end if;
  select t ->> 'id' into team_id
  from jsonb_array_elements(coalesce(st -> 'teams', '[]'::jsonb)) t
  where coalesce((t ->> 'removed')::boolean, false) = false
    and t ->> 'tokenHash' = p_token_hash
  limit 1;
  if team_id is null then
    return jsonb_build_object('error', 'Tento telefón nie je pripojený ako tím. Pripoj sa kódom večera.');
  end if;
  cur := st -> 'current';
  if cur is null or cur = 'null'::jsonb
     or coalesce((cur ->> 'revealed')::boolean, false)
     or (st ->> 'phase') not in ('question', 'practice') then
    return jsonb_build_object('error', 'Otázka práve nebeží.');
  end if;
  if cur ->> 'startedAt' is null or cur ->> 'endsAt' is null then
    return jsonb_build_object('error', 'Počkajte, kým moderátor spustí časomieru — až vtedy sa zobrazia možnosti.');
  end if;
  if cur -> 'answers' ? team_id then
    return jsonb_build_object('error', 'Odpoveď už máte odoslanú — prvá odpoveď je konečná.');
  end if;
  started := (cur ->> 'startedAt')::timestamptz;
  ends := (cur ->> 'endsAt')::timestamptz;
  if now() > ends + interval '2 seconds' then
    return jsonb_build_object('error', 'Čas na odpoveď vypršal.');
  end if;
  if coalesce((cur ->> 'practice')::boolean, false) then
    q := st -> 'practice' -> (cur ->> 'index')::int;
  else
    q := st -> 'questions' -> (cur ->> 'index')::int;
  end if;
  if q ->> 'type' = 'zoradovacka' then
    if jsonb_typeof(p_choice) <> 'array'
       or jsonb_array_length(p_choice) <> 4
       or (select count(distinct v) from jsonb_array_elements_text(p_choice) v) <> 4
       or exists (
         select 1 from jsonb_array_elements_text(p_choice) v
         where v !~ '^[0-3]$'
       ) then
      return jsonb_build_object('error', 'Zoraďte všetky 4 položky.');
    end if;
  else
    if jsonb_typeof(p_choice) <> 'number'
       or (p_choice #>> '{}')::numeric <> floor((p_choice #>> '{}')::numeric)
       or (p_choice #>> '{}')::int < 0
       or (p_choice #>> '{}')::int > 3 then
      return jsonb_build_object('error', 'Neplatná odpoveď.');
    end if;
  end if;
  secs := coalesce((cur ->> 'seconds')::int, 20);
  ms := least(secs * 1000, greatest(0, round(extract(epoch from (now() - started)) * 1000)::int));
  st := jsonb_set(st, array['current', 'answers', team_id], jsonb_build_object(
    'choice', p_choice,
    'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'ms', ms
  ));
  st := jsonb_set(st, '{version}', to_jsonb(coalesce((st ->> 'version')::int, 0) + 1));
  update public.games set kviz_state = st where code = p_code;

  select count(*) into active_count
  from jsonb_array_elements(coalesce(st -> 'teams', '[]'::jsonb)) t
  where coalesce((t ->> 'removed')::boolean, false) = false;
  select count(*) into answered_count
  from jsonb_array_elements(coalesce(st -> 'teams', '[]'::jsonb)) t
  where coalesce((t ->> 'removed')::boolean, false) = false
    and (st -> 'current' -> 'answers') ? (t ->> 'id');
  return jsonb_build_object(
    'ok', true,
    'allAnswered', active_count > 0 and answered_count >= active_count
  );
end;
$$;

revoke all on function public.suboj_join_team(text, jsonb, text, jsonb) from public, anon, authenticated;
revoke all on function public.suboj_vote_break(text, text, text) from public, anon, authenticated;
revoke all on function public.suboj_answer(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.suboj_join_team(text, jsonb, text, jsonb) to service_role;
grant execute on function public.suboj_vote_break(text, text, text) to service_role;
grant execute on function public.suboj_answer(text, text, jsonb) to service_role;
