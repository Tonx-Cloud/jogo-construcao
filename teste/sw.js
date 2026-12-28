// Rede primeiro, para versão nova aparecer logo; a cópia guardada só entra sem internet.
// Nunca juntar arquivos de duas versões: a cópia guardada é um conjunto inteiro, baixado de uma vez, e a página diz no ?v= de qual versão são os arquivos dela.
const COPIA = 'teste-tarde-54', VERSAO = COPIA.split('-').pop();
const ARQUIVOS = ['./', 'app.webmanifest', 'icones/192.png', 'icones/512.png', 'comum/versao.js', 'comum/base.css', 'comum/bancada.css', 'comum/janelas.css', 'comum/fonte-averia-serif-libre.css', 'comum/three.js', 'comum/pecas.js', 'comum/mais-pecas.js', 'comum/pecas-novas.js', 'comum/pecas-metade.js', 'comum/pecas-telhados.js', 'comum/pecas-cidade.js', 'comum/pecas-alcapao.js', 'comum/materiais.js', 'comum/revestimentos.js', 'comum/pecas-ripado.js', 'comum/paletas.js', 'comum/carteira.js', 'comum/moveis-comercio.js', 'comum/moveis-loja.js', 'comum/moveis-apoio.js', 'comum/moveis-quarto.js', 'comum/moveis-orientais.js', 'comum/moveis-lugares.js', 'comum/tintas.js', 'comum/cartela.js', 'comum/estilo.js', 'comum/merge.js', 'merge.html', 'comum/cenario.js', 'comum/cenario-vida.js', 'comum/mundos.js', 'comum/mapas.js', 'comum/mapas-cidade.js', 'comum/mapas-lugares.js', 'comum/mapas-lugares2.js', 'comum/mundos-lugares.js', 'comum/fases.js', 'comum/regioes.js', 'comum/cidade-leve.js', 'comum/cidade-alcance.js', 'comum/cidade.js', 'cidade.html', 'casas/enseada-cabana.1.bin', 'casas/enseada-cabana.2.bin', 'casas/enseada-praia.1.bin', 'casas/enseada-praia.2.bin', 'casas/enseada-farol.1.bin', 'casas/enseada-farol.2.bin', 'comum/som.js', 'comum/cachorro.js', 'comum/marceneiro.js', 'mapas/0.jpg', 'mapas/1.jpg', 'mapas/2.jpg', 'mapas/3.jpg', 'mapas/4.jpg', 'mapas/5.jpg', 'mapas/6.jpg', 'mapas/7.jpg', 'mapas/8.jpg', 'mapas/9.jpg', 'mapas/10.jpg', 'mapas/11.jpg', 'mapas/12.jpg', 'mapas/13.jpg', 'mapas/14.jpg', 'mapas/15.jpg', 'mapas/16.jpg', 'mapas/17.jpg', 'mapas/18.jpg', 'mapas/19.jpg', 'mapas/20.jpg', 'mapas/21.jpg', 'mapas/22.jpg', 'mapas/23.jpg', 'mapas/24.jpg', 'mapas/25.jpg', 'mapas/26.jpg', 'mapas/27.jpg', 'mapas/cais.jpg', 'mapas/cidade.jpg', 'comum/abre.js', 'comum/lotes.js', 'comum/motor.js', 'comum/caminhada.js', 'comum/obra.js', 'comum/passeio.js', 'comum/inicio.js', 'comum/novidades.js', 'comum/janelas.js', 'comum/galeria.js', 'comum/modo-fase.js', 'comum/lista-pecas.js', 'comum/estante.js', 'comum/pecas-encosta.js'];
self.addEventListener('install', e => { e.waitUntil(guardar()); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('teste-tarde-') && k !== COPIA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pagina = e.request.mode === 'navigate', v = pagina ? null : u.searchParams.get('v');
  if (v && v !== VERSAO) return; // arquivo de outra versão: só da rede. Se faltar, a página recarrega e abre a cópia inteira
  e.respondWith(rede(e, pagina, v));
});
// o servidor deixa o navegador reaproveitar arquivo por 10 minutos; reload e no-cache perguntam sempre
async function guardar() {
  const c = await caches.open(COPIA); await c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })));
  const tem = async (a, t) => (await (await c.match(a)).text()).includes(t);
  if (!await tem('./', `?v=${VERSAO}"`) || !await tem('comum/versao.js', `'${VERSAO}'`)) throw new Error('a página e o sw.js são de versões diferentes');
  await self.skipWaiting(); // só agora, com tudo guardado, a versão nova assume
}
async function rede(e, pagina, v) {
  try {
    const r = await fetch(e.request, { cache: 'no-cache' });
    if (r.ok && !pagina && !v) { const c = r.clone(); e.waitUntil(caches.open(COPIA).then(x => x.put(e.request, c))); } // a página e os arquivos com ?v= só entram na cópia pelo guardar()
    return r;
  } catch (erro) {
    const c = await caches.open(COPIA), r = await c.match(e.request, { ignoreSearch: true }) || pagina && await c.match('./'); if (r) return r; throw erro;
  }
}
