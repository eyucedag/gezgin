# Gezgin Ekosistemi — Güvenlik ve Gizlilik Mimarisi

> **Durum:** Aşama 0 — **onaylandı (2026-11-29)**. Bu doküman hukuki danışmanlık değildir. KVKK/GDPR uyumu için yayın öncesi bir uzman görüşü alınmalıdır.

## 1. İlkeler
1. **Varsayılan olarak reddet:** Her tabloda RLS açıktır. Politikası olmayan tabloya erişilemez.
2. **İstemci güvenilmezdir:** Durum, rol, puan ve doğrulama alanları yalnızca sunucu fonksiyonlarıyla değişir.
3. **Asgari veri:** Gerekmeyen veri toplanmaz. Kesin konum ve konum geçmişi en kısa sürede silinir.
4. **Gizli anahtar istemcide bulunmaz:** Mobil uygulamada yalnızca Supabase URL'si ve publishable/anon anahtarı yer alır. `service_role`/secret anahtar ile üçüncü taraf API anahtarları yalnızca Edge Function secret'larında tutulur.

## 2. Kimlik Doğrulama ve Oturum
- Supabase Auth: e-posta + şifre (minimum 10 karakter, sızdırılmış şifre kontrolü varsa açık), zorunlu e-posta doğrulama, PKCE akışı.
- Oturum token'ları `expo-secure-store` ile şifreli saklanır. SecureStore'un değer boyutu sınırı nedeniyle Supabase'in önerdiği "AES anahtarı SecureStore'da, şifreli oturum yerel depoda" deseni uygulanır.
- Kayıt ve şifre sıfırlamada CAPTCHA (Cloudflare Turnstile ücretsizdir ve Supabase tarafından desteklenir) kullanılır.
- (Kaldırıldı 2026-12-15, proje sahibi kararı) Yönetim paneli için TOTP MFA artık yok; bkz. 9a.
- Apple/Google girişi eklenirse aynı e-postalı hesaplar bilinçli bir şekilde bağlanır.

## 3. Yetkilendirme
- Roller `user_roles` tablosunda tutulur. **Custom Access Token Hook** ile JWT'ye `app_roles` claim'i eklenir (performans için). Kritik işlemler yine de veritabanındaki tabloya bakar.
- `assign_role` yalnızca `admin` tarafından çağrılabilir ve her çağrı loglanır. Kullanıcının kendi rolünü değiştirmesi RLS ve kolon yetkileriyle engellenir.
- Engelleme (`user_blocks`) RLS'e dahildir: engelleyen ve engellenen birbirinin profilini, yorumunu, ilanını göremez ve mesaj gönderemez.
- Mesaj gizliliği: `messages` okuma politikası yalnızca `is_conversation_member(conversation_id)` olanlara izin verir. Moderatörler mesajları göremez, **yalnızca bildirilen mesajın kopyasını** görür.
- RLS testleri (pgTAP): her tablo için "yabancı kullanıcı okuyamaz/yazamaz" testleri CI'da çalışır.

## 4. Konum Gizliliği
| Veri | Varsayılan | Saklama |
|---|---|---|
| Canlı konum (`live_locations`) | Kapalı | Paylaşım bitince silinir |
| Konum paylaşımı | Kapalı, süresi zorunlu (≤ 7 gün öneri) | Bitişten 30 gün sonra kayıt silinir |
| Yolculuk ham izi | Kullanıcı seçer | Varsayılan 12 ay (açık karar). Kullanıcı istediği an silebilir |
| Profil konumu | Serbest metin bölge | Koordinat tutulmaz |
| İlan konumu | ~1 km ızgarada yaklaşık | İlan kapanınca 90 gün sonra silinir |
| Hassas yerler | Bulanıklaştırılır veya gizlenir | — |

- Yaklaşık konum **sunucuda** üretilir (`ST_SnapToGrid` + rastgele kaydırma). Kesin değer istemciye gönderilmez.
- Yolculuk izlerinin başlangıç ve bitişindeki 300 m (ev/kamp yeri) paylaşılan rotalarda otomatik kırpılabilir (opsiyon).
- Fotoğraflarda EXIF/GPS istemcide yeniden kodlanarak temizlenir. Sunucu tarafındaki pipeline'da da kontrol edilir.
- Paylaşım aktifken uygulamada sürekli görünür bir gösterge bulunur. Engelleme, paylaşımı anında iptal eder.

## 5. Dosya Yükleme
- Bucket bazında MIME türü ve boyut sınırları (DATABASE_SCHEMA.md §4) uygulanır.
- Storage politikaları yolun ilk parçasını `auth.uid()` ile eşleştirir.
- Dosya adları sunucu tarafında UUID olarak verilir, kullanıcı girdisi dosya adı olarak kullanılmaz.
- SVG ve HTML yüklemeleri reddedilir.
- Özel bucket'lardaki dosyalara kısa süreli (5–60 dk) signed URL'lerle erişilir.

## 6. Kötüye Kullanım Önleme
- **Rate limiting** (Postgres fonksiyonu + `rate_limit_events`). Önerilen limitler:
  - Konum başvurusu: 10/gün (doğrulanmış kullanıcı 30)
  - Mesaj isteği: 10/gün
  - Mesaj: 30/dk
  - Yorum: 20/saat
  - İlan: 5/gün
  - Bildirme: 30/gün
