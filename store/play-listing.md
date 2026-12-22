# Aktüel Alarmı — Google Play mağaza kaydı

Play Console → **Büyüme → Mağaza girişi → Ana mağaza girişi** ekranına bu metinleri yapıştır.
Varsayılan dil: **Türkçe – tr-TR**.

| Alan | Sınır | Değer |
|---|---|---|
| Uygulama adı | 30 | `Aktüel Alarmı: Fırsat Takibi` (28) |
| Kısa açıklama | 80 | `Aradığın ürün aktüele ya da indirime girince haber al. Hesap yok, ücretsiz.` (75) |
| Kategori | — | Alışveriş (Shopping) |
| Etiketler | 5'e kadar | Play'in listesinden alışveriş, indirim/kupon, fiyat karşılaştırma anlamına gelenleri seç |
| İletişim e-postası | — | `appokur@gmail.com` |
| Gizlilik politikası | — | `https://ozdoganapps.github.io/AktuelAlarm/privacy.html` |
| Web sitesi | — | `https://ozdoganapps.github.io` (app-ads.txt bu adresin kökünde) |

**Marka adları:** Uygulama adında, kısa açıklamada, ikonda ve ekran görüntülerinde market adı/logosu
kullanma. Tam açıklamada marketler yalnızca kaynak olarak ve "bağlantılı değildir" notuyla geçiyor. Bu, Play'in
taklit ve fikri mülkiyet kurallarına takılma riskini düşürür.

## Tam açıklama (tr-TR)

```
Aradığın ürün marketlerin aktüel ürünlerine ya da indirimlerine girince haberin olsun. Her hafta katalog karıştırmana gerek yok: Aktüel Alarmı senin yerine bakar.

ALARMINI KUR
• "airfryer", "matkap", "kamp sandalyesi", "zeytinyağı" gibi bir kelime yaz, gerisini bize bırak.
• Alakasız ürünleri hariç tut: "airfryer" alarmında pişirme kağıtları gelmesin.
• İstersen fiyat sınırı koy, yalnızca istediğin marketleri seç.
• Kaydetmeden önce şu an kaç ürünün eşleştiğini gör.

ÖNCEDEN HABER AL
• Çoğu aktüel satış gününden günler önce duyurulur; alarmına uyan ürün çıkınca bildirim gelir.
• Her üründe satış tarihi açıkça yazar: "Yarın satışta", "Bugün son gün", "8 Aralık'a kadar".
• Yeni gelen fırsatlar listende "Yeni" diye işaretlenir.

TÜM FIRSATLARDA ARA
• BİM, ŞOK, Migros, Hakmar ve Bizim Toptan'ın güncel aktüel ve indirimlerinde tek yerden ara.
• Eski ve yeni fiyatı, indirim oranını gör; beğendiğin fırsatı arkadaşınla paylaş.

GİZLİLİĞİNE SAYGILI
• Hesap açman gerekmez.
• Alarmların telefonunda kalır; ürünler alarmlarınla telefonunda eşleştirilir, kelimelerin hiçbir yere gönderilmez.

Açık ve koyu tema desteği vardır.

AKTÜEL ALARMI PLUS
Aktüel Alarmı ücretsizdir ve reklam içerir. Plus tek seferlik satın alımla reklamları kaldırır. Abonelik yoktur.

Aktüel Alarmı marketlerle bağlantılı değildir. Bilgiler marketlerin herkese açık sitelerinden ve kataloglarından derlenir; mağazadaki fiyat ve stok farklı olabilir.
```

> Plus satışı ilk sürümde açık değilse (IAPKit anahtarı olmadan derlenen sürüm) "AKTÜEL ALARMI PLUS" paragrafını
> "Aktüel Alarmı ücretsizdir ve reklam içerir." cümlesiyle değiştir. Mağaza metni uygulamada olmayan bir şeyi vaat etmemeli.

## Görseller

| Play Console alanı | Dosya | Durum |
|---|---|---|
| Uygulama simgesi (512×512) | `store/play-icon-512.png` | Hazır (`npm run icons` ile yeniden üretilir) |
| Öne çıkan grafik (1024×500) | `store/feature-graphic-1024x500.png` | Hazır |
| Telefon ekran görüntüleri (2–8, 9:16) | `store/screenshots/01-firsatlar.png` … `05-alarmlar.png` (1080×1920, bu sırayla yükle) | Hazır |

Ekran görüntülerinde marketlerin logosu görünmemeli; ürün adları ve market adı metin olarak görünebilir.
Görüntüler gerçek telefonda, reklamsız ve örnek alarmlarla çekildi; üstlerinde kısa başlıklar var. Ham telefon
görüntüsü (9:20) Play'in oran sınırını aşar; bu yüzden 1080×1920 çerçeveye yerleştirildi.
