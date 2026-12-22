import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractProducts, parseDateText } from './sources/catalog-pdf.mjs';
import { parseSokCatalogs } from './sources/sok.mjs';
import { parseHakmarCatalogs } from './sources/hakmar.mjs';

// PDF metin parçası: x, y (alt çizgi, yukarıdan), punto
const t = (str, x, y, size, eol = true) => ({ str, x, y, size, eol });
const page = (items) => [{ page: 1, items }];

test('ŞOK düzeni: büyük fiyat, hemen üstündeki ürün adına gider', () => {
  const ps = extractProducts(page([
    t('175', 834, 1999, 105), t('adet', 979, 1927, 20), t('peşin fiyatına', 864, 2023, 17),
    t('Yarış Arabası', 846, 1878, 21), t('• 33 x 10 x 6 cm', 846, 1897, 16),
    t('Dinozor', 619, 2032, 21), t('Fırlatıcı', 619, 2057, 21), t('• 10 cm dinozor', 619, 2077, 16),
    t('599', 600, 2250, 105),
  ]));
  const by = Object.fromEntries(ps.map((p) => [p.name, p]));
  assert.equal(by['Yarış Arabası'].price, 175);
  assert.deepEqual(by['Yarış Arabası'].details, ['33 x 10 x 6 cm']);
  assert.equal(by['Dinozor Fırlatıcı'].price, 599);
});

test('Hakmar düzeni: küçük kuruş birleşir, yan yana ürünler karışmaz', () => {
  const ps = extractProducts(page([
    t('59', 63, 344, 15.7, false), t(',50', 80, 340, 9.2), t('Yoğurt Laktozsuz', 52, 318, 7.5), t('750 g Çamlıbel', 55, 326, 7.5), t('₺', 85, 346, 7.1),
    t('79', 170, 343, 15.7, false), t(',50', 186, 339, 9.2), t('Yoğurt Organik', 162, 317, 7.5), t('750 g İçim', 169, 325, 7.5), t('₺', 192, 345, 7.1),
  ]));
  assert.equal(ps.length, 2);
  assert.deepEqual(ps.map((p) => [p.name, p.price]).sort(), [
    ['Yoğurt Laktozsuz 750 g Çamlıbel', 59.5],
    ['Yoğurt Organik 750 g İçim', 79.5],
  ]);
});

test('indirim: yan yana iki fiyat → yeni ve eski; % yanındaki sayı fiyat değil', () => {
  const ps = extractProducts(page([
    t('%', 549, 424, 21), t('34', 545, 442, 21),
    t('129', 464, 452, 20, false), t(',00', 503, 444, 11.7),
    t('194', 467, 423, 20.5, false), t(',50', 507, 417, 12),
    t('Kahve 15’li', 389, 412, 12.8), t('Nescafe', 403, 428, 12.8),
  ]));
  assert.equal(ps.length, 1);
  assert.equal(ps[0].price, 129);
  assert.equal(ps[0].oldPrice, 194.5);
});

test('dipnotlar ve kampanya koşulları ürün sayılmaz', () => {
  const ps = extractProducts(page([
    t('Fiyatlar 28 Kasım - 01 Aralık 2026 tarihleri arasında geçerlidir.', 150, 2700, 15),
    t('300 ve üzeri 3 taksit uygulanmaktadır.', 800, 2737, 15),
    t('999', 820, 2650, 105),
    t('Pelüş Tilki', 1650, 1662, 21), t('599', 1645, 1785, 105),
  ]));
  assert.deepEqual(ps.map((p) => p.name), ['Pelüş Tilki']);
});

test('rozetler ve tanıtım yazıları fiyat kapmaz; "ï" madde işareti', () => {
  const ps = extractProducts(page([
    t('Duru', 1727, 1022, 16), t('Türk Hamamı', 1727, 1041, 16), t('Klasik Sabun', 1727, 1061, 16), t('ï 4x200 g', 1727, 1077, 14),
    t('149', 1673, 1150, 46.8), t('99', 1704, 1216, 55.3), t('%33', 1785, 1132, 26.2), t('iNDiRiM', 1786, 1158, 20.6),
    t('Drift Atan Araba', 200, 500, 21), t('• 1:16 ölçekli', 200, 520, 16), t('350', 190, 640, 105),
    t('360° HAREKET KABİLİYETİ', 420, 600, 21),
  ]));
  const by = Object.fromEntries(ps.map((p) => [p.name, p]));
  assert.deepEqual(Object.keys(by).sort(), ['Drift Atan Araba', 'Duru Türk Hamamı Klasik Sabun']);
  assert.equal(by['Duru Türk Hamamı Klasik Sabun'].price, 99);
  assert.equal(by['Duru Türk Hamamı Klasik Sabun'].oldPrice, 149);
  assert.deepEqual(by['Duru Türk Hamamı Klasik Sabun'].details, ['4x200 g']);
  assert.equal(by['Drift Atan Araba'].price, 350);
});

