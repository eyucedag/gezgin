-- Gezgin — C2: social links on the profile, and "verified traveler" (owner decision 2026-12-03: activity
-- threshold + moderator approval; no documents are collected).

-- 1) App settings (key → JSON value). Admins edit them on the web admin site (C4); everyone signed in reads.
create table public.app_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,60}$'),
  value jsonb not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to authenticated;
create policy app_settings_read on public.app_settings for select to authenticated using (true);

insert into public.app_settings (key, value) values
  ('verification_min_account_days', '30'),
  ('verification_min_approved_places', '3'),
  ('verification_min_reviews', '5')
on conflict (key) do nothing;

create or replace function private.setting_int(p_key text, p_default integer)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (value #>> '{}')::integer from public.app_settings where key = p_key), p_default);
$$;

create or replace function public.admin_set_setting(p_key text, p_value jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_key not in (select key from public.app_settings) then
    raise exception 'unknown setting' using errcode = 'check_violation';
  end if;
  if p_key like 'verification\_%' and (jsonb_typeof(p_value) <> 'number' or (p_value #>> '{}')::numeric not between 0 and 3650) then
    raise exception 'whole number 0–3650' using errcode = 'check_violation';
  end if;
  update public.app_settings set value = p_value, updated_by = auth.uid(), updated_at = now() where key = p_key;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, metadata)
  values (auth.uid(), 'setting', p_key, 'update', jsonb_build_object('value', p_value));
end;
$$;

-- 2) Social links: up to 5 https links of known kinds, stored on the profile (owner edits, like the bio).
create or replace function private.valid_profile_links(p jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p) = 'array' and jsonb_array_length(p) <= 5 and not exists (
    select 1 from jsonb_array_elements(p) e
    where jsonb_typeof(e) <> 'object'
       or (e ->> 'kind') is null or (e ->> 'kind') not in ('website', 'instagram', 'youtube', 'tiktok', 'strava', 'x')
       or (e ->> 'url') is null or char_length(e ->> 'url') > 200
       or (e ->> 'url') !~ '^https://[^\s/$.?#][^\s<>"]*$'
       or ((e ->> 'kind') = 'instagram' and (e ->> 'url') !~ '^https://(www\.)?instagram\.com/')
       or ((e ->> 'kind') = 'youtube' and (e ->> 'url') !~ '^https://(www\.|m\.)?youtube\.com/')
       or ((e ->> 'kind') = 'tiktok' and (e ->> 'url') !~ '^https://(www\.)?tiktok\.com/')
       or ((e ->> 'kind') = 'strava' and (e ->> 'url') !~ '^https://(www\.)?strava\.com/')
       or ((e ->> 'kind') = 'x' and (e ->> 'url') !~ '^https://(www\.)?(x|twitter)\.com/')
  );
$$;

alter table public.profiles add column links jsonb not null default '[]'::jsonb;
alter table public.profiles add constraint profiles_links_valid check (private.valid_profile_links(links));
grant update (links) on public.profiles to authenticated;

-- Links (if the viewer may see the profile) and the badge (always) for a profile page.
create or replace function public.profile_extras(p_user uuid)
returns table (is_verified boolean, links jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select p.is_verified, case when private.can_see_profile(p.id, auth.uid()) then p.links else '[]'::jsonb end
  from public.profiles p
  where p.id = p_user and p.deleted_at is null and auth.uid() is not null
    and not private.blocked_between(p.id, auth.uid());
$$;
revoke all on function public.profile_extras(uuid) from public, anon;
grant execute on function public.profile_extras(uuid) to authenticated;

-- 3) Verification requests.
alter type public.notification_type add value if not exists 'verification_approved';
alter type public.notification_type add value if not exists 'verification_rejected';
alter type public.notification_type add value if not exists 'admin_new_verification';

create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text not null default '' check (char_length(note) <= 500),
  stats jsonb not null default '{}'::jsonb,
  reviewer_id uuid references auth.users (id) on delete set null,
  reviewer_note text check (reviewer_note is null or char_length(reviewer_note) <= 500),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index verification_requests_one_pending on public.verification_requests (user_id) where status = 'pending';
alter table public.verification_requests enable row level security;
revoke all on public.verification_requests from anon, authenticated;

-- What the user has done so far, against the thresholds in app_settings.
create or replace function private.verification_stats(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with s as (
    select
      (select greatest(0, extract(day from now() - u.created_at))::integer from auth.users u where u.id = p_user) as account_days,
      (select count(*)::integer from public.places pl where pl.created_by = p_user and pl.status = 'published') as approved_places,
      (select count(*)::integer from public.place_reviews r where r.user_id = p_user and r.status = 'published') as reviews,
      private.setting_int('verification_min_account_days', 30) as min_days,
      private.setting_int('verification_min_approved_places', 3) as min_places,
      private.setting_int('verification_min_reviews', 5) as min_reviews
  )
  select jsonb_build_object(
    'account_days', account_days, 'approved_places', approved_places, 'reviews', reviews,
    'min_account_days', min_days, 'min_approved_places', min_places, 'min_reviews', min_reviews,
    -- Old enough, and enough places OR enough reviews.
    'eligible', coalesce(account_days, 0) >= min_days and (approved_places >= min_places or reviews >= min_reviews))
  from s;
$$;

create or replace function public.my_verification()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select private.verification_stats(auth.uid()) || jsonb_build_object(
    'is_verified', (select is_verified from public.profiles where id = auth.uid()),
    'request', (select jsonb_build_object('status', v.status, 'created_at', v.created_at, 'reviewer_note', v.reviewer_note)
                from public.verification_requests v where v.user_id = auth.uid() order by v.created_at desc limit 1))
  where auth.uid() is not null;
$$;

create or replace function public.request_verification(p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  st jsonb;
begin
  if me is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if (select is_verified from public.profiles where id = me) then
    raise exception 'already verified' using errcode = 'check_violation';
  end if;
  st := private.verification_stats(me);
  if not (st ->> 'eligible')::boolean then
    raise exception 'not eligible yet' using errcode = 'check_violation';
  end if;
  perform private.check_rate_limit('request_verification', 3, interval '30 days');
  insert into public.verification_requests (user_id, note, stats) values (me, btrim(coalesce(p_note, '')), st);
  perform private.notify_admins('admin_new_verification', jsonb_build_object('username', (select username from public.profiles where id = me)));
exception when unique_violation then
  raise exception 'a request is already pending' using errcode = 'P0409';
end;
$$;

-- Moderators: pending (or all) requests with the person's current stats.
create or replace function public.mod_verification_requests(p_status text default 'pending')
returns table (id uuid, user_id uuid, username text, display_name text, status text, note text, stats_then jsonb,
               stats_now jsonb, reviewer_note text, created_at timestamptz, reviewed_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = 'insufficient_privilege';
  end if;
  return query
    select v.id, v.user_id, p.username, p.display_name, v.status, v.note, v.stats, private.verification_stats(v.user_id),
           v.reviewer_note, v.created_at, v.reviewed_at
    from public.verification_requests v join public.profiles p on p.id = v.user_id
    where p_status = 'all' or v.status = p_status
    order by v.created_at desc
    limit 200;
end;
$$;

create or replace function public.mod_review_verification(p_id uuid, p_approve boolean, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid;
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = 'insufficient_privilege';
  end if;
  update public.verification_requests
  set status = case when p_approve then 'approved' else 'rejected' end,
      reviewer_id = auth.uid(), reviewer_note = nullif(btrim(coalesce(p_note, '')), ''), reviewed_at = now()
  where id = p_id and status = 'pending'
  returning user_id into uid;
  if uid is null then
    raise exception 'request not found' using errcode = 'no_data_found';
  end if;
  if p_approve then
    update public.profiles set is_verified = true where id = uid;
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, note)
  values (auth.uid(), 'profile', uid::text, case when p_approve then 'verify' else 'verify_reject' end, nullif(btrim(coalesce(p_note, '')), ''));
  perform private.notify(uid, case when p_approve then 'verification_approved' else 'verification_rejected' end::public.notification_type,
                         jsonb_build_object('note', nullif(btrim(coalesce(p_note, '')), '')));
end;
$$;

-- Moderators can also take the badge away (e.g. after abuse).
create or replace function public.mod_set_verified(p_user uuid, p_verified boolean, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = 'insufficient_privilege';
  end if;
  update public.profiles set is_verified = p_verified where id = p_user;
  if not found then
    raise exception 'user not found' using errcode = 'no_data_found';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, note)
  values (auth.uid(), 'profile', p_user::text, case when p_verified then 'verify' else 'unverify' end, nullif(btrim(coalesce(p_note, '')), ''));
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.admin_set_setting(text, jsonb)',
    'public.my_verification()',
    'public.request_verification(text)',
    'public.mod_verification_requests(text)',
    'public.mod_review_verification(uuid, boolean, text)',
    'public.mod_set_verified(uuid, boolean, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
revoke all on function private.verification_stats(uuid) from public, anon, authenticated;
revoke all on function private.setting_int(text, integer) from public, anon, authenticated;
