// A obra sendo erguida: em que ordem as peças entraram, quanto dura o vídeo e quando soa cada encaixe. Sem tela nem 3D: passeio.js filma, galeria.js guarda.
// A ordem mora numa chave à parte (jogo-construcao:ordem:<id>), só com o nome das vagas. O formato da peça e o da construção não mudam.
(function () {
  const vaga = c => /^[a-z]+(,[a-z])?(,-?\d+){3}(,[ab])?$/.test(c), boa = v => v && Array.isArray(v.c) ? [...new Set(v.c.filter(c => typeof c === 'string' && vaga(c)))] : null;

  // Acompanha a construção. id() = qual obra está na tela; le(id) e grava(id, valor) falam com o aparelho.
  // Peça tirada sai da ordem; se voltar igual (desfazer), volta ao lugar que tinha. Peça trocada na mesma vaga herda o lugar da antiga.
  function rastro({ J, id, le, grava }) {
    const cara = p => [p.t, p.r, p.m || 0].join(), agora = () => new Map([...J.mapa].map(([c, p]) => [c, cara(p)]));
    let dono = null, versao = -1, antes = new Map(), lugar = new Map(), saiu = new Map(), prox = 0; // lugar: vaga -> número; quem já estava aqui sem registro fica de fora
    const ordem = () => [...lugar].filter(([c]) => antes.has(c)).sort((a, b) => a[1] - b[1]).map(([c]) => c);
    function abrir(novo, tela) {
      const igual = dono !== null && tela.size === antes.size && [...tela].every(([c, x]) => antes.get(c) === x), lida = boa(le(novo)), mudaDono = dono !== novo; dono = novo; saiu = new Map();
      if (lida) { lugar = new Map(lida.map((c, n) => [c, n])); prox = lida.length; } else if (!igual) { lugar = new Map(); prox = 0; }
      antes = tela; if (!lida && igual && mudaDono && lugar.size) grava(dono, { v: 1, c: ordem() }); // a mesma casa passou a ser outra obra: leva a ordem
    }
    function olhar() {
      const novo = id(); if (novo !== dono) { versao = J.versao(); return abrir(novo, agora()); } if (J.versao() === versao) return; versao = J.versao();
      const tela = agora(), foi = [...antes.keys()].filter(c => !tela.has(c)), veio = [...tela.keys()].filter(c => !antes.has(c)), frescas = [];
      for (const c of foi) { saiu.set(c, [antes.get(c), lugar.get(c)]); lugar.delete(c); }
      for (const c of veio) { const s = saiu.get(c); saiu.delete(c); if (s && s[0] === tela.get(c)) { if (s[1] !== undefined) lugar.set(c, s[1]); } else frescas.push(c); }
      if (frescas.length === 1) { const s = foi.length === 1 && saiu.get(foi[0]); if (!s) lugar.set(frescas[0], prox++); else if (s[1] !== undefined) lugar.set(frescas[0], s[1]); }
      // várias de uma vez não foram postas uma a uma pela pessoa: ficam sem ordem
      antes = tela; grava(dono, { v: 1, c: ordem() });
    }
    olhar(); return { olhar, ordem };
  }

  // ordem sensata para casa sem registro: base, móveis, paredes e o resto, andar por andar; depois o telhado; por fim o jardim
  function sensata(J) {
    const naAgua = new Set((J.est.agua || []).map(c => c.join())), soAgua = Pecas.SO_AGUA || [];
    return p => {
      const f = J.chave(p)[0]; if (f === 't' || f === 'h' || /empena/.test(p.t)) return 5000 + p.l * 10;
      if (p.l < 0) return naAgua.has(p.i + ',' + p.k) && (f === 'k' || soAgua.includes(p.t)) && !/barco|canoa|veleiro|gondola|nenufar|boia/.test(p.t) ? 0 : 9000;
      return 100 + p.l * 10 + (f === 'c' ? 0 : f === 'p' ? 1 : f === 'g' ? 2 : f === 'm' ? 3 : 'end'.includes(f) ? 4 : 5);
    };
  }

  // Ordem do vídeo. Duas regras por cima da ordem da pessoa: nada aparece no ar, e o telhado espera os móveis que ficam embaixo dele.
  function fila(J, ordem = []) {
    const nota = sensata(J), rank = new Map(ordem.map((c, n) => [c, n])), ps = [...J.mapa].map(([c, p]) => ({ c, p })), sem = ps.filter(x => !rank.has(x.c)).sort((a, b) => nota(a.p) - nota(b.p) || a.p.k - b.p.k || a.p.i - b.p.i), com = ps.filter(x => rank.has(x.c)).sort((a, b) => rank.get(a.c) - rank.get(b.c));
    const cobre = new Set(ps.filter(x => x.c[0] === 't').map(x => [x.p.i, x.p.k] + '')), dentro = new Set(ps.filter(x => x.c[0] === 'm' && x.p.l >= 0 && cobre.has([x.p.i, x.p.k] + ''))), espera = x => { if (x.c[0] !== 't') return false; for (const m of dentro) if (m.p.l < x.p.l && Math.abs(m.p.i - x.p.i) < 4 && Math.abs(m.p.k - x.p.k) < 4) return true; return false; };
    // cada peça só é conferida de novo quando entra alguma perto dela: casa de 400 peças não pode travar o celular
    const resto = [...sem, ...com], posto = new Map(), tem = c => posto.get(c), firme = x => x.firme || (x.firme = J.apoiada(x.p, tem)), saida = []; for (const x of resto) x.rever = true;
    const pronta = x => { if (!x.firme) { if (!x.rever) return false; x.rever = false; if (!firme(x)) return false; } return !espera(x); };
    while (resto.length) {
      let n = resto.findIndex(pronta); if (n < 0) n = resto.findIndex(firme); if (n < 0) n = 0; // casa antiga pode ter peça que a regra de hoje não aceita: entra mesmo assim
      const [x] = resto.splice(n, 1), { i, k, l } = x.p; posto.set(x.c, x.p); dentro.delete(x); saida.push(x.p);
      for (const y of resto) if (!y.firme && Math.abs(y.p.i - i) < 4 && Math.abs(y.p.k - k) < 4 && Math.abs(y.p.l - l) < 3) y.rever = true;
    }
    return { pecas: saida, daPessoa: ps.length > 0 && !sem.length };
  }

  // Relógio, em segundos: terreno vazio, peças, casa pronta. Fica entre 20 e 40 com 1 ou com 1000 peças
  const VAZIO = 1.2, QUEDA = 0.32, ASSENTA = 0.2, VOLTA = 13, MINIMO = 20.5;
  function tempos(n) {
    const vao = n < 2 ? 0 : Math.min(7 + 17 * (1 - Math.exp(-n / 110)), (n - 1) * 1.3), erguida = VAZIO + vao + QUEDA + ASSENTA + 0.3, total = Math.max(MINIMO, erguida + VOLTA), entra = Array.from({ length: n }, (_, j) => VAZIO + (n < 2 ? 0 : vao * j / (n - 1)));
    const sons = []; let ult = -9; for (let j = 0; j < n; j++) { const t = entra[j] + QUEDA, folga = 0.2 + 0.14 * (Math.abs(Math.sin(j * 12.9898) * 43758.5453) % 1); if (t - ult >= folga) { sons.push({ t, j }); ult = t; } } // muitas peças por segundo: soa uma ou outra, com intervalo irregular
    return { vazio: VAZIO, entra, erguida, total, sons };
  }

  window.Obra = { rastro, fila, tempos, boa, QUEDA, ASSENTA };
})();
