// Segunda parte das paisagens de lugares: lavanda, ilha nas nuvens, alto da montanha, enseada e esquina. Carregar depois de mapas-lugares.js (usa Pecas.CENARIO2).
(function () {
  const T = THREE, { Obra, H } = Pecas, C = Pecas.CENARIO, { CX, CZ, RAIO, NIVEL, pedra, moita, copa, pinheiro, palmeira, cipreste, DENTRO } = C;
  const { longe, nuvens, caindo, colina, degraus, montanha, planicie, cascata, passaros, sobra, capim, flor, em, paredao, vapor, registrar, longeSo } = Pecas.CENARIO2;
  registrar([
    { id: 'lavanda', nome: 'Campo de lavanda', dia: true, ceu: '#5a72b8 0%,#b0a4d8 40%,#f4ccc8 72%,#ffe0b0 100%', hemi: ['#ece0ff', '#a89878', 1.55], sol: ['#ffdeB0', 2.6, [13, 10, 9]], morador: [-5.4, 7.6],
      lista: [[-7.2, -4.4, 1], [14.8, -4.2, 1.1]],
      cenario(o) {
        C.ilha(o, '#b4bc78', '#a88468', '#6a5068', '#d0c890'); cipreste(o, -7.2, -4.4, 1.2); cipreste(o, -8.4, -2.6, 0.95); cipreste(o, 14.8, -4.2, 1.2);
        let j = 0; const pe = (x, z) => { if (Math.hypot(x - CX, z - CZ) > 13 || DENTRO(x, z, 1.4) || Math.hypot(x + 5.4, z - 7.6) < 1.7 || (z > 12 && Math.abs(x - 3) < 1.3) || this.lista.some(q => Math.hypot(q[0] - x, q[1] - z) < 1) || Math.hypot(x + 8.4, z + 2.6) < 0.9 || (x > 13 && z > 7 && z < 11)) return; j++;
          if (window.Cenario && Cenario.coletando) { for (let q = 0; q < 2; q++) Cenario.junta('tufo', x + q * 0.17, z + q * 0.12, 0.95 - q * 0.16, [['#a98ae4', '#9a78d8', '#c0a4f4'][(j + q) % 3]]); return; }
          o.bola(0.42, ['#9a78d8', '#a98ae4', '#8a6acc'][j % 3], { x, z, y: 0.3, sy: 0.85, base: '#6f8a68', lados: 9 }); for (let q = 0; q < 5; q++) o.torno([[0.05, 0], [0.065, 0.2], [0, 0.36]], q % 2 ? '#c4a4f4' : '#b08cec', { x: x + Math.cos(q * 1.26 + j) * 0.2, z: z + Math.sin(q * 1.26 + j) * 0.2, y: 0.52, rx: Math.sin(q * 1.26) * 0.25, rz: -Math.cos(q * 1.26) * 0.25, base: '#7c5cc4', lados: 4 }); };
        for (let x = -9.6; x < 18; x += 1.15) for (let z = -9.6; z < 18; z += 0.66) pe(x, z);
        for (let q = 0; q < 10; q++) o.bola(0.42, q % 2 ? '#e0cca8' : '#d0b894', { x: 3 + (q % 2 ? 0.42 : -0.4), z: 12.2 + q * 0.48, y: -0.03, sy: 0.15, lados: 9 });
        for (const [x, z, c] of [[14, 8, '#fff0d0'], [15, 9.4, '#ffd98a'], [13.8, 10.4, '#c8e0f0']]) o.bloco(0.8, 0.7, 0.8, c, { x, z, y: 0.35, r: 0.08, base: '#c8a888' }).bloco(1, 0.14, 1, '#a07a68', { x, z, y: 0.77, r: 0.05 }).bloco(0.34, 0.08, 0.05, '#5a4450', { x, z: z + 0.41, y: 0.14, r: 0.02 }); // lavanda dá mel
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(172,160,140,1)', 'rgba(226,186,190,0.95)', 86); this.vivo = passaros(cena, 5, 10);
        const morro = (r, h, s) => o => { colina(r, h, '#b4b87c', '#9aa074')(o); for (let k = -5; k <= 5; k++) for (let q = -7; q <= 7; q++) { const x = k * r * 0.14, z = q * r * 0.1, d = Math.hypot(x, z) / r; if (d > 0.82) continue; const f = d < 0.3 ? 1 - d * 0.23 : d < 0.62 ? 0.93 - (d - 0.3) * 0.97 : 0.62 - (d - 0.62) * 1.62; o.bola(r * 0.075, (k + s) % 2 ? '#a184dc' : '#b498e8', { x, z, y: h * f + 0.02, sy: 0.5, sz: 1.2, base: '#7c60bc', lados: 6 }); } };
        const mas = o => { o.bloco(4.4, 2.2, 2.6, '#f4dcb8', { y: 0.6, r: 0.1, base: '#d0a890' }).chapa([[-1.7, 0], [1.7, 0], [0, 1.1]], 4.8, '#d8825c', { y: 1.7, ry: Math.PI / 2, base: '#a85c50' }); for (const x of [-1.3, 0, 1.3]) o.bloco(0.5, 0.7, 0.1, '#8aa4d4', { x, y: 0.8, z: 1.32, r: 0.04 }); cipreste(o, -3, 0.6, 1); cipreste(o, 3.4, -0.4, 1.1); };
        return longe(cena, est, [[-18, -15, morro(8, 3, 0)], [3, -24, morro(9, 3.6, 1)], [22, -18, morro(8, 3, 0)], [-27, -26, o => em(o, 0.6, () => mas(o))], [-20, -46, colina(20, 11, '#a8a0cc', '#a894a8')], [16, -48, colina(22, 9, '#b0a8d0', '#b09cac')]]);
      } },

    { id: 'ilhanasnuvens', nome: 'Ilha nas nuvens', dia: true, ceu: '#4a8ee0 0%,#9accf4 40%,#e4e8fc 70%,#ffe0e8 100%', hemi: ['#eaf2ff', '#d8c8f0', 1.65], sol: ['#fff4dc', 2.4, [12, 14, 9]], morador: [-5.4, 6.6],
      lista: [[-7, -3.4, 1.1], [14.6, -2.6, 1]],
      cenario(o) {
        o.torno([[0, -17], [1.4, -14], [3.4, -10.6], [5, -8], [8.6, -5], [11.4, -2.6], [RAIO - 0.6, -0.9], [RAIO, -0.3], [RAIO - 0.4, 0]], '#c0a4b4', { x: CX, z: CZ, base: '#6c5c9c', lados: 17, vinco: 0.4 });
        o.cil(RAIO - 0.2, RAIO - 0.5, 0.5, '#8cd08c', { x: CX, z: CZ, y: -0.25, lados: 64, base: '#64b088' });
        for (let j = 0; j < 40; j++) { const w = j * 0.157, r = RAIO - 0.2; o.bola(0.5 + (j % 3) * 0.14, ['#8cd08c', '#a0dc98', '#78c088'][j % 3], { x: CX + Math.cos(w) * r, z: CZ + Math.sin(w) * r, y: -0.35 - (j % 4) * 0.12, base: '#58a088', lados: 9 }); }
        for (const [x, z, s] of this.lista) C.cerejeira(o, x, z, s);
        for (const [x, z, s] of [[-8, 1, 0.7], [15.6, 3.4, 0.9], [6.6, -8, 0.8]]) C.cristal(o, x, z, s, '#c8f0ff', '#7ca0f0');
        sobra(this, 1.4, (x, z, j, y) => j % 3 ? flor(o, x, z, y, ['#ffffff', '#ffb8d8', '#fff0a0', '#c8b8ff'][j % 4]) : capim(o, x, z, j, y, '#b0e8a8', '#64b088'));
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(250,244,255,1)', 'rgba(255,226,236,0.95)', 92, -14); const p = passaros(cena, 8, 8), v = vapor(cena, Array.from({ length: 10 }, (_, j) => [CX + Math.cos(j * 0.63) * 18, -7, CZ + Math.sin(j * 0.63) * 18]), 11, '#ffffff', 3.4, 0.45);
        const ilhota = (r, coisa) => o => { o.torno([[0, -r * 1.6], [r * 0.3, -r], [r * 0.75, -r * 0.4], [r, -0.2], [r * 0.94, 0]], '#c0a4b4', { base: '#6c5c9c', lados: 11, vinco: 0.4 }).cil(r * 0.98, r * 0.92, 0.36, '#8cd08c', { base: '#64b088', lados: 24 }); coisa(o); };
        const mar = Array.from({ length: 16 }, (_, j) => { const w = j * 0.3927, r = 21 + (j % 3) * 6; return [Math.cos(w) * r, Math.sin(w) * r, C.nuvem(-11 + (j % 2) * 1.2, 2.4 + (j % 3) * 0.5, '#ffffff', '#d8d0f4')]; });
        const gs = longe(cena, est, [[-21, -12, ilhota(3.6, o => copa(o, -0.8, -0.6, 1.1, ['#ffb8d0', '#ffc8dc'], '#c878a8'))], [-7, -27, ilhota(4, o => { pinheiro(o, 1.6, -0.6, 1.1); o.bloco(1.5, 1.2, 1.3, '#fff4e4', { x: -1.4, y: 0.8, r: 0.08 }).torno([[0, 1], [1.2, 0]], '#7c9ce8', { x: -1.4, y: 1.4, lados: 4, ry: Math.PI / 4 }).bola(0.18, '#ffdf94', { x: -1.3, y: 0.8, z: 0.66, luz: true }); })], [18, -20, ilhota(2.8, o => C.cristal(o, 0, 0, 1.5, '#c8f0ff', '#7ca0f0'))], [28, -6, ilhota(2.2, o => copa(o, 0, 0, 0.9, ['#ffb8d0', '#ffc8dc'], '#c878a8'))], [-34, 2, ilhota(3, o => pinheiro(o, 0, 0, 1.1))], ...mar, ...nuvens([[-30, -44, 13, 2.4], [14, -48, 15, 2.8]], '#ffffff', '#dcd4f8')]);
        const q = cascata(cena, CX - 21 + 2.1, CZ - 12 + 2.9, 1.5, 9, -9, 0.62); q.userData.lado = gs[0].userData.lado;
        const alto = [1.4, 3, 2, 3.4, 2.2]; this.vivo = t => { p(t); v(t); q.userData.vivo(t); for (let j = 0; j < 5; j++) gs[j].position.y = alto[j] + Math.sin(t * 0.5 + j * 1.7) * 0.35; q.position.y = gs[0].position.y; }; return [q, ...gs];
      } },

    { id: 'altodaserra', nome: 'Alto da montanha', dia: true, ceu: '#1f58b0 0%,#6caae4 42%,#cfe2f8 72%,#ffe4d4 100%', hemi: ['#dceaff', '#b0b4dc', 1.6], sol: ['#fff0dc', 2.3, [13, 12, 9]], morador: [-5.4, 8.8], muro: ['#a4a4bc', '#8c8ca8', '#b8b8cc', '#7c7c9c'],
      nivel: (i, k) => k + (i <= -4 ? 1 : 0) <= 0 ? 1 : 0, lista: [[-6.8, -3, 1.1], [14.4, -4.2, 1.1], [15.4, -0.6, 0.8]],
      cenario(o) {
        degraus(o, this, ['#e4eafa', '#eef2ff'], '#8c8ca8', '#4c4c78', '#ffffff'); paredao(o, 0, 14, '#8c8cac', '#44447a', 0, -0.05);
        em(o, H, () => { for (const [x, z, s] of this.lista) pinheiro(o, x, z, s, true); pinheiro(o, -4.8, -5.6, 1.2, true); pinheiro(o, 2, -8.2, 1, true); pinheiro(o, 10.6, -7, 1.25, true); });
        for (const [x, z, s] of [[-8.2, 6, 1], [15.6, 6, 1.2], [12.6, 12.6, 0.9], [-3.4, 14.4, 0.8]].map(([x, z, s]) => [...C.afasta(x, z, s), s])) { pedra(o, x, z, s, '#a4a4bc', '#5c5c84'); o.bola(0.5 * s, '#ffffff', { x, z, y: 0.42 * s, sy: 0.4, base: '#d0d8f4', lados: 12 }); }
        sobra(this, 2.1, (x, z, j, y) => o.bola(0.5 + (j % 3) * 0.2, '#ffffff', { x, z, y: y + 0.02, sy: 0.24, sx: 1.4, base: '#d4dcf6', lados: 10 }));
        // varal de bandeirinhas de oração, em primeiro plano
        for (const [x, z] of [[-7.6, 10.4], [-2.4, 15.4]]) o.cil(0.06, 0.09, 3.2, '#9a6c54', { x, z, y: 1.6, lados: 8 });
        for (let q = 1; q < 12; q++) { const f = q / 12; o.bloco(0.4, 0.36, 0.03, ['#4c8ce0', '#ffffff', '#e8584c', '#58b070', '#ffd04c'][q % 5], { x: -7.6 + 5.2 * f, z: 10.4 + 5 * f, y: 2.85 - Math.sin(f * Math.PI) * 1.1, ry: -0.765, rz: Math.sin(q) * 0.12, r: 0.01, seg: 1 }); }
      },
      ambiente(cena, est) {
        const n = caindo(cena, 110, '#ffffff', 0.15, 0.55), p = passaros(cena, 3, 11, '#4c4470', 20); this.vivo = t => { n(t); p(t); };
        planicie(cena, 'rgba(236,242,255,1)', 'rgba(250,228,226,0.95)', 92, -12); const g = (r, h, s, l) => o => em(o, -10, () => montanha(r, h, l ? '#a8b4dc' : '#7c80ac', l ? '#b8c8ec' : '#a0a8d4', 0.36, s)(o));
        const mar = Array.from({ length: 14 }, (_, j) => { const w = j * 0.449, r = 22 + (j % 3) * 6; return [Math.cos(w) * r, Math.sin(w) * r, C.nuvem(-9.6 + (j % 2), 2.4 + (j % 3) * 0.4, '#ffffff', '#ccd4f2')]; });
        return longe(cena, est, [[-25, -22, g(13, 27, 1)], [3, -36, g(16, 31, 3)], [30, -20, g(12, 22, 5)], [-14, -54, g(18, 29, 2, 1)], [30, -46, g(16, 25, 4, 1)], [-46, -8, g(13, 21, 6, 1)], ...mar]);
      } },

    { id: 'enseada', nome: 'Enseada', dia: true, mar: (i, k) => k >= 5 || i >= 7 || (i >= 6 && k >= 3), ceu: '#1c74cc 0%,#58b6ea 42%,#c8eef0 74%,#fff0d0 100%', hemi: ['#d8f0ff', '#e8cc94', 1.6], sol: ['#fff0cc', 2.6, [12, 14, 8]], morador: [-6.4, 7.6], inicio: [[-5, 5], [-5, 7]],
      lista: [[-7.4, 3.4, 1], [-7.6, -2.6, 1.15], [11.4, -5.6, 1]],
      cenario(o) {
        C.terreno(o, this, '#ffe2ac', '#eec088', '#c09070', '#fff0cc');
        palmeira(o, -7.4, 3.4, 1.05, 2.4); palmeira(o, -7.6, -2.6, 1.2, 3.4); palmeira(o, 11.4, -5.6, 1.1, 0.6); palmeira(o, -5, -5.4, 0.95, 4);
        for (const [x, z, s] of [[-2.4, -6.4, 1], [2, -7.8, 1.2], [6.4, -7, 1], [-6.6, -0.2, 0.7]]) moita(o, x, z, s, '#84c47c', '#3f8c70');
        for (const [x, z, s] of [[12.6, -1.6, 1], [13.4, -3.2, 1.4], [-8.6, 6.4, 0.7]]) pedra(o, x, z, s, '#cdbcae', '#84788c');
        for (const [x, z] of [[-5.4, 9.2], [-3.2, 9.5], [12.9, 0.6]]) o.torno([[0.02, 0], [0.16, 0.12], [0.05, 0.3], [0, 0.34]], '#ffe4d4', { x, z, y: 0.02, rx: 1.2, base: '#f0a08c', lados: 9 });
        for (let q = 0; q < 5; q++) o.bola(0.13, '#ff8a6c', { x: -4.4 + Math.cos(q * 1.257) * 0.17, z: 8.4 + Math.sin(q * 1.257) * 0.17, y: 0.04, sx: 1.4, sy: 0.4, ry: -q * 1.257, lados: 7 });
        o.dentro({ x: -8.4, z: 5, ry: 0.5 }, () => o.bola(0.42, '#ff9a6c', { y: 1.15, sy: 2.9, sz: 0.16, rz: 0.12, base: '#ffd45c', lados: 18 })); // prancha fincada
        for (const [x, z, r, h] of [[-3.2, 8.5, 0.3, 0.5], [-2.7, 8.8, 0.2, 0.4], [-3.6, 8.9, 0.2, 0.36]]) o.cil(r * 0.86, r, h, '#f4cc8c', { x, z, y: h / 2, lados: 12, base: '#d8a468' }).torno([[r, 0], [0, r * 1.5]], '#f8d8a0', { x, z, y: h, lados: 12 });
      },
      ambiente(cena, est) {
        const a = C.mar(cena, this, 'rgba(50,176,196,1)', 'rgba(56,140,200,0.92)', 84), p = passaros(cena, 6, 9);
        const ondas = (window.Cenario ? [] : [0, 1, 2]).map(() => { const m = new T.Mesh(new T.PlaneGeometry(26, 0.34).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = -1; cena.add(m); return m; });
        this.vivo = t => { a(t); p(t); ondas.forEach((m, j) => { const f = (t * 0.09 + j / 3) % 1; m.position.set(CX + 2, NIVEL + 0.015, 26 - f * 15.4); m.scale.x = 0.7 + f * 0.3; m.material.opacity = Math.sin(f * Math.PI) * 0.55; }); };
        const morros = o => { for (let j = 0; j < 6; j++) o.torno([[0, 5 + (j * 7 % 4)], [3.6, 4.6 + (j * 7 % 4) * 0.9], [5.2, 1.6], [6.4, -0.3], [0, -0.3]], j % 2 ? '#78b874' : '#64a86c', { x: j * 5.5 - 14, z: Math.sin(j * 2) * 2.4, base: '#c8a484', lados: 12, vinco: 0.4 }); };
        return longe(cena, est, [[-14, -26, morros], [15, -20, o => { o.torno([[0, 6.4], [2.6, 6], [3.8, 3], [5, -0.4], [0, -0.4]], '#74b470', { base: '#c4a088', lados: 11, vinco: 0.4 }); palmeira(o, 4, 1, 0.8, 1, true); }], [30, -22, C.barco('#ff7f6a', '#ffffff')], [38, 2, C.barco('#4c9ce0', '#ffe8b8')]]);
      } },

    { id: 'esquina', nome: 'Esquina da cidade', ceu: '#2f3a80 0%,#8a5c98 36%,#ee8a80 68%,#ffc48c 100%', hemi: ['#ccc4f4', '#a08890', 1.6], sol: ['#ffcfa0', 2.4, [12, 11, 9]], morador: [-5.2, 6],
      lista: [[-6, 2.2, 0.9], [-6, -3.6, 0.9], [13.8, -5.6, 0.9]],
      cenario(o) {
        o.torno([[0, -1.4], [RAIO - 0.4, -1.2], [RAIO, -0.3], [RAIO - 0.2, 0]], '#7c7090', { x: CX, z: CZ, base: '#4c4468', lados: 56 }).cil(RAIO - 0.2, RAIO - 0.2, 0.2, '#6c6684', { x: CX, z: CZ, y: -0.11, lados: 64 });
        const pts = Array.from({ length: 72 }, (_, j) => { const w = j / 36 * Math.PI, r = RAIO - 0.35; return new T.Vector2(Math.min(13.4, CX + Math.cos(w) * r), -Math.min(13.4, CZ + Math.sin(w) * r)); }); o.por(new T.ExtrudeGeometry(new T.Shape(pts), { depth: 0.1, bevelEnabled: false }).rotateX(-Math.PI / 2), '#cbbfc4', { y: -0.1 }); // calçada do quarteirão
        o.bloco(16.4, 0.12, 16.4, '#8cb86c', { x: CX, z: CZ, y: -0.05, r: 0.05 });
        for (let j = 0; j < 9; j++) o.bloco(0.9, 0.02, 0.16, '#fff0d0', { x: -3 + j * 1.9, z: 15.4, y: -0.005, r: 0.01, seg: 1 }).bloco(0.16, 0.02, 0.9, '#fff0d0', { x: 15.4, z: -3 + j * 1.9, y: -0.005, r: 0.01, seg: 1 });
        for (const [x, z] of [[-6.2, 10.4], [12.8, 4.2], [12.8, -4]]) o.cil(0.07, 0.11, 3, '#3c3860', { x, z, y: 1.5, lados: 9 }).cil(0.2, 0.24, 0.2, '#3c3860', { x, z, y: 0.1, lados: 10 }).torno([[0.16, 0], [0.26, 0.46], [0, 0.46]], '#ffe4a0', { x, z, y: 3, luz: true, lados: 9 }).torno([[0.32, 0], [0, 0.26]], '#3c3860', { x, z, y: 3.46, lados: 9 });
        for (const [x, z, s] of this.lista) { copa(o, x, z, s, ['#e89a5c', '#f0b468', '#d8805c'], '#a85860'); o.cil(0.62, 0.62, 0.05, '#7c5c54', { x, z, y: 0.02, lados: 16 }); }
        o.cil(0.16, 0.2, 0.6, '#e8584c', { x: 12.7, z: 9.6, y: 0.3, lados: 12 }).bola(0.17, '#e8584c', { x: 12.7, z: 9.6, y: 0.62, lados: 12 }).cil(0.08, 0.08, 0.5, '#ffc05c', { x: 12.7, z: 9.6, y: 0.4, rz: Math.PI / 2, lados: 8 });
        o.dentro({ x: 1.4, z: 14.9 }, () => { o.bloco(2.9, 0.62, 1.4, '#58b0b8', { y: 0.55, r: 0.24, base: '#3c7c98' }).bloco(1.6, 0.6, 1.2, '#fff0dc', { x: -0.1, y: 1.08, r: 0.22 }).bloco(1.64, 0.36, 1.04, '#5c6ca4', { x: -0.1, y: 1.08, r: 0.1 }); for (const x of [-0.9, 0.9]) for (const z of [-0.62, 0.62]) o.cil(0.28, 0.28, 0.2, '#3a3450', { x, z, y: 0.28, rx: Math.PI / 2, lados: 14 }); for (const z of [-0.42, 0.42]) o.bola(0.12, '#ffe8a0', { x: 1.44, z, y: 0.6, luz: true, lados: 9 }); });
      },
      ambiente(cena, est) {
        planicie(cena, 'rgba(120,108,140,1)', 'rgba(232,150,140,0.95)', 84, -0.5); const p = passaros(cena, 6, 12, '#5c4470', 18);
        const predio = (o, x, z, w, h, cor, base, tipo, giro) => o.dentro({ x, z, ry: giro }, () => {
          o.bloco(w, h, 4, cor, { y: h / 2 - 0.4, r: 0.08, base, seg: 1 }).bloco(w + 0.3, 0.28, 4.3, '#fff0e0', { y: h - 0.4, r: 0.08, seg: 1 }).bloco(w + 0.1, 0.16, 4.12, '#fff0e0', { y: 2.3, r: 0.05, seg: 1 });
          const n = Math.max(2, Math.floor(w / 1.3)), a = Math.floor((h - 2.6) / 1.9); for (let l = 0; l < a; l++) for (let q = 0; q < n; q++) { const u = (q - (n - 1) / 2) * (w / n), y = 3.5 + l * 1.9, acesa = (q * 3 + l * 5 + Math.round(Math.abs(x + z))) % 4 > 0; o.bloco(0.82, 1.24, 0.08, '#fff0e0', { x: u, y, z: 2.01, r: 0.03, seg: 1 }).bloco(0.6, 1, 0.1, acesa ? '#ffd888' : '#6a6a9c', { x: u, y, z: 2.02, r: 0.03, seg: 1, luz: acesa }); }
          o.bloco(w * 0.52, 1.5, 0.1, '#ffe0a0', { x: w * 0.16, y: 0.9, z: 2.02, r: 0.04, seg: 1, luz: true }).bloco(0.8, 1.9, 0.12, '#6c4454', { x: -w * 0.3, y: 0.6, z: 2.02, r: 0.05, seg: 1 }); for (let q = 0; q < 6; q++) o.bloco(w * 0.095, 0.08, 0.9, q % 2 ? '#fff0e0' : '#e0605c', { x: w * 0.16 + (q - 2.5) * w * 0.095, y: 1.95, z: 2.4, rx: 0.4, r: 0.02, seg: 1 });
          if (tipo === 1) o.chapa([[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, w * 0.42]], 4.1, '#c8604c', { y: h - 0.3, base: '#944458' }); else if (tipo === 2) o.bloco(w - 0.2, 1.3, 3.6, '#5c6ca0', { y: h + 0.2, r: 0.3, base: '#424c80', seg: 1 }).bloco(0.7, 0.9, 0.3, '#ffd888', { y: h + 0.3, z: 1.76, r: 0.05, luz: true, seg: 1 }); else o.cil(0.7, 0.7, 1.1, '#a8745c', { x: w * 0.2, y: h + 0.9, base: '#74505c', lados: 12 }).torno([[0.86, 0], [0, 0.6]], '#6c5070', { x: w * 0.2, y: h + 1.45, lados: 12 }); // caixa-d'água no terraço
        });
        const C6 = ['#f0b894', '#a8c8c4', '#f4d894', '#d890a0', '#a8a4d8', '#f0ccb0', '#90b8d8'], B6 = ['#b87c78', '#7088a0', '#c09870', '#985c80', '#7064a8', '#b08488', '#6078a8'];
        const fundo = [[-10.5, 5.2, 9.4, 0], [-5, 5, 11.4, 2], [0.2, 4.8, 8.6, 1], [5.4, 5.2, 12.6, 2], [10.8, 5, 9.8, 0]], esq = [[-9, 5, 10.4, 2], [-3.6, 5.2, 8.6, 1], [1.8, 5, 12, 0], [7.2, 5, 9.6, 2]];
        const o = new Obra(est); o.bloco(4.6, 1.9, 1.7, '#e0584c', { y: 1.4, r: 0.2, base: '#a83c50' }).bloco(4.7, 0.7, 1.74, '#fff0d8', { y: 1.8, r: 0.1 }).bloco(4.3, 0.2, 1.8, '#fff0d8', { y: 2.5, r: 0.08 }); for (let q = 0; q < 5; q++) o.bloco(0.6, 0.54, 1.78, '#ffd888', { x: q * 0.86 - 1.72, y: 1.8, r: 0.05 }); const bonde = longeSo(cena, o);
        this.vivo = t => { p(t); bonde.position.set(-46 + (t * 0.045 % 1) * 100, -0.5, CZ - 16.6); };
        return longe(cena, est, [[0, -21, o => fundo.forEach(([x, w, h, t], j) => predio(o, x, 0, w, h, C6[j], B6[j], t, 0))], [-17.5, 1.5, o => esq.forEach(([x, w, h, t], j) => predio(o, 0, -x, w, h, C6[(j + 3) % 7], B6[(j + 3) % 7], t, Math.PI / 2))]]);
      } },
  ]);
})();
