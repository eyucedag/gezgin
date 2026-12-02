-- Gezgin — Phase 4 remainder (owner decisions 2026-12-02):
-- skill cards (a fixed list + up to 3 short free-text skills, self-declared) and travel statistics
-- (countries / Türkiye provinces of places marked "visited"; visible like the profile, can be turned off).
-- Boundary data is loaded by the next (generated) migration.

---------------------------------------------------------------------------
-- Skills
---------------------------------------------------------------------------
create or replace function private.valid_custom_skills(a text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(a) <= 3
    and not exists (select 1 from unnest(a) x where x is null or x <> btrim(x) or char_length(x) not between 2 and 40);
$$;

alter table public.profiles
  add column skills text[] not null default '{}',
  add column custom_skills text[] not null default '{}',
  add column show_travel_stats boolean not null default true,
  add constraint profiles_skills_allowed check (
    cardinality(skills) <= 10 and skills <@ array[
      'first_aid', 'bicycle_repair', 'motorcycle_repair', 'car_repair', 'navigation', 'camping', 'mountaineering',
      'climbing', 'diving', 'swimming', 'sailing', 'kayaking', 'fishing', 'foraging', 'cooking', 'photography',
      'carpentry', 'electrical', 'sewing', 'tour_guiding'
    ]::text[]
  ),
  add constraint profiles_custom_skills_valid check (private.valid_custom_skills(custom_skills));

grant update (skills, custom_skills, show_travel_stats) on public.profiles to authenticated;
grant insert (skills, custom_skills) on public.profiles to authenticated;

-- Skills of a profile, as the viewer may see them (same rule as city, interests …).
create or replace function public.profile_skills(p_user uuid)
returns table (skills text[], custom_skills text[])
language sql
stable
security definer
set search_path = ''
as $$
  select p.skills, p.custom_skills
  from public.profiles p
  where p.id = p_user and p.deleted_at is null and auth.uid() is not null and private.can_see_profile(p.id, auth.uid());
$$;

---------------------------------------------------------------------------
-- Boundaries (countries: level 0, Türkiye provinces: level 1). Read only inside the functions below.
---------------------------------------------------------------------------
create table public.admin_areas (
  code text primary key,                -- country: Natural Earth ADM0_A3 (TUR); province: ISO 3166-2 (TR-34)
  level smallint not null check (level in (0, 1)),
  country_code text not null,
  name_tr text not null,
  geom extensions.geometry(MultiPolygon, 4326) not null
);
create index admin_areas_geom_idx on public.admin_areas using gist (geom);
alter table public.admin_areas enable row level security;
revoke all on public.admin_areas from anon, authenticated;

-- Country / province of one point. Points just outside a (simplified) shape, e.g. on the coast, go to the
-- nearest area within ~20 km (countries) / ~10 km (provinces). Provinces only inside Türkiye.
create or replace function private.area_of(pt extensions.geometry, p_level smallint, p_within double precision)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.code from public.admin_areas a
  where a.level = p_level and extensions.st_dwithin(a.geom, pt, p_within)
  order by extensions.st_distance(a.geom, pt)
  limit 1;
$$;
revoke all on function private.area_of(extensions.geometry, smallint, double precision) from public, anon, authenticated;

-- Travel statistics of a profile. No row = hidden (turned off, private profile, blocked).
-- Only area names and counts leave the server; dates and positions do not.
create or replace function public.profile_travel_stats(p_user uuid)
returns table (place_count integer, countries jsonb, provinces jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  with allowed as (
    select 1 from public.profiles o
    where o.id = p_user and o.deleted_at is null and auth.uid() is not null
      and (o.id = auth.uid() or (o.show_travel_stats and private.can_see_profile(o.id, auth.uid())))
  ),
  pts as (
    select private.public_point(p) as pt
    from public.visited_places v join public.places p on p.id = v.place_id
    where v.user_id = p_user and p.status = 'published' and p.sensitivity <> 'restricted' and exists (select 1 from allowed)
  ),
  hits as (
    select c.country, case when c.country = 'TUR' then private.area_of(pts.pt, 1::smallint, 0.1) end as province
    from pts cross join lateral (select private.area_of(pts.pt, 0::smallint, 0.2) as country) c
  )
  select
    (select count(*)::integer from pts),
    coalesce((select jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name_tr) order by a.name_tr)
              from public.admin_areas a where a.code in (select country from hits)), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name_tr) order by a.name_tr)
              from public.admin_areas a where a.code in (select province from hits)), '[]'::jsonb)
  where exists (select 1 from allowed);
$$;

do $$
declare
  f text;
begin
  foreach f in array array['public.profile_skills(uuid)', 'public.profile_travel_stats(uuid)'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
