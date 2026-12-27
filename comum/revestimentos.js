// Revestimentos de piso: trocam só o desenho de cima de uma base ou piso já colocado, na mesma altura e sem tirar nada.
// A posição na lista (a partir de 1) é gravada nas casas salvas: nunca mudar a ordem, só acrescentar no fim. 0 = piso original da peça.
(function () {
  const T = THREE, { F, FORMAS, PECAS, CATEGORIAS, Relevo, tom } = Pecas, G = Math.PI / 2, L = 0.99;
  const sorte = (a, b = 0) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); };
  const varia = (cor, a, b, f) => tom(cor, Math.round((sorte(a, b) - 0.5) * 4) / 2 * f);
  const ret = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  // corta um polígono convexo por outro (os dois no mesmo sentido): o desenho segue o contorno do triângulo e da meia base
  function corta(p, contorno) {
    for (let i = 0; i < contorno.length && p.length; i++) {
      const [ax, ay] = contorno[i], [bx, by] = contorno[(i + 1) % contorno.length], d = q => (bx - ax) * (q[1] - ay) - (by - ay) * (q[0] - ax), r = [];
      p.forEach((q, j) => { const s = p[(j + 1) % p.length], a = d(q), b = d(s); if (a >= 0) r.push(q); if (a * b < 0) { const t = a / (a - b); r.push([q[0] + (s[0] - q[0]) * t, q[1] + (s[1] - q[1]) * t]); } }); p = r;
    }
    const area = p.reduce((s, q, j) => { const n = p[(j + 1) % p.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0) / 2; return area > 0.004 ? p : null;
  }
  // m.pedra = peça com quina macia; m.risca = desenho chapado por cima dela
  const grade = (n, fn) => { const w = 2 / n; for (let f = 0; f < n; f++) for (let j = 0; j < n; j++) fn(-1 + j * w, -1 + f * w, w, f, j); };
  const REVESTIMENTOS = [
    { nome: 'Cerâmica lisa', junta: '#cdb59b', faz(m) { grade(4, (x, y, w, f, j) => m.pedra(ret(x, y, w, w), varia('#f0dfc6', f, j, 0.05), 0.012, 0.022)); } },
    { nome: 'Xadrez', junta: '#8a82a0', faz(m) { grade(4, (x, y, w, f, j) => m.pedra(ret(x, y, w, w), (f + j) % 2 ? '#4b5480' : '#fbf0dc', 0.01, 0.02)); } },
    { nome: 'Taco espinha de peixe', junta: '#6b3d35', faz(m) { // deitada em (y + 4n, y) e em pé em (y + 3 + 4n, y): repete a cada metro, então emenda entre células
      const w = 0.25; for (let k = -1; k < 8; k++) for (let n = -3; n < 3; n++) { m.pedra(ret(-1 + (k + 4 * n) * w, -1 + k * w, 2 * w, w), varia('#c08455', k & 3, 1, 0.14), 0.007, 0.012); m.pedra(ret(-1 + (k + 3 + 4 * n) * w, -1 + k * w, w, 2 * w), varia('#a56b45', k & 3, 2, 0.14), 0.007, 0.012); } } },
    { nome: 'Tábua corrida', junta: '#6b3d35', faz(m) { const w = 0.25; for (let f = 0; f < 8; f++) { const c = -1 + [0.5, 1.5, 1, 0.25, 1.25, 1.75, 0.75, 1.5][f]; for (const [a, b, s] of [[-1, c, f + 9], [c, 1, f]]) m.pedra(ret(a, -1 + f * w, b - a, w), varia('#b9794e', s === f ? f : (f + 3) % 8, 4, 0.13), 0.007, 0.016); } } },
    { nome: 'Ladrilho hidráulico', junta: '#d8c7ae', faz(m) { grade(4, (x, y, w) => {
      m.pedra(ret(x, y, w, w), '#f6e8cf', 0.006, 0.012); const cx = x + w / 2, cy = y + w / 2, los = k => [[cx, cy - k], [cx + k, cy], [cx, cy + k], [cx - k, cy]], q = w / 2 - 0.022;
      m.risca(los(0.19), '#2f7f86', 0.002); m.risca(los(0.115), '#f6e8cf', 0.004); m.risca(los(0.06), '#d9744f', 0.006);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const t = [[cx + a * q, cy + b * q], [cx + a * (q - 0.13), cy + b * q], [cx + a * q, cy + b * (q - 0.13)]]; m.risca(a * b > 0 ? t : t.reverse(), '#d9744f', 0.002); } }); } },
    { nome: 'Cimento queimado', junta: '#77748a', faz(m) { m.pedra(ret(-1, -1, 2, 2), '#a5a2b3', 0.006, 0.014); for (const [x, y, r, k] of [[-0.45, -0.4, 0.42, 0.08], [0.42, 0.3, 0.5, -0.05], [-0.3, 0.55, 0.3, 0.05], [0.55, -0.55, 0.28, 0.07]]) m.risca(Array.from({ length: 9 }, (_, j) => { const a = j / 9 * 2 * Math.PI, q = r * (0.8 + sorte(j, r * 9) * 0.35); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.75]; }), tom('#a5a2b3', k), 0.002); } },
    { nome: 'Mármore', junta: '#cfc6d6', faz(m) { grade(2, (x, y, w, f, j) => {
      m.pedra(ret(x, y, w, w), varia('#f7f1ee', f, j, 0.03), 0.006, 0.01); const s = (f + j) % 2, p = (u, v) => [x + w * (s ? u : 1 - u), y + w * v];
      for (const [ps, e, k] of [[[[0.03, 0.2], [0.35, 0.38], [0.6, 0.62], [0.97, 0.78]], 0.026, 0], [[[0.35, 0.38], [0.45, 0.72], [0.62, 0.97]], 0.014, 0.35], [[[0.6, 0.62], [0.8, 0.4], [0.97, 0.3]], 0.012, 0.35]]) for (let i = 0; i + 1 < ps.length; i++) m.linha(p(...ps[i]), p(...ps[i + 1]), e, tom('#aba3b8', k), 0.002); }); } },
    { nome: 'Tijolinho', junta: '#d9bda0', faz(m) { for (let f = 0; f < 8; f++) for (let j = -1; j < 4; j++) m.pedra(ret(-1 + j * 0.5 + (f % 2 ? 0.25 : 0), -1 + f * 0.25, 0.5, 0.25), varia('#bd6349', f, (j + 4) % 4, 0.14), 0.012, 0.018); } },
    { nome: 'Pedra', junta: '#6a6480', faz(m) { [[0, 0, 7, 5], [7, 0, 5, 3], [12, 0, 4, 6], [7, 3, 5, 5], [0, 5, 4, 6], [4, 5, 3, 3], [12, 6, 4, 4], [4, 8, 5, 4], [9, 8, 3, 4], [12, 10, 4, 6], [0, 11, 4, 5], [4, 12, 8, 4]].forEach(([x, y, w, h], j) => m.pedra(ret(-1 + x / 8, -1 + y / 8, w / 8, h / 8), varia('#a9a2b8', j, 3, 0.14), 0.014, 0.04)); } },
    { nome: 'Tatame', junta: '#4d5a3c', faz(m) { for (const x of [-1, 0]) { m.pedra(ret(x, -1, 1, 2), '#c9c07f', 0.006, 0.016); for (const a of [x + 0.02, x + 0.9]) m.risca(ret(a, -0.98, 0.08, 1.96), '#3f6652', 0.002); for (let j = 1; j < 10; j++) m.linha([x + 0.11, -1 + j * 0.2], [x + 0.89, -1 + j * 0.2], 0.012, '#b5ab69', 0.002); } } },
  ];

  const ONDE = { fundacao: F, fundtri: F, meiabase: F, palafita: F, piso: 0.06, pisotri: 0.06, meiopiso: 0.06 };
  const contorno = t => /tri$/.test(t) ? [[-L, -L], [L - 0.02, -L], [-L, L - 0.02]] : /^mei/.test(t) ? [[-L, 0.01], [L, 0.01], [L, L], [-L, L]] : [[-L, -L], [L, -L], [L, L], [-L, L]];

  // desenha a peça, tira o que está à vista em cima e põe o revestimento no lugar; giro mantém o desenho alinhado entre peças viradas para lados diferentes
  function reveste(o, t, n, giro = 0) {
    FORMAS[t](o); const y = ONDE[t], R = new Relevo(), d = REVESTIMENTOS[n - 1], q = contorno(t), fora = v => v[1] > y - 0.105 && Math.abs(v[0]) < 1.035 && Math.abs(v[2]) < 1.035;
    for (const l of [o.partes, o.vidros]) for (let j = l.length - 1; j >= 0; j--) if (!(l[j] = semTampo(l[j], fora))) l.splice(j, 1);
    const g = new T.ExtrudeGeometry(new T.Shape(q.map(p => new T.Vector2(p[0], -p[1]))), { depth: 0.07, bevelEnabled: false }); g.rotateX(-G); o.por(g, d.junta, { y: y - 0.1 });
    const c = [1, 0, -1, 0][giro], s = [0, 1, 0, -1][giro], vai = ([a, b]) => [a * c - b * s, a * s + b * c], poe = (p, fn) => { const v = corta(p.map(vai), q); if (v) fn(v); };
    d.faz({
      pedra: (p, cor, folga, bisel) => poe(encolhe(p, folga), v => R.pad(v, cor, 0.03, bisel)), risca: (p, cor, z) => poe(p, v => R.plano(v, cor, 0.03 + z)),
      linha(a, b, e, cor, z) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / l * e / 2, w = (b[0] - a[0]) / l * e / 2; this.risca([[a[0] + x, a[1] - w], [b[0] + x, b[1] - w], [b[0] - x, b[1] + w], [a[0] - x, a[1] + w]], cor, z); },
    });
    R.colar(o, y - 0.03, [1], 'chao'); return o;
  }
  const encolhe = (p, f) => { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return ret(Math.min(...xs) + f, Math.min(...ys) + f, Math.max(...xs) - Math.min(...xs) - 2 * f, Math.max(...ys) - Math.min(...ys) - 2 * f); };
  function semTampo(g, fora) {
    const p = g.attributes.position, fica = []; for (let i = 0; i < p.count; i += 3) if (![0, 1, 2].every(j => fora([p.getX(i + j), p.getY(i + j), p.getZ(i + j)]))) fica.push(i, i + 1, i + 2);
    if (fica.length === p.count) return g; if (!fica.length) return null; const r = new T.BufferGeometry();
    for (const [k, a] of Object.entries(g.attributes)) { const n = a.itemSize, v = new a.array.constructor(fica.length * n); fica.forEach((i, j) => { for (let e = 0; e < n; e++) v[j * n + e] = a.array[i * n + e]; }); r.setAttribute(k, new T.BufferAttribute(v, n, a.normalized)); }
    return r;
  }

  // na roda eles aparecem como peças: a miniatura é um piso já revestido
  const nomes = REVESTIMENTOS.map((r, j) => { const t = 'revestir' + (j + 1); FORMAS[t] = o => reveste(o, 'piso', j + 1); PECAS[t] = r.nome; return t; });
  FORMAS.revestir0 = o => FORMAS.piso(o); PECAS.revestir0 = 'Piso original';
  CATEGORIAS.splice(4, 0, { nome: 'Pisos', pecas: [...nomes, 'revestir0'] });
  Pecas.REVESTIMENTOS = REVESTIMENTOS; Pecas.REVESTIVEIS = Object.keys(ONDE); Pecas.reveste = reveste;
})();
