// Estante de peças e a coluna das próximas. As regras moram em lista-pecas.js; o andamento do projeto, em modo-fase.js.
(function () {
  function ligar({ J, FASE, MODO }) {
    const el = id => document.getElementById(id), veu = el('veu'), corpo = el('prateleiras'), abas = el('paginas'), pe = el('rodapeca'), coluna = el('proximas'), abrir = el('abrir');
    const L = ListaPecas.criar({ J, FASE, MODO }); let vendo = '', rapido = false; // vendo: '' = peças, 'm' = materiais, 'e' = estilos do móvel que está na mão
    const peca = p => `<button type="button" class="pp${p.vez ? ' vez' : ''}${p.sim ? ' sim' : ''}" data-t="${p.t}"${p.m === undefined ? '' : ` data-m="${p.m}"`}${p.falta ? ' disabled' : ''} aria-label="${p.nome}${p.vez ? ', peça da vez' : ''}"><img alt="" data-fig="${p.t}"><span>${p.falta ? 'na loja' : p.curto || p.nome}</span></button>`;
    // a figura custa um desenho em 3D: só as que estão à vista, poucas por quadro
    let andando = false;
    function figuras() {
      if (andando) return; andando = true;
      requestAnimationFrame(function passo() {
        const ini = performance.now(), r = corpo.getBoundingClientRect(); let resta = false;
        if (veu.classList.contains('aberto')) for (const i of corpo.querySelectorAll('img[data-fig]')) {
          const q = i.getBoundingClientRect(); if (q.bottom < r.top || q.top > r.bottom || q.right < r.left - 90 || q.left > r.right + 90) continue;
          if (performance.now() - ini > 10) { resta = true; break; }
          const m = i.parentNode.dataset.m; i.src = L.figura(i.dataset.fig, m === undefined ? undefined : +m); i.removeAttribute('data-fig');
        }
        if (resta) requestAnimationFrame(passo); else andando = false;
      });
    }
    function desenhar() {
      const mats = !!vendo, material = L.material(), bs = L.botoes();
      abas.innerHTML = L.paginas().map(p => `<button type="button" role="tab" data-p="${p.n}" aria-selected="${p.sim}">${p.nome}</button>`).join('');
      corpo.innerHTML = mats ? `<section class="prat solta"><h3>${vendo === 'e' ? 'Estilo' : 'Material'}</h3><div class="ps">${(vendo === 'e' ? L.modelos() : L.materiais()).map(peca).join('')}</div></section>` : L.prateleiras().map(q => `<section class="prat"><h3>${q.nome}</h3><div class="ps">${q.pecas.map(peca).join('')}</div></section>`).join('');
      pe.innerHTML = `${mats && !rapido ? '<button type="button" class="bl" data-v="p">Voltar às peças</button>' : !mats && material ? `<button type="button" class="bl" data-v="m"><span class="duas">Material: ${material.toLowerCase()}</span></button>` : !mats && L.estilo() ? `<button type="button" class="bl" data-v="e" aria-label="Estilo: ${L.estilo().toLowerCase()}"><span class="duas">Estilo: ${L.estilo().toLowerCase()}</span></button>` : ''}${mats ? '' : bs.map(b => `<button type="button" class="bl" data-a="${b.n}">${b.nome}</button>`).join('')}<button type="button" class="bl fecha" data-f="1" aria-label="Fechar as peças"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button>`;
      corpo.scrollTop = 0; figuras();
    }
    const afasta = () => { if (!veu.classList.contains('aberto')) return window.Cartela ? Cartela.medir() : J.folga(0, 0); const r = veu.firstElementChild, lado = r.offsetWidth < innerWidth - 2; J.folga(lado ? 0 : r.offsetHeight, lado ? r.offsetWidth : 0); };
    const fechar = () => { if (!veu.classList.contains('aberto')) return; veu.classList.remove('aberto'); rapido = false; vendo = ''; afasta(); };
    const mostrar = v => { vendo = v; rapido = !!v; if (!v) L.irParaVez(); veu.classList.add('aberto'); desenhar(); afasta(); };
    abrir.onclick = el('pecas').onclick = () => mostrar(''); el('material').onclick = () => mostrar(L.estrutura(J.estado().escolhida) ? 'm' : 'e');
    veu.addEventListener('click', e => {
      const b = e.target.closest('button'), d = b && b.dataset; if (!b) { if (!e.target.closest('.estante')) fechar(); return; }
      if (d.f) return fechar();
      if (d.m !== undefined && d.t) { vendo === 'e' ? L.variar(+d.m) : L.acabar(+d.m); if (rapido) return fechar(); vendo = ''; return desenhar(); }
      if (d.t) { L.escolher(d.t); return fechar(); }
      if (d.p) { vendo = ''; L.irParaPagina(+d.p); } else if (d.v) vendo = d.v === 'p' ? '' : d.v; else if (d.a) { fechar(); return L.acionar(+d.a); }
      desenhar();
    });
    corpo.addEventListener('scroll', figuras, true);
    corpo.addEventListener('wheel', e => { const p = e.shiftKey && e.target.closest('.ps'); if (p && !e.deltaX) { p.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); // Shift com a roda desliza a prateleira
    addEventListener('keydown', e => {
      if (e.key === 'Escape') fechar();
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
      const k = e.key.toLowerCase(); if (k === 'e') veu.classList.contains('aberto') ? fechar() : mostrar(''); else if (k === 's' && MODO && J.estado().escolhida) MODO.sugerir();
    });
    // ---------- coluna das próximas ----------
    let antes = ''; const parado = matchMedia('(prefers-reduced-motion: reduce)').matches, ANDA = { duration: 260, easing: 'ease-out' };
    const cabem = (reserva = 0) => { const h = innerHeight, deitado = h < 500; return Math.max(1, Math.min(4, Math.floor((h - (deitado ? 84 : 244) - (deitado ? 112 : 150) - reserva) / 62))); };
    // na construção livre a coluna mostra sugestões, e a lâmpada no pé dela liga e recolhe
    const SUG = 'jogo-construcao:sugestoes'; let ligadas = true, sugeridas = [], olhou = ''; try { ligadas = localStorage.getItem(SUG) !== '0'; } catch {}
    const sugestoes = () => { const n = cabem(62), k = `${J.versao()}:${n}`; if (k !== olhou) { olhou = k; sugeridas = L.sugerir(n); } return ligadas ? sugeridas : []; }; // só olha de novo quando a obra muda
    const lampada = () => `<button type="button" class="lampada" data-lampada="1" aria-pressed="${ligadas}" aria-label="${ligadas ? 'Esconder sugestões' : 'Mostrar sugestões'}" title="${ligadas ? 'Esconder sugestões' : 'Mostrar sugestões'}"><svg viewBox="0 0 24 24" aria-hidden="true">${Motor.ICONES.sugestao}</svg></button>`;
    if (!FASE) coluna.setAttribute('aria-label', 'Sugestões de peças');
    // a peça que acabou sai deslizando para cima, as outras sobem e a nova entra embaixo
    function trocar(h, fila) {
      const nome = b => b.dataset.t + ',' + b.dataset.m, velhas = new Map(); if (!parado) for (const b of coluna.children) if (b.dataset.t && !b.classList.contains('indo')) velhas.set(nome(b), [b, b.offsetTop]);
      coluna.innerHTML = h; if (!velhas.size) return;
      for (const b of [...coluna.children]) {
        if (!b.dataset.t) continue; const v = velhas.get(nome(b)); velhas.delete(nome(b)); if (!v) { b.animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], ANDA); continue; }
        b.querySelector('img').replaceWith(v[0].querySelector('img')); if (v[1] !== b.offsetTop) b.animate([{ transform: `translateY(${v[1] - b.offsetTop}px)` }, { transform: 'none' }], ANDA); // a mesma figura, já pronta, não pisca
      }
      for (const [n, [b, y]] of velhas) {
        if (fila.some(p => p.t + ',' + p.m === n)) continue; // só não coube na coluna
        b.classList.add('indo'); b.style.top = y + 'px'; b.disabled = true; b.setAttribute('aria-hidden', 'true'); coluna.append(b);
        b.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-46px)', opacity: 0 }], ANDA).onfinish = () => b.remove();
      }
    }
    function proximas() {
      const fila = MODO ? MODO.fila() : [], e = J.estado(), pronta = !!MODO && MODO.pronta(), mao = e.escolhida && e.escolhida + L.jeito(e), ps = !FASE ? sugestoes() : pronta ? [] : (fila.length ? fila : L.ultimas()).slice(0, cabem());
      // obra completa: não há próxima peça, então no lugar da coluna fica só a entrada da estante
      const h = pronta ? (e.escolhida || e.tirando ? '' : '<button type="button" class="bl todas" data-abrir="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11h18M3 20h18M5 11V5h5v6M14 11V7.5h5V11M6 20v-5h4v5M14 20l2.5-5 2.5 5"/></svg><span>Peças</span></button>') : ps.map(p => `<button type="button" class="${p.t + p.m === mao ? 'sim' : ''}${p.da === false ? ' espera' : ''}" data-t="${p.t}" data-m="${p.m}" aria-label="${J.PECAS[p.t]}${p.n ? `, ${p.n === 1 ? 'falta 1' : `faltam ${p.n}`}` : ''}" title="${J.PECAS[p.t]}"><img alt="" src="${L.figura(p.t, p.m)}">${p.n ? `<em>${p.n}</em>` : ''}</button>`).join('') + (FASE ? '' : lampada());
      document.body.classList.toggle('completa', pronta); coluna.hidden = !h; const obra = e.escolhida && L.estrutura(e.escolhida); el('material').hidden = !!fila.length || !(obra || e.escolhida && L.estilos(e.escolhida).length > 1); /* com projeto a ponta fica para a Sugestão; material e estilo continuam no pé da estante */ el('material').lastElementChild.textContent = obra ? 'Material' : 'Estilo'; el('sugestao').hidden = !fila.length; if (h !== antes) { antes = h; trocar(h, fila); }
    }
    coluna.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.abrir) return mostrar(''); if (b.dataset.lampada) { ligadas = !ligadas; try { localStorage.setItem(SUG, ligadas ? '1' : '0'); } catch {} return proximas(); } const { t, m } = b.dataset; if (MODO && MODO.fila().length) MODO.pegar(t, +m); else L.escolher(t, +m); };
    el('sugestao').onclick = () => MODO.sugerir();
    addEventListener('resize', () => { proximas(); afasta(); }); J.ouvir(proximas);
    window.Estante.fechar = fechar; window.Estante.vai = p => { vendo = ''; L.irParaPagina(p); veu.classList.add('aberto'); desenhar(); }; // para os testes chegarem numa aba
  }
  window.Estante = { ligar, PAGINAS: ListaPecas.PAGINAS, paginaDe: ListaPecas.paginaDe, acoes: ListaPecas.acoes, curto: ListaPecas.curto };
})();
