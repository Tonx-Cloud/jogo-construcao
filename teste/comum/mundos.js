// O que existe em volta de cada mapa. Posições em metros a partir do centro do terreno: [x, z] ou ângulo em graus (0 = +x, 90 = +z) e distância. A câmera abre o jogo no ângulo 58, olhando para o 238.
//   R0 raio plano do terreno · perfil(x, z, r) altura do chão · fundo altura do vale, de onde os picos sobem · picos [{a, d, r, h, liso}] · rios [{pts: [[x, z, y]], larg}] · lagos [{x, z, r, y}]
//   cor {chao, chao2, longe, rocha, rocha2, neve, areia} · neve altura em que o branco começa · pinta(cor, x, z, h, r, fino, C) · trilhas [{pts, larg, cor}] · vila [[x, z, giro, tam, telhado]]
//   plantas [{t: molde, n, r: [de, até], s: [menor, maior], cor: [...], mata: 0 a 1 (só em manchas), chao: sombra pintada}] · nuvens · astro {a, alto, tam, cor} · bruma cor da distância · vida (ver cenario-vida.js)
(function () {
  const { polar, pr, mix, soma, ruido, acaso } = Cenario, M = Cenario.MUNDOS;
  const tmp = new THREE.Color();
  const anel = (a, b) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; }, graus = (x, z) => Math.atan2(z, x) * 180 / Math.PI;
  const lado = (x, z, a, larg) => Math.exp(-((anel(graus(x, z), a) / larg) ** 2)); // 1 na direção a, some para os lados
  const CAPIM = ['#8cc866', '#a4d674', '#74b45c'], LEAL = (n, cores, r = [9.5, 34]) => ({ t: 'capim', n, r, s: [0.7, 1.25], cor: cores, junto: 1.1, perto: false, ladeira: 1 });
  const vilaEm = (a, d, n, cores, esp = 6) => Array.from({ length: n }, (_, j) => { const [x, z] = polar(a, d), q = j * 2.4, r = esp * Math.sqrt(j) * 0.95; return [x + Math.cos(q) * r, z + Math.sin(q) * r, acaso(j, 5) * 6.3, 1 + acaso(j, 6) * 0.35, cores[j % cores.length]]; });
  const igreja = (o, x, y, z, telha) => { o.caixa(2.2, 2.6, 3.6, '#fffaf0', '#e4ccc4', { x, y, z }).caixa(1.5, 5, 1.5, '#fffaf0', '#e4ccc4', { x, y, z: z + 2.2 }); const p = (h, l, zz) => [[-l, h, zz - l], [l, h, zz - l], [l, h, zz + l], [-l, h, zz + l]]; const q = p(5, 1, 2.2), t = []; for (let j = 0; j < 4; j++) t.push(x, y + 8, z + 2.2, x + q[(j + 1) % 4][0], y + 5, z + q[(j + 1) % 4][2], x + q[j][0], y + 5, z + q[j][2]); o.tris(t, telha, telha); o.tris([[-1.5, 2.4, -2], [-1.5, 2.4, 1.6], [0, 4, 1.6], [-1.5, 2.4, -2], [0, 4, 1.6], [0, 4, -2], [1.5, 2.4, 1.6], [1.5, 2.4, -2], [0, 4, -2], [1.5, 2.4, 1.6], [0, 4, -2], [0, 4, 1.6]].flatMap(v => [x + v[0], y + v[1], z + v[2]]), telha, telha); };

  // encosta que desce atrás da casa no mesmo passo do olhar da câmera, para o vale lá embaixo aparecer
  const encosta = (h, x, z, r, fim) => mix(h, mix(0, fim, pr(14, 22, r) * 0.18 + 0.82 * Math.min(1, Math.max(0, (r - 18) / 46))) + (soma(x * 0.09, z * 0.09, 19) - 0.5) * 2.4 * pr(17, 26, r), Math.min(1, lado(x, z, 240, 40) * 1.5));
  M.neve = {
    ombro: 5, fundo: -14, neve: -30, pedraDe: 0.55, bruma: '#a4c4ee', brumaSol: '#f4dcd8', neblina: [58, 190, 26], sombra: '#5f74b4',
    perfil: (x, z, r) => encosta(mix(0, -14, pr(15, 40, r)) + (soma(x * 0.06, z * 0.06, 2) - 0.5) * 6 * pr(15, 34, r) + 17 * pr(19, 52, r) * lado(x, z, 160, 26), x, z, r, -11),
    picos: [{ a: 236, d: 104, r: 52, h: 37 }, { a: 211, d: 92, r: 42, h: 44 }, { a: 262, d: 98, r: 44, h: 33 }, { a: 289, d: 90, r: 42, h: 42 }, { a: 322, d: 100, r: 46, h: 46 }, { a: 352, d: 112, r: 44, h: 34 }, { a: 30, d: 106, r: 48, h: 40 }, { a: 68, d: 116, r: 50, h: 46 }, { a: 104, d: 98, r: 42, h: 36 }, { a: 138, d: 86, r: 44, h: 45 }, { a: 176, d: 80, r: 42, h: 48 }],
    cor: { chao: '#c0ceec', chao2: '#a9bce6', longe: '#b8caec', rocha: '#6478b4', rocha2: '#485c98', neve: '#d8e3f8' },
    lagos: [{ x: polar(247, 66)[0], z: polar(247, 66)[1], r: 15, y: -10.8 }], agua: { raso: '#d4f0fa', fundo: '#8fc4e4', forca: 0.25 },
    trilhas: [{ pts: [polar(226, 13), polar(220, 22), polar(231, 30), polar(222, 40), polar(228, 50)], larg: 1.7, cor: '#f8f6ff', beira: '#a9b8e0', luz: '#ffffff' }],
    livre: (x, z) => lado(x, z, 243, 17) > 0.5 && Math.hypot(x, z) < 52,
    vila: vilaEm(222, 52, 9, ['#d9705c', '#c85a68', '#e08a5c', '#7f86c0']),
    marcos(o, { altura }) { const [x, z] = polar(212, 56); igreja(o, x, altura(x, z) - 0.2, z, '#c85a68'); },
    plantas: [{ t: 'pinheiro-neve', n: 170, r: [18, 84], s: [0.85, 1.6], cor: ['#ffffff', '#dfeef4', '#cfe4ee'], mata: 0.46, chao: 1.5, ladeira: 0.95 }, { t: 'pedra', n: 34, r: [15.5, 60], s: [0.6, 1.9], cor: ['#aab4d6', '#8f9ac4', '#c4cce6'], ladeira: 1.2, some: true }, { t: 'pedra', n: 44, r: [9.6, 32], s: [0.5, 1.1], cor: ['#ffffff', '#f2f6ff'], ladeira: 1 }],
    nuvens: { n: 12, y: 14, dy: 34, s: 25, base: '#c4d4ee' },
    vida: { caindo: { cor: '#ffffff', n: 260, tam: 0.13, vel: 1, sempre: 0.3 }, folhas: false, borboletas: false, passaros: { cor: '#5f6a94', ponta: '#46507c', n: 7 }, fumaca: [[1, 2], [4, 5]].map(([j]) => { const v = vilaEm(222, 52, 9, ['#fff'])[j]; return [v[0], -5.4, v[1]]; }), fumacaCor: '#ffffff' },
  };

  M.alpes = {
    semFaixa: true, ombro: 5, fundo: -13, neve: 5, pedraDe: 0.75, bruma: '#a0c8f0', brumaSol: '#ecf0ea', neblina: [60, 200, 30], sombra: '#2f5a5c',
    perfil: (x, z, r) => encosta(mix(0, -13, pr(15, 39, r)) + (soma(x * 0.055, z * 0.055, 4) - 0.5) * 6 * pr(15, 36, r) + 16 * pr(19, 50, r) * lado(x, z, 158, 24), x, z, r, -11),
    picos: [{ a: 240, d: 108, r: 50, h: 36 }, { a: 214, d: 94, r: 44, h: 45 }, { a: 265, d: 98, r: 42, h: 34 }, { a: 291, d: 92, r: 44, h: 46 }, { a: 324, d: 104, r: 48, h: 41 }, { a: 356, d: 112, r: 46, h: 36 }, { a: 32, d: 104, r: 46, h: 43 }, { a: 70, d: 114, r: 50, h: 38 }, { a: 106, d: 98, r: 44, h: 46 }, { a: 140, d: 90, r: 46, h: 40 }, { a: 178, d: 82, r: 42, h: 47 }],
    cor: { chao: '#7fb85c', chao2: '#97cc68', longe: '#86b872', rocha: '#7c90c4', rocha2: '#5f74a8', neve: '#e2ebfa' }, toques: ['#a8da78', '#6aa650'],
    pinta(c, x, z, h, r, fino, C) { c.lerp(tmp.set('#5a9a6c'), pr(-10, -5, h) * pr(56, 70, r) * 0.6); if (r > 60) c.lerp(C.rocha, pr(-5, -1, h + (soma(x * 0.1, z * 0.1, 27) - 0.5) * 6)); },
    lagos: [{ x: polar(250, 66)[0], z: polar(250, 66)[1], r: 15, y: -10.8 }], agua: { raso: '#8fe4dc', fundo: '#2f9cc0', forca: 0.4 },
    rios: [{ larg: 3, pts: [[...polar(264, 98), -8], [...polar(258, 82), -10.6], [...polar(250, 68), -10.8]] }, { larg: 3.4, pts: [[...polar(246, 66), -10.8], [...polar(222, 64), -11], [...polar(202, 62), -11.6], [...polar(188, 70), -12.4]] }],
    trilhas: [{ pts: [polar(236, 13), polar(229, 21), polar(240, 28), polar(228, 36), polar(218, 48)], larg: 1.5, cor: '#e8d4a4', beira: '#b8a878', luz: '#f8ecc8' }],
    livre: (x, z) => lado(x, z, 243, 17) > 0.5 && Math.hypot(x, z) < 52,
    vila: vilaEm(214, 55, 10, ['#c8604c', '#d97a50', '#b85058', '#a8684c']),
    marcos(o, { altura }) { const [x, z] = polar(226, 57); igreja(o, x, altura(x, z) - 0.2, z, '#b85058'); },
    plantas: [{ t: 'pinheiro', n: 190, r: [19, 88], s: [0.9, 1.7], cor: ['#5fae8c', '#4f9c80', '#74bc8c'], mata: 0.5, chao: 1.5, ladeira: 1 }, { t: 'pedra', n: 26, r: [15.5, 55], s: [0.6, 1.8], cor: ['#b8c0d4', '#9aa4c0'], ladeira: 1.2, some: true }, LEAL(560, CAPIM), { t: 'flor', n: 330, r: [9.3, 27], s: [0.9, 1.4], cor: ['#ffffff', '#ffd23c', '#9c98f4', '#ff8fa8', '#ff6f6f'], junto: 1.1, ladeira: 1, some: true }, { t: 'vaca', n: 7, r: [19, 34], s: [0.95, 1.15], cor: ['#ffffff'], fixo: true, onde: (x, z) => lado(x, z, 285, 40) > 0.4 || lado(x, z, 190, 26) > 0.5, chao: 0.9 }],
    nuvens: { n: 12, y: 16, dy: 34, s: 25 },
    vida: { folhas: { cor: ['#ffffff', '#ffd9e4', '#c4e08c'], tam: 0.8 }, passaros: { cor: '#4f5a86', ponta: '#3a4470', n: 9 }, balao: { cor: ['#e8574c', '#fff4dc'], d: 60, y: 6 }, fumaca: [vilaEm(214, 55, 10, ['#fff'])[2]].map(v => [v[0], -5.6, v[1]]) },
  };

  const terraPraia = (x, z) => { const [a, b] = polar(8, 1); return x * a + z * b + (ruido(x * 0.045, z * 0.045, 8) - 0.5) * 16 * pr(16, 40, Math.hypot(x, z)); };
  M.praia = {
    margem: { areia: '#f6e2b4', onda: 1, raio: 72, pedras: 16, pedraCor: ['#c4a8b0', '#a890a4', '#d8bca8'], bichos: { siri: '#ec6a4c', aves: [{ dorso: '#a9b8d0', ponta: '#4a5270', bico: '#ffb43c', tam: 1.25 }] } },
    ombro: 3, oceano: true, yMar: -0.9, fundo: -4, praia: 2.6, pedraDe: 1, bruma: '#bfe4f0', brumaSol: '#fff4dc', neblina: [46, 170, 30], sombra: '#7a5a6a',
    perfil(x, z, r) { const s = terraPraia(x, z), t = pr(-26, -13, s); const q = s + 17 + (soma(x * 0.16, z * 0.16, 21) - 0.5) * 3.4, b = mix(-4, -0.3, t); return mix(-0.9 + q * 0.15, b, pr(2, 6.5, Math.abs(q))) /* perto da linha da água a areia quase não desce: é onde a onda corre */ + pr(8, 36, s) * (2 + soma(x * 0.07, z * 0.07, 6) * 6) + pr(40, 90, s) * 9 * soma(x * 0.03, z * 0.03, 9); },
    picos: [{ a: 318, d: 78, r: 30, h: 15 }, { a: 334, d: 104, r: 44, h: 27, liso: true }, { a: 212, d: 88, r: 16, h: 14 }, { a: 221, d: 100, r: 13, h: 9.5, liso: true }, { a: 266, d: 112, r: 20, h: 13, liso: true }, { a: 158, d: 104, r: 20, h: 15 }, { a: 96, d: 108, r: 34, h: 21, liso: true }],
    cor: { chao: '#e2bd80', chao2: '#ecca92', longe: '#7fc07a', rocha: '#c4a894', rocha2: '#a48c94', areia: '#f4dcac' }, toques: ['#f6dca8', '#cfa56c'],
    pinta(c, x, z, h, r, fino, C) { c.copy(C.chao).lerp(C.longe, pr(1.2, 2.6, h + (soma(x * 0.12, z * 0.12, 15) - 0.5) * 2)); },
    agua: { raso: '#86ecdc', fundo: '#1f8fcc', forca: 0.55 },
    marcos(o, { altura }) { const [x, z] = polar(316, 76), y = altura(x, z) - 0.3; for (let j = 0; j < 4; j++) o.cano(1.1 - j * 0.12, 1.22 - j * 0.12, 2, j % 2 ? '#e8574c' : '#fff8ee', j % 2 ? '#c84858' : '#e8d4d4', { x, y: y + j * 2, z, lados: 12 }); o.cano(0.95, 0.95, 0.25, '#5a5f86', '#5a5f86', { x, y: y + 8, z, lados: 12 }).cano(0.55, 0.55, 1, '#ffe9a0', '#ffd46a', { x, y: y + 8.2, z, lados: 10 }).cano(0.02, 0.85, 0.8, '#e8574c', '#c84858', { x, y: y + 9.2, z, lados: 12 });
      const [u, w] = polar(312, 23), b = altura(u, w); o.cano(0.05, 0.05, 2.2, '#fff4e4', '#d8b48c', { x: u, y: b, z: w }).cano(0.05, 1.5, 0.55, '#ff7f6c', '#ffb09c', { x: u, y: b + 1.9, z: w, lados: 10 }).caixa(0.8, 0.22, 1.9, '#5fc4d0', '#4fa4b8', { x: u + 1.5, y: Math.max(b, altura(u + 1.5, w), altura(u + 1.9, w - 0.9), altura(u + 1.9, w + 0.9)) + 0.08, z: w, ry: 0.4 }); },
    plantas: [{ t: 'palmeira', n: 46, r: [16.5, 60], s: [0.85, 1.35], cor: ['#6fbf8a', '#5fae7c', '#8ccc84'], chao: 1.3, mata: 0.36, baixo: -0.35, ladeira: 1 }, { t: 'copa', n: 60, r: [36, 100], s: [1, 1.9], cor: ['#7cc078', '#69b070', '#96cc7c'], baixo: 2.4, mata: 0.4, chao: 1.6 }, { t: 'pedra', n: 34, r: [14.6, 40], s: [0.4, 1.5], cor: ['#d0b4ac', '#b89ca4', '#e4ccb8'], ladeira: 1.4, some: true }, { ...LEAL(330, ['#a8d07c', '#c0d88a', '#8cc07c'], [10.5, 40]), mata: 0.5 }],
    nuvens: { n: 11, y: 12, dy: 30, s: 26 },
    vida: { passaros: { cor: '#ffffff', ponta: '#9fb0cc', n: 7, bate: 7 }, folhas: { cor: ['#8fd08a', '#ffd0a0', '#b8dc8c'], n: 22 }, borboletas: false, barcos: [{ a0: 196, a1: 286, d: 58, casco: '#e8574c', vela: '#fff6e6', tam: 1.5, dur: 170, fase: 0.45 }, { a0: 300, a1: 190, d: 84, casco: '#3f8fb0', vela: '#ffd98a', tam: 1.7, dur: 240, fase: 0.3 }] },
  };

  const LAV = ['#e8b85c', '#d99a52', '#c9b45a', '#a8b060', '#d4825c', '#8fa860'];
  M.campo = {
    ombro: 12, fundo: -8, pedraDe: 1.2, bruma: '#b0607e', brumaSol: '#ff9e70', neblina: [52, 210, 40], sombra: '#4a3568', astro: { a: 247, alto: 5.5, tam: 2.3, cor: '#fff0b8', halo: 0.75 },
    perfil: (x, z, r) => mix(0, -8, pr(17, 58, r)) + (soma(x * 0.04, z * 0.04, 12) - 0.5) * 12 * pr(16, 44, r),
    picos: [{ a: 232, d: 122, r: 50, h: 21, liso: true }, { a: 206, d: 112, r: 46, h: 25, liso: true }, { a: 266, d: 118, r: 46, h: 19, liso: true }, { a: 296, d: 110, r: 44, h: 26, liso: true }, { a: 330, d: 118, r: 50, h: 22, liso: true }, { a: 6, d: 112, r: 48, h: 25, liso: true }, { a: 44, d: 118, r: 50, h: 20, liso: true }, { a: 84, d: 112, r: 46, h: 24, liso: true }, { a: 124, d: 116, r: 50, h: 21, liso: true }, { a: 168, d: 108, r: 48, h: 26, liso: true }],
    cor: { chao: '#74bc58', chao2: '#a8cc58', longe: '#a4a850', serra: '#6a4690', serra2: '#8a4e92', rocha: '#a88a90', a: LAV[0], b: LAV[1], c: LAV[2], d: LAV[3], e: LAV[4], f: LAV[5] }, toques: ['#b4cc78', '#6a9a5c'],
    pinta(c, x, z, h, r, fino, C) {
      if (r > 74) { c.lerp(ruido(x * 0.05, z * 0.05, 9) > 0.5 ? C.serra : C.serra2, pr(74, 92, r) * 0.9); return; }
      const u = (x * 0.93 + z * 0.37) / 14 + (ruido(x * 0.05, z * 0.05, 14) - 0.5) * 0.5, v = (z * 0.93 - x * 0.37) / 11 + (ruido(x * 0.05, z * 0.05, 16) - 0.5) * 0.5, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, q = acaso(i, j), e = Math.min(fu, 1 - fu, fv, 1 - fv);
      const k = pr(19, 27, r) * pr(0.02, 0.07, e); if (q < 0.18) return; const faixa = fino ? 1 + Math.sin((q > 0.6 ? fu * 14 : fv * 11) * Math.PI) * 0.07 : 1;
      c.lerp(tmp.copy(C['abcdef'[Math.floor(q * 97) % 6]]).multiplyScalar(faixa), k * 0.9);
    },
    rios: [{ larg: 4, pts: [[...polar(286, 120), -7.2], [...polar(276, 82), -7.6], [...polar(258, 58), -7.8], [...polar(228, 50), -8], [...polar(196, 62), -8.2], [...polar(182, 100), -8.4], [...polar(178, 130), -8.4]], n: 60 }], agua: { raso: '#f8c09c', fundo: '#c07a98', brilho: '#ffe8b8', forca: 0.6 },
    trilhas: [{ pts: [polar(222, 13), polar(214, 24), polar(224, 34), polar(212, 46)], larg: 1.7, cor: '#e0b484', beira: '#a87f68', luz: '#f4d0a0' }, { pts: [polar(340, 13), polar(330, 28), polar(344, 44), polar(338, 62)], larg: 1.7, cor: '#e0b484', beira: '#a87f68', luz: '#f4d0a0' }],
    vila: [...vilaEm(268, 72, 7, ['#c8584c', '#b84c58', '#d87850']), ...vilaEm(340, 62, 5, ['#b84c58', '#d87850'])],
    moinho: polar(216, 44),
    marcos(o, { altura }) { const [x, z] = this.moinho, y = altura(x, z) - 0.2; o.cano(1.25, 2, 6, '#fff0dc', '#d8a89c', { x, y, z, lados: 12 }).cano(0.05, 1.6, 1.7, '#b84c58', '#94405c', { x, y: y + 6, z, lados: 12 }).caixa(0.8, 1.5, 0.2, '#7a4a4c', '#7a4a4c', { x: x + 1.1, y, z: z + 1.6, ry: 0.6 });
      const [u, w] = polar(296, 40), b = altura(u, w) - 0.2; o.caixa(4, 3, 6, '#c8504c', '#94405c', { x: u, y: b, z: w }).tris([[-2.5, 2.8, -3.3], [-2.5, 2.8, 3.3], [0, 5, 3.3], [-2.5, 2.8, -3.3], [0, 5, 3.3], [0, 5, -3.3], [2.5, 2.8, 3.3], [2.5, 2.8, -3.3], [0, 5, -3.3], [2.5, 2.8, 3.3], [0, 5, -3.3], [0, 5, 3.3], [-2, 3, 3], [2, 3, 3], [0, 4.9, 3]].flatMap(v => [u + v[0], b + v[1], w + v[2]]), '#7a5470', '#5f4468').caixa(1.6, 2, 0.1, '#fff0dc', '#fff0dc', { x: u, y: b, z: w + 3.02 }); },
    plantas: [{ t: 'copa', n: 120, r: [19, 92], s: [0.8, 1.7], cor: ['#ec9468', '#dc7466', '#f4b070', '#c8a45c', '#a8b068'], mata: 0.42, chao: 1.7 }, { t: 'feno', n: 24, r: [18, 50], s: [0.9, 1.2], cor: ['#ffffff'], chao: 1, some: true }, { t: 'cipreste', n: 26, r: [30, 70], s: [0.8, 1.4], cor: ['#7a9c68', '#6a8c64'], some: true, chao: 1 }, LEAL(520, ['#a8c870', '#c8d07c', '#8cb868']), { t: 'flor', n: 200, r: [9.3, 25], s: [0.9, 1.4], cor: ['#ffe08a', '#ff8f9e', '#fff0dc', '#ffb067'], junto: 1.1, some: true }],
    nuvens: { n: 10, y: 14, dy: 26, s: 28, cor: '#ffb48c', base: '#a4588c', op: 0.85 },
    vida: { folhas: { cor: ['#f0a070', '#e58a6a', '#ffd08a', '#d97468'] }, passaros: { cor: '#4a3a68', ponta: '#3a2c58', n: 11 }, balao: { cor: ['#e8705c', '#ffe0a8', '#8f6ab0'], d: 58, y: 9 }, fumaca: [vilaEm(268, 72, 7, ['#fff'])[1]].map(v => [v[0], -3, v[1]]), fumacaCor: '#ffe0d0', pas: [] },
  };
  // coroa de montanhas em volta, com variação; pula = [[ângulo, largura]] deixa uma abertura
  const coroa = ({ n = 11, d = 104, dd = 16, r = 46, h = 38, dh = 0.35, s = 1, pula = [], ...o }) => Array.from({ length: n }, (_, j) => ({ a: 238 + j * 360 / n + (acaso(j, s) - 0.5) * 12, d: d + (acaso(j, s + 1) - 0.5) * dd * 2, r: r * (0.88 + acaso(j, s + 2) * 0.3), h: h * (1 - dh + acaso(j, s + 3) * dh * 2), ...o })).filter(p => !pula.some(([a, l]) => anel(p.a, a) < l));
  const ondula = (x, z, r, k, e = 0.05, s = 2) => (soma(x * e, z * e, s) - 0.5) * k * pr(15, 36, r);
  const camadas = (cores, passo = 1.6) => { const cs = cores.map(c => new THREE.Color(c)); return (c, x, z, h, f = 1) => { const n = (h + (ruido(x * 0.08, z * 0.08, 33) - 0.5) * 1.6) / passo, i = Math.floor(n), k = pr(0.7, 1, n - i), L = cs.length, w = q => ((q % L) + L) % L; c.lerp(tmp.copy(cs[w(i)]).lerp(cs[w(i + 1)], k), f); }; };
  const flutua = (a, d, y) => { const [x, z] = polar(a, d); return [x, y, z]; };

  const barro = camadas(['#d9805c', '#e8a070', '#c86c56', '#eeb487', '#d28a66']);
  M.deserto = {
    ombro: 12, fundo: -5, bruma: '#f09a7c', brumaSol: '#ffcf88', neblina: [42, 132, 26], sombra: '#6a3a5c', astro: { a: 246, alto: 7, tam: 3, cor: '#ffe49c', halo: 0.8 },
    perfil: (x, z, r) => mix(0, -5, pr(17, 50, r)) + ondula(x, z, r, 7, 0.045) + pr(20, 60, r) * 2.4 * Math.abs(Math.sin(x * 0.07 + soma(x * 0.03, z * 0.03, 5) * 5)),
    picos: [{ a: 228, d: 66, r: 17, h: 19, mesa: true }, { a: 214, d: 84, r: 24, h: 25, mesa: true }, { a: 263, d: 78, r: 15, h: 23, mesa: true }, { a: 280, d: 92, r: 28, h: 20, mesa: true }, { a: 308, d: 76, r: 16, h: 17, mesa: true }, { a: 335, d: 98, r: 30, h: 24, mesa: true }, { a: 12, d: 82, r: 20, h: 18, mesa: true }, { a: 52, d: 104, r: 30, h: 22, mesa: true }, { a: 92, d: 88, r: 18, h: 22, mesa: true }, { a: 128, d: 100, r: 28, h: 24, mesa: true }, { a: 166, d: 78, r: 20, h: 19, mesa: true }, { a: 190, d: 100, r: 26, h: 27, mesa: true }],
    cor: { chao: '#e2a06c', chao2: '#ecb47c', longe: '#e8a476' }, toques: ['#f2c08c', '#c98458'], pinta(c, x, z, h, r) { if (r > 42) barro(c, x, z, h, pr(-1.5, 1.5, h) * pr(42, 52, r)); },
    trilhas: [{ pts: [polar(224, 13), polar(232, 26), polar(220, 40), polar(238, 58)], larg: 1.8, cor: '#f2c490', beira: '#c98a66', luz: '#ffdcaa' }],
    plantas: [{ t: 'cacto', n: 60, r: [16.5, 70], s: [0.6, 1.5], cor: ['#6fae84', '#5f9f78', '#84ba84'], chao: 0.8 }, { t: 'pedra', n: 60, r: [15, 70], s: [0.5, 2.2], cor: ['#dc9270', '#c67a62', '#eab088'], ladeira: 1.3 }, { t: 'tufo', n: 150, r: [9.6, 40], s: [0.5, 1], cor: ['#d9b46a', '#c49a5c', '#b4b070'], ladeira: 1 }, { t: 'moita', n: 40, r: [16, 50], s: [0.6, 1.1], cor: ['#a8a870', '#94a074'], some: true, chao: 0.8 }],
    nuvens: { n: 9, y: 16, dy: 26, s: 28, cor: '#ffc09c', base: '#b86a90', op: 0.8 },
    vida: { passaros: { cor: '#5a3458', ponta: '#46284a', n: 5, tam: 1.3, bate: 5 }, folhas: { cor: ['#e8c07c', '#d9a060', '#c98a5c'], n: 20, tam: 0.8 } },
  };

  M.cerejeiras = {
    ombro: 11, fundo: -9, pedraDe: 1, bruma: '#f0cfe0', brumaSol: '#ffe8d8', neblina: [42, 147, 30], sombra: '#5a4a84', neve: 12,
    perfil: (x, z, r) => mix(0, -9, pr(17, 48, r)) + ondula(x, z, r, 8) + 9 * pr(24, 60, r) * lado(x, z, 160, 30),
    picos: [{ a: 238, d: 124, r: 62, h: 44, liso: true }, ...coroa({ n: 10, d: 104, r: 42, h: 21, liso: true, s: 4, pula: [[238, 26]] })],
    cor: { chao: '#7faa84', chao2: '#94bc88', longe: '#8cb894', rocha: '#8c98cc', rocha2: '#7a88c0', neve: '#fff6fa' }, toques: ['#ffc8d8', '#a4cc98'],
    pinta(c, x, z, h, r, f, C) { if (r > 60 && anel(graus(x, z), 238) < 40) c.lerp(C.rocha, pr(1, 8, h)); },
    lagos: [{ x: polar(240, 52)[0], z: polar(240, 52)[1], r: 18, y: -8.4 }], agua: { raso: '#c4dcf0', fundo: '#7fb0dc', brilho: '#ffe8f4', forca: 0.4 },
    trilhas: [{ pts: [polar(230, 13), polar(222, 21), polar(234, 28), polar(226, 38)], larg: 1.5, cor: '#ecd4c4', beira: '#b8a0a8', luz: '#fff0e4' }],
    vila: vilaEm(206, 48, 7, ['#5f6a9c', '#6a5f90', '#54789c']),
    marcos(o, { altura }) { const [x, z] = polar(232, 35), y = altura(x, z) - 0.2, V = '#e0503c', W = '#b83c48'; for (const k of [-1.5, 1.5]) o.cano(0.17, 0.22, 3.6, V, W, { x: x + k, y, z, lados: 8 }); o.caixa(4.6, 0.32, 0.42, V, W, { x, y: y + 3.6, z }).caixa(3.7, 0.22, 0.26, V, W, { x, y: y + 2.8, z }).caixa(4.9, 0.12, 0.5, '#4a4468', '#4a4468', { x, y: y + 3.9, z });
      const [u, w] = polar(196, 42), b = altura(u, w) - 0.2; for (let j = 0; j < 4; j++) { const l = 2.6 - j * 0.42; o.caixa(l, 1.3, l, '#fff0e0', '#e0c4c8', { x: u, y: b + j * 1.9, z: w }); const q = l * 0.95, t = b + j * 1.9 + 1.25, P = [[-q, -q], [q, -q], [q, q], [-q, q]], v = []; for (let k = 0; k < 4; k++) { const A = P[k], B = P[(k + 1) % 4]; v.push(u + B[0], t, w + B[1], u + A[0], t, w + A[1], u, t + (j === 3 ? 1.6 : 0.95), w); } o.tris(v, '#5f6a9c', '#4a5488'); } },
    plantas: [{ t: 'cerejeira', n: 56, r: [17.5, 84], s: [0.9, 1.6], cor: ['#ffcfdf', '#ffb6cd', '#ffe4ed', '#ffc4d6'], mata: 0.36, chao: 1.7 }, { t: 'cerejeiraB', n: 52, r: [18, 84], s: [0.9, 1.6], cor: ['#ffd6e3', '#ffbfd3', '#ffecf2', '#ffaeca'], mata: 0.36, chao: 1.7, semente: 1.3 }, { t: 'shidare', n: 17, r: [17.5, 60], s: [1, 1.5], cor: ['#ffb4cf', '#ffcadd', '#ffa6c6'], mata: 0.36, chao: 1.5, semente: 2.7 }, { t: 'pinheiro', n: 40, r: [40, 92], s: [1, 1.7], cor: ['#6fae98', '#5f9c90'], mata: 0.45, mancha: 57 }, { t: 'pedra', n: 28, r: [15, 50], s: [0.5, 1.5], cor: ['#b4b0c8', '#9a96b4'], some: true, ladeira: 1.2 }, LEAL(460, ['#94c890', '#b0d8a0', '#80b484']), { t: 'flor', n: 220, r: [9.3, 26], s: [0.9, 1.4], cor: ['#ffd0de', '#ffffff', '#ff9fbe', '#ffe08a'], junto: 1.1, some: true }],
    nuvens: { n: 11, y: 14, dy: 28, s: 26, cor: '#fff6fa', base: '#d8bcdc' },
    vida: { folhas: { cor: ['#ffb8cc', '#ffd2de', '#ff9fbe'], n: 44, tam: 0.9 }, caindo: { cor: '#ffc4d6', n: 130, tam: 0.17, vel: 0.55 }, borboletaCor: ['#ffffff', '#ffb0c8', '#ffe08a'], passaros: { cor: '#ffffff', ponta: '#5a5480', n: 7, tam: 1.25, bate: 5 } },
  };

  M.lago = {
    margem: { rocha: 0.2, areia: '#a08c78', pedra: '#a8a6b8', pedras: 16, pedraCor: ['#b8b4c4', '#a09cb0'], juncos: 34, onda: 0.12, seca: 0.6, bichos: { aves: [{ dorso: '#5a6f8c', cabeca: '#3f7a62', peito: '#e8dccc', bico: '#ffc04c', ponta: '#46587a', tam: 0.95 }] } },
    ombro: 8, fundo: -2, yMar: -0.25, praia: 1, bruma: '#f0cfc8', brumaSol: '#ffe4b8', neblina: [42, 140, 24], sombra: '#3f5a6c', astro: { a: 236, alto: 8, tam: 2, cor: '#fff4cc', halo: 0.65 },
    perfil: (x, z, r) => 0.4 + pr(17, 60, r) * 5 + Math.max(0, ondula(x, z, r, 9, 0.05) + 1.4 * pr(16, 40, r)),
    picos: [...coroa({ n: 8, d: 112, r: 46, h: 15, liso: true, s: 7, y0: 0 }), { a: 74, d: 58, r: 12, h: 7, ilha: true, liso: true, y0: -2 }, { a: 118, d: 74, r: 17, h: 8, ilha: true, liso: true, y0: -2 }, { a: 38, d: 88, r: 20, h: 9, ilha: true, liso: true, y0: -2 }, { a: 96, d: 118, r: 40, h: 16, ilha: true, liso: true, y0: -2 }, { a: 55, d: 124, r: 34, h: 14, ilha: true, liso: true, y0: -2 }, { a: 140, d: 122, r: 34, h: 15, ilha: true, liso: true, y0: -2 }],
    cor: { chao: '#86a968', chao2: '#9cbc74', longe: '#7fa478', areia: '#dcccb0' }, toques: ['#b4d08c', '#6f9a5c'],
    agua: { raso: '#a4cfd4', fundo: '#5f94b8', brilho: '#ffeccc', forca: 0.45 },
    trilhas: [{ pts: [polar(232, 13), polar(240, 24), polar(228, 36), polar(240, 52)], larg: 1.5, cor: '#d8c09c', beira: '#9a9a78', luz: '#ecd8b8' }],
    vila: vilaEm(238, 42, 4, ['#a8444c', '#b8504c']),
    plantas: [{ t: 'pinheiro', n: 150, r: [18, 100], s: [0.9, 1.9], cor: ['#5f9c84', '#4f8c78', '#74ac88'], mata: 0.4, chao: 1.5, ladeira: 1 }, { t: 'copa', n: 54, r: [17.5, 70], s: [0.8, 1.4], cor: ['#c4d878', '#a8c868', '#e8c868'], mata: 0.42, mancha: 44, chao: 1.6 }, { t: 'junco', n: 60, r: [13, 30], s: [0.8, 1.4], cor: ['#a8c878', '#94b86c'], alto: 0.5, ladeira: 3 }, { t: 'pedra', n: 34, r: [14, 44], s: [0.4, 1.6], cor: ['#bcb8c4', '#a09cb0'], ladeira: 2, some: true }, LEAL(420, ['#a4c878', '#c0d888', '#8cb468'])],
    nuvens: { n: 10, y: 12, dy: 26, s: 28, cor: '#fff0e4', base: '#d8b0c0' },
    vida: { folhas: { cor: ['#c4d878', '#e8c868', '#a8c868'] }, passaros: { cor: '#5a5a84', ponta: '#46466c', n: 9, tam: 1.2, bate: 6 }, barcos: [{ a0: 40, a1: 128, d: 40, casco: '#a8444c', vela: '#fff4e4', tam: 1, dur: 150, fase: 0.5 }], fumaca: [vilaEm(238, 42, 4, ['#fff'])[1]].map(v => [v[0], 6.6, v[1]]) },
  };

  M.costa = {
    ombro: 8, fundo: 0, yMar: -0.25, pedraDe: 0.55, bruma: '#d8c4bc', brumaSol: '#ffdcae', neblina: [42, 147, 26], sombra: '#34506c', astro: { a: 240, alto: 6, tam: 2, cor: '#ffeec0', halo: 0.6 },
    perfil: (x, z, r) => 0.3 + pr(16, 34, r) * 3.4 + ondula(x, z, r, 7, 0.05) * 0.8 + pr(30, 90, r) * 6,
    picos: [{ a: 262, d: 96, r: 40, h: 17, liso: true, y0: 4 }, { a: 218, d: 104, r: 44, h: 20, liso: true, y0: 4 }, { a: 300, d: 110, r: 44, h: 18, liso: true, y0: 4 }, ...[[62, 40, 5, 8], [70, 46, 6, 12], [104, 52, 7, 13], [112, 44, 4, 7], [36, 60, 8, 14], [146, 56, 8, 12], [84, 84, 12, 17], [52, 96, 14, 16], [126, 100, 16, 20]].map(([a, d, r, h]) => ({ a, d, r, h, ilha: true, mesa: true, y0: -2.2 }))],
    cor: { chao: '#6f9880', chao2: '#88ac84', longe: '#84a888', rocha: '#8292b4', rocha2: '#64749c' }, toques: ['#a4c89c', '#5c866c'],
    agua: { raso: '#6fb8c4', fundo: '#2f6c98', forca: 0.7 },
    margem: { rocha: 0.34, areia: '#d9c6a8', pedra: '#8e9ab8', pedras: 46, pedraCor: ['#a3aecb', '#8391b2'], onda: 1, bichos: { siri: '#e8694c', aves: [{ dorso: '#a9b8d0', ponta: '#4a5270', bico: '#ffb43c', tam: 1.25 }, { dorso: '#2f3350', cabeca: '#2f3350', rosto: '#fff4ec', bico: '#ff7a3c', bicoAlto: 0.06, bicoLongo: 0.13, pe: '#ff8a4a', tam: 1.05, bate: 15, dur: 12 }] } }, // gaivota e papagaio-do-mar
    marcos(o, { altura }) { const [x, z] = polar(196, 40), y = altura(x, z) - 0.4; for (let j = 0; j < 4; j++) o.cano(1.0 - j * 0.12, 1.12 - j * 0.12, 1.9, j % 2 ? '#d9505c' : '#fff8f0', j % 2 ? '#b03c54' : '#d8ccd8', { x, y: y + j * 1.9, z, lados: 12 }); o.cano(0.9, 0.9, 0.22, '#3f4874', '#3f4874', { x, y: y + 7.6, z, lados: 12 }).cano(0.5, 0.5, 0.95, '#fff0b0', '#ffd070', { x, y: y + 7.8, z, lados: 10 }).cano(0.02, 0.8, 0.75, '#d9505c', '#b03c54', { x, y: y + 8.7, z, lados: 12 }).caixa(2.6, 1.8, 2, '#fff4ea', '#d8c8d0', { x: x + 2.6, y, z }).tris([[1.1, 1.7, -1.2], [1.1, 1.7, 1.2], [4.1, 1.7, 1.2], [1.1, 1.7, -1.2], [4.1, 1.7, 1.2], [4.1, 1.7, -1.2], [1.1, 1.7, 1.2], [2.6, 2.9, 0], [4.1, 1.7, 1.2], [4.1, 1.7, -1.2], [2.6, 2.9, 0], [1.1, 1.7, -1.2], [1.1, 1.7, -1.2], [2.6, 2.9, 0], [1.1, 1.7, 1.2], [4.1, 1.7, 1.2], [2.6, 2.9, 0], [4.1, 1.7, -1.2]].flatMap(v => [x + v[0], y + v[1], z + v[2]]), '#d9505c', '#b03c54'); },
    vila: vilaEm(256, 46, 5, ['#d9505c', '#4f7ca8', '#e0a04c']),
    plantas: [{ t: 'pinheiro', n: 90, r: [19, 90], s: [0.8, 1.5], cor: ['#5f9484', '#4f8478', '#74a488'], mata: 0.46, chao: 1.4 }, { t: 'pedra', n: 60, r: [14, 60], s: [0.6, 2.3], cor: ['#94a2c0', '#7a88ac', '#aab4cc'], ladeira: 2 }, LEAL(520, ['#a8cc94', '#c4d89c', '#88b488']), { t: 'flor', n: 160, r: [9.3, 28], s: [0.9, 1.4], cor: ['#c8a4e8', '#e8b8e0', '#ffffff'], junto: 1.1, some: true }],
    nuvens: { n: 12, y: 12, dy: 28, s: 28, cor: '#f4e4e0', base: '#8c9cc4' },
    vida: { passaros: { cor: '#ffffff', ponta: '#8c9cb8', n: 10, bate: 7 }, folhas: false, barcos: [{ a0: 30, a1: 140, d: 70, casco: '#d9505c', vela: '#fff0dc', tam: 1.6, dur: 190, fase: 0.4 }] },
  };

  M.vulcao = {
    ombro: 12, fundo: -6, pedraDe: 0.9, bruma: '#c85a58', brumaSol: '#ff9c60', neblina: [42, 140, 34], sombra: '#1c1434', astro: { a: 238, alto: 12, tam: 0, cor: '#ff8a4a', halo: 0.7 },
    perfil: (x, z, r) => mix(0, -6, pr(17, 46, r)) + ondula(x, z, r, 8, 0.06),
    picos: [{ a: 240, d: 96, r: 58, h: 44, cratera: 0.8 }, ...coroa({ n: 9, d: 112, r: 40, h: 22, s: 11, pula: [[240, 30]] })],
    cor: { chao: '#6f5f74', chao2: '#7f6878', longe: '#64506c', rocha: '#54405f', rocha2: '#443352', a: '#5f7a5c' }, toques: ['#8f7888', '#574860'],
    pinta(c, x, z, h, r, f, C) { c.lerp(C.a, pr(0.52, 0.7, soma(x * 0.08, z * 0.08, 19)) * 0.55 * (1 - pr(40, 60, r))); if (anel(graus(x, z), 240) < 26 && h > 30) c.lerp(tmp.set('#ffb04a'), 0.8); },
    rios: [{ larg: 2.6, n: 40, pts: [[...polar(238, 86), 15], [...polar(235, 74), 4], [...polar(240, 62), -2.5], [...polar(230, 50), -5.4], [...polar(212, 46), -5.8], [...polar(196, 56), -6], [...polar(188, 80), -6.4]] }, { larg: 2, n: 36, pts: [[...polar(246, 86), 14], [...polar(252, 74), 3], [...polar(262, 62), -3.4], [...polar(280, 54), -5.6], [...polar(300, 62), -6]] }],
    lagos: [{ x: polar(262, 40)[0], z: polar(262, 40)[1], r: 6, y: -5.2 }], agua: { raso: '#ff7a34', fundo: '#ffc04a', brilho: '#fff0a0', forca: 0.8 },
    plantas: [{ t: 'pedra', n: 110, r: [15, 74], s: [0.5, 2.4], cor: ['#7a6888', '#5f5070', '#8f7a94'], ladeira: 1.6 }, { t: 'tufo', n: 220, r: [9.6, 42], s: [0.5, 1], cor: ['#a87a6c', '#8a9464', '#c08a60'], ladeira: 1.1 }, { t: 'moita', n: 44, r: [20, 62], s: [0.6, 1.2], cor: ['#7f9a68', '#94a066', '#6f8c70'], mata: 0.5 }],
    nuvens: { n: 9, y: 20, dy: 22, s: 28, cor: '#e8806c', base: '#5f2f58', op: 0.85 },
    vida: { folhas: false, caindo: { cor: '#ffb35c', n: 90, tam: 0.1, vel: -0.55, sempre: 0.35, brilha: true }, passaros: { cor: '#2f2048', ponta: '#241838', n: 7 }, fumaca: [flutua(240, 96, 30)], fumacaCor: '#f0a898', fumacaTam: 5.5 },
  };

  const mesaCor = camadas(['#c96f50', '#e59a6c', '#d98058', '#f0bc8c', '#c4674c', '#e8a678'], 1.9);
  M.canion = {
    face: 0.3,
    ombro: 12, fundo: -17, bruma: '#d8c4d4', brumaSol: '#ffd8b0', neblina: [50, 190, 30], sombra: '#7a4668',
    perfil(x, z, r) { const q = -17 * pr(19, 40, r) * (1 - 0.94 * Math.max(lado(x, z, 40, 60), lado(x, z, 140, 26))), g = 5.4, n = (q + ondula(x, z, r, 5)) / g, i = Math.floor(n); return r < 20 ? q : mix(q, (i + pr(0.55, 0.95, n - i)) * g, pr(20, 26, r)); },
    picos: [{ a: 226, d: 70, r: 20, h: 28, mesa: true }, { a: 246, d: 92, r: 30, h: 27, mesa: true }, { a: 206, d: 90, r: 26, h: 31, mesa: true }, { a: 268, d: 66, r: 13, h: 25, mesa: true }, { a: 288, d: 84, r: 26, h: 29, mesa: true }, { a: 316, d: 96, r: 34, h: 26, mesa: true }, { a: 350, d: 104, r: 34, h: 32, mesa: true }, { a: 30, d: 108, r: 36, h: 30, mesa: true }, { a: 74, d: 100, r: 30, h: 33, mesa: true }, { a: 112, d: 108, r: 36, h: 28, mesa: true }, { a: 158, d: 88, r: 28, h: 32, mesa: true }, { a: 184, d: 74, r: 18, h: 26, mesa: true }],
    cor: { chao: '#d9966a', chao2: '#e6a878', longe: '#de9c70', a: '#8fa870' }, toques: ['#f0bc8c', '#b8704c'],
    pinta(c, x, z, h, r, f, C) { if (h < -1.2) mesaCor(c, x, z, h, pr(-1, -2.6, h) || 1); else if (r > 45) mesaCor(c, x, z, h, pr(45, 55, r)); if (h < -14) c.lerp(C.a, pr(-14, -16.4, h) * 0.75); },
    rios: [{ larg: 4.4, n: 60, pts: [[...polar(196, 110), -16.4], [...polar(204, 62), -16.8], [...polar(226, 47), -17], [...polar(254, 46), -17], [...polar(276, 56), -17.2], [...polar(302, 62), -17.4], [...polar(326, 70), -17.6], [...polar(334, 120), -17.8]] }], agua: { raso: '#8fd8cc', fundo: '#3f9cb0', forca: 0.4 },
    plantas: [{ t: 'cacto', n: 46, r: [16, 80], s: [0.6, 1.4], cor: ['#74ae84', '#64a078'], chao: 0.8 }, { t: 'moita', n: 90, r: [15.5, 76], s: [0.5, 1.2], cor: ['#a4b080', '#8ca478', '#b8b88a'], chao: 0.8 }, { t: 'pedra', n: 56, r: [15, 70], s: [0.5, 2.1], cor: ['#d98a68', '#e8ac80', '#c4705a'], ladeira: 1.6 }, { t: 'tufo', n: 150, r: [9.6, 34], s: [0.5, 1], cor: ['#d8c080', '#a8b888', '#c4a468'] }, { t: 'copa', n: 40, r: [40, 70], s: [0.8, 1.3], cor: ['#8cb06c', '#a4c078'], alto: -12, some: true }],
    nuvens: { n: 9, y: 18, dy: 30, s: 25 },
    vida: { passaros: { cor: '#6a4438', ponta: '#523430', n: 4, tam: 1.6, bate: 4 }, folhas: { cor: ['#d8c080', '#c4a468'], n: 18, tam: 0.8 }, balao: { cor: ['#3f9cb0', '#ffe4b0', '#e8704c'], d: 62, y: 5 } },
  };

  // telhado de quatro águas e torre, para os marcos
  const quatro = (o, x, y, z, l, p, h, c, c0 = c) => { const P = [[-l, -p], [l, -p], [l, p], [-l, p]], v = []; for (let k = 0; k < 4; k++) { const A = P[k], B = P[(k + 1) % 4]; v.push(x + B[0], y, z + B[1], x + A[0], y, z + A[1], x, y + h, z); } o.tris(v, c, c0); };
  const pagode = (o, x, y, z, n, telha, parede = '#fff0e0') => { for (let j = 0; j < n; j++) { const l = 2.8 - j * 0.42; o.caixa(l, 1.3, l, parede, '#d8bcb8', { x, y: y + j * 1.9, z }); quatro(o, x, y + j * 1.9 + 1.2, z, l * 0.98, l * 0.98, j === n - 1 ? 1.8 : 1, telha); } o.cano(0.05, 0.08, 1.2, '#ffd070', '#d8a04c', { x, y: y + n * 1.9 + 0.8, z, lados: 5 }); };
  const cupula = (o, x, y, z, r, c, c0) => o.por(new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y, z), c, c0);

  M.bambuzal = {
    margem: { rocha: 0.3, areia: '#97a084', pedra: '#8c9a94', pedras: 14, pedraCor: ['#a4b0a4', '#8c9890'], juncos: 14, onda: 0.05, seca: 0.4 },
    ombro: 10, fundo: 0, yMar: -0.25, bruma: '#d4ecc4', brumaSol: '#fff6cc', neblina: [24, 72, 30], sombra: '#2f5a4c',
    perfil: (x, z, r) => pr(17, 60, r) * 6 + ondula(x, z, r, 9, 0.05) + 1.5 * pr(16, 34, r) - 7 * pr(16, 42, r) * lado(x, z, 236, 24),
    picos: coroa({ n: 11, d: 92, r: 40, h: 27, liso: true, s: 21, y0: 0 }),
    cor: { chao: '#8cb06e', chao2: '#a4c47c', longe: '#7fae74' }, toques: ['#b8d88c', '#749c5c'], agua: { raso: '#8fccb8', fundo: '#5fa49c', forca: 0.35 },
    trilhas: [{ pts: [polar(236, 13), polar(228, 20), polar(240, 28), polar(232, 40), polar(244, 54)], larg: 1.7, cor: '#dccfae', beira: '#9aa07c', luz: '#f0e8cc' }],
    marcos(o, { altura }) { const [x, z] = polar(226, 46), y = altura(x, z) - 0.3; pagode(o, x, y, z, 5, '#4f6a78'); for (const d of [19, 23, 27]) { const [u, w] = polar(d === 23 ? 230 : 233, d), b = altura(u, w) - 0.2; for (const k of [-1.3, 1.3]) o.cano(0.15, 0.19, 3.1, '#e8583c', '#b83c40', { x: u + k, y: b, z: w, lados: 7 }); o.caixa(3.9, 0.28, 0.36, '#e8583c', '#b83c40', { x: u, y: b + 3.1, z: w }).caixa(3.1, 0.18, 0.22, '#e8583c', '#b83c40', { x: u, y: b + 2.45, z: w }).caixa(4.1, 0.1, 0.42, '#3f4058', '#3f4058', { x: u, y: b + 3.36, z: w }); } },
    livre: (x, z) => lado(x, z, 232, 11) > 0.5 && Math.hypot(x, z) < 46,
    plantas: [{ t: 'bambu', n: 100, r: [17.5, 56], s: [0.8, 1.35], cor: ['#94cc72', '#7fb85e', '#a8d680', '#b8dc84'], mata: 0.3, chao: 1.4, ladeira: 1 }, { t: 'copa', n: 80, r: [40, 96], s: [1.1, 2], cor: ['#8cc48c', '#a4d090', '#7ab488'], mata: 0.35, mancha: 63 }, { t: 'pedra', n: 40, r: [13, 40], s: [0.4, 1.4], cor: ['#a8b8a4', '#8fa494'], ladeira: 1.6, some: true }, LEAL(480, ['#a8d480', '#c0e090', '#8cbc6c'])],
    nuvens: { n: 9, y: 22, dy: 24, s: 24, op: 0.7, cor: '#f8fce8', base: '#cfe4cc' },
    vida: { folhas: { cor: ['#a8d480', '#d8e88c', '#7fb85e'], n: 40, tam: 0.9, pausa: [10, 20] }, passaros: { cor: '#ffffff', ponta: '#4a5a64', n: 5, tam: 1.3, bate: 4.5 } },
  };

  M.baia = {
    ombro: 8, fundo: 0, yMar: -0.25, bruma: '#ecd8d0', brumaSol: '#ffe8bc', neblina: [46, 170, 28], sombra: '#54547c', astro: { a: 244, alto: 14, tam: 1.8, cor: '#fff6d8', halo: 0.5 },
    perfil: (x, z, r) => 0.3 + pr(17, 58, r) * 11 * (0.55 + 0.6 * lado(x, z, 262, 50)) + ondula(x, z, r, 6),
    picos: [...coroa({ n: 7, d: 116, r: 46, h: 20, liso: true, s: 31, y0: 5 }), { a: 58, d: 92, r: 34, h: 13, ilha: true, liso: true, y0: -2 }, { a: 92, d: 100, r: 36, h: 17, ilha: true, liso: true, y0: -2 }, { a: 126, d: 94, r: 34, h: 14, ilha: true, liso: true, y0: -2 }],
    cor: { chao: '#b8ac80', chao2: '#a8b47c', longe: '#a4b080' }, toques: ['#d8cca0', '#98905f'], agua: { raso: '#7fc0d0', fundo: '#3f80b8', brilho: '#fff0d0', forca: 0.55 },
    trilhas: [{ pts: [polar(238, 13), polar(246, 22), polar(236, 32), polar(250, 44)], larg: 1.9, cor: '#e8d8bc', beira: '#a8987c', luz: '#fff0d8' }],
    vila: Array.from({ length: 30 }, (_, j) => { const a = 222 + (j * 37 % 88), d = 27 + (j % 5) * 6.4 + acaso(j, 3) * 3, [x, z] = polar(a, d); return [x, z, acaso(j, 9) * 0.5 - 0.25, 1 + acaso(j, 8) * 0.4, ['#e08058', '#d06c50', '#e8946a', '#c86050'][j % 4]]; }),
    marcos(o, { altura }) { const [x, z] = polar(254, 47), y = altura(x, z) - 0.2; igreja(o, x, y, z, '#d06c50'); const [u, w] = polar(232, 54), b = altura(u, w) - 0.2; o.caixa(1.7, 9, 1.7, '#efe4dc', '#c4b0b4', { x: u, y: b, z: w }).caixa(2, 0.4, 2, '#fff6ea', '#e0d0cc', { x: u, y: b + 7, z: w }).caixa(1.2, 1.6, 1.2, '#efe4dc', '#d8c8c4', { x: u, y: b + 9, z: w }); cupula(o, u, b + 10.6, w, 0.75, '#e08058', '#c86050'); },
    plantas: [{ t: 'copa', n: 70, r: [18, 96], s: [0.8, 1.5], cor: ['#a4bc84', '#8cac74', '#bcc890'], mata: 0.38, chao: 1.6 }, { t: 'cipreste', n: 44, r: [20, 80], s: [0.8, 1.4], cor: ['#6f9c74', '#5f8c6c'], chao: 0.9 }, { t: 'pedra', n: 24, r: [14, 32], s: [0.4, 1.3], cor: ['#ecdccc', '#c8b4b0'], ladeira: 2, some: true }, LEAL(340, ['#b8c478', '#a4b86c', '#d0cc88'])],
    nuvens: { n: 11, y: 14, dy: 28, s: 26, cor: '#fff6ee', base: '#dcc0cc' },
    vida: { passaros: { cor: '#ffffff', ponta: '#8c98b8', n: 9, bate: 7 }, folhas: { cor: ['#a4bc84', '#8fa0f0', '#ffffff'], n: 24 }, barcos: [{ a0: 24, a1: 156, d: 36, casco: '#a85848', vela: '#ffd98a', tam: 1.1, dur: 150, fase: 0.42 }, { a0: 150, a1: 20, d: 60, casco: '#3f8fb0', vela: '#fff0dc', tam: 1.4, dur: 210, fase: 0.3 }] },
  };

  M.outono = {
    semFaixa: true, ombro: 12, fundo: -4, bruma: '#e4d4c0', brumaSol: '#ffdca4', neblina: [40, 127, 32], sombra: '#5a4058', astro: { a: 232, alto: 13, tam: 1.8, cor: '#fff2cc', halo: 0.55 },
    perfil: (x, z, r) => mix(0, -4, pr(17, 46, r)) + ondula(x, z, r, 6, 0.045),
    picos: coroa({ n: 9, d: 122, r: 44, h: 10, liso: true, s: 41 }),
    cor: { chao: '#a8a45c', chao2: '#bcae60', longe: '#a4a45c' }, toques: ['#f0a848', '#e07848', '#f4cc5c', '#8c8c4c'],
    lagos: [{ x: polar(236, 40)[0], z: polar(236, 40)[1], r: 13, y: -4.1 }], agua: { raso: '#a8c8cc', fundo: '#6f9cb4', brilho: '#fff0d4', forca: 0.35 },
    trilhas: [{ pts: [polar(226, 13), polar(214, 22), polar(222, 32), polar(208, 46), polar(222, 60)], larg: 2, cor: '#e8d0a4', beira: '#a88c5c', luz: '#f8e8c4' }, { pts: [polar(250, 13), polar(262, 24), polar(254, 36), polar(268, 52)], larg: 2, cor: '#e8d0a4', beira: '#a88c5c', luz: '#f8e8c4' }],
    marcos(o, { altura }) { // silhueta da cidade ao fundo: prédios, torre do relógio e a roda
      for (let j = 0; j < 30; j++) { const [x, z] = polar(196 + j * 3.1, 88 + acaso(j, 2) * 14), h = 5 + acaso(j, 4) * 8, l = 2.6 + acaso(j, 5) * 2.4; o.caixa(l, h, l, ['#d8b49c', '#c8a4a0', '#e4c8ac'][j % 3], '#a08c98', { x, y: altura(x, z) - 0.5, z, ry: 0.4 }); if (j % 3 === 0) quatro(o, x, altura(x, z) - 0.5 + h, z, l * 0.55, l * 0.55, 1.6, '#8c7c94'); }
      const [x, z] = polar(228, 80), y = altura(x, z) - 0.5; o.caixa(2.8, 17, 2.8, '#ecd0a0', '#b8988c', { x, y, z }).caixa(3.3, 3.4, 3.3, '#f4dcb0', '#d8b894', { x, y: y + 14, z }); quatro(o, x, y + 17.4, z, 1.65, 1.65, 4.6, '#6f7c94'); o.por(new THREE.CylinderGeometry(1.15, 1.15, 3.5, 14).rotateX(Math.PI / 2).translate(x, y + 15.7, z), '#fffaf0', '#fffaf0').por(new THREE.CylinderGeometry(1.15, 1.15, 3.5, 14).rotateZ(Math.PI / 2).translate(x, y + 15.7, z), '#fffaf0', '#fffaf0');
      const [u, w] = polar(252, 84), b = altura(u, w); o.por(new THREE.TorusGeometry(8, 0.28, 5, 26).rotateY(-0.35).translate(u, b + 9, w), '#f4f0f0', '#c8bcc8'); for (let j = 0; j < 6; j++) o.por(new THREE.BoxGeometry(16, 0.12, 0.12).rotateZ(j * Math.PI / 6).rotateY(-0.35).translate(u, b + 9, w), '#e4dce0'); for (const k of [-1, 1]) o.por(new THREE.BoxGeometry(0.4, 10, 0.4).rotateZ(k * 0.3).rotateY(-0.35).translate(u + k * 1.4, b + 4.4, w + 0.4), '#d8ccd4'); },
    plantas: [{ t: 'copa', n: 140, r: [18, 84], s: [0.9, 1.9], cor: ['#f0a040', '#e8843c', '#f4c04c', '#d85c44', '#ecb048', '#c84c48'], mata: 0.36, chao: 1.8 }, { t: 'moita', n: 50, r: [15.5, 44], s: [0.6, 1.2], cor: ['#c8904c', '#a4984c', '#d87848'], some: true, chao: 0.9 }, LEAL(480, ['#c8b864', '#b4b05c', '#dcc470']), { t: 'flor', n: 90, r: [9.3, 24], s: [0.8, 1.2], cor: ['#f0a848', '#ffffff', '#d86c5c'], junto: 1.1, some: true }],
    nuvens: { n: 11, y: 16, dy: 26, s: 27, cor: '#fffaf0', base: '#d8c4c4' },
    vida: { folhas: { cor: ['#f0a040', '#e8743c', '#f4c04c', '#d85c44'], n: 50, tam: 1.1, pausa: [9, 20] }, caindo: { cor: '#f0a048', n: 90, tam: 0.2, vel: 0.5 }, passaros: { cor: '#4a4460', ponta: '#38344c', n: 9 } },
  };

  M.salar = {
    ombro: 5, oceano: true, yMar: -0.35, fundo: -2, praia: 0.6, bruma: '#d08cc0', brumaSol: '#ffb4c8', neblina: [42, 132, 30], sombra: '#3f4488', astro: { a: 248, alto: 15, tam: 2.1, cor: '#fff6e0', halo: 0.5 }, estrelas: 900, via: true, nuvens: { n: 6, y: 5, dy: 6, s: 34, cor: '#b480c4', base: '#7058a8', op: 0.7 },
    perfil: (x, z, r) => mix(-0.02, -1.6, pr(16.5, 21, r + (soma(x * 0.12, z * 0.12, 6) - 0.5) * 9)),
    picos: [...coroa({ n: 10, d: 118, dd: 8, r: 34, h: 16, s: 51 }), { a: 222, d: 52, r: 10, h: 5.5, liso: true }, { a: 300, d: 60, r: 8, h: 4.4, liso: true }],
    cor: { chao: '#8c9ed4', chao2: '#a0aee0', longe: '#6c74b8', rocha: '#6864a8', areia: '#d8dcff' }, toques: ['#c8d4ff', '#7484c0'], agua: { raso: '#a8a0e0', fundo: '#6a68b8', brilho: '#ffe8f4', forca: 0.35 },
    plantas: [{ t: 'cacto', n: 16, r: [46, 64], s: [0.8, 1.4], cor: ['#6a8ca8'], baixo: 0.6, fixo: true }, { t: 'pedra', n: 40, r: [14, 24], s: [0.3, 0.9], cor: ['#e4e8ff', '#c4ccf8'], ladeira: 2, some: true }],
    vida: { folhas: false, passaros: { cor: '#ffb4cc', ponta: '#e87ca4', n: 9, tam: 1.3, bate: 4.5 }, luzCor: '#cfe0ff' },
  };

  M.atol = {
    margem: { areia: '#fdf0cc', onda: 0.7, seca: 1.4, bichos: { siri: '#ff8a5c', aves: [{ dorso: '#ffffff', ponta: '#e4ecf8', bico: '#3a3f60', tam: 1 }] }, pedras: 9, pedraCor: ['#e4d4bc', '#d0bcac'] },
    ombro: 5, fundo: 0, yMar: -0.25, praia: 2.4, bruma: '#b4e8f0', brumaSol: '#fff8dc', neblina: [48, 178, 32], sombra: '#6a6a7c',
    perfil: (x, z, r) => 0.35 + pr(18, 40, r) * 2.4 + Math.max(0, ondula(x, z, r, 6, 0.06)) + pr(40, 66, r) * 6 * lado(x, z, 262, 60),
    picos: [{ a: 246, d: 84, r: 40, h: 34, y0: 1 }, { a: 270, d: 98, r: 42, h: 25, y0: 1 }, { a: 222, d: 92, r: 36, h: 20, y0: 1, liso: true }, { a: 300, d: 104, r: 40, h: 18, y0: 1, liso: true }, ...[[70, 46, 9], [48, 62, 12], [112, 58, 11], [92, 82, 14], [134, 80, 13], [28, 88, 14]].map(([a, d, r]) => ({ a, d, r, h: 4.2, ilha: true, liso: true, y0: -2.3 }))],
    cor: { chao: '#eed6a0', chao2: '#f6e4b8', longe: '#74c47c', rocha: '#6fa088', rocha2: '#5c8c80', areia: '#fbeec8' }, toques: ['#fff4d4', '#dcc088'],
    pinta(c, x, z, h, r, f, C) { c.copy(C.chao).lerp(C.longe, pr(1.3, 2.5, h + (soma(x * 0.12, z * 0.12, 15) - 0.5) * 1.8)); }, agua: { raso: '#8cf4e4', fundo: '#22a4d8', forca: 0.55 },
    marcos(o) { for (let j = 0; j < 4; j++) { const [x, z] = polar(136 + j * 7, 33 + j * 1.5); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.cano(0.08, 0.08, 2.2, '#b48860', '#7a5a50', { x: x + a, y: -1.4, z: z + b, lados: 5 }); o.caixa(2.9, 0.18, 2.9, '#c89c6c', '#a07858', { x, y: 0.7, z }).caixa(2, 1.3, 2, '#e4c08c', '#c09468', { x, y: 0.86, z }); quatro(o, x, 1.95, z, 1.7, 1.7, 1.7, '#d8b070', '#a87c50'); } },
    plantas: [{ t: 'palmeira', n: 62, r: [16.5, 92], s: [0.85, 1.4], cor: ['#74c890', '#64b880', '#94d488'], chao: 1.3, baixo: 0.25, ladeira: 1.2 }, { t: 'copa', n: 70, r: [30, 96], s: [0.9, 1.8], cor: ['#6cc07c', '#5cb074', '#8ccc80'], baixo: 2.2, mata: 0.36, ladeira: 1 }, { t: 'pedra', n: 24, r: [14, 34], s: [0.3, 1.1], cor: ['#e8d8c8', '#ccb8b4'], ladeira: 2, some: true }, { ...LEAL(200, ['#a4dc84', '#bce494']), mata: 0.48 }, { t: 'flor', n: 90, r: [9.5, 28], s: [1, 1.5], cor: ['#ff8fa8', '#ffb050', '#ffffff'], mata: 0.45, some: true }],
    nuvens: { n: 11, y: 10, dy: 28, s: 28 },
    vida: { passaros: { cor: '#ffffff', ponta: '#a4b8cc', n: 7, bate: 7 }, folhas: { cor: ['#ff9cb4', '#ffc070', '#a4dc84'], n: 24 }, barcos: [{ a0: 20, a1: 150, d: 42, casco: '#e87848', vela: '#fff4dc', tam: 1.2, dur: 150, fase: 0.42 }] },
  };

  M.aurora = {
    margem: { rocha: 0.3, areia: '#c4cfe8', pedra: '#7484ac', pedras: 34, pedraCor: ['#8c9cc4', '#7484ac'], onda: 0.6, bichos: { aves: [{ dorso: '#a9b8d0', ponta: '#4a5270', bico: '#ffb43c', tam: 1.25 }] } },
    ombro: 7, fundo: 0, yMar: -0.25, neve: -20, pedraDe: 0.8, bruma: '#4f8ca4', brumaSol: '#7fc4b8', neblina: [42, 155, 26], sombra: '#33508c', estrelas: 420, nuvens: false, astro: { a: 236, alto: 10, tam: 0, cor: '#7ff0c0', halo: 0.35 },
    perfil: (x, z, r) => 0.35 + pr(17, 50, r) * 7 + ondula(x, z, r, 7),
    picos: [...coroa({ n: 7, d: 98, r: 42, h: 33, s: 61, y0: 2 }), ...[[62, 90, 30, 26], [84, 104, 34, 32], [108, 92, 30, 28], [36, 96, 32, 30], [134, 92, 30, 27], [74, 46, 7, 7], [122, 52, 9, 8]].map(([a, d, r, h]) => ({ a, d, r, h, ilha: true, y0: -2.4 }))],
    cor: { chao: '#b8c8ec', chao2: '#a4b6e2', longe: '#a8bce8', rocha: '#5a70a8', rocha2: '#485c94', neve: '#e4eeff' }, toques: ['#dce8ff', '#94a8dc'], agua: { raso: '#6fa8c4', fundo: '#2f5c8c', brilho: '#a8ffe4', espuma: '#d8fff4', forca: 0.5 },
    vila: [...vilaEm(248, 28, 4, ['#e05c54', '#d8504c']), ...vilaEm(206, 36, 3, ['#e05c54', '#e8b04c'])],
    plantas: [{ t: 'pinheiro-neve', n: 110, r: [18, 84], s: [0.8, 1.5], cor: ['#dce8ff', '#c4d8f4', '#b4ccec'], mata: 0.42, chao: 1.4, ladeira: 1 }, { t: 'pedra', n: 50, r: [13.6, 50], s: [0.5, 2], cor: ['#7f92c0', '#6a7cb0', '#e0eaff'], ladeira: 2 }],
    extra({ cena, C }) { if (!C.aurora) return null; const g = new THREE.Group(), l = C.aurora(g); g.scale.setScalar(1.9); g.position.set(-1, -13, -2); cena.add(g); for (const o of l) o.frustumCulled = false; return t => l.forEach((o, j) => { o.position.x = Math.sin(t * 0.12 + j * 2) * 3; o.material.opacity = 0.7 + Math.sin(t * 0.4 + j * 1.6) * 0.22; }); },
    vida: { caindo: { cor: '#ffffff', n: 180, tam: 0.11, vel: 0.7, sempre: 0.2 }, folhas: false, borboletas: false, vagalumes: false, passaros: { cor: '#dce8ff', ponta: '#8ca4d4', n: 7 }, barcos: [{ a0: 40, a1: 130, d: 34, casco: '#e05c54', vela: '#dcecff', tam: 1, dur: 160, fase: 0.45 }], fumaca: [vilaEm(248, 28, 4, ['#fff'])[0]].map(v => [v[0], 6.4, v[1]]), fumacaCor: '#c4d8f0' },
  };

  M.brumas = {
    margem: { rocha: 0.3, areia: '#8c90a0', pedra: '#747ca0', pedras: 34, pedraCor: ['#94a0bc', '#7c88a8'], onda: 0.2, seca: 0.6, juncos: 12, bichos: { aves: [{ dorso: '#8c9cb8', ponta: '#4a5474', peito: '#e4e8f0', bico: '#f0b450', bicoLongo: 0.3, pe: '#8a7a6a', tam: 1.5, bate: 4 }] } },
    ombro: 6, fundo: 0, yMar: -0.25, praia: 0.9, bruma: '#a8aed8', brumaSol: '#dcd4ec', neblina: [26, 85, 22], sombra: '#2c3868', astro: { a: 250, alto: 16, tam: 3, cor: '#fff6e0', halo: 0.6 }, estrelas: 260,
    perfil: (x, z, r) => 0.4 + pr(16, 44, r) * 3 + Math.max(0, ondula(x, z, r, 7)),
    picos: [...coroa({ n: 12, d: 106, dd: 14, r: 46, h: 24, liso: true, s: 71 }).map(p => ({ ...p, ilha: true, y0: -2.5 })), { a: 226, d: 46, r: 15, h: 9, ilha: true, liso: true, y0: -2.4 }, { a: 284, d: 52, r: 13, h: 7, ilha: true, liso: true, y0: -2.4 }, { a: 128, d: 50, r: 14, h: 7, ilha: true, liso: true, y0: -2.4 }, { a: 178, d: 60, r: 17, h: 9, ilha: true, liso: true, y0: -2.4 }],
    cor: { chao: '#64866f', chao2: '#7c9a78', longe: '#6c8c80', rocha: '#7c88ac', areia: '#8c94a8' }, toques: ['#94b094', '#50705f'], agua: { raso: '#7f94bc', fundo: '#465c94', brilho: '#eef0ff', forca: 0.4 },
    marcos(o, { altura }) { const [x, z] = polar(226, 45), y = altura(x, z) - 0.8, p = '#a4a8c4', q = '#6c7094'; const torre = (a, b, r, h) => { o.cano(r, r * 1.08, h, p, q, { x: x + a, y, z: z + b, lados: 10 }); for (let j = 0; j < 6; j++) { const k = j / 6 * Math.PI * 2; o.caixa(r * 0.5, 0.6, r * 0.5, p, q, { x: x + a + Math.cos(k) * r * 0.85, y: y + h, z: z + b + Math.sin(k) * r * 0.85, ry: -k }); } o.caixa(0.35, 0.7, 0.3, '#ffd98a', '#ffc46b', { x: x + a + r * 0.55, y: y + h * 0.62, z: z + b + r * 0.82, ry: 0.6 }); }; o.caixa(6, 3.4, 4, p, q, { x, y, z }); torre(-3, 2, 1.3, 6.4); torre(3, 2, 1.1, 5); torre(2.4, -2, 1.7, 8.2); torre(-3, -2, 1, 4.4); },
    plantas: [{ t: 'pinheiro', n: 130, r: [15.5, 100], s: [0.8, 1.7], cor: ['#5a8c84', '#4c7c7c', '#6c9c8c'], mata: 0.34, chao: 1.4, ladeira: 1 }, { t: 'pedra', n: 50, r: [13.6, 50], s: [0.5, 1.8], cor: ['#8f9ab8', '#7c86a8'], ladeira: 2 }, LEAL(420, ['#8cac8c', '#a4bc94', '#74987c']), { t: 'junco', n: 50, r: [13, 24], s: [0.7, 1.2], cor: ['#94ac8c', '#a8b894'], alto: 0.4, ladeira: 3, some: true }],
    nuvens: { n: 9, y: 4, dy: 12, s: 32, cor: '#ccd0ec', base: '#8c94c4', op: 0.55 },
    vida: { folhas: { cor: ['#94ac8c', '#c4bcdc'], n: 22 }, passaros: { cor: '#2c3460', ponta: '#20284c', n: 7 }, luzCor: '#ffe8a8' },
  };

  M.cafezal = {
    ombro: 11, fundo: -8, bruma: '#cfe2ea', brumaSol: '#ffecc8', neblina: [44, 155, 32], sombra: '#3a4a58',
    perfil: (x, z, r) => mix(0, -8, pr(17, 50, r)) + ondula(x, z, r, 13, 0.038) + 9 * pr(22, 60, r) * lado(x, z, 280, 34),
    picos: coroa({ n: 13, d: 108, dd: 20, r: 48, h: 27, liso: true, s: 81 }),
    cor: { chao: '#8fb45c', chao2: '#a8c468', longe: '#8cb860', a: '#5c9850', b: '#b8784c' }, toques: ['#bcd47c', '#74984c'],
    pinta(c, x, z, h, r, f, C) { const u = x * 0.05 + 3, v = z * 0.05 + 7, q = ruido(u, v, 82); if (q < 0.4) return; const k = pr(18, 25, r) * pr(0.4, 0.45, q); if (f) c.lerp(C.b, k * 0.6).lerp(C.a, k * pr(0.2, 0.6, Math.sin((h * 1.1 + q * 9) * Math.PI) * 0.5 + 0.5)); else c.lerp(C.a, k * 0.7); },
    trilhas: [{ pts: [polar(232, 13), polar(222, 23), polar(236, 33), polar(224, 46), polar(236, 60)], larg: 1.8, cor: '#d08c60', beira: '#a87458', luz: '#e4a878' }],
    vila: [...vilaEm(228, 58, 4, ['#d0704c', '#c0604c']), ...vilaEm(306, 40, 2, ['#d0704c'])],
    lagos: [{ x: polar(252, 44)[0], z: polar(252, 44)[1], r: 9, y: -7.4 }], agua: { raso: '#a4d4cc', fundo: '#5fa0b8', forca: 0.35 },
    marcos(o, { altura }) { const [x, z] = polar(220, 55); igreja(o, x, altura(x, z) - 0.2, z, '#d0704c'); },
    plantas: [{ t: 'moita', n: 170, r: [18, 52], s: [0.7, 1], cor: ['#4f9450', '#5fa458', '#458a4c'], onde: (x, z, h) => ruido(x * 0.05 + 3, z * 0.05 + 7, 82) > 0.46, junto: 1.2 }, { t: 'copa', n: 80, r: [20, 92], s: [0.9, 1.7], cor: ['#74b060', '#64a058', '#ffd044', '#88bc68', '#74b060', '#c47cd0'], mata: 0.46, mancha: 85, chao: 1.6 }, LEAL(420, ['#b4d474', '#c8dc84', '#98c060']), { t: 'vaca', n: 5, r: [20, 38], s: [0.95, 1.15], cor: ['#ffffff'], fixo: true, onde: (x, z) => ruido(x * 0.05 + 3, z * 0.05 + 7, 82) < 0.4, chao: 0.9 }],
    nuvens: { n: 12, y: 14, dy: 32, s: 26 },
    vida: { folhas: { cor: ['#ffd044', '#a4cc6c', '#ffe07c'] }, passaros: { cor: '#f0c43c', ponta: '#3a7a5c', n: 6, tam: 0.9, bate: 11 }, fumaca: [vilaEm(228, 58, 4, ['#fff'])[0]].map(v => [v[0], -3, v[1]]) },
  };

  M.amazonia = {
    margem: { areia: '#ead6ac', onda: 0.12, seca: 0.9, juncos: 26, juncoCor: ['#94bc5c', '#6f9c4c'], pedras: 5, pedraCor: ['#a08878', '#8c7468'], bichos: { aves: [{ dorso: '#3f7fd8', ponta: '#2f5cb8', peito: '#ffc23c', cabeca: '#3f9ad8', rosto: '#fff4e4', bico: '#3a3448', bicoAlto: 0.06, bicoLongo: 0.1, rabo: 0.5, tam: 1.3, bate: 7 }] } },
    ombro: 7, fundo: 0, yMar: -0.25, praia: 0.7, bruma: '#e8a884', brumaSol: '#ffe09c', neblina: [42, 140, 24], sombra: '#2c3a48', astro: { a: 78, alto: 9, tam: 3, cor: '#fff2b8', halo: 0.75 },
    perfil: (x, z, r) => 0.4 + pr(17, 60, r) * 5 + Math.max(0, ondula(x, z, r, 6)),
    picos: [...coroa({ n: 5, d: 108, r: 46, h: 16, liso: true, s: 91, y0: 3 }), ...[[24, 84], [44, 96], [64, 92], [84, 100], [104, 94], [124, 98], [146, 86]].map(([a, d]) => ({ a, d, r: 30, h: 7.5, ilha: true, liso: true, y0: -2.3 })), { a: 100, d: 46, r: 9, h: 4.6, ilha: true, liso: true, y0: -2.3 }],
    cor: { chao: '#6a9c50', chao2: '#80b05c', longe: '#4f8c54', areia: '#c89468' }, toques: ['#94c46c', '#50803f'], agua: { raso: '#a48c74', fundo: '#4f6c80', brilho: '#ffe0a8', forca: 0.55 },
    trilhas: [{ pts: [polar(236, 13), polar(226, 22), polar(240, 32)], larg: 1.5, cor: '#c08c60', beira: '#7c7048', luz: '#d8a474' }],
    marcos(o) { for (let j = 0; j < 3; j++) { const [x, z] = polar(148 + j * 9, 24 + j * 4); for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]]) o.cano(0.08, 0.08, 2.4, '#a87850', '#6a4c44', { x: x + a, y: -1.2, z: z + b, lados: 5 }); o.caixa(2.5, 0.16, 2.5, '#b4845c', '#8c6450', { x, y: 1, z }).caixa(1.9, 1.3, 1.9, ['#e8a45c', '#6cb0a8', '#e8806c'][j], '#a87058', { x, y: 1.15, z }); quatro(o, x, 2.35, z, 1.6, 1.6, 1.5, '#c49c5c', '#94704c'); } },
    plantas: [{ t: 'copa', n: 190, r: [17.5, 108], s: [1.1, 2.4], cor: ['#5aa858', '#4a9850', '#74b860', '#3f8c54', '#8cc464'], mata: 0.2, chao: 1.8, ladeira: 1 }, { t: 'palmeira', n: 40, r: [17, 70], s: [1.1, 1.7], cor: ['#74bc68', '#5cac5c'], mata: 0.35, mancha: 93, chao: 1.2 }, { t: 'moita', n: 70, r: [14.5, 40], s: [0.8, 1.5], cor: ['#7cc05c', '#5ca454', '#a4d06c'], chao: 0.9 }, { t: 'junco', n: 60, r: [13, 28], s: [0.8, 1.4], cor: ['#94c464', '#a8d070'], alto: 0.5, ladeira: 3, some: true }, LEAL(280, ['#94cc64', '#74b454'])],
    nuvens: { n: 11, y: 10, dy: 28, s: 28, cor: '#ffd8b0', base: '#c884a0', op: 0.88 },
    vida: { passaros: { cor: '#e8483c', ponta: '#3c78d8', n: 5, tam: 1.15, bate: 8 }, folhas: { cor: ['#7cc05c', '#c4dc6c', '#ffb050'], n: 30 }, borboletas: true, borboletaCor: ['#4c9cff', '#5cb0ff', '#ffb050'], barcos: [{ a0: 30, a1: 150, d: 38, casco: '#4f8ca8', vela: '#ffe4b0', tam: 0.9, dur: 170, fase: 0.45 }] },
  };

  M.egeu = {
    margem: { rocha: 0.3, areia: '#f4e6c8', pedra: '#cbb49c', pedras: 34, pedraCor: ['#ecdcc4', '#d4bca4'], onda: 0.8, bichos: { siri: '#e0645c', aves: [{ dorso: '#a9b8d0', ponta: '#4a5270', bico: '#ffb43c', tam: 1.25 }] } },
    ombro: 7, fundo: 0, yMar: -0.25, praia: 0.9, pedraDe: 0.6, bruma: '#bfe0f4', brumaSol: '#fff6e0', neblina: [48, 186, 30], sombra: '#6a5478',
    perfil: (x, z, r) => 0.35 + pr(17, 54, r) * 14 * (0.5 + 0.7 * lado(x, z, 236, 46)) + ondula(x, z, r, 6),
    picos: [{ a: 232, d: 96, r: 40, h: 22, y0: 6 }, { a: 204, d: 104, r: 40, h: 20, y0: 3 }, { a: 264, d: 100, r: 38, h: 17, y0: 3 }, { a: 48, d: 84, r: 22, h: 12, ilha: true, y0: -2.3 }, { a: 78, d: 104, r: 28, h: 16, ilha: true, y0: -2.3 }, { a: 8, d: 92, r: 24, h: 13, ilha: true, y0: -2.3 }, { a: 330, d: 88, r: 22, h: 14, ilha: true, y0: -2.3 }, { a: 118, d: 96, r: 26, h: 14, ilha: true, y0: -2.3 }],
    cor: { chao: '#cdb084', chao2: '#c0b87c', longe: '#c0ac80', rocha: '#c8a48c', rocha2: '#a88890', areia: '#f0e0c0' }, toques: ['#e8d0a4', '#a89868'], agua: { raso: '#6cd8e4', fundo: '#1c6ec0', forca: 0.55 },
    trilhas: [{ pts: [polar(236, 13), polar(228, 21), polar(242, 28), polar(230, 38), polar(240, 50)], larg: 1.7, cor: '#f8f0e4', beira: '#c0a888', luz: '#ffffff' }],
    moinho: polar(210, 38),
    marcos(o, { altura }) { // casario branco de cúpulas azuis subindo a encosta
      for (let j = 0; j < 34; j++) { const [x, z] = polar(218 + (j * 41 % 47), 28 + (j % 6) * 4.6 + acaso(j, 3) * 2), y = altura(x, z) - 0.6, l = 2 + acaso(j, 4) * 1.4, h = 2 + acaso(j, 5) * 1.6; o.caixa(l, h, l * 0.9, '#ffffff', '#d8dcf0', { x, y, z }); if (j % 4 === 0) cupula(o, x, y + h, z, l * 0.42, '#3f84d8', '#2f6cc0'); else if (j % 4 === 2) cupula(o, x, y + h, z, l * 0.4, '#ffffff', '#dce0f4'); o.caixa(0.4, 0.9, 0.08, '#3f78c0', '#3f78c0', { x: x + 0.3, y: y + 0.6, z: z + l * 0.46 }); }
      const [x, z] = this.moinho, y = altura(x, z) - 0.3; o.cano(1.2, 1.4, 4, '#ffffff', '#d8dcf0', { x, y, z, lados: 12 }).cano(0.05, 1.45, 1.3, '#c09468', '#98705c', { x, y: y + 4, z, lados: 12 }); },
    plantas: [{ t: 'copa', n: 60, r: [18, 84], s: [0.7, 1.2], cor: ['#a4b884', '#8cac78', '#b8c494'], mata: 0.4, chao: 1.5 }, { t: 'cipreste', n: 34, r: [18, 72], s: [0.8, 1.3], cor: ['#6f9c74', '#5f8c6c'], chao: 0.9 }, { t: 'moita', n: 56, r: [14.5, 52], s: [0.5, 1], cor: ['#f05ca4', '#e87cb8', '#8cb074', '#a4c084'], chao: 0.8 }, { t: 'pedra', n: 40, r: [13.8, 48], s: [0.4, 1.7], cor: ['#ecdcc8', '#d4bcac'], ladeira: 2, some: true }, LEAL(300, ['#d0c884', '#b8bc74', '#e0d494'])],
    nuvens: { n: 9, y: 12, dy: 26, s: 24 },
    vida: { passaros: { cor: '#ffffff', ponta: '#9cb0d0', n: 8, bate: 7 }, folhas: { cor: ['#f05ca4', '#ff9cc8', '#e87cb8'], n: 28, tam: 0.9 }, barcos: [{ a0: 10, a1: 110, d: 44, casco: '#3f7fd0', vela: '#ffffff', tam: 1.2, dur: 140, fase: 0.45 }, { a0: 120, a1: -20, d: 70, casco: '#e8605c', vela: '#fff8ec', tam: 1.5, dur: 220, fase: 0.3 }], pas: [] },
  };

  const TUL = ['#f05068', '#ffcc48', '#f494c0', '#ff9048', '#b87cdc', '#fff4e8'];
  M.tulipas = {
    ralo: 1.7,
    reto: true, ombro: 6, fundo: 0, yMar: -0.25, bruma: '#d8e6ea', brumaSol: '#fff2d8', neblina: [46, 147, 30], sombra: '#3f5470',
    perfil: (x, z, r) => 0.05 + (soma(x * 0.05, z * 0.05, 5) - 0.5) * 0.6 * pr(16, 30, r),
    picos: [],
    cor: { chao: '#84b264', chao2: '#94c070', longe: '#8cb86c', a: TUL[0], b: TUL[1], c: TUL[2], d: TUL[3], e: TUL[4], f: TUL[5] }, toques: ['#a8d080', '#6c9c50'], agua: { raso: '#9cccd8', fundo: '#5f98b8', forca: 0.4 },
    pinta(c, x, z, h, r, f, C) { const lado2 = z < 0 ? 0 : 1, w = z < 0 ? -z - 8 : z - 9, k = Math.floor(w / 3.4), q = w / 3.4 - k, bloco = Math.floor((x + 400 + lado2 * 13) / 34), e = Math.min(1, Math.abs((x + 400 + lado2 * 13) / 34 - bloco - 0.5) * 2); if (w < 0 || acaso(bloco, lado2) < 0.24) return; c.lerp(C['abcdef'[(((k + bloco * 2) % 6) + 6) % 6]], pr(17, 22, r) * pr(0.06, 0.16, q) * pr(0.98, 0.84, q) * pr(1, 0.93, e) * 0.92); },
    moinhos: [polar(238, 40), polar(212, 58), polar(284, 54)],
    vila: [[...polar(244, 46), 0.4, 1.1, '#d8644c'], [...polar(232, 44), 0.2, 1.2, '#b8504c'], ...vilaEm(262, 78, 9, ['#d8644c', '#b8504c', '#c87850'], 5), ...vilaEm(70, 70, 6, ['#d8644c', '#b8504c'], 5)],
    marcos(o, { altura }) { for (const [x, z] of this.moinhos) { const y = altura(x, z) - 0.2; o.cano(1.15, 1.9, 5, '#a8705c', '#7c5058', { x, y, z, lados: 8 }).cano(1.75, 1.75, 0.18, '#fff4e4', '#d8c4b8', { x, y: y + 2, z, lados: 8 }).cano(0.1, 1.45, 1.5, '#5f5468', '#4a4258', { x, y: y + 5, z, lados: 8 }); } const [x, z] = polar(258, 82); igreja(o, x, 0, z, '#5f7494'); },
    plantas: [{ t: 'cipreste', n: 90, r: [28, 104], s: [1.1, 1.7], cor: ['#84b870', '#74a868', '#98c47c'], mata: 0.45, chao: 1 }, { t: 'copa', n: 44, r: [22, 90], s: [0.8, 1.5], cor: ['#8cc06c', '#7cb068'], mata: 0.5, mancha: 77, chao: 1.6 }, { t: 'flor', n: 700, r: [15, 34], s: [1.3, 1.9], cor: ['#ffffff'], junto: 1.2, some: false, ladeira: 1 }, LEAL(280, ['#a4d07c', '#b8dc88'])],
    nuvens: { n: 14, y: 8, dy: 36, s: 32, base: '#b8cce4' },
    vida: { folhas: { cor: ['#f05068', '#ffcc48', '#f494c0', '#fff4e8'], n: 40 }, passaros: { cor: '#ffffff', ponta: '#7c8cac', n: 9, tam: 1.1 }, balao: { cor: ['#ff9048', '#fff4e8', '#4f8cc8'], d: 60, y: 14 }, pas: [] },
  };

  M.kerala = {
    margem: { areia: '#a87c58', onda: 0.1, seca: 0.6, juncos: 40, juncoCor: ['#a4cc64', '#74a84c'], pedras: 6, pedraCor: ['#a89484', '#8c786c'], bichos: { aves: [{ dorso: '#2f9ccc', ponta: '#1f6ca4', peito: '#ff9a4c', cabeca: '#a8543c', bico: '#e85a3c', bicoAlto: 0.035, bicoLongo: 0.24, rabo: 0.1, tam: 0.95, bate: 14, dur: 11 }] } },
    ombro: 7, fundo: 0, yMar: -0.25, praia: 0.6, bruma: '#ecd4c4', brumaSol: '#fff0cc', neblina: [40, 132, 24], sombra: '#3f4c5c', astro: { a: 66, alto: 13, tam: 2, cor: '#fff6d8', halo: 0.6 },
    perfil: (x, z, r) => 0.4 + pr(20, 70, r) * 3 + Math.max(0, ondula(x, z, r, 5)),
    picos: [...coroa({ n: 6, d: 114, r: 46, h: 20, liso: true, s: 101, y0: 2 }), ...[[30, 70, 18], [62, 84, 24], [94, 76, 20], [120, 90, 26], [150, 68, 18], [78, 46, 9]].map(([a, d, r]) => ({ a, d, r, h: 4.8, ilha: true, liso: true, y0: -2.2 }))],
    cor: { chao: '#74b054', chao2: '#8cc060', longe: '#74b060', areia: '#c8a474' }, toques: ['#a4d070', '#5c9444'], agua: { raso: '#94c8b4', fundo: '#4f9490', brilho: '#fff2d0', forca: 0.4 },
    trilhas: [{ pts: [polar(236, 13), polar(244, 23), polar(232, 34), polar(244, 48)], larg: 1.6, cor: '#d8a474', beira: '#94784c', luz: '#ecc08c' }],
    vila: vilaEm(240, 38, 6, ['#d07850', '#c0684c', '#b88050']),
    plantas: [{ t: 'palmeira', n: 92, r: [16.5, 100], s: [1, 1.6], cor: ['#74c060', '#60b058', '#8ccc68'], mata: 0.22, chao: 1.3, ladeira: 1 }, { t: 'copa', n: 80, r: [24, 96], s: [0.9, 1.7], cor: ['#64ac58', '#549c50', '#7cbc60'], mata: 0.38, chao: 1.7 }, { t: 'moita', n: 50, r: [14.5, 36], s: [0.6, 1.2], cor: ['#8cd05c', '#74bc54', '#ff8c6c'], chao: 0.8, some: true }, LEAL(380, ['#a4d868', '#bce078', '#84c058'])],
    nuvens: { n: 11, y: 12, dy: 28, s: 27, cor: '#fff4e8', base: '#dcb8c0' },
    vida: { passaros: { cor: '#ffffff', ponta: '#f0e4d8', n: 7, tam: 1.3, bate: 5 }, folhas: { cor: ['#a4d868', '#ff8c6c', '#ffcc58'], n: 26 }, barcos: [{ a0: 26, a1: 154, d: 32, casco: '#8c5a44', vela: '#e8c078', tam: 1, dur: 150, fase: 0.42 }] },
  };

  M.palmeiral = {
    face: 0.5,
    ombro: 11, fundo: -4, neve: 13, pedraDe: 2, bruma: '#eca494', brumaSol: '#ffd4a0', neblina: [44, 163, 32], sombra: '#5c3458', astro: { a: 222, alto: 6, tam: 2.4, cor: '#fff0bc', halo: 0.7 },
    perfil: (x, z, r) => mix(0, -4, pr(17, 48, r)) + ondula(x, z, r, 6, 0.045),
    picos: coroa({ n: 12, d: 112, dd: 9, r: 46, h: 32, s: 111 }),
    cor: { chao: '#d08e64', chao2: '#dca474', longe: '#d89870', rocha: '#b07898', a: '#94a460', neve: '#fff0ec' }, toques: ['#e8b080', '#b0744f'],
    pinta(c, x, z, h, r, f, C) { if (r > 62) c.lerp(C.rocha, pr(1, 9, h) * 0.85); else c.lerp(C.a, pr(0.5, 0.62, soma(x * 0.05, z * 0.05, 31)) * 0.6 * pr(18, 26, r)); },
    trilhas: [{ pts: [polar(234, 13), polar(226, 23), polar(240, 32), polar(232, 42)], larg: 1.9, cor: '#ecc090', beira: '#b88464', luz: '#ffdcae' }],
    marcos(o, { altura }) { // casbá: muros de barro com torres
      const [x, z] = polar(236, 48), y = altura(x, z) - 0.7, p = '#d88058', q = '#a85c54'; const t = (a, b, l, h) => { o.caixa(l, h, l, p, q, { x: x + a, y, z: z + b }); for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.caixa(l * 0.28, 0.6, l * 0.28, p, q, { x: x + a + u * l * 0.36, y: y + h, z: z + b + w * l * 0.36 }); o.caixa(0.35, 0.8, 0.1, '#6a3c4c', '#6a3c4c', { x: x + a, y: y + h * 0.62, z: z + b + l / 2 }); }; o.caixa(13, 3, 1, p, q, { x, y, z: z + 5 }).caixa(13, 3, 1, p, q, { x, y, z: z - 5 }).caixa(1, 3, 10, p, q, { x: x - 6.5, y, z }).caixa(1, 3, 10, p, q, { x: x + 6.5, y, z }); t(-6.5, 5, 2.4, 5.2); t(6.5, 5, 2.4, 5.2); t(-6.5, -5, 2.4, 6); t(6.5, -5, 2.4, 6); t(-2, 0, 3.4, 5.4); t(2.6, -1, 2.8, 4.4); t(0.6, 2.4, 1.8, 9);
      for (let j = 0; j < 14; j++) { const [u, w] = polar(256 + (j * 13 % 34), 50 + (j % 4) * 5), h = 1.8 + acaso(j, 3) * 1.5; o.caixa(2.8, h, 2.6, ['#e08c60', '#d07c58', '#e8a070'][j % 3], '#b06858', { x: u, y: altura(u, w) - 0.4, z: w, ry: j * 0.4 }); } },
    plantas: [{ t: 'palmeira', n: 100, r: [17, 70], s: [0.9, 1.5], cor: ['#7cb46c', '#6ca464', '#94c078'], mata: 0.4, chao: 1.2 }, { t: 'pedra', n: 50, r: [15, 62], s: [0.4, 1.8], cor: ['#dc9c74', '#c88468'], ladeira: 1.5, some: true }, { t: 'moita', n: 60, r: [15, 48], s: [0.5, 1.1], cor: ['#a8b470', '#90a464', '#e88074'], mata: 0.35, chao: 0.8 }, { t: 'tufo', n: 190, r: [9.6, 38], s: [0.5, 1], cor: ['#dcc07c', '#b8b06c'] }],
    nuvens: { n: 8, y: 20, dy: 22, s: 26, cor: '#ffc8b0', base: '#c07c9c', op: 0.8 },
    vida: { passaros: { cor: '#5c3858', ponta: '#482a48', n: 8, bate: 7 }, folhas: { cor: ['#a8b470', '#e8c07c'], n: 20 } },
  };

  const TER = 1.35, socalco = h => { const n = h / TER, i = Math.floor(n); return (i + pr(0.72, 1, n - i)) * TER; };
  M.arrozal = {
    ralo: 1.6,
    ombro: 8, fundo: -8, pedraDe: 9, bruma: '#cce4d8', brumaSol: '#fff2c8', neblina: [42, 143, 32], sombra: '#2f5060',
    perfil: (x, z, r) => socalco(mix(0, -8, pr(16, 46, r)) + (soma(x * 0.035, z * 0.035, 6) - 0.5) * 12 * pr(17, 40, r) + 13 * pr(22, 62, r) * lado(x, z, 266, 34) + 0.6),
    picos: [{ a: 226, d: 118, r: 54, h: 46, y0: -8 }, ...coroa({ n: 11, d: 106, r: 46, h: 26, liso: true, s: 121, pula: [[226, 18]] })],
    cor: { chao: '#8cc05a', chao2: '#a4d068', longe: '#8cc460', a: '#c4ecdc', b: '#5f9444', c: '#c8e06c', d: '#7ca4b0' }, toques: ['#b8e07c', '#6ca044'],
    pinta(c, x, z, h, r, f, C) { if (r > 70 && h > 6) { c.lerp(C.d, pr(6, 16, h) * 0.8); return; } const n = h / TER, i = Math.round(n), e = Math.abs(n - i), k = pr(17, 21, r); if (e < 0.06) c.lerp([C.a, C.chao, C.c][((i % 3) + 3) % 3], k * 0.75); else c.lerp(C.b, k * 0.8); },
    marcos(o, { altura }) { const [x, z] = polar(214, 44); pagode(o, x, altura(x, z) - 0.3, z, 4, '#7c5448', '#e8b888'); for (let j = 0; j < 5; j++) { const [u, w] = polar(242 + j * 11, 30 + (j * 7 % 3) * 7), y = altura(u, w) - 0.2; for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) o.cano(0.07, 0.07, 1.6, '#a87c54', '#7c5c4c', { x: u + a, y, z: w + b, lados: 5 }); o.caixa(2, 0.14, 2, '#c49464', '#a07454', { x: u, y: y + 0.7, z: w }); quatro(o, u, y + 1.55, w, 1.5, 1.5, 1.3, '#d0a85c', '#a47c4c'); } },
    plantas: [{ t: 'palmeira', n: 60, r: [18, 72], s: [0.9, 1.5], cor: ['#74bc64', '#64ac5c', '#8ccc70'], mata: 0.42, ladeira: 1.4 }, { t: 'copa', n: 90, r: [30, 96], s: [0.9, 1.8], cor: ['#6cb060', '#5ca058', '#84c06c'], mata: 0.5, mancha: 123, ladeira: 1.2 }, { t: 'capim', n: 620, r: [15, 38], s: [0.8, 1.2], cor: ['#c0e874', '#a8d864', '#d0f084'], ladeira: 0.4, junto: 1.1 }],
    nuvens: { n: 12, y: 8, dy: 28, s: 28 },
    vida: { passaros: { cor: '#ffffff', ponta: '#e8f0f0', n: 9, tam: 1.2, bate: 5 }, folhas: { cor: ['#a8d864', '#ffd070', '#74bc64'] } },
  };

  M.nilo = {
    margem: { rocha: 0.22, areia: '#c89c6c', pedra: '#a8806c', pedras: 20, pedraCor: ['#c08c78', '#a4745c'], juncos: 44, juncoCor: ['#a4bc5c', '#7f9c4c'], onda: 0.12, seca: 0.8, bichos: { aves: [{ dorso: '#ffffff', ponta: '#f0ecf4', bico: '#ffc23c', bicoLongo: 0.28, pe: '#4a4458', tam: 1.35, bate: 4.5 }] } },
    ombro: 8, fundo: 0, yMar: -0.25, praia: 0.7, bruma: '#f0b494', brumaSol: '#ffdf9c', neblina: [44, 147, 28], sombra: '#6a4460', astro: { a: 232, alto: 7.5, tam: 2.8, cor: '#fff4bc', halo: 0.75 },
    perfil: (x, z, r) => 0.35 + pr(20, 60, r) * 3 + Math.max(0, ondula(x, z, r, 5)) + pr(34, 70, r) * 5 * Math.abs(Math.sin(x * 0.05 + soma(x * 0.025, z * 0.025, 8) * 6)),
    picos: [...coroa({ n: 6, d: 120, r: 46, h: 12, liso: true, s: 131, y0: 3 }), ...[[36, 82], [58, 94], [82, 90], [106, 96], [130, 84], [150, 78]].map(([a, d]) => ({ a, d, r: 32, h: 7, ilha: true, liso: true, y0: -2.3 })), { a: 72, d: 44, r: 8, h: 4.4, ilha: true, liso: true, y0: -2.3 }],
    cor: { chao: '#e0ae70', chao2: '#e8bc80', longe: '#ecba7c', a: '#94b45c', areia: '#b8bc74' }, toques: ['#f4cc90', '#c49058'], agua: { raso: '#a8b8b4', fundo: '#4f7ca8', brilho: '#ffecc0', forca: 0.5 },
    pinta(c, x, z, h, r, f, C) { c.lerp(C.a, pr(26, 14, Math.abs(z - 4) + (ruido(x * 0.1, z * 0.1, 9) - 0.5) * 6) * pr(17, 24, r) * (h < 3 ? 0.85 : 0.2)); },
    marcos(o, { altura }) { for (const [a, d, l, h] of [[240, 82, 10, 11.5], [222, 88, 8, 9], [255, 84, 5.5, 6]]) { const [x, z] = polar(a, d), y = altura(x, z) - 1.2; quatro(o, x, y, z, l, l, h, '#f0c484', '#c88c74'); } const [u, w] = polar(206, 34), b = altura(u, w) - 0.3; for (let j = 0; j < 4; j++) o.cano(0.42, 0.5, 4, '#f0d0a0', '#c49880', { x: u + j * 1.8, y: b, z: w, lados: 10 }); o.caixa(7, 0.7, 1.4, '#f4d8a8', '#d8ac88', { x: u + 2.7, y: b + 4, z: w }); const [p, q] = polar(276, 36), e = altura(p, q) - 0.2; o.caixa(0.9, 6, 0.9, '#f0cc98', '#c49478', { x: p, y: e, z: q }); quatro(o, p, e + 6, q, 0.45, 0.45, 0.9, '#ffe0a0'); },
    vila: vilaEm(290, 38, 6, ['#e8b078', '#d89c70']), livre: (x, z) => lado(x, z, 238, 21) > 0.5 && Math.hypot(x, z) > 21,
    plantas: [{ t: 'palmeira', n: 78, r: [16.5, 80], s: [0.9, 1.5], cor: ['#7cb868', '#6ca860', '#94c474'], onde: (x, z, h) => h < 3.4, chao: 1.2 }, { t: 'junco', n: 90, r: [13, 34], s: [0.8, 1.4], cor: ['#94bc64', '#a8cc74'], alto: 0.7, ladeira: 3 }, { t: 'pedra', n: 34, r: [15, 60], s: [0.4, 1.5], cor: ['#e4b080', '#c8947c'], some: true }, { t: 'tufo', n: 160, r: [9.6, 40], s: [0.5, 1], cor: ['#d8c478', '#b4b868'] }],
    nuvens: { n: 8, y: 14, dy: 22, s: 28, cor: '#ffd4b4', base: '#cc8ca0', op: 0.8 },
    vida: { passaros: { cor: '#ffffff', ponta: '#6a5478', n: 8, tam: 1.3, bate: 5 }, folhas: { cor: ['#d8c478', '#94bc64'], n: 18 }, barcos: [{ a0: 26, a1: 152, d: 34, casco: '#8c5c48', vela: '#fff4dc', tam: 1.3, dur: 150, fase: 0.42 }, { a0: 150, a1: 34, d: 54, casco: '#a86c50', vela: '#ffe8c0', tam: 1.5, dur: 210, fase: 0.3 }] },
  };

  // cidade do outro lado da água: casario colorido em fileiras
  const casario = (o, altura, lista, cores, telhado, seco) => lista.forEach(([a, d], j) => { const [x, z] = polar(a, d), y = altura(x, z) - 0.6; if (seco && y < -0.5) return; const l = 2.4 + acaso(j, 2) * 1.6, h = 2.4 + acaso(j, 3) * 2.6; o.caixa(l, h, l, cores[j % cores.length], '#a88ca4', { x, y, z }); quatro(o, x, y + h, z, l * 0.58, l * 0.58, 1, telhado[j % telhado.length]); });
  const mesquita = (o, x, y, z, e = 1) => { const B = '#f8e4dc', S = '#b094b4', T2 = '#7c88b8'; o.caixa(8 * e, 3 * e, 7 * e, B, S, { x, y, z }).caixa(5.4 * e, 1.6 * e, 5 * e, B, S, { x, y: y + 3 * e, z }); cupula(o, x, y + 4.6 * e, z, 2.5 * e, T2, '#6470a4'); for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { cupula(o, x + a * 3 * e, y + 3 * e, z + b * 2.6 * e, 1.05 * e, T2, '#6470a4'); o.cano(0.26 * e, 0.34 * e, 9.5 * e + 5.5, B, S, { x: x + a * 4.8 * e, y: y - 5.5, z: z + b * 4.2 * e, lados: 8 }).cano(0.45 * e, 0.45 * e, 0.3 * e, B, S, { x: x + a * 4.8 * e, y: y + 6.6 * e, z: z + b * 4.2 * e, lados: 8 }).cano(0.02, 0.34 * e, 1.7 * e, T2, T2, { x: x + a * 4.8 * e, y: y + 9.5 * e, z: z + b * 4.2 * e, lados: 8 }); } };

  M.bosforo = {
    ombro: 7, fundo: 0, yMar: -0.25, praia: 0.6, bruma: '#d494a8', brumaSol: '#ffc8a0', neblina: [44, 155, 28], sombra: '#3f2f60', astro: { a: 246, alto: 9, tam: 2.4, cor: '#fff0cc', halo: 0.65 },
    perfil: (x, z, r) => 0.35 + pr(17, 62, r) * (9 - 5.5 * lado(x, z, 238, 34)) + Math.max(0, ondula(x, z, r, 7)),
    picos: [...coroa({ n: 6, d: 114, r: 48, h: 18, liso: true, s: 141, y0: 6 }), ...[[22, 74, 26, 9], [44, 80, 30, 12], [66, 84, 32, 15], [88, 82, 30, 13], [110, 86, 32, 16], [132, 80, 30, 12], [154, 74, 26, 9]].map(([a, d, r, h]) => ({ a, d, r, h, ilha: true, liso: true, y0: -2.3 })), { a: 100, d: 42, r: 7, h: 3.9, ilha: true, liso: true, y0: -2.3 }],
    cor: { chao: '#6f9a70', chao2: '#84ac78', longe: '#7ca07c', areia: '#c4b4b8' }, toques: ['#a4c48c', '#54805c'], agua: { raso: '#8c9ccc', fundo: '#46609c', brilho: '#ffd8d0', forca: 0.5 },
    trilhas: [{ pts: [polar(236, 13), polar(228, 22), polar(242, 32), polar(232, 44)], larg: 1.7, cor: '#dcc4c0', beira: '#94849c', luz: '#f4e0d8' }],
    marcos(o, { altura }) { const [x, z] = polar(217, 62); mesquita(o, x, altura(x, z) - 0.6, z, 1.15); const [u, w] = polar(72, 74); mesquita(o, u, altura(u, w) - 0.6, w, 1.25); casario(o, altura, Array.from({ length: 40 }, (_, j) => [24 + j * 3.2, 62 + (j * 7 % 4) * 4.4]), ['#f0c8a8', '#e8a898', '#f4dcc0', '#d8a8b8'], ['#c8685c', '#b85c64'], true); casario(o, altura, Array.from({ length: 16 }, (_, j) => [228 + j * 3, 46 + (j * 5 % 3) * 5]), ['#f0c8a8', '#e8a898', '#f4dcc0'], ['#c8685c', '#b85c64']);
      const [p, q] = polar(100, 42); o.cano(1, 1.2, 4, '#f8e4dc', '#b094b4', { x: p, y: 0.8, z: q, lados: 10 }).cano(0.02, 1.1, 1.6, '#7c88b8', '#6470a4', { x: p, y: 4.8, z: q, lados: 10 }).caixa(3.4, 1.4, 2.6, '#f8e4dc', '#b094b4', { x: p, y: 0.8, z: q }); },
    plantas: [{ t: 'copa', n: 130, r: [18, 94], s: [0.8, 1.6], cor: ['#e07cb8', '#74a878', '#d068a8', '#84b480', '#f09cc8'], mata: 0.36, chao: 1.6 }, { t: 'cipreste', n: 50, r: [18, 84], s: [0.8, 1.5], cor: ['#548c74', '#4c7c6c'], chao: 0.9 }, { t: 'moita', n: 34, r: [15, 38], s: [0.6, 1.1], cor: ['#84b480', '#f09cc8'], some: true }, LEAL(380, ['#94bc84', '#a8c88c', '#7ca878']), { t: 'flor', n: 150, r: [9.3, 26], s: [1, 1.5], cor: ['#ff6c84', '#ffd070', '#ffd0e4'], junto: 1.1, some: true }],
    nuvens: { n: 9, y: 12, dy: 24, s: 28, cor: '#ffc4b8', base: '#9c70a8', op: 0.82 },
    vida: { passaros: { cor: '#fff0ec', ponta: '#8c7ca8', n: 11, bate: 7 }, folhas: { cor: ['#f09cc8', '#e07cb8', '#ffd0e4'], n: 34 }, barcos: [{ a0: 24, a1: 152, d: 36, casco: '#f4e4dc', vela: '#ffd4b8', tam: 1.1, dur: 150, fase: 0.42 }, { a0: 156, a1: 26, d: 54, casco: '#c8505c', vela: '#fff0e4', tam: 1.3, dur: 200, fase: 0.3 }] },
  };

  M.veneza = {
    ombro: 6, fundo: 0, yMar: -0.25, praia: 0.5, bruma: '#ecb09c', brumaSol: '#ffdca4', neblina: [44, 155, 28], sombra: '#4a3a64', astro: { a: 240, alto: 8, tam: 2.5, cor: '#fff2c4', halo: 0.7 },
    perfil: (x, z, r) => 0.3 + 0.7 * pr(18, 40, r),
    picos: [...[[20, 80, 26], [46, 92, 30], [74, 84, 28], [100, 94, 30], [128, 82, 28], [156, 78, 24]].map(([a, d, r]) => ({ a, d, r, h: 4.6, ilha: true, liso: true, y0: -2.3 })), { a: 88, d: 46, r: 14, h: 4.4, ilha: true, liso: true, y0: -2.3 }, ...coroa({ n: 7, d: 134, dd: 4, r: 40, h: 17, s: 151, y0: 0 }).map(p => ({ ...p, ilha: true }))],
    cor: { chao: '#c4a894', chao2: '#ccb4a0', longe: '#a4b088', rocha: '#a88ca8', areia: '#d8c8b0' }, toques: ['#dcc4b0', '#a88c80'], agua: { raso: '#8cc4c0', fundo: '#4a8c9c', brilho: '#ffecc4', forca: 0.5 },
    marcos(o, { altura }) { const P = ['#f0a878', '#f4c890', '#e88c7c', '#f8dcb4', '#d89c94'], R = ['#c8644c', '#b85850']; casario(o, altura, Array.from({ length: 46 }, (_, j) => [196 + j * 1.9 + (j % 2), 32 + (j * 7 % 5) * 4.6]), P, R); casario(o, altura, Array.from({ length: 30 }, (_, j) => [30 + j * 4.2, 74 + (j * 5 % 3) * 4]), P, R); casario(o, altura, Array.from({ length: 9 }, (_, j) => [79 + j * 2.2, 42 + (j * 5 % 3) * 3.2]), P, R);
      const camp = (a, d, h) => { const [x, z] = polar(a, d), y = altura(x, z) - 0.5; o.caixa(2, h, 2, '#e08c6c', '#a86468', { x, y, z }).caixa(2.3, 2.4, 2.3, '#fff0dc', '#dcc0b0', { x, y: y + h, z }); quatro(o, x, y + h + 2.4, z, 1.15, 1.15, 3, '#7ca89c'); }; camp(226, 46, 11); camp(90, 48, 9); camp(60, 86, 12); const [x, z] = polar(244, 52), y = altura(x, z) - 0.5; o.caixa(7, 3.4, 6, '#fff0dc', '#d8b4ac', { x, y, z }).cano(2, 2, 1.4, '#fff0dc', '#d8b4ac', { x, y: y + 3.4, z, lados: 12 }); cupula(o, x, y + 4.8, z, 2.2, '#8cb0ac', '#6c9098'); o.cano(0.3, 0.4, 0.9, '#fff0dc', '#fff0dc', { x, y: y + 6.9, z }); },
    plantas: [{ t: 'cipreste', n: 60, r: [18, 90], s: [0.8, 1.4], cor: ['#6c9c70', '#5c8c68'], chao: 0.9 }, { t: 'copa', n: 50, r: [18, 88], s: [0.7, 1.3], cor: ['#8cb074', '#7ca06c', '#a4bc80'], chao: 1.5 }, { t: 'moita', n: 30, r: [14.6, 34], s: [0.5, 1], cor: ['#8cb074', '#f0889c'], some: true }],
    nuvens: { n: 9, y: 12, dy: 24, s: 28, cor: '#ffdcc4', base: '#c88ca4', op: 0.84 },
    vida: { passaros: { cor: '#ffffff', ponta: '#a4a0b8', n: 12, tam: 0.85, bate: 10 }, folhas: { cor: ['#a4bc80', '#ffc890'], n: 16 }, barcos: [{ a0: 28, a1: 146, d: 32, casco: '#3a3450', vela: '#f0906c', tam: 1, dur: 140, fase: 0.42 }, { a0: 150, a1: 30, d: 60, casco: '#d8685c', vela: '#fff0d8', tam: 1.4, dur: 210, fase: 0.3 }] },
  };

  // terreno grande: 16 x 12 quadrados
  M.cidade = {
    R0: 26.4, cerca: [17, 13], ombro: 12, fundo: -5, bruma: '#c4e2ee', brumaSol: '#fff4dc', neblina: [58, 170, 32], sombra: '#3a5a6a',
    perfil: (x, z, r) => mix(0, -5, pr(29, 60, r)) + (soma(x * 0.045, z * 0.045, 5) - 0.5) * 7 * pr(27, 46, r),
    picos: coroa({ n: 12, d: 120, dd: 10, r: 46, h: 21, liso: true, s: 161 }),
    cor: { chao: '#86bd70', chao2: '#98cc78', longe: '#94c480', rocha: '#a0b0c0' }, toques: ['#b0dc90', '#6ca45c'],
    rios: [{ larg: 7, n: 60, pts: [[...polar(196, 130), -4.6], [...polar(204, 82), -4.8], [...polar(228, 58), -5], [...polar(258, 54), -5], [...polar(286, 66), -5.2], [...polar(304, 96), -5.4], [...polar(308, 140), -5.4]] }], agua: { raso: '#9cdce4', fundo: '#4f9cc8', forca: 0.5 },
    trilhas: [{ pts: [polar(236, 25), polar(230, 36), polar(240, 47)], larg: 3, cor: '#e4d8c0', beira: '#a8b090', luz: '#f8f0e0' }],
    vila: [...vilaEm(196, 50, 9, ['#e07c5c', '#d0685c', '#6f8cc0'], 5), ...vilaEm(322, 52, 9, ['#e07c5c', '#e8a45c', '#d0685c'], 5)],
    marcos(o, { altura }) { // centro da cidade do outro lado do rio
      const P = ['#f4d8b8', '#e8b8a8', '#c4d4ec', '#f8ecd4', '#d8c4e0', '#b4d8d4']; for (let j = 0; j < 54; j++) { const [x, z] = polar(206 + (j * 29 % 90), 72 + (j % 5) * 6), c = 1 - Math.abs(206 + (j * 29 % 90) - 251) / 60, h = 4 + c * 13 * acaso(j, 4) + acaso(j, 5) * 3, l = 3.4 + acaso(j, 6) * 2.4, y = altura(x, z) - 0.6; o.caixa(l, h, l, P[j % 6], '#9c9cbc', { x, y, z }); for (let k = 0; k < Math.min(5, h / 2.6 - 0.6); k++) o.caixa(l * 0.8, 0.7, l * 1.02, '#7c9cc4', '#7c9cc4', { x, y: y + 1.6 + k * 2.5, z }); if (j % 4 === 0) quatro(o, x, y + h, z, l * 0.55, l * 0.55, 2, '#6f8cb0'); else if (j % 4 === 2) o.caixa(l * 0.5, 0.9, l * 0.5, '#d8dce8', '#a8acc4', { x, y: y + h, z }); }
      const [a, d] = polar(236, 58); for (const k of [-1, 1]) o.caixa(0.7, 5, 0.7, '#e8705c', '#b8545c', { x: a + k * 2, y: -5.4, z: d }); },
    plantas: [{ t: 'copa', n: 110, r: [28, 96], s: [0.9, 1.7], cor: ['#7cb56a', '#8cc476', '#6aa862', '#a4cc78'], mata: 0.36, chao: 1.7 }, { t: 'cipreste', n: 44, r: [28, 80], s: [0.9, 1.5], cor: ['#6ca870', '#5c9868'], chao: 0.9, some: true }, { ...LEAL(460, CAPIM, [17, 46]) }, { t: 'flor', n: 220, r: [18, 40], s: [1, 1.5], cor: ['#ffe08a', '#ff8f9e', '#ffffff'], junto: 1.1, some: true }],
    nuvens: { n: 12, y: 14, dy: 32, s: 27 },
    vida: { borboletas: false, passaros: { cor: '#ffffff', ponta: '#9cb0d0', n: 11 }, balao: { cor: ['#5c9cd8', '#fff4dc', '#ffc85c'], d: 62, y: 15 }, folhas: { cor: ['#a4d474', '#ffd9a0'] } },
  };
  M.cais = {
    R0: 26, cerca: [17.4, 13], semRecorte: true, mar: (i, k) => k >= 3, ombro: 9, fundo: 0, yMar: -0.25, praia: 0.5, bruma: '#dc98a0', brumaSol: '#ffd098', neblina: [56, 170, 28], sombra: '#4a3a68', astro: { a: 74, alto: 8, tam: 2.8, cor: '#fff0b8', halo: 0.75 },
    perfil: (x, z, r) => 0.3 + pr(29, 76, r) * 9 + Math.max(0, (soma(x * 0.045, z * 0.045, 5) - 0.5) * 7 * pr(27, 46, r)),
    picos: [...coroa({ n: 5, d: 122, r: 46, h: 18, liso: true, s: 171, y0: 5 }), ...[[22, 96, 30], [44, 108, 34], [70, 118, 36], [98, 112, 34], [126, 106, 34], [152, 96, 30]].map(([a, d, r], j) => ({ a, d, r, h: 9 + j % 3 * 4, ilha: true, liso: true, y0: -2.3 }))],
    cor: { chao: '#7fae78', chao2: '#94bc7c', longe: '#90ac7c', areia: '#cdb8a8' }, toques: ['#a8cc8c', '#64905f'], agua: { raso: '#a8a4bc', fundo: '#4f86ac', brilho: '#ffe8bc', forca: 0.6 },
    piso(tri) { const p = Array.from({ length: 72 }, (_, j) => [4 + Math.cos(j / 36 * Math.PI) * 26, 4 + Math.sin(j / 36 * Math.PI) * 26]), q = []; p.forEach((a, j) => { const b = p[(j + 1) % 72], da = 6.3 - a[1], db = 6.3 - b[1]; if (da >= 0) q.push(a); if (da * db < 0) { const t = da / (da - db); q.push([a[0] + (b[0] - a[0]) * t, 6.3]); } }); for (let j = 1; j < q.length - 1; j++) tri(q[0], q[j + 1], q[j]); },
    trilhas: [{ pts: [polar(236, 25), polar(228, 38), polar(242, 52)], larg: 3, cor: '#dcc0b0', beira: '#94907c', luz: '#f0d8c8' }],
    vila: [...vilaEm(212, 44, 9, ['#d0645c', '#c05860'], 5), ...vilaEm(262, 50, 9, ['#d0645c', '#e08c5c'], 5), ...vilaEm(312, 44, 7, ['#c05860', '#7c78b0'], 5)],
    marcos(o, { altura }) { o.caixa(52, 2.2, 0.5, '#a39bb8', '#5f5a86', { y: -2.24, z: 2.1 }); const [x, z] = polar(152, 90), y = altura(x, z) - 0.4; for (let j = 0; j < 4; j++) o.cano(1.5 - j * 0.17, 1.66 - j * 0.17, 2.6, j % 2 ? '#d9505c' : '#fff0e4', j % 2 ? '#a83c58' : '#d0b4c0', { x, y: y + j * 2.6, z, lados: 12 }); o.cano(0.8, 0.8, 1.4, '#fff0b0', '#ffd070', { x, y: y + 10.4, z, lados: 10 }).cano(0.02, 1.2, 1.1, '#d9505c', '#a83c58', { x, y: y + 11.8, z, lados: 12 });
      for (const [a, d, c] of [[44, 30, '#d9705c'], [138, 31, '#4f8ca8']]) { const [u, w] = polar(a, d); o.caixa(3.4, 0.9, 1.5, c, '#5a4468', { x: u, y: -0.5, z: w }).caixa(1.2, 0.9, 1.1, '#fff0dc', '#d8b8b0', { x: u - 0.6, y: 0.4, z: w }); } },
    plantas: [{ t: 'copa', n: 110, r: [28, 96], s: [0.9, 1.7], cor: ['#86b070', '#98bc78', '#76a26a', '#c8b06c'], mata: 0.36, chao: 1.7 }, { t: 'cipreste', n: 40, r: [28, 80], s: [0.9, 1.5], cor: ['#6c9870', '#5c8868'], some: true }, { ...LEAL(380, ['#a4c878', '#b8cc80', '#8cb46c'], [17, 46]) }, { t: 'pedra', n: 24, r: [25, 40], s: [0.6, 1.6], cor: ['#b4a8c0', '#9c90b0'], ladeira: 3, some: true }],
    nuvens: { n: 10, y: 12, dy: 26, s: 28, cor: '#ffd0b4', base: '#b87ca0', op: 0.85 },
    vida: { passaros: { cor: '#ffffff', ponta: '#a894b8', n: 10, bate: 7 }, folhas: false, barcos: [{ a0: 26, a1: 150, d: 46, casco: '#d9576c', vela: '#ffd98a', tam: 1.5, dur: 160, fase: 0.42 }, { a0: 150, a1: 30, d: 70, casco: '#3f8fb0', vela: '#fff0dc', tam: 1.8, dur: 230, fase: 0.3 }] },
  };

  { const [x, z] = M.campo.moinho; M.campo.vida.pas = [{ x: x + 1.05, z: z + 1.35, ry: 0.66, tam: 4.4, solo: 5.6 }]; }
  { const [x, z] = M.egeu.moinho; M.egeu.vida.pas = [{ x: x + 0.9, z: z + 1.25, ry: 0.62, tam: 3, solo: 4, cor: '#fff8ec' }]; }
  M.tulipas.vida.pas = M.tulipas.moinhos.map(([x, z]) => { const a = Math.atan2(-x, -z); return { x: x + Math.sin(a) * 1.7, z: z + Math.cos(a) * 1.7, ry: a, tam: 4.2, solo: 5.2 }; });
})();
