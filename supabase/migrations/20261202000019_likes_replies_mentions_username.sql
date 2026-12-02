-- Gezgin — owner requests 2026-12-02:
--  * likes on posts and comments (with counts; replaces the earlier "no likes" decision at the owner's request)
--  * one level of replies to comments (reply → notification to the comment's author)
--  * @mentions in posts and comments (notification only when the mentioned person may see the post)
--  * username change at most once every 10 days

alter type public.notification_type add value if not exists 'mentioned';
alter type public.notification_type add value if not exists 'comment_reply';

---------------------------------------------------------------------------
-- Likes
---------------------------------------------------------------------------
create table public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create table public.comment_likes (
  comment_id uuid not null references public.post_comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.post_likes enable row level security;
alter table public.comment_likes enable row level security;
revoke all on public.post_likes, public.comment_likes from anon, authenticated;

create or replace function public.toggle_post_like(p_post uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (select 1 from public.posts where id = p_post and status = 'published')
     or not private.can_see_post(p_post, auth.uid()) then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  delete from public.post_likes where post_id = p_post and user_id = auth.uid();
  if found then
    return false;
  end if;
  perform private.check_rate_limit('like', 500, interval '24 hours');
  insert into public.post_likes (post_id, user_id) values (p_post, auth.uid());
  return true;
end;
$$;

create or replace function public.toggle_comment_like(p_comment uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid;
begin
  select post_id into pid from public.post_comments where id = p_comment;
  if pid is null or not private.can_see_post(pid, auth.uid()) then
    raise exception 'comment not found' using errcode = 'no_data_found';
  end if;
  delete from public.comment_likes where comment_id = p_comment and user_id = auth.uid();
  if found then
    return false;
  end if;
  perform private.check_rate_limit('like', 500, interval '24 hours');
  insert into public.comment_likes (comment_id, user_id) values (p_comment, auth.uid());
  return true;
end;
$$;

---------------------------------------------------------------------------
-- Mentions: "@username" in a text → notify that user (max 10), if they may see the post and are not blocked.
---------------------------------------------------------------------------
create or replace function private.notify_mentions(p_text text, p_post uuid, p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me_name text;
begin
  select username into me_name from public.profiles where id = auth.uid();
  perform private.notify(p.id, 'mentioned', jsonb_build_object('post_id', p_post, 'username', me_name, 'kind', p_kind))
  from public.profiles p
  where p.username in (
    select distinct lower(m[1]) from regexp_matches(coalesce(p_text, ''), '@([A-Za-z0-9_.]{3,30})', 'g') as m limit 10
  )
    and p.id <> auth.uid() and p.deleted_at is null
    and private.can_see_post(p_post, p.id);
end;
$$;
revoke all on function private.notify_mentions(text, uuid, text) from public, anon, authenticated;

-- Mentions on new posts (videos: once approved would be ideal; a pending post is only visible to its author and
-- admins, so can_see_post already keeps those mentions silent).
create or replace function private.posts_notify_mentions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.notify_mentions(coalesce(new.title, '') || ' ' || new.body, new.id, 'post');
  return new;
end;
$$;
create trigger posts_mentions after insert on public.posts for each row execute function private.posts_notify_mentions();

---------------------------------------------------------------------------
-- Replies (one level)
---------------------------------------------------------------------------
alter table public.post_comments add column parent_id uuid references public.post_comments (id) on delete cascade;
create index post_comments_parent_idx on public.post_comments (parent_id) where parent_id is not null;

drop function if exists public.add_comment(uuid, text);
create or replace function public.add_comment(p_post uuid, p_body text, p_parent uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  owner uuid;
  parent_author uuid;
  me_name text;
begin
  if auth.uid() is null or not private.can_see_post(p_post, auth.uid()) then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  select author_id into owner from public.posts where id = p_post and status = 'published';
  if owner is null then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  if p_parent is not null then
    -- replies attach to a top-level comment of the same post
    select author_id into parent_author from public.post_comments where id = p_parent and post_id = p_post and parent_id is null;
    if parent_author is null then
      raise exception 'comment not found' using errcode = 'no_data_found';
    end if;
  end if;
  perform private.check_rate_limit('add_comment', 100, interval '24 hours');
  insert into public.post_comments (post_id, author_id, body, parent_id) values (p_post, auth.uid(), btrim(p_body), p_parent) returning id into new_id;
  select username into me_name from public.profiles where id = auth.uid();
  if owner <> auth.uid() then
    perform private.notify(owner, 'new_comment', jsonb_build_object('post_id', p_post, 'username', me_name));
  end if;
  if parent_author is not null and parent_author <> auth.uid() and parent_author <> owner then
    perform private.notify(parent_author, 'comment_reply', jsonb_build_object('post_id', p_post, 'username', me_name));
  end if;
  perform private.notify_mentions(p_body, p_post, 'comment');
  return new_id;
end;
$$;

---------------------------------------------------------------------------
-- Readers with like counts (return types change → recreate)
---------------------------------------------------------------------------
drop function if exists public.profile_posts(uuid, timestamptz, integer);
drop function if exists public.post_detail(uuid);
drop function if exists public.admin_pending_video_posts();
drop function if exists public.following_feed(timestamptz, integer);
drop function if exists public.post_comment_list(uuid);
drop function if exists private.post_rows(uuid[]);

create function private.post_rows(p_ids uuid[])
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.author_id, a.username, a.display_name, a.avatar_path, p.title, p.body, p.status,
         case when p.author_id = auth.uid() then p.reject_reason end,
         p.edited_at, p.created_at,
         coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'storage_path', m.storage_path, 'thumb_path', m.thumb_path,
                                                       'width', m.width, 'height', m.height, 'duration_ms', m.duration_ms) order by m.sort)
                   from public.post_media m where m.post_id = p.id), '[]'::jsonb),
         (select count(*)::integer from public.post_comments c where c.post_id = p.id
            and not private.blocked_between(c.author_id, auth.uid())),
         p.author_id = auth.uid(),
         (select count(*)::integer from public.post_likes l where l.post_id = p.id),
         exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = auth.uid())
  from public.posts p join public.profiles a on a.id = p.author_id
  where p.id = any (p_ids) and private.can_see_post(p.id, auth.uid());
$$;
revoke all on function private.post_rows(uuid[]) from public, anon, authenticated;

create function public.profile_posts(p_user uuid, p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.posts p
    where p.author_id = p_user and (p_before is null or p.created_at < p_before)
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )) r
  order by r.created_at desc;
$$;

create function public.post_detail(p_post uuid)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from private.post_rows(array[p_post]);
$$;

create function public.admin_pending_video_posts()
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.posts p where p.status = 'pending' and (select private.has_role('admin')) order by p.created_at limit 100
  )) r
  order by r.created_at;
