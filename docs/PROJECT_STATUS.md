# Proje Durumu

> Son güncelleme: 2026-11-29

## Mevcut aşama
**Aşama 0 — Analiz ve Tasarım: ONAYLANDI (2026-11-29).**

Proje sahibi kararı: #16 takas v2'ye taşındı. Diğer tüm açık kararlarda aşağıdaki "Önerim" sütunu **kabul edildi**. Bu sütun artık geçerli karardır.

**Sıradaki:** Aşama 1 planı sunuldu, onay bekleniyor.

Henüz uygulama kodu, veritabanı veya harici servis hesabı **yok**. Yalnızca dokümantasyon var.

| Doküman | Durum |
|---|---|
| PRODUCT_REQUIREMENTS.md | Onaylandı |
| ARCHITECTURE.md | Onaylandı |
| DATABASE_SCHEMA.md | Mantıksal model onaylandı. SQL Aşama 1'de |
| DESIGN_SYSTEM.md | Onaylandı |
| SECURITY.md | Onaylandı |
| ROADMAP.md | Onaylandı |

## Testler
- Yapılan: yok (kod yok).
- Doğrulanmamış varsayımlar: fiyatlar, sağlayıcı lisans koşulları, Türkiye acil numaraları ve renk kontrast değerleri (elle hesaplandı).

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
| 25 | Uygulama adı ve alan adı | "Gezgin Ekosistemi" geçici | Görünen ad "Gezgin", bundle id önerisi `com.eyucedag.gezgin` (teyit bekliyor). Alan adı sonra |

## Bir sonraki adım
Kararlar yanıtlanıp onay verildiğinde → Aşama 1 planı ayrıntılı olarak sunulacak, ardından kurulum başlayacak.
