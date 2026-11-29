# Gezgin Ekosistemi — Yol Haritası ve Maliyetler

> **Durum:** Aşama 0 — **onaylandı (2026-11-29)**.

## 1. Aşamalar ve Bağımlılıklar

```mermaid
flowchart LR
    A0[Aşama 0<br/>Analiz] --> A1[Aşama 1<br/>Temel altyapı]
    A1 --> A2[Aşama 2<br/>Harita + konumlar<br/>+ minimal moderasyon paneli]
    A2 --> A3[Aşama 3<br/>Rota + yolculuk<br/>+ çevrimdışı + konum paylaşımı]
    A1 --> A4[Aşama 4<br/>Profil + topluluk]
    A2 --> A4
    A4 --> A5[Aşama 5<br/>Mesaj + push]
    A3 --> A5
    A2 --> A6[Aşama 6<br/>Tam panel + testler + yayın]
    A5 --> A6
    A6 --> A7[Aşama 7<br/>v2: işletme + iş]
```

| Aşama | Kapsam (senin listen + önerilen düzeltmeler) | Ön koşul | Çıkış kriteri |
|---|---|---|---|
| **0** | Bu dokümanlar | — | Açık kararların yanıtlanması, onay |
| **1** | Monorepo, Expo dev build, Expo Router, tema + token'lar, i18n, Supabase projesi + migration altyapısı, Auth (kayıt/giriş/doğrulama/sıfırlama), profil oluşturma, `profiles`/`user_roles`/`consents` + RLS, RLS test altyapısı, CI (typecheck + lint + test) | Karar #1, #5, #6, #12 | iOS ve Android dev build'inde kayıt → profil akışı çalışıyor, RLS testleri geçiyor |
| **2** | Harita (MapLibre spike ile başlar), kategoriler + dinamik alanlar, filtre rayı, kümelenme, detay sheet'i, arama, kaydetme, ziyaret, değerlendirme, durum bildirimi, konum başvurusu, mükerrer tespiti, **minimal web moderasyon paneli**, **uygulama içi bildirim tablosu**, **genel bildirme altyapısı**, acil yardım kutusu, ilk veri içe aktarma | 1, Karar #2, #3, #4 | Pilot bölgede gerçek verili harita, uçtan uca başvuru → onay → haritada görünme |
| **3** | Rota CRUD, durak sıralama, routing proxy, yolculuk takibi (ön plan → arka plan), GPS filtreleme, outbox senkronizasyon, çevrimdışı paket, konum paylaşımı | 2 | Gerçek cihazda 1 saatlik yolculuk testi, uçak modunda rota görüntüleme |
| **4** | Gelişmiş profil + sekmeler, beceri kartları, blog (+ yorum + engelleme), ziyaret edilenler, istatistikler (idari sınır verisi), Keşfet | 2 (+3 istatistik için) | — |
| **5** | Mesajlaşma (Realtime), mesaj istekleri, push bildirimleri + tercihler, engelleme/şikâyet tamamlanması (takas ilanları v2'ye taşındı) | 4 (profil), 3 (rota paylaşımı) | İki cihaz arasında gerçek zamanlı mesaj, istek → kabul akışı |
| **6** | Tam moderatör + yönetici paneli, güvenlik testleri, performans testleri, çevrimdışı testler, iOS/Android cihaz matrisi, gizlilik politikası, mağaza materyalleri, beyan formları | 5 | TestFlight + Play kapalı test |
| **7** | v2: ürün ve takas ilanları, işletmeler, sahiplenme, İş/Üretim kategorisi, iş ilanları, gönüllülük, eşleştirme | 6 | — |

> Süre tahmini vermiyorum: hız, haftalık ne kadar zaman ayırabileceğine ve test cihazı erişimine bağlı. Aşama 1 sonunda gerçek hıza göre tahmin yapabiliriz.

## 2. Tahmini Maliyetler

> ⚠️ Rakamlar bilgi birikimime dayanıyor, bu oturumda güncel fiyat sayfalarından **doğrulanmadı**. Karar öncesi teyit edilmeli. USD cinsindendir, vergiler hariçtir.

### 2.1 Başlangıç / geliştirme dönemi

| Kalem | Maliyet | Not |
|---|---|---|
| Apple Developer Program | ~$99 / yıl | iOS mağaza ve TestFlight için zorunlu |
| Google Play Console | ~$25 tek sefer | — |
| Supabase | $0 (Free) | 7 gün etkinlik olmazsa duraklar. Sınırlı DB/depolama |
| Expo EAS Build | $0 (aylık sınırlı derleme) | Yoğun dönemde ücretli plan ya da yerel derleme |
| Harita karoları (geliştirme) | $0 | OpenFreeMap / ücretsiz katman |
| Rota (ORS) | $0 | Günlük kota |
| Alan adı | ~$10–20 / yıl | Derin bağlantı, e-posta gönderici, gizlilik politikası sayfası için |
| Transactional e-posta (SMTP) | $0–20 / ay | Supabase'in yerleşik SMTP'si üretim için uygun değil, saatlik limiti çok düşük |
| Hukuki danışmanlık (KVKK, kullanım koşulları) | Değişken | Teknik dışı ama önemli |
| **Toplam (ilk yıl, hukuk hariç)** | **~$135–400** | |

### 2.2 İşletme (yayından sonra, aylık)

| Ölçek | Supabase | Harita karoları | Rota / geocoding | E-posta | Toplam / ay |
|---|---|---|---|---|---|
| Pilot (≤ 2 bin aktif) | Pro ~$25 | $0–5 (PMTiles + R2) | $0 | $0–15 | **~$25–50** |
| Büyüme (~20 bin aktif) | $25 + compute/egress ~$25–100 | $5–30 | $0–40 (kendi sunucu VPS) | $15–35 | **~$70–200** |
| Ölçek (~100 bin aktif) | $150–600 | $30–100 | $40–150 | $35–90 | **~$250–950** |

En büyük değişkenler: fotoğraf trafiği (egress), GPS izi hacmi ve Realtime bağlantı sayısı. SMS ile telefon doğrulaması eklenirse doğrulama başına ek maliyet çıkar. Supabase image transformation ücretli bir özellik olduğu için thumbnail'leri istemcide üretmeyi öneriyorum.
