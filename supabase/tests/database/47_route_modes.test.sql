begin;
\ir helpers.psql
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select set_config('t.r', public.save_route_v2(null, 'Karadeniz', '{caravan,hitchhiking,caravan}', null, null, '', '[]', null)::text, false);
select is((select modes::text from public.routes where id = current_setting('t.r')::uuid), '{caravan,hitchhiking}', 'several travel types, in order, no repeats');
select is((select mode::text from public.routes where id = current_setting('t.r')::uuid), 'caravan', 'mode is the first choice');
select throws_ok($$ select public.save_route_v2(null, 'Boş', '{}', null, null, '', '[]', null) $$, '23514', null, 'at least one travel type');
-- an older client that only sends `mode`
select public.save_route(current_setting('t.r')::uuid, 'Karadeniz', 'bicycle', null, null, '', '[]');
select is((select modes::text from public.routes where id = current_setting('t.r')::uuid), '{bicycle}', 'older clients still keep both in step');
select public.save_route_v2(current_setting('t.r')::uuid, 'Karadeniz', '{car,walking}', null, null, '', '[]', null);
select public.create_route_memory(current_setting('t.r')::uuid, '{mode}');
select is((select route_card -> 'modes' from public.profile_posts('00000000-0000-4000-8000-00000000000a')), '["car", "walking"]'::jsonb, 'memory card lists every travel type');

select * from finish();
