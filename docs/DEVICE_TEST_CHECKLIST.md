# Cihaz Test Listesi

> Hazırlanma: 2026-12-11. Kaynak: `docs/PROJECT_STATUS.md` içindeki "Yapılmayan testler" kayıtları.
> Amaç: Kodlanmış ama telefonda denenmemiş her şeyi tek listede toplamak.
> Hata bildirirken test numarasını yaz. Örnek: "M4 olmadı: fotoğraf karşı tarafta gri kutu olarak çıktı". Ekran görüntüsü varsa ekle.

## Hazırlık

| | Ne lazım | Neden |
|---|---|---|
| 📱 | **iPhone** (Expo Go) | Asıl test telefonu. Telefon bildirimleri yalnızca burada çalışıyor |
| 📱 | **Android** (Expo Go) | Klavye, görünüm ve harita farkları için |
| 👤 | **İki hesap:** senin hesabın (A, yönetici) ve bir deneme hesabı (B) | Mesaj, takip, rota paylaşımı, şikâyet gibi iki kişilik testler |
| 👤 | **Üçüncü bir silinebilir hesap (C)** | Hesap silme testi. Silme geri alınamaz, asıl hesabınla yapma |
| 🌐 | Bilgisayardan web yönetim sitesi: https://eyucedag.github.io/gezgin/ | Onay ve moderasyon testleri |
| 🔐 | Telefonda bir doğrulama uygulaması (Google Authenticator, Microsoft Authenticator ya da iPhone Parolalar) | Yöneticiler için iki adımlı doğrulama |

**Dikkat:**
- Supabase'in e-posta servisi **saatte en çok 2 e-posta** gönderebiliyor. Deneme hesaplarını aralıklı aç; e-posta gelmezse bir saat bekle.
- Her güncellemeden sonra Expo Go'da uygulamayı tamamen kapatıp yeniden aç. Bazen iki kez gerekir.
- Mümkünse her ekrana bir kez **açık**, bir kez **koyu** temada bak (Ayarlar → Görünüm).

**Expo Go'da denenemeyenler.** Bunlar derlenmiş sürümde test edilecek, şimdi atla:
- Android'de telefon bildirimi
- Uygulama kapalıyken ya da arka plandayken yolculuk takibi
- Android'de video sıkıştırma
- Uygulama ikonu ve açılış ekranı

## Öncelik

Önce ⭐ işaretli testleri yap. Bunlar en çok kullanılan ya da en riskli akışlar. Gerisini zaman buldukça yaparsın.

---

## 1. Kayıt, giriş ve hesap (K)

| No | Yap | Beklenen |
|---|---|---|
| K0 ⭐ | İlk açılış rehberi: oturum açıkken çıkış yap (bu sürümle rehber hiç görülmediği için açılır). 4 sayfayı kaydırarak ve "İleri" ile gez, sonra "Başla" | Rehber karşılama ekranından önce açılır. Sayfa noktaları ve "Geç" doğru çalışır. "Başla"dan sonra karşılama ekranı gelir. Uygulama kapatılıp açılınca rehber bir daha çıkmaz |
| K0b | Giriş yap → Ayarlar → Yardım → "Tanıtımı yeniden göster", sonunda "Başla" ya da "Geç" | Rehber tam ekran açılır, bitince Ayarlar'a dönülür |
| K1 ⭐ | Yeni hesap aç (B). Üç kutuyu işaretle, "KVKK Aydınlatma Metni" bağlantısına dokun | Bağlantı metni açar. Üç kutu işaretlenmeden kayıt düğmesi çalışmaz |
| K2 ⭐ | Kayıt e-postasındaki bağlantıyı **aynı telefonda** aç | Uygulama açılır, profil oluşturma ekranı gelir |
| K3 | Profil oluştur: kullanıcı adı, ad soyad, seyahat biçimi | Kaydedilince harita açılır |
| K4 | Çıkış yap, yeniden giriş yap | Sorunsuz giriş |
| K5 | Şifremi unuttum → e-postadaki bağlantıyı aynı telefonda aç | Yeni şifre ekranı açılır, yeni şifreyle giriş yapılır |
| K6 | Hoş geldin ekranında "Kayıt olmadan göz at" | Pusula, rakım, acil durum ve fener çalışır. Haritadaki yer simgesine dokununca giriş çağrısı çıkar |
| K7 ⭐ | Ayarlar → Yasal metinler: üç metni aç | Uzun metin kayar, "TASLAK" uyarısı görünür, okunaklı |
| K8 | Ayarlar → Onaylarım | Dört satır var. Verilen onaylar tarih ve sürümle görünür |
| K9 | Ayarlar → KVKK başvurusu: bir tür seç, 10 karakterden uzun yaz, gönder | Listede "açık" olarak görünür. Web sitesindeki KVKK başvuruları sayfasında da görünür |
| K10 | Web sitesinden K9'daki başvuruyu yanıtla | Telefona bildirim gelir, dokununca başvuru ekranı açılır ve yanıt görünür |
| K11 ⭐ | Ayarlar → Verilerimi indir | Dosya paylaşım ekranı açılır. Dosya kaydedilebilir ya da gönderilebilir |
| K12 ⭐ | **Hesap C ile:** Ayarlar → Hesabımı sil. Üç düğmeyi ("Vazgeç", "Önce verilerimi indir", "Devam") sırayla dene, sonunda sil | Hesap silinir, hoş geldin ekranına dönülür. Aynı e-postayla giriş yapılamaz |
| K13 | K12'den önce C ile B'ye mesaj at; sildikten sonra B'den bak | Sohbet B'de de kaybolmuş olur |

