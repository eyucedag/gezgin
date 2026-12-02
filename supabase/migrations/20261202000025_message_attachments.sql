-- Gezgin — Phase 5b: photo and location messages (owner decision 2026-12-02: text + photo + location).
-- Photos live in a private bucket under the sender's folder (the first message of a new chat has no
-- conversation yet); only the two members can read them. Location = a point (current position or picked on
-- the map) or a Gezgin place (then its public point is stored, so an approximate place never leaks).
-- Only widens the kind check (no data removed).

alter table public.messages drop constraint messages_kind_check;
alter table public.messages
  add constraint messages_kind_check check (kind in ('text', 'photo', 'location')),
  add column photo_path text,
  add column photo_width integer check (photo_width is null or photo_width between 1 and 10000),
  add column photo_height integer check (photo_height is null or photo_height between 1 and 10000),
  add column lng double precision check (lng is null or lng between -180 and 180),
  add column lat double precision check (lat is null or lat between -90 and 90),
  add column place_id uuid references public.places (id) on delete set null,
  add column location_label text check (location_label is null or char_length(location_label) <= 120),
  add constraint messages_photo_path_owner check (photo_path is null or photo_path like (sender_id::text || '/%'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('message-photos', 'message-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.can_read_message_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.messages m
    where m.photo_path = object_name and private.can_read_message(m.conversation_id, m.created_at)
  );
$$;
revoke all on function private.can_read_message_object(text) from public, anon;
grant execute on function private.can_read_message_object(text) to authenticated;

create policy message_photos_insert_own on storage.objects for insert to authenticated
with check (bucket_id = 'message-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy message_photos_delete_own on storage.objects for delete to authenticated
using (bucket_id = 'message-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy message_photos_read on storage.objects for select to authenticated
using (bucket_id = 'message-photos' and (
  (storage.foldername(name))[1] = (select auth.uid())::text or private.can_read_message_object(name)
));

---------------------------------------------------------------------------
-- Shared send path: permission, request rule, rate limits, creating the conversation.
---------------------------------------------------------------------------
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
revoke all on function private.conversation_for_send(uuid, uuid) from public, anon, authenticated;

create or replace function private.after_send(p_conversation uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.conversations set last_message_at = now() where id = p_conversation;
  update public.conversation_members set last_read_at = now() where conversation_id = p_conversation and user_id = auth.uid();
$$;
revoke all on function private.after_send(uuid) from public, anon, authenticated;

-- Text (same signature as 0024, now on the shared path).
create or replace function public.send_message(p_id uuid, p_body text, p_conversation uuid default null, p_to uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv uuid;
  body text := btrim(coalesce(p_body, ''));
begin
  if char_length(body) not between 1 and 4000 then
    raise exception 'message must be 1–4000 characters' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.messages where id = p_id) then
    return (select conversation_id from public.messages where id = p_id and sender_id = auth.uid());
  end if;
  conv := private.conversation_for_send(p_conversation, p_to);
  insert into public.messages (id, conversation_id, sender_id, body) values (p_id, conv, auth.uid(), body);
  perform private.after_send(conv);
  return conv;
end;
$$;

-- Photo: upload to message-photos/<my id>/<message id>.jpg first, then call this.
create or replace function public.send_photo_message(
  p_id uuid, p_photo_path text, p_width integer, p_height integer, p_caption text default '', p_conversation uuid default null, p_to uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv uuid;
  caption text := btrim(coalesce(p_caption, ''));
begin
  if char_length(caption) > 4000 then
    raise exception 'caption too long' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.messages where id = p_id) then
    return (select conversation_id from public.messages where id = p_id and sender_id = auth.uid());
  end if;
  if p_photo_path is null or p_photo_path not like (auth.uid()::text || '/%')
     or not exists (select 1 from storage.objects o where o.bucket_id = 'message-photos' and o.name = p_photo_path) then
    raise exception 'photo not uploaded' using errcode = 'check_violation';
  end if;
  conv := private.conversation_for_send(p_conversation, p_to);
  insert into public.messages (id, conversation_id, sender_id, kind, body, photo_path, photo_width, photo_height)
  values (p_id, conv, auth.uid(), 'photo', caption, p_photo_path, p_width, p_height);
  perform private.after_send(conv);
  return conv;
end;
$$;

-- Location: a point, or a Gezgin place (resolved to its public point and name on the server).
create or replace function public.send_location_message(
  p_id uuid, p_lng double precision default null, p_lat double precision default null, p_place uuid default null,
  p_conversation uuid default null, p_to uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv uuid;
  x double precision := p_lng;
  y double precision := p_lat;
  label text;
begin
  if exists (select 1 from public.messages where id = p_id) then
    return (select conversation_id from public.messages where id = p_id and sender_id = auth.uid());
  end if;
  if p_place is not null then
    select p.name, extensions.st_x(private.public_point(p)), extensions.st_y(private.public_point(p)) into label, x, y
    from public.places p where p.id = p_place and p.status = 'published' and p.sensitivity <> 'restricted';
    if not found then
      raise exception 'place not found' using errcode = 'no_data_found';
    end if;
  elsif x is null or y is null or x not between -180 and 180 or y not between -90 and 90 then
    raise exception 'location required' using errcode = 'check_violation';
  end if;
  conv := private.conversation_for_send(p_conversation, p_to);
  insert into public.messages (id, conversation_id, sender_id, kind, lng, lat, place_id, location_label)
  values (p_id, conv, auth.uid(), 'location', x, y, p_place, label);
  perform private.after_send(conv);
  return conv;
end;
$$;

-- Delete for everyone also drops the photo reference and the location (the app removes the file).
create or replace function public.delete_message(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.messages
  set deleted_at = now(), body = '', photo_path = null, photo_width = null, photo_height = null,
      lng = null, lat = null, place_id = null, location_label = null
  where id = p_id and sender_id = auth.uid() and deleted_at is null;
  if not found then
    raise exception 'message not found' using errcode = 'no_data_found';
  end if;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.send_photo_message(uuid, text, integer, integer, text, uuid, uuid)',
    'public.send_location_message(uuid, double precision, double precision, uuid, uuid, uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
