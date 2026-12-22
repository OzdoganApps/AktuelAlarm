// Kaynakların ortak kullandığı yardımcılar.

// Bot olduğumuzu açıkça söylüyoruz (iletişim adresiyle); bu kimlikle engellenen siteleri kullanmıyoruz.
export const USER_AGENT = 'AktuelAlarmBot/1.0 (+https://ozdoganapps.github.io/AktuelAlarm/)';
export const DELAY_MS = 1500; // siteleri yormamak için istekler arası bekleme

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Geçici hatalarda (ağ kopması, zaman aşımı, 5xx, 429) birkaç kez dener; 404 gibi kalıcı
// hatalarda hemen vazgeçer. Hata mesajı "404: adres" biçiminde (kaynaklar buna bakıyor).
async function request(url, { accept, timeoutMs = 30_000, retries = 2 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt) await sleep(3000 * attempt);
    let res;
    try {
      res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, ...(accept ? { Accept: accept } : {}) },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      lastError = err;
      continue;
    }
    if (res.ok) return res;
    lastError = new Error(`${res.status}: ${url}`);
    if (res.status < 500 && res.status !== 429) throw lastError;
  }
  throw lastError;
}

export async function getText(url) {
  return (await request(url)).text();
}

export async function getJson(url) {
  return (await request(url, { accept: 'application/json' })).json();
}

export async function getBytes(url) {
  const res = await request(url, { timeoutMs: 180_000 });
  return new Uint8Array(await res.arrayBuffer());
}

export function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

export const cleanText = (s) => decodeEntities(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

export const todayIso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
