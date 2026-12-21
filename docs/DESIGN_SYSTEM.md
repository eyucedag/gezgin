# Gezgin Ekosistemi — Tasarım Sistemi

> **Durum:** Aşama 0 — **onaylandı (2026-11-29)**. Token'lar `packages/design-tokens` içinde tek doğruluk kaynağı olur ve kendiliğinden değiştirilmez.

## 1. Karakter
Modern, minimalist, organik, premium, harita odaklı. Haritada arayüz "geri çekilir": kartlar yarı saydam değil opak olur (gün ışığında okunabilirlik için), gölgeler yumuşak ve kısa tutulur, köşe yarıçapları ölçülü kalır.

## 2. Arayüz Paleti (verdiğin palet + kontrast analizi)

| Token | Hex | Kullanım | #F7F5EF üzerinde kontrast* |
|---|---|---|---|
| `brand.forest` | #28483F | Birincil buton, aktif sekme, başlıklar | ~9.2:1 ✅ AA/AAA |
| `brand.sage` | #A3B5A2 | Dekoratif yüzey, seçili çip arka planı | ~2.0:1 ❌ metin için kullanılmaz |
| `surface.base` | #F7F5EF | Açık tema zemin | — |
| `surface.sand` | #DED2BC | İkincil yüzey, ayraç | — |
| `brand.terracotta` | #B96D50 | Vurgu, ikincil eylem | ~3.6:1 ⚠️ yalnızca büyük metin ve ikonlar için (AA normal metin 4.5:1 ister) |
| `text.primary` | #293330 | Gövde metni | ~11.9:1 ✅ |

\* Elle hesaplanmış yaklaşık değerler. Uygulama aşamasında otomatik kontrast testiyle doğrulanacak.

**Ek token önerileri:** `text.secondary` #5B6662, `border.subtle` #E6E0D3, `state.success` #2F7A4F, `state.warning` #B7791F, `state.danger` #B3261E (acil kategorisinden farklı bir ton), `state.info` #2F6690.

**Koyu tema (öneri):** zemin #141A18, yüzey #1D2522, yükseltilmiş yüzey #26302C, metin #ECE8DF, birincil #8FB3A3 (koyu zeminde forest yeşili okunmadığı için açık tonu kullanılır), vurgu #D08B6E. **Harita stili koyu temada da açık kalır** (proje sahibi kararı, 2026-12-01); yalnızca arayüz bileşenleri koyulaşır.

