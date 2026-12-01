-- Gezgin — Phase 2d/2e: traveler place submissions + moderation, in-app notifications,
-- app feedback (bug reports with screenshots). Docs: docs/DATABASE_SCHEMA.md §3.3, §3.9, §3.11

create type public.submission_status as enum (
  'pending_review', 'in_review', 'changes_requested', 'approved', 'rejected', 'archived'
);
create type public.notification_type as enum (
  'submission_approved', 'submission_rejected', 'submission_changes_requested',
  'admin_new_submission', 'admin_new_feedback'
);
create type public.feedback_kind as enum ('bug', 'wrong_info', 'suggestion');
create type public.feedback_status as enum ('open', 'resolved', 'dismissed');

---------------------------------------------------------------------------
-- Rate limiting helper (counts rows of the caller in a table within a window)
---------------------------------------------------------------------------
create table public.rate_limit_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);
create index rate_limit_events_idx on public.rate_limit_events (user_id, action, created_at desc);

create or replace function private.check_rate_limit(p_action text, p_max integer, p_window interval)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.rate_limit_events
      where user_id = auth.uid() and action = p_action and created_at > now() - p_window) >= p_max then
    raise exception 'rate limit exceeded for %', p_action using errcode = 'P0429';
  end if;
  insert into public.rate_limit_events (user_id, action) values (auth.uid(), p_action);
end;
$$;

---------------------------------------------------------------------------
-- Notifications
---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type public.notification_type not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create or replace function private.notify(p_user uuid, p_type public.notification_type, p_data jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, data) values (p_user, p_type, coalesce(p_data, '{}'::jsonb));
$$;

create or replace function private.notify_admins(p_type public.notification_type, p_data jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, type, data)
  select ur.user_id, p_type, coalesce(p_data, '{}'::jsonb) from public.user_roles ur where ur.role = 'admin';
$$;

create or replace function public.mark_notifications_read(ids uuid[] default null)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null and (ids is null or id = any (ids));
$$;

---------------------------------------------------------------------------
-- Place submissions (travelers) + moderation
---------------------------------------------------------------------------
create table public.place_submissions (
  id uuid primary key default gen_random_uuid(),
  submitter_id uuid references auth.users (id) on delete set null,
  status public.submission_status not null default 'pending_review',
  name text not null check (char_length(btrim(name)) between 2 and 120),
  subcategory text not null references public.subcategories (slug),
  description text not null default '' check (char_length(description) <= 2000),
  location extensions.geography(Point, 4326) not null,
  attributes jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object'),
  sensitivity public.place_sensitivity not null default 'public',
  source_kind public.source_kind not null default 'traveler',
  source_name text not null check (char_length(btrim(source_name)) between 2 and 160),
  source_url text check (source_url is null or (source_url ~ '^https://' and char_length(source_url) <= 500)),
  reviewer_id uuid references auth.users (id) on delete set null,
  reviewer_feedback text check (reviewer_feedback is null or char_length(reviewer_feedback) <= 1000),
  reviewed_at timestamptz,
  resulting_place_id uuid references public.places (id) on delete set null,
  locked_by uuid references auth.users (id) on delete set null,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index place_submissions_queue_idx on public.place_submissions (status, created_at);
create index place_submissions_submitter_idx on public.place_submissions (submitter_id, created_at desc);
create index place_submissions_location_idx on public.place_submissions using gist (location);

create trigger place_submissions_set_updated_at
before update on public.place_submissions
for each row execute function private.set_updated_at();

-- Possible duplicates: published places of the same category within the subcategory's radius,
-- or with a very similar name within 1 km.
create or replace function public.find_duplicate_candidates(
  p_lng double precision, p_lat double precision, p_subcategory text, p_name text default ''
)
returns table (id uuid, name text, subcategory text, distance_m integer)
language sql
stable
security definer
set search_path = ''
as $$
  with target as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g,
           s.category, s.dedupe_radius_m
    from public.subcategories s where s.slug = p_subcategory
  )
  select p.id, p.name, p.subcategory, round(extensions.st_distance(p.location, t.g))::integer
  from public.places p, target t
  where p.status = 'published' and p.sensitivity <> 'restricted' and p.category = t.category
    and (
      extensions.st_dwithin(p.location, t.g, t.dedupe_radius_m)
      or (char_length(coalesce(p_name, '')) >= 3
          and extensions.st_dwithin(p.location, t.g, 1000)
          and extensions.similarity(lower(p.name), lower(p_name)) > 0.45)
    )
  order by extensions.st_distance(p.location, t.g)
  limit 5;
