-- Gezgin — fixes from the 2026-12-03 code review.

-- 1) Account deletion: moderation_logs is append-only, but actor_id is `on delete set null`, so deleting a user
--    who has log rows (username change, place resubmission, moderators) failed. Allow exactly that update:
--    actor_id becomes null and nothing else changes. Every other update / delete is still refused.
create or replace function private.prevent_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and tg_table_schema = 'public' and tg_table_name = 'moderation_logs'
     and old.actor_id is not null and new.actor_id is null
     and (to_jsonb(new) - 'actor_id') = (to_jsonb(old) - 'actor_id') then
    return new;
  end if;
  raise exception 'table %.% is append-only', tg_table_schema, tg_table_name
    using errcode = 'insufficient_privilege';
end;
$$;

-- 2) Realtime cannot filter DELETE events, so other people on a route did not see deletions live.
--    Touching the route sends a filtered UPDATE on `routes`, which makes the app refresh everything.
create or replace function public.delete_route_checklist_item(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
begin
  delete from public.route_checklist_items i where i.id = p_id and private.can_edit_route(i.route_id)
  returning i.route_id into rid;
  if rid is null then
    raise exception 'item not found' using errcode = 'no_data_found';
  end if;
  update public.routes set updated_at = now() where id = rid;
end;
$$;

create or replace function public.delete_route_budget_item(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
begin
  delete from public.route_budget_items i where i.id = p_id and private.can_edit_route(i.route_id)
  returning i.route_id into rid;
  if rid is null then
    raise exception 'item not found' using errcode = 'no_data_found';
  end if;
  update public.routes set updated_at = now() where id = rid;
end;
$$;

-- 3) Area alerts: editing an alert that started days ago with a long duration broke the 31-day check
--    (starts_at was kept). An edit now restarts the alert.
create or replace function public.mod_save_area_alert(
  p_id uuid, p_title text, p_body text, p_severity public.alert_severity, p_province_codes text[],
  p_lng double precision, p_lat double precision, p_radius_km integer, p_hours integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = 'insufficient_privilege';
  end if;
  if p_hours is null or p_hours < 1 or p_hours > 24 * 31 then
    raise exception 'duration 1 hour to 31 days' using errcode = 'check_violation';
  end if;
  if p_province_codes is not null and exists (
    select 1 from unnest(p_province_codes) c where not exists (select 1 from public.admin_areas g where g.level = 1 and g.code = c)
  ) then
    raise exception 'unknown province' using errcode = 'check_violation';
  end if;
  if p_id is null then
    insert into public.area_alerts (title, body, severity, province_codes, lng, lat, radius_km, ends_at, created_by)
    values (btrim(p_title), btrim(coalesce(p_body, '')), p_severity, p_province_codes, p_lng, p_lat, p_radius_km,
            now() + make_interval(hours => p_hours), auth.uid())
    returning id into rid;
  else
    update public.area_alerts
    set title = btrim(p_title), body = btrim(coalesce(p_body, '')), severity = p_severity, province_codes = p_province_codes,
        lng = p_lng, lat = p_lat, radius_km = p_radius_km, starts_at = now(),
        ends_at = now() + make_interval(hours => p_hours), updated_at = now()
    where id = p_id
    returning id into rid;
    if rid is null then
      raise exception 'not found' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action)
  values (auth.uid(), 'area_alert', rid::text, case when p_id is null then 'create' else 'update' end);
  return rid;
end;
$$;

-- 4) Area alerts for a very wide map view: a geography envelope spanning ~180° of longitude follows great
--    circles and can wrap the wrong way. The view test now runs in plain lon/lat geometry.
create or replace function public.area_alerts_for(
  p_lng double precision default null, p_lat double precision default null,
  p_west double precision default null, p_south double precision default null,
  p_east double precision default null, p_north double precision default null)
