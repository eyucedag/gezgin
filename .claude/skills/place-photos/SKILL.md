---
name: place-photos
description: OSM'den içe aktarılan, onay bekleyen yerlere Wikimedia Commons'tan açık lisanslı fotoğraf ekler (indir, küçült, yükle, yazar/lisans altyazısı). "fotoğrafları ekle", "yerlere fotoğraf bul", "fotoğraf partisi" denince kullan.
---

# Yer fotoğrafları (Wikimedia Commons)

Kural: yalnızca CC BY, CC BY-SA, CC0. Google'dan veri alınmaz. Altyazı: `Fotoğraf: <yazar>, <lisans>, Wikimedia Commons`. Fotoğraflar `pending` olarak yüklenir; yönetici öneriyle birlikte inceler.

## Neden bu yöntem
Bulut oturumunun çıkış adresi Wikimedia'da sık 429 (hız sınırı) yiyor; ne toplu (50'li) ne tek tek istekler güvenilir ilerledi. Betik (`scripts/commons-photos.mjs`) hız sınırına takılınca artan bekleme ile aynı yeri yeniden dener ve kaldığı yerden devam eder; bulutta yavaş ama kesintisiz ilerledi. Proje sahibi isterse aynı betiği kendi bilgisayarında da çalıştırabilir (`node scripts/commons-photos.mjs`, ardından `gezgin-photos.zip` gönderir).

## Adımlar (yer yer: ara → indir → yükle → sıradaki)
Kaynak sırası: önce ipucu etiketleri (Wikidata P18, `wikimedia_commons` File:/Category:), sonra koordinatla arama. Vikipedi'ye bulut ortamından erişilemez (`en.wikipedia.org` ENOTFOUND); sayfa görseli alınmaz.

1. **İpucu etiketli yerler** (Overpass GeoJSON dosyaları gerekir):
   `SUPABASE_PROJECT_REF=spbilqgtgtrvhyfdcdma SUPABASE_ACCESS_TOKEN=proxy-injected python3 -I scripts/photo_candidates_all.py <geojson>...` → `docs/photo-candidates.json`.
   Sonra, scratchpad'de ayrı bir dizinde (ör. `cp3`), arka planda:
   `UPLOAD_PY=<repo>/scripts/upload_commons_photos.py SUPABASE_PROJECT_REF=... SUPABASE_ACCESS_TOKEN=proxy-injected node <repo>/scripts/commons-photos.mjs` (`UPLOAD_PY` varsa her fotoğraf indirilir indirilmez yüklenir).
2. **İpucu olmayan yerler (koordinatla)**: önce fotoğrafsız yerlerin `{sid,name,lat,lng}` listesini SQL ile al (`st_y/st_x(location::geometry)`), 100'lük parçalara böl (`chunkN.json`). Her parça için, aynı `cp3` dizininde:
   `GEO_PIPE=1 UPLOAD_PY=... node <repo>/scripts/commons-geo.mjs <chunk>.json`
   Betik her yeri tek tek arar (150 m, yer adıyla ortak sözcük taşıyan JPEG), eşleşirse hemen `commons-photos.mjs` ile indirir ve yükler, sonra sıradaki yere geçer. Kesilirse aynı komut kaldığı yerden sürer (manifest). Tüm parçalar için bir sürücü betiği (`drive.sh`) `nohup` ile arka planda çalıştırılır.
3. **Yükleyici** `scripts/upload_commons_photos.py <dizin> [submission_id]`: 1600 px + 400 px küçük resim, özel `place-photos` kovasına `osm-import/<id>/`, `place_photos` satırı ekler; `pending_review` ve `in_review` önerilerine uygular, fotoğrafı olana dokunmaz (tekrar çalıştırmak güvenli). service_role anahtarı çalışma anında alınır, yazdırılmaz.
4. **Sayım**: `select count(*) filter (where exists(select 1 from place_photos p where p.submission_id=s.id)) with_photo, count(*) filter (where not exists(select 1 from place_photos p where p.submission_id=s.id)) no_photo from place_submissions s where source_name like 'OpenStreetMap%' and status in ('pending_review','in_review')`.

## Dikkat
- Koordinatla eşleşmeler yanlış olabilir (ortak sözcük yeterli sayılır); yönetici ekranında incelenir, yanlış fotoğraf oradan kaldırılır. Rapor ederken bunu açıkça yaz.
- Arka plan süreçleri oturum kesilince ölebilir: ilerleme sorulunca `pgrep -f drive` ile süreç de kontrol edilir, yoksa aynı komutla yeniden başlatılır.
- Ön planda `timeout` ile yükleme çalıştırma (yarıda kesilir); hep arka planda.
- Sunucu tarafında `thumb.wikimedia.org`, `commons.wikimedia.org`, `upload.wikimedia.org`, `www.wikidata.org` izinli olmalı (ortam ağ ayarı).
- Yeni bağımlılık yok (Node `fetch`, Python `Pillow`).
- Sahibe rapor: eklenen sayısı, atlananlar (lisans/dosya yok) ve yapılmayanlar ayrı yazılır. "Bildir" isteklerinde yalnızca log + sayım bak, yoklama döngüsü kurma.
- Bitince CHANGELOG/PROJECT_STATUS'a tek satır.
