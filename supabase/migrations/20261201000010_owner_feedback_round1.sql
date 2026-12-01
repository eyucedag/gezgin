-- Gezgin — changes requested by the project owner after the first 2c device test (2026-12-01).
--  1) Condition reports removed entirely (owner approved dropping the table).
--  2) Reviews can be anonymous; reviewer identities are no longer readable by others (lists come from an RPC).
--  3) First + last name, private; the public display name becomes "First L." and is set only by the server.
--  4) A photo is mandatory when adding a place (admins and suggestions). Suggestion photos are reviewed
--     together with the suggestion and become place photos on approval.
--  5) Source name is no longer asked for (nullable).

---------------------------------------------------------------------------
-- 1) Condition reports: drop (destructive, approved by the owner on 2026-12-01)
---------------------------------------------------------------------------
drop function if exists public.report_condition(uuid, public.place_condition, text);
drop table if exists public.place_condition_reports;
drop type if exists public.place_condition;

---------------------------------------------------------------------------
-- 2) Anonymous reviews
---------------------------------------------------------------------------
alter table public.place_reviews add column is_anonymous boolean not null default false;

drop function if exists public.upsert_review(uuid, smallint, text);
drop function if exists public.review_authors(uuid[]);

create or replace function public.upsert_review(
  p_place_id uuid, p_rating smallint, p_body text default '', p_anonymous boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if not private.place_is_visible(p_place_id) then
    raise exception 'place not found' using errcode = 'no_data_found';
  end if;
  perform private.check_rate_limit('upsert_review', 30, interval '24 hours');
  insert into public.place_reviews (place_id, user_id, rating, body, is_anonymous)
  values (p_place_id, auth.uid(), p_rating, coalesce(btrim(p_body), ''), coalesce(p_anonymous, false))
  on conflict (place_id, user_id) do update
    set rating = excluded.rating, body = excluded.body, is_anonymous = excluded.is_anonymous, status = 'published';
end;
$$;

-- Public review list: the author's id never leaves the server; anonymous reviews carry no name.
create or replace function public.place_review_list(p_place_id uuid, p_limit integer default 50)
returns table (id uuid, rating smallint, body text, updated_at timestamptz, author text, is_mine boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.rating, r.body, r.updated_at,
         case when r.is_anonymous then null else coalesce(p.display_name, p.username) end,
         r.user_id = auth.uid()
  from public.place_reviews r
  left join public.profiles p on p.id = r.user_id and p.deleted_at is null
  where r.place_id = p_place_id and r.status = 'published' and private.place_is_visible(p_place_id)
  order by r.updated_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

-- Direct table reads: only your own reviews (and admins). Everyone else uses place_review_list / place_rating.
drop policy if exists place_reviews_public on public.place_reviews;
revoke select on public.place_reviews from anon;
create policy place_reviews_own_or_admin on public.place_reviews for select to authenticated
using (user_id = (select auth.uid()) or (select private.has_role('admin')));

---------------------------------------------------------------------------
-- 3) Private first / last name
---------------------------------------------------------------------------
create table public.profile_names (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 40),
  last_name text not null check (char_length(last_name) between 1 and 40),
  updated_at timestamptz not null default now()
);
alter table public.profile_names enable row level security;
revoke all on public.profile_names from anon, authenticated;
grant select on public.profile_names to authenticated;
create policy profile_names_own_or_admin on public.profile_names for select to authenticated
using (user_id = (select auth.uid()) or (select private.has_role('admin')));

-- "Ece Yücedağ" → "Ece Y." (Turkish-aware first letter: i → İ, ı → I)
create or replace function private.public_display_name(p_first text, p_last text)
returns text
language sql
immutable
set search_path = ''
as $$
  select p_first || ' ' || upper(translate(left(p_last, 1), 'iı', 'İI')) || '.';
$$;

create or replace function public.set_my_name(p_first text, p_last text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f text := regexp_replace(btrim(coalesce(p_first, '')), '\s+', ' ', 'g');
  l text := regexp_replace(btrim(coalesce(p_last, '')), '\s+', ' ', 'g');
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if char_length(f) not between 1 and 40 or char_length(l) not between 1 and 40 then
    raise exception 'first and last name are required' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'profile not found' using errcode = 'no_data_found';
  end if;
  insert into public.profile_names (user_id, first_name, last_name) values (auth.uid(), f, l)
  on conflict (user_id) do update set first_name = excluded.first_name, last_name = excluded.last_name, updated_at = now();
  update public.profiles set display_name = private.public_display_name(f, l) where id = auth.uid();
end;
$$;

-- The display name is derived from the private name; users can no longer edit it directly.
revoke update (display_name) on public.profiles from authenticated;

---------------------------------------------------------------------------
-- 5) Source name optional
---------------------------------------------------------------------------
alter table public.place_sources alter column name drop not null;
alter table public.place_sources drop constraint place_sources_name_check;
alter table public.place_sources add constraint place_sources_name_check
  check (name is null or char_length(btrim(name)) between 2 and 160);
