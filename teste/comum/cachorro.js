// O mascote: um vira-lata caramelo que acompanha a obra. Só anda na grama e desvia do que foi construído.
(function () {
  const T = THREE, { S, Obra } = Pecas;
  const C = { pelo: '#e09a52', pelo2: '#b86f3c', claro: '#ffe6bf', orelha: '#a85f38', escuro: '#3a2233', lingua: '#ff8f9e', coleira: '#d9576c', medalha: '#ffcf6b' };
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v)), curto = a => Math.atan2(Math.sin(a), Math.cos(a));

  function desenho(texto, cor, fundo) { // balão "Au!" e coração
    const c = document.createElement('canvas'); c.width = 192; c.height = 128; const x = c.getContext('2d', { willReadFrequently: true });
    if (fundo) { x.fillStyle = fundo; x.beginPath(); x.roundRect(8, 8, 176, 88, 40); x.fill(); x.beginPath(); x.moveTo(60, 90); x.lineTo(52, 124); x.lineTo(98, 92); x.fill(); }
    x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${fundo ? 58 : 100}px "Averia Serif Libre", serif`; x.fillText(texto, 96, fundo ? 54 : 66);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.visible = false; s.renderOrder = 9; return s;
  }

  // por onde dá para andar: grama livre, dentro da área, sem nada construído
  Pecas.caminhos = function (tem, obstaculos, lista, molhado = () => false, area = { i0: -2, i1: 5, k0: -2, k1: 5 }) {
    const P = Pecas.PAISAGEM, fixos = new Set((lista || [...obstaculos, ...P.arvores, ...P.moitas, ...P.pedras]).map(([x, z]) => `${Math.floor(x / S)},${Math.floor(z / S)}`));
    const livre = (i, k) => i >= area.i0 - 1 && i <= area.i1 + 1 && k >= area.k0 - 1 && k <= area.k1 + 1 && !fixos.has(`${i},${k}`) && !tem(`c,${i},${k},0`) && !tem(`c,${i},${k},0,a`) && !tem(`c,${i},${k},0,b`) && !tem(`m,${i},${k},-1`) && !tem(`v,${i},${k},-1`) && !molhado(i, k) && !(J.terra && J.terra(i, k));
    const celula = v => [Math.floor(v.x / S), Math.floor(v.z / S)];
    function alcance(pos) { // todas as casas aonde se chega a partir daqui
      const [i0, k0] = celula(pos), veio = new Map([[`${i0},${k0}`, null]]), fila = [[i0, k0, 0]], out = [];
      while (fila.length) {
        const [i, k, d] = fila.shift(); if (livre(i, k)) out.push([i, k, d]);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = `${i + a},${k + b}`; if (!veio.has(c) && livre(i + a, k + b)) { veio.set(c, [i, k]); fila.push([i + a, k + b, d + 1]); } }
      }
      return { out, veio };
    }
    function rota(veio, destino) { const r = []; for (let c = destino; c; c = veio.get(`${c[0]},${c[1]}`)) r.unshift(new T.Vector3((c[0] + 0.5) * S, 0, (c[1] + 0.5) * S)); r.shift(); return r; }
    // meio = para onde olham sem nada na mão; folga = passos a partir dos quais vale apertar o passo (só no terreno grande)
    return { livre, celula, alcance, rota, meio: [area.i0 + area.i1 + 1, area.k0 + area.k1 + 1], folga: area.i1 - area.i0 > 7 || area.k1 - area.k0 > 7 ? 4 : Infinity };
  };

  Pecas.cachorro = function (cena, { est, material, cam, caminhos, dono, parado, vaos = () => [] }) {
    const parte = (pai, pos, fn) => {
      const o = new Obra({ ...est, contorno: null }); fn(o); const g = new T.Group(); g.position.set(...pos);
      const m = o.geos(); if (m.corpo) { const q = new T.Mesh(m.corpo, material); g.add(q); } pai.add(g); return g;
    };
    const raiz = new T.Group(), corpo = new T.Group(); raiz.add(corpo); raiz.scale.setScalar(1.2); cena.add(raiz);
    const tronco = parte(corpo, [0, 0.3, -0.22], o => o
      .bola(0.23, C.pelo, { z: 0.2, sz: 1.5, sy: 0.95, base: C.pelo2 }).bola(0.19, C.claro, { z: 0.36, y: -0.03, sy: 1.05 })
      .por(new T.TorusGeometry(0.165, 0.035, 8, 22), C.coleira, { z: 0.44, y: 0.13, rx: 1.0 }).bola(0.045, C.medalha, { z: 0.6, y: 0.06, lados: 10 }));
    const cabeca = parte(tronco, [0, 0.3, 0.5], o => {
      o.bola(0.25, C.pelo, { sy: 0.94, base: C.pelo2, lados: 22 }).bola(0.13, C.claro, { y: -0.06, z: 0.2, sy: 0.75, sz: 1.05 }).bola(0.05, C.escuro, { y: 0.0, z: 0.335, sx: 1.25, lados: 12 });
      for (const s of [-1, 1]) o.bola(0.046, C.escuro, { x: s * 0.105, y: 0.055, z: 0.215, sy: 1.25, lados: 12 }).bola(0.016, '#ffffff', { x: s * 0.105 + 0.015, y: 0.085, z: 0.255, lados: 8 }).bola(0.04, C.claro, { x: s * 0.1, y: 0.15, z: 0.185, sy: 0.6, lados: 8 });
    });
    const boca = parte(cabeca, [0, -0.1, 0.16], o => o.bola(0.085, C.escuro, { y: -0.02, z: 0.07, sy: 0.5, lados: 12 }).bola(0.05, C.lingua, { y: -0.03, z: 0.13, sy: 0.4, sz: 1.5, lados: 10 }));
    const orelhas = [-1, 1].map(s => parte(cabeca, [s * 0.19, 0.14, 0], o => o.bola(0.11, C.orelha, { x: s * 0.05, y: -0.1, sx: 0.55, sy: 1.35, lados: 12 })));
    const rabo = parte(tronco, [0, 0.08, -0.13], o => o.por(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [0, 0.1, -0.12], [0, 0.24, -0.14], [0, 0.34, -0.05]].map(p => new T.Vector3(...p))), 10, 0.05, 8), C.pelo).bola(0.062, C.claro, { y: 0.34, z: -0.05, lados: 10 }));
    const patas = [[-0.12, 0.2], [0.12, 0.2], [-0.12, -0.24], [0.12, -0.24]].map(([x, z]) => Object.assign(parte(corpo, [x, 0.24, z], o => o.cil(0.062, 0.055, 0.2, C.pelo, { y: -0.1, lados: 10 }).bola(0.075, C.claro, { y: -0.19, z: 0.025, sy: 0.7, lados: 10 })), { x0: x, z0: z }));
    const sombra = new T.Mesh(new T.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#241c48', transparent: true, opacity: 0.35, depthWrite: false })); sombra.position.y = 0.02; sombra.scale.z = 1.35; raiz.add(sombra);
    const balao = desenho('Au!', '#2a2350', '#fff0dc'), amor = desenho('♥', '#ff6f8a'); cena.add(balao, amor);

    // ---------- por onde dá para andar ----------
    const { livre, celula } = caminhos, alcance = () => caminhos.alcance(raiz.position);
    let rota = [], correndo = false, foco = null, focoAte = 0, proximaIda = 0, proximaGraca = 6, ultimaAcao = 0, latidos = [], pulo = -9, giraAte = 0, amorEm = -9, balaoEm = -9, olhaCam = 0, agora = 0, sent = 1, deit = 0, passo = 0;
    { const [x, z] = (est.inicio || [])[1] || [3, 9]; raiz.position.set(x, 0, z); } raiz.rotation.y = 2.6;
    function ir(alvo, correr, longe) { // procura um lugar com boa vista: nem em cima da obra nem longe demais
      const { out, veio } = alcance(); let melhor = null, nota = 1e9;
      const vc = new T.Vector3().subVectors(cam.position, alvo).setY(0).normalize();
      const [di, dk] = dono.celula();
      for (const [i, k, d] of out) {
        if (i === di && k === dk) continue;
        const x = (i + 0.5) * S, z = (k + 0.5) * S, dx = x - alvo.x, dz = z - alvo.z, dist = Math.hypot(dx, dz) || 0.01;
        const n = Math.abs(dist - longe) + d * 0.12 - (dx * vc.x + dz * vc.z) / dist * 1.6 + Math.random() * 0.8; // prefere o lado da câmera
        if (n < nota) { nota = n; melhor = [i, k]; }
      }
      if (!melhor) return;
      rota = caminhos.rota(veio, melhor); correndo = correr; proximaIda = agora + 3.5;
    }
    const latir = n => { for (let j = 0; j < n; j++) latidos.push(agora + 0.35 + j * 0.34); olhaCam = agora + 1.6 + n * 0.34; };
    const olho = new T.Vector3(), dir = new T.Vector3();
    const suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

    // casinha nova: ele corre até a porta, comemora, entra, espia lá de dentro, sai e agradece
    let lar = null;
    const ETAPAS = [1.5, 1.0, 0.9, 1.4, 0.9, 0.4]; // chegar, comemorar, entrar, lá dentro, sair, agradecer
    function naCasinha(t) {
      const casaDele = lar.obj; if (!casaDele.parent) { lar = null; raiz.scale.setScalar(1.2); return 0; } // tiraram a casinha
      let u = t - lar.t0, e = 0; while (e < ETAPAS.length && u >= ETAPAS[e]) u -= ETAPAS[e++];
      if (e !== lar.e) { lar.e = e; if (e === 1) { pulo = t; latir(2); } if (e === 3) latir(1); if (e === 5) { amorEm = t; pulo = t; latir(2); } }
      const v = e < ETAPAS.length ? u / ETAPAS[e] : 1, olha = (x, z) => { raiz.rotation.y += curto(Math.atan2(x, z) - raiz.rotation.y) * 0.25; };
      let anda = 0;
      if (e === 0) { raiz.position.lerpVectors(lar.de, lar.porta, v); dir.subVectors(lar.porta, lar.de); olha(dir.x, dir.z); anda = 1; }
      else if (e === 1) { giraAte = t + 0.05; raiz.position.copy(lar.porta); }
      else if (e === 2) { raiz.position.lerpVectors(lar.porta, lar.dentro, v); olha(-lar.frente.x, -lar.frente.z); raiz.scale.setScalar(1.2 - 0.4 * v); anda = 1; }
      else if (e === 3) { raiz.position.copy(lar.dentro); olha(lar.frente.x, lar.frente.z); }
      else if (e === 4) { raiz.position.lerpVectors(lar.dentro, lar.porta, v); olha(lar.frente.x, lar.frente.z); raiz.scale.setScalar(0.8 + 0.4 * v); anda = 1; }
      else { raiz.position.copy(lar.porta); dir.subVectors(cam.position, raiz.position); olha(dir.x, dir.z); olhaCam = t + 1.6; }
      if (e >= ETAPAS.length) { lar = null; raiz.scale.setScalar(1.2); raiz.position.y = 0; }
      return anda;
    }

    // dono lá dentro (ou a câmera passeando): ele vai para perto de uma porta ou janela e espia
    let vigia = null, estavaDentro = false;
    function espiar() {
      // no passeio a câmera está dentro: vale o vão mais perto dela. Fora dele, o que está virado para quem joga
      const passeio = !!(window.Passeio && Passeio.atual), nota = v => { const fora = new T.Vector3((v.fora[0] + 0.5) * S, 1, (v.fora[1] + 0.5) * S).sub(v.ponto).normalize();
        return passeio ? v.ponto.distanceTo(cam.position) : -10 * fora.dot(new T.Vector3().subVectors(cam.position, v.ponto).setY(0).normalize()) + v.ponto.distanceTo(dono.onde()) * 0.3; };
      const v = vaos().sort((a, b) => nota(a) - nota(b));
      const { out, veio } = alcance();
      for (const vao of v) { const c = out.find(([i, k]) => i === vao.fora[0] && k === vao.fora[1]); if (c) { rota = caminhos.rota(veio, vao.fora); correndo = true; return vao.ponto; } }
      return null;
    }

    return {
      grupo: raiz,
      comSom: true,
      colocou(p) { foco = p.clone(); focoAte = agora + 7; ultimaAcao = agora; pulo = agora; if (Math.random() < 0.3) latir(1); },
      casinha(obj) {
        if (parado) return;
        obj.updateMatrixWorld(true); const c = obj.getWorldPosition(new T.Vector3()), frente = new T.Vector3(0, 0, 1).applyQuaternion(obj.getWorldQuaternion(new T.Quaternion())).setY(0).normalize();
        lar = { obj, t0: agora, e: -1, frente, de: raiz.position.clone(), porta: c.clone().addScaledVector(frente, 1.15), dentro: c.clone().addScaledVector(frente, 0.12) };
        lar.dentro.y += 0.1; lar.porta.y = c.y; rota = []; ultimaAcao = agora;
      },
      festa() { ultimaAcao = agora; amorEm = agora; giraAte = agora + 1.5; rota = []; latir(3); },
      tirou(p) { if (Math.random() < 0.2) Som.latido('chorinho'); foco = p.clone(); focoAte = agora + 5; ultimaAcao = agora; },
      carinho() { ultimaAcao = agora; amorEm = agora; pulo = agora; rota = []; latir(2); },
      estado: () => ({ pos: raiz.position.toArray().map(v => +v.toFixed(2)), rota: rota.length, livre: livre(...celula(raiz.position)), latidos: latidos.length, deitado: +deit.toFixed(2), sentado: +sent.toFixed(2) }),
      quadro(t, mira) { // mira = onde está a peça que o jogador tem na mão
        const dt = limitar(t - agora, 0, 0.1); agora = t;
        if (mira) { foco = mira; focoAte = t + 4; ultimaAcao = t; }
        const atento = foco && t < focoAte, chao = Math.hypot((foco?.x ?? 0) - raiz.position.x, (foco?.z ?? 0) - raiz.position.z), aqui = livre(...celula(raiz.position));
        const naCasa = lar ? (ultimaAcao = t, rota = [], naCasinha(t)) : -1;
        const dentro = !!(window.Passeio && Passeio.atual) || (dono.casaAtual && dono.casaAtual().l >= 0);
        if (dentro !== estavaDentro) { estavaDentro = dentro; vigia = dentro && !lar && !parado ? espiar() : null; if (dentro) ultimaAcao = t; }
        if (!parado && naCasa < 0 && !vigia) {
          if (!rota.length && !aqui) ir(foco || raiz.position, true, 4);
          else if (atento && t > proximaIda && !rota.length && (chao < 2.4 || dono.onde().distanceTo(raiz.position) > 4.6)) ir(dono.onde(), true, 2.4);
          else if (!atento && !rota.length && t > proximaGraca && t - ultimaAcao < 50) {
            proximaGraca = t + 7 + Math.random() * 6; const s = Math.random();
            if (s < 0.5) latir(1 + Math.round(Math.random())); else if (s < 0.7) giraAte = t + 1.5; else ir(dono.onde(), false, 2.2 + Math.random() * 2.5);
          }
        }
        // andar
        let andando = Math.max(0, naCasa);
        if (rota.length) {
          dir.subVectors(rota[0], raiz.position).setY(0); const falta = dir.length();
          if (falta < 0.12) rota.shift();
          else { const v = correndo ? 3.4 + Math.min(4, Math.max(0, rota.length - caminhos.folga) * 0.8) : 1.5, q = curto(Math.atan2(dir.x, dir.z) - raiz.rotation.y); raiz.rotation.y += limitar(q, -9 * dt, 9 * dt); if (Math.abs(q) < 1.2) raiz.position.addScaledVector(dir.normalize(), Math.min(falta, v * dt)); andando = correndo ? 1 : 0.6; }
        }
        passo += dt * (correndo ? 17 : 10) * (andando ? 1 : 0);
        const girando = t < giraAte && !andando, dorme = !andando && !girando && t - ultimaAcao > 50;
        if (girando) { raiz.rotation.y += 9 * dt; passo += dt * 15; }
        sent = suave(sent, andando || girando || dorme ? 0 : 1, 7, dt); deit = suave(deit, dorme ? 1 : 0, 3, dt);
        // para onde olha
        if (t < olhaCam) olho.copy(cam.position); else if (vigia) olho.copy(vigia); else if (atento) olho.copy(foco); else olho.copy(cam.position);
        dir.subVectors(olho, raiz.position); let vira = curto(Math.atan2(dir.x, dir.z) - raiz.rotation.y);
        if (!andando && !girando && !dorme && Math.abs(vira) > 0.7) raiz.rotation.y += limitar(vira, -4 * dt, 4 * dt);
        const sobe = Math.atan2(dir.y - 0.8, Math.hypot(dir.x, dir.z));
        cabeca.rotation.y = suave(cabeca.rotation.y, dorme || andando ? 0 : limitar(vira, -1, 1) + (!atento && !vigia && Math.sin(t * 0.27) > 0.85 ? Math.sin(t * 2.2) * 0.8 : 0), 8, dt);
        const lat = latidos.find(l => t >= l && t < l + 0.2), forca = lat ? Math.sin((t - lat) / 0.2 * Math.PI) : 0;
        if (latidos.length && t >= latidos[0] + 0.2) latidos.shift();
        if (lat && lat !== balaoEm) { balaoEm = lat; if (this.comSom) Som.latido(t < giraAte ? 'feliz' : 'curto'); }
        const pende = !andando && !dorme ? Math.sin(t * 0.8) > 0.55 ? 0.3 : Math.sin(t * 0.8) < -0.8 ? -0.3 : 0 : 0;
        cabeca.rotation.z = suave(cabeca.rotation.z, pende, 6, dt); // inclina a cabeça, curioso
        cabeca.rotation.x = -tronco.rotation.x - (dorme || andando ? 0 : limitar(sobe, -0.4, 0.6)) - forca * 0.3 + deit * 0.25;
        boca.rotation.x = forca * 0.75 + (dorme ? 0 : 0.12 + Math.sin(t * 9) * 0.05);
        orelhas.forEach((o, j) => { o.rotation.z = (j ? 1 : -1) * (0.12 + Math.abs(Math.sin(passo)) * 0.35 * andando + forca * 0.5); });
        rabo.rotation.z = dorme ? 0 : Math.sin(t * (atento || t - pulo < 2 ? 17 : 8)) * 0.65;
        // corpo: em pé, sentado ou deitado
        const p = (t - pulo) / 0.75, salto = p >= 0 && p < 1 && !andando ? Math.abs(Math.sin(p * Math.PI * 2)) * 0.2 : 0;
        corpo.position.y = salto + Math.abs(Math.sin(passo)) * 0.05 * andando + forca * 0.03;
        tronco.position.y = 0.3 - sent * 0.13 - deit * 0.13; tronco.rotation.x = -0.62 * sent; tronco.scale.setScalar(1 + Math.sin(t * 2.2) * 0.012);
        patas.forEach((o, j) => {
          const f = j < 2, b = Math.sin(passo + (j === 0 || j === 3 ? 0 : Math.PI)) * 0.75 * (andando || (girando ? 0.6 : 0));
          o.rotation.x = b + (f ? -deit * 1.45 : -sent * 1.35 - deit * 1.35); o.position.set(o.x0 * (f ? 1 : 1 + sent * 0.45), 0.24 + (f ? sent * 0.1 : -sent * 0.15) - deit * 0.15, o.z0 + (f ? -sent * 0.03 : sent * 0.06)); o.scale.y = f ? 1 + sent * 0.42 : 1;
        });
        sombra.material.opacity = 0.35 - salto * 0.6;
        // balões
        const db = t - balaoEm; balao.visible = db >= 0 && db < 0.5; if (balao.visible) { balao.position.copy(raiz.position); balao.position.y += 1.45 + db * 0.3; const e = Math.min(1, db * 9); balao.scale.set(1.05 * e, 0.7 * e, 1); }
        const da = t - amorEm; amor.visible = da >= 0 && da < 1.3; if (amor.visible) { amor.position.copy(raiz.position); amor.position.y += 1.95 + da * 0.6; amor.scale.set(0.95, 0.63, 1); amor.material.opacity = Math.min(1, (1.3 - da) * 2); }
      },
    };
  };
})();
