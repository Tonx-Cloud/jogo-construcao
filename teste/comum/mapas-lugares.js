// Paisagens da série "casa em cada lugar". Carregar depois de mapas.js (usa Pecas.CENARIO). Mapa com `nivel(i, k)` tem relevo: o chão da célula fica n andares acima.
(function () {
  const T = THREE, { Obra, H } = Pecas, C = Pecas.CENARIO, { CX, CZ, RAIO, NIVEL, pedra, moita, copa, pinheiro, palmeira, recorte, cipreste, DENTRO } = C;
  // com mundo em volta (cenario.js), o fundo desenhado aqui se cala: ficam só as peças próprias do lugar, listadas em mundo.fica
  let W = null; const parado = () => {}, coletando = () => !!window.Cenario && Cenario.coletando;
  const nuvens = (...a) => W ? [] : C.nuvens(...a), caindo = (...a) => W ? parado : C.caindo(...a);
  const longe = (cena, est, l) => { if (!W) return C.longe(cena, est, l); const f = l.map((q, j) => [q, (W.fica || {})[j]]).filter(q => q[1] !== undefined); return C.longe(cena, est, f.map(q => q[0])).map((g, j) => { g.position.y += W.altura(f[j][0][0], f[j][0][1]) + f[j][1]; return g; }); };
  function proprio(m, mundo, cena, est, altura) { const mar = C.mar, estrelas = C.estrelas; C.estrelas = parado; W = { ...mundo, altura }; C.mar = () => parado; let gs; try { gs = m.ambiente(cena, est) || []; } finally { W = null; C.mar = mar; C.estrelas = estrelas; } const v = new T.Vector2(); return (t, cam) => { m.vivo(t); v.set(cam.position.x - CX, cam.position.z - CZ).normalize(); for (const g of gs) g.visible = g.userData.lado.dot(v) < 0.25; }; }

  // ---------- terreno em degraus ----------
  const naBeira = (x, z) => Math.hypot(x - CX, z - CZ) > RAIO - 0.32;
  function degraus(o, m, topo, rocha, fundo, borda, pedras = true) {
    const geo = a => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; }, cimas = {}, lado = [];
    for (let i = -6; i < 10; i++) for (let k = -6; k < 10; k++) {
      const p = recorte(i, k), n = m.nivel(i, k); if (p.length < 3) continue; const q = cimas[n] = cimas[n] || [];
      for (let j = 1; j < p.length - 1; j++) for (const v of [p[0], p[j + 1], p[j]]) q.push(v[0], n * H, v[1]);
      p.forEach((a, j) => {
        const b = p[(j + 1) % p.length], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w < 0.02) return;
        const fora = naBeira(x, z) && !(Math.abs(a[0] - b[0]) < 1e-4 || Math.abs(a[1] - b[1]) < 1e-4), nx = fora ? (x - CX) / RAIO : Math.abs(a[0] - b[0]) < 1e-4 ? Math.sign(x - i * 2 - 1) : 0, nz = fora ? (z - CZ) / RAIO : nx ? 0 : Math.sign(z - k * 2 - 1);
        if (fora && coletando()) return; const n2 = fora ? (m.fundo ?? 0) : m.nivel(i + nx, k + nz); if (n2 >= n) return;
        const y0 = n2 * H - 0.05, y1 = n * H, r = [[a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]], [a[0], y0, a[1]]], vira = (b[1] - a[1]) * nx - (b[0] - a[0]) * nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for (const v of vira) lado.push(...r[v]);
        const ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
        o.bloco(w + 0.12, 0.2, 0.28, borda, { x, z, y: y1 - 0.06, ry, r: 0.08, seg: 1 });
        if (pedras && !fora) for (let f = 0; f < (n - n2) * 3; f++) for (let c = 0; c < 2; c++) { const u = (c + 0.5) / 2 - 0.5 + (f % 2 ? 0.08 : -0.06); o.bloco(w * (0.46 - (i + k + f + c & 1) * 0.06), 0.6, 0.14, m.muro[(i * 3 + k * 5 + f + c * 2 + 60) % m.muro.length], { x: x + (b[0] - a[0]) * u + nx * 0.03, z: z + (b[1] - a[1]) * u + nz * 0.03, y: n2 * H + 0.36 + f * 0.69, ry, r: 0.07, seg: 1 }); }
      });
    }
    for (const n in cimas) o.por(geo(cimas[n]), Array.isArray(topo) ? topo[n] : topo);
    o.por(geo(lado), rocha, { base: fundo });
    if (!coletando()) o.torno([[0, -5], [RAIO * 0.25, -4.6], [RAIO * 0.55, -3.2], [RAIO * 0.82, -1.7], [RAIO - 0.2, -0.7], [RAIO, -0.3], [RAIO - 0.2, 0]], rocha, { x: CX, z: CZ, y: (m.fundo ?? 0) * H, lados: 56, base: fundo });
  }

  // ---------- horizonte ----------
  // montanha com arestas: cone com o raio ondulado, neve na parte alta
  const montanha = (r, h, cor, base, neve, s = 0) => o => {
    const L = 20, A = 9, casca = (a0, a1, inc) => { const v = [], p = (j, q) => { const t = a0 + (a1 - a0) * q / A, a = j / L * Math.PI * 2, f = 1 + 0.2 * Math.sin(a * 3 + s) + 0.12 * Math.sin(a * 7 + s * 2 + t * 5) + (j % 2 ? 0.07 : -0.07), d = r * Math.pow(1 - t, 0.82) * f * (t < 1 ? 1 : 0) + inc * (t < 1 ? 1 : 0); return [Math.cos(a) * d, h * t + inc + Math.sin(a * 5 + s + t * 9) * h * 0.02 * (1 - t), Math.sin(a) * d]; };
      for (let q = 0; q < A; q++) for (let j = 0; j < L; j++) { const a = p(j, q), b = p((j + 1) % L, q), c = p((j + 1) % L, q + 1), d = p(j, q + 1); v.push(...a, ...d, ...c, ...a, ...c, ...b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
    o.por(casca(-0.12, 1, 0), cor, { base }); if (neve) o.por(casca(neve, 1, 0.16), '#ffffff', { base: '#b9cdf0' });
  };
  // pé aberto, para o morro nascer do chão em vez de parecer pousado nele
  const colina = (r, h, cor, base) => o => W || o.torno([[0, h], [r * 0.28, h * 0.94], [r * 0.56, h * 0.68], [r * 0.84, h * 0.26], [r * 1.08, h * 0.03], [r * 1.4, -1.7], [0, -1.7]], cor, { base, lados: 28 });
  function planicie(cena, dentro, fora, raio, y = -1.6) { if (W) return; // anel: o meio fica aberto para não aparecer por dentro de buraco no terreno
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, fora.replace(/[\d.]+\)$/, '0)')); g.addColorStop(0.36, fora); g.addColorStop(0.75, dentro); g.addColorStop(1, dentro); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const q = new T.RingGeometry(y < -8 ? 0.01 : 12.4, raio, 64, 1), u = q.attributes.uv, p = q.attributes.position; for (let n = 0; n < u.count; n++) u.setXY(n, 0.5, Math.hypot(p.getX(n), p.getY(n)) < 13 ? 0 : 1);
    const m = new T.Mesh(q.rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(CX, y, CZ); m.renderOrder = -2; cena.add(m);
  }
  function fita(cena, pts, larg, y, cor, op = 1) { if (W) return; // rio visto de longe
    const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(CX + x, y, CZ + z))), n = 40, v = [], w = p => typeof larg === 'function' ? larg(p) : larg;
    for (let j = 0; j < n; j++) { const q = [j / n, (j + 1) / n].map(u => { const p = c.getPoint(u), t = c.getTangent(u); return [p.x - t.z * w(u) / 2, y, p.z + t.x * w(u) / 2, p.x + t.z * w(u) / 2, y, p.z - t.x * w(u) / 2]; }); v.push(...q[0].slice(0, 3), ...q[1].slice(0, 3), ...q[1].slice(3), ...q[0].slice(0, 3), ...q[1].slice(3), ...q[0].slice(3)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false })); m.renderOrder = -1; cena.add(m); return m;
  }
  // queda d'água: tiras claras que descem
  function cascata(cena, x, z, larg, alto, y0, giro = 0, prof = 0) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const q = c.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#a9dcf0'; q.fillRect(0, 0, 64, 128);
    for (let j = 0; j < 46; j++) { q.fillStyle = `rgba(255,255,255,${0.35 + (j % 4) * 0.15})`; q.fillRect((j * 37) % 64, (j * 53) % 128, 2 + j % 3, 26 + (j * 7) % 40); q.fillRect((j * 37) % 64, (j * 53) % 128 - 128, 2 + j % 3, 26 + (j * 7) % 40); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(larg / 3, alto / 6);
    const g = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(larg, alto), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide })); m.position.y = y0 + alto / 2; g.add(m);
    const esp = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false }), 9), M = new T.Matrix4(); esp.frustumCulled = false; g.add(esp);
    g.position.set(x, 0, z); g.rotation.y = giro; if (!W || W.queda) cena.add(g); g.userData.lado = new T.Vector2(x - CX, z - CZ).normalize();
    g.userData.vivo = s => { t.offset.y = s * 0.55; for (let j = 0; j < 9; j++) { const f = (s * 0.5 + j / 9) % 1, e = (0.3 + f * 0.7) * Math.min(1.6, larg * 0.28) * Math.sin(f * Math.PI); esp.setMatrixAt(j, M.makeScale(e, e * 0.7, e).setPosition((j * 0.618 % 1 - 0.5) * larg, y0 + f * 1.1, prof + 0.3 + f * 0.5)); } esp.instanceMatrix.needsUpdate = true; };
    return g;
  }
  function passaros(cena, n, alto, cor = '#ffffff', raio = 17) { if (W) return parado;
    const asa = new T.BufferGeometry(); asa.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.16, 0.42, 0.05, -0.12, 0, 0, 0.2, 0.42, 0.05, -0.12, 0.86, -0.02, 0.1, 0, 0, 0.2], 3));
    const m = new T.MeshBasicMaterial({ color: cor, side: T.DoubleSide }), bs = Array.from({ length: n }, () => { const g = new T.Group(), a = new T.Mesh(asa, m), b = new T.Mesh(asa, m); b.scale.x = -1; g.add(a, b); cena.add(g); return g; });
    return t => bs.forEach((g, j) => { const a = j * 0.5 + t * 0.09, r = raio + j % 4 * 2, w = Math.sin(t * 5 + j) * 0.5; g.position.set(CX + Math.cos(a) * r, alto + j % 3 * 1.1 + Math.sin(t * 0.6 + j) * 0.5, CZ + Math.sin(a) * r * 0.8); g.rotation.y = -a; g.children[0].rotation.z = w; g.children[1].rotation.z = -w; });
  }
  // miudezas na sobra do terreno, já na altura do chão de cada lugar
  function sobra(m, passo, fn, folga = 0.8) {
    let j = 0; for (let x = -9.4; x < 18; x += passo) for (let z = -9.4; z < 18; z += passo) {
      const a = x + Math.sin(j * 7.3) * passo * 0.3, b = z + Math.cos(j * 5.1) * passo * 0.3; j++;
      if (DENTRO(a, b, folga) || Math.hypot(a - CX, b - CZ) > 13.2 || (m.mar && m.mar(Math.floor(a / 2), Math.floor(b / 2))) || [...m.lista, m.morador].some(q => Math.hypot(q[0] - a, q[1] - b) < 1.1)) continue;
      const i = Math.floor(a / 2), k = Math.floor(b / 2), fx = a - i * 2, fz = b - k * 2; if (m.nivel && [[fx < 0.4, -1, 0], [fx > 1.6, 1, 0], [fz < 0.4, 0, -1], [fz > 1.6, 0, 1]].some(([c, u, v]) => c && m.nivel(i + u, k + v) !== m.nivel(i, k))) continue;
      fn(a, b, j, m.nivel ? m.nivel(i, k) * H : 0);
    }
  }
  const capim = (o, x, z, j, y, cor, base) => { for (let q = 0; q < 3; q++) o.torno([[0.04, 0], [0.05, 0.25], [0, 0.55]], cor, { x: x + q * 0.13, z: z + (q % 2) * 0.1, y, rz: (1 - q) * 0.3, base, lados: 5 }); };
  const flor = (o, x, z, y, cor) => o.cil(0.02, 0.02, 0.22, '#5a9a6a', { x, z, y: y + 0.11, lados: 5 }).bola(0.1, cor, { x, z, y: y + 0.26, sy: 0.7, lados: 7 });
  const em = (o, y, fn) => o.dentro({ y }, fn);

  // água de lagoa também fora da área de construir, recortada pela beira do terreno
  function aguaTudo(cena, m, cor) { if (W) return;
    const v = []; for (let i = -6; i < 10; i++) for (let k = -6; k < 10; k++) if (m.mar(i, k)) { const p = recorte(i, k); for (let n = 1; n < p.length - 1; n++) for (const q of [p[0], p[n + 1], p[n]]) v.push(q[0], NIVEL - 0.005, q[1]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); cena.add(new T.Mesh(g, new T.MeshBasicMaterial({ color: cor })));
  }
  // rochedo embaixo do terreno, para o lugar ser alto de verdade
  const paredao = (o, fundo, alto, cor, base, y = 0, fino = 0) => { if (coletando()) return; for (const [g, k] of [[0, 1], [0.35, 0.985]]) o.torno([[RAIO * (1.12 - fino), -alto], [RAIO * (1.0 - fino), -alto * 0.72], [RAIO * (1.04 - fino * 0.6), -alto * 0.45], [RAIO * 0.99, -alto * 0.2], [RAIO - 0.1, -0.5], [RAIO - 0.24, -0.1]].map(p => [p[0] * k, p[1]]), cor, { x: CX, z: CZ, y, base, lados: 17, ry: g, vinco: 0.4 }); };
  // vapor, bruma: bolinhas macias que sobem e somem
  function vapor(cena, pontos, tam, cor, alto, op = 0.5) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true }), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const n = pontos.length * 5, p = new Float32Array(n * 3), a = new Float32Array(n * 4), q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(p, 3)); q.setAttribute('color', new T.BufferAttribute(a, 4));
    const m = new T.Points(q, new T.PointsMaterial({ map: new T.CanvasTexture(c), size: tam, transparent: true, depthWrite: false, vertexColors: true, opacity: op })); m.frustumCulled = false; cena.add(m); const k = new T.Color(cor);
    return t => { for (let i = 0; i < n; i++) { const [px, py, pz] = pontos[Math.floor(i / 5)], f = (t * 0.13 + i * 0.618) % 1; p.set([px + Math.sin(i * 7.1 + t * 0.3) * (0.4 + f), py + f * alto, pz + Math.cos(i * 5.3 + t * 0.2) * 0.6], i * 3); a.set([k.r, k.g, k.b, Math.sin(f * Math.PI) * 0.8], i * 4); } q.attributes.position.needsUpdate = q.attributes.color.needsUpdate = true; };
  }
  const cogumelo = (o, x, z, s, y = 0) => { o.torno([[0, 0], [0.16, 0], [0.11, 0.3], [0.13, 0.5]].map(p => p.map(v => v * s)), '#fff2dc', { x, z, y, base: '#d8bfa8', lados: 10 }).torno([[0.05, 0.42], [0.42, 0.42], [0.4, 0.56], [0.24, 0.76], [0, 0.84]].map(p => p.map(v => v * s)), '#e8574c', { x, z, y, base: '#b83c50', lados: 14 }); for (let j = 0; j < 5; j++) o.bola(0.055 * s, '#fff6e6', { x: x + Math.cos(j * 1.3) * 0.29 * s, z: z + Math.sin(j * 1.3) * 0.29 * s, y: y + 0.68 * s, lados: 6 }); };

  const M = [
    { id: 'desfiladeiro', nome: 'Entre duas montanhas', dia: true, lagoa: !window.Cenario, mar: (i, k) => (i === 1 || i === 2), ceu: '#3a78bf 0%,#8fc3e6 42%,#dcebea 70%,#ffe6c4 100%', hemi: ['#d4e6ff', '#9cc08a', 1.55], sol: ['#ffe9c6', 2.5, [13, 13, 9]], morador: [-5.3, 6.4],
      lista: [[-6.6, -2.4, 1.4], [-5.2, -5.6, 1.2], [-1.6, -7.4, 1.35], [9.4, -7, 1.3], [12.6, -4.6, 1.15], [15.2, -0.6, 1.35]],
      cenario(o) {
        C.terreno(o, this, '#86b968', '#8d8794', '#4d4a72', '#a9b58c');
        for (const [x, z, s] of this.lista) pinheiro(o, x, z, s);
        for (const [x, z, s] of [[1.2, -6.4, 0.9], [6.9, -6.2, 1.1], [1.1, 13.6, 1], [7, 13.2, 1.2], [6.8, 15.2, 0.8], [-7.4, 9.6, 1.1], [15.4, 8.2, 0.9]]) pedra(o, x, z, s, '#b5b2bd', '#6a6883');
        o.dentro({ y: -0.26 }, () => { for (let j = 0; j < 7; j++) pedra(o, 2.9 + (j * 37 % 23) / 10, -8 + j * 0.55 + (j > 3 ? 18.6 : 0), 0.35 + (j % 3) * 0.15, '#a8a9b8', '#5f6684'); }); // no leito do rio
        sobra(this, 1.7, (x, z, j, y) => j % 3 ? flor(o, x, z, y, ['#ffffff', '#ffd45c', '#b79be8', '#ff9db0'][j % 4]) : capim(o, x, z, j, y, '#a5cf7c', '#5f9a5f'));
      },
      ambiente(cena, est) {
        const a = C.mar(cena, this, 'rgba(92,178,206,1)', 'rgba(92,178,206,1)', 60), p = passaros(cena, 5, 10), q = cascata(cena, -9.4, -18.6, 2.6, 13, -1.4, 0.5); aguaTudo(cena, this, '#5cb2ce'); fita(cena, [[0, 13.6], [1, 20], [6, 30], [4, 50]], 4.4, -1.55, '#8ccbe0');
        planicie(cena, 'rgba(120,170,112,1)', 'rgba(150,192,170,0.95)', 78);
        fita(cena, [[-9, -16], [-13, -24], [-17, -34], [-27, -48]].map(([x, z]) => [x - 1, z]), u => 2.6 + u * 2, -1.5, '#a8dcec');
        this.vivo = t => { a(t); p(t); q.userData.vivo(t); };
        return [q, ...longe(cena, est, [[-24.5, -9, montanha(12.5, 21, '#8f94ad', '#5f8f74', 0.56, 1)], [1.5, -26, montanha(13, 23, '#8a90ac', '#5a8a72', 0.55, 4)], [26, -18, montanha(12, 15, '#97a0bb', '#659a7c', 0.6, 2)], [-26, 14, montanha(12, 14, '#97a0bb', '#659a7c', 0.6, 5)],
          [-34, -34, montanha(13, 13, '#a9bbd8', '#8fb8b0', 0.5, 3)], [-22, -46, montanha(14, 15, '#b8c9e2', '#a5c4c4', 0.45, 6)],
          [-14.5, -13.5, o => { for (let j = 0; j < 9; j++) pinheiro(o, -4 + (j * 41 % 60) / 9, -3 + (j * 23 % 50) / 9, 1 + (j % 3) * 0.3); }], [-4.4, -19, o => { for (let j = 0; j < 7; j++) pinheiro(o, 0.4 + (j * 41 % 60) / 10, -2 + (j * 23 % 50) / 10, 1.1 + (j % 3) * 0.3); }],
          ...nuvens([[-14, -32, 11, 1.1], [-30, -22, 16, 1.3], [14, -40, 19, 1.5]])])];
      } },

    { id: 'lagoaclara', nome: 'No meio da água', dia: true, mar: (i, k) => !(i >= -4 && i <= -3 && k >= 4 && k <= 6), ceu: '#1f74c6 0%,#5cbce6 44%,#c4eeee 74%,#fff2d8 100%', hemi: ['#d2f0ff', '#8fd0c4', 1.6], sol: ['#fff0cf', 2.5, [12, 14, 8]], morador: [-6.9, 9.2], inicio: [[-4.9, 9.4], [-5, 11.4]],
      lista: [[-7.2, 11.6, 0.95]],
      cenario(o) {
        C.terreno(o, this, '#ffe9bd', '#efc793', '#c7986f', '#fff3d6');
        palmeira(o, -7.2, 11.6, 0.95, 2.4); palmeira(o, -7.4, 10.7, 0.7, 4);
        for (const [x, z, s] of [[-7.4, 8.3, 0.5], [-4.6, 13.2, 0.5]]) pedra(o, x, z, s, '#cfc3b6', '#8d8496');
        o.bola(0.16, '#ff9d86', { x: -6, z: 13, y: 0.08, sy: 0.4, lados: 5 }).torno([[0.02, 0], [0.13, 0.1], [0.05, 0.26], [0, 0.3]], '#ffe3d0', { x: -4.6, z: 12.3, y: 0.02, rx: 1.2, base: '#f0a58e', lados: 10 });
        // estacas com corda marcando o canal, em primeiro plano
        for (const [x, z] of [[14.6, 9.6], [15.8, 7], [13, 13.4]]) o.cil(0.1, 0.12, 1.5, '#a07a5c', { x, z, y: 0.2, lados: 9, base: '#6a4a48' }).cil(0.13, 0.13, 0.16, '#ff8a6c', { x, z, y: 0.82, lados: 10 });
      },
      ambiente(cena, est) {
        const a = C.mar(cena, this, 'rgba(52,186,192,1)', 'rgba(58,146,200,0.92)', 82), p = passaros(cena, 6, 8), mt = c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.32, depthWrite: false });
        const mancha = (cor, l) => { const gs = l.map(([x, z, r, e], j) => { const g = new T.CircleGeometry(r, 22), q = g.attributes.position; for (let n = 1; n < q.count; n++) { const w = Math.atan2(q.getY(n), q.getX(n)), f = 1 + 0.16 * Math.sin(w * 3 + j) + 0.1 * Math.sin(w * 5 + j * 2); q.setXY(n, q.getX(n) * f, q.getY(n) * f * e); } g.rotateX(-Math.PI / 2); g.translate(x, NIVEL + 0.008, z); return g; }), m = new T.Mesh(T.mergeGeometries(gs), mt(cor)); m.renderOrder = -1; cena.add(m); };
        mancha('#b9f3dc', [[-6, 9, 5.4, 0.9], [11, -6, 5, 0.5], [-11, -10, 7, 0.4], [18, 6, 4, 0.6], [2, 16, 4, 0.4]]); // areia rasa
        mancha('#0f6f92', [[15, 2, 2.4, 0.6], [-9, 0, 2.2, 0.7], [7, -10, 3, 0.4], [4, 19, 2.6, 0.5], [-16, 6, 3, 0.5], [21, -4, 4, 0.4]]); // coral no fundo
        const ilhota = (r, ps) => o => { o.torno([[0, 0.35], [r * 0.5, 0.28], [r * 0.85, 0], [r, -0.35], [0, -0.4]], '#ffe9bd', { base: '#e9c08c', lados: 26 }); for (const [x, z, s, g] of ps) palmeira(o, x, z, s, g, true); moita(o, r * 0.2, -0.4, 0.9, '#7cc47a', '#3f8f74'); };
        const morro = (r, h, s) => o => { o.torno([[0, h], [r * 0.35, h * 0.96], [r * 0.62, h * 0.8], [r * 0.8, h * 0.4], [r * 0.86, h * 0.08], [r * 0.72, -0.1], [0, -0.3]], '#5fae7c', { base: '#6f8f98', lados: 13, vinco: 0.4 }); for (let j = 0; j < 9; j++) { const w = j * 2.4 + s; o.bola(r * 0.27, j % 2 ? '#74c284' : '#57a676', { x: Math.cos(w) * r * 0.5, z: Math.sin(w) * r * 0.5, y: h * (0.78 + (j % 3) * 0.07), base: '#3a8272', sy: 0.7, lados: 10 }); } };
        // golfinho pulando de vez em quando
        const o = new Obra(est); o.torno([[0, -0.95], [0.13, -0.7], [0.27, -0.1], [0.25, 0.35], [0.1, 0.72], [0.06, 0.95], [0, 1]], '#7f9fc4', { base: '#6c8ab4', lados: 14 }).chapa([[0, 0], [0.34, -0.12], [0, 0.32]], 0.06, '#6c8ab4', { x: 0.2, y: 0, bisel: 0.02 }).bloco(0.08, 0.2, 0.62, '#6c8ab4', { y: -0.98, r: 0.04 }); const peixe = longeSo(cena, o);
        this.vivo = t => { a(t); p(t); const f = (t % 7) / 1.5, v = f < 1; peixe.visible = v; if (v) { const lado = Math.floor(t / 7) % 2, x0 = lado ? 13 : -9, z0 = lado ? -4 : -6; peixe.position.set(x0 + f * 4, NIVEL - 0.6 + Math.sin(f * Math.PI) * 2.3, z0); peixe.rotation.z = -0.35 - f * 2.4; } };
        return longe(cena, est, [[-13, -15, ilhota(3.4, [[-1, 0, 1.1, 1], [0.7, 0.3, 1.35, 3.6], [1.6, -0.6, 0.9, 5]])], [17, -15, ilhota(2.8, [[0, 0, 1.2, 2], [-0.9, 0.5, 0.9, 5]])], [-27, 3, ilhota(3, [[0, 0, 1.2, 0.6], [1, 0.4, 1, 3]])],
          [-16, -38, morro(5.6, 12, 0)], [-27, -31, morro(4.4, 8, 1)], [-6, -42, morro(4, 8.5, 2)], [22, -36, morro(6, 11, 3)], [32, -26, morro(4, 7, 4)], [-38, -14, morro(5, 9, 5)], [9, -27, C.barco('#ff8f6a', '#fff3dc')], ...nuvens([[-30, -44, 17, 1.7], [4, -50, 20, 2.1], [34, -40, 16, 1.5]])]);
      } },

    { id: 'socalcos', nome: 'Encosta em degraus', dia: true, ceu: '#3b6fb6 0%,#8fb8dc 40%,#f1dcc0 72%,#ffc890 100%', hemi: ['#dce2ff', '#b8b070', 1.5], sol: ['#ffdca8', 2.7, [13, 11, 10]], morador: [-5.4, 9.3], muro: ['#c9ab8c', '#b99578', '#d8bd9c', '#a98a78', '#c4a184'],
      nivel: (i, k) => { const q = k + (i <= -5 ? 1 : i >= 8 ? -1 : 0); return q >= 2 ? 0 : q >= 0 ? 1 : q >= -2 ? 2 : 3; },
      lista: [[-7, -3.2, 1], [14.2, -3, 1]],
      cenario(o) {
        degraus(o, this, ['#a3bd62', '#96b45c', '#8aac5a', '#7fa257'], '#a88468', '#6a4a5e', '#c3c77c');
        em(o, H * 2, () => { cipreste(o, -7, -3.2, 1.05); cipreste(o, 13.6, -3.4, 1.1); }); em(o, H * 3, () => { for (const [x, s] of [[-2.6, 1], [10.4, 1.1]]) copa(o, x, -7.4, s * 0.8, ['#a8b878', '#94a86c', '#b6c48a'], '#5f7a58'); });
        em(o, H, () => { cipreste(o, 14.8, 0.4, 0.95); cipreste(o, 15.6, 1.8, 0.8); });
        // parreira em carreiras, seguindo a curva de cada degrau
        const parreira = (x, z, y, j) => { o.cil(0.035, 0.04, 0.72, '#8a6648', { x, z, y: y + 0.36, lados: 6 }).bola(0.33, ['#7fae4c', '#95bd55', '#6fa04a'][j % 3], { x, z, y: y + 0.66, sy: 0.72, sx: 1.25, base: '#4f8048', lados: 9 }); if (j % 2) o.bola(0.09, '#7c4a8c', { x: x + 0.12, z: z + 0.27, y: y + 0.5, sy: 1.5, base: '#4c2c68', lados: 7 }); };
        let j = 0; for (let k = -6; k < 9; k++) for (const [i0, i1] of [[-6, -4], [7, 9]]) for (let i = i0; i <= i1; i++) for (const d of [0.5, 1.5]) { const x = i * 2 + d, z = k * 2 + 0.95; if (Math.hypot(x - CX, z - CZ) > 13.1 || k > 6 || Math.hypot(x - this.morador[0], z - this.morador[1]) < 2.4 || (k >= 3 && k <= 5 && i > -5 && i < 7) || [[-7, -3.2], [13.6, -3.4], [14.8, 0.4], [15.6, 1.8]].some(q => Math.hypot(q[0] - x, q[1] - z) < 0.8)) continue; parreira(x, z, this.nivel(i, k) * H, j++); }
        for (let i = -1; i < 6; i++) for (const d of [0.5, 1.5]) parreira(i * 2 + d, -5.05, 3 * H, j++);
        for (const [x, z, s] of [[-2.6, 14.6, 0.7], [10.8, 14.2, 0.9]]) pedra(o, x, z, s, '#d8c0a4', '#8a6c70');
        for (let q = 0; q < 14; q++) { const x = -3 + q * 1.05, z = 14 + Math.sin(q * 2.1) * 0.8; if (q !== 13) flor(o, x, z, 0, ['#ff8f7a', '#ffe08a', '#ffffff', '#d58ae0'][q % 4]); }
        for (const [x, z] of [[-6.4, 11.6], [-5.5, 12]]) o.cil(0.34, 0.28, 0.5, '#c98a5c', { x, z, y: 0.25, base: '#8a5844', lados: 14 }).bola(0.3, '#7c4a8c', { x, z, y: 0.5, sy: 0.5, base: '#4c2c68', lados: 10 }); // cestos de uva da colheita
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(150,176,98,1)', 'rgba(214,190,140,0.95)', 82, -2.2);
        fita(cena, [[-46, 26], [-30, 10], [-34, -8], [-22, -26], [-34, -48]], u => 5.5 - u * 2, -2.1, '#9cc6dc'); this.vivo = passaros(cena, 6, 11);
        // morro riscado em degraus, como os do Douro
        const morro = (r, h, a, b) => o => { const p = [], n = 8; for (let j = 0; j < n; j++) { const q = r * (1 - Math.pow(j / n, 1.5) * 0.85); p.push([q, -2.4 + j * h / n], [q * 0.985, -2.4 + (j + 0.75) * h / n]); } p.push([0, h - 2]); o.torno(p, a, { base: b, lados: 30, vinco: 0.5 }); for (let j = 0; j < 7; j++) { const w = j * 0.9 + r, l = 2 + j % 4, q = r * (1 - Math.pow(l / n, 1.5) * 0.85) * 0.98; o.torno([[0, 0], [0.42, 0.35], [0.5, 1.1], [0.34, 2.4], [0, 3.7]], '#5f8a58', { x: Math.cos(w) * q, z: Math.sin(w) * q, y: -2.4 + l * h / n, base: '#3f6a58', lados: 8 }); } };
        const quinta = o => { o.bloco(3.4, 1.8, 2.2, '#fff2dc', { y: 0.5, r: 0.1 }).chapa([[-1.4, 0], [1.4, 0], [0, 1.1]], 3.8, '#d9744e', { y: 1.4, ry: Math.PI / 2 }).bloco(1.2, 3, 1.2, '#fff2dc', { x: 2, y: 1.1, r: 0.1 }).torno([[0, 1], [1, 0]], '#d9744e', { x: 2, y: 2.6, lados: 4, ry: Math.PI / 4 }); };
        return longe(cena, est, [[-21, -23, morro(11, 9, '#a9ba62', '#7f9a5a')], [2, -33, morro(15, 13, '#9db264', '#7a985c')], [26, -22, morro(12, 10, '#b3bd6c', '#829a5e')], [-42, -30, morro(16, 14, '#b9b88c', '#9aa884')], [-38, 4, morro(11, 9, '#b9bd74', '#8fa468')], [-23, -13.5, o => o.dentro({ y: 1.2 }, () => quinta(o))], ...nuvens([[-24, -46, 17, 1.7], [20, -48, 20, 1.8]], '#fff4e6', '#f0cdb4')]);
      } },

    { id: 'patioescavado', nome: 'Debaixo da terra', nivelBase: 1, fundo: 1, alturaCentro: -1.1, ceu: '#3a4a9a 0%,#a26a9c 36%,#f49a78 68%,#ffd79c 100%', hemi: ['#e0c8f4', '#d8a070', 1.6], sol: ['#ffcf9a', 2.6, [10, 14, 9]], morador: [-5.6, 8.4], muro: ['#e0a878'],
      nivel: (i, k) => i >= -1 && i <= 4 && k >= -1 && k <= 4 ? 0 : 1, inicio: [[1, 13.4], [3, 13.6]],
      lista: [[-6.8, -3.6, 1.2], [13.4, -4.4, 1.05]],
      cenario(o) {
        degraus(o, this, ['#dfa878', '#ecc183'], '#cf8d64', '#7a4660', '#f4d29a', false);
        // camadas de terra na parede do buraco
        for (const [y, cor] of [[0.35, '#c27e5c'], [0.95, '#e8b888'], [1.5, '#d59a70']]) for (const [x, z, w, g] of [[4, -1.97, 12, 0], [-1.97, 4, 12, 1], [9.97, 4, 12, 1], [4, 9.97, 12, 0]]) o.bloco(g ? 0.05 : w, 0.13, g ? w : 0.05, cor, { x, y, z, r: 0.02, seg: 1 });
        const acacia = (x, z, s) => { o.cil(0.12 * s, 0.2 * s, 2.3 * s, '#8a5a4c', { x, z, y: 1.15 * s, lados: 9, base: '#5f3a48', rz: 0.08 }); for (const [a, b, y, r] of [[0, 0, 2.5, 1.5], [0.9, 0.3, 2.2, 0.9], [-0.9, -0.2, 2.25, 0.95]]) o.bola(r * s, '#a6b468', { x: x + a * s, z: z + b * s, y: y * s, sy: 0.32, base: '#6a8058', lados: 15 }); };
        em(o, H, () => {
          for (const q of this.lista) acacia(...q);
          for (const [x, z, s] of [[-7.6, 3.2, 0.8], [15.6, 6.2, 0.9], [11.8, 13.4, 0.7], [-4.4, 13.2, 0.6]]) pedra(o, x, z, s, '#d9b08e', '#8a5c68');
          // potes de barro e trigo colhido: vida em volta do buraco
          for (const [x, z, s] of [[-7, 6.4, 1], [-7.6, 7.4, 0.75], [-6.2, 5.8, 0.6]]) o.torno([[0, 0], [0.3, 0.02], [0.46, 0.4], [0.3, 0.78], [0.2, 0.88], [0.27, 1]].map(p => p.map(v => v * s)), '#cf6f4c', { x, z, base: '#8a4450', lados: 16 });
          for (const [x, z, s] of [[14.6, 0.4, 1], [15.6, 2.2, 0.8]]) o.torno([[0, 0], [0.8, 0], [0.9, 0.5], [0.5, 1.3], [0, 1.7]].map(p => p.map(v => v * s)), '#f0c468', { x, z, base: '#c08a48', lados: 14 });
          sobra(this, 1.9, (x, z, j) => capim(o, x, z, j, 0, j % 2 ? '#e8c878' : '#c8bc70', '#b08a58'));
        });
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(226,176,120,1)', 'rgba(238,168,126,0.95)', 84, H - 0.55); this.vivo = passaros(cena, 5, 11, '#ffe9d0');
        // outras casas do povoado: cada buraco com a copa da árvore do pátio saindo
        const vizinha = (w, cor) => o => em(o, H - 0.5, () => { o.bloco(w, 0.06, w * 0.8, '#7a4456', { y: 0.02, r: 0.02 }); for (const s of [-1, 1]) o.bloco(w + 0.5, 0.34, 0.3, '#fff0da', { z: s * w * 0.4, y: 0.12, r: 0.1, seg: 1 }).bloco(0.3, 0.34, w * 0.8, '#fff0da', { x: s * w * 0.5, y: 0.12, r: 0.1, seg: 1 }); for (const [x, z, r] of [[0, 0, 1], [0.7, 0.3, 0.7], [-0.6, 0.2, 0.75]]) o.bola(r, cor, { x, z, y: 0.7, base: '#5f8058', lados: 13 }); o.bloco(0.4, 1, 0.4, '#fff0da', { x: w * 0.7, z: -w * 0.2, y: 0.4, r: 0.06 }).bola(0.16, '#ffd98a', { x: w * 0.7, z: -w * 0.2, y: 1.05, luz: true }); });
        const mesa = (r, h, casas) => o => { o.torno([[0, h], [r * 0.8, h], [r * 0.88, h * 0.9], [r * 0.84, h * 0.62], [r * 0.95, h * 0.56], [r * 0.92, h * 0.3], [r * 1.15, 1.2], [0, 1]], '#e29a6c', { base: '#9c5870', lados: 15, vinco: 0.35 }); for (let j = 0; j < casas; j++) { const a = Math.atan2(CZ + 20, CX + 14) + (j - (casas - 1) / 2) * 0.24, d = r * 1.0; o.bola(0.62, '#ffd890', { x: Math.cos(a) * d, z: Math.sin(a) * d, y: 2.3 + (j % 2) * 1.6, sy: 1.25, luz: true, lados: 14 }); } };
        return longe(cena, est, [[-18, -8, vizinha(4.6, '#92b06a')], [-8, -21, vizinha(5, '#a5b86c')], [15, -18, vizinha(4.2, '#8aa868')], [-29, -20, vizinha(5, '#a5b86c')], [-20, -36, mesa(9, 9, 5)], [4, -44, mesa(11, 11, 4)], [-40, -24, mesa(9, 8, 3)], [30, -34, mesa(10, 9, 3)], [-32, 8, mesa(7, 6, 0)], ...nuvens([[-28, -46, 19, 1.6], [16, -50, 21, 1.8]], '#ffd6c0', '#d98aa0')]);
      } },

    { id: 'arvoregigante', nome: 'Árvore gigante', dia: true, ceu: '#2f7f9c 0%,#7cc4b0 40%,#d6ecb4 72%,#fff3c4 100%', hemi: ['#e4ffe0', '#a8a060', 1.55], sol: ['#fff0c0', 2.5, [12, 14, 8]], morador: [-5.3, 6.4],
      lista: [[-7.4, -1.6, 1.2], [15, 0.4, 1.1]],
      cenario(o) {
        // o terreno é o encontro dos galhos: casca na beira, musgo em cima e o tronco descendo até a mata
        o.torno([[5.4, -20], [4.6, -13], [5.4, -8.5], [8.4, -4.6], [RAIO * 0.86, -1.9], [RAIO + 0.1, -0.7], [RAIO + 0.15, -0.15], [RAIO - 0.5, 0.1], [RAIO - 0.9, 0]], '#9a6b4c', { x: CX, z: CZ, base: '#5c3f3e', lados: 40, vinco: 0.5 });
        o.cil(RAIO - 0.8, RAIO - 0.8, 0.2, '#84b45c', { x: CX, z: CZ, y: -0.1, lados: 64, base: '#6a9a50' });
        for (let j = 0; j < 46; j++) { const a = j * 0.1366, r = RAIO + 0.05; o.bola(0.34 + (j % 3) * 0.1, ['#8a5f45', '#a87552', '#7a5342'][j % 3], { x: CX + Math.cos(a) * r, z: CZ + Math.sin(a) * r, y: -0.3, sy: 1.5, base: '#5c3f3e', lados: 8 }); }
        for (const [x, z, s] of [[-7.4, -1.6, 1.5], [-6.4, -0.6, 0.9], [15, 0.4, 1.4], [14.6, 1.7, 0.8], [-7.6, 9.4, 1], [13, 12, 0.9], [2, -7.6, 1.2]]) cogumelo(o, x, z, s);
        // brotos: folhas grandes saindo da beira
        const folha = (x, z, giro, s) => { for (let q = 0; q < 3; q++) o.bola(0.5 * s, q % 2 ? '#9ccf62' : '#7cba54', { x: x + Math.cos(giro + q * 0.8) * 0.5 * s, z: z + Math.sin(giro + q * 0.8) * 0.5 * s, y: 0.35 + q * 0.16, sx: 1.6, sy: 0.16, ry: -giro - q * 0.8, rz: 0.35, base: '#4f8f4c', lados: 12 }); };
        for (const [x, z, g, s] of [[-8.6, 3, 3, 1.3], [16.6, 4.4, 0, 1.2], [9, 16, 1.5, 1.3], [-3, 15, 2, 1.1], [-5.6, -5.6, 4, 1.4], [13, -5.6, 5, 1.3], [7.4, -8.6, 4.8, 1.3]]) folha(x, z, g, s);
        sobra(this, 1.7, (x, z, j, y) => j % 3 ? capim(o, x, z, j, y, j % 2 ? '#a8d670' : '#8cc466', '#5a9450') : flor(o, x, z, y, ['#ffffff', '#ffd45c', '#ff9db0'][j % 3]));
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(150,200,140,1)', 'rgba(214,234,176,0.95)', 86, -11); const p = passaros(cena, 7, 9, '#fff3a8', 16), v = vapor(cena, Array.from({ length: 9 }, (_, j) => [CX + Math.cos(j * 0.7 + 0.6) * 19, -5, CZ + Math.sin(j * 0.7 + 0.6) * 19]), 7, '#f4ffe0', 4, 0.32); this.vivo = t => { p(t); v(t); };
        const galho = (o, a, b, r1, r2) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); o.cil(r2, r1, d.length(), '#9a6b4c', { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, rx: q.x, ry: q.y, rz: q.z, base: '#6f4a42', lados: 12 }); };
        const V = ['#7cbc5a', '#96cc64', '#68a854', '#aed870'], folhagem = (o, l) => l.forEach(([x, y, z, r], j) => { o.bola(r, V[j % 4], { x, y, z, sy: 0.72, base: '#44805a', lados: 14 }); });
        const tronco = (o, r, h) => o.torno([[r * 1.9, -12], [r * 1.25, -7], [r, 0], [r * 0.88, h * 0.5], [r * 1.02, h * 0.82], [r * 0.6, h]], '#9a6b4c', { base: '#5c3f3e', lados: 13, vinco: 0.35 });
        // a mãe de todas, atrás da obra, com janelinha de coruja
        const mae = o => { tronco(o, 3.3, 15); galho(o, [0, 8, 0], [9, 12.4, -1], 1.3, 0.6); galho(o, [0, 6.5, 0], [-9, 10.5, 2], 1.3, 0.6); galho(o, [0, 10, 0], [2, 16, -5], 1.2, 0.6); galho(o, [0.5, 3.4, 0], [7, 4.6, 2.4], 0.9, 0.35);
          folhagem(o, [[0, 17, -2, 5.4], [6.4, 15.4, -2, 4.4], [-6.4, 14.4, 0, 4.6], [11, 13, -1, 3.6], [-11, 11.6, 2, 3.6], [3, 13, -5, 4.4], [-3, 12.6, -5, 4.4], [7.6, 5.2, 2.6, 1.7], [9, 5.6, 1.6, 1.3], [-9.6, 9, 0, 2.6], [11.4, 10.6, -2, 2.6]]);
          const f = Math.atan2(13.5, 9.5); o.dentro({ ry: -f + Math.PI / 2 }, () => { o.bola(0.85, '#5c3f3e', { z: 3, y: 5.4, sy: 1.2, sz: 0.4, lados: 16 }).bola(0.6, '#ffdf94', { z: 3.14, y: 5.3, sy: 1.15, sz: 0.4, lados: 16, luz: true }); }); };
        const irma = (r, h, s) => o => { tronco(o, r, h); folhagem(o, Array.from({ length: 8 }, (_, j) => [Math.cos(j * 2.4 + s) * r * 2.3 * (j ? 1 : 0), h + (j % 3) * r * 0.7, Math.sin(j * 2.4 + s) * r * 2.3 * (j ? 1 : 0), r * (1.9 - (j % 3) * 0.25)])); o.bola(0.42, '#ffdf94', { x: r * 0.55, z: r * 0.82, y: h * 0.45, sy: 1.3, luz: true, lados: 12 }).bola(0.42, '#ffdf94', { x: r * 0.9, z: r * 0.35, y: h * 0.62, sy: 1.3, luz: true, lados: 12 }); };
        // ponte de corda até a árvore vizinha
        const ponte = o => { const n = 26, a = [-13.1, 0.06, -4.9], b = [-26.5, 1.6, -13]; for (let j = 0; j <= n; j++) { const f = j / n, x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, y = a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * 1.5; o.bloco(1.5, 0.12, 0.44, j % 2 ? '#c08a5c' : '#a87552', { x, y, z, ry: Math.atan2(b[0] - a[0], b[2] - a[2]), r: 0.05, seg: 1 }); if (j < n) for (const s of [-0.75, 0.75]) { const w = Math.atan2(b[0] - a[0], b[2] - a[2]), g = f + 1 / n, p = q => [a[0] + (b[0] - a[0]) * q + Math.cos(w) * s, a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * 1.5 + 0.95, a[2] + (b[2] - a[2]) * q - Math.sin(w) * s]; galho(o, p(f), p(g), 0.05, 0.05); if (j % 3 === 0) { const c = p(f); galho(o, [c[0], c[1] - 0.95, c[2]], c, 0.035, 0.035); } } } };
        const mata = Array.from({ length: 13 }, (_, j) => { const a = j / 13 * Math.PI * 2, r = 19 + (j % 3) * 3.5; return [Math.cos(a) * r, Math.sin(a) * r, o => folhagem(o, [[0, -8.5 + (j % 2), 0, 4.6], [4.4, -9.4, 1, 3.4], [-4, -9.6, -1, 3.8], [1, -9.8, 4, 3.2]])]; });
        return longe(cena, est, [[-9.5, -13.5, mae], [0, 0, ponte], [-28, -15, irma(2.2, 11, 0)], [16, -27, irma(2.4, 10, 1)], [-14, -42, irma(3, 14, 2)], [34, -20, irma(2.4, 12, 3)], [-42, 2, irma(2.6, 12, 4)], [10, -50, irma(3.2, 15, 5)], ...mata, ...nuvens([[-30, -46, 20, 1.8], [26, -44, 19, 1.7]], '#ffffff', '#cfe8cc')]);
      } },

    { id: 'topocachoeira', nome: 'Topo da cachoeira', dia: true, lagoa: true, mar: (i, k) => i === 4 || i === 5, ceu: '#2a76c0 0%,#79bfe6 42%,#d4eee4 72%,#fff0cc 100%', hemi: ['#dcf2ff', '#8fbf7c', 1.55], sol: ['#fff0c8', 2.5, [12, 14, 9]], morador: [-5.3, 6.4],
      lista: [[-6.8, -2.6, 1.15], [-4.6, -6, 1.05], [0.6, -7.8, 1.2], [14.8, -3.4, 1.1]],
      cenario(o) {
        C.terreno(o, this, '#74b458', '#a0866e', '#5b4a62', '#a8b06c'); paredao(o, 0, 15, '#a48a72', '#5b5470');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#58ad62', '#74c46a', '#4a9c60'], '#2c7058');
        palmeira(o, -8, 1.4, 0.95, 2.6); palmeira(o, 15.8, 1.2, 0.8, 0.4);
        for (const [x, z, s] of [[7.4, 14.9, 1.1], [12.7, 14.4, 1.3], [7.5, -7.4, 1], [12.5, -6.2, 1.1], [10, 15.7, 0.55], [8.9, 12.6, 0.4], [11.2, -3.2, 0.5], [-7.6, 9.2, 0.9]]) pedra(o, x, z, s, '#b7aca4', '#6a6078');
        // samambaias e flores da mata
        const samambaia = (x, z, s) => { for (let q = 0; q < 6; q++) o.bola(0.42 * s, q % 2 ? '#8fd070' : '#5fb45c', { x: x + Math.cos(q * 1.05) * 0.4 * s, z: z + Math.sin(q * 1.05) * 0.4 * s, y: 0.3 * s, sx: 1.5, sy: 0.14, sz: 0.42, ry: -q * 1.05, rz: 0.3, base: '#357a50', lados: 9 }); };
        sobra(this, 1.8, (x, z, j, y) => j % 3 === 0 ? samambaia(x, z, 1 + (j % 2) * 0.3) : j % 3 === 1 ? flor(o, x, z, y, ['#ff6f8a', '#ffb347', '#ffffff', '#ff8fd0'][j % 4]) : capim(o, x, z, j, y, '#98d468', '#4c9450'));
      },
      ambiente(cena, est) {
        const a = C.mar(cena, this, 'rgba(84,186,206,1)', 'rgba(84,186,206,1)', 60), p = passaros(cena, 4, 8.5, '#ff5f52', 15), p2 = passaros(cena, 3, 10, '#ffc23c', 19); aguaTudo(cena, this, '#54bace');
        planicie(cena, 'rgba(92,164,100,1)', 'rgba(176,214,176,0.95)', 92, -15);
        const q = cascata(cena, 10, 16.75, 4.1, 14.8, -15, 0, 0), q2 = cascata(cena, CX - 19.2, CZ - 29.4, 3.4, 21, -15, 0.56), q3 = cascata(cena, CX - 0.6, CZ - 38.4, 2.6, 23.4, -15, 0.4), v = vapor(cena, [[8.6, -14, 18], [10, -14, 18.6], [11.6, -14, 18]], 9, '#ffffff', 5, 0.6);
        fita(cena, [[6, 13], [7, 24], [0, 34], [-20, 30], [-34, 10], [-40, -14], [-26, -40]], 5, -14.9, '#8fd4e0');
        // arco-íris saindo da bruma
        const arcos = ['#ff7f7a', '#ffb45c', '#ffe66a', '#8fe08a', '#7cc4f4', '#b79af0'].map((c, j) => { const m = new T.Mesh(new T.TorusGeometry(13.6 - j * 0.42, 0.22, 5, 48, Math.PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.4, depthWrite: false })); m.position.set(CX - 15, -8, CZ - 27); m.rotation.y = 0.5; cena.add(m); return m; });
        this.vivo = t => { a(t); p(t); p2(t); v(t); for (const c of [q, q2, q3]) c.userData.vivo(t); arcos.forEach((m, j) => { m.material.opacity = 0.34 + Math.sin(t * 0.5 + j * 0.2) * 0.08; }); };
        const tepui = (r, h, s) => o => { for (const [e, f] of [[0, 1], [0.4, 0.97]]) o.torno([[r * 1.25, -16], [r, -8], [r * 1.04, h * 0.2], [r * 0.95, h * 0.55], [r * 0.99, h * 0.8], [r * 0.93, h], [0, h + 0.2]].map(p => [p[0] * f, p[1]]), '#b89a86', { base: '#6f7a86', lados: 11, ry: e + s, vinco: 0.35 }); o.torno([[r * 0.95, h - 0.1], [r * 0.9, h + 0.5], [0, h + 0.9]], '#7cba66', { base: '#5a9a5c', lados: 14 }); for (let j = 0; j < 8; j++) o.bola(r * 0.16, j % 2 ? '#6cb464' : '#8ccc70', { x: Math.cos(j * 2.4 + s) * r * 0.62, z: Math.sin(j * 2.4 + s) * r * 0.62, y: h + 0.8, base: '#3f8258', lados: 9 }); };
        const mata = Array.from({ length: 15 }, (_, j) => { const w = j * 0.419 + 0.2, r = 23 + (j % 4) * 5; return [Math.cos(w) * r, Math.sin(w) * r, o => { for (let q = 0; q < 6; q++) o.bola(2 + (q % 3) * 0.5, ['#58a860', '#74bc68', '#4a9a5c'][q % 3], { x: Math.cos(q * 2.4) * q * 0.9, z: Math.sin(q * 2.4) * q * 0.9, y: -14.6, sy: 0.75, base: '#2f7050', lados: 11 }); }]; });
        return longe(cena, est, [[-24, -37, tepui(8, 6, 0)], [-5, -47, tepui(9, 8.5, 1)], [22, -44, tepui(8, 5, 2)], [-45, -18, tepui(7, 4, 3)], [40, -18, tepui(7, 6, 4)], ...mata, ...nuvens([[-14, -52, 19, 2], [30, -40, 15, 1.6], [-36, -34, 13, 1.4]])]);
      } },

    { id: 'termas', nome: 'Fontes termais', dia: true, lagoa: !window.Cenario, mar: (i, k) => (i >= 3 && i <= 5 && k >= 2 && k <= 3) || (i === 5 && k === 4) || (i >= -6 && i <= -4 && k >= -2 && k <= 0) || (i >= 0 && i <= 2 && k <= -4) || (i >= 7 && k >= -2 && k <= 0) || (i >= 1 && i <= 2 && k >= 6), ceu: '#5a5fa8 0%,#a68cc4 38%,#f2b4b8 70%,#ffe2c0 100%', hemi: ['#e8dcff', '#8f7f9c', 1.6], sol: ['#ffdcc0', 2.4, [12, 12, 9]], morador: [-5.4, 7.4],
      lista: [[-7.2, 3.6, 1.1], [-3.2, -5.4, 1.15], [7.4, -7, 1.25], [12, -6, 1], [15.6, 3.4, 1], [14.4, 9.6, 0.8]],
      cenario(o) {
        C.terreno(o, this, '#5d5b74', '#46425f', '#2b2748', '#8f8aa0');
        for (const [x, z, s] of this.lista) C.colunas(o, x, z, s, '#6f6b88', '#37334f');
        // musgo e restos de neve em cima da lava velha
        const placa = (x, z, r, cor, s) => { const p = Array.from({ length: 14 }, (_, j) => { const w = j / 14 * Math.PI * 2, q = r * (1 + 0.18 * Math.sin(w * 3 + s) + 0.1 * Math.sin(w * 5 + s)); return new T.Vector2(Math.cos(w) * q, Math.sin(w) * q); }); o.por(new T.ShapeGeometry(new T.Shape(p)).rotateX(-Math.PI / 2), cor, { x, z, y: 0.012 }); };
        for (const [x, z, r, s] of [[-6.6, 5.6, 1.4, 0], [-1.6, -6.2, 1.3, 1], [13.8, 5.4, 1.4, 2], [9, 14.2, 1.5, 3], [-3, 13.4, 1.6, 4]]) placa(x, z, r, '#7fa86a', s);
        for (const [x, z, r, s] of [[-8.6, 8, 1.2, 1], [9.4, -7.6, 1.3, 2], [15.6, 7.2, 1, 3], [-0.4, 15.2, 1.3, 4], [11.6, 12.6, 1, 0]]) placa(x, z, r, '#f4eefc', s);
        // borda clara de sal em volta das piscinas
        for (let i = -6; i < 10; i++) for (let k = -6; k < 10; k++) if (!this.mar(i, k)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.mar(i + a, k + b) && recorte(i, k).length === 4) for (let q = 0; q < 3; q++) { const u = (q - 1) * 0.66, x = i * 2 + 1 + a * 1.02 + (a ? 0 : u), z = k * 2 + 1 + b * 1.02 + (b ? 0 : u); o.bola(0.3 + ((i + k * 3 + q + 30) % 3) * 0.05, ['#fff2e0', '#d9c8d0', '#f2dcc4'][(i + q + k + 30) % 3], { x, z, y: -0.1, sy: 0.62, base: '#a88f9c', lados: 9 }); }
        sobra(this, 2.2, (x, z, j, y) => j % 2 ? capim(o, x, z, j, y, '#b4c488', '#6a7a68') : pedra(o, x, z, 0.4, '#7d7894', '#3f3a58'));
      },
      ambiente(cena, est) {
        const a = C.mar(cena, this, 'rgba(110,222,214,1)', 'rgba(110,222,214,1)', 60, '#ffffff', 0.6); aguaTudo(cena, this, '#6edcd6');
        const v = vapor(cena, [[8, 0, 6.4], [10.6, 0, 7], [11, 0, 9], [-7, 0, -2], [-8.4, 0, 0], [3, 0, -8.4], [16, 0, -1.4], [15.4, 0, -3], [4, 0, 14.4], [CX - 14, 1, CZ - 12], [CX + 6, 1, CZ - 20], [CX - 22, 1, CZ - 4]], 5, '#ffffff', 4.2, 0.42), n = caindo(cena, 60, '#ffffff', 0.12, 0.35);
        planicie(cena, 'rgba(112,104,140,1)', 'rgba(214,170,190,0.95)', 84); this.vivo = t => { a(t); v(t); n(t); };
        const poca = r => o => { o.cil(r * 1.15, r * 1.3, 0.3, '#f2dcc4', { y: -1.5, lados: 24, base: '#a88f9c' }).cil(r, r, 0.1, '#7fe4dc', { y: -1.33, lados: 24 }); for (let j = 0; j < 5; j++) C.colunas(o, Math.cos(j * 1.3) * r * 1.6, Math.sin(j * 1.3) * r * 1.5 - 0.4, 0.9 + (j % 2) * 0.4, '#6f6b88', '#37334f'); };
        const vulcao = o => { o.torno([[0, 9.6], [2.2, 11], [3, 11.2], [4.4, 9], [8, 4.4], [14, 0], [18, -2]], '#6c6488', { base: '#4f4a70', lados: 26, vinco: 0.5 }).torno([[2.3, 11.2], [3.1, 11.36], [4.4, 9.24], [5.8, 7.2]], '#ffffff', { base: '#d8d0f0', lados: 26 }); for (const [x, y, r] of [[0, 13, 1.6], [1, 14.8, 2], [2.8, 16.6, 2.4], [5, 18, 2.8]]) o.bola(r, '#fff2f0', { x, y, base: '#d8bcd4', lados: 14 }); };
        return longe(cena, est, [[-19, -40, vulcao], [13, -36, montanha(12, 12, '#7d769c', '#5c5680', 0.45, 2)], [34, -26, montanha(11, 9, '#8a82a8', '#6a6390', 0.5, 4)], [-40, -18, montanha(12, 10, '#8a82a8', '#6a6390', 0.5, 1)], [-14, -13, poca(2.6)], [7, -21, poca(3)], [-23, -4, poca(2.4)], [24, -10, poca(2.6)], ...nuvens([[20, -46, 18, 1.7], [-36, -36, 17, 1.4]], '#ffe0dc', '#d8a8c8')]);
      } },

    { id: 'penhasco', nome: 'Penhasco do farol', dia: true, ceu: '#2f63ac 0%,#86a8d4 38%,#f6cfae 70%,#ffc48a 100%', hemi: ['#dcdcff', '#a8a878', 1.5], sol: ['#ffdcA8', 2.7, [13, 10, 9]], morador: [-5.4, 8.6], muro: ['#d8cdbf', '#c4b6ac', '#e6dccb', '#b5a69f'], alturaCentro: 0.6,
      nivel: (i, k) => k + (i <= -4 ? 1 : 0) <= 1 ? 1 : 0, lista: [[-6.8, -4.4, 1], [14.6, -1.4, 1]],
      cenario(o) {
        degraus(o, this, ['#9cba66', '#8db262'], '#cbb8a6', '#8a7484', '#c4cc86'); paredao(o, 0, 11, '#d8c6b2', '#8a7a90');
        em(o, H, () => {
          // árvore penteada pelo vento, sempre para o mesmo lado
          for (const [x, z, s] of this.lista) { o.cil(0.12 * s, 0.22 * s, 1.9 * s, '#8a6a5c', { x: x - 0.35 * s, z, y: 0.85 * s, rz: 0.42, lados: 9, base: '#5c4450' }); for (const [a, y, r] of [[-1, 2, 0.75], [-1.8, 2.2, 0.62], [-2.5, 2.35, 0.42], [-0.6, 1.8, 0.5]]) o.bola(r * s, a < -1.5 ? '#8fb068' : '#7aa060', { x: x + a * s, z, y: y * s, sy: 0.55, sx: 1.3, base: '#4a7458', lados: 12 }); }
          for (const [x, z, s] of [[-4.6, -5.8, 1], [10.6, -6.4, 1.2], [3, -8.2, 1]]) pedra(o, x, z, s, '#e0d4c6', '#94849a');
        });
        for (const [x, z, s] of [[-8, 11, 1.1], [15.4, 8.6, 1.2], [11, 14.6, 0.9], [-1.4, 15.8, 0.8]]) pedra(o, x, z, s, '#e0d4c6', '#94849a');
        // cerca velha na beira do abismo, em primeiro plano
        for (let j = 0; j < 9; j++) { const w = 0.55 + j * 0.2, r = 13.3, x = CX + Math.cos(w) * r, z = CZ + Math.sin(w) * r; if (j !== 4) o.cil(0.07, 0.09, 0.95, '#b08e78', { x, z, y: 0.45, rz: Math.sin(j * 3) * 0.1, lados: 7, base: '#6a5058' }); if (j < 8 && j !== 4 && j !== 3) { const u = w + 0.1; o.bloco(2.62, 0.09, 0.06, '#c4a28a', { x: CX + Math.cos(u) * r * 0.995, z: CZ + Math.sin(u) * r * 0.995, y: 0.68, ry: -u - Math.PI / 2, r: 0.03, seg: 1 }); } }
        sobra(this, 1.5, (x, z, j, y) => j % 2 ? capim(o, x, z, j, y, j % 4 === 1 ? '#c8d084' : '#a8c470', '#6a9458') : flor(o, x, z, y, ['#ff8fb8', '#ffa8c4', '#ffffff', '#e07cb0'][(j >> 1) % 4]));
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(58,124,164,1)', 'rgba(226,170,150,0.92)', 96, -10.6); const p = passaros(cena, 9, 7.5, '#ffffff', 16);
        const espuma = [15.6, 16.6, 17.8].map((r, j) => C.anel(cena, r, r + 0.5 - j * 0.12, -10.5, '#ffffff', 0.7 - j * 0.18)), brilho = new T.InstancedMesh(new T.CircleGeometry(0.8, 10).rotateX(-Math.PI / 2).scale(1, 1, 0.1), new T.MeshBasicMaterial({ color: '#ffe8cc', transparent: true, opacity: 0.55, depthWrite: false }), 60), X = new T.Matrix4(); brilho.frustumCulled = false; brilho.renderOrder = -1; cena.add(brilho);
        this.vivo = t => { p(t); espuma.forEach((e, j) => { const f = (t * 0.16 + j / 3) % 1; e.scale.setScalar(1 + f * 0.12); e.position.set(CX, -10.5, CZ); e.material.opacity = (1 - f) * 0.75; }); for (let j = 0; j < 60; j++) { const a = j * 2.4, r = 19 + (j * 0.618 % 1) * 46, s = Math.max(0.01, Math.sin(t * 0.7 + j * 1.7)) * (1 + r * 0.02); brilho.setMatrixAt(j, X.makeScale(s, 1, s).setPosition(CX + Math.cos(a) * r, -10.45, CZ + Math.sin(a) * r)); } brilho.instanceMatrix.needsUpdate = true; };
        const farelo = (r, h, s) => o => { o.torno([[0, h], [r * 0.7, h], [r * 0.86, h * 0.96], [r * 0.8, h * 0.55], [r * 0.95, h * 0.2], [r * 1.1, 0]], '#d8c6b2', { y: -11, base: '#8a7a90', lados: 11, ry: s, vinco: 0.35 }).torno([[r * 0.88, h - 0.2], [r * 0.7, h + 0.24], [0, h + 0.4]], '#a4c070', { y: -11, base: '#8aac62', lados: 14 }).torno([[r * 1.12, 0.4], [r * 1.45, 0.42]], '#ffffff', { y: -11, lados: 20 }); };
        const arco = o => { farelo(4.6, 11, 1)(o); o.dentro({ x: 9.4 }, () => farelo(2.4, 10.4, 2)(o)); o.bloco(7, 2.6, 3.6, '#d8c6b2', { x: 5.4, y: -2, r: 0.9, base: '#a8968e' }).bloco(6.8, 0.4, 3.2, '#a4c070', { x: 5.4, y: -0.62, r: 0.18 }); };
        const costaLonga = o => { for (let j = 0; j < 5; j++) o.dentro({ x: j * 8 - 16, z: Math.sin(j * 2) * 3 }, () => farelo(6 - (j % 2), 12 + (j * 5 % 4), j)(o)); };
        return longe(cena, est, [[-21, -18, arco], [6, -25, farelo(3, 8.5, 0)], [11.5, -28, farelo(2, 6.5, 3)], [27, -12, farelo(3.4, 9, 4)], [-12, -56, costaLonga], [-38, 4, farelo(4, 8, 2)], [-26, -40, o => em(o, -10.4, () => C.barco('#e0675a', '#fff3dc')(o))], ...nuvens([[-26, -50, 15, 2], [16, -54, 18, 2.2], [38, -30, 13, 1.5]], '#fff0e4', '#e8b8b4')]);
      } },

    { id: 'savana', nome: 'Savana do baobá', ceu: '#4a5ea8 0%,#c4848c 38%,#f8a868 68%,#ffd98a 100%', hemi: ['#ffe4c8', '#c08a50', 1.55], sol: ['#ffcf8c', 2.7, [13, 10, 9]], morador: [-5.6, 7.4],
      lista: [[-7.6, -4.6, 1.6], [14.6, -4.4, 1]],
      cenario(o) {
        C.ilha(o, '#dcae62', '#b97a4c', '#6f4450', '#c99a58');
        // o baobá: tronco de pote e galhos que parecem raiz
        const baoba = (x, z, s) => { o.torno([[2.1, 0], [1.5, 0.4], [1.55, 2], [1.35, 3.6], [0.8, 4.6], [0, 4.9]].map(p => p.map(v => v * s)), '#c08e74', { x, z, base: '#7c5054', lados: 15, vinco: 0.4 }); for (let j = 0; j < 7; j++) { const w = j * 0.9, r = 0.7 + (j % 3) * 0.12, dx = Math.cos(w), dz = Math.sin(w); for (const [d, y, l, g] of [[0.75, 5, 1.5, 0.16], [1.7, 5.75, 1.3, 0.1]]) o.dentro({ x: x + dx * d * s, y: y * s, z: z + dz * d * s, ry: -w }, () => o.cil(g * 0.6 * s, g * 1.3 * s, l * s, '#b08068', { rz: -r - (d > 1 ? 0.2 : 0), base: '#8a5c58', lados: 7 })); o.bola((0.62 + (j % 2) * 0.16) * s, j % 2 ? '#a8b05c' : '#94a454', { x: x + dx * 2.35 * s, z: z + dz * 2.35 * s, y: (6 + (j % 3) * 0.2) * s, sy: 0.4, base: '#6a7c4c', lados: 11 }); } };
        baoba(-7.6, -4.6, 0.86);
        const acacia = (x, z, s) => { o.cil(0.1 * s, 0.17 * s, 2.5 * s, '#8a5a4c', { x, z, y: 1.25 * s, lados: 8, base: '#5f3a48', rz: -0.1 }); for (const [a, b, y, r] of [[0.2, 0, 2.7, 1.6], [1.3, 0.3, 2.4, 0.9], [-0.8, -0.2, 2.45, 0.95]]) o.bola(r * s, '#a8ac50', { x: x + a * s, z: z + b * s, y: y * s, sy: 0.26, base: '#6c7844', lados: 14 }); };
        acacia(14.6, -4.4, 1); acacia(15.6, 6.4, 0.7);
        // cupinzeiros e bebedouro dos bichos em primeiro plano
        for (const [x, z, s] of [[-8.4, 2.6, 1], [12.4, 12, 0.8], [6.4, -7.8, 1.1]]) o.torno([[0, 0], [0.62, 0], [0.5, 0.6], [0.36, 0.9], [0.3, 1.5], [0.12, 1.9], [0, 2]].map(p => p.map(v => v * s)), '#c8785a', { x, z, base: '#8a4c4c', lados: 9, vinco: 0.4 });
        for (const [x, z, s] of [[-6.8, 12, 0.6], [15.8, 2.2, 0.8], [9.4, -7.4, 0.6]]) pedra(o, x, z, s, '#d8a888', '#8a5c60');
        sobra(this, 1.35, (x, z, j, y) => capim(o, x, z, j, y, ['#f2cf74', '#e0b458', '#c8b45c'][j % 3], '#a87a44'));
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(220,170,96,1)', 'rgba(248,176,112,0.95)', 88, -1.2); fita(cena, [[-44, 4], [-26, -8], [-20, -20], [-34, -40]], 5, -1.15, '#f8d4a0', 0.8); this.vivo = passaros(cena, 6, 10, '#6a4a60', 18);
        const kopje = o => { for (const [x, z, r, y] of [[0, 0, 3, 1], [3, 1, 2.2, 0.6], [-2.8, 0.6, 2, 0.4], [0.6, 0.4, 1.8, 3.4], [-1.4, -0.4, 1.3, 3.2]]) o.bola(r, '#d8906c', { x, z, y: y - 1.2, sy: 0.8, base: '#8a5060', lados: 12 }); }, girafa = o => { const c = '#eeb45c', b = '#c08040'; for (const [x, z] of [[-0.5, 0.2], [-0.5, -0.2], [0.5, 0.2], [0.5, -0.2]]) o.cil(0.09, 0.07, 1.8, c, { x, z, y: -0.3, base: b, lados: 6 }); o.bola(0.62, c, { y: 0.9, sx: 1.4, sy: 0.75, sz: 0.62, base: b, lados: 12 }).cil(0.13, 0.24, 2.3, c, { x: 1.05, y: 2, rz: -0.3, base: b, lados: 8 }).bola(0.24, c, { x: 1.62, y: 3.15, sx: 1.6, lados: 9 }); };
        const mansa = (r, h) => o => o.torno([[0, h], [r * 0.3, h * 0.92], [r * 0.55, h * 0.5], [r * 0.8, h * 0.16], [r * 1.35, -1.45], [0, -1.45]], '#c08aa0', { base: '#ecb074', lados: 24 });
        return longe(cena, est, [[-22, -36, mansa(17, 13)], [18, -40, mansa(15, 8)], [-19, -15, kopje], [-9, -24, o => { girafa(o); o.dentro({ x: 3, z: 1.4, sx: 0.8, sy: 0.8, sz: 0.8 }, () => girafa(o)); }], ...nuvens([[-28, -42, 17, 1.3]], '#ffd6b0', '#e89a90')]);
      } },

    { id: 'ruinas', nome: 'Ruínas antigas', dia: true, ceu: '#3f7cb8 0%,#93c4dc 42%,#dfeacc 72%,#ffeac0 100%', hemi: ['#e4f0ff', '#a0a878', 1.5], sol: ['#ffeabc', 2.6, [12, 13, 9]], morador: [-5.4, 8.6],
      lista: [[-7.4, 1.6, 1.1], [14.8, -2.6, 1.2]], cheios: [[11, 13], [13, 13], [13, 11]], // a coluna caída no canto
      cenario(o) {
        const P = '#ddcfb4', B = '#9a8a88'; C.ilha(o, '#8db35c', '#a48c78', '#5f5068', '#b8b888');
        for (const [x, z, s] of this.lista) copa(o, x, z, s, ['#6cab58', '#84c068', '#5c9a54'], '#3f7858');
        const fuste = (x, z, h, cap) => { o.cil(0.62, 0.68, 0.24, P, { x, z, y: 0.12, base: B, lados: 16 }); for (let y = 0.24; y < h; y += 0.8) o.cil(0.4, 0.42, 0.78, P, { x: x + Math.sin(y * 9) * 0.03, z, y: y + 0.39, base: '#c0ae9c', lados: 14 }); if (cap) o.torno([[0.4, 0], [0.62, 0.22], [0.62, 0.36], [0, 0.36]], P, { x, z, y: Math.ceil((h - 0.24) / 0.8) * 0.8 + 0.24, base: B, lados: 14 }); };
        // o templo: fileira de colunas atrás e à esquerda, umas inteiras, outras quebradas
        for (const [x, h, c] of [[-4, 3.4, 1], [-1.2, 5, 1], [1.6, 5, 1], [4.4, 5, 1], [7.2, 2.6, 0], [10, 3.4, 0], [12.2, 1.6, 0]]) fuste(x, -6.6, h, c);
        o.bloco(6.6, 0.6, 1, P, { x: 1.6, z: -6.6, y: 5.6, r: 0.08, base: B }).bloco(6, 0.34, 1.2, '#e8dcc4', { x: 1.5, z: -6.6, y: 6.05, r: 0.08 });
        for (const [z, h] of [[-3, 1.8], [0, 4.2], [3, 2.4]]) fuste(-6.4, z - 0.4, h, h > 4);
        // coluna caída, blocos soltos e cabeça de estátua no capim
        for (let j = 0; j < 4; j++) o.cil(0.42, 0.42, 0.76, P, { x: 11.4 + j * 0.85, z: 13 - j * 0.62, y: 0.4, rz: Math.PI / 2, ry: 0.63, ordem: 'YXZ', base: B, lados: 14 });
        for (const [x, z, g, s] of [[-7.8, 6, 0.4, 1], [-3.4, 13.6, 0.9, 0.8], [15.4, 4.6, 0.2, 1.1], [15.8, 5.8, 1, 0.6], [6.4, 15, 0.5, 0.7]]) o.bloco(1.1 * s, 0.7 * s, 0.8 * s, P, { x, z, y: 0.3 * s, ry: g, rz: 0.08, r: 0.08, base: B });
        for (const [x, y, z] of [[-1.2, 3.4, -6.2], [1.6, 4.6, -6.2], [4.4, 2.4, -6.2], [3, 5.8, -6.1], [0.4, 5.7, -6.1], [-6.1, 3, -0.4]]) for (let q = 0; q < 4; q++) o.bola(0.26 - q * 0.03, q % 2 ? '#7cb85c' : '#5fa050', { x: x + Math.sin(q * 2) * 0.16, y: y - q * 0.36, z: z + 0.08, base: '#3f7850', lados: 8 });
        sobra(this, 1.7, (x, z, j, y) => z < -4.6 && Math.abs(z + 6.6) < 0.9 ? 0 : j % 3 ? capim(o, x, z, j, y, '#a8cc74', '#5f9450') : flor(o, x, z, y, ['#ff8f7a', '#ffffff', '#ffd45c'][j % 3]));
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(132,172,96,1)', 'rgba(206,206,150,0.95)', 84); this.vivo = passaros(cena, 5, 10); const P = '#ddcfb4', B = '#a89a94';
        const templo = o => { o.bloco(13, 0.8, 8, P, { y: -1.1, r: 0.1, base: B }).bloco(12, 0.7, 7, P, { y: -0.4, r: 0.1, base: B }); for (let j = 0; j < 6; j++) for (const z of [-2.8, 2.8]) o.cil(0.42, 0.5, 4.4, P, { x: j * 2.1 - 5.25, z, y: 2.1, base: B, lados: 10 }); o.bloco(12, 0.8, 7, P, { y: 4.6, r: 0.1, base: B }).chapa([[-3.7, 0], [3.7, 0], [0, 1.9]], 11.8, '#d0b8a0', { y: 5, ry: Math.PI / 2, base: B }); };
        const aqueduto = o => { for (let j = 0; j < 9; j++) o.bloco(0.9, 7, 1.2, P, { x: j * 3 - 12, y: 1.4, r: 0.1, base: B }); for (let j = 0; j < 8; j++) if (j !== 5) o.chapa([[-1.5, 0], [-1.5, 1.7], [1.5, 1.7], [1.5, 0], [1.06, 0.7], [0.5, 1.12], [0, 1.24], [-0.5, 1.12], [-1.06, 0.7]], 1.2, P, { x: j * 3 - 10.5, y: 4.2, base: B, bisel: 0.03 }).bloco(3.1, 0.5, 1.4, '#e8dcc4', { x: j * 3 - 10.5, y: 6.1, r: 0.08 }); };
        return longe(cena, est, [[-22, -15, templo], [6, -30, aqueduto], [-14, -44, colina(18, 9, '#9cc07c', '#7ca878')], [24, -38, colina(16, 7, '#a8c884', '#84ac7c')]]);
      } },

    { id: 'observatorio', nome: 'Platô das estrelas', ceu: '#070b2a 0%,#1a2260 45%,#4a3f8c 76%,#c47a9c 100%', hemi: ['#a8b4ff', '#6a5c94', 1.75], sol: ['#cfdcff', 2.1, [11, 14, 9]], morador: [-5.4, 6.4],
      lista: [[-6.8, -3, 1], [14.4, -3.6, 1]], cheios: [[13.4, 9], [13.4, 10.5]], // a antena
      cenario(o) {
        C.ilha(o, '#5c6494', '#4c4778', '#262450', '#7a80ac'); paredao(o, 0, 12, '#5a5488', '#2a2756', 0, 0.12);
        for (const [x, z, s] of [[-6.8, -3, 1.3], [-5.8, -4.2, 0.9], [14.4, -3.6, 1.4], [15.6, -1.6, 0.8], [3.2, -8.6, 1.1], [-8.2, 8.4, 1], [12.6, 12.4, 0.8]]) pedra(o, x, z, s, '#8a8cb8', '#403e70');
        // antena que escuta o céu, relógio de sol e trilho de luz na beira
        o.dentro({ x: 13.4, z: 4.6 + 4.4, ry: -0.7 }, () => o.cil(0.12, 0.2, 1.3, '#c8cce4', { y: 0.65, lados: 9, base: '#6c70a0' }).torno([[0, 0], [0.7, 0.14], [1.2, 0.5], [1.26, 0.56], [1.14, 0.56], [0.66, 0.24], [0, 0.1]], '#e8ecff', { y: 1.5, rx: 0.8, base: '#9a9ecc', lados: 24 }).cil(0.03, 0.03, 0.9, '#c8cce4', { y: 1.85, z: 0.36, rx: 0.8, lados: 6 }));
        for (let j = 0; j < 16; j++) { const w = j / 16 * Math.PI * 2 + 0.1, x = CX + Math.cos(w) * 13.1, z = CZ + Math.sin(w) * 13.1; o.cil(0.07, 0.09, 0.4, '#4a4880', { x, z, y: 0.2, lados: 7 }).bola(0.12, '#9fe0ff', { x, z, y: 0.46, luz: true, lados: 9 }); }
        for (const [x, z, s] of [[-7.6, 0.6, 0.6], [6.4, -7.4, 0.7], [15.4, 6.6, 0.55]]) C.cristal(o, x, z, s, '#b8c8ff', '#6c78d0');
        sobra(this, 2, (x, z, j, y) => j % 2 ? capim(o, x, z, j, y, '#8c98c8', '#4c5088') : flor(o, x, z, y, ['#d0dcff', '#ffe6a8', '#c8a8f0'][j % 3]));
      },
      ambiente(cena, est) {
        C.estrelas(cena, 900, true); planicie(cena, 'rgba(58,56,118,1)', 'rgba(150,104,160,0.9)', 90, -12);
        // chuva de estrelas cadentes, uma de cada vez
        const risco = Array.from({ length: 3 }, () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -5, 2.2, 0, -5, 2.36, 0], 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); cena.add(m); return m; });
        this.vivo = t => risco.forEach((m, j) => { const q = t / 5 + j / 3, f = (q % 1) * 6, n = Math.floor(q) + j * 5; m.material.opacity = f < 1 ? Math.sin(f * Math.PI) * 0.9 : 0; if (f < 1) m.position.set(CX - 34 + (n * 37 % 44) + f * 11, 21 + (n * 13 % 9) - f * 5, CZ - 42); });
        const serra = (r, h, a, b, s) => montanha(r, h, a, b, 0.6, s), nevoaBaixa = o => { for (let j = 0; j < 7; j++) o.bola(4 + (j % 3), '#8c7cc0', { x: j * 5 - 15, z: Math.sin(j * 3) * 3, y: -11, sy: 0.35, base: '#6a5ca4', lados: 14 }); };
        const cupulas = o => { o.bloco(3, 1.6, 2.4, '#c4c8ec', { y: 0.6, r: 0.1, base: '#6a6ca4' }); for (const [x, r] of [[2.8, 1.5], [-2.4, 1]]) o.cil(r, r, 1.8, '#c4c8ec', { x, y: 0.7, base: '#6a6ca4', lados: 18 }).bola(r * 1.04, '#eef0ff', { x, y: 1.6, base: '#9a9ed0', lados: 20 }).bloco(0.34 * r, 0.9 * r, 0.3, '#ffdf94', { x: x + r * 0.55, z: r * 0.78, y: 1.6 + r * 0.45, ry: 0.6, luz: true, r: 0.05 }); };
        return longe(cena, est, [C.lua(-26, -56, 24, 3.6, '#eef0ff'), [-30, -30, serra(13, 13, '#6c68a8', '#3f3c7c', 1)], [2, -42, serra(15, 12, '#6460a0', '#3a3878', 3)], [32, -28, serra(12, 12, '#6c68a8', '#3f3c7c', 5)], [-13.5, -31, o => { o.torno([[0, -0.2], [4.4, -0.2], [5.4, -2], [8, -12]], '#5a5690', { base: '#33316c', lados: 14 }); cupulas(o); }], [-18, -20, nevoaBaixa], [16, -24, nevoaBaixa]]);
      } },

    { id: 'trigal', nome: 'Colina dos moinhos', dia: true, ceu: '#3a78c0 0%,#8cc0e6 40%,#f0e4c0 72%,#ffd9a0 100%', hemi: ['#e4ecff', '#c8a85c', 1.5], sol: ['#ffe6b0', 2.7, [13, 11, 9]], morador: [-5.5, 7],
      lista: [[-6.9, -4.4, 1.1]],
      cenario(o) {
        C.ilha(o, '#a8bc58', '#a87c50', '#6a4a50', '#c4b864'); copa(o, -6.9, -4.4, 1.15, ['#8cb858', '#a4cc68', '#78a850'], '#4f7c4c');
        // trigo em volta, com um caminho de terra chegando pela frente
        const p = []; for (let x = -10; x < 18.4; x += 0.62) for (let z = -10; z < 18.4; z += 0.62) { const a = x + Math.sin(z * 7 + x) * 0.16, b = z + Math.cos(x * 5) * 0.16, r = Math.hypot(a - CX, b - CZ); if (r > 13.2 || DENTRO(a, b, 1.5) || Math.hypot(a - this.morador[0], b - this.morador[1]) < 1.9 || Math.hypot(a + 6.9, b + 4.4) < 1.1 || (b > 12 && Math.abs(a - 3 - Math.sin(b) * 0.4) < 1.4) || (a < -5 && b > 9)) continue; p.push([a, b]); }
        p.forEach(([x, z], j) => { const h = 0.62 + (j % 4) * 0.07, r = Math.sin(j) * 0.1; o.torno([[0.05, 0], [0.025, h * 0.6], [0.09, h * 0.68], [0.08, h], [0, h + 0.14]], ['#f6cc62', '#eebc50', '#ffd97a'][j % 3], { x, z, rz: r, base: '#b88c3c', lados: 4 }); });
        for (let q = 0; q < 12; q++) o.bola(0.4, q % 2 ? '#d8b078' : '#c89c68', { x: 3 + Math.sin(12 + q * 0.42) * 0.4 + (q % 2 ? 0.45 : -0.4), z: 12.6 + q * 0.42, y: -0.03, sy: 0.16, lados: 9 });
        for (const [x, z, g] of [[-7.4, 11.4, 0.4], [-6.2, 12.4, 1.2]]) o.cil(0.55, 0.55, 0.9, '#f0c468', { x, z, y: 0.55, rz: Math.PI / 2, ry: g, ordem: 'YXZ', base: '#b88748', lados: 20 });
        for (let j = 0; j < 9; j++) flor(o, 5.4 + j * 0.5, 13.6 + Math.sin(j * 2) * 0.6, 0.1, j % 2 ? '#e8504c' : '#ff7a5c');
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(196,184,96,1)', 'rgba(236,204,132,0.95)', 86); fita(cena, [[-2, 14], [-6, 20], [-24, 12], [-28, -6], [-22, -22], [-28, -40]], 2.6, -1.55, '#e4c898'); const p = passaros(cena, 6, 10), pas = [];
        const moinho = o => { o.torno([[1.7, -1.6], [1.15, 3.4], [0, 3.4]], '#fff4e0', { base: '#d8c0a8', lados: 16 }).torno([[1.4, 3.3], [0.9, 4.2], [0, 4.8]], '#c8584c', { base: '#8a3c48', lados: 16 }).bloco(0.7, 1.2, 0.2, '#6a4a44', { x: 0.75, z: 1.3, y: -0.8, ry: 0.5, r: 0.08 }).bola(0.24, '#ffd98a', { x: 0.65, z: 1.06, y: 1.4, luz: true, lados: 10 }); };
        const campo = (r, h, a, b) => o => { colina(r, h, a, b)(o); };
        const gs = longe(cena, est, [[-20, -17, o => { colina(8, 2.6, '#dcc060', '#b8a854')(o); o.dentro({ y: 3.6 }, () => moinho(o)); }], [3, -27, o => { colina(9, 2, '#e4c868', '#bcac58')(o); o.dentro({ y: 3.2, sx: 1.1, sy: 1.1, sz: 1.1 }, () => moinho(o)); }], [-31, -36, o => { colina(11, 4, '#d0c06c', '#a8b060')(o); o.dentro({ y: 5.2 }, () => moinho(o)); }], [22, -26, campo(12, 5, '#c4bc5c', '#98a858')], [-10, -50, campo(20, 8, '#b4b874', '#94ac74')], [32, -46, campo(17, 7, '#c0bc7c', '#9cac78')], ...nuvens([[-22, -48, 17, 1.8], [18, -48, 19, 2]], '#ffffff', '#f0dcc4')]);
        // pás dos moinhos do fundo, girando devagar
        gs.slice(0, 3).forEach((g, j) => { const o = new Obra(est); for (let q = 0; q < 4; q++) o.dentro({ rz: q * Math.PI / 2 }, () => o.bloco(0.12, 3.2, 0.1, '#8a5c4c', { y: 1.6, r: 0.04, seg: 1 }).bloco(0.7, 2.4, 0.06, '#fff0d8', { x: 0.36, y: 1.9, r: 0.03, seg: 1 })); o.bola(0.24, '#e8b04c', { lados: 10 }); const w = new T.Mesh(o.geos().corpo, new T.MeshLambertMaterial({ vertexColors: true })), e = new T.Group(); e.position.set(0.75, [7, 7.1, 8.6][j], 1.15); e.rotation.y = 0.55; e.add(w); g.add(e); pas.push(w); });
        this.vivo = t => { p(t); pas.forEach((w, j) => { w.rotation.z = -t * (0.5 + j * 0.12) - j; }); }; return gs;
      } },
  ];

  function longeSo(cena, o) { const g = new T.Group(); g.add(new T.Mesh(o.geos().corpo, new T.MeshLambertMaterial({ vertexColors: true }))); cena.add(g); return g; }
  const registrar = l => { for (const m of l) {
    if (m.mar) { m.agua = []; for (let i = -2; i <= 5; i++) for (let k = -2; k <= 5; k++) if (m.mar(i, k)) m.agua.push([i, k]); }
    if (m.nivel) { m.relevo = {}; for (let i = -6; i < 10; i++) for (let k = -6; k < 10; k++) if (m.nivel(i, k)) m.relevo[`${i},${k}`] = m.nivel(i, k); }
  } Pecas.MAPAS.push(...l); };
  registrar(M); Pecas.CENARIO2 = { proprio, longe, nuvens, caindo, colina, degraus, montanha, planicie, fita, cascata, passaros, sobra, capim, flor, em, aguaTudo, paredao, vapor, registrar, longeSo };
})();
