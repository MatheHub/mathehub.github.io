/* Service worker: l'app funziona anche offline e si aggiorna da sola.
   Ad ogni nuova versione cambia CACHE. */
const CACHE = 'mathehub-0.5.1';
const FILES = ['./', 'index.html', 'css/app.css', 'js/i18n.js', 'js/i18n2.js', 'js/i18n3.js', 'js/data.js', 'js/guide.js', 'js/i18n4.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Prima la rete (per avere sempre l'ultima versione), poi la copia salvata se si è offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => {
    const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