## 2. Harita ve yerler (H)

| No | Yap | Beklenen |
|---|---|---|
| H1 ⭐ | Haritayı aç, konum izni ver | Konumun görünür. Harita akıcı kayar ve yakınlaşır |
| H2 ⭐ | Filtre şeridinden kategorileri aç ve kapat | Simgeler değişir. Konaklama kapanınca imkan süzgeci temizlenir |
| H3 | Çok uzaklaş | Yoğunluk görünümü ve yer sayıları |
| H4 ⭐ | Bir yere dokun | Yer kartı açılır. Aynı anda yalnızca tek kart açık kalır (yer, OSM yeri, arkadaş, acil nokta) |
| H5 | Yer kartında Kaydet, Ziyaret ettim, Değerlendir | Profil → Yerlerim'de görünür. Değerlendirme listede çıkar |
| H6 | Değerlendirmesi çok olan bir yerde "Daha fazla değerlendirme" | 20'şer yüklenir |
| H7 | "Açık mı?" ya da güncel durum bildir, "Hatalı bilgi" bildir | Kaydedilir. Hatalı bilgi web sitesinde görünür |
| H8 ⭐ | Arama: yer adı, adres, koordinat ve Google Haritalar bağlantısı dene | Sonuca dokununca harita oraya gider |
| H9 | Yol tarifi | Google ya da Apple Haritalar açılır |
| H10 ⭐ | Yeni yer öner: konum seç, kategori (birden çok alt kategori), fotoğraf | Öneri "Önerilerim"de bekliyor olarak görünür |
| H11 ⭐ | Web sitesinden H10'daki öneriyi onayla | Telefona bildirim gelir. Yer haritada görünür |
| H12 | Konakladığın bir yere fotoğraf ekle, web sitesinden onayla | Onaydan sonra yer kartında görünür |
| H13 | Bilgi şeridi ve hava durumu: rüzgâr, görüş mesafesi, saatlik ve günlük görünüm | Veriler yüklenir. Açık ve koyu temada okunaklı |
| H14 | Güneş ve Ay sayfası | Doğuş ve batış saatleri doğru görünür |
| H15 | Bölge uyarıları: uyarı olan bölgeye git | Uyarı şeridi görünür |
| H16 | Haritada Gezgin Keşifleri rozeti ve ✨ filtresi | **Görünmemeli** (kaldırıldı) |

## 3. Araçlar ve acil durum (A)

| No | Yap | Beklenen |
|---|---|---|
| A1 ⭐ | Acil durum ekranı: 112 düğmesi | Telefon arama ekranı açılır (aramayı başlatma) |
| A2 | Acil kişiler: ekle, düzenle, sil | Kişiler telefonda kalır |
| A3 | Acil noktalar (filtre şeridinde) ve acil nokta ekleme | Haritada görünür |
| A4 | Pusula | Telefonu çevirince döner. iPhone ve Android'de yön doğru |
| A5 | Yükseklik ve basınç | Değer görünür |
| A6 | Fener ve SOS | Fener yanar. SOS deseniyle yanıp söner |
| A7 | Ekipmanım: ekipman ve bakım kaydı ekle | Kaydedilir. Bakım hatırlatması bildirimi gelir |

