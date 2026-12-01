-- Gezgin — Phase 2c: saved / visited places, reviews, condition reports, wrong-info reports,
-- place search and nearby places. Docs: docs/DATABASE_SCHEMA.md §3.3

alter type public.notification_type add value if not exists 'admin_new_place_report';

create type public.place_condition as enum ('open', 'closed', 'dry', 'crowded', 'damaged', 'unsafe', 'other');
create type public.place_report_reason as enum ('closed_permanently', 'wrong_location', 'wrong_info', 'duplicate', 'dangerous', 'other');
create type public.place_report_status as enum ('open', 'resolved', 'dismissed');

-- Visible = published and not restricted (same rule as the map).
create or replace function private.place_is_visible(p_place_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.places p where p.id = p_place_id and p.status = 'published' and p.sensitivity <> 'restricted');
$$;
grant execute on function private.place_is_visible(uuid) to anon, authenticated;

---------------------------------------------------------------------------
-- Saved & visited (private to the user)
---------------------------------------------------------------------------
create table public.saved_places (
  user_id uuid not null references auth.users (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create table public.visited_places (
  user_id uuid not null references auth.users (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  visited_on date not null default current_date,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

---------------------------------------------------------------------------
-- Reviews (one per user and place, public once written)
---------------------------------------------------------------------------
create table public.place_reviews (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '' check (char_length(body) <= 1000),
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (place_id, user_id)
);
create index place_reviews_place_idx on public.place_reviews (place_id, created_at desc);
create trigger place_reviews_set_updated_at before update on public.place_reviews
for each row execute function private.set_updated_at();

create or replace function public.upsert_review(p_place_id uuid, p_rating smallint, p_body text default '')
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
  insert into public.place_reviews (place_id, user_id, rating, body)
  values (p_place_id, auth.uid(), p_rating, coalesce(btrim(p_body), ''))
  on conflict (place_id, user_id) do update set rating = excluded.rating, body = excluded.body, status = 'published';
end;
$$;

create or replace function public.delete_my_review(p_place_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.place_reviews where place_id = p_place_id and user_id = auth.uid();
$$;

-- Public author names for reviews (username + display name only).
create or replace function public.review_authors(p_ids uuid[])
returns table (id uuid, username text, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name from public.profiles p
  where p.id = any (p_ids) and p.deleted_at is null
    and exists (select 1 from public.place_reviews r where r.user_id = p.id and r.status = 'published');
$$;

---------------------------------------------------------------------------
-- Condition reports ("the fountain is dry"), active for 14 days
---------------------------------------------------------------------------
create table public.place_condition_reports (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  condition public.place_condition not null,
  note text check (note is null or char_length(note) <= 300),
  observed_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);
create index place_condition_reports_idx on public.place_condition_reports (place_id, expires_at desc);

create or replace function public.report_condition(p_place_id uuid, p_condition public.place_condition, p_note text default null)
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
  perform private.check_rate_limit('report_condition', 20, interval '24 hours');
  insert into public.place_condition_reports (place_id, user_id, condition, note)
  values (p_place_id, auth.uid(), p_condition, nullif(btrim(coalesce(p_note, '')), ''));
end;
$$;

---------------------------------------------------------------------------
-- Wrong-information reports → admins
---------------------------------------------------------------------------
create table public.place_reports (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  reporter_id uuid references auth.users (id) on delete set null,
  reason public.place_report_reason not null,
  details text check (details is null or char_length(details) <= 1000),
  status public.place_report_status not null default 'open',
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index place_reports_status_idx on public.place_reports (status, created_at desc);

create or replace function public.report_place(p_place_id uuid, p_reason public.place_report_reason, p_details text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  place_name text;
  new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  select name into place_name from public.places where id = p_place_id and status = 'published';
  if not found then
    raise exception 'place not found' using errcode = 'no_data_found';
  end if;
  perform private.check_rate_limit('report_place', 20, interval '24 hours');
  insert into public.place_reports (place_id, reporter_id, reason, details)
  values (p_place_id, auth.uid(), p_reason, nullif(btrim(coalesce(p_details, '')), ''))
  returning id into new_id;
  perform private.notify_admins('admin_new_place_report', jsonb_build_object('report_id', new_id, 'place_id', p_place_id, 'name', place_name));
end;
$$;

create or replace function public.admin_set_place_report_status(p_report_id uuid, p_status public.place_report_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'only admins can update reports' using errcode = 'insufficient_privilege';
  end if;
  update public.place_reports
  set status = p_status,
      resolved_by = case when p_status = 'open' then null else auth.uid() end,
      resolved_at = case when p_status = 'open' then null else now() end
  where id = p_report_id;
  if not found then
    raise exception 'report not found' using errcode = 'no_data_found';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, to_status)
  values (auth.uid(), 'place_report', p_report_id::text, 'set_place_report_status', p_status::text);
end;
$$;

---------------------------------------------------------------------------
-- Rating summary, search and nearby
---------------------------------------------------------------------------
create or replace function public.place_rating(p_place_id uuid)
returns table (rating_avg numeric, rating_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select round(avg(r.rating)::numeric, 1), count(*)::integer
  from public.place_reviews r
  where r.place_id = p_place_id and r.status = 'published' and private.place_is_visible(p_place_id);
$$;

-- Accent/case-insensitive name search (Turkish-friendly via unaccent), nearest first when a point is given.
create or replace function public.search_places(
  p_query text, p_lng double precision default null, p_lat double precision default null, p_limit integer default 20
)
returns table (id uuid, name text, category text, subcategory text, lng double precision, lat double precision, distance_m integer)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (select lower(extensions.unaccent(btrim(coalesce(p_query, '')))) as text)
  select p.id, p.name, p.category, p.subcategory,
         extensions.st_x(private.public_point(p)), extensions.st_y(private.public_point(p)),
         case when p_lng is null or p_lat is null then null
              else round(extensions.st_distance(p.location,
                     extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography))::integer end
  from public.places p, q
  where char_length(q.text) >= 2
    and p.status = 'published' and p.sensitivity <> 'restricted'
    and (lower(extensions.unaccent(p.name)) like '%' || q.text || '%'
         or extensions.similarity(lower(extensions.unaccent(p.name)), q.text) > 0.35)
  order by (lower(extensions.unaccent(p.name)) like q.text || '%') desc,
           extensions.similarity(lower(extensions.unaccent(p.name)), q.text) desc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

create or replace function public.nearby_places(
  p_lng double precision, p_lat double precision, p_categories text[] default null, p_limit integer default 30
)
returns table (id uuid, name text, category text, subcategory text, lng double precision, lat double precision, distance_m integer)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g)
  select p.id, p.name, p.category, p.subcategory,
         extensions.st_x(private.public_point(p)), extensions.st_y(private.public_point(p)),
         round(extensions.st_distance(p.location, me.g))::integer
  from public.places p, me
  where p.status = 'published' and p.sensitivity <> 'restricted'
    and (p_categories is null or p.category = any (p_categories))
    and extensions.st_dwithin(p.location, me.g, 100000)
  order by p.location operator(extensions.<->) me.g
  limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;

---------------------------------------------------------------------------
-- Privileges + RLS
---------------------------------------------------------------------------
alter table public.saved_places enable row level security;
alter table public.visited_places enable row level security;
alter table public.place_reviews enable row level security;
alter table public.place_condition_reports enable row level security;
alter table public.place_reports enable row level security;

revoke all on public.saved_places, public.visited_places, public.place_reviews, public.place_condition_reports, public.place_reports
  from anon, authenticated;

-- Saved / visited: the owner manages their own rows directly.
grant select, insert, delete on public.saved_places to authenticated;
create policy saved_places_own on public.saved_places for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.place_is_visible(place_id));

grant select, insert, update, delete on public.visited_places to authenticated;
create policy visited_places_own on public.visited_places for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.place_is_visible(place_id));

-- Reviews and active condition reports are public for visible places; writes go through RPCs.
grant select on public.place_reviews, public.place_condition_reports to anon, authenticated;
create policy place_reviews_public on public.place_reviews for select to anon, authenticated
using ((status = 'published' and private.place_is_visible(place_id)) or user_id = (select auth.uid()) or (select private.has_role('admin')));
create policy place_condition_reports_public on public.place_condition_reports for select to anon, authenticated
using ((expires_at > now() and private.place_is_visible(place_id)) or (select private.has_role('admin')));

grant select on public.place_reports to authenticated;
create policy place_reports_own_or_admin on public.place_reports for select to authenticated
using (reporter_id = (select auth.uid()) or (select private.has_role('admin')));

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.upsert_review(uuid, smallint, text)',
    'public.delete_my_review(uuid)',
    'public.report_condition(uuid, public.place_condition, text)',
    'public.report_place(uuid, public.place_report_reason, text)',
    'public.admin_set_place_report_status(uuid, public.place_report_status)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  foreach f in array array[
    'public.review_authors(uuid[])',
    'public.place_rating(uuid)',
    'public.search_places(text, double precision, double precision, integer)',
    'public.nearby_places(double precision, double precision, text[], integer)'
  ] loop
    execute format('revoke all on function %s from public', f);
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop;
end;
$$;
