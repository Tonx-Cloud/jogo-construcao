// Casa na colina: frentes de reboco com borda em onda e terra em blocos de meio andar. Carregar depois de pecas-cidade.js e antes de materiais.js.
// Há uma função só de altura do gramado, controle(): um ponto por metro, com altura e inclinação, tirado das peças e da terra em volta.
// Frente e terra desenham a partir dos mesmos pontos, por isso a emenda fecha sem ninguém ajustar a peça vizinha.
(function () {
  const T = THREE, { H, F, FORMAS, PECAS, CATEGORIAS } = Pecas;
  const BLOCO = H / 2, N = 4, EMENDA = 2.2, CAPA = 0.42; // N: divisões por metro; CAPA: aba e gramado por cima da parede
  const FRENTES = { portaonda: 3.3, arcosonda: 2.2, pontaonda: 1.1 }; // altura da parede no meio da peça, contada do piso. Nas emendas é sempre 2,20, ou 0 na ponta solta
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]], DIREITA = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // para fora e para a direita da peça, em cada giro
  const REBOCO = '#f7dcc6', REBOCO2 = '#dcae96', BRANCO = '#fbeee6', PORTA = '#e0a040', PORTA2 = '#c5802f', PAU = '#7d4a3a', SOLEIRA = '#b9b0c8';
  const red = n => Math.round(n * 1000) / 1000, impar = n => (n & 1) === 1;

  // ---------- campo de altura ----------
  function frenteEm(tem, a, b) { // frente que passa pelo meio de borda (a, b), em metros
    const z = !impar(b), i = Math.floor(a / 2), k = Math.floor(b / 2);
    for (let l = 0; l < 4; l++) { const q = tem(`e,${z ? 'z' : 'x'},${i},${k},${l}`); if (q && FRENTES[q.t]) return q; }
    return null;
  }
  const VOLTA = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function controle(tem, terra) { // devolve ponto(a, b) = [altura, inclinação em x, inclinação em z]
    const hs = new Map(), alt = (a, b) => { const c = a + ',' + b; if (!hs.has(c)) hs.set(c, red(calc(a, b))); return hs.get(c); };
    const media = v => Math.min(...v) > 0 ? v.reduce((s, x) => s + x) / v.length : 0, piso = q => q.l * H + F + CAPA;
    function calc(a, b) {
      const i = Math.floor(a / 2), k = Math.floor(b / 2), n = (x, z) => terra(x, z) * BLOCO;
      if (impar(a) && impar(b)) return n(i, k);
      if (impar(a) || impar(b)) { const q = frenteEm(tem, a, b); return q ? piso(q) + FRENTES[q.t] : media(impar(a) ? [n(i, k - 1), n(i, k)] : [n(i - 1, k), n(i, k)]); }
      const f = VOLTA.map(([x, z]) => frenteEm(tem, a + x, b + z)).filter(Boolean);
      if (f.length) return f.length === 1 && f[0].t === 'pontaonda' ? 0 : Math.min(...f.map(piso)) + EMENDA;
      return media([n(i - 1, k - 1), n(i, k - 1), n(i - 1, k), n(i, k)]);
    }
    const naFrente = (a, b, eixo) => (eixo ? [[a - 1, b], [a, b], [a + 1, b]] : [[a, b - 1], [a, b], [a, b + 1]]).some(([c, d]) => impar(c) !== impar(d) && impar(eixo ? c : d) && frenteEm(tem, c, d));
    const incl = (a, b, eixo) => { // sem passar do ponto vizinho: nada de pico nem cova entre dois pontos. Na linha da frente o gramado chega nivelado
      if (naFrente(a, b, eixo)) return 0; const h = alt(a, b), d = h - (eixo ? alt(a, b - 1) : alt(a - 1, b)), e = (eixo ? alt(a, b + 1) : alt(a + 1, b)) - h;
      return d * e <= 0 ? 0 : red(Math.sign(d) * Math.min(Math.abs(d + e) / 2, 2 * Math.abs(d), 2 * Math.abs(e)));
    };
    return (a, b) => [alt(a, b), incl(a, b, 0), incl(a, b, 1)];
  }
  const A = [t => 1 - t * t * (3 - 2 * t), t => t * t * (3 - 2 * t)], B = [t => t * (1 - t) * (1 - t), t => t * t * (t - 1)], dA = [t => 6 * t * (t - 1), t => 6 * t * (1 - t)], dB = [t => (1 - t) * (1 - 3 * t), t => t * (3 * t - 2)];
  // gramado dentro de um quadrado: p = 9 pontos de controle, (x, z) de 0 a 2. Devolve a altura e as duas inclinações
  function gramado(p, x, z) {
    const i = Math.min(1, Math.floor(x)), k = Math.min(1, Math.floor(z)), u = x - i, v = z - k; let h = 0, hx = 0, hz = 0;
    for (const a of [0, 1]) for (const b of [0, 1]) { const [y, gx, gz] = p[(k + b) * 3 + i + a]; h += y * A[a](u) * A[b](v) + gx * B[a](u) * A[b](v) + gz * A[a](u) * B[b](v); hx += y * dA[a](u) * A[b](v) + gx * dB[a](u) * A[b](v) + gz * dA[a](u) * B[b](v); hz += y * A[a](u) * dA[b](v) + gx * B[a](u) * dA[b](v) + gz * A[a](u) * dB[b](v); }
    return [h, hx, hz];
  }
  // a mesma curva ao longo de uma frente: p = 3 pontos [altura, inclinação para a direita], x de -1 a 1
  function linha(p, x) { const i = x < 0 ? 0 : 1, u = x + 1 - i, q = [p[i], p[i + 1]]; let h = 0, d = 0; for (const a of [0, 1]) { h += q[a][0] * A[a](u) + q[a][1] * B[a](u); d += q[a][0] * dA[a](u) + q[a][1] * dB[a](u); } return [h, d]; }

  // ---------- o que muda na malha por causa da vizinhança ----------
  const usa = t => t === 'terra' || !!FRENTES[t];
  function feitio(p, tem, terra) {
    const c = controle(tem, terra), v = [];
    if (p.t === 'terra') { for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) v.push(...c(2 * p.i + a, 2 * p.k + b)); DIR.forEach(([a, b], g) => { if (!terra(p.i + a, p.k + b) && !frenteEm(tem, 2 * p.i + 1 + a, 2 * p.k + 1 + b)) v.push(g); }); return '^' + v.join(' '); } // no fim, os lados sem terra nem frente
    const [dx, dz] = DIREITA[p.r], x = 2 * p.i + 1 + DIR[p.r][0], z = 2 * p.k + 1 + DIR[p.r][1]; v.push(p.l);
    for (const s of [-1, 0, 1]) { const [h, gx, gz] = c(x + s * dx, z + s * dz); v.push(h, red(gx * dx + gz * dz)); } return '^' + v.join(' ');
  }
  const numeros = o => (o.feitio || '').slice(1).split(' ').filter(Boolean).map(Number);

  // ---------- malha ----------
  class Pele { // triângulos com normal e cor por ponto
    constructor(o) { this.o = o; this.p = []; this.n = []; this.c = []; }
    grade(m, n, f) { const g = [], w = m + 1; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) g.push(f(i, j)); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * w + i; for (const q of [a, a + w, a + 1, a + 1, a + w, a + w + 1]) { this.p.push(...g[q][0]); this.n.push(...g[q][1]); this.c.push(...g[q][2]); } } return this; }
    fim() { const g = new T.BufferGeometry(); for (const [k, v] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3)); if (this.o.est.contorno) g.setAttribute('suave', g.attributes.normal.clone()); this.o.partes.push(g); }
  }
  const unit = v => { const m = Math.hypot(...v) || 1; return v.map(x => x / m); };
  function verde(est) { // a cor sai só da altura e da inclinação, que são iguais dos dois lados da emenda
    const a = new T.Color(est.c.folha), b = new T.Color(est.c.folha2), c = new T.Color(); return (y, ny) => c.copy(a).lerp(b, Math.max(0, Math.min(1, 0.25 + y * 0.11))).multiplyScalar(0.62 + 0.38 * Math.max(0, ny)).toArray();
  }
  const BARRANCO = '#8d6a50';
  function terra(o) { // nasce na altura da grama
    let v = numeros(o); if (!v.length) v = [0, 0, 0, 0, BLOCO, 0, 0, 0, 0].flatMap(h => [h, 0, 0]);
    const p = Array.from({ length: 9 }, (_, i) => v.slice(i * 3, 3 + i * 3)), cor = verde(o.est), n = 2 * N;
    new Pele(o).grade(n, n, (i, j) => { const x = i / N, z = j / N, [h, hx, hz] = gramado(p, x, z), u = unit([-hx, 1, -hz]); return [[x - 1, h, z - 1], u, cor(h, u[1])]; }).fim();
    const marrom = new T.Color(BARRANCO).toArray(); for (const g of v.slice(27)) { // lado aberto e alto: face de terra até a grama
      const [a, b] = DIR[g], [c, d] = DIREITA[g], em = i => { const s = i / N - 1, x = 1 + a + s * c, z = 1 + b + s * d; return [x, gramado(p, x, z)[0], z]; };
      if (Array.from({ length: n + 1 }, (_, i) => em(i)[1]).some(h => h > 0.001)) new Pele(o).grade(n, 1, (i, j) => { const [x, h, z] = em(i); return [[x - 1, j ? 0 : h, z - 1], [a, 0, b], marrom]; }).fim();
    }
  }
  const FORA = 0.2, ATRAS = 0.16; // faces da parede, contadas da linha do quadrado
  const forca = h => Math.min(1, Math.max(0, h) / 1.5); // a aba nasce fina na ponta que toca o chão
  const MANTA = [[0, 0], [0.3, -0.02], [0.52, -0.07], [0.68, -0.18], [0.76, -0.28]], ABA = [[0.76, -0.28], [0.8, -0.42], [0.74, -0.55], [0.55, -0.68], [0.36, -0.78], [FORA, -0.92]]; // [para fora, para baixo]
  function faixa(o, p, chao, perfil, cor) { // passa o perfil por toda a frente, acompanhando a borda
    const m = perfil.length - 1, em = (h, j) => { const e = forca(h); return [h + perfil[j][1] * e, perfil[j][0] * e]; };
    new Pele(o).grade(2 * N, m, (i, j) => {
      const x = i / N - 1, [h, d] = linha(p, x), [y, z] = em(h, j), a = em(h + 1e-3, j), b = em(h - 1e-3, j), du = [1, d * (a[0] - b[0]) / 2e-3, d * (a[1] - b[1]) / 2e-3], q = em(h, Math.max(0, j - 1)), s = em(h, Math.min(m, j + 1)), dv = [s[0] - q[0], s[1] - q[1]];
      let u = unit([dv[0] * du[2] - dv[1] * du[1], dv[1], -dv[0]]); if (forca(h) < 1e-6 || (perfil === MANTA && !j)) u = unit([-d, 1, 0]); // na linha do quadrado a normal é a mesma da terra
      return [[x, y - chao, z], u, cor(y, u[1])];
    }).fim();
  }
  const arco = (x, y, w, h, n = 12) => { const r = w / 2, q = [[x - r, y], [x + r, y]]; for (let i = 0; i <= n; i++) q.push([x + r * Math.cos(Math.PI * i / n), y + h - r + r * Math.sin(Math.PI * i / n)]); return q; };
  function placa(o, pts, z0, z1, cor, op = {}) { const { furos = [], ...q } = op, c = l => l.map(v => new T.Vector2(...v)), f = new T.Shape(c(pts)); for (const u of furos) f.holes.push(new T.Path(c(u))); const g = new T.ExtrudeGeometry(f, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); return o.por(g, cor, q); }
  const moldura = (o, [x, y, w, h], z0, z1, g, cor) => placa(o, arco(x, y - g, w + 2 * g, h + 2 * g), z0, z1, cor, { furos: [arco(x, y, w, h)] });
  const frente = (t, vaos) => o => {
    let v = numeros(o); const e = F + CAPA + EMENDA, m = F + CAPA + FRENTES[t]; if (!v.length) v = [0, t === 'pontaonda' ? 0 : e, 0, m, 0, e, 0]; // na mão, ainda sem vizinha
    const chao = F + v[0] * H, pe = v[0] ? 0 : -F, p = [[v[1], v[2]], [v[3], v[4]], [v[5], v[6]]], branco = new T.Color(BRANCO), topo = []; for (let i = 2 * N; i >= 0; i--) { const x = i / N - 1, [h] = linha(p, x); topo.push([x, Math.max(pe + 0.002, h - CAPA * forca(h) - chao)]); }
    placa(o, [[-1, pe], [1, pe], ...topo], -ATRAS, FORA, REBOCO, { base: REBOCO2, furos: vaos.map(q => arco(...q)) });
    faixa(o, p, chao, MANTA, verde(o.est)); faixa(o, p, chao, ABA, (y, ny) => branco.clone().multiplyScalar(0.8 + 0.2 * Math.min(1, Math.max(0, ny + 0.4))).toArray());
  };
  function porta(o) {
    const V = [0, 0.001, 1.24, 1.98]; frente('portaonda', [V])(o); moldura(o, V, 0.02, FORA + 0.05, 0.1, BRANCO); placa(o, arco(...V), -0.06, 0, PORTA, { base: PORTA2 });
    for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) { const h = 1.34 + Math.sqrt(0.62 ** 2 - x * x); o.por(new T.BoxGeometry(x ? 0.02 : 0.04, h, 0.02), PORTA2, { x, y: h / 2, z: 0.01 }); }
    for (const s of [-1, 1]) { o.bola(0.045, o.est.c.metal, { x: s * 0.1, y: 0.95, z: 0.05, lados: 8 }); for (const y of [0.4, 1.35]) o.por(new T.BoxGeometry(0.36, 0.05, 0.02), PAU, { x: s * 0.42, y, z: 0.015 }); }
    o.bloco(1.5, 0.1, 0.5, SOLEIRA, { y: -0.05, z: FORA + 0.2, r: 0.03 });
  }
  function arcos(o) {
    const c = o.est.c, V = [[-0.45, 0.24, 0.66, 1.3], [0.45, 0.24, 0.66, 1.3]]; frente('arcosonda', V)(o);
    for (const q of V) { const [x, y, w, h] = q; moldura(o, q, 0.02, FORA + 0.04, 0.07, BRANCO); placa(o, arco(...q), -0.1, -0.08, c.vidro, { luz: o.est.acesa, base: c.vidro2 }); o.por(new T.BoxGeometry(0.045, h, 0.05), PAU, { x, y: y + h / 2, z: -0.06 }).por(new T.BoxGeometry(w, 0.045, 0.05), PAU, { x, y: y + h * 0.55, z: -0.06 }); }
    o.bloco(1.7, 0.09, 0.3, BRANCO, { y: 0.14, z: FORA + 0.08, r: 0.03 }); if (o.est.acesa) o.brilhos.push([0, 0.9, 0.3, 1.5]);
  }

  Object.assign(FORMAS, { terra, portaonda: porta, arcosonda: arcos, pontaonda: frente('pontaonda', []) });
  Object.assign(PECAS, { portaonda: 'Frente com porta em arco', arcosonda: 'Frente com duas janelas em arco', pontaonda: 'Ponta que nasce do chão' }); // a terra não é peça: fica num mapa à parte
  CATEGORIAS.push({ nome: 'Encosta', pecas: ['portaonda', 'arcosonda', 'pontaonda'], cidade: true });
  Pecas.PAREDES_NOVAS.push('portaonda', 'arcosonda', 'pontaonda'); (Pecas.PASSAGENS_NOVAS ||= []).push('portaonda');
  Object.assign(Pecas.ALTURAS, { portaonda: 1.1, arcosonda: 1.1, pontaonda: 0.8 });
  Pecas.encosta = { usa, feitio, controle, gramado, linha, FRENTES, BLOCO, LONGE: 2 };
})();
