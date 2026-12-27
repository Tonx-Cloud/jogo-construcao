// Formas das peças. Cada estilo passa medidas, cores e acabamentos próprios; a planta da casa é a mesma nos três.
(function () {
  const T = THREE;
  const S = 2, H = 2.2, F = 0.4, R = 1.5; // módulo, altura da parede, altura da fundação, subida do telhado

  function soFrente(g) { // só os triângulos virados para +z
    const n = g.attributes.normal, r = new T.BufferGeometry(), fica = []; for (let i = 0; i < n.count; i += 3) if (n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2) > 1.5) fica.push(i, i + 1, i + 2);
    for (const k in g.attributes) { const a = g.attributes[k], v = new Float32Array(fica.length * 3); fica.forEach((i, j) => { v[j * 3] = a.getX(i); v[j * 3 + 1] = a.getY(i); v[j * 3 + 2] = a.getZ(i); }); r.setAttribute(k, new T.BufferAttribute(v, 3)); }
    return r;
  }

  // caixa arredondada que originou a geometria, no lugar onde ela foi parar: serve para saber o que ficou enterrado dentro dela
  function acompanha(g, meio, m) {
    g.solido = { meio, m: m.clone() };
    g.applyMatrix4 = function (n) { T.BufferGeometry.prototype.applyMatrix4.call(this, n); this.solido.m.premultiply(n); return this; };
  }
  // tira o que ninguém vê (triângulo inteiro dentro de outra caixa) e junta vértices repetidos: mesma imagem, muito menos conta na placa
  function semEnterrados(partes) {
    const caixas = partes.filter(g => g.solido).map(g => { g.computeBoundingBox(); return { g, b: g.boundingBox, i: g.solido.m.clone().invert().elements, h: g.solido.meio }; });
    return partes.map(g => {
      if (!g.boundingBox) g.computeBoundingBox();
      const perto = caixas.filter(c => c.g !== g && c.b.intersectsBox(g.boundingBox)); if (!perto.length) return g;
      const p = g.attributes.position.array, fica = [], dentro = (c, j) => {
        const x = p[j], y = p[j + 1], z = p[j + 2], e = c.i, [a, b, d, r] = c.h;
        const u = Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) - a + r, v = Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) - b + r, w = Math.abs(e[2] * x + e[6] * y + e[10] * z + e[14]) - d + r, k = r - 0.002;
        return u <= k && v <= k && w <= k && Math.max(u, 0) ** 2 + Math.max(v, 0) ** 2 + Math.max(w, 0) ** 2 <= k * k;
      };
      for (let i = 0; i < p.length; i += 9) if (!perto.some(c => dentro(c, i) && dentro(c, i + 3) && dentro(c, i + 6))) fica.push(i);
      return fica.length * 9 === p.length ? g : so(g, fica);
    }).filter(g => g.attributes.position.count);
  }
  const so = (g, fica) => { // fica: onde começa, no vetor, cada triângulo que continua
    const r = new T.BufferGeometry();
    for (const k in g.attributes) { const a = g.attributes[k].array, v = new Float32Array(fica.length * 9); fica.forEach((i, j) => v.set(a.subarray(i, i + 9), j * 9)); r.setAttribute(k, new T.BufferAttribute(v, 3)); }
    return r;
  };
  function indexada(g) {
    if (!g || g.index || g.attributes.suave) return g;
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, n = P.length / 3;
    let tam = 1; while (tam < n * 2) tam *= 2;
    const mesa = new Int32Array(tam).fill(-1), chaves = new Int32Array(n * 9), quem = [], ix = new Uint32Array(n), q = new Int32Array(9);
    for (let i = 0; i < n; i++) {
      let h = 7; for (let e = 0; e < 3; e++) { q[e] = Math.round(P[i * 3 + e] * 5e3); q[e + 3] = Math.round(N[i * 3 + e] * 200); q[e + 6] = Math.round(C[i * 3 + e] * 500); }
      for (let e = 0; e < 9; e++) h = Math.imul(h ^ q[e], 0x9E3779B1) ^ (h >>> 15);
      let c = (h ^ (h >>> 13)) & (tam - 1), u;
      while ((u = mesa[c]) >= 0) { let e = 0; while (e < 9 && chaves[u * 9 + e] === q[e]) e++; if (e === 9) break; c = (c + 1) & (tam - 1); }
      if (u < 0) { u = quem.length; mesa[c] = u; chaves.set(q, u * 9); quem.push(i); }
      ix[i] = u;
    }
    const m = quem.length, p2 = new Float32Array(m * 3), n2 = new Int16Array(m * 4), c2 = new Uint16Array(m * 4);
    quem.forEach((i, j) => { for (let e = 0; e < 3; e++) { p2[j * 3 + e] = P[i * 3 + e]; n2[j * 4 + e] = Math.round(N[i * 3 + e] * 32767); c2[j * 4 + e] = Math.round(Math.min(1, C[i * 3 + e]) * 65535); } c2[j * 4 + 3] = 65535; }); // o quarto valor é a opacidade
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p2, 3)); r.setAttribute('normal', new T.BufferAttribute(n2, 4, true)); r.setAttribute('color', new T.BufferAttribute(c2, 4, true));
    r.setIndex(new T.BufferAttribute(m < 65536 ? Uint16Array.from(ix) : ix, 1)); return r;
  }
  // telha é um sólido e a barriga dela furava o forro, aparecendo por dentro da casa: o que passa do meio do forro sobe, e o que fica escondido nele sai
  function apara(o, desde, forro, a, b, cume) { // cume: a telha para na cumeeira, senão a ponta fura o forro da água vizinha
    for (let j = desde; j < o.partes.length; j++) {
      const g = o.partes[j], p = g.attributes.position.array, fica = [], alto = (x, z) => forro(Math.max(a, Math.min(b, x)), Math.max(a, Math.min(b, z)));
      for (let i = 0; i < p.length; i += 9) {
        let some = 0; for (let v = i; v < i + 9; v += 3) { if (cume && p[v + 2] < a) p[v + 2] = a; const y = alto(p[v], p[v + 2]); if (p[v + 1] < y + 0.125) some++; if (p[v + 1] < y + 0.07) p[v + 1] = y + 0.07; }
        const x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
        if (some < 3 || x < a || x > b || z < a || z > b) fica.push(i);
      }
      if (fica.length * 9 < p.length) o.partes[j] = so(g, fica);
    }
  }

  // Pecas.longe ligado: a peça sai na versão para ver de longe, em que quina e curva não passam de um ou dois pixels
  const lados = (n, r) => Pecas.longe ? Math.min(n, 6 + Math.ceil(r * 9)) : n;

  class Obra {
    constructor(est) { this.est = est; this.partes = []; this.luzes = []; this.vidros = []; this.brilhos = []; }

    por(geo, cor, o = {}) {
      let g = geo.index ? geo.toNonIndexed() : geo;
      if (o.vinco !== false && o.vinco) g = T.toCreasedNormals(g, o.vinco);
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
      const m = new T.Matrix4().compose(
        new T.Vector3(o.x || 0, o.y || 0, o.z || 0),
        new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.ordem || 'XYZ')),
        new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
      g.applyMatrix4(m);
      const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
      const c1 = new T.Color(cor), c2 = new T.Color(o.base || cor), c0 = new T.Color();
      g.computeBoundingBox();
      const y0 = g.boundingBox.min.y, dy = Math.max(0.001, g.boundingBox.max.y - y0);
      for (let i = 0; i < p.count; i++) {
        c0.copy(c2).lerp(c1, Math.min(1, (p.getY(i) - y0) / dy * 1.15));
        c0.toArray(c, i * 3);
      }
      g.setAttribute('color', new T.BufferAttribute(c, 3));
      if (this.est.contorno) {
        // normais médias por posição, senão o traço de nanquim abre nas quinas
        const soma = new Map(), ch = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
        for (let i = 0; i < p.count; i++) {
          const k = ch(i), v = soma.get(k) || soma.set(k, new T.Vector3()).get(k);
          v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i);
        }
        const s = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) soma.get(ch(i)).clone().normalize().toArray(s, i * 3);
        g.setAttribute('suave', new T.BufferAttribute(s, 3));
      }
      if (this.est.deforma) for (let i = 0; i < p.count; i++) {
        const v = this.est.deforma(p.getX(i), p.getY(i), p.getZ(i));
        p.setXYZ(i, p.getX(i) + v[0], p.getY(i) + v[1], p.getZ(i) + v[2]);
      }
      if (o.soFora) g = soFrente(g);
      if (o.solido) acompanha(g, o.solido, m);
      (o.luz ? this.luzes : o.vidro ? this.vidros : this.partes).push(g);
      return this;
    }
    bloco(w, h, d, cor, o = {}) {
      if (Pecas.longe) return this.por(new T.BoxGeometry(w, h, d), cor, { ...o, solido: [w / 2, h / 2, d / 2, 0.002] });
      const r = Math.min(o.r ?? this.est.raio, Math.min(w, h, d) / 2 * 0.98);
      return this.por(new T.RoundedBoxGeometry(w, h, d, o.seg ?? (r > 0.06 ? this.est.seg : 1), r), cor, { ...o, solido: [w / 2, h / 2, d / 2, r] }); // quina pequena com um chanfro só: a normal é redonda e na tela dá no mesmo
    }
    cil(r1, r2, h, cor, o = {}) { return this.por(new T.CylinderGeometry(r1, r2, h, lados(o.lados || 18, Math.max(r1, r2))), cor, o); }
    bola(r, cor, o = {}) { const n = lados(o.lados || 18, r); return this.por(new T.SphereGeometry(r, n, Math.round(n * 0.7)), cor, o); }
    // perfil girado em volta do eixo Y: [raio, altura]
    torno(pts, cor, o = {}) {
      if (pts[0][1] > pts[pts.length - 1][1]) pts = [...pts].reverse(); // de baixo pra cima, senão sai do avesso
      return this.por(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), lados(o.lados || 22, Math.max(...pts.map(p => p[0])))), cor, o);
    }
    // contorno 2D com espessura, centrado em z
    chapa(pontos, e, cor, o = {}) {
      const sh = new T.Shape(pontos.map(p => new T.Vector2(p[0], p[1])));
      if (o.furo) sh.holes.push(new T.Path(o.furo.map(p => new T.Vector2(p[0], p[1]))));
      const b = Math.min(o.bisel ?? this.est.bisel, e * 0.45);
      const fundo = Pecas.longe ? e : e - 2 * b, g = new T.ExtrudeGeometry(sh, { depth: fundo, bevelEnabled: !Pecas.longe, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: b > 0.04 ? this.est.seg : 1, curveSegments: 10 });
      g.translate(0, 0, -fundo / 2);
      return this.por(g, cor, { vinco: 0.9, ...o });
    }
    // Parte que se mexe (porta, janela, escada do alçapão). Na montagem comum só etiqueta, e a peça sai igual; em aberta() vira objeto à parte.
    // cfg: { em: [x, y, z] do eixo, abre: +1 a folha cresce para +x, -1 para -x, 0 mexe própria; graus; pai: número da folha que carrega esta; mexe(grupo, u, sentido) }
    folha(cfg, fn) {
      const listas = [this.partes, this.luzes, this.vidros], n = listas.map(l => l.length); fn(this);
      (this.folhas ||= []).push(cfg); const id = this.folhas.length;
      listas.forEach((l, q) => { for (const g of l.slice(n[q])) g.userData.folha ||= id; });
      return this;
    }
    aberta() { // { fixo, folhas: [{ cfg, geos }] }
      const j = a => a.length ? T.mergeGeometries(a) : null, de = id => { const f = l => j(l.filter(g => (g.userData.folha || 0) === id)); return { corpo: f(this.partes), luz: f(this.luzes), vidro: f(this.vidros), brilhos: id ? [] : this.brilhos }; };
      return { fixo: de(0), folhas: (this.folhas || []).map((cfg, n) => ({ cfg, geos: de(n + 1) })) };
    }
    geos() {
      const j = a => a.length ? T.mergeGeometries(a) : null;
      return { corpo: j(semEnterrados(this.partes)), luz: j(this.luzes), vidro: j(this.vidros), brilhos: this.brilhos };
    }
  }

  // linha de uma abertura, do pé esquerdo ao pé direito; n = quão quadrado é o topo
  function vao(w, h, ry, n, y0 = 0) {
    const pts = [[-w / 2, y0]];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI * (1 - i / 16), c = Math.cos(a), s = Math.max(0, Math.sin(a));
      pts.push([w / 2 * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y0 + h - ry + ry * Math.pow(s, 2 / n)]);
    }
    pts.push([w / 2, y0]);
    return pts;
  }
  // só o lado x >= corte (s = 1) ou x <= corte (s = -1) de um contorno
  function metadeDe(pts, s, corte = 0) {
    const out = []; pts.forEach((a, j) => { const b = pts[(j + 1) % pts.length], u = (a[0] - corte) * s, v = (b[0] - corte) * s; if (u >= 0) out.push(a); if (u * v < 0) out.push([corte, a[1] + (b[1] - a[1]) * u / (u - v)]); });
    return out.filter((p, j) => { const q = out[(j + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  }
  // Vidraça que abre. Fechada desenha o que a peça sempre teve (`fechada`); mexendo, vira uma ou duas folhas com caixilho próprio.
  function vidraca(o, furo, fechada, lados = [-1, 1], barra = 1.18) {
    if (!o.mexendo) return fechada();
    const e = o.est, c = e.c, xs = furo.map(p => p[0]), a = Math.min(...xs), b = Math.max(...xs), meio = (a + b) / 2;
    for (const s of lados) {
      const pts = lados.length > 1 ? metadeDe(furo, s, meio) : furo, x0 = s < 0 ? a : b, x1 = lados.length > 1 ? meio : a + b - x0, cx = (x0 + x1) / 2, ys = pts.map(p => p[1]), cy = (Math.min(...ys) + Math.max(...ys)) / 2, kx = 1 - 0.1 / Math.abs(x1 - x0), ky = 1 - 0.1 / (Math.max(...ys) - Math.min(...ys));
      o.folha({ em: [x0, 0, e.esp / 2 + 0.05], abre: -s, graus: 100 }, () => {
        o.chapa(pts, 0.05, c.vidro, { luz: e.acesa, bisel: 0.005, base: c.vidro2 });
        o.chapa(pts, 0.1, c.moldura, { bisel: 0.015, furo: pts.map(([x, y]) => [cx + (x - cx) * kx, cy + (y - cy) * ky]) });
        o.bloco(Math.abs(x1 - x0) * 0.94, 0.06, 0.11, c.moldura, { x: cx, y: barra, r: 0.02, seg: 1 });
      });
    }
  }
  const roda = (r, y, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]);

  function postes(o, h, alt = 0) {
    const e = o.est, p = e.poste;
    for (const x of [-1, 1]) {
      if (e.posteRedondo) o.cil(p / 2, p / 2, h, e.c.viga, { x, y: h / 2 + alt, base: e.c.viga2 }).bola(p / 2 * 1.12, e.c.viga, { x, y: h + alt - 0.05, sy: 0.35 });
      else o.bloco(p, h, p, e.c.viga, { x, y: h / 2 + alt, base: e.c.viga2 });
    }
  }
  function acabamentoParede(o) {
    const e = o.est, c = e.c;
    postes(o, H);
    if (e.vigas) {
      o.bloco(1.9, 0.16, e.esp + 0.08, c.viga, { y: H - 0.1 });
      o.bloco(1.9, 0.14, e.esp + 0.08, c.viga2, { y: 0.09 });
    } else o.bloco(1.8, 0.3, e.esp + 0.1, c.rodape, { y: 0.16 });
  }
  const retParede = () => [[-0.97, 0], [0.97, 0], [0.97, H], [-0.97, H]];

  // altura do telhado em s (0 = beiral, 1 = cumeeira); barriga muda a curva de cada estilo
  const curva = (e, s) => R * ((1 - e.barriga) * s + e.barriga * s * s);
  const PONTA = -0.2;
  function faixaTelhado(e, baixo, alto) {
    const a = [], b = [], N = 10;
    for (let i = 0; i <= N; i++) {
      const s = PONTA + (1 - PONTA) * i / N;
      a.push([1 - 2 * s, curva(e, s) + baixo]); b.push([1 - 2 * s, curva(e, s) + alto]);
    }
    return a.concat(b.reverse());
  }

  // ---------- escada: 12 degraus de 18 cm por 17 cm, da largura do vão da porta ----------
  const LARGA = 1.1, DEGRAUS = 12, FUNDO = 2 / DEGRAUS, retangulo = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const degraus = fn => { for (let j = 0; j < DEGRAUS; j++) fn((j + 1) * H / DEGRAUS, 1 - (j + 0.5) * FUNDO, j); }; // y de cima do degrau e meio do fundo
  function corrimao(o, cor = o.est.c.cerca, cor2 = o.est.c.cerca2) { // um de cada lado, acompanhando a subida
    const barra = (x, z, y0, y1, e, k) => o.por(new T.BoxGeometry(e, y1 - y0, e), k, { x, y: (y0 + y1) / 2, z }), piso = z => (1 - z) / 2 * H;
    for (const s of [-1, 1]) {
      const x = s * (LARGA / 2 - 0.05), sobe = u => (u + 1) / 2 * H;
      o.chapa([[-0.97, sobe(-0.97) + 0.72], [0.97, sobe(0.97) + 0.72], [0.97, sobe(0.97) + 0.81], [-0.97, sobe(-0.97) + 0.81]], 0.08, cor, { x, ry: Math.PI / 2, bisel: 0.025 });
      for (const z of [0.93, -0.93]) o.chapa(retangulo(0.12, 0.84), 0.12, cor, { x, y: piso(z) + 0.44, z, bisel: 0.03 });
      for (const z of [0.56, 0.19, -0.19, -0.56]) barra(x, z, piso(z) + 0.02, piso(z) + 0.78, 0.055, cor2);
    }
  }
  // quando há piso ao lado, no andar de cima: borda de cada lado do vão e guarda-corpo em volta, com a saída livre
  function vaoEscada(o) {
    const c = o.est.c, e = LARGA / 2 + 0.05, w = 1 - e, pau = (w, h, d, x, y, z, cor = c.cerca) => o.por(new T.BoxGeometry(w, h, d), cor, { x, y, z });
    for (const s of [-1, 1]) {
      const x = s * (e + 0.05); o.chapa(retangulo(w, 0.13), 2, c.piso, { x: s * (e + w / 2), y: H - 0.065, bisel: 0.03 });
      pau(0.07, 0.07, 1.86, x, H + 0.72, 0.01); for (const z of [0.93, -0.9]) pau(0.1, 0.78, 0.1, x, H + 0.38, z);
      for (const z of [0.56, 0.19, -0.19, -0.56]) pau(0.05, 0.7, 0.05, x, H + 0.35, z, c.cerca2);
    }
    pau(2 * e, 0.07, 0.07, 0, H + 0.72, 0.93); pau(2 * e, 0.13, 0.1, 0, H - 0.065, 0.95, c.piso); for (const x of [-0.3, 0, 0.3]) pau(0.05, 0.7, 0.05, x, H + 0.35, 0.93, c.cerca2);
  }

  const FORMAS = {
    fundacao(o) {
      const e = o.est, c = e.c;
      if (e.pedras) {
        o.bloco(2.3, F - 0.1, 2.3, c.pedra2, { y: (F - 0.1) / 2, r: 0.06 });
        for (let l = 0; l < 4; l++) for (let j = 0; j < 4; j++) {
          const a = l * Math.PI / 2, u = -0.84 + j * 0.56, w = 0.5 + 0.07 * Math.sin(j * 5 + l);
          o.bloco(w, 0.3, 0.2, (j + l) % 3 ? c.pedra : c.pedra2, { x: Math.sin(a) * 1.13 + Math.cos(a) * u, z: Math.cos(a) * 1.13 - Math.sin(a) * u, y: 0.16, ry: a, r: 0.09, base: c.pedra3 });
        }
      } else o.bloco(2 + e.poste + 0.06, F - 0.06, 2 + e.poste + 0.06, c.pedra, { y: (F - 0.06) / 2, base: c.pedra2 });
      const n = e.tabuas;
      for (let j = 0; j < n; j++) o.bloco(2 / n - e.fresta, 0.14, 2 - e.fresta, j % 2 ? c.piso : c.piso2, { x: -1 + (j + 0.5) * 2 / n, y: F - 0.07, r: Math.min(e.raio, 0.05) });
    },
    piso(o) {
      const e = o.est, c = e.c, n = e.tabuas;
      o.bloco(2.12, 0.14, 2.12, c.viga2, { y: -0.08, r: 0.05 });
      for (let j = 0; j < n; j++) o.bloco(2 / n - e.fresta, 0.12, 2 - e.fresta, j % 2 ? c.piso : c.piso2, { x: -1 + (j + 0.5) * 2 / n, y: 0, r: 0.045 });
    },
    parede(o) {
      const e = o.est;
      o.chapa(retParede(), e.esp, e.c.parede, { base: e.c.parede2 });
      if (e.enfeiteParede) e.enfeiteParede(o);
      acabamentoParede(o);
    },
    janela(o) {
      const e = o.est, c = e.c;
      const furo = e.janelaRedonda ? roda(0.52, 1.18) : vao(0.98, 1.06, e.arco[0], e.arco[1], 0.68);
      const fora = e.janelaRedonda ? roda(0.66, 1.18) : vao(1.18, 1.2, e.arco[0] + 0.05, e.arco[1], 0.62);
      o.chapa(retParede(), e.esp, c.parede, { furo, base: c.parede2 });
      o.chapa(fora, e.esp + 0.14, c.moldura, { bisel: Math.min(e.bisel, 0.04), furo: furo.map(([x, y]) => [x * 0.95, 1.18 + (y - 1.18) * 0.95]) });
      vidraca(o, furo, () => {
        o.chapa(furo, 0.06, c.vidro, { luz: e.acesa, bisel: 0.01, base: c.vidro2, soFora: e.acesa }); // de fora o vidro brilha; de dentro ele some e a paisagem aparece
        o.bloco(0.07, 1.0, 0.13, c.moldura, { y: 1.18, r: 0.03 }).bloco(0.94, 0.07, 0.13, c.moldura, { y: 1.18, r: 0.03 });
      });
      for (const z of [1, -1]) o.bloco(1.26, 0.1, 0.2, c.moldura2, { y: 0.6, z: z * (e.esp / 2 + 0.08), r: 0.04 });
      if (e.floreira) {
        o.bloco(1.0, 0.2, 0.22, c.moldura2, { y: 0.46, z: e.esp / 2 + 0.15, r: 0.06 });
        for (let j = 0; j < 5; j++) o.bola(0.11, c.folha, { x: -0.4 + j * 0.2, y: 0.6, z: e.esp / 2 + 0.16, lados: 10 })
          .bola(0.06, j % 2 ? c.flor : c.flor2, { x: -0.4 + j * 0.2, y: 0.7 + 0.03 * (j % 2), z: e.esp / 2 + 0.2, lados: 8 });
      }
      if (e.acesa) o.brilhos.push([0, 1.18, 0.3, 2.1]);
      acabamentoParede(o);
    },
    porta(o) {
      const e = o.est, c = e.c, [ry, n] = e.arcoPorta;
      const dentro = vao(1.0, 1.78, ry, n), fora = vao(1.24, 1.9, ry + 0.08, n);
      o.chapa([[-0.97, 0], ...dentro, [0.97, 0], [0.97, H], [-0.97, H]], e.esp, c.parede, { base: c.parede2 });
      o.chapa([...fora, ...dentro.map(([x, y]) => [x * 0.97, y - 0.02]).reverse()], e.esp + 0.16, c.moldura, { bisel: Math.min(e.bisel, 0.04) });
      o.folha({ em: [-0.49, 0, 0.065], abre: 1, graus: 96 }, () => { // a maçaneta fica do outro lado do eixo
        o.chapa(vao(0.98, 1.76, ry, n), 0.13, c.porta, { base: c.porta2 });
        for (const z of [1, -1]) {
          for (const x of [-0.17, 0.17]) o.bloco(0.035, 1.2, 0.03, c.porta2, { x, y: 0.7, z: z * 0.07, r: 0.012 });
          o.chapa(roda(0.17, 1.32, 20), 0.05, c.vidro, { z: z * 0.07, luz: e.acesa, bisel: 0.01 });
          o.bola(0.065, c.metal, { x: 0.35, y: 0.82, z: z * 0.12, lados: 12 });
        }
      });
      if (e.acesa) o.brilhos.push([0, 1.32, 0.3, 1]);
      for (const x of [-1, 1]) o.bloco(0.4, 0.16, e.esp + 0.08, c.rodape, { x: x * 0.74, y: 0.09 });
      postes(o, H);
      if (e.vigas) o.bloco(1.9, 0.16, e.esp + 0.08, c.viga, { y: H - 0.1 });
    },
    empena(o) {
      const e = o.est, c = e.c, linha = [];
      for (let i = 0; i <= 10; i++) linha.push([-1 + 2 * i / 10, curva(e, i / 10) + 0.05]);
      o.chapa([[1, 0], ...linha.reverse()], e.esp, c.empena, { base: c.parede2, bisel: 0.02 });
      const f = faixaTelhado(e, -0.09, e.beiralAlto ?? 0.32).map(([z, y]) => [-z, y]);
      o.chapa(f, e.poste + 0.16, c.beiral, { base: c.beiral2 });
    },
    telhado(o) {
      const e = o.est, c = e.c;
      o.chapa(faixaTelhado(e, 0.04, 0.13), 2, c.beiral2, { ry: -Math.PI / 2, bisel: 0.01 });
      const n = o.partes.length, nf = e.fiadas, nc = e.colunas, passo = (1 - PONTA) / nf;
      for (let f = 0; f < nf; f++) {
        const s = PONTA + (f + 0.5) * passo, ds = 0.02;
        const ang = Math.atan2(curva(e, s + ds) - curva(e, s - ds), 4 * ds);
        const comp = passo * 2 / Math.cos(ang) * 1.28, larg = 2 / nc;
        for (let k = 0; k < nc; k++) {
          const cor = c.telhas[(f * 2 + k * 3 + ((f * k) % 3)) % c.telhas.length];
          e.telha(o, larg, comp, cor, { x: -1 + (k + 0.5) * larg, y: curva(e, s) + 0.17, z: 1 - 2 * s, rx: ang - 0.09 }, f);
        }
      }
      if (!e.transparente) apara(o, n, (x, z) => curva(e, (1 - z) / 2), -1, 1 - 2 * PONTA, true);
      o.cil(0.17, 0.17, 2, c.cumeeira, { y: R + 0.2, z: -1, rz: Math.PI / 2, lados: 14 });
    },
    chamine(o) {
      const e = o.est, c = e.c;
      o.bloco(0.62, 1.7, 0.62, c.pedra, { y: 1.15, z: -0.1, base: c.pedra2 });
      o.bloco(0.8, 0.2, 0.8, c.beiral, { y: 2.0, z: -0.1 });
      o.cil(0.17, 0.2, 0.26, c.telhas[0], { y: 2.2, z: -0.1 });
    },
    pilar(o) {
      const e = o.est, c = e.c, p = e.poste;
      if (e.posteRedondo) o.cil(p / 2, p / 2 * 1.08, H, c.viga, { y: H / 2, base: c.viga2 });
      else o.bloco(p, H, p, c.viga, { y: H / 2, base: c.viga2 });
      o.bloco(p * 1.6, 0.18, p * 1.6, c.pedra, { y: 0.09 }).bloco(p * 1.6, 0.16, p * 1.6, c.viga2, { y: H - 0.1 });
    },
    cerca(o) {
      const e = o.est, c = e.c, p = e.poste * 0.8;
      for (const x of [-1, 1]) {
        if (e.posteRedondo) o.cil(p / 2, p / 2, 0.86, c.cerca, { x, y: 0.43 }); else o.bloco(p, 0.86, p, c.cerca, { x, y: 0.43 });
        o.bola(p * 0.56, c.cerca2, { x, y: 0.92, lados: 14 });
      }
      o.bloco(1.9, 0.11, 0.12, c.cerca, { y: 0.7, r: 0.05 }).bloco(1.9, 0.09, 0.1, c.cerca, { y: 0.2, r: 0.04 });
      for (let j = 0; j < 4; j++) o.bloco(0.14, 0.6, 0.09, c.cerca, { x: -0.6 + j * 0.4, y: 0.44, r: 0.045 });
    },
    escada(o) {
      const c = o.est.c;
      for (const x of [-1, 1]) o.chapa([[-1, 0], [-0.76, 0], [1, H - 0.27], [1, H - 0.02], [-1, 0.15]], 0.1, c.viga2, { x: x * (LARGA / 2 - 0.07), ry: Math.PI / 2, bisel: 0.03 });
      degraus((y, z, j) => o.chapa(retangulo(LARGA, 0.1), FUNDO + 0.05, j % 2 ? c.piso : c.piso2, { y: y - 0.05, z, bisel: 0.03 })); corrimao(o);
    },
    degrau(o) {
      const c = o.est.c;
      o.bloco(1.5, 0.15, 0.95, c.pedra2, { y: 0.075, z: -0.5, r: 0.06 }).bloco(1.3, 0.29, 0.5, c.pedra, { y: 0.145, z: -0.68, r: 0.07 });
    },
    cama(o) {
      const c = o.est.c;
      o.bloco(1.1, 0.26, 1.66, c.movel, { y: 0.22, base: c.movel2 });
      for (const x of [-0.45, 0.45]) for (const z of [-0.7, 0.7]) o.bola(0.1, c.movel2, { x, z, y: 0.08, lados: 10 });
      o.bloco(1.14, 0.85, 0.16, c.movel, { y: 0.46, z: -0.82 }).bloco(1.14, 0.45, 0.14, c.movel, { y: 0.3, z: 0.82 });
      o.bloco(1.0, 0.22, 1.5, c.lencol, { y: 0.42, r: 0.1 }).bloco(1.06, 0.2, 0.98, c.tecido, { y: 0.48, z: 0.24, r: 0.1 });
      o.bloco(0.7, 0.18, 0.36, c.lencol, { y: 0.6, z: -0.52, r: 0.09, rx: 0.15 });
    },
    mesa(o) {
      const c = o.est.c;
      o.cil(0.46, 0.42, 0.11, c.movel, { y: 0.66, lados: 28 }).cil(0.09, 0.12, 0.6, c.movel2, { y: 0.33 }).cil(0.3, 0.34, 0.08, c.movel2, { y: 0.05 });
      for (const x of [-0.6, 0.6]) o.cil(0.18, 0.16, 0.1, c.tecido, { x, y: 0.4 }).cil(0.06, 0.11, 0.36, c.movel2, { x, y: 0.18 });
      o.torno([[0, 0], [0.12, 0], [0.16, 0.1], [0.09, 0.2], [0.11, 0.24]], c.tecido2, { y: 0.71 });
      for (let j = 0; j < 3; j++) o.bola(0.075, [c.flor, c.flor2, c.flor][j], { x: Math.cos(j * 2.1) * 0.08, z: Math.sin(j * 2.1) * 0.08, y: 1.02 + j * 0.03, lados: 10 });
    },
    estante(o) {
      const c = o.est.c;
      for (const x of [-0.62, 0.62]) o.bloco(0.1, 1.6, 0.42, c.movel, { x, y: 0.8, z: -0.62, r: 0.04 });
      for (let j = 0; j < 4; j++) o.bloco(1.26, 0.09, 0.42, c.movel, { y: 0.08 + j * 0.48, z: -0.62, r: 0.035 });
      o.bloco(1.2, 1.5, 0.05, c.movel2, { y: 0.8, z: -0.8, r: 0.02 });
      const livros = [c.tecido, c.tecido2, c.flor, c.porta, c.flor2];
      for (let p = 0; p < 2; p++) for (let j = 0; j < 5; j++) o.bloco(0.11, 0.28 + 0.05 * ((j * 7 + p) % 3), 0.24, livros[(j + p * 2) % 5], { x: -0.46 + j * 0.135 + p * 0.33, y: 0.3 + p * 0.48, z: -0.58, r: 0.025 });
      o.torno([[0, 0], [0.13, 0], [0.18, 0.13], [0.1, 0.26]], c.tecido, { x: -0.2, y: 1.1, z: -0.6 }).bola(0.12, c.folha, { x: 0.28, y: 1.2, z: -0.6, lados: 12 });
    },
    banco(o) {
      const c = o.est.c;
      for (let j = 0; j < 3; j++) o.bloco(1.5, 0.09, 0.17, c.movel, { y: 0.42, z: -0.2 + j * 0.2, r: 0.04 });
      for (let j = 0; j < 2; j++) o.bloco(1.5, 0.17, 0.08, c.movel, { y: 0.66 + j * 0.22, z: -0.34, r: 0.04 });
      for (const x of [-0.62, 0.62]) o.bloco(0.12, 0.98, 0.12, c.movel2, { x, y: 0.49, z: -0.4, r: 0.04 }).bloco(0.12, 0.4, 0.12, c.movel2, { x, y: 0.2, z: 0.2, r: 0.04 });
    },
    luminaria(o) {
      const e = o.est, c = e.c;
      o.cil(0.24, 0.28, 0.08, c.movel2, { y: 0.04 }).cil(0.035, 0.035, 1.2, c.movel2, { y: 0.62, lados: 10 });
      o.cil(0.2, 0.36, 0.4, c.lampada, { y: 1.3, luz: e.acesa });
      if (e.acesa) o.brilhos.push([0, 1.25, 0, 2.6]);
    },
    planta(o) {
      const c = o.est.c;
      o.torno([[0, 0], [0.22, 0], [0.3, 0.34], [0.34, 0.36], [0.34, 0.44], [0.26, 0.44], [0.24, 0.38], [0, 0.38]], c.vaso, { vinco: 0.8 });
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4, d = j ? 0.2 : 0;
        o.bola(0.2, j % 2 ? c.folha : c.folha2, { x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0.66 + (j % 3) * 0.13, sy: 1.25, lados: 12 });
      }
      for (let j = 0; j < 4; j++) o.bola(0.07, j % 2 ? c.flor : c.flor2, { x: Math.cos(j * 1.7) * 0.3, z: Math.sin(j * 1.7) * 0.3, y: 0.86 + j * 0.05, lados: 8 });
    },
    tapete(o) {
      const c = o.est.c;
      o.cil(0.86, 0.88, 0.05, c.tecido2, { y: 0.03, lados: 36 }).cil(0.62, 0.62, 0.05, c.tecido, { y: 0.045, lados: 32 }).cil(0.34, 0.34, 0.05, c.lencol, { y: 0.06, lados: 28 });
    },
  };

  const PECAS = {
    fundacao: 'Fundação', piso: 'Piso de cima', pilar: 'Pilar',
    parede: 'Parede', porta: 'Parede com porta', janela: 'Parede com janela',
    telhado: 'Telhado', empena: 'Lateral do telhado', chamine: 'Chaminé',
    escada: 'Escada', degrau: 'Degrau', cerca: 'Cerca',
    cama: 'Cama', mesa: 'Mesa', estante: 'Estante', banco: 'Banco', luminaria: 'Luminária', planta: 'Vaso de planta', tapete: 'Tapete',
  };
  const CATEGORIAS = [
    { nome: 'Base', pecas: ['fundacao', 'piso', 'pilar'] },
    { nome: 'Paredes', pecas: ['parede', 'porta', 'janela'] },
    { nome: 'Telhado', pecas: ['telhado', 'empena', 'chamine'] },
    { nome: 'Acesso', pecas: ['escada', 'degrau', 'cerca'] },
    { nome: 'Móveis', pecas: ['cama', 'mesa', 'estante', 'banco', 'luminaria', 'planta', 'tapete'] },
  ];

  // [tipo, i, k, nível, giro]. Giro: 0 = frente (+z), 1 = direita (+x), 2 = fundo, 3 = esquerda
  const CASA = [];
  const p = (...a) => CASA.push(a);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) p('fundacao', i, k, 0, 0);
  p('fundacao', 3, 0, 0, 0); p('fundacao', 3, 1, 0, 0);
  p('janela', 0, 0, 0, 2); p('parede', 1, 0, 0, 2); p('janela', 2, 0, 0, 2);
  p('janela', 0, 0, 0, 3); p('janela', 0, 1, 0, 3); p('parede', 2, 0, 0, 1); p('parede', 2, 1, 0, 1);
  p('janela', 0, 1, 0, 0); p('porta', 1, 1, 0, 0); p('janela', 2, 1, 0, 0);
  for (let i = 0; i < 3; i++) { p('telhado', i, 0, 1, 2); p('telhado', i, 1, 1, 0); }
  p('empena', 2, 1, 1, 1); p('empena', -1, 1, 1, 1); p('empena', 3, 0, 1, 3); p('empena', 0, 0, 1, 3);
  p('chamine', 0, 0, 1, 2);
  p('pilar', 4, 0, 0, 0); p('pilar', 4, 1, 0, 0); p('piso', 3, 0, 1, 0);
  p('cerca', 3, 0, 1, 1); p('cerca', 3, 0, 1, 2); p('escada', 3, 1, 0, 0); p('degrau', 3, 2, 0, 0);
  p('cerca', 0, 2, 0, 3); p('cerca', 0, 2, 0, 0); p('cerca', 2, 2, 0, 0); p('cerca', 2, 2, 0, 1); p('degrau', 1, 3, 0, 0);
  p('cama', 0, 0, 0, 0); p('estante', 1, 0, 0, 0); p('mesa', 2, 0, 0, 0); p('tapete', 1, 1, 0, 0); p('luminaria', 2, 1, 0, 0);
  p('banco', 0, 2, 0, 0); p('planta', 2, 2, 0, 0);

  window.Pecas = { ESCADA: { larga: LARGA, degraus: DEGRAUS, fundo: FUNDO }, degraus, corrimao, vaoEscada, S, H, F, R, Obra, FORMAS, PECAS, CATEGORIAS, CASA, curva, PONTA, vao, metadeDe, vidraca, postes, acabamentoParede, apara, enxuga: q => ({ ...q, corpo: indexada(q.corpo), luz: indexada(q.luz), vidro: indexada(q.vidro) }) };
})();
// posições da paisagem, iguais nos três estilos: [x, z, tamanho]
Pecas.PAISAGEM = {
  centro: [4, 4], raio: 14.2,
  arvores: [[-6.6, 1.5, 1.15], [-5.6, -3.2, 0.9], [-2.2, -6, 1.2], [1.6, -7, 0.95], [6.2, -6.6, 1.25], [10.4, -5.4, 1], [13.6, -1.6, 1.15], [14.6, 3, 0.85], [-7, 6.4, 0.85]],
  moitas: [[-4.9, 3.6, 0.8], [-4.8, -0.8, 1], [4, -5.4, 0.9], [12.9, 1.2, 0.8], [13.2, 5.6, 1], [-5.4, 8.6, 0.8]],
  pedras: [[-6, 4.6, 0.7], [0, -5.6, 0.6], [8.6, -5.6, 0.8], [13.3, 7.6, 0.8], [-4.8, 10.4, 0.6]],
  boneco: [1, 7], poste: [-1, 5],
};
// morador simples, original, feito com as mesmas formas em cada estilo
Pecas.boneco = function (o, x, z, giro) {
  const c = o.est.c, R = (dx, dz) => ({ x: x + dx * Math.cos(giro) + dz * Math.sin(giro), z: z - dx * Math.sin(giro) + dz * Math.cos(giro) });
  for (const s of [-1, 1]) {
    o.bola(0.12, c.bota, { ...R(s * 0.12, 0.04), y: 0.1, sy: 0.8, lados: 12 });
    o.bola(0.085, c.pele, { ...R(s * 0.3, 0.06), y: 0.44, lados: 10 });
    o.bola(0.035, c.olho, { ...R(s * 0.11, 0.285), y: 0.93, sy: 1.4, lados: 8 });
    o.bola(0.045, c.bochecha, { ...R(s * 0.18, 0.25), y: 0.84, sy: 0.6, lados: 8 });
  }
  o.torno([[0, 0.12], [0.24, 0.14], [0.27, 0.28], [0.2, 0.52], [0.1, 0.64], [0, 0.66]], c.roupa, { x, z });
  o.bola(0.31, c.pele, { x, z, y: 0.9 });
  o.torno([[0, 0.34], [0.1, 0.33], [0.22, 0.24], [0.29, 0.08], [0.46, 0], [0.45, -0.04], [0.28, 0.02], [0, 0.02]], c.chapeu, { x, z, y: 1.02, vinco: 0.8 });
  o.bola(0.1, c.folha, { ...R(0.12, 0), y: 1.4, sx: 1.3, sy: 0.4, rz: 0.5, lados: 10 });
};
