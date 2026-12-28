// O mundo em volta das paisagens de lugares, no formato de mundos.js. Carregar depois de cenario.js e mapas-lugares2.js.
// `fica` diz quais peças do fundo desenhado em mapas-lugares continuam: { posição na lista: metros acima do chão }.
(function () {
  if (!window.Cenario) return;
  const { polar, pr, mix, soma, acaso } = Cenario, M = Cenario.MUNDOS, H = Pecas.H, tmp = new THREE.Color();
  const lado = (x, z, a, larg) => { const g = Math.atan2(z, x) * 180 / Math.PI, d = Math.abs(((g - a) % 360 + 540) % 360 - 180); return Math.exp(-((d / larg) ** 2)); };
  const onda = (x, z, s, alto) => (soma(x * 0.05, z * 0.05, s) - 0.5) * alto;
  const extra = ({ cena, est, m, altura }) => Pecas.CENARIO2.proprio(m, Cenario.mundo(m), cena, est, altura);
  const degrau = id => { const m = Pecas.MAPAS.find(q => q.id === id); return (x, z) => m.nivel(Math.floor((x + 4) / 2), Math.floor((z + 4) / 2)) * H - 0.02; };
  const fila = (n, a, d, r, h, o = {}) => Array.from({ length: n }, (_, j) => ({ a: a + j * 360 / n + (acaso(j, 61) - 0.5) * 14, d: d + acaso(j, 62) * 22, r: r + acaso(j, 63) * 8, h: h * (0.75 + acaso(j, 64) * 0.5), ...o }));
  const CAPIM = (n, cor, r = [10, 34]) => ({ t: 'capim', n, r, s: [0.7, 1.25], cor, junto: 1.1, ladeira: 1 }), FLOR = (n, cor, r = [9.6, 28]) => ({ t: 'flor', n, r, s: [0.9, 1.4], cor, junto: 1.1, ladeira: 1, some: true });
  const PEDRA = (n, cor, r = [15, 55]) => ({ t: 'pedra', n, r, s: [0.6, 1.9], cor, ladeira: 1.2, some: true });

  // duas muralhas de pedra, e o rio passando no meio até sumir na garganta
  M.desfiladeiro = {
    margem: { rocha: 0.3, areia: '#a8a494', pedra: '#a4a2b4', pedras: 22, pedraCor: ['#b8b6c4', '#9c9ab0'], onda: 0.12, seca: 0.5, larga: 0.5 },
    praia: 0.16,
    ombro: 7, fundo: 0, neve: 25, pedraDe: 0.75, bruma: '#bcd8ec', brumaSol: '#ffeccc', neblina: [40, 130, 30], sombra: '#2f5a5c', oceano: true,
    perfil: (x, z, r) => 0.5 + pr(15, 40, r) * 4 + onda(x, z, 2, 4) * pr(15, 30, r) + 5 * pr(8, 34, Math.abs(x)),
    picos: [{ a: 206, d: 47, r: 31, h: 41 }, { a: 302, d: 49, r: 29, h: 36 }, { a: 247, d: 86, r: 34, h: 40 }, { a: 280, d: 104, r: 40, h: 46 }, { a: 170, d: 74, r: 36, h: 38 }, { a: 340, d: 72, r: 38, h: 33 }, { a: 225, d: 118, r: 42, h: 52 }, { a: 20, d: 92, r: 42, h: 34 }, { a: 62, d: 108, r: 44, h: 42 }, { a: 112, d: 88, r: 38, h: 33 }, { a: 140, d: 100, r: 42, h: 42 }],
    cor: { chao: '#7fb85c', chao2: '#97cc68', longe: '#74ac74', rocha: '#8a90b4', rocha2: '#6c74a0', neve: '#ffffff', areia: '#c8c0a4' }, toques: ['#a8da78', '#6aa650'], agua: { raso: '#9fe4e4', fundo: '#3f9cc4', forca: 0.6 },
    plantas: [{ t: 'pinheiro', n: 160, r: [16.5, 80], s: [0.9, 1.8], cor: ['#5fae8c', '#4f9c80', '#74bc8c'], mata: 0.4, chao: 1.5, ladeira: 1.1 }, PEDRA(46, ['#c0c0d0', '#a0a4c0', '#8c90b0'], [10, 50]), CAPIM(480, ['#8cc866', '#a4d674', '#74b45c']), FLOR(260, ['#ffffff', '#ffd45c', '#b79be8', '#ff9db0'])],
    nuvens: { n: 11, y: 20, dy: 30, s: 24 }, vida: { passaros: { cor: '#4f5a86', ponta: '#3a4470', n: 8 }, folhas: { cor: ['#ffffff', '#c4e08c'], tam: 0.8 } }, extra,
  };

  const KARST = [[222, 52, 13, 19], [234, 66, 12, 25], [248, 58, 9, 15], [262, 74, 14, 24], [206, 70, 13, 18], [284, 62, 11, 17], [302, 80, 14, 24], [180, 62, 11, 15], [330, 70, 12, 18], [18, 84, 15, 22], [60, 92, 15, 24], [104, 80, 14, 20], [140, 74, 12, 19]];
  M.lagoaclara = {
    margem: { areia: '#fff0cc', onda: 0.6, seca: 2, bichos: { siri: '#ff8a5c' } },
    ombro: 5, oceano: true, fundo: -3, pedraDe: 1.3, bruma: '#bfe8ee', brumaSol: '#fff4dc', neblina: [36, 120, 30], sombra: '#3a6a6a', praia: 1.1,
    perfil: () => -3, picos: [...KARST.map(([a, d, r, h]) => ({ a, d, r, h, mesa: true, ilha: true, y0: -3 })), { a: 226, d: 27, r: 9, h: 4.6, liso: true, ilha: true, y0: -3 }, { a: 296, d: 30, r: 8, h: 4.4, liso: true, ilha: true, y0: -3 }, { a: 170, d: 31, r: 8, h: 4.4, liso: true, ilha: true, y0: -3 }, { a: 20, d: 36, r: 9, h: 4.6, liso: true, ilha: true, y0: -3 }],
    cor: { chao: '#ffe6b8', chao2: '#f8d8a4', longe: '#74bc7c', rocha: '#b4b8b4', rocha2: '#8c9ca4', areia: '#ffe9bd' }, toques: ['#fff4d8', '#e8c890'],
    pinta(c, x, z, h, r, fino, C) { if (h > 1.6) c.lerp(C.longe, pr(1.6, 3, h)); }, agua: { raso: '#9cf4e0', fundo: '#2aa4c8', forca: 0.55 },
    plantas: [{ t: 'palmeira', n: 44, r: [20, 46], s: [0.8, 1.25], cor: ['#6fbf8a', '#5fae7c', '#8ccc84'], ladeira: 1.2 }, { t: 'copa', n: 130, r: [44, 104], s: [1.1, 2], cor: ['#6cbc78', '#58a86c', '#8ccc7c'], baixo: 3, ladeira: 1.6 }],
    nuvens: { n: 11, y: 12, dy: 30, s: 26 }, extra,
    vida: { passaros: { cor: '#ffffff', ponta: '#9fb0cc', n: 7, bate: 7 }, folhas: false, borboletas: false, barcos: [{ a0: 200, a1: 288, d: 42, casco: '#ff8f6a', vela: '#fff3dc', tam: 1.4, dur: 170, fase: 0.5 }] },
  };

  // o morro da casa continua subindo atrás, riscado de vinha, e desce até o rio
  const morroSoc = (x, z, r) => mix(2.2, -9, pr(2, 48, z + x * 0.25)) + 3 * pr(-6, -15, z) + 13 * pr(-30, -66, z) + onda(x, z, 5, 5) * pr(15, 32, r);
  M.socalcos = {
    pisoProprio: true, R0: 13.9, ombro: 9, fundo: -9, pedraDe: 1.5, bruma: '#e8d4c4', brumaSol: '#ffd09c', neblina: [36, 120, 34], sombra: '#5a4a5c', beira: degrau('socalcos'), perfil: morroSoc,
    picos: [...fila(9, 190, 84, 40, 30, { liso: true }), { a: 206, d: 58, r: 28, h: 25, liso: true }, { a: 330, d: 60, r: 28, h: 23, liso: true }],
    cor: { chao: '#a3bd62', chao2: '#b8c870', longe: '#a4b468', rocha: '#c0a07c', vinha: '#648c44', terra: '#cda478' }, toques: ['#c4d480', '#84a04c'],
    pinta(c, x, z, h, r, fino, C) { const k = pr(17, 21, r) * pr(-7.4, -6, h), f = h / 1.15 - Math.floor(h / 1.15); if (soma(x * 0.045, z * 0.045, 33) > 0.38) c.lerp(f < 0.5 ? C.vinha : C.terra, k * (fino ? 0.72 : 0.4) * (1 - 0.5 * pr(50, 90, r))); },
    rios: [{ larg: 9, n: 60, pts: [[...polar(196, 130), -8.6], [...polar(186, 80), -8.7], [...polar(158, 58), -8.8], [...polar(120, 52), -8.9], [...polar(80, 60), -9], [...polar(50, 90), -9.1], [...polar(44, 130), -9.2]] }], agua: { raso: '#c4e0e4', fundo: '#5c98bc', brilho: '#ffe8c0', forca: 0.5 },
    vila: [[-31, -19], [-35, -14], [-28, -25], [33, -22], [37, -17], [20, 34], [26, 31]].map(([x, z], j) => [x, z, j * 1.3, 1.1, ['#d9744e', '#c8604c'][j % 2]]),
    plantas: [{ t: 'cipreste', n: 60, r: [18, 70], s: [0.8, 1.5], cor: ['#5f8a58', '#4f7c54'], mata: 0.5, ladeira: 1.2, chao: 0.8 }, { t: 'copa', n: 60, r: [18, 80], s: [0.7, 1.2], cor: ['#a8b878', '#94a86c', '#b6c48a'], mata: 0.5, ladeira: 1.2, chao: 1.3 }, { t: 'moita', n: 130, r: [15.5, 44], s: [0.55, 0.85], cor: ['#7fae4c', '#95bd55', '#6fa04a'], ladeira: 1.4 }, CAPIM(260, ['#b4c874', '#c8d080'], [15, 34])],
    nuvens: { n: 11, y: 14, dy: 30, s: 25, cor: '#fff8ec', base: '#e8c8b4' }, vida: { passaros: { cor: '#5a4a6a', n: 8 }, folhas: { cor: ['#c4d480', '#f0c070'], tam: 0.8 } }, extra,
  };

  M.patioescavado = {
    pisoProprio: true, R0: 13.9, ombro: 8, fundo: H, yMar: -9, pedraDe: 0.7, bruma: '#eeb094', brumaSol: '#ffd49c', neblina: [32, 100, 34], sombra: '#7a4660', beira: () => H - 0.02, perfil: (x, z, r) => H + onda(x, z, 6, 3.4) * pr(28, 50, r),
    picos: [[222, 74, 26, 17], [246, 92, 32, 22], [268, 76, 24, 14], [200, 92, 30, 20], [292, 90, 30, 19], [322, 80, 27, 16], [172, 84, 26, 15], [0, 92, 32, 19], [40, 96, 32, 22], [84, 88, 28, 17], [126, 94, 32, 20]].map(([a, d, r, h]) => ({ a, d, r, h, mesa: true })),
    cor: { chao: '#ecc183', chao2: '#e0ac74', longe: '#dc9c70', rocha: '#d0845c', rocha2: '#a8605c' }, toques: ['#f8d8a0', '#cc9464'],
    pinta(c, x, z, h, r, fino, C) { if (h > H + 3) c.lerp(tmp.set(Math.floor(h * 0.55) % 2 ? '#e8b084' : '#b86c5c'), 0.4); },
    trilhas: [{ pts: [polar(104, 13), polar(110, 24), polar(98, 36), polar(104, 60)], larg: 1.8, cor: '#f8dcac', beira: '#c89468', luz: '#fff0cc' }, { pts: [polar(196, 13), polar(205, 24), polar(222, 38), polar(224, 58)], larg: 1.6, cor: '#f8dcac', beira: '#c89468', luz: '#fff0cc' }],
    plantas: [{ t: 'tufo', n: 190, r: [15, 60], s: [0.5, 0.95], cor: ['#e8c878', '#c8bc70', '#d8a860'], some: true }, PEDRA(56, ['#e0b08c', '#c88c70', '#f0c8a0']), { t: 'copa', n: 26, r: [22, 60], s: [0.9, 1.4], cor: ['#a6b468', '#92a05c'], chao: 1.4 }, CAPIM(260, ['#e8c878', '#d4bc70'], [15, 38])],
    fica: { 0: 0.5 - H, 1: 0.5 - H, 2: 0.5 - H, 3: 0.5 - H }, nuvens: { n: 9, y: 16, dy: 30, s: 25, cor: '#ffe4d0', base: '#d890a0' }, vida: { passaros: { cor: '#6a3c5c', n: 6 }, folhas: false, borboletas: false }, extra,
  };

  M.termas = {
    margem: { rocha: 0.2, areia: '#cfc4c8', pedra: '#6f6b88', onda: 0.05, seca: 0.35, larga: 0.1 },
    praia: 0.16,
    ombro: 8, fundo: 0, oceano: true, neve: 5, pedraDe: 0.7, bruma: '#d8b4cc', brumaSol: '#ffd4c0', neblina: [30, 100, 30], sombra: '#2b2748', perfil: (x, z, r) => 0.6 + pr(15, 40, r) * 1.4 + onda(x, z, 7, 4) * pr(15, 30, r),
    picos: [{ a: 236, d: 84, r: 46, h: 38, liso: true, cratera: 0.86 }, { a: 205, d: 98, r: 40, h: 26 }, { a: 270, d: 96, r: 40, h: 28 }, ...fila(6, 300, 92, 40, 27)],
    cor: { chao: '#5f5c78', chao2: '#747090', longe: '#6c6888', rocha: '#6c6890', rocha2: '#524c78', neve: '#fbf6ff', musgo: '#7fa86a', areia: '#e4d0cc' }, toques: ['#8c88a8', '#4c4868'],
    pinta(c, x, z, h, r, fino, C) { c.lerp(C.musgo, pr(0.5, 0.62, soma(x * 0.08, z * 0.08, 35)) * 0.8 * pr(8, 3, h)); }, agua: { raso: '#b4f8ec', fundo: '#4cc8cc', forca: 0.5 },
    plantas: [{ t: 'pinheiro-neve', n: 90, r: [18, 70], s: [0.8, 1.5], cor: ['#ffffff', '#dfeef4'], mata: 0.5, chao: 1.4, ladeira: 0.9 }, PEDRA(70, ['#6f6b88', '#88849c', '#56526c'], [14.8, 50]), { t: 'tufo', n: 150, r: [15, 45], s: [0.5, 0.9], cor: ['#b4c488', '#94ac78'], some: true }],
    nuvens: { n: 10, y: 14, dy: 30, s: 25, cor: '#fff0f4', base: '#c8a4c4' }, vida: { caindo: { cor: '#ffffff', n: 120, tam: 0.11, vel: 0.7, sempre: 0.3 }, folhas: false, borboletas: false, passaros: { cor: '#5a4c78', n: 6 } }, extra,
  };

  const acacias = Array.from({ length: 20 }, (_, j) => [...polar(196 + j * 137.5, 21 + acaso(j, 71) * 38), 1 + acaso(j, 72) * 0.7]);
  M.savana = {
    ombro: 14, fundo: -2, neve: 27, pedraDe: 1, bruma: '#f0a884', brumaSol: '#ffcc84', neblina: [34, 125, 30], sombra: '#7a4a4c', astro: { a: 214, alto: 7, tam: 2.6, cor: '#fff0b8', halo: 0.8 },
    perfil: (x, z, r) => -1.6 * pr(15, 40, r) + onda(x, z, 8, 5) * pr(18, 40, r),
    picos: [{ a: 248, d: 108, r: 60, h: 40, liso: true, cratera: 0.8 }, { a: 290, d: 118, r: 46, h: 15, liso: true }, { a: 200, d: 114, r: 40, h: 11, liso: true }, ...fila(5, 330, 108, 40, 14, { liso: true })],
    cor: { chao: '#dcae62', chao2: '#e8c074', longe: '#d8a460', rocha: '#c88470', neve: '#fff4f0' }, toques: ['#f4d48c', '#b8844c'], pinta(c, x, z, h) { c.lerp(tmp.set('#9c7ca4'), pr(5, 20, h) * 0.75); },
    rios: [{ larg: 5, n: 54, pts: [[...polar(172, 120), -2.2], [...polar(184, 66), -2.3], [...polar(206, 40), -2.4], [...polar(244, 36), -2.4], [...polar(278, 48), -2.5], [...polar(296, 90), -2.6]] }], agua: { raso: '#ffd8a4', fundo: '#c88c94', brilho: '#fff0c0', forca: 0.7 },
    marcos(o, { altura }) { for (const [x, z, s] of acacias) { const y = altura(x, z) - 0.1; o.cano(0.1 * s, 0.18 * s, 2.5 * s, '#8a5a4c', '#5f3a48', { x, y, z, lados: 6 }); for (const [a, b, q, r] of [[0.1, 0, 2.65, 1.7], [1.3, 0.3, 2.35, 0.95], [-0.9, -0.3, 2.4, 1]]) o.bola(r * s, '#acae54', '#6c6c4c', { x: x + a * s, y: y + q * s, z: z + b * s, sy: 0.24, d: 1 }); } },
    plantas: [{ t: 'tufo', n: 320, r: [14.8, 60], s: [0.6, 1.15], cor: ['#f2cf74', '#e0b458', '#c8a454'] }, CAPIM(420, ['#f2cf74', '#e0b458', '#c8b45c'], [11, 36]), PEDRA(34, ['#d8a080', '#c08070'])],
    fica: { 2: 1.1, 3: 1 }, nuvens: { n: 9, y: 16, dy: 28, s: 26, cor: '#ffe4c8', base: '#e09a8c' }, vida: { passaros: { cor: '#6a4a60', n: 9 }, folhas: false, borboletas: false }, extra,
  };

  M.ruinas = {
    ombro: 12, fundo: -5, pedraDe: 1.1, bruma: '#c8dcc4', brumaSol: '#fff0c4', neblina: [36, 115, 34], sombra: '#3f5c4c', perfil: (x, z, r) => mix(0, -4, pr(18, 50, r)) + onda(x, z, 9, 9) * pr(18, 42, r),
    picos: [...fila(8, 200, 96, 42, 25, { liso: true }), { a: 240, d: 78, r: 34, h: 20, liso: true }],
    cor: { chao: '#92b860', chao2: '#a8c46c', longe: '#90b070', rocha: '#c8b8a0' }, toques: ['#b8d480', '#789c50'],
    trilhas: [{ pts: [polar(100, 13), polar(96, 24), polar(108, 38), polar(100, 58)], larg: 2, cor: '#e4d4b4', beira: '#a8a080', luz: '#f8ecd0' }, { pts: [polar(206, 14), polar(212, 26), polar(230, 40), polar(236, 60)], larg: 1.6, cor: '#e4d4b4', beira: '#a8a080', luz: '#f8ecd0' }],
    marcos(o, { altura }) { for (let j = 0; j < 14; j++) { const [x, z] = polar(150 + j * 24, 19 + acaso(j, 74) * 14), h = 0.8 + acaso(j, 75) * 2.8, y = altura(x, z) - 0.2; o.cano(0.42, 0.5, h, '#e4d6ba', '#a89a94', { x, y, z, lados: 10 }); if (j % 3 === 0) o.caixa(1.3, 0.4, 1.3, '#e8dcc4', '#b8a898', { x, y: y + h, z }); } },
    plantas: [{ t: 'cipreste', n: 70, r: [17, 80], s: [0.9, 1.7], cor: ['#5f9058', '#4f8058'], mata: 0.48, chao: 0.9 }, { t: 'copa', n: 110, r: [18, 90], s: [0.8, 1.5], cor: ['#94b468', '#a8c078', '#80a860'], mata: 0.46, chao: 1.5 }, PEDRA(50, ['#e4d6ba', '#c8b8a4'], [13, 45]), CAPIM(520, ['#a8cc74', '#c0d888', '#8cb860']), FLOR(300, ['#ff8f7a', '#ffffff', '#ffd45c'])],
    fica: { 0: 1.3, 1: 1.6 }, nuvens: { n: 11, y: 16, dy: 32, s: 25 }, vida: { passaros: { cor: '#5c6478', n: 8 }, folhas: { cor: ['#c4e08c', '#ffd8b0'], tam: 0.8 } }, extra,
  };

  // colinas de talhões, com linhas do plantio; serve ao trigo e à lavanda
  const talhao = (cores, passo) => (c, x, z, h, r, fino) => { const u = (x * 0.9 + z * 0.43) / 17, v = (z * 0.9 - x * 0.43) / 13, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, e = Math.min(fu, 1 - fu, fv, 1 - fv), q = acaso(i, j + 7), k = pr(15.5, 19, r) * pr(0.02, 0.05, e) * pr(9, 4, h); if (q < 0.12) return; const w = q > 0.5 ? fu * 17 : fv * 13; c.lerp(tmp.set(cores[Math.floor(q * 97) % cores.length]).multiplyScalar(fino ? 1 + Math.sin(w * passo) * 0.13 : 1), k * 0.92); };
  const colinas = (x, z, r) => mix(0, -5, pr(16, 46, r)) + onda(x, z, 12, 11) * pr(16, 40, r);
  M.trigal = {
    ombro: 12, fundo: -6, pedraDe: 2, bruma: '#e0dcc4', brumaSol: '#ffe4ac', neblina: [38, 120, 34], sombra: '#6a5a4c', perfil: colinas, picos: fila(10, 190, 100, 46, 21, { liso: true }),
    cor: { chao: '#b0c060', chao2: '#c4c868', longe: '#c4b860', rocha: '#a88c6c' }, toques: ['#d4d480', '#94a850'], pinta: talhao(['#ecc458', '#f4d070', '#dcb04c', '#e8bc54', '#a8bc5c'], 5),
    trilhas: [{ pts: [polar(94, 13), polar(98, 24), polar(86, 38), polar(92, 60)], larg: 1.9, cor: '#e0bc88', beira: '#a88a5c', luz: '#f4dcac' }, { pts: [polar(222, 14), polar(216, 26), polar(228, 38), polar(214, 56)], larg: 1.6, cor: '#e0bc88', beira: '#a88a5c', luz: '#f4dcac' }],
    vila: [[34, -30], [39, -26], [33, -24], [-46, 6], [-50, 11]].map(([x, z], j) => [x, z, j * 1.4, 1.1, ['#c8584c', '#d87850'][j % 2]]),
    plantas: [{ t: 'feno', n: 34, r: [18, 60], s: [0.9, 1.2], cor: ['#ffffff'], fixo: true, chao: 1 }, { t: 'copa', n: 80, r: [22, 90], s: [0.9, 1.6], cor: ['#8cb858', '#a4cc68', '#78a850'], mata: 0.56, chao: 1.5 }, { t: 'tufo', n: 420, r: [14.4, 34], s: [0.55, 0.85], cor: ['#f6cc62', '#eebc50', '#ffd97a'], junto: 1.1 }, FLOR(160, ['#e8504c', '#ff7a5c', '#ffffff'], [13, 28])],
    fica: { 0: -1.6, 1: -1.4, 2: -3.4 }, nuvens: { n: 11, y: 16, dy: 32, s: 26 }, vida: { passaros: { cor: '#5c5068', n: 9 }, folhas: { cor: ['#ffe08c', '#ffffff'], tam: 0.7 } }, extra,
  };

  M.lavanda = {
    ombro: 12, fundo: -6, pedraDe: 0.7, bruma: '#d4b4d0', brumaSol: '#ffd8b4', neblina: [36, 110, 34], sombra: '#5a4470', perfil: colinas, picos: [...fila(7, 176, 100, 44, 17, { liso: true }), { a: 232, d: 118, r: 40, h: 32 }, { a: 258, d: 122, r: 40, h: 27 }],
    cor: { chao: '#b0b874', chao2: '#c4c47c', longe: '#a89cb4', rocha: '#d0c0cc', rocha2: '#b0a0bc' }, toques: ['#d0cc90', '#949c64'], pinta: talhao(['#9a7cd8', '#a98ae4', '#8a6ccc', '#b094e4', '#b4bc74', '#e0c474'], 5),
    trilhas: [{ pts: [polar(94, 13), polar(98, 24), polar(88, 38), polar(94, 60)], larg: 1.8, cor: '#e4ccac', beira: '#a88c84', luz: '#f8e8cc' }],
    vila: [[30, -34], [36, -30], [30, -27], [-44, 2]].map(([x, z], j) => [x, z, j * 1.4, 1.1, ['#d8825c', '#c86c54'][j % 2]]),
    plantas: [{ t: 'cipreste', n: 54, r: [18, 80], s: [1, 1.8], cor: ['#5f8f6a', '#4f8060'], mata: 0.52, chao: 0.9 }, { t: 'copa', n: 46, r: [24, 90], s: [0.8, 1.4], cor: ['#a4b47c', '#90a470'], mata: 0.55, chao: 1.4 }, { t: 'tufo', n: 620, r: [14, 40], s: [0.7, 1.05], cor: ['#a98ae4', '#9a78d8', '#b89cf0'], junto: 1.1, mata: 0.36 }, CAPIM(200, ['#c4c884', '#b0b874'])],
    fica: { 3: 0.2 }, nuvens: { n: 10, y: 16, dy: 32, s: 25, cor: '#fff4f4', base: '#d0b4d8' }, vida: { passaros: { cor: '#5c4c80', n: 7 }, folhas: { cor: ['#c8a8f4', '#ffffff'], tam: 0.7 } }, extra,
  };

  // no alto: o chão despenca em volta e os picos saem do mar de nuvens
  M.altodaserra = {
    ...M.neve, R0: 13.9, pisoProprio: true, beira: degrau('altodaserra'), ombro: 6, marcos: undefined, vila: undefined, lagos: undefined, trilhas: undefined, livre: undefined, bruma: '#d4e0f6', brumaSol: '#ffe8dc', neblina: [26, 105, 14],
    perfil: (x, z, r) => mix(0, -24, pr(16, 36, r)) + onda(x, z, 2, 8) * pr(16, 30, r) + (H + 3 * pr(-14, -34, z) + 22 * pr(36, 60, r)) * lado(x, z, 285, 26),
    plantas: M.neve.plantas.map(p => p.t === 'pinheiro-neve' ? { ...p, n: 120, r: [16, 60] } : p),
    vida: { caindo: { cor: '#ffffff', n: 240, tam: 0.13, vel: 1, sempre: 0.35 }, folhas: false, borboletas: false, passaros: { cor: '#5f6a94', ponta: '#46507c', n: 5 } },
    extra: a => { const f = Pecas.CENARIO2.vapor(a.cena, Array.from({ length: 16 }, (_, j) => { const [x, z] = polar(j * 22.5, 34 + (j % 3) * 9); return [x + 4, -10, z + 4]; }), 15, '#ffffff', 3, 0.5); return f; },
  };

  M.observatorio = {
    ombro: 6, fundo: -15, neve: 12, pedraDe: 0.7, estrelas: 1300, via: true, astro: { a: 218, alto: 17, tam: 2.4, cor: '#f0f2ff', halo: 0.45 }, bruma: '#6c5ca4', brumaSol: '#b884b4', neblina: [30, 110, 18], sombra: '#1c1c48',
    perfil: (x, z, r) => mix(0, -15, pr(15, 34, r)) + onda(x, z, 14, 7) * pr(16, 32, r) + 15 * Math.exp(-((x + 13.5) ** 2 + (z + 31) ** 2) / 90) * pr(15, 20, r), picos: [...fila(9, 190, 94, 44, 38), { a: 204, d: 66, r: 30, h: 26 }, { a: 290, d: 68, r: 30, h: 24 }],
    cor: { chao: '#5c6494', chao2: '#6c74a4', longe: '#5058a0', rocha: '#5a5894', rocha2: '#46437c', neve: '#c4ccf8' }, toques: ['#7c88b8', '#48507c'],
    plantas: [{ t: 'pinheiro', n: 170, r: [16, 80], s: [0.9, 1.7], cor: ['#5c74a4', '#4c6494', '#6c80b0'], mata: 0.42, ladeira: 1.1, chao: 1.4 }, PEDRA(44, ['#8a8cb8', '#7476a4']), CAPIM(260, ['#8c98c8', '#7480b4'], [11, 30])],
    lagos: [{ x: polar(238, 50)[0], z: polar(238, 50)[1], r: 13, y: -14.4 }], agua: { raso: '#8c9ce0', fundo: '#3c4490', brilho: '#f0f2ff', forca: 0.7 }, fica: { 4: 0.5 },
    nuvens: { n: 8, y: 10, dy: 16, s: 24, cor: '#8c7cc0', base: '#4c4488', op: 0.6 }, vida: { passaros: false, folhas: false, borboletas: false }, extra,
  };

  // ponta de terra: falésia em toda a volta e o mar lá embaixo; os rochedos do fundo já nascem com a base na altura certa
  M.penhasco = {
    pisoProprio: true, R0: 13.9, beira: degrau('penhasco'), ombro: 3, oceano: true, yMar: -10.5, fundo: -13, praia: 0.6, pedraDe: 1.1, bruma: '#ecc0ac', brumaSol: '#ffd09c', neblina: [42, 130, 40], sombra: '#5a5470', perfil: () => -13,
    picos: [[262, 84, 24, 23], [246, 96, 30, 26], [276, 100, 26, 24], [214, 92, 24, 22], [300, 88, 18, 20], [186, 84, 14, 18], [330, 96, 20, 21], [20, 104, 18, 19]].map(([a, d, r, h]) => ({ a, d, r, h, mesa: true, ilha: true, y0: -13 })),
    cor: { chao: '#a0bc68', chao2: '#b4c878', longe: '#98b46c', rocha: '#dccab6', rocha2: '#b8a4a4', areia: '#ecdcc4' }, agua: { raso: '#8cdcdc', fundo: '#3c7cac', brilho: '#ffe8cc', forca: 0.6 },
    plantas: [{ t: 'copa', n: 60, r: [60, 104], s: [1.1, 1.8], cor: ['#8cac64', '#7a9c60'], baixo: 4 }], fica: { 0: 13, 1: 13, 2: 13, 3: 13, 5: 13 },
    nuvens: { n: 11, y: 8, dy: 30, s: 26, cor: '#fff0e4', base: '#dca8ac' }, extra,
    vida: { passaros: { cor: '#ffffff', ponta: '#a8a4c0', n: 11, bate: 7 }, folhas: false, borboletas: false },
  };

  // a cidade continua: quarteirões até onde a vista alcança, com praça do lado de quem olha
  const r2 = Math.hypot, PREDIOS = []; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
    const x = i * 7.4 + (acaso(i, j + 80) - 0.5), z = j * 7.4 + (acaso(j, i + 90) - 0.5), r = Math.hypot(x, z); if (r > 66 || r < 27 || (r < 50 && lado(x, z, 58, 38) > 0.4) || (r < 34 && (z < -14 && Math.abs(x) < 19 || x < -12 && Math.abs(z) < 16))) continue;
    if ([[z, 11.4, 6.6], [x, 11.4, 6.6], [z, -16.4, 6.2], [x, -13.6, 5.4]].some(([v, c, l]) => Math.abs(v - c) < l)) continue; PREDIOS.push([x, z, 5 + acaso(i, j + 81) * 1.6, 7 + acaso(i, j + 82) * 9 + pr(40, 62, r) * 6, Math.floor(acaso(i, j + 83) * 7)]);
  }
  const FACHADA = ['#f0b894', '#a8c8c4', '#f4d894', '#d890a0', '#a8a4d8', '#f0ccb0', '#90b8d8'], PE = ['#9c6878', '#64749c', '#a47c7c', '#84507c', '#5c589c', '#986c84', '#52649c'];
  M.esquina = {
    pisoProprio: true, R0: 13.9, ombro: 2, beira: () => -0.03, perfil: () => -0.03, fundo: -0.03, bruma: '#d88c94', brumaSol: '#ffb488', neblina: [30, 92, 44], sombra: '#3c3460', cor: { chao: '#b0a4b8', chao2: '#b8acbc', longe: '#a094b0' }, toques: ['#c4b8c4', '#a094a8'],
    trilhas: [[[-70, 11.4], [70, 11.4], 5.6], [[11.4, -70], [11.4, 70], 5.6], [[-70, -16.4], [70, -16.4], 5], [[-13.7, -70], [-13.7, 70], 3.6]].map(([a, b, larg]) => ({ pts: [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], larg, cor: '#6c6684', beira: '#d4c8cc', luz: '#706a88' })),
    marcos(o) {
      for (const [x, z, w, h, c] of PREDIOS) {
        o.caixa(w, h, w, FACHADA[c], PE[c], { x, y: -0.1, z }).caixa(w + 0.4, 0.3, w + 0.4, '#fff0e0', '#d8b8b8', { x, y: h, z });
        const dx = Math.abs(x) > Math.abs(z), s = -Math.sign(dx ? x : z), a = Math.floor((h - 1) / 2); for (let l = 0; l < a; l++) for (let q = -1; q <= 1; q++) { const luz = acaso(l * 7 + q, Math.round(x * 3 + z)) > 0.35; if (!luz && r2(x, z) > 44) continue; const k = luz ? '#ffd888' : '#5c5c90', u = q * w * 0.3, y = 0.95 + l * 2; dx ? o.caixa(0.12, 1.1, 0.8, k, k, { x: x + s * w / 2, y, z: z + u }) : o.caixa(0.8, 1.1, 0.12, k, k, { x: x + u, y, z: z + s * w / 2 }); }
      }
    },
    plantas: [{ t: 'copa', n: 34, r: [19, 44], s: [0.9, 1.3], cor: ['#e89a5c', '#f0b468', '#d8805c'], chao: 1.4, onde: (x, z) => lado(x, z, 58, 34) > 0.4 && x > 15 && z > 15 }, { t: 'moita', n: 30, r: [20, 42], s: [0.8, 1.2], cor: ['#94b46c', '#a8c078'], onde: (x, z) => x > 15.5 && z > 15.5 }],
    pinta(c, x, z) { if (x > 15.6 && z > 15.6 && x < 46 && z < 46) c.set('#8cb06c'); },
    fica: { 0: 0, 1: 0 }, nuvens: { n: 9, y: 22, dy: 28, s: 25, cor: '#ffc8b0', base: '#a8709c' }, vida: { passaros: { cor: '#4c3c68', n: 7 }, folhas: { cor: ['#f0b468', '#e08a5c'], tam: 0.8 }, borboletas: false }, extra,
  };

  M.enseada = {
    margem: { areia: '#ffedc4', onda: 1, seca: 1.4, pedras: 12, pedraCor: ['#dcc8b8', '#c4acb0'], bichos: { siri: '#ec6a4c', aves: [{ dorso: '#a9b8d0', ponta: '#4a5270', bico: '#ffb43c', tam: 1.25 }] } },
    ombro: 5, oceano: true, yMar: -0.25, fundo: -4, praia: 1.6, pedraDe: 1, bruma: '#bfe8f0', brumaSol: '#fff4dc', neblina: [36, 115, 30], sombra: '#7a5a6a',
    perfil: (x, z, r) => 0.2 + pr(-10, -36, z) * (2 + soma(x * 0.07, z * 0.07, 6) * 7) + pr(-9, -30, x) * 3 * soma(x * 0.06, z * 0.06, 9),
    picos: [{ a: 262, d: 74, r: 34, h: 21, liso: true }, { a: 234, d: 90, r: 40, h: 26, liso: true }, { a: 208, d: 82, r: 32, h: 18, liso: true }, { a: 296, d: 82, r: 30, h: 19, liso: true }, { a: 330, d: 72, r: 16, h: 15, ilha: true, y0: -4 }, { a: 20, d: 92, r: 22, h: 18, ilha: true, y0: -4 }, { a: 96, d: 100, r: 26, h: 17, ilha: true, liso: true, y0: -4 }],
    cor: { chao: '#ffe2ac', chao2: '#f8d498', longe: '#80c47c', rocha: '#d0b4a4', rocha2: '#a890a0', areia: '#ffe8b8' }, toques: ['#fff0cc', '#e4bc84'], pinta(c, x, z, h, r, fino, C) { c.copy(C.chao).lerp(C.longe, pr(1, 2.4, h + (soma(x * 0.12, z * 0.12, 15) - 0.5) * 2)); }, agua: { raso: '#94f0dc', fundo: '#2494cc', forca: 0.55 },
    plantas: [{ t: 'palmeira', n: 50, r: [16, 56], s: [0.85, 1.35], cor: ['#6fbf8a', '#5fae7c', '#8ccc84'], chao: 1.3, mata: 0.36, ladeira: 1 }, { t: 'copa', n: 110, r: [30, 104], s: [1, 1.9], cor: ['#7cc078', '#69b070', '#96cc7c'], baixo: 2, chao: 1.6 }, PEDRA(30, ['#d8bcb0', '#c0a4a8'], [14.6, 40]), CAPIM(260, ['#a8d07c', '#c0d88a'], [12, 40])],
    nuvens: { n: 11, y: 12, dy: 30, s: 26 }, extra,
    vida: { passaros: { cor: '#ffffff', ponta: '#9fb0cc', n: 7, bate: 7 }, folhas: false, borboletas: false, barcos: [{ a0: 100, a1: 10, d: 50, casco: '#ff7f6a', vela: '#ffffff', tam: 1.4, dur: 190, fase: 0.4 }, { a0: 340, a1: 420, d: 76, casco: '#4c9ce0', vela: '#ffe8b8', tam: 1.6, dur: 230, fase: 0.2 }] },
  };
})();
