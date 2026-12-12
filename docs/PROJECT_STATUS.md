# Proje Durumu

> Son güncelleme: 2026-12-03

## Mevcut aşama
**Aşama 1 — Temel Altyapı: TAMAMLANDI (2026-12-01).** Cihazda (iPhone, Expo Go) proje sahibi tarafından test edildi.

## Aşama 2 — Harita ve Konumlar (devam ediyor)
Plan (güncel, 2026-12-01): 2a harita temeli ✅ → 2b kategoriler, yerler, yönetici yer ekleme → **2d+2e: gezgin önerileri + uygulama içi yönetim + bildirimler + hata bildirimi** → konaklayanlar için fotoğraf → web yönetim paneli (GitHub Pages) → **2c etkileşim/arama (kod tamamlandı)**.

**Kararlar (2026-12-01):**
- Harita filtresi: kategori seçilmeden hiçbir yer görünmez; yalnızca seçilen kategoriler (ve alt kategoriler) gösterilir; Gezgin Keşifleri tek başına tüm onaylı gezgin keşiflerini gösterir
- Herkes yer ekleyebilir; yönetici olmayanların önerileri yönetici onayına düşer (günde 10 sınır)
- Yönetim: hem uygulama içinde hem ayrı web sitesinde; web sitesi GitHub Pages'te (depo herkese açık)
- Fotoğraf: bütün yerlere, yalnızca "Burada konakladım" beyanı veren kullanıcılar; fotoğraflar yönetici onayından geçer (sonraki adım)
- Uygulama içi hata bildirimi (tür + açıklama + isteğe bağlı ekran görüntüsü + otomatik cihaz bilgisi) → yöneticilere
- Ayarlar profilden kaldırıldı; üst çubukta dişli simgesi

