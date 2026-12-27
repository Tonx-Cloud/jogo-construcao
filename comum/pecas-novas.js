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
      const c = o.est.c; for (const x of [-0.62, 0.62]) { o.bloco(0.13, 0.13, 2, c.viga2, { x, y: -0.02, r: 0.03, seg: 1 }); for (const z of [-0.72, 0.72]) estaca(o, x, z, 0, 0.095, c.viga); } for (const z of [-0.72, 0.72]) caixinha(o, 1.4, 0.09, 0.08, c.viga2, { y: -0.12, z });
      for (let j = 0; j < 8; j++) o.bloco(1.5, 0.08, 0.225, j % 2 ? c.piso : c.piso2, { y: 0.08, z: -0.875 + j * 0.25, r: 0.03, seg: 1 });
      for (const x of [-0.7, 0.7]) { for (const z of [-0.72, 0.72]) o.cil(0.055, 0.065, 0.72, c.cerca, { x, z, y: 0.44, lados: 9 }).bola(0.08, c.cerca2, { x, z, y: 0.83, lados: 9 }); tubo(o, [[x, 0.74, -1], [x, 0.72, -0.72], [x, 0.6, 0], [x, 0.72, 0.72], [x, 0.74, 1]], 0.028, c.lencol); tubo(o, [[x, 0.44, -1], [x, 0.43, -0.72], [x, 0.34, 0], [x, 0.43, 0.72], [x, 0.44, 1]], 0.02, c.lencol); }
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
