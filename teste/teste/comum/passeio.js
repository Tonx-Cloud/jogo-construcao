// Passeio de câmera por uma construção pronta: volta por fora, caminhada pelos cômodos (caminhada.js), vista de cima andar por andar e volta final.
// O jogo e a live usam este arquivo. Passeio.ver(J, opções) devolve uma promessa que termina quando tudo voltou ao estado de antes.
// Opções: nome, painel (false = sem botões, para a live), ritmo() = multiplicador do relógio, aoMudar(nome da cena), gravar (true = devolve { blob, tipo }),
// obra ({ pecas, frase }: no lugar do passeio, a construção sendo erguida nessa ordem), salvar() = põe o botão Salvar no painel.
// Enquadramentos e grade de cubinhos adaptados da direção de câmera da live.
(function () {
  const T = THREE, G = Math.PI / 180, S = 2, H = 2.2, CHAO = 0.4;
  const curto = a => Math.atan2(Math.sin(a), Math.cos(a)), entre = (v, a, b) => Math.max(a, Math.min(b, v)), mistura = (a, b, k) => a + (b - a) * k;
  const rampa = (u, r = 0.18) => { const v = 1 / (1 - r); return u < r ? v * u * u / (2 * r) : u > 1 - r ? 1 - v * (1 - u) * (1 - u) / (2 * r) : v * (u - r / 2); }; // arranca e freia, com giro constante no meio
  const respira = () => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); });
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const areaDe = J => J.area || { i0: -2, i1: 5, k0: -2, k1: 5 }, meioDe = a => [(a.i0 + a.i1 + 1) * S / 2, (a.k0 + a.k1 + 1) * S / 2], tamanhoDe = a => Math.max(1, Math.hypot(a.i1 - a.i0 + 1, a.k1 - a.k0 + 1) / Math.hypot(8, 8)); // o terreno cresce em alguns mapas
  let atual = null;

  // ---------- lente conforme o formato da tela: em pé o ângulo de cima a baixo cresce para a casa caber de lado ----------
  function lentes(asp) {
    const fora = asp >= 1.3 ? 36 : asp >= 1 ? 42 : 50, meiaV = Math.atan(Math.tan(24 * G) / asp) / G, dentro = asp >= 1.3 ? 60 : entre(meiaV * 2, 60, 78);
    const h = f => Math.atan(Math.tan(f * G / 2) * asp);
    return { asp, fora, dentro, meiaFora: h(fora), meiaDentro: h(dentro), giro: asp >= 1.3 ? 7 * G : 15 * G };
  }

  // ---------- grade da obra: em cada cubinho de 25 cm, qual peça está ali ----------
  function mapear(J) {
    const A = areaDe(J), C = 0.25, X0 = A.i0 * S - 6, Z0 = A.k0 * S - 6, Y0 = -1, N = ((A.i1 - A.i0 + 1) * S + 12) / C, NZ = ((A.k1 - A.k0 + 1) * S + 12) / C, NY = 72, grade = new Uint16Array(N * NZ * NY), pecas = [null], ids = new Map(), moldes = new Map();
    const cel = (x, y, z) => { const a = Math.floor((x - X0) / C), b = Math.floor((y - Y0) / C), d = Math.floor((z - Z0) / C); return a < 0 || b < 0 || d < 0 || a >= N || d >= NZ || b >= NY ? -1 : a + N * (d + N * b); };
    function molde(geo) { // pontos da superfície da peça, uma vez por formato
      if (moldes.has(geo.uuid)) return moldes.get(geo.uuid);
      const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, viu = new Set(), out = [], v = [0, 1, 2].map(() => new T.Vector3());
      const poe = (x, y, z) => { const k = (Math.round(x * 5) + 512) * 1048576 + (Math.round(y * 5) + 512) * 1024 + Math.round(z * 5) + 512; if (!viu.has(k)) { viu.add(k); out.push([x, y, z]); } };
      for (let i = 0; i < n; i += 3) {
        v.forEach((q, j) => q.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j)); const [a, b, d] = v, m = Math.min(24, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(d), d.distanceTo(a)) / 0.2));
        for (let s = 0; s <= m; s++) for (let t = 0; t <= m - s; t++) { const x = s / m, y = t / m, z = 1 - x - y; poe(a.x * x + b.x * y + d.x * z, a.y * x + b.y * y + d.y * z, a.z * x + b.z * y + d.z * z); }
      }
      moldes.set(geo.uuid, out); return out;
    }
    for (const p of J.mapa.values()) {
      const id = pecas.push(p) - 1, o = p.obj.position, s = Math.sin(p.obj.rotation.y), c = Math.cos(p.obj.rotation.y); ids.set(p, id);
      for (const m of p.obj.children) if (m.isMesh && !m.material.transparent) for (const [x, y, z] of molde(m.geometry)) { const k = cel(o.x + x * c + z * s, o.y + y, o.z - x * s + z * c); if (k >= 0) grade[k] = id; }
    }
    return {
      pecas, ids,
      cheio(p, r) { for (let x = -r; x <= r; x += r) for (let y = -r; y <= r; y += r) for (let z = -r; z <= r; z += r) { const k = cel(p[0] + x, p[1] + y, p[2] + z); if (k >= 0 && grade[k]) return true; } return false; },
      raio(a, b, folga, ignora, junta) { // 0 = caminho livre; senão a primeira peça no caminho (ou junta todas)
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, n = (L - folga) / 0.2 | 0, s = 0.2 / L; let [x, y, z] = a;
        for (let i = 0; i < n; i++) { x += dx * s; y += dy * s; z += dz * s; const k = cel(x, y, z), id = k < 0 ? 0 : grade[k]; if (id && id !== ignora) { if (!junta) return id; junta.add(id); } }
        return 0;
      },
    };
  }

  // ---------- paisagem: cada árvore vira um objeto à parte, para sumir inteira quando fica na frente ----------
  function separarArvores(J) {
    const g = J._.cena.children.find(o => o.isGroup && !o.userData.lado && o.children[0]?.isMesh && o.children[0].castShadow && o.children[0].geometry.attributes.position.count > 3000), arvores = [];
    if (!g) return { arvores, desfaz() {} };
    const base = g.children[0], geo = base.geometry, antes = geo.index, p = geo.attributes.position, n = antes ? antes.count : p.count, id = i => antes ? antes.getX(i) : i;
    const fixos = (J.est.fixos || Pecas.PAISAGEM.arvores).filter(f => f.length < 3 || f[2]), fica = [], grupos = fixos.map(() => []), solto = new Map(), criadas = [];
    const poe = (m, cx) => { const e = cx.getBoundingSphere(new T.Sphere()); arvores.push({ m, orig: m.material, visivel: m.visible, c: e.center, r: e.radius, lar: Math.max(cx.max.x - cx.min.x, cx.max.z - cx.min.z) / 2, h: cx.max.y, op: 1, some: false }); };
    for (const m of g.children.slice(1)) if (m.isMesh && m.castShadow) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); poe(m, m.geometry.boundingBox); } // já separadas por outra câmera
    for (let i = 0; i < n; i += 3) {
      const a = id(i), b = id(i + 1), d = id(i + 2), y = Math.max(p.getY(a), p.getY(b), p.getY(d)); if (y < 0.06) { fica.push(a, b, d); continue; }
      const x = (p.getX(a) + p.getX(b) + p.getX(d)) / 3, z = (p.getZ(a) + p.getZ(b) + p.getZ(d)) / 3; let m = -1, dm = 1;
      for (let j = 0; j < fixos.length; j++) { const f = fixos[j], e = Math.hypot(x - f[0], z - f[1]) / (f.length < 3 ? 1.1 : 2.9 * f[2]); if (e < dm) { dm = e; m = j; } }
      if (m >= 0) { grupos[m].push(a, b, d); continue; }
      const k = Math.round(x / 0.6) + ',' + Math.round(z / 0.6); if (!solto.has(k)) solto.set(k, []); solto.get(k).push(a, b, d);
    }
    while (solto.size) {
      const fila = [solto.keys().next().value], out = []; let alto = 0;
      while (fila.length) { const k = fila.pop(), v = solto.get(k); if (!v) continue; solto.delete(k); for (const q of v) { out.push(q); alto = Math.max(alto, p.getY(q)); } const [x, z] = k.split(',').map(Number); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (solto.has(`${x + a},${z + b}`)) fila.push(`${x + a},${z + b}`); }
      if (alto > 0.7) grupos.push(out); else for (const q of out) fica.push(q);
    }
    geo.setIndex(fica);
    for (const lst of grupos) {
      if (!lst.length) continue; const q = new T.BufferGeometry(); for (const k in geo.attributes) q.setAttribute(k, geo.attributes[k]); q.setIndex(lst);
      const cx = new T.Box3(), v = new T.Vector3(); for (const i of lst) cx.expandByPoint(v.fromBufferAttribute(p, i)); q.boundingBox = cx; q.boundingSphere = cx.getBoundingSphere(new T.Sphere());
      const m = new T.Mesh(q, base.material); m.castShadow = m.receiveShadow = true; g.add(m); criadas.push(m); poe(m, cx);
    }
    return {
      arvores,
      desfaz() {
        for (const a of arvores) { if (a.m.material !== a.orig) { a.m.material.dispose(); a.m.material = a.orig; } a.m.visible = a.visivel; }
        geo.setIndex(antes); for (const m of criadas) { g.remove(m); m.geometry.setIndex(null); m.geometry.attributes = {}; m.geometry.dispose(); } // os vértices são os da paisagem inteira: não podem ir embora junto
      },
    };
  }

  // quartos: pisos cobertos ligados entre si sem parede no meio, só os que têm móveis
  function quartos(J) {
    const A = areaDe(J), um = c => J.mapa.get(c), tem = c => um(c) || um(c + ',a') || um(c + ',b'), inteira = c => um(c) || (um(c + ',a') && um(c + ',b')), chao = (i, k, l) => { const q = tem(`c,${i},${k},${l}`); return q && q.t !== 'degrau'; }, teto = (i, k, l) => tem(`c,${i},${k},${l + 1}`) || tem(`t,${i},${k},${l + 1}`), viu = new Set(), out = [];
    for (let l = 0; l < 5; l++) for (let i = A.i0; i <= A.i1; i++) for (let k = A.k0; k <= A.k1; k++) {
      if (viu.has([i, k, l] + '') || !chao(i, k, l) || !teto(i, k, l)) continue; const fila = [[i, k]], cel = []; viu.add([i, k, l] + '');
      while (fila.length) { const [a, b] = fila.pop(); cel.push([a, b]); [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([x, z], r) => { const c = [a + x, b + z, l] + ''; if (viu.has(c) || !chao(a + x, b + z, l) || !teto(a + x, b + z, l) || inteira(J.chave({ t: 'parede', i: a, k: b, l, r }))) return; viu.add(c); fila.push([a + x, b + z]); }); }
      const moveis = cel.flatMap(([a, b]) => ['', ',a', ',b'].map(x => um(`m,${a},${b},${l}${x}`))).filter(Boolean); if (moveis.length) out.push({ l, cel, moveis });
    }
    // numa vila inteira entram só os oito mais mobiliados, senão o passeio não acaba
    return out.sort((a, b) => b.moveis.length - a.moveis.length).slice(0, 8).sort((a, b) => a.l - b.l || a.cel[0][0] - b.cel[0][0]);
  }

  // ---------- céu: no jogo ele é o fundo da página, então fusão e gravação precisam pintar o mesmo degradê ----------
  function pintarCeu(x, w, h) {
    const cores = [...getComputedStyle(document.body).backgroundImage.matchAll(/(rgba?\([^)]+\)|#[0-9a-f]+)\s+([\d.]+)%/gi)], g = x.createLinearGradient(0, 0, 0, h);
    for (const [, c, p] of cores) g.addColorStop(entre(p / 100, 0, 1), c); x.fillStyle = cores.length ? g : '#6d4488'; x.fillRect(0, 0, w, h);
  }

  // ---------- gravação ----------
  const TIPOS = ['video/mp4;codecs=avc1.4D0028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const tipoBom = () => window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? TIPOS.find(t => MediaRecorder.isTypeSupported(t)) : null;
  function gravador(tela, cobre) {
    const c = document.createElement('canvas'), k = Math.min(1, 1280 / Math.max(tela.width, tela.height)); c.width = Math.round(tela.width * k / 2) * 2; c.height = Math.round(tela.height * k / 2) * 2;
    const x = c.getContext('2d', { alpha: false }), ceu = document.createElement('canvas'); ceu.width = c.width; ceu.height = c.height; pintarCeu(ceu.getContext('2d'), c.width, c.height);
    const fluxo = c.captureStream(30), som = window.Som?.fluxo?.(), tipo = tipoBom(), partes = [];
    if (som) for (const f of som.stream.getAudioTracks()) fluxo.addTrack(f);
    const rec = new MediaRecorder(fluxo, { mimeType: tipo, videoBitsPerSecond: 7e6, audioBitsPerSecond: 128e3 }); rec.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
    const olha = () => { if (document.hidden) { if (rec.state === 'recording') rec.pause(); } else if (rec.state === 'paused') rec.resume(); }; document.addEventListener('visibilitychange', olha);
    const quadro = () => { x.drawImage(ceu, 0, 0); const r = Math.max(c.width / tela.width, c.height / tela.height), w = tela.width * r, h = tela.height * r; x.drawImage(tela, (c.width - w) / 2, (c.height - h) / 2, w, h); cobre(x, c.width, c.height); };
    return {
      quadro() { quadro(); if (rec.state === 'inactive') rec.start(1000); },
      fim: valer => new Promise(ok => {
        document.removeEventListener('visibilitychange', olha); const solta = () => { som?.soltar(); fluxo.getTracks().forEach(f => f.stop()); };
        if (rec.state === 'inactive') { solta(); return ok(null); }
        rec.onstop = () => { solta(); ok(valer && partes.length ? { blob: new Blob(partes, { type: rec.mimeType.split(';')[0] }), tipo: rec.mimeType.includes('mp4') ? 'mp4' : 'webm' } : null); }; rec.stop();
      }),
    };
  }

  // ---------- painel ----------
  const ESTILO_CSS = `body.em-passeio>*:not(#tela):not(.passeio){visibility:hidden!important}
.passeio{position:fixed;inset:0;z-index:20;touch-action:none;color:#fff0dc}.passeio canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}
.passeio p{position:absolute;left:0;right:0;bottom:calc(92px + env(safe-area-inset-bottom));padding:0 24px;text-align:center;font-size:clamp(23px,5.2vmin,40px);font-weight:700;line-height:1.15;text-wrap:balance;text-shadow:0 2px 3px #2a2350,0 0 18px #2a2350,0 0 34px #2a2350;opacity:0;transition:opacity .7s;pointer-events:none}.passeio p.on{opacity:1}
.passeio nav{position:absolute;left:0;right:0;bottom:calc(22px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:10px;opacity:0;transition:opacity .35s}.passeio.mostra nav,.passeio nav:focus-within{opacity:1}
.passeio:not(.mostra) nav:not(:focus-within){pointer-events:none}
.passeio button{display:flex;align-items:center;gap:7px;min-height:50px;padding:4px 16px;border-radius:14px;background:#2a2350;font-size:17px}.passeio .rec{position:absolute;left:16px;top:calc(16px + env(safe-area-inset-top));display:flex;align-items:center;gap:8px;min-height:36px;padding:4px 14px;border-radius:12px;background:#8e1f3c;font-size:15px}.passeio .rec::before{content:"";width:10px;height:10px;border-radius:50%;background:#fff}`;
  function painel(o) {
    if (!document.getElementById('estilo-passeio')) { const s = document.createElement('style'); s.id = 'estilo-passeio'; s.textContent = ESTILO_CSS; document.head.append(s); }
    const d = document.createElement('div'); d.className = 'passeio'; d.innerHTML = `<canvas></canvas><p aria-live="polite"></p>${o.gravar ? '<span class="rec">Gravando</span>' : ''}${o.painel === false ? '' : '<nav aria-label="Passeio"><button type="button" data-p="pular"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l7 6-7 6zM13 6l7 6-7 6z"/></svg>Pular</button>' + (o.salvar ? '<button type="button" data-p="salvar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>Salvar</button>' : '') + '<button type="button" data-p="sair"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>Sair</button></nav>'}`;
    document.body.append(d); document.body.classList.add('em-passeio'); return d;
  }

  // ---------- passeio ----------
  function ver(J, o = {}) {
    if (atual) return atual.promessa;
    if (o.gravar && !tipoBom()) return Promise.reject(new Error('sem gravação'));
    const { cam, rend, cena, controles } = J._, tela = rend.domElement, parado = o.parado ?? calmo();
    J.cancelar(); document.querySelectorAll('dialog[open]').forEach(d => d.close());

    // tudo que muda durante o passeio fica anotado aqui
    const proprio = Object.getOwnPropertyDescriptor(controles, 'update'), desenhava = J.aoDesenhar, ligado = controles.enabled, vistas0 = [...J.mapa.values()].map(p => [p.obj, p.obj.visible]), ajudas = (J._.ajudas || []).map(g => [g, g.visible]), pontos = cena.children.filter(g => g.isPoints).map(g => [g, g.visible]);
    let foto; const guarda = () => { foto = { pos: cam.position.clone(), q: cam.quaternion.clone(), alvo: controles.target.clone(), fov: cam.fov, near: cam.near, view: cam.view && { ...cam.view } }; };
    const devolve = () => { cam.position.copy(foto.pos); cam.quaternion.copy(foto.q); controles.target.copy(foto.alvo); cam.fov = foto.fov; cam.near = foto.near; if (foto.view && foto.view.enabled) { const v = foto.view; cam.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height); } else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
    const abertas = J.abre ? J.abre.abertas() : []; if (J.abre) J.abre.fecharTudo({ ja: true }); // a conta da câmera é com tudo fechado; o que estava aberto volta no fim
    guarda();
    const sombra = () => { rend.shadowMap.needsUpdate = true; }, tudo = () => { for (const p of J.mapa.values()) p.obj.visible = true; sombra(); }, mostraNivel = n => { for (const p of J.mapa.values()) p.obj.visible = p.l <= n && !(p.l === n && /^t,/.test(J.chave(p))); sombra(); };
    for (const [g] of ajudas) g.visible = false;
    tudo();

    const M = mapear(J), { arvores, desfaz } = separarArvores(J), P = [...J.mapa.values()]; sombra();
    let L = lentes(cam.aspect);
    const area = areaDe(J), meio = meioDe(area), escala = tamanhoDe(area);
    const caixaDe = ps => { const x = ps.map(p => (p.i + 0.5) * S), z = ps.map(p => (p.k + 0.5) * S), m = v => (Math.min(...v) + Math.max(...v)) / 2; return { mx: m(x), mz: m(z), R: Math.max(4, Math.hypot(Math.max(...x) - Math.min(...x) + 2, Math.max(...z) - Math.min(...z) + 2) / 2) }; };
    const casa = P.filter(p => p.l >= 0), caixa = P.length ? { ...caixaDe(casa.length ? casa : P), topo: CHAO + H * (1 + Math.max(0, ...P.map(p => p.l))) } : { mx: meio[0], mz: meio[1], R: 7 * escala, topo: 2 };
    const base = q => { const sa = Math.sin(q.az), ca = Math.cos(q.az), se = Math.sin(q.el), ce = Math.cos(q.el); return { o: [q.x + sa * ce * q.d, q.y + se * q.d, q.z + ca * ce * q.d], f: [-sa * ce, -se, -ca * ce], r: [ca, 0, -sa], u: [-sa * se, ce, -ca * se], t: Math.tan(L.fora * G / 2), asp: L.asp }; };
    const longe = (R, topo, el) => entre(Math.max(R * (L.asp >= 1 ? 1.12 : 0.92) / Math.sin(L.meiaFora), (R * Math.sin(el) + topo * 0.5 * Math.cos(el)) / Math.tan(L.fora * G / 2) * 1.12), 11, (L.asp >= 1 ? 28 : 50) * escala);
    const atrapalha = (a, b, foco) => { // árvore colada na lente ou entre ela e a casa
      const vx = a.c.x - b.o[0], vy = a.c.y - b.o[1], vz = a.c.z - b.o[2]; if (Math.hypot(vx, vy, vz) < a.r + 1) return true;
      const prof = vx * b.f[0] + vy * b.f[1] + vz * b.f[2]; if (prof < 0 || prof > foco * 0.8) return false;
      return Math.abs(vx * b.r[0] + vz * b.r[2]) < prof * b.t * b.asp + a.lar && Math.abs(vx * b.u[0] + vy * b.u[1] + vz * b.u[2]) < prof * b.t + a.h / 2;
    };

    const morro = (a, b) => { if (!J.est.longe || !window.Cenario) return false; for (let i = 0; i < 9; i++) { const k = i / 8; if (Cenario.altura(mistura(a[0], b[0], k), mistura(a[2], b[2], k)) + 1.2 * (1 - k) > mistura(a[1], b[1], k)) return true; } return false; };

    // ---------- cenas ----------
    let az = Math.atan2(cam.position.x - controles.target.x, cam.position.z - controles.target.z);
    function porFora(nome, seg, giroT, abre) { // começa baixo e perto, sobe e abre enquanto dá a volta
      let az0, els, D; const n = 40, alto = caixa.topo;
      const cru = (u, el) => { const k = abre ? Math.min(1, u / 0.45) : 1, s = k * k * (3 - 2 * k); return { x: caixa.mx, y: mistura(1.5, alto * 0.42, s), z: caixa.mz, az: az0 + giroT * G * rampa(u), el: el ?? (7 + (abre ? 18 * s : 22) + 8 * Math.max(0, u - 0.5)) * G, d: D * (abre ? 0.68 + 0.32 * s : 1) }; };
      const mede = () => {
        D = longe(caixa.R, alto, 25 * G); els = [];
        for (let i = 0; i <= n; i++) { const q = cru(i / n); for (let j = 0; j < 9; j++) { const b = base(q), m = [q.x, q.y, q.z].map((v, e) => v + (b.o[e] - v) * 0.55); if (b.o[1] > 1 && !morro(b.o, m) && !M.cheio(b.o, 0.9) && !M.raio(b.o, m, 0, 0)) break; q.el += 4 * G; } els.push(q.el); }
        for (let r = 0; r < 4; r++) { const e = [...els]; for (let i = 0; i <= n; i++) { let s = 0, m = 0; for (let j = -3; j <= 3; j++) if (e[i + j] !== undefined) { s += e[i + j]; m++; } els[i] = Math.max(s / m, r < 2 ? e[i] * 0.97 : 0); } }
      };
      return { nome, seg, entra() { az0 = az; mede(); }, mede, sai() { az = az0 + giroT * G; }, f(u) { const x = u * n, i = Math.min(n - 1, x | 0), q = cru(u, mistura(els[i], els[i + 1], x - i)); return { q, foco: D - caixa.R * 0.9 }; } };
    }
    const parada = (nome, graus) => ({ nome, seg: 4, entra() {}, sai() {}, f() { const el = 25 * G; return { q: { x: caixa.mx, y: caixa.topo * 0.42, z: caixa.mz, az: az + graus * G, el, d: longe(caixa.R, caixa.topo, el) }, foco: 9 }; } });
    async function vistasDo(q) { // onde pôr a lente para ver o cômodo inteiro; pode recuar para trás de uma parede, que some como em estúdio
      const y0 = CHAO + q.l * H, ids = new Set(q.moveis.map(p => M.ids.get(p))), amostras = [], xs = q.cel.map(v => v[0]), zs = q.cel.map(v => v[1]), dentro = new Set(q.cel.map(v => v.join())), aberto = L.meiaDentro * 0.94 + L.giro * 0.7, meiaV = L.dentro * G / 2 + 8 * G;
      for (const p of q.moveis) amostras.push([(p.i + 0.5) * S, y0 + 0.5, (p.k + 0.5) * S, 3, M.ids.get(p)]);
      for (const [i, k] of q.cel) for (const [a, b, y] of [[0.3, 0.3, 0.1], [1.7, 0.3, 0.1], [0.3, 1.7, 0.1], [1.7, 1.7, 0.1], [1, 1, 1.3]]) amostras.push([i * S + a, y0 + y, k * S + b, 0.5, 0]);
      const vistas = [], total = q.moveis.length * 3, resta = () => amostras.reduce((s, a, j) => s + (a[4] ? falta[j] : 0), 0); let falta = amostras.map(a => a[3]), t = performance.now();
      for (let r = 0; r < (q.cel.length > 6 ? 4 : L.asp < 1 && q.cel.length > 2 ? 2 : 1); r++) {
        let melhor = null, nt = 0;
        for (let x = Math.min(...xs) * S - 1.5; x <= Math.max(...xs) * S + 3.5; x += 0.5) {
          if (performance.now() - t > 6) { await respira(); if (fechou) return []; t = performance.now(); }
          for (let z = Math.min(...zs) * S - 1.5; z <= Math.max(...zs) * S + 3.5; z += 0.5) {
            const olho = [x, y0 + 1.75, z], esta = dentro.has(Math.floor(x / S) + ',' + Math.floor(z / S)); if (M.cheio(olho, 0.3)) continue;
            let sx = 0, sz = 0; amostras.forEach((a, j) => { const w = falta[j] / (1 + Math.hypot(a[0] - x, a[2] - z) * 0.15); sx += (a[0] - x) * w; sz += (a[2] - z) * w; }); const rumo = Math.atan2(sx, sz);
            const cegos = amostras.map(a => { const dx = a[0] - x, dz = a[2] - z, d = Math.hypot(dx, dz); if (d < 0.9 || d > 13 || Math.atan2(olho[1] - a[1], d) > meiaV) return { d }; const s = new Set(); M.raio(olho, a, 0.55, a[4], s); return { d, az: Math.atan2(dx, dz), s }; });
            for (const g of [-20, 0, 20]) {
              const R = rumo + g * G, some = new Set(), ve = []; let n = 0;
              amostras.forEach((a, j) => { const c = cegos[j]; if (!c.s) { if (c.d < 0.9 && a[4]) n -= 1.5; return; } if (Math.abs(curto(c.az - R)) > aberto) return;
                for (const id of c.s) { if (esta || /^[mgct],/.test(J.chave(M.pecas[id]))) { if (!ids.has(id) || c.s.size > 1) return; } else some.add(id); } n += falta[j]; ve.push(j); });
              if (!esta) n -= 0.8 + some.size * 0.12; if (n <= nt) continue;
              let perto = 0; const fx = Math.sin(R), fz = Math.cos(R), th = Math.tan(L.meiaDentro), tv = Math.tan(L.dentro * G / 2), o2 = [x + fx * 0.6, olho[1], z + fz * 0.6]; // pilar ou barril colado na lente enche o quadro
              for (const X of [-0.85, -0.45, 0, 0.45, 0.85]) for (const Y of [-0.55, 0, 0.55]) { const id = M.raio(o2, [o2[0] + (fx + fz * X * th) * 2, o2[1] + Y * tv * 2 - 0.3, o2[2] + (fz - fx * X * th) * 2], 0, 0); if (id && !some.has(id)) perto++; }
              n *= 1 - perto / 15 * 0.75; if (n > nt) { nt = n; melhor = { o: olho, R, some: [...some], ve, esta }; }
            }
          }
        }
        if (!melhor || (r && nt < 2.5)) break; vistas.push(melhor); falta = falta.map((v, j) => melhor.ve.includes(j) ? 0 : v); if (resta() < total * 0.12) break;
      }
      return vistas;
    }
    // some só do lado de dentro: a parede de trás da lente, o pé da chaminé pendurado no forro e vaga-lume ou neve colados na lente
    const chamines = P.filter(p => p.t === 'chamine').map(p => p.obj), internos = v => [...v.some.map(id => M.pecas[id].obj), ...chamines, ...pontos.map(([g]) => g)];
    function porDentro(q, v, primeira) {
      const fx = Math.sin(v.R), fz = Math.cos(v.R); let av = 0.9; while (av > 0.1 && v.esta && M.cheio([v.o[0] + fx * av, v.o[1], v.o[2] + fz * av], 0.3)) av -= 0.2;
      return { nome: primeira ? 'Por dentro' : '', seg: parado ? 4 : q.cel.length > 2 ? 6.5 : 5, entra() { for (const o of internos(v)) o.visible = false; }, sai() { for (const o of internos(v)) o.visible = true; },
        f(u) { const s = rampa(u, 0.35), R = v.R + L.giro * (2 * s - 1), x = v.o[0] + fx * av * s, z = v.o[2] + fz * av * s; return { o: [x, v.o[1], z], a: [x + Math.sin(R), v.o[1] - 0.27, z + Math.cos(R)] }; } };
    }
    // peça ou boneco que abre passagem: troca o material por uma cópia transparente e devolve o original no fim
    const veus = new Map();
    function veu(obj, op) {
      let v = veus.get(obj); if (op > 0.98) { if (v) { v.forEach(([m, o, c]) => { m.material = o; c.dispose(); }); veus.delete(obj); } return; }
      if (!v) { v = []; obj.traverse(m => { if (!m.isMesh || Array.isArray(m.material)) return; const o = m.material, c = o.clone(); c.onBeforeCompile = o.onBeforeCompile; c.customProgramCacheKey = o.customProgramCacheKey; c.transparent = true; c.userData = { op: o.opacity }; m.material = c; v.push([m, o, c]); }); veus.set(obj, v); }
      for (const [, , c] of v) { c.opacity = c.userData.op * op; c.depthWrite = op > 0.5; }
    }
    const caminha = plan => {
      const escondidos = [...chamines, ...pontos.map(([g]) => g)];
      return { nome: 'Por dentro', seg: plan.dur, reto: true, entra() { for (const o of escondidos) o.visible = false; for (const a of arvores) a.some = false; }, sai() { for (const o of escondidos) o.visible = true; for (const g of [...veus.keys()]) veu(g, 1); if (J.abre) J.abre.fecharTudo({ ja: true }); },
        f(u) { const q = plan.pose(u * plan.dur); if (J.abre) J.abre.caminhada(q.abre); for (const [p, op] of q.portas) veu(p.obj, op); for (const b of [J.mestre, J.cao]) { const g = b.grupo.position; veu(b.grupo, Math.abs(g.y + 1 - q.o[1]) < 2 ? entre((Math.hypot(g.x - q.o[0], g.z - q.o[2]) - 1.2) / 1.2, 0, 1) : 1); } return { o: q.o, a: q.a, fov: Math.max(62, L.dentro) }; } };
    };
    function deCima(n, cs, nome) {
      const k = caixaDe(cs); let az0;
      return { nome, seg: parado ? 4 : 7, entra() { az0 = az; if (n !== null) mostraNivel(n); }, sai() { if (!parado) az = az0 + 55 * G; tudo(); },
        f(u) { const s = rampa(u), el = (60 - 6 * s) * G, D = longe(k.R, 2, 60 * G); return { q: { x: k.mx, y: 0.6 + Math.max(0, n ?? 0) * H, z: k.mz, az: az0 + 55 * G * s, el, d: D * (1.06 - 0.1 * s) }, foco: D * 0.8 }; } };
    }
    // ---------- a construção sendo erguida ----------
    // a distância sai da conta: a obra inteira, jardim junto, cabe na tela em qualquer ponto da volta
    // a terra da colina não é peça: cresce do chão no fim, em volta da casa já montada, do mais perto para o mais longe
    const terras = o.obra ? [...J._.terras.values()] : [];
    function distanciaInteira(q, maisAlta) { // maisAlta = maior inclinação que a volta usa, em graus
      const th = Math.tan(L.fora * G / 2), LX = 0.88 * th * L.asp, LY = 0.78 * th, colunas = new Map(); let D = 14;
      for (const p of [...P, ...terras]) { const c = p.i + ',' + p.k, y = CHAO + (p.n ? p.n * Pecas.encosta.BLOCO : H * (p.l + 1)) + 0.8; colunas.set(c, [(p.i + 0.5) * S - q.x, Math.max(y, colunas.get(c)?.[1] ?? 0), (p.k + 0.5) * S - q.z]); }
      const pontos = [...colunas.values()].flatMap(([x, y, z]) => [[x, -q.y, z], [x, y - q.y, z]]);
      for (let el = 20; el < maisAlta + 6; el += 6) for (let a = 0; a < 360; a += 15) { const b = base({ x: 0, y: 0, z: 0, az: a * G, el: el * G, d: 1 });
        for (const v of pontos) { const e = w => v[0] * w[0] + v[1] * w[1] + v[2] * w[2]; D = Math.max(D, Math.max((Math.abs(e(b.r)) + 1.5) / LX, (Math.abs(e(b.u)) + 0.8) / LY) - e(b.f)); } }
      return D;
    }
    function levanta(postas, frase) {
      const longe = p => Math.hypot((p.i + 0.5) * S - caixa.mx, (p.k + 0.5) * S - caixa.mz), pecas = [...postas, ...terras.sort((a, b) => longe(a) - longe(b))];
      const R = Obra.tempos(pecas.length), xs = pecas.map(p => (p.i + 0.5) * S), zs = pecas.map(p => (p.k + 0.5) * S), lado = v => (Math.max(...v) - Math.min(...v)) / 2 + 1.6, centro = v => (Math.max(...v) + Math.min(...v)) / 2, alto = caixa.topo + 0.6, eixo = { x: centro(xs), y: alto * 0.42, z: centro(zs) };
      const casas = pecas.map(p => ({ p, o: p.obj, pos: p.obj.position.clone(), esc: p.obj.scale.clone() })), n = 72, volta = 1.5, w1 = 120 * G / R.erguida, w2 = 330 * G / (R.total - R.erguida - volta);
      const arranca = (x, r) => x <= 0 ? 0 : x < r ? x * x / (2 * r) : x - r / 2, giro = t => w1 * t + (w2 - w1) * arranca(t - R.erguida, volta) - w2 * arranca(Math.min(volta, t - R.total + volta), volta); // devagar na obra, um pouco mais rápido na casa pronta, e para
      const visao = t => parado ? az0 + 90 * G * Math.max(0, Math.floor((t - R.erguida) / 4) + 1) * (t >= R.erguida ? 1 : 0) : az0 + giro(t), gente = [J.mestre, J.cao].map(b => b.grupo).filter(g => { const c = v => Math.floor(v / S); return g.position.y > (J.nivel ? J.nivel(c(g.position.x), c(g.position.z)) * H : 0) + 0.1; }).map(g => [g, g.visible]); // quem está em cima da casa ficaria no ar
      let az0 = az, D = 20, els = [], prox = 0, som = 0, movendo = [], relogioSombra = -1, disse = 0, vista = null;
      const cru = (t, el) => ({ ...eixo, az: visao(t), el: el ?? 30 * G - 8 * G * suaviza(entre((t - R.erguida) / 3, 0, 1)), d: D });
      const mede = () => {
        D = distanciaInteira(eixo, 30); els = [];
        for (let i = 0; i <= n; i++) { const q = cru(i / n * R.total); for (let j = 0; j < 9; j++) { const b = base(q), m = [q.x, q.y, q.z].map((v, e) => v + (b.o[e] - v) * 0.6); if (b.o[1] > 1 && !morro(b.o, m) && !M.cheio(b.o, 0.9)) break; q.el = Math.min(60 * G, q.el + 4 * G); } els.push(q.el); }
        for (let r = 0; r < 4; r++) { const e = [...els]; for (let i = 0; i <= n; i++) { let s = 0, m = 0; for (let j = -3; j <= 3; j++) if (e[i + j] !== undefined) { s += e[i + j]; m++; } els[i] = Math.max(s / m, r < 2 ? e[i] * 0.97 : 0); } }
        D = distanciaInteira(eixo, Math.max(...els) / G);
      };
      const encaixa = c => { c.o.position.copy(c.pos); c.o.scale.copy(c.esc); }, dizer = (nome, t) => { texto = nome; legenda.textContent = nome; textoAte = tt + t; };
      function pecasAte(t) {
        let mudou = false;
        while (prox < casas.length && t >= R.entra[prox]) { const c = casas[prox]; c.o.visible = true; c.t = R.entra[prox++]; movendo.push(c); mudou = true; }
        movendo = movendo.filter(c => { const x = (t - c.t) / Obra.QUEDA, y = (t - c.t - Obra.QUEDA) / Obra.ASSENTA; mudou = true; if (parado || y >= 1) { encaixa(c); return false; }
          if (x < 1) { const s = x * x * (3 - 2 * x); c.o.position.set(c.pos.x, c.pos.y + (c.p.n ? -1.3 : 1.3) * (1 - s), c.pos.z); c.o.scale.copy(c.esc).multiplyScalar(0.7 + 0.3 * s); } else { const a = Math.sin(y * Math.PI) * 0.09; c.o.position.copy(c.pos); c.o.scale.set(c.esc.x * (1 + a), c.esc.y * (1 - a), c.esc.z * (1 + a)); } return true; });
        if (mudou && (tt - relogioSombra > (casas.length > 150 || J.toque ? 0.12 : 0) || (!movendo.length && prox === casas.length))) { relogioSombra = tt; sombra(); } // refazer a sombra da casa grande a cada quadro é o que mais pesa
        let toca = null; while (som < R.sons.length && t >= R.sons[som].t) toca = R.sons[som++]; if (toca && t - toca.t < 0.15) { const p = casas[toca.j].p; Som.efeito('encaixar', { material: p.n ? 'terra' : Som.material(p.t, p.m), volume: 0.7 }); }
      }
      return { nome: o.nome || '', seg: R.total, relogio: true, mede,
        entra() { az0 = az; mede(); for (const c of casas) c.o.visible = false; for (const [g] of gente) g.visible = false; sombra(); },
        sai() { for (const c of casas) { encaixa(c); c.o.visible = true; } for (const [g, v] of gente) g.visible = v; sombra(); },
        salta: t => t < R.erguida ? R.erguida : null, // Pular: primeiro a casa pronta, depois o fim
        f(u) {
          const t = u * R.total; pecasAte(t); if (!disse && t > 3.3) { disse = 1; if (frase && R.erguida > 6) dizer(frase, 3.2); } if (disse < 2 && t >= R.erguida) { disse = 2; dizer('Pronta!', 2.6); if (t - R.erguida < 0.3) Som.efeito('etapa'); for (const [g, v] of gente) g.visible = v; }
          const v = visao(t); if (parado && vista !== null && v !== vista) { funde(); relogio = 0; } vista = v;
          const x = u * n, i = Math.min(n - 1, x | 0); return { q: cru(t, mistura(els[i], els[i + 1], x - i)), foco: D - Math.hypot(lado(xs), lado(zs)) * 0.9 };
        } };
    }
    const qs = o.obra ? [] : quartos(J), cenas = [], resumo = { quartos: qs.length, vistas: 0, preparo: 0 }; let pronto = false, fechou = false;
    if (o.obra) { cenas.push(levanta(o.obra.pecas, o.obra.frase)); pronto = true; }
    else if (parado) cenas.push(parada(o.nome || '', 0), parada('', 180)); else cenas.push(porFora(o.nome || '', P.length ? 15 : 12, P.length ? 300 : 120, P.length > 0));
    if (!o.obra) (async () => { // os cômodos são calculados aos poucos, enquanto a volta por fora já está rodando
      let primeira = true; const t = performance.now();
      await respira(); let plan = null; if (qs.length && !parado && window.Caminhada) try { plan = Caminhada.planeja(J, T); } catch (e) { console.error(e); }
      if (fechou) return;
      if (plan) { cenas.push(caminha(plan)); primeira = false; resumo.caminhada = { seg: +plan.dur.toFixed(1), metros: +plan.metros.toFixed(1), giro: Math.round(plan.giroMax), vistos: +plan.vistos.toFixed(2), conta: Math.round(performance.now() - t) }; }
      const faltam = plan && new Set(plan.semAcesso.flatMap(s => s.cel.map(c => [...c, s.l].join()))); // cômodo a que não se chega a pé continua com plano parado
      for (const q of qs) if (!plan || q.cel.some(c => faltam.has([...c, q.l].join()))) for (const v of await vistasDo(q)) { cenas.push(porDentro(q, v, primeira)); primeira = false; resumo.vistas++; }
      if (qs.length) [...new Set(qs.map(q => q.l))].sort((a, b) => b - a).forEach((n, j) => cenas.push(deCima(n, qs.filter(q => q.l === n).flatMap(q => q.cel.map(([i, k]) => ({ i, k }))), j ? '' : 'Vista de cima')));
      else if (P.length > 3) cenas.push(deCima(null, casa.length ? casa : P, 'Vista de cima'));
      if (P.length) cenas.push(parado ? parada(o.nome || '', 40) : porFora('', 8, 60, false)); resumo.preparo = Math.round(performance.now() - t); pronto = true;
    })().catch(e => { console.error(e); pronto = true; });

    // ---------- fusão: congela o quadro atual por cima e deixa a cena nova aparecer ----------
    const quadroUI = painel(o), fusao = quadroUI.querySelector('canvas'), legenda = quadroUI.querySelector('p'); let some = 0;
    function funde() {
      const k = Math.min(1, 1600 / Math.max(tela.width, tela.height)), w = Math.round(tela.width * k), h = Math.round(tela.height * k); if (fusao.width !== w || fusao.height !== h) { fusao.width = w; fusao.height = h; }
      const x = fusao.getContext('2d'); pintarCeu(x, w, h); rend.render(cena, cam); x.drawImage(tela, 0, 0, w, h); some = 1; fusao.style.opacity = 1;
    }
    const mostrar = seg => { if (o.painel === false) return; quadroUI.classList.add('mostra'); clearTimeout(quadroUI.t); quadroUI.t = setTimeout(() => quadroUI.classList.remove('mostra'), seg * 1000); };

    let n = -1, tc = 0, antes = 0, texto = '', textoAte = 0, relogio = 0, tt = 0, ok, falha, estado = null, comeco = true;
    const promessa = new Promise((a, b) => { ok = a; falha = b; });
    function vai(j) { // troca de cena
      if (cenas[n]) cenas[n].sai(); n = j; tc = 0; const c = cenas[n]; c.entra(); if (c.nome) { texto = c.nome; textoAte = tt + 3.2; legenda.textContent = texto; } if (o.aoMudar) o.aoMudar(c.nome); relogio = 0;
    }
    const proxima = () => { const t = cenas[n]?.salta?.(tc) ?? null; if (t !== null) { funde(); tc = t; relogio = 0; } else if (n + 1 < cenas.length) { funde(); vai(n + 1); } else if (pronto) termina(true); }; // cômodos ainda sendo calculados: segura o último quadro
    const rec = o.gravar ? gravador(tela, (x, w, h) => {
      if (some > 0.01) { x.globalAlpha = suaviza(some); x.drawImage(fusao, 0, 0, w, h); }
      const a = entre(Math.min((textoAte - tt) / 0.6, (tt - textoAte + 3.2) / 0.6), 0, 1); if (a > 0 && texto) { x.globalAlpha = a; x.font = `700 ${Math.round(Math.min(w, h) * 0.062)}px "Averia Serif Libre",serif`; x.textAlign = 'center'; x.fillStyle = '#fff0dc'; x.shadowColor = '#2a2350'; x.shadowBlur = 16; for (let j = 0; j < 2; j++) x.fillText(texto, w / 2, h * 0.9, w * 0.9); x.shadowBlur = 0; }
      x.globalAlpha = 1;
    }) : null;
    const suaviza = a => a * a * (3 - 2 * a);

    function filma() {
      try { passo(); } catch (e) { console.error(e); termina(false, e); } // um erro aqui pararia o jogo inteiro
      return false;
    }
    function passo() {
      const t = performance.now(), dt = antes ? Math.min(0.1, (t - antes) / 1000) * (o.ritmo ? o.ritmo() : 1) : 0; antes = t; tt += dt; tc += dt;
      if (comeco) { comeco = false; funde(); vai(0); } else if (tc >= cenas[n].seg) proxima();
      if (fechou) return;
      const c = cenas[n], r = c.f(parado && !c.relogio ? 0.5 : entre(tc / c.seg, 0, 1)), b = r.q ? base(r.q) : null, fov = b ? L.fora : r.fov || L.dentro, near = b ? 0.6 : 0.12;
      if (cam.view && cam.view.enabled) cam.clearViewOffset(); if (cam.fov !== fov || cam.near !== near) { cam.fov = fov; cam.near = near; cam.updateProjectionMatrix(); }
      if (b) { cam.position.set(...b.o); cam.lookAt(b.o[0] + b.f[0], b.o[1] + b.f[1], b.o[2] + b.f[2]); } else { cam.position.set(...r.o); cam.lookAt(...r.a); } cam.updateMatrixWorld();
      if (b && tt >= relogio) { const cortou = !relogio; relogio = tt + 0.13; for (const a of arvores) { a.some = atrapalha(a, b, r.foco); if (cortou) { a.op = a.some ? 0.02 : 0.98; } } } // na troca de cena já entra no lugar, sem piscar
      for (const a of arvores) { const quer = a.some ? 0 : 1; if (a.op === quer) continue; a.op = mistura(quer, a.op, Math.exp(-6 * dt)); if (Math.abs(a.op - quer) < 0.03) a.op = quer;
        if (a.op === 1) { if (a.m.material !== a.orig) a.m.material.dispose(); a.m.material = a.orig; } else { if (a.m.material === a.orig) { const m = a.orig.clone(); m.onBeforeCompile = a.orig.onBeforeCompile; m.customProgramCacheKey = a.orig.customProgramCacheKey; m.transparent = true; a.m.material = m; } a.m.material.opacity = a.op; a.m.material.depthWrite = a.op > 0.5; } a.m.visible = a.op > 0; }
      some = Math.max(0, some - dt / 0.8); fusao.style.opacity = suaviza(some); legenda.classList.toggle('on', tt < textoAte - 0.6);
      estado = { cena: n, nome: c.nome, dentro: !b, total: pronto ? cenas.length : 0 };
    }
    const aoRender = t => { if (desenhava) desenhava(t); if (rec && !fechou && !comeco) rec.quadro(); };

    function termina(inteiro, erro) {
      if (fechou) return; fechou = true; if (cenas[n]) cenas[n].sai(); clearTimeout(quadroUI.t);
      if (proprio) Object.defineProperty(controles, 'update', proprio); else delete controles.update; J.aoDesenhar = desenhava; controles.enabled = ligado;
      if (J.abre) { J.abre.fecharTudo({ ja: true }); for (const [p, s] of abertas) J.abre.por(p, 1, s); }
      desfaz(); for (const [g, v] of [...vistas0, ...pontos]) g.visible = v; for (const [g, v] of ajudas) g.visible = v; devolve(); sombra();
      J.aoMedir = null; J.filmando = false; removeEventListener('keydown', tecla, true);
      quadroUI.remove(); document.body.classList.remove('em-passeio'); atual = null;
      const fim = r => erro ? falha(erro) : ok({ inteiro: !!inteiro, ...resumo, cenas: cenas.length, video: r }); if (rec) rec.fim(inteiro).then(fim, falha); else fim(null);
    }
    // girou o celular no meio: o motor recalcula a câmera do jogo em cima da posição do jogo, não da do passeio
    let dormindo = false; J.aoMedir = antesDaConta => { if (antesDaConta) { dormindo = true; devolve(); } else { guarda(); dormindo = false; L = lentes(cam.aspect); cenas[n]?.mede?.(); } };
    const tecla = e => { // nenhuma tecla chega ao jogo durante o passeio
      if (o.painel === false) return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); termina(false); } else if (e.key === 'ArrowRight' || (e.key === ' ' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); proxima(); } else mostrar(4);
    };
    addEventListener('keydown', tecla, true);
    quadroUI.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) quadroUI.classList.contains('mostra') && e.pointerType !== 'mouse' ? quadroUI.classList.remove('mostra') : mostrar(4); else if (b.dataset.p === 'sair') termina(false); else if (b.dataset.p === 'salvar') { termina(false); o.salvar(); } else { mostrar(4); proxima(); } });
    quadroUI.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mostrar(2.5); });
    J.filmando = true; controles.enabled = false; controles.update = () => dormindo ? orig.call(controles) : filma(); const orig = proprio ? proprio.value : Object.getPrototypeOf(controles).update; J.aoDesenhar = aoRender; mostrar(4);
    atual = { promessa, sair: () => termina(false), pular: proxima, estado: () => estado, resumo };
    return promessa;
  }

  // retrato da construção na paisagem, para a capa da galeria: desenha e devolve a câmera no mesmo instante, sem piscar
  function capa(J, w = 400, h = 260) {
    if (atual || J._.rend.getContext().isContextLost()) return null; const { cam, rend, cena } = J._, tela = rend.domElement, P = [...J.mapa.values()], casa = P.filter(p => p.l >= 0), lista = casa.length ? casa : P, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = lista.map(p => (p.i + 0.5) * S), z = lista.map(p => (p.k + 0.5) * S), meio = meioDe(areaDe(J)), m = (v, j) => v.length ? (Math.min(...v) + Math.max(...v)) / 2 : meio[j], R = lista.length ? Math.max(4, Math.hypot(Math.max(...x) - Math.min(...x) + 2, Math.max(...z) - Math.min(...z) + 2) / 2) : 8 * tamanhoDe(areaDe(J)), topo = CHAO + H * (1 + Math.max(0, ...P.map(p => p.l)));
    const asp = w / h, q = cam.clone(), ajudas = (J._.ajudas || []).map(g => [g, g.visible]), visiveis = P.map(p => [p.obj, p.obj.visible]), fundo = cena.children.filter(g => g.userData.lado?.isVector2).map(g => [g, g.visible]) /* a pasta dos lotes tem lado = true: é a casa, não some */, sombra = rend.shadowMap.needsUpdate;
    // só o miolo da tela vira capa: a lente fecha no lado que sobra
    const at = tela.width / tela.height, meia = Math.tan(15 * G), v = at >= asp ? meia : meia * asp / at; q.clearViewOffset(); q.fov = Math.atan(v) * 2 / G; q.aspect = at; q.near = 1; q.updateProjectionMatrix();
    const d = Math.max(R * 1.02 / Math.sin(Math.atan(meia * asp)), topo * 0.75 / meia), el = 22 * G, az = 0.55, y = topo * 0.42; q.position.set(m(x, 0) + Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, m(z, 1) + Math.cos(az) * Math.cos(el) * d); q.lookAt(m(x, 0), y, m(z, 1)); q.updateMatrixWorld();
    const dono = J.mestre.grupo, dv = dono.visible; dono.visible = false; for (const [g] of ajudas) g.visible = false; for (const [g] of visiveis) g.visible = true; for (const [g] of fundo) g.visible = g.userData.lado.x * Math.sin(az) + g.userData.lado.y * Math.cos(az) < 0.25; rend.shadowMap.needsUpdate = true; rend.render(cena, q);
    const k = c.getContext('2d'); pintarCeu(k, w, h); const lar = at >= asp ? tela.height * asp : tela.width, alt = lar / asp; k.drawImage(tela, (tela.width - lar) / 2, (tela.height - alt) / 2, lar, alt, 0, 0, w, h);
    dono.visible = dv; for (const [g, a] of ajudas) g.visible = a; for (const [g, a] of [...visiveis, ...fundo]) g.visible = a; rend.shadowMap.needsUpdate = true; rend.render(cena, cam); rend.shadowMap.needsUpdate = sombra;
    return c.toDataURL('image/jpeg', 0.78);
  }

  window.Passeio = { ver, capa, quartos, podeGravar: () => !!tipoBom(), get atual() { return atual; } };
})();
