// Alçapão com escada de puxar: um piso de cima com tampa. Puxou a cordinha, a tampa desce, a escada desdobra e pousa na célula de baixo.
// Fechado é piso comum (dá para andar em cima). Carregar depois de pecas-novas.js e antes de materiais.js; regras em motor.js, movimento em abre.js.
(function () {
  const T = THREE, { H, FORMAS, PECAS, CATEGORIAS } = Pecas;
  // furo no piso, em medidas da peça; o pé da escada pousa do lado do giro (+z)
  const M = Pecas.ALCAPAO = { x: 0.4, z0: -0.62, z1: 0.76, eixo: [-0.17, -0.58], dobra: 0.7, graus: 64, pe: 0.46, sobe: 0.7, chega: -0.7 };

  function apara(g, e, lim, s) { // fica só o lado (valor - lim) * s >= 0
    const nomes = Object.keys(g.attributes), at = nomes.map(k => g.attributes[k].array), ip = nomes.indexOf('position'), sai = nomes.map(() => []), n = g.attributes.position.count;
    for (let t = 0; t < n; t += 3) {
      const tri = [0, 1, 2].map(v => at.map(l => [l[(t + v) * 3], l[(t + v) * 3 + 1], l[(t + v) * 3 + 2]])), d = tri.map(v => (v[ip][e] - lim) * s); if (d.every(v => v <= 1e-6)) continue;
      const vs = []; tri.forEach((v, j) => { const u = (j + 1) % 3, w = tri[u]; if (d[j] >= 0) vs.push(v); if (d[j] * d[u] < 0) { const k = d[j] / (d[j] - d[u]); vs.push(v.map((x, q) => x.map((y, c) => y + (w[q][c] - y) * k))); } });
      for (let j = 1; j + 1 < vs.length; j++) for (const v of [vs[0], vs[j], vs[j + 1]]) v.forEach((x, q) => sai[q].push(...x));
    }
    if (!sai[ip].length) return null; const r = new T.BufferGeometry(); nomes.forEach((k, q) => r.setAttribute(k, new T.Float32BufferAttribute(sai[q], 3))); return r;
  }
  const corta = (g, ...planos) => planos.reduce((q, p) => q && apara(q, ...p), g);

  FORMAS.alcapao = o => {
    const e = o.est, c = e.c, { x: X, z0, z1, eixo: [ye, ze], dobra } = M, listas = [o.partes, o.luzes, o.vidros], n = listas.map(l => l.length);
    FORMAS.piso(o); const piso = listas.map((l, q) => l.splice(n[q]));
    const em = (planos) => piso.forEach((gs, q) => { for (const g of gs) { const r = corta(g, ...planos); if (r) listas[q].push(r); } });
    // o piso do próprio material, com o furo recortado
    em([[0, -X, -1]]); em([[0, X, 1]]); em([[0, -X, 1], [0, X, -1], [2, z0, -1]]); em([[0, -X, 1], [0, X, -1], [2, z1, 1]]);
    const caixa = (w, h, d, cor, p) => o.por(new T.BoxGeometry(w, h, d), cor, p), zm = (z0 + z1) / 2, comp = z1 - z0;
    for (const s of [-1, 1]) caixa(0.05, 0.21, comp + 0.1, c.moldura, { x: s * (X + 0.025), y: -0.075 }); for (const z of [z0 - 0.025, z1 + 0.025]) caixa(X * 2 + 0.1, 0.21, 0.05, c.moldura, { y: -0.075, z });
    for (const s of [-1, 1]) o.bloco(0.09, 0.06, comp + 0.26, c.moldura, { x: s * (X + 0.05), y: -0.18, z: zm, r: 0.02, seg: 1 }); for (const z of [z0 - 0.06, z1 + 0.06]) o.bloco(X * 2 + 0.18, 0.06, 0.09, c.moldura, { y: -0.18, z, r: 0.02, seg: 1 });

    // tampa do piso: levanta para o lado e fica de guarda-corpo
    o.folha({ em: [-X, 0.06, 0], mexe: (g, u) => { g.rotation.z = 1.66 * Math.min(1, u * 1.6); } }, () => {
      em([[0, -X, 1], [0, X, -1], [2, z0, 1], [2, z1, -1], [1, 0.005, 1]]); caixa(X * 2 - 0.01, 0.02, comp - 0.01, c.piso2, { y: 0.005, z: zm });
    });
    // tampa do forro, com o primeiro lance e a cordinha
    const metal = c.metal, madeira = c.moldura2, abaixo = Math.PI / 180 * M.graus, L1 = dobra - ze, suave = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    o.folha({ em: [0, ye, ze], mexe: (g, u) => { g.rotation.x = abaixo * suave(u / 0.6); } }, () => {
      caixa(X * 2 - 0.03, 0.03, comp - 0.03, c.piso, { y: -0.155, z: zm, base: c.piso2 }); for (const s of [-1, 1]) caixa(0.05, 0.05, L1, madeira, { x: s * 0.27, y: -0.112, z: (ze + dobra) / 2 });
      for (let j = 0; j < 5; j++) caixa(0.5, 0.035, 0.1, madeira, { y: -0.105, z: ze + 0.16 + j * 0.25 });
      for (const s of [-1, 1]) o.cil(0.03, 0.03, 0.05, metal, { x: s * 0.31, y: -0.085, z: dobra, rz: Math.PI / 2, lados: 8 });
    });
    const pai = o.folhas.length;
    // o segundo lance fica dobrado em cima do primeiro e gira meia volta
    const L2 = 0.98, yd = -0.082; o.folha({ pai, em: [0, yd, dobra], mexe: (g, u) => { g.rotation.x = Math.PI * suave((u - 0.45) / 0.55); } }, () => {
      for (const s of [-1, 1]) caixa(0.045, 0.045, L2, madeira, { x: s * 0.215, y: -0.056, z: dobra - L2 / 2 }); for (let j = 0; j < 4; j++) caixa(0.4, 0.035, 0.1, madeira, { y: -0.055, z: dobra - 0.12 - j * 0.25 });
    });
    // a cordinha pende sempre a prumo
    o.folha({ pai, em: [0.3, -0.17, 0.6], mexe: (g, u) => { g.rotation.x = -abaixo * suave(u / 0.6); } }, () => { o.cil(0.009, 0.009, 0.34, c.lencol, { x: 0.3, y: -0.34, z: 0.6, lados: 5 }).bola(0.04, c.tecido, { x: 0.3, y: -0.53, z: 0.6, lados: 8 }); });
  };
  PECAS.alcapao = 'Alçapão com escada'; CATEGORIAS.find(c => c.nome === 'Escada').pecas.splice(2, 0, 'alcapao'); Pecas.ESTRUTURA.push('alcapao'); Pecas.FAMILIAS.alcapao = 'c'; Pecas.ALTURAS.alcapao = 0;
})();
