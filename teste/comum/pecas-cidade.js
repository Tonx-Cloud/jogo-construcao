// Peças de bairro: rua, loja, escola, saúde, academia e cais. Carregar depois de pecas-novas.js e antes de materiais.js.
// Letreiro é sempre desenho, sem marca. Saúde usa cruz verde e coração (a cruz vermelha é emblema protegido).
(function () {
  const T = THREE, { FORMAS, PECAS, CATEGORIAS } = Pecas, G = Math.PI / 2, PI = Math.PI;
  const FERRO = '#4b4468', FERRO2 = '#6a628c', ACO = '#c9c6dc', ASFALTO = '#655f80', ASFALTO2 = '#4d4769', GUIA = '#cfc6d6', TINTA = '#fff3dc', VERDE = '#3fae7a', VERDE2 = '#23785f', PANO = '#8fd0c4', AZUL = '#7f9fd6', NEVE = '#f7f4fb', NEVE2 = '#cfc9e2';
  const escuro = (cor, k = 0.35) => '#' + new T.Color(cor).lerp(new T.Color('#2a2350'), k).getHexString();
  const cx = (o, w, h, d, cor, p = {}) => o.por(new T.BoxGeometry(w, h, d), cor, p); // caixa seca: 12 triângulos
  function em(o, p, fn) { // como o.dentro, mas também inclina (rx, rz)
    const L = [o.partes, o.luzes, o.vidros], n = L.map(l => l.length); fn(o);
    const m = new T.Matrix4().compose(new T.Vector3(p.x || 0, p.y || 0, p.z || 0), new T.Quaternion().setFromEuler(new T.Euler(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ')), new T.Vector3(p.sx || 1, p.sy || 1, p.sz || 1));
    L.forEach((l, j) => { for (const g of l.slice(n[j])) g.applyMatrix4(m); }); return o;
  }
  const bl = (o, w, h, d, cor, p = {}) => o.bloco(w, h, d, cor, { seg: 1, r: 0.03, ...p });
  const tubo = (o, pts, r, cor, p = {}, n = 10, l = 6) => o.por(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), n, r, l, false), cor, p);
  const argola = (o, r, e, cor, p = {}, n = 16) => o.por(new T.TorusGeometry(r, e, 6, n), cor, p);
  const recorte = (o, pts, e, cor, p = {}) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(q[0], q[1]))), { depth: e, bevelEnabled: false }); g.translate(0, 0, -e / 2); return o.por(g, cor, p); };
  function vara(o, a, b, e, cor, lados) { // barra de um ponto ao outro
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), n = d.length(), g = lados ? new T.CylinderGeometry(e, e, n, lados).rotateX(G) : new T.BoxGeometry(e * 2, e * 2, n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize())); const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return o.por(g, cor);
  }
  const arcoPts = (x, y, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, j) => { const a = a0 + (a1 - a0) * j / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
  const chao = (o, pts, y0, y1, cor, p = {}) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-G); g.translate(0, y0, 0); return o.por(g, cor, p); };
  const coracao = (s, x = 0, y = 0) => { const p = []; for (let j = 0; j < 28; j++) { const a = j / 28 * 2 * PI; p.push([x + s * 0.0625 * 16 * Math.pow(Math.sin(a), 3), y + s * 0.0625 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); } return p.reverse(); };
  const cruz = (s, l) => [[-l, -s], [l, -s], [l, -l], [s, -l], [s, l], [l, l], [l, s], [-l, s], [-l, l], [-s, l], [-s, -l], [-l, -l]];
  const camiseta = (x, y, s = 1) => [[-0.13, -0.2], [0.13, -0.2], [0.13, 0.06], [0.2, 0.0], [0.27, 0.09], [0.13, 0.22], [0.05, 0.22], [0, 0.17], [-0.05, 0.22], [-0.13, 0.22], [-0.27, 0.09], [-0.2, 0.0], [-0.13, 0.06]].map(q => [x + q[0] * s, y + q[1] * s]);
  const roda = (o, r, l, x, y, z, cor = FERRO, calota = ACO) => o.cil(r, r, l, cor, { x, y, z, rz: G, lados: 14 }).cil(r * 0.55, r * 0.55, l + 0.02, calota, { x, y, z, rz: G, lados: 10 });
  // anilha de halter: disco no eixo x
  const disco = (o, r, l, x, y, z, cor) => o.cil(r, r, l, cor, { x, y, z, rz: G, lados: 14, base: escuro(cor) });
  function cortina(o, x0, x1, y0, y1, z, cor, ondas) { // pano com pregas
    const n = ondas * 6, f = [], v = []; for (let j = 0; j <= n; j++) { const x = x0 + (x1 - x0) * j / n, w = Math.sin(j / 6 * 2 * PI) * 0.045; f.push([x, w + 0.012]); v.push([x, w - 0.012]); }
    const g = new T.ExtrudeGeometry(new T.Shape(f.concat(v.reverse()).map(([x, w]) => new T.Vector2(x, w))), { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-G); g.translate(0, y0, 0); o.por(g, cor, { z, base: escuro(cor, 0.25), vinco: 0.9 });
  }
  function placa(o, fundo, desenho, forma) { // letreiro de lado, preso por um braço, visto pelos dois lados da rua
    const z = o.est.esp / 2, c = o.est.c; cx(o, 0.12, 0.4, 0.05, FERRO, { y: 1.8, z: z + 0.03 }); cx(o, 0.05, 0.05, 0.98, FERRO, { y: 1.95, z: z + 0.49 }); for (const d of [0.32, 0.78]) o.cil(0.012, 0.012, 0.16, FERRO, { y: 1.86, z: z + d, lados: 5 });
    em(o, { z: z + 0.55, y: 1.42, ry: G }, () => { forma(0.4, 0.09, c.movel2); forma(0.345, 0.115, fundo); for (const l of [-1, 1]) em(o, { ry: l > 0 ? 0 : PI }, () => desenho(0.075)); });
  }
  const redonda = o => (r, e, cor) => o.cil(r, r, e, cor, { rx: G, lados: 26 }), quadrada = o => (r, e, cor) => bl(o, r * 2, r * 1.85, e, cor, { r: 0.045 });

  function pista(o) { cx(o, 2, 0.07, 2, ASFALTO, { y: 0.015, base: ASFALTO2 }); }
  const guia = (o, p) => cx(o, 0.13, 0.15, 2, GUIA, { y: 0.045, base: '#9d94ae', ...p });
  const canto = (o, x, z, a) => chao(o, [[x, z], ...arcoPts(x, z, 0.24, a, a + G, 6)], 0, 0.12, GUIA);

  const N = {
    // ---------- rua (corre no sentido frente-fundo) ----------
    rua(o) { pista(o); for (const s of [-1, 1]) guia(o, { x: s * 0.935 }); for (const z of [-0.5, 0.5]) cx(o, 0.11, 0.012, 0.56, TINTA, { y: 0.054, z }); },
    ruacurva(o) { // liga a frente com a direita
      chao(o, [[1, 1], ...arcoPts(1, 1, 1.9, PI, PI * 1.5, 14)], -0.02, 0.05, ASFALTO); chao(o, [...arcoPts(1, 1, 2, PI, PI * 1.5, 14), ...arcoPts(1, 1, 1.87, PI, PI * 1.5, 14).reverse()], -0.03, 0.12, GUIA); chao(o, [[1, 1], ...arcoPts(1, 1, 0.13, PI, PI * 1.5, 5)], 0, 0.12, GUIA);
      for (const a of [0.14, 0.62]) chao(o, [...arcoPts(1, 1, 1.055, PI + a * G, PI + (a + 0.26) * G, 5), ...arcoPts(1, 1, 0.945, PI + a * G, PI + (a + 0.26) * G, 5).reverse()], 0.05, 0.06, TINTA);
    },
    cruzamento(o) { pista(o); [[-1, -1, 0], [1, -1, G], [1, 1, PI], [-1, 1, PI * 1.5]].forEach(q => canto(o, ...q)); for (let g = 0; g < 4; g++) em(o, { ry: g * G }, () => cx(o, 0.62, 0.012, 0.09, TINTA, { x: 0.38, y: 0.054, z: 0.9 })); },
    faixa(o) { pista(o); for (const s of [-1, 1]) guia(o, { x: s * 0.935 }); for (let j = 0; j < 5; j++) cx(o, 0.2, 0.012, 1.3, TINTA, { x: -0.66 + j * 0.33, y: 0.054 }); },
    semaforo(o) {
      o.cil(0.19, 0.23, 0.12, FERRO2, { y: 0.06, lados: 14 }).cil(0.05, 0.065, 2.5, FERRO, { y: 1.3, lados: 10 }).bola(0.08, o.est.c.metal, { y: 2.57, lados: 10 }); bl(o, 0.42, 1.06, 0.3, '#3a3558', { y: 1.98, z: 0.17, r: 0.1, seg: 2 }); bl(o, 0.5, 1.14, 0.05, o.est.c.metal, { y: 1.98, z: 0.05, r: 0.024 });
      [['#ff5a5a', 0.33], ['#ffc545', 0], ['#4fe08a', -0.33]].forEach(([cor, d], j) => { o.cil(0.125, 0.125, 0.05, cor, { y: 1.98 + d, z: 0.325, rx: G, lados: 16, luz: true }); o.por(new T.CylinderGeometry(0.155, 0.155, 0.17, 12, 1, true, G, PI).rotateX(G), '#2c2848', { y: 1.98 + d, z: 0.39 }); o.por(new T.CylinderGeometry(0.15, 0.15, 0.17, 12, 1, true, G, PI).rotateX(G).scale(-1, 1, 1), '#2c2848', { y: 1.98 + d, z: 0.39 }); });
      if (o.est.acesa) o.brilhos.push([0, 1.65, 0.5, 0.9]); bl(o, 0.2, 0.26, 0.12, o.est.c.metal, { y: 1.05, z: 0.08 }); o.cil(0.045, 0.045, 0.04, VERDE, { y: 1.05, z: 0.15, rx: G, lados: 10 });
    },
    pontoonibus(o) {
      const c = o.est.c; bl(o, 1.9, 0.07, 1.1, GUIA, { y: 0.035, z: -0.35 }); for (const x of [-0.84, 0.84]) for (const z of [-0.78, 0]) bl(o, 0.08, 1.95, 0.08, c.porta2, { x, y: 1.02, z, r: 0.02 });
      cx(o, 1.6, 1.25, 0.03, '#bfeaf0', { y: 1.15, z: -0.78, vidro: true }); cx(o, 0.03, 1.25, 0.66, '#bfeaf0', { x: -0.84, y: 1.15, z: -0.39, vidro: true }); for (const y of [0.5, 1.8]) cx(o, 1.62, 0.06, 0.06, c.porta2, { y, z: -0.78 });
      recorte(o, [...arcoPts(0, 0, 1.2, PI * 0.36, PI * 0.64, 10).map(([x, y]) => [x * 0.98, y - 1.02]), ...arcoPts(0, 0, 1.12, PI * 0.36, PI * 0.64, 10).map(([x, y]) => [x * 0.98, y - 1.02]).reverse()], 2.04, c.porta, { y: 2.02, z: -0.36, ry: G, base: c.porta2, vinco: 0.6 });
      bl(o, 1.2, 0.08, 0.36, c.piso, { y: 0.5, z: -0.5 }); for (const x of [-0.45, 0.45]) bl(o, 0.08, 0.42, 0.3, FERRO, { x, y: 0.26, z: -0.5 });
      // placa com um ônibus desenhado
      o.cil(0.035, 0.035, 2.3, FERRO, { x: 0.84, y: 1.2, z: 0.42, lados: 8 }).cil(0.3, 0.3, 0.06, c.tecido2, { x: 0.84, y: 2.2, z: 0.42, rx: G, lados: 22 }); for (const l of [1, -1]) em(o, { x: 0.84, y: 2.2, z: 0.42, ry: l > 0 ? 0 : PI }, () => { bl(o, 0.36, 0.24, 0.03, NEVE, { y: 0.02, z: 0.04 }); for (const x of [-0.11, 0, 0.11]) cx(o, 0.085, 0.08, 0.012, c.tecido2, { x, y: 0.06, z: 0.06 }); for (const x of [-0.1, 0.1]) o.cil(0.04, 0.04, 0.03, c.metal, { x, y: -0.1, z: 0.05, rx: G, lados: 10 }); });
    },
    hidrante(o) {
      const v = '#e2504c', b = '#a8344a'; o.cil(0.27, 0.3, 0.09, FERRO2, { y: 0.045, lados: 16 }).torno([[0, 0], [0.19, 0], [0.19, 0.1], [0.16, 0.14], [0.16, 0.56], [0.21, 0.58], [0.21, 0.65], [0.17, 0.68], [0.12, 0.8], [0, 0.84]], v, { y: 0.08, lados: 18, base: b, vinco: 0.7 }).cil(0.05, 0.05, 0.08, o.est.c.metal, { y: 0.95, lados: 6 });
      for (const s of [-1, 1]) o.cil(0.085, 0.085, 0.14, v, { x: s * 0.2, y: 0.5, rz: G, lados: 12, base: b }).cil(0.105, 0.105, 0.05, o.est.c.metal, { x: s * 0.28, y: 0.5, rz: G, lados: 8 }); o.cil(0.11, 0.11, 0.12, v, { y: 0.44, z: 0.18, rx: G, lados: 12, base: b }).cil(0.13, 0.13, 0.05, o.est.c.metal, { y: 0.44, z: 0.25, rx: G, lados: 8 });
    },
    lixeira(o) {
      o.torno([[0, 0], [0.25, 0], [0.32, 0.74], [0, 0.74]], VERDE, { y: 0.04, lados: 18, base: VERDE2, vinco: 0.6 }).torno([[0, 0.2], [0.14, 0.18], [0.3, 0.08], [0.36, 0], [0, 0]], VERDE2, { y: 0.78, lados: 18, vinco: 0.7 }).bola(0.05, o.est.c.metal, { y: 1.0, lados: 8 }).cil(0.28, 0.28, 0.05, FERRO2, { y: 0.025, lados: 16 });
      for (let j = 0; j < 10; j++) { const a = j / 10 * 2 * PI + 0.31; if (Math.cos(a) < 0.72) vara(o, [Math.sin(a) * 0.262, 0.1, Math.cos(a) * 0.262], [Math.sin(a) * 0.318, 0.72, Math.cos(a) * 0.318], 0.014, VERDE2); }
      recorte(o, [[0, -0.13], [0.1, -0.03], [0.09, 0.07], [0, 0.15], [-0.09, 0.07], [-0.1, -0.03]], 0.03, NEVE, { y: 0.45, z: 0.3, rx: -0.09 }); cx(o, 0.014, 0.2, 0.04, VERDE, { y: 0.43, z: 0.303, rx: -0.09 }); // folhinha
    },
    carrinho(o) {
      const c = o.est.c, k = c.tecido, b = escuro(k, 0.3); o.bloco(1.06, 0.4, 1.8, k, { y: 0.42, r: 0.15, base: b }).bloco(0.94, 0.44, 0.98, k, { y: 0.78, z: -0.12, r: 0.16 }).bloco(0.8, 0.07, 0.8, NEVE, { y: 1.0, z: -0.12, r: 0.03, seg: 1 });
      bl(o, 0.76, 0.27, 0.05, '#bfe6f0', { y: 0.79, z: 0.365, r: 0.02 }); bl(o, 0.76, 0.25, 0.05, '#bfe6f0', { y: 0.79, z: -0.605, r: 0.02 }); for (const s of [-1, 1]) for (const z of [-0.36, 0.1]) bl(o, 0.05, 0.25, 0.38, '#bfe6f0', { x: s * 0.46, y: 0.79, z, r: 0.02 });
      for (const s of [-1, 1]) { for (const z of [-0.55, 0.55]) roda(o, 0.23, 0.18, s * 0.46, 0.27, z, '#38334f', NEVE); o.bola(0.105, c.lampada, { x: s * 0.34, y: 0.47, z: 0.87, sz: 0.5, lados: 10, luz: true }); bl(o, 0.17, 0.1, 0.05, '#ff8a6b', { x: s * 0.36, y: 0.5, z: -0.9, r: 0.02 }); cx(o, 0.02, 0.035, 0.12, c.metal, { x: s * 0.535, y: 0.52, z: 0.0 }); }
      for (const z of [-0.91, 0.91]) bl(o, 0.98, 0.1, 0.1, ACO, { y: 0.27, z, r: 0.04 }); cx(o, 0.34, 0.1, 0.03, NEVE, { y: 0.36, z: -0.93 }); cx(o, 0.36, 0.06, 0.03, FERRO, { y: 0.42, z: 0.9 });
    },
    // ---------- loja ----------
    caixareg(o) {
      const c = o.est.c; bl(o, 1.3, 0.84, 0.7, c.movel, { y: 0.42, z: -0.2, base: c.movel2 }); bl(o, 1.42, 0.09, 0.82, c.piso, { y: 0.88, z: -0.2 }); bl(o, 1.02, 0.5, 0.04, c.movel2, { y: 0.42, z: 0.16 });
      em(o, { x: -0.18, y: 0.925, z: -0.24 }, () => { bl(o, 0.62, 0.17, 0.48, AZUL, { y: 0.085, base: escuro(AZUL) }); recorte(o, [[-0.22, 0], [0.22, 0], [0.22, 0.09], [-0.05, 0.34], [-0.22, 0.34]], 0.56, AZUL, { y: 0.17, ry: -G }); cx(o, 0.5, 0.05, 0.02, c.metal, { y: 0.09, z: 0.245 }); em(o, { y: 0.36, z: 0.065, rx: 0.823 }, () => { for (let j = 0; j < 12; j++) cx(o, 0.075, 0.035, 0.06, [NEVE, c.flor2, NEVE, c.tecido][j % 4], { x: -0.18 + j % 4 * 0.12, z: -0.1 + Math.floor(j / 4) * 0.1, y: 0.075 }); }); bl(o, 0.42, 0.22, 0.12, AZUL, { y: 0.62, z: -0.14, r: 0.03 }); cx(o, 0.34, 0.13, 0.02, '#a6f0c8', { y: 0.62, z: -0.075, luz: true }); });
      for (let j = 0; j < 3; j++) o.cil(0.07, 0.07, 0.035, c.metal, { x: 0.45, y: 0.945 + j * 0.036, z: -0.05, lados: 12 }); o.bola(0.09, c.metal, { x: 0.46, y: 0.95, z: -0.38, sy: 0.75, lados: 12 });
    },
    manequim(o) {
      const c = o.est.c, p = '#f3dcc6'; o.cil(0.3, 0.33, 0.06, c.movel2, { y: 0.03, lados: 20 }).cil(0.03, 0.03, 0.7, c.metal, { y: 0.4, lados: 8 }).torno([[0, 0], [0.42, 0], [0.4, 0.06], [0.25, 0.42], [0.17, 0.6], [0.2, 0.76], [0.23, 0.9], [0.15, 1.02], [0, 1.03]], c.tecido, { y: 0.52, lados: 22, base: escuro(c.tecido, 0.25), sz: 0.82 });
      o.torno([[0, 0], [0.19, 0], [0.19, 0.07], [0, 0.07]], c.metal, { y: 1.08, lados: 20, sz: 0.84 }).torno([[0, 0], [0.12, 0], [0.065, 0.06], [0.06, 0.16], [0.075, 0.2], [0, 0.22]], p, { y: 1.52, lados: 14 }).bola(0.045, c.metal, { y: 1.77, lados: 8 }); for (const s of [-1, 1]) o.bola(0.1, c.tecido, { x: s * 0.21, y: 1.41, lados: 12 }).cil(0.045, 0.035, 0.42, p, { x: s * 0.28, y: 1.2, rz: s * 0.2, lados: 8 });
      argola(o, 0.12, 0.028, c.flor2, { y: 1.55, rx: G, sy: 0.9 }); for (let j = 0; j < 8; j++) { const a = j * PI / 4; o.bola(0.04, NEVE, { x: Math.sin(a) * 0.355, z: Math.cos(a) * 0.29, y: 0.68, lados: 6 }); }
    },
    arara(o) {
      const c = o.est.c, cs = [c.tecido, c.flor2, c.tecido2, c.lencol, c.porta, c.flor, c.tecido2]; for (const s of [-1, 1]) { vara(o, [s * 0.86, 0.06, -0.32], [s * 0.86, 0.06, 0.32], 0.035, FERRO, 8); vara(o, [s * 0.86, 0.06, 0], [s * 0.86, 1.62, 0], 0.03, FERRO, 8); for (const z of [-0.3, 0.3]) o.bola(0.055, FERRO2, { x: s * 0.86, y: 0.05, z, lados: 8 }); } vara(o, [-0.92, 1.62, 0], [0.92, 1.62, 0], 0.03, c.metal, 8); vara(o, [-0.86, 0.3, 0], [0.86, 0.3, 0], 0.025, FERRO, 6);
      cs.forEach((cor, j) => em(o, { x: -0.63 + j * 0.21, y: 1.6, ry: G - 0.42 }, () => { tubo(o, [[0, 0.02, 0], [0.04, -0.02, 0], [0, -0.09, 0]], 0.01, ACO, {}, 5, 4); const l = j % 3 === 1; recorte(o, l ? [[-0.3, -1.0], [0.3, -1.0], [0.13, -0.5], [0.17, -0.16], [0.05, -0.1], [-0.05, -0.1], [-0.17, -0.16], [-0.13, -0.5]] : camiseta(0, -0.49, 1.6), 0.07, cor, { base: escuro(cor, 0.2) }); }));
      for (const x of [-0.45, 0.4]) bl(o, 0.42, 0.18, 0.3, x < 0 ? c.piso : c.porta, { x, y: 0.42, r: 0.02 });
    },
    provador(o) {
      const c = o.est.c; for (const s of [-1, 1]) bl(o, 0.09, 1.95, 1.2, c.empena, { x: s * 0.8, y: 0.98, z: -0.35, base: c.parede2 }); bl(o, 1.62, 1.95, 0.09, c.empena, { y: 0.98, z: -0.92, base: c.parede2 }); bl(o, 1.8, 0.12, 1.32, c.movel, { y: 1.98, z: -0.35, base: c.movel2 }); bl(o, 1.6, 0.06, 1.2, c.tecido2, { y: 0.03, z: -0.35 });
      bl(o, 0.72, 1.4, 0.05, c.movel2, { y: 1.08, z: -0.86 }); bl(o, 0.6, 1.28, 0.06, '#cfeaf4', { y: 1.08, z: -0.85, r: 0.02 }); vara(o, [-0.76, 1.8, 0.18], [0.76, 1.8, 0.18], 0.025, c.metal, 8); cortina(o, -0.74, 0.0, 0.08, 1.8, 0.18, c.tecido, 5); for (let j = 0; j < 5; j++) argola(o, 0.05, 0.012, c.metal, { x: -0.66 + j * 0.15, y: 1.8, z: 0.18, ry: G }, 8);
      bl(o, 0.46, 0.4, 0.34, c.flor2, { x: 0.48, y: 0.24, z: -0.6, r: 0.08 }); recorte(o, camiseta(0, 0, 0.62), 0.03, NEVE, { x: 0, y: 1.98, z: 0.32 });
    },
    freezer(o) {
      const c = o.est.c, sab = ['#ffb3c4', '#fff0cf', '#9c6a50', '#a8e0c0', '#ff9a7a', '#c7a8ec', '#ffd873', '#f27a9a']; o.bloco(1.86, 0.72, 0.96, NEVE, { y: 0.42, z: -0.1, r: 0.07, base: NEVE2 }); bl(o, 1.76, 0.08, 0.84, FERRO2, { y: 0.04, z: -0.1 });
      for (let j = 0; j < 9; j++) cx(o, 0.104, 0.46, 0.03, j % 2 ? NEVE : '#ff8fa8', { x: -0.83 + j * 0.2075, y: 0.42, z: 0.39 }); bl(o, 1.9, 0.07, 1.0, '#ff8fa8', { y: 0.79, z: -0.1 });
      for (let j = 0; j < 8; j++) { const x = -0.66 + j % 4 * 0.44, z = -0.3 + Math.floor(j / 4) * 0.4; bl(o, 0.38, 0.1, 0.34, ACO, { x, y: 0.85, z, r: 0.02 }); o.bola(0.17, sab[j], { x, y: 0.9, z, sy: 0.75, lados: 12, base: escuro(sab[j], 0.12) }).bola(0.1, sab[j], { x: x + 0.05, y: 1.0, z: z - 0.03, lados: 9 }); }
      cx(o, 1.84, 0.5, 0.02, '#d6f2f7', { y: 1.02, z: 0.31, rx: -0.42, vidro: true }); cx(o, 1.84, 0.02, 0.5, '#d6f2f7', { y: 1.25, z: -0.02, vidro: true }); for (const s of [-1, 1]) recorte(o, [[-0.36, 0], [0.5, 0], [0.26, 0.45], [-0.36, 0.45]], 0.03, '#ff8fa8', { x: s * 0.92, y: 0.81, z: 0, ry: -G }); cx(o, 1.84, 0.05, 0.14, NEVE, { y: 1.26, z: -0.3 });
    },
    casquinhag(o) { em(o, { y: 0.06, sx: 0.86, sy: 0.86, sz: 0.86 }, () => N.casquinhona(o)); },
    casquinhona(o) { // em tamanho cheio passaria do beiral
      const z = o.est.esp / 2 + 0.36, C = '#e6ab62', E = '#b87a44'; cx(o, 0.5, 0.34, 0.06, FERRO, { y: 0.98, z: o.est.esp / 2 + 0.03 }); cx(o, 0.1, 0.1, 0.4, FERRO, { y: 0.98, z: z - 0.18 }); o.torno([[0, 0], [0.05, 0.02], [0.33, 0.94], [0, 0.94]], C, { y: 0.3, z, lados: 20, base: E, vinco: 0.8 }).torno([[0, 0], [0.35, 0], [0.38, 0.13], [0, 0.13]], '#f0bd78', { y: 1.17, z, lados: 20, base: E, vinco: 0.8 });
      for (let j = 0; j < 8; j++) for (const s of [-1, 1]) { const p = Array.from({ length: 5 }, (_, n) => { const t = 0.12 + n / 4 * 0.8, a = j * PI / 4 + s * t * 0.9, r = 0.05 + 0.29 * t; return [Math.sin(a) * r, 0.3 + 0.93 * t, z + Math.cos(a) * r]; }); for (let n = 0; n < 4; n++) vara(o, p[n], p[n + 1], 0.012, E); }
      o.bola(0.4, '#ff9db4', { y: 1.42, z, lados: 20, base: '#e0708f' }).bola(0.34, '#fff2d8', { y: 1.8, z, lados: 18, base: '#eecfa8' }); for (let j = 0; j < 9; j++) { const a = j / 9 * 2 * PI; o.bola(0.095, '#ff9db4', { x: Math.sin(a) * 0.35, z: z + Math.cos(a) * 0.35, y: 1.27 - j % 2 * 0.05, lados: 8, base: '#e0708f' }); }
      o.bola(0.09, '#e2434f', { y: 2.17, z, lados: 10 }); tubo(o, [[0, 2.22, z], [0.03, 2.32, z], [0.1, 2.38, z]], 0.012, VERDE2, {}, 5, 4); for (let j = 0; j < 12; j++) { const a = j * 2.4, h = 0.3 + j % 4 * 0.15, r = Math.sqrt(1 - h * h) * 0.345; cx(o, 0.025, 0.025, 0.09, ['#ff7f9c', '#5fc2d0', '#ffc545'][j % 3], { x: Math.sin(a) * r, z: z + Math.cos(a) * r, y: 1.8 + h * 0.345, ry: a + 1, rx: j }); }
    },
    prateleira(o) {
      const c = o.est.c, cs = [c.tecido, c.flor2, c.tecido2, c.porta, c.flor, c.lencol]; for (const s of [-1, 1]) bl(o, 0.08, 1.8, 0.5, c.movel, { x: s * 0.9, y: 0.9, z: -0.6, base: c.movel2 }); cx(o, 1.76, 1.7, 0.04, c.movel2, { y: 0.92, z: -0.83 }); for (let l = 0; l < 4; l++) cx(o, 1.76, 0.06, 0.5, c.piso, { y: 0.14 + l * 0.52, z: -0.6 }); bl(o, 1.9, 0.09, 0.56, c.movel, { y: 1.8, z: -0.6 });
      for (let j = 0; j < 4; j++) for (let n = 0; n < 3; n++) cx(o, 0.32, 0.07, 0.34, cs[(j * 2 + n) % 6], { x: -0.63 + j * 0.42, y: 0.21 + n * 0.075, z: -0.58 }); for (let j = 0; j < 6; j++) o.torno([[0, 0], [0.09, 0], [0.09, 0.2], [0.035, 0.28], [0.035, 0.34], [0, 0.34]], cs[j], { x: -0.7 + j * 0.28, y: 0.69, z: -0.56, lados: 10 });
      for (let j = 0; j < 4; j++) bl(o, 0.3, 0.24 + j % 2 * 0.1, 0.32, cs[(j + 3) % 6], { x: -0.63 + j * 0.42, y: 1.33 + j % 2 * 0.05, z: -0.58, r: 0.02 }); for (const x of [-0.5, 0.45]) o.bola(0.13, c.flor2, { x, y: 1.93, z: -0.58, lados: 12 });
    },
    letreiroroupa(o) { const c = o.est.c; placa(o, NEVE, z => recorte(o, camiseta(0, -0.02, 1.02), 0.05, c.tecido, { z }), redonda(o)); },
    letreirolivro(o) { const c = o.est.c; placa(o, c.flor2, z => { for (const s of [-1, 1]) { recorte(o, [[0, -0.17], [s * 0.25, -0.12], [s * 0.25, 0.16], [0, 0.11]], 0.05, NEVE, { z }); for (let j = 0; j < 3; j++) cx(o, 0.14, 0.018, 0.02, c.tecido2, { x: s * 0.125, y: 0.07 - j * 0.07, z: z + 0.025, rz: s * 0.19 }); } cx(o, 0.03, 0.3, 0.06, c.tecido2, { y: -0.03, z }); }, quadrada(o)); },
    letreirohalter(o) { const c = o.est.c; placa(o, c.tecido2, z => { cx(o, 0.44, 0.05, 0.05, ACO, { z }); for (const s of [-1, 1]) { bl(o, 0.075, 0.3, 0.07, NEVE, { x: s * 0.13, z, r: 0.02 }); bl(o, 0.06, 0.2, 0.07, c.metal, { x: s * 0.21, z, r: 0.02 }); } }, redonda(o)); },
    // ---------- escola ----------
    carteira(o) {
      const c = o.est.c; bl(o, 0.98, 0.07, 0.6, c.piso, { y: 0.78, z: 0.34, rx: 0.06 }); cx(o, 0.86, 0.12, 0.46, FERRO2, { y: 0.68, z: 0.34 }); for (const x of [-0.42, 0.42]) { vara(o, [x, 0.02, 0.62], [x, 0.7, 0.5], 0.025, FERRO, 7); vara(o, [x, 0.02, 0.06], [x, 0.7, 0.18], 0.025, FERRO, 7); }
      bl(o, 0.52, 0.06, 0.48, c.tecido2, { y: 0.46, z: -0.42 }); bl(o, 0.52, 0.32, 0.06, c.tecido2, { y: 0.86, z: -0.68, rx: -0.12 }); for (const x of [-0.2, 0.2]) { vara(o, [x, 0.02, -0.22], [x, 0.46, -0.26], 0.022, FERRO, 7); vara(o, [x, 0.02, -0.72], [x, 0.46, -0.6], 0.022, FERRO, 7); vara(o, [x, 0.46, -0.62], [x, 0.8, -0.67], 0.022, FERRO, 7); }
      for (const s of [-1, 1]) cx(o, 0.19, 0.02, 0.26, NEVE, { x: -0.12 + s * 0.098, y: 0.83, z: 0.34, rz: s * 0.06, rx: 0.06 }); vara(o, [0.24, 0.835, 0.24], [0.3, 0.825, 0.46], 0.014, c.metal); o.bola(0.075, '#e2504c', { x: 0.36, y: 0.88, z: 0.2, sy: 0.92, lados: 10 }); cx(o, 0.02, 0.05, 0.02, VERDE2, { x: 0.36, y: 0.96, z: 0.2 });
    },
    lousa(o) {
      const c = o.est.c, z = -0.7; for (const x of [-0.74, 0.74]) { bl(o, 0.09, 1.9, 0.09, c.movel2, { x, y: 0.95, z: z - 0.06 }); bl(o, 0.1, 0.07, 0.6, c.movel2, { x, y: 0.04, z }); } bl(o, 1.92, 1.22, 0.09, c.movel, { y: 1.28, z, base: c.movel2 }); cx(o, 1.76, 1.06, 0.03, '#2f6f63', { y: 1.28, z: z + 0.05, base: '#28584f' }); bl(o, 1.7, 0.06, 0.16, c.movel, { y: 0.7, z: z + 0.1 });
      const g = NEVE, q = z + 0.07, risco = (a, b, cor = g) => vara(o, [...a, q], [...b, q], 0.014, cor); // casinha, sol e conta de giz
      risco([-0.68, 0.98], [-0.68, 1.3]); risco([-0.68, 1.3], [-0.46, 1.52]); risco([-0.46, 1.52], [-0.24, 1.3]); risco([-0.24, 1.3], [-0.24, 0.98]); risco([-0.24, 0.98], [-0.68, 0.98]); risco([-0.68, 1.3], [-0.24, 1.3]); argola(o, 0.1, 0.014, c.flor2, { x: 0.02, y: 1.6, z: q }, 14); for (let j = 0; j < 8; j++) { const a = j * PI / 4; risco([0.02 + Math.cos(a) * 0.14, 1.6 + Math.sin(a) * 0.14], [0.02 + Math.cos(a) * 0.2, 1.6 + Math.sin(a) * 0.2], c.flor2); }
      risco([0.2, 1.12], [0.2, 1.36]); risco([0.3, 1.24], [0.44, 1.24]); risco([0.37, 1.17], [0.37, 1.31]); risco([0.54, 1.12], [0.54, 1.36]); for (const y of [1.2, 1.28]) risco([0.63, y], [0.77, y]); for (const [x, cor] of [[-0.4, g], [-0.25, c.flor], [-0.1, c.flor2]]) cx(o, 0.11, 0.03, 0.03, cor, { x, y: 0.745, z: z + 0.1 }); bl(o, 0.22, 0.07, 0.09, c.tecido, { x: 0.45, y: 0.76, z: z + 0.1, r: 0.02 });
    },
    globo(o) {
      const c = o.est.c; o.cil(0.3, 0.36, 0.07, c.movel2, { y: 0.035, lados: 20 }).torno([[0, 0], [0.1, 0], [0.05, 0.12], [0.045, 0.42], [0.09, 0.5], [0, 0.52]], c.movel, { y: 0.07, lados: 14 }); em(o, { y: 1.08, rz: -0.4 }, () => {
        o.bola(0.42, '#5fb4d8', { lados: 26, base: '#3f7fba' }); vara(o, [0, -0.52, 0], [0, 0.52, 0], 0.022, c.metal, 8); for (const [la, lo, r, a] of [[0.7, 0.1, 0.17, 1.5], [0.2, 0.5, 0.12, 1.1], [-0.3, 0.75, 0.13, 0.8], [0.65, 2.0, 0.2, 1.7], [0.05, 2.2, 0.16, 1], [-0.35, 3.6, 0.12, 1.3], [0.6, 3.9, 0.2, 1.5], [0.35, 5.1, 0.13, 1], [-0.1, 5.4, 0.16, 0.9], [1.35, 0, 0.13, 1], [-1.35, 0, 0.15, 1]]) { const y = Math.sin(la) * 0.395, h = Math.cos(la) * 0.395; o.bola(r, Math.abs(la) > 1.2 ? NEVE : la > 0.3 ? '#7fc07a' : '#c9b46a', { x: Math.sin(lo) * h, z: Math.cos(lo) * h, y, sx: a, ry: lo, sz: 0.35, ordem: 'YXZ', lados: 11 }); }
        o.por(new T.TorusGeometry(0.49, 0.028, 6, 22, PI), c.metal, { rz: G }); });
    },
    armarioescola(o) {
      const c = o.est.c, cs = [c.porta, c.flor2, c.tecido2]; bl(o, 1.9, 1.9, 0.6, FERRO2, { y: 0.97, z: -0.6, base: FERRO }); cs.forEach((k, j) => { const x = -0.61 + j * 0.61; bl(o, 0.57, 1.78, 0.06, k, { x, y: 0.98, z: -0.28, base: escuro(k, 0.25) }); for (let n = 0; n < 3; n++) for (const y of [1.6, 0.36]) cx(o, 0.32, 0.03, 0.02, escuro(k, 0.55), { x, y: y - n * 0.075, z: -0.245 }); cx(o, 0.035, 0.18, 0.05, ACO, { x: x + 0.2, y: 0.98, z: -0.235 }); cx(o, 0.17, 0.1, 0.02, NEVE, { x, y: 1.75, z: -0.245 }); });
      recorte(o, [[0, 0.13], [0.04, 0.04], [0.13, 0.04], [0.06, -0.02], [0.09, -0.12], [0, -0.06], [-0.09, -0.12], [-0.06, -0.02], [-0.13, 0.04], [-0.04, 0.04]].reverse(), 0.02, NEVE, { x: 0, y: 1.2, z: -0.245 }); o.bola(0.12, '#ff9a5a', { x: -0.55, y: 2.04, z: -0.55, lados: 14 }); bl(o, 0.4, 0.09, 0.3, c.tecido, { x: 0.45, y: 1.96, z: -0.55, r: 0.02 }); bl(o, 0.36, 0.08, 0.28, NEVE, { x: 0.47, y: 2.05, z: -0.55, r: 0.02 });
    },
    sino(o) { // sino de recreio, preso na parede
      const c = o.est.c, z = o.est.esp / 2, y = 1.86; bl(o, 0.24, 0.5, 0.08, c.movel2, { y: 1.78, z: z + 0.04 }); cx(o, 0.09, 0.09, 0.62, c.movel2, { y, z: z + 0.33 }); vara(o, [0, 1.58, z + 0.05], [0, 1.84, z + 0.4], 0.035, c.movel2); o.torno([[0, 0], [0.33, 0], [0.3, 0.07], [0.22, 0.2], [0.18, 0.4], [0.09, 0.5], [0, 0.52]], c.metal, { y: 1.27, z: z + 0.46, lados: 22, base: escuro(c.metal, 0.3) }).bola(0.075, FERRO, { y: 1.24, z: z + 0.46, lados: 10 }); argola(o, 0.055, 0.018, c.metal, { y: 1.83, z: z + 0.46 }, 10); argola(o, 0.325, 0.022, escuro(c.metal, 0.18), { y: 1.29, z: z + 0.46, rx: G }, 22);
      tubo(o, [[0, 1.2, z + 0.46], [0.02, 1.0, z + 0.45], [0, 0.78, z + 0.46]], 0.016, c.lencol, {}, 6, 5); o.bola(0.05, c.tecido, { y: 0.75, z: z + 0.46, lados: 8 });
    },
    // ---------- saúde ----------
    maca(o) {
      const c = o.est.c; for (const x of [-0.36, 0.36]) for (const z of [-0.7, 0.7]) { roda(o, 0.08, 0.06, x, 0.09, z, FERRO, ACO); vara(o, [x, 0.12, z], [x, 0.48, z * 0.9], 0.028, ACO, 7); } bl(o, 0.86, 0.09, 1.82, ACO, { y: 0.5, r: 0.03 }); o.bloco(0.8, 0.16, 1.12, NEVE, { y: 0.62, z: 0.3, r: 0.06, base: NEVE2 }); em(o, { y: 0.56, z: -0.24, rx: 0.42 }, () => { o.bloco(0.8, 0.15, 0.7, NEVE, { y: 0.06, z: -0.33, r: 0.06, base: NEVE2 }).bloco(0.58, 0.14, 0.32, '#ffffff', { y: 0.19, z: -0.45, r: 0.06 }); });
      o.bloco(0.86, 0.1, 0.92, PANO, { y: 0.68, z: 0.4, r: 0.045, base: '#5aa89c' }); bl(o, 0.87, 0.05, 0.16, NEVE, { y: 0.735, z: -0.02 }); for (const s of [-1, 1]) { vara(o, [s * 0.45, 0.88, -0.35], [s * 0.45, 0.88, 0.45], 0.022, ACO, 7); for (let j = 0; j < 4; j++) vara(o, [s * 0.45, 0.52, -0.3 + j * 0.23], [s * 0.45, 0.88, -0.3 + j * 0.23], 0.014, ACO); } bl(o, 0.84, 0.42, 0.06, VERDE, { y: 0.72, z: 0.93, r: 0.028 }); bl(o, 0.84, 0.66, 0.06, VERDE, { y: 0.84, z: -0.93, r: 0.028 }); recorte(o, coracao(0.13), 0.03, NEVE, { y: 0.74, z: 0.965 });
    },
    cortinaleito(o) {
      for (const x of [-0.92, 0.92]) o.cil(0.03, 0.03, 1.9, ACO, { x, y: 0.95, z: -0.6, lados: 8 }).cil(0.13, 0.15, 0.05, FERRO2, { x, y: 0.025, z: -0.6, lados: 12 }); vara(o, [-0.95, 1.9, -0.6], [0.95, 1.9, -0.6], 0.03, ACO, 8); cortina(o, -0.88, 0.42, 0.22, 1.84, -0.6, PANO, 8); for (let j = 0; j < 8; j++) argola(o, 0.05, 0.011, ACO, { x: -0.82 + j * 0.168, y: 1.88, z: -0.6, ry: G }, 8); cx(o, 1.3, 0.1, 0.13, NEVE, { x: -0.23, y: 0.42, z: -0.6 });
    },
    soro(o) {
      for (let j = 0; j < 5; j++) { const a = j * 2 * PI / 5; vara(o, [0, 0.12, 0], [Math.sin(a) * 0.32, 0.08, Math.cos(a) * 0.32], 0.022, FERRO2); o.bola(0.05, FERRO, { x: Math.sin(a) * 0.33, z: Math.cos(a) * 0.33, y: 0.05, lados: 8 }); } vara(o, [0, 0.1, 0], [0, 1.85, 0], 0.024, ACO, 8); tubo(o, [[-0.3, 1.76, 0], [-0.26, 1.84, 0], [0, 1.85, 0], [0.26, 1.84, 0], [0.3, 1.76, 0]], 0.02, ACO);
      bl(o, 0.24, 0.42, 0.1, '#ccecf6', { x: -0.28, y: 1.5, r: 0.045, seg: 2 }); bl(o, 0.21, 0.2, 0.105, '#7fcbe6', { x: -0.28, y: 1.42, r: 0.04 }); recorte(o, cruz(0.06, 0.022), 0.02, VERDE, { x: -0.28, y: 1.57, z: 0.055 }); tubo(o, [[-0.28, 1.3, 0], [-0.3, 1.0, 0.06], [-0.1, 0.72, 0.16], [0.12, 0.8, 0.18], [0.16, 0.98, 0.14]], 0.013, '#a9dcec', {}, 14, 5); bl(o, 0.2, 0.28, 0.14, NEVE, { y: 1.02, z: 0.09 }); cx(o, 0.14, 0.08, 0.02, '#7af0b0', { y: 1.08, z: 0.165, luz: true });
    },
    recepcao(o) {
      const c = o.est.c, faz = (r0, r1) => [...arcoPts(0, 1.0, r1, PI * 1.2, PI * 1.8, 14), ...arcoPts(0, 1.0, r0, PI * 1.2, PI * 1.8, 14).reverse()].map(([x, z]) => [x, 0.0 - z]);
      chao(o, faz(0.82, 1.16), 0, 0.88, NEVE, { z: -0.42, base: NEVE2, vinco: 0.6 }); chao(o, faz(0.76, 1.24), 0.88, 0.96, VERDE, { z: -0.42, vinco: 0.6 }); chao(o, faz(1.13, 1.19), 0.08, 0.2, VERDE, { z: -0.42, vinco: 0.6 }); recorte(o, coracao(0.2), 0.06, VERDE, { y: 0.55, z: 0.76 });
      bl(o, 0.46, 0.32, 0.04, FERRO, { x: -0.28, y: 1.24, z: 0.52, ry: PI + 0.25 }); cx(o, 0.04, 0.14, 0.04, FERRO, { x: -0.28, y: 1.02, z: 0.52 }); cx(o, 0.2, 0.02, 0.14, FERRO, { x: -0.28, y: 0.97, z: 0.52 }); o.cil(0.1, 0.07, 0.15, c.vaso, { x: 0.42, y: 1.03, z: 0.42, lados: 12 }); for (let j = 0; j < 5; j++) o.bola(0.085, j % 2 ? c.folha : c.folha2, { x: 0.42 + Math.cos(j * 1.3) * 0.07, y: 1.17 + j % 2 * 0.06, z: 0.42 + Math.sin(j * 1.3) * 0.07, lados: 8 });
      o.cil(0.03, 0.03, 0.44, FERRO2, { y: 0.24, z: -0.35, lados: 8 }).cil(0.24, 0.26, 0.05, FERRO2, { y: 0.03, z: -0.35, lados: 14 }).cil(0.24, 0.22, 0.1, VERDE, { y: 0.5, z: -0.35, lados: 16 }); bl(o, 0.42, 0.3, 0.06, VERDE, { y: 0.78, z: -0.58 });
    },
    cruzverde(o) { const z = o.est.esp / 2; recorte(o, cruz(0.55, 0.21), 0.12, VERDE2, { y: 1.3, z: z + 0.07 }); recorte(o, cruz(0.5, 0.165), 0.06, VERDE, { y: 1.3, z: z + 0.14, base: '#3fae7a' }); recorte(o, coracao(0.17, 0, -0.01), 0.05, '#e9fff2', { y: 1.3, z: z + 0.18, luz: true }); if (o.est.acesa) o.brilhos.push([0, 1.3, z + 0.35, 1.0]); },
    // ---------- academia ----------
    esteira(o) {
      const c = o.est.c; o.bloco(0.86, 0.17, 1.72, FERRO2, { y: 0.13, z: -0.05, r: 0.05, base: FERRO }); cx(o, 0.58, 0.02, 1.6, '#2f2a45', { y: 0.225, z: -0.05 }); for (let j = 0; j < 5; j++) cx(o, 0.5, 0.008, 0.03, FERRO2, { y: 0.238, z: -0.7 + j * 0.32 }); for (const s of [-1, 1]) { cx(o, 0.09, 0.03, 1.6, c.metal, { x: s * 0.36, y: 0.225, z: -0.05 }); vara(o, [s * 0.38, 0.15, 0.68], [s * 0.38, 1.2, 0.82], 0.035, ACO, 8); vara(o, [s * 0.38, 1.05, 0.78], [s * 0.38, 0.98, 0.2], 0.032, '#38334f', 8); }
      bl(o, 0.86, 0.36, 0.1, '#38334f', { y: 1.3, z: 0.8, rx: 0.35, r: 0.04 }); em(o, { y: 1.3, z: 0.8, rx: 0.35 }, () => { cx(o, 0.44, 0.2, 0.02, '#8ff0ff', { y: 0.03, z: -0.055, luz: true }); for (const x of [-0.32, 0.32]) o.cil(0.045, 0.045, 0.03, x < 0 ? '#ff5a5a' : VERDE, { x, y: 0.02, z: -0.055, rx: G, lados: 10 }); });
    },
    bicicleta(o) {
      const c = o.est.c, k = c.tecido; for (const z of [-0.62, 0.62]) { vara(o, [-0.3, 0.06, z], [0.3, 0.06, z], 0.045, FERRO, 8); for (const s of [-1, 1]) o.bola(0.06, '#2f2a45', { x: s * 0.31, y: 0.06, z, lados: 8 }); } vara(o, [0, 0.08, -0.62], [0, 0.08, 0.62], 0.045, k, 8);
      o.cil(0.32, 0.32, 0.09, FERRO, { y: 0.45, z: 0.36, rz: G, lados: 22 }).cil(0.24, 0.24, 0.11, c.metal, { y: 0.45, z: 0.36, rz: G, lados: 20 }).cil(0.08, 0.08, 0.15, FERRO, { y: 0.45, z: 0.36, rz: G, lados: 10 }); vara(o, [0, 0.1, -0.45], [0, 0.98, -0.34], 0.045, k, 8); vara(o, [0, 0.42, -0.1], [0, 1.18, 0.5], 0.045, k, 8); vara(o, [0, 0.55, -0.4], [0, 0.42, -0.08], 0.045, k, 8); o.bloco(0.32, 0.1, 0.4, '#38334f', { y: 1.03, z: -0.36, r: 0.045 });
      o.cil(0.12, 0.12, 0.14, FERRO2, { y: 0.4, z: -0.08, rz: G, lados: 14 }); for (const s of [-1, 1]) { vara(o, [s * 0.1, 0.4, -0.08], [s * 0.1, 0.4 - s * 0.17, -0.08 + s * 0.08], 0.02, ACO); bl(o, 0.13, 0.04, 0.17, '#38334f', { x: s * 0.18, y: 0.4 - s * 0.18, z: -0.08 + s * 0.08, r: 0.015 }); tubo(o, [[0, 1.16, 0.5], [s * 0.2, 1.2, 0.48], [s * 0.27, 1.24, 0.34], [s * 0.26, 1.26, 0.2]], 0.03, '#38334f'); } bl(o, 0.26, 0.18, 0.05, '#38334f', { y: 1.32, z: 0.54, rx: 0.4 }); cx(o, 0.18, 0.1, 0.02, '#8ff0ff', { y: 1.32, z: 0.508, rx: 0.4, luz: true });
    },
    supino(o) {
      const c = o.est.c; o.bloco(0.42, 0.14, 1.4, c.tecido, { y: 0.5, z: 0.12, r: 0.06, base: escuro(c.tecido) }); vara(o, [0, 0.4, -0.5], [0, 0.4, 0.72], 0.045, FERRO); for (const z of [0.66, -0.4]) { vara(o, [0, 0.42, z], [0, 0.05, z], 0.045, FERRO); bl(o, 0.62, 0.07, 0.1, FERRO, { y: 0.04, z }); }
      for (const s of [-1, 1]) { bl(o, 0.09, 1.2, 0.09, FERRO2, { x: s * 0.42, y: 0.6, z: -0.62 }); bl(o, 0.1, 0.07, 0.5, FERRO2, { x: s * 0.42, y: 0.04, z: -0.56 }); bl(o, 0.11, 0.09, 0.2, c.metal, { x: s * 0.42, y: 1.12, z: -0.54 }); disco(o, 0.3, 0.09, s * 0.7, 1.22, -0.5, c.tecido2); disco(o, 0.22, 0.08, s * 0.79, 1.22, -0.5, c.metal); disco(o, 0.05, 0.06, s * 0.86, 1.22, -0.5, ACO); } vara(o, [-0.96, 1.22, -0.5], [0.96, 1.22, -0.5], 0.026, ACO, 8); vara(o, [-0.42, 0.85, -0.62], [0.42, 0.85, -0.62], 0.035, FERRO2);
    },
    halteres(o) {
      const c = o.est.c, cs = [c.tecido, c.metal, c.tecido2, c.porta]; for (const s of [-1, 1]) { vara(o, [s * 0.88, 0.03, 0.05], [s * 0.88, 1.08, -0.72], 0.045, FERRO); vara(o, [s * 0.88, 0.04, -0.8], [s * 0.88, 0.04, 0.12], 0.045, FERRO); vara(o, [s * 0.88, 0.04, -0.72], [s * 0.88, 1.08, -0.72], 0.045, FERRO); }
      for (let l = 0; l < 3; l++) { const y = 0.24 + l * 0.36, z = -0.12 - l * 0.265; bl(o, 1.76, 0.05, 0.3, FERRO2, { y, z, rx: 0.25, r: 0.02 }); const r = 0.125 - l * 0.014; for (let j = 0; j < 4; j++) { const x = -0.63 + j * 0.42; vara(o, [x - 0.1, y + 0.15, z], [x + 0.1, y + 0.15, z], 0.022, ACO, 6); for (const s of [-1, 1]) o.cil(r, r, 0.095, cs[(j + l) % 4], { x: x + s * 0.12, y: y + 0.15, z, rz: G, lados: 8, base: escuro(cs[(j + l) % 4]) }); } }
      o.bola(0.24, c.flor, { x: 0.45, y: 0.24, z: 0.6, lados: 16, base: escuro(c.flor, 0.2) }); // bola de exercício
    },
    espelhogrande(o) { const c = o.est.c; bl(o, 1.94, 1.86, 0.08, c.metal, { y: 1.02, z: -0.82, base: escuro(c.metal, 0.25) }); cx(o, 1.8, 1.72, 0.02, '#cfe8f4', { y: 1.02, z: -0.775, base: '#a9c6e6' }); for (const [x, w] of [[-0.45, 0.2], [-0.2, 0.08], [0.55, 0.14]]) recorte(o, [[x - w, -0.8], [x, -0.8], [x + 0.34, 0.8], [x + 0.34 - w, 0.8]], 0.006, '#f1fbff', { y: 1.02, z: -0.762 }); vara(o, [-0.92, 0.92, -0.62], [0.92, 0.92, -0.62], 0.035, c.piso, 8); for (const x of [-0.75, 0.75]) vara(o, [x, 0.92, -0.62], [x, 0.92, -0.78], 0.022, ACO); for (const x of [-0.7, 0.7]) bl(o, 0.2, 0.1, 0.26, FERRO, { x, y: 0.05, z: -0.8 }); },
    // ---------- cais ----------
    cabeco(o) {
      const c = o.est.c; o.cil(0.34, 0.38, 0.08, FERRO2, { y: 0.04, lados: 18 }).torno([[0, 0], [0.22, 0], [0.16, 0.12], [0.15, 0.4], [0.27, 0.5], [0.28, 0.6], [0.2, 0.68], [0, 0.7]], FERRO, { y: 0.07, lados: 20, base: '#352f52' }); for (let j = 0; j < 3; j++) argola(o, 0.19, 0.042, j % 2 ? '#e8cf9e' : '#d9b983', { y: 0.24 + j * 0.075, rx: G }, 18);
      tubo(o, [[0.17, 0.24, 0.05], [0.3, 0.12, 0.2], [0.42, 0.05, 0.34], [0.5, 0.05, 0.5]], 0.04, '#d9b983', {}, 10, 6); for (let j = 0; j < 3; j++) argola(o, 0.26 - j * 0.075, 0.04, j % 2 ? '#e8cf9e' : '#d9b983', { x: 0.5, z: 0.56, y: 0.05 + j * 0.02, rx: G }, 18); for (let j = 0; j < 4; j++) o.bola(0.04, ACO, { x: Math.cos(j * G + 0.78) * 0.31, z: Math.sin(j * G + 0.78) * 0.31, y: 0.09, lados: 6 });
    },
    caixaspeixe(o) {
      const c = o.est.c, caixa = (x, y, z, ry, k, cheia) => em(o, { x, y, z, ry }, () => { cx(o, 0.76, 0.04, 0.5, escuro(k, 0.3), { y: 0.03 }); for (const s of [-1, 1]) { for (const h of [0.1, 0.26]) { cx(o, 0.8, 0.12, 0.04, k, { y: h, z: s * 0.26 }); cx(o, 0.04, 0.12, 0.5, k, { y: h, x: s * 0.38 }); } for (const d of [-1, 1]) cx(o, 0.06, 0.32, 0.06, escuro(k, 0.25), { x: s * 0.37, y: 0.17, z: d * 0.24 }); }
        if (cheia) { cx(o, 0.72, 0.06, 0.48, '#e6f6fc', { y: 0.23 }); for (let j = 0; j < 5; j++) { const p = { x: -0.26 + j * 0.13, y: 0.3, z: j % 2 * 0.05 - 0.02 }, f = ['#8fb6d6', '#ff9f86', '#a9c9dc'][j % 3]; o.bola(0.17, f, { ...p, sx: 0.36, sy: 0.4, lados: 9 }); recorte(o, [[0, 0], [0.08, 0.13], [-0.08, 0.13]].reverse(), 0.03, f, { x: p.x, y: p.y, z: p.z - 0.13, rx: -G }); o.bola(0.018, '#2f2a45', { x: p.x + 0.04, y: p.y + 0.05, z: p.z + 0.11, lados: 5 }); } } });
      caixa(-0.4, 0, -0.3, 0.05, c.piso); caixa(0.45, 0, -0.35, -0.08, c.tecido2, true); caixa(-0.38, 0.34, -0.3, -0.1, c.porta, true); caixa(0.05, 0, 0.42, 0.25, c.piso2, true);
    },
    rede(o) {
      const c = o.est.c, NX = 9, NY = 6, P = (i, j) => { const u = i / NX, v = j / NY; return [-0.84 + u * 1.68, 1.62 - Math.sin(u * PI * 2) ** 2 * 0.1 * (1 - v) - v * (1.12 + Math.sin(u * PI) * 0.18), Math.sin(u * PI * 2 + 0.5) * 0.09 * v + 0.12 * v]; }; for (const x of [-0.9, 0.9]) { o.cil(0.05, 0.06, 1.8, c.viga, { x, y: 0.9, lados: 8, base: c.viga2 }).bola(0.07, c.metal, { x, y: 1.82, lados: 8 }); vara(o, [x, 0.6, 0], [x, 0.04, -0.42], 0.03, c.viga2); vara(o, [x, 0.6, 0], [x, 0.04, 0.42], 0.03, c.viga2); }
      vara(o, [-0.9, 1.68, 0], [0.9, 1.68, 0], 0.03, c.viga, 7); for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { if (i < NX) vara(o, P(i, j), P(i + 1, j), 0.011, '#eadfc0'); if (j < NY) vara(o, P(i, j), P(i, j + 1), 0.011, '#eadfc0'); } for (let i = 0; i <= NX; i++) o.bola(0.065, i % 2 ? '#ff8a5c' : NEVE, { x: P(i, NY)[0], y: P(i, NY)[1], z: P(i, NY)[2], lados: 9 }); recorte(o, Array.from({ length: 10 }, (_, j) => { const a = j * PI / 5 + PI * 0.1 * 5, r = j % 2 ? 0.07 : 0.16; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.05, '#ff9a6b', { x: 0.3, y: 1.05, z: 0.14 });
    },
    guindaste(o) {
      const c = o.est.c, k = '#f2b33d', b = '#b97a2c'; o.cil(0.6, 0.66, 0.16, FERRO2, { y: 0.08, lados: 20 }).cil(0.4, 0.44, 0.18, FERRO, { y: 0.24, lados: 18 }); bl(o, 0.6, 0.74, 0.7, k, { y: 0.7, z: -0.16, r: 0.06, base: b }); for (const s of [-1, 1]) cx(o, 0.02, 0.32, 0.36, '#bfe6f0', { x: s * 0.305, y: 0.82, z: -0.02 }); cx(o, 0.42, 0.32, 0.02, '#bfe6f0', { y: 0.82, z: 0.195 }); bl(o, 0.7, 0.07, 0.8, NEVE, { y: 1.1, z: -0.16 }); bl(o, 0.64, 0.42, 0.26, FERRO, { y: 0.54, z: -0.6, r: 0.05 });
      const A = [0, 1.1, -0.2], B = [0, 2.75, 0.95]; for (const s of [-1, 1]) { vara(o, [s * 0.16, ...A.slice(1)], [s * 0.05, ...B.slice(1)], 0.03, k); vara(o, [s * 0.16, 1.32, -0.42], [s * 0.05, 2.85, 0.86], 0.026, k); for (let j = 0; j < 7; j++) { const t = j / 7, u = (j + 0.5) / 7, x = s * (0.16 - 0.11 * t), x2 = s * (0.16 - 0.11 * u); vara(o, [x, 1.1 + 1.65 * t, -0.2 + 1.15 * t], [x2, 1.32 + 1.53 * u, -0.42 + 1.28 * u], 0.014, b); } } for (let j = 1; j < 7; j++) { const t = j / 7, x = 0.16 - 0.11 * t; vara(o, [-x, 1.1 + 1.65 * t, -0.2 + 1.15 * t], [x, 1.1 + 1.65 * t, -0.2 + 1.15 * t], 0.014, b); }
      o.cil(0.12, 0.12, 0.09, FERRO, { y: 2.8, z: 0.95, rz: G, lados: 14 }); vara(o, [0, 2.72, 1.06], [0, 1.72, 1.06], 0.014, '#2f2a45'); bl(o, 0.12, 0.18, 0.12, k, { y: 1.64, z: 1.06 }); o.por(new T.TorusGeometry(0.09, 0.026, 6, 12, PI * 1.4), ACO, { y: 1.45, z: 1.06, rz: PI * 0.95 }); for (const s of [-1, 1]) vara(o, [0, 1.38, 1.06], [s * 0.2, 1.12, 1.06], 0.01, '#d9b983'); bl(o, 0.52, 0.38, 0.42, c.piso, { y: 0.93, z: 1.06, base: c.piso2 }); for (const y of [0.8, 1.06]) cx(o, 0.55, 0.06, 0.45, c.movel2, { y, z: 1.06 });
    },
    boiasinal(o) { // bóia de sinalização, na água
      const k = '#e2504c'; o.torno([[0, -0.3], [0.4, -0.22], [0.52, 0], [0.52, 0.1], [0.44, 0.2], [0, 0.24]], k, { y: -0.16, lados: 24, base: escuro(k) }); argola(o, 0.51, 0.045, NEVE, { y: -0.08, rx: G }, 24); for (let j = 0; j < 4; j++) { const a = j * G + 0.78, x = Math.sin(a), z = Math.cos(a); vara(o, [x * 0.32, 0.06, z * 0.32], [x * 0.12, 1.0, z * 0.12], 0.028, NEVE); const p = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], q = (r, y) => [Math.sin(a + G) * r, y, Math.cos(a + G) * r]; vara(o, p(0.24, 0.42), q(0.24, 0.42), 0.02, k); vara(o, p(0.17, 0.75), q(0.17, 0.75), 0.02, k); } o.cil(0.17, 0.17, 0.06, k, { y: 1.02, lados: 14 }).cil(0.09, 0.09, 0.17, '#8ff0b0', { y: 1.13, lados: 12, luz: true }).torno([[0, 0.12], [0.05, 0.1], [0.14, 0], [0, 0]], k, { y: 1.21, lados: 14 }); if (o.est.acesa) o.brilhos.push([0, 1.13, 0, 0.9]); argola(o, 0.58, 0.02, '#e6f6fc', { y: -0.235, rx: G }, 24);
    },
  };
  { const { casquinhona, ...pecas } = N; Object.assign(FORMAS, pecas); }

  Object.assign(PECAS, {
    rua: 'Rua', ruacurva: 'Curva da rua', cruzamento: 'Cruzamento', faixa: 'Faixa de pedestre', semaforo: 'Semáforo', pontoonibus: 'Ponto de ônibus', hidrante: 'Hidrante', lixeira: 'Lixeira', carrinho: 'Carrinho',
    caixareg: 'Caixa da loja', manequim: 'Manequim', arara: 'Arara de roupas', provador: 'Provador', freezer: 'Freezer de sorvete', casquinhag: 'Casquinha gigante', prateleira: 'Prateleira', letreiroroupa: 'Placa de roupas',
    carteira: 'Carteira', lousa: 'Lousa', globo: 'Globo', armarioescola: 'Armário escolar', sino: 'Sino', letreirolivro: 'Placa de livro',
    maca: 'Maca', cortinaleito: 'Cortina de leito', soro: 'Suporte de soro', recepcao: 'Recepção', cruzverde: 'Cruz verde',
    esteira: 'Esteira', bicicleta: 'Bicicleta fixa', supino: 'Supino', halteres: 'Halteres', espelhogrande: 'Espelho grande', letreirohalter: 'Placa de halter',
    cabeco: 'Cabeço', caixaspeixe: 'Caixas de peixe', rede: 'Rede de pesca', guindaste: 'Guindaste', boiasinal: 'Bóia de sinal',
  });
  // cidade: true = segunda página da roda, para o anel de categorias caber no celular
  const nova = (nome, ...pecas) => { CATEGORIAS.push({ nome, pecas, cidade: true }); return pecas; };
  const ruas = ['rua', 'ruacurva', 'cruzamento', 'faixa'], soltas = ['semaforo', 'pontoonibus', 'hidrante', 'lixeira', 'carrinho'], cais = ['cabeco', 'caixaspeixe', 'rede', 'guindaste'];
  nova('Rua', ...ruas, ...soltas); nova('Loja', 'balcao', 'caixareg', 'manequim', 'arara', 'provador', 'freezer', 'prateleira', 'vitrine', 'casquinhag', 'letreiroroupa'); nova('Escola', 'carteira', 'lousa', 'globo', 'armarioescola', 'sino', 'letreirolivro'); nova('Saúde', 'maca', 'cortinaleito', 'soro', 'recepcao', 'cruzverde'); nova('Academia', 'esteira', 'bicicleta', 'supino', 'halteres', 'espelhogrande', 'letreirohalter'); nova('Cais', ...cais, 'boiasinal', 'palafita', 'ponte', 'barco');

  // famílias: k = calçada; a = anexo de fachada; v = vai também em cima de calçada, rua e ponte
  const fam = (l, ts) => ts.forEach(t => { Pecas.FAMILIAS[t] = l; }), anexos = ['casquinhag', 'letreiroroupa', 'sino', 'letreirolivro', 'cruzverde', 'letreirohalter'];
  fam('k', ruas); fam('v', [...soltas, ...cais]); fam('a', anexos); Pecas.PAREDE_LISA.push(...anexos); Pecas.NA_GRAMA.push(...soltas, ...cais); (Pecas.NA_AGUA_NOVAS = Pecas.NA_AGUA_NOVAS || []).push('boiasinal');
  const alt = (h, ...ts) => ts.forEach(t => { Pecas.ALTURAS[t] = h; }); alt(0.05, ...ruas); alt(1.3, 'semaforo', 'guindaste', ...anexos); alt(1, 'pontoonibus', 'manequim', 'arara', 'provador', 'prateleira', 'lousa', 'armarioescola', 'cortinaleito', 'soro', 'espelhogrande', 'rede'); alt(0.7, 'caixareg', 'freezer', 'globo', 'maca', 'recepcao', 'esteira', 'bicicleta', 'supino', 'halteres');
})();
