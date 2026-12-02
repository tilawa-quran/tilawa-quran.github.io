const SHELL = 'tilawa-shell-v2';
const ASSETS = [
  'index.html', 'style.css', 'core.js', 'player.js', 'video.js', 'card.js', 'manifest.webmanifest',
  'data/quran.json', 'data/reciters.json', 'data/full_sources.json',
  'fonts/amiriquran.ttf', 'fonts/cairo.ttf',
  'img/icon192.png', 'img/icon512.png',
  'img/p0.jpg','img/p1.jpg','img/p2.jpg','img/p3.jpg',
  'img/l0.jpg','img/l1.jpg','img/l2.jpg','img/l3.jpg'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== 'tilawa-audio-v1').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return; // audio handled by the page cache
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request).then(resp => {
    if (resp.ok && e.request.method === 'GET') { const cp = resp.clone(); caches.open(SHELL).then(c => c.put(e.request, cp)); }
    return resp;
  })));
});
