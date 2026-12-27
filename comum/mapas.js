// As paisagens das fases, em várias horas do dia (ceu, hemi, sol = [cor, força, posição]; dia = sem vaga-lumes). Nada construído: só terreno, plantas, pedras e horizonte.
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
  function caindo(cena, n, cor, tam, vel) { // neve, pétalas, folhas; velocidade negativa sobe (brasas)
    const p = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 16, 13, vel > 0.8 ? 13 : 8, 0.6, 0, 7); x.fill();
    const q = new T.Points(g, new T.PointsMaterial({ map: new T.CanvasTexture(c), color: cor, size: tam, transparent: true, depthWrite: false, opacity: 0.9 })); q.frustumCulled = false; cena.add(q);
    return t => { for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt(i / n) * 13; p[i * 3] = CX + Math.cos(a) * r + Math.sin(t * 0.5 + i) * 0.8; p[i * 3 + 1] = 9 - (((t * vel * (0.7 + (i % 5) * 0.12) + i * 1.37) % 9) + 9) % 9; p[i * 3 + 2] = CZ + Math.sin(a) * r + Math.cos(t * 0.4 + i * 2) * 0.8; } g.attributes.position.needsUpdate = true; };
  }

  // ---------- peças das paisagens novas ----------
  // espalha coisas miúdas só na faixa entre a área de construir e a beira da ilha
  const DENTRO = (x, z, f = 0.9) => x > -4 - f && x < 12 + f && z > -4 - f && z < 12 + f;
  function faixa(m, passoX, passoZ, fn, perto = 1.2) {
    let j = 0; for (let x = -9.4; x < 18; x += passoX) for (let z = -9.4; z < 18; z += passoZ) {
      if (DENTRO(x, z) || Math.hypot(x - CX, z - CZ) > 13.4 || [...m.lista, m.morador].some(q => Math.hypot(q[0] - x, q[1] - z) < perto)) continue;
      fn(x + Math.sin(j * 7.3) * passoX * 0.22, z + Math.cos(j * 5.1) * passoZ * 0.12, j++);
    }
  }
  const VERDES = ['#6fb866', '#5fa95e', '#86c874'];
  const nuvem = (y, s, cor = '#ffffff', base = '#d3e4f6') => o => { for (const [x, dy, z, r] of [[0, 0, 0, 1.5], [1.7, -0.2, 0.2, 1.1], [-1.7, -0.25, 0, 1.15], [0.8, 0.55, -0.2, 1.05], [-0.8, 0.4, 0.1, 0.95], [2.9, -0.45, 0, 0.7], [-2.8, -0.45, 0.1, 0.72]]) o.bola(r * s, cor, { x: x * s, y: y + dy * s, z: z * s, sy: 0.72, base, luz: true, lados: 14 }); };
  const nuvens = (l, cor, base) => l.map(([x, z, y, s]) => [x, z, nuvem(y, s, cor, base)]);
  const lua = (x, z, y, r, cor = '#fff4d6') => [x, z, o => { o.bola(r, cor, { y, luz: true, base: '#ffe3b4', lados: 40 }); const n = Math.hypot(x, z), f = [-x / n, -z / n]; for (const [u, v, q] of [[-0.35, 0.3, 0.2], [0.3, -0.1, 0.26], [-0.1, -0.45, 0.15], [0.4, 0.45, 0.12]]) o.cil(q * r, q * r, 0.05, '#f0d9a8', { x: f[0] * r * 0.98 * Math.sqrt(1 - u * u - v * v) - f[1] * u * r, z: f[1] * r * 0.98 * Math.sqrt(1 - u * u - v * v) + f[0] * u * r, y: y + v * r, ry: Math.atan2(f[0], f[1]) + u, rx: Math.PI / 2 - v, ordem: 'YXZ', luz: true, lados: 18 }); }];
  function estrelas(cena, n, faixaLactea) {
    const p = [], c = [], a = new T.Color(); for (let j = 0; j < n; j++) {
      const via = faixaLactea && j % 2, g = j * 2.39996, h = via ? 0.18 + (j * 0.0137 % 1) * 0.8 : 0.1 + (j * 0.618 % 1) * 0.85, w = via ? Math.PI * 1.25 + h * 0.9 + Math.sin(j * 12.9) * 0.16 : g, r = Math.sqrt(1 - Math.min(0.99, h * h));
      p.push(CX + Math.cos(w) * r * 80, h * 62 - 4, CZ + Math.sin(w) * r * 80); a.set(['#ffffff', '#ffe6bc', '#bcd4ff'][j % 3]).multiplyScalar(0.55 + (j % 7) * 0.07); c.push(a.r, a.g, a.b);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const m = new T.Points(g, new T.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, depthWrite: false, transparent: true })); m.renderOrder = -3; cena.add(m);
  }
  function borboletas(cena) { // de dia elas entram no lugar dos vaga-lumes
    const n = 7, asa = new T.BufferGeometry(); asa.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.08, 0.2, 0, -0.16, 0.2, 0, 0.1, 0, 0, -0.08, 0.2, 0, 0.1, 0, 0, 0.1], 3));
    const bs = Array.from({ length: n }, (_, j) => { const mt = new T.MeshBasicMaterial({ color: ['#ffd45c', '#ff9db0', '#ffffff', '#ffb067'][j % 4], side: T.DoubleSide }), g = new T.Group(), a = new T.Mesh(asa, mt), b = new T.Mesh(asa, mt); b.scale.x = -1; g.add(a, b); cena.add(g); return g; });
    return t => bs.forEach((g, j) => { const a = j * 2.4 + t * 0.12, r = 9 + (j % 3) * 1.2, w = Math.sin(t * 9 + j) * 0.9; g.position.set(CX + Math.cos(a) * r + Math.sin(t * 0.9 + j) * 0.7, 1.1 + (j % 4) * 0.4 + Math.sin(t * 1.3 + j * 2) * 0.35, CZ + Math.sin(a) * r); g.rotation.y = -a; g.children[0].rotation.z = w; g.children[1].rotation.z = -w; });
  }
  const touceira = (o, x, z, h, cor, base) => o.torno([[0.05, 0], [0.17, h * 0.55], [0.12, h * 0.9], [0, h]], cor, { x, z, base, lados: 6 });
  const junco = (o, x, z, s) => { for (let j = 0; j < 4; j++) { const dx = Math.cos(j * 1.9 + x) * 0.2 * s, dz = Math.sin(j * 1.9 + x) * 0.2 * s, h = (1.1 + j * 0.22) * s; o.cil(0.02, 0.03, h, '#7fae62', { x: x + dx, z: z + dz, y: h / 2, lados: 5, base: '#4f7f58' }); if (j % 2) o.cil(0.06, 0.06, 0.3 * s, '#8a5a3c', { x: x + dx, z: z + dz, y: h, lados: 7 }); } };
  const cipreste = (o, x, z, s, cor = '#4f8a5a', base = '#2f5f58') => o.cil(0.1 * s, 0.14 * s, 0.5 * s, '#6d4a40', { x, z, y: 0.25 * s, lados: 8 }).torno([[0, 0], [0.42, 0.35], [0.5, 1.1], [0.34, 2.4], [0, 3.7]].map(p => [p[0] * s, p[1] * s]), cor, { x, z, y: 0.3 * s, base, lados: 14 });
  function cogumelo(o, x, z, s, cor, base, pinta) {
    o.torno([[0.36, 0], [0.24, 0.5], [0.2, 1.2], [0.3, 1.75], [0, 1.8]].map(p => [p[0] * s, p[1] * s]), '#f6e6d4', { x, z, base: '#a99ac0', lados: 14 });
    o.torno([[0.3, 0.12], [1.0, 0], [1.12, 0.14], [0.98, 0.5], [0.6, 0.85], [0, 1.0]].map(p => [p[0] * s, p[1] * s]), cor, { x, z, y: 1.55 * s, base, lados: 22 });
    for (let j = 0; j < 7; j++) { const a = j * 2.4, u = j ? 0.45 + (j % 3) * 0.17 : 0; o.bola((0.13 + (j % 3) * 0.03) * s, pinta, { x: x + Math.cos(a) * u * s, z: z + Math.sin(a) * u * s, y: (1.55 + 0.98 - u * u * 0.62) * s, sy: 0.5, luz: true, lados: 9 }); }
  }
  function bambu(o, x, z, h, j) {
    const t = Math.sin(j * 3.1) * 0.05, n = Math.round(h / 0.9);
    for (let l = 0; l < n; l++) o.cil(0.085, 0.095, 0.86, l % 2 ? '#8fc46a' : '#7fb65e', { x: x + t * l, z, y: 0.45 + l * 0.9, lados: 8, base: '#5f9a58' }).cil(0.11, 0.11, 0.06, '#d3e29a', { x: x + t * l, z, y: 0.9 + l * 0.9, lados: 8 });
    for (let l = 2; l < n; l++) for (let g = 0; g < 2; g++) { const a = j + l * 1.7 + g * 2.6; o.bola(0.34, g ? '#79b85c' : '#94cc72', { x: x + t * l + Math.cos(a) * 0.42, z: z + Math.sin(a) * 0.42, y: 0.95 + l * 0.9, sy: 0.32, sx: 1.25, ry: -a, lados: 8 }); }
  }
  function torta(o, x, z, s, giro) { // árvore retorcida do pântano, com cipó pendurado
    const c = new T.CatmullRomCurve3([[0, 0, 0], [0.25, 0.9, 0.1], [-0.1, 1.8, 0], [0.35, 2.7, 0.1]].map(p => new T.Vector3(...p))); o.por(new T.TubeGeometry(c, 12, 0.2 * s, 8), '#6d5a5c', { x, z, sx: s, sy: s, sz: s, ry: giro, base: '#3f3a48' });
    for (let j = 0; j < 5; j++) { const a = giro + j * 1.26, d = 1.05 * s, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, y = (2.6 + (j % 2) * 0.4) * s; o.bola(0.8 * s, ['#7f9a5a', '#6f8c56'][j % 2], { x: px, z: pz, y, sy: 0.45, base: '#3f5f4c', lados: 12 }); for (let l = 0; l < 2; l++) o.cil(0.05 * s, 0.015, 0.9 * s, '#93ad66', { x: px + (l - 0.5) * 0.6 * s, z: pz + 0.2 * s, y: y - 0.6 * s, lados: 5 }); }
    o.bola(0.75 * s, '#8ba862', { x: x + 0.2 * s, z, y: 3.1 * s, sy: 0.5, base: '#3f5f4c', lados: 12 });
  }
  const girassol = (o, x, z, h, j) => { const y = h, r = 0.25 + Math.sin(x) * 0.25; o.cil(0.035, 0.045, h, '#6fa04f', { x, z, y: h / 2, lados: 5, base: '#4a7a4a' }).bola(0.2, '#7db35a', { x: x + 0.16, z, y: h * 0.45, sy: 0.3, lados: 7 }); const p = Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10, q = i % 2 ? 0.25 : 0.42; return [Math.cos(a) * q, Math.sin(a) * q]; }); o.chapa(p, 0.06, j % 3 ? '#ffc93c' : '#ffb52e', { x, z: z + 0.08, y, ry: r, rx: -0.25, ordem: 'YXZ', bisel: 0.01 }).cil(0.2, 0.2, 0.1, '#7a4a30', { x: x + Math.sin(r) * 0.05, z: z + 0.13, y: y + 0.01, rx: Math.PI / 2 - 0.25, ry: r, ordem: 'YXZ', lados: 12 }); };
  const colunas = (o, x, z, s, cor = '#7d8aa0', base = '#46526e') => { for (let j = 0; j < 7; j++) { const a = j * Math.PI / 3, d = j < 6 ? 0.62 * s : 0, h = (1.7 - (j * 5 % 7) * 0.2) * s; o.cil(0.35 * s, 0.36 * s, h, cor, { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: h / 2 - 0.1, lados: 6, base, vinco: 0.3 }); } };
  const cristal = (o, x, z, s, cor = '#a8ecff', base = '#5f9fe0') => { for (let j = 0; j < 4; j++) { const a = j * 1.9 + x, h = [1.7, 1.1, 0.9, 0.7][j] * s, d = j ? 0.32 * s : 0; o.torno([[0, 0], [0.2 * s, 0.05], [0.24 * s, h * 0.65], [0, h]], cor, { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, rx: Math.sin(a) * (j ? 0.35 : 0), rz: -Math.cos(a) * (j ? 0.35 : 0), base, lados: 6, vinco: 0.3 }); } };
  const ilhota = (y, r, arvore) => o => { o.torno([[0, -r * 1.5], [r * 0.45, -r * 0.9], [r * 0.9, -r * 0.3], [r, 0]], '#b58f78', { y, base: '#6f6a9a', lados: 12, vinco: 0.4 }).cil(r * 0.98, r, 0.35, '#8fd07c', { y: y + 0.1, lados: 24, base: '#6fae72' }); if (arvore) { o.cil(0.15 * r, 0.2 * r, r * 0.8, '#8d6a57', { y: y + r * 0.4, lados: 8 }); for (let j = 0; j < 4; j++) o.bola(r * 0.42, j % 2 ? '#7cc47a' : '#94d488', { x: Math.cos(j * 1.6) * r * 0.3, z: Math.sin(j * 1.6) * r * 0.3, y: y + r * (0.95 + (j % 2) * 0.2), base: '#4f9a78', lados: 12 }); } };
  const barco = (cor, vela) => o => { o.chapa([[-1.9, 0.9], [-1.4, -0.1], [1.2, -0.1], [2.1, 1.0]], 1.1, cor, { y: -0.6, base: '#5a4a6a', bisel: 0.2 }).cil(0.06, 0.08, 4, '#8d6a57', { y: 2.2, lados: 8 }).chapa([[0.12, 0], [2.0, 0], [0.12, 3.1]], 0.06, vela, { y: 0.9 }).chapa([[-0.12, 0.2], [-1.5, 0.2], [-0.12, 2.6]], 0.06, '#fff6e6', { y: 0.9 }); };
  const bosque = (n, larg, s, cor, base) => o => { for (let j = 0; j < n; j++) { const x = (j / (n - 1) - 0.5) * larg, h = s * (0.8 + (j * 7 % 5) * 0.12); o.torno([[0, h * 1.9], [h * 0.35, h * 0.9], [h * 0.55, 0], [0, -1.5]], cor, { x, z: Math.sin(j * 4) * 2, y: -0.5, base, lados: 9 }); } };
  function nevoa(cena, cor, op) { // bruma rente ao horizonte, dá profundidade sem custar neblina
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64);
    const m = new T.Mesh(new T.CylinderGeometry(17.5, 17.5, 6, 48, 1, true), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: cor, transparent: true, opacity: op, side: T.BackSide, depthWrite: false })); m.position.set(CX, 0.6, CZ); cena.add(m);
  }
  function aurora(cena) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 256; i++) { const f = Math.sin(i / 255 * Math.PI) * (0.55 + 0.45 * Math.sin(i * 0.31) * Math.sin(i * 0.083)), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(150,90,255,0)'); g.addColorStop(0.45, `rgba(110,150,255,${0.45 * f})`); g.addColorStop(0.85, `rgba(90,255,190,${f})`); g.addColorStop(1, 'rgba(90,255,190,0)'); x.fillStyle = g; x.fillRect(i, 0, 1, 64); }
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
    return [[0, 0, 0], [9, 5, 2]].map(([dz, dy, f]) => { const n = 40, p = [], u = [], id = []; for (let i = 0; i <= n; i++) { const s = i / n, px = CX - 48 + s * 84, pz = CZ - 44 - dz + Math.sin(s * 9 + f) * 6 + s * 14; for (const h of [0, 1]) { p.push(px, 9 + dy + h * 16, pz); u.push(s, h); } if (i < n) { const k = i * 2; id.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(id); const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, opacity: 0.85 })); m.renderOrder = -2; cena.add(m); return m; });
  }
  const onda = (cena, cor, a = 0.5, b = 0.28) => { const e = [anel(cena, 14.3, 15.0, -0.5, cor, a), anel(cena, 16, 16.35, -0.51, cor, b)]; return t => e.forEach((m, j) => { m.scale.setScalar(1 + Math.sin(t * 0.8 + j * 1.4) * 0.018); m.material.opacity = [a, b][j] * (1 + Math.sin(t * 0.8 + j) * 0.25); }); };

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
    { id: 'praia', nome: 'Praia', dia: true, ceu: '#1f6fc0 0%,#56b0e4 42%,#bfe8ee 72%,#fff1d2 100%', hemi: ['#d6ecff', '#f0cfa0', 1.65], sol: ['#fff0d2', 2.4, [9, 15, 8]], morador: [-5.4, 5.6],
      lista: [[-6, 0.6, 1.15], [-4.8, -4.6, 1.3], [1, -6.8, 1.05], [12.6, -4.2, 1.25], [14.4, 2.6, 1], [7.4, -7, 0]],
      cenario(o) {
        ilha(o, '#eac890', '#d9a878', '#8a5f7a', '#dcb27f');
        this.lista.forEach(([x, z, s], j) => { if (s) palmeira(o, x, z, s, j * 1.3 + 0.4); });
        for (const [x, z, s] of [[7.4, -7, 1.1], [8.5, -6.7, 0.7], [-7, 7.4, 0.8], [13.6, 8, 0.7]]) pedra(o, x, z, s, '#b59aac', '#75607f');
        for (const [x, z, s] of [[3.6, -6.4, 0.7], [-6.4, 3.2, 0.7], [13.2, -1, 0.7]]) moita(o, x, z, s, '#8fc08a', '#4a8576');
        for (let j = 0; j < 14; j++) { const a = j * 1.7, r = 11.6 + (j % 4) * 0.45, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; j % 3 ? o.bola(0.12, ['#ffb9a8', '#fff0dc', '#f7a08f'][j % 3], { x, z, y: 0.05, sy: 0.5, lados: 9 }) : o.cil(0.2, 0.2, 0.07, '#ff8a6b', { x, z, y: 0.05, lados: 5 }); }
      },
      ambiente(cena, est) {
        agua(cena, 'rgba(58,176,190,1)', 'rgba(60,140,205,0.9)', 62);
        const e = [anel(cena, 14.3, 15.1, -0.5, '#fff3e0', 0.55), anel(cena, 16, 16.35, -0.51, '#fff3e0', 0.3)];
        this.vivo = t => e.forEach((m, j) => { m.scale.setScalar(1 + Math.sin(t * 0.8 + j * 1.4) * 0.018); m.material.opacity = [0.5, 0.28][j] + Math.sin(t * 0.8 + j) * 0.12; });
        return longe(cena, est, [[18, -26, colina(7, 3.6, '#7fb58a', '#4f8f8f')], [-26, -14, colina(6, 2.6, '#7fb58a', '#4f8f8f')], ...nuvens([[-12, -34, 9, 1.5], [14, -36, 11, 1.8], [-30, -12, 10, 1.4]])]);
      } },
    { id: 'neve', nome: 'Montanha com neve', dia: true, ceu: '#2c62ac 0%,#6fa6dc 40%,#c4dcf2 70%,#ffe0d0 100%', hemi: ['#cfe0ff', '#b7b4e6', 1.7], sol: ['#ffe9cc', 2.1, [-11, 11, 10]], morador: [-5.4, 6],
      lista: [[-6.4, 2, 1.1], [-5.4, -3, 1.3], [-1.6, -6.2, 1.05], [2.4, -7, 1.35], [8.4, -6.6, 1.1], [12.8, -3.6, 1.35], [14.6, 1.8, 1], [-6.8, 9.6, 0.7]],
      cenario(o) {
        ilha(o, '#c3cdee', '#8f9cc8', '#55649c', '#aebbe4');
        for (const [x, z, s] of this.lista) pinheiro(o, x, z, s, true);
        for (const [x, z, s] of [[5.6, -6.4, 1], [13.6, 6.6, 0.9], [-6.6, -0.4, 0.7]]) { pedra(o, x, z, s, '#8f8cb0', '#5f5c86'); o.bola(0.5 * s, '#f4f3ff', { x, z, y: 0.4 * s, sy: 0.35, lados: 12 }); }
        for (let j = 0; j < 12; j++) { const a = j * 1.9 + 0.4, r = 12 + (j % 3) * 0.4; o.bola(0.7, '#f1f0ff', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: -0.05, sy: 0.3, base: '#cfccee', lados: 14 }); }
      },
      ambiente(cena, est) { this.vivo = caindo(cena, 150, '#ffffff', 0.16, 1); return longe(cena, est, [[-18, -20, pico(12, 13, '#7f9ac8', '#5570a8', '#f1f0ff')], [0, -27, pico(15, 18, '#8fa9d4', '#5f7ab2', '#ffffff')], [18, -21, pico(12, 12, '#7f9ac8', '#5570a8', '#f1f0ff')], [-27, -4, pico(9, 9, '#8fa9d4', '#5f7ab2', '#f1f0ff')], [29, -8, pico(8, 8, '#8fa9d4', '#5f7ab2', '#f1f0ff')]]); } },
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
    { id: 'cerejeiras', nome: 'Vale das cerejeiras', dia: true, ceu: '#4a78bc 0%,#8fb2e2 38%,#f6c6da 72%,#ffe6d2 100%', hemi: ['#dfe0ff', '#e8b8c4', 1.6], sol: ['#ffe6cc', 2.3, [-10, 12, 11]], morador: [-5.4, 6.2],
      lista: [[-6.4, 1.4, 1.2], [-5, -3.8, 1.1], [0.4, -6.6, 1.3], [7.6, -6.9, 1.1], [13, -3.8, 1.25], [14.7, 2.6, 0.95], [-6.6, 9.6, 0.8]],
      cenario(o) {
        ilha(o, '#7faa84', '#80698f', '#4d3f73', '#6b9a80');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#ffb3c7', '#ff9dba', '#ffd0da'], '#c76a9a', '#6d4350', '#4a2f45');
        for (const [x, z, s] of [[4, -6.7, 1], [-6.6, 4, 0.8], [13.5, 6.8, 0.9]]) pedra(o, x, z, s);
        for (const [x, z, s] of [[10.4, -6.2, 0.8], [-3, -5.8, 0.7]]) moita(o, x, z, s, '#7fb890', '#3f7568');
        for (let j = 0; j < 40; j++) { const a = j * 2.4, r = 10.6 + (j * 37 % 30) / 10; o.cil(0.1, 0.1, 0.02, j % 2 ? '#ffc4d2' : '#ffa8c0', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: 0.015, lados: 6 }); }
      },
      ambiente(cena, est) { agua(cena, 'rgba(112,170,210,1)', 'rgba(214,170,206,0.8)', 50); this.vivo = caindo(cena, 70, '#ffc2d4', 0.24, 0.55); return longe(cena, est, [[-4, -34, pico(17, 19, '#8f9fd0', '#6f7fb8', '#ffeef2')], [-22, -20, colina(9, 5, '#a7b9a8', '#7f8fb4')], [20, -20, colina(10, 5.4, '#a7b9a8', '#7f8fb4')]]); } },
    { id: 'trigo', nome: 'Campo de trigo', dia: true, ceu: '#2f6fb8 0%,#79b4e4 42%,#d6e9ee 70%,#ffe4b4 100%', hemi: ['#d8e8ff', '#d8c080', 1.6], sol: ['#ffedc4', 2.4, [-11, 12, 10]], morador: [-5.3, 6.2],
      lista: [[-6.4, -1.2, 1.2], [13.6, -2.6, 1.15], [3, -7.4, 1]],
      cenario(o) {
        ilha(o, '#a3b45e', '#a08058', '#6a5a78', '#8ea058');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, VERDES, '#3f7f5c');
        faixa(this, 0.85, 0.85, (x, z, j) => touceira(o, x, z, 0.75 + (j % 4) * 0.12, j % 3 ? '#f0c75a' : '#e4b548', '#b08a42'), 1.5);
      },
      ambiente(cena, est) { return longe(cena, est, [[-16, -22, colina(12, 4.6, '#e2c468', '#a8a45c')], [3, -27, colina(15, 6, '#c9c062', '#8fa05c')], [21, -18, colina(11, 4.4, '#e2c468', '#a8a45c')], [-27, -2, colina(10, 4, '#c9c062', '#8fa05c')], ...nuvens([[-8, -38, 13, 1.8], [18, -34, 12, 1.4]])]); } },
    { id: 'floresta', nome: 'Floresta', dia: true, ceu: '#256a78 0%,#4f9f94 40%,#a9d6a2 74%,#f2f2c0 100%', hemi: ['#d2f0dc', '#8fb070', 1.55], sol: ['#fff0c0', 2.4, [8, 15, 9]], morador: [-5.3, 6.2],
      lista: [[-6.6, 2.2, 1.5], [-5.6, -2, 1.3], [-4.6, -5.4, 1.6], [-0.6, -6.6, 1.35], [3.2, -7.4, 1.7], [7, -6.6, 1.3], [10.8, -5.8, 1.6], [13.6, -2.4, 1.4], [14.8, 2.2, 1.2]],
      cenario(o) {
        ilha(o, '#74ab5c', '#8a6f5c', '#4f4a68', '#5f9656');
        this.lista.forEach(([x, z, s], j) => j % 3 === 1 ? pinheiro(o, x, z, s * 1.25) : copa(o, x, z, s, VERDES, '#2f6f58'));
        for (const [x, z, s] of [[-7, 9, 1], [13.8, 6.4, 0.9], [1.4, -5.8, 0.8], [9, -5.6, 0.7]]) { pedra(o, x, z, s, '#93a08f', '#5f6f70'); o.bola(0.42 * s, '#7fb35e', { x, z, y: 0.38 * s, sy: 0.35, lados: 12 }); }
        for (const [x, z, s] of [[-6.9, 4.4, 0.8], [5.2, -5.6, 0.8], [13.2, 0, 0.8]]) moita(o, x, z, s, '#8ccc72', '#3f7f58');
        for (const [x, z] of [[-5.4, 0.4], [12.9, 8.4], [2, -5.3]]) for (let j = 0; j < 3; j++) o.cil(0.05, 0.06, 0.2, '#fff0dc', { x: x + j * 0.28, z: z + (j % 2) * 0.2, y: 0.1, lados: 7 }).torno([[0.17, 0], [0.12, 0.1], [0, 0.14]], '#e0604f', { x: x + j * 0.28, z: z + (j % 2) * 0.2, y: 0.18, lados: 10 });
        florzinhas(o, ['#fff6dc', '#ffe08a'], 18, 0.3);
      },
      ambiente(cena, est) { return longe(cena, est, [[-15, -17, bosque(7, 22, 6, '#5f9f74', '#3f7f70')], [4, -20, bosque(8, 26, 7.5, '#6faa7c', '#4a8a78')], [20, -13, bosque(6, 18, 6, '#5f9f74', '#3f7f70')], [-22, 2, bosque(5, 14, 6, '#6faa7c', '#4a8a78')], [-4, -34, colina(20, 10, '#8fc0a0', '#6fa898')]]); } },
    { id: 'lavanda', nome: 'Vale de lavanda', dia: true, ceu: '#3a6fc0 0%,#86b2ea 42%,#d9dcf6 72%,#ffeccf 100%', hemi: ['#e0e4ff', '#c4b490', 1.6], sol: ['#fff0d0', 2.3, [10, 14, 7]], morador: [-5.3, 6.2],
      lista: [[-6, -4.4, 1.1], [-7, 1.4, 1], [13.8, -3, 1.15], [15, 2.4, 0.95]],
      cenario(o) {
        ilha(o, '#a3b86c', '#a88868', '#6a5a80', '#8fa862');
        for (const [x, z, s] of this.lista) cipreste(o, x, z, s);
        faixa(this, 0.62, 1.05, (x, z, j) => o.torno([[0.2, 0], [0.27, 0.22], [0.16, 0.5], [0, 0.68]], j % 3 ? '#a77fdc' : '#bb95ea', { x, z, base: '#6f8a5c', lados: 6 }), 1);
      },
      ambiente(cena, est) {
        const listrada = (r, h) => o => { colina(r, h, '#a9b878', '#7f9a78')(o); for (let j = -3; j <= 3; j++) { const w = Math.sqrt(1 - (j / 4) ** 2); o.bola(1, '#a98ad8', { x: j * r * 0.21, y: h * (1 - Math.abs(j) * 0.12) - 1.1, z: r * 0.18, sx: r * 0.055, sy: 1.25 * w + 0.4, sz: r * 0.52 * w, base: '#8a78b8', lados: 12 }); } };
        return longe(cena, est, [[-17, -20, listrada(12, 5)], [3, -26, listrada(14, 6.4)], [21, -17, listrada(11, 4.8)], [-27, 0, colina(10, 4, '#a9b878', '#7f9a78')], [-6, -40, colina(22, 11, '#9aa8d6', '#8a98c8')], ...nuvens([[12, -38, 13, 1.5], [-22, -30, 13, 1.4]])]);
      } },
    { id: 'lago', nome: 'Lago ao amanhecer', dia: true, ceu: '#3f5f9f 0%,#8c9fd0 38%,#f4bfb4 70%,#ffe2ac 100%', hemi: ['#d2d4f8', '#d8b49a', 1.6], sol: ['#ffdcb0', 2.4, [-12, 9, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 0.6, 1.15], [-5.2, -4, 1], [13.8, -2.2, 1.15], [9.8, -6.4, 0.95]],
      cenario(o) {
        ilha(o, '#86a968', '#8f7a78', '#55507c', '#7a9c68');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#8cc06a', '#a2cc78', '#7ab266'], '#4a8068');
        for (let j = 0; j < 22; j++) { const a = j * 0.2856 + Math.sin(j * 5) * 0.08; if (Math.sin(a) < 0.62) junco(o, CX + Math.cos(a) * 13.3, CZ + Math.sin(a) * 13.3, 0.8 + (j % 3) * 0.18); }
        for (let j = 0; j < 20; j++) { const a = j * 2.4, r = 15.4 + (j % 5) * 0.8, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; o.cil(0.55, 0.5, 0.06, j % 2 ? '#6fb07a' : '#84c086', { x, z, y: -0.46, lados: 16 }); if (j % 3 === 0) for (let q = 0; q < 5; q++) o.bola(0.16, '#ffc0d6', { x: x + Math.cos(q * 1.26) * 0.14, z: z + Math.sin(q * 1.26) * 0.14, y: -0.32, sy: 1.2, base: '#ff9dc0', lados: 7 }); }
        for (const [x, z, s] of [[2, -6.8, 1], [3.2, -6.5, 0.6], [-7, 8.4, 0.8], [14, 5.6, 0.8]]) pedra(o, x, z, s, '#a8a6b8', '#6f6a88');
      },
      ambiente(cena, est) { agua(cena, 'rgba(104,156,186,1)', 'rgba(240,186,170,0.85)', 58); this.vivo = onda(cena, '#fff0e4', 0.35, 0.2); nevoa(cena, '#ffe6da', 0.3); return longe(cena, est, [[-14, -28, colina(13, 6, '#8f9cb8', '#8390b0')], [6, -34, colina(17, 9, '#a3a8c8', '#959cc0')], [24, -20, colina(11, 5, '#8f9cb8', '#8390b0')], [-28, -6, colina(10, 5, '#8f9cb8', '#8390b0')], [-3, -42, o => o.bola(3.6, '#fff0c4', { y: 10, luz: true, base: '#ffd394', lados: 36 })]]); } },
    { id: 'girassois', nome: 'Campo de girassóis', ceu: '#35417f 0%,#94648c 36%,#f09a68 68%,#ffd884 100%', hemi: ['#d0bce8', '#d89a60', 1.55], sol: ['#ffd08a', 2.7, [-10, 10, 11]], morador: [-5.3, 6.2],
      lista: [[-6.2, -3.6, 1.2], [14, -1.2, 1.1]],
      cenario(o) {
        ilha(o, '#94a556', '#96705a', '#5a4470', '#86984f');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#a9b85a', '#98aa52', '#bcc468'], '#5f7a50');
        faixa(this, 1.15, 1.15, (x, z, j) => { if (z < 11.6 || j % 3 === 0) girassol(o, x, z, z > 11 ? 0.7 : 1.15 + (j % 4) * 0.16, j); }, 1.5);
      },
      ambiente(cena, est) { return longe(cena, est, [[-17, -21, colina(12, 4.8, '#e0a850', '#9a7058')], [2, -27, colina(15, 6, '#c98f58', '#84607a')], [21, -18, colina(11, 4.6, '#e0a850', '#9a7058')], [-27, -1, colina(10, 4.2, '#c98f58', '#84607a')], [-12, -44, o => o.bola(6, '#ffe9a0', { y: 6, luz: true, base: '#ffb45c', lados: 40 })], ...nuvens([[14, -38, 13, 1.5]], '#ffc9a4', '#d98a94')]); } },
    { id: 'costa', nome: 'Costa de pedra', ceu: '#16264f 0%,#2f5686 40%,#7fa4b8 72%,#f2cfa6 100%', hemi: ['#a8c0ec', '#7f8aa0', 1.5], sol: ['#ffd2a4', 2.2, [12, 9, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, -0.6, 1.3], [-4.8, -4.8, 1.6], [-0.6, -7, 1.1], [9.6, -6.6, 1.5], [13.6, -3, 1.2], [14.9, 3.4, 0.9]],
      cenario(o) {
        ilha(o, '#6f9880', '#5f6a86', '#38406a', '#5f8674');
        for (const [x, z, s] of this.lista) colunas(o, x, z, s);
        for (const [x, z, s] of [[3, -6.6, 1], [4.2, -6.9, 0.7], [-7, 8.6, 0.9], [13.6, 7, 0.8]]) pedra(o, x, z, s, '#8a96ac', '#4f5a78');
        for (let j = 0; j < 14; j++) { const a = j * 2.4 + 1, r = 15.3 + (j % 4) * 0.8; pedra(o, CX + Math.cos(a) * r, CZ + Math.sin(a) * r, 0.9 + (j % 3) * 0.4, '#5f6c88', '#38406a'); }
        faixa(this, 1.5, 1.7, (x, z, j) => { for (let q = 0; q < 3; q++) o.torno([[0.04, 0], [0.05, 0.25], [0, 0.55]], j % 2 ? '#a9c48c' : '#8fb488', { x: x + q * 0.13, z: z + (q % 2) * 0.1, rz: (1 - q) * 0.3, base: '#5a8a74', lados: 5 }); });
      },
      ambiente(cena, est) {
        agua(cena, 'rgba(38,92,128,1)', 'rgba(90,120,160,0.9)', 62); const o1 = onda(cena, '#eaf6ff', 0.6, 0.35); this.vivo = o1;
        const penedo = (r, h) => o => { for (const [x, z, k] of [[0, 0, 1], [r * 0.7, 0.5, 0.65], [-r * 0.75, 0.3, 0.5]]) o.torno([[0, h * k], [r * 0.5 * k, h * 0.94 * k], [r * 0.62 * k, h * 0.4 * k], [r * 0.85 * k, -1], [0, -1]], '#5f7394', { x, z, base: '#3a4a74', lados: 9, vinco: 0.3 }); };
        return longe(cena, est, [[-17, -24, penedo(5, 9)], [16, -28, penedo(6, 7)], [-28, -6, penedo(4, 6)], [27, -10, penedo(3.6, 8)], ...nuvens([[0, -44, 14, 2], [-24, -36, 15, 1.6]], '#a9bcd2', '#6f88b0')]);
      } },
    { id: 'vulcao', nome: 'Pé do vulcão', ceu: '#150f2e 0%,#43204e 36%,#a53a4a 70%,#ff8a4a 100%', hemi: ['#a898e0', '#c06858', 1.6], sol: ['#ffb488', 2.3, [11, 11, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 0.8, 1.2], [-4.8, -4.6, 1.5], [1, -7, 1.2], [8.8, -6.8, 1.4], [13.8, -2.6, 1.3], [14.8, 4.2, 0.9]],
      cenario(o) {
        ilha(o, '#6f5f74', '#5a3f58', '#2f2444', '#5f5068');
        for (const [x, z, s] of this.lista) { colunas(o, x, z, s * 0.9, '#6a5a78', '#382c4c'); o.cil(0.3 * s, 0.3 * s, 0.06, '#ff9a4a', { x: x + 0.56 * s, z: z + 0.2, y: 0.03, luz: true, lados: 12 }); }
        for (const [x, z, a, n] of [[-6.6, 3.4, 0.4, 5], [5, -6.6, 1.4, 6], [12.6, 1, 2.6, 5], [-3.2, -5.6, 2.2, 4], [13, 8.4, 0.9, 4]]) for (let j = 0; j < n; j++) o.bloco(0.62, 0.05, 0.16 - (j % 2) * 0.05, j % 2 ? '#ffb04a' : '#ff7a3a', { x: x + Math.cos(a) * j * 0.5, z: z + Math.sin(a) * j * 0.5, y: 0.02, ry: -a + (j % 2 ? 0.5 : -0.5), luz: true, seg: 1, r: 0.02 });
        for (const [x, z] of [[-6.8, 8.8], [12.9, -5.4]]) pedra(o, x, z, 1.1, '#7a6a88', '#3f3352');
      },
      ambiente(cena, est) {
        agua(cena, 'rgba(255,120,48,1)', 'rgba(150,40,64,0.85)', 52); this.vivo = caindo(cena, 60, '#ffb35c', 0.13, -0.5);
        const vulcao = o => { o.torno([[0, 13], [2.6, 13], [3.4, 13.8], [4.4, 11.4], [7, 6.5], [11, 2], [15, -2], [0, -2]], '#5f4868', { base: '#33264a', lados: 13, vinco: 0.3 }).cil(3, 3, 0.3, '#ffd06a', { y: 13.5, luz: true, lados: 20 }); for (const [a, n] of [[1.3, 6], [1.75, 8], [0.9, 5]]) for (let j = 0; j < n; j++) { const y = 12.8 - j * 1.5, r = j ? 3.6 + (12.8 - y) * 0.62 + (y < 5 ? (5 - y) * 0.75 : 0) : 3.7; o.bola(0.62, j % 2 ? '#ff8a3c' : '#ffb04a', { x: Math.cos(a + Math.sin(j) * 0.06) * r, z: Math.sin(a + Math.sin(j) * 0.06) * r, y, sy: 1.7, luz: true, lados: 9 }); } };
        return longe(cena, est, [[-3, -32, vulcao], [21, -20, pico(8, 7, '#54405f', '#2f2444')], [-23, -14, pico(8, 6, '#54405f', '#2f2444')], ...nuvens([[-2, -36, 19, 1.7]], '#e07a6a', '#6a3458')]);
      } },
    { id: 'canion', nome: 'Cânion', dia: true, ceu: '#2a68b0 0%,#74b2de 42%,#d8e6e2 70%,#ffdcae 100%', hemi: ['#dbe6ff', '#e0a078', 1.55], sol: ['#ffe9c0', 2.4, [-11, 12, 10]], morador: [-5.3, 6.2],
      lista: [[-6.4, -0.4, 1.2], [-4.9, -4.8, 1.5], [7.4, -7, 1.3], [13.7, -2.8, 1.4], [14.9, 3.4, 0.9]],
      cenario(o) {
        ilha(o, '#d9966a', '#b8674f', '#7a4668', '#c98660');
        for (const [x, z, s] of this.lista) for (const [y, r, c] of [[0, 1, '#c96f50'], [0.5, 0.86, '#e59a6c'], [0.95, 0.94, '#c96f50'], [1.35, 0.7, '#eeb080']]) o.cil(r * 0.92 * s, r * s, 0.52 * s, c, { x, z, y: (y + 0.22) * s, lados: 11, base: '#a85a50' });
        for (const [x, z, s] of [[-7, 3.2, 0.7], [1, -6.6, 0.8], [3, -7.2, 0.6], [13, 7.4, 0.6]]) for (let j = 0; j < 9; j++) { const a = j * 0.7; o.torno([[0, 0], [0.11 * s, 0.25 * s], [0, 1.0 * s]], j % 2 ? '#8fb89a' : '#7aa88e', { x, z, rx: Math.sin(a) * 0.75, rz: -Math.cos(a) * 0.75, base: '#5f8f88', lados: 5 }); }
        florzinhas(o, ['#ffd45c', '#ff8f6b'], 14, 1.2);
      },
      ambiente(cena, est) {
        const muro = (r, h) => o => [['#c4674c', 1], ['#e2946a', 0.93], ['#c4674c', 0.97], ['#eeb184', 0.86], ['#d07a58', 0.9]].forEach(([c, k], j) => o.cil(r * k * 0.97, r * k * 1.04, h / 5 + 0.1, c, { y: h / 5 * (j + 0.5) - 1, lados: 11, vinco: 0.4, base: '#a85a58' }));
        const arco = o => { o.por(new T.TorusGeometry(5, 1.5, 8, 20, Math.PI), '#e2946a', { base: '#b05c50', y: 0.5, sy: 1.15, vinco: 0.4 }).bola(2.2, '#c4674c', { x: -5.4, y: 0.4, lados: 9 }).bola(2.6, '#c4674c', { x: 5.4, y: 0.2, lados: 9 }); };
        return longe(cena, est, [[-18, -19, muro(6.5, 10)], [3, -26, arco], [17, -24, muro(6, 12)], [-8, -36, muro(7, 14)], [27, -12, muro(5, 9)], [-28, -3, muro(5, 8)], ...nuvens([[8, -44, 15, 1.4]])]);
      } },
    { id: 'bambuzal', nome: 'Bosque de bambu', dia: true, ceu: '#23706a 0%,#5fae8f 40%,#bfe0ae 72%,#f8f3c8 100%', hemi: ['#dcf4e0', '#a0bc80', 1.6], sol: ['#fff2c8', 2.2, [9, 14, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 1.6, 6], [-5.6, -0.8, 7], [-6.6, -2.8, 6], [-4.8, -4.8, 7], [-2.4, -5.6, 6], [-0.4, -7.2, 7], [2, -6, 6], [4.4, -7.4, 7], [6.8, -6, 6], [9.2, -6.8, 7], [11.4, -5.4, 6], [13.2, -3.4, 7], [14.2, -0.8, 6], [15, 2.4, 6]],
      cenario(o) {
        ilha(o, '#8cb06e', '#86795f', '#4f5870', '#789e66');
        this.lista.forEach(([x, z, h], j) => { bambu(o, x, z, h, j); bambu(o, x + 0.6, z - 0.5, h - 1.6, j + 5); });
        for (const [x, z, s] of [[-7, 8.4, 1], [13.6, 6, 0.9], [-7, 3.8, 0.7], [3.2, -5.4, 0.7]]) { pedra(o, x, z, s, '#9aa89a', '#667478'); o.bola(0.42 * s, '#8fc06a', { x, z, y: 0.38 * s, sy: 0.35, lados: 12 }); }
      },
      ambiente(cena, est) { nevoa(cena, '#f4fadc', 0.42); return longe(cena, est, [[-14, -22, colina(12, 8, '#8fc49c', '#7ab49a')], [6, -29, colina(12, 13, '#a6d2aa', '#8fc4a6')], [22, -18, colina(9, 7, '#8fc49c', '#7ab49a')], [-26, -4, colina(9, 7, '#8fc49c', '#7ab49a')]]); } },
    { id: 'nuvens', nome: 'Ilha nas nuvens', dia: true, ceu: '#2560c4 0%,#5fa2ea 45%,#b9dcfa 76%,#f2f9ff 100%', hemi: ['#e2efff', '#b8cfa0', 1.6], sol: ['#fff3d8', 2.4, [9, 15, 8]], morador: [-5.3, 6.2],
      lista: [[-6.4, 0.4, 1.15], [-5, -4.4, 1.3], [1.6, -7, 1.1], [9.4, -6.6, 1.25], [14, -1.8, 1.1]],
      cenario(o) {
        ilha(o, '#8abf70', '#b58f78', '#6f6aa0', '#74aa68');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#fff2f6', '#ffdfe8', '#ffffff'], '#d8a8c8', '#a98a80', '#7a6478');
        for (let j = 0; j < 12; j++) { const a = j * 0.524 + 0.2, r = 15.2 + (j % 3) * 0.7; for (let q = 0; q < 3; q++) o.bola(1.5 - q * 0.3, '#ffffff', { x: CX + Math.cos(a + q * 0.09) * r, z: CZ + Math.sin(a + q * 0.09) * r, y: -2.7 - q * 0.2, sy: 0.6, base: '#c4d8f4', luz: true, lados: 13 }); }
        for (const [x, z, s] of [[-7, 8.4, 0.9], [13.6, 6.4, 0.8], [5.4, -6.6, 0.9]]) moita(o, x, z, s, '#9ad884', '#5aa078');
        florzinhas(o, ['#ffffff', '#ffd45c', '#ffb3cc'], 30, 0.9);
      },
      ambiente(cena, est) { const f = longe(cena, est, [[-17, -18, ilhota(4, 3.4, 1)], [15, -26, ilhota(7, 4, 1)], [-2, -34, ilhota(11, 3.6, 1)], [26, -8, ilhota(2.5, 2.8, 0)], [-27, -4, ilhota(7, 2.6, 1)], ...nuvens([[-10, -30, 2, 2.6], [8, -34, 1, 3], [24, -22, 3, 2.4], [-28, -14, 1, 2.6], [3, -46, 17, 1.8]])]); this.vivo = t => f.slice(0, 5).forEach((g, j) => { g.position.y = Math.sin(t * 0.5 + j * 1.7) * 0.4; }); return f; } },
    { id: 'pantano', nome: 'Pântano', ceu: '#0d2430 0%,#1f4f50 40%,#5f8f62 74%,#d2cc80 100%', hemi: ['#a4d8c8', '#6f8060', 1.5], sol: ['#e8f0b8', 1.9, [-10, 12, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 0.8, 1.15], [-4.9, -4.4, 1.35], [2.4, -7, 1.2], [9.6, -6.4, 1.4], [14, -1.4, 1.15]],
      cenario(o) {
        ilha(o, '#6a8258', '#5a5a58', '#2f3a4c', '#58704f');
        this.lista.forEach(([x, z, s], j) => torta(o, x, z, s, j * 1.4));
        for (let j = 0; j < 20; j++) { const a = j * 0.314; if (Math.sin(a) < 0.6) junco(o, CX + Math.cos(a) * 13.2, CZ + Math.sin(a) * 13.2, 0.8 + (j % 3) * 0.2); }
        for (const [x, z, s] of [[-7, 4, 0.36], [-6.4, 8.8, 0.3], [6.2, -6, 0.42], [5.4, -6.4, 0.28], [13.4, 5.8, 0.36], [12.9, 6.4, 0.22]]) cogumelo(o, x, z, s, '#b88ac0', '#6a4f88', '#e8ffb0');
        for (let j = 0; j < 14; j++) { const a = j * 2.4 + 0.6, r = 15.3 + (j % 4) * 0.9; o.cil(0.5, 0.45, 0.06, j % 2 ? '#6f9a58' : '#83ac62', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: -0.46, lados: 14 }); }
      },
      ambiente(cena, est) { agua(cena, 'rgba(52,92,76,1)', 'rgba(90,130,92,0.85)', 50); this.vivo = onda(cena, '#cfe8b0', 0.18, 0.1); nevoa(cena, '#c8e0a8', 0.32); return longe(cena, est, [[-14, -19, bosque(6, 20, 5, '#3f6a5c', '#2f5458')], [5, -23, bosque(8, 26, 6.5, '#4f7a64', '#3a6260')], [21, -15, bosque(6, 18, 5, '#3f6a5c', '#2f5458')], [-22, 1, bosque(5, 14, 5, '#4f7a64', '#3a6260')], lua(-12, -44, 14, 3, '#f4f6c8')]); } },
    { id: 'baia', nome: 'Baía dos barcos', dia: true, ceu: '#3560ac 0%,#7ca4d8 40%,#f0d4c4 72%,#ffe2b0 100%', hemi: ['#dfe2ff', '#e0bc90', 1.6], sol: ['#ffe2b4', 2.4, [12, 10, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 0.2, 1.1], [-5, -4.4, 1.2], [13.8, -2.4, 1.15], [9.6, -6.5, 1]],
      cenario(o) {
        ilha(o, '#cdb487', '#c09a80', '#7a648a', '#bda37c');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#a3b884', '#8fa878', '#b4c494'], '#5f8070', '#9a8078', '#6a5868');
        faixa(this, 1.35, 1.35, (x, z, j) => { if (j % 2) for (let q = 0; q < 3; q++) o.cil(0.02, 0.02, 0.5, '#6fa05f', { x: x + q * 0.15, z: z + (q % 2) * 0.12, y: 0.25, lados: 4 }).bola(0.13, j % 3 ? '#6f8ae8' : '#f4f4ff', { x: x + q * 0.15, z: z + (q % 2) * 0.12, y: 0.54, lados: 7 }); });
        for (const [x, z, s] of [[2.4, -6.8, 1.1], [3.8, -7, 0.7], [-7, 8.6, 0.8], [13.6, 7, 0.8]]) pedra(o, x, z, s, '#efe2cc', '#b8a4a4');
      },
      ambiente(cena, est) { agua(cena, 'rgba(66,130,186,1)', 'rgba(150,150,200,0.9)', 62); const f = longe(cena, est, [[-8, -16.5, barco('#d9576c', '#ffd98a')], [9, -18, barco('#3f8fb0', '#ffb08a')], [20, -10, barco('#4f9a7a', '#fff0dc')], [-20, -8, barco('#e0a04a', '#a8d0e8')], [-18, -34, colina(12, 5, '#b0b490', '#8a94a8')], [16, -38, colina(15, 7, '#b8b8a0', '#929cb0')], ...nuvens([[-4, -44, 13, 1.7]], '#fff4ea', '#e8cdd4')]), o1 = onda(cena, '#ffffff', 0.55, 0.3); this.vivo = t => { o1(t); f.slice(0, 4).forEach((g, j) => { g.rotation.z = Math.sin(t * 0.9 + j) * 0.05; g.position.y = Math.sin(t * 0.7 + j * 2) * 0.12; }); }; return f; } },
    { id: 'cogumelos', nome: 'Bosque dos cogumelos', ceu: '#10143f 0%,#2b3a86 40%,#6c68c0 72%,#d3a0dc 100%', hemi: ['#a8b4ff', '#8a78b8', 1.6], sol: ['#dcd4ff', 1.9, [-10, 13, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 0.6, 1.5], [-4.9, -4.6, 1.9], [0.4, -7, 1.35], [5, -6.8, 2.0], [10, -6.6, 1.5], [13.8, -2.6, 1.8], [14.9, 3, 1.1]],
      cenario(o) {
        ilha(o, '#5a8a84', '#5f5a8a', '#34315f', '#4c7a78');
        this.lista.forEach(([x, z, s], j) => { const [a, b, c] = [['#e0607c', '#a03f78', '#fff0c8'], ['#6f8cf0', '#4a55b8', '#c8f4ff'], ['#c07ae8', '#7a4ab0', '#ffe0ff']][j % 3]; cogumelo(o, x, z, s, a, b, c); o.brilhos.push([x, 2 * s, z, 3.2 * s]); });
        for (let j = 0; j < 16; j++) { const a = j * 2.4 + 0.5, r = 11.9 + (j % 4) * 0.42, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (!DENTRO(x, z, 0.4)) cogumelo(o, x, z, 0.24 + (j % 3) * 0.07, ['#7fe0d0', '#ff9db8', '#a9a4ff'][j % 3], '#5a6ab0', '#ffffff'); }
        for (const [x, z, s] of [[-7, 8.6, 0.8], [13.6, 7.2, 0.8], [2.8, -5.8, 0.8]]) moita(o, x, z, s, '#6aa898', '#3a5f80');
      },
      ambiente(cena, est) { estrelas(cena, 220); const g = (s, a, b) => o => cogumelo(o, 0, 0, s, a, b, '#cfd0ff'); return longe(cena, est, [[-15, -20, g(4.6, '#5a62b8', '#3f3f8a')], [-2, -27, g(6.5, '#6a5cb4', '#47408c')], [15, -23, g(5, '#5a62b8', '#3f3f8a')], [27, -10, g(4, '#6a5cb4', '#47408c')], [-27, -4, g(4.4, '#6a5cb4', '#47408c')], lua(8, -50, 22, 3)]); } },
    { id: 'alpes', nome: 'Vale alpino', dia: true, ceu: '#1f5cb4 0%,#62a4e6 42%,#bfe0f6 74%,#f6f8ee 100%', hemi: ['#dcecff', '#a4c080', 1.55], sol: ['#fff2d4', 2.4, [-10, 14, 9]], morador: [-5.3, 6.2],
      lista: [[-6.5, 1.6, 1.15], [-5.4, -2.8, 1.35], [-2.4, -6.2, 1.1], [8.8, -6.8, 1.3], [12.8, -3.8, 1.2], [14.8, 1.4, 1]],
      cenario(o) {
        ilha(o, '#7fb85c', '#8a7a78', '#535a88', '#6ca456');
        for (const [x, z, s] of this.lista) pinheiro(o, x, z, s);
        for (const [x, z, s] of [[1.6, -6.8, 1.4], [3.2, -7, 0.9], [-7, 8.6, 1], [13.8, 6.4, 1]]) pedra(o, x, z, s, '#b4bccb', '#78809c');
        faixa(this, 0.95, 0.95, (x, z, j) => { if (j % 3) o.cil(0.018, 0.02, 0.24, '#5a9a52', { x, z, y: 0.12, lados: 4 }).bola(0.1, ['#ffffff', '#ffd23c', '#8f8cf0', '#ff8fa8'][j % 4], { x, z, y: 0.27, sy: 0.7, lados: 7 }); });
      },
      ambiente(cena, est) { return longe(cena, est, [[-17, -23, pico(12, 14, '#7f93b8', '#6a9a78', '#ffffff')], [1, -31, pico(16, 21, '#8a9cc2', '#7094a0', '#ffffff')], [19, -23, pico(13, 15, '#7f93b8', '#6a9a78', '#ffffff')], [-28, -5, pico(10, 10, '#8a9cc2', '#6a9a78', '#ffffff')], [30, -8, pico(9, 9, '#8a9cc2', '#6a9a78', '#ffffff')], [-8, -19, colina(9, 2.6, '#8fc46c', '#5f9a68')], [11, -18, colina(9, 2.4, '#84ba64', '#5f9a68')], ...nuvens([[-10, -27, 8, 1.1], [10, -27, 9, 1.2]])]); } },
    { id: 'outono', nome: 'Bosque de outono', dia: true, ceu: '#3f6aa4 0%,#8fb0cc 40%,#e6dcc4 72%,#ffd9a0 100%', hemi: ['#e4e4f4', '#d0a068', 1.55], sol: ['#ffe4b0', 2.4, [-11, 11, 10]], morador: [-5.3, 6.2],
      lista: [[-6.5, 1.4, 1.35], [-5.4, -2.6, 1.2], [-3.4, -6, 1.4], [0.8, -7, 1.2], [5, -6.8, 1.45], [9.2, -6.6, 1.2], [12.8, -3.8, 1.4], [14.8, 1, 1.15]],
      cenario(o) {
        ilha(o, '#a99a58', '#8f6a58', '#5a4668', '#988a50');
        this.lista.forEach(([x, z, s], j) => { const [c, b] = [[['#f0a03c', '#e8892f', '#f7b858'], '#b05a38'], [['#d9563f', '#c84838', '#e87054'], '#8a3048'], [['#f2c84a', '#e8b83a', '#f8d870'], '#b8803c']][j % 3]; copa(o, x, z, s, c, b); });
        faixa(this, 0.9, 0.9, (x, z, j) => o.cil(0.14, 0.14, 0.03, ['#e8892f', '#d9563f', '#f2c84a'][j % 3], { x, z, y: 0.02, lados: 5 }), 0.4);
        for (const [x, z, s] of [[-7, 8.6, 0.8], [13.6, 6.6, 0.9]]) moita(o, x, z, s, '#d8884a', '#8f5048');
      },
      ambiente(cena, est) { this.vivo = caindo(cena, 60, '#ee9a40', 0.26, 0.5); const m = (r, h, a, b) => o => { colina(r, h, a, b)(o); for (let j = 0; j < 12; j++) { const q = j * 2.4, d = r * (0.25 + (j % 4) * 0.14); o.bola(1.3, ['#e8a04a', '#d96a4a', '#f0c45c'][j % 3], { x: Math.cos(q) * d, z: Math.sin(q) * d, y: h * (1 - (d / r) ** 2) + 0.3, sy: 0.85, base: '#a8604c', lados: 10 }); } }; return longe(cena, est, [[-16, -20, m(11, 5, '#c08a50', '#8a6a68')], [3, -26, m(14, 6.6, '#b88450', '#84666c')], [21, -17, m(11, 5, '#c08a50', '#8a6a68')], [-27, -1, m(9, 4.4, '#b88450', '#84666c')], ...nuvens([[10, -40, 14, 1.5]], '#fffaf0', '#e8dcd4')]); } },
    { id: 'salar', nome: 'Salar das estrelas', ceu: '#080d30 0%,#1f2668 42%,#5f54a8 74%,#e094bc 100%', hemi: ['#a8b8ff', '#8a80c8', 1.6], sol: ['#d8e0ff', 2, [-10, 13, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, -0.4, 1], [-4.8, -5, 1.3], [8.6, -6.8, 1.1], [13.8, -2.8, 1.25], [14.8, 4, 0.8]],
      cenario(o) {
        ilha(o, '#7f92c8', '#6f78b0', '#3a3f7c', '#6c7eb8');
        for (const [x, z, s] of this.lista) cristal(o, x, z, s, '#dcd8ff', '#8a8ae0');
        for (let q = -9; q < 9; q++) for (let r = -9; r < 9; r++) { const x = CX + 1.73 * 1.05 * (q + r / 2), z = CZ + 1.5 * 1.05 * r; if (Math.hypot(x - CX, z - CZ) > 12.4) continue; for (let l = 0; l < 3; l++) { const a = l * Math.PI / 3; o.por(new T.PlaneGeometry(1.05, 0.055).rotateX(-Math.PI / 2), '#aebdea', { x: x + Math.cos(a) * 0.909, z: z + Math.sin(a) * 0.909, y: 0.012, ry: -a + Math.PI / 2 }); } }
        for (let j = 0; j < 12; j++) { const a = j * 2.4 + 0.3, r = 12.6; o.torno([[0.7, 0], [0.4, 0.28], [0, 0.5]], '#d8e0ff', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, base: '#a4b2ea', lados: 12 }); }
      },
      ambiente(cena, est) { estrelas(cena, 900, true); agua(cena, 'rgba(62,72,150,1)', 'rgba(150,110,180,0.85)', 62); return longe(cena, est, [[-18, -32, pico(10, 6, '#4a4a90', '#5f58a4')], [-2, -40, pico(14, 8, '#54529a', '#6a60ac')], [18, -34, pico(11, 6, '#4a4a90', '#5f58a4')], lua(18, -46, 20, 3.4)]); } },
    { id: 'atol', nome: 'Atol', dia: true, ceu: '#1468c0 0%,#3fabe6 44%,#a4e4ee 76%,#eefaee 100%', hemi: ['#dcf4ff', '#e8d4a4', 1.6], sol: ['#fff5dc', 2.4, [7, 17, 6]], morador: [-5.3, 6.2],
      lista: [[-6.6, 1, 1.3], [-5.4, -3.6, 1.1], [-3, -6.4, 1.35], [12.6, -4.4, 1.3], [14.6, 0, 1.1], [6, -7.2, 1.2]],
      cenario(o) {
        ilha(o, '#e0c48c', '#d8b48c', '#6fa8b0', '#ecd9ae');
        this.lista.forEach(([x, z, s], j) => palmeira(o, x, z, s, Math.atan2(z - CZ, x - CX) + (j % 2 ? 0.5 : -0.4)));
        for (let j = 0; j < 16; j++) { const a = j * 2.4 + 0.9, r = 15 + (j % 4) * 0.8, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r, c = ['#ff8f8a', '#ffb85c', '#d88ae0'][j % 3]; for (let q = 0; q < 4; q++) o.cil(0.09, 0.13, 0.7, c, { x: x + Math.cos(q * 1.6) * 0.18, z: z + Math.sin(q * 1.6) * 0.18, y: -0.4, rx: Math.sin(q * 1.6) * 0.5, rz: -Math.cos(q * 1.6) * 0.5, lados: 7 }).bola(0.12, c, { x: x + Math.cos(q * 1.6) * 0.34, z: z + Math.sin(q * 1.6) * 0.34, y: -0.08, lados: 7 }); }
        for (const [x, z, s] of [[2, -6.6, 0.8], [-7, 5, 0.7], [13.2, 6.6, 0.8]]) moita(o, x, z, s, '#7fcc7a', '#3f9a80');
        for (let j = 0; j < 14; j++) { const a = j * 1.7 + 0.5, r = 12.6 + (j % 3) * 0.3, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; j % 3 ? o.bola(0.13, ['#fff4ec', '#ffb9c4', '#ffd9a0'][j % 3], { x, z, y: 0.05, sy: 0.5, lados: 9 }) : o.cil(0.22, 0.22, 0.07, '#ff7a5c', { x, z, y: 0.05, lados: 5 }); }
      },
      ambiente(cena, est) { agua(cena, 'rgba(70,212,206,1)', 'rgba(30,120,206,0.95)', 64); anel(cena, 14, 19.5, -0.53, '#a4f4e4', 0.4); this.vivo = onda(cena, '#ffffff', 0.7, 0.4); const il = s => o => { o.torno([[0, 0.6], [s * 0.7, 0.35], [s, -0.6]], '#f0dcae', { base: '#d8c49a', lados: 24 }); palmeira(o, 0, 0, s * 0.42, 0.6); palmeira(o, s * 0.35, 0.4, s * 0.34, 2.6); }; return longe(cena, est, [[-17, -20, il(4.4)], [14, -28, il(5.4)], [27, -8, il(4)], [-28, -2, il(3.8)], ...nuvens([[-4, -46, 12, 2.2], [26, -34, 11, 1.7], [-30, -26, 10, 1.6]])]); } },
    { id: 'aurora', nome: 'Terra da aurora', ceu: '#060c28 0%,#112a58 42%,#24607e 76%,#8fd0c4 100%', hemi: ['#a4c4ff', '#7a90c8', 1.65], sol: ['#d4f0ff', 2, [-10, 13, 10]], morador: [-5.3, 6.2],
      lista: [[-6.5, 1, 1.2], [-5.2, -3.6, 1.4], [-1.4, -6.6, 1.15], [3.4, -7.2, 1.4], [8.6, -6.6, 1.2], [13, -3.6, 1.35], [14.8, 1.6, 1.05]],
      cenario(o) {
        ilha(o, '#a4b6e2', '#6f86c0', '#33457c', '#93a7d8');
        this.lista.forEach(([x, z, s], j) => j % 2 ? cristal(o, x, z, s * 1.3) : pinheiro(o, x, z, s, true));
        for (const [x, z, s] of [[-7, 4, 0.7], [1.2, -5.9, 0.6], [13.4, 6.6, 0.7], [-6.6, 9.2, 0.5]]) cristal(o, x, z, s);
        for (let j = 0; j < 14; j++) { const a = j * 1.9 + 0.4, r = 12.3 + (j % 3) * 0.35; o.bola(0.75, '#d4e0fa', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: -0.05, sy: 0.3, base: '#a9bae6', lados: 14 }); }
      },
      ambiente(cena, est) { estrelas(cena, 420); agua(cena, 'rgba(52,86,140,1)', 'rgba(60,130,150,0.8)', 56); const a = aurora(cena), n = caindo(cena, 90, '#ffffff', 0.13, 0.6); this.vivo = t => { n(t); a.forEach((m, j) => { m.position.x = Math.sin(t * 0.12 + j * 2) * 3; m.material.opacity = 0.75 + Math.sin(t * 0.4 + j * 1.6) * 0.2; }); }; return longe(cena, est, [[-19, -24, pico(11, 9, '#5f78b4', '#3f5490', '#dce8ff')], [0, -30, pico(13, 11, '#6a84be', '#465c98', '#eaf2ff')], [20, -22, pico(10, 8, '#5f78b4', '#3f5490', '#dce8ff')], [-28, -3, pico(8, 7, '#6a84be', '#465c98', '#dce8ff')]]); } },
    { id: 'brumas', nome: 'Colinas da lua cheia', ceu: '#0c1130 0%,#28356c 42%,#6f7cb4 74%,#d4cfe4 100%', hemi: ['#a4b4f0', '#7488a0', 1.6], sol: ['#dbe4ff', 2.1, [-10, 13, 10]], morador: [-5.3, 6.2],
      lista: [[-6.5, 1.8, 1.2], [-5.6, -2.4, 1.4], [-2.6, -6.2, 1], [1.4, -7, 1], [5.4, -7, 1], [9.4, -6.6, 1], [13.2, -3.2, 1.4], [14.8, 1.8, 1.15]],
      cenario(o) {
        ilha(o, '#64866f', '#5f6284', '#333860', '#557664');
        this.lista.forEach(([x, z, s], j) => j < 2 || j > 5 ? pinheiro(o, x, z, s) : o.torno([[0.62, 0], [0.56, 1.2], [0.42, 2.2 + (j % 2) * 0.5], [0, 2.4 + (j % 2) * 0.5]], '#8f9ab8', { x, z, sz: 0.55, ry: j, rz: (j % 2 - 0.5) * 0.12, base: '#525c84', lados: 8, vinco: 0.4 }).bola(0.4, '#7fa07a', { x: x + 0.4, z: z + 0.3, y: 0.08, sy: 0.4, lados: 10 }));
        for (const [x, z, s] of [[-7, 8.4, 1], [13.6, 6.4, 0.9]]) pedra(o, x, z, s, '#8f9ab8', '#525c84');
        for (const [x, z, s] of [[-7, 4.4, 0.8], [11.4, -5, 0.8]]) moita(o, x, z, s, '#74a07c', '#3f5f78');
        florzinhas(o, ['#e4e8ff', '#bcc4ff'], 22, 0.4);
      },
      ambiente(cena, est) { estrelas(cena, 260); nevoa(cena, '#c8d0f0', 0.42); return longe(cena, est, [[-16, -20, colina(12, 5.4, '#5f7490', '#6f7cac')], [4, -27, colina(15, 7.6, '#6a7ea0', '#7f8cbc')], [21, -17, colina(11, 5, '#5f7490', '#6f7cac')], [-27, -2, colina(10, 5, '#6a7ea0', '#7f8cbc')], lua(-8, -48, 19, 5)]); } },
  ];

  // troca a paisagem do estilo base pela do mapa
  Pecas.MAPAS = M;
  Pecas.comMapa = function (est, m) {
    let fundo = [];
    return { ...est, temPoste: false, sol: { ...est.sol, cor: m.sol[0], forca: m.sol[1], de: m.sol[2] || est.sol.de },
      corBrilho: m.dia ? '#7a4a1c' : est.corBrilho, // o brilho soma luz: de dia, forte, lavaria a parede
      obstaculos: [], fixos: [...m.lista, m.morador],
      ambiente(cena) { cena.add(new T.HemisphereLight(...m.hemi)); fundo = m.ambiente(cena, est) || []; },
      cenario(o) { m.cenario(o); Pecas.boneco(o, m.morador[0], m.morador[1], 1.2); },
      animar(cena) {
        const base = m.dia ? borboletas(cena) : est.animar(cena), v = new T.Vector2();
        return (t, cam) => { base(t); if (m.vivo) m.vivo(t); v.set(cam.position.x - CX, cam.position.z - CZ).normalize(); for (const g of fundo) g.visible = g.userData.lado.dot(v) < 0.25; };
      } };
  };
})();
