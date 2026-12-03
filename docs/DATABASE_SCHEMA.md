# Gezgin Ekosistemi — Veritabanı Şeması

> **Durum:** Aşama 0 mantıksal model — **onaylandı (2026-11-29)**. SQL migration'ları Aşama 1'de onaydan sonra yazılacak.
> Postgres 15+ · PostGIS · pg_trgm · unaccent · tüm tablolarda RLS açık.

---

## 1. Genel Kurallar

- **PK:** `uuid` (`gen_random_uuid()`). Çevrimdışı oluşturulan kayıtlar için istemci UUID üretebilir. Katalog tablolarında `smallint`/`text slug` kullanılır.
- **Zaman:** her tabloda `created_at timestamptz not null default now()`, `updated_at` (trigger ile güncellenir). Silme gereken yerlerde `deleted_at` (soft delete).
- **Kullanıcı:** `auth.users` Supabase'e aittir. **`public.users` tablosu oluşturulmaz.** Tüm FK'lar `profiles.id` (= `auth.users.id`) üzerinden kurulur.
- **Coğrafi:** `geography(Point, 4326)` + GiST indeks. Çizgiler `geography(LineString, 4326)`.
- **Durum alanları:** Postgres `enum`. Sık değişebilecek listeler (kategori, beceri, ürün kategorisi) ise lookup tablosu.
- **Çeviri:** katalog tablolarında `name_key` (i18n anahtarı) veya `translations jsonb` (`{"tr": "...", "en": "..."}`).
- **Yetki yardımcıları** (`SECURITY DEFINER`, `search_path` sabit): `auth_has_role(role)`, `is_conversation_member(conv_id)`, `is_blocked_between(a, b)`.
- **Yazma kısıtları:** durum makinesi alanları (`status`, `verification_status`, `role`) istemciden güncellenemez. Yalnızca RPC fonksiyonları değiştirir.

---

