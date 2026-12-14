---
name: place-photos
description: OSM'den içe aktarılan, onay bekleyen yerlere Wikimedia Commons'tan açık lisanslı fotoğraf ekler (indir, küçült, yükle, yazar/lisans altyazısı). "fotoğrafları ekle", "yerlere fotoğraf bul", "fotoğraf partisi" denince kullan.
---

# Yer fotoğrafları (Wikimedia Commons)

Kural: yalnızca CC BY, CC BY-SA, CC0. Google'dan veri alınmaz. Altyazı: `Fotoğraf: <yazar>, <lisans>, Wikimedia Commons`. Fotoğraflar `pending` olarak yüklenir; yönetici öneriyle birlikte inceler.

## Neden bu yöntem
Bulut oturumunun çıkış adresi Wikimedia'da sık 429 (hız sınırı) yiyor; ne toplu (50'li) ne tek tek istekler güvenilir ilerledi. Betik (`scripts/commons-photos.mjs`) hız sınırına takılınca artan bekleme ile aynı yeri yeniden dener ve kaldığı yerden devam eder; bulutta yavaş ama kesintisiz ilerledi. Proje sahibi isterse aynı betiği kendi bilgisayarında da çalıştırabilir (`node scripts/commons-photos.mjs`, ardından `gezgin-photos.zip` gönderir).

## Adımlar
1. **Aday listesi** (Overpass GeoJSON gerekir; sahibinin yüklediği dosya):
   `SUPABASE_PROJECT_REF=spbilqgtgtrvhyfdcdma SUPABASE_ACCESS_TOKEN=proxy-injected python3 -I scripts/photo_candidates.py <overpass.geojson> [en_düşük_öncelik=3]`
   → `docs/photo-candidates.json` (zaten fotoğrafı olanlar dışarıda kalır).
2. **İndirme** (arka planda, uzun zaman aşımıyla; çıktı klasörü scratchpad içinde ayrı bir dizin):
   `cd <scratchpad>/cp && node <repo>/scripts/commons-photos.mjs > <scratchpad>/cp.log 2>&1` (`run_in_background`, timeout 7200000).
   Çıktı: `gezgin-photos/<submission_id>.jpg` + `manifest.json` (yazar, lisans, atlananlar). Kesilirse aynı komut kaldığı yerden sürer.
3. **Yükleme** (indirme sürerken de çalıştırılabilir; ~100'lük birikince):
   `SUPABASE_PROJECT_REF=spbilqgtgtrvhyfdcdma SUPABASE_ACCESS_TOKEN=proxy-injected python3 -I scripts/upload_commons_photos.py <scratchpad>/cp/gezgin-photos`
   1600 px + 400 px küçük resim üretir, özel `place-photos` kovasına `osm-import/<id>/` altına yükler, `place_photos` satırı ekler. Fotoğrafı olan önerilere dokunmaz (tekrar çalıştırmak güvenli). service_role anahtarı çalışma anında Management API'den alınır, yazdırılmaz.
4. **Sayım**: `select count(distinct submission_id) from place_photos where storage_path like 'osm-import/%'`.

## Dikkat
- Sunucu tarafında `thumb.wikimedia.org`, `commons.wikimedia.org`, `upload.wikimedia.org`, `www.wikidata.org` izinli olmalı (ortam ağ ayarı).
- Yeni bağımlılık yok (Node `fetch`, Python `Pillow`).
- Sahibe rapor: eklenen sayısı, atlananlar (lisans/dosya yok) ve yapılmayanlar ayrı yazılır. "Bildir" isteklerinde yalnızca log + sayım bak, yoklama döngüsü kurma.
- Bitince CHANGELOG/PROJECT_STATUS'a tek satır.
