/* Service worker: l'app funziona anche offline e si aggiorna da sola.
   Ad ogni nuova versione cambia CACHE. */
const CACHE = 'mathehub-0.9.16';
const FILES = ['./', 'index.html', 'css/app.css', 'js/i18n.js', 'js/i18n2.js', 'js/i18n3.js', 'js/data.js', 'js/move.js', 'js/guide.js', 'js/i18n4.js', 'js/i18n5.js', 'js/i18n6.js', 'js/i18n7.js', 'js/i18n8.js', 'js/i18n9.js', 'js/i18n10.js', 'js/map.js', 'js/icons.js', 'js/tour.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'mathehub-offline').map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Prima la rete (per avere sempre l'ultima versione), poi la copia salvata se si è offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => {
    const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});

// Notifiche push dal server di Mathe Hub.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Mathe Hub', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || undefined, data: { url: d.url || '' },
  }));
});
// Tocco sulla notifica: apre l'app sulla pagina giusta (o la porta in primo piano).
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.url) || '';
  const url = new URL('./' + go, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const c = list[0];
    if (c) { if (go) c.postMessage({ go }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
