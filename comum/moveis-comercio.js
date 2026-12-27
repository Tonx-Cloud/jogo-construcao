// Móveis de comércio: feirinha, barbearia, mercado, mesas de restaurante, bar e hotel. Carregar depois de pecas-cidade.js e antes de materiais.js.
// Receitas e medidas em docs/moveis-restaurante.md e docs/moveis-comercio.md. Frente = +z, chão = y 0, tudo numa célula de 2 x 2.
// Cor e estilo: Pecas.VARIANTES[tipo] = [{ nome, ... }]. O número da variante vai no campo `m` do save, que nos móveis sempre foi 0.
(function () {
  const T = THREE, { FORMAS, PECAS, CATEGORIAS } = Pecas, G = Math.PI / 2, PI = Math.PI;
  const ACO = '#c9c6dc', FERRO = '#4b4468', NEVE = '#f7f4fb', CREME = '#fff0dc', OURO = '#d9a94a', PRETO = '#2b2738', MADEIRA = '#b87650', MADEIRA2 = '#8d5747', ESCURA = '#5b382c', VIDRO = '#d6f0f4', LUZ = '#ffe6ae';
  const VERMELHO = '#d9453c', VERDE = '#3f8f5f', AZUL = '#5b86c9', AMARELO = '#f2b33d', VINHO = '#6b2338';
  const mistura = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString(), escuro = (cor, k = 0.22) => mistura(cor, '#2a2350', k);

  // ---------- ferramentas baratas ----------
  const pinta = (o, g, cor, p = {}) => o.por(g, cor, { base: p.luz || p.vidro ? cor : escuro(cor), ...p });
  const cx = (o, w, h, d, cor, p) => pinta(o, new T.BoxGeometry(w, h, d), cor, p); // 12 triângulos
  const bl = (o, w, h, d, cor, p = {}) => pinta(o, new T.RoundedBoxGeometry(w, h, d, 1, Math.min(p.r || 0.035, Math.min(w, h, d) * 0.49)), cor, p); // 108
  const cil = (o, r1, r2, h, cor, p = {}) => pinta(o, new T.CylinderGeometry(r1, r2, h, p.lados || 8), cor, p);
  const torno = (o, pts, cor, p = {}) => pinta(o, new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), p.lados || 12), cor, p); // pontos de baixo para cima
  const argola = (o, r, e, cor, p = {}) => pinta(o, new T.TorusGeometry(r, e, 4, p.lados || 12, p.arco || PI * 2), cor, p);
  const recorte = (o, pts, e, cor, p) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q))), { depth: e, bevelEnabled: false }); g.translate(0, 0, -e / 2); return pinta(o, g, cor, p); };
  const redondo = (o, r, cor, p) => { const g = new T.IcosahedronGeometry(r, 0), n = g.attributes.normal, q = g.attributes.position; for (let i = 0; i < n.count; i++) n.setXYZ(i, q.getX(i) / r, q.getY(i) / r, q.getZ(i) / r); return pinta(o, g, cor, p); }; // bolinha de 20 triângulos com sombra lisa
  function em(o, p, fn) { // desenha fn em outro lugar, girado ou inclinado
    const L = [o.partes, o.luzes, o.vidros], n = L.map(l => l.length); fn(o);
    const m = new T.Matrix4().compose(new T.Vector3(p.x || 0, p.y || 0, p.z || 0), new T.Quaternion().setFromEuler(new T.Euler(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ')), new T.Vector3(1, 1, 1));
    L.forEach((l, j) => { for (const g of l.slice(n[j])) g.applyMatrix4(m); }); return o;
  }
  function vara(o, a, b, e, cor, lados) { // barra de um ponto ao outro
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), n = d.length(), g = lados ? new T.CylinderGeometry(e, e, n, lados).rotateX(G) : new T.BoxGeometry(e * 2, e * 2, n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize())); const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return pinta(o, g, cor);
  }
  const quinas = (w, h, r, vivas = []) => { // retângulo de cantos redondos; vivas = cantos que ficam retos (0 = direita alta, 1 = esquerda alta, 2 = esquerda baixa, 3 = direita baixa)
    const p = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([x, y, q]) => { if (vivas.includes(q)) return p.push([x * w / 2, y * h / 2]); for (let j = 0; j < 3; j++) { const a = q * G + j * G / 2; p.push([x * (w / 2 - r) + Math.cos(a) * r, y * (h / 2 - r) + Math.sin(a) * r]); } }); return p; };
  const placa = (o, w, h, e, r, cor, p) => recorte(o, quinas(w, h, r), e, cor, p); // em pé, de frente para z
  const tampo = (o, w, d, e, cor, { x = 0, y = 0, z = 0, r = 0.06, vivas, ...p } = {}) => em(o, { x, y, z, rx: -G }, () => recorte(o, quinas(w, d, r, vivas), e, cor, { base: cor, ...p }));
  const brilho = (o, x, y, z, t) => { if (o.est.acesa) o.brilhos.push([x, y, z, t]); };
  const sorte = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

  Pecas.FERRAMENTAS = { mistura, escuro, pinta, cx, bl, cil, torno, argola, recorte, redondo, em, vara, placa, tampo, brilho, cadeira }; // moveis-apoio.js usa as mesmas

  // ---------- variantes ----------
  const LUGARES = [
    { nome: 'Madeira', pe: MADEIRA2, mesa: '#c98a5f', assento: MADEIRA, encosto: 'ripa' },
    { nome: 'Boteco amarelo', pe: '#dd9a2a', mesa: AMARELO, assento: AMARELO, encosto: 'chapa' },
    { nome: 'Boteco vermelho', pe: '#b5352f', mesa: VERMELHO, assento: VERMELHO, encosto: 'chapa' },
    { nome: 'Colchoada', pe: '#6d4040', mesa: '#a5694a', assento: '#d9576c', encosto: 'fofo' },
    { nome: 'Imperial', pe: '#a97c34', mesa: '#5b382c', assento: VINHO, encosto: 'imperial', toalha: '#fbf6ec', faixa: VINHO },
    { nome: 'Plástico branco', pe: '#dcd6e6', mesa: NEVE, assento: NEVE, encosto: 'chapa' },
  ];
  const V = Pecas.VARIANTES = Pecas.VARIANTES || {};
  Object.assign(V, {
    mesa2: LUGARES, mesa4: LUGARES, mesaponta: LUGARES, mesalonga: LUGARES,
    mesaredonda: [{ nome: 'Toalha branca', pano: '#fbf6ec', topo: VINHO, lugar: 4 }, { nome: 'Toalha vinho', pano: '#7d2a42', topo: '#fbf6ec', lugar: 4 }, { nome: 'Toalha verde', pano: '#5fa583', topo: '#fff6e6', lugar: 0 }, { nome: 'Toalha rosa', pano: '#e98a9a', topo: '#fff6e6', lugar: 3 }],
    balcaobar: [{ nome: 'Madeira', corpo: MADEIRA2, painel: MADEIRA, topo: '#d9a273', metal: OURO }, { nome: 'Lanchonete', gomos: true, corpo: '#fff3e0', painel: VERMELHO, topo: '#2fb5a8', metal: ACO }, { nome: 'Com prateleira de copos', copos: true, corpo: '#3a2a3c', painel: '#54394a', topo: '#7a5140', metal: OURO }, { nome: 'Boteco de azulejo', azulejo: true, corpo: '#2f7d5c', painel: '#46a07a', topo: '#f4ead5', metal: ACO }],
    banquetas: [{ nome: 'Giratória', assento: VERMELHO, pe: ACO }, { nome: 'De madeira, quatro pés', quatro: true, assento: '#c98a5f', pe: ESCURA }, { nome: 'Com encosto', encosto: true, assento: '#3a3140', pe: OURO }, { nome: 'Tonel com almofada', tonel: true, assento: '#2fb5a8', pe: ACO }],
    cabine: [{ nome: 'Vermelha', pano: VERMELHO, corpo: '#fff3e0', mesa: '#fdf3e4', metal: ACO }, { nome: 'Verde-água', pano: '#2fb5a8', corpo: '#fff3e0', mesa: '#fdf3e4', metal: ACO }, { nome: 'Caramelo', pano: '#c47a3c', corpo: ESCURA, mesa: '#a5694a', metal: OURO }, { nome: 'Vinho', pano: '#7d2a42', corpo: '#4a2f3a', mesa: '#6b4a3a', metal: OURO }],
    estufa: [{ nome: 'Vermelha', corpo: VERMELHO, faixa: '#ffd25a' }, { nome: 'Inox', corpo: '#aaa7c2', faixa: NEVE }, { nome: 'Verde', corpo: '#2f7d5c', faixa: '#f4ead5' }],
    geladeirabar: [{ nome: 'Vermelha', corpo: VERMELHO, letreiro: '#fff3e0' }, { nome: 'Branca', corpo: NEVE, letreiro: '#8fd8ee' }, { nome: 'Preta', corpo: '#3a3550', letreiro: AMARELO }, { nome: 'Azul', corpo: AZUL, letreiro: '#fff3e0' }],
    bufe: [{ nome: 'Madeira', corpo: MADEIRA2, painel: MADEIRA }, { nome: 'Inox', corpo: '#9b98b5', painel: ACO }, { nome: 'Verde', corpo: '#2f7d5c', painel: '#4f9a6a' }],
    cardapio: [{ nome: 'Madeira', moldura: MADEIRA, quadro: '#3b4a45' }, { nome: 'Vermelho', moldura: VERMELHO, quadro: PRETO }, { nome: 'Azul', moldura: AZUL, quadro: PRETO }],
    recepcaohotel: [{ nome: 'Mármore e dourado', corpo: '#1f4a5c', ripa: OURO, topo: '#f7f4ee' }, { nome: 'Madeira', corpo: MADEIRA2, ripa: '#c98a5f', topo: '#e6bd90' }, { nome: 'Clara', corpo: '#efe4d6', ripa: '#9fbcc4', topo: '#8c5a44' }],
    camahotel: [{ nome: 'De casal', faixa: '#2b6078', cabeceira: '#8fb0bb' }, { nome: 'Duas de solteiro', duas: true, faixa: '#7d2a42', cabeceira: '#b98a72' }, { nome: 'Cabeceira larga e banco', larga: true, faixa: OURO, cabeceira: '#6b4a3a' }],
    carrinhomalas: [{ nome: 'Dourado', tubo: OURO, carpete: '#a8323c' }, { nome: 'Inox', tubo: ACO, carpete: '#3b6d9a' }],
    barraca: [{ nome: 'Frutas', pano: '#e2504c', carga: 'frutas' }, { nome: 'Verduras', pano: '#5fae5a', carga: 'verduras' }, { nome: 'Flores', pano: '#f2b33d', carga: 'flores' }, { nome: 'Queijos', pano: '#6f93d6', carga: 'queijos' }, { nome: 'Temperos', pano: '#e98440', carga: 'temperos' }],
    barracapastel: [{ nome: 'Amarela', pano: '#f2b33d', outra: '#fff6e6', placa: VERMELHO }, { nome: 'Vermelha', pano: '#e2504c', outra: '#fff6e6', placa: '#f2a92e' }],
    caixasfruta: [{ nome: 'Sortida', cores: ['#f28c2e', '#e2504c', '#8cc152'] }, { nome: 'Laranja', cores: ['#f28c2e', '#f59c3c', '#f28c2e'] }, { nome: 'Tomate', cores: ['#e0402f', '#ea5a3c', '#e0402f'] }, { nome: 'Banana', cores: ['#ffd34d', '#f7c63a', '#d9d24a'], banana: true }, { nome: 'Melancia', cores: ['#3f9a4f', '#58b05a', '#3f9a4f'], grande: true }],
    balanca: [{ nome: 'Branca', corpo: NEVE, mesa: MADEIRA }, { nome: 'Vermelha', corpo: VERMELHO, mesa: '#8d5747' }],
    carrocacaldo: [{ nome: 'Verde', corpo: '#4fa45c', pano: '#5fae5a' }, { nome: 'Azul', corpo: '#5b86c9', pano: '#6f93d6' }, { nome: 'Vermelha', corpo: '#d9574c', pano: '#e2504c' }],
    cadeirabarbeiro: [{ nome: 'Caramelo', couro: '#b8692a' }, { nome: 'Preta', couro: '#3a3440' }, { nome: 'Vinho', couro: '#84303f' }],
    espelhobarbeiro: [{ nome: 'De moldura', madeira: '#5a3526' }, { nome: 'Redondo', redondo: true, madeira: '#f3ece6' }, { nome: 'Em arco', arco: true, madeira: '#c99a42' }],
    carrinhobarbeiro: [{ nome: 'Preto', corpo: '#35303d' }, { nome: 'Branco', corpo: NEVE }, { nome: 'Vermelho', corpo: '#b5352f' }],
    gondolamercado: [{ nome: 'Mercearia', carga: ['#e2504c', '#f2b33d', '#5fae5a', '#fff3dc'], latas: true }, { nome: 'Limpeza', carga: ['#6f93d6', '#8fd0c4', '#f7f4fb', '#ff8f9e'], frascos: true }, { nome: 'Bebidas', carga: ['#3f8f5f', '#b5352f', '#e98440', '#5b86c9'], latas: true, frascos: true }, { nome: 'Papelaria', carga: ['#7f9fd6', '#ff8f9e', '#ffe08a', '#8fd0c4'] }],
    checkout: [{ nome: 'Azul', faixa: '#2f6fb0' }, { nome: 'Verde', faixa: '#3fae7a' }, { nome: 'Vermelho', faixa: '#d9453c' }],
    carrinhocompras: [{ nome: 'Vermelho', punho: VERMELHO }, { nome: 'Azul', punho: '#2f6fb0' }, { nome: 'Verde', punho: '#3fae7a' }],
    expositorgiro: [{ nome: 'Cartões', cores: ['#ff8f9e', '#ffe08a', '#8fd0c4', '#7f9fd6'], topo: '#e2504c' }, { nome: 'Livrinhos', cores: ['#d9576c', '#4a6fc0', '#4f9a6a', '#f2b33d'], topo: '#8d5747' }],
  });

  // ---------- mesas ----------
  function cadeira(o, v, p) { // assento a 0,48; encosto em -z
    em(o, p, () => {
      const alto = v.encosto === 'imperial' ? 1.2 : 0.95, e = 0.022;
      for (const x of [-0.185, 0.185]) { cx(o, e * 2, 0.45, e * 2, v.pe, { x, y: 0.225, z: 0.18 }); cx(o, e * 2, alto - 0.06, e * 2, v.pe, { x, y: (alto - 0.06) / 2, z: -0.19 }); }
      if (v.encosto === 'fofo' || v.encosto === 'imperial') tampo(o, 0.45, 0.45, 0.12, v.assento, { y: 0.44, r: 0.08, base: escuro(v.assento) }); else tampo(o, 0.44, 0.44, 0.055, v.assento, { y: 0.455, r: 0.07, base: escuro(v.assento) });
      if (v.encosto === 'ripa') for (const y of [0.7, 0.88]) cx(o, 0.42, 0.11, 0.04, v.assento, { y, z: -0.19 });
      if (v.encosto === 'chapa') placa(o, 0.43, 0.27, 0.035, 0.09, v.assento, { y: 0.8, z: -0.19 });
      if (v.encosto === 'fofo') placa(o, 0.44, 0.38, 0.1, 0.09, v.assento, { y: 0.79, z: -0.18 });
      if (v.encosto === 'imperial') { const arco = (w, h, y0) => [[-w / 2, y0], [w / 2, y0], [w / 2, h - 0.12], [w * 0.3, h - 0.03], [0, h], [-w * 0.3, h - 0.03], [-w / 2, h - 0.12]]; recorte(o, arco(0.46, 1.2, 0.56), 0.05, v.pe, { z: -0.2 }); recorte(o, arco(0.37, 1.14, 0.62), 0.07, v.assento, { z: -0.175 }); }
    });
  }
  // pano por cima do tampo, com caimento curto; vivas = ponta que emenda na outra metade
  const toalha = (o, v, w, d, x, vivas) => { tampo(o, w, d, 0.24, v.toalha, { x, y: 0.665, r: 0.05, vivas, base: escuro(v.toalha, 0.12) }); cx(o, w + 0.004, 0.012, d * 0.3, v.faixa, { x: x - 0.002, y: 0.79, base: v.faixa }); };
  function lugar(o, x, z, v) { cil(o, 0.085, 0.07, 0.014, v.toalha ? '#e6c98a' : v.mesa === NEVE ? '#8fd0c4' : '#fffaf2', { x, y: 0.8, z, lados: 8, base: '#e8dccf' }); }
  const V0 = o => o.variante || null, var_ = (o, t) => V0(o) || V[t][0];

  const N = {
    mesa2(o) {
      const v = var_(o, 'mesa2'); if (v.toalha) toalha(o, v, 0.72, 0.72, 0); else tampo(o, 0.72, 0.72, 0.06, v.mesa, { y: 0.74, r: 0.1, base: escuro(v.mesa) });
      cil(o, 0.045, 0.045, 0.7, v.pe, { y: 0.36 }); cil(o, 0.08, 0.24, 0.05, v.pe, { y: 0.03, lados: 10 });
      cadeira(o, v, { z: 0.62, ry: PI }); cadeira(o, v, { z: -0.62 }); cil(o, 0.05, 0.035, 0.1, '#c8644e', { y: 0.83, lados: 6 }); redondo(o, 0.075, '#68b077', { y: 0.92 });
    },
    mesa4(o) {
      const v = var_(o, 'mesa4'); if (v.toalha) toalha(o, v, 1.06, 0.72, 0); else tampo(o, 1.06, 0.72, 0.065, v.mesa, { y: 0.74, r: 0.08, base: escuro(v.mesa) });
      for (const x of [-0.44, 0.44]) for (const z of [-0.27, 0.27]) cx(o, 0.06, 0.72, 0.06, v.pe, { x, y: 0.36, z });
      for (const x of [-0.255, 0.255]) { cadeira(o, v, { x, z: 0.63, ry: PI }); cadeira(o, v, { x, z: -0.63 }); }
      cx(o, 0.1, 0.1, 0.07, v.assento === VERMELHO ? AMARELO : '#d9576c', { x: -0.07, y: 0.82 }); cil(o, 0.025, 0.035, 0.15, '#fff3dc', { x: 0.06, y: 0.84, lados: 6 });
    },
    mesaponta(o) { // cabeceira em -x; em +x emenda com outra ponta ou com a mesa comprida
      const v = var_(o, 'mesaponta'); if (v.toalha) toalha(o, v, 1, 0.76, 0.5, [0, 3]); else tampo(o, 1, 0.76, 0.065, v.mesa, { x: 0.5, y: 0.74, r: 0.12, vivas: [0, 3], base: escuro(v.mesa) });
      for (const z of [-0.29, 0.29]) cx(o, 0.07, 0.72, 0.07, v.pe, { x: 0.12, y: 0.36, z }); cx(o, 0.86, 0.05, 0.05, v.pe, { x: 0.55, y: 0.66 });
      cadeira(o, v, { x: 0.52, z: 0.65, ry: PI }); cadeira(o, v, { x: 0.52, z: -0.65 }); cadeira(o, v, { x: -0.27, ry: G }); lugar(o, 0.2, 0, v); lugar(o, 0.52, 0.22, v); lugar(o, 0.52, -0.22, v);
    },
    mesalonga(o) { // emenda em +x
      const v = var_(o, 'mesalonga'); if (v.toalha) toalha(o, v, 1.2, 0.76, 0.4, [0, 3]); else tampo(o, 1.2, 0.76, 0.065, v.mesa, { x: 0.4, y: 0.74, r: 0.08, vivas: [0, 3], base: escuro(v.mesa) });
      for (const z of [-0.29, 0.29]) cx(o, 0.07, 0.72, 0.07, v.pe, { x: -0.08, y: 0.36, z }); cx(o, 1.06, 0.05, 0.05, v.pe, { x: 0.45, y: 0.66 });
      for (const x of [0.12, 0.66]) { cadeira(o, v, { x, z: 0.65, ry: PI }); cadeira(o, v, { x, z: -0.65 }); }
      cil(o, 0.05, 0.06, 0.16, '#8fd0c4', { x: 0.4, y: 0.85, lados: 6 }); for (const [x, z, k] of [[0.35, 0.03, '#ff8f9e'], [0.45, -0.02, '#ffe08a']]) redondo(o, 0.065, k, { x, y: 0.98, z });
    },
    mesaredonda(o) {
      const v = var_(o, 'mesaredonda'), n = 24, saia = new T.LatheGeometry([[0.6, 0.02], [0.51, 0.45], [0.47, 0.72], [0.45, 0.765]].map(q => new T.Vector2(...q)), n), p = saia.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + 0.07 * Math.sin(Math.atan2(z, x) * 8) * (1 - p.getY(i) / 0.765); p.setX(i, x * k); p.setZ(i, z * k); } saia.computeVertexNormals();
      pinta(o, saia, v.pano, { base: escuro(v.pano, 0.2) }); cil(o, 0.45, 0.45, 0.02, v.pano, { y: 0.76, lados: 16, base: v.pano }); em(o, { y: 0.772, ry: PI / 4 }, () => cx(o, 0.5, 0.012, 0.5, v.topo, { base: v.topo }));
      const c = LUGARES[v.lugar]; for (let g = 0; g < 4; g++) cadeira(o, c, { x: Math.sin(g * G) * 0.65, z: Math.cos(g * G) * 0.65, ry: g * G + PI });
      cil(o, 0.07, 0.09, 0.03, OURO, { y: 0.79 }); cil(o, 0.028, 0.03, 0.15, '#fffaf0', { y: 0.87, lados: 6 }); cil(o, 0.004, 0.022, 0.07, '#ffb347', { y: 0.98, lados: 5, luz: true }); brilho(o, 0, 0.98, 0, 0.7);
    },
    cabine(o) {
      const v = var_(o, 'cabine');
      for (const s of [-1, 1]) em(o, { ry: s > 0 ? 0 : PI }, () => { // sofá em +z, de frente para a mesa
        cx(o, 1.4, 0.34, 0.5, v.corpo, { y: 0.17, z: 0.6 }); tampo(o, 1.42, 0.52, 0.15, v.pano, { y: 0.42, z: 0.58, r: 0.07, base: escuro(v.pano) }); cx(o, 1.4, 1.02, 0.09, v.corpo, { y: 0.51, z: 0.84 });
        for (let j = 0; j < 5; j++) cil(o, 0.145, 0.145, 0.56, v.pano, { x: -0.56 + j * 0.28, y: 0.77, z: 0.78, sz: 0.62, lados: 8 }); cx(o, 1.46, 0.07, 0.17, v.metal, { y: 1.07, z: 0.81 }); });
      tampo(o, 1.26, 0.62, 0.05, v.mesa, { y: 0.75, r: 0.07 }); tampo(o, 1.29, 0.65, 0.025, v.metal, { y: 0.735, r: 0.08 }); cil(o, 0.05, 0.05, 0.7, v.metal, { y: 0.36 }); cil(o, 0.08, 0.22, 0.05, v.metal, { y: 0.03 });
      for (const [x, k] of [[-0.06, VERMELHO], [0.07, AMARELO]]) { cil(o, 0.032, 0.038, 0.14, k, { x, y: 0.85, lados: 6 }); cil(o, 0.006, 0.026, 0.06, k, { x, y: 0.95, lados: 6 }); }
      cil(o, 0.055, 0.04, 0.18, '#ffd3da', { x: 0.4, y: 0.87, z: 0.12, lados: 8 }); redondo(o, 0.055, NEVE, { x: 0.4, y: 0.98, z: 0.12 });
    },

    // ---------- bar e lanchonete ----------
    balcaobar(o) { // vai de borda a borda: vários lado a lado viram um balcão só
      const v = var_(o, 'balcaobar'); cx(o, 2, 0.94, 0.46, v.corpo, { y: 0.5, z: -0.5 }); cx(o, 2, 0.1, 0.5, escuro(v.corpo, 0.5), { y: 0.05, z: -0.48 });
      if (v.gomos) { for (let j = 0; j < 10; j++) cil(o, 0.1, 0.1, 0.74, j % 2 ? v.painel : NEVE, { x: -0.9 + j * 0.2, y: 0.54, z: -0.27, lados: 8, sz: 0.7 }); }
      else if (v.azulejo) { cx(o, 2, 0.7, 0.03, v.painel, { y: 0.56, z: -0.262 }); for (let a = 0; a < 10; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) cx(o, 0.196, 0.17, 0.02, NEVE, { x: -0.9 + a * 0.2, y: 0.298 + b * 0.175, z: -0.246 }); }
      else for (const x of [-0.66, 0, 0.66]) { cx(o, 0.56, 0.62, 0.05, v.painel, { x, y: 0.55, z: -0.25 }); placa(o, 0.4, 0.46, 0.02, 0.05, mistura(v.painel, '#ffffff', 0.16), { x, y: 0.55, z: -0.222 }); }
      cx(o, 2, 0.045, 0.64, v.metal, { y: 0.985, z: -0.42 }); cx(o, 2, 0.075, 0.67, v.topo, { y: 1.04, z: -0.42 });
      if (v.copos) { for (const x of [-0.9, 0.9]) vara(o, [x, 1.07, -0.62], [x, 1.98, -0.62], 0.022, v.metal, 6); cx(o, 2, 0.04, 0.34, v.painel, { y: 1.98, z: -0.6 }); cx(o, 2, 0.03, 0.03, v.metal, { y: 2.04, z: -0.44 }); for (let j = 0; j < 4; j++) { const x = -0.6 + j * 0.4; cil(o, 0.045, 0.045, 0.012, '#dff1ff', { x, y: 1.95, z: -0.55, lados: 6 }); cil(o, 0.008, 0.008, 0.08, '#dff1ff', { x, y: 1.91, z: -0.55, lados: 4 }); cil(o, 0.025, 0.05, 0.09, '#dff1ff', { x, y: 1.83, z: -0.55, lados: 6 }); } }
      vara(o, [-1, 0.2, -0.13], [1, 0.2, -0.13], 0.025, v.metal, 6); for (const x of [-0.8, 0.8]) vara(o, [x, 0.2, -0.13], [x, 0.2, -0.27], 0.018, v.metal);
      for (const [x, z, k, h] of [[-0.72, -0.56, '#3f8f5f', 0.26], [-0.6, -0.6, '#a5522f', 0.3]]) { cil(o, 0.045, 0.05, h, k, { x, y: 1.08 + h / 2, z, lados: 7 }); cil(o, 0.018, 0.026, 0.12, k, { x, y: 1.13 + h, z, lados: 6 }); }
      for (const x of [0.5, 0.64]) cil(o, 0.05, 0.035, 0.11, '#ffcf6b', { x, y: 1.135, z: -0.4 - (x - 0.5), lados: 7 });
    },
    banquetas(o) {
      const v = var_(o, 'banquetas');
      if (v.quatro) { for (const x of [-0.42, 0.42]) { tampo(o, 0.38, 0.34, 0.06, v.assento, { x, y: 0.73, r: 0.06, base: escuro(v.assento) }); for (const a of [-1, 1]) for (const b of [-1, 1]) vara(o, [x + a * 0.12, 0.71, b * 0.1], [x + a * 0.19, 0, b * 0.17], 0.022, v.pe, 5); for (const b of [-1, 1]) { vara(o, [x - 0.165, 0.26, b * 0.147], [x + 0.165, 0.26, b * 0.147], 0.016, v.pe); vara(o, [x + b * 0.15, 0.42, -0.13], [x + b * 0.15, 0.42, 0.13], 0.016, v.pe); } } return; }
      if (v.tonel) { for (const x of [-0.42, 0.42]) { torno(o, [[0.17, 0], [0.21, 0.16], [0.225, 0.3], [0.21, 0.46], [0.17, 0.6], [0, 0.6]], '#a86c43', { x, lados: 12 }); for (const y of [0.1, 0.5]) cil(o, 0.205, 0.205, 0.045, v.pe, { x, y, lados: 12 }); cil(o, 0.19, 0.2, 0.09, v.assento, { x, y: 0.655, lados: 12 }); redondo(o, 0.022, OURO, { x, y: 0.7 }); } return; }
      if (v.encosto) for (const x of [-0.42, 0.42]) { for (const a of [-0.13, 0.13]) vara(o, [x + a, 0.72, -0.14], [x + a, 1.02, -0.21], 0.014, v.pe); em(o, { x, y: 1.0, z: -0.21, rx: -0.2 }, () => placa(o, 0.38, 0.2, 0.05, 0.08, v.assento, { base: escuro(v.assento) })); }
      for (const x of [-0.42, 0.42]) { cil(o, 0.2, 0.2, 0.08, v.assento, { x, y: 0.74, lados: 12 }); cil(o, 0.205, 0.17, 0.04, v.pe, { x, y: 0.685, lados: 12 }); cil(o, 0.035, 0.035, 0.66, v.pe, { x, y: 0.35, lados: 6 }); argola(o, 0.155, 0.018, v.pe, { x, y: 0.28, rx: G, lados: 9 }); vara(o, [x - 0.15, 0.28, 0], [x + 0.15, 0.28, 0], 0.013, v.pe); cil(o, 0.06, 0.2, 0.05, v.pe, { x, y: 0.027, lados: 10 }); }
    },
    estufa(o) { // salgados quentes atrás do vidro
      const v = var_(o, 'estufa'), Z = -0.45; cx(o, 1.4, 0.86, 0.6, v.corpo, { y: 0.45, z: Z }); cx(o, 1.36, 0.08, 0.56, FERRO, { y: 0.04, z: Z }); cx(o, 1.3, 0.16, 0.02, v.faixa, { y: 0.62, z: Z + 0.305 }); cx(o, 1.46, 0.05, 0.64, ACO, { y: 0.9, z: Z });
      const lado = [[-0.27, 0], [0.28, 0], [0.12, 0.38], [-0.27, 0.38]]; for (const x of [-0.68, 0.68]) em(o, { x, y: 0.925, z: Z, ry: -G }, () => recorte(o, lado.map(([a, b]) => [a, b]), 0.012, VIDRO, { vidro: true }));
      em(o, { y: 1.115, z: Z + 0.2, rx: -Math.atan2(0.16, 0.38) }, () => cx(o, 1.36, 0.41, 0.012, VIDRO, { vidro: true })); cx(o, 1.42, 0.04, 0.42, ACO, { y: 1.32, z: Z - 0.075 }); cx(o, 1.36, 0.36, 0.02, '#fff0c8', { y: 1.11, z: Z - 0.27, base: '#ffd98a' });
      for (const x of [-0.69, 0.69]) { vara(o, [x, 0.92, Z + 0.28], [x, 1.31, Z + 0.12], 0.014, ACO); vara(o, [x, 0.92, Z - 0.27], [x, 1.31, Z - 0.27], 0.014, ACO); } cx(o, 1.2, 0.025, 0.05, LUZ, { y: 1.29, z: Z - 0.05, luz: true }); brilho(o, 0, 1.2, Z + 0.1, 1.2);
      for (const x of [-0.33, 0.33]) cx(o, 0.6, 0.03, 0.42, '#f3eee8', { x, y: 0.945, z: Z }); for (let j = 0; j < 4; j++) { const x = -0.53 + (j % 2) * 0.24 + (j > 1 ? 0 : 0), z = Z + (j > 1 ? 0.11 : -0.1); redondo(o, 0.085, '#e39a45', { x: x + 0.08, y: 1.02, z }); cil(o, 0.005, 0.06, 0.1, '#e39a45', { x: x + 0.08, y: 1.115, z, lados: 6 }); }
      for (let j = 0; j < 6; j++) cx(o, 0.14, 0.07, 0.1, j % 2 ? '#d9813a' : '#eeb15c', { x: 0.15 + (j % 3) * 0.18, y: 0.995, z: Z + (j > 2 ? 0.11 : -0.09), ry: 0.25 });
    },
    geladeirabar(o) {
      const v = var_(o, 'geladeirabar'), Z = -0.55, k = v.corpo; cx(o, 0.8, 0.28, 0.6, k, { y: 0.16, z: Z }); cx(o, 0.8, 0.27, 0.62, k, { y: 1.755, z: Z }); for (const x of [-0.37, 0.37]) cx(o, 0.06, 1.34, 0.6, k, { x, y: 0.96, z: Z }); cx(o, 0.7, 1.34, 0.04, '#e6f6fa', { y: 0.96, z: Z - 0.28, base: '#a9d3e2' });
      for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) cx(o, 0.07, 0.05, 0.07, FERRO, { x, y: 0.025, z: Z + z }); cx(o, 0.68, 0.18, 0.03, v.letreiro, { y: 1.76, z: Z + 0.315, luz: true }); cil(o, 0.035, 0.05, 0.11, k, { x: -0.03, y: 1.755, z: Z + 0.332, lados: 6, sz: 0.2 });
      const cores = ['#3f8f5f', '#b5352f', '#f28c2e', '#5b86c9', '#f7d358', '#a5522f']; for (let p = 0; p < 4; p++) { cx(o, 0.68, 0.02, 0.44, '#cfe6ec', { y: 0.32 + p * 0.32, z: Z }); for (let j = 0; j < 3; j++) { const cor = cores[(p * 2 + (j >> 1)) % 6], x = -0.21 + j * 0.21; cil(o, p % 2 ? 0.07 : 0.032, 0.073, p % 2 ? 0.17 : 0.25, cor, { x, y: 0.33 + p * 0.32 + (p % 2 ? 0.085 : 0.125), z: Z + 0.13, lados: 5, ry: 0.3 }); } }
      cx(o, 0.64, 0.02, 0.04, NEVE, { y: 1.6, z: Z + 0.18, luz: true }); cx(o, 0.68, 1.3, 0.015, VIDRO, { y: 0.96, z: Z + 0.295, vidro: true }); for (const x of [-0.345, 0.345]) cx(o, 0.04, 1.32, 0.03, ACO, { x, y: 0.96, z: Z + 0.305 }); vara(o, [0.31, 0.75, Z + 0.35], [0.31, 1.2, Z + 0.35], 0.016, FERRO); brilho(o, 0, 1.05, Z + 0.45, 1.5);
    },
    bufe(o) {
      const v = var_(o, 'bufe'); cx(o, 1.7, 0.78, 0.58, v.corpo, { y: 0.45 }); cx(o, 1.62, 0.08, 0.5, FERRO, { y: 0.04 }); for (const z of [-0.3, 0.3]) for (const x of [-0.55, 0, 0.55]) cx(o, 0.46, 0.5, 0.03, v.painel, { x, y: 0.46, z }); tampo(o, 1.76, 0.66, 0.05, ACO, { y: 0.865, r: 0.05 });
      vara(o, [-0.86, 0.72, 0.42], [0.86, 0.72, 0.42], 0.018, ACO, 6); vara(o, [-0.86, 0.78, 0.36], [0.86, 0.78, 0.36], 0.018, ACO);
      const comida = [['#fffaf0', '#fff3dc'], ['#7a3f2b', '#8d4a30'], ['#5fae5a', '#e2504c'], ['#f2b33d', '#ffd25a'], ['#d9813a', '#c4642c'], ['#8cc152', '#5fae5a']];
      comida.forEach(([a, b], j) => { const x = -0.69 + j * 0.276; cx(o, 0.25, 0.012, 0.48, '#8a87a6', { x, y: 0.895 }); for (const z of [-0.13, 0.13]) redondo(o, 0.13, z > 0 ? a : b, { x, y: 0.9, z, sy: 0.5, sx: 0.85 }); });
      for (const x of [-0.8, 0.8]) vara(o, [x, 0.88, -0.1], [x, 1.38, -0.1], 0.02, ACO); cx(o, 1.7, 0.05, 0.34, v.corpo, { y: 1.39, z: -0.06 }); cx(o, 1.5, 0.02, 0.06, LUZ, { y: 1.355, z: -0.02, luz: true }); em(o, { y: 1.24, z: 0.2, rx: -0.62 }, () => cx(o, 1.64, 0.36, 0.012, VIDRO, { vidro: true })); brilho(o, -0.4, 1.2, 0.1, 1); brilho(o, 0.4, 1.2, 0.1, 1);
    },
    cardapio(o) { // cavalete de calçada: giz sem letra, só desenho
      const v = var_(o, 'cardapio'); for (const s of [0, PI]) em(o, { ry: s }, () => em(o, { z: 0.22, rx: -0.22 }, () => {
        for (const x of [-0.25, 0.25]) cx(o, 0.05, 0.95, 0.045, v.moldura, { x, y: 0.475 }); for (const y of [0.17, 0.91]) cx(o, 0.46, 0.06, 0.045, v.moldura, { y }); cx(o, 0.46, 0.7, 0.02, v.quadro, { y: 0.54, base: v.quadro });
        const g = { z: 0.018 }; recorte(o, [[-0.1, 0.7], [0.1, 0.7], [0.07, 0.8], [-0.07, 0.8]], 0.01, '#ffd98a', g); cx(o, 0.22, 0.045, 0.01, '#e98a6a', { y: 0.665, ...g }); for (let j = 0; j < 3; j++) cx(o, [0.28, 0.2, 0.25][j], 0.022, 0.01, [CREME, '#ff9fae', CREME][j], { x: [0, -0.04, -0.015][j], y: 0.54 - j * 0.1, ...g }); }));
    },

    // ---------- hotel ----------
    recepcaohotel(o) {
      const v = var_(o, 'recepcaohotel'), Z = -0.2; cx(o, 2, 0.98, 0.12, v.corpo, { y: 0.51, z: Z + 0.2 }); for (let j = 0; j < 10; j++) cx(o, 0.07, 0.74, 0.03, v.ripa, { x: -0.9 + j * 0.2, y: 0.52, z: Z + 0.275 }); cx(o, 2, 0.1, 0.16, escuro(v.corpo, 0.4), { y: 0.05, z: Z + 0.2 }); cx(o, 2, 0.035, 0.03, LUZ, { y: 0.965, z: Z + 0.285, luz: true });
      bl(o, 2, 0.075, 0.36, v.topo, { y: 1.04, z: Z + 0.19 }); cx(o, 1.87, 0.05, 0.48, v.topo, { y: 0.75, z: Z - 0.12 }); for (const x of [-0.97, 0.97]) cx(o, 0.06, 0.74, 0.46, v.corpo, { x, y: 0.37, z: Z - 0.12 });
      cx(o, 0.4, 0.27, 0.03, PRETO, { x: -0.42, y: 0.98, z: Z - 0.1 }); cx(o, 0.35, 0.22, 0.01, '#9fdcf0', { x: -0.42, y: 0.98, z: Z - 0.12, luz: true }); cx(o, 0.05, 0.1, 0.05, PRETO, { x: -0.42, y: 0.81, z: Z - 0.1 }); cx(o, 0.34, 0.02, 0.13, NEVE, { x: -0.42, y: 0.785, z: Z - 0.27 });
      torno(o, [[0.085, 0], [0.085, 0.015], [0.07, 0.05], [0.03, 0.075], [0, 0.08]], OURO, { x: 0.2, y: 1.08, z: Z + 0.2, lados: 10 }); redondo(o, 0.017, OURO, { x: 0.2, y: 1.17, z: Z + 0.2 });
      cil(o, 0.06, 0.045, 0.14, v.ripa, { x: 0.72, y: 1.145, z: Z + 0.18 }); for (const [x, y, k] of [[0.67, 1.27, '#fff6e6'], [0.77, 1.29, '#ff9fae'], [0.71, 1.22, '#5fae5a']]) redondo(o, 0.065, k, { x, y, z: Z + 0.18 }); brilho(o, 0, 0.9, Z + 0.45, 1.6);
    },
    camahotel(o) {
      const v = var_(o, 'camahotel');
      if (v.duas) { for (const x of [-0.5, 0.5]) { cx(o, 0.72, 0.3, 1.6, v.cabeceira, { x, y: 0.15 }); bl(o, 0.78, 0.24, 1.7, '#fffaf2', { x, y: 0.4, z: 0.02, r: 0.08, base: '#e6dccf' }); placa(o, 0.8, 0.86, 0.09, 0.3, v.cabeceira, { x, y: 0.47, z: -0.84 }); em(o, { x, y: 0.61, z: -0.58, rx: -0.62 }, () => bl(o, 0.56, 0.34, 0.14, '#ffffff', { r: 0.065, base: '#e3dbe8' })); cx(o, 0.81, 0.255, 0.4, v.faixa, { x, y: 0.405, z: 0.5 }); } cx(o, 0.17, 0.42, 0.3, escuro(v.cabeceira, 0.2), { y: 0.21, z: -0.72 }); cil(o, 0.05, 0.06, 0.12, OURO, { y: 0.48, z: -0.72 }); cil(o, 0.06, 0.1, 0.15, LUZ, { y: 0.61, z: -0.72, lados: 10, luz: o.est.acesa }); brilho(o, 0, 0.6, -0.68, 0.8); return; }
      if (v.larga) { cx(o, 1.86, 1.2, 0.07, escuro(v.cabeceira, 0.2), { y: 0.6, z: -0.88 }); for (let j = 0; j < 7; j++) cx(o, 0.235, 1.08, 0.04, j % 2 ? v.cabeceira : mistura(v.cabeceira, '#ffffff', 0.12), { x: -0.786 + j * 0.262, y: 0.62, z: -0.83 }); cx(o, 1.86, 0.04, 0.1, v.faixa, { y: 1.22, z: -0.87 }); for (const s of [-1, 1]) { cx(o, 0.17, 0.05, 0.26, v.cabeceira, { x: s * 0.84, y: 0.52, z: -0.7 }); cil(o, 0.05, 0.05, 0.2, LUZ, { x: s * 0.84, y: 0.92, z: -0.77, lados: 8, luz: o.est.acesa }); brilho(o, s * 0.84, 0.92, -0.7, 0.7); }
        cx(o, 1.36, 0.3, 1.26, v.cabeceira, { y: 0.15, z: -0.18 }); bl(o, 1.46, 0.26, 1.34, '#fffaf2', { y: 0.41, z: -0.15, r: 0.09, base: '#e6dccf' }); for (const x of [-0.35, 0.35]) em(o, { x, y: 0.64, z: -0.56, rx: -0.62 }, () => bl(o, 0.58, 0.36, 0.15, '#ffffff', { r: 0.07, base: '#e3dbe8' })); cx(o, 1.49, 0.275, 0.3, v.faixa, { y: 0.415, z: 0.3 }); for (const x of [-0.5, 0.5]) for (const z of [0.62, 0.84]) cil(o, 0.022, 0.016, 0.26, OURO, { x, y: 0.13, z, lados: 6 }); tampo(o, 1.2, 0.32, 0.13, v.faixa, { y: 0.32, z: 0.73, r: 0.06, base: escuro(v.faixa) }); return; }
      cx(o, 1.42, 0.32, 1.64, v.cabeceira, { y: 0.16, z: 0 }); bl(o, 1.5, 0.26, 1.72, '#fffaf2', { y: 0.42, z: 0.02, r: 0.09, base: '#e6dccf' }); placa(o, 1.62, 0.98, 0.1, 0.1, v.cabeceira, { y: 0.52, z: -0.84 }); for (const x of [-0.5, 0, 0.5]) placa(o, 0.46, 0.4, 0.05, 0.05, mistura(v.cabeceira, '#ffffff', 0.18), { x, y: 0.76, z: -0.775 });
      for (const x of [-0.36, 0.36]) em(o, { x, y: 0.65, z: -0.58, rx: -0.62 }, () => bl(o, 0.6, 0.36, 0.15, '#ffffff', { r: 0.07, base: '#e3dbe8' })); em(o, { y: 0.64, z: -0.4, rx: -0.6 }, () => placa(o, 0.4, 0.26, 0.11, 0.09, v.faixa));
      cx(o, 1.53, 0.275, 0.42, v.faixa, { y: 0.425, z: 0.52 }); cx(o, 1.535, 0.05, 0.05, mistura(v.faixa, '#ffffff', 0.35), { y: 0.54, z: 0.34 }); 
    },
    carrinhomalas(o) {
      const v = var_(o, 'carrinhomalas'), k = v.tubo; tampo(o, 1.12, 0.62, 0.07, k, { y: 0.2, r: 0.12, base: escuro(k) }); cx(o, 1.0, 0.03, 0.5, v.carpete, { y: 0.245 });
      for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) em(o, { x, y: 0.085, z, rx: G }, () => cil(o, 0.085, 0.085, 0.05, FERRO, { lados: 6 }));
      for (const x of [-0.5, 0.5]) for (const z of [-0.24, 0.24]) vara(o, [x, 0.22, z], [x, 1.42, z], 0.02, k); for (const z of [-0.24, 0.24]) argola(o, 0.5, 0.022, k, { y: 1.42, z, sy: 0.86, lados: 8, arco: PI }); vara(o, [0, 1.85, -0.24], [0, 1.85, 0.24], 0.018, k); for (const y of [1.42]) for (const x of [-0.5, 0.5]) vara(o, [x, y, -0.24], [x, y, 0.24], 0.016, k); redondo(o, 0.055, k, { y: 1.91 });
      const mala = (x, y, z, w, h, e, cor, lisa) => { placa(o, w, h, e, 0.05, cor, { x, y: y + h / 2, z }); if (!lisa) for (const s of [-1, 1]) cx(o, 0.035, h + 0.008, e + 0.012, escuro(cor, 0.4), { x: x + s * w * 0.27, y: y + h / 2, z }); cx(o, w * 0.3, 0.03, 0.04, OURO, { x, y: y + h + 0.025, z }); };
      mala(-0.12, 0.26, -0.08, 0.66, 0.44, 0.22, '#a5643c'); mala(-0.06, 0.755, -0.08, 0.48, 0.3, 0.2, '#4a7f8c'); mala(0.27, 0.26, 0.14, 0.34, 0.5, 0.17, '#e0a63f', true);
    },

    // ---------- feirinha ----------
    barraca(o) { const v = var_(o, 'barraca'); armacao(o, v.pano, '#fff6e6'); bancada(o, v.carga); },
    barracapastel(o) {
      const v = var_(o, 'barracapastel'); armacao(o, v.pano, v.outra); const pastel = [[-0.11, 0], [0.11, 0], [0.1, 0.055], [0.05, 0.1], [-0.05, 0.1], [-0.1, 0.055]];
      cx(o, 0.56, 0.16, 0.4, FERRO, { x: 0.52, y: 0.96, z: -0.17 }); cil(o, 0.23, 0.17, 0.15, ACO, { x: 0.52, y: 1.115, z: -0.17, lados: 12 }); cil(o, 0.2, 0.2, 0.012, '#f0ab3a', { x: 0.52, y: 1.19, z: -0.17, lados: 12, base: '#f0ab3a' }); for (const x of [0.28, 0.76]) cx(o, 0.07, 0.03, 0.06, FERRO, { x, y: 1.14, z: -0.17 }); for (const [x, z, a] of [[0.47, -0.22, 0.4], [0.58, -0.12, 2]]) em(o, { x, y: 1.205, z, ry: a, rx: -G }, () => recorte(o, pastel, 0.04, '#eda549')); vara(o, [0.62, 1.2, -0.25], [0.82, 1.42, -0.32], 0.012, ACO);
      cx(o, 1.0, 0.03, 0.42, ACO, { x: -0.3, y: 0.89, z: 0.12 }); for (let j = 0; j < 8; j++) em(o, { x: -0.69 + (j % 4) * 0.26, y: 0.905, z: j > 3 ? 0.22 : 0.05, rx: -0.35 }, () => recorte(o, pastel, 0.06, j % 3 ? '#eda549' : '#f4bb62')); cx(o, 1.04, 0.26, 0.012, VIDRO, { x: -0.3, y: 1.03, z: 0.36, vidro: true }); cx(o, 1.04, 0.012, 0.3, VIDRO, { x: -0.3, y: 1.165, z: 0.21, vidro: true }); for (const x of [-0.82, 0.22]) cx(o, 0.02, 0.27, 0.02, ACO, { x, y: 1.03, z: 0.36 });
      for (const [x, k] of [[0.42, VERMELHO], [0.53, AMARELO]]) { cil(o, 0.032, 0.038, 0.13, k, { x, y: 0.945, z: 0.3, lados: 6 }); cil(o, 0.006, 0.026, 0.05, k, { x, y: 1.035, z: 0.3, lados: 6 }); } cil(o, 0.05, 0.036, 0.13, '#dcec9a', { x: 0.7, y: 0.945, z: 0.28, lados: 7 });
      placa(o, 0.86, 0.36, 0.05, 0.1, v.placa, { y: 0.52, z: 0.5 }); placa(o, 0.78, 0.28, 0.02, 0.08, '#fff6e6', { y: 0.52, z: 0.53 }); em(o, { y: 0.45, z: 0.55 }, () => { recorte(o, pastel.map(([x, y]) => [x * 1.5, y * 1.5]), 0.03, '#eda549'); for (const x of [-0.09, -0.03, 0.03, 0.09]) cx(o, 0.012, 0.03, 0.01, '#a5642c', { x, y: 0.022, z: 0.018 }); });
    },
    caixasfruta(o) {
      const v = var_(o, 'caixasfruta'), caixote = (cor, n) => { const m = '#d9a06c', m2 = '#bd8252'; cx(o, 0.7, 0.03, 0.46, m2, { y: 0.02 }); for (const x of [-0.35, 0.35]) cx(o, 0.035, 0.28, 0.48, m, { x, y: 0.15 }); for (const z of [-0.23, 0.23]) for (const y of [0.09, 0.22]) cx(o, 0.7, 0.095, 0.025, m, { y, z }); cx(o, 0.66, 0.02, 0.42, escuro(cor, 0.5), { y: 0.19 });
        if (v.grande) { for (const [x, z] of [[-0.17, 0.02], [0.17, -0.02]]) { redondo(o, 0.18, cor, { x, y: 0.27, z }); argola(o, 0.172, 0.014, '#a9d98a', { x, y: 0.27, z, lados: 8, ry: 0.5 }); } return; }
        for (let j = 0; j < 8; j++) { const k = mistura(cor, j % 2 ? '#ffd98a' : '#8a3a20', sorte(j + n) * 0.22), x = -0.24 + (j % 4) * 0.16, z = j > 3 ? 0.11 : -0.1; if (v.banana) redondo(o, 0.1, k, { x: x * 0.9, y: 0.25 + sorte(j) * 0.04, z, sx: 0.55, sz: 1.35, ry: (j % 4 - 1.5) * 0.22 }); else redondo(o, 0.095, k, { x, y: 0.245 + sorte(j + n) * 0.04, z }); } };
      v.cores.forEach((cor, j) => em(o, [{ x: -0.38, y: 0.03, z: 0.32, rx: 0.2 }, { x: 0.38, y: 0.03, z: 0.32, rx: 0.2 }, { x: 0, y: 0.38, z: -0.18, rx: 0.2 }][j], () => caixote(cor, j * 9))); for (const x of [-0.3, 0.3]) cx(o, 0.36, 0.34, 0.4, '#a8714a', { x: x * 1.05, y: 0.17, z: -0.22 }); // calço da caixa de cima
    },
    balanca(o) {
      const v = var_(o, 'balanca'), k = v.corpo; cx(o, 0.62, 0.05, 0.52, v.mesa, { y: 0.79 }); for (const x of [-0.25, 0.25]) for (const z of [-0.2, 0.2]) cx(o, 0.05, 0.78, 0.05, v.mesa, { x, y: 0.39, z }); cx(o, 0.5, 0.03, 0.4, v.mesa, { y: 0.28 });
      placa(o, 0.36, 0.13, 0.3, 0.03, k, { y: 0.885, z: 0.02 }); em(o, { y: 0.9, z: 0.175, rx: -0.12 }, () => cx(o, 0.2, 0.06, 0.012, '#a8f0c0', { luz: true })); cil(o, 0.025, 0.025, 0.05, ACO, { y: 0.97, lados: 6 }); cil(o, 0.2, 0.15, 0.03, ACO, { y: 1.0, lados: 10, base: '#aaa7c2' }); for (const [x, z, c] of [[-0.07, 0, '#e2504c'], [0.07, 0.02, '#f28c2e']]) redondo(o, 0.08, c, { x, y: 1.08, z }); cx(o, 0.18, 0.13, 0.04, '#e9c48e', { x: 0.02, y: 0.36, z: 0.04 }); brilho(o, 0, 0.9, 0.25, 0.35);
    },
    carrocacaldo(o) {
      const v = var_(o, 'carrocacaldo'); placa(o, 1.2, 0.42, 0.56, 0.07, v.corpo, { y: 0.62 }); tampo(o, 1.28, 0.66, 0.045, ACO, { y: 0.85, r: 0.06 }); cx(o, 0.9, 0.05, 0.02, '#fff6e6', { y: 0.74, z: 0.285 });
      for (const z of [-0.33, 0.33]) { argola(o, 0.29, 0.03, FERRO, { x: -0.22, y: 0.32, z, lados: 10 }); cx(o, 0.09, 0.09, 0.07, '#ffcf6b', { x: -0.22, y: 0.32, z }); for (const a of [0.4, 0.4 + G]) vara(o, [-0.22 - Math.cos(a) * 0.28, 0.32 - Math.sin(a) * 0.28, z], [-0.22 + Math.cos(a) * 0.28, 0.32 + Math.sin(a) * 0.28, z], 0.013, '#fff6e6'); } cx(o, 0.06, 0.42, 0.06, FERRO, { x: 0.48, y: 0.21 }); for (const z of [-0.2, 0.2]) vara(o, [0.58, 0.66, z], [0.86, 0.74, z], 0.02, MADEIRA2); vara(o, [0.86, 0.74, -0.24], [0.86, 0.74, 0.24], 0.022, MADEIRA2, 6);
      for (const x of [-0.53, -0.15]) cx(o, 0.06, 0.36, 0.34, ACO, { x, y: 1.05, z: -0.05 }); for (const [y, z] of [[1.15, -0.05], [1.0, -0.13], [1.0, 0.03]]) em(o, { x: -0.34, y, z, rz: G }, () => cil(o, 0.07, 0.07, 0.34, '#9b98b5', { lados: 6 })); em(o, { x: -0.6, y: 1.13, z: -0.05, rz: G }, () => argola(o, 0.13, 0.016, VERMELHO, { rx: G, lados: 6 })); cx(o, 0.05, 0.03, 0.18, ACO, { x: -0.34, y: 0.93, z: 0.13 });
      for (let j = 0; j < 4; j++) vara(o, [0.36 + j * 0.06, 0.86, -0.2 + (j % 2) * 0.07], [0.42 + j * 0.055, 1.5 + (j % 3) * 0.08, -0.26 + (j % 2) * 0.05], 0.022, j % 2 ? '#a7bf4e' : '#8aa640', 5); for (const x of [0.02, 0.15, 0.28]) cil(o, 0.05, 0.036, 0.13, '#cfe07a', { x, y: 0.94, z: 0.18, lados: 6 });
      vara(o, [0.12, 0.86, -0.18], [0.12, 1.86, -0.18], 0.02, '#fff6e6', 6); gomos(o, 0.86, 0.26, 10, v.pano, '#fff6e6', { x: 0.12, y: 1.8, z: -0.04 }); redondo(o, 0.035, '#ffcf6b', { x: 0.12, y: 2.08, z: -0.04 });
    },

    // ---------- barbearia ----------
    cadeirabarbeiro(o) { // quem senta olha para +z
      const v = var_(o, 'cadeirabarbeiro'), k = v.couro, C = '#cfccdd', rolo = (w, r, p) => em(o, { ...p, rz: G }, () => cil(o, r, r, w, k, { lados: 8, base: escuro(k, 0.12) }));
      torno(o, [[0.36, 0], [0.36, 0.04], [0.3, 0.075], [0.12, 0.1], [0.085, 0.14], [0.085, 0.34], [0.14, 0.38]], C, { lados: 14 }); cx(o, 0.5, 0.07, 0.5, FERRO, { y: 0.4 }); bl(o, 0.6, 0.15, 0.58, k, { y: 0.51, z: 0.02, r: 0.06, base: escuro(k, 0.35) }); for (let j = 0; j < 3; j++) rolo(0.54, 0.075, { y: 0.565, z: -0.15 + j * 0.17 });
      em(o, { y: 0.55, z: -0.27, rx: -0.2 }, () => { placa(o, 0.6, 0.62, 0.09, 0.09, escuro(k, 0.3), { y: 0.34, z: -0.04 }); for (let j = 0; j < 4; j++) rolo(0.52, 0.078, { y: 0.14 + j * 0.142, z: 0.015 }); for (const x of [-0.07, 0.07]) vara(o, [x, 0.62, -0.03], [x, 0.78, -0.03], 0.014, C); bl(o, 0.34, 0.17, 0.12, k, { y: 0.8, z: -0.01, r: 0.05 }); });
      for (const x of [-0.37, 0.37]) { tampo(o, 0.13, 0.5, 0.075, k, { x, y: 0.745, z: 0.01, r: 0.05, base: escuro(k) }); cx(o, 0.05, 0.05, 0.46, C, { x, y: 0.72, z: 0.01 }); vara(o, [x, 0.72, 0.18], [x * 0.84, 0.42, 0.14], 0.022, C); vara(o, [x, 0.72, -0.16], [x * 0.84, 0.42, -0.14], 0.022, C); }
      em(o, { y: 0.47, z: 0.33, rx: -0.42 }, () => { placa(o, 0.46, 0.34, 0.05, 0.05, escuro(k, 0.3), { y: -0.17, z: -0.02 }); for (let j = 0; j < 2; j++) rolo(0.4, 0.07, { y: -0.09 - j * 0.14, z: 0.01 }); }); em(o, { y: 0.15, z: 0.6, rx: 0.3 }, () => { placa(o, 0.48, 0.05, 0.22, 0.02, C); for (const x of [-0.12, 0, 0.12]) cx(o, 0.03, 0.012, 0.18, FERRO, { x, y: 0.03 }); }); for (const x of [-0.18, 0.18]) vara(o, [x, 0.17, 0.54], [x, 0.4, 0.22], 0.018, C);
      vara(o, [0.1, 0.36, 0], [0.5, 0.44, -0.12], 0.014, C); redondo(o, 0.035, PRETO, { x: 0.5, y: 0.45, z: -0.12 });
    },
    espelhobarbeiro(o) { // anexo do lado de dentro: fica na parede para onde a peça aponta, virado para a sala
      const v = var_(o, 'espelhobarbeiro'), m = v.madeira, clara = mistura(m, '#ffffff', 0.14); em(o, { z: -0.16, ry: PI }, () => {
        if (v.redondo) { cil(o, 0.52, 0.52, 0.05, m, { y: 1.5, z: 0.025, rx: G, lados: 24 }); cil(o, 0.46, 0.46, 0.02, '#cfe8f4', { y: 1.5, z: 0.055, rx: G, lados: 24, base: '#a9c6e6' }); for (let j = 0; j < 10; j++) redondo(o, 0.035, '#ffdf9a', { x: Math.sin(j * PI / 5) * 0.49, y: 1.5 + Math.cos(j * PI / 5) * 0.49, z: 0.065, luz: true }); }
        else if (v.arco) { const arco = (w, h, y) => { const p = [[-w, y], [w, y]]; for (let j = 0; j <= 10; j++) p.push([Math.cos(j * PI / 10) * w, h + Math.sin(j * PI / 10) * w]); return p; }; recorte(o, arco(0.46, 1.6, 0.9), 0.05, m, { z: 0.025 }); recorte(o, arco(0.39, 1.6, 0.97), 0.02, '#cfe8f4', { z: 0.06, base: '#a9c6e6' }); recorte(o, [[-0.3, 1.1], [-0.2, 1.1], [0.1, 1.85], [0, 1.85]], 0.006, '#f1fbff', { z: 0.074 }); for (const x of [-0.58, 0.58]) { cx(o, 0.07, 0.16, 0.05, clara, { x, y: 1.55, z: 0.025 }); cil(o, 0.06, 0.06, 0.2, '#ffdf9a', { x, y: 1.6, z: 0.09, lados: 8, luz: true }); } }
        if (v.redondo || v.arco) { cx(o, 1.1, 0.05, 0.25, m, { y: 0.86, z: 0.125 }); [[-0.42, '#7fb8c9', 0.16], [-0.3, '#e8b04a', 0.12], [0.3, '#d9576c', 0.14], [0.42, '#5fae8a', 0.11]].forEach(([x, k, h]) => cil(o, 0.034, 0.038, h, k, { x, y: 0.885 + h / 2, z: 0.15, lados: 6 })); return; }
        cx(o, 1.12, 1.02, 0.05, '#cfe8f4', { y: 1.46, z: 0.02, base: '#a9c6e6' }); for (const [x, w] of [[-0.3, 0.13], [-0.1, 0.05]]) recorte(o, [[x - w, -0.4], [x, -0.4], [x + 0.3, 0.42], [x + 0.3 - w, 0.42]], 0.006, '#f1fbff', { y: 1.46, z: 0.05 });
        for (const x of [-0.58, 0.58]) { cx(o, 0.14, 1.16, 0.11, m, { x, y: 1.45, z: 0.045 }); cx(o, 0.05, 1.0, 0.02, clara, { x, y: 1.45, z: 0.105 }); } cx(o, 1.36, 0.14, 0.13, m, { y: 2.03, z: 0.055 }); cx(o, 1.42, 0.05, 0.17, clara, { y: 2.115, z: 0.07 }); cx(o, 1.36, 0.1, 0.11, m, { y: 0.91, z: 0.045 });
        cx(o, 1.36, 0.05, 0.27, m, { y: 0.88, z: 0.13 }); for (const x of [-0.5, 0.5]) recorte(o, [[0, 0], [0.2, 0], [0, -0.16]], 0.04, clara, { x, y: 0.855, z: 0.01, ry: -G });
        [[-0.5, '#7fb8c9', 0.17], [-0.38, '#e8b04a', 0.13], [-0.27, '#d9576c', 0.15], [0.3, '#5fae8a', 0.16]].forEach(([x, k, h]) => { cil(o, 0.034, 0.038, h, k, { x, y: 0.905 + h / 2, z: 0.17, lados: 6 }); cil(o, 0.016, 0.02, 0.05, PRETO, { x, y: 0.93 + h, z: 0.17, lados: 5 }); }); cil(o, 0.05, 0.042, 0.11, ACO, { x: 0.47, y: 0.96, z: 0.17, lados: 7 }); for (const [x, k] of [[0.45, PRETO], [0.49, VERMELHO]]) vara(o, [x, 0.98, 0.17], [x + (x - 0.47) * 2, 1.13, 0.17], 0.01, k); cx(o, 0.16, 0.03, 0.09, NEVE, { x: 0.06, y: 0.92, z: 0.17 });
        for (let j = 0; j < 6; j++) redondo(o, 0.045, '#ffdf9a', { x: -0.55 + j * 0.22, y: 2.03, z: 0.145, luz: true }); }); for (const x of [-0.4, 0, 0.4]) brilho(o, x, 2.03, -0.36, 0.6);
    },
    carrinhobarbeiro(o) {
      const v = var_(o, 'carrinhobarbeiro'), k = v.corpo, Z = -0.6; for (const x of [-0.25, 0.25]) for (const z of [-0.18, 0.18]) { cx(o, 0.035, 0.76, 0.035, ACO, { x, y: 0.45, z: Z + z }); redondo(o, 0.045, PRETO, { x, y: 0.045, z: Z + z }); }
      for (let j = 0; j < 3; j++) { cx(o, 0.47, 0.17, 0.38, k, { y: 0.2 + j * 0.2, z: Z }); cx(o, 0.43, 0.13, 0.015, mistura(k, '#ffffff', 0.13), { y: 0.2 + j * 0.2, z: Z + 0.197 }); cx(o, 0.16, 0.022, 0.025, ACO, { y: 0.215 + j * 0.2, z: Z + 0.215 }); } tampo(o, 0.56, 0.46, 0.04, k, { y: 0.8, z: Z, r: 0.05 }); for (const z of [-0.21, 0.21]) vara(o, [-0.25, 0.87, Z + z], [0.25, 0.87, Z + z], 0.011, ACO);
      for (const [x, z, c, h] of [[-0.17, -0.1, '#7fb8c9', 0.16], [-0.07, -0.12, '#e8b04a', 0.13]]) { cil(o, 0.035, 0.04, h, c, { x, y: 0.82 + h / 2, z: Z + z, lados: 6 }); if (x < -0.1) cil(o, 0.013, 0.018, 0.05, PRETO, { x, y: 0.845 + h, z: Z + z, lados: 5 }); } cil(o, 0.022, 0.028, 0.08, ESCURA, { x: 0.06, y: 0.86, z: Z - 0.08, lados: 6 }); cil(o, 0.04, 0.024, 0.07, '#f3e3c8', { x: 0.06, y: 0.93, z: Z - 0.08, lados: 6 }); cx(o, 0.2, 0.012, 0.045, VERMELHO, { x: 0.1, y: 0.827, z: Z + 0.08, ry: 0.3 }); cx(o, 0.16, 0.05, 0.12, NEVE, { x: -0.13, y: 0.845, z: Z + 0.06 });
    },

    // ---------- mercado e papelaria ----------
    gondolamercado(o) { // duas faces; de borda a borda, várias em fila viram corredor
      const v = var_(o, 'gondolamercado'), k = '#eceaf4'; cx(o, 1.94, 0.2, 0.8, '#8f8bab', { y: 0.1 }); cx(o, 1.9, 1.22, 0.05, k, { y: 0.8 }); for (const x of [-0.95, 0.95]) cx(o, 0.05, 1.4, 0.3, '#8f8bab', { x, y: 0.7 }); cx(o, 1.94, 0.09, 0.3, v.carga[0], { y: 1.41 });
      for (const s of [-1, 1]) for (let p = 0; p < 3; p++) { const y = 0.215 + p * 0.38, d = [0.36, 0.3, 0.26][p], z = s * (d / 2 + 0.025); if (p) cx(o, 1.88, 0.03, d, '#ffe3a0', { y: y - 0.013, z, base: '#ffd25a' });
        for (let j = 0; j < 3; j++) { const cor = v.carga[(p + j + (s > 0 ? 0 : 2)) % 4], x = -0.61 + j * 0.61, zz = s * (d - 0.09), h = 0.2 + sorte(j + p * 5 + s) * 0.08, redonda = j === (p + (s > 0 ? 1 : 0)) % 3 && p < 2 && (v.latas || v.frascos);
          if (redonda) for (const a of [-0.14, 0.14]) cil(o, v.frascos ? 0.04 : 0.11, 0.11, v.frascos ? 0.27 : 0.18, a < 0 ? cor : mistura(cor, '#ffffff', 0.25), { x: x + a, y: y + (v.frascos ? 0.135 : 0.09), z: zz, lados: 5, ry: 0.3 }); else { cx(o, 0.28, h, 0.15, cor, { x: x - 0.15, y: y + h / 2, z: zz }); if (p < 2 || j !== 1) cx(o, 0.24, h * 0.78, 0.15, mistura(cor, '#ffffff', 0.38), { x: x + 0.14, y: y + h * 0.39, z: zz }); } } }
    },
    checkout(o) { // fila em +z, quem atende fica em -z
      const v = var_(o, 'checkout'); cx(o, 1.66, 0.74, 0.42, NEVE, { y: 0.45, z: 0.12, base: '#cfc9e2' }); cx(o, 0.5, 0.74, 0.34, NEVE, { x: 0.58, y: 0.45, z: -0.24, base: '#cfc9e2' }); cx(o, 1.6, 0.08, 0.38, FERRO, { y: 0.04, z: 0.12 }); cx(o, 1.67, 0.2, 0.02, v.faixa, { y: 0.58, z: 0.335 }); cx(o, 1.74, 0.05, 0.54, ACO, { y: 0.84, z: 0.12 }); cx(o, 0.54, 0.05, 0.36, ACO, { x: 0.58, y: 0.84, z: -0.26 });
      cx(o, 1.02, 0.02, 0.38, '#3a3550', { x: -0.28, y: 0.872, z: 0.12 }); for (const x of [-0.6, -0.28, 0.04]) cx(o, 0.02, 0.006, 0.38, '#57507a', { x, y: 0.884, z: 0.12 }); cx(o, 0.24, 0.012, 0.24, '#1f2b3a', { x: 0.42, y: 0.87, z: 0.12 }); cx(o, 0.16, 0.012, 0.02, '#ff5a4a', { x: 0.42, y: 0.877, z: 0.12, luz: true });
      cx(o, 0.04, 0.2, 0.04, FERRO, { x: 0.6, y: 0.95, z: -0.2 }); em(o, { x: 0.6, y: 1.13, z: -0.2, ry: PI, rx: -0.12 }, () => { cx(o, 0.36, 0.25, 0.035, PRETO); cx(o, 0.31, 0.2, 0.01, '#9fdcf0', { z: 0.02, luz: true }); }); placa(o, 0.17, 0.12, 0.04, 0.02, PRETO, { x: 0.68, y: 0.95, z: 0.26 }); cx(o, 0.12, 0.05, 0.01, '#a8f0c0', { x: 0.68, y: 0.965, z: 0.285, luz: true });
      cx(o, 0.16, 0.22, 0.12, '#f2b33d', { x: -0.5, y: 0.99, z: 0.1, ry: 0.2 }); cil(o, 0.05, 0.05, 0.13, '#e2504c', { x: -0.26, y: 0.947, z: 0.2, lados: 7 }); redondo(o, 0.065, '#8cc152', { x: -0.16, y: 0.94, z: 0.06 }); cil(o, 0.022, 0.05, 0.24, '#5b86c9', { x: 0.06, y: 1.0, z: 0.14, lados: 6 });
      cx(o, 0.045, 1.0, 0.045, ACO, { x: -0.8, y: 1.3, z: -0.05 }); placa(o, 0.42, 0.34, 0.09, 0.08, v.faixa, { x: -0.64, y: 1.86, z: -0.05 }); for (const s of [-1, 1]) em(o, { x: -0.64, y: 1.86, z: -0.05, ry: s < 0 ? PI : 0 }, () => { cx(o, 0.34, 0.26, 0.02, '#fffaf0', { z: 0.045, luz: true }); recorte(o, [[-0.1, 0.04], [0.11, 0.04], [0.07, -0.04], [-0.07, -0.04]], 0.012, v.faixa, { z: 0.06 }); for (const x of [-0.05, 0.05]) cx(o, 0.03, 0.03, 0.012, v.faixa, { x, y: -0.075, z: 0.06 }); vara(o, [-0.1, 0.045, 0.06], [-0.14, 0.08, 0.06], 0.008, v.faixa); }); brilho(o, -0.64, 1.86, 0.1, 0.9);
    },
    carrinhocompras(o) { // puxador em -z
      const v = var_(o, 'carrinhocompras'), k = '#aeaac6', B = (y, f) => { const w = 0.2 + f * 0.05, a = -0.36 - f * 0.03, b = 0.3 + f * 0.09; return [[-w, y, a], [w, y, a], [w, y, b], [-w, y, b]]; }, baixo = B(0.46, 0), alto = B(0.82, 1.6), meio = B(0.64, 0.8);
      for (const q of [baixo, meio, alto]) for (let j = 0; j < 4; j++) vara(o, q[j], q[(j + 1) % 4], q === alto ? 0.014 : 0.009, k); for (let j = 0; j < 4; j++) { const a = baixo[j], b = baixo[(j + 1) % 4], c = alto[j], d = alto[(j + 1) % 4]; vara(o, a, c, 0.012, k); for (const u of j % 2 ? [0.33, 0.67] : [0.5]) vara(o, a.map((n, i) => n + (b[i] - n) * u), c.map((n, i) => n + (d[i] - n) * u), 0.007, k); }
      cx(o, 0.4, 0.012, 0.64, mistura(k, '#ffffff', 0.3), { y: 0.46, z: -0.03 }); for (const x of [-0.19, 0.19]) { vara(o, [x, 0.13, -0.34], [x, 0.46, -0.34], 0.014, k); vara(o, [x, 0.13, -0.36], [x, 0.13, 0.34], 0.014, k); vara(o, [x, 0.13, 0.32], [x, 0.46, -0.1], 0.012, k); for (const z of [-0.34, 0.32]) em(o, { x, y: 0.062, z, rz: G }, () => cil(o, 0.062, 0.062, 0.035, PRETO, { lados: 7 })); vara(o, [x * 1.3, 0.82, -0.4], [x * 1.3, 0.95, -0.46], 0.014, k); } vara(o, [-0.28, 0.95, -0.46], [0.28, 0.95, -0.46], 0.024, v.punho);
      cx(o, 0.17, 0.28, 0.1, '#f2b33d', { x: -0.08, y: 0.61, z: 0.14, ry: 0.3 }); cil(o, 0.022, 0.055, 0.32, '#5fae5a', { x: 0.1, y: 0.63, z: 0.08, lados: 5 }); redondo(o, 0.11, '#e2504c', { x: 0, y: 0.58, z: -0.15 });
    },
    expositorgiro(o) {
      const v = var_(o, 'expositorgiro'); cil(o, 0.2, 0.3, 0.07, FERRO, { y: 0.035, lados: 10 }); cil(o, 0.025, 0.025, 1.36, ACO, { y: 0.76, lados: 6 });
      for (let p = 0; p < 3; p++) { const y = 0.24 + p * 0.41; cil(o, 0.25, 0.25, 0.022, ACO, { y, lados: 6 }); for (let j = 0; j < 6; j++) { const a = (j + 0.5) * PI / 3; em(o, { x: Math.sin(a) * 0.215, z: Math.cos(a) * 0.215, y: y + 0.17, ry: a, rx: -0.14 }, () => { const k = v.cores[(j + p) % 4]; cx(o, 0.2, 0.29, 0.02, k, { base: k }); if (j === p) cx(o, 0.11, 0.1, 0.006, '#fffaf0', { y: 0.03, z: 0.012 }); }); } }
      cil(o, 0.05, 0.23, 0.1, v.topo, { y: 1.48, lados: 8 }); redondo(o, 0.045, '#ffcf6b', { y: 1.56 });
    },
  };

  // ---------- peças da feirinha ----------
  function gomos(o, R, h, n, cor1, cor2, p) { // guarda-sol de fatias, com barrado; por baixo também aparece
    for (const [cor, resto] of [[cor1, 0], [cor2, 1]]) { const v = []; for (let j = resto; j < n; j += 2) { const a = j / n * 2 * PI, b = (j + 1) / n * 2 * PI, A = [Math.sin(a) * R, 0, Math.cos(a) * R], B = [Math.sin(b) * R, 0, Math.cos(b) * R], c = [0, h, 0], m = [Math.sin((a + b) / 2) * R * 0.98, -0.15, Math.cos((a + b) / 2) * R * 0.98], fora = [[A, B, c], [A, m, B]]; for (const f of fora) v.push(...f.flat(), ...[f[0], f[2], f[1]].flat()); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); pinta(o, g, cor, { ...p, base: escuro(cor, 0.12) }); }
  }
  function armacao(o, pano, outra) { // cavaletes, tábua, saia, postes e toldo de duas águas em faixas
    for (const x of [-0.62, 0.62]) { for (const z of [-1, 1]) vara(o, [x, 0.02, z * 0.34], [x, 0.82, z * 0.1], 0.026, MADEIRA2); vara(o, [x, 0.34, -0.24], [x, 0.34, 0.24], 0.018, MADEIRA2); } cx(o, 1.82, 0.055, 0.92, '#d2996a', { y: 0.845 });
    for (const x of [-0.9, 0.9]) for (const z of [-0.5, 0.5]) vara(o, [x, 0.02, z], [x, 1.84, z], 0.026, '#e8ded2');
    const n = 7, w = 1.96 / n, Y = 2.12, B = 1.84, Z = 0.66, inc = Math.atan2(Y - B, Z), comp = Math.hypot(Y - B, Z); for (let j = 0; j < n; j++) { const cor = j % 2 ? outra : pano, x = -0.98 + (j + 0.5) * w; for (const s of [-1, 1]) { em(o, { x, y: (Y + B) / 2, z: s * Z / 2, rx: s * inc }, () => cx(o, w, 0.03, comp + 0.02, cor, { base: cor })); recorte(o, [[-w / 2, 0], [-w / 2, -0.08], [0, -0.16], [w / 2, -0.08], [w / 2, 0]], 0.02, cor, { x, y: B + 0.01, z: s * Z }); } }
    for (const x of [-0.965, 0.965]) recorte(o, [[-Z, 0], [Z, 0], [0, Y - B - 0.01]], 0.02, pano, { x, y: B, ry: G }); // fecha as pontas
    cx(o, 1.86, 0.34, 0.02, pano, { y: 0.69, z: 0.465, base: escuro(pano, 0.12) }); for (let j = 0; j < 6; j++) if (j % 2) cx(o, 0.31, 0.34, 0.012, outra, { x: -0.775 + j * 0.31, y: 0.69, z: 0.476, base: escuro(outra, 0.1) });
    vara(o, [0, 1.74, 0], [0, 2.08, 0], 0.006, FERRO); redondo(o, 0.05, '#ffdf9a', { y: 1.7, luz: true }); brilho(o, 0, 1.7, 0, 1.1);
  }
  function bancada(o, carga) { // seis montes em degrau: três na frente, três atrás
    const frutas = ['#f28c2e', '#e2504c', '#ffd34d', '#8cc152', '#8a4a9c', '#f7a04a'], verdes = ['#5fae5a', '#e98440', '#8cc152', '#e2504c', '#3f8f4f', '#cfe07a'];
    for (let j = 0; j < 6; j++) { const tras = j > 2, x = -0.59 + (j % 3) * 0.59, y = tras ? 1.02 : 0.9, z = tras ? -0.2 : 0.22; em(o, { x, y, z, rx: 0.24 }, () => {
      if (tras) cx(o, 0.5, 0.16, 0.3, '#a8714a', { y: -0.09, z: -0.02 });
      if (carga === 'flores') { const k = ['#ff8f9e', '#fff6e6', '#ffcf4a', '#b98ae0', '#f0625c', '#ffb3c8'][j]; cil(o, 0.16, 0.115, 0.17, '#9fbcc4', { y: 0.085, lados: 6 }); redondo(o, 0.19, '#5fae5a', { y: 0.2, sy: 0.8 }); for (const [a, b, d] of [[-0.12, 0.3, 0.07], [0.11, 0.29, 0.09], [0.08, 0.36, -0.08], [-0.07, 0.35, -0.07]]) redondo(o, 0.095, d < 0 ? mistura(k, '#ffffff', 0.3) : k, { x: a, y: b, z: d }); return; }
      if (carga === 'temperos') { const k = ['#d9432f', '#f2b33d', '#8a5a2c', '#5f8f3a', '#e98440', '#c9a06a'][j]; for (const s of [-0.13, 0.13]) { const c = s < 0 ? k : mistura(k, '#fff0c0', 0.28); cil(o, 0.13, 0.105, 0.17, '#e6cda4', { x: s, y: 0.085, lados: 8 }); cil(o, 0.012, 0.115, 0.11, c, { x: s, y: 0.225, lados: 7 }); } return; }
      cx(o, 0.54, 0.1, 0.36, '#d9a06c', { y: 0.05 }); cx(o, 0.49, 0.012, 0.31, '#7a4a34', { y: 0.1 });
      if (carga === 'queijos') { const k = ['#ffe08a', '#fff3d0', '#f2b33d', '#fff3d0', '#f7cf6a', '#ffe9b0'][j]; for (const [a, y2, r] of [[-0.12, 0.145, 0.115], [0.12, 0.145, 0.115], [-0.12, 0.235, 0.1]].slice(0, tras ? 3 : 2)) cil(o, r, r, 0.085, k, { x: a, y: y2, lados: 9 }); recorte(o, [[-0.1, -0.04], [0.1, 0], [-0.1, 0.06]], 0.07, mistura(k, '#ffb04a', 0.3), { x: 0.13, y: 0.225, rx: -G }); return; }
      const cor = (carga === 'frutas' ? frutas : verdes)[j]; if (carga === 'verduras' && j % 2 === 0) { for (const [a, b] of [[-0.13, 0.03], [0.13, 0.03]]) { redondo(o, 0.125, cor, { x: a, y: 0.17, z: b, sy: 0.75 }); redondo(o, 0.08, mistura(cor, '#ffffff', 0.35), { x: a, y: 0.235, z: b }); } return; }
      if (cor === '#e98440') { for (let q = 0; q < 4; q++) { em(o, { x: -0.17 + q * 0.113, y: 0.145, z: 0.02, rx: G }, () => cil(o, 0.048, 0.01, 0.27, cor, { lados: 5 })); redondo(o, 0.05, '#5fae5a', { x: -0.17 + q * 0.113, y: 0.15, z: -0.13 }); } return; }
      const banana = cor === '#ffd34d'; for (let q = 0; q < 5; q++) redondo(o, 0.1, mistura(cor, q % 2 ? '#ffd98a' : '#8a3a20', sorte(q + j * 7) * 0.22), { x: q > 2 ? -0.08 + (q - 3) * 0.17 : -0.16 + q * 0.16, y: q > 2 ? 0.225 : 0.165, z: q > 2 ? -0.05 : 0.05, sx: banana ? 0.6 : 1, sz: banana ? 1.5 : 1 }); }); }
  }
  Object.assign(FORMAS, N);

  // ---------- registros ----------
  Object.assign(PECAS, {
    barraca: 'Barraca de feira', barracapastel: 'Barraca de pastel', caixasfruta: 'Caixotes de fruta', balanca: 'Balança', carrocacaldo: 'Caldo de cana',
    cadeirabarbeiro: 'Cadeira de barbeiro', espelhobarbeiro: 'Espelho de barbeiro', carrinhobarbeiro: 'Carrinho de barbeiro',
    gondolamercado: 'Gôndola de mercado', checkout: 'Caixa com esteira', carrinhocompras: 'Carrinho de compras', expositorgiro: 'Expositor giratório',
    mesa2: 'Mesa de 2', mesa4: 'Mesa de 4', mesaponta: 'Ponta de mesa', mesalonga: 'Meia mesa longa', mesaredonda: 'Mesa redonda', cabine: 'Cabine',
    balcaobar: 'Balcão de bar', banquetas: 'Banquetas', estufa: 'Estufa de salgados', geladeirabar: 'Geladeira de bebidas', bufe: 'Bufê', cardapio: 'Cardápio de calçada',
    recepcaohotel: 'Recepção de hotel', camahotel: 'Cama de hotel', carrinhomalas: 'Carrinho de malas',
  });
  Pecas.MOVEIS_COMERCIO = Object.keys(N);
  // terceira página da roda; peça que já existia pode aparecer aqui também, sem sair do lugar antigo
  const nova = (nome, ...pecas) => CATEGORIAS.push({ nome, pecas, cidade: true, pagina: 'Comércio' });
  nova('Feira', 'barraca', 'barracapastel', 'caixasfruta', 'balanca', 'carrocacaldo', 'caixaspeixe', 'caixote'); nova('Barbearia', 'cadeirabarbeiro', 'espelhobarbeiro', 'carrinhobarbeiro', 'banco', 'planta'); nova('Mercado', 'gondolamercado', 'checkout', 'carrinhocompras', 'expositorgiro', 'geladeirabar', 'caixasfruta', 'prateleira', 'freezer');
  nova('Mesas', 'mesa2', 'mesa4', 'mesaredonda', 'mesaponta', 'mesalonga', 'cabine', 'banquetas'); nova('Bar', 'balcaobar', 'banquetas', 'estufa', 'geladeirabar', 'bufe', 'cardapio'); nova('Hotel', 'recepcaohotel', 'camahotel', 'carrinhomalas', 'sofa', 'poltrona', 'planta');

  // família v = vale na calçada, na rua e dentro de casa; a = preso na parede
  const rua = ['barraca', 'barracapastel', 'caixasfruta', 'balanca', 'carrocacaldo', 'carrinhocompras', 'mesa2', 'mesa4', 'cardapio', 'banquetas']; for (const t of rua) Pecas.FAMILIAS[t] = 'v'; Pecas.NA_GRAMA.push(...rua);
  Pecas.FAMILIAS.espelhobarbeiro = 'a'; Pecas.PAREDE_LISA.push('espelhobarbeiro');
  const alt = (h, ...ts) => ts.forEach(t => { Pecas.ALTURAS[t] = h; }); alt(1.2, 'barraca', 'barracapastel', 'carrocacaldo'); alt(1.45, 'espelhobarbeiro'); alt(0.95, 'geladeirabar', 'carrinhomalas', 'estufa'); alt(0.7, 'cadeirabarbeiro', 'gondolamercado', 'checkout', 'expositorgiro', 'bufe', 'balcaobar', 'recepcaohotel', 'cabine');
})();
