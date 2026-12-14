-- District (ilçe) boundaries from OpenStreetMap (© OpenStreetMap contributors, ODbL). Read only by the staff function below.
create table public.admin_districts (
  osm_id bigint primary key,
  name_tr text not null,
  geom extensions.geometry(MultiPolygon, 4326) not null
);
create index admin_districts_geom_idx on public.admin_districts using gist (geom);
alter table public.admin_districts enable row level security;
revoke all on public.admin_districts from anon, authenticated;

create or replace function public.admin_district_of(p_lat double precision, p_lng double precision)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select d.name_tr from public.admin_districts d
  where private.has_role('admin')
    and extensions.st_covers(d.geom, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326))
  order by extensions.st_area(d.geom)
  limit 1
$$;
revoke all on function public.admin_district_of(double precision, double precision) from public, anon;
grant execute on function public.admin_district_of(double precision, double precision) to authenticated;
