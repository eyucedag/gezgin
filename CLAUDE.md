# CLAUDE.md — Gezgin Ekosistemi

Bu dosya, yapay zekâ destekli geliştirme oturumlarında proje bağlamının korunması içindir. Her oturumun başında okunmalıdır.

## Proje
Harita merkezli gezgin platformu (iOS + Android). Tam gereksinimler: `docs/PRODUCT_REQUIREMENTS.md`. Güncel durum ve açık kararlar: `docs/PROJECT_STATUS.md`.

## Mevcut aşama
Aşama 0 **onaylandı** (2026-11-29). Kararlar: `docs/PROJECT_STATUS.md`. Aşama 1 planı onay bekliyor. Onay gelmeden Aşama 1 koduna başlama.

## Dil kuralları
- Kullanıcıyla iletişim ve dokümanlar: **Türkçe**
- Kod, değişkenler, veritabanı alanları, dosya adları, commit mesajları: **İngilizce**
- Arayüz metinleri yalnızca i18n dosyalarında yer alır (`locales/tr/*.json`). Bileşenlere metin gömülmez.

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
- "Gezgin Keşifleri" bir kategori değil, `places.origin = 'traveler'` filtresidir. Mükerrer kayıt oluşturulmaz.
- Su içilebilirliği yalnızca resmî kaynakla "içilebilir" gösterilir.
- Kesin konum istemciye yalnızca yetkiliyse gönderilir. Yaklaşık konum sunucuda üretilir.
- Türkçe büyük/küçük harf için `tr-TR` yerel ayarı kullanılır.
- `tile.openstreetmap.org` kullanılmaz (kullanım politikası).
