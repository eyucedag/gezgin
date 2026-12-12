# Gezgin — Kişisel Verilerin Yurt Dışına Aktarılmasına İlişkin Açık Rıza Metni

> **TASLAK — hukuki inceleme bekliyor.** Sürüm: `2026-12-draft` (uygulamadaki `LEGAL_VERSIONS.cross_border_transfer`; değişince artırılır).
> Kaynaklar: `docs/KVKK.md` §4 ve `docs/legal/aydinlatma-metni.md` §5. Üçü birlikte güncellenir.
> Uygulamadaki metin (`translation.json` → `legal.cross_border_transfer.body`) bu belgeden üretilir.
> Bugün kayıtta bu metin için **zorunlu** açık rıza alınıyor. Aktarım dayanağı hukukçu tarafından belirlenecek; sondaki notlara bakın.

---

Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 9. maddesi kapsamında, kişisel verilerinin yurt dışına aktarılması hakkında seni bilgilendirmek ve bu aktarım için açık rızanı almak amacıyla hazırlanmıştır. Kişisel verilerinin nasıl işlendiğinin tamamı KVKK Aydınlatma Metni'nde anlatılır.

## Neden yurt dışına aktarım gerekiyor?

Gezgin'in sunucuları Türkiye dışındadır. Hesabının, profilinin, paylaşımlarının, mesajlarının ve uygulamada kaydettiğin diğer bilgilerin saklanabilmesi ve hizmetin çalışabilmesi için bu verilerin yurt dışındaki hizmet sağlayıcılarda işlenmesi gerekir.

## Hangi veriler, kime, hangi ülkeye aktarılıyor?

**Supabase Inc.** (barındırma, veritabanı, kimlik doğrulama, dosya depolama)
- **Ülke:** Avrupa Birliği, Frankfurt (Almanya) veri merkezi. Sağlayıcı ABD merkezli bir şirkettir.
- **Veriler:** Sunucularımızda tutulan tüm kişisel verilerin:
  - hesap ve profil bilgileri, onay kayıtları
  - paylaşımlar, yorumlar, fotoğraf ve videolar
  - mesajlar
  - rotalar, yolculuklar ve konum paylaşımları
  - ziyaret ve kayıtlı yerler
  - bildirimler, şikâyet ve destek kayıtları
- **Amaç:** Hizmetin sunulması ve verilerin güvenli biçimde saklanması.

**650 Industries, Inc. (Expo)**
- **Ülke:** ABD.
- **Veriler:**
  - telefon bildirimleri için cihazının bildirim anahtarı
  - bildirimin başlığı ve metni (gönderen adı; Ayarlar'dan kapatmadıysan mesaj önizlemesi)
  - uygulama güncellemesi indirirken cihazının IP adresi ve uygulama sürümü
- **Amaç:** Telefon bildirimlerini göndermek ve uygulama güncellemelerini sunmak.

**Apple Inc. / Google LLC**
- **Ülke:** ABD.
- **Veriler:** Bildirim anahtarı ve bildirim içeriği.
- **Amaç:** Bildirimi cihazına ulaştırmak (Apple ve Google bildirim altyapısı).

**[E-POSTA SERVİSİ — seçilecek]**
- **Ülke:** [ÜLKE].
- **Veriler:** E-posta adresin.
- **Amaç:** Hesap doğrulama ve şifre sıfırlama e-postaları.

Ayrıca uygulamayı kullanırken cihazın bazı hizmetlere doğrudan bağlanır. Bu hizmetler cihazının IP adresini ve isteğin içeriğini görür:
- **Harita görselleri (OpenFreeMap):** Haritada baktığın bölge
- **Yer ve adres arama (Photon, komoot GmbH, Almanya):** Arama metnin
- **Harita yazılımı (jsDelivr):** Teknik bağlantı bilgisi

## Hangi önlemler alınıyor?

- Verilerin aktarım sırasında şifrelenir (HTTPS/TLS). Sunucuda diskte şifreli saklanır.
- Veritabanında her tabloda erişim kuralları vardır. Her kullanıcı yalnızca görmeye yetkili olduğu verilere erişebilir.
- Yönetici erişimi iki adımlı doğrulama gerektirir.
- Hizmet sağlayıcılarla [VERİ İŞLEME SÖZLEŞMESİ / STANDART SÖZLEŞME — hukukçu belirleyecek] yapılır.

## Rızanı vermezsen ya da geri çekersen ne olur?

Gezgin'in bütün verileri yurt dışındaki sunucularda tutulduğu için bu aktarım olmadan hesap oluşturulamaz ve hizmet sunulamaz.

Rızanı istediğin zaman Ayarlar → Onaylarım bölümünden geri çekebilirsin. Rızanı geri çekmek, hesabının ve kişisel verilerinin silinmesi anlamına gelir. Silmeden önce verilerinin bir kopyasını Ayarlar → Verilerimi indir ile alabilirsin. Geri çekme, o tarihe kadar yapılmış aktarımları etkilemez.

KVKK kapsamındaki diğer hakların ve başvuru yolların için KVKK Aydınlatma Metni'ne bakabilirsin.

---

## Hukukçuya notlar (kullanıcıya gösterilmez)

1. **Aktarım dayanağı:** 2024 değişikliğiyle (7499 sayılı Kanun) m.9'da sıralama değişti:
   - Önce yeterlilik kararı gerekir. AB veya ABD için yeterlilik kararı yok.
   - Yoksa uygun güvenceler gelir: standart sözleşme imzalanır ve 5 iş günü içinde Kurul'a bildirilir.
   - Açık rıza ise yalnızca "arızi" aktarımlar için istisnai bir yol olarak kaldı.

   Gezgin'in aktarımı sürekli ve hizmetin temeli. Bu yüzden standart sözleşme yolu daha uygun görünüyor. Değerlendirilmeli:
   - Bu metin "açık rıza metni" olarak mı kalmalı, yoksa yalnızca bilgilendirmeye mi dönüşmeli?
   - Sonuç ne olursa olsun kayıt ekranındaki kutu ve `consents.cross_border_transfer` kaydı buna göre değiştirilecek.
2. **Hizmet şartı olarak rıza:** Açık rızanın hizmetin ön şartı yapılması, rızanın "özgür irade" unsurunu zayıflatabilir. Bu not 1. maddeyle birlikte değerlendirilmeli.
3. **Supabase:** Veri merkezi AB'de, ama sağlayıcı ABD şirketi. ABD'den destek erişimi ve alt işleyenler (AWS) DPA'da kontrol edilmeli.
4. **Expo ve Apple/Google:** Bildirim içeriği ABD'ye gidiyor. Mesaj önizlemesi kullanıcı tarafından kapatılabiliyor.
5. **Doğrudan bağlanılan servisler:** OpenFreeMap, Photon ve jsDelivr kullanıcı cihazından doğrudan çağrılıyor. Bunların "aktarım" mı, bağımsız veri sorumlusu mu sayılacağı ve metinde nasıl ele alınacağı değerlendirilmeli. OpenFreeMap'in sunucu konumu teyit edilmeli.
