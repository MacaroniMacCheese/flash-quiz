// Offline cache: serve the saved copy at once, then refresh it in the background.
// A new upload therefore shows up on the visit after the one that downloads it.
const CACHE = 'flash-quiz-v2';
const FILES = ['./', 'index.html'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  // only our own old caches: other GitHub Pages sites of the same user share this origin
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('flash-quiz-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const opened = caches.open(CACHE);
  const saved = opened.then((c) => c.match(request, { ignoreSearch: true }));
  const fresh = opened.then((c) => fetch(request).then(async (response) => {
    if (response.ok) await c.put(request, response.clone());
    return response;
  }));
  event.respondWith(saved.then((hit) => hit || fresh));
  event.waitUntil(fresh.catch(() => {}));
});
