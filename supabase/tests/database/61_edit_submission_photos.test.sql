begin;
\ir helpers.psql
select plan(7);
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}');
insert into public.place_submissions (id, submitter_id, status, name, subcategory, location, source_kind, source_name)
values ('91000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'changes_requested', 'Test yeri', 'campsite',
        extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'traveler', 'Ayşe');
insert into public.place_photos (id, submission_id, uploader_id, storage_path, thumb_path, width, height, stayed_declared, added_with_place)
values ('92000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a',
        '00000000-0000-4000-8000-00000000000a/p1.jpg', '00000000-0000-4000-8000-00000000000a/p1_t.jpg', 800, 600, false, true);

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select throws_ok($$ select public.update_submission_photos('91000000-0000-4000-8000-000000000001', '[]', '{}') $$, '42501', null, 'others cannot edit');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.update_submission_photos('91000000-0000-4000-8000-000000000001', '[]', '{92000000-0000-4000-8000-000000000001}') $$,
  '23514', null, 'cannot remove the last photo');
select is(
  public.update_submission_photos('91000000-0000-4000-8000-000000000001',
    '[{"storage_path":"00000000-0000-4000-8000-00000000000a/p2.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/p2_t.jpg","width":800,"height":600}]',
    '{92000000-0000-4000-8000-000000000001}'),
  array['00000000-0000-4000-8000-00000000000a/p1.jpg', '00000000-0000-4000-8000-00000000000a/p1_t.jpg'], 'removed paths are returned');
select is((select count(*)::int from public.place_photos where submission_id = '91000000-0000-4000-8000-000000000001'), 1, 'one photo left (replaced)');
select is((select storage_path from public.place_photos where submission_id = '91000000-0000-4000-8000-000000000001'),
  '00000000-0000-4000-8000-00000000000a/p2.jpg', 'the new one');
select throws_ok($$ select public.update_submission_photos('91000000-0000-4000-8000-000000000001',
  '[{"storage_path":"00000000-0000-4000-8000-00000000000a/a.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/a_t.jpg","width":1,"height":1},
    {"storage_path":"00000000-0000-4000-8000-00000000000a/b.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/b_t.jpg","width":1,"height":1},
    {"storage_path":"00000000-0000-4000-8000-00000000000a/c.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/c_t.jpg","width":1,"height":1},
    {"storage_path":"00000000-0000-4000-8000-00000000000a/d.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/d_t.jpg","width":1,"height":1},
    {"storage_path":"00000000-0000-4000-8000-00000000000a/e.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/e_t.jpg","width":1,"height":1}]', '{}') $$,
  '23514', null, 'more than 5 photos are refused');
select tests.as_anon();
select throws_ok($$ select public.update_submission_photos('91000000-0000-4000-8000-000000000001', '[]', '{}') $$, '42501', null, 'guests cannot');
select * from finish();
rollback;
