# Gezgin Ekosistemi — Sistem Mimarisi

> **Durum:** Aşama 0 — **onaylandı (2026-11-29)**. Temel mimari, proje sahibinin onayı olmadan değiştirilmez.
> Fiyat ve lisans bilgileri bilgi birikimime dayanıyor ve bu oturumda çevrimiçi doğrulanmadı. Her biri karar öncesinde sağlayıcının güncel sayfasından teyit edilmeli.

---

## 1. Önerilen Teknik Mimari

```
┌──────────────────────────── Mobil (iOS / Android) ────────────────────────────┐
│ Expo (dev build) + React Native + TypeScript + Expo Router                     │
│ UI: tasarım token'ları · i18next · Zod · TanStack Query · Zustand              │
│ Harita: @maplibre/maplibre-react-native  ──▶ Vektör karo sağlayıcısı (PMTiles) │
│ Yerel: expo-sqlite (çevrimdışı veri + outbox) · expo-secure-store (oturum)     │
│ Konum: expo-location + expo-task-manager (arka plan)                           │
│ Bildirim: expo-notifications                                                    │
└───────────────┬───────────────────────────────────────────────┬───────────────┘
                │ HTTPS (publishable key + kullanıcı JWT)        │ WSS
┌───────────────▼───────────────── Supabase ─────────────────────▼──────────────┐
│ Auth · PostgREST (RLS) · RPC fonksiyonları · Realtime · Storage                │
│ PostgreSQL + PostGIS + pg_trgm + unaccent                                      │
│ Edge Functions: routing-proxy, geocode-proxy, push-dispatch, data-export,      │
│                 account-deletion, image-pipeline (opsiyonel)                   │
└───────────────┬────────────────────────────────────────────────────────────────┘
                │ sunucu-sunucu (gizli anahtarlar yalnızca burada)
     Rota sağlayıcısı · Geocoding sağlayıcısı · Expo Push Service

┌──────────── Web yönetim paneli (ayrı uygulama, aynı Supabase) ────────────┐
│ React (Next.js veya Vite) · rol kontrolü RLS + sunucu fonksiyonlarıyla     │
└────────────────────────────────────────────────────────────────────────────┘
```

### 1.1 Depo yapısı (öneri: monorepo)

```
gezgin-ekosistemi/
├── apps/
│   ├── mobile/          # Expo uygulaması
│   └── admin/           # Web moderasyon/yönetim paneli
├── packages/
│   ├── shared/          # Zod şemaları, tipler, kategori sabitleri, i18n anahtarları
│   └── design-tokens/   # Renk, tipografi, boşluk token'ları (mobil + web)
├── supabase/
│   ├── migrations/      # SQL migration'ları (tek doğruluk kaynağı)
│   ├── functions/       # Edge Functions
│   ├── seed/            # Yalnızca geliştirme amaçlı SAHTE veri (açıkça işaretli)
│   └── tests/           # RLS ve fonksiyon testleri (pgTAP)
└── docs/
```

Paket yöneticisi önerisi: pnpm workspaces. Supabase tiplerini `supabase gen types` ile `packages/shared` içine üretiriz.

---

## 2. Teknoloji Değerlendirmesi

| Alan | Senin önerin | Değerlendirme | Sonuç |
|---|---|---|---|
| Mobil | React Native + Expo | Tek kod tabanı, EAS ile bulutta iOS derlemesi (Mac gerekmez), OTA güncellemeler. **MapLibre ve arka plan konumu Expo Go'da çalışmaz, development build gerekir** | ✅ Uygun |
| Dil | TypeScript | `strict` mod | ✅ |
| Navigasyon | Expo Router | Dosya tabanlı, derin bağlantı desteği hazır | ✅ |
| Backend | Supabase | Postgres + PostGIS + RLS + Auth + Storage + Realtime tek pakette. Açık kaynak, gerekirse kendi sunucuna taşınabilir (vendor lock-in düşük) | ✅ |
| Coğrafi | PostGIS | `geography(Point,4326)` + GiST indeks, `ST_DWithin`, kümeleme | ✅ |
| Harita | MapLibre + OSM tabanlı sağlayıcı | Açık kaynak (BSD), offline pack desteği var. Asıl karar karo sağlayıcısı (§3) | ✅ (sağlayıcı açık karar) |
| Çevrimdışı | SQLite | `expo-sqlite` yeterli. Senkronizasyon katmanını kendimiz yazmamız gerekiyor (§4.4) | ✅ (+ sync kararı) |
| Bildirim | Expo Notifications | Expo Push Service ücretsiz. APNs/FCM yapılandırması gerekir | ✅ |
| Doğrulama | Zod | Mobil, panel ve Edge Functions arasında paylaşılan şemalar | ✅ |
| Sunucu verisi | TanStack Query | Önbellek, yeniden deneme, çevrimdışı mutasyon kuyruğu | ✅ |
| Global durum | Zustand | Filtreler, aktif yolculuk, UI durumu | ✅ |

