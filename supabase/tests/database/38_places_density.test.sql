begin;
\ir helpers.psql
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values ('00000000-0000-4000-8000-0000000000ad', 'denetci', 'Denetçi', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

create function pg_temp.photo(n text) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('storage_path', auth.uid()::text || '/' || n || '.jpg',
    'thumb_path', auth.uid()::text || '/' || n || '_t.jpg', 'width', 10, 'height', 10)) $$;

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_add_place('Kamp 1', 'campsite', 30.10, 36.10, 'site_visit', pg_temp.photo('a'), '', '{}'::jsonb, 'public', null, '{}');
select public.admin_add_place('Kamp 2', 'campsite', 30.20, 36.20, 'site_visit', pg_temp.photo('b'), '', '{}'::jsonb, 'public', null, '{}');
select public.admin_add_place('Şelale', 'waterfall', 30.30, 36.30, 'site_visit', pg_temp.photo('c'), '', '{}'::jsonb, 'public', null, '{}');
select public.admin_add_place('Uzak', 'campsite', 33.70, 36.30, 'site_visit', pg_temp.photo('d'), '', '{}'::jsonb, 'public', null, '{}');
select public.admin_add_place('Gizli', 'campsite', 30.15, 36.15, 'site_visit', pg_temp.photo('e'), '', '{}'::jsonb, 'restricted', null, '{}');

select tests.as_anon();
select is((select n from public.places_density(25, 34, 45, 43, 1) where subcategory = 'campsite' and lng = 30.5), 2,
  'two campsites in one 1° cell (restricted place excluded)');
select is((select (lng, lat)::text from public.places_density(25, 34, 45, 43, 1) where subcategory = 'waterfall'), '(30.5,36.5)', 'cell centre is returned');
select is((select count(*)::int from public.places_density(25, 34, 45, 43, 1)), 3, 'grouped per cell and subcategory');
select is((select count(*)::int from public.places_density(29, 35, 31, 37, 1)), 2, 'bbox limits the summary');
select is((select sum(n)::int from public.places_density(25, 34, 45, 43, 0.000001)), 4, 'tiny cell size is clamped and keeps every place');

select * from finish();
rollback;
