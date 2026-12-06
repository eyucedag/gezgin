begin;
\ir helpers.psql
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{tent}'),
  ('00000000-0000-4000-8000-0000000000ad', 'denetci', 'Denetçi', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_add_place('Mavi Koy Kampı', 'campsite', 30.5, 36.5, 'site_visit',
  jsonb_build_array(jsonb_build_object('storage_path', auth.uid()::text || '/m.jpg', 'thumb_path', auth.uid()::text || '/m_t.jpg', 'width', 10, 'height', 10)),
  '', '{}'::jsonb, 'public', null, '{}');
select public.admin_add_place('Mavi Göl', 'viewpoint', 30.6, 36.6, 'site_visit',
  jsonb_build_array(jsonb_build_object('storage_path', auth.uid()::text || '/g.jpg', 'thumb_path', auth.uid()::text || '/g_t.jpg', 'width', 10, 'height', 10)),
  '', '{}'::jsonb, 'public', null, '{}');

select tests.as_superuser();
insert into public.place_reviews (place_id, user_id, rating, status)
select id, '00000000-0000-4000-8000-00000000000a'::uuid, 5, 'published' from public.places where name = 'Mavi Koy Kampı'
union all select id, '00000000-0000-4000-8000-00000000000b', 4, 'published' from public.places where name = 'Mavi Koy Kampı'
union all select id, '00000000-0000-4000-8000-00000000000a', 1, 'hidden' from public.places where name = 'Mavi Göl';
update public.place_photos set status = 'pending' where thumb_path like '%/g_t.jpg';

select tests.as_anon();
select is((select (rating_avg, rating_count)::text from public.search_places('mavi koy') where name = 'Mavi Koy Kampı'), '(4.5,2)', 'search returns rating average and count');
select is((select thumb_path from public.search_places('mavi koy') where name = 'Mavi Koy Kampı'), '00000000-0000-4000-8000-0000000000ad/m_t.jpg', 'search returns approved thumbnail');
select is((select (thumb_path, rating_avg, rating_count)::text from public.search_places('mavi gol') where name = 'Mavi Göl'), '(,,0)', 'pending photo and hidden review are not shown');
select is((select array_agg(name order by distance_m) from public.nearby_places(30.5, 36.5)), array['Mavi Koy Kampı', 'Mavi Göl'], 'nearby still sorted by distance');
select is((select rating_count from public.nearby_places(30.5, 36.5) where name = 'Mavi Koy Kampı'), 2, 'nearby returns rating count');
select throws_ok($$ select private.place_list_extras(gen_random_uuid()) $$, '42501', null, 'helper is not callable by clients');

select * from finish();
rollback;
