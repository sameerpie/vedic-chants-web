// Offline support: the app shell is cached on install; each script's chant file,
// and the Google Fonts it uses, are cached the first time they load.
const VERSION = 'v14';
const SHELL = `vc-shell-${VERSION}`, DATA = 'vc-data-2', FONTS = 'vc-fonts';
const SHELL_FILES = ['./', 'index.html', 'style.css', 'app.js', 'pdf.js', 'lib/jspdf.umd.min.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/temple.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // drop old shells and the old unversioned chant cache
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('vc-shell-') && k !== SHELL) || k === 'vc-data').map(k => caches.delete(k))))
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

// Chant files are versioned (?v=build): once cached they never change. Keep only the newest per file.
async function dataFile(req){
  const cache = await caches.open(DATA);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const r = await fetch(req);
    if (r.ok){
      const path = new URL(req.url).pathname;
      for (const k of await cache.keys()) if (new URL(k.url).pathname === path) await cache.delete(k);
      await cache.put(req, r.clone());
    }
    return r;
  } catch {
    // offline: fall back to any cached copy of this file
    const path = new URL(req.url).pathname;
    for (const k of await cache.keys()) if (new URL(k.url).pathname === path) return cache.match(k);
    return Response.error();
  }
}
// The chant list: network first so new chants show at once, cache when offline.
async function networkFirst(req){
  const cache = await caches.open(DATA), key = new Request(new URL(req.url).pathname);
  try { const r = await fetch(req); if (r.ok) cache.put(key, r.clone()); return r; }
  catch { return (await cache.match(key)) || Response.error(); }
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin){
    if (req.mode === 'navigate') return e.respondWith(staleWhileRevalidate(new Request('index.html'), SHELL));
    if (url.pathname.endsWith('/data/index.json')) return e.respondWith(networkFirst(req));
    if (url.pathname.includes('/data/')) return e.respondWith(dataFile(req));
    return e.respondWith(staleWhileRevalidate(req, SHELL));
  }
  if (url.hostname === 'fonts.gstatic.com') return e.respondWith(cacheFirst(req, FONTS));
  if (url.hostname === 'fonts.googleapis.com') return e.respondWith(staleWhileRevalidate(req, FONTS));
});
