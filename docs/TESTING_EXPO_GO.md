# Telefonda Expo Go ile Test (Windows)

> Aşama 1 için geçerlidir. Harita (Aşama 2) eklendiğinde Expo Go yetmeyecek; o zaman development build kullanılacak.

## Bir kerelik hazırlık

### 1. Supabase ayarı (test dönemi için)
Supabase → **Authentication → URL Configuration → Redirect URLs** → **Add URL** → `exp://**` → Kaydet.
Listede `gezgin://**` ve `exp://**` birlikte bulunmalı.

> ⚠️ `exp://**` yalnızca Expo Go testleri içindir. **Mağaza yayınından önce kaldırılacak.**

### 2. Bilgisayara programlar (hepsi D: diskine)
1. **Node.js LTS (22.x)**: https://nodejs.org → "Windows Installer (.msi)". Kurulumda "Destination Folder" adımında **Change** → `D:\nodejs\`.
2. **Git**: https://git-scm.com/download/win. "Select Destination Location" adımında `D:\Git`.
3. Bilgisayarı yeniden başlat (PATH ayarlarının yüklenmesi için).
4. npm ve pnpm'in dosyalarını da D: diskine yönlendir (PowerShell):

```powershell
npm config set prefix "D:\npm-global"; npm config set cache "D:\npm-cache"
```

```powershell
[Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path", "User") + ";D:\npm-global", "User")
```

PowerShell'i kapatıp yeniden aç. pnpm paket deposu da D: diskinde olsun (proje ile aynı diskte olması kurulumu hızlandırır):

```powershell
npm install -g pnpm@10.28.0; pnpm config set store-dir "D:\pnpm-store"
```

### 3. Projeyi indir
Başlat menüsünden **PowerShell**'i aç ve komutları sırayla çalıştır. Kısa bir klasör yolu Windows'taki uzun dosya yolu sorunlarını önler.

PowerShell varsayılan olarak betik çalıştırmaz (`running scripts is disabled on this system` hatası). Yalnızca kendi kullanıcın için yerel betiklere izin ver (`Y` ile onayla):

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

> Ayarı değiştirmek istemezsen komutlarda `npm.cmd`, `npx.cmd`, `pnpm.cmd` kullan.

```powershell
mkdir D:\dev; cd D:\dev
```

```powershell
git clone https://github.com/eyucedag/gezgin.git
```

```powershell
cd D:\dev\gezgin; pnpm install
```

### 4. Bağlantı bilgilerini yaz
Bu değerler herkese açık (publishable) değerlerdir, gizli değildir:

```powershell
@'
EXPO_PUBLIC_APP_ENV=development
EXPO_PUBLIC_SUPABASE_URL=https://spbilqgtgtrvhyfdcdma.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_75MSnkT5FgyDB3LcIOQfwA_LUQXEZov
'@ | Set-Content -Encoding utf8 D:\dev\gezgin\apps\mobile\.env.local
```

### 5. Expo hesabına giriş
iPhone'da Expo Go'nun projeyi açması için bilgisayar ve Expo Go **aynı Expo hesabında** oturum açmış olmalıdır.

```powershell
cd D:\dev\gezgin\apps\mobile; npx expo login
```

### 6. Telefonlara Expo Go
- iPhone: App Store → **Expo Go** → aç → aynı Expo hesabıyla giriş yap.
- Android: Play Store → **Expo Go** → aç → aynı Expo hesabıyla giriş yap.

## Her test oturumunda

```powershell
cd D:\dev\gezgin; pnpm mobile
```

`pnpm mobile`, sunucuyu doğru klasörden (`apps\mobile`) tünel ile başlatır ve **GitHub'ı 30 saniyede bir kontrol ederek yeni kodu kendisi indirir** (`git pull` gerekmez; paket listesi değişirse `pnpm install`'ı da kendisi çalıştırır). Değişiklikler telefona genelde kendiliğinden yansır; yansımazsa PowerShell'de `r` ile yeniden yükle. Bilgisayarda bir dosya değiştirilmişse otomatik güncelleme güvenlik için atlanır. Elle başlatmak istersen **mutlaka `apps\mobile` içinden** çalıştır, kökten başlatılırsa `Unable to resolve "../../App"` hatası alınır:

```powershell
cd D:\dev\gezgin\apps\mobile; npx expo start --go --tunnel
```

- Tünel için bilgisayarda `npx expo login` ile giriş yapılmış olmalı.
- Tünelsiz (aynı Wi-Fi) çalışmak için `--tunnel` olmadan başlat. Windows Güvenlik Duvarı izin isterse **Özel ağlar** için izin ver.
- Tünelsiz modda bilgisayar ve telefon **aynı Wi-Fi** ağında olmalı (tünelde gerekmez).
- **iPhone:** Kamera uygulamasıyla terminaldeki QR kodu okut → Expo Go'da aç.
- **Android:** Expo Go'yu aç → "Scan QR code" → QR kodu okut.
- PowerShell penceresi açık kaldığı sürece uygulama çalışır. Kapatmak için `Ctrl + C`.

## Test listesi
1. Hesap oluştur (gerçek e-posta adresinle), KVKK onaylarını işaretle.
2. Gelen e-postadaki bağlantıya **aynı telefondan** dokun. Expo Go açılmalı ve profil oluşturma ekranı gelmeli. Bu sırada `npx expo start` çalışıyor olmalı.
3. Profili oluştur: fotoğraf, ad, seyahat biçimi.
4. Profil sekmesini kontrol et, profili düzenle.
5. Ayarlar → koyu tema → çıkış → tekrar giriş.
6. "Şifremi unuttum" akışı (isteğe bağlı).

> Supabase'in yerleşik e-posta servisi saatte yalnızca **2 e-posta** gönderebilir. E-posta gelmezse bir saat bekle.

## Sık karşılaşılan sorunlar
| Sorun | Çözüm |
|---|---|
| "Project is incompatible with this version of Expo Go" | Telefonda Expo Go'yu mağazadan güncelle |
| "You need to be signed in…" (iPhone) | `npx expo login` ve Expo Go'da aynı hesap |
| QR okutuluyor ama bağlanmıyor ("taking much longer…") | Wi-Fi ağ profili "Özel" mi, Node.js güvenlik duvarında izinli mi? En kolayı: `pnpm mobile` (tünel) |
| `Unable to resolve "../../App"` | Sunucu kök klasörden başlatılmış. `pnpm mobile` kullan veya `apps\mobile` içinden başlat |
| `Couldn't create a signed tunnel URL… not logged in` | `npx expo login`, sonra `npx expo whoami` ile kontrol et |
| E-posta bağlantısı uygulamayı açmıyor | Redirect URL listesinde `exp://**` var mı? Bağlantıya telefondan mı dokundun? |
| `pnpm` bulunamadı | PowerShell'i kapatıp yeniden aç, gerekirse bilgisayarı yeniden başlat |
