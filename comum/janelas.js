// Toda janela ganha título e X parados em cima; só o miolo rola. Fecha no X, no Esc (o dialog já faz) e no toque fora.
(function () {
  function arrumar() { // chamar depois que todas as janelas já estão na página
    for (const d of document.querySelectorAll('dialog')) {
      if (d.querySelector('.miolo')) continue;
      const titulo = d.querySelector('.cabeca') || d.querySelector('h2'), topo = document.createElement('div'), miolo = document.createElement('div'), x = document.createElement('button');
      topo.className = 'jtopo'; miolo.className = 'miolo'; x.className = 'xis'; x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      miolo.append(...[...d.children].filter(e => e !== titulo)); topo.append(titulo); d.append(topo, miolo, x); // X por último: ao abrir, o foco continua no primeiro botão da janela
      x.onclick = () => d.close();
      // o toque tem que começar e acabar fora: arrastar o volume e soltar fora da janela não fecha
      const fora = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); }; let comecou = false;
      d.addEventListener('pointerdown', e => { comecou = fora(e); }); d.addEventListener('click', e => { if (comecou && fora(e)) d.close(); comecou = false; });
    }
  }
  window.Janelas = { arrumar, aoTopo: d => { const m = d.querySelector('.miolo'); if (m) m.scrollTop = 0; } };
})();
