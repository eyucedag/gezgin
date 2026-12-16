-- Admins can remove just the photos of bulk-imported suggestions (no submitter) that are still open; the
-- suggestion itself stays. Photo rows are deleted (the storage files are left behind, like earlier manual removals).
create or replace function public.admin_remove_submission_photos(p_submission_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  if not private.has_role('admin') then
    raise exception 'only admins can remove submission photos' using errcode = 'insufficient_privilege';
  end if;
  with target as (
    select id from public.place_submissions
    where id = any(p_submission_ids)
      and submitter_id is null
      and status in ('pending_review', 'in_review', 'changes_requested')
  ), gone as (
    delete from public.place_photos p using target t
    where p.submission_id = t.id and p.place_id is null
    returning p.submission_id
  ), logged as (
    insert into public.moderation_logs (actor_id, entity_type, entity_id, action, note)
    select auth.uid(), 'place_submission', g.submission_id::text, 'remove_photos', g.n::text || ' photo(s) removed'
    from (select submission_id, count(*) n from gone group by submission_id) g
    returning 1
  )
  select count(*) into removed from gone;
  return removed;
end;
$$;
revoke all on function public.admin_remove_submission_photos(uuid[]) from public, anon;
grant execute on function public.admin_remove_submission_photos(uuid[]) to authenticated;