$$;

create function public.following_feed(p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean,
  like_count integer, liked_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from private.post_rows(array(
    select p.id from public.posts p
    join public.follows f on f.followee_id = p.author_id and f.follower_id = auth.uid() and f.status = 'accepted'
    where p.status = 'published' and (p_before is null or p.created_at < p_before)
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )) r
  order by r.created_at desc;
$$;

create function public.post_comment_list(p_post uuid)
returns table (
  id uuid, parent_id uuid, author_username text, author_name text, author_avatar text, body text, edited_at timestamptz,
  created_at timestamptz, is_mine boolean, can_delete boolean, like_count integer, liked_by_me boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.parent_id, a.username, a.display_name, a.avatar_path, c.body, c.edited_at, c.created_at,
         c.author_id = auth.uid(),
         c.author_id = auth.uid() or p.author_id = auth.uid() or (select private.has_role('admin')),
         (select count(*)::integer from public.comment_likes l where l.comment_id = c.id),
         exists (select 1 from public.comment_likes l where l.comment_id = c.id and l.user_id = auth.uid())
  from public.post_comments c
  join public.posts p on p.id = c.post_id
  join public.profiles a on a.id = c.author_id
  where c.post_id = p_post and private.can_see_post(p_post, auth.uid()) and not private.blocked_between(c.author_id, auth.uid())
  order by c.created_at
  limit 500;
$$;

---------------------------------------------------------------------------
-- Username change (at most once every 10 days)
---------------------------------------------------------------------------
alter table public.profiles add column username_changed_at timestamptz;

create or replace function public.change_username(p_new text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  last_change timestamptz;
  candidate text := lower(btrim(coalesce(p_new, '')));
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  select username_changed_at into last_change from public.profiles where id = auth.uid();
  if last_change is not null and last_change > now() - interval '10 days' then
    raise exception 'username can be changed once every 10 days' using errcode = 'P0410';
  end if;
  if not public.is_username_available(candidate) then
    raise exception 'username not available' using errcode = '23505', constraint = 'profiles_username_key';
  end if;
  update public.profiles set username = candidate, username_changed_at = now() where id = auth.uid();
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, note)
  values (auth.uid(), 'profile', auth.uid()::text, 'change_username', candidate);
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.toggle_post_like(uuid)',
    'public.toggle_comment_like(uuid)',
    'public.add_comment(uuid, text, uuid)',
    'public.profile_posts(uuid, timestamptz, integer)',
    'public.post_detail(uuid)',
    'public.admin_pending_video_posts()',
    'public.following_feed(timestamptz, integer)',
    'public.post_comment_list(uuid)',
    'public.change_username(text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
