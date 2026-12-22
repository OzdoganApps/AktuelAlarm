import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matches, normalize } from './match.mjs';
import { parseDateLabel } from './sources/bim.mjs';

const p = (brand, name, details = []) => ({ brand, name, details });

test('Türkçe büyük/küçük harf ve aksanlar', () => {
  assert.equal(normalize('İÇİM YARIM YAĞLI'), 'icim yarim yagli');
  assert.equal(normalize('IŞIK'), 'isik');
  assert.ok(matches(p('İÇİM', 'AYÇİÇEK YAĞI'), 'ayçiçek yağı'));
  assert.ok(matches(p('Turna', 'Ayçiçek Yağı'), 'aycicek yagi'));
});

test('boşluk ve tire farkı', () => {
  assert.ok(matches(p('Kiwi', 'Air Fryer 4 L'), 'airfryer'));
  assert.ok(matches(p('Kiwi', 'Airfryer'), 'air fryer'));
  assert.ok(matches(p('Sinbo', 'Çay-Makinesi'), 'çay makinesi'));
});

test('kelimeler farklı sırada', () => {
  assert.ok(matches(p('Arzum', 'Makinesi Türk Kahvesi'), 'türk kahvesi makinesi'));
});

test('alakasız ürün eşleşmez', () => {
  assert.ok(!matches(p('Sek', 'Yarım Yağlı Süt'), 'airfryer'));
  assert.ok(!matches(p('Sek', 'Süt'), ''));
});

test('kategori üzerinden de bulur', () => {
  assert.ok(matches({ brand: 'Dyson', name: 'V15 Detect', category: 'Dikey Süpürge', details: [] }, 'süpürge'));
});

test('tarih etiketleri', () => {
  const today = new Date('2026-12-05');
  assert.deepEqual(parseDateLabel('08 Aralık Salı', today), { start: '2026-12-08', end: '2026-12-08' });
  assert.deepEqual(parseDateLabel('05-11 Aralık', today), { start: '2026-12-05', end: '2026-12-11' });
  assert.deepEqual(parseDateLabel('02 Ocak Cuma', today), { start: '2027-01-02', end: '2027-01-02' });
});
