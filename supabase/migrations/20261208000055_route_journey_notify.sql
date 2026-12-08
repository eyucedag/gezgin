-- Starting a journey on a shared route notifies the other participants (owner + accepted members),
-- who can then start their own journey on it. Accepted members may now start a journey on the route too.
alter type public.notification_type add value if not exists 'route_journey_started';

create or replace function public.start_journey(p_id uuid, p_route uuid, p_keep_track boolean, p_started_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.routes;
  me text;
  n integer;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if p_route is not null then
    select * into r from public.routes x
    where x.id = p_route
      and (x.owner_id = auth.uid()
           or exists (select 1 from public.route_members m where m.route_id = x.id and m.user_id = auth.uid() and m.status = 'accepted'));
    if not found then
      raise exception 'route not found' using errcode = 'no_data_found';
    end if;
  end if;
  if exists (select 1 from public.journeys where id = p_id and owner_id <> auth.uid()) then
    raise exception 'journey not found' using errcode = 'no_data_found';
  end if;
  insert into public.journeys (id, owner_id, route_id, keep_track, started_at)
  values (p_id, auth.uid(), p_route, coalesce(p_keep_track, true), least(p_started_at, now()))
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  if n = 0 or p_route is null then
    return;
  end if;
  select username into me from public.profiles where id = auth.uid();
  perform private.notify(u.id, 'route_journey_started', jsonb_build_object('route_id', r.id, 'name', r.title, 'username', me))
  from (
    select r.owner_id as id
    union
    select m.user_id from public.route_members m where m.route_id = r.id and m.status = 'accepted'
  ) u
  where u.id <> auth.uid();
end;
$$;
