-- Places can belong to several subcategories: one primary (map icon / colour, `subcategory`) plus extras.
-- Additive only: new columns default to an empty list; no data is removed. RPCs gain p_extra_subcategories
-- (old signatures are dropped so calls stay unambiguous; the new ones accept the same arguments).

alter table public.places add column if not exists extra_subcategories text[] not null default '{}';
alter table public.place_submissions add column if not exists extra_subcategories text[] not null default '{}';
create index if not exists places_extra_subcategories_idx on public.places using gin (extra_subcategories);

-- At most 4 extras, each an active subcategory, no duplicates, never the primary.
create or replace function private.clean_extra_subcategories(p_primary text, p_extra text[])
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(distinct x order by x), '{}')
  from unnest(coalesce(p_extra, '{}')) as x
  where x is not null and x <> p_primary;
$$;

create or replace function private.validate_place_fields(
  p_subcategory text, p_extra text[], p_lng double precision, p_lat double precision, p_attributes jsonb,
  p_source_kind public.source_kind, p_source_url text
)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  extras text[] := private.clean_extra_subcategories(p_subcategory, p_extra);
  subs text[];
  cats text[];
  k text;
  v jsonb;
  d public.attribute_definitions;
  attrs jsonb := coalesce(p_attributes, '{}'::jsonb);
