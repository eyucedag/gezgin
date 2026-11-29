# Supabase

| Klasör | İçerik |
|---|---|
| `migrations/` | Veritabanının tek doğruluk kaynağı. Dosyalar sırayla uygulanır, **uygulanmış bir dosya değiştirilmez**; değişiklik için yeni migration eklenir. |
| `tests/database/` | pgTAP güvenlik (RLS) testleri |
| `tests/local/` | Yalnızca yerel test için Supabase `auth`/`storage` taklidi (gerçek projeye **uygulanmaz**) |
| `seed/` | Geliştirme amaçlı **sahte** veri (henüz yok) |

## Testleri çalıştırma (Docker gerekmez)
```bash
bash supabase/tests/run-local.sh
```
Gereksinim: PostgreSQL 16, PostGIS 3, pgTAP. Geçici bir veritabanı kurar, migration'ları uygular, testleri çalıştırır ve siler.

## Gerçek projeye uygulama
Seçenek A — Supabase CLI:
```bash
npx supabase link --project-ref <ref>
npx supabase db push
```
Seçenek B — Dashboard → SQL Editor: `migrations/` içindeki dosyaları **isim sırasıyla** tek tek çalıştırın.

## Dashboard ayarları (Aşama 1 için zorunlu)
- **Authentication → URL Configuration → Redirect URLs:** `gezgin://**`
- **Authentication → Providers → Email:** "Confirm email" açık, minimum şifre uzunluğu **10**
- Üretimden önce: kendi SMTP sağlayıcınızı tanımlayın (yerleşik e-posta servisinin saatlik limiti çok düşüktür).
