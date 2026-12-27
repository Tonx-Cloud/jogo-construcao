// Móveis de apoio: escrivaninha, mesinhas e abajures. Carregar depois de moveis-comercio.js (usa as ferramentas dele) e antes de materiais.js.
// A cama, o beliche, a poltrona e o sofá ganham a mesinha como variante, dentro da mesma célula: não ocupa outra vaga nem tapa caminho.
// A variante 0 é o desenho de sempre, por isso casa guardada antes continua igual. Nunca trocar a ordem das variantes.
(function () {
  const { FORMAS, PECAS, CATEGORIAS } = Pecas, { mistura, escuro, cx, bl, cil, argola, redondo, em, vara, placa, tampo, brilho, cadeira } = Pecas.FERRAMENTAS, G = Math.PI / 2, PI = Math.PI;
  const V = Pecas.VARIANTES, var_ = (o, t) => o.variante || V[t][0];

  // ---------- partes ----------
  function abajur(o, x, y, z, t = 1) { // de mesa; acende só pela cor da cúpula
    const c = o.est.c, a = o.est.acesa; cil(o, 0.055 * t, 0.075 * t, 0.03, c.metal, { x, y: y + 0.015, z }); redondo(o, 0.055 * t, c.tecido2, { x, y: y + 0.075 * t, z }); cil(o, 0.012, 0.012, 0.12 * t, c.metal, { x, y: y + 0.16 * t, z, lados: 5 });
    cil(o, 0.075 * t, 0.135 * t, 0.17 * t, c.lampada, { x, y: y + 0.27 * t, z, lados: 12, luz: a }); brilho(o, x, y + 0.27 * t, z, 0.9);
  }
  function livro(o, x, y, z, ry, cor) { em(o, { x, y, z, ry }, () => { cx(o, 0.13, 0.03, 0.17, '#fff6e6', { y: 0.02, x: 0.004 }); cx(o, 0.14, 0.008, 0.18, cor, { y: 0.039 }); cx(o, 0.14, 0.008, 0.18, cor, { y: 0.004 }); }); }
  function caneca(o, x, y, z, cor) { cil(o, 0.04, 0.034, 0.07, cor, { x, y: y + 0.035, z }); cil(o, 0.032, 0.032, 0.004, '#7a4a34', { x, y: y + 0.071, z }); argola(o, 0.022, 0.007, cor, { x: x + 0.042, y: y + 0.036, z, lados: 6 }); }
  function criado(o, x, z, w) { // mesinha de cabeceira: gaveta, vão aberto, abajur e livro
    const c = o.est.c, d = 0.4, y = 0.52; for (const a of [-1, 1]) cx(o, 0.035, y, d - 0.03, c.movel, { x: x + a * (w / 2 - 0.0275), y: y / 2, z, base: c.movel2 });
    cx(o, w - 0.07, y - 0.08, 0.02, c.movel2, { x, y: 0.29, z: z - d / 2 + 0.03 }); cx(o, w - 0.05, 0.03, d - 0.05, c.movel2, { x, y: 0.1, z }); cx(o, w - 0.075, 0.17, d - 0.06, c.movel2, { x, y: 0.4, z });
    cx(o, w - 0.05, 0.16, 0.025, c.piso, { x, y: 0.4, z: z + d / 2 - 0.018 }); redondo(o, 0.022, c.metal, { x, y: 0.4, z: z + d / 2 + 0.01 }); tampo(o, w, d + 0.02, 0.035, c.movel, { x, y, z, r: 0.03, base: c.movel2 });
    cx(o, w * 0.5, 0.05, 0.2, c.flor, { x, y: 0.14, z: z + 0.04 }); abajur(o, x, y + 0.017, z - 0.075); livro(o, x, y + 0.018, z + 0.105, 0.25, c.tecido);
  }
  function redondinha(o, x, z, r, y = 0.55) { // mesinha de pé só, para sofá e poltrona
    const c = o.est.c; cil(o, r, r * 0.94, 0.04, c.movel, { x, y, z, lados: 16, base: c.movel2 }); cil(o, 0.028, 0.034, y, c.movel2, { x, y: y / 2, z }); cil(o, 0.05, r * 0.72, 0.045, c.movel2, { x, y: 0.024, z, lados: 12 });
  }

  // ---------- quem ganhou variante ----------
  const LADOS = [{ nome: 'Simples' }, { nome: 'Mesinha à direita', lado: 1 }, { nome: 'Mesinha à esquerda', lado: -1 }];
  Object.assign(V, {
    cama: [...LADOS, { nome: 'Duas mesinhas', lado: 2 }], beliche: LADOS, poltrona: LADOS, sofa: LADOS,
    luminaria: [{ nome: 'Coluna' }, { nome: 'Tripé', pe: 'tripe' }, { nome: 'Arco de leitura', pe: 'arco' }],
    escrivaninha: [{ nome: 'Da casa' }, { nome: 'Clara', corpo: '#e6bd90', topo: '#f2d6b0', frente: '#fff0dc', assento: '#6fa8a0' }, { nome: 'Escura', corpo: '#5b382c', topo: '#7a4c38', frente: '#8d5747', assento: '#7d2a42' }, { nome: 'Branca', corpo: '#e9e4f0', topo: '#c98a5f', frente: '#f7f4fb', assento: '#5b86c9' }],
    mesinhalateral: [{ nome: 'Abajur e café', em: 'abajur' }, { nome: 'Gaveta e livro', em: 'gaveta' }, { nome: 'Planta e livros', em: 'planta' }],
  });
  const antes = {}, com = (t, fn) => { antes[t] = FORMAS[t]; FORMAS[t] = o => { const v = o.variante; if (v && v !== V[t][0]) fn(o, v); else antes[t](o); }; };
  com('cama', (o, v) => { // a cama chega para o lado e abre 40 cm; com duas, as mesinhas são estreitas
    if (v.lado === 2) { antes.cama(o); for (const s of [-1, 1]) criado(o, s * 0.735, -0.66, 0.29); return; }
    o.dentro({ x: -v.lado * 0.12 }, () => antes.cama(o)); criado(o, v.lado * 0.685, -0.66, 0.39);
  });
  com('beliche', (o, v) => { o.dentro({ x: -v.lado * 0.12 }, () => antes.beliche(o)); criado(o, v.lado * 0.7, -0.66, 0.36); });
  com('poltrona', (o, v) => { const s = v.lado, c = o.est.c; o.dentro({ x: -s * 0.2 }, () => antes.poltrona(o)); redondinha(o, s * 0.65, -0.05, 0.23); abajur(o, s * 0.68, 0.57, -0.13, 0.95); caneca(o, s * 0.6, 0.57, 0.08, c.flor2); });
  com('sofa', (o, v) => { const s = v.lado, c = o.est.c; o.dentro({ x: -s * 0.215, sx: 0.755 }, () => antes.sofa(o)); redondinha(o, s * 0.735, -0.1, 0.205); abajur(o, s * 0.75, 0.57, -0.18, 0.95); livro(o, s * 0.72, 0.571, 0.02, s * 0.3, c.tecido2); });
  com('luminaria', (o, v) => {
    const c = o.est.c, a = o.est.acesa;
    if (v.pe === 'tripe') { for (let j = 0; j < 3; j++) { const g = j * 2 * PI / 3 + 0.5; vara(o, [Math.sin(g) * 0.33, 0, Math.cos(g) * 0.33], [Math.sin(g) * 0.03, 1.12, Math.cos(g) * 0.03], 0.024, c.movel, 6); } cil(o, 0.07, 0.07, 0.06, c.metal, { y: 1.12 }); cil(o, 0.27, 0.27, 0.37, c.lampada, { y: 1.32, lados: 18, luz: a }); for (const y of [1.155, 1.485]) cil(o, 0.277, 0.277, 0.025, c.tecido, { y, lados: 18 }); brilho(o, 0, 1.3, 0, 2.4); return; }
    cil(o, 0.21, 0.24, 0.07, c.pedra2, { x: -0.5, y: 0.035, z: -0.5, lados: 14 }); const q = [[-0.5, 0.06, -0.5], [-0.5, 1.1, -0.5], [-0.44, 1.5, -0.44], [-0.26, 1.76, -0.26], [0.0, 1.84, 0.0], [0.2, 1.72, 0.2]]; for (let j = 1; j < q.length; j++) vara(o, q[j - 1], q[j], 0.02, c.metal, 6);
    cil(o, 0.05, 0.24, 0.2, c.tecido2, { x: 0.2, y: 1.6, z: 0.2, lados: 16 }); cil(o, 0.225, 0.225, 0.02, c.lampada, { x: 0.2, y: 1.497, z: 0.2, lados: 16, luz: a }); redondo(o, 0.1, c.lampada, { x: 0.2, y: 1.48, z: 0.2, luz: a }); brilho(o, 0.2, 1.42, 0.2, 2);
  });

  // ---------- peças novas ----------
  const N = {
    escrivaninha(o) { // encosta em -z; a cadeira fica do lado de quem usa
      const v = var_(o, 'escrivaninha'), c = o.est.c, corpo = v.corpo || c.movel, topo = v.topo || c.movel, frente = v.frente || c.piso, z = -0.58, y = 0.76;
      tampo(o, 1.6, 0.56, 0.05, topo, { y, z, r: 0.05, base: escuro(topo) }); cx(o, 0.44, 0.68, 0.48, corpo, { x: 0.53, y: 0.4, z, base: escuro(corpo) }); cx(o, 0.05, 0.72, 0.48, corpo, { x: -0.72, y: 0.37, z, base: escuro(corpo) }); cx(o, 1.02, 0.3, 0.03, corpo, { x: -0.2, y: 0.57, z: -0.8, base: escuro(corpo) });
      for (let j = 0; j < 3; j++) { cx(o, 0.38, 0.19, 0.025, frente, { x: 0.53, y: 0.17 + j * 0.215, z: -0.335 }); cx(o, 0.12, 0.022, 0.022, c.metal, { x: 0.53, y: 0.19 + j * 0.215, z: -0.315 }); }
      const Y = y + 0.026; cx(o, 0.62, 0.008, 0.36, c.tecido2, { x: -0.16, y: Y + 0.004, z: -0.52 }); em(o, { x: -0.2, y: Y + 0.012, z: -0.51, ry: 0.12 }, () => { cx(o, 0.23, 0.006, 0.3, '#fffaf0'); for (let j = 0; j < 4; j++) cx(o, j === 3 ? 0.1 : 0.17, 0.002, 0.012, '#8a84a8', { x: j === 3 ? -0.035 : 0, y: 0.004, z: -0.09 + j * 0.045 }); });
      em(o, { x: 0.03, y: Y + 0.016, z: -0.48, ry: 0.5 }, () => cx(o, 0.014, 0.014, 0.17, c.tecido)); cil(o, 0.045, 0.04, 0.1, c.flor2, { x: 0.32, y: Y + 0.05, z: -0.7 }); for (const [a, b, k] of [[-0.015, 0.012, c.tecido], [0.018, 0, '#f2b33d'], [0, -0.016, '#5b86c9']]) vara(o, [0.32 + a, Y + 0.03, -0.7 + b], [0.32 + a * 2.6, Y + 0.17, -0.7 + b * 2.6], 0.006, k);
      const x = -0.63, a = o.est.acesa; cil(o, 0.085, 0.095, 0.025, c.metal, { x, y: Y + 0.012, z: -0.7, lados: 12 }); vara(o, [x, Y + 0.02, -0.7], [x - 0.04, Y + 0.24, -0.76], 0.011, c.metal); vara(o, [x - 0.04, Y + 0.24, -0.76], [x + 0.12, Y + 0.4, -0.62], 0.011, c.metal); redondo(o, 0.02, c.metal, { x: x - 0.04, y: Y + 0.24, z: -0.76 });
      em(o, { x: x + 0.15, y: Y + 0.37, z: -0.595, rx: -0.35, rz: 0.4 }, () => { cil(o, 0.035, 0.105, 0.12, c.tecido, { lados: 12 }); cil(o, 0.095, 0.095, 0.012, c.lampada, { y: -0.06, lados: 12, luz: a }); redondo(o, 0.045, c.lampada, { y: -0.07, luz: a }); }); brilho(o, x + 0.18, Y + 0.28, -0.56, 0.9);
      [[c.tecido, 0.25], [c.tecido2, 0.22], [c.flor, 0.26], [mistura(c.tecido2, '#ffffff', 0.4), 0.2]].forEach(([k, h], j) => cx(o, 0.05, h, 0.17, k, { x: 0.5 + j * 0.056, y: Y + h / 2, z: -0.72 })); cx(o, 0.03, 0.14, 0.15, c.metal, { x: 0.735, y: Y + 0.07, z: -0.72 });
      cadeira(o, { pe: escuro(corpo, 0.12), assento: v.assento || c.tecido, encosto: 'ripa' }, { x: -0.18, z: 0.08, ry: PI + 0.18 });
    },
    mesinhalateral(o) { // fica no canto -x -z da vaga: girando, encosta no sofá, na poltrona ou na cama do lado
      const v = var_(o, 'mesinhalateral'), c = o.est.c, x = -0.62, z = -0.6;
      if (v.em === 'gaveta') { criado(o, x, z, 0.46); return; }
      redondinha(o, x, z, 0.27);
      if (v.em === 'abajur') { abajur(o, x - 0.04, 0.57, z - 0.07, 1.1); caneca(o, x + 0.1, 0.57, z + 0.12, c.flor2); return; }
      cil(o, 0.09, 0.065, 0.13, c.vaso, { x: x - 0.03, y: 0.635, z: z - 0.07 }); for (let j = 0; j < 5; j++) redondo(o, 0.085, j % 2 ? c.folha : c.folha2, { x: x - 0.03 + (j ? Math.cos(j * 1.57) * 0.075 : 0), y: j ? 0.78 : 0.86, z: z - 0.07 + (j ? Math.sin(j * 1.57) * 0.075 : 0) }); redondo(o, 0.035, c.flor, { x: x + 0.03, y: 0.88, z }); livro(o, x + 0.09, 0.571, z + 0.12, 0.4, c.tecido); livro(o, x + 0.09, 0.614, z + 0.12, 0.15, c.tecido2);
    },
  };
  Object.assign(FORMAS, N);

  // ---------- registros ----------
  Object.assign(PECAS, { escrivaninha: 'Escrivaninha', mesinhalateral: 'Mesinha de canto' });
  Pecas.MOVEIS_APOIO = ['cama', 'beliche', 'poltrona', 'sofa', 'luminaria', 'escrivaninha', 'mesinhalateral'];
  const poe = (nome, depois, ...ts) => { const l = CATEGORIAS.find(c => c.nome === nome).pecas; l.splice(l.indexOf(depois) + 1, 0, ...ts); };
  poe('Sala', 'poltrona', 'mesinhalateral'); poe('Quarto', 'beliche', 'mesinhalateral', 'escrivaninha'); poe('Hotel', 'camahotel', 'mesinhalateral', 'escrivaninha');
  Pecas.ALTURAS.escrivaninha = 0.7;
})();
