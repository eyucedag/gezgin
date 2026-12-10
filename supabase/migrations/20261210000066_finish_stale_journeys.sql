-- Gezgin — journeys left open on the server that the device no longer has (e.g. its local copy was lost):
-- they kept the route "active" for everyone. The app now finishes them (owner report 2026-12-10).
-- Totals stay; the end time is the last recorded point (or the start when there is none). Finishing an orphan
-- does not end the others' journeys, even for the route owner (that only follows an explicit finish).
create or replace function public.finish_stale_journeys(p_keep uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  update public.journeys j set
    status = 'finished',
    finished_at = coalesce((select max(p.recorded_at) from public.journey_points p where p.journey_id = j.id), j.started_at)
  where j.owner_id = auth.uid() and j.status <> 'finished' and not (j.id = any (coalesce(p_keep, '{}')));
  get diagnostics n = row_count;
  if n > 0 and not private.location_wanted(auth.uid()) then
    delete from public.last_locations where owner_id = auth.uid();
  end if;
  return n;
end;
$$;
revoke all on function public.finish_stale_journeys(uuid[]) from public, anon;
grant execute on function public.finish_stale_journeys(uuid[]) to authenticated;
