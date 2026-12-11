-- Automatic app error reports (crash / error tracking without a third-party service; project owner, 2026-12-11).
-- Stored without any user reference: who reported is used only for the rate limit. Admins read them on the web site.
-- Kept 90 days (nightly retention purge below).

create table public.client_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source text not null check (source in ('render', 'global', 'query')),
  fatal boolean not null default false,
  message text not null check (char_length(message) between 1 and 500),
  stack text check (stack is null or char_length(stack) <= 4000),
  screen text check (screen is null or char_length(screen) <= 200),
  app_version text check (app_version is null or char_length(app_version) <= 40),
  update_id text check (update_id is null or char_length(update_id) <= 64),
  platform text check (platform is null or platform in ('ios', 'android', 'web')),
  os_version text check (os_version is null or char_length(os_version) <= 40),
  device_model text check (device_model is null or char_length(device_model) <= 80)
);

create index client_errors_created_idx on public.client_errors (created_at desc);

alter table public.client_errors enable row level security;
revoke all on public.client_errors from anon, authenticated;
grant select on public.client_errors to authenticated;
create policy client_errors_admin_select on public.client_errors
for select to authenticated
using (private.has_role('admin'));

-- Signed-in users only (guests are not tracked); at most 30 reports an hour per user, extra reports are dropped quietly.
create or replace function public.report_client_error(
  p_source text, p_message text, p_stack text default null, p_screen text default null, p_fatal boolean default false,
  p_app_version text default null, p_update_id text default null, p_platform text default null,
  p_os_version text default null, p_device_model text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or coalesce(btrim(p_message), '') = '' then
    return false;
  end if;
  begin
    perform private.check_rate_limit('report_client_error', 30, interval '1 hour');
  exception when sqlstate 'P0429' then
    return false;
  end;
  insert into public.client_errors (source, fatal, message, stack, screen, app_version, update_id, platform, os_version, device_model)
  values (
    case when p_source in ('render', 'global', 'query') then p_source else 'global' end,
    coalesce(p_fatal, false),
    left(btrim(p_message), 500),
    left(nullif(p_stack, ''), 4000),
    left(nullif(p_screen, ''), 200),
    left(p_app_version, 40),
    left(p_update_id, 64),
    case when p_platform in ('ios', 'android', 'web') then p_platform end,
    left(p_os_version, 40),
    left(p_device_model, 80)
  );
  return true;
end;
$$;
revoke all on function public.report_client_error(text, text, text, text, boolean, text, text, text, text, text) from public, anon;
grant execute on function public.report_client_error(text, text, text, text, boolean, text, text, text, text, text) to authenticated;

-- Retention: same as migration 0069 plus client_errors.
create or replace function private.purge_expired_data(p_now timestamptz default now())
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  out jsonb := '{}'::jsonb;
  n integer;
begin
  -- Sent push queue: 7 days.
  delete from public.push_outbox where sent_at is not null and sent_at < p_now - interval '7 days';
  get diagnostics n = row_count; out := out || jsonb_build_object('push_outbox', n);

  -- Rate-limit events: 30 days (limits look back at most 24 hours).
  delete from public.rate_limit_events where created_at < p_now - interval '30 days';
  get diagnostics n = row_count; out := out || jsonb_build_object('rate_limit_events', n);

  -- In-app notifications: 90 days.
  delete from public.notifications where created_at < p_now - interval '90 days';
  get diagnostics n = row_count; out := out || jsonb_build_object('notifications', n);

  -- Location shares: 30 days after they ended.
  delete from public.location_shares where expires_at < p_now - interval '30 days';
  get diagnostics n = row_count; out := out || jsonb_build_object('location_shares', n);

  -- Last shared position: removed when not updated for 24 hours.
  delete from public.last_locations where updated_at < p_now - interval '24 hours';
  get diagnostics n = row_count; out := out || jsonb_build_object('last_locations', n);

  -- "Is it open?" answers: 90 days (the closure hint looks at the last 30 days).
  delete from public.place_status_checks where created_at < p_now - interval '90 days';
  get diagnostics n = row_count; out := out || jsonb_build_object('place_status_checks', n);

  -- Closed bug/feedback reports: 1 year after closing (screenshots go with the nightly storage cleanup).
  delete from public.feedback_reports
   where status <> 'open' and coalesce(resolved_at, created_at) < p_now - interval '1 year';
  get diagnostics n = row_count; out := out || jsonb_build_object('feedback_reports', n);

  -- Closed wrong-info reports: 1 year after closing.
  delete from public.place_reports
   where status <> 'open' and coalesce(resolved_at, created_at) < p_now - interval '1 year';
  get diagnostics n = row_count; out := out || jsonb_build_object('place_reports', n);

  -- Decided verification requests: 1 year after the decision (the badge itself stays on the profile).
  delete from public.verification_requests
   where status <> 'pending' and coalesce(reviewed_at, created_at) < p_now - interval '1 year';
  get diagnostics n = row_count; out := out || jsonb_build_object('verification_requests', n);

  -- Automatic app error reports: 90 days.
  delete from public.client_errors where created_at < p_now - interval '90 days';
  get diagnostics n = row_count; out := out || jsonb_build_object('client_errors', n);

  return out;
end;
$$;
revoke all on function private.purge_expired_data(timestamptz) from public, anon, authenticated;
