// Geliştirme için veri sunucusu: data/feed.json'u uygulamaya sunar.
//   node serve.mjs            → http://localhost:8099/feed.json
// Telefondan denerken bilgisayarın yerel ağ adresiyle erişilir (ör. http://192.168.1.20:8099/feed.json).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const PORT = Number(process.env.PORT) || 8099;
const FEED = new URL('./data/feed.json', import.meta.url);
// Yalnızca geliştirme: bu dosya varsa içindeki ürünler feed'e eklenir ("yeni ürün geldi" denemesi).
const TEST_PRODUCTS = new URL('./data/test-products.json', import.meta.url);

createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache');
  if (path !== '/feed.json') {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Yalnızca /feed.json var');
    return;
  }
  let feed;
  try {
    feed = JSON.parse(await readFile(FEED, 'utf8'));
  } catch {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Önce node scrape.mjs çalıştır');
    return;
  }
  const extra = await readFile(TEST_PRODUCTS, 'utf8').then(JSON.parse, () => []);
  if (extra.length) {
    feed.products = [...extra, ...feed.products];
    console.log(`${new Date().toLocaleTimeString('tr-TR')} feed + ${extra.length} test ürünü`);
  }
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(feed));
}).listen(PORT, () => console.log(`Veri sunucusu: http://localhost:${PORT}/feed.json`));
