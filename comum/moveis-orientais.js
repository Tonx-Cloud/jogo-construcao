// Móveis orientais, separados por país para não misturar. Carregar depois de moveis-apoio.js e antes de materiais.js.
// De onde é cada peça e a fonte: docs/moveis-de-apoio.md. Sem letra em quadro nem lanterna: escrita inventada seria erro.
(function () {
  const { FORMAS, PECAS, CATEGORIAS } = Pecas, { mistura, escuro, cx, bl, cil, torno, argola, recorte, redondo, em, vara, tampo, brilho } = Pecas.FERRAMENTAS, G = Math.PI / 2, PI = Math.PI;
  const V = Pecas.VARIANTES, var_ = (o, t) => o.variante || V[t][0], PAPEL = '#fff1cf', LACA = '#3b2430', MADEIRA = '#7a4a38', MEL = '#c08a58', FERRO = '#3d3550', ANIL = '#3f5f9e', CARMIM = '#c9423f', OURO = '#e6b957', FOLHA = '#5fae6a', FOLHA2 = '#3f8f5f', BAMBU = '#8dbb5a';

  Object.assign(V, {
    ofuro: [{ nome: 'Madeira clara' }],
    andon: [{ nome: 'Quadrada' }, { nome: 'Redonda', redonda: true }],
    lanternajapao: [{ nome: 'Papel branco', cor: PAPEL }, { nome: 'Papel vermelho', cor: '#f0604a' }],
    lanternachina: [{ nome: 'Vermelha', cor: '#e8402f' }, { nome: 'Dourada', cor: '#ffc24a' }],
    mesabaixa: [{ nome: 'Redonda, almofada azul', pano: ANIL }, { nome: 'Quadrada, almofada vermelha', pano: '#b8414a', quadrada: true }, { nome: 'Redonda, almofada verde', pano: '#5f8f6a' }],
    biombo: [{ nome: 'Cerejeira no dourado', fundo: '#ecc668', arte: 'cerejeira' }, { nome: 'Bambu no papel', fundo: '#f6ead0', arte: 'bambu' }, { nome: 'Ondas e sol', fundo: '#f3e3c4', arte: 'ondas' }],
    futon: [{ nome: 'Azul', pano: ANIL }, { nome: 'Vermelho', pano: '#b8414a' }, { nome: 'Verde', pano: '#5f8f6a' }],
    comodadegraus: [{ nome: 'Escura', corpo: '#5a3830', frente: '#74493a' }, { nome: 'Mel', corpo: '#a56a44', frente: '#c98f60' }],
    vasobambu: [{ nome: 'Vaso de barro', vaso: '#b5654a' }, { nome: 'Vaso azul', vaso: ANIL }, { nome: 'Vaso preto', vaso: LACA }],
    bonsai: [{ nome: 'Pinheirinho', arte: 'pinheiro' }, { nome: 'Cerejeira em flor', arte: 'cerejeira' }, { nome: 'Arranjo de flor', arte: 'flor' }],
    quadrorolo: [{ nome: 'Montanha', arte: 'montanha' }, { nome: 'Bambu', arte: 'bambu' }, { nome: 'Lua e galho', arte: 'lua' }],
    chajapones: [{ nome: 'Bule preto', bule: LACA }, { nome: 'Bule de barro', bule: '#b5533c' }], chachines: [{ nome: 'Porcelana', louca: '#fbfaff' }, { nome: 'Verde-jade', louca: '#a9d6bd' }],
  });

  // ---------- partes ----------
  const folha = (o, x, y, z, ry, rz, t, cor) => em(o, { x, y, z, ry, rz }, () => recorte(o, [[0, 0], [t * 0.35, -t * 0.11], [t, 0], [t * 0.35, t * 0.11]], 0.01, cor, { base: cor }));
  function bulelado(o, x, y, z, cor) { // bule japonês: o cabo reto sai de lado, em ângulo com o bico
    redondo(o, 0.085, cor, { x, y: y + 0.07, z, sy: 0.85 }); cil(o, 0.05, 0.055, 0.025, cor, { x, y: y + 0.145, z }); redondo(o, 0.016, cor, { x, y: y + 0.168, z }); vara(o, [x, y + 0.08, z + 0.05], [x, y + 0.13, z + 0.19], 0.017, cor, 6); vara(o, [x + 0.06, y + 0.07, z], [x + 0.14, y + 0.13, z], 0.014, cor, 5);
  }
  const copo = (o, x, y, z, cor, r = 0.035) => { cil(o, r, r * 0.8, r * 2, cor, { x, y: y + r, z }); cil(o, r * 0.8, r * 0.8, 0.004, '#9fc06a', { x, y: y + r * 2 + 0.001, z }); };
  function lampiao(o, x, y, z, w, h, redonda) { // caixa ou cilindro de papel com armação de madeira; os pés vão até o chão
    const a = o.est.acesa, m = '#5a3a38'; if (redonda) { cil(o, w / 2, w / 2, h, PAPEL, { x, y: y + h / 2, z, lados: 14, luz: a }); for (const q of [0, 0.5, 1]) cil(o, w / 2 + 0.012, w / 2 + 0.012, 0.025, m, { x, y: y + h * q, z, lados: 14 }); }
    else { cx(o, w, h, w, PAPEL, { x, y: y + h / 2, z, luz: a }); for (const q of [0, 1]) cx(o, w + 0.05, 0.035, w + 0.05, m, { x, y: y + h * q, z }); for (const q of [0.36, 0.68]) cx(o, w + 0.015, 0.014, w + 0.015, m, { x, y: y + h * q, z }); cx(o, 0.014, h, w + 0.016, m, { x, y: y + h / 2, z }); cx(o, w + 0.016, h, 0.014, m, { x, y: y + h / 2, z }); }
    for (let j = 0; j < 4; j++) { const g = G / 2 + j * G, d = redonda ? w / 2 + 0.012 : (w / 2 + 0.008) * Math.SQRT2; cx(o, 0.032, y + h, 0.032, m, { x: x + Math.sin(g) * d, y: (y + h) / 2, z: z + Math.cos(g) * d }); }
    brilho(o, x, y + h / 2, z, 1 + h);
  }
  function mesinha(o, w, d, h, cor) { tampo(o, w, d, 0.04, cor, { y: h - 0.02, r: 0.03, base: escuro(cor) }); for (const x of [-1, 1]) cx(o, 0.045, h - 0.04, d * 0.82, cor, { x: x * (w / 2 - 0.09), y: (h - 0.04) / 2, base: escuro(cor) }); cx(o, w - 0.2, 0.05, 0.03, cor, { y: h - 0.1 }); }
  const naParede = (o, fn) => em(o, { z: -0.16, ry: PI }, fn); // anexo do lado de dentro, virado para a sala
  function pendente(o, desenha) { // braço de madeira na parede; a lanterna fica solta na frente
    naParede(o, () => { cx(o, 0.09, 0.3, 0.05, MADEIRA, { y: 1.93, z: 0.02 }); cx(o, 0.045, 0.05, 0.36, MADEIRA, { y: 2.04, z: 0.2 }); vara(o, [0, 1.84, 0.04], [0, 2.02, 0.22], 0.018, MADEIRA); vara(o, [0, 1.84, 0.34], [0, 2.03, 0.34], 0.007, FERRO); desenha(0.34); }); brilho(o, 0, 1.64, -0.5, 1.15);
  }

  const N = {
    // ---------- Japão ----------
    andon(o) { const v = var_(o, 'andon'); lampiao(o, 0, 0.13, 0, 0.36, 0.62, v.redonda); cx(o, 0.34, 0.03, 0.34, '#5a3a38', { y: 0.07 }); },
    lanternajapao(o) { // gomos finos de bambu, aro escuro em cima e embaixo
      const v = var_(o, 'lanternajapao'), a = o.est.acesa; pendente(o, z => { torno(o, [[0.08, 0], [0.145, 0.05], [0.17, 0.14], [0.17, 0.26], [0.145, 0.35], [0.08, 0.4]], v.cor, { y: 1.44, z, lados: 14, luz: a }); for (let j = 1; j < 6; j++) argola(o, [0, 0.155, 0.171, 0.174, 0.171, 0.155][j], 0.005, mistura(v.cor, '#8a4a3a', 0.35), { y: 1.44 + j * 0.0667, z, rx: G, lados: 10 }); for (const y of [1.435, 1.845]) cil(o, 0.088, 0.088, 0.035, LACA, { y, z, lados: 12 }); });
    },
    mesabaixa(o) { // mesa de chão com quatro almofadas e chá servido
      const v = var_(o, 'mesabaixa'); if (v.quadrada) tampo(o, 0.8, 0.8, 0.05, MADEIRA, { y: 0.32, r: 0.05, base: escuro(MADEIRA) }); else cil(o, 0.45, 0.45, 0.05, MADEIRA, { y: 0.32, lados: 22 }); for (const x of [-0.26, 0.26]) for (const z of [-0.26, 0.26]) cx(o, 0.06, 0.3, 0.06, LACA, { x, y: 0.15, z });
      for (let j = 0; j < 4; j++) em(o, { x: Math.sin(j * G) * 0.7, z: Math.cos(j * G) * 0.7, ry: j * G }, () => { bl(o, 0.5, 0.1, 0.46, v.pano, { y: 0.05, r: 0.045, base: escuro(v.pano) }); redondo(o, 0.022, OURO, { y: 0.1 }); });
      bulelado(o, -0.05, 0.345, -0.05, LACA); for (const [x, z] of [[0.24, 0.14], [-0.24, -0.16], [0.1, -0.25]]) copo(o, x, 0.345, z, '#eef0e4');
    },
    biombo(o) { // seis folhas em zigue-zague, com a pintura passando de uma para a outra
      const v = var_(o, 'biombo'), n = 6, w = 0.315, g = 0.42, H = 1.3, passo = w * Math.cos(g), chato = (pts, k, p = {}) => recorte(o, pts, 0.006, k, { z: 0.018, base: k, ...p });
      const pinta = j => {
        if (v.arte === 'cerejeira') { const y = [0.5, 0.62, 0.74, 0.86, 0.98, 1.1]; vara(o, [-w / 2 + 0.02, y[j] - 0.055, 0.02], [w / 2 - 0.02, y[j] + 0.055, 0.02], 0.012 + (5 - j) * 0.004, MADEIRA); for (const [a, b, r] of [[-0.07, 0.1, 0.055], [0.07, 0.14, 0.045], [0.02, -0.07, 0.04]]) redondo(o, r, j % 2 ? '#ffb7c9' : '#fff0f2', { x: a, y: y[j] + b, z: 0.02, sz: 0.25 }); return; }
        if (v.arte === 'bambu') { if (j === 2) return; const x = j % 2 ? 0.05 : -0.05; for (let q = 0; q < 4; q++) cx(o, 0.032, 0.25, 0.008, q % 2 ? BAMBU : FOLHA, { x, y: 0.26 + q * 0.262, z: 0.018 }); for (const [y, r] of [[0.5, 0.5], [0.76, 2.6], [1.03, 0.35], [1.06, 2.75]]) em(o, { x, y, z: 0.006, rz: r }, () => chato([[0, 0], [0.04, -0.02], [0.1, 0], [0.04, 0.02]], FOLHA2)); return; }
        if (j === 4) em(o, { y: 1.02, z: 0.018, rx: G }, () => cil(o, 0.095, 0.095, 0.01, '#d9473c', { lados: 16 }));
        [['#a9c8e2', 0.5], ['#6f97cb', 0.38], [ANIL, 0.26]].forEach(([k, h], q) => { const s = (j + q) % 2 ? 0.05 : -0.05; chato([[-w / 2 + 0.02, 0.07], [w / 2 - 0.02, 0.07], [w / 2 - 0.02, h - s], [0, h + 0.05], [-w / 2 + 0.02, h + s]], k, { z: 0.017 + q * 0.004 }); }); };
      for (let j = 0; j < n; j++) em(o, { x: -0.72 + j * passo, z: -0.5, ry: j % 2 ? g : -g }, () => { cx(o, w, H, 0.022, LACA, { y: 0.04 + H / 2 }); cx(o, w - 0.035, H - 0.05, 0.006, v.fundo, { y: 0.04 + H / 2, z: 0.0115, base: mistura(v.fundo, '#c98a4a', 0.2) }); cx(o, w - 0.035, H - 0.05, 0.006, '#d9c7a4', { y: 0.04 + H / 2, z: -0.0115 }); cx(o, w - 0.02, 0.04, 0.02, LACA, { y: 0.02 }); pinta(j); });
    },
    futon(o) { // dois tatames, colchão de chão e uma lanterninha com livro, para ter onde apoiar as coisas
      const v = var_(o, 'futon'); for (const x of [-0.45, 0.45]) { cx(o, 0.88, 0.05, 1.8, '#cfcf8e', { x, y: 0.025, base: '#a9a86a' }); for (const s of [-1, 1]) cx(o, 0.05, 0.006, 1.8, '#3f6a55', { x: x + s * 0.414, y: 0.052 }); }
      bl(o, 1.04, 0.13, 1.66, '#fffaf0', { x: -0.32, y: 0.115, r: 0.055, base: '#e6dccf' }); bl(o, 1.1, 0.13, 1.08, v.pano, { x: -0.32, y: 0.185, z: 0.3, r: 0.06, base: escuro(v.pano) }); bl(o, 1.11, 0.05, 0.22, '#fffaf0', { x: -0.32, y: 0.245, z: -0.2, r: 0.024 }); for (const [x, z] of [[-0.62, 0.25], [-0.32, 0.5], [-0.02, 0.25], [-0.62, 0.72], [-0.02, 0.72]]) cx(o, 0.09, 0.008, 0.09, mistura(v.pano, '#ffffff', 0.55), { x, y: 0.252, z, ry: G / 2 }); bl(o, 0.52, 0.11, 0.27, '#ffffff', { x: -0.32, y: 0.225, z: -0.58, r: 0.05, base: '#ddd5e6' });
      lampiao(o, 0.6, 0.1, -0.6, 0.2, 0.32); cx(o, 0.3, 0.02, 0.24, LACA, { x: 0.6, y: 0.065, z: -0.22 }); cx(o, 0.13, 0.03, 0.17, '#c9574a', { x: 0.55, y: 0.09, z: -0.22, ry: 0.2 }); copo(o, 0.68, 0.075, -0.22, '#dfe8dc', 0.028);
    },
    comodadegraus(o) { // cada degrau é um gaveteiro; sobe da esquerda para a direita
      const v = var_(o, 'comodadegraus'), w = 0.4, u = 0.37; for (let j = 0; j < 4; j++) { const x = -0.6 + j * w, h = (j + 1) * u; cx(o, w, h, 0.52, v.corpo, { x, y: h / 2, z: -0.6, base: escuro(v.corpo) }); cx(o, w + 0.02, 0.035, 0.55, v.frente, { x, y: h + 0.01, z: -0.59 });
        for (let q = 0; q <= j; q++) { const y = u * (q + 0.5); cx(o, w - 0.05, u - 0.06, 0.02, v.frente, { x, y, z: -0.335 }); if ((q + j) % 3 === 2) { cx(o, 0.02, u - 0.07, 0.012, v.corpo, { x, y, z: -0.32 }); for (const s of [-0.05, 0.05]) cx(o, 0.02, 0.07, 0.015, FERRO, { x: x + s, y, z: -0.318 }); } else { cx(o, 0.13, 0.07, 0.012, FERRO, { x, y, z: -0.32 }); cx(o, 0.09, 0.016, 0.02, OURO, { x, y: y - 0.01, z: -0.308 }); } } }
      cil(o, 0.07, 0.05, 0.13, ANIL, { x: -0.2, y: 0.835, z: -0.6 }); redondo(o, 0.07, '#ffb7c9', { x: -0.2, y: 0.95, z: -0.6 });
    },
    vasobambu(o) { // touceira de colmos finos; as folhas saem dos nós
      const v = var_(o, 'vasobambu'); torno(o, [[0, 0], [0.17, 0], [0.24, 0.12], [0.25, 0.3], [0.2, 0.36], [0.22, 0.4], [0.17, 0.4], [0.16, 0.34], [0, 0.34]], v.vaso, { lados: 14 }); cil(o, 0.17, 0.17, 0.02, '#6b4350', { y: 0.345, lados: 10 });
      [[-0.07, 0.03, 1.5, -0.1], [0.06, 0.05, 1.28, 0.13], [0, -0.08, 1.68, 0.03], [0.1, -0.05, 1.05, 0.22], [-0.1, -0.05, 1.12, -0.2]].forEach(([x, z, h, d], j) => { const P = t => [x + d * t, 0.33 + (h - 0.33) * t, z * (1 + t)]; vara(o, P(0), P(1), 0.021, j % 2 ? BAMBU : '#a5cf70', 6); for (const t of [0.25, 0.5, 0.75]) { const [a, b, c] = P(t); cil(o, 0.027, 0.027, 0.018, FOLHA2, { x: a, y: b, z: c, lados: 6 }); } for (let q = 0; q < 5; q++) { const [a, b, c] = P(0.55 + q * 0.11); folha(o, a, b, c, q * 2.4 + j, q % 3 ? -0.35 : 0.3, 0.27, q % 2 ? FOLHA : FOLHA2); } });
    },
    bonsai(o) { // enfeite sobre uma mesinha baixa
      const v = var_(o, 'bonsai'); em(o, { z: -0.45 }, () => { mesinha(o, 0.86, 0.46, 0.42, MADEIRA); const Y = 0.42;
        if (v.arte === 'flor') { cil(o, 0.23, 0.17, 0.08, ANIL, { y: Y + 0.04, lados: 14 }); cil(o, 0.2, 0.2, 0.01, '#8fd6e0', { y: Y + 0.078, lados: 14 }); [[-0.2, 0.62], [0.2, 0.42], [0.32, 0.2]].forEach(([dx, dy], j) => { const x = -0.05, z = 0.04 * j; vara(o, [x, Y + 0.07, 0], [x + dx, Y + dy, z], 0.009, MADEIRA, 5); redondo(o, 0.06, ['#ffb7c9', '#fff0f2', CARMIM][j], { x: x + dx, y: Y + dy, z }); if (j < 2) redondo(o, 0.04, ['#ff9db5', '#ffd9e2'][j], { x: x + dx * 0.68, y: Y + dy * 0.72 + 0.03, z: 0.04 }); }); folha(o, -0.05, Y + 0.1, 0.03, 0.4, 0.7, 0.26, FOLHA2); folha(o, -0.05, Y + 0.1, 0.03, 2.6, 0.5, 0.22, FOLHA); return; }
        cx(o, 0.42, 0.075, 0.27, '#5b6f94', { y: Y + 0.05 }); for (const x of [-0.16, 0.16]) cx(o, 0.05, 0.02, 0.24, '#4a5a7c', { x, y: Y + 0.01 }); redondo(o, 0.15, '#7fa765', { y: Y + 0.075, sy: 0.25, sz: 0.75 });
        const t = [[-0.05, 0.08, 0], [0.04, 0.2, 0.02], [-0.04, 0.33, 0], [0.05, 0.46, 0]]; for (let j = 1; j < 4; j++) vara(o, [t[j - 1][0], Y + t[j - 1][1], t[j - 1][2]], [t[j][0], Y + t[j][1], t[j][2]], 0.038 - j * 0.007, '#7a4a3c', 6); vara(o, [0.04, Y + 0.2, 0.02], [0.22, Y + 0.27, 0.04], 0.014, '#7a4a3c', 5); vara(o, [-0.04, Y + 0.33, 0], [-0.2, Y + 0.38, 0.02], 0.013, '#7a4a3c', 5);
        const k = v.arte === 'cerejeira' ? ['#ffc4d4', '#f7a8c0', '#ffd9e2'] : ['#4f9a6a', '#3f8560', '#68b077']; [[0.24, 0.31, 0.12], [-0.21, 0.42, 0.12], [0.06, 0.53, 0.14], [-0.02, 0.45, 0.09], [0.13, 0.33, 0.08]].forEach(([x, y, r], j) => redondo(o, r, k[j % 3], { x, y: Y + y, z: 0.02, sy: 0.5 })); });
    },
    chajapones(o) {
      const v = var_(o, 'chajapones'); em(o, { z: -0.35 }, () => { mesinha(o, 0.9, 0.52, 0.36, MEL); cx(o, 0.62, 0.02, 0.36, LACA, { y: 0.37 }); bulelado(o, -0.12, 0.38, -0.05, v.bule); for (const [x, z] of [[0.12, 0.08], [0.22, -0.06], [0.07, -0.12]]) copo(o, x, 0.38, z, '#e8eadc'); cil(o, 0.045, 0.045, 0.11, '#c98f60', { x: -0.36, y: 0.415, z: 0.04 }); cil(o, 0.047, 0.047, 0.03, MADEIRA, { x: -0.36, y: 0.48, z: 0.04 }); });
      for (const x of [-0.32, 0.32]) bl(o, 0.5, 0.1, 0.46, ANIL, { x, y: 0.05, z: 0.45, r: 0.045, base: escuro(ANIL) });
    },
    quadrorolo(o) { // papel com moldura de tecido e varão embaixo; só desenho
      const v = var_(o, 'quadrorolo'); naParede(o, () => { cx(o, 0.62, 1.3, 0.014, '#8fa58a', { y: 1.34, z: 0.02, base: '#7a9078' }); cx(o, 0.48, 0.92, 0.008, '#fbf3df', { y: 1.36, z: 0.028, base: '#f1e2c2' }); for (const y of [0.83, 1.87]) cx(o, 0.48, 0.03, 0.006, OURO, { y, z: 0.028 }); for (const [y, r, w] of [[0.69, 0.028, 0.72], [1.99, 0.017, 0.66]]) vara(o, [-w / 2, y, 0.03], [w / 2, y, 0.03], r, MADEIRA, 8); for (const x of [-0.2, 0.2]) vara(o, [x, 1.99, 0.03], [0, 2.09, 0.02], 0.006, CARMIM);
        const z = 0.036, f = (pts, k, y = 0, p = 0) => recorte(o, pts, 0.004, k, { y, z: z + p, base: mistura(k, '#fbf3df', 0.45) }), bola = (x, y, r, k) => em(o, { x, y, z, rx: G }, () => cil(o, r, r, 0.005, k, { lados: 16, base: k }));
        if (v.arte === 'montanha') { bola(0.1, 1.66, 0.06, '#d9473c'); f([[-0.22, 0], [0.22, 0], [0.12, 0.16], [0.02, 0.34], [-0.03, 0.34], [-0.13, 0.15]], '#6f83b5', 1.18); f([[-0.057, -0.07], [-0.02, -0.04], [0.01, -0.08], [0.045, -0.05], [0.02, 0], [-0.03, 0]], '#ffffff', 1.522, 0.004); f([[-0.22, 0], [0.22, 0], [0.22, 0.26], [0.08, 0.2], [-0.06, 0.27], [-0.22, 0.19]], '#6fa27a', 0.95, 0.004); }
        else if (v.arte === 'bambu') { for (const [x, n] of [[-0.09, 4], [0.05, 3]]) { for (let q = 0; q < n; q++) cx(o, 0.034, 0.185, 0.005, q % 2 ? BAMBU : FOLHA, { x, y: 1.03 + q * 0.195, z }); for (let q = 1; q < n; q++) for (const r of [0.4, 2.7]) em(o, { x, y: 0.97 + q * 0.195, z: z + 0.004, rz: r }, () => recorte(o, [[0, 0], [0.05, -0.022], [0.12, 0], [0.05, 0.022]], 0.004, FOLHA2, { base: FOLHA2 })); } }
        else { bola(0.05, 1.6, 0.11, '#f2c65a'); vara(o, [-0.22, 1.1, z], [-0.02, 1.32, z], 0.012, MADEIRA); vara(o, [-0.02, 1.32, z], [0.18, 1.4, z], 0.008, MADEIRA); vara(o, [-0.06, 1.28, z], [-0.04, 1.52, z], 0.007, MADEIRA); for (const [x, y] of [[0.18, 1.41], [0.08, 1.37], [-0.04, 1.53], [-0.12, 1.22], [0, 1.31]]) redondo(o, 0.032, '#ff9db5', { x, y, z: z + 0.003, sz: 0.3 }); } });
    },

    ofuro(o) { // tina funda de tábuas em pé, aros de cobre, banquinho e balde para se lavar antes
      const k = '#d9a470', n = 16; cil(o, 0.6, 0.6, 0.02, '#8fd6e0', { x: 0.2, y: 0.6, z: -0.25, lados: n }); cil(o, 0.6, 0.6, 0.06, escuro(k), { x: 0.2, y: 0.03, z: -0.25, lados: n }); for (let j = 0; j < n; j++) { const a = (j + 0.5) / n * 2 * PI; cx(o, 0.252, 0.7, 0.05, j % 2 ? k : '#e6b683', { x: 0.2 + Math.sin(a) * 0.615, y: 0.35, z: -0.25 + Math.cos(a) * 0.615, ry: a }); } for (const y of [0.16, 0.54]) argola(o, 0.645, 0.014, '#c47a4a', { x: 0.2, y, z: -0.25, rx: G, lados: n });
      tampo(o, 0.32, 0.2, 0.035, k, { x: -0.62, y: 0.2, z: 0.6, r: 0.02 }); for (const x of [-0.12, 0.12]) cx(o, 0.03, 0.19, 0.18, escuro(k), { x: -0.62 + x, y: 0.095, z: 0.6 }); cil(o, 0.11, 0.09, 0.16, '#e6b683', { x: -0.2, y: 0.08, z: 0.68, lados: 10 }); cil(o, 0.095, 0.095, 0.01, '#8fd6e0', { x: -0.2, y: 0.157, z: 0.68, lados: 10 }); argola(o, 0.105, 0.008, '#c47a4a', { x: -0.2, y: 0.07, z: 0.68, rx: G, lados: 10 }); cx(o, 0.2, 0.03, 0.14, '#ffffff', { x: -0.62, y: 0.235, z: 0.6 });
    },

    // ---------- China ----------
    lanternachina(o) { // globo largo, tampas douradas e franja
      const v = var_(o, 'lanternachina'), a = o.est.acesa; pendente(o, z => { torno(o, [[0.09, 0], [0.19, 0.05], [0.235, 0.14], [0.235, 0.2], [0.19, 0.29], [0.09, 0.34]], v.cor, { y: 1.48, z, lados: 12, luz: a }); for (let j = 0; j < 3; j++) argola(o, 0.2, 0.006, OURO, { y: 1.65, z, ry: j * PI / 3, lados: 14, sx: 1.18, sy: 0.87 }); for (const y of [1.475, 1.835]) cil(o, 0.095, 0.095, 0.035, OURO, { y, z, lados: 12 }); redondo(o, 0.025, OURO, { y: 1.43, z }); cil(o, 0.018, 0.04, 0.17, CARMIM, { y: 1.33, z, lados: 6 }); });
    },
    chachines(o) { // bandeja de ripas que escorre a água, tigela com tampa e pires, bule de barro e xícaras pequenas
      const v = var_(o, 'chachines'), k = '#8a3f34'; em(o, { z: -0.3 }, () => { mesinha(o, 1.1, 0.56, 0.46, k); const Y = 0.46, y = Y + 0.055, b = '#a5523a'; cx(o, 0.76, 0.05, 0.4, '#a5694a', { y: Y + 0.025 }); for (let j = 0; j < 7; j++) cx(o, 0.7, 0.006, 0.03, '#5b382c', { y: Y + 0.052, z: -0.15 + j * 0.05 });
        cil(o, 0.085, 0.06, 0.014, v.louca, { x: 0.17, y: y + 0.007, z: 0.02, lados: 12 }); torno(o, [[0, 0], [0.035, 0], [0.05, 0.03], [0.075, 0.085]], v.louca, { x: 0.17, y: y + 0.014, z: 0.02 }); cil(o, 0.025, 0.066, 0.025, v.louca, { x: 0.17, y: y + 0.11, z: 0.02, lados: 12 }); cil(o, 0.02, 0.014, 0.018, v.louca, { x: 0.17, y: y + 0.13, z: 0.02 });
        redondo(o, 0.07, b, { x: -0.16, y: y + 0.055, z: -0.04, sy: 0.85 }); cil(o, 0.038, 0.042, 0.02, b, { x: -0.16, y: y + 0.115, z: -0.04 }); redondo(o, 0.014, b, { x: -0.16, y: y + 0.135, z: -0.04 }); vara(o, [-0.11, y + 0.05, -0.04], [-0.04, y + 0.1, -0.04], 0.011, b, 5); argola(o, 0.038, 0.009, b, { x: -0.24, y: y + 0.06, z: -0.04, lados: 9 }); for (const x of [-0.12, -0.02, 0.06]) copo(o, x, y, 0.12, v.louca, 0.022); });
      for (const x of [-0.3, 0.3]) { cil(o, 0.17, 0.17, 0.05, k, { x, y: 0.3, z: 0.42, lados: 12 }); cil(o, 0.15, 0.15, 0.035, CARMIM, { x, y: 0.34, z: 0.42, lados: 12 }); for (let j = 0; j < 4; j++) cx(o, 0.035, 0.28, 0.035, k, { x: x + Math.sin(j * G + G / 2) * 0.12, y: 0.14, z: 0.42 + Math.cos(j * G + G / 2) * 0.12 }); }
    },
  };
  Object.assign(FORMAS, N);

  // ---------- registros ----------
  Object.assign(PECAS, { andon: 'Lanterna de chão', lanternajapao: 'Lanterna de papel', mesabaixa: 'Mesa baixa', biombo: 'Biombo', futon: 'Futon no tatame', comodadegraus: 'Cômoda de degraus', vasobambu: 'Vaso de bambu', bonsai: 'Bonsai e flor', chajapones: 'Chá japonês', quadrorolo: 'Quadro de rolo', lanternachina: 'Lanterna chinesa', chachines: 'Chá chinês', ofuro: 'Tina de banho' });
  Pecas.MOVEIS_ORIENTAIS = Object.keys(N);
  const nova = (nome, ...pecas) => CATEGORIAS.push({ nome, pecas, cidade: true, pagina: 'Mundo' });
  nova('Japão', 'futon', 'ofuro', 'mesabaixa', 'chajapones', 'comodadegraus', 'biombo', 'andon', 'lanternajapao', 'quadrorolo', 'bonsai', 'vasobambu', 'lanternap', 'torii'); nova('China', 'lanternachina', 'chachines', 'vasobambu');
  for (const t of ['lanternajapao', 'lanternachina', 'quadrorolo']) { Pecas.FAMILIAS[t] = 'a'; Pecas.ALTURAS[t] = 1.5; } Pecas.PAREDE_LISA.push('quadrorolo');
  Pecas.FAMILIAS.vasobambu = 'v'; Pecas.NA_GRAMA.push('vasobambu'); for (const t of ['comodadegraus', 'biombo', 'vasobambu']) Pecas.ALTURAS[t] = 0.8;
})();