## 2. ER Diyagramı (v1 çekirdek)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    PROFILES ||--o{ USER_ROLES : has
    PROFILES ||--o{ PROFILE_VERIFICATIONS : requests
    PROFILES ||--o{ PROFILE_SOCIAL_LINKS : has

    CATEGORIES ||--o{ SUBCATEGORIES : contains
    SUBCATEGORIES ||--o{ ATTRIBUTE_DEFINITIONS : defines
    SUBCATEGORIES ||--o{ PLACES : classifies
    PLACES ||--o{ PLACE_ATTRIBUTES : has
    ATTRIBUTE_DEFINITIONS ||--o{ PLACE_ATTRIBUTES : typed_by
    PLACES ||--o{ PLACE_PHOTOS : has
    PLACES ||--o{ PLACE_SOURCES : cited_by
    DATA_SOURCES ||--o{ PLACE_SOURCES : provides
    PLACES ||--o{ PLACE_REVIEWS : receives
    PLACES ||--o{ PLACE_CONDITION_REPORTS : receives
    PLACES ||--o{ PLACE_REPORTS : flagged_by
    PLACES ||--o{ PLACE_UPDATES : proposed_for
    PLACE_SUBMISSIONS |o--o| PLACES : "becomes / merges into"
    PROFILES ||--o{ PLACE_SUBMISSIONS : submits
    PROFILES ||--o{ SAVED_PLACES : saves
    PROFILES ||--o{ VISITED_PLACES : visits
    PLACES ||--o{ SAVED_PLACES : ""
    PLACES ||--o{ VISITED_PLACES : ""

    PROFILES ||--o{ ROUTES : owns
    ROUTES ||--o{ ROUTE_WAYPOINTS : ordered
    PLACES |o--o{ ROUTE_WAYPOINTS : references
    ROUTES |o--o{ JOURNEYS : followed_by
    PROFILES ||--o{ JOURNEYS : travels
    JOURNEYS ||--o{ JOURNEY_TRACK_POINTS : records
    JOURNEYS ||--o{ JOURNEY_STOPS : reaches
    ROUTE_WAYPOINTS ||--o{ JOURNEY_STOPS : ""
    ROUTES ||--o{ OFFLINE_PACKAGES : packaged_as

    SKILL_CATEGORIES ||--o{ SKILLS : groups
    SKILLS ||--o{ USER_SKILLS : ""
    PROFILES ||--o{ USER_SKILLS : has
    USER_SKILLS ||--o{ USER_SKILL_EVIDENCE : proves

    PROFILES ||--o{ BLOG_POSTS : writes
    BLOG_POSTS ||--o{ BLOG_POST_MEDIA : has
    BLOG_POSTS ||--o{ BLOG_POST_PLACES : tags
    BLOG_POSTS ||--o{ BLOG_COMMENTS : has
    ROUTES |o--o{ BLOG_POSTS : linked

    CONVERSATIONS ||--o{ CONVERSATION_MEMBERS : has
    PROFILES ||--o{ CONVERSATION_MEMBERS : joins
    CONVERSATIONS ||--o{ MESSAGES : contains
    PROFILES ||--o{ MESSAGE_REQUESTS : sends
    LISTINGS |o--o{ CONVERSATIONS : about
    PROFILES ||--o{ LISTINGS : posts
    LISTINGS ||--o{ LISTING_PHOTOS : has

    PROFILES ||--o{ NOTIFICATIONS : receives
    PROFILES ||--o{ NOTIFICATION_PREFERENCES : configures
    PROFILES ||--o{ PUSH_TOKENS : registers
    PROFILES ||--o{ LOCATION_SHARES : shares
    PROFILES ||--o| LIVE_LOCATIONS : current

    MODERATION_REQUESTS ||--o{ MODERATION_LOGS : audited_by
    PROFILES ||--o{ USER_BLOCKS : blocks
    PROFILES ||--o{ CONTENT_REPORTS : reports
```

---

## 3. Tablolar

> **Uygulamadaki farklar (Aşama 2b, 2026-12-01):** kategori ve alt kategoriler `slug` (text) birincil anahtarlıdır; yer bilgi alanları ayrı `place_attributes` tablosu yerine `places.attributes` jsonb alanında tutulur ve `attribute_definitions` kataloğuna göre sunucuda doğrulanır (alan bazında kaynak ihtiyacı doğarsa tabloya geçilir). Katalog verisi `packages/shared/src/catalog.ts`'ten üretilir.

Kısaltmalar: **PK** birincil anahtar · **FK** yabancı anahtar · **IX** indeks · **RLS** satır güvenliği özeti. Tüm tablolarda `created_at` / `updated_at` vardır, tekrar yazılmadı.

### 3.1 Kimlik ve profil

**profiles**
- `id uuid PK FK→auth.users(id) on delete cascade`
- `username citext unique not null` (3–30 karakter, `^[a-z0-9_.]+$`), `display_name text`, `bio text (≤ 1000)`
- `avatar_path text`, `cover_path text`
- `languages text[]` (ISO 639-1), `travel_styles travel_style[]`, `interests text[]`
- `home_region text null`. Serbest metin, koordinat tutulmaz
- `visibility profile_visibility` (`public` | `members` | `private`)
- `messaging_policy` (`everyone` | `verified_only` | `nobody`)
- `stats_visibility jsonb` (`{"total_distance": true, "countries": false, ...}`)
- `trust_score int default 0`. Gizli, yalnızca sunucu yazar
- `is_verified boolean`. Trigger ile `profile_verifications` tablosundan türetilir
- `locale text default 'tr'`, `deleted_at`
- IX: `username` (unique), `username gin_trgm_ops`
- RLS: okuma `visibility` kuralına göre (engellenenler göremez). Güncelleme yalnızca sahibi yapabilir, `trust_score` ve `is_verified` kolonları hariç (kolon seviyesinde yetki).

**user_roles**: `user_id FK, role app_role` (`traveler`, `verified_traveler`, `moderator`, `admin`, `business_owner`[v2]). PK (`user_id`, `role`). RLS: kullanıcı yalnızca kendi rolünü okur. Yazma yalnızca `admin` RPC ile yapılır. Misafir bir rol değildir, oturum yokluğudur.

**profile_verifications**: `id, user_id FK, method` (`email` | `phone` | `community` | `document`), `status` (`pending` | `approved` | `rejected` | `expired`), `evidence_path` (özel bucket), `reviewed_by FK, reviewed_at, expires_at, notes`. RLS: sahibi kendi kaydını, moderatör tümünü görür.

**profile_social_links**: `id, user_id FK, kind, url`. URL doğrulaması `https://` ile yapılır.

### 3.2 Kategoriler ve dinamik alanlar

**categories**: `id smallint PK, slug unique` (`accommodation`, `travel_needs`, `nature`, `culture`, `work`, `emergency`), `name_key, icon_key, color_token, sort_order, is_active bool, release_phase` (`v1` | `v2`), `is_emergency bool`. `work` → `is_active=false`. RLS: herkes okur, admin yazar.

> "Gezgin Keşifleri" bir kategori değildir. `places.origin = 'traveler'` üzerinden çalışan bir **kaynak filtresidir**.

**subcategories**: `id smallint PK, category_id FK, slug unique, name_key, icon_key, color_token, sort_order, is_active, dedupe_radius_m int`.

**attribute_definitions**: alt kategoriye özel dinamik alanların tanımı.
`id, subcategory_id FK null` (null ise ana kategoriye ya da tüm kategorilere uygulanır), `category_id FK null, key text` (ör. `potability`, `caravan_suitable`, `opening_hours`, `fee`), `data_type` (`boolean` | `enum` | `int` | `numeric` | `text` | `opening_hours` | `money`), `options jsonb, is_required, requires_official_source bool` (su içilebilirliği için `true`), `sort_order`. Unique (`subcategory_id`, `key`).

**place_attributes**: `place_id FK, attribute_id FK, value jsonb, source_id FK→place_sources null, verified_at, updated_by`. PK (`place_id`, `attribute_id`). Değerler her özellik için ayrı kaynak taşıyabilir. Örneğin "ücretli: resmî kaynak, internet: gezgin beyanı". Bir trigger `requires_official_source = true` olan bir alana resmî kaynak olmadan `potable` yazılmasını engeller.

### 3.3 Yerler

**places**
- `id uuid PK`, `subcategory_id FK not null`, `category_id FK not null` (trigger ile denormalize edilir, filtre hızı için)
- `name text not null, slug, description text`
- `location geography(Point,4326) not null`, `geometry geography null` (rota/alan tipi yerler için LineString/Polygon)
- `address text, admin_area_id FK→admin_areas null, country_code char(2)`
- `origin place_origin` (`official` | `open_data` | `business` | `traveler` | `staff`)
- `contributed_by FK→profiles null` (hesap silinirse null → "anonim gezgin")
- `status place_status` (`published` | `hidden` | `archived` | `merged`), `merged_into_id FK→places null`
- `sensitivity` (`public` | `approximate` | `restricted`)
- `last_verified_at, verification_level` (`unverified` | `community` | `moderator` | `official`)
- `rating_avg numeric(2,1), rating_count int, photo_count int` (trigger ile güncellenen önbellek kolonları)
- `search tsvector` (generated: name + description, unaccent)
- `business_id uuid null` (v2 için ayrılmış. FK v2'de eklenecek)
- IX: `GIST(location)`, `(category_id, subcategory_id) where status='published'`, `(origin) where status='published'`, `GIN(search)`, `GIN(name gin_trgm_ops)`
- RLS: `published` ve `sensitivity <> 'restricted'` herkese açık. **Ancak tablo doğrudan değil, `places_public` view/RPC üzerinden okunur.** Bu katman `approximate` kayıtların koordinatını bulanıklaştırır. Doğrudan yazma yoktur: yerler yalnızca moderasyon ve içe aktarma fonksiyonlarıyla oluşur.

**place_photos**: `id, place_id FK, uploaded_by FK, storage_path, thumb_path, width, height, blurhash, status` (`pending` | `approved` | `rejected`), `taken_at, sort_order`. IX (`place_id`, `status`).

**data_sources**: admin tarafından yönetilen kaynak kataloğu. `id, name, kind` (`municipality` | `ministry` | `national_park` | `tourism_authority` | `cultural_institution` | `public_agency` | `open_data` | `business` | `traveler`), `homepage_url, license, is_official bool`.

**place_sources**: `id, place_id FK, data_source_id FK null, source_url, external_ref` (ör. OSM node id), `retrieved_at, verified_by FK null, verified_at, notes`.

**place_reviews**: `id, place_id FK, user_id FK, rating smallint check 1..5, body text, visited_on date, status`. Unique (`place_id`, `user_id`).

**place_condition_reports** *(listede yoktu, "güncel durum bildirimleri" için ekledim)*: `id, place_id FK, user_id FK, condition` (`open` | `closed` | `dry` | `crowded` | `damaged` | `unsafe` | `other`), `note, observed_at, expires_at` (varsayılan +14 gün). IX (`place_id`, `expires_at`).

**place_reports** (hatalı bilgi): `id, place_id FK, reporter_id FK, reason_code, details, status` (`open` | `resolved` | `dismissed`), `resolved_by`.

**place_updates** (güncelleme önerisi): `id, place_id FK, proposer_id FK, changes jsonb` (alan → yeni değer), `evidence_url, status` (moderasyon durumlarıyla aynı enum), `reviewed_by`.

**place_submissions**: `id, submitter_id FK, status submission_status` (`draft` | `pending_review` | `in_review` | `changes_requested` | `approved` | `rejected` | `archived`), `subcategory_id, name, description, location, attributes jsonb, visited_on, official_source_url, notes, has_photos bool, priority int, duplicate_candidates uuid[], resulting_place_id FK null, locked_by, locked_until, reviewer_feedback`. IX: `(status, priority desc)`, `GIST(location)`. RLS: sahibi kendi kayıtlarını görür ve yalnızca `draft`/`changes_requested` durumundayken düzenleyebilir. Moderatörler tümünü görür.

**saved_places**: PK (`user_id`, `place_id`), `list_name text null`. **visited_places**: `id, user_id, place_id, visited_on, source` (`manual` | `journey`), `journey_id null`. Unique (`user_id`, `place_id`, `visited_on`).

> **Uygulandı (2026-12-01, migration 0008–0009), plandan farklar:**
> - `place_reviews`: `visited_on` yok, `updated_at` var. `status` değerleri: `published` | `hidden`. Yazma yalnızca `upsert_review` / `delete_my_review` ile.
> - `place_reports`: `reason` enum (`closed_permanently` | `wrong_location` | `wrong_info` | `duplicate` | `dangerous` | `other`), `resolved_at` var. Durum yalnızca `admin_set_place_report_status` ile değişir (denetim kaydına yazılır).
> - `saved_places`: `list_name` henüz yok.
> - `visited_places`: PK (`user_id`, `place_id`), `visited_on`. `journey` bağlantısı rotalar aşamasında eklenecek.
> - Okuma RPC'leri: `place_rating`, `review_authors`, `search_places`, `nearby_places`, `places_by_ids`. Mesafe ve koordinatlar her zaman `private.public_point` (yaklaşık yerlerde yuvarlanmış nokta) üzerinden.

**admin_areas** (istatistik için): `id, country_code, level, name, geom geography(MultiPolygon)`. GIST indeksli, açık veriden içe aktarılır.

### 3.4 Rotalar ve yolculuklar

**routes**: `id, owner_id FK, title, travel_mode` (`walking` | `cycling` | `motorcycle` | `car` | `caravan` | `public_transport` | `hitchhiking` | `mixed`), `planned_start date, planned_end date, notes, visibility` (`private` | `link` | `public`), `geometry geography(LineString) null, distance_m int, duration_s int, routing_provider text, routed_at, version int`. IX `(owner_id)`, `GIST(geometry)`. RLS: sahibi tam yetkili. `public` rotaları herkes okuyabilir. Paylaşılan rotalar okuyucuya kopyalanabilir.

**route_waypoints**: `id, route_id FK cascade, position int, place_id FK null, location geography(Point) not null, label, kind` (`start` | `stop` | `end` | `accommodation` | `need` | `discovery`), `notes, leg_distance_m, leg_duration_s, planned_date`. Unique (`route_id`, `position`) **deferrable** (sıralama değişikliği tek transaction'da yapılabilsin diye).

**journeys**: `id, user_id FK, route_id FK null, status` (`active` | `paused` | `completed` | `cancelled`), `started_at, ended_at, start_location, end_location, gps_distance_m int, manual_distance_m int null, moving_time_s, elapsed_time_s, track_simplified geography(LineString), keep_track_history bool`. Bir trigger kullanıcı başına en fazla bir `active` yolculuk olmasını sağlar (partial unique index).

**journey_track_points**: `journey_id FK, recorded_at, location geography(Point), accuracy_m real, speed_mps real, altitude_m real`. PK (`journey_id`, `recorded_at`). En büyük tablo olacağı için aylık **partition** (`recorded_at`) uygulanır ve saklama politikası (ör. 12 ay ya da kullanıcı tercihi) belirlenir. RLS: yalnızca sahibi.

**journey_stops**: `journey_id, waypoint_id, reached_at, method` (`auto` | `manual`). PK (`journey_id`, `waypoint_id`).

**offline_packages**: `id, user_id, route_id, version, bbox geometry, buffer_m, min_zoom, max_zoom, size_bytes, tile_source, created_at`. Asıl dosyalar cihazdadır. Bu tablo yalnızca cihazlar arası liste ve paket güncelliği uyarısı için tutulur (opsiyonel, açık karar).

### 3.5 Beceriler

**skill_categories**: `id, slug, name_key, icon_key`. **skills**: `id, category_id FK, slug, name_key`. Katalog normalize edildiği için v2'deki iş ilanı eşleştirmesi bu kimlikler üzerinden yapılır.

**user_skills**: `id, user_id FK, skill_id FK null, custom_name text null` (katalogda olmayan beceri için), `level` (`beginner` | `intermediate` | `advanced` | `expert`), `description, open_to_share bool, open_to_teach bool, verification_status` (`self_declared` | `pending` | `document_verified`), `sort_order`. Check: `skill_id` ya da `custom_name` dolu olmalı.

**user_skill_evidence**: `id, user_skill_id FK, kind` (`certificate` | `portfolio` | `photo`), `storage_path, is_public bool, reviewed_by, reviewed_at`. Sertifikalar özel bucket'ta tutulur.

### 3.6 Blog

**blog_posts**: `id, author_id FK, title, slug, body jsonb` (yapısal blok formatı; HTML saklanmaz → XSS riski azalır), `excerpt, cover_path, status` (`draft` | `published` | `hidden` | `deleted`), `route_id FK null, tags text[], published_at, search tsvector`. IX `(status, published_at desc)`, `GIN(tags)`, `GIN(search)`.

**blog_post_media**: `id, post_id, storage_path, thumb_path, caption, sort_order`. **blog_post_places**: PK (`post_id`, `place_id`).

**blog_comments**: `id, post_id FK, author_id FK, parent_id FK null` (tek seviye yanıt), `body ≤ 2000, status`. RLS: engelleme ilişkisi varsa yorum oluşturulamaz.

**saved_posts**: PK (`user_id`, `post_id`).

### 3.7 Mesajlaşma

**conversations**: `id, kind conversation_kind` (v1: `direct` | `system`; v2: `listing`, `business`, `work`), `listing_id FK null, created_by, last_message_at`. Check: `kind='listing'` ise `listing_id` dolu olmalı.

**conversation_members**: PK (`conversation_id`, `user_id`), `role, last_read_message_id, last_read_at, archived_at, muted_until, joined_at`.

**messages**: `id, conversation_id FK, sender_id FK, kind` (`text` | `photo` | `location` | `route` | `listing` | `system`), `body text ≤ 4000, payload jsonb` (ör. `{route_id}`, `{lat,lng,approximate}`), `media_path, edited_at, deleted_at`. IX `(conversation_id, created_at desc)`. RLS: okuma ve yazma yalnızca `is_conversation_member()` ise, gönderen = `auth.uid()` olmalı ve aralarında engelleme olmamalı.

**message_requests**: `id, sender_id, recipient_id, first_message text ≤ 1000, context` (`profile` | `listing`), `listing_id null, status` (`pending` | `accepted` | `declined` | `blocked`), `responded_at, conversation_id null`. Unique partial (`sender_id`, `recipient_id`) `where status='pending'`. Kabul edilince RPC konuşmayı oluşturur.

> **Mesaj kutusu bölümleri** sorguyla üretilir: Gezgin = `kind='direct'` · İstekler = `message_requests` · Sistem = `kind='system'` · (v2) Takas = `kind='listing'`.

### 3.8 İlanlar — **v2** (v1'de oluşturulmaz, tasarım ileride kullanılmak üzere korunuyor)

**listing_categories**: `id, slug, name_key, is_prohibited bool`.
**listings**: `id, owner_id FK, title, description, category_id FK, listing_type` (`swap` | `sale` | `free` | `handmade` | `local_produce`), `price_amount numeric null, currency char(3) default 'TRY', swap_expectation text, approx_location geography(Point)` (sunucuda yaklaşık 1 km ızgaraya oturtulur), `area_label, delivery_methods text[]` (`in_person` | `shipping` | `pickup`), `status` (`pending_review` | `active` | `reserved` | `closed` | `hidden` | `rejected`), `expires_at`. IX `GIST(approx_location)`, `(status, created_at desc)`.
**listing_photos**: `id, listing_id, storage_path, thumb_path, sort_order`.

### 3.9 Bildirimler ve konum paylaşımı

**notifications**: `id, user_id FK, type notification_type`, `channel` (`social` | `system` | `safety`), `title_key, body, data jsonb, read_at`. IX `(user_id, created_at desc) where read_at is null`. Yalnızca sunucu fonksiyonları ekleme yapar.
**notification_preferences**: PK (`user_id`, `type`), `in_app bool, push bool`. `safety` kanalındaki resmî uyarılar kapatılamaz, yalnızca sessize alınabilir (açık karar).
**push_tokens** *(eklendi)*: `id, user_id, expo_token unique, platform, device_label, last_seen_at`.
**safety_alerts** *(eklendi, resmî uyarılar için)*: `id, title, body, source_name, source_url, published_at, valid_from, valid_until, area geography(MultiPolygon) null, severity, created_by`.

**location_shares**: `id, owner_id, recipient_id, mode` (`precise` | `approximate`), `kind` (`one_time` | `live`), `interval_s int null, starts_at, expires_at not null, revoked_at`. Check: `expires_at - starts_at <= interval '7 days'` (öneri).
**live_locations**: PK `user_id`, `location, accuracy_m, updated_at`. Yalnızca aktif bir paylaşım varken yazılır, paylaşım bitince silinir. Geçmiş tutulmaz. RLS: alıcı ancak aktif ve süresi dolmamış bir `location_shares` kaydı varsa okuyabilir. `approximate` modunda değer sunucu fonksiyonuyla bulanıklaştırılır.

### 3.10 Acil durum

**emergency_numbers**: `id, country_code, service` (`general` | `health` | `police` | `gendarmerie` | `fire` | `disaster` | `coast_guard` | `other`), `number, label_key, priority, source_url, verified_at, verified_by`. Herkes okur. Uygulama paketine de gömülür.
**user_emergency_contacts** *(opsiyonel, açık karar)*: `id, user_id, name, phone, relation`. Yalnızca sahibi erişir.

> ⚠️ Türkiye numaraları (112 ve diğer kurumlar) yayından önce resmî kaynaktan **doğrulanacak** ve `source_url` alanına yazılacak. Seed dosyasında doğrulanmamış numara bulunmayacak.

### 3.11 Moderasyon ve güvenlik

**moderation_requests** (genel kuyruk): `id, entity_type` (`place_submission` | `place_update` | `place_photo` | `place_report` | `blog_post` | `blog_comment` | `listing` | `profile_verification` | `user` | `message`), `entity_id uuid, reason, priority, status, assigned_to, locked_until, resolved_at`. IX `(status, priority desc, created_at)`.
**moderation_logs**: `id bigint identity, actor_id, entity_type, entity_id, action, from_status, to_status, reason_code, note, metadata jsonb, created_at`. **Yalnızca ekleme yapılabilir:** UPDATE ve DELETE tüm rollerden geri alınır, bir trigger da bunu engeller.
**content_reports** (`user_reports` genelleştirildi: kullanıcı, blog, yorum, ilan, mesaj): `id, reporter_id, entity_type, entity_id, reason_code` (`spam` | `fraud` | `harassment` | `prohibited_item` | `misinformation` | `privacy` | `other`), `details, status`. Unique (`reporter_id`, `entity_type`, `entity_id`). Mesaj bildirilirken o mesajın kopyası moderatöre görünür hâle gelir, başka içerik açılmaz.
**user_blocks**: PK (`blocker_id`, `blocked_id`). Check: `blocker_id <> blocked_id`.
**rate_limit_events** *(eklendi)*: `user_id, action, created_at`. Kayıt eklemeden önce kontrol yapan fonksiyonla birlikte kullanılır (§5).
**account_deletion_requests**, **data_export_requests** *(eklendi)*: `user_id, status, requested_at, completed_at, file_path`.
**consents** *(eklendi, KVKK)*: `user_id, consent_type` (`terms`, `privacy_notice`, `location`, `cross_border_transfer`, `marketing`), `version, granted_at, revoked_at`.

---

### 3.12 Beceriler ve seyahat istatistikleri (migration 0021–0023)
- `profiles.skills` (hazır liste, ≤10, `profiles_skills_allowed`), `profiles.custom_skills` (≤3, 2–40 karakter), `profiles.show_travel_stats`.
- `admin_areas` (code, level 0 ülke / 1 il, country_code, name_tr, geom MultiPolygon 4326): Natural Earth'ten üretilir, doğrudan okunamaz.
- RPC: `profile_skills(uuid)`, `profile_travel_stats(uuid)` (yalnızca "Gittim" yerleri; sahibi her zaman, diğerleri profil görünürlüğü + `show_travel_stats` ile).

### 3.13 Mesajlaşma (migration 0024)
- `conversations` (user_a < user_b, status active/request/declined, requested_by, last_message_at, read_tick), `conversation_members` (last_read_at, cleared_at; doğrudan okunamaz), `messages` (id cihazdan, kind, body ≤4000, deleted_at).
- RPC: `message_permission`, `send_message`, `respond_message_request`, `mark_conversation_read`, `delete_message`, `clear_conversation`, `my_conversations`, `conversation_detail`, `conversation_with`, `unread_message_count`. `profiles.show_read_receipts`; istek izni `profiles.messaging_policy` (everyone = istek açık, nobody = kapalı).

### 3.14 Mesaj ekleri (migration 0025)
- `messages.kind` text/photo/location; `photo_path` (gönderenin klasörü), `photo_width/height`, `lng/lat`, `place_id`, `location_label`. Kova: `message-photos` (özel, 5 MB, JPEG; okuma `private.can_read_message_object`).
- RPC: `send_photo_message`, `send_location_message`; ortak yol `private.conversation_for_send` + `private.after_send`.

### 3.15 Telefon bildirimleri (migration 0026)
- `push_tokens` (token, user_id, platform), `push_outbox` (user_id, kind, data, sent_at, attempts, last_error); ikisi de doğrudan okunamaz. `profiles.push_prefs` (messages/follows/comments/places/location/admin; eksik = açık), `profiles.push_show_preview`.
- RPC: `register_push_token`, `unregister_push_token` (`my_push_status` 0043'te kaldırıldı). `private.queue_push` (pg_net + Vault), tetikleyiciler `notifications_push`, `messages_push`.

### 3.16 Şikâyet ve moderasyon (migration 0027)
- `content_reports` (target_kind user/post/comment/message, target_id, target_user_id, reason enum `content_report_reason`, details, snapshot, status, action, admin_note); doğrudan okunamaz. `profiles.restricted_until`, `profiles.suspended_at`.
- RPC: `report_content`, `my_account_status`, `admin_content_reports`, `admin_resolve_report`, `admin_reinstate_user`. Tetikleyiciler `*_check_can_write` (P0403).

### 3.17 Etiketler, rota mesajı, sohbet arşivi (migration 0041)
- `post_tags` (post_id, tag; doğrudan okunamaz): gönderi metnindeki `#etiket`ler, `posts_sync_tags` tetikleyicisiyle eklemede ve düzenlemede güncellenir. Kural `private.hashtags_of` = `packages/shared/src/hashtags.ts` (2–40 karakter, Türkçe harfler, tr-TR küçük harf, en çok 10). RPC `tag_posts(tag, before, limit)`.
- `messages.kind` + `route`; `route_id` (rota silinince boşalır), `route_snapshot` (başlık, ulaşım, tarihler, duraklar; not/bütçe/liste yok), `location_label` = rota adı. Mesaj silinince kopya da silinir (`messages_clear_route`). RPC `send_route_message` (sahip ya da üye gönderebilir).
- `conversation_members.archived_at`; RPC `archive_conversation(id, bool)`. `my_conversations` / `conversation_detail` `archived` döndürür (arşivden sonra yeni mesaj gelince false).

### 3.18 Web yönetim: kullanıcılar, değerlendirmeler, yer birleştirme (migration 0042)
- RPC (yalnızca admin): `admin_find_users(query)` (roller, rozet, askı/kısıtlama; e-posta yok), `admin_reviews(status, query, before)`, `admin_set_review_status(id, published|hidden, note)`, `admin_find_places(query)`, `admin_merge_place(source, target, note)`. Hepsi `moderation_logs`'a yazar.
- Birleştirme: kopya yer `status = 'merged'`, `merged_into_id = asıl`; kaydetme/ziyaret/değerlendirme (kişi başına tek kayıt kuralıyla), fotoğraflar, rota duraklarının ve mesajların yer bağlantısı taşınır; çakışan kayıtlar kopyada kalır. Silme yok.
- `upsert_review` artık gizli değerlendirmeyi yeniden yayınlamaz; `place_reviews.updated_at` yalnızca puan/metin/adsızlık değişince güncellenir (`private.place_reviews_touch`).

## 4. Storage Bucket'ları

| Bucket | Erişim | Limit | Not |
|---|---|---|---|
| `avatars` | Genel okuma | 2 MB, jpeg/png/webp | Yol: `{user_id}/...` |
| `place-photos` | Genel okuma (onaylı) | 8 MB | Onaydan sonra `submission-photos` bucket'ından taşınır |
| `submission-photos` | Özel (sahibi + moderatör) | 8 MB | — |
| `blog-media` | Genel okuma (yayında olanlar) | 8 MB | — |
| `listing-photos` | Genel okuma | 8 MB | — |
| `message-media` | Özel, signed URL (kısa süreli) | 8 MB | Yalnızca konuşma üyeleri |
| `verification-docs` | Özel (yalnızca moderatör) | 10 MB | Kısa saklama süresi |
| `skill-evidence` | Özel / seçimli genel | 10 MB | — |

İstemci yüklemeden önce görseli ≤ 2048 px boyutuna indirir, EXIF'i temizler ve 400 px'lik bir thumbnail üretir.

---

## 5. Kritik Sunucu Fonksiyonları (RPC)

`places_in_view` · `place_detail` · `search_places` · `find_duplicate_candidates` · `submit_place` · `moderate_submission(action, reason)` · `merge_places` · `reorder_waypoints` · `start_journey` / `pause` / `resume` / `complete` · `ingest_track_points(batch)` · `send_message_request` / `respond_message_request` · `start_listing_conversation` · `share_location` / `revoke_location_share` · `assign_role` (yalnızca admin) · `check_rate_limit(action)`.

Hepsi Zod ile eşleşen girdi doğrulaması yapar, `auth.uid()` kontrol eder ve gerekirse moderasyon logu yazar.

---

## 6. v2'ye Hazırlık

```mermaid
erDiagram
    PROFILES ||--o{ BUSINESSES : "owns (ayrı profil)"
    BUSINESSES |o--o| PLACES : "konumlanır"
    BUSINESSES ||--o{ BUSINESS_CLAIMS : "sahiplenme"
    BUSINESSES ||--o{ BUSINESS_VERIFICATIONS : ""
    BUSINESSES ||--o{ WORK_LISTINGS : posts
    PROFILES ||--o{ WORK_LISTINGS : "bireysel ilan da olabilir"
    WORK_LISTINGS ||--o{ WORK_LISTING_SKILLS : requires
    SKILLS ||--o{ WORK_LISTING_SKILLS : ""
    WORK_LISTINGS ||--o{ WORK_APPLICATIONS : receives
    PROFILES ||--o{ WORK_APPLICATIONS : applies
    WORK_APPLICATIONS }o--o{ USER_SKILLS : "beceri kanıtı"
```

v1'de bu tablolar oluşturulmaz. Hazırlık şunlardan ibarettir: `app_role.business_owner`, `conversation_kind` içine `business`/`work` değerlerinin eklenmesi (Postgres enum'a değer eklemek geriye uyumludur), `places.business_id` kolonu, `categories.work` (pasif) ve normalize `skills` kataloğu. `work_listings` tablosunda çalışma koşulları (`pay`, `duration`, `accommodation`, `meals`, `insurance`, `obligations`) zorunlu alanlar olacak.
