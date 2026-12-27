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
  // telhado de duas águas com a cumeeira no outro sentido: a frente em triângulo olha para a câmera
  function duasAguasZ(i0, k0, d, l, m, ponta = true) {
    const o = []; for (let k = k0; k < k0 + d; k++) o.push(['telhado', i0, k, l, 3, m], ['telhado', i0 + 1, k, l, 1, m]);
    return ponta ? o.concat([['empena', i0, k0 + d - 1, l, 0, m], ['empena', i0 + 1, k0 + d, l, 2, m], ['empena', i0, k0 - 1, l, 0, m], ['empena', i0 + 1, k0, l, 2, m]]) : o;
  }
  // saia de telhado em volta de um andar mais estreito; com 2 de largura vira o telhado de quatro águas
  function saia(i0, k0, w, d, l, m) {
    const o = [], a = i0 + w - 1, b = k0 + d - 1;
    for (let i = i0 + 1; i < a; i++) o.push(['telhado', i, k0, l, 2, m], ['telhado', i, b, l, 0, m]);
    for (let k = k0 + 1; k < b; k++) o.push(['telhado', i0, k, l, 3, m], ['telhado', a, k, l, 1, m]);
    return o.concat([['canto', i0, k0, l, 2, m], ['canto', a, k0, l, 1, m], ['canto', i0, b, l, 3, m], ['canto', a, b, l, 0, m]]);
  }
  // cerca na beirada; "livre" são os lados sem cerca
  const beira = (cs, l, m, livre = []) => volta(cs, l, m, Object.fromEntries(livre.map(c => [c, '-']))).filter(p => p[0] !== '-').map(p => ['cerca', ...p.slice(1)]);
  const torre = (i, k, niveis, m, troca = {}) => niveis.flatMap(l => volta([[i, k]], l, Array.isArray(m) ? m[l % m.length] : m, troca[l]));
  const pil = (ps, m, l = 0) => ps.map(([i, k]) => ['pilar', i, k, l, 0, m]);
  const jardim = (...ps) => ps.map(([t, i, k, r = 0]) => [t, i, k, G, r]);
  const J = 'janela', P = 'porta', A = 'portao', G = -1; // G = na grama

  const L5 = [...ret(0, 0, 4, 2), [0, 2], [1, 2]];
  const CRUZ = [...ret(1, 0, 2, 4), [0, 1], [0, 2], [3, 1], [3, 2]];
  const CLAUSTRO = [...ret(0, -1, 4, 1), [0, 0], [0, 1], [3, 0], [3, 1]]; // em U, aberto para a frente
  const QUINA = ['0,-1', '3,-1', '0,2', '3,2']; // cantos cortados do salão redondo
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
    { nome: 'Padaria da esquina', mapa: 'trigo', etapas: [
      ['Fundação', [...chao(ret(0, 0, 3, 3), 1), ['degrau', 1, 3, 0, 0, 1]]],
      ['Loja', volta(ret(0, 0, 3, 2), 0, 4, { '1,1,0': P, '0,1,0': J, '2,1,0': J, '2,1,1': J, '0,1,3': J })],
      ['Andar de cima', [...chao(ret(0, 0, 3, 2), 0, 'piso', 1), ...volta(ret(0, 0, 3, 2), 1, 4, { '0,1,0': J, '1,1,0': J, '2,1,0': J, '2,0,1': J, '0,0,3': J, '1,0,2': J })]],
      ['Toldo', [...pil([[0, 3], [1, 3], [2, 3], [3, 3]], 0), ['telhado', 0, 2, 1, 0, 0], ['telhado', 1, 2, 1, 0, 0], ['telhado', 2, 2, 1, 0, 0]]],
      ['Telhado', [...duasAguas(0, 0, 3, 2, 4), ['chamine', 0, 0, 2, 2, 4]]],
      ['Forno e balcão', [['fornalha', 0, 0, 0, 0], ['bancada', 1, 0, 0, 0], ['balcao', 2, 1, 0, 1]]],
      ['Na rua', [...jardim(['placa', 0, 3], ['barril', 3, 1], ['caixote', 3, 2]), ['calcada', 1, 4, G, 0, 1], ['patio', 1, 5, G, 0, 1], ['calcada', 2, 5, G, 1, 1]]],
    ] },
    { nome: 'Casa na árvore', mapa: 'floresta', etapas: [
      ['Bases no chão', [...chao([[0, 0], [0, 2], [2, 1], [3, 0], [3, 2], [1, 3]], 1), ['degrau', 1, 4, 0, 0, 1]]],
      ['Troncos', pil([[0, 0], [4, 0], [0, 3], [4, 3], [2, 1], [3, 1], [2, 2], [3, 2]], 8)],
      ['Árvore do meio', [['arvore', 2, 1, 0, 0]]],
      ['Piso lá no alto', [...chao(ret(0, 0, 4, 3).filter(c => c.join() !== '2,1'), 8, 'piso', 1), ['escada', 1, 3, 0, 0, 8]]],
      ['Cabana', volta(ret(0, 0, 2, 2), 1, 8, { '1,1,0': P, '0,1,0': J, '0,0,3': J, '1,0,1': J, '1,0,2': J })],
      ['Telhado', duasAguasZ(0, 0, 2, 2, 8)],
      ['Parapeito', beira([[2, 0], [3, 0], [3, 1], [3, 2], [2, 2], [1, 2], [0, 2]], 1, 0, ['2,0,3', '2,0,0', '3,1,3', '2,2,2', '1,2,2', '0,2,2', '1,2,0'])],
      ['Por dentro', [['cama', 0, 0, 1, 0], ['bau', 1, 0, 1, 0], ['tapete', 0, 1, 1, 0], ['luminaria', 3, 0, 1, 0]]],
      ['Embaixo das copas', jardim(['arvore', -1, 1], ['arvore', 4, 1], ['fogueira', 3, 4], ['banco', 4, 4, 3])],
    ] },
    { nome: 'Píer do pescador', mapa: 'lago', etapas: [
      ['Fundação e píer', [...chao(ret(0, 0, 2, 3), 7), ...chao([[2, 2], [3, 2], [4, 2], [5, 2], [5, 1], [5, 3]], 7), ['degrau', 0, 3, 0, 0, 7]]],
      ['Paredes', [...volta(ret(0, 0, 2, 2), 0, 7, { '1,1,0': P, '0,1,0': J, '1,0,1': J, '1,1,1': J, '0,0,3': J }), ['portao', 0, 2, 0, 0, 7], ['portao', 1, 2, 0, 0, 7]]],
      ['Telhado', duasAguasZ(0, 0, 3, 1, 7)],
      ['Água em volta', jardim(['laguinho', 2, 1], ['laguinho', 3, 1], ['laguinho', 4, 1], ['laguinho', 2, 3], ['laguinho', 3, 3], ['laguinho', 4, 3])],
      ['Cercas do píer', [['cerca', 3, 2, 0, 2, 7], ['cerca', 3, 2, 0, 0, 7], ['cerca', 5, 1, 0, 1, 7], ['cerca', 5, 1, 0, 2, 7], ['cerca', 5, 2, 0, 1, 7], ['cerca', 5, 3, 0, 1, 7], ['cerca', 5, 3, 0, 0, 7]]],
      ['Tralha de pesca', [['barril', 5, 1, 0, 0], ['caixote', 5, 3, 0, 0], ['cadeira', 5, 2, 0, 1], ['tocha', 2, 2, 0, 0], ['bancada', 0, 2, 0, 0]]],
      ['Por dentro', [['cama', 0, 0, 0, 0], ['mesa', 1, 0, 0, 0], ['bau', 0, 1, 0, 1]]],
      ['Beira do lago', [...jardim(['varal', 2, 4], ['fogueira', 1, 5], ['banco', 1, 4]), ['calcada', 0, 4, G, 0, 7], ['calcada', 0, 5, G, 0, 7]]],
    ] },
    { nome: 'Estufa das lavandas', mapa: 'lavanda', etapas: [
      ['Fundação', [...chao(CRUZ, 4), ['degrau', 1, 4, 0, 0, 4], ['degrau', 2, 4, 0, 0, 4]]],
      ['Paredes de vidro', volta(CRUZ, 0, 5, { '1,3,0': A, '2,3,0': A, '3,2,1': J, '3,1,1': J, '0,1,3': J, '0,2,3': J })],
      ['Telhado em cruz', [['vale', 1, 1, 1, 2, 5], ['vale', 2, 1, 1, 1, 5], ['vale', 1, 2, 1, 3, 5], ['vale', 2, 2, 1, 0, 5], ...duasAguasZ(1, 0, 1, 1, 5, false), ...duasAguasZ(1, 3, 1, 1, 5, false),
        ['telhado', 0, 1, 1, 2, 5], ['telhado', 0, 2, 1, 0, 5], ['telhado', 3, 1, 1, 2, 5], ['telhado', 3, 2, 1, 0, 5]]],
      ['Pontas do telhado', [['empena', 1, 3, 1, 0, 5], ['empena', 2, 4, 1, 2, 5], ['empena', 1, -1, 1, 0, 5], ['empena', 2, 0, 1, 2, 5], ['empena', 3, 2, 1, 1, 5], ['empena', 4, 1, 1, 3, 5], ['empena', -1, 2, 1, 1, 5], ['empena', 0, 1, 1, 3, 5]]],
      ['Plantas', [['fonte', 1, 1, 0, 0], ['canteiro', 0, 1, 0, 0], ['planta', 0, 2, 0, 0], ['canteiro', 3, 2, 0, 0], ['arbusto', 3, 1, 0, 0], ['planta', 2, 0, 0, 0], ['arbusto', 1, 0, 0, 0]]],
      ['Canteiros de fora', [...jardim(['canteiro', 0, 4], ['canteiro', 3, 4], ['horta', 4, 3], ['banco', 0, 3, 1]), ['calcada', 1, 5, G, 0, 4], ['calcada', 2, 5, G, 0, 4]]],
    ] },
    { nome: 'Celeiro dos girassóis', mapa: 'girassois', etapas: [
      ['Fundação', chao(ret(0, 0, 4, 3), 1)],
      ['Paredes de toras', volta(ret(0, 0, 4, 3), 0, 8, { '1,2,0': A, '2,2,0': A, '0,2,0': J, '3,2,0': J, '3,1,1': J, '0,1,3': J, '3,0,2': J, '0,0,2': J })],
      ['Arcos do corredor', [0, 1, 2].flatMap(k => [['portao', 1, k, 0, 3, 8], ['portao', 2, k, 0, 1, 8]])],
      ['Parte alta', volta(ret(1, 0, 2, 3), 1, 0, { '1,2,0': J, '2,2,0': J, '2,1,1': J, '1,1,3': J, '1,0,2': J, '2,0,2': J })],
      ['Telhado alto', duasAguasZ(1, 0, 3, 2, 8)],
      ['Telhados do lado', [0, 1, 2].flatMap(k => [['telhado', 0, k, 1, 3, 8], ['telhado', 3, k, 1, 1, 8]]).concat([['empena', 0, 2, 1, 0, 8], ['empena', 0, -1, 1, 0, 8], ['empena', 3, 3, 1, 2, 8], ['empena', 3, 0, 1, 2, 8]])],
      ['Dentro do celeiro', [['caixote', 0, 0, 0, 0], ['barril', 0, 1, 0, 0], ['bancada', 3, 0, 0, 0], ['caixote', 3, 1, 0, 0]]],
      ['No terreiro', jardim(['horta', 5, 1], ['espantalho', 5, 2], ['poco', 4, 4], ['barril', 0, 3])],
    ] },
    { nome: 'Farol da costa', mapa: 'costa', etapas: [
      ['Fundação', [...chao([[0, 0]], 1), ...chao(ret(2, 1, 2, 2), 1), ['degrau', 0, 1, 0, 0, 1], ['degrau', 2, 3, 0, 0, 1]]],
      ['Torre listrada', torre(0, 0, [0, 1, 2], [10, 4], { 0: { '0,0,0': P }, 1: { '0,0,1': J }, 2: { '0,0,0': J } })],
      ['Casa do faroleiro', volta(ret(2, 1, 2, 2), 0, 10, { '2,2,0': P, '3,2,0': J, '3,1,1': J, '2,1,2': J })],
      ['Telhado da casa', [...duasAguas(2, 1, 2, 1, 4), ['chamine', 3, 1, 1, 2, 4]]],
      ['Varanda do alto', [['piso', 0, 0, 3, 0, 10], ['piso', 0, 1, 3, 0, 10], ['piso', 1, 0, 3, 0, 10], ['piso', 0, -1, 3, 0, 10], ['piso', -1, 0, 3, 0, 10], ['pisotri', 1, 1, 3, 0, 10], ['pisotri', 1, -1, 3, 1, 10], ['pisotri', -1, -1, 3, 2, 10], ['pisotri', -1, 1, 3, 3, 10]]],
      ['Grade do alto', [['cerca', 0, 1, 3, 0, 3], ['cerca', 1, 0, 3, 1, 3], ['cerca', 0, -1, 3, 2, 3], ['cerca', -1, 0, 3, 3, 3], ['cercadiag', 1, 1, 3, 0, 3], ['cercadiag', 1, -1, 3, 1, 3], ['cercadiag', -1, -1, 3, 2, 3], ['cercadiag', -1, 1, 3, 3, 3]]],
      ['Lanterna do farol', [['vela', 0, 0, 3, 0], ...torre(0, 0, [3], 5, { 3: { '0,0,0': J, '0,0,1': J, '0,0,2': J, '0,0,3': J } }), ['piramide', 0, 0, 4, 0, 4]]],
      ['Por dentro', [['cama', 2, 1, 0, 0], ['lareira', 3, 1, 0, 0]]],
      ['Caminho da praia', [['calcada', 0, 2, G, 0, 1], ['calcada', 0, 3, G, 0, 1], ['calcadacurva', 0, 4, G, 3, 1], ['calcada', 1, 4, G, 1, 1], ['calcadacurva', 2, 4, G, 2, 1], ...jardim(['banco', 1, 3], ['barril', 4, 2], ['caixote', 4, 1], ['bandeira', -1, 3], ['postinho', 3, 4])]],
    ] },
    { nome: 'Casa dos cogumelos', mapa: 'cogumelos', etapas: [
      ['Bases', [...chao([[0, 0], [-1, 1], [0, 1], [1, 1], [0, 2]], 9), ['fundtri', 1, 2, 0, 0, 9], ['fundtri', 1, 0, 0, 1, 9], ['fundtri', -1, 0, 0, 2, 9], ['fundtri', -1, 2, 0, 3, 9], ...chao([[3, 0], [4, 3], [-2, 4]], 9), ['fundtri', 4, 0, 0, 0, 9], ['fundtri', 4, -1, 0, 1, 9], ['fundtri', 3, -1, 0, 2, 9]]],
      ['Degraus', [['degrau', 0, 3, 0, 0, 9], ['degrau', 3, 1, 0, 0, 9], ['degrau', 3, 3, 0, 3, 9], ['degrau', -1, 4, 0, 1, 9]]],
      ['Paredes do grandão', [['porta', 0, 2, 0, 0, 9], ['janela', 1, 1, 0, 1, 9], ['parede', 0, 0, 0, 2, 9], ['janela', -1, 1, 0, 3, 9], ['paredediag', 1, 2, 0, 0, 9], ['paredediag', 1, 0, 0, 1, 9], ['paredediag', -1, 0, 0, 2, 9], ['paredediag', -1, 2, 0, 3, 9], ...pil([[0, 1], [1, 1], [0, 2], [1, 2]], 9)]],
      ['Chapéu do grandão', saia(-1, 0, 3, 3, 1, 4)],
      ['Mirante do chapéu', [['piso', 0, 1, 1, 0, 9], ...torre(0, 1, [1], 9, { 1: { '0,1,0': J, '0,1,1': J, '0,1,3': J } }), ['piramide', 0, 1, 2, 0, 4]]],
      ['Cogumelo do meio', [['porta', 3, 0, 0, 0, 9], ['janela', 3, 0, 0, 3, 9], ['paredediag', 4, 0, 0, 0, 9], ['paredediag', 4, -1, 0, 1, 9], ['paredediag', 3, -1, 0, 2, 9], ...saia(3, -1, 2, 2, 1, 4)]],
      ['Cogumelinhos', [...torre(4, 3, [0], 9, { 0: { '4,3,3': P, '4,3,0': J } }), ['piramide', 4, 3, 1, 0, 4], ...torre(-2, 4, [0], 9, { 0: { '-2,4,1': P, '-2,4,0': J } }), ['piramide', -2, 4, 1, 0, 4]]],
      ['Por dentro', [['mesa', 0, 1, 0, 0], ['cama', 3, 0, 0, 0]]],
      ['Trilha', [['calcada', 0, 4, G, 0, 9], ['calcada', 0, 5, G, 0, 9], ...jardim(['fogueira', 1, 4], ['lanternap', 2, 3], ['arbusto', 2, 1], ['arbusto', 5, 1], ['canteiro', 3, 5], ['varal', 2, 5])]],
    ] },
    { nome: 'Casa de chá', mapa: 'bambuzal', etapas: [
      ['Fundação', [...chao(ret(0, -1, 4, 4), 2), ['degrau', 1, 3, 0, 0, 2], ['degrau', 2, 3, 0, 0, 2]]],
      ['Salão', [...volta(ret(0, -1, 4, 4), 0, 2, { '1,2,0': A, '2,2,0': A, '0,2,0': J, '3,2,0': J, '3,1,1': J, '3,0,1': J, '0,0,3': J, '0,1,3': J, '1,-1,2': J, '2,-1,2': J }), ...pil([[1, 0], [3, 0], [1, 2], [3, 2]], 2)]],
      ['Saia de telhado', saia(0, -1, 4, 4, 1, 2)],
      ['Andar de cima', [...chao(ret(1, 0, 2, 2), 2, 'piso', 1), ...volta(ret(1, 0, 2, 2), 1, 2, { '1,1,0': J, '2,1,0': J, '2,0,1': J, '2,1,1': J, '1,0,3': J })]],
      ['Telhado de cima', saia(1, 0, 2, 2, 2, 2)],
      ['Mesa do chá', [['mesa', 1, 1, 0, 0], ['tapeteg', 2, 1, 0, 0], ['vela', 0, -1, 0, 0]]],
      ['Jardim de pedra', [['calcada', 1, 4, G, 0, 1], ['calcada', 2, 4, G, 0, 1], ...jardim(['lanternap', 0, 3], ['lanternap', 3, 3], ['laguinho', 4, 3], ['arvore', 4, 1], ['banco', 4, 4, 3])]],
    ] },
    { nome: 'Oficina do ferreiro', mapa: 'vulcao', etapas: [
      ['Fundação', [...chao(ret(-1, 0, 2, 3), 3), ...chao([[1, -1]], 1), ...chao(ret(3, 0, 2, 2), 1), ['degrau', 1, 1, 0, 1, 3], ['degrau', 1, 0, 0, 0, 1]]],
      ['Casa de ferro', volta(ret(-1, 0, 2, 3), 0, 3, { '0,1,1': P, '-1,2,0': J, '0,2,0': J, '0,2,1': J, '-1,1,3': J })],
      ['Telhado de ferro', [...duasAguasZ(-1, 0, 3, 1, 3), ['chamine', -1, 0, 1, 3, 3]]],
      ['Torre da fumaça', [...torre(1, -1, [0, 1, 2], 1, { 0: { '1,-1,0': P }, 1: { '1,-1,1': J }, 2: { '1,-1,0': J, '1,-1,1': J } }), ['piso', 1, -1, 3, 0, 1], ...beira([[1, -1]], 3, 1)]],
      ['Telheiro da forja', [...pil([[3, 0], [4, 0], [5, 0], [3, 2], [4, 2], [5, 2]], 3), ...saia(3, 0, 2, 2, 1, 3)]],
      ['Forja', [['fornalha', 3, 0, 0, 0], ['fornalha', 4, 0, 0, 0], ['bancada', 4, 1, 0, 1]]],
      ['Por dentro', [['cama', -1, 0, 0, 0], ['mesa', 0, 0, 0, 0], ['armario', -1, 1, 0, 1]]],
      ['Pátio', [...[[2, 0], [2, 1], [1, 2], [2, 2]].map(([i, k]) => ['patio', i, k, G, 0, 1]), ['calcada', 2, 3, G, 0, 1], ['calcada', 2, 4, G, 0, 1], ...jardim(['barril', 3, 2], ['caixote', 4, 2], ['tocha', 1, 3], ['tocha', 3, 3])]],
    ] },
    { nome: 'Casa de barro', mapa: 'canion', etapas: [
      ['Fundação', [...chao([...L5, [3, 2]], 9), ['degrau', 1, 3, 0, 0, 9], ['degrau', 3, 3, 0, 0, 9]]],
      ['Térreo', volta(L5, 0, 9, { '1,2,0': P, '0,2,0': J, '2,1,0': J, '3,0,1': J, '0,1,3': J, '1,0,2': J })],
      ['Terraço', [...chao(L5, 9, 'piso', 1), ['escada', 3, 2, 0, 0, 9]]],
      ['Quarto de cima', volta(ret(0, 0, 2, 2), 1, 9, { '1,1,1': P, '0,1,0': J, '1,1,0': J, '0,0,3': J })],
      ['Mirante', [...chao(ret(0, 0, 2, 2), 9, 'piso', 2), ['escada', 2, 0, 1, 1, 9]]],
      ['Muretas', [...beira(L5, 1, 9, ['0,0,2', '1,0,2', '0,0,3', '0,1,3', '3,1,0']), ...beira(ret(0, 0, 2, 2), 2, 9, ['1,0,1'])]],
      ['Por dentro', [['fogao', 1, 0, 0, 0], ['mesona', 1, 1, 0, 0], ['cama', 0, 0, 1, 0]]],
      ['Vasos e sombra', [['planta', 0, 2, 1, 0], ['banco', 1, 2, 1, 0], ['planta', 1, 1, 2, 0], ...jardim(['fornalha', 5, 1, 3], ['planta', 2, 2], ['poco', 4, 4]), ['calcada', 1, 4, G, 0, 9], ['calcada', 1, 5, G, 0, 9]]],
    ] },
    { nome: 'Casa do pântano', mapa: 'pantano', etapas: [
      ['Fundação', [...chao([...ret(1, 0, 2, 2), [0, 2], [1, 2], [2, 2]], 1), ['degrau', 3, 2, 0, 1, 1]]],
      ['Porão de toras', [...volta(ret(1, 0, 2, 2), 0, 8, { '1,1,0': P, '2,1,1': J, '1,0,3': J }), ...pil([[0, 2], [0, 3], [2, 3]], 8), ['escada', 2, 2, 0, 1, 8]]],
      ['Andar que passa da base', [...chao(L5, 8, 'piso', 1), ...volta(L5, 1, 6, { '1,2,1': P, '0,2,0': J, '1,2,0': J, '3,1,0': J, '3,0,1': J, '0,1,3': J, '1,0,2': J })]],
      ['Telhado torto', [['telhado', 1, 0, 2, 2, 6], ['telhado', 2, 0, 2, 2, 6], ['canto', 3, 0, 2, 1, 6], ['canto', 0, 0, 2, 2, 6], ['canto', 3, 1, 2, 0, 6], ['telhado', 2, 1, 2, 0, 6], ['vale', 1, 1, 2, 0, 6], ['telhado', 0, 1, 2, 3, 6], ['telhado', 0, 2, 2, 3, 6], ['telhado', 1, 2, 2, 1, 6], ['empena', 0, 2, 2, 0, 6], ['empena', 1, 3, 2, 2, 6], ['chamine', 2, 0, 2, 2, 6]]],
      ['Por dentro', [['estante', 1, 0, 1, 0], ['fogao', 2, 0, 1, 0], ['cama', 0, 0, 1, 0], ['vela', 0, 2, 1, 0], ['barril', 0, 2, 0, 0], ['bau', 1, 0, 0, 0]]],
      ['Banheiro lá fora', [...chao([[5, 0]], 8), ['degrau', 5, 1, 0, 0, 8], ...torre(5, 0, [0], 8, { 0: { '5,0,0': P } }), ['privada', 5, 0, 0, 0], ['piramide', 5, 0, 1, 0, 6]]],
      ['Quintal esquisito', [...jardim(['fogueira', 3, 4], ['espantalho', 0, 4], ['laguinho', 5, 3], ['lanternap', 4, 3], ['tocha', 2, 4], ['horta', -1, 4]), ['calcada', 4, 2, G, 1, 1], ['calcada', 5, 2, G, 1, 1]]],
    ] },
    { nome: 'Refúgio da montanha', mapa: 'alpes', etapas: [
      ['Fundação', [...chao([...CLAUSTRO, [1, 2], [2, 2]], 1), ['degrau', 1, 3, 0, 0, 1], ['degrau', 2, 3, 0, 0, 1]]],
      ['Alas de pedra', [...volta(CLAUSTRO, 0, 1, { '0,1,0': J, '3,1,0': J, '1,-1,0': P, '2,-1,0': J, '0,0,1': A, '0,1,1': A, '3,0,3': A, '3,1,3': A, '3,0,1': J, '0,0,3': J }), ['portao', 1, 2, 0, 0, 1], ['portao', 2, 2, 0, 0, 1]]],
      ['Muro alto', volta(CLAUSTRO, 1, 8, { '3,-1,1': J, '3,0,1': J, '3,1,1': J, '0,0,3': J, '1,-1,2': J, '2,-1,2': J, '0,1,0': '-', '3,1,0': '-', '1,-1,0': '-', '2,-1,0': '-', '0,0,1': '-', '0,1,1': '-', '3,0,3': '-', '3,1,3': '-' }).filter(p => p[0] !== '-')],
      ['Telhado para o pátio', [['telhado', 1, -1, 1, 0, 8], ['telhado', 2, -1, 1, 0, 8], ['telhado', 0, 0, 1, 1, 8], ['telhado', 0, 1, 1, 1, 8], ['telhado', 3, 0, 1, 3, 8], ['telhado', 3, 1, 1, 3, 8], ['vale', 0, -1, 1, 0, 8], ['vale', 3, -1, 1, 3, 8], ['empena', 0, 2, 1, 2, 8], ['empena', 3, 1, 1, 0, 8]]],
      ['Torre do sino', [...chao([[-1, -2]], 1), ...torre(-1, -2, [0, 1, 2], [1, 1, 8], { 0: { '-1,-2,0': P }, 2: { '-1,-2,0': A, '-1,-2,1': A, '-1,-2,2': A, '-1,-2,3': A } }), ['piramide', -1, -2, 3, 0, 8]]],
      ['Pátio de dentro', jardim(['fonte', 1, 0], ['canteiro', 2, 0], ['arbusto', 1, 1], ['banco', 2, 1, 3])],
      ['Por dentro', [['lareira', 1, -1, 0, 0], ['poltrona', 2, -1, 0, 0], ['beliche', 0, 0, 0, 1], ['cama', 0, 1, 0, 1], ['mesona', 3, 0, 0, 1]]],
      ['Chegada', [...jardim(['pinheiro', 5, 0], ['pinheiro', -1, 3], ['lanternap', 0, 3], ['lanternap', 3, 3], ['poco', 4, 3]), ['calcada', 1, 4, G, 0, 1], ['calcada', 2, 4, G, 0, 1]]],
    ] },
    { nome: 'Estação do trem', mapa: 'outono', etapas: [
      ['Fundação e plataforma', [...chao(ret(-1, -1, 4, 2), 1), ...chao(ret(3, -1, 2, 2), 1), ...chao(ret(-1, 1, 6, 1), 1), ['degrau', 0, 2, 0, 0, 1], ['degrau', 4, 2, 0, 0, 1]]],
      ['Estação', volta([...ret(-1, -1, 4, 2), [0, 1], [1, 1]], 0, 4, { '0,1,0': P, '1,1,0': J, '-1,0,0': J, '2,0,0': J, '2,0,1': P, '2,-1,1': J, '-1,0,3': J, '-1,-1,3': J, '0,-1,2': J, '1,-1,2': J })],
      ['Telhado da estação', [...[-1, 0, 1, 2].map(i => ['telhado', i, -1, 1, 2, 4]), ['telhado', -1, 0, 1, 0, 4], ['telhado', 2, 0, 1, 0, 4], ['vale', 0, 0, 1, 3, 4], ['vale', 1, 0, 1, 0, 4], ['telhado', 0, 1, 1, 3, 4], ['telhado', 1, 1, 1, 1, 4], ['empena', 0, 1, 1, 0, 4], ['empena', 1, 2, 1, 2, 4], ['empena', -2, 0, 1, 1, 4], ['empena', -1, -1, 1, 3, 4], ['chamine', 2, -1, 1, 2, 4]]],
      ['Cobertura de vidro', [...pil([[4, -1], [4, 1], [5, -1], [5, 1]], 3), ['portao', 4, -1, 0, 1, 3], ['portao', 4, 0, 0, 1, 3], ...[3, 4].flatMap(i => [['telhado', i, -1, 1, 2, 5], ['telhado', i, 0, 1, 0, 5]]), ['empena', 4, 0, 1, 1, 5], ['empena', 5, -1, 1, 3, 5]]],
      ['Trilho', [-2, -1, 0, 1, 2, 3, 4, 5].map(i => ['calcada', i, 3, G, 1, 3])],
      ['Dentro da estação', [['balcao', 0, 0, 0, 0], ['banco', 2, 0, 0, 2]]],
      ['Plataforma', [['relogio', 2, 1, 0, 0], ['banco', 3, 0, 0, 0], ['banco', 4, 0, 0, 0], ['caixote', -1, 1, 0, 0], ['barril', 4, 1, 0, 0]]],
      ['Do outro lado', jardim(['arvore', -1, 5], ['placa', 1, 4], ['canteiro', 2, 4], ['postinho', 3, 4], ['arvore', 5, 5])],
    ] },
    { nome: 'Templo das nuvens', mapa: 'nuvens', etapas: [
      ['Fundação', [...chao(ret(0, -1, 4, 4), 10), ['degrau', 1, 3, 0, 0, 10], ['degrau', 2, 3, 0, 0, 10]]],
      ['Salão', volta(ret(1, -1, 2, 3), 0, 10, { '1,1,0': A, '2,1,0': A, '2,0,1': J, '1,0,3': J })],
      ['Colunas', pil([[0, -1], [0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [4, 1], [4, 0], [4, -1]], 10)],
      ['Cobertura das colunas', chao([[0, -1], [0, 0], [0, 1], [3, -1], [3, 0], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2]], 10, 'piso', 1)],
      ['Parte alta', volta(ret(1, -1, 2, 3), 1, 10, { '1,1,0': J, '2,1,0': J, '2,0,1': J, '2,1,1': J, '1,0,3': J, '1,1,3': J })],
      ['Telhado', duasAguasZ(1, -1, 3, 2, 11)],
      ['Fogo do templo', [['tocha', 0, 2, 1, 0], ['tocha', 3, 2, 1, 0], ['fogueira', 1, 0, 0, 0], ['planta', 0, 2, 0, 0], ['planta', 3, 2, 0, 0]]],
      ['Jardim suspenso', [['patio', 1, 4, G, 0, 10], ['patio', 2, 4, G, 0, 10], ['calcada', 1, 5, G, 0, 10], ['calcada', 2, 5, G, 0, 10], ...jardim(['fonte', 4, 4], ['arbusto', 0, 4], ['arbusto', 3, 4], ['banco', 5, 3, 3])]],
    ] },
    { nome: 'Sobrado de azulejo', mapa: 'baia', etapas: [
      ['Fundação', [...chao([...ret(0, 0, 4, 2), [1, 2], [2, 2], [4, 0], [4, 1]], 10), ['degrau', 1, 3, 0, 0, 10], ['degrau', 2, 3, 0, 0, 10]]],
      ['Térreo', [...volta(ret(0, 0, 4, 2), 0, 11, { '1,1,0': P, '2,1,0': P, '0,1,0': J, '3,1,0': J, '0,0,3': J, '1,0,2': J, '3,1,1': A }), ...volta([[4, 0], [4, 1]], 0, 11, { '4,1,0': J, '4,1,1': J, '4,0,3': '-', '4,1,3': '-' }).filter(p => p[0] !== '-')]],
      ['Andar de cima', [...chao(ret(0, 0, 4, 2), 0, 'piso', 1), ...volta(ret(0, 0, 4, 2), 1, 11, { '1,1,0': P, '2,1,0': P, '0,1,0': J, '3,1,0': J, '3,1,1': P, '0,0,3': J, '0,1,3': J, '2,0,2': J })]],
      ['Sacada e terraço', [...pil([[1, 3], [2, 3], [3, 3]], 10), ...chao([[1, 2], [2, 2], [4, 0], [4, 1]], 10, 'piso', 1), ...beira([[1, 2], [2, 2]], 1, 3, ['1,2,2', '2,2,2']), ...beira([[4, 0], [4, 1]], 1, 3, ['4,0,3', '4,1,3'])]],
      ['Telhado', saia(0, 0, 4, 2, 2, 3)],
      ['Por dentro', [['piano', 0, 0, 0, 0], ['mesona', 3, 0, 0, 0], ['cama', 0, 0, 1, 0]]],
      ['Largo da frente', [...ret(0, 4, 4, 1).map(([i, k]) => ['patio', i, k, G, 0, 11]), ['planta', 4, 0, 1, 0], ...jardim(['fonte', 4, 4], ['postinho', 0, 3], ['postinho', 3, 3], ['banco', 5, 3, 3])]],
    ] },
    { nome: 'Observatório das estrelas', mapa: 'salar', etapas: [
      ['Fundação', [...chao(ret(0, -1, 4, 4).filter(c => !QUINA.includes(c.join())), 10), ['fundtri', 3, 2, 0, 0, 10], ['fundtri', 3, -1, 0, 1, 10], ['fundtri', 0, -1, 0, 2, 10], ['fundtri', 0, 2, 0, 3, 10], ...chao([[4, 1]], 10), ['degrau', 5, 1, 0, 1, 10], ['degrau', 1, 3, 0, 0, 10], ['degrau', 2, 3, 0, 0, 10]]],
      ['Salão redondo', [...volta(ret(0, -1, 4, 4), 0, 10, { '1,2,0': P, '2,2,0': P, '3,0,1': J, '0,0,3': J, '0,1,3': J, '1,-1,2': J, '2,-1,2': J }).filter(p => !QUINA.includes(p.slice(1, 3).join())), ['paredediag', 3, 2, 0, 0, 11], ['paredediag', 3, -1, 0, 1, 11], ['paredediag', 0, -1, 0, 2, 11], ['paredediag', 0, 2, 0, 3, 11]]],
      ['Terraço', [...chao(ret(0, -1, 4, 4).filter(c => !QUINA.includes(c.join())), 10, 'piso', 1), ['pisotri', 3, 2, 1, 0, 10], ['pisotri', 3, -1, 1, 1, 10], ['pisotri', 0, -1, 1, 2, 10], ['pisotri', 0, 2, 1, 3, 10], ['escada', 4, 1, 0, 1, 10]]],
      ['Grade', [...beira(ret(0, -1, 4, 4), 1, 3, ['3,1,1']).filter(p => !QUINA.includes(p.slice(1, 3).join())), ['cercadiag', 3, 2, 1, 0, 3], ['cercadiag', 3, -1, 1, 1, 3], ['cercadiag', 0, -1, 1, 2, 3], ['cercadiag', 0, 2, 1, 3, 3]]],
      ['Torre', volta(ret(1, 0, 2, 2), 1, 11, { '1,1,0': J, '2,1,0': J, '2,1,1': P, '1,0,3': J })],
      ['Cúpula de vidro', [...volta(ret(1, 0, 2, 2), 2, 5, { '1,1,0': J, '2,1,0': J, '2,0,1': J, '2,1,1': J }), ...saia(1, 0, 2, 2, 3, 5)]],
      ['Sala de estudo', [['estante', 1, 0, 0, 0], ['mesona', 2, 0, 0, 0], ['tapeteg', 1, 1, 0, 0], ['luminaria', 1, 0, 1, 0]]],
      ['Caminho de luz', [...[[1, 4], [2, 4], [1, 5], [2, 5]].map(([i, k]) => ['patio', i, k, G, 0, 10]), ...jardim(['lanternap', 0, 3], ['lanternap', 3, 3], ['lanternap', 0, 5], ['lanternap', 3, 5], ['banco', 4, 3], ['fonte', 5, 4])]],
    ] },
    { nome: 'Vila do atol', mapa: 'atol', etapas: [
      ['Bases', [...chao([...ret(-1, -1, 2, 2), ...ret(3, -1, 2, 2), [1, 1], [3, 1], [4, 1], ...ret(-2, 3, 2, 2)], 7), ['degrau', 1, 2, 0, 0, 7], ['degrau', 0, 4, 0, 1, 7]]],
      ['Estacas', pil([[-1, -1], [1, -1], [-1, 1], [1, 1], [3, -1], [5, -1], [3, 2], [5, 2]], 8)],
      ['Pisos e ponte', [...chao([...ret(-1, -1, 2, 2), [1, 0], [2, 0], ...ret(3, -1, 2, 3)], 7, 'piso', 1), ['escada', 1, 1, 0, 0, 7]]],
      ['Cabana da esquerda', [...volta(ret(-1, -1, 2, 2), 1, 7, { '0,0,1': P, '-1,0,0': J, '0,0,0': J, '-1,-1,3': J, '0,-1,2': J }), ...saia(-1, -1, 2, 2, 2, 7)]],
      ['Cabana da direita', [...volta(ret(3, -1, 2, 2), 1, 7, { '3,0,3': P, '3,0,0': P, '4,0,0': J, '4,0,1': J, '4,-1,1': J, '3,-1,2': J }), ...saia(3, -1, 2, 2, 2, 7)]],
      ['Cordas e corrimão', [['cerca', 1, 0, 1, 2, 8], ['cerca', 2, 0, 1, 2, 8], ['cerca', 2, 0, 1, 0, 8], ...beira([[3, 1], [4, 1]], 1, 8, ['3,1,2', '4,1,2'])]],
      ['Cozinha no chão', [...volta(ret(-2, 3, 2, 2), 0, 7, { '-1,4,1': P, '-1,3,1': J, '-2,4,0': J, '-1,4,0': J, '-2,3,3': J }), ...saia(-2, 3, 2, 2, 1, 7)]],
      ['Por dentro', [['cama', -1, -1, 1, 0], ['bau', 0, -1, 1, 0], ['cama', 4, -1, 1, 0], ['fogao', -2, 3, 0, 0], ['pia', -1, 3, 0, 0], ['barril', 0, 0, 0, 0]]],
      ['Beira do mar', [['calcada', 1, 3, G, 0, 7], ['calcada', 1, 4, G, 0, 7], ...jardim(['fogueira', 3, 4], ['banco', 3, 3], ['banco', 4, 4, 3], ['tocha', 2, 2], ['tocha', 5, 3], ['laguinho', 5, 5], ['varal', 2, 5])]],
    ] },
    { nome: 'Palácio de inverno', mapa: 'aurora', etapas: [
      ['Fundação', [...chao([...ret(-1, 0, 6, 2), [1, 2], [2, 2]], 10), ['degrau', 1, 3, 0, 0, 10], ['degrau', 2, 3, 0, 0, 10]]],
      ['Térreo', volta(ret(-1, 0, 6, 2), 0, 10, { '1,1,0': A, '2,1,0': A, '-1,1,0': J, '0,1,0': J, '3,1,0': J, '4,1,0': J, '4,0,1': J, '4,1,1': J, '-1,0,3': J, '-1,1,3': J, '0,0,2': J, '3,0,2': J })],
      ['Segundo andar', volta(ret(-1, 0, 6, 2), 1, 11, { '1,1,0': P, '2,1,0': P, '-1,1,0': J, '0,1,0': J, '3,1,0': J, '4,1,0': J, '4,0,1': J, '4,1,1': J, '-1,0,3': J, '-1,1,3': J, '1,0,2': J, '2,0,2': J })],
      ['Sacada', [...pil([[1, 3], [2, 3], [3, 3]], 10), ...chao([[1, 2], [2, 2], ...ret(1, 0, 2, 2)], 10, 'piso', 1), ...beira([[1, 2], [2, 2]], 1, 10, ['1,2,2', '2,2,2'])]],
      ['Terraços', [...chao(ret(-1, 0, 6, 2), 10, 'piso', 2), ...beira(ret(-1, 0, 6, 2), 2, 10, ['1,1,0', '2,1,0', '1,0,2', '2,0,2', '-1,0,2', '-1,0,3', '4,0,2', '4,0,1'])]],
      ['Torre do meio', [...volta(ret(1, 0, 2, 2), 2, 10, { '1,1,0': J, '2,1,0': J, '2,1,1': P, '1,1,3': P, '1,0,2': J }), ...saia(1, 0, 2, 2, 3, 11)]],
      ['Jardins de cristal', [...torre(-1, 0, [2], 5, { 2: { '-1,0,0': A } }), ['piramide', -1, 0, 3, 0, 5], ...torre(4, 0, [2], 5, { 2: { '4,0,0': A } }), ['piramide', 4, 0, 3, 0, 5], ['planta', -1, 0, 2, 0], ['planta', 4, 0, 2, 0]]],
      ['Salões', [['piano', 0, 0, 0, 0], ['lareira', 3, 0, 0, 0], ['tapeteg', 1, 1, 0, 0]]],
      ['Praça gelada', [...ret(1, 4, 2, 2).map(([i, k]) => ['patio', i, k, G, 0, 10]), ...jardim(['fonte', 4, 4], ['lanternap', 0, 3], ['lanternap', 3, 3], ['pinheiro', -1, 3], ['pinheiro', 5, 3], ['banco', 0, 5, 1])]],
    ] },
    { nome: 'Castelinho', mapa: 'brumas', etapas: [
      ['Fundação', [...chao([...ret(-1, -1, 6, 1), ...ret(-1, 0, 1, 3), ...ret(4, 0, 1, 3), ...ret(-1, 3, 6, 1), ...ret(1, 0, 2, 2)], 1), ['degrau', 1, 2, 0, 0, 1]]],
      ['Muralha', [...[0, 1, 2, 3].map(i => [i === 1 || i === 2 ? 'portao' : 'parede', i, 3, 0, 0, 1]), ...[0, 1, 2, 3].map(i => ['parede', i, -1, 0, 2, 1]), ...[0, 1, 2].flatMap(k => [['parede', -1, k, 0, 3, 1], ['parede', 4, k, 0, 1, 1]])]],
      ['Torres da frente', [...torre(-1, 3, [0, 1], 1, { 0: { '-1,3,1': P }, 1: { '-1,3,0': J, '-1,3,3': J, '-1,3,1': P } }), ...torre(4, 3, [0, 1], 1, { 0: { '4,3,3': P }, 1: { '4,3,0': J, '4,3,1': J, '4,3,3': P } }), ...chao([[-1, 3], [4, 3]], 1, 'piso', 2), ...beira([[-1, 3]], 2, 1), ...beira([[4, 3]], 2, 1)]],
      ['Torres de trás', [...torre(-1, -1, [0, 1, 2], 1, { 0: { '-1,-1,1': P }, 1: { '-1,-1,0': J }, 2: { '-1,-1,0': J, '-1,-1,1': J } }), ...torre(4, -1, [0, 1, 2], 1, { 0: { '4,-1,3': P }, 1: { '4,-1,1': J }, 2: { '4,-1,0': J, '4,-1,1': J, '4,-1,3': J } }), ['piramide', -1, -1, 3, 0, 1], ['piramide', 4, -1, 3, 0, 1]]],
      ['Passarela', [...chao(ret(0, 3, 4, 1), 1, 'piso', 1), ...[0, 1, 2, 3].map(i => ['cerca', i, 3, 1, 0, 1])]],
      ['Casa do rei', [...volta(ret(1, 0, 2, 2), 0, 6, { '1,1,0': P, '2,1,0': J, '2,1,1': J, '1,0,3': J }), ...volta(ret(1, 0, 2, 2), 1, 6, { '1,1,0': J, '2,1,0': J, '2,0,1': J, '2,1,1': J, '1,1,3': J }), ...saia(1, 0, 2, 2, 2, 6)]],
      ['Salão do trono', [['poltrona', 1, 0, 0, 0], ['tapete', 1, 1, 0, 0]]],
      ['Chegada', [['calcada', 1, 4, G, 0, 1], ['calcada', 2, 4, G, 0, 1], ...jardim(['tocha', 0, 4], ['tocha', 3, 4], ['bandeira', -1, 4], ['bandeira', 4, 4])]],
    ] },
  ];
  FASES.forEach((f, n) => { f.mapa = f.mapa ? Pecas.MAPAS.find(m => m.id === f.mapa) : Pecas.MAPAS[n]; f.etapas = f.etapas.map(([nome, ps]) => ({ nome, pecas: ps.map(([t, i, k, l, r, m = 0]) => ({ t, i, k, l, r, m })) })); });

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
