-- Gezgin — badges (shown on the profile, computed from existing data) and personal goals (private).
-- Badges need no table: public.profile_badge_metrics returns plain counts and the app maps them to badges.
-- Same privacy as the travel statistics: hidden when the person turned statistics off, has a private profile
-- the viewer may not see, or blocked the viewer.

create or replace function public.profile_badge_metrics(p_user uuid)
returns table (journeys integer, distance_km integer, visited integer, provinces integer, reviews integer, contributions integer)
language sql
stable
security definer
set search_path = ''
as $$
  with allowed as (
    select 1 from public.profiles o
    where o.id = p_user and o.deleted_at is null and auth.uid() is not null
      and (o.id = auth.uid() or (o.show_travel_stats and private.can_see_profile(o.id, auth.uid())))
  )
  select
    (select count(*)::integer from public.journeys j where j.owner_id = p_user and j.status = 'finished'),
    (select (coalesce(sum(j.distance_m), 0) / 1000)::integer from public.journeys j where j.owner_id = p_user and j.status = 'finished'),
    (select count(*)::integer from public.visited_places v join public.places p on p.id = v.place_id
       where v.user_id = p_user and p.status = 'published' and p.sensitivity <> 'restricted'),
    coalesce((select jsonb_array_length(s.provinces) from public.profile_travel_stats(p_user) s), 0),
    (select count(*)::integer from public.place_reviews r where r.user_id = p_user and r.status = 'published'),
    (select count(*)::integer from public.places p where p.created_by = p_user and p.origin = 'traveler' and p.status = 'published')
  where exists (select 1 from allowed);
$$;
revoke all on function public.profile_badge_metrics(uuid) from public, anon;
grant execute on function public.profile_badge_metrics(uuid) to authenticated;

-- Personal goals: one per metric and period, visible only to their owner.
create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  metric text not null check (metric in ('distance_km', 'journeys', 'places')),
  period text not null check (period in ('month', 'year')),
  target integer not null check (target between 1 and 100000),
  created_at timestamptz not null default now(),
  unique (user_id, metric, period)
);
alter table public.user_goals enable row level security;
revoke all on public.user_goals from anon, authenticated;
grant select, insert, delete on public.user_goals to authenticated;
grant update (target) on public.user_goals to authenticated;
create policy user_goals_own on public.user_goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Progress of my goals in the current calendar month / year (Türkiye time).
create or replace function public.my_goal_progress()
returns table (goal_id uuid, metric text, period text, target integer, progress integer)
language sql
stable
security definer
set search_path = ''
as $$
  with g as (
    select x.id, x.metric, x.period, x.target, x.created_at,
      case x.period
        when 'month' then date_trunc('month', now() at time zone 'Europe/Istanbul')::date
        else date_trunc('year', now() at time zone 'Europe/Istanbul')::date
      end as start_day
    from public.user_goals x where x.user_id = auth.uid()
  )
  select g.id, g.metric, g.period, g.target,
    case g.metric
      when 'distance_km' then (select (coalesce(sum(j.distance_m), 0) / 1000)::integer from public.journeys j
        where j.owner_id = auth.uid() and j.status = 'finished' and (coalesce(j.finished_at, j.started_at) at time zone 'Europe/Istanbul')::date >= g.start_day)
      when 'journeys' then (select count(*)::integer from public.journeys j
        where j.owner_id = auth.uid() and j.status = 'finished' and (coalesce(j.finished_at, j.started_at) at time zone 'Europe/Istanbul')::date >= g.start_day)
      else (select count(*)::integer from public.visited_places v where v.user_id = auth.uid() and v.visited_on >= g.start_day)
    end
  from g
  where auth.uid() is not null
  order by g.created_at;
$$;
revoke all on function public.my_goal_progress() from public, anon;
grant execute on function public.my_goal_progress() to authenticated;

-- Download my data: now includes the goals.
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
    'push_devices', coalesce((select jsonb_agg(jsonb_build_object('platform', t.platform, 'locale', t.locale, 'updated_at', t.updated_at)) from public.push_tokens t where t.user_id = me), '[]'),
    'places_created', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'description', p.description, 'status', p.status, 'created_at', p.created_at)) from public.places p where p.created_by = me), '[]'),
    'place_submissions', coalesce((select jsonb_agg(to_jsonb(s) - 'reviewer_id' - 'locked_by' - 'locked_until') from public.place_submissions s where s.submitter_id = me), '[]'),
    'place_photos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'place_id', f.place_id, 'caption', f.caption, 'status', f.status, 'storage_path', f.storage_path, 'created_at', f.created_at)) from public.place_photos f where f.uploader_id = me), '[]'),
    'place_status_checks', coalesce((select jsonb_agg(to_jsonb(c)) from public.place_status_checks c where c.user_id = me), '[]'),
    'place_reports', coalesce((select jsonb_agg(to_jsonb(r) - 'resolved_by') from public.place_reports r where r.reporter_id = me), '[]'),
    'saved_places', coalesce((select jsonb_agg(to_jsonb(s)) from public.saved_places s where s.user_id = me), '[]'),
    'visited_places', coalesce((select jsonb_agg(to_jsonb(v)) from public.visited_places v where v.user_id = me), '[]'),
    'reviews', coalesce((select jsonb_agg(to_jsonb(r)) from public.place_reviews r where r.user_id = me), '[]'),
    'goals', coalesce((select jsonb_agg(to_jsonb(g) - 'user_id' order by g.created_at) from public.user_goals g where g.user_id = me), '[]'),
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
