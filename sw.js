// Nätet först, sparad kopia som reserv. Då blandas aldrig gammalt och nytt, och
// spel på samma mobil fungerar utan internet.
const CACHE = 'hornsten';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((svar) => {
    if (svar.ok) { const k = svar.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, k))); }
    return svar;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
