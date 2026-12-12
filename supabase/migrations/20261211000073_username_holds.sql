-- Old usernames are held for 30 days after a change (owner decision 2026-12-11): nobody else can take them
-- (impersonation), only the previous owner can return to one. Rows are removed by the nightly retention purge.

create table public.username_holds (
  username text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  released_at timestamptz not null
);
create index username_holds_user_idx on public.username_holds (user_id);
-- No policies: only the functions below read or write it.
alter table public.username_holds enable row level security;
revoke all on public.username_holds from anon, authenticated;

create or replace function private.username_held_for_other(candidate text, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.username_holds h
    where h.username = lower(candidate) and h.released_at > now() and h.user_id is distinct from p_user
  );
$$;
revoke all on function private.username_held_for_other(text, uuid) from public;

-- Same as migration 0012 plus the hold check.
create or replace function public.is_username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select candidate ~ '^[a-z0-9_.]{3,30}$'
    and candidate !~ '(^\.|\.$|\.\.)'
    and not private.is_reserved_username_v2(candidate)
    and not private.username_held_for_other(candidate, auth.uid())
    and not exists (select 1 from public.profiles p where p.username = lower(candidate));
$$;

-- New accounts cannot take a held name either (profiles are inserted directly under RLS).
create or replace function private.check_new_username()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.is_reserved_username_v2(new.username) then
    raise exception 'username is reserved' using errcode = 'check_violation', constraint = 'profiles_username_not_reserved';
  end if;
  if private.username_held_for_other(new.username, new.id) then
    raise exception 'username not available' using errcode = '23505', constraint = 'profiles_username_key';
  end if;
  return new;
end;
$$;

-- Same as migration 0019 plus: the old name is held for 30 days; returning to one's own held name frees it.
create or replace function public.change_username(p_new text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  last_change timestamptz;
  old_name text;
  candidate text := lower(btrim(coalesce(p_new, '')));
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  select username_changed_at, username into last_change, old_name from public.profiles where id = auth.uid();
  if last_change is not null and last_change > now() - interval '10 days' then
    raise exception 'username can be changed once every 10 days' using errcode = 'P0410';
  end if;
  if not public.is_username_available(candidate) then
    raise exception 'username not available' using errcode = '23505', constraint = 'profiles_username_key';
  end if;
  delete from public.username_holds where username = candidate and user_id = auth.uid();
  update public.profiles set username = candidate, username_changed_at = now() where id = auth.uid();
  if old_name is not null then
    insert into public.username_holds (username, user_id, released_at)
    values (old_name, auth.uid(), now() + interval '30 days')
    on conflict (username) do update set user_id = excluded.user_id, released_at = excluded.released_at;
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, note)
  values (auth.uid(), 'profile', auth.uid()::text, 'change_username', candidate);
end;
$$;
revoke all on function public.change_username(text) from public, anon;
grant execute on function public.change_username(text) to authenticated;

-- Retention: same as migration 0071 plus expired username holds.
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

  -- Old usernames kept after a change: deleted once the 30-day hold ends.
  delete from public.username_holds where released_at < p_now;
  get diagnostics n = row_count; out := out || jsonb_build_object('username_holds', n);

  return out;
end;
$$;
revoke all on function private.purge_expired_data(timestamptz) from public, anon, authenticated;
