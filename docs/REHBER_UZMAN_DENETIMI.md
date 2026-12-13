# Gezgin — Rehber metinleri için uzman denetimi (kısa liste)

Uygulamada Profil → Rehber altında 8 kısa rehber var. Metinler genel bilgiyle yazıldı, uzman denetimi yapılmadı. Metinlerin tamamı: `apps/mobile/src/locales/tr/translation.json` içinde `guides.items` (İngilizcesi `locales/en`).

## Kimden
- **Doktor veya ilk yardım eğitmeni:** "Temel ilk yardım", "Yaban hayatı" (yılan, kene), "Acil durumda ne yapmalı".
- **Dağ/doğa rehberi veya arama kurtarma gönüllüsü:** "Kaybolursan", "Suyu arıt", "Hava", "Kamp", "Yola çıkmadan önce".

## İlk yardım ve acil durum (öncelikli)
1. **Kanama:** Doğrudan bastır, durmazsa basıyı bırakmadan 112. Yeterli mi?
2. **Burkulma:** Dinlendir, soğuk, sar, yukarıda tut. Ayağa basılamıyorsa 112. Eşik doğru mu?
3. **Hipotermi:** Islak giysiyi çıkar, sar, bilinçliyse sıcak ve şekerli içecek ver. Titreme durup uyuşukluk artarsa 112. Sıcak içecek önerisi güvenli mi?
4. **Sıcak çarpması:** Gölge, serinlet, bilinçliyse yavaş yavaş su. Bilinç bulanıksa 112.
5. **Yılan:** Sakin kal, uzvu oynatma, 112; kesme, emme, sıkı turnike yapma. Eksik ya da fazla bir madde var mı?
6. **Kene:** Cımbızla başa yakın tutup düz çek, bölgeyi yıka, ateş ya da kızarıklıkta doktor.
7. **Çoban köpeği:** Koşma, sırtını dönme, gözlerine bakmadan uzaklaş.
8. **Acil durum:** 112 tek numara; konumu enlem/boylam ya da belirgin yerle ver; yaralıyı gerekmedikçe oynatma. Bilinçsiz ya da nefessiz kişide yalnızca "112'nin yönlendirmesini izle" demek yeterli mi, yoksa temel yaşam desteği eklenmeli mi?

## Diğer rehberler
9. **Su:** Kaynatma süresi (1 dk, yaklaşık 2000 m üstü 3 dk) doğru mu? Arıtma tableti ve filtre için ek uyarı gerekli mi?
10. **Kaybolursan:** Yerinde kalma ve düdükle üç kısa ses önerisi Türkiye uygulamasına uygun mu?
11. **Hava, kamp, yola çıkmadan önce:** Eksik ya da yanlış güvenlik bilgisi var mı?

## Sorulacak genel sorular
- Metinler "ilk yardım eğitimi yerine geçmez" uyarısıyla yeterli korunuyor mu? (Rehber listesinin altındaki feragat metni: `guides.disclaimer`.)
- AFAD ve Sağlık Bakanlığı yönergeleriyle çelişen bir yer var mı?
- Eklenmesi ya da çıkarılması gereken bir başlık var mı?

## Not
Denetimden sonra düzeltmeleri `translation.json` içinde tr ve en birlikte yapacağım; sonra yayınlanır.
