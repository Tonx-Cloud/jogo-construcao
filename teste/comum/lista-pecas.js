// Lista de peças do menu de construir: abas, prateleiras, materiais e o que cada toque faz. Não desenha nada: quem mostra é a estante.js.
(function () {
  const PAGINAS = [
    ['Construir', ['Base', 'Parede', 'Telhado', 'Pisos', 'Escada', 'Metade', 'Fachada']],
    ['Mobiliar', ['Sala', 'Quarto', 'Cozinha', 'Luz', 'Mesas', 'Bar', 'Japão', 'China', 'Viagem']],
    ['Lá fora', ['Jardim', 'Passeio', 'Água', 'Mundo', 'Quintal']],
    ['Cidade', ['Rua', 'Loja', 'Escola', 'Saúde', 'Academia', 'Cais', 'Feira', 'Barbearia', 'Mercado', 'Hotel']],
  ];
  const paginaDe = c => { const n = PAGINAS.findIndex(([, cs]) => cs.includes(c.dentroDe || c.nome)); return n >= 0 ? n : c.cidade ? 3 : 1; };
  const acoes = []; // botões extras no pé da estante: { nome(aba) -> texto ou '', faz(aba) }
  // a prateleira já diz que é metade
  const curto = (nome, cat) => cat === 'Metade' ? nome.replace(/^Mei[ao] (.)/, (_, l) => l.toUpperCase()) : nome;

  function criar({ J, FASE, MODO }) {
    const cs = J.CATEGORIAS, daPagina = p => cs.filter(c => !c.dentroDe && paginaDe(c) === p).sort((a, b) => { const o = PAGINAS[p][1], n = c => (o.indexOf(c.nome) + 1) || 99; return n(a) - n(b) || cs.indexOf(a) - cs.indexOf(b); }).flatMap(c => [c, ...cs.filter(q => q.dentroDe === c.nome)]);
    const usadas = []; let pagina = 0; // usadas: do último para o primeiro, uma vez cada
    const dado = (t, cat) => ({ t, nome: J.PECAS[t], curto: curto(J.PECAS[t], cat), sim: t === J.estado().escolhida });
    const estrutura = t => Pecas.ESTRUTURA.includes(t);
    const lista = {
      estrutura, pagina: () => pagina, irParaPagina(p) { pagina = p; },
      paginas: () => PAGINAS.map(([nome], n) => ({ n, nome, sim: n === pagina })),
      prateleiras() {
        const fila = MODO ? MODO.fila() : [], daqui = t => paginaDe(cs.find(c => c.pecas.includes(t)) || cs[0]) === pagina;
        const agora = [...new Set([...fila.map(p => p.t), ...usadas.map(p => p.t)])].filter(t => J.PECAS[t] && daqui(t)).slice(0, 8), vez = fila[0] && fila[0].t;
        return [...(agora.length ? [{ nome: fila.some(p => daqui(p.t)) ? 'Agora' : 'Usadas por último', pecas: agora.map(t => ({ ...dado(t), vez: t === vez })) }] : []), ...daPagina(pagina).map(c => ({ nome: c.dentroDe ? `${c.dentroDe}: ${c.nome.toLowerCase()}` : c.nome, pecas: c.pecas.map(t => dado(t, c.nome)) }))];
      },
      figura: (t, m) => J.miniatura(t, m), // cada peça é desenhada uma vez por material e fica guardada; a coluna da direita usa esta mesma figura
      material: () => pagina ? '' : Pecas.ACABAMENTOS[J.estado().acabamento].nome,
      materiais() { const e = J.estado(), t = e.escolhida && estrutura(e.escolhida) ? e.escolhida : 'parede'; return Pecas.ACABAMENTOS.map((a, m) => ({ t, m, nome: a.nome, sim: m === e.acabamento, falta: !FASE && !Carteira.tem(m) })); }, // na fase o material é emprestado
      botoes: () => acoes.map((a, n) => ({ n, nome: a.nome(PAGINAS[pagina][0]) })).filter(b => b.nome),
      ultimas: () => usadas.slice(0, 4),
      // ---------- toques ----------
      irParaVez() { const v = MODO && MODO.fila()[0], c = v && cs.find(q => q.pecas.includes(v.t)); if (c) pagina = paginaDe(c); },
      acionar(n) { acoes[n].faz(PAGINAS[pagina][0]); },
      acabar: m => J.acabar(m),
      escolher(t, m) { if (m !== undefined && estrutura(t) && J.estado().acabamento !== m) J.acabar(m); if (J.estado().escolhida !== t) J.escolher(t); },
    };
    const usou = (t, m) => { const n = usadas.findIndex(p => p.t === t && p.m === m); if (n === 0) return; if (n > 0) usadas.splice(n, 1); usadas.unshift({ t, m }); };
    for (const p of J.mapa.values()) usou(p.t, p.m || 0);
    J.ouvir(() => { const e = J.estado(); if (e.escolhida) usou(e.escolhida, estrutura(e.escolhida) ? e.acabamento : 0); });
    return lista;
  }
  window.ListaPecas = { PAGINAS, paginaDe, acoes, curto, criar };
})();
