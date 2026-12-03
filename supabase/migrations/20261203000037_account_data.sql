-- Gezgin — Stage 6: data export, account deletion helpers and orphaned message-photo cleanup.
-- Account deletion itself runs in the `delete-account` Edge Function (Auth admin API + Storage API);
-- every table referencing the user cascades or sets null.

-- 1) Export: everything the signed-in user created or chose, as one JSON document.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'exported_at', now(),
    'user_id', me,
    'email', (select email from auth.users where id = me),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = me),
    'consents', coalesce((select jsonb_agg(to_jsonb(c)) from public.consents c where c.user_id = me), '[]'),
    'places_created', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'description', p.description, 'status', p.status, 'created_at', p.created_at)) from public.places p where p.created_by = me), '[]'),
    'place_submissions', coalesce((select jsonb_agg(to_jsonb(s)) from public.place_submissions s where s.submitter_id = me), '[]'),
    'place_photos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'place_id', f.place_id, 'caption', f.caption, 'status', f.status, 'created_at', f.created_at)) from public.place_photos f where f.uploader_id = me), '[]'),
    'saved_places', coalesce((select jsonb_agg(to_jsonb(s)) from public.saved_places s where s.user_id = me), '[]'),
    'visited_places', coalesce((select jsonb_agg(to_jsonb(v)) from public.visited_places v where v.user_id = me), '[]'),
    'reviews', coalesce((select jsonb_agg(to_jsonb(r)) from public.place_reviews r where r.user_id = me), '[]'),
    'posts', coalesce((select jsonb_agg(to_jsonb(p)) from public.posts p where p.author_id = me), '[]'),
    'comments', coalesce((select jsonb_agg(to_jsonb(c)) from public.post_comments c where c.author_id = me), '[]'),
    'follows', coalesce((select jsonb_agg(jsonb_build_object('followee_id', f.followee_id, 'created_at', f.created_at)) from public.follows f where f.follower_id = me), '[]'),
    'routes', coalesce((
      select jsonb_agg(to_jsonb(r) || jsonb_build_object(
        'stops', coalesce((select jsonb_agg(to_jsonb(s) order by s.position) from public.route_stops s where s.route_id = r.id), '[]'),
        'checklist', coalesce((select jsonb_agg(to_jsonb(c)) from public.route_checklist_items c where c.route_id = r.id), '[]'),
        'budget', coalesce((select jsonb_agg(to_jsonb(b)) from public.route_budget_items b where b.route_id = r.id), '[]')))
      from public.routes r where r.owner_id = me), '[]'),
    'journeys', coalesce((select jsonb_agg(to_jsonb(j)) from public.journeys j where j.owner_id = me), '[]'),
    'messages_sent', coalesce((select jsonb_agg(jsonb_build_object('conversation_id', m.conversation_id, 'body', m.body, 'created_at', m.created_at)) from public.messages m where m.sender_id = me), '[]')
  );
end;
$$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- 2) Message photos uploaded but never attached to a message (failed send), older than a day.
create or replace function public.orphan_message_photos(p_limit integer default 500)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name from storage.objects o
  where o.bucket_id = 'message-photos'
    and o.created_at < now() - interval '1 day'
    and not exists (select 1 from public.messages m where m.photo_path = o.name)
  order by o.created_at
  limit least(greatest(p_limit, 1), 1000);
$$;
revoke all on function public.orphan_message_photos(integer) from public, anon, authenticated;
grant execute on function public.orphan_message_photos(integer) to service_role;

-- 3) Shared secret for the daily cleanup call: generated in Vault on the server, compared here, never sent to a client.
create or replace function public.check_cleanup_secret(p_secret text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  s text;
begin
  if to_regclass('vault.decrypted_secrets') is null then
    return false;
  end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name = ''cleanup_secret''' into s;
  return s is not null and p_secret is not null and length(p_secret) >= 32 and s = p_secret;
end;
$$;
revoke all on function public.check_cleanup_secret(text) from public, anon, authenticated;
grant execute on function public.check_cleanup_secret(text) to service_role;

-- 4) Daily schedule (Supabase only: Vault + pg_net + pg_cron; skipped on the local test database).
do $outer$
begin
  if to_regclass('vault.secrets') is null or to_regproc('net.http_post') is null then
    return;
  end if;
  create extension if not exists pg_cron;
  if not exists (select 1 from vault.secrets where name = 'cleanup_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cleanup_secret');
  end if;
  perform cron.schedule('storage-cleanup', '17 3 * * *', $job$
    select net.http_post(
      url := replace((select decrypted_secret from vault.decrypted_secrets where name = 'push_function_url'), '/functions/v1/push', '/functions/v1/storage-cleanup'),
      body := '{}'::jsonb,
      headers := jsonb_build_object('content-type', 'application/json', 'x-cleanup-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cleanup_secret'))
    );
  $job$);
end
$outer$;