## 4. Rotalar (R)

| No | Yap | Beklenen |
|---|---|---|
| R1 ⭐ | Yeni rota: ad, tarih, seyahat türleri (birden çok), başlangıç ve bitiş | Kaydedince rota sayfası açılır. Geri tuşu rota listesine döner |
| R2 ⭐ | Düzenleyicide "Konum ara" → sonuç seç | Düzenleyiciye geri dönülür, nokta eklenmiş olur |
| R3 | Ara durak ekle, oklarla sırala, durak notu yaz | Sıra ve notlar kaydedilir |
| R4 | Ulaşım türleri: araba, yürüyüş, otobüs, uçak, deniz yolu | Simgeler doğru. Yol mesafesi hesaplanır |
| R5 | Kaydedilen yerden "Rotaya ekle" | Durak olarak eklenir |
| R6 | Rota bütçesi: kalem ekle, kaleme dokunup düzenle | Toplam güncellenir |
| R7 | Rota listesi (kontrol listesi) | İşaretlemeler kaydedilir |
| R8 ⭐ | **İki hesap:** Rotaya B'yi davet et, B kabul etsin | B rotayı görür ve düzenleyebilir |
| R9 | **İki telefon:** A ve B aynı rotayı aynı anda düzenleyip kaydetsin | İkinci kaydedende "Rota bu arada değişti" uyarısı çıkar |
| R10 | **İki telefon:** A bir bütçe kalemini ya da liste maddesini silsin | B'de anında kaybolur |
| R11 | Rotayı mesajla gönder | Mesajda rota kartı görünür. Karşı taraf dokununca kopyayı haritada görür |
| R12 | Anı kartı | Kart oluşur ve paylaşılabilir |
| R13 | Rotalarım ekranında açık ve koyu tema, küçük ekran | Düğmeler taşmaz |

## 5. Yolculuk ve konum paylaşımı (Y)

