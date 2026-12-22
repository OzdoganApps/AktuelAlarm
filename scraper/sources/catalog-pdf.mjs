// Katalog PDF'lerinin metninden ürünleri çıkarır. Katalog düzenine bağlı değil:
// fiyat = sayfadaki normal yazıdan belirgin şekilde büyük sayı (+ yanındaki küçük kuruş),
// ürün adı = fiyata en yakın küçük yazı bloğu.

// Ayrıştırma kuralları değişince artırılır: önceden işlenmiş kataloglar yeniden işlenir.
export const EXTRACTOR_VERSION = 5;

const AYLAR = {
  ocak: 1, şubat: 2, mart: 3, nisan: 4, mayıs: 5, haziran: 6,
  temmuz: 7, ağustos: 8, eylül: 9, ekim: 10, kasım: 11, aralık: 12,
};

// Fiyat olmayan, ürün adına da katılmaması gereken parçalar
const NOISE = /^(₺|tl|adet|ad|%|r|®|peşin fiyatına|\d+ taksit|.?)$/i;
// Fiyatın yanındaki rozetler: "%33 İNDİRİM", "1 ALANA / 1 BEDAVA", "YENİ"
const BADGE = /^(%\s*\d+\s*)?indirim(li)?!?$|^\d+\s+(alana|bedava)$|^yeni!?$/;
const isNoise = (str) => NOISE.test(str) || BADGE.test(str.toLocaleLowerCase('tr'));
// Başlık, dipnot ve kampanya koşulları: ürün değil (bloğun ilk satırına bakılır)
const HEADER = /geçerli|mağaza|alışveriş|@|sto[kğ]|www\.|\.com|tarihleri arasında|kazan$|taksit|uygulan|bağlayıcı/i;
// Bloğun herhangi bir yerinde geçerse ürün değil
const PROMO = /qr kod|para kazan|puan kazan|alana \d+ bedava/;
// "1 - 14 Aralık 2026" gibi tarih satırları (sayfa başlığı)
const DATE_LINE = /^\d{1,2}\s*([-–]\s*\d{1,2}\s*)?(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)/i;
// Miktar bilgisi: ürün adlarında olur, "360° HAREKET KABİLİYETİ" gibi özellik yazılarında olmaz
const QUANTITY = /\d+\s*(g|gr|kg|ml|cl|l|lt|cm|mm|m|w|kw|adet|’?'?l[ıiuü])\b/i;

// Yazı alanı: PDF'teki y, harflerin alt çizgisi; harfler yukarı doğru uzanır.
const glyphTop = (y, size) => y - size * 0.75;
const glyphBottom = (y, size) => y + size * 0.2;
const textWidth = (str, size) => str.length * size * 0.52;

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

const iso = (y, mo, d) => `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const RANGE = /(?<!\d)(\d{1,2})\s*([a-zçğıöşü]+)?\s*(\d{4})?\s*[-–]\s*(\d{1,2})\s+([a-zçğıöşü]+)\s+(\d{4})/g;
const SINGLE = /(?<!\d)(\d{1,2})\s+([a-zçğıöşü]+)\s+(\d{4})/g;

// "28 KASIM - 01 ARALIK 2026", "1-14 Aralık 2026", "24 Kasım-7 Aralık 2026" → {start, end}
// "10 Aralık 2026" → {start, end: null} (tek günlük aktüel: stoklarla sınırlı)
// Metinde birden çok tarih varsa "... geçerlidir" yanındaki tercih edilir
// (ör. sayfada ayrıca "Kampanya 02 Aralık 2026 - 02 Şubat 2027" gibi başka koşullar olabilir).
export function parseDateText(str) {
  const text = str.toLocaleLowerCase('tr');
  const found = [];
  for (const r of text.matchAll(RANGE)) {
    // r: 1 başlangıç günü, 2 ayı?, 3 yılı?, 4 bitiş günü, 5 ayı, 6 yılı
    if (!AYLAR[r[5]] || (r[2] && !AYLAR[r[2]])) continue;
    const year = Number(r[6]);
    const endMonth = AYLAR[r[5]];
    const startMonth = r[2] ? AYLAR[r[2]] : endMonth;
    const startYear = r[3] ? Number(r[3]) : startMonth > endMonth ? year - 1 : year;
    const start = iso(startYear, startMonth, r[1]);
    const end = iso(year, endMonth, r[4]);
    if (start <= end) found.push({ start, end, after: text.slice(r.index + r[0].length) });
  }
  if (!found.length) {
    for (const s of text.matchAll(SINGLE)) {
      if (AYLAR[s[2]]) found.push({ start: iso(Number(s[3]), AYLAR[s[2]], s[1]), end: null, after: text.slice(s.index + s[0].length) });
    }
  }
  if (!found.length) return null;
  const d = found.find((f) => /^.{0,40}geçerli/.test(f.after)) ?? found[0];
  return { start: d.start, end: d.end };
}

export function findValidity(pages) {
  return parseDateText(pages.flatMap((p) => p.items.map((i) => i.str)).join(' '));
}

export function pagePrices(items, textSize) {
  const prices = [];
  const used = new Set();
  const isPercentNear = (it) =>
    items.some((o) => o.str.trim() === '%' && Math.hypot(o.x - it.x, o.y - it.y) < it.size * 1.5);
  for (const [i, it] of items.entries()) {
    const s = it.str.trim().replace(/\s/g, '');
    const m = s.match(/^(\d{1,3}(?:\.\d{3})*|\d{1,6})(?:,(\d{2}))?$/);
    if (!m || it.size < textSize * 1.15 || isPercentNear(it)) continue;
    let value = Number(m[1].replace(/\./g, ''));
    let decimals = m[2];
    let dec = null;
    if (!decimals) {
      // Küçük yazılmış kuruş: hemen sağında ",50" gibi bir parça
      dec = items.find((o, j) => j !== i && /^,\d{2}$/.test(o.str.trim()) &&
        o.x > it.x && o.x - it.x < it.size * 2.5 && Math.abs(o.y - it.y) < it.size * 0.8);
      if (dec) decimals = dec.str.trim().slice(1);
    }
    // Kuruşu olan sayı kesin fiyattır; kuruşsuzsa normal yazıdan belirgin büyük olmalı.
    if (!decimals && it.size < textSize * 1.6) continue;
    if (dec) used.add(dec);
    if (decimals) value += Number(decimals) / 100;
    if (value <= 0) continue;
    const width = textWidth(m[1], it.size);
    prices.push({
      value, x: it.x, y: it.y, size: it.size,
      box: { minX: it.x, maxX: it.x + width, minY: glyphTop(it.y, it.size), maxY: glyphBottom(it.y, it.size) },
    });
    used.add(it);
  }
  // Afişlerdeki dev sayılar ("20 ₺ ve üzeri alışverişte") fiyat değil.
  const typical = median(prices.map((p) => p.size));
  return { prices: prices.filter((p) => p.size <= typical * 2.2), used };
}

// Ürün adı blokları. Tasarımcılar her ürünün yazısını tek bir kutuda yazar; bu yüzden
// PDF sırasında art arda gelen ve alt alta/yan yana duran parçaları birleştiriyoruz.
// Araya fiyat ya da ₺ gibi bir parça girerse yeni blok başlar.
export function nameBlocks(items, used, textSize) {
  const blocks = [];
  let cur = null;
  for (const it of items) {
    const str = cleanStr(it.str);
    const skip = !str || used.has(it) || isNoise(str) || /^,\d{2}$/.test(str) || /^[\d.,%]+$/.test(str);
    // Çok büyük yazılar sayfa/bölüm başlığıdır ("HAFTANIN FIRSATLARI", "KASA ARKASI İNDİRİMLERİ");
    // bazı bölümlerde ürün adları da normalden büyük (≈1,8×) yazılıyor, onları tutuyoruz.
    if (skip || it.size > textSize * 2.2) {
      if (str) cur = null; // araya giren fiyat/işaret bloğu kapatır
      continue;
    }
    const sameLine = cur && Math.abs(it.y - cur.lastY) < it.size * 0.5 && it.x - cur.lastEnd < it.size * 1.5 && it.x >= cur.lastX;
    const nextLine = cur && it.y > cur.lastY && it.y - cur.lastY < it.size * 2.2 &&
      (Math.abs(it.x - cur.minX) < it.size * 3 || Math.abs(it.x + textWidth(str, it.size) / 2 - (cur.minX + cur.maxX) / 2) < it.size * 3);
    if (sameLine) {
      cur.lines[cur.lines.length - 1].str += ` ${str}`;
    } else if (nextLine) {
      cur.lines.push({ str, size: it.size });
    } else {
      cur = { lines: [{ str, size: it.size }], minX: it.x, maxX: it.x, minY: glyphTop(it.y, it.size), maxY: it.y };
      blocks.push(cur);
    }
    cur.minX = Math.min(cur.minX, it.x);
    cur.maxX = Math.max(cur.maxX, it.x + textWidth(str, it.size));
    cur.minY = Math.min(cur.minY, glyphTop(it.y, it.size));
    cur.maxY = Math.max(cur.maxY, glyphBottom(it.y, it.size));
    cur.lastX = it.x;
    cur.lastY = it.y;
    cur.lastEnd = it.x + textWidth(str, it.size);
  }
  // Başlığı dipnot/koşul gibi duran bloklar ürün değil ("• Stok: 80 adet" gibi
  // özellik satırları ise ürünün parçası, o yüzden yalnızca ilk satıra bakıyoruz).
  return blocks.filter((b) =>
    !HEADER.test(b.lines[0].str) &&
    !DATE_LINE.test(b.lines[0].str) &&
    !PROMO.test(b.lines.map((l) => l.str).join(' ').toLocaleLowerCase('tr')) &&
    !isCallout(b) &&
    !b.lines.some((l) => l.str.length > 90) &&
    // Adı olmayan (yalnızca "•" özellik satırlarından oluşan) blok ürün çıkaramaz; fiyat da kapmasın.
    b.lines.some((l) => !l.str.startsWith('•') && /[a-zçğıöşü]{3}/i.test(l.str)));
}

// "KUMANDADAN KONTROL EDİLEBİLEN KOL VE KEPÇE", "IŞIKLI": tamamı büyük harf, madde işaretli
// özellik ya da miktar yok → ürünün resmi üzerindeki tanıtım yazısı.
function isCallout(b) {
  const text = b.lines.map((l) => l.str).join(' ');
  const letters = text.replace(/[^\p{L}]/gu, '');
  return letters.length >= 5 &&
    letters === letters.toLocaleUpperCase('tr') &&
    !QUANTITY.test(text) &&
    !b.lines.some((l) => l.str.startsWith('•'));
}

// Bazı katalog yazı tiplerinde "i" harfi \u001f olarak geliyor ("Prem\u001fum"), madde işareti
// de "ï" olarak; diğer kontrol karakterleri eşlemesi olmayan simgeler (logo vb.).
function cleanStr(s) {
  return s
    .replace(/(?<=\p{L})\u001f|\u001f(?=\p{L})/gu, 'i')
    .replace(/[\u0000-\u001f]/g, '')
    .replace(/(^|\s)[ïÏ](?=\s|$)/g, '$1•')
    .replace(/\s+/g, ' ')
    .trim();
}

// İki dikdörtgen arasındaki boşluk (iç içeyse 0); xWeight > 1 yatay uzaklığı daha pahalı yapar
function distance(a, b, xWeight = 1) {
  const dx = Math.max(b.minX - a.maxX, 0, a.minX - b.maxX);
  const dy = Math.max(b.minY - a.maxY, 0, a.minY - b.maxY);
  return Math.hypot(dx * xWeight, dy);
}

// Fiyat ile ad bloğu arasındaki eşleştirme uzaklığı. Ad ile fiyat genelde aynı sütundadır:
// yatay uzaklık iki kat sayılır, ayrıca fiyatın ne kadarı bloğun sütununa düşmüyorsa o kadar
// ceza eklenir (özellik listesi uzun olan komşu ürün, dikeyde daha yakın görünse bile kazanmasın).
function pairDistance(p, b) {
  const { minX, maxX, minY, maxY } = p.box;
  const dx = Math.max(b.minX - maxX, 0, minX - b.maxX);
  const dy = Math.max(b.minY - maxY, 0, minY - b.maxY);
  const width = maxX - minX;
  const overlap = Math.max(0, Math.min(maxX, b.maxX) - Math.max(minX, b.minX));
  return Math.hypot(dx * 2 + (1 - overlap / width) * width, dy);
}

export function extractProducts(pages) {
  const products = [];
  for (const { page, items } of pages) {
    const sizes = items.filter((i) => /[a-zçğıöşü]{3}/i.test(i.str)).map((i) => i.size);
    const textSize = median(sizes);
    if (!textSize) continue;
    // Aylık kataloglarda her sayfanın kendi geçerlilik tarihi olabilir ("02 - 08 Aralık 2026")
    const validity = parseDateText(items.map((i) => i.str).join(' '));
    const { prices, used } = pagePrices(items, textSize);
    const blocks = nameBlocks(items, used, textSize);

    // En yakın çiftlerden başlayarak eşleştir; bir bloğa en çok iki fiyat (yeni + eski).
    // Kataloglarda ürün adı fiyatın üstünde ya da yanında durur, altında değil; altta kalan
    // ad bir alt sıradaki ürünündür.
    const pairs = [];
    for (const p of prices) {
      for (const b of blocks) {
        if (b.minY > p.box.maxY) continue;
        pairs.push({ p, b, d: pairDistance(p, b) });
      }
    }
    pairs.sort((a, z) => a.d - z.d);
    const priceTaken = new Set();
    const got = new Map();
    for (const { p, b, d } of pairs) {
      if (priceTaken.has(p) || d > p.size * 2.5) continue;
      const list = got.get(b) ?? [];
      if (list.length >= 2) continue;
      // İkinci fiyat ancak ilkinin hemen yanındaysa eski fiyattır (üstü çizili fiyat)
      if (list.length === 1 && distance(list[0].box, p.box) > Math.max(p.size, list[0].size) * 0.6) continue;
      list.push(p);
      got.set(b, list);
      priceTaken.add(p);
    }
    // İkinci tur: büyük ürün resmi yüzünden fiyatı adından uzakta kalanlar.
    // Yalnızca ikisi de boşta kalmışsa ve fiyat başka bir ürüne daha yakın değilse.
    for (const { p, b, d } of pairs) {
      if (priceTaken.has(p) || got.has(b) || d > p.size * 12) continue;
      got.set(b, [p]);
      priceTaken.add(p);
    }
    // Son tur: boşta kalan fiyat, tek fiyatlı bir ürünün fiyatının hemen yanındaysa o ürünün
    // ikinci fiyatıdır (uzaklık ad bloğuna göre değil fiyata göre). Hangisinin eski fiyat olduğuna
    // aşağıda büyüklüğe bakılarak karar verilir: önce bulunan, üstü çizili eski fiyat olabilir.
    for (const p of prices) {
      if (priceTaken.has(p)) continue;
      let best = null;
      for (const [b, list] of got) {
        if (list.length !== 1 || p.value === list[0].value) continue;
        const d = distance(list[0].box, p.box);
        if (d <= Math.max(p.size, list[0].size) * 0.6 && (!best || d < best.d)) best = { b, d };
      }
      if (best) {
        got.get(best.b).push(p);
        priceTaken.add(p);
      }
    }

    for (const [b, ps] of got) {
      const values = ps.map((p) => p.value).sort((a, z) => a - z);
      const titleSize = Math.max(...b.lines.map((l) => l.size));
      const name = b.lines.filter((l) => l.size >= titleSize * 0.9 && !l.str.startsWith('•')).map((l) => l.str).join(' ');
      const details = b.lines.filter((l) => l.size < titleSize * 0.9 || l.str.startsWith('•')).map((l) => l.str.replace(/^•\s*/, ''));
      if (!name) continue;
      products.push({
        page,
        name,
        details,
        price: values[0],
        oldPrice: values.length > 1 && values[1] > values[0] ? values[1] : null,
        validFrom: validity?.start ?? null,
        validTo: validity?.end ?? null,
        _y: b.minY,
        _x: b.minX,
      });
    }
  }
  return products
    .sort((a, z) => a.page - z.page || a._y - z._y || a._x - z._x)
    .map(({ _x, _y, ...p }) => p);
}
