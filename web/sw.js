// Darkroom offline support: the page is fetched fresh when online (so updates arrive),
// and the large AI model files are kept after their first download.
const CACHE = 'darkroom-v1';
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png'])));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const keep = (res) => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); } return res; };
  if (u.pathname.includes('/ai/')) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(keep)));
  } else {
    e.respondWith(fetch(e.request).then(keep).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
  }
});
