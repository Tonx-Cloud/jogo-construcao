// Portas, janelas, portões e alçapão que abrem e fecham. Carregar antes de motor.js, que cria uma por jogo e deixa em J.abre.
// Parada e fechada, a peça é a malha única de sempre (entra em lote). A versão partida em folhas só nasce na primeira vez que aquele tipo e acabamento se mexe.
// J.abre: pode(p) | aberta(p) | abrir(p, o) | fechar(p, o) | alternar(p, o) | por(p, u, sentido) | fecharTudo({ ja }) | abertas() | caminhada(lista) | quadro(agora)
//   o = { sentido: 1 abre para o lado +z da peça, -1 para o outro; seg; som: false }. por() põe na hora, de 0 (fechada) a 1 (aberta), para câmera e gravação.
// Nada disso é salvo: ao abrir o jogo, tudo está fechado, e o arquivo da casa continua igual.
(function () {
  const T = THREE, G = Math.PI / 180, suave = x => x * x * (3 - 2 * x), DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const PORTAS = ['porta', 'portadomeio', 'portadupla', 'portaoferro', ...(window.Pecas?.PORTAS_NOVAS || [])], JANELAS = ['janela', 'meiajanela', 'janeladomeio', 'veneziana', 'oculo', 'shoji'], TIPOS = new Set([...PORTAS, ...JANELAS, 'alcapao']);

  function criar({ mapa, chave, molde, montar, soltar, assentar, sombra, parado, som }) {
    const fora = new Map(); // peça -> { u, de, ate, t0, seg, sentido, folhas }
    let andando = 0;
    const pode = p => !!p && TIPOS.has(p.t), viva = p => mapa.get(chave(p)) === p;
    // janela abre para o lado de fora: o que não tem piso
    const piso = (i, k, l) => ['', ',a', ',b'].some(x => { const q = mapa.get(`c,${i},${k},${l}${x}`); return q && q.t !== 'degrau'; });
    function ladoBom(p) {
      if (p.t === 'alcapao' || /domeio$/.test(p.t)) return 1; const [a, b] = DIR[p.r], aqui = piso(p.i, p.k, p.l), ali = piso(p.i + a, p.k + b, p.l);
      return JANELAS.includes(p.t) ? (ali && !aqui ? -1 : 1) : (aqui && !ali ? -1 : 1); // porta abre para dentro
    }
    function solta(p, sentido) {
      const m = molde(p.t, p.m, p.x), g = montar(m.fixo), folhas = m.folhas.map(({ cfg, geos }) => { const no = new T.Group(), dentro = montar(geos); no.add(dentro); return { cfg, no, dentro }; });
      for (const f of folhas) (f.cfg.pai ? folhas[f.cfg.pai - 1].dentro : g).add(f.no);
      const e = { u: 0, de: 0, ate: 0, t0: 0, seg: 0, sentido: 0, folhas, grupo: g }; vira(e, sentido); fora.set(p, e); soltar(p, g); return e;
    }
    function vira(e, sentido) { // o eixo fica do lado para onde a folha abre
      if (e.sentido === sentido) return; e.sentido = sentido;
      for (const { cfg, no, dentro } of e.folhas) { const [x, y, z] = cfg.em, q = cfg.abre ? z * sentido : z; dentro.position.set(-x, -y, -q); no.position.set(x, y, q); }
    }
    function pinta(e) { for (const { cfg, no } of e.folhas) { if (cfg.abre) no.rotation.y = -cfg.abre * e.sentido * cfg.graus * G * e.u; else cfg.mexe(no, e.u, e.sentido); } sombra(); }
    function larga(p, e) { fora.delete(p); if (e.ate !== e.de) andando--; assentar(p, e.grupo); sombra(); }
    function vai(p, ate, o = {}) {
      if (!pode(p) || !viva(p)) return false; let e = fora.get(p); if (!e && !ate) return false;
      if (!e) e = solta(p, o.sentido || ladoBom(p)); else if (o.sentido && e.u < 0.02) vira(e, o.sentido);
      if (e.ate !== e.de) andando--; const quer = o.seg ?? (p.t === 'alcapao' ? 1.5 : p.t === 'shoji' ? 0.9 : 0.7);
      e.de = e.u; e.ate = ate; e.t0 = performance.now(); e.seg = parado || !quer ? 0 : quer * Math.max(0.25, Math.abs(ate - e.u));
      if (o.som !== false && som) som(ate ? 'abrir' : 'fechar', p);
      if (e.u === ate) { e.de = ate; if (!ate) larga(p, e); return true; }
      andando++; return true;
    }
    const api = {
      TIPOS, PORTAS, JANELAS, pode, aberta: p => { const e = fora.get(p); return !!e && (e.ate > 0.5 || (e.ate === e.de && e.u > 0.5)); }, abertura: p => fora.get(p)?.u || 0,
      abrir: (p, o) => vai(p, 1, o), fechar: (p, o) => vai(p, 0, o), alternar: (p, o) => vai(p, api.aberta(p) ? 0 : 1, o),
      por(p, u, sentido) {
        let e = fora.get(p); if (!e && u <= 0) return; if (!pode(p) || !viva(p)) return; const novo = !e; e ||= solta(p, sentido || ladoBom(p)); if (e.ate !== e.de) { andando--; e.de = e.ate = e.u; }
        if (sentido && e.sentido !== sentido) vira(e, sentido); else if (!novo && u > 0 && Math.abs(e.u - u) < 1e-4) return;
        e.u = e.de = e.ate = Math.max(0, Math.min(1, u)); if (!e.u) return larga(p, e); pinta(e);
      },
      fecharTudo({ ja = false } = {}) { for (const [p, e] of [...fora]) if (!viva(p)) larga(p, e); else if (ja) api.por(p, 0); else vai(p, 0, { som: false }); },
      abertas: () => [...fora].filter(([p, e]) => viva(p) && e.u > 0.5).map(([p, e]) => [p, e.sentido]),
      // lista de Caminhada.pose(t).abre: [[peça, abertura, sentido]]. Quem sai da lista fecha na hora.
      caminhada(lista) { for (const [p, u, s] of lista) { const antes = api.abertura(p); api.por(p, u, s); if (som && !antes !== !u) som(u ? 'abrir' : 'fechar', p); } },
      esquecer(p) { const e = fora.get(p); if (e) larga(p, e); }, // a peça saiu do mapa
      quadro(agora) {
        if (!andando) return;
        for (const [p, e] of fora) { if (e.ate === e.de) continue; const x = e.seg ? Math.max(0, Math.min(1, (agora - e.t0) / 1000 / e.seg)) : 1; e.u = e.de + (e.ate - e.de) * suave(x); pinta(e); if (x === 1) { e.u = e.ate; if (!e.u) larga(p, e); else { e.de = e.ate; andando--; } } }
      },
    };
    return api;
  }
  // folhas das portas para a conta da caminhada: [x do eixo, direção, largura, graus], iguais às de pecas*.js
  const FOLHAS = { porta: [[-0.49, 1, 0.98, 96]], portadupla: [[-0.72, 1, 0.72, 96], [0.72, -1, 0.72, 96]], portaoferro: [[-0.78, 1, 0.76, 92], [0.78, -1, 0.76, 92]], ...(window.Pecas?.FOLHAS_NOVAS || {}) }; // pacote de peças novo registra as portas dele em Pecas.PORTAS_NOVAS e Pecas.FOLHAS_NOVAS
  window.Abre = { criar, TIPOS, PORTAS, JANELAS, FOLHAS };
})();