| No | Yap | Beklenen |
|---|---|---|
| Y1 ⭐ | Yolculuk başlat ("İzimi (konum geçmişimi) sakla" **kapalı** gelmeli) ve biraz yürü | Süre ve mesafe artar. Uygulama açık kalmalı |
| Y2 | "İzimi sakla" açık bir yolculuk yap, bitir | Geçmiş yolculuklarda iz haritada görünür |
| Y3 | İnternet yokken (uçak modu) yolculuğa devam et, sonra interneti aç | Bekleyen veri gönderilir, kayıp olmaz |
| Y4 ⭐ | **İki hesap:** Rota yolculuğu başlat, B de katılsın | B'ye bildirim gider. İkisi birbirini haritada görür |
| Y5 | **İki telefon:** Rota sahibi "Yolculuğu bitir" desin (yolculuk herkes için biter) | Diğerinde uyarı ve bildirim çıkar, rota aktif listeden düşer |
| Y6 | Yolculuk açıkken uygulamayı tamamen kapat, ertesi gün aç | Eski yolculuk kapanmış olur |
| Y7 ⭐ | **İki hesap:** Konum paylaşımı: B ile 1 saat, kesin konum | B haritada seni görür. Yürüdükçe güncellenir |
| Y8 | Yaklaşık konumla paylaş | B, yaklaşık 1 km sapmalı bir konum görür |
| Y9 | Paylaşımı durdur | B'de hemen kaybolur |
| Y10 | Kısa bir hareket ettikten hemen sonra dur | Son konum yine de gönderilir |
| Y11 | Biten bir yolculuğun ayrıntısında "Özet kartını paylaş" | Kart görsele dönüşür, paylaşım sayfası açılır (iPhone ve Android). Kartta harita, başlangıç/bitiş işareti yok; yalnızca iz çizgisi ve sayılar |
| Y13 | Profil → Hedefler: mesafe/yıl hedefi ekle, sil; İstatistikler sekmesinde rozetler | Hedef ilerlemesi doğru, rozetler yolculuk sonrası dolar; başka hesapta rozetler görünür, istatistikler kapalıyken gizli | | |
| Y14 | Yarın başlayan, ilk durağı olan rota oluştur; saatlik kontrolü bekle (ya da sunucudan `weather-alerts` çağır) | Hava eşiği aşılırsa tek bildirim gelir; aynı rota için ikinci gelmez; sakin havada gelmez | | |
| Y15 | Eğimli bir yolda yolculuk kaydet, bitir, özet kartına ve yolculuk detay ekranına bak | Tırmanış ve alçalış gerçeğe yakın, iki yerde de aynı; düz yolda 0 ya da çok küçük (iPhone ve Android ayrı dene) | | |
| Y16 | Yönetici bir öneride "değişiklik iste" desin; öneren kişi düzeltme ekranında bir fotoğrafı silsin, yenisini eklesin, gönder | Eski fotoğraf kalkar, yenisi yönetici ekranında görünür; tek fotoğraf varken silinirse gönderilemez | | |
| Y17 | Bir yer detayında Commons fotoğrafını aç; altında yazar/lisans ve "Kaynak: Wikimedia Commons" bağlantısı görünmeli, dokununca Commons sayfası açılmalı. Ayarlar → Yasal metinler → Kullanım Koşulları 8. bölümde Commons satırı olmalı; uygulamayı açınca yeniden onay ekranı çıkmalı | | |
| Y18 | (1) Giriş yapıp konumu açınca haritanın altında "Bugün yakınında" şeridi bulunduğun ilçeden (az ise il, o da azsa çevreden) 5 yer göstermeli (su/tuvalet/duş gibi Yolculuk İhtiyaçları çıkmamalı); uygulamayı kapatıp açınca ve başka yere gidince aynı kalmalı, ertesi gün değişmeli; birine dokununca harita oraya gidip kartı açmalı; misafirde görünmemeli. (2) Pusula ve Yükseklik sayfalarında düğme olmamalı; altta telefona özel (iPhone'da iOS, Android'de Android) bilgi metni görünmeli. (5) Haritada mavi konum noktasının altında telefonun baktığı yönü gösteren yarı saydam koni görünmeli; telefonu çevirince dönmeli, harita döndürülünce de doğru yönü göstermeli; konum izni yoksa koni olmamalı. (3) Gönderi, profil, profil bağlantıları, kullanıcı adı, uyarı, yorum ve mevcut rota düzenlemede Kaydet sonrası sayfada kalınmalı ve "Kaydedildi." görünmeli. (4) Ayarlar → Görünüm Renkleri: her renk örneği açık ve koyu modda üst çubuk rengini yansıtmalı. (5) Yer ekleme formunda koordinatın altında "İl / ilçe" görünmeli. (6) Günün 5 noktası haritada işaretin sağ üst köşesinde küçük sarı bir ampul rozetiyle görünmeli (halka yok) ve ampule dokununca yer kartı açılmalı; "Bugün yakınında" yazısındaki ampul ve şerit çerçeveleri aynı sarı renkte olmalı. (7) Uzaklaşınca yoğunluk renkleri açık yeşilden koyu yeşile gitmeli, kırmızı/turuncu/sarı görünmemeli; hiçbir kategori seçili değilken de tüm kategorilerin yoğunluğu görünmeli (yakınlaşınca işaretler yine seçime bağlı). | ☐ |

## 6. Çevrimdışı harita (Ç)

| No | Yap | Beklenen |
|---|---|---|
| Ç1 ⭐ | Bir bölgeyi indir | İlerleme görünür, boyut gösterilir |
| Ç2 ⭐ | Uçak moduna al, o bölgeye bak | Harita görünür. Kaydedilen rota görüntülenir |
| Ç3 | İndirileni sil | Yer açılır |
| Ç4 | İndirme sürerken "Vazgeç"e bas, sonra yeniden indir | İndirme durur, yarım kalan dosyalar silinir; yeniden indirme sorunsuz tamamlanır |

## 7. Sosyal: profil, takip, paylaşım (S)

