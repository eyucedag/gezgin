-- Gezgin — route group chats (owner decision 2026-12-08): a route with at least one accepted member has one
-- group conversation whose members are the owner and the accepted members, kept in sync by triggers.
-- A direct conversation keeps user_a/user_b; a group one has route_id instead. No data is removed.
alter table public.conversations alter column user_a drop not null;
alter table public.conversations alter column user_b drop not null;
alter table public.conversations add column route_id uuid unique references public.routes (id) on delete cascade;
alter table public.conversations drop constraint conversations_check;
alter table public.conversations add constraint conversations_kind_check check (
  (route_id is null and user_a is not null and user_b is not null and user_a < user_b)
  or (route_id is not null and user_a is null and user_b is null and status = 'active')
);

-- Members of a route's group = owner + accepted members. Creates the group when the first member joins.
create or replace function private.sync_route_group(p_route uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv uuid;
begin
  if not exists (select 1 from public.routes where id = p_route) then
    return;
  end if;
  select id into conv from public.conversations where route_id = p_route;
  if conv is null then
    if not exists (select 1 from public.route_members where route_id = p_route and status = 'accepted') then
      return;
    end if;
    insert into public.conversations (route_id, status) values (p_route, 'active') returning id into conv;
  end if;
  delete from public.conversation_members cm
  where cm.conversation_id = conv
    and cm.user_id <> (select owner_id from public.routes where id = p_route)
    and not exists (select 1 from public.route_members m where m.route_id = p_route and m.user_id = cm.user_id and m.status = 'accepted');
  insert into public.conversation_members (conversation_id, user_id)
  select conv, u.id from (
    select owner_id as id from public.routes where id = p_route
    union
    select user_id from public.route_members where route_id = p_route and status = 'accepted'
  ) u
  on conflict do nothing;
end;
$$;
revoke all on function private.sync_route_group(uuid) from public, anon, authenticated;

create or replace function private.route_members_sync_group()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.sync_route_group(coalesce(new.route_id, old.route_id));
  return null;
end;
$$;
create trigger route_members_sync_group after insert or update or delete on public.route_members
for each row execute function private.route_members_sync_group();

create or replace function private.routes_sync_group()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.sync_route_group(new.id);
  return null;
end;
$$;
create trigger routes_sync_group after update of owner_id on public.routes
for each row execute function private.routes_sync_group();

-- Existing shared routes get their group now.
select private.sync_route_group(r.id) from public.routes r
where exists (select 1 from public.route_members m where m.route_id = r.id and m.status = 'accepted');

-- Sending: a group member may always write to the group (no request/permission step).
create or replace function private.conversation_for_send(p_conversation uuid, p_to uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  other uuid := p_to;
  conv public.conversations;
  perm text;
begin
  if me is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if p_conversation is not null then
    select * into conv from public.conversations c
    where c.id = p_conversation and c.route_id is not null and private.is_member(c.id, me);
    if found then
      perform private.check_rate_limit('send_message', 1000, interval '24 hours');
      return conv.id;
    end if;
    select * into conv from public.conversations where id = p_conversation and (user_a = me or user_b = me);
    if not found then
      raise exception 'conversation not found' using errcode = 'no_data_found';
    end if;
    other := case when conv.user_a = me then conv.user_b else conv.user_a end;
  elsif other is null then
    raise exception 'recipient required' using errcode = 'check_violation';
  end if;

  perm := public.message_permission(other);
  if perm in ('none', 'self') then
    raise exception 'you cannot message this person' using errcode = 'insufficient_privilege';
  elsif perm = 'waiting' then
    raise exception 'message request is waiting for an answer' using errcode = 'P0409';
  end if;
  perform private.check_rate_limit('send_message', 1000, interval '24 hours');

  select * into conv from public.conversations where user_a = least(me, other) and user_b = greatest(me, other);
  if not found then
    perform private.check_rate_limit('new_conversation', 50, interval '24 hours');
    insert into public.conversations (user_a, user_b, status, requested_by)
    values (least(me, other), greatest(me, other), case when perm = 'direct' then 'active' else 'request' end,
            case when perm = 'direct' then null else me end)
    returning * into conv;
    insert into public.conversation_members (conversation_id, user_id) values (conv.id, me), (conv.id, other);
    if conv.status = 'request' then
      perform private.notify(other, 'message_request',
        jsonb_build_object('conversation_id', conv.id, 'username', (select username from public.profiles where id = me)));
    end if;
  elsif conv.status <> 'active' then
    update public.conversations set status = 'active', requested_by = null where id = conv.id;
  end if;
  return conv.id;
end;
$$;

-- Push: a group message goes to every other member.
create or replace function private.push_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.conversations;
  u uuid;
begin
  select * into c from public.conversations where id = new.conversation_id;
  if c.status <> 'active' then
    return new;
  end if;
  if c.route_id is not null then
    for u in select user_id from public.conversation_members where conversation_id = c.id and user_id <> new.sender_id loop
      perform private.queue_push(u, 'message', jsonb_build_object('message_id', new.id, 'conversation_id', new.conversation_id));
    end loop;
    return new;
  end if;
  perform private.queue_push(
    case when c.user_a = new.sender_id then c.user_b else c.user_a end,
    'message',
    jsonb_build_object('message_id', new.id, 'conversation_id', new.conversation_id)
  );
  return new;
end;
$$;

-- Same as 0041, plus `route_id`; a group shows the route title as its name and is listed even before its first message.
drop function public.my_conversations();
create function public.my_conversations()
returns table (
  id uuid, other_id uuid, other_username text, other_name text, other_avatar text,
  status text, is_request boolean, waiting boolean,
  last_body text, last_kind text, last_deleted boolean, last_is_mine boolean, last_message_at timestamptz, unread integer,
  archived boolean, route_id uuid
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, o.id, o.username, coalesce(r.title, o.display_name), o.avatar_path,
         c.status,
         c.status = 'request' and c.requested_by <> auth.uid(),
         c.status in ('request', 'declined') and c.requested_by = auth.uid(),
         lm.body, lm.kind, lm.deleted_at is not null, lm.sender_id = auth.uid(), c.last_message_at,
         (select count(*)::integer from public.messages x
          where x.conversation_id = c.id and x.sender_id <> auth.uid() and x.deleted_at is null
            and x.created_at > coalesce(me.last_read_at, '-infinity') and x.created_at > coalesce(me.cleared_at, '-infinity')),
         me.archived_at is not null and c.last_message_at <= me.archived_at,
         c.route_id
  from public.conversation_members me
  join public.conversations c on c.id = me.conversation_id
  left join public.routes r on r.id = c.route_id
  left join public.profiles o on c.route_id is null and o.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
  left join lateral (
    select m.body, m.kind, m.deleted_at, m.sender_id from public.messages m
    where m.conversation_id = c.id and m.created_at > coalesce(me.cleared_at, '-infinity')
    order by m.created_at desc limit 1
  ) lm on true
  where me.user_id = auth.uid()
    and (lm.kind is not null or c.route_id is not null)
    and (c.status <> 'declined' or c.requested_by = auth.uid())
    and (c.route_id is not null or not private.blocked_between(auth.uid(), o.id))
  order by c.last_message_at desc;
$$;
revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

drop function public.conversation_detail(uuid);
create function public.conversation_detail(p_conversation uuid)
returns table (
  id uuid, other_id uuid, other_username text, other_name text, other_avatar text,
  status text, is_request boolean, waiting boolean, can_send boolean, other_read_at timestamptz, archived boolean, route_id uuid
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, o.id, o.username, coalesce(r.title, o.display_name), o.avatar_path, c.status,
         c.status = 'request' and c.requested_by <> auth.uid(),
         c.status in ('request', 'declined') and c.requested_by = auth.uid(),
         case when c.route_id is not null then true else public.message_permission(o.id) = 'direct' end,
         case when c.route_id is null and mine.show_read_receipts and o.show_read_receipts then om.last_read_at end,
         me.archived_at is not null and c.last_message_at <= me.archived_at,
         c.route_id
  from public.conversations c
  join public.conversation_members me on me.conversation_id = c.id and me.user_id = auth.uid()
  join public.profiles mine on mine.id = auth.uid()
  left join public.routes r on r.id = c.route_id
  left join public.profiles o on c.route_id is null and o.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
  left join public.conversation_members om on om.conversation_id = c.id and om.user_id = o.id
  where c.id = p_conversation;
$$;
revoke all on function public.conversation_detail(uuid) from public, anon;
grant execute on function public.conversation_detail(uuid) to authenticated;

-- Senders' names in a group chat.
create or replace function public.conversation_people(p_conversation uuid)
returns table (user_id uuid, username text, display_name text, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.avatar_path
  from public.conversation_members m join public.profiles p on p.id = m.user_id
  where m.conversation_id = p_conversation and private.is_member(p_conversation, auth.uid());
$$;

-- The group of a route I take part in (null when there is none yet).
create or replace function public.route_conversation(p_route uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id from public.conversations c where c.route_id = p_route and private.is_member(c.id, auth.uid());
$$;

do $$
declare
  f text;
begin
  foreach f in array array['public.conversation_people(uuid)', 'public.route_conversation(uuid)'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;
