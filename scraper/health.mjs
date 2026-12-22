// Bir kaynağın bu çalıştırmada getirdiği verinin sağlam olup olmadığı. Sorun varsa açıklama döner,
// yoksa null. Site tasarımı değişince ayrıştırıcı hata vermeden 0 ürün döndürebilir; bunu
// "başarı" saymak, kullanıcıların alarmlarını sessizce boşaltırdı.

// Önceki sağlam çalıştırmaya göre bu oranın altına düşmek bozulma işaretidir.
const MIN_RATIO = 0.3;
// Önceki sayı bundan küçükse oran karşılaştırması anlamsız (ör. Bizim Toptan'ın kampanyaları 0-20 arası).
const MIN_COMPARABLE = 20;

export function checkSource(items, previousCount, partialRun = false) {
  if (!Array.isArray(items)) return 'ürün listesi alınamadı';
  const priced = items.filter((p) => Number.isFinite(p.price) && p.price > 0 && p.name?.trim());
  if (items.length && priced.length < items.length * 0.8) {
    return `ürünlerin çoğunda ad ya da fiyat yok (${priced.length}/${items.length})`;
  }
  if (partialRun) return null;
  if (previousCount >= MIN_COMPARABLE && items.length < previousCount * MIN_RATIO) {
    return `ürün sayısı ani düştü (${previousCount} → ${items.length}); site değişmiş olabilir`;
  }
  return null;
}
