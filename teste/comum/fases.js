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
  // telhado da planta em L (ret 4x2 mais dois quadrados na frente, à esquerda)
  const telhadoL = (l, m) => [['telhado', 1, 0, l, 2, m], ['telhado', 2, 0, l, 2, m], ['canto', 3, 0, l, 1, m], ['canto', 0, 0, l, 2, m], ['canto', 3, 1, l, 0, m], ['telhado', 2, 1, l, 0, m], ['vale', 1, 1, l, 0, m], ['telhado', 0, 1, l, 3, m], ['telhado', 0, 2, l, 3, m], ['telhado', 1, 2, l, 1, m], ['empena', 0, 2, l, 0, m], ['empena', 1, 3, l, 2, m]];
  // cerca na beirada; "livre" são os lados sem cerca
  const beira = (cs, l, m, livre = []) => volta(cs, l, m, Object.fromEntries(livre.map(c => [c, '-']))).filter(p => p[0] !== '-').map(p => ['cerca', ...p.slice(1)]);
  const torre = (i, k, niveis, m, troca = {}) => niveis.flatMap(l => volta([[i, k]], l, Array.isArray(m) ? m[l % m.length] : m, troca[l]));
  const pil = (ps, m, l = 0) => ps.map(([i, k]) => ['pilar', i, k, l, 0, m]);
  const jardim = (...ps) => ps.map(([t, i, k, r = 0]) => [t, i, k, G, r]);
  const J = 'janela', P = 'porta', A = 'portao', G = -1; // G = na grama

  const L5 = [...ret(0, 0, 4, 2), [0, 2], [1, 2]];
  const CRUZ = [...ret(1, 0, 2, 4), [0, 1], [0, 2], [3, 1], [3, 2]];
  const deLado = p => [p[0], p[1], p[2], p[3], 1, p[5]];
  const ameia = p => ['ameia', ...p.slice(1)];
  const ANEL = ret(0, -1, 4, 4).filter(([i, k]) => i < 1 || i > 2 || k < 0 || k > 1);
  const QUINA = ['0,-1', '3,-1', '0,2', '3,2']; // cantos cortados do salão redondo
  const FASES = [
    { nome: 'A primeira casinha', etapas: [
      ['Fundação', [...chao(ret(1, 1, 2, 2), 0), ['degrau', 1, 3, 0, 0, 0]]],
      ['Paredes', volta(ret(1, 1, 2, 2), 0, 0, { '1,2,0': P, '2,2,0': J, '1,1,3': J, '2,1,1': J })],
      ['Por dentro', [['cama', 2, 1, 0, 0], ['mesa', 1, 1, 0, 0], ['tapete', 2, 2, 0, 0]]],
      ['Telhado', duasAguas(1, 1, 2, 1, 0)],
    ] },
    { nome: 'Casa de praia', etapas: [
      ['Fundação', [...chao(ret(0, 0, 3, 3), 0), ['degrau', 1, 3, 0, 0, 0]]],
      ['Móveis primeiro', [['cama', 0, 0, 0, 0], ['fogao', 2, 0, 0, 0], ['tapete', 1, 0, 0, 0]]],
      ['Paredes', volta(ret(0, 0, 3, 2), 0, 0, { '1,1,0': P, '0,1,0': J, '2,1,0': J, '0,0,2': J, '2,0,2': J, '0,1,3': J, '2,1,1': J })],
      ['Telhado', duasAguas(0, 0, 3, 1, 0)],
      ['Varanda', [['cerca', 0, 2, 0, 3, 0], ['cerca', 0, 2, 0, 0, 0], ['cerca', 2, 2, 0, 0, 0], ['cerca', 2, 2, 0, 1, 0]]],
      ['Calçada', [['calcada', 1, 4, G, 0, 0], ['calcadacurva', 1, 5, G, 3, 0], ['calcada', 2, 5, G, 1, 0], ['calcada', 3, 5, G, 1, 0]]],
    ] },
    { nome: 'Chalé de pedra', etapas: [
      ['Fundação', [...chao(ret(0, 0, 4, 2), 1), ['degrau', 2, 2, 0, 0, 1]]],
      ['Paredes', volta(ret(0, 0, 4, 2), 0, 1, { '2,1,0': P, '0,1,0': J, '1,1,0': J, '3,1,0': J, '1,0,2': J, '3,0,1': J, '0,1,3': J })],
      ['Por dentro', [['lareira', 1, 0, 0, 0], ['cama', 0, 0, 0, 0], ['poltrona', 2, 0, 0, 0], ['tapete', 1, 1, 0, 0]]],
      ['Telhado', [['canto', 0, 0, 1, 2, 1], ['telhado', 1, 0, 1, 2, 1], ['telhado', 2, 0, 1, 2, 1], ['canto', 3, 0, 1, 1, 1], ['canto', 0, 1, 1, 3, 1], ['telhado', 1, 1, 1, 0, 1], ['telhado', 2, 1, 1, 0, 1], ['canto', 3, 1, 1, 0, 1], ['chamine', 1, 0, 1, 2, 1]]],
      ['Calçada', [['calcada', 2, 3, G, 0, 1], ['patio', 2, 4, G, 0, 1], ['calcada', 1, 4, G, 1, 1], ['calcada', 3, 4, G, 1, 1]]],
      ['Luzes', [['postinho', 1, 3, G, 0], ['postinho', 3, 3, G, 0], ['fogueira', 2, 5, G, 0]]],
    ] },
    { nome: 'Sobrado do deserto', etapas: [
      ['Fundação', [...chao([...ret(1, 1, 2, 2), [3, 1], [3, 2]], 3), ['degrau', 1, 3, 0, 0, 3], ['degrau', 3, 3, 0, 0, 3]]],
      ['Térreo', volta(ret(1, 1, 2, 2), 0, 3, { '1,2,0': P, '2,2,0': J, '1,1,3': J, '2,1,2': J })],
      ['Cozinha', [['fogao', 1, 1, 0, 0], ['mesa', 2, 1, 0, 0], ['tapete', 2, 2, 0, 0]]],
      ['Segundo andar', [...chao(ret(1, 1, 2, 2), 3, 'piso', 1), ...volta(ret(1, 1, 2, 2), 1, 3, { '2,1,1': P, '1,2,0': J, '2,2,0': J, '1,1,3': J, '1,2,3': J, '1,1,2': J })]],
      ['Quarto de cima', [['cama', 1, 1, 1, 0], ['bau', 1, 2, 1, 1], ['tapete', 2, 2, 1, 0]]],
      ['Escada e sacada', [['pilar', 4, 1, 0, 0, 3], ['pilar', 4, 2, 0, 0, 3], ['piso', 3, 1, 1, 0, 3], ['escada', 3, 2, 0, 0, 3], ['cerca', 3, 1, 1, 1, 3], ['cerca', 3, 1, 1, 2, 3]]],
      ['Telhado', duasAguas(1, 1, 2, 2, 3)],
      ['Calçada', [['calcada', 1, 4, G, 0, 3], ['calcadacurva', 1, 5, G, 3, 3], ['calcada', 2, 5, G, 1, 3], ['calcadacurva', 3, 5, G, 0, 3], ['calcada', 3, 4, G, 0, 3]]],
      ['Quintal', [['poco', 5, 3, G, 0], ['barril', 4, 2, G, 0], ['caixote', 4, 1, G, 0], ['tocha', 2, 4, G, 0], ['placa', 0, 4, G, 0], ['horta', -1, 1, G, 0]]],
    ] },
    { nome: 'Casa das cerejeiras', etapas: [
      ['Fundação', [...chao(L5, 2), ...chao([[4, 4]], 2), ['degrau', 2, 2, 0, 0, 2], ['degrau', 3, 4, 0, 3, 2]]],
      ['Paredes', volta(L5, 0, 2, { '2,1,0': P, '3,1,0': J, '0,2,0': J, '1,2,0': J, '0,1,3': J, '3,0,1': J, '1,0,2': J, '3,1,1': 'portao' })],
      ['Por dentro', [['cama', 0, 0, 0, 0], ['estante', 1, 0, 0, 0], ['mesa', 2, 0, 0, 0], ['tapeteg', 1, 1, 0, 0], ['vela', 0, 2, 0, 0]]],
      ['Telhado', [['telhado', 1, 0, 1, 2, 2], ['telhado', 2, 0, 1, 2, 2], ['canto', 3, 0, 1, 1, 2], ['canto', 0, 0, 1, 2, 2], ['canto', 3, 1, 1, 0, 2], ['telhado', 2, 1, 1, 0, 2], ['vale', 1, 1, 1, 0, 2], ['telhado', 0, 1, 1, 3, 2], ['telhado', 0, 2, 1, 3, 2], ['telhado', 1, 2, 1, 1, 2], ['empena', 0, 2, 1, 0, 2], ['empena', 1, 3, 1, 2, 2]]],
      ['Torre', [...volta([[4, 4]], 0, 2, { '4,4,3': P }), ['piso', 4, 4, 1, 0, 2], ...volta([[4, 4]], 1, 2, { '4,4,0': J, '4,4,1': J, '4,4,2': J, '4,4,3': J }), ['piramide', 4, 4, 2, 0, 2]]],
      ['Varanda', [['fundtri', 4, 1, 0, 0, 2], ['cercadiag', 4, 1, 0, 0, 2]]],
      ['Calçada', [['calcada', 2, 3, G, 0, 2], ['calcadacurva', 2, 4, G, 3, 2]]],
      ['Jardim', [['fonte', 3, 3, G, 0], ['lanternap', 1, 3, G, 0], ['lanternap', 3, 5, G, 0], ['arvore', 1, 5, G, 0], ['canteiro', 1, 4, G, 0], ['varal', 5, 3, G, 0]]],
    ] },
    { nome: 'Casarão da fazenda', lugar: 'Minas Gerais, Brasil', curiosidade: 'O alicerce de pedra deixava o casarão nivelado no terreno inclinado, e as paredes podiam ser de pau a pique: barro sobre uma trama de madeira.', mapa: 'cafezal', paleta: 'turquesa', etapas: [
      ['Alicerce de pedra', [...chao(L5, 1), ['degrau', 2, 2, 0, 0, 1]]],
      ['Móveis no alicerce', [['fogao', 1, 0, 0, 0], ['mesona', 3, 0, 0, 0], ['cama', 0, 0, 0, 0], ['tapete', 0, 2, 0, 0], ['banco', 3, 1, 0, 0]]],
      ['Paredes', volta([...ret(0, 0, 4, 1), [0, 1], [1, 1], [0, 2], [1, 2]], 0, 0, { '0,2,0': J, '1,2,0': J, '2,0,0': P, '3,0,0': J, '1,1,1': P, '0,1,3': J, '3,0,1': J, '1,0,2': J, '3,0,2': J })],
      ['Varanda', [...pil([[3, 2], [4, 2]], 0), ['cerca', 3, 1, 0, 0, 0], ['cerca', 3, 1, 0, 1, 0]]],
      ['Telhado de barro', [...telhadoL(1, 9), ['chamine', 1, 0, 1, 2, 9]]],
      ['Terreiro', [['calcada', 2, 3, G, 0, 1], ['calcadacurva', 2, 4, G, 3, 1], ['calcada', 3, 4, G, 1, 1], ['calcada', 4, 4, G, 1, 1], ...jardim(['poco', 3, 3], ['horta', 5, 1], ['horta', 5, 2], ['barril', 4, 2], ['caixote', 4, 1], ['arvore', -2, 3], ['canteiro', 1, 3], ['fornalha', 5, 3])]],
    ] },
    { nome: 'Farol e casa do faroleiro', lugar: 'Nova Escócia, Canadá', curiosidade: 'O farol de Peggys Cove é uma torre branca de oito lados, com a lanterna vermelha no alto.', mapa: 'costa', paleta: 'azul-linho', etapas: [
      ['Fundação', [...chao([[0, 0]], 1), ...chao(ret(2, 1, 2, 2), 1), ['degrau', 0, 1, 0, 0, 1], ['degrau', 2, 3, 0, 0, 1]]],
      ['Torre branca', [['torreporta', 0, 0, 0, 0, 10], ['torre', 0, 0, 1, 0, 10], ['torre', 0, 0, 2, 0, 10]]],
      ['Varanda do alto', [['piso', 0, 0, 3, 0, 10], ['piso', 0, 1, 3, 0, 10], ['piso', 1, 0, 3, 0, 10], ['piso', 0, -1, 3, 0, 10], ['piso', -1, 0, 3, 0, 10], ['pisotri', 1, 1, 3, 0, 10], ['pisotri', 1, -1, 3, 1, 10], ['pisotri', -1, -1, 3, 2, 10], ['pisotri', -1, 1, 3, 3, 10]]],
      ['Grade do alto', [['cerca', 0, 1, 3, 0, 3], ['cerca', 1, 0, 3, 1, 3], ['cerca', 0, -1, 3, 2, 3], ['cerca', -1, 0, 3, 3, 3], ['cercadiag', 1, 1, 3, 0, 3], ['cercadiag', 1, -1, 3, 1, 3], ['cercadiag', -1, -1, 3, 2, 3], ['cercadiag', -1, 1, 3, 3, 3]]],
      ['Luz do farol', [['torre', 0, 0, 3, 0, 10], ['farol', 0, 0, 4, 0, 9]]],
      ['Casa do faroleiro', [...volta(ret(2, 1, 2, 2), 0, 0, { '2,2,0': P, '3,2,0': J, '3,1,1': J, '2,1,2': J })]],
      ['Por dentro', [['cama', 2, 1, 0, 0], ['lareira', 3, 1, 0, 0]]],
      ['Telhado da casa', [...duasAguas(2, 1, 2, 1, 1), ['chamine', 3, 1, 1, 2, 1]]],
      ['Caminho do cais', [['calcada', 0, 2, G, 0, 1], ['calcada', 0, 3, G, 0, 1], ['ponte', 0, 4, G, 0, 0], ['ponte', 0, 5, G, 0, 0], ...jardim(['barco', 1, 5], ['boia', 4, 4], ['boia', -2, 5], ['banco', 1, 3], ['barril', 4, 2], ['bandeira', -1, 3], ['postinho', 3, 3])]],
    ] },
    { nome: 'Palafita ribeirinha', lugar: 'Amazonas, Brasil', curiosidade: 'As casas ficam sobre estacas porque o rio sobe e desce vários metros ao longo do ano.', mapa: 'amazonia', paleta: 'hortela', etapas: [
      ['Estacas na água', [...chao([...ret(0, 1, 3, 3), [3, 1], [3, 2], [5, 3]], 0, 'palafita'), ['ponte', 1, 0, G, 0, 0], ['ponte', 4, 2, G, 1, 0], ['ponte', 5, 2, G, 0, 0]]],
      ['Paredes', volta(ret(0, 1, 3, 2), 0, 0, { '1,2,0': P, '0,2,0': J, '2,2,0': J, '1,1,2': P, '2,1,1': J, '2,2,1': P, '0,1,3': J })],
      ['Casa de farinha', [...pil([[5, 3], [6, 3], [5, 4], [6, 4]], 0), ['fornalha', 5, 3, 0, 0]]],
      ['Por dentro', [['cama', 0, 1, 0, 0], ['fogao', 2, 1, 0, 0], ['mesa', 0, 2, 0, 0], ['banco', 0, 3, 0, 0], ['planta', 2, 3, 0, 0], ['barril', 3, 1, 0, 0]]],
      ['Telhado de palha', [...duasAguas(0, 1, 3, 1, 7), ['piramide', 5, 3, 1, 0, 7]]],
      ['Varanda', beira([...ret(0, 3, 3, 1), [3, 1], [3, 2]], 0, 0, ['0,3,2', '1,3,2', '2,3,2', '1,3,0', '3,1,3', '3,2,3', '3,2,1'])],
      ['No rio', jardim(['canoa', 1, 4], ['canoa', 4, 4], ['barco', -1, 3], ['nenufar', -2, 1], ['nenufar', 3, 5], ['nenufar', -1, 5], ['nenufar', 5, 0])],
      ['Em terra firme', jardim(['arvore', 3, -2], ['horta', -1, -1], ['varal', 1, -2], ['arbusto', 5, -2])],
    ] },
    { nome: 'Estufa vitoriana', lugar: 'Londres, Inglaterra', curiosidade: 'A Temperate House, no jardim botânico de Kew, é a maior estufa vitoriana que ainda está de pé.', mapa: 'outono', etapas: [
      ['Fundação', [...chao(CRUZ, 1), ['degrau', 1, 4, 0, 0, 1], ['degrau', 2, 4, 0, 0, 1]]],
      ['Plantas', [['fonte', 1, 1, 0, 0], ['canteiro', 0, 1, 0, 0], ['planta', 0, 2, 0, 0], ['canteiro', 3, 2, 0, 0], ['arbusto', 3, 1, 0, 0], ['banco', 1, 0, 0, 1]]],
      ['Paredes de vidro', volta(CRUZ, 0, 5, { '1,3,0': A, '2,3,0': A, '3,2,1': J, '3,1,1': J, '0,1,3': J, '0,2,3': J })],
      ['Telhado em cruz', [['vale', 1, 1, 1, 2, 5], ['vale', 2, 1, 1, 1, 5], ['vale', 1, 2, 1, 3, 5], ['vale', 2, 2, 1, 0, 5], ...duasAguasZ(1, 0, 1, 1, 5, false), ...duasAguasZ(1, 3, 1, 1, 5, false),
        ['telhado', 0, 1, 1, 2, 5], ['telhado', 0, 2, 1, 0, 5], ['telhado', 3, 1, 1, 2, 5], ['telhado', 3, 2, 1, 0, 5]]],
      ['Pontas do telhado', [['empena', 1, 3, 1, 0, 5], ['empena', 2, 4, 1, 2, 5], ['empena', 1, -1, 1, 0, 5], ['empena', 2, 0, 1, 2, 5], ['empena', 3, 2, 1, 1, 5], ['empena', 4, 1, 1, 3, 5], ['empena', -1, 2, 1, 1, 5], ['empena', 0, 1, 1, 3, 5]]],
      ['Jardim', [['patio', 1, 5, G, 0, 1], ['patio', 2, 5, G, 0, 1], ['calcada', 0, 5, G, 1, 1], ['calcada', 3, 5, G, 1, 1], ...jardim(['canteiro', 0, 4], ['canteiro', 3, 4], ['postinho', 0, 3], ['postinho', 3, 3], ['banco', 4, 3, 3], ['planta', 3, 0], ['arbusto', 0, 0], ['arbusto', 4, 0], ['arbusto', -1, 3])]],
    ] },
    { nome: 'Bangalôs sobre o mar', lugar: 'Polinésia Francesa', curiosidade: 'O primeiro bangalô sobre a água foi feito em 1967, na ilha de Raiatea. A ideia veio das cabanas de pesca.', mapa: 'atol', etapas: [
      ['Passarela', [0, 1, 2, 3, 4].map(k => ['ponte', 1, k, G, 0, 7])],
      ['Estacas', chao([...ret(-1, 1, 2, 2), ...ret(2, 2, 2, 2), [-1, 3], [0, 3], [4, 2], [4, 3], [1, 5], [2, 5]], 7, 'palafita')],
      ['Camas em cima da água', [['cama', -1, 1, 0, 0], ['tapete', 0, 2, 0, 0], ['cama', 2, 2, 0, 0], ['tapete', 2, 3, 0, 0], ['bau', -1, 2, 0, 1]]],
      ['Bangalô da esquerda', [...volta(ret(-1, 1, 2, 2), 0, 7, { '0,1,1': P, '0,2,0': P, '-1,2,0': J, '-1,1,3': J, '0,1,2': J })]],
      ['Bangalô da direita', [...volta(ret(2, 2, 2, 2), 0, 7, { '2,3,3': P, '3,3,0': J, '2,3,0': J, '3,2,1': P, '3,3,1': J, '3,2,2': J })]],
      ['Telhados de palha', [...saia(-1, 1, 2, 2, 1, 7), ...saia(2, 2, 2, 2, 1, 7)]],
      ['Parapeitos', [['cerca', -1, 3, 0, 3, 7], ['cerca', -1, 3, 0, 0, 7], ['cerca', 4, 2, 0, 2, 7], ['cerca', 4, 3, 0, 1, 7], ['cerca', 1, 5, 0, 3, 7], ['cerca', 2, 5, 0, 1, 7]]],
      ['Pés na água', [['poltrona', -1, 3, 0, 0], ['planta', 0, 3, 0, 0], ['cadeira', 4, 3, 0, 1], ['mesa', 2, 5, 0, 0], ['tocha', 1, 5, 0, 0]]],
      ['Lagoa e praia', jardim(['canoa', 0, 5], ['canoa', 4, 5], ['veleiro', -2, 5], ['boia', 5, 1], ['tocha', 0, -1], ['tocha', 2, -1], ['banco', 3, -2])],
    ] },
    { nome: 'Sauna na beira do lago', lugar: 'Finlândia', curiosidade: 'A cultura da sauna finlandesa é patrimônio imaterial da UNESCO desde 2020, e o país tem uns 3 milhões de saunas.', mapa: 'lago', etapas: [
      ['Fundação', [...chao(ret(0, 0, 2, 3), 1), ...chao(ret(3, 0, 2, 2), 1), ['degrau', 3, 2, 0, 0, 1], ['degrau', -1, 2, 0, 3, 1]]],
      ['Sauna de toras', [...volta(ret(0, 0, 2, 2), 0, 8, { '1,1,0': P, '0,1,0': J, '1,1,1': J, '0,0,3': J }), ['portao', 0, 2, 0, 0, 8], ['portao', 1, 2, 0, 0, 8]]],
      ['Cabana de dormir', [...volta(ret(3, 0, 2, 2), 0, 8, { '3,1,0': P, '4,1,0': J, '4,0,1': J, '3,1,3': J })]],
      ['Píer', [['ponte', 1, 3, G, 0, 8], ['ponte', 1, 4, G, 0, 8], ...chao([[0, 5], [1, 5], [2, 5]], 8, 'palafita'), ['cerca', 0, 5, 0, 3, 8], ['cerca', 2, 5, 0, 1, 8]]],
      ['Banho quente', [['fornalha', 0, 0, 0, 0], ['banco', 1, 0, 0, 0], ['cama', 4, 0, 0, 0], ['mesa', 4, 1, 0, 0], ['cadeira', 0, 5, 0, 0]]],
      ['Telhado da sauna', [...duasAguasZ(0, 0, 3, 1, 1), ['chamine', 0, 0, 1, 3, 1]]],
      ['Telhado da cabana', [...duasAguas(3, 0, 2, 1, 1)]],
      ['Beira do lago', jardim(['canoa', 3, 4], ['nenufar', -1, 4], ['nenufar', 4, 3], ['fogueira', 2, 2], ['caixote', 2, 0], ['pinheiro', 5, 1], ['barril', -1, 1], ['pinheiro', -1, 0], ['lanternap', -1, -1])],
    ] },
    { nome: 'Barco-casa de Kerala', lugar: 'Kerala, Índia', curiosidade: 'O kettuvallam levava arroz pelos canais. Na construção tradicional, as tábuas do casco são amarradas com corda de fibra de coco, sem pregos.', mapa: 'kerala', paleta: 'canela', etapas: [
      ['Casco', [...chao(ret(0, 2, 4, 2), 0, 'casco').map(deLado), ['cascoproa', 4, 2, 0, 1, 0], ['cascoproa', 4, 3, 0, 1, 0], ['cascoproa', -1, 2, 0, 3, 0], ['cascoproa', -1, 3, 0, 3, 0]]],
      ['Vida a bordo', [['cama', 0, 2, 0, 0], ['bau', 1, 3, 0, 2], ['mesona', 3, 2, 0, 0], ['cadeira', 2, 3, 0, 1], ['tapete', 3, 3, 0, 0], ['planta', 4, 2, 0, 0], ['luminaria', 2, 2, 0, 0], ['barril', -1, 2, 0, 0]]],
      ['Cabine', volta(ret(0, 2, 2, 2), 0, 7, { '0,3,0': J, '1,3,0': J, '1,2,1': P, '1,2,2': J, '0,2,3': J, '0,3,3': P })],
      ['Sala aberta', [...pil([[3, 2], [3, 4]], 7), ['portao', 3, 2, 0, 1, 7], ['portao', 3, 3, 0, 1, 7], ['cerca', 2, 3, 0, 0, 7], ['cerca', 3, 3, 0, 0, 7], ['cerca', 3, 2, 0, 2, 7]]],
      ['Telhado de bambu', duasAguas(0, 2, 4, 1, 7)],
      ['Ponte de embarque', [['ponte', 2, 0, G, 0, 7], ['ponte', 2, 1, G, 0, 7]]],
      ['Casa da margem', [...chao(ret(4, -2, 2, 2), 1), ['degrau', 3, -1, 0, 3, 1], ...volta(ret(4, -2, 2, 2), 0, 7, { '4,-1,3': P, '4,-1,0': J, '5,-1,0': J, '5,-2,1': J })]],
      ['Cozinha da margem', [['fogao', 4, -2, 0, 0], ['mesa', 5, -2, 0, 0], ['tapete', 5, -1, 0, 0]]],
      ['Telhado da margem', saia(4, -2, 2, 2, 1, 7)],
      ['No canal', jardim(['canoa', 1, 5], ['canoa', 0, 0], ['nenufar', 4, 5], ['nenufar', -2, 1], ['nenufar', 5, 1], ['nenufar', -1, 5], ['lanternap', 1, -1], ['horta', 0, -2])],
    ] },
    { nome: 'Casa em pavilhões', lugar: 'Bali, Indonésia', curiosidade: 'A casa balinesa não tem um prédio só: cada cômodo é um pavilhão separado em volta de um pátio, e a entrada é um portão.', mapa: 'arrozal', etapas: [
      ['Bases', [...chao([...ret(-1, -1, 2, 2), ...ret(3, 1, 2, 2)], 1), ...chao([[3, -1], [5, -1], [-1, 3], [1, 4]], 1), ['degrau', 0, 1, 0, 0, 1], ['degrau', 2, 2, 0, 3, 1], ['degrau', 0, 3, 0, 1, 1], ['degrau', 2, -1, 0, 3, 1], ['degrau', 5, 0, 0, 0, 1], ['degrau', 1, 5, 0, 0, 1], ['degrau', 1, 3, 0, 2, 1]]],
      ['Pavilhão de dormir', [...volta(ret(-1, -1, 2, 2), 0, 7, { '0,0,0': P, '-1,0,0': J, '0,-1,1': J })]],
      ['Pavilhão das festas', [...pil([[3, 1], [5, 1], [3, 3], [5, 3], [4, 1], [4, 3]], 7), ['cerca', 3, 1, 0, 2, 7], ['cerca', 4, 1, 0, 2, 7], ['cerca', 4, 1, 0, 1, 7]]],
      ['Pavilhões de quatro postes', [...pil([[3, -1], [4, -1], [3, 0], [4, 0], [5, -1], [6, -1], [5, 0], [6, 0]], 7)]],
      ['Cozinha', [...torre(-1, 3, [0], 7, { 0: { '-1,3,1': P, '-1,3,0': J } })]],
      ['Por dentro', [['cama', -1, -1, 0, 0], ['mesona', 3, 1, 0, 0], ['tapeteg', 4, 2, 0, 0], ['vela', 3, -1, 0, 0], ['planta', 5, -1, 0, 0], ['fogao', -1, 3, 0, 0], ['armario', -1, 0, 0, 1], ['cadeira', 4, 1, 0, 3]]],
      ['Telhados de palha', [...saia(-1, -1, 2, 2, 1, 7), ...saia(3, 1, 2, 2, 1, 7), ['piramide', 3, -1, 1, 0, 7], ['piramide', 5, -1, 1, 0, 7], ['piramide', -1, 3, 1, 0, 7]]],
      ['Portão', [...torre(1, 4, [0], 1, { 0: { '1,4,0': A, '1,4,2': A } }), ['piramide', 1, 4, 1, 0, 1]]],
      ['Pátio', [['patio', 1, 1, G, 0, 1], ['patio', 1, 2, G, 0, 1], ...jardim(['lanternap', 0, 5], ['lanternap', 2, 5], ['laguinho', 2, 3], ['arvore', 1, -2], ['arbusto', 4, 4], ['canteiro', -1, 5])]],
    ] },
    { nome: 'Casa de ferro ondulado', lugar: 'Reykjavik, Islândia', curiosidade: 'Muitas casas antigas de Reykjavik são de madeira por dentro e forradas de chapa de ferro ondulada, pintada para não enferrujar.', mapa: 'vulcao', etapas: [
      ['Fundação', [...chao([...ret(0, 0, 4, 2), [1, 2]], 1), ['degrau', 1, 3, 0, 0, 1]]],
      ['Térreo', volta([...ret(0, 0, 4, 2), [1, 2]], 0, 3, { '1,2,0': P, '0,1,0': J, '2,1,0': J, '3,1,0': J, '0,0,3': J, '3,0,1': J })],
      ['Escada e móveis do térreo', [['escada', 1, 0, 0, 1, 1], ['lareira', 0, 0, 0, 0], ['sofa', 3, 1, 0, 3], ['bancada', 3, 0, 0, 0]]],
      ['Andar de cima', [...chao([[0, 0], [0, 1], [1, 1], [2, 0], [2, 1]], 0, 'piso', 1), ...volta(ret(0, 0, 3, 2), 1, 3, { '0,1,0': J, '1,1,0': J, '2,1,0': J, '2,1,1': J, '0,0,3': J, '1,0,2': J }), ['cerca', 1, 1, 1, 2, 3], ['cerca', 2, 0, 1, 3, 3]]],
      ['Móveis de cima', [['cama', 2, 0, 1, 0], ['tapete', 1, 1, 1, 0]]],
      ['Telhado', [...duasAguas(0, 0, 3, 2, 3), ['chamine', 0, 0, 2, 2, 3]]],
      ['Telhadinhos', [['telhado', 1, 2, 1, 0, 3], ['empena', 0, 2, 1, 1, 3], ['empena', 1, 2, 1, 1, 3], ['telhado', 3, 0, 1, 1, 3], ['telhado', 3, 1, 1, 1, 3], ['empena', 3, 2, 1, 2, 3], ['empena', 3, 0, 1, 2, 3]]],
      ['Quintal quentinho', [['calcada', 1, 4, G, 0, 1], ['calcadacurva', 1, 5, G, 3, 1], ['calcada', 2, 5, G, 1, 1], ['patio', 3, 5, G, 0, 1], ['patio', 4, 5, G, 0, 1], ...jardim(['laguinho', 4, 3], ['laguinho', 5, 3], ['banco', 4, 2], ['postinho', 0, 3], ['postinho', 2, 3], ['bandeira', 3, 4], ['barril', -1, 1], ['caixote', -1, 0], ['tocha', 5, 4])]],
    ] },
    { nome: 'Pueblo de adobe', lugar: 'Novo México, Estados Unidos', curiosidade: 'O Pueblo de Taos é feito de terra, água e palha, e tem gente morando lá sem parar há uns mil anos.', mapa: 'canion', etapas: [
      ['Fundação', [...chao([...L5, [3, 2]], 9), ['degrau', 1, 3, 0, 0, 9], ['degrau', 3, 3, 0, 0, 9]]],
      ['Primeiro degrau de casas', volta(L5, 0, 9, { '1,2,0': P, '0,2,0': J, '2,1,0': J, '3,0,1': J, '0,1,3': J, '1,0,2': J })],
      ['Móveis do térreo', [['lareira', 1, 0, 0, 0], ['mesona', 3, 1, 0, 0], ['estante', 0, 0, 0, 0], ['fogao', 3, 0, 0, 0], ['tapeteg', 1, 1, 0, 0]]],
      ['Terraço', [...chao(L5, 9, 'piso', 1), ['escada', 3, 2, 0, 0, 9]]],
      ['Segundo degrau', [...volta(ret(0, 0, 2, 2), 1, 9, { '1,1,1': P, '0,1,0': J, '1,1,0': P, '0,0,3': J }), ['cama', 0, 0, 1, 0]]],
      ['Quarto do alto', [['bau', 0, 1, 1, 1], ['tapete', 1, 0, 1, 0]]],
      ['Terceiro degrau', [...chao(ret(0, 0, 2, 2), 9, 'piso', 2), ['escada', 2, 0, 1, 1, 9], ...torre(0, 0, [2], 9, { 2: { '0,0,1': P, '0,0,0': J } }), ['piso', 0, 0, 3, 0, 9]]],
      ['Muretas', [...beira(L5, 1, 9, ['0,0,2', '1,0,2', '0,0,3', '0,1,3', '3,1,0']), ...beira([[1, 0], [0, 1], [1, 1]], 2, 9, ['1,0,1', '1,0,3', '0,1,2'])]],
      ['Praça dos fornos', [['calcada', 1, 4, G, 0, 9], ['calcada', 1, 5, G, 0, 9], ...jardim(['fornalha', 5, 1, 3], ['fornalha', 5, 3, 3], ['planta', 2, 2], ['caixote', 4, 1], ['fogueira', 3, 4])]],
    ] },
    { nome: 'Casas brancas na encosta', lugar: 'Ilhas Cíclades, Grécia', curiosidade: 'A cal branca reflete o sol e refresca a casa, e o telhado plano servia para juntar água da chuva.', mapa: 'egeu', etapas: [
      ['Fundação', [...chao([...ret(0, -1, 2, 3), ...ret(2, 0, 2, 2), [3, 2], [-2, 0]], 10), ['degrau', 0, 2, 0, 0, 10], ['degrau', 3, 3, 0, 0, 10], ['degrau', -2, 1, 0, 0, 10]]],
      ['Paredes caiadas', volta([...ret(0, -1, 2, 3), ...ret(2, 0, 2, 2)], 0, 10, { '0,1,0': P, '1,1,0': J, '2,1,0': J, '3,0,1': J, '0,0,3': J, '1,-1,2': J })],
      ['Sala', [['mesona', 1, 0, 0, 0], ['fogao', 0, -1, 0, 0], ['estante', 2, 0, 0, 0], ['sofa', 3, 0, 0, 3], ['tapeteg', 2, 1, 0, 0]]],
      ['Terraço', [...chao([...ret(0, -1, 2, 3), ...ret(2, 0, 2, 2)], 10, 'piso', 1), ['escada', 3, 2, 0, 0, 10]]],
      ['Quarto de cima', [...volta(ret(0, -1, 2, 2), 1, 10, { '1,0,1': P, '0,0,0': J, '1,0,0': J, '0,0,3': J }), ['cama', 0, -1, 1, 0]]],
      ['Móveis do quarto', [['armario', 1, -1, 1, 0], ['tapete', 0, 0, 1, 0]]],
      ['Teto do quarto', [...chao(ret(0, -1, 2, 2), 10, 'piso', 2)]],
      ['Muretas', beira([[2, 0], [3, 0], [2, 1], [3, 1], [0, 1], [1, 1]], 1, 10, ['2,0,3', '3,1,0', '0,1,2', '1,1,2'])],
      ['Capela da cúpula azul', [...torre(-2, 0, [0], 10, { 0: { '-2,0,0': P, '-2,0,1': J } }), ['cupula', -2, 0, 1, 0, 1]]],
      ['Vista para o mar', [['trepadeira', 3, 1, 0, 1, 0], ['mesa', 3, 0, 1, 0], ['planta', 0, 1, 1, 0], ['planta', 1, 1, 1, 0], ['banco', 2, 0, 1, 0]]],
      ['Descida ao porto', [['calcada', 0, 3, G, 0, 10], ['ponte', 0, 4, G, 0, 0], ['calcada', -1, 3, G, 1, 10], ['calcadacurva', -2, 3, G, 3, 10], ['calcada', -2, 2, G, 0, 10], ...jardim(['planta', 1, 2], ['arbusto', 2, 2], ['barco', 1, 5], ['barco', 3, 5], ['boia', -2, 5])]],
    ] },
    { nome: 'Pagode de dois telhados', lugar: 'Kyoto, Japão', curiosidade: 'O telhado de baixo é uma saia chamada mokoshi. No pagode de Ishiyama-dera, de 1194, ela faz o prédio parecer ter dois andares.', mapa: 'bambuzal', etapas: [
      ['Fundação', [...chao(ret(0, -2, 4, 4), 2), ['degrau', 1, 2, 0, 0, 2], ['degrau', 2, 2, 0, 0, 2]]],
      ['Velas e móveis', [['vela', 1, 0, 0, 0], ['vela', 2, 0, 0, 0], ['tapeteg', 1, -1, 0, 0], ['mesona', 1, -2, 0, 0], ['estante', 0, -2, 0, 0], ['bau', 3, -2, 0, 0], ['planta', 2, -2, 0, 0], ['banco', 0, 1, 0, 1], ['mesa', 3, 0, 0, 3]]],
      ['Salão', [...volta(ret(0, -2, 4, 4), 0, 2, { '1,1,0': A, '2,1,0': A, '0,1,0': J, '3,1,0': J, '3,0,1': 'shoji', '3,-1,1': 'shoji', '0,-1,3': 'shoji', '0,0,3': 'shoji', '1,-2,2': J, '2,-2,2': J }), ...pil([[1, -1], [3, -1], [1, 1], [3, 1]], 2)]],
      ['Saia de telhado', saia(0, -2, 4, 4, 1, 2)],
      ['Torre de enfeite', [...chao(ret(1, -1, 2, 2), 2, 'piso', 1), ...volta(ret(1, -1, 2, 2), 1, 2, { '1,0,0': J, '2,0,0': J, '2,-1,1': J, '2,0,1': J, '1,-1,3': J })]],
      ['Telhado de cima', saia(1, -1, 2, 2, 2, 2)],
      ['Ponte do lago', [['pontearco', 1, 3, G, 0, 2], ['pontearco', 1, 4, G, 0, 2], ['calcada', 1, 5, G, 0, 1], ['calcada', 0, 5, G, 1, 1]]],
      ['Lago e lanternas', jardim(['nenufar', 0, 3], ['nenufar', 3, 4], ['nenufar', 4, 3], ['lanternap', 0, 2], ['lanternap', 3, 2], ['lanternap', 2, 5], ['arvore', 5, 5], ['arvore', 5, 0], ['banco', 5, 2, 3])],
    ] },
    { nome: 'Chalé dos Alpes', lugar: 'Suíça', curiosidade: 'Chalé era o nome da cabana de quem levava o gado para os pastos altos no verão.', mapa: 'alpes', etapas: [
      ['Fundação', [...chao([...ret(1, 0, 3, 3), [1, 3], [2, 3]], 1), ['degrau', 1, 4, 0, 0, 1], ['degrau', 3, 3, 0, 0, 1]]],
      ['Térreo de pedra', [...volta(ret(1, 0, 3, 3), 0, 1, { '1,2,0': P, '2,2,0': J, '3,2,0': P, '3,1,1': J, '1,1,3': J }), ['portao', 2, 0, 0, 1, 1]]],
      ['Escada e móveis do térreo', [['escada', 2, 0, 0, 1, 8], ['lareira', 1, 0, 0, 0], ['mesona', 2, 1, 0, 0], ['cadeira', 2, 3, 0, 0]]],
      ['Andar de madeira', [...chao([[1, 0], [1, 1], [1, 2], [2, 1], [2, 2]], 8, 'piso', 1), ...volta(ret(1, 0, 2, 3), 1, 8, { '1,2,0': P, '2,2,0': J, '1,1,3': J, '2,1,1': J, '2,0,1': J, '1,0,2': J }), ['cerca', 2, 1, 1, 2, 8]]],
      ['Sacada', [...pil([[1, 4], [2, 4], [3, 4]], 8), ...chao([[1, 3], [2, 3]], 8, 'piso', 1), ...beira([[1, 3], [2, 3]], 1, 8, ['1,3,2', '2,3,2'])]],
      ['Móveis de cima', [['cama', 2, 2, 1, 3], ['bau', 2, 1, 1, 3], ['planta', 2, 3, 1, 0]]],
      ['Telhado', [...duasAguasZ(1, 0, 3, 2, 1), ['chamine', 1, 1, 2, 3, 1]]],
      ['Curral', [['telhado', 3, 0, 1, 1, 1], ['telhado', 3, 1, 1, 1, 1], ['telhado', 3, 2, 1, 1, 1], ['empena', 3, 3, 1, 2, 1], ['empena', 3, 0, 1, 2, 1]]],
      ['Pasto', [['calcada', 1, 5, G, 0, 1], ['calcada', 2, 5, G, 1, 1], ['calcada', 3, 5, G, 1, 1], ...jardim(['canteiro', 0, 4], ['canteiro', 0, 2], ['barril', 0, 3], ['poco', 4, 4], ['pinheiro', 5, 1], ['pinheiro', -1, 0], ['banco', 2, 4], ['caixote', 4, 2], ['horta', 5, 3])]],
    ] },
    { nome: 'Casa núbia', lugar: 'Assuã, Egito', curiosidade: 'A abóbada núbia é erguida só com tijolo e barro, sem nenhuma forma de madeira para segurar.', mapa: 'nilo', etapas: [
      ['Fundação', [...chao([...ret(-1, -1, 5, 1), [-1, 0], [-1, 1], [3, 0], [3, 1], ...ret(-1, 2, 5, 1)], 9), ['degrau', 1, 3, 0, 0, 9], ['degrau', 0, 0, 0, 0, 9], ['degrau', 2, 0, 0, 0, 9], ['degrau', 1, 1, 0, 2, 9]]],
      ['Muros pintados', volta([...ret(-1, -1, 5, 1), [-1, 0], [-1, 1], [3, 0], [3, 1], ...ret(-1, 2, 5, 1)], 0, 9, { '1,2,0': A, '0,2,0': 'parede', '-1,2,0': J, '3,2,0': J, '1,2,2': A, '0,2,2': A, '2,2,2': A, '0,-1,0': P, '2,-1,0': P, '1,-1,0': J, '-1,0,1': A, '-1,1,1': J, '3,0,3': A, '3,1,3': J, '3,0,1': J, '3,1,1': J, '-1,0,3': J })],
      ['Por dentro', [['cama', -1, -1, 0, 0], ['fogao', 3, -1, 0, 0], ['banco', 3, 2, 0, 3], ['tapeteg', -1, 1, 0, 1], ['mesa', 1, -1, 0, 0]]],
      ['Cúpulas', [-1, 1, 3].map(i => ['cupula', i, -1, 1, 0, 10])],
      ['Terraços', chao([[0, -1], [2, -1], [-1, 0], [-1, 1], [3, 0], [3, 1], ...ret(-1, 2, 5, 1)], 9, 'piso', 1)],
      ['Mureta de azulejo', ret(-1, 2, 5, 1).map(([i, k]) => ['cerca', i, k, 1, 0, 11])],
      ['Pátio', [...[[0, 1], [2, 1]].map(([i, k]) => ['patio', i, k, G, 0, 11]), ...jardim(['fonte', 1, 0])]],
      ['Beira do Nilo', [...jardim(['planta', 0, 3], ['planta', 2, 3], ['bandeira', 4, 3], ['veleiro', 4, 5], ['veleiro', -1, 4], ['barco', 2, 5]), ['ponte', 1, 4, G, 0, 0], ['ponte', 1, 5, G, 0, 0]]],
    ] },
    { nome: 'Vila de pescadores', lugar: 'Ilhas Lofoten, Noruega', curiosidade: 'As cabanas dos pescadores se chamam rorbu. O nome junta as palavras norueguesas para remar e morar, e a tinta vermelha antiga levava óleo de fígado de bacalhau.', mapa: 'aurora', paleta: 'farol', etapas: [
      ['Estacas', [...chao([...ret(-2, 1, 2, 2), ...ret(1, 1, 2, 2), ...ret(4, 1, 2, 2)], 8, 'palafita')]],
      ['Cais', [...chao([[-2, 3], [-1, 3], [1, 3], [2, 3], [4, 3], [5, 3]], 0, 'palafita'), ['ponte', 0, 1, G, 0, 0], ['ponte', 0, 2, G, 0, 0], ['ponte', 0, 3, G, 1, 0], ['ponte', 3, 3, G, 1, 0]]],
      ['Cabana da esquerda', [...volta(ret(-2, 1, 2, 2), 0, 0, { '-1,2,0': P, '-2,2,0': J, '-1,1,1': J, '-2,1,3': J })]],
      ['Cabana do meio', [...volta(ret(1, 1, 2, 2), 0, 0, { '1,2,0': P, '2,2,0': J, '2,1,1': J, '1,1,3': J })]],
      ['Cabana da direita', [...volta(ret(4, 1, 2, 2), 0, 0, { '4,2,0': P, '5,2,0': J, '5,1,1': J, '4,1,3': J })]],
      ['Por dentro', [['beliche', -2, 1, 0, 0], ['lareira', 1, 1, 0, 0], ['mesa', 2, 2, 0, 0], ['beliche', 5, 1, 0, 0], ['bau', -2, 2, 0, 1], ['estante', 4, 1, 0, 0]]],
      ['Telhados', [...duasAguasZ(-2, 1, 2, 1, 0), ...duasAguasZ(1, 1, 2, 1, 0), ...duasAguasZ(4, 1, 2, 1, 0), ['chamine', 1, 1, 1, 3, 0]]],
      ['Hora da pesca', [['barril', -2, 3, 0, 0], ['banco', 5, 3, 0, 0], ...jardim(['barco', 0, 5], ['barco', 3, 4], ['boia', -2, 5], ['varal', 2, -1], ['pinheiro', -1, -2], ['fogueira', -1, 0], ['caixote', 1, 0], ['bandeira', 3, 0])]],
    ] },
    { nome: 'Sobrado de azulejo', lugar: 'Porto, Portugal', curiosidade: 'O centro antigo do Porto, com a Ribeira à beira do rio Douro, é patrimônio mundial da UNESCO desde 1996.', mapa: 'baia', etapas: [
      ['Fundação', [...chao([...ret(0, 0, 4, 2), [1, 2], [2, 2], [4, 0], [4, 1]], 1), ['degrau', 1, 3, 0, 0, 1], ['degrau', 2, 3, 0, 0, 1]]],
      ['Térreo de granito', [...volta(ret(0, 0, 4, 2), 0, 1, { '1,1,0': P, '2,1,0': P, '0,1,0': A, '3,1,0': A, '0,0,3': J, '1,0,2': J, '3,1,1': A }), ...volta([[4, 0], [4, 1]], 0, 1, { '4,1,0': J, '4,1,1': J, '4,0,3': '-', '4,1,3': '-' }).filter(p => p[0] !== '-')]],
      ['Escada e móveis do térreo', [['escada', 2, 0, 0, 3, 1], ['barril', 0, 0, 0, 0], ['mesona', 3, 0, 0, 0], ['bancada', 4, 0, 0, 0]]],
      ['Andar de azulejo', [...chao(ret(0, 0, 4, 2).filter(([i, k]) => i !== 2 || k), 0, 'piso', 1), ...volta(ret(0, 0, 4, 2), 1, 11, { '1,1,0': P, '2,1,0': P, '0,1,0': J, '3,1,0': J, '3,1,1': P, '0,0,3': J, '0,1,3': J, '2,0,2': J }), ['cerca', 1, 0, 1, 1, 3], ['cerca', 2, 1, 1, 2, 3]]],
      ['Sacada e terraço', [...pil([[1, 3], [2, 3], [3, 3]], 1), ...chao([[1, 2], [2, 2], [4, 0], [4, 1]], 1, 'piso', 1), ...beira([[1, 2], [2, 2]], 1, 3, ['1,2,2', '2,2,2']), ...beira([[4, 0], [4, 1]], 1, 3, ['4,0,3', '4,1,3'])]],
      ['Quarto', [['cama', 0, 0, 1, 0], ['armario', 1, 0, 1, 0], ['tapeteg', 1, 1, 1, 0]]],
      ['Telhado', saia(0, 0, 4, 2, 2, 9)],
      ['Cais', [['patio', 0, 3, G, 0, 1], ['patio', 3, 3, G, 0, 1], ['ponte', 4, 4, G, 0, 0], ['planta', 4, 0, 1, 0], ...jardim(['barco', 1, 4], ['veleiro', 3, 5], ['barco', -1, 5], ['postinho', -1, 3], ['barril', 4, 3], ['barril', 5, 3], ['caixote', 4, 2])]],
    ] },
    { nome: 'Hotel de sal', lugar: 'Salar de Uyuni, Bolívia', curiosidade: 'No maior deserto de sal do mundo existe um hotel feito com cerca de 1 milhão de blocos de sal: paredes, teto, camas e mesas.', mapa: 'salar', etapas: [
      ['Fundação', [...chao(ret(0, -1, 4, 4).filter(c => !QUINA.includes(c.join())), 10), ['fundtri', 3, 2, 0, 0, 10], ['fundtri', 3, -1, 0, 1, 10], ['fundtri', 0, -1, 0, 2, 10], ['fundtri', 0, 2, 0, 3, 10], ...chao([[4, 1]], 10), ['degrau', 5, 1, 0, 1, 10], ['degrau', 1, 3, 0, 0, 10], ['degrau', 2, 3, 0, 0, 10]]],
      ['Salão de sal', [...volta(ret(0, -1, 4, 4), 0, 10, { '1,2,0': P, '2,2,0': P, '3,0,1': J, '0,0,3': J, '0,1,3': J, '1,-1,2': J, '2,-1,2': J }).filter(p => !QUINA.includes(p.slice(1, 3).join())), ['paredediag', 3, 2, 0, 0, 10], ['paredediag', 3, -1, 0, 1, 10], ['paredediag', 0, -1, 0, 2, 10], ['paredediag', 0, 2, 0, 3, 10]]],
      ['Móveis do térreo', [['mesona', 2, 0, 0, 0], ['sofa', 1, 0, 0, 0], ['tapeteg', 1, 1, 0, 0], ['poltrona', 0, 1, 0, 1], ['lareira', 3, 1, 0, 3], ['planta', 2, -1, 0, 0]]],
      ['Terraço', [...chao(ret(0, -1, 4, 4).filter(c => !QUINA.includes(c.join())), 10, 'piso', 1), ['pisotri', 3, 2, 1, 0, 10], ['pisotri', 3, -1, 1, 1, 10], ['pisotri', 0, -1, 1, 2, 10], ['pisotri', 0, 2, 1, 3, 10], ['escada', 4, 1, 0, 1, 10]]],
      ['Muretas', [...beira(ret(0, -1, 4, 4), 1, 10, ['3,1,1']).filter(p => !QUINA.includes(p.slice(1, 3).join())), ['cercadiag', 3, 2, 1, 0, 10], ['cercadiag', 3, -1, 1, 1, 10], ['cercadiag', 0, -1, 1, 2, 10], ['cercadiag', 0, 2, 1, 3, 10]]],
      ['Cama a céu aberto', [['cama', 1, 0, 1, 0], ['luminaria', 2, 0, 1, 0]]],
      ['Quarto das estrelas', volta(ret(1, 0, 2, 2), 1, 10, { '1,1,0': J, '2,1,0': J, '2,1,1': P, '1,0,3': J })],
      ['Teto de vidro', saia(1, 0, 2, 2, 2, 5)],
      ['Chegada', [['patio', 1, 4, G, 0, 10], ['patio', 2, 4, G, 0, 10], ['calcada', 1, 5, G, 0, 10], ['calcada', 2, 5, G, 0, 10], ...jardim(['lanternap', 0, 4], ['lanternap', 3, 4], ['banco', 4, 3], ['fogueira', 5, 4], ['bandeira', -1, 3])]],
    ] },
    { nome: 'Yalı do Bósforo', lugar: 'Istambul, Turquia', curiosidade: 'Yalı é a mansão de madeira construída bem na beira da água. A mais antiga que resta em Istambul é de 1699.', mapa: 'bosforo', paleta: 'rosa-antigo', etapas: [
      ['Fundação e cais', [...chao(ret(0, 0, 4, 2), 1), ...chao([[0, 2], [1, 2], [2, 2], [3, 2]], 1, 'palafita'), ['degrau', 1, -1, 0, 2, 1]]],
      ['Térreo', volta(ret(0, 0, 4, 2), 0, 0, { '0,1,0': J, '1,1,0': P, '2,1,0': P, '3,1,0': J, '3,1,1': J, '0,0,3': J, '1,0,2': P })],
      ['Escada e salões de baixo', [['escada', 2, 0, 0, 3, 0], ['piano', 0, 0, 0, 0], ['sofa', 3, 0, 0, 0], ['poltrona', 0, 1, 0, 1], ['planta', 3, 2, 0, 0]]],
      ['Andar que avança na água', [...pil([[1, 3], [2, 3], [3, 3]], 0), ...chao([...ret(0, 0, 4, 2).filter(([i, k]) => i !== 2 || k), [1, 2], [2, 2]], 0, 'piso', 1), ...volta([...ret(0, 0, 4, 2), [1, 2], [2, 2]], 1, 0, { '0,1,0': J, '3,1,0': J, '1,2,0': J, '2,2,0': J, '1,2,3': J, '2,2,1': J, '3,1,1': J, '3,0,1': J, '0,0,3': J, '2,0,2': J }), ['cerca', 1, 0, 1, 1, 0], ['cerca', 2, 1, 1, 2, 0]]],
      ['Salões de cima', [['sofa', 1, 2, 1, 2], ['tapeteg', 1, 1, 1, 0], ['cama', 0, 0, 1, 0], ['armario', 1, 0, 1, 0], ['poltrona', 2, 2, 1, 2]]],
      ['Pavilhão na água', [['ponte', 4, 2, G, 1, 0], ['ponte', 5, 2, G, 1, 0], ['palafita', 5, 3, 0, 0, 0], ...pil([[5, 3], [6, 3], [5, 4], [6, 4]], 0), ['cerca', 5, 3, 0, 1, 0], ['cerca', 5, 3, 0, 0, 0], ['cerca', 5, 3, 0, 3, 0], ['mesa', 5, 3, 0, 0]]],
      ['Telhado', [['canto', 0, 0, 2, 2, 9], ['telhado', 1, 0, 2, 2, 9], ['telhado', 2, 0, 2, 2, 9], ['canto', 3, 0, 2, 1, 9], ['canto', 0, 1, 2, 3, 9], ['vale', 1, 1, 2, 3, 9], ['vale', 2, 1, 2, 0, 9], ['canto', 3, 1, 2, 0, 9], ['telhado', 1, 2, 2, 3, 9], ['telhado', 2, 2, 2, 1, 9], ['empena', 1, 2, 2, 0, 9], ['empena', 2, 3, 2, 2, 9], ['piramide', 5, 3, 1, 0, 9]]],
      ['Na margem', jardim(['canoa', 0, 3], ['veleiro', -1, 5], ['barco', 3, 5], ['boia', 1, 5], ['arvore', -1, 0], ['canteiro', 4, 1], ['postinho', -1, 1], ['banco', 5, 0])],
    ] },
    { nome: 'Casas do canal', lugar: 'Amsterdã, Holanda', curiosidade: 'As casas são estreitas porque o imposto era cobrado pela largura da fachada, e muitas têm um gancho no alto para içar a mudança pela janela.', mapa: 'tulipas', paleta: 'mar-e-mel', etapas: [
      ['Fundação', [...chao([...ret(-1, -1, 2, 3), ...ret(2, 0, 2, 2)], 1), ['degrau', 0, -2, 0, 2, 1], ['degrau', 2, -1, 0, 2, 1]]],
      ['Casa alta', volta(ret(-1, -1, 2, 3), 0, 4, { '-1,1,0': P, '0,1,0': J, '0,-1,2': P })],
      ['Escada e cozinha', [['escada', -1, 0, 0, 0, 0], ['fogao', -1, -1, 0, 1], ['tapete', 0, 1, 0, 0]]],
      ['Andar do quarto', [...chao(ret(-1, -1, 2, 3).filter(([i, k]) => i === 0 || k), 0, 'piso', 1), ...[1, 2].flatMap(l => volta(ret(-1, -1, 2, 3), l, 4, { '-1,1,0': J, '0,1,0': J, '0,1,1': J, '-1,-1,2': J })), ['cerca', -1, 1, 1, 2, 0], ['cerca', 0, 0, 1, 3, 0]]],
      ['Quarto da casa alta', [['cama', -1, 1, 1, 1], ['tapete', 0, 0, 1, 0]]],
      ['Telhado da casa alta', duasAguasZ(-1, -1, 3, 3, 9)],
      ['Quarto da casa baixa', [['cama', 3, 0, 0, 0], ['poltrona', 3, 1, 0, 3], ['tapete', 2, 1, 0, 0]]],
      ['Casa baixa', [0, 1].flatMap(l => volta(ret(2, 0, 2, 2), l, 0, l ? { '2,1,0': J, '3,1,0': J, '3,1,1': J, '3,0,1': J } : { '2,1,0': P, '3,1,0': J, '3,1,1': J, '2,0,2': P }))],
      ['Telhado da casa baixa', [...duasAguasZ(2, 0, 2, 2, 9), ['chamine', 3, 0, 2, 1, 9]]],
      ['Barco-casa', [...chao([[1, 3], [2, 3]], 0, 'casco').map(deLado), ['cascoproa', 3, 3, 0, 1, 0], ...volta([[1, 3], [2, 3]], 0, 0, { '1,3,0': J, '2,3,0': J, '2,3,1': P, '2,3,2': P, '1,3,3': J }), ['palafita', 2, 2, 0, 0, 0]]],
      ['Cabine do barco', [['cama', 1, 3, 0, 1], ['tapete', 2, 3, 0, 0]]],
      ['Teto e proa do barco', [['piso', 1, 3, 1, 0, 0], ['piso', 2, 3, 1, 0, 0], ['cadeira', 3, 3, 0, 1]]],
      ['Ponte', [['pontearco', -1, 2, G, 0, 4], ['pontearco', -1, 3, G, 0, 4]]],
      ['Outra margem', [...[-1, 0, 1, 2, 3].map(i => ['calcada', i, 4, G, 1, 1]), ...jardim(['canteiro', 0, 5], ['canteiro', 1, 5], ['canteiro', 2, 5], ['postinho', -2, 5], ['postinho', 4, 4], ['banco', 3, 5, 2], ['arvore', 5, 5], ['canoa', 0, 2], ['boia', 5, 3])]],
    ] },
    { nome: 'Riad de Marraquexe', lugar: 'Marrocos', curiosidade: 'Riad vem da palavra árabe para jardim: a casa é fechada para a rua e toda virada para o pátio com fonte.', mapa: 'palmeiral', etapas: [
      ['Fundação', [...chao(ANEL, 9), ['degrau', 1, 3, 0, 0, 9]]],
      ['Muros da rua', volta(ret(0, -1, 4, 4), 0, 9, { '1,2,0': P, '3,1,1': J, '0,0,3': J })],
      ['Arcos do pátio', [['mourisco', 1, 2, 0, 2, 11], ['mourisco', 2, 2, 0, 2, 11], ['mourisco', 1, -1, 0, 0, 11], ['mourisco', 2, -1, 0, 0, 11], ['cobogo', 0, 0, 0, 1, 11], ['mourisco', 0, 1, 0, 1, 11], ['mourisco', 3, 0, 0, 3, 11], ['mourisco', 3, 1, 0, 3, 11]]],
      ['Escada e quarto de baixo', [['escada', 0, 1, 0, 0, 9], ['cama', 0, 0, 0, 1], ['fogao', 3, -1, 0, 0], ['sofa', 3, 2, 0, 3], ['planta', 3, 1, 0, 0], ['tapete', 3, 2, 0, 0]]],
      ['Terraço', chao(ANEL.filter(([i, k]) => i || k !== 1), 9, 'piso', 1)],
      ['Pátio com fonte', [...jardim(['fonte', 1, 0], ['palmeira', 2, 1]), ['patio', 2, 0, G, 0, 11], ['patio', 1, 1, G, 0, 11]]],
      ['Quarto do terraço', [...volta(ret(0, -1, 4, 1), 1, 9, { '1,-1,0': J, '2,-1,0': J, '0,-1,0': P, '3,-1,0': P, '3,-1,1': J }), ['sofa', 1, -1, 1, 0], ['tapeteg', 1, -1, 1, 0], ['estante', 2, -1, 1, 0]]],
      ['Teto do quarto', [...chao(ret(0, -1, 4, 1), 11, 'piso', 2)]],
      ['Muretas', [...beira(ANEL, 1, 9, ['0,-1,2', '1,-1,2', '2,-1,2', '3,-1,2', '0,-1,3', '3,-1,1', '1,-1,0', '2,-1,0', '0,1,1', '0,1,3']), ['cerca', 0, 2, 1, 2, 9], ['parede', 0, 1, 1, 3, 9], ['cobogo', 0, 1, 1, 1, 9]]],
      ['Descanso', [['mesa', 0, 2, 1, 0], ['planta', 3, 2, 1, 0]]],
      ['Na rua', [['calcada', 1, 4, G, 1, 9], ['calcada', 2, 4, G, 1, 9], ['calcada', 0, 4, G, 1, 9], ...jardim(['lanternap', 0, 3], ['lanternap', 2, 3], ['arbusto', 4, 1])]],
    ] },
    { nome: 'Palácio no canal', lugar: 'Veneza, Itália', curiosidade: 'Os palácios de Veneza se apoiam em estacas de madeira cravadas na lama, e a porta principal dava para a água, para os barcos.', mapa: 'veneza', etapas: [
      ['Fundação', [...chao([...ret(0, 0, 4, 2), [5, 0], [5, 1]], 10), ...chao([[1, 2], [2, 2]], 10, 'palafita'), ['degrau', 1, -1, 0, 2, 10]]],
      ['Térreo de pedra branca', volta(ret(0, 0, 4, 2), 0, 10, { '1,1,0': A, '2,1,0': A, '0,1,0': J, '3,1,0': J, '3,1,1': P, '3,0,1': J, '0,0,3': J, '1,0,2': P })],
      ['Escada e depósito da água', [['escada', 2, 0, 0, 1, 10], ['barril', 0, 0, 0, 0], ['caixote', 0, 1, 0, 0]]],
      ['Andar nobre', [...chao(ret(0, 0, 4, 2).filter(([i, k]) => i !== 2 || k), 0, 'piso', 1), ...volta(ret(0, 0, 4, 2), 1, 4, { '1,1,0': 'mourisco', '2,1,0': 'mourisco', '0,1,0': J, '3,1,0': J, '3,1,1': J, '3,0,1': J, '0,0,3': J, '0,1,3': J, '2,0,2': J }), ['cerca', 3, 0, 1, 3, 10], ['cerca', 2, 1, 1, 2, 10]]],
      ['Salões', [['mesona', 3, 0, 1, 0], ['piano', 0, 0, 1, 0], ['sofa', 0, 1, 1, 1], ['tapeteg', 1, 1, 1, 0]]],
      ['Balcão', [...chao([[1, 2], [2, 2]], 10, 'piso', 1), ...pil([[1, 3], [2, 3], [3, 3]], 10), ...beira([[1, 2], [2, 2]], 1, 10, ['1,2,2', '2,2,2'])]],
      ['Janelas do alto', [...volta(ret(0, 0, 4, 2), 2, 4, { '1,1,0': J, '2,1,0': J, '0,1,0': J, '3,1,0': J, '3,0,1': J, '3,1,1': J, '0,1,3': J, '1,0,2': J })]],
      ['Telhado', saia(0, 0, 4, 2, 3, 9)],
      ['Casa do outro lado', [...volta([[5, 0], [5, 1]], 0, 0, { '5,1,3': P, '5,1,0': J, '5,0,1': J, '5,1,1': J })]],
      ['Quarto do outro lado', [['cama', 5, 0, 0, 0], ['tapete', 5, 1, 0, 0]]],
      ['Cobertura do outro lado', [['piso', 5, 0, 1, 0, 0], ['piso', 5, 1, 1, 0, 0], ...beira([[5, 0], [5, 1]], 1, 3).map(p => ['platibanda', ...p.slice(1)])]],
      ['Pontes', [['ponte', 4, 1, G, 1, 10]]],
      ['No canal', jardim(['gondola', 0, 3], ['gondola', 3, 3], ['gondola', 4, 5], ['barco', 1, 5], ['boia', -2, 3], ['canteiro', 2, -1], ['postinho', 3, -1])],
    ] },
    { nome: 'Castelo na ilhota', lugar: 'Terras Altas, Escócia', curiosidade: 'O castelo de Eilean Donan fica numa ilhota onde se encontram três braços de mar. Ele foi reconstruído entre 1912 e 1932.', mapa: 'brumas', etapas: [
      ['Fundação', chao([...ret(-2, -2, 6, 1), ...ret(-2, -1, 1, 3), ...ret(3, -1, 1, 3), ...ret(-2, 2, 6, 1), ...ret(0, -1, 2, 2), [2, -1], [2, 0], [2, 1]], 1).concat([['degrau', 1, 1, 0, 2, 1], ['degrau', -1, 1, 0, 1, 1]])],
      ['Muralha', [...[-1, 0, 1, 2].flatMap(i => [['parede', i, 2, 0, 0, 1], ['parede', i, -2, 0, 2, 1]]), ...[-1, 0, 1].flatMap(k => [['parede', -2, k, 0, 3, 1], [k === 0 ? 'portao' : 'parede', 3, k, 0, 1, 1]])]],
      ['Escada e mantimentos', [['escada', 2, 1, 0, 2, 1], ['barril', 3, -1, 0, 0], ['caixote', -2, -1, 0, 0]]],
      ['Torres da frente', [...torre(-2, 2, [0, 1], 1, { 0: { '-2,2,1': P }, 1: { '-2,2,0': J, '-2,2,1': P } }), ...torre(3, 2, [0, 1], 1, { 0: { '3,2,3': P, '3,2,2': P }, 1: { '3,2,0': J, '3,2,1': J, '3,2,3': P } }), ...chao([[-2, 2], [3, 2]], 1, 'piso', 1), ...chao([[-2, 2], [3, 2]], 1, 'piso', 2), ...beira([[-2, 2]], 2, 1).map(ameia), ...beira([[3, 2]], 2, 1).map(ameia)]],
      ['Torres de trás', [...torre(-2, -2, [0, 1, 2], 1, { 0: { '-2,-2,1': P }, 1: { '-2,-2,0': J }, 2: { '-2,-2,0': J, '-2,-2,1': J } }), ...torre(3, -2, [0, 1, 2], 1, { 0: { '3,-2,3': P }, 1: { '3,-2,1': J }, 2: { '3,-2,0': J, '3,-2,1': J, '3,-2,3': J } }), ['piramide', -2, -2, 3, 0, 1], ['piramide', 3, -2, 3, 0, 1]]],
      ['Passarela', [...chao(ret(-1, 2, 4, 1), 1, 'piso', 1), ...[-1, 0, 1, 2].map(i => ['ameia', i, 2, 1, 0, 1]), ...[-1, 0, 1].map(i => ['cerca', i, 2, 1, 2, 1])]],
      ['Lareira e mesa', [['lareira', 0, -1, 0, 0], ['mesona', 1, -1, 0, 0]]],
      ['Casa do senhor', [...volta(ret(0, -1, 2, 2), 0, 1, { '1,0,1': P, '0,0,0': J, '1,0,0': J })]],
      ['Andar de cima da casa', [...volta(ret(0, -1, 2, 2), 1, 6, { '0,0,0': J, '1,0,0': J, '1,-1,1': J, '1,0,1': J, '0,0,3': J }), ...duasAguas(0, -1, 2, 2, 1)]],
      ['Ponte e lago', [['pontearco', 4, 0, G, 1, 1], ['pontearco', 5, 0, G, 1, 1], ...jardim(['barco', 5, 3], ['canoa', 4, 5], ['bandeira', 0, 1], ['tocha', -1, -1], ['poco', -1, 0])]],
    ] },
  ];
  FASES.forEach((f, n) => { f.mapa = f.mapa ? Pecas.MAPAS.find(m => m.id === f.mapa) : Pecas.MAPAS[n]; f.etapas = f.etapas.map(([nome, ps]) => ({ nome, pecas: ps.map(([t, i, k, l, r, m = 0]) => ({ t, i, k, l, r, m })) })); });

  // nestas o giro faz parte do desenho; nas outras (parede, mesa, poço...) tanto faz o lado
  const EXATAS = ['telhado', 'canto', 'vale', 'empena', 'rampa', 'rampainv', 'fundtri', 'pisotri', 'escada', 'cantoescada', 'degrau', 'calcadacurva', 'cascoproa'], RETAS = ['calcada', 'ponte', 'pontearco', 'paredediag', 'cercadiag'];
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
