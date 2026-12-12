# CLAUDE.md — Gezgin Ekosistemi

Bu dosya, yapay zekâ destekli geliştirme oturumlarında proje bağlamının korunması içindir. Her oturumun başında okunmalıdır.

## Proje
Harita merkezli gezgin platformu (iOS + Android). Tam gereksinimler: `docs/PRODUCT_REQUIREMENTS.md`. Güncel durum ve açık kararlar: `docs/PROJECT_STATUS.md`.

## Mevcut aşama
Aşama 2 kodlandı (harita, yerler, öneriler + moderasyon, bildirimler, fotoğraflar, web yönetim, 2c). Proje sahibinin yeni listesi: Parça A (Araçlar + Acil) ve B1 (profil temeli, takip, engelleme, kişi arama) kodlandı; cihaz testleri sonraya bırakıldı. B2 (paylaşım kutusu, yorumlar, profil sekmeleri) ve B3 (video, yönetici onaylı) da kodlandı. Parça A ve B'nin cihaz testleri bekliyor. Aşama 3 başladı (kararlar PROJECT_STATUS'ta): 3a rotalar, 3b yolculuk takibi (yalnızca uygulama açıkken), 3c çevrimdışı harita (`features/offline`, `gzoff://` protokolü) ve 3d konum paylaşımı kodlandı. Aşama 3'ün cihaz testleri bekliyor. Aşama 4'ün kalan iki parçası (beceri kartları, seyahat istatistikleri + Türkiye il haritası) kodlandı; cihaz testi bekliyor. Aşama 5 başladı (kararlar PROJECT_STATUS'ta): 5a mesajlaşma temeli, 5b fotoğraf + konum mesajı, 5c telefon bildirimleri ve 5d şikâyet + moderasyon kodlandı (`features/messages`, `features/push`, `features/reports`, Supabase Realtime, `push` Edge Function; Android Expo Go uzak bildirim desteklemiyor). Aşama 5'in cihaz testleri bekliyor; sırada Aşama 6 (yayına hazırlık) — başlamadan kapsam açıklanacak. Harita şimdilik değişmeyecek (proje sahibi kararı). Parça sırası ve kararlar: `docs/PROJECT_STATUS.md`. Her parçadan sonra cihaz testi; sıradaki parçaya geçmeden önce kapsamı kısaca açıkla. Kararlar ve test raporu: `docs/PROJECT_STATUS.md`.

## Dil kuralları
- Kullanıcıyla iletişim ve dokümanlar: **Türkçe**
- Kod, değişkenler, veritabanı alanları, dosya adları, commit mesajları: **İngilizce**
- Arayüz metinleri yalnızca i18n dosyalarında yer alır (`locales/tr/*.json` ve `locales/en/*.json`; ikisi aynı anahtarlara sahip olmalı, test denetler). Bileşenlere metin gömülmez. Tarih/sayı biçimi için `localeTag()` (`lib/i18n.ts`). Yasal metin değişirse İngilizce çevirisi (`docs/legal/en/`) de güncellenir ve `LEGAL_VERSIONS` içindeki o metnin sürümü artırılır (kullanıcıya yeniden onay ekranı çıkar)

## Çalışma kuralları (proje sahibinden)
1. Her aşamadan önce yapılacakları açıkla. Mimari ve tasarım kararları için onay al.
2. Gereksiz özellik ekleme. Onaylanan tasarım dilini kendiliğinden değiştirme.
3. Çalışan özellikleri bozma. Her aşamada typecheck, lint ve test çalıştır.
4. **Yapılan testleri** ve **yapılmamış testleri** ayrı raporla. Tamamlanmamış işi tamamlanmış gibi sunma.
5. Çalışmayan buton veya göstermelik özellik bırakma.
6. Sahte veriyi gerçek veriden ayır (`supabase/seed/*mock*`, `__fixtures__`).
7. **Ücretli servis ya da yeni bağımlılık eklemeden önce bilgi ver.**
8. **Yıkıcı veritabanı işlemlerinden önce onay al** (DROP, veri silen migration, reset).
9. Kararları ve değişiklikleri `docs/` altında belgele: PROJECT_STATUS ve CHANGELOG her oturumda güncellenir.

## Teknik ilkeler
- TypeScript `strict`. `any` kullanma. Supabase tipleri üretilir.
- Gizli anahtar istemciye girmez. `EXPO_PUBLIC_*` değişkenleri herkese açık sayılır.
- Her tabloda RLS açıktır. Durum, rol ve doğrulama alanları yalnızca RPC ile değişir.
- `public.users` oluşturulmaz. `profiles.id = auth.users.id`.
- Kategori renkleri ile arayüz renkleri ayrı token aileleridir (`docs/DESIGN_SYSTEM.md`).
- "Gezgin Keşifleri" bir kategori değil, `places.origin = 'traveler'` kaynağıdır. Mükerrer kayıt oluşturulmaz. Haritadaki rozet ve ✨ filtresi proje sahibi kararıyla kaldırıldı (2026-12-03).
- Su içilebilirliği yalnızca resmî kaynakla "içilebilir" gösterilir.
- Kesin konum istemciye yalnızca yetkiliyse gönderilir. Yaklaşık konum sunucuda üretilir.
- Türkçe büyük/küçük harf için `tr-TR` yerel ayarı kullanılır.
- `tile.openstreetmap.org` kullanılmaz (kullanım politikası).

## Komutlar
- `pnpm check` — tüm paketlerde typecheck + lint + test
- Katalog değişirse: `node --experimental-strip-types scripts/gen-catalog-sql.mjs` (yeni migration'a yapıştır) ve `node --experimental-strip-types scripts/gen-marker-icons.mjs`
- Uzak veritabanı: `SUPABASE_PROJECT_REF=spbilqgtgtrvhyfdcdma SUPABASE_ACCESS_TOKEN=proxy-injected bash supabase/scripts/apply-remote.sh` ve `.../gen-types.sh`
- **Her push'tan sonra yayın (proje sahibi onayı, 2026-12-02):** `EXPO_TOKEN=proxy-injected bash scripts/publish-update.sh "<mesaj>"` (EAS Update, dal ve kanal `main`). Proje sahibi uygulamayı bilgisayarsız, Expo Go'dan bu yayınla açıyor (iPhone + uzaktaki Android). Ayrıntılar: `docs/EXPO_GO_UPDATES.md`
- `pnpm mobile` — proje sahibinin bilgisayarında Expo Go + tünel; GitHub'dan otomatik `main` senkronu (`scripts/mobile-dev.mjs`). Proje sahibi yalnızca yeniden yükler: **commit + push her zaman Claude tarafından yapılır**
- Test betiklerini her zaman scratchpad'deki ayrı bir klonda çalıştır; `cd` başarısız olursa sonraki komutlar asıl depoda çalışır (2026-12-01'de yaşandı)
- Bildirim metinleri değişirse: `node scripts/gen-push-templates.mjs` (Edge Function `push` metinleri tr + en translation.json'dan üretilir; her telefon `push_tokens.locale` dilinde alır; test denetler), ardından `deploy-function.sh push`. Gizli anahtar: Vault `push_webhook_secret` + `push_function_url` ve fonksiyon sırrı `PUSH_WEBHOOK_SECRET` (aynı değer; koda yazılmaz)
- Edge Function yayını: `SUPABASE_PROJECT_REF=spbilqgtgtrvhyfdcdma SUPABASE_ACCESS_TOKEN=proxy-injected bash supabase/scripts/deploy-function.sh <ad>`. Yayında: `push` (telefon bildirimleri, test: `node --experimental-strip-types supabase/functions/push/render.test.mjs`), `weather` (MET Norway ara sunucusu, test: `node --experimental-strip-types supabase/functions/weather/slim.test.mjs <örnek.json>`). `delete-account` (kullanıcının kendi hesabı + dosyaları; test: `node --experimental-strip-types supabase/functions/delete-account/storage.test.mjs`), `storage-cleanup` (pg_cron günlük, Vault `cleanup_secret`; `storage.ts` iki fonksiyonda kopyadır, birlikte değiştirilir). Photon ve Nominatim, Supabase sunucularından gelen istekleri engelliyor (403)
- Sınır verisi (istatistikler) değişirse: `node scripts/gen-admin-areas.mjs <ne_50m_admin_0_countries.geojson> <ne_10m_admin_1_states_provinces.geojson>` (Natural Earth v5.1.2, yeni migration olarak yazılmalı; mevcut 0022 değiştirilmez)
- `bash supabase/tests/run-local.sh` — migration + RLS testleri (Docker gerekmez)
- Ekran ve hook testleri için sahte sunucu: `apps/mobile/src/test/fakeSupabase.tsx` (`jest.mock('<rel>/lib/supabase', () => require('<rel>/test/fakeSupabase').supabaseModule)`), web: `apps/admin/src/test/fakeSupabase.tsx` (`// @vitest-environment jsdom` + `vi.mock`)
- Yeni Expo paketi: `cd apps/mobile && npx expo install <paket>` (bulut ortamında `EXPO_OFFLINE=1` gerekir)

## Web yönetim sitesi
- `apps/admin` (Vite + React), GitHub Pages: https://eyucedag.github.io/gezgin/ — `.github/workflows/admin-pages.yml` ile otomatik yayın
- Türkçe etiketler mobil `translation.json`'dan, siteye özel metinler `apps/admin/src/lib/strings.tr.json`
- Veritabanı tipleri: `packages/shared/src/database.types.ts` (iki uygulama da kullanır)

## Uygulama yapısı
- Rotalar: `apps/mobile/src/app` (yalnızca ekran kompozisyonu). Özellik kodu: `src/features/<özellik>`. UI: `src/components/ui`
- Sekmeler `expo-router/js-tabs` ile (tasarım kontrolü için native tabs değil). Harita sekmesi `(tabs)/index`
- Oturum/profil durumuna göre yönlendirmeyi **yalnızca** kök `_layout.tsx` içindeki `Stack.Protected` + `redirectTo` yapar. Durum değişikliğinden sonra `Redirect` veya `router.replace` ekleme (yönlendirme döngüsüne yol açtı). Testler: `src/features/app/__tests__/navigation.test.tsx`
- Harita: MapLibre GL JS WebView içinde (`src/features/map`). WebView mesajları güvenilmez veridir (Zod). MapLibre sürümü + SRI `config.ts`'te sabit; sürüm değişirse SRI yeniden hesaplanır. Harita sayfası gerçek tarayıcıda Playwright ile test edilebilir
- Git commit kimliği repo-yerel ayarlı (noreply adresi); kişisel e-posta commit'e yazılmaz
- Migration'lar değiştirilmez; yeni dosya eklenir. Enum/listeler `packages/shared/src/constants.ts` ile senkron olmalı (test bunu denetler)
- Bulut oturumunda `docs.expo.dev` erişilemiyor: API'ler kurulu paketlerin tip tanımlarından doğrulanır (`apps/mobile/AGENTS.md`)
