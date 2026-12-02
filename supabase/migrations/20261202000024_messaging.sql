-- Gezgin — Phase 5a: one-to-one messaging (owner decisions 2026-12-02).
-- Mutual followers write directly; anyone else's first message becomes a request ("İstekler") unless the
-- recipient turned requests off (`messaging_policy = 'nobody'`). Until a request is accepted the sender can
-- send only that one message; a declined request stays "waiting" for the sender (the decline is not revealed).
-- Read receipts ("Görüldü") are shown only between two people who both keep them on.
-- Messages are read directly (RLS: members only, after "delete chat for me"); every write goes through RPCs.

alter type public.notification_type add value if not exists 'message_request';

alter table public.profiles add column show_read_receipts boolean not null default true;
grant update (show_read_receipts) on public.profiles to authenticated;

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('active', 'request', 'declined')),
  requested_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  -- Bumped when someone with read receipts on reads the chat, so the other side can refresh "Görüldü".
  read_tick timestamptz,
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index conversations_b_idx on public.conversations (user_b);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz,
  cleared_at timestamptz,
  primary key (conversation_id, user_id)
);
create index conversation_members_user_idx on public.conversation_members (user_id);

create table public.messages (
  id uuid primary key,  -- generated on the device, so a retried send never duplicates
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  kind text not null default 'text' check (kind in ('text')),
  body text not null default '' check (char_length(body) <= 4000),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at desc);

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
revoke all on public.conversations, public.conversation_members, public.messages from anon, authenticated;
grant select on public.conversations, public.messages to authenticated;

create or replace function private.is_member(p_conversation uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.conversation_members m where m.conversation_id = p_conversation and m.user_id = p_user);
$$;
revoke all on function private.is_member(uuid, uuid) from public, anon;
grant execute on function private.is_member(uuid, uuid) to authenticated;

-- Members read the conversation row (status) and the messages after their own "delete chat".
create policy conversations_members on public.conversations for select to authenticated
using (user_a = (select auth.uid()) or user_b = (select auth.uid()));
-- conversation_members itself is not readable, so the check runs as definer.
create or replace function private.can_read_message(p_conversation uuid, p_created_at timestamptz)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members m
    where m.conversation_id = p_conversation and m.user_id = auth.uid() and (m.cleared_at is null or p_created_at > m.cleared_at)
  );
$$;
revoke all on function private.can_read_message(uuid, timestamptz) from public, anon;
grant execute on function private.can_read_message(uuid, timestamptz) to authenticated;
create policy messages_members on public.messages for select to authenticated
using (private.can_read_message(conversation_id, created_at));

-- Realtime (hosted Supabase only; the local test database has no such publication).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages, public.conversations;
  end if;
end;
$$;

---------------------------------------------------------------------------
-- Permission: what happens if `auth.uid()` writes to `p_user`?
-- 'direct' (mutual followers or already active), 'request', 'waiting' (my request is pending), 'none', 'self'
---------------------------------------------------------------------------
create or replace function public.message_permission(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with c as (
    select * from public.conversations
    where user_a = least(auth.uid(), p_user) and user_b = greatest(auth.uid(), p_user)
  )
  select case
    when auth.uid() is null or p_user is null then 'none'
    when p_user = auth.uid() then 'self'
    when not exists (select 1 from public.profiles p where p.id = p_user and p.deleted_at is null) then 'none'
    when private.blocked_between(auth.uid(), p_user) then 'none'
    when private.is_mutual(auth.uid(), p_user) then 'direct'
    when exists (select 1 from c where status = 'active') then 'direct'
    when exists (select 1 from c where status in ('request', 'declined') and requested_by = auth.uid()) then 'waiting'
    when exists (select 1 from c where status = 'request' and requested_by = p_user) then 'direct'  -- replying accepts
    when (select messaging_policy from public.profiles where id = p_user) = 'everyone' then 'request'
    else 'none'
  end;
$$;

---------------------------------------------------------------------------
-- Send. Pass the conversation, or (first message) the other person.
---------------------------------------------------------------------------
create or replace function public.send_message(p_id uuid, p_body text, p_conversation uuid default null, p_to uuid default null)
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
  body text := btrim(coalesce(p_body, ''));
begin
  if me is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if char_length(body) not between 1 and 4000 then
    raise exception 'message must be 1–4000 characters' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.messages where id = p_id) then
    -- Retried send: already stored (only the sender can hit this with the same id).
    return (select conversation_id from public.messages where id = p_id and sender_id = me);
  end if;
  if p_conversation is not null then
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
    -- Mutual followers now, or the recipient replying to a request: the conversation becomes active.
    update public.conversations set status = 'active', requested_by = null where id = conv.id;
  end if;

  insert into public.messages (id, conversation_id, sender_id, body) values (p_id, conv.id, me, body);
  update public.conversations set last_message_at = now() where id = conv.id;
  -- Sending means I have read everything before it.
  update public.conversation_members set last_read_at = now() where conversation_id = conv.id and user_id = me;
  return conv.id;
