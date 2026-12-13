-- Gezgin — weather alert for upcoming journeys (owner decision 2026-12-12): routes that start within 2 days and
-- have a stop with coordinates get at most ONE notification (stored per route and start day) when the forecast for
-- the first stop crosses a threshold. Hourly check by the `weather-alerts` Edge Function. Only the ~1 km cell of the
-- first stop is sent to MET Norway (same as the weather screen); nothing about the person is stored.

alter type public.notification_type add value if not exists 'route_weather_alert';

create table public.route_weather_alerts (
  route_id uuid not null references public.routes (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('storm', 'wind', 'rain', 'heat', 'cold')),
  sent_at timestamptz not null default now(),
  primary key (route_id, day)
);
alter table public.route_weather_alerts enable row level security;
revoke all on public.route_weather_alerts from anon, authenticated;

-- Routes starting today .. +2 days that were not alerted yet; location = first stop that has coordinates.
create or replace function public.weather_alert_targets(p_today date default (now() at time zone 'Europe/Istanbul')::date)
returns table (route_id uuid, title text, day date, lat double precision, lng double precision)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.title, r.starts_on, s.lat, s.lng
  from public.routes r
  cross join lateral (
    select st.lat, st.lng from public.route_stops st
    where st.route_id = r.id and st.lat is not null and st.lng is not null
    order by st.position limit 1
  ) s
  where r.starts_on between p_today and p_today + 2
    and not exists (select 1 from public.route_weather_alerts a where a.route_id = r.id and a.day = r.starts_on);
$$;
revoke all on function public.weather_alert_targets(date) from public, anon, authenticated;
grant execute on function public.weather_alert_targets(date) to service_role;

-- Records the alert (once per route and day) and notifies the owner and accepted members. Returns how many were notified.
create or replace function public.record_weather_alert(p_route uuid, p_day date, p_kind text, p_today date default (now() at time zone 'Europe/Istanbul')::date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  n integer := 0;
  u uuid;
begin
  select id, title, owner_id into r from public.routes where id = p_route and starts_on = p_day;
  if not found then
    return 0;
  end if;
  insert into public.route_weather_alerts (route_id, day, kind) values (p_route, p_day, p_kind) on conflict do nothing;
  if not found then
    return 0;
  end if;
  for u in
    select r.owner_id union select m.user_id from public.route_members m where m.route_id = p_route and m.status = 'accepted'
  loop
    perform private.notify(u, 'route_weather_alert', jsonb_build_object('route_id', p_route, 'name', r.title, 'weather', p_kind, 'days', greatest(0, p_day - p_today)));
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke all on function public.record_weather_alert(uuid, date, text, date) from public, anon, authenticated;
grant execute on function public.record_weather_alert(uuid, date, text, date) to service_role;

-- Hourly check (Supabase only: Vault + pg_net + pg_cron). Reuses the `cleanup_secret` of migration 0037.
do $outer$
begin
  if to_regclass('vault.secrets') is null or to_regproc('net.http_post') is null or to_regnamespace('cron') is null then
    return;
  end if;
  perform cron.schedule('weather-alerts', '23 * * * *', $job$
    select net.http_post(
      url := replace((select decrypted_secret from vault.decrypted_secrets where name = 'push_function_url'), '/functions/v1/push', '/functions/v1/weather-alerts'),
      body := '{}'::jsonb,
      headers := jsonb_build_object('content-type', 'application/json', 'x-cleanup-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cleanup_secret'))
    );
  $job$);
end
$outer$;
