// As cinco paisagens das fases, todas ao anoitecer. Nada construído: só terreno, plantas, pedras e horizonte.
(function () {
  const T = THREE, { Obra } = Pecas, CX = 4, CZ = 4, RAIO = 14.2;
  const mat = new T.MeshLambertMaterial({ vertexColors: true }), matLuz = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

  function ilha(o, topo, terra, fundo, borda = topo) {
    o.torno([[0, -5], [RAIO * 0.25, -4.6], [RAIO * 0.55, -3.2], [RAIO * 0.82, -1.7], [RAIO - 0.2, -0.7], [RAIO, -0.3], [RAIO - 0.3, -0.05], [RAIO - 0.9, 0]], terra, { x: CX, z: CZ, lados: 56, base: fundo });
    o.cil(RAIO - 0.12, RAIO - 0.3, 0.4, topo, { x: CX, z: CZ, y: -0.2, lados: 72, base: borda });
  }
  const pedra = (o, x, z, s, a = '#a39bb8', b = '#6a6388') => o.bola(0.6 * s, a, { x, z, y: 0.14 * s, sy: 0.65, base: b, lados: 12 });
  const moita = (o, x, z, s, a, b) => { for (let j = 0; j < 3; j++) o.bola([0.55, 0.42, 0.38][j] * s, a, { x: x + [0, 0.5, -0.45][j] * s, z: z + [0, 0.15, 0.1][j], y: 0.28 * s, base: b, lados: 14 }); };
  const florzinhas = (o, cores, n, semente) => { for (let j = 0; j < n; j++) { const a = j * 2.4 + semente, r = 11.2 + (j * 53 % 20) / 10, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; o.cil(0.02, 0.02, 0.22, '#5a9a6a', { x, z, y: 0.11, lados: 5 }).bola(0.09, cores[j % cores.length], { x, z, y: 0.25, sy: 0.7, lados: 8 }); } };
  function copa(o, x, z, s, cores, base, tronco = '#8d5747', tb = '#5f3a3f') {
    o.torno([[0.34, 0], [0.2, 0.3], [0.15, 0.9], [0.22, 1.7], [0, 1.8]].map(p => [p[0] * s, p[1] * s]), tronco, { x, z, lados: 12, base: tb });
    for (let j = 0; j < 6; j++) { const a = j * 2.2 + x, d = j ? 0.62 : 0; o.bola((j ? 0.72 : 0.95) * s, cores[j % cores.length], { x: x + Math.cos(a) * d * s, z: z + Math.sin(a) * d * s, y: (2.2 + (j % 3) * 0.32) * s, sy: 0.82, base, lados: 16 }); }
  }
  function pinheiro(o, x, z, s, neve) {
    o.cil(0.13 * s, 0.2 * s, 0.8 * s, '#6d4040', { x, z, y: 0.4 * s, lados: 10 });
    for (let j = 0; j < 4; j++) {
      const r = (1.05 - j * 0.22) * s, y = (0.6 + j * 0.6) * s;
      o.torno([[0, 1.05 * s], [0.1 * s, 0.95 * s], [r, 0.05], [r * 0.85, 0], [0, 0.08]], neve ? '#eceaff' : '#4f9a80', { x, z, y, base: neve ? '#4a7f8a' : '#2d6a68', lados: 18, vinco: 0.7 });
    }
  }
  function palmeira(o, x, z, s, giro) {
    const pts = Array.from({ length: 6 }, (_, j) => [x + Math.cos(giro) * j * j * 0.045 * s, j * 0.62 * s, z + Math.sin(giro) * j * j * 0.045 * s]), t = pts[5];
    o.por(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 14, 0.13 * s, 9), '#a8714f', { base: '#6d4040' });
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4 + giro, c = Array.from({ length: 5 }, (_, n) => new T.Vector3(t[0] + Math.cos(a) * n * 0.42 * s, t[1] + (0.32 * n - 0.16 * n * n) * s * 0.75, t[2] + Math.sin(a) * n * 0.42 * s));
      for (let n = 0; n < 4; n++) { const m = c[n].clone().add(c[n + 1]).multiplyScalar(0.5), d = c[n + 1].clone().sub(c[n]); o.bloco((0.42 - n * 0.075) * s, 0.05, d.length() * 1.2, j % 2 ? '#4fa07a' : '#3f8a72', { x: m.x, y: m.y, z: m.z, ry: Math.atan2(d.x, d.z), rx: -Math.atan2(d.y, Math.hypot(d.x, d.z)), ordem: 'YXZ', r: 0.02, seg: 1 }); }
    }
    for (let j = 0; j < 3; j++) o.bola(0.13 * s, '#7a4a40', { x: t[0] + Math.cos(j * 2.1) * 0.18 * s, z: t[2] + Math.sin(j * 2.1) * 0.18 * s, y: t[1] - 0.12 * s, lados: 10 });
  }
  function cacto(o, x, z, s) {
    o.cil(0.26 * s, 0.28 * s, 1.9 * s, '#5f9f78', { x, z, y: 0.95 * s, base: '#3b6f6a', lados: 12 }).bola(0.26 * s, '#5f9f78', { x, z, y: 1.9 * s, lados: 12 }).bola(0.1 * s, '#ff8f9e', { x, z, y: 2.18 * s, lados: 8 });
    for (const [l, y, h] of [[-1, 0.8, 0.6], [1, 1.1, 0.5]]) o.cil(0.14 * s, 0.14 * s, 0.42 * s, '#5f9f78', { x: x + l * 0.36 * s, z, y: y * s, rz: Math.PI / 2, lados: 10 }).bola(0.15 * s, '#5f9f78', { x: x + l * 0.57 * s, z, y: y * s, lados: 10 }).cil(0.14 * s, 0.14 * s, h * s, '#5f9f78', { x: x + l * 0.57 * s, z, y: (y + h / 2) * s, lados: 10 }).bola(0.14 * s, '#5f9f78', { x: x + l * 0.57 * s, z, y: (y + h) * s, lados: 10 });
  }
  const feno = (o, x, z, giro) => o.cil(0.55, 0.55, 0.9, '#e8b75f', { x, z, y: 0.55, rz: Math.PI / 2, ry: giro, ordem: 'YXZ', base: '#b87f48', lados: 22 });

  // montanhas e afins: cada um é um objeto próprio, que some quando ficaria entre a câmera e o terreno
  function longe(cena, est, lista) {
    return lista.map(([x, z, fn]) => {
      const o = new Obra(est); fn(o); const g = new T.Group(), m = o.geos();
      if (m.corpo) g.add(new T.Mesh(m.corpo, mat)); if (m.luz) g.add(new T.Mesh(m.luz, matLuz));
      g.position.set(CX + x, 0, CZ + z); cena.add(g); g.userData.lado = new T.Vector2(x, z).normalize(); return g;
    });
  }
  const colina = (r, h, cor, base) => o => o.torno([[0, h], [r * 0.3, h * 0.93], [r * 0.62, h * 0.62], [r * 0.88, h * 0.2], [r, -1.5], [0, -1.5]], cor, { base, lados: 26 });
  const pico = (r, h, cor, base, neve) => o => { o.torno([[0, h], [r * 0.12, h * 0.9], [r * 0.4, h * 0.55], [r * 0.75, h * 0.18], [r, -2], [0, -2]], cor, { base, lados: 9, vinco: 0.3 }); if (neve) o.torno([[0, h + 0.12], [r * 0.14, h * 0.9 + 0.1], [r * 0.34, h * 0.63 + 0.1], [r * 0.3, h * 0.6], [0, h * 0.6]], neve, { lados: 9, vinco: 0.3 }); };
  const mesa = (r, h) => o => { o.torno([[0, h], [r * 0.9, h], [r * 0.96, h * 0.86], [r * 0.86, h * 0.8], [r, h * 0.5], [r * 0.92, h * 0.44], [r * 1.25, 0.2], [r * 1.5, -2], [0, -2]], '#d97a55', { base: '#8a4560', lados: 14, vinco: 0.5 }); o.cil(r * 0.98, r * 1.0, h * 0.1, '#f0a070', { y: h * 0.62, lados: 14 }); };

  function agua(cena, dentro, fora, raio) { // some no horizonte em vez de terminar numa borda
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, dentro); g.addColorStop(0.34, dentro); g.addColorStop(0.7, fora); g.addColorStop(1, fora.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.CircleGeometry(raio, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(CX, -0.55, CZ); m.renderOrder = -2; cena.add(m);
  }
  function anel(cena, r0, r1, y, cor, op) { const m = new T.Mesh(new T.RingGeometry(r0, r1, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false })); m.position.set(CX, y, CZ); m.renderOrder = -1; cena.add(m); return m; }
  function caindo(cena, n, cor, tam, vel) { // neve e pétalas
    const p = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 16, 13, vel > 0.8 ? 13 : 8, 0.6, 0, 7); x.fill();
    const q = new T.Points(g, new T.PointsMaterial({ map: new T.CanvasTexture(c), color: cor, size: tam, transparent: true, depthWrite: false, opacity: 0.9 })); q.frustumCulled = false; cena.add(q);
    return t => { for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt(i / n) * 13; p[i * 3] = CX + Math.cos(a) * r + Math.sin(t * 0.5 + i) * 0.8; p[i * 3 + 1] = 9 - ((t * vel * (0.7 + (i % 5) * 0.12) + i * 1.37) % 9); p[i * 3 + 2] = CZ + Math.sin(a) * r + Math.cos(t * 0.4 + i * 2) * 0.8; } g.attributes.position.needsUpdate = true; };
  }

  // lista = objetos grandes [x, z, ...]; o cachorro também desvia deles
  const M = [
    { id: 'campo', nome: 'Campo', ceu: '#2c2a63 0%,#6d4488 38%,#d86f7f 70%,#ffab73 100%', hemi: ['#a99bf0', '#d07a78', 1.55], sol: ['#ffc59a', 2.7], morador: [-5.2, 6.4],
      lista: [[-6.6, 1.5, 1.15], [-5.6, -3.2, 0.9], [-2.2, -6, 1.2], [6.2, -6.6, 1.25], [13.6, -1.6, 1.1], [14.8, 4, 0.85], [10.2, -5.6, 0], [2.2, -6.4, 0], [-6.8, 9, 0]],
      cenario(o) {
        ilha(o, '#6fa56c', '#7d6a8f', '#4d3f73', '#5f9a72');
        for (const [x, z, s] of this.lista) if (s) copa(o, x, z, s, ['#e58a6a', '#d97468', '#f0a070'], '#a34f6a');
        feno(o, 10.2, -5.6, 0.5); feno(o, 2.2, -6.4, 2); feno(o, 3.4, -6.9, 1.2);
        for (const [x, z, s] of [[-6.8, 9, 0.9], [13.4, 7.2, 0.8], [8, -6.3, 0.8]]) moita(o, x, z, s, '#7fb878', '#3f7568');
        florzinhas(o, ['#ffe08a', '#ff8f9e', '#fff0dc'], 26, 0.6);
      },
      ambiente(cena, est) { return longe(cena, est, [[-16, -20, colina(11, 5, '#7f7fae', '#5a4f8a')], [2, -25, colina(14, 6.5, '#8a78a8', '#5d4c86')], [20, -17, colina(11, 4.6, '#7f7fae', '#5a4f8a')], [-26, 0, colina(10, 4.4, '#8a78a8', '#5d4c86')]]); } },
    { id: 'praia', nome: 'Praia', ceu: '#2b2a66 0%,#7a4a94 34%,#ee7f80 64%,#ffc27d 100%', hemi: ['#b0a4f2', '#e09a80', 1.6], sol: ['#ffc89a', 2.7], morador: [-5.4, 5.6],
      lista: [[-6, 0.6, 1.15], [-4.8, -4.6, 1.3], [1, -6.8, 1.05], [12.6, -4.2, 1.25], [14.4, 2.6, 1], [7.4, -7, 0]],
      cenario(o) {
        ilha(o, '#eac890', '#d9a878', '#8a5f7a', '#dcb27f');
        this.lista.forEach(([x, z, s], j) => { if (s) palmeira(o, x, z, s, j * 1.3 + 0.4); });
        for (const [x, z, s] of [[7.4, -7, 1.1], [8.5, -6.7, 0.7], [-7, 7.4, 0.8], [13.6, 8, 0.7]]) pedra(o, x, z, s, '#b59aac', '#75607f');
        for (const [x, z, s] of [[3.6, -6.4, 0.7], [-6.4, 3.2, 0.7], [13.2, -1, 0.7]]) moita(o, x, z, s, '#8fc08a', '#4a8576');
        for (let j = 0; j < 14; j++) { const a = j * 1.7, r = 11.6 + (j % 4) * 0.45, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; j % 3 ? o.bola(0.12, ['#ffb9a8', '#fff0dc', '#f7a08f'][j % 3], { x, z, y: 0.05, sy: 0.5, lados: 9 }) : o.cil(0.2, 0.2, 0.07, '#ff8a6b', { x, z, y: 0.05, lados: 5 }); }
      },
      ambiente(cena, est) {
        agua(cena, 'rgba(70,142,170,1)', 'rgba(150,110,160,0.85)', 62);
        const e = [anel(cena, 14.3, 15.1, -0.5, '#fff3e0', 0.55), anel(cena, 16, 16.35, -0.51, '#fff3e0', 0.3)];
        this.vivo = t => e.forEach((m, j) => { m.scale.setScalar(1 + Math.sin(t * 0.8 + j * 1.4) * 0.018); m.material.opacity = [0.5, 0.28][j] + Math.sin(t * 0.8 + j) * 0.12; });
        return longe(cena, est, [[-10, -36, o => o.bola(5.5, '#ffd98a', { y: 1.5, luz: true, base: '#ff8f6b', lados: 40 })], [18, -26, colina(7, 3.6, '#7a7aa8', '#5d4c86')], [-26, -14, colina(6, 2.6, '#7a7aa8', '#5d4c86')]]);
      } },
    { id: 'neve', nome: 'Montanha com neve', ceu: '#1f2558 0%,#4b4a96 40%,#a873ae 72%,#f3a5a0 100%', hemi: ['#b8b6ff', '#a08cc8', 1.7], sol: ['#ffcfb0', 2.3], morador: [-5.4, 6],
      lista: [[-6.4, 2, 1.1], [-5.4, -3, 1.3], [-1.6, -6.2, 1.05], [2.4, -7, 1.35], [8.4, -6.6, 1.1], [12.8, -3.6, 1.35], [14.6, 1.8, 1], [-6.8, 9.6, 0.7]],
      cenario(o) {
        ilha(o, '#e4e2f6', '#8f8ab8', '#4d4a80', '#c9c6ea');
        for (const [x, z, s] of this.lista) pinheiro(o, x, z, s, true);
        for (const [x, z, s] of [[5.6, -6.4, 1], [13.6, 6.6, 0.9], [-6.6, -0.4, 0.7]]) { pedra(o, x, z, s, '#8f8cb0', '#5f5c86'); o.bola(0.5 * s, '#f4f3ff', { x, z, y: 0.4 * s, sy: 0.35, lados: 12 }); }
        for (let j = 0; j < 12; j++) { const a = j * 1.9 + 0.4, r = 12 + (j % 3) * 0.4; o.bola(0.7, '#f1f0ff', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: -0.05, sy: 0.3, base: '#cfccee', lados: 14 }); }
      },
      ambiente(cena, est) { this.vivo = caindo(cena, 150, '#ffffff', 0.16, 1); return longe(cena, est, [[-18, -20, pico(12, 13, '#7d7cb0', '#4b4a86', '#f1f0ff')], [0, -27, pico(15, 18, '#8a86ba', '#4f4c8a', '#ffffff')], [18, -21, pico(12, 12, '#7d7cb0', '#4b4a86', '#f1f0ff')], [-27, -4, pico(9, 9, '#8a86ba', '#4f4c8a', '#f1f0ff')], [29, -8, pico(8, 8, '#8a86ba', '#4f4c8a', '#f1f0ff')]]); } },
    { id: 'deserto', nome: 'Deserto', ceu: '#2e2560 0%,#84437f 36%,#e8685f 68%,#ffb765 100%', hemi: ['#b49af0', '#e08a68', 1.5], sol: ['#ffbd88', 2.8], morador: [-5.3, 6.2],
      lista: [[-6.2, 1, 1.2], [-4.9, -4.2, 0.9], [2, -6.6, 1.25], [9.6, -6.2, 0.95], [13.4, -2.4, 1.3], [14.6, 4.6, 0.8]],
      cenario(o) {
        ilha(o, '#e2a06c', '#b86a5a', '#6a3f66', '#d08d62');
        for (const [x, z, s] of this.lista) cacto(o, x, z, s);
        for (const [x, z, s] of [[5.6, -6.8, 1.4], [6.8, -6.5, 0.9], [-6.8, 8.6, 1], [13.4, 7.6, 0.9], [-1.6, -6.4, 0.8]]) pedra(o, x, z, s, '#d98a68', '#8a4f62');
        for (const [x, z] of [[-6.2, 4.4], [12.6, 1.4], [-3, -5.6]]) for (let j = 0; j < 6; j++) o.bloco(0.05, 0.5, 0.05, '#c99a5a', { x: x + Math.cos(j) * 0.08, z: z + Math.sin(j) * 0.08, y: 0.22, rx: Math.cos(j * 1.05) * 0.5, rz: Math.sin(j * 1.05) * 0.5, r: 0.02, seg: 1 });
        for (let j = 0; j < 9; j++) { const a = j * 2.4, r = 11.8; o.bola(0.9, '#e8ab78', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: -0.1, sy: 0.22, base: '#d59468', lados: 14 }); }
      },
      ambiente(cena, est) { return longe(cena, est, [[-17, -20, mesa(5.5, 8)], [-6, -27, mesa(3.4, 11)], [9, -26, mesa(6.5, 7)], [23, -16, mesa(4.4, 9)], [-27, -5, mesa(4, 6)], [2, -44, o => o.bola(6, '#ffd07a', { y: 3, luz: true, base: '#ff7f5c', lados: 40 })]]); } },
    { id: 'cerejeiras', nome: 'Vale das cerejeiras', ceu: '#2a2560 0%,#6f4492 36%,#e07aa0 68%,#ffb9a0 100%', hemi: ['#b9a8f8', '#d88aa0', 1.6], sol: ['#ffc8ac', 2.6], morador: [-5.4, 6.2],
      lista: [[-6.4, 1.4, 1.2], [-5, -3.8, 1.1], [0.4, -6.6, 1.3], [7.6, -6.9, 1.1], [13, -3.8, 1.25], [14.7, 2.6, 0.95], [-6.6, 9.6, 0.8]],
      cenario(o) {
        ilha(o, '#7faa84', '#80698f', '#4d3f73', '#6b9a80');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#ffb3c7', '#ff9dba', '#ffd0da'], '#c76a9a', '#6d4350', '#4a2f45');
        for (const [x, z, s] of [[4, -6.7, 1], [-6.6, 4, 0.8], [13.5, 6.8, 0.9]]) pedra(o, x, z, s);
        for (const [x, z, s] of [[10.4, -6.2, 0.8], [-3, -5.8, 0.7]]) moita(o, x, z, s, '#7fb890', '#3f7568');
        for (let j = 0; j < 40; j++) { const a = j * 2.4, r = 10.6 + (j * 37 % 30) / 10; o.cil(0.1, 0.1, 0.02, j % 2 ? '#ffc4d2' : '#ffa8c0', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: 0.015, lados: 6 }); }
      },
      ambiente(cena, est) { agua(cena, 'rgba(92,110,170,1)', 'rgba(190,120,170,0.8)', 50); this.vivo = caindo(cena, 70, '#ffc2d4', 0.24, 0.55); return longe(cena, est, [[-4, -34, pico(17, 19, '#7a72ae', '#574a8c', '#ffeef2')], [-22, -20, colina(9, 5, '#8a6fa8', '#5d4c86')], [20, -20, colina(10, 5.4, '#8a6fa8', '#5d4c86')]]); } },
  ];

  // troca a paisagem do estilo base pela do mapa
  Pecas.MAPAS = M;
  Pecas.comMapa = function (est, m) {
    let fundo = [];
    return { ...est, temPoste: false, sol: { ...est.sol, cor: m.sol[0], forca: m.sol[1] },
      obstaculos: [], fixos: [...m.lista, m.morador],
      ambiente(cena) { cena.add(new T.HemisphereLight(...m.hemi)); fundo = m.ambiente(cena, est) || []; },
      cenario(o) { m.cenario(o); Pecas.boneco(o, m.morador[0], m.morador[1], 1.2); },
      animar(cena) {
        const base = est.animar(cena), v = new T.Vector2();
        return (t, cam) => { base(t); if (m.vivo) m.vivo(t); v.set(cam.position.x - CX, cam.position.z - CZ).normalize(); for (const g of fundo) g.visible = g.userData.lado.dot(v) < 0.25; };
      } };
  };
})();