### 2.1 Eklenmesi gereken (yeni bağımlılık, onay gerekir)

| Paket | Neden | Ücret |
|---|---|---|
| `i18next`, `react-i18next`, `expo-localization` | Çoklu dil altyapısı | Ücretsiz |
| `react-native-reanimated`, `react-native-gesture-handler`, `@gorhom/bottom-sheet` | Detay sheet'i, mikro animasyonlar | Ücretsiz |
| `expo-image`, `expo-image-manipulator` | Önbellekli görsel, istemcide yeniden boyutlandırma + EXIF temizleme | Ücretsiz |
| `@shopify/flash-list` | Büyük listelerde sanallaştırma | Ücretsiz |
| `lucide-react-native` veya `phosphor-react-native` | Tutarlı ikon seti (açık karar) | Ücretsiz |
| `@turf/*` (seçili modüller) | İstemci tarafı mesafe, buffer, sadeleştirme | Ücretsiz |
| `react-native-mmkv` (opsiyonel) | Hızlı anahtar-değer önbellek | Ücretsiz |

### 2.2 Alternatifler (bilgi amaçlı, önermiyorum)

- **Mapbox (`@rnmapbox/maps`)**: En olgun çevrimdışı deneyimi sunar, ama SDK lisansı tescillidir ve ücretsiz kotası aşılınca kullanım başı ücret alınır. Bütçe hedefinle çelişiyor.
- **react-native-maps (Google/Apple)**: Kolay kurulur, ancak çevrimdışı karo desteği zayıftır, Google tarafı ücretlidir ve özel vektör stil esnekliği düşüktür.
- **Flutter**: Teknik olarak eşdeğer. Seçtiğin yığında kalmak daha doğru.
- **Firebase**: Coğrafi sorgular ve ilişkisel model (RLS) açısından Supabase'den zayıf.
- **PowerSync / ElectricSQL** (Supabase ile senkronizasyon katmanları): Çevrimdışı senkronizasyonu çok kolaylaştırır. PowerSync'in ücretsiz katmanı var ama ek bir hizmet bağımlılığı getirir. v1'de kendi outbox çözümümüzü öneriyorum, ihtiyaç büyürse yeniden değerlendiririz (açık karar).
- **Arka plan konumu için `react-native-background-geolocation` (Transistorsoft)**: Pil optimizasyonu `expo-location`'dan daha iyidir, ancak Android sürüm derlemesi için ücretli lisans gerekir. v1'de `expo-location` öneriyorum.

---

## 3. Harita ve Çevrimdışı Kullanım Stratejisi