returns table (id uuid, title text, body text, severity public.alert_severity, ends_at timestamptz, area_label text,
               at_me boolean, province_codes text[], lng double precision, lat double precision, radius_km integer)
language sql
stable
security definer
set search_path = ''
as $$
  with active as (
    select a.*, private.area_alert_geom(a) as g from public.area_alerts a
    where a.starts_at <= now() and a.ends_at > now()
  )
  select x.id, x.title, x.body, x.severity, x.ends_at,
         case when x.province_codes is not null then
           (select string_agg(g.name_tr, ', ' order by g.name_tr) from public.admin_areas g where g.level = 1 and g.code = any (x.province_codes))
         end,
         coalesce(p_lng is not null and p_lat is not null
                  and extensions.st_intersects(x.g, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography), false),
         x.province_codes, x.lng, x.lat, x.radius_km
  from active x
  where (p_lng is not null and p_lat is not null
         and extensions.st_intersects(x.g, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography))
     or (p_west is not null
         and extensions.st_intersects(x.g::extensions.geometry,
               extensions.st_makeenvelope(greatest(p_west, -180), greatest(p_south, -90), least(p_east, 180), least(p_north, 90), 4326)))
  order by x.severity desc, x.ends_at
  limit 50;
$$;

-- 5) Data export: submissions without moderator-only fields (reviewer id, review lock).
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'exported_at', now(),
    'user_id', me,
    'email', (select email from auth.users where id = me),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = me),
    'consents', coalesce((select jsonb_agg(to_jsonb(c)) from public.consents c where c.user_id = me), '[]'),
    'places_created', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'description', p.description, 'status', p.status, 'created_at', p.created_at)) from public.places p where p.created_by = me), '[]'),
    'place_submissions', coalesce((select jsonb_agg(to_jsonb(s) - 'reviewer_id' - 'locked_by' - 'locked_until') from public.place_submissions s where s.submitter_id = me), '[]'),
    'place_photos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'place_id', f.place_id, 'caption', f.caption, 'status', f.status, 'created_at', f.created_at)) from public.place_photos f where f.uploader_id = me), '[]'),
    'saved_places', coalesce((select jsonb_agg(to_jsonb(s)) from public.saved_places s where s.user_id = me), '[]'),
    'visited_places', coalesce((select jsonb_agg(to_jsonb(v)) from public.visited_places v where v.user_id = me), '[]'),
    'reviews', coalesce((select jsonb_agg(to_jsonb(r)) from public.place_reviews r where r.user_id = me), '[]'),
    'posts', coalesce((select jsonb_agg(to_jsonb(p)) from public.posts p where p.author_id = me), '[]'),
    'comments', coalesce((select jsonb_agg(to_jsonb(c)) from public.post_comments c where c.author_id = me), '[]'),
    'follows', coalesce((select jsonb_agg(jsonb_build_object('followee_id', f.followee_id, 'created_at', f.created_at)) from public.follows f where f.follower_id = me), '[]'),
    'routes', coalesce((
      select jsonb_agg(to_jsonb(r) || jsonb_build_object(
        'stops', coalesce((select jsonb_agg(to_jsonb(s) order by s.position) from public.route_stops s where s.route_id = r.id), '[]'),
        'checklist', coalesce((select jsonb_agg(to_jsonb(c)) from public.route_checklist_items c where c.route_id = r.id), '[]'),
        'budget', coalesce((select jsonb_agg(to_jsonb(b)) from public.route_budget_items b where b.route_id = r.id), '[]')))
      from public.routes r where r.owner_id = me), '[]'),
    'journeys', coalesce((select jsonb_agg(to_jsonb(j)) from public.journeys j where j.owner_id = me), '[]'),
    'messages_sent', coalesce((select jsonb_agg(jsonb_build_object('conversation_id', m.conversation_id, 'body', m.body, 'created_at', m.created_at)) from public.messages m where m.sender_id = me), '[]')
  );
end;
$$;
