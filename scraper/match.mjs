// Kullanıcının alarm kelimelerini ürünlerle eşleştirir.
// Bağımlılığı yok; aynı dosya ileride uygulamada (Expo) da kullanılabilir.

const FOLD = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

// "AİR FRYER", "Air-Fryer", "airfryer" → hepsi "airfryer" olur.
export function normalize(text) {
  return text
    .toLocaleLowerCase('tr')
    .normalize('NFD').replace(/[̇]/g, '') // "İ".toLowerCase() → "i̇" artığını temizle
    .normalize('NFC')
    .replace(/[çğıöşüâîû]/g, (c) => FOLD[c])
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

const squash = (s) => s.replace(/ /g, '');

export function productText(p) {
  return normalize([p.brand, p.name, p.category ?? '', ...(p.details ?? [])].join(' '));
}

// Kelimenin her parçası ürün metninde geçmeli. Boşluklar yok sayılır,
// böylece "air fryer" ile "airfryer" birbirini bulur.
export function matches(product, keyword) {
  const kw = normalize(keyword);
  if (!kw) return false;
  const text = productText(product);
  if (squash(text).includes(squash(kw))) return true;
  return kw.split(' ').every((part) => text.includes(part));
}

export function findMatches(products, keywords) {
  return keywords
    .map((keyword) => ({ keyword, products: products.filter((p) => matches(p, keyword)) }))
    .filter((r) => r.products.length > 0);
}
