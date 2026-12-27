// Rede primeiro, para versão nova aparecer logo; a cópia guardada só entra sem internet.
const COPIA = 'fim-de-tarde-25';
const ARQUIVOS = ['./', 'app.webmanifest', 'icones/192.png', 'icones/512.png', 'comum/base.css', 'comum/bancada.css', 'comum/janelas.css', 'comum/fonte-averia-serif-libre.css', 'comum/three.js', 'comum/pecas.js', 'comum/mais-pecas.js', 'comum/pecas-novas.js', 'comum/pecas-metade.js', 'comum/pecas-telhados.js', 'comum/pecas-cidade.js', 'comum/pecas-alcapao.js', 'comum/materiais.js', 'comum/revestimentos.js', 'comum/pecas-ripado.js', 'comum/paletas.js', 'comum/carteira.js', 'comum/estilo.js', 'comum/merge.js', 'merge.html', 'comum/cenario.js', 'comum/cenario-vida.js', 'comum/mundos.js', 'comum/mapas.js', 'comum/mapas-cidade.js', 'comum/mapas-lugares.js', 'comum/mapas-lugares2.js', 'comum/mundos-lugares.js', 'comum/fases.js', 'comum/som.js', 'comum/cachorro.js', 'comum/marceneiro.js', 'mapas/0.jpg', 'mapas/1.jpg', 'mapas/2.jpg', 'mapas/3.jpg', 'mapas/4.jpg', 'mapas/5.jpg', 'mapas/6.jpg', 'mapas/7.jpg', 'mapas/8.jpg', 'mapas/9.jpg', 'mapas/10.jpg', 'mapas/11.jpg', 'mapas/12.jpg', 'mapas/13.jpg', 'mapas/14.jpg', 'mapas/15.jpg', 'mapas/16.jpg', 'mapas/17.jpg', 'mapas/18.jpg', 'mapas/19.jpg', 'mapas/20.jpg', 'mapas/21.jpg', 'mapas/22.jpg', 'mapas/23.jpg', 'mapas/24.jpg', 'mapas/25.jpg', 'mapas/26.jpg', 'mapas/27.jpg', 'mapas/cais.jpg', 'mapas/cidade.jpg', 'comum/abre.js', 'comum/lotes.js', 'comum/motor.js', 'comum/caminhada.js', 'comum/passeio.js', 'comum/janelas.js', 'comum/galeria.js', 'comum/modo-fase.js', 'comum/lista-pecas.js', 'comum/estante.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(COPIA).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fim-de-tarde-') && k !== COPIA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(COPIA).then(x => x.put(e.request, c))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
