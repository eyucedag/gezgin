-- Gezgin — Part B1: social profile foundation (owner decisions 2026-12-01).
-- City, birth date (only the age is ever shown), cover, accent colour, online status, public / private profile,
-- follows (no likes), blocks, people search, stricter reserved usernames.
-- Other people's profiles are read only through `profile_view` / list RPCs that apply privacy and blocks.

alter type public.notification_type add value if not exists 'new_follower';
alter type public.notification_type add value if not exists 'follow_request';
alter type public.notification_type add value if not exists 'follow_accepted';

---------------------------------------------------------------------------
-- Reserved usernames: block "admin"-like names in any spelling (adm1n, yönetici, gezgin_resmi …).
-- Checked when an account is created (usernames cannot be changed later). Existing rows are not re-checked,
-- so the owner's admin01 / admin02 accounts keep working.
---------------------------------------------------------------------------
create or replace function private.username_skeleton(name text)
returns text
language sql
immutable
set search_path = ''
as $$
  -- lower-case, Turkish letters → ASCII, common digit/letter swaps, separators removed
  -- ı i İ ö ü ş ç ğ 0 1 3 4 5 7 @ → i i i o u s c g o i e a s t a; '_' '.' '-' are dropped (no counterpart)
  select translate(lower(name), 'ıiİöüşçğ013457@_.-', 'iiiouscgoieasta');
$$;

create or replace function private.is_reserved_username_v2(name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  with s as (select private.username_skeleton(name) as k)
  select private.is_reserved_username(name)
      or exists (
        select 1 from s, unnest(array[
          'admin', 'yonetic', 'yonetim', 'moderat', 'official', 'offical', 'resmi', 'destek', 'support',
          'sysadmin', 'superuser', 'staff', 'gezginekip', 'gezginteam', 'gezginhq'
        ]) as bad
        where s.k like '%' || bad || '%'
      )
      or (select k from s) in ('gezgin', 'gezgn', 'mod', 'root', 'system', 'sistem', 'yardim', 'help');
$$;

create or replace function private.check_new_username()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if private.is_reserved_username_v2(new.username) then
    raise exception 'username is reserved' using errcode = 'check_violation', constraint = 'profiles_username_not_reserved';
  end if;
  return new;
end;
$$;
alter table public.profiles drop constraint profiles_username_not_reserved;
create trigger profiles_check_new_username before insert on public.profiles
for each row execute function private.check_new_username();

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
    and not exists (select 1 from public.profiles p where p.username = lower(candidate));
$$;

---------------------------------------------------------------------------
-- New profile fields
---------------------------------------------------------------------------
alter table public.profiles
  add column city text check (city is null or char_length(btrim(city)) between 1 and 80),
  add column birth_date date,
  add column show_age boolean not null default true,
  add column cover_path text,
  add column accent text not null default 'forest' check (accent in ('forest', 'terracotta', 'slate', 'info', 'success', 'warning')),
  add column show_online boolean not null default true,
  add column last_seen_at timestamptz,
  add constraint profiles_cover_path_owner check (cover_path is null or cover_path like (id::text || '/%'));

-- 18+ (decision #12) and a sane lower bound; checked by trigger because current_date is not immutable.
create or replace function private.check_birth_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.birth_date is not null and (new.birth_date > current_date - interval '18 years' or new.birth_date < date '1900-01-01') then
    raise exception 'must be at least 18' using errcode = 'check_violation', constraint = 'profiles_birth_date_adult';
  end if;
  return new;
end;
$$;
create trigger profiles_check_birth_date before insert or update of birth_date on public.profiles
for each row execute function private.check_birth_date();

grant update (city, birth_date, show_age, cover_path, accent, show_online) on public.profiles to authenticated;
grant insert (city, birth_date, show_age, cover_path, accent) on public.profiles to authenticated;

-- Only the owner (and admins) read the raw row; everyone else goes through profile_view.
drop policy if exists profiles_select_visible on public.profiles;
revoke select on public.profiles from anon;
create policy profiles_select_own_or_admin on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select private.has_role('admin')));

-- Presence: the app calls this while in the foreground.
create or replace function public.touch_presence()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles set last_seen_at = now()
  where id = auth.uid() and (last_seen_at is null or last_seen_at < now() - interval '60 seconds');
$$;

---------------------------------------------------------------------------
-- Follows and blocks
---------------------------------------------------------------------------
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee_idx on public.follows (followee_id, status);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);

