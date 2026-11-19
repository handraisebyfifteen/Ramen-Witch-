// Service worker for offline use.
// - Pages and index.html: network first, cache only as an offline fallback. A new deploy reaches users on their next visit.
// - Hashed build files under /assets/: cache first (a changed file has a new name).
// - The cache name carries a build id that the build step writes in. Each deploy therefore has a new service worker file,
//   which the browser installs, and the old cache is deleted when the new one activates.
const BUILD_ID = '__BUILD_ID__';
const CACHE = `ramen-witch-${BUILD_ID}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest', './icon.svg'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isHashedAsset = (url) => new URL(url).pathname.includes('/assets/');

function remember(request, response) {
  if (response && response.ok && new URL(request.url).origin === self.location.origin) {
    const copy = response.clone();
    caches.open(CACHE).then((c) => c.put(request, copy));
  }
  return response;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  if (isHashedAsset(req.url)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => remember(req, res))));
    return;
  }

  // Navigations, index.html, manifest, icon: network first.
  e.respondWith(
    fetch(req)
      .then((res) => remember(req, res))
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
      .then((res) => res || Response.error()),
  );
});
