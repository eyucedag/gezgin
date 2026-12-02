-- Gezgin — Part B3: short videos (owner decision 2026-12-01: ≤ 30 s, ≤ 25 MB, published only after admin approval).
-- A post carries photos OR one video. A post with a video starts as 'pending' (visible to its author and admins),
-- an admin approves (→ published) or rejects with a reason (→ rejected). Videos live in their own private bucket.

alter type public.notification_type add value if not exists 'admin_new_video';
alter type public.notification_type add value if not exists 'video_approved';
alter type public.notification_type add value if not exists 'video_rejected';

alter table public.posts drop constraint posts_status_check;
alter table public.posts add constraint posts_status_check check (status in ('published', 'hidden', 'pending', 'rejected'));
alter table public.posts add column reject_reason text check (reject_reason is null or char_length(reject_reason) <= 500);

alter table public.post_media drop constraint post_media_kind_check;
alter table public.post_media add constraint post_media_kind_check check (kind in ('photo', 'video'));
alter table public.post_media alter column thumb_path drop not null;
alter table public.post_media add column duration_ms integer check (duration_ms is null or duration_ms between 1 and 30500);
alter table public.post_media add column size_bytes integer check (size_bytes is null or size_bytes between 1 and 26214400);
alter table public.post_media add constraint post_media_kind_fields check (
  (kind = 'photo' and thumb_path is not null) or (kind = 'video' and duration_ms is not null and size_bytes is not null)
);
alter table public.post_media drop constraint post_media_paths_owner;
alter table public.post_media add constraint post_media_paths_owner check (
  storage_path like (owner_id::text || '/%') and (thumb_path is null or thumb_path like (owner_id::text || '/%'))
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-videos', 'post-videos', false, 26214400, array['video/mp4', 'video/quicktime'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy post_videos_insert_own on storage.objects for insert to authenticated
with check (bucket_id = 'post-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy post_videos_delete_own on storage.objects for delete to authenticated
using (bucket_id = 'post-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Own folder, admins (to review), or anyone who may see the (published) post.
create policy post_videos_read on storage.objects for select to authenticated
using (bucket_id = 'post-videos' and (
  (storage.foldername(name))[1] = (select auth.uid())::text
  or (select private.has_role('admin'))
  or private.can_read_post_object(name)
));

-- Others only see published posts; author and admins also see pending / rejected / hidden ones.
create or replace function private.can_see_post(p_post uuid, viewer uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.posts p
    where p.id = p_post
      and (p.status = 'published' or p.author_id = viewer or (select private.has_role('admin')))
      and private.can_see_profile(p.author_id, viewer)
  );
$$;

-- One share box, now with an optional video: {storage_path, width, height, duration_ms, size_bytes}.
drop function if exists public.create_post(text, text, jsonb);
create or replace function public.create_post(p_body text, p_title text default null, p_photos jsonb default '[]'::jsonb, p_video jsonb default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  ph jsonb;
  i integer := 0;
  photos jsonb := coalesce(p_photos, '[]'::jsonb);
  me_name text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(photos) <> 'array' or jsonb_array_length(photos) > 5 then
    raise exception 'at most 5 photos' using errcode = 'check_violation';
  end if;
  if p_video is not null and jsonb_array_length(photos) > 0 then
    raise exception 'a post has photos or one video, not both' using errcode = 'check_violation';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) = 0 and jsonb_array_length(photos) = 0 and p_video is null then
    raise exception 'empty post' using errcode = 'check_violation';
  end if;
  perform private.check_rate_limit('create_post', 30, interval '24 hours');
  if p_video is not null then
    perform private.check_rate_limit('post_video', 5, interval '24 hours');
  end if;
  insert into public.posts (author_id, title, body, status)
  values (auth.uid(), nullif(btrim(coalesce(p_title, '')), ''), btrim(coalesce(p_body, '')),
          case when p_video is null then 'published' else 'pending' end)
  returning id into new_id;
  for ph in select * from jsonb_array_elements(photos) loop
    insert into public.post_media (post_id, owner_id, storage_path, thumb_path, width, height, sort)
    values (new_id, auth.uid(), ph ->> 'storage_path', ph ->> 'thumb_path', (ph ->> 'width')::integer, (ph ->> 'height')::integer, i);
    i := i + 1;
  end loop;
  if p_video is not null then
    insert into public.post_media (post_id, owner_id, kind, storage_path, width, height, duration_ms, size_bytes)
    values (new_id, auth.uid(), 'video', p_video ->> 'storage_path', (p_video ->> 'width')::integer, (p_video ->> 'height')::integer,
            (p_video ->> 'duration_ms')::integer, (p_video ->> 'size_bytes')::integer);
    select username into me_name from public.profiles where id = auth.uid();
    perform private.notify_admins('admin_new_video', jsonb_build_object('post_id', new_id, 'username', me_name));
  end if;
  return new_id;
end;
$$;

create or replace function public.admin_review_video_post(p_post uuid, p_approve boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.posts;
begin
  if not private.has_role('admin') then
    raise exception 'only admins' using errcode = 'insufficient_privilege';
  end if;
  select * into p from public.posts where id = p_post for update;
  if not found or p.status <> 'pending' then
    raise exception 'post is not awaiting review' using errcode = 'check_violation';
  end if;
  if not p_approve and char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'a reason is required to reject' using errcode = 'check_violation';
  end if;
  update public.posts set status = case when p_approve then 'published' else 'rejected' end,
                          reject_reason = case when p_approve then null else btrim(p_reason) end
  where id = p.id;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status, note)
  values (auth.uid(), 'post', p.id::text, case when p_approve then 'approve_video' else 'reject_video' end, 'pending',
          case when p_approve then 'published' else 'rejected' end, nullif(btrim(coalesce(p_reason, '')), ''));
  perform private.notify(p.author_id, (case when p_approve then 'video_approved' else 'video_rejected' end)::public.notification_type,
    jsonb_build_object('post_id', p.id, 'feedback', case when p_approve then null else btrim(p_reason) end));
end;
$$;

-- Storage use per bucket (MB) so the owner can watch the free-tier quota (1 GB).
create or replace function public.admin_storage_usage()
returns table (bucket text, objects integer, megabytes numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, count(*)::integer, round(coalesce(sum((o.metadata ->> 'size')::bigint), 0) / 1048576.0, 1)
  from storage.objects o
  where (select private.has_role('admin'))
  group by o.bucket_id
  order by 3 desc;
$$;

-- Post rows gain media kind / duration and, for the author only, the rejection reason.
-- Return types change, so the readers are dropped and recreated.
drop function if exists public.profile_posts(uuid, timestamptz, integer);
drop function if exists public.post_detail(uuid);
drop function if exists private.post_rows(uuid[]);

create function private.post_rows(p_ids uuid[])
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean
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
         p.author_id = auth.uid()
  from public.posts p join public.profiles a on a.id = p.author_id
  where p.id = any (p_ids) and private.can_see_post(p.id, auth.uid());
$$;
revoke all on function private.post_rows(uuid[]) from public, anon, authenticated;

create function public.profile_posts(p_user uuid, p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean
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
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from private.post_rows(array[p_post]);
$$;

-- Admin queue of posts with a video waiting for review (oldest first).
create function public.admin_pending_video_posts()
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, reject_reason text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean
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

-- delete_post / delete_post_photo also return video paths; the client removes files from the right bucket by kind.
create or replace function public.delete_post(p_post uuid)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  paths text[];
begin
  select coalesce(array_agg(x), '{}') into paths
  from public.post_media m, unnest(array[m.storage_path, m.thumb_path]) x
  where m.post_id = p_post and m.owner_id = auth.uid() and x is not null;
  delete from public.posts where id = p_post and author_id = auth.uid();
  if not found then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  return paths;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.create_post(text, text, jsonb, jsonb)',
    'public.admin_review_video_post(uuid, boolean, text)',
    'public.profile_posts(uuid, timestamptz, integer)',
    'public.post_detail(uuid)',
    'public.admin_pending_video_posts()',
    'public.admin_storage_usage()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
