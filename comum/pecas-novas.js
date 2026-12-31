// Peças novas. Carregar depois de mais-pecas.js e antes de materiais.js (que veste as peças) e de motor.js (que lê os registros).
// ---------- água: o espelho d'água fica em y = -0,25 e a origem da peça em y = 0 ----------
(function () {
  const T = THREE, { F, FORMAS, PECAS, CATEGORIAS } = Pecas, G = Math.PI / 2, AGUA = -0.25;
  const caixinha = (o, w, h, d, cor, p = {}) => o.por(new T.BoxGeometry(w, h, d), cor, p);
  const tubo = (o, pts, r, cor, p = {}, n = 12) => o.por(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), n, r, 7, false), cor, p);
  const escuro = (cor, k = 0.35) => '#' + new T.Color(cor).lerp(new T.Color('#2a2350'), k).getHexString();
  const conves = o => { // o mesmo piso da fundação do material, quando ele tem um
    const e = o.est, c = e.c, n = e.tabuas; if (e.formas && e.formas.ladrilho) return e.formas.ladrilho(o);
    for (let j = 0; j < n; j++) o.bloco(2 / n - e.fresta, 0.12, 2 - e.fresta, j % 2 ? c.piso : c.piso2, { x: -1 + (j + 0.5) * 2 / n, y: F - 0.06, r: 0.035, seg: 1 });
  };
  const estaca = (o, x, z, topo, r, cor) => o.cil(r, r * 1.08, topo + 1.2, cor, { x, z, y: (topo - 1.2) / 2, lados: 10, base: escuro(cor, 0.6) }).cil(r * 1.13, r * 1.13, 0.1, escuro(cor, 0.4), { x, z, y: AGUA + 0.07, lados: 10 });

  // casco aberto: larg(t), borda(t) e quilha(t), com t de -1 (popa) a 1 (proa)
  function casquinha(o, comp, larg, borda, quilha, cor, dentro, p = {}) {
    const N = 16, M = 10, e = 0.055, ponto = (t, a, f) => { const w = Math.max(0, larg(t) - f), s = Math.sin(a), q = 1 - Math.pow(Math.cos(a), 0.75); return [Math.sign(s) * Math.pow(Math.abs(s), 0.75) * w, quilha(t) + f + (borda(t) - quilha(t) - f) * q, t * comp / 2 * (1 - f * 0.5)]; };
    const malha = (f, vira) => { const pos = [], idx = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) pos.push(...ponto(-1 + 2 * i / N, -G + Math.PI * j / M, f)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1; vira ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    o.por(malha(0, false), cor, { base: escuro(cor), ...p }); o.por(malha(e, true), dentro, { base: escuro(dentro, 0.25), ...p });
    for (const s of [-1, 1]) tubo(o, Array.from({ length: 11 }, (_, i) => { const t = -1 + i / 5; return [s * Math.max(0.01, larg(t) - e / 2), borda(t), t * comp / 2]; }), 0.042, p.friso || dentro, {}, 20);
    if (larg(-1) > 0.1) { // popa reta
      const q = Array.from({ length: M + 1 }, (_, j) => ponto(-1, -G + Math.PI * j / M, 0)); o.por(new T.ExtrudeGeometry(new T.Shape(q.map(v => new T.Vector2(v[0], v[1]))), { depth: 0.07, bevelEnabled: false }), cor, { z: -comp / 2, base: escuro(cor) });
    }
  }
  const remo = (o, cor, pa, p) => o.dentro(p, () => o.cil(0.022, 0.022, 1.25, cor, { x: 0.3, y: 0.06, rz: 1.32, lados: 7 }).bloco(0.34, 0.03, 0.13, pa, { x: 1.03, y: -0.13, rz: -0.25, r: 0.014, seg: 1 }));

  const N = {
    palafita(o) {
      const e = o.est, c = e.c; conves(o); for (const s of [-1, 1]) o.bloco(2.14, 0.15, 0.16, c.viga2, { y: F - 0.18, z: s * 0.99, r: 0.04, seg: 1 }).bloco(0.16, 0.15, 2.14, c.viga2, { y: F - 0.18, x: s * 0.99, r: 0.04, seg: 1 });
      caixinha(o, 1.9, 0.05, 1.9, escuro(c.viga2), { y: F - 0.15 }); for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) estaca(o, x, z, F - 0.14, 0.12, c.viga);
      for (const s of [-1, 1]) for (const d of [-1, 1]) { caixinha(o, 1.66, 0.075, 0.05, c.viga2, { z: s * 0.86, y: -0.06, rz: d * 0.36 }); caixinha(o, 0.05, 0.075, 1.66, c.viga2, { x: s * 0.86, y: -0.06, rx: d * 0.36 }); }
    },
    casco(o) { casco(o); o.chapa([[-1.08, 0.3], [-0.98, -0.35], [-0.68, -0.78], [0.68, -0.78], [0.98, -0.35], [1.08, 0.3]], 0.08, o.est.c.casco || '#b8473f', { z: -1.0, base: '#5c2f4a', bisel: 0.01 }); },
    cascoproa(o) {
      casco(o); const c = o.est.c, cor = c.casco || '#b8473f', comp = 1.25; // bico: seções que se fecham e sobem
      const sec = [[-1.16, 0.33], [-1.08, -0.02], [-1.0, -0.35], [-0.7, -0.8], [0.7, -0.8], [1.0, -0.35], [1.08, -0.02], [1.16, 0.33]], K = 10, pos = [], idx = [], n = sec.length, larg = t => Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.9))), sobe = t => 0.42 * t * t;
      for (let i = 0; i <= K; i++) { const t = i / K; for (const [x, y] of sec) { const k = (y + 0.8) / 1.13; pos.push(x * larg(t) * (1 - 0.35 * t * (1 - k)), y + sobe(t) * (0.35 + 0.65 * k), 1 + t * comp * (0.72 + 0.28 * k)); } }
      for (let i = 0; i < K; i++) for (let j = 0; j + 1 < n; j++) { const a = i * n + j, b = a + 1, d = a + n, f = d + 1; idx.push(a, b, d, b, f, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); o.por(g, cor, { base: '#5c2f4a' });
      const tampa = [[-1.1, 1], [1.1, 1], ...Array.from({ length: K }, (_, i) => [1.02 * larg((i + 1) / K), 1 + (i + 1) / K * comp * 0.84]), ...Array.from({ length: K - 1 }, (_, i) => [-1.02 * larg((K - 1 - i) / K), 1 + (K - 1 - i) / K * comp * 0.84])];
      const gt = new T.ExtrudeGeometry(new T.Shape(tampa.map(q => new T.Vector2(q[0], -q[1]))), { depth: 0.08, bevelEnabled: false }); gt.rotateX(-G); o.por(gt, c.piso2, { y: 0.29 });
      for (const s of [-1, 1]) for (const [dy, r, k] of [[0.36, 0.07, c.moldura2], [0.02, 0.045, c.lencol]]) tubo(o, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [s * Math.max(0.001, (dy > 0.3 ? 1.15 : 1.09 * (1 - 0.108 * t)) * larg(t)), dy + sobe(t) * (dy > 0.3 ? 1 : 0.8), 1 + t * comp * (dy > 0.3 ? 1 : 0.93)]; }), r, k, {}, 18);
      o.cil(0.05, 0.05, 0.34, c.metal, { y: 0.5, z: 1.6, lados: 10 }).cil(0.1, 0.1, 0.05, c.metal, { y: 0.66, z: 1.6, lados: 12 }); // cabeço para amarrar
      for (const s of [-1, 1]) o.por(new T.TorusGeometry(0.1, 0.028, 6, 14), c.metal, { x: s * 0.74, y: 0.18, z: 1.82, ry: s * 0.85 });
    },
    ponte(o) {
      // o.cordas = [lados com corda, lados ligados a outra passagem], em bits no sentido da peça: 1 = +z, 2 = +x, 4 = -z, 8 = -x
      const c = o.est.c, [corda, ligado] = o.cordas || [10, 0]; for (const x of [-0.62, 0.62]) { o.bloco(0.13, 0.13, 2, c.viga2, { x, y: -0.02, r: 0.03, seg: 1 }); for (const z of [-0.72, 0.72]) estaca(o, x, z, 0, 0.095, c.viga); } for (const z of [-0.72, 0.72]) caixinha(o, 1.4, 0.09, 0.08, c.viga2, { y: -0.12, z });
      for (let j = 0; j < 8; j++) o.bloco(1.5, 0.08, 0.225, j % 2 ? c.piso : c.piso2, { y: 0.08, z: -0.875 + j * 0.25, r: 0.03, seg: 1 });
      for (const [bit, s] of [[2, 1], [8, -1]]) if (ligado & bit) for (let j = 1; j < 7; j++) o.bloco(0.27, 0.08, 0.225, j % 2 ? c.piso : c.piso2, { x: s * 0.875, y: 0.08, z: -0.875 + j * 0.25, r: 0.03, seg: 1 }); // tábuas até a vizinha do lado
      for (const x of [-0.7, 0.7]) for (const z of [-0.72, 0.72]) o.cil(0.055, 0.065, 0.72, c.cerca, { x, z, y: 0.44, lados: 9 }).bola(0.08, c.cerca2, { x, z, y: 0.83, lados: 9 });
      // cada corda vai de poste a poste e só passa dele se a ponte continua para lá
      const fios = [[0.74, 0.72, 0.6, 0.028], [0.44, 0.43, 0.34, 0.02]], vao = (antes, depois, pt, ponta, poste, meio) => [...(antes ? [pt(-1, ponta)] : []), pt(-0.72, poste), pt(0, meio), pt(0.72, poste), ...(depois ? [pt(1, ponta)] : [])];
      for (const [bit, s] of [[2, 1], [8, -1]]) if (corda & bit) for (const [a, b, m, r] of fios) tubo(o, vao(!(corda & 4), !(corda & 1), (z, y) => [s * 0.7, y, z], a, b, m), r, c.lencol);
      for (const [bit, s] of [[1, 1], [4, -1]]) if (corda & bit) for (const [a, b, m, r] of fios) tubo(o, vao(ligado & 8, ligado & 2, (x, y) => [Math.abs(x) === 1 ? x : x * 0.7 / 0.72, y, s * 0.72], a, b, m), r, c.lencol);
    },
    pontearco(o) {
      const e = o.est, c = e.c, alt = z => 0.08 + 0.62 * Math.pow(Math.cos(z * G), 1.25), n = 11, L = Array.from({ length: 17 }, (_, i) => -1 + i / 8);
      if (e.alvenaria) {
        const vao = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [Math.cos(a) * 0.68, -0.45 + Math.sin(a) * 0.78]; }), pf = [[-1, -1.2], [-0.68, -1.2], ...vao, [0.68, -1.2], [1, -1.2], ...[...L].reverse().map(z => [z, alt(z) + 0.3])];
        for (const s of [-1, 1]) o.dentro({ ry: G, x: s * 0.68 }, () => { o.chapa(pf, 0.17, c.pedra, { base: c.pedra2, bisel: 0.015 }); o.dentro({ y: 0 }, () => { for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; o.bloco(0.255, 0.22, 0.23, i % 2 ? c.pedra : c.pedra2, { x: Math.cos(a) * 0.78, y: -0.45 + Math.sin(a) * 0.87, rz: a - G, r: 0.03, seg: 1 }); } }); });
        o.dentro({ ry: G }, () => o.chapa([[-1, -1.2], [-0.68, -1.2], ...vao, [0.68, -1.2], [1, -1.2], ...[...L].reverse().map(z => [z, alt(z) - 0.02])], 1.24, c.pedra2, { base: c.pedra3, bisel: 0.005 }));
        for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const z = -0.889 + j * 0.2222, a = Math.atan2(alt(z + 0.05) - alt(z - 0.05), 0.1); o.bloco(0.27, 0.09, 0.24 / Math.cos(a), j % 2 ? c.pedra : c.pedra2, { x: s * 0.68, y: alt(z) + 0.33, z, rx: -a, r: 0.035, seg: 1 }); }
      } else for (const s of [-1, 1]) {
        o.dentro({ ry: G, x: s * 0.66 }, () => o.chapa([...L.map(z => [z, alt(z) - 0.24 - 0.1 * (1 - z * z)]), ...[...L].reverse().map(z => [z, alt(z) - 0.02])], 0.12, c.viga2, { bisel: 0.02 })); for (const z of [-0.93, 0.93]) estaca(o, s * 0.62, z, 0.02, 0.095, c.viga);
        for (const [z, h] of [[-0.94, 0.62], [-0.5, 0.52], [0, 0.52], [0.5, 0.52], [0.94, 0.62]]) o.cil(0.045, 0.05, h, c.cerca, { x: s * 0.7, z, y: alt(z) + h / 2 + 0.03, lados: 8 }); for (const z of [-0.94, 0.94]) o.bola(0.085, c.cerca2, { x: s * 0.7, z, y: alt(z) + 0.68, lados: 9 });
        for (const [d, r] of [[0.52, 0.045], [0.28, 0.028]]) tubo(o, [-0.98, -0.5, 0, 0.5, 0.98].map(z => [s * 0.7, alt(z) + d, z]), r, c.cerca);
      }
      for (let j = 0; j < n; j++) { const z = -1 + (j + 0.5) * 2 / n, a = Math.atan2(alt(z + 0.05) - alt(z - 0.05), 0.1); o.bloco(e.alvenaria ? 1.2 : 1.46, 0.08, 2 / n / Math.cos(a) - 0.015, j % 2 ? c.piso : c.piso2, { y: alt(z) + 0.02, z, rx: -a, r: 0.03, seg: 1 }); }
    },
    barco(o) {
      const c = o.est.c, l = t => 0.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, t), 2.6)), 0.6) * (t < 0 ? 1 - 0.26 * t * t : 1), b = t => 0.1 + 0.2 * Math.max(0, t) ** 2 + 0.05 * Math.min(0, t) ** 2; casquinha(o, 1.86, l, b, t => -0.48 + 0.3 * Math.max(0, t) ** 3, c.porta, c.movel, { friso: c.lencol });
      for (const [z, w] of [[-0.62, 0.74], [-0.05, 0.9], [0.45, 0.66]]) o.bloco(w, 0.05, 0.24, c.piso, { y: 0.0, z, r: 0.02, seg: 1 }); for (const s of [-1, 1]) { o.cil(0.018, 0.018, 0.12, c.metal, { x: s * 0.48, y: 0.15, z: -0.12, lados: 6 }); remo(o, c.piso, c.tecido, { x: 0, y: 0.14, z: -0.12, ry: s < 0 ? Math.PI : 0 }); }
      o.torno([[0, 0], [0.1, 0], [0.12, 0.13], [0, 0.13]], c.metal, { y: 0.02, z: -0.6, lados: 10 });
    },
    canoa(o) {
      const c = o.est.c, l = t => 0.32 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), 0.7), b = t => 0.02 + 0.3 * Math.pow(Math.abs(t), 3.2); casquinha(o, 1.96, l, b, t => -0.44 + 0.3 * Math.abs(t) ** 4, '#c9764a', '#e2a870', { friso: '#8a4f3a' });
      for (const z of [-0.45, 0.4]) o.bloco(0.46, 0.045, 0.16, c.movel2, { y: -0.03, z, r: 0.02, seg: 1 }); o.cil(0.02, 0.02, 1.15, c.piso, { x: 0.05, y: 0.05, rx: G, ry: 0.2, ordem: 'YXZ', lados: 7 }).bloco(0.14, 0.025, 0.32, c.tecido, { x: 0.16, y: 0.05, z: 0.62, ry: 0.2, r: 0.012, seg: 1 });
      for (const s of [-1, 1]) for (const z of [-0.3, 0, 0.3]) o.chapa([[-0.06, 0], [0, -0.07], [0.06, 0], [0, 0.07]], 0.03, c.flor2, { x: s * 0.312, y: -0.08, z, ry: s * G, bisel: 0.004 });
    },
    gondola(o) {
      const c = o.est.c, l = t => 0.33 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)), 0.75), b = t => 0.0 + 0.62 * Math.pow(Math.abs(t), 3.4); casquinha(o, 2.5, l, b, t => -0.42 + 0.62 * Math.abs(t) ** 3.6, '#3d3558', '#6d5a86', { friso: c.metal });
      tubo(o, [[0, 0.5, 1.2], [0, 0.78, 1.3], [0, 0.98, 1.25], [0, 1.02, 1.12]], 0.04, c.metal); for (let j = 0; j < 4; j++) caixinha(o, 0.03, 0.045, 0.16, c.metal, { y: 0.56 + j * 0.1, z: 1.37 }); tubo(o, [[0, 0.52, -1.2], [0, 0.74, -1.3], [0, 0.86, -1.24]], 0.035, c.metal);
      o.bloco(0.5, 0.18, 0.3, c.tecido, { y: -0.08, z: -0.1, r: 0.06 }).bloco(0.5, 0.36, 0.12, c.tecido, { y: 0.12, z: -0.28, r: 0.05 }).bloco(0.42, 0.12, 0.26, c.tecido, { y: -0.12, z: 0.42, r: 0.05 }); o.bloco(0.26, 0.05, 0.4, c.movel2, { y: 0.08, z: -0.74, r: 0.02, seg: 1 });
      o.cil(0.022, 0.022, 1.7, c.piso, { x: 0.42, y: 0.16, z: -0.62, rz: 0.65, rx: 0.2, lados: 7 }).torno([[0, 0.2], [0.07, 0.16], [0.09, 0], [0, 0]], c.lampada, { y: 0.32, z: 0.86, luz: true, lados: 8 }); o.brilhos.push([0, 0.42, 0.86, 1]);
    },
    veleiro(o) {
      const c = o.est.c, l = t => 0.46 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, t), 2.2)), 0.7) * (t < 0 ? 1 - 0.3 * t * t : 1), b = t => 0.14 + 0.16 * Math.max(0, t) ** 2; casquinha(o, 1.96, l, b, t => -0.55 + 0.35 * Math.max(0, t) ** 3, c.lencol, c.movel, { friso: c.tecido2 });
      o.bloco(0.5, 0.07, 0.6, c.piso, { y: 0.1, z: 0.24, r: 0.02, seg: 1 }).bloco(0.42, 0.2, 0.45, c.tecido2, { y: 0.21, z: 0.18, r: 0.06 }).bloco(0.7, 0.05, 0.22, c.piso, { y: 0.0, z: -0.6, r: 0.02, seg: 1 }); for (const s of [-1, 1]) o.cil(0.05, 0.05, 0.02, c.lampada, { x: s * 0.215, y: 0.22, z: 0.18, rz: G, luz: true, lados: 12 });
      o.cil(0.026, 0.036, 2.6, c.movel2, { y: 1.4, z: 0.12, lados: 8 }).cil(0.024, 0.024, 1.05, c.movel2, { y: 0.52, z: -0.4, rx: G, lados: 7 });
      const vela = (p, q, r, barriga, cor) => { const K = 8, pos = [], idx = [], g = new T.BufferGeometry(), P = (u, v) => [0, 1, 2].map(i => p[i] * (1 - u - v) + q[i] * u + r[i] * v + (i === 0 ? barriga * 27 * u * v * (1 - u - v) : 0)), I = {}; let k = 0; for (let a = 0; a <= K; a++) for (let d = 0; d <= K - a; d++) { I[a + ',' + d] = k++; pos.push(...P(a / K, d / K)); } for (let a = 0; a < K; a++) for (let d = 0; d < K - a; d++) { const A = I[a + ',' + d], B = I[(a + 1) + ',' + d], C = I[a + ',' + (d + 1)], D = I[(a + 1) + ',' + (d + 1)]; idx.push(A, B, C); if (D !== undefined && a + d < K - 1) idx.push(B, D, C); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = g.clone(); h.setIndex(idx.map((_, i) => idx[i - i % 3 + [0, 2, 1][i % 3]])); for (const x of [g, h]) { x.computeVertexNormals(); o.por(x, cor, { base: escuro(cor, 0.12) }); } };
      vela([0, 0.6, 0.06], [0, 0.6, -0.92], [0, 2.6, 0.08], 0.2, c.lencol); vela([0, 0.42, 0.98], [0, 0.55, 0.2], [0, 2.3, 0.18], 0.16, c.tecido); o.chapa([[0, 0], [0.3, 0.07], [0, 0.16]], 0.02, c.flor2, { y: 2.6, z: 0.12, ry: G, bisel: 0.004 });
    },
    jangada(o) {
      const c = o.est.c; for (let j = 0; j < 6; j++) { const l = 1.8 - 0.09 * Math.abs(j - 2.5); o.cil(0.115, 0.115, l, j % 2 ? c.piso : c.piso2, { x: -0.55 + j * 0.22, y: -0.2, rx: G, lados: 10 }); for (const s of [-1, 1]) o.por(new T.CircleGeometry(0.11, 10), '#edc995', { x: -0.55 + j * 0.22, y: -0.2, z: s * (l / 2 + 0.003), ry: s > 0 ? 0 : Math.PI }); }
      for (const z of [-0.55, 0.5]) o.cil(0.05, 0.05, 1.3, c.movel2, { y: -0.07, z, rz: G, lados: 8 }); o.bloco(0.7, 0.06, 0.24, c.movel, { y: 0.16, z: -0.55, r: 0.02, seg: 1 }); for (const x of [-0.28, 0.28]) o.cil(0.03, 0.03, 0.22, c.movel2, { x, y: 0.04, z: -0.55, lados: 7 });
      o.cil(0.025, 0.04, 2.5, c.movel2, { y: 1.1, z: 0.42, rx: -0.1, lados: 8 }); o.chapa([[0.36, 0.12], [-0.98, 0.52], [-0.7, 1.05], [-0.28, 1.65], [0.14, 2.2]], 0.03, c.lencol, { ry: G, x: 0.05, z: 0.1, base: '#e6c9b4', bisel: 0.006 }); o.chapa([[-0.66, 0.68], [0.24, 0.45], [0.23, 0.6], [-0.56, 0.86]], 0.05, c.tecido, { ry: G, x: 0.05, z: 0.1, bisel: 0.006 });
      o.torno([[0, 0], [0.13, 0], [0.16, 0.12], [0.12, 0.2], [0, 0.2]], c.vaso, { x: 0.32, y: -0.07, z: 0.05, lados: 12 });
    },
    nenufar(o) {
      const c = o.est.c, folha = (x, z, r, a, cor) => { const g = new T.CylinderGeometry(r, r * 0.92, 0.045, 18, 1, false, 0, Math.PI * 1.78); o.por(g, cor, { x, z, y: AGUA + 0.03, ry: a, base: escuro(cor, 0.2) }); };
      [[-0.35, 0.3, 0.42, 0.4], [0.42, -0.2, 0.5, 2.6], [-0.5, -0.5, 0.32, 1.5], [0.35, 0.62, 0.28, 4], [0.02, -0.78, 0.2, 5]].forEach(([x, z, r, a], j) => folha(x, z, r, a, j % 2 ? c.folha2 : c.folha));
      const flor = (x, z, t, cor) => { for (const [n, r, i, y] of [[8, 0.2, 0.9, 0], [6, 0.13, 0.45, 0.03]]) for (let j = 0; j < n; j++) o.dentro({ x, z, y: AGUA + 0.07 + y, ry: j / n * 2 * Math.PI }, () => o.bola(0.1 * t, cor, { z: r * t * 0.75, y: 0.05 * t, rx: -i, sx: 0.55, sy: 0.32, sz: 1.35, lados: 7, base: escuro(cor, 0.12) })); o.bola(0.06 * t, c.flor2, { x, z, y: AGUA + 0.16, lados: 8 }); };
      flor(0.42, -0.2, 1.25, c.flor); flor(-0.35, 0.32, 0.9, c.lencol);
    },
    boia(o) {
      const c = o.est.c; o.torno([[0, -0.3], [0.34, -0.3], [0.46, -0.16], [0.46, 0.0], [0.34, 0.1], [0, 0.1]], c.tecido, { y: -0.08, lados: 20 }).torno([[0.465, -0.05], [0.475, -0.01], [0.465, 0.03]], c.lencol, { y: -0.14, lados: 20 }).torno([[0, 0.0], [0.3, 0], [0.22, 0.26], [0.0, 0.26]], c.lencol, { y: 0.0, lados: 16, vinco: 0.7 }).torno([[0, 0], [0.22, 0], [0.13, 0.32], [0, 0.32]], c.tecido, { y: 0.26, lados: 16, vinco: 0.7 }).cil(0.12, 0.12, 0.05, '#4b4468', { y: 0.6 }).cil(0.08, 0.09, 0.17, c.lampada, { y: 0.71, luz: true, lados: 12 }).torno([[0, 0.12], [0.07, 0.07], [0.13, 0], [0, 0]], '#4b4468', { y: 0.79, lados: 12 });
      for (let j = 0; j < 4; j++) o.por(new T.TorusGeometry(0.07, 0.02, 5, 10), c.metal, { x: Math.sin(j * G + 0.8) * 0.4, z: Math.cos(j * G + 0.8) * 0.4, y: 0.06, ry: j * G + 0.8 }); o.brilhos.push([0, 0.72, 0, 1.7]);
    },
    patos(o) {
      [[-0.25, 0.25, 1, 0.5], [0.42, 0.0, 0.55, 0.7], [0.2, -0.5, 0.55, 0.3], [-0.45, -0.55, 0.55, 0.9]].forEach(([x, z, t, a], j) => o.dentro({ x, z, y: AGUA, ry: a }, () => {
        const cor = j ? '#ffd76e' : '#fff3e2', b = j ? '#e5a044' : '#d9b9c2'; o.bola(0.26 * t, cor, { y: 0.07 * t, sz: 1.35, sy: 0.75, lados: 12, base: b }).bola(0.12 * t, cor, { y: 0.17 * t, z: -0.32 * t, sy: 0.7, sz: 1.1, lados: 8, base: b }).bola(0.16 * t, cor, { y: 0.38 * t, z: 0.24 * t, lados: 12, base: b }).bola(0.075 * t, '#ff9d4a', { y: 0.35 * t, z: 0.41 * t, sy: 0.5, sx: 1.1, lados: 8 });
        for (const s of [-1, 1]) o.bola(0.025 * t, '#2a1c3a', { x: s * 0.085 * t, y: 0.42 * t, z: 0.365 * t, lados: 6 }).bola(0.15 * t, b, { x: s * 0.22 * t, y: 0.11 * t, z: -0.05 * t, sx: 0.4, sy: 0.65, sz: 1.3, lados: 8 });
      }));
    },
  };
  function casco(o) { // meio do barco: costado inclinado, cinta clara e verdugo
    const c = o.est.c, cor = c.casco || '#b8473f'; o.chapa([[-1.16, 0.33], [-1.08, -0.02], [-1.0, -0.35], [-0.7, -0.8], [0.7, -0.8], [1.0, -0.35], [1.08, -0.02], [1.16, 0.33]], 2, cor, { base: '#5c2f4a', bisel: 0.004 }); conves(o);
    for (const s of [-1, 1]) o.cil(0.07, 0.07, 2, c.moldura2, { x: s * 1.15, y: 0.36, rx: G, lados: 10 }).cil(0.045, 0.045, 2, c.lencol, { x: s * 1.09, y: 0.02, rx: G, lados: 8 });
  }
  Object.assign(FORMAS, N);
  Object.assign(PECAS, { palafita: 'Palafita', casco: 'Casco', cascoproa: 'Proa', ponte: 'Ponte', pontearco: 'Ponte em arco', barco: 'Barco a remo', canoa: 'Canoa', gondola: 'Gôndola', veleiro: 'Veleiro', jangada: 'Jangada', nenufar: 'Nenúfar', boia: 'Boia', patos: 'Patinhos' });
  CATEGORIAS.splice(4, 0, { nome: 'Água', pecas: ['palafita', 'casco', 'cascoproa', 'ponte', 'pontearco', 'barco', 'canoa', 'gondola', 'veleiro', 'jangada', 'nenufar', 'boia', 'patos'] });
  Pecas.ESTRUTURA.push('palafita', 'casco', 'cascoproa', 'ponte', 'pontearco');
  Pecas.NA_AGUA_NOVAS = ['jangada', 'patos'];
  Pecas.ALTURAS = { ...Pecas.ALTURAS, barco: 0, canoa: 0, gondola: 0.1, veleiro: 0.9, jangada: 0.6, nenufar: -0.2, boia: 0.2, patos: 0 };
})();