end;
$$;

create or replace function public.respond_message_request(p_conversation uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
  set status = case when p_accept then 'active' else 'declined' end,
      requested_by = case when p_accept then null else requested_by end
  where id = p_conversation and status = 'request' and requested_by <> auth.uid() and (user_a = auth.uid() or user_b = auth.uid());
  if not found then
    raise exception 'request not found' using errcode = 'no_data_found';
  end if;
end;
$$;

create or replace function public.mark_conversation_read(p_conversation uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversation_members set last_read_at = now() where conversation_id = p_conversation and user_id = auth.uid();
  if found and (select show_read_receipts from public.profiles where id = auth.uid()) then
    update public.conversations set read_tick = now() where id = p_conversation;
  end if;
end;
$$;

-- Deletes my own message for everyone (the text is removed; "Mesaj silindi" is shown).
create or replace function public.delete_message(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.messages set deleted_at = now(), body = '' where id = p_id and sender_id = auth.uid() and deleted_at is null;
  if not found then
    raise exception 'message not found' using errcode = 'no_data_found';
  end if;
end;
$$;

-- "Delete chat" for me only: earlier messages disappear for me; the chat comes back with a new message.
create or replace function public.clear_conversation(p_conversation uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversation_members set cleared_at = now(), last_read_at = now()
  where conversation_id = p_conversation and user_id = auth.uid();
  if not found then
    raise exception 'conversation not found' using errcode = 'no_data_found';
  end if;
end;
$$;

---------------------------------------------------------------------------
-- Readers
---------------------------------------------------------------------------
-- My conversations (requests to me listed separately by `is_request`); blocked people are left out.
create or replace function public.my_conversations()
returns table (
  id uuid, other_id uuid, other_username text, other_name text, other_avatar text,
  status text, is_request boolean, waiting boolean,
  last_body text, last_kind text, last_deleted boolean, last_is_mine boolean, last_message_at timestamptz, unread integer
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
            and x.created_at > coalesce(me.last_read_at, '-infinity') and x.created_at > coalesce(me.cleared_at, '-infinity'))
  from public.conversation_members me
  join public.conversations c on c.id = me.conversation_id
  join public.profiles o on o.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
  left join lateral (
    select m.body, m.kind, m.deleted_at, m.sender_id from public.messages m
    where m.conversation_id = c.id and m.created_at > coalesce(me.cleared_at, '-infinity')
    order by m.created_at desc limit 1
  ) lm on true
  where me.user_id = auth.uid() and lm.kind is not null
    and (c.status <> 'declined' or c.requested_by = auth.uid())  -- a declined request disappears for the one who declined
    and not private.blocked_between(auth.uid(), o.id)
  order by c.last_message_at desc;
$$;

-- One conversation for the chat screen: the other person, status, and "seen up to" (only when both allow it).
create or replace function public.conversation_detail(p_conversation uuid)
returns table (
  id uuid, other_id uuid, other_username text, other_name text, other_avatar text,
  status text, is_request boolean, waiting boolean, can_send boolean, other_read_at timestamptz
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
         case when mine.show_read_receipts and o.show_read_receipts then om.last_read_at end
  from public.conversations c
  join public.profiles o on o.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
  join public.profiles mine on mine.id = auth.uid()
  left join public.conversation_members om on om.conversation_id = c.id and om.user_id = o.id
  where c.id = p_conversation and (c.user_a = auth.uid() or c.user_b = auth.uid());
$$;

-- The existing conversation with someone (to open it from a profile), or null.
create or replace function public.conversation_with(p_user uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.conversations where user_a = least(auth.uid(), p_user) and user_b = greatest(auth.uid(), p_user);
$$;

-- Badge on the Messages tab: unread messages in active chats + open requests to me.
create or replace function public.unread_message_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(unread), 0)::integer from public.my_conversations() where status = 'active' or is_request;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.message_permission(uuid)',
    'public.send_message(uuid, text, uuid, uuid)',
    'public.respond_message_request(uuid, boolean)',
    'public.mark_conversation_read(uuid)',
    'public.delete_message(uuid)',
    'public.clear_conversation(uuid)',
    'public.my_conversations()',
    'public.conversation_detail(uuid)',
    'public.conversation_with(uuid)',
    'public.unread_message_count()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
