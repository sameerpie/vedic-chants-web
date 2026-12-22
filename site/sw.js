// Offline support: the app shell is cached on install; each script's chant file,
// and the Google Fonts it uses, are cached the first time they load.
const VERSION = 'v4';
const SHELL = `vc-shell-${VERSION}`, DATA = 'vc-data', FONTS = 'vc-fonts';
const SHELL_FILES = ['./', 'index.html', 'style.css', 'app.js', 'pdf.js', 'lib/jspdf.umd.min.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'data/index.json', 'data/Devanagari.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vc-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Serve from cache at once, refresh it in the background.
async function staleWhileRevalidate(req, name){
  const cache = await caches.open(name);
  const hit = await cache.match(req, { ignoreSearch: name === SHELL });
  const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') cache.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || (await cache.match('index.html')) || Response.error();
}
async function cacheFirst(req, name){
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req); if (r.ok || r.type === 'opaque') cache.put(req, r.clone()); return r;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin){
    if (req.mode === 'navigate') return e.respondWith(staleWhileRevalidate(new Request('index.html'), SHELL));
    return e.respondWith(staleWhileRevalidate(req, url.pathname.includes('/data/') ? DATA : SHELL));
  }
  if (url.hostname === 'fonts.gstatic.com') return e.respondWith(cacheFirst(req, FONTS));
  if (url.hostname === 'fonts.googleapis.com') return e.respondWith(staleWhileRevalidate(req, FONTS));
});
