const prefix = 'peludo:' + self.registration.scope + ':';
const version = prefix + '1';
const files = [
  './', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'style.css?v=6', 'audio.js?v=4', 'game.js?v=7',
  'assets/quintal.webp', 'assets/porta-aberta.webp', 'assets/casa.webp',
  'assets/cozinha.webp', 'assets/frente.webp', 'assets/porta-da-frente.webp',
  'assets/folha-da-porta.webp', 'assets/pitbull.webp', 'assets/caixa-de-correio.webp',
  'assets/unicornio.mp3',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(files.map(file => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== version)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const url = new URL(request.url);
  url.search = '';
  const home = url.href === self.registration.scope || url.href === new URL('index.html', self.registration.scope).href;
  const key = home ? self.registration.scope : request;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const saved = await cache.match(key);
    if (saved && !home) return saved;
    try {
      const response = await fetch(request);
      if (response.ok || !saved) return response;
    } catch (error) {
      if (!saved) throw error;
    }
    return saved;
  })());
});
