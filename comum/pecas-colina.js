// Casa na colina: casa redonda encostada na terra, com grama por cima. Carregar depois de pecas-cidade.js e antes de materiais.js.
// Morrinho (cobertura) e terra (do lado de fora da parede) seguem uma curva só, topo(d): d = distância da linha da parede, negativa para dentro da casa.
// A curva tem raio de 2 m com centro no canto de dentro do quadrado, por isso emenda reta nas vizinhas. As regras estão em motor.js (Pecas.TERRA).
(function () {
  const T = THREE, { H, F, FORMAS, PECAS, CATEGORIAS } = Pecas, G = Math.PI / 2;
  const GROSSO = 0.26, DESCE = 1.85, SOBRA = 0.28;
  const REBOCO = '#f3e2c4', REBOCO2 = '#dcc09a', PORTA = '#c8583f', PORTA2 = '#a8432f', PEDRA = '#b9b0c8', PEDRA2 = '#9a90ae', MUROS = ['#8b82a3', '#9a90ae', '#7f7799'], TERRA = '#7d5a4c', PAU = '#8d5747';
  const mistura = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
  const sorte = (a, b = 0) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); };
  function topo(d) {
    if (d <= 0) { const u = Math.min(1, -d / 2); return H + GROSSO + 0.8 * (1 - (1 - u) ** 2); }
    const t = Math.min(1, d / DESCE), a = t * t, b = a * t; return (2 * b - 3 * a + 1) * (H + GROSSO) - (b - 2 * a + t) * 0.8 * DESCE - (3 * a - 2 * b) * F - (b - a) * 0.45 * DESCE;
  }
  const forro = d => H + 0.02 + 0.6 * (1 - (1 - Math.min(1, -d / 2)) ** 2);
  const gramas = c => [0.42, 0.52, 0.6, 0.68].map(k => mistura(c.folha, c.folha2, k)); // tons próximos: com contraste vira tabuleiro

  // malha por cor, com a normal de cada ponto
  class Malha {
    constructor(o) { this.o = o; this.cores = new Map(); }
    face(cor, vs, ns) {
      const a = this.cores.get(cor) || this.cores.set(cor, { p: [], n: [] }).get(cor);
      for (let i = 1; i + 1 < vs.length; i++) {
        const [A, B, C] = [vs[0], vs[i], vs[i + 1]], u = B.map((v, j) => v - A[j]), w = C.map((v, j) => v - A[j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = Math.hypot(...n); if (m < 1e-7) continue;
        for (const [v, k] of [[A, 0], [B, i], [C, i + 1]]) { a.p.push(...v); a.n.push(...(ns ? ns[k] : n.map(x => x / m))); }
      }
    }
    fim() { for (const [cor, a] of this.cores) if (a.p.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3)); this.o.por(g, cor, { base: cor }); } }
  }
  // dois jeitos de andar: reto (u = x, d para +z) e em volta do canto de dentro (u = ângulo). Os dois se encontram em x = ±1 e z = ±1
  const RETO = { n: 4, de: -1, ate: 1, pt: (u, d, y) => [u, y, 1 + d], fora: () => [0, 1] };
  const NABORDA = { ...RETO, pt: (u, d, y) => [u, y, d] }; // peça de borda já nasce na linha da parede; a de quadrado nasce no meio dele
  const RODA = { n: 8, de: 0, ate: G, pt: (u, d, y) => [-1 + Math.sin(u) * (2 + d), y, -1 + Math.cos(u) * (2 + d)], fora: u => [Math.sin(u), Math.cos(u)] };

  function pele(o, V, ds, alt, cores, avesso, semente = 0) { // superfície que acompanha alt(d); avesso = vista por baixo
    const M = new Malha(o), us = Array.from({ length: V.n + 1 }, (_, i) => V.de + (V.ate - V.de) * i / V.n);
    const nor = (u, d) => { const e = 0.01, s = (alt(d + e) - alt(d - e)) / (2 * e), [x, z] = V.fora(u), m = Math.hypot(1, s) * (avesso ? -1 : 1); return [-s * x / m, 1 / m, -s * z / m]; };
    for (let j = 0; j + 1 < ds.length; j++) for (let i = 0; i < V.n; i++) {
      const q = [[us[i], ds[j + 1]], [us[i + 1], ds[j + 1]], [us[i + 1], ds[j]], [us[i], ds[j]]], vs = q.map(([u, d]) => V.pt(u, d, alt(d))), ns = q.map(([u, d]) => nor(u, d));
      if (avesso) { vs.reverse(); ns.reverse(); } M.face(cores[Math.floor(sorte(i + semente * 7, j + 3) * cores.length)], vs, ns);
    }
    M.fim();
  }
  function tufos(o, V, d0, d1, n, semente, alt) {
    const c = o.est.c; for (let i = 0; i < n; i++) {
      const u = V.de + (V.ate - V.de) * (0.06 + 0.88 * ((i * 0.618 + sorte(semente)) % 1)), d = d0 + (d1 - d0) * sorte(i + 5, semente), [x, y, z] = V.pt(u, d, alt(d));
      if (i % 3) o.por(new T.ConeGeometry(0.07, 0.2, 4, 1, true), i % 2 ? c.folha2 : c.folha, { x, y: y + 0.07, z, ry: i, base: c.folha }); else o.por(new T.OctahedronGeometry(0.055), i % 2 ? c.flor : c.flor2, { x, y: y + 0.07, z });
    }
  }
  function terra(o, V, semente) {
    const base = d => topo(d) - 0.05 * Math.max(0, 1 - d / SOBRA), ds = [0, SOBRA, 0.55, 0.85, 1.2, 1.55, DESCE]; pele(o, V, ds, base, gramas(o.est.c), false, semente); tufos(o, V, 0.5, 1.6, V === RODA ? 16 : 10, semente, base);
    // as pontas são o muro de arrimo: aparecem ao lado da frente e somem quando há terra dos dois lados
    const M = new Malha(o), FIADA = 0.36; for (const [u, s] of [[V.de, -1], [V.ate, 1]]) for (let j = 0; j + 1 < ds.length; j++) for (let f = 0; f < 8; f++) {
      const y = -F + f * FIADA, [a, b] = [ds[j], ds[j + 1]], [A, B] = [base(a), base(b)], em = h => a + (b - a) * (A - h) / (A - B); if (A - y < 1e-3) break; // a pedra é cortada pela linha da grama, que aqui só desce
      const x = B < y ? em(y) : b, q = [V.pt(u, a, y), V.pt(u, x, y)]; if (B > y) q.push(V.pt(u, b, Math.min(B, y + FIADA))); if (A > y + FIADA) { if (B < y + FIADA) q.push(V.pt(u, em(y + FIADA), y + FIADA)); q.push(V.pt(u, a, y + FIADA)); } else q.push(V.pt(u, a, A));
      M.face(MUROS[Math.floor(sorte(j + (f % 2) * 3, f + 1) * 3)], s < 0 ? q : q.reverse());
    }
    M.fim();
  }
  const reboco = (o, V, d, avesso) => { // parede de pé, na distância d
    const M = new Malha(o), rod = 0.16; for (let i = 0; i < V.n; i++) { const u = V.de + (V.ate - V.de) * i / V.n, w = V.de + (V.ate - V.de) * (i + 1) / V.n, k = avesso ? -1 : 1, n = v => { const [x, z] = V.fora(v); return [x * k, 0, z * k]; };
      for (const [a, b, cor] of [[0, rod, PAU], [rod, H + 0.02, REBOCO]]) { const q = [V.pt(u, d, a), V.pt(w, d, a), V.pt(w, d, b), V.pt(u, d, b)], s = [n(u), n(w), n(w), n(u)]; M.face(cor, avesso ? q.reverse() : q, avesso ? s.reverse() : s); } }
    M.fim();
  };
  const parede = (V, semente) => o => { reboco(o, V, -o.est.esp / 2, true); terra(o, V, semente); };

  // ---------- frentes ----------
  const roda = (r, y, n) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]);
  function placa(o, pts, e, cor, p = {}) { const { furo, ...q } = p, f = new T.Shape(pts.map(v => new T.Vector2(...v))); if (furo) f.holes.push(new T.Path(furo.map(v => new T.Vector2(...v)))); const g = new T.ExtrudeGeometry(f, { depth: e, bevelEnabled: false }); g.translate(0, 0, -e / 2); return o.por(g, cor, q); }
  const LADOS = 20, caixa = (o, w, h, d, cor, p) => o.por(new T.BoxGeometry(w, h, d), cor, p);
  function frente(o, r, y) { const e = o.est.esp; placa(o, [[-1, 0], [1, 0], [1, H + 0.02], [-1, H + 0.02]], e, REBOCO, { furo: roda(r, y, LADOS), base: REBOCO2 }); }
  function porta(o) {
    const c = o.est.c, e = o.est.esp, r = 0.84, y = 0.96; frente(o, r, y);
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * 2 * Math.PI, w = 2 * Math.PI * (r + 0.08) / 16 - 0.02; caixa(o, 0.2, w, e + 0.12, i % 3 ? PEDRA : PEDRA2, { x: Math.cos(a) * (r + 0.07), y: y + Math.sin(a) * (r + 0.07), rz: a }); } // contorno de pedra
    placa(o, roda(r - 0.02, y, LADOS), 0.08, PORTA, { furo: roda(0.17, y + 0.36, 10), base: PORTA2 });
    for (const x of [-0.5, -0.25, 0.25, 0.5]) { const h = Math.sqrt((r - 0.04) ** 2 - x * x); caixa(o, 0.022, 2 * h, 0.095, PORTA2, { x, y }); }
    caixa(o, 0.022, y + 0.16 - (y - r + 0.04), 0.095, PORTA2, { y: (y + 0.16 + y - r + 0.04) / 2 });
    placa(o, roda(0.23, y + 0.36, 10), 0.13, PAU, { furo: roda(0.16, y + 0.36, 10) }); placa(o, roda(0.17, y + 0.36, 10), 0.03, c.vidro, { luz: o.est.acesa, base: c.vidro2 });
    for (const s of [-1, 1]) o.bola(0.055, c.metal, { x: 0.62, y: y - 0.02, z: s * 0.09, lados: 8 }); for (const q of [-0.32, 0.36]) caixa(o, 0.42, 0.06, 0.11, c.metal, { x: -0.56, y: y + q });
    if (o.est.acesa) o.brilhos.push([0, y + 0.36, 0.25, 0.9]);
  }
  function janela(o) {
    const c = o.est.c, e = o.est.esp, r = 0.6, y = 1.16; frente(o, r, y); placa(o, roda(r + 0.1, y, LADOS), e + 0.12, PAU, { furo: roda(r - 0.02, y, LADOS) }); placa(o, roda(r, y, LADOS), 0.04, c.vidro, { luz: o.est.acesa, base: c.vidro2 });
    caixa(o, 0.06, 2 * r, 0.1, PAU, { y }).por(new T.BoxGeometry(2 * r, 0.06, 0.1), PAU, { y }); caixa(o, 1.2, 0.1, 0.24, PAU, { y: 0.42, z: 0.2 });
    for (let i = 0; i < 5; i++) o.por(new T.IcosahedronGeometry(0.1), i % 2 ? c.folha : c.folha2, { x: -0.44 + i * 0.22, y: 0.52, z: 0.2 }).por(new T.OctahedronGeometry(0.055), i % 2 ? c.flor : c.flor2, { x: -0.44 + i * 0.22, y: 0.64, z: 0.23 });
    if (o.est.acesa) o.brilhos.push([0, y, 0.3, 1.5]);
  }

  // ---------- morrinho ----------
  const morro = (V, semente) => o => {
    const c = o.est.c, y = f => d => f(d) - H, ds = [-2, -1.5, -1, -0.5, 0, SOBRA]; pele(o, V, ds, y(topo), gramas(c), false, semente); pele(o, V, [-2, -1.5, -1, -0.5, 0], y(forro), [REBOCO], true); tufos(o, V, -1.8, 0.1, V === RODA ? 9 : 11, semente, y(topo));
    const M = new Malha(o); for (let i = 0; i < V.n; i++) { // aba de terra que passa da parede: a beirada e o fundo dela
      const u = V.de + (V.ate - V.de) * i / V.n, w = V.de + (V.ate - V.de) * (i + 1) / V.n, a = topo(SOBRA) - H, b = a - 0.16; M.face(TERRA, [V.pt(u, SOBRA, b), V.pt(w, SOBRA, b), V.pt(w, SOBRA, a), V.pt(u, SOBRA, a)]); M.face(TERRA, [V.pt(u, 0, 0.02), V.pt(w, 0, 0.02), V.pt(w, SOBRA, b), V.pt(u, SOBRA, b)]);
    }
    M.fim();
  };

  Object.assign(FORMAS, { paredecolina: parede(NABORDA, 1), curvacolina: parede(RODA, 2), portacolina: porta, janelacolina: janela, morro: morro(RETO, 3), morrocanto: morro(RODA, 4) });
  Object.assign(PECAS, { paredecolina: 'Parede com terra', curvacolina: 'Curva com terra', portacolina: 'Porta redonda', janelacolina: 'Janela redonda da colina', morro: 'Morrinho', morrocanto: 'Canto do morrinho' });
  CATEGORIAS.push({ nome: 'Colina', pecas: ['portacolina', 'janelacolina', 'paredecolina', 'curvacolina', 'morro', 'morrocanto'], cidade: true });
  Pecas.PAREDES_NOVAS.push('paredecolina', 'portacolina', 'janelacolina'); Object.assign(Pecas.FAMILIAS, { curvacolina: 'd', morro: 't', morrocanto: 't' }); Object.assign(Pecas.IGUAIS, { morro: 'telhado', morrocanto: 'canto' });
  Pecas.PASSAGENS_NOVAS = ['portacolina']; Pecas.TERRA = ['paredecolina', 'curvacolina'];
  Object.assign(Pecas.ALTURAS, { paredecolina: 1.1, portacolina: 1.1, janelacolina: 1.1, curvacolina: 1.1, morro: 0.75, morrocanto: 0.75 });
  // de quem é a terra que desce neste quadrado; o lado de fora é o do giro, e na curva são os dois lados e a quina
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]], borda = (i, k, l, r) => r === 0 ? `e,z,${i},${k + 1},${l}` : r === 2 ? `e,z,${i},${k},${l}` : r === 1 ? `e,x,${i + 1},${k},${l}` : `e,x,${i},${k},${l}`;
  Pecas.desceEm = p => { const a = DIR[p.r], b = DIR[(p.r + 1) % 4], q = [[p.i + a[0], p.k + a[1]]]; if (p.t === 'curvacolina') q.push([p.i + b[0], p.k + b[1]], [p.i + a[0] + b[0], p.k + a[1] + b[1]]); return q; };
  Pecas.terraEm = (tem, i, k, l = 0) => {
    const chega = q => q && Pecas.TERRA.includes(q.t) && Pecas.desceEm(q).some(([a, b]) => a === i && b === k);
    for (let g = 0; g < 4; g++) { const q = tem(borda(i, k, l, g)); if (chega(q)) return q; }
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = tem(`d,${i + a},${k + b},${l}`); if (chega(q)) return q; }
    return null;
  };
  Pecas.colina = { topo, forro, DESCE };
})();
