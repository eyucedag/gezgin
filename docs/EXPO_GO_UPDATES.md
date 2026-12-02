# Bilgisayarsız kullanım: Expo Go + EAS Update

Uygulamanın kodu Expo'nun sunucularına yayınlanır (EAS Update). Telefonlardaki Expo Go uygulamayı oradan açar; proje sahibinin bilgisayarının ya da `pnpm mobile`'ın açık olması gerekmez.

- **Proje:** `@eyucedag/gezgin` (projectId `3791ee48-badd-41c9-982e-ab3d5990a5a7`)
- **Dal ve kanal:** `main` (kanal `main` → dal `main`)
- **Çalışma sürümü:** `exposdk:58.0.0` (`app.json` → `runtimeVersion.policy = sdkVersion`). Expo Go yalnızca bu biçimdeki güncellemeleri açar. SDK yükseltilirse telefonlardaki Expo Go da güncellenmelidir.
- **Maliyet:** Expo ücretsiz planı (ayda 1.000 aktif kullanıcıya kadar güncelleme dağıtımı).
- **Yayınlama:** `EXPO_TOKEN=... bash scripts/publish-update.sh "<mesaj>"` (GitHub'a gönderilen her değişiklikten sonra).

## Açma bağlantısı (her zaman en son sürüm)

```
exp://u.expo.dev/3791ee48-badd-41c9-982e-ab3d5990a5a7?channel-name=main&runtime-version=exposdk:58.0.0
```

QR kodu: `docs/gezgin-expo-go-qr.png`

### iPhone (proje sahibi)
1. Expo Go'yu aç → **Profile/Sign in** → `eyucedag` Expo hesabıyla giriş yap.
   - iOS'taki Expo Go yalnızca giriş yapılan hesabın projelerini açar.
2. Bağlantıyı aç: QR kodu iPhone kamerasıyla okut ya da bağlantıya Notlar/Mesajlar'dan dokun.
3. Sonraki açılışlarda Expo Go'nun ana ekranındaki son açılanlar listesinde "Gezgin" görünür.

### Android (başka bir kişinin telefonu)
1. Expo Go'yu Play Store'dan kur. Expo hesabı gerekmez.
2. Bağlantıyı mesajla gönder ya da QR kodu Expo Go'nun **Scan QR code** düğmesiyle okut.
3. Gezgin'e kendi Gezgin hesabıyla giriş yapar (Supabase hesabı; Expo hesabıyla ilgisi yok).

### Güncellemeler
- Telefon yeni sürümü uygulama yeniden açıldığında indirir. Hemen görmek için Expo Go'da uygulamayı tamamen kapatıp yeniden aç.

## Sınırlar
- Expo Go'nun içinde olmayan yerel modüller kullanılamaz. Şu an kullanılanların hepsi Expo Go'da var.
- `pnpm mobile` (bilgisayardan canlı geliştirme) hâlâ çalışır; ikisi birbirini etkilemez.
