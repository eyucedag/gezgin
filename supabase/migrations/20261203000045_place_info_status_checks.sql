-- Gezgin — part 6 (owner decisions 2026-12-03): up-to-date place info on the place card.
-- * Opening hours, season (open months) and price: entered only by admins (admin_set_place_info), logged.
-- * Anyone signed in can say "I was here today: open / closed" (one answer per person, place and day).
--   The card shows the last "open" date and how many people confirmed. When at least 3 people say "closed"
--   within 30 days and they outnumber the "open" answers, admins get one notification (at most every 30 days).

create type public.place_price_kind as enum ('free', 'paid', 'donation');
alter type public.notification_type add value if not exists 'admin_place_maybe_closed';

alter table public.places
  add column opening_hours text check (opening_hours is null or char_length(opening_hours) between 1 and 200),
  add column season_months smallint[] check (season_months is null or (cardinality(season_months) between 1 and 12 and season_months <@ array[1,2,3,4,5,6,7,8,9,10,11,12]::smallint[])),
  add column price_kind public.place_price_kind,
  add column price_note text check (price_note is null or char_length(price_note) between 1 and 200),
  add column info_updated_at timestamptz;

create table public.place_status_checks (
  place_id uuid not null references public.places (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  check_day date not null default ((now() at time zone 'Europe/Istanbul')::date),
  is_open boolean not null,
  created_at timestamptz not null default now(),
  primary key (place_id, user_id, check_day)
);
create index place_status_checks_place_idx on public.place_status_checks (place_id, created_at desc);
alter table public.place_status_checks enable row level security;
-- No policies: read and written only through the functions below.

create or replace function public.confirm_place_status(p_place_id uuid, p_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  closed_n integer;
  open_n integer;
  pname text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if not private.place_is_visible(p_place_id) then
    raise exception 'place not found' using errcode = 'no_data_found';
  end if;
  perform private.check_rate_limit('confirm_place_status', 50, interval '24 hours');
  insert into public.place_status_checks (place_id, user_id, is_open)
  values (p_place_id, auth.uid(), p_open)
  on conflict (place_id, user_id, check_day) do update set is_open = excluded.is_open, created_at = now();

  if not p_open then
    select count(distinct user_id) filter (where not is_open), count(distinct user_id) filter (where is_open)
      into closed_n, open_n
    from public.place_status_checks
    where place_id = p_place_id and created_at > now() - interval '30 days';
    if closed_n >= 3 and closed_n > open_n and not exists (
      select 1 from public.notifications n
      where n.type = 'admin_place_maybe_closed' and n.data ->> 'place_id' = p_place_id::text and n.created_at > now() - interval '30 days'
    ) then
      select name into pname from public.places where id = p_place_id;
      perform private.notify_admins('admin_place_maybe_closed', jsonb_build_object('place_id', p_place_id, 'name', pname, 'closed', closed_n));
    end if;
  end if;
end;
$$;

create or replace function public.admin_set_place_info(
  p_place_id uuid, p_opening_hours text, p_season_months smallint[], p_price_kind public.place_price_kind, p_price_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  update public.places set
    opening_hours = nullif(btrim(coalesce(p_opening_hours, '')), ''),
    season_months = case when p_season_months is null or cardinality(p_season_months) in (0, 12) then null
                         else (select array_agg(distinct m order by m) from unnest(p_season_months) m) end,
    price_kind = p_price_kind,
    price_note = nullif(btrim(coalesce(p_price_note, '')), ''),
    info_updated_at = now()
  where id = p_place_id and status = 'published';
  if not found then
    raise exception 'place not found' using errcode = 'no_data_found';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, metadata)
  values (auth.uid(), 'place', p_place_id::text, 'set_info',
          jsonb_build_object('opening_hours', p_opening_hours, 'season_months', p_season_months, 'price_kind', p_price_kind, 'price_note', p_price_note));
end;
$$;

-- Same as 0005, plus the new info and the "open / closed" summary.
create or replace function public.place_detail(place_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.name,
    'description', p.description,
    'category', p.category,
    'subcategory', p.subcategory,
    'lng', extensions.st_x(private.public_point(p)),
    'lat', extensions.st_y(private.public_point(p)),
    'approximate', p.sensitivity = 'approximate',
    'address', p.address,
    'origin', p.origin,
    'attributes', p.attributes,
    'verification_level', p.verification_level,
    'last_verified_at', p.last_verified_at,
    'created_at', p.created_at,
    'has_official_source', exists (select 1 from public.place_sources s where s.place_id = p.id and private.is_official_source(s.kind)),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('kind', s.kind, 'name', s.name, 'url', s.url) order by s.created_at)
      from public.place_sources s where s.place_id = p.id
    ), '[]'::jsonb),
    'opening_hours', p.opening_hours,
    'season_months', p.season_months,
    'price_kind', p.price_kind,
    'price_note', p.price_note,
    'info_updated_at', p.info_updated_at,
    'last_open_at', (select max(c.created_at) from public.place_status_checks c where c.place_id = p.id and c.is_open),
    'open_confirmations', (select count(distinct c.user_id) from public.place_status_checks c where c.place_id = p.id and c.is_open and c.created_at > now() - interval '90 days'),
    'closed_reports', (select count(distinct c.user_id) from public.place_status_checks c where c.place_id = p.id and not c.is_open and c.created_at > now() - interval '30 days'),
    'my_check_today', (select c.is_open from public.place_status_checks c where c.place_id = p.id and c.user_id = auth.uid()
                        and c.check_day = (now() at time zone 'Europe/Istanbul')::date)
  )
  from public.places p
  where p.id = place_id and p.status = 'published' and p.sensitivity <> 'restricted';
$$;

-- Same as 0038, plus the person's open / closed answers.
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
    'place_status_checks', coalesce((select jsonb_agg(jsonb_build_object('place_id', c.place_id, 'is_open', c.is_open, 'created_at', c.created_at)) from public.place_status_checks c where c.user_id = me), '[]'),
    'messages_sent', coalesce((select jsonb_agg(jsonb_build_object('conversation_id', m.conversation_id, 'body', m.body, 'created_at', m.created_at)) from public.messages m where m.sender_id = me), '[]')
  );
end;
$$;

revoke all on function public.confirm_place_status(uuid, boolean) from public, anon;
grant execute on function public.confirm_place_status(uuid, boolean) to authenticated;
revoke all on function public.admin_set_place_info(uuid, text, smallint[], public.place_price_kind, text) from public, anon;
grant execute on function public.admin_set_place_info(uuid, text, smallint[], public.place_price_kind, text) to authenticated;
