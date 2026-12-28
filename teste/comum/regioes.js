// Regiões: cada uma junta várias construções (subfases) num lugar só. Carregar depois de fases.js.
// Obra: id em texto (nunca muda: é o que fica gravado) · fase = número da fase publicada, ou mapa + etapas para obra que só existe aqui
//   lugar [x, z] do meio da casa na região, y = altura do terreno ali, giro 0 a 3 · morador [x, z, giro] a partir do lote · placa [x, z] · muda = o que aparece quando a casa fica pronta (ver cidade.js)
// O progresso das fases continua em jogo-construcao:fases, por número. Aqui só se guarda o que é da região: { feitas: [ids], pousou: [ids] }.
(function () {
  const { pr, soma } = window.Cenario;
  const morro = (x, z, a, b, r) => Math.hypot((x - a), (z - b)) / r;

  // ---------- Enseada dos Pescadores ----------
  // o mar fica à esquerda; a praia sobe a tela e termina numa ponta de pedra, onde vai o farol
  const costa = z => -4.5 + (soma(z * 0.09, 3, 5) - 0.5) * 3 - 14 * pr(-6, -15, z) * (1 - pr(-31, -40, z)) + 9 * pr(-36, -58, z) - 5 * pr(24, 46, z);
  const altura = (x, z) => {
    const s = x - costa(z), d = morro(x, z, -5, -21, 12.4) + (soma(x * 0.2, z * 0.2, 9) - 0.5) * 0.12;
    let h = -2.8 + 2.8 * pr(-6, 1.2, s); h += pr(17, 46, x + (soma(z * 0.06, 1, 4) - 0.5) * 8) * (2 + soma(x * 0.07, z * 0.07, 6) * 9) * pr(0, 6, s);
    return Math.max(h, -2.8 + 4.2 * pr(1.3, 1.02, d));
  };
  // a beira do caminho: distância até a trilha, para plantar flor e capim rente a ela, e o chão que cada casa ocupa, para nada nascer dentro
  const TRILHA = [[[-3.4, 17], [0, 15.6], [4, 13], [9.4, 8.6], [13.4, 3], [13, -4], [9, -9.4], [4, -11.6], [1.4, -14.6]], [[13.4, 3], [19, 5], [27, 4], [38, 8]]];
  const beira = (x, z) => { let m = 1e9; for (const t of TRILHA) for (let j = 1; j < t.length; j++) { const [ax, az] = t[j - 1], [bx, bz] = t[j], dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * u, z - az - dz * u)); } return m; };
  const CHAO_DAS_CASAS = [[-9, 17, 4.6, 4.8], [5, 1.4, 5.5, 7.4], [-5, -21, 9.7, 9.4]], RESERVADO = [[-4.4, 18.5], [-3.6, 14.8], [11.2, 4.8], [-1.6, 5.8], [-0.2, 7.4], [2.4, 3.3], [2.4, -14.4], [-4.4, -16.6]]; // casa com folga; placas, moradores e guarda-sol
  const ENSEADA = {
    id: 'enseada', nome: 'Enseada dos Pescadores', problema: 'A praia é bonita, mas de noite é um breu, e os barcos dormem longe.', musica: 'praia', poeira: '#ffe9bc',
    mapa: {
      id: 'regiao-enseada', nome: 'Enseada dos Pescadores', dia: true, lista: [], morador: [500, 500],
      ceu: '#3f5fae 0%,#8c8fcf 34%,#f2b09c 68%,#ffe0a8 100%', hemi: ['#e4d8ff', '#e8b08c', 1.75], sol: ['#ffdcaa', 2.6, [13, 12, 8]],
      mundo: {
        R0: 2, ombro: 3, oceano: true, yMar: -0.25, fundo: -4, praia: 0.34, pedraDe: 0.8, bruma: '#efc4b4', brumaSol: '#ffe2b0', neblina: [52, 120, 30], sombra: '#7a5a6a', olhar: [0.35, 0.8, 1],
        perfil: altura,
        picos: [{ a: 300, d: 104, r: 40, h: 22, liso: true }, { a: 330, d: 88, r: 38, h: 20, liso: true }, { a: 5, d: 92, r: 40, h: 22, liso: true }, { a: 232, d: 112, r: 22, h: 15, ilha: true, liso: true, y0: -4 }, { a: 196, d: 104, r: 18, h: 13, ilha: true, y0: -4 }],
        cor: { chao: '#ffdfa6', chao2: '#f6d096', longe: '#8cc474', rocha: '#b8a0a4', rocha2: '#93809a', areia: '#e8bf88' }, toques: ['#fff0cc', '#e4bc84'],
        pinta(c, x, z, h, r, fino, C) { const s = x - costa(z), f = soma(x * 0.12, z * 0.12, 15) - 0.5; c.copy(C.chao).lerp(C.chao2, pr(0.4, 0.7, f + 0.5)).lerp(C.longe, Math.max(pr(9, 13, s + f * 7) * pr(3, 9, x), pr(0.5, 1.1, h) * (1 - pr(0.94, 1.12, morro(x, z, -5, -21, 12)))) * 0.92); },
        agua: { raso: '#8fe8dc', fundo: '#2f8fc4', forca: 0.6 },
        trilhas: [{ pts: TRILHA[0], larg: 1.9, cor: '#f3dcae', beira: '#c9a270', luz: '#fff2cf' }, { pts: TRILHA[1], larg: 1.7, cor: '#f3dcae', beira: '#c9a270', luz: '#fff2cf' }],
        livre: (x, z) => CHAO_DAS_CASAS.some(([a, b, c, d]) => Math.abs(x - a) < c && Math.abs(z - b) < d) || RESERVADO.some(([a, b]) => Math.hypot(x - a, z - b) < 1.7),
        plantas: [
          { t: 'palmeira', n: 40, r: [9, 52], s: [0.85, 1.3], cor: ['#6fbf8a', '#5fae7c', '#8ccc84'], chao: 1.3, ladeira: 0.6, onde: (x, z) => { const s = x - costa(z); return s > 3 && s < 26; } },
          { t: 'copa', n: 90, r: [18, 90], s: [0.9, 1.7], cor: ['#7cb870', '#94c274', '#69a868', '#e0a868'], chao: 1.6, ladeira: 1, onde: x => x > 17 },
          { t: 'moita', n: 34, r: [8, 40], s: [0.6, 1.1], cor: ['#7cb870', '#98c47c'], ladeira: 0.8, onde: (x, z) => x - costa(z) > 7 },
          { t: 'pedra', n: 46, r: [10, 46], s: [0.4, 1.5], cor: ['#c8b0ac', '#a898ac', '#dcc4b4'], ladeira: 3, some: true, onde: (x, z) => { const d = morro(x, z, -5, -21, 12.4); return d > 0.98 && d < 1.35 || x - costa(z) < 3; } },
          { t: 'capim', n: 300, r: [6, 44], s: [0.7, 1.2], cor: ['#a8cc74', '#c0d88a', '#8cbc6c'], junto: 1.1, perto: false, ladeira: 1, onde: (x, z) => x - costa(z) > 7 },
          { t: 'flor', n: 280, r: [3, 42], s: [0.9, 1.5], cor: ['#ffffff', '#ffd23c', '#ff8fa8', '#ff9d6c', '#c9a0ff'], ladeira: 1, folga: 0.05, fixo: true, semente: 2, onde: (x, z) => beira(x, z) < 3.4 },
          { t: 'capim', n: 300, r: [3, 42], s: [0.7, 1.2], cor: ['#a8cc74', '#c0d88a', '#8cbc6c', '#d8cc8a'], junto: 1.1, perto: false, ladeira: 1, folga: 0.1, fixo: true, semente: 4, onde: (x, z) => beira(x, z) < 4.2 },
          { t: 'moita', n: 32, r: [3, 42], s: [0.55, 0.95], cor: ['#7cb870', '#98c47c', '#6fae7a'], ladeira: 0.8, folga: 0.9, fixo: true, semente: 6, onde: (x, z) => beira(x, z) < 5 },
          { t: 'flor', n: 130, r: [6, 36], s: [0.9, 1.4], cor: ['#ffffff', '#ffd23c', '#ff8fa8', '#ff9d6c'], ladeira: 1, some: true, onde: (x, z) => x - costa(z) > 8 }],
        nuvens: { n: 10, y: 14, dy: 30, s: 25, cor: '#fff0e4', base: '#d8a8b8' },
        vida: { passaros: { cor: '#ffffff', ponta: '#9fb0cc', n: 7, bate: 7 }, folhas: false, borboletas: false, barcos: [{ a0: 205, a1: 160, d: 60, casco: '#e8574c', vela: '#fff6e6', tam: 1.5, dur: 170, fase: 0.45 }] },
      },
    },
    // o que mora na beira do caminho, feito com as peças do jogo e desenhado de uma vez só: [peça, x, z, giro em graus]
    enfeites: [['caixaspeixe', -2.2, 19.2, 20], ['rede', 0.2, 18.6, -30], ['barril', 2.2, 18.5, 0], ['caixote', 3.2, 18.0, 15], ['canoa', 3.2, 10.0, 60],
      ['postinho', 5.1, 14.8, 0], ['cerca', 6.26, 13.87, 39.2], ['cerca', 8.0, 12.45, 39.2], ['cerca', 9.75, 11.03, 39.2],
      ['barril', 15.2, 5.9, 0], ['caixote', 16.1, 6.3, 30], ['postinho', 15.4, 1.6, 0], ['banco', 15.5, -0.6, -90], ['canteiro', 15.6, -2.9, 90],
      ['cerca', 13.8, -6.45, 126.5], ['cerca', 12.46, -8.26, 126.5], ['postinho', 10.9, -10.7, 0], ['barril', 7.4, -12.5, 0], ['caixote', 6.5, -13.3, 20]],
    rua: [[-3.4, 17], [0, 15.6], [4, 13], [9.4, 8.6], [13.4, 3], [13, -4], [9, -9.4], [4, -11.6], [1.4, -13.4]],
    obras: [
      { id: 'cabana', nome: 'Cabana do pescador', lugar: [-9, 17], y: 0, giro: 3, chao: -3, morador: [4.6, 1.5, 1.2], placa: [5.4, -2.2], muda: 'barco', fala: 'Olha lá, acendeu uma janela. A enseada está acordando.', noMar: true,
        mapa: 'cais', etapas: [
        ['Estacas', [['ponte',-4,3,-1,0,0],['palafita',-5,4,0,0,7],['palafita',-4,4,0,0,7],['palafita',-3,4,0,0,7],['palafita',-3,5,0,0,7],['palafita',-4,5,0,0,7],['palafita',-5,5,0,0,7]]],
        ['Paredes de bambu', [['janela',-5,4,0,3,7],['parede',-5,4,0,2,7],['porta',-4,4,0,2,7],['parede',-3,4,0,2,7],['janela',-3,4,0,1,7],['janela',-3,5,0,1,7],['janela',-3,5,0,0,7],['janela',-4,5,0,0,7],['janela',-5,5,0,0,7],['janela',-5,5,0,3,7]]],
        ['Por dentro', [['cama',-5,5,0,0,0],['fogao',-3,5,0,3,0],['bau',-5,4,0,1,0],['tapete',-4,4,0,0,0],['poltrona',-4,5,0,0,0]]],
        ['Telhado', [['canto',-5,4,1,2,7],['telhado',-4,4,1,2,7],['canto',-3,4,1,1,7],['canto',-3,5,1,0,7],['telhado',-4,5,1,0,7],['canto',-5,5,1,3,7]]],
      ] },
      { id: 'praia', nome: 'Casa de praia', fase: 2, lugar: [5, 1.4], y: 0, giro: 0, morador: [-2.6, 1.9, 0.5], placa: [6.2, 3.4], muda: 'guardasol', fala: 'Devagar, devagar... Pronto. Essa já tem endereço.' },
      { id: 'farol', nome: 'Farol e a casa do faroleiro', lugar: [-5, -21], y: 1.4, giro: 0, morador: [0.6, 4.4, 0.4], placa: [7.4, 6.6], muda: 'luz', fala: 'Desce, desce... Aí! Estacionei uma casa de primeira.',
        mapa: 'praia', etapas: [
        ['Fundação do farol', [['fundtri',-2,-2,0,2,1],['fundacao',-1,-2,0,0,1],['fundacao',0,-2,0,0,1],['fundtri',1,-2,0,1,1],['fundacao',1,-1,0,0,1],['fundacao',0,-1,0,0,1],['fundacao',-1,-1,0,0,1],['fundacao',-2,-1,0,0,1],['fundacao',-2,0,0,0,1],['fundacao',-1,0,0,0,1],['fundacao',0,0,0,0,1],['fundacao',1,0,0,0,1],['fundtri',1,1,0,0,1],['fundacao',0,1,0,0,1],['fundacao',-1,1,0,0,1],['fundtri',-2,1,0,3,1],['degrau',0,2,0,0,1]]],
        ['Térreo do farol', [['janela',-1,1,0,0,1],['porta',0,1,0,0,1],['paredediag',1,1,0,0,1],['janela',1,0,0,1,1],['parede',1,-1,0,1,1],['paredediag',1,-2,0,1,1],['parede',0,-2,0,2,1],['parede',-1,-2,0,2,1],['paredediag',-2,-2,0,2,1],['parede',-2,-1,0,3,1],['parede',-2,0,0,3,1],['paredediag',-2,1,0,3,1]]],
        ['Depósito', [['escada',-1,0,0,0,1],['bau',-2,0,0,1,0],['barril',1,-1,0,0,0],['estante',-1,-2,0,0,0],['mesa',0,-2,0,0,0],['tapete',0,1,0,0,0]]],
        ['Segundo andar', [['pisotri',-2,-2,1,2,1],['piso',-1,-2,1,0,1],['piso',0,-2,1,0,1],['pisotri',1,-2,1,1,1],['piso',1,-1,1,0,1],['piso',0,-1,1,0,1],['piso',-1,-1,1,0,1],['piso',-2,-1,1,0,1],['piso',-2,0,1,0,1],['piso',0,0,1,0,1],['piso',1,0,1,0,1],['pisotri',1,1,1,0,1],['piso',0,1,1,0,1],['piso',-1,1,1,0,1],['pisotri',-2,1,1,3,1],['cerca',-2,0,1,1,1],['cerca',0,0,1,3,1],['cerca',-1,1,1,2,1],['janela',-1,1,1,0,1],['janela',0,1,1,0,1],['paredediag',1,1,1,0,1],['parede',1,0,1,1,1],['janela',1,-1,1,1,1],['paredediag',1,-2,1,1,1],['parede',0,-2,1,2,1],['parede',-1,-2,1,2,1],['paredediag',-2,-2,1,2,1],['janela',-2,-1,1,3,1],['parede',-2,0,1,3,1],['paredediag',-2,1,1,3,1]]],
        ['Quarto do faroleiro', [['escada',0,0,1,0,1],['cama',-1,-2,1,0,0],['armario',0,-2,1,0,0],['mesa',1,-1,1,0,0],['tapete',-1,-1,1,0,0]]],
        ['Varanda do faroleiro', [['pisotri',-2,-2,2,2,1],['piso',-1,-2,2,0,1],['piso',0,-2,2,0,1],['pisotri',1,-2,2,1,1],['piso',1,-1,2,0,1],['piso',0,-1,2,0,1],['piso',-1,-1,2,0,1],['piso',-2,-1,2,0,1],['piso',-2,0,2,0,1],['piso',-1,0,2,0,1],['piso',1,0,2,0,1],['pisotri',1,1,2,0,1],['piso',0,1,2,0,1],['piso',-1,1,2,0,1],['pisotri',-2,1,2,3,1],['cerca',-1,1,2,0,1],['cerca',0,1,2,0,1],['cercadiag',1,1,2,0,1],['cerca',1,0,2,1,1],['cerca',1,-1,2,1,1],['cercadiag',1,-2,2,1,1],['cerca',0,-2,2,2,1],['cerca',-1,-2,2,2,1],['cercadiag',-2,-2,2,2,1],['cerca',-2,-1,2,3,1],['cerca',-2,0,2,3,1],['cercadiag',-2,1,2,3,1]]],
        ['Lanterna', [['cerca',-1,0,2,1,1],['janela',-1,-1,2,3,3],['janela',-1,-1,2,2,3],['janela',0,-1,2,2,3],['janela',0,-1,2,1,3],['janela',0,0,2,1,3],['janela',0,0,2,0,3],['porta',-1,0,2,0,3],['janela',-1,0,2,3,3],['luminaria',-1,-1,2,0,0],['canto',-1,-1,3,2,3],['canto',0,-1,3,1,3],['canto',0,0,3,0,3],['canto',-1,0,3,3,3]]],
        ['Casa do faroleiro', [['fundacao',3,-1,0,0,1],['fundacao',4,-1,0,0,1],['fundacao',5,-1,0,0,1],['fundacao',5,0,0,0,1],['fundacao',4,0,0,0,1],['fundacao',3,0,0,0,1],['fundacao',3,1,0,0,0],['fundacao',4,1,0,0,0],['fundacao',5,1,0,0,0],['degrau',4,2,0,0,1],['parede',3,-1,0,3,0],['parede',3,-1,0,2,0],['janela',4,-1,0,2,0],['parede',5,-1,0,2,0],['parede',5,-1,0,1,0],['janela',5,0,0,1,0],['janela',5,0,0,0,0],['porta',4,0,0,0,0],['janela',3,0,0,0,0],['janela',3,0,0,3,0]]],
        ['Móveis da casa', [['cama',3,-1,0,0,0],['fogao',4,-1,0,0,0],['estante',5,-1,0,0,0],['mesa',5,0,0,0,0],['tapeteg',3,0,0,0,0]]],
        ['Telhado da casa', [['canto',3,-1,1,2,0],['telhado',4,-1,1,2,0],['canto',5,-1,1,1,0],['canto',5,0,1,0,0],['telhado',4,0,1,0,0],['canto',3,0,1,3,0],['chamine',4,-1,1,2,1]]],
        ['Varanda', [['cerca',3,1,0,3,0],['cerca',3,1,0,0,0],['cerca',5,1,0,0,0],['cerca',5,1,0,1,0],['banco',3,1,0,0,0],['planta',5,1,0,0,0]]],
        ['Caminho', [['calcadacurva',0,3,-1,3,1],['calcada',1,3,-1,1,1],['calcada',2,3,-1,1,1],['calcada',3,3,-1,1,1],['patio',4,3,-1,0,1],['calcada',4,4,-1,0,1],['calcada',4,5,-1,0,1]]],
        ['Beira da praia', [['postinho',1,2,-1,0,0],['postinho',3,2,-1,0,0],['postinho',5,4,-1,0,0],['fogueira',1,5,-1,0,0],['banco',0,5,-1,1,0],['banco',1,4,-1,0,0],['barril',5,3,-1,0,0],['barril',5,2,-1,0,0],['caixote',5,5,-1,0,0],['bandeira',2,5,-1,0,0],['arbusto',2,2,-1,0,0],['placa',-1,4,-1,0,0],['varal',-1,2,-1,0,0],['arbusto',-2,3,-1,0,0]]],
      ] },
    ],
  };

  const LISTA = [ENSEADA], CHAVE = 'jc-teste:regiao:';
  const json = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, vetor = v => Array.isArray(v) ? v : [];
  const de = id => LISTA.find(r => r.id === id), obra = (r, id) => r && r.obras.find(o => o.id === id);
  const MOSTRA = typeof location !== 'undefined' && new URLSearchParams(location.search).has('mostra');
  const ler = r => { if (MOSTRA) { const t = r.obras.map(o => o.id); return { feitas: t, pousou: t.slice() }; } const g = json(CHAVE + r.id) || {}; return { feitas: vetor(g.feitas), pousou: vetor(g.pousou) }; };
  const gravar = (r, g) => { if (MOSTRA) return true; try { localStorage.setItem(CHAVE + r.id, JSON.stringify(g)); return true; } catch { return false; } };
  const pecas = o => o.fase ? Fases.FASES[o.fase - 1].etapas.flatMap(e => e.pecas) : o.etapas.flatMap(([, ps]) => ps.map(([t, i, k, l, r, m = 0]) => ({ t, i, k, l, r, m })));
  const guarda = (r, o) => o.fase ? `jogo-construcao:fase:${o.fase}` : `jogo-construcao:regiao:${r.id}:${o.id}`;
  const pronta = (r, o) => MOSTRA ? true : o.fase ? vetor(json('jc-teste:fases')).includes(o.fase) : ler(r).feitas.includes(o.id);
  window.Regioes = {
    LISTA, de, obra, ler, gravar, pecas, guarda, pronta, proxima: r => r.obras.find(o => !pronta(r, o)),
    comecada: (r, o) => pronta(r, o) ? 0 : vetor(json(guarda(r, o))).length,
    marcar(r, id, lista) { const g = ler(r); if (!g[lista].includes(id)) { g[lista].push(id); gravar(r, g); } },
    // a obra no formato de uma fase, para o jogo construir do mesmo jeito
    fase: (r, o) => o.fase ? Fases.FASES[o.fase - 1] : { nome: o.nome, mapa: Pecas.MAPAS.find(m => m.id === o.mapa), etapas: o.etapas.map(([nome, ps]) => ({ nome, pecas: ps.map(([t, i, k, l, q, m = 0]) => ({ t, i, k, l, r: q, m })) })) },
    construir: (r, o) => `index.html?regiao=${r.id}&` + (o.fase ? `fase=${o.fase}` : `obra=${o.id}`),
    daFase: n => { for (const r of LISTA) for (const o of r.obras) if (o.fase === n) return [r, o]; return null; },
  };
})();
