-- Gezgin — Phase 5d: reporting people and content + moderation actions (owner decisions 2026-12-03:
-- short reason list; admins can hide, warn, restrict for a time, or suspend).
-- A report keeps a snapshot of the reported content, so admins see only that post / comment / message,
-- never the rest of a private chat. The reported person never sees who reported them.
-- Restriction / suspension is enforced in the database (triggers on posts, comments, messages).

create type public.content_report_reason as enum ('spam', 'inappropriate', 'harassment', 'other');

alter type public.notification_type add value if not exists 'admin_new_content_report';
alter type public.notification_type add value if not exists 'account_warning';
alter type public.notification_type add value if not exists 'account_restricted';
alter type public.notification_type add value if not exists 'account_suspended';
alter type public.notification_type add value if not exists 'account_reinstated';

-- Not user-editable (no grant): only admin RPCs below change them.
alter table public.profiles
  add column restricted_until timestamptz,
  add column suspended_at timestamptz;

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  target_kind text not null check (target_kind in ('user', 'post', 'comment', 'message')),
  target_id uuid not null,
  target_user_id uuid references public.profiles (id) on delete cascade,
  reason public.content_report_reason not null,
  details text check (details is null or char_length(details) <= 500),
  snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  action text check (action is null or action in ('dismiss', 'hide', 'warn', 'restrict', 'suspend')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 500),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reporter_id, target_kind, target_id)
);
create index content_reports_status_idx on public.content_reports (status, created_at desc);
create index content_reports_target_user_idx on public.content_reports (target_user_id);

alter table public.content_reports enable row level security;
revoke all on public.content_reports from anon, authenticated;

---------------------------------------------------------------------------
-- Enforcement
---------------------------------------------------------------------------
create or replace function private.is_blocked_from_writing(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user and (suspended_at is not null or (restricted_until is not null and restricted_until > now()))
  );
$$;

create or replace function private.check_can_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- posts / comments have author_id, messages have sender_id.
  who uuid := coalesce(to_jsonb(new) ->> 'author_id', to_jsonb(new) ->> 'sender_id')::uuid;
begin
  if private.is_blocked_from_writing(who) then
    raise exception 'account is restricted' using errcode = 'P0403';
  end if;
  return new;
end;
$$;
create trigger posts_check_can_write before insert on public.posts for each row execute function private.check_can_write();
create trigger post_comments_check_can_write before insert on public.post_comments for each row execute function private.check_can_write();
create trigger messages_check_can_write before insert on public.messages for each row execute function private.check_can_write();

