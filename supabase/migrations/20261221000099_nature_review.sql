-- Review of the whole "nature" group (2026-12-21), applied to the live data by id. Nothing is deleted:
--  * 7 city forests / picnic areas move from national_park to forest_park; Garipçe Kalesi (a fortress) moves to
--    historic_building (the category follows the subcategory by trigger); Mavramoloz Kadir Gölü moves to lake;
--  * duplicates are merged the way admin_merge_place does it (the merged place keeps merged_into_id, its photos move):
--    three Caddebostan beach points into one, two Menekşe beach points into one;
--  * 5 places that are not worth visiting are archived (off the map, kept in the data): a commercial butterfly farm,
--    a locality that is not a visitable point, and three short or industrial cycling paths;
--  * a few names are tidied (wrong letter, double space, tag leftovers, OSM-style names).
-- On a database without these rows (tests, fresh installs) every statement matches nothing.

update public.places set subcategory = 'forest_park'
where id in ('c2034d3b-812e-4a30-abe9-e3d9a095e0a3', '88e15141-b8f4-4208-9475-73ec71e138cb', '24403fe4-581e-42a8-96cd-0dc8201d7657',
             '3def7926-0ac6-440c-84c6-be352624fdc7', '560aa6a7-bc04-436f-8a2f-4b9dab10c26b', 'ad38e568-c412-4309-83b4-f0cba187aeeb',
             '9a4a06db-6cc7-493a-863e-e1f6f08613bf');
update public.places set subcategory = 'historic_building' where id = '37c39058-d003-40b0-afb6-8ed88d1374f5'; -- Garipçe Kalesi
update public.places set subcategory = 'lake' where id = 'a12c1818-994a-4493-8b68-addfe0b6857c'; -- Mavramoloz Kadir Gölü

-- Duplicates: (source, kept place). Same steps as admin_merge_place (no per-person rows exist on these places).
create temp table nature_merge (source uuid, target uuid) on commit drop;
insert into nature_merge values
  ('2da1fea3-0da7-461d-a840-6c79ca1a3ed3', 'a84cb641-881a-4b01-b731-9940b25a7471'), -- Caddebostan Plajı (east point)
  ('5b977d23-a6ef-435d-8d6b-e766e7c1a840', 'a84cb641-881a-4b01-b731-9940b25a7471'), -- Caddebostan Plajı 2
  ('c41f17d9-bf57-4126-815c-7e2ae40ae469', '94027965-6efa-4206-a8d9-d75147b8c88a'); -- Menekşe Plajı Sahil Parkı Önü

update public.place_photos ph set place_id = m.target
from nature_merge m
join public.places s on s.id = m.source and s.status = 'published'
where ph.place_id = m.source;

with moved as (
  update public.places p set status = 'merged', merged_into_id = m.target
  from nature_merge m
  where p.id = m.source and p.status = 'published'
    and not exists (select 1 from public.saved_places x where x.place_id = p.id)
    and not exists (select 1 from public.visited_places x where x.place_id = p.id)
    and not exists (select 1 from public.place_reviews x where x.place_id = p.id)
    and not exists (select 1 from public.route_stops x where x.place_id = p.id)
    and not exists (select 1 from public.messages x where x.place_id = p.id)
  returning p.id, m.target
)
insert into public.moderation_logs (entity_type, entity_id, action, from_status, to_status, note, metadata)
select 'place', id::text, 'merge', 'published', 'merged', 'nature review 2026-12-21', jsonb_build_object('into', target)
from moved;

-- Not worth visiting → archived.
with gone as (
  update public.places set status = 'archived'
  where status = 'published'
    and id in ('2ef2672e-63ba-4823-95dc-7c8bb8378b91', -- İstanbul Kelebek Çiftliği (commercial)
               '90abdf27-b46e-487c-ba76-3ee81160eac6', -- Kasatura Körfezi Doğa Koruma Alanı (locality only)
               'd4b64a2c-fe48-418a-a596-69e6793a8af1', -- Palamut Deresi Kenarı Bisiklet Yolu (short neighborhood path)
               '98d0b745-0525-49e1-95a2-7ec2fab8ae93', -- Ayazma Dere Kenarı Bisiklet Yolu (short neighborhood path)
               'a08bcc7f-493f-4233-a590-096409600a18') -- Harem Sahili Bisiklet Yolu (container port)
  returning id
)
insert into public.moderation_logs (entity_type, entity_id, action, from_status, to_status, note)
select 'place', id::text, 'admin_archive_place', 'published', 'archived', 'nature review 2026-12-21' from gone;

-- Names.
update public.places p set name = v.new_name
from (values
  ('3e8d8a95-4e29-40e9-917f-575e8a1fcdf7'::uuid, 'Florya Güneş Plajı'),
  ('742fd076-d9b6-4141-b0cc-dfa6d978269e', 'Kınalıada Halk Plajı'),
  ('851be1e2-9832-4c4f-b38e-63a6103b3f05', 'Kınalıada Gözlem Noktası'),
  ('7508b63d-13df-4da8-89a5-54148cb75575', 'Rumeli Tepesi'),
  ('2321ec75-c030-4f27-9072-8e4090de47b9', 'Halide Hanım Korusu'),
  ('0317a3b9-6e01-447f-89e5-2f1be4611d02', 'Beykoz Çubuklu – Anadolu Kavağı Bisiklet Yolu'),
  ('84b568c9-1718-4f75-bdf9-4bd69aa0fc0b', 'Çanta Albayraklar Plajı'),
  ('f4cdff2e-2de4-4dce-84af-54d18cdb61ef', 'Kumluk Halk Plajı'),
  ('ec6b934b-8f4a-4221-90f0-27fd4a7c1ad8', 'Karaburun Öndeniz Plajı (Batı)')
) as v(id, new_name)
where p.id = v.id;
