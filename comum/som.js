// Todo o som do jogo, sintetizado na hora: efeitos, voz do marceneiro (só murmúrios), latido e música.
(function () {
  const MUDO = 'jogo-construcao:semsom', VOL = 'jogo-construcao:volume', TETO = 0.84;
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v)), hz = m => 440 * Math.pow(2, (m - 69) / 12);
  let sorte = Math.random; // trocada por uma fixa nas medições
  const entre = (a, b) => a + (b - a) * sorte(), um = l => l[Math.floor(sorte() * l.length)];

  // ---------- mesa de mistura (a mesma ao vivo e nas medições) ----------
  function mesa(c) {
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    // teto suave: reta até 0,55 e curva até TETO, então soma nenhuma estoura. Sem oversample, que passaria do teto.
    const teto = c.createWaveShaper(), curva = new Float32Array(4097), J = 0.55;
    for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 4, a = Math.abs(x); curva[i] = Math.sign(x) * (a < J ? a : J + (TETO - J) * Math.tanh((a - J) / (TETO - J))); }
    teto.curve = curva;
    const K = { c, saida: teto, geral: g(1), efeitos: g(1), voz: g(1), musica: g(1), abafa: g(1) }, entra = g(0.25);
    K.efeitos.connect(K.geral); K.voz.connect(K.efeitos); K.musica.connect(K.abafa).connect(K.geral); K.geral.connect(entra).connect(teto).connect(c.destination);
    // eco curto e escuro no lugar de reverberação por convolução, que pesa no celular
    const eco = (alvo, volta) => { const e = g(1); for (const [s, r] of [[0.137, volta], [0.211, volta * 0.9]]) { const d = c.createDelay(0.5), f = c.createBiquadFilter(), v = g(r); d.delayTime.value = s; f.type = 'lowpass'; f.frequency.value = 2200; e.connect(d); d.connect(f).connect(v).connect(d); f.connect(alvo); } return e; };
    K.ecoE = eco(K.efeitos, 0.3); K.ecoM = eco(K.musica, 0.52);
    const n = Math.floor(c.sampleRate * 5), b = K.chiado = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return K;
  }
  const ganho = (K, v = 0) => { const g = K.c.createGain(); g.gain.value = v; return g; };
  const filtro = (K, tipo, f, q = 0.7) => { const b = K.c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; };
  // sobe em a, morre em d (60 dB) e termina em zero de verdade, para não clicar
  function env(p, t, a, v, d) { p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + a); p.exponentialRampToValueAtTime(v * 0.001, t + a + d); p.linearRampToValueAtTime(0, t + a + d + 0.008); return t + a + d + 0.012; }
  function pontos(p, t, d, l, k = 1) { p.setValueAtTime(l[0] * k, t); for (let i = 1; i < l.length; i++) p.linearRampToValueAtTime(l[i] * k, t + d * i / (l.length - 1)); }
  function tom(K, dest, t, { f, ate, em, tipo = 'sine', a = 0.003, d = 0.2, v = 0.2, corta, vib }) {
    const o = K.c.createOscillator(), g = ganho(K), fim = env(g.gain, t, a, v, d); o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + (em || a + d));
    if (vib) { const l = K.c.createOscillator(), q = ganho(K); l.frequency.value = vib[0]; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(vib[1], t + a + 0.25); l.connect(q).connect(o.detune); l.start(t); l.stop(fim); }
    if (corta) o.connect(filtro(K, 'lowpass', corta)).connect(g); else o.connect(g); g.connect(dest); o.start(t); o.stop(fim); return fim;
  }
  function sopro(K, dest, t, { tipo = 'bandpass', f = 1000, ate, q = 1, a = 0.002, d = 0.1, v = 0.2 }) {
    const s = K.c.createBufferSource(), b = filtro(K, tipo, f, q), g = ganho(K), fim = env(g.gain, t, a, v, d); s.buffer = K.chiado; s.loop = true;
    if (ate) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(ate, t + a + d); }
    s.connect(b).connect(g).connect(dest); s.start(t, entre(0, 4)); s.stop(fim); return fim;
  }

  // ---------- materiais: modos de vibração [razão, força, duração] + batida de chiado [filtro, Hz, Q, força, duração] ----------
  const MATERIAIS = {
    madeira: { f: 235, m: [[1, 1, 0.13], [2.57, 0.55, 0.08], [4.3, 0.3, 0.05]], r: ['bandpass', 1300, 1.2, 0.5, 0.035] },
    toras: { f: 165, m: [[1, 1, 0.18], [2.3, 0.7, 0.1], [4.1, 0.35, 0.06]], r: ['bandpass', 800, 1, 0.7, 0.05], dois: 0.06 },
    pedra: { f: 142, m: [[1, 1, 0.1], [3.4, 0.5, 0.05], [6.7, 0.4, 0.03]], r: ['bandpass', 900, 0.7, 1.4, 0.08] },
    ferro: { f: 415, m: [[1, 0.6, 0.55], [2.76, 0.5, 0.4], [5.4, 0.28, 0.24], [8.93, 0.1, 0.12]], r: ['highpass', 3000, 0.7, 0.3, 0.02] },
    tijolo: { f: 330, m: [[1, 0.8, 0.06], [2.2, 0.6, 0.045], [4.9, 0.4, 0.03]], r: ['bandpass', 1900, 0.8, 0.9, 0.06] },
    vidro: { f: 1250, m: [[1, 0.6, 0.42], [2.32, 0.4, 0.3], [4.25, 0.16, 0.16]], r: ['highpass', 5000, 0.7, 0.12, 0.012] },
    bambu: { f: 520, m: [[1, 1, 0.09], [2.9, 0.35, 0.05]], r: ['bandpass', 2300, 2, 0.35, 0.025], dois: 0.075 },
    marmore: { f: 390, m: [[1, 0.8, 0.12], [2.9, 0.5, 0.16], [6.2, 0.25, 0.1]], r: ['bandpass', 2600, 0.9, 0.5, 0.03] },
    barro: { f: 200, m: [[1, 1, 0.09], [1.9, 0.7, 0.07], [3.6, 0.25, 0.04]], r: ['lowpass', 750, 0.7, 1.6, 0.09] },
    azulejo: { f: 980, m: [[1, 0.7, 0.07], [2.6, 0.5, 0.06], [5.1, 0.2, 0.03]], r: ['bandpass', 3600, 1, 0.4, 0.02], dois: 0.05 },
    tecido: { f: 180, m: [[1, 0.25, 0.08]], r: ['lowpass', 1100, 0.5, 1.5, 0.17], mole: 0.02 },
    planta: { f: 300, m: [[1, 0.12, 0.05]], r: ['bandpass', 3400, 0.6, 1, 0.09], dois: 0.07, tres: 0.13, mole: 0.012 },
  };
  const ACAB = ['madeira', 'pedra', 'madeira', 'ferro', 'tijolo', 'vidro', 'pedra', 'bambu', 'toras', 'barro', 'marmore', 'azulejo'];
  const POR_TIPO = {}; // peças sem acabamento têm material próprio; o que não está aqui é madeira
  for (const [m, l] of Object.entries({ pedra: 'chamine lareira fornalha fonte poco laguinho calcada calcadacurva patio', ferro: 'fogao geladeira postinho lanternap tocha vela', vidro: 'espelho luminaria varal', marmore: 'banheira privada pia', tecido: 'sofa poltrona cama tapete tapeteg bandeira espantalho', planta: 'arvore pinheiro arbusto canteiro horta', barro: 'planta', toras: 'fogueira barril' })) for (const t of l.split(' ')) POR_TIPO[t] = m;
  // peça estrutural segue o acabamento; m sem uso (0) cai no material do tipo
  const material = (t, m) => m && !(window.Pecas?.VARIANTES || {})[t] ? ACAB[m] || 'madeira' : POR_TIPO[t] || 'madeira';

  function batida(K, dest, t, nome, v = 1, alto = 1) {
    const M = MATERIAIS[nome] || MATERIAIS.madeira; let fim = t;
    [0, M.dois, M.tres].forEach((q, i) => { if (q === undefined) return; const t0 = t + q, w = v * [1, 0.5, 0.35][i], k = alto * entre(0.96, 1.04) * (i ? 1.07 : 1);
      for (const [r, g, d] of M.m) fim = Math.max(fim, tom(K, dest, t0, { f: M.f * r * k, ate: M.f * r * k * 0.97, v: g * w * 0.3, d: d * 2.2, a: M.mole || 0.0015 }));
      const [tipo, f, qq, g, d] = M.r; fim = Math.max(fim, sopro(K, dest, t0, { tipo, f: f * k, q: qq, v: g * w * 0.4, d: d * 1.8, a: M.mole || 0.001 })); });
    return fim;
  }

  // ---------- efeitos ----------
  let escalaAtual = null; // afina os sinos com a música que está tocando
  const nota = (n, oitava = 0) => { const T = escalaAtual || TEMAS.padrao, l = T.mel.length, i = ((n % l) + l) % l; return hz(T.raiz % 12 + 72 + oitava * 12 + T.mel[i] + 12 * Math.floor(n / l)); };
  const sino = (K, d, t, f, v, dur = 0.5) => { tom(K, d, t, { f: f * 2.76, v: v * 0.14, d: dur * 0.3, a: 0.002 }); tom(K, d, t, { f: f * 2, v: v * 0.22, d: dur * 0.6, a: 0.002 }); return tom(K, d, t, { f, v, d: dur, a: 0.003 }); };
  const EFEITOS = {
    ronco: (K, d, t) => { sopro(K, d, t, { tipo: 'lowpass', f: 260, ate: 520, v: 0.3, a: 0.35, d: 0.5 }); return tom(K, d, t + 0.95, { f: 520, ate: 300, tipo: 'sine', v: 0.08, a: 0.1, d: 0.45 }); },
    hum: (K, d, t) => { tom(K, d, t, { f: 196, ate: 208, tipo: 'triangle', v: 0.2, a: 0.05, d: 0.28, corta: 700 }); return tom(K, d, t + 0.34, { f: 208, ate: 165, tipo: 'triangle', v: 0.24, a: 0.06, d: 0.55, corta: 700 }); },
    pegar: (K, d, t) => { const f = entre(300, 330); sopro(K, d, t, { f: 700, ate: 2200, q: 1.5, v: 0.12, a: 0.04, d: 0.16 }); return tom(K, d, t, { f, ate: f * 2, em: 0.14, tipo: 'triangle', v: 0.3, a: 0.012, d: 0.24 }); },
    girar: (K, d, t) => { const f = entre(480, 540); sopro(K, d, t, { f: 900, ate: 1900, q: 2, v: 0.24, a: 0.035, d: 0.13 }); return tom(K, d, t + 0.07, { f, ate: f * 1.12, v: 0.16, d: 0.09, a: 0.004, tipo: 'triangle' }); },
    encaixar: (K, d, t, o) => { batida(K, d, t, o.material); return sino(K, d, t + 0.05, nota(um([0, 1, 2])), 0.055, 0.35); },
    naocabe: (K, d, t) => { tom(K, d, t, { f: 235, ate: 205, tipo: 'triangle', v: 0.4, d: 0.12, a: 0.006, corta: 1500 }); return tom(K, d, t + 0.11, { f: 190, ate: 160, tipo: 'triangle', v: 0.4, d: 0.17, a: 0.006, corta: 1500 }); },
    tirar: (K, d, t, o) => { if (o.material) batida(K, d, t, o.material, 0.45, 1.12); sopro(K, d, t, { f: 600, ate: 2600, q: 1.2, v: 0.2, a: 0.05, d: 0.2 }); return tom(K, d, t + 0.02, { f: 260, ate: 620, em: 0.16, tipo: 'triangle', v: 0.22, a: 0.01, d: 0.22 }); },
    passaro: (K, d, t) => { const f = entre(2300, 3300), jeito = um([0, 1, 2]), n = jeito === 1 ? 6 : um([2, 3, 4]); let fim = t; for (let i = 0; i < n; i++) { const p = jeito === 1 ? 0.085 : entre(0.15, 0.24), g = f * entre(0.94, 1.08); fim = tom(K, d, t + i * p, { f: jeito === 2 ? g * 1.25 : g, ate: jeito === 2 ? g * 0.85 : g * 1.3, em: 0.07, v: 0.22 * (1 - i * 0.08), a: 0.012, d: jeito === 1 ? 0.06 : 0.11 }); } return fim; },
    desfazer: (K, d, t) => { tom(K, d, t, { f: 520, ate: 390, tipo: 'triangle', v: 0.26, d: 0.12, a: 0.005 }); return tom(K, d, t + 0.09, { f: 390, ate: 290, tipo: 'triangle', v: 0.26, d: 0.16, a: 0.005 }); },
    toque: (K, d, t) => { sopro(K, d, t, { f: 2400, q: 1.5, v: 0.1, d: 0.02 }); return tom(K, d, t, { f: entre(600, 640), ate: 520, v: 0.24, d: 0.07, a: 0.002 }); },
    abrir: (K, d, t) => { sopro(K, d, t, { f: 500, ate: 1700, q: 0.9, v: 0.17, a: 0.05, d: 0.18 }); tom(K, d, t + 0.02, { f: 392, v: 0.18, d: 0.14, a: 0.006 }); return tom(K, d, t + 0.08, { f: 587, v: 0.18, d: 0.2, a: 0.006 }); },
    fechar: (K, d, t) => { sopro(K, d, t, { f: 1500, ate: 450, q: 0.9, v: 0.17, a: 0.03, d: 0.17 }); tom(K, d, t + 0.01, { f: 587, v: 0.18, d: 0.12, a: 0.006 }); return tom(K, d, t + 0.07, { f: 392, v: 0.18, d: 0.18, a: 0.006 }); },
    correr: (K, d, t) => { sopro(K, d, t, { f: 420, ate: 760, q: 1.1, v: 0.16, a: 0.12, d: 0.5 }); sopro(K, d, t + 0.05, { f: 1900, ate: 1500, q: 2.5, v: 0.05, a: 0.1, d: 0.45 }); return tom(K, d, t + 0.62, { f: 210, ate: 150, tipo: 'triangle', v: 0.2, d: 0.09, a: 0.003, corta: 1200 }); }, // folha de madeira no trilho e a batidinha no batente
    etapa: (K, d, t) => { let f = t; [0, 2, 3, 5].forEach((n, i) => { f = sino(K, d, t + i * 0.1, nota(n), 0.24, i === 3 ? 0.95 : 0.4); }); sino(K, K.ecoE, t + 0.3, nota(5), 0.12, 0.6); return f; },
    fase: (K, d, t) => {
      let f = t; [0, 1, 2, 3, 5].forEach((n, i) => { f = sino(K, d, t + i * 0.115, nota(n), 0.2, 0.5); });
      for (const [n, v] of [[0, 0.16], [2, 0.14], [3, 0.14], [5, 0.17]]) { f = Math.max(f, sino(K, d, t + 0.78, nota(n), v, 1.7), tom(K, d, t + 0.74, { f: nota(n, -1), tipo: 'triangle', v: v * 0.55, a: 0.09, d: 1.7, corta: 1600 })); }
      for (let i = 0; i < 9; i++) sino(K, K.ecoE, t + 0.95 + i * 0.09, nota(5 + (i * 3) % 7), 0.045, 0.35);
      return f + 0.3; },
    moeda: (K, d, t, o) => { let f = t; const n = limitar(o.n || 1, 1, 6); for (let i = 0; i < n; i++) { const q = t + i * 0.065, k = 1 + i * 0.03; tom(K, d, q, { f: 1319 * k, v: 0.17, d: 0.07 }); tom(K, d, q + 0.055, { f: 5270 * k, v: 0.02, d: 0.12 }); f = tom(K, d, q + 0.055, { f: 1976 * k, v: 0.17, d: 0.32 }); } return f; },
    juntar: (K, d, t, o) => { const n = limitar(Math.round(o.nivel || 1), 1, 14) - 1, b = nota(n, -1); sopro(K, d, t, { f: 500, ate: 1500, q: 1.4, v: 0.12, a: 0.01, d: 0.08 }); tom(K, d, t, { f: b * 0.75, ate: b, em: 0.06, tipo: 'triangle', v: 0.26, d: 0.12 }); const f = sino(K, d, t + 0.07, b, 0.26, 0.4 + n * 0.02); if (n > 3) sino(K, d, t + 0.14, nota(n + 2, -1), 0.13, 0.5); if (n > 7) sino(K, K.ecoE, t + 0.21, nota(n + 3, -1), 0.13, 0.6); return f + 0.1; },
    comprar: (K, d, t) => { batida(K, d, t, 'madeira', 0.5, 1.5); for (let i = 0; i < 3; i++) tom(K, d, t + 0.07 + i * 0.045, { f: [1568, 1760, 2093][i], v: 0.1, d: 0.1 }); return sino(K, d, t + 0.22, nota(5), 0.2, 0.6); },
    passo: (K, d, t, o) => {
      const c = o.chao || chaoDaqui(), k = entre(0.88, 1.12);
      if (c === 'neve') { sopro(K, d, t, { f: 1700 * k, ate: 900, q: 0.8, v: 0.24, a: 0.012, d: 0.09 }); return sopro(K, d, t + 0.05, { f: 2600 * k, ate: 1300, q: 1.6, v: 0.19, a: 0.015, d: 0.1 }); }
      if (c === 'areia') return sopro(K, d, t, { f: 1250 * k, ate: 600, q: 0.5, v: 0.26, a: 0.02, d: 0.16 });
      if (c === 'duro') return batida(K, d, t, 'pedra', 0.3, 1.5 * k);
      sopro(K, d, t, { tipo: 'lowpass', f: 420 * k, v: 0.28, a: 0.006, d: 0.09 }); return sopro(K, d, t + 0.012, { f: 2900 * k, q: 0.6, v: 0.12, a: 0.012, d: 0.1 }); },
  };

  const chaoDaqui = () => ({ neve: 'neve', praia: 'areia', deserto: 'areia' })[desejada] || 'grama'; // a paisagem que está tocando diz o chão

  // zumbido mágico enquanto há peça na mão
  function zumbido(K, dest, t) {
    const g = ganho(K), f = filtro(K, 'lowpass', 900), os = [[1, 0.5, 'sine'], [1.503, 0.34, 'sine'], [2.004, 0.2, 'triangle'], [3.01, 0.07, 'sine']].map(([r, v, tipo]) => { const o = K.c.createOscillator(), q = ganho(K, v); o.type = tipo; o.frequency.value = 262 * r; o.connect(q).connect(f); o.start(t); return [o, r]; });
    const l = K.c.createOscillator(), lg = ganho(K, 0.28), am = ganho(K, 0.72); l.frequency.value = 2.3; l.connect(lg).connect(am.gain); l.start(t); f.connect(am).connect(g).connect(dest);
    let ult = -1;
    return {
      mover(t, vel) { const x = limitar(vel / 9, 0, 1); if (Math.abs(x - ult) < 0.03) return; ult = x; g.gain.setTargetAtTime(0.055 + x * 0.075, t, 0.1); f.frequency.setTargetAtTime(800 + x * 2400, t, 0.1); l.frequency.setTargetAtTime(2.3 + x * 5, t, 0.15); for (const [o, r] of os) o.frequency.setTargetAtTime(262 * r * (1 + x * 0.2), t, 0.12); },
      parar(t) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.05); for (const [o] of os) o.stop(t + 0.5); l.stop(t + 0.5); },
    };
  }

  // ---------- voz: fonte de pulso + sopro passando por três formantes ----------
  // vogal: [F1, F2, F3, força1, força2, força3]
  const VOGAIS = { a: [760, 1230, 2500, 1, 0.7, 0.25], e: [500, 1750, 2450, 1, 0.6, 0.3], i: [310, 2100, 2900, 1, 0.45, 0.3], o: [510, 880, 2400, 1, 0.65, 0.12], u: [340, 760, 2250, 1, 0.4, 0.07], m: [265, 1050, 2150, 1, 0.1, 0.05], n: [420, 1450, 2300, 1, 0.25, 0.1] };
  // sílaba: { v: vogais por onde passa, f: notas em Hz, d: duração, g: força, p: pausa depois, s: sopro, h: aspiração antes, r: rouquidão, at: ataque }
  function falar(K, dest, t, silabas, { alt = 1, ritmo = 1, trato = 1.06, tremor = 24, nivel = 1 } = {}) {
    const c = K.c, o = c.createOscillator(), amp = ganho(K), ar = ganho(K), ruido = c.createBufferSource(), soma = ganho(K, 1), saida = ganho(K, nivel);
    o.type = 'sawtooth'; ruido.buffer = K.chiado; ruido.loop = true;
    const tr = c.createOscillator(), tg = ganho(K, tremor); tr.frequency.value = entre(4.6, 6); tr.connect(tg).connect(o.detune);
    const jit = c.createBufferSource(), jg = ganho(K, 38); jit.buffer = K.chiado; jit.loop = true; jit.playbackRate.value = 0.0006; jit.connect(jg).connect(o.detune); // a voz nunca fica parada numa nota
    const rouco = c.createOscillator(), rg = ganho(K), rm = ganho(K, 1); rouco.type = 'triangle'; rouco.frequency.value = entre(34, 42); rouco.connect(rg).connect(rm.gain);
    o.connect(rm).connect(amp).connect(soma); ruido.connect(ar).connect(soma);
    const fs = [6, 9, 11].map((q, j) => { const b = filtro(K, 'bandpass', 500, q), g = ganho(K); soma.connect(b).connect(g).connect(saida); return [b.frequency, g.gain, j]; });
    const peito = filtro(K, 'lowpass', 260), pg = ganho(K, 0.22); amp.connect(peito).connect(pg).connect(saida); saida.connect(dest);
    let q = t;
    for (const s of silabas) {
      const d = s.d * ritmo * entre(0.95, 1.05), h = (s.h || 0) * ritmo, g = s.g ?? 1, vs = [...s.v].map(x => VOGAIS[x]), t0 = q + h, at = Math.min(s.at || 0.022, d * 0.4), solta = Math.max(d * 0.62, at);
      for (const [f, v, j] of fs) { pontos(f, q, 0.001, [vs[0][j], vs[0][j]], trato); pontos(v, q, 0.001, [vs[0][j + 3], vs[0][j + 3]], j === 1 ? -1 : 1); // formantes vizinhas em fase oposta, senão se cancelam no meio
        if (vs.length > 1) { f.setValueAtTime(vs[0][j] * trato, t0 + d * 0.12); v.setValueAtTime(vs[0][j + 3] * (j === 1 ? -1 : 1), t0 + d * 0.12); vs.forEach((x, i) => { if (!i) return; const e = t0 + d * (0.12 + 0.73 * i / (vs.length - 1)); f.linearRampToValueAtTime(x[j] * trato, e); v.linearRampToValueAtTime(x[j + 3] * (j === 1 ? -1 : 1), e); }); } }
      pontos(o.frequency, t0, d, s.f, alt); rg.gain.setValueAtTime(s.r || 0, q); rm.gain.setValueAtTime(1 - (s.r || 0) * 0.5, q);
      if (!s.mudo) { amp.gain.setValueAtTime(0, t0); amp.gain.linearRampToValueAtTime(g, t0 + at); amp.gain.linearRampToValueAtTime(g * 0.82, t0 + solta); amp.gain.linearRampToValueAtTime(0, t0 + d); }
      const ss = (s.s ?? 0.05) * g; ar.gain.setValueAtTime(0, q);
      if (h) { ar.gain.linearRampToValueAtTime(g * 0.3, q + h * 0.6); ar.gain.linearRampToValueAtTime(ss, t0 + 0.02); } else ar.gain.linearRampToValueAtTime(ss, q + at);
      ar.gain.linearRampToValueAtTime(ss * 0.8, t0 + solta); ar.gain.linearRampToValueAtTime(0, t0 + d); q = t0 + d + (s.p || 0) * ritmo;
    }
    for (const n of [o, tr, rouco]) { n.start(t); n.stop(q + 0.03); } for (const n of [ruido, jit]) { n.start(t, entre(0, 4)); n.stop(q + 0.03); }
    return q + 0.03;
  }
  function assobio(K, dest, t, notas, { alt = 1, ritmo = 1, nivel = 1 } = {}) {
    const o = K.c.createOscillator(), g = ganho(K), l = K.c.createOscillator(), lg = ganho(K, 14), n = K.c.createBufferSource(), b = filtro(K, 'bandpass', 1500, 9), ng = ganho(K, 0.35); let q = t;
    l.frequency.value = 5.6; l.connect(lg).connect(o.detune); n.buffer = K.chiado; n.loop = true; g.gain.setValueAtTime(0, t);
    for (const { f, d, g: v = 1, p = 0.02 } of notas) { const e = d * ritmo; pontos(o.frequency, q, e, f, alt); pontos(b.frequency, q, e, f, alt); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(v * 0.2 * nivel, q + 0.03); g.gain.linearRampToValueAtTime(v * 0.17 * nivel, q + e * 0.7); g.gain.linearRampToValueAtTime(0, q + e); q += e + p * ritmo; }
    o.connect(g); n.connect(b).connect(ng).connect(g); g.connect(dest); for (const x of [o, l]) { x.start(t); x.stop(q + 0.02); } n.start(t, entre(0, 4)); n.stop(q + 0.02); return q + 0.02;
  }
  const riso = (v, fs, d, g0 = 1) => fs.map((f, i) => ({ v, f: [f * 1.06, f * 0.94], d, g: g0 * (1 - i * 0.1), h: 0.05, p: 0.02, s: 0.14 }));
  // cada variação é uma lista de sílabas, ou { a: notas } para assobio
  const VOZES = {
    pensando: [
      [{ v: 'm', f: [142, 158, 150, 128], d: 0.75 }],
      [{ v: 'm', f: [150, 144], d: 0.18, p: 0.09 }, { v: 'm', f: [138, 170, 162], d: 0.55 }],
      [{ v: 'mum', f: [165, 150, 134, 140], d: 0.9, g: 0.9 }],
      [{ v: 'nm', f: [132, 140, 176], d: 0.5, p: 0.12 }, { v: 'm', f: [150, 126], d: 0.3, g: 0.7 }],
    ],
    esforco: [
      [{ v: 'nu', f: [150, 178, 196, 172], d: 0.55, r: 0.45, s: 0.1 }, { v: 'a', f: [180, 128], d: 0.2, g: 0.6, s: 0.25, h: 0.03 }],
      [{ v: 'u', f: [190, 232], d: 0.14, h: 0.05, g: 1, r: 0.2, p: 0.08 }, { v: 'uo', f: [200, 150], d: 0.24, g: 0.7, s: 0.2 }],
      [{ v: 'ne', f: [140, 186, 204, 210], d: 0.65, r: 0.55, s: 0.12, at: 0.06 }],
    ],
    animado: [
      [{ v: 'a', f: [175, 190], d: 0.13, p: 0.03 }, { v: 'a', f: [225, 300, 262], d: 0.36, h: 0.08, s: 0.1 }],
      [{ v: 'o', f: [215, 258], d: 0.2, p: 0.085 }, { v: 'a', f: [285, 205], d: 0.2, at: 0.008, s: 0.12 }],
      [{ v: 'iu', f: [240, 315, 330, 250], d: 0.52, h: 0.05, s: 0.09 }],
      { a: [{ f: [1050, 1180], d: 0.13 }, { f: [1300, 1950, 1750], d: 0.32 }] },
    ],
    orgulho: [
      [{ v: 'a', f: [205, 226, 178, 142], d: 0.85, at: 0.07, s: 0.12, h: 0.06 }],
      [{ v: 'm', f: [150, 162], d: 0.16, p: 0.06 }, { v: 'm', f: [196, 205, 158], d: 0.5, g: 1.05 }],
      riso('e', [215, 206, 192, 176], 0.1),
      [{ v: 'eo', f: [178, 236, 214, 165], d: 0.6, s: 0.08 }, ...riso('o', [165, 150], 0.1, 0.7)],
    ],
    conclusao: [
      [{ v: 'a', f: [196, 200], d: 0.15, p: 0.05 }, { v: 'a', f: [262, 298, 290, 255], d: 0.6, h: 0.05, s: 0.09 }],
      [{ v: 'ie', f: [230, 330, 318], d: 0.4, s: 0.08, p: 0.04 }, ...riso('e', [250, 228, 205], 0.1, 0.85)],
      { a: [{ f: [1175, 1175], d: 0.13 }, { f: [1480, 1480], d: 0.13 }, { f: [1320, 1760, 1750], d: 0.42 }] },
      [{ v: 'uo', f: [180, 240], d: 0.22, p: 0.03 }, { v: 'oa', f: [240, 320, 300, 232], d: 0.55, s: 0.1 }],
    ],
    irritado: [
      [{ v: 'u', f: [140, 128], d: 0.12, r: 0.6, p: 0.02 }, { v: 'e', f: [150, 132], d: 0.1, r: 0.6, p: 0.02 }, { v: 'o', f: [138, 120], d: 0.12, r: 0.6, p: 0.03 }, { v: 'nu', f: [146, 104], d: 0.34, r: 0.7 }],
      [{ v: 'm', f: [168, 122], d: 0.2, r: 0.35, p: 0.01 }, { v: 'e', mudo: 1, f: [120, 120], d: 0.22, s: 0.55, g: 0.9 }],
      [{ v: 'ei', f: [215, 236, 160], d: 0.26, r: 0.3, p: 0.05 }, { v: 'ao', f: [186, 130], d: 0.3, r: 0.5 }],
      [{ v: 'n', f: [128, 142, 118, 108], d: 0.7, r: 0.75, at: 0.05 }],
    ],
    surpreso: [
      [{ v: 'o', f: [220, 325, 300], d: 0.3, h: 0.04, s: 0.12 }],
      [{ v: 'ou', f: [300, 335, 235, 180], d: 0.55, s: 0.1 }],
      [{ v: 'a', f: [170, 180], d: 0.1, h: 0.07, p: 0.05, s: 0.2 }, { v: 'e', f: [205, 310], d: 0.22, s: 0.1 }],
      { a: [{ f: [1900, 1500, 900], d: 0.5 }] },
    ],
    carinho: [
      [{ v: 'oum', f: [205, 226, 190, 160], d: 0.85, at: 0.08, s: 0.12, g: 0.85 }],
      [{ v: 'm', f: [178, 208], d: 0.22, p: 0.05, g: 0.85 }, { v: 'm', f: [196, 220, 172], d: 0.42, g: 0.85 }],
      riso('u', [196, 188, 174], 0.11, 0.85),
      { a: [{ f: [1250, 1450], d: 0.12, p: 0.05 }, { f: [1250, 1450], d: 0.12, p: 0.05 }, { f: [1400, 1150], d: 0.22 }] },
    ],
    sono: [
      [{ v: 'uao', f: [165, 215, 200, 150, 118], d: 1.4, at: 0.25, s: 0.22, g: 0.8 }],
      [{ v: 'a', mudo: 1, f: [120, 120], d: 0.55, at: 0.13, s: 0.35, p: 0.08 }, { v: 'm', f: [130, 108], d: 0.45, g: 0.6, s: 0.08 }],
      [{ v: 'n', f: [88, 96, 84], d: 0.8, r: 0.95, at: 0.18, s: 0.2, g: 0.8, p: 0.2 }, { v: 'u', mudo: 1, f: [110, 110], d: 0.65, at: 0.2, s: 0.28 }],
      [{ v: 'ou', f: [150, 158, 112], d: 0.9, at: 0.2, s: 0.3, g: 0.75 }],
    ],
  };
  // latidos: mesma garganta, com trato curto de cachorro pequeno
  const LATIDOS = {
    curto: [[{ v: 'au', f: [390, 640, 330], d: 0.15, r: 0.35, s: 0.25, at: 0.008 }], [{ v: 'eu', f: [420, 690, 380], d: 0.13, r: 0.4, s: 0.25, at: 0.008 }], [{ v: 'ao', f: [350, 560, 290], d: 0.17, r: 0.4, s: 0.3, at: 0.008 }]],
    feliz: [[{ v: 'au', f: [470, 780, 460], d: 0.12, r: 0.2, s: 0.2, at: 0.008, p: 0.09 }, { v: 'au', f: [500, 840, 480], d: 0.13, r: 0.2, s: 0.2, at: 0.008 }], [{ v: 'iau', f: [620, 860, 430], d: 0.19, r: 0.15, s: 0.2, at: 0.01 }]],
    chorinho: [[{ v: 'iu', f: [760, 980, 820, 640], d: 0.5, s: 0.08, g: 0.7, at: 0.06 }], [{ v: 'i', f: [820, 960], d: 0.14, p: 0.07, g: 0.6 }, { v: 'iu', f: [900, 700], d: 0.3, g: 0.6 }]],
    rosnado: [[{ v: 'uo', f: [118, 132, 124], d: 0.6, r: 0.95, s: 0.3, at: 0.08, g: 0.8 }]],
    ofego: [[0, 1, 2, 3].map(i => ({ v: i % 2 ? 'e' : 'a', mudo: 1, f: [200, 200], d: 0.13, s: 0.5, p: 0.05, at: 0.04 }))],
  };
  // acertos de volume tirados da medição, em dB
  const DB = /*DB*/{'e:madeira': -0.1, 'e:toras': -2.8, 'e:pedra': 0.7, 'e:ferro': -3.4, 'e:tijolo': 2.8, 'e:vidro': -3.0, 'e:bambu': 0.6, 'e:marmore': 0.3, 'e:barro': 0.4, 'e:azulejo': 1.6, 'e:tecido': 5.0, 'e:planta': 2.3, 'p:grama': 2.6, 'p:areia': -2.4, 'p:neve': -1.1, 'p:duro': -2.1, 'flutuar': -9.7, 'pegar': -0.4, 'girar': 5.3, 'naocabe': -1.4, 'tirar': 2.4, 'desfazer': 0.4, 'toque': 1.4, 'abrir': -1.1, 'fechar': -0.8, 'etapa': -1.8, 'fase': -3.2, 'moeda': -3.1, 'juntar': -0.8, 'comprar': 0.1, 'v:pensando:0': -7.0, 'v:pensando:1': -6.5, 'v:pensando:2': -5.7, 'v:pensando:3': -4.2, 'v:esforco:0': -1.0, 'v:esforco:1': 2.0, 'v:esforco:2': 0.9, 'v:animado:0': -2.2, 'v:animado:1': -0.6, 'v:animado:2': -7.2, 'v:animado:3': -4.7, 'v:orgulho:0': -2.2, 'v:orgulho:1': 0.6, 'v:orgulho:2': 2.8, 'v:orgulho:3': -1.5, 'v:conclusao:0': -2.3, 'v:conclusao:1': 2.0, 'v:conclusao:2': -4.7, 'v:conclusao:3': -4.8, 'v:irritado:0': 0.7, 'v:irritado:1': -0.1, 'v:irritado:2': -0.9, 'v:irritado:3': 0.5, 'v:surpreso:0': -2.2, 'v:surpreso:1': 0.7, 'v:surpreso:2': -1.5, 'v:surpreso:3': -5.0, 'v:carinho:0': -3.7, 'v:carinho:1': 1.7, 'v:carinho:2': 0.2, 'v:carinho:3': -3.7, 'v:sono:0': -5.4, 'v:sono:1': -1.5, 'v:sono:2': -0.8, 'v:sono:3': -4.9, 'l:curto:0': -2.0, 'l:curto:1': -0.9, 'l:curto:2': 1.2, 'l:feliz:0': -1.8, 'l:feliz:1': -4.8, 'l:chorinho:0': -0.1, 'l:chorinho:1': 2.3, 'l:rosnado:0': -3.7, 'l:ofego:0': -1.8, 'm:campo': -1.9, 'm:praia': -0.4, 'm:neve': -0.1, 'm:deserto': -0.7, 'm:cerejeiras': -1.1, 'm:padrao': -0.6, 'm:menu': -0.5, 'm:merge': 0.6}/*FIM*/, nivel = n => Math.pow(10, (DB[n] || 0) / 20);
  function dizer(K, dest, t, frase, o) { return frase.a ? assobio(K, dest, t, frase.a, o) : falar(K, dest, t, frase, o); }

  // ---------- música ----------
  // esc = escala dos acordes, mel = notas da melodia, a/b = acordes por compasso, motivos = [tempo, grau, duração] em dois compassos
  const MAIOR = [0, 2, 4, 5, 7, 9, 11];
  const TEMAS = {
    campo: { bpm: 74, raiz: 55, esc: MAIOR, mel: [0, 2, 4, 7, 9], a: [0, 2, 3, 0], b: [5, 3, 1, 4], toca: 'corda', canta: ['flauta', 'corda2'], amb: 'grilos', arp: [[0, 2, 3, 2, 4, 2, 3, 2], [0, null, 2, 3, null, 4, 3, null]],
      motivos: [[[0, 2, 1.5], [1.5, 3, 0.5], [2, 4, 2], [5, 3, 1], [6, 1, 2]], [[1, 4, 1], [2, 3, 0.5], [2.5, 2, 1.5], [4, 0, 3]], [[0, 0, 1], [1, 2, 1], [2.5, 1, 1.5], [4.5, 3, 0.5], [5, 2, 3]]] },
    praia: { bpm: 82, raiz: 50, esc: MAIOR, mel: [0, 2, 4, 7, 9], a: [0, 1, 3, 0], b: [3, 2, 1, 4], toca: 'cavaco', canta: ['marimba', 'flauta'], amb: 'ondas', arp: [[0, null, 3, 2, null, 4, 3, 2], [null, 2, 3, null, 4, null, 3, 2]],
      motivos: [[[0.5, 4, 0.5], [1, 5, 1], [2.5, 3, 1.5], [4.5, 2, 0.5], [5, 3, 0.5], [6, 1, 1.5]], [[0, 5, 1.5], [1.5, 4, 1], [3, 2, 1], [4.5, 3, 2]], [[1, 2, 0.5], [1.5, 3, 0.5], [2, 5, 1.5], [4, 4, 1], [5.5, 2, 2]]] },
    neve: { bpm: 58, raiz: 52, esc: [0, 2, 4, 6, 7, 9, 11], mel: [0, 2, 4, 7, 11], a: [0, 1, 0, 4], b: [5, 1, 2, 0], toca: 'caixinha', canta: ['sino', 'caixinha'], amb: 'vento', arp: [[0, null, 3, null, 4, null, 2, null], [0, 2, null, 4, null, null, 3, null]],
      motivos: [[[0, 4, 2], [2, 2, 1], [3, 3, 1], [4, 1, 3]], [[1, 5, 1], [2, 4, 2], [5, 2, 2.5]], [[0, 3, 1.5], [1.5, 4, 0.5], [2, 6, 2], [5, 4, 2]]] },
    deserto: { bpm: 68, raiz: 50, esc: [0, 2, 3, 5, 7, 9, 10], mel: [0, 2, 3, 5, 7, 10], a: [0, 0, 6, 0], b: [3, 0, 6, 0], toca: 'corda', canta: ['sopro', 'corda2'], amb: 'brisa', tambor: true, arp: [[0, null, 2, 0, null, 3, 2, null], [0, null, null, 3, 2, null, 0, null]],
      motivos: [[[0, 4, 2], [2, 5, 0.5], [2.5, 4, 0.5], [3, 3, 1], [4, 2, 3]], [[1, 2, 0.5], [1.5, 3, 0.5], [2, 4, 2], [5, 2, 0.5], [5.5, 1, 2]], [[0, 6, 1.5], [2, 4, 1], [3.5, 3, 0.5], [4, 4, 3]]] },
    cerejeiras: { bpm: 64, raiz: 57, esc: [0, 2, 3, 5, 7, 8, 10], mel: [0, 2, 3, 7, 8], a: [0, 5, 2, 0], b: [5, 6, 2, 0], toca: 'koto', canta: ['flauta', 'koto'], amb: 'brisa', arp: [[0, null, 2, 3, null, null, 4, null], [0, 2, 4, null, 3, null, null, null]],
      motivos: [[[0, 3, 1], [1, 4, 0.5], [1.5, 3, 1.5], [4, 2, 1], [5, 0, 2.5]], [[0.5, 5, 1.5], [2, 3, 1], [3, 2, 1], [4, 1, 3]], [[1, 2, 1], [2, 3, 1], [3.5, 5, 0.5], [4, 4, 1], [5, 3, 2.5]]] },
    padrao: { bpm: 70, raiz: 53, esc: MAIOR, mel: [0, 2, 4, 7, 9], a: [0, 4, 3, 0], b: [1, 3, 5, 0], toca: 'caixinha', canta: ['marimba', 'flauta'], amb: 'brisa', arp: [[0, 2, null, 3, 4, null, 3, null], [0, null, 3, 2, null, 4, null, 2]],
      motivos: [[[0, 3, 1], [1.5, 2, 0.5], [2, 4, 1.5], [4, 3, 1], [5, 1, 2]], [[1, 0, 1], [2, 2, 1], [3, 3, 1.5], [5, 4, 2]], [[0, 5, 2], [2.5, 4, 0.5], [3, 2, 1], [4.5, 1, 2.5]]] },
    menu: { bpm: 62, raiz: 48, esc: MAIOR, mel: [0, 2, 4, 7, 9], a: [0, 5, 3, 0], b: [3, 1, 2, 4], toca: 'corda', canta: ['caixinha', 'flauta'], amb: 'grilos', arp: [[0, 2, 3, null, 4, null, 3, null], [0, null, 2, null, 3, null, 4, null]],
      motivos: [[[0, 5, 1.5], [2, 3, 1], [3, 4, 1], [4, 2, 3]], [[1, 3, 1], [2, 4, 0.5], [2.5, 5, 1.5], [5, 3, 2]], [[0, 2, 1], [1, 3, 1], [2, 1, 2], [5, 0, 2.5]]] },
    merge: { bpm: 100, raiz: 57, esc: MAIOR, mel: [0, 2, 4, 7, 9], a: [0, 3, 1, 4], b: [5, 1, 3, 0], toca: 'cavaco', canta: ['marimba', 'caixinha'], amb: null, tambor: true, arp: [[0, null, 3, null, 2, null, 4, 3], [0, 2, null, 3, null, 4, 2, null]],
      motivos: [[[0, 2, 0.5], [0.5, 3, 0.5], [1.5, 4, 0.5], [2.5, 3, 1], [4, 1, 0.5], [5, 2, 1.5]], [[0, 5, 0.5], [1, 4, 0.5], [2, 2, 0.5], [2.5, 3, 1], [4.5, 4, 0.5], [5, 3, 0.5], [6, 2, 1]], [[1, 0, 0.5], [1.5, 1, 0.5], [2, 3, 1], [4, 4, 0.5], [4.5, 5, 0.5], [5.5, 3, 1.5]]] },
  };
  const TOCAR = {
    corda: (K, d, t, f, v) => { tom(K, d, t, { f: f * 2, v: v * 0.3, d: 0.5, a: 0.003 }); tom(K, d, t, { f, tipo: 'triangle', v, d: 1.5, a: 0.004, corta: 1800 }); },
    corda2: (K, d, t, f, v) => { tom(K, d, t, { f: f * 3, v: v * 0.12, d: 0.35, a: 0.003 }); tom(K, d, t, { f, tipo: 'triangle', v: v * 1.1, d: 1.9, a: 0.004, corta: 2600, vib: [4.5, 6] }); },
    cavaco: (K, d, t, f, v) => { tom(K, d, t, { f: f * 2, tipo: 'triangle', v: v * 0.35, d: 0.3, a: 0.002 }); tom(K, d, t, { f, tipo: 'triangle', v, d: 0.7, a: 0.003, corta: 3000 }); },
    koto: (K, d, t, f, v) => { tom(K, d, t, { f: f * 1.012, ate: f, em: 0.05, tipo: 'sawtooth', v: v * 0.55, d: 1.3, a: 0.002, corta: 1500 }); tom(K, d, t, { f: f * 2, v: v * 0.3, d: 0.6, a: 0.002 }); },
    marimba: (K, d, t, f, v) => { tom(K, d, t, { f: f * 3.93, v: v * 0.2, d: 0.12, a: 0.002 }); tom(K, d, t, { f, v: v * 1.15, d: 0.75, a: 0.004 }); },
    caixinha: (K, d, t, f, v) => { tom(K, d, t, { f: f * 2, v: v * 0.3, d: 0.7, a: 0.003 }); tom(K, d, t, { f, v, d: 1.7, a: 0.004 }); },
    sino: (K, d, t, f, v) => { tom(K, d, t, { f: f * 2.76, v: v * 0.12, d: 0.7, a: 0.004 }); tom(K, d, t, { f, v, d: 2.8, a: 0.008 }); },
    flauta: (K, d, t, f, v, s) => { sopro(K, d, t, { f: f * 2, q: 3, v: v * 0.12, a: 0.06, d: s }); longa(K, d, t, f, v * 0.75, s, 'sine'); longa(K, d, t, f * 2, v * 0.12, s, 'sine'); },
    sopro: (K, d, t, f, v, s) => { sopro(K, d, t, { f: f * 2, q: 1.5, v: v * 0.25, a: 0.09, d: s }); longa(K, d, t, f, v * 0.7, s, 'triangle'); },
  };
  function longa(K, dest, t, f, v, s, tipo) { // nota sustentada, com vibrato que entra depois
    const o = K.c.createOscillator(), g = ganho(K), l = K.c.createOscillator(), q = ganho(K), fim = t + s + 0.28; o.type = tipo; o.frequency.value = f; l.frequency.value = 4.8; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(14, t + Math.min(0.7, s));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.09); g.gain.linearRampToValueAtTime(v * 0.8, t + Math.max(0.1, s * 0.8)); g.gain.linearRampToValueAtTime(0, fim); l.connect(q).connect(o.detune); o.connect(g).connect(dest); for (const x of [o, l]) { x.start(t); x.stop(fim + 0.01); }
  }
  function cama(K, dest, t, ms, dur) { // acorde de fundo
    const f = filtro(K, 'lowpass', 850), g = ganho(K); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.032, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.026, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur * 1.25); f.connect(g).connect(dest);
    for (const m of ms) { const o = K.c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = entre(-6, 6); o.connect(f); o.start(t); o.stop(t + dur * 1.25 + 0.02); }
  }
  const AMB = { ondas: [650, 0.5, 0.05, 0.085], vento: [480, 1.1, 0.05, 0.06], brisa: [700, 0.6, 0.018, 0.07], grilos: [600, 0.6, 0.012, 0.05] };
  function ambiente(K, dest, t, tipo) {
    if (!AMB[tipo]) return () => {};
    const [f, q, v, r] = AMB[tipo], s = K.c.createBufferSource(), b = filtro(K, tipo === 'ondas' ? 'lowpass' : 'bandpass', f, q), g = ganho(K, v), l = K.c.createOscillator(), lg = ganho(K, v * 0.75), lf = ganho(K, f * 0.4), en = ganho(K);
    s.buffer = K.chiado; s.loop = true; s.playbackRate.value = 0.8; l.frequency.value = r; l.connect(lg).connect(g.gain); l.connect(lf).connect(b.frequency); en.gain.setValueAtTime(0, t); en.gain.linearRampToValueAtTime(1, t + 3); s.connect(b).connect(g).connect(en).connect(dest); s.start(t); l.start(t); return e => { s.stop(e); l.stop(e); };
  }
  // paisagem nova usa o tema padrão em outro tom e andamento, sempre o mesmo para o mesmo nome
  function temaDe(id) {
    if (Object.hasOwn(TEMAS, id)) return TEMAS[id]; let h = 7; for (const x of String(id)) h = (h * 31 + x.charCodeAt(0)) >>> 0;
    const P = TEMAS.padrao; return { ...P, raiz: P.raiz - 4 + h % 8, bpm: P.bpm - 6 + (h >>> 3) % 13, toca: ['caixinha', 'corda', 'koto', 'cavaco'][(h >>> 6) % 4], canta: [['marimba', 'flauta'], ['flauta', 'corda2'], ['sino', 'marimba']][(h >>> 9) % 3] };
  }
  const novaMusica = (id, t) => ({ id, T: temaDe(id), t, n: 0, frase: null });
  function compasso(K, dest, M) { // agenda um compasso inteiro
    const T = M.T, b = 60 / T.bpm, dur = 4 * b, t = M.t, n = M.n % 4, F = Math.floor(M.n / 4);
    if (!n) { const parte = [0, 0, 1, 1, 0, 1, 0][F % 7]; M.frase = { ac: parte ? T.b : T.a, canta: F % 7 !== 2 && F % 7 !== 6, mot: um(T.motivos), arp: um(T.arp), voz: T.canta[Math.floor(F / 2) % 2], base: um([0, 0, 1]), falha: F ? 0.16 : 0 }; }
    const Q = M.frase, gr = Q.ac[n], ac = [0, 2, 4].map(x => T.raiz + T.esc[(gr + x) % 7] + 12 * Math.floor((gr + x) / 7)), dentro = (m, a) => { while (m < a) m += 12; while (m >= a + 12) m -= 12; return m; };
    const vz = ac.map(m => dentro(m, 55)).sort((x, y) => x - y), solto = () => entre(-0.007, 0.009), eco = ganho(K, 0.3); eco.connect(K.ecoM);
    cama(K, dest, t, vz, dur);
    tom(K, dest, t + 0.01, { f: hz(dentro(ac[0], 38)), tipo: 'triangle', v: 0.1, a: 0.02, d: dur * 0.9, corta: 500 }); if (sorte() < 0.6) tom(K, dest, t + 2 * b, { f: hz(dentro(ac[2], 38)), tipo: 'triangle', v: 0.065, a: 0.02, d: b * 1.6, corta: 500 });
    const leque = [...vz, vz[0] + 12, vz[1] + 12];
    Q.arp.forEach((x, i) => { if (x === null || sorte() < 0.1) return; TOCAR[T.toca](K, dest, t + i * b / 2 + solto(), hz(leque[x]), (i % 4 ? 0.036 : 0.048) * entre(0.8, 1.1)); });
    if (T.tambor) for (const [q, f, v] of [[0, 95, 0.1], [1.5, 150, 0.035], [2, 105, 0.06], [3, 150, 0.04], [3.5, 150, 0.025]]) { if (q % 2 && sorte() < 0.25) continue; tom(K, dest, t + q * b + solto(), { f: f * 1.5, ate: f, em: 0.05, v, d: 0.22 }); sopro(K, dest, t + q * b, { f: 900, q: 0.8, v: v * 0.25, d: 0.04 }); }
    if (Q.canta) for (const [q0, g0, s] of Q.mot) { // compassos 1-2: motivo; 3-4: o mesmo desenho deslocado, como resposta
      if (Math.floor(q0 / 4) !== n % 2 || sorte() < Q.falha) continue; const q = q0 % 4, L = T.mel.length; let g = g0 + Q.base + (n > 1 ? [-1, 1][F % 2] : 0); const m = x => T.raiz + T.mel[((x % L) + L) % L] + 12 * Math.floor(x / L);
      if (q < 1 || s >= 2) for (const e of [0, -1, 1]) if (ac.some(a => (a - m(g + e)) % 12 === 0)) { g += e; break; } // nota longa ou de cabeça cai no acorde
      let alt = m(g); while (alt < 64) alt += 12; while (alt > 84) alt -= 12; const q1 = t + q * b + solto(), v = 0.085 * entre(0.85, 1.08), voz = TOCAR[Q.voz];
      voz(K, dest, q1, hz(alt), v, s * b * 0.9); voz(K, eco, q1, hz(alt), v, s * b * 0.9);
      if (F > 1 && s >= 1.5 && sorte() < 0.18) tom(K, dest, q1 + s * b * 0.5, { f: hz(alt + 12), v: 0.018, d: 0.8, a: 0.004 });
    }
    if (T.amb === 'grilos' && sorte() < 0.7) { const q = t + entre(0, dur * 0.7), f = entre(3900, 4400); for (let i = 0; i < 6; i++) tom(K, dest, q + i * 0.055, { f, v: 0.0045, d: 0.035, a: 0.008 }); }
    if (T.amb === 'brisa' && sorte() < 0.22) for (let i = 0; i < 3; i++) tom(K, eco, t + entre(0, dur * 0.8), { f: hz(T.raiz + 36 + um(T.mel)), v: 0.02, d: 1.4, a: 0.004 });
    M.t += dur; M.n++;
  }

  // ---------- ao vivo ----------
  let K = null, mudo = false, vol = { musica: 0.5, efeitos: 0.8 }, desejada = null, tocando = null, hum = null, humAte = 0, relogio = 0, dormir = 0, vivos = [];
  try { mudo = !!localStorage.getItem(MUDO); const v = JSON.parse(localStorage.getItem(VOL)); for (const k in vol) if (Number.isFinite(v?.[k])) vol[k] = limitar(v[k], 0, 1); } catch {}
  const FORCA = { musica: 4, efeitos: 1.5625 }, curvaVol = k => vol[k] * vol[k] * FORCA[k]; // nos volumes padrão dá 1
  const vai = (p, v, s) => p.setTargetAtTime(v, K.c.currentTime, s);
  const pronto = () => K && !mudo && !document.hidden && K.c.state === 'running';
  function acertar(s = 0.05) { if (!K) return; vai(K.efeitos.gain, curvaVol('efeitos'), s); vai(K.musica.gain, curvaVol('musica'), s); }
  function acordar() { // só pode ser chamado de um toque na primeira vez
    if (mudo || document.hidden) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!K) { try { K = mesa(new AC()); } catch { return; } K.geral.gain.value = 0; K.efeitos.gain.value = curvaVol('efeitos'); K.musica.gain.value = curvaVol('musica'); }
    clearTimeout(dormir); dormir = 0; if (K.c.state !== 'running') K.c.resume().catch(() => {}); vai(K.geral.gain, 1, 0.04); clearInterval(relogio); relogio = setInterval(tique, 200);
  }
  function adormecer() { if (!K || dormir) return; vai(K.geral.gain, 0, 0.02); calarHum(); clearInterval(relogio); dormir = setTimeout(() => { dormir = 0; K.c.suspend().catch(() => {}); }, 130); }
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (!K || K.c.state !== 'running') acordar(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) adormecer(); else if (K) acordar(); });
  addEventListener('pagehide', adormecer);

  function calarHum() { if (hum) { hum.parar(K.c.currentTime); hum = null; } }
  function trocarMusica() {
    const t = K.c.currentTime;
    if (tocando) { const v = tocando; const a = v.g.gain.value; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(a, t); v.g.gain.setTargetAtTime(0, t, 0.7); v.parar(t + 4.5); setTimeout(() => v.g.disconnect(), 4600); tocando = null; escalaAtual = null; }
    if (!desejada) return;
    const g = ganho(K), M = novaMusica(desejada, t + 0.15); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(nivel('m:' + temaNome(desejada)), t + 2.5); g.connect(K.musica); escalaAtual = M.T; tocando = { id: desejada, M, g, parar: ambiente(K, g, t + 0.1, M.T.amb) };
  }
  const temaNome = id => Object.hasOwn(TEMAS, id) ? id : 'padrao';
  function tique() {
    if (!K || K.c.state !== 'running') return; const t = K.c.currentTime;
    if ((tocando ? tocando.id : null) !== desejada) trocarMusica();
    if (tocando) { if (tocando.M.t < t) tocando.M.t = t + 0.1; while (tocando.M.t < t + 1.2) compasso(K, tocando.g, tocando.M); } // folga de 1,2 s para engasgo do 3D não furar a música
    if (hum && performance.now() > humAte) calarHum();
    if (tocando && desejada !== 'merge' && desejada !== 'menu' && t > avePia) { if (avePia) Som.efeito('passaro', { lado: Math.random() * 2 - 1 }); avePia = t + 3 + Math.random() * 8; }
  }
  let avePia = 0;
  const POUCO = new Set(['passo', 'girar', 'toque', 'pegar']), ultimo = {}, INTERVALO = { passo: 0.12, girar: 0.05, encaixar: 0.04, naocabe: 0.25, moeda: 0.05, juntar: 0.04 };
  function saidaDe(dest, lado) { if (!lado || !K.c.createStereoPanner) return dest; const p = K.c.createStereoPanner(); p.pan.value = limitar(lado, -1, 1) * 0.6; p.connect(dest); return p; }

  const Som = window.Som = {
    material, materiais: Object.keys(MATERIAIS),
    // devolve true se tocou
    efeito(nome, o = {}) {
      if (nome === 'flutuar') return Som.flutuar(o.parar ? null : o.velocidade || 0);
      if (!pronto() || !EFEITOS[nome]) return false; const t = K.c.currentTime; vivos = vivos.filter(x => x > t);
      if (vivos.length >= (POUCO.has(nome) ? 5 : 9) || t - (ultimo[nome] ?? -9) < (INTERVALO[nome] || 0.03)) return false; ultimo[nome] = t;
      const g = ganho(K, nivelEfeito(nome, o) * (o.volume ?? 1)); g.connect(saidaDe(K.efeitos, o.lado)); vivos.push(EFEITOS[nome](K, g, t + 0.004, o)); if (nome === 'fase') abafar(t, 2.6); return true;
    },
    // chamar a cada quadro com a velocidade da peça; null quando não há peça. Se parar de ser chamado, some sozinho.
    flutuar(vel) {
      if (vel === null || vel === undefined || !pronto()) { if (hum) calarHum(); return false; }
      if (!hum) { const g = ganho(K, nivel('flutuar')); g.connect(K.efeitos); hum = zumbido(K, g, K.c.currentTime); } humAte = performance.now() + 500; hum.mover(K.c.currentTime, vel); return true;
    },
    voz(emocao, o = {}) {
      const l = VOZES[emocao]; if (!l || !pronto()) return false; const t = K.c.currentTime;
      if (!o.forcar && (t < vozAte + 2 || t < (vozPor[emocao] ?? -99) + 7)) return false; if (t < vozAte) return false; // nunca duas vozes juntas
      const i = o.variacao ?? sortear(emocao, l.length), g = ganho(K, nivel(`v:${emocao}:${i}`)); g.connect(saidaDe(K.voz, o.lado)); vozAte = dizer(K, g, t + 0.004, l[i], { alt: entre(0.95, 1.06), ritmo: entre(0.93, 1.09) }); vozPor[emocao] = vozAte; abafar(t, vozAte - t); return true;
    },
    latido(tipo = 'curto', o = {}) {
      const l = LATIDOS[tipo]; if (!l || !pronto()) return false; const t = K.c.currentTime; if (t < cachorroAte) return false;
      const i = o.variacao ?? sortear('cao' + tipo, l.length), g = ganho(K, nivel(`l:${tipo}:${i}`)); g.connect(saidaDe(K.efeitos, o.lado)); cachorroAte = falar(K, g, t + 0.004, l[i], { alt: entre(0.95, 1.07), ritmo: entre(0.94, 1.06), trato: 1.32, tremor: 0 }); return true;
    },
    musica(id) { desejada = id || null; if (pronto()) tique(); },
    volume(v) { if (v) { for (const k in vol) if (Number.isFinite(v[k])) vol[k] = limitar(v[k], 0, 1); try { localStorage.setItem(VOL, JSON.stringify(vol)); } catch {} acertar(); } return { ...vol }; },
    mudo(b) { if (b !== undefined) { mudo = !!b; try { mudo ? localStorage.setItem(MUDO, 1) : localStorage.removeItem(MUDO); } catch {} if (mudo) adormecer(); else acordar(); } return mudo; },
    lista: () => ({ efeitos: ['flutuar', ...Object.keys(EFEITOS)], materiais: Object.keys(MATERIAIS), chaos: ['grama', 'areia', 'neve', 'duro'], vozes: Object.fromEntries(Object.entries(VOZES).map(([k, l]) => [k, l.length])), latidos: Object.fromEntries(Object.entries(LATIDOS).map(([k, l]) => [k, l.length])), musicas: Object.keys(TEMAS) }),
    // o que está tocando, como fluxo, para gravar junto com o vídeo do passeio
    fluxo() { if (!K || !K.c.createMediaStreamDestination) return null; const d = K.c.createMediaStreamDestination(); K.saida.connect(d); return { stream: d.stream, soltar() { K.saida.disconnect(d); } }; },
    estado: () => ({ audio: K ? K.c.state : 'esperando o primeiro toque', mudo, volume: { ...vol }, desejada, musica: tocando && tocando.id, compassos: tocando ? tocando.M.n : 0, flutuando: !!hum, vivos: K ? vivos.filter(x => x > K.c.currentTime).length : 0 }),
  };
  let vozAte = -9, cachorroAte = -9; const vozPor = {}, saiu = {};
  function sortear(k, n) { let i; do i = Math.floor(sorte() * n); while (n > 1 && i === saiu[k]); return saiu[k] = i; }
  function abafar(t, s) { const p = K.abafa.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0.5, t, 0.08); p.setTargetAtTime(1, t + s, 0.5); }
  const nivelEfeito = (n, o) => nivel(n === 'encaixar' ? 'e:' + (o.material || 'madeira') : n === 'passo' ? 'p:' + (o.chao || chaoDaqui()) : n);

  // para medir sem alto-falante: roda qualquer som no renderizador offline, pela mesma mesa e nos volumes padrão
  Som._ = { async renderizar(tipo, nome, o = {}) {
    const taxa = 44100, seg = o.seg || 3, guarda = [sorte, escalaAtual]; let s = o.semente || 1; const c = new OfflineAudioContext(1, Math.ceil(taxa * seg), taxa);
    sorte = () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    try {
      const Q = mesa(c), v = { musica: 0.5, efeitos: 0.8, ...o.volume }; Q.efeitos.gain.value = v.efeitos ** 2 * FORCA.efeitos; Q.musica.gain.value = v.musica ** 2 * FORCA.musica;
      const via = (d, n) => { const g = ganho(Q, nivel(n)); g.connect(d); return g; }, voz = (n, i, t) => dizer(Q, via(Q.voz, `v:${n}:${i}`), t, VOZES[n][i], { alt: entre(0.95, 1.06), ritmo: entre(0.93, 1.09) });
      const musica = n => { const g = via(Q.musica, 'm:' + temaNome(n)), M = novaMusica(n, 0.05); escalaAtual = M.T; ambiente(Q, g, 0, M.T.amb); compasso(Q, g, M);
        const segue = () => { if (M.t >= seg) return; c.suspend(M.t - 1).then(() => { compasso(Q, g, M); segue(); c.resume(); }); }; segue(); }; // compasso a compasso, como ao vivo
      if (tipo === 'efeito') { if (nome === 'flutuar') { const h = zumbido(Q, via(Q.efeitos, 'flutuar'), 0); for (let i = 0; i < (seg - 0.6) * 20; i++) h.mover(i / 20, Math.abs(Math.sin(i / 20 * 1.6)) * 9); h.parar(seg - 0.6); } else EFEITOS[nome](Q, (() => { const g = ganho(Q, nivelEfeito(nome, o)); g.connect(Q.efeitos); return g; })(), 0.004, o); }
      else if (tipo === 'voz') voz(nome, o.variacao || 0, 0.004);
      else if (tipo === 'latido') falar(Q, via(Q.efeitos, `l:${nome}:${o.variacao || 0}`), 0.004, LATIDOS[nome][o.variacao || 0], { alt: entre(0.95, 1.07), ritmo: entre(0.94, 1.06), trato: 1.32, tremor: 0 });
      else if (tipo === 'musica') musica(nome);
      else if (tipo === 'tudo') { musica(nome); for (let i = 0; i < 9; i++) EFEITOS[['fase', 'etapa', 'encaixar', 'moeda', 'juntar', 'comprar', 'encaixar', 'etapa', 'naocabe'][i]](Q, via(Q.efeitos, 'fase'), 1, { material: 'pedra', n: 6, nivel: 9 }); voz('conclusao', 0, 1); falar(Q, via(Q.efeitos, 'l:feliz:0'), 1, LATIDOS.feliz[0], { trato: 1.32 }); }
      return await c.startRendering();
    } finally { [sorte, escalaAtual] = guarda; }
  } };
})();
