// Hakmar Express: katalog listesi /kataloglar sayfasının içinde JSON olarak duruyor
// (grup adı, başlık, PDF adresi, başlangıç/bitiş tarihi). robots.txt /api/'yi kapatıyor,
// biz yalnızca herkese açık sayfayı okuyoruz.

import { getText } from './util.mjs';
import { scrapePdfCatalogs } from './pdf-catalogs.mjs';
import { parseDateText } from './catalog-pdf.mjs';

const PAGE = 'https://www.hakmarexpress.com.tr/kataloglar';

const isoDay = (s) => (s ? s.slice(0, 10) : undefined);

export function parseHakmarCatalogs(html) {
  const text = html.replace(/\\"/g, '"');
  const seen = new Set();
  const catalogs = [];
  for (const m of text.matchAll(/\{"id":\d+,"header":[^{}]*?"targetUrl":"[^"]+\.pdf"[^{}]*\}/g)) {
    let c;
    try {
      c = JSON.parse(m[0]);
    } catch {
      continue;
    }
    if (!c.isEnabled || seen.has(c.targetUrl)) continue;
    seen.add(c.targetUrl);
    // startedAt/endedAt kataloğun sitede gösterildiği aralık; satış tarihi başlıkta yazıyor
    // ("1-14 Aralık 2026" ya da tek günlük aktüel için "10 Aralık 2026").
    // endedAt gece yarısı (ertesi gün 00:00) → son gösterim günü bir önceki gün.
    let shownUntil = isoDay(c.endedAt);
    if (c.endedAt && /T00:00:00/.test(c.endedAt)) {
      const d = new Date(`${shownUntil}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() - 1);
      shownUntil = d.toISOString().slice(0, 10);
    }
    const sale = parseDateText(c.header ?? '');
    catalogs.push({
      url: c.targetUrl,
      label: [c.groupName, c.header].filter(Boolean).join(' · '),
      start: sale?.start ?? isoDay(c.startedAt),
      end: sale?.end ?? shownUntil,
    });
  }
  return catalogs;
}

export async function scrapeHakmar({ previous, log = () => {}, fetchBytes } = {}) {
  const catalogs = parseHakmarCatalogs(await getText(PAGE));
  if (!catalogs.length) throw new Error('Hakmar: katalog bulunamadı');
  return scrapePdfCatalogs({ market: 'Hakmar', catalogs, previous, log, fetchBytes });
}
