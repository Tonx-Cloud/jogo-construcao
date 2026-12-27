// Cena, câmera, encaixe e regras de apoio. Os três estilos usam este mesmo motor.
(function () {
  const T = THREE, { S, H, F, R, Obra, FORMAS, PECAS, CATEGORIAS, CASA } = Pecas;
  const AREA = { i0: -2, i1: 5, k0: -2, k1: 5 };
  const CENTRO = new T.Vector3(3.6, 1.7, 2.7);
  const PAREDES = ['parede', 'porta', 'janela'];
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const toque = matchMedia('(pointer: coarse)').matches;
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- encaixe ----------
  const chaveBorda = (i, k, l, r) => r === 0 ? `e,z,${i},${k + 1},${l}` : r === 2 ? `e,z,${i},${k},${l}` : r === 1 ? `e,x,${i + 1},${k},${l}` : `e,x,${i},${k},${l}`;
  const ehBorda = t => PAREDES.includes(t) || t === 'cerca' || t === 'empena';
  function chave(p) {
    const { t, i, k, l, r } = p;
    if (ehBorda(t)) return chaveBorda(i, k, l, r);
    const g = { fundacao: 'c', degrau: 'c', piso: 'c', telhado: 't', pilar: 'p', chamine: 'h', tapete: 'g' }[t] || 'm';
    return `${g},${i},${k},${l}`;
  }
  const alturaNivel = l => F + l * H;
  function lugar(p) {
    const v = new T.Vector3((p.i + 0.5) * S, alturaNivel(p.l), (p.k + 0.5) * S);
    if (p.t === 'fundacao' || p.t === 'degrau') v.y = folgaChao;
    if (p.t === 'pilar') v.set(p.i * S, v.y, p.k * S);
    if (ehBorda(p.t)) { v.x += DIR[p.r][0]; v.z += DIR[p.r][1]; }
    return v;
  }
  const ALTURA_ALVO = { fundacao: F, degrau: 0.2, piso: 0, pilar: H / 2, parede: H / 2, porta: H / 2, janela: H / 2, cerca: 0.45, telhado: R / 2, empena: R / 2, chamine: 1.3, escada: H / 2, tapete: 0 };
  function alvo(p) {
    const v = lugar(p); v.y += ALTURA_ALVO[p.t] ?? 0.4;
    return v;
  }

  const obstaculos = [];
  let folgaChao = 0; // no Gibi a peça sobe um tico pro traço de baixo aparecer

  // devolve '' se a peça tem onde se apoiar, ou o motivo em português
  function faltaApoio(p, tem) {
    const { t, i, k, l, r } = p;
    const chao = (a, b, n) => { const q = tem(`c,${a},${b},${n}`); return q && q.t !== 'degrau'; };
    const paredeEm = (a, b, n, g) => { const q = tem(chaveBorda(a, b, n, g)); return q && PAREDES.includes(q.t); };
    if (t === 'fundacao') return '';
    if (t === 'degrau') return chao(i - DIR[r][0], k - DIR[r][1], 0) ? '' : 'o degrau precisa encostar numa fundação. Tente girar';
    if (ehBorda(t)) {
      const ladoI = i + DIR[r][0], ladoK = k + DIR[r][1];
      if (t === 'empena') return l > 0 && paredeEm(i, k, l - 1, r) ? '' : 'a lateral do telhado vai em cima de uma parede';
      if (chao(i, k, l) || chao(ladoI, ladoK, l) || (l > 0 && t !== 'cerca' && paredeEm(i, k, l - 1, r))) return '';
      return `falta fundação ou piso embaixo da ${t === 'cerca' ? 'cerca' : 'parede'}`;
    }
    if (t === 'pilar') return chao(i, k, l) || chao(i - 1, k, l) || chao(i, k - 1, l) || chao(i - 1, k - 1, l) || (l > 0 && tem(`p,${i},${k},${l - 1}`)) ? '' : 'falta fundação embaixo do pilar';
    if (t === 'piso' || t === 'telhado') {
      if (l < 1) return 'precisa de parede ou pilar embaixo';
      // parede só do lado da cumeeira não segura o telhado: ele ficaria voando
      for (let g = 0; g < 4; g++) if (paredeEm(i, k, l - 1, g) && !(t === 'telhado' && g === (r + 2) % 4)) return '';
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (tem(`p,${i + a},${k + b},${l - 1}`)) return '';
      if (t === 'piso') { for (const [a, b] of DIR) if (tem(`c,${i + a},${k + b},${l}`)) return ''; }
      else for (const g of [1, 2, 3]) { // emenda de lado com a mesma água, ou na cumeeira com a água oposta
        const [a, b] = DIR[(r + g) % 4], q = tem(`t,${i + a},${k + b},${l}`);
        if (q && q.r === (g === 2 ? (r + 2) % 4 : r)) return '';
      }
      return 'precisa de parede ou pilar embaixo';
    }
    if (t === 'chamine') return tem(`t,${i},${k},${l}`) ? '' : 'a chaminé vai em cima do telhado';
    return chao(i, k, l) ? '' : 'falta fundação ou piso embaixo';
  }
  function ocupado(p, tem) {
    const { t, i, k, l, r } = p;
    if (tem(chave(p))) return 'já tem peça nesse lugar';
    if (l === 0 && (t === 'fundacao' || t === 'degrau')) for (const [x, z, nome] of obstaculos) if (Math.floor(x / S) === i && Math.floor(z / S) === k) return nome;
    const telhadoAqui = 'tem um telhado no caminho';
    if (ehBorda(t) && t !== 'empena') {
      const q1 = tem(`t,${i},${k},${l}`), q2 = tem(`t,${i + DIR[r][0]},${k + DIR[r][1]},${l}`);
      if ((q1 && q1.r !== (r + 2) % 4) || (q2 && q2.r !== r)) return telhadoAqui;
    }
    if (t === 'pilar') for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (tem(`t,${i + a},${k + b},${l}`)) return telhadoAqui;
    if (t === 'telhado') {
      for (let g = 0; g < 4; g++) { const q = tem(chaveBorda(i, k, l, g)); if (q && q.t !== 'empena' && g !== (r + 2) % 4) return 'tem uma parede no caminho'; }
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (tem(`p,${i + a},${k + b},${l}`)) return 'tem um pilar no caminho';
      if (tem(`m,${i},${k},${l}`)) return 'tem um móvel no caminho';
    }
    if ((t === 'piso' || t === 'telhado') && tem(`m,${i},${k},${l - 1}`)?.t === 'escada') return 'a escada precisa desse vão livre';
    if (t === 'escada' && (tem(`c,${i},${k},${l + 1}`) || tem(`t,${i},${k},${l + 1}`))) return 'não tem vão livre em cima pra escada';
    if (ALTURA_ALVO[t] === undefined && tem(`t,${i},${k},${l}`)) return telhadoAqui;
    return '';
  }

  // ---------- jogo ----------
  function criar(est) {
    obstaculos.push([...Pecas.PAISAGEM.boneco, 'o morador está nesse lugar']);
    if (est.temPoste) obstaculos.push([...Pecas.PAISAGEM.poste, 'tem um poste nesse lugar']);
    const tela = document.getElementById('tela');
    folgaChao = est.contorno ? 0.03 : 0;
    const rend = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
    rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFShadowMap;
    rend.toneMapping = est.tons ?? T.NoToneMapping;
    const cena = new T.Scene();
    const cam = new T.PerspectiveCamera(30, 1, 1, 160);
    est.ambiente(cena);

    const sol = new T.DirectionalLight(est.sol.cor, est.sol.forca);
    sol.position.copy(CENTRO).add(new T.Vector3(...est.sol.de));
    sol.target.position.copy(CENTRO); sol.castShadow = true;
    sol.shadow.mapSize.setScalar(toque ? 1024 : 2048);
    Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
    sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.05; sol.shadow.radius = 3;
    cena.add(sol, sol.target);
    // a sombra só é refeita quando a construção muda: poupa bastante no celular
    rend.shadowMap.autoUpdate = false;
    const mudouSombra = () => { rend.shadowMap.needsUpdate = true; };

    const material = est.material();
    const matLuz = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const matTraco = est.contorno && new T.ShaderMaterial({
      side: T.BackSide, uniforms: { cor: { value: new T.Color(est.contorno.cor) }, larg: { value: est.contorno.largura } },
      vertexShader: 'attribute vec3 suave; uniform float larg; void main(){ vec4 a = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*suave); a.xyz += n*larg*clamp(-a.z,8.,30.); gl_Position = projectionMatrix*a; }',
      fragmentShader: 'uniform vec3 cor; void main(){ gl_FragColor = vec4(cor,1.); \n#include <colorspace_fragment>\n }',
    });
    const texBrilho = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.35, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
    })();
    const matBrilho = new T.SpriteMaterial({ map: texBrilho, color: est.corBrilho || '#ffb454', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 });

    function montar(geos) {
      const g = new T.Group();
      if (geos.corpo) {
        const m = new T.Mesh(geos.corpo, material); m.castShadow = m.receiveShadow = true; g.add(m);
        if (matTraco) g.add(new T.Mesh(geos.corpo, matTraco));
      }
      if (geos.luz) g.add(new T.Mesh(geos.luz, matLuz));
      for (const [x, y, z, t] of geos.brilhos) { const s = new T.Sprite(matBrilho); s.position.set(x, y, z); s.scale.setScalar(t); g.add(s); }
      return g;
    }
    const cache = {};
    const geosDe = t => cache[t] || (cache[t] = (() => { const o = new Obra(est); (est.formas?.[t] || FORMAS[t])(o); return o.geos(); })());

    const cenario = new Obra(est); est.cenario(cenario); cena.add(montar(cenario.geos()));

    // malha de pontinhos que aparece só na hora de construir
    const pts = [];
    for (let i = AREA.i0; i <= AREA.i1 + 1; i++) for (let k = AREA.k0; k <= AREA.k1 + 1; k++) { const g = new T.CircleGeometry(0.075, 12); g.rotateX(-Math.PI / 2); g.translate(i * S, 0.03, k * S); pts.push(g); }
    const malha = new T.Mesh(T.mergeGeometries(pts), new T.MeshBasicMaterial({ color: est.corMalha || '#ffffff', transparent: true, opacity: 0.75, depthWrite: false }));
    cena.add(malha);

    const mapa = new Map(); // chave -> peça
    const casa = new T.Group(); cena.add(casa);
    const historico = [];
    let telhadoVisivel = true, versao = 0;
    const tem = c => mapa.get(c);
    const ehTelhado = t => t === 'telhado' || t === 'empena' || t === 'chamine';

    function incluir(p, animar) {
      const g = montar(geosDe(p.t));
      g.position.copy(lugar(p)); g.rotation.y = p.r * Math.PI / 2; g.userData.peca = p;
      p.obj = g; mapa.set(chave(p), p); casa.add(g); versao++;
      if (ehTelhado(p.t)) g.visible = telhadoVisivel;
      if (animar && !semMovimento) p.nasceu = performance.now();
      mudouSombra();
    }
    function excluir(p) { mapa.delete(chave(p)); casa.remove(p.obj); versao++; mudouSombra(); }

    // peças que ficariam no ar se "fora" sumisse (parte da fundação e vai subindo)
    function soltasSem(fora) {
      const firmes = new Map(), resto = new Set([...mapa.values()].filter(p => p !== fora));
      for (let mudou = true; mudou;) {
        mudou = false;
        for (const p of resto) if (!faltaApoio(p, c => firmes.get(c))) { firmes.set(chave(p), p); resto.delete(p); mudou = true; }
      }
      return [...resto];
    }

    // ---------- casa guardada no aparelho ----------
    const GUARDA = 'jogo-construcao:casa:1';
    const lista = () => [...mapa.values()].map(p => [p.t, p.i, p.k, p.l, p.r]);
    function guardar() { try { localStorage.setItem(GUARDA, JSON.stringify(lista())); return true; } catch { return false; } } // aba anônima ou sem espaço
    function guardada() {
      try {
        const c = JSON.parse(localStorage.getItem(GUARDA));
        return Array.isArray(c) && c.every(p => Array.isArray(p) && PECAS[p[0]] && p.slice(1).length === 4 && p.slice(1).every(Number.isInteger)) ? c : null;
      } catch { return null; }
    }
    function trocarCasa(nova) {
      for (const p of [...mapa.values()]) excluir(p);
      for (const [t, i, k, l, r] of nova) incluir({ t, i, k, l, r });
    }
    trocarCasa(guardada() || CASA);
    const semApoio = soltasSem(null).map(p => p.t);

    // ---------- fantasma ----------
    const matFantasma = new T.MeshLambertMaterial({ transparent: true, opacity: 0.68, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const fantasma = new T.Group(); fantasma.visible = false; cena.add(fantasma);
    const VERDE = new T.Color(est.verde || '#39d66b'), VERM = new T.Color(est.vermelho || '#ff3b3b');
    let escolhida = null, giro = 0, prev = null, tirando = false, marcada = null, tipoFantasma = null;
    const ponteiro = new T.Vector2(0, 0); let temPonteiro = false;
    const ouvintes = [];
    const estado = () => ({ escolhida, giro, prev, tirando, marcada, telhadoVisivel, podeDesfazer: historico.length > 0, toque });
    const avisar = extra => ouvintes.forEach(f => f({ ...estado(), ...extra }));

    function vestir(t) {
      if (tipoFantasma === t) return; tipoFantasma = t; fantasma.clear();
      const g = geosDe(t);
      for (const geo of [g.corpo, g.luz]) if (geo) { const m = new T.Mesh(geo, matFantasma); m.renderOrder = 5; fantasma.add(m); }
    }
    function mostrar() {
      fantasma.visible = !!(escolhida && prev);
      malha.visible = !!escolhida;
      if (!fantasma.visible) return;
      vestir(escolhida);
      fantasma.position.copy(lugar(prev)); fantasma.rotation.y = prev.r * Math.PI / 2;
      fantasma.scale.setScalar(prev.ok ? 1 : 1.015);
      const c = prev.ok ? VERDE : VERM; matFantasma.color.copy(c); matFantasma.emissive.copy(c).multiplyScalar(0.35);
    }

    const ray = new T.Raycaster(), planoChao = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const v1 = new T.Vector3();
    const naTela = p => { v1.copy(alvo(p)).project(cam); return [(v1.x + 1) / 2 * innerWidth, (1 - v1.y) / 2 * innerHeight]; };
    const niveis = t => t === 'fundacao' || t === 'degrau' ? [0] : t === 'piso' || t === 'telhado' || t === 'empena' || t === 'chamine' ? [1, 2, 3] : [0, 1, 2];
    function avaliar(p) {
      p.motivo = ocupado(p, tem) || faltaApoio(p, tem); p.ok = !p.motivo; return p;
    }
    function escondida(p) {
      const a = alvo(p), d = a.distanceTo(cam.position); ray.set(cam.position, a.sub(cam.position).normalize()); ray.far = d - 0.7;
      const h = ray.intersectObjects(casa.children.filter(o => o.visible).map(o => o.children[0]), false).length; ray.far = Infinity; return h > 0;
    }
    function procurar(sugerir) {
      if (!escolhida) { prev = null; return; }
      const t = escolhida, px = (ponteiro.x + 1) / 2 * innerWidth, py = (1 - ponteiro.y) / 2 * innerHeight;
      cam.updateMatrixWorld(); casa.updateMatrixWorld(true); // na abertura nada foi desenhado ainda e o raio não acharia a casa
      const dist = cam.position.distanceTo(CENTRO), celPx = S * innerHeight / (2 * dist * Math.tan(cam.fov * Math.PI / 360));
      const borda = ehBorda(t);
      const livres = [];
      let melhor = null, nota = 1e9, perto = null, notaPerto = 1e9;
      for (const l of niveis(t)) for (let i = AREA.i0; i <= AREA.i1 + (t === 'pilar' ? 1 : 0); i++) for (let k = AREA.k0; k <= AREA.k1 + (t === 'pilar' ? 1 : 0); k++)
        for (const r of borda ? [0, 1, 2, 3] : [giro]) {
          const p = { t, i, k, l, r };
          const falta = faltaApoio(p, tem); if (falta) continue; // sem apoio nem disputa o ímã
          const [x, y] = naTela(p);
          let n = Math.hypot(x - px, y - py) / celPx + alvo(p).distanceTo(cam.position) * 0.012;
          if (borda && r !== giro) n += 0.45 + ((r - giro + 4) % 4) * 0.01;
          if (ocupado(p, tem)) { if (n < notaPerto) { notaPerto = n; perto = p; } } else livres.push([n, p]);
        }
      const limite = 1.15 + dist * 0.012;
      // entre as vagas livres mais próximas, fica com a primeira que não esteja escondida atrás da casa
      livres.sort((a, b) => a[0] - b[0]);
      if (livres.length) { [nota, melhor] = livres.slice(0, 8).find(([n, p]) => n < limite + (sugerir ? 3 : 0) && !escondida(p)) || (sugerir && livres.find(([, p]) => !escondida(p))) || livres[0]; if (sugerir) nota = 0; }
      // vaga livre ganha da ocupada, a não ser que o ponteiro esteja bem em cima da ocupada
      if (melhor && nota < limite && !(perto && notaPerto < nota - 0.75)) prev = avaliar(melhor);
      else if (perto && notaPerto < limite) prev = avaliar(perto);
      else {
        ray.setFromCamera(ponteiro, cam);
        if (!ray.ray.intersectPlane(planoChao, v1)) { mostrar(); return; }
        const lim = (n, a, b) => Math.max(a, Math.min(b, n));
        const p = { t, i: lim(Math.floor(v1.x / S), AREA.i0, AREA.i1), k: lim(Math.floor(v1.z / S), AREA.k0, AREA.k1), l: niveis(t)[0], r: giro };
        prev = avaliar(p);
      }
    }

    const matMarca = new T.MeshBasicMaterial({ color: VERM, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const marca = new T.Group(); cena.add(marca);
    function marcar(p) {
      marcada = p; marca.clear(); if (!p) return;
      const g = geosDe(p.t); for (const geo of [g.corpo, g.luz]) if (geo) marca.add(new T.Mesh(geo, matMarca));
      marca.position.copy(p.obj.position); marca.rotation.copy(p.obj.rotation);
    }
    function pecaNoPonteiro() {
      ray.setFromCamera(ponteiro, cam);
      const alvos = casa.children.filter(o => o.visible).map(o => o.children[0]);
      const h = ray.intersectObjects(alvos, false)[0];
      return h ? h.object.parent.userData.peca : null;
    }

    const api = {
      est, PECAS, CATEGORIAS, toque, estado,
      ouvir(f) { ouvintes.push(f); f(estado()); },
      escolher(t) {
        tirando = false; marcar(null); escolhida = escolhida === t ? null : t;
        const sugerir = !temPonteiro || toque;
        if (sugerir) { ponteiro.copy(centroLivre()); if (t === 'fundacao' || t === 'degrau') ponteiro.y -= 0.24; }
        procurar(sugerir); mostrar(); avisar();
      },
      cancelar() { escolhida = null; prev = null; tirando = false; marcar(null); mostrar(); avisar(); },
      girar() { if (!escolhida) return; giro = (giro + 1) % 4; procurar(!temPonteiro); mostrar(); avisar(); },
      colocar() {
        if (tirando) return api.tirarMarcada();
        if (!escolhida || !prev || !prev.ok) return avisar({ tremer: true });
        const p = { t: prev.t, i: prev.i, k: prev.k, l: prev.l, r: prev.r };
        incluir(p, true); historico.push({ pos: p }); const salvou = guardar();
        procurar(!temPonteiro); mostrar(); avisar(salvou ? {} : { erro: 'Peça colocada, mas este navegador não deixou salvar.' });
      },
      modoTirar() { const v = !tirando; escolhida = null; prev = null; tirando = v; marcar(null); mostrar(); avisar(); },
      tirarMarcada() {
        if (!marcada) return avisar({ tremer: true });
        const soltas = soltasSem(marcada);
        if (soltas.length) return avisar({ tremer: true, erro: `Tem peça apoiada aqui (${PECAS[soltas[0].t].toLowerCase()}). Tire essa primeiro.` });
        const p = marcada; excluir(p); historico.push({ tirou: p }); guardar(); marcar(null); avisar();
      },
      desfazer() {
        const h = historico.pop(); if (!h) return;
        if (h.trocou) trocarCasa(h.trocou); else if (h.pos) excluir(h.pos); else incluir(h.tirou, true);
        guardar();
        marcar(null); procurar(!temPonteiro); mostrar(); avisar();
      },
      recomecar(vazio) {
        historico.push({ trocou: lista() }); trocarCasa(vazio ? [] : CASA); guardar();
        api.cancelar();
      },
      telhado() {
        telhadoVisivel = !telhadoVisivel;
        for (const p of mapa.values()) if (ehTelhado(p.t)) p.obj.visible = telhadoVisivel;
        mudouSombra(); avisar();
      },
      miniaturas: {},
      // usado só para conferir o desempenho e as regras durante os testes
      medir() { return { chamadas: rend.info.render.calls, triangulos: rend.info.render.triangles, pecas: mapa.size, semApoio, pr: rend.getPixelRatio() }; },
      _: { cam, rend, cena, mapa, naTela, get controles() { return controles; }, desenhar: () => rend.render(cena, cam) },
    };

    // ---------- miniaturas ----------
    (function () {
      const lado = 176, c2 = new T.PerspectiveCamera(24, 1, 0.1, 50), mini = new T.Scene();
      est.luzMini ? est.luzMini(mini) : (mini.add(new T.HemisphereLight('#fff', '#b9b4c8', 2)), (() => { const d = new T.DirectionalLight('#fff', 2.4); d.position.set(3, 5, 4); mini.add(d); })());
      rend.setPixelRatio(1); rend.setSize(lado, lado, false); rend.setClearColor(0, 0);
      const alfa = document.createElement('canvas'); alfa.width = alfa.height = lado; const x = alfa.getContext('2d', { willReadFrequently: true });
      const alvoRT = new T.WebGLRenderTarget(lado, lado, { samples: 4, colorSpace: T.SRGBColorSpace }), buf = new Uint8Array(lado * lado * 4);
      if (matTraco) matTraco.uniforms.larg.value *= 2;
      for (const t of Object.keys(PECAS)) {
        const g = montar(geosDe(t)); g.children.filter(o => o.isSprite).forEach(o => g.remove(o)); g.traverse(o => { o.receiveShadow = false; }); mini.add(g);
        const e = new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere());
        c2.position.copy(e.center).add(new T.Vector3(0.75, 0.6, 1).normalize().multiplyScalar(e.radius / Math.sin(12 * Math.PI / 180) * 0.93)); c2.lookAt(e.center);
        rend.setRenderTarget(alvoRT); rend.clear(); rend.render(mini, c2);
        rend.readRenderTargetPixels(alvoRT, 0, 0, lado, lado, buf);
        const im = x.createImageData(lado, lado);
        for (let y = 0; y < lado; y++) im.data.set(buf.subarray((lado - 1 - y) * lado * 4, (lado - y) * lado * 4), y * lado * 4);
        x.putImageData(im, 0, 0); api.miniaturas[t] = alfa.toDataURL(); mini.remove(g);
      }
      rend.setRenderTarget(null); alvoRT.dispose();
      if (matTraco) matTraco.uniforms.larg.value /= 2;
    })();

    // ---------- câmera ----------
    const controles = new T.OrbitControls(cam, tela);
    controles.enableDamping = true; controles.dampingFactor = 0.08; controles.maxPolarAngle = 1.42; controles.minPolarAngle = 0.25; controles.enablePan = false;
    controles.target.copy(CENTRO);
    let margens = { cima: 0, baixo: 0, esq: 0, dir: 0 };
    let ultimaDist = 0;
    function medidas() {
      const w = innerWidth, h = innerHeight; margens = { cima: 0, baixo: 0, esq: 0, dir: 0, ...(est.margens ? est.margens(w, h) : {}) };
      rend.setPixelRatio(Math.min(devicePixelRatio, 2)); rend.setSize(w, h);
      cam.aspect = w / h;
      cam.setViewOffset(w, h, (margens.dir - margens.esq) / 2, (margens.baixo - margens.cima) / 2, w, h);
      const tan = Math.tan(cam.fov * Math.PI / 360), lh = (h - margens.cima - margens.baixo) / h, lw = (w - margens.esq - margens.dir) / w;
      const d = Math.max(4.3 / (tan * lh), 5.9 / (tan * cam.aspect * lw));
      const dir = cam.position.lengthSq() ? cam.position.clone().sub(CENTRO) : new T.Vector3(...est.olhar);
      const prop = ultimaDist ? dir.length() / ultimaDist : 1; ultimaDist = d;
      cam.position.copy(CENTRO).add(dir.normalize().multiplyScalar(d * prop));
      controles.minDistance = d * 0.4; controles.maxDistance = d * 1.6; controles.update();
      mudouSombra();
    }
    function centroLivre() {
      const w = innerWidth, h = innerHeight;
      return new T.Vector2((margens.esq + (w - margens.dir)) / w - 1, 1 - (margens.cima + (h - margens.baixo) * 1.0) / h);
    }
    addEventListener('resize', medidas); medidas();

    // ---------- entrada ----------
    let apertou = null, pendente = false;
    const ler = e => { ponteiro.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); temPonteiro = true; };
    tela.addEventListener('pointerdown', e => { apertou = apertou || !e.isPrimary ? 'gesto' : { x: e.clientX, y: e.clientY }; });
    addEventListener('pointercancel', () => { apertou = null; });
    tela.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      ler(e); pendente = true;
    });
    addEventListener('pointerup', e => {
      const a = apertou; if (e.isPrimary) apertou = null;
      if (!a || a === 'gesto' || e.target !== tela || e.button > 0 || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 8) return;
      ler(e); const mouse = e.pointerType === 'mouse';
      if (tirando) {
        const p = pecaNoPonteiro(); marcar(p); avisar();
        if (mouse && p) api.tirarMarcada();
      } else if (escolhida) {
        procurar(); mostrar(); avisar();
        if (mouse) api.colocar();
      }
    });
    addEventListener('keydown', e => {
      if (e.key === 'r' || e.key === 'R') { if (!e.ctrlKey) api.girar(); }
      else if (e.key === 'Escape') api.cancelar();
      else if (e.key === 'x' || e.key === 'X') api.modoTirar();
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); api.desfazer(); }
    });

    // ---------- quadro a quadro ----------
    const anima = est.animar && est.animar(cena, casa);
    function quadro(agora) {
      if (pendente) {
        pendente = false;
        if (tirando) { const p = pecaNoPonteiro(); if (p !== marcada) { marcar(p); avisar(); } }
        else if (escolhida) { const a = prev && chave(prev) + prev.r + prev.ok; procurar(); mostrar(); if (a !== (prev && chave(prev) + prev.r + prev.ok)) avisar(); }
      }
      for (const p of mapa.values()) if (p.nasceu) {
        const x = Math.min(1, (agora - p.nasceu) / 320), q = 1 - Math.pow(1 - x, 3), pulo = Math.sin(x * Math.PI) * 0.14;
        p.obj.scale.set(q * (1 + pulo) + (1 - q) * 0.6, q * (1 - pulo) + (1 - q) * 0.3, q * (1 + pulo) + (1 - q) * 0.6);
        if (x === 1) { p.obj.scale.setScalar(1); p.nasceu = 0; }
        mudouSombra();
      }
      if (fantasma.visible && !semMovimento) matFantasma.opacity = 0.66 + Math.sin(agora / 260) * 0.08;
      if (anima && !semMovimento) anima(agora / 1000);
      controles.update(); rend.render(cena, cam);
      if (api.aoDesenhar) api.aoDesenhar(agora);
      requestAnimationFrame(quadro);
    }
    mostrar();
    requestAnimationFrame(quadro);
    window.Jogo = api;
    return api;
  }

  // ---------- interface comum ----------
  const ICONES = {
    girar: '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.6h-4.6"/>', colocar: '<path d="M5 12.5l4.6 4.6L19.5 7"/>', cancelar: '<path d="M6 6l12 12M18 6L6 18"/>',
    desfazer: '<path d="M9 6L4.5 10.5 9 15M5 10.5h9a5 5 0 0 1 0 10h-3"/>', tirar: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5"/>',
    telhado: '<path d="M3 12l9-7.5L21 12M6 11v8.5h12V11"/>', voltar: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', construir: '<path d="M4 20l9.5-9.5M11 5.5l3-2 6.5 6.5-2 3-2.5-.5-4.5-4.5z"/>',
  };
  function ligarInterface(J) {
    const $ = s => document.querySelectorAll(s);
    for (const el of $('[data-icone]')) el.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[el.dataset.icone]}</svg>`);
    const acoes = { girar: J.girar, colocar: J.colocar, cancelar: J.cancelar, desfazer: J.desfazer, tirar: J.modoTirar, telhado: J.telhado };
    for (const el of $('[data-acao]')) el.addEventListener('click', () => { acoes[el.dataset.acao](); el.blur(); });
    const cats = document.querySelector('[data-cats]'), pecas = document.querySelector('[data-pecas]');
    let cat = 0;
    function lista() {
      pecas.innerHTML = '';
      for (const t of CATEGORIAS[cat].pecas) {
        const b = document.createElement('button'); b.className = 'peca'; b.type = 'button'; b.dataset.t = t;
        b.innerHTML = `<img alt="" src="${J.miniaturas[t]}"><span>${PECAS[t]}</span>`;
        b.setAttribute('aria-pressed', J.estado().escolhida === t);
        b.onclick = () => { J.escolher(t); b.blur(); }; pecas.append(b);
      }
      pecas.scrollLeft = 0;
      [...cats.children].forEach((c, i) => c.setAttribute('aria-pressed', i === cat));
    }
    if (cats) {
      CATEGORIAS.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cat'; b.textContent = c.nome; b.onclick = () => { cat = i; lista(); b.blur(); }; cats.append(b); });
      lista();
    }
    const aviso = document.querySelector('[data-aviso]');
    J.ouvir(e => {
      for (const b of $('.peca')) b.setAttribute('aria-pressed', b.dataset.t === e.escolhida);
      const modo = e.tirando ? 'tirar' : e.escolhida ? 'colocar' : 'ver';
      document.body.dataset.modo = modo; document.body.dataset.cabe = e.prev ? (e.prev.ok ? 'sim' : 'nao') : '';
      for (const b of $('[data-acao=colocar]')) { b.querySelector('span').textContent = e.tirando ? 'Tirar' : 'Colocar'; b.disabled = e.tirando ? !e.marcada : !(e.prev && e.prev.ok); }
      for (const b of $('[data-acao=desfazer]')) b.disabled = !e.podeDesfazer;
      for (const b of $('[data-acao=tirar]')) b.setAttribute('aria-pressed', e.tirando);
      for (const b of $('[data-acao=telhado]')) { b.setAttribute('aria-pressed', !e.telhadoVisivel); b.querySelector('span').textContent = e.telhadoVisivel ? 'Ver por dentro' : 'Pôr o telhado'; }
      let txt = 'Arraste pra girar a casa. Escolha uma peça pra construir.';
      if (e.tirando) txt = e.marcada ? `Selecionada: ${PECAS[e.marcada.t].toLowerCase()}. ${J.toque ? 'Toque em Tirar.' : 'Clique pra tirar.'}` : `${J.toque ? 'Toque' : 'Passe o mouse'} na peça que você quer tirar.`;
      else if (e.escolhida && e.prev) txt = e.prev.ok ? (J.toque ? 'Cabe aqui. Toque em outro lugar pra mudar, ou em Colocar.' : 'Cabe aqui. Clique pra colocar, aperte R pra girar.') : `Não cabe: ${e.prev.motivo}.`;
      if (e.erro) txt = e.erro;
      aviso.textContent = txt; aviso.classList.toggle('ruim', !!e.erro || (e.prev ? !e.prev.ok : false));
      if (e.tremer) { aviso.classList.remove('treme'); void aviso.offsetWidth; aviso.classList.add('treme'); }
    });
  }
  window.Motor = { criar, ligarInterface, ICONES };
})();
