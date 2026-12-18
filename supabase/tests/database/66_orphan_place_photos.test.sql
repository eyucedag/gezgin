begin;
\ir helpers.psql
select plan(4);

insert into auth.users (id, email) values ('96600000-0000-4000-8000-00000000000a', 'a@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values ('96600000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}');
insert into public.places (id, subcategory, category, name, location, origin) values
  ('96600000-0000-4000-8000-000000000001', 'campsite', 'camp', 'Test kamp', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'staff');
insert into public.place_photos (place_id, storage_path, thumb_path, width, height, status, stayed_declared, added_with_place) values
  ('96600000-0000-4000-8000-000000000001', 'osm-import/x/kept.jpg', 'osm-import/x/kept_thumb.jpg', 10, 10, 'approved', false, true);
insert into storage.objects (bucket_id, name, created_at) values
  ('place-photos', 'osm-import/x/kept.jpg', now() - interval '3 days'),
  ('place-photos', 'osm-import/x/kept_thumb.jpg', now() - interval '3 days'),
  ('place-photos', 'osm-import/y/gone.jpg', now() - interval '3 days'),
  ('place-photos', 'osm-import/y/fresh.jpg', now()),
  ('avatars', 'z/old.jpg', now() - interval '3 days');

select tests.as_user('96600000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.orphan_place_photos(10) $$, '42501', null, 'users cannot list orphan place photos');
select tests.as_anon();
select throws_ok($$ select public.orphan_place_photos(10) $$, '42501', null, 'anon cannot list orphan place photos');
select tests.as_superuser();
select is(array(select public.orphan_place_photos(10)), array['osm-import/y/gone.jpg'], 'only old files without a row');
select is((select count(*) from public.orphan_place_photos(10) n where n like '%kept%'), 0::bigint, 'referenced photo and thumb are kept');

select * from finish();
rollback;
