# Gezgin Ekosistemi — Ürün Gereksinimleri (PRD)

> **Durum:** Aşama 0 taslağı. **Onay bekliyor.** Bu dokümandaki kapsam ve kararlar proje sahibi onaylamadan kesinleşmiş sayılmaz.
> Son güncelleme: 2026-11-29

---

## 1. Projenin Genel Değerlendirmesi

**Güçlü yanlar**

- Vizyon net ve ayırt edici: "turistik yer bulucu" değil, gezginin seyahat boyunca **ihtiyaç + bilgi + dayanışma + üretim** döngüsünü tek yerde toplayan bir ekosistem.
- Harita merkezli kurgu doğru. Hedef kitlenin (kampçı, karavancı, bisikletli, yürüyüşçü) birincil ihtiyacı "yakınımda ne var, güvenilir mi?" sorusudur.
- Bilginin **kaynağı ve doğrulama durumu** (resmî / işletme beyanı / gezgin deneyimi) baştan birinci sınıf veri olarak ele alınmış. Rakiplerin çoğunda en zayıf nokta budur.
- Güvenlik, gizlilik (konum paylaşımı varsayılan kapalı, KVKK/GDPR) ve sürdürülebilir, bağımlılık yaratmayan tasarım baştan isteniyor.
- İkinci sürüm (işletme, iş ve üretim) açıkça ayrılmış ve mimarinin buna hazırlanması isteniyor.

**Dikkat edilmesi gerekenler**

1. **v1 kapsamı çok büyük.** Harita, moderasyon, rota, GPS takibi, çevrimdışı, profil, beceri, blog, keşfet, mesajlaşma, bildirim, konum paylaşımı ve web yönetim paneli birlikte geliyor. Bu, mağaza seviyesinde birkaç ürünün toplamı. Kalite kaybını önlemek için v1'in kendi içinde **v1.0 (çekirdek)** ve **v1.x (genişleme)** olarak dilimlenmesini öneriyorum (bkz. §2.3, açık karar).
2. **Soğuk başlangıç (veri) problemi.** Harita boşsa uygulama değersizdir. İlk verinin nereden geleceği (OSM, açık veri, resmî kurumlar, elle giriş) tanımlı değil. Bu bir ürün **ve hukuk** sorusu (OSM verisi ODbL lisanslıdır).
3. **Moderasyon kapasitesi.** Bütün kullanıcı katkıları moderasyondan geçiyor. Moderatörlerin kim olacağı ve iş yükü tanımlı değil.
4. **Hukuki çerçeve.** Konum verisi, mesajlaşma, (v2) satış ilanları, yurt dışına veri aktarımı (Supabase sunucuları), yaş sınırı ve kimlik doğrulama KVKK açısından ayrıca ele alınmalı.
5. **Teknik zorluklar:** Çevrimdışı harita lisansları, arka planda konum takibinin mağaza onayı ve rota/arama servislerinin ücretsiz kullanım sınırları (bkz. ARCHITECTURE.md).

---

## 2. İlk Sürümün (v1) Kesin Özellik Kapsamı

Aşağıdaki liste, gereksinimlerde v1'e dahil edilen her şeyin **açık, ölçülebilir** hâlidir. "Kesin" kapsam, §2.3'teki dilimleme kararından sonra donacaktır.

### 2.1 v1 özellikleri

