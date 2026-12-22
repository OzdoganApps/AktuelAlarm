# Aktüel Alarmı

Kullanıcı "airfryer", "matkap" gibi kelimelere alarm kurar; ürün bir markette aktüele ya da indirime
girince bildirim gelir. İki parçadan oluşur:

| Klasör | Ne yapar |
|---|---|
| `scraper/` | Marketlerin sitelerinden ve PDF kataloglarından ürünleri toplar, uygulamanın indirdiği `data/feed.json`'u üretir |
| `app/` | Expo (SDK 58) uygulaması: alarmlar, fırsatlar, arama, arka planda kontrol ve bildirim |

## Kaynaklar

BİM (aktüel sayfası), Bizim Toptan (kampanya sayfaları), ŞOK ve Hakmar (resmi PDF kataloglar).
A101, CarrefourSA ve Metro botlara kapalı; Migros da veri merkezi trafiğini (GitHub Actions) 403 ile
reddettiği için kapalı. Korumalar aşılmaz.
Yalnızca ürün bilgisi (ad, fiyat, tarih) alınır; katalog görselleri ve market logoları kullanılmaz.

## Çalıştırma

```powershell
cd scraper
node scrape.mjs          # tüm kaynakları çek, data/aktuel.json + data/feed.json yaz (~4 dk)
node scrape.mjs --offline süpürge   # siteye gitmeden kayıtlı veride ara, feed.json'u yeniden üret
node --test              # toplayıcı testleri
node serve.mjs           # feed.json'u http://localhost:8099/feed.json adresinde sun
```

```powershell
cd app
npm run web              # tarayıcıda dene (bildirim/arka plan yok)
npm test                 # eşleştirme ve tarih testleri
npm run typecheck
```

Telefonda denerken veri adresi bilgisayarın yerel ağ adresi olmalı:

```powershell
$env:EXPO_PUBLIC_FEED_URL = "http://192.168.1.20:8099/feed.json"; npx expo run:android --device
```

## Nasıl çalışır

- Uygulama açılışta önce cihazda saklanan veriyi gösterir, sonra güncelini indirir.
- Arka plan görevi (`src/lib/background-task.ts`) yaklaşık 6 saatte bir veriyi indirir; alarma uyan ve
  daha önce bildirilmemiş ürünler için bildirim gönderir. Uygulamada zaten görülen eşleşmeler bildirilmez.
- Görev `index.js`'te en başta tanımlanır; uygulama kapalıyken de bulunabilmesi için ekran dosyalarına
  taşınmamalı.
