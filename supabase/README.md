# Supabase

| Klasör | İçerik |
|---|---|
| `migrations/` | Veritabanının tek doğruluk kaynağı. Dosyalar sırayla uygulanır, **uygulanmış bir dosya değiştirilmez**; değişiklik için yeni migration eklenir. |
| `tests/database/` | pgTAP güvenlik (RLS) testleri |
| `scripts/` | Uzak projeye migration uygulama ve tip üretme betikleri |
| `tests/local/` | Yalnızca yerel test için Supabase `auth`/`storage` taklidi (gerçek projeye **uygulanmaz**) |
| `seed/` | Geliştirme amaçlı **sahte** veri (henüz yok) |

## Testleri çalıştırma (Docker gerekmez)
```bash
bash supabase/tests/run-local.sh
```
Gereksinim: PostgreSQL 16, PostGIS 3, pgTAP. Geçici bir veritabanı kurar, migration'ları uygular, testleri çalıştırır ve siler.

## Gerçek projeye uygulama
Varsayılan yol: Management API betiği. Bekleyen migration'ları sırayla ve her birini ayrı transaction'da uygular, uygulananları atlar:
```bash
SUPABASE_PROJECT_REF=spbilqgtgtrvhyfdcdma SUPABASE_ACCESS_TOKEN=<token> bash supabase/scripts/apply-remote.sh --dry-run
```
`--dry-run` olmadan çalıştırınca uygular. Ardından tipleri yeniden üretin:
```bash
SUPABASE_PROJECT_REF=spbilqgtgtrvhyfdcdma SUPABASE_ACCESS_TOKEN=<token> bash supabase/scripts/gen-types.sh
```
Bulut geliştirme ortamında (`gezgin`) token, ağ proxy'si tarafından eklenir. `SUPABASE_ACCESS_TOKEN=proxy-injected` yazmak yeterlidir.

Alternatif — Supabase CLI:
```bash
npx supabase link --project-ref <ref>
npx supabase db push
```
Seçenek B — Dashboard → SQL Editor: `migrations/` içindeki dosyaları **isim sırasıyla** tek tek çalıştırın.

## Dashboard ayarları (Aşama 1 için zorunlu)
- **Authentication → URL Configuration → Redirect URLs:** `gezgin://**`
- **Authentication → Providers → Email:** "Confirm email" açık, minimum şifre uzunluğu **10**
- Üretimden önce: kendi SMTP sağlayıcınızı tanımlayın (yerleşik e-posta servisinin saatlik limiti çok düşüktür).
