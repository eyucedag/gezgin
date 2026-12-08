-- Gezgin — route memory cards (owner decision 2026-12-08): a post can carry a card with chosen route details
-- (dates, mode, stop count, distance and moving time from my journeys on it, the line through its stops).
-- The card is a server-built copy, so it stays when the route changes or is deleted.
alter table public.posts add column route_card jsonb
  check (route_card is null or (jsonb_typeof(route_card) = 'object' and pg_column_size(route_card) <= 32768));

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
    card := card || jsonb_build_object('mode', r.mode);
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
revoke all on function public.create_route_memory(uuid, text[], text, jsonb) from public, anon;
grant execute on function public.create_route_memory(uuid, text[], text, jsonb) to authenticated;

-- Readers gain `route_card` (return types change → recreate; bodies as in 0019 / 0020 / 0041).
drop function if exists public.profile_posts(uuid, timestamptz, integer);
drop function if exists public.post_detail(uuid);
drop function if exists public.admin_pending_video_posts();
drop function if exists public.following_feed(timestamptz, integer);
drop function if exists public.tag_posts(text, timestamptz, integer);
drop function if exists private.post_rows(uuid[]);

create function private.post_rows(p_ids uuid[])
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean, route_card jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.author_id, a.username, a.display_name, a.avatar_path, p.title, p.body, p.status,
         case when p.author_id = auth.uid() then p.reject_reason end,
         p.edited_at, p.created_at,
         coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'storage_path', m.storage_path, 'thumb_path', m.thumb_path,
                                                       'width', m.width, 'height', m.height, 'duration_ms', m.duration_ms) order by m.sort)
                   from public.post_media m where m.post_id = p.id), '[]'::jsonb),
         (select count(*)::integer from public.post_comments c where c.post_id = p.id
            and not private.blocked_between(c.author_id, auth.uid())),
         p.author_id = auth.uid(),
         (select count(*)::integer from public.post_likes l where l.post_id = p.id),
         exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = auth.uid()),
         p.route_card
  from public.posts p join public.profiles a on a.id = p.author_id
  where p.id = any (p_ids) and private.can_see_post(p.id, auth.uid());
$$;
revoke all on function private.post_rows(uuid[]) from public, anon, authenticated;

create function public.profile_posts(p_user uuid, p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean, route_card jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.posts p
    where p.author_id = p_user and (p_before is null or p.created_at < p_before)
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )) r
  order by r.created_at desc;
$$;

create function public.post_detail(p_post uuid)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean, route_card jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from private.post_rows(array[p_post]);
$$;

create function public.admin_pending_video_posts()
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean, route_card jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.posts p where p.status = 'pending' and (select private.has_role('admin')) order by p.created_at limit 100
  )) r
  order by r.created_at;
$$;

create function public.following_feed(p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean, route_card jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.posts p
    where (p_before is null or p.created_at < p_before)
      and (
        (p.author_id = auth.uid() and p.status in ('published', 'pending'))
        or (p.status = 'published' and exists (
              select 1 from public.follows f where f.followee_id = p.author_id and f.follower_id = auth.uid() and f.status = 'accepted'))
      )
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )) r
  order by r.created_at desc;
$$;

create function public.tag_posts(p_tag text, p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean, route_card jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.post_tags t
    join public.posts p on p.id = t.post_id
    where t.tag = translate(ltrim(btrim(coalesce(p_tag, '')), '#'), 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZÂÎÛ', 'abcçdefgğhıijklmnoöpqrsştuüvwxyzâîû')
      and p.status = 'published' and (p_before is null or p.created_at < p_before)
      and private.can_see_post(p.id, auth.uid())
      and not private.blocked_between(p.author_id, auth.uid())
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )) r
  order by r.created_at desc;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.profile_posts(uuid, timestamptz, integer)',
    'public.post_detail(uuid)',
    'public.admin_pending_video_posts()',
    'public.following_feed(timestamptz, integer)',
    'public.tag_posts(text, timestamptz, integer)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;