**Aşama 2 kararları (2026-12-01):**
- Harita: **MapLibre GL JS, WebView içinde** (Expo Go'da çalışması için). Stil ve katmanlar MapLibre standardında; çevrimdışı harita (Aşama 3) için yerel MapLibre'ye geçilecek
- Harita karoları: OpenFreeMap (ücretsiz, ticari kullanım serbest, anahtarsız; çevrimdışı indirme: indirme başına ≤3.000 karo ve ≤50 MB, ≤4 paralel istek, uygulamaya özel User-Agent; atıf zorunlu — ToS 2026-12-01'de okundu)
- Gerçek yerleri proje sahibi **yönetici olarak elle ekleyecek** (toplu OSM içe aktarma yok, pilot bölge kararı gerekmiyor)
- Şifre sıfırlamada 6 haneli kod: şimdilik yapılmayacak
- **Acil yardım kutusu ertelendi** (proje sahibi kararı). Doğrulanmış bilgiler hazır: 112, 81 ilde tek acil çağrı numarası (kaynak: https://www.112.gov.tr/hakkimizda, 2026-12-01); web ihbar: https://ihbar.ng112.gov.tr (kaynak: https://www.icisleri.gov.tr, 2026-12-01)
- `admin01` ve `admin02` hesaplarına yönetici rolü verildi (2026-12-01, denetim kaydıyla)
- Rol değişikliği (2026-12-01, proje sahibi isteği, denetim kaydıyla): **`admin01` yönetici, `admin02` normal kullanıcı**. Tek yönetici: `admin01`
- Haritadaki "Yönetici: …" ipucu yazısı kaldırıldı (proje sahibi isteği)
- Acil Durum kategorisi de ertelendi (veritabanında pasif)
- Git commit kimliği: `eyucedag <eyucedag@users.noreply.github.com>` (kişisel e-posta commit'lere yazılmaz)

### Yeni istek listesi (2026-12-01): plan ve kararlar
Proje sahibinin listesi üç parçaya ayrıldı; sıra kararı: **A: Araçlar + Acil → B: Sosyal profil → Aşama 3 (rota/yolculuk/çevrimdışı)**.
- **Harita:** "Google Maps olsun" isteğinin sonuçları anlatıldı: kredi kartlı Google Cloud hesabı, iPhone'da Expo Go'da çalışmaması (development build + Apple Developer), Google'ın çevrimdışı haritaya izin vermemesi, OSM yerlerinin kaybı. Proje sahibi önce "ücretsiz ama uydu olsun" dedi, ardından **"harita şimdilik aynı kalsın"** kararını verdi.
  - Ücretsiz uydu adayı: Esri ArcGIS Location Platform ücretsiz katmanı. Koşullar bu ortamdan doğrulanamadı (site erişilemiyor); ileride proje sahibinin hesap açmasıyla birlikte doğrulanacak.
- **Takip:** takip, takip edilenler ve ortak arkadaşlar olacak; herkese açık beğeni sayısı olmayacak (PRD §2.2'deki "takip yok" kararı bu şekilde değişti). Gizli profilde takip isteği onaylanır.
- **Video:** en fazla 30 saniye ve 25 MB; yönetici onayından sonra yayınlanacak. Depolama kotası dolunca proje sahibine bilgi verilecek (Supabase ücretsiz katmanı: 1 GB depolama, ayda 5 GB indirme).

## Rakip karşılaştırmasından 4 iş (2026-12-03, sıra 6 → 7 → 8 → 9)
Kararlar (proje sahibi): 6) saat/sezon/ücret yalnızca yönetici girer, kullanıcı tek dokunuşla "açık/kapanmış" der; 3+ "kapanmış" (30 gün, "açık"tan fazla) yöneticiye bildirim. 7) aramada küçük resim + sıralama (yakınlık/puan/yorum), kartta tam ekran galeri. 8) uzakta yoğunluk haritası, yakında işaretler; özet sunucuda. 9) ücretsiz, düşük çözünürlük: uydu EOX Sentinel-2 cloudless, topo eşyükselti + gölgelendirme katmanı; anahtar yok.
- **6: kod tamamlandı, cihaz testi bekleniyor.** Migration 0045 uzakta uygulandı, `push` yeniden yayınlandı. Testler: pgTAP 35 (14 kontrol), bileşen testi `placeInfo.test.tsx`, push metin testi.
- **7: kod tamamlandı (2026-12-06), cihaz testi bekleniyor.** Migration 0047 uzakta uygulandı; pgTAP 37 (6 kontrol), sıralama testi `sortPlaceHits.test.ts`. Mesafe sayısı gösterilmiyor (proje sahibi kararı), "En yakın" yalnızca sıralamada kullanılıyor.
- **8: kod tamamlandı (2026-12-06), cihaz testi bekleniyor.** Migration 0048 uzakta uygulandı; pgTAP 38 (5 kontrol), `density.test.ts`; ısı katmanı gerçek Chromium'da çizdirildi. Sınırlar: uzak görünümde yalnızca ana alt kategori sayılır (ek alt kategoriler değil) ve imkan süzgeci uygulanmaz; yaklaşınca ikisi de geçerli.
- **9: kaldırıldı (2026-12-06, proje sahibi kararı).** Önceki not: Yeni bağımlılık: `maplibre-contour` 0.1.1 (BSD-3, harita sayfasına CDN'den, SRI). Topoğrafik görünüm gerçek Chromium'da çizdirildi (gölgelendirme + eğriler). **Uydu döşemeleri bu ortamdan erişilemedi** (tiles.maps.eox.at); adres biçimi ve EOX kullanım koşulları telefonda / mağaza öncesi doğrulanmalı. 2018 sonrası EOX katmanları ticari olmayan lisanslı olduğu için 2016 katmanı seçildi.

## Aşama 5 — Mesajlaşma + bildirimler (başladı 2026-12-02)
**Kararlar (proje sahibi, 2026-12-02):** karşılıklı takip doğrudan, diğerleri mesaj isteği (Ayarlar'dan kapatılabilir); mesajlarda yazı + fotoğraf + konum; telefon bildirimi şimdilik yalnızca iPhone (Android Expo Go'da uzak bildirim yok; APK kararı Aşama 6'da); "Görüldü" var, ayardan kapatılabilir. Yalnızca birebir sohbet (grup yok).
**Parçalar:** 5a mesajlaşma temeli → 5b fotoğraf + konum mesajı → 5c telefon bildirimleri + tercihler → 5d şikâyet sistemi.

### 5d — Şikâyet ve moderasyon: kod tamamlandı, cihaz testi bekleniyor
**Kararlar (2026-12-03):** kısa neden listesi (spam, uygunsuz, taciz, diğer); yaptırımlar: gizle, uyar, süreli kısıtla (1/7/30 gün), askıya al (+ kaldırma).
- `content_reports` (anlık kopya, aynı kişi aynı içeriği bir kez şikâyet eder, günde 20), `profiles.restricted_until` / `suspended_at` (yalnızca yönetici RPC'si değiştirir), yazma engeli tetikleyicileri (posts, post_comments, messages; hata P0403). Her işlem `moderation_logs`'a yazılır.
- Not: "Yorumu gizle" yorumu siler (yorumlarda gizli durumu yok); paylaşım gizlenir, mesaj herkes için silinir.
- **Yapılan testler:** 17 pgTAP (mesaj/paylaşım/kişi şikâyeti, "diğer" açıklaması, kendini şikâyet edememe, tabloya doğrudan erişim yok, yalnızca yönetici listesi, sohbet dışındakinin mesajı şikâyet edememesi, yöneticinin yalnızca o mesajı görmesi, yönetici bildirimi, gizleme, kısıtlama → paylaşım/mesaj engeli + bildirim, kaldırma); 1 mobil test (şikâyet ekranı kuralları). Web panel typecheck/lint/test.
- **Yapılmayan testler:** Telefonda dört yerden şikâyet etme, yönetim panelinde (uygulama + web) işlem yapma, kısıtlanan hesabın uyarı bandı ve bildirimleri.

### 5c — Telefon bildirimleri: kod tamamlandı, cihaz testi bekleniyor
**Kararlar (2026-12-02):** mesaj içeriği bildirimde görünür, Ayarlar'dan gizlenebilir; izin Mesajlar sekmesindeki kart + Ayarlar'dan istenir. Android Expo Go'da uzak bildirim yok (paketin kendi uyarısıyla doğrulandı); APK kararı Aşama 6'da.
- Altyapı: `push_tokens` (bir telefon bir hesaba bağlı), `push_outbox` (gönderim kaydı, hata nedeni), `profiles.push_prefs` / `push_show_preview`. Tetikleyiciler: `notifications` ekleme ve `messages` ekleme (yalnızca kabul edilmiş sohbetler; istekler bir kez "mesaj isteği" olarak gider). `pg_net` ile Edge Function çağrısı; URL ve gizli anahtar Vault'ta, fonksiyonda `PUSH_WEBHOOK_SECRET`.
- Bildirim metinleri uygulamadaki bildirim listesiyle aynıdır (translation.json'dan üretilir).
- **Yapılan testler:** 10 pgTAP (kayıt/durum, jeton ve kuyruğun okunamaması, mesajın telefonu olan alıcıya kuyruklanması, telefonsuz kullanıcıya kuyruklanmaması, isteğin tek bildirim olması, jetonun hesap değiştirmesi, başkasının jetonunu silememe); Edge Function metin/kategori/yönlendirme testleri; 4 mobil test (güvenli yönlendirme, şablonların güncelliği, ayarlar). Canlıda uçtan uca: gizli anahtarsız çağrı 401; Vault + pg_net → fonksiyon → kuyruk satırı işlendi ("no_tokens"), test satırı silindi.
- **Yapılmayan testler:** Gerçek iPhone'da izin, jeton kaydı ve Expo'dan bildirimin gelmesi; bildirime dokununca doğru ekranın açılması (uygulama açık/kapalı); açık sohbette bant gösterilmemesi; kategori ve içerik gizleme ayarlarının etkisi; çıkışta kaydın silinmesi.

### 5b — Fotoğraf ve konum mesajları: kod tamamlandı, cihaz testi bekleniyor
- Fotoğraf: gönderenin klasörüne yüklenir (yeni sohbetin ilk mesajı da fotoğraf olabilir), sonra RPC mesaja bağlar; dosya yüklenmeden mesaj gönderilemez, başkasının dosyası gönderilemez. Okuma: sohbetin iki üyesi. Gönderim başarısız olursa dosya kalabilir (yeniden denemede tekrar yüklenmez); yetim dosya temizliği Aşama 6'da.
- Konum: nokta (anlık konum ya da haritadan) veya Gezgin yeri (sunucu adını ve herkese açık noktasını yazar). Yer kartından "Mesajla gönder".
- **Yapılan testler:** 13 pgTAP (yüklenmemiş/başkasının fotoğrafı, fotoğraf mesajı ve açıklaması, üyenin okuyabilmesi, yabancının okuyamaması, başkasının klasörüne yükleme engeli, nokta ve yer konumu, yaklaşık yerin yaklaşık noktayla gitmesi, gizli yerin engellenmesi, silmede fotoğraf bağının kalkması); 2 mobil test (fotoğraf + konum görünümü ve haritaya geçiş, "Şu anki konumum" gönderimi). Canlıda kova ve erişim kuralları doğrulandı.
- **Yapılmayan testler:** Telefonda fotoğraf seçip gönderme ve karşı tarafta görünmesi, tam ekran açma, anlık konum gönderme, haritadan seçip gönderme ve sohbete dönüş, yer kartından "Mesajla gönder", fotoğraflı mesajı silme.

### 5a — Mesajlaşma temeli: kod tamamlandı, cihaz testi bekleniyor
- Tablolar: `conversations` (iki kişi, durum active/request/declined), `conversation_members` (okundu, "benden sil"), `messages` (cihazda üretilen id → tekrar gönderimde çift kayıt olmaz). Yazma yalnızca RPC ile; okuma RLS ile yalnızca üyeler.
- İstek kuralı: kabul edilene kadar tek mesaj; reddetme gösterilmez; sonradan karşılıklı takipleşirlerse sohbet açılır. Hız sınırı: günde 1000 mesaj, 50 yeni sohbet.
- "Keşfet" sekmesi "Sosyal" olarak adlandırıldı (proje sahibi, 2026-12-02). Mesaj isteği ayarının altında açık/kapalı durumu anlatan açıklama var (kapalı: yalnızca karşılıklı takip yazar, diğerleri "Mesaj gönder"i görmez, mevcut sohbetler etkilenmez).
- Mesajlar sekmesinin üstünde "Takip ettiklerinde ara" (proje sahibi isteği): takip ettiklerin arasında ad/kullanıcı adıyla arayıp sohbet başlatılır. Arama cihazda yapılır (takip listesi zaten yüklü); Türkçe harfler ve büyük/küçük harf fark etmez. Cihaz testi bekleniyor.
- Bilinen sınırlar: mesaj bildirimleri telefona henüz gitmiyor (5c); mesaj isteği için uygulama içi bildirim var. Hata kodu P0409 sunucuda gönderim kilidi için de kullanıldığından sohbet ekranı bunu kendi metniyle gösteriyor.
- **Yapılan testler:** 24 pgTAP (karşılıklı takip/istek/kapalı istek izinleri, tekrar gönderim, boş mesaj, doğrudan yazma engeli, okunmamış sayısı ve rozet, "Görüldü" ve kapatılması, yabancıların okuyamaması, tek mesaj kuralı, istek bildirimi, reddetmenin gizlenmesi, silme yetkisi, engelleme); 5 mobil test (Görüldü, istek kabul ekranı, bekleyen istek, anında gönderim ve hata, yeni sohbette istek notu). Canlı veritabanında Realtime yayınına iki tablonun eklendiği doğrulandı.
- **Yapılmayan testler:** İki gerçek hesap arasında anlık iletim (iPhone ↔ Android), klavye açıkken yazma kutusunun yeri (özellikle Android), okunmamış rozeti, "Görüldü"nün canlı değişmesi, istek kabul/ret akışı, uzun basarak silme.

## Aşama 4'ün kalanı — beceri kartları ve seyahat istatistikleri: kod tamamlandı, cihaz testi bekleniyor
**Kararlar (proje sahibi, 2026-12-02):** hazır liste + serbest yazı; istatistikler yalnızca "Gittim" işaretli yerlerden; profilini görebilen herkes görür, Ayarlar'dan kapatılabilir; Türkiye il haritası da olsun.
- Beceriler: 20 hazır beceri (en fazla 10) + en fazla 3 serbest beceri (2–40 karakter). Serbest beceriler "Hakkımda" metni gibi kullanıcı içeriğidir; ayrı moderasyon yok. Kendi beyanı olduğu profilde belirtilir.
- İstatistik: ülke/il/yer sayısı, il haritası, listeler. Gizli (restricted) yerler sayılmaz; yaklaşık konumlu yerler yaklaşık noktalarıyla hesaplanır. Sahibi gizlediyse başkaları sekmeyi hiç görmez; sahibi görür ve "gizledin" notu çıkar.
- Sınır verisi Natural Earth (kamu malı, atıf gerekmez ama kaynak belirtildi). Sadeleştirme nedeniyle sınıra çok yakın noktalar en yakın bölgeye atanır (ülke ~20 km, il ~10 km). Bilinen sınır: Monako gibi çok küçük ülkelerde nokta komşu ülkeye düşebilir.
- **Yapılan testler:** 14 pgTAP (sayım, ülke/il, gizli yer hariç, herkese açık/gizli profil, kapatma ayarı, misafir, doğrudan tablo erişimi, beceri listesi ve serbest beceri kuralları, gizli profilin becerileri); 4 mobil test (beceri kartları, serbest beceri doğrulama, istatistik görünümü, 81 il). Canlı veritabanında İstanbul, İzmir, Midilli (Yunanistan) ve Lefkoşa noktalarıyla bölge eşleşmesi doğrulandı. Harita çizimi tarayıcıda görsel olarak kontrol edildi.
- **Yapılmayan testler:** Telefonda profil düzenlemede beceri seçme/ekleme, profilde kartlar, İstatistik sekmesi ve haritanın görünümü (açık/koyu mod), Ayarlar'daki kapatma ve başka hesaptan sekmenin kaybolması.

## Aşama 3 — Rota, yolculuk, çevrimdışı, konum paylaşımı (başladı 2026-12-02)
**Kararlar (proje sahibi, 2026-12-02):**
- Yolculuk takibi şimdilik yalnızca uygulama açıkken (Expo Go). Arka plan takibi yayın öncesi derlenmiş sürümde.
- Rota çizgisi duraklar arası düz çizgi (servis yok, ücretsiz); gerçek mesafe yolculukta GPS'ten.
- Çevrimdışı harita: rota çevresi indirilecek (OpenFreeMap sınırları: indirme başına en fazla 3.000 parça ve 50 MB).
- Konum paylaşımı Aşama 3'ün son adımı.
- Parçalar: 3a rotalar → 3b yolculuk → 3c çevrimdışı → 3d konum paylaşımı.
- Rotalar şimdilik yalnızca sahibine görünür; paylaşım Keşfet ile gelecek.

### Proje sahibi istekleri, 2. tur (2026-12-02): kod tamamlandı, cihaz testi bekleniyor
- **Yolculuk:**
  - Proje sahibinin 3 yolculuğu aslında sunucuya kaydedilmişti (canlıda doğrulandı); sorun görünürlük ve geri bildirimdi.
  - "Bitir"de artık Kaydet / Kaydetmeden sil / Vazgeç seçenekleri var. Kaydedince Yolculuklarım açılıyor; henüz gönderilmemiş yolculuklar listede "gönderiliyor" olarak görünüyor ve gönderim bitince liste yenileniyor. Yolculuklarım Profil'e de eklendi.
  - Yolculuk haritası: konum noktası artık her GPS okumasıyla güncelleniyor (izde kullanılmayacak kadar kötü doğruluktaki okumalarla bile). Harita seni takip ediyor ("Haritada beni takip et", varsayılan açık). İlk okumadan önce son bilinen konuma gidiyor. Önceden ilk nokta yoksa Türkiye ortasına yakınlaşmış açılıyordu.
  - Test sırasında bulunan yarış durumu: yolculuk başlar başlamaz "kaydetmeden sil" denirse sunucuda sahipsiz kayıt kalabiliyordu. Artık silme işareti her zaman kuyruğa giriyor.
- **Hata (proje sahibi buldu, düzeltildi):** Yolculuklarım ekranı açılınca uygulama çöküyor, yalnızca "Gezgin" başlığı kalıyordu. Sebep: depodan her çizimde yeni dizi döndüren bir zustand seçicisi (`pending.filter(...)`) sonsuz yeniden çizime yol açıyordu. Seçici düzeltildi; ekranı çizen bir regresyon testi eklendi (düzeltme geri alınınca test aynı hatayla düşüyor).
- **Beğeni** (proje sahibi isteğiyle "beğeni yok" kararı değişti): gönderi ve yorum beğenme, beğeni sayısı görünüyor.
- **Yorumlara yanıt:** tek seviye. Yorum sahibine `comment_reply` bildirimi gidiyor.
- **Etiketleme:** gönderide ve yorumda `@kullanıcıadı`. Yazarken öneri listesi çıkıyor; etiket dokunulabilir. Etiketlenen kişi gönderiyi görebiliyorsa `mentioned` bildirimi alıyor (en fazla 10 kişi).
- **Kullanıcı adı değiştirme:** 10 günde bir (`change_username`, denetim kaydı). Eski etiketler yeni ada yönlenmiyor.
- **Veritabanı:** migration 0019, 17 pgTAP testi.
- **Testler:**
  - Yapılanlar: veritabanı 273/273, uygulama 98/98; typecheck ve lint temiz; Android paketleme başarılı.
  - Yapılmadı: telefonda test.

### Proje sahibi istekleri (2026-12-02): kod tamamlandı, cihaz testi bekleniyor
- **Keşfet:** Arama kutusu boşken takip edilen kişilerin paylaşımları en yeniden eskiye listeleniyor (`following_feed`, migration 0018, 4 pgTAP testi). Gizli profiller yalnızca kabul edilmiş takipte, engellenenler hiç görünmüyor. Kişi araması aynı ekranda. Akışta kullanıcının kendi paylaşımları da var (yayında + onay bekleyen videolu; migration 0020, proje sahibi isteği 2026-12-02).
- **Kaydedilmemiş değişiklikler (proje sahibi isteği 2026-12-02):** Kaydetme düğmesi olan sayfalardan değişiklikle çıkarken "Kaydet / Kaydetme / Sayfada kal" sorulur. İlk profil kurulumu ve giriş/kayıt ekranları kapsam dışı. Profil kaydından sonra profil görünümü de yenilenir (kapak fotoğrafı hatası).
- **Emoji renkleri (proje sahibi isteği 2026-12-02):** Emojiler tema ile değişmez; emoji dizileri platformun renkli emoji yazı tipiyle çizilir (Inter bazı emojilerin tek renkli glifini içeriyor). Tek satırlı metin kutularında uygulanmadı (ad, başlık vb.; emoji nadir).
- **Klavye ve geri tuşu (proje sahibi isteği 2026-12-02):** Her metin kutusunda klavyeyi kapatma düğmesi (iOS: klavye üstü çubuk, Android: klavye üstünde yüzen düğme). Başlığında geri düğmesi olmayan her sayfaya (modal sayfalar, yönetim paneli girişi) geri düğmesi eklendi. Sekme ana sayfalarında (Harita, Keşfet, Rotalar, Profil) geri düğmesi yok; bunlar en alt seviye.
- **Kullanılabilirlik denetimi (2026-12-02):** Geri alınamaz/etkisi büyük işlemler onaylı (çıkış, takibi bırakma, engelleme, silmeler); hiçbir işlem sessizce başarısız olmaz; yükleme hatası her sayfada "Tekrar dene" ile gösterilir; kaydırınca klavye kapanır. Ayrıntı: CHANGELOG.
- **Aşağı çekip yenileme:** `Screen` kullanan bütün ekranlarda ve bütün listelerde. Yenileme, ekranda görünen bütün verileri yeniden çekiyor (`useRefreshControl`).
- **Harita döndürme (proje sahibi isteği):** İki parmakla döndürme açıldı; eğim (3B) kapalı kalıyor. Harita dönükken sol alttaki düğmelerin üstünde kuzeyi gösteren bir pusula düğmesi çıkıyor; basınca kuzey yukarı geliyor. Chromium'da iki parmak hareketiyle ~52° döndürme ve sıfırlama denendi ✅.
- **Açılışta konum (proje sahibi isteği):** Harita ilk yüklendiğinde konum izni varsa konuma gidiyor. İzin yoksa açıklama ekranı kurulum başına bir kez gösteriliyor; kalıcı olarak kapalıysa hiçbir şey gösterilmiyor ve harita Türkiye görünümünde açılıyor. Arama ya da kaydedilenlerden gelen "yere git" isteği varsa o öncelikli.
- **Hareket halinde konum:** Ana haritadaki konum noktası yalnızca "konumum" düğmesine basınca bir kez alınıyordu, sonra güncellenmiyordu. Artık harita ekrandayken ve izin varken sürekli izleniyor (orta doğruluk, 10 m / 5 sn). İzin istemiyor; izin akışı aynı.
- **Testler:**
  - Yapılanlar: veritabanı 256/256, uygulama 94/94; typecheck ve lint temiz; iOS paketleme başarılı.
  - Yapılmadı: telefonda test.

### 3d — Konum paylaşımı: kod tamamlandı, cihaz testi bekleniyor
- **Kurallar:** Varsayılan kapalı.
  - Yalnızca karşılıklı takipleşilen kişilerle, tek tek seçilerek; tek seferde 1–20 kişi.
  - Süre: 30 dk / 1 / 2 / 8 / 24 sa.
  - Hassasiyet: tam ya da yaklaşık. Yaklaşık konum sunucuda ~1 km'ye yuvarlanır; tam koordinat karşı tarafa gitmez.
- **Gizlilik:**
  - Konum geçmişi tutulmuyor (`last_locations` yalnızca son konum).
  - Son konum yalnızca aktif paylaşım varken saklanıyor; tüm paylaşımlar durunca siliniyor.
  - Engelleme ve takibi bırakma paylaşımı anında bitiriyor (tetikleyiciler).
  - Tablolara doğrudan erişim yok.
- **Veritabanı** (migration 0017): `location_shares`, `last_locations`. RPC'ler: `start_location_share`, `stop_location_share`, `update_my_location`, `my_location_shares`, `shared_with_me`, `my_mutual_followers`. 14 pgTAP testi.
- **Uygulama:**
  - Profil → "Konum paylaşımı": kişi, süre ve hassasiyet seçimi; aktif paylaşımlar (tek tek ya da hepsini durdur); seninle paylaşanlar ("Haritada göster").
  - Paylaşan kişiler ana haritada mor noktayla ve adıyla görünüyor.
  - Konum uygulama açıkken dakikada bir gönderiliyor. Paylaşılan kişiye bildirim gidiyor.
- **Testler:**
  - Yapılanlar: veritabanı 252/252; uygulama testleri; typecheck ve lint temiz; Android paketleme başarılı; Chromium'da haritada kişi işareti ✅.
  - Yapılmadı: iki telefon arasında gerçek paylaşım.

### Aşama 3 özeti
- 3a–3d kodlandı (2026-12-02). Çıkış ölçütü olan "gerçek cihazda 1 saatlik yolculuk testi ve uçak modunda rota görüntüleme" proje sahibinin cihaz testine kaldı.
- Arka plan takibi, derlenmiş sürüme (yayın öncesi) bırakıldı.

### 3c — Çevrimdışı harita: kod tamamlandı, cihaz testi bekleniyor
- **İndirme:** Rota ekranında "Çevrimdışı kullanım için indir". Rotanın çevresi (her yöne ~2 km, yakınlaştırma 6–14) iniyor: stil, simgeler, yazı tipleri (Latin, Türkçe harfler, noktalama) ve harita parçaları. Paketler cihazda `document/offline/<rota>/` altında.
- **OpenFreeMap kuralları uygulanıyor:** indirme başına en fazla 3.000 parça ve 50 MB, 4 paralel istek, uygulamaya özel tanıtım bilgisi (User-Agent).
  - Parça sayısı sınırı aşarsa ayrıntı düzeyi 14'ten 11'e kadar otomatik düşüyor; yine sığmazsa indirme başlamadan uyarı veriliyor.
  - Hesaplanan örnekler: 650 km tam ayrıntıyla, 1.500 km 13. düzeyde sığıyor.
- **Kullanım:** Paket varsa rota ve yolculuk haritaları her şeyi telefondan okuyor (MapLibre `gzoff://` protokolü). Uygulama yalnızca beyaz listedeki dosya yollarını cevaplıyor (`OFFLINE_PATH`); başka dosya okunamıyor. Paket dışındaki parçalar boş çiziliyor, hata vermiyor.
- **Rota değişince:** "Rota indirmeden sonra değişti" uyarısı ve "Yeniden indir". Paket silinebiliyor; yarım kalan indirmeler temizleniyor.
- **Yeni paket yok** (expo-file-system zaten vardı).
- **Testler:**
  - Yapılanlar:
    - Parça planlama, yol beyaz listesi (dizin dışına çıkma denemeleri reddediliyor), base64; uygulama testlerinin tamamı; typecheck ve lint temiz; iOS paketleme başarılı.
    - **Chromium'da internetsiz uçtan uca deneme:** gerçek bir paket indirildi (51 parça, 0,9 MB). Harita, OpenFreeMap'e giden bütün istekler engelliyken paketten çizildi; dış istek 0, hata 0 ✅.
  - Yapılmadı: telefonda indirme ve uçak modunda açma.

### 3b — Yolculuk takibi: kod tamamlandı, cihaz testi bekleniyor
- **Veritabanı** (migration 0016):
  - Tablolar `journeys`, `journey_points`.
  - RPC'ler: `start_journey` (kimlik cihazda üretilir, tekrar gönderim zararsız), `append_journey_points` (en fazla 500'lük partiler, sıra numarasıyla tekrarsız), `update_journey` (bitmiş yolculuk yeniden açılmaz), `delete_journey` (yalnızca iz ya da tamamı).
  - "İzimi sakla" kapalıysa noktalar sunucuya hiç kaydedilmez.
  - 11 pgTAP testi.
- **Uygulama:**
  - Başlatma ekranı: neyin kaydedildiği, yalnızca uygulama açıkken kayıt uyarısı, "İzimi sakla" seçeneği, açıklamalı konum izni.
  - Yolculuk ekranı: harita (rota, iz ve konum), mesafe, hareket süresi, geçilen duraklar; duraklat / devam / bitir; ekranı açık tut.
  - Rotalar sekmesinde devam eden yolculuk şeridi, "Serbest yolculuk başlat" ve "Yolculuklarım". Yolculuk ayrıntısında harita üzerinde iz; izi ya da yolculuğu silme.
- **GPS filtresi** (`features/journeys/track.ts`): 50 m'den kötü doğrulukları atar; 5 m altı titreşimi saklamaz; 70 m/s üstü sıçramaları atar; 2 dakikadan uzun boşluklar hareket süresine sayılmaz. Duraklatmadan sonra yeni bölüm başlar, aradaki yol sayılmaz. Durak 100 m yakınından geçilince "geçildi" sayılır.
- **Kayıt ve gönderim:** Kaydedici uygulamanın kökünde çalışır; sekme değişse de kayıt sürer. Kayıt cihazda (AsyncStorage) tutulur ve 30 sn'de bir ya da uygulama öne gelince gönderilir. Uygulama kapanıp açılınca yolculuk kaldığı yerden devam eder.
- **Testte bulunan:** bekleyen yolculukların gönderim hataları sessizce yutuluyordu; artık kaydediliyor ve ekranda "telefonda tutuluyor" notu gösteriliyor.
- **Testler:**
  - Yapılanlar: veritabanı 238/238, uygulama 89/89 (GPS filtresi, duraklatma, gönderim kuyruğu); typecheck ve lint temiz; Android paketleme başarılı.
  - Yapılmadı: telefonda gerçek yürüyüş (yol haritasındaki "1 saatlik yolculuk testi" ölçütü).

### 3a — Rotalar: kod tamamlandı, cihaz testi bekleniyor
- **Veritabanı** (migration 0015):
  - Tablolar `routes`, `route_stops`; enum'lar `route_mode`, `route_stop_type`.
  - RPC'ler: `save_route` (rota ve sıralı duraklar tek işlemde), `add_route_stop` (yer kartından), `delete_route`. Okuma yalnızca sahibine (RLS).
  - Yer durağı, yerin adını ve kamuya açık (yuvarlanmış) noktasını alır; kısıtlı yerler eklenemez.
  - 12 pgTAP testi.
- **Uygulama:**
  - Rotalar sekmesi: liste ve "Yeni rota".
  - Rota düzenleme: ad, tür, tarihler (GG.AA.YYYY), notlar. Duraklar için ad, tür, yukarı/aşağı taşı, sil; "Haritadan durak ekle" artı imleciyle; duraklar arası ve toplam mesafe.
  - Rota ayrıntısı: haritada kesik çizgi, numaralı duraklar (başlangıç yeşil, bitiş kırmızı), haritayı rotaya sığdırma, düzenle, sil.
  - Yer kartında "Rotaya ekle": mevcut rotaya ekle ya da bu yerle yeni rota.
- **Testler:**
  - Yapılanlar: veritabanı 227/227, uygulama testleri, paylaşılan, web; typecheck ve lint temiz.
  - Chromium'da rota çizimi (kesik çizgi, numaralı duraklar, iz, sığdırma) ✅.
  - Yapılmadı: telefonda test.

### Haritada bilgi şeridi (2026-12-02)
- Proje sahibi isteği: fener ve SOS yalnızca Acil durum ekranında. Diğer araçlar ana ekranda.
- Seçilen yerleşim: haritanın altında ince şerit — hava (simge, sıcaklık, uyarı işareti), yükseklik, yön. Dokununca hava durumu, yükseklik/basınç ve pusula ekranları açılıyor. Araçlar ekranı ve anahtar simgesi kaldırıldı.
- Şerit konumu ve pusulayı yalnızca harita sekmesi ekrandayken, orta doğrulukta dinliyor (pil). Kendisi izin istemiyor; izin yoksa "İzin ver" yazıyor ve ayrıntı ekranı açıklama gösterip izin istiyor. İzin yoksa hava durumu haritada görünen bölge için.
- Yapılmadı: telefonda test.

### Bilgisayarsız kullanım: EAS Update (2026-12-02)
- Proje sahibi uygulamayı bilgisayar açık olmadan, iPhone'dan ve uzaktaki bir Android'den kullanmak istedi.
- Çözüm: EAS Update (ücretsiz plan). `expo-updates` eklendi (ücretsiz, Expo SDK); `runtimeVersion` = `exposdk:58.0.0` (Expo Go uyumu); dal ve kanal `main`.
- İlk yayın: 2026-12-02, update group `e9efd941-a0ea-453f-81fb-5f9a3285465c`. Yayın `eas update:list` ile doğrulandı.
- Yayınlama: `scripts/publish-update.sh`. Kullanım: `docs/EXPO_GO_UPDATES.md`.
- Yapılmadı: telefonda bağlantıyla açma. `u.expo.dev` bu ortamdan erişilemediği için telefonun alacağı yanıt buradan sorgulanamadı.

### Parça B3 — Kısa video: kod tamamlandı, cihaz testi bekleniyor
- **Kurallar** (karar 2026-12-01):
  - En fazla 30 saniye ve 25 MB; bir gönderide fotoğraflar ya da tek video olur.
  - Videolu gönderi "onay bekliyor" durumunda başlar; yalnızca sahibi ve yöneticiler görür.
  - Yönetici onaylar (yayınlanır) ya da gerekçeyle reddeder; sahibine bildirim gider.
  - Günde en fazla 5 video.
- **Veritabanı** (migration 0014):
  - Özel `post-videos` bucket'ı: 25 MB, yalnızca mp4/mov.
  - Gönderi durumları: yayında / gizli / onay bekliyor / reddedildi; ret gerekçesi yalnızca sahibine döner.
  - RPC'ler: `admin_review_video_post`, `admin_pending_video_posts`, `admin_storage_usage` (kota takibi).
- **Uygulama:**
  - Paylaşım kutusunda "Video ekle": iPhone'da orta kaliteye sıkıştırılır ve kırpılabilir; 30 sn / 25 MB yüklemeden önce kontrol edilir.
  - Oynatıcı `expo-video` (yeni paket, ücretsiz, Expo SDK); otomatik oynatmaz.
  - Gönderide "onay bekliyor" / "reddedildi" notları.
  - Yönetimde "Bekleyen videolar" (izle, onayla, gerekçeyle reddet) ve depolama kullanımı (800 MB'ı geçince kırmızı).
- **Web paneli:** "Videolar" sayfası, özette depolama tablosu. İçerik güvenliği kuralına (CSP) `media-src` eklendi; eklenmeseydi video web panelinde oynamazdı.
- **Sınırlama:** Android'de video sıkıştırılmıyor (Expo Go'da sıkıştırma kütüphanesi yok); 25 MB üstü reddediliyor.
- **Testler:**
  - Yapılanlar: veritabanı 215/215 (yeni 14 test), uygulama 77/77, paylaşılan 27/27, web 3/3; typecheck ve lint temiz; iOS paketleme ve web derlemesi başarılı.
  - Yapılmadı: telefonda video seçme / yükleme / oynatma; web panelinde gerçek video oynatma.

### Parça B2 — Paylaşım kutusu, yorumlar, profil sekmeleri: kod tamamlandı, cihaz testi bekleniyor
- **Veritabanı** (migration 0013):
  - Tablolar `posts`, `post_media`, `post_comments`; özel `post-media` bucket'ı (imzalı bağlantı; okuma izni gönderiyi görebilme kuralına bağlı).
  - Yazma RPC'leri: `create_post`, `edit_post`, `delete_post`, `delete_post_photo`, `add_comment`, `edit_comment`, `delete_comment`, `admin_set_post_status`.
  - Okuma RPC'leri: `profile_posts` (sayfalı), `post_detail`, `post_comment_list`, `profile_visited_places`.
  - Tablolara doğrudan erişim yok.
- **Kurallar:**
  - Gönderiler profil gizliliğine ve engellere uyar.
  - Kısa gönderi en fazla 2.000 karakter; başlıklı blog en fazla 20.000. En fazla 5 fotoğraf, yalnızca kendi klasöründen.
  - Günde en fazla 30 gönderi, 100 yorum.
  - Yorumu yazan düzenler; yazan, gönderi sahibi ve yönetici siler. Gönderi sahibine yorum bildirimi gider.
  - Yönetici gönderiyi gizleyip yeniden yayınlayabilir (denetim kaydına yazılır).
  - Fotoğraflar önceden onaylanmıyor (onay kararı yalnızca video için).
- **Uygulama:**
  - Tek paylaşım kutusu: metin, fotoğraf, "blog yazısı olarak paylaş" seçeneği ve başlık.
  - Gönderi kartı: blog rozeti, fotoğraf ızgarası, tam ekran fotoğraf, yorum sayısı, sahip / yönetici menüsü.
  - Gönderi ekranı: yorum yazma, düzenleme, silme. Gönderi düzenleme: metin, başlık, tek tek fotoğraf silme.
  - Profil sekmeleri: Gönderiler / Gidilen yerler / Kaydedilenler (yalnızca sahibine) / Hakkımda; hem kendi profilinde hem başkasınınkinde.
- **Karar notu:** Gidilen yerler, profili görebilen herkese açık; kaydedilenler yalnızca sahibine.
- **Testler:**
  - Yapılanlar: veritabanı 201/201 (yeni 25 test), uygulama 75/75, paylaşılan 27/27, web 3/3; typecheck ve lint temiz; Android paketleme başarılı.
  - Yapılmadı: telefonda test (fotoğraf yükleme ve imzalı bağlantılar özellikle cihazda doğrulanmalı).

### Parça B1 — Sosyal profil temeli: kod tamamlandı, cihaz testi bekleniyor
Parça A'nın cihaz testleri proje sahibinin isteğiyle sonraya bırakıldı (2026-12-02).
- **Veritabanı** (migration 0012):
  - Profil alanları: şehir, doğum tarihi (yalnızca yaş gösterilir; 18+ kontrolü), yaşı göster, kapak, vurgu rengi, çevrimiçi durumu göster, son görülme.
  - Tablolar: `follows` (beklemede / kabul), `blocks`. Bildirimler: yeni takipçi, takip isteği, istek kabul edildi.
  - RPC'ler: `profile_view`, `profile_people` (takipçiler / takip edilenler / ortak arkadaşlar), `my_follow_requests`, `my_blocked_people`, `search_people`, `follow_user`, `unfollow_user`, `respond_follow`, `block_user`, `unblock_user`, `touch_presence`.
- **Gizlilik:**
  - Ham profil satırını yalnızca sahibi ve yöneticiler okuyabiliyor; misafirler hiç okuyamıyor.
  - Başkaları profili yalnızca kuralları uygulayan `profile_view` ile görüyor. Doğum tarihi hiçbir zaman başkasına gitmiyor.
  - Gizli profilde ad, kullanıcı adı, fotoğraflar ve "hakkımda" görünür; şehir, yaş, listeler ve (B2'de) paylaşımlar yalnızca onaylı takipçilere.
  - Engelleme iki yönlü gizler ve karşılıklı takipleri kaldırır.
- **Kullanıcı adı:** "admin" türevleri artık her yazımda yasak (adm1n, yönetici, moderatör, gezgin_resmi vb.).
  - Kontrol yalnızca yeni hesapta yapılıyor (kullanıcı adları değiştirilemiyor).
  - Mevcut `admin01` ve `admin02` etkilenmedi; yeni kurala göre ikisi de ayrılmış sayılırdı (canlıda doğrulandı).
  - Kural uygulamada da aynı (`isReservedUsername`); veritabanıyla senkron olduğunu test denetliyor.
- **Ortak arkadaş:** görüntüleyenin ve profil sahibinin ikisinin de takip ettiği kişiler.
- **Uygulama:**
  - Profil sekmesi yeni başlıkla: kapak veya vurgu bandı, avatar halkası, şehir · yaş, takipçi / takip sayıları, ortak arkadaşlar, takip istekleri.
  - Başkasının profili (`/u/[kullanıcı adı]`): takip et / sen de takip et / istek gönder / iptal / takibi bırak, engelle / engeli kaldır, çevrimiçi ibaresi.
  - Listeler; takip istekleri (kabul / ret); engellenenler.
  - Keşfet sekmesinde kişi arama.
  - Ayarlarda Gizlilik bölümü: herkese açık / gizli, çevrimiçi göster, yaşı göster, engellenenler.
  - Profil düzenlemede kapak, renk, şehir, doğum tarihi (GG.AA.YYYY; tarih seçici paketi eklenmedi).
- **Vurgu renkleri:** yalnızca onaylı paletten (`profileAccents` token ailesi), metinsiz süs olarak.
- **Testler:**
  - Yapılanlar: veritabanı 176/176 (yeni 27 test), uygulama 71/71, paylaşılan 27/27, web 3/3; typecheck ve lint temiz; iOS paketleme başarılı.
  - Yapılmadı: telefonda test.

### Parça A — Araçlar + Acil durum: kod tamamlandı, cihaz testi bekleniyor
- **Acil durum:** haritada kırmızı sabit düğme → "112'yi ara" (`tel:112`). Ekranda:
  - 112 açıklaması (kaynak: https://www.112.gov.tr/hakkimizda, 2026-12-01)
  - GPS koordinatları: yalnızca ekranda gösterilir, internetsiz çalışır
  - Fener/SOS kısayolu
  - "Resmî acil yardım hizmeti değildir" uyarısı
- **Araçlar** (üst çubukta anahtar simgesi):
  - Hava durumu özeti: bulunduğum yer ya da haritada gösterilen bölge seçilebilir
  - GPS yüksekliği ve doğruluğu
  - Basınç ölçer ve basınca göre yükseklik: hava tahminindeki deniz seviyesi basıncıyla ayarlanır; sensör yoksa açıkça yazar
  - Pusula: gerçek kuzey, kalibrasyon uyarısı
  - Fener, fenerle SOS (Mors, ekran açık kalır) ve tam ekran SOS (kamera izni gerekmez)
- **Hava durumu ekranı:** şimdiki durum, 24 saatlik ve 7 günlük tahmin; ekran açıkken 15 dakikada bir yenilenir.
- **Tahmine dayalı uyarılar** (önümüzdeki 24 saat): fırtına, kuvvetli rüzgâr, kuvvetli yağış, gök gürültüsü, kar/buz, don, aşırı sıcak.
  - Ekranda "resmî uyarı değildir" notu var.
  - Resmî uyarı kaynağı (MGM/AFAD) henüz bağlanmadı; bu ortamdan doğrulanamadı.
- **Hava verisi:** MET Norway Locationforecast 2.0.
  - Koşullar 2026-12-01'de okundu: ücretsiz, ticari kullanım serbest, CC BY 4.0 atıf zorunlu, uygulamayı tanıtan User-Agent ve iletişim bağlantısı zorunlu, toplam en fazla 20 istek/sn, önbellek zorunlu.
  - MET'in önerdiği gibi kendi ara sunucumuzdan geçiyor: Supabase Edge Function `weather`, yalnızca giriş yapmış kullanıcılar.
  - Konum ~1 km'ye yuvarlanıyor. Paylaşılan önbellek `weather_cache` tablosunda (migration 0011); istemci bu tabloya erişemiyor.
  - User-Agent'ta iletişim bağlantısı olarak yönetim sitesinin adresi kullanılıyor (MET şartı).
- **Yeni paketler** (ücretsiz, Expo SDK): `expo-sensors`, `expo-camera`, `expo-keep-awake`. İzin metinleri `app.json`'da; konum izni metni hava durumunu da kapsayacak şekilde güncellendi.
- **Testler:**
  - Yapılanlar:
    - Veritabanı 149/149, uygulama 69/69, paylaşılan 22/22, web 3/3; typecheck ve lint temiz; Android paketleme başarılı.
    - Gerçek MET verisiyle dönüştürme testi (`supabase/functions/weather/slim.test.mjs`).
    - `weather` girişsiz isteği 401 ile reddediyor; misafir önbelleği okuyamıyor.
  - Yapılmadı:
    - Giriş yapmış kullanıcıyla `weather` çağrısı. Geçici test kullanıcısı açmak için sunucu gizli anahtarı gerekiyordu; izin verilmedi. Cihazda doğrulanacak.
    - Sensörler, fener ve arama telefonda denenmedi.
- **Yasal metin notu:** Gizlilik metnine hava durumu için yaklaşık konumun sunucumuz üzerinden MET Norway'e gönderildiği eklenmeli (taslak metinler hukuki incelemede).

### Proje sahibinin ilk 2c cihaz testinden sonra (2026-12-01): kod tamamlandı, cihaz testi bekleniyor
**Düzeltilen hatalar**
- Bildirimler ve yönetim listelerinde en üstteki kayıt başlığın altında kalıyordu. Sebep: iOS 26'da üst başlık varsayılan olarak saydam. Bütün yığınlarda başlık artık opak (`features/app/stackOptions.ts`).
- Yer kartı tam ekrana açılınca haritaya dönülemiyordu. Sebep: kart ekranın %88'i kadar yüksekti, oysa harita alanı başlık ve sekme çubuğu yüzünden daha kısa; tutamak başlığın altında kalıyordu. Kart artık harita alanını ölçüyor ve üstte bir şerit bırakıyor.
- Kaydedilenlerden veya hatalı bilgi bildiriminden haritaya gidilmiyordu. "Yere git" komutu artık harita sekmesi gerçekten ekrana geldiğinde uygulanıyor.

**Proje sahibinin kararları ve değişiklikler**
- Bölge araması kaldırıldı. Photon ve Nominatim, Supabase sunucularından gelen istekleri 403 ile engelliyor (geçici deneme fonksiyonuyla doğrulandı, sonra silindi). Seçenekler sunuldu: telefondan doğrudan Photon, Geoapify (ücretsiz katman + anahtar) veya kaldırmak. Proje sahibi "şimdilik kaldır" dedi. `geocode` fonksiyonu sunucudan silindi.
- Durum bildirimi kaldırıldı. Tablo, proje sahibinin onayıyla migration 0010'da silindi.
- Değerlendirmede "Adımı gizle" seçeneği eklendi; gizli değerlendirmeler "Bir gezgin" olarak görünüyor. Değerlendirmeler artık RPC ile listeleniyor ve yazanın kimliği istemciye hiç gitmiyor (önceden `user_id` okunabiliyordu).
- Ad ve soyad ayrı ve zorunlu. Profil oluşturma formunda isteniyor; eski hesaplar bir kez dolduruyor (`name-setup`).
  - Tam ad ayrı `profile_names` tablosunda; yalnızca kişinin kendisi ve yöneticiler okuyabiliyor.
  - Herkese açık ad "Ece Y." biçiminde ve yalnızca sunucuda üretiliyor (`set_my_name`, Türkçe i/ı kuralıyla).
- Yer eklerken 1–5 fotoğraf zorunlu (yöneticiler dahil). Yöneticinin fotoğrafları hemen yayınlanıyor. Öneri fotoğrafları öneriyle birlikte inceleniyor, onayda yere aktarılıyor, retle reddediliyor. Ayrı fotoğraf kuyruğunda yalnızca var olan yerlere eklenen fotoğraflar var.
- Yer eklemede "kaynak adı" alanı kaldırıldı; kaynak türü kalıyor.
- Haritanın kendi yerleri (OpenStreetMap), seçilen kategoriye göre haritanın kendi simgeleriyle görünüyor (yakınlaştırma 12+, adlar 14+). Dokununca küçük bir kart açılıyor: ad, tür, "OpenStreetMap verisi, doğrulanmadı" notu ve yol tarifi. Eşleştirme `features/map/osmPois.ts`'te:
  - Konaklama → kamp, konaklama, barınak
  - Gezgin ihtiyaçları → içme suyu (karta "doğrulanmadı" yazılıyor), tuvalet, çamaşırhane, çöp kutusu
  - Doğa → seyir noktası, piknik alanı, zirveler
  - Kültür → müze, kale, anıt, galeri, görülecek yer
  - İş ve üretim: karşılığı yok
  - Alt kategori seçimi OSM yerlerini daraltmıyor; kategori düzeyinde çalışıyor.
- Yerel veritabanı testleri artık canlıdaki gibi UTF-8 veritabanında çalışıyor (önceden SQL_ASCII'ydi ve Türkçe harf hatalarını gizleyebilirdi).

**Testler**
- Yapılanlar:
  - Veritabanı 147/147, uygulama 62/62, paylaşılan 22/22, web 3/3; typecheck ve lint temiz.
  - iOS JS paketleme ve web derlemesi başarılı.
  - Chromium'da OSM katmanı (Bodrum): simgeler göründü, dokununca ad geldi, filtre kaldırılınca simgeler kayboldu ✅.
- Yapılmadı: telefonda test (başlık, kart, yere gitme ve fotoğraf yükleme özellikle cihazda doğrulanmalı).

### 2c — Kaydetme, ziyaret, değerlendirme, güncel durum, hatalı bilgi, arama, yol tarifi: kod tamamlandı, cihaz testi bekleniyor
- Veritabanı (migration 0008 + 0009, canlıya uygulandı):
  - `saved_places` ve `visited_places`: yalnızca sahibi görür.
  - `place_reviews`: kişi başı yer başına 1 değerlendirme (1–5 yıldız + metin), herkese açık, yazma yalnızca RPC ile.
  - `place_condition_reports`: 14 gün geçerli.
  - `place_reports`: hatalı bilgi bildirimi; yöneticilere bildirim gider.
  - `search_places`: Türkçe harf ve büyük-küçük harf duyarsız (unaccent + trigram).
  - `nearby_places`: 100 km içi.
  - `places_by_ids`
  - Hız sınırları: günde 30 değerlendirme, 20 durum bildirimi, 20 hatalı bilgi bildirimi.
- **Gizlilik düzeltmesi (0009):** arama ve yakındaki yerler mesafeyi kesin konumdan hesaplıyordu. Yaklaşık konumlu yerlerde bu, gerçek noktanın üçgenlemeyle bulunmasına izin verirdi. Artık mesafe ve sıralama yuvarlanmış noktadan yapılıyor; pgTAP testi eklendi.
- ~~Bölge araması: Supabase Edge Function `geocode`~~ (kaldırıldı, yukarıya bakın), Photon'a ara sunucu olarak çalışıyor.
  - Kullanıcının IP adresi ve arama metni doğrudan üçüncü tarafa gitmiyor.
  - Yalnızca giriş yapmış kullanıcılar kullanabiliyor.
  - Konum ~1 km yuvarlanarak gönderiliyor.
  - Yayın: `supabase/scripts/deploy-function.sh geocode`.
- Uygulama:
  - Yer kartında Kaydet / Gittim / Yol tarifi / Paylaş, puan özeti, "Güncel durum" + "Durum bildir", değerlendirmeler + "Değerlendir/Düzenle/Sil", "Hatalı bilgi bildir".
  - Yol tarifi: iOS'ta Apple Haritalar, Android'de Google Haritalar.
  - Paylaş: yer adı + OpenStreetMap bağlantısı.
  - Haritada arama düğmesi. Arama ekranı: Gezgin yerleri + bölgeler; boşken yakındaki yerler. Sonuca dokununca harita oraya gidiyor ve yer kartı açılıyor.
  - Profilde "Kaydettiklerim" ve "Gittiğim yerler".
  - Yönetimde "Hatalı bilgi bildirimleri" listesi ve detayı (haritada göster, çözüldü/kapat).
- Web sitesi: "Hatalı bilgi" sayfası (liste, detay, mini harita, durum değiştirme); özette sayaç.
- Testler: veritabanı 128/128, uygulama 59/59, paylaşılan 20/20, web 3/3, typecheck + lint temiz, web sitesi derleniyor.
  - Canlıda misafir anahtarıyla: arama ve yakındaki yerler çalışıyor, hatalı bilgi bildirimleri okunamıyor ✅.
  - `geocode` girişsiz isteği 401 ile reddediyor ✅.
- Yapılmadı:
  - Telefonda test.
  - Giriş yapmış kullanıcıyla bölge araması. Photon bu bulut ortamından erişilemiyor ve test için gerçek oturum gerekiyor; ilk cihaz testinde doğrulanacak.
- Bilinen sınırlama: kart her yer için 50 değerlendirmeyi gösteriyor (sayfalama yok). Değerlendirmeleri yöneticinin gizlemesi için arayüz henüz yok (`status = 'hidden'` alanı hazır).

### Web yönetim sitesi: yayında ve çalışıyor (https://eyucedag.github.io/gezgin/)
- `apps/admin`: Vite + React + TypeScript; adres https://eyucedag.github.io/gezgin/ (hash yönlendirme, arama motorlarına kapalı, CSP)
- Giriş: e-posta + şifre; yönetici olmayan hesap çıkış yaptırılır (asıl koruma veritabanı RLS)
- Sayfalar: Özet, Başvurular (+ harita, mükerrerler, onay/düzeltme/ret), Düzeltme bekleyen, Fotoğraflar (+ onay/ret), Geri bildirimler (+ ekran görüntüsü, durum), Son işlemler (denetim kaydı)
- Ortak kod: veritabanı tipleri ve konum çözücü `packages/shared`'e taşındı; Türkçe etiketler mobil çeviri dosyasından
- Otomatik yayın: `.github/workflows/admin-pages.yml` (her `main` gönderiminde derle + yayınla)
- Testler: tip kontrolü, 3 birim testi (i18n anahtarları, yönlendirme); Chromium'da giriş sayfası (yanlış şifre → Türkçe hata, CSP Supabase'i engellemiyor, telefon genişliğinde taşma yok) ve **test verisiyle taklit edilmiş** oturumla özet + başvuru detayı (harita, mükerrer, konum çözümü) ✅
- ✅ Proje sahibi gerçek yönetici hesabıyla giriş yaptı, site çalışıyor (2026-12-01)
- GitHub Pages proje sahibi tarafından açıldı; ilk yayın 2026-12-01'de başarılı (build + deploy). Site bu bulut ortamından açılamadığı için yayındaki sayfa buradan doğrulanmadı

### Fotoğraflar (konaklayanlar için): kod tamamlandı, cihaz testi bekleniyor
- Veritabanı (migration 0007): `place_photos` ("Burada konakladım" beyanı zorunlu, dosyalar yükleyenin klasöründe), özel `place-photos` bucket'ı (onaylanınca herkes okuyabilir; uygulama süreli bağlantı kullanır), günde 20 sınır, yönetici/yükleyen bildirimleri; 16 yeni pgTAP testi (toplam 105)
- Uygulama: yer kartında fotoğraf şeridi + tam ekran görüntüleme + "Fotoğraf ekle" (beyan kutusu, 1600 px + 400 px önizleme, EXIF silinir); yönetimde "Bekleyen fotoğraflar" ızgarası + onay/gerekçeli ret
- Yapılmadı: telefonda test

### 2d+2e — Öneriler, uygulama içi yönetim, bildirimler, hata bildirimi: kod tamamlandı, cihaz testi bekleniyor
- Veritabanı (migration 0006): `place_submissions` (inceleme kilidi, onay/düzeltme/ret, tekrar gönderme, mükerrer adayları), `notifications`, `feedback_reports` + özel `feedback` bucket'ı, `rate_limit_events`; 28 yeni pgTAP testi (toplam 89)
- Uygulama: herkes için "Yer ekle" + uzun basma; öneri formu (mükerrer uyarısı); Önerilerim (durumlar, yönetici notu, düzelt-gönder); Bildirimler (okunmamış sayısı zilde); Hata bildir (ekran görüntüsü, EXIF temizlenir); Yönetim paneli (bekleyen/düzeltme bekleyen başvurular, başvuru detayı + mini harita + mükerrerler + onay/düzeltme/ret, geri bildirim listesi/detayı + ekran görüntüsü); Gezgin Keşifleri filtresi + mürdüm rozet; üst çubukta Ayarlar dişlisi
- Bildirimler şimdilik dakikada bir yenileniyor (anlık bildirim/push sonraki aşamalarda)
- Bilinen sınırlama: düzeltme isteğinde öneren kişi konumu değiştiremiyor (ad/kategori/bilgi/kaynak değişebilir)
- Testler: uygulama 51/51, paylaşılan 20/20, veritabanı 89/89; tarayıcıda Gezgin Keşifleri rozeti ✅; konum (hex EWKB) çözümü gerçek PostGIS çıktısıyla test edildi
- Yapılmadı: telefonda test

### 2b — Kategoriler, yerler, yönetici yer ekleme: kod tamamlandı, cihaz testi bekleniyor
- Katalog: 4 aktif kategori, 32 aktif alt kategori (İş ve Üretim v2, Acil ertelendi), kategoriye özel bilgi alanları; tek kaynak `packages/shared/src/catalog.ts`, SQL bundan üretiliyor
- Veritabanı: `places` (PostGIS), `place_sources`; içilebilir su yalnızca resmî kaynakla (veritabanı kuralı); yaklaşık konumlar ~1 km yuvarlanıyor, kısıtlı yerler hiç gösterilmiyor
- Harita: kategori renginde ikonlu işaretler, sayılı kümeler, sağda açılıp kapanan kategori paneli, alt kategori çipleri, filtre temizleme
- Yer kartı: alttan açılan kart (sürükle: yarım/tam/kapat), doğrulama rozeti, uzaklık, bilgiler, kaynaklar
- Yönetici: haritaya uzun bas → yer ekleme formu; kartta "Arşivle"
- Plan değişikliği: `@gorhom/bottom-sheet` + reanimated + gesture-handler yerine kendi kartımız (gesture-handler 3 ile uyumluluk cihazda doğrulanamıyordu; 3 bağımlılık daha az)
- Testler: veritabanı 61/61, uygulama 47/47, paylaşılan 20/20; tarayıcıda işaret/küme çizimi ✅ (stil ikonlarıyla isim çakışması bulundu ve düzeltildi)
- Değişiklik (proje sahibi geri bildirimi, 2026-12-01): harita altlığının kendi nokta ikonları (OpenStreetMap kamp alanı, kafe vb.) gizlendi; haritada yalnızca Gezgin'in doğrulanmış yerleri görünür
- Cihaz geri bildirimi: iPhone'da uzun basma çalışmadı. Tarayıcıda (dokunma + parmak titremesi taklidi) çalışıyor; iOS WebView metin seçme/bağlantı önizleme hareketleri kapatıldı, süre 500 ms'ye indirildi ve yöneticiye ayrıca "Yer ekle" butonu + artı işaretiyle konum seçme modu eklendi
- ❌→🔧 Android (Expo Go) harita ekranında anında kapanma: iOS için eklenen `dataDetectorTypes="none"` Android'de yerel bileşene metin olarak gidiyor (dizi bekleniyor) → çökme. Kaldırıldı, regresyon testi eklendi (2026-12-01). İlk "Hakkımda yazarken kapanma" şikâyeti de büyük olasılıkla profil kaydı sonrası haritaya geçişteki bu çökmeydi (profil veritabanında kayıtlı)
- Yapılmadı: telefonda test (yer ekleme, kart, filtreler)

### 2a — Harita temeli: kod tamamlandı, cihazda test edildi
- Tam ekran harita (OpenFreeMap Liberty; koyu temada da açık kalır), Türkçe yer adları (`name:tr` → yerel ad)
- Yakınlaştır / uzaklaştır, "konumuma git" (izin öncesi açıklama ekranı, yalnızca uygulama kullanılırken, konum sunucuya gönderilmez)
- Harita yüklenemezse hata ekranı + tekrar dene
- Güvenlik: MapLibre sabit sürüm + SRI bütünlük kontrolü; WebView'dan gelen mesajlar Zod ile doğrulanıyor
- Testler: birim (36/36), gerçek tarayıcıda (Chromium) harita yükleme, İstanbul'a uçma, konum noktası, koyu tema geçişi ✅
- Cihaz testi (iPhone, Expo Go, 2026-12-01): ✅ harita, kaydırma/yakınlaştırma, +/− butonları, konumuma git. Açıklama penceresi görünmedi çünkü konum izni Expo Go'ya daha önce verilmişti (beklenen davranış; gerçek uygulamada ilk istekte görünecek)
- Değişiklik: koyu modda harita stili açık kalıyor (proje sahibi isteği); koyu stil geçişi kaldırıldı

Aşama 0 onaylandı (2026-11-29). Aşama 1 planı 2026-11-29'da onaylandı.

### Aşama 1'de yapılanlar
- pnpm monorepo: `apps/mobile`, `packages/shared`, `packages/design-tokens`, `supabase/`
- Expo SDK 58, React Native 0.88, Expo Router (dosya tabanlı, `src/app`), TypeScript strict + `noUncheckedIndexedAccess`
- Tasarım token'ları (açık/koyu tema, onaylı palet, kategori renk aileleri) ve kontrast testleri
- Temel bileşenler: Text, Button, TextField, Chip, ChipGroup, Checkbox, Avatar, Screen, Loading/Empty/Error/Inline durumları
- Türkçe i18n altyapısı (tüm metinler `locales/tr/translation.json` içinde)
- Supabase istemcisi: PKCE, oturum AES-256-GCM ile şifreli (anahtar Keychain/Keystore'da)
- Kayıt (KVKK onayları ile), e-posta doğrulama, giriş, şifre sıfırlama, derin bağlantı (`gezgin://auth/callback`)
- Profil oluşturma ve düzenleme (kullanıcı adı müsaitlik kontrolü, fotoğraf: 1024 px'e küçültme + EXIF/GPS temizleme)
- 5 alt sekme + bildirim butonu. Henüz gelmemiş bölümlerde dürüst "Aşama X'te gelecek" ekranları; sahte buton yok
- Ayarlar: tema (sistem/açık/koyu), yasal metinler, çıkış
- Veritabanı: `profiles`, `user_roles`, `consents`, `moderation_logs` (yalnızca ekleme), avatar bucket'ı, RLS + kolon bazlı yetkiler, rol atama RPC'leri
- GitHub Actions CI: typecheck, lint, birim testleri, veritabanı testleri
- EAS derleme profilleri (development / preview / production)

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
Supabase bağlantısı + cihaz testi → Aşama 1 kapanışı → Aşama 2 (harita) planının sunulması.

## Yeni istek listesi (2026-12-03) — proje sahibi kararları
- Rota bütçesi: kalem kalem (konaklama, yakıt/ulaşım, yemek, giriş ücreti, diğer; ₺; isteğe bağlı durak) + toplam, kategori dağılımı, kişi başı.
- Rota listesi: işaretlenebilir yapılacaklar/eşya listesi + durak notları.
- Birlikte düzenleme: sahibi karşılıklı takipleştiklerini davet eder; kabul edenler durak/liste/bütçe/not düzenler; silme ve davet yalnızca sahibin; anlık güncelleme.
- İmkanlar (elektrik, su, tuvalet, duş, çamaşır makinesi…): kamp/karavan/konaklama/dinlenme yerlerinde ekleme/öneride seçilir, kartta simgeyle, haritada filtre; düzeltme "hatalı bilgi" ile.
- Profil: gidilen yer istatistikleri; kaydedilen yerler rotaya/yolculuğa eklenebilir.
- Kuzeye çevirme düğmesi pusulanın üstünde — yapıldı.
- Uyarılar: konum ve haritada bakılan bölge için resmî hava uyarıları + moderatör/yöneticinin il veya alan seçerek yayınladığı duyurular.
- Acil noktalar katmanı: hastane, sağlık ocağı, eczane, polis, jandarma, itfaiye, AFAD; OSM'den bir kez içe aktarılır, yalnızca moderatör/yönetici düzenler; haritadaki sol düğme sütununda aç/kapa.

### Acil noktalar katmanı — kodlandı (2026-12-03), cihaz testi bekliyor
- Tablo `emergency_points` (RLS, doğrudan okunmaz), `emergency_points_in_bbox` (misafir dahil herkes; güvenlik), `mod_save_emergency_point` / `mod_delete_emergency_point` (moderatör + admin, moderation_logs).
- İçe aktarma: bulut oturumundan Overpass'a bağlanılamadı (tünel kesiliyor); bu yüzden Edge Function `emergency-import` Supabase sunucusundan çalışır. Yönetici uygulamada Yönetim → "Acil noktaları içe aktar" ile grup grup başlatır. Moderatörün düzenlediği noktalar üzerine yazılmaz. **Henüz hiç çalıştırılmadı** (yönetici oturumu gerekiyor); Overpass Supabase'ten gelen isteği reddederse başka çözüm gerekir.
- Simgeler: harf + renkli daire (H, S, E, P, J, İ, A). Kaynak notu kartta.

### Bölge uyarıları — kodlandı (2026-12-03), cihaz testi bekliyor
- `area_alerts` (il listesi ya da daire, en çok 31 gün), `area_alerts_for` (misafir dahil), `province_list`, `mod_save_area_alert` / `mod_delete_area_alert` / `mod_area_alerts`.
- **Resmî hava uyarıları henüz yok:** MeteoAlarm ve MGM bu ortamdan engelli; Supabase sunucusundan erişimi denemek için geçici bir yoklama fonksiyonu kurulması izin denetiminde reddedildi. Şimdilik uyarılar listesinde tahmine dayalı hava uyarılarına bağlantı ve "resmî değildir" notu var. Proje sahibi onaylarsa kaynak denenip eklenecek.

### Rota listesi + durak notları — kodlandı (2026-12-03), cihaz testi bekliyor
- `route_checklist_items` + `add/set/delete_route_checklist_item`; yetki `private.can_edit_route` (birlikte düzenleme bu fonksiyonu genişletecek).

### Rota bütçesi — kodlandı (2026-12-03), cihaz testi bekliyor
- `route_budget_items`, `routes.people_count`; duraklar kayıtta yeniden oluşturulduğu için kalem durağın adını tutar.

### Sabit alt sekme çubuğu — kodlandı (2026-12-03), cihaz testi bekliyor
- Her sekmeye ayrı yığın yerine tek kök yığın + ortak çubuk seçildi (daha az yapı değişikliği). Sekmeye basınca kök yığın tabs ekranına döner; sekme başına geçmiş tutulmaz.

### Rotayı birlikte planlama — kodlandı (2026-12-03), cihaz testi bekliyor
- `route_members`, `invite_to_route` / `respond_route_invite` / `remove_route_member` / `route_people` / `my_route_invites`; `private.can_edit_route` sahip + kabul eden üyeler; save_route ve add_route_stop üyelere açıldı. Realtime: routes, route_stops, route_checklist_items, route_budget_items. Aynı anda iki kişi durak düzenlerse son kaydeden kazanır (uyarı yok).

### Yer imkanları — kodlandı (2026-12-03), cihaz testi bekliyor
- 8 imkan (elektrik, su, tuvalet, duş, sıcak su, çamaşır makinesi, mutfak, karavan atık boşaltma) konaklama kategorisinde evet/hayır özelliği olarak katalogda (migration 0036). Yer eklemede "İmkanlar" çip satırı; kartta simge + ad. Düzeltme mevcut "hatalı bilgi" akışıyla.
- Harita: Konaklama seçiliyken sağ sütunda imkan düğmeleri; seçilenlerin hepsi olan yerler kalır (`place_amenities_in_view`, yalnızca giriş yapmış kullanıcı). Haritanın kendi (OSM) konaklama simgeleri bu süzgeçten etkilenmez — imkan bilgisi yok.

### Kaydedilen yerleri rotaya/yolculuğa ekleme — kodlandı (2026-12-03), cihaz testi bekliyor
- Profil → Kaydettiklerim: her satırda "Rotaya ekle" (mevcut rota seçme ekranı: var olan rotaya ya da yeni rota) ve süren yolculuk varsa "Yolculuğa ekle" (yerel yolculuğa durak eklenir; geçilen durak sayısına katılır). Yeni sunucu değişikliği yok.

## Aşama 6 — Yayına hazırlık (başladı 2026-12-03)
**Proje sahibinin seçimi:** hesap silme, verilerimi indir, yetim dosya temizliği. CAPTCHA, mağaza hesapları, ikon/açılış, SMTP ve hukuki metinler sonraya.

### Hesap silme, veri indirme, dosya temizliği — kodlandı (2026-12-03), cihaz testi bekliyor
- Ayarlar → "Verilerin ve hesabın": **Verilerimi indir** (`export_my_data` RPC → JSON dosyası, sistemin önizleme/paylaşım ekranı; açılamazsa metin olarak paylaşım) ve **Hesabımı sil** (iki onay). Yeni bağımlılık yok.
- `delete-account` Edge Function: kullanıcının 6 kovadaki `<id>/` klasörünü, yer fotoğrafı kayıtlarını, sonra Auth kullanıcısını siler (tablolar cascade / set null). Yerler kalır (eklenen kişi boşalır); mesaj yazıları karşı tarafta adsız kalır, fotoğrafları silinir.
- `storage-cleanup` Edge Function: pg_cron her gün 03:17 UTC; bir günden eski, hiçbir mesaja bağlanmamış mesaj fotoğraflarını siler. Gizli anahtar Vault'ta sunucuda üretildi (`cleanup_secret`), karşılaştırmayı veritabanı yapar; anahtar hiçbir yerde yazılı değil. Migration 0037 pg_cron eklentisini açtı.
- **Yapılan testler:** 9 pgTAP (dışa aktarma içeriği ve yalnızca kendi verisi, misafir engeli, temizlik fonksiyonlarının kullanıcıya kapalı olması, yalnızca eski + bağsız fotoğrafın seçilmesi); depolama listeleme/silme birim testi (`node --experimental-strip-types supabase/functions/delete-account/storage.test.mjs`); canlıda: cron görevi kayıtlı, görev elle tetiklendi → 200 `{"removed":0}`, yanlış anahtarla 403, oturumsuz hesap silme 401; pnpm check.
- **Yapılmayan testler:** Gerçek bir hesabın silinmesi (test kullanıcısı oluşturulmadı; ilk deneme proje sahibinin ayrı bir deneme hesabıyla yapılmalı), silme sonrası karşı tarafta mesajların görünümü, telefonda JSON dosyasının açılıp paylaşılması (Expo Go).
- **Resmî hava uyarıları:** Supabase sunucusundan geçici fonksiyonla denendi ve fonksiyon silindi. MeteoAlarm'da Türkiye beslemesi yok (404), MGM "Not allowed by MGM" ile reddediyor. Şimdilik yalnızca moderatör duyuruları.

### Kod incelemesi düzeltmeleri (2026-12-03) — migration 0038
Proje sahibinin isteğiyle bu oturumun işleri orta seviyede incelendi; bulunan 10 sorunun hepsi düzeltildi:
1. Hesap silme: `moderation_logs` değiştirilemez olduğu için kullanıcı adını değiştirmiş, yer yeniden göndermiş ya da moderatör olan kullanıcılar silinemiyordu. Artık yalnızca "işlemi yapanı boşaltma" güncellemesine izin var; başka her değişiklik reddediliyor. `delete-account` önce siliyor sonra dosyaları kaldırıyor (önce hesap, sonra dosyalar); hesap silinemezse hiçbir şey silinmemiş oluyor.
2. İmkan süzgeci yalnızca konaklama yerlerine uygulanıyor; Konaklama kapatılınca seçilen imkanlar temizleniyor.
3. Haritada aynı anda tek kart (yer, OSM yeri, arkadaş, acil nokta).
4. Bölge uyarıları çok geniş harita görünümünde de bulunuyor (geometri ile kesişim).
5. Rota listesi/bütçe kalemi silinince diğer kişilere anlık yansıyor (silme rota kaydını dokunuyor, uygulama hepsini yeniliyor).
6. Konum paylaşımı: çok kısa sürede gelen son hareket bekletilip gönderiliyor; durmadan önceki konum kaybolmuyor.
7. Eski bir uyarı düzenlenince yeniden başlıyor (31 gün sınırına takılmıyor).
8. Veri indirme dosyasında moderatör kimliği yok.
9. Telefon bildirim kaydı yalnızca hesap gerçekten silinince kaldırılıyor.
10. Acil nokta harfleri translation.json'dan geliyor.
- **Yapılan testler:** 8 yeni pgTAP (log satırı olan kullanıcının silinebilmesi, logların başka türlü değiştirilememesi, eski uyarının 31 güne uzatılması, dünya/bölge/uzak görünümde uyarı), 2 yeni mobil test (imkan süzgecinin diğer kategorilere dokunmaması, Konaklama kapanınca temizlenmesi), tüm pgTAP ve `pnpm check`. Canlıda: actor_id boşaltan güncelleme geri alınan bir işlemle denendi ve geçti.
- **Yapılmayan testler:** Gerçek hesap silme (deneme hesabıyla yapılmalı), konum paylaşımında bekletilen konumun gönderilmesi (cihazda hareketle), iki telefonda silmenin anlık yansıması, kart geçişleri.

### Genel test (2026-12-03, bulut ortamı, ayrı klonda)
- **Geçti:** `pnpm check` (shared 27, tokens 10, admin 3, mobil 149 test); pgTAP 29 dosya / 423 kontrol, 0 hata; Edge Function testleri (push, emergency-import, delete-account); `expo export` iOS + Android paketleri derlendi (4035/4039 modül); harita sayfası gerçek Chromium'da (MapLibre yerel kopyadan, aynı sürüm + SRI): hazır olayı, yer/arkadaş/acil nokta/rota çizimi, dokununca `placePress` / `friendPress` / `emergencyPress`, konsol hatası yok; canlıda misafir yetkileri (açık: uyarılar, il listesi, acil noktalar, yerler; kapalı: imkanlar, veri indirme, temizlik, rota kişileri, moderatör listesi), fonksiyonlar oturumsuz 401/403; GitHub CI ve yönetim sitesi yayını son commit için başarılı.
- **Gözlem:** canlı `emergency_points` boş — yönetici içe aktarmayı henüz çalıştırmadı.
- **Yapılamadı:** cihazda uygulama (Expo Go), gerçek kullanıcıyla uçtan uca akışlar, telefon bildirimi, yönetim sitesine tarayıcıdan erişim (bu ortamdan engelli), hava durumu fonksiyonunun oturumla çağrılması, `weather` örnek veri testi (örnek dosya yok).

## Kalan işler turu (2026-12-03) — proje sahibi: "1 ve 3 harici hepsi"
**Kararlar:** profil doğrulama = aktivite eşiği + moderatör onayı; rota mesafesi = OpenRouteService (anahtar proje sahibinin hesabında, sunucuda saklanır); yönetim ekranları web yönetim sitesinde; acil yardım kutusu, Acil Durum kategorisi ve kişisel acil kişiler şimdi yapılacak.
**Parçalar:** C1 sınırlamalar → C2 profil → C3 topluluk/mesaj → C4 web yönetim → C5 acil → C6 rota servisi. Expo Go'da yapılamayanlar: arka planda takip, Android video sıkıştırma (derleme gerekir).

### C1 — Sınırlamalar: kodlandı, cihaz testi bekliyor (migration 0039)
- Bütçe kalemine dokununca düzenleniyor (kategori, ad, tutar, durak).
- Rota durakları: `routes.stops_version`; düzenleme ekranı açıldığı sürümü gönderir (`save_route_checked`), arada başkası kaydettiyse "Rota bu arada değişti" sorusu: Vazgeç / Yine de kaydet. `add_route_stop` da sürümü artırır.
- Değerlendirmeler 20'şer sayfalanıyor (`place_review_page`, zaman + id ile), "Daha fazla değerlendirme".
- **Yapılan testler:** 7 pgTAP (güncel sürümle kayıt, sürüm artışı, eski sürüm reddi P0412, zorla kayıt, yetkisiz kişi, iki sayfa); pnpm check.
- **Yapılmayan testler:** iki telefonda çakışma uyarısı, bütçe düzenleme ve "Daha fazla" düğmesi cihazda.

### C2 — Profil: kodlandı, cihaz testi bekliyor (migration 0040)
- Kapak fotoğrafı zaten vardı (profil düzenleme); bu parçada değişmedi.
- Sosyal bağlantılar: en çok 5, yalnızca https; türler web sitesi, Instagram, YouTube, TikTok, Strava, X (platform bağlantısı kendi alan adında olmalı). Profil düzenleme → "Bağlantılarım". Profilde simge düğmeleri (marka logosu yok, genel simgeler). Gizli profilde bağlantılar yalnızca görebilenlere gider (`profile_extras`).
- Doğrulanmış gezgin: eşikler `app_settings` tablosunda (30 gün hesap yaşı + 3 onaylı yer **ya da** 5 değerlendirme; C4'te web sitesinden değiştirilecek). Profil düzenleme → "Doğrulanmış gezgin" ekranı ilerlemeyi gösterir, koşullar sağlanınca not ile başvurulur; moderatör onaylarsa profilde yeşil rozet. Başvurular web yönetim sitesinde incelenecek (C4).
- Bildirimler: `verification_approved` / `verification_rejected` (hesap kategorisi, her zaman gelir) doğrulama ekranını açar; `admin_new_verification` yöneticilere. `push` fonksiyonu yeniden yayınlandı.
- **Yapılan testler:** 13 pgTAP (bağlantı kuralları, gizli profil, eşik, başvuru tekrarı, moderatör onay/ret, yetkisiz erişim); paylaşılan bağlantı şeması (4 test, SQL listesiyle eşleşme dahil); push metin/yönlendirme testleri; pnpm check.
- **Yapılmayan testler:** cihazda bağlantı ekleme/açma, rozet görünümü, başvuru akışı ve telefon bildirimi; moderatör onayı C4'teki web ekranı gelene kadar uçtan uca denenemez.

### C3 — Topluluk ve mesajlar: kodlandı, cihaz testi bekliyor (migration 0041)
- **Etiketler:** paylaşım metnindeki `#etiket` (2–40 karakter, Türkçe harfler; büyük/küçük harf tr-TR ile birleşir; paylaşım başına en çok 10). Paylaşım kartında ve ayrıntısında etikete dokununca "#etiket" ekranı (yalnızca görebildiğin yayımlanmış paylaşımlar, 20'şer). Sosyal sekmesindeki aramaya `#kamp` yazınca "#kamp etiketli paylaşımları gör" düğmesi. Yorumlardaki etiketler bağlantı değil. Kural uygulamada ve veritabanında aynı (ikisinde de aynı örneklerle test edildi).
- **Rotayı mesajla gönderme:** Rota ekranı → üç nokta → "Mesajla gönder" → sohbet ya da takip edilen kişi seçilir. Mesajda rota kartı (ad, ulaşım, durak sayısı); dokununca gönderildiği andaki kopya açılır: harita, duraklar, mesafeler. Notlar, bütçe ve liste gönderilmez; alıcı rotaya erişim kazanmaz. Alıcı rotanın sahibi ya da üyesiyse "Rotanın güncel hâlini aç" düğmesi de çıkar. Mesaj silinirse kopya da silinir. **Not:** önceki planda "alıcının görme yetkisi varsa rota açılacak" yazıyordu; rotalar yalnızca sahip ve üyelere açık olduğu için bu çoğu alıcıda çalışmayan bir düğme olurdu, bu yüzden kopya gösterimi seçildi.
- **Sohbet arşivi:** sohbet ekranı → üç nokta → "Sohbeti arşivle" (liste ekranına döner). Mesajlar listesinde "Arşiv (n)" bağlantısı; arşivdeki sohbet açılıp "Arşivden çıkar" ile geri alınır. Arşivden sonra herhangi bir taraftan yeni mesaj gelince sohbet kendiliğinden listeye döner. Yalnızca benim için; karşı taraf etkilenmez.
- Gönderme ekranı yer ve rota için ortak bileşene taşındı (`ChatTargetList`); telefon bildiriminde rota mesajı "🗺️ Rota" (`push` yeniden yayınlandı).
- **Yapılan testler:** 22 pgTAP (etiket kuralı, büyük/küçük harf, düzenlemede güncelleme, gizli profil, misafir engeli; rota kopyası, notların kopyalanmaması, alıcının rotanın kendisini görememesi, başkasının rotasını gönderememe, silinince kopyanın gitmesi; arşiv, karşı tarafın etkilenmemesi, yeni mesajla arşivden çıkma); tüm pgTAP 465 kontrol 0 hata; paylaşılan etiket testleri (6); mobil: rota mesaj kartı ve bahsetme + etiket ayrıştırma (3 yeni test); push metin testi; `pnpm check` (mobil 152 test). Canlıda: migration uygulandı, yeni fonksiyonlar misafire kapalı (401).
- **Yapılmayan testler:** cihazda etikete dokunma ve etiket ekranı, rota gönderme ve kopyanın haritada açılması, arşivleme/geri alma ve yeni mesajla geri dönme (iki telefon), rota mesajının telefon bildirimi.

### C4 — Web yönetim sitesi: kodlandı, gerçek hesapla denenmedi (migration 0042)
**Kararlar (proje sahibi, 2026-12-03):** mükerrer birleştirmede kopya yer silinmez, arşivlenir; "veri kaynakları" ekranı şimdilik yapılmayacak. Kategori yönetimi kapsam dışı (katalog koddaki tek kaynaktan üretiliyor).
- **Doğrulama başvuruları:** bekleyen/onaylanan/reddedilen; başvurudaki ve şimdiki etkinlik, eşikler, başvuranın notu; Onayla / Reddet (not kişiye bildirimde gider). Menüde bekleyen sayısı.
- **Değerlendirmeler:** son 50 (yer adı, kullanıcı adı, metinle arama; yayında/gizli süzgeci); Gizle / Yeniden yayınla, isteğe bağlı not. Gizlenen değerlendirme silinmez; yazar düzenlese de gizli kalır (önceden düzenleme onu yeniden yayına alıyordu — düzeltildi).
- **Yerler ve birleştirme:** ad ya da kimlikle arama; yerin değerlendirme/kaydeden/fotoğraf sayıları; "Yakındaki benzer yerler" (başvurulardaki mükerrer denetimiyle aynı) ya da elle kimlik; "Bunu bu yere birleştir". Kopya "birleştirildi" olarak arşivlenir; kaydedenler, ziyaretler, değerlendirmeler, fotoğraflar, rota durakları ve mesajlardaki yer bağlantısı taşınır; aynı kişinin iki yerde kaydı varsa asıl yerdeki kalır, diğeri kopyada saklı kalır. Taşınan sayılar ekranda ve denetim kaydında. Geri alma ekranı yok.
- **Kullanıcılar:** kullanıcı adı / görünen adla arama (en çok 50); roller, rozet, askı/kısıtlama; Moderatör yap / al, Rozeti kaldır, Hesabı yeniden aç. Yöneticiler ve silinmiş hesaplar için düğme yok. E-posta gösterilmez.
- **Ayarlar:** doğrulanmış gezgin eşikleri (0–3650 tam sayı).
- **Yapılan testler:** 23 pgTAP (yalnızca admin; arama, `_` joker değil, roller; birleştirme: kopya silinmiyor, çift kayıt kopyada kalıyor, asıl yerin değerlendirmesi korunuyor, taşınan değerlendirmenin tarihi değişmiyor, rota durağı yeni yere bağlanıyor, denetim kaydı sayılarla; birleştirilmiş yere birleştirme reddi; değerlendirme gizleme, yazarın düzenlemesinde gizli kalma, kayıt, geçersiz durum); tüm pgTAP 488 kontrol 0 hata; `pnpm check` (yönetim 4 test: koşullu kullanılan metin anahtarları dahil hepsi var); yönetim sitesi derlendi ve beş yeni sayfa gerçek Chromium'da sahte verilerle açıldı (konsol hatası yok). Canlıda migration uygulandı.
- **Yapılmayan testler:** gerçek yönetici hesabıyla web sitesinde onay/ret, gizleme, birleştirme, rol verme (bu ortamdan yönetici oturumu açılamıyor; ilk denemeler proje sahibince yapılmalı — birleştirme geri alınamadığı için önce deneme yerleriyle).

### Hesap silme: her şey silinir (2026-12-03, proje sahibi kararı)
- **Karar:** hesap silinince bütün veriler her yerden silinir; yalnızca onaylanıp haritaya eklenmiş yerler adsız kalır (başkalarının kayıtlı yerleri / rotaları bozulmasın diye). Silme onayında "Önce verilerimi indir" seçeneği.
- **Uygulama:** migration 0044 `private.purge_user_data()` — `auth.users` silinmeden önce çalışır (Edge Function ya da panelden silme fark etmez). Dosyalar `delete-account` fonksiyonuyla silinmeye devam eder. Bulgu: sohbet tablosu iki kullanıcıya `on delete cascade` bağlı olduğundan sohbetler zaten iki taraftan da siliniyordu; eski uyarı metni yanlıştı, düzeltildi.
- **Yapılan testler:** pgTAP 34 (11 kontrol; tüm pgTAP 497 kontrol 0 hata); `pnpm check`; canlıda iki deneme hesabıyla: mesaj, fotoğraflı öneri, geri bildirim, hatalı bilgi bildirimi oluşturuldu, hesap uygulamanın yoluyla silindi → karşı tarafın bildirimleri ve sohbeti 0, öneri/geri bildirim/bildirim/dosya 0; deneme hesapları silindi.
- **Yapılmayan testler:** cihazda silme onayındaki üç düğme ve "Önce verilerimi indir" paylaşım ekranı.

### Canlı sunucuda uçtan uca kullanıcı testi (2026-12-03, proje sahibi onayı)
- Yöntem: canlı Supabase'de iki deneme hesabı (veritabanında e-postası onaylı açıldı; kayıt e-postası gönderilmedi) ve misafir; uygulamanın kullandığı istekler herkese açık anahtarla, uygulamadaki sırayla çalıştırıldı. Betikler oturumun geçici klasöründe kaldı, depoya eklenmedi.
- **Geçen akışlar (66 adım):** giriş / yanlış şifre reddi; kayıt rızalarının kaydı; kullanıcı adı (ayrılmış ad reddi), profil, ad soyad → "Ayşe T."; doğrulama alanını doğrudan değiştirme reddi; gizlilik ayarı; misafir harita + yer ayrıntısı reddi; yer arama, ayrıntı, değerlendirme yaz/listele/sil, kaydet; fotoğraf yükleyip yer önerme, başvurunun başkasına görünmemesi; hatalı bilgi bildirimi; kişi arama, takip, profil görünümü; gönderi + #etiket + @bahsetme, takip akışı, beğeni, yorum, bildirimler (takip, yorum, bahsetme); mesaj isteği → kabul, cevap, okundu, konum ve rota mesajı, okunmamış sayısı, yabancının okuyamaması, arşiv (yeni mesajla arşivden çıkma), mesaj şikâyeti; engelleme (yazamama, aramada görünmeme), engeli kaldırma; rota oluşturma, eski sürümle kayıt reddi, karşılıklı takip şartıyla davet, kabul, rotayı görme; konum paylaşımı başlat / güncelle / durdur; geri bildirim; veri indirme (17 bölüm); hava durumu; hesap silme (iki hesap; tekrar giriş reddedildi; profil, gönderi, mesaj, rota, fotoğraf, depolama, rıza kayıtları silindi).
- **Uygulama hatası bulunmadı.** Başarısız görünen adımlar betikteki yanlış parametrelerdi (durak türü); düzeltilince geçti.
- **Gözlem (çözüldü, migration 0044):** hesabını silen kullanıcının bekleyen yer önerisi, bildirimleri ve geri bildirimleri anonim kalıyordu; artık siliniyor.
- **Yapılmayan testler:** ekranlar (görünüm, dokunma, klavye), gerçek kayıt e-postası ve şifre sıfırlama e-postası, telefon bildirimi, fotoğraf/video seçici, harita, çevrimdışı paketler, yönetici işlemleri.

### Uzman kullanıcı incelemesi (2026-12-03, kod üzerinden; proje sahibi: "yalnızca uzman inceleme", "bariz hataları hemen düzelt")
- Kapsam: kayıt/giriş/doğrulama/şifre sıfırlama, harita sekmesi, yer ekleme formu, sohbet, ayarlar + hesap silme; tüm ekranlarda erişilebilirlik etiketi, metin sınırı (`maxLength`), sabit metin, `tr-TR` küçük harf taraması.
- **Düzeltilenler:** arka plandan dönüşte veri yenileme yoktu; gizlilik anahtarları sunucu yanıtına kadar eski hâlde duruyordu; şifre sıfırlama sonrası onay yoktu; yönetim sitesinde sabit Türkçe etiketler.
- **Sağlam bulunanlar:** çift gönderim koruması (yükleniyor durumları), kaydedilmemiş değişiklik uyarısı, geri bağlantıları, tüm metin alanlarında uzunluk sınırı, ikon düğmelerinde erişilebilirlik etiketleri, hata/yeniden dene durumları.
- **Not edilen küçük konular:** dördü de ardından (proje sahibi isteğiyle) düzeltildi — konum alınırken bekleme göstergesi; gönderilemeyen mesajlar sohbetten çıkınca kaybolmuyor (`features/messages/outbox.ts`, yalnızca uygulama açıkken; uygulama kapanırsa gider); girişte "ileri" tuşu; yeniden gönderde 60 sn bekleme. Testler: sohbetten çıkıp dönünce başarısız mesajın durduğu ve bekleyenler deposu için yeni testler. Cihazda denenmedi.
- **Yapılan testler:** `pnpm check`. **Yapılmayan testler:** gerçek cihazda hiçbir akış denenmedi (bu ortamda cihaz/simülatör yok).

### Kullanılmayan kod/veri temizliği (2026-12-03)
- Tarama: uygulamanın, Edge Function'ların ve diğer SQL'in hiç çağırmadığı fonksiyonlar; hiçbir yerde geçmeyen metin anahtarları ve dışa aktarımlar.
- **Kaldırılanlar:** migration 0043 ile `place_review_list`, `my_push_status`, `mod_area_alerts` (yalnızca fonksiyon, veri yok; onaylı). Kod: 10 metin anahtarı, `offlineUsage`, `DEFAULT_STOP_TYPE`, 5 tip.
- **Bilerek bırakılanlar:** `record_consent` / `revoke_consent` (KVKK rıza geri alma için; Ayarlar'a bağlanması ayrı iş — açık karar), `admin_create_place` (testlerde ve elle yer eklemede kullanılıyor), `packages/shared` içindeki enum tipleri. Tablolarda kullanılmayan tablo bulunmadı; sütun düzeyinde tarama yapılmadı.
- **Yapılan testler:** pgTAP 486 kontrol 0 hata (eski fonksiyonu kullanan iki test `place_review_page`'e taşındı, iki push testi silindi); `pnpm check`; canlıya uygulandı, tipler yeniden üretildi.
- **Yapılmayan testler:** cihazda değerlendirme listesi ve uyarı ekranlarının kontrolü.

### Tema tutarlılığı taraması (2026-12-03, proje sahibi: "hepsi")
- **Koyu tema kontrastı düzeltildi:** kırmızı zemin üstündeki beyaz yazı (1.71:1) — 112 düğmesi, okunmamış rozetleri, tehlike düğmeleri, uyarı şeridi; yeşil zemin üstündeki beyaz (2.09:1) — uyarı şeridi, hizmet (tuvalet/su vb.) düğmeleri. Artık renk eşi token'ları kullanılıyor.
- **Birleştirildi:** üç ayrı fotoğraf görüntüleyici → `PhotoViewer` (gönderi ve sohbet fotoğraflarına da kapatma düğmesi geldi); iki rozet ("9+" ve "99+") → `CountBadge` (99+); satır içi gölgeler → `floatShadow` / `sheetShadow`; silme X'i her yerde 24 pt; karartma ve sekme rengi token'a bağlandı; kart/çip köşeleri token'a bağlandı (mesaj balonu, uyarı şeridi, bilgi kutusu, sohbet fotoğrafı).
- Kullanılmayan sekme çubuğu ayarları ve `chat.closePhoto` metni kaldırıldı.
- Proje sahibi kararıyla harita işaretlerindeki Gezgin Keşifleri rozeti (mor nokta) ve ardından ✨ Gezgin Keşifleri filtresi de kaldırıldı (veride `origin = 'traveler'` korunuyor; yer kartı ve başvurular değişmedi). Yapılmayan test: cihazda haritada rozetin ve düğmenin kalktığının görülmesi.
- **Yapılan testler:** `pnpm check` (yeni kontrast testi: dört renk eşi iki temada ≥ 4.5:1; mobil 152 test).
- **Yapılmayan testler:** cihazda açık/koyu temada görsel kontrol (rozetler, 112 düğmesi, uyarı şeridi, fotoğraf görüntüleyiciler).

### 2026-12-05 — Konum arama, koordinat/Google linki, web "Yer ekle", bildirim fotoğrafı, Güneş ve Ay sayfası
- Karar (proje sahibi): konum araması telefondan doğrudan Photon (ücretsiz, anahtarsız; arama metni ve IP Photon'a gider). Aramada bulunan konum "Haritaya ekle" ile öneri olarak yönetici onayına gider.
- Kod tamamlandı; `pnpm check` geçti. Bulut ortamından Photon'a erişilemediği için canlı arama burada denenemedi; ayrıştırma birim testli.
- Cihaz testi bekliyor: Ankara/Kaş/"Kaş kamping" araması, kırmızı işaret + kart, Haritaya ekle → öneri formu, Google kısa linki, onaylı fotoğraf bildirimi, Güneş ve Ay sayfası. Web "Yer ekle" (fotoğraf yükleme dahil) gerçek oturumla denenmedi.

### 2026-12-05 — Yol mesafesi
- Karar (proje sahibi): yol mesafesi için OpenRouteService ücretsiz katmanı (günde 2.000 istek, anahtar gerekli). Yalnızca kart açılınca istenir; listelerde kuş uçuşu.
- `road-distance` fonksiyonu yayında. Bekleyen: proje sahibinin ORS hesabı açıp anahtarı Supabase'de `ORS_API_KEY` sırrı olarak girmesi. Ardından cihaz testi.
- 2026-12-06: Proje sahibi yol mesafesinden vazgeçti; `road-distance` silindi. Kartlarda ve aramada kuş uçuşu mesafe de kaldırıldı.
- 2026-12-06: Rotalardaki kuş uçuşu mesafe de kaldırıldı; yolculuk (GPS) mesafesi ve benzer yer uyarısı kalıyor (proje sahibi kararı).
- 2026-12-06: Kod üzerinden tutarlılık taraması (metin dili, terimler, boşluk/renk token kullanımı). Ekran görüntüsüyle görsel test yapılamadı (bulutta uygulama çalıştırılamıyor); cihazda bakılacak.
- 2026-12-06: Proje sahibi kararı: haritada bizim eklemediğimiz (OpenStreetMap) yer simgeleri gösterilmez; özellik tamamen kaldırıldı.
- 2026-12-06: Tarih seçimi telefonun kendi seçicisine geçti (proje sahibi onayı; yeni bağımlılık @react-native-community/datetimepicker). Cihaz testi bekliyor (Android pencere, iPhone çark).

### 2026-12-06 — Çoklu alt kategori
- Karar (proje sahibi): ana + en fazla 4 ek alt kategori; her yerde (uygulama ekleme/öneri/düzeltme, yönetici inceleme, web yönetim).
- Migration 0046 uzak veritabanına uygulandı; pgTAP 36 (12 test) geçti. Cihaz testi bekliyor.

### 2026-12-06 — Rota listesi
- Uzun basınca silme (yalnızca rota sahibi, onay penceresi) ve tarihe göre sıralama (`features/routes/sortByDate.ts`, test var). Cihaz testi bekliyor.
- Paylaşılan rotalarda uzun basınca "Benden kaldır" (`useLeaveRoute`, `remove_route_member`). Cihaz testi bekliyor.

### 2026-12-06 — Hava durumu rüzgâr
- Rüzgâr yönü/hızı saatlik ve günlük görünümde. Görüş mesafesi MET Norway'de yok; kaynak kararı proje sahibinde (Open-Meteo önerildi). Cihaz testi bekliyor.
- Karar (proje sahibi): görüş mesafesi Open-Meteo ile. Ticari olmayan kullanım ücretsiz; uygulama ticarileşirse Open-Meteo ücretli plan gerekebilir (yayına hazırlıkta gözden geçirilecek). Önbellekteki eski kayıtlarda görüş mesafesi süreleri dolana kadar (~30 dk) görünmez.

### 2026-12-06 — Harita ekranının bölünmesi (proje sahibi onayı: hemen, 4 adım)
- Adımlar ayrı ayrı yayınlandı: 1 veri, 2 kamera, 3 seçim, 4 ekran parçaları. Kod: `apps/mobile/src/features/mapScreen/`.
- Bilinçli küçük farklar (seçim tek duruma indiği için): yer ekleme modu başlayınca açık arkadaş/acil kartı kapanır (önceden mod bitince geri geliyordu); aramadan gelen ve yer içermeyen odaklanma açık kartı kapatır.
- Testler: kurallar bölmeden önce sabitlendi (`useMapData`, `useMapCamera`, `useMapSelection` testleri) + `overlays.test.tsx`; tüm adımlarda pnpm check geçti. Cihaz testi bekliyor.
- 2026-12-06: Uydu görüntüsü telefonda gelmedi (proje sahibi). Sunucudan teşhis denemesi izin sistemince engellendi; yerine iki 2016 adresi sırayla deneniyor ve hata kodu ekranda gösteriliyor (Chromium'da 404 → yedek adres ve 404 → hata mesajı senaryoları denendi). Kod telefonda görülünce kesin çözüm belirlenecek.
- 2026-12-06: Proje sahibi kararı: uydu ve topoğrafik katmanlar kaldırıldı (9. iş iptal). Kod geri alındı; `maplibre-contour` artık yüklenmiyor.

### 2026-12-06 — Acil durum bölümünün tamamlanması
- Karar (proje sahibi): Acil kategorisi "gezgine özel güvenlik yerleri" olarak açıldı (5 alt kategori, öneri + yönetici onayı, kategoriye özel bilgi alanı yok). Migration 0049 uzakta uygulandı; pgTAP 03 güncellendi.
- Karar (proje sahibi): kişisel acil kişiler yalnızca telefonda saklanır (sunucuya gitmez).
- Acil kişilerim kodlandı (`features/emergency/contacts.ts`, `app/emergency-contacts.tsx`): cihaza bağlı, hesaba değil (misafir de kullanabilir; çıkış yapınca silinmez). Testler: doğrulama, SMS bağlantısı (iOS `&`, Android `?`), 5 kişi sınırı, ekran testi. Cihaz testi bekliyor (gerçek arama ve SMS).

### 2026-12-06 — Harita sayfası bölündü
- `mapHtml.ts` 350 satırdan iskelet + 6 betik parçasına indi (`features/map/page/*`). Eski ve yeni çıktı karşılaştırıldı: aynı. Cihaz testi gerekmez ama acil durum ve kişiler için bekliyor.

### 2026-12-07 — Şifre sıfırlama kodu: beklemede (proje sahibi kararı)
- 6 haneli kodla sıfırlama için Supabase kurtarma e-postası şablonuna `{{ .Token }}` eklenmeli. Ücretsiz planda Supabase'in kendi e-posta servisiyle şablon değiştirilemiyor (Management API: `entitlement_required`, `auth.email_templates`). Hiçbir ayar değişmedi (kod uzunluğu hâlâ 8).
- Seçenekler: ücretsiz kotalı SMTP servisi (Resend/Brevo) bağlamak veya Supabase Pro. Karar: şimdilik bekle; bağlantılı yöntem sürüyor (bağlantı Expo Go'nun kurulu olduğu telefonda açılmalı).

### 2026-12-07 — Temizlik/hijyen ve Yardım kurumu kaldırıldı
- Proje sahibi kararı. Silinmedi, pasifleştirildi (bu türlerde kayıtlı yer yoktu). Migration 0050 uzak veritabanına uygulandı. Cihaz testi bekliyor.

### 2026-12-07 — Acil durum kategorisi kapatıldı, yakıt taşındı
- Proje sahibi kararı: el-kalp simgeli kategori kaldırıldı (pasif, kayıtlı yer yoktu; sığınak, telefon çeken nokta, güvenli mola, yardım noktası da gizli). Yakıt ikmali Yolculuk ihtiyaçlarında. Migration 0051 uzak veritabanına uygulandı. Cihaz testi bekliyor.

### 2026-12-07 — Ayarlar sıkılaştırıldı
- Proje sahibi isteği: tema renk örnekleri tek sıra, 28 px, isimsiz; küçük vurgu noktaları kaldırıldı; ayarlarda satır aralıkları daraltıldı. Cihaz testi bekliyor.

### 2026-12-07 — Filtre açma, acil kategoriler, bilgi düğmesi, sekme çubuğu
- Proje sahibi istekleri (CHANGELOG). Ambulans ayrı bir nokta türü değil (112 çağrısıyla gelir); veri hastane/sağlık merkezi olarak var. Cihaz testi bekliyor: iPhone ana ekran çizgisi ile sekme yazılarının çakışmaması özellikle kontrol edilmeli.

### 2026-12-07 — Acil noktalar filtre şeridinde, ekleme konum seçerek
- Proje sahibi isteği. Cihaz testi bekliyor (moderatör hesabıyla konum seçip acil nokta ekleme).

### 2026-12-07 — Acil noktalar yerlere birleştirildi
- Proje sahibi onayı ("Evet, birleştir"). `emergency_points` tablosu boştu (0 kayıt), migration 0052 ile silindi; uzak veritabanına uygulandı, tipler yeniden üretildi. Acil yerler artık normal yer akışında (moderasyon dahil). Cihaz testi bekliyor: acil alt kategorileri filtreleme, acil yer ekleme, telefon bağlantısı.

### 2026-12-08 — Rota tarihleri
- Bitiş tarihi başlangıçtan önceye seçilemez; duraklara isteğe bağlı başlangıç/bitiş tarihi eklendi (migration 0053, yalnızca ekleme, uzak veritabanına uygulandı). Cihaz testi bekliyor.

### 2026-12-08 — Rota listeleri
- Birden çok liste, aç/kapa, madde düzenleme (migration 0054, yalnızca ekleme + mevcut maddeleri listeye bağlama; uzak veritabanına uygulandı). Açık iş: "Verilerimi indir" çıktısı maddeleri içeriyor ama liste adlarını henüz içermiyor. Cihaz testi bekliyor.

### 2026-12-08 — Yol tarifi + rota başlatma bildirimi
- Yol tarifi bağlantısında `origin` yok; duraklar (sonuncu hariç, en çok 9) ara nokta, son durak varış.
- `start_journey` artık kabul etmiş üyelere de açık; yeni yolculuk eklenince diğer katılımcılara `route_journey_started` bildirimi (tekrar senkronda yinelenmez). Bildirim → `/journey-start?routeId=`. pgTAP 41. `push` fonksiyonu yeniden yayınlandı. Cihaz testi bekliyor.

### 2026-12-08 — Birlikte rota yolculuğu (proje sahibi kararları)
- Konum: herkes herkesi görür (yalnızca o rotada yolculuğu süren, kabul etmiş katılımcılar), kesin konum, ön planda; `last_locations` konum paylaşımıyla ortak. `route_live_locations`, `my_active_route_ids`.
- Başlatma: onaylayan başlar (otomatik başlatma yok).
- Sahiplik: `transfer_route_owner` (yalnızca kabul etmiş üyeye; eski sahip çıkar), bildirim `route_owner_transferred`.
- Hatırlatma: `route_starts_soon`, 14:00 Europe/Istanbul (11:00 UTC), sahip + kabul etmiş katılımcılar.
- Cihaz testi bekliyor.

### 2026-12-08 — Grup sohbeti, anı kartı, yakınlaştırma (proje sahibi kararları)
- Grup: rotaya bağlı (`conversations.route_id`; birebir sohbetler `user_a/user_b` ile aynı), üyelik `route_members` tetikleyicileriyle eşitlenir. Görüldü bilgisi grupta yok.
- Anı kartı: paylaşım olarak (`posts.route_card`, sunucuda üretilen kopya; mesafe/süre kişinin o rotadaki bitmiş yolculuklarının toplamı). pgTAP 43, 44.
- Yakınlaştırma: PanResponder ile, bağımlılıksız.
- Cihaz testi bekliyor.

### 2026-12-08 — Ekipmanım
- `equipment` + `equipment_maintenance`, yalnızca sahibine açık (RLS ile doğrudan tablo erişimi; durum/rol alanı olmadığı için RPC gerekmedi). Bakım hatırlatma bildirimi yok (istenirse eklenebilir). Cihaz testi bekliyor.

### 2026-12-10 — Rota seyahat türleri çoklu seçim
- Proje sahibi isteği: toplu taşıma, karma ve doğa yürüyüşü kaldırıldı; karavan ve otostop eklendi; "Araç" → "Araba"; çoklu seçim.
- Migration 0063 (uzak veritabanına uygulandı): enum'a `caravan`, `hitchhiking`; `routes.modes` dizisi + eşitleme tetikleyicisi; `save_route_v2`; rota mesajı ve anı kartına `modes`. pgTAP 47.
- Yapılan testler: `pnpm check` (typecheck + lint + tüm birim testleri), yerel migration + RLS testleri.
- Yapılmayan testler: cihaz testi (seçim, kaydetme, rota mesajı ve anı kartı görünümü, yol tarifi).

### 2026-12-10 — Rota başlangıç/bitiş noktaları
- Proje sahibi isteği: başlangıç ve bitiş durak değil; durak türü ve tarih yalnızca ara duraklarda; uç nokta notu "Başlangıç/Bitiş notu"; uç nokta tarihi rota tarihinden otomatik; haritada seçerken arama.
- Yapılan testler: `pnpm check` (typecheck + lint + 222 mobil test; uç nokta kuralları için yeni testler).
- Yapılmayan testler: cihaz testi (düzenleme ekranı, harita seçiminde "Konum ara" → sonuç seçimi → düzenleme ekranına dönüş, rota sayfası görünümü).

### 2026-12-10 — Yoğunluk haritasında yer sayısı
- Proje sahibi isteği: yoğunluk gösterilirken yer sayıları da görünsün.
- Yapılan testler: `pnpm check`; harita sayfası gerçek tarayıcıda (Playwright, yerel MapLibre 5.24.1) deneme verisiyle açıldı, sayılar ısı bölgelerinin üzerinde görüldü, konsol hatası yok.
- Yapılmayan testler: telefonda gerçek veriyle görünüm.

### 2026-12-10 — Ara durak ekleme ve kaydetme sonrası rota sayfası
- Proje sahibi isteği: ara durak eklemek için bitiş beklenmesin; yeni rota kaydedilince rota sayfası açılsın.
- Not: bitiş seçilmeden kaydedilen bir rotada, sonradan açıldığında son nokta bitiş sayılır (veritabanı sıraya göre tutuyor).
- Yapılan testler: `pnpm check` (225 mobil test; ekleme sırası ve taşıma kuralları için yeni testler).
- Yapılmayan testler: cihaz testi (başlangıçtan sonra ara durak ekleme, bitiş ekleme, oklar, kaydedince rota sayfasının açılması ve geri tuşu).

### 2026-12-10 — Otobüs, uçak, deniz yolu; düzenleyicide konum arama
- Migration 0064 uzak veritabanına uygulandı, tipler üretildi.
- Yapılan testler: `pnpm check` (225 mobil test), yerel migration + RLS testleri (pgTAP 48 dâhil).
- Yapılmayan testler: cihaz testi (yeni türlerin seçimi ve simgeleri, düzenleyiciden "Konum ara" → sonuç → düzenleyiciye dönüş).

### 2026-12-10 — Rota yolculuğunu herkes için bitirme; beyaz ekran
- Sorun (sunucuda doğrulandı): sahip bitirince yalnızca kendi yolculuğu bitiyordu; üyenin yolculuğu `active` kaldığı için rota ikisinde de "Aktif" görünüyordu.
- Migration 0065 uzak veritabanına uygulandı; `push` fonksiyonu yeniden yayınlandı (yeni bildirim metni).
- Beyaz ekran: rota sayfası gerçek verilerle (duraklar, bütçe, kişiler) testte sorunsuz açıldı; neden bulunamadı. Hata yakalayıcı eklendi, tekrar olursa ekrandaki hata metni istenecek.
- Not: o günkü üyenin yolculuğu sunucuda hâlâ açık (eski davranıştan); üyenin telefonundan bitirilmesi gerekiyor.
- Yapılan testler: `pnpm check` (226 mobil test), yerel migration + RLS testleri (pgTAP 49), push metin testi.
- Yapılmayan testler: iki telefonla cihaz testi (sahip bitirince diğerinde uyarı + bildirim, aktif rotalardan düşme), beyaz ekranın yeniden üretilmesi.

### 2026-12-10 — Sahipsiz yolculuklar
- Sorun (sunucuda doğrulandı): üyenin yolculuğu sunucuda `active`, telefonda yok; rota aktif görünürken telefonda "Yolculuğa başla" çıkıyordu. Yerel kopyanın neden kaybolduğu bilinmiyor.
- Migration 0066 uzak veritabanına uygulandı.
- Yapılan testler: `pnpm check` (227 mobil test), yerel migration + RLS testleri (pgTAP 50).
- Yapılmayan testler: cihazda (uygulama açılınca eski yolculuğun kapanması ve rotanın aktif listeden düşmesi). Not: aynı hesap iki telefonda açıksa birindeki süren yolculuğu diğeri kapatabilir.
- Cihaz testi (proje sahibi, 2026-12-10): rota artık aktif görünmüyor. Sunucuda üyenin açık yolculuğu kapatılmak yerine silinmiş görünüyor (kendi silme ya da "kaydetme" isteği; `finish_stale_journeys` yalnızca durum günceller). Telefonda yerel kopyanın neden kaybolduğu hâlâ bilinmiyor.

### 2026-12-11 — Rota sayfası ve oluşturma ekranı sadeleştirme
- Kararlar (proje sahibi): rota sayfasında açılır bölümler; oluşturmada tek sayfa kompakt düzen. Menüye taşıma sorusu yanıtlanmadı, bir şey taşınmadı.
- Yapılan testler: `pnpm check` (228 mobil test; düzenleyicide satırların açılması için yeni test).
- Yapılmayan testler: cihazda görünüm (iki ekran, açık/koyu tema, küçük ekranda yan yana düğmeler).

### 2026-12-11 — Genel sadeleştirme
- Önerilen 5 maddeden proje sahibi yalnızca "başlık şeritleri + profil kısayolları"nı seçti. Rotalar sekmesi butonları, harita +/− butonları ve yer ekleme formu değiştirilmedi.
- Hero bileşeni kompakt (tek satır); profil kısayolları yatay kaydırılabilir hap düğmeler.
- Cihaz testi bekliyor.
- 2026-12-11: Profil seyahat biçiminden "Karma" kaldırıldı (enum değeri silinmedi; yıkıcı işlem yok). Cihaz testi bekliyor.
- 2026-12-11: Profil üst kısmı "Yan yana, kompakt" düzene geçti (ProfileHeader; kendi profilim ve başkalarının profili). Cihaz testi bekliyor.

### 2026-12-11 — KVKK değerlendirmesi
- Proje sahibinin KVKK metnine göre uygulama değerlendirildi; ilk adım (A) olarak `docs/KVKK.md` veri envanteri yazıldı.
- Sıradaki öneriler (onay bekliyor): B uygulama düzeltmeleri (18+ beyanı, aydınlatma bağlantısı, rıza yönetimi, veri indirmeyi tamamlama, KVKK başvuru yolu), C saklama süreleri (veri silen işlem; onay gerekli), D yönetici iki adımlı doğrulama.
- Açık kararlar: veri sorumlusu, yurt dışı aktarım yöntemi, VERBİS, hukuki metinlerin son hâli (hukukçu).
- 2026-12-11 KVKK B adımı kodlandı:
  - 18+ beyanı ve aydınlatma bağlantısı
  - Onaylarım ekranı
  - KVKK başvurusu (mobil + yönetim sitesi)
  - Tam veri indirme
  - Migration 0067–0068 uzak veritabanına uygulandı; pgTAP 51 eklendi. `push` fonksiyonu yeni bildirim metinleriyle yeniden yayınlandı.
  - Cihaz testi bekliyor.
  - Sırada: C (saklama süreleri, onay gerekli), D (yönetici iki adımlı doğrulama).
- 2026-12-11 KVKK C adımı kodlandı:
  - Saklama süreleri proje sahibi onayıyla belirlendi (`docs/KVKK.md` §3.11).
  - Migration 0069 uygulandı; pgTAP 52 eklendi. `storage-cleanup` yeniden yayınlandı.
  - Deneme çalıştırması (geri alındı): ilk gece yalnızca 12 gönderilmiş bildirim kuyruğu kaydı silinecek.
  - Şikâyet, moderasyon kaydı, KVKK başvurusu ve onaylar hukukçu görüşüne kadar silinmiyor.
  - "İzimi sakla" varsayılan kapalı.
  - Sırada: D (yönetici iki adımlı doğrulama).
- 2026-12-11 KVKK D adımı kodlandı:
  - Yönetici ve moderatör için iki adımlı doğrulama (TOTP, aal2). Migration 0070, pgTAP 53, mobil ve web kod ekranları.
  - Proje sahibi ilk girişte web sitesinden kurulum yapmalı.
  - KVKK teknik adımları (A–D) tamamlandı. Kalanlar hukukçu ve proje sahibi işleri: veri sorumlusu, aktarım yöntemi, VERBİS, metinler (`docs/KVKK.md` §6–7).
- 2026-12-11 Aydınlatma metni taslağı hazırlandı (`docs/legal/aydinlatma-metni.md`) ve uygulamaya da kondu.
  - Proje sahibinin dolduracakları: veri sorumlusu ve iletişim bilgileri, e-posta servisi.
  - Hukukçunun belirleyecekleri: aktarım dayanağı, kalan saklama süreleri.
  - "Yurt Dışına Aktarım" metni henüz güncellenmedi (aktarım yöntemi kararına bağlı).
  - Metin değişince markdown ana kaynaktır ve uygulama metni ondan üretilir.
- 2026-12-11 Yurt dışına aktarım metni taslağı hazırlandı (`docs/legal/yurt-disi-aktarim.md`) ve uygulamaya da kondu.
  - Kayıttaki açık rıza kutusu artık ABD'yi de anıyor (bildirimler, uygulama güncellemeleri).
  - Sürüm aynı kaldı (`2026-12-draft`).
  - Hukukçunun belirlemesi gereken: aktarım dayanağı (standart sözleşme mi, açık rıza mı). Sonuca göre metin bilgilendirmeye dönüşebilir ve kayıttaki kutu kaldırılabilir.
- 2026-12-11 Kullanım koşulları taslağı hazırlandı (`docs/legal/kullanim-kosullari.md`) ve uygulamaya da kondu.
  - Proje sahibinin dolduracakları: hizmet sağlayıcı, iletişim bilgileri, itiraz yolu.
  - Hukukçunun belirleyecekleri: yetkili mahkeme, sorumluluk sınırı, 5651 yükümlülükleri.
  - Açık konu: Metin sürümü değişince kullanıcıdan yeniden onay istenmiyor. Gerekirse yeniden onay ekranı eklenecek (hukukçu notu 6).
  - Üç yasal metnin taslağı da hazır (aydınlatma, yurt dışına aktarım, kullanım koşulları). Markdown ana kaynaktır; uygulama metni ondan üretilir.
- 2026-12-11 Karar (proje sahibi): Metin sürümü değişince yeniden onay ekranı şimdilik eklenmeyecek. Güncel metinler uygulamada yayımlanır. Hukukçu gerekli görürse yeniden ele alınır.
- 2026-12-11 Aşama 6 kapsamı açıklandı; proje sahibi ilk iş olarak cihaz testlerini seçti. Tek liste: `docs/DEVICE_TEST_CHECKLIST.md` (12 bölüm, ⭐ öncelikli testler). Sonuçlar geldikçe buraya işlenecek.
- 2026-12-11 İnternetsiz açılış düzeltildi (proje sahibi isteği).
  - Bulgular: (1) Profil sorgusu internetsiz açılışta ~7 sn bekleyip tam ekran hata veriyordu. (2) Oturum anahtarı (1 saat) dolmuşsa Supabase oturumu ~25 sn denedikten sonra "yok" sayıyor, uygulama giriş ekranına düşüyordu.
  - Çözüm: kayıtlı oturum doğrudan okunuyor (`features/auth/storedSession.ts`); oturum anahtarı adı açıkça yazıldı, kütüphane varsayılanıyla aynı olduğu test ediliyor. Profil, ad, rota listesi ve rota ayrıntısı TanStack Query `dehydrate/hydrate` ile telefonda saklanıyor; yeni bağımlılık yok.
  - Yapılan testler: 9 yeni birim testi (kopyanın kaydı ve yalnızca aynı kullanıcıya geri yüklenmesi, 30 gün sınırı, çıkışta yazılmaması; internetsiz açılışta oturumun korunması, sunucu reddinde çıkış, depolama anahtarının varsayılanla eşleşmesi); `pnpm check`.
  - Yapılmayan testler: telefonda uçak modunda soğuk açılış (cihaz listesi G6). Not: Uygulama güncellendikten sonra kopya, internetli ilk kullanımda oluşur; ondan önce internetsiz açılışta eski davranış görülür.
- 2026-12-11 Erişilebilirlik taraması ve eksik testler (proje sahibi: "devam").
  - Erişilebilirlik: adı olmayan simge düğmesi bulunmadı (önceki "etiket sayısı az" yorumu kaba bir sayıma dayanıyordu). 5 küçük düzeltme: arka plan düğmelerine rol, iç katmanlar ekran okuyucudan gizlendi.
  - Bulunan hata: hesapla ilgili 4 bildirim türü ve `admin_new_data_request`, listede dokununca "Önerilerim"e gidiyordu. Düzeltildi; yönlendirme artık her türü açıkça ele alıyor (derleme denetimi).
  - Yapılan testler: 19 yeni birim testi (medya 6, hesap 4, bildirim 4, uyarılar 3, hata bildirimi 2); `pnpm check`.
  - Yapılmayan testler: ekran okuyucu ve büyük yazıyla cihazda gezinme (cihaz listesi G2–G3), bildirim listesinde dokunma (B7).
- 2026-12-11 Çökme ve hata takibi, seçenek B (proje sahibi kararı: kendi veritabanımız, dış servis yok).
  - Sunucu: `client_errors` tablosu (kullanıcı sütunu yok), `report_client_error` RPC (yalnızca oturum açmış kullanıcı, saatte 30, fazlası sessizce düşer), yalnızca yönetici okur, 90 gün saklama (`purge_expired_data` yeniden tanımlandı). Migration 0071 canlıya uygulandı, tipler üretildi.
  - Uygulama: `features/errors/reporter.ts`. Kök `ErrorBoundary` (ekran çökmesi), `ErrorUtils` genel hata yakalayıcı, TanStack Query/mutation hataları (yalnızca hata belirtisi olanlar: Zod, TypeError vb., 5xx; internet yok, yetki, doğrulama, istek sınırı gönderilmez). Ekran yolu kimliksiz.
  - Web: "Uygulama hataları" sayfası (24 saat / 7 gün / 30 gün).
  - Bilinen sınır: Yakalanmayan Promise hataları (async işlemlerde `await` edilmemiş hatalar) şimdilik yakalanmıyor; Hermes'e özel ayar gerektiriyor. Misafirlerin hataları gönderilmiyor.
  - Yapılan testler: pgTAP 54 (12 kontrol: misafir engeli, normalleştirme, kullanıcının okuyamaması ve doğrudan yazamaması, saatlik sınır, yönetici okuma, kullanıcı sütunu olmaması, 90 gün temizlik); tüm pgTAP; mobil 10 birim testi (e-posta/anahtar/koordinat temizliği, kimliksiz ekran yolu, hangi hataların gönderildiği, tek gönderim, oturumsuz ve internetsiz bekletme, 7 gün sınırı, sunucu reddinde düşme, hiç hata fırlatmama); web gruplama testi; dönüştürücü eski aydınlatma belgesinden uygulamadaki metnin aynısını üretti; `pnpm check`.
  - Yapılmayan testler: telefonda gerçek bir hatanın web sayfasında görünmesi (cihaz listesi YA8), canlıda bir kullanıcı oturumuyla kayıt gönderimi.
- 2026-12-11 İlk açılış rehberi ve kod bakımı (proje sahibi kararları: rehber ilk açılışta, karşılama ekranından önce, misafirler de görür; üç büyük dosya bölünsün).
  - Rehber: `features/intro` (`IntroPager`, kalıcı `introStore`), rotalar `app/intro.tsx` (ilk açılış, kök koruyucu `needsIntro`) ve `app/tour.tsx` (Ayarlar'dan tekrar). Yönlendirmeyi yine yalnızca kök `Stack.Protected` yapıyor. Oturum açık kullanıcılara otomatik gösterilmiyor; çıkış yapınca bir kez görünür. Görseller mevcut simge dilinden (karşılama ekranındaki kutu + simge); yeni bağımlılık yok.
  - Kod bakımı: web `lib/api/` (15 dosya; dışa açılan adlar öncekiyle birebir karşılaştırıldı), `features/places/form/`, `features/messages/ChatView.tsx` + `ChatMessageRow` + `RequestBanner` + `chatRows`.
  - Yapılan testler: 6 yeni birim testi (rehber sayfaları, "Geç", kaydedilen işaret; sohbet satırları ve alt bölüm durumu), 3 yeni yönlendirme testi (kayıtlı işaret okunmadan ekran açılmaz, rehber → karşılama, oturum açıkken rehber açılmaz, Ayarlar'dan tekrar); web tip denetimi ve derleme; `pnpm check` (mobil 281, web 5, ortak 42, tasarım 62).
  - Yapılmayan testler: rehberin ve bölünen ekranların telefonda denenmesi (cihaz listesi K0, K0b; yer önerme H bölümü; mesajlar M bölümü).
- 2026-12-11 İngilizce dil desteği (proje sahibi kararları: telefon dili + Ayarlar'da seçim; yasal metinler bilgi amaçlı çeviri, bağlayıcı metin Türkçe; telefon bildirimleri kullanıcının dilinde, cihaz dili sunucuda saklanır).
  - Uygulama: `lib/i18n.ts` (`deviceLanguage`, `localeTag`: tr → tr-TR, diğer → en-GB), `features/app/languageStore.ts` (kalıcı seçim, kök `_layout` okunmadan ekran açılmıyor), Ayarlar → Dil. Harita dil değişince yeniden kuruluyor (`key`). Yaklaşık 40 dosyada sabit `tr-TR` biçimlendirmesi dile bağlandı. Sıralama (`localeCompare`) ve Türkçe büyük/küçük harf karşılaştırmaları değişmedi.
  - Çeviri: `locales/en/translation.json`, Türkçe dosyayla aynı anahtar sırası; İngilizce çoğullar `_one`/`_other`. Yasal metinler `docs/legal/en/*.md` kaynağından üretiliyor (Türkçe ile aynı dönüştürücü). Türkçe aydınlatma metnine "uygulama dili" eklendi (yeni veri).
  - Sunucu: migration 0072 (`push_tokens.locale` varsayılan `tr`, `set_push_token_locale`, `export_my_data` cihaz dili). Canlıya uygulandı, tipler üretildi. `push` fonksiyonu iki dilli şablonlarla yayımlandı (`scripts/gen-push-templates.mjs` artık iki dili üretiyor). Uygulama, bildirim kaydında ve dil değişince cihaz dilini gönderiyor.
  - Yapılan testler: İngilizce/Türkçe anahtar ve yer tutucu eşleşmesi, yasal metin notu (birim testi); dil seçimi, İngilizce çoğul, tarih biçimi (4 birim testi); İngilizce bütçe tutarı; push şablonlarının iki dilden üretildiği; `render.test.mjs` İngilizce bildirimler; pgTAP 55 (7 kontrol: varsayılan Türkçe, sahibin değiştirmesi, geçersiz dil, başkasının değiştirememesi, misafir engeli, yeniden kayıtta dilin korunması, veri indirmede dil); tüm pgTAP; `pnpm check` (mobil 288, web 5, ortak 42, tasarım 62). Canlıda `push_tokens.locale` sütunu okundu (mevcut kayıt `tr`).
  - Yapılmayan testler: telefonda İngilizce gezinme, taşan metinler, harita etiketleri (cihaz listesi G7, G8); İngilizce telefon bildirimi (B8). Çeviri bir anadil konuşuru tarafından gözden geçirilmedi.
- 2026-12-11 Testi az olan bölümlere testler (proje sahibi kararları: hepsi, öncelik sırasıyla; web sayfa testleri için `jsdom` + `@testing-library/react` eklensin).
  - Kapsam: web yönetim sitesi (8 test dosyası, 29 yeni test), yer fotoğrafları (6), paylaşım ve yorumlar (9), profil kaydetme ve gizlilik (5), takip ve engelleme (11), çevrimdışı harita indirme (8).
  - Testler sahte bir sunucuyla çalışıyor (`src/test/fakeSupabase.tsx`, iki uygulamada). Sunucu kuralları zaten pgTAP ile test ediliyor; bu testler düğmelerin doğru işlemi doğru bilgilerle gönderdiğini, onay sorularını, hata mesajlarını ve dosya temizliğini denetliyor.
  - Bulunan ve düzeltilen hata: çevrimdışı indirme iptal/hata durumunda yarım dosya bırakıyordu (`features/offline/packages.ts`).
  - Testlerin işe yaradığı denetlendi: Kodu bilerek bozdum (ret notu zorunluluğu, moderatör onay sorusu, "burada konakladım" zorunluluğu, engelleme, hatada avatar silme, eski indirme kodu); testler her birini yakaladı. Bozulan kod geri alındı.
  - Yapılan testler: `pnpm check` (mobil 327, web 34, ortak 42, tasarım 62).
  - Yapılmayan testler: Bu değişiklik telefonda denenmedi; yalnızca çevrimdışı indirmede davranış değişti (cihaz listesi Ç4). Testi hâlâ az olan yerler: harita ekranı, rota düzenleme ekranı, web sitesinde yer ekleme ve yer listesi sayfaları.
- 2026-12-11 Kalan bölümlere testler (proje sahibi isteği: "kalan yerlere de test yazalım").
  - Yeni test dosyaları: `apps/admin/src/pages/__tests__/places.test.tsx` (yer ekleme + yer listesi, 10 test), `features/routes/__tests__/routeEditSave.test.tsx` (7), `features/mapScreen/__tests__/mapTab.test.tsx` (7). Web sahte sunucusuna dosya yükleme/silme eklendi.
  - Harita ekranı testinde harita (WebView) ve ağır parçalar yerine basit yedekler kullanılıyor; testler ekranın parçaları doğru bağladığını denetliyor. Haritanın kendisi bu testlerle denenmiyor.
  - Testlerin işe yaradığı denetlendi: kodu bilerek bozdum (birleştirme adaylarında yerin kendisi, hata olunca fotoğraf silme, durak adı zorunluluğu, "yine de kaydet"in sürüm denetimini atlaması, harita içi betik hatasının "harita yüklenemedi" sayılmaması); testler her birini yakaladı. Bozulan kod geri alındı.
  - Yapılan testler: `pnpm check` (mobil 341, web 44, ortak 42, tasarım 62).
  - Yapılmayan testler: Uygulama kodu değişmediği için telefonda deneme gerekmiyor. Haritanın kendi davranışı (işaretler, kümeler, dokunma) yalnızca telefonda ve tarayıcı testinde denenebiliyor.
- 2026-12-11 Üç istek (proje sahibi: görüş mesafesi, kullanıcı adı değiştirme, yeniden onay).
  - Görüş mesafesi zaten yapılmış ve yayındaymış (Open-Meteo). Karar: ücretsiz sürümle devam. **Yayın öncesi:** Open-Meteo ücretsiz sürümü yalnızca ticari olmayan kullanım için; uygulama ticari olursa ücretli plan gerekir. Kullanım koşullarındaki kaynak listesinde Open-Meteo yok (hukukçu listesine).
  - Kullanıcı adı değiştirme zaten vardı (Profili düzenle, 10 günde bir). Eklenen: eski ad 30 gün korunuyor (migration 0073, canlıya uygulandı).
  - Yeniden onay ekranı eklendi (migration 0074, canlıya uygulandı, tipler üretildi). Karar: koşullar + yurt dışı aktarım yeniden kabul; aydınlatma metni yalnızca bilgi; kabul etmeyen uygulamaya giremez (çıkış / hesap silme / acil durum açık). Metin değişince ilgili `LEGAL_VERSIONS` alanı artırılır.
  - Yapılan testler: pgTAP 56 (10) + 57 (11), tüm pgTAP; 12 yeni mobil test (hesaplama, ekran, yönlendirme); kodu bilerek bozma denemesi yakalandı; `pnpm check` (mobil 353, web 44, ortak 42, tasarım 62).
  - Yapılmayan testler: telefonda yeniden onay ekranı (iki mevcut hesapla açılışta görünmeli), eski adla yeni hesap açma denemesi.
- 2026-12-12 Open-Meteo kaldırıldı (proje sahibi kararı); görüş mesafesi artık gösterilmiyor. Yayın öncesi Open-Meteo lisans notu geçersiz. SMS doğrulaması: proje sahibi vazgeçti, e-posta kalıyor.
  - Yapılan testler: `slim.test.mjs` canlı MET örneğiyle, `pnpm check` (mobil 352). Yapılmayan: telefonda hava ekranı.
- 2026-12-12 CAPTCHA: Turnstile + yalnızca kayıtta seçildi, plan açıklandı, ardından proje sahibi vazgeçti. Kod yazılmadı.
- 2026-12-12 Kod taraması + verimlilik incelemesi (proje sahibi onayı). Silinen: 5 metin, 2 tip. Davranış değişmedi; `pnpm check` geçti. Telefonda yavaş bir ekran görülürse ölçülerek ele alınacak.
- 2026-12-12 Erişilebilirlik: proje sahibi etiketleri kaldırmaktan vazgeçti; bunun yerine tüm sesli etiketler denetlendi (1 düzeltme, CHANGELOG). Yapılmayan: VoiceOver/TalkBack ile telefonda gezinme (cihaz listesi G2–G3).
