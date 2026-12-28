// Casa leve para a cidade: a obra pronta deixa de ser uma pilha de peças e vira uma malha só, sem o que ninguém vê de fora.
// Carregar logo depois de three.js e ANTES de pecas.js: as formas passam a pedir cilindros, esferas e tubos por aqui, e só no modo leve eles saem com menos lados.
// Leve.assar(pecas, est, nivel) -> { geo, caixa, tri, ms }   nivel 1 = passeio, 2 = mapa
// A receita de cada peça é a mesma do jogo; muda só o capricho. Peça, telhado ou cor nova funciona sem mexer neste arquivo.
(function () {
  const O = THREE, ESC = 256; // posições em inteiro, 1/256 de metro
  let modo = 0;
  const lados = (n, r) => !modo ? n : Math.min(n, modo === 1 ? r < 0.1 ? 5 : r < 0.4 ? 8 : 14 : r < 0.4 ? 4 : 8);
  const raioDe = pts => pts.reduce((m, p) => Math.max(m, p.x), 0);
  // tira os pontos que quase não mudam a curva
  function enxuga(pts, folga) {
    if (pts.length < 4) return pts; const X = p => p.x ?? p[0], Y = p => p.y ?? p[1], fica = new Set([0, pts.length - 1]), fila = [[0, pts.length - 1]];
    const fecha = Math.hypot(X(pts[0]) - X(pts[pts.length - 1]), Y(pts[0]) - Y(pts[pts.length - 1])) < 0.2; if (fecha) { const m = pts.length >> 1; fica.add(m); fila.splice(0, 1, [0, m], [m, pts.length - 1]); }
    while (fila.length) { const [a, b] = fila.pop(); let pior = folga, qual = -1; const dx = X(pts[b]) - X(pts[a]), dy = Y(pts[b]) - Y(pts[a]), L = Math.hypot(dx, dy);
      for (let i = a + 1; i < b; i++) { const ex = X(pts[i]) - X(pts[a]), ey = Y(pts[i]) - Y(pts[a]), d = L < 1e-6 ? Math.hypot(ex, ey) : Math.abs(ex * dy - ey * dx) / L; if (d > pior) { pior = d; qual = i; } }
      if (qual >= 0) { fica.add(qual); fila.push([a, qual], [qual, b]); } }
    return [...fica].sort((a, b) => a - b).map(i => pts[i]);
  }
  const folga = () => modo === 1 ? 0.03 : 0.09;
  window.THREE = { ...O,
    CylinderGeometry: class extends O.CylinderGeometry { constructor(a = 1, b = 1, h = 1, n = 32, m = 1, ...r) { super(a, b, h, lados(n, Math.max(a, b)), modo ? 1 : m, ...r); } },
    SphereGeometry: class extends O.SphereGeometry { constructor(r = 1, a = 32, b = 16, ...q) { super(r, modo ? Math.min(a, modo === 1 ? r < 0.15 ? 5 : r < 0.5 ? 8 : 12 : 5) : a, modo ? Math.min(b, modo === 1 ? r < 0.15 ? 3 : r < 0.5 ? 5 : 8 : 3) : b, ...q); } },
    LatheGeometry: class extends O.LatheGeometry { constructor(p, n = 12, ...r) { super(modo && p ? enxuga(p, folga()) : p, p ? lados(n, raioDe(p)) : n, ...r); } },
    TorusGeometry: class extends O.TorusGeometry { constructor(r = 1, t = 0.4, a = 12, b = 48, ...q) { super(r, t, modo ? Math.min(a, 4) : a, modo ? Math.min(b, modo === 1 ? 14 : 8) : b, ...q); } },
    TubeGeometry: class extends O.TubeGeometry { constructor(c, n = 64, r = 1, a = 8, f) { super(c, modo ? Math.min(n, modo === 1 ? 10 : 5) : n, r, modo ? Math.min(a, 4) : a, f); } },
    CapsuleGeometry: class extends O.CapsuleGeometry { constructor(r, h, a, b, ...q) { super(r, h, modo ? 2 : a, modo ? 6 : b, ...q); } },
    CircleGeometry: class extends O.CircleGeometry { constructor(r = 1, n = 32, ...q) { super(r, lados(n, r), ...q); } },
  };
  const T = window.THREE;

  let ObraLeve, pad0;
  function preparar() {
    if (ObraLeve) return; const { Obra, Relevo } = Pecas;
    ObraLeve = class extends Obra {
      por(g, cor, o = {}) {
        // enfeite pequeno demais para aparecer naquela distância nem entra
        if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, d = [(b.max.x - b.min.x) * (o.sx || 1), (b.max.y - b.min.y) * (o.sy || 1), (b.max.z - b.min.z) * (o.sz || 1)].sort((x, y) => y - x);
        if (d[0] < (modo === 1 ? 0.1 : 0.34) || d[1] < (modo === 1 ? 0.02 : 0.09)) return this;
        return super.por(g, cor, o);
      }
      bloco(w, h, d, cor, o = {}) { return this.por(new T.BoxGeometry(w, h, d), cor, o); }
      chapa(p, e, cor, o = {}) { return super.chapa(enxuga(p, folga()), e, cor, { ...o, bisel: 0, furo: o.furo && enxuga(o.furo, folga()) }); }
    };
    // tijolo, pedra e escama: só a face da frente, sem a beirada macia
    pad0 = Relevo.prototype.pad;
    Relevo.prototype.pad = function (q, cor, alt = 0.025, b = 0.03, z0 = 0) {
      if (!modo) return pad0.call(this, q, cor, alt, b, z0);
      const cx = q.reduce((s, p) => s + p[0], 0) / q.length, cy = q.reduce((s, p) => s + p[1], 0) / q.length, enc = (v, c) => v + Math.sign(c - v) * Math.min(Math.abs(c - v) * 0.4, b * 0.3);
      return this.plano(q.map(p => [enc(p[0], cx), enc(p[1], cy)]), cor, z0 + alt);
    };
  }
  // telha de capa e canal: duas abas e a boca, 5 triângulos no lugar de 36
  function telhaLeve(o, w, h, cor, p) {
    const a = w * 0.5, y = w * 0.24, z = h / 2, N = 0.62, C = 0.78, g = new T.BufferGeometry(), v = [], n = [], P = (x, yy, zz, nx, ny, nz = 0) => { v.push(x, yy, zz); n.push(nx, ny, nz); };
    for (const s of [-1, 1]) { const q = [[s * a, 0, z, s * N, C], [0, y, z, 0, 1], [0, y, -z, 0, 1], [s * a, 0, -z, s * N, C]]; for (const k of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) P(...q[k]); }
    P(-a, 0, z, 0, 0.3, 0.95); P(a, 0, z, 0, 0.3, 0.95); P(0, y, z, 0, 0.3, 0.95);
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); o.por(g, cor, p);
  }
  function estLeve(est) {
    const e = { ...est, seg: 0, raio: 0, bisel: 0, contorno: null };
    if (modo === 2) { delete e.painel; e.fiadas = Math.min(4, e.fiadas); e.colunas = 2; e.tabuas = 1; e.floreira = false; e.c = { ...e.c, beiral2: e.c.telhas[0] }; } // de longe a tábua embaixo da telha pega a cor do telhado
    if (modo === 2) e.telha = (o, w, h, cor, p) => { const g = new T.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); o.por(g, cor, p); };
    else if (est.telha === ESTILO.telha || est.curvo === 'ferro') e.telha = telhaLeve;
    return e;
  }

  // ---------- montar ----------
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]], BORDA = new Set(), { round, floor } = Math;
  const prepararBordas = () => { if (!BORDA.size) for (const t of ['parede', 'porta', 'janela', 'portao', 'cerca', 'empena', 'rampa', 'rampainv', ...(Pecas.PAREDES_NOVAS || []), ...(Pecas.CERCAS_NOVAS || [])]) BORDA.add(t); };
  function lugar(p, agua) { // o mesmo do motor, para terreno plano
    const { S, H, F } = Pecas, f = (Pecas.FAMILIAS || {})[p.t], b = BORDA.has(p.t) || f === 'a', v = [(p.i + 0.5) * S, p.l < 0 ? 0 : F + p.l * H, (p.k + 0.5) * S];
    if (['fundacao', 'fundtri', 'meiabase', 'palafita', 'casco', 'cascoproa', 'degrau'].includes(p.t)) v[1] = 0;
    if (p.t === 'pilar' || f === 'p') { v[0] = p.i * S; v[2] = p.k * S; }
    if (p.l < 0 && f === 'v') v[1] = agua && agua.has(p.i + ',' + p.k) ? 0.12 : 0.05;
    if (b) { v[0] += DIR[p.r][0]; v[2] += DIR[p.r][1]; }
    return v;
  }
  const moldes = new Map();
  function molde(est, t, m, nivel) {
    let porEst = moldes.get(est); if (!porEst) moldes.set(est, porEst = new Map()); const ch = t + ',' + m + ',' + nivel; if (porEst.has(ch)) return porEst.get(ch);
    modo = nivel; let r; try { const o = new ObraLeve(estLeve(Pecas.comAcabamento(est, m))); Pecas.FORMAS[t](o); r = o.geos(); } finally { modo = 0; }
    porEst.set(ch, r); return r;
  }
  const CEU = new O.Color('#dff2ff');
  function juntar(pecas, est, nivel, agua) { // tudo em listas simples: posição, normal, cor e "é luz"
    let n = 0; const ms = pecas.map(p => { const g = molde(est, p.t, p.m, nivel); for (const q of [g.corpo, g.luz, g.vidro]) if (q) n += q.attributes.position.count; return [p, g]; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cor = new Float32Array(n * 3), luz = new Uint8Array(n); let j = 0;
    for (const [p, g] of ms) {
      const [x, y, z] = lugar(p, agua), s = [0, 1, 0, -1][p.r], c = [1, 0, -1, 0][p.r];
      for (const tipo of ['corpo', 'luz', 'vidro']) { const q = g[tipo]; if (!q) continue; const P = q.attributes.position.array, N = q.attributes.normal.array, C = q.attributes.color.array;
        for (let i = 0; i < P.length; i += 3, j++) { const a = j * 3; pos[a] = P[i] * c + P[i + 2] * s + x; pos[a + 1] = P[i + 1] + y; pos[a + 2] = P[i + 2] * c - P[i] * s + z; nor[a] = N[i] * c + N[i + 2] * s; nor[a + 1] = N[i + 1]; nor[a + 2] = N[i + 2] * c - N[i] * s;
          if (tipo === 'vidro') { cor[a] = C[i] * 0.55 + CEU.r * 0.45; cor[a + 1] = C[i + 1] * 0.55 + CEU.g * 0.45; cor[a + 2] = C[i + 2] * 0.55 + CEU.b * 0.45; } else { cor[a] = C[i]; cor[a + 1] = C[i + 1]; cor[a + 2] = C[i + 2]; }
          luz[j] = tipo === 'luz' ? 1 : 0; } }
    }
    return { pos, nor, cor, luz, n };
  }

  // ---------- o que se vê de fora ----------
  // Fotografa a casa em volta, sem placa de vídeo, só para saber que triângulo aparece. Quem não aparece em foto nenhuma sai.
  function direcoes(nivel) { const d = [], poe = (n, grau, giro = 0) => { for (let i = 0; i < n; i++) { const a = (i + giro) / n * Math.PI * 2, e = grau * Math.PI / 180; d.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]); } };
    if (nivel === 1) { poe(12, 4); poe(6, -9, 0.5); poe(8, 26, 0.5); poe(6, 55); } else { poe(12, 24); poe(8, 50, 0.5); } d.push([0.01, 1, 0.01]); return d; }
  function* olhar(m, nivel, N) {
    const { pos, n } = m, nt = n / 3, viu = new Uint32Array(nt), z = new Float32Array(N * N), id = new Int32Array(N * N), U = new Float32Array(n), V = new Float32Array(n), W = new Float32Array(n);
    for (const [wx, wy, wz] of direcoes(nivel)) {
      const l = Math.hypot(wx, wz), ux = wz / l, uz = -wx / l, vx = wy * uz, vy = wz * ux - wx * uz, vz = -wy * ux; // u para a direita, v para cima, w para a câmera
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let i = 0, a = 0; i < n; i++, a += 3) { const x = pos[a], y = pos[a + 1], q = pos[a + 2], u = x * ux + q * uz, v = x * vx + y * vy + q * vz; U[i] = u; V[i] = v; W[i] = x * wx + y * wy + q * wz; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      const k = (N - 2) / Math.max(u1 - u0, v1 - v0); z.fill(-1e9); id.fill(-1);
      for (let t = 0, i = 0; t < nt; t++, i += 3) {
        const ax = (U[i] - u0) * k + 1, ay = (V[i] - v0) * k + 1, bx = (U[i + 1] - u0) * k + 1, by = (V[i + 1] - v0) * k + 1, cx = (U[i + 2] - u0) * k + 1, cy = (V[i + 2] - v0) * k + 1, area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (area <= 1e-6) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(N - 1, floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(N - 1, floor(Math.max(ay, by, cy) - 0.5)); if (x0 > x1 || y0 > y1) continue;
        const i1 = 1 / area, e0x = -(cy - by) * i1, e0y = (cx - bx) * i1, e1x = -(ay - cy) * i1, e1y = (ax - cx) * i1, wa = W[i], wb = W[i + 1], wc = W[i + 2];
        for (let y = y0; y <= y1; y++) { const py = y + 0.5, r0 = e0y * (py - by) - e0x * bx, r1 = e1y * (py - cy) - e1x * cx; let q = y * N + x0;
          for (let x = x0; x <= x1; x++, q++) { const px = x + 0.5, a = r0 + e0x * px, b = r1 + e1x * px, c = 1 - a - b; if (a < -1e-5 || b < -1e-5 || c < -1e-5) continue; const w = a * wa + b * wb + c * wc; if (w > z[q] + 1e-4) { z[q] = w; id[q] = t; } } }
      }
      for (let q = 0; q < id.length; q++) if (id[q] >= 0) viu[id[q]]++;
      yield;
    }
    return viu;
  }

  // ---------- malha final, compacta: 16 bytes por vértice ----------
  function fechar(m, viu, minimo, chao) {
    const { pos, nor, cor, luz, n } = m, P = [], Nn = [], C = [], idx = [], mapa = new Map(), cx = new O.Box3(), v = new O.Vector3(), s = new O.Color();
    for (let t = 0; t < n; t += 3) {
      if (viu && viu[t / 3] < minimo) continue; if (pos[t * 3 + 1] <= chao && pos[t * 3 + 4] <= chao && pos[t * 3 + 7] <= chao) continue;
      const ids = []; for (let i = t; i < t + 3; i++) { const a = i * 3, x = round(pos[a] * ESC), y = round(pos[a + 1] * ESC), z = round(pos[a + 2] * ESC), e = round(nor[a] * 15), f = round(nor[a + 1] * 15), g = round(nor[a + 2] * 15);
        const r = round(Math.min(1, cor[a]) ** 0.5 * 63), h = round(Math.min(1, cor[a + 1]) ** 0.5 * 63), b = round(Math.min(1, cor[a + 2]) ** 0.5 * 63), ch = `${x},${y},${z},${e},${f},${g},${r},${h},${b},${luz[i]}`; let q = mapa.get(ch);
        if (q === undefined) { mapa.set(ch, q = P.length / 4); P.push(x, y, z, 0); Nn.push(round(nor[a] * 127), round(nor[a + 1] * 127), round(nor[a + 2] * 127), 0); C.push(round((r / 63) ** 2 * 255), round((h / 63) ** 2 * 255), round((b / 63) ** 2 * 255), luz[i] ? 0 : 255); cx.expandByPoint(v.set(x / ESC, y / ESC, z / ESC)); }
        ids.push(q); }
      if (ids[0] !== ids[1] && ids[1] !== ids[2] && ids[0] !== ids[2]) idx.push(...ids);
    }
    return { p: new Int16Array(P), n: new Int8Array(Nn), c: new Uint8Array(C), i: P.length / 4 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), caixa: cx };
  }
  // o tamanho de verdade (1/256) entra pela malha: use Leve.malha
  function geometria(d) {
    const g = new O.BufferGeometry(); g.setAttribute('position', new O.BufferAttribute(d.p, 4)); g.setAttribute('normal', new O.BufferAttribute(d.n, 4, true)); g.setAttribute('color', new O.BufferAttribute(d.c, 4, true)); g.setIndex(new O.BufferAttribute(d.i, 1));
    g.boundingBox = new O.Box3(d.caixa.min.clone().multiplyScalar(ESC), d.caixa.max.clone().multiplyScalar(ESC)); g.boundingSphere = g.boundingBox.getBoundingSphere(new O.Sphere()); return g;
  }
  const arruma = p => Array.isArray(p) ? { t: p[0], i: p[1], k: p[2], l: p[3], r: p[4], m: p[5] || 0 } : p;
  function* fornada(pecas, est, nivel, o) {
    preparar(); prepararBordas();
    const t0 = performance.now(), m = juntar(pecas.map(arruma), est, nivel, o.agua), t1 = performance.now(), viu = o.inteira ? null : yield* olhar(m, nivel, o.fina || (nivel === 1 ? 384 : 224)), t2 = performance.now(), d = fechar(m, viu, o.minimo ?? (nivel === 1 ? 2 : 5), o.chao ?? 0.005), t3 = performance.now();
    return { ...d, tri: d.i.length / 3, antes: m.n / 3, ms: [t1 - t0, t2 - t1, t3 - t2].map(round) };
  }
  const assar = (pecas, est, nivel = 1, o = {}) => { const f = fornada(pecas, est, nivel, o); let r; do r = f.next(); while (!r.done); return r.value; };
  // a casa do próprio jogador é assada no aparelho, uma foto por vez, para a tela não travar
  async function assarAosPoucos(pecas, est, nivel = 1, o = {}) { const f = fornada(pecas, est, nivel, o); let r = f.next(); while (!r.done) { const a = performance.now(); do r = f.next(); while (!r.done && performance.now() - a < 8); await new Promise(ok => setTimeout(ok, 8)); } return r.value; }

  // ---------- arquivo ----------
  // LEVE1, depois 4 números (vértices, índices, bytes por índice, 0), caixa em 6 números, posições (3 x int16), normais (3 x int8), cores (4 x uint8), índices. Cada coluna em seguida: comprime melhor
  function gravar(d) {
    const nv = d.p.length / 4, ni = d.i.length, bi = d.i.BYTES_PER_ELEMENT, b = new Uint8Array(40 + nv * 13 + ni * bi), dv = new DataView(b.buffer); [nv, ni, bi, 0].forEach((v, j) => dv.setUint32(j * 4, v, true)); [...d.caixa.min.toArray(), ...d.caixa.max.toArray()].forEach((v, j) => dv.setFloat32(16 + j * 4, v, true)); let q = 40;
    for (let e = 0; e < 3; e++) { let a = 0; for (let j = 0; j < nv; j++) { const v = d.p[j * 4 + e], x = (v - a) & 65535; a = v; b[q + j] = x & 255; b[q + nv + j] = x >> 8; } q += nv * 2; }
    for (let e = 0; e < 3; e++) for (let j = 0; j < nv; j++) b[q++] = d.n[j * 4 + e] & 255;
    for (let e = 0; e < 4; e++) for (let j = 0; j < nv; j++) b[q++] = d.c[j * 4 + e];
    let a = 0; const m = bi === 2 ? 65535 : 0xffffffff; for (let j = 0; j < ni; j++) { const x = ((d.i[j] - a) & m) >>> 0; a = d.i[j]; for (let y = 0; y < bi; y++) b[q + j + y * ni] = (x >>> (8 * y)) & 255; } return b;
  }
  function ler(buf) {
    const b = new Uint8Array(buf), dv = new DataView(b.buffer, b.byteOffset), nv = dv.getUint32(0, true), ni = dv.getUint32(4, true), bi = dv.getUint32(8, true), f = j => dv.getFloat32(16 + j * 4, true), d = { p: new Int16Array(nv * 4), n: new Int8Array(nv * 4), c: new Uint8Array(nv * 4), i: bi === 2 ? new Uint16Array(ni) : new Uint32Array(ni), caixa: new O.Box3(new O.Vector3(f(0), f(1), f(2)), new O.Vector3(f(3), f(4), f(5))) }; let q = 40;
    for (let e = 0; e < 3; e++) { let a = 0; for (let j = 0; j < nv; j++) { a = (a + b[q + j] + (b[q + nv + j] << 8)) & 65535; d.p[j * 4 + e] = a; } q += nv * 2; }
    for (let e = 0; e < 3; e++) for (let j = 0; j < nv; j++) d.n[j * 4 + e] = b[q++];
    for (let e = 0; e < 4; e++) for (let j = 0; j < nv; j++) d.c[j * 4 + e] = b[q++];
    let a = 0; for (let j = 0; j < ni; j++) { let x = 0; for (let y = 0; y < bi; y++) x += b[q + j + y * ni] * 2 ** (8 * y); a = bi === 2 ? (a + x) & 65535 : (a + x) >>> 0; d.i[j] = a; } d.tri = ni / 3; return d;
  }

  // ---------- na cena ----------
  // o mesmo brilho de borda do jogo; a janela é um pedaço da própria malha e acende por uAceso (0 a 1), sem custar outra chamada
  function material(aceso = 1) {
    const m = new O.MeshLambertMaterial({ vertexColors: true }), u = m.userData.uAceso = { value: aceso }; m.customProgramCacheKey = () => 'casa-leve';
    m.onBeforeCompile = s => { s.uniforms.uAceso = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAceso;').replace('#include <opaque_fragment>', `
float bo = pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
outgoingLight += vec3(1.,.55,.5)*bo*.22*(diffuseColor.rgb+.25);
outgoingLight = mix(outgoingLight, mix(vec3(.16,.2,.36)+outgoingLight*.18, vColor.rgb, uAceso), 1.-vColor.a);
#include <opaque_fragment>`); };
    return m;
  }
  function malha(d, mat) { const m = new O.Mesh(d.geo || (d.geo = geometria(d)), mat); m.scale.setScalar(1 / ESC); m.castShadow = m.receiveShadow = true; return m; }

  window.Leve = { lugar(p, a) { prepararBordas(); return lugar(p, a); }, assar, assarAosPoucos, gravar, ler, geometria, malha, material, ESC, comModo(n, f) { preparar(); modo = n; try { return f(ObraLeve); } finally { modo = 0; } }, limpar: () => moldes.clear() };
})();
