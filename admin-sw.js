/* LABStudio Admin Multi-SaaS — Service Worker v1.0
   Caches ONLY static shell assets; NEVER caches live stats or admin API calls. */
const CACHE_NAME = 'labstudio-admin-pwa-v1';
const SHELL = [
  './admin-multi-saas.html',
  './admin-manifest.json',
  './android-chrome-192x192.png',
  './android-chrome-512x512.png',
  './apple-touch-icon.png',
  './favicon.ico'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(SHELL.map((u) => cache.add(u).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('labstudio-admin-pwa-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache n8n webhooks or external APIs
  if (url.hostname.includes('dattaweb.com') || url.pathname.includes('/webhook/')) return;
  if (url.origin !== self.location.origin) return;

  // Network-first so updates to admin-multi-saas.html apply immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
