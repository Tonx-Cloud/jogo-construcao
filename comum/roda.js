// Desenho da lista de peças em roda: as abas escolhem a página, o anel de dentro a categoria e o anel de fora a peça. As regras moram em lista-pecas.js.
(function () {
  function ligar({ J, FASE, MODO }) {
    const veu = document.getElementById('veu'), roda = document.getElementById('roda'), abas = document.getElementById('paginas'), pe = document.getElementById('rodapeca'), abrir = document.getElementById('abrir');
    const L = ListaPecas.criar({ J, FASE, MODO });
    const pt = (r, a) => [50 + Math.sin(a) * r, 50 - Math.cos(a) * r];
    function fatia(r0, r1, a0, a1) {
      const g = 0.45, d0 = g / r0, d1 = g / r1, G = a1 - a0 > Math.PI ? 1 : 0, f = p => p.map(n => n.toFixed(2)).join(' ');
      return `M${f(pt(r0, a0 + d0))} L${f(pt(r1, a0 + d1))} A${r1} ${r1} 0 ${G} 1 ${f(pt(r1, a1 - d1))} L${f(pt(r0, a1 - d0))} A${r0} ${r0} 0 ${G} 0 ${f(pt(r0, a0 + d0))}Z`;
    }
    function desenhar() {
      const ps = L.pecas(), cats = L.categorias(), folha = L.folha(), material = L.material(), bs = L.botoes(); let svg = '', rot = '';
      abas.innerHTML = L.paginas().map(p => `<button type="button" role="tab" data-p="${p.n}" aria-selected="${p.sim}">${p.nome}</button>`).join('');
      cats.forEach((c, n) => {
        const u = 2 * Math.PI / cats.length, a = n * u, [x, y] = pt(24.3, a);
        svg += `<path class="cat ${c.sim ? 'sim' : ''}" tabindex="0" role="button" aria-label="${c.nome}" data-c="${c.n}" d="${fatia(17.1, 31.4, a - u / 2, a + u / 2)}"/>`;
        rot += `<div class="rot ${c.sim ? 'sim' : ''}${c.nome.length > 6 ? ' longa' : ''}" style="left:${x}%;top:${y}%">${c.nome}</div>`;
      });
      const vagas = ps.length + (folha ? 1 : 0);
      if (folha) { // última fatia: abre a lista inteira e vai passando as folhas
        const u = 2 * Math.PI / vagas, a = ps.length * u, [x, y] = pt(40.5, a);
        svg += `<path class="pag" tabindex="0" role="button" aria-label="${folha}" data-v="1" d="${fatia(32, 50, a - u / 2, a + u / 2)}"/>`; rot += `<div class="rot" style="left:${x}%;top:${y}%;width:13%">${folha} ›</div>`;
      }
      ps.forEach((p, i) => {
        const u = 2 * Math.PI / vagas, a = i * u, [x, y] = pt(40.5, a);
        svg += `<path class="${p.sim ? 'sim' : p.vez ? 'vez' : ''}" tabindex="0" role="button" aria-label="${p.nome}" data-t="${p.t}" d="${fatia(32, 50, a - u / 2, a + u / 2)}"/>`;
        rot += `<div class="rot${vagas > 12 ? ' cheia' : ''}${vagas > 15 ? ' muita' : ''}" style="left:${x}%;top:${y}%"><img alt="" src="${L.figura(p.t)}">${p.curto}</div>`;
      });
      roda.innerHTML = `<svg viewBox="0 0 100 100">${svg}</svg>${rot}${material ? `<button type="button" id="centro" data-m="1"><small>Acabamento</small>${material}<small>toque pra trocar</small></button>` : `<div id="centro">${L.categoria().nome}</div>`}`;
      pe.hidden = !bs.length; pe.innerHTML = bs.map(b => `<button type="button" data-a="${b.n}">${b.nome}</button>`).join('');
    }
    const fechar = () => { veu.classList.remove('aberto'); abrir.focus({ preventScroll: true }); abrir.blur(); };
    abrir.onclick = () => { L.irParaVez(); desenhar(); veu.classList.add('aberto'); };
    function usar(el) {
      const d = (el.closest('button') || el).dataset;
      if (d.t) { L.escolher(d.t); return fechar(); }
      if (d.p) L.irParaPagina(+d.p);
      else if (d.a) L.acionar(+d.a);
      else if (d.m) L.trocarMaterial();
      else if (d.v) L.virarFolha();
      else if (d.c) L.irPara(+d.c);
      else { if (!el.closest('#paginas,#rodapeca,#centro')) fechar(); return; }
      desenhar();
    }
    veu.addEventListener('click', e => usar(e.target));
    veu.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); usar(e.target); } });
    addEventListener('keydown', e => { if (e.key === 'Escape') veu.classList.remove('aberto'); });
    window.Roda.vai = i => { L.irPara(i); desenhar(); }; // para os testes chegarem numa categoria de outra página
  }
  window.Roda = { ligar, PAGINAS: ListaPecas.PAGINAS, paginaDe: ListaPecas.paginaDe, acoes: ListaPecas.acoes, curto: ListaPecas.curto };
})();
