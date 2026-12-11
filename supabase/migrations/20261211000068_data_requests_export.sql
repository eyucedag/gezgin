-- KVKK (B4, B5): data-subject requests (KVKK m.11, answer within 30 days) and a complete "download my data".

---------------------------------------------------------------------------
-- 1) Data-subject requests
---------------------------------------------------------------------------
create table public.data_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('access', 'rectify', 'erase', 'object', 'withdraw', 'other')),
  details text not null check (char_length(btrim(details)) between 1 and 2000),
  status text not null default 'open' check (status in ('open', 'answered')),
  answer text check (answer is null or char_length(answer) <= 4000),
  created_at timestamptz not null default now(),
  due_at timestamptz not null default (now() + interval '30 days'),
  answered_at timestamptz,
  answered_by uuid references auth.users (id) on delete set null
);
create index data_requests_user_idx on public.data_requests (user_id, created_at desc);
create index data_requests_open_idx on public.data_requests (due_at) where status = 'open';

alter table public.data_requests enable row level security;
revoke all on public.data_requests from anon, authenticated;
grant select on public.data_requests to authenticated;
create policy data_requests_own_or_admin on public.data_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));

create or replace function public.submit_data_request(p_kind text, p_details text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  perform private.check_rate_limit('data_request', 5, interval '24 hours');
  insert into public.data_requests (user_id, kind, details)
  values (auth.uid(), p_kind, btrim(coalesce(p_details, '')))
  returning id into new_id;
  perform private.notify_admins('admin_new_data_request', jsonb_build_object('kind', p_kind));
  return new_id;
end;
$$;

create or replace function public.admin_answer_data_request(p_id uuid, p_answer text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  req public.data_requests;
begin
  if not private.has_role('admin') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_answer, ''))) = 0 then
    raise exception 'answer required' using errcode = '22023';
  end if;
  update public.data_requests
     set status = 'answered', answer = btrim(p_answer), answered_at = now(), answered_by = auth.uid()
   where id = p_id and status = 'open'
  returning * into req;
  if req.id is null then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, metadata)
  values (auth.uid(), 'data_request', p_id::text, 'answer', jsonb_build_object('kind', req.kind));
  perform private.notify(req.user_id, 'account_data_request_answered', jsonb_build_object('request_id', req.id, 'kind', req.kind));
end;
$$;

revoke all on function public.submit_data_request(text, text) from public;
revoke all on function public.admin_answer_data_request(uuid, text) from public;
grant execute on function public.submit_data_request(text, text) to authenticated;
grant execute on function public.admin_answer_data_request(uuid, text) to authenticated;

