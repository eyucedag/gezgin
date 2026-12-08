-- Data export: adds equipment (+ maintenance log) and the checklist list names (lists from 0054). Same as 0045 otherwise.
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
    'place_submissions', coalesce((select jsonb_agg(to_jsonb(s) - 'reviewer_id' - 'locked_by' - 'locked_until') from public.place_submissions s where s.submitter_id = me), '[]'),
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
        'checklists', coalesce((select jsonb_agg(to_jsonb(l) || jsonb_build_object(
            'items', coalesce((select jsonb_agg(to_jsonb(c) order by c.position) from public.route_checklist_items c where c.list_id = l.id), '[]'))
          order by l.position) from public.route_checklists l where l.route_id = r.id), '[]'),
        'budget', coalesce((select jsonb_agg(to_jsonb(b)) from public.route_budget_items b where b.route_id = r.id), '[]')))
      from public.routes r where r.owner_id = me), '[]'),
    'journeys', coalesce((select jsonb_agg(to_jsonb(j)) from public.journeys j where j.owner_id = me), '[]'),
    'place_status_checks', coalesce((select jsonb_agg(jsonb_build_object('place_id', c.place_id, 'is_open', c.is_open, 'created_at', c.created_at)) from public.place_status_checks c where c.user_id = me), '[]'),
    'equipment', coalesce((select jsonb_agg(to_jsonb(e) || jsonb_build_object(
        'maintenance', coalesce((select jsonb_agg(to_jsonb(m) order by m.done_on) from public.equipment_maintenance m where m.equipment_id = e.id), '[]')))
      from public.equipment e where e.owner_id = me), '[]'),
    'messages_sent', coalesce((select jsonb_agg(jsonb_build_object('conversation_id', m.conversation_id, 'body', m.body, 'created_at', m.created_at)) from public.messages m where m.sender_id = me), '[]')
  );
end;
$$;