begin
  if cardinality(extras) > 4 then
    raise exception 'at most 4 extra subcategories' using errcode = 'check_violation';
  end if;
  subs := array_prepend(p_subcategory, extras);
  if exists (select 1 from unnest(subs) x where not exists (select 1 from public.subcategories s where s.slug = x and s.active)) then
    raise exception 'unknown or inactive subcategory' using errcode = 'check_violation';
  end if;
  if p_lng not between -180 and 180 or p_lat not between -90 and 90 then
    raise exception 'invalid coordinates' using errcode = 'check_violation';
  end if;
  select array_agg(distinct s.category) into cats from public.subcategories s where s.slug = any (subs);
  if jsonb_typeof(attrs) <> 'object' then
    raise exception 'attributes must be an object' using errcode = 'check_violation';
  end if;
  -- Attributes may come from any of the chosen subcategories (or their categories).
  for k, v in select * from jsonb_each(attrs) loop
    select * into d from public.attribute_definitions ad
    where ad.key = k and (ad.subcategories && subs or ad.categories && cats)
    limit 1;
    if not found then
      raise exception 'attribute % is not allowed for %', k, p_subcategory using errcode = 'check_violation';
    end if;
    if d.type = 'boolean' and jsonb_typeof(v) <> 'boolean' then
      raise exception 'attribute % must be boolean', k using errcode = 'check_violation';
    elsif d.type = 'enum' and (jsonb_typeof(v) <> 'string' or not ((v #>> '{}') = any (d.options))) then
      raise exception 'attribute % has an invalid value', k using errcode = 'check_violation';
    elsif d.type = 'text' and (jsonb_typeof(v) <> 'string' or char_length(v #>> '{}') > coalesce(d.max_length, 120)) then
      raise exception 'attribute % is invalid', k using errcode = 'check_violation';
    end if;
  end loop;
  if exists (
    select 1 from public.attribute_definitions ad
    where ad.official_only_values is not null and attrs ->> ad.key = any (ad.official_only_values)
  ) and not (private.is_official_source(p_source_kind) and nullif(btrim(coalesce(p_source_url, '')), '') is not null) then
    raise exception 'official-only value requires an official source link' using errcode = 'check_violation';
  end if;
end;
$$;

drop function if exists public.admin_add_place(text, text, double precision, double precision, public.source_kind, jsonb, text, jsonb, public.place_sensitivity, text);
drop function if exists public.suggest_place(text, text, double precision, double precision, jsonb, public.source_kind, text, jsonb, public.place_sensitivity, text);
drop function if exists public.resubmit_place(uuid, text, text, double precision, double precision, public.source_kind, text, jsonb, public.place_sensitivity, text);
drop function if exists public.places_in_view(double precision, double precision, double precision, double precision, integer);

create or replace function public.admin_add_place(
  p_name text, p_subcategory text, p_lng double precision, p_lat double precision,
  p_source_kind public.source_kind, p_photos jsonb,
  p_description text default '', p_attributes jsonb default '{}'::jsonb,
  p_sensitivity public.place_sensitivity default 'public', p_source_url text default null,
  p_extra_subcategories text[] default '{}'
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
  perform private.validate_place_fields(p_subcategory, p_extra_subcategories, p_lng, p_lat, p_attributes, p_source_kind, p_source_url);
  insert into public.places (subcategory, category, name, description, location, origin, sensitivity, attributes,
                             verification_level, last_verified_at, created_by, extra_subcategories)
  values (p_subcategory, p_subcategory, btrim(p_name), coalesce(btrim(p_description), ''),
          extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
          (case when private.is_official_source(p_source_kind) then 'official'
                when p_source_kind = 'open_data' then 'open_data'
                when p_source_kind = 'business' then 'business'
                else 'staff' end)::public.place_origin,
          p_sensitivity, coalesce(p_attributes, '{}'::jsonb),
          case when private.is_official_source(p_source_kind) then 'official' else 'moderator' end::public.verification_level,
          now(), auth.uid(), private.clean_extra_subcategories(p_subcategory, p_extra_subcategories))
  returning id into new_place;
  insert into public.place_sources (place_id, kind, name, url, created_by)
  values (new_place, p_source_kind, null, nullif(btrim(coalesce(p_source_url, '')), ''), auth.uid());
  perform private.insert_place_photos(p_photos, new_place, null, 'approved');
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, to_status)
  values (auth.uid(), 'place', new_place::text, 'admin_add_place', 'published');
  return new_place;
end;
$$;

create or replace function public.suggest_place(
  p_name text, p_subcategory text, p_lng double precision, p_lat double precision, p_photos jsonb,
  p_source_kind public.source_kind default 'traveler',
  p_description text default '', p_attributes jsonb default '{}'::jsonb,
  p_sensitivity public.place_sensitivity default 'public', p_source_url text default null,
  p_extra_subcategories text[] default '{}'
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
  perform private.validate_place_fields(p_subcategory, p_extra_subcategories, p_lng, p_lat, p_attributes, p_source_kind, p_source_url);
  perform private.check_rate_limit('submit_place', 10, interval '24 hours');
  insert into public.place_submissions (submitter_id, name, subcategory, description, location, attributes,
                                        sensitivity, source_kind, source_name, source_url, extra_subcategories)
  values (auth.uid(), btrim(p_name), p_subcategory, coalesce(btrim(p_description), ''),
          extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
          coalesce(p_attributes, '{}'::jsonb), p_sensitivity, p_source_kind, null,
          nullif(btrim(coalesce(p_source_url, '')), ''), private.clean_extra_subcategories(p_subcategory, p_extra_subcategories))
  returning id into new_id;
  perform private.insert_place_photos(p_photos, null, new_id, 'pending');
  perform private.notify_admins('admin_new_submission', jsonb_build_object('submission_id', new_id, 'name', btrim(p_name)));
  return new_id;
end;
$$;

create or replace function public.resubmit_place(
  p_submission_id uuid, p_name text, p_subcategory text, p_lng double precision, p_lat double precision,
  p_source_kind public.source_kind default 'traveler',
  p_description text default '', p_attributes jsonb default '{}'::jsonb,
  p_sensitivity public.place_sensitivity default 'public', p_source_url text default null,
  p_extra_subcategories text[] default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.validate_place_fields(p_subcategory, p_extra_subcategories, p_lng, p_lat, p_attributes, p_source_kind, p_source_url);
  update public.place_submissions set
    name = btrim(p_name), subcategory = p_subcategory, description = coalesce(btrim(p_description), ''),
    location = extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    attributes = coalesce(p_attributes, '{}'::jsonb), sensitivity = p_sensitivity, source_kind = p_source_kind,
    source_url = nullif(btrim(coalesce(p_source_url, '')), ''),
    extra_subcategories = private.clean_extra_subcategories(p_subcategory, p_extra_subcategories),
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
                               verification_level, last_verified_at, created_by, extra_subcategories)
    values (s.subcategory, s.subcategory, s.name, s.description, s.location, 'traveler', s.sensitivity, s.attributes,
            'moderator', now(), s.submitter_id, private.clean_extra_subcategories(s.subcategory, s.extra_subcategories))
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

create or replace function public.place_detail(place_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.name,
    'description', p.description,
    'category', p.category,
    'subcategory', p.subcategory,
    'extra_subcategories', to_jsonb(p.extra_subcategories),
    'lng', extensions.st_x(private.public_point(p)),
    'lat', extensions.st_y(private.public_point(p)),
    'approximate', p.sensitivity = 'approximate',
    'address', p.address,
    'origin', p.origin,
    'attributes', p.attributes,
    'verification_level', p.verification_level,
    'last_verified_at', p.last_verified_at,
    'created_at', p.created_at,
    'has_official_source', exists (select 1 from public.place_sources s where s.place_id = p.id and private.is_official_source(s.kind)),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('kind', s.kind, 'name', s.name, 'url', s.url) order by s.created_at)
      from public.place_sources s where s.place_id = p.id
    ), '[]'::jsonb),
    'opening_hours', p.opening_hours,
    'season_months', p.season_months,
    'price_kind', p.price_kind,
    'price_note', p.price_note,
    'info_updated_at', p.info_updated_at,
    'last_open_at', (select max(c.created_at) from public.place_status_checks c where c.place_id = p.id and c.is_open),
    'open_confirmations', (select count(distinct c.user_id) from public.place_status_checks c where c.place_id = p.id and c.is_open and c.created_at > now() - interval '90 days'),
    'closed_reports', (select count(distinct c.user_id) from public.place_status_checks c where c.place_id = p.id and not c.is_open and c.created_at > now() - interval '30 days'),
    'my_check_today', (select c.is_open from public.place_status_checks c where c.place_id = p.id and c.user_id = auth.uid()
                        and c.check_day = (now() at time zone 'Europe/Istanbul')::date)
  )
  from public.places p
  where p.id = place_id and p.status = 'published' and p.sensitivity <> 'restricted';
$$;

create or replace function public.places_in_view(
  min_lng double precision, min_lat double precision, max_lng double precision, max_lat double precision,
  max_results integer default 2000
)
returns table (id uuid, lng double precision, lat double precision, category text, subcategory text, origin public.place_origin,
               extra_subcategories text[])
language sql
stable
security definer
set search_path = ''
as $$
  select p.id,
         extensions.st_x(private.public_point(p)),
         extensions.st_y(private.public_point(p)),
         p.category, p.subcategory, p.origin, p.extra_subcategories
  from public.places p
  join public.subcategories s on s.slug = p.subcategory and s.active
  where p.status = 'published'
    and p.sensitivity <> 'restricted'
    and p.location operator(extensions.&&) extensions.st_makeenvelope(
      greatest(min_lng, -180), greatest(min_lat, -90), least(max_lng, 180), least(max_lat, 90), 4326
    )::extensions.geography
  order by p.created_at desc
  limit least(greatest(coalesce(max_results, 2000), 1), 5000);
$$;

revoke all on function private.clean_extra_subcategories(text, text[]) from public, anon, authenticated;
revoke all on function private.validate_place_fields(text, text[], double precision, double precision, jsonb, public.source_kind, text) from public, anon, authenticated;
revoke all on function public.admin_add_place(text, text, double precision, double precision, public.source_kind, jsonb, text, jsonb, public.place_sensitivity, text, text[]) from public, anon;
grant execute on function public.admin_add_place(text, text, double precision, double precision, public.source_kind, jsonb, text, jsonb, public.place_sensitivity, text, text[]) to authenticated;
revoke all on function public.suggest_place(text, text, double precision, double precision, jsonb, public.source_kind, text, jsonb, public.place_sensitivity, text, text[]) from public, anon;
grant execute on function public.suggest_place(text, text, double precision, double precision, jsonb, public.source_kind, text, jsonb, public.place_sensitivity, text, text[]) to authenticated;
revoke all on function public.resubmit_place(uuid, text, text, double precision, double precision, public.source_kind, text, jsonb, public.place_sensitivity, text, text[]) from public, anon;
grant execute on function public.resubmit_place(uuid, text, text, double precision, double precision, public.source_kind, text, jsonb, public.place_sensitivity, text, text[]) to authenticated;
revoke all on function public.places_in_view(double precision, double precision, double precision, double precision, integer) from public;
grant execute on function public.places_in_view(double precision, double precision, double precision, double precision, integer) to anon, authenticated;