---------------------------------------------------------------------------
-- 2) Download my data: everything stored about the caller (secrets and other people's private fields left out)
---------------------------------------------------------------------------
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
    'account_created_at', (select created_at from auth.users where id = me),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = me),
    'name', (select jsonb_build_object('first_name', n.first_name, 'last_name', n.last_name, 'updated_at', n.updated_at) from public.profile_names n where n.user_id = me),
    'roles', coalesce((select jsonb_agg(jsonb_build_object('role', r.role, 'created_at', r.created_at)) from public.user_roles r where r.user_id = me), '[]'),
    'consents', coalesce((select jsonb_agg(to_jsonb(c)) from public.consents c where c.user_id = me), '[]'),
    'push_devices', coalesce((select jsonb_agg(jsonb_build_object('platform', t.platform, 'updated_at', t.updated_at)) from public.push_tokens t where t.user_id = me), '[]'),
    'places_created', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'description', p.description, 'status', p.status, 'created_at', p.created_at)) from public.places p where p.created_by = me), '[]'),
    'place_submissions', coalesce((select jsonb_agg(to_jsonb(s) - 'reviewer_id' - 'locked_by' - 'locked_until') from public.place_submissions s where s.submitter_id = me), '[]'),
    'place_photos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'place_id', f.place_id, 'caption', f.caption, 'status', f.status, 'storage_path', f.storage_path, 'created_at', f.created_at)) from public.place_photos f where f.uploader_id = me), '[]'),
    'place_status_checks', coalesce((select jsonb_agg(to_jsonb(c)) from public.place_status_checks c where c.user_id = me), '[]'),
    'place_reports', coalesce((select jsonb_agg(to_jsonb(r) - 'resolved_by') from public.place_reports r where r.reporter_id = me), '[]'),
    'saved_places', coalesce((select jsonb_agg(to_jsonb(s)) from public.saved_places s where s.user_id = me), '[]'),
    'visited_places', coalesce((select jsonb_agg(to_jsonb(v)) from public.visited_places v where v.user_id = me), '[]'),
    'reviews', coalesce((select jsonb_agg(to_jsonb(r)) from public.place_reviews r where r.user_id = me), '[]'),
    'posts', coalesce((
      select jsonb_agg(to_jsonb(p) || jsonb_build_object(
        'tags', coalesce((select jsonb_agg(t.tag) from public.post_tags t where t.post_id = p.id), '[]'),
        'media', coalesce((select jsonb_agg(jsonb_build_object('kind', m.kind, 'storage_path', m.storage_path, 'created_at', m.created_at) order by m.sort) from public.post_media m where m.post_id = p.id), '[]')))
      from public.posts p where p.author_id = me), '[]'),
    'comments', coalesce((select jsonb_agg(to_jsonb(c)) from public.post_comments c where c.author_id = me), '[]'),
    'post_likes', coalesce((select jsonb_agg(to_jsonb(l)) from public.post_likes l where l.user_id = me), '[]'),
    'comment_likes', coalesce((select jsonb_agg(to_jsonb(l)) from public.comment_likes l where l.user_id = me), '[]'),
    'follows', coalesce((select jsonb_agg(jsonb_build_object('followee_id', f.followee_id, 'status', f.status, 'created_at', f.created_at)) from public.follows f where f.follower_id = me), '[]'),
    'followers', coalesce((select jsonb_agg(jsonb_build_object('follower_id', f.follower_id, 'status', f.status, 'created_at', f.created_at)) from public.follows f where f.followee_id = me), '[]'),
    'blocks', coalesce((select jsonb_agg(to_jsonb(b)) from public.blocks b where b.blocker_id = me), '[]'),
    'routes', coalesce((
      select jsonb_agg(to_jsonb(r) || jsonb_build_object(
        'stops', coalesce((select jsonb_agg(to_jsonb(s) order by s.position) from public.route_stops s where s.route_id = r.id), '[]'),
        'checklists', coalesce((select jsonb_agg(to_jsonb(l) order by l.position) from public.route_checklists l where l.route_id = r.id), '[]'),
        'checklist', coalesce((select jsonb_agg(to_jsonb(c)) from public.route_checklist_items c where c.route_id = r.id), '[]'),
        'budget', coalesce((select jsonb_agg(to_jsonb(b)) from public.route_budget_items b where b.route_id = r.id), '[]')))
      from public.routes r where r.owner_id = me), '[]'),
    'route_memberships', coalesce((select jsonb_agg(jsonb_build_object('route_id', m.route_id, 'route_title', r.title, 'status', m.status, 'invited_at', m.invited_at, 'accepted_at', m.accepted_at)) from public.route_members m join public.routes r on r.id = m.route_id where m.user_id = me), '[]'),
    'journeys', coalesce((
      select jsonb_agg(to_jsonb(j) || jsonb_build_object(
        'points', coalesce((select jsonb_agg(jsonb_build_object('seq', p.seq, 'lat', p.lat, 'lng', p.lng, 'accuracy_m', p.accuracy_m, 'recorded_at', p.recorded_at) order by p.seq) from public.journey_points p where p.journey_id = j.id), '[]')))
      from public.journeys j where j.owner_id = me), '[]'),
    'location_shares_given', coalesce((select jsonb_agg(jsonb_build_object('viewer_id', s.viewer_id, 'precision_level', s.precision_level, 'created_at', s.created_at, 'expires_at', s.expires_at)) from public.location_shares s where s.owner_id = me), '[]'),
    'location_shares_received', coalesce((select jsonb_agg(jsonb_build_object('owner_id', s.owner_id, 'precision_level', s.precision_level, 'created_at', s.created_at, 'expires_at', s.expires_at)) from public.location_shares s where s.viewer_id = me), '[]'),
    'last_location', (select jsonb_build_object('lat', l.lat, 'lng', l.lng, 'accuracy_m', l.accuracy_m, 'updated_at', l.updated_at) from public.last_locations l where l.owner_id = me),
    'equipment', coalesce((
      select jsonb_agg(to_jsonb(e) || jsonb_build_object(
        'maintenance', coalesce((select jsonb_agg(to_jsonb(m) order by m.done_on) from public.equipment_maintenance m where m.equipment_id = e.id), '[]')))
      from public.equipment e where e.owner_id = me), '[]'),
    'conversations', coalesce((select jsonb_agg(jsonb_build_object('conversation_id', c.id, 'with_user_id', case when c.user_a = me then c.user_b else c.user_a end, 'status', c.status, 'created_at', c.created_at)) from public.conversations c where me in (c.user_a, c.user_b)), '[]'),
    'messages_sent', coalesce((select jsonb_agg(jsonb_build_object('conversation_id', m.conversation_id, 'kind', m.kind, 'body', m.body, 'photo_path', m.photo_path, 'lat', m.lat, 'lng', m.lng, 'location_label', m.location_label, 'place_id', m.place_id, 'route_id', m.route_id, 'created_at', m.created_at, 'deleted_at', m.deleted_at)) from public.messages m where m.sender_id = me), '[]'),
    'notifications', coalesce((select jsonb_agg(jsonb_build_object('type', n.type, 'data', n.data, 'created_at', n.created_at, 'read_at', n.read_at)) from public.notifications n where n.user_id = me), '[]'),
    'content_reports_sent', coalesce((select jsonb_agg(jsonb_build_object('target_kind', r.target_kind, 'target_id', r.target_id, 'reason', r.reason, 'details', r.details, 'status', r.status, 'created_at', r.created_at)) from public.content_reports r where r.reporter_id = me), '[]'),
    'feedback', coalesce((select jsonb_agg(to_jsonb(f) - 'resolved_by') from public.feedback_reports f where f.reporter_id = me), '[]'),
    'verification_requests', coalesce((select jsonb_agg(to_jsonb(v) - 'reviewer_id') from public.verification_requests v where v.user_id = me), '[]'),
    'data_requests', coalesce((select jsonb_agg(to_jsonb(d) - 'answered_by') from public.data_requests d where d.user_id = me), '[]')
  );
end;
$$;
