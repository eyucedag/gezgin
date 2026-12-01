-- Gezgin — Phase 2b: category catalog, places, sources, map/detail RPCs, admin place entry.
-- Docs: docs/DATABASE_SCHEMA.md §3.2–3.3. Deviation (documented there): attributes are stored as a
-- validated jsonb object on places instead of a separate place_attributes table.

create type public.place_origin as enum ('official', 'open_data', 'business', 'traveler', 'staff');
create type public.place_status as enum ('published', 'hidden', 'archived', 'merged');
create type public.place_sensitivity as enum ('public', 'approximate', 'restricted');
create type public.verification_level as enum ('unverified', 'community', 'moderator', 'official');
create type public.source_kind as enum (
  'municipality', 'ministry', 'national_park', 'tourism_authority', 'cultural_institution',
  'public_agency', 'open_data', 'business', 'site_visit', 'traveler'
);
create type public.attribute_type as enum ('enum', 'boolean', 'text');

---------------------------------------------------------------------------
-- Catalog (slugs are stable identifiers; labels live in the app's i18n files)
---------------------------------------------------------------------------
create table public.categories (
  slug text primary key check (slug ~ '^[a-z_]{2,40}$'),
  icon text not null,
  sort smallint not null,
  active boolean not null,
  release_phase text not null check (release_phase in ('v1', 'v2')),
  created_at timestamptz not null default now()
);

create table public.subcategories (
  slug text primary key check (slug ~ '^[a-z_]{2,40}$'),
  category text not null references public.categories (slug),
  icon text not null,
  sort smallint not null,
  active boolean not null,
  dedupe_radius_m integer not null check (dedupe_radius_m > 0),
  created_at timestamptz not null default now()
);

create table public.attribute_definitions (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  type public.attribute_type not null,
  options text[],
  categories text[] not null default '{}',
  subcategories text[] not null default '{}',
  official_only_values text[],
  max_length integer,
  sort smallint not null,
  constraint attribute_enum_has_options check (type <> 'enum' or cardinality(options) > 0)
);

create or replace function private.is_official_source(kind public.source_kind)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select kind in ('municipality', 'ministry', 'national_park', 'tourism_authority', 'cultural_institution', 'public_agency');
$$;

---------------------------------------------------------------------------
-- Places
---------------------------------------------------------------------------
create table public.places (
  id uuid primary key default gen_random_uuid(),
  subcategory text not null references public.subcategories (slug),
  category text not null references public.categories (slug),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  location extensions.geography(Point, 4326) not null,
  address text check (address is null or char_length(address) <= 300),
  origin public.place_origin not null,
  status public.place_status not null default 'published',
  sensitivity public.place_sensitivity not null default 'public',
  attributes jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object'),
  verification_level public.verification_level not null default 'unverified',
  last_verified_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  merged_into_id uuid references public.places (id),
  business_id uuid, -- reserved for v2 business profiles (FK added then)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index places_location_published_idx on public.places using gist (location) where status = 'published';
create index places_category_idx on public.places (category, subcategory) where status = 'published';

create or replace function private.set_place_category()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select s.category into new.category from public.subcategories s where s.slug = new.subcategory;
  return new;
end;
$$;

create trigger places_set_category
before insert or update of subcategory on public.places
for each row execute function private.set_place_category();

create trigger places_set_updated_at
before update on public.places
for each row execute function private.set_updated_at();

create table public.place_sources (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  kind public.source_kind not null,
  name text not null check (char_length(btrim(name)) between 2 and 160),
  url text check (url is null or (url ~ '^https://' and char_length(url) <= 500)),
  note text check (note is null or char_length(note) <= 500),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index place_sources_place_idx on public.place_sources (place_id);

-- "Official only" attribute values (e.g. potable water) require an official source.
-- Deferred so a place and its source can be inserted in the same transaction.
create or replace function private.check_official_only_attributes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid;
  bad text;
begin
  if tg_table_name = 'places' then
    pid := new.id;
  elsif tg_op = 'DELETE' then
    pid := old.place_id;
  else
    pid := new.place_id;
  end if;
  select d.key into bad
  from public.places p
  join public.attribute_definitions d on d.official_only_values is not null
  where p.id = pid
    and p.attributes ->> d.key = any (d.official_only_values)
    and not exists (
      select 1 from public.place_sources s where s.place_id = p.id and private.is_official_source(s.kind)
    )
  limit 1;
  if bad is not null then
    raise exception 'attribute % requires an official source', bad using errcode = 'check_violation';
  end if;
  return null;
end;
$$;

create constraint trigger places_official_only_attributes
after insert or update of attributes on public.places
deferrable initially deferred
for each row execute function private.check_official_only_attributes();

create constraint trigger place_sources_official_only_attributes
after delete or update of kind on public.place_sources
deferrable initially deferred
for each row execute function private.check_official_only_attributes();

-- BEGIN GENERATED CATALOG (scripts/gen-catalog-sql.mjs — do not edit by hand)
insert into public.categories (slug, icon, sort, active, release_phase)
select slug, icon, sort, active, release_phase
from jsonb_to_recordset($catalog_categories$[{"slug":"accommodation","icon":"tent","sort":1,"active":true,"release_phase":"v1"},{"slug":"travel_needs","icon":"droplet","sort":2,"active":true,"release_phase":"v1"},{"slug":"nature","icon":"mountain-snow","sort":3,"active":true,"release_phase":"v1"},{"slug":"culture","icon":"landmark","sort":4,"active":true,"release_phase":"v1"},{"slug":"work","icon":"tractor","sort":5,"active":false,"release_phase":"v2"},{"slug":"emergency","icon":"hand-heart","sort":6,"active":false,"release_phase":"v1"}]$catalog_categories$::jsonb)
  as x(slug text, icon text, sort smallint, active boolean, release_phase text);

insert into public.subcategories (slug, category, icon, sort, active, dedupe_radius_m)
select slug, category, icon, sort, active, dedupe_radius_m
from jsonb_to_recordset($catalog_subcategories$[{"slug":"campsite","category":"accommodation","icon":"tent","sort":1,"active":true,"dedupe_radius_m":150},{"slug":"caravan_park","category":"accommodation","icon":"caravan","sort":2,"active":true,"dedupe_radius_m":150},{"slug":"wild_camping","category":"accommodation","icon":"tent-tree","sort":3,"active":true,"dedupe_radius_m":100},{"slug":"lodging","category":"accommodation","icon":"bed-double","sort":4,"active":true,"dedupe_radius_m":80},{"slug":"alternative_lodging","category":"accommodation","icon":"house","sort":5,"active":true,"dedupe_radius_m":80},{"slug":"other_accommodation","category":"accommodation","icon":"bed","sort":6,"active":true,"dedupe_radius_m":80},{"slug":"water","category":"travel_needs","icon":"droplet","sort":1,"active":true,"dedupe_radius_m":30},{"slug":"toilet","category":"travel_needs","icon":"toilet","sort":2,"active":true,"dedupe_radius_m":30},{"slug":"shower","category":"travel_needs","icon":"shower-head","sort":3,"active":true,"dedupe_radius_m":30},{"slug":"power","category":"travel_needs","icon":"plug-zap","sort":4,"active":true,"dedupe_radius_m":30},{"slug":"waste","category":"travel_needs","icon":"recycle","sort":5,"active":true,"dedupe_radius_m":30},{"slug":"hygiene","category":"travel_needs","icon":"soap-dispenser-droplet","sort":6,"active":true,"dedupe_radius_m":30},{"slug":"internet","category":"travel_needs","icon":"wifi","sort":7,"active":true,"dedupe_radius_m":50},{"slug":"aid_organization","category":"travel_needs","icon":"hand-heart","sort":8,"active":true,"dedupe_radius_m":80},{"slug":"hiking_trail","category":"nature","icon":"footprints","sort":1,"active":true,"dedupe_radius_m":100},{"slug":"trekking","category":"nature","icon":"backpack","sort":2,"active":true,"dedupe_radius_m":100},{"slug":"cycling_route","category":"nature","icon":"bike","sort":3,"active":true,"dedupe_radius_m":100},{"slug":"summit","category":"nature","icon":"mountain-snow","sort":4,"active":true,"dedupe_radius_m":150},{"slug":"waterfall","category":"nature","icon":"droplets","sort":5,"active":true,"dedupe_radius_m":100},{"slug":"lake","category":"nature","icon":"waves","sort":6,"active":true,"dedupe_radius_m":200},{"slug":"viewpoint","category":"nature","icon":"binoculars","sort":7,"active":true,"dedupe_radius_m":80},{"slug":"cave","category":"nature","icon":"mountain","sort":8,"active":true,"dedupe_radius_m":80},{"slug":"other_nature","category":"nature","icon":"trees","sort":9,"active":true,"dedupe_radius_m":80},{"slug":"historic_building","category":"culture","icon":"castle","sort":1,"active":true,"dedupe_radius_m":60},{"slug":"archaeological_site","category":"culture","icon":"amphora","sort":2,"active":true,"dedupe_radius_m":150},{"slug":"museum","category":"culture","icon":"landmark","sort":3,"active":true,"dedupe_radius_m":60},{"slug":"traditional_settlement","category":"culture","icon":"home","sort":4,"active":true,"dedupe_radius_m":200},{"slug":"local_market","category":"culture","icon":"shopping-basket","sort":5,"active":true,"dedupe_radius_m":80},{"slug":"crafts","category":"culture","icon":"palette","sort":6,"active":true,"dedupe_radius_m":60},{"slug":"workshop_visit","category":"culture","icon":"hammer","sort":7,"active":true,"dedupe_radius_m":60},{"slug":"cultural_site","category":"culture","icon":"theater","sort":8,"active":true,"dedupe_radius_m":80},{"slug":"other_culture","category":"culture","icon":"map-pin","sort":9,"active":true,"dedupe_radius_m":60},{"slug":"agriculture","category":"work","icon":"wheat","sort":1,"active":false,"dedupe_radius_m":100},{"slug":"livestock","category":"work","icon":"beef","sort":2,"active":false,"dedupe_radius_m":100},{"slug":"gardening","category":"work","icon":"sprout","sort":3,"active":false,"dedupe_radius_m":100},{"slug":"construction","category":"work","icon":"hard-hat","sort":4,"active":false,"dedupe_radius_m":100},{"slug":"crafts_work","category":"work","icon":"scissors","sort":5,"active":false,"dedupe_radius_m":100},{"slug":"tourism_work","category":"work","icon":"briefcase","sort":6,"active":false,"dedupe_radius_m":100},{"slug":"gastronomy","category":"work","icon":"chef-hat","sort":7,"active":false,"dedupe_radius_m":100},{"slug":"other_work","category":"work","icon":"tractor","sort":8,"active":false,"dedupe_radius_m":100}]$catalog_subcategories$::jsonb)
  as x(slug text, category text, icon text, sort smallint, active boolean, dedupe_radius_m integer);

insert into public.attribute_definitions (key, type, options, categories, subcategories, official_only_values, max_length, sort)
select key, type::public.attribute_type,
       (select array_agg(v) from jsonb_array_elements_text(options) v),
       (select coalesce(array_agg(v), '{}') from jsonb_array_elements_text(categories) v),
       (select coalesce(array_agg(v), '{}') from jsonb_array_elements_text(subcategories) v),
       (select array_agg(v) from jsonb_array_elements_text(official_only_values) v),
       max_length, sort
from jsonb_to_recordset($catalog_attributes$[{"key":"fee","type":"enum","options":["free","low","paid","unknown"],"categories":["accommodation"],"subcategories":["shower","toilet"],"official_only_values":null,"max_length":null,"sort":1},{"key":"potability","type":"enum","options":["potable","not_potable","unknown"],"categories":[],"subcategories":["water"],"official_only_values":["potable"],"max_length":null,"sort":2},{"key":"caravan_suitable","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":3},{"key":"vehicle_access","type":"enum","options":["car","four_by_four","foot_only","unknown"],"categories":["accommodation","nature"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":4},{"key":"internet","type":"enum","options":["none","weak","good","unknown"],"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":5},{"key":"season","type":"text","options":null,"categories":["accommodation","nature"],"subcategories":[],"official_only_values":null,"max_length":120,"sort":6},{"key":"opening_hours","type":"text","options":null,"categories":["culture"],"subcategories":["shower","toilet"],"official_only_values":null,"max_length":120,"sort":7}]$catalog_attributes$::jsonb)
  as x(key text, type text, options jsonb, categories jsonb, subcategories jsonb, official_only_values jsonb, max_length integer, sort smallint);
-- END GENERATED CATALOG

---------------------------------------------------------------------------
-- Read RPCs (coordinates of "approximate" places are snapped to ~1 km; "restricted" never leaves)
---------------------------------------------------------------------------
create or replace function private.public_point(p public.places)
returns extensions.geometry
language sql
stable
set search_path = ''
as $$
  select case when p.sensitivity = 'approximate'
    then extensions.st_snaptogrid(p.location::extensions.geometry, 0.01)
    else p.location::extensions.geometry end;
$$;

create or replace function public.places_in_view(
  min_lng double precision, min_lat double precision, max_lng double precision, max_lat double precision,
  max_results integer default 2000
)
returns table (id uuid, lng double precision, lat double precision, category text, subcategory text, origin public.place_origin)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id,
         extensions.st_x(private.public_point(p)),
         extensions.st_y(private.public_point(p)),
         p.category, p.subcategory, p.origin
  from public.places p
  join public.subcategories s on s.slug = p.subcategory and s.active
  where p.status = 'published'
    and p.sensitivity <> 'restricted'
    and p.location operator(extensions.&&) extensions.st_makeenvelope(
      greatest(min_lng, -180), greatest(min_lat, -90), least(max_lng, 180), least(max_lat, 90), 4326
    )::extensions.geography
  order by p.created_at desc
  limit least(greatest(coalesce(max_results, 2000), 1), 5000);
$$;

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
    ), '[]'::jsonb)
  )
  from public.places p
  where p.id = place_id and p.status = 'published' and p.sensitivity <> 'restricted';
$$;

---------------------------------------------------------------------------
-- Admin write RPCs (validated server side; audited)
---------------------------------------------------------------------------
create or replace function private.validate_place_attributes(sub text, attrs jsonb)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  k text;
  v jsonb;
  d public.attribute_definitions;
  cat text;
begin
  select category into cat from public.subcategories where slug = sub;
  if jsonb_typeof(attrs) <> 'object' then
    raise exception 'attributes must be an object' using errcode = 'check_violation';
  end if;
  for k, v in select * from jsonb_each(attrs) loop
    select * into d from public.attribute_definitions ad
    where ad.key = k and (sub = any (ad.subcategories) or cat = any (ad.categories));
    if not found then
      raise exception 'attribute % is not allowed for %', k, sub using errcode = 'check_violation';
    end if;
    if d.type = 'boolean' and jsonb_typeof(v) <> 'boolean' then
      raise exception 'attribute % must be boolean', k using errcode = 'check_violation';
    elsif d.type = 'enum' and (jsonb_typeof(v) <> 'string' or not ((v #>> '{}') = any (d.options))) then
      raise exception 'attribute % has an invalid value', k using errcode = 'check_violation';
    elsif d.type = 'text' and (jsonb_typeof(v) <> 'string' or char_length(v #>> '{}') > coalesce(d.max_length, 120)) then
      raise exception 'attribute % is invalid', k using errcode = 'check_violation';
    end if;
  end loop;
end;
$$;

create or replace function public.admin_create_place(
  p_name text,
  p_subcategory text,
  p_lng double precision,
  p_lat double precision,
  p_source_kind public.source_kind,
  p_source_name text,
  p_description text default '',
  p_attributes jsonb default '{}'::jsonb,
  p_sensitivity public.place_sensitivity default 'public',
  p_source_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  is_official boolean := private.is_official_source(p_source_kind);
begin
  if not private.has_role('admin') then
    raise exception 'only admins can add places directly' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.subcategories s where s.slug = p_subcategory and s.active) then
    raise exception 'unknown or inactive subcategory' using errcode = 'check_violation';
  end if;
  if p_lng not between -180 and 180 or p_lat not between -90 and 90 then
    raise exception 'invalid coordinates' using errcode = 'check_violation';
  end if;
  perform private.validate_place_attributes(p_subcategory, coalesce(p_attributes, '{}'::jsonb));

  insert into public.places (subcategory, category, name, description, location, origin, sensitivity, attributes,
                             verification_level, last_verified_at, created_by)
  values (
    p_subcategory, p_subcategory, btrim(p_name), coalesce(btrim(p_description), ''),
    extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    (case when is_official then 'official'
          when p_source_kind = 'open_data' then 'open_data'
          when p_source_kind = 'business' then 'business'
          else 'staff' end)::public.place_origin,
    p_sensitivity, coalesce(p_attributes, '{}'::jsonb),
    (case when is_official then 'official' else 'moderator' end)::public.verification_level,
    now(), auth.uid()
  )
  returning id into new_id;

  insert into public.place_sources (place_id, kind, name, url, created_by)
  values (new_id, p_source_kind, btrim(p_source_name), nullif(btrim(coalesce(p_source_url, '')), ''), auth.uid());

  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, to_status)
  values (auth.uid(), 'place', new_id::text, 'admin_create_place', 'published');
  return new_id;
end;
$$;

create or replace function public.admin_archive_place(place_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_status public.place_status;
begin
  if not private.has_role('admin') then
    raise exception 'only admins can archive places' using errcode = 'insufficient_privilege';
  end if;
  update public.places set status = 'archived' where id = place_id returning status into old_status;
  if not found then
    raise exception 'place not found' using errcode = 'no_data_found';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, to_status)
  values (auth.uid(), 'place', place_id::text, 'admin_archive_place', 'archived');
end;
$$;

---------------------------------------------------------------------------
-- Privileges + RLS
---------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.attribute_definitions enable row level security;
alter table public.places enable row level security;
alter table public.place_sources enable row level security;

revoke all on public.categories, public.subcategories, public.attribute_definitions, public.places, public.place_sources
  from anon, authenticated;

grant select on public.categories, public.subcategories, public.attribute_definitions to anon, authenticated;
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy subcategories_read on public.subcategories for select to anon, authenticated using (true);
create policy attribute_definitions_read on public.attribute_definitions for select to anon, authenticated using (true);

-- Direct reads only for exact-public places (approximate ones go through the RPCs, which snap coordinates).
grant select on public.places, public.place_sources to anon, authenticated;
create policy places_read_public on public.places for select to anon, authenticated
using ((status = 'published' and sensitivity = 'public') or (select private.has_role('admin')));
create policy place_sources_read on public.place_sources for select to anon, authenticated
using (exists (
  select 1 from public.places p
  where p.id = place_id and ((p.status = 'published' and p.sensitivity = 'public') or (select private.has_role('admin')))
));

revoke all on function public.places_in_view(double precision, double precision, double precision, double precision, integer) from public;
revoke all on function public.place_detail(uuid) from public;
revoke all on function public.admin_create_place(text, text, double precision, double precision, public.source_kind, text, text, jsonb, public.place_sensitivity, text) from public;
revoke all on function public.admin_archive_place(uuid) from public;
grant execute on function public.places_in_view(double precision, double precision, double precision, double precision, integer) to anon, authenticated;
grant execute on function public.place_detail(uuid) to anon, authenticated;
grant execute on function public.admin_create_place(text, text, double precision, double precision, public.source_kind, text, text, jsonb, public.place_sensitivity, text) to authenticated;
grant execute on function public.admin_archive_place(uuid) to authenticated;
