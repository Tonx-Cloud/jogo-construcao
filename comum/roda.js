// Roda de peças: as abas escolhem a página, o anel de dentro a categoria e o anel de fora a peça.
(function () {
  // até 10 categorias por página: com mais que isso a fatia fica menor que um dedo no celular. As que ainda não existem já têm lugar.
  const PAGINAS = [
    ['Construir', ['Base', 'Parede', 'Telhado', 'Pisos', 'Escada', 'Metade', 'Fachada']],
    ['Mobiliar', ['Sala', 'Quarto', 'Cozinha', 'Luz', 'Mesas', 'Bar', 'Japão', 'China', 'Viagem']],
    ['Lá fora', ['Jardim', 'Passeio', 'Água', 'Mundo', 'Quintal']],
    ['Cidade', ['Rua', 'Loja', 'Escola', 'Saúde', 'Academia', 'Cais', 'Feira', 'Barbearia', 'Mercado', 'Hotel']],
  ];
  const paginaDe = c => { const n = PAGINAS.findIndex(([, cs]) => cs.includes(c.dentroDe || c.nome)); return n >= 0 ? n : c.cidade ? 3 : 1; };
  const acoes = []; // botões embaixo da roda: { nome(categoria) -> texto ou '', faz(categoria) }

  function ligar({ J, FASE, MODO }) {
    const veu = document.getElementById('veu'), roda = document.getElementById('roda'), abas = document.getElementById('paginas'), pe = document.getElementById('rodapeca'), abrir = document.getElementById('abrir');
    const cs = J.CATEGORIAS, daPagina = p => cs.map((c, i) => i).filter(i => !cs[i].dentroDe && paginaDe(cs[i]) === p).sort((a, b) => { const o = PAGINAS[p][1], n = i => (o.indexOf(cs[i].nome) + 1) || 99; return n(a) - n(b) || a - b; });
    let cat = daPagina(0)[0], folha = 0; // folha dos telhados: 0 = os do material escolhido, depois todos, uma categoria por vez
    const ultima = PAGINAS.map((_, p) => daPagina(p)[0]); // cada página volta na categoria em que estava
    const doTelhado = () => cs.filter(c => c.nome === 'Telhado' || c.dentroDe === 'Telhado');
    function pecasDaVez() {
      const c = cs[cat]; if (c.nome !== 'Telhado') return c.pecas; if (folha) return doTelhado()[folha - 1].pecas;
      const pedidas = FASE && !MODO.jeito() ? [...new Set(FASE.etapas.flatMap(e => e.pecas.map(p => p.t)))].filter(t => doTelhado().some(q => q.pecas.includes(t))) : []; // na fase, o que o projeto pede
      return pedidas.length ? pedidas : Pecas.telhadosDe(J.estado().acabamento);
    }
    const pt = (r, a) => [50 + Math.sin(a) * r, 50 - Math.cos(a) * r];
    function fatia(r0, r1, a0, a1) {
      const g = 0.45, d0 = g / r0, d1 = g / r1, G = a1 - a0 > Math.PI ? 1 : 0, f = p => p.map(n => n.toFixed(2)).join(' ');
      return `M${f(pt(r0, a0 + d0))} L${f(pt(r1, a0 + d1))} A${r1} ${r1} 0 ${G} 1 ${f(pt(r1, a1 - d1))} L${f(pt(r0, a1 - d0))} A${r0} ${r0} 0 ${G} 0 ${f(pt(r0, a0 + d0))}Z`;
    }
    function desenhar() {
      const ps = pecasDaVez(), tetos = cs[cat].nome === 'Telhado', esc = J.estado().escolhida, vez = MODO && MODO.vez(), pag = paginaDe(cs[cat]), pagina = daPagina(pag); let svg = '', rot = '';
      ultima[pag] = cat;
      abas.innerHTML = PAGINAS.map(([nome], p) => `<button type="button" role="tab" data-p="${p}" aria-selected="${p === pag}">${nome}</button>`).join('');
      pagina.forEach((i, n) => {
        const u = 2 * Math.PI / pagina.length, a = n * u, [x, y] = pt(24.3, a);
        svg += `<path class="cat ${i === cat ? 'sim' : ''}" tabindex="0" role="button" aria-label="${cs[i].nome}" data-c="${i}" d="${fatia(17.1, 31.4, a - u / 2, a + u / 2)}"/>`;
        rot += `<div class="rot ${i === cat ? 'sim' : ''}${cs[i].nome.length > 6 ? ' longa' : ''}" style="left:${x}%;top:${y}%">${cs[i].nome}</div>`;
      });
      const vagas = ps.length + (tetos ? 1 : 0);
      if (tetos) { // última fatia: abre a lista inteira e vai passando as folhas
        const u = 2 * Math.PI / vagas, a = ps.length * u, [x, y] = pt(40.5, a), nome = !folha ? 'Ver todos' : folha < doTelhado().length ? 'Mais telhados' : 'Só os deste material';
        svg += `<path class="pag" tabindex="0" role="button" aria-label="${nome}" data-v="1" d="${fatia(32, 50, a - u / 2, a + u / 2)}"/>`; rot += `<div class="rot" style="left:${x}%;top:${y}%;width:13%">${nome} ›</div>`;
      }
      ps.forEach((t, i) => {
        const u = 2 * Math.PI / vagas, a = i * u, [x, y] = pt(40.5, a);
        svg += `<path class="${t === esc ? 'sim' : t === vez ? 'vez' : ''}" tabindex="0" role="button" aria-label="${J.PECAS[t]}" data-t="${t}" d="${fatia(32, 50, a - u / 2, a + u / 2)}"/>`;
        rot += `<div class="rot${vagas > 12 ? ' cheia' : ''}${vagas > 15 ? ' muita' : ''}" style="left:${x}%;top:${y}%"><img alt="" src="${J.miniatura(t)}">${curto(J.PECAS[t], cs[cat].nome)}</div>`;
      });
      roda.innerHTML = `<svg viewBox="0 0 100 100">${svg}</svg>${rot}${ps.some(t => Pecas.ESTRUTURA.includes(t)) ? `<button type="button" id="centro" data-m="1"><small>Acabamento</small>${Pecas.ACABAMENTOS[J.estado().acabamento].nome}<small>toque pra trocar</small></button>` : `<div id="centro">${cs[cat].nome}</div>`}`;
      const bs = acoes.map((a, n) => [a.nome(cs[cat]), n]).filter(([t]) => t); pe.hidden = !bs.length; pe.innerHTML = bs.map(([t, n]) => `<button type="button" data-a="${n}">${t}</button>`).join('');
    }
    function irPara(i) { cat = i; folha = 0; }
    function irParaPeca(t) { // a peça pode estar numa folha dos telhados, que mora dentro de Telhado
      const c = cs.find(q => q.pecas.includes(t)); if (!c) return; const i = cs.findIndex(q => q.nome === (c.dentroDe || c.nome)); irPara(i); if (!pecasDaVez().includes(t)) folha = doTelhado().indexOf(c) + 1;
    }
    const fechar = () => { veu.classList.remove('aberto'); abrir.focus({ preventScroll: true }); abrir.blur(); };
    abrir.onclick = () => { const v = MODO && MODO.vez(); if (v) irParaPeca(v); desenhar(); veu.classList.add('aberto'); };
    function usar(el) {
      const d = (el.closest('button') || el).dataset;
      if (d.p) { irPara(ultima[+d.p]); desenhar(); }
      else if (d.a) { acoes[+d.a].faz(cs[cat]); desenhar(); }
      else if (d.m) { let m = J.estado().acabamento; do m = (m + 1) % Pecas.ACABAMENTOS.length; while (!FASE && !Carteira.tem(m)); J.acabar(m); desenhar(); } // na fase o material é emprestado
      else if (d.v) { folha = (folha + 1) % (doTelhado().length + 1); desenhar(); }
      else if (d.c) { irPara(+d.c); desenhar(); }
      else if (d.t) { if (J.estado().escolhida !== d.t) J.escolher(d.t); fechar(); }
      else if (!el.closest('#paginas,#rodapeca,#centro')) fechar();
    }
    veu.addEventListener('click', e => usar(e.target));
    veu.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); usar(e.target); } });
    addEventListener('keydown', e => { if (e.key === 'Escape') veu.classList.remove('aberto'); });
    window.Roda.vai = i => { irPara(i); desenhar(); }; // para os testes chegarem numa categoria de outra página
  }
  // a categoria já diz que é metade; os nomes compridos dos telhados não cabem na fatia
  const curto = (nome, cat) => cat === 'Metade' ? nome.replace(/^Mei[ao] (.)/, (_, l) => l.toUpperCase()) : nome;
  window.Roda = { ligar, PAGINAS, paginaDe, acoes, curto };
})();
