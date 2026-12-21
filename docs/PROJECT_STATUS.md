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

### 2026-12-12 — Tema cilası
- Proje sahibi istedi: mevcut altı tema daha kaliteli olsun; önizlemeyi onayladı, boyutlar değişmesin dedi.
- Yapıldı: renk katmanları, gölgeler, başlık kalınlığı/harf aralığı, ana düğme gölgesi ve basma efekti (`packages/design-tokens`, `components/ui`). Yapılmadı (bilinçli): köşe yuvarlaklığı, boşluk, boyut değişikliği; koyu modda kart kenarına ince ışık çizgisi (boyutu etkilememesi için).
- Test: otomatik testler geçti (kontrast dahil). Telefonda görsel kontrol yapılmadı.

### 2026-12-12 — Sekiz renk teması
- Proje sahibi kararı: eski altı tema yerine kırmızı, sarı, yeşil, mavi, turuncu, pembe, mor, gri (koyu, soğuk tonlu). Varsayılan: Yeşil. Önizleme: `docs/design/theme-eight-preview.html`.
- Test: otomatik testler geçti (82 tasarım değeri testi, kontrast dahil; mobil 353). Telefonda görsel kontrol yapılmadı; sarı tema koyu zeytin-hardal görünür (beyaz yazı okunsun diye).

- 2026-12-12: Sarı tema hardala yaklaştırıldı (yalnızca renk değerleri; design-tokens testleri 82 geçti, tam pnpm check çalıştırılmadı, telefonda bakılmadı).

- 2026-12-12: Sarı/hardal tema proje sahibi kararıyla kaldırıldı (yedi tema). Eski sarı seçim Turuncu temaya eşlenir.

- 2026-12-12: Pastel tema seti uygulandı (7 tema, açık/koyu ayrı). Sınır: açık modda buton ve bağlantı rengi tek renk olduğundan orta tonda kaldı (önizlemedeki pastel buton yok). WCAG AA testleri geçti; telefonda bakılmadı.

- 2026-12-12: Basınç sensörü yoksa yükseklik notuna "GPS tahminidir, onlarca metre sapabilir" eklendi (proje sahibi isteği; Android farkı barometre eksikliğinden).

- 2026-12-12: Yolculuk özeti kartı eklendi (Yeni özellikler 1/5). Test: iz projeksiyonu, ortalama hız, kart bileşeni (jest). Yapılmadı: telefonda paylaşım denemesi (görsel üretimi ve paylaşım sayfası yalnızca cihazda denenebilir), Android paylaşım davranışı.

- 2026-12-12: Rehber ve ipuçları eklendi (Yeni özellikler 2/5; sekiz konu, tr+en). Test: içerik tamlığı (her konuda >=4 bölüm, iki dil), liste ve ayrıntı ekranı. ÖNEMLİ, yapılmadı: ilk yardım, yaban hayatı ve acil durum metinleri genel bilgiye dayanarak yazıldı, bir uzman (doktor/ilk yardım eğitmeni, dağ rehberi) tarafından denetlenmedi; yayın öncesi denetlenmeli. Resmî kaynak (AFAD, Sağlık Bakanlığı) karşılaştırması yapılmadı.
- **Rozetler ve hedefler (2026-12-12):** Kodlandı, uzak veritabanına uygulandı (0075), pgTAP 13 test geçti. Rozet listesi `packages/shared` `BADGES`. Cihazda denenmedi (Y13). Bekleyen: Özellik 3 (yer durumu) proje sahibi kararı bekliyor (durum bildirimi 2026-12-01'de kaldırılmıştı); Özellik 5 (hava uyarısı) eşik değerleri onaylanınca.
- **Hava uyarısı (2026-12-13):** Kodlandı; 0076 uygulandı, `weather-alerts` ve `push` yayında, pgTAP 8 + eşik testi geçti. Eşik sayıları Claude'un önerisi, proje sahibi 'önerilen eşiklerle devam et' dedi (canlı kullanımda ayarlanabilir). Konum: yalnızca rotanın ilk durağının ~1 km hücresi; kişiye ait konum saklanmaz. Cihazda ve gerçek hava koşulunda denenmedi (Y14). Başlangıç tarihi/durak koordinatı olmayan rota uyarı almaz.
- **Yer durumu soruları (2026-12-13):** Proje sahibi 'su akıyor mu' gibi ek durum sorularını İSTEMEDİ; yapılmayacak. Hiçbir kod yazılmadı. Mevcut günlük 'Açık mı?' sorusu ve 'Hatalı bilgi bildir' olduğu gibi kalır.
- **Rehber ve ipuçları kaldırıldı (2026-12-13):** Proje sahibi vazgeçti; ekranlar, metinler ve testler silindi, uzman denetimi listesi de gereksiz kaldı. İlk açılış tanıtımı (`features/intro`) etkilenmedi.
- **Yükseklik (2026-12-13):** `journeys.ascent_m/descent_m` (0077, pgTAP 5), cihazda `elevationStep` süzgeci (15 m eşik, dikey doğruluk ≤ 30 m). Gerçek yürüyüşte denenmedi (Y15); doğruluk telefona göre değişir.
- Yolculuk detay ekranında da tırmanış/alçalış görünür (2026-12-14, Y15 ile denenecek).
- **Düzeltme (2026-12-14):** Yer eklerken kaynak türü 'Açık veri' gibi resmî olmayan bir kaynağa değiştirilince üstteki tüm işaretler siliniyordu; artık yalnızca resmî kaynak gerektiren değerler (ör. 'içilebilir') temizleniyor. Otomatik test yok (form testi bulunmuyor); telefonda denenecek.
- **İçilebilirlik kaldırıldı (2026-12-14):** Katalogdan, formdan, karttan ve metinlerden çıkarıldı; 0078 tanımı sildi (0 kayıt etkilendi). CLAUDE.md kuralı güncellendi. Kodda genel `officialOnlyValues` mekanizması duruyor ama kullanan alan yok.
- **Düzeltme (2026-12-14):** Web yönetim sitesinde yer eklerken kategori/alt kategori değişince tüm işaretler siliniyordu; artık yeni seçime uyan işaretler korunuyor (test eklendi).
- **Yer içe aktarma (2026-12-14):** Excel şablonu + `scripts/places_xlsx.py` (check/import) hazır; henüz gerçek veriyle içe aktarım yapılmadı, veritabanına kayıt eklenmedi.
- **İki adımlı doğrulama kaldırıldı (2026-12-15):** Yönetici/moderatör yetkisi yalnızca rol kaydına bağlı (0080). Güvenlik azaldı: parolası ele geçirilen yönetici hesabı doğrudan yönetim verisine erişir; güçlü parola önerilir.
- **İstanbul OSM yerleri (2026-12-15):** 20 kayıt (kültür 15, doğa 5; Açık veri / OpenStreetMap) `place_submissions` tablosuna yönetici onayı bekleyen olarak eklendi (`docs/istanbul-osm-yerler.xlsx`). Onaylanmadan haritada görünmez. Konaklama/yolculuk için ikinci sorgu hazır, sonuç bekleniyor.
- **Yönetici atama (2026-12-15):** `atalayozturk` kullanıcısına proje sahibinin isteğiyle admin rolü verildi. OSM: 10 kayıt daha eklendi (toplam 30 yönetici onayı bekliyor).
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
