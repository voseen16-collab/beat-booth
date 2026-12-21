/* Beat Booth offline helper (service worker).
   Built by a regular Claude chat, LONDON GEE MUSIC project, 2026-12-21.
   Like a spare key kept at home: it saves a copy of the app on this computer so it opens without internet.
   - The app page: try the internet first (so updates arrive), fall back to the saved copy when offline.
   - Icons / manifest: saved copy first.
   - Google Fonts: saved after first use.
   - YouTube, thumbnails, noembed: never touched (they always need internet). */
const VERSION = 'bb-2.6';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/favicon-32.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('bb-') && k !== VERSION && k !== 'bb-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith('/beat-booth/')) {
    if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) {
      e.respondWith(networkFirst(req, url.pathname.includes('/versions/') ? null : './index.html')); return;
    }
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) caches.open(VERSION).then(c => c.put(req, res.clone())); return res; })));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('bb-fonts').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
async function networkFirst(req, fallback) {
  const c = await caches.open(VERSION);
  try {
    const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 4000))]);
    if (res.ok) c.put(fallback && req.mode === 'navigate' ? './index.html' : req, res.clone());
    return res;
  } catch {
    return (await c.match(req, {ignoreSearch: true})) || (fallback && await c.match(fallback)) || new Response('<h1>Offline</h1><p>Open Beat Booth once while online so it can save itself to this computer.</p>', {headers: {'content-type': 'text/html'}});
  }
}
