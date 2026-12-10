// Otomatik üretildi: scripts/build-sw.mjs — elle düzenlemeyin
const VERSION = '8085741ee813';
const CORE = 'kk-core-' + VERSION;
const BUNDLED = 'kk-bundled-audio-v1';
const USER_AUDIO = 'kk-audio-v1';
const CORE_FILES = ["./","./assets/index-CMZpe_vw.css","./assets/index-CMgLm7eR.js","./data/dini-gunler.json","./data/diyanet-times.json","./data/hadislerle-islam.json","./data/meal-timings/hk_gamidi.json","./data/quran.json","./data/tajweed.json","./fonts/amiri-400.woff","./fonts/amiri-700.woff","./fonts/amiri-quran-400.woff","./fonts/amiri.ttf","./fonts/atkinson-400.woff","./fonts/atkinson-700.woff","./fonts/harmattan-400.woff2","./fonts/harmattan-700.woff2","./fonts/kolay-rika-400.woff2","./fonts/kolay-rika-700.woff2","./fonts/lateef-400.woff","./fonts/lateef-700.woff","./fonts/noto-kufi-400.woff2","./fonts/noto-kufi-700.woff2","./fonts/noto-naskh-400.woff","./fonts/noto-naskh-700.woff","./fonts/plus_jakarta_sans.ttf","./fonts/scheherazade-400.woff","./fonts/scheherazade-700.woff","./icons/apple-touch-icon.png","./icons/favicon-48.png","./icons/icon-192.png","./icons/icon-512.png","./icons/logo-320.jpg","./icons/logo-320.webp","./icons/maskable-512.png","./images/quran_artwork.jpg","./index.html","./manifest.json"];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE).then((cache) => cache.addAll(CORE_FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      // Yalnızca eski çekirdek silinir; ses önbelleklerine dokunulmaz
      keys.filter((k) => k.startsWith('kk-core-') && k !== CORE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'kk-status') {
    caches.open(CORE).then((c) => c.keys()).then((keys) => {
      event.source && event.source.postMessage({ type: 'kk-status', version: VERSION, cached: keys.length, total: CORE_FILES.length });
    });
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // İndirilmiş hafız sesleri (everyayah) cihazdan
  if (url.hostname === 'everyayah.com') {
    event.respondWith(
      caches.open(USER_AUDIO).then((c) => c.match(req.url, { ignoreVary: true })).then((hit) => hit || fetch(req))
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Sayfa açılışı: önce ağ (3 sn), olmazsa önbellek — internetsiz açılış
  if (req.mode === 'navigate') {
    event.respondWith(
      Promise.race([
        fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CORE).then((c) => c.put('./', copy));
          return res;
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
      ]).catch(() => caches.match('./', { cacheName: CORE, ignoreVary: true }).then((r) => r || caches.match(req, { ignoreVary: true })))
    );
    return;
  }

  // Paket sesler: ilk çalınışta önbelleğe al
  if (url.pathname.includes('/offline_audio/')) {
    event.respondWith(
      caches.open(BUNDLED).then((c) => c.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) c.put(req, res.clone());
        return res;
      })))
    );
    return;
  }

  // Diğer her şey: önce önbellek
  event.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(req))
  );
});
