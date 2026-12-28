// Estrutura completa (triângulos, diagonais, cantos), acabamentos, móveis e jardim. Tudo desenhado para este jogo.
(function () {
  const T = THREE, { S, H, F, R, Obra, FORMAS, PECAS, CATEGORIAS, curva, PONTA, vao, postes, acabamentoParede } = Pecas;
  const G = Math.PI / 2;

  // desenha um pedaço girado/deslocado/esticado
  Obra.prototype.dentro = function (o, fn) {
    const a = this.partes.length, b = this.luzes.length, d = this.vidros.length, c = this.brilhos.length;
    fn(this);
    const m = new T.Matrix4().compose(new T.Vector3(o.x || 0, o.y || 0, o.z || 0), new T.Quaternion().setFromEuler(new T.Euler(0, o.ry || 0, 0)), new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
    for (const g of [...this.partes.slice(a), ...this.luzes.slice(b), ...this.vidros.slice(d)]) g.applyMatrix4(m);
    for (const q of this.brilhos.slice(c)) { const v = new T.Vector3(q[0], q[1], q[2]).applyMatrix4(m); q[0] = v.x; q[1] = v.y; q[2] = v.z; }
    return this;
  };

  // ---------- telhados de canto ----------
  function manta(o, f, a, b, cor) { // chapa fechada que segue a altura f(x, z)
    const N = 14, pos = [], tri = (...p) => p.forEach(q => pos.push(...q)), v = (i, j, d) => { const x = a + (b - a) * i / N, z = a + (b - a) * j / N; return [x, f(x, z) + d, z]; };
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) for (const [d, inv] of [[0.13, 0], [0.04, 1]]) {
        const p = v(i, j, d), q = v(i, j + 1, d), r = v(i + 1, j + 1, d), s = v(i + 1, j, d);
        inv ? tri(p, r, q, p, s, r) : tri(p, q, r, p, r, s);
      }
      for (const [p, q] of [[[i, N], [i + 1, N]], [[i + 1, 0], [i, 0]], [[N, i + 1], [N, i]], [[0, i], [0, i + 1]]]) {
        const A = v(...p, 0.04), B = v(...q, 0.04), C = v(...q, 0.13), D = v(...p, 0.13); tri(A, B, C, A, C, D);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    o.por(g, cor);
  }
  function agua(o, corrida, faixa, s0 = PONTA) { // fiadas de telha de uma água, cortadas na faixa [x0, x1]
    const e = o.est, nf = Math.max(3, Math.round(e.fiadas * corrida / 2)), passo = (1 - s0) / nf;
    for (let f = 0; f < nf; f++) {
      const s = s0 + (f + 0.5) * passo, z = 1 - corrida * s, [x0, x1] = faixa(z), larg = x1 - x0; if (larg < 0.12) continue;
      const ang = Math.atan2(curva(e, s + 0.02) - curva(e, s - 0.02), 0.04 * corrida), n = Math.max(1, Math.round(larg * e.colunas / 2)), w = larg / n;
      for (let k = 0; k < n; k++) e.telha(o, w, passo * corrida / Math.cos(ang) * 1.28, e.c.telhas[(f * 2 + k * 3) % e.c.telhas.length], { x: x0 + (k + 0.5) * w, y: curva(e, s) + 0.17, z, rx: ang - 0.09 }, f);
    }
  }
  function tubo(o, pts, r, cor) { o.por(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 12, r, 10, false), cor); }
  FORMAS.canto = o => {
    const e = o.est, f = s => curva(e, s);
    manta(o, (x, z) => f(Math.min((1 - x) / 2, (1 - z) / 2)), -1, 1.4, e.c.beiral2);
    const n = o.partes.length; agua(o, 2, z => [-1, z]); o.dentro({ ry: G }, () => agua(o, 2, z => [-z, 1]));
    if (!e.transparente) Pecas.apara(o, n, (x, z) => f(Math.min((1 - x) / 2, (1 - z) / 2)), -1, 1.4);
    tubo(o, [-0.2, 0, 0.25, 0.5, 0.75, 1].map(s => [1 - 2 * s, f(s) + 0.2, 1 - 2 * s]), 0.15, e.c.cumeeira);
    o.bola(0.2, e.c.cumeeira, { x: -1, y: R + 0.2, z: -1, lados: 12 });
  };
  FORMAS.vale = o => {
    const e = o.est, f = s => curva(e, s);
    manta(o, (x, z) => f(Math.max((1 - x) / 2, (1 - z) / 2)), -1, 1, e.c.beiral2);
    const n = o.partes.length; agua(o, 2, z => [z, 1], 0); o.dentro({ ry: G }, () => agua(o, 2, z => [-1, -z], 0));
    if (!e.transparente) Pecas.apara(o, n, (x, z) => f(Math.max((1 - x) / 2, (1 - z) / 2)), -1, 1);
    o.cil(0.17, 0.17, 2, e.c.cumeeira, { y: R + 0.2, z: -1, rz: G, lados: 14 }).cil(0.17, 0.17, 2, e.c.cumeeira, { y: R + 0.2, x: -1, rx: G, lados: 14 }).bola(0.19, e.c.cumeeira, { x: -1, y: R + 0.2, z: -1, lados: 12 });
  };
  FORMAS.piramide = o => {
    const e = o.est, f = s => curva(e, s);
    manta(o, (x, z) => f(1 - Math.max(Math.abs(x), Math.abs(z))), -1.2, 1.2, e.c.beiral2);
    const n = o.partes.length; for (let g = 0; g < 4; g++) o.dentro({ ry: g * G }, () => { const n0 = o.partes.length; agua(o, 1, z => [-z, z]); if (!e.transparente) for (const { attributes: { position: p } } of o.partes.slice(n0)) for (let i = 0; i < p.count; i++) p.setZ(i, Math.max(p.getZ(i), Math.abs(p.getX(i)))); }); // a telha para na quina: a ponta furava o forro da água vizinha
    if (!e.transparente) Pecas.apara(o, n, (x, z) => f(1 - Math.max(Math.abs(x), Math.abs(z))), -1.2, 1.2);
    for (let g = 0; g < 4; g++) o.dentro({ ry: g * G }, () => { tubo(o, [-0.2, 0, 0.33, 0.66, 1].map(s => [1 - s, f(s) + 0.18, 1 - s]), 0.11, e.c.cumeeira); });
    o.bola(0.2, e.c.cumeeira, { y: R + 0.25, lados: 14 }).bola(0.12, e.c.metal, { y: R + 0.5, lados: 12 });
  };

  // ---------- triângulos e diagonais: o ângulo reto fica no canto (-x, -z) ----------
  const deitar = (o, tam, e, cor, y, base) => o.dentro({ y }, () => { const n = o.partes.length; o.chapa([[-tam, -tam], [tam, -tam], [-tam, tam]], e, cor, { base }); o.partes[n].applyMatrix4(new T.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1)); });
  function tabuasTri(o, y, h) {
    const e = o.est, n = e.tabuas, w = 2 / n;
    for (let j = 0; j < n; j++) {
      const x0 = -1 + j * w + e.fresta / 2, x1 = x0 + w - e.fresta;
      o.dentro({ y }, () => { const q = o.partes.length; o.chapa([[x0, -0.98], [x1, -0.98], [x1, -x1], [x0, -x0]], h, j % 2 ? e.c.piso : e.c.piso2, { bisel: 0.02 }); o.partes[q].applyMatrix4(new T.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1)); });
    }
  }
  FORMAS.fundtri = o => {
    const c = o.est.c;
    deitar(o, 1.1, F - 0.1, c.pedra2, (F - 0.1) / 2, c.pedra3);
    for (let l = 2; l < 4; l++) for (let j = 0; j < 4; j++) { const a = l * G, u = -0.84 + j * 0.56; o.bloco(0.52, 0.3, 0.2, j % 3 ? c.pedra : c.pedra2, { x: Math.sin(a) * 1.13 + Math.cos(a) * u, z: Math.cos(a) * 1.13 - Math.sin(a) * u, y: 0.16, ry: a, r: 0.09, base: c.pedra3 }); }
    for (let j = 0; j < 5; j++) { const u = (-1.04 + j * 0.52) * 0.707; o.bloco(0.48, 0.3, 0.2, j % 2 ? c.pedra : c.pedra2, { x: u + 0.02, z: -u + 0.02, y: 0.16, ry: G / 2, r: 0.09, base: c.pedra3 }); }
    tabuasTri(o, F - 0.07, 0.14);
  };
  FORMAS.pisotri = o => { deitar(o, 1.04, 0.14, o.est.c.viga2, -0.08); tabuasTri(o, 0, 0.12); };
  FORMAS.paredediag = o => o.dentro({ ry: G / 2, sx: Math.SQRT2 }, () => FORMAS.parede(o));
  FORMAS.cercadiag = o => o.dentro({ ry: G / 2, sx: Math.SQRT2 }, () => FORMAS.cerca(o));
  const viga = (o, x0, y0, x1, y1) => o.bloco(Math.hypot(x1 - x0, y1 - y0), 0.16, o.est.esp + 0.1, o.est.c.viga, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, rz: Math.atan2(y1 - y0, x1 - x0) });
  FORMAS.rampa = o => {
    const e = o.est, c = e.c;
    o.chapa([[-0.95, 0], [0.97, 0], [0.97, H]], e.esp, c.parede, { base: c.parede2 }); viga(o, -0.95, 0.06, 0.97, H - 0.06);
    o.bloco(1.9, 0.14, e.esp + 0.08, c.viga2, { y: 0.09 }).bloco(e.poste, H, e.poste, c.viga, { x: 1, y: H / 2, base: c.viga2 });
  };
  FORMAS.rampainv = o => {
    const e = o.est, c = e.c;
    o.chapa([[0.97, 0], [0.97, H], [-0.95, H]], e.esp, c.parede, { base: c.parede2 }); viga(o, 0.97, 0.06, -0.95, H - 0.06);
    o.bloco(1.9, 0.16, e.esp + 0.08, c.viga, { y: H - 0.1 }).bloco(e.poste, H, e.poste, c.viga, { x: 1, y: H / 2, base: c.viga2 });
  };
  FORMAS.portao = o => {
    const e = o.est, c = e.c, d = vao(1.52, 1.94, 0.5, e.arcoPorta[1]), f = vao(1.72, 2.02, 0.56, e.arcoPorta[1]);
    o.chapa([[-0.97, 0], ...d, [0.97, 0], [0.97, H], [-0.97, H]], e.esp, c.parede, { base: c.parede2 });
    o.chapa([...f, ...d.map(([x, y]) => [x * 0.98, y - 0.02]).reverse()], e.esp + 0.16, c.moldura, { bisel: 0.03 });
    postes(o, H); o.bloco(1.9, 0.16, e.esp + 0.08, c.viga, { y: H - 0.06 });
  };
  FORMAS.cantoescada = o => {
    const c = o.est.c, n = 8, d = 2 / n;
    for (let j = 0; j < n; j++) {
      const y = (j + 1) * H / n - 0.05, fim = 1 - (j + 0.5) * d, comp = fim + 1 + d / 2, cor = j % 2 ? c.piso : c.piso2;
      o.bloco(comp, 0.13, 0.33, cor, { x: -1 + comp / 2, y, z: fim, r: 0.05 });
      if (comp > 0.4) o.bloco(0.33, 0.13, comp - 0.3, cor, { x: fim, y, z: -1 + (comp - 0.3) / 2, r: 0.05 });
      o.bloco(0.12, y, 0.12, c.viga2, { x: fim, y: y / 2, z: fim, r: 0.03 });
    }
  };

  // ---------- calçada: a reta segue o eixo z; a curva liga o fundo (-z) com a esquerda (-x) ----------
  FORMAS.calcada = o => { const c = o.est.c; o.bloco(1.5, 0.07, 2, c.pedra3, { y: 0.02, r: 0.03 }); for (let l = 0; l < 4; l++) for (let j = 0; j < 2; j++) { const w = (l + j) % 2 ? 0.82 : 0.54, x = j ? 0.72 - w / 2 : -0.72 + w / 2; o.bloco(w, 0.12, 0.45, (l * 2 + j) % 3 ? c.pedra : c.pedra2, { x, y: 0.06, z: -0.75 + l * 0.5, r: 0.05 }); } };
  FORMAS.calcadacurva = o => {
    const c = o.est.c, arco = (r, n, a0 = 0, a1 = G) => Array.from({ length: n + 1 }, (_, j) => { const a = a0 + (a1 - a0) * j / n; return [-1 + Math.cos(a) * r, 1 - Math.sin(a) * r]; });
    const deita = (pts, h, y, cor) => o.dentro({ y }, () => { const n = o.partes.length; o.chapa(pts, h, cor, { bisel: 0.03 }); o.partes[n].applyMatrix4(new T.Matrix4().makeRotationX(-G)); }); // (x, y) vira (x, -z)
    deita([...arco(1.75, 12), ...arco(0.25, 8).reverse()], 0.07, 0.02, c.pedra3);
    for (let j = 0; j < 4; j++) { const a = j * G / 4 + 0.02, b = (j + 1) * G / 4 - 0.02, m = j % 2 ? 0.86 : 1.14; deita([...arco(1.72, 4, a, b), ...arco(m + 0.03, 4, a, b).reverse()], 0.12, 0.06, j % 3 ? c.pedra : c.pedra2); deita([...arco(m - 0.03, 4, a, b), ...arco(0.28, 3, a, b).reverse()], 0.12, 0.06, j % 2 ? c.pedra2 : c.pedra); }
  };
  FORMAS.patio = o => { const c = o.est.c; o.bloco(2, 0.07, 2, c.pedra3, { y: 0.02, r: 0.03 }); for (let l = 0; l < 4; l++) for (let j = 0; j < 3; j++) o.bloco(0.6, 0.12, 0.45, (l * 2 + j) % 3 ? c.pedra : c.pedra2, { x: -0.65 + j * 0.65, y: 0.06, z: -0.75 + l * 0.5, r: 0.05 }); };

  // ---------- acabamentos ----------
  Pecas.ACABAMENTOS = [
    { nome: 'Madeira' },
    { nome: 'Pedra', c: { parede: '#b3aac6', parede2: '#857da0', empena: '#b3aac6', rodape: '#5f597a', viga: '#8b84a6', viga2: '#5f597a', piso: '#a9a1bd', piso2: '#978fae', moldura: '#645d80', moldura2: '#756e92', porta: '#a8674a', porta2: '#7a4535', telhas: ['#5d6796', '#6b76a6', '#525b87', '#7a84b3'], cumeeira: '#434b75', beiral: '#756e92', beiral2: '#4b4565', cerca: '#978fae', cerca2: '#c9c1da' },
      enfeiteParede(o) { const c = o.est.c; for (let l = 0; l < 5; l++) for (let j = 0; j < 4; j++) { const w = 0.44, x = -0.68 + j * 0.46 + (l % 2 ? 0.1 : -0.08); if (Math.abs(x) < 0.78) o.bloco(w - 0.05, 0.32, o.est.esp + 0.07, (l * 3 + j) % 3 ? c.parede : c.viga, { x, y: 0.36 + l * 0.37, r: 0.05, base: c.parede2 }); } } },
    { nome: 'Oriental', c: { parede: '#fff1dc', parede2: '#e6bfa4', empena: '#fff1dc', rodape: '#4a2f3a', viga: '#5a3540', viga2: '#3a2530', piso: '#d3b27a', piso2: '#c4a36d', moldura: '#4a2f3a', moldura2: '#5a3540', porta: '#e8c99a', porta2: '#7a4a40', telhas: ['#454a72', '#50567f', '#3c4166', '#5b618c'], cumeeira: '#2f3355', beiral: '#c2403a', beiral2: '#7a2b34', cerca: '#c2403a', cerca2: '#3a2530' },
      enfeiteParede(o) { const c = o.est.c, d = o.est.esp + 0.04; for (const x of [-0.45, 0, 0.45]) o.bloco(0.05, 1.9, d, c.viga, { x, y: 1.1, r: 0.015 }); for (const y of [0.6, 1.1, 1.6]) o.bloco(1.8, 0.05, d, c.viga, { y, r: 0.015 }); } },
    { nome: 'Ferro', c: { parede: '#8fa3b8', parede2: '#5f6f8c', empena: '#8fa3b8', rodape: '#3f4a66', viga: '#56657f', viga2: '#3c4761', pedra: '#7b88a0', pedra2: '#5d6a85', pedra3: '#46516b', piso: '#7f90a6', piso2: '#71829a', moldura: '#46536e', moldura2: '#56657f', porta: '#d98a45', porta2: '#9a5a35', telhas: ['#a8553f', '#b5614a', '#964a3a', '#c06f55'], cumeeira: '#7c3b33', beiral: '#46536e', beiral2: '#323c55', cerca: '#7f90a6', cerca2: '#d98a45' },
      enfeiteParede(o) { const c = o.est.c, d = o.est.esp + 0.05; o.bloco(0.1, 1.9, d, c.viga, { y: 1.1, r: 0.02 }).bloco(1.8, 0.1, d, c.viga, { y: 1.1, r: 0.02 }); for (const z of [-1, 1]) for (const x of [-0.78, -0.14, 0.14, 0.78]) for (const y of [0.32, 0.95, 1.25, 1.88]) o.bola(0.035, c.cerca2, { x, y, z: z * (d / 2), lados: 6 }); } },
  ];
  Pecas.comAcabamento = (est, m) => { const a = Pecas.ACABAMENTOS[m]; return a && a.c ? { ...est, c: { ...est.c, ...a.c }, enfeiteParede: a.enfeiteParede } : est; };

  // ---------- móveis ----------
  const pes = (o, x, z, h, cor, w = 0.1) => { for (const a of [-x, x]) for (const b of [-z, z]) o.bloco(w, h, w, cor, { x: a, y: h / 2, z: b, r: 0.03 }); };
  const chama = (o, x, y, z, t) => { o.torno([[0, 0], [0.12 * t, 0.08 * t], [0.13 * t, 0.2 * t], [0.05 * t, 0.42 * t], [0, 0.55 * t]], '#ffd36b', { x, y, z, base: '#ff8a3c', luz: true, lados: 10 }); const tam = Math.min(2.4 * t, 2); o.brilhos.push([x, Math.max(y + 0.2 * t, tam * 0.42), z, tam]); };
  const caixa = (o, w, h, d, cor, base, p = {}) => o.bloco(w, h, d, cor, { y: h / 2, base, ...p });
  const M = {
    sofa(o) { const c = o.est.c; o.bloco(1.8, 0.3, 0.8, c.tecido, { y: 0.32, r: 0.1 }).bloco(1.8, 0.62, 0.24, c.tecido, { y: 0.68, z: -0.34, r: 0.11 }); for (const x of [-0.84, 0.84]) o.bloco(0.24, 0.5, 0.86, c.tecido, { x, y: 0.45, r: 0.11 }); for (const x of [-0.36, 0.36]) o.bloco(0.68, 0.16, 0.58, c.flor, { x, y: 0.52, z: 0.08, r: 0.07 }); pes(o, 0.78, 0.3, 0.18, c.movel2); },
    poltrona(o) { const c = o.est.c; o.bloco(0.95, 0.3, 0.8, c.tecido2, { y: 0.32, r: 0.1 }).bloco(0.95, 0.8, 0.24, c.tecido2, { y: 0.72, z: -0.34, r: 0.11 }).bloco(0.6, 0.15, 0.56, c.lencol, { y: 0.52, z: 0.08, r: 0.07 }); for (const x of [-0.46, 0.46]) o.bloco(0.22, 0.48, 0.84, c.tecido2, { x, y: 0.44, r: 0.1 }); pes(o, 0.38, 0.3, 0.18, c.movel2); },
    cadeira(o) { const c = o.est.c; pes(o, 0.27, 0.25, 0.46, c.movel2, 0.08); o.bloco(0.68, 0.1, 0.64, c.movel, { y: 0.5, r: 0.04 }); for (const x of [-0.27, 0.27]) o.bloco(0.08, 0.62, 0.08, c.movel2, { x, y: 0.84, z: -0.27, r: 0.03 }); for (const y of [0.8, 1.04]) o.bloco(0.56, 0.13, 0.06, c.movel, { y, z: -0.27, r: 0.03 }); },
    mesona(o) { const c = o.est.c; pes(o, 0.75, 0.4, 0.68, c.movel2, 0.13); for (let j = 0; j < 4; j++) o.bloco(1.8, 0.1, 0.27, j % 2 ? c.movel : c.piso, { y: 0.72, z: -0.42 + j * 0.28, r: 0.03 }); o.cil(0.17, 0.12, 0.08, c.lencol, { x: -0.35, y: 0.81 }).bola(0.08, c.flor, { x: -0.38, y: 0.87, lados: 10 }).bola(0.08, c.flor2, { x: -0.3, y: 0.88, z: 0.05, lados: 10 }).cil(0.06, 0.05, 0.16, c.tecido2, { x: 0.4, y: 0.85, z: 0.1, lados: 12 }); },
    lareira(o) { const c = o.est.c; for (const x of [-0.62, 0.62]) o.bloco(0.36, 1.1, 0.6, c.pedra, { x, y: 0.55, z: -0.6, base: c.pedra2, r: 0.07 }); o.bloco(1.6, 0.32, 0.6, c.pedra2, { y: 1.16, z: -0.6, r: 0.07 }).bloco(1.75, 0.12, 0.72, c.movel, { y: 1.36, z: -0.56 }).bloco(1.0, 0.7, 0.6, c.pedra2, { y: 1.75, z: -0.62, base: c.pedra }).bloco(1.0, 1.05, 0.1, c.pedra3, { y: 0.52, z: -0.84, r: 0.02 }).bloco(1.6, 0.1, 0.8, c.pedra3, { y: 0.05, z: -0.5 }); for (const a of [-0.3, 0.3]) o.cil(0.07, 0.07, 0.6, c.movel2, { y: 0.17, z: -0.55, rz: G, ry: a, lados: 8 }); chama(o, 0, 0.2, -0.55, 1); o.cil(0.05, 0.06, 0.16, c.lencol, { x: 0.5, y: 1.5, z: -0.5, lados: 10 }); },
    piano(o) { const c = o.est.c; caixa(o, 1.5, 1.05, 0.45, c.movel2, c.viga2, { z: -0.55, y: 0.55 }); o.bloco(1.5, 0.12, 0.4, c.movel2, { y: 0.66, z: -0.2 }).bloco(1.36, 0.05, 0.24, '#fff6e6', { y: 0.74, z: -0.14, r: 0.02 }); for (let j = 0; j < 9; j++) o.bloco(0.06, 0.05, 0.14, '#3a2a45', { x: -0.6 + j * 0.15, y: 0.78, z: -0.19, r: 0.01 }); for (const x of [-0.66, 0.66]) o.bloco(0.1, 0.62, 0.1, c.viga2, { x, y: 0.31, z: -0.06 }); o.cil(0.24, 0.24, 0.12, c.tecido, { y: 0.46, z: 0.45 }).cil(0.05, 0.14, 0.4, c.movel2, { y: 0.2, z: 0.45 }); },
    relogio(o) { const c = o.est.c; o.bloco(0.6, 0.25, 0.42, c.movel2, { y: 0.13, z: -0.6 }).bloco(0.44, 1.1, 0.32, c.movel, { y: 0.8, z: -0.6, base: c.movel2 }).bloco(0.62, 0.6, 0.42, c.movel, { y: 1.55, z: -0.6 }).cil(0.22, 0.22, 0.05, c.lencol, { y: 1.55, z: -0.38, rx: G }).bloco(0.03, 0.15, 0.03, '#3a2a45', { y: 1.61, z: -0.34, r: 0.01 }).bloco(0.11, 0.03, 0.03, '#3a2a45', { x: 0.05, y: 1.55, z: -0.34, r: 0.01 }).cil(0.1, 0.1, 0.04, c.metal, { y: 0.6, z: -0.42, rx: G }).bloco(0.03, 0.5, 0.03, c.metal, { y: 0.85, z: -0.43, r: 0.01 }); },
    tapeteg(o) { const c = o.est.c; o.bloco(1.8, 0.05, 1.3, c.tecido, { y: 0.03, r: 0.02 }).bloco(1.56, 0.05, 1.06, c.flor2, { y: 0.042, r: 0.02 }).bloco(1.4, 0.05, 0.9, c.tecido, { y: 0.054, r: 0.02 }).cil(0.3, 0.3, 0.05, c.flor2, { y: 0.066, lados: 4 }); },
    beliche(o) { const c = o.est.c; pes(o, 0.52, 0.78, 1.85, c.movel2, 0.13); for (const y of [0.3, 1.2]) o.bloco(1.1, 0.16, 1.62, c.movel, { y }).bloco(1.0, 0.16, 1.5, c.lencol, { y: y + 0.13, r: 0.07 }).bloco(1.05, 0.15, 0.95, y < 1 ? c.tecido2 : c.tecido, { y: y + 0.18, z: 0.26, r: 0.07 }).bloco(0.62, 0.14, 0.3, c.lencol, { y: y + 0.26, z: -0.52, r: 0.06 }); for (let j = 0; j < 4; j++) o.bloco(0.06, 0.07, 0.44, c.piso, { x: 0.62, y: 0.35 + j * 0.3, z: 0.5, r: 0.03 }); },
    armario(o) { const c = o.est.c; o.bloco(1.3, 1.75, 0.6, c.movel, { y: 0.95, z: -0.6, base: c.movel2 }).bloco(1.44, 0.12, 0.7, c.movel2, { y: 1.86, z: -0.58 }).bloco(1.4, 0.12, 0.68, c.movel2, { y: 0.08, z: -0.58 }); for (const x of [-0.31, 0.31]) o.bloco(0.56, 1.5, 0.05, c.piso, { x, y: 0.96, z: -0.29, r: 0.02 }).bola(0.05, c.metal, { x: x * 0.25, y: 0.95, z: -0.24, lados: 8 }); },
    bau(o) { const c = o.est.c; o.bloco(1.05, 0.46, 0.62, c.movel, { y: 0.25, base: c.movel2 }).cil(0.31, 0.31, 1.05, c.movel, { y: 0.46, rz: G, lados: 20 }); for (const x of [-0.38, 0.38]) o.cil(0.33, 0.33, 0.1, c.metal, { x, y: 0.46, rz: G, lados: 20 }).bloco(0.1, 0.46, 0.66, c.metal, { x, y: 0.25, r: 0.02 }); o.bloco(0.18, 0.2, 0.08, c.metal, { y: 0.46, z: 0.33, r: 0.03 }); },
    espelho(o) { const c = o.est.c, r = (a, b) => Array.from({ length: 28 }, (_, i) => [Math.cos(i / 14 * Math.PI) * a, 1 + Math.sin(i / 14 * Math.PI) * b]); o.chapa(r(0.44, 0.82), 0.1, c.metal, { z: -0.3 }).chapa(r(0.36, 0.73), 0.12, '#bfe6ee', { z: -0.28, base: '#8fb8dd' }); for (const x of [-0.4, 0.4]) o.bloco(0.08, 0.5, 0.5, c.movel2, { x, y: 0.25, z: -0.3 }); },
    banheira(o) { const c = o.est.c; o.dentro({ sx: 1.45 }, () => o.torno([[0, 0.14], [0.34, 0.14], [0.52, 0.34], [0.58, 0.66], [0.62, 0.68], [0.62, 0.74], [0.52, 0.74], [0.5, 0.6], [0, 0.58]], '#fff3e6', { base: '#dcc7dc', lados: 30 }).cil(0.5, 0.5, 0.05, '#8fd6e0', { y: 0.62, lados: 30 })); for (let j = 0; j < 6; j++) o.bola(0.1 + 0.03 * (j % 3), '#ffffff', { x: -0.4 + (j * 0.17), y: 0.67, z: 0.12 * Math.sin(j * 2), lados: 10 }); for (const x of [-0.5, 0.5]) for (const z of [-0.25, 0.25]) o.bola(0.1, c.metal, { x, y: 0.1, z, lados: 8 }); o.cil(0.04, 0.04, 0.3, c.metal, { x: 0.8, y: 0.86, lados: 8 }).cil(0.035, 0.035, 0.2, c.metal, { x: 0.71, y: 1.0, rz: G, lados: 8 }); },
    privada(o) { const c = o.est.c; o.cil(0.2, 0.26, 0.36, '#fff3e6', { y: 0.18, base: '#dcc7dc' }).cil(0.32, 0.24, 0.16, '#fff3e6', { y: 0.42, z: 0.06 }).cil(0.33, 0.33, 0.06, c.movel, { y: 0.52, z: 0.06 }).bloco(0.6, 0.52, 0.24, '#fff3e6', { y: 0.72, z: -0.36, r: 0.06 }).bola(0.05, c.metal, { x: 0.2, y: 1.0, z: -0.36, lados: 8 }); },
    fogao(o) { const c = o.est.c; caixa(o, 1.1, 0.95, 0.8, '#6d6388', '#4a4268', { z: -0.45 }); o.bloco(1.16, 0.08, 0.86, '#3d3558', { y: 0.98, z: -0.45, r: 0.03 }).bloco(0.72, 0.42, 0.06, '#ffb35c', { y: 0.45, z: -0.03, luz: true, r: 0.05 }); for (let j = 0; j < 3; j++) o.bloco(0.05, 0.46, 0.08, '#3d3558', { x: -0.2 + j * 0.2, y: 0.45, z: -0.02, r: 0.02 }); o.cil(0.1, 0.1, 1.2, '#4a4268', { x: 0.35, y: 1.6, z: -0.7, lados: 14 }).cil(0.24, 0.2, 0.26, c.tecido, { x: -0.25, y: 1.15, z: -0.42 }).cil(0.25, 0.25, 0.04, c.metal, { x: -0.25, y: 1.3, z: -0.42 }).bola(0.05, c.metal, { x: -0.25, y: 1.35, z: -0.42, lados: 8 }); o.brilhos.push([0, 0.45, 0.1, 1.5]); },
    pia(o) { const c = o.est.c; caixa(o, 1.4, 0.82, 0.75, c.movel, c.movel2, { z: -0.5 }); o.bloco(1.48, 0.1, 0.82, c.pedra, { y: 0.87, z: -0.5, r: 0.03 }).bloco(0.7, 0.05, 0.46, '#8fd6e0', { y: 0.91, z: -0.42, r: 0.02 }).cil(0.04, 0.04, 0.4, c.metal, { y: 1.1, z: -0.78, lados: 8 }).cil(0.035, 0.035, 0.26, c.metal, { y: 1.28, z: -0.67, rx: G, lados: 8 }); for (const x of [-0.34, 0.34]) o.bloco(0.6, 0.6, 0.05, c.piso, { x, y: 0.42, z: -0.12, r: 0.02 }).bola(0.045, c.metal, { x: x * 0.35, y: 0.5, z: -0.07, lados: 8 }); },
    geladeira(o) { const c = o.est.c; o.bloco(0.92, 1.75, 0.8, c.porta, { y: 0.93, z: -0.45, base: c.porta2, r: 0.13 }).bloco(0.94, 0.04, 0.82, c.porta2, { y: 1.25, z: -0.45, r: 0.02 }); for (const y of [0.95, 1.45]) o.bloco(0.06, 0.26, 0.08, c.metal, { x: 0.32, y, z: -0.02, r: 0.03 }); o.bloco(0.2, 0.2, 0.02, c.flor2, { x: -0.15, y: 1.5, z: -0.04, r: 0.01 }); },
    balcao(o) { const c = o.est.c; caixa(o, 1.9, 0.86, 0.7, c.movel, c.movel2, { z: -0.4 }); o.bloco(2.0, 0.1, 0.84, c.piso, { y: 0.91, z: -0.4, r: 0.03 }); for (const x of [-0.6, 0, 0.6]) o.bloco(0.5, 0.56, 0.05, c.piso2, { x, y: 0.45, z: -0.04, r: 0.02 }); o.cil(0.14, 0.12, 0.22, c.tecido2, { x: 0.55, y: 1.06, z: -0.4 }); },
    barril(o) { const c = o.est.c; o.torno([[0, 0], [0.32, 0], [0.42, 0.45], [0.42, 0.55], [0.32, 1], [0, 1]], c.movel, { base: c.movel2 }); for (const y of [0.2, 0.8]) o.cil(0.39, 0.39, 0.08, c.metal, { y }); o.cil(0.28, 0.28, 0.04, c.piso, { y: 1.0 }); },
    caixote(o) { const c = o.est.c; caixa(o, 0.86, 0.82, 0.86, c.piso, c.piso2); for (const y of [0.09, 0.75]) o.bloco(0.94, 0.13, 0.94, c.movel2, { y, r: 0.03 }); for (const x of [-0.41, 0.41]) for (const z of [-0.41, 0.41]) o.bloco(0.13, 0.8, 0.13, c.movel2, { x, y: 0.42, z, r: 0.03 }); },
    bancada(o) { const c = o.est.c; pes(o, 0.72, 0.36, 0.8, c.movel2, 0.15); o.bloco(1.8, 0.14, 0.95, c.movel, { y: 0.84 }).bloco(1.5, 0.08, 0.7, c.piso, { y: 0.25 }).bloco(0.3, 0.16, 0.16, '#6d6388', { x: 0.45, y: 1.0, r: 0.03 }).cil(0.035, 0.035, 0.5, c.piso2, { x: 0.2, y: 0.98, rz: G, lados: 8 }).bloco(0.7, 0.06, 0.2, c.piso2, { x: -0.4, y: 0.94, z: 0.15, ry: 0.4, r: 0.02 }); for (let j = 0; j < 3; j++) o.cil(0.08, 0.08, 0.6, c.piso2, { x: -0.3 + j * 0.2, y: 0.36, rx: G, lados: 10 }); },
    fornalha(o) { const c = o.est.c; o.torno([[0, 0], [0.72, 0], [0.75, 0.5], [0.55, 1.1], [0.3, 1.4], [0.28, 1.9], [0, 1.9]], c.pedra, { base: c.pedra3 }).chapa(vao(0.62, 0.55, 0.28, 2), 0.3, '#ff9d3c', { z: 0.6, y: 0.14, luz: true, base: '#ffd98a' }).chapa([...vao(0.86, 0.7, 0.38, 2), ...vao(0.62, 0.56, 0.28, 2).reverse()], 0.36, c.pedra2, { z: 0.6, y: 0.12 }).cil(0.36, 0.32, 0.14, c.pedra2, { y: 1.9 }); o.brilhos.push([0, 0.4, 0.8, 2]); },
    // luz
    vela(o) { const c = o.est.c; o.cil(0.26, 0.3, 0.06, c.metal, { y: 0.03 }).cil(0.035, 0.05, 0.95, c.metal, { y: 0.5, lados: 10 }).bloco(0.7, 0.06, 0.06, c.metal, { y: 0.92, r: 0.025 }); for (const [x, h] of [[-0.32, 0], [0, 0.12], [0.32, 0]]) { o.cil(0.055, 0.055, 0.24, c.lencol, { x, y: 1.05 + h, lados: 10 }); chama(o, x, 1.18 + h, 0, 0.35); } },
    fogueira(o) { const c = o.est.c; for (let j = 0; j < 9; j++) o.bola(0.15, j % 2 ? c.pedra : c.pedra2, { x: Math.cos(j * 0.7) * 0.58, z: Math.sin(j * 0.7) * 0.58, y: 0.08, sy: 0.75, lados: 10 }); for (let j = 0; j < 4; j++) o.cil(0.07, 0.08, 0.85, c.movel2, { y: 0.18, rz: 1.25, ry: j * 0.79, ordem: 'YXZ', lados: 8 }); chama(o, 0, 0.14, 0, 1.5); chama(o, 0.15, 0.12, 0.12, 0.8); },
    tocha(o) { const c = o.est.c; o.cil(0.2, 0.26, 0.12, c.pedra2, { y: 0.06 }).cil(0.06, 0.05, 1.3, c.movel2, { y: 0.7, lados: 10 }).cil(0.17, 0.09, 0.24, c.metal, { y: 1.4, lados: 12 }); chama(o, 0, 1.48, 0, 0.9); },
    postinho(o) { const c = o.est.c; o.cil(0.2, 0.28, 0.16, c.pedra2, { y: 0.08 }).cil(0.05, 0.07, 1.9, c.viga2, { y: 1.0 }).bloco(0.32, 0.4, 0.32, c.lampada, { y: 2.1, luz: true, r: 0.09 }).torno([[0, 0.24], [0.08, 0.18], [0.32, 0], [0, 0]], c.cumeeira, { y: 2.31, vinco: 0.7 }); o.brilhos.push([0, 2.1, 0, 2.6]); },
    lanternap(o) { const c = o.est.c; o.cil(0.42, 0.48, 0.16, c.pedra2, { y: 0.08, lados: 6 }).cil(0.16, 0.2, 0.6, c.pedra, { y: 0.45, lados: 10 }).cil(0.4, 0.3, 0.14, c.pedra2, { y: 0.8, lados: 6 }).bloco(0.36, 0.34, 0.36, c.lampada, { y: 1.03, luz: true, r: 0.05 }); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) o.bloco(0.09, 0.36, 0.09, c.pedra2, { x, z, y: 1.03, r: 0.02 }); o.torno([[0, 0.34], [0.1, 0.28], [0.3, 0.12], [0.58, 0.04], [0.56, 0], [0, 0]], c.pedra, { y: 1.2, vinco: 0.6, lados: 6 }).bola(0.09, c.pedra2, { y: 1.57, lados: 10 }); o.brilhos.push([0, 1.03, 0, 2]); },
    varal(o) { const c = o.est.c; for (const x of [-0.92, 0.92]) o.cil(0.05, 0.07, 1.8, c.viga2, { x, y: 0.9, lados: 10 }); const y = x => 1.42 + 0.36 * x * x; tubo(o, [-0.92, -0.45, 0, 0.45, 0.92].map(x => [x, y(x), 0]), 0.02, c.viga2); for (let j = 0; j < 6; j++) { const x = -0.7 + j * 0.28; o.bola(0.08, [c.lampada, '#ff9f8a', '#9be3d0'][j % 3], { x, y: y(x) - 0.1, luz: true, lados: 10 }); o.brilhos.push([x, y(x) - 0.1, 0, 0.8]); } },
    // jardim
    arvore(o) { // tronco que se divide e copa em cachos de folha
      const G2 = Math.PI * 2, v = (a, l, y) => [Math.cos(a) * l, y, Math.sin(a) * l], tom = [[], [], []]; o.torno([[0.24, 0], [0.13, 0.3], [0.11, 0.9], [0.1, 1.1], [0, 1.12]], '#8d5747', { lados: 9, base: '#5f3a3f' });
      for (let j = 0; j < 5; j++) { const a = j * G2 / 5 + 0.5, p = v(a, 0.05, 0.95), q = v(a, 0.6, 1.65 + (j % 2) * 0.25), d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), g = new THREE.CylinderGeometry(0.025, 0.07, d.length(), 5, 1, true); g.translate(0, d.length() / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); o.por(g, '#8d5747', { x: p[0], y: p[1], z: p[2], base: '#5f3a3f' }); }
      for (let j = 0; j < 12; j++) { const u = 1 - (j + 0.4) / 12 * 1.3, q = Math.sqrt(1 - u * u), a = j * 2.39996 + 0.7, r = 0.36 + (j % 3) * 0.04, c = [Math.cos(a) * q * 0.66, 1.92 + u * 0.6, Math.sin(a) * q * 0.66], g = new THREE.IcosahedronGeometry(r * 0.9, 0), n = g.attributes.normal, b = g.attributes.position; for (let i = 0; i < b.count; i++) n.setXYZ(i, b.getX(i), b.getY(i), b.getZ(i)); g.normalizeNormals(); o.por(g, '#d97a62', { x: c[0], y: c[1], z: c[2], sy: 0.8, base: '#a34f6a' }); Pecas.florada(c, r, 24, j + 70, tom, 5, 0.8, 0.25); }
      tom.forEach((t, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap(q => q[0]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.flatMap(q => q[1]), 3)); o.por(g, ['#f0a070', '#e58a6a', '#f6b87c'][k], { base: ['#c0607a', '#a94f68', '#cc7468'][k] }); });
    },
    pinheiro(o) { o.cil(0.1, 0.16, 0.6, '#6d4040', { y: 0.3, lados: 10 }); for (let j = 0; j < 4; j++) o.torno([[0, 0.8], [0.08, 0.7], [0.72 - j * 0.15, 0.04], [0.6 - j * 0.14, 0], [0, 0.06]], '#4f9a80', { y: 0.45 + j * 0.42, base: '#2d6a68', lados: 18, vinco: 0.7 }); },
    arbusto(o) { const c = o.est.c; for (let j = 0; j < 5; j++) o.bola(0.42 - 0.03 * j, j % 2 ? c.folha : c.folha2, { x: Math.cos(j * 1.4) * 0.36, z: Math.sin(j * 1.4) * 0.3, y: 0.34, base: '#3f7568', lados: 14 }); for (let j = 0; j < 7; j++) o.bola(0.065, j % 2 ? c.flor : c.flor2, { x: Math.cos(j * 0.9) * 0.55, z: Math.sin(j * 0.9) * 0.5, y: 0.5 + 0.12 * (j % 3), lados: 8 }); },
    canteiro(o) { const c = o.est.c; o.bloco(1.8, 0.3, 0.9, c.movel, { y: 0.15, base: c.movel2 }).bloco(1.64, 0.08, 0.74, '#6b4350', { y: 0.29, r: 0.03 }); for (let j = 0; j < 10; j++) { const x = -0.68 + (j % 5) * 0.34, z = j < 5 ? -0.17 : 0.17; o.cil(0.02, 0.02, 0.3, c.folha, { x, z, y: 0.45, lados: 6 }).bola(0.12, c.folha2, { x, z, y: 0.36, lados: 8 }).bola(0.1, [c.flor, c.flor2, c.tecido, c.lencol][j % 4], { x, z, y: 0.62 + 0.05 * (j % 2), sy: 0.8, lados: 10 }); } },
    horta(o) { const c = o.est.c; o.bloco(1.9, 0.12, 1.9, '#6b4350', { y: 0.05, r: 0.05 }); for (let l = 0; l < 3; l++) { o.bloco(1.7, 0.16, 0.4, '#83545a', { y: 0.12, z: -0.6 + l * 0.6, r: 0.08 }); for (let j = 0; j < 4; j++) { const x = -0.6 + j * 0.4, z = -0.6 + l * 0.6; if (l === 0) o.bola(0.15, c.folha2, { x, z, y: 0.27, sy: 0.8, lados: 10 }).bola(0.1, '#a5d08a', { x, z, y: 0.35, lados: 8 }); else if (l === 1) { o.bola(0.12, '#ff9d4a', { x, z, y: 0.25, lados: 10 }); o.bola(0.05, c.folha, { x, z, y: 0.37, lados: 6 }); } else { o.cil(0.02, 0.02, 0.5, c.folha, { x, z, y: 0.42, lados: 6 }).bola(0.15, c.folha, { x, z, y: 0.55, lados: 8 }).bola(0.07, c.tecido, { x: x + 0.1, z: z + 0.08, y: 0.5, lados: 8 }); } } } },
    fonte(o) { const c = o.est.c; o.torno([[0, 0], [0.88, 0], [0.92, 0.36], [0.8, 0.4], [0.76, 0.2], [0, 0.2]], c.pedra, { base: c.pedra3, vinco: 0.7, lados: 30 }).cil(0.77, 0.77, 0.04, '#8fd6e0', { y: 0.29, lados: 30 }).cil(0.1, 0.16, 0.8, c.pedra2, { y: 0.6 }).torno([[0, 0], [0.12, 0], [0.42, 0.16], [0.44, 0.22], [0.36, 0.22], [0, 0.14]], c.pedra, { y: 0.92, vinco: 0.7 }).cil(0.36, 0.36, 0.03, '#8fd6e0', { y: 1.11 }).torno([[0, 0], [0.09, 0], [0.12, 0.12], [0.05, 0.34], [0, 0.4]], '#c9f3f5', { y: 1.12 }); },
    poco(o) { const c = o.est.c; o.torno([[0.44, 0], [0.62, 0], [0.62, 0.6], [0.44, 0.6]], c.pedra, { base: c.pedra3, vinco: 0.6, lados: 20 }).cil(0.45, 0.45, 0.03, '#4a78a0', { y: 0.35 }); for (const x of [-0.56, 0.56]) o.bloco(0.12, 1.6, 0.12, c.movel2, { x, y: 0.85 }); o.cil(0.06, 0.06, 1.1, c.movel, { y: 1.2, rz: G, lados: 10 }).cil(0.015, 0.015, 0.4, c.lencol, { y: 1.0, lados: 6 }).cil(0.15, 0.12, 0.22, c.movel, { y: 0.72 }); for (const s of [-1, 1]) o.bloco(1.5, 0.09, 0.62, c.telhas[0], { y: 1.75, z: s * 0.24, rx: s * 0.7, r: 0.04 }); },
    laguinho(o) { const c = o.est.c; o.cil(0.85, 0.85, 0.05, '#5fb6c6', { y: 0.05, lados: 30, sz: 0.85 }); for (let j = 0; j < 14; j++) o.bola(0.16 + 0.03 * (j % 3), j % 2 ? c.pedra : c.pedra2, { x: Math.cos(j * 0.449) * 0.85, z: Math.sin(j * 0.449) * 0.72, y: 0.07, sy: 0.7, lados: 10 }); for (const [x, z] of [[-0.3, 0.15], [0.25, -0.2], [0.4, 0.2]]) o.cil(0.15, 0.15, 0.03, c.folha2, { x, z, y: 0.09, lados: 14 }); o.bola(0.08, c.flor, { x: 0.25, z: -0.2, y: 0.14, lados: 8 }); },
    placa(o) { const c = o.est.c; o.cil(0.06, 0.08, 1.2, c.movel2, { y: 0.6, lados: 10 }).chapa([[-0.55, 0], [0.4, 0], [0.65, 0.17], [0.4, 0.34], [-0.55, 0.34]], 0.09, c.movel, { y: 0.98, z: 0.06 }).chapa([[-0.4, 0], [0.5, 0], [0.5, 0.28], [-0.4, 0.28], [-0.62, 0.14]], 0.09, c.piso, { y: 0.62, z: 0.06 }); },
    espantalho(o) { const c = o.est.c; o.cil(0.05, 0.06, 1.5, c.movel2, { y: 0.75, lados: 8 }).cil(0.045, 0.045, 1.3, c.movel2, { y: 1.05, rz: G, lados: 8 }).bloco(0.5, 0.6, 0.3, c.tecido2, { y: 0.92, r: 0.1 }).bola(0.24, '#f0d28a', { y: 1.45 }).torno([[0, 0.3], [0.14, 0.26], [0.2, 0.04], [0.42, 0], [0.4, -0.04], [0, 0]], c.chapeu, { y: 1.58, vinco: 0.8 }); for (const x of [-0.09, 0.09]) o.bola(0.03, c.olho, { x, y: 1.48, z: 0.22, lados: 6 }); for (const x of [-0.62, 0.62]) o.bola(0.1, '#f0d28a', { x, y: 1.05, lados: 8 }); },
    bandeira(o) { const c = o.est.c; o.cil(0.24, 0.3, 0.14, c.pedra2, { y: 0.07 }).cil(0.04, 0.05, 2.3, c.viga2, { y: 1.2, lados: 10 }).bola(0.09, c.metal, { y: 2.38, lados: 10 }).chapa([[0, 0], [0.85, 0.12], [0.62, 0.32], [0.85, 0.55], [0, 0.66]], 0.05, c.tecido, { x: 0.04, y: 1.6 }).cil(0.13, 0.13, 0.07, c.flor2, { x: 0.3, y: 1.93, rx: G }); },
  };
  Object.assign(FORMAS, M);

  Object.assign(PECAS, {
    calcada: 'Calçada', calcadacurva: 'Calçada curva', patio: 'Pátio',
    fundtri: 'Fundação triângulo', pisotri: 'Piso triângulo', portao: 'Arco', paredediag: 'Parede diagonal', rampa: 'Parede rampa', rampainv: 'Rampa invertida',
    canto: 'Canto', vale: 'Canto de dentro', piramide: 'Pirâmide', cantoescada: 'Canto de escada', cercadiag: 'Cerca diagonal', empena: 'Lateral',
    porta: 'Porta', janela: 'Janela', planta: 'Vaso',
    sofa: 'Sofá', poltrona: 'Poltrona', cadeira: 'Cadeira', mesona: 'Mesa grande', lareira: 'Lareira', piano: 'Piano', relogio: 'Relógio', tapeteg: 'Tapete grande',
    beliche: 'Beliche', armario: 'Armário', bau: 'Baú', espelho: 'Espelho', banheira: 'Banheira', privada: 'Privada',
    fogao: 'Fogão', pia: 'Pia', geladeira: 'Geladeira', balcao: 'Balcão', barril: 'Barril', caixote: 'Caixote', bancada: 'Bancada', fornalha: 'Fornalha',
    vela: 'Castiçal', fogueira: 'Fogueira', tocha: 'Tocha', postinho: 'Poste', lanternap: 'Lanterna', varal: 'Varal de luz',
    arvore: 'Árvore', pinheiro: 'Pinheiro', arbusto: 'Arbusto', canteiro: 'Canteiro', horta: 'Horta', fonte: 'Fonte', poco: 'Poço', laguinho: 'Laguinho', placa: 'Placa', espantalho: 'Espantalho', bandeira: 'Bandeira',
  });
  CATEGORIAS.splice(0, CATEGORIAS.length,
    { nome: 'Base', pecas: ['fundacao', 'fundtri', 'piso', 'pisotri', 'pilar', 'degrau', 'calcada', 'calcadacurva', 'patio'] },
    { nome: 'Parede', pecas: ['parede', 'janela', 'porta', 'portao', 'paredediag', 'rampa', 'rampainv'] },
    { nome: 'Telhado', pecas: ['telhado', 'empena', 'canto', 'vale', 'piramide', 'chamine'] },
    { nome: 'Escada', pecas: ['escada', 'cantoescada', 'cerca', 'cercadiag'] },
    { nome: 'Sala', pecas: ['sofa', 'poltrona', 'mesa', 'cadeira', 'banco', 'estante', 'lareira', 'piano', 'relogio', 'tapete', 'tapeteg'] },
    { nome: 'Quarto', pecas: ['cama', 'beliche', 'armario', 'bau', 'espelho', 'banheira', 'privada'] },
    { nome: 'Cozinha', pecas: ['fogao', 'pia', 'geladeira', 'balcao', 'mesona', 'barril', 'caixote', 'bancada', 'fornalha'] },
    { nome: 'Luz', pecas: ['luminaria', 'vela', 'tocha', 'fogueira', 'postinho', 'lanternap', 'varal'] },
    { nome: 'Jardim', pecas: ['arvore', 'pinheiro', 'arbusto', 'canteiro', 'horta', 'planta', 'fonte', 'poco', 'laguinho', 'placa', 'espantalho', 'bandeira'] });
  // podem ficar direto na grama (nível -1) ou em cima de piso
  Pecas.NA_GRAMA = ['arvore', 'pinheiro', 'arbusto', 'canteiro', 'horta', 'planta', 'fonte', 'poco', 'laguinho', 'placa', 'espantalho', 'bandeira', 'banco', 'fogueira', 'tocha', 'postinho', 'lanternap', 'varal', 'barril', 'caixote', 'bancada', 'fornalha'];
  Pecas.ESTRUTURA = CATEGORIAS.slice(0, 4).flatMap(c => c.pecas);
})();
