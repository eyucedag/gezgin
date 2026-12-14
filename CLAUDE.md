# CLAUDE.md — Gezgin Ekosistemi

Bu dosya, yapay zekâ destekli geliştirme oturumlarında proje bağlamının korunması içindir. Her oturumun başında okunmalıdır.

## Proje
Harita merkezli gezgin platformu (iOS + Android). Tam gereksinimler: `docs/PRODUCT_REQUIREMENTS.md`. Güncel durum ve açık kararlar: `docs/PROJECT_STATUS.md`.

## Mevcut aşama
Aşamalar 2–5 kodlandı (harita, yerler, rotalar, yolculuk, çevrimdışı harita, mesajlaşma, bildirim, moderasyon, istatistikler). Cihaz testleri bekliyor; sırada Aşama 6 (yayına hazırlık) — başlamadan kapsam açıklanır. Harita şimdilik değişmeyecek (proje sahibi kararı). Aşama ayrıntıları, kararlar ve test durumu: `docs/PROJECT_STATUS.md`. Bitmiş işlerin eski kayıtları (PROJECT_STATUS ve CHANGELOG): `docs/archive/` (gerekmedikçe okunmaz).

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
10. Alt ajan ve paralel oturumları idareli kullan: yalnızca proje sahibi isterse ya da iş gerçekten gerektirirse. Normalde işi doğrudan yap. Komut çıktılarını kısalt (`| tail`), `node_modules`/`dist`/log klasörlerini tarama.
11. Döngüleri sınırla: aynı komutu veya düzeltmeyi en fazla 3 kez dene; olmazsa dur, nedenini açıkla ve proje sahibine sor. Bekleme/yoklama döngüsü kurma; `/loop` ve zamanlanmış görevleri yalnızca proje sahibi isterse kullan.
12. Değişikliği görmek için dosyayı baştan okuma; `git diff` (gerekirse `--stat`) kullan. Tek seferlik küçük işleri (yorum ekleme, format düzeltme, kısa dönüşüm) uzun oturum açmadan `claude -p "..." --max-turns 5` ile çalıştır; tur sayısını hep sınırla.
13. Küçük değişiklikte yalnızca ilgili testi çalıştır (tek jest/vitest dosyası); tam `pnpm check` commit öncesi bir kez.
14. EAS yayınını biriktir: her küçük push'ta değil, bir iş bitince veya proje sahibi isteyince yayınla (yalnızca belge değişikliğinde yayın yok).
15. `docs/PROJECT_STATUS.md` veya `docs/CHANGELOG.md` yaklaşık 40 KB'ı geçerse, bitmiş işlerin eski kayıtlarını `docs/archive/` altına taşı (metni değiştirme, açık karar taşıma) ve proje sahibine bildir.

## Teknik ilkeler
- TypeScript `strict`. `any` kullanma. Supabase tipleri üretilir.
- Gizli anahtar istemciye girmez. `EXPO_PUBLIC_*` değişkenleri herkese açık sayılır.
- Her tabloda RLS açıktır. Durum, rol ve doğrulama alanları yalnızca RPC ile değişir.
- `public.users` oluşturulmaz. `profiles.id = auth.users.id`.
- Kategori renkleri ile arayüz renkleri ayrı token aileleridir (`docs/DESIGN_SYSTEM.md`).
- "Gezgin Keşifleri" bir kategori değil, `places.origin = 'traveler'` kaynağıdır. Mükerrer kayıt oluşturulmaz. Haritadaki rozet ve ✨ filtresi proje sahibi kararıyla kaldırıldı (2026-12-03).
- Uygulama suyun içilebilir olup olmadığı hakkında hiçbir şey söylemez (içilebilirlik alanı 2026-12-14'te proje sahibi kararıyla kaldırıldı). Geri eklenmez.
- Kesin konum istemciye yalnızca yetkiliyse gönderilir. Yaklaşık konum sunucuda üretilir.
- Türkçe büyük/küçük harf için `tr-TR` yerel ayarı kullanılır.
- `tile.openstreetmap.org` kullanılmaz (kullanım politikası).

## Komutlar
- `pnpm check` — tüm paketlerde typecheck + lint + test
- Katalog değişirse: `node --experimental-strip-types scripts/gen-catalog-sql.mjs` (yeni migration'a yapıştır) ve `node --experimental-strip-types scripts/gen-marker-icons.mjs`
- Uzak veritabanı: `SUPABASE_PROJECT_REF=spbilqgtgtrvhyfdcdma SUPABASE_ACCESS_TOKEN=proxy-injected bash supabase/scripts/apply-remote.sh` ve `.../gen-types.sh`
- **Yayın (iş bitince veya proje sahibi isteyince, kural 14):** `EXPO_TOKEN=proxy-injected bash scripts/publish-update.sh "<mesaj>"` (EAS Update, dal ve kanal `main`). Proje sahibi uygulamayı bilgisayarsız, Expo Go'dan bu yayınla açıyor (iPhone + uzaktaki Android). Ayrıntılar: `docs/EXPO_GO_UPDATES.md`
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
