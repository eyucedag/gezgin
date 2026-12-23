# Proje Durumu

> Son güncelleme: 2026-12-03

## Mevcut aşama
**Aşama 1 — Temel Altyapı: TAMAMLANDI (2026-12-01).** Cihazda (iPhone, Expo Go) proje sahibi tarafından test edildi.

> Bitmiş işlerin ayrıntılı kayıtları `docs/archive/` altında: `STATUS_asama-1-5.md`, `STATUS_2026-12.md`.

### Test raporu
**Yapılan ve geçen testler (bu oturumda):**
| Test | Sonuç |
|---|---|
| TypeScript (3 paket) | ✅ hatasız |
| ESLint (expo config) | ✅ hatasız, uyarısız |
| `packages/design-tokens` birim testleri (kontrast) | ✅ 8/8 |
| `packages/shared` birim testleri (şemalar + DB/enum senkronu) | ✅ 11/11 |
| `apps/mobile` birim testleri (şifreli depo, UTF-8, hata eşleme, i18n kapsamı, bileşenler) | ✅ 22/22 |
| Veritabanı migration + RLS testleri (pgTAP, yerel PostgreSQL 16 + PostGIS, Supabase varsayılan izinleri taklit ediliyor) | ✅ 39/39 |
| Canlı Supabase: migration'lar (tekrar çalıştırmada atlanıyor) | ✅ |
| Canlı Supabase, misafir anahtarıyla: profil okuma boş liste, kullanıcı adı kontrolü çalışıyor; profil ekleme, rol atama, roller/onaylar/loglar okuma **reddediliyor** | ✅ |
| Canlı Supabase: tüm `public` tablolarında RLS açık, avatar bucket'ı hazır | ✅ |
| Supabase Security Advisor | ⚠️ 6 uyarı. Bilinçli tasarım olarak kabul edildi (SECURITY.md §9) |
| Veritabanı tipleri canlı veritabanından üretildi, uygulama bu tiplerle derleniyor | ✅ |
| Android + iOS JS paketleme (`expo export`) | ✅ başarılı |
| Yerel proje üretimi (`expo prebuild`): bundle id, şema, izinler | ✅ doğrulandı |
| `expo-doctor` | ⚠️ 18/20; 2 kontrol ağ erişimi olmadığı için çalışamadı (sorun bulunmadı) |

**Cihaz testi (proje sahibi, iPhone + Expo Go, 2026-11-29):**
- ✅ Kayıt + KVKK onayları → doğrulama e-postası → bağlantıyla uygulamaya dönüş → profil oluşturma (veritabanında doğrulandı: profil, 3 onay, traveler rolü)
- ✅ Profil kaydından sonraki yönlendirme döngüsü düzeltildi; uygulama profil varken doğrudan Harita sekmesiyle açılıyor (iPhone, Expo Go, 2026-12-01)
- ✅ Profil görüntüleme/düzenleme, koyu tema, çıkış/giriş (iPhone, Expo Go, 2026-12-01)
- ❌ Şifre sıfırlama: e-postadaki bağlantı açıldığında "siteye ulaşılamıyor". Ayarlar doğru (`exp://**` izinli); büyük olasılıkla bağlantı Expo Go'nun çalıştığı telefon dışında (bilgisayar / uygulama içi tarayıcı) açıldı. Öneri: bağlantı yerine 6 haneli kod (karar bekliyor)
- Test hesabı proje sahibinin isteğiyle silindi (2026-12-01); profil, rol ve onay kayıtları cascade ile silindi. Avatar dosyası Storage panelinden elle silinecek

