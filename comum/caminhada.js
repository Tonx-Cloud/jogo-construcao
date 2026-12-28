// Caminhada por dentro da construção: entra pela porta, passa pelos cômodos mobiliados e sobe a escada. Só depende de J (mapa, chave, est) e do THREE da mesma janela.
// Mesmo cálculo da live, mais o que o jogo tem de novo: terreno grande (J.area), chão em andares (J.nivel) e meias peças, que aqui sempre barram o caminho.
// Caminhada.planeja(J, THREE) -> null se não dá para entrar, ou { dur, pose(t), paradas: [{ t, l, moveis }], salas, semAcesso, vistos }
//   pose(t em segundos) -> { o: [x,y,z], a: [x,y,z] para olhar, abre: [[peça, abertura 0 a 1, sentido]], portas: [[peça, opacidade]] }. Quem chama aplica a pose na câmera (fov ~62), passa `abre` para J.abre.caminhada() e a opacidade nas portas.
//   Com J.abre as portas abrem de verdade antes da lente chegar e fecham depois; `portas` fica só para a que não tem espaço para a folha girar (essa desaparece, como antes). O alçapão só entra no caminho com J.abre.
const Caminhada = window.Caminhada = (() => { // const de script não vai para window, e o passeio.js pergunta por lá
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]], ESCADAS = ['escada', 'meiaescada', 'meiaescadadir', 'cantoescada'], OLHO = 1.45, G = Math.PI / 180, S = 2, H = 2.2, F = 0.4, MAXGIRO = 36;
  const curto = a => Math.atan2(Math.sin(a), Math.cos(a)), entre = (v, a, b) => Math.max(a, Math.min(b, v)), macio = x => { x = entre(x, 0, 1); return x * x * (3 - 2 * x); };
  const meio = (i, k) => [(i + 0.5) * S, (k + 0.5) * S], nome = n => n.i + ',' + n.k + ',' + n.l;
  function mundo(J, T, jogo) { // jogo = o toque do carpinteiro: passa também por dentro dos Arcos, que têm coluna no meio
    const tem = c => J.mapa.get(c), algum = c => tem(c) || tem(c + ',a') || tem(c + ',b'), borda = (i, k, l, r) => algum(J.chave({ t: 'parede', i, k, l, r })), A = J.area || { i0: -2, i1: 5, k0: -2, k1: 5 }, niv = (i, k) => J.nivel ? J.nivel(i, k) : 0, noTerreno = (i, k) => i >= A.i0 && i <= A.i1 && k >= A.k0 && k <= A.k1,
      plano = (i, k) => noTerreno(i, k) || !window.Cenario || (jogo && i >= A.i0 - 1 && i <= A.i1 + 1 && k >= A.k0 - 1 && k <= A.k1 + 1) || [[0, 0], [-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].every(([x, z]) => Math.abs(Cenario.altura((i + 0.5) * S + x, (k + 0.5) * S + z)) < 0.25), // fora da cerca o cenário tem morro e água
      agua = new Set((J.est.agua || []).map(c => c.join())), fixos = new Set((J.est.fixos || []).filter(f => f.length < 3 || f[2]).map(f => Math.floor(f[0] / S) + ',' + Math.floor(f[1] / S)));
    const chao = (i, k, l) => { const q = tem(`c,${i},${k},${l}`); return q && !/tri$/.test(q.t) ? q : null; };
    // escada inteira, meia escada (fica em ,a ou ,b) e canto de escada. sobePor(q) = para que lados se anda subindo nela
    const escadas = (i, k, l) => ['', ',a', ',b'].map(s => tem(`m,${i},${k},${l}${s}`)).filter(q => q && ESCADAS.includes(q.t)), sobePor = q => q.t === 'cantoescada' ? [(q.r + 2) % 4, (q.r + 3) % 4] : [(q.r + 2) % 4];
    const vaos = new Map(), porTipo = new Map(), rc = new T.Raycaster();
    function vao(p) { // 2 = vão aberto, 1 = porta (abre quando se chega perto), 0 = fechado
      if (!p || p.t === 'portao' || (jogo && p.t === 'arcada')) return 2; if (p.t === 'parede' || p.t === 'janela' || /^cerca/.test(p.t)) return 0; if (vaos.has(p)) return vaos.get(p); let v = /^porta/.test(p.t) ? 1 : 2;
      if (porTipo.has(p.t)) v = porTipo.get(p.t); else if (v === 2) { const n = DIR[p.r], [cx, cz] = [p.obj.position.x, p.obj.position.z]; p.obj.updateMatrixWorld(true); for (const a of [-0.27, 0, 0.27]) for (const y of [0.45, 1, 1.55]) { rc.set(new T.Vector3(cx + n[1] * a - n[0], F + p.l * H + y, cz + n[0] * a - n[1]), new T.Vector3(n[0], 0, n[1])); rc.near = 0; rc.far = 2; if (rc.intersectObjects(p.obj.children.filter(m => m.isMesh), false).length) v = 0; } }
      porTipo.set(p.t, v); vaos.set(p, v); return v;
    }
    const grama = (i, k) => i >= A.i0 - 3 && i <= A.i1 + 3 && k >= A.k0 - 3 && k <= A.k1 + 3 && !algum(`c,${i},${k},${niv(i, k)}`) && !algum(`m,${i},${k},${niv(i, k) - 1}`) && !tem(`v,${i},${k},${niv(i, k) - 1}`) && !fixos.has(i + ',' + k) && plano(i, k) && !(J.terra && J.terra(i, k)) && !tem(`d,${i},${k},${niv(i, k)}`);
    const pisa = (i, k, l) => { if (l < 0) return grama(i, k); return !!chao(i, k, l) && !algum(`m,${i},${k},${l}`) && !tem(`n,${i},${k},${l}`) && !tem(`d,${i},${k},${l}`); };
    const caixas = new Map(); // móvel pequeno no meio do caminho: dá para passar ao lado dele
    function aperto(i, k, l) { const p = l >= 0 && chao(i, k, l) && !tem(`n,${i},${k},${l}`) && !tem(`d,${i},${k},${l}`) && tem(`m,${i},${k},${l}`); if (!p || /escada/.test(p.t)) return null; if (!caixas.has(p)) { p.obj.updateMatrixWorld(true); const b = new T.Box3(); for (const m of p.obj.children) if (m.isMesh) b.expandByObject(m); const [x, z] = meio(i, k); caixas.set(p, [b.min.x - x, b.max.x - x, b.min.z - z, b.max.z - z]); } return caixas.get(p); }
    function desvio(cx, g, h, n, de) { // entra andando para g, sai andando para h: pontos (em volta do centro) que contornam o móvel, ou null
      const [a, b] = DIR[g], [e, f] = DIR[h], r = 0.18, bate = (p, q) => { for (let n = 0; n <= 12; n++) { const x = p[0] + (q[0] - p[0]) * n / 12, z = p[1] + (q[1] - p[1]) * n / 12; if (x > cx[0] - r && x < cx[1] + r && z > cx[2] - r && z < cx[3] + r) return true; } return false; };
      const ops = g === h ? [1, -1].map(s => [[-a * 0.6 + b * s * 0.68, -b * 0.6 + a * s * 0.68], [a * 0.6 + b * s * 0.68, b * 0.6 + a * s * 0.68]]) : h === (g + 2) % 4 ? [] : [[[(e - a) * 0.6, (f - b) * 0.6]], [[(e - a) * 0.72, (f - b) * 0.72]]];
      for (const o of ops) { const l = [[-a, -b], ...o, [e, f]]; if (!l.slice(1).some((q, j) => bate(l[j], q))) return o; }
      if (g === h && de && !borda(n.i, n.k, n.l, g) && !borda(n.i, n.k, n.l, (g + 2) % 4)) for (const s of [1, 3]) { const w = (g + s) % 4, u = DIR[w]; if (borda(n.i, n.k, n.l, w) || !chao(n.i + u[0], n.k + u[1], n.l)) continue; const L = [u[0] * 0.88, u[1] * 0.88]; if (!bate([L[0] - a, L[1] - b], [L[0] + a, L[1] + b])) { const o = []; o.lado = L; return o; } } // móvel largo (sofá, mesa): passa rente, pelo lado aberto
      return null;
    }
    const altura = n => n.l < 0 ? niv(n.i, n.k) * H : (tem(`c,${n.i},${n.k},${n.l}`)?.t === 'degrau' ? 0.2 : F) + n.l * H, piso = n => n.l < 0 ? niv(n.i, n.k) : n.l;
    function vizinhos(n) {
      const out = [], sobe = n.l >= 0 && pisa(n.i, n.k, n.l) && alcapao(n.i, n.k, n.l + 1), desce = n.l > 0 && pisa(n.i, n.k, n.l) && alcapao(n.i, n.k, n.l);
      if (sobe && pisa(n.i, n.k, n.l + 1)) out.push([{ ...n, l: n.l + 1 }, 5, undefined, null, 1, sobe]); if (desce && pisa(n.i, n.k, n.l - 1)) out.push([{ ...n, l: n.l - 1 }, 5, undefined, null, -1, desce]);
      for (let g = 0; g < 4; g++) { const i = n.i + DIR[g][0], k = n.k + DIR[g][1], L = piso(n), b = borda(n.i, n.k, L, g), v = vao(b); if (!v) continue;
        const molha = agua.has(i + ',' + k) && !tem(`k,${i},${k},-1`) ? 20 : 0;
        if (n.l < 0) { if (niv(i, k) === L && pisa(i, k, -1)) out.push([{ i, k, l: -1 }, 1 + molha, g]); else if (jogo && niv(i, k) === L && fixos.has(i + ',' + k) && i >= A.i0 - 1 && i <= A.i1 + 1 && k >= A.k0 - 1 && k <= A.k1 + 1) out.push([{ i, k, l: -1 }, 25, g]); } // rente a uma árvore, só se não houver outro caminho
        if (pisa(i, k, L)) { const deg = chao(i, k, L)?.t === 'degrau' || chao(n.i, n.k, L)?.t === 'degrau'; out.push([{ i, k, l: L }, n.l < 0 && !deg ? 5 : v === 1 ? 1.3 : 1, g, v === 1 ? b : null]); }
        else if (aperto(i, k, L) && (n.l >= 0 || L === niv(i, k))) out.push([{ i, k, l: L }, n.l < 0 ? 8 : 4, g, v === 1 ? b : null]);
        else if (n.l >= 0 && n.l === niv(i, k) && pisa(i, k, -1)) out.push([{ i, k, l: -1 }, 3 + molha, g, v === 1 ? b : null]);
        if (escadas(i, k, L).some(q => sobePor(q).includes(g))) { const t = { i: i + DIR[g][0], k: k + DIR[g][1], l: L + 1 }, b2 = borda(i, k, L + 1, g); if (pisa(t.i, t.k, t.l) && vao(b2)) out.push([t, 3.5, g, vao(b2) === 1 ? b2 : null, 1]); } // pela base, sobe
        if (n.l > 0) { if (escadas(i, k, n.l - 1).some(q => sobePor(q).includes((g + 2) % 4)) && !tem(`c,${i},${k},${n.l}`)) { const t = { i: i + DIR[g][0], k: k + DIR[g][1], l: n.l - 1 }, b2 = borda(i, k, n.l - 1, g); if (vao(b2) && (pisa(t.i, t.k, t.l) || (t.l === niv(t.i, t.k) && pisa(t.i, t.k, -1)))) out.push([pisa(t.i, t.k, t.l) ? t : { ...t, l: -1 }, 3.5, g, vao(b2) === 1 ? b2 : null, -1]); } } }
      return out;
    }
    function caminhos(origens) { // Dijkstra
      const c = new Map(), fila = origens.map(n => ({ n, d: 0 })); for (const f of fila) c.set(nome(f.n), { d: 0, n: f.n, de: null });
      while (fila.length) { let m = 0; for (let j = 1; j < fila.length; j++) if (fila[j].d < fila[m].d) m = j; const [f] = fila.splice(m, 1), eu = c.get(nome(f.n)); if (eu.d < f.d) continue;
        const cx = !pisa(f.n.i, f.n.k, f.n.l) && aperto(f.n.i, f.n.k, f.n.l); for (const [v, custo, g, porta, sobe, al] of vizinhos(f.n)) { let via = null; if (cx) { if (eu.g === undefined || !(via = desvio(cx, eu.g, g, f.n, !eu.sobe && !sobe))) continue; } const d = f.d + custo, q = c.get(nome(v)); if (!q || d < q.d - 1e-9) { c.set(nome(v), { d, n: v, de: eu, g, porta, sobe, via, al }); fila.push({ n: v, d }); } } }
      return c;
    }
    const volta = q => { const r = []; for (; q; q = q.de) r.unshift(q); return r; };
    function ve(a, b, l) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.1); let i = Math.floor(a[0] / S), k = Math.floor(a[1] / S); for (let j = 1; j <= n; j++) { const x = Math.floor((a[0] + (b[0] - a[0]) * j / n) / S), z = Math.floor((a[1] + (b[1] - a[1]) * j / n) / S); if (x !== i && z !== k) { const p = borda(i, k, l, x > i ? 1 : 3); if (p && vao(p) !== 2 && !/cerca/.test(p.t)) return false; i = x; const q = borda(i, k, l, z > k ? 0 : 2); if (q && vao(q) !== 2 && !/cerca/.test(q.t)) return false; k = z; } else if (x !== i || z !== k) { const p = borda(i, k, l, x > i ? 1 : x < i ? 3 : z > k ? 0 : 2); if (p && vao(p) !== 2 && !/cerca/.test(p.t)) return false; i = x; k = z; } } return true; }
    // no quadrado do alçapão não se fica parado se houver outro lugar
    function salas() { // pisos cobertos, ligados sem parede no meio, com pelo menos um móvel
      const teto = (i, k, l) => { for (let n = l + 1; n < l + 4; n++) if (algum(`c,${i},${k},${n}`) || algum(`t,${i},${k},${n}`)) return true; return false; }, viu = new Set(), out = [], pisos = [...J.mapa.values()].filter(p => p.l >= 0 && /^c,[^ab]+$/.test(J.chave(p)) && p.t !== 'degrau');
      for (const p of pisos) { const { l } = p; if (viu.has([p.i, p.k, l] + '') || !teto(p.i, p.k, l)) continue; const fila = [[p.i, p.k]], cel = []; viu.add([p.i, p.k, l] + '');
        while (fila.length) { const [a, b] = fila.pop(); cel.push([a, b]); DIR.forEach(([x, z], r) => { const c = [a + x, b + z, l] + ''; if (viu.has(c) || !tem(`c,${a + x},${b + z},${l}`) || !teto(a + x, b + z, l) || borda(a, b, l, r)) return; viu.add(c); fila.push([a + x, b + z]); }); }
        const moveis = cel.flatMap(([a, b]) => ['', ',a', ',b'].map(x => tem(`m,${a},${b},${l}${x}`))).filter(q => q && !/escada/.test(q.t)); if (moveis.length) out.push({ l, cel, moveis }); }
      return out;
    }
    const alcapao = (i, k, l) => { const q = l > 0 && J.abre && tem(`c,${i},${k},${l}`); return q && q.t === 'alcapao' ? q : null; };
    function moveisEm(i, k, l) { // caixas dos móveis da célula, no mundo: a folha da porta não pode passar por dentro
      return ['', ',a', ',b'].map(x => tem(`m,${i},${k},${l}${x}`)).filter(Boolean).map(p => { p.obj.updateMatrixWorld(true); const b = new T.Box3(); for (const m of p.obj.children) if (m.isMesh) b.expandByObject(m); return b; });
    }
    return { A, escadas, alcapao, moveisEm, niv, piso, tem, vao, borda, pisa, altura, vizinhos, caminhos, volta, ve, salas, grama };
  }
  function planeja(J, T, { minimo = 20, maximo = 45, vista = null, varanda = true } = {}) { // vista(g): nota de 0 a 1 da paisagem para o lado g; liga o close na janela e o final na varanda
    if (vista) { const b = planeja(J, T, { minimo, maximo }); if (b) maximo = Math.min(maximo, b.dur + 6); } // janela e varanda cabem no tempo que a volta por fora cedeu: o passeio não alonga
    const M = mundo(J, T), salas = M.salas(); if (!salas.length) return null;
    const chaoFora = []; for (let i = M.A.i0 - 3; i <= M.A.i1 + 3; i++) for (let k = M.A.k0 - 3; k <= M.A.k1 + 3; k++) if (M.pisa(i, k, -1)) chaoFora.push({ i, k, l: -1 }); if (!chaoFora.length) return null;
    const deFora = M.caminhos(chaoFora), semAcesso = []; let paradas = [];
    for (const sala of salas) { // de onde se vê cada móvel: escolhe o menor número de pontos
      const naSala = new Set(sala.cel.map(c => c.join())); let nos = sala.cel.map(([i, k]) => ({ i, k, l: sala.l })).filter(n => M.pisa(n.i, n.k, n.l) && deFora.has(nome(n))), soleira = false; const fora = nos.filter(n => !M.alcapao(n.i, n.k, n.l) && !M.alcapao(n.i, n.k, n.l + 1)); if (fora.length) nos = fora;
      if (!nos.length) { soleira = true; for (const [i, k] of sala.cel) for (let g = 0; g < 4; g++) for (const nl of M.niv(i + DIR[g][0], k + DIR[g][1]) === sala.l ? [sala.l, -1] : [sala.l]) { const n = { i: i + DIR[g][0], k: k + DIR[g][1], l: nl }, b = M.borda(i, k, sala.l, g); if (!naSala.has(n.i + ',' + n.k) && M.vao(b) && M.pisa(n.i, n.k, n.l) && deFora.has(nome(n))) nos.push({ ...n, porta: M.vao(b) === 1 ? b : null, para: [(g + 2) % 4] }); } }
      const falta = new Set(sala.moveis); let achou = 0;
      while (falta.size && nos.length) { let melhor = null, nt = 0; for (const n of nos) { const c = meio(n.i, n.k), vis = [...falta].filter(p => { const q = meio(p.i, p.k), d = Math.hypot(q[0] - c[0], q[1] - c[1]); return d < 7.5 && (soleira ? true : M.ve(c, q, sala.l)); }), nota = vis.reduce((s, p) => { const q = meio(p.i, p.k), d = Math.hypot(q[0] - c[0], q[1] - c[1]); return s + 1 - Math.abs(d - 3.6) * 0.06; }, 0); if (nota > nt) { nt = nota; melhor = { n, vis }; } }
        if (!melhor) break; melhor.vis.forEach(p => falta.delete(p)); achou++; paradas.push({ n: melhor.n, vis: melhor.vis, sala }); }
      if (!achou) semAcesso.push(sala); sala.faltou = falta.size;
    }
    if (!paradas.length) return null;
    let fimNaVaranda = false; if (vista || [...J.mapa.values()].some(p => p.t === 'shoji')) { // só entram lugares com vista desimpedida: nada da obra na frente até 5 casas
      const aberto = (i, k, l, g) => { for (let q = 1; q < 6; q++) { const a = i + DIR[g][0] * q, b = k + DIR[g][1] * q; if (M.tem(`c,${a},${b},${l}`) || M.tem(`c,${a},${b},${l + 1}`) || M.tem(`t,${a},${b},${l + 1}`) || (q > 1 && M.borda(a, b, l, g))) return false; } return true; };
      const desvia = (n, g, e) => [1, 3].reduce((r, q) => { const w = (g + q) % 4, b = M.borda(n.i, n.k, n.l, w); return r - (b && !/cerca|guarda/.test(b.t) ? DIR[w][e] * 1.2 : 0); }, 0); // parede ao lado: olha um pouco para o lado aberto
      const olha = (n, g) => ({ n: { ...n, para: [g] }, vis: [{ i: n.i + DIR[g][0] * 3 + desvia(n, g, 0), k: n.k + DIR[g][1] * 3 + desvia(n, g, 1) }], sala: salas[0], extra: true });
      // painel de papel: vale também abrindo para uma varanda, só não pode ter parede na frente
      const jardim = (i, k, l, g) => { for (let q = 1; q < 4; q++) { const a = i + DIR[g][0] * q, b = k + DIR[g][1] * q, w = M.borda(a, b, l, g); if (M.tem(`t,${a},${b},${l}`) || (w && !/cerca|guarda/.test(w.t))) return false; } return true; };
      let jan = null, nj = 0.35, var_ = null, nv = 0.4;
      for (const s of salas) for (const [i, k] of s.cel) { const n = { i, k, l: s.l }; if (!M.pisa(i, k, s.l) || !deFora.has(nome(n)) || paradas.some(p => nome(p.n) === nome(n))) continue; for (let g = 0; g < 4; g++) { const b = M.borda(i, k, s.l, g); if (!b) continue; const papel = b.t === 'shoji' && !!J.abre; if (!papel && (!vista || !/janela/.test(b.t) || /redonda/.test(b.t))) continue; if (!(papel ? jardim : aberto)(i, k, s.l, g)) continue; const v = (vista ? vista(g) : 0.5) + s.l * 0.12 + (papel ? 1 + (s.moveis.some(p => /cama|beliche|futon/.test(p.t)) ? 0.6 : 0) : 0); if (v > nj) { nj = v; jan = { ...olha(n, g), janela: b }; if (papel) { jan.papel = true; jan.vis = [{ i: i + DIR[g][0] * 3, k: k + DIR[g][1] * 3 }]; } } } }
      if (vista && varanda) for (const p of J.mapa.values()) { if (p.l < 0 || !/^c,[^ab]+$/.test(J.chave(p)) || salas.some(s => s.l === p.l && s.cel.some(([a, b]) => a === p.i && b === p.k))) continue; const n = { i: p.i, k: p.k, l: p.l }; if (!M.pisa(n.i, n.k, n.l) || !deFora.has(nome(n))) continue; for (let g = 0; g < 4; g++) { const b = M.borda(n.i, n.k, n.l, g); if (!b ? n.l > 0 : !/cerca|guarda/.test(b.t)) continue; if (!b && ![1, 3].some(e => /cerca|guarda/.test(M.borda(n.i, n.k, n.l, (g + e) % 4)?.t || ''))) continue; if (!aberto(n.i, n.k, n.l, g)) continue; const v = vista(g) + n.l * 0.15 + (b ? 0.1 : 0); if (v > nv) { nv = v; var_ = olha(n, g); } } }
      if (jan) paradas.push(jan); if (var_) { paradas.push({ ...var_, ultima: true }); fimNaVaranda = true; }
    }
    // ordem: a parada mais perto, terminando um andar antes de subir
    function rota(ps) {
      const resto = [...ps], ordem = []; let de = deFora, l = 0, nos = null, passos = [];
      while (resto.length) { let m = null, nt = 1e9; for (const p of resto) { if (p.ultima && resto.length > 1) continue; const q = de.get(nome(p.n)); if (!q) continue; const c = q.d + (p.n.l !== l && resto.some(o => o.n.l === l) ? 100 : 0) + Math.abs(p.n.l - l) * 10; if (c < nt) { nt = c; m = p; } } if (!m) { for (const p of resto) if (!p.extra && !semAcesso.includes(p.sala)) semAcesso.push(p.sala); break; }
        const c = M.volta(de.get(nome(m.n))); passos.push(...(passos.length ? c.slice(1) : c)); passos[passos.length - 1] = { ...passos[passos.length - 1], parada: m }; ordem.push(m); resto.splice(resto.indexOf(m), 1); l = m.n.l; de = M.caminhos([m.n]); }
      return { passos, ordem };
    }
    const salasOk = () => new Set(paradas.map(p => p.sala)); let R, V = 1.45, plano, fundo = new Set(); const fundura = p => Math.min(1.55, (Abre.FOLHAS[p.t]?.[0][2] || 0.75) + 0.5);
    for (;;) { R = rota(paradas); plano = filme(R, V); if (plano.dur <= maximo) break; if (V < 1.85) { V += 0.2; continue; }
      const conta = s => paradas.filter(p => !p.extra && p.sala === s).length, fraca = paradas.filter(p => !p.extra && conta(p.sala) > 1).sort((a, b) => a.vis.length - b.vis.length)[0]; if (fraca) { paradas = paradas.filter(p => p !== fraca); continue; } break; } // obra enorme passa do máximo em vez de correr
    if (plano.dur < minimo) plano = filme(R, Math.max(0.95, V * plano.dur / minimo));
    plano.preparaPortas();
    if (J.abre && plano.sumir.length) { // quem vira logo depois da porta esbarra na folha: refaz o trajeto indo mais fundo antes de virar, e só fica com ele se mais portas abrirem
      fundo = new Set(plano.sumir); const q = filme(R, plano.vel); q.preparaPortas(); if (q.sumir.length < plano.sumir.length) plano = q;
    }
    const vistos = new Set(R.ordem.filter(p => !p.extra).flatMap(p => p.vis)); return { ...plano, janela: R.ordem.some(p => !!p.janela), varanda: fimNaVaranda && !!R.ordem.at(-1)?.ultima, salas: salas.length, semAcesso, vistos: vistos.size / salas.reduce((s, q) => s + q.moveis.length, 0) };

    function filme({ passos, ordem }, vel) {
      // ---- pontos do trajeto: cruza cada divisa pelo meio e de frente ----
      const P = [], marcas = [], portas = [], poe = (x, z, y) => P.push([x, y, z]); const p0 = passos[0], g0 = passos[1] ? passos[1].g : 0, [d0, e0] = DIR[g0]; let recua = 0;
      const y0 = M.altura(p0.n), n0 = M.piso(p0.n); while (recua < 2 && M.niv(p0.n.i - d0 * (recua + 1), p0.n.k - e0 * (recua + 1)) === n0 && M.grama(p0.n.i - d0 * (recua + 1), p0.n.k - e0 * (recua + 1))) recua++; { const [x, z] = meio(p0.n.i, p0.n.k); poe(x - d0 * recua * S, z - e0 * recua * S, y0); if (recua) poe(x, z, y0); }
      const als = [], noAl = (n, a, b, q) => { const [x, z] = meio(n.i, n.k), f = DIR[q.r]; return [x + f[0] * b + f[1] * a, z + f[1] * b - f[0] * a]; }; // medidas do alçapão: a = lado, b = para onde fica o pé
      function peloAlcapao(ant, p, prox) { // contorna o furo ou a escada, passa por ela e sai já virado para a próxima divisa
        const q = p.al, { sobe: pe, chega } = Pecas.ALCAPAO, ya = M.altura(ant.n), yb = M.altura(p.n), cima = p.sobe > 0, u = P[P.length - 1], [x, z] = meio(p.n.i, p.n.k), f = DIR[q.r], a = (u[0] - x) * f[1] - (u[2] - z) * f[0], b = (u[0] - x) * f[0] + (u[2] - z) * f[1], vai = (a, b, y) => poe(...noAl(p.n, a, b, q), y);
        const la = Math.abs(a) > 0.3 ? Math.sign(a) * 0.7 : 0.7, [ini, fim] = cima ? [pe, chega] : [chega, pe], s = Math.sign(ini);
        if (b * s < -0.3) vai(la, -0.62 * s, ya); if (b * s < 0.3) vai(la, 0.62 * s, ya);
        const i0 = P.length; vai(0, ini, ya); vai(0, fim, yb); als.push([q, i0, P.length - 1]);
        if (!prox || prox.g === undefined) return; const d = DIR[prox.g], da = d[0] * f[1] - d[1] * f[0], db = d[0] * f[0] + d[1] * f[1], s2 = Math.sign(fim);
        if (db * s2 > 0.5) return; if (Math.abs(da) > 0.5) vai(da * 0.62, fim, yb); else { vai(0.7, fim * 0.9, yb); vai(0.7, -0.62 * s2, yb); }
      }
      for (let j = 0; j < passos.length; j++) { const p = passos[j], ant = passos[j - 1];
        if (p.al && ant) peloAlcapao(ant, p, passos[j + 1]); else if (ant) { const [a, b] = DIR[p.g], [x, z] = meio(ant.n.i, ant.n.k), ya = M.altura(ant.n), yb = M.altura(p.n), mx = x + a, mz = z + b, livre = !p.porta && !p.sobe && !M.borda(ant.n.i, ant.n.k, M.piso(ant.n), p.g), r = 0.45, r1 = p.via ? 0.08 : r, r2 = M.pisa(p.n.i, p.n.k, p.n.l) ? r : 0.08; const la = p.via?.lado, lb = passos[j + 1]?.via?.lado, lx = (la || lb || [0, 0])[0], lz = (la || lb || [0, 0])[1]; if (p.via) for (const [u, w] of p.via) poe(x + u, z + w, ya); if ((livre || la || lb) && ya === yb) { poe(mx + lx, mz + lz, ya); } else { if (fundo.has(p.porta) && ant.g !== undefined && ant.g !== p.g && !ant.sobe && !ant.al) { const D = fundura(p.porta); poe(mx - a * D, mz - b * D, ya); } poe(mx - a * r1, mz - b * r1, ya); }
          if (p.porta) portas.push([p.porta, P.length, p.g]);
          if (p.sobe) { const tx = mx + a * 2, tz = mz + b * 2; poe(mx, mz, ya); poe(tx, tz, yb); poe(tx + a * r, tz + b * r, yb); } else if (!(livre || la || lb) || ya !== yb) { poe(mx + a * r2, mz + b * r2, yb); const q = passos[j + 1]; if (fundo.has(p.porta) && r2 === r && q && !p.parada && q.g !== undefined && q.g !== p.g && !q.sobe && !q.al) { const D = fundura(p.porta); poe(mx + a * D, mz + b * D, yb); } } }
        if (p.parada) { const [x, z] = meio(p.n.i, p.n.k); const s = p.parada.n; if (s.para) { const [a, b] = DIR[s.para[0]]; const d = p.parada.papel ? -0.65 : 0.25; poe(x + a * d, z + b * d, M.altura(p.n)); if (s.porta) portas.push([s.porta, -1, s.para[0], P.length - 1]); } else if (p.al) { /* fica onde a escada deixou */ } else if (M.alcapao(p.n.i, p.n.k, p.n.l) || M.alcapao(p.n.i, p.n.k, p.n.l + 1)) { const q = M.alcapao(p.n.i, p.n.k, p.n.l), w = q || M.alcapao(p.n.i, p.n.k, p.n.l + 1); poe(...noAl(p.n, 0, q ? Pecas.ALCAPAO.chega : Pecas.ALCAPAO.sobe, w), M.altura(p.n)); } else { const u = P[P.length - 1]; if (!u || Math.hypot(u[0] - x, u[2] - z) > 0.2) poe(x, z, M.altura(p.n)); } marcas.push([p.parada, P.length - 1]); } }
      // ---- curva: passos de 5 cm e média móvel, sem quina ----
      const Q = [], idx = []; for (let j = 0; j < P.length; j++) { idx.push(Q.length); if (j === P.length - 1) { Q.push(P[j]); break; } const a = P[j], b = P[j + 1], plano = Math.hypot(b[0] - a[0], b[2] - a[2]), alto = Math.abs(b[1] - a[1]), n = Math.max(1, Math.round((alto > 1.4 * plano ? Math.hypot(plano, alto) : plano) / 0.05)); /* a escada do alçapão é quase a prumo */ for (let q = 0; q < n; q++) Q.push(a.map((v, e) => v + (b[e] - v) * q / n)); }
      let C = Q; for (let r = 0; r < 3; r++) { const w = 7, A = C; C = A.map((_, j) => { const m = Math.min(w, j, A.length - 1 - j), s = [0, 0, 0]; for (let q = -m; q <= m; q++) for (let e = 0; e < 3; e++) s[e] += A[j + q][e]; return s.map(v => v / (2 * m + 1)); }); }
      const n = C.length, arco = [0]; for (let j = 1; j < n; j++) arco.push(arco[j - 1] + Math.hypot(C[j][0] - C[j - 1][0], C[j][1] - C[j - 1][1], C[j][2] - C[j - 1][2]));
      const par = marcas.map(([p, j]) => ({ p, s: arco[Math.min(n - 1, idx[j])], j: Math.min(n - 1, idx[j]) }));
      const naEscada = als.map(([q, a, b]) => [q, arco[Math.min(n - 1, idx[a])], arco[Math.min(n - 1, idx[b])]]);
      // ---- olhar: um pouco à frente no caminho, virando para os móveis perto de cada parada ----
      const rumo = [], incl = []; let q = 0; for (let j = 0; j < n; j++) { while (q < n - 1 && arco[q] - arco[j] < 1.5) q++; const d = arco[q] - arco[j]; let a = d > 0.5 ? Math.atan2(C[q][0] - C[j][0], C[q][2] - C[j][2]) : rumo[j - 1] ?? 0; let inc = d > 0.5 ? (C[q][1] - C[j][1]) / d * 0.45 : 0;
        for (const m of par) { const e = (arco[j] - m.s) / 1.5, w = macio(1 - Math.abs(e)); if (w <= 0) continue; const o = C[j]; let sx = 0, sz = 0, lo = 0, hi = 0; for (const v of m.p.vis) { const [x, z] = meio(v.i, v.k), D = Math.hypot(x - o[0], z - o[2]) || 1; sx += (x - o[0]) / D; sz += (z - o[2]) / D; } const cen = Math.hypot(sx, sz) > 0.15 ? Math.atan2(sx, sz) : a; for (const v of m.p.vis) { const [x, z] = meio(v.i, v.k), f = curto(Math.atan2(x - o[0], z - o[2]) - cen); lo = Math.min(lo, f); hi = Math.max(hi, f); }
          const abre = entre((hi - lo) / 2 - 30 * G, 0, 50 * G); a += curto(cen + (hi + lo) / 2 + abre * entre(e * 1.6, -1, 1) - a) * w; inc *= 1 - w; }
        rumo.push(j ? rumo[j - 1] + curto(a - rumo[j - 1]) : a); incl.push(inc); }
      // ---- parede ou móvel alto colado na lente: vira para o lado aberto mais próximo ----
      const caixa = new Map(), alto = (i, k, l) => { const p = l >= 0 && M.tem(`m,${i},${k},${l}`); if (!p || /escada/.test(p.t)) return null; if (!caixa.has(p)) { const b = new T.Box3().setFromObject(p.obj); caixa.set(p, b.max.y - b.min.y > 1.25 ? b : null); } return caixa.get(p); };
      const folga = (x, z, l, a) => { const dx = Math.sin(a), dz = Math.cos(a); let i = Math.floor(x / S), k = Math.floor(z / S); for (let d = 0.15; d < 3; d += 0.15) { const X = x + dx * d, Z = z + dz * d, I = Math.floor(X / S), K = Math.floor(Z / S); if (I !== i) { const b = M.borda(i, k, l, I > i ? 1 : 3); if (b && M.vao(b) !== 2 && !/cerca|janela/.test(b.t)) return d; i = I; } if (K !== k) { const b = M.borda(i, k, l, K > k ? 0 : 2); if (b && M.vao(b) !== 2 && !/cerca|janela/.test(b.t)) return d; k = K; } const m = alto(I, K, l); if (m && X > m.min.x && X < m.max.x && Z > m.min.z && Z < m.max.z) return d; } return 3; };
      const vira = []; for (let j = 0; j < n; j += 6) { const y = C[j][1], l = Math.round((y - F) / H); let dv = 0; if (l >= 0 && Math.abs(y - F - l * H) < 0.15 && !par.some(m => m.p.extra && Math.abs(arco[j] - m.s) < 1)) { const livre = a => Math.min(folga(C[j][0], C[j][2], l, a), folga(C[j][0], C[j][2], l, a - 14 * G) + 0.3, folga(C[j][0], C[j][2], l, a + 14 * G) + 0.3), f0 = livre(rumo[j]); if (f0 < 1.7) { let nt = f0; for (let e = 12; e <= 96; e += 12) for (const s of [1, -1]) { const v = livre(rumo[j] + s * e * G) - e * 0.008 + (vira.length && Math.sign(vira.at(-1)) === s ? 0.25 : 0); if (v > nt + 0.15) { nt = v; dv = s * e * G; } } } } vira.push(dv); }
      if (vira.some(v => v)) for (let j = 0; j < n; j++) { const c = j / 6; let s = 0, w = 0; for (let e = -4; e <= 4; e++) { const v = vira[Math.round(c) + e]; if (v === undefined) continue; const p = 5 - Math.abs(e); s += v * p; w += p; } rumo[j] += s / w; }
      // ---- tempo: devagar nas paradas, na saída e na chegada; e mais devagar onde o giro passaria do limite ----
      let freio = new Float64Array(n).fill(1), qs; const parado = new Set(par.filter(m => m.p.papel).map(m => m.j)); // diante do painel de papel a câmera para 5 s: ele abre, mostra o jardim e fecha
      for (let volta = 0; volta < 4; volta++) {
        const tt = [0]; for (let j = 1; j < n; j++) { let v = 1; for (const [, a, b] of naEscada) if (arco[j] > a - 0.2 && arco[j] < b + 0.2) v = 0.6; for (const m of par) v = Math.min(v, 0.2 + 0.8 * macio(Math.abs(arco[j] - m.s) / 1.1)); v = Math.min(v, 0.15 + 0.85 * macio(arco[j] / 1.2), 0.15 + 0.85 * macio((arco[n - 1] - arco[j]) / 1.2)); tt.push(tt[j - 1] + (arco[j] - arco[j - 1]) / (vel * v) * freio[j] + (parado.has(j) ? 5 : 0)); }
        const dur = tt[n - 1], N = Math.max(2, Math.ceil(dur * 30)); qs = []; let j = 0; for (let f = 0; f <= N; f++) { const t = dur * f / N; while (j < n - 2 && tt[j + 1] < t) j++; const k = entre((t - tt[j]) / (tt[j + 1] - tt[j] || 1), 0, 1), m = (a, b) => a + (b - a) * k; qs.push({ x: m(C[j][0], C[j + 1][0]), y: m(C[j][1], C[j + 1][1]), z: m(C[j][2], C[j + 1][2]), r: m(rumo[j], rumo[j + 1]), i: m(incl[j], incl[j + 1]), s: m(arco[j], arco[j + 1]), j }); }
        for (const e of ['r', 'i', 'y']) for (let r = 0; r < 3; r++) { const w = e === 'y' ? 5 : 13, A = qs.map(v => v[e]); let ac = [0]; for (const v of A) ac.push(ac[ac.length - 1] + v); qs.forEach((v, f) => { const m = Math.min(w, f, qs.length - 1 - f); v[e] = (ac[f + m + 1] - ac[f - m]) / (2 * m + 1); }); }
        qs.dur = dur; qs.tt = tt; let pior = 0; const novo = Float64Array.from(freio); for (let f = 1; f < qs.length; f++) { const g = Math.abs(qs[f].r - qs[f - 1].r) / G * (N / dur); pior = Math.max(pior, g); if (g > 70) for (let e = Math.max(0, qs[f].j - 14); e < Math.min(n, qs[f].j + 14); e++) novo[e] = Math.min(2.6, Math.max(novo[e], freio[e] * Math.min(1.5, g / 70))); } if (pior <= 74) break; freio = novo;
      }
      { // teto de giro garantido: a média de duas passadas limitadas (ida e volta) antecipa a curva e nunca passa do limite
        const passo = MAXGIRO * G * qs.dur / (qs.length - 1), lim = (A) => { const o = [A[0]]; for (let f = 1; f < A.length; f++) o.push(o[f - 1] + entre(A[f] - o[f - 1], -passo, passo)); return o; }, A = qs.map(v => v.r), a = lim(A), b = lim([...A].reverse()).reverse(); let s = a.map((v, f) => (v + b[f]) / 2);
        for (let r = 0; r < 2; r++) { const w = 10, B = s; s = B.map((_, f) => { const m = Math.min(w, f, B.length - 1 - f); let k = 0; for (let e = -m; e <= m; e++) k += B[f + e]; return k / (2 * m + 1); }); } qs.giro = 0; qs.forEach((v, f) => { v.r = s[f]; if (f) qs.giro = Math.max(qs.giro, Math.abs(s[f] - s[f - 1]) / G * (qs.length - 1) / qs.dur); }); }
      const N = qs.length - 1, eventos = [], sumir = [], tDe = s => { let a = 0, b = n - 1; if (s <= 0) return 0; if (s >= arco[b]) return qs.dur + 9; while (a < b - 1) { const m = (a + b) >> 1; arco[m] < s ? a = m : b = m; } return qs.tt[b]; };
      const lugarEm = t => { const u = entre(t / qs.dur, 0, 1) * N, f = Math.min(N - 1, u | 0), k = u - f, a = qs[f], b = qs[f + 1]; return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k]; };
      const abertura = (e, t) => t < e.t0 || t > e.t1 + e.seg ? 0 : e.max * (t < e.t1 ? macio((t - e.t0) / e.seg) : 1 - macio((t - e.t1) / e.seg));
      let pecasQueAbrem, veus; // a conta das portas só é feita para o trajeto escolhido, no primeiro uso
      function preparaPortas() { if (veus) return;
      if (J.abre) {
        const passagens = portas.map(([p, j, g, k]) => { if (j < 0) { const s = arco[Math.min(n - 1, idx[k])]; return { p, g, a: s, b: s, fica: true }; } const c = p.obj.position; let m = idx[Math.max(0, j - 1)], d = 1e9; for (let q = m; q <= Math.min(n - 1, idx[Math.min(j, idx.length - 1)] + 8); q++) { const e = Math.hypot(C[q][0] - c.x, C[q][2] - c.z); if (e < d) { d = e; m = q; } } return { p, g, a: arco[m], b: arco[m] }; }).sort((a, b) => a.a - b.a);
        const grupos = []; for (const q of passagens) { const u = grupos.filter(x => x.p === q.p).pop(); if (u && q.a - u.b < 4.5) { u.b = q.b; u.fica ||= q.fica; } else grupos.push(q); } // volta logo pela mesma porta: ela espera aberta
        for (const q of grupos) { const e = girar(q); e ? eventos.push(e) : sumir.push(q.p); }
        for (const [p, a, b] of naEscada) { const t0 = tDe(a - 1.1) - 1.5; eventos.push({ p, sentido: 1, max: 1, seg: 1.5, t0, t1: tDe(b + 1.1) }); }
        for (const m of par) if (m.p.janela && J.abre.pode(m.p.janela)) { const p = m.p.janela, u = qs.tt[m.j]; if (m.p.papel) eventos.push({ p, sentido: m.p.n.para[0] === p.r ? 1 : -1, max: 1, seg: 1.2, t0: u - 4.8, t1: u - 1.3 }); else eventos.push({ p, sentido: m.p.n.para[0] === p.r ? 1 : -1, max: 1, seg: 0.9, t0: u - 1.3, t1: u + 1.4 }); } // a janela do close abre para fora
      } else for (const [p] of portas) sumir.push(p);
      function girar({ p, g, a, b, fica }) { // para que lado e quanto a porta abre sem encostar na lente nem nos móveis; null = não tem jeito
        const F = Abre.FOLHAS[p.t]; if (!F) return null; const c = p.obj.position, f = DIR[p.r], longe = g === p.r ? 1 : -1, perto = fica ? 1 : 1.35;
        const local = (x, z) => [(x - c.x) * f[1] - (z - c.z) * f[0], (x - c.x) * f[0] + (z - c.z) * f[1]], ponto = ([ex, d, comp, graus], s, u, r) => [ex + d * comp * r * Math.cos(graus * G * u), s * (0.06 + comp * r * Math.sin(graus * G * u))];
        for (const folga of [0.4, 0.3]) for (const max of [1, 0.9, 0.8]) for (const sentido of fica ? [longe] : [longe, -longe]) {
          const [i, k] = sentido > 0 ? [p.i + f[0], p.k + f[1]] : [p.i, p.k], caixas = M.moveisEm(i, k, p.l).map(b => { const [x0, z0] = local(b.min.x, b.min.z), [x1, z1] = local(b.max.x, b.max.z); return [Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]; });
          const bate = F.some(q => { for (let u = 0; u <= max + 1e-6; u += max / 10) for (let r = 0.2; r <= 1; r += 0.1) { const [x, z] = ponto(q, sentido, u, r); if (caixas.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3])) return true; } return false; }); if (bate) continue;
          for (const depois of [1.35, 1.8, 2.4, 1e3]) {
            const e = { p, sentido, max, seg: 0.9, t0: tDe(a - perto) - 0.9, t1: tDe(b + (fica ? depois - 0.35 : depois)) }; let livre = true;
            for (let t = Math.max(0, e.t0); livre && t <= Math.min(qs.dur, e.t1 + e.seg); t += 0.04) { const [x, y, z] = lugarEm(t); if (Math.abs(y - (0.4 + p.l * H)) > 1.6) continue; const [lx, lz] = local(x, z), u = abertura(e, t); for (const q of F) { const A = ponto(q, sentido, u, 0), B = ponto(q, sentido, u, 1), dx = B[0] - A[0], dz = B[1] - A[1], w = entre(((lx - A[0]) * dx + (lz - A[1]) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(lx - A[0] - dx * w, lz - A[1] - dz * w) < folga) { livre = false; break; } } }
            if (livre) return e;
          }
        }
        return null;
      }
      pecasQueAbrem = [...new Set(eventos.map(e => e.p))].map(p => [p, eventos.filter(e => e.p === p)]); veus = [...new Set(sumir)].map(p => [p, p.obj.position]); }
      return { dur: qs.dur, giroMax: qs.giro, metros: arco[n - 1], vel, paradas: par.map(m => ({ t: qs.tt[m.j], l: m.p.n.l, moveis: m.p.extra ? 0 : m.p.vis.length, que: m.p.janela ? 'janela' : m.p.ultima ? 'varanda' : 'cômodo' })), pontos: qs, eventos, sumir, preparaPortas,
        pose(t) { preparaPortas(); const u = entre(t / qs.dur, 0, 1) * N, f = Math.min(N - 1, u | 0), k = u - f, a = qs[f], b = qs[f + 1], m = e => a[e] + (b[e] - a[e]) * k, v = (b.s - a.s) * N / qs.dur, x = m('x'), z = m('z'), y = m('y') + OLHO + Math.sin(m('s') * 2 * Math.PI / 0.75) * 0.009 * Math.min(1, v), r = m('r'), i = m('i') - 0.13, s = m('s');
          return { o: [x, y, z], a: [x + Math.sin(r), y + i, z + Math.cos(r)], abre: pecasQueAbrem.map(([p, es]) => { let u = 0, s = es[0].sentido; for (const e of es) { const v = abertura(e, t); if (v > u) { u = v; s = e.sentido; } } return [p, u, s]; }), portas: veus.map(([p, c]) => { const d = Math.hypot(c.x - x, c.z - z); return [p, Math.abs(c.y + 1.4 - y) > 1.6 ? 1 : macio((d - 1.1) / 0.9)]; }) }; } };
    }
  }
  // toque no jogo: por onde o carpinteiro vai de `de` (casa {i,k,l}) até o lugar em pé mais perto de `alvo`; sem alvo, sai para o chão de fora
  function trajeto(J, T, de, alvo, soFora) {
    const M = mundo(J, T, true), c = M.caminhos([de]); let fim = null, nota = 1e9;
    for (const q of c.values()) { const { i, k, l } = q.n; if (!M.pisa(i, k, l) || (soFora && l >= 0)) continue; const [x, z] = meio(i, k);
      const n = alvo ? Math.hypot(x - alvo.x, z - alvo.z) + Math.abs(M.altura(q.n) - alvo.y) * 1.5 + q.d * 0.01 : l < 0 ? q.d : 1e9;
      if (n < nota) { nota = n; fim = q; } }
    if (!fim) return null;
    const passos = M.volta(fim), pontos = [], poe = (x, z, y, mais) => pontos.push({ x, y, z, ...mais });
    poe(...meio(de.i, de.k), M.altura(de), { no: de });
    for (let j = 1; j < passos.length; j++) {
      const p = passos[j], ant = passos[j - 1], [x, z] = meio(ant.n.i, ant.n.k), ya = M.altura(ant.n), yb = M.altura(p.n);
      if (p.al) { poe(x, z, yb, { no: p.n }); continue; }
      const [a, b] = DIR[p.g], mx = x + a, mz = z + b; let lado = p.via?.lado || passos[j + 1]?.via?.lado || [0, 0];
      if (M.borda(ant.n.i, ant.n.k, M.piso(ant.n), p.g)?.t === 'arcada') lado = [b * 0.45, a * 0.45]; // por um dos dois arcos
      if (p.porta) pontos.at(-1).porta = [p.porta, DIR[p.porta.r][0] * a + DIR[p.porta.r][1] * b > 0 ? 1 : -1];
      for (const [u, w] of p.via || []) poe(x + u, z + w, ya);
      if (p.sobe) { // meia escada fica de lado na casa: ele sobe por cima dela, não pelo meio
        const q = M.escadas(ant.n.i + a, ant.n.k + b, p.sobe > 0 ? ant.n.l : ant.n.l - 1)[0]; let ux = 0, uz = 0;
        if (q && /^meia/.test(q.t) && q.obj) { q.obj.updateMatrixWorld(true); const cx = new T.Box3().setFromObject(q.obj).getCenter(new T.Vector3()), [ex, ez] = meio(q.i, q.k); if (a) uz = cx.z - ez; else ux = cx.x - ex; }
        poe(mx + ux, mz + uz, ya); poe(mx + a * 2 + ux, mz + b * 2 + uz, yb); }
      else { poe(mx + lado[0] - a * 0.35, mz + lado[1] - b * 0.35, ya); poe(mx + lado[0] + a * 0.35, mz + lado[1] + b * 0.35, yb); }
      if (M.pisa(p.n.i, p.n.k, p.n.l)) poe(...meio(p.n.i, p.n.k), yb, { no: p.n }); else pontos.at(-1).no = p.n;
      if (p.porta) pontos.at(-1).fecha = p.porta;
    }
    return { pontos, fim: fim.n };
  }
  return { planeja, trajeto, mundo };
})();
