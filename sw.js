// Keeps the app working offline: try the network, fall back to the saved copy
const C = 'apni-qeemat-29';
const FILES = ['./', 'index.html', 'icon.svg', 'css/style.css', 'fonts/bricolage.woff2', 'fonts/nastaliq.woff2', ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `img/p${n}.webp`), ...['text', 'core', 'calc', 'shop', 'studio', 'account', 'main'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('apni-qeemat') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  // no-cache: always ask the server whether a file changed, so nobody is left with an old version
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(C).then(c => c.put(e.request.url.split('?')[0], copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
