-- Gezgin — elevation gain / loss per journey (owner request 2026-12-13). Only two totals are stored (computed on the
-- device from GPS altitude with a noise filter); no altitude per track point. Additive; old apps keep working.

alter table public.journeys
  add column ascent_m integer not null default 0 check (ascent_m between 0 and 1000000),
  add column descent_m integer not null default 0 check (descent_m between 0 and 1000000);

create or replace function public.set_journey_elevation(p_id uuid, p_ascent_m integer, p_descent_m integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  update public.journeys
  set ascent_m = least(1000000, greatest(0, coalesce(p_ascent_m, 0))),
      descent_m = least(1000000, greatest(0, coalesce(p_descent_m, 0)))
  where id = p_id and owner_id = auth.uid();
  if not found then
    raise exception 'journey not found' using errcode = 'no_data_found';
  end if;
end;
$$;
revoke all on function public.set_journey_elevation(uuid, integer, integer) from public, anon;
grant execute on function public.set_journey_elevation(uuid, integer, integer) to authenticated;
