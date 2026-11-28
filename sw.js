// Offline support. Online, always ask GitHub for the newest files (skipping the
// browser's 10-minute HTTP cache) so updates arrive right away; offline or on a
// very slow connection, fall back to the saved copy.
const CACHE = 'perfect-peace-v2';
const NETWORK_TIMEOUT_MS = 4000;
const FILES = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const network = fetch(request, { cache: 'no-cache' }).then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      });
      const timeout = new Promise(resolve => setTimeout(resolve, NETWORK_TIMEOUT_MS));
      try {
        const response = await Promise.race([network, timeout]);
        if (response) return response;
      } catch (e) { /* offline */ }
      return (await cache.match(request, { ignoreSearch: true })) || network;
    })
  );
});
