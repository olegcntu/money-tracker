/* Service worker: caches the app shell so the app opens without an internet connection.
   Strategy: stale-while-revalidate. Files are served from the cache right away and refreshed
   from the network in the background, so a new version is picked up on the next launch.
   No user data is stored or sent here. */
const CACHE = 'uchet-deneg-v9';
const ASSETS = [
  './', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png',
];
const INDEX_URL = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('uchet-deneg-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Safari rejects redirected responses for navigations, so rebuild them as a clean response
async function cleanResponse(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isNav = req.mode === 'navigate';
  const cacheKey = isNav ? INDEX_URL : req;

  const network = fetch(req)
    .then(async (res) => {
      if (res && res.ok && res.type === 'basic') {
        const copy = await cleanResponse(res.clone());
        const cache = await caches.open(CACHE);
        await cache.put(cacheKey, copy);
      }
      return res;
    })
    .catch(() => null);

  event.waitUntil(network.then(() => undefined));
  event.respondWith(
    caches.match(cacheKey, { ignoreSearch: true })
      .then((cached) => cached || network.then((res) => res || (isNav ? caches.match(INDEX_URL) : null)))
      .then((res) => res || new Response('Нет соединения с интернетом', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))
  );
});
