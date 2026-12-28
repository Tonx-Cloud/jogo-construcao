// Telhados do mundo: linhas de telhado com perfil próprio (alto, celeiro, beiral virado, palha fofa, grama, abóbada, dente de serra),
// mais agulha, domo e bulbo. Carregar depois de pecas-metade.js e antes de materiais.js. As regras de encaixe vêm de Pecas.IGUAIS: aqui só se registra.
// Encaixe igual ao do telhado comum: frente em +z é o beiral, fundo em -z é a cumeeira; o canto cobre +x e +z; na lateral o lado alto é +x.
(function () {
  const T = THREE, { FORMAS, PECAS, CATEGORIAS, curva, vao } = Pecas, G = Math.PI / 2, TETO = 0.04;
  const mistura = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
  const sorte = (a, b = 0) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); };
  const PALHA = '#e0b768', PALHA2 = '#a97b45', TERRA = '#7d5a4c';

  // ---------- linhas ----------
  // c(t) = [z, y] do perfil, com t de p (ponta do beiral) a 1 (cumeeira). g = grossura entre forro e telha. quinas = t onde o perfil dobra.
  const reta = (h, p, x = {}) => ({ p, c: (t, e) => [1 - 2 * t, h(t, e)], ...x });
  const LINHAS = {
    alto: reta(t => 2.9 * (0.88 * t + 0.12 * t * t), -0.14, { g: 0.09 }),
    celeiro: reta(t => t < 0.34 ? 1.62 * t / 0.34 : 1.62 + 0.62 * (t - 0.34) / 0.66, -0.1, { g: 0.09, quinas: [0.34] }),
    virado: reta(t => 1.75 * (0.36 * t + 0.64 * t * t), -0.28, { g: 0.1, ergue: true, caibros: true }),
    colmo: reta(t => 1.95 * (1.22 * t - 0.22 * t * t), -0.17, { g: 0.27, pele: 'palha', redondo: true }),
    turfa: reta((t, e) => curva(e, t), -0.18, { g: 0.2, pele: 'grama' }),
    abobada: { p: 0, g: 0.08, normal: true, c: t => [-1 + 2 * Math.cos(t * G), 1.9 * Math.sin(t * G)] },
    serra: reta(t => 1.25 * t, 0, { g: 0.08, fim: 1.06 }),
    agulha: { p: -0.24, g: 0.09, corrida: 1, c: t => [1 - t, 3.5 * (0.42 * t + 0.58 * t * t)] },
    bulbo: { p: 0, g: 0.06, normal: true, c: t => { const q = PERFIL.getPoint(Math.max(0, Math.min(1, t))); return [q.x - 1, q.y]; } },
  };
  const PERFIL = new T.CatmullRomCurve3([[1.86, 0.42], [2.14, 0.8], [2.24, 1.35], [2.02, 1.98], [1.44, 2.62], [0.76, 3.12], [0.3, 3.62], [0.02, 4.4]].map(([x, y]) => new T.Vector3(x, y, 0)));

  // ponto do perfil afastado `d` para fora, com o quanto subir por passo
  function perfil(o, l, t, d = 0) {
    const [z, y] = l.c(t, o.est); if (!d) return [z, y];
    const a = l.c(t - 0.02, o.est), b = l.c(t + 0.02, o.est), dz = a[0] - b[0], dy = b[1] - a[1], m = Math.hypot(dz, dy) || 1;
    return l.normal ? [z + dy / m * d, y + dz / m * d] : [z, y + d * Math.min(2, m / Math.max(0.001, dz))];
  }
  const grossura = (l, t) => l.redondo ? l.g * (0.35 + 0.65 * Math.min(1, Math.sqrt(Math.max(0, t - l.p) / 0.16))) : l.g;
  const capa = (l, t) => TETO + grossura(l, t);

  // ---------- malha por cor ----------
  class Malha {
    constructor(o) { this.o = o; this.cores = new Map(); }
    face(cor, vs, ns) { // vs em ordem anti-horária vista de fora
      const a = this.cores.get(cor) || this.cores.set(cor, { p: [], n: [] }).get(cor);
      for (let i = 1; i + 1 < vs.length; i++) {
        const [A, B, C] = [vs[0], vs[i], vs[i + 1]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = Math.hypot(...n); if (m < 1e-7) continue;
        for (const [v, k] of [[A, 0], [B, i], [C, i + 1]]) { a.p.push(...v); a.n.push(...(ns ? ns[k] : n.map(x => x / m))); }
      }
    }
    fim(opcoes = {}) {
      for (const [cor, a] of this.cores) if (a.p.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3)); this.o.por(g, cor, { base: cor, ...opcoes }); }
      return this.o;
    }
  }

  // ---------- pele: que telha cada material usa, em corte transversal ----------
  // u = posição na largura da telha, b = altura, bico = quanto a borda de baixo desce; tudo barato (6 a 16 triângulos por telha, contra 36 do cilindro)
  const PELES = {
    canal: { u: [0, 0.2, 0.5, 0.8, 1], b: [0, 0.06, 0.085, 0.06, 0], beira: 0.035 },
    onda: { u: [0, 0.5, 1], b: [0, 0.07, 0], beira: 0.03 },
    chata: { u: [0, 0.05, 0.95, 1], b: [0.005, 0.045, 0.045, 0.005], beira: 0.035 },
    escama: { u: [0, 0.22, 0.5, 0.78, 1], b: [0.03, 0.04, 0.045, 0.04, 0.03], beira: 0.035, bico: [0, 0.22, 0.32, 0.22, 0] },
    vidro: { u: [0, 0.07, 1], b: [0.05, 0.05, 0], beira: 0.02, colunas: 2, fiadas: 3 },
    palha: { u: [0, 0.5, 1], b: [0, 0.035, 0], beira: 0.075, colunas: 9, fiadas: 4 },
    grama: { u: [0, 0.5, 1], b: [0, 0.05, 0.01], beira: 0.02, colunas: 5, fiadas: 5 },
  };
  const DO_MATERIAL = { 3: 'onda', 5: 'vidro', 6: 'chata', 8: 'chata', 10: 'escama', 11: 'escama' };
  function peleDe(o, l) {
    const e = o.est; if (e.transparente) return PELES.vidro; if (l.pele) return PELES[l.pele];
    return PELES[DO_MATERIAL[(Pecas.ACABAMENTOS || []).findIndex(a => a.est && a.est.telha && a.est.telha === e.telha)] || 'canal'];
  }
  function cores(o, l) {
    const c = o.est.c; if (o.est.transparente) return [c[o.est.transparente]];
    if (l.pele === 'palha') return [PALHA, mistura(PALHA, '#fff0c0', 0.28), mistura(PALHA, PALHA2, 0.22), mistura(PALHA, '#fff0c0', 0.12)];
    if (l.pele === 'grama') return [c.folha, c.folha2, mistura(c.folha, c.folha2, 0.5), mistura(c.folha, c.folha2, 0.75)];
    return c.telhas;
  }

  // uma água inteira: telhas, forro liso por dentro, tábua do beiral e fecho das pontas.
  // faixa(z) = de onde até onde vai em x; ergue(x, z) = quanto a quina levanta; roda = dobra em volta do canto (-x, -z), para o domo
  function agua(o, l, { faixa = () => [-1, 1], ergue, roda, de = l.p, pontas = true, nc } = {}) {
    const e = o.est, c = e.c, P = peleDe(o, l), cs = cores(o, l), M = new Malha(o), vidro = !!e.transparente, larg = l.corrida || 2, ate = l.fim || 1;
    let comp = 0; for (let i = 0; i < 12; i++) { const a = l.c(l.p + (1 - l.p) * i / 12, e), b = l.c(l.p + (1 - l.p) * (i + 1) / 12, e); comp += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    const nf = Math.max(2, Math.round((P.fiadas || e.fiadas) * comp / 3.05)), col = nc || P.colunas || e.colunas, w = 2 / col;
    const cortes = [l.p, ...(l.p < 0 ? [0] : []), ...(l.quinas || []), ate], ts = [l.p]; // corte na linha da parede (é onde o canto de dentro começa) e nas dobras do perfil
    for (let i = 0; i + 1 < cortes.length; i++) { const a = cortes[i], b = cortes[i + 1], p = l.c(a, e), q = l.c(b, e), n = Math.max(1, Math.round(nf * Math.hypot(q[0] - p[0], q[1] - p[1]) / comp)); for (let j = 1; j <= n; j++) ts.push(a + (b - a) * j / n); }
    const E = ergue || (() => 0);
    const gira = (x, r) => { const a = (x + 1) / 2 * G; return [Math.sin(a), Math.cos(a), a]; };
    const pt = (x, t, d) => { const [z, y] = perfil(o, l, t, d); if (!roda) return [x, y + E(x, z), z]; const [s, k] = gira(x), r = Math.max(0, z + 1); return [-1 + s * r, y, -1 + k * r]; };
    const nor = (x, t, q, inv = 1) => { // q = inclinação da telha na largura
      const a = perfil(o, l, t - 0.015, 0.05), b = perfil(o, l, t + 0.015, 0.05), z = (a[0] + b[0]) / 2, h = 0.01;
      const dz = Math.max(1e-4, a[0] - b[0]) * (a[0] < b[0] ? 0 : 1), dy = b[1] - a[1] + E(x, b[0]) - E(x, a[0]), qx = q + (E(x + h, z) - E(x - h, z)) / (2 * h);
      let n = [-qx * dz, a[0] < b[0] ? a[0] - b[0] : dz, dy]; const m = Math.hypot(...n) || 1; n = n.map(v => v / m * inv); if (!roda) return n;
      const [s, k] = gira(x); return [n[0] * k + n[2] * s, n[1], -n[0] * s + n[2] * k];
    };
    const prende = (x, z) => { const [a, b] = faixa(z); return Math.max(a, Math.min(b, x)); }, vale = t => faixa(perfil(o, l, t)[0]);
    const f0 = ts.findIndex(t => t > de + 1e-6) - 1;
    for (let f = Math.max(0, f0); f + 1 < ts.length; f++) {
      const t0 = Math.max(ts[f], de), t1 = ts[f + 1], z0 = l.c(t0, e)[0], z1 = l.c(t1, e)[0], [a0, b0] = faixa(z0), [a1, b1] = faixa(z1), bt = l.pele === 'palha' ? 0.5 : 0.6;
      if (pontas && !roda && !vidro) for (const s of [-1, 1]) { const q = [pt(s, t0, TETO), pt(s, t1, TETO), pt(s, t1, capa(l, t1)), pt(s, t0, capa(l, t0) + P.beira + 0.004)]; M.face(c.beiral2, s > 0 ? q : q.reverse()); } // cor do forro: outra cor aparece como risco na emenda das células
      for (let k = Math.floor((Math.min(a0, a1) + 1) / w + 1e-4); -1 + k * w < Math.max(b0, b1) - 1e-4; k++) {
        const cor = cs[(f * 2 + k * 3 + ((f * k) % 3) + 99) % cs.length], n = P.u.length, desce = l.pele === 'palha' && pontas ? 0.1 * sorte(k, f) * (t1 - t0) : 0;
        const X0 = P.u.map(u => prende(-1 + (k + u) * w, z0)), X1 = P.u.map(u => prende(-1 + (k + u) * w, z1));
        const inclina = P.u.map((u, i) => { const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1); return (P.b[i1] - P.b[i0]) / ((P.u[i1] - P.u[i0]) * w); });
        for (let i = 0; i + 1 < n; i++) {
          if (X0[i + 1] - X0[i] < 1e-4 && X1[i + 1] - X1[i] < 1e-4) continue;
          const tb = j => Math.max(l.p, t0 - (f > f0 && P.bico ? P.bico[j] * (t1 - t0) : 0) - (f > 0 ? desce : 0)), xb = j => tb(j) < t0 ? prende(-1 + (k + P.u[j]) * w, l.c(tb(j), e)[0]) : X0[j], ca = j => pt(xb(j), tb(j), capa(l, tb(j)) + P.beira + P.b[j]), cb = j => pt(X1[j], t1, capa(l, t1) + P.b[j] * bt), viga = vidro && i === 0, K = viga ? c.viga : cor;
          const A = ca(i), B = ca(i + 1), C = cb(i + 1), D = cb(i);
          M.face(K, [A, B, C, D], [nor(X0[i], t0, inclina[i]), nor(X0[i + 1], t0, inclina[i + 1]), nor(X1[i + 1], t1, inclina[i + 1] * bt), nor(X1[i], t1, inclina[i] * bt)]);
          if (viga) M.face(K, [D, C, B, A]);
          if (X0[i + 1] - X0[i] > 1e-4) { const q = j => pt(xb(j), tb(j), capa(l, tb(j)) - (P.bico ? 0.005 : 0)); M.face(vidro ? c.viga : l.pele === 'palha' ? cs[2] : cor, [q(i), q(i + 1), B, A]); }
        }
      }
    }
    // forro por dentro: liso, nenhuma telha atravessa
    if (!vidro) {
      const n = l.quinas || l.ergue || l.normal ? 8 : 5, nx = roda ? 5 : ergue ? 4 : 1, lista = [...new Set([de, ...(l.quinas || []), ...Array.from({ length: n + 1 }, (_, i) => ate * i / n)])].filter(t => t >= de).sort((a, b) => a - b); // mesmos cortes em toda peça da linha, senão abre risco na emenda
      const cor = c.beiral2, em = (i, t) => { const [a, b] = vale(t); return a + (b - a) * i / nx; };
      for (let j = 0; j + 1 < lista.length; j++) for (let i = 0; i < nx; i++) { const [t, u] = [lista[j], lista[j + 1]], xs = [em(i, t), em(i + 1, t), em(i + 1, u), em(i, u)]; M.face(cor, [pt(xs[3], u, TETO), pt(xs[2], u, TETO), pt(xs[1], t, TETO), pt(xs[0], t, TETO)], l.quinas ? undefined : [nor(xs[3], u, 0, -1), nor(xs[2], u, 0, -1), nor(xs[1], t, 0, -1), nor(xs[0], t, 0, -1)]); }
      if (de === l.p) { const nb = nx * 2, [a, b] = vale(de), fita = l.pele === 'palha' ? PALHA2 : l.pele === 'grama' ? TERRA : c.beiral; for (let i = 0; i < nb; i++) { const x0 = a + (b - a) * i / nb, x1 = a + (b - a) * (i + 1) / nb, q = capa(l, de) + 0.01; M.face(fita, [pt(x0, de, TETO - (l.pele ? 0 : 0.03)), pt(x1, de, TETO - (l.pele ? 0 : 0.03)), pt(x1, de, q), pt(x0, de, q)]); } }
    }
    return M.fim();
  }

  // ---------- acabamentos de borda ----------
  const corCume = (o, l) => l.pele === 'palha' ? mistura(PALHA, PALHA2, 0.45) : l.pele === 'grama' ? mistura(o.est.c.folha, o.est.c.folha2, 0.3) : o.est.c.cumeeira;
  const raioCume = l => l.pele === 'palha' ? 0.2 : l.pele === 'grama' ? 0.17 : 0.125;
  const altura = (o, l) => perfil(o, l, 1, capa(l, 1))[1];
  function cumeeira(o, l, deLado) { // deLado: corre em z, na beirada -x
    const c = o.est.c, y = altura(o, l), cor = corCume(o, l), r = raioCume(l), p = deLado ? { x: -1, rx: G } : { z: -1, rz: G };
    if (l.ergue) { o.por(new T.BoxGeometry(2, 0.26, 0.17), cor, { ...(deLado ? { x: -1, ry: G } : { z: -1 }), y: y + 0.1, base: cor }); o.cil(0.12, 0.12, 2, c.telhas[0], { ...p, y: y + 0.27, lados: 8 }); return; }
    o.cil(r, r, 2, cor, { ...p, y: y + (l.pele ? 0 : 0.03), lados: 10 });
    if (l.pele === 'palha') for (const q of [-0.66, 0, 0.66]) o.cil(r + 0.02, r + 0.02, 0.08, c.tecido, { ...p, [deLado ? 'z' : 'x']: q, y, lados: 10 });
  }
  function espigao(o, l, ergue, ate = 1, corrida = 2) { // rolo por cima da quina
    const de = l.p, n = l.ergue || l.quinas ? 7 : 4, r = raioCume(l) * (l.pele ? 0.95 : 0.8), pts = [];
    for (let i = 0; i <= n; i++) { const t = de + (ate - de) * i / n, x = 1 - corrida * t; pts.push([x, perfil(o, l, t, capa(l, t))[1] + (ergue ? ergue(x, x) : 0) + (l.pele ? -0.04 : 0.03), x]); }
    if (l.quinas) for (const t of l.quinas) { const x = 1 - corrida * t; pts.push([x, perfil(o, l, t, capa(l, t))[1] + 0.03, x]); }
    pts.sort((a, b) => b[0] - a[0]); const v = pts.map(p => new T.Vector3(...p)), cor = corCume(o, l);
    const linha = new T.CurvePath(); for (let i = 0; i + 1 < v.length; i++) linha.add(new T.LineCurve3(v[i], v[i + 1]));
    o.por(new T.TubeGeometry(l.quinas ? linha : new T.CatmullRomCurve3(v), l.quinas ? 14 : n * 2, r, 6, false), cor, { base: cor }); o.bola(r * 1.15, cor, { x: v[0].x, y: v[0].y, z: v[0].z, lados: 8 });
    return v[v.length - 1];
  }
  // peça chata sem quina arredondada, barata
  function placa(o, pts, e, cor, p = {}) { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q))), { depth: e, bevelEnabled: false }); g.translate(0, 0, -e / 2); return o.por(g, cor, p); }
  function tira(o, baixo, alto, e, cor) { // fita que acompanha uma curva: baixo e alto são listas de [x, y] com o mesmo tamanho
    const M = new Malha(o), z = e / 2, n = baixo.length, q = (p, s) => [p[0], p[1], s * z]; if (baixo[0][0] > baixo[n - 1][0]) { baixo = [...baixo].reverse(); alto = [...alto].reverse(); }
    for (let i = 0; i + 1 < n; i++) { const [a, b, c, d] = [baixo[i], baixo[i + 1], alto[i + 1], alto[i]]; M.face(cor, [q(a, 1), q(b, 1), q(c, 1), q(d, 1)]); M.face(cor, [q(b, -1), q(a, -1), q(d, -1), q(c, -1)]); M.face(cor, [q(d, 1), q(c, 1), q(c, -1), q(d, -1)]); M.face(cor, [q(a, -1), q(b, -1), q(b, 1), q(a, 1)]); }
    M.face(cor, [q(baixo[0], -1), q(baixo[0], 1), q(alto[0], 1), q(alto[0], -1)]); M.face(cor, [q(baixo[n - 1], 1), q(baixo[n - 1], -1), q(alto[n - 1], -1), q(alto[n - 1], 1)]); return M.fim();
  }

  // ---------- fecho lateral ----------
  // contorno da parede: sobe de [-1, 0] até a cumeeira em x = 1. Com janela, metade do vão fica em cada lado e as duas metades se completam
  function meiaJanela(o, { w, y0, y1 }) {
    const e = o.est, c = e.c, arco = (r, dy = 0) => Array.from({ length: 6 }, (_, i) => { const a = i / 5 * G; return [1 - Math.cos(a) * r, y1 + dy + Math.sin(a) * r]; });
    placa(o, [[1, y0], ...arco(w).reverse(), [1 - w, y0]], 0.05, c.vidro, { luz: e.acesa, base: c.vidro2 });
    placa(o, [[1, y0 - 0.09], [1, y0], [1 - w, y0], ...arco(w), ...arco(w + 0.1).reverse(), [1 - w - 0.1, y0 - 0.09]], e.esp + 0.12, c.moldura);
    o.por(new T.BoxGeometry(w, 0.06, 0.12), c.moldura, { x: 1 - w / 2, y: y1 }).por(new T.BoxGeometry(0.06, y1 + w - y0, 0.12), c.moldura, { x: 0.97, y: (y1 + w + y0) / 2 });
    if (e.acesa) o.brilhos.push([1, (y0 + y1 + w) / 2, 0.3, 1.5]);
  }
  function parede(o, topo, janela) {
    const e = o.est, pts = [[1, 0]]; if (janela) { const { w, y0, y1 } = janela; pts.push([1, y0], [1 - w, y0]); for (let i = 0; i <= 5; i++) { const a = i / 5 * G; pts.push([1 - Math.cos(a) * w, y1 + Math.sin(a) * w]); } }
    o.chapa([...pts, ...[...topo].reverse()], e.esp, e.c.empena, { base: e.c.parede2, bisel: 0.005 }); o.por(new T.BoxGeometry(2, 0.09, e.esp + 0.1), e.c.viga); /* tapa a emenda com a parede de baixo */ if (janela) meiaJanela(o, janela);
  }
  const passos = (l, de, ate, n) => [...new Set([...Array.from({ length: n + 1 }, (_, i) => de + (ate - de) * i / n), ...(l.quinas || [])])].sort((a, b) => a - b);
  const deLado = ([z, y]) => [-z, y];
  function lateral(nome, janela, extra) {
    const l = LINHAS[nome], n = l.normal ? 10 : l.ergue ? 8 : 5;
    return o => {
      const c = o.est.c, topo = passos(l, 0, 1, n).map(t => deLado(perfil(o, l, t, 0.05)));
      parede(o, topo, janela);
      const ts = passos(l, l.p, 1, n), sobra = l.pele ? 0.06 : 0.13; tira(o, ts.map(t => deLado(perfil(o, l, t, l.normal ? 0 : -0.06))), ts.map(t => deLado(perfil(o, l, t, capa(l, t) + sobra))), l.pele ? 0.3 : 0.4, l.pele === 'palha' ? PALHA2 : c.beiral);
      if (extra) extra(o, l);
    };
  }

  // ---------- montagem de cada linha ----------
  const cruza = l => l.ergue ? (x, z) => 0.62 * Math.pow(Math.max(0, x + 1) / 2.56 * Math.max(0, z + 1) / 2.56, 2.4) : null;
  function linha(nome) {
    const l = LINHAS[nome], E = cruza(l), E2 = E && ((x, z) => E(z, -x)), P = {};
    P[nome] = o => { agua(o, l); cumeeira(o, l); if (l.caibros) { caibros(o, l, () => 1.01); frechal(o, l, -1, 1); } if (l.quinas) cinta(o, l, () => [-1, 1]); if (nome === 'turfa') matinho(o, l, () => [-1, 1], 1); };
    P[nome + 'canto'] = o => {
      agua(o, l, { faixa: z => [-1, z], ergue: E, pontas: false }); o.dentro({ ry: G }, () => agua(o, l, { faixa: z => [-z, 1], ergue: E2, pontas: false }));
      const f = espigao(o, l, E); if (!l.ergue) o.bola(raioCume(l) * 1.12, corCume(o, l), { x: -1, y: f.y, z: -1, lados: 8 });
      if (l.ergue) { o.por(new T.BoxGeometry(0.2, 0.3, 0.2), o.est.c.cumeeira, { x: -1, y: altura(o, l) + 0.12, z: -1 }).bola(0.13, o.est.c.telhas[0], { x: -1, y: altura(o, l) + 0.28, z: -1, lados: 8 }); caibros(o, l, z => z, E); frechal(o, l, -1, 1.13, E); o.dentro({ ry: G }, () => { caibros(o, l, z => 1.01, E2, z => -z); frechal(o, l, -1.13, 1, E2); }); }
      if (l.quinas) { cinta(o, l, z => [-1, z]); o.dentro({ ry: G }, () => cinta(o, l, z => [-z, 1])); }
      if (nome === 'turfa') { matinho(o, l, z => [-1, z], 2); o.dentro({ ry: G }, () => matinho(o, l, z => [-z, 1], 3)); }
    };
    P[nome + 'vale'] = o => {
      agua(o, l, { faixa: z => [z, 1], de: 0, pontas: false }); o.dentro({ ry: G }, () => agua(o, l, { faixa: z => [-1, -z], de: 0, pontas: false }));
      cumeeira(o, l); cumeeira(o, l, true); if (l.quinas) { cinta(o, l, z => [z, 1]); o.dentro({ ry: G }, () => cinta(o, l, z => [-1, -z])); }
    };
    return P;
  }
  function caibros(o, l, limite, E, inicio = () => -1.01) { // pontas de caibro embaixo do beiral
    const a = perfil(o, l, l.p + 0.02, TETO - 0.05), b = perfil(o, l, 0.02, TETO - 0.05), comp = Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (let x = -0.8; x < 1.3; x += 0.4) if (x < limite(b[0]) - 0.12 && x > inicio(b[0]) + 0.12) { const s = E ? (E(x, a[0]) + E(x, b[0])) / 2 : 0, d = E ? E(x, a[0]) - E(x, b[0]) : 0; o.por(new T.BoxGeometry(0.09, 0.08, comp), o.est.c.viga, { x, y: (a[1] + b[1]) / 2 + s, z: (a[0] + b[0]) / 2, rx: Math.atan2(b[1] - a[1] - d, a[0] - b[0]) }); }
  }
  function frechal(o, l, a, b, E) { // viga em cima da parede: fecha a fresta entre ela e o forro, que na quina levanta
    const M = new Malha(o), n = E ? 5 : 1, cor = o.est.c.viga; for (let i = 0; i < n; i++) for (const [z, s] of [[1.13, 1], [0.87, -1]]) { const x = [a + (b - a) * i / n, a + (b - a) * (i + 1) / n], y = x.map(v => perfil(o, l, (1 - z) / 2, TETO + 0.03)[1] + (E ? E(v, z) : 0)), q = [[x[0], -0.03, z], [x[1], -0.03, z], [x[1], y[1], z], [x[0], y[0], z]]; M.face(cor, s > 0 ? q : q.reverse()); }
    M.fim();
  }
  function cinta(o, l, faixa) { // moldura na dobra do telhado de celeiro
    const t = l.quinas[0], [z, y] = perfil(o, l, t, capa(l, t)), [a, b] = faixa(z); o.por(new T.BoxGeometry(b - a, 0.1, 0.16), o.est.transparente ? o.est.c.viga : o.est.c.cumeeira, { x: (a + b) / 2, y: y + 0.03, z: z + 0.02 });
  }
  function matinho(o, l, faixa, semente) { // tufos e florzinhas espalhados na grama
    const c = o.est.c; for (let i = 0; i < 9; i++) {
      const t = 0.0 + 0.92 * sorte(i, semente), [z, y] = perfil(o, l, t, capa(l, t) + 0.05), [a, b] = faixa(z), x = a + (b - a) * (0.06 + 0.88 * sorte(i + 7, semente)); if (b - a < 0.4) continue;
      if (i % 3) o.por(new T.ConeGeometry(0.07, 0.2, 4, 1, true), i % 2 ? c.folha2 : c.folha, { x, y: y + 0.07, z, base: c.folha }); else o.por(new T.OctahedronGeometry(0.055), i % 2 ? c.flor : c.flor2, { x, y: y + 0.09, z });
    }
  }

  // ---------- janela que sai do telhado ----------
  function lucarna(o, l, { zf, w, alto, bico }) {
    const e = o.est, c = e.c, sup = z => perfil(o, l, (1 - z) / 2, capa(l, (1 - z) / 2))[1], acha = y => { let a = -1, b = zf; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; sup(m) > y ? a = m : b = m; } return a; };
    const yb = sup(zf) - 0.05, y1 = yb + alto, y2 = y1 + bico, W = w / 2, F = zf + 0.14, fundo = y => Math.max(-0.98, acha(y) - 0.02), M = new Malha(o);
    for (const s of [-1, 1]) {
      placa(o, [[zf, yb], [zf, y1], [fundo(y1), y1]], 0.06, c.parede, { x: s * (W - 0.03), ry: -G, base: c.parede2 });
      const xe = s * (W + 0.13), ye = y1 - 0.13 / W * bico, r0 = [0, y2 + 0.08, F], r1 = [0, y2 + 0.08, fundo(y2 + 0.08)], q0 = [xe, ye + 0.08, F], q1 = [xe, ye + 0.08, fundo(ye + 0.08)], baixo = p => [p[0], p[1] - 0.09, p[2]], vira = v => s > 0 ? v : v.reverse();
      M.face(c.telhas[s > 0 ? 0 : 1], vira([q0, q1, r1, r0])); M.face(c.beiral2, vira([baixo(r0), baixo(r1), baixo(q1), baixo(q0)])); M.face(c.beiral, vira([baixo(q0), q0, r0, baixo(r0)])); M.face(c.beiral, vira([baixo(q0), baixo(q1), q1, q0]));
    }
    M.fim(); placa(o, [[-W, yb], [W, yb], [W, y1], [0, y2], [-W, y1]], 0.07, c.parede, { z: zf - 0.03, base: c.parede2 });
    const hv = alto * 0.8, jan = vao(w * 0.62, hv, Math.min(0.24, hv * 0.4), e.arco[1], yb + 0.12); placa(o, vao(w * 0.62 + 0.16, hv + 0.14, Math.min(0.28, hv * 0.45), e.arco[1], yb + 0.06), 0.08, c.moldura, { z: zf + 0.02 }); placa(o, jan, 0.05, c.vidro, { z: zf + 0.05, luz: e.acesa, base: c.vidro2 });
    o.por(new T.BoxGeometry(0.05, hv, 0.05), c.moldura, { y: yb + 0.12 + hv / 2, z: zf + 0.07 }).por(new T.BoxGeometry(w * 0.62, 0.05, 0.05), c.moldura, { y: yb + 0.12 + hv / 2, z: zf + 0.07 }).por(new T.BoxGeometry(w * 0.86, 0.08, 0.16), c.moldura2, { y: yb + 0.07, z: zf + 0.05 });
    const zr = fundo(y2 + 0.08); o.cil(0.06, 0.06, F - zr, c.cumeeira, { y: y2 + 0.1, z: (F + zr) / 2, rx: G, lados: 6 }); if (e.acesa) o.brilhos.push([0, yb + 0.12 + hv / 2, zf + 0.3, 1.3]);
    // por dentro o forro mostra a mesma janela acesa
    const D = new Malha(o), [ta, tb] = [(1 - zf) / 2 + 0.02, (1 - zf) / 2 + 0.24], qd = (x, t, d) => { const [z, y] = perfil(o, l, t, TETO - d); return [x, y, z]; }, v = W * 0.62; D.face(c.moldura, [qd(-v - 0.08, tb + 0.03, 0.02), qd(v + 0.08, tb + 0.03, 0.02), qd(v + 0.08, ta - 0.02, 0.02), qd(-v - 0.08, ta - 0.02, 0.02)]); D.fim();
    const V = new Malha(o); V.face(c.vidro, [qd(-v, tb, 0.035), qd(v, tb, 0.035), qd(v, ta, 0.035), qd(-v, ta, 0.035)]); V.fim({ luz: e.acesa });
  }

  // ---------- redondos ----------
  const quarto = (o, pts, cor, p = {}, n = 6) => o.por(new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), n, 0, G), cor, { x: -1, z: -1, ...p }); // um quarto de volta em torno do canto (-x, -z)
  function beiradaQuadrada(o, r) { // laje que completa o quadrado em volta do círculo
    const c = { ...o.est.c, beiral: o.est.c.laje || o.est.c.beiral }, M = new Malha(o), n = 10, h = 0.17, B = 2.14; const em = (a, d, y) => [-1 + Math.sin(a) * d, y, -1 + Math.cos(a) * d];
    for (let i = 0; i < n; i++) { const a = i / n * G, b = (i + 1) / n * G, ra = B / Math.max(Math.sin(a), Math.cos(a)), rb = B / Math.max(Math.sin(b), Math.cos(b)); M.face(c.beiral, [em(a, r, h), em(a, ra, h), em(b, rb, h), em(b, r, h)]); M.face(c.beiral, [em(a, ra, -0.02), em(b, rb, -0.02), em(b, rb, h), em(a, ra, h)]); M.face(c.beiral2, [em(b, r, 0.02), em(b, rb, -0.02), em(a, ra, -0.02), em(a, r, 0.02)]); }
    M.fim(); o.bola(0.17, c.cumeeira, { x: 0.86, y: 0.3, z: 0.86, lados: 8 }).por(new T.BoxGeometry(0.3, 0.1, 0.3), c.beiral, { x: 0.86, y: 0.2, z: 0.86 });
  }

  const N = {
    ...linha('alto'), altoempena: lateral('alto', { w: 0.32, y0: 0.7, y1: 1.3 }),
    altojanela(o) { N.alto(o); lucarna(o, LINHAS.alto, { zf: 0.62, w: 0.96, alto: 0.78, bico: 0.42 }); },
    altodegraus(o) { // frente em degraus, mais alta que o telhado
      const e = o.est, c = e.c, l = LINHAS.alto, n = 5, pts = [], alt = i => perfil(o, l, (i + 1) / n * 0.96, capa(l, 0.5))[1] + 0.22; for (let i = 0; i < n; i++) pts.push([-1 + 2 * i / n * 0.96, alt(i)], [-1 + 2 * (i + 1) / n * 0.96, alt(i)]);
      pts[pts.length - 1][0] = 1; parede(o, [[-1, 0], ...pts], { w: 0.32, y0: 0.7, y1: 1.3 });
      for (let i = 0; i < n; i++) { const x0 = pts[i * 2][0] - 0.06, x1 = i === n - 1 ? 1 : pts[i * 2 + 1][0]; o.por(new T.BoxGeometry(x1 - x0, 0.1, e.esp + 0.16), c.moldura2, { x: (x0 + x1) / 2, y: alt(i) + 0.05 }); }
      o.bola(0.13, c.moldura2, { x: 1, y: alt(n - 1) + 0.2, lados: 10 });
    },
    altosino(o) { // frente em sino, com voltas dos dois lados
      const c = o.est.c, topo = [[-1, 0], [-1, 0.62], [-0.86, 0.64], [-0.74, 0.76], [-0.62, 1.02], [-0.5, 1.4], [-0.34, 1.78], [-0.08, 2.04], [0.2, 2.16], [0.3, 2.42], [0.34, 2.8], [0.36, 3.18], [0.5, 3.2], [0.62, 3.42], [0.8, 3.56], [1, 3.6]]; parede(o, topo, { w: 0.32, y0: 0.7, y1: 1.3 });
      const g = topo.slice(1).map((p, i, a) => { const q = a[Math.max(0, i - 1)], r = a[Math.min(a.length - 1, i + 1)], m = Math.hypot(r[0] - q[0], r[1] - q[1]); return [p[0] - (r[1] - q[1]) / m * 0.12, p[1] + (r[0] - q[0]) / m * 0.12]; }); g[g.length - 1][0] = 1; tira(o, topo.slice(1), g, o.est.esp + 0.18, c.moldura2);
      o.bola(0.17, c.moldura2, { x: -0.92, y: 0.8, lados: 10, sz: 1.4 }).bola(0.15, c.moldura2, { x: 0.2, y: 2.36, lados: 10, sz: 1.4 }).por(new T.BoxGeometry(0.74, 0.1, o.est.esp + 0.24), c.moldura2, { x: 0.66, y: 3.2 }).bola(0.13, c.metal, { x: 1, y: 3.84, lados: 10 });
    },

    ...linha('celeiro'), celeiroempena: lateral('celeiro', { w: 0.4, y0: 0.5, y1: 1.05 }),
    celeirojanela(o) { N.celeiro(o); lucarna(o, LINHAS.celeiro, { zf: 0.86, w: 1.04, alto: 1.02, bico: 0.34 }); },

    ...linha('virado'),
    viradoempena: lateral('virado', null, (o, l) => { // tábua recortada pendurada na ponta e treliça de madeira
      const c = o.est.c; for (const x of [0.1, 0.4, 0.7]) { const y = perfil(o, l, (x + 1) / 2)[1]; o.por(new T.BoxGeometry(0.07, y, o.est.esp + 0.07), c.viga, { x, y: y / 2 }); } o.por(new T.BoxGeometry(1.5, 0.09, o.est.esp + 0.09), c.viga, { x: 0.25, y: 0.09 }).por(new T.BoxGeometry(0.95, 0.07, o.est.esp + 0.08), c.viga, { x: 0.52, y: 0.62 });
      placa(o, [[1, 1.86], [1, 1.16], [0.88, 1.3], [0.74, 1.3], [0.76, 1.46], [0.88, 1.56]], 0.5, c.moldura2); o.bola(0.16, c.cumeeira, { x: 1, y: altura(o, l) + 0.26, sz: 1.6, lados: 10 });
    }),

    ...linha('colmo'), colmoempena: lateral('colmo', { w: 0.3, y0: 0.55, y1: 0.95 }),
    ...linha('turfa'), turfaempena: lateral('turfa', null, (o, l) => { // tábuas cruzadas na ponta, como nas casas de turfa
      const c = o.est.c; for (const s of [-1, 1]) o.por(new T.BoxGeometry(0.12, 0.62, 0.08), c.beiral, { x: 1, y: altura(o, l) + 0.2, z: s * 0.05, rz: s * 0.62 }); }),

    abobada(o) { const l = LINHAS.abobada; agua(o, l); o.por(new T.BoxGeometry(2, 0.17, 0.26), o.est.c.beiral, { y: 0.06, z: 1.08 }).cil(0.1, 0.1, 2, o.est.c.cumeeira, { y: altura(o, l) + 0.02, z: -1, rz: G, lados: 8 }); },
    abobadaempena: lateral('abobada', { w: 0.62, y0: 0.32, y1: 0.72 }),
    domo(o) {
      const c = o.est.c, l = LINHAS.abobada; beiradaQuadrada(o, 1.98); agua(o, l, { roda: true, nc: Math.max(4, Math.round((peleDe(o, l).colunas || o.est.colunas) * 0.9)) });
      quarto(o, [[0.34, 0], [0.34, 0.08], [0.25, 0.12], [0.25, 0.44], [0.36, 0.47], [0.3, 0.62], [0.14, 0.8], [0.03, 0.9]], c.moldura2, { y: altura(o, l) - 0.05 }, 4); quarto(o, [[0.0, -0.1], [0.1, 0], [0, 0.1]], c.metal, { y: altura(o, l) + 0.92 }, 3);
    },
    bulbo(o) {
      const c = o.est.c, l = LINHAS.bulbo; beiradaQuadrada(o, 1.86); quarto(o, [[1.9, 0.1], [1.9, 0.44], [1.98, 0.48], [1.98, 0.56]], c.parede, { base: c.parede2 }, 8); quarto(o, [[1.8, 0.56], [1.8, 0.03], [1.9, 0.03]], c.beiral2, {}, 8); // a aba de baixo fecha o anel entre o tambor e a laje
      for (const a of [0.2, 0.5, 0.8]) o.por(new T.BoxGeometry(0.36, 0.2, 0.05), c.vidro, { x: -1 + Math.sin(a * G) * 1.885, z: -1 + Math.cos(a * G) * 1.885, y: 0.3, ry: a * G, luz: o.est.acesa });
      agua(o, l, { roda: true, nc: 6 }); quarto(o, [[0.13, 0], [0.16, 0.08], [0.05, 0.16], [0.05, 0.4], [0.14, 0.5], [0.14, 0.58], [0.02, 0.72], [0.01, 1.1]], c.metal, { y: 4.12 }, 3);
    },

    serra(o) { // uma água só com a parede do fundo em vidro: sozinha é meia-água, em fila é galpão, de costas é telhado borboleta
      const e = o.est, c = e.c, l = LINHAS.serra, y = 1.25; agua(o, l); o.por(new T.BoxGeometry(2, 0.13, 0.2), c.viga, { y: 0.07, z: 1.02 });
      o.por(new T.BoxGeometry(1.9, y - 0.2, 0.04), c.vidro, { y: y / 2, z: -0.95, luz: e.acesa, base: c.vidro2 }); for (const v of [0.06, y - 0.06]) o.por(new T.BoxGeometry(2, 0.14, 0.14), c.moldura, { y: v, z: -0.95 }); for (const x of [-0.97, -0.33, 0.33, 0.97]) o.por(new T.BoxGeometry(0.07, y, 0.11), c.moldura, { x, y: y / 2, z: -0.95 }); o.por(new T.BoxGeometry(2, 0.16, 0.06), c.beiral, { y: perfil(o, l, l.fim, 0.05)[1], z: perfil(o, l, l.fim)[0] });
      if (e.acesa) o.brilhos.push([0, y / 2, -1.15, 1.6]);
    },
    serraempena: lateral('serra'),
    agulha(o) { // ponta de igreja e de castelo, com a saia aberta
      const l = LINHAS.agulha, c = o.est.c; for (let g = 0; g < 4; g++) o.dentro({ ry: g * G }, () => { agua(o, l, { faixa: z => [-z, z], pontas: false }); espigao(o, l, null, 0.97, 1); });
      o.torno([[0, 0], [0.16, 0.02], [0.1, 0.16], [0, 0.24]], c.cumeeira, { y: 3.48, lados: 8 }).cil(0.022, 0.03, 0.8, c.metal, { y: 4.0, lados: 6 }).bola(0.09, c.metal, { y: 3.84, lados: 8 }).placaVento();
    },
  };
  Pecas.Obra.prototype.placaVento = function () { return placa(this, [[-0.34, 0], [-0.2, 0.08], [-0.34, 0.16], [0.16, 0.12], [0.16, 0.2], [0.36, 0.08], [0.16, -0.04], [0.16, 0.04]], 0.03, this.est.c.metal, { y: 4.14 }); };
  Object.assign(FORMAS, N);

  // ---------- registro ----------
  Object.assign(PECAS, {
    alto: 'Telhado alto', altojanela: 'Alto com janela', altocanto: 'Canto alto', altovale: 'Canto de dentro alto', altoempena: 'Lateral alta', altodegraus: 'Frente em degraus', altosino: 'Frente em sino',
    celeiro: 'Telhado de celeiro', celeirojanela: 'Celeiro com janela', celeirocanto: 'Canto de celeiro', celeirovale: 'Canto de dentro', celeiroempena: 'Lateral de celeiro',
    serra: 'Dente de serra', serraempena: 'Lateral da serra', agulha: 'Agulha',
    virado: 'Beiral virado', viradocanto: 'Canto virado', viradovale: 'Canto de dentro virado', viradoempena: 'Lateral virada',
    colmo: 'Palha fofa', colmocanto: 'Canto de palha', colmovale: 'Canto de dentro de palha', colmoempena: 'Lateral de palha',
    turfa: 'Telhado de grama', turfacanto: 'Canto de grama', turfavale: 'Canto de dentro de grama', turfaempena: 'Lateral de grama',
    abobada: 'Abóbada', abobadaempena: 'Lateral da abóbada', domo: 'Quarto de domo', bulbo: 'Quarto de bulbo',
  });
  const retos = ['alto', 'altojanela', 'altocanto', 'altovale', 'altoempena', 'altodegraus', 'altosino', 'celeiro', 'celeirojanela', 'celeirocanto', 'celeirovale', 'celeiroempena', 'serra', 'serraempena', 'agulha'];
  const curvos = ['virado', 'viradocanto', 'viradovale', 'viradoempena', 'colmo', 'colmocanto', 'colmovale', 'colmoempena', 'turfa', 'turfacanto', 'turfavale', 'turfaempena', 'abobada', 'abobadaempena', 'domo', 'bulbo'], todos = [...retos, ...curvos];
  CATEGORIAS.splice(CATEGORIAS.findIndex(c => c.nome === 'Telhado') + 1, 0, { nome: 'Pontudos', pecas: retos, dentroDe: 'Telhado' }, { nome: 'Curvos', pecas: curvos, dentroDe: 'Telhado' });
  Pecas.ESTRUTURA.push(...todos);
  const EXTRA = { domo: 'canto', bulbo: 'canto', agulha: 'piramide', altodegraus: 'empena', altosino: 'empena' };
  for (const t of todos) {
    const como = EXTRA[t] || (/empena$/.test(t) ? 'empena' : /canto$/.test(t) ? 'canto' : /vale$/.test(t) ? 'vale' : 'telhado');
    Pecas.IGUAIS[t] = como; if (como !== 'empena') Pecas.FAMILIAS[t] = 't'; Pecas.ALTURAS[t] = 0.75;
  }
  Pecas.TELHADOS_NOVOS = todos; // o giro faz parte do desenho em todos, menos na agulha
  Pecas.COM_CHAMINE = ['alto', 'turfa', 'colmo'];

  // ---------- matriz formato x material ----------
  // cada formato é o jogo de peças que fecha uma casa; cada material tem 3, na ordem de Pecas.ACABAMENTOS. O menu mostra esses primeiro
  const jogo = (n, ...x) => [n, n + 'canto', n + 'vale', n + 'empena', ...x];
  const F = Pecas.FORMATOS = {
    comum: { nome: 'Duas águas', pecas: ['telhado', 'canto', 'vale', 'empena'] }, vidraca: { nome: 'Estufa', pecas: ['telhado', 'canto', 'vale', 'empena'] },
    alto: { nome: 'Alto', pecas: jogo('alto', 'altojanela') }, degraus: { nome: 'Frente em degraus', pecas: ['alto', 'altodegraus', 'altojanela', 'altocanto', 'altovale'] }, sino: { nome: 'Frente em sino', pecas: ['alto', 'altosino', 'altojanela', 'altocanto', 'altovale'] },
    celeiro: { nome: 'Celeiro', pecas: jogo('celeiro') }, mansarda: { nome: 'Mansarda de quatro lados', pecas: ['celeirojanela', 'celeirocanto', 'celeiro', 'celeirovale'] },
    serra: { nome: 'Dente de serra', pecas: ['serra', 'serraempena'] }, borboleta: { nome: 'Borboleta', pecas: ['serra', 'serraempena'] }, agulha: { nome: 'Agulha', pecas: ['agulha'] }, cone: { nome: 'Cone de torre', pecas: ['cone'] },
    virado: { nome: 'Beiral virado', pecas: jogo('virado') }, pagode: { nome: 'Pagode', pecas: ['pagode'] }, colmo: { nome: 'Palha fofa', pecas: jogo('colmo') }, palhaponta: { nome: 'Palha em ponta', pecas: ['palhaponta'] },
    turfa: { nome: 'Grama', pecas: jogo('turfa') }, abobada: { nome: 'Abóbada', pecas: ['abobada', 'abobadaempena', 'domo'] }, domo: { nome: 'Domo', pecas: ['domo', 'abobada', 'abobadaempena'] }, bulbo: { nome: 'Bulbo', pecas: ['bulbo'] }, cupula: { nome: 'Cúpula', pecas: ['cupula'] }, cebola: { nome: 'Cebola', pecas: ['cebola'] },
  };
  Pecas.TELHADOS_DO_MATERIAL = [
    ['comum', 'celeiro', 'borboleta'], ['comum', 'colmo', 'turfa'], ['virado', 'pagode', 'comum'], ['serra', 'abobada', 'celeiro'], // Madeira, Pedra, Oriental, Ferro
    ['degraus', 'sino', 'serra'], ['vidraca', 'abobada', 'domo'], ['alto', 'agulha', 'cone'], ['colmo', 'palhaponta', 'abobada'], // Tijolinho, Vidro, Medieval, Bambu
    ['turfa', 'alto', 'colmo'], ['abobada', 'cupula', 'comum'], ['mansarda', 'domo', 'bulbo'], ['bulbo', 'cebola', 'comum'], // Toras, Barro, Mármore, Azulejo
  ];
  Pecas.telhadosDe = m => [...new Set((Pecas.TELHADOS_DO_MATERIAL[m] || Pecas.TELHADOS_DO_MATERIAL[0]).flatMap(f => F[f].pecas))];
})();
