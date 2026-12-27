// Cartela de cores: latas de tinta na prateleira, para o móvel que está na mão ou o que já está no lugar. Depende só de tintas.js e do motor.
// A tela do jogo põe os dois botões onde quiser: "Cor" (móvel na mão) chama Cartela.alternar(); "Pintar" (parado) chama J.modoPintar().
// Cartela.ouvir(f) avisa a cada mudança; com a cartela aberta o body tem a classe com-cartela, para esconder o que fica embaixo dela.
(function () {
  const POR_TABUA = 6, CSS = `
#cartela{position:fixed;left:0;right:0;bottom:0;z-index:4;padding:16px 10px calc(6px + env(safe-area-inset-bottom));color:var(--lua);background:linear-gradient(#41367a,#7d538b 70%,#a8628e);box-shadow:0 0 0 2px var(--noite)}
#cartela[hidden],#cartela [hidden]{display:none}
#cartela:before{content:"";position:absolute;left:0;right:0;top:0;height:9px;background:linear-gradient(#c97d52,#a9603c);box-shadow:0 2px 0 #64301f}
#cartela .topo{display:flex;align-items:center;gap:8px;padding:4px 0 7px}#cartela img{width:48px;height:52px;object-fit:contain;flex:none}
#cartela .partes{display:flex;flex:1;gap:8px;min-width:0}
#cartela .topo button{min-height:48px;min-width:48px;padding:3px 2px 6px;border-radius:16px;background:var(--lua);color:var(--noite);font-size:15px;font-weight:700;line-height:1.05;box-shadow:0 0 0 2px var(--noite),0 5px 0 2px var(--noite),inset 0 -4px 0 #e2bf94}
#cartela .partes button{flex:1 1 0;min-width:0;overflow-wrap:break-word}#cartela .topo .longo{font-size:14px}#cartela .partes [aria-pressed=true]{background:var(--lume);box-shadow:0 0 0 2px var(--noite),0 5px 0 2px var(--noite),inset 0 -4px 0 #d8913b}
#cartela .original{flex:none;width:70px}#cartela .topo .original:disabled{background:#6d6690;color:#fff;box-shadow:0 0 0 2px var(--noite)}
@media(max-width:379px){#cartela .topo,#cartela .partes{gap:6px}#cartela img{width:38px}#cartela .original{width:64px}#cartela .topo .longo{font-size:13.5px}}
#cartela .pronto{flex:none;display:grid;place-items:center}#cartela .topo button:not(:disabled):active{transform:translateY(4px);box-shadow:0 0 0 2px var(--noite),0 1px 0 2px var(--noite)}
#cartela .tabua{display:flex;justify-content:space-around;margin:0 -10px;padding:9px 8px 9px;position:relative}#cartela .tabua:after{content:"";position:absolute;left:0;right:0;bottom:0;height:9px;background:linear-gradient(#cf8459 4px,#64301f 4px)}
#cartela .tabua button{position:relative;z-index:1;width:52px;height:60px;padding:0}
#cartela .tabua i{position:absolute;left:2px;right:2px;top:8px;bottom:0;border-radius:7px 7px 5px 5px;border:2px solid var(--noite);background:linear-gradient(90deg,#fff3,#fff0 30%,#0000 65%,#0003),linear-gradient(var(--c),var(--c))}
#cartela .tabua i:before{content:"";position:absolute;left:-4px;right:-4px;top:-8px;height:13px;border-radius:50%;background:var(--c);border:2px solid var(--noite);box-shadow:inset 0 0 0 2px #fff8}
#cartela .tabua [aria-pressed=true] i{transform:translateY(-3px);outline:4px solid var(--lume);outline-offset:3px;border-radius:9px}
#cartela .tabua [aria-pressed=true] i:after{content:"";position:absolute;left:50%;top:12px;width:8px;height:15px;border:solid var(--lua);border-width:0 4px 4px 0;transform:translateX(-50%) rotate(42deg);filter:drop-shadow(0 0 1.5px var(--noite)) drop-shadow(0 0 1.5px var(--noite))}
@media(prefers-reduced-motion:no-preference){#cartela{animation:cartela-sobe .18s ease-out}#cartela .tabua i{transition:transform .12s}}
@keyframes cartela-sobe{from{transform:translateY(40%);opacity:0}}
@media(min-width:700px),(max-height:500px){#cartela{left:auto;width:min(410px,56vw);border-radius:18px 0 0 0;overflow:hidden}}
.cartela-pote{display:inline-block;width:20px;height:20px;border-radius:50%;border:2px solid #2a2350}.cartela-pote+.cartela-pote{margin-left:-5px}`;
  const SEM_COR = 'linear-gradient(135deg,#d9576c 33%,#ffcf6b 33% 66%,#4a6fc0 66%)';

  // ---------- estado: não toca na tela ----------
  function criar(J) {
    const NOME = Object.fromEntries(Pecas.TINTAS.map(([id, nome]) => [id, nome.toLowerCase()])), ouvintes = []; let parte = 0, tipo = null, aberta = false;
    function ler(e = J.estado()) {
      const t = e.pintando ? e.marcada && e.marcada.t : e.escolhida, pode = !!t && J.pintavel(t), m = (e.pintando ? e.marcada && e.marcada.m : e.prev && e.prev.m) || 0;
      if (t !== tipo) { tipo = t; parte = 0; if (!e.pintando) aberta = false; } // outra peça na mão: a cartela fecha e os botões voltam
      const s = { pode, pintando: e.pintando, aberta: pode && (e.pintando || aberta), tipo: pode ? t : null, m, tinta: pode ? e.tinta || '' : '', partes: [], parte: 0, cor: '', cores: [], texto: '' }; if (!pode) return s;
      const ids = Pecas.Tintas.separa(s.tinta); s.partes = Pecas.PARTES_TINTA(t).map((nome, n) => ({ n, nome })).filter(p => Pecas.Tintas.usada(t, m, p.n)); // há estilo que não tem a segunda parte
      if (!s.partes.some(p => p.n === parte)) parte = s.partes[0].n;
      s.parte = parte; s.cor = ids[parte] || ''; s.cores = s.partes.map(p => Pecas.Tintas.HEX[ids[p.n]] || null);
      s.texto = `${J.PECAS[t]}: ${s.partes.find(p => p.n === parte).nome.toLowerCase()} ${s.cor ? 'na cor ' + NOME[s.cor] : 'na cor original'}`; return s;
    }
    const avisar = e => { const s = ler(e); ouvintes.forEach(f => f(s)); };
    const api = {
      estado: () => ler(), ouvir(f) { ouvintes.push(f); f(ler()); },
      escolherParte(n) { parte = n; avisar(); }, pintar(id) { J.tingir(ler().parte, id); },
      alternar() { const e = J.estado(); if (e.pintando) return; aberta = !aberta && ler(e).pode; avisar(); },
      fechar() { if (J.estado().pintando) return J.cancelar(); aberta = false; avisar(); },
    };
    J.ouvir(avisar); return api;
  }

  // ---------- desenho ----------
  function desenhar(C, J) {
    const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
    const el = document.createElement('section'); el.id = 'cartela'; el.hidden = true; el.setAttribute('aria-label', 'Cor do móvel');
    const lata = ([id, nome, cor]) => `<button type="button" data-id="${id}" aria-label="${nome}" title="${nome}" style="--c:${cor}"><i></i></button>`, tabuas = []; for (let j = 0; j < Pecas.TINTAS.length; j += POR_TABUA) tabuas.push(`<div class="tabua">${Pecas.TINTAS.slice(j, j + POR_TABUA).map(lata).join('')}</div>`);
    el.innerHTML = `<div class="topo"><img alt=""><div class="partes" role="group" aria-label="Parte do móvel"></div><button type="button" class="original">Cor original</button><button type="button" class="pronto" aria-label="Pronto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7.5"/></svg></button></div>${tabuas.join('')}`;
    document.body.append(el);
    const q = s => el.querySelector(s), latas = [...el.querySelectorAll('[data-id]')]; let foto = '', nomes = '';
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.id) C.pintar(b.dataset.id); else if (b.dataset.n) C.escolherParte(+b.dataset.n); else if (b.className === 'original') C.pintar(''); else C.fechar();
      b.blur(); // senão a barra de espaço repete a cor
    };
    function medir() { // a vista sobe (ou vai para o lado) e o móvel fica à mostra
      if (el.hidden) return J.folga(0, 0); const r = el.getBoundingClientRect(), lado = r.width < innerWidth - 2; J.folga(lado ? 0 : el.offsetHeight, lado ? el.offsetWidth : 0);
    }
    addEventListener('resize', medir);
    C.ouvir(s => {
      const mudou = el.hidden === s.aberta; el.hidden = !s.aberta; document.body.classList.toggle('com-cartela', s.aberta); if (mudou) medir(); if (!s.aberta) return;
      const chave = [s.tipo, s.m, s.tinta].join(); if (chave !== foto) { foto = chave; q('img').src = J.miniatura(s.tipo, s.m, s.tinta); }
      const lista = s.partes.map(p => p.n + p.nome).join(); if (lista !== nomes) { nomes = lista; q('.partes').innerHTML = s.partes.map(p => `<button type="button" data-n="${p.n}"${/\S{9}/.test(p.nome) ? ' class="longo"' : ''}>${p.nome}</button>`).join(''); }
      for (const b of q('.partes').children) b.setAttribute('aria-pressed', +b.dataset.n === s.parte);
      for (const b of latas) b.setAttribute('aria-pressed', b.dataset.id === s.cor);
      q('.original').disabled = !s.cor;
    });
    return { el, medir };
  }

  const Cartela = window.Cartela = {
    criar, desenhar,
    ligar(J) { const C = criar(J), { el, medir } = desenhar(C, J); Object.assign(Cartela, C, { medir, altura: () => el.hidden ? 0 : el.offsetHeight }); return Cartela; },
    // as latinhas que vão dentro do botão "Cor"
    potes: (cores = Cartela.estado().cores) => cores.map(c => `<i class="cartela-pote" style="background:${c || SEM_COR}"></i>`).join(''),
  };
})();
