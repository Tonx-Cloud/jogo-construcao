// As paisagens das fases, em várias horas do dia (ceu, hemi, sol = [cor, força, posição]; dia = sem vaga-lumes). Nada construído: só terreno, plantas, pedras e horizonte.
(function () {
  const T = THREE, { Obra } = Pecas, CX = 4, CZ = 4, RAIO = 14.2;
  const mat = new T.MeshLambertMaterial({ vertexColors: true }), matLuz = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

  const naCena = (...a) => !!window.Cenario && Cenario.junta(...a), comMundo = () => !!window.Cenario && Cenario.coletando; // com mundo em volta (cenario.js), árvore vira muda com vento e o chão é o do relevo
  function ilha(o, topo, terra, fundo, borda = topo) {
    if (comMundo()) return;
    o.torno([[0, -5], [RAIO * 0.25, -4.6], [RAIO * 0.55, -3.2], [RAIO * 0.82, -1.7], [RAIO - 0.2, -0.7], [RAIO, -0.3], [RAIO - 0.3, -0.05], [RAIO - 0.9, 0]], terra, { x: CX, z: CZ, lados: 56, base: fundo });
    o.cil(RAIO - 0.12, RAIO - 0.3, 0.4, topo, { x: CX, z: CZ, y: -0.2, lados: 72, base: borda });
  }
  // pedra e moita não ficam no quadrado em volta da obra, por onde o marceneiro e o cachorro andam: dão um passo para fora
  let roda = { i0: -2, i1: 5, k0: -2, k1: 5 }; const afasta = (x, z, s) => {
    const { i0, i1, k0, k1 } = roda, a = i0 * 2 - 2, b = i1 * 2 + 4, c = k0 * 2 - 2, d = k1 * 2 + 4, r = 0.45 * s; if (x < a - r || x > b + r || z < c - r || z > d + r || (x > a + 2 && x < b - 2 && z > c + 2 && z < d - 2) || molhado(x, z)) return [x, z];
    const v = [[a - r, z], [b + r, z], [x, c - r], [x, d + r]].sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z)).find(p => Math.hypot(p[0] - x, p[1] - z) < 2.6 && !molhado(...p)); return v || [x, z];
  };
  const pedra = (o, x, z, s, a = '#a39bb8', b = '#6a6388') => ([x, z] = afasta(x, z, s), o).bola(0.6 * s, a, { x, z, y: 0.14 * s, sy: 0.65, base: b, lados: 12 });
  const moita = (o, x, z, s, a, b) => { [x, z] = afasta(x, z, s); if (naCena('moita', x, z, s, [a])) return; for (let j = 0; j < 3; j++) o.bola([0.55, 0.42, 0.38][j] * s, a, { x: x + [0, 0.5, -0.45][j] * s, z: z + [0, 0.15, 0.1][j], y: 0.28 * s, base: b, lados: 14 }); };
  const florzinhas = (o, cores, n, semente) => { if (comMundo()) return; for (let j = 0; j < n; j++) { const a = j * 2.4 + semente, r = 11.2 + (j * 53 % 20) / 10, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (molhado(x, z)) continue; o.cil(0.02, 0.02, 0.22, '#5a9a6a', { x, z, y: 0.11, lados: 5 }).bola(0.09, cores[j % cores.length], { x, z, y: 0.25, sy: 0.7, lados: 8 }); } };
  function copa(o, x, z, s, cores, base, tronco = '#8d5747', tb = '#5f3a3f') {
    if (naCena('copa', x, z, s, cores)) return;
    o.torno([[0.34, 0], [0.2, 0.3], [0.15, 0.9], [0.22, 1.7], [0, 1.8]].map(p => [p[0] * s, p[1] * s]), tronco, { x, z, lados: 12, base: tb });
    for (let j = 0; j < 6; j++) { const a = j * 2.2 + x, d = j ? 0.62 : 0; o.bola((j ? 0.72 : 0.95) * s, cores[j % cores.length], { x: x + Math.cos(a) * d * s, z: z + Math.sin(a) * d * s, y: (2.2 + (j % 3) * 0.32) * s, sy: 0.82, base, lados: 16 }); }
  }
  function cerejeira(o, x, z, s) { const j = Math.round(Math.abs(x * 3 + z)) % 5; if (!naCena(j === 0 ? 'shidare' : j % 2 ? 'cerejeira' : 'cerejeiraB', x, z, s, ['#ffcfdf', '#ffbdd2', '#ffe2ec'])) o.dentro({ x, z, ry: x, sx: 1.45 * s, sy: 1.45 * s, sz: 1.45 * s }, () => Pecas.FORMAS.cerejeira(o)); }
  function pinheiro(o, x, z, s, neve) {
    if (naCena(neve ? 'pinheiro-neve' : 'pinheiro', x, z, s, neve ? ['#ffffff'] : ['#5fae8c', '#4f9c80'])) return;
    o.cil(0.13 * s, 0.2 * s, 0.8 * s, '#6d4040', { x, z, y: 0.4 * s, lados: 10 });
    for (let j = 0; j < 4; j++) {
      const r = (1.05 - j * 0.22) * s, y = (0.6 + j * 0.6) * s;
      o.torno([[0, 1.05 * s], [0.1 * s, 0.95 * s], [r, 0.05], [r * 0.85, 0], [0, 0.08]], neve ? '#eceaff' : '#4f9a80', { x, z, y, base: neve ? '#4a7f8a' : '#2d6a68', lados: 18, vinco: 0.7 });
    }
  }
  function palmeira(o, x, z, s, giro, longe) { // de longe a folha é uma caixa simples: poupa triângulo no celular
    if (naCena('palmeira', x, z, s, ['#6fbf8a', '#5fae7c'])) return;
    const pts = Array.from({ length: 6 }, (_, j) => [x + Math.cos(giro) * j * j * 0.045 * s, j * 0.62 * s, z + Math.sin(giro) * j * j * 0.045 * s]), t = pts[5];
    o.por(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), longe ? 7 : 14, 0.13 * s, longe ? 6 : 9), '#a8714f', { base: '#6d4040' });
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4 + giro, c = Array.from({ length: 5 }, (_, n) => new T.Vector3(t[0] + Math.cos(a) * n * 0.42 * s, t[1] + (0.32 * n - 0.16 * n * n) * s * 0.75, t[2] + Math.sin(a) * n * 0.42 * s));
      for (let n = 0; n < 4; n++) { const m = c[n].clone().add(c[n + 1]).multiplyScalar(0.5), d = c[n + 1].clone().sub(c[n]); { const w = (0.42 - n * 0.075) * s, q = d.length() * 1.2, cor = j % 2 ? '#4fa07a' : '#3f8a72', p = { x: m.x, y: m.y, z: m.z, ry: Math.atan2(d.x, d.z), rx: -Math.atan2(d.y, Math.hypot(d.x, d.z)), ordem: 'YXZ', r: 0.02, seg: 1 }; longe ? o.por(new T.BoxGeometry(w, 0.05, q), cor, p) : o.bloco(w, 0.05, q, cor, p); } }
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

  function agua(cena, dentro, fora, raio, y = -0.55) { // some no horizonte em vez de terminar numa borda
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }), g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, dentro); g.addColorStop(0.34, dentro); g.addColorStop(0.7, fora); g.addColorStop(1, fora.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.CircleGeometry(raio, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(CX, y, CZ); m.renderOrder = -2; cena.add(m);
  }
  function anel(cena, r0, r1, y, cor, op) { const m = new T.Mesh(new T.RingGeometry(r0, r1, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false })); m.position.set(CX, y, CZ); m.renderOrder = -1; cena.add(m); return m; }
  function caindo(cena, n, cor, tam, vel) { // neve, pétalas, folhas; velocidade negativa sobe (brasas)
    const p = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 16, 13, vel > 0.8 ? 13 : 8, 0.6, 0, 7); x.fill();
    const q = new T.Points(g, new T.PointsMaterial({ map: new T.CanvasTexture(c), color: cor, size: tam, transparent: true, depthWrite: false, opacity: 0.9 })); q.frustumCulled = false; cena.add(q);
    return t => { for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt(i / n) * 13; p[i * 3] = CX + Math.cos(a) * r + Math.sin(t * 0.5 + i) * 0.8; p[i * 3 + 1] = 9 - (((t * vel * (0.7 + (i % 5) * 0.12) + i * 1.37) % 9) + 9) % 9; p[i * 3 + 2] = CZ + Math.sin(a) * r + Math.cos(t * 0.4 + i * 2) * 0.8; } g.attributes.position.needsUpdate = true; };
  }

  // ---------- terreno com água ----------
  // mapa com "mar(i, k)": essas células (dentro e fora da área) são água. "lagoa: true" = água só por dentro, com a ilha em volta
  const NIVEL = -0.25, DISCO = Array.from({ length: 72 }, (_, j) => [CX + Math.cos(j / 36 * Math.PI) * (RAIO - 0.2), CZ + Math.sin(j / 36 * Math.PI) * (RAIO - 0.2)]);
  let molhado = () => false; // ligado pelo comMapa enquanto o cenário é montado
  function recorte(i, k) { // pedaço do quadrado que cai dentro do disco do terreno
    let p = DISCO; for (const [e, s, v] of [[0, 1, i * 2], [0, -1, i * 2 + 2], [1, 1, k * 2], [1, -1, k * 2 + 2]]) {
      const q = []; p.forEach((a, n) => { const b = p[(n + 1) % p.length], da = (a[e] - v) * s, db = (b[e] - v) * s; if (da >= 0) q.push(a); if (da * db < 0) { const t = da / (da - db); q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); p = q; if (p.length < 3) return [];
    } return p;
  }
  function costa(m) { // trechos da margem: [x1, z1, x2, z2, normal para a água, é a beira do disco]
    if (m.costa) return m.costa; const c = m.costa = [];
    for (let i = -6; i < 10; i++) for (let k = -6; k < 10; k++) {
      if (m.mar(i, k)) continue; const p = recorte(i, k);
      p.forEach((a, n) => {
        const b = p[(n + 1) % p.length], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01) return;
        for (const [d, e, na] of [[Math.abs(x - i * 2), [-1, 0], Math.abs(a[0] - b[0])], [Math.abs(x - i * 2 - 2), [1, 0], Math.abs(a[0] - b[0])], [Math.abs(z - k * 2), [0, -1], Math.abs(a[1] - b[1])], [Math.abs(z - k * 2 - 2), [0, 1], Math.abs(a[1] - b[1])]]) if (d < 1e-4 && na < 1e-4) { if (m.mar(i + e[0], k + e[1])) c.push([...a, ...b, ...e, false]); return; }
        const r = Math.hypot(x - CX, z - CZ); c.push([...a, ...b, (x - CX) / r, (z - CZ) / r, true]);
      });
    } return c;
  }
  function terreno(o, m, topo, terra, fundo, borda) {
    const pos = [], lado = [];
    for (let i = -6; i < 10; i++) for (let k = -6; k < 10; k++) if (!m.mar(i, k)) { const p = recorte(i, k); for (let n = 1; n < p.length - 1; n++) for (const q of [p[0], p[n + 1], p[n]]) pos.push(q[0], 0, q[1]); }
    const natural = comMundo() && (Cenario.mundo(m) || {}).margem; // a beira em curva é do cenario.js: aqui não entra parede nem fileira de blocos
    if (!natural) for (const [x1, z1, x2, z2, nx, nz, fora] of costa(m)) { if (fora && (m.lagoa || comMundo())) continue; const q = [[x1, 0, z1], [x2, 0, z2], [x2, -1, z2], [x1, -1, z1]], vira = (z2 - z1) * nx - (x2 - x1) * nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const n of vira) lado.push(...q[n]); }
    const geo = a => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
    if (!comMundo()) o.por(geo(pos), topo); if (lado.length) o.por(geo(lado), terra, { base: fundo });
    if (m.lagoa && !comMundo()) o.torno([[0, -5], [RAIO * 0.25, -4.6], [RAIO * 0.55, -3.2], [RAIO * 0.82, -1.7], [RAIO - 0.2, -0.7], [RAIO, -0.3], [RAIO - 0.2, -0.02]], terra, { x: CX, z: CZ, lados: 56, base: fundo });
    if (!natural) for (const [x1, z1, x2, z2, , , fora] of costa(m)) if (!(fora && (m.lagoa || comMundo()))) o.bloco(Math.hypot(x2 - x1, z2 - z1) + 0.12, 0.2, 0.26, borda, { x: (x1 + x2) / 2, y: -0.05, z: (z1 + z2) / 2, ry: -Math.atan2(z2 - z1, x2 - x1), r: 0.08, seg: 1 });
  }
  function mar(cena, m, dentro, fora, raio, cor = '#ffffff', forca = 0.5) {
    if (m.lagoa) { const gs = []; for (const [i, k] of m.agua) { const g = new T.PlaneGeometry(2.02, 2.02).rotateX(-Math.PI / 2); g.translate(i * 2 + 1, NIVEL, k * 2 + 1); gs.push(g); } cena.add(new T.Mesh(T.mergeGeometries(gs), new T.MeshBasicMaterial({ color: dentro }))); }
    else agua(cena, dentro, fora, raio, NIVEL);
    const faixas = [0.2, 0.62].map((d, j) => { const gs = costa(m).filter(c => !(c[6] && m.lagoa)).map(([x1, z1, x2, z2, nx, nz]) => { const g = new T.PlaneGeometry(Math.hypot(x2 - x1, z2 - z1) + 0.16, j ? 0.07 : 0.2).rotateX(-Math.PI / 2).rotateY(-Math.atan2(z2 - z1, x2 - x1)); g.translate((x1 + x2) / 2 + nx * d, NIVEL + 0.02, (z1 + z2) / 2 + nz * d); return g; }), q = new T.Mesh(T.mergeGeometries(gs), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: forca, depthWrite: false })); q.renderOrder = -1; cena.add(q); return q; });
    const n = 26, risco = new T.InstancedMesh(new T.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2).scale(1, 1, 0.09), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: forca * 0.7, depthWrite: false }), n), M4 = new T.Matrix4(), lugar = []; risco.renderOrder = -1; risco.frustumCulled = false; cena.add(risco);
    for (let j = 0; lugar.length < n && j < 900; j++) { const a = j * 2.39996, r = m.lagoa ? (j * 0.618 % 1) * 11 : 2 + (j * 0.618 % 1) * 24, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r, seco = q => !m.mar(Math.floor((x + q) / 2), Math.floor(z / 2)) && (m.lagoa || Math.hypot(x - CX, z - CZ) < RAIO + 0.8); if (!seco(0) && !seco(0.6) && !seco(-0.6)) lugar.push([x, z]); }
    risco.count = lugar.length;
    return t => { faixas.forEach((q, j) => { q.material.opacity = forca * (j ? 0.5 : 0.9) * (1 + Math.sin(t * 1.1 + j * 1.8) * 0.3); }); lugar.forEach(([x, z], j) => { const s = Math.max(0.02, Math.sin(t * 0.6 + j * 1.7)); risco.setMatrixAt(j, M4.makeScale(s * 1.1, 1, s).setPosition(x + Math.sin(t * 0.3 + j) * 0.25, NIVEL + 0.03, z)); }); risco.instanceMatrix.needsUpdate = true; };
  }

  // ---------- peças das paisagens novas ----------
  // espalha coisas miúdas só na faixa entre a área de construir e a beira da ilha
  const DENTRO = (x, z, f = 0.9) => x > -4 - f && x < 12 + f && z > -4 - f && z < 12 + f;
  function faixa(m, passoX, passoZ, fn, perto = 1.2) {
    if (comMundo() && Cenario.mundo(m).semFaixa) return;
    if (comMundo()) { const r = Cenario.mundo(m).ralo || 1; passoX *= r; }
    let j = 0; for (let x = -9.4; x < 18; x += passoX) for (let z = -9.4; z < 18; z += passoZ) {
      if (DENTRO(x, z) || molhado(x, z) || Math.hypot(x - CX, z - CZ) > 13.4 || [...m.lista, m.morador].some(q => Math.hypot(q[0] - x, q[1] - z) < perto)) continue;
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
  const junco = (o, x, z, s) => { for (let j = 0; j < 4; j++) { const dx = Math.cos(j * 1.9 + x) * 0.2 * s, dz = Math.sin(j * 1.9 + x) * 0.2 * s, h = (1.1 + j * 0.22) * s; o.cil(0.02, 0.03, h + 0.7, '#7fae62', { x: x + dx, z: z + dz, y: h / 2 - 0.35, lados: 5, base: '#4f7f58' }); if (j % 2) o.cil(0.06, 0.06, 0.3 * s, '#8a5a3c', { x: x + dx, z: z + dz, y: h, lados: 7 }); } };
  const cipreste = (o, x, z, s, cor = '#4f8a5a', base = '#2f5f58') => naCena('cipreste', x, z, s, [cor]) || o.cil(0.1 * s, 0.14 * s, 0.5 * s, '#6d4a40', { x, z, y: 0.25 * s, lados: 8 }).torno([[0, 0], [0.42, 0.35], [0.5, 1.1], [0.34, 2.4], [0, 3.7]].map(p => [p[0] * s, p[1] * s]), cor, { x, z, y: 0.3 * s, base, lados: 14 });
  function bambu(o, x, z, h, j) {
    if (naCena('bambu', x, z, h / 6.5, ['#94cc72', '#7fb85e', '#a8d680'])) return;
    const t = Math.sin(j * 3.1) * 0.05, n = Math.round(h / 0.9);
    for (let l = 0; l < n; l++) o.cil(0.085, 0.095, 0.86, l % 2 ? '#8fc46a' : '#7fb65e', { x: x + t * l, z, y: 0.45 + l * 0.9, lados: 8, base: '#5f9a58' }).cil(0.11, 0.11, 0.06, '#d3e29a', { x: x + t * l, z, y: 0.9 + l * 0.9, lados: 8 });
    for (let l = 2; l < n; l++) for (let g = 0; g < 2; g++) { const a = j + l * 1.7 + g * 2.6; o.bola(0.34, g ? '#79b85c' : '#94cc72', { x: x + t * l + Math.cos(a) * 0.42, z: z + Math.sin(a) * 0.42, y: 0.95 + l * 0.9, sy: 0.32, sx: 1.25, ry: -a, lados: 8 }); }
  }
  const colunas = (o, x, z, s, cor = '#7d8aa0', base = '#46526e') => { for (let j = 0; j < 7; j++) { const a = j * Math.PI / 3, d = j < 6 ? 0.62 * s : 0, h = (1.7 - (j * 5 % 7) * 0.2) * s; o.cil(0.35 * s, 0.36 * s, h, cor, { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: h / 2 - 0.1, lados: 6, base, vinco: 0.3 }); } };
  const cristal = (o, x, z, s, cor = '#a8ecff', base = '#5f9fe0') => { for (let j = 0; j < 4; j++) { const a = j * 1.9 + x, h = [1.7, 1.1, 0.9, 0.7][j] * s, d = j ? 0.32 * s : 0; o.torno([[0, 0], [0.2 * s, 0.05], [0.24 * s, h * 0.65], [0, h]], cor, { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, rx: Math.sin(a) * (j ? 0.35 : 0), rz: -Math.cos(a) * (j ? 0.35 : 0), base, lados: 6, vinco: 0.3 }); } };
  const barco = (cor, vela) => o => { o.chapa([[-1.9, 0.9], [-1.4, -0.1], [1.2, -0.1], [2.1, 1.0]], 1.1, cor, { y: -0.6, base: '#5a4a6a', bisel: 0.2 }).cil(0.06, 0.08, 4, '#8d6a57', { y: 2.2, lados: 8 }).chapa([[0.12, 0], [2.0, 0], [0.12, 3.1]], 0.06, vela, { y: 0.9 }).chapa([[-0.12, 0.2], [-1.5, 0.2], [-0.12, 2.6]], 0.06, '#fff6e6', { y: 0.9 }); };
  const bosque = (n, larg, s, cor, base) => o => { for (let j = 0; j < n; j++) { const x = (j / (n - 1) - 0.5) * larg, h = s * (0.8 + (j * 7 % 5) * 0.12); o.torno([[0, h * 1.9], [h * 0.35, h * 0.9], [h * 0.55, 0], [0, -1.5]], cor, { x, z: Math.sin(j * 4) * 2, y: -0.5, base, lados: 9 }); } };
  function nevoa(cena, cor, op) { // bruma rente ao horizonte, dá profundidade sem custar neblina
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d', { willReadFrequently: true }), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64);
    const m = new T.Mesh(new T.CylinderGeometry(17.5, 17.5, 6, 48, 1, true), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: cor, transparent: true, opacity: op, side: T.BackSide, depthWrite: false })); m.position.set(CX, 0.6, CZ); cena.add(m);
  }
  function aurora(cena) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < 256; i++) { const f = Math.sin(i / 255 * Math.PI) * (0.55 + 0.45 * Math.sin(i * 0.31) * Math.sin(i * 0.083)), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(150,90,255,0)'); g.addColorStop(0.45, `rgba(110,150,255,${0.45 * f})`); g.addColorStop(0.85, `rgba(90,255,190,${f})`); g.addColorStop(1, 'rgba(90,255,190,0)'); x.fillStyle = g; x.fillRect(i, 0, 1, 64); }
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
    return [[0, 0, 0], [9, 5, 2]].map(([dz, dy, f]) => { const n = 40, p = [], u = [], id = []; for (let i = 0; i <= n; i++) { const s = i / n, px = CX - 48 + s * 84, pz = CZ - 44 - dz + Math.sin(s * 9 + f) * 6 + s * 14; for (const h of [0, 1]) { p.push(px, 9 + dy + h * 16, pz); u.push(s, h); } if (i < n) { const k = i * 2; id.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(id); const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, opacity: 0.85 })); m.renderOrder = -2; cena.add(m); return m; });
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
    { id: 'praia', nome: 'Praia', dia: true, ceu: '#1f6fc0 0%,#56b0e4 42%,#bfe8ee 72%,#fff1d2 100%', hemi: ['#d6ecff', '#f0cfa0', 1.65], sol: ['#fff0d2', 2.4, [9, 15, 8]], morador: [-5.4, 5.6],
      lista: [[-6, 0.6, 1.15], [-4.8, -4.6, 1.3], [1, -6.8, 1.05], [12.6, -4.2, 1.25], [14.4, 2.6, 1], [7.4, -7, 0]],
      cenario(o) {
        ilha(o, '#dcb478', '#d9a878', '#8a5f7a', '#dcb27f');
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
        for (const [x, z, s] of [[5.6, -6.4, 1], [13.6, 6.6, 0.9], [-6.6, -0.4, 0.7]].map(([x, z, s]) => [...afasta(x, z, s), s])) { pedra(o, x, z, s, '#8f8cb0', '#5f5c86'); o.bola(0.5 * s, '#f4f3ff', { x, z, y: 0.4 * s, sy: 0.35, lados: 12 }); }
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
        for (const [x, z, s] of this.lista) cerejeira(o, x, z, s);
        for (const [x, z, s] of [[4, -6.7, 1], [-6.6, 4, 0.8], [13.5, 6.8, 0.9]]) pedra(o, x, z, s);
        for (const [x, z, s] of [[10.4, -6.2, 0.8], [-3, -5.8, 0.7]]) moita(o, x, z, s, '#7fb890', '#3f7568');
        for (let j = 0; j < 40; j++) { const a = j * 2.4, r = 10.6 + (j * 37 % 30) / 10; o.cil(0.1, 0.1, 0.02, j % 2 ? '#ffc4d2' : '#ffa8c0', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: 0.015, lados: 6 }); }
      },
      ambiente(cena, est) { agua(cena, 'rgba(112,170,210,1)', 'rgba(214,170,206,0.8)', 50); this.vivo = caindo(cena, 70, '#ffc2d4', 0.24, 0.55); return longe(cena, est, [[-4, -34, pico(17, 19, '#8f9fd0', '#6f7fb8', '#ffeef2')], [-22, -20, colina(9, 5, '#a7b9a8', '#7f8fb4')], [20, -20, colina(10, 5.4, '#a7b9a8', '#7f8fb4')]]); } },
    { id: 'lago', nome: 'Lago finlandês', dia: true, mar: (i, k) => k >= 3, ceu: '#3f5f9f 0%,#8c9fd0 38%,#f4bfb4 70%,#ffe2ac 100%', hemi: ['#d2d4f8', '#d8b49a', 1.6], sol: ['#ffdcb0', 2.4, [-12, 9, 9]], morador: [-5.4, 3.2],
      lista: [[-6.6, 0.6, 1.2], [-5.2, -4, 1.3], [-1.6, -6.6, 1.1], [13.8, -2.2, 1.25], [9.8, -6.4, 1.2], [14.6, 2.6, 1]],
      cenario(o) {
        terreno(o, this, '#86a968', '#8f7a78', '#55507c', '#a5a08c');
        for (const [x, z, s] of this.lista) (x * 7 | 0) % 2 ? pinheiro(o, x, z, s) : copa(o, x, z, s, ['#a8cc6a', '#bcd878', '#94bc60'], '#5f8a60', '#f2ece4', '#8a8494');
        for (let j = 0; j < 7; j++) { junco(o, -8.8 + j * 0.6, 6.5 + Math.sin(j * 2) * 0.2, 0.9); junco(o, 12.9 + j * 0.55, 6.5 + Math.sin(j * 2) * 0.2, 0.9); }
        for (let j = 0; j < 20; j++) { const a = j * 2.4, r = 11.6 + (j % 5) * 1.1, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (!molhado(x, z) || DENTRO(x, z)) continue; o.cil(0.55, 0.5, 0.06, j % 2 ? '#6fb07a' : '#84c086', { x, z, y: NIVEL + 0.04, lados: 16 }); if (j % 3 === 0) for (let q = 0; q < 5; q++) o.bola(0.16, '#ffc0d6', { x: x + Math.cos(q * 1.26) * 0.14, z: z + Math.sin(q * 1.26) * 0.14, y: NIVEL + 0.18, sy: 1.2, base: '#ff9dc0', lados: 7 }); }
        for (const [x, z, s] of [[2, -6.8, 1], [3.2, -6.5, 0.6]]) pedra(o, x, z, s, '#a8a6b8', '#6f6a88');
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(104,156,186,1)', 'rgba(240,186,170,0.85)', 58, '#fff0e4', 0.4); nevoa(cena, '#ffe6da', 0.3); return longe(cena, est, [[-14, -28, colina(13, 6, '#8f9cb8', '#8390b0')], [6, -34, colina(17, 9, '#a3a8c8', '#959cc0')], [24, -20, colina(11, 5, '#8f9cb8', '#8390b0')], [-28, -6, colina(10, 5, '#8f9cb8', '#8390b0')], [-3, -42, o => o.bola(3.6, '#fff0c4', { y: 10, luz: true, base: '#ffd394', lados: 36 })]]); } },
    { id: 'costa', nome: 'Costa da Nova Escócia', mar: (i, k) => k >= 4, ceu: '#16264f 0%,#2f5686 40%,#7fa4b8 72%,#f2cfa6 100%', hemi: ['#a8c0ec', '#7f8aa0', 1.5], sol: ['#ffd2a4', 2.2, [12, 9, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, -0.6, 1.3], [-4.8, -4.8, 1.6], [-0.6, -7, 1.1], [9.6, -6.6, 1.5], [13.6, -3, 1.2], [14.9, 3.4, 0.9]],
      cenario(o) {
        terreno(o, this, '#6f9880', '#5f6a86', '#38406a', '#8a96ac');
        for (const [x, z, s] of this.lista) for (const [a, b, k] of [[0, 0, 1.5], [0.75, 0.35, 0.95], [-0.6, 0.5, 0.7]]) pedra(o, x + a * s, z + b * s, s * k, '#a3aecb', '#67759a'); // granito alisado pelo gelo
        for (const [x, z, s] of [[3, -6.6, 1], [4.2, -6.9, 0.7]]) pedra(o, x, z, s, '#8a96ac', '#4f5a78');
        for (let j = 0; j < 14; j++) { const a = j * 2.4 + 1, r = 14.7 + (j % 4) * 0.8, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; pedra(o, x, z, 0.9 + (j % 3) * 0.4, '#5f6c88', '#38406a'); }
        faixa(this, 1.5, 1.7, (x, z, j) => { for (let q = 0; q < 3; q++) o.torno([[0.04, 0], [0.05, 0.25], [0, 0.55]], j % 2 ? '#a9c48c' : '#8fb488', { x: x + q * 0.13, z: z + (q % 2) * 0.1, rz: (1 - q) * 0.3, base: '#5a8a74', lados: 5 }); });
      },
      ambiente(cena, est) {
        this.vivo = mar(cena, this, 'rgba(38,92,128,1)', 'rgba(90,120,160,0.9)', 62, '#eaf6ff', 0.55);
        const penedo = (r, h) => o => { for (const [x, z, k] of [[0, 0, 1], [r * 0.7, 0.5, 0.65], [-r * 0.75, 0.3, 0.5]]) o.torno([[0, h * k], [r * 0.5 * k, h * 0.94 * k], [r * 0.62 * k, h * 0.4 * k], [r * 0.85 * k, -1], [0, -1]], '#5f7394', { x, z, base: '#3a4a74', lados: 9, vinco: 0.3 }); };
        return longe(cena, est, [[-17, -24, penedo(5, 9)], [16, -28, penedo(6, 7)], [-28, -6, penedo(4, 6)], [27, -10, penedo(3.6, 8)], ...nuvens([[0, -44, 14, 2], [-24, -36, 15, 1.6]], '#a9bcd2', '#6f88b0')]);
      } },
    { id: 'vulcao', nome: 'Campo de lava na Islândia', ceu: '#150f2e 0%,#43204e 36%,#a53a4a 70%,#ff8a4a 100%', hemi: ['#a898e0', '#c06858', 1.6], sol: ['#ffb488', 2.3, [11, 11, 9]], morador: [-5.3, 6.2],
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
    { id: 'canion', nome: 'Deserto do Novo México', dia: true, ceu: '#2a68b0 0%,#74b2de 42%,#d8e6e2 70%,#ffdcae 100%', hemi: ['#dbe6ff', '#e0a078', 1.55], sol: ['#ffe9c0', 2.4, [-11, 12, 10]], morador: [-5.3, 6.2],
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
    { id: 'bambuzal', nome: 'Bosque de bambu em Kyoto', dia: true, lagoa: true, mar: (i, k) => i >= 0 && i <= 4 && (k === 3 || k === 4), ceu: '#23706a 0%,#5fae8f 40%,#bfe0ae 72%,#f8f3c8 100%', hemi: ['#dcf4e0', '#a0bc80', 1.6], sol: ['#fff2c8', 2.2, [9, 14, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 1.6, 6], [-5.6, -0.8, 7], [-6.6, -2.8, 6], [-4.8, -4.8, 7], [-2.4, -5.6, 6], [-0.4, -7.2, 7], [2, -6, 6], [4.4, -7.4, 7], [6.8, -6, 6], [9.2, -6.8, 7], [11.4, -5.4, 6], [13.2, -3.4, 7], [14.2, -0.8, 6], [15, 2.4, 6]],
      cenario(o) {
        terreno(o, this, '#8cb06e', '#86795f', '#4f5870', '#a8ac9c');
        this.lista.forEach(([x, z, h], j) => { bambu(o, x, z, h, j); bambu(o, x + 0.6, z - 0.5, h - 1.6, j + 5); });
        for (const [x, z, s] of [[-7, 8.4, 1], [13.6, 6, 0.9], [-7, 3.8, 0.7], [3.2, -5.4, 0.7]].map(([x, z, s]) => [...afasta(x, z, s), s])) { pedra(o, x, z, s, '#9aa89a', '#667478'); o.bola(0.42 * s, '#8fc06a', { x, z, y: 0.38 * s, sy: 0.35, lados: 12 }); }
      },
      ambiente(cena, est) { nevoa(cena, '#f4fadc', 0.42); this.vivo = mar(cena, this, '#6fb0a4', '', 0, '#f0fff0', 0.35); return longe(cena, est, [[-14, -22, colina(12, 8, '#8fc49c', '#7ab49a')], [6, -29, colina(12, 13, '#a6d2aa', '#8fc4a6')], [22, -18, colina(9, 7, '#8fc49c', '#7ab49a')], [-26, -4, colina(9, 7, '#8fc49c', '#7ab49a')]]); } },
    { id: 'baia', nome: 'Cais do Porto', dia: true, mar: (i, k) => k >= 4, ceu: '#3560ac 0%,#7ca4d8 40%,#f0d4c4 72%,#ffe2b0 100%', hemi: ['#dfe2ff', '#e0bc90', 1.6], sol: ['#ffe2b4', 2.4, [12, 10, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 0.2, 1.1], [-5, -4.4, 1.2], [13.8, -2.4, 1.15], [9.6, -6.5, 1]],
      cenario(o) {
        terreno(o, this, '#c4b08c', '#a89490', '#6a5c80', '#d8d0cc');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#a3b884', '#8fa878', '#b4c494'], '#5f8070', '#9a8078', '#6a5868');
        faixa(this, 1.35, 1.35, (x, z, j) => { if (j % 2) for (let q = 0; q < 3; q++) o.cil(0.02, 0.02, 0.5, '#6fa05f', { x: x + q * 0.15, z: z + (q % 2) * 0.12, y: 0.25, lados: 4 }).bola(0.13, j % 3 ? '#6f8ae8' : '#f4f4ff', { x: x + q * 0.15, z: z + (q % 2) * 0.12, y: 0.54, lados: 7 }); });
        for (const [x, z, s] of [[2.4, -6.8, 1.1], [3.8, -7, 0.7]]) pedra(o, x, z, s, '#efe2cc', '#b8a4a4');
      },
      ambiente(cena, est) { const o1 = mar(cena, this, 'rgba(66,130,186,1)', 'rgba(150,150,200,0.9)', 62), f = longe(cena, est, [[-8, -16.5, barco('#d9576c', '#ffd98a')], [9, -18, barco('#3f8fb0', '#ffb08a')], [20, -10, barco('#4f9a7a', '#fff0dc')], [-20, -8, barco('#e0a04a', '#a8d0e8')], [-18, -34, colina(12, 5, '#b0b490', '#8a94a8')], [16, -38, colina(15, 7, '#b8b8a0', '#929cb0')], ...nuvens([[-4, -44, 13, 1.7]], '#fff4ea', '#e8cdd4')]); this.vivo = t => { o1(t); f.slice(0, 4).forEach((g, j) => { g.rotation.z = Math.sin(t * 0.9 + j) * 0.05; g.position.y = Math.sin(t * 0.7 + j * 2) * 0.12; }); }; return f; } },
    { id: 'alpes', nome: 'Vale dos Alpes', dia: true, ceu: '#1f5cb4 0%,#62a4e6 42%,#bfe0f6 74%,#f6f8ee 100%', hemi: ['#dcecff', '#a4c080', 1.55], sol: ['#fff2d4', 2.4, [-10, 14, 9]], morador: [-5.3, 6.2],
      lista: [[-6.5, 1.6, 1.15], [-5.4, -2.8, 1.35], [-2.4, -6.2, 1.1], [8.8, -6.8, 1.3], [12.8, -3.8, 1.2], [14.8, 1.4, 1]],
      cenario(o) {
        ilha(o, '#7fb85c', '#8a7a78', '#535a88', '#6ca456');
        for (const [x, z, s] of this.lista) pinheiro(o, x, z, s);
        for (const [x, z, s] of [[1.6, -6.8, 1.4], [3.2, -7, 0.9], [-7, 8.6, 1], [13.8, 6.4, 1]]) pedra(o, x, z, s, '#b4bccb', '#78809c');
        faixa(this, 0.95, 0.95, (x, z, j) => { if (j % 3) o.cil(0.018, 0.02, 0.24, '#5a9a52', { x, z, y: 0.12, lados: 4 }).bola(0.1, ['#ffffff', '#ffd23c', '#8f8cf0', '#ff8fa8'][j % 4], { x, z, y: 0.27, sy: 0.7, lados: 7 }); });
      },
      ambiente(cena, est) { return longe(cena, est, [[-17, -23, pico(12, 14, '#7f93b8', '#6a9a78', '#ffffff')], [1, -31, pico(16, 21, '#8a9cc2', '#7094a0', '#ffffff')], [19, -23, pico(13, 15, '#7f93b8', '#6a9a78', '#ffffff')], [-28, -5, pico(10, 10, '#8a9cc2', '#6a9a78', '#ffffff')], [30, -8, pico(9, 9, '#8a9cc2', '#6a9a78', '#ffffff')], [-8, -19, colina(9, 2.6, '#8fc46c', '#5f9a68')], [11, -18, colina(9, 2.4, '#84ba64', '#5f9a68')], ...nuvens([[-10, -27, 8, 1.1], [10, -27, 9, 1.2]])]); } },
    { id: 'outono', nome: 'Parque de Londres no outono', dia: true, ceu: '#3f6aa4 0%,#8fb0cc 40%,#e6dcc4 72%,#ffd9a0 100%', hemi: ['#e4e4f4', '#d0a068', 1.55], sol: ['#ffe4b0', 2.4, [-11, 11, 10]], morador: [-5.3, 6.2],
      lista: [[-6.5, 1.4, 1.35], [-5.4, -2.6, 1.2], [-3.4, -6, 1.4], [0.8, -7, 1.2], [5, -6.8, 1.45], [9.2, -6.6, 1.2], [12.8, -3.8, 1.4], [14.8, 1, 1.15]],
      cenario(o) {
        ilha(o, '#a99a58', '#8f6a58', '#5a4668', '#988a50');
        this.lista.forEach(([x, z, s], j) => { const [c, b] = [[['#f0a03c', '#e8892f', '#f7b858'], '#b05a38'], [['#d9563f', '#c84838', '#e87054'], '#8a3048'], [['#f2c84a', '#e8b83a', '#f8d870'], '#b8803c']][j % 3]; copa(o, x, z, s, c, b); });
        faixa(this, 0.9, 0.9, (x, z, j) => o.cil(0.14, 0.14, 0.03, ['#e8892f', '#d9563f', '#f2c84a'][j % 3], { x, z, y: 0.02, lados: 5 }), 0.4);
        for (const [x, z, s] of [[-7, 8.6, 0.8], [13.6, 6.6, 0.9]]) moita(o, x, z, s, '#d8884a', '#8f5048');
      },
      ambiente(cena, est) { this.vivo = caindo(cena, 60, '#ee9a40', 0.26, 0.5); const m = (r, h, a, b) => o => { colina(r, h, a, b)(o); for (let j = 0; j < 12; j++) { const q = j * 2.4, d = r * (0.25 + (j % 4) * 0.14); o.bola(1.3, ['#e8a04a', '#d96a4a', '#f0c45c'][j % 3], { x: Math.cos(q) * d, z: Math.sin(q) * d, y: h * (1 - (d / r) ** 2) + 0.3, sy: 0.85, base: '#a8604c', lados: 10 }); } }; return longe(cena, est, [[-16, -20, m(11, 5, '#c08a50', '#8a6a68')], [3, -26, m(14, 6.6, '#b88450', '#84666c')], [21, -17, m(11, 5, '#c08a50', '#8a6a68')], [-27, -1, m(9, 4.4, '#b88450', '#84666c')], ...nuvens([[10, -40, 14, 1.5]], '#fffaf0', '#e8dcd4')]); } },
    { id: 'salar', nome: 'Salar de Uyuni', ceu: '#080d30 0%,#1f2668 42%,#5f54a8 74%,#e094bc 100%', hemi: ['#a8b8ff', '#8a80c8', 1.6], sol: ['#d8e0ff', 2, [-10, 13, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, -0.4, 1], [-4.8, -5, 1.3], [8.6, -6.8, 1.1], [13.8, -2.8, 1.25], [14.8, 4, 0.8]],
      cenario(o) {
        ilha(o, '#7f92c8', '#6f78b0', '#3a3f7c', '#6c7eb8');
        for (const [x, z, s] of this.lista) cristal(o, x, z, s, '#dcd8ff', '#8a8ae0');
        for (let q = -9; q < 9; q++) for (let r = -9; r < 9; r++) { const x = CX + 1.73 * 1.05 * (q + r / 2), z = CZ + 1.5 * 1.05 * r; if (Math.hypot(x - CX, z - CZ) > 12.4) continue; for (let l = 0; l < 3; l++) { const a = l * Math.PI / 3; o.por(new T.PlaneGeometry(1.05, 0.055).rotateX(-Math.PI / 2), '#aebdea', { x: x + Math.cos(a) * 0.909, z: z + Math.sin(a) * 0.909, y: 0.012, ry: -a + Math.PI / 2 }); } }
        for (let j = 0; j < 12; j++) { const a = j * 2.4 + 0.3, r = 12.6; o.torno([[0.7, 0], [0.4, 0.28], [0, 0.5]], '#d8e0ff', { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, base: '#a4b2ea', lados: 12 }); }
      },
      ambiente(cena, est) { estrelas(cena, 900, true); agua(cena, 'rgba(62,72,150,1)', 'rgba(150,110,180,0.85)', 62); return longe(cena, est, [[-18, -32, pico(10, 6, '#4a4a90', '#5f58a4')], [-2, -40, pico(14, 8, '#54529a', '#6a60ac')], [18, -34, pico(11, 6, '#4a4a90', '#5f58a4')], lua(18, -46, 20, 3.4)]); } },
    { id: 'atol', nome: 'Lagoa da Polinésia', dia: true, mar: (i, k) => k >= 0, ceu: '#1468c0 0%,#3fabe6 44%,#a4e4ee 76%,#eefaee 100%', hemi: ['#dcf4ff', '#e8d4a4', 1.6], sol: ['#fff5dc', 2.4, [7, 17, 6]], morador: [-5.4, -1],
      lista: [[-7.4, -1, 1.2], [-5.4, -3.8, 1.3], [-3, -6.4, 1.35], [1.6, -7.2, 1.1], [6, -7, 1.3], [12.6, -4.4, 1.35], [15, -1.4, 1.15]],
      cenario(o) {
        terreno(o, this, '#e0c48c', '#d8b48c', '#6fa8b0', '#f4e4bc');
        this.lista.forEach(([x, z, s], j) => palmeira(o, x, z, s, Math.atan2(z - CZ, x - CX) + (j % 2 ? 0.5 : -0.4)));
        for (let j = 0; j < 16; j++) { const a = j * 2.4 + 0.9, r = 13.4 + (j % 4) * 0.9, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r + 1; if (!molhado(x, z)) continue; const c = ['#ff8f8a', '#ffb85c', '#d88ae0'][j % 3]; for (let q = 0; q < 4; q++) o.cil(0.09, 0.13, 0.7, c, { x: x + Math.cos(q * 1.6) * 0.18, z: z + Math.sin(q * 1.6) * 0.18, y: -0.4, rx: Math.sin(q * 1.6) * 0.5, rz: -Math.cos(q * 1.6) * 0.5, lados: 7 }).bola(0.12, c, { x: x + Math.cos(q * 1.6) * 0.34, z: z + Math.sin(q * 1.6) * 0.34, y: -0.08, lados: 7 }); }
        for (const [x, z, s] of [[2, -6.6, 0.8], [-4.4, -5.6, 0.7], [9.4, -5.8, 0.8]]) moita(o, x, z, s, '#7fcc7a', '#3f9a80');
        for (let j = 0; j < 14; j++) { const a = j * 1.7 + 0.5, r = 12.6 + (j % 3) * 0.3, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (molhado(x, z)) continue; j % 3 ? o.bola(0.13, ['#fff4ec', '#ffb9c4', '#ffd9a0'][j % 3], { x, z, y: 0.05, sy: 0.5, lados: 9 }) : o.cil(0.22, 0.22, 0.07, '#ff7a5c', { x, z, y: 0.05, lados: 5 }); }
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(70,206,202,1)', 'rgba(30,120,206,0.95)', 64, '#ffffff', 0.55); const il = s => o => { o.torno([[0, 0.6], [s * 0.7, 0.35], [s, -0.6]], '#f0dcae', { base: '#d8c49a', lados: 24 }); palmeira(o, 0, 0, s * 0.42, 0.6); palmeira(o, s * 0.35, 0.4, s * 0.34, 2.6); }; return longe(cena, est, [[-17, -20, il(4.4)], [14, -28, il(5.4)], [27, -8, il(4)], [-28, -2, il(3.8)], ...nuvens([[-4, -46, 12, 2.2], [26, -34, 11, 1.7], [-30, -26, 10, 1.6]])]); } },
    { id: 'aurora', nome: 'Fiorde nas ilhas Lofoten', mar: (i, k) => k >= 1, ceu: '#060c28 0%,#112a58 42%,#24607e 76%,#8fd0c4 100%', hemi: ['#a4c4ff', '#7a90c8', 1.65], sol: ['#d4f0ff', 2, [-10, 13, 10]], morador: [-5.4, 0.9],
      lista: [[-7.2, -0.8, 1.2], [-6.6, -4.9, 1.4], [-1.4, -6.6, 1.15], [3.4, -7.2, 1.4], [8.6, -6.6, 1.2], [14.9, -4.6, 1.35], [15.2, 0.4, 1]],
      cenario(o) {
        terreno(o, this, '#a4b6e2', '#5f6f98', '#33457c', '#d8e4fa');
        this.lista.forEach(([x, z, s], j) => j % 2 ? (o.bola(0.96 * s, '#6f80a8', { x, z, y: 0.224 * s, sy: 0.65, base: '#3f4c78', lados: 12 }), o.bola(0.7 * s, '#e4ecff', { x, z, y: 0.75 * s, sy: 0.35, lados: 12 })) : pinheiro(o, x, z, s, true));
        for (const [x, z, s] of [[-7, 5, 1.2], [15, 6.4, 1.3], [-6.4, 11, 1]].map(([x, z, s]) => [...afasta(x, z, s), s])) { pedra(o, x, z, s, '#6f80a8', '#3f4c78'); o.bola(0.45 * s, '#e4ecff', { x, z, y: 0.42 * s, sy: 0.35, lados: 12 }); }
        for (let j = 0; j < 14; j++) { const a = j * 1.9 + 0.4, r = 12.3 + (j % 3) * 0.35, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (!molhado(x, z + 1)) o.bola(0.75, '#d4e0fa', { x, z, y: -0.05, sy: 0.3, base: '#a9bae6', lados: 14 }); }
      },
      ambiente(cena, est) { estrelas(cena, 420); const o1 = mar(cena, this, 'rgba(44,84,132,1)', 'rgba(60,140,150,0.85)', 58, '#c8fff0', 0.4), a = aurora(cena), n = caindo(cena, 90, '#ffffff', 0.13, 0.6); this.vivo = t => { n(t); o1(t); a.forEach((m, j) => { m.position.x = Math.sin(t * 0.12 + j * 2) * 3; m.material.opacity = 0.75 + Math.sin(t * 0.4 + j * 1.6) * 0.2; }); }; return longe(cena, est, [[-19, -24, pico(11, 9, '#5f78b4', '#3f5490', '#dce8ff')], [0, -30, pico(13, 11, '#6a84be', '#465c98', '#eaf2ff')], [20, -22, pico(10, 8, '#5f78b4', '#3f5490', '#dce8ff')], [-29, -3, pico(8, 9, '#6a84be', '#465c98', '#dce8ff')], [30, -5, pico(8, 10, '#5f78b4', '#3f5490', '#dce8ff')]]); } },
    { id: 'brumas', nome: 'Ilhota no lago escocês', mar: (i, k) => !((i >= -3 && i <= 3 && k >= -3 && k <= 3) || i >= 6), ceu: '#0c1130 0%,#28356c 42%,#6f7cb4 74%,#d4cfe4 100%', hemi: ['#a4b4f0', '#7488a0', 1.6], sol: ['#dbe4ff', 2.1, [-10, 13, 10]], morador: [-5.2, 6.4],
      lista: [[-5.2, 1.6, 0.9], [-5.2, -3, 1.05], [-5, -5.2, 0.9], [2.4, -5.3, 0.8], [13.6, -4, 1.3], [14.4, 5.4, 1.2], [13.4, 8.6, 1]],
      cenario(o) {
        terreno(o, this, '#64866f', '#5f6284', '#333860', '#7a84a0');
        this.lista.forEach(([x, z, s], j) => j !== 3 ? pinheiro(o, x, z, s) : o.torno([[0.62, 0], [0.56, 1.2], [0.42, 2.2 + (j % 2) * 0.5], [0, 2.4 + (j % 2) * 0.5]], '#8f9ab8', { x, z, sz: 0.55, ry: j, rz: (j % 2 - 0.5) * 0.12, base: '#525c84', lados: 8, vinco: 0.4 }).bola(0.4, '#7fa07a', { x: x + 0.4, z: z + 0.3, y: 0.08, sy: 0.4, lados: 10 }));
        for (const [x, z, s] of [[-6.6, 8.6, 1.3], [9, 9.4, 1.2], [8.6, -7, 1.4], [13, 3.6, 0.8], [2, 13, 1]]) pedra(o, x, z, s, '#8f9ab8', '#525c84');
        for (const [x, z, s] of [[-5.2, 4.2, 0.6], [15.4, 0.4, 0.8]]) moita(o, x, z, s, '#74a07c', '#3f5f78');
        florzinhas(o, ['#e4e8ff', '#bcc4ff'], 22, 0.4);
      },
      ambiente(cena, est) { estrelas(cena, 260); nevoa(cena, '#c8d0f0', 0.42); this.vivo = mar(cena, this, 'rgba(58,78,128,1)', 'rgba(120,136,190,0.85)', 58, '#dce6ff', 0.4); return longe(cena, est, [[-16, -20, colina(12, 5.4, '#5f7490', '#6f7cac')], [4, -27, colina(15, 7.6, '#6a7ea0', '#7f8cbc')], [21, -17, colina(11, 5, '#5f7490', '#6f7cac')], [-27, -2, colina(10, 5, '#6a7ea0', '#7f8cbc')], lua(-8, -48, 19, 5)]); } },
    { id: 'cafezal', nome: 'Serra mineira', dia: true, ceu: '#2f70bc 0%,#7fb8e6 42%,#d9ebe8 70%,#ffe8c0 100%', hemi: ['#dceaff', '#c0b478', 1.55], sol: ['#ffedc8', 2.4, [-11, 12, 10]], morador: [-5.3, 6.2],
      lista: [[-6.4, -1.4, 1.25], [13.7, -2.6, 1.15], [3.4, -7.4, 1.05]],
      cenario(o) {
        ilha(o, '#8fb45c', '#a8654a', '#6a4a68', '#7fa454');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#ffd23c', '#ffc02e', '#ffe070'], '#d08a2c');
        faixa(this, 1.05, 1.1, (x, z, j) => { if ((z > 12.4 && j % 2) || Math.abs(Math.max(Math.abs(x - CX), Math.abs(z - CZ)) - 9) < 0.85) return; /* corredor entre as fileiras, por onde o marceneiro passa */ o.torno([[0.12, 0], [0.4, 0.22], [0.36, 0.6], [0, 0.86]], j % 3 ? '#4f9450' : '#3f8248', { x, z, base: '#2f6448', lados: 8 }); for (let q = 0; q < (comMundo() ? 1 : 4); q++) o.bola(0.055, '#e0483c', { x: x + Math.cos(q * 1.6 + j) * 0.37, z: z + Math.sin(q * 1.6 + j) * 0.37, y: 0.3 + (q % 2) * 0.2, lados: 5 }); }, 1.4);
      },
      ambiente(cena, est) { const m = (r, h, a, b) => o => { colina(r, h, a, b)(o); for (let l = 0; l < 4; l++) for (let j = 0; j < 9; j++) { const q = 0.5 + j * 0.27, d = r * (0.3 + l * 0.13); o.bola(0.5, '#5a9a54', { x: Math.cos(q) * d, z: Math.sin(q) * d, y: h * (0.95 - 1.05 * (d / r) ** 2) + 0.15, sy: 0.7, base: '#3f7f58', lados: 7 }); } }; return longe(cena, est, [[-16, -21, m(12, 6, '#94bc62', '#5f9468')], [3, -27, m(15, 8, '#84b05c', '#588c6c')], [21, -18, m(11, 5.4, '#94bc62', '#5f9468')], [-27, -2, m(10, 5, '#84b05c', '#588c6c')], [-6, -44, colina(24, 15, '#8fb0c4', '#7f9cc0')], ...nuvens([[14, -38, 14, 1.5]])]); } },
    { id: 'amazonia', nome: 'Beira do rio Negro', mar: (i, k) => k >= 0, ceu: '#2c4a86 0%,#8a7aa4 36%,#f0a06c 68%,#ffdc8c 100%', hemi: ['#d8ccec', '#b49868', 1.6], sol: ['#ffd698', 2.6, [-10, 10, 11]], morador: [-5.4, -1.2],
      lista: [[-6.6, -3.4, 1.6], [-3.2, -6.2, 1.7], [0.6, -7.4, 1.4], [4.4, -6.8, 1.75], [8.4, -7, 1.5], [11.8, -5.6, 1.7], [14.6, -3, 1.4]],
      cenario(o) {
        terreno(o, this, '#6a9c50', '#8a5a44', '#4a3448', '#a5764e');
        this.lista.forEach(([x, z, s], j) => j % 3 === 2 ? palmeira(o, x, z, s, j) : copa(o, x, z, s, ['#5aa054', '#4a9050', '#72b25c'], '#27604e'));
        for (const [x, z, s] of [[-1, -5.6, 0.8], [6.4, -5.8, 0.9], [13.4, -1, 0.8], [-7.6, -1.4, 0.8]]) moita(o, x, z, s, '#74b858', '#2f6f50');
        for (let j = 0; j < 9; j++) junco(o, -9 + j * 0.62, 0.5 + Math.sin(j * 3) * 0.2, 0.8); for (let j = 0; j < 7; j++) junco(o, 13 + j * 0.6, 0.5 + Math.sin(j * 3) * 0.2, 0.8);
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(70,96,114,1)', 'rgba(206,140,104,0.9)', 60, '#ffd9a8', 0.4); return longe(cena, est, [[-16, -20, bosque(7, 24, 6, '#4f8a5c', '#3a6a5c')], [4, -22, bosque(8, 28, 7.5, '#5c9a64', '#427464')], [22, -15, bosque(6, 20, 6, '#4f8a5c', '#3a6a5c')], [-24, 0, bosque(5, 16, 5.5, '#5c9a64', '#427464')], [-14, -46, o => o.bola(5.5, '#fff0b0', { y: 9, luz: true, base: '#ffc06a', lados: 40 })], ...nuvens([[14, -38, 15, 1.6]], '#ffd4b0', '#e09a94')]); } },
    { id: 'egeu', nome: 'Ilha no mar Egeu', dia: true, mar: (i, k) => k >= 4 || i >= 6, ceu: '#1660c0 0%,#4f9fe4 44%,#b4dcf2 76%,#f6f6ea 100%', hemi: ['#dcecff', '#d8c8a8', 1.55], sol: ['#fff4dc', 2.4, [9, 15, 8]], morador: [-5.3, 6.2],
      lista: [[-6.4, 1.4, 1], [-5.2, -4, 1.15], [9.8, -6.4, 1]],
      cenario(o) {
        terreno(o, this, '#cdb084', '#b88a70', '#6a5478', '#e4d4b8');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#a3b384', '#8fa474', '#b6c296'], '#5f7f68', '#9a8078', '#6a5868');
        for (const [x, z, s] of [[2.6, -6.8, 1], [-7.2, -1.6, 0.8], [6, -6.6, 0.8]]) { moita(o, x, z, s, '#ec4f9a', '#a83a80'); moita(o, x + 0.6, z - 0.3, s * 0.8, '#6fa868', '#3f7460'); }
        for (const [x, z, s] of [[4.4, -7, 1.3], [-7.6, 4, 0.9], [-1.4, -6.4, 0.9]]) pedra(o, x, z, s, '#eadcc8', '#ab9490');
        for (const [x, z, s] of [[13.6, 1, 1.2], [12.9, 6.4, 1], [14.6, -3.4, 1.4], [-7.4, 9.6, 1]]) pedra(o, x, z, s, '#d8c4ae', '#8f7a88');
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(30,110,190,1)', 'rgba(46,120,206,0.95)', 64, '#ffffff', 0.6); const il = (r, h) => o => { o.torno([[0, h], [r * 0.5, h * 0.9], [r * 0.7, h * 0.4], [r, 0], [r * 1.05, -1], [0, -1]], '#d9b694', { base: '#9a7a94', lados: 11, vinco: 0.4 }); }; const f = longe(cena, est, [[-18, -24, il(8, 5)], [10, -34, il(11, 7)], [29, -12, il(6, 3.6)], [-29, -4, il(6, 3.4)], [20, 0, barco('#3f7fd0', '#ffffff')], ...nuvens([[-6, -44, 13, 1.4]])]); return f; } },
    { id: 'tulipas', nome: 'Beira do canal', dia: true, mar: (i, k) => k === 2 || k === 3, ceu: '#3a74b8 0%,#8ab8dc 40%,#d8e4e4 70%,#fff0d4 100%', hemi: ['#e0ecff', '#b8bc88', 1.6], sol: ['#fff0d4', 2.2, [-9, 13, 10]], morador: [-5.4, 2.9],
      lista: [[-6.6, 1.4, 1.05], [-6, -3, 1.15], [14, 1.2, 1.1], [12.6, -4.4, 1.1], [2, -7.4, 1]],
      cenario(o) {
        terreno(o, this, '#84b264', '#96685a', '#54445c', '#b86a58');
        for (const [x, z, s] of this.lista) cipreste(o, x, z, s, '#74b05c', '#3f7a58'); // choupo: a mesma forma do cipreste, em verde claro
        const cor = ['#e8455c', '#ffc93c', '#f08ab8', '#ff8a3c', '#b070d8', '#fff2e4'];
        faixa(this, 0.5, 0.95, (x, z) => o.cil(0.03, 0.03, 0.3, '#5a9a54', { x, z, y: 0.15, lados: 4 }).torno([[0.07, 0], [0.13, 0.12], [0.1, 0.27], [0, 0.2]], cor[((Math.round((z + 9.4) / 0.95) % 6) + 6) % 6], { x, z, y: 0.28, lados: 6 }), 0.9);
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(86,132,150,1)', 'rgba(140,180,196,0.85)', 54, '#f0faff', 0.4); const al = o => { for (let j = 0; j < 9; j++) o.torno([[0, 0], [0.9, 0.8], [1, 2.4], [0, 5.4]], j % 2 ? '#7fae74' : '#8fba7e', { x: (j - 4) * 2.6, z: Math.sin(j * 3), y: -0.4, base: '#5f9080', lados: 9 }); }; return longe(cena, est, [[-12, -22, al], [13, -24, al], [29, -4, al], [-29, -2, al], ...nuvens([[-14, -36, 11, 2.2], [8, -40, 14, 2.6], [28, -26, 10, 1.8], [-32, -18, 9, 1.6]], '#ffffff', '#c4d4e8')]); } },
    { id: 'kerala', nome: 'Águas calmas do Kerala', dia: true, mar: (i, k) => k >= 0, ceu: '#3c6cae 0%,#92aed4 38%,#f8d2b4 70%,#ffe9ba 100%', hemi: ['#e0e4fa', '#c8b488', 1.6], sol: ['#ffe6bc', 2.4, [-11, 10, 10]], morador: [-5.4, -1.2],
      lista: [[-6.8, -3, 1.35], [-4.8, -5, 1.55], [-1.6, -6, 1.3], [1.8, -7.2, 1.5], [5.4, -6.4, 1.3], [9.6, -7, 1.5], [12.8, -4.6, 1.35], [15, -1.6, 1.2]],
      cenario(o) {
        terreno(o, this, '#74b054', '#96684a', '#4f3c50', '#b08a5c');
        this.lista.forEach(([x, z, s], j) => palmeira(o, x, z, s, j * 2.3 + 0.5));
        for (const [x, z, s] of [[-7.6, -1.2, 0.8], [3.6, -5.8, 0.8], [7.6, -5.8, 0.9], [13.8, -2.8, 0.8]]) moita(o, x, z, s, '#8cc85c', '#3f8054');
        for (let j = 0; j < 24; j++) { const a = j * 2.4, r = 9 + (j % 6) * 1.5, x = CX + Math.cos(a) * r, z = 7 + Math.abs(Math.sin(a)) * r; if (z < 12.8 && x > -4.8 && x < 12.8) continue; o.bola(0.34, j % 2 ? '#7fbc5c' : '#94cc6c', { x, z, y: NIVEL + 0.04, sy: 0.4, lados: 9 }); if (j % 3 === 0) o.bola(0.13, '#c79af0', { x, z, y: NIVEL + 0.28, sy: 1.3, lados: 6 }); }
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(82,142,134,1)', 'rgba(232,190,160,0.85)', 58, '#fff4e0', 0.4); const co = o => { o.torno([[0, 0.5], [9, 0.2], [10, -0.6]], '#7fb868', { base: '#5a8a68', lados: 24 }); for (let j = 0; j < 5; j++) palmeira(o, (j - 2) * 3.4, Math.sin(j * 2.2), 1.7 + (j % 2) * 0.5, j * 1.9, true); }; return longe(cena, est, [[-15, -20, co], [9, -23, co], [30, -7, co], [-30, -4, co], [-8, -44, o => o.bola(3.4, '#fff2cc', { y: 11, luz: true, base: '#ffdc9c', lados: 36 })]]); } },
    { id: 'palmeiral', nome: 'Palmeiral de Marraquexe', ceu: '#37509a 0%,#9a78a8 36%,#f49c7c 68%,#ffd09a 100%', hemi: ['#d4c4f0', '#d89470', 1.55], sol: ['#ffcf9c', 2.6, [11, 10, 9]], morador: [-5.3, 6.2],
      lista: [[-6.4, 1, 1.35], [-5.4, -3.4, 1.5], [-2.6, -6.4, 1.3], [7, -7, 1.45], [13, -3.6, 1.4], [14.8, 1.6, 1.15]],
      cenario(o) {
        ilha(o, '#d08e64', '#aa5f50', '#643c5c', '#c07e58');
        this.lista.forEach(([x, z, s], j) => palmeira(o, x, z, s, j * 1.7));
        for (const [x, z, s] of [[2, -6.6, 1], [3.2, -7, 0.7], [-7, 8.6, 0.9], [13.8, 7, 0.8]]) pedra(o, x, z, s, '#dc9c74', '#925260');
        for (const [x, z, s] of [[-7, 4, 0.8], [10.4, -6, 0.8], [13.4, 4.2, 0.7]]) moita(o, x, z, s, '#a4b06c', '#6a705c');
      },
      ambiente(cena, est) { return longe(cena, est, [[-17, -25, pico(12, 11, '#a4709c', '#c4788c', '#ffe6e4')], [1, -32, pico(16, 15, '#ac7aa4', '#c88090', '#fff0ea')], [19, -25, pico(12, 11, '#a4709c', '#c4788c', '#ffe6e4')], [-28, -5, colina(10, 3.4, '#cc8468', '#a4607c')], [27, -9, colina(10, 3, '#cc8468', '#a4607c')]]); } },
    { id: 'arrozal', nome: 'Terraços de arroz', dia: true, ceu: '#2c70a8 0%,#74b4cc 40%,#cfe8cc 72%,#fff2c8 100%', hemi: ['#dcf2f0', '#aac070', 1.55], sol: ['#fff0c8', 2.4, [-10, 13, 9]], morador: [-5.3, 6.2],
      lista: [[-6.6, 0.8, 1.3], [-5, -4.4, 1.45], [9.8, -6.6, 1.4], [13.8, -2.2, 1.3]],
      cenario(o) {
        ilha(o, '#8cc05a', '#946a4c', '#54485c', '#78ac50');
        this.lista.forEach(([x, z, s], j) => palmeira(o, x, z, s, j * 2.1));
        faixa(this, 0.7, 0.8, (x, z, j) => { for (let q = 0; q < 2; q++) o.torno([[0.05, 0], [0.09, 0.2], [0, 0.5]], j % 3 ? '#b4dc5c' : '#94cc54', { x: x + q * 0.2, z: z + q * 0.1, rz: (q - 0.5) * 0.5, base: '#5a9a4c', lados: 5 }); }, 1.2);
      },
      ambiente(cena, est) { const terr = (r, n) => o => { for (let l = 0; l < n; l++) { const q = r * (1 - l / (n + 0.6)), dx = Math.sin(l * 1.3) * 0.8; o.cil(q, q * 1.03, 0.95, l % 2 ? '#a4d45c' : '#86c058', { x: dx, z: -l * 0.5, y: l * 0.95 - 0.6, lados: 26, base: '#6a8a4c' }).cil(q * 0.95, q * 0.95, 0.06, '#c4e8dc', { x: dx, z: -l * 0.5, y: l * 0.95 - 0.12, lados: 26 }).cil(q * 0.84, q * 0.84, 0.1, l % 2 ? '#b8e06c' : '#98cc60', { x: dx, z: -l * 0.5 - 0.1, y: l * 0.95 - 0.1, lados: 26 }); } }; return longe(cena, est, [[-16, -20, terr(11, 7)], [5, -25, terr(14, 9)], [22, -15, terr(10, 6)], [-27, -2, terr(9, 5)], [-8, -46, pico(18, 18, '#7fa8bc', '#8fbcac')], ...nuvens([[-2, -37, 11, 1.5], [22, -34, 13, 1.5]])]); } },
    { id: 'nilo', nome: 'Margem do Nilo', mar: (i, k) => k >= 4, ceu: '#2e4c98 0%,#8c7cb8 36%,#f8a878 68%,#ffe09a 100%', hemi: ['#d4ccf4', '#e0a46c', 1.6], sol: ['#ffd8a0', 2.6, [12, 9, 9]], morador: [-5.3, 6.2],
      lista: [[-6.5, 3, 1.3], [-5.6, -1.4, 1.45], [10.4, -6.6, 1.35], [13.8, -1.6, 1.3], [14.8, 3.4, 1.1]],
      cenario(o) {
        terreno(o, this, '#e0ae70', '#b87a54', '#6a4860', '#94b05c');
        this.lista.forEach(([x, z, s], j) => palmeira(o, x, z, s, j * 1.9 + 0.8));
        for (let j = 0; j < 8; j++) o.bola(1.1, '#ecbc80', { x: -4.6 + j * 2.4, z: -6.8 + Math.sin(j * 2) * 0.7, y: -0.1, sy: 0.3, base: '#d8a068', lados: 14 });
        for (let j = 0; j < 7; j++) { junco(o, -8.6 + j * 0.6, 8.5 + Math.sin(j * 2) * 0.2, 0.8); junco(o, 12.8 + j * 0.55, 8.5 + Math.sin(j * 2) * 0.2, 0.8); }
        for (const [x, z, s] of [[2.6, -6.4, 1], [4, -6.8, 0.7], [-7.4, 5.6, 0.7]]) pedra(o, x, z, s, '#c88a74', '#7a4c68');
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(66,120,164,1)', 'rgba(224,150,130,0.9)', 60, '#ffe8c8', 0.45); const duna = (r, h) => o => o.torno([[0, h], [r * 0.2, h * 0.86], [r * 0.55, h * 0.4], [r, -0.8], [0, -0.8]], '#f0b878', { base: '#b8748a', sx: 1.5, lados: 28 }); return longe(cena, est, [[-17, -21, duna(10, 5)], [3, -27, duna(13, 7)], [22, -18, duna(10, 4.6)], [-29, -3, duna(8, 3.6)], [-9, -46, o => o.bola(5, '#fff0b8', { y: 7, luz: true, base: '#ffc470', lados: 40 })], [30, 2, barco('#f0e0c4', '#fff4e0')]]); } },
    { id: 'bosforo', nome: 'Margem do Bósforo', mar: (i, k) => k >= 2, ceu: '#1c2258 0%,#5a4a94 38%,#d07c9c 70%,#ffc49c 100%', hemi: ['#bcb0f4', '#c88c94', 1.6], sol: ['#ffcfac', 2.5, [11, 10, 9]], morador: [-5.4, 2.8],
      lista: [[-6.6, -0.6, 1.2], [-5, -4.6, 1.3], [-1, -6.8, 1.15], [7.2, -7, 1.25], [11.6, -5.4, 1.2], [14.4, -1.6, 1.15]],
      cenario(o) {
        terreno(o, this, '#6f9a70', '#8a7490', '#4a3c64', '#c8bcc4');
        this.lista.forEach(([x, z, s], j) => j % 3 === 2 ? cipreste(o, x, z, s * 1.1, '#4f8468', '#2f5860') : copa(o, x, z, s, ['#e274b4', '#d060a4', '#f094c8'], '#8f4490', '#6d4350', '#4a2f45'));
        for (const [x, z, s] of [[3, -6.6, 0.9], [-7.6, 1.6, 0.7], [13, 0.6, 0.8]]) moita(o, x, z, s, '#84b080', '#3f6a6c');
        florzinhas(o, ['#ffd0e4', '#ffe08a'], 22, 0.5);
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(62,92,160,1)', 'rgba(170,110,160,0.88)', 62, '#ffe4e0', 0.42); return longe(cena, est, [[-17, -22, colina(13, 5.6, '#7f7cac', '#5a4f8c')], [4, -28, colina(16, 7.4, '#8f7cac', '#64508c')], [23, -17, colina(12, 5, '#7f7cac', '#5a4f8c')], [-29, -3, colina(9, 4, '#8f7cac', '#64508c')], [22, 3, barco('#f4e4dc', '#ffd4b8')], lua(12, -48, 20, 2.6)]); } },
    { id: 'veneza', nome: 'Canal na laguna', mar: (i, k) => k >= 2 || i === 4, ceu: '#36508c 0%,#8c88b8 36%,#f2ac94 68%,#ffe0a8 100%', hemi: ['#d8d0f4', '#d4a084', 1.6], sol: ['#ffdcb0', 2.5, [11, 11, 9]], morador: [-5.4, 2.8],
      lista: [[-6.6, -1, 1], [-4.8, -5, 1.1], [13.4, -3.4, 1]],
      cenario(o) {
        terreno(o, this, '#c4a894', '#a47c78', '#5a4468', '#efe2d4');
        for (const [x, z, s] of this.lista) cipreste(o, x, z, s * 1.1, '#5f9468', '#345f5c');
        for (let i = -5; i < 9; i++) for (let k = -5; k < 2; k++) { const x = i * 2 + 1, z = k * 2 + 1; if (molhado(x, z) || DENTRO(x, z, 0) || Math.hypot(x - CX, z - CZ) > 12) continue; o.bloco(1.86, 0.05, 1.86, (i + k) % 2 ? '#d0b6a2' : '#b89c8c', { x, z, y: 0.01, seg: 1, r: 0.02 }); }
        for (const [x, z] of [[-6.4, 6], [-5.6, 11], [14.4, 7], [13.6, 12.6]]) for (let j = 0; j < 3; j++) { const a = j * 2.1; o.cil(0.13, 0.15, 2.6, '#8d6450', { x: x + Math.cos(a) * 0.24, z: z + Math.sin(a) * 0.24, y: 0.7, rx: -Math.sin(a) * 0.14, rz: Math.cos(a) * 0.14, base: '#4f3c50', lados: 9 }).cil(0.14, 0.14, 0.2, '#f4ecdf', { x: x + Math.cos(a) * 0.08, z: z + Math.sin(a) * 0.08, y: 1.95, lados: 9 }); }
        for (const [x, z, s] of [[2.4, -6.6, 0.9], [6, -6.4, 0.8]]) moita(o, x, z, s, '#7fac74', '#466f64');
      },
      ambiente(cena, est) { this.vivo = mar(cena, this, 'rgba(72,134,146,1)', 'rgba(226,160,146,0.9)', 62, '#fff0dc', 0.45); const il = r => o => { o.torno([[0, 0.5], [r, 0.2], [r + 0.6, -0.8]], '#8fac80', { base: '#8a7a90', lados: 24 }); for (let j = 0; j < 5; j++) o.torno([[0, 0], [0.7, 0.6], [0.6, 2.4], [0, 4.4]], '#5f8a70', { x: (j - 2) * r * 0.36, z: Math.sin(j * 2), y: 0.2, base: '#4a6a70', lados: 9 }); }; return longe(cena, est, [[-17, -22, il(7)], [12, -28, il(9)], [30, -8, il(6)], [-29, -4, il(6)], [-10, -46, o => o.bola(4.4, '#fff2c0', { y: 8, luz: true, base: '#ffc888', lados: 40 })], ...nuvens([[16, -42, 15, 1.7]], '#ffd8c0', '#dc9ca4')]); } },
  ];
  for (const m of M) if (m.mar) { m.agua = []; for (let i = -2; i <= 5; i++) for (let k = -2; k <= 5; k++) if (m.mar(i, k)) m.agua.push([i, k]); }

  // troca a paisagem do estilo base pela do mapa
  Pecas.MAPAS = M; Pecas.CENARIO = Object.assign(Pecas.CENARIO || {}, { recorte, costa, aurora }); // para cenario.js
  // dois quadrados secos e livres na margem, perto do morador, para o marceneiro e o cachorro começarem fora da água
  const margem = m => { if (!m.mar) return null; const q = v => Math.floor(v / 2), cheio = new Set([...m.lista, m.morador].map(([x, z]) => q(x) + ',' + q(z))), c = []; for (const [i, k] of [...[4, 3, 2, 1, 0, -1, -2, -3].map(k => [-3, k]), ...[-2, -1, 0, 1, 2, 3].map(i => [i, -3])]) if (!m.mar(i, k) && !cheio.has(i + ',' + k)) c.push([i * 2 + 1, k * 2 + 1]); return c.slice(0, 2); };
  // para mapas-lugares.js e outros arquivos de paisagem
  Pecas.CENARIO = { cerejeira, costa, aurora, CX, CZ, RAIO, NIVEL, ilha, pedra, afasta, moita, copa, pinheiro, palmeira, longe, colina, pico, caindo, recorte, terreno, mar, agua, anel, faixa, nuvem, nuvens, lua, estrelas, junco, cipreste, colunas, cristal, barco, bosque, nevoa, DENTRO };
  const foraDaArea = m => { const o = []; if (m.mar) for (let i = -6; i < 10; i++) for (let k = -6; k < 10; k++) if ((i < -2 || i > 5 || k < -2 || k > 5) && m.mar(i, k)) o.push([i * 2 + 1, k * 2 + 1]); return o; }; // ninguém passeia na água
  Pecas.comMapa = function (est, m) {
    let fundo = [], perto = []; const cheios = [], W = window.Cenario && Cenario.mundo(m);
    return { ...est, longe: W ? 330 : 0, olhar: W ? W.olhar || [0.62, 0.245, 1] : est.olhar, temPoste: false, sol: { ...est.sol, cor: m.sol[0], forca: m.sol[1], de: m.sol[2] || est.sol.de },
      corBrilho: m.dia ? '#7a4a1c' : est.corBrilho, // o brilho soma luz: de dia, forte, lavaria a parede
      obstaculos: [], cheios, agua: m.agua, mar: m.mar, inicio: m.inicio || margem(m), relevo: m.relevo, nivelBase: m.nivelBase, alturaCentro: m.alturaCentro, fixos: [...m.lista, m.morador, ...foraDaArea(m)],
      ambiente(cena) { cena.add(new T.HemisphereLight(...m.hemi)); if (!W) fundo = m.ambiente(cena, est) || []; },
      cenario(o) {
        molhado = m.mar ? (x, z) => m.mar(Math.floor(x / 2), Math.floor(z / 2)) : () => false; const piso = (x, z) => m.nivel ? m.nivel(Math.floor(x / 2), Math.floor(z / 2)) * Pecas.H : 0;
        roda = m.area || { i0: -2, i1: 5, k0: -2, k1: 5 }; if (W) Cenario.coletar(true); m.cenario(o); if (W) { perto = Cenario.coletar(false); for (const p of perto) p[5] = p[5] ?? piso(p[1], p[2]); }
        if (W) perto.gasto = o.partes.reduce((n, g) => n + (g.attributes ? g.attributes.position.count / 3 : 0), 0);
        cheios.length = 0; cheios.push(...m.cheios || []); for (const [t, x, z] of perto) if (!/^(capim|flor|junco|tufo|moita|pedra|petalas)/.test(t)) cheios.push([x, z]); // árvore fora da lista: o marceneiro e o cachorro desviam (motor.js)
        o.dentro({ y: piso(...m.morador) }, () => Pecas.boneco(o, m.morador[0], m.morador[1], 1.2));
      },
      animar(cena) {
        if (W) return Cenario.montar(cena, m, est, perto);
        const base = m.dia ? borboletas(cena) : est.animar(cena), v = new T.Vector2();
        return (t, cam) => { base(t); if (m.vivo) m.vivo(t); v.set(cam.position.x - CX, cam.position.z - CZ).normalize(); for (const g of fundo) g.visible = g.userData.lado.dot(v) < 0.25; };
      } };
  };
})();
