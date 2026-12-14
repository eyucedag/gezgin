-- A submitter whose suggestion came back with "changes requested" can now also change its photos:
-- remove some and add new ones (1-5 photos must remain). Only the owner, only in that state.
-- Returns the storage paths of removed photos so the client can delete the files.
create or replace function public.update_submission_photos(
  p_submission_id uuid, p_add jsonb default '[]'::jsonb, p_remove uuid[] default '{}'::uuid[]
)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed text[];
  ph jsonb;
  total integer;
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform 1 from public.place_submissions
  where id = p_submission_id and submitter_id = (select auth.uid()) and status = 'changes_requested' for update;
  if not found then
    raise exception 'submission not editable' using errcode = '42501';
  end if;
  if jsonb_typeof(p_add) is distinct from 'array' then
    raise exception 'photos must be an array' using errcode = 'check_violation';
  end if;

  with del as (
    delete from public.place_photos
    where submission_id = p_submission_id and uploader_id = (select auth.uid()) and id = any (p_remove)
    returning storage_path, thumb_path
  )
  select coalesce(array_agg(p), '{}') into removed from del, lateral unnest(array[del.storage_path, del.thumb_path]) p;

  for ph in select * from jsonb_array_elements(p_add) loop
    insert into public.place_photos (place_id, submission_id, uploader_id, storage_path, thumb_path, width, height,
                                     stayed_declared, added_with_place, status)
    values (null, p_submission_id, (select auth.uid()), ph ->> 'storage_path', ph ->> 'thumb_path',
            (ph ->> 'width')::integer, (ph ->> 'height')::integer, false, true, 'pending');
  end loop;

  select count(*) into total from public.place_photos where submission_id = p_submission_id;
  if total not between 1 and 5 then
    raise exception 'between 1 and 5 photos are required' using errcode = 'check_violation';
  end if;
  return removed;
end;
$$;

revoke all on function public.update_submission_photos(uuid, jsonb, uuid[]) from public, anon;
grant execute on function public.update_submission_photos(uuid, jsonb, uuid[]) to authenticated;
