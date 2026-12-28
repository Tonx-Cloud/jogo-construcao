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
  // giro de um ponto da peça para o mundo; r negativo desfaz
  const gira = (r, x, z) => [[x, z], [z, -x], [-x, -z], [-z, x]][(r + 4) % 4];
  const TETO = F + H + 0.85, BEIRAL = F + H + 0.3; // gramado em cima do cômodo: no meio do quadrado e, no mínimo, na beirada
  const VOLTA = [[1, 0], [-1, 0], [0, 1], [0, -1]], QUINAS = [[-1, -1], [0, -1], [-1, 0], [0, 0]];
  const curvaEm = (tem, i, k) => { const q = tem(`d,${i},${k},0`); return q && q.t === 'curvaonda' ? q : null; }, tetoEm = (tem, i, k) => { const q = tem(`t,${i},${k},1`); return q && q.t === 'tetoonda' ? q : null; };
  const temMorro = (tem, terra, i, k) => !!(terra(i, k) || curvaEm(tem, i, k) || tetoEm(tem, i, k));
  // A curva nasce com o jardim na quina (+1, +1) e encosta nas frentes nas quinas (+1, -1) e (-1, +1)
  function controle(tem, terra) { // devolve ponto(a, b) = [altura, inclinação em x, inclinação em z]
    const hs = new Map(), alt = (a, b) => { const c = a + ',' + b; if (!hs.has(c)) hs.set(c, red(calc(a, b))); return hs.get(c); };
    const piso = q => q.l * H + F + CAPA, naCurva = (q, x, z) => { const [a, b] = gira(q.r, x, z); return alt(2 * q.i + 1 + a, 2 * q.k + 1 + b); };
    const celula = (i, k) => { if (tetoEm(tem, i, k)) return TETO; const q = curvaEm(tem, i, k); return q ? (naCurva(q, 1, -1) + naCurva(q, -1, 1)) / 2 : terra(i, k) * BLOCO; };
    const junta = cs => { const v = cs.map(c => celula(...c)), m = Math.min(...v) > 0 ? v.reduce((s, x) => s + x) / v.length : 0; return cs.some(c => tetoEm(tem, ...c)) ? Math.max(m, BEIRAL) : m; };
    function calc(a, b) {
      const i = Math.floor(a / 2), k = Math.floor(b / 2);
      if (impar(a) && impar(b)) return celula(i, k);
      if (impar(a) || impar(b)) {
        const q = frenteEm(tem, a, b); if (q) return piso(q) + FRENTES[q.t]; const cs = impar(a) ? [[i, k - 1], [i, k]] : [[i - 1, k], [i, k]];
        for (const c of cs) { const d = curvaEm(tem, ...c); if (!d) continue; const [x, z] = gira(-d.r, a - 2 * c[0] - 1, b - 2 * c[1] - 1); if (x > 0) return naCurva(d, 1, -1); if (z > 0) return naCurva(d, -1, 1); } // beira do jardim
        return junta(cs);
      }
      const f = VOLTA.map(([x, z]) => frenteEm(tem, a + x, b + z)).filter(Boolean), cs = QUINAS.map(([x, z]) => [i + x, k + z]);
      for (const [x, z] of cs) { const d = curvaEm(tem, x, z); if (d) { const [u, v] = gira(-d.r, a - 2 * x - 1, b - 2 * z - 1); if (u !== v) f.push(d); } }
      if (f.length) return f.length === 1 && (f[0].t === 'pontaonda' || f[0].t === 'curvaonda') ? 0 : Math.min(...f.map(piso)) + EMENDA; // ponta solta desce até a grama
      return junta(cs);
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
  const DE_QUADRADO = ['terra', 'curvaonda', 'tetoonda'], usa = t => DE_QUADRADO.includes(t) || !!FRENTES[t] || t === 'chamineonda' || t === 'claraboiaonda';
  const FURO = 9, daCupula = p => { const [a, b] = gira(p.r, 1, 1); return [[0, 0], [a, 0], [0, b], [a, b]].map(([x, z]) => [p.i + x, p.k + z]); }, claraEm = (tem, p) => daCupula(p).some(([i, k]) => tem(`h,${i},${k},${p.l}`)?.t === 'claraboiaonda'); // no feitio do teto, depois dos lados abertos (0 a 3): tem claraboia em cima
  function feitio(p, tem, terra) {
    if (p.t === 'chamineonda') return tem(`m,${p.i},${p.k},${p.l - 1}`)?.t === 'lareira' ? '^1' : ''; // com lareira embaixo, o duto desce até ela
    if (p.t === 'claraboiaonda') { const q = tem(`t,${p.i},${p.k},${p.l}`); if (!q || q.t !== 'tetoonda') return ''; const x = feitio(q, tem, terra).slice(1).split(' '); return '^' + x.slice(0, 27).join(' '); } // o mesmo gramado do teto em que ela está
    const c = controle(tem, terra), v = [], { i, k, r } = p;
    if (DE_QUADRADO.includes(p.t)) { // 9 pontos já no giro da peça e, no fim, os lados sem nada encostado
      const [xx, xz] = gira(r, 1, 0), [zx, zz] = gira(r, 0, 1);
      for (const z of [-1, 0, 1]) for (const x of [-1, 0, 1]) { const [a, b] = gira(r, x, z), [h, gx, gz] = c(2 * i + 1 + a, 2 * k + 1 + b); v.push(h, red(gx * xx + gz * xz), red(gx * zx + gz * zz)); }
      DIR.forEach(([x, z], g) => { const [a, b] = gira(r, x, z); if (!temMorro(tem, terra, i + a, k + b) && !frenteEm(tem, 2 * i + 1 + a, 2 * k + 1 + b)) v.push(g); }); if (p.t === 'tetoonda' && claraEm(tem, p)) v.push(FURO); return '^' + v.join(' ');
    }
    const [dx, dz] = DIREITA[r], x = 2 * i + 1 + DIR[r][0], z = 2 * k + 1 + DIR[r][1]; v.push(p.l);
    for (const s of [-1, 0, 1]) { const [h, gx, gz] = c(x + s * dx, z + s * dz); v.push(h, red(gx * dx + gz * dz)); } return '^' + v.join(' ');
  }
  const numeros = o => (o.feitio || '').slice(1).split(' ').filter(Boolean).map(Number);

  // ---------- malha ----------
  class Pele { // triângulos com normal e cor por ponto
    constructor(o) { this.o = o; this.p = []; this.n = []; this.c = []; }
    grade(m, n, f, pula) { const g = [], w = m + 1; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) g.push(f(i, j)); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { if (pula && pula(i, j)) continue; const a = j * w + i; for (const q of [a, a + w, a + 1, a + 1, a + w, a + w + 1]) { this.p.push(...g[q][0]); this.n.push(...g[q][1]); this.c.push(...g[q][2]); } } return this; }
    fim() { const g = new T.BufferGeometry(); for (const [k, v] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3)); if (this.o.est.contorno) g.setAttribute('suave', g.attributes.normal.clone()); (this.luz ? this.o.luzes : this.o.partes).push(g); }
  }
  const unit = v => { const m = Math.hypot(...v) || 1; return v.map(x => x / m); };
  function verde(est) { // a cor sai só da altura e da inclinação, que são iguais dos dois lados da emenda
    const a = new T.Color(est.c.folha), b = new T.Color(est.c.folha2), c = new T.Color(); return (y, ny) => c.copy(a).lerp(b, Math.max(0, Math.min(1, 0.25 + y * 0.11))).multiplyScalar(0.62 + 0.38 * Math.max(0, ny)).toArray();
  }
  const BARRANCO = '#8d6a50', LADOS = 2 * N;
  // o quadrado inteiro de gramado; chao = altura em que a peça nasce, pe = até onde desce a face de terra dos lados abertos
  const POCO = 0.55, GOLA = 0.85, ARO = 2, noPoco = (x, z, r) => Math.hypot(x - 1, z - 1) <= r; // claraboia no alto da cúpula: raio do poço, da gola que esconde o recorte da grama e quantas fiadas do forro saem
  function relva(o, v, chao, pe) {
    const p = Array.from({ length: 9 }, (_, i) => v.slice(i * 3, 3 + i * 3)), cor = verde(o.est), n = LADOS, furo = v.slice(27).includes(FURO);
    new Pele(o).grade(n, n, (i, j) => { const x = i / N, z = j / N, [h, hx, hz] = gramado(p, x, z), u = unit([-hx, 1, -hz]); return [[x - 1, h - chao, z - 1], u, cor(h, u[1])]; }, furo && ((i, j) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => noPoco((i + a) / N - 1, (j + b) / N - 1, GOLA + 0.02)))).fim();
    for (const g of v.slice(27)) if (g < 4) barranco(o, p, g, chao, pe);
  }
  function barranco(o, p, g, chao, pe) {
    const marrom = new T.Color(BARRANCO).toArray(), [a, b] = DIR[g], [c, d] = DIREITA[g], em = i => { const s = i / N - 1, x = 1 + a + s * c, z = 1 + b + s * d; return [x, gramado(p, x, z)[0], z]; };
    if (Array.from({ length: LADOS + 1 }, (_, i) => em(i)[1]).some(h => h > pe + 0.001)) new Pele(o).grade(LADOS, 1, (i, j) => { const [x, h, z] = em(i); return [[x - 1, (j ? Math.min(pe, h) : h) - chao, z - 1], [a, 0, b], marrom]; }).fim();
  }
  const plano = h => [0, 0, 0, 0, h, 0, 0, 0, 0].flatMap(x => [x, 0, 0]);
  function terra(o) { const v = numeros(o); relva(o, v.length ? v : plano(BLOCO), 0, 0); } // nasce na altura da grama
  const SUJO = 1.3; // o reboco escurece do chão até essa altura
  const CLARO = new T.Color(REBOCO), ESCURO = new T.Color(REBOCO2), reboco = y => new T.Color().copy(ESCURO).lerp(CLARO, Math.max(0, Math.min(1, y / SUJO))).toArray();
  const FORA = 0.2, ATRAS = 0.16; // faces da parede, contadas da linha do quadrado
  const forca = h => Math.min(1, Math.max(0, h) / 1.5); // a aba nasce fina na ponta que toca o chão
  const MANTA = [[0, 0], [0.3, -0.02], [0.52, -0.07], [0.68, -0.18], [0.76, -0.28]], ABA = [[0.76, -0.28], [0.8, -0.42], [0.74, -0.55], [0.55, -0.68], [0.36, -0.78], [FORA, -0.92]]; // [para fora, para baixo]
  const sombraBranca = (() => { const b = new T.Color(BRANCO); return (y, ny) => b.clone().multiplyScalar(0.8 + 0.2 * Math.min(1, Math.max(0, ny + 0.4))).toArray(); })();
  function faixa(o, n, ponto) { // passa a manta de grama e a aba por toda a frente, acompanhando a borda. ponto(i): altura h, inclinação d, encurtamento f na curva, normal n da terra
    for (const [perfil, cor] of [[MANTA, verde(o.est)], [ABA, sombraBranca]]) {
      const m = perfil.length - 1, em = (h, j) => { const e = forca(h); return [h + perfil[j][1] * e, perfil[j][0] * e]; };
      new Pele(o).grade(n, m, (i, j) => {
        const q = ponto(i), { h, d } = q, [y, z] = em(h, j), a = em(h + 1e-3, j), b = em(h - 1e-3, j), du = [q.f - q.f * z * (q.raio || 0), d * (a[0] - b[0]) / 2e-3, d * (a[1] - b[1]) / 2e-3], v = em(h, Math.max(0, j - 1)), w = em(h, Math.min(m, j + 1)), dv = [w[0] - v[0], w[1] - v[1]];
        const u = forca(h) < 1e-6 || (perfil === MANTA && !j) ? unit(q.n) : q.vira(unit([dv[0] * du[2] - dv[1] * du[1], dv[1] * du[0], -dv[0] * du[0]])); // na linha da terra a normal é a mesma dela
        return [q.em(y, z), u, cor(y, u[1])];
      }).fim();
    }
  }
  const arco = (x, y, w, h, n = 12) => { const r = w / 2, q = [[x - r, y], [x + r, y]]; for (let i = 0; i <= n; i++) q.push([x + r * Math.cos(Math.PI * i / n), y + h - r + r * Math.sin(Math.PI * i / n)]); return q; };
  function placa(o, pts, z0, z1, cor, op = {}) { const { furos = [], ...q } = op, c = l => l.map(v => new T.Vector2(...v)), f = new T.Shape(c(pts)); for (const u of furos) f.holes.push(new T.Path(c(u))); const g = new T.ExtrudeGeometry(f, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); return o.por(g, cor, q); }
  const moldura = (o, [x, y, w, h], z0, z1, g, cor) => placa(o, arco(x, y - g, w + 2 * g, h + 2 * g), z0, z1, cor, { furos: [arco(x, y, w, h)] });
  function corta(o, y) { // parte os triângulos da última peça na altura y, para a cor mudar em linha reta e casar com a da curva
    const ult = o.partes.length - 1, g = o.partes[ult].index ? o.partes[ult].toNonIndexed() : o.partes[ult], nomes = Object.keys(g.attributes), sai = Object.fromEntries(nomes.map(n => [n, []])), le = i => Object.fromEntries(nomes.map(n => [n, Array.from({ length: g.attributes[n].itemSize }, (_, j) => g.attributes[n].getComponent(i, j))]));
    for (let i = 0; i < g.attributes.position.count; i += 3) {
      const v = [le(i), le(i + 1), le(i + 2)], lado = [1, -1].map(s => { const l = []; v.forEach((a, j) => { const b = v[(j + 1) % 3], da = s * (a.position[1] - y), db = s * (b.position[1] - y); if (da >= 0) l.push(a); if (da * db < 0) l.push(Object.fromEntries(nomes.map(n => [n, a[n].map((x, q) => x + (b[n][q] - x) * da / (da - db))]))); }); return l; });
      if (lado[1].length < 3 || v.every(a => a.position[1] <= y)) { for (const a of v) for (const n of nomes) sai[n].push(...a[n]); continue; }
      for (const l of lado) for (let j = 1; j + 1 < l.length; j++) for (const a of [l[0], l[j], l[j + 1]]) for (const n of nomes) sai[n].push(...a[n]);
    }
    const f = new T.BufferGeometry(); for (const n of nomes) f.setAttribute(n, new T.BufferAttribute(new Float32Array(sai[n]), g.attributes[n].itemSize)); o.partes[ult] = f;
  }
  const frente = (t, vaos) => o => {
    let v = numeros(o); const e = F + CAPA + EMENDA, m = F + CAPA + FRENTES[t]; if (!v.length) v = [0, t === 'pontaonda' ? 0 : e, 0, m, 0, e, 0]; // na mão, ainda sem vizinha
    const chao = F + v[0] * H, pe = v[0] ? 0 : -F, p = [[v[1], v[2]], [v[3], v[4]], [v[5], v[6]]], topo = []; for (let i = 2 * N; i >= 0; i--) { const x = i / N - 1, [h] = linha(p, x); topo.push([x, Math.max(pe + 0.002, h - CAPA * forca(h) - chao)]); }
    placa(o, [[-1, pe], [1, pe], ...topo], -ATRAS, FORA, REBOCO, { furos: vaos.map(([x, y, w, h]) => arco(x, y - 0.03, w + 0.06, h + 0.06)) }); // o vão da parede fica escondido atrás da moldura
    corta(o, SUJO - F - v[0] * H); const g = o.partes[o.partes.length - 1].attributes; for (let i = 0; i < g.position.count; i++) g.color.setXYZ(i, ...reboco(g.position.getY(i) + F)); // a cor vem da altura contada do chão: igual nas vizinhas
    faixa(o, 2 * N, i => { const x = i / N - 1, [h, d] = linha(p, x); return { h, d, f: 1, n: [-d, 1, 0], em: (y, z) => [x, y - chao, z], vira: u => u }; });
  };
  function porta(o) {
    const V = [0, 0.001, 1.24, 1.98]; frente('portaonda', [V])(o); moldura(o, V, -ATRAS - 0.02, FORA + 0.05, 0.1, BRANCO); 
    for (const s of [-1, 1]) o.folha({ em: [s * 0.62, 0, 0.06], abre: -s, graus: 90 }, () => {
      placa(o, Pecas.metadeDe(arco(...V), s), -0.06, 0, PORTA, { base: PORTA2 });
      for (const [x, l] of [[0.01, 0.02], [0.2, 0.02], [0.4, 0.02]]) { const h = 1.34 + Math.sqrt(0.62 ** 2 - x * x); o.por(new T.BoxGeometry(l, h, 0.09), PORTA2, { x: s * x, y: h / 2, z: -0.025 }); }
      for (const z of [0.05, -0.11]) o.bola(0.045, o.est.c.metal, { x: s * 0.1, y: 0.95, z, lados: 8 }); for (const y of [0.4, 1.35]) o.por(new T.BoxGeometry(0.36, 0.05, 0.02), PAU, { x: s * 0.42, y, z: 0.015 });
      // a travessa de dentro para antes da dobradiça: aberta para dentro, o resto entraria na moldura
      o.por(new T.BoxGeometry(0.46, 0.12, 0.04), PAU, { x: s * 0.25, y: 0.62, z: -0.08 });
    });
    o.bloco(1.3, 0.06, 0.2, SOLEIRA, { y: 0.01, z: FORA, r: 0.02 });
  }
  function arcos(o) {
    const c = o.est.c, V = [[-0.45, 0.24, 0.66, 1.3], [0.45, 0.24, 0.66, 1.3]]; frente('arcosonda', V)(o);
    for (const q of V) { const [x, y, w, h] = q; moldura(o, q, -ATRAS - 0.02, FORA + 0.04, 0.07, BRANCO); placa(o, arco(...q), -0.1, -0.08, c.vidro, { luz: o.est.acesa, base: c.vidro2 }); o.por(new T.BoxGeometry(0.045, h, 0.05), PAU, { x, y: y + h / 2, z: -0.06 }).por(new T.BoxGeometry(w, 0.045, 0.05), PAU, { x, y: y + h * 0.55, z: -0.06 }); }
    o.bloco(1.7, 0.09, 0.3, BRANCO, { y: 0.14, z: FORA + 0.08, r: 0.03 }); if (o.est.acesa) o.brilhos.push([0, 0.9, 0.3, 1.5]);
  }

  // ---------- curva, fundo, teto e chaminé ----------
  const ARCO = 16, noArco = i => { const f = Math.PI / 2 * i / ARCO, c = Math.cos(f), s = Math.sin(f); return { c, s, x: 1 - 2 * c, z: 1 - 2 * s }; }; // i = 0 na quina (-1, +1), i = ARCO na quina (+1, -1); (c, s) aponta para o jardim
  function curva(o) {
    let v = numeros(o); const alto = F + CAPA + EMENDA; if (!v.length) v = [alto, alto, alto, alto, alto, alto, alto, alto, alto].flatMap(h => [h, 0, 0]);
    const p = Array.from({ length: 9 }, (_, i) => v.slice(i * 3, 3 + i * 3)), cor = verde(o.est), M = 4, topo = h => Math.max(0.002, h - CAPA * forca(h)) - F;
    const beira = i => i <= ARCO / 2 ? [-1, 1 - i / N] : [-1 + (i - ARCO / 2) / N, -1];
    new Pele(o).grade(ARCO, M, (i, j) => { const q = noArco(i), [a, b] = beira(i), w = j / M, x = j === M ? q.x : a + (q.x - a) * w, z = j === M ? q.z : b + (q.z - b) * w, [h, hx, hz] = gramado(p, x + 1, z + 1), u = unit([-hx, 1, -hz]); return [[x, h - F, z], u, cor(h, u[1])]; }).fim();
    const ponto = i => { const q = noArco(i), [h, hx, hz] = gramado(p, q.x + 1, q.z + 1); return { h, d: hx * q.s - hz * q.c, f: 1, raio: 0.5, n: [-hx, 1, -hz], em: (y, z) => [q.x + q.c * z, y - F, q.z + q.s * z], vira: u => [u[0] * q.s + u[2] * q.c, u[1], -u[0] * q.c + u[2] * q.s] }; };
    faixa(o, ARCO, ponto);
    new Pele(o).grade(ARCO, 2, (i, j) => { const q = noArco(i), y1 = topo(ponto(i).h), y = [y1, Math.min(SUJO - F, (y1 - F) / 2), -F][j]; return [[q.x + q.c * FORA, y, q.z + q.s * FORA], [q.c, 0, q.s], reboco(y + F)]; }).fim();
    for (const g of v.slice(27)) if (g > 1 && g < 4) barranco(o, p, g, F, 0); // os dois lados do jardim nunca têm terra
  }
  function fundo(o) { // parede de trás em curva, com a terra que sobra no canto do quadrado
    const e = o.est.esp / 2, R = 2 - e, rod = 0.16, pau = new T.Color(PAU).toArray(), n = 12, a = i => { const f = Math.PI / 2 * i / n; return [Math.cos(f), Math.sin(f)]; };
    const faixaDe = (y0, y1, cor, r) => new Pele(o).grade(n, cor ? 1 : 2, (i, j) => { const [c, s] = a(i), y = cor ? [y1, y0][j] : [y1, SUJO - F, y0][j]; return [[1 - c * r, y, 1 - s * r], [c, 0, s], cor || reboco(y + F)]; }).fim();
    faixaDe(0, H + 0.04, null, R); faixaDe(-0.2, rod, pau, R - 0.02);
    for (const [x, z, nx, nz] of [[-1, 0, -1, 0], [0, -1, 0, -1]]) o.por(new T.PlaneGeometry(2, H).rotateY(Math.atan2(nx, nz)), BARRANCO, { x, y: H / 2, z });
    const f = new T.Shape([new T.Vector2(-1, -1), new T.Vector2(1, -1), ...Array.from({ length: n + 1 }, (_, i) => { const [c, s] = a(n - i); return new T.Vector2(1 - c * R, 1 - s * R); })]); o.por(new T.ShapeGeometry(f).rotateX(Math.PI / 2).scale(1, 1, 1), BARRANCO, { y: H });
    const g = o.partes[o.partes.length - 1].attributes, P = g.position.array, Q = g.normal.array; for (let i = 0; i < P.length; i += 9) for (let j = 0; j < 3; j++) { const x = P[i + 3 + j]; P[i + 3 + j] = P[i + 6 + j]; P[i + 6 + j] = x; } for (let i = 0; i < Q.length; i += 3) { Q[i] = 0; Q[i + 1] = 1; Q[i + 2] = 0; } // face para cima
  }
  const SOBE = 0.55, abobada = r => 0.03 + SOBE * (1 - Math.min(1, r / 2) ** 2); // forro: quarto de cúpula com o meio na quina (+1, +1)
  function teto(o) {
    let v = numeros(o); if (!v.length) v = [...[BEIRAL, BEIRAL, BEIRAL, BEIRAL, TETO, TETO, BEIRAL, TETO, TETO].flatMap(h => [h, 0, 0]), 2, 3]; relva(o, v, F + H, F + H);
    const furo = v.slice(27).includes(FURO), n = 8, m = 7, claro = new T.Color('#e6c39c'), tabuas = [0, 1, 2].map(i => claro.clone().multiplyScalar(1 - i * 0.07).toArray()), M = new Pele(o);
    const clareia = (cor, r) => { const k = 1 + 0.32 * Math.max(0, 1 - r / 1.5); return cor.map(q => Math.min(1, q * k)); }; // com claraboia, as fiadas do meio saem e o forro clareia perto do poço
    for (let j = furo ? ARO : 0; j < m; j++) M.grade(n, 1, (i, q) => { const f = Math.PI / 2 * i / n, r = 2 * (j + q) / m, c = Math.cos(f), s = Math.sin(f), d = SOBE * r / 2, u = unit([-c * d, -1, -s * d]); return [[1 - c * r, abobada(r), 1 - s * r], u, furo ? clareia(tabuas[j * 2 % 3], r) : tabuas[j * 2 % 3]]; });
    M.grade(n, 1, (i, q) => { const f = Math.PI / 2 * i / n, c = Math.cos(f), s = Math.sin(f), k = q ? 2 / Math.max(c, s) : 2; return [[1 - c * k, 0.03, 1 - s * k], [0, -1, 0], tabuas[0]]; }).fim();
    for (const f of [Math.PI / 8, 3 * Math.PI / 8]) { const r0 = furo ? 2 * ARO / m + 0.1 : 0, pts = Array.from({ length: 7 }, (_, i) => { const r = r0 + (1.9 - r0) * i / 6; return new T.Vector3(1 - Math.cos(f) * r, abobada(r) - 0.05, 1 - Math.sin(f) * r); }); o.por(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 7, 0.06, 5), PAU); } // caibros até o meio, sem ponta solta
    if (!furo) o.por(new T.CylinderGeometry(0.17, 0.13, 0.12, 5, 1, false, Math.PI, Math.PI / 2), PAU, { x: 1, y: abobada(0) - 0.07, z: 1 });
    new Pele(o).grade(12, 2, (i, j) => { const f = Math.PI / 2 * i / 12, c = Math.cos(f), s = Math.sin(f), [r, y, nr, ny] = [[1.84, abobada(1.84), -1, 0], [1.8, -0.1, -0.8, -0.6], [2, -0.12, 0, -1]][j]; return [[1 - c * r, y, 1 - s * r], [-c * nr, ny, -s * nr], new T.Color(PAU).toArray()]; }).fim(); // rodateto cobre o encontro com a parede
  }
  const NO_CANTO = 1.34; // distância da lareira e da chaminé até o meio da cúpula
  function chamine(o) { // torta, no mesmo lugar da lareira do canto
    const d = 1 - NO_CANTO * Math.SQRT1_2, pts = [[0, o.feitio ? -0.14 : 0.36], [-0.04, 0.9], [0.1, 1.5], [0.03, 2]].map(([x, y]) => new T.Vector3(d + x, y, d)), curva3 = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(curva3, 7, 0.32, 10), P = g.attributes.position;
    for (let i = 0; i <= 7; i++) { const c = curva3.getPointAt(i / 7), e = 1.12 - 0.3 * i / 7; for (let j = 0; j <= 10; j++) { const q = i * 11 + j; P.setXYZ(q, c.x + (P.getX(q) - c.x) * e, c.y + (P.getY(q) - c.y) * e, c.z + (P.getZ(q) - c.z) * e); } }
    o.por(g, BRANCO, { base: REBOCO }).cil(0.33, 0.3, 0.13, '#d9764f', { x: d + 0.03, y: 2, z: d, lados: 12 }).cil(0.2, 0.2, 0.02, '#4a3038', { x: d + 0.03, y: 2.07, z: d, lados: 10 });
  }

    // claraboia baixa e larga no alto da cúpula de grama: gola de reboco por fora, vidro, poço claro que atravessa a terra e o forro, aro de madeira por dentro.
  // Fica no meio dos quatro tetos (a quina +1, +1 da peça); cada teto abre a sua parte do recorte quando ela está lá (FURO no feitio)
  function claraboia(o) {
    const L = 24, topo = TETO - F - H + 0.1, baixo = abobada(POCO) - 0.07, cor = c => new T.Color(c).toArray(), br = cor(BRANCO), rb = cor(REBOCO), pau = cor(PAU), luz = cor('#fff4d8');
    // faixa em volta do meio: pts = [raio, altura] de cima para baixo ou de fora para dentro; n(c, s) = para onde a face olha
    const anel = (pts, n, cores, luzes) => { for (const vira of [0, 1]) { const P = new Pele(o); P.luz = luzes; P.grade(L, pts.length - 1, (i, j) => { const a = 2 * Math.PI * (vira ? L - i : i) / L, c = Math.cos(a), s = Math.sin(a); return [[1 + c * pts[j][0], pts[j][1], 1 + s * pts[j][0]], n(c, s), cores[j] || cores[0]]; });
      const [a, b, d] = [0, 3, 6].map(q => new T.Vector3(...P.p.slice(q, q + 3))), g = b.sub(a).cross(d.sub(a)); if (g.dot(new T.Vector3(...P.n.slice(0, 3))) > 0) { P.fim(); return; } } };
    anel([[GOLA, topo], [GOLA + 0.03, topo - 0.32]], (c, s) => [c, 0, s], [br, rb]); // gola por fora, entra na grama
    anel([[GOLA, topo], [POCO + 0.03, topo]], () => [0, 1, 0], [br]); // beirada de cima
    anel([[POCO, topo], [POCO, baixo]], (c, s) => [-c, 0, -s], [luz], true); // poço claro, virado para dentro
    anel([[POCO + 0.09, baixo + 0.3], [POCO + 0.09, baixo]], (c, s) => [c, 0, s], [pau]); // aro de madeira por baixo do forro
    anel([[POCO + 0.09, baixo], [POCO, baixo]], () => [0, -1, 0], [pau]);
    o.por(new T.SphereGeometry(POCO + 0.04, 20, 5, 0, 2 * Math.PI, 0, Math.PI / 2), o.est.c.vidro, { x: 1, y: topo - 0.03, z: 1, sy: 0.32, vidro: true });
    for (const ry of [0, Math.PI / 2]) o.por(new T.TorusGeometry(POCO + 0.04, 0.028, 5, 14, Math.PI), BRANCO, { x: 1, y: topo - 0.03, z: 1, ry, sy: 0.32 });
    if (o.est.acesa) o.brilhos.push([1, topo + 0.2, 1, 1.8]);
  }
  Object.assign(FORMAS, { terra, portaonda: porta, arcosonda: arcos, pontaonda: frente('pontaonda', []), curvaonda: curva, fundoonda: fundo, tetoonda: teto, chamineonda: chamine, claraboiaonda: claraboia });
  Object.assign(PECAS, { portaonda: 'Frente com porta em arco', arcosonda: 'Frente com duas janelas em arco', pontaonda: 'Ponta que nasce do chão', curvaonda: 'Curva que abraça o jardim', fundoonda: 'Parede de trás curva', tetoonda: 'Teto de grama em cúpula', chamineonda: 'Chaminé torta', claraboiaonda: 'Claraboia do teto de grama' }); // a terra não é peça: fica num mapa à parte
  CATEGORIAS.push({ nome: 'Colina', pecas: ['portaonda', 'arcosonda', 'pontaonda', 'curvaonda', 'fundoonda', 'tetoonda', 'chamineonda', 'claraboiaonda', 'levantarterra', 'abaixarterra'] });
  FORMAS.levantarterra = terra; FORMAS.abaixarterra = o => relva(o, plano(BLOCO / 3), 0, 0); Object.assign(PECAS, { levantarterra: 'Levantar terra', abaixarterra: 'Abaixar terra' }); // figuras da estante: ligam o modo, não são peças
  Pecas.PAREDES_NOVAS.push('portaonda', 'arcosonda', 'pontaonda'); (Pecas.PASSAGENS_NOVAS ||= []).push('portaonda'); (Pecas.PORTAS_NOVAS ||= []).push('portaonda'); (Pecas.FOLHAS_NOVAS ||= {}).portaonda = [[-0.62, 1, 0.62, 90], [0.62, -1, 0.62, 90]];
  Object.assign(Pecas.FAMILIAS, { curvaonda: 'd', fundoonda: 'd', tetoonda: 't', chamineonda: 'h', claraboiaonda: 'h' }); Object.assign(Pecas.IGUAIS, { tetoonda: 'piramide' });
  Object.assign(Pecas.ALTURAS, { portaonda: 1.1, arcosonda: 1.1, pontaonda: 0.8, curvaonda: 1.1, fundoonda: 1.1, tetoonda: 0.6, chamineonda: 1.5, claraboiaonda: 1 });

  // ---------- regras ----------
  const borda = (i, k, l, r) => r === 0 ? `e,z,${i},${k + 1},${l}` : r === 2 ? `e,z,${i},${k},${l}` : r === 1 ? `e,x,${i + 1},${k},${l}` : `e,x,${i},${k},${l}`, METADES = ['', ',a', ',b'];
  function falta(p, tem) { // '' = tem apoio; undefined = vale a regra comum do motor
    const { t, i, k, l, r } = p;
    if (t === 'pontaonda') return l ? 'a ponta nasce do chão' : '';
    if (t === 'curvaonda') return l ? 'a curva fica no térreo' : '';
    if (t === 'fundoonda') { const q = tem(`c,${i},${k},${l}`); return q && !['degrau', 'fundtri', 'pisotri'].includes(q.t) ? l ? 'a parede curva fica no térreo' : '' : 'falta uma base inteira embaixo'; }
    if (t === 'chamineonda') return tem(`t,${i},${k},${l}`)?.t === 'tetoonda' ? '' : 'essa chaminé vai em cima do teto de grama';
    if (t === 'claraboiaonda') { // no alto da cúpula: os quatro tetos têm de estar lá, virados para o mesmo meio, e só cabe uma
      const q = tem(`t,${i},${k},${l}`); if (!q || q.t !== 'tetoonda') return 'essa claraboia vai em cima do teto de grama'; const meio = p => { const [a, b] = gira(p.r, 1, 1); return `${2 * p.i + 1 + a},${2 * p.k + 1 + b}`; };
      if (!daCupula(q).every(([x, z]) => { const v = tem(`t,${x},${z},${l}`); return v && v.t === 'tetoonda' && meio(v) === meio(q); })) return 'a claraboia fica no alto da cúpula. Complete antes os quatro tetos';
      return daCupula(q).some(([x, z]) => (x !== i || z !== k) && tem(`h,${x},${z},${l}`)?.t === 'claraboiaonda') ? 'essa cúpula já tem claraboia' : '';
    }
    if (t !== 'tetoonda') return; if (l !== 1) return l ? 'o teto de grama fica em cima do térreo' : 'precisa de parede embaixo';
    if (tem(`d,${i},${k},0`)?.t === 'fundoonda') return '';
    for (let g = 0; g < 4; g++) { const q = tem(borda(i, k, 0, g)); if (q && (Pecas.encosta.parede(q.t))) return ''; if (tetoEm(tem, i + DIR[g][0], k + DIR[g][1])) return ''; }
    return 'precisa de parede embaixo';
  }
  const quinas = (i, k, r) => { const [a, b] = DIR[r], [c, d] = DIREITA[r], x = 2 * i + 1 + a, z = 2 * k + 1 + b; return [[x - c, z - d], [x + c, z + d]]; };
  function ocupa(p, tem, terra) { // '' = pode
    const { t, i, k, l, r } = p, c = `${i},${k}`;
    if (terra(i, k) && l < 1 && Pecas.encosta.deQuadrado(t)) return 'tem terra nesse lugar';
    if (l < 1 && t !== 'curvaonda' && Pecas.encosta.deQuadrado(t) && curvaEm(tem, i, k)) return 'a curva da colina ocupa esse quadrado';
    if (t === 'curvaonda') {
      if (['c', 'k', 'm', 'v'].some(f => METADES.some(m => tem(`${f},${c},${f === 'c' ? 0 : -1}${m}`)))) return 'a curva precisa do quadrado livre';
      for (let g = 0; g < 4; g++) if (METADES.some(m => tem(borda(i, k, 0, g) + m))) return 'tem uma parede encostada na curva. Tente girar';
    }
    if (FRENTES[t]) {
      const [a, b] = DIR[r]; if (curvaEm(tem, i, k) || curvaEm(tem, i + a, k + b)) return 'a curva já fecha esse lado';
      for (const [x, z] of quinas(i, k, r)) for (const [u, v] of r % 2 ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]) if (frenteEm(tem, x + u, z + v)) return 'aqui as duas frentes fariam uma quina. Use a curva entre elas';
    }
    return '';
  }
  // o lado certo de cada peça curva, pelo que já está em volta; undefined = tanto faz
  function giro(p, tem) {
    const { t, i, k } = p, base = (a, b) => tem(`c,${i + a},${k + b},0`), notas = [];
    if (t === 'tetoonda' && tem(`d,${i},${k},0`)?.t === 'fundoonda') return tem(`d,${i},${k},0`).r;
    for (let r = 0; r < 4; r++) {
      let n = 0;
      if (t === 'curvaonda') for (const [x, z, a, b] of [[2, -1, 0, 1], [-1, 2, 1, 0]]) { const [u, v] = gira(r, x, z), q = frenteEm(tem, 2 * i + 1 + u, 2 * k + 1 + v), [c, d] = gira(r, a, b); if (q && DIR[q.r][0] === c && DIR[q.r][1] === d) n++; }
      else if (t === 'tetoonda' || t === 'fundoonda') for (const [x, z, fora] of [[-1, 0, 1], [0, -1, 1], [1, 0, 0], [0, 1, 0]]) { const [a, b] = gira(r, x, z), q = base(a, b); if ((!q || q.t === 'degrau') === !!fora) n++; }
      else return;
      notas.push(n);
    }
    const m = Math.max(...notas); return m && notas.filter(n => n === m).length === 1 ? notas.indexOf(m) : undefined;
  }
  // "Cobrir a casa": dois blocos encostados no cômodo, um no anel de fora e nas costas das alas, nada no jardim. livre(i, k) diz se o quadrado aceita terra
  function cobrir(pecas, livre) {
    const tetos = pecas.filter(p => p.t === 'tetoonda' || p.t === 'fundoonda'), alas = pecas.filter(p => p.t === 'curvaonda' || p.t === 'pontaonda'), jardim = new Set(), quer = new Map(); if (!tetos.length) return [];
    const poe = (i, k, n) => { const c = `${i},${k}`; quer.set(c, Math.max(n, quer.get(c) || 0)); };
    for (const p of pecas) if (FRENTES[p.t]) for (let n = 1; n < 6; n++) jardim.add(`${p.i + DIR[p.r][0] * n},${p.k + DIR[p.r][1] * n}`);
    for (const p of alas) if (p.t === 'curvaonda') { const [a, b] = gira(p.r, 1, 1); for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) if (x || z) jardim.add(`${p.i + a * x},${p.k + b * z}`); }
    for (const p of tetos) for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) poe(p.i + a, p.k + b, Math.max(Math.abs(a), Math.abs(b)) < 2 ? 2 : 1);
    for (const p of alas) if (p.t === 'pontaonda') poe(p.i, p.k, 1); else for (const q of [[-1, 0], [0, -1], [-1, -1]]) { const [a, b] = gira(p.r, ...q); poe(p.i + a, p.k + b, 1); }
    return [...quer].map(([c, n]) => [...c.split(',').map(Number), n]).filter(([i, k]) => !jardim.has(`${i},${k}`) && livre(i, k));
  }
  // no quadrado da parede curva o móvel encosta de costas na curva, virado para o meio da sala. caixa = o que ele ocupa, no giro zero
  function noCanto(p, tem, caixa) {
    const q = tem(`d,${p.i},${p.k},${p.l}`); if (!q || q.t !== 'fundoonda' || !caixa) return null;
    const w = Math.max(Math.abs(caixa.min.x), Math.abs(caixa.max.x)), D = Math.sqrt(Math.max(0.2, 1.8 ** 2 - w * w)) + caixa.min.z, [a, b] = gira(q.r, 1, 1); return { x: a - a * D * Math.SQRT1_2, z: b - b * D * Math.SQRT1_2, ang: Math.atan2(a, b) };
  }
  Pecas.encosta = { usa, feitio, falta, ocupa, giro, cobrir, noCanto, controle, gramado, linha, FRENTES, BLOCO, LONGE: 2 };
})();
