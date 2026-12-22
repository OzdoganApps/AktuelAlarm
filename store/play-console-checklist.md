# Aktüel Alarmı — yayın kontrol listesi

Sıra önemli: veri yayında olmadan uygulama boş açılır; AdMob kimlikleri olmadan yayın derlemesi alınamaz
(`app.config.js` eksik kimlikte, başka yayıncıya ait birimde ya da Google test kimliğinde derlemeyi durdurur).
Tüm değişkenlerin listesi: `app/.env.example`.
Okur için yapılan hesaplar (Play Console "Ozdogan Apps", AdMob, GitHub `ozdoganapps`, Expo) aynen kullanılır.

## 1. Veri yayını (GitHub) — en önce

Toplayıcı her gün GitHub Actions'ta çalışır ve `feed.json`'u GitHub Pages'e koyar.

1. GitHub'da **New repository** → ad tam olarak `AktuelAlarm` → **Public** → Create.
2. `E:\Mobil-apps\aktuel-alarm` klasörünü bu depoya gönder. `.gitignore` uygulama kodunu (`app/`) ve verileri
   dışarıda tutar; depoya yalnızca `scraper/`, `site/`, `.github/`, `store/`, `README.md` girer:
   ```powershell
   cd E:\Mobil-apps\aktuel-alarm
   git init -b main
   git add .
   git commit -m "Aktüel Alarmı veri toplayıcı ve site"
   git remote add origin https://github.com/ozdoganapps/AktuelAlarm.git
   git push -u origin main
   ```
3. Depoda **Settings → Pages → Source: GitHub Actions**.
4. **Actions → Günlük veri → Run workflow**. ~5–10 dakika sürer. Sonra kontrol et:
   - `https://ozdoganapps.github.io/AktuelAlarm/feed.json` (binlerce ürün)
   - `https://ozdoganapps.github.io/AktuelAlarm/privacy.html`