**Hesap ve profil**
- E-posta + şifre ile kayıt/giriş, e-posta doğrulama, şifre sıfırlama, oturum yönetimi
- (Karar) Apple / Google ile giriş: Apple, iOS'ta üçüncü taraf girişi sunulursa "Sign in with Apple"ı da zorunlu kılar
- Profil oluşturma: fotoğraf, kapak, kullanıcı adı, görünen ad, hakkımda, diller, seyahat biçimleri, ilgi alanları, isteğe bağlı konum, sosyal bağlantılar
- Profil sekmeleri: Genel Bakış, Yolculuklar, Rotalar, Ziyaret Edilen Yerler, Beceri Kartları, Blog, Keşifler, Kaydedilen Yerler (Ürünler ve Takas sekmesi v2'de)
- Gezgin istatistikleri. Her istatistiğin görünürlüğü ayrı ayrı yönetilir. GPS ile ölçülen ve manuel/tahmini mesafe ayrı tutulur
- Beceri kartları: beyan edilen ve belgeyle doğrulanmış beceriler ayrı gösterilir
- Profil doğrulama başvurusu (yöntem açık karar)
- Hesap silme (App Store bunu uygulama içinden zorunlu tutar), kişisel veri dışa aktarma

**Harita (A–D, F, G kategorileri; E pasif)**
- Tek merkezi harita, yakınlaştırma/uzaklaştırma, mevcut konuma git
- Konum ve bölge arama
- Dikey kategori paneli, alt kategori seçimi, çoklu seçim, filtreleri temizleme
- Kümelenme (clustering), görünür bölgeye göre veri yükleme
- Harita/uydu geçişi: **yalnızca sağlayıcı ve bütçe izin verirse** (açık karar)
- Konum detay kartı (alttan açılan sheet). Alanlar kategoriye göre dinamik
- Kaynak rozetleri: Resmî / Açık veri / İşletme beyanı / Gezgin deneyimi
- İşlemler: Kaydet, Rotaya ekle, Yol tarifi al (harici harita uygulamasına yönlendirme), Ziyaret edildi, Paylaş, Güncelleme öner, Hatalı bilgi bildir
- Değerlendirmeler ve güncel durum bildirimleri ("Çeşme kurumuş" gibi, süreli)
- Yakındaki noktaları listeleme
- Acil durum modu: yalnızca F kategorisi görünür
- Gezgin Keşifleri kaynak filtresi (mükerrer kayıt yok, bkz. DATABASE_SCHEMA.md)

**Konum ekleme ve moderasyon**
- Konum başvuru formu (kategoriye göre dinamik alanlar), taslak kaydetme
- 7 durumlu moderasyon akışı, fotoğraflı başvurulara öncelik
- Yakın koordinat + isim benzerliği ile mükerrer kayıt tespiti
- Hassas alan, özel mülk ve korunan alan kısıtlamaları
- **Minimal moderatör web paneli** (Aşama 2'de gerekli, bkz. §8 çelişki #1)

**Rotalar ve yolculuklar**
- Rota oluşturma/düzenleme: başlangıç, bitiş, ara duraklar, seyahat türü, tarihler, notlar, durak türleri
- Haritadan rotaya konum ekleme, durak sıralamasını değiştirme
- Rota sağlayıcısıyla mesafe, süre, duraklar arası mesafe ve rota çizgisi
- Yolculuk başlat / duraklat / devam et / tamamla
- GPS mesafesi, süre, geçilen/tamamlanan duraklar, isteğe bağlı konum geçmişi
- Arka planda konum takibi (yalnızca açık izinle), pil optimizasyonu
- Çevrimdışı rota paketi: **görüntüleme + GPS konumu gösterme**. Adım adım navigasyon yok
- Çevrimiçi olunca güvenli senkronizasyon

**Konum paylaşımı**
- Varsayılan kapalı. Seçilen kişiler, süreli, yaklaşık, tek seferlik, periyodik paylaşım
- Kimlerle paylaşıldığını görme, anında durdurma, geçmişi silme

**Topluluk**
- Blog: taslak, yayın, düzenleme, silme, fotoğraflar, konum ve rota ilişkilendirme, etiketler, yorumlar, kaydetme, paylaşma, bildirme
- Keşfet: yeni keşifler, blog yazıları, paylaşılan rotalar, bölgesel öneriler, güncel durum bilgileri (ilanlar v2'de). Konum, kategori, tarih ve ilgi alanı filtreleri. **Sonlu, sayfalı akış** (sonsuz kaydırma yok, bkz. açık karar)

**İletişim**
- Mesajlaşma: Gezgin Mesajları, Mesaj İstekleri, Sistem Mesajları
- Metin, fotoğraf, konum ve rota paylaşımı; okundu bilgisi; engelleme; bildirme; arşivleme
- Ürün ve takas sistemi **v1'de yok** (karar: 2026-11-29, bkz. §3)

**Bildirimler**
- Uygulama içi bildirim merkezi (üst navigasyon) + push bildirimleri
- Bildirim türlerinin her biri ayrı ayrı açılıp kapatılabilir
- Resmî güvenlik uyarıları ayrı kanalda gösterilir. Kaynak, yayın tarihi ve geçerlilik gösterilir

**Acil yardım**
- Harita ekranında sabit kısa yol. Ülkeye göre doğrulanmış numaralar. Türkiye için 112 öncelikli
- Dokununca arama ekranı açılır (`tel:`). Uygulama paketine gömülü olduğu için çevrimdışı çalışır
- "Bu uygulama resmî bir acil yardım hizmeti değildir" uyarısı

**Yönetim**
- Moderatör paneli (tam): başvurular, fotoğraflar, güncelleme talepleri, mükerrerler, şikâyetler, blog bildirimleri (ilan bildirimleri v2), profil doğrulama, geçmiş
- Yönetici paneli: kategori, kullanıcı, rol, veri kaynağı ve sistem ayarları
- Denetlenebilir moderasyon kayıtları (yalnızca ekleme yapılabilen log)

**Altyapı**
- Türkçe arayüz, çoklu dile hazır i18n altyapısı
- Açık ve koyu tema
- Erişilebilirlik (ekran okuyucu etiketleri, dinamik yazı boyutu, kontrast)

### 2.2 v1'de bilinçli olarak OLMAYANLAR

- Adım adım sesli navigasyon (yalnızca harici harita uygulamasına "Yol tarifi al" yönlendirmesi)
- Uygulama içi ödeme veya komisyon
- Yapay zekâ tabanlı otomatik içerik/fotoğraf moderasyonu (maliyet. İleride değerlendirilebilir)
- Takip etme, beğeni sayacı, hikâye gibi bağımlılık odaklı sosyal mekanikler
- Uçtan uca şifreli mesajlaşma (bkz. SECURITY.md, açık karar)

### 2.3 Önerilen dilimleme (açık karar)

| Dilim | İçerik | Gerekçe |
|---|---|---|
| **v1.0 — Çekirdek** | Hesap/profil (temel), harita + filtreler + detay, konum kaydetme, konum başvurusu + moderasyon (minimal panel), acil yardım, rota oluşturma, yolculuk takibi, çevrimdışı rota görüntüleme, bildirim merkezi (temel) | Ürünün "neden var" sorusuna cevap veren kısım. Erken gerçek kullanıcı geri bildirimi |
| **v1.1** | Mesajlaşma + istekler, engelleme/şikâyet, konum paylaşımı | Güvenlik özellikleriyle birlikte gelmeli |
| **v1.2** | Blog, beceri kartları, gelişmiş profil, istatistikler, keşfet | Topluluk içeriği üretildikçe değer kazanır |
| **v1.3** | Tam yönetici paneli | — (takas v2'ye taşındı) |

Bu tablo öneridir. Senin belirlediğin Aşama 1–6 sırası korunur, yalnızca **mağazaya ne zaman ilk sürümün çıkacağı** değişir.

---

## 3. İkinci Sürüme (v2) Bırakılacak Özellikler

- **Ürün ve takas sistemi** (karar: 2026-11-29): ilanlar (takas, satış, ücretsiz, el yapımı, yerel üretim), ilan moderasyonu, yasaklı ürün kuralları, dolandırıcılık bildirimi, Ürün ve Takas Mesajları kutusu, profildeki Ürünler ve Takas sekmesi, Keşfet'teki ilanlar
- İşletme profilleri (kişisel hesaba bağlı, ayrı varlık), doğrulama ve moderatör onayı
- Mevcut haritadaki işletmeyi sahiplenme başvurusu (business claims)
- İşletme mesajları ve İş/Üretim mesajları kutuları
- E. İş ve Üretim harita kategorisi (v1'de veritabanında var ama `is_active = false`)
- İş ilanları: ücretli, gönüllü, konaklama karşılığı, beceri paylaşımı, atölye, ortak üretim, mevsimlik
- Beceri kartı ile iş ilanı eşleştirme
- Çalışma koşulları şeffaflık alanları (ücret, süre, konaklama, yemek, sigorta)
- Profil sekmesi: İşletme Profilleri

**v1'de mimari hazırlık:** rol enum'unda `business_owner`, konuşma türlerinde `business` ve `work`, kategorilerde `release_phase`, `places` ile ileride bağlanacak `businesses.place_id` ilişkisi ve beceri kataloğunun eşleştirmeye uygun normalize yapısı. Ayrıntılar DATABASE_SCHEMA.md §6'da.

---

## 4. Ekran Envanteri (eksiksiz)

Kodlar: `[v1]` ilk sürüm, `[v2]` ikinci sürüm, `[W]` web yönetim paneli.

### 4.1 Başlangıç ve hesap
1. Açılış (splash) / yükleme `[v1]`
2. Karşılama / tanıtım (2–3 adım, atlanabilir) `[v1]`
3. Giriş `[v1]`
4. Kayıt `[v1]`
5. E-posta doğrulama bekleme `[v1]`
6. Şifremi unuttum / sıfırlama `[v1]`
7. Kullanım koşulları + KVKK aydınlatma metni + açık rıza onayları `[v1]`
8. Profil kurulumu (kullanıcı adı, seyahat biçimi, ilgi alanları; çok adımlı) `[v1]`
9. İzin ön-açıklama ekranları: konum (ön plan), arka plan konumu, bildirim, fotoğraf `[v1]`
10. Misafir modu sınır ekranı ("Bu işlem için giriş yap") `[v1]`

### 4.2 Harita sekmesi
11. Harita ana ekranı (arama çubuğu, bildirim ikonu, kategori paneli, konum butonu, acil yardım butonu) `[v1]`
12. Kategori/alt kategori filtre paneli (açılır-kapanır) `[v1]`
13. Arama sonuçları (yer + bölge) `[v1]`
14. Konum detay sheet'i (yarım/tam yükseklik) `[v1]`
15. Fotoğraf galerisi (tam ekran) `[v1]`
16. Değerlendirmeler listesi + değerlendirme yaz `[v1]`
17. Güncel durum bildir `[v1]`
18. Bilgi güncellemesi öner `[v1]`
19. Hatalı bilgi bildir `[v1]`
20. Yakındaki noktalar listesi `[v1]`
21. Konum ekleme formu (çok adımlı: haritada nokta seç → kategori → dinamik alanlar → fotoğraflar → önizleme) `[v1]`
22. Mükerrer uyarısı ("Bu yer zaten olabilir") `[v1]`
23. Rotaya ekle seçici (mevcut rota / yeni rota) `[v1]`
24. Acil Yardım kutusu (modal/sheet) `[v1]`

### 4.3 Rotalarım sekmesi
25. Rota listesi (planlanan / aktif / tamamlanan / indirilen) `[v1]`
26. Rota oluştur / düzenle `[v1]`
27. Durak düzenleme (sürükle-bırak sıralama) `[v1]`
28. Rota detayı (harita + duraklar + mesafe/süre) `[v1]`
29. Aktif yolculuk ekranı (takip, duraklat, tamamla) `[v1]`
30. Yolculuk özeti (tamamlandıktan sonra) `[v1]`
31. Yolculuk geçmişi ve detay `[v1]`
32. Çevrimdışı paket indirme (alan önizleme, boyut tahmini, ilerleme) `[v1]`
33. İndirilen paketler yönetimi (boyut, sil, güncelle) `[v1]`
34. Konum paylaşımı yönetimi (aktif paylaşımlar, yeni paylaşım, geçmişi sil) `[v1]`
35. Paylaşılan konumu görüntüleme (bana paylaşılanlar) `[v1]`

### 4.4 Keşfet sekmesi
36. Keşfet akışı (bölümlü: Yeni keşifler, Blog, Rotalar, Bölgesel öneriler; İlanlar v2) `[v1]`
37. Keşfet filtreleri `[v1]`
38. Blog yazısı detay + yorumlar `[v1]`
39. Blog yazısı oluştur / düzenle (taslak) `[v1]`
40. Paylaşılan rota detay (salt okunur + kopyala) `[v1]`
41. İlan listesi `[v2]`
42. İlan detay `[v2]`
43. İlan oluştur / düzenle `[v2]`
44. İş ilanları listesi / detay / başvuru `[v2]`

### 4.5 Mesajlar sekmesi
45. Mesaj kutusu (sekmeler: Gezgin, İstekler, Sistem) `[v1]`
46. Sohbet ekranı `[v1]`
47. Mesaj isteği önizleme (kabul / reddet / engelle) `[v1]`
48. Konum / rota paylaş seçicisi `[v1]`
49. Arşivlenmiş sohbetler `[v1]`
50. Ürün ve Takas mesajları, İşletme mesajları, İş/Üretim mesajları `[v2]`

### 4.6 Profil sekmesi
51. Kendi profilim (sekmeli) `[v1]`
52. Başka gezginin profili `[v1]`
53. Profil düzenle `[v1]`
54. Beceri kartı ekle / düzenle / detay `[v1]`
55. İstatistik görünürlük ayarları `[v1]`
56. Profil doğrulama başvurusu `[v1]`
57. Keşiflerim / başvurularım (durumlarıyla) `[v1]`
58. Kaydedilenler (yerler, blog yazıları) `[v1]`
59. Ziyaret edilen yerler `[v1]`
60. İşletme profili oluştur / yönet / sahiplen `[v2]`

### 4.7 Ayarlar ve diğer
61. Bildirimler merkezi (üst navigasyondan) `[v1]`
62. Ayarlar ana ekranı `[v1]`
63. Hesap ve güvenlik (e-posta, şifre, oturumlar) `[v1]`
64. Gizlilik (profil görünürlüğü, mesaj izinleri, konum varsayılanları) `[v1]`
65. Bildirim tercihleri (tür bazında) `[v1]`
66. Görünüm (tema: açık/koyu/sistem, dil) `[v1]`
67. Engellenen kullanıcılar `[v1]`
68. Verilerim: dışa aktarma, konum geçmişini silme, hesabı silme `[v1]`
69. Çevrimdışı veri ve depolama `[v1]`
70. Hakkında, lisanslar, harita atıfları (OSM atfı zorunlu) `[v1]`
71. Yardım / topluluk kuralları / yasaklı ürünler `[v1]`
72. Genel içerik bildirme sheet'i (kullanıcı, blog, yorum, mesaj; v2: ilan) `[v1]`

### 4.8 Ortak durum ekranları (tüm ekranlarda bileşen olarak)
- Yükleniyor (iskelet), Boş durum, Hata + yeniden dene, Çevrimdışı bandı, İzin reddedildi, Bakım modu, Zorunlu güncelleme

### 4.9 Web yönetim paneli `[W]`
W1. Giriş (yalnızca moderatör/yönetici, 2FA önerilir) · W2. Gösterge (bekleyen iş sayıları) · W3. Konum başvuru kuyruğu · W4. Başvuru inceleme (harita, fotoğraflar, mükerrer adaylar, onay/ret/düzeltme) · W5. Fotoğraf inceleme · W6. Güncelleme talepleri · W7. Mükerrer birleştirme · W8. Hatalı bilgi raporları · W9. Kullanıcı şikâyetleri · W10. Blog bildirimleri · W11. İlan bildirimleri · W12. Profil doğrulama · W13. Moderasyon geçmişi · W14. Kategori yönetimi · W15. Kullanıcı yönetimi · W16. Rol yönetimi · W17. Veri kaynakları · W18. Acil numara yönetimi · W19. Resmî uyarı yayınlama · W20. Sistem ayarları · W21. İşletme doğrulama / sahiplenme `[v2]`

---

## 5. Ana Navigasyon Yapısı

```
Kök Stack
├── (auth) Stack ─ karşılama, giriş, kayıt, doğrulama, profil kurulumu
├── (tabs) Bottom Tabs
│   ├── Harita        ← varsayılan sekme
│   ├── Rotalarım
│   ├── Keşfet
│   ├── Mesajlar      (okunmamış rozeti)
│   └── Profil
│   [Üst bar: Bildirimler ikonu (rozet) — tüm sekmelerde]
│   [Harita üstünde: Acil Yardım FAB — sabit, her zaman görünür]
├── Modal'lar ─ Acil yardım, konum ekle, rotaya ekle, içerik bildir, paylaş seçici
└── Detay Stack ekranları ─ place/[id], route/[id], journey/[id], blog/[id],
    listing/[id], user/[username], conversation/[id], notifications, settings/*
```

Kararlar:
- **Derin bağlantı (deep link):** `gezgin://place/{id}` ve evrensel bağlantılar (paylaşım için). Alan adı gerekir (açık karar).
- **Tek elle kullanım:** birincil eylemler alt yarıda olur, detay sheet'i aşağı çekilerek kapatılır, acil butonu sağ alt bölgededir.
- **Misafir:** haritayı, detayları ve acil yardımı görebilir. Kaydetme, ekleme, mesaj, rota kaydetme için giriş gerekir. Misafir rotası yerel tutulup girişten sonra aktarılabilir (opsiyon).
- **Aktif yolculuk:** sekmeler üzerinde kalıcı, küçük bir "Yolculuk devam ediyor" çubuğu görünür.

---

## 6. Kullanıcı Deneyimi Akışları

**F1 — İlk açılış ve kayıt**
Açılış → Karşılama (atlanabilir) → [Misafir olarak haritaya geç] veya [Kayıt ol] → e-posta + şifre (+CAPTCHA) → Koşullar/KVKK onayı (ayrı ayrı açık rıza kutuları) → doğrulama e-postası → derin bağlantı ile dönüş → profil kurulumu → konum izni ön-açıklaması → sistem izni → Harita.

**F2 — Haritada keşif ve filtre**
Harita (mevcut konum ya da Türkiye geneli) → kategori butonu → ilgili noktalar öne çıkar, diğerleri soluklaşır → alt kategori çipleri açılır → çoklu seçim → kümeye dokun → yakınlaşır → işarete dokun → detay sheet'i (yarım) → yukarı kaydır → tam detay.

**F3 — Konumu kaydet / rotaya ekle**
Detay → Kaydet (misafirse giriş isteği) · Rotaya ekle → rota seçici → durak türü → rota detayında sıralama.

**F4 — Konum önerme**
Harita "+" veya uzun basma → nokta seç (GPS veya haritadan) → kategori/alt kategori → **mükerrer kontrolü** (yakında benzer yer varsa "Bu mu?" → mevcut kayda güncelleme öner yönlendirmesi) → dinamik form → fotoğraf (EXIF temizlenir) → önizleme → gönder (`pending_review`) → Keşiflerim'de durum → bildirim: onay / ret / düzeltme gerekli → düzeltme varsa formu yeniden düzenle.

**F5 — Moderasyon (web)**
Kuyruk (öncelik: fotoğraflı + güvenilir kullanıcı + eski) → başvuruyu al (`in_review`, kilitlenir) → harita + mükerrer adaylar + kaynak → Onayla (place oluşur veya mevcut place ile birleşir) / Düzeltme iste (gerekçe zorunlu) / Reddet (gerekçe kodu zorunlu) → log + bildirim.

**F6 — Rota oluşturma**
Rotalarım → Yeni → ad + seyahat türü → başlangıç/bitiş (arama, haritadan, mevcut konum) → ara duraklar → sıralama → "Hesapla" (Edge Function → rota sağlayıcısı) → mesafe/süre/çizgi → kaydet.

**F7 — Yolculuk**
Rota detayı → Başlat → (ilk kez) arka plan konumu ön-açıklaması → izin → aktif yolculuk (Android'de kalıcı bildirim) → durak yakınlığında "Durağa ulaştın mı?" → Duraklat/Devam → Tamamla → özet (GPS mesafesi ve tahmini mesafe ayrı) → ziyaret edilen yerlere ekleme önerisi → (isteğe bağlı) blog yazısı başlat.

**F8 — Çevrimdışı paket**
Rota detayı → "Çevrimdışı indir" → koridor genişliği ve detay seviyesi → boyut tahmini → (Wi-Fi uyarısı) → indirme → çevrimdışı modda rota + duraklar + ihtiyaç noktaları + acil numaralar + GPS konumu.

**F9 — Konum paylaşımı**
Rotalarım veya Profil → Konum paylaşımı → kişi seç (yalnızca mesajlaştığın / bağlantılı kişiler, açık karar) → mod (tam/yaklaşık, tek seferlik/periyodik) → süre → başlat → kalıcı gösterge → tek dokunuşla durdur.

**F10 — İlk mesaj**
Profil → Mesaj gönder → alıcının mesaj izinleri kontrol edilir → ilk temas ise **mesaj isteği** olarak gider (tek mesaj, ek dosya yok) → alıcı: Kabul / Reddet / Engelle → kabul edilince konuşma Gezgin Mesajları'na taşınır.

**F11 — İlan ve takas `[v2]`**
Keşfet → İlanlar → İlan ver (yasaklı ürün kuralları onayı) → yaklaşık konum → yayın (moderasyon politikası açık karar: ön onay veya sonradan denetim) → ilgilenen "Mesaj gönder" → konuşma Takas kutusunda açılır, ilan kartı sabitlenir.

**F12 — Bildirme ve engelleme**
Herhangi bir içerikte "…" → Bildir → neden → (isteğe bağlı) açıklama → moderasyon kuyruğu. Engelle → karşılıklı görünmezlik (mesaj, profil, yorum).

**F13 — Hesap silme**
Ayarlar → Verilerim → Hesabı sil → sonuçların açıklaması → yeniden kimlik doğrulama → 30 gün bekleme süresi (açık karar) → kalıcı silme / anonimleştirme (onaylı keşifler anonim katkı olarak kalır, açık karar).

**F14 — Acil yardım**
Harita → Acil butonu (her zaman görünür) → ülke otomatik algılanır (GPS veya cihaz bölgesi; çevrimdışı çalışır) → 112 en üstte, büyük → dokun → telefon arama ekranı. Alt bölümde "Yakındaki acil noktaları haritada göster" → acil modu.

---

## 7. Moderasyon ve Doğrulama Sistemi

### 7.1 Başvuru durum makinesi

```
draft ──gönder──▶ pending_review ──moderatör alır──▶ in_review
                                                     │
              ┌──────────────────────────────────────┼─────────────────┐
              ▼                                      ▼                 ▼
     changes_requested ──kullanıcı düzeltir──▶ pending_review    approved / rejected
                                                                       │
                                                      (zamanla) ──▶ archived
```

- Geçişler yalnızca sunucu tarafındaki fonksiyonlarla yapılır. İstemci `status` alanını doğrudan değiştiremez.
- `in_review` kilidi 30 dakika sonra kendiliğinden açılır (başka moderatör alabilir).
- Ret ve düzeltme taleplerinde gerekçe kodu + açıklama zorunludur.
- Her geçiş `moderation_logs` tablosuna yazılır (yalnızca ekleme yapılabilen kayıt).

### 7.2 Öncelik puanı
`priority = fotoğraf var (+30) + kullanıcı güven seviyesi (0–30) + resmî kaynak linki (+15) + bekleme süresi (gün başına +2) − açık şikâyet geçmişi`. Fotoğraf öncelik verir, **doğrulama yerine geçmez** (gereksinim §7).

### 7.3 Mükerrer tespiti
- Aynı **ana kategoride** `ST_DWithin(location, X, r)` ile arama. `r` alt kategoriye göre değişir (su kaynağı ~30 m, kamp alanı ~150 m, yürüyüş rotası başlangıcı ~100 m)
- Ek olarak isim benzerliği: `pg_trgm` + `unaccent` (Türkçe karakterler)
- Kullanıcıya formda anlık uyarı gösterilir. Moderatöre aday listesi ve "Birleştir" seçeneği sunulur
- Birleştirmede fotoğraflar, değerlendirmeler ve kaynaklar hedef kayda taşınır. Eski kayıt `merged_into_id` ile işaretlenir, silinmez

### 7.4 Gezgin Keşifleri ve mükerrer kayıt önleme
Tek bir `places` kaydı vardır. `origin = 'traveler'` ve `status = 'published'` ise kayıt "Gezgin Keşifleri" filtresinde **ve** kendi kategorisinde görünür. Ayrı tablo yoktur, kopya kayıt oluşmaz.

### 7.5 Hassas konum politikası
`places.sensitivity`: `public` · `approximate` (koordinat ~500 m–1 km bulanıklaştırılarak sunulur) · `restricted` (yalnızca moderatör görür). Korunan alanlar, özel mülk ve yuvalama alanları gibi yerler için moderatör bu alanı ayarlar. Bulanıklaştırma **sunucuda** yapılır. Kesin koordinat istemciye hiç gönderilmez.

### 7.6 Kullanıcı güven ve doğrulama seviyeleri

| Seviye | Koşul | Kazandırdıkları |
|---|---|---|
| 0 Misafir | — | Okuma |
| 1 Kayıtlı Gezgin | E-posta doğrulandı | Kaydetme, başvuru (günlük limitle), yorum, mesaj isteği |
| 2 Doğrulanmış Gezgin | Doğrulama başvurusu onaylandı (yöntem açık karar) | Daha yüksek limitler, rozet (v2: ilan verme) |
| Moderatör / Yönetici | Yönetici atar | Panel erişimi |

Ayrıca otomatik bir **güven puanı** tutulur (onaylanan/reddedilen katkı oranı, şikâyetler). Kullanıcıya görünmez, yalnızca öncelik ve limit hesaplarında kullanılır.

### 7.7 Bilgi kaynağı ayrımı (görsel)
Resmî (kurum adı + bağlantı + tarih) · Açık veri (lisans) · İşletme beyanı · Gezgin deneyimi (kim, ne zaman) · Doğrulanmamış. Su kaynaklarında `potability` değeri yalnızca resmî kaynakla `potable` olabilir. Aksi hâlde `unknown` ya da gezgin beyanı olarak açıkça "doğrulanmamış" etiketiyle gösterilir.

---

## 8. Çelişen veya Eksik Gereksinimler

| # | Konu | Sorun | Önerim |
|---|---|---|---|
| 1 | Moderatör paneli Aşama 6'da | Aşama 2'de konum başvuruları başlıyor. Panel yoksa onaylanamaz | Aşama 2'de minimal moderasyon paneli, Aşama 6'da tam panel |
| 2 | Şikâyet/engelleme Aşama 5'te | Blog yorumları Aşama 4'te açılıyor | Genel bildirme altyapısını Aşama 2'ye, engellemeyi Aşama 4'e çek |
| 3 | Bildirimler Aşama 5'te | Aşama 2'de "başvurun onaylandı" bildirimi gerekiyor | Uygulama içi bildirim tablosu Aşama 2'de, push Aşama 5'te |
| 4 | Arayüz paleti ↔ kategori renkleri | Koyu orman yeşili (UI) ≈ Doğa kategorisi. Terracotta (UI) ≈ Konaklama. Petrol yeşili (Gezgin Keşifleri) ≈ UI ana rengi ve turkuaz | DESIGN_SYSTEM.md §3'teki ayrıştırma önerisi |
| 5 | "Mesajlaşma için profil onayı" | Profil doğrulaması mı, profil tamamlama mı, kullanıcının izni mi belirsiz. Doğrulama zorunluysa mesaj istekleri anlamsızlaşır | Mesajlaşma için e-posta doğrulaması + tamamlanmış profil zorunlu, doğrulanmış rozet ise opsiyonel bir filtre ("Yalnızca doğrulanmışlardan istek al") |
| 6 | "Yalnızca seçilen kişiler" ile konum paylaşımı | Uygulamada arkadaş/takip ilişkisi tanımlı değil | Seçilebilecek kişiler: kabul edilmiş konuşması olan gezginler (+ ileride "güvendiğim kişiler" listesi) |
| 7 | `emergency_contacts` tablosu | Ülke acil numaraları mı, kullanıcının kendi acil kişileri mi belirsiz | İkisini ayır: `emergency_numbers` (resmî) ve `user_emergency_contacts` (kişisel, isteğe bağlı) |
| 8 | Ücretsiz/düşük maliyetli konaklama, alternatif konaklama alt kategori olarak | Ücret bir özellik (attribute). Ücretsiz bir kamp alanı aynı anda iki alt kategoride olamaz | "Ücretsiz/düşük maliyet" bir filtre/özellik olsun, alt kategori olmasın (açık karar) |
| 9 | Konaklama tesisleri v1'de | İşletme modülü v2'de. v1'de bu kayıtlar kim tarafından, hangi kaynakla girilecek? | v1'de açık veri ve gezgin katkısı. İşletme sahiplenmesi v2'de |
| 10 | Harita verisinin başlangıç kaynağı | Tanımlı değil. OSM verisi ODbL lisanslı (paylaşım yükümlülüğü) | Açık karar #3 |
| 11 | Uydu görünümü | Ücretsiz ve lisansı temiz yüksek çözünürlüklü uydu kaynağı neredeyse yok | v1'de kapalı ya da ücretli sağlayıcı (açık karar) |
| 12 | Yaş sınırı | Belirtilmemiş. Yabancılarla mesajlaşma + konum paylaşımı reşit olmayanlar için risk | 18+ (açık karar) |
| 13 | "Yol tarifi al" | Uygulama içi navigasyon v1 kapsamında değil | Harici harita uygulamasına derin bağlantı |
| 14 | Keşfet "sonsuz etkileşim yok" ↔ büyük listelerde sanallaştırma | Çelişki değil, ancak açık tasarım kuralı gerekiyor | Sayfa sonu "Hepsi bu kadar" + filtre önerisi. Otomatik sonsuz yükleme yok |
| 15 | Satış ilanları | Türkiye'de ticari satış yapan kullanıcılar için e-ticaret/vergi yükümlülükleri ve platform sorumluluğu söz konusu | **Çözüldü:** takas/satış v2'ye taşındı. v2 öncesi hukuki görüş alınmalı |
| 16 | Profil doğrulama yöntemi | Kimlik belgesi toplamak KVKK riski taşır. SMS ücretlidir | Açık karar #8 |
| 17 | `users` tablosu | Supabase'de `auth.users` zaten var. Kopyası tutarsızlık yaratır | `public.users` oluşturma, `profiles.id = auth.users.id` kullan |
| 18 | Ziyaret edilen şehir/ülke istatistiği | Koordinattan il/ülke bulmak için idari sınır verisi gerekiyor | Kamu malı/açık sınır verisi (ör. Natural Earth, geoBoundaries) içe aktarılır, lisans kontrol edilir |