| No | Yap | Beklenen |
|---|---|---|
| S1 ⭐ | Profil ekranının üst kısmı | Kapak, solda avatar, sağda ad ve sayılar. Hızlı eylemler yatay kayar |
| S2 | Profil düzenle: fotoğraf, kapak, hakkında, beceriler, bağlantılar (en çok 5) | Profilde görünür. Bağlantıya dokununca açılır |
| S3 | Gizli profil yap. B'den bak | B yalnızca adı ve fotoğrafı görür. Takip isteği gönderebilir |
| S4 ⭐ | B, A'yı takip etsin. A isteği kabul etsin | Sayılar güncellenir, bildirim gelir |
| S5 | Kişi ara (Sosyal) | B bulunur |
| S6 | B'yi engelle | B profilini göremez, mesaj atamaz. Engellenenler listesinde görünür |
| S7 ⭐ | Paylaşım yap: metin, fotoğraf, `#etiket`, `@kişi` | Akışta görünür. Etikete dokununca etiket ekranı açılır |
| S8 | Sosyal aramasına `#kamp` yaz | "#kamp etiketli paylaşımları gör" düğmesi çıkar |
| S9 | Yorum yap, beğen | Karşı tarafa bildirim gider |
| S10 | Kısa video paylaş (iPhone) | Web sitesinden onaylanınca görünür ve oynatılır |
| S11 | Profil sekmeleri: paylaşımlar, istatistikler, Türkiye il haritası | Harita ve sayılar doğru. Ayarlardan kapatınca B'de sekme kaybolur |
| S12 | Doğrulanmış gezgin başvurusu (koşullar sağlanıyorsa) | Web sitesinden onaylanınca profilde yeşil rozet çıkar |
| S13 | Kullanıcı adı değiştir | Yeni adla profil açılır |

## 8. Mesajlar (M)

| No | Yap | Beklenen |
|---|---|---|
| M1 ⭐ | **iPhone ↔ Android:** Karşılıklı mesaj | Anında gelir. Okunmamış rozeti görünür |
| M2 ⭐ | Android'de klavye açıkken yaz | Yazma kutusu klavyenin üstünde kalır |
| M3 | "Görüldü" | Karşı taraf okuyunca canlı değişir. Ayarlardan kapatınca ikisinde de görünmez |
| M4 ⭐ | Fotoğraf gönder | Karşı tarafta görünür. Dokununca tam ekran açılır |
| M5 | Anlık konum ve haritadan seçilen konum gönder | Kart görünür. Haritadan seçince sohbete geri dönülür |
| M6 | Yer kartından "Mesajla gönder" | Yer kartı mesajda görünür |
| M7 | Uzun basarak mesaj sil (fotoğraflı olanı da) | İki tarafta da silinir |
| M8 | Takipleşmeyen biri mesaj atsın | Mesaj istekleri kutusuna düşer. Kabul edince ve reddedince doğru davranır |
| M9 | Sohbeti arşivle, sonra karşı taraf yazsın | Sohbet listeye geri döner |
| M10 | Grup sohbeti (rota üyeleri) | Herkes mesajları görür |

## 9. Bildirimler (B) — yalnızca iPhone

| No | Yap | Beklenen |
|---|---|---|
| B1 ⭐ | Mesajlar sekmesindeki karttan bildirim izni ver | İzin penceresi çıkar. Ayarlarda "bildirimler açık" yazar |
| B2 ⭐ | Uygulama **kapalıyken** B mesaj atsın, bildirime dokun | Doğru sohbet açılır |
| B3 | Uygulama açıkken başka bir sohbetteyken mesaj gelsin | Üstte bant çıkar. O sohbetin içindeysen bant çıkmaz |
| B4 | Ayarlar → "Mesaj içeriğini bildirimde göster" kapat | Bildirimde yalnızca "… sana mesaj gönderdi" yazar |
| B5 | Bildirim kategorilerini kapat | O türden bildirim gelmez |
| B6 | Çıkış yap, B mesaj atsın | Telefona bildirim **gelmemeli** |
| B7 | Zil simgesi (uygulama içi bildirimler) | Liste doğru. Dokununca ilgili ekran açılır |
| B8 | Ayarlar → Dil → English seç, sonra B sana mesaj atsın ve seni takip etsin | Telefon bildirimleri İngilizce gelir ("Sent you a message" gibi). Türkçe'ye dönünce yine Türkçe gelir |

## 10. Şikâyet ve moderasyon (Ş)

| No | Yap | Beklenen |
|---|---|---|
| Ş1 ⭐ | B ile şikâyet et: paylaşım, yorum, mesaj, kişi | Gönderildi uyarısı çıkar. Web sitesinde dördü de görünür |
| Ş2 | Web sitesinden: gizle, uyar, 1 gün kısıtla | B'ye uyarı ve kısıtlama bildirimi gider. Kısıtlıyken paylaşım ve mesaj gönderemez, bant görünür |
| Ş3 | Web sitesinden askıya al, sonra "Hesabı yeniden aç" | B askıdayken yazamaz. Yeniden açınca yazabilir |

