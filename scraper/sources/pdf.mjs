// Katalog PDF'lerinden metni çıkarır (resim değil, PDF'in içindeki gerçek metin).
// Her parça için PDF'teki sırası, sayfadaki konumu ve yazı boyutu döner.

import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

// → [{ page, items: [{ str, x, y, size, eol }] }]  (y: sayfanın üstünden aşağı doğru)
export async function readPdfText(bytes) {
  const task = getDocument({
    data: new Uint8Array(bytes),
    disableFontFace: true,
    useSystemFonts: false,
    isEvalSupported: false,
    verbosity: 0,
  });
  const doc = await task.promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const { height } = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items = [];
    for (const it of content.items) {
      if (!('str' in it)) continue;
      const [a, b, , , e, f] = it.transform;
      items.push({ str: it.str, x: e, y: height - f, size: Math.hypot(a, b), eol: it.hasEOL });
    }
    pages.push({ page: n, items });
    page.cleanup();
  }
  await task.destroy();
  return pages;
}

// PDF'teki sırayla satırlar (xpdf'in -raw çıktısına benzer).
export function rawLines(items) {
  const lines = [];
  let cur = '';
  for (const it of items) {
    cur += it.str;
    if (it.eol) {
      if (cur.trim()) lines.push(cur.trim());
      cur = '';
    }
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