**Yapılmamış testler:**
- Uçtan uca kayıt → e-posta → profil akışı (gerçek e-posta adresi ve cihaz gerekli; sahte adresle deneme, Supabase'in e-posta limitlerini harcadığı için yapılmadı)
- iOS ve Android cihazda çalıştırma (development build + cihaz gerekli)
- Gerçek AES-GCM şifreleme (yerel modül; testlerde taklit edildi, cihazda doğrulanacak)
- Fotoğraf seçme/yükleme ve EXIF temizlemenin cihazda doğrulanması
- Ekran okuyucu (VoiceOver/TalkBack) ve büyük yazı testleri
- CI iş akışının GitHub'da ilk çalışması (gönderildikten sonra görülecek)

### Bilinen sınırlamalar / bilinçli ertelemeler
- Kullanıcı adı 10 günde bir değiştirilebilir; eski ad 30 gün korunur (2026-12-11)
- Misafir modu (2026-12-03, proje sahibi kararıyla daraltıldı): misafir yalnızca pusula, rakım, acil durum ve SOS ışığını kullanır; haritada gezginlerin eklediği yerleri yalnızca simge olarak görür (dokununca giriş çağrısı). Yer ayrıntısı, puan, değerlendirme, arama, yakındaki yerler sunucuda da misafire kapalı (migration 0028). Misafir modu kalıcı değil. Cihaz testi bekleniyor.
- ~~Hesap silme ve veri dışa aktarma~~ ✅ 2026-12-03 (Aşama 6)
- CAPTCHA: proje sahibi 2026-12-12'de vazgeçti (eklenmeyecek)
- Yasal metinler **TASLAK** ve uygulamada öyle işaretli; hukuki inceleme gerekli
- ~~Uygulama ikonu ve açılış ekranı~~ ✅ 2026-12-03: proje sahibi "C — Patika rotası" taslağını seçti (kırık beyaz zemin, yeşil noktalı patika, kiremit varış iğnesi). Kaynak SVG'ler `apps/mobile/assets/source/`; açılış `expo-splash-screen` eklentisiyle (koyu temada koyu zemin). Expo Go'da görünmez, yalnızca derlemede.

### Yayın öncesi yapılacaklar (testlerden çıkan)
- ~~Uygulama içi hesap silme~~ ✅ 2026-12-03: `delete-account` Edge Function (dosyalar + yer fotoğrafı kayıtları + Auth kullanıcısı)
- E-posta bağlantısı bilgisayarda açılırsa: alan adı + "uygulamada aç" yönlendirme sayfası (veya kod tabanlı doğrulama)

### Yayın öncesi geri alınacak test ayarları
- Supabase Redirect URLs listesindeki `exp://**` (yalnızca Expo Go testleri için) kaldırılacak

### Proje sahibinden beklenenler
1. ~~Supabase proje URL'si~~ ✅ alındı (2026-11-29), uygulama bağlandı. Bağlantı test edildi: Auth erişilebilir, "Confirm email" açık
2. ~~Migration'ların uygulanması~~ ✅ 2026-11-29'da Management API ile uygulandı (0001–0004) ve canlıda doğrulandı
3. ~~Auth ayarları~~ ✅ 2026-11-29'da doğrulandı (Redirect URL `gezgin://**`, min. şifre 10, e-posta doğrulama açık). Not: yerleşik e-posta servisi saatte 2 e-posta ile sınırlı; yayından önce SMTP gerekli
4. ~~Expo hesabı~~ ✅ EAS projesi `@eyucedag/gezgin` oluşturuldu. Android APK derlemesi proje sahibinin isteğiyle iptal edildi; testler Expo Go ile yapılacak
5. Windows bilgisayarda Expo Go ile test (iPhone + Android): `docs/TESTING_EXPO_GO.md`. Önce Supabase'e `exp://**` redirect URL'si eklenmeli
6. iPhone'da test için Apple Developer üyeliği (yıllık ~$99); Android için gerekmez

## Kararlar (2026-11-29'da kabul edildi)

| # | Karar | Seçenekler | Karar |
|---|---|---|---|
| 1 | v1'in mağazaya çıkış dilimi | (a) Tüm v1 tek seferde · (b) v1.0 çekirdek + v1.1–1.3 | (b) |
| 2 | Harita karo sağlayıcısı | OpenFreeMap · MapTiler · Stadia · kendi PMTiles | Geliştirmede OpenFreeMap/MapTiler, üretimde kendi PMTiles |
| 3 | Başlangıç POI verisi ve OSM/ODbL | OSM içe aktarma (hukuki görüşle) · yalnızca resmî/açık veri + elle · yalnızca gezgin katkısı | Pilot bölge + hukuki görüş sonrası seçili OSM içe aktarma |
| 4 | Geocoding sağlayıcısı | Photon · MapTiler · kendi sunucu | Photon (proxy + önbellek) |
| 5 | Depo yapısı ve yönetim paneli teknolojisi | Monorepo + Next.js · Monorepo + Vite React · Expo Web | Monorepo + Vite React (SPA yeterli, sunucu gerekmez) |
| 6 | Sosyal giriş | Yalnızca e-posta · + Apple/Google | v1.0'da yalnızca e-posta, sonra Apple + Google |
| 7 | Uydu görünümü | Yok · ücretli sağlayıcı | v1'de yok |
| 8 | Profil doğrulama yöntemi | Topluluk/aktivite · telefon (SMS ücretli) · belge | Aktivite + moderatör incelemesi. Belge v2'de |
| 9 | "Mesajlaşma için profil onayı" anlamı | Doğrulanmış profil zorunlu · e-posta + tamamlanmış profil | E-posta doğrulanmış + tamamlanmış profil. Alıcı "yalnızca doğrulanmışlar" seçebilir |
| 10 | Konum paylaşılabilecek kişiler | Konuşması olanlar · ayrı "güvendiğim kişiler" listesi | Önce konuşması olanlar |
| 11 | Ücretsiz/alternatif konaklama | Alt kategori · özellik + filtre | Özellik + filtre |
| 12 | Yaş sınırı | 16+ · 18+ | 18+ |
| 13 | Gezgin Keşifleri filtre rengi | Petrol yeşili · mürdüm/magenta · başka | Mürdüm + rozet |
| 14 | İkon seti / yazı tipi | Lucide · Phosphor / Inter · Inter + Fraunces | Lucide + Inter |
| 15 | İlan moderasyonu | — | ⏸ v2'ye ertelendi (takas v1'de yok) |
| 16 | Satış ilanları v1'de | — | ✅ **Karar (2026-11-29): Ürün ve takas sistemi v1'de olmayacak, v2'ye taşındı** |
| 17 | GPS izi saklama süresi | 3 ay · 12 ay · kullanıcı seçer | Kullanıcı seçer, varsayılan 12 ay |
| 18 | Hesap silmede onaylı keşifler | Tamamen sil · anonimleştir | Anonimleştir (kullanım koşullarında belirtilir) |
| 19 | Kullanıcının kişisel acil kişileri | v1'de var · yok | v1.1 |
| 20 | Çevrimdışı senkronizasyon | Kendi outbox çözümümüz · PowerSync | Kendi outbox |
| 21 | Supabase bölgesi + KVKK yurt dışı aktarım | AB (Frankfurt) + standart sözleşme · Türkiye'de kendi sunucusu | AB + hukuki süreç |
| 22 | Pilot bölge | Bir il / bir rota (ör. Likya Yolu) / tüm Türkiye | Tek bölge pilot |
| 23 | Moderatörler | Yalnızca ekip · gönüllü topluluk moderatörleri | Başta ekip, sonra gönüllüler |
| 24 | Kod deposu | — | ✅ github.com/eyucedag/gezgin |
| 25 | Uygulama adı ve alan adı | "Gezgin Ekosistemi" geçici | Görünen ad "Gezgin", bundle id `com.eyucedag.gezgin` (yayından önce değiştirilebilir, sonra değiştirilemez). Alan adı sonra |

