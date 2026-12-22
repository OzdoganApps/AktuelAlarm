// BİM aktüel ürünlerini bim.com.tr'nin aktüel sayfasından okur.
// Sayfa ürünleri düz HTML olarak veriyor: marka, ürün adı, gramaj, fiyat.
// Telifli katalog görsellerini değil, yalnızca ürün bilgisini (ad + fiyat) alıyoruz.

import { cleanText as clean, DELAY_MS, getText as getHtml, sleep } from './util.mjs';

const BASE = 'https://www.bim.com.tr';
const AKTUEL_PATH = '/Categories/100/aktuel-urunler.aspx';

const AYLAR = {
  ocak: 1, şubat: 2, mart: 3, nisan: 4, mayıs: 5, haziran: 6,
  temmuz: 7, ağustos: 8, eylül: 9, ekim: 10, kasım: 11, aralık: 12,
};

// "08 Aralık Salı" → {start:"2026-12-08", end:"2026-12-08"}
// "05-11 Aralık"   → {start:"2026-12-05", end:"2026-12-11"}
export function parseDateLabel(label, today = new Date()) {
  const m = label.toLocaleLowerCase('tr').match(/(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s+([a-zçğıöşü]+)/);
  if (!m) return null;
  const month = AYLAR[m[3]];
  if (!month) return null;
  // Yıl sayfada yazmıyor: bugüne en yakın yılı seç (Aralık'ta "Ocak" gelecek yıldır).
  let year = today.getFullYear();
  const diffMonths = month - (today.getMonth() + 1);
  if (diffMonths < -6) year += 1;
  if (diffMonths > 6) year -= 1;
  const iso = (d) => `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return { start: iso(m[1]), end: iso(m[2] ?? m[1]) };
}

// Sayfadaki aktüel tarih listesi: [{key, label, start, end}]
export function parseDateKeys(html, today) {
  const seen = new Map();
  for (const m of html.matchAll(/Bim_AktuelTarihKey=(\d+)"[^>]*>([^<]+)</g)) {
    const key = m[1];
    const label = clean(m[2]);
    if (seen.has(key) || !label) continue;
    seen.set(key, { key, label, ...parseDateLabel(label, today) });
  }
  return [...seen.values()];
}

function parsePrice(card) {
  const whole = card.match(/class="text quantify">\s*([\d.]+)\s*,?/);
  if (!whole) return null;
  const frac = card.match(/class="kusurArea">\s*<span class="number">\s*(\d+)/);
  return Number(`${whole[1].replace(/\./g, '')}.${frac ? frac[1] : '00'}`);
}

export function parseProducts(html) {
  const products = [];
  const cards = html.split(/<div class="product /).slice(1);
  for (const card of cards) {
    if (card.startsWith('justImage')) continue; // yalnızca görsel olan afiş kartları
    const title = card.match(/<h2 class="title">([\s\S]*?)<\/h2>/);
    if (!title) continue;
    const brand = card.match(/<h2 class="subTitle">([\s\S]*?)<\/h2>/);
    const details = [...card.matchAll(/<div class="gramajadet">([\s\S]*?)<\/div>/g)]
      .map((m) => clean(m[1]).replace(/^•\s*/, ''))
      .filter(Boolean);
    const link = card.match(/<a href="(\/aktuel-urunler\/[^"]+)"/);
    products.push({
      brand: brand ? clean(brand[1]) : '',
      name: clean(title[1]),
      details,
      category: null,
      price: parsePrice(card),
      oldPrice: null,
      campaign: null,
      url: link ? BASE + link[1] : null,
    });
  }
  return products;
}

// Tüm aktüel tarihlerini (geçmiş birkaç gün + duyurulmuş gelecek günler) toplar.
export async function scrapeBim({ today = new Date(), log = () => {} } = {}) {
  const indexHtml = await getHtml(BASE + AKTUEL_PATH);
  const dates = parseDateKeys(indexHtml, today);
  const out = [];
  for (const d of dates) {
    await sleep(DELAY_MS);
    const html = await getHtml(`${BASE}${AKTUEL_PATH}?top=1&Bim_AktuelTarihKey=${d.key}`);
    const products = parseProducts(html);
    log(`BİM ${d.label}: ${products.length} ürün`);
    for (const p of products) {
      out.push({ market: 'BİM', label: d.label, start: d.start, end: d.end, ...p });
    }
  }
  return out;
}
