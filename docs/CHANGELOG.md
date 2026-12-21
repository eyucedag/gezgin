# Değişiklik Günlüğü

Biçim: [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/). Sürümler SemVer'e göre numaralandırılır.

## [Yayınlanmadı]

### Değişti
- **"Diğer doğa keşfi" kaldırıldı (proje sahibi kararı, migration 0097):** 36 kayıt ada göre dağıtıldı: 13 koy/körfez → "Plaj / koy", Defterdarburnu → "Manzara noktası", 4 tabiat parkı → "Milli park / tabiat parkı", 18 orman/koru/park → yeni "Orman / koru / park" (`forest_park`). Kayıt silinmedi; `other_nature` pasif kaldı (50 eski öneri ona bağlı). OSM içe aktarma betiği yeni gruplara göre güncellendi.

### Kaldırıldı
- **Su 'içilebilirlik' alanı:** Yer ekleme formundan, yer kartından ve katalogdan kaldırıldı (proje sahibi kararı). Migration 0078 yalnızca alan tanımını siler; hiçbir yerde bu değer kayıtlı değildi (0 kayıt, kontrol edildi), veri silinmedi.

### Düzeltildi
- Web yönetim sitesinde yer eklerken kategori ya da alt kategori değişince tüm işaretler siliniyordu; artık yeni seçime uyan işaretler korunur.
- Yer eklerken kaynak türü resmî olmayan bir türe (ör. Açık veri) değiştirilince üstte yapılan tüm işaretler siliniyordu; artık yalnızca resmî kaynak gerektiren değerler temizlenir.