## Bir sonraki adım
1. Cihaz testleri: `docs/DEVICE_TEST_CHECKLIST.md` (⭐ işaretliler önce).
2. Proje sahibi: e-posta servisi (SMTP) kararı; yasal metinlerde denetleyici, iletişim ve itiraz yolu alanlarının doldurulması.
3. Avukat: yurt dışı aktarım dayanağı, VERBİS, yetkili mahkeme, kalan saklama süreleri.
4. Aşama 6 (yayına hazırlık): mağaza hesapları, gerçek derleme, e-posta bağlantıları için "uygulamada aç" sayfası, yayın öncesi `exp://**` yönlendirmesinin kaldırılması. Başlamadan kapsam açıklanır.
5. Ertelenenler: takas/değişim ilanları (v2). İptal edilenler: SMS doğrulaması, CAPTCHA (proje sahibi kararı, 2026-12-12).

## Son kayıtlar (yeni kayıt en alta eklenir)

_2026-12-11 → 2026-12-15 kayıtları (rota/profil sadeleştirme, KVKK adımları ve yasal metinler, çevrimdışı açılış, hata takibi, İngilizce, testler, temalar, rozetler, hava uyarısı, yükseklik, içilebilirlik kaldırma vb.) `docs/archive/STATUS_2026-12-11_15.md` dosyasına taşındı._

- **İki adımlı doğrulama kaldırıldı (2026-12-15):** Yönetici/moderatör yetkisi yalnızca rol kaydına bağlı (0080). Güvenlik azaldı: parolası ele geçirilen yönetici hesabı doğrudan yönetim verisine erişir; güçlü parola önerilir.
- 2026-12-14: 11 OSM önerisine Commons fotoğrafı yüklendi (Rüstem Paşa Camii hız sınırı nedeniyle eklenemedi; Galata Kulesi, Yerebatan, Alman Çeşmesi, Bozdoğan, Çemberlitaş, Sultanahmet yazar/çizim nedeniyle atlandı). Not: environment allowlist'e thumb.wikimedia.org eklendi.
- 2026-12-14: 1.748 OSM yeri place_submissions'a (pending_review) yüklendi; mükerrer denetimi proje sahibi isteğiyle atlandı. Fotoğraflar sırada (Commons, öncelik: müze/tarihi yapı/kale/manzara).
- 2026-12-14: 728 OSM doğa yeri daha place_submissions'a yüklendi (toplam OSM kaydı 2.506).
- 2026-12-14: İnceleme kilidi sadece bildirim oldu (web yönetim sitesi, migration 82 uzağa uygulandı). Mobil yönetici ekranı hâlâ düğmeleri gizliyor; istenirse değiştirilir (EAS gerekir). Gerçek sitede denenmedi.
- 2026-12-14: Öneri ayrıntısında il adı gösteriliyor (web). İlçe için sınır verisi gerekir; karar bekliyor. Gerçek sitede denenmedi.
- 2026-12-14: İlçe altyapısı hazır, sınır verisi yüklenmedi (Overpass GeoJSON bekleniyor). Veride OSM katkıcıları kredisi gerekir.
- 2026-12-14: Yönetici öneri düzenleme (web) eklendi; gerçek sitede denenmedi. Konum düzenleme kapsam dışı.
- 2026-12-14: Onaylanan/düzeltme bekleyen önerilerde düzenleme + haritadan kaldır (arşiv), özette onaylananlar (web). Gerçek sitede denenmedi.
- 2026-12-15: Admin sitesinde düzeltme isteyen kişinin adı gösterilir (liste + ayrıntı). Yalnızca web; EAS yayını gerekmez.
- 2026-12-15: Commons atfı: place_photos.source_url + galeri bağlantısı + Kullanım Koşulları §8 (sürüm artırıldı, yeniden onay). Hukukçu incelemesine eklenmeli (docs/legal/kullanim-kosullari.md madde 8). pnpm check geçti; cihaz testi yapılmadı.
- 2026-12-16 (fotoğraf, devir notu): Fotoğrafsız ~795 öneri kaldı. Commons (geo 300 m/2000 m, ad, OSM etiketi, LOOSE_LIC) tükendi; Wikidata yakın-görsel taraması betiği yazıldı (adaylar elle gözden geçirilmeden yüklenmez). Openverse: başvuru yapıldı ve e-posta doğrulandı, ama anonim kota doldu (429); jeton `client_credentials` ile alınmalı, kota açılınca denenecek. Mapillary: `graph.mapillary.com` ağ izni eklendi, anahtar ortam ağ sırrı olarak eklendi ama eski oturumda çalışmadı (sorgular boş); yeni oturumda önce tek sorguyla doğrulanır. Mapillary görselleri CC BY-SA 4.0; indirme için `cdn`/`scontent` adresleri ağ izni isteyebilir; altyazı "Fotoğraf: <kullanıcı>, CC BY-SA 4.0, Mapillary" ve source_url kısıtı (şu an yalnızca Commons) genişletilmeli (yeni migration).
- 2026-12-16: Admin toplu yükleme listesinde çoklu seçim + toplu reddet (A seçeneği; kalıcı silme yapılmadı). Testler: submissions.test.tsx 12/12. Gerçek sitede denenmedi.
- 2026-12-16: Önerilerde baştaki "0 " öneki (20 kayıt) ve [ilçe] etiketleri (55 kayıt) isimlerden kaldırıldı; "[Paylaşımlı]" ve "[??]" korundu. Yedek: oturum scratchpad'i (backup-names.json). Yayında olan 1 yer de yeniden adlandırıldı.
- 2026-12-16: Toplu yüklemede 'sadece fotoğrafı kaldır' (migration 90; uzak veritabanına uygulandı, tipler yenilendi). Not: uzak veritabanında başka bir oturumun 89 numaralı migration'ı (photo_source_mapillary) var, o dosya henüz main'de yok; numara çakışmasın diye benimki 90 oldu. Silinen fotoğrafların depolama dosyaları yetim kalır (temizlik işi yok).
- 2026-12-16: Fotoğraf kaldırma düğmesi liste yerine kayıt ayrıntı sayfasına taşındı (proje sahibi isteği); listedeki toplu fotoğraf düğmesi kaldırıldı.
- 2026-12-16: Yönetim sitesi Yerler sayfasına sıralama eklendi (popüler / ziyaret / yorum); migration 91 `admin_rank_places` uzak veritabanında. Gerçek sitede ekran testi yapılmadı.
- 2026-12-16: Toplu yükleme listesine internet popülerliği sütunu eklendi; veri (Vikipedi + OSM) yazıldı. Gerçek sitede ekran testi yapılmadı. Yeni kayıt eklenirse betik yeniden çalıştırılır.

