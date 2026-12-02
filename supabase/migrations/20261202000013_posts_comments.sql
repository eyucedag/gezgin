-- Gezgin — Part B2: one share box (text, photos, blog), comments, profile tabs.
-- Posts follow the author's profile privacy (private → accepted followers only) and blocks.
-- Photos live in a private bucket; clients get short-lived signed URLs only for posts they may see.

alter type public.notification_type add value if not exists 'new_comment';

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text check (title is null or char_length(btrim(title)) between 3 and 140),
  body text not null default '' check (char_length(body) <= 20000),
  status text not null default 'published' check (status in ('published', 'hidden')),
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  -- a short post (no title) stays short; blogs (with title) may be long
  constraint posts_short_body check (title is not null or char_length(body) <= 2000)
);
create index posts_author_idx on public.posts (author_id, created_at desc);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'photo' check (kind in ('photo')),
  storage_path text not null unique check (char_length(storage_path) <= 300),
  thumb_path text not null unique check (char_length(thumb_path) <= 300),
  width integer not null check (width between 1 and 4096),
  height integer not null check (height between 1 and 4096),
  sort smallint not null default 0,
  created_at timestamptz not null default now(),
  constraint post_media_paths_owner check (storage_path like (owner_id::text || '/%') and thumb_path like (owner_id::text || '/%'))
);
create index post_media_post_idx on public.post_media (post_id, sort);

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  edited_at timestamptz,
  created_at timestamptz not null default now()
);
create index post_comments_post_idx on public.post_comments (post_id, created_at);

alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.post_comments enable row level security;
-- No direct table access: everything goes through the RPCs below.
revoke all on public.posts, public.post_media, public.post_comments from anon, authenticated;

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

-- Private bucket for post photos (uploads go to the user's own folder first, the RPC then attaches them).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-media', 'post-media', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.can_read_post_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.post_media m
    where (m.storage_path = object_name or m.thumb_path = object_name) and private.can_see_post(m.post_id, auth.uid())
  );
$$;
grant execute on function private.can_read_post_object(text) to authenticated;