> **Güncel uygulama (2026-12-01, proje sahibi kararı):** Aşama 2 boyunca harita, Expo Go'da çalışabilmesi için **MapLibre GL JS'in bir WebView içinde** çalıştırılmasıyla gösterilir (`apps/mobile/src/features/map`). Stil URL'leri ve GeoJSON katmanları MapLibre stil standardındadır; çevrimdışı harita ve arka plan konumu gerektiğinde (Aşama 3) yerel `@maplibre/maplibre-react-native`'e geçilecek ve development build kullanılacaktır. Karo sağlayıcısı: OpenFreeMap (koşullar 2026-12-01'de okundu: ücretsiz, ticari kullanım serbest, çevrimdışı indirme kurallı serbest, atıf zorunlu).

### 3.1 Karo (tile) sağlayıcısı — lisans kritik

| Seçenek | Maliyet | Çevrimdışı indirme | Not |
|---|---|---|---|
| `tile.openstreetmap.org` | Ücretsiz | ❌ **Yasak.** Kullanım politikası toplu indirmeyi ve yoğun uygulama trafiğini yasaklar | **Kullanılmayacak** |
| OpenFreeMap | Ücretsiz, anahtarsız | Politikası doğrulanmalı | SLA yok. Geliştirme ve erken dönem için uygun |
| MapTiler Cloud | Ücretsiz katman + ücretli planlar | Plan koşullarına bağlı, doğrulanmalı | Uydu katmanı ve geocoding sunar. Anahtar istemcide görünür (domain/bundle kısıtlamasıyla) |
| Stadia Maps | Ücretsiz katman + ücretli | Plan koşullarına bağlı | — |
| **Protomaps PMTiles, kendi depolamamızda** | Depolama + trafik maliyeti (düşük) | ✅ Karolar bizim olduğu için serbest (yalnızca ODbL atfı) | Türkiye çıkarımı birkaç GB. Rota koridoru paketleri sunucuda `pmtiles extract` ile üretilebilir |

**Önerim:** Geliştirmede OpenFreeMap ya da MapTiler ücretsiz katmanı, üretimde **kendi barındırdığımız PMTiles** (Supabase Storage veya Cloudflare R2 gibi çıkış ücreti olmayan bir obje depolama). Uzun vadede en ucuz ve lisans açısından en temiz yol bu. Ancak harita verisini periyodik güncellemek bizim sorumluluğumuza geçer. (Açık karar #2)

**Uydu görünümü:** Ücretsiz ve lisansı uygun yüksek çözünürlüklü uydu kaynağı pratikte yok. Sentinel-2 tabanlı açık mozaikler düşük çözünürlüklü (~10 m) ve lisans sürümüne göre koşulları değişiyor. Seçenekler: (a) v1'de uydu yok, (b) ücretli sağlayıcı (MapTiler vb.). Çevrimdışı uydu paketi her iki durumda da v1 dışında tutulmalı.

**Atıf:** "© OpenStreetMap katkıcıları" ve stil/karo sağlayıcısının atfı harita üzerinde görünür olmak zorunda.

### 3.2 Harita verisi (POI) ve lisans

- Uygulamanın kendi noktaları (`places`) bizim veritabanımızda tutulur, karo verisinden ayrıdır.
- **OSM'den POI içe aktarırsak** (su, tuvalet, kamp alanı vb.) ODbL'in "share-alike" hükmü devreye girer. OSM'den türetilen veritabanını herkese açık kullanırsak o türetilmiş veriyi ODbL ile sunma yükümlülüğü doğabilir. Kullanıcı katkılarını ayrı bir veritabanı olarak tutup "collective database" olarak birleştirmek bir çözüm olabilir. **Bu konuda hukuki görüş alınmalı.** (Açık karar #3)
- Her içe aktarılan kayıt `place_sources` tablosunda lisansı ve kaynak kimliğiyle (ör. OSM node id) saklanır.

### 3.3 Görünür bölgeye göre yükleme ve kümelenme

1. Kamera hareketi 300 ms debounce edilir. Görünür bbox, zoom'a göre ızgaraya yuvarlanır (önbellek isabeti için).
2. `rpc('places_in_view', {bbox, zoom, category_ids, origin})` yalnızca işaret için gereken kolonları döner (id, koordinat, alt kategori, kaynak bayrağı). Sonuç limitli ve sayfalı.
3. Düşük zoom'da (≤ 9) sunucu ızgara-kümesi döner (`ST_SnapToGrid` ile önceden toplanmış sayılar). Bu, binlerce noktanın indirilmesini önler.
4. Orta/yüksek zoom'da MapLibre'nin yerel `ShapeSource cluster` özelliği (supercluster) kullanılır. React ağacında tek tek marker bileşeni oluşturulmaz, performans için **SymbolLayer + sprite ikonlar** kullanılır.
5. Detaylar yalnızca dokunulduğunda `places/{id}` ile çekilir.
6. TanStack Query `staleTime` değerleri: işaretler 5 dk, detay 10 dk, acil noktaları 24 sa.

### 3.4 Arama

- **Uygulama içi yerler:** Postgres tam metin araması + `pg_trgm` + `unaccent`. Türkçe için `simple` konfigürasyon + unaccent kullanılır, çünkü `turkish` stemmer kısa kelimelerde hatalı sonuç verebiliyor (testle karar verilecek).
- **Adres/bölge (geocoding):** Nominatim'in genel sunucusu 1 istek/sn sınırı koyar ve **otomatik tamamlamayı yasaklar**, bu yüzden canlı arama kutusu için uygun değil. Seçenekler: Photon (komoot genel örneği, adil kullanım), MapTiler Geocoding (ücretsiz kota) veya ileride kendi Photon/Nominatim sunucumuz. İstekler bir **Edge Function proxy** üzerinden geçer (önbellek + rate limit + anahtar gizliliği). (Açık karar #4)

### 3.5 Rota hesaplama

| Seçenek | Not |
|---|---|
| OSRM demo sunucusu | Üretim kullanımı için uygun değil |
| **OpenRouteService** | Ücretsiz API anahtarı, günlük kota. Araç, bisiklet, yürüyüş ve **ağır vasıta (karavan için faydalı)** profilleri var |
| GraphHopper | Ücretsiz katman sınırlı, ticari koşullar doğrulanmalı |
| Kendi Valhalla/OSRM sunucumuz | Türkiye için orta seviye bir VPS yeterli. Bakım gerektirir |

**Önerim:** v1'de OpenRouteService, anahtarı Edge Function'da tutulur. Hesaplanan rota `routes.geometry` alanına kaydedilir ve **durak değişmedikçe yeniden hesaplanmaz**. Kota aşılırsa kendi sunucumuza geçeriz. "Yol tarifi al" ise cihazın harita uygulamasına derin bağlantı açar (ücretsiz).

### 3.6 Çevrimdışı rota paketi

**İçerik:** rota çizgisi, duraklar, koordinatlar, durak açıklamaları, koridordaki ihtiyaç + acil noktaları, acil numaralar, rota notları, harita karoları.

**Karolar:** Rota çizgisi etrafında buffer (varsayılan 5 km, kullanıcı 2–20 km seçebilir) için z14'e kadar, daha geniş bbox için z10'a kadar. Boyut indirmeden önce tahmin edilip gösterilir. PMTiles ile sunucuda koridor paketi üretmek daha verimlidir. Hazır sağlayıcı seçilirse MapLibre `OfflineManager` ve sağlayıcının indirme izni kullanılır.

**Veri:** Koridordaki `places` kayıtları (özet + detay) SQLite'a yazılır. Paket `version` ve `created_at` taşır. Çevrimiçi olununca "Paket 14 gün eski, güncelle?" önerisi gösterilir.

**Kapsam sınırı:** Çevrimdışı **görüntüleme** + GPS konumu + duraklara kuş uçuşu mesafe. Çevrimdışı rota yeniden hesaplama ve sesli navigasyon v1 dışında.

**Acil numaralar** uygulama paketine gömülü JSON olarak gelir ve sunucudan imzalı sürümle güncellenir. İnternet olmadan da her zaman çalışır.

### 3.7 Senkronizasyon (outbox)

- Tüm kullanıcı yazımları (rota düzenleme, yolculuk noktaları, kaydetme, ziyaret) önce SQLite `outbox` tablosuna yazılır. Kayıtlar istemcide üretilen UUID ile tutulur, böylece **idempotent** olur.
- Bağlantı gelince sırayla gönderilir. Üstel geri çekilme (1, 2, 4… 60 sn) uygulanır, kalıcı hatalar kullanıcıya gösterilir.
- Çakışma: `updated_at` + `version` (iyimser kilitleme). Rota düzenlemesinde çakışma olursa kullanıcıya "Bu rota başka bir cihazda değişti" uyarısı ve seçim sunulur. Basit alanlarda son yazan kazanır.
- GPS izleri yalnızca eklenir (append-only), çakışma çıkmaz.

### 3.8 Yolculuk takibi ve pil stratejisi

- `Location.startLocationUpdatesAsync` + TaskManager. Android'de kalıcı bildirimli foreground service, iOS'ta `UIBackgroundModes: location`.
- Uyarlanabilir ayarlar:
  - Hareket hâlinde: `accuracy: Balanced/High`, `distanceInterval`: yürüyüş 15 m, bisiklet 25 m, araç 50 m
  - Hareketsizlik algılanınca (3 dk boyunca < 20 m): seyrek moda geçilir
  - iOS: `activityType` seyahat türüne göre ayarlanır, `pausesUpdatesAutomatically` açılır
- Filtreleme: doğruluğu > 50 m olan noktalar atılır, fiziksel olarak imkânsız hız sıçramaları elenir. Mesafe filtrelenmiş noktalardan hesaplanır.
- Noktalar SQLite'ta biriktirilir ve 5 dakikada bir (ya da 100 noktada bir) toplu yüklenir.
- Yolculuk bittiğinde iz sadeleştirilir (Douglas-Peucker), özet `LineString` saklanır. Ham noktalar için saklama süresi kullanıcı tercihine bağlıdır (açık karar).
- **Mağaza riski:** Google Play arka plan konumu için beyan formu ve video ister. Apple "Always" izni için net gerekçe arar. İzin, yolculuk başlatılırken bağlam içinde istenir. Yalnızca "uygulama kullanılırken" izni verilirse de takip ön planda çalışmaya devam eder.

### 3.9 Gerçek zamanlı

- Mesajlar: Supabase Realtime `postgres_changes` (RLS'e uyar) veya ölçek için yetkilendirilmiş Broadcast kanalları. Kullanıcı başına tek kanal: `user:{id}`.
- Canlı konum paylaşımı: Broadcast + son konum `live_locations` tablosunda (TTL'li). Geçmiş varsayılan olarak tutulmaz.

---

## 4. Uygulama İçi Mimari (mobil)

```
apps/mobile/
├── app/                      # Expo Router rotaları (yalnızca ekran kompozisyonu)
│   ├── (auth)/
│   ├── (tabs)/{map,routes,explore,messages,profile}/
│   └── place/[id].tsx, route/[id].tsx, ...
├── src/
│   ├── features/             # Özellik dilimleri: map, places, routes, journeys,
│   │   └── <feature>/        #   messaging, listings, blog, profile, emergency...
│   │       ├── api/          #   Supabase çağrıları + TanStack Query hook'ları
│   │       ├── components/
│   │       ├── store/        #   Zustand (yalnızca gerekiyorsa)
│   │       └── schemas.ts    #   Zod
│   ├── components/ui/        # Tasarım sistemi bileşenleri (Button, Sheet, Chip...)
│   ├── lib/                  # supabase client, sqlite, sync, location, i18n
│   ├── theme/                # Token'lar → tema
│   └── locales/tr/*.json
```

Kurallar: ekranlar veri çekmez, feature hook'larını kullanır. Sahte veri yalnızca `supabase/seed` ve `__fixtures__` altında bulunur ve dosya adında `mock` geçer.

---

## 5. Teknik Riskler ve Çözüm Önerileri

| # | Risk | Olasılık / Etki | Çözüm |
|---|---|---|---|
| R1 | Karo sağlayıcısı çevrimdışı indirmeye izin vermiyor ya da fiyatını değiştiriyor | Orta / Yüksek | Kendi PMTiles barındırma. Stil URL'si yapılandırmadan gelir, sağlayıcı değiştirmek kod değişikliği gerektirmez |
| R2 | OSM ODbL share-alike yükümlülüğü | Orta / Yüksek | İçe aktarmadan önce hukuki görüş. Kaynak bazında ayrı tutma |
| R3 | Arka plan konumu mağaza reddi | Orta / Yüksek | Bağlamsal izin, net gerekçe metinleri, ön planda takip alternatifi, inceleme videosu |
| R4 | Pil tüketimi şikâyetleri | Yüksek / Orta | Uyarlanabilir aralıklar, hareketsizlik algılama, kullanıcıya "pil tasarruf modu" |
| R5 | MapLibre RN ile Expo/New Architecture uyumsuzlukları | Orta / Orta | Sürüm sabitleme, Aşama 2 başında teknik spike (prototip) |
| R6 | Rota/geocoding ücretsiz kotalarının aşılması | Orta / Orta | Edge proxy önbelleği, kullanıcı başı limit, kendi sunucuya geçiş planı |
| R7 | Moderasyon darboğazı | Yüksek / Yüksek | Öncelik kuyruğu, güvenilir kullanıcılara hızlı yol, toplu işlemler, gönüllü moderatör programı |
| R8 | Soğuk başlangıç (boş harita) | Yüksek / Yüksek | Açık veri içe aktarma, pilot bölge seçimi (ör. tek bir il veya rota) |
| R9 | Spam, sahte ilan, dolandırıcılık | Yüksek / Orta | Rate limit, CAPTCHA, yeni hesap kısıtları, yasaklı ürün listesi, hızlı bildirme |
| R10 | Kötü niyetli konum takibi (stalking) | Düşük / Çok yüksek | Varsayılan kapalı, süreli paylaşım, görünür gösterge, engelleme ile anında kesilme, yaklaşık mod |
| R11 | Supabase ücretsiz projenin 7 gün etkinlik olmayınca duraklatılması | Kesin (geliştirmede) / Düşük | Geliştirmede kabul edilebilir. Üretim Pro planda olmalı |
| R12 | Tek geliştirici + yapay zekâ ile büyük kapsam | Yüksek / Yüksek | Dilimleme (PRD §2.3), her aşamada test ve dokümantasyon |
| R13 | iOS cihazda test edememe (bu ortamda simülatör yok) | Kesin / Orta | EAS Build + fiziksel cihaz/TestFlight. Testleri yapılan/yapılmayan olarak raporlama |
| R14 | Türkçe büyük/küçük harf hataları (i/İ, ı/I) | Yüksek / Düşük | `toLocaleUpperCase('tr-TR')`, arama için unaccent + lower kuralları |
| R15 | Fotoğraflardaki EXIF GPS ile ev konumunun sızması | Orta / Yüksek | İstemcide yeniden kodlayarak EXIF temizleme + sunucuda kontrol |
