// Uygulamanın indirdiği veri (data/feed.json): yalnızca bugün geçerli ya da önceden duyurulmuş
// ürünler, uygulamanın kullandığı alanlarla. Toplayıcının iç alanları (catalogUrl, extractor) burada yok.

import { createHash } from 'node:crypto';
import { normalize } from './match.mjs';

export const FEED_VERSION = 1;

// Büyük harfle "bağıran" adları (BİM'de sık: "NİLCO S8 TOZ TORBALI ELEKTRİKLİ SÜPÜRGE") Türkçe
// kurallarıyla düzeltir: "Nilco S8 Toz Torbalı Elektrikli Süpürge". Model kodları (rakam içeren),
// kısaltmalar ve birimler korunur; normal yazılmış adlara dokunulmaz.
const ACRONYMS = new Set(['LED', 'USB', 'TWS', 'LCD', 'ABS', 'BPA', 'XXL', 'XL', 'XS', 'PP', 'TV', 'WC', 'UV', 'HD',
  'PVC', 'RGB', 'IPS', 'HDMI', 'SSD', 'PC', 'BT', 'AL', 'CM', 'NX', 'D', 'P', 'S', 'M', 'L']);
const SMALL_WORDS = { VE: 've', İLE: 'ile', VEYA: 'veya', İÇİN: 'için' };
const UNITS = { KG: 'kg', GR: 'gr', G: 'g', ML: 'ml', LT: 'lt', MM: 'mm', CL: 'cl' };

function capitalize(segment) {
  const lower = segment.toLocaleLowerCase('tr');
  return lower.replace(/\p{L}/u, (c) => c.toLocaleUpperCase('tr'));
}

export function tidyName(name) {
  const letters = name.replace(/[^\p{L}]/gu, '');
  if (letters.length < 6) return name;
  const upper = [...letters].filter((c) => c !== c.toLocaleLowerCase('tr')).length;
  if (upper / letters.length < 0.8) return name;
  return name
    .split(/(\s+)/)
    .map((word, i) => {
      // boşluk, model kodu (rakam içeren) ve zaten küçük yazılmış sözcük ("cm") olduğu gibi kalır
      if (/^\s*$/.test(word) || /\d/.test(word) || word === word.toLocaleLowerCase('tr')) return word;
      const bare = word.replace(/[^\p{L}+]/gu, '');
      if (ACRONYMS.has(bare)) return word;
      if (UNITS[bare]) return word.replace(bare, UNITS[bare]);
      if (i > 0 && SMALL_WORDS[bare]) return word.replace(bare, SMALL_WORDS[bare]);
      return word.split(/([/-])/).map((part) => (/[/-]/.test(part) ? part : capitalize(part))).join('');
    })
    .join('');
}

// Marka ürün adında zaten geçiyorsa tekrar etme ("Komili Komili Lezzetlik" olmasın).
export function displayName(p) {
  const brand = (p.brand ?? '').trim();
  if (!brand || normalize(p.name).startsWith(normalize(brand))) return p.name.trim();
  return `${brand} ${p.name}`.trim();
}

// Kalıcı kimlik: aynı ürün sonraki çalıştırmalarda aynı kimliği alır; uygulama "bu ürün için
// zaten bildirim gönderdim" diye bunu saklar. Fiyat kimliğe girmez (fiyat değişse de aynı ürün).
export function productId(p) {
  const key = [p.market, p.url ?? '', normalize(displayName(p)), p.start ?? ''].join('|');
  return createHash('sha1').update(key).digest('hex').slice(0, 12);
}

export function buildFeed({ products, sources, today, updatedAt = new Date().toISOString() }) {
  const seen = new Set();
  const out = [];
  for (const p of products) {
    if (p.end && p.end < today) continue; // süresi bitmiş
    const id = productId(p);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      market: p.market,
      label: p.label,
      start: p.start ?? null,
      end: p.end ?? null,
      name: tidyName(displayName(p)),
      details: p.details ?? [],
      category: p.category ?? null,
      price: p.price,
      oldPrice: p.oldPrice ?? null,
      campaign: p.campaign ?? null,
      url: p.url ?? null,
    });
  }
  return { version: FEED_VERSION, updatedAt, sources, products: out };
}