test('fiyat, altındaki sıranın adına değil üstündeki kendi adına gider', () => {
  // Ad üstte, arada büyük resim, fiyat altta; bir alt sıranın adı fiyata daha yakın.
  const ps = extractProducts(page([
    t('Esnek Figür', 656, 1151, 21), t('350', 563, 1677, 105),
    t('Uzaktan Kumandalı', 75, 1841, 21), t('Drift Atan Araba', 75, 1866, 21), t('1.750', 271, 2249, 105),
  ]));
  const by = Object.fromEntries(ps.map((p) => [p.name, p.price]));
  assert.deepEqual(by, { 'Esnek Figür': 350, 'Uzaktan Kumandalı Drift Atan Araba': 1750 });
});

test('özellik listesi uzun komşu, başka sütundaki fiyatı kapmaz', () => {
  const ps = extractProducts(page([
    t('4’lü Slim Organizer Set', 1092, 899, 22),
    // uzun özellik listesi: aşağıya doğru 1085'e kadar iniyor
    ...Array.from({ length: 9 }, (_, i) => t(`• Özellik ${i + 1}`, 1092, 925 + i * 20, 16)),
    t('Çok Amaçlı', 1304, 952, 22), t('Metal Kilitli Çanta', 1304, 978, 22), t('• Metal kilit', 1304, 1000, 16),
    t('550', 1318, 1313, 105), t('450', 1082, 1324, 105),
  ]));
  const by = Object.fromEntries(ps.map((p) => [p.name, p.price]));
  assert.deepEqual(by, { '4’lü Slim Organizer Set': 450, 'Çok Amaçlı Metal Kilitli Çanta': 550 });
});

test('sayfa tarihi: "geçerlidir" yanındaki tarih seçilir', () => {
  const text = 'HAFTANIN FIRSATLARI 02 - 08 ARALIK 2026 TARİHLERİ ARASINDA GEÇERLİDİR Kampanya 02 Aralık 2026 - 02 Şubat 2027 tarihleri arasında geçerlidir';
  assert.deepEqual(parseDateText(text), { start: '2026-12-02', end: '2026-12-08' });
  assert.deepEqual(parseDateText('Kampanya 02 Aralık 2026 - 02 Şubat 2027'), { start: '2026-12-02', end: '2027-02-02' });
});

test('tarih metinleri', () => {
  assert.deepEqual(parseDateText('28 KASIM - 01 ARALIK 2026 TARİHLERİ'), { start: '2026-11-28', end: '2026-12-01' });
  assert.deepEqual(parseDateText('1-14 Aralık 2026'), { start: '2026-12-01', end: '2026-12-14' });
  assert.deepEqual(parseDateText('24 Kasım-7 Aralık 2026'), { start: '2026-11-24', end: '2026-12-07' });
  assert.deepEqual(parseDateText('28 Aralık - 3 Ocak 2027'), { start: '2026-12-28', end: '2027-01-03' });
  assert.deepEqual(parseDateText('10 Aralık 2026'), { start: '2026-12-10', end: null });
});

test('ŞOK katalog bağlantıları', () => {
  const html = '<a href="/uploads/pdf/a.pdf" target="_blank"><span>Haftanın Fırsatları</span> 1 - 31 Aralık <b>İndir ⬇</b></a>';
  assert.deepEqual(parseSokCatalogs(html), [
    { url: 'https://kurumsal.sokmarket.com.tr/uploads/pdf/a.pdf', label: 'Haftanın Fırsatları 1 - 31 Aralık' },
  ]);
});

test('Hakmar katalogları: satış tarihi başlıktan', () => {
  const html = String.raw`{\"id\":360,\"header\":\"10 Aralık 2026\",\"description\":\"\",\"sequence\":0,\"groupId\":2,\"groupName\":\"Perşembe Aktüel Ürünler\",\"previewImage\":\"x.webp\",\"targetUrl\":\"https://s3/x.pdf\",\"isEnabled\":true,\"showAlways\":false,\"startedAt\":\"2026-12-02T00:00:00+03:00\",\"endedAt\":\"2026-12-30T00:00:00+03:00\"}`;
  assert.deepEqual(parseHakmarCatalogs(html), [
    { url: 'https://s3/x.pdf', label: 'Perşembe Aktüel Ürünler · 10 Aralık 2026', start: '2026-12-10', end: '2026-12-29' },
  ]);
});
