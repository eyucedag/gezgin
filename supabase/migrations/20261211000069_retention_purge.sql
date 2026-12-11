-- KVKK (C): retention periods approved by the project owner on 2026-12-11 (docs/KVKK.md §3).
-- A nightly job permanently deletes expired rows. Left untouched until legal advice: content reports,
-- moderation logs, data requests, consents. User content (messages, posts, routes, visits, tracks) stays until the user deletes it.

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

  return out;
end;
$$;
revoke all on function private.purge_expired_data(timestamptz) from public, anon, authenticated;

-- Feedback screenshots whose report is gone (deleted above, or never saved): removed by the storage-cleanup function.
create or replace function public.orphan_feedback_screenshots(p_limit integer default 500)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name from storage.objects o
  where o.bucket_id = 'feedback'
    and o.created_at < now() - interval '1 day'
    and not exists (select 1 from public.feedback_reports f where f.screenshot_path = o.name)
  order by o.created_at
  limit least(greatest(p_limit, 1), 1000);
$$;
revoke all on function public.orphan_feedback_screenshots(integer) from public, anon, authenticated;
grant execute on function public.orphan_feedback_screenshots(integer) to service_role;

do $outer$
begin
  if to_regnamespace('cron') is null then
    return;
  end if;
  -- Before the storage cleanup (03:17), so screenshots of purged reports go the same night.
  perform cron.schedule('retention-purge', '41 2 * * *', $job$ select private.purge_expired_data(); $job$);
end
$outer$;
