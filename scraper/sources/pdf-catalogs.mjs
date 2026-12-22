// PDF katalog yayınlayan zincirler için ortak çalıştırıcı.
// Daha önce işlenmiş bir katalog (aynı PDF adresi) yeniden indirilmez; önceki üründen kullanılır.

import { readPdfText } from './pdf.mjs';
import { EXTRACTOR_VERSION, extractProducts, findValidity } from './catalog-pdf.mjs';
import { DELAY_MS, getBytes, sleep, todayIso } from './util.mjs';

// catalogs: [{ url, label, start?, end? }]
// fetchBytes: PDF'i getiren fonksiyon (denemelerde yerel dosya verilebilir)
export async function scrapePdfCatalogs({
  market, catalogs, previous = [], today = todayIso(), log = () => {}, fetchBytes = getBytes,
}) {
  const out = [];
  let downloaded = 0;
  for (const c of catalogs) {
    if (c.end && c.end < today) continue; // süresi bitmiş katalog
    const cached = previous.filter((p) =>
      p.market === market && p.catalogUrl === c.url && p.extractor === EXTRACTOR_VERSION);
    if (cached.length) {
      log(`${market} ${c.label}: ${cached.length} ürün (önceden işlenmiş)`);
      out.push(...cached);
      continue;
    }
    if (downloaded++) await sleep(DELAY_MS);
    const bytes = await fetchBytes(c.url);
    if (!bytes) {
      log(`${market} ${c.label}: atlandı`);
      continue;
    }
    const pages = await readPdfText(bytes);
    const validity = findValidity(pages);
    // Kataloğun tamamı için yedek tarih. Burada katalog atılmaz: aylık bir katalogda ilk bulunan
    // tarih ilk haftanınki olabilir ama sonraki sayfalar ay sonuna kadar geçerlidir. Süresi biten
    // ürünleri uygulama kendi tarihine bakarak gizler.
    const start = c.start ?? validity?.start ?? today;
    const end = c.end ?? validity?.end ?? null;
    const products = extractProducts(pages).map((p) => ({
      market,
      label: c.label,
      // Sayfanın kendi tarihi varsa o geçerli (aylık katalogda haftalık sayfalar)
      start: p.validFrom ?? start,
      end: p.validTo ?? end,
      brand: '',
      name: p.name,
      details: p.details,
      category: null,
      price: p.price,
      oldPrice: p.oldPrice,
      campaign: null,
      url: c.url,
      catalogUrl: c.url,
      extractor: EXTRACTOR_VERSION,
    }));
    log(`${market} ${c.label}: ${products.length} ürün (${pages.length} sayfalık PDF)`);
    out.push(...products);
  }
  return out;
}