alter table public.follows enable row level security;
alter table public.blocks enable row level security;
revoke all on public.follows, public.blocks from anon, authenticated;
-- Own rows only; lists of other people come from RPCs.
grant select on public.follows, public.blocks to authenticated;
create policy follows_own on public.follows for select to authenticated
using (follower_id = (select auth.uid()) or followee_id = (select auth.uid()));
create policy blocks_own on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));

create or replace function private.blocked_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

-- May `viewer` see `owner`'s private details (city, age, posts, lists)?
create or replace function private.can_see_profile(owner uuid, viewer uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select owner = viewer
    or (select private.has_role('admin'))
    or (
      not private.blocked_between(owner, viewer)
      and exists (select 1 from public.profiles p where p.id = owner and p.deleted_at is null and (
        p.visibility <> 'private'
        or exists (select 1 from public.follows f where f.follower_id = viewer and f.followee_id = owner and f.status = 'accepted')
      ))
    );
$$;

create or replace function public.follow_user(p_target uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.profiles;
  next_status text;
  me_name text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  select * into target from public.profiles where id = p_target and deleted_at is null;
  if not found or p_target = auth.uid() or private.blocked_between(auth.uid(), p_target) then
    raise exception 'user not found' using errcode = 'no_data_found';
  end if;
  perform private.check_rate_limit('follow_user', 200, interval '24 hours');
  next_status := case when target.visibility = 'private' then 'pending' else 'accepted' end;
  insert into public.follows (follower_id, followee_id, status) values (auth.uid(), p_target, next_status)
  on conflict (follower_id, followee_id) do nothing;
  if found then
    select username into me_name from public.profiles where id = auth.uid();
    perform private.notify(p_target, (case next_status when 'pending' then 'follow_request' else 'new_follower' end)::public.notification_type,
      jsonb_build_object('username', me_name));
  end if;
  return (select status from public.follows where follower_id = auth.uid() and followee_id = p_target);
end;
$$;

create or replace function public.unfollow_user(p_target uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.follows where follower_id = auth.uid() and followee_id = p_target;
$$;

-- Accept / decline a follow request, or remove an existing follower.
create or replace function public.respond_follow(p_follower uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me_name text;
begin
  if p_accept then
    update public.follows set status = 'accepted' where follower_id = p_follower and followee_id = auth.uid() and status = 'pending';
    if found then
      select username into me_name from public.profiles where id = auth.uid();
      perform private.notify(p_follower, 'follow_accepted', jsonb_build_object('username', me_name));
    end if;
  else
    delete from public.follows where follower_id = p_follower and followee_id = auth.uid();
  end if;
end;
$$;

create or replace function public.block_user(p_target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or p_target = auth.uid() then
    raise exception 'invalid block' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.profiles where id = p_target) then
    raise exception 'user not found' using errcode = 'no_data_found';
  end if;
  insert into public.blocks (blocker_id, blocked_id) values (auth.uid(), p_target) on conflict do nothing;
  delete from public.follows where (follower_id = auth.uid() and followee_id = p_target) or (follower_id = p_target and followee_id = auth.uid());
end;
$$;

create or replace function public.unblock_user(p_target uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.blocks where blocker_id = auth.uid() and blocked_id = p_target;
$$;

---------------------------------------------------------------------------
-- Reading profiles
---------------------------------------------------------------------------
create or replace function private.age_of(d date)
returns integer
language sql
stable
set search_path = ''
as $$
  select extract(year from age(current_date, d))::integer;
$$;

-- One profile as the viewer may see it. Blocked → nothing. Private and not following → header only.
create or replace function public.profile_view(p_username text)
returns table (
  id uuid, username text, display_name text, bio text, avatar_path text, cover_path text, accent text,
  is_private boolean, can_see boolean, city text, age integer, online boolean, last_seen_at timestamptz,
  travel_styles text[], languages text[], interests text[], created_at timestamptz,
  follower_count integer, following_count integer, follow_status text, follows_me boolean, is_me boolean, blocked_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with p as (
    select * from public.profiles
    where username = lower(btrim(p_username)) and deleted_at is null and auth.uid() is not null
      and not exists (select 1 from public.blocks b where b.blocker_id = profiles.id and b.blocked_id = auth.uid())
  ),
  v as (select p.*, private.can_see_profile(p.id, auth.uid()) as see from p)
  select v.id, v.username, v.display_name, v.bio, v.avatar_path, v.cover_path, v.accent,
         v.visibility = 'private', v.see,
         case when v.see then v.city end,
         case when v.see and v.show_age and v.birth_date is not null then private.age_of(v.birth_date) end,
         case when v.see and v.show_online then v.last_seen_at > now() - interval '5 minutes' end,
         case when v.see and v.show_online then v.last_seen_at end,
         case when v.see then v.travel_styles::text[] end, case when v.see then v.languages end, case when v.see then v.interests end,
         v.created_at,
         (select count(*)::integer from public.follows f where f.followee_id = v.id and f.status = 'accepted'),
         (select count(*)::integer from public.follows f where f.follower_id = v.id and f.status = 'accepted'),
         (select f.status from public.follows f where f.follower_id = auth.uid() and f.followee_id = v.id),
         exists (select 1 from public.follows f where f.follower_id = v.id and f.followee_id = auth.uid() and f.status = 'accepted'),
         v.id = auth.uid(),
         exists (select 1 from public.blocks b where b.blocker_id = auth.uid() and b.blocked_id = v.id)
  from v;
$$;

-- Compact person rows for lists and search.
create or replace function private.person_rows(p_ids uuid[])
returns table (id uuid, username text, display_name text, avatar_path text, is_private boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.avatar_path, p.visibility = 'private'
  from public.profiles p
  where p.id = any (p_ids) and p.deleted_at is null and not private.blocked_between(p.id, auth.uid());
$$;

-- kind: followers | following | mutual (people both the viewer and the owner follow)
create or replace function public.profile_people(p_user uuid, p_kind text)
returns table (id uuid, username text, display_name text, avatar_path text, is_private boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.person_rows(array(
    select case p_kind when 'followers' then f.follower_id else f.followee_id end
    from public.follows f
    where f.status = 'accepted' and (
      (p_kind = 'followers' and f.followee_id = p_user) or
      (p_kind = 'following' and f.follower_id = p_user) or
      (p_kind = 'mutual' and f.follower_id = p_user and f.followee_id <> auth.uid() and exists (
        select 1 from public.follows m where m.follower_id = auth.uid() and m.followee_id = f.followee_id and m.status = 'accepted'))
    )
    order by f.created_at desc
    limit 500
  )) r
  where private.can_see_profile(p_user, auth.uid())
  order by r.username;
$$;

create or replace function public.my_follow_requests()
returns table (id uuid, username text, display_name text, avatar_path text, is_private boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.person_rows(array(
    select f.follower_id from public.follows f where f.followee_id = auth.uid() and f.status = 'pending' order by f.created_at desc limit 500
  )) r;
$$;

create or replace function public.my_blocked_people()
returns table (id uuid, username text, display_name text, avatar_path text, is_private boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.avatar_path, p.visibility = 'private'
  from public.blocks b join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

-- People search by username or name (accent / case insensitive). Blocked people never appear.
create or replace function public.search_people(p_query text, p_limit integer default 30)
returns table (id uuid, username text, display_name text, avatar_path text, is_private boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (select lower(extensions.unaccent(btrim(coalesce(p_query, '')))) as t)
  select p.id, p.username, p.display_name, p.avatar_path, p.visibility = 'private'
  from public.profiles p, q
  where auth.uid() is not null and char_length(q.t) >= 2 and p.deleted_at is null
    and not private.blocked_between(p.id, auth.uid())
    and (p.username like '%' || q.t || '%' or lower(extensions.unaccent(p.display_name)) like '%' || q.t || '%')
  order by (p.username like q.t || '%') desc, p.username
  limit least(greatest(coalesce(p_limit, 30), 1), 50);
$$;

---------------------------------------------------------------------------
-- Function privileges (signed-in users only)
---------------------------------------------------------------------------
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.touch_presence()',
    'public.follow_user(uuid)',
    'public.unfollow_user(uuid)',
    'public.respond_follow(uuid, boolean)',
    'public.block_user(uuid)',
    'public.unblock_user(uuid)',
    'public.profile_view(text)',
    'public.profile_people(uuid, text)',
    'public.my_follow_requests()',
    'public.my_blocked_people()',
    'public.search_people(text, integer)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
revoke all on function private.can_see_profile(uuid, uuid) from public, anon;
grant execute on function private.can_see_profile(uuid, uuid) to authenticated;
revoke all on function private.blocked_between(uuid, uuid) from public, anon;
grant execute on function private.blocked_between(uuid, uuid) to authenticated;
revoke all on function private.person_rows(uuid[]) from public, anon, authenticated;
