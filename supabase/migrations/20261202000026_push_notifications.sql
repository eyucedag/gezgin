-- Gezgin — Phase 5c: phone (push) notifications (owner decisions 2026-12-02: iPhone first, message text shown
-- unless the user hides it, permission asked from a card in Messages and from Settings).
-- Flow: a notification row or a chat message → `push_outbox` row → pg_net calls the `push` Edge Function
-- (shared secret from Vault) → the function checks preferences, writes the Turkish text and sends via Expo Push.
-- The URL and the secret live in Vault (`push_function_url`, `push_webhook_secret`), never in this file.

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions;
  end if;
end;
$$;

-- Missing key = on. Categories: messages, follows, comments, places, location, admin.
alter table public.profiles
  add column push_prefs jsonb not null default '{}'::jsonb check (jsonb_typeof(push_prefs) = 'object'),
  add column push_show_preview boolean not null default true;
grant update (push_prefs, push_show_preview) on public.profiles to authenticated;

create table public.push_tokens (
  token text primary key check (char_length(token) between 10 and 300),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);

create table public.push_outbox (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,                 -- a notification type, or 'message'
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  attempts smallint not null default 0,
  last_error text
);
create index push_outbox_pending_idx on public.push_outbox (created_at) where sent_at is null;

alter table public.push_tokens enable row level security;
alter table public.push_outbox enable row level security;
revoke all on public.push_tokens, public.push_outbox from anon, authenticated;

-- A device belongs to one account at a time (signing in with another account moves it).
create or replace function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  insert into public.push_tokens (token, user_id, platform) values (p_token, auth.uid(), p_platform)
  on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end;
$$;

create or replace function public.unregister_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;

-- Whether this account has a phone registered (Settings shows "on" / "off").
create or replace function public.my_push_status()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.push_tokens where user_id = auth.uid());
$$;

---------------------------------------------------------------------------
-- Queue + dispatch
---------------------------------------------------------------------------
create or replace function private.queue_push(p_user uuid, p_kind text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id bigint;
  url text;
  secret text;
begin
  -- Nothing to do without a registered phone.
  if not exists (select 1 from public.push_tokens where user_id = p_user) then
    return;
  end if;
  insert into public.push_outbox (user_id, kind, data) values (p_user, p_kind, coalesce(p_data, '{}'::jsonb)) returning id into new_id;
  if to_regproc('net.http_post') is null then
    return;  -- local test database: no pg_net
  end if;
  select decrypted_secret into url from vault.decrypted_secrets where name = 'push_function_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'push_webhook_secret';
  if url is null or secret is null then
    return;
  end if;
  -- Asynchronous: pg_net sends after the transaction commits; a failure never blocks the user's action.
  execute 'select net.http_post(url := $1, body := $2, headers := $3)'
  using url, jsonb_build_object('id', new_id), jsonb_build_object('content-type', 'application/json', 'x-push-secret', secret);
end;
$$;
revoke all on function private.queue_push(uuid, text, jsonb) from public, anon, authenticated;

create or replace function private.push_on_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.queue_push(new.user_id, new.type::text, new.data || jsonb_build_object('notification_id', new.id));
  return new;
end;
$$;
create trigger notifications_push after insert on public.notifications
for each row execute function private.push_on_notification();

-- New chat message → the other member (requests already send a "message_request" notification).
create or replace function private.push_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.conversations;
begin
  select * into c from public.conversations where id = new.conversation_id;
  if c.status <> 'active' then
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
create trigger messages_push after insert on public.messages
for each row execute function private.push_on_message();

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.register_push_token(text, text)',
    'public.unregister_push_token(text)',
    'public.my_push_status()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