$$;

create or replace function private.validate_submission_fields(
  p_subcategory text, p_lng double precision, p_lat double precision, p_attributes jsonb,
  p_source_kind public.source_kind, p_source_url text
)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not exists (select 1 from public.subcategories s where s.slug = p_subcategory and s.active) then
    raise exception 'unknown or inactive subcategory' using errcode = 'check_violation';
  end if;
  if p_lng not between -180 and 180 or p_lat not between -90 and 90 then
    raise exception 'invalid coordinates' using errcode = 'check_violation';
  end if;
  perform private.validate_place_attributes(p_subcategory, coalesce(p_attributes, '{}'::jsonb));
  -- Official-only values (potable water) need an official source with a link the moderator can check.
  if exists (
    select 1 from public.attribute_definitions d
    where d.official_only_values is not null and coalesce(p_attributes, '{}'::jsonb) ->> d.key = any (d.official_only_values)
  ) and not (private.is_official_source(p_source_kind) and nullif(btrim(coalesce(p_source_url, '')), '') is not null) then
    raise exception 'official-only value requires an official source link' using errcode = 'check_violation';
  end if;
end;
$$;

create or replace function public.submit_place(
  p_name text, p_subcategory text, p_lng double precision, p_lat double precision,
  p_source_name text, p_source_kind public.source_kind default 'traveler',
  p_description text default '', p_attributes jsonb default '{}'::jsonb,
  p_sensitivity public.place_sensitivity default 'public', p_source_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  perform private.validate_submission_fields(p_subcategory, p_lng, p_lat, p_attributes, p_source_kind, p_source_url);
  perform private.check_rate_limit('submit_place', 10, interval '24 hours');

  insert into public.place_submissions (submitter_id, name, subcategory, description, location, attributes,
                                        sensitivity, source_kind, source_name, source_url)
  values (auth.uid(), btrim(p_name), p_subcategory, coalesce(btrim(p_description), ''),
          extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
          coalesce(p_attributes, '{}'::jsonb), p_sensitivity, p_source_kind, btrim(p_source_name),
          nullif(btrim(coalesce(p_source_url, '')), ''))
  returning id into new_id;

  perform private.notify_admins('admin_new_submission', jsonb_build_object('submission_id', new_id, 'name', btrim(p_name)));
  return new_id;
end;
$$;

-- Submitter edits a submission after "changes requested" and sends it back to the queue.
create or replace function public.resubmit_place(
  p_submission_id uuid, p_name text, p_subcategory text, p_lng double precision, p_lat double precision,
  p_source_name text, p_source_kind public.source_kind default 'traveler',
  p_description text default '', p_attributes jsonb default '{}'::jsonb,
  p_sensitivity public.place_sensitivity default 'public', p_source_url text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.validate_submission_fields(p_subcategory, p_lng, p_lat, p_attributes, p_source_kind, p_source_url);
  update public.place_submissions set
    name = btrim(p_name), subcategory = p_subcategory, description = coalesce(btrim(p_description), ''),
    location = extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    attributes = coalesce(p_attributes, '{}'::jsonb), sensitivity = p_sensitivity, source_kind = p_source_kind,
    source_name = btrim(p_source_name), source_url = nullif(btrim(coalesce(p_source_url, '')), ''),
    status = 'pending_review', locked_by = null, locked_until = null
  where id = p_submission_id and submitter_id = auth.uid() and status = 'changes_requested';
  if not found then
    raise exception 'submission cannot be edited' using errcode = 'insufficient_privilege';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status)
  values (auth.uid(), 'place_submission', p_submission_id::text, 'resubmit', 'changes_requested', 'pending_review');
  perform private.notify_admins('admin_new_submission', jsonb_build_object('submission_id', p_submission_id, 'name', btrim(p_name)));
end;
$$;

-- Admin opens a submission: mark in review and lock it for 30 minutes.
create or replace function public.admin_claim_submission(p_submission_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'only admins can review submissions' using errcode = 'insufficient_privilege';
  end if;
  update public.place_submissions
  set status = 'in_review', locked_by = auth.uid(), locked_until = now() + interval '30 minutes'
  where id = p_submission_id
    and status in ('pending_review', 'in_review')
    and (locked_until is null or locked_until < now() or locked_by = auth.uid());
end;
$$;

create or replace function public.admin_review_submission(
  p_submission_id uuid, p_action text, p_feedback text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.place_submissions;
  new_place uuid;
  next_status public.submission_status;
begin
  if not private.has_role('admin') then
    raise exception 'only admins can review submissions' using errcode = 'insufficient_privilege';
  end if;
  select * into s from public.place_submissions where id = p_submission_id for update;
  if not found or s.status not in ('pending_review', 'in_review') then
    raise exception 'submission is not awaiting review' using errcode = 'check_violation';
  end if;
  if s.locked_by is not null and s.locked_by <> auth.uid() and s.locked_until > now() then
    raise exception 'submission is being reviewed by another admin' using errcode = 'P0409';
  end if;
  if p_action in ('request_changes', 'reject') and char_length(btrim(coalesce(p_feedback, ''))) < 3 then
    raise exception 'feedback is required' using errcode = 'check_violation';
  end if;

  if p_action = 'approve' then
    insert into public.places (subcategory, category, name, description, location, origin, sensitivity, attributes,
                               verification_level, last_verified_at, created_by)
    values (s.subcategory, s.subcategory, s.name, s.description, s.location, 'traveler', s.sensitivity, s.attributes,
            'moderator', now(), s.submitter_id)
    returning id into new_place;
    insert into public.place_sources (place_id, kind, name, url, created_by)
    values (new_place, s.source_kind, s.source_name, s.source_url, s.submitter_id);
    next_status := 'approved';
  elsif p_action = 'request_changes' then
    next_status := 'changes_requested';
  elsif p_action = 'reject' then
    next_status := 'rejected';
  else
    raise exception 'unknown action %', p_action using errcode = 'check_violation';
  end if;

  update public.place_submissions set
    status = next_status, reviewer_id = auth.uid(), reviewed_at = now(),
    reviewer_feedback = nullif(btrim(coalesce(p_feedback, '')), ''), resulting_place_id = new_place,
    locked_by = null, locked_until = null
  where id = s.id;

  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status, note, metadata)
  values (auth.uid(), 'place_submission', s.id::text, p_action, s.status::text, next_status::text,
          nullif(btrim(coalesce(p_feedback, '')), ''), jsonb_build_object('place_id', new_place));

  if s.submitter_id is not null then
    perform private.notify(
      s.submitter_id,
      (case next_status when 'approved' then 'submission_approved'
                        when 'rejected' then 'submission_rejected'
                        else 'submission_changes_requested' end)::public.notification_type,
      jsonb_build_object('submission_id', s.id, 'name', s.name, 'place_id', new_place,
                         'feedback', nullif(btrim(coalesce(p_feedback, '')), ''))
    );
  end if;
  return new_place;
end;
$$;

---------------------------------------------------------------------------
-- App feedback (bug reports, wrong info, suggestions) → admins
---------------------------------------------------------------------------
create table public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users (id) on delete set null,
  kind public.feedback_kind not null,
  description text not null check (char_length(btrim(description)) between 10 and 2000),
  screenshot_path text check (screenshot_path is null or char_length(screenshot_path) <= 300),
  app_version text check (char_length(app_version) <= 40),
  platform text check (platform in ('ios', 'android', 'web')),
  os_version text check (char_length(os_version) <= 40),
  device_model text check (char_length(device_model) <= 80),
  status public.feedback_status not null default 'open',
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint feedback_screenshot_owner check (screenshot_path is null or screenshot_path like (reporter_id::text || '/%'))
);
create index feedback_reports_status_idx on public.feedback_reports (status, created_at desc);

create or replace function public.submit_feedback(
  p_kind public.feedback_kind, p_description text, p_screenshot_path text default null,
  p_app_version text default null, p_platform text default null, p_os_version text default null,
  p_device_model text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  perform private.check_rate_limit('submit_feedback', 20, interval '24 hours');
  insert into public.feedback_reports (reporter_id, kind, description, screenshot_path, app_version, platform, os_version, device_model)
  values (auth.uid(), p_kind, btrim(p_description), nullif(btrim(coalesce(p_screenshot_path, '')), ''),
          left(p_app_version, 40), p_platform, left(p_os_version, 40), left(p_device_model, 80))
  returning id into new_id;
  perform private.notify_admins('admin_new_feedback', jsonb_build_object('feedback_id', new_id, 'kind', p_kind));
  return new_id;
end;
$$;

create or replace function public.admin_set_feedback_status(p_feedback_id uuid, p_status public.feedback_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'only admins can update feedback' using errcode = 'insufficient_privilege';
  end if;
  update public.feedback_reports
  set status = p_status,
      resolved_by = case when p_status = 'open' then null else auth.uid() end,
      resolved_at = case when p_status = 'open' then null else now() end
  where id = p_feedback_id;
  if not found then
    raise exception 'feedback not found' using errcode = 'no_data_found';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, to_status)
  values (auth.uid(), 'feedback', p_feedback_id::text, 'set_feedback_status', p_status::text);
end;
$$;

-- Private screenshots bucket: users upload into their own folder; only admins (and the owner) can read.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback', 'feedback', false, 3145728, array['image/jpeg'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy feedback_insert_own on storage.objects
for insert to authenticated
with check (bucket_id = 'feedback' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy feedback_select_own_or_admin on storage.objects
for select to authenticated
using (bucket_id = 'feedback' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.has_role('admin'))));

---------------------------------------------------------------------------
-- Privileges + RLS
---------------------------------------------------------------------------
alter table public.rate_limit_events enable row level security;
alter table public.notifications enable row level security;
alter table public.place_submissions enable row level security;
alter table public.feedback_reports enable row level security;

revoke all on public.rate_limit_events, public.notifications, public.place_submissions, public.feedback_reports
  from anon, authenticated;

grant select on public.notifications to authenticated;
create policy notifications_own on public.notifications for select to authenticated
using (user_id = (select auth.uid()));

grant select on public.place_submissions to authenticated;
create policy place_submissions_own_or_admin on public.place_submissions for select to authenticated
using (submitter_id = (select auth.uid()) or (select private.has_role('admin')));

grant select on public.feedback_reports to authenticated;
create policy feedback_reports_own_or_admin on public.feedback_reports for select to authenticated
using (reporter_id = (select auth.uid()) or (select private.has_role('admin')));

-- Admins see who submitted (username only) through this view-like RPC instead of widening profile access.
create or replace function public.admin_usernames(p_ids uuid[])
returns table (id uuid, username text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username from public.profiles p
  where private.has_role('admin') and p.id = any (p_ids);
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.mark_notifications_read(uuid[])',
    'public.find_duplicate_candidates(double precision, double precision, text, text)',
    'public.submit_place(text, text, double precision, double precision, text, public.source_kind, text, jsonb, public.place_sensitivity, text)',
    'public.resubmit_place(uuid, text, text, double precision, double precision, text, public.source_kind, text, jsonb, public.place_sensitivity, text)',
    'public.admin_claim_submission(uuid)',
    'public.admin_review_submission(uuid, text, text)',
    'public.submit_feedback(public.feedback_kind, text, text, text, text, text, text)',
    'public.admin_set_feedback_status(uuid, public.feedback_status)',
    'public.admin_usernames(uuid[])'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
