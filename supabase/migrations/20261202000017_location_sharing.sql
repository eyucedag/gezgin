-- Gezgin — Phase 3d: location sharing (owner decision 2026-12-02: off by default, last step of phase 3).
-- Only with mutual followers, chosen one by one, for a limited time, exact or approximate (snapped on the server).
-- No history: only the latest position is kept, and only while at least one share is active.

alter type public.notification_type add value if not exists 'location_shared';

create table public.location_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  precision_level text not null check (precision_level in ('exact', 'approximate')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (owner_id <> viewer_id)
);
create index location_shares_viewer_idx on public.location_shares (viewer_id, expires_at);
create unique index location_shares_one_per_viewer on public.location_shares (owner_id, viewer_id);

create table public.last_locations (
  owner_id uuid primary key references public.profiles (id) on delete cascade,
  lng double precision not null check (lng between -180 and 180),
  lat double precision not null check (lat between -90 and 90),
  accuracy_m real check (accuracy_m is null or accuracy_m >= 0),
  updated_at timestamptz not null default now()
);

alter table public.location_shares enable row level security;
alter table public.last_locations enable row level security;
-- No direct access; everything through the RPCs below.
revoke all on public.location_shares, public.last_locations from anon, authenticated;

create or replace function private.is_mutual(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.follows where follower_id = a and followee_id = b and status = 'accepted')
     and exists (select 1 from public.follows where follower_id = b and followee_id = a and status = 'accepted')
     and not private.blocked_between(a, b);
$$;

-- Start (or extend) sharing with chosen mutual followers.
create or replace function public.start_location_share(p_viewers uuid[], p_minutes integer, p_precision text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v uuid;
  n integer := 0;
  me_name text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if p_minutes not in (30, 60, 120, 480, 1440) then
    raise exception 'unsupported duration' using errcode = 'check_violation';
  end if;
  if cardinality(p_viewers) not between 1 and 20 then
    raise exception 'choose 1 to 20 people' using errcode = 'check_violation';
  end if;
  perform private.check_rate_limit('start_location_share', 50, interval '24 hours');
  select username into me_name from public.profiles where id = auth.uid();
  foreach v in array p_viewers loop
    if not private.is_mutual(auth.uid(), v) then
      raise exception 'location can only be shared with mutual followers' using errcode = 'insufficient_privilege';
    end if;
    insert into public.location_shares (owner_id, viewer_id, precision_level, expires_at)
    values (auth.uid(), v, p_precision, now() + make_interval(mins => p_minutes))
    on conflict (owner_id, viewer_id) do update set precision_level = excluded.precision_level, expires_at = excluded.expires_at, created_at = now();
    perform private.notify(v, 'location_shared', jsonb_build_object('username', me_name, 'minutes', p_minutes));
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Stop one share (by viewer) or all (null). When nothing is shared any more, the last position is deleted.
create or replace function public.stop_location_share(p_viewer uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.location_shares where owner_id = auth.uid() and (p_viewer is null or viewer_id = p_viewer);
  if not exists (select 1 from public.location_shares where owner_id = auth.uid() and expires_at > now()) then
    delete from public.last_locations where owner_id = auth.uid();
  end if;
end;
$$;

-- Stores my latest position, only while I am sharing. Returns whether it was stored.
create or replace function public.update_my_location(p_lng double precision, p_lat double precision, p_accuracy real default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.location_shares where owner_id = auth.uid() and expires_at > now()) then
    delete from public.last_locations where owner_id = auth.uid();
    return false;
  end if;
  insert into public.last_locations (owner_id, lng, lat, accuracy_m, updated_at)
  values (auth.uid(), p_lng, p_lat, p_accuracy, now())
  on conflict (owner_id) do update set lng = excluded.lng, lat = excluded.lat, accuracy_m = excluded.accuracy_m, updated_at = now();
  return true;
end;
$$;

create or replace function public.my_location_shares()
returns table (viewer_id uuid, username text, display_name text, avatar_path text, precision_level text, expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.viewer_id, p.username, p.display_name, p.avatar_path, s.precision_level, s.expires_at
  from public.location_shares s join public.profiles p on p.id = s.viewer_id
  where s.owner_id = auth.uid() and s.expires_at > now()
  order by s.expires_at;
$$;

-- People sharing with me: their latest position (approximate ones snapped to ~1 km on the server).
create or replace function public.shared_with_me()
returns table (owner_id uuid, username text, display_name text, avatar_path text, precision_level text, expires_at timestamptz,
               lng double precision, lat double precision, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.owner_id, p.username, p.display_name, p.avatar_path, s.precision_level, s.expires_at,
         case when s.precision_level = 'approximate' then round(l.lng::numeric, 2)::double precision else l.lng end,
         case when s.precision_level = 'approximate' then round(l.lat::numeric, 2)::double precision else l.lat end,
         l.updated_at
  from public.location_shares s
  join public.profiles p on p.id = s.owner_id
  left join public.last_locations l on l.owner_id = s.owner_id
  where s.viewer_id = auth.uid() and s.expires_at > now() and private.is_mutual(s.owner_id, auth.uid())
  order by p.display_name;
$$;

-- Mutual followers I can share with.
create or replace function public.my_mutual_followers()
returns table (id uuid, username text, display_name text, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.avatar_path
  from public.follows f join public.profiles p on p.id = f.followee_id
  where f.follower_id = auth.uid() and f.status = 'accepted' and private.is_mutual(auth.uid(), f.followee_id) and p.deleted_at is null
  order by p.display_name;
$$;

-- Blocking ends sharing in both directions; unfollowing ends it too (no longer mutual).
create or replace function private.end_shares_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.location_shares
  where (owner_id = new.blocker_id and viewer_id = new.blocked_id) or (owner_id = new.blocked_id and viewer_id = new.blocker_id);
  return new;
end;
$$;
create trigger blocks_end_location_shares after insert on public.blocks for each row execute function private.end_shares_on_block();

create or replace function private.end_shares_on_unfollow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.location_shares
  where (owner_id = old.follower_id and viewer_id = old.followee_id) or (owner_id = old.followee_id and viewer_id = old.follower_id);
  return old;
end;
$$;
create trigger follows_end_location_shares after delete on public.follows for each row execute function private.end_shares_on_unfollow();

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.start_location_share(uuid[], integer, text)',
    'public.stop_location_share(uuid)',
    'public.update_my_location(double precision, double precision, real)',
    'public.my_location_shares()',
    'public.shared_with_me()',
    'public.my_mutual_followers()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