- **Toplu yükleme (OSM) incelemesi (2026-12-18):** Ölçüt "gezginin işine yarar mı?". Türler tek tek incelendi (dini yapılar, kültür, ticari, konaklama, şarj, bisiklet, doğa, su, müze/tarihi yapı, arkeolojik alan, zirve, göl, plaj, küçük türler); her silme proje sahibinin onayıyla yapıldı, yedekler oturum geçici klasöründe (depoda değil). Silinen kaydın fotoğraf satırları gider, depolama dosyaları sahipsiz kalır (temizleme işi yok). Aktif toplu liste 728 → 477. "Doğa ve Keşif" 122 kayıt onaylandı. Bekleyen kararlar: kültürel alan 19, milli park 5, diğer doğa 24, kamp 27 + karavan 6, "0" işaretli kayıtlar.
- 2026-12-18: "0" işaretli kayıtlar incelendi (konum: OSM + Wikidata + adres; fotoğraf: Commons dosya bilgisi). Düzeltmeler uygulandı (CHANGELOG). Yapılmadı: Pertevniyal, Yenikapı Mevlevihanesi ve Kağıthan fotoğraflarının içeriği görülemedi (Wikimedia 429). Yenikapı Mevlevihanesi konumu açık karar. "Onaylananlarda fotoğrafı kaldır" özelliği (migration 0094) canlı admin sitesinde denenmedi.
- 2026-12-18: Yetim fotoğraf dosyaları temizlendi ve günlük `storage-cleanup` işine eklendi (migration 0095). Bundan sonra silinen/kaldırılan toplu yer fotoğraflarının dosyaları en geç ertesi gece depodan kalkar. KVKK açısından olumlu (veri gereğinden uzun tutulmaz). Mobil uygulama koduna dokunulmadı, yayın yok.
- 2026-12-18: Pertevniyal Çeşmesi fotoğrafı Commons küçük resmiyle görüntülendi: çeşme, uygun. Yenikapı Mevlevihanesi fotoğrafı Wikimedia "robot politikası" 429 nedeniyle yine görülemedi; Kağıthan fotoğrafının Commons dosya adı kayıtlı değil (yalnızca yazar/lisans altyazısı), bulunamadı. Kağıthan sonradan silindi; yalnızca Mevlevihane fotoğrafı açık.
- 2026-12-21 (fotoğraf, Mapillary doğrulandı): Mapillary anahtarı çalışıyor (`graph.mapillary.com/images`, `Authorization: OAuth proxy-injected`; görseller `scontent-iad3-1.xx.fbcdn.net`). Veritabanındaki `place_photos_source_url_check` Mapillary adresini (`https://www.mapillary.com/app/?pKey=<id>`) zaten kabul ediyor, ama bunu ekleyen "photo_source_mapillary" migration'ı (89) depoda (main) yok; uzak veritabanıyla depo arasında fark var. Fotoğrafsız 20 yer (14 bisiklet yolu, 4 şelale, 2 göl) için deneme: şelale ve göllerde hiç görüntü yok; 9 bisiklet yolunun yanında görüntü var ama neredeyse hepsi araç içi kamera (trafik, kamyon, gece) görüntüsü, gezgin fotoğrafı olarak uygun değil. Hiçbir şey yüklenmedi. Openverse: anonim kota 2026-12-21 ~14:00 UTC'de açılır; zamanlanmış arama bekliyor.
- 2026-12-21 (fotoğraf, Unsplash): Unsplash Access Key ortam ağ sırrı olarak eklendi (`api.unsplash.com`, `Authorization: Client-ID <anahtar>`; demo kota 50 istek/saat). Flickr: ücretsiz hesaplara API anahtarı verilmiyor, vazgeçildi. İzin listesine `api.flickr.com`, `live.staticflickr.com`, `api.unsplash.com`, `images.unsplash.com`, `pixabay.com`, `cdn.pixabay.com` eklendi. Fotoğrafsız 20 yer (14 bisiklet yolu, 4 şelale, 2 göl) için 20 Unsplash sorgusu: hiçbirinde yerin kendisi çıkmadı (genel İstanbul/şelale stok görselleri; 8 sorgu 0 sonuç). Hiçbir şey yüklenmedi. Unsplash/Pixabay lisansları CC değil; kullanılırsa `place_photos_source_url_check` genişletilmeli (yeni migration) ve API koşulları (Unsplash: kendi adresinden gösterim) ayrıca denetlenmeli.
- 2026-12-21: Ortam izin listesinden `api.unsplash.com`, `images.unsplash.com`, `pixabay.com`, `cdn.pixabay.com` çıkarıldı (proje sahibi isteği; Pixabay hiç denenmedi, Unsplash sonuç vermedi). `api.flickr.com` ve `live.staticflickr.com` listede duruyor (Flickr anahtarı alınamadı, kullanılmıyor). Unsplash ağ sırrı ortamda kayıtlı, istenirse ortam ayarlarından silinir.
- 2026-12-21: `api.flickr.com` ve `live.staticflickr.com` da ortam izin listesinden çıkarıldı (proje sahibi isteği). Fotoğraf kaynakları olarak izinli kalanlar: Wikimedia Commons/Wikidata, Openverse, Mapillary.
- 2026-12-21: Bisiklet rotası/zirve/şelale/göl (35 kayıt) incelendi: konumlar OSM ile doğrulandı (şelaleler tek nokta olduğundan yalnızca yakındaki dere denetlendi), 32 yayındaki yere açıklama yazıldı, Çerkezköy-Çatalca pini İstanbul'a (Silivri girişi) taşındı. Açık karar: Şahintepe Gölü (açıklamasız; silinsin mi?), Palamut Deresi ve Ayazma Dere Kenarı (kısa mahalle içi yollar; şimdilik kaldı).


