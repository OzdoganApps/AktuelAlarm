// Migros Sanal Market'in "Tüm İndirimli Ürünler" listesi.
// Site bu listeyi kendi JSON API'sinden çekiyor; robots.txt yalnızca /arama'yı kapatıyor.
// Not: Bunlar aktüel değil, online indirimler; tarih aralığı verilmiyor.

import { DELAY_MS, getJson, sleep, todayIso } from './util.mjs';

const BASE = 'https://www.migros.com.tr';
const LIST = `${BASE}/rest/search/screens/tum-indirimli-urunler-dt-0`;

const tl = (kurus) => (typeof kurus === 'number' ? kurus / 100 : null);

export function parseMigrosItem(x, today) {
  const price = tl(x.shownPrice);
  const oldPrice = tl(x.regularPrice);
  const campaign = (x.crmDiscountTags ?? []).map((t) => t.tag).filter(Boolean).join(' · ') || null;
  return {
    market: 'Migros',
    label: 'İndirimde',
    start: today,
    end: null,
    brand: x.brand?.name ?? '',
    name: x.name,
    details: x.unitPrice ? [x.unitPrice.replace(/[()]/g, '')] : [],
    category: x.category?.name ?? null,
    price,
    oldPrice: oldPrice && price && oldPrice > price ? oldPrice : null,
    campaign,
    url: x.prettyName ? `${BASE}/${x.prettyName}` : null,
  };
}

export async function scrapeMigros({ today = todayIso(), maxPages = Infinity, log = () => {} } = {}) {
  const out = [];
  let pageCount = 1;
  for (let page = 1; page <= Math.min(pageCount, maxPages); page++) {
    if (page > 1) await sleep(DELAY_MS);
    const json = await getJson(`${LIST}?page=${page}`);
    const info = json?.data?.searchInfo;
    if (!info) throw new Error(`Migros: beklenmeyen yanıt (sayfa ${page})`);
    pageCount = info.pageCount;
    for (const x of info.storeProductInfos ?? []) {
      if (x.status && x.status !== 'IN_SALE') continue;
      out.push(parseMigrosItem(x, today));
    }
  }
  log(`Migros indirimli: ${out.length} ürün (${Math.min(pageCount, maxPages)}/${pageCount} sayfa)`);
  return out;
}