alter table public.place_submissions alter column source_name drop not null;
alter table public.place_submissions drop constraint place_submissions_source_name_check;
alter table public.place_submissions add constraint place_submissions_source_name_check
  check (source_name is null or char_length(btrim(source_name)) between 2 and 160);

---------------------------------------------------------------------------
-- 4) Mandatory photos when adding a place
---------------------------------------------------------------------------
alter table public.place_photos alter column place_id drop not null;
alter table public.place_photos add column submission_id uuid references public.place_submissions (id) on delete cascade;
alter table public.place_photos add column added_with_place boolean not null default false;
alter table public.place_photos drop constraint place_photos_stayed_declared_check;
alter table public.place_photos add constraint place_photos_stayed_or_added check (stayed_declared or added_with_place);
alter table public.place_photos add constraint place_photos_target check (place_id is not null or submission_id is not null);
create index place_photos_submission_idx on public.place_photos (submission_id) where submission_id is not null;

-- Photos arrive as [{storage_path, thumb_path, width, height}, …] (1–5). Files were uploaded first into the
-- caller's own folder; the path check constraint ties them to the caller.
create or replace function private.insert_place_photos(
  p_photos jsonb, p_place_id uuid, p_submission_id uuid, p_status public.photo_status
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  ph jsonb;
begin
  if jsonb_typeof(p_photos) is distinct from 'array' or jsonb_array_length(p_photos) not between 1 and 5 then
    raise exception 'between 1 and 5 photos are required' using errcode = 'check_violation';
  end if;
  for ph in select * from jsonb_array_elements(p_photos) loop
    insert into public.place_photos (place_id, submission_id, uploader_id, storage_path, thumb_path, width, height,
                                     stayed_declared, added_with_place, status, reviewed_by, reviewed_at)
    values (p_place_id, p_submission_id, auth.uid(), ph ->> 'storage_path', ph ->> 'thumb_path',
            (ph ->> 'width')::integer, (ph ->> 'height')::integer, false, true, p_status,
            case when p_status = 'approved' then auth.uid() end, case when p_status = 'approved' then now() end);
  end loop;
end;
$$;

-- Admin adds a published place with its photos in one transaction.
create or replace function public.admin_add_place(
  p_name text, p_subcategory text, p_lng double precision, p_lat double precision,
  p_source_kind public.source_kind, p_photos jsonb,
  p_description text default '', p_attributes jsonb default '{}'::jsonb,
  p_sensitivity public.place_sensitivity default 'public', p_source_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_place uuid;
begin
  if not private.has_role('admin') then
    raise exception 'only admins can add places directly' using errcode = 'insufficient_privilege';
  end if;
  perform private.validate_submission_fields(p_subcategory, p_lng, p_lat, p_attributes, p_source_kind, p_source_url);
  insert into public.places (subcategory, category, name, description, location, origin, sensitivity, attributes,
                             verification_level, last_verified_at, created_by)
  values (p_subcategory, p_subcategory, btrim(p_name), coalesce(btrim(p_description), ''),
          extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
          (case when private.is_official_source(p_source_kind) then 'official'
                when p_source_kind = 'open_data' then 'open_data'
                when p_source_kind = 'business' then 'business'
                else 'staff' end)::public.place_origin,
          p_sensitivity, coalesce(p_attributes, '{}'::jsonb),
          case when private.is_official_source(p_source_kind) then 'official' else 'moderator' end::public.verification_level,
          now(), auth.uid())
  returning id into new_place;
  insert into public.place_sources (place_id, kind, name, url, created_by)
  values (new_place, p_source_kind, null, nullif(btrim(coalesce(p_source_url, '')), ''), auth.uid());
  perform private.insert_place_photos(p_photos, new_place, null, 'approved');
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, to_status)
  values (auth.uid(), 'place', new_place::text, 'admin_add_place', 'published');
  return new_place;
end;
$$;

-- Suggestion with photos (replaces submit_place; source name no longer asked).
drop function if exists public.submit_place(text, text, double precision, double precision, text, public.source_kind, text, jsonb, public.place_sensitivity, text);
create or replace function public.suggest_place(
  p_name text, p_subcategory text, p_lng double precision, p_lat double precision, p_photos jsonb,
  p_source_kind public.source_kind default 'traveler',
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
          coalesce(p_attributes, '{}'::jsonb), p_sensitivity, p_source_kind, null,
          nullif(btrim(coalesce(p_source_url, '')), ''))
  returning id into new_id;
  perform private.insert_place_photos(p_photos, null, new_id, 'pending');
  perform private.notify_admins('admin_new_submission', jsonb_build_object('submission_id', new_id, 'name', btrim(p_name)));
  return new_id;
end;
$$;

-- Resubmit after "changes requested" (photos stay attached; source name no longer asked).
drop function if exists public.resubmit_place(uuid, text, text, double precision, double precision, text, public.source_kind, text, jsonb, public.place_sensitivity, text);
create or replace function public.resubmit_place(
  p_submission_id uuid, p_name text, p_subcategory text, p_lng double precision, p_lat double precision,
  p_source_kind public.source_kind default 'traveler',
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
    source_url = nullif(btrim(coalesce(p_source_url, '')), ''),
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

-- Review: on approval the suggestion's photos become approved photos of the new place; on rejection they are rejected.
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
    update public.place_photos set place_id = new_place, status = 'approved', reviewed_by = auth.uid(), reviewed_at = now()
    where submission_id = s.id and status = 'pending';
    next_status := 'approved';
  elsif p_action = 'request_changes' then
    next_status := 'changes_requested';
  elsif p_action = 'reject' then
    update public.place_photos set status = 'rejected', reject_reason = btrim(p_feedback), reviewed_by = auth.uid(), reviewed_at = now()
    where submission_id = s.id and status = 'pending';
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

-- The separate photo queue only handles photos added to existing places (not suggestion photos).
create or replace function public.admin_review_photo(p_photo_id uuid, p_approve boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ph public.place_photos;
  place_name text;
begin
  if not private.has_role('admin') then
    raise exception 'only admins can review photos' using errcode = 'insufficient_privilege';
  end if;
  select * into ph from public.place_photos where id = p_photo_id for update;
  if not found or ph.status <> 'pending' or ph.place_id is null then
    raise exception 'photo is not awaiting review' using errcode = 'check_violation';
  end if;
  if not p_approve and char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'a reason is required to reject' using errcode = 'check_violation';
  end if;
  update public.place_photos set
    status = case when p_approve then 'approved' else 'rejected' end::public.photo_status,
    reject_reason = case when p_approve then null else btrim(p_reason) end,
    reviewed_by = auth.uid(), reviewed_at = now()
  where id = ph.id;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status, note)
  values (auth.uid(), 'place_photo', ph.id::text, case when p_approve then 'approve_photo' else 'reject_photo' end,
          'pending', case when p_approve then 'approved' else 'rejected' end, nullif(btrim(coalesce(p_reason, '')), ''));
  if ph.uploader_id is not null then
    select name into place_name from public.places where id = ph.place_id;
    perform private.notify(ph.uploader_id,
      (case when p_approve then 'photo_approved' else 'photo_rejected' end)::public.notification_type,
      jsonb_build_object('photo_id', ph.id, 'place_id', ph.place_id, 'name', place_name,
                         'feedback', case when p_approve then null else btrim(p_reason) end));
  end if;
end;
$$;

---------------------------------------------------------------------------
-- Function privileges
---------------------------------------------------------------------------
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.upsert_review(uuid, smallint, text, boolean)',
    'public.set_my_name(text, text)',
    'public.admin_add_place(text, text, double precision, double precision, public.source_kind, jsonb, text, jsonb, public.place_sensitivity, text)',
    'public.suggest_place(text, text, double precision, double precision, jsonb, public.source_kind, text, jsonb, public.place_sensitivity, text)',
    'public.resubmit_place(uuid, text, text, double precision, double precision, public.source_kind, text, jsonb, public.place_sensitivity, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
revoke all on function public.place_review_list(uuid, integer) from public;
grant execute on function public.place_review_list(uuid, integer) to anon, authenticated;
revoke all on function private.insert_place_photos(jsonb, uuid, uuid, public.photo_status) from public, anon, authenticated;
revoke all on function private.public_display_name(text, text) from public, anon, authenticated;
