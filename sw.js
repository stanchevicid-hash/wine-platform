// Offline cache for the festival demo: own files network-first (fresh after each deploy, cache when offline), Google Fonts stale-while-revalidate.
const VERSION = 'awe-v4.1.0';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/store.js', 'js/i18n.js', 'js/ui.js', 'js/qr.js', 'js/scanner.js', 'js/pay.js', 'js/data/seed.js',
  'js/views/visitor.js', 'js/views/tickets.js', 'js/views/wine.js', 'js/views/staff.js', 'js/views/winery.js',
  'js/views/b2b.js', 'js/views/admin.js', 'js/views/account.js', 'js/views/map.js', 'js/views/schedule.js',
  'js/views/outbox.js', 'js/views/demo.js',
  'js/vendor/qrcode.mjs', 'js/vendor/html5-qrcode.min.js', 'js/vendor/xlsx.full.min.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.open(VERSION + '-fonts').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
