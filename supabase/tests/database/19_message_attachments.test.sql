begin;
\ir helpers.psql
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'public'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'public');
insert into public.follows (follower_id, followee_id, status) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a', 'accepted');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_create_place('Yayla Evi', 'lodging', 30.5234, 36.5234, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'approximate');
select public.admin_create_place('Gizli Mağara', 'cave', 30.52, 36.52, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'restricted');

select tests.as_superuser();
create temp table place_ids as select id, name from public.places;
grant select on place_ids to authenticated;

-- Photo
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.send_photo_message('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a/30000000-0000-4000-8000-000000000001.jpg', 800, 600, '', null, '00000000-0000-4000-8000-00000000000b') $$,
  '23514', null, 'photo must be uploaded first');
insert into storage.objects (bucket_id, name, owner) values
  ('message-photos', '00000000-0000-4000-8000-00000000000a/30000000-0000-4000-8000-000000000001.jpg', '00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.send_photo_message('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-00000000000b/x.jpg', 800, 600, '', null, '00000000-0000-4000-8000-00000000000b') $$,
  '23514', null, 'cannot send someone else''s file');
select lives_ok($$ select public.send_photo_message('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a/30000000-0000-4000-8000-000000000001.jpg', 800, 600, 'Kamp yeri', null, '00000000-0000-4000-8000-00000000000b') $$,
  'photo message sent (creates the chat)');
select is((select kind || ':' || body from public.messages where id = '30000000-0000-4000-8000-000000000001'), 'photo:Kamp yeri', 'stored with its caption');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from storage.objects where bucket_id = 'message-photos'), 1, 'the other member can read the photo');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from storage.objects where bucket_id = 'message-photos'), 0, 'outsiders cannot');
select throws_ok($$ insert into storage.objects (bucket_id, name, owner) values ('message-photos', '00000000-0000-4000-8000-00000000000a/y.jpg', '00000000-0000-4000-8000-00000000000c') $$,
  '42501', null, 'cannot upload into someone else''s folder');

-- Location
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.send_location_message('30000000-0000-4000-8000-000000000003', 29.03, 41.0, null, (select public.conversation_with('00000000-0000-4000-8000-00000000000b'))) $$,
  'point location sent');
select lives_ok($$ select public.send_location_message('30000000-0000-4000-8000-000000000004', null, null, (select id from place_ids where name = 'Yayla Evi'), (select public.conversation_with('00000000-0000-4000-8000-00000000000b'))) $$,
  'place location sent');
select is((select location_label from public.messages where id = '30000000-0000-4000-8000-000000000004'), 'Yayla Evi', 'place name stored');
select isnt((select array[lng, lat] from public.messages where id = '30000000-0000-4000-8000-000000000004'), array[30.5234, 36.5234]::double precision[],
  'an approximate place is shared with its public (snapped) point, not the exact one');
select throws_ok($$ select public.send_location_message('30000000-0000-4000-8000-000000000005', null, null, (select id from place_ids where name = 'Gizli Mağara'), (select public.conversation_with('00000000-0000-4000-8000-00000000000b'))) $$,
  'P0002', null, 'restricted places cannot be shared');

-- Delete clears the attachment
select public.delete_message('30000000-0000-4000-8000-000000000001');
select is((select photo_path from public.messages where id = '30000000-0000-4000-8000-000000000001'), null, 'deleting removes the photo reference');

select * from finish();
rollback;
