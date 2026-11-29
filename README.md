# Gezgin Ekosistemi

Seyahat eden insanların ihtiyaçlarını karşılamasını, güvenilir bilgi paylaşmasını, becerilerini değerlendirmesini ve yerel topluluklarla ilişki kurmasını sağlayan harita merkezli bir mobil platform (iOS + Android).

> **Durum:** Aşama 0 onaylandı, Aşama 1 planı onay bekliyor. Henüz çalışan kod yok. Ayrıntılar için [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

## Dokümanlar
| Dosya | İçerik |
|---|---|
| [docs/PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) | Değerlendirme, kapsam, ekranlar, navigasyon, akışlar, moderasyon, çelişkiler |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Teknoloji yığını, harita/çevrimdışı stratejisi, riskler |
| [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | ER diyagramı, tablolar, indeksler, RLS |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Renkler, kategori paleti, tipografi, bileşenler |
| [docs/SECURITY.md](docs/SECURITY.md) | Güvenlik, gizlilik, KVKK/GDPR |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Aşamalar, bağımlılıklar, maliyetler |
| [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) | Güncel durum ve açık kararlar |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Değişiklik günlüğü |

## Planlanan teknoloji (onay bekliyor)
React Native + Expo (dev build) · TypeScript · Expo Router · Supabase (Postgres + PostGIS, Auth, Storage, Realtime, Edge Functions) · MapLibre · expo-sqlite · TanStack Query · Zustand · Zod · i18next.

## Kurulum
Aşama 1'de eklenecek. Ortam değişkenleri için `.env.example` dosyasına bakın.

## Harita atfı
Harita verileri © OpenStreetMap katkıcıları (ODbL).
