// ŞOK: resmi katalog PDF'leri kurumsal sitedeki "Haftanın Fırsatları" sayfasında.
// (sokmarket.com.tr bir online market; mağaza aktüeli orada veri olarak yok.)

import { cleanText, getText } from './util.mjs';
import { scrapePdfCatalogs } from './pdf-catalogs.mjs';
import { parseDateText } from './catalog-pdf.mjs';

const BASE = 'https://kurumsal.sokmarket.com.tr';
const PAGE = `${BASE}/tr/firsatlar`;

// <a href="/uploads/pdf/x.pdf">Haftanın Fırsatları 1 - 31 Aralık İndir ⬇</a>
export function parseSokCatalogs(html) {
  const seen = new Set();
  const catalogs = [];
  for (const m of html.matchAll(/<a[^>]+href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = new URL(m[1], BASE).href;
    if (seen.has(url)) continue;
    seen.add(url);
    const label = cleanText(m[2]).replace(/\s*İndir\b.*$/i, '').trim() || 'Katalog';
    // Etikette yıl varsa ("28 Kasım - 1 Aralık 2026") süresi bitmişi indirmeden atlayabiliriz;
    // yoksa tarih PDF'in içinden okunur.
    const dates = parseDateText(label);
    catalogs.push(dates ? { url, label, start: dates.start, end: dates.end ?? undefined } : { url, label });
  }
  return catalogs;
}

export async function scrapeSok({ previous, log = () => {}, fetchBytes } = {}) {
  const catalogs = parseSokCatalogs(await getText(PAGE));
  if (!catalogs.length) throw new Error('ŞOK: katalog bağlantısı bulunamadı');
  return scrapePdfCatalogs({ market: 'ŞOK', catalogs, previous, log, fetchBytes });
}
