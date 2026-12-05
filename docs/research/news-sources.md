# Haber ve afet kaynakları araştırması (2026-12-05)

Amaç: orman yangını, sel/taşkın, fırtına, kar, yol kapanması gibi olayları haber başlığı olarak (başlık + kaynak + saat + bağlantı) göstermek. Haber metni kopyalanmaz. Haberden telefon bildirimi gitmez; bildirim yalnızca resmî kaynaklardan.

**Durum:** Bu liste web aramasıyla çıkarıldı. Bulut ortamından bu sitelere erişim yok (DNS engelli); besleme adresleri ve kullanım koşulları **canlı doğrulanmadı**. Kodlamadan önce her biri tarayıcıdan ve Supabase sunucusundan denenmeli.

## Adaylar

| Kaynak | Tür | Besleme | Kullanım koşulu (bulunan) | Öneri |
|---|---|---|---|---|
| TRT Haber | Kamu yayıncısı | Resmî liste: `trthaber.com/sitene_ekle.html` → `https://www.trthaber.com/sondakika_articles.rss`, `gundem_articles.rss`, `turkiye_articles.rss` | Haklar TRT'ye ait; RSS yeniden kullanımına dair açık madde bulunamadı. Site "sitene ekle" diye beslemeyi dağıtıyor. | **1. aday.** Yazılı izin istenmeli. |
| Anadolu Ajansı | Kamu ajansı | Sitede RSS bağlantısı var (alt menü); Türkçe adres doğrulanmadı | Bulunamadı. AA kurumsal abonelik satıyor. | **1. aday.** Ücretsiz RSS koşulları sorulmalı; tam metin ücretli. |
| GDACS (BM + AB Ortak Araştırma Merkezi) | Uluslararası afet uyarı sistemi | `https://www.gdacs.org/xml/rss.xml` (GeoRSS, konumlu) | Kaynağın belirtilmesi isteniyor; sorumluluk reddi var. Kapsam: deprem, sel, kasırga, tsunami, volkan, kuraklık (yangın kapsamı belirsiz). | **Önerilir.** Haber değil, resmî uluslararası uyarı; konum içerdiği için haritaya konabilir. Büyük olayları kapsar, yerel olayları değil. |
| BBC Türkçe | Uluslararası yayıncı | `https://feeds.bbci.co.uk/turkce/rss.xml` (üçüncü taraf listeden) | BBC genel koşulları içerik ve metaveri için izin istiyor (resmî metin doğrulanmadı). | Yedek aday; izin gerekebilir. |
| NTV | Özel yayıncı | Adres doğrulanmadı | NTV RSS uyarısı: içerik **ticari olmayan kişisel kullanım dışında** kullanılamaz. | **Kullanılamaz** (izin olmadan). |
| DHA | Özel ajans | Doğrulanmadı | Kullanım koşulları sayfası var, okunamadı. | İzin gerekir. |
| Hürriyet, Sabah, Habertürk vb. | Özel gazeteler | RSS listeleri var | Koşullar sayfaları var, okunamadı; genelde kişisel kullanım. | Önerilmez. |
| DW Türkçe, VOA Türkçe | Yabancı yayıncı | Doğrulanmadı | — | Türkiye'de erişim engeli kararı var; **önerilmez**. |
| Euronews Türkçe | Yayıncı | Kendi Türkçe beslemesi görünmüyor | — | Önerilmez. |
| AFAD duyuruları | Resmî | `afad.gov.tr/duyurular` sayfası var; RSS doğrulanmadı | — | Deprem için AFAD olay servisi zaten planda. |

## Sonuç
1. Haberler için hukuken temiz yol: **TRT Haber** ve **Anadolu Ajansı**'ndan yazılı izin (ya da AA aboneliği). İzin gelmeden özel yayıncıların beslemeleri kullanılmamalı.
2. İzin beklemeden kullanılabilecek: **GDACS** (kaynak belirtilerek) ve AFAD deprem servisi.
3. Yapılacak doğrulamalar: besleme adreslerini ve koşul sayfalarını tarayıcıda açmak; Supabase sunucusundan erişimi denemek.

## Kaynaklar
- https://www.trthaber.com/sitene_ekle.html
- https://www.trthaber.com/kullanim-sartlari.html
- https://www.ntv.com.tr/n-life/ntv-yasal-rss-uyarisi,o3Gjvlsujkm4MuSN1eKhtQ
- https://www.dha.com.tr/kullanim-kosullari
- https://gdacs.org/About/termofuse.aspx
- https://www.gdacs.org/documents/2025/GDACS_Terms_of_use_Mar_25.pdf
- https://www.home-assistant.io/components/sensor.gdacs
- https://feeder.co/tr/knowledge-base/rss-content/bbc-rss-feeds/
- https://rss.feedspot.com/turkey_news_rss_feeds/