### 2026-12-21 — "Diğer doğa keşfi" kaldırıldı
- Karar (proje sahibi): "Diğer doğa keşfi" alt kategorisi kaldırılır; kayıtları uygun gruplara dağıtılır. Seçilen yol: yeni "Orman / koru / park" grubu (`forest_park`, mükerrer yarıçapı 200 m).
- Dağıtım (36 yayında kayıt, ada göre; migration 0097 uzak veritabanında): 13 koy/körfez → Plaj / koy; Defterdarburnu (burun) → Manzara noktası; 4 tabiat parkı → Milli park / tabiat parkı; 18 orman, koru ve park → Orman / koru / park. Kayıt silinmedi, yalnızca alt kategori değişti; yeni toplam: plaj 43, milli park 31, manzara 14 (1'i arşivde), orman/koru/park 18.
- `other_nature` katalogda pasif olarak kaldı: 50 eski öneri kaydı ona bağlı (yabancı anahtar); yeni kayıt açılamaz. OSM içe aktarma betiği (`scripts/osm_to_xlsx.py`) güncellendi: koy → plaj, burun → manzara, orman/park → orman/koru/park, tepe → dağ/zirve.
- Yapılan testler: `pnpm check` (359 mobil, 57 yönetim, 42 paylaşılan test); geçiş canlı veritabanında geri alınan bir blokta denendi (sayılar yukarıdaki gibi). Yapılmayan testler: yerel pgTAP (bu kapta PostGIS kitaplığı yüklenmiyor), cihazda görünüm (filtre ve kart etiketleri).
- Açık nokta: 50 eski öneri kaydı (36 onaylı, 14 reddedilmiş) hâlâ `other_nature` gösteriyor; geçmiş kaydı olduğu için dokunulmadı.
- 2026-12-21 (konum ve fotoğraf kontrolü, yeni dağıtılan 36 kayıt): Konum: her yer Nominatim (OSM) ile adından arandı; 36'sının da noktası OSM'deki aynı adlı özellikle örtüşüyor (29'u 150 m içinde; Belgrad Ormanı 1,4 km, Karaağıl 0,6 km, Başıbüyük 0,5 km, Beykoz Spor Ormanı 0,8 km: büyük orman alanlarının merkezinden uzakta, alan içinde). Düzeltilen yok. Notlar: "Feneryolu Ormanı" Kadıköy'deki semt değil, Sarıyer Rumelifeneri'ndeki orman (OSM'de bu adla); Beykoz Spor Ormanı noktası İstanbul 2. Çevre Yolu üzerinde görünüyor (alan merkezine 0,8 km), taşımak istenirse söylenir.
- 2026-12-21 (fotoğraf, aynı 36 kayıt): 12'sinde fotoğraf vardı; 24'ü fotoğrafsız. Commons'ta koordinat (0,8-1 km) ve ad aramasıyla 3 olası fotoğraf bulundu ve "bekleyen" olarak yüklendi (yönetici fotoğraf kuyruğunda onaylanır): Çam Limanı Koyu (Oystercard, CC BY-SA 4.0; başlıkta koyun adı geçiyor) ve Mehmet Akif Ersoy Tabiat Parkı (Meryemb Ince, CC BY-SA 4.0; parkın kendi Commons kategorisinden orman karesi). Üçüncü olarak Pati Boğazı Koyu için Rumeli Feneri Kalesi'nden çekilmiş koy görüntüsü (Robin.r, CC0, 73 m) proje sahibinin onayıyla "bekleyen" ve "eşleşme emin değil" işaretli yüklendi (Wikimedia 429 yüzünden birkaç denemeden sonra). Uygun görülmeyip alınmayanlar: Defterdarburnu yakınındaki görüntüler (Ortaköy Camii gün batımı, Boğaz kareleri) burnu göstermiyor, kategorideki 2 çizim 18. yüzyıl gravürü; Alman Koyu için Heybeliada/Burgazada kareleri koyu belirtmiyor; Balık Koyu, Beykoz Korusu, Başıbüyük, Pendik, Hacetdere vb. yakınında yalnızca cami, çeşme, sokak, spor etkinliği fotoğrafı var. Kalan fotoğrafsız 20 yer (4 yerin fotoğrafı onay bekliyor): 11 koy/körfez, Defterdarburnu, Hacetdere ve Parkorman tabiat parkları, 7 orman/koru (Başıbüyük, Beykoz Korusu, Beykoz Spor Ormanı, Feneryolu, Halide Hanım, Karaağıl, Pendik). Openverse jetonumuz yok ve anonim kota ~3,4 saat dolu; Mapillary daha önce araç içi görüntü verdi. Bu yüzden fotoğraf kaynağı olarak kendi çektiğiniz fotoğraflar ya da kota açılınca Openverse kalıyor.

- 2026-12-21 (fotoğraf, ikinci tur, kalan 21 yer): Commons'ta tırnaksız ad ve yazım varyantı araması, kategori tahmini ve 2 km'lik koordinat araması yapıldı. Tek ek aday yüklendi: Kefal Ağzı Körfezi ← "Orman ve Deniz..." (Sinan Şahin, CC BY 3.0; İğneada hattında orman ve deniz, çekim noktası koya 1,35 km; "bekleyen", eşleşme emin değil). Elenenler: "Parkorman.jpg" (Diyarbakır Kayapınar'daki başka bir park), "Ketendere Küme Evleri" (başka bir Ketendere, Ege görünümlü), Kadırga/Karacaköy panoramio kareleri (başka yerler). Openverse hâlâ anonim kotada (429); Mapillary uygun değil (araç içi görüntü). Kalan 20 yer için yeni kaynak yok.
- 2026-12-21: Şahintepe Gölü silindi (proje sahibi onayı). Göl kaydı 4 kaldı. Palamut Deresi ve Ayazma Dere Kenarı şimdilik kalıyor.
- 2026-12-21 (yönetim sitesi arayüzü; proje sahibi: "tasarım veya kullanım iyileştirmesi", dört kalem + önce ekran görüntüsü): Menü gruplandı, mobil açılır menü, Özet sayfası tüm bekleyen işleri gösterir, tablo taşması giderildi (sabit başlık), yükleniyor iskeleti, boş durum kutusu, işlem sonrası bildirim (toast; yalnızca `meta: { toast: true }` işaretli işlemlerde). Koyu mod zaten vardı (`prefers-color-scheme`), değiştirilmedi. Testler: admin 61/61 (yeni `dashboard.test.tsx`: Özet sayaç ayrımı, "bekleyen iş yok", toast), `pnpm check` geçti. Yapıldı: sahte verili yerel önizlemede Playwright ekran görüntüleri (masaüstü açık/koyu, mobil). Yapılmadı: gerçek siteyle (canlı veri) deneme; Toast'ın canlı işlemlerde görünmesi; tablet genişliği. Yeni bağımlılık yok.
- 2026-12-21 (arşiv, kural 15): `PROJECT_STATUS.md` 40,8 KB → 19,6 KB ve `CHANGELOG.md` 55,8 KB → 39,2 KB. Taşınan kayıtlar metni değiştirilmeden `docs/archive/STATUS_2026-12-11_15.md` ve `docs/archive/CHANGELOG_2026-12-12_13.md` dosyalarına gitti (satır karşılaştırmasıyla hiçbir satırın kaybolmadığı doğrulandı). Ana dosyada bırakıldı: yönetici iki adımlı doğrulamanın kaldırılması kararı (0080). Açık kararlar zaten "Bir sonraki adım" ve `docs/KVKK.md` §6–7'de.
- 2026-12-21 (yönetim sitesi, tablet): Önizlemede 768 ve 1024 px'te beş sayfa denendi (Özet, Onaylananlar, Yerler, Kullanıcılar, Yer ekle). Düzeltilenler: tablo sayfayı yana taşırıyordu, dikey tablette menü açılır menüye geçti (≤ 900 px), form etiketleri girdinin üstüne alındı. Testler: admin 61/61, typecheck. Yapılmadı: gerçek iPad/tablet cihazı, canlı veri, 820/834 px ara genişlikler ve diğer sayfaların (Fotoğraflar, Videolar, Şikâyetler, Doğrulamalar, Ayarlar) tablet görünümü.
- 2026-12-21 (uygulama, 5 değişiklik): günün noktaları şeridi (günde 5 yer, telefonda saklanır), pusula/yükseklik sayfalarında "Kalibre et" düğmesi (ayrı sayfa yok), kayıt sonrası aynı sayfada kalma (düzenleme ekranları), tema renk örnekleri düzeltmesi, yer ekleme formunda il/ilçe (`point_area`, migration 0098 uzak veritabanında uygulandı). Cihazda denenmedi (Y18). Günün noktaları haritada halka ile de vurgulandı (proje sahibi onayıyla, aynı gün). Uyarı: uzak veritabanında git'te olmayan `20261221000097_retire_other_nature` migration'ı var (başka bir oturum/işlem uygulamış, depoya girmemiş); ayrıca 89 numaralı `photo_source_mapillary` için depo/veritabanı farkı sürüyor. CHANGELOG (~55 KB) ve PROJECT_STATUS (~41 KB) 40 KB sınırını aştı: eski kayıtların `docs/archive/` altına taşınması proje sahibine bildirildi.
- 2026-12-21 (yönetim sitesi, yayın hatası): Tablet commit'i (`98833c5`) `main`'de "Admin site (GitHub Pages)" derlemesini kırdı: medya sorgusunu bölerken fazladan bir `}` kalmıştı; tarayıcı bunu görmezden geliyor (önizlemede fark edilmedi) ama `vite build` CSS küçültücüsü "Invalid empty selector" ile durdu. Canlı site önceki sürümde kaldı (tablet düzeltmeleri yayına girmedi). Düzeltildi ve yerelde `vite build` ile doğrulandı. Ders: admin değişikliğini `main`'e göndermeden önce `pnpm --filter @gezgin/admin build` çalıştırılır (testler ve typecheck CSS'i denetlemiyor).
- 2026-12-21 (yönetim sitesi, Geri düğmesi): Listeden detaya girip geri dönünce artık aynı listeye, aynı süzgeç ve kaydırma konumuyla dönülüyor (ayrıntı CHANGELOG). **Yapılan test:** admin 65/65, `pnpm check` (tümü yeşil), `vite build`, önizlemede Playwright (Onaylananlar). **Yapılmayan:** gerçek sitede gerçek veriyle, Toplu düzeltme listesinde (önizleme verisinde kayıt yok), telefonda dokunmatik denenmedi.
Şehir kapsamı (2026-12-21): günün noktaları artık bulunduğun ilden seçilir, Yolculuk İhtiyaçları hariç (migration 0100 `daily_place_candidates`); cihazda denenmedi.
İlçe kapsamı (2026-12-21): günün noktaları bulunduğun ilçeden seçilir (az ise il, o da azsa çevre; migration 0120); cihazda denenmedi. Not: uzak veritabanında git'te olmayan migration'lar var (97, 99, 101–103; başka oturum) — depoya eklenmeli.
- 2026-12-21 (uygulama, 5 değişiklik): günün noktaları şeridi (günde 5 yer, telefonda saklanır), sensör kalibrasyonu sayfası, kayıt sonrası aynı sayfada kalma (düzenleme ekranları), tema renk örnekleri düzeltmesi, yer ekleme formunda il/ilçe (`point_area`, migration 0098 uzak veritabanında uygulandı). Cihazda denenmedi (Y18). Günün noktaları haritada halka ile de vurgulandı (proje sahibi onayıyla, aynı gün). Uyarı: uzak veritabanında git'te olmayan `20261221000097_retire_other_nature` migration'ı var (başka bir oturum/işlem uygulamış, depoya girmemiş); ayrıca 89 numaralı `photo_source_mapillary` için depo/veritabanı farkı sürüyor. CHANGELOG (~55 KB) ve PROJECT_STATUS (~41 KB) 40 KB sınırını aştı: eski kayıtların `docs/archive/` altına taşınması proje sahibine bildirildi.

### 2026-12-21 — Doğa ve Keşif tam incelemesi
- Kapsam (proje sahibi isteği): 141 yerin alt kategorisi, kategoriye uygunluğu, gezgine uygunluğu ve gereksizleri. OSM (Nominatim) ile şüpheli yerlerin özellik türü denetlendi. Öneri sunuldu, proje sahibi "hepsini uygula" dedi.
- Uygulanan (migration 0099; kimlik bazlı, silme yok): 7 kent ormanı/mesire alanı → `forest_park`; Garipçe Kalesi → `historic_building`; Mavramoloz Kadir Gölü → `lake`; Caddebostan (3→1) ve Menekşe (2→1) plajları birleştirildi (`merged`); 5 yer arşivlendi; 9 ad düzeltildi. Sonuç: orman/koru/park 25, milli park/tabiat parkı 22 (yayında), göl 5, arşivdeki doğa kaydı 7.
- Dragos Sahili (OSM'de manzara noktası; gerçekte sahil yürüyüşü) proje sahibi kararıyla Plaj / koy grubuna taşındı (migration 0101; 0100 numarası başka bir dalda kullanılıyor). Keçilik Kıyısı, Ergene Sahili, Küçük Malatra adlarına dokunulmadı.
- Fotoğraf: 6 bekleyen fotoğraf (2 önceki oturum, 4 bu oturum) proje sahibi hesabıyla onaylandı; Pati Boğazı ve Kefal Ağzı "eşleşme emin değil" işaretliydi. Fotoğrafsız 20 yer duruyor.
- Arşiv (kural 15): CHANGELOG 43 KB → 32 KB; 26 eski kayıt (şarj, kamp, cami, toplu silmeler) metni değişmeden `docs/archive/CHANGELOG_2026-12_yer_incelemeleri.md` dosyasına taşındı.
- Yapılan test: migration canlı veritabanında geri alınan blokta denendi, sayılar beklenenle eşleşti, sonra uygulandı. Yapılmayan: yerel pgTAP (PostGIS kütüphane uyumsuzluğu), cihazda deneme.
- Geri alma (aynı gün, yeniden kontrol sonrası; migration 0102): arşive alınan 5 yer yayına döndü. Gerekçeler tutmadı: Kasatura Körfezi resmî tabiatı koruma alanı (1987, ~315 ha, Vize/Kıyıköy; ziyaret koşulları doğrulanamadı); İstanbul Kelebek Çiftliği açık bir tesis; 3 bisiklet yolu için aleyhte kanıt yok (Palamut ve Ayazma için eski "şimdilik kalıyor" kararı vardı). Arşivdeki doğa kaydı yine 2'ye indi. Açık nokta: Kelebek Çiftliği alt kategorisi (Milli park / tabiat parkı) tam oturmuyor.

### 2026-12-21 — Yeni alt kategori: Doğa deneyimi / bahçe
- Karar (proje sahibi): Kelebek Çiftliği için ayrı bir alt kategori eklenir; benzer yerler aranır. `nature_experience` ("Doğa deneyimi / bahçe", Doğa grubu, ikon `flower-2`, yinelenen yarıçapı 150 m): botanik bahçe, kelebek bahçesi, arboretum gibi yürüyüşten çok ziyaret edilen doğa yerleri. Katalog, iki dilde etiket, ikon eşlemesi ve işaret ikonları güncellendi; migration 0103 uzak veritabanında uygulandı; İstanbul Kelebek Çiftliği taşındı. `scripts/osm_to_xlsx.py`: botanik bahçe etiketli bahçeler bu gruba düşer.
- Arama (OSM/Nominatim + web): adaylar sunuldu; proje sahibi "önerilen 4'ünü ekle" dedi. Eklendi (onay bekleyen toplu öneri, açık veri / OSM kaynağı, fotoğrafsız): Nezahat Gökyiğit Botanik Bahçesi, İstanbul Kuş Cenneti, Park of İstanbul Hayvanat Bahçesi; bekleyen Atatürk Arboretumu önerisi "Kültürel alan"dan bu gruba taşındı. Nezahat Gökyiğit noktası iki girişin ortası (OSM'de alan çokgeni bulunamadı); giriş ücretleri ve saatleri doğrulanmadı. İstanbul Akvaryum'a dokunulmadı. Mevcutlar: Atatürk Arboretumu (bekleyen öneri, şu an "Kültürel alan"), İstanbul Akvaryum (yayında, "Diğer kültür"). Daha önce reddedilen Alfred Heilbronn Botanik Bahçesi'ne dokunulmadı. Faruk Yalçın Hayvanat Bahçesi Kocaeli Darıca'da, kapsam dışı.
- Yapılan test: `pnpm check` geçti. Yapılmayan: cihazda deneme; EAS yayını aday kararından sonra yapıldı.

### 2026-12-21 — Zengin tema (şekil ve yazı)
- Proje sahibi kararları: başlıklarda Fraunces (yeni paket), güçlü yoğunluk, önce önizleme (`docs/design/theme-rich-preview.html`). Uygulandı: Fraunces başlıklar, köşeler (buton 14, kart 20, sheet 28), kart iç boşluğu 16, kısa gölge + nötr çizgi, çift dağ silueti, yuvarlak seçili sekme. Renk geçişleri, nokta dokusu, kart şeridi ve türetilmiş renk alanları denendi, proje sahibi isteğiyle aynı gün geri alındı. Ayrıntı: `docs/DESIGN_SYSTEM.md` §2b.
- Düzeltme: yer kartında üst çubuk, kaydırılan içeriğin üstüne biniyordu (`PlaceSheet`). Diğer alt kartlar tarandı; aynı kalıp yok.
- Test: `pnpm check` geçti; telefonda görsel kontrol yapılmadı. Not: paralel oturumlar `main` dalından yayın yapıyor; bu iş `main`'e birleşmeden yayınlanırsa sonraki bir `main` yayını üzerine yazar.
- 2026-12-21 (uygulama): pusula/yükseklik sayfalarındaki "Kalibre et" düğmesi kaldırıldı, yerine iOS ve Android için ayrı bilgi metni kondu (CalibrationPanel yerine SensorHelp); haritadaki mavi konum noktasına yön konisi eklendi (useUserHeading, setUserHeading komutu). Cihaz testi Y18 (2) ve (5).
- 2026-12-21 (uygulama): yön konisi adım adım dönüyordu; CSS geçişli işaretçiye çevrildi ve sensör eşiği inceltildi. Chromium'da denendi, telefonda denenmedi (Y18 (5)).
- 2026-12-21 (uygulama): yön konisi daraltıldı (±38° → ±28°) ve biraz kısaltıldı (30 → 27 px); Chromium'da görüntüsü kontrol edildi, telefonda denenmedi.
- 2026-12-21 (uygulama): günün noktalarında halka yerine köşede ampul rozeti, şerit ve yazı aynı sarı renkte; yoğunluk katmanı açık yeşil → koyu yeşil (kırmızı yok). Cihaz testi Y18 (6) ve (7).
- 2026-12-21 (uygulama): yoğunluk katmanı açık yeşil başlangıcı çok soluk olduğu için görünmüyordu; ramp belirginleştirildi (açık yeşil → çok koyu yeşil). Cihaz testi Y18 (7).
- 2026-12-22 (uygulama): yoğunluk katmanı hiçbir kategori seçili değilken de tüm kategorileri gösterir (proje sahibi kararı); günün noktalarında ilçenin kendi yerleri takviyede garanti edildi. Cihaz testi Y18 (7).
- 2026-12-22 (uygulama): yoğunluk katmanı biraz daha yakınken de görünsün diye eşik zoom 8 → 9 yapıldı (DENSITY_MAX_ZOOM). Cihaz testi Y18 (7).
- 2026-12-22 (uygulama): yoğunluk eşiği zoom yerine görünen genişliğe bağlandı: ekranda en az 100 km görünürken yoğunluk, daha yakınken yer işaretleri (DENSITY_MIN_SPAN_KM; telefon boyutundan bağımsız). Önceki zoom 8 → 9 değişikliği geri alındı. Cihaz testi Y18 (7).
- 2026-12-22 (uygulama): yoğunluk eşiği 100 km → 50 km (proje sahibi isteği; DENSITY_MIN_SPAN_KM). Cihaz testi Y18 (7).
