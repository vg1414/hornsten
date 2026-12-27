// Nätet först, sparad kopia som reserv. Då blandas aldrig gammalt och nytt, och
// spel på samma mobil fungerar utan internet.
const CACHE = 'hornsten';
// Allt som behövs för att spela på samma mobil sparas redan vid första besöket.
const FILER = ['./', 'style.css', 'film.css', 'manifest.webmanifest', 'h-180.png', 'h-192.png',
  ...['app', 'bas', 'skal', 'spelplan', 'lokal', 'rum', 'utmaning', 'chatt', 'partilista', 'enhet', 'kontakt', 'besok', 'bilder', 'delar', 'regelbild', 'uppdatera', 'fest', 'regler', 'dator', 'glas', 'effekter', 'nat', 'notis', 'partier', 'film', 'firebase-config'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILER)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // no-cache: fråga alltid servern om filen är ändrad, annars kan gamla och nya filer blandas efter en publicering.
  e.respondWith((e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' })).then((svar) => {
    if (svar.ok) { const k = svar.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, k))); }
    return svar;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// Notiser: "din tur" från tjänsten. Ett tryck öppnar rätt rum.
self.addEventListener('push', (e) => {
  const d = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(d.titel || 'Hörnsten', { body: d.text || '', icon: 'h-192.png', badge: 'h-192.png', tag: (d.kod || 'test') + (d.chatt ? '-chatt' : ''), renotify: true, data: { kod: d.kod, chatt: d.chatt, utmaning: d.utmaning } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const { kod = '', chatt, utmaning } = e.notification.data || {};
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((c) => {
    if (!c.length) return self.clients.openWindow('./#' + kod + (chatt ? '-chatt' : utmaning ? '-utmaning' : ''));
    c[0].postMessage({ kod, chatt, utmaning });
    return c[0].focus();
  }));
});
