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

    function lote(k) {
      if (lotes[k]) return lotes[k];
      const m = new T.BatchedMesh(256, 6e4, 24e4, mats.novo(k)); m.frustumCulled = false; m.castShadow = m.receiveShadow = k === 'corpo'; m.matrixAutoUpdate = false; m.raycast = () => {}; if (k === 'vidro') m.renderOrder = 30; // depois da água e do céu, que o cenário pinta por último
      pasta.add(m); return lotes[k] = { m, geos: new Map(), v: 0, i: 0, n: 0, cabeV: 6e4, cabeI: 24e4, cabeN: 256 };
    }
    function geometria(L, geo) {
      let id = L.geos.get(geo); if (id !== undefined) return id;
      const v = geo.attributes.position.count, i = geo.index.count;
      if (L.v + v > L.cabeV || L.i + i > L.cabeI) { L.cabeV = Math.max(L.cabeV * 1.6, L.v + v) | 0; L.cabeI = Math.max(L.cabeI * 1.6, L.i + i) | 0; L.m.setGeometrySize(L.cabeV, L.cabeI); }
      L.v += v; L.i += i; id = L.m.addGeometry(geo); L.geos.set(geo, id); return id;
    }
    function ficha(g) { // g: grupo da peça
      const f = { ids: [], brilhos: [], vis: null, e: new Float32Array(16).fill(NaN), volta: 0 };
      g.children.forEach(o => {
        if (o.isSprite) return f.brilhos.push(o);
        const k = TIPOS.find(t => mats[t] === o.material); if (!k || !o.geometry.index) return;
        const L = lote(k), geo = geometria(L, o.geometry); if (L.n === L.cabeN) { L.cabeN *= 2; L.m.setInstanceCount(L.cabeN); }
        const id = L.m.addInstance(geo); L.n++; L.m.setVisibleAt(id, false); o.matrixAutoUpdate = false; f.ids.push([L, id, o]);
      });
      fichas.set(g, f); return f;
    }
    function solta(g, f) { for (const [L, id, o] of f.ids) { L.m.deleteInstance(id); L.n--; L.m.boundingSphere = null; o.visible = true; } for (const s of f.brilhos) s.visible = true; fichas.delete(g); }

    function prepara() {
      volta++; const luzes = [];
      for (const g of casa.children) {
        const f = fichas.get(g) || ficha(g); f.volta = volta;
        const junto = g.children.every(o => originais.has(o.material)), vis = junto && g.visible && casa.visible;
        if (vis !== f.vis || f.junto !== junto) {
          f.vis = vis; f.junto = junto; for (const [L, id, o] of f.ids) { L.m.setVisibleAt(id, vis); o.visible = !junto; } for (const s of f.brilhos) s.visible = !junto;
        }
        if (!vis) continue;
        const e = g.matrixWorld.elements; let mudou = false; for (let i = 0; i < 16; i++) if (f.e[i] !== Math.fround(e[i])) { mudou = true; break; }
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
