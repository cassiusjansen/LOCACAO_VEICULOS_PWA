const CACHE_NAME = 'locacao-pwa-v4';

const APP_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './vendor/tailwind.css',
  './vendor/lucide.min.js',
  './vendor/supabase.min.js',
  './css/styles.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './js/app.js',
  './js/config.js',
  './js/store.js',
  './js/sync.js',
  './js/utils.js',
  './js/templates/contrato-texto.js',
  './js/components/damage-map.js',
  './js/views/company.js',
  './js/views/fleet.js',
  './js/views/clients.js',
  './js/views/wizard.js',
  './js/views/history.js',
  './js/views/devolucao.js',
  './js/views/print-preview.js'
];

const SUPABASE_API_PATHS = [
  '/rest/v1/',
  '/auth/v1/',
  '/storage/v1/',
  '/realtime/v1/',
  '/functions/v1/'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_ASSETS))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Bypass obrigatório: nunca cachear requisições cross-origin nem APIs do Supabase
  if (url.origin !== self.location.origin) return;
  if (SUPABASE_API_PATHS.some((p) => url.pathname.includes(p))) return;

  const isCoreCode =
    (event.request.mode === 'navigate' ||
      url.pathname.endsWith('.html') ||
      url.pathname.endsWith('.js') ||
      url.pathname.endsWith('.css')) &&
    !url.pathname.includes('/vendor/');

  if (isCoreCode) {
    // Network-first com fallback para cache (HTML, JS, CSS)
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone).catch(() => {}));
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request).then((cached) => {
            if (cached) return cached;
            if (event.request.mode === 'navigate') return caches.match('./index.html');
            return new Response('', { status: 503, statusText: 'Offline' });
          })
        )
    );
    return;
  }

  // Cache-first para vendor, ícones e manifest
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone).catch(() => {}));
          }
          return response;
        })
        .catch(() => new Response('', { status: 503, statusText: 'Offline' }));
    })
  );
});
