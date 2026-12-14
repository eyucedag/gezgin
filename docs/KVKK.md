# KVKK — Kişisel Veri Envanteri

> **Durum:** Taslak, 2026-12-11 (B adımı sonrası güncellendi). Kaynak: veritabanı şeması (migration 0001–0066), erişim kuralları (RLS), mobil uygulama ve Edge Function kodu.
> Bu belge hukuki görüş değildir. Hukuki sebep ve saklama süresi sütunları **öneridir**. KVKK alanında uzman bir hukukçu kontrol etmelidir.
> Kod ya da şema değiştikçe bu belge güncellenir (yeni tablo eklenince §3'e satır eklenir).

## 1. Kısaltmalar

- **Hukuki sebepler (KVKK m.5/2 ve m.5/1):**

  | Kısaltma | Anlamı |
  |---|---|
  | `S` | Sözleşmenin kurulması/ifası (m.5/2-c): kullanıcının istediği hizmeti sunmak |
  | `Y` | Hukuki yükümlülük (m.5/2-ç) |
  | `H` | Hakkın tesisi, kullanılması veya korunması (m.5/2-e) |
  | `M` | Meşru menfaat (m.5/2-f): güvenlik, kötüye kullanımı önleme, moderasyon |
  | `R` | Açık rıza (m.5/1) |
  | `A` | Kişinin kendisinin alenileştirdiği veri (m.5/2-d) |

- **Kim görür:**
  - **Sahip:** kullanıcının kendisi.
  - **Yönetici:** `admin` rolündekiler (web yönetim sitesi).
  - **Sunucu:** kullanıcıya gösterilmez; yalnızca sunucu fonksiyonları kullanır.
- **Erişim kuralı:** Her tabloda RLS açıktır. "Yalnızca RPC" yazan tablolara istemci doğrudan erişemez. Bu tablolar yalnızca sunucu fonksiyonlarıyla okunur ve yazılır, ve bu fonksiyonlar çağıranı kontrol eder.
- **İndir:** "Verilerimi indir" dosyasında (`export_my_data`) bulunup bulunmadığı.

## 2. Veri sorumlusu ve veri işleyenler

- **Veri sorumlusu:** Belirlenmedi; **açık karar**. Şahıs mı şirket mi olacağı VERBİS yükümlülüğünü ve metinlerdeki iletişim bilgisini belirler.
- **Veri işleyenler:** §4'teki servisler. Her biriyle veri işleme sözleşmesi (DPA) gerekir.

## 3. Envanter

### 3.1 Hesap ve kimlik

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| E-posta | Kayıt ekranı | `auth.users` (Supabase Auth) | Sahip, yönetici | Giriş, doğrulama, şifre sıfırlama | S | Hesap silinene kadar | Aynı | ✅ |
| Şifre özeti | Kayıt / şifre sıfırlama | `auth.users` (bcrypt) | Kimse | Giriş | S | Hesap silinene kadar | Aynı | — |
| Oturum anahtarları | Giriş | Cihaz: SecureStore (`secureSessionStorage`) | Cihaz | Oturumu açık tutmak | S | Çıkışa kadar | Aynı | — |
| Onaylar ve beyanlar (koşullar, aydınlatma metninin gösterildiği, 18 yaş beyanı, yurt dışı aktarım; sürüm ve tarih) | Kayıt ekranı; Ayarlar → Onaylarım | `consents` | Sahip | Onayların ispatı | Y / H | Hesap silinince siliniyor | **Hukukçuya sor:** ispat için silmeden sonra da bir süre saklanmalı mı? | ✅ |
| Rol (gezgin, moderatör, yönetici) | Sunucu | `user_roles` | Sahip, yönetici | Yetkilendirme | S / M | Hesap silinene kadar | Aynı | ✅ |
| IP adresi, istek kayıtları | Her istek | Supabase platform kayıtları | Proje sahibi (Supabase paneli) | Güvenlik, hata ayıklama | M | Supabase planına bağlı (**doğrulanmalı**) | Plan süresi; metinde belirtilmeli | — |

### 3.2 Profil

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| Kullanıcı adı, görünen ad | Profil oluştur / düzenle | `profiles` | Herkes (gizli profilde de) | Topluluk kimliği | S / A | Hesap silinene kadar | Aynı | ✅ |
| Ad, soyad | Ad ekranı (`name-setup`) | `profile_names` | Yalnızca sahip ve yönetici | Hesap sahibini tanıma | S | Hesap silinene kadar | Aynı | ✅ |
| Profil ve kapak fotoğrafı | Profil düzenle | `avatars` bucket (**herkese açık bağlantı**), `profiles.avatar_path` / `cover_path` | Herkes | Profil | S / A | Hesap silinene kadar; yetim dosyalar gece temizleniyor | Aynı | ✅ (yol) |
| Doğum tarihi (isteğe bağlı) | Profil düzenle | `profiles.birth_date` | Sahip. Başkaları yalnızca yaşı görür, `show_age` açıksa ve profil görünürse | 18+ kontrolü, yaş gösterimi | S / R | Hesap silinene kadar | Aynı. **Öneri:** doğum tarihi yerine kayıtta "18 yaşından büyüğüm" beyanı | ✅ |
| Şehir, hakkımda, diller, seyahat biçimleri, ilgi alanları, beceriler, profil bağlantıları | Profil düzenle | `profiles` | Herkes; gizli profilde şehir yalnızca onaylı takipçiler | Topluluk profili | S / A | Hesap silinene kadar | Aynı | ✅ |
| Gizlilik ayarları (gizli profil, çevrimiçi, yaş, okundu, mesaj izni, istatistik görünürlüğü) | Ayarlar | `profiles` | Sahip | Tercihleri uygulamak | S | Hesap silinene kadar | Aynı | ✅ |
| Son görülme zamanı | Otomatik | `profiles.last_seen_at` | `show_online` açıksa başkaları "çevrimiçi" bilgisini görür | Çevrimiçi göstergesi | S | Sürekli üzerine yazılıyor | Aynı | ✅ |
| Güven puanı, kısıtlama ve askı tarihleri | Sunucu (moderasyon) | `profiles` | Sahip (yalnızca kısıt uyarısı), yönetici | Topluluk güvenliği | M | Hesap silinene kadar | Aynı | ✅ |
| Doğrulama başvurusu (not, istatistik özeti) | Doğrulama ekranı | `verification_requests` (yalnızca RPC) | Sahip, yönetici | Rozet vermek | S | Hesap silinene kadar | Karardan 1 yıl sonra | ✅ |

### 3.3 Sosyal

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| Takip ilişkileri, istekler | Profil | `follows` | İki taraf; listeler profil görünürlüğüne göre | Sosyal ağ | S | İlişki ya da hesap silinene kadar | Aynı | ✅ |
| Engellemeler | Profil menüsü | `blocks` | Yalnızca engelleyen | Kullanıcı güvenliği | S / M | Kaldırılana kadar | Aynı | ✅ |
| Kişisel hedefler (tür, dönem, hedef sayı) | Profil → Hedefler | `user_goals` | Yalnızca sahibi | Kişisel motivasyon | S | Hesap silinene kadar (hesapla birlikte silinir) | Aynı | ✅ |
| Paylaşımlar (metin, etiket, rota kartı) | Paylaşım oluştur | `posts`, `post_tags` (yalnızca RPC) | Profil görünürlüğüne göre | Topluluk içeriği | S / A | Silinene kadar | Aynı | ✅ |
| Paylaşım fotoğraf ve videoları | Paylaşım oluştur | `post-media`, `post-videos` bucket (özel, süreli bağlantı), `post_media` | Profil görünürlüğüne göre; videolar yönetici onayından sonra | Topluluk içeriği | S / A | Silinene kadar; yetim dosyalar gece temizleniyor | Aynı | ✅ |
| Yorumlar, beğeniler | Paylaşım | `post_comments`, `post_likes`, `comment_likes` | Paylaşımı görebilenler | Etkileşim | S | Silinene kadar | Aynı | ✅ |

### 3.4 Konum ve yolculuk (en hassas grup)

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| Anlık konum (haritada "konumum") | Harita (ön planda izin) | **Yalnızca cihaz**; sunucuya gönderilmez | Cihaz | Haritada göstermek, hava durumu, yakındaki yerler | S | Bellekte; son konum cihazda önbellekte | Aynı | — |
| Hava durumu için konum | Hava durumu / bilgi şeridi | `weather` Edge Function → `weather_cache.cell` (~1 km'ye yuvarlanmış, **kullanıcıyla ilişkisiz**) | Sunucu | Hava durumu | S | Önbellek süresi | Aynı | — |
| Konum paylaşımları (kime, ne zamana kadar, kesin/yaklaşık) | Konum paylaşımı ekranı | `location_shares` (yalnızca RPC) | Sahip ve izleyen | Karşılıklı takipçilerle süreli paylaşım | S. **Hukukçuya sor:** R gerekir mi? | Süre dolsa da satır kalıyor | Süre dolduktan 30 gün sonra sil | ✅ |
| Son paylaşılan konum | Paylaşım açıkken / rotalı yolculukta | `last_locations` (yalnızca RPC). Yaklaşık paylaşımda sunucu ~1 km'ye yuvarlıyor | Paylaşım yapılan kişiler; rotalı yolculukta rota üyeleri | Canlı konum | S | Paylaşım ya da yolculuk bitince siliniyor | Ayrıca 24 saat güncellenmezse sil | ✅ |
| Yolculuk özeti (başlangıç, bitiş, mesafe, süre, rota) | Yolculuk | `journeys` | Yalnızca sahip. İstatistikler `show_travel_stats` ile özet olarak | Kişisel seyahat kaydı, istatistik | S | Kullanıcı silene kadar | Aynı | ✅ |
| **Yolculuk konum noktaları** (enlem, boylam, zaman, doğruluk) | Yolculuk (yalnızca uygulama açıkken) | Önce cihaz (`journeys/store.ts`, AsyncStorage), sonra `journey_points` | Yalnızca sahip | Yolculuk izini çizmek, mesafe hesaplamak | S. **Hukukçuya sor:** ayrıntılı konum geçmişi için R gerekir mi? | **Süresiz** | Karar verildi: "İzimi sakla" varsayılan kapalı (`keep_track`); iz saklanmazsa noktalar sunucuya hiç gönderilmez. Saklanan iz kullanıcı silene kadar kalır | ✅ |
| Ziyaret edilen yerler (tarihiyle) | Yer kartı | `visited_places` | Sahip. İl haritası ve istatistik özeti `show_travel_stats` ile | Kişisel ziyaret kaydı | S | Kullanıcı kaldırana kadar | Aynı | ✅ |
| Kaydedilen yerler | Yer kartı | `saved_places` | Sahip | Listem | S | Kaldırılana kadar | Aynı | ✅ |
| Çevrimdışı harita paketleri (bölge) | Rota sayfası | Yalnızca cihaz | Cihaz | Çevrimdışı kullanım | S | Kullanıcı silene kadar | Aynı | — |

### 3.5 Rotalar

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| Rota (başlık, tarihler, seyahat türü, notlar) ve duraklar (konum, tarih, not) | Rota düzenle | `routes`, `route_stops` | Sahip ve rota üyeleri | Seyahat planı | S | Silinene kadar | Aynı | ✅ |
| Rota üyelikleri, davetler | Rota kişileri | `route_members` (yalnızca RPC) | Rota üyeleri | Ortak planlama | S | Silinene kadar | Aynı | ✅ |
| Kontrol listesi, bütçe | Rota sayfası | `route_checklists`, `route_checklist_items`, `route_budget_items` | Sahip ve rota üyeleri | Planlama | S | Silinene kadar | Aynı | ✅ |
| Ekipman ve bakım kayıtları | Ekipman ekranı | `equipment`, `equipment_maintenance` | Yalnızca sahip | Bakım hatırlatıcısı | S | Silinene kadar | Aynı | ✅ |

### 3.6 Mesajlaşma

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| Sohbetler, istekler, okundu bilgisi | Mesajlar | `conversations`, `conversation_members` | İki taraf | İletişim | S | Hesap silinene kadar | Aynı | ✅ |
| Mesaj metni | Sohbet | `messages` | Sohbet üyeleri; şikâyet edilirse yönetici (şikâyet anındaki kopya) | İletişim | S | Silinen mesajın metni boşaltılıyor; diğerleri süresiz | **Karar gerekli** (ör. hesap süresince) | ✅ (gönderilenler) |
| Mesajdaki fotoğraf | Sohbet | `message-photos` bucket (özel), EXIF temizlenmiş | Sohbet üyeleri | İletişim | S | Mesaj ya da hesap silinene kadar | Aynı | ✅ |
| Mesajdaki konum | Sohbet → "konum gönder" | `messages.lat/lng` | Sohbet üyeleri | Kullanıcının bilerek gönderdiği konum | S | Süresiz | Mesajla birlikte | ✅ |

### 3.7 Yerler ve katkılar

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| Yer önerileri (konum, açıklama, kaynak, hassasiyet) | Yer ekle | `place_submissions` | Sahip, moderatör/yönetici | Haritaya yer eklemek | S | Silinene kadar | Karardan 1 yıl sonra (onaylı yerin kaydı kalır) | ✅ |
| Onaylanan yerler (`created_by`) | Moderasyon | `places` | Herkes (yer). Ekleyenin kimliği gösterilmiyor | Harita içeriği | S / M | Hesap silinince ekleyen bağlantısı kopuyor (anonim) | Aynı | ✅ |
| Yer fotoğrafları | Yer kartı / yer ekle | `place-photos` bucket (özel), EXIF temizlenmiş | Onaydan sonra herkes | Harita içeriği | S / A | Silinene kadar | Aynı | ✅ |
| Değerlendirmeler (puan, metin, anonim seçeneği) | Yer kartı | `place_reviews` | Yayınlanınca herkes; anonimse ad gizli | Topluluk bilgisi | S / A | Silinene kadar | Aynı | ✅ |
| "Açık mı?" bildirimleri | Yer kartı | `place_status_checks` (yalnızca RPC) | Toplu sonuç herkese | Güncel bilgi | M | Süresiz | 90 gün | ✅ |
| Yer bildirimleri (hata ya da kapanma) | Yer kartı | `place_reports` | Sahip, yönetici | Bilgi doğruluğu | M | Süresiz | Çözümden 1 yıl sonra | ✅ |

### 3.8 Bildirimler

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| Uygulama içi bildirimler | Sunucu | `notifications` | Sahip | Bilgilendirme | S | **Süresiz** | 90 gün | ✅ |
| Telefon bildirim anahtarı (push token), platform, uygulama dili (`tr`/`en`, bildirim metninin dili; 2026-12-11) | İzin verilince; dil uygulama dili değişince | `push_tokens` (yalnızca RPC) | Sunucu | Telefona bildirim | S / R (işletim sistemi izni) | Çıkış ya da hesap silinene kadar | Aynı; geçersiz anahtar silinir | — |
| Gönderilecek bildirim kuyruğu | Sunucu | `push_outbox` | Sunucu | Gönderim | S | **Süresiz** | Gönderimden 7 gün sonra | — |
| Bildirim tercihleri, önizleme gizleme | Ayarlar | `profiles.push_prefs`, `push_show_preview` | Sahip | Tercihler | S | Hesap süresince | Aynı | ✅ |

### 3.9 Güvenlik, moderasyon, destek

| Veri | Toplandığı yer | Saklandığı yer | Kim görür | Amaç | Hukuki sebep (öneri) | Şu anki saklama | Önerilen saklama | İndir |
|---|---|---|---|---|---|---|---|---|
| İçerik ve kullanıcı şikâyetleri (içerik kopyası dahil) | Şikâyet ekranı | `content_reports` (yalnızca RPC) | Şikâyet eden (durum), yönetici | Moderasyon | M / Y | Süresiz | Çözümden 1 yıl sonra (**hukukçuya sor**) | ✅ |
| Moderasyon kayıtları | Sunucu | `moderation_logs` (yalnızca ekleme) | Yönetici ve moderatör | Denetim izi | M / H | Süresiz | 2 yıl (**hukukçuya sor**) | — |
| KVKK başvuruları (tür, açıklama, yanıt, son tarih = 30 gün) | Ayarlar → KVKK başvurusu | `data_requests` (yalnızca RPC ile yazılır) | Sahip, yönetici | KVKK m.11 başvurularını yanıtlamak | Y | Hesap silinene kadar | **Hukukçuya sor:** ispat için silmeden sonra da saklanmalı mı? | ✅ |
| Hız sınırı olayları | Sunucu | `rate_limit_events` | Sunucu | Kötüye kullanımı önleme | M | **Süresiz** | 30 gün | — |
| Hata bildirimi (açıklama, cihaz modeli, işletim sistemi, uygulama sürümü, ekran görüntüsü) | Geri bildirim ekranı | `feedback_reports`, `feedback` bucket (özel) | Sahip, yönetici | Destek | M / S | Süresiz | Çözümden 1 yıl sonra | ✅ |
| Otomatik hata kayıtları (hata metni, kod konumu, ekran yolu, uygulama ve güncelleme sürümü, platform, işletim sistemi, cihaz modeli) | Uygulama kendiliğinden (`features/errors/reporter.ts`) | `client_errors`; gönderilemeyenler cihazda en çok 20 kayıt / 7 gün | Yalnızca yönetici | Hata ayıklama, hizmet güvenliği | M | — | 90 gün | ✅ Kullanıcıyla ilişkilendirilmez (tabloda kullanıcı sütunu yok; kimlik yalnızca istek sınırı için `rate_limit_events`'te 30 gün). E-posta, anahtar, koordinat ve kayıt kimlikleri cihazda silinir. Misafirlerin hataları gönderilmez |

### 3.10 Yalnızca cihazda tutulanlar (sunucuya gitmez)

| Veri | Yer | Not |
|---|---|---|
| Acil durum kişileri (ad, telefon) | SecureStore, yalnızca bu cihaz (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`) | Sunucuya hiç gönderilmez; aydınlatma metninde bu belirtilmeli |
| Yolculuk taslağı ve gönderilmeyi bekleyen noktalar | AsyncStorage (`journeys/store.ts`) | Senkronizasyondan sonra sunucuya gider (§3.4) |
| Tema, son konum önbelleği, günlük zirve verisi | AsyncStorage | Kişisel veri sayılabilir (son konum); cihazda kalır |
| Çevrimdışı haritalar | Dosya sistemi | Hangi bölgelerin indirildiği seyahat planını ele verebilir; cihazda kalır |
| Çevrimdışı açılış kopyası: kendi profil satırı, ad-soyad, kendi rotaları (duraklar, notlar, bütçe dahil) | Dosya sistemi (`offline-query-cache.json`, `features/app/offlineCache.ts`) | Sunucudaki verinin kopyası; internetsiz açılış için. Yalnızca aynı kullanıcıya geri yüklenir, 30 günden eskisi kullanılmaz, çıkışta ve hesap silmede silinir |

## 3.11 Onaylanan saklama süreleri (C, 2026-12-11)

Her gece 02:41'de `private.purge_expired_data()` süresi dolan kayıtları kalıcı olarak siler (migration 0069). Ekran görüntüleri 03:17'deki `storage-cleanup` ile silinir. Yukarıdaki tablolarda "Önerilen saklama" sütununun bu satırlara karşılık gelen değerleri artık uygulanıyor.

| Veri | Süre |
|---|---|
| Gönderilmiş telefon bildirimi kuyruğu (`push_outbox`) | 7 gün |
| Hız sınırı olayları (`rate_limit_events`) | 30 gün |
| Uygulama içi bildirimler (`notifications`) | 90 gün |
| Konum paylaşımları (`location_shares`) | Bitişinden 30 gün sonra |
| Son paylaşılan konum (`last_locations`) | 24 saat güncellenmezse |
| "Açık mı?" bildirimleri (`place_status_checks`) | 90 gün |
| Kapanmış hata bildirimleri ve ekran görüntüleri, yer bildirimleri | Kapanıştan 1 yıl sonra |
| Otomatik hata kayıtları | 90 gün |
| Eski kullanıcı adı (`username_holds`; değişiklikten sonra başkası alamasın diye) | 30 gün (migration 0073) |
| Karara bağlanmış doğrulama başvuruları | Karardan 1 yıl sonra |
| Yolculuk izi (`journey_points`) | "İzimi sakla" artık **varsayılan kapalı**. Saklanan iz kullanıcı silene kadar kalır |
| Şikâyetler, moderasyon kayıtları, KVKK başvuruları, onaylar | Hukukçu görüşüne kadar süresiz |

## 4. Üçüncü taraflar ve yurt dışına aktarım

| Servis | Rolü | Giden veri | Konum | KVKK m.9 | Durum |
|---|---|---|---|---|---|
| Supabase (veritabanı, Auth, dosya, Edge Function) | Veri işleyen | §3'teki sunucu verilerinin tamamı | AB (Frankfurt) | Yurt dışı aktarım | Kayıtta açık rıza alınıyor. **Öneri:** standart sözleşme (Supabase DPA) ve Kurul'a bildirim; hukukçu |
| Expo push servisi (650 Industries) | Veri işleyen | Push token, bildirim başlığı ve metni (gönderen adı, açıksa mesaj önizlemesi) | ABD | Yurt dışı aktarım | Aydınlatma ve aktarım metni taslaklarında |
| Apple APNs / Google FCM | Bildirim altyapısı | Bildirim içeriği, cihaz anahtarı | ABD | Yurt dışı aktarım | Aydınlatma ve aktarım metni taslaklarında |
| Expo EAS Update | Uygulama güncellemesi | Cihaz IP'si, uygulama sürümü | ABD | Yurt dışı aktarım (yalnızca teknik veri) | Taslak metinlerde. Mağaza sürümünde de kullanılacaksa değerlendirilmeli |
| OpenFreeMap (harita görselleri) | Bağımsız hizmet | Cihaz IP'si, görüntülenen harita bölgesi (dolaylı olarak kullanıcının bulunduğu ya da baktığı yer) | AB (**doğrulanmalı**) | Yurt dışı aktarım olabilir | Taslak metinlerde (`docs/legal/`) |
| Photon / komoot (yer ve adres arama) | Bağımsız hizmet | Arama metni, cihaz IP'si | Almanya | Yurt dışı aktarım | Taslak metinlerde (`docs/legal/`) |
| jsDelivr (harita kütüphanesi) | CDN | Cihaz IP'si | Küresel | Yalnızca teknik veri | Taslak metinlerde (`docs/legal/`) |
| MET Norway (hava durumu) | Bağımsız hizmet | ~1 km'ye yuvarlanmış koordinat; istek Supabase sunucusundan gider, kullanıcı IP'si gitmez | Norveç | Kişisel veri sayılmayabilir (ilişkisiz hücre) | Metinde kısaca belirtilmeli |
| Google Haritalar / Apple Haritalar | Kullanıcının açtığı harici uygulama | Yol tarifindeki durak koordinatları | ABD | Kullanıcının kendi eylemi | Metinde belirtilmeli |
| GitHub Pages (web yönetim sitesi) | Barındırma | Yöneticilerin IP'si | ABD | Yalnızca yöneticiler | Düşük öncelik |
| E-posta gönderimi | Supabase'in yerleşik e-posta servisi (yayından önce SMTP servisine geçilecek) | E-posta adresi | AB / seçilecek servise göre | Yurt dışı aktarım | SMTP seçilince eklenecek |

Uygulamada **analitik, reklam ya da hata izleme SDK'sı yok** (bağımlılık listesi 2026-12-11'de kontrol edildi).

## 5. Hesap silindiğinde

- Ayarlar → Hesabı sil. Silme **beklemesiz, hemen** yapılır (`delete-account` Edge Function).
  - `SECURITY.md` §7'de yazan 30 günlük bekleme uygulanmadı; bu fark hukukçuya bildirilmeli.
- Tablolar zincirleme silinir; kullanıcının dosyaları depolamadan kaldırılır.
- Onaylanmış yerler kalır, ekleyenle bağlantısı kopar (anonim).
- Moderasyon kayıtlarında işlemi yapanın kimliği boşaltılır.
- Şikâyetler, yer bildirimleri ve hata bildirimleri kalır, ancak bildirenin kimliği boşaltılır.
  - Şikâyet edilen kullanıcı hesabını silerse ona ait şikâyetler de silinir.
  - Şikâyet anındaki içerik kopyası (`snapshot`) kalmaya devam eder; bu kopya hukukçuya sorulmalı.
- **Açık konular:**
  - Supabase yedeklerinde silinen verinin ne kadar kaldığı (plana bağlı) aydınlatma metninde belirtilmeli.
  - Onay kayıtları (`consents`) da siliniyor; ispat yükümlülüğü açısından hukukçuya sorulmalı.

## 6. Tespit edilen eksikler ve sıradaki işler

| # | Eksik | İş | Kim |
|---|---|---|---|
| 1 | Aydınlatma metni yalnızca hesap ve profil verisini sayıyor; konum, yolculuk, mesaj, bildirim ve üçüncü taraflar eksik | ✅ Taslak hazır: `docs/legal/aydinlatma-metni.md` (sürüm `2026-12-draft`, uygulamada da gösteriliyor). ⏳ Köşeli parantezli yerler ve hukukçu notları bekliyor | Claude taslak, hukukçu son hâl |
| 2 | Aydınlatma "okudum" kutusu rıza gibi kaydediliyor; yurt dışı aktarım rızası üyelik şartı | ✅ Aydınlatma metni artık bir bağlantı (gösterildiği sürümle "bilgilendirildi" olarak kaydediliyor). ⏳ Aktarım yöntemi hukukçuyla belirlenecek | B + hukukçu |
| 3 | Rıza geri çekme ekranı yok | ✅ Ayarlar → Onaylarım: tarih ve sürüm görünür; aktarım rızası geri çekilince hesap silme akışı açılır | B |
| 4 | "Verilerimi indir" eksik | ✅ `export_my_data` tamamlandı (migration 0068): ad-soyad, yolculuk noktaları, ekipman, konum paylaşımları, rota üyelikleri, sohbetler, bildirimler, şikâyetler, geri bildirimler, KVKK başvuruları vb. | B |
| 5 | 18+ yalnızca doğum tarihi girilirse kontrol ediliyor | ✅ Kayıtta zorunlu "18 yaşını doldurdum" beyanı (`age_confirmation`). Eski hesaplar Onaylarım'dan ekleyebilir | B |
| 6 | KVKK başvuru yolu yok | ✅ Ayarlar → KVKK başvurusu. Son tarih 30 gün; yönetim sitesinde "KVKK başvuruları"; yanıt uygulamada görünür ve bildirim olarak gider | B |
| 7 | Saklama süreleri yok | ✅ Proje sahibi onayıyla (2026-12-11) her gece 02:41'de `private.purge_expired_data()` çalışıyor (migration 0069). Silinmeyenler (şikâyet, moderasyon, KVKK başvurusu, onay) hukukçu görüşü bekliyor | C |
| 8 | Yönetici hesaplarında iki adımlı doğrulama yok | ⚠️ 2026-12-15 proje sahibi kararıyla KALDIRILDI (migration 0080); aşağıdaki açıklama tarihsel: Supabase TOTP. Yönetici ve moderatör yetkisi yalnızca iki adımı tamamlamış (aal2) oturumda geçerli: `private.has_role`, migration 0070. Kurulum web sitesinde QR ile; uygulamada Yönetim'e girerken kod isteniyor. Telefon kaybolursa: Supabase panelinde Authentication → Users → kullanıcı → MFA faktörünü sil | D |
| 9 | İhlal müdahale prosedürü yok (Kurul'a 72 saat içinde bildirim) | `SECURITY.md`'ye prosedür | Claude taslak |
| 10 | Paylaşım kuralları: üçüncü kişilerin görüntüleri, hassas doğal alanlar | Kullanım Koşulları + topluluk kuralları | Hukukçu + proje sahibi |
| 11 | Veri sorumlusu, VERBİS, DPA'lar | Karar ve sözleşmeler | Proje sahibi + hukukçu |

## 7. Hukukçuya sorulacaklar

1. Yurt dışı aktarım (Supabase AB, Expo ABD) için açık rıza mı, standart sözleşme ve Kurul'a bildirim mi?
2. Yolculuk konum noktaları ve konum paylaşımı için sözleşmenin ifası yeterli mi, açık rıza gerekli mi?
3. Hesap silindikten sonra onay kayıtları, şikâyetler ve moderasyon kayıtları ne kadar saklanmalı?
4. 5651 sayılı Kanun kapsamında "yer sağlayıcı" olarak trafik kaydı (IP, zaman) tutma yükümlülüğümüz var mı? Varsa saklama süresi ne?
5. VERBİS kaydı gerekiyor mu (veri sorumlusunun yapısına göre)?
6. Doğum tarihi yerine "18 yaşından büyüğüm" beyanı yeterli mi?
7. Yasal metinlerin İngilizce çevirisi (`docs/legal/en/`, uygulamada İngilizce seçildiğinde gösterilir) bilgi amaçlıdır; başında "bağlayıcı metin Türkçedir" notu var. Bu yaklaşım yeterli mi? İngilizce kullanan yabancı kullanıcılar için onayların Türkçe metne verilmesi sorun yaratır mı? Çeviri, Türkçe metin kesinleşince birlikte gözden geçirilmeli.
