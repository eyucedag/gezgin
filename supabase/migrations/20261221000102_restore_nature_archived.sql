-- Re-publishes the 5 nature places archived by 0099 (project owner's decision after a re-check, 2026-12-21): the archive reasons
-- did not hold up. Kasatura Körfezi is an official nature reserve (1987, ~315 ha); İstanbul Kelebek Çiftliği is an open attraction;
-- the three cycling paths had no evidence against them (Palamut Deresi and Ayazma Dere Kenarı had an earlier "keep for now" decision).
with back as (
  update public.places set status = 'published'
  where status = 'archived'
    and id in ('2ef2672e-63ba-4823-95dc-7c8bb8378b91', -- İstanbul Kelebek Çiftliği
               '90abdf27-b46e-487c-ba76-3ee81160eac6', -- Kasatura Körfezi Doğa Koruma Alanı
               'd4b64a2c-fe48-418a-a596-69e6793a8af1', -- Palamut Deresi Kenarı Bisiklet Yolu
               '98d0b745-0525-49e1-95a2-7ec2fab8ae93', -- Ayazma Dere Kenarı Bisiklet Yolu
               'a08bcc7f-493f-4233-a590-096409600a18') -- Harem Sahili Bisiklet Yolu
  returning id
)
insert into public.moderation_logs (entity_type, entity_id, action, from_status, to_status, note)
select 'place', id::text, 'admin_restore_place', 'archived', 'published', 'nature review re-check 2026-12-21' from back;
