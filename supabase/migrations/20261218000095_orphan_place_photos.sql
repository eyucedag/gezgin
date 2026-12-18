-- Place-photo files whose database row is gone (a bulk record was deleted, or its photo removed by an admin):
-- listed here, removed from the bucket by the daily storage-cleanup Edge Function (Storage API; the files are not
-- reachable by SQL). Older than a day so an upload that has not yet been attached to a row is never touched.
create or replace function public.orphan_place_photos(p_limit integer default 500)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name from storage.objects o
  where o.bucket_id = 'place-photos'
    and o.created_at < now() - interval '1 day'
    and not exists (select 1 from public.place_photos p where p.storage_path = o.name or p.thumb_path = o.name)
  order by o.created_at
  limit least(greatest(p_limit, 1), 1000);
$$;
revoke all on function public.orphan_place_photos(integer) from public, anon, authenticated;
grant execute on function public.orphan_place_photos(integer) to service_role;
