// Os projetos das fases e a comparação entre o que foi construído e o que foi pedido.
(function () {
  const LADO = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const ret = (i0, k0, w, d) => { const o = []; for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) o.push([i0 + i, k0 + k]); return o; };
  const chao = (cs, m, t = 'fundacao', l = 0) => cs.map(([i, k]) => [t, i, k, l, 0, m]);
  // paredes em volta de um conjunto de quadrados; "troca" diz onde entra porta, janela ou arco
  function volta(cs, l, m, troca = {}) {
    const dentro = new Set(cs.map(c => c.join())), o = [];
    for (const [i, k] of cs) LADO.forEach(([a, b], r) => { if (!dentro.has([i + a, k + b].join())) o.push([troca[`${i},${k},${r}`] || 'parede', i, k, l, r, m]); });
    return o;
  }
  function duasAguas(i0, k0, w, l, m) {
    const o = []; for (let i = i0; i < i0 + w; i++) o.push(['telhado', i, k0, l, 2, m], ['telhado', i, k0 + 1, l, 0, m]);
    const f = i0 + w; return o.concat([['empena', f - 1, k0 + 1, l, 1, m], ['empena', i0 - 1, k0 + 1, l, 1, m], ['empena', f, k0, l, 3, m], ['empena', i0, k0, l, 3, m]]);
  }
  const J = 'janela', P = 'porta', G = -1; // G = na grama

  const L5 = [...ret(0, 0, 4, 2), [0, 2], [1, 2]];
  const FASES = [
    { nome: 'A primeira casinha', etapas: [
      ['Fundação', [...chao(ret(1, 1, 2, 2), 0), ['degrau', 1, 3, 0, 0, 0]]],
      ['Paredes', volta(ret(1, 1, 2, 2), 0, 0, { '1,2,0': P, '2,2,0': J, '1,1,3': J, '2,1,1': J })],
      ['Telhado', duasAguas(1, 1, 2, 1, 0)],
    ] },
    { nome: 'Casa de praia', etapas: [
      ['Fundação', [...chao(ret(0, 0, 3, 3), 0), ['degrau', 1, 3, 0, 0, 0]]],
      ['Paredes', volta(ret(0, 0, 3, 2), 0, 0, { '1,1,0': P, '0,1,0': J, '2,1,0': J, '0,0,2': J, '2,0,2': J, '0,1,3': J, '2,1,1': J })],
      ['Telhado', duasAguas(0, 0, 3, 1, 0)],
      ['Varanda', [['cerca', 0, 2, 0, 3, 0], ['cerca', 0, 2, 0, 0, 0], ['cerca', 2, 2, 0, 0, 0], ['cerca', 2, 2, 0, 1, 0]]],
      ['Calçada', [['calcada', 1, 4, G, 0, 0], ['calcadacurva', 1, 5, G, 3, 0], ['calcada', 2, 5, G, 1, 0], ['calcada', 3, 5, G, 1, 0]]],
    ] },
    { nome: 'Chalé de pedra', etapas: [
      ['Fundação', [...chao(ret(0, 0, 4, 2), 1), ['degrau', 2, 2, 0, 0, 1]]],
      ['Paredes', volta(ret(0, 0, 4, 2), 0, 1, { '2,1,0': P, '0,1,0': J, '1,1,0': J, '3,1,0': J, '1,0,2': J, '3,0,1': J, '0,1,3': J })],
      ['Telhado', [['canto', 0, 0, 1, 2, 1], ['telhado', 1, 0, 1, 2, 1], ['telhado', 2, 0, 1, 2, 1], ['canto', 3, 0, 1, 1, 1], ['canto', 0, 1, 1, 3, 1], ['telhado', 1, 1, 1, 0, 1], ['telhado', 2, 1, 1, 0, 1], ['canto', 3, 1, 1, 0, 1], ['chamine', 1, 0, 1, 2, 1]]],
      ['Por dentro', [['lareira', 1, 0, 0, 0], ['cama', 0, 0, 0, 0], ['poltrona', 2, 0, 0, 0], ['tapete', 1, 1, 0, 0]]],
      ['Calçada', [['calcada', 2, 3, G, 0, 1], ['patio', 2, 4, G, 0, 1], ['calcada', 1, 4, G, 1, 1], ['calcada', 3, 4, G, 1, 1]]],
      ['Luzes', [['postinho', 1, 3, G, 0], ['postinho', 3, 3, G, 0], ['fogueira', 2, 5, G, 0]]],
    ] },
    { nome: 'Sobrado do deserto', etapas: [
      ['Fundação', [...chao([...ret(1, 1, 2, 2), [3, 1], [3, 2]], 3), ['degrau', 1, 3, 0, 0, 3], ['degrau', 3, 3, 0, 0, 3]]],
      ['Térreo', volta(ret(1, 1, 2, 2), 0, 3, { '1,2,0': P, '2,2,0': J, '1,1,3': J, '2,1,2': J })],
      ['Segundo andar', [...chao(ret(1, 1, 2, 2), 3, 'piso', 1), ...volta(ret(1, 1, 2, 2), 1, 3, { '2,1,1': P, '1,2,0': J, '2,2,0': J, '1,1,3': J, '1,2,3': J, '1,1,2': J })]],
      ['Escada e sacada', [['pilar', 4, 1, 0, 0, 3], ['pilar', 4, 2, 0, 0, 3], ['piso', 3, 1, 1, 0, 3], ['escada', 3, 2, 0, 0, 3], ['cerca', 3, 1, 1, 1, 3], ['cerca', 3, 1, 1, 2, 3]]],
      ['Telhado', duasAguas(1, 1, 2, 2, 3)],
      ['Calçada', [['calcada', 1, 4, G, 0, 3], ['calcadacurva', 1, 5, G, 3, 3], ['calcada', 2, 5, G, 1, 3], ['calcadacurva', 3, 5, G, 2, 3], ['calcada', 3, 4, G, 0, 3]]],
      ['Quintal', [['poco', 5, 3, G, 0], ['barril', 4, 2, G, 0], ['caixote', 4, 1, G, 0], ['tocha', 2, 4, G, 0], ['placa', 0, 4, G, 0], ['horta', -1, 1, G, 0]]],
    ] },
    { nome: 'Casa das cerejeiras', etapas: [
      ['Fundação', [...chao(L5, 2), ...chao([[4, 4]], 2), ['degrau', 2, 2, 0, 0, 2], ['degrau', 3, 4, 0, 3, 2]]],
      ['Paredes', volta(L5, 0, 2, { '2,1,0': P, '3,1,0': J, '0,2,0': J, '1,2,0': J, '0,1,3': J, '3,0,1': J, '1,0,2': J, '3,1,1': 'portao' })],
      ['Telhado', [['telhado', 1, 0, 1, 2, 2], ['telhado', 2, 0, 1, 2, 2], ['canto', 3, 0, 1, 1, 2], ['canto', 0, 0, 1, 2, 2], ['canto', 3, 1, 1, 0, 2], ['telhado', 2, 1, 1, 0, 2], ['vale', 1, 1, 1, 0, 2], ['telhado', 0, 1, 1, 3, 2], ['telhado', 0, 2, 1, 3, 2], ['telhado', 1, 2, 1, 1, 2], ['empena', 0, 2, 1, 0, 2], ['empena', 1, 3, 1, 2, 2]]],
      ['Torre', [...volta([[4, 4]], 0, 2, { '4,4,3': P }), ['piso', 4, 4, 1, 0, 2], ...volta([[4, 4]], 1, 2, { '4,4,0': J, '4,4,1': J, '4,4,2': J, '4,4,3': J }), ['piramide', 4, 4, 2, 0, 2]]],
      ['Varanda', [['fundtri', 4, 1, 0, 0, 2], ['cercadiag', 4, 1, 0, 0, 2]]],
      ['Por dentro', [['cama', 0, 0, 0, 0], ['estante', 1, 0, 0, 0], ['mesa', 2, 0, 0, 0], ['tapeteg', 1, 1, 0, 0], ['vela', 0, 2, 0, 0]]],
      ['Calçada', [['calcada', 2, 3, G, 0, 2], ['calcadacurva', 2, 4, G, 3, 2]]],
      ['Jardim', [['fonte', 3, 3, G, 0], ['lanternap', 1, 3, G, 0], ['lanternap', 3, 5, G, 0], ['arvore', 1, 5, G, 0], ['canteiro', 1, 4, G, 0], ['varal', 5, 3, G, 0]]],
    ] },
  ];
  FASES.forEach((f, n) => { f.mapa = f.mapa ? Pecas.MAPAS.find(m => m.id === f.mapa) || Pecas.MAPAS[n % 5] : Pecas.MAPAS[n]; f.etapas = f.etapas.map(([nome, ps]) => ({ nome, pecas: ps.map(([t, i, k, l, r, m = 0]) => ({ t, i, k, l, r, m })) })); });

  // nestas o giro faz parte do desenho; nas outras (parede, mesa, poço...) tanto faz o lado
  const EXATAS = ['telhado', 'canto', 'vale', 'empena', 'rampa', 'rampainv', 'fundtri', 'pisotri', 'escada', 'cantoescada', 'degrau', 'calcadacurva'], RETAS = ['calcada', 'paredediag', 'cercadiag'];
  const igual = (p, q) => p.t === q.t && (p.m || 0) === (q.m || 0) && (EXATAS.includes(p.t) ? p.r === q.r : RETAS.includes(p.t) ? p.r % 2 === q.r % 2 : true);
  function comparar(fase, mapa, chave) {
    const pedidas = new Set(), etapas = []; let certas = 0, total = 0; const erradas = [];
    for (const e of fase.etapas) {
      const faltam = [];
      for (const p of e.pecas) { const c = chave(p), q = mapa.get(c); pedidas.add(c); total++; if (q && igual(p, q)) certas++; else { faltam.push(p); if (q) erradas.push(q); } }
      etapas.push({ nome: e.nome, total: e.pecas.length, faltam });
    }
    for (const [c, q] of mapa) if (!pedidas.has(c)) erradas.push(q);
    return { etapas, certas, total, erradas, pronta: certas === total && !erradas.length };
  }
  window.Fases = { FASES, comparar, igual };
})();
