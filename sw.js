/* Service worker «Учёт денег»: кэширует файлы приложения, чтобы оно открывалось без интернета.
   Стратегия: сразу отдаём файл из кэша, а в фоне обновляем кэш из сети (новая версия — при следующем запуске).
   Данные пользователя здесь не хранятся и никуда не отправляются. */
const CACHE = 'uchet-deneg-v4';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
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

// Safari не принимает ответ с редиректом для навигации — пересобираем его в «чистый» ответ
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
