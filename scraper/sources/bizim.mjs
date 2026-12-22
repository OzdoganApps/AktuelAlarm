// Bizim Toptan "Haftanın Fırsatları" sayfası.
// Her ürün kartı, analitik için düzenli bir JSON taşıyor (data-enhanced-productclick).
// Sayfanın üstündeki ortak vitrin her sayfada aynı; asıl liste <h1>'den sonra başlıyor.

import { cleanText, decodeEntities, DELAY_MS, getText, sleep, todayIso } from './util.mjs';

const BASE = 'https://www.bizimtoptan.com.tr';
// Kampanya sayfaları dönemsel: biten kampanyanın sayfası 404 verir (menüde linki kalsa bile).
const PAGES = [
  { path: '/haftanin-firsatlari', label: 'Haftanın Fırsatları' },
  { path: '/gorulmemis-firsatlar', label: 'Görülmemiş Fırsatlar' },
  { path: '/dort-dortluk-firsatlar-kampanyasi', label: 'Dört Dörtlük Fırsatlar' },
  { path: '/gida-disi/firsat-urunleri', label: 'Gıda Dışı Fırsatlar' },
];

export function parseBizim(html, { label, today }) {
  const start = html.indexOf('<h1');
  if (start < 0) throw new Error('Bizim Toptan: sayfa başlığı bulunamadı');
  const body = html.slice(start);
  const products = [];
  const re = /data-enhanced-productclick='([^']+)'[\s\S]*?<a href="([^"]+)" class="d-block px-2 productbox-link">/g;
  for (const m of body.matchAll(re)) {
    let info;
    try {
      info = JSON.parse(decodeEntities(m[1]));
    } catch {
      continue;
    }
    const price = Number(info.price);
    const discount = Number(info.discount) || 0;
    products.push({
      market: 'Bizim Toptan',
      label,
      start: today,
      end: null,
      brand: cleanText(info.item_brand ?? ''),
      name: cleanText(info.item_name ?? ''),
      details: [],
      category: cleanText(info.item_category ?? '') || null,
      price: Number.isFinite(price) ? price : null,
      oldPrice: discount > 0 && Number.isFinite(price) ? Math.round((price + discount) * 100) / 100 : null,
      campaign: null,
      url: BASE + m[2],
    });
  }
  return products;
}

export async function scrapeBizim({ today = todayIso(), log = () => {} } = {}) {
  const out = [];
  const seen = new Set();
  let reached = 0;
  for (const [i, p] of PAGES.entries()) {
    if (i > 0) await sleep(DELAY_MS);
    let html;
    try {
      html = await getText(BASE + p.path);
    } catch (err) {
      if (String(err.message).startsWith('404')) {
        log(`Bizim Toptan ${p.label}: şu an kampanya yok (404)`);
        continue;
      }
      throw err;
    }
    reached++;
    const products = parseBizim(html, { label: p.label, today }).filter((x) => !seen.has(x.url));
    products.forEach((x) => seen.add(x.url));
    log(`Bizim Toptan ${p.label}: ${products.length} ürün`);
    out.push(...products);
  }
  if (reached === 0) throw new Error('Bizim Toptan: hiçbir kampanya sayfası açılmadı');
  return out;
}
