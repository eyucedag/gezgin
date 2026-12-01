-- Gezgin — place photos from people who stayed there (declaration), moderated by admins.
-- Docs: docs/DATABASE_SCHEMA.md §3.3 (place_photos), docs/SECURITY.md §5

alter type public.notification_type add value if not exists 'photo_approved';
alter type public.notification_type add value if not exists 'photo_rejected';
alter type public.notification_type add value if not exists 'admin_new_photo';

create type public.photo_status as enum ('pending', 'approved', 'rejected');

create table public.place_photos (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places (id) on delete cascade,
  uploader_id uuid references auth.users (id) on delete set null,
  storage_path text not null unique check (char_length(storage_path) <= 300),
  thumb_path text not null unique check (char_length(thumb_path) <= 300),
  width integer not null check (width between 1 and 4096),
  height integer not null check (height between 1 and 4096),
  caption text check (caption is null or char_length(caption) <= 200),
  stayed_declared boolean not null check (stayed_declared),
  status public.photo_status not null default 'pending',
  reject_reason text check (reject_reason is null or char_length(reject_reason) <= 500),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint place_photos_paths_owner check (
    uploader_id is null or (storage_path like (uploader_id::text || '/%') and thumb_path like (uploader_id::text || '/%'))
  )
);
create index place_photos_place_idx on public.place_photos (place_id, status, created_at desc);
create index place_photos_queue_idx on public.place_photos (status, created_at);

-- Private bucket. Objects are readable by the uploader, admins, and everyone once the photo is approved
-- (clients request short-lived signed URLs).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('place-photos', 'place-photos', false, 3145728, array['image/jpeg'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.is_approved_photo_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.place_photos ph
    join public.places p on p.id = ph.place_id
    where ph.status = 'approved' and p.status = 'published' and p.sensitivity <> 'restricted'
      and (ph.storage_path = object_name or ph.thumb_path = object_name)
  );
$$;
grant execute on function private.is_approved_photo_object(text) to anon, authenticated;

create policy place_photos_insert_own on storage.objects
for insert to authenticated
with check (bucket_id = 'place-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy place_photos_delete_own on storage.objects
for delete to authenticated
using (bucket_id = 'place-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy place_photos_read on storage.objects
for select to anon, authenticated
using (
  bucket_id = 'place-photos' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select private.has_role('admin'))
    or private.is_approved_photo_object(name)
  )
);

---------------------------------------------------------------------------
-- RPCs
---------------------------------------------------------------------------
create or replace function public.submit_place_photo(
  p_place_id uuid, p_storage_path text, p_thumb_path text, p_width integer, p_height integer,
  p_stayed boolean, p_caption text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  place_name text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if p_stayed is distinct from true then
    raise exception 'only people who stayed there can add photos' using errcode = 'check_violation';
  end if;
  select name into place_name from public.places
  where id = p_place_id and status = 'published' and sensitivity <> 'restricted';
  if not found then
    raise exception 'place not found' using errcode = 'no_data_found';
  end if;
  perform private.check_rate_limit('submit_place_photo', 20, interval '24 hours');

  insert into public.place_photos (place_id, uploader_id, storage_path, thumb_path, width, height, caption, stayed_declared)
  values (p_place_id, auth.uid(), p_storage_path, p_thumb_path, p_width, p_height,
          nullif(btrim(coalesce(p_caption, '')), ''), true)
  returning id into new_id;

  perform private.notify_admins('admin_new_photo', jsonb_build_object('photo_id', new_id, 'name', place_name));
  return new_id;
end;
$$;

create or replace function public.admin_review_photo(p_photo_id uuid, p_approve boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ph public.place_photos;
  place_name text;
begin
  if not private.has_role('admin') then
    raise exception 'only admins can review photos' using errcode = 'insufficient_privilege';
  end if;
  select * into ph from public.place_photos where id = p_photo_id for update;
  if not found or ph.status <> 'pending' then
    raise exception 'photo is not awaiting review' using errcode = 'check_violation';
  end if;
  if not p_approve and char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'a reason is required to reject' using errcode = 'check_violation';
  end if;
  update public.place_photos set
    status = case when p_approve then 'approved' else 'rejected' end::public.photo_status,
    reject_reason = case when p_approve then null else btrim(p_reason) end,
    reviewed_by = auth.uid(), reviewed_at = now()
  where id = ph.id;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status, note)
  values (auth.uid(), 'place_photo', ph.id::text, case when p_approve then 'approve_photo' else 'reject_photo' end,
          'pending', case when p_approve then 'approved' else 'rejected' end, nullif(btrim(coalesce(p_reason, '')), ''));
  if ph.uploader_id is not null then
    select name into place_name from public.places where id = ph.place_id;
    perform private.notify(ph.uploader_id,
      (case when p_approve then 'photo_approved' else 'photo_rejected' end)::public.notification_type,
      jsonb_build_object('photo_id', ph.id, 'place_id', ph.place_id, 'name', place_name,
                         'feedback', case when p_approve then null else btrim(p_reason) end));
  end if;
end;
$$;

---------------------------------------------------------------------------
-- RLS
---------------------------------------------------------------------------
alter table public.place_photos enable row level security;
revoke all on public.place_photos from anon, authenticated;
grant select on public.place_photos to anon, authenticated;

create policy place_photos_visible on public.place_photos for select to anon, authenticated
using (
  uploader_id = (select auth.uid())
  or (select private.has_role('admin'))
  or (status = 'approved' and exists (
        select 1 from public.places p
        where p.id = place_id and p.status = 'published' and p.sensitivity <> 'restricted'))
);

revoke all on function public.submit_place_photo(uuid, text, text, integer, integer, boolean, text) from public, anon;
revoke all on function public.admin_review_photo(uuid, boolean, text) from public, anon;
grant execute on function public.submit_place_photo(uuid, text, text, integer, integer, boolean, text) to authenticated;
grant execute on function public.admin_review_photo(uuid, boolean, text) to authenticated;