create policy post_media_insert_own on storage.objects for insert to authenticated
with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy post_media_delete_own on storage.objects for delete to authenticated
using (bucket_id = 'post-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy post_media_read on storage.objects for select to authenticated
using (bucket_id = 'post-media' and (
  (storage.foldername(name))[1] = (select auth.uid())::text or private.can_read_post_object(name)
));

---------------------------------------------------------------------------
-- Writing
---------------------------------------------------------------------------
-- One share box: text, optional title (= blog), 0–5 photos [{storage_path, thumb_path, width, height}].
create or replace function public.create_post(p_body text, p_title text default null, p_photos jsonb default '[]'::jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  ph jsonb;
  i integer := 0;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(coalesce(p_photos, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_photos, '[]'::jsonb)) > 5 then
    raise exception 'at most 5 photos' using errcode = 'check_violation';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) = 0 and jsonb_array_length(coalesce(p_photos, '[]'::jsonb)) = 0 then
    raise exception 'empty post' using errcode = 'check_violation';
  end if;
  perform private.check_rate_limit('create_post', 30, interval '24 hours');
  insert into public.posts (author_id, title, body) values (auth.uid(), nullif(btrim(coalesce(p_title, '')), ''), btrim(coalesce(p_body, '')))
  returning id into new_id;
  for ph in select * from jsonb_array_elements(coalesce(p_photos, '[]'::jsonb)) loop
    insert into public.post_media (post_id, owner_id, storage_path, thumb_path, width, height, sort)
    values (new_id, auth.uid(), ph ->> 'storage_path', ph ->> 'thumb_path', (ph ->> 'width')::integer, (ph ->> 'height')::integer, i);
    i := i + 1;
  end loop;
  return new_id;
end;
$$;

create or replace function public.edit_post(p_post uuid, p_body text, p_title text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.posts set body = btrim(coalesce(p_body, '')), title = nullif(btrim(coalesce(p_title, '')), ''), edited_at = now()
  where id = p_post and author_id = auth.uid();
  if not found then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  if char_length((select body from public.posts where id = p_post)) = 0 and not exists (select 1 from public.post_media where post_id = p_post) then
    raise exception 'empty post' using errcode = 'check_violation';
  end if;
end;
$$;

-- Returns the storage paths so the client can remove the files from its own folder.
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
  where m.post_id = p_post and m.owner_id = auth.uid();
  delete from public.posts where id = p_post and author_id = auth.uid();
  if not found then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  return paths;
end;
$$;

create or replace function public.delete_post_photo(p_media uuid)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.post_media;
begin
  select * into m from public.post_media where id = p_media and owner_id = auth.uid();
  if not found then
    raise exception 'photo not found' using errcode = 'no_data_found';
  end if;
  if char_length((select body from public.posts where id = m.post_id)) = 0
     and (select count(*) from public.post_media where post_id = m.post_id) = 1 then
    raise exception 'a post without text needs a photo' using errcode = 'check_violation';
  end if;
  delete from public.post_media where id = m.id;
  return array[m.storage_path, m.thumb_path];
end;
$$;

create or replace function public.add_comment(p_post uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  owner uuid;
  me_name text;
begin
  if auth.uid() is null or not private.can_see_post(p_post, auth.uid()) then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  select author_id into owner from public.posts where id = p_post and status = 'published';
  if owner is null then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  perform private.check_rate_limit('add_comment', 100, interval '24 hours');
  insert into public.post_comments (post_id, author_id, body) values (p_post, auth.uid(), btrim(p_body)) returning id into new_id;
  if owner <> auth.uid() then
    select username into me_name from public.profiles where id = auth.uid();
    perform private.notify(owner, 'new_comment', jsonb_build_object('post_id', p_post, 'username', me_name));
  end if;
  return new_id;
end;
$$;

create or replace function public.edit_comment(p_comment uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.post_comments set body = btrim(p_body), edited_at = now() where id = p_comment and author_id = auth.uid();
  if not found then
    raise exception 'comment not found' using errcode = 'no_data_found';
  end if;
end;
$$;

-- The comment's author, the post's owner and admins may delete a comment.
create or replace function public.delete_comment(p_comment uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.post_comments c
  where c.id = p_comment and (
    c.author_id = auth.uid()
    or exists (select 1 from public.posts p where p.id = c.post_id and p.author_id = auth.uid())
    or private.has_role('admin')
  );
  if not found then
    raise exception 'comment not found' using errcode = 'no_data_found';
  end if;
end;
$$;

create or replace function public.admin_set_post_status(p_post uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'only admins' using errcode = 'insufficient_privilege';
  end if;
  update public.posts set status = p_status where id = p_post;
  if not found then
    raise exception 'post not found' using errcode = 'no_data_found';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, to_status)
  values (auth.uid(), 'post', p_post::text, 'set_post_status', p_status);
end;
$$;

---------------------------------------------------------------------------
-- Reading
---------------------------------------------------------------------------
create or replace function private.post_rows(p_ids uuid[])
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.author_id, a.username, a.display_name, a.avatar_path, p.title, p.body, p.status, p.edited_at, p.created_at,
         coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'storage_path', m.storage_path, 'thumb_path', m.thumb_path,
                                                       'width', m.width, 'height', m.height) order by m.sort)
                   from public.post_media m where m.post_id = p.id), '[]'::jsonb),
         (select count(*)::integer from public.post_comments c where c.post_id = p.id
            and not private.blocked_between(c.author_id, auth.uid())),
         p.author_id = auth.uid()
  from public.posts p join public.profiles a on a.id = p.author_id
  where p.id = any (p_ids) and private.can_see_post(p.id, auth.uid());
$$;

-- A profile's posts, newest first, paged by `p_before` (created_at of the last row seen).
create or replace function public.profile_posts(p_user uuid, p_before timestamptz default null, p_limit integer default 20)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean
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

create or replace function public.post_detail(p_post uuid)
returns table (
  id uuid, author_id uuid, author_username text, author_name text, author_avatar text, title text, body text,
  status text, edited_at timestamptz, created_at timestamptz, media jsonb, comment_count integer, is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from private.post_rows(array[p_post]);
$$;

create or replace function public.post_comment_list(p_post uuid)
returns table (
  id uuid, author_username text, author_name text, author_avatar text, body text, edited_at timestamptz,
  created_at timestamptz, is_mine boolean, can_delete boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, a.username, a.display_name, a.avatar_path, c.body, c.edited_at, c.created_at,
         c.author_id = auth.uid(),
         c.author_id = auth.uid() or p.author_id = auth.uid() or (select private.has_role('admin'))
  from public.post_comments c
  join public.posts p on p.id = c.post_id
  join public.profiles a on a.id = c.author_id
  where c.post_id = p_post and private.can_see_post(p_post, auth.uid()) and not private.blocked_between(c.author_id, auth.uid())
  order by c.created_at
  limit 500;
$$;

-- Visited places on a profile (saved places stay private to the owner).
create or replace function public.profile_visited_places(p_user uuid)
returns table (id uuid, name text, category text, subcategory text, lng double precision, lat double precision, visited_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.category, p.subcategory, extensions.st_x(private.public_point(p)), extensions.st_y(private.public_point(p)), v.visited_on
  from public.visited_places v join public.places p on p.id = v.place_id
  where v.user_id = p_user and private.can_see_profile(p_user, auth.uid())
    and p.status = 'published' and p.sensitivity <> 'restricted'
  order by v.created_at desc
  limit 500;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.create_post(text, text, jsonb)',
    'public.edit_post(uuid, text, text)',
    'public.delete_post(uuid)',
    'public.delete_post_photo(uuid)',
    'public.add_comment(uuid, text)',
    'public.edit_comment(uuid, text)',
    'public.delete_comment(uuid)',
    'public.admin_set_post_status(uuid, text)',
    'public.profile_posts(uuid, timestamptz, integer)',
    'public.post_detail(uuid)',
    'public.post_comment_list(uuid)',
    'public.profile_visited_places(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
revoke all on function private.post_rows(uuid[]) from public, anon, authenticated;