// ---------- arquitetura do mundo, fachada, cercas e jardim ----------
(function () {
  const T = THREE, { H, R, PONTA, FORMAS, PECAS, CATEGORIAS, curva, vao, postes } = Pecas, G = Math.PI / 2;
  const anda = (pts, x, y = 0) => pts.map(p => [p[0] + x, p[1] + y]);
  const roda = (r, y, n = 28, x = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]);
  const caixinha = (o, w, h, d, cor, p = {}) => o.por(new T.BoxGeometry(w, h, d), cor, p);
  const tubo = (o, pts, r, cor, p = {}, n = 10) => o.por(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), n, r, 6, false), cor, p);
  const argola = (o, r, e, cor, p = {}) => o.por(new T.TorusGeometry(r, e, 6, 16), cor, p);
  const mistura = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString(), escuro = (cor, k = 0.35) => mistura(cor, '#43264e', k);
  const FERRO = '#4b4468', FERRO2 = '#6a628c', retangulo = [[-0.97, 0], [0.97, 0], [0.97, H], [-0.97, H]];

  // postes, viga e rodapé iguais aos da parede comum; `livre` deixa sem rodapé onde se passa
  function arremate(o, livre) {
    const e = o.est, c = e.c; postes(o, H);
    if (e.vigas) o.bloco(1.9, 0.16, e.esp + 0.08, c.viga, { y: H - 0.1, seg: 1 });
    if (!livre) e.vigas ? o.bloco(1.9, 0.14, e.esp + 0.08, c.viga2, { y: 0.09, seg: 1 }) : o.bloco(1.8, 0.3, e.esp + 0.1, c.rodape, { y: 0.16, seg: 1 });
  }
  const parede = (o, pts, furo) => o.chapa(pts, o.est.esp, o.est.c.parede, { furo, base: o.est.c.parede2 });
  const moldura = (o, fora, dentro) => o.chapa(fora, o.est.esp + 0.14, o.est.c.moldura, { bisel: Math.min(o.est.bisel, 0.04), furo: dentro });
  const passagem = (o, fora, dentro, e = 0.16) => o.chapa([...fora, ...dentro.map(([x, y]) => [x, y - 0.02]).reverse()], o.est.esp + e, o.est.c.moldura, { bisel: Math.min(o.est.bisel, 0.04) });
  const brilha = (o, x, y, t) => { if (o.est.acesa) for (const z of [0.3, -0.3]) o.brilhos.push([x, y, z, t]); };
  const peitoril = (o, w, y) => { for (const z of [1, -1]) o.bloco(w, 0.1, 0.2, o.est.c.moldura2, { y, z: z * (o.est.esp / 2 + 0.08), r: 0.04, seg: 1 }); };
  // superfície em volta do eixo, com raio e altura dependendo do ângulo: serve para telhado quadrado de canto virado
  function saia(o, s0, s1, f, cor, base) {
    const N = 8, M = 32, pos = [], idx = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) pos.push(...f(s0 + (s1 - s0) * i / N, j / M * 2 * Math.PI));
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); o.por(g, cor, { base });
  }

  const N = {
    // ---------- paredes ----------
    oculo(o) {
      const c = o.est.c, furo = roda(0.46, 1.25); parede(o, retangulo, furo); moldura(o, roda(0.62, 1.25), roda(0.45, 1.25)); o.folha({ em: [0, 0, 0], mexe: (g, u, s) => { g.rotation.y = -1.25 * u * s; } }, () => { // gira no próprio meio, como janela de navio
        o.chapa(furo, 0.06, c.vidro, { luz: o.est.acesa, bisel: 0.01, base: c.vidro2 }); if (o.mexendo) o.chapa(furo, 0.09, c.moldura, { bisel: 0.015, furo: roda(0.41, 1.25) });
        for (const a of [G / 2, -G / 2]) o.bloco(0.9, 0.06, 0.12, c.moldura, { y: 1.25, rz: a, r: 0.025, seg: 1 }); o.chapa(roda(0.13, 1.25, 16), 0.16, c.moldura2, { bisel: 0.02 });
      }); brilha(o, 0, 1.25, 1.9); arremate(o);
    },
    veneziana(o) {
      const e = o.est, c = e.c, furo = vao(0.78, 1.06, e.arco[0] * 0.8, e.arco[1], 0.7); parede(o, retangulo, furo); moldura(o, vao(0.96, 1.2, e.arco[0] * 0.8 + 0.05, e.arco[1], 0.62), furo.map(([x, y]) => [x * 0.94, y]));
      Pecas.vidraca(o, furo, () => o.chapa(furo, 0.06, c.vidro, { luz: e.acesa, bisel: 0.01, base: c.vidro2 }).bloco(0.06, 1.0, 0.12, c.moldura, { y: 1.2, r: 0.02, seg: 1 }).bloco(0.76, 0.06, 0.12, c.moldura, { y: 1.2, r: 0.02, seg: 1 }), [-1, 1], 1.2);
      const z = e.esp / 2 + 0.07; for (const s of [-1, 1]) o.dentro({ x: s * 0.645, z, ry: -s * 0.14 }, () => {
        for (const x of [-0.13, 0.13]) o.bloco(0.055, 1.12, 0.06, c.porta, { x, y: 1.22, r: 0.02, seg: 1, base: c.porta2 }); for (const y of [0.69, 1.22, 1.75]) o.bloco(0.3, 0.07, 0.06, c.porta, { y, r: 0.02, seg: 1 });
        for (let j = 0; j < 10; j++) if (j !== 5) caixinha(o, 0.22, 0.07, 0.02, j % 2 ? c.porta : c.porta2, { y: 0.77 + j * 0.0985, rx: 0.5 });
      }); peitoril(o, 1.06, 0.6); brilha(o, 0, 1.2, 1.9); arremate(o);
    },
    vitrine(o) {
      const e = o.est, c = e.c, furo = vao(1.5, 1.32, 0.16, 5, 0.56); parede(o, retangulo, furo); moldura(o, vao(1.66, 1.46, 0.2, 5, 0.49), vao(1.44, 1.26, 0.14, 5, 0.59));
      o.chapa(furo, 0.04, '#bfeaf0', { vidro: true, bisel: 0.005 }); for (const x of [-0.25, 0.25]) caixinha(o, 0.045, 1.28, 0.1, c.moldura, { x, y: 1.22 }); o.bloco(1.56, 0.08, 0.34, c.moldura2, { y: 0.6, z: -0.2, r: 0.03, seg: 1 }).bloco(1.4, 0.05, 0.24, c.moldura2, { y: 1.14, z: -0.2, r: 0.02, seg: 1 });
      const cs = [c.tecido, c.flor2, c.tecido2, c.flor, c.porta]; for (let j = 0; j < 5; j++) o.torno([[0, 0], [0.09, 0], [0.12, 0.12], [0.07, 0.22], [0.085, 0.27]], cs[j], { x: -0.56 + j * 0.28, y: 0.64, z: -0.2, lados: 10, sy: 1 + 0.25 * (j % 2) }); for (let j = 0; j < 4; j++) o.bola(0.1, cs[(j + 2) % 5], { x: -0.48 + j * 0.32, y: 1.25, z: -0.2, lados: 9 });
      caixinha(o, 1.3, 0.04, 0.05, c.lampada, { y: 1.74, z: -e.esp / 2 - 0.05, luz: true }); if (e.acesa) o.brilhos.push([0, 1.6, -0.3, 1.7]); arremate(o);
    },
    portadupla(o) {
      const e = o.est, c = e.c, n = e.arcoPorta[1], ry = Math.min(0.55, e.arcoPorta[0] + 0.05), dentro = vao(1.46, 1.82, ry, n); parede(o, [[-0.97, 0], ...dentro, [0.97, 0], [0.97, H], [-0.97, H]]); passagem(o, vao(1.68, 1.95, ry + 0.08, n), dentro.map(([x, y]) => [x * 0.98, y])); const folha = vao(1.44, 1.8, ry, n); if (!o.mexendo) o.chapa(folha, 0.12, c.porta, { base: c.porta2 });
      const risco = z => caixinha(o, 0.035, 1.76, 0.03, c.porta2, { y: 0.88, z: z * 0.065 });
      for (const s of [-1, 1]) o.folha({ em: [s * 0.72, 0, 0.06], abre: -s, graus: 96 }, () => { if (o.mexendo) { o.chapa(Pecas.metadeDe(folha, s), 0.12, c.porta, { base: c.porta2 }); if (s > 0) { risco(1); risco(-1); } } for (const z of [1, -1]) { if (s < 0 && !o.mexendo) risco(z); o.bloco(0.46, 0.5, 0.05, c.porta2, { x: s * 0.37, y: 0.42, z: z * 0.06, r: 0.02, seg: 1 }).bloco(0.38, 0.42, 0.06, c.porta, { x: s * 0.37, y: 0.42, z: z * 0.07, r: 0.02, seg: 1 }).chapa(anda(vao(0.36, 0.62, 0.18, 2, 0.85), s * 0.35), 0.05, c.vidro, { z: z * 0.065, luz: e.acesa, bisel: 0.01, base: c.vidro2 }); o.bloco(0.045, 0.26, 0.05, c.metal, { x: s * 0.085, y: 0.86, z: z * 0.12, r: 0.02, seg: 1 }); } });
      brilha(o, 0, 1.15, 1.6); arremate(o, true);
    },
    arcada(o) {
      const e = o.est, c = e.c, n = e.arcoPorta[1] < 2 ? 1.6 : 2, d = vao(0.74, 1.8, 0.37, n), f = vao(0.88, 1.88, 0.44, n), X = 0.45; parede(o, [[-0.97, 0], ...anda(d, -X), ...anda(d, X), [0.97, 0], [0.97, H], [-0.97, H]]);
      for (const s of [-X, X]) passagem(o, anda(f, s), anda(d, s), 0.13); o.cil(0.13, 0.145, 1.3, c.moldura2, { y: 0.75, lados: 16 }).bloco(0.38, 0.14, 0.38, c.moldura, { y: 0.07, seg: 1 }).bloco(0.36, 0.13, 0.38, c.moldura, { y: 1.44, seg: 1 }); arremate(o, true);
    },
    mourisco(o) { // arco de ferradura com aduelas de duas cores
      const e = o.est, c = e.c, r = 0.56, cy = 1.24, a0 = -0.52, arco = (k, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - a0 - (Math.PI - 2 * a0) * i / n; return [Math.cos(a) * k, cy + Math.sin(a) * k]; }), pe = Math.cos(a0) * r, d = [[-pe, 0], ...arco(r), [pe, 0]];
      parede(o, [[-0.97, 0], ...d, [0.97, 0], [0.97, H], [-0.97, H]]); const n = 11; for (let i = 0; i < n; i++) { const a = a0 + (Math.PI - 2 * a0) * (i + 0.5) / n; o.bloco(0.225, 0.25, e.esp + 0.13, i % 2 ? c.moldura2 : c.tecido, { x: Math.cos(a) * (r + 0.1), y: cy + Math.sin(a) * (r + 0.1), rz: a - G, r: 0.03, seg: 1 }); }
      for (const s of [-1, 1]) o.cil(0.075, 0.085, 0.78, c.moldura2, { x: s * (pe + 0.09), y: 0.45, lados: 12, z: e.esp / 2 }).cil(0.075, 0.085, 0.78, c.moldura2, { x: s * (pe + 0.09), y: 0.45, lados: 12, z: -e.esp / 2 }).bloco(0.26, 0.1, e.esp + 0.24, c.moldura, { x: s * (pe + 0.09), y: 0.88, r: 0.03, seg: 1 }).bloco(0.26, 0.1, e.esp + 0.24, c.moldura, { x: s * (pe + 0.09), y: 0.05, r: 0.03, seg: 1 }); arremate(o, true);
    },
    shoji(o) { // painel de papel de arroz com luz por trás
      const e = o.est, c = e.c, q = [[-0.86, 0.16], [0.86, 0.16], [0.86, 1.94], [-0.86, 1.94]], m = '#5a3a38'; parede(o, retangulo, q);
      const papel = (pts, xs, cx, w) => { o.chapa(pts, 0.05, '#ffe9c0', { luz: e.acesa, bisel: 0.005, base: '#ffcf8c' }); caixinha(o, w * 1.72, 0.36, 0.09, c.piso2, { x: cx, y: 0.36 }); for (const x of xs) caixinha(o, 0.028, 1.4, 0.08, m, { x, y: 1.24 }); for (const y of [0.55, 0.9, 1.24, 1.58]) caixinha(o, w * 1.7, 0.028, 0.08, m, { x: cx, y }); }, ripa = x => caixinha(o, x ? 0.08 : 0.12, 1.86, 0.14, m, { x, y: 1.05 });
      for (const x of [-0.86, 0.86]) ripa(x); for (const y of [0.17, 1.93]) caixinha(o, 1.8, 0.1, 0.15, m, { y });
      if (!o.mexendo) { ripa(0); papel(q, [-0.64, -0.43, -0.21, 0.21, 0.43, 0.64], 0, 1); } else {
        // quatro folhas, como no hikiwake japonês: as duas do meio correm uma para cada lado por cima das duas da ponta e param no batente, sem chegar na peça vizinha
        for (const s of [-1, 1]) {
          const lado = Pecas.metadeDe(q, s), ponta = Pecas.metadeDe(lado, s, 0.43 * s), meio = Pecas.metadeDe(lado, -s, 0.43 * s);
          papel(ponta, [0.45 * s, 0.64 * s], 0.645 * s, 0.25);
          o.folha({ em: [0, 0, 0], mexe: (g, u, z) => { g.position.set(s * 0.43 * Math.max(0, (u - 0.1) / 0.9), 0, 0.12 * z * Math.min(1, u * 10)); } }, () => {
            papel(meio, [0.21 * s, 0.41 * s], 0.215 * s, 0.25); caixinha(o, 0.06, 1.72, 0.12, m, { x: 0.03 * s, y: 1.05 });
          });
        }
      } brilha(o, 0, 1.2, 2); arremate(o, true);
    },
    cobogo(o) {
      const e = o.est, c = e.c, w = 1.55, h = 1.55, y0 = 0.38, q = [[-w / 2, y0], [w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h]], cor = c.cobogo || c.moldura2, l = w / 4, a = l / 2; parede(o, retangulo, q); o.chapa([[-0.85, y0 - 0.07], [0.85, y0 - 0.07], [0.85, y0 + h + 0.07], [-0.85, y0 + h + 0.07]], e.esp + 0.1, c.moldura, { furo: q, bisel: 0.02 });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o.por(new T.LatheGeometry([[a - 0.075, -0.08], [a, -0.08], [a, 0.08], [a - 0.075, 0.08], [a - 0.075, -0.08]].map(p => new T.Vector2(...p)), 12), cor, { x: -w / 2 + (i + 0.5) * l, y: y0 + (j + 0.5) * l, rx: G, vinco: 0.6 });
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) caixinha(o, 0.1, 0.1, 0.15, cor, { x: -w / 2 + i * l, y: y0 + j * l, rz: G / 2 }); arremate(o);
    },
    seteira(o) {
      const e = o.est, c = e.c, f = 0.09, y = 1.25, k = 0.09, cruz = [[-f, 0.68], [f, 0.68], [f, y - f], [0.27, y - f], [0.27, y + f], [f, y + f], [f, 1.78], [-f, 1.78], [-f, y + f], [-0.27, y + f], [-0.27, y - f], [-f, y - f]]; parede(o, retangulo, cruz); moldura(o, cruz.map(([a, b]) => [a + Math.sign(a) * k, b < y ? b - k : b + k]), cruz); o.chapa(cruz, 0.05, c.vidro, { luz: e.acesa, bisel: 0.005, base: c.vidro2 }); brilha(o, 0, 1.25, 1.2); arremate(o);
    },

    // ---------- torre ----------
    torre(o) { torre(o, false); },
    torreporta(o) { torre(o, true); },
    cone(o) {
      const e = o.est, c = e.c, r0 = 1.32, alt = 2.3, f = s => alt * (0.62 * s + 0.38 * s * s) - 0.18, raio = s => r0 * (1 - s), nf = 7;
      o.torno([0, 0.15, 0.3, 0.5, 0.75, 1].map(s => [Math.max(0.001, raio(s)), f(s) + 0.08]), c.beiral2, { lados: 24 }).torno([[0, -0.02], [1.06, -0.02], [1.24, -0.12], [1.3, -0.08]], c.beiral2, { lados: 24 });
      for (let j = 0; j < nf; j++) { const s = (j + 0.5) / nf * 0.94, r = raio(s), n = Math.max(6, Math.round(2 * Math.PI * r / 0.36)), ang = Math.atan2(f(s + 0.02) - f(s - 0.02), 0.04 * r0), comp = r0 * 0.94 / nf / Math.cos(ang) * 1.3, w = 2 * Math.PI * r / n * 1.08; for (let k = 0; k < n; k++) o.dentro({ ry: (k + (j % 2) / 2) / n * 2 * Math.PI }, () => e.telha(o, w, comp, c.telhas[(j * 2 + k * 3) % c.telhas.length], { x: 0, y: f(s) + 0.13, z: r, rx: ang - 0.07 }, j)); }
      o.torno([[0, 0], [0.16, 0], [0.1, 0.16], [0, 0.3]], c.cumeeira, { y: alt - 0.28, lados: 12 }).cil(0.025, 0.03, 0.75, c.viga2, { y: alt + 0.3, lados: 7 }).chapa([[0, 0], [0.52, 0.13], [0, 0.28]], 0.04, c.tecido, { x: 0.02, y: alt + 0.36, bisel: 0.01 }).bola(0.05, c.metal, { y: alt + 0.69, lados: 8 });
    },
    farol(o) { // lanterna de farol, em cima da torre
      const c = o.est.c; o.torno([[0, 0], [1.05, 0], [1.16, 0.06], [1.16, 0.14], [0, 0.14]], c.viga2, { lados: 26, vinco: 0.7 }).torno([[0, 0], [0.62, 0], [0.62, 0.4], [0, 0.4]], c.parede, { y: 0.14, lados: 20, vinco: 0.7, base: c.parede2 }).cil(0.26, 0.26, 0.62, c.lampada, { y: 0.88, luz: true, lados: 14 }).cil(0.55, 0.55, 0.72, '#bfeaf0', { y: 0.9, vidro: true, lados: 16 });
      for (let j = 0; j < 8; j++) { const a = j / 8 * 2 * Math.PI; caixinha(o, 0.045, 0.74, 0.045, FERRO, { x: Math.sin(a) * 0.56, z: Math.cos(a) * 0.56, ry: a, y: 0.9 }); o.cil(0.025, 0.025, 0.44, FERRO, { x: Math.sin(a + 0.39) * 1.08, z: Math.cos(a + 0.39) * 1.08, y: 0.34, lados: 6 }); } for (const y of [0.36, 0.56]) o.por(new T.TorusGeometry(1.08, 0.025, 6, 26), FERRO, { y, rx: G });
      o.torno([[0.68, 0], [0.7, 0.05], [0.5, 0.3], [0.2, 0.5], [0, 0.54]], c.tecido, { y: 1.24, lados: 20, base: escuro(c.tecido) }).torno([[0, 0.02], [0.68, 0]].reverse(), escuro(c.tecido), { y: 1.24, lados: 20 }).bola(0.09, c.metal, { y: 1.84, lados: 10 }).cil(0.018, 0.018, 0.4, c.metal, { y: 2.05, lados: 6 }); o.brilhos.push([0, 0.9, 0, 4.2]);
    },

    // ---------- telhados ----------
    palha(o) { palha(o, false); },
    palhaponta(o) { palha(o, true); },
    pagode(o) { // dois andares de beiral virado para cima nas pontas
      const e = o.est, c = e.c, cor = c.telhas[0], quad = a => 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), andar = (y0, r0, r1, alt) => {
        const canto = a => Math.pow((quad(a) - 1) / (Math.SQRT2 - 1), 1.6), f = (s, a) => { const r = r0 + (r1 - r0) * s, q = quad(a) * r * (1 + 0.05 * canto(a) * (1 - s)); return [Math.sin(a) * q, y0 + alt * Math.pow(s, 1.55) + 0.3 * canto(a) * Math.pow(1 - s, 2.4), Math.cos(a) * q]; };
        saia(o, 0, 1, f, cor, c.telhas[2] || cor); saia(o, 1, 0, (s, a) => { const p = f(s, a); return [p[0] * 0.97, p[1] - 0.09, p[2] * 0.97]; }, c.beiral2, c.beiral2);
        const borda = Array.from({ length: 65 }, (_, i) => f(0, i / 64 * 2 * Math.PI)); o.por(new T.TubeGeometry(new T.CatmullRomCurve3(borda.slice(0, 64).map(p => new T.Vector3(p[0], p[1] - 0.045, p[2])), true), 64, 0.062, 6, true), c.beiral);
        for (let j = 0; j < 4; j++) { const a = G / 2 + j * G; tubo(o, [0, 0.2, 0.45, 0.7, 1].map(s => { const p = f(s, a); return [p[0], p[1] + 0.03, p[2]]; }), 0.065, c.cumeeira); const p = f(0, a); o.bola(0.085, c.metal, { x: p[0], y: p[1] + 0.05, z: p[2], lados: 8 }); }
        for (let g = 0; g < 4; g++) for (const x of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) tubo(o, [0.02, 0.3, 0.6, 0.98].map(s => { const p = f(s, g * G + Math.atan(x * (1 - s * 0.55))); return [p[0], p[1] + 0.012, p[2]]; }), 0.032, c.telhas[1] || cor, {}, 4);
      };
      andar(0.02, 1.36, 0.62, 0.72); for (let g = 0; g < 4; g++) o.dentro({ ry: g * G }, () => { caixinha(o, 1.16, 0.5, 0.06, c.parede, { y: 0.92, z: 0.56, base: c.parede2 }); caixinha(o, 0.36, 0.26, 0.07, c.vidro, { x: -0.25, y: 0.94, z: 0.565, luz: e.acesa }); caixinha(o, 0.36, 0.26, 0.07, c.vidro, { x: 0.25, y: 0.94, z: 0.565, luz: e.acesa }); caixinha(o, 0.09, 0.5, 0.09, c.viga, { x: 0.57, y: 0.92, z: 0.57 }); caixinha(o, 0.05, 0.3, 0.08, c.viga, { y: 0.94, z: 0.57 }); caixinha(o, 1.2, 0.07, 0.09, c.viga, { y: 0.74, z: 0.575 }); });
      andar(1.14, 1.0, 0.05, 0.85); o.cil(0.035, 0.05, 0.7, c.metal, { y: 2.3, lados: 8 }); for (let j = 0; j < 3; j++) o.torno([[0, 0], [0.15 - j * 0.035, 0.02], [0, 0.06]], c.metal, { y: 2.12 + j * 0.15, lados: 12 }); o.bola(0.075, c.metal, { y: 2.68, lados: 10 });
    },
    cupula(o) { // meia esfera sobre base de janelinhas
      const e = o.est, c = e.c, cor = c.telhas[0]; base(o); for (let j = 0; j < 12; j++) { const a = j / 12 * 2 * Math.PI, w = Math.PI / 12; const g = new T.SphereGeometry(0.97, 4, 9, a, 2 * w, 0, G); o.por(g, c.telhas[j % 2 ? 1 : 0], { y: 0.5, base: c.telhas[2] || cor }); tubo(o, [0, 0.35, 0.7, 1.1, 1.5].map(t => [Math.sin(a) * Math.cos(t) * 0.965, 0.5 + Math.sin(t) * 0.965, Math.cos(a) * Math.cos(t) * 0.965]), 0.026, c.cumeeira, {}, 7); }
      o.torno([[1.0, 0], [1.06, 0.04], [1.0, 0.1]], c.beiral, { y: 0.45, lados: 26 }).torno([[0, 0], [0.24, 0], [0.24, 0.06], [0.17, 0.09], [0.17, 0.3], [0.24, 0.33], [0, 0.56]], c.moldura2, { y: 1.44, lados: 14, vinco: 0.7 }).bola(0.09, c.metal, { y: 2.06, lados: 10 }).cil(0.014, 0.03, 0.3, c.metal, { y: 2.24, lados: 7 });
    },
    cebola(o) { // cúpula em gomos torcidos, de cores alternadas
      const e = o.est, c = e.c; base(o); const pf = [[0.66, 0], [0.82, 0.14], [0.98, 0.42], [0.96, 0.72], [0.74, 1.04], [0.44, 1.3], [0.2, 1.54], [0.08, 1.82], [0.02, 2.0]], n = 12, K = pf.length - 1;
      const cores = [c.telhas[0], c.lencol]; for (const lado of [0, 1]) { const pos = [], idx = []; for (let j = lado; j < n; j += 2) for (let i = 0; i <= K; i++) for (let q = 0; q <= 4; q++) { const a = (j + q / 4) / n * 2 * Math.PI + i * 0.14, r = pf[i][0] * (1 + 0.075 * Math.sin(q / 4 * Math.PI)); pos.push(Math.sin(a) * r, 0.52 + pf[i][1], Math.cos(a) * r); }
        for (let b = 0; b < n / 2; b++) for (let i = 0; i < K; i++) for (let q = 0; q < 4; q++) { const A = b * (K + 1) * 5 + i * 5 + q; idx.push(A, A + 1, A + 5, A + 1, A + 6, A + 5); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); o.por(g, cores[lado], { base: escuro(cores[lado], 0.25) }); }
      o.torno([[0.7, 0], [0.8, 0.05], [0.7, 0.12]], c.metal, { y: 0.45, lados: 24 }).bola(0.09, c.metal, { y: 2.55, lados: 10 }).cil(0.012, 0.03, 0.36, c.metal, { y: 2.75, lados: 7 });
    },
    telhadovidro(o) { const e = o.est, v = Pecas.ACABAMENTOS[5]; o.est = { ...e, ...v.est, transparente: 'vidraca', c: { ...e.c, vidraca: v.c.vidraca, beiral2: v.c.vidraca } }; FORMAS.telhado(o); o.est = e; },
    claraboia(o) {
      const e = o.est, c = e.c, s = 0.5, ang = Math.atan2(curva(e, s + 0.02) - curva(e, s - 0.02), 0.08), y = curva(e, s) + 0.27, p = (x, z) => ({ x, y: y - z * Math.sin(ang), z: z * Math.cos(ang), rx: ang }); FORMAS.telhado(o);
      for (const l of [-1, 1]) o.bloco(0.12, 0.2, 1.1, c.moldura, { ...p(l * 0.45, 0), r: 0.04, seg: 1 }).bloco(1.02, 0.2, 0.12, c.moldura, { ...p(0, l * 0.52), r: 0.04, seg: 1 }); caixinha(o, 0.8, 0.06, 0.94, c.vidro, { ...p(0, 0), luz: e.acesa }); caixinha(o, 0.05, 0.12, 0.96, c.moldura, p(0, 0)); caixinha(o, 0.82, 0.12, 0.05, c.moldura, p(0, 0)); if (e.acesa) o.brilhos.push([0, y + 0.2, 0.1, 1.8]);
    },
    mansarda(o) {
      const e = o.est, c = e.c, z = 0.62, a = Math.atan2(0.47, 0.5); FORMAS.telhado(o); o.chapa([[-0.5, 0.1], [0.5, 0.1], [0.5, 0.95], [0, 1.42], [-0.5, 0.95]], 1.2, c.parede, { z: z - 0.6, base: c.parede2, bisel: 0.01 }); for (const s of [-1, 1]) o.bloco(0.11, 0.86, 0.11, c.viga, { x: s * 0.47, y: 0.52, z, r: 0.03, seg: 1 });
      o.chapa(vao(0.72, 0.8, 0.32, e.arco[1], 0.32), 0.1, c.moldura, { z: z + 0.02, bisel: 0.02 }).chapa(vao(0.56, 0.66, 0.26, e.arco[1], 0.38), 0.06, c.vidro, { z: z + 0.06, luz: e.acesa, bisel: 0.005, base: c.vidro2 }); caixinha(o, 0.05, 0.64, 0.06, c.moldura, { y: 0.7, z: z + 0.08 }); caixinha(o, 0.54, 0.05, 0.06, c.moldura, { y: 0.7, z: z + 0.08 }); o.bloco(0.82, 0.08, 0.18, c.moldura2, { y: 0.32, z: z + 0.08, r: 0.03, seg: 1 });
      for (const s of [-1, 1]) { o.bloco(0.86, 0.09, 1.62, c.beiral2, { x: s * 0.31, y: 1.2, z: z - 0.62, rz: -s * a, r: 0.03, seg: 1 }); for (let k = 0; k < 5; k++) for (let i = 0; i < 2; i++) o.dentro({ x: s * (0.14 + i * 0.36), y: 1.44 - i * 0.338, z: z + 0.02 - k * 0.32, ry: s * G }, () => e.telha(o, 0.32, 0.52, c.telhas[(k * 3 + i * 2) % c.telhas.length], { x: 0, y: 0, z: 0, rx: a - 0.09 }, k)); }
      o.cil(0.09, 0.09, 1.68, c.cumeeira, { y: 1.55, z: z - 0.62, rx: G, lados: 10 }); if (e.acesa) o.brilhos.push([0, 0.75, z + 0.25, 1.3]);
    },

    // ---------- cercas e beiradas ----------
    ameia(o) {
      const e = o.est, c = e.c, b = 0.42, t = 0.82, d = Math.max(0.3, e.esp + 0.1); o.chapa([[-0.97, 0], [0.97, 0], [0.97, b], [0.25, b], [0.25, t], [-0.25, t], [-0.25, b], [-0.97, b]], e.esp, c.parede, { base: c.parede2, bisel: 0.015 }); o.bloco(0.58, 0.09, d, c.pedra, { y: t + 0.02, r: 0.04, seg: 1 });
      for (const s of [-1, 1]) o.bloco(0.46, 0.07, d, c.pedra, { x: s * 0.5, y: b + 0.015, r: 0.03, seg: 1 }).bloco(0.42, t, 0.42, c.pedra, { x: s, y: t / 2, r: 0.04, seg: 1, base: c.pedra2 }).bloco(0.5, 0.09, 0.5, c.pedra, { x: s, y: t + 0.02, r: 0.04, seg: 1 });
    },
    platibanda(o) { // beirada de telhado plano, com desenho no meio
      const e = o.est, c = e.c, pf = [[-0.97, 0], [0.97, 0], [0.97, 0.5], [0.52, 0.5], [0.44, 0.66], ...Array.from({ length: 7 }, (_, i) => [0.36 * Math.cos(i / 6 * Math.PI), 0.66 + 0.2 * Math.sin(i / 6 * Math.PI)]), [-0.44, 0.66], [-0.52, 0.5], [-0.97, 0.5]]; o.chapa(pf, e.esp, c.parede, { base: c.parede2, bisel: 0.015 });
      for (const s of [-1, 1]) o.bloco(0.5, 0.09, e.esp + 0.12, c.moldura2, { x: s * 0.72, y: 0.52, r: 0.035, seg: 1 }).bloco(0.34, 0.66, 0.34, c.viga, { x: s, y: 0.33, r: 0.04, seg: 1, base: c.viga2 }).bola(0.13, c.moldura2, { x: s, y: 0.74, lados: 12 }); tubo(o, Array.from({ length: 9 }, (_, i) => [0.44 * Math.cos(i / 8 * Math.PI), 0.67 + 0.22 * Math.sin(i / 8 * Math.PI), 0]), 0.06, c.moldura2); o.bloco(1.8, 0.08, e.esp + 0.1, c.moldura2, { y: 0.06, r: 0.03, seg: 1 }); for (const z of [1, -1]) o.chapa(roda(0.13, 0.62, 14), 0.05, c.moldura, { z: z * (e.esp / 2 + 0.02), bisel: 0.015 });
    },
    muro(o) {
      const e = o.est, c = e.c; o.chapa([[-0.97, 0], [0.97, 0], [0.97, 0.98], [-0.97, 0.98]], e.esp, c.parede, { base: c.parede2, bisel: 0.02 }); o.bloco(1.98, 0.1, e.esp + 0.16, c.pedra, { y: 1.02, r: 0.045, seg: 1 }).bloco(1.94, 0.12, e.esp + 0.08, c.pedra2, { y: 0.06, r: 0.03, seg: 1 }); for (const x of [-1, 1]) o.bloco(0.36, 1.14, 0.36, c.pedra, { x, y: 0.57, base: c.pedra2, seg: 1 }).bloco(0.44, 0.1, 0.44, c.pedra, { x, y: 1.18, r: 0.04, seg: 1 });
    },
    gradil(o) {
      const c = o.est.c; for (const x of [-1, 1]) o.bloco(0.13, 1.16, 0.13, FERRO, { x, y: 0.58, r: 0.03, seg: 1 }).bola(0.1, c.metal, { x, y: 1.22, lados: 10 }); for (const y of [0.16, 0.92]) caixinha(o, 1.9, 0.05, 0.06, FERRO, { y });
      for (let j = 0; j < 8; j++) { const x = -0.79 + j * 0.2257; o.cil(0.022, 0.022, 1.0, FERRO2, { x, y: 0.5, lados: 6, base: FERRO }).cil(0, 0.05, 0.14, c.metal, { x, y: 1.06, lados: 6 }); } for (let j = 0; j < 7; j++) argola(o, 0.075, 0.016, FERRO2, { x: -0.677 + j * 0.2257, y: 0.8 });
    },
    portaoferro(o) {
      const c = o.est.c, alto = x => 1.62 - 0.72 * x * x; for (const x of [-1, 1]) o.bloco(0.4, 1.5, 0.4, c.pedra, { x, y: 0.75, base: c.pedra2 }).bloco(0.52, 0.12, 0.52, c.pedra, { x, y: 1.55, r: 0.05, seg: 1 }).bola(0.15, c.pedra, { x, y: 1.72, lados: 12 });
      for (const s of [-1, 1]) o.folha({ em: [s * 0.78, 0, 0], abre: -s, graus: 92 }, () => { tubo(o, [0.03, 0.25, 0.5, 0.78].map(x => [s * x, alto(x), 0]), 0.032, FERRO); for (const x of [0.04, 0.76]) caixinha(o, 0.055, alto(x) - 0.06, 0.055, FERRO, { x: s * x, y: alto(x) / 2 + 0.03 }); for (const y of [0.14, 0.62]) caixinha(o, 0.74, 0.045, 0.05, FERRO, { x: s * 0.4, y });
        for (const x of [0.18, 0.33, 0.48, 0.63]) o.cil(0.02, 0.02, alto(x) - 0.1, FERRO2, { x: s * x, y: alto(x) / 2 + 0.05, lados: 6, base: FERRO }).cil(0, 0.045, 0.13, c.metal, { x: s * x, y: alto(x) + 0.08, lados: 6 }); for (const x of [0.25, 0.55]) argola(o, 0.13, 0.018, c.metal, { x: s * x, y: 0.38 }); o.bola(0.05, c.metal, { x: s * 0.1, y: 0.8, z: 0.04, lados: 8 }); });
    },
    coluna(o) { Pecas.canelada(o, 0.19, H, o.est.c); },

    // ---------- fachada: presa na parede, para o lado de fora (+z) ----------
    toldo(o) {
      const e = o.est, c = e.c, z = e.esp / 2 + 0.02, n = 7, w = 1.9 / n, a = Math.atan2(0.42, 0.85);
      for (let j = 0; j < n; j++) { const cor = j % 2 ? c.lencol : c.tecido, x = -0.95 + (j + 0.5) * w; caixinha(o, w, 0.045, 0.95, cor, { x, y: 1.8, z: z + 0.42, rx: a }); o.chapa([[w / 2, 0], [w / 2, -0.1], ...Array.from({ length: 5 }, (_, i) => [w / 2 * Math.cos((i + 1) / 6 * Math.PI), -0.1 - Math.sin((i + 1) / 6 * Math.PI) * 0.09]), [-w / 2, -0.1], [-w / 2, 0]], 0.035, cor, { x, y: 1.61, z: z + 0.85, bisel: 0.005 }); }
      o.cil(0.045, 0.045, 1.96, c.movel2, { y: 2.02, z: z + 0.02, rz: G, lados: 8 }); for (const x of [-0.93, 0.93]) tubo(o, [[x, 1.35, z], [x, 1.42, z + 0.4], [x, 1.58, z + 0.8]], 0.022, FERRO);
    },
    sacada(o) {
      const e = o.est, c = e.c, z = e.esp / 2; o.bloco(1.9, 0.14, 0.95, c.viga2, { y: -0.08, z: z + 0.44, r: 0.04, seg: 1 }); for (let j = 0; j < 4; j++) o.bloco(1.86, 0.06, 0.21, j % 2 ? c.piso : c.piso2, { y: 0.01, z: z + 0.13 + j * 0.225, r: 0.02, seg: 1 }); for (const x of [-0.7, 0.7]) o.chapa([[0, 0], [0, -0.55], [0.18, -0.3], [0.5, -0.12], [0.62, 0]], 0.14, c.viga, { x, y: -0.14, z, ry: -G, bisel: 0.02 });
      o.dentro({ y: 0.03, z: z + 0.82, sx: 0.88, sy: 0.92 }, () => FORMAS.cerca(o)); for (const x of [-0.88, 0.88]) o.dentro({ y: 0.03, x, z: z + 0.42, sx: 0.37, sy: 0.92, ry: G }, () => FORMAS.cerca(o));
    },
    bica(o) {
      const c = o.est.c, z = o.est.esp / 2; o.chapa(vao(1.0, 1.55, 0.5, 2), 0.14, c.pedra, { z: z + 0.06, base: c.pedra2, bisel: 0.03 }).chapa(vao(0.72, 1.2, 0.36, 2, 0.2), 0.1, c.pedra3, { z: z + 0.1, bisel: 0.02 });
      o.torno([[0, 0], [0.5, 0], [0.56, 0.4], [0.6, 0.44], [0.6, 0.5], [0.48, 0.5], [0.46, 0.4], [0, 0.4]], c.pedra, { z: z + 0.36, sz: 0.65, base: c.pedra2, vinco: 0.6, lados: 20 }).cil(0.47, 0.47, 0.02, '#8fd6e0', { y: 0.44, z: z + 0.36, sz: 0.65, lados: 20 }).bola(0.17, c.pedra, { y: 1.12, z: z + 0.16, lados: 12, sz: 0.7 }); argola(o, 0.17, 0.035, c.metal, { y: 1.12, z: z + 0.17 });
      o.cil(0.045, 0.05, 0.14, c.metal, { y: 1.08, z: z + 0.31, rx: G, lados: 8 }); tubo(o, [[0, 1.08, z + 0.37], [0, 1.0, z + 0.43], [0, 0.45, z + 0.45]], 0.032, '#c9f3f5'); argola(o, 0.1, 0.02, '#dffafa', { y: 0.455, z: z + 0.45, rx: G });
    },
    arandela(o) {
      const c = o.est.c, z = o.est.esp / 2; o.chapa(roda(0.13, 1.42, 14), 0.06, FERRO, { z: z + 0.04, bisel: 0.015 }); tubo(o, [[0, 1.42, z], [0, 1.5, z + 0.2], [0, 1.72, z + 0.28], [0, 1.74, z + 0.36]], 0.028, FERRO);
      o.dentro({ y: 1.42, z: z + 0.36 }, () => { o.torno([[0, 0.2], [0.05, 0.15], [0.19, 0], [0, 0]], FERRO, { y: 0.13, lados: 10, vinco: 0.6 }).cil(0.12, 0.09, 0.26, c.lampada, { luz: true, lados: 8 }).cil(0.1, 0.05, 0.06, FERRO, { y: -0.16, lados: 8 }); for (let j = 0; j < 4; j++) caixinha(o, 0.02, 0.28, 0.02, FERRO, { x: Math.cos(j * G) * 0.115, z: Math.sin(j * G) * 0.115 }); }); o.brilhos.push([0, 1.42, z + 0.4, 1.9]);
    },
    lanterninhas(o) { // cordão de lanternas de papel
      const z = o.est.esp / 2 + 0.22, y = x => 1.62 + 0.28 * x * x; for (const s of [-1, 1]) tubo(o, [[s * 0.92, 1.86, z - 0.24], [s * 0.92, 1.92, z - 0.1], [s * 0.9, 1.85, z]], 0.025, FERRO); tubo(o, [-0.9, -0.45, 0, 0.45, 0.9].map(x => [x, y(x), z]), 0.015, FERRO);
      [-0.6, 0, 0.6].forEach((x, j) => { const cor = ['#ff8a5c', '#ffcf6b', '#ff8a5c'][j], Y = y(x) - 0.25; o.torno([[0.07, -0.16], [0.13, -0.11], [0.155, -0.04], [0.16, 0.03], [0.13, 0.11], [0.07, 0.16]], cor, { x, y: Y, z, luz: true, lados: 12, base: '#ff6a5c' }); for (const d of [-0.16, 0.16]) o.cil(0.075, 0.075, 0.035, FERRO, { x, y: Y + d, z, lados: 10 }); o.cil(0.01, 0.03, 0.14, '#d9576c', { x, y: Y - 0.24, z, lados: 6 }); o.brilhos.push([x, Y, z + 0.1, 1]); });
    },
    trepadeira(o) {
      const c = o.est.c, z = o.est.esp / 2 + 0.05; [[-0.7, 0.35, 2.05], [-0.25, -0.15, 1.5], [0.55, 0.3, 1.95]].forEach(([x, d, h], r) => { // [x do pé, desvio, altura]
        const X = t => x + d * t + Math.sin(t * 7 + r) * 0.09, n = Math.round(h * 6); tubo(o, [0, 0.25, 0.5, 0.75, 1].map(t => [X(t), t * h, z - 0.02]), 0.028, '#7a5546');
        for (let j = 0; j < n; j++) { const t = (j + 0.6) / n, a = j * 2.4; o.bola(0.13 - 0.045 * t, [c.folha, c.folha2, '#5da673'][j % 3], { x: X(t) + Math.cos(a) * 0.11, y: t * h + 0.04, z: z + 0.03, sz: 0.55, lados: 7, base: '#3f7568' }); if (j % 3 === 1) o.bola(0.055, (j + r) % 2 ? c.flor : c.flor2, { x: X(t) - Math.cos(a) * 0.1, y: t * h + 0.09, z: z + 0.11, lados: 6 }); }
      });
    },
    letreiro(o) {
      const c = o.est.c, z = o.est.esp / 2; caixinha(o, 0.12, 0.4, 0.05, FERRO, { y: 1.78, z: z + 0.03 }); caixinha(o, 0.05, 0.05, 0.95, FERRO, { y: 1.9, z: z + 0.48 }); tubo(o, [[0, 1.62, z], [0, 1.68, z + 0.2], [0, 1.88, z + 0.32]], 0.02, FERRO); for (const d of [0.32, 0.76]) o.cil(0.012, 0.012, 0.18, FERRO, { y: 1.8, z: z + d, lados: 5 });
      o.dentro({ z: z + 0.54, ry: G }, () => { o.chapa(roda(0.36, 1.42, 24), 0.09, c.movel2, { bisel: 0.02 }).chapa(roda(0.3, 1.42, 24), 0.12, c.lencol, { bisel: 0.02 }); // xícara fumegante
        for (const l of [-1, 1]) { const z2 = l * 0.065; o.chapa([[-0.09, 1.29], [0.07, 1.29], [0.12, 1.44], [-0.14, 1.44]], 0.04, c.tecido, { z: z2, bisel: 0.008 }); argola(o, 0.045, 0.014, c.tecido, { x: 0.13, y: 1.38, z: z2 }); for (const x of [-0.06, 0.03]) tubo(o, [[x, 1.48, z2], [x + 0.03, 1.53, z2], [x, 1.58, z2]], 0.011, c.movel2); } });
    },
    helice(o) { // pás de moinho de vento
      const c = o.est.c, z = o.est.esp / 2, y = 1.5; o.cil(0.13, 0.17, 0.42, c.movel2, { y, z: z + 0.18, rx: G, lados: 12 }).bola(0.17, c.metal, { y, z: z + 0.42, sz: 0.7, lados: 12 });
      for (let j = 0; j < 4; j++) { const a = j * G + 0.35, X = (r, t) => ({ x: Math.cos(a) * r - Math.sin(a) * t, y: y + Math.sin(a) * r + Math.cos(a) * t, z: z + 0.36, rz: a }); caixinha(o, 1.75, 0.08, 0.07, c.movel2, X(0.9, 0)); caixinha(o, 1.25, 0.035, 0.04, c.movel, X(1.12, 0.36)); for (let k = 0; k < 6; k++) caixinha(o, 0.035, 0.36, 0.04, c.movel, X(0.5 + k * 0.248, 0.18)); caixinha(o, 1.24, 0.33, 0.018, j % 2 ? c.tecido : c.lencol, { ...X(1.12, 0.18), z: z + 0.33 }); }
    },

    // ---------- jardim e viagem ----------
    pergola(o) {
      const c = o.est.c; for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) o.bloco(0.15, 2.0, 0.15, c.movel, { x, z, y: 1.0, r: 0.03, seg: 1, base: c.movel2 }); for (const z of [-0.85, 0.85]) o.bloco(2.16, 0.14, 0.12, c.movel2, { y: 2.02, z, r: 0.04, seg: 1 }); for (let j = 0; j < 6; j++) o.bloco(0.09, 0.11, 2.16, c.movel, { x: -0.85 + j * 0.34, y: 2.13, r: 0.03, seg: 1 });
      for (let j = 0; j < 22; j++) { const a = j * 2.4, r = 0.95 * Math.sqrt((j + 0.5) / 22); o.bola(0.17, j % 2 ? c.folha : c.folha2, { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 2.24, sy: 0.6, lados: 8, base: '#3f7568' }); } for (let j = 0; j < 9; j++) { const x = -0.7 + (j % 3) * 0.7, z = -0.7 + Math.floor(j / 3) * 0.7; for (let k = 0; k < 3; k++) o.bola(0.085 - k * 0.018, j % 2 ? '#c9a2e8' : '#e3b3ea', { x: x + 0.03 * k, z, y: 2.0 - k * 0.11, lados: 7 }); }
    },
    balanco(o) {
      const c = o.est.c; for (const x of [-0.85, 0.85]) for (const s of [-1, 1]) o.cil(0.055, 0.07, 2.02, c.movel, { x, y: 0.97, z: s * 0.36, rx: -s * 0.37, lados: 10, base: c.movel2 }); o.cil(0.075, 0.075, 1.96, c.movel2, { y: 1.93, rz: G, lados: 10 }); for (const x of [-0.4, 0.4]) { o.cil(0.018, 0.018, 1.4, c.lencol, { x, y: 1.22, lados: 6 }); argola(o, 0.08, 0.024, c.lencol, { x, y: 1.88, ry: G }); } o.bloco(0.98, 0.08, 0.36, c.piso, { y: 0.52, r: 0.03 }).bloco(0.6, 0.09, 0.3, c.tecido, { y: 0.6, r: 0.04, seg: 1 });
    },
    guardasol(o) {
      const c = o.est.c; o.cil(0.03, 0.035, 2.1, c.lencol, { y: 1.05, lados: 8 }).cil(0.24, 0.28, 0.1, c.pedra2, { y: 0.05 }).cil(0.5, 0.46, 0.08, c.movel, { y: 0.68, lados: 22 });
      for (let j = 0; j < 8; j++) for (const pf of [[[1.0, 0], [0.98, 0.05], [0.6, 0.3], [0, 0.46]], [[0, 0.42], [0.6, 0.26], [1.0, 0]]]) o.por(new T.LatheGeometry(pf.map(p => new T.Vector2(...p)), 2, j / 8 * 2 * Math.PI, Math.PI / 4), j % 2 ? c.lencol : c.tecido, { y: 1.72 }); o.bola(0.06, c.metal, { y: 2.2, lados: 8 });
      for (const [x, z] of [[-0.72, 0.1], [0.72, -0.1]]) o.cil(0.2, 0.18, 0.09, c.tecido2, { x, z, y: 0.42, lados: 14 }).cil(0.05, 0.13, 0.38, c.movel2, { x, z, y: 0.19, lados: 8 }); o.cil(0.06, 0.045, 0.18, '#ffb35c', { x: 0.2, z: 0.2, y: 0.81, lados: 10 }).cil(0.06, 0.045, 0.18, c.flor, { x: -0.2, z: 0.16, y: 0.81, lados: 10 });
    },
    casinhacao(o) {
      const c = o.est.c, porta = vao(0.58, 0.66, 0.29, 2), a = Math.atan2(0.48, 0.6); o.bloco(1.36, 0.12, 1.36, c.movel2, { y: 0.06, r: 0.04, seg: 1 }); o.dentro({ y: 0.1 }, () => {
        o.chapa([[-0.6, 0], ...porta, [0.6, 0], [0.6, 0.72], [0, 1.2], [-0.6, 0.72]], 0.1, c.lencol, { z: 0.5, base: c.parede2 }).chapa([[-0.6, 0], [0.6, 0], [0.6, 0.72], [0, 1.2], [-0.6, 0.72]], 0.08, c.lencol, { z: -0.52, base: c.parede2 }); for (const x of [-0.56, 0.56]) o.bloco(0.08, 0.74, 1.04, c.lencol, { x, y: 0.37, r: 0.02, seg: 1, base: c.parede2 });
        o.chapa([...vao(0.74, 0.75, 0.37, 2), ...porta.map(([x, y]) => [x * 0.98, y - 0.01]).reverse()], 0.15, c.moldura, { z: 0.51, bisel: 0.02 }).bloco(0.9, 0.12, 0.8, c.tecido2, { y: 0.06, r: 0.05, seg: 1 }); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) o.bloco(0.36, 0.09, 1.36, c.telhas[(j + 1) % c.telhas.length], { x: s * (0.13 + j * 0.24), y: 1.2 - j * 0.192, rz: -s * (a - 0.1), r: 0.035, seg: 1 }); o.cil(0.08, 0.08, 1.4, c.cumeeira, { y: 1.29, rx: G, lados: 10 });
        o.bola(0.045, c.moldura, { y: 0.87, z: 0.57, lados: 8 }); for (const [x, y] of [[-0.06, 0.93], [0, 0.96], [0.06, 0.93]]) o.bola(0.024, c.moldura, { x, y, z: 0.57, lados: 6 }); // patinha
      }); o.torno([[0, 0], [0.17, 0], [0.2, 0.12], [0.15, 0.12], [0.13, 0.06], [0, 0.06]], c.tecido, { x: 0.72, z: 0.78, lados: 14, vinco: 0.7 }).bola(0.12, '#a5633f', { x: 0.72, z: 0.78, y: 0.08, sy: 0.5, lados: 8 });
    },
    correio(o) {
      const c = o.est.c; o.bloco(0.13, 1.0, 0.13, c.movel, { y: 0.5, r: 0.03, base: c.movel2 }).bloco(0.5, 0.05, 0.7, c.movel2, { y: 1.0, r: 0.02, seg: 1 }).chapa([[-0.21, 0], [0.21, 0], ...Array.from({ length: 9 }, (_, i) => [0.21 * Math.cos(i / 8 * Math.PI), 0.24 + 0.21 * Math.sin(i / 8 * Math.PI)])], 0.68, c.tecido, { y: 1.03, bisel: 0.03, base: escuro(c.tecido) }).bloco(0.24, 0.04, 0.03, c.lencol, { y: 1.25, z: 0.345, r: 0.01, seg: 1 }).bola(0.03, c.metal, { y: 1.4, z: 0.35, lados: 7 }); caixinha(o, 0.03, 0.3, 0.05, c.metal, { x: 0.24, y: 1.36, z: 0.05 }); caixinha(o, 0.03, 0.12, 0.2, c.metal, { x: 0.24, y: 1.46, z: -0.05 });
      for (let j = 0; j < 4; j++) o.bola(0.1, j % 2 ? c.folha : c.folha2, { x: Math.cos(j * 1.6) * 0.15, z: Math.sin(j * 1.6) * 0.15, y: 0.07, lados: 8 }).bola(0.045, j % 2 ? c.flor : c.flor2, { x: Math.cos(j * 1.6 + 0.6) * 0.2, z: Math.sin(j * 1.6 + 0.6) * 0.2, y: 0.16, lados: 6 });
    },
    torii(o) {
      const v = '#d8483e', p = '#3b3052'; for (const s of [-1, 1]) o.cil(0.11, 0.135, 2.3, v, { x: s * 0.68, y: 1.15, rz: s * 0.045, lados: 14, base: '#a83246' }).cil(0.17, 0.19, 0.26, p, { x: s * 0.73, y: 0.13, lados: 14 }); o.bloco(1.78, 0.15, 0.15, v, { y: 1.76, r: 0.03 }).bloco(0.16, 0.34, 0.12, v, { y: 2.0, r: 0.02, seg: 1 }).bloco(0.24, 0.26, 0.06, p, { y: 2.0, z: 0.07, r: 0.02, seg: 1 });
      const viga = (y, h, e, cor, d, k) => { const X = Array.from({ length: 9 }, (_, i) => -1 + i / 4); o.chapa([...X.map(x => [x * d, y + k * x * x]), ...[...X].reverse().map(x => [x * (d + 0.05), y + h + k * x * x * 1.15])], e, cor, { bisel: 0.02 }); }; viga(2.18, 0.15, 0.2, v, 1.08, 0.1); viga(2.32, 0.12, 0.3, p, 1.14, 0.12);
      tubo(o, [[-0.62, 1.66, 0.1], [-0.3, 1.5, 0.12], [0, 1.45, 0.12], [0.3, 1.5, 0.12], [0.62, 1.66, 0.1]], 0.04, '#ecd2a8'); for (const x of [-0.32, 0, 0.32]) o.chapa([[-0.05, 0], [0.05, 0], [0.02, -0.09], [0.07, -0.18], [-0.03, -0.18], [-0.07, -0.09]].reverse(), 0.015, '#fff6e6', { x, y: 1.47 + Math.abs(x) * 0.12, z: 0.13, bisel: 0.002 });
    },
    guardiao(o) { // cabeça de pedra gigante
      const p = '#a79fba', q = '#7d7597'; o.torno([[0, 0], [0.62, 0], [0.55, 0.22], [0, 0.24]], q, { lados: 12, vinco: 0.6 }); o.bloco(0.78, 1.5, 0.68, p, { y: 0.92, r: 0.2, base: q }).bloco(0.84, 0.24, 0.6, p, { y: 1.34, z: 0.1, r: 0.1, base: q }).bloco(0.22, 0.6, 0.3, p, { y: 1.02, z: 0.36, r: 0.09 }).bloco(0.32, 0.18, 0.3, p, { y: 0.78, z: 0.38, r: 0.08 }).bloco(0.42, 0.07, 0.12, q, { y: 0.55, z: 0.33, r: 0.03 }).bloco(0.5, 0.26, 0.26, p, { y: 0.36, z: 0.26, r: 0.1, base: q });
      for (const s of [-1, 1]) o.bloco(0.2, 0.12, 0.08, '#5a5278', { x: s * 0.24, y: 1.16, z: 0.32, r: 0.03 }).bloco(0.12, 0.62, 0.24, p, { x: s * 0.42, y: 0.98, z: -0.02, r: 0.05, base: q }); for (const [x, y, z] of [[-0.3, 1.66, 0.1], [0.24, 1.68, -0.15], [0.05, 1.68, 0.2], [0.5, 0.18, 0.3]]) o.bola(0.13, '#68b077', { x, y, z, sy: 0.4, lados: 8 });
    },
    palmeira(o) {
      const P = t => [0.42 * t * t, 2.5 * t, 0.12 * t]; for (let j = 0; j < 9; j++) { const [x, y, z] = P((j + 0.5) / 9), r = 0.15 - 0.007 * j; o.cil(r * 0.86, r * 1.08, 0.31, j % 2 ? '#b07a52' : '#9c6847', { x, y, z, rz: -0.34 * (j + 0.5) / 9, lados: 9 }); } const [X, Y, Z] = P(1);
      for (let j = 0; j < 8; j++) o.dentro({ x: X, y: Y, z: Z, ry: j / 8 * 2 * Math.PI + 0.2 }, () => { const K = 6, k = j % 2, pos = [], idx = []; for (let i = 0; i <= K; i++) { const t = i / K, w = 0.23 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) + 0.012, z = t * 1.12, y = (k ? 0.42 : 0.2) * t * (1 - t) * 2.6 - (k ? 0.18 : 0.52) * t * t; pos.push(-w, y - w * 0.55, z, 0, y + 0.02, z, w, y - w * 0.55, z); } for (let i = 0; i < K; i++) for (const q of [0, 1]) { const a = i * 3 + q; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
        for (const vira of [0, 1]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(vira ? idx.map((_, i) => idx[i - i % 3 + [0, 2, 1][i % 3]]) : idx); g.computeVertexNormals(); o.por(g, vira ? '#3f8767' : k ? '#6fbf83' : '#57a874', { base: '#3a7a66' }); } });
      for (let j = 0; j < 3; j++) o.bola(0.11, '#8a5a41', { x: X + Math.cos(j * 2.1) * 0.13, y: Y - 0.1, z: Z + Math.sin(j * 2.1) * 0.13, lados: 9 });
    },
    cacto(o) {
      const c = o.est.c, v = '#5fa57a', b = '#3a7a66', gomo = (r, h, p) => { const n = 20, g = new T.CapsuleGeometry(r, h, 4, n), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + 0.07 * Math.cos(a * 10); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } g.computeVertexNormals(); o.por(g, v, { base: b, ...p }); };
      gomo(0.23, 1.35, { y: 0.88 }); for (const [s, y, h] of [[-1, 0.72, 0.5], [1, 0.98, 0.42]]) { o.cil(0.12, 0.12, 0.3, v, { x: s * 0.32, y, rz: G, lados: 12, base: b }).bola(0.135, v, { x: s * 0.47, y, lados: 12, base: b }); gomo(0.13, h, { x: s * 0.47, y: y + h / 2 }); } for (const [x, y] of [[0, 1.8], [-0.47, 1.36], [0.47, 1.54]]) for (let j = 0; j < 5; j++) o.bola(0.06, c.flor, { x: x + Math.cos(j * 1.257) * 0.065, y, z: Math.sin(j * 1.257) * 0.065, sy: 0.7, lados: 6 });
      for (let j = 0; j < 5; j++) o.bola(0.13, j % 2 ? '#d7a477' : '#bd8765', { x: Math.cos(j * 1.3) * 0.36, z: Math.sin(j * 1.3) * 0.36, y: 0.04, sy: 0.6, lados: 8 });
    },
    cerejeira(o) { // tronco curto e escuro que abre baixo; copa de cachos em cúpula, com vãos por onde se vê o galho
      const C1 = '#6b4650', C0 = '#3f2a3a', sorte = (j, k) => { const v = Math.sin(j * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, X = 0.78, Y = 0.82, alto = 1.42;
      o.torno([[0.24, 0], [0.15, 0.12], [0.125, 0.4], [0.12, 0.62], [0, 0.66]], C1, { lados: 9, base: C0 });
      for (let j = 0; j < 6; j++) { const a = j * 1.047 + 0.4 + (sorte(j, 1) - 0.5) * 0.4, l = j % 2 ? 0.5 : 0.7, h = j % 2 ? 2 : 1.55, x = Math.cos(a), z = Math.sin(a), k = j % 2 ? 0.1 : -0.1; tubo(o, [[0, 0.5, 0], [x * l * 0.5 - z * k, 0.6 + (h - 0.6) * 0.55, z * l * 0.5 + x * k], [x * l, h, z * l]], 0.045, C1, { base: C0 }, 5); }
      const tom = [[], [], []]; for (let j = 0; j < 19; j++) { if (j === 5 || j === 12) continue; const u = 1 - (j + 0.4) / 19 * 1.12, q = Math.sqrt(Math.max(0, 1 - u * u)), a = j * 2.39996, f = 0.9 + sorte(j, 7) * 0.18, c = [Math.cos(a) * q * X * f, alto + u * Y * f, Math.sin(a) * q * X * f], r = 0.24 + sorte(j, 8) * 0.08;
        const g = new T.IcosahedronGeometry(r * 0.86, 0), n = g.attributes.normal, b = g.attributes.position; for (let i = 0; i < b.count; i++) n.setXYZ(i, b.getX(i), b.getY(i), b.getZ(i)); g.normalizeNormals(); o.por(g, '#f9bdd0', { x: c[0], y: c[1], z: c[2], sy: 0.75, base: '#c87fa6' }); Pecas.florada(c, r, 44, j, tom); }
      tom.forEach((t, k) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(t.flatMap(v => v[0]), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(t.flatMap(v => v[1]), 3)); o.por(g, ['#ffe6ee', '#ffcfdd', '#fffafc'][k], { base: ['#f2b6cc', '#e89fbd', '#fad4e1'][k] }); });
      for (let j = 0; j < 16; j++) o.por(new T.CircleGeometry(0.035 + sorte(j, 6) * 0.025, 5), ['#ffd0de', '#fff0f5', '#ffb9cf'][j % 3], { x: Math.cos(j * 2.4) * (0.3 + 0.04 * j), z: Math.sin(j * 2.4) * (0.3 + 0.04 * j), y: 0.02 + (j % 3) * 0.002, rx: -G });
    },
  };

  // pétalas em volta de um cacho: folhinhas arredondadas viradas para fora, um pouco tortos, repartidos em três tons. Serve à peça e às cerejeiras do cenário
  Pecas.florada = (c, r, n, semente, tom, lados = 5, achata = 0.72, tam = 0.19) => {
    const sorte = k => { const v = Math.sin(semente * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); }, N = new T.Vector3(), S = new T.Vector3(), V = new T.Vector3(), R = new T.Vector3();
    for (let k = 0; k < n; k++) { const a = k * 2.39996 + semente, u = 1 - (k + 0.5) / n * 1.7, q = Math.sqrt(1 - u * u); R.set(Math.cos(a) * q, u, Math.sin(a) * q); N.copy(R).add(S.set(sorte(k) - 0.5, sorte(k + 60) - 0.3, sorte(k + 120) - 0.5).multiplyScalar(0.75)).normalize(); S.set(-N.z, 0.001, N.x).normalize(); V.copy(N).cross(S);
      const g = sorte(k + 180) * 6.28, l = r * tam * (1 + sorte(k + 240) * 0.5), e = (x, y) => { const f = (x * Math.cos(g) - y * Math.sin(g)) * l, h = (x * Math.sin(g) + y * Math.cos(g)) * l; return [c[0] + R.x * r + S.x * f + V.x * h, c[1] + R.y * r * achata + S.y * f + V.y * h, c[2] + R.z * r + S.z * f + V.z * h]; }, luz = [R.x * 0.7, R.y * 0.7 + 0.35, R.z * 0.7];
      const P = Array.from({ length: lados }, (_, i) => { const w = i / lados * 6.2832, f = 1; return e(Math.cos(w) * f, Math.sin(w) * f * (lados > 4 ? 0.88 : 0.72)); }); for (let i = 1; i < lados - 1; i++) for (const q of [0, i, i + 1]) tom[k % tom.length].push([P[q], luz]); }
  };
  function base(o) { // tambor das cúpulas: quadrado embaixo, redondo em cima
    const e = o.est, c = e.c; o.bloco(2.24, 0.14, 2.24, c.viga, { y: 0.05, r: 0.04, seg: 1 }).torno([[0, 0], [0.98, 0], [0.96, 0.36], [0, 0.36]], c.parede, { y: 0.1, lados: 26, vinco: 0.7, base: c.parede2 }); for (let j = 0; j < 12; j++) { const a = (j + 0.5) / 12 * 2 * Math.PI; caixinha(o, 0.17, 0.2, 0.04, c.vidro, { x: Math.sin(a) * 0.955, z: Math.cos(a) * 0.955, y: 0.28, ry: a, luz: e.acesa }); } for (const x of [-0.98, 0.98]) for (const z of [-0.98, 0.98]) o.bola(0.13, c.metal, { x, z, y: 0.2, lados: 10 });
  }
  function palha(o, ponta) { // camadas grossas de palha, com a ponta desfiada
    const e = o.est, c = e.c, P = '#e0b768', E = '#a97b45', K = 5;
    if (ponta) {
      const f = s => curva(e, s) * 1.1; for (let k = 0; k < K; k++) { const s0 = PONTA + (1 - PONTA) * k / K, s1 = Math.min(1, s0 + (1 - PONTA) / K * 1.25), r0 = 1 - s0, r1 = Math.max(0.02, 1 - s1), cor = mistura(P, '#fff0c0', 0.08 * (k % 3)); const quad = a => Math.pow(Math.pow(Math.abs(Math.sin(a)), 12) + Math.pow(Math.abs(Math.cos(a)), 12), -1 / 12), fr = a => Math.sin(a * 24) * 0.02; o.torno([[0, f(s0) - 0.02], [r0 * 0.95, f(s0) - 0.02]].reverse(), E, { lados: 32 });
        saia(o, 0, 1, (t, a) => { const r = quad(a) * (r0 + (r1 - r0) * t) * 1.05 + (t < 0.05 ? fr(a) : 0); return [Math.sin(a) * r, f(s0) + (f(s1) - f(s0)) * t + 0.17 * Math.min(1, t * 6) - 0.02 + (t < 0.05 ? fr(a * 1.7) - 0.03 : 0), Math.cos(a) * r]; }, cor, E); }
      o.torno([[0, 0.34], [0.05, 0.32], [0.09, 0.1], [0.2, 0], [0.26, -0.16], [0, -0.1]], E, { y: R * 1.1 + 0.12, lados: 12 }).cil(0.115, 0.115, 0.06, c.tecido, { y: R * 1.1 + 0.21, lados: 12 }); return;
    }
    o.chapa((() => { const a = [], b = []; for (let i = 0; i <= 10; i++) { const s = PONTA + (1 - PONTA) * i / 10; a.push([1 - 2 * s, curva(e, s) + 0.04]); b.push([1 - 2 * s, curva(e, s) + 0.13]); } return a.concat(b.reverse()); })(), 2, E, { ry: -G, bisel: 0.01 });
    for (let k = 0; k < K; k++) { const s0 = PONTA + (1 - PONTA) * k / K, s1 = Math.min(1, s0 + (1 - PONTA) / K * 1.3), ym = [curva(e, s0), curva(e, s1)], z0 = 1 - 2 * s0, z1 = 1 - 2 * s1, comp = Math.hypot(z0 - z1, ym[1] - ym[0]), ang = Math.atan2(ym[1] - ym[0], z0 - z1), n = 18; for (let j = 0; j < n; j++) { const w = 2 / n, cor = mistura(P, j * k % 3 ? '#c9954f' : '#fff0c0', 0.1 + 0.09 * ((j * 5 + k * 3) % 4)), d = 0.05 * ((j * 7 + k * 5) % 3); const g = new T.CylinderGeometry(w * 0.5, w * 0.72, comp + d, 5, 1); g.rotateX(G); o.por(g, cor, { x: -1 + (j + 0.5) * w, y: (ym[0] + ym[1]) / 2 + 0.2, z: (z0 + z1) / 2 + d / 2, rx: ang - 0.05, sy: 0.75, base: E }); } }
    o.cil(0.2, 0.2, 2, mistura(P, E, 0.45), { y: R + 0.24, z: -1, rz: G, lados: 12, base: E }); for (const x of [-0.66, 0, 0.66]) o.cil(0.215, 0.215, 0.09, c.tecido, { x, y: R + 0.24, z: -1, rz: G, lados: 12 });
  }
  function torre(o, comPorta) {
    const e = o.est, c = e.c, r = 0.9, W = 2 * Math.PI * r; if (e.torre) e.torre(o, r); else {
      o.torno([[r - 0.1, 0], [r, 0], [r, H], [r - 0.1, H], [r - 0.1, 0]], c.parede, { base: c.parede2, lados: 28, vinco: 0.6 });
      if (e.curvo) { const rv = new Pecas.Relevo(); Pecas.REV[e.curvo](rv, [[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], null, e.curvo === 'pedra' && e.painel && c.lajota ? c.pedra : c.parede, c); rv.colar(o, r - 0.004, [1], 'curvo'); }
      else if (e.vigas) for (let j = 0; j < 8; j++) { const a = (j + 0.5) / 8 * 2 * Math.PI; o.bloco(0.16, H, 0.12, c.viga, { x: Math.sin(a) * r, z: Math.cos(a) * r, ry: a, y: H / 2, r: 0.03, seg: 1, base: c.viga2 }); }
    }
    for (const [y, h] of [[0, 0.16], [H - 0.16, 0.16]]) o.torno([[r - 0.08, 0], [r + 0.09, 0], [r + 0.09, h], [r - 0.08, h], [r - 0.08, 0]], y < 1 ? c.pedra2 : c.viga, { y, lados: 28, vinco: 0.6 });
    const n = e.arco[1] < 2 ? e.arco[1] : 2, janela = () => { o.chapa(vao(0.58, 1.02, 0.28, n, 0.7), 0.16, c.moldura, { z: r, bisel: 0.03 }).chapa(vao(0.4, 0.86, 0.2, n, 0.78), 0.05, c.vidro, { z: r + 0.075, luz: e.acesa, bisel: 0.005, base: c.vidro2 }); caixinha(o, 0.045, 0.82, 0.05, c.moldura, { y: 1.2, z: r + 0.095 }); caixinha(o, 0.38, 0.045, 0.05, c.moldura, { y: 1.18, z: r + 0.095 }); o.bloco(0.66, 0.09, 0.2, c.moldura2, { y: 0.69, z: r + 0.04, r: 0.035, seg: 1 }); if (e.acesa) o.brilhos.push([0, 1.2, r + 0.3, 1.3]); };
    for (let g = comPorta ? 1 : 0; g < 4; g++) o.dentro({ ry: g * G }, janela);
    if (comPorta) { const [ry, m] = e.arcoPorta; o.chapa(vao(0.96, 1.72, Math.min(0.48, ry), m), 0.22, c.moldura, { z: r - 0.02, bisel: 0.03 }).chapa(vao(0.76, 1.6, Math.min(0.4, ry), m), 0.08, c.porta, { z: r + 0.09, base: c.porta2 }); for (const x of [-0.13, 0.13]) caixinha(o, 0.03, 1.1, 0.02, c.porta2, { x, y: 0.62, z: r + 0.135 }); for (const y of [0.4, 1.05]) caixinha(o, 0.68, 0.07, 0.025, c.metal, { y, z: r + 0.14 }); o.bola(0.05, c.metal, { x: 0.25, y: 0.76, z: r + 0.17, lados: 8 }); }
  }
  Object.assign(FORMAS, N);

  Object.assign(PECAS, {
    oculo: 'Janela redonda', veneziana: 'Veneziana', vitrine: 'Vitrine', portadupla: 'Porta dupla', arcada: 'Arcos', mourisco: 'Arco mourisco', shoji: 'Painel de papel', cobogo: 'Cobogó', seteira: 'Seteira', torre: 'Torre', torreporta: 'Torre com porta', cone: 'Telhado de torre', farol: 'Luz de farol',
    ameia: 'Ameias', platibanda: 'Platibanda', coluna: 'Coluna', palha: 'Telhado de palha', palhaponta: 'Palha em ponta', pagode: 'Pagode', cupula: 'Cúpula', cebola: 'Cúpula cebola', telhadovidro: 'Telhado de vidro', claraboia: 'Claraboia', mansarda: 'Mansarda', muro: 'Muro', gradil: 'Grade de ferro', portaoferro: 'Portão de ferro',
    toldo: 'Toldo', sacada: 'Sacada', bica: 'Bica de parede', arandela: 'Arandela', lanterninhas: 'Lanterninhas', trepadeira: 'Trepadeira', letreiro: 'Letreiro', helice: 'Pás de moinho', pergola: 'Pérgola', balanco: 'Balanço', guardasol: 'Guarda-sol', casinhacao: 'Casinha do cão', correio: 'Caixa de correio', torii: 'Torii', guardiao: 'Guardião de pedra', palmeira: 'Palmeira', cacto: 'Cacto', cerejeira: 'Cerejeira',
  });
  const cat = nome => CATEGORIAS.find(c => c.nome === nome).pecas, passeio = ['pergola', 'balanco', 'guardasol', 'casinhacao', 'correio', 'torii', 'guardiao', 'palmeira', 'cacto', 'cerejeira'];
  const mundo = ['mourisco', 'shoji', 'cobogo', 'seteira', 'coluna', 'platibanda', 'ameia', 'torre', 'torreporta', 'cone', 'farol'], telhados = ['palha', 'palhaponta', 'pagode', 'cupula', 'cebola', 'telhadovidro', 'claraboia', 'mansarda'], paredes = ['oculo', 'veneziana', 'vitrine', 'portadupla', 'arcada'], cercas = ['muro', 'gradil', 'portaoferro'];
  cat('Parede').splice(3, 0, ...paredes); cat('Telhado').push(...telhados); cat('Escada').push(...cercas);
  // depois das quatro primeiras, para não mudar a posição das que o menu já conhece
  CATEGORIAS.splice(4, 0, { nome: 'Mundo', pecas: mundo }, { nome: 'Fachada', pecas: ['sacada', 'toldo', 'bica', 'arandela', 'lanterninhas', 'trepadeira', 'letreiro', 'helice'] }); CATEGORIAS.push({ nome: 'Passeio', pecas: passeio });
  Pecas.NA_GRAMA.push(...passeio); Pecas.ESTRUTURA.push(...paredes, ...telhados, ...cercas, ...mundo, 'sacada');

  // registros lidos pelo motor
  Pecas.PAREDES_NOVAS = [...paredes, 'mourisco', 'shoji', 'cobogo', 'seteira']; Pecas.CERCAS_NOVAS = [...cercas, 'ameia', 'platibanda'];
  Pecas.FAMILIAS = { coluna: 'p', torre: 'd', torreporta: 'd', cone: 't', farol: 't' }; for (const t of telhados) Pecas.FAMILIAS[t] = 't'; for (const t of cat('Fachada')) Pecas.FAMILIAS[t] = 'a';
  Pecas.IGUAIS = { palha: 'telhado', telhadovidro: 'telhado', claraboia: 'telhado', mansarda: 'telhado', palhaponta: 'piramide', pagode: 'piramide', cupula: 'piramide', cebola: 'piramide', cone: 'piramide', farol: 'piramide' }; // mesmas emendas e apoios
  Pecas.PAREDE_LISA = ['bica', 'arandela', 'trepadeira', 'letreiro', 'helice']; // não ficam na frente de porta nem janela
  const alt = (h, ...ts) => ts.forEach(t => { Pecas.ALTURAS[t] = h; }); alt(1.1, ...Pecas.PAREDES_NOVAS, 'coluna', 'torre', 'torreporta'); alt(0.75, ...telhados, 'cone', 'farol'); alt(0.5, ...Pecas.CERCAS_NOVAS); alt(1.4, 'toldo', 'arandela', 'letreiro', 'lanterninhas', 'helice'); alt(0.3, 'sacada'); alt(0.9, 'bica', 'trepadeira', 'torii', 'pergola', 'balanco', 'guardasol', 'guardiao', 'cacto'); alt(1.4, 'palmeira', 'cerejeira');
})();
