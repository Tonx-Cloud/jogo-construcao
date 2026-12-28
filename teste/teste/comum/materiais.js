// Acabamentos novos: cor, relevo e forma própria. A posição na lista é gravada nas casas salvas e usada nas fases: nunca mudar a ordem.
// `c` troca cores; `est` troca medidas do estilo; `painel` reveste qualquer parede (com ou sem abertura); `formas` redesenha uma peça inteira.
(function () {
  const T = THREE, { H, F, Obra, FORMAS, vao } = Pecas, G = Math.PI / 2;

  // ---------- ferramentas ----------
  const guardaTom = {};
  // clareia (k > 0) ou escurece (k < 0) sem sair da paleta: assim uma cor trocada por fora arrasta as variações junto
  const tom = (cor, k) => guardaTom[cor + k] || (guardaTom[cor + k] = '#' + new T.Color(cor).lerp(new T.Color(k > 0 ? '#fff6e4' : '#43264e'), Math.abs(k)).getHexString());
  const sorte = (a, b = 0) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); };
  const tons = (cor, a, b, f = 0.16) => tom(cor, Math.round((sorte(a, b) - 0.5) * 4) / 2 * f);

  // trechos cheios na altura y de um contorno com furo
  function cheios(pts, furo, y) {
    const xs = [];
    for (const f of [pts, furo]) if (f) for (let i = 0; i < f.length; i++) { const [x0, y0] = f[i], [x1, y1] = f[(i + 1) % f.length]; if ((y0 > y) !== (y1 > y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0)); }
    xs.sort((a, b) => a - b); const r = []; for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.02) r.push([xs[i], xs[i + 1]]); return r;
  }
  const cruza = (a, b) => { const r = []; for (const [p, q] of a) for (const [s, t] of b) { const x = Math.max(p, s), y = Math.min(q, t); if (y - x > 0.02) r.push([x, y]); } return r; };
  // o que está cheio na faixa inteira [ya, yb]
  const naFaixa = (pts, furo, ya, yb) => [0.3, 0.5, 0.7, 0.98].reduce((r, k) => cruza(r, cheios(pts, furo, ya + (yb - ya) * k)), cheios(pts, furo, ya + (yb - ya) * 0.02));
  // o mesmo, mas acompanhando beiradas inclinadas: [xEsqBaixo, xDirBaixo, xEsqCima, xDirCima]
  function faixas(pts, furo, ya, yb) {
    const n = y => cheios(pts, furo, y).length, a = n(ya + 0.004), b = n(yb - 0.004); if (a === b || !a || !b) return [[ya, yb]];
    let p = ya, q = yb; for (let i = 0; i < 9; i++) { const m = (p + q) / 2; n(m) === a ? p = m : q = m; }
    return [[ya, p], [q, yb]].filter(([u, v]) => v - u > 0.05);
  }
  function trapezios(pts, furo, ya, yb) {
    const a = cheios(pts, furo, ya + 0.004), b = cheios(pts, furo, yb - 0.004), m = cheios(pts, furo, (ya + yb) / 2);
    const reta = () => m.every((s, i) => [0, 1].every(l => Math.abs((a[i][l] + b[i][l]) / 2 - s[l]) < 0.04)); // numa quina do furo a linha não é reta
    if (a.length === m.length && b.length === m.length && reta()) return a.map((s, i) => [s[0], s[1], b[i][0], b[i][1]]);
    if (!b.length && a.length === 1 && m.length === 1) return [[a[0][0], a[0][1], a[0][0] + 2 * (m[0][0] - a[0][0]), a[0][1] + 2 * (m[0][1] - a[0][1])]]; // ponta de triângulo
    return naFaixa(pts, furo, ya, yb).map(([x, y]) => [x, y, x, y]);
  }
  const topo = pts => Math.max(...pts.map(p => p[1])), virado = pts => pts && pts.map(p => [p[1], p[0]]);

  // almofadinhas de borda macia, baratas (10 triângulos), coladas numa superfície. modo: 'parede', 'chao' ou 'curvo' (em volta de um cilindro de raio z)
  class Relevo {
    constructor() { this.cores = new Map(); }
    v(cor, ...vs) { const a = this.cores.get(cor) || this.cores.set(cor, []).get(cor); a.push(...vs); }
    pad(q, cor, alt = 0.025, b = 0.03, z0 = 0) {
      if (Pecas.longe) return this.plano(q, cor, z0 + alt);
      const n = q.length, cx = q.reduce((s, p) => s + p[0], 0) / n, cy = q.reduce((s, p) => s + p[1], 0) / n, d = q.map((p, i) => { const e = q[(i + 1) % n]; return Math.hypot(e[0] - p[0], e[1] - p[1]); });
      const dentro = q.map((p, i) => { // recuo paralelo às duas bordas do vértice
        const a = q[(i + n - 1) % n], c = q[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], w = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u) || 1, lw = Math.hypot(...w) || 1, r = Math.min(b, (d[(i + n - 1) % n] || 1) * 0.35, (d[i] || 1) * 0.35);
        const nx = -u[1] / lu - w[1] / lw, ny = u[0] / lu + w[0] / lw, l = Math.hypot(nx, ny) || 1; return [p[0] + nx / l * r * 1.3, p[1] + ny / l * r * 1.3];
      });
      const N = p => { const x = p[0] - cx, y = p[1] - cy, l = Math.hypot(x, y) || 1; return [x / l * 0.75, y / l * 0.75, 0.66]; };
      const fora = q.map(p => [p[0], p[1], z0, ...N(p)]), den = dentro.map((p, i) => [p[0], p[1], z0 + alt, fora[i][3] * 0.3, fora[i][4] * 0.3, 0.95]);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (d[i] > 0.001) this.v(cor, fora[i], fora[j], den[j], fora[i], den[j], den[i]); }
      for (let i = 1; i + 1 < n; i++) this.v(cor, den[0], den[i], den[i + 1]);
      return this;
    }
    plano(q, cor, z) { for (let i = 1; i + 1 < q.length; i++) for (const p of [q[0], q[i], q[i + 1]]) this.v(cor, [p[0], p[1], z, 0, 0, 1]); return this; }
    risco(pts, larg, cor, z) {
      for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * larg / 2, y = (b[0] - a[0]) / l * larg / 2; this.plano([[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]], cor, z); }
      return this;
    }
    colar(o, z, lados = [1, -1], modo = 'parede', base = -0.2) {
      for (const [cor, vs] of this.cores) for (const l of lados) {
        const p = [], n = [], vira = modo === 'chao' || l < 0;
        for (let i = 0; i < vs.length; i += 3) for (const k of vira ? [0, 2, 1] : [0, 1, 2]) {
          const [x, y, h, a, b, c] = vs[i + k];
          if (modo === 'chao') { p.push(x, z + h, y); n.push(a, c, b); }
          else if (modo === 'curvo') { const t = x / z, s = Math.sin(t), q = Math.cos(t); p.push(s * (z + h), y, q * (z + h)); n.push(a * q + c * s, b, c * q - a * s); }
          else { p.push(x, y, l * (z + h)); n.push(a, b, l * c); }
        }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
        o.por(g, cor, { base: modo === 'chao' ? cor : tom(cor, base) });
      }
      return o;
    }
  }
  const barra = (o, x0, y0, x1, y1, w, e, cor, p = {}) => o.por(new T.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), w, e), cor, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, rz: Math.atan2(y1 - y0, x1 - x0), ...p });
  const caixinha = (o, w, h, d, cor, p = {}) => o.por(new T.BoxGeometry(w, h, d), cor, p);

  // ---------- revestimentos: preenchem um contorno qualquer, para servir em parede, muro, pilar, torre e escada ----------
  function fiadaDe(R, pts, furo, alturas, larg, desl, fn, folga = 0.014) { // peças em fiadas, com juntas alinhadas entre paredes vizinhas
    for (let f = 0; f + 1 < alturas.length; f++) {
      for (const [ya, yb] of faixas(pts, furo, alturas[f] + folga, alturas[f + 1] - folga)) for (const [a, b, c, d] of trapezios(pts, furo, ya, yb)) {
        const j0 = Math.floor((Math.min(a, c) - desl(f)) / larg);
        for (let j = j0; desl(f) + j * larg < Math.max(b, d); j++) {
          const u = desl(f) + j * larg + folga, v = u + larg - 2 * folga;
          const p = [Math.max(u, a), Math.max(u, c), Math.min(v, b), Math.min(v, d)]; if (p[2] - p[0] < 0.04 && p[3] - p[1] < 0.04) continue;
          p[2] = Math.max(p[0], p[2]); p[3] = Math.max(p[1], p[3]);
          fn([[p[0], ya], [p[2], ya], [p[3], yb], [p[1], yb]], f, j, p[2] - p[0] > larg - 0.05 && p[3] - p[1] > larg - 0.05);
        }
      }
    }
  }
  const serie = (n, h) => Array.from({ length: n + 1 }, (_, i) => i * h);
  const REV = {
    tijolo(R, pts, furo, cor) { const n = Math.ceil(topo(pts) / 0.1834 - 0.05); fiadaDe(R, pts, furo, serie(n, H / 12), 0.4, f => f % 2 ? 0.2 : 0, (q, f, j) => R.pad(q, tons(cor, f, j, 0.13), 0.026, 0.025)); },
    pedra(R, pts, furo, cor, _, ate = 9) {
      const ys = [0]; for (let k = 0; ys[ys.length - 1] < Math.min(topo(pts), ate) - 0.02; k++) ys.push(Math.min(ys[k] + [0.29, 0.23, 0.27][k % 3], Math.min(topo(pts), ate)));
      for (let f = 0; f + 1 < ys.length; f++) { const w = [0.44, 0.36, 0.52][f % 3]; fiadaDe(R, pts, furo, [ys[f], ys[f + 1]], w, () => [0.05, 0.21, 0.13][f % 3], (q, _, j) => R.pad(q, tons(cor, f + 3, j, 0.17), 0.03, 0.055), 0.016); }
    },
    azulejo(R, pts, furo, cor, c) {
      const n = Math.max(1, Math.round(topo(pts) / (H / 7))), h = topo(pts) > 1.8 || topo(pts) < 1 ? topo(pts) / n : H / 7;
      fiadaDe(R, pts, furo, serie(Math.ceil(topo(pts) / h - 0.05), h), 1 / 3, () => 0, (q, f, j, inteiro) => {
        const faixa = f === 0 && topo(pts) > 1.8; R.pad(q, faixa ? c.desenho : cor, 0.02, 0.018); if (!inteiro) return;
        const x = (q[0][0] + q[1][0]) / 2, y = (q[0][1] + q[2][1]) / 2, r = (q[1][0] - q[0][0]) / 2 - 0.022, s = (q[2][1] - q[0][1]) / 2 - 0.022, z = 0.023, los = k => [[x, y - s * k], [x + r * k, y], [x, y + s * k], [x - r * k, y]];
        if (faixa) return R.plano(los(0.7), c.desenho2, z);
        R.plano(los(0.62), c.desenho, z).plano(los(0.26), c.desenho2, z + 0.003);
        for (const a of [-1, 1]) for (const b of [-1, 1]) { const t = [[x + a * r, y + b * s], [x + a * r * 0.42, y + b * s], [x + a * r, y + b * s * 0.42]]; R.plano(a * b > 0 ? t : t.reverse(), c.desenho, z); }
      });
    },
    marmore(R, pts, furo, cor, c) {
      const n = Math.max(1, Math.round(topo(pts) / 0.55)); fiadaDe(R, pts, furo, serie(n, topo(pts) / n), 2 / 3, f => f % 2 ? 1 / 3 : 0, (q, f, j) => {
        R.pad(q, tons(cor, f, j, 0.05), 0.02, 0.016); const x0 = Math.max(q[0][0], q[3][0]) + 0.03, x1 = Math.min(q[1][0], q[2][0]) - 0.03, y0 = q[0][1] + 0.03, h = q[2][1] - 0.03 - y0; if (x1 - x0 < 0.18) return;
        const a = sorte(f, j), b = sorte(j, f + 5), P = (u, v) => [x0 + (x1 - x0) * u, y0 + h * v], sobe = b > 0.5 ? v => v : v => 1 - v;
        R.risco([P(0, sobe(0.1 + a * 0.25)), P(0.3, sobe(0.32 + b * 0.2)), P(0.62, sobe(0.45 + a * 0.2)), P(1, sobe(0.95))], 0.018, c.veio, 0.022).risco([P(0.3, sobe(0.32 + b * 0.2)), P(0.45, sobe(0.8)), P(0.55, sobe(1))], 0.011, tom(c.veio, 0.35), 0.022);
      }, 0.006);
    },
    barro(R, pts, furo, cor) { // reboco alisado à mão, com um pedaço do adobe aparecendo
      if (topo(pts) < 1.8 || furo || cheios(pts, null, 0.3).length !== 1 || cheios(pts, null, 0.5)[0][0] > -0.9) return;
      R.pad([[-0.72, 0.42], [-0.4, 0.36], [-0.08, 0.44], [-0.04, 0.72], [-0.2, 0.94], [-0.52, 0.98], [-0.76, 0.8]], tom(cor, -0.3), 0.006, 0.03);
      for (const [x, y, w] of [[-0.68, 0.45, 0.26], [-0.38, 0.45, 0.28], [-0.56, 0.61, 0.3], [-0.22, 0.61, 0.14], [-0.68, 0.77, 0.22], [-0.42, 0.77, 0.28]]) R.pad([[x, y], [x + w, y], [x + w, y + 0.13], [x, y + 0.13]], tons(tom(cor, -0.08), x * 9, y * 7, 0.14), 0.024, 0.03);
      R.pad([[0.2, 1.2], [0.5, 1.12], [0.76, 1.24], [0.78, 1.5], [0.52, 1.62], [0.24, 1.5]], tom(cor, 0.14), 0.01, 0.09);
    },
    ferro(R, pts, furo, cor, c) {
      const h = topo(pts), n = Math.max(1, Math.round(h / 0.733)); fiadaDe(R, pts, furo, serie(n, h / n), 2 / 3, () => 1 / 3, (q, f, j) => {
        R.pad(q, tons(cor, f, j, 0.07), 0.028, 0.03); if (q[1][0] - q[0][0] < 0.25 || q[2][0] - q[3][0] < 0.25) return;
        for (const [k, a, b] of [[0, 1, 1], [1, -1, 1], [2, -1, -1], [3, 1, -1]]) { const x = q[k][0] + a * 0.075, y = q[k][1] + b * 0.075; R.pad(Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * Math.PI / 3) * 0.026, y + Math.sin(i * Math.PI / 3) * 0.026]), c.cerca2, 0.02, 0.014, 0.027); }
      }, 0.01);
    },
  };
  const reveste = (nome, miolo) => (o, pts, furo, cor, chapa) => {
    const e = o.est; chapa(e.esp, miolo ? miolo(e.c) : cor); const R = new Relevo(); REV[nome](R, pts, furo, cor, e.c); R.colar(o, e.esp / 2 - 0.002);
  };
  const ret = (w, h, y = 0) => [[-w / 2, y], [w / 2, y], [w / 2, h], [-w / 2, h]];

  // colmo de bambu: tubo com nós saltados, de pé, começando em y = 0
  function colmo(r, h, semente = 0, lados = 7) {
    const p = [[r * 0.98, 0]]; for (let y = 0.12 + sorte(semente) * 0.42; y < h - 0.05; y += 0.52) p.push([r * 0.94, y - 0.035], [r * 1.24, y], [r * 0.94, y + 0.035]);
    p.push([r * 0.98, h]); return new T.LatheGeometry(p.map(q => new T.Vector2(...q)), lados);
  }
  const tora = (o, r, l, cor, p) => o.por(new T.CylinderGeometry(r, r, l, 11), cor, { base: tom(cor, -0.34), rz: G, ...p });
  const disco = (o, r, cor, p) => o.por(new T.CircleGeometry(r, 11), cor, p);

  // ---------- pisos ----------
  const QUAD = [[-0.99, -0.99], [0.99, -0.99], [0.99, 0.99], [-0.99, 0.99]], TRI = [[-0.99, -0.99], [0.99, -0.99], [-0.99, 0.99]];
  const deitada = (o, pts, e, y, cor, p = {}) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(q[0], -q[1]))), { depth: e, bevelEnabled: false }); g.rotateX(-G); return o.por(g, cor, { y, ...p }); };
  const LADRILHO = { // desenha o piso no plano (x, z)
    tijolo(R, q, c) { fiadaDe(R, q, null, serie(9, 0.22).map(y => y - 0.99), 0.495, f => -0.99 + (f % 2) * 0.2475, (p, f, j) => R.pad(p, tons(f % 2 ? c.piso : c.piso2, f, j, 0.12), 0.035, 0.022), 0.012); },
    lajota: (n, xadrez, relevo = 0.13) => (R, q, c) => fiadaDe(R, q, null, serie(n, 1.98 / n).map(y => y - 0.99), 1.98 / n, () => -0.99, (p, f, j) => R.pad(p, tons(xadrez && (f + j) % 2 ? c.piso2 : c.piso, f, j, relevo), 0.035, 0.03), 0.012),
    azulejo(R, q, c) { fiadaDe(R, q, null, serie(4, 0.495).map(y => y - 0.99), 0.495, () => -0.99, (p, f, j, inteiro) => { R.pad(p, c.piso, 0.035, 0.025); if (!inteiro) return; const x = (p[0][0] + p[1][0]) / 2, y = (p[0][1] + p[2][1]) / 2, l = k => [[x, y - k], [x + k, y], [x, y + k], [x - k, y]]; R.plano(l(0.2), c.piso2, 0.037).plano(l(0.09), c.desenho2, 0.039); }, 0.01); },
    laje(R, q, c) { const ys = [-0.99, -0.44, 0.02, 0.5, 0.99]; for (let f = 0; f < 4; f++) fiadaDe(R, q, null, [ys[f], ys[f + 1]], [0.66, 0.495, 0.66, 0.99][f], () => -0.99, (p, _, j) => R.pad(p, tons(c.lajota, f, j, 0.16), 0.035, 0.05), 0.016); },
    ripas: (n, alt = 0.035, b = 0.05) => (R, q, c) => { for (const [f, s] of serie(n, 1.98 / n).slice(0, -1).entries()) { const xa = s - 0.99 + 0.008, xb = xa + 1.98 / n - 0.016, tri = q.length === 3; R.pad([[xa, -0.99], [xb, -0.99], [xb, tri ? -xb + 0.002 : 0.99], [xa, tri ? -xa : 0.99]], tons(f % 2 ? c.piso : c.piso2, f, 1, 0.1), alt, b); } },
  };
  // fundação lisa (sem pedra solta) e pisos com o ladrilho do material; `lado` reveste as laterais
  function chaos(des, junta, lado) {
    const piso = (o, q, y, g) => { const c = o.est.c, R = new Relevo(); deitada(o, q, g, y - 0.03 - g, junta(c)); des(R, q, c); R.colar(o, y - 0.035, [1], 'chao'); };
    const base = (o, tri) => {
      const c = o.est.c, h = F - 0.07, l = 1.16;
      deitada(o, tri ? [[-l, -l], [1.1, -l], [1.1, -1.1], [-1.1, 1.1], [-l, 1.1]] : ret(l * 2, l, -l), h, 0, c.pedra, { base: c.pedra2 });
      if (lado) for (const [a, w, z] of tri ? [[2 * G, 2.24, l], [3 * G, 2.24, l], [G / 2, 3.1, 0]] : [0, 1, 2, 3].map(g => [g * G, l * 2, l])) o.dentro({ ry: a }, () => { const R = new Relevo(); lado(R, ret(w - 0.02, h), c); R.colar(o, z - 0.002, [1]); });
    };
    return {
      ladrilho(o) { piso(o, QUAD, F, 0.06); }, // só o tampo, para palafita e casco
      fundacao(o) { base(o, false); piso(o, QUAD, F, 0.06); }, fundtri(o) { base(o, true); piso(o, TRI, F, 0.06); },
      piso(o) { o.bloco(2.12, 0.14, 2.12, o.est.c.viga2, { y: -0.08, r: 0.05 }); piso(o, QUAD, 0.06, 0.05); },
      pisotri(o) { deitada(o, [[-1.05, -1.05], [1.04, -1.05], [-1.05, 1.04]], 0.14, -0.15, o.est.c.viga2); piso(o, TRI, 0.06, 0.05); },
    };
  }
  // só troca as tábuas de cima, mantendo a base de pedra
  function assoalho(des, junta) {
    const f = chaos(des, junta), com = (nome, q, y, g) => o => { const e = o.est; o.est = { ...e, tabuas: 0 }; ANTES[nome](o); o.est = e; const R = new Relevo(); deitada(o, q, g, y - 0.03 - g, junta(e.c)); des(R, q, e.c); R.colar(o, y - 0.035, [1], 'chao'); };
    return { ...f, fundacao: com('fundacao', QUAD, F, 0.08), fundtri: com('fundtri', TRI, F, 0.08) };
  }

  // ---------- peças que mudam junto ----------
  const cheiaEscada = nome => o => { // escada maciça, com o degrau na cor do piso
    const e = o.est, c = e.c, { degraus: n, fundo: d, larga } = Pecas.ESCADA, h = H / n, w = larga - 0.06, pf = [[-0.99, 0]];
    for (let j = 0; j < n; j++) pf.push([-1 + j * d + (j ? 0 : 0.01), (j + 1) * h - 0.07], [-1 + (j + 1) * d, (j + 1) * h - 0.07]);
    pf.push([1, 0]);
    o.dentro({ ry: G }, () => { const g = new T.ExtrudeGeometry(new T.Shape(pf.map(p => new T.Vector2(...p))), { depth: w, bevelEnabled: false }); o.por(g, nome === 'tijolo' ? c.rejunte : c.parede, { z: -w / 2, base: c.parede2 }); if (nome) { const R = new Relevo(); REV[nome](R, pf, null, c.parede, c); R.colar(o, w / 2 - 0.002); } });
    Pecas.degraus((y, z, j) => o.chapa(ret(larga, 0.04, -0.04), d + 0.03, j % 2 ? c.piso : c.piso2, { y: y - 0.04, z, bisel: 0.025 })); Pecas.corrimao(o);
  };
  const mureta = (corTopo, w = 0.3) => o => { // cerca de alvenaria: parede baixa com capa
    const e = o.est, c = e.c, t = corTopo(c); o.chapa(ret(1.94, 0.68), e.esp, c.parede, { base: c.parede2, bisel: 0.02 });
    o.bloco(1.96, 0.1, w, t, { y: 0.72, r: 0.045, seg: 1 }); for (const x of [-1, 1]) { o.bloco(0.3, 0.84, 0.3, c.viga, { x, y: 0.42, base: c.viga2, seg: 1 }); o.bloco(0.38, 0.1, 0.38, t, { x, y: 0.88, r: 0.045, seg: 1 }); }
  };
  const quatro = (o, w, h, fn) => { for (let g = 0; g < 4; g++) o.dentro({ ry: g * G }, () => { const R = new Relevo(); fn(R, ret(w, h)); R.colar(o, w / 2 - 0.002, [1]); }); };
  const pilarRevestido = (nome, w, pe = 'pedra', cap = 'viga') => o => {
    const c = o.est.c; caixinha(o, w, H, w, nome === 'tijolo' ? c.rejunte : c.parede, { y: H / 2, base: c.parede2 }); quatro(o, w, H, (R, q) => REV[nome](R, q, null, c.parede, c));
    o.bloco(w * 1.4, 0.18, w * 1.4, c[pe], { y: 0.09 }).bloco(w * 1.4, 0.16, w * 1.4, c[cap], { y: H - 0.09 });
  };
  // telha chata: contorno [x, z] em fração da largura e do comprimento, z para baixo do telhado
  const telhaChata = (contorno, folga, alt, varia) => (o, w, h, cor, p, f = 0) => {
    const R = new Relevo(), k = varia ? sorte(p.x * 7.1, f + p.z) : 0.5; R.pad(contorno.map(([x, z]) => [x * w * folga, z * h * (1 - varia * k)]), varia ? tom(cor, (k - 0.5) * 0.3) : cor, alt, 0.03);
    const n = o.partes.length; R.colar(o, 0, [1], 'chao'); const m = new T.Matrix4().compose(new T.Vector3(p.x, p.y - 0.02, p.z), new T.Quaternion().setFromEuler(new T.Euler(p.rx, 0, 0)), new T.Vector3(1, 1, 1)); for (const g of o.partes.slice(n)) g.applyMatrix4(m);
  };
  const RETA = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], ESCAMA = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.22], [0.3, 0.44], [0, 0.52], [-0.3, 0.44], [-0.5, 0.22]], ARDOSIA = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.34], [0.32, 0.5], [-0.32, 0.5], [-0.5, 0.34]];

  // ---------- os acabamentos ----------
  const A = Pecas.ACABAMENTOS;
  // Pedra: o mesmo revestimento barato em toda parede, também em volta de porta e janela
  Object.assign(A[1], { est: { alvenaria: true, curvo: 'pedra' }, enfeiteParede: undefined, painel: reveste('pedra', c => c.parede2) });
  Object.assign(A[3], { // Ferro ganha chapa rebitada em toda parede e telha ondulada
    enfeiteParede(o) { const d = o.est.esp + 0.09; barra(o, -0.86, 1.1, 0.86, 1.1, 0.1, d, o.est.c.viga); },
    painel: reveste('ferro', c => c.parede2),
    est: { curvo: 'ferro', fiadas: 2, colunas: 9, telha(o, w, h, cor, p) { const g = new T.CylinderGeometry(w * 0.56, w * 0.54, h, 7, 1); g.rotateX(-G); o.por(g, cor, { ...p, sy: 0.36 }); } },
  });
  A.push(
    { nome: 'Tijolinho', // 4
      c: { parede: '#cc6e52', parede2: '#a04c48', empena: '#cc6e52', rejunte: '#ecd0b6', rodape: '#e0c0a2', viga: '#f3dfc6', viga2: '#d2ad9a', pedra: '#b9604f', pedra2: '#96464a', pedra3: '#e0c0a8', piso: '#c67d60', piso2: '#b46a54', moldura: '#f7e7d0', moldura2: '#e2c2a6', beiral: '#f3dfc6', beiral2: '#8a5648', cerca: '#f3dfc6', cerca2: '#e2c2a6' },
      est: { alvenaria: true, curvo: 'tijolo', pedras: false, arco: [0.24, 2], arcoPorta: [0.3, 2] }, painel: reveste('tijolo', c => c.rejunte),
      formas: { ...chaos(LADRILHO.tijolo, c => c.rejunte, (R, q, c) => fiadaDe(R, q, null, serie(2, (F - 0.07) / 2), 0.39, f => f % 2 ? 0 : 0.195, (p, f, j) => R.pad(p, tons(c.pedra, f, j, 0.13), 0.026, 0.025))), escada: cheiaEscada('tijolo'), cerca: mureta(c => c.viga), pilar: pilarRevestido('tijolo', 0.4, 'viga') } },

    { nome: 'Vidro', // 5: caixilho claro e fino, chapa transparente de verdade
      c: { parede: '#a4dfea', parede2: '#7fc3dc', empena: '#a4dfea', vidraca: '#9adbe8', rodape: '#cfdbe4', viga: '#eef3f5', viga2: '#bccad8', pedra: '#c3cfda', pedra2: '#97a6bb', pedra3: '#7f8da6', piso: '#dbe8ea', piso2: '#c6d8de', moldura: '#f6f8f6', moldura2: '#dfe7ea', beiral: '#eef3f5', beiral2: '#9adbe8', cumeeira: '#dfe7ea', cerca: '#eef3f5', cerca2: '#bccad8' },
      est: { pedras: false, esp: 0.12, poste: 0.17, fiadas: 3, colunas: 2, arco: [0.2, 5], arcoPorta: [0.2, 5], vidroClaro: true, transparente: 'vidraca',
        torre(o, r) { const c = o.est.c; o.por(new T.CylinderGeometry(r - 0.02, r - 0.02, H - 0.1, 28, 1, true), c.vidraca, { y: H / 2, vidro: true }); for (let j = 0; j < 12; j++) { const a = (j + 0.5) / 12 * 2 * Math.PI; caixinha(o, 0.06, H, 0.06, c.viga, { x: Math.sin(a) * r, z: Math.cos(a) * r, ry: a, y: H / 2 }); } for (const y of [0.76, 1.48]) o.torno([[r - 0.04, 0], [r + 0.03, 0], [r + 0.03, 0.05], [r - 0.04, 0.05], [r - 0.04, 0]], c.viga, { y, lados: 28, vinco: 0.6 }); },
        telha(o, w, h, cor, p, f) { const v = o.est.c.viga; caixinha(o, 0.05, 0.07, h * 0.86, v, { ...p, x: p.x - w / 2, y: p.y - 0.03 }); if (p.x + w / 2 > 0.97) caixinha(o, 0.05, 0.07, h * 0.86, v, { ...p, x: p.x + w / 2, y: p.y - 0.03 }); caixinha(o, w, 0.06, 0.05, v, { ...p, y: p.y - 0.035 }); } },
      painel(o, pts, furo, cor, chapa) {
        const e = o.est, c = e.c, h = topo(pts), z = 0.032; chapa(0.05, cor, { vidro: true, bisel: 0.005 });
        for (const x of [-1 / 3, 1 / 3]) for (const [a, b] of cruza(cheios(virado(pts), virado(furo), x - 0.02), cheios(virado(pts), virado(furo), x + 0.02))) barra(o, x, a, x, b, 0.05, 0.09, c.viga);
        for (const y of h > 1.8 ? [0.76, 1.48] : [h / 2]) for (const [a, b] of naFaixa(pts, furo, y - 0.02, y + 0.02)) barra(o, a, y, b, y, 0.05, 0.09, c.viga);
        if (h > 1.8 && !furo && cheios(pts, null, 0.3).length === 1 && cheios(pts, null, 0.3)[0][0] < -0.9 && cheios(pts, null, 1.9).length) for (const l of [-1, 1]) for (const [x, w] of [[-0.72, 0.12], [-0.5, 0.05]]) { const g = new T.ShapeGeometry(new T.Shape([[x, 0.9], [x + w, 0.9], [x + w + 0.5, 1.95], [x + 0.5, 1.95]].map(p => new T.Vector2(...p)))); o.por(g, '#ffffff', { z: l * z, vidro: true }); }
      },
      formas: {
        ...chaos(LADRILHO.lajota(2, false, 0.05), c => c.pedra2),
        piso(o) { const c = o.est.c; for (const s of [-1, 1]) { caixinha(o, 2.1, 0.14, 0.1, c.viga, { y: -0.02, z: s }); caixinha(o, 0.1, 0.14, 2.1, c.viga, { y: -0.02, x: s }); } caixinha(o, 1.96, 0.1, 0.06, c.viga, { y: -0.02 }); caixinha(o, 0.06, 0.1, 1.96, c.viga, { y: -0.02 }); deitada(o, QUAD, 0.05, 0, c.vidraca, { vidro: true }); },
        pisotri(o) { const c = o.est.c; caixinha(o, 2.1, 0.14, 0.1, c.viga, { y: -0.02, z: -1 }); caixinha(o, 0.1, 0.14, 2.1, c.viga, { y: -0.02, x: -1 }); caixinha(o, 2.83, 0.14, 0.1, c.viga, { y: -0.02, ry: G / 2 }); caixinha(o, 1.4, 0.1, 0.06, c.viga, { y: -0.02, x: -0.5, z: -0.5, ry: -G / 2 }); deitada(o, TRI, 0.05, 0, c.vidraca, { vidro: true }); },
        escada(o) { const c = o.est.c, { larga: w, fundo } = Pecas.ESCADA; for (const s of [-1, 1]) o.chapa([[-1, 0], [-0.82, 0], [1, H - 0.22], [1, H - 0.02], [-1, 0.14]], 0.07, c.viga, { x: s * (w / 2 - 0.05), ry: G, base: c.viga2, bisel: 0.02 }); Pecas.degraus((y, z) => { caixinha(o, w - 0.16, 0.06, fundo + 0.02, c.vidraca, { y: y - 0.04, z, vidro: true }); caixinha(o, w - 0.16, 0.07, 0.035, c.moldura, { y: y - 0.04, z: z + fundo / 2 }); }); Pecas.corrimao(o, c.moldura, c.viga); },
        cerca(o) { const c = o.est.c; for (const x of [-1, 1]) o.bloco(0.12, 0.9, 0.12, c.cerca, { x, y: 0.45, r: 0.03, base: c.cerca2 }); barra(o, -0.94, 0.86, 0.94, 0.86, 0.08, 0.13, c.cerca); barra(o, -0.94, 0.12, 0.94, 0.12, 0.05, 0.09, c.cerca); caixinha(o, 1.86, 0.7, 0.04, c.vidraca, { y: 0.48, vidro: true }); },
        pilar(o) { const c = o.est.c; for (const x of [-0.08, 0.08]) for (const z of [-0.08, 0.08]) caixinha(o, 0.06, H, 0.06, c.viga, { x, z, y: H / 2, base: c.viga2 }); caixinha(o, 0.15, H - 0.3, 0.15, c.vidraca, { y: H / 2, vidro: true }); o.bloco(0.36, 0.14, 0.36, c.pedra, { y: 0.07 }).bloco(0.34, 0.12, 0.34, c.viga, { y: H - 0.07 }); },
      } },

    { nome: 'Medieval', // 6: pé de pedra e enxaimel em cima
      c: { parede: '#f4dfba', parede2: '#d0a583', empena: '#eed2a4', rodape: '#5a3a38', viga: '#643f39', viga2: '#46292f', lajota: '#a59cae', moldura: '#5a3a38', moldura2: '#6f473d', piso: '#a87150', piso2: '#966247', beiral: '#5a3a38', beiral2: '#46292f', cerca: '#7a5044', cerca2: '#5a3a38' },
      est: { alvenaria: true, curvo: 'pedra', arco: [0.62, 1.45], arcoPorta: [0.72, 1.45], fiadas: 7, colunas: 6, telha: telhaChata(ARDOSIA, 0.93, 0.06, 0.12) },
      enfeiteParede(o) { const c = o.est.c, d = o.est.esp + 0.07; for (const s of [-1, 1]) { barra(o, s * 0.84, 0.95, s * 0.12, 2.02, 0.12, d, c.viga); barra(o, s * 0.46, 1.5, s * 0.46, 2.04, 0.1, d + 0.01, c.viga); } barra(o, 0, 0.9, 0, 2.05, 0.13, d + 0.02, c.viga); },
      painel(o, pts, furo, cor, chapa) {
        const e = o.est, c = e.c, h = topo(pts), R = new Relevo(); chapa(e.esp, cor);
        if (h > 1.8) { REV.pedra(R, pts, furo, c.pedra, c, 0.8); for (const [a, b] of naFaixa(pts, furo, 0.8, 0.9)) barra(o, a, 0.86, b, 0.86, 0.13, e.esp + 0.08, c.viga); }
        else if (h < 1.1) REV.pedra(R, pts, furo, c.pedra); // muro baixo é só pedra
        else for (const x of [-0.6, -0.1, 0.4]) for (const [a, b] of cruza(cheios(virado(pts), null, x - 0.05), cheios(virado(pts), null, x + 0.05))) barra(o, x, a, x, b, 0.11, e.esp + 0.06, c.viga);
        R.colar(o, e.esp / 2 - 0.002);
      },
      formas: { ...assoalho(LADRILHO.laje, c => c.pedra3), piso(o) { ANTES.piso(o); },
        pilar(o) { const c = o.est.c; caixinha(o, 0.4, 0.7, 0.4, c.pedra3, { y: 0.35 }); quatro(o, 0.4, 0.7, (R, q) => REV.pedra(R, q, null, c.pedra)); o.bloco(0.28, H - 0.6, 0.28, c.viga, { y: H / 2 + 0.3, base: c.viga2 }).bloco(0.5, 0.14, 0.5, c.viga, { y: H - 0.08 }); for (let g = 0; g < 4; g++) o.dentro({ ry: g * G }, () => barra(o, 0.12, 1.62, 0.44, 2.04, 0.1, 0.12, c.viga2)); },
        cerca(o) { const c = o.est.c; for (const x of [-1, 1]) o.cil(0.12, 0.13, 0.86, c.cerca2, { x, y: 0.43, lados: 10 }).cil(0, 0.12, 0.2, c.cerca2, { x, y: 0.96, lados: 10 }); for (let j = 0; j < 7; j++) { const x = -0.75 + j * 0.25, h = 0.72 + 0.05 * (j % 3); o.cil(0.075, 0.08, h, tons(c.cerca, j, 2, 0.14), { x, y: h / 2, lados: 7 }).cil(0, 0.075, 0.14, tom(c.cerca, 0.2), { x, y: h + 0.07, lados: 7 }); } for (const z of [-0.085, 0.085]) barra(o, -0.95, 0.52, 0.95, 0.52, 0.09, 0.04, c.cerca2, { z }); } } },

    { nome: 'Bambu', // 7
      c: { parede: '#e0cd74', parede2: '#a58c48', empena: '#e0cd74', rodape: '#7f9a4c', viga: '#9fb45c', viga2: '#71884a', pedra: '#a39bb8', piso: '#dfc67e', piso2: '#cdb068', moldura: '#8a6440', moldura2: '#9c7549', telhas: ['#c7a558', '#b7944c', '#d3b36a', '#a98445'], cumeeira: '#8c6a3c', beiral: '#8fa655', laje: '#8a6440', beiral2: '#7b5a3a', cerca: '#9fb45c', cerca2: '#dcc06a', amarra: '#7b4f3a' },
      est: { posteRedondo: true, vigas: false, poste: 0.27, janelaRedonda: true, floreira: false, arcoPorta: [0.5, 2.4], colunas: 8, fiadas: 4,
        torre(o, r) { const c = o.est.c, n = 26; o.torno([[r - 0.16, 0], [r - 0.04, 0], [r - 0.04, H], [r - 0.16, H], [r - 0.16, 0]], tom(c.parede, -0.42), { lados: 24, vinco: 0.6 }); for (let j = 0; j < n; j++) { const a = j / n * 2 * Math.PI, k = tons(c.parede, j, 5, 0.16); o.por(colmo(0.112, H, j, 6), k, { x: Math.sin(a) * (r - 0.04), z: Math.cos(a) * (r - 0.04), base: tom(k, -0.22) }); } for (const y of [0.42, 1.9]) o.torno([[r + 0.02, 0], [r + 0.1, 0.03], [r + 0.1, 0.09], [r + 0.02, 0.12]], c.viga, { y, lados: 26 }); },
        telha(o, w, h, cor, p) { const r = w * 0.52, g = new T.LatheGeometry([[r * 0.9, -h / 2], [r * 0.96, h * 0.2], [r * 1.1, h * 0.27], [r * 0.96, h * 0.34], [r, h / 2]].map(q => new T.Vector2(...q)), 7); g.rotateX(G); o.por(g, cor, { ...p, sy: 0.55 }); } },
      painel(o, pts, furo, cor, chapa) {
        const e = o.est, c = e.c, h = topo(pts), a = virado(pts), b = virado(furo); chapa(0.08, tom(cor, -0.42));
        for (let j = 0; j < 10; j++) { const x = -0.9 + j * 0.2; for (const [y0, y1] of naFaixa(a, b, x - 0.075, x + 0.075)) if (y1 - y0 > 0.08) { const k = tons(cor, j, Math.round(y0 * 3), 0.16); o.por(colmo(0.104, y1 - y0, j + y0 * 3), k, { x, y: y0, base: tom(k, -0.22) }); } }
        if (h < 1.8) return;
        for (const y of [0.3, 1.92]) for (const [x0, x1] of naFaixa(pts, furo, y - 0.05, y + 0.05)) for (const z of [-0.12, 0.12]) o.cil(0.055, 0.055, x1 - x0, c.viga, { x: (x0 + x1) / 2, y, z, rz: G, lados: 7, base: c.viga2 });
        for (const x of [-1, 1]) for (const y of [0.3, 1.0, 1.92]) o.cil(0.152, 0.152, y === 1 ? 0.045 : 0.12, y === 1 ? c.viga2 : c.amarra, { x, y, lados: 12 });
      },
      formas: { ...assoalho(LADRILHO.ripas(11, 0.045, 0.07), c => tom(c.piso2, -0.4)),
        pilar(o) { const c = o.est.c; for (let j = 0; j < 4; j++) o.por(colmo(0.115, H, j * 1.7, 9), j % 2 ? c.viga : tom(c.viga, 0.16), { x: j % 2 ? 0.1 : -0.1, z: j < 2 ? 0.1 : -0.1, base: c.viga2 }); for (const y of [0.45, 1.75]) o.cil(0.24, 0.24, 0.14, c.amarra, { y, lados: 14 }); o.bloco(0.56, 0.16, 0.56, c.pedra, { y: 0.08 }).bloco(0.5, 0.12, 0.5, c.moldura, { y: H - 0.08 }); },
        cerca(o) { const c = o.est.c; for (const x of [-1, 1]) o.por(colmo(0.1, 0.94, 1.2, 9), c.cerca, { x, base: c.viga2 }).cil(0.08, 0.1, 0.02, c.cerca2, { x, y: 0.94, lados: 9 }); for (const y of [0.2, 0.76]) o.por(colmo(0.055, 1.9, y * 3), c.cerca2, { x: 0.95, y, rz: G }); for (const s of [-1, 1]) for (const x of [-0.48, 0.48]) o.cil(0.038, 0.038, 1.02, tom(c.cerca2, s * 0.12), { x, y: 0.48, z: s * 0.05, rz: s * 0.98, lados: 6 }); for (const x of [-0.95, 0, 0.95]) o.cil(0.07, 0.07, 0.1, c.amarra, { x, y: 0.76, rz: G, lados: 8 }); },
        escada(o) { const c = o.est.c, { larga: w } = Pecas.ESCADA; for (const s of [-1, 1]) o.cil(0.08, 0.08, 2.86, c.viga, { x: s * (w / 2 - 0.1), y: H / 2 - 0.12, rx: -Math.atan2(2, H), lados: 8, base: c.viga2 }); Pecas.degraus((y, z, j) => { for (const d of [-0.045, 0.045]) o.por(colmo(0.046, w, j + d * 9, 6), j % 2 ? c.piso : c.piso2, { x: w / 2, y: y - 0.045, z: z + d, rz: G }); }); Pecas.corrimao(o); } } },

    { nome: 'Toras', // 8: casa de toras, com as pontas cruzadas nos cantos
      c: { parede: '#ad6d44', parede2: '#7a4534', empena: '#ad6d44', rodape: '#6b3d31', viga: '#8f563b', viga2: '#6b3d31', calafate: '#ecd2a8', corte: '#edc995', piso: '#bd8053', piso2: '#aa6d47', moldura: '#6b3d31', moldura2: '#85503a', beiral: '#7a4836', beiral2: '#5a3530', cerca: '#ad6d44', cerca2: '#edc995' },
      est: { posteRedondo: true, vigas: false, poste: 0.24, arco: [0.16, 6], arcoPorta: [0.16, 6], colunas: 5, fiadas: 6, tabuas: 5,
        torre(o, r) { const c = o.est.c, p = H / 7; o.torno([[r - 0.12, 0], [r - 0.03, 0], [r - 0.03, H], [r - 0.12, H], [r - 0.12, 0]], c.calafate, { lados: 26, vinco: 0.6 }); for (let f = 0; f < 7; f++) { const k = tons(c.parede, f, 4, 0.13); o.torno(Array.from({ length: 7 }, (_, i) => { const a = -G + i / 6 * Math.PI; return [r - 0.05 + Math.cos(a) * 0.13, p / 2 + Math.sin(a) * p * 0.52]; }), k, { y: f * p, base: tom(k, -0.34), lados: 26 }); } },
        telha: telhaChata(RETA, 0.92, 0.065, 0.2) },
      painel(o, pts, furo, cor, chapa) {
        const e = o.est, c = e.c, h = topo(pts), n = Math.max(1, Math.round(h / (H / 7))), p = h > 1.8 || h < 1.1 ? h / n : H / 7, r = p * 0.535; chapa(0.17, c.calafate);
        for (let f = 0; f < n; f++) { const y = (f + 0.5) * p; for (const [a, b] of naFaixa(pts, furo, y - p * 0.36, y + p * 0.36)) {
          const k = tons(cor, f, 4, 0.13); tora(o, r, b - a, k, { x: (a + b) / 2, y }); if (h < 1.8) continue;
          for (const [fim, s] of [[a, -1], [b, 1]]) if (fim * s > 0.96) { tora(o, r * 0.9, 0.3, k, { x: s * 1.1, y }); disco(o, r * 0.89, c.corte, { x: s * 1.253, y, ry: s * G }); disco(o, r * 0.45, tom(c.corte, -0.16), { x: s * 1.257, y, ry: s * G }); }
        } }
      },
      formas: { ...assoalho(LADRILHO.ripas(6, 0.045, 0.07), c => c.piso2),
        pilar(o) { const c = o.est.c; o.cil(0.19, 0.215, H, c.viga, { y: H / 2, base: c.viga2, lados: 14 }); for (const y of [0.42, 1.78]) o.cil(0.225, 0.225, 0.07, c.calafate, { y, lados: 14 }); o.bloco(0.56, 0.18, 0.56, c.pedra, { y: 0.09 }).bloco(0.52, 0.14, 0.52, c.viga2, { y: H - 0.08 }); },
        cerca(o) { const c = o.est.c; for (const x of [-1, 1]) { o.cil(0.14, 0.15, 0.94, c.cerca, { x, y: 0.47, lados: 12, base: c.viga2 }); disco(o, 0.135, c.cerca2, { x, y: 0.943, rx: -G }); } for (const y of [0.28, 0.66]) tora(o, 0.09, 1.86, tons(c.cerca, y * 9, 1), { y }); },
        escada(o) { const c = o.est.c, { larga: w } = Pecas.ESCADA; for (const s of [-1, 1]) o.cil(0.11, 0.11, 2.84, c.viga, { x: s * (w / 2 - 0.14), y: H / 2 - 0.18, rx: -Math.atan2(2, H), lados: 9, base: c.viga2 }); Pecas.degraus((y, z, j) => { tora(o, 0.105, w, j % 2 ? c.piso : c.piso2, { y: y - 0.05, z, sx: 0.5 }); for (const s of [-1, 1]) disco(o, 0.103, c.corte, { x: s * (w / 2 + 0.002), y: y - 0.05, z, ry: s * G, sy: 0.5 }); }); Pecas.corrimao(o); } } },

    { nome: 'Barro', // 9: adobe de canto redondo com as vigas aparecendo
      c: { parede: '#e2a56c', parede2: '#b87350', empena: '#e2a56c', rodape: '#c07a55', viga: '#dfa069', viga2: '#b87350', madeira: '#83523f', pedra: '#cc8f63', pedra2: '#ad7051', pedra3: '#8a553f', piso: '#c9704d', piso2: '#b86246', moldura: '#f6e2c0', moldura2: '#83523f', telhas: ['#cf6a48', '#c05c40', '#da7a54', '#b45138'], cumeeira: '#9c4434', beiral: '#83523f', beiral2: '#64403a', cerca: '#e2a56c', cerca2: '#f6e2c0' },
      est: { alvenaria: true, pedras: false, posteRedondo: true, vigas: false, esp: 0.26, poste: 0.32, bisel: 0.05, raio: 0.09, arco: [0.4, 2.5], arcoPorta: [0.48, 2.3], colunas: 5, fiadas: 6 },
      painel(o, pts, furo, cor, chapa) {
        const e = o.est, c = e.c, R = new Relevo(); chapa(e.esp, cor); REV.barro(R, pts, furo, cor, c); R.colar(o, e.esp / 2 - 0.002, [1]);
        if (topo(pts) > 1.8) for (const x of [-0.6, 0, 0.6]) if (naFaixa(pts, furo, 1.93, 2.07).some(([a, b]) => a < x - 0.08 && b > x + 0.08)) o.cil(0.075, 0.075, 0.34, c.madeira, { x, y: 2.0, z: e.esp / 2 + 0.1, rx: G, lados: 10 }).por(new T.CircleGeometry(0.073, 10), tom(c.madeira, 0.4), { x, y: 2.0, z: e.esp / 2 + 0.272 });
      },
      formas: { ...chaos(LADRILHO.lajota(4, false), c => tom(c.piso2, -0.3)), escada: cheiaEscada(null),
        cerca(o) { const c = o.est.c; o.chapa([[-0.97, 0], [0.97, 0], ...Array.from({ length: 11 }, (_, i) => [0.97 - i * 0.194, 0.62 + 0.13 * Math.pow(Math.abs(i - 5) / 5, 2)])], 0.27, c.parede, { base: c.parede2, bisel: 0.08 }); for (const x of [-1, 1]) o.cil(0.17, 0.19, 0.78, c.parede, { x, y: 0.39, base: c.parede2, lados: 16 }).bola(0.175, c.cerca2, { x, y: 0.79, sy: 0.6, lados: 14 }); },
        pilar(o) { const c = o.est.c; o.torno([[0, 0], [0.34, 0], [0.33, 0.14], [0.23, 0.42], [0.2, 1.3], [0.21, 1.85], [0.3, 2.06], [0.32, H - 0.01], [0, H - 0.01]], c.parede, { base: c.parede2 }); } } },

    { nome: 'Mármore', // 10
      c: { parede: '#f6f0ea', parede2: '#d0c4d6', empena: '#f6f0ea', veio: '#a698bd', rodape: '#d9cedd', viga: '#fffaf2', viga2: '#d6cad9', pedra: '#ebe3e6', pedra2: '#c6b9cc', pedra3: '#a497b0', piso: '#f4ede8', piso2: '#8f86ad', moldura: '#dcb45e', moldura2: '#fffaf2', beiral: '#fffaf2', beiral2: '#b8abc0', cerca: '#fffaf2', cerca2: '#dcb45e', cumeeira: '#dcb45e' },
      est: { alvenaria: true, curvo: 'marmore', pedras: false, arco: [0.49, 2], arcoPorta: [0.5, 2], colunas: 5, fiadas: 6, telha: telhaChata(ESCAMA, 0.94, 0.05, 0) },
      painel: reveste('marmore', c => tom(c.parede2, -0.1)),
      enfeiteParede(o) { const c = o.est.c, d = o.est.esp / 2 + 0.026; for (const s of [-1, 1]) for (const [a, b, w, h] of [[0, 0.42, 1.36, 0.035], [0, 1.78, 1.36, 0.035], [-0.68, 1.1, 0.035, 1.395], [0.68, 1.1, 0.035, 1.395]]) caixinha(o, w, h, 0.03, c.moldura, { x: a, y: b, z: s * d }); },
      formas: { ...chaos(LADRILHO.lajota(4, true, 0.04), c => c.pedra2), escada: cheiaEscada(null),
        pilar(o) { canelada(o, 0.17, H, o.est.c); },
        cerca(o) { const c = o.est.c; for (const x of [-1, 1]) { o.bloco(0.28, 0.9, 0.28, c.cerca, { x, y: 0.45, base: c.viga2, seg: 1 }); o.bola(0.13, c.cerca2, { x, y: 0.98, lados: 12 }); } o.bloco(1.9, 0.1, 0.24, c.cerca, { y: 0.8, seg: 1 }).bloco(1.9, 0.1, 0.24, c.cerca, { y: 0.06, seg: 1, base: c.viga2 }); for (let j = 0; j < 6; j++) o.torno([[0.05, 0], [0.09, 0.16], [0.095, 0.24], [0.04, 0.46], [0.07, 0.64]], c.cerca, { x: -0.7 + j * 0.28, y: 0.11, base: c.viga2, lados: 9 }); } } },

    { nome: 'Azulejo', // 11
      c: { parede: '#fdf5e8', parede2: '#d6d0e2', empena: '#fdf5e8', desenho: '#3b70c6', desenho2: '#f3bb4e', rejunte: '#cbc6da', rodape: '#2f58a5', viga: '#fdf5e8', viga2: '#c9c6de', pedra: '#dcd4e0', pedra2: '#a9a2c0', pedra3: '#8f88ab', piso: '#f6ead6', piso2: '#4c7ecb', moldura: '#f3bb4e', moldura2: '#fdf5e8', beiral: '#fdf5e8', beiral2: '#7d86b5', cerca: '#fdf5e8', cerca2: '#3b70c6' },
      est: { alvenaria: true, curvo: 'azulejo', pedras: false, arco: [0.49, 2.2], arcoPorta: [0.5, 2.2], colunas: 6, fiadas: 7, telha: telhaChata(ESCAMA, 0.95, 0.06, 0) },
      painel: reveste('azulejo', c => c.rejunte),
      formas: { ...chaos(LADRILHO.azulejo, c => c.rejunte, (R, q, c) => fiadaDe(R, q, null, [0, F - 0.07], 0.33, () => 0, (p, f, j) => R.pad(p, j % 2 ? c.desenho : c.parede, 0.02, 0.02))), escada: cheiaEscada('azulejo'), cerca: mureta(c => c.desenho), pilar: pilarRevestido('azulejo', 1 / 3 + 0.02, 'viga', 'desenho') } });

  // coluna clássica com caneluras (também usada pela peça "Coluna")
  function canelada(o, r, h, c) {
    const n = 32, g = new T.CylinderGeometry(r * 0.86, r, h - 0.44, n, 1, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (i % (n + 1) % 2) { p.setX(i, p.getX(i) * 0.88); p.setZ(i, p.getZ(i) * 0.88); }
    g.computeVertexNormals(); o.por(g, c.viga, { y: h / 2, base: c.viga2 });
    o.bloco(r * 3.1, 0.1, r * 3.1, c.viga, { y: 0.05, base: c.viga2, seg: 1 }).torno([[0, 0], [r * 1.42, 0], [r * 1.42, 0.07], [r * 1.05, 0.13], [0, 0.13]], c.viga, { y: 0.1 })
      .torno([[0, 0], [r * 0.9, 0], [r * 0.92, 0.03], [r * 1.35, 0.11], [0, 0.11]], c.viga, { y: h - 0.22 }).cil(r * 0.96, r * 0.96, 0.04, c.cerca2, { y: h - 0.25, lados: 18 }).bloco(r * 3, 0.11, r * 3, c.viga, { y: h - 0.06, seg: 1 });
  }

  // ---------- ligação com o motor: nada muda em motor.js ----------
  const deCor = Pecas.comAcabamento;
  Pecas.comAcabamento = (est, m, ...r) => {
    const e = deCor(est, m, ...r), a = A[m]; if (!a || !(a.est || a.painel || a.formas)) return e;
    const n = { ...e, ...a.est, painel: a.painel, formas: a.formas }; if (n.transparente) n.c = { ...n.c, beiral2: n.c[n.transparente] }; return n;
  };
  // toda chapa com a espessura e a cor da parede recebe o revestimento do material, inclusive em volta de porta e janela
  const chapa0 = Obra.prototype.chapa, por0 = Obra.prototype.por;
  Obra.prototype.chapa = function (p, e, cor, o = {}) {
    const a = this.est;
    if (o.luz && a.vidroClaro && cor === a.c.vidro) return chapa0.call(this, p, e, a.c.vidraca, { ...o, luz: false, vidro: true, base: undefined });
    if (a.painel && e === a.esp && !o.vidro && (cor === a.c.parede || cor === a.c.empena)) { a.painel(this, p, o.furo, cor, (esp, c, x) => chapa0.call(this, p, esp, c, { ...o, base: c === cor ? o.base : undefined, ...x })); return this; }
    return chapa0.call(this, p, e, cor, o);
  };
  Obra.prototype.por = function (g, cor, o = {}) { const a = this.est; return por0.call(this, g, cor, a.transparente && !o.luz && cor === a.c[a.transparente] ? { ...o, vidro: true } : o); };
  const ANTES = { ...FORMAS };
  for (const t of Object.keys(FORMAS)) FORMAS[t] = o => { const f = o.est.formas && o.est.formas[t]; (f || ANTES[t])(o); };

  Pecas.Relevo = Relevo; Pecas.REV = REV; Pecas.canelada = canelada; Pecas.tom = tom; Pecas.barra = barra; Pecas.colmo = colmo;
})();
