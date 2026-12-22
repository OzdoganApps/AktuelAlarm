import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMigrosItem } from './sources/migros.mjs';
import { parseBizim } from './sources/bizim.mjs';

test('Migros: kuruş → TL, eski fiyat ve Money kampanyası', () => {
  const p = parseMigrosItem({
    name: 'Söke Un 2 Kg', brand: { name: 'Söke' }, category: { name: 'Sade Un' },
    regularPrice: 12195, shownPrice: 8995, unitPrice: '(44,98 TL/Kg)',
    crmDiscountTags: [{ tag: 'Sepette 79,90 TL' }], prettyName: 'soke-un-2-kg-p-1',
  }, '2026-12-05');
  assert.equal(p.price, 89.95);
  assert.equal(p.oldPrice, 121.95);
  assert.equal(p.campaign, 'Sepette 79,90 TL');
  assert.deepEqual(p.details, ['44,98 TL/Kg']);
  assert.equal(p.url, 'https://www.migros.com.tr/soke-un-2-kg-p-1');
});

test('Migros: indirim yoksa eski fiyat boş', () => {
  const p = parseMigrosItem({ name: 'X', regularPrice: 1000, shownPrice: 1000 }, '2026-12-05');
  assert.equal(p.oldPrice, null);
  assert.equal(p.campaign, null);
});

const card = (name, price, href) => `
<div><a href="#" class="product-item" data-enhanced-productclick='{"item_name": "${name}",
  "item_brand": "BESLER", "item_category": "Temel G&#305;da", "price": "${price}", "discount": "0"}'>
</a></div>
<a href="${href}" class="d-block px-2 productbox-link"><h2 class="productbox-name">${name}</h2></a>`;

test('Bizim Toptan: <h1> öncesindeki ortak vitrini atlar', () => {
  const html = card('Vitrin &#220;r&#252;n&#252;', '10.00', '/vitrin') + '<h1>Haftanın Fırsatları</h1>' +
    card('Besler Nar Ek&#351;isi 250 ml', '62.50', '/besler-nar') + card('Besler Sirke 2 L', '29.90', '/sirke');
  const ps = parseBizim(html, { label: 'Haftanın Fırsatları', today: '2026-12-05' });
  assert.equal(ps.length, 2);
  assert.equal(ps[0].name, 'Besler Nar Ekşisi 250 ml');
  assert.equal(ps[0].price, 62.5);
  assert.equal(ps[0].category, 'Temel Gıda');
  assert.equal(ps[1].url, 'https://www.bizimtoptan.com.tr/sirke');
});
