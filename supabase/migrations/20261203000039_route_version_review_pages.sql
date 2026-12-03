-- Gezgin — C1: concurrent stop edits are detected; reviews are paged.

-- 1) Stop list version: bumped whenever the stops change. The editor sends the version it started from;
--    if someone else saved in between, the save is refused (P0412) and the app asks what to do.
alter table public.routes add column stops_version integer not null default 0;

create or replace function public.save_route_checked(
  p_id uuid, p_title text, p_mode public.route_mode, p_starts_on date, p_ends_on date, p_notes text, p_stops jsonb,
  p_expected_version integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
  cur integer;
begin
  if p_id is not null and p_expected_version is not null then
    select stops_version into cur from public.routes where id = p_id for update;
    if found and cur <> p_expected_version and private.can_edit_route(p_id) then
      raise exception 'route changed since it was opened' using errcode = 'P0412';
    end if;
  end if;
  rid := public.save_route(p_id, p_title, p_mode, p_starts_on, p_ends_on, p_notes, p_stops);
  update public.routes set stops_version = stops_version + 1 where id = rid;
  return rid;
end;
$$;
revoke all on function public.save_route_checked(uuid, text, public.route_mode, date, date, text, jsonb, integer) from public, anon;
grant execute on function public.save_route_checked(uuid, text, public.route_mode, date, date, text, jsonb, integer) to authenticated;

create or replace function public.add_route_stop(p_route uuid, p_place uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_pos integer;
begin
  if not private.can_edit_route(p_route) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  select coalesce(max(position) + 1, 0) into next_pos from public.route_stops where route_id = p_route;
  if next_pos > 99 then
    raise exception 'at most 100 stops' using errcode = 'check_violation';
  end if;
  perform private.insert_route_stop(p_route, next_pos, jsonb_build_object('place_id', p_place));
  update public.routes set updated_at = now(), stops_version = stops_version + 1 where id = p_route;
end;
$$;

-- 2) Reviews, newest first, a page at a time (keyset: the last item's time and id).
create or replace function public.place_review_page(
  p_place_id uuid, p_before_ts timestamptz default null, p_before_id uuid default null, p_limit integer default 20
)
returns table (id uuid, rating smallint, body text, updated_at timestamptz, author text, is_mine boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.rating, r.body, r.updated_at,
         case when r.is_anonymous then null else coalesce(p.display_name, p.username) end,
         r.user_id = auth.uid()
  from public.place_reviews r
  left join public.profiles p on p.id = r.user_id and p.deleted_at is null
  where r.place_id = p_place_id and r.status = 'published' and private.place_is_visible(p_place_id)
    and (p_before_ts is null or (r.updated_at, r.id) < (p_before_ts, coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid)))
  order by r.updated_at desc, r.id desc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;
revoke all on function public.place_review_page(uuid, timestamptz, uuid, integer) from public;
grant execute on function public.place_review_page(uuid, timestamptz, uuid, integer) to anon, authenticated;