- Yeni hesaplara ilk 72 saat daha düşük limit uygulanır.
- Edge Functions'ta IP bazlı sınır uygulanır (geocode/routing proxy).
- Kullanıcı içeriği **güvenilmeyen veridir:** blog gövdesi HTML değil yapısal JSON olarak saklanır ve render edilir. Bağlantılar `https` kontrolünden geçer. Postgres tarafında uzunluk sınırları vardır.
- Yasaklı ürünler listesi (silah, uyuşturucu, korunan türler, kültür varlıkları/tarihi eserler, sahte belgeler vb.) kategori bazında engellenir ve anahtar kelime uyarısıyla desteklenir.

## 7. KVKK / GDPR Tasarımı
- **Aydınlatma metni** ve ayrı ayrı **açık rıza** onayları tutulur (`consents` tablosu, sürüm bilgisiyle): konum, yurt dışına aktarım, pazarlama.
- **Yurt dışına aktarım:** Supabase bölgesi (ör. AB/Frankfurt) Türkiye dışında olduğundan KVKK m.9 kapsamında aktarım mekanizması gerekir. 2024 değişikliğiyle standart sözleşme ve Kurul'a bildirim yükümlülüğü getirildi. **Hukuki görüş gerekir** (açık karar).
- **VERBİS** kaydı yükümlülüğünün kontrol edilmesi gerekir.
- **Veri sahibi hakları:** dışa aktarma (Edge Function, JSON + medya bağlantıları, 30 gün içinde), düzeltme, silme.
- **Hesap silme:** uygulama içinden yapılır (Apple zorunluluğu). 30 gün geri alınabilir bekleme sonrasında kişisel veriler silinir. Onaylı keşifler ve herkese açık katkılar anonimleştirilerek kalabilir (karar). Mesajlar karşı tarafta "silinmiş kullanıcı" olarak görünür.
- **Yaş sınırı:** 18+ önerilir (açık karar).
- **Özel nitelikli veri:** kimlik belgesi ile doğrulama yapılırsa belgeler kısa süre saklanır ve şifreli bucket'ta tutulur. Biyometrik doğrulama yapılmaz.
- **Saklama politikası tablosu** yayın öncesi kesinleştirilir. Bir zamanlanmış görev (`pg_cron`) süresi dolan verileri temizler.

## 8. Uçtan Uca Şifreleme
v1'de mesajlar sunucuda (Supabase, diskte şifreli) saklanır ve RLS ile korunur. E2EE bildirme/moderasyon, çoklu cihaz ve çevrimdışı senkronizasyonla çelişir ve karmaşıklığı ciddi biçimde artırır. Bu yüzden v1 dışı öneriyorum (açık karar).

## 9. Kabul edilmiş Supabase güvenlik denetimi uyarıları
Supabase Security Advisor (2026-11-29) 6 uyarı verdi: `anon/authenticated_security_definer_function_executable`. Bunlar bilinçli tasarım. Proje kuralı gereği rol, onay ve durum alanları yalnızca `SECURITY DEFINER` RPC'lerle değişir. Her fonksiyon çağıranı içeride kontrol eder (`auth.uid()`, `private.has_role('admin')`) ve bu kontroller pgTAP testleriyle doğrulanır.
- `is_username_available`: misafirlerin de çağırması gerekir. Gizli profilleri de görebilmesi için definer'dır ve yalnızca true/false döner.
- `assign_role`, `revoke_role`: yalnızca admin. `anon` çalıştırma izni kaldırıldı (migration 0004).
- `record_consent`, `revoke_consent`: yalnızca kendi kaydı. `anon` izni kaldırıldı.

Yeni bir RPC eklendiğinde bu liste güncellenir. `public` şemasındaki yeni fonksiyonlar varsayılan olarak `anon` tarafından çalıştırılamaz (migration 0004).

## 9a. Yönetici iki adımlı doğrulama (2026-12-11; KALDIRILDI 2026-12-15, migration 0080)
- `admin` ve `moderator` rolleri yalnızca iki adımı tamamlamış oturumlarda (JWT `aal` = `aal2`) geçerlidir (`private.has_role`, migration 0070). Bütün yönetici RPC'leri, RLS ve storage kuralları bu fonksiyondan geçer.
- Yöntem TOTP'dur (Supabase Auth, ücretsiz). Kurulum web yönetim sitesinde QR ile yapılır. Mobil uygulama Yönetim'e girerken kod ister.
- İstemcide `useIsAdmin` / `useIsModerator` da aal2 ister. Doğrulanmamış oturumda yönetici, gezgin gibi davranır.
- **Kurtarma:** Telefon kaybolursa Supabase panelinde Authentication → Users → kullanıcı → MFA faktörü silinir. Sonra web sitesinden yeniden kurulur.
- Testlerde `tests.as_user` aal2 oturumu, `tests.as_user_aal1` yalnızca şifreyle açılmış oturumu taklit eder.

## 10. Denetim
- `moderation_logs` yalnızca ekleme yapılabilen bir tablodur. Rol değişiklikleri, kullanıcı yasaklamaları ve veri dışa aktarma istekleri de loglanır.
- Yayın öncesinde Supabase Security Advisor ve RLS testleri çalıştırılır, bağımlılıklar `npm audit` ile taranır ve sırların repoya girip girmediği kontrol edilir (gitleaks).