### Eklendi
- Fotoğraf araması (proje sahibi isteğiyle; bisiklet rotası, zirve, şelale, göl türleri): zirvelerin hepsinde fotoğraf vardı; fotoğrafsız 22 yer (16 bisiklet yolu, 4 şelale, 2 göl) Wikimedia Commons'ta koordinat (150-1500 m) ve ad ile arandı. Yalnızca 2 fotoğraf yüklendi, ikisi de "bekleyen" ve "eşleşme emin değil" işaretli, yönetici fotoğraf kuyruğunda incelenir: Yalıköy-Çilingoz Yolu (Çilingoz sahili, CC BY-SA 4.0) ve Yaşam Vadisi Bisiklet Yolu (Beylikdüzü Yaşam Vadisi parkı, CC BY 3.0). Harem Sahili (konteyner limanı) ve Kâmil Abduş Gölü (poz veren kişi, renkleri değiştirilmiş) için bulunan 2 fotoğraf uygun görülmeyip kaldırıldı. Kalan 18 yer için açık lisanslı fotoğraf bulunamadı. Yükleyici betiğin yayındaki yerlere uyarlanmış kopyası oturum dizininde (depoya eklenmedi).
- Bahçeşehir Gölet Parkı ve Bahçeşehir Doğa Parkı teke indirildi (proje sahibi onayıyla): OpenStreetMap'te Doğa Parkı alanı gölü içine alıyor ve Wikimedia dosya adı "Bahçeşehir gölet park"; aynı yer. Ana kayıt Doğa Parkı oldu, adı "Bahçeşehir Doğa Parkı (Gölet Parkı)". Gölet kaydı silindi (1 yer + 1 başvuru), fotoğrafı Doğa Parkı'na taşındı (artık 2 fotoğraf). Doğrudan SQL, yönetici RPC'si yok, moderation_logs.actor_id boş; yedek oturum dizininde.
- Bahçeşehir Göleti, park olarak düzeltildi (proje sahibi: "göleti silelim, Bahçeşehir Gölet Parkı olarak parklara ekleyelim"): ayrı silip yeniden eklemek yerine aynı kayıt dönüştürüldü ki fotoğraf (Wikimedia, CC BY-SA 4.0) kaybolmasın. Ad "Bahçeşehir Gölet Parkı", alt tür "Göl" → "Diğer doğa keşfi" (parkların bulunduğu tür), açıklama güncellendi; yer + onaylı başvuru. Parkın adı proje sahibinin bilgisidir, OpenStreetMap'te doğrulanamadı. Doğrudan SQL, yönetici RPC'si yok, moderation_logs.actor_id boş; eski hâli oturum dizininde yedekli.
- Baraj gölleri silindi (proje sahibi isteğiyle): Alibey, Darlık, Elmalı-2, Ömerli ve Sazlıdere Baraj Gölü (5 yer + 5 başvuru, 1 fotoğraf satırı; fotoğraf dosyası günlük temizlikle kaldırılır). Büyükçekmece Gölü adında "baraj" geçmediği için kaldı. Doğrudan SQL, yönetici RPC'si yok, moderation_logs.actor_id boş; yedek oturum dizininde.
- Göl/şelale kaydı incelemesi (proje sahibi onayıyla): 16 yayında kaydın konumları OpenStreetMap göl sınırlarıyla karşılaştırıldı (göllerde hata yok; şelaleler tek nokta, doğrulanamadı). Divan Gölü silindi (1 yer + 1 başvuru, fotoğraf yok). "Durugöl" → "Terkos (Durusu) Gölü" olarak yeniden adlandırıldı (yer + onaylı başvuru; OSM alt adı Terkos Gölü, Vikipedi Durusu Gölü). Doğrudan SQL, yönetici RPC'si yok, moderation_logs.actor_id boş; yedek oturum dizininde.
- Dağ/zirve kayıtlarının incelemesi (proje sahibi onayıyla): 8 zirvenin konumları OpenStreetMap ile karşılaştırıldı, hata yok. Sıradan küçük tepe olan 4 kayıt silindi (Hisar Tepesi-Çatalca, Küçükalemdağı Tepe, Mağara Tepesi, Zirve Tepesi; 4 yer + 4 başvuru, fotoğraf yok; doğrudan SQL, yönetici RPC'si yok, moderation_logs.actor_id boş; yedek oturum dizininde). Alem Dağı, Aydos Dağı, Çamlıca Tepesi ve Kayış Dağı kaldı.
- Bisiklet yolu pinleri, kalan 14 yol: proje sahibi "rota ucunu sen seç" dedi, pinler rotanın bir ucuna (en batı; Beykoz için Çubuklu'ya yakın uç) taşındı, ardından proje sahibi "son yaptığını geri al" dedi ve 14 yer + 14 onaylı başvuru yedekten ilk konumlarına döndürüldü (doğrudan SQL, yönetici RPC'si yok, moderation_logs.actor_id boş). Bu 14 yolun pini artık bir önceki durumdadır (rotadan 98 m içine taşınmış ama "başa" alınmamış).
- Bisiklet yolu pinleri "yolun başına" (proje sahibi isteğiyle): başı belli olan 7 yol taşındı (Bakırköy İskelesi-Yenikapı, Bebek-Aşiyan, Maltepe-Pendik, Çatalca-Yenikapı, Çerkezköy-Çatalca, Kalamış-Fenerbahçe, Yeşil Vadi); başlangıç, adın ilk yerine (Bakırköy İskelesi, Bebek, Maltepe İskelesi, Çatalca, Çerkezköy, Kalamış Parkı, Vadistanbul) en yakın rota ucu seçilerek bulundu (OSM üye sırası güvenilir değildi). Yer + öneri kaydı 7 + 7, önceki konumlar oturum dizininde yedekli. Başı belirsiz kalan 14 yol (adında yön yok ya da başlangıç doğrulanamadı) olduğu gibi bırakıldı. Doğrudan SQL, haritada gözle doğrulanmadı.
- Bisiklet yollarının konum kontrolü (proje sahibi isteğiyle): 21 yayında yolun pini OpenStreetMap rota çizgisiyle karşılaştırıldı; 17'sinde pin rotadan 98 m - 3,2 km kayıktı (rota ortası). Proje sahibi onayıyla her pin rotanın şimdiki noktaya en yakın noktasına taşındı (yer + onaylı öneri kaydı, 17 + 17; eski konumlar oturum dizininde yedekli). Doğrudan SQL, moderation_logs yazılmadı. Denizde görünen 3 pin (Caddebostan, Kalamış, Mimarsinan) karaya alındı; Çatalca-Yenikapı pini Avcılar'dan Başakşehir'e geçti. Uzun rotalarda (41 ve 50 km) tek pin rotanın tamamını göstermez. Haritada gözle doğrulanmadı.
- Karar (proje sahibi): bekleyen 61 elektrikli araç şarj noktası kaydı silinmez, inceleme kuyruğunda kalır.
- Onay bekleyen toplu kayıtların incelemesi (proje sahibi onayıyla; 414 → 398 aktif kayıt; yedek oturum dizininde): 16 kayıt silindi (12 fotoğraf satırı dahil): 5 sahne (Baba Sahne, Tekel, Reşat Nuri, Yahya Kemal Beyatlı Gösteri Merkezi, Cemil Topuzlu Açık Hava Tiyatrosu), Mevlana Bazaar, değeri belirsiz 3 kayıt (Tasarım Parkı, Kartal Cemevi, Shell akaryakıt), modern 4 kütüphane (Beyazıt Devlet, İBB Atatürk, İBB Taş Mektep, Rami; tarihî kütüphaneler kaldı), mükerrer 3 (Osmanlı Bankası Müzesi → SALT Galata kaldı; Sinan Paşa Türbesi → Koca Sinan Paşa Külliyesi kaldı; Yahya Efendi Çeşmesi → Hamidiye Çeşmesi kaldı). 3 genel ad netleştirildi: Büyükada Saat Kulesi, Büyük Hamam (Kasımpaşa), Yeni Hamam (Kasımpaşa). Doğrudan SQL (yönetici RPC'si yok). Dokunulmayanlar: 61 şarj noktası (karar bekliyor), Süreyya Operası, 6 anıt mezar, Yahya Kemal Museum (Kara Mustafa Paşa Külliyesi'nin parçası olduğuna dair kanıt yok).
- Karar (proje sahibi): 9 tarihî çeşme "Su" türünde kalır (OSM'de su noktası olarak etiketli; çalışıp çalışmadığını gezginler yer durumu oylamasıyla bildirir). Kültürel alana taşınmadı; veri değişmedi.
- Onaylı yerlerin incelemesi, ikinci tur (proje sahibi onayıyla kalıcı silindi, 33 yer + 33 öneri kaydı + 29 fotoğraf satırı; yedek oturum dizininde): 22 mahalle parkı/millet bahçesi (Gülhane, Emirgan, Gezi kaldı), 3 sahne (Cemal Reşit Rey, Haldun Taner, Muhsin Ertuğrul), 5 işlevi belirsiz yer (Sinematek, Kandilli İskelesi, Aziziye Hamamı, 2 şarj noktası), İncekum Macerapark ve 2 mükerrer (Falih Rıfkı Atay'ın fotoğrafsız kaydı, Kirazlıbent Mesire Yeri). Doğrudan SQL ile (yönetici RPC'si yok), moderation_logs'a actor boş. Fotoğraf dosyaları günlük storage-cleanup ile temizlenir. Sultan Hostel çifti SİLİNMEDİ: OpenStreetMap'te farklı adlar ve farklı noktalar ("Sultan Hostel" Akbıyık Cd. / "Hostel Sultan Ahmet"), aynı işletme olduğuna dair kanıt yok. İstanbul Kelebek Çiftliği kaldı (sorulmadı). Tarihî çeşmelerin türü için karar bekleniyor.
- Onaylı yerlerin incelemesi (proje sahibi isteğiyle): 295 yayında yerden gezgine uygun olmayan 6 mahalle tepesi (Çemberlitaş, Edirnekapı, Fatih, Kocamustafapaşa, Süleymaniye, Yavuz Selim; OpenStreetMap "orman + tepe") proje sahibi onayıyla kalıcı silindi (6 yer + 6 öneri kaydı, fotoğraf yok; yedek oturum dizininde). Doğrudan SQL ile yapıldı (yönetici RPC'si kullanılmadı); moderation_logs'a actor boş olarak yazıldı. İşlevi belirsiz yerler (özel işletmeler, mahalle parkları, sahneler, şarj noktaları, olası mükerrerler) için proje sahibinin kararı bekleniyor.
- Onaylananlar sayfasında "Seçilenleri kalıcı sil" (proje sahibi isteğiyle): yeni admin_delete_places RPC (migration 0096, uzak veritabanına uygulandı; yalnızca fonksiyon eklendi, veri silinmedi). Yalnızca toplu yükleme kaynaklı onaylı yerleri siler: yer + ürettiği öneri kayıtları + fotoğraf satırları gider (dosyalar günlük storage-cleanup ile temizlenir), yönetim kaydı (moderation_logs, ad dahil) yazılır. Kaydedilmiş, ziyaret edilmiş, yorumlanmış, rotada veya mesajda kullanılmış, kullanıcıdan gelen ya da başka bir yerin birleştiği yerler ATLANIR ve sayısı bildirilir ("Haritadan kaldır" kullanılır). Tek seferde en çok 200. pgTAP 67 (12 sınama) + 2 admin testi.
- Web yönetim sitesi, "Onaylananlar" sayfası: çoklu seçim eklendi (Toplu yükleme sayfasındaki gibi onay kutuları + "Tümünü seç"). Seçilenler "Seçilenleri haritadan kaldır" ile tek onayla haritadan kaldırılır (yer arşivlenir, silinmez; tek tek "Haritadan kaldır" ile aynı admin_archive_place çağrısı, yönetim kaydı tutulur). Yeri kalmamış kayıtlar seçilemez. Hata veren kayıtlar seçili kalır ve sayı bildirilir. 2 yeni test.
- Kamp yapmaya uygun yerler araştırması, yeniden deneme (zamanlanmış tek seferlik; Nominatim "mesire alanı", "piknik alanı", "mesire yeri"): 11 sonuç, 9'u otobüs durağı, 1'i yol kenarı dinlenme noktası (Elmalıdere kaydına 1,8 km), 1'i Sancaktepe'de yalnızca "Mesire Alanı" adlı, etiketsiz orman poligonu (way 1521864423; bilgi yetersiz, eklenmedi). Yeni kayıt eklenmedi. Overpass bu turda denenmedi.
- İstanbul'da "kamp yapmaya uygun yerler" araştırması (proje sahibi isteğiyle; kapsam: resmî kamp alanları + doğa alanları, İstanbul): doğa alanları (tabiat parkı, kent ormanı, orman, koy, göl; yaklaşık 100 yayında kayıt) veritabanında zaten var, yeni kayıt eklenmedi. Overpass (2 ayna) yanıt vermedi; Nominatim "mesire alanı" ve "piknik alanı" aramalarında hata verdi, "tabiat parkı" araması yalnızca otobüs durakları döndürdü, kural 11 gereği durduruldu. Hangi alanda kamp yasal olarak serbest bilgisi veritabanında tutulmuyor.
- İstanbul kamp aramasının üçüncü turu (proje sahibi isteğiyle; Nominatim ızgara taraması, 44 benzersiz sonuç, ilçe sınırı ve 150 m yakınlık süzgeci): yeni adlı alan bulunamadı, kayıt eklenmedi. Tek kalan sonuç adsız "Picnic" noktası (Sarıyer) bilerek eklenmedi. Nominatim art arda hata verdiği için "kamp" ve "piknik" turları ile doğu hücreleri taranamadı (kural 11, durduruldu).
- İstanbul'da ek kamp araması (proje sahibi isteğiyle; Nominatim ad aramaları, ilçe sınırı süzgeciyle): 2 yeni adlı alan bekleyen kayıt olarak eklendi: Elmalıdere Kamp & Piknik Alanı (Çatalca) ve Sera Kamping (Beykoz; OSM'de yalnızca ad ve etiket var, bilgi zayıf). Eklenmeyenler: adsız OSM noktaları, Kırklareli (Kıyıköy) ve Kocaeli sınırındaki alanlar, Pendik Kızılay Gençlik Kampı (eğitim kurumu).
- Yeni kamp alanı taraması (proje sahibi onayıyla: İstanbul, OpenStreetMap, inceleme kuyruğu): Nominatim ile kamp ve karavan alanları tarandı (Overpass ve Photon bu oturumda erişilemedi); adı olan alanların neredeyse hepsi zaten kayıtlıydı. Eksik tek adlı alan eklendi: Pera Camping (Beykoz, karavan alanı, bekliyor). Adsız OSM noktaları eklenmedi. Tarama Nominatim sonuç sınırına (50) bağlı olduğundan tam kapsam garantisi yoktur.
- ARTER bekleyen toplu kaydı silindi (proje sahibi onayıyla; yedekli); onaylı ARTER yeri arşivli kalır.
- Kopya bekleyen toplu kayıtlar silindi (proje sahibi onayıyla; yedekli): İstanbul Arkeoloji Müzesi (yayındaki Müzeleri ile aynı kompleks) ve Sahil Kamp İstanbul (yayındaki yerle aynı konum). Açık: ARTER bekleyen kaydı (yer bugün arşivlendi) ve Sultan Hostel / Sultan Hostel Guesthouse çifti için proje sahibinin kararı bekleniyor. Fotoğraf dosyaları günlük temizlikle kalkar.
- Topkapı Sarayı çift kaydı (proje sahibi onayıyla): giriş pini (`ef07015f`) 2026-12-16 tarihli bir birleştirmeyle orta pine (`9908f3e7`) bağlıydı; yön tersine çevrildi: giriş pini yeniden yayında, orta pin ona birleştirildi (merged). Doğrudan veritabanı güncellemesi (birleştirme RPC'si yönetici kimliği gerektirir); moderation_logs'a actor'suz kayıt yazıldı, fotoğraflar kendi kayıtlarında kaldı. Haritada gözle doğrulanmadı.
- Kağıthan kaydı silindi (proje sahibi talimatıyla; yedekli). Fotoğraf dosyası günlük temizlikle kalkar.
- Şehzade Camii yerinin konumu (proje sahibi onayıyla) kervansarayın üstünden caminin merkezine taşındı: 41.014065, 28.958088 → 41.013794, 28.957175 (Wikidata Q644677, yaklaşık 83 m). Yer ve ilgili kayıt birlikte güncellendi; doğrudan veritabanı güncellemesi (konumu düzenleyen bir yönetici RPC'si yok), moderation_logs kaydı yazılmadı. Haritada gözle doğrulanmadı.
- Cami incelemesi (proje sahibi onayıyla): 12 aktif cami/külliye kaydından 3 silindi (Şemsi Paşa Külliyesi Halk Kütüphanesi, Akbıyık Cami, Hacı İsa Camii Çeşmesi; yedekli). Kalan 9 kayıt belgeli tarihi yapı. Onaylı Şehzade Camii yeri (OSM kaynağı yanındaki kervansaray) beklemede, karar bekliyor. Fotoğraf dosyaları günlük temizlikle kalkar.
- Silinen yerlerin fotoğraf dosyaları depodan silindi (proje sahibi onayıyla): migration 0095 `orphan_place_photos` (kayıtsız ve 1 günden eski `place-photos` dosyaları) + `storage-cleanup` fonksiyonuna eklendi ve yeniden yayınlandı; günlük iş bundan sonra bunu kendiliğinden yapar. Elle iki kez tetiklendi: 1000 + 395 = 1395 dosya silindi; depoda 998 dosya kaldı, hepsi bir kayda bağlı (499 fotoğrafın ana + küçük dosyası), kayıtsız dosya 0. Test 66 eklendi (tam pgTAP takımı geçti). Silinen dosyalar geri gelmez.
- Kalan "0" kayıtlar (proje sahibi onayıyla): Kağıthan, Sazlıdere Köprüsü, Nakşıdil Çeşmesi ve Yenikapı Mevlevihanesi'nden "0" kaldırıldı (konumlar Wikidata ve harita adresiyle doğrulandı; Mevlevihane için yalnızca cadde adı kanıtı var); doğrulanamayan TAVŞAN ADASI silindi (yedekli). Fotoğraf içerikleri (Kağıthan, Mevlevihane, Pertevniyal) görülemedi. Aktif toplu liste 438; "0"lı tek kayıt kaldı: İzci Kamp Alanı (kamp incelemesinde).
- Başında "0" olan 9 aktif toplu kaydın konum ve fotoğraf incelemesi (proje sahibi onayıyla uygulandı): Sineperver ve Pertevniyal çeşmesinden "0" kaldırıldı (2); Nakşıdil (Mavi Cami fotoğrafı) ve Tavşan Adası (Prens Adaları fotoğrafı) fotoğrafları kaldırıldı (2); Üsküdar-Hidiv Kasrı bisiklet rotası silindi (1). Depodaki dosyalar yetim kaldı. Kalan "0" kayıtlar: Nakşıdil, Yenikapı Mevlevihanesi (konum şüpheli), Tavşan Adası, Sazlıdere Köprüsü, Kağıthan; İzci Kamp Alanı kamp incelemesinde.
- Doğa ve Keşif kategorisinde kalan 27 toplu yükleme önerisi (3 milli park, 13 koy/körfez, 6 şehir içi tepe, 5 orman/park) proje sahibinin talimatıyla onaylandı; yöntem öncekiyle aynı (`admin_review_submission`, sahibinin yönetici hesabı adına, onay notu "Toplu onay (Claude, proje sahibinin talimatıyla)"). Doğa ve Keşif içinde onay bekleyen yalnızca "0" işaretli 1 kayıt ve düzeltme bekleyen 1 plaj kaldı.
- Önceki incelemede sahibine sorulan milli park (5) ve diğer doğa (24) kayıtları değerlendirildi; proje sahibi onayıyla 2 "Yaban Hayatı Geliştirme Sahası" sınır kaydı silindi, 27 kayıt kaldı. Yedek: oturum geçici klasöründe.
- Yönetim sitesi: "Fotoğrafı kaldır" düğmesi artık onaylanmış toplu yükleme kayıtlarında da var (yalnızca gönderen kişisi olmayan kayıtlar). Yer ve kayıt kalır, yalnızca fotoğraf satırları silinir (depolama dosyaları kalır). Yeni migration 0094 uzak veritabanına uygulandı; pgTAP (tam takım) ve yönetim sitesi testi geçti. Gerçek sitede denenmedi.
- Önceki incelemede sahibine sorulan 19 kültürel alan kaydı OSM etiketlerine bakılarak değerlendirildi; proje sahibi onayıyla 7 tanesi silindi (kişisel iletişim bilgisi içeren kayıt, özel yalı, tekrarlar, kazı alanı ve diğer gezgine yönelik olmayanlar), 12 kayıt kaldı. Yedek: oturum geçici klasöründe.
- "Doğa ve Keşif" kategorisindeki 122 toplu yükleme önerisi proje sahibinin talimatıyla onaylandı (bisiklet, zirve, şelale, göl, manzara, milli park, plaj, diğer doğa); haritada yer oldu. Onay, mevcut `admin_review_submission` RPC çağrılarak ve sahibinin yönetici hesabı adına yapıldı; onay notu "Toplu onay (Claude, proje sahibinin talimatıyla)". Dışarıda kalanlar: karar bekleyen 29 kayıt, "0" işaretli 1 kayıt, düzeltme bekleyen 1 plaj.
- Önceki incelemelerde sahibine sorulan 86 müze ve tarihi yapı kaydı OSM etiketlerine bakılarak değerlendirildi; proje sahibi onayıyla 26 tanesi silindi (İstanbul Surları kopyaları, tekrarlar, halka açık olmayan yapılar, tek mezarlar), 60 kayıt kaldı. Yedek: oturum geçici klasöründe.
- Önceki incelemelerde sahibine sorulan 63 kayıt (arkeolojik alan, zirve, göl, plaj, küçük türler) OSM etiketlerine bakılarak değerlendirildi; proje sahibi onayıyla 34 tanesi silindi (17 arkeolojik, 5 zirve, 9 göl, 2 plaj, 1 manzara noktası), 29 kayıt kaldı. Yedek: oturum geçici klasöründe.
- Toplu yüklemeden gelen 33 küçük tür önerisi (manzara noktası, tuvalet, şelale, yerel pazar, akaryakıt, duş) incelendi; proje sahibi onayıyla 3 tanesi silindi (idari birim, tekrar eden seyir noktası, adsız "Şelale"). 7 kayıt sahibine soruldu, 23 kayıt kaldı. Yedek: oturum geçici klasöründe.
- Toplu yüklemeden gelen 26 plaj önerisi incelendi; proje sahibi onayıyla 1 tanesi silindi ("Yeniköy Sahili Köpek Çiftliği Önü"). 9 kayıt sahibine soruldu, 16 kayıt kaldı. Yedek: oturum geçici klasöründe.
- Toplu yüklemeden gelen 42 göl önerisi incelendi; proje sahibi onayıyla 21 tanesi silindi (17 verisiz küçük gölet, sarnıç, 2 süs havuzu, özel sitedeki gölet). 13 kayıt sahibine soruldu, 8 kayıt kaldı. Yedek: oturum geçici klasöründe.
- Toplu yüklemeden gelen 44 zirve önerisi incelendi; proje sahibi onayıyla 31 tanesi silindi (2 tekrar, 29 verisiz sıradan tepe). 9 kayıt sahibine soruldu, 4 kayıt kaldı. Yedek: oturum geçici klasöründe.
- Toplu yüklemeden gelen 48 arkeolojik alan önerisi incelendi; proje sahibi onayıyla 9 tanesi silindi (tekrar eden Yedikule kayıtları, çok genel adlılar, arkeolojik olmayan bir sanayi yapısı). 25 kayıt sahibine soruldu, 14 kayıt kaldı. Yedek: oturum geçici klasöründe.
- Toplu yüklemeden onay bekleyen 16 kültürel alan kaydı silindi (4 mükerrer: Ulus Parki, Merzifonlu Kara Mustafa Paşa Medresesi, Ihlamur Kasırları, Bathonea Arkeolojik Kazı Alanı; adı yer tarif etmeyenler, kurum ve özel ev; ölçüt: gezginin işine yarar; proje sahibinin talimatıyla; yedek oturum geçici klasöründe, 7 fotoğraf satırı dahil; depolama dosyaları yetim kaldı). 19 kayıt karar bekliyor.
- Toplu yüklemeden onay bekleyen 46 müze ve tarihi yapı kaydı silindi (müze 7: kütüphane, vakıf, kültür merkezi, özel ev; tarihi yapı 39: anlamsız adlılar, verisiz küçük çeşme ve kabirler, tümülüsler; ölçüt: gezginin işine yarar; proje sahibinin talimatıyla; yedek oturum geçici klasöründe, 22 fotoğraf satırı dahil; depolama dosyaları yetim kaldı). 86 kayıt karar bekliyor.
- Toplu yüklemeden onay bekleyen 37 doğa ve su kaydı daha silindi (17 küçük park/koru/mesire alanı, 20 sıradan çeşme; ölçüt: gezginin işine yarar; proje sahibinin talimatıyla; yedek oturum geçici klasöründe, 7 fotoğraf satırı dahil; depolama dosyaları yetim kaldı). Koylar, körfezler, şehir tepeleri, 5 orman/park ve milli parktaki 5 kayıt kaldı.
- Toplu yüklemeden onay bekleyen 67 doğa ve su kaydı silindi (milli park 3, diğer doğa 35, su 29: bağışçı adlı "Hayratı" çeşmeler, küçük pınar ve burun noktaları, hatıra ormanları, mükerrerler; ölçüt: gezginin işine yarar; proje sahibinin talimatıyla; yedek oturum geçici klasöründe; fotoğraf yoktu). 66 kayıt (koylar, tepeler, küçük parklar, sıradan çeşmeler) karar bekliyor.
- Toplu yüklemeden onay bekleyen 9 bisiklet kaydı daha silindi (6 park içi yol, 3 adsız "Sahil Bisiklet Yolu"; proje sahibinin talimatıyla; yedek oturum geçici klasöründe, 4 fotoğraf satırı dahil; depolama dosyaları yetim kaldı). Bisiklette 23 güzergâh kaldı.
- Toplu yüklemeden onay bekleyen 29 şehir içi cadde bisiklet şeridi kaydı silindi (ölçüt: gezginin işine yarar; proje sahibinin talimatıyla; yedek oturum geçici klasöründe, 11 fotoğraf satırı dahil; depolama dosyaları yetim kaldı). Park içi yollar ve adsız "Sahil Bisiklet Yolu" (9) karar bekliyor.
- Toplu yüklemeden onay bekleyen "ZES - ICA Fenertepe Dinlenme Tesisi" kayıtlarından biri silindi (330 m arayla iki kayıt vardı; proje sahibinin talimatıyla; yedek oturum geçici klasöründe; fotoğraf yoktu).
- Toplu yüklemeden onay bekleyen 2 şarj kaydı silindi (Tekerlekli Sandalye Şarj istasyonu: araç şarjı değil; Sharz - Selimpaşa Energy: SHARZ Selimpaşa Petrol ile 17 m mükerrer; proje sahibinin talimatıyla; yedek oturum geçici klasöründe; fotoğraf yoktu). ZES - ICA Fenertepe çifti kaldı (330 m arayla, iki ayrı OSM düğümü).
- Toplu yüklemeden onay bekleyen "Hostel Bahane" kaydı silindi (rezervasyon sitesinde işletme belgesi yok notu; proje sahibinin talimatıyla; yedek oturum geçici klasöründe; depolama dosyaları yetim kaldı).
- Toplu yüklemeden onay bekleyen konaklama kayıtlarından otel silindi (Bern Hotel; hostel, pansiyon ve konuk evleri kaldı; proje sahibinin talimatıyla; yedek oturum geçici klasöründe; depolama dosyaları yetim kaldı).
- Konumu Wikidata ile doğrulanan 4 toplu yükleme kaydının başındaki "0" işareti kaldırıldı (Tarihi Hacı Kadın Hamamı, Sinan Paşa Türbesi, Sultan Abdülaziz Av Köşkü, Yalı Köşkü). Belirsiz 7 kayıtta "0" duruyor.
- Toplu yüklemeden onay bekleyen 4 dinî kayıt daha silindi (Surp Leon, Surp Vartanans, Aziz Meryem, Meryem Ana Rum Manastırı; proje sahibinin talimatıyla; yedek oturum geçici klasöründe, 4 fotoğraf satırı dahil; depolama dosyaları yetim kaldı).
- Toplu yüklemeden onay bekleyen tüm cami/mescit/kilise/katedral kayıtları silindi (294 kayıt; adında camii, cami, mescit, kilise, katedral geçenler; proje sahibinin talimatıyla; yedek oturum geçici klasöründe, 283 fotoğraf satırı dahil; depolama dosyaları yetim kaldı).
- Toplu yüklemeden 9 ticari kayıt silindi: 7 siteye/otele ait plaj kaydı (Altınorak, Selimpaşa Başkent, Semizkum Başkent-4, Uyumkent, Yeniköy Sahili Otel Önü, West İstanbul Marina, Aya Nikola Halk Plajı) ve 2 özel oyuncak müzesi (proje sahibinin talimatıyla; yedek oturum geçici klasöründe). Şarj istasyonları, konaklama ve kamp alanları için karar bekliyor.
- Toplu yüklemeden "0" işaretli ve onay bekleyen 7 cami/mescit/kilise silindi (Canfeda Hatun, Cankurtaran Mescidi, Hamid-i Evvel, Şah Sultan, Şehsuvar Bey, Santa Maria Draperis, Surp Harutyun; proje sahibinin talimatıyla; yedek oturum geçici klasöründe). Reddedilmiş kayıtlara dokunulmadı.
- Toplu yüklemeden Kültür ve Yerel Yaşam kategorisinde 58 önemsiz kayıt daha silindi (küçük sokak çeşmeleri, kütüphaneler, küçük heykel/anıtlar, kurum ofisi ve ticari galeriler, mükerrer sur kayıtları; proje sahibi onayıyla; yedek oturum geçici klasöründe, 48 fotoğraf satırı dahil; depolama dosyaları yetim kaldı). Not: web_views verisi eksik olabilir (ör. Sultanahmet Camii 0), silme adlara göre yapıldı.
- Toplu yüklemeden Kültür kategorisinde "0" işaretli 7 kayıt silindi (Atatürk Havalimanı, Fatih Sultan Mehmet Anıtı, Hacı Beşir Ağa Çeşmesi x2, II. Abdülhamit Çeşmesi, Rainbow stairs x2; proje sahibi onayıyla; yedek oturum geçici klasöründe).
- Toplu yüklemeden Kültür ve Yerel Yaşam kategorisinde popülerlik verisi olmayan 109 gereksiz kayıt silindi (Atatürk anıt/büstleri, küçük heykeller, uçak sergileri, özel galeriler, tanımsız ve mükerrer kayıtlar; proje sahibi onayıyla; yedek oturum geçici klasöründe, 29 fotoğraf satırı dahil; depolama dosyaları yetim kaldı).
- Toplu yüklemeden 4 kayıt silindi: Emin Baba Tekkesi, Canfeda Tekkesi Haziresi, Esekapı Medresesi, "0" işaretli Sultan 1. Abdülhamit Medresesi (verisi olmayan; proje sahibi onayıyla; yedek oturum geçici klasöründe).
- Toplu yüklemeden "0" işaretli 3 cami silindi (Aşçıbaşı Camii [okunması 0 olan], Fatma Hatun Camii x2; proje sahibi onayıyla; yedek oturum geçici klasöründe). "0" işaretli kiliseler kaldı.
- Toplu yüklemeden "0" işaretli 4 türbe silindi (Şehzadeler, Merkez Efendi, Şeyh Ahmet Buhara, Muhammed El-Ensari; okunma 9.000 altı; proje sahibi onayıyla; yedek oturum geçici klasöründe). Toplu listede 18 türbe kaldı.
- Toplu yüklemeden 30 türbe daha silindi (Wikipedia okunması 9.000 altı; "0" işaretliler hariç; en popüler 17 türbe kaldı; proje sahibi onayıyla; yedek oturum geçici klasöründe, 27 fotoğraf satırı dahil; depolama dosyaları yetim kaldı).
- Toplu yüklemeden 2 kayıt silindi: Padişah Mahfili - Yeni Cami (Yeni Cami'nin bir bölümü) ve Ahmet Fâkih Hz. Türbesi (proje sahibi onayıyla; yedek oturum geçici klasöründe).
- Toplu yüklemeden 5 kilise kaydı silindi: 1 mükerrer (Fransız Katolik Kilisesi) + verisi olmayan 4 köy kilisesi (proje sahibi onayıyla; yedek oturum geçici klasöründe; depolama dosyaları yetim kaldı).
- Toplu yüklemeden 12 küçük yerel türbe (baba/dede) silindi (proje sahibi onayıyla; yedek oturum geçici klasöründe, 8 fotoğraf satırı dahil; depolama dosyaları yetim kaldı).
- Toplu yüklemeden 76 küçük mahalle camisi/mescidi silindi (Wikidata adı ve Wikipedia okunması yok; "0" işaretliler, kilise ve türbeler hariç; proje sahibi onayıyla). Yedek: oturum geçici klasöründe (kayıt + fotoğraf satırları). Fotoğraf depolama dosyaları yetim kaldı (temizlik işi yok).
- Konum incelemesi 2. tur: Wikidata İstanbul dökümü (35 bin öğe, `scripts/wikidata-istanbul-dump.mjs`) ile ad eşleşmesi + konum farkı; bakılacak 17 kaydın adının başına "0 " eklendi (geri alınabilir, yalnızca ad). Commons ile karşılaştırma Wikimedia sınırı (429) yüzünden yapılamadı. İşaret biçimi tek tip: boşluksuz "0Ad" (eski işaretlerle aynı).
- Konum incelemesi: ilçe sınırı, ad-konum, yığılma ve yakın mükerrer kontrolleri + OSM konumu ile Wikidata konumunun karşılaştırması (`scripts/check-wikidata-coords.mjs`, 677 kayıt). Kesin hatalı konum bulunmadı; birkaç şüpheli kayıt harita üzerinde elle bakılmalı (Fatih Mescidi, Firuz Ağa Camii, Mesih Mehmet Paşa Camii). Veri değiştirilmedi.
- Popülerlik verisi genişletildi: OSM wikidata etiketi olmayan yerler için yakındaki Wikidata öğesi (ad tam eşleşmesi) aranıp okunma sayısı eklendi (`scripts/place-popularity-near.mjs`; 16 yer, el ile elenmiş). Eşleşme yanlışları (semt/başka yapı) bilerek yazılmadı.
- Toplu yükleme listesi: "İnternet popülerliği" süzgeci (tümü / Vikipedi okunması olanlar / yalnızca OSM etiketi olanlar / hiç verisi olmayanlar).
- Yönetim sitesi, Toplu yükleme listesi: "İnternet popülerliği" sütunu (tıklayınca en çok okunandan başlar). Veri yalnızca açık kaynaklardan: Vikipedi (tr+en) son 12 ay okunma sayısı + OpenStreetMap etiket sayısı; Google kullanılmaz. Sütunlar `place_submissions.web_views` / `osm_signals` (migration 92), `scripts/place-popularity.mjs` ile doldurulur. 1.716 kaydın 485inde okunma sayısı, 888inde etiket var. Not: okunma sayısı OSM etiketinin işaret ettiği Vikipedi maddesine aittir; yer ile aynı adlı kişi maddesi olabilir (ör. türbe yerine sultan maddesi).
- Yönetim sitesi, Yerler sayfası: "Sıralama" seçimi (En popüler = ağırlıklı puan ortalaması, En çok ziyaret edilen, En çok yorumlanan). Arama kutusu boş olabilir, ilk 50 yer gelir. Yeni RPC `admin_rank_places` (migration 91, yalnızca okuma, yönetici). Test: pgTAP 65 + places.test.tsx. Mobil uygulamada sıralama yok (proje sahibi yalnızca yönetim sitesini seçti).
- Yönetim sitesi: Toplu yükleme kaydının ayrıntı sayfasında "Fotoğrafı kaldır" düğmesi (gönderensiz, açık kayıtlar; kayıt kalır). Yeni `admin_remove_submission_photos` (migration 90; fotoğraf satırları silinir, depolama dosyaları kalır). pgTAP 64 + admin testi. Yalnızca web.
- Yönetim sitesi: "Toplu yükleme" listesinde kutucukla çoklu seçim, "Tümünü seç" ve "Seçilenleri reddet" (onay penceresiyle; mevcut reddet işlevini kullanır, geri alınabilir). Yalnızca web; EAS yayını gerekmez.
- Fotoğraf arama betikleri: `LOOSE_LIC=1` (Public domain + FAL), `commons-osm-tags.mjs` (OSM wikimedia_commons/wikidata etiketleri), `commons-wikidata.mjs` (yakındaki Wikidata görselleri), geniş yarıçap (`GS_RADIUS=2000`, doğal alanlar). Excel adaylarından ve yeniden taramadan toplam ~35 fotoğraf eklendi; yanlış eşleşmeler hemen silindi.
- Yer fotoğrafı atfı: Wikimedia Commons fotoğraflarının galeri altyazısında "Kaynak: Wikimedia Commons" bağlantısı (yeni `place_photos.source_url`, migration 88; 892 mevcut fotoğraf dolduruldu, 143 tanesi dosya kaydı kayıp/uyuşmadığı için boş). Kullanım Koşulları 8. bölüme Commons atfı eklendi (tr + en, `LEGAL_VERSIONS.terms` → 2026-12-15-draft; kullanıcıya yeniden onay çıkar). Yükleme betiği artık kaynak adresini yazar; `LOOSE_LIC=1` kamu malı/FAL kabul eder. Mobil: Claude gönderen adı da bu yayında.
- Yönetim sitesi: "Düzeltme bekleyen" ve "Toplu düzeltme" listelerinde, ayrıca kayıt ayrıntısında düzeltmeyi isteyen yöneticinin kullanıcı adı artık görünüyor.
- Yönetim sitesi başvuru listelerinin üstüne filtreler: ada göre arama, fotoğraf durumu (tümü / fotoğraflı / fotoğrafsız / kesin değil) ve tür (yalnızca web).
- Koordinatla eşleşen (kesin olmayan) fotoğraflar işaretlendi: `place_photos.match_unsure` alanı; yönetici listesinde 📷❓, detayda uyarı. Wikidata/Commons etiketiyle bulunanlar işaretsiz (yalnızca web + veritabanı).
- Yönetim sitesinde başvurular ayrıldı: "Kullanıcı başvuruları" (kişilerin gönderdikleri) ve "Toplu yükleme" (Claude/OSM aktarımı, gönderen yok). "Düzeltme bekleyen" ve "Toplu düzeltme" da ayrıldı; Onaylananlar ikisini birlikte gösterir (yalnızca web).
- Yönetim sitesi menüsüne "Yenile" düğmesi: önbelleği temizleyip sayfayı yeniden yükler (yalnızca web, EAS yayını yok).
- Öneri listelerinin üstünde fotoğraflı / fotoğrafsız yer sayısı gösterilir.
- Öneri listelerinde fotoğraf simgesi ayrı sütunda; başlığa (📷) tıklayınca fotoğraflılar üstte/altta sıralanır.
- OSM dönüştürücü artık öğrenci yurtlarını (adı "yurdu/yurt" geçen konaklama) almıyor; bekleyen 13 yurt kaydı silindi.
- Yer fotoğrafları için proje becerisi (`.claude/skills/place-photos`) + betikler: `commons-photos.mjs` (indir), `photo_candidates.py`, `upload_commons_photos.py` (yükle).
- Onaylananlarda durumun yanında onaylayan yöneticinin adı gösterilir (liste + ayrıntı).
- Öneri listelerinde sütun başlıklarına tıklayınca sıralama (A→Z / Z→A, Türkçe harf sırası): ad, alt kategori, gönderen, tarih, durum.
- Onaylananlar listesinde sağda **Düzenle** ve **Sil** (haritadan kaldır/arşiv) sütunu eklendi.
- Yönetim sitesi: onaylanan öneriler de düzenlenebilir (yayındaki yer + kayıt birlikte güncellenir, `admin_update_approved_submission`, migration 86, test 63) ve "Haritadan kaldır" ile arşivlenebilir (silinmez, `admin_archive_place`). Düzeltme bekleyenlerde de Düzenle açıktır. Özet sayfasına Onaylananlar sayısı eklendi.
- Yönetim sitesinde bekleyen önerilerde **Düzenle**: ad, açıklama, kategori/alt kategoriler, işaretlemeler ve gizlilik düzeltilebilir (`admin_update_submission`, migration 85, test 62). Konum, gönderen, kaynak ve fotoğraflar değişmez. Yalnızca web; EAS gerekmez.
- Yönetim sitesi menüsünde "Onaylananlar" yanında onaylı öneri sayısı gösterilir.
- Önerinin gönderen adı boşsa (OSM içe aktarımı) "silinmiş kullanıcı" yerine "Claude" yazılır (web + mobil yönetici liste/ayrıntı; diğer ekranlarda eski metin kalır). Mobil kısmı bir sonraki EAS yayınıyla gider.
- İstanbul ilçe sınırları (39 ilçe, OSM) yüklendi.
- Yönetim sitesinde öneri ayrıntısına **İlçe** satırı eklendi: `admin_districts` tablosu (OSM ilçe sınırları, ODbL) + `admin_district_of` (migration 84) + `scripts/osm_districts_import.py` + `docs/osm-ilce-sorgu.txt`. Sınır verisi henüz yüklenmedi (proje sahibinden GeoJSON bekleniyor).
- Yönetim sitesinde öneri ayrıntısında konumun altına **Şehir** (il) satırı eklendi (`admin_province_of`, migration 83; il sınırları mevcut istatistik verisinden). İlçe sınır verisi projede yok, eklenmedi.
- Başka bir yönetici bir öneriyi incelerken artık yalnızca uyarı gösterilir; karar düğmeleri açık kalır ve onay verilebilir (web yönetim sitesi + `20261215000082_review_lock_is_notice.sql`). Mobil yönetici ekranı henüz aynı değil.
- Yönetim sitesinde başvuru detayındaki koordinata tıklanınca yerin `.kml` dosyası iner; Google Earth Pro masaüstü uygulaması bu dosyayı açar (tarayıcı doğrudan uygulamayı açamaz).
- İstanbul doğa verisinden 728 OSM yeri (tepe, çeşme/kaynak, göl, orman, koruma alanı, şelale, mağara, yürüyüş rotası) yönetici onayına yüklendi (fotoğrafsız).
- Yönetim sitesinde koordinatlar "enlem boylam" biçiminde, virgülsüz ve tek boşlukla gösterilir (nokta ondalık; harita uygulamasına yapıştırılabilir).
- `osm_to_xlsx.py`: tepe, çeşme/kaynak, göl, orman, koruma alanı, şelale, mağara ve yürüyüş rotası kuralları eklendi (isimsiz çeşme "Çeşme" adıyla; içilebilirlik belirtilmez).
- Yönetim sitesinde "Onaylananlar" sayfası: onaylanmış başvurular en yeniden eskiye listelenir.
- Yönetim sitesi onay listesinde fotoğrafı olan öneriler 📷 ile işaretlenir ve listenin üstünde gösterilir.
- Yönetim sitesi onay listesi artık 500 ile sınırlı değil: tüm bekleyen öneriler sayfa sayfa çekilip gösterilir.
- İstanbul için 1.748 OSM yeri (kültür, doğa, kamp/hostel, yolculuk) yönetici onayına yüklendi (mükerrer denetimi atlandı, fotoğrafsız). `places_xlsx.py import` artık 200’lük partilerle yükler; `SKIP_DUP_CHECK=1` mükerrer sorgusunu atlar.
- `scripts/osm_to_xlsx.py`: Overpass GeoJSON dosyasını yer Excel şablonuna dönüştürür (yalnızca betik; yükleme `places_xlsx.py` ile).
- 11 OSM yerine Wikimedia Commons fotoğrafı eklendi (CC BY-SA, yazar açıklamada; betik scratchpad, depoda yok). Yönetim panelinde istenmeyenler silinir.
- Yer fotoğrafı öneri listesi (`docs/yer-fotograf-onerileri.md`): 30 OSM yeri için Wikimedia Commons bağlantıları; fotoğraflar elle yüklenecek.
- **Düzeltme: "değişiklik istendi" durumunda fotoğraf değiştirilebiliyor:** Düzeltme ekranı gönderilmiş fotoğrafları gösterir; kullanıcı silebilir, yenisini ekleyebilir (1–5 kalmalı). Migration 0081 (`update_submission_photos`), pgTAP 61.
- **Excel şablonu kategori sayfalarına bölündü:** her kategori için ayrı sayfa, yalnızca o kategoriye uyan sütunlarla.
- **Excel şablonu uygulama formu düzeninde:** her seçenek ayrı sütun, X ile işaretlenir (alt kategoriler, ücret, internet, olanaklar, kaynak türü, konum paylaşımı); ilk X ana, diğerleri ek alt kategori; uymayan sütunlar gri.
- **İki adımlı doğrulama kaldırıldı (2026-12-15, proje sahibi kararı):** Yönetim paneline (web ve uygulama) girişte kod istenmiyor. `private.has_role` eski haline döndü (migration 0080); `aal2` kapısı, QR kurulum ekranı ve testleri silindi.
- **Yer içe aktarma şablonu (Excel):** `docs/yer-sablonu.xlsx` doldurulur; `scripts/places_xlsx.py check` doğrular ve mükerrer arar, `import` kayıtları yönetici onayına (`pending_review`, fotoğrafsız) ekler. Betik yalnızca `openpyxl` kullanır (uygulama bağımlılığı değil). Kataloğu `scripts/dump-catalog.mjs` üretir.
- **Yolculuk özetinde yükseklik:** Yolculuk boyunca toplam tırmanış ve alçalış hesaplanır (GPS yüksekliği, 15 m altı oynamalar sayılmaz) ve özet kartında görünür. Yalnızca iki toplam saklanır, noktalara yükseklik yazılmaz. Eski yolculuklarda yükseklik yoktur. Migration 0077. GPS tahmini olduğu için onlarca metre sapabilir (barometresiz Android'de daha çok).
- **Yaklaşan yolculuk için hava uyarısı:** Başlangıcına en çok 2 gün kalan rotalarda, ilk durağın (yaklaşık 1 km hücre) tahmini eşik aşarsa sahibine ve katılımcılara rota başına en fazla BİR bildirim gider. Eşikler: gök gürültülü fırtına, rüzgâr ≥ 14 m/s (~50 km/sa), gün içi yağış ≥ 10 mm, en yüksek sıcaklık ≥ 35 °C, en düşük ≤ −5 °C (06–22 arası). Saatlik kontrol: pg_cron + Edge Function `weather-alerts`. Migration 0076, yeni bildirim türü `route_weather_alert`.
- **Rozetler ve hedefler:** Profil → İstatistikler sekmesinde 15 rozet (yolculuk, mesafe, gezilen yer, il, yorum, katkı eşikleri); profil istatistikleri açıksa herkese görünür, kapalıysa gizlenir. Profil → Hedefler: aylık/yıllık kişisel hedef (mesafe, yolculuk, yer), yalnızca sahibine görünür; seri, yarış, günlük giriş baskısı yok. Yeni tablo `user_goals`, RPC `profile_badge_metrics` ve `my_goal_progress` (migration 0075), veri dışa aktarmaya eklendi.
- Yolculuk özeti kartı: biten yolculuğun mesafe, süre ve ortalama hızı ile iz çizgisi tek görsel olarak paylaşılır (Yolculuk ayrıntısı → "Özet kartını paylaş"). İz haritasız çizilir, başlangıç ve bitiş işareti yok; böylece görselden yer anlaşılmaz. Tırmanış bilgisi yolculuklarda saklanmadığı için kartta yok.
- Yeni bağımlılıklar (ücretsiz, resmî Expo): `react-native-view-shot` (kartı görsele çevirir), `expo-sharing` (görseli paylaşır). Yeni bir mağaza yapısı derlemesinde yerel modül olarak girer; Expo Go'da hazır gelir.

### Değişti
- Basınç sensörü olmayan telefonlarda yükseklik ekranındaki not, GPS yüksekliğinin tahmin olduğunu ve onlarca metre sapabileceğini de söylüyor (tr + en).

### Değişti
- Yedi renk teması pastel ve birbirinden uzak tonlarla yenilendi; açık ve koyu mod ayrı tasarlandı (açık modda pastel başlık + koyu yazı). Ayarlardaki renk daireleri ana renkle gösterilir. Boyutlar değişmedi.

### Kaldırıldı
- Sarı tema kaldırıldı (proje sahibi kararı); yedi tema kaldı. Sarı seçmiş olanlar Turuncu'ya taşınır.

### Değişti
- Sarı tema hardal tonuna kaydırıldı (daha sarı ve doygun; okunabilirlik testleri geçiyor). Boyutlar değişmedi.

### Düzeltildi — Ayarlar'da sekiz tema düğmesi tek satırda
- Tema düğmeleri alt satıra taşmıyor; dar telefonlarda küçülerek aynı satırda kalıyor.

### Değişti — renk temaları: sekiz yeni tema (proje sahibi kararı)
- Önceki altı tema (Orman, Deniz, Gün batımı, Zeytin, Buzul, Lavanta) yerine sekiz tema: Kırmızı, Sarı, Yeşil (varsayılan), Mavi, Turuncu, Pembe, Mor, Gri. Hepsi koyu ve soğuk tonlu; açık ve koyu modda okunabilirlik testinden geçiyor.
- Eski seçim en yakın yeni renge taşınır (Orman/Zeytin→Yeşil, Deniz/Buzul→Mavi, Gün batımı→Turuncu, Lavanta→Mor). Ayarlar'daki tema düğmeleri sekiz tane olduğu için alt satıra sarılıyor.
- Profil vurgu renkleri ayrı bir listedir, değişmedi.

### Kaldırıldı — Rotalarım, Sosyal, Mesajlar sayfalarındaki yeşil başlık şeridi (proje sahibi isteği)
- Dağ çizgisinin altındaki "Rotaların / Gezgin topluluğu / Sohbetlerin" şeridi ve özet yazısı kaldırıldı; içerik başlığın hemen altından başlıyor. Kullanılmayan `Hero` bileşeni ve `hero.*` metinleri silindi.

### Düzeltildi — profil başlığında yazılar kapak resminin üstüne biniyordu
- Ad, kullanıcı adı ve takipçi sayıları artık kapak resminin kenarının altından başlıyor; profil fotoğrafı kapağa binmeye devam ediyor. Boyutlar aynı.

### Temalar cilalandı (proje sahibi onayı; boyutlar değişmedi)
- Altı temanın hepsinde zemin–kart katman farkı arttı (açık modda daha koyu zemin, koyu modda daha açık kart ve çizgi). Marka, vurgu ve metin renkleri aynı; okunabilirlik testleri geçiyor.
- Kart gölgeleri daha derin; başlıklar (`display`, `title`, `heading`) kalın ve harf aralığı biraz sıkı; ana düğmenin altında temanın renginde gölge, basınca %2 küçülme.
- Köşe yuvarlaklığı, boşluk, simge ve yazı punto boyutları değişmedi (proje sahibi kararı). Önizleme: `docs/design/theme-polish-preview.html`.

- Ekran okuyucu denetimi (proje sahibi isteği): sesli okunan tüm etiketler tarandı (eksik ya da çevrilmemiş metin yok, rolü olmayan dokunulabilir alan yok, adsız yazı kutusu/anahtar yok; ~100 sesli metin elle okundu). Tek düzeltme: gönderi yorumlarındaki yazar fotoğrafı artık "Ad, düğme, Profile git" diye okunuyor.

- Kod taraması (proje sahibi isteği): kullanılmayan dosya ve paket yok. Kullanılmayan 5 arayüz metni (tr + en) ve 2 tip tanımı silindi. Verimlilik incelemesi: harita sorguları (yuvarlanmış alan, önbellek), listeler (FlatList) ve arka planda duran yenilemeler zaten verimli; ölçülmüş bir yavaşlık olmadan değişiklik yapılmadı.

- Hava durumundan görüş mesafesi ve Open-Meteo kaldırıldı (proje sahibi kararı). Tek kaynak yine MET Norway. `weather` fonksiyonu yeniden yayınlandı; önbellekteki eski görüş değerleri uygulamada yok sayılıyor.

- Yasal metinler değişince yeniden onay (proje sahibi kararları): Her metnin ayrı sürümü var (`LEGAL_VERSIONS`). Kullanım koşulları ya da yurt dışı aktarım rızası değişince uygulama açılışta "Koşullarımız güncellendi" ekranını gösteriyor: kabul et, çıkış yap ya da hesabını sil. Acil durum ekranı açık kalıyor, süren yolculuk kaydı durmuyor. Aydınlatma metni değişince yalnızca "güncellendi" bilgisi ve "Tamam". Eski onay silinmiyor, `replaced_at` ile tarihçe olarak kalıyor (migration 0074, `accept_legal_updates`, pgTAP 57). Canlıdaki iki hesabın onayı eski sürümde (`2026-11-draft`), bu hesaplar ekranı bir kez görecek.
- Kullanıcı adı değişince eski ad 30 gün korunuyor: başkası alamıyor, sahibi geri dönebiliyor; sonra her gece silinir (migration 0073, pgTAP 56).
- Hesap silme onay soruları ortak yardımcıya taşındı (`features/account/confirmDelete.ts`; davranış aynı).

- Kalan bölümlere otomatik testler (proje sahibi isteği; davranış değişmedi, hata bulunmadı):
  - Web sitesi (34 → 44 test): yer ekleme (konum yazma, Google Haritalar bağlantısından ad alma, kısa bağlantı uyarısı, yakın yer uyarısı, fotoğrafların küçültülüp yüklenmesi, sunucu reddederse yüklenen fotoğrafların silinmesi), yer listesi (arama, birleştirme onayı, kimlikle birleştirmede geçersiz kimlik, arşivlenmiş yer, çalışma saati/sezon/ücret düzenleme).
  - Uygulama (327 → 341 test): rota düzenleme (kaydedilen bilgiler, başlangıç ve bitişin rota tarihlerini alması, ad/tarih hataları, başkası kaydettiyse "yine de kaydet" sorusu, nokta sıralama ve silme, haritadan ve aramadan nokta seçme), harita ekranı (yüklenme ve hata, arama, uzun basınca yer ekleme, misafir sınırları, aynı anda tek kart, başka yerden açılan yerin filtreyi açması, uyarı şeridi, konum izni ve mesajı).

- Testi az olan bölümlere otomatik testler (proje sahibi isteği; davranış değişmedi, bir hata düzeltildi):
  - Web yönetim sitesi (5 → 34 test): öneri onayı/reddi (ret için not zorunlu, onay için soru, başka yöneticinin kilidi), kişi işlemleri (moderatör yapma/kaldırma, rozet, yeniden açma, yetki hatası), KVKK başvurusu yanıtlama, şikâyet işlemleri (gün kısıtlama, iptal, askıdaki kişiyi açma), doğrulama başvuruları, fotoğraf onayı, yer bildirimleri, iki adımlı doğrulama ekranı. Yeni geliştirme araçları (yalnızca testlerde): `jsdom`, `@testing-library/react`, `@testing-library/dom` (proje sahibi onayı).
  - Uygulama (288 → 327 test): yer fotoğrafı ekleme, paylaşım kutusu, yorum ve beğeni, gönderi silinince dosyaların silinmesi, profil kaydetme (avatar değişimi, hata olunca yüklenen dosyanın silinmesi), gizlilik ayarının hata olunca geri dönmesi, takip/takipten çıkma/engelleme, takip istekleri, engellenenler, çevrimdışı harita indirme.
  - Ortak test yardımcıları: `apps/mobile/src/test/fakeSupabase.tsx`, `apps/admin/src/test/fakeSupabase.tsx` (sahte sunucu; gerçek veriye dokunmaz).
  - Düzeltilen hata: Çevrimdışı harita indirmesi iptal edildiğinde ya da yarıda kesildiğinde, paralel indirme kolları silinen klasöre birkaç parça daha yazıyordu; telefonda artık dosya kalıyordu. Artık tüm kollar durduktan sonra yarım paket siliniyor.

- İngilizce dil desteği (proje sahibi kararları: telefonun dili + Ayarlar'da seçim; yasal metinler bilgi amaçlı çeviri; telefon bildirimleri kullanıcının dilinde).
  - Uygulama telefon Türkçeyse Türkçe, başka bir dildeyse İngilizce açılıyor. Ayarlar → Dil: "Telefonun dili", Türkçe, English (seçim telefonda saklanıyor).
  - Arayüzün tamamı İngilizceye çevrildi (`locales/en/translation.json`, 1.600'den fazla metin, İngiliz İngilizcesi). Tarih, saat ve sayı biçimleri dile göre; harita etiketleri seçilen dilde.
  - Yasal metinlerin İngilizce çevirisi `docs/legal/en/`. Uygulamada başında "bağlayıcı metin Türkçedir" notu var. Hukukçu sorusu eklendi (`docs/KVKK.md` §7).
  - Telefon bildirimleri her telefonun kendi uygulama dilinde gidiyor: `push_tokens.locale` ve `set_push_token_locale` (migration 0072, veri silmiyor; pgTAP 55). `push` fonksiyonu iki dilli şablonlarla yeniden yayımlandı. "Verilerimi indir" cihaz dilini de içeriyor.
  - İngilizce bütçe tutarı "1,250.50" biçiminde de girilebiliyor.
  - Kapsam dışı: kullanıcı içerikleri çevrilmiyor, web yönetim sitesi ve giriş e-postaları Türkçe kalıyor.

- İlk açılış rehberi: uygulama telefonda ilk kez açıldığında karşılama ekranından önce 4 kısa tanıtım sayfası (harita ve yerler, rotalar ve yolculuk, acil durum ve araçlar, topluluk). "Geç" ile atlanabiliyor, bir kez gösteriliyor (cihazda saklanan işaret). Ayarlar → Yardım → "Tanıtımı yeniden göster" ile yeniden açılabiliyor. Yeni bağımlılık yok.
- Kod bakımı (davranış değişmedi):
  - Web yönetim sitesinin `lib/api.ts` dosyası (791 satır) konu başına 15 dosyaya bölündü (`lib/api/`). Sayfalar aynı yoldan içe aktarıyor.
  - Yer önerme ekranı (`app/place-new.tsx`, 481 → 71 satır): form `features/places/form/` altına taşındı; kategori seçimi, özellikler ve fotoğraflar ayrı bileşenler.
  - Sohbet ekranı (`app/chat/[id].tsx`, 428 → 19 satır): `features/messages/ChatView.tsx`, mesaj satırı, mesaj isteği kutusu ve satır hazırlama yardımcıları (`chatRows.ts`, testli) ayrıldı.

- Otomatik hata takibi (proje sahibi kararı: dış servis yerine kendi veritabanımız). Yeni bağımlılık yok.
  - Uygulama; ekran çökmelerini, genel JavaScript hatalarını ve hataya işaret eden veri/sunucu yanıtlarını (beklenmeyen veri biçimi, kod hatası, 5xx) kaydediyor. İnternet yokken ya da oturum kapalıyken telefonda bekletiyor (en çok 20 kayıt, 7 gün).
  - Kayıtlar kullanıcıyla ilişkilendirilmiyor: tabloda kullanıcı sütunu yok. E-posta, anahtar, koordinat ve kayıt kimlikleri telefonda siliniyor. Aynı hata bir oturumda bir kez gönderiliyor; kullanıcı başına saatte en çok 30 kayıt.
  - Web yönetim sitesinde yeni "Uygulama hataları" sayfası: aynı hata ve ekran tek satırda, kaç kez, çökme sayısı, cihazlar, sürümler, kod konumu.
  - Kayıtlar 90 gün sonra gece temizliğinde siliniyor. Migration 0071, pgTAP 54.
  - Aydınlatma metni (belge ve uygulama) ve `docs/KVKK.md` güncellendi.

- Bildirim listesi: uyarı, kısıtlama, askı ve hesabın yeniden açılması bildirimlerine dokununca ilgisiz "Önerilerim" ekranı açılıyordu; artık açılmıyor (metin bildirimin kendisinde). Yönlendirme `features/notifications/target.ts`'e taşındı; yeni bir bildirim türü yönlendirilmeden eklenirse derleme hatası verir.
- Erişilebilirlik: menü ve pencere arka planlarına ekran okuyucu için "düğme" rolü eklendi; dokunmayı engelleyen iç katmanlar ekran okuyucuda ayrı bir öğe olarak okunmuyor. Tarama sonucu: adı olmayan simge düğmesi yok.
- Testi olmayan bölümlere testler: fotoğraf hazırlama (boyut küçültme, JPEG ile konum bilgisinin silinmesi, izin reddi, boyut sınırı, kendi klasörüne yükleme), hesap silme ve veri indirme, bildirim yönlendirme, bölge uyarıları, hata bildirimi.

- İnternetsiz açılış düzeltildi. Önceden uygulama internet yokken açılırsa ya bekleme ve hata ekranında kalıyor ya da (oturum anahtarının süresi dolmuşsa) giriş ekranına düşüyordu. Bu yüzden acil durum ekranına, araçlara ve çevrimdışı haritalara ulaşılamıyordu.
  - Oturum artık telefondan, internet beklemeden okunuyor. Sunucu oturumu gerçekten reddederse çıkış yapılıyor.
  - Kendi profil, ad ve rotaların telefonda saklanıyor (`features/app/offlineCache.ts`). Yalnızca aynı kullanıcıya geri yükleniyor, 30 günden eskisi kullanılmıyor, çıkışta siliniyor.
  - Rotalarım ve rota ekranı eldeki bilgiyle açılıyor; "İnternete bağlanılamadı" notu gösteriyor.

- Kullanım koşulları taslağı: `docs/legal/kullanim-kosullari.md`. 14 bölümden oluşuyor: hesap, bilgilerin doğruluğu ve güvenlik, kullanıcı içeriği ve lisansı, topluluk kuralları, yaptırımlar ve itiraz, fikri mülkiyet, sorumluluk, uygulanacak hukuk. Sonunda hukukçuya 8 not var. Uygulamadaki "Kullanım Koşulları" metni bu belgeden üretildi.

- Yurt dışına aktarım metni taslağı: `docs/legal/yurt-disi-aktarim.md`. Metin artık Supabase (AB) ile birlikte Expo, Apple ve Google'ı (ABD), e-posta servisini ve doğrudan bağlanılan harita ve arama servislerini sayıyor. Uygulamadaki metin, kayıt ekranındaki onay kutusu ve Onaylarım açıklaması da güncellendi.

- KVKK aydınlatma metni taslağı: `docs/legal/aydinlatma-metni.md`. Envantere dayanıyor ve 9 bölümden oluşuyor. Sonunda hukukçuya 8 not var. Uygulamadaki "KVKK Aydınlatma Metni" aynı içerikle güncellendi ve "TASLAK" uyarısı sürüyor. `LEGAL_DOCS_VERSION` `2026-12-draft` oldu.

- KVKK (D): yönetici iki adımlı doğrulama (TOTP).
  - `private.has_role` artık `admin` ve `moderator` için aal2 oturum istiyor (migration 0070).
  - Web yönetim sitesine ilk girişte QR ile kurulum, sonraki girişlerde 6 haneli kod.
  - Mobil uygulamada Yönetim'e girerken kod ekranı. Kurulum yoksa web sitesine yönlendiriyor.
  - `useIsAdmin` / `useIsModerator` aal2 istiyor. Profil kısayolu ve bildirim ayarları rolü `useHasAdminRole` ile gösteriyor.

- KVKK (C): saklama süreleri, proje sahibi onayıyla.
  - Gece görevi `retention-purge` (02:41, `private.purge_expired_data`) şunları siliyor:
    - gönderilmiş bildirim kuyruğu: 7 gün
    - hız sınırı kayıtları: 30 gün
    - bildirimler: 90 gün
    - konum paylaşımları: bitişten 30 gün sonra
    - 24 saat güncellenmeyen son konum
    - "Açık mı?" yanıtları: 90 gün
    - kapanmış hata ve yer bildirimleri ile doğrulama başvuruları: 1 yıl
  - `storage-cleanup` artık sahipsiz geri bildirim ekran görüntülerini de siliyor.
  - Yolculuk başlatırken "İzimi sakla" varsayılan olarak kapalı.

- KVKK (B):
  - Kayıtta zorunlu "18 yaşını doldurdum" beyanı (`consent_type` `age_confirmation`). Aydınlatma metni onay kutusu yerine bağlantı; "bilgilendirildi" olarak sürümüyle kaydediliyor.
  - Ayarlar → Onaylarım: onay tarihleri ve metin sürümleri. Eski hesaplar 18+ beyanını ekleyebilir. Yurt dışı aktarım rızası geri çekilince hesap silme akışı açılıyor.
  - Ayarlar → KVKK başvurusu (`data_requests`, `submit_data_request`, `admin_answer_data_request`): başvuru türü ve açıklama, 30 gün son tarih. Yanıt uygulamada görünüyor ve `account_data_request_answered` bildirimi gidiyor. Yöneticilere `admin_new_data_request` bildirimi gidiyor. Yönetim sitesinde "KVKK başvuruları" sayfası var.
  - "Verilerimi indir" tamamlandı (migration 0068): ad-soyad, yolculuk noktaları, ekipman, konum paylaşımları, rota üyelikleri, sohbetler, bildirimler, şikâyetler, geri bildirimler, KVKK başvuruları ve beğeniler eklendi.

- `docs/KVKK.md`: kişisel veri envanteri (tüm tablolar, cihazda kalan veriler, üçüncü taraflar ve yurt dışı aktarım, hesap silme davranışı, eksikler listesi, hukukçuya sorular). Kod değişikliği yok.

- Profil üst kısmı kompakt, yan yana düzen (proje sahibi seçimi): ince kapak bandı (72), solda fotoğraf, sağda ad + rozetler + çevrimiçi noktası, "@kullanıcı · şehir · yaş" ve "12 takipçi · 8 takip" satırı. Büyük sayı kutuları kalktı; seyahat biçimleri üstten kalktı (profil sekmesinde duruyor). Biyografi, bağlantılar ve ortak arkadaşlar sola hizalı.

- Profildeki seyahat biçimlerinden "Karma" çıkarıldı (`TRAVEL_STYLE_CHOICES`). Veritabanı enum değeri eski kayıtlar için kalıyor; profillerde gösterilmiyor, düzenlemede kaydedilince düşüyor.

- Sadeleştirme (proje sahibi seçimi): Rotalar, Keşfet ve Mesajlar sekmelerindeki başlık şeridi tek satıra indi (başlık · alt başlık). Profil kısayolları tek satırda yana kayan küçük renkli düğmeler oldu.


> Eski kayıtlar: `docs/archive/CHANGELOG_oncesi.md`.
