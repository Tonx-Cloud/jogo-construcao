// Minigame de juntar: solta as peças na caixa, duas iguais viram uma melhor.
// Regras (Partida) não tocam na tela, para o jogador automático medir a economia sem navegador.
(function () {
  const L = 100, A = 112, TOPO = 40; // largura e altura da caixa, faixa de cima onde a peça espera
  const CORRENTE = [
    { t: 'planta', nome: 'Vaso', um: '1 vaso', r: 8.6, cor: '#ffd3c4', moedas: 0 },
    { t: 'caixote', nome: 'Caixote', um: '1 caixote', r: 10.8, cor: '#cfe9f2', moedas: 0 },
    { t: 'cadeira', nome: 'Cadeira', um: '1 cadeira', r: 13.2, cor: '#ffe9a8', moedas: 0 },
    { t: 'luminaria', nome: 'Luminária', um: '1 luminária', r: 15.8, cor: '#8f86cf', moedas: 1 },
    { t: 'bau', nome: 'Baú', um: '1 baú', r: 18.5, cor: '#bfe8cf', moedas: 1 },
    { t: 'mesa', nome: 'Mesa', um: '1 mesa', r: 21.2, cor: '#ffc1cf', moedas: 2 },
    { t: 'poltrona', nome: 'Poltrona', um: '1 poltrona', r: 24, cor: '#ffe0b0', moedas: 4 },
    { t: 'cama', nome: 'Cama', um: '1 cama', r: 27, cor: '#bfe3ea', moedas: 8 },
    { t: 'piano', nome: 'Piano', um: '1 piano', r: 30.5, cor: '#ffd873', moedas: 60 },
  ];
  const PREMIO = { 4: 6, 5: 10, 6: 18, 7: 32 }, BONUS = 15, CARGA = 90, SORTE = [0.3, 0.28, 0.24, 0.18];
  const DT = 1 / 120, GRAV = 330, ESPERA = 0.4;

  class Partida {
    constructor(rnd = Math.random) {
      this.rnd = rnd; this.pecas = []; this.eventos = []; this.moedas = 0; this.restam = CARGA; this.tempo = 0; this.recarga = 0;
      this.maior = 0; this.fim = null; this.cheia = 0; this.quieta = 0; this.nasceu = 0; this.entregues = 0;
      this.atual = this.sorteia(); this.proxima = this.sorteia();
      this.pedidos = [4, 5].map(n => ({ n, premio: PREMIO[n] }));
    }
    // da metade do caminhão em diante vêm peças um nível maiores: dá pra chegar na cama e no piano
    sorteia() { const mais = this.restam <= CARGA / 2 ? 1 : 0; let v = this.rnd(), n = 0; while (n < SORTE.length - 1 && v >= SORTE[n]) v -= SORTE[n++]; return n + mais; }
    // os pedidos vão ficando maiores conforme as entregas; nunca dois iguais nem o mesmo duas vezes seguidas
    novoPedido(outro, feito) {
      const base = 5 + Math.min(1, Math.floor(this.entregues / 4)), op = [base - 1, base, base + 1].filter(n => n >= 4 && n !== outro && n !== feito), n = op[Math.floor(this.rnd() * op.length)];
      return { n, premio: PREMIO[n] };
    }
    ganha(q) { if (q) { this.moedas += q; this.eventos.push({ tipo: 'moedas', q }); } }
    limita(x, n = this.atual) { const r = CORRENTE[n].r; return Math.min(L - r, Math.max(r, x)); }
    // altura em que uma bola solta em x encosta em algo
    queda(x, r) {
      let y = A - r;
      for (const p of this.pecas) { const s = r + p.r, d = Math.abs(p.x - x); if (d < s) y = Math.min(y, p.y - Math.sqrt(s * s - d * d)); }
      return y;
    }
    soltar(x) {
      if (this.fim || this.recarga > 0 || this.restam <= 0) return false;
      const n = this.atual;
      this.pecas.push({ id: ++this.nasceu, n, x: this.limita(x), y: -CORRENTE[n].r - 1, vx: 0, vy: 40, r: CORRENTE[n].r, idade: 0, tocou: false });
      this.restam--; this.recarga = ESPERA; this.quieta = 0;
      this.atual = this.proxima; this.proxima = this.sorteia();
      this.eventos.push({ tipo: 'soltou', n }); return true;
    }
    podeEntregar(i) { return this.pecas.some(p => p.n === this.pedidos[i].n); }
    entregar(i) {
      if (this.fim) return false;
      const pd = this.pedidos[i], alvo = this.pecas.filter(p => p.n === pd.n).sort((a, b) => a.y - b.y)[0];
      if (!alvo) return false;
      this.pecas.splice(this.pecas.indexOf(alvo), 1); this.quieta = 0; this.entregues++;
      this.eventos.push({ tipo: 'entrega', n: pd.n, x: alvo.x, y: alvo.y, i, q: pd.premio }); this.ganha(pd.premio);
      this.pedidos[i] = this.novoPedido(this.pedidos[1 - i].n, pd.n); return true;
    }
    encerra(como) {
      for (let i = 0; i < 2; i++) if (this.podeEntregar(i)) this.entregar(i);
      if (como === 'vazio') this.ganha(BONUS);
      this.fim = como; this.eventos.push({ tipo: 'fim', como });
    }
    passo() {
      if (this.fim) return;
      const ps = this.pecas; this.tempo += DT; this.recarga = Math.max(0, this.recarga - DT);
      for (const p of ps) {
        p.idade += DT; const alvo = CORRENTE[p.n].r; if (p.r < alvo) p.r = Math.min(alvo, p.r + alvo * DT * 3);
        p.vy += GRAV * DT; p.px = p.x; p.py = p.y; p.x += p.vx * DT; p.y += p.vy * DT; p.chao = false;
      }
      const toques = [], juntar = [];
      for (let it = 0; it < 5; it++) {
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
          const a = ps[i], b = ps[j], s = a.r + b.r; let dx = b.x - a.x, dy = b.y - a.y;
          if (Math.abs(dx) > s + 0.2 || Math.abs(dy) > s + 0.2) continue;
          let d = Math.hypot(dx, dy); if (d > s + 0.2) continue;
          if (d < 0.001) { dx = 0.001; d = 0.001; }
          dx /= d; dy /= d;
          if (!it) { toques.push([a, b, dx, dy]); if (a.n === b.n && a.n < CORRENTE.length - 1) juntar.push([a, b]); }
          const f = s - d - 0.02; if (f <= 0) continue;
          const ma = a.r * a.r, mb = b.r * b.r, wa = mb / (ma + mb) * 0.8, wb = ma / (ma + mb) * 0.8;
          a.x -= dx * f * wa; a.y -= dy * f * wa; b.x += dx * f * wb; b.y += dy * f * wb;
        }
        for (const p of ps) {
          if (p.x < p.r) p.x = p.r; else if (p.x > L - p.r) p.x = L - p.r;
          if (p.y > A - p.r) { p.y = A - p.r; p.chao = true; }
        }
      }
      let agito = 0;
      for (const p of ps) {
        p.vx = (p.x - p.px) / DT * 0.996; p.vy = (p.y - p.py) / DT * 0.998;
        if (p.chao) p.vx *= 0.97;
        const v = Math.hypot(p.vx, p.vy); if (v > 260) { p.vx *= 260 / v; p.vy *= 260 / v; }
        agito = Math.max(agito, v);
        if (p.chao && !p.tocou) { p.tocou = true; this.eventos.push({ tipo: 'bateu', n: p.n }); }
      }
      for (const [a, b, nx, ny] of toques) { // atrito entre peças: sem ele a pilha escorre como água
        const t = ((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) * 0.06; a.vx -= ny * t; a.vy += nx * t; b.vx += ny * t; b.vy -= nx * t;
        for (const p of [a, b]) if (!p.tocou) { p.tocou = true; this.eventos.push({ tipo: 'bateu', n: p.n }); }
      }
      const usadas = new Set();
      for (const [a, b] of juntar) {
        if (usadas.has(a) || usadas.has(b)) continue; usadas.add(a).add(b);
        const n = a.n + 1, q = { id: ++this.nasceu, n, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, vx: (a.vx + b.vx) / 4, vy: (a.vy + b.vy) / 4, r: a.r, idade: 0, tocou: true };
        ps.splice(ps.indexOf(a), 1); ps.splice(ps.indexOf(b), 1); ps.push(q);
        const nova = n > this.maior; this.maior = Math.max(this.maior, n); this.quieta = 0;
        this.eventos.push({ tipo: 'juntou', n, id: q.id, x: q.x, y: q.y, q: CORRENTE[n].moedas, nova }); this.ganha(CORRENTE[n].moedas);
      }
      this.quieta = agito < 6 ? this.quieta + DT : 0;
      this.cheia = ps.some(p => p.idade > 1 && p.y - p.r < 0) ? this.cheia + DT : 0;
      if (this.cheia > 2) this.encerra('cheia');
      else if (!this.restam && !this.recarga && (this.quieta > 0.8 || (this.semPeca = (this.semPeca || 0) + DT) > 7)) this.encerra('vazio');
    }
  }
  const Merge = window.Merge = { Partida, CORRENTE, L, A, TOPO, DT, CARGA };

  // ---------- desenho das peças, com os modelos 3D do jogo ----------
  // cópia das cores e medidas do estilo do index.html que as miniaturas usam
  const estilo = () => window.ESTILO || {
    raio: 0.05, seg: 2, bisel: 0.03, esp: 0.22, poste: 0.28, tabuas: 6, fresta: 0.025, barriga: 0.42, vigas: true, pedras: true, acesa: true,
    arco: [0.42, 1.8], arcoPorta: [0.5, 1.8], fiadas: 7, colunas: 6, floreira: true,
    c: {
      parede: '#ffe2c4', parede2: '#e0a58f', empena: '#f7cdb0', rodape: '#8a5648', viga: '#8d5747', viga2: '#6d4040',
      pedra: '#a39bb8', pedra2: '#7f7799', pedra3: '#6a6388', piso: '#c98a5f', piso2: '#bb7b54', moldura: '#7a4a40', moldura2: '#8d5747',
      vidro: '#ffd98a', vidro2: '#ffb04a', porta: '#3f9b91', porta2: '#2a7673', metal: '#ffcf6b',
      telhas: ['#2f8f98', '#3aa0a6', '#277f8c', '#46aeb0'], cumeeira: '#24707f', beiral: '#8d5747', beiral2: '#5f3a3f',
      cerca: '#b57a5a', cerca2: '#ffcf6b', movel: '#b87650', movel2: '#8d5747', lencol: '#fff0dc', tecido: '#d9576c', tecido2: '#4a6fc0',
      lampada: '#ffd98a', vaso: '#c8644e', folha: '#4f9a6a', folha2: '#68b077', flor: '#ff8f9e', flor2: '#ffe08a',
    },
    enfeiteParede(o) { for (const l of [-1, 1]) o.bloco(0.13, 1.9, o.est.esp + 0.05, o.est.c.viga, { x: l * 0.47, y: 1.1, rz: l * 0.42, r: 0.03 }); },
  };
  // abre um 3D de passagem, fotografa a lista [[forma, acabamento]] e devolve a memória de vídeo
  Merge.fotografar = (lista, lado = 256) => {
    const T = THREE, est = estilo(), rend = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    rend.setSize(lado, lado, false); rend.setClearColor(0, 0); rend.toneMapping = T.NoToneMapping;
    const cena = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 50), sol = new T.DirectionalLight('#ffe6cc', 2.6);
    sol.position.set(3, 5, 4); cena.add(new T.HemisphereLight('#fff', '#e0b0b0', 2.4), sol);
    const mats = {
      corpo: est.material ? est.material() : new T.MeshLambertMaterial({ vertexColors: true }),
      luz: new T.MeshBasicMaterial({ vertexColors: true }),
      vidro: new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide }),
    };
    const fotos = lista.map(([t, m]) => {
      const o = new Pecas.Obra(Pecas.comAcabamento(est, m)); Pecas.FORMAS[t](o);
      const geos = o.geos(), g = new T.Group();
      for (const k in mats) if (geos[k]) g.add(new T.Mesh(geos[k], mats[k]));
      const e = new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere());
      cam.position.copy(e.center).add(new T.Vector3(0.75, 0.6, 1).normalize().multiplyScalar(e.radius / Math.sin(12 * Math.PI / 180) * 0.93)); cam.lookAt(e.center);
      cena.add(g); rend.render(cena, cam); cena.remove(g);
      const c = document.createElement('canvas'); c.width = c.height = lado; c.getContext('2d').drawImage(rend.domElement, 0, 0);
      g.children.forEach(x => x.geometry.dispose()); return c;
    });
    Object.values(mats).forEach(m => m.dispose()); rend.dispose(); rend.forceContextLoss();
    return fotos;
  };

  // ---------- sons feitos na hora ----------
  function criarSom() {
    const MUDO = 'jogo-construcao:mudo'; let audio = null, ligado = true;
    try { ligado = !localStorage.getItem(MUDO); } catch { /* sem armazenamento, fica ligado */ }
    const acorda = () => { if (!audio && window.AudioContext) audio = new AudioContext(); if (audio?.state === 'suspended') audio.resume(); };
    // no toque, o navegador só libera áudio quando o dedo sobe
    for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, acorda);
    const nota = (f, dt = 0, dur = 0.22, vol = 0.11, tipo = 'triangle', ate = f) => {
      if (!ligado || !audio || audio.state !== 'running') return;
      const t = audio.currentTime + dt, o = audio.createOscillator(), g = audio.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + 0.02);
    };
    const penta = [0, 2, 4, 7, 9], tom = i => 262 * 2 ** ((penta[i % 5] + 12 * Math.floor(i / 5)) / 12);
    return {
      ligado: () => ligado,
      troca() { ligado = !ligado; try { ligado ? localStorage.removeItem(MUDO) : localStorage.setItem(MUDO, 1); } catch { /* vale só até fechar */ } return ligado; },
      bateu: n => nota(190 - n * 12, 0, 0.09, 0.07, 'sine', 90 - n * 4),
      juntou(n, seguidas) { const i = Math.min(12, n + seguidas); nota(tom(i), 0, 0.2); nota(tom(i + 2), 0.05, 0.3, 0.09); if (n > 5) nota(tom(i) / 4, 0, 0.35, 0.16, 'sine'); },
      entrega: () => [4, 6, 8, 10].forEach((i, k) => nota(tom(i), k * 0.07, 0.26, 0.09)),
      compra: () => [2, 5, 7, 10, 12].forEach((i, k) => nota(tom(i), k * 0.08, 0.35, 0.09)),
    };
  }

  // ---------- tela ----------
  Merge.ligar = () => {
    const el = id => document.getElementById(id), campo = el('campo'), tela = el('tela'), x = tela.getContext('2d'), som = criarSom();
    const calmo = matchMedia('(prefers-reduced-motion: reduce)'), params = new URLSearchParams(location.search), fase = parseInt(params.get('fase'));
    const volta = fase > 0 ? `./?fase=${fase}` : './';
    document.querySelectorAll('[data-volta]').forEach(a => { a.href = volta; });
    const fotos = Merge.fotografar(CORRENTE.map(c => [c.t, 0])), urls = fotos.map(f => f.toDataURL());

    let P, mira = L / 2, guardado = null, esc = 1, dpr = 1, ox = 0, oy = 0, bolas = [], efeitos = [], treme = 0, congela = 0, sujo = true, seguidas = 0, ultima = -9, dica = true;
    let ant = 0, sobra = 0, pega = 0;

    // cada nível vira uma imagem pronta: no quadro só se copia, sem refazer degradê
    function pintarBolas() {
      bolas = CORRENTE.map((c, n) => {
        const R = c.r * esc * dpr, m = Math.ceil(R * 2 + 4), k = document.createElement('canvas'); k.width = k.height = m; const g = k.getContext('2d'), q = m / 2;
        const cor = new THREE.Color(c.cor), tom = (alvo, f) => '#' + cor.clone().lerp(new THREE.Color(alvo), f).getHexString();
        g.beginPath(); g.arc(q, q, R, 0, 7); g.fillStyle = tom('#5a2f5c', 0.42); g.fill();
        const gr = g.createRadialGradient(q - R * 0.3, q - R * 0.4, R * 0.1, q, q, R); gr.addColorStop(0, tom('#ffffff', 0.45)); gr.addColorStop(1, c.cor);
        g.beginPath(); g.arc(q, q - R * 0.03, R * 0.92, 0, 7); g.fillStyle = gr; g.fill();
        g.imageSmoothingQuality = 'high'; const f = R * 1.62; g.drawImage(fotos[n], q - f / 2, q - f / 2, f, f);
        g.beginPath(); g.arc(q, q, R * 0.82, 3.6, 4.5); g.lineWidth = R * 0.07; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke();
        return k;
      });
    }
    function medir() {
      const w = campo.clientWidth, h = campo.clientHeight; if (!w || !h) return;
      dpr = Math.min(devicePixelRatio || 1, 2); esc = Math.min((w - 4) / (L + 6), (h - 2) / (TOPO + A + 4));
      tela.width = w * dpr; tela.height = h * dpr; ox = (w - L * esc) / 2; oy = Math.max(TOPO * esc, (h - (TOPO + A + 4) * esc) / 2 + TOPO * esc);
      pintarBolas(); sujo = true;
    }
    const bola = (n, px, py, s = 1, sy = s) => { const k = bolas[n], R = CORRENTE[n].r, m = k.width / (dpr * esc); x.drawImage(k, px - m / 2 * s, py - m / 2 * sy, m * s, m * sy); };

    function quadro(t) {
      requestAnimationFrame(quadro);
      const dt = Math.min(0.05, (t - ant) / 1000 || 0); ant = t;
      if (document.querySelector('dialog[open]') || !P) return;
      if (congela > 0) congela -= dt;
      else { sobra += dt; while (sobra >= DT) { P.passo(); sobra -= DT; } }
      const antes = pega; pega = Math.min(1, pega + dt * 6);
      if (guardado !== null && !P.recarga) { const g = guardado; guardado = null; solta(g); }
      receber();
      treme = Math.max(0, treme - dt * 2.2);
      efeitos = efeitos.filter(e => (e.t += dt) < e.d);
      // caixa parada e sem efeito: não redesenha, poupa bateria
      if (P.quieta > 0.5 && !efeitos.length && !treme && !sujo && antes === 1) return;
      sujo = false; desenhar(dt);
    }

    function desenhar(dt) {
      const k = esc * dpr; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, tela.width, tela.height);
      const s = treme * treme, tt = performance.now() / 1000;
      x.setTransform(k, 0, 0, k, (ox + Math.sin(tt * 51) * s * 7) * dpr, (oy + Math.sin(tt * 67) * s * 5) * dpr);
      // caixa de madeira aberta em cima
      x.fillStyle = '#6d4040'; x.beginPath(); x.roundRect(-3, -1, L + 6, A + 4, [2, 2, 5, 5]); x.fill();
      x.fillStyle = '#b57a5a'; x.beginPath(); x.roundRect(-2.3, -1, L + 4.6, A + 3.3, [2, 2, 4.4, 4.4]); x.fill();
      x.fillStyle = '#2a2350'; x.beginPath(); x.roundRect(0, -1.2, L, A + 1.2, [0, 0, 2.5, 2.5]); x.fill();
      x.fillStyle = '#332a5e'; for (let i = 0; i < 5; i += 2) x.fillRect(i * L / 5, -1.2, L / 5, A + 0.4);
      // risco do limite: fica forte só quando a pilha chega perto
      const alto = P.pecas.reduce((m, p) => (p.idade > 1 ? Math.min(m, p.y - p.r) : m), A), perto = alto < 14;
      x.strokeStyle = P.cheia ? '#ff8f9e' : perto ? '#ffc46b' : 'rgba(255,240,220,.28)'; x.lineWidth = perto ? 1 : 0.6; x.setLineDash([3, 2.4]);
      x.beginPath(); x.moveTo(1, 0); x.lineTo(L - 1, 0); x.stroke();
      const vivo = !P.fim && P.restam > 0;
      if (vivo) {
        const c = CORRENTE[P.atual], mx = P.limita(mira), y0 = -c.r - 1;
        if (!P.recarga) { x.strokeStyle = 'rgba(255,240,220,.5)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(mx, 1); x.lineTo(mx, Math.max(1, P.queda(mx, c.r))); x.stroke(); }
        x.setLineDash([]); const e = calmo.matches ? 1 : pega < 1 ? 1 + 1.9 * (pega - 1) ** 3 + 0.9 * (pega - 1) ** 2 : 1;
        x.globalAlpha = P.recarga ? 0.55 : 1; bola(P.atual, mx, y0, Math.max(0.05, e)); x.globalAlpha = 1;
      }
      x.setLineDash([]);
      for (const p of P.pecas) {
        const v = Math.max(0, 1 - p.idade / 0.28), cresce = p.r / CORRENTE[p.n].r, pop = !calmo.matches && p.pop ? Math.sin(v * Math.PI) * 0.16 : 0;
        const cai = calmo.matches ? 0 : Math.min(0.08, Math.max(0, p.vy) / 2600);
        bola(p.n, p.x, p.y, cresce * (1 + pop - cai), cresce * (1 + pop + cai));
        if (P.pedidos.some(q => q.n === p.n)) { x.strokeStyle = '#8ff0e4'; x.lineWidth = 1.1; x.beginPath(); x.arc(p.x, p.y, p.r - 0.4, 0, 7); x.stroke(); }
      }
      for (const e of efeitos) {
        const f = e.t / e.d;
        if (e.tipo === 'anel') { x.globalAlpha = 1 - f; x.strokeStyle = e.cor; x.lineWidth = 2.4 * (1 - f); x.beginPath(); x.arc(e.x, e.y, e.r * (1 + f * 0.5), 0, 7); x.stroke(); }
        else if (e.tipo === 'pingo') { e.vy += 190 * dt; e.x += e.vx * dt; e.y += e.vy * dt; x.globalAlpha = 1 - f * f; x.fillStyle = e.cor; x.beginPath(); x.arc(e.x, e.y, e.r * (1 - f * 0.6), 0, 7); x.fill(); }
        else { x.globalAlpha = f < 0.6 ? 1 : (1 - f) / 0.4; x.font = `700 ${e.r}px "Averia Serif Libre", serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = e.r * 0.3; x.strokeStyle = '#2a2350'; x.fillStyle = '#ffe08a'; const y = e.y - (calmo.matches ? 0 : 9 * (1 - (1 - f) ** 3)); x.strokeText(e.txt, e.x, y); x.fillText(e.txt, e.x, y); }
        x.globalAlpha = 1;
      }
    }
    function festa(px, py, r, cor, n) {
      if (calmo.matches) return;
      efeitos.push({ tipo: 'anel', x: px, y: py, r, cor, t: 0, d: 0.35 });
      for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * 0.4, v = 34 + Math.random() * 40; efeitos.push({ tipo: 'pingo', x: px + Math.cos(a) * r * 0.8, y: py + Math.sin(a) * r * 0.8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26, r: 1 + Math.random() * 1.3, cor: i % 3 ? cor : '#fff0dc', t: 0, d: 0.45 + Math.random() * 0.25 }); }
    }
    const conta = (px, py, q, r) => efeitos.push({ tipo: 'txt', txt: '+' + q, x: Math.min(L - 8, Math.max(8, px)), y: Math.max(4, py), r, t: 0, d: 0.95 });

    function receber() {
      if (!P.eventos.length) return;
      let ganho = 0, painel = false;
      for (const e of P.eventos.splice(0)) {
        if (e.tipo === 'moedas') ganho += e.q;
        else if (e.tipo === 'bateu') som.bateu(e.n);
        else if (e.tipo === 'soltou') painel = true;
        else if (e.tipo === 'juntou') {
          const c = CORRENTE[e.n]; seguidas = P.tempo - ultima < 0.9 ? seguidas + 1 : 0; ultima = P.tempo;
          const p = P.pecas.find(q => q.id === e.id); if (p) p.pop = true;
          som.juntou(e.n, seguidas); festa(e.x, e.y, c.r, c.cor, 5 + e.n * 2); if (e.q) conta(e.x, e.y, e.q, 6 + e.n * 0.6);
          if (e.n > 5 && !calmo.matches) { treme = Math.min(0.8, 0.3 + (e.n - 5) * 0.2); congela = 0.05; }
          if (dica) { dica = false; el('dica').hidden = true; try { localStorage.setItem('jogo-construcao:merge-dica', 1); } catch { /* mostra de novo na próxima */ } }
          painel = true;
        } else if (e.tipo === 'entrega') { som.entrega(); festa(e.x, e.y, CORRENTE[e.n].r, '#8ff0e4', 14); conta(e.x, e.y, e.q, 11); painel = true; }
        else if (e.tipo === 'fim') setTimeout(acabou, 900);
      }
      if (ganho) Carteira.ganhar(ganho);
      if (painel) pintarPainel();
    }

    // ---------- painel ----------
    const MOEDA = '<svg class="moeda" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 7.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z"/></svg>';
    function pintarPainel() {
      P.pedidos.forEach((p, i) => {
        const b = el('pedidos').children[i], pode = !P.fim && P.podeEntregar(i), ch = p.n + '' + pode; if (b.dataset.ch === ch) return; b.dataset.ch = ch;
        b.disabled = !pode; b.innerHTML = `<img alt="" src="${urls[p.n]}"><span>${pode ? 'Entregar ' : 'Preciso de '}${CORRENTE[p.n].um}<b>${MOEDA}+${p.premio}</b></span>`;
      });
      el('prox').src = urls[P.proxima]; el('prox').alt = CORRENTE[P.proxima].nome; el('prox').style.visibility = P.restam > 1 ? '' : 'hidden';
      el('restam').textContent = P.restam === 1 ? 'Última peça' : P.restam ? `Faltam ${P.restam} peças` : 'Acabou';
      [...el('corrente').children].forEach((li, n) => li.classList.toggle('feita', n <= P.maior));
    }
    el('corrente').innerHTML = CORRENTE.map((c, n) => `<li><img alt="${c.nome}" title="${c.nome}" src="${urls[n]}" style="background:${c.cor}"></li>`).join('');
    const pintarMoedas = () => { el('moedas').textContent = Carteira.moedas(); };
    Carteira.aoMudar(pintarMoedas); pintarMoedas();

    function solta(px) {
      if (P.recarga > 0) { guardado = px; return; } // toque adiantado não se perde
      if (P.soltar(px)) { pega = 0; receber(); }
    }
    const paraX = e => (e.clientX - tela.getBoundingClientRect().left - ox) / esc;
    let dedo = null;
    tela.addEventListener('pointerdown', e => { if (e.button || dedo !== null) return; dedo = e.pointerId; tela.setPointerCapture(dedo); mira = paraX(e); sujo = true; });
    tela.addEventListener('pointermove', e => { if (dedo === null ? e.pointerType === 'mouse' : e.pointerId === dedo) { mira = paraX(e); sujo = true; } });
    tela.addEventListener('pointerup', e => { if (e.pointerId !== dedo) return; dedo = null; mira = paraX(e); sujo = true; solta(mira); });
    tela.addEventListener('pointercancel', e => { if (e.pointerId === dedo) dedo = null; });
    tela.addEventListener('keydown', e => {
      const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key];
      if (d) { mira = P.limita(P.limita(mira) + d); sujo = true; e.preventDefault(); } else if ((e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') && !e.repeat) { solta(mira); e.preventDefault(); }
    });
    el('pedidos').onclick = e => { const b = e.target.closest('button'); if (b && P.entregar([...el('pedidos').children].indexOf(b))) receber(); };
    const pintaSom = () => { el('som').setAttribute('aria-pressed', som.ligado()); el('som').setAttribute('aria-label', som.ligado() ? 'Som ligado' : 'Som desligado'); };
    el('som').onclick = () => { som.troca(); pintaSom(); }; pintaSom();

    function comecar() {
      P = Merge.partida = new Partida(); efeitos = []; guardado = null; seguidas = 0; ultima = -9; pega = 0; sobra = 0; sujo = true;
      try { dica = !localStorage.getItem('jogo-construcao:merge-dica'); } catch { dica = true; }
      el('dica').hidden = !dica; pintarPainel();
    }
    function acabou() {
      if (!P.fim || el('fim').open) return;
      el('fim').querySelector('h2').textContent = P.fim === 'vazio' ? 'Caminhão vazio!' : 'A caixa encheu!';
      el('ganhou').innerHTML = `${MOEDA}+${P.moedas}`;
      const falta = [4, 5, 6, 7, 8, 9, 10, 11].filter(m => !Carteira.tem(m)).sort((a, b) => Carteira.preco(a) - Carteira.preco(b))[0];
      const q = falta && Carteira.preco(falta) - Carteira.moedas();
      el('resumo').textContent = `Você montou até ${CORRENTE[P.maior].um.replace('1 ', '')} e fez ${P.entregues === 1 ? '1 entrega' : P.entregues + ' entregas'}.` + (!falta ? '' : q > 0 ? ` Faltam ${q} moedas pro ${Pecas.ACABAMENTOS[falta].nome}.` : ` Já dá pra comprar ${Pecas.ACABAMENTOS[falta].nome} na loja!`);
      el('fim').showModal();
    }
    el('denovo').onclick = () => { el('fim').close(); comecar(); };
    el('fim').addEventListener('close', () => { if (P.fim && !el('loja').open) comecar(); });

    // ---------- loja ----------
    let paredes = null;
    function pintarLoja() {
      const ids = [4, 5, 6, 7, 8, 9, 10, 11];
      paredes = paredes || Merge.fotografar(ids.map(m => ['parede', m]), 192).map(c => c.toDataURL());
      el('saldo').innerHTML = `${MOEDA}${Carteira.moedas()}`;
      el('semsalvar').hidden = Carteira.guardando();
      el('materiais').innerHTML = ids.map((m, i) => {
        const nome = Pecas.ACABAMENTOS[m].nome, preco = Carteira.preco(m), tem = Carteira.tem(m), falta = preco - Carteira.moedas();
        return `<li class="${tem ? 'tem' : ''}"><img alt="Parede de ${nome}" src="${paredes[i]}"><b>${nome}</b>${tem ? '<em>É seu</em>' : `<span class="preco">${MOEDA}${preco}</span><button type="button" data-m="${m}" aria-label="Comprar ${nome} por ${preco} moedas" ${falta > 0 ? 'disabled' : ''}>${falta > 0 ? `Faltam ${falta}` : 'Comprar'}</button>`}</li>`;
      }).join('');
    }
    const abrirLoja = () => { pintarLoja(); el('loja').showModal(); };
    document.querySelectorAll('[data-loja]').forEach(b => { b.onclick = abrirLoja; });
    el('materiais').onclick = e => { const b = e.target.closest('button'); if (b && Carteira.comprar(+b.dataset.m)) { som.compra(); pintarLoja(); el('comprou').textContent = `${Pecas.ACABAMENTOS[+b.dataset.m].nome} é seu. Já dá pra usar na construção livre.`; } };
    el('fecharloja').onclick = () => el('loja').close();
    el('loja').addEventListener('close', () => { el('comprou').textContent = ''; if (P.fim && !el('fim').open) acabou(); });

    new ResizeObserver(medir).observe(campo); medir(); comecar(); requestAnimationFrame(quadro);
    document.fonts?.ready.then(() => { sujo = true; });
    if (params.has('loja')) abrirLoja();
  };
})();
