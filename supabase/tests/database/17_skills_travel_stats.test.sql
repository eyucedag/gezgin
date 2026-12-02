begin;
\ir helpers.psql
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'private'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'public');

-- Minimal boundaries (the real data comes from the generated migration).
truncate public.admin_areas;
insert into public.admin_areas (code, level, country_code, name_tr, geom) values
  ('TUR', 0, 'TUR', 'Türkiye', extensions.st_multi(extensions.st_makeenvelope(26, 36, 45, 42, 4326))),
  ('FRA', 0, 'FRA', 'Fransa', extensions.st_multi(extensions.st_makeenvelope(-5, 42, 8, 51, 4326))),
  ('TR-34', 1, 'TUR', 'İstanbul', extensions.st_multi(extensions.st_makeenvelope(28, 40.8, 29.9, 41.6, 4326))),
  ('TR-06', 1, 'TUR', 'Ankara', extensions.st_multi(extensions.st_makeenvelope(31.5, 39, 34, 40.7, 4326)));

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_create_place('Kadıköy Çeşmesi', 'water', 29.03, 41.0, 'site_visit', 'Ziyaret');
select public.admin_create_place('Ankara Kampı', 'campsite', 32.85, 39.93, 'site_visit', 'Ziyaret');
select public.admin_create_place('Paris Çeşmesi', 'water', 2.35, 48.85, 'site_visit', 'Ziyaret');
select public.admin_create_place('Kıyı Çeşmesi', 'water', 26.0, 36.0, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'approximate');
select public.admin_create_place('Gizli Mağara', 'cave', 33.0, 39.5, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'restricted');

select tests.as_superuser();
insert into public.visited_places (user_id, place_id)
select '00000000-0000-4000-8000-00000000000a', id from public.places;
insert into public.visited_places (user_id, place_id)
select '00000000-0000-4000-8000-00000000000b', id from public.places where name = 'Paris Çeşmesi';

-- Travel statistics
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select place_count from public.profile_travel_stats('00000000-0000-4000-8000-00000000000a')), 4,
  'counts visited places except restricted ones');
select is((select array(select jsonb_array_elements(countries) ->> 'name') from public.profile_travel_stats('00000000-0000-4000-8000-00000000000a')),
  array['Fransa', 'Türkiye'], 'countries of visited places');
select is((select array(select jsonb_array_elements(provinces) ->> 'name') from public.profile_travel_stats('00000000-0000-4000-8000-00000000000a')),
  array['Ankara', 'İstanbul'], 'provinces of visited places in Türkiye (restricted place not counted)');

select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select place_count from public.profile_travel_stats('00000000-0000-4000-8000-00000000000a')), 4, 'others see the stats of a public profile');
select is((select count(*)::int from public.profile_travel_stats('00000000-0000-4000-8000-00000000000b')), 0, 'stats of a private profile are hidden from non-followers');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
update public.profiles set show_travel_stats = false where id = '00000000-0000-4000-8000-00000000000a';
select is((select place_count from public.profile_travel_stats('00000000-0000-4000-8000-00000000000a')), 4, 'the owner still sees their own stats when hidden');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_travel_stats('00000000-0000-4000-8000-00000000000a')), 0, 'turned-off stats are hidden from others');

select throws_ok($$ select count(*) from public.admin_areas $$, '42501', null, 'boundary table is not readable directly');
select tests.as_anon();
select throws_ok($$ select * from public.profile_travel_stats('00000000-0000-4000-8000-00000000000a') $$, '42501', null, 'guests cannot read stats');

-- Skills
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ update public.profiles set skills = '{first_aid,bicycle_repair}', custom_skills = '{Arıcılık}' where id = '00000000-0000-4000-8000-00000000000a' $$,
  'owner sets skills from the list and a free-text skill');
select throws_ok($$ update public.profiles set skills = '{hacking}' where id = '00000000-0000-4000-8000-00000000000a' $$, '23514', null, 'unknown skill rejected');
select throws_ok($$ update public.profiles set custom_skills = '{a,b,c,d}' where id = '00000000-0000-4000-8000-00000000000a' $$, '23514', null,
  'at most 3 free-text skills of 2–40 characters');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
update public.profiles set skills = '{diving}' where id = '00000000-0000-4000-8000-00000000000b';
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select skills || custom_skills from public.profile_skills('00000000-0000-4000-8000-00000000000a')), array['first_aid', 'bicycle_repair', 'Arıcılık'],
  'others see the skills of a public profile');
select is((select count(*)::int from public.profile_skills('00000000-0000-4000-8000-00000000000b')), 0, 'skills of a private profile are hidden from non-followers');

select * from finish();
rollback;
