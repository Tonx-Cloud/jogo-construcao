// Terrenos grandes para obra de bairro: "cidade" (chão livre) e "cais" (rua de um lado, água do outro). Carregar depois de mapas.js e antes de fases.js.
(function () {
  const T = THREE, { Obra } = Pecas, CX = 4, CZ = 4;
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const AREA = { i0: -6, i1: 9, k0: -4, k1: 7 }; // 16 x 12 quadrados, com o mesmo centro do terreno comum

  // contorno de retângulo com cantos redondos; d = quanto entra; rf = raio dos cantos da frente
  function volta(q, d) {
    const p = [], canto = (x, z, r, a) => { for (let j = 0; j <= 8; j++) { const b = a + j / 8 * Math.PI / 2; p.push([x + Math.cos(b) * r, z + Math.sin(b) * r]); } };
    const rt = Math.max(0.4, q.r - d), rf = Math.max(0.4, (q.rf ?? q.r) - d), x0 = q.x0 + d, x1 = q.x1 - d, z0 = q.z0 + d, z1 = q.z1 - d;
    canto(x1 - rf, z1 - rf, rf, 0); canto(x0 + rf, z1 - rf, rf, Math.PI / 2); canto(x0 + rt, z0 + rt, rt, Math.PI); canto(x1 - rt, z0 + rt, rt, Math.PI * 1.5); return p;
  }
  const comMundo = () => !!window.Cenario && Cenario.coletando;
  function terreno(o, q, topo, terra, fundo) {
    if (comMundo()) return;
    const an = [[7, -5], [4.5, -3.6], [1.7, -1.8], [0.2, -0.7], [0, -0.3], [0.3, -0.05], [0.9, 0]].map(([d, y]) => volta(q, d).map(([x, z]) => [x, y, z])), v = [];
    for (let n = 0; n < an.length - 1; n++) an[n].forEach((a, j) => { const u = (j + 1) % an[n].length, b = an[n][u], c = an[n + 1][u], d = an[n + 1][j]; v.push(...a, ...d, ...c, ...a, ...c, ...b); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); o.por(g, terra, { base: fundo, vinco: 1 });
    o.por(new T.ShapeGeometry(new T.Shape(volta(q, 0.45).map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2), topo, { y: 0.004 });
  }
  function copa(o, x, z, s, cores, base) {
    if (comMundo()) { Cenario.junta('copa', x, z, s, cores); return; }
    o.torno([[0.34, 0], [0.2, 0.3], [0.15, 0.9], [0.22, 1.7], [0, 1.8]].map(p => [p[0] * s, p[1] * s]), '#8d5f47', { x, z, lados: 9, base: '#5f3f3a' });
    for (let j = 0; j < 5; j++) { const a = j * 2.2 + x, d = j ? 0.62 : 0; o.bola((j ? 0.74 : 0.98) * s, cores[j % cores.length], { x: x + Math.cos(a) * d * s, z: z + Math.sin(a) * d * s, y: (2.2 + (j % 3) * 0.32) * s, sy: 0.82, base, lados: 13 }); }
  }
  const moita = (o, x, z, s, a, b) => { for (let j = 0; j < 3; j++) o.bola([0.55, 0.42, 0.38][j] * s, a, { x: x + [0, 0.5, -0.45][j] * s, z: z + [0, 0.15, 0.1][j], y: 0.28 * s, base: b, lados: 11 }); };
  const pedra = (o, x, z, s, y = 0) => o.bola(0.6 * s, '#a7a3b4', { x, z, y: y + 0.14 * s, sy: 0.65, base: '#6f6c86', lados: 11 });
  const flores = (o, pts, cores) => pts.forEach(([x, z], j) => o.cil(0.02, 0.02, 0.22, '#5a9a6a', { x, z, y: 0.11, lados: 5 }).bola(0.09, cores[j % cores.length], { x, z, y: 0.25, sy: 0.7, lados: 7 }));
  // cada morro é um objeto próprio: some quando ficaria entre a câmera e a obra
  const morros = (cena, est, lista) => lista.map(([x, z, r, h, cor, base]) => {
    const o = new Obra(est); o.torno([[0, h], [r * 0.3, h * 0.93], [r * 0.62, h * 0.62], [r * 0.88, h * 0.2], [r, -1.5], [0, -1.5]], cor, { base, lados: 28 });
    const g = new T.Mesh(o.geos().corpo, mat); g.position.set(CX + x, 0, CZ + z); g.userData.lado = new T.Vector2(x, z).normalize(); cena.add(g); return g;
  });
  function passaros(cena, n, alto) {
    const asa = new T.BufferGeometry(); asa.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.16, 0.42, 0.05, -0.12, 0, 0, 0.2, 0.42, 0.05, -0.12, 0.86, -0.02, 0.1, 0, 0, 0.2], 3));
    const m = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide }), bs = Array.from({ length: n }, () => { const g = new T.Group(), a = new T.Mesh(asa, m), b = new T.Mesh(asa, m); b.scale.x = -1; g.add(a, b); cena.add(g); return g; });
    return t => bs.forEach((g, j) => { const a = j * 1.7 + t * (0.1 + j % 3 * 0.02), r = 17 + j % 4 * 3, w = Math.sin(t * 5 + j) * Math.max(0, Math.sin(t * 0.5 + j)) * 0.6; g.position.set(CX + Math.cos(a) * r, alto + j % 3 * 1.3 + Math.sin(t * 0.6 + j) * 0.5, CZ + Math.sin(a) * r * 0.75); g.rotation.y = -a; g.children[0].rotation.z = w; g.children[1].rotation.z = -w; });
  }
  function mar(cena) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }), g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    for (const [p, cor] of [[0, '#4a93b4'], [0.2, '#4a93b4'], [0.5, '#8b93bd'], [0.8, 'rgba(236,168,150,.8)'], [1, 'rgba(250,190,150,0)']]) g.addColorStop(p, cor); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.CircleGeometry(120, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(CX, -0.25, CZ); m.renderOrder = -2; cena.add(m);
    // riscos de luz na água, em duas camadas que se alternam
    const riscos = [0, 1].map(n => {
      const gs = Array.from({ length: 34 }, (_, j) => { const a = j * 2.4 + n, r = 4 + Math.sqrt(j / 34) * 34, q = new T.CircleGeometry(0.5 + j % 3 * 0.25, 10); q.scale(1, 0.09, 1); q.rotateX(-Math.PI / 2); q.translate(CX + Math.cos(a) * r, 0, 10 + Math.abs(Math.sin(a)) * r); return q; });
      const q = new T.Mesh(T.mergeGeometries(gs), new T.MeshBasicMaterial({ color: '#fff3dc', transparent: true, opacity: 0.3, depthWrite: false })); q.position.y = -0.235; q.renderOrder = -1; cena.add(q); return q;
    });
    const espuma = new T.Mesh(new T.PlaneGeometry(42, 0.16).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false })); espuma.position.set(CX, -0.236, 6.24); espuma.renderOrder = -1; cena.add(espuma);
    return t => { riscos.forEach((q, j) => { q.material.opacity = 0.22 + Math.sin(t * 0.9 + j * Math.PI) * 0.16; q.position.x = Math.sin(t * 0.25 + j) * 0.5; }); espuma.position.z = 6.2 + Math.sin(t * 0.9) * 0.07; };
  }

  const verdes = ['#7cb56a', '#8cc476', '#6aa862'];
  Pecas.MAPAS.push(
    { id: 'cidade', nome: 'Cidade nova', grande: true, area: AREA, dia: true, ceu: '#2f74c4 0%,#7cbcea 42%,#cfeaf2 74%,#fff4dc 100%', hemi: ['#dcecff', '#c8c090', 1.6], sol: ['#fff0d2', 2.4, [9, 15, 8]],
      morador: [-13, 12.8], inicio: [[1, 13], [3, 13]],
      lista: [[-14.2, 7, 1.2], [-14.4, 1, 1.35], [-14, -5, 1.2], [-10.4, -10.3, 1.3], [-4.6, -10.6, 1.15], [1, -10.4, 1.35], [7, -10.6, 1.2], [13, -10.4, 1.35], [18.6, -10.2, 1.15], [22.2, -5, 1.3], [22.4, 1, 1.15], [22.2, 7.2, 1.3]],
      cenario(o) {
        terreno(o, { x0: -16.2, x1: 24.2, z0: -12.4, z1: 20.2, r: 6 }, '#86bd70', '#9a7f78', '#5a4a78');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, verdes, '#46806a');
        for (const [x, z, s] of [[-14.2, 4, 0.9], [-7.6, -10.4, 0.8], [10, -10.4, 0.9], [22.4, 4, 0.8], [22, 12, 0.9], [-13.4, 16.6, 0.8]]) moita(o, x, z, s, '#8cc476', '#4f8a66');
        for (const [x, z, s] of [[21.2, 15.8, 0.9], [-14, -8.4, 0.8]]) pedra(o, x, z, s);
        flores(o, Array.from({ length: 26 }, (_, j) => [-11 + j * 1.2, 17.2 + (j * 53 % 20) / 14]), ['#ffe08a', '#ff8f9e', '#ffffff']);
      },
      ambiente(cena, est) { this.vivo = passaros(cena, 6, 9); return morros(cena, est, [[-34, -30, 20, 5.5, '#8fb89a', '#5f8f9a'], [-4, -44, 26, 8, '#9cc0a8', '#6a94a6'], [30, -34, 20, 6, '#8fb89a', '#5f8f9a'], [-48, -4, 16, 5, '#9cc0a8', '#6a94a6'], [48, -8, 16, 5, '#9cc0a8', '#6a94a6']]); } },
    { id: 'cais', nome: 'Cais do entardecer', grande: true, area: AREA, ceu: '#2a3f86 0%,#8676b6 38%,#ef9f8e 70%,#ffd6a0 100%', hemi: ['#cfc4f8', '#d8a48c', 1.6], sol: ['#ffd0a0', 2.6, [12, 11, 9]],
      morador: [-13, 3], inicio: [[1, 3], [3, 3]], margem: 3, // daqui para a frente é água
      lista: [[-14.4, -1.4, 1.2], [-14, -6.4, 1.3], [-9.4, -10.4, 1.2], [-3.6, -10.6, 1.3], [2.6, -10.4, 1.15], [8.8, -10.6, 1.3], [15, -10.4, 1.2], [21, -9.4, 1.3], [22.4, -3.4, 1.15]],
      cenario(o) {
        terreno(o, { x0: -17.2, x1: 25.2, z0: -12.4, z1: 6.35, r: 6, rf: 0.6 }, '#7fae78', '#8f7f92', '#5a4a78');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#86b070', '#98bc78', '#76a26a'], '#4d7a6c');
        for (const [x, z, s] of [[-14.2, -3.9, 0.8], [5.6, -10.4, 0.8], [22.4, 0.4, 0.8]]) moita(o, x, z, s, '#90ba78', '#4f8068');
        for (let j = 0; j < 21; j++) o.bloco(1.94, 0.3, 0.62, ['#b3abc2', '#a39bb8', '#aba2bb'][j % 3], { x: -16 + j * 2, z: 5.98, y: -0.12, r: 0.06, seg: 1 }); // beira de pedra
        o.bloco(41.6, 2, 0.4, '#7f7799', { x: CX, z: 6, y: -1.2, r: 0.05, seg: 1, base: '#4d4a78' });
        for (const [x, z, s] of [[-17, 7.2, 1.2], [-18.2, 5.6, 1.5], [25.4, 7.1, 1.1], [26.4, 5.4, 1.6], [-20.5, 13, 1.3], [28, 15, 1.5]]) pedra(o, x, z, s, -0.3);
      },
      ambiente(cena, est) { const a = mar(cena), b = passaros(cena, 7, 8); this.vivo = t => { a(t); b(t); }; return morros(cena, est, [[-34, -26, 18, 5, '#8a86b4', '#5d5a94'], [-2, -38, 24, 7, '#9890bc', '#66609a'], [32, -28, 18, 5.2, '#8a86b4', '#5d5a94']]); } },
  );
  for (const m of Pecas.MAPAS) if (m.margem) { m.agua = []; for (let i = AREA.i0 - 1; i <= AREA.i1 + 1; i++) for (let k = m.margem; k <= AREA.k1 + 1; k++) m.agua.push([i, k]); } // com a volta de fora, para ninguém passear na água

  const comum = Pecas.comMapa;
  Pecas.comMapa = function (est, m) {
    const e = comum(est, m); if (!m.grande) return e;
    return { ...e, area: { ...m.area }, agua: m.agua, inicio: m.inicio, sol: { ...e.sol, de: m.sol[2] }, corBrilho: m.dia ? '#7a4a1c' : est.corBrilho };
  };
})();
