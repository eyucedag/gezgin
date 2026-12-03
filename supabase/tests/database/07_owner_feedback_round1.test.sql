begin;
\ir helpers.psql
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'geçici', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'geçici', '{car}');

-- Names: private, display name derived on the server
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.set_my_name('Ayşe', '  ') $$, '23514', null, 'last name is required');
select lives_ok($$ select public.set_my_name('  Ayşe ', 'ışık') $$, 'user sets first and last name');
select is((select display_name from public.profiles where id = '00000000-0000-4000-8000-00000000000a'), 'Ayşe I.', 'display name is "First L." (Turkish ı → I)');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.set_my_name('Bora', 'ince');
select is((select display_name from public.profiles where id = '00000000-0000-4000-8000-00000000000b'), 'Bora İ.', 'Turkish i → İ');
select is((select count(*)::int from public.profile_names), 1, 'users only see their own full name');
select throws_ok($$ update public.profiles set display_name = 'Sahte Ad' where id = '00000000-0000-4000-8000-00000000000b' $$,
  '42501', null, 'display name cannot be edited directly');
select tests.as_anon();
select throws_ok($$ select count(*) from public.profile_names $$, '42501', null, 'guests cannot read names');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select count(*)::int from public.profile_names), 2, 'admins can read full names');

-- Admin adds a place: photo mandatory, published immediately with approved photos, no source name
select throws_ok($$ select public.admin_add_place('Fotoğrafsız', 'campsite', 30.5, 36.5, 'site_visit', '[]'::jsonb) $$,
  '23514', null, 'admin cannot add a place without a photo');
select lives_ok($$ select public.admin_add_place('Orman Kampı', 'campsite', 30.5, 36.5, 'site_visit',
  '[{"storage_path":"00000000-0000-4000-8000-0000000000ad/o1.jpg","thumb_path":"00000000-0000-4000-8000-0000000000ad/o1_t.jpg","width":1600,"height":1200}]'::jsonb) $$,
  'admin adds a place with a photo');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select count(*)::int from public.place_photos ph join public.places p on p.id = ph.place_id where p.name = 'Orman Kampı' and ph.status = 'approved'), 1,
  'admin photo is approved and public');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select (place_detail((select id from public.places_in_view(25, 35, 45, 43) where subcategory = 'campsite')) -> 'sources' -> 0 ->> 'name')), null,
  'source name is optional');

-- Suggestions: photo mandatory, photo travels with the suggestion
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.suggest_place('Fotoğrafsız', 'viewpoint', 30.6, 36.6, null) $$, '23514', null, 'suggestion without a photo is refused');
select throws_ok($$ select public.suggest_place('Başkasının', 'viewpoint', 30.6, 36.6,
  '[{"storage_path":"00000000-0000-4000-8000-00000000000b/x.jpg","thumb_path":"00000000-0000-4000-8000-00000000000b/x_t.jpg","width":10,"height":10}]'::jsonb) $$,
  '23514', null, 'photo must be in the suggester''s own folder');
select lives_ok($$ select public.suggest_place('Seyir Tepesi', 'viewpoint', 30.6, 36.6,
  '[{"storage_path":"00000000-0000-4000-8000-00000000000a/s1.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/s1_t.jpg","width":1600,"height":1200}]'::jsonb) $$,
  'suggestion with a photo');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select throws_ok($$ select public.admin_review_photo((select id from public.place_photos where submission_id is not null), true) $$,
  '23514', null, 'suggestion photos are not reviewed in the separate photo queue');
select public.admin_review_submission((select id from public.place_submissions where name = 'Seyir Tepesi'), 'approve');
select is((select status::text from public.place_photos where storage_path like '%/s1.jpg'), 'approved', 'approval approves the suggestion photo');
select isnt((select place_id from public.place_photos where storage_path like '%/s1.jpg'), null, 'photo now belongs to the new place');

-- Anonymous review: no name, and the reviewer id is not exposed
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.upsert_review((select id from public.places where name = 'Orman Kampı'), 5::smallint, 'Harika', true);
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.upsert_review((select id from public.places where name = 'Orman Kampı'), 4::smallint, 'İyi');
select is((select array_agg(coalesce(author, '<gizli>') order by rating) from public.place_review_page((select id from public.places where name = 'Orman Kampı'))),
  array['Ayşe I.', '<gizli>'], 'anonymous review has no author name');
select is((select count(*)::int from public.place_reviews), 1, 'other users'' reviews (and their ids) are not readable directly');

select * from finish();
rollback;
