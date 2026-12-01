# Gezgin Ekosistemi

Seyahat eden insanların ihtiyaçlarını karşılamasını, güvenilir bilgi paylaşmasını, becerilerini değerlendirmesini ve yerel topluluklarla ilişki kurmasını sağlayan harita merkezli bir mobil platform (iOS + Android).

> **Durum:** Aşama 1 (temel altyapı) geliştirildi; Supabase bağlantısı ve cihaz testleri bekleniyor. Ayrıntılar: [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

## Depo yapısı
```
apps/mobile/            Expo (SDK 58) + Expo Router uygulaması
apps/admin/             Web yönetim sitesi (Vite + React, GitHub Pages)
packages/shared/        Zod şemaları, sabitler (mobil + ileride web paneli)
packages/design-tokens/ Renk, tipografi, boşluk token'ları + kontrast testleri
supabase/               Migration'lar, RLS testleri (bkz. supabase/README.md)
docs/                   Ürün, mimari, şema, tasarım, güvenlik, yol haritası
```

## Geliştirme
Gereksinimler: Node 22+, pnpm 10.

```bash
pnpm install
```

```bash
cp apps/mobile/.env.example apps/mobile/.env.local   # Supabase URL + publishable key
```

```bash
pnpm check                          # typecheck + lint + birim testleri (tüm paketler)
```

```bash
bash supabase/tests/run-local.sh    # veritabanı + RLS testleri
```

Aşama 1 Expo Go ile telefonda test edilebilir: [docs/TESTING_EXPO_GO.md](docs/TESTING_EXPO_GO.md). Harita (Aşama 2) ile birlikte *development build* gerekecek:

```bash
cd apps/mobile && npx eas-cli@latest build --profile development --platform android
```

Kurulan uygulamayı geliştirme sunucusuna bağlamak için:

```bash
cd apps/mobile && npx expo start --dev-client
```

## Dokümanlar
| Dosya | İçerik |
|---|---|
| [docs/PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) | Değerlendirme, kapsam, ekranlar, navigasyon, akışlar, moderasyon |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Teknoloji yığını, harita/çevrimdışı strateji, riskler |
| [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | ER diyagramı, tablolar, RLS |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Renkler, tipografi, bileşenler |
| [docs/SECURITY.md](docs/SECURITY.md) | Güvenlik, gizlilik, KVKK/GDPR |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Aşamalar, maliyetler |
| [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) | Güncel durum, testler, kararlar |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Değişiklik günlüğü |

## Harita atfı
Harita verileri © OpenStreetMap katkıcıları (ODbL).
