// Jogo de peças pela metade. Carregar depois de pecas-novas.js e antes de materiais.js. As regras de encaixe ficam em motor.js (Pecas.METADES).
(function () {
  const T = THREE, { H, FORMAS, PECAS, CATEGORIAS, vao, acabamentoParede, postes } = Pecas;

  // desenha a peça inteira e tira a fatia (a, b) do eixo, juntando o que sobra: assim postes, beiradas e relevo de cada material continuam certos
  function semFatia(o, desenhar, eixo, a, b, anda = 0) {
    const listas = [o.partes, o.luzes, o.vidros], n = listas.map(l => l.length), nb = o.brilhos.length; desenhar(o); o.brilhos.length = nb;
    const e = 'xyz'.indexOf(eixo);
    listas.forEach((l, q) => { for (let j = n[q]; j < l.length; j++) l[j] = corta(l[j], e, a, b, anda); for (let j = l.length - 1; j >= n[q]; j--) if (!l[j]) l.splice(j, 1); });
    return o;
  }
  function corta(g, e, a, b, anda) {
    const nomes = Object.keys(g.attributes), at = nomes.map(k => g.attributes[k].array), sai = nomes.map(() => []), total = g.attributes.position.count, ip = nomes.indexOf('position');
    const poe = (vs, desloca) => { for (let j = 1; j + 1 < vs.length; j++) for (const v of [vs[0], vs[j], vs[j + 1]]) v.forEach((x, q) => { for (let c = 0; c < 3; c++) sai[q].push(q === ip && c === e ? x[c] + desloca : x[c]); }); };
    for (let t = 0; t < total; t += 3) {
      const tri = [0, 1, 2].map(v => at.map(l => [l[(t + v) * 3], l[(t + v) * 3 + 1], l[(t + v) * 3 + 2]])), c = tri.map(v => v[ip][e]);
      for (const [lim, s, desloca] of [[a, -1, anda], [b, 1, anda - (b - a)]]) {
        const fora = c.map(x => (x - lim) * s); if (fora.every(x => x <= 0)) continue; if (fora.every(x => x >= 0)) { poe(tri, desloca); continue; }
        const vs = []; tri.forEach((v, j) => { const u = (j + 1) % 3, w = tri[u]; if (fora[j] >= 0) vs.push(v); if (fora[j] * fora[u] < 0) { const m = fora[j] / (fora[j] - fora[u]); vs.push(v.map((x, q) => x.map((y, k) => y + (w[q][k] - y) * m))); } }); poe(vs, desloca);
      }
    }
    if (!sai[ip].length) return null; const r = new T.BufferGeometry(); nomes.forEach((k, q) => r.setAttribute(k, new T.Float32BufferAttribute(sai[q], 3))); return r;
  }
  const inteira = t => o => FORMAS[t](o), meia = (t, eixo, a, b, anda) => o => semFatia(o, inteira(t), eixo, a, b, anda);
  // meia largura: a parede vai de x = -1 a x = 0
  const X = -0.5, muda = pts => pts.map(([x, y]) => [x + X, y]), redondo = (r, y) => Array.from({ length: 22 }, (_, j) => [Math.cos(j / 11 * Math.PI) * r, y + Math.sin(j / 11 * Math.PI) * r]), painel = (o, pts, furo) => o.chapa(pts, o.est.esp, o.est.c.parede, { furo, base: o.est.c.parede2 });

  const N = {
    meiaparede: meia('parede', 'x', -0.5, 0.5), meiacerca: meia('cerca', 'x', -0.5, 0.5), mureta: meia('parede', 'y', 0.5, 1.62),
    meiajanela(o) {
      const e = o.est, c = e.c, fino = Math.min(e.bisel, 0.04), furo = muda(e.janelaRedonda ? redondo(0.25, 1.25) : vao(0.42, 1.1, Math.min(0.3, e.arco[0] * 0.6), e.arco[1], 0.68)), fora = muda(e.janelaRedonda ? redondo(0.36, 1.25) : vao(0.6, 1.24, Math.min(0.36, e.arco[0] * 0.6 + 0.05), e.arco[1], 0.62));
      painel(o, [[-0.97, 0], [-0.03, 0], [-0.03, H], [-0.97, H]], furo); o.chapa(fora, e.esp + 0.14, c.moldura, { bisel: fino, furo: furo.map(([x, y]) => [X + (x - X) * 0.93, 1.22 + (y - 1.22) * 0.96]) }); Pecas.vidraca(o, furo, () => o.chapa(furo, 0.06, c.vidro, { luz: e.acesa, bisel: 0.01, base: c.vidro2 }).bloco(e.janelaRedonda ? 0.48 : 0.4, 0.06, 0.12, c.moldura, { x: X, y: 1.25, r: 0.025, seg: 1 }), [-1], 1.25);
      for (const z of [1, -1]) o.bloco(0.68, 0.1, 0.18, c.moldura2, { x: X, y: 0.6, z: z * (e.esp / 2 + 0.07), r: 0.04, seg: 1 }); semFatia(o, acabamentoParede, 'x', -0.5, 0.5); if (e.acesa) for (const z of [0.3, -0.3]) o.brilhos.push([X, 1.2, z, 1.3]);
    },
    meiapassagem(o) { // vão aberto, sem porta: é por ela que se passa ao lado da escada
      const e = o.est, c = e.c, [ry, n] = e.arcoPorta, r = Math.min(0.36, ry * 0.7), d = muda(vao(0.66, 1.86, r, n)), f = muda(vao(0.84, 1.97, r + 0.06, n));
      painel(o, [[-0.97, 0], ...d, [-0.03, 0], [-0.03, H], [-0.97, H]]); o.chapa([...f, ...d.map(([x, y]) => [X + (x - X) * 0.97, y - 0.02]).reverse()], e.esp + 0.16, c.moldura, { bisel: Math.min(e.bisel, 0.04) });
      semFatia(o, () => { postes(o, H); if (e.vigas) o.bloco(1.9, 0.16, e.esp + 0.08, c.viga, { y: H - 0.1 }); }, 'x', -0.5, 0.5);
    },
    // meia célula do lado da frente (z de 0 a 1)
    meiabase: meia('fundacao', 'z', -0.5, 0.5, 1), meiopiso: meia('piso', 'z', -0.5, 0.5, 1),
    meiotelhado: meia('telhado', 'x', -0.5, 0.5), meiotelhadodir: meia('telhado', 'x', -0.5, 0.5, 1),
    meiaescada: meia('escada', 'x', -0.42, 0.42, -0.02), meiaescadadir: meia('escada', 'x', -0.42, 0.42, 0.86),
    parededomeio: inteira('parede'), portadomeio: inteira('porta'), janeladomeio: inteira('janela'), cercadomeio: inteira('cerca'), empenadomeio: inteira('empena'),
  };
  Object.assign(FORMAS, N);
  Object.assign(PECAS, {
    meiaparede: 'Meia parede', meiajanela: 'Meia janela', meiapassagem: 'Meia passagem', meiacerca: 'Meia cerca', mureta: 'Mureta', meiabase: 'Meia fundação', meiopiso: 'Meio piso', meiotelhado: 'Meio telhado', meiotelhadodir: 'Meio telhado direito', meiaescada: 'Meia escada', meiaescadadir: 'Meia escada direita',
    parededomeio: 'Parede do meio', portadomeio: 'Porta do meio', janeladomeio: 'Janela do meio', cercadomeio: 'Cerca do meio', empenadomeio: 'Lateral do meio',
  });
  Pecas.METADES = { meiaparede: 'borda', meiajanela: 'borda', meiapassagem: 'borda', meiacerca: 'borda', meiabase: 'frente', meiopiso: 'frente', meiotelhado: 'esq', meiotelhadodir: 'dir', meiaescada: 'esq', meiaescadadir: 'dir' };
  const pecas = Object.keys(N); CATEGORIAS.splice(4, 0, { nome: 'Metade', pecas }); Pecas.ESTRUTURA.push(...pecas);
  Pecas.PAREDES_NOVAS.push('meiaparede', 'meiajanela', 'meiapassagem'); Pecas.CERCAS_NOVAS.push('meiacerca', 'mureta');
  Object.assign(Pecas.FAMILIAS, { meiabase: 'c', meiopiso: 'c', meiotelhado: 't', meiotelhadodir: 't' }); for (const t of pecas) if (/domeio$/.test(t)) Pecas.FAMILIAS[t] = 'n';
  Object.assign(Pecas.IGUAIS, { meiotelhado: 'telhado', meiotelhadodir: 'telhado' });
  Object.assign(Pecas.ALTURAS, { meiaparede: 1.1, meiajanela: 1.1, meiapassagem: 1.1, meiacerca: 0.5, mureta: 0.5, meiabase: 0.4, meiopiso: 0, meiotelhado: 0.75, meiotelhadodir: 0.75, meiaescada: 1.1, meiaescadadir: 1.1, parededomeio: 1.1, portadomeio: 1.1, janeladomeio: 1.1, cercadomeio: 0.5, empenadomeio: 0.75 });
})();