## 2a. Renk temaları (proje sahibi kararı, 2026-12-04)
- Kullanıcı Ayarlar → Görünüm → Renk teması'ndan seçer: **Kırmızı, Turuncu, Yeşil (varsayılan), Mavi, Mor, Pembe, Gri** (2026-12-12: yedi pastel tema; açık ve koyu mod ayrı tasarlandı). Açık modda başlık şeridi ve seçili sekme pastel, üzerindeki yazı koyu; ana renk (buton, bağlantı) orta tonda, beyaz yazılı. Koyu modda ana renk parlak pastel. Eski seçimler en yakın renge taşınır (Orman/Zeytin→Yeşil, Deniz/Buzul→Mavi, Gün batımı/Sarı→Turuncu, Lavanta→Mor).
- Değerler `packages/design-tokens/src/index.ts` → `themes`; önizleme `docs/design/theme-pastel-preview.html` (uygulamadaki açık mod, önizlemedeki "pastel başlık" seçeneği). Her tema ve her mod için WCAG AA testi var (`index.test.ts`).
- Ortak: kartlar beyaz (`surfaceRaised`), başlık ve sekme çubuğu düz tema rengi, ilk simge dairesi tema rengini izler; diğer simge renkleri ve durum renkleri (başarı, uyarı, tehlike, bilgi) tüm temalarda aynıdır.
- Harita kategori renkleri temadan bağımsızdır, değişmez.
- Kart zemini tektir: `surface` = `surfaceRaised` (tutarlılık turu, 2026-12-04).
- Başlık bandının altında tüm temalarda aynı silik dağ çizgisi var (temaya özel silüetler denenip 2026-12-05'te bırakıldı); tüm başlıklarda (sekme ve açılan sayfalar) görünür.

## 2b. Zengin görünüm (proje sahibi kararı, 2026-12-21)
- Başlık bandı: `headerFrom` → `headerTo` çapraz geçiş + nokta dokusu + iki katmanlı dağ (`HeaderBackground`). Geçiş uçları temadan türetilir (`build` içinde); `onHeader` ve `onHeaderMuted` her iki uçta AA testlidir.
- Kart: 1 px çizgi + kısa gölge (`cardShadow`); `SectionCard`'ta üstte 4 px `primary → accent` şeridi. Kart iç boşluğu 16.
- Ana buton: `primaryLight → primary` dikey geçiş, üstte ince ışık çizgisi, tema renginde parlama. İkincil buton `ring` çizgili. Seçili çip: `primarySoft` dolgu + `primary` çizgi, yazı ve ✓.
- Sekme çubuğu: `header → headerTo` geçiş; seçili sekme yuvarlak hap (`tabActive`) ve hafif parlama.
- Gradyanlar `GradientFill` (react-native-svg) ile çizilir; gölge ile kırpma aynı görünümde olmaz (iOS gölgeyi keser), kırpılan katman ayrı tutulur.

## 3. ⚠️ Kategori ve Arayüz Renk Çakışması

Gereksinim "kategori renkleri ile arayüz renkleri karışmamalı" diyor. Ancak:
- Koyu orman yeşili (UI ana rengi) ↔ "Doğa ve Keşif: orman yeşili"
- Terracotta (UI vurgusu) ↔ "Konaklama: toprak ve kiremit"
- Petrol yeşili (Gezgin Keşifleri) ↔ UI ana rengi ve "Yolculuk İhtiyaçları: turkuaz"

**Önerim:** Arayüz renkleri **düşük doygunlukta** kalır ve harita üzerinde marker olarak hiç kullanılmaz. Kategori renkleri **daha doygun ve parlak** tonlarda olur ve her zaman beyaz çerçeveli marker içinde görünür. Ayrım ton değil doygunluk + şekil + bağlam üzerinden yapılır. Gezgin Keşifleri ayrı bir renk yerine **rozet** (küçük pusula yıldızı + kesikli halka) ile gösterilir. Böylece "ana kategori rengini korurken kullanıcı katkısı işareti" gereksinimi de karşılanmış olur. Filtre butonu için ayırt edici renk olarak **mürdüm/magenta** (#9C2C77) öneriyorum (açık karar). **Güncelleme (2026-12-03, proje sahibi):** haritadaki işaretlerin köşesindeki rozet kaldırıldı; Ardından ✨ filtresi de kaldırıldı; haritada Gezgin Keşifleri ayrıca gösterilmez (veride `origin = 'traveler'` duruyor).

## 4. Kategori Renk Aileleri (öneri, renk körlüğü simülasyonuyla doğrulanacak)

| Kategori | Ana | Alt kategori tonları | Marker şekli |
|---|---|---|---|
| A Konaklama ve Kamp | #9A4A2E kiremit | #7B3A24, #B5603C, #C2814F, #8C6A4B | Yuvarlak damla |
| B Yolculuk İhtiyaçları | #1E6FB0 mavi | #13889A, #2A8BD0, #0F6E78, #4F6FA8, #5A86B5 | Yuvarlak damla |
| C Doğa ve Keşif | #2E8540 yaprak yeşili | #1D5E2C, #48A35A, #5C8A2E, #2F7D64 | Yuvarlak damla |
| D Kültür ve Yerel Yaşam | #B8860B hardal | #9C7410, #CFA22A, #A9821F, #D6A93A | Yuvarlak damla |
| E İş ve Üretim (v2) | #6B4C9A mor | #563D80, #8566B8, #7A5AA6 | Yuvarlak damla |
| F Acil Durum | #C8102E kırmızı | #A50D25, #E0313F | **Kare/kalkan + beyaz artı**, her zaman en üst katmanda |
| G Gezgin Keşifleri | (ana kategori rengi) | — | Rozet: pusula yıldızı + kesikli halka |

- Her alt kategorinin **kendi ikonu** vardır. Renk tek başına bilgi taşımaz.
- Hardal ve sarı tonlar açık harita zemininde düşük kontrastlı olabileceği için marker'lara 2 px beyaz çerçeve ve hafif gölge eklenir.
- Soluklaştırma: filtre dışındaki kategoriler %25 opaklıkta gösterilir ve dokunulamaz.
- Doğrulama durumu: resmî kaynak için küçük onay rozeti. Doğrulanmamış bilgi için detay kartında açık etiket bulunur, marker'da gösterilmez (görsel kalabalığı önlemek için).

## 5. Tipografi
Türkçe karakter (ğ, ü, ş, ı, İ, ö, ç) desteği şarttır.
- **Öneri A (sade):** Inter (gövde + başlık). Geniş dil desteği, ekran okunabilirliği yüksek.
- **Öneri B (organik karakter):** başlıklarda Fraunces veya Literata, gövdede Inter.
- **Güncelleme (2026-12-21, proje sahibi):** başlık değişkenleri (`display` 32, `title` 24, `heading` 19) Fraunces (Bold / SemiBold); gövde, etiket ve alt yazı Inter kalır. Boyutlar `headingSize` token'ında.
- Ölçek: 12 / 14 / 16 (gövde) / 18 / 22 / 28 / 34. Satır yüksekliği 1.4–1.5. Dinamik yazı boyutu desteklenir (en az %200'e kadar kırılmadan).
- Büyük harf dönüşümlerinde `tr-TR` yerel ayarı kullanılır.

## 6. Boşluk, Köşe, Gölge, Hareket
- Boşluk ölçeği: 4 · 8 · 12 · 16 · 24 · 32 · 48
- Köşe yarıçapı: çip 999, buton 14, kart 20, sheet 28 (üst köşeler) — zengin tema, 2026-12-21
- Gölge: tek seviye `elevation.1` (harita üstü kontroller), `elevation.2` (sheet)
  - Kodda: `cardShadow` (kart), `floatShadow` (harita üstü düğmeler), `sheetShadow` (alt sayfalar) — `components/ui/cardShadow.ts`. Satır içi gölge yazılmaz.
- Renk eşleri (2026-12-03, açık + koyu temada kontrast testli): `danger` üstünde `onDanger`, `warning` üstünde `onWarning`, `primary` üstünde `textOnPrimary`. Seçili sekme zemini `tabActive`. Karartma `scrim`; fotoğraf görüntüleyici `mediaBackdrop` / `mediaControl` / `onMedia`. Kategori renkleri üstündeki beyaz ikon ve SOS ışığı değişmez.
- Ortak bileşenler: okunmamış sayısı `CountBadge` (99+), tam ekran fotoğraf `PhotoViewer`. Fotoğraf silme X'i 24 pt.
- Dokunma hedefi minimum 44×44 pt
- Hareket: 150–250 ms, `ease-out`. Sheet'te yaylı animasyon. "Hareketi azalt" sistem ayarına uyulur.

## 7. İkonlar
Tek bir set kullanılır: **Lucide** (geniş, açık lisans, `tent`, `caravan`, `droplet`, `mountain` gibi ikonları var) veya **Phosphor** (daha çok ağırlık seçeneği). Eksik ikonlar aynı çizgi kalınlığında özel çizilir. Harita marker'ları için ikonlar SDF sprite'a dönüştürülür. (Açık karar)

## 8. Temel Bileşenler
Button (primary / secondary / ghost / danger) · IconButton · Chip (filtre) · CategoryRail (dikey kategori paneli) · BottomSheet · PlaceCard · SourceBadge · VerificationBadge · StatTile · ListItem · TextField · Select · Stepper (çok adımlı form) · EmptyState · ErrorState · Skeleton · OfflineBanner · Toast · Avatar · TabBar · TopBar (bildirim ikonu) · EmergencyFab · EmergencySheet.

## 9. Harita Ekranı Düzeni
```
┌─────────────────────────────┐
│ [🔍 Ara…            ] [🔔•] │  ← üst bar
│                        ┌──┐ │
│                        │A │ │  ← dikey kategori rayı (sağda,
│                        │B │ │    daraltılabilir)
│        HARİTA          │C │ │
│                        │D │ │
│                        │G★│ │
│                        │F+│ │  ← acil kategori rayın sonunda
│                        └──┘ │
│ [◎]                  [SOS]  │  ← konum + acil yardım FAB
├─────────────────────────────┤
│ Alt kategori çipleri (açık  │  ← kategori seçilince
│ kategori için yatay kaydırma│
├─────────────────────────────┤
│ Harita │ Rotalar │ Keşfet │ Mesajlar │ Profil │
└─────────────────────────────┘
```
Rayın sağda mı solda mı olacağı açık karardır (sağ el kullanımı için sağ önerilir).

## Boşluk ve satır yüksekliği standardı (2026-12-03)
- **Satır yüksekliği:** 20 pt altı yazılar (gövde, etiket, alt yazı) 1.4×; 20 pt ve üstü (başlıklar) 1.25×. (`lineHeight` token'ı.)
- **Sayfa:** kenar 16, bölümler arası 12 (`Screen`). İçerik geniş ekranda en fazla 720 (`READABLE`).
- **Kart:** iç boşluk 12, kart içi öğeler arası 8; kartlar arası 8–12. Çerçeve yerine yumuşak gölge (`cardShadow`).
- **Liste satırı:** en az 56 yükseklik; satır başı simge dairesi 36 (simge 18).
- **Dokunma:** düğmeler en az 44; satır içi yazı bağlantıları (Yanıtla, Düzenle, Sil, Şikâyet et) 32 yükseklik + 6 dokunma payı (`hitSlop`).

## Boşluk ve satır yüksekliği standardı (2026-12-03)
- **Satır yüksekliği:** 20 pt altı yazılar (gövde, etiket, alt yazı) 1.4×; 20 pt ve üstü (başlıklar) 1.25× (`lineHeight` token'ı).
- **Sayfa:** kenar 16, bölümler arası 12 (`Screen`). İçerik geniş ekranda en fazla 720 (`READABLE`).
- **Kart:** iç boşluk 12, kart içi öğeler arası 8; kartlar arası 8–12. Çerçeve yerine yumuşak gölge (`cardShadow`).
- **Liste satırı:** en az 56 yükseklik; satır başı simge dairesi 36 (simge 18).
- **Dokunma:** düğmeler en az 44; satır içi yazı bağlantıları (Yanıtla, Düzenle, Sil, Şikâyet et) 32 yükseklik + 6 dokunma payı (`hitSlop`).

## Gölgeler (2026-12-06)
- `cardShadow(scheme)`: içerik kartları (açık 0.10 / koyu 0.45, yarıçap 14, kayma 6, elevation 4).
- `floatShadow`: harita üstü düğmeler (0.18, 10, 4, elevation 5).
- `floatCardShadow`: harita üstünde yüzen kartlar (0.20, 18, 8, elevation 10).
- `sheetShadow`: alttan açılan sayfalar (yukarı doğru).

## Tarih alanı (2026-12-06)
- Tarihler yazılmaz; `DateField` alanı (takvim simgesi + "14 Mart 2027") dokununca telefonun kendi seçicisini açar (Android sistem penceresi, iOS çark + bizim pencere çerçevesi). Değer `GG.AA.YYYY` olarak saklanır.

## Harita yoğunluk katmanı (2026-12-06)
- Yakınlaştırma 8'in altında yerler tek tek değil, ısı katmanıyla gösterilir; 8 ve üstünde işaretler ve kümeler.
- Renk sırası (az → çok): açık turkuaz → marka yeşili → amber → koyu turuncu (`DENSITY_HEAT_COLORS`, `features/map/markers.ts`). Kategori ve arayüz renk ailelerinden ayrı bir harita rampasıdır; açık ve koyu temada aynıdır.
- Arama sonuçlarında 56 pt küçük fotoğraf (yoksa kategori renginde simge kutusu), yıldız rengi `warning`. Tam ekran galeri: siyah zemin, solda "3 / 7" sayacı, sağda kapat düğmesi (PhotoViewer ile aynı ölçüler).

