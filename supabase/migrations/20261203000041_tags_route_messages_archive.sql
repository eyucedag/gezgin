-- Gezgin — C3 community and messages (owner approval 2026-12-03):
--   1. "#etiket" hashtags in posts, and a list of the posts with a tag;
--   2. sending a route in a chat (a read-only copy of the route at send time);
--   3. archiving a chat for me (a new message brings it back to the list).
-- Only adds columns, tables and functions; widens the message kind check. No data is removed.

---------------------------------------------------------------------------
-- 1. Hashtags (same rule as packages/shared/src/hashtags.ts; the test file checks both)
---------------------------------------------------------------------------
create or replace function private.hashtags_of(p_text text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(tag order by first_at), '{}')
  from (
    select tag, min(n) as first_at
    from (
      select translate(m[2], 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZÂÎÛ', 'abcçdefgğhıijklmnoöpqrsştuüvwxyzâîû') as tag, n
      from regexp_matches(
        coalesce(p_text, ''),
        '(^|[^A-Za-z0-9_çğıöşüÇĞİÖŞÜâîûÂÎÛ&/])#([A-Za-z0-9_çğıöşüÇĞİÖŞÜâîûÂÎÛ]{2,40})(?![A-Za-z0-9_çğıöşüÇĞİÖŞÜâîûÂÎÛ])',
        'g'
      ) with ordinality as x (m, n)
    ) found
    where tag !~ '^[0-9_]+$'
    group by tag
    order by min(n)
    limit 10
  ) firsts;
$$;
revoke all on function private.hashtags_of(text) from public, anon, authenticated;

create table public.post_tags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag text not null check (char_length(tag) between 2 and 40),
  primary key (post_id, tag)
);
create index post_tags_tag_idx on public.post_tags (tag);
alter table public.post_tags enable row level security;
revoke all on public.post_tags from anon, authenticated;  -- read only through tag_posts()

create or replace function private.sync_post_tags()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.post_tags where post_id = new.id;
  insert into public.post_tags (post_id, tag)
  select new.id, t from unnest(private.hashtags_of(new.body)) as t;
  return new;
end;
$$;
revoke all on function private.sync_post_tags() from public, anon, authenticated;
create trigger posts_sync_tags after insert or update of body on public.posts
for each row execute function private.sync_post_tags();

-- Existing posts.
insert into public.post_tags (post_id, tag)
select p.id, t from public.posts p cross join lateral unnest(private.hashtags_of(p.body)) as t
on conflict do nothing;

-- Published posts with a tag that I may see, newest first (same rows as the feed).
create or replace function public.tag_posts(p_tag text, p_before timestamptz default null, p_limit integer default 20)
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
    select p.id from public.post_tags t
    join public.posts p on p.id = t.post_id
    where t.tag = translate(ltrim(btrim(coalesce(p_tag, '')), '#'), 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZÂÎÛ', 'abcçdefgğhıijklmnoöpqrsştuüvwxyzâîû')
      and p.status = 'published' and (p_before is null or p.created_at < p_before)
      and private.can_see_post(p.id, auth.uid())
      and not private.blocked_between(p.author_id, auth.uid())
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )) r
  order by r.created_at desc;
$$;
revoke all on function public.tag_posts(text, timestamptz, integer) from public, anon;
grant execute on function public.tag_posts(text, timestamptz, integer) to authenticated;

---------------------------------------------------------------------------
-- 2. Route messages: the route's title, mode, dates and stops (name, type, point) are copied into the message,
--    so the other person sees the route as it was sent without getting access to the route itself.
--    Notes, budget and checklist are not copied. `location_label` carries the title (list preview, reports).
---------------------------------------------------------------------------
alter table public.messages drop constraint messages_kind_check;
alter table public.messages
  add constraint messages_kind_check check (kind in ('text', 'photo', 'location', 'route')),
  add column route_id uuid references public.routes (id) on delete set null,
  add column route_snapshot jsonb check (route_snapshot is null or (jsonb_typeof(route_snapshot) = 'object' and pg_column_size(route_snapshot) <= 65536));

-- A deleted message (by its sender or by a moderator) no longer carries the route.
create or replace function private.messages_clear_route()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.deleted_at is not null then
    new.route_id := null;
    new.route_snapshot := null;
  end if;
  return new;
end;
$$;
revoke all on function private.messages_clear_route() from public, anon, authenticated;
create trigger messages_clear_route before update on public.messages
for each row execute function private.messages_clear_route();