-- My own status (the app shows a banner when restricted or suspended).
create or replace function public.my_account_status()
returns table (restricted_until timestamptz, suspended boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select case when p.restricted_until > now() then p.restricted_until end, p.suspended_at is not null
  from public.profiles p where p.id = auth.uid();
$$;

---------------------------------------------------------------------------
-- Reporting
---------------------------------------------------------------------------
create or replace function public.report_content(p_kind text, p_id uuid, p_reason public.content_report_reason, p_details text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  owner uuid;
  snap jsonb;
  d text := nullif(btrim(coalesce(p_details, '')), '');
begin
  if me is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if p_reason = 'other' and (d is null or char_length(d) < 10) then
    raise exception 'details required' using errcode = 'check_violation';
  end if;

  if p_kind = 'user' then
    select id, jsonb_build_object('username', username, 'display_name', display_name, 'bio', bio) into owner, snap
    from public.profiles where id = p_id and deleted_at is null;
  elsif p_kind = 'post' then
    select author_id, jsonb_build_object('title', title, 'body', body) into owner, snap
    from public.posts where id = p_id and private.can_see_post(p_id, me);
  elsif p_kind = 'comment' then
    select c.author_id, jsonb_build_object('body', c.body, 'post_id', c.post_id) into owner, snap
    from public.post_comments c where c.id = p_id and private.can_see_post(c.post_id, me);
  elsif p_kind = 'message' then
    -- Only a message someone else sent me, in a chat I am in; only that message is kept.
    select m.sender_id, jsonb_build_object('kind', m.kind, 'body', m.body, 'photo_path', m.photo_path, 'location_label', m.location_label)
    into owner, snap
    from public.messages m where m.id = p_id and m.sender_id <> me and private.can_read_message(m.conversation_id, m.created_at);
  else
    raise exception 'unknown kind' using errcode = 'check_violation';
  end if;
  if owner is null then
    raise exception 'not found' using errcode = 'no_data_found';
  end if;
  if owner = me then
    raise exception 'cannot report yourself' using errcode = 'check_violation';
  end if;
  perform private.check_rate_limit('report_content', 20, interval '24 hours');

  insert into public.content_reports (reporter_id, target_kind, target_id, target_user_id, reason, details, snapshot)
  values (me, p_kind, p_id, owner, p_reason, d, snap)
  on conflict (reporter_id, target_kind, target_id) do update
    set reason = excluded.reason, details = excluded.details, status = 'open', created_at = now();
  perform private.notify_admins('admin_new_content_report', jsonb_build_object('kind', p_kind));
end;
$$;

---------------------------------------------------------------------------
-- Admin
---------------------------------------------------------------------------
create or replace function public.admin_content_reports(p_status text default 'open')
returns table (
  id uuid, target_kind text, target_id uuid, target_user_id uuid, target_username text, target_name text,
  reporter_username text, reason public.content_report_reason, details text, snapshot jsonb, status text, action text,
  admin_note text, created_at timestamptz, resolved_at timestamptz, open_reports_on_user integer,
  target_restricted_until timestamptz, target_suspended boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  return query
  select r.id, r.target_kind, r.target_id, r.target_user_id, t.username, t.display_name, rp.username, r.reason, r.details,
         r.snapshot, r.status, r.action, r.admin_note, r.created_at, r.resolved_at,
         (select count(*)::integer from public.content_reports o where o.target_user_id = r.target_user_id and o.status = 'open'),
         case when t.restricted_until > now() then t.restricted_until end, t.suspended_at is not null
  from public.content_reports r
  left join public.profiles t on t.id = r.target_user_id
  left join public.profiles rp on rp.id = r.reporter_id
  where p_status = 'all' or r.status = p_status
  order by r.created_at desc
  limit 200;
end;
$$;

-- action: dismiss | hide | warn | restrict (p_days 1/7/30) | suspend
create or replace function public.admin_resolve_report(p_id uuid, p_action text, p_days integer default null, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.content_reports;
  note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  select * into r from public.content_reports where id = p_id;
  if not found then
    raise exception 'report not found' using errcode = 'no_data_found';
  end if;

  if p_action = 'hide' then
    if r.target_kind = 'post' then
      update public.posts set status = 'hidden' where id = r.target_id;
    elsif r.target_kind = 'comment' then
      delete from public.post_comments where id = r.target_id;
    elsif r.target_kind = 'message' then
      update public.messages set deleted_at = now(), body = '', photo_path = null, lng = null, lat = null, place_id = null, location_label = null
      where id = r.target_id;
    else
      raise exception 'a person cannot be hidden; use warn, restrict or suspend' using errcode = 'check_violation';
    end if;
  elsif p_action = 'warn' then
    perform private.notify(r.target_user_id, 'account_warning', jsonb_build_object('feedback', coalesce(note, '')));
  elsif p_action = 'restrict' then
    if p_days not in (1, 7, 30) then
      raise exception 'restrict for 1, 7 or 30 days' using errcode = 'check_violation';
    end if;
    update public.profiles set restricted_until = now() + make_interval(days => p_days) where id = r.target_user_id;
    perform private.notify(r.target_user_id, 'account_restricted', jsonb_build_object('name', p_days::text, 'feedback', coalesce(note, '')));
  elsif p_action = 'suspend' then
    update public.profiles set suspended_at = now() where id = r.target_user_id;
    perform private.notify(r.target_user_id, 'account_suspended', jsonb_build_object('feedback', coalesce(note, '')));
  elsif p_action <> 'dismiss' then
    raise exception 'unknown action' using errcode = 'check_violation';
  end if;

  update public.content_reports
  set status = case when p_action = 'dismiss' then 'dismissed' else 'resolved' end, action = p_action, admin_note = note,
      resolved_by = auth.uid(), resolved_at = now()
  where id = p_id;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, reason_code, note, metadata)
  values (auth.uid(), 'content_report', p_id::text, p_action, r.reason::text, note,
          jsonb_build_object('target_kind', r.target_kind, 'target_id', r.target_id, 'target_user_id', r.target_user_id, 'days', p_days));
end;
$$;

-- Lift a restriction or suspension.
create or replace function public.admin_reinstate_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  update public.profiles set restricted_until = null, suspended_at = null where id = p_user;
  perform private.notify(p_user, 'account_reinstated', '{}'::jsonb);
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action) values (auth.uid(), 'profile', p_user::text, 'reinstate');
end;
$$;

-- Signed URL for a reported message photo (admins only; message photos are otherwise members-only).
create or replace function private.can_read_message_object_admin(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role('admin') and exists (
    select 1 from public.content_reports r where r.target_kind = 'message' and r.snapshot ->> 'photo_path' = object_name
  );
$$;
grant execute on function private.can_read_message_object_admin(text) to authenticated;
create policy message_photos_read_reported on storage.objects for select to authenticated
using (bucket_id = 'message-photos' and private.can_read_message_object_admin(name));

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.my_account_status()',
    'public.report_content(text, uuid, public.content_report_reason, text)',
    'public.admin_content_reports(text)',
    'public.admin_resolve_report(uuid, text, integer, text)',
    'public.admin_reinstate_user(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
