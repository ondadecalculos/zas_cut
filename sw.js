// Offline: com internet busca sempre a versão nova; sem internet usa a cópia guardada.
const CACHE = 'cookie-frutas';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // o botão "Atualizar jogo" vai direto à rede, sem cair na cópia guardada
  if (url.searchParams.has('atualizar')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // a página é guardada sob um endereço só, com ou sem "index.html"
    const key = e.request.mode === 'navigate' ? './' : e.request;
    const network = fetch(e.request.url, { cache: 'no-cache' }).then(async res => {
      if (res.ok) await cache.put(key, res.clone());
      return res;
    });
    e.waitUntil(network.catch(() => {}));
    const saved = await cache.match(key, { ignoreSearch: true });
    if (!saved) return network;
    // rede lenta ou ausente: depois de 3 s abre a cópia guardada
    const timeout = new Promise(r => setTimeout(() => r(saved), 3000));
    return Promise.race([network.then(res => res.ok ? res : saved, () => saved), timeout]);
  })());
});
