/* Offline-first service worker. Built by vite.config.js (serviceWorkerPlugin). */
const VERSION = '__VERSION__';
const CACHE = `tilde-${VERSION}`;
const PRECACHE = __PRECACHE__;

// `cache: 'reload'` bypasses the HTTP cache (GitHub Pages sends max-age=600), so a new version can
// never precache an old index.html that points to JS files the deploy already deleted.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tilde-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // App shell (hash routing, so every navigation is index.html): network first so a deploy is
  // picked up at once; cached copy when offline or when the network takes longer than 3 s.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cached = await caches.match('./index.html');
        try {
          const network = fetch(request, { cache: 'no-store' });
          const response = cached
            ? await Promise.race([network, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))])
            : await network;
          if (response.ok) return response;
          return cached || response;
        } catch {
          return cached || Response.error();
        }
      })(),
    );
    return;
  }

  // Static assets: cache first, then network (and store the response for next time).
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const client = clients[0];
      if (client) return client.focus();
      return self.clients.openWindow('./');
    }),
  );
});
