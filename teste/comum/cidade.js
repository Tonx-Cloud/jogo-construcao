// A cidade: mapa da região, pouso da casa nova, passeio pela rua e visita por dentro. Usa cidade-leve.js (casas de uma malha só), regioes.js (dados) e cenario.js (o mundo em volta).
// Na rua e no mapa cada casa é oca e leve. O interior só existe na memória enquanto alguém está dentro, uma casa por vez.
// Cidade.abrir({ tela, regiao, ui }) -> api. ui recebe avisos: modo(nome), perto(lote ou null), contador(prontas), fala(texto), escuro(sim), rotulos(lista)
(function () {
  const T = THREE, CX = 4, CZ = 4, G = Math.PI / 180, OLHO = 1.6;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, toque = matchMedia('(pointer: coarse)').matches;
  const entre = (v, a, b) => Math.max(a, Math.min(b, v)), macio = x => { x = entre(x, 0, 1); return x * x * (3 - 2 * x); }, curto = a => Math.atan2(Math.sin(a), Math.cos(a)), mistura = (a, b, k) => a + (b - a) * k;
  const espera = ms => new Promise(r => setTimeout(r, ms)), quadroSeguinte = () => new Promise(r => requestAnimationFrame(() => r()));

  // solta da placa de vídeo tudo que está pendurado em g
  function soltar(g) {
    const vistos = new Set(); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); for (const x of [o.geometry, ...(Array.isArray(o.material) ? o.material : [o.material])]) if (x && !vistos.has(x)) { vistos.add(x); if (x.isMaterial) { for (const v of [...Object.values(x), ...Object.values(x.uniforms || {}).map(u => u && u.value)]) if (v && v.isTexture) v.dispose(); } x.dispose(); } });
    g.removeFromParent();
  }
  const bytes = g => { const v = new Set(); let n = 0; g.traverse(o => { const q = o.geometry; if (!q || v.has(q)) return; v.add(q); for (const k in q.attributes) n += q.attributes[k].array.byteLength; if (q.index) n += q.index.array.byteLength; }); return n; };

  function abrir({ tela, regiao: R, ui, ensaio = 0 }) {
    const est = ESTILO, M = R.mapa, W = M.mundo, rend = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
    rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFShadowMap; rend.shadowMap.autoUpdate = false; rend.toneMapping = T.NoToneMapping; rend.setClearColor(W.bruma);
    const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.15, 330); cena.add(new T.HemisphereLight(...M.hemi));
    const sol = new T.DirectionalLight(M.sol[0], M.sol[1]); sol.castShadow = true; sol.shadow.mapSize.setScalar(2048); sol.shadow.radius = 3; cena.add(sol, sol.target);
    const sombra = () => { rend.shadowMap.needsUpdate = true; };
    function sombraEm(x, y, z, r) { // a mesma folha de sombra serve à região inteira ou só à casa visitada
      const d = new T.Vector3(...M.sol[2]).normalize().multiplyScalar(r * 2); sol.position.set(x, y, z).add(d); sol.target.position.set(x, y, z); Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 4 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = r > 20 ? -0.0009 : -0.0006; sol.shadow.normalBias = r > 20 ? 0.09 : 0.05; sombra();
    }
    const chao = (x, z) => Cenario.altura(x + CX, z + CZ);

    // ---------- lotes ----------
    const lotes = R.obras.map(o => ({ o, id: o.id, arq: o.id, pecas: Regioes.pecas(o), agua: null, g: new T.Group(), pronta: false })), reais = [...lotes];
    // ?ensaio=N: N casas prontas a mais, espalhadas em volta, só para medir o peso de uma cidade maior. Não são da região nem ficam gravadas
    function semear() { for (let j = 0, n = 0; n < ensaio && j < 1200; j++) { const a = j * 2.39996, r = 16 + Math.sqrt(j) * 6.2, x = Math.cos(a) * r, z = Math.sin(a) * r - 2, h = chao(x, z), b = reais[n % reais.length]; if (h < 0.05 || h > 9 || reais.some(q => Math.hypot(q.o.lugar[0] - x, q.o.lugar[1] - z) < 13)) continue; n++; lotes.push({ o: { ...b.o, id: 'ensaio' + n, lugar: [x, z], y: h, giro: n % 4, noMar: false, muda: null, ensaio: true }, id: 'ensaio' + n, arq: b.id, pecas: b.pecas, agua: null, g: new T.Group(), pronta: false }); } }
    // a neblina da rua: perto do fim do alcance a casa pega a cor da bruma e se desfaz em pontinhos, até não sobrar nada para desenhar
    const uAlc = { value: new T.Vector2(1e5, 2e5) }, uNevoa = { value: new T.Color(W.bruma).convertLinearToSRGB() };
    function nevoar(m) {
      const antes = m.onBeforeCompile, chave = m.customProgramCacheKey(), uMeio = m.userData.uMeio = { value: 0 }; m.customProgramCacheKey = () => chave + '|nevoa'; // uMeio: de 0 a 1 some essa parte dos pontinhos; de -1 a 0 some o resto. A casa simples e a completa usam metades que se completam
      m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.uniforms.uAlc = uAlc; s.uniforms.uNevoa = uNevoa; s.uniforms.uMeio = uMeio;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLonge;').replace('#include <project_vertex>', '#include <project_vertex>\nvLonge = length(mvPosition.xyz);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLonge; uniform vec2 uAlc; uniform vec3 uNevoa; uniform float uMeio;').replace('#include <dithering_fragment>', `#include <dithering_fragment>
float fuN = smoothstep(mix(uAlc.x, uAlc.y, .5), uAlc.y, vLonge);
float rN = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
if ((fuN > 0. && rN <= fuN) || (uMeio > 0. && rN <= uMeio) || (uMeio < 0. && rN > 1. + uMeio)) discard;
gl_FragColor.rgb = mix(gl_FragColor.rgb, uNevoa, smoothstep(uAlc.x, uAlc.y, vLonge) * .8);`); };
      return m;
    }
    const matSolido = nevoar(est.material()), matLuz = nevoar(new T.MeshBasicMaterial({ vertexColors: true })), matFundo = new T.MeshBasicMaterial({ colorWrite: false }), matSombra = new T.MeshLambertMaterial({ color: '#28357e', emissive: '#2a3a8c', transparent: true, opacity: 0.68, depthFunc: T.LessEqualDepth });
    const matSombraVez = matSombra.clone(); matSombraVez.color.set('#4a68c0'); matSombraVez.emissive.set('#4560c4'); matSombraVez.opacity = 0.74; nevoar(matSombra); nevoar(matSombraVez);
    const mundo = new T.Group(); cena.add(mundo);

    async function buscar(l, nivel) { // vem pronta com o jogo; se faltar o arquivo, assa aqui mesmo
      try { const r = await fetch(`casas/${R.id}-${l.arq}.${nivel}.bin${window.VERSAO ? '?v=' + VERSAO : ''}`); if (r.ok && window.DecompressionStream) return Leve.ler(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch {}
      return Leve.assarAosPoucos(l.pecas, est, nivel, { chao: l.o.chao });
    }
    async function carregarCasas() { // só a versão simples de cada casa; a completa entra e sai da memória conforme a pessoa anda (trazer e largar)
      await Promise.all(lotes.map(async l => {
        l.d2 = await buscar(l, 2); l.d1 = l.m1 = l.vindo = null; l.some = false; const b = l.d2.caixa; l.mat = l.mat || nevoar(Leve.material(1));
        l.meio = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2]; l.casa = new T.Group(); l.casa.rotation.y = l.o.giro * Math.PI / 2; l.dentro = new T.Group(); l.dentro.position.set(-l.meio[0], 0, -l.meio[1]); l.casa.add(l.dentro);
        l.m2 = Leve.malha(l.d2, l.mat); l.dentro.add(l.m2); // quem faz a sombra é sempre a simples, mais barata
        l.vulto = new T.Group(); const f = Leve.malha(l.d2, matFundo), v = Leve.malha(l.d2, matSombra); f.castShadow = v.castShadow = v.receiveShadow = f.receiveShadow = false; f.renderOrder = 1; v.renderOrder = 2; l.pele = v; l.vulto.add(f, v); l.dentro.add(l.vulto);
        const lado = l.o.giro % 2, sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; l.meia = lado ? [sz / 2, sx / 2] : [sx / 2, sz / 2]; l.alto = b.max.y;
        l.g.position.set(l.o.lugar[0] + CX, l.o.y, l.o.lugar[1] + CZ); l.g.add(l.casa); mundo.add(l.g);
      }));
    }
    function solta(o, x, z, ry = 0, y = 0) { // enfeite feito com as peças do jogo, em modo leve
      const g = new T.Group(), q = Leve.comModo(1, O => { const p = new O(est); o(p); return p.geos(); }); if (q.corpo) { const m = new T.Mesh(q.corpo, matSolido); m.castShadow = m.receiveShadow = true; g.add(m); } if (q.luz) g.add(new T.Mesh(q.luz, matLuz)); g.position.set(x, y, z); g.rotation.y = ry; return g;
    }
    function retratinho(l) { // o desenho da casa na placa do terreno
      const w = 256, h = 192, rt = new T.WebGLRenderTarget(w, h, { samples: 4, colorSpace: T.SRGBColorSpace }), s = new T.Scene(), c = new T.PerspectiveCamera(24, w / h, 0.5, 200), b = l.d2.caixa, m = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2, q = Leve.malha(l.d2, l.mat); q.receiveShadow = false; s.add(new T.HemisphereLight('#fff', '#e0b0b0', 2.4)); const d = new T.DirectionalLight('#ffe6cc', 2.6); d.position.set(3, 5, 4); s.add(d, q);
      c.position.copy(m).add(new T.Vector3(l.o.giro === 3 ? -0.6 : 0.6, 0.62, l.o.giro === 3 ? -1 : 1).normalize().multiplyScalar(r / Math.sin(12 * G) * 0.62)); c.lookAt(m); const cor = rend.getClearColor(new T.Color()), sm = rend.shadowMap.needsUpdate; rend.shadowMap.needsUpdate = false; rend.setClearColor('#f6e3bd', 1); rend.setRenderTarget(rt); rend.clear(); rend.render(s, c); const buf = new Uint8Array(w * h * 4); rend.readRenderTargetPixels(rt, 0, 0, w, h, buf); rend.setRenderTarget(null); rend.setClearColor(cor, 1); rend.shadowMap.needsUpdate = sm; rt.dispose();
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
    }
    function placa(l) {
      const c = est.c, g = solta(o => { for (const s of [-1, 1]) o.bloco(0.16, 2.3, 0.16, c.viga, { x: s * 0.98, y: 1.15, base: c.viga2 }); o.bloco(2.5, 1.7, 0.12, c.movel, { y: 1.95, base: c.movel2 }).bloco(2.7, 0.14, 0.24, c.viga2, { y: 2.84 }); }, l.o.placa[0], l.o.placa[1], 0.3);
      const t = new T.Mesh(new T.PlaneGeometry(2.16, 1.4), nevoar(new T.MeshLambertMaterial({ map: retratinho(l) }))); t.position.set(0, 1.95, 0.075); t.receiveShadow = true; g.add(t); g.scale.setScalar(1.45); return g;
    }
    const mudas = {
      barco: l => { const g = solta(o => { Pecas.FORMAS.barco(o); }, -1.2, 6.6, 0.5, 0), y0 = -0.2; g.userData.passo = t => { g.position.y = y0 + Math.sin(t * 1.3) * 0.05; g.rotation.z = Math.sin(t * 1.1) * 0.04; }; return g; },
      guardasol: () => { const g = new T.Group(); g.add(solta(o => Pecas.FORMAS.guardasol(o), -6.6, 4.4, 0.4), solta(o => { o.bola(0.26, '#ff7f6c', { y: 0.26 }); o.bola(0.262, '#fff6e6', { y: 0.26, sx: 0.5 }); }, -5.2, 6, 0)); return g; },
      luz: l => { // dois fachos girando no alto do farol
        const g = new T.Group(), p = [], c = [], N = 14, L = 34; for (const s of [1, -1]) for (let j = 0; j < N; j++) { const a = j / N * 6.2832, b = (j + 1) / N * 6.2832, q = u => [s * L, Math.sin(u) * 3 - 2, Math.cos(u) * 3]; p.push(0, 0, 0, ...q(a), ...q(b)); c.push(1, 0.93, 0.66, 0.5, 1, 0.93, 0.66, 0, 1, 0.93, 0.66, 0); }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(c, 4));
        const m = new T.Mesh(geo, nevoar(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }))); m.renderOrder = 6; m.position.set(-l.meio[0], l.alto - 2.2, -l.meio[1]); g.add(m); g.userData.passo = t => { m.rotation.y = t * 0.55; }; return g; },
    };
    // casa pronta: malha, morador e mudança. Por fazer: vulto; só a próxima ganha placa
    function vestir(l, vez) {
      const p = l.pronta; if (l.m1 && !p) l.m1.visible = false; l.m2.visible = p; l.vulto.visible = !p; l.pele.material = vez ? matSombraVez : matSombra; l.vez = vez;
      if (p && !l.gente) { const [x, z, a] = l.o.morador; l.gente = solta(o => Pecas.boneco(o, 0, 0, a), x, z, 0, l.o.noMar ? chao(l.o.lugar[0] + x, l.o.lugar[1] + z) : 0); l.g.add(l.gente); if (l.o.muda) { l.muda = mudas[l.o.muda](l); l.g.add(l.muda); } }
      for (const q of ['gente', 'muda']) if (l[q]) l[q].visible = p; if (vez && !l.placa) l.g.add(l.placa = placa(l)); if (l.placa) { l.placa.visible = vez; if (l.o.noMar) l.placa.position.y = chao(l.o.lugar[0] + l.o.placa[0], l.o.lugar[1] + l.o.placa[1]) - 0.1; }
      sombra();
    }
    function beiraDoCaminho() { // os enfeites da região (regioes.js) viram uma malha só, e outra para as luzes: uma chamada de desenho cada
      const moldes = {}, junta = { corpo: [], luz: [] }, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), um = new T.Vector3(1, 1, 1), p = new T.Vector3();
      for (const [t, x, z, g] of R.enfeites || []) { const f = moldes[t] || (moldes[t] = Leve.comModo(1, O => { const o = new O(est); Pecas.FORMAS[t](o); return o.geos(); })); if (!f.corpo.boundingBox) f.corpo.computeBoundingBox();
        m4.compose(p.set(x + CX, chao(x, z) - f.corpo.boundingBox.min.y - 0.03, z + CZ), q.setFromEuler(e.set(0, g * G, 0)), um); for (const c of ['corpo', 'luz']) if (f[c]) junta[c].push(f[c].clone().applyMatrix4(m4)); }
      for (const c of ['corpo', 'luz']) { const gs = junta[c]; if (!gs.length) continue; const g = new T.BufferGeometry();
        for (const a of Object.keys(gs[0].attributes)) { const b = gs[0].attributes[a], v = new b.array.constructor(gs.reduce((n, x) => n + x.attributes[a].array.length, 0)); let o = 0; for (const x of gs) { v.set(x.attributes[a].array, o); o += x.attributes[a].array.length; } g.setAttribute(a, new T.BufferAttribute(v, b.itemSize, b.normalized)); }
        for (const x of gs) x.dispose(); const m = new T.Mesh(g, c === 'corpo' ? matSolido : matLuz); m.castShadow = m.receiveShadow = c === 'corpo'; mundo.add(m); }
      for (const f of Object.values(moldes)) for (const c of ['corpo', 'luz']) if (f[c]) f[c].dispose();
    }
    const prontas = () => reais.filter(l => l.pronta).length;
    function vestirTudo() { const v = lotes.find(l => !l.pronta); for (const l of lotes) vestir(l, l === v); ui.contador(prontas(), reais.length); }

    // ---------- o mundo em volta ----------
    let anima = null, cenario = null, uRecuo = null; W.extra = ({ U }) => { uRecuo = U.uRecuo; return null; };
    function montarMundo() { const antes = new Set(cena.children); anima = Cenario.montar(cena, M, { ...est, olhar: W.olhar, sol: { de: M.sol[2] } }, []); cenario = cena.children.filter(c => !antes.has(c)); }
    function soltarMundo() { for (const c of cenario) soltar(c); cenario = null; anima = null; }

    // ---------- câmera do mapa: a região inteira cabe na tela, em qualquer formato ----------
    const vista = { o: new T.Vector3(), a: new T.Vector3() };
    function enquadrar() {
      const w = innerWidth, h = innerHeight, m = ui.margens(w, h), P = []; for (const l of lotes) for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, l.alto]) P.push(new T.Vector3(l.g.position.x + x * l.meia[0], l.o.y + y, l.g.position.z + z * l.meia[1]));
      const c = new T.PerspectiveCamera(30, w / h, 0.5, 400), dir = new T.Vector3(Math.sin(0.3) * Math.cos(50 * G), Math.sin(50 * G), Math.cos(0.3) * Math.cos(50 * G)), a = P.reduce((s, p) => s.add(p), new T.Vector3()).multiplyScalar(1 / P.length); let d = 70;
      const alvo = { x0: -1 + 2 * m.esq / w, x1: 1 - 2 * m.dir / w, y0: -1 + 2 * m.baixo / h, y1: 1 - 2 * m.cima / h }, v = new T.Vector3(), dx = new T.Vector3(), dy = new T.Vector3();
      for (let n = 0; n < 24; n++) { c.position.copy(a).addScaledVector(dir, d); c.lookAt(a); c.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of P) { v.copy(p).project(c); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
        const k = Math.max((x1 - x0) / (alvo.x1 - alvo.x0), (y1 - y0) / (alvo.y1 - alvo.y0)), t = Math.tan(15 * G) * d; dx.setFromMatrixColumn(c.matrixWorld, 0); dy.setFromMatrixColumn(c.matrixWorld, 1); a.addScaledVector(dx, ((x0 + x1) - (alvo.x0 + alvo.x1)) / 2 * t * c.aspect).addScaledVector(dy, ((y0 + y1) - (alvo.y0 + alvo.y1)) / 2 * t); d = Math.min(240, d * mistura(1, k, 0.8)); } // 240 m: mais longe que isso a câmera passa do fim do mundo desenhado (a lente alcança 330 m)
      vista.o.copy(a).addScaledVector(dir, d); vista.a.copy(a);
    }
    const lente = f => { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
    function verMapa() { lente(30); cam.position.copy(vista.o); cam.lookAt(vista.a); }
    function naTela(l, v) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let j = 0; j < 8; j++) { v.set(l.g.position.x + (j & 1 ? 1 : -1) * l.meia[0], l.o.y + (j & 2 ? l.alto : 0), l.g.position.z + (j & 4 ? 1 : -1) * l.meia[1]).project(cam); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; }
    function rotulos() { const v = new T.Vector3(); cam.updateMatrixWorld(); ui.rotulos(modo !== 'mapa' || alt < 1 ? [] : reais.map(l => { v.set(l.g.position.x, l.o.y, l.g.position.z + l.meia[1]).project(cam); return { id: l.id, caixa: naTela(l, new T.Vector3()), x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, nome: l.o.nome, estado: l.pronta ? 'pronta' : l.vez ? 'vez' : 'depois', feitas: Regioes.comecada(R, l.o), pecas: l.pecas.length }; })); }

    // ---------- onde dá para pisar ----------
    const C = 0.5, X0 = -26, Z0 = -40, NX = 150, NZ = 150; let livre = null;
    function calcularChao() {
      livre = new Uint8Array(NX * NZ); const cheio = new Uint8Array(NX * NZ), v = [0, 1, 2].map(() => new T.Vector3());
      const poe = (x, z) => { const i = Math.floor((x - X0) / C), k = Math.floor((z - Z0) / C); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (i + a >= 0 && k + b >= 0 && i + a < NX && k + b < NZ) cheio[(k + b) * NX + i + a] = 1; };
      for (const l of lotes) { mundo.updateMatrixWorld(true); const g = l.d2, mt = l.m2.matrixWorld; for (let t = 0; t < g.i.length; t += 3) { v.forEach((q, j) => q.set(g.p[g.i[t + j] * 4], g.p[g.i[t + j] * 4 + 1], g.p[g.i[t + j] * 4 + 2]).applyMatrix4(mt)); const n = Math.min(40, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) / 0.35)); for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const p = a / n, q = b / n, r = 1 - p - q, y = v[0].y * p + v[1].y * q + v[2].y * r - l.o.y; if (y > 0.28 && y < 1.9) poe(v[0].x * p + v[1].x * q + v[2].x * r - CX, v[0].z * p + v[1].z * q + v[2].z * r - CZ); } } if (l.vez) poe(l.o.lugar[0] + l.o.placa[0], l.o.lugar[1] + l.o.placa[1]); }
      for (const [t, x, z, g] of R.enfeites || []) for (const s of t === 'cerca' ? [-0.8, 0, 0.8] : [0]) poe(x + Math.cos(g * G) * s, z - Math.sin(g * G) * s); // ninguém atravessa barril nem cerca
      for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const x = X0 + (i + 0.5) * C, z = Z0 + (k + 0.5) * C, h = chao(x, z); if (cheio[k * NX + i] || h < -0.12 || h > 4) continue; if (Math.max(Math.abs(chao(x + 0.5, z) - h), Math.abs(chao(x, z + 0.5) - h)) < 0.42) livre[k * NX + i] = 1; }
    }
    const cel = (x, z) => { const i = Math.floor((x - X0) / C), k = Math.floor((z - Z0) / C); return i < 0 || k < 0 || i >= NX || k >= NZ ? -1 : k * NX + i; }, meio = c => [X0 + (c % NX + 0.5) * C, Z0 + (Math.floor(c / NX) + 0.5) * C];
    const reta = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2); for (let j = 0; j <= n; j++) { const c = cel(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n); if (c < 0 || !livre[c]) return false; } return true; };
    function perto(x, z) { let m = -1, d = 1e9; for (let c = 0; c < livre.length; c++) if (livre[c]) { const [a, b] = meio(c), e = (a - x) ** 2 + (b - z) ** 2; if (e < d) { d = e; m = c; } } return m; }
    function caminho(de, ate) { // busca em largura com peso (A*) e depois estica a linha
      const a = livre[cel(...de)] ? cel(...de) : perto(...de), alcanca = new Float32Array(NX * NZ).fill(1e9), veio = new Int32Array(NX * NZ).fill(-1), b = perto(...ate); if (a < 0 || b < 0) return []; const [bx, bz] = meio(b), h = c => { const [x, z] = meio(c); return Math.hypot(x - bx, z - bz) / C; };
      const fila = [[h(a), a]]; alcanca[a] = 0; let melhor = a; const tira = () => { const t = fila[0], u = fila.pop(); if (fila.length) { fila[0] = u; let i = 0; for (;;) { let m = i; for (const j of [2 * i + 1, 2 * i + 2]) if (j < fila.length && fila[j][0] < fila[m][0]) m = j; if (m === i) break; [fila[i], fila[m]] = [fila[m], fila[i]]; i = m; } } return t; }, bota = x => { fila.push(x); let i = fila.length - 1; while (i && fila[(i - 1) >> 1][0] > fila[i][0]) { const j = (i - 1) >> 1; [fila[i], fila[j]] = [fila[j], fila[i]]; i = j; } };
      while (fila.length) { const [, c] = tira(); if (h(c) < h(melhor)) melhor = c; if (c === b) break; const i = c % NX; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const n = c + q + r * NX; if ((!q && !r) || i + q < 0 || i + q >= NX || n < 0 || n >= livre.length || !livre[n]) continue; if (q && r && (!livre[c + q] || !livre[c + r * NX])) continue; const g = alcanca[c] + Math.hypot(q, r); if (g < alcanca[n] - 1e-4) { alcanca[n] = g; veio[n] = c; bota([g + h(n), n]); } } }
      const p = []; for (let c = melhor; c >= 0; c = veio[c]) p.unshift(meio(c)); const s = [de]; let i = 0; while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !reta(p[i], p[j])) j--; s.push(p[j]); i = j; } return s.slice(1);
    }

    // ---------- passeio ----------
    const eu = { x: 0, z: 0, y: 0, giro: 0, incl: 0, rota: [], vel: 0, passo: 0, mexeu: -9, auto: true, volta: 1, indice: 0 }; let lotePerto = null;
    const distCasa = l => Math.hypot(Math.max(0, Math.abs(eu.x - l.o.lugar[0]) - l.meia[0]), Math.max(0, Math.abs(eu.z - l.o.lugar[1]) - l.meia[1]));
    function comecarPasseio(l) { const a = l ? frente(l) : R.rua[0]; eu.x = a[0]; eu.z = a[1]; if (!livre[cel(eu.x, eu.z)]) [eu.x, eu.z] = meio(perto(eu.x, eu.z)); eu.y = chao(eu.x, eu.z); eu.rota = []; eu.vel = 0; eu.auto = !l && !calmo; /* com movimento reduzido ninguém anda sozinho: a pessoa toca aonde quer ir */ eu.indice = l ? maisPerto(R.rua) : 0; eu.volta = 1; const v = l ? l.o.lugar : R.rua[1]; eu.giro = Math.atan2(v[0] - eu.x, v[1] - eu.z); eu.incl = inclBase(); }
    const inclBase = () => innerWidth < innerHeight ? 0.11 : 0.08; // em pé a tela é alta: com o olhar reto, metade dela era chão
    const maisPerto = ps => ps.reduce((m, p, j) => Math.hypot(p[0] - eu.x, p[1] - eu.z) < Math.hypot(ps[m][0] - eu.x, ps[m][1] - eu.z) ? j : m, 0);
    const frente = l => l.o.noMar ? [l.o.lugar[0] + l.meia[0] + 2.4, l.o.lugar[1] - 0.6] : [l.o.lugar[0] + 1, l.o.lugar[1] + l.meia[1] + 2.4];
    function andar(x, z) { eu.auto = false; eu.rota = caminho([eu.x, eu.z], [x, z]); return eu.rota.length > 0; }
    function passear(t, dt) {
      if (eu.auto && !eu.rota.length) { eu.indice += eu.volta; if (eu.indice >= R.rua.length || eu.indice < 0) { eu.volta *= -1; eu.indice += eu.volta * 2; } eu.rota = caminho([eu.x, eu.z], R.rua[eu.indice]); }
      let quer = 0; const alvo = eu.rota[0]; if (alvo) { const dx = alvo[0] - eu.x, dz = alvo[1] - eu.z, d = Math.hypot(dx, dz); if (d < 0.35) { eu.rota.shift(); } else { const rumo = Math.atan2(dx, dz); let olha = rumo, sobe = inclBase(); quer = eu.auto ? 1.5 : 2.3;
          if (eu.auto) { const l = lotes.reduce((m, q) => distCasa(q) < distCasa(m) ? q : m), e = curto(Math.atan2(l.o.lugar[0] - eu.x, l.o.lugar[1] - eu.z) - rumo), w = macio(1 - distCasa(l) / 13) * (0.5 + 0.5 * macio((distCasa(l) - 1) / 4)); if (Math.abs(e) < 2.1) { olha = rumo + entre(e, -1.1, 1.1) * w; sobe = Math.max(sobe, Math.atan2(l.o.y + l.alto * 0.55 - eu.y - OLHO, distCasa(l) + 3) * w); } } // perto de uma casa, olha para o meio dela
          if (t - eu.mexeu > 2.5) eu.giro += entre(curto(olha - eu.giro) * Math.min(1, dt * 1.6), -1.1 * dt, 1.1 * dt), eu.incl += (sobe - eu.incl) * Math.min(1, dt);
          const p = Math.min(d, eu.vel * dt), nx = eu.x + dx / d * p, nz = eu.z + dz / d * p; eu.x = nx; eu.z = nz; eu.passo += p; } }
      eu.vel += (quer - eu.vel) * Math.min(1, dt * 4); eu.y += (chao(eu.x, eu.z) - eu.y) * Math.min(1, dt * 8);

      const l = reais.reduce((m, q) => distCasa(q) < distCasa(m) ? q : m), q = distCasa(l) < (lotePerto === l ? 5.5 : 4.2) ? l : null; if (q !== lotePerto) { lotePerto = q; ui.perto(q); }
    }
    // ---------- a câmera sobe da rua até o mapa inteiro e desce de volta: alt vai de 0 (olho na rua) a 1 (mapa) ----------
    let alt = 1, altAlvo = 1; const sP = new T.Vector3(), sA = new T.Vector3();
    function camVoo() { // sobe quase reto primeiro, como um drone, e só então recua: assim não atravessa casa nem morro
      const b = calmo ? 0 : Math.sin(eu.passo * 4.2) * 0.022 * Math.min(1, eu.vel), fr = innerWidth < innerHeight ? 66 : 60, cg = Math.cos(eu.incl); if (alt >= 1) return verMapa();
      sP.set(eu.x + CX, eu.y + OLHO + b, eu.z + CZ); sA.set(sP.x + Math.sin(eu.giro) * cg * 14, sP.y + Math.sin(eu.incl) * 14, sP.z + Math.cos(eu.giro) * cg * 14); if (alt <= 0) { lente(fr); cam.position.copy(sP); return cam.lookAt(sA); }
      const e = macio(alt), sobe = 1 - (1 - e) ** 2, vai = e * e; cam.position.set(mistura(sP.x, vista.o.x, vai), mistura(sP.y, vista.o.y, sobe), mistura(sP.z, vista.o.z, vai)); lente(mistura(fr, 30, e)); cam.lookAt(sA.lerp(vista.a, e));
    }
    function voar(a) { if (modo === 'rua' || modo === 'mapa') altAlvo = entre(a, 0, 1); }
    function virar(m) { modo = m; if (m === 'rua') eu.mexeu = -9; ui.modo(m); lotePerto = null; ui.perto(null); } // a troca de botões acontece no meio da subida, sem cortar a imagem

    // ---------- alcance: perto a casa completa, no meio a simples, longe some na neblina; quem manda é o tempo de cada quadro (cidade-alcance.js) ----------
    const GAVETA = 'jc-teste:alcance', lembrado = () => { try { const v = +localStorage.getItem(GAVETA); return v > 0 ? { inicio: v } : {}; } catch { return {}; } }, lembrar = () => { try { localStorage.setItem(GAVETA, Math.round(alc.meta)); } catch {} };
    const alc = Alcance.criar(lembrado()), mem = { entrou: 0, saiu: 0 }, soSombra = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); let sombraSuja = false, tSombra = 0, falso = null;
    function trazer(l) { if (l.m1 || l.vindo) return; const s = l.vindo = {}; buscar(l, 1).then(d => { if (l.vindo !== s) return; l.vindo = null; l.d1 = d; l.mat1 = l.mat1 || nevoar(Leve.material(1)); l.m1 = Leve.malha(d, l.mat1); l.m1.castShadow = false; l.m1.visible = false; l.dentro.add(l.m1); mem.entrou++; }, () => { if (l.vindo === s) l.vindo = null; }); }
    function largar(l) { l.vindo = null; if (!l.m1) return; l.m1.removeFromParent(); l.m1.geometry.dispose(); l.m1 = l.d1 = null; mem.saiu++; }
    const longe = (l, x, y, z) => Math.hypot(Math.max(0, Math.abs(x - l.g.position.x) - l.meia[0]), Math.max(0, Math.abs(z - l.g.position.z) - l.meia[1]), Math.max(0, y - l.o.y - l.alto));
    function acertarNivel(dt) { // sem dt (troca de modo) vale na hora; com dt, a casa completa entra e sai em 0,7 s, ponto a ponto
      const voo = modo === 'rua' || modo === 'mapa', A = alc.valor, Aef = voo ? mistura(A, 1500, macio(alt / 0.45)) : 1e5, p = cam.position, r = modo === 'rua' && eu.vel > 0.2 && eu.rota[0]; uAlc.value.set(Aef * 0.6, Aef);
      let fx = 0, fz = 0; if (r) { const dx = r[0] - eu.x, dz = r[1] - eu.z, n = Math.hypot(dx, dz) || 1; fx = dx / n * eu.vel * 4; fz = dz / n * eu.vel * 4; } // onde a pessoa vai estar daqui a 4 segundos
      for (const l of lotes) {
        if (!l.m2) continue; const d = voo ? longe(l, p.x, p.y, p.z) : 0, dF = r ? Math.min(d, longe(l, p.x + fx, p.y, p.z + fz)) : d, s = voo && Alcance.some(d, Aef, l.some);
        if (s !== l.some) { l.some = s; l.g.visible = !s; sombraSuja = true; }
        if (voo && l.pronta && Alcance.guardar(dF, A, !!(l.m1 || l.vindo))) trazer(l); else if (!visita || visita.l !== l) largar(l); // a completa entra antes de a pessoa chegar e é solta quando fica para trás
        l.perto = voo && Alcance.perto(d, A, l.perto); const alvo = l.m1 && l.pronta && l.perto && !(visita && visita.l === l) ? 1 : 0, f = l.f = !l.m1 ? 0 : dt === undefined || calmo ? alvo : entre(alvo, (l.f || 0) - dt / 0.7, (l.f || 0) + dt / 0.7);
        if (l.m1) { l.m1.visible = f > 0; l.mat1.userData.uMeio.value = f - 1; l.mat1.userData.uAceso.value = l.mat.userData.uAceso.value; }
        l.m2.material = f >= 1 ? soSombra : l.mat; l.mat.userData.uMeio.value = f < 1 ? f : 0; // com a completa inteira à vista, a simples fica só para a sombra
      }
    }

    // ---------- pouso ----------
    let pouso = null; const poeira = new T.InstancedMesh(new T.IcosahedronGeometry(0.5, 1), nevoar(new T.MeshLambertMaterial({ color: R.poeira, transparent: true, opacity: 0.85 })), 26); poeira.visible = false; poeira.frustumCulled = false; mundo.add(poeira);
    const mt = new T.Matrix4(), qt = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3();
    function pousar(l, seg = 4) { // o roteiro foi escrito em 8 segundos; aqui ele corre em "seg"
      if (calmo) { l.pronta = true; vestirTudo(); return Promise.resolve(); }
      l.pronta = true; for (const q of lotes) vestir(q, false); l.vulto.visible = false; l.gente.visible = l.muda.visible = false; l.mat.userData.uAceso.value = 0; acertarNivel(); modo = 'pouso'; rotulos(); ui.modo('pouso'); ui.contador(prontas() - 1, reais.length);
      return new Promise(ok => { pouso = { l, t: 0, k: 8 / seg, ok, bateu: false, acendeu: false }; });
    }
    function passoPouso(dt) {
      const P = pouso, l = P.l; P.t += dt * P.k; const t = P.t, alto = 13; let y;
      if (t < 1.2) y = alto + 1.6 * macio(t / 1.2); else if (t < 4) { const u = (t - 1.2) / 2.8; y = (alto + 1.6) * (1 - macio(u)); } else { const u = t - 4; y = u < 0.5 ? Math.sin(u / 0.5 * Math.PI) * 0.32 : 0; }
      l.casa.position.y = y; const a = t > 4 && t < 4.35 ? Math.sin((t - 4) / 0.35 * Math.PI) * 0.05 : 0; l.casa.scale.set(1 + a, 1 - a, 1 + a); if (t < 4.6) sombra();
      // de cima da casa até o mapa inteiro
      const k = macio((t - 0.7) / 2.1), dir = v1.copy(vista.o).sub(vista.a).normalize(), r = Math.hypot(...l.meia) * (cam.aspect < 1 ? 1 / cam.aspect : 1); v2.set(l.g.position.x, l.o.y + alto + l.alto * 0.4, l.g.position.z).addScaledVector(dir, r * 4.1); lente(30); cam.position.lerpVectors(v2, vista.o, k); v2.set(l.g.position.x, l.o.y + alto + l.alto * 0.4, l.g.position.z).lerp(vista.a, k); cam.lookAt(v2);
      if (t > 2.4 && !P.falou) { P.falou = true; if (prontas() < reais.length) ui.fala(l.o.fala); }
      if (t >= 4 && !P.bateu) { P.bateu = true; Som.efeito('encaixar', { material: 'madeira' }); poeira.visible = true; }
      if (P.bateu) { const u = (t - 4) / 1.5; poeira.visible = u < 1; for (let j = 0; j < 26; j++) { const b = j / 26 * 6.2832, d = 1 + macio(Math.min(1, u * 1.4)) * 0.32, s = Math.max(0.001, (1 - u) * (0.9 + (j % 4) * 0.35)); poeira.setMatrixAt(j, mt.compose(v1.set(l.g.position.x + Math.cos(b) * l.meia[0] * d, Math.max(l.o.y, -0.2) + 0.3 + u * (0.7 + j % 3 * 0.4), l.g.position.z + Math.sin(b) * l.meia[1] * d), qt, v2.setScalar(s))); } poeira.instanceMatrix.needsUpdate = true; }
      if (t > 4.5) { l.mat.userData.uAceso.value = macio((t - 4.5) / 0.7); if (!P.acendeu) { P.acendeu = true; l.gente.visible = l.muda.visible = true; Som.efeito('etapa'); sombra(); } l.gente.position.x = l.o.morador[0] + (1 - macio((t - 4.5) / 1.4)) * 2.4; l.gente.position.y = (l.o.noMar ? chao(l.o.lugar[0] + l.gente.position.x, l.o.lugar[1] + l.o.morador[1]) : 0) + Math.abs(Math.sin((t - 4.5) * 7)) * 0.22 * (1 - macio((t - 5.4) / 0.5)); if (t < 6) sombra(); }
      if (t > 6.4 && !P.virou) { P.virou = true; vestirTudo(); acertarNivel(); }
      if (P.virou) { const v = lotes.find(q => q.vez); if (v && v.placa) v.placa.rotation.z = Math.sin((t - 6.4) * 7) * 0.07 * (1 - macio((t - 6.4) / 1.6)); }
      if (t >= 8) fimPouso();
    }
    function fimPouso() { const P = pouso; if (!P) return; pouso = null; P.l.casa.position.y = 0; P.l.casa.scale.setScalar(1); P.l.mat.userData.uAceso.value = 1; P.l.gente.position.set(P.l.o.morador[0], P.l.o.noMar ? chao(P.l.o.lugar[0] + P.l.o.morador[0], P.l.o.lugar[1] + P.l.o.morador[1]) : 0, P.l.o.morador[1]); poeira.visible = false; vestirTudo(); for (const l of lotes) if (l.placa) l.placa.rotation.z = 0; ui.fala(''); calcularChao(); irPara('mapa'); P.ok(); }

    // ---------- por dentro: a casa inteira, peça por peça, só enquanto a pessoa está nela ----------
    let visita = null, ocupado = false; const tempos = [];
    async function montarInterior(l) {
      const J = { mapa: new Map(), chave: Motor.chave, est: { ...est, agua: l.agua || [] } }, g = new T.Group(), mats = { corpo: est.material(), luz: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), vidro: new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide }) }, cache = new Map(); let a = performance.now();
      if (l.o.mapa === 'cais' || l.o.noMar) { const m = Pecas.MAPAS.find(q => q.id === l.o.mapa); J.est.agua = m.agua || []; J.area = m.area; }
      const agua = new Set(J.est.agua.map(c => c.join())), moldes = new Map();
      const montar = geos => { const h = new T.Group(); for (const c of ['corpo', 'luz', 'vidro']) if (geos[c]) { const m = new T.Mesh(geos[c], mats[c]); m.castShadow = m.receiveShadow = c === 'corpo'; h.add(m); } return h; };
      const molde = (t, m = 0) => { const k = t + ',' + m; if (!moldes.has(k)) { const o = new Pecas.Obra(Pecas.comAcabamento(est, m)); o.mexendo = true; Pecas.FORMAS[t](o); moldes.set(k, o.aberta()); } return moldes.get(k); };
      J.abre = Abre.criar({ mapa: J.mapa, chave: Motor.chave, molde, montar, soltar: (p, h) => { for (const o of p.obj.children) o.visible = false; p.obj.add(h); }, assentar: (p, h) => { p.obj.remove(h); for (const o of p.obj.children) o.visible = true; }, sombra, parado: calmo, som: (nome, p) => Som.efeito(p.t === 'shoji' ? 'correr' : nome) });
      for (const p of l.pecas) {
        const k = p.t + ',' + (p.m || 0); if (!cache.has(k)) { const o = new Pecas.Obra(Pecas.comAcabamento(est, p.m || 0)); Pecas.FORMAS[p.t](o); cache.set(k, o.geos()); if (performance.now() - a > 12) { await espera(0); a = performance.now(); } }
        const h = montar(cache.get(k));
        h.position.set(...Leve.lugar(p, agua)); h.rotation.y = p.r * Math.PI / 2; const n = { ...p, obj: h }; J.mapa.set(Motor.chave(n), n); g.add(h);
      }
      g.updateMatrixWorld(true); const alt = Cenario.altura; Cenario.altura = () => 0; let anda = null; try { anda = Caminhada.planeja(J, T, { minimo: 12, maximo: 60 }); } finally { Cenario.altura = alt; } // o caminho é calculado como se a casa estivesse sozinha num terreno plano
      return { g, anda, J, mats, moldes, cache, portas: new Map() };
    }
    // erro no meio de entrar ou sair não pode deixar a tela preta por cima de tudo: desfaz o que der, avisa, e se a região ficou pela metade abre de novo
    async function entrar(l, o) { const pouco = { soltou: false }; try { return await entrarMesmo(l, o, pouco); } catch (e) { console.error(e); aproxima = null; if (pouco.soltou || visita) return recarrega(); parada = false; ocupado = false; ui.escuro(false); ui.fala('Não deu para entrar nesta casa agora. Tente de novo.'); return false; } }
    async function sair() { try { return await sairMesmo(); } catch (e) { console.error(e); return recarrega(); } }
    function recarrega() { ui.escuro(false); ui.fala('Algo deu errado aqui. Abrindo a região de novo.'); setTimeout(() => location.reload(), 1400); return false; }
    async function entrarMesmo(l, { descarregar = false } = {}, pouco) {
      if (ocupado || visita || !l.pronta) return false; ocupado = true; const t0 = performance.now(), volta = { modo, eu: { ...eu, rota: [], auto: false } }; Som.efeito('abrir'); ui.escuro(true); aproxima = { l, t: 0 }; await espera(calmo ? 60 : 340); aproxima = null; parada = true;
      const t1 = performance.now(), I = await montarInterior(l); if (descarregar) { pouco.soltou = true; soltarMundo(); for (const q of lotes) { soltar(q.g); q.g = new T.Group(); for (const c of ['gente', 'muda', 'placa']) q[c] = null; q.d1 = q.d2 = q.m1 = q.m2 = q.vindo = null; } }
      if (descarregar) { const h = new T.Group(); h.position.set(l.o.lugar[0] + CX, l.o.y, l.o.lugar[1] + CZ); h.rotation.y = l.o.giro * Math.PI / 2; I.g.position.set(-l.meio[0], 0, -l.meio[1]); h.add(I.g); cena.add(h); I.raiz = h; } else { l.dentro.add(I.g); if (l.m1) l.m1.visible = false; l.m2.visible = false; if (l.gente) l.gente.visible = false; I.raiz = I.g; }
      I.g.updateMatrixWorld(true); lotePerto = null; visita = { l, I, volta, descarregar, t: 0, giro: 0, incl: 0, mexeu: -9 }; sombraEm(l.o.lugar[0] + CX, l.o.y, l.o.lugar[1] + CZ, Math.hypot(...l.meia) + 2); modo = 'dentro'; rotulos(); ui.modo('dentro', l); parada = false; await quadroSeguinte(); await quadroSeguinte(); const t2 = performance.now(); ui.escuro(false); tempos.push({ entrar: Math.round(t2 - t0), montar: Math.round(t2 - t1) }); ocupado = false; return true;
    }
    async function sairMesmo() {
      if (ocupado || !visita) return false; ocupado = true; const t0 = performance.now(), V = visita; Som.efeito('fechar'); ui.escuro(true); await espera(calmo ? 60 : 260); parada = true; visita = null;
      V.I.J.abre.fecharTudo({ ja: true }); for (const { fixo, folhas } of V.I.moldes.values()) for (const q of [fixo, ...folhas.map(f => f.geos)]) for (const x of Object.values(q)) if (x && x.isBufferGeometry) x.dispose(); // folhas de porta e janela que abriram
      soltar(V.I.raiz); for (const m of Object.values(V.I.mats)) m.dispose(); for (const m of V.I.portas.values()) m.forEach(q => q.dispose()); V.I.J.mapa.clear();
      if (V.descarregar) { montarMundo(); await carregarCasas(); vestirTudo(); }
      sombraEm(...R_MEIO, R_RAIO); vestirTudo(); Object.assign(eu, V.volta.eu); lotePerto = null; irPara(V.volta.modo === 'rua' ? 'rua' : 'mapa'); parada = false; await quadroSeguinte(); await quadroSeguinte(); ui.escuro(false); tempos[tempos.length - 1].sair = Math.round(performance.now() - t0); ocupado = false; return true;
    }
    function passoDentro(t, dt) {
      const V = visita, A = V.I.anda; lente(innerWidth < innerHeight ? 78 : 62); let o, a;
      if (A) { V.t = Math.min(A.dur, V.t + dt); const p = A.pose(V.t); o = p.o; a = p.a; V.I.J.abre.caminhada(p.abre); for (const [q, op] of p.portas) abrirPorta(V.I, q, op); if (V.t >= A.dur && !V.fim) { V.fim = true; ui.fimVisita(); } }
      else { const b = V.l.d1 ? V.l.d1.caixa : null; o = [V.l.meio[0], 1.9, V.l.meio[1]]; a = [o[0] + Math.sin(t * 0.25), 1.8, o[2] + Math.cos(t * 0.25)]; if (!V.fim) { V.fim = true; ui.fimVisita(); } }
      if (t - V.mexeu > 2.5) { V.giro *= Math.exp(-dt * 1.4); V.incl *= Math.exp(-dt * 1.4); }
      const g = Math.atan2(a[0] - o[0], a[2] - o[2]) + V.giro, e = entre(a[1] - o[1] + V.incl, -1, 1); v1.set(...o); v2.set(o[0] + Math.sin(g), o[1] + e, o[2] + Math.cos(g)); V.I.g.localToWorld(v1); V.I.g.localToWorld(v2); cam.position.copy(v1); cam.lookAt(v2);
    }
    function abrirPorta(I, p, op) { let ms = I.portas.get(p); if (op >= 1 && !ms) return; if (!ms) { ms = p.obj.children.map(m => { const c = m.material.clone(); c.onBeforeCompile = m.material.onBeforeCompile; c.transparent = true; m.material = c; return c; }); I.portas.set(p, ms); } for (const m of ms) { m.opacity = op; m.depthWrite = op > 0.6; } p.obj.visible = op > 0.03; }

    // ---------- modos e toque ----------
    let modo = '', parada = true, aproxima = null, atualLote = null; const R_MEIO = [CX + 1, 0, CZ - 2], R_RAIO = 36;
    function irPara(m, l) {
      modo = m; if (m === 'rua') { if (l !== undefined) comecarPasseio(l); eu.mexeu = -9; alt = altAlvo = 0; } else for (const q of lotes) q.perto = false; if (m === 'mapa') { alt = altAlvo = 1; enquadrar(); } if (m === 'rua' || m === 'mapa') camVoo();
      if (uRecuo) uRecuo.value = 0; acertarNivel(); ui.modo(m); lotePerto = null; ui.perto(null); rotCheio = m === 'mapa'; rotulos(); if (m !== 'dentro') sombra();
    }
    const ray = new T.Raycaster(), cx = new T.Box3();
    function loteEm(x, y) { ray.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); let m = null, d = 1e9; for (const l of reais) { cx.min.set(l.g.position.x - l.meia[0], l.o.y, l.g.position.z - l.meia[1]); cx.max.set(l.g.position.x + l.meia[0], l.o.y + l.alto, l.g.position.z + l.meia[1]); const p = ray.ray.intersectBox(cx, v1); if (p && p.distanceTo(cam.position) < d) { d = p.distanceTo(cam.position); m = l; } } return m && { l: m, d }; }
    function chaoEm() { const o = ray.ray.origin, d = ray.ray.direction; for (let s = 0.5; s < 70; s += 0.25) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s; if (y <= Cenario.altura(x, z)) return [x - CX, z - CZ, s]; } return null; }
    let ap = null; const agora = () => performance.now() / 1000;
    const dedos = new Map(); let pin = null; const abertura = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; }; // dois dedos: abrir desce para a rua, fechar sobe para o mapa
    tela.addEventListener('webglcontextrestored', () => { sombra(); sombraSuja = true; }); // a placa de vídeo voltou sem a folha de sombra: sem isto a cidade ficava sem sombra nenhuma
    tela.addEventListener('wheel', e => { e.preventDefault(); voar(altAlvo + e.deltaY * 0.0012); }, { passive: false });
    tela.addEventListener('pointerdown', e => { dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dedos.size === 2) { ap = null; pin = { d: abertura(), a: altAlvo }; return; } if (!e.isPrimary) return; ap = { x: e.clientX, y: e.clientY, ux: e.clientX, uy: e.clientY, arrasta: false }; try { tela.setPointerCapture(e.pointerId); } catch {} });
    tela.addEventListener('pointermove', e => { const dd = dedos.get(e.pointerId); if (dd) { dd.x = e.clientX; dd.y = e.clientY; } if (pin && dedos.size === 2) return voar(pin.a - Math.log2(abertura() / pin.d) * 0.55); if (!ap || !e.isPrimary) return; if (Math.hypot(e.clientX - ap.x, e.clientY - ap.y) > 8) ap.arrasta = true; const dx = e.clientX - ap.ux, dy = e.clientY - ap.uy, k = cam.fov * G / innerHeight * 1.15; ap.ux = e.clientX; ap.uy = e.clientY; if (!ap.arrasta) return; const q = modo === 'rua' ? eu : modo === 'dentro' ? visita : null; if (q) { q.giro += dx * k; q.incl = entre(q.incl + dy * k, -0.8, 0.8); q.mexeu = agora(); } });
    tela.addEventListener('pointerup', e => { dedos.delete(e.pointerId); pin = null; const a = ap; ap = null; if (!a || a.arrasta) return; if (modo === 'pouso') return fimPouso(); if (modo === 'mapa') { const q = loteEm(e.clientX, e.clientY); ui.escolheu(q ? q.l : null); } else if (modo === 'rua') { const q = loteEm(e.clientX, e.clientY), c = chaoEm(); if (q && (!c || q.d < c[2])) andar(...frente(q.l)); else if (c) andar(c[0], c[1]); } });
    tela.addEventListener('pointercancel', e => { dedos.delete(e.pointerId); pin = null; ap = null; });
    const teclas = new Set(); addEventListener('keydown', e => { teclas.add(e.key); if (e.key === 'Escape') { if (modo === 'pouso') fimPouso(); else if (modo === 'dentro') sair(); else if (modo === 'rua') voar(1); } }); addEventListener('keyup', e => teclas.delete(e.key)); addEventListener('blur', () => teclas.clear());
    function andarTeclas(dt) { const f = (teclas.has('ArrowUp') || teclas.has('w') ? 1 : 0) - (teclas.has('ArrowDown') || teclas.has('s') ? 1 : 0), g = (teclas.has('ArrowLeft') || teclas.has('a') ? 1 : 0) - (teclas.has('ArrowRight') || teclas.has('d') ? 1 : 0); if (g) { eu.giro += g * dt * 1.6; eu.mexeu = agora(); } if (f) { eu.auto = false; eu.rota = []; const x = eu.x + Math.sin(eu.giro) * f * dt * 2.6, z = eu.z + Math.cos(eu.giro) * f * dt * 2.6; if (livre[cel(x, z)]) { eu.x = x; eu.z = z; } else if (livre[cel(x, eu.z)]) eu.x = x; else if (livre[cel(eu.x, z)]) eu.z = z; eu.passo += dt * 2.6; } }

    function medidas() { rend.setPixelRatio(Math.min(devicePixelRatio, Cenario.nitidez())); rend.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); if (lotes[0].casa) { enquadrar(); if (modo === 'mapa') { verMapa(); rotulos(); } } }
    let ant = 0, antMs = 0, rotCheio = false; function quadro(ms) {
      requestAnimationFrame(quadro); const t = ms / 1000, dt = Math.min(0.1, t - ant), bruto = ms - antMs; ant = t; antMs = ms; if (parada) return;
      if (modo === 'rua' || modo === 'mapa') {
        if (alt !== altAlvo) { alt = calmo ? altAlvo : alt + entre(altAlvo - alt, -dt * 0.45, dt * 0.45); if (modo === 'mapa' ? alt < 0.3 : alt > 0.4) virar(modo === 'mapa' ? 'rua' : 'mapa'); }
        if (modo === 'rua') { andarTeclas(dt); if (!aproxima) passear(t, dt); if (!document.hidden) { const m = alc.meta; alc.quadro(falso ?? bruto); if (alc.meta !== m && falso == null) lembrar(); } } // só a rua mede: de cima tudo é simples e cabe
        if (!aproxima) camVoo(); acertarNivel(dt); const cheio = modo === 'mapa' && alt >= 1; if (cheio !== rotCheio) { rotCheio = cheio; rotulos(); }
        if (sombraSuja && t - tSombra > 1.2) { sombraSuja = false; tSombra = t; sombra(); } // casa que sumiu ou voltou muda a sombra, no máximo uma vez a cada 1,2 s
      } else if (modo === 'pouso') passoPouso(dt); else if (modo === 'dentro') passoDentro(t, dt);
      if (aproxima) { aproxima.t += dt; v1.set(aproxima.l.g.position.x, cam.position.y, aproxima.l.g.position.z); cam.position.lerp(v1, Math.min(1, dt * 0.9)); }
      if (modo === 'mapa') { const v = lotes.find(l => l.vez); if (v) matSombraVez.opacity = 0.72 + (calmo ? 0 : Math.sin(t * 2.2) * 0.12); }
      for (const l of lotes) if (l.muda && l.muda.visible && l.muda.userData.passo && !calmo) l.muda.userData.passo(t); if (anima) anima(t, cam); rend.render(cena, cam);
    }
    addEventListener('resize', medidas);

    const api = {
      lotes: reais, todos: lotes, R, rend, cena, cam, eu, tempos, irPara, voar, pousar, entrar, sair, andar, frente, fimPouso, alcance: alc, memoria: mem, get alt() { return alt; }, set tempoFalso(v) { falso = v; }, get modo() { return modo; }, get visita() { return visita; }, get perto() { return lotePerto; },
      pular: fimPouso, repetir() { if (visita) { visita.I.J.abre.fecharTudo({ ja: true }); visita.t = 0; visita.fim = false; } }, lote: id => reais.find(l => l.id === id),
      medir: () => ({ alcance: +alc.valor.toFixed(1), meta: +alc.meta.toFixed(1), quadroMs: +alc.media.toFixed(1), alt: +alt.toFixed(2), casas: lotes.filter(l => l.pronta && !l.some).length, completas: lotes.filter(l => l.m1).length, vistasCompletas: lotes.filter(l => l.m1 && l.m1.visible).length, entrou: mem.entrou, saiu: mem.saiu, tri: rend.info.render.triangles, ch: rend.info.render.calls, geo: rend.info.memory.geometries, tex: rend.info.memory.textures, prog: rend.info.programs.length, malhasMB: +(bytes(cena) / 1048576).toFixed(2), jsMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }),
      pronto: null, livre: (x, z) => !!livre[cel(x, z)],
    };
    api.pronto = (async () => { medidas(); montarMundo(); semear(); beiraDoCaminho(); await carregarCasas(); for (const l of lotes) l.pronta = !!l.o.ensaio || Regioes.pronta(R, l.o); sombraEm(...R_MEIO, R_RAIO); vestirTudo(); calcularChao(); comecarPasseio(null); medidas(); parada = false; requestAnimationFrame(quadro); return api; })();
    return api;
  }
  window.Cidade = { abrir, soltar };
})();
