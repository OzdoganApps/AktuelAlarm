// Kullanım:
//   node scrape.mjs                          → tüm kaynakları çekip data/aktuel.json ve data/feed.json yazar
//   node scrape.mjs airfryer "çay makinesi"  → ayrıca bu kelimelerle eşleşen ürünleri gösterir
//   node scrape.mjs --offline airfryer       → siteye gitmeden mevcut data/aktuel.json'da arar
//   node scrape.mjs --quick                  → deneme için Migros'tan yalnızca 3 sayfa çeker (Migros açıksa)
//   node scrape.mjs --allow-partial          → bir kaynak bozulsa da başarıyla biter (günlük otomatik çalışma)
//
// Çıkış kodu: 0 başarı, 1 bir kaynak alınamadı (son sağlam verisi kullanıldı), 2 veri yayınlanamayacak kadar az.

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { scrapeBim } from './sources/bim.mjs';
import { scrapeMigros } from './sources/migros.mjs';
import { scrapeBizim } from './sources/bizim.mjs';
import { scrapeSok } from './sources/sok.mjs';
import { scrapeHakmar } from './sources/hakmar.mjs';
import { findMatches, normalize } from './match.mjs';
import { todayIso } from './sources/util.mjs';
import { buildFeed } from './feed.mjs';
import { checkSource } from './health.mjs';

const OUT = new URL('./data/aktuel.json', import.meta.url);
const FEED = new URL('./data/feed.json', import.meta.url);
// Bundan az geçerli ürün varsa bir şeyler ciddi biçimde bozuktur; eski feed yerinde kalsın.
const MIN_FEED_PRODUCTS = 300;
const args = process.argv.slice(2);
const offline = args.includes('--offline');
const quick = args.includes('--quick');
const allowPartial = args.includes('--allow-partial');
const keywords = args.filter((a) => !a.startsWith('--'));
const log = (m) => console.log(m);

// Önceki çalıştırmanın verisi: işlenmiş PDF katalogları yeniden indirilmesin, bozulan kaynağın
// son sağlam verisi kullanılabilsin.
const previousData = await readFile(OUT, 'utf8').then((s) => JSON.parse(s), () => ({ products: [], sources: {} }));
const previous = previousData.products ?? [];

const SOURCES = [
  { market: 'BİM', run: () => scrapeBim({ log }) },
  // Migros kapalı (2026-12-22): site, GitHub Actions gibi veri merkezlerinden gelen istekleri 403 ile
  // reddediyor; bu engel aşılmaz. Ayrıştırıcı ve testleri duruyor; açmak için bu satırı geri al.
  // { market: 'Migros', run: () => scrapeMigros({ log, maxPages: quick ? 3 : Infinity }) },
  { market: 'Bizim Toptan', run: () => scrapeBizim({ log }) },
  { market: 'ŞOK', run: () => scrapeSok({ previous, log }) },
  { market: 'Hakmar', run: () => scrapeHakmar({ previous, log }) },
];

async function writeAtomic(url, text) {
  const tmp = new URL(`${url.href}.tmp`);
  await writeFile(tmp, text);
  await rename(tmp, url);
}

let products;
let sources = previousData.sources ?? {};
if (offline) {
  products = previous;
} else {
  products = [];
  sources = {};
  const now = new Date().toISOString();
  // Bir kaynak bozulursa (site değişti, kapalı vb.) diğerleri yine yayınlansın; bozulanın
  // son sağlam verisi kullanılır ve uygulamada "eski veri" diye işaretlenir.
  for (const s of SOURCES) {
    const prevItems = previous.filter((p) => p.market === s.market);
    const prevStatus = previousData.sources?.[s.market];
    let items = null;
    let problem = null;
    try {
      items = await s.run();
      problem = checkSource(items, prevItems.length, quick && s.market === 'Migros');
    } catch (err) {
      problem = String(err.message ?? err);
    }
    if (!problem) {
      products.push(...items);
      sources[s.market] = { ok: true, count: items.length, lastOkAt: now };
      continue;
    }
    console.error(`⚠️  ${s.market}: ${problem}`);
    products.push(...prevItems);
    sources[s.market] = {
      ok: false,
      stale: prevItems.length > 0,
      count: prevItems.length,
      error: problem,
      lastOkAt: prevStatus?.lastOkAt ?? (prevStatus?.ok ? previousData.updatedAt : null),
    };
    if (prevItems.length) console.error(`   → son sağlam veri kullanıldı (${prevItems.length} ürün)`);
  }
  await mkdir(new URL('./data/', import.meta.url), { recursive: true });
  await writeAtomic(OUT, JSON.stringify({ updatedAt: now, sources, products }));
  console.log(`\nToplam ${products.length} ürün → data/aktuel.json`);
  if (!allowPartial && Object.values(sources).some((s) => !s.ok)) process.exitCode = 1;
}

// Uygulamanın indirdiği veri: her çalıştırmada (--offline dahil) bugüne göre yeniden üretilir.
const feed = buildFeed({ products, sources, today: todayIso() });
if (feed.products.length < MIN_FEED_PRODUCTS) {
  console.error(`❌ Yalnızca ${feed.products.length} geçerli ürün var (en az ${MIN_FEED_PRODUCTS}); feed.json güncellenmedi.`);
  process.exitCode = 2;
} else {
  await writeAtomic(FEED, JSON.stringify(feed));
  console.log(`Uygulama verisi: ${feed.products.length} geçerli ürün → data/feed.json`);
}

if (keywords.length) {
  // Bitmiş aktüeller alarm değil; yalnızca bugün geçerli ya da önceden duyurulmuş olanlar.
  const today = todayIso();
  const active = products.filter((p) => !p.end || p.end >= today);
  const results = findMatches(active, keywords);
  for (const kw of keywords) {
    const r = results.find((x) => x.keyword === kw);
    console.log(`\n🔔 "${kw}": ${r ? r.products.length : 0} eşleşme`);
    for (const p of r?.products ?? []) {
      const title = normalize(p.name).startsWith(normalize(p.brand)) ? p.name : `${p.brand} ${p.name}`;
      const old = p.oldPrice ? ` (önce ${p.oldPrice} ₺)` : '';
      const extra = p.campaign ? ` [${p.campaign}]` : '';
      console.log(`   ${p.market} ${p.label} — ${title.trim()} — ${p.price} ₺${old}${extra}`);
    }
  }
}
