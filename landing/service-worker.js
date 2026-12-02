const scope = new URL(self.registration.scope);
const prefix = 'mei-em-dia:' + scope.pathname + ':';
const cacheName = prefix + 'v2';
const paths = ['./', './index.html', './site.css', './site.js', './finance.js', './tools.js',
  './vendor/qrcode.js', './manifest.webmanifest', './icons/mei.svg', './icons/mei-192.png', './icons/mei-512.png',
  './img/beleza-480.webp', './img/beleza-960.webp',
  './img/caixa-480.webp', './img/caixa-960.webp',
  './img/confeitaria-480.webp', './img/confeitaria-960.webp',
  './img/entregas-480.webp', './img/entregas-960.webp',
  './img/feira-480.webp', './img/feira-960.webp',
  './img/loja-480.webp', './img/loja-960.webp',
];
const assets = new Set(paths.map(path => new URL(path, scope).href));
const home = new URL('./', scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) ||
      url.pathname.startsWith(new URL('./api/', scope).pathname)) return;
  if (request.mode !== 'navigate' && !assets.has(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(request);
      if (response.ok && assets.has(request.url)) await cache.put(request, response.clone());
      return response;
    } catch {
      return await cache.match(request) || (request.mode === 'navigate' ? await cache.match(home) : undefined) || Response.error();
    }
  })());
});
