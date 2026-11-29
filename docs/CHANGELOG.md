# Değişiklik Günlüğü

Biçim: [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/). Sürümler SemVer'e göre numaralandırılır.

## [Yayınlanmadı]

### Aşama 1 — Temel Altyapı (2026-11-29)
#### Eklendi
- pnpm monorepo (`apps/mobile`, `packages/shared`, `packages/design-tokens`, `supabase/`)
- Expo SDK 58 uygulaması: Expo Router, tema (açık/koyu), Türkçe i18n, temel UI bileşenleri
- Kimlik doğrulama: kayıt + KVKK onayları, e-posta doğrulama, giriş, şifre sıfırlama (PKCE, derin bağlantı)
- Şifreli oturum depolama (expo-crypto AES-256-GCM + expo-secure-store)
- Profil oluşturma/düzenleme, avatar yükleme (EXIF temizleme)
- 5 sekmeli navigasyon, ayarlar, bildirim ekranı (boş durum)
- Migration'lar: temel yapı, profiller/roller/onaylar/denetim kaydı, avatar bucket'ı
- pgTAP RLS testleri + Docker gerektirmeyen yerel test betiği
- GitHub Actions CI, EAS derleme profilleri
#### Yapılandırma
- Supabase projesi bağlandı (URL + publishable key `eas.json` içinde; ikisi de herkese açık değerlerdir)
- Bulut geliştirme ortamı `gezgin` oluşturuldu: Supabase ve Expo adreslerine erişim, PostGIS/pgTAP kurulum betiği

#### Bağımlılıklar (hepsi ücretsiz / açık kaynak)
- Planlananlara ek: `expo-file-system` (dosya okuma), `expo-crypto` (AES; `aes-js` yerine), `vitest` (paket testleri), `@types/node`
- ESLint 9'a sabitlendi (ESLint 10, Expo lint eklentileriyle uyumsuz)


### Değişti
- 2026-11-29 — Aşama 0 onaylandı. Kalan tüm açık kararlarda önerilen seçenekler kabul edildi (bkz. PROJECT_STATUS.md).
- 2026-11-29 — Proje sahibi kararı: Ürün ve takas sistemi (ilanlar, Takas mesajları, profil sekmesi, Keşfet ilanları) v1 kapsamından çıkarılıp v2'ye taşındı.

### Eklendi
- 2026-11-29 — Aşama 0 analiz dokümanları (taslak): PRD, mimari, veritabanı şeması, tasarım sistemi, güvenlik, yol haritası, proje durumu, README, CLAUDE.md, `.env.example`.
