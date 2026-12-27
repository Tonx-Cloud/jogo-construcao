// Cartela de cores: pinta o móvel que está na mão ou o que já está no lugar. Depende de tintas.js e de roda.js.
(function () {
  function ligar(J) {
    const $ = id => document.getElementById(id), cartela = $('cartela'), botao = $('corpeca'), latas = cartela.querySelector('.latas'), partes = cartela.querySelector('.partes'), foto = cartela.querySelector('img'), bola = document.createElement('i'); botao.prepend(bola); let parte = 0, tipo = null, aberta = false;
    latas.innerHTML = Pecas.TINTAS.map(([id, nome, cor]) => `<button type="button" data-id="${id}" aria-label="${nome}" title="${nome}" style="background:${cor}"></button>`).join('');
    function mostrar(e = J.estado()) {
      const t = e.pintando ? e.marcada && e.marcada.t : e.escolhida, da = t && J.pintavel(t), m = e.pintando ? e.marcada && (e.marcada.m || 0) : e.prev && (e.prev.m || 0);
      if (t !== tipo) { tipo = t; parte = 0; if (!e.pintando) aberta = false; }
      botao.hidden = e.pintando || !da; cartela.hidden = !da || !(e.pintando || aberta); botao.setAttribute('aria-expanded', !cartela.hidden); if (!da) return;
      const cs = Pecas.Tintas.separa(e.tinta); bola.style.background = Pecas.Tintas.HEX[cs[0]] || 'linear-gradient(135deg,#d9576c 33%,#ffcf6b 33% 66%,#4a6fc0 66%)'; if (cartela.hidden) return;
      const nomes = Pecas.PARTES_TINTA(t).map((n, j) => [n, j]).filter(([, j]) => Pecas.Tintas.usada(t, m || 0, j)); if (!nomes.some(([, j]) => j === parte)) parte = nomes[0][1]; // há estilo que não tem a segunda parte
      foto.src = J.miniatura(t, m || 0, e.tinta || ''); partes.innerHTML = nomes.map(([n, j]) => `<button type="button" data-n="${j}" aria-pressed="${j === parte}">${n}</button>`).join('');
      for (const b of latas.children) b.setAttribute('aria-pressed', b.dataset.id === (cs[parte] || '')); $('cororiginal').disabled = !cs[parte];
    }
    botao.onclick = () => { aberta = !aberta; mostrar(); botao.blur(); };
    partes.onclick = e => { const b = e.target.closest('button'); if (b) { parte = +b.dataset.n; mostrar(); } };
    latas.onclick = e => { const b = e.target.closest('button'); if (b) { J.tingir(parte, b.dataset.id); b.blur(); } };
    $('cororiginal').onclick = e => { J.tingir(parte, ''); e.currentTarget.blur(); };
    J.ouvir(mostrar);
    // embaixo da roda: o estilo do móvel e o atalho para pintar
    const V = Pecas.VARIANTES || {}, tons = c => Math.max(1, ...c.pecas.map(t => (V[t] || []).length));
    Roda.acoes.push({ nome: c => tons(c) > 1 ? `Estilo ${J.estado().cor % tons(c) + 1} de ${tons(c)}` : '', faz: c => J.variar((J.estado().cor % tons(c) + 1) % tons(c)) });
    Roda.acoes.push({ nome: c => c.pecas.some(J.pintavel) && [...J.mapa.values()].some(p => J.pintavel(p.t)) ? 'Pintar um móvel' : '', faz() { document.getElementById('veu').classList.remove('aberto'); if (!J.estado().pintando) J.modoPintar(); } });
  }
  window.Cartela = { ligar };
})();
