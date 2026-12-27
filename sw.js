// Rede primeiro, para versão nova aparecer logo; a cópia guardada só entra sem internet.
const COPIA = 'fim-de-tarde-8';
const ARQUIVOS = ['./', 'app.webmanifest', 'icones/192.png', 'icones/512.png', 'comum/base.css', 'comum/fonte-averia-serif-libre.css', 'comum/three.js', 'comum/pecas.js', 'comum/mais-pecas.js', 'comum/pecas-novas.js', 'comum/materiais.js', 'comum/paletas.js', 'comum/carteira.js', 'comum/estilo.js', 'comum/merge.js', 'merge.html', 'comum/mapas.js', 'comum/fases.js', 'comum/som.js', 'comum/cachorro.js', 'comum/marceneiro.js', 'mapas/0.jpg', 'mapas/1.jpg', 'mapas/2.jpg', 'mapas/3.jpg', 'mapas/4.jpg', 'mapas/5.jpg', 'comum/motor.js', 'comum/passeio.js', 'comum/galeria.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(COPIA).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fim-de-tarde-') && k !== COPIA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(COPIA).then(x => x.put(e.request, c))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