5. İş akışının "Kaynak durumu" adımında **SORUNLU** uyarısı var mı bak. GitHub'ın sunucuları ABD'de; bir market
   yurt dışı/veri merkezi trafiğini engelliyorsa burada görünür. Böyle olursa toplayıcı o marketin son sağlam
   verisini kullanmaya devam eder; kalıcı çözüm için bana yaz (ör. toplayıcıyı bilgisayarında zamanlanmış görevle
   çalıştırıp yalnızca `feed.json`'u göndermek).
6. Ana sayfaya bağlantı: `E:\Mobil-apps\site\index.html` güncellendi; `ozdoganapps.github.io` deposundaki
   `index.html`'i bununla değiştir.

Uygulama kodu için ayrı, **Private** bir depo (ör. `AktuelAlarm-app`) açman önerilir: `app/` klasöründe ayrıca `git init`.

## 2. AdMob

1. **Uygulamalar → Uygulama ekle → Android** → mağazada mı? **Hayır** → ad `Aktüel Alarmı`.
   (Play'de yayınlanınca **Uygulama ayarları → Uygulama mağazası ayrıntıları** ile mağaza kaydına bağla.)
2. Uygulama kimliği (`~` içerir) → `ADMOB_ANDROID_APP_ID`
3. Reklam birimleri (her biri `/` içerir):
   - **Banner** → `Aktüel Alarmı – Banner` → `ADMOB_ANDROID_BANNER_ID`
   - **Geçiş (Interstitial)** → `Aktüel Alarmı – Geçiş` → `ADMOB_ANDROID_INTERSTITIAL_ID`
   - **Yerel reklam, gelişmiş (Native advanced)** → `Aktüel Alarmı – Liste içi` → `ADMOB_ANDROID_NATIVE_ID`
     (isteğe bağlı ama önerilir; yoksa liste içi yerlerde banner çıkar)
4. **Gizlilik ve mesajlaşma**: Avrupa (GDPR) ve ABD eyalet mesajlarını Aktüel Alarmı'na da uygula; gizlilik
   politikası adresi `https://ozdoganapps.github.io/AktuelAlarm/privacy.html`.
5. **Ayarlar → Test cihazları → Test cihazı ekle**: kendi telefonunu reklam kimliğiyle ekle
   (Ayarlar → Google → Reklamlar). Gerçek reklamları kendi telefonunda tıklamak hesabı kapattırabilir; test
   cihazında gerçek birimler de "Test reklamı" gösterir.
6. `app-ads.txt` zaten sitenin kökünde ve yayında (`https://ozdoganapps.github.io/app-ads.txt`); aynı yayıncı
   kimliği bu uygulama için de geçerli. Play kaydındaki web sitesi `https://ozdoganapps.github.io` olmalı.

Uygulamadaki reklam yerleri (yayın derlemesi):

| Yer | Biçim | Sıklık |
|---|---|---|
| Fırsatlar: ilk alarm bölümünden sonra (tek alarm varsa en altta) | Yerel, gelmezse banner | Ekran başına 1 |
| Ara: 3. ve 25. sonuçtan sonra | Yerel, gelmezse banner | Yazarken yeniden yüklenmez |
| Alarmlar: listenin altında | Banner | Ekran başına 1 |
| Alarm kaydedince ya da 3 ürün ayrıntısı kapatınca | Geçiş | İlk 3 dakika hiç, sonra en fazla 10 dakikada 1 |

Ayarlar ekranında ve bildirim izni sorulurken reklam yok. Plus alan kullanıcıya hiç reklam gösterilmez.

## 3. Satın alma (Plus) — isteğe bağlı

1. Play Console'da ürün oluşturmak için uygulamanın en az bir sürümü yüklenmiş olmalı (adım 6'dan sonra).
2. **Gelir elde etme → Ürünler → Uygulama içi ürünler → Ürün oluştur**: kimlik `aktuel_alarm_plus`, ad
   "Aktüel Alarmı Plus", açıklama "Reklamları kaldırır.", tek seferlik.
3. IAPKit'te uygulamayı ekle, API anahtarını al → `EXPO_PUBLIC_IAPKIT_API_KEY`.

Plus ilk sürümde olmayacaksa bu adımı atla: anahtar olmadan da yayın derlemesi alınır, Ayarlar'daki Plus bölümü
gizlenir (yalnızca "Reklam gizlilik tercihleri" kalır). Sonraki bir sürümde anahtarı ekleyip yeniden derlemen yeter.
O durumda mağaza metnindeki Plus paragrafını da çıkar (`store/play-listing.md`).

## 4. Expo/EAS

`E:\Mobil-apps\aktuel-alarm\app` klasöründe:

```powershell
npx eas-cli@latest init
```

Komutun verdiği proje kimliğini `app.json` → `expo.extra.eas.projectId` alanına ekle (komut bunu kendisi
yapamazsa). Sonra kimlikleri gir:

```powershell
npx eas-cli@latest env:create --environment production --name ADMOB_ANDROID_APP_ID --value "ca-app-pub-XXXX~YYYY" --visibility plaintext
npx eas-cli@latest env:create --environment production --name ADMOB_ANDROID_BANNER_ID --value "ca-app-pub-XXXX/ZZZZ" --visibility plaintext
npx eas-cli@latest env:create --environment production --name ADMOB_ANDROID_INTERSTITIAL_ID --value "ca-app-pub-XXXX/WWWW" --visibility plaintext
npx eas-cli@latest env:create --environment production --name ADMOB_ANDROID_NATIVE_ID --value "ca-app-pub-XXXX/VVVV" --visibility plaintext
# Yalnızca Plus satılacaksa:
npx eas-cli@latest env:create --environment production --name EXPO_PUBLIC_IAPKIT_API_KEY --value "..." --visibility plaintext
```

## 5. Derleme

Önce test derlemesi (GitHub'daki veriyi ve test reklamlarını kullanır), telefonda dene:

```powershell
npx eas-cli@latest build --platform android --profile preview
```

Sonra yayın derlemesi (AAB):

```powershell
npx eas-cli@latest build --platform android --profile production
```

Yayın derlemesinde R8 açık; Okur'da WorkManager sınıflarını silip uygulamayı çökertmişti. Gerekli koruma kuralları
`app.config.js`'te var, ama ilk yayın derlemesini Play'e yüklemeden önce telefonda açıp **Ayarlar → Şimdi kontrol et**
ile arka plan kontrolünün çalıştığını doğrula.

## 6. Play Console

**Uygulama oluştur**: ad `Aktüel Alarmı: Fırsat Takibi`, paket `com.ozdoganapps.aktuelalarm` (ilk yüklemeden sonra
değişmez), Türkçe, Uygulama, Ücretsiz. Mağaza metinleri: `store/play-listing.md`.

| Form | Yanıt |
|---|---|
| Gizlilik politikası | `https://ozdoganapps.github.io/AktuelAlarm/privacy.html` |
| Uygulama erişimi | Kısıtlı bölüm yok → **Hayır** |
| Reklamlar | **Evet** |
| İçerik derecelendirmesi | Kategori: Alışveriş/diğer. Şiddet, cinsellik, kumar, uyuşturucu: Hayır. Kullanıcılar arası iletişim: Hayır (paylaşım sistem menüsüyle). Dijital ürün satışı: Evet (Plus varsa). Beklenen: Herkes |
| Hedef kitle | **13–15, 16–17, 18+** (13 altını işaretleme) |
| Haber / sağlık / finans / devlet | Hayır |
| Reklam kimliği | **Evet** — reklam, analiz (AdMob) |

### Veri güvenliği

Aktarımda şifreleme: **Evet** (HTTPS). Silme: hesap yok; alarmları silmek veya uygulamayı kaldırmak yeterli.

| Veri türü | Toplanıyor | Paylaşılıyor | Kaynak | Amaç |
|---|---|---|---|---|
| Cihaz veya diğer kimlikler (reklam kimliği) | Evet | Evet | AdMob | Reklam, analiz, dolandırıcılığı önleme |
| Yaklaşık konum (IP'den) | Evet | Evet | AdMob | Reklam, analiz, dolandırıcılığı önleme |
| Uygulama etkileşimleri | Evet | Evet | AdMob | Reklam, analiz |
| Kilitlenme günlükleri, teşhis | Evet | Evet | AdMob | Analiz, dolandırıcılığı önleme |
| Satın alma geçmişi | Plus açıksa: Evet | Hayır (hizmet sağlayıcı) | IAPKit | Uygulama işlevi |

**Toplanmayanlar:** alarm kelimeleri ve ayarlar (yalnızca cihazda; eşleştirme cihazda yapılır), ad, e-posta, konum
(AdMob'un IP'den çıkardığı dışında), kişiler, fotoğraflar. Ürün listesinin indirilmesi kullanıcıya ait veri
içermez.

## 7. Kapalı test

Yeni kişisel hesaplarda zorunlu: **en az 12 test kullanıcısı, 14 gün**. Okur'un test grubu (aynı Google
hesapları) bu uygulama için de kullanılabilir; Play Console'da aynı e-posta listesini ekle.