## 11. Yönetim (Y-A): web sitesi ve uygulama

| No | Yap | Beklenen |
|---|---|---|
| YA1 ⭐ | Web sitesine ilk giriş | İki adımlı doğrulama kurulumu: QR kodu doğrulama uygulamasıyla tara, 6 haneli kodu gir |
| YA2 ⭐ | Çıkış yap, yeniden gir | Yalnızca 6 haneli kod sorulur |
| YA3 ⭐ | Telefonda Profil → Yönetim | Kod ekranı çıkar. Kodu girince yönetim ekranları açılır |
| YA4 | Web sitesinde: değerlendirme gizle ve yeniden yayınla | Uygulamada kaybolur ve geri gelir |
| YA5 | Web sitesinde iki **deneme** yerini birleştir (gerçek yerlerle yapma, geri alınamaz) | Kopya yer arşivlenir. Kayıtlar asıl yere taşınır |
| YA6 | Kullanıcılar: B'yi moderatör yap, sonra rolü geri al | B uygulamada kod ekranıyla karşılaşır (doğrulama kurulumu yoksa web sitesine yönlendirilir) |
| YA7 | Ayarlar: doğrulama eşiklerini değiştir | Kaydedilir |
| YA8 | Web sitesinde "Uygulama hataları" sayfasını aç (test boyunca bir hata çıktıysa orada görünmeli) | Hatalar gruplanmış görünür. Kullanıcı adı ya da e-posta görünmez |

> Doğrulama uygulamasını kaybedersen kurtarma adımı `docs/SECURITY.md` §9a'da: Supabase → Authentication → Users → kullanıcı → MFA faktörünü sil.

## 12. Genel görünüm (G)

| No | Yap | Beklenen |
|---|---|---|
| G1 | Tüm sekmeleri açık ve koyu temada gez | Yazılar okunaklı. Beyaz ya da boş ekran yok |
| G2 | Telefonun yazı boyutunu en büyüğe al | Metinler kesilmez, düğmeler üst üste binmez |
| G3 | Ekran okuyucu (VoiceOver ya da TalkBack) ile alt sekmeler ve ana düğmeler | Düğmeler anlamlı adlarla okunur |
| G7 ⭐ | Ayarlar → Dil → English. Tüm sekmeleri, haritayı, bir yer kartını, Ayarlar'ı ve Yasal metinleri gez | Bütün yazılar İngilizce; taşan ya da kesilen yazı yok. Harita etiketleri İngilizce. Tarih ve saat İngilizce biçimde. Yasal metinlerin başında "bağlayıcı metin Türkçedir" notu var |
| G8 | Ayarlar → Dil → "Telefonun dili" seç. Telefonun dilini İngilizce yapıp uygulamayı aç (sonra geri al) | Telefon Türkçeyse Türkçe, başka bir dildeyse İngilizce açılır |
| G4 | Alt sekme çubuğu | Her ekranda doğru yerde. Altında boş şerit yok |
| G5 | Zayıf internet ya da internetsiz açılış | Hata ekranında "Tekrar dene" çalışır. Uygulama donmaz |
| G6 ⭐ | Uygulamayı internetle bir kez aç, Rotalarım'a gir. Sonra uygulamayı tamamen kapat, uçak moduna al, 1 saatten uzun bekle ve yeniden aç | Giriş ekranına düşmeden açılır. Acil durum, pusula ve Rotalarım çalışır. Rotalarım'da "İnternete bağlanılamadı" notu çıkar. Çevrimdışı haritası indirilmiş rota haritasıyla açılır |

---

## Sonuçları bildirme

Her bölümü bitirince bana yaz:
- **Geçenler:** "K1–K8 tamam" gibi
- **Hatalılar:** Test numarası, ne yaptın, ne oldu, hangi telefonda
- **Yapamadıkların:** Neden yapamadığın (hesap, telefon, zaman)

Sonuçları `docs/PROJECT_STATUS.md` dosyasına "Yapılan / yapılmayan testler" olarak işlerim ve hataları düzeltirim.
