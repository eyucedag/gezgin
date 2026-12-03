-- Gezgin — C4 web admin (owner decisions 2026-12-03): user search + moderator role, review hiding,
-- merging duplicate places. A merged place is NOT deleted: it gets status 'merged' and `merged_into_id`;
-- what can move to the kept place moves, the rest (e.g. the same person's second review) stays with the merged
-- place. Every action is written to moderation_logs. Admins only. No data is removed.

---------------------------------------------------------------------------
-- Users
---------------------------------------------------------------------------
create or replace function public.admin_find_users(p_query text)
returns table (
  id uuid, username text, display_name text, avatar_path text, roles text[], is_verified boolean,
  suspended_at timestamptz, restricted_until timestamptz, deleted_at timestamptz, created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := lower(btrim(coalesce(p_query, '')));
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  return query
    select p.id, p.username, p.display_name, p.avatar_path,
           coalesce((select array_agg(r.role::text order by r.role) from public.user_roles r where r.user_id = p.id), '{}'),
           p.is_verified, p.suspended_at, p.restricted_until, p.deleted_at, p.created_at
    from public.profiles p
    where q = ''
       or p.username like '%' || replace(replace(ltrim(q, '@'), '%', ''), '_', '\_') || '%'
       or lower(p.display_name) like '%' || replace(replace(q, '%', ''), '_', '\_') || '%'
    order by (p.username = ltrim(q, '@')) desc, p.created_at desc
    limit 50;
end;
$$;

---------------------------------------------------------------------------
-- Reviews: list, hide / publish again. The author cannot undo a hide by editing.
---------------------------------------------------------------------------
create or replace function public.admin_reviews(p_status text default 'all', p_query text default '', p_before timestamptz default null)
returns table (
  id uuid, place_id uuid, place_name text, user_id uuid, username text, rating smallint, body text,
  is_anonymous boolean, status text, updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := lower(btrim(coalesce(p_query, '')));
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  return query
    select r.id, r.place_id, pl.name, r.user_id, pr.username, r.rating, r.body, r.is_anonymous, r.status, r.updated_at
    from public.place_reviews r
    join public.places pl on pl.id = r.place_id
    left join public.profiles pr on pr.id = r.user_id
    where (p_status = 'all' or r.status = p_status)
      and (p_before is null or r.updated_at < p_before)
      and (q = '' or lower(pl.name) like '%' || q || '%' or pr.username like '%' || ltrim(q, '@') || '%' or lower(r.body) like '%' || q || '%')
    order by r.updated_at desc
    limit 50;
end;
$$;

create or replace function public.admin_set_review_status(p_id uuid, p_status text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old text;
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_status not in ('published', 'hidden') then
    raise exception 'unknown status' using errcode = 'check_violation';
  end if;
  select status into old from public.place_reviews where id = p_id for update;
  if not found then
    raise exception 'review not found' using errcode = 'no_data_found';
  end if;
  update public.place_reviews set status = p_status where id = p_id;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status, note)
  values (auth.uid(), 'review', p_id::text, 'set_status', old, p_status, nullif(btrim(coalesce(p_note, '')), ''));
end;
$$;

-- `updated_at` is the date shown on a review: it changes only when the author changes the review,
-- not when an admin hides it or a merge moves it.
create or replace function private.place_reviews_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.rating, new.body, new.is_anonymous) is distinct from (old.rating, old.body, old.is_anonymous) then
    new.updated_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.place_reviews_touch() from public, anon, authenticated;
drop trigger place_reviews_set_updated_at on public.place_reviews;
create trigger place_reviews_set_updated_at before update on public.place_reviews
for each row execute function private.place_reviews_touch();

-- Same as 0010, but an edit keeps a hidden review hidden.
create or replace function public.upsert_review(
  p_place_id uuid, p_rating smallint, p_body text default '', p_anonymous boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if not private.place_is_visible(p_place_id) then
    raise exception 'place not found' using errcode = 'no_data_found';
  end if;
  perform private.check_rate_limit('upsert_review', 30, interval '24 hours');
  insert into public.place_reviews (place_id, user_id, rating, body, is_anonymous)
  values (p_place_id, auth.uid(), p_rating, coalesce(btrim(p_body), ''), coalesce(p_anonymous, false))
  on conflict (place_id, user_id) do update
    set rating = excluded.rating, body = excluded.body, is_anonymous = excluded.is_anonymous;
end;
$$;

---------------------------------------------------------------------------
-- Places: search and merge
---------------------------------------------------------------------------
create or replace function public.admin_find_places(p_query text)
returns table (
  id uuid, name text, subcategory text, status text, lng double precision, lat double precision,
  merged_into_id uuid, created_at timestamptz, reviews integer, saves integer, photos integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := lower(btrim(coalesce(p_query, '')));
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  return query
    select p.id, p.name, p.subcategory, p.status::text,
           extensions.st_x(p.location::extensions.geometry), extensions.st_y(p.location::extensions.geometry),
           p.merged_into_id, p.created_at,
           (select count(*)::integer from public.place_reviews r where r.place_id = p.id),
           (select count(*)::integer from public.saved_places s where s.place_id = p.id),
           (select count(*)::integer from public.place_photos f where f.place_id = p.id)
    from public.places p
    where (q = '' or lower(p.name) like '%' || q || '%' or p.id::text = q)
    order by (lower(p.name) = q) desc, p.created_at desc
    limit 50;
end;
$$;

create or replace function public.admin_merge_place(p_source uuid, p_target uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  src public.places;
  tgt public.places;
  moved jsonb;
  n_saved integer; n_visited integer; n_reviews integer; n_photos integer; n_stops integer; n_messages integer;
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_source = p_target then
    raise exception 'cannot merge a place into itself' using errcode = 'check_violation';
  end if;
  select * into src from public.places where id = p_source for update;
  select * into tgt from public.places where id = p_target for update;
  if src.id is null or tgt.id is null then
    raise exception 'place not found' using errcode = 'no_data_found';
  end if;
  if src.status not in ('published', 'hidden') or tgt.status <> 'published' then
    raise exception 'only a published or hidden place can be merged into a published place' using errcode = 'check_violation';
  end if;

  -- Rows with a per-person key move only when the person has none on the kept place.
  update public.saved_places s set place_id = p_target
  where s.place_id = p_source and not exists (select 1 from public.saved_places x where x.place_id = p_target and x.user_id = s.user_id);
  get diagnostics n_saved = row_count;
  update public.visited_places v set place_id = p_target
  where v.place_id = p_source and not exists (select 1 from public.visited_places x where x.place_id = p_target and x.user_id = v.user_id);
  get diagnostics n_visited = row_count;
  update public.place_reviews r set place_id = p_target
  where r.place_id = p_source and not exists (select 1 from public.place_reviews x where x.place_id = p_target and x.user_id = r.user_id);
  get diagnostics n_reviews = row_count;
  update public.place_photos set place_id = p_target where place_id = p_source;
  get diagnostics n_photos = row_count;
  -- Links only: a stop keeps the point it was saved with.
  update public.route_stops set place_id = p_target where place_id = p_source;
  get diagnostics n_stops = row_count;
  update public.messages set place_id = p_target where place_id = p_source;
  get diagnostics n_messages = row_count;

  update public.places set status = 'merged', merged_into_id = p_target where id = p_source;
  moved := jsonb_build_object('into', p_target, 'saved', n_saved, 'visited', n_visited, 'reviews', n_reviews, 'photos', n_photos,
                              'route_stops', n_stops, 'messages', n_messages);
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status, note, metadata)
  values (auth.uid(), 'place', p_source::text, 'merge', src.status::text, 'merged', nullif(btrim(coalesce(p_note, '')), ''), moved);
  return moved;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.admin_find_users(text)',
    'public.admin_reviews(text, text, timestamptz)',
    'public.admin_set_review_status(uuid, text, text)',
    'public.upsert_review(uuid, smallint, text, boolean)',
    'public.admin_find_places(text)',
    'public.admin_merge_place(uuid, uuid, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
