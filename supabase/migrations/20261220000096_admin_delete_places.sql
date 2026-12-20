-- Permanent removal of approved bulk-imported places (admin only). The admin site's "Delete permanently" button calls it.
-- Only places that came from a bulk (system) suggestion are deletable: a place suggested by a user is archived instead.
-- A place that people have used is never deleted here: saved, visited, reviewed, used in a route stop or a message,
-- or the target of a merge. Those ids simply come back missing from the result (use "remove from map" for them).
-- The suggestions that produced the place go with it; the place's photo rows cascade. The storage files become
-- orphans and the daily storage-cleanup removes them (orphan_place_photos).
-- Returns the ids of the places that were actually deleted. Every deletion is logged.
create or replace function public.admin_delete_places(p_place_ids uuid[])
returns uuid[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted uuid[];
begin
  if not private.has_role('admin') then
    raise exception 'only admins can delete places' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(array_length(p_place_ids, 1), 0) > 200 then
    raise exception 'too many places at once' using errcode = 'invalid_parameter_value';
  end if;

  with target as (
    select p.id, p.name, p.status::text as status
    from public.places p
    where p.id = any(p_place_ids)
      and exists (select 1 from public.place_submissions s where s.resulting_place_id = p.id)
      and not exists (select 1 from public.place_submissions s where s.resulting_place_id = p.id and s.submitter_id is not null)
      and not exists (select 1 from public.saved_places x where x.place_id = p.id)
      and not exists (select 1 from public.visited_places x where x.place_id = p.id)
      and not exists (select 1 from public.place_reviews x where x.place_id = p.id)
      and not exists (select 1 from public.route_stops x where x.place_id = p.id)
      and not exists (select 1 from public.messages x where x.place_id = p.id)
      and not exists (select 1 from public.places m where m.merged_into_id = p.id)
  ), subs as (
    delete from public.place_submissions s using target t
    where s.resulting_place_id = t.id
    returning s.id, s.resulting_place_id
  ), logged as (
    insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, note, metadata)
    select auth.uid(), 'place', t.id::text, 'admin_delete_place', t.status, t.name,
           jsonb_build_object('submission_ids', (select coalesce(jsonb_agg(sb.id), '[]'::jsonb) from subs sb where sb.resulting_place_id = t.id))
    from target t
    returning 1
  ), gone as (
    delete from public.places p using target t
    where p.id = t.id
    returning p.id
  )
  select coalesce(array_agg(g.id), '{}') into deleted from gone g;
  return deleted;
end;
$$;

revoke all on function public.admin_delete_places(uuid[]) from public;
grant execute on function public.admin_delete_places(uuid[]) to authenticated;
