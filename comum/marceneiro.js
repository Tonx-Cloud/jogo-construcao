// O avatar do jogador: um marceneiro velhinho que monta a casa com a mente e guia cada peça com a mão.
(function () {
  const T = THREE, { S, Obra } = Pecas;
  const BASE = { pele: '#ffcfae', cabelo: '#fbf4ee', cabelo2: '#d8cbd8', camisa: '#e0705c', camisa2: '#b34f55', macacao: '#5571b0', macacao2: '#3d5290', boina: '#8a5f4c', boina2: '#64423d', bota: '#5a3b3c', couro: '#b8774a', olho: '#3a2a45', bochecha: '#ff9d8c', oculos: '#6b5a78', metal: '#ffcf6b' };
  // quem você é no jogo. O vovô é o de sempre; os outros trocam cabelo, roupa, chapéu, bigode e óculos
  const QUEM = {
    vovo: { bigode: true, oculos: true, chapeu: 'boina' },
    rapaz: { chapeu: 'bone', forma: 'curto', cores: { cabelo: '#5a3a22', cabelo2: '#3d2716', camisa: '#2f9d8f', camisa2: '#22786d', boina: '#e08a2e', boina2: '#b86a1c' } },
    moca: { chapeu: 'faixa', forma: 'longo', cores: { cabelo: '#6b3a22', cabelo2: '#4a2716', camisa: '#f2b63f', camisa2: '#cf8f28', boina: '#d9536f', boina2: '#b03a55' } },
    vovoa: { oculos: true, forma: 'coque', cores: { camisa: '#9a6ab8', camisa2: '#75498f' } },
  };
  const escolhido = () => { try { const q = localStorage.getItem('jogo-construcao:personagem'); return QUEM[q] ? q : 'vovo'; } catch { return 'vovo'; } };
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v)), curto = a => Math.atan2(Math.sin(a), Math.cos(a)), suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const BAIXO = new T.Vector3(0, -1, 0), CIMA = new T.Vector3(0, 1, 0);

  Pecas.marceneiro = function (cena, { est, material, cam, caminhos, montarPeca, parado, casa: predio }) {
    const matLuz = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const parte = (pai, pos, fn) => {
      const o = new Obra({ ...est, contorno: null }); fn(o); const g = new T.Group(); g.position.set(...pos);
      const m = o.geos(); if (m.corpo) g.add(new T.Mesh(m.corpo, material)); if (m.luz) g.add(new T.Mesh(m.luz, matLuz)); pai.add(g); return g;
    };
    const raiz = new T.Group(), corpo = new T.Group(); raiz.add(corpo); raiz.scale.setScalar(1.32); cena.add(raiz);
    const eu = QUEM[escolhido()], C = { ...BASE, ...eu.cores };
    const tronco = parte(corpo, [0, 0.34, 0], o => {
      o.torno([[0, 0], [0.24, 0.02], [0.29, 0.16], [0.26, 0.34], [0.17, 0.5], [0, 0.54]], C.camisa, { base: C.camisa2, lados: 24 });
      o.torno([[0, -0.02], [0.25, 0], [0.305, 0.15], [0.29, 0.24], [0, 0.24]], C.macacao, { base: C.macacao2, lados: 24 });
      o.bloco(0.3, 0.24, 0.08, C.macacao, { y: 0.31, z: 0.235, rx: -0.2, r: 0.04 }).bloco(0.15, 0.09, 0.04, C.macacao2, { y: 0.29, z: 0.285, rx: -0.2, r: 0.02 });
      for (const s of [-1, 1]) o.bloco(0.05, 0.3, 0.05, C.macacao2, { x: s * 0.13, y: 0.42, z: 0.15, rx: -0.75, r: 0.02 }).bola(0.024, C.metal, { x: s * 0.12, y: 0.4, z: 0.25, lados: 8 });
      o.por(new T.TorusGeometry(0.295, 0.03, 8, 26), C.couro, { y: 0.13, rx: Math.PI / 2 }).bloco(0.13, 0.14, 0.07, C.couro, { x: 0.25, y: 0.08, z: 0.17, ry: 0.95, r: 0.03 }).cil(0.018, 0.018, 0.2, C.boina, { x: 0.27, y: 0.18, z: 0.19, lados: 8 }).bloco(0.12, 0.05, 0.05, C.oculos, { x: 0.27, y: 0.28, z: 0.19, ry: 0.4, r: 0.015 });
    });
    const cabeca = parte(tronco, [0, 0.74, 0.01], o => {
      o.bola(0.29, C.pele, { sy: 0.96, lados: 26 }).bola(0.065, '#ffb59a', { y: -0.02, z: 0.29, lados: 14 });
      for (const s of [-1, 1]) {
        o.bola(0.036, C.olho, { x: s * 0.108, y: 0.05, z: 0.262, sy: 1.3, lados: 10 }).bola(0.012, '#ffffff', { x: s * 0.108 + 0.012, y: 0.072, z: 0.292, lados: 6 });
        if (eu.oculos) o.por(new T.TorusGeometry(0.078, 0.012, 8, 20), C.oculos, { x: s * 0.108, y: 0.045, z: 0.285, ry: s * 0.25 });
        o.bola(0.05, C.bochecha, { x: s * 0.2, y: -0.06, z: 0.2, sy: 0.6, lados: 8 }).bola(0.05, C.cabelo, { x: s * 0.11, y: 0.15, z: 0.25, sy: eu.bigode ? 0.42 : 0.26, sx: 1.2, lados: 10 });
        if (eu.bigode) o.bola(0.095, C.cabelo, { x: s * 0.075, y: -0.1, z: 0.265, sx: 1.25, sy: 0.55, sz: 0.6, rz: s * -0.28, base: C.cabelo2, lados: 14 }).bola(0.055, C.cabelo, { x: s * 0.18, y: -0.125, z: 0.225, sy: 0.55, lados: 10 });
        o.bola(0.07, C.pele, { x: s * 0.285, y: 0, z: 0, sx: 0.6, lados: 10 }).bola(0.11, C.cabelo, { x: s * 0.235, y: 0.02, z: -0.1, base: C.cabelo2, lados: 12 });
        if (eu.forma === 'longo') o.bola(0.085, C.cabelo, { x: s * 0.265, y: -0.14, z: -0.02, sy: 1.9, base: C.cabelo2, lados: 12 }).bola(0.026, C.olho, { x: s * 0.152, y: 0.09, z: 0.265, sx: 1.6, sy: 0.4, lados: 6 }); // mechas e cílios
      }
      if (eu.oculos) o.bloco(0.05, 0.015, 0.015, C.oculos, { y: 0.055, z: 0.295, r: 0.005 });
      if (!eu.bigode) o.por(new T.TorusGeometry(0.06, 0.013, 6, 14, Math.PI), '#b8434c', { y: -0.09, z: 0.27, rz: Math.PI }); // o sorriso
      o.bola(0.13, C.cabelo, { y: -0.03, z: -0.2, sx: 1.5, base: C.cabelo2, lados: 14 });
      if (eu.forma) o.bola(0.28, C.cabelo, { y: 0.09, z: -0.055, sy: 0.88, base: C.cabelo2, lados: 20 });
      if (eu.forma === 'longo') o.bola(0.2, C.cabelo, { y: -0.17, z: -0.17, sx: 1.4, sy: 1.45, base: C.cabelo2, lados: 16 });
      if (eu.forma === 'coque') o.bola(0.15, C.cabelo, { y: 0.31, z: -0.13, base: C.cabelo2, lados: 14 });
      if (eu.chapeu === 'boina') o.torno([[0, 0.17], [0.16, 0.16], [0.31, 0.08], [0.33, 0.02], [0.27, -0.02], [0, 0]], C.boina, { y: 0.16, rx: 0.02, base: C.boina2, lados: 24 }).bola(0.17, C.boina2, { y: 0.17, z: 0.24, sy: 0.22, lados: 14 }).bola(0.035, C.boina2, { y: 0.335, lados: 8 });
      if (eu.chapeu === 'bone') o.bola(0.295, C.boina, { y: 0.15, z: -0.02, sy: 0.6, base: C.boina2, lados: 22 }).bloco(0.3, 0.035, 0.2, C.boina2, { y: 0.19, z: 0.31, rx: 0.12, r: 0.015 }).bola(0.035, C.boina2, { y: 0.33, lados: 8 });
      if (eu.chapeu === 'faixa') o.por(new T.TorusGeometry(0.262, 0.038, 8, 28), C.boina, { y: 0.17, z: -0.03, rx: Math.PI / 2 - 0.42 });
      o.cil(0.018, 0.018, 0.24, '#ffc94f', { x: 0.29, y: 0.1, z: 0.04, rx: 1.35, lados: 6 }).cil(0.004, 0.018, 0.05, '#fff0dc', { x: 0.29, y: 0.131, z: 0.182, rx: 1.35, lados: 6 });
    });
    const pernas = [-1, 1].map(s => parte(corpo, [s * 0.12, 0.38, 0], o => o.cil(0.1, 0.09, 0.26, C.macacao, { y: -0.13, base: C.macacao2, lados: 12 }).bola(0.12, C.bota, { y: -0.31, z: 0.045, sy: 0.62, sz: 1.3, lados: 14 })));
    // braço estendido no -y; a palma empurra nessa direção e os dedos apontam para cima
    const bracos = [-1, 1].map(s => {
      const b = parte(tronco, [s * 0.215, 0.42, 0.02], o => o.bola(0.09, C.camisa, { lados: 12 }).cil(0.085, 0.07, 0.24, C.camisa, { y: -0.12, base: C.camisa2, lados: 12 }).cil(0.072, 0.072, 0.045, C.camisa2, { y: -0.24, lados: 12 }).cil(0.05, 0.045, 0.1, C.pele, { y: -0.29, lados: 10 }));
      b.userData.mao = parte(b, [0, -0.36, 0], o => { o.bola(0.082, C.pele, { sy: 0.55, lados: 12 }); for (let j = 0; j < 4; j++) o.bola(0.032, C.pele, { x: -0.054 + j * 0.036, z: 0.085 - Math.abs(j - 1.5) * 0.008, sz: 1.7, lados: 8 }); o.bola(0.032, C.pele, { x: -s * 0.085, z: 0.02, sx: 1.5, lados: 8 }); }); b.scale.setScalar(1.18); b.userData.mao.scale.setScalar(1.45);
      return b;
    });
    const aro = parte(bracos[1].userData.mao, [0, -0.09, 0], o => { o.por(new T.TorusGeometry(0.17, 0.011, 6, 26), '#ffe3a0', { rx: Math.PI / 2, luz: true }); for (let j = 0; j < 3; j++) o.bola(0.03, '#ffd36b', { x: Math.cos(j * 2.094) * 0.17, z: Math.sin(j * 2.094) * 0.17, luz: true, lados: 8 }); });
    const sombra = new T.Mesh(new T.CircleGeometry(0.4, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#241c48', transparent: true, opacity: 0.35, depthWrite: false })); sombra.position.y = 0.02; raiz.add(sombra);

    // fio de luz da mão até a peça
    const N = 20, fioG = new T.BufferGeometry(); fioG.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
    const tela = document.createElement('canvas'); tela.width = tela.height = 48; { const x = tela.getContext('2d', { willReadFrequently: true }), g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, '#fffbe8'); g.addColorStop(0.3, '#ffdf8a'); g.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 48, 48); }
    const texLuz = new T.CanvasTexture(tela); texLuz.colorSpace = T.SRGBColorSpace;
    const fio = new T.Points(fioG, new T.PointsMaterial({ map: texLuz, size: 0.46, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); fio.frustumCulled = false; fio.renderOrder = 6; cena.add(fio);

    // a peça de verdade, flutuando
    const peca = new T.Group(), inclina = new T.Group(); peca.add(inclina); peca.visible = false; cena.add(peca);
    let pensaEm = 0, ocioso = 0, vestida = '', cresce = 0, gira = 0, giraAlvo = 0, vel = new T.Vector3();

    let agora = 0, rota = [], proximaIda = 0, passo = 0, forca = 0, empurra = -9, puxa = -9, acenaAte = 2.6, festaAte = -9, pisca = 0, pulso = 0, proximaGraca = 9, foco = null, focoAte = 0;
    { const [x, z] = (est.inicio || [])[0] || [1, 9]; raiz.position.set(x, 0, z); } raiz.rotation.y = 2.8;
    const v = new T.Vector3(), d = new T.Vector3(), q = new T.Quaternion(), mao = new T.Vector3(), meio = new T.Vector3(), olho = new T.Vector3(), antes = new T.Vector3(), tela3 = new T.Vector3(), centro = new T.Vector3();

    // quanto o lugar foge da parte visível da tela (0 = bem à vista; os botões cobrem a faixa de baixo)
    const foraDaTela = (x, z) => { tela3.set(x, 0.9, z).project(cam); return Math.max(0, Math.abs(tela3.x) - 0.8) + Math.max(0, -0.55 - tela3.y) + Math.max(0, tela3.y - 0.8) + (tela3.z > 1 ? 5 : 0); };
    let segue = null; // { x, z } do meio da obra: a câmera anda atrás dele, então quem escolhe o lado de onde se vê é ele
    function ir(alvo) { // perto da peça, de lado para a câmera, sem tapar a vista
      const { out, veio } = caminhos.alcance(raiz.position); let melhor = null, nota = 1e9;
      const vx = cam.position.x - alvo.x, vz = cam.position.z - alvo.z, vm = Math.hypot(vx, vz) || 1;
      for (const [i, k, passos] of out) {
        const x = (i + 0.5) * S, z = (k + 0.5) * S, dx = x - alvo.x, dz = z - alvo.z, dist = Math.hypot(dx, dz) || 0.01, frente = (dx * vx + dz * vz) / dist / vm;
        const n = segue ? Math.abs(dist - 3.8) * 1.2 + passos * 0.16 - ((dx * (alvo.x - segue.x) + dz * (alvo.z - segue.z)) / dist / Math.max(2, Math.hypot(alvo.x - segue.x, alvo.z - segue.z))) * 2.4
          : Math.abs(dist - 3.6) * 1.2 + passos * 0.1 + Math.abs(frente - 0.12) * 2.2 + Math.min(3, foraDaTela(x, z)) * 9;
        if (n < nota) { nota = n; melhor = [i, k]; }
      }
      if (!melhor) return;
      rota = caminhos.rota(veio, melhor); proximaIda = agora + 1.6;
    }
    function apontar(b, alvo, peso, k, dt, lado) { // peso 0 = braço solto ao lado do corpo
      b.getWorldPosition(v); d.subVectors(alvo, v).normalize().applyAxisAngle(CIMA, -raiz.rotation.y); d.y = limitar(d.y, -0.55, 0.92); d.z = Math.max(d.z, 0.05);
      d.lerp(meio.set(lado * 0.34, -0.94, 0.06), 1 - peso).normalize(); q.setFromUnitVectors(BAIXO, d); b.quaternion.slerp(q, 1 - Math.exp(-k * dt));
    }

    // marca no chão: onde a pessoa tocou para ele ir
    const destino = new T.Mesh(new T.RingGeometry(0.22, 0.33, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0.9, depthWrite: false })); destino.visible = false; cena.add(destino);

    // passeio: a pessoa tocou e ele vai, inclusive por dentro. `aqui_` é a casa de dentro onde ele está (null = no chão de fora)
    let passeando = false, aqui_ = null, chaoY = null, pressa = 0, gesto = null, vezGesto = 0;
    const abertas = new Set();
    const fecha = p => { if (abertas.delete(p)) predio.fecha(p); };
    function seguirPontos(pontos) {
      for (const p of [...abertas]) fecha(p);
      rota = pontos.map(q => Object.assign(new T.Vector3(q.x, q.y, q.z), { alto: q.y, no: q.no, porta: q.porta, fecha: q.fecha }));
    }
    function chegou(q) {
      if (q.no) aqui_ = q.no.l < 0 ? null : q.no;
      if (q.porta && predio.abre(...q.porta)) abertas.add(q.porta[0]);
      if (q.fecha) fecha(q.fecha);
    }
    // tocar num móvel: ele vai até lá e usa. [jeito, o que escreve no balão, som, segundos]
    const JEITOS = { admirar: ['Que vista…', 'hum', Infinity], deitar: ['Z z z', 'ronco', Infinity], sentar: ['Ahh…', 'hum', Infinity], pegar: ['Nham!', 'hum', 3.5], cozinhar: ['Hummm…', 'hum', 7], comer: ['Nham!', 'hum', 5], banho: ['\u266a \u266a', 'hum', Infinity], ler: ['Hum…', 'hum', 6], tocar: ['\u266a\u266b', 'fase', 6], aquecer: ['Ahh…', 'hum', 6], lavar: ['\u266a', 'hum', 5] };
    let uso = null;
    const balao = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), tex = new T.CanvasTexture(c), s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); s.visible = false; s.renderOrder = 9; cena.add(s);
      s.userData.diz = txt => { x.clearRect(0, 0, 256, 128); x.fillStyle = '#fff0dc'; x.beginPath(); x.roundRect(8, 12, 240, 96, 46); x.fill(); x.fillStyle = '#2a2350'; x.font = 'bold 44px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 62); tex.needsUpdate = true; }; return s; })();
    function larga() { if (!uso) return; if (uso.ativo) { raiz.position.copy(uso.volta); corpo.rotation.set(0, 0, 0); corpo.position.set(0, 0, 0); pernas.forEach(o => { o.rotation.x = 0; }); bracos.forEach(o => o.rotation.set(0, 0, 0)); sombra.visible = true; } balao.visible = false; uso = null; }
    function usando(t) {
      const { jeito, obj } = uso; if (!obj.parent) return larga();
      if (!uso.ativo) {
        obj.updateMatrixWorld(true); const c = new T.Box3().setFromObject(obj).getCenter(new T.Vector3()), q = obj.getWorldQuaternion(new T.Quaternion()), f = new T.Vector3(0, 0, 1).applyQuaternion(q).setY(0).normalize();
        Object.assign(uso, { ativo: true, t0: t, prox: t, falou: t, vez: 0, volta: raiz.position.clone(), c, f, chao: obj.getWorldPosition(new T.Vector3()).y, yaw: Math.atan2(f.x, f.z), som: -1, falas: -1 });
      }
      const [fala, ruido, dura] = JEITOS[jeito], u = t - uso.t0, { c, f, chao, yaw } = uso; if (u > dura) return larga();
      const bate = Math.sin(t * 9), [e, d] = bracos, vira = uso.meio && f.x * (c.x - uso.meio.x) + f.z * (c.z - uso.meio.z) < 0 ? Math.PI : 0; // no banco, de costas para a casa
      cabeca.rotation.z = 0; corpo.rotation.set(0, 0, 0); corpo.position.set(0, 0, 0); pernas.forEach(o => { o.rotation.x = 0; }); e.rotation.set(0, 0, 0); d.rotation.set(0, 0, 0);
      if (jeito === 'deitar') { // deitado de costas em cima, respirando
        raiz.position.set(c.x + f.x * 0.75, chao + 0.62, c.z + f.z * 0.75); raiz.rotation.y = yaw; corpo.rotation.x = -Math.PI / 2; corpo.position.y = Math.sin(t * 1.8) * 0.02; cabeca.rotation.set(0, 0, 0); sombra.visible = false;
      } else if (jeito === 'sentar' || jeito === 'banho') {
        const banho = jeito === 'banho'; raiz.position.set(c.x, chao + (banho ? -0.05 : 0.08), c.z); raiz.rotation.y = yaw; pernas.forEach(o => { o.rotation.x = -1.45; }); sombra.visible = false;
        if (banho) { e.rotation.x = -1 + bate * 0.4; d.rotation.x = -1 - bate * 0.4; } else cabeca.rotation.set(0, Math.sin(u * 0.5) * 0.45, Math.sin(u * 0.31) * 0.1);
      } else if (jeito === 'admirar') { // sentado olhando a paisagem, a cabeça passeando devagar
        raiz.position.set(c.x, chao + 0.08, c.z); raiz.rotation.y = yaw + vira; pernas.forEach(o => { o.rotation.x = -1.45; }); sombra.visible = false; e.rotation.x = d.rotation.x = -0.45; cabeca.rotation.set(-0.08, Math.sin(u * 0.55) * 0.75, Math.sin(u * 0.33) * 0.12);
      } else { // de pé, de frente para o móvel
        raiz.position.set(c.x + f.x * 0.8, chao, c.z + f.z * 0.8); raiz.rotation.y = yaw + Math.PI;
        if (jeito === 'cozinhar') { d.rotation.set(-1.25 + Math.sin(t * 8) * 0.18, 0, Math.cos(t * 8) * 0.28); e.rotation.x = -0.9; corpo.position.y = Math.abs(Math.sin(t * 4)) * 0.03; }
        else if (jeito === 'tocar') { e.rotation.x = -1.2 + bate * 0.25; d.rotation.x = -1.2 - bate * 0.25; corpo.rotation.z = Math.sin(t * 3) * 0.06; }
        else if (jeito === 'lavar') { e.rotation.x = -1.1 + bate * 0.2; d.rotation.x = -1.1 - bate * 0.2; }
        else if (jeito === 'aquecer') { e.rotation.x = d.rotation.x = -1.35; e.rotation.z = Math.sin(t * 6) * 0.12; d.rotation.z = -e.rotation.z; }
        else { e.rotation.x = d.rotation.x = -1.15; cabeca.rotation.x = 0.25; }
      }
      // quem fica muito tempo fala cada vez menos, e mais baixo
      const fica = dura === Infinity, calmo = fica && u > 12;
      if (t >= uso.prox) { uso.prox = t + (!fica ? 2.2 : jeito === 'deitar' ? (calmo ? 6 : 2.6) : (calmo ? 18 : 8)); uso.falou = t; uso.vez++; Som.efeito(ruido, { volume: calmo ? 0.2 : 0.5 }); balao.userData.diz(jeito === 'deitar' ? 'Z '.repeat(1 + uso.vez % 3).trim() : fala); }
      const v = (t - uso.falou) / 2.2; balao.visible = v < 0.85; balao.position.copy(raiz.position); balao.position.y += (jeito === 'deitar' ? 1.1 : 2.6) + v * 0.35; const g = 0.8 + Math.min(0.25, v); balao.scale.set(g * 1.3, g * 0.65, 1);
    }

    function paraFora() { rota = []; aqui_ = null; raiz.position.y = chaoY ?? raiz.position.y; }

    return {
      grupo: raiz,
      // de onde sai o próximo passeio
      casaAtual: () => aqui_ || { i: Math.floor(raiz.position.x / S), k: Math.floor(raiz.position.z / S), l: -1 },
      usar(jeito, obj, meio) { larga(); uso = { jeito, obj, meio, ativo: false }; }, // meio = centro da casa, para sentar virado para fora
      usandoAgora: () => (uso && uso.ativo ? uso.jeito : null),
      andar(pontos) {
        larga();
        if (chaoY === null) chaoY = raiz.position.y;
        seguirPontos(pontos); passeando = true; focoAte = 0; acenaAte = 0;
        const f = rota.at(-1); destino.position.set(f.x, f.y + 0.05, f.z); destino.visible = true;
      },
      onde: () => raiz.position,
      celula: () => caminhos.celula(raiz.position),
      estado: () => ({ pos: raiz.position.toArray().map(n => +n.toFixed(2)), rota: rota.length, forca: +forca.toFixed(2), flutua: peca.visible, altura: +peca.position.y.toFixed(2), giro: +gira.toFixed(2), pulso: +pulso.toFixed(2) }),
      // entrega a pose da peça no ar para ela voar daqui até o lugar
      soltar() { focoAte = agora + 2.5; const r = peca.visible && cresce > 0.3 ? { pos: peca.position.clone(), giro: gira } : null; empurra = agora; cresce = 0; return r; },
      tirou(p) { puxa = agora; foco = p.clone(); focoAte = agora + 1.6; },
      festa() { Som.efeito('fase'); setTimeout(() => Som.voz('conclusao', { forcar: true }), 1500); festaAte = agora + 6; rota = []; },
      seguir(c) { segue = c; },
      acenar() { acenaAte = agora + 1.8; Som.voz('animado'); },
      // alvo: { chave, montar, lugar, giro, centro } da peça na mão, ou null; mira: peça marcada para tirar
      quadro(t, alvo, mira) {
        const dt = limitar(t - agora, 0, 0.1); agora = t;
        // ---------- a peça no ar ----------
        const mexe = peca.visible;
        if (alvo) {
          if (vestida !== alvo.chave) { vestida = alvo.chave; inclina.clear(); inclina.add(alvo.montar()); if (!mexe) cresce = 0; }
          giraAlvo = gira + curto(alvo.giro - gira);
          if (cresce === 0) { bracos[1].userData.mao.getWorldPosition(peca.position); gira = giraAlvo; vel.set(0, 0, 0); }
          peca.visible = true; antes.copy(peca.position); cresce = Math.min(1, cresce + dt * 3.4);
          v.copy(alvo.lugar); v.y += 0.55 + (parado ? 0 : Math.sin(t * 2.1) * 0.08);
          peca.position.lerp(v, parado ? 1 : 1 - Math.exp(-8 * dt)); gira = parado ? giraAlvo : suave(gira, giraAlvo, 6.5, dt);
          vel.lerp(d.subVectors(peca.position, antes).divideScalar(dt || 1), 1 - Math.exp(-9 * dt));
          peca.rotation.y = gira; inclina.rotation.set(0, 0, 0); d.copy(vel).applyAxisAngle(CIMA, -gira); if (!parado) inclina.rotation.set(limitar(d.z * 0.035, -0.28, 0.28), 0, limitar(-d.x * 0.035, -0.28, 0.28));
          peca.scale.setScalar(0.12 + 0.88 * (1 - Math.pow(1 - cresce, 3)));
          centro.copy(peca.position).add(d.subVectors(alvo.centro, alvo.lugar));
        } else { cresce = 0; if (mexe) { peca.visible = false; vestida = ''; } }

        Som.flutuar(alvo ? vel.length() : null);
        if (alvo || mira || !ocioso) ocioso = t; if (!alvo) pensaEm = t + 9; else if (t > pensaEm) { pensaEm = t + 16 + Math.random() * 14; Som.voz('pensando'); }
        const ativo = alvo || mira, olhaPeca = ativo || (foco && t < focoAte);
        if (alvo) foco = centro; else if (mira) foco = mira;
        // ---------- andar ----------
        if (aqui_ && !predio.existe(aqui_)) paraFora(); // tiraram o piso debaixo dele
        if (passeando && (ativo || t <= festaAte)) { // hora de trabalhar: se está lá dentro, sai primeiro
          passeando = false; destino.visible = false;
          if (aqui_) { const s = predio.sair(aqui_); if (s) seguirPontos(s.pontos); else paraFora(); } else rota = [];
        }
        const aqui = caminhos.livre(...caminhos.celula(raiz.position));
        if (!parado && t > festaAte) {
          const longe = foco && olhaPeca ? Math.hypot(foco.x - raiz.position.x, foco.z - raiz.position.z) : 3.6;
          if (aqui_) { /* dentro de casa só anda pelo trajeto */ }
          else if (!aqui && !rota.length && !passeando) ir(foco || raiz.position);
          else if (olhaPeca && t > proximaIda && (longe < 2 || longe > 5.4 || (!rota.length && !segue && foraDaTela(raiz.position.x, raiz.position.z) > 0.12)) && !(rota.length && longe > 5.4 && t < proximaIda + 1.2)) ir(foco);
        }
        if (destino.visible) { if (!rota.length || ativo) destino.visible = false; else destino.scale.setScalar(1 + Math.sin(t * 7) * 0.12); }
        let andando = 0;
        if (rota.length) {
          const ponto = rota[0], sobeY = ponto.alto === undefined ? 0 : ponto.alto - raiz.position.y;
          d.subVectors(ponto, raiz.position).setY(0); const falta = d.length();
          if (falta < 0.1 && Math.abs(sobeY) < 0.05) { rota.shift(); chegou(ponto); }
          else if (falta < 0.1) raiz.position.y += limitar(sobeY, -2.4 * dt, 2.4 * dt); // escada de alçapão: sobe no lugar
          else { const vira = curto(Math.atan2(d.x, d.z) - raiz.rotation.y); if (!olhaPeca) raiz.rotation.y += limitar(vira, -9 * dt, 9 * dt); if (olhaPeca || Math.abs(vira) < 1.1) { let resta = falta; for (let j = 1; j < rota.length; j++) resta += Math.hypot(rota[j].x - rota[j - 1].x, rota[j].z - rota[j - 1].z);
              pressa = Math.min(11, Math.max(segue ? 5.2 : 3.4, 3.4 + resta * 0.6)); if (Math.abs(sobeY) > 0.3) pressa = Math.min(pressa, 5); // quanto mais longe, mais depressa; na escada, sem disparar
              const passada = Math.min(falta, pressa * dt); raiz.position.addScaledVector(d.normalize(), passada); raiz.position.y += sobeY * passada / falta; } andando = 1; }
        }
        { const p = Math.floor(passo / Math.PI); passo += dt * (segue ? 15 : 11 * Math.min(1.5, Math.max(1, pressa / 4))) * andando; if (Math.floor(passo / Math.PI) !== p) Som.efeito('passo', { volume: 0.2 }); }
        // ---------- olhar ----------
        const festa = t < festaAte, acena = t < acenaAte && !ativo;
        if (festa || acena) olho.copy(cam.position); else if (olhaPeca && foco) olho.copy(foco); else if (andando) olho.set(caminhos.meio[0], 1.4, caminhos.meio[1]); else olho.copy(cam.position); // parado, conversa com quem está jogando
        d.subVectors(olho, raiz.position); const vira = curto(Math.atan2(d.x, d.z) - raiz.rotation.y), sobe = Math.atan2(d.y - 1.3, Math.hypot(d.x, d.z));
        if (olhaPeca || (!andando && Math.abs(vira) > 0.3)) raiz.rotation.y += limitar(vira, -5.5 * dt, 5.5 * dt); // nunca dá as costas para a peça, nem andando
        cabeca.rotation.y = suave(cabeca.rotation.y, limitar(vira, -1, 1), 8, dt); cabeca.rotation.x = suave(cabeca.rotation.x, limitar(-sobe, -0.6, 0.4), 8, dt);
        // parado, um gesto de cada vez: tchau, cabeça de um lado para o outro, mão no queixo, olhada em volta
        if (!ativo && !festa && !andando && !olhaPeca && t > proximaGraca) {
          const tipo = ['tchau', 'cabeca', 'queixo', 'volta'][vezGesto++ % 4]; gesto = { tipo, t0: t, dura: tipo === 'tchau' ? 1.8 : 3.2 }; proximaGraca = t + gesto.dura + 2.5 + Math.random() * 2;
          if (tipo === 'tchau') { acenaAte = t + 1.8; if (Math.random() < 0.4) Som.voz(t - ocioso > 90 ? 'sono' : 'carinho'); }
        }
        if (gesto && (ativo || andando || festa || t - gesto.t0 > gesto.dura)) gesto = null;
        // ---------- mãos ----------
        forca = suave(forca, ativo ? 1 : 0, 7, dt);
        const e = (t - empurra) / 0.45, emp = e >= 0 && e < 1 ? Math.sin(e * Math.PI) : 0, u = (t - puxa) / 0.5, pux = u >= 0 && u < 1 ? Math.sin(u * Math.PI) : 0;
        raiz.updateMatrixWorld(true);
        const [esq, dir] = bracos, mira2 = foco || olho;
        if (festa || acena) {
          v.copy(raiz.position); v.y += 9; apontar(dir, meio.copy(v).setX(v.x + Math.sin(t * 9) * 3), 1, 9, dt, 1); apontar(esq, meio.copy(v).setX(v.x - Math.sin(t * 9) * 3), festa ? 1 : 0, 9, dt, -1);
        } else {
          const p = Math.max(forca, t < focoAte ? 0.9 : 0); olho.copy(mira2); olho.y -= emp * 2.2 - pux * 2.5;
          apontar(dir, olho, p, 12, dt, 1); apontar(esq, olho, p * 0.5, 9, dt, -1);
          if (andando) esq.rotateX(Math.sin(passo) * 0.12);
        }
        { const g = gesto, u = g ? (t - g.t0) / g.dura : 0, peso = g ? Math.min(1, Math.sin(Math.PI * u) * 2.2) : 0;
          cabeca.rotation.z = g?.tipo === 'cabeca' ? Math.sin(u * Math.PI * 4) * 0.3 * peso : g?.tipo === 'queixo' ? 0.16 * peso : 0;
          if (g?.tipo === 'volta') cabeca.rotation.y += Math.sin(u * Math.PI * 2) * 0.95 * peso;
          if (g?.tipo === 'queixo') { dir.rotation.x += (-1.95 - dir.rotation.x) * peso; dir.rotation.z += (-0.5 - dir.rotation.z) * peso; dir.rotation.y *= 1 - peso; } }
        // a mão gira primeiro e a peça vem atrás
        pulso = suave(pulso, alvo ? limitar(curto(giraAlvo - gira) * 1.15, -1.7, 1.7) : 0, 16, dt);
        dir.userData.mao.rotation.y = pulso; esq.userData.mao.rotation.y = pulso * 0.6;
        aro.visible = forca > 0.05; aro.scale.setScalar(0.4 + forca * 0.75 + emp * 0.7); aro.rotation.y = t * 2.4 + pulso * 2;
        // ---------- corpo ----------
        const salto = festa ? Math.abs(Math.sin(t * 7)) * 0.16 : 0;
        corpo.position.y = salto + Math.abs(Math.sin(passo)) * 0.045 * andando;
        tronco.rotation.x = suave(tronco.rotation.x, (andando ? 0.1 : 0) - forca * 0.06 + emp * 0.22 - pux * 0.18, 12, dt); tronco.rotation.z = Math.sin(passo) * 0.05 * andando; tronco.scale.setScalar(1 + Math.sin(t * 1.9) * 0.01);
        pernas.forEach((o, j) => { o.rotation.x = Math.sin(passo + j * Math.PI) * 0.7 * andando; });
        sombra.material.opacity = 0.35 - salto * 0.8;
        if (uso) { if (alvo || mira || t <= festaAte) larga(); else if (uso.ativo || !rota.length) usando(t); }
        // ---------- fio de luz ----------
        fio.material.opacity = forca * 0.95; fio.visible = forca > 0.03 && !!foco;
        if (fio.visible) {
          dir.userData.mao.getWorldPosition(mao); const a = fioG.attributes.position, alto = mao.distanceTo(foco) * 0.16;
          meio.addVectors(mao, foco).multiplyScalar(0.5); meio.y += alto;
          for (let j = 0; j < N; j++) { const x = ((j / N) + (parado ? 0 : t * 0.55)) % 1, y = 1 - x, r = Math.sin(x * Math.PI) * 0.13; a.setXYZ(j, y * y * mao.x + 2 * x * y * meio.x + x * x * foco.x + Math.sin(x * 14 + t * 4) * r, y * y * mao.y + 2 * x * y * meio.y + x * x * foco.y + Math.cos(x * 14 + t * 4) * r, y * y * mao.z + 2 * x * y * meio.z + x * x * foco.z); }
          a.needsUpdate = true;
        }
      },
    };
  };
})();
