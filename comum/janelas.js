// Toda janela ganha título e X parados em cima; só o miolo rola. Fecha no X, no Esc (o dialog já faz) e no toque fora.
(function () {
  const raiz = document.documentElement; addEventListener('keydown', e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.key === 'Tab') raiz.classList.add('teclado'); }, true); addEventListener('pointerdown', () => raiz.classList.remove('teclado'), true);
  function arrumar() { // chamar depois que todas as janelas já estão na página
    for (const d of document.querySelectorAll('dialog')) {
      if (d.querySelector('.miolo')) continue;
      const titulo = d.querySelector('.cabeca') || d.querySelector('h2'), topo = document.createElement('div'), miolo = document.createElement('div'), x = document.createElement('button');
      topo.className = 'jtopo'; miolo.className = 'miolo'; x.className = 'xis'; x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      const pe = d.querySelector('.jpe'); miolo.append(...[...d.children].filter(e => e !== titulo && e !== pe)); topo.append(titulo); d.append(topo, miolo); if (pe) d.append(pe); d.append(x); // X por último: ao abrir, o foco continua no primeiro botão da janela
      x.onclick = () => d.close();
      // o toque tem que começar e acabar fora: arrastar o volume e soltar fora da janela não fecha
      const fora = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); }; let comecou = false;
      d.addEventListener('pointerdown', e => { comecou = fora(e); }); d.addEventListener('click', e => { if (comecou && fora(e)) d.close(); comecou = false; });
    }
  }
  // Voltar do celular fecha a janela de cima antes de sair do jogo. outras: telas que não são dialog, { el, classe, fechar }.
  // Onde existe CloseWatcher o dialog já fecha sozinho com o Voltar; nos outros navegadores uma marca no histórico segura a saída.
  // A marca nunca é tirada por código: history.back() logo antes de trocar de endereço cancelaria a troca.
  function voltar(outras) {
    if (window.parent !== window) return;
    const vigia = (alvo, attr, f) => new MutationObserver(f).observe(alvo, { attributes: true, attributeFilter: [attr] }), aberta = o => o.el.classList.contains(o.classe);
    if (window.CloseWatcher) { for (const o of outras) { let w = null; vigia(o.el, 'class', () => { if (aberta(o)) { if (!w) { w = new CloseWatcher(); w.onclose = () => { w = null; if (aberta(o)) o.fechar(); }; } } else if (w) { w.destroy(); w = null; } }); } return; }
    const janelas = [...document.querySelectorAll('dialog')], abertas = () => [...outras.filter(aberta).map(o => o.fechar), ...janelas.filter(d => d.open).map(d => () => d.close())];
    const segura = () => { if (abertas().length && !history.state?.guarda) history.pushState({ ...history.state, guarda: 1 }, ''); };
    for (const d of janelas) vigia(d, 'open', segura); for (const o of outras) vigia(o.el, 'class', segura);
    addEventListener('popstate', () => { if (history.state?.guarda) return; const fs = abertas(); if (!fs.length) return history.back(); fs.at(-1)(); segura(); });
  }
  // página ampliada (zoom de acessibilidade dentro de uma janela): as barras sobre o jogo voltam a aceitar a pinça até a página voltar ao tamanho
  // (bancada.css), e ao fechar a última janela o navegador é convidado a desfazer a ampliação sozinho
  if (window.visualViewport && window.parent === window) {
    const vv = visualViewport, meta = document.querySelector('meta[name=viewport]'), olha = () => document.body.classList.toggle('ampliada', vv.scale > 1.01);
    vv.addEventListener('resize', olha); vv.addEventListener('scroll', olha);
    document.addEventListener('close', () => { if (vv.scale <= 1.01 || !meta || document.querySelector('dialog[open]')) return; const c = meta.content; meta.content = c + ',maximum-scale=1'; setTimeout(() => { meta.content = c; olha(); }, 300); }, true);
  }
  window.Janelas = { arrumar, voltar, aoTopo: d => { const m = d.querySelector('.miolo'); if (m) m.scrollTop = 0; } };
})();
