// Moedas do jogo e materiais comprados. Tudo ganho jogando: não existe compra com dinheiro de verdade.
(function () {
  const CHAVE = 'jogo-construcao:carteira', LIVRES = 4, GRATIS = [8, 9]; // Toras e Barro também vêm de graça
  // posição = acabamento; calibrado com testes/merge_robo.js
  const PRECOS = [0, 0, 0, 0, 330, 680, 560, 360, 430, 480, 790, 520];
  let est = { moedas: 0, tem: [] }, guardou = true;
  const ouvintes = new Set();
  const inteiro = n => (Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 1e9) : 0);

  function ler() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch { /* bloqueado ou estragado: segue com o que tem na memória */ return; }
    est = { moedas: inteiro(d?.moedas), tem: Array.isArray(d?.tem) ? [...new Set(d.tem)].filter(m => Number.isInteger(m) && m >= LIVRES && m < PRECOS.length) : [] };
  }
  function mudou() {
    try { localStorage.setItem(CHAVE, JSON.stringify(est)); guardou = true; } catch { guardou = false; }
    avisar();
  }
  const avisar = () => ouvintes.forEach(f => f(est.moedas));
  // relê antes de escrever, senão duas abas abertas apagam a compra uma da outra
  const fresco = () => { if (guardou) ler(); };

  const C = window.Carteira = {
    moedas: () => est.moedas,
    ganhar(n) { n = inteiro(n); if (n) { fresco(); est.moedas = inteiro(est.moedas + n); mudou(); } return est.moedas; },
    gastar(n) { n = inteiro(n); fresco(); if (n > est.moedas) return false; est.moedas -= n; mudou(); return true; },
    preco: m => PRECOS[m] ?? 0,
    tem: m => m < LIVRES || GRATIS.includes(m) || est.tem.includes(m),
    comprar(m) {
      if (!Number.isInteger(m) || !PRECOS[m]) return false;
      fresco();
      if (C.tem(m) || est.moedas < PRECOS[m]) return false;
      est.moedas -= PRECOS[m]; est.tem.push(m); mudou(); return true;
    },
    aoMudar(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); },
    guardando: () => guardou, // false = o navegador não deixou salvar
  };
  ler();
  try { localStorage.setItem(CHAVE + ':teste', 1); localStorage.removeItem(CHAVE + ':teste'); } catch { guardou = false; }
  if (window.addEventListener) {
    addEventListener('storage', e => { if (e.key === CHAVE || e.key === null) { ler(); avisar(); } });
    addEventListener('pageshow', e => { if (e.persisted) { ler(); avisar(); } }); // voltar do minigame reabre a página congelada
  }
})();
