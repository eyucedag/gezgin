-- Gezgin — route travel types (owner request 2026-12-10): several can be chosen (`modes`), "caravan" and
-- "hitchhiking" are added; "hiking", "public transport" and "mixed" are no longer offered in the app
-- (the enum keeps them so old routes, messages and memory cards still read). `mode` stays as the first choice
-- for older readers. Only one route existed (car), so nothing is lost.
alter type public.route_mode add value if not exists 'caravan';
alter type public.route_mode add value if not exists 'hitchhiking';

alter table public.routes add column modes public.route_mode[] not null default '{}'
  check (cardinality(modes) <= 8);
update public.routes set modes = case when mode::text in ('hiking') then array['walking']::public.route_mode[]
                                      when mode::text in ('public_transport', 'mixed') then '{}'::public.route_mode[]
                                      else array[mode] end;

-- Keeps `mode` = first of `modes`, and `modes` following an older client that only sets `mode`.
create or replace function private.routes_sync_modes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.mode is distinct from old.mode and new.modes = old.modes then
    new.modes := array[new.mode];
  elsif tg_op = 'INSERT' and cardinality(new.modes) = 0 then
    new.modes := array[new.mode];
  end if;
  if cardinality(new.modes) > 0 then
    new.mode := new.modes[1];
  end if;
  return new;
end;
$$;
create trigger routes_sync_modes before insert or update on public.routes
for each row execute function private.routes_sync_modes();

-- Same as save_route_checked (0039) with several travel types.
create or replace function public.save_route_v2(
  p_id uuid, p_title text, p_modes public.route_mode[], p_starts_on date, p_ends_on date, p_notes text, p_stops jsonb,
  p_expected_version integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
  ms public.route_mode[] := coalesce((select array_agg(distinct m) from unnest(coalesce(p_modes, '{}')) m), '{}');
begin
  if cardinality(ms) = 0 then
    raise exception 'choose a travel type' using errcode = 'check_violation';
  end if;
  -- keep the order the user chose
  ms := array(select m from unnest(p_modes) with ordinality u(m, o) group by m order by min(o));
  rid := public.save_route_checked(p_id, p_title, ms[1], p_starts_on, p_ends_on, p_notes, p_stops, p_expected_version);
  update public.routes set modes = ms where id = rid;
  return rid;
end;
$$;
revoke all on function public.save_route_v2(uuid, text, public.route_mode[], date, date, text, jsonb, integer) from public, anon;
grant execute on function public.save_route_v2(uuid, text, public.route_mode[], date, date, text, jsonb, integer) to authenticated;

-- Route messages carry all travel types too (same as 0041 otherwise).
create or replace function public.send_route_message(p_id uuid, p_route uuid, p_conversation uuid default null, p_to uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv uuid;
  r public.routes;
  snap jsonb;
begin
  if exists (select 1 from public.messages where id = p_id) then
    return (select conversation_id from public.messages where id = p_id and sender_id = auth.uid());
  end if;
  select * into r from public.routes where id = p_route;
  if not found or not private.can_edit_route(p_route) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  snap := jsonb_build_object(
    'title', r.title, 'mode', r.mode, 'modes', to_jsonb(r.modes), 'starts_on', r.starts_on, 'ends_on', r.ends_on,
    'stops', coalesce((
      select jsonb_agg(jsonb_build_object('name', s.name, 'stop_type', s.stop_type, 'lng', s.lng, 'lat', s.lat) order by s.position)
      from public.route_stops s where s.route_id = p_route
    ), '[]'::jsonb)
  );
  conv := private.conversation_for_send(p_conversation, p_to);
  insert into public.messages (id, conversation_id, sender_id, kind, route_id, route_snapshot, location_label)
  values (p_id, conv, auth.uid(), 'route', p_route, snap, left(r.title, 120));
  perform private.after_send(conv);
  return conv;
end;
$$;

-- Memory cards carry all travel types (same as 0058 otherwise).
create or replace function public.create_route_memory(p_route uuid, p_fields text[], p_body text default '', p_photos jsonb default '[]'::jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.routes;
  card jsonb;
  new_id uuid;
  ph jsonb;
  i integer := 0;
  photos jsonb := coalesce(p_photos, '[]'::jsonb);
  f text[] := coalesce(p_fields, '{}');
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  select * into r from public.routes where id = p_route;
  if not found or not private.can_edit_route(p_route) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  if not f <@ array['dates', 'mode', 'stops', 'distance', 'duration', 'line'] then
    raise exception 'unknown field' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(photos) <> 'array' or jsonb_array_length(photos) > 5 then
    raise exception 'at most 5 photos' using errcode = 'check_violation';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) > 2000 then
    raise exception 'too long' using errcode = 'check_violation';
  end if;
  perform private.check_rate_limit('create_post', 30, interval '24 hours');

  card := jsonb_build_object('title', r.title);
  if 'dates' = any (f) then
    card := card || jsonb_build_object('starts_on', r.starts_on, 'ends_on', r.ends_on);
  end if;
  if 'mode' = any (f) then
    card := card || jsonb_build_object('mode', r.mode, 'modes', to_jsonb(r.modes));
  end if;
  if 'stops' = any (f) then
    card := card || jsonb_build_object('stop_count', (select count(*) from public.route_stops s where s.route_id = r.id));
  end if;
  if 'distance' = any (f) then
    card := card || jsonb_build_object('distance_m',
      (select coalesce(sum(j.distance_m), 0) from public.journeys j where j.route_id = r.id and j.owner_id = auth.uid() and j.status = 'finished'));
  end if;
  if 'duration' = any (f) then
    card := card || jsonb_build_object('moving_s',
      (select coalesce(sum(j.moving_s), 0) from public.journeys j where j.route_id = r.id and j.owner_id = auth.uid() and j.status = 'finished'));
  end if;
  if 'line' = any (f) then
    card := card || jsonb_build_object('line',
      coalesce((select jsonb_agg(jsonb_build_array(round(s.lng::numeric, 5), round(s.lat::numeric, 5)) order by s.position)
                from (select * from public.route_stops x where x.route_id = r.id order by x.position limit 100) s), '[]'::jsonb));
  end if;

  insert into public.posts (author_id, title, body, status, route_card)
  values (auth.uid(), null, btrim(coalesce(p_body, '')), 'published', card)
  returning id into new_id;
  for ph in select * from jsonb_array_elements(photos) loop
    insert into public.post_media (post_id, owner_id, storage_path, thumb_path, width, height, sort)
    values (new_id, auth.uid(), ph ->> 'storage_path', ph ->> 'thumb_path', (ph ->> 'width')::integer, (ph ->> 'height')::integer, i);
    i := i + 1;
  end loop;
  return new_id;
end;
$$;