create or replace function public.send_route_message(p_id uuid, p_route uuid, p_conversation uuid default null, p_to uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv uuid;
  r public.routes;
  snap jsonb;
begin
  if exists (select 1 from public.messages where id = p_id) then
    return (select conversation_id from public.messages where id = p_id and sender_id = auth.uid());
  end if;
  select * into r from public.routes where id = p_route;
  if not found or not private.can_edit_route(p_route) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  snap := jsonb_build_object(
    'title', r.title, 'mode', r.mode, 'starts_on', r.starts_on, 'ends_on', r.ends_on,
    'stops', coalesce((
      select jsonb_agg(jsonb_build_object('name', s.name, 'stop_type', s.stop_type, 'lng', s.lng, 'lat', s.lat) order by s.position)
      from public.route_stops s where s.route_id = p_route
    ), '[]'::jsonb)
  );
  conv := private.conversation_for_send(p_conversation, p_to);
  insert into public.messages (id, conversation_id, sender_id, kind, route_id, route_snapshot, location_label)
  values (p_id, conv, auth.uid(), 'route', p_route, snap, left(r.title, 120));
  perform private.after_send(conv);
  return conv;
end;
$$;
revoke all on function public.send_route_message(uuid, uuid, uuid, uuid) from public, anon;
grant execute on function public.send_route_message(uuid, uuid, uuid, uuid) to authenticated;

---------------------------------------------------------------------------
-- 3. Archive a chat for me. It stays archived until a newer message arrives (either side).
---------------------------------------------------------------------------
alter table public.conversation_members add column archived_at timestamptz;

create or replace function public.archive_conversation(p_conversation uuid, p_archive boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversation_members set archived_at = case when p_archive then now() end
  where conversation_id = p_conversation and user_id = auth.uid();
  if not found then
    raise exception 'conversation not found' using errcode = 'no_data_found';
  end if;
end;
$$;
revoke all on function public.archive_conversation(uuid, boolean) from public, anon;
grant execute on function public.archive_conversation(uuid, boolean) to authenticated;

-- Same as 0024, plus `archived`.
drop function public.my_conversations();
create function public.my_conversations()
returns table (
  id uuid, other_id uuid, other_username text, other_name text, other_avatar text,
  status text, is_request boolean, waiting boolean,
  last_body text, last_kind text, last_deleted boolean, last_is_mine boolean, last_message_at timestamptz, unread integer,
  archived boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, o.id, o.username, o.display_name, o.avatar_path,
         c.status,
         c.status = 'request' and c.requested_by <> auth.uid(),
         c.status in ('request', 'declined') and c.requested_by = auth.uid(),
         lm.body, lm.kind, lm.deleted_at is not null, lm.sender_id = auth.uid(), c.last_message_at,
         (select count(*)::integer from public.messages x
          where x.conversation_id = c.id and x.sender_id <> auth.uid() and x.deleted_at is null
            and x.created_at > coalesce(me.last_read_at, '-infinity') and x.created_at > coalesce(me.cleared_at, '-infinity')),
         me.archived_at is not null and c.last_message_at <= me.archived_at
  from public.conversation_members me
  join public.conversations c on c.id = me.conversation_id
  join public.profiles o on o.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
  left join lateral (
    select m.body, m.kind, m.deleted_at, m.sender_id from public.messages m
    where m.conversation_id = c.id and m.created_at > coalesce(me.cleared_at, '-infinity')
    order by m.created_at desc limit 1
  ) lm on true
  where me.user_id = auth.uid() and lm.kind is not null
    and (c.status <> 'declined' or c.requested_by = auth.uid())
    and not private.blocked_between(auth.uid(), o.id)
  order by c.last_message_at desc;
$$;
revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

-- Same as 0024, plus `archived`.
drop function public.conversation_detail(uuid);
create function public.conversation_detail(p_conversation uuid)
returns table (
  id uuid, other_id uuid, other_username text, other_name text, other_avatar text,
  status text, is_request boolean, waiting boolean, can_send boolean, other_read_at timestamptz, archived boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, o.id, o.username, o.display_name, o.avatar_path, c.status,
         c.status = 'request' and c.requested_by <> auth.uid(),
         c.status in ('request', 'declined') and c.requested_by = auth.uid(),
         public.message_permission(o.id) = 'direct',
         case when mine.show_read_receipts and o.show_read_receipts then om.last_read_at end,
         me.archived_at is not null and c.last_message_at <= me.archived_at
  from public.conversations c
  join public.profiles o on o.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
  join public.profiles mine on mine.id = auth.uid()
  join public.conversation_members me on me.conversation_id = c.id and me.user_id = auth.uid()
  left join public.conversation_members om on om.conversation_id = c.id and om.user_id = o.id
  where c.id = p_conversation and (c.user_a = auth.uid() or c.user_b = auth.uid());
$$;
revoke all on function public.conversation_detail(uuid) from public, anon;
grant execute on function public.conversation_detail(uuid) to authenticated;
