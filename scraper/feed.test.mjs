import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFeed, displayName, productId, tidyName } from './feed.mjs';
import { checkSource } from './health.mjs';

test('bağıran adlar Türkçe kurallarıyla düzelir, model kodu ve kısaltmalar korunur', () => {
  assert.equal(tidyName('Nilco S8 TOZ TORBALI ELEKTRİKLİ SÜPÜRGE'), 'Nilco S8 Toz Torbalı Elektrikli Süpürge');
  assert.equal(tidyName('İÇİM AYÇİÇEK YAĞI PET ŞİŞE'), 'İçim Ayçiçek Yağı Pet Şişe');
  assert.equal(tidyName('WEXTA VALİZ PP KÜÇÜK BOY ~55x36x25 cm'), 'Wexta Valiz PP Küçük Boy ~55x36x25 cm');
  assert.equal(tidyName('SÜT VE KAHVE 500 GR'), 'Süt ve Kahve 500 gr');
  assert.equal(tidyName('PİLİÇ/HİNDİ SALAM'), 'Piliç/Hindi Salam');
  assert.equal(tidyName('Komili Lezzetlik Zeytinyağı 1 L'), 'Komili Lezzetlik Zeytinyağı 1 L');
  assert.equal(tidyName('AL CM 81050 8 KG Çamaşır Makinesi'), 'AL CM 81050 8 KG Çamaşır Makinesi');
});

test('kaynak sağlık kontrolü', () => {
  const ok = Array.from({ length: 50 }, (_, i) => ({ name: `Ürün ${i}`, price: 10 }));
  assert.equal(checkSource(ok, 60), null);
  assert.match(checkSource(ok.slice(0, 5), 60), /ani düştü/);
  assert.equal(checkSource(ok.slice(0, 5), 10), null); // küçük kaynaklarda oran bakılmaz
  assert.match(checkSource(ok.map((p) => ({ ...p, price: null })), 60), /fiyat yok/);
  assert.equal(checkSource([], 0), null);
});

const base = { market: 'Migros', label: 'İndirimde', start: '2026-12-05', end: null, brand: 'Komili', name: 'Komili Lezzetlik Zeytinyağı 1 L', details: [], category: 'Zeytinyağı', price: 439.95, oldPrice: null, campaign: null, url: 'https://www.migros.com.tr/x' };

test('marka adda zaten varsa tekrarlanmaz', () => {
  assert.equal(displayName(base), 'Komili Lezzetlik Zeytinyağı 1 L');
  assert.equal(displayName({ ...base, brand: 'İçim', name: 'Az Yağlı Yoğurt' }), 'İçim Az Yağlı Yoğurt');
});

test('kimlik kalıcı; fiyat değişse de aynı, tarih değişince farklı', () => {
  assert.equal(productId(base), productId({ ...base, price: 299 }));
  assert.notEqual(productId(base), productId({ ...base, start: '2026-12-12' }));
  assert.match(productId(base), /^[0-9a-f]{12}$/);
});

test('süresi bitenler ve tekrarlar çıkarılır, iç alanlar taşınmaz', () => {
  const feed = buildFeed({
    today: '2026-12-05',
    sources: {},
    products: [
      base,
      { ...base },
      { ...base, name: 'Eski ürün', end: '2026-12-04' },
      { ...base, name: 'Bugün biten', end: '2026-12-05', catalogUrl: 'x', extractor: 5 },
    ],
  });
  assert.deepEqual(feed.products.map((p) => p.name), ['Komili Lezzetlik Zeytinyağı 1 L', 'Komili Bugün biten']);
  assert.equal('catalogUrl' in feed.products[1], false);
  assert.equal('brand' in feed.products[1], false);
});
