// Service worker: oyunu telefonda çevrimdışı oynanabilir yapar (PWA).
// İnternet varsa her dosyanın en yenisini alıp önbelleği günceller; yoksa önbellekten açar.
// Yeni oyun dosyası eklenirse aşağıdaki DOSYALAR listesine de ekle.
const CACHE = 'seken-nota-v1';
const DOSYALAR = [
  './', 'index.html', 'manifest.webmanifest',
  '../izgara/core.js', 'dil.js', 'dil-metin.js', 'dil-tr.js', 'haritalar.js', 'bolumler.js', 'cozumler.js', 'muzik.js', 'oyun.js', 'menu.js',
  'ikon/ikon-180.png', 'ikon/ikon-192.png', 'ikon/ikon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(DOSYALAR.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Önce ağ (en fazla 3 sn), olmazsa önbellek.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const ag = fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok) cache.put(new URL(req.url).pathname, r.clone());
      return r;
    });
    const zaman = new Promise(res => setTimeout(res, 3000));
    try {
      const r = await Promise.race([ag, zaman]);
      if (r) return r;
    } catch (_) { /* çevrimdışı */ }
    const yedek = await cache.match(req, { ignoreSearch: true })
      || (req.mode === 'navigate' && await cache.match('./'));
    return yedek || ag;
  })());
});
