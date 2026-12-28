// Desenha as peças da casa em poucas chamadas: um lote para o corpo, um para as luzes, um para os vidros e um para os brilhos.
// Cada peça continua sendo um grupo de malhas na cena, então mirar, esconder (obj.visible), mover, girar e trocar o material funcionam como antes:
// o lote copia posição e visibilidade antes de cada desenho, e a peça que ganhou material próprio (transparência da filmagem) volta a ser desenhada sozinha.
(function () {
  const T = THREE, TIPOS = ['corpo', 'luz', 'vidro'];

  function matBrilhoLote(m) { // o mesmo brilho que olha para a câmera, só que todos de uma vez
    const b = new T.MeshBasicMaterial({ map: m.map, color: m.color, blending: m.blending, depthWrite: false, transparent: true, opacity: m.opacity, toneMapped: m.toneMapped, fog: m.fog });
    b.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `
vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.); mvPosition.xy += position.xy * instanceMatrix[0].x; gl_Position = projectionMatrix * mvPosition;`); };
    return b;
  }

  function criar(cena, casa, mats) {
    const pasta = new T.Group(); pasta.userData.lado = true; cena.add(pasta); // "lado": a filmagem procura a mata entre os grupos da cena e pula os marcados assim
    const originais = new Set([mats.corpo, mats.luz, mats.vidro, mats.brilho]);
    const lotes = {}, fichas = new Map();
    let brilhos = null, volta = 0;

    // sombra com material só do lote: dividido com as malhas soltas, o three remonta os dois programas quando a sombra é refeita, um engasgo logo depois de abrir
    function lote(k) {
      if (lotes[k]) return lotes[k];
      const cabeV = k === 'corpo' ? 18e4 : 2e4, m = new T.BatchedMesh(256, cabeV, cabeV * 4, mats.novo(k)); m.frustumCulled = false; m.castShadow = m.receiveShadow = k === 'corpo'; m.matrixAutoUpdate = false; m.raycast = () => {}; if (k === 'corpo') m.customDepthMaterial = new T.MeshDepthMaterial(); if (k === 'vidro') m.renderOrder = 30; // depois da água e do céu, que o cenário pinta por último
      pasta.add(m); return lotes[k] = { m, geos: new Map(), usos: new Map(), v: 0, i: 0, morto: 0, mortoI: 0, n: 0, cabeV, cabeI: cabeV * 4, cabeN: 256 };
    }
    function geometria(L, geo) {
      let id = L.geos.get(geo); if (id !== undefined) return id;
      const v = geo.attributes.position.count, i = geo.index.count;
      if (L.morto && (L.v + v > L.cabeV || L.i + i > L.cabeI)) { L.m.optimize(); L.v -= L.morto; L.i -= L.mortoI; L.morto = L.mortoI = 0; } // antes de crescer, aproveita o lugar das malhas que saíram
      if (L.v + v > L.cabeV || L.i + i > L.cabeI) { L.cabeV = Math.max(L.cabeV * 1.6, L.v + v) | 0; L.cabeI = Math.max(L.cabeI * 1.6, L.i + i) | 0; L.m.setGeometrySize(L.cabeV, L.cabeI); }
      L.v += v; L.i += i; id = L.m.addGeometry(geo); L.geos.set(geo, id); return id;
    }
    function ficha(g) { // g: grupo da peça
      const f = { ids: [], brilhos: [], vis: null, e: new Float32Array(16).fill(NaN), volta: 0, longe: false, feitio: g.userData.feitio };
      g.children.forEach(o => {
        if (o.isSprite) return f.brilhos.push(o);
        const k = TIPOS.find(t => mats[t] === o.material); if (!k || !o.geometry.index) return;
        const L = lote(k), geo = geometria(L, o.geometry); if (L.n === L.cabeN) { L.cabeN *= 2; L.m.setInstanceCount(L.cabeN); }
        const id = L.m.addInstance(geo); L.n++; L.usos.set(o.geometry, (L.usos.get(o.geometry) || 0) + 1); L.m.setVisibleAt(id, false); o.matrixAutoUpdate = false; f.ids.push([L, id, o, k, geo]);
      });
      fichas.set(g, f); return f;
    }
    function solta(g, f) { for (const [L, id, o] of f.ids) {
        L.m.deleteInstance(id); L.n--; L.m.boundingSphere = null; o.visible = true; const g2 = o.geometry, n = L.usos.get(g2) - 1; L.usos.set(g2, n); if (n || !g2.userData.avulsa) continue;
        L.m.deleteGeometry(L.geos.get(g2)); L.geos.delete(g2); L.usos.delete(g2); L.morto += g2.attributes.position.count; L.mortoI += g2.index.count; // malha feita para uma vizinhança que não existe mais
      } for (const s of f.brilhos) s.visible = true; fichas.delete(g); }

    // de longe, a quina arredondada (5 cm) ocupa menos que LIMITE pixels: entra a versão simples. A folga evita ficar trocando na divisa
    const LIMITE = 2.2, FOLGA = 1.12, olho = new T.Vector3();
    function distancia(g, f, porPx, fazer) {
      const e = g.matrixWorld.elements, d = Math.hypot(e[12] - olho.x, e[13] + 1 - olho.y, e[14] - olho.z), px = 0.05 * porPx / d, quer = f.longe ? px < LIMITE * FOLGA : px < LIMITE;
      if (quer === f.longe) return; const p = g.userData.peca; let q = quer && mats.longe(p);
      if (quer && !q) { if (!fazer) return; q = mats.fazLonge(p); }
      f.longe = quer; for (const [L, id, , k, perto] of f.ids) L.m.setGeometryIdAt(id, quer && q[k] ? geometria(L, q[k]) : perto); 
    }
    function prepara(camera, altura) {
      volta++; const luzes = [], t0 = performance.now(), porPx = camera.isPerspectiveCamera ? altura * camera.projectionMatrix.elements[5] / 2 : 0; let fazer = true; olho.setFromMatrixPosition(camera.matrixWorld);
      for (const g of casa.children) {
        let f = fichas.get(g); if (f && f.feitio !== g.userData.feitio) { solta(g, f); f = null; } if (!f) f = ficha(g); f.volta = volta; // feitio: a peça trocou de malha
        if (g.userData.peca.solta) { // porta abrindo: quem cuida das malhas é quem soltou a peça
          if (!f.solta) { f.solta = true; f.vis = null; for (const [L, id] of f.ids) L.m.setVisibleAt(id, false); for (const s of f.brilhos) s.visible = true; } continue;
        }
        f.solta = false;
        const junto = g.children.every(o => originais.has(o.material)), vis = junto && g.visible && casa.visible;
        if (vis !== f.vis || f.junto !== junto) {
          f.vis = vis; f.junto = junto; for (const [L, id, o] of f.ids) { L.m.setVisibleAt(id, vis); o.visible = !junto; } for (const s of f.brilhos) s.visible = !junto;
        }
        if (!vis) continue;
        const e = g.matrixWorld.elements; let mudou = false; for (let i = 0; i < 16; i++) if (f.e[i] !== Math.fround(e[i])) { mudou = true; break; }
        if (porPx && mats.longe) { distancia(g, f, porPx, fazer); if (fazer && performance.now() - t0 > 5) fazer = false; } // versões simples são feitas aos poucos, para não travar
        if (mudou) { f.e.set(e); for (const [L, id] of f.ids) { L.m.setMatrixAt(id, g.matrixWorld); L.m.boundingSphere = null; } }
        for (const s of f.brilhos) luzes.push(s);
      }
      for (const [g, f] of fichas) if (f.volta !== volta) solta(g, f);
      acende(luzes);
    }
    function acende(luzes) {
      if (!luzes.length) { if (brilhos) brilhos.visible = false; return; }
      if (!brilhos || brilhos.instanceMatrix.count < luzes.length) {
        if (brilhos) { pasta.remove(brilhos); brilhos.dispose(); }
        brilhos = new T.InstancedMesh(brilhos ? brilhos.geometry : new T.PlaneGeometry(1, 1), brilhos ? brilhos.material : matBrilhoLote(mats.brilho), Math.ceil(luzes.length * 1.5) + 8); brilhos.frustumCulled = false; brilhos.raycast = () => {}; brilhos.renderOrder = 31; pasta.add(brilhos);
      }
      brilhos.visible = true; brilhos.count = luzes.length; const a = brilhos.instanceMatrix.array; let mudou = brilhos.userData.n !== luzes.length; brilhos.userData.n = luzes.length;
      luzes.forEach((s, j) => { const e = s.matrixWorld.elements, q = j * 16, t = Math.fround(Math.hypot(e[0], e[1], e[2])); if (a[q] !== t || a[q + 12] !== Math.fround(e[12]) || a[q + 13] !== Math.fround(e[13]) || a[q + 14] !== Math.fround(e[14])) { a[q] = t; a[q + 12] = e[12]; a[q + 13] = e[13]; a[q + 14] = e[14]; a[q + 15] = 1; mudou = true; } });
      if (mudou) brilhos.instanceMatrix.needsUpdate = true;
    }
    return { prepara, lotes, pasta };
  }
  // Sombra: a mesma borda macia com menos conta por pixel. O disco de 5 pontos é girado uma vez só, em vez de 5 senos e cossenos;
  // se 3 pontos espalhados concordam, o pixel está todo no sol ou todo na sombra; e face de costas para o sol nem consulta o mapa.
  const chunk = T.ShaderChunk, antes = { shadowmap_pars_fragment: chunk.shadowmap_pars_fragment, lights_fragment_begin: chunk.lights_fragment_begin };
  const ponto = i => { const r = Math.sqrt((i + 0.5) / 5), a = i * 2.399963229728653; return `texture( shadowMap, vec3( shadowCoord.xy + giro * vec2( ${(Math.cos(a) * r).toFixed(6)}, ${(Math.sin(a) * r).toFixed(6)} ) * radius, shadowCoord.z ) )`; };
  function sombraLeve(liga = true) {
    Object.assign(chunk, antes); if (!liga) return true;
    const p = antes.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5[\s\S]*?\) \* 0\.2;/, `float cg = cos( phi ), sg = sin( phi ); mat2 giro = mat2( cg, sg, - sg, cg );
				shadow = ${ponto(4)} + ${ponto(3)} + ${ponto(2)};
				if ( shadow > 0.0 && shadow < 3.0 ) shadow = ( shadow + ${ponto(1)} + ${ponto(0)} ) * 0.2; else shadow = step( 1.5, shadow );`);
    const l = antes.lights_fragment_begin.replace(/(#if defined\( USE_SHADOWMAP \) && \( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS \)[\s\S]*?\( directLight\.visible && receiveShadow)/, '$1 && dot( geometryNormal, directLight.direction ) > 0.0');
    const deu = p !== antes.shadowmap_pars_fragment && l !== antes.lights_fragment_begin; if (deu) { chunk.shadowmap_pars_fragment = p; chunk.lights_fragment_begin = l; } return deu;
  }
  window.Lotes = { criar, sombraLeve, leve: sombraLeve() };
})();
