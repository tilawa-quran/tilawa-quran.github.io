/* Temporary pass-through worker while the site is paused.
   Clears the old app shell so every visitor sees the current live pages,
   and keeps the downloaded-audio cache intact for when the app returns. */
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.indexOf('tilawa-shell') === 0).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  e.respondWith(fetch(e.request));
});
