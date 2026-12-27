// Lista de peças do menu de construir: páginas, categorias, folhas dos telhados e o que cada toque faz. Não desenha nada: quem mostra é a tela (hoje roda.js).
(function () {
  // até 10 categorias por página: com mais que isso a fatia da roda fica menor que um dedo no celular. As que ainda não existem já têm lugar.
  const PAGINAS = [
    ['Construir', ['Base', 'Parede', 'Telhado', 'Pisos', 'Escada', 'Metade', 'Fachada']],
    ['Mobiliar', ['Sala', 'Quarto', 'Cozinha', 'Luz', 'Mesas', 'Bar', 'Japão', 'China', 'Viagem']],
    ['Lá fora', ['Jardim', 'Passeio', 'Água', 'Mundo', 'Quintal']],
    ['Cidade', ['Rua', 'Loja', 'Escola', 'Saúde', 'Academia', 'Cais', 'Feira', 'Barbearia', 'Mercado', 'Hotel']],
  ];
  const paginaDe = c => { const n = PAGINAS.findIndex(([, cs]) => cs.includes(c.dentroDe || c.nome)); return n >= 0 ? n : c.cidade ? 3 : 1; };
  const acoes = []; // botões extras da categoria: { nome(categoria) -> texto ou '', faz(categoria) }
  // a categoria já diz que é metade
  const curto = (nome, cat) => cat === 'Metade' ? nome.replace(/^Mei[ao] (.)/, (_, l) => l.toUpperCase()) : nome;

  function criar({ J, FASE, MODO }) {
    const cs = J.CATEGORIAS, daPagina = p => cs.map((c, i) => i).filter(i => !cs[i].dentroDe && paginaDe(cs[i]) === p).sort((a, b) => { const o = PAGINAS[p][1], n = i => (o.indexOf(cs[i].nome) + 1) || 99; return n(a) - n(b) || a - b; });
    let cat = daPagina(0)[0], folha = 0; // folha dos telhados: 0 = os do material escolhido, depois todos, uma categoria por vez
    const ultima = PAGINAS.map((_, p) => daPagina(p)[0]); // cada página volta na categoria em que estava
    const doTelhado = () => cs.filter(c => c.nome === 'Telhado' || c.dentroDe === 'Telhado');
    function pecas() {
      const c = cs[cat]; if (c.nome !== 'Telhado') return c.pecas; if (folha) return doTelhado()[folha - 1].pecas;
      const pedidas = FASE && !MODO.jeito() ? [...new Set(FASE.etapas.flatMap(e => e.pecas.map(p => p.t)))].filter(t => doTelhado().some(q => q.pecas.includes(t))) : []; // na fase, o que o projeto pede
      return pedidas.length ? pedidas : Pecas.telhadosDe(J.estado().acabamento);
    }
    const lista = {
      categoria: () => cs[cat], pagina: () => paginaDe(cs[cat]),
      paginas: () => PAGINAS.map(([nome], n) => ({ n, nome, sim: n === lista.pagina() })),
      categorias: () => daPagina(lista.pagina()).map(n => ({ n, nome: cs[n].nome, sim: n === cat })),
      pecas() { const esc = J.estado().escolhida, vez = MODO && MODO.vez(); return pecas().map(t => ({ t, nome: J.PECAS[t], curto: curto(J.PECAS[t], cs[cat].nome), sim: t === esc, vez: t === vez })); },
      figura: (t, m) => J.miniatura(t, m), // cada peça é desenhada uma vez por material e fica guardada; o botão Próxima usa esta mesma figura
      folha: () => cs[cat].nome !== 'Telhado' ? '' : !folha ? 'Ver todos' : folha < doTelhado().length ? 'Mais telhados' : 'Só os deste material',
      material: () => pecas().some(t => Pecas.ESTRUTURA.includes(t)) ? Pecas.ACABAMENTOS[J.estado().acabamento].nome : '',
      botoes: () => acoes.map((a, n) => ({ n, nome: a.nome(cs[cat]) })).filter(b => b.nome),
      // ---------- toques ----------
      irPara(i) { cat = i; folha = 0; ultima[lista.pagina()] = i; },
      irParaPagina(p) { lista.irPara(ultima[p]); },
      irParaPeca(t) { // a peça pode estar numa folha dos telhados, que mora dentro de Telhado
        const c = cs.find(q => q.pecas.includes(t)); if (!c) return; lista.irPara(cs.findIndex(q => q.nome === (c.dentroDe || c.nome))); if (!pecas().includes(t)) folha = doTelhado().indexOf(c) + 1;
      },
      irParaVez() { const v = MODO && MODO.vez(); if (v) lista.irParaPeca(v); },
      virarFolha() { folha = (folha + 1) % (doTelhado().length + 1); },
      trocarMaterial() { let m = J.estado().acabamento; do m = (m + 1) % Pecas.ACABAMENTOS.length; while (!FASE && !Carteira.tem(m)); J.acabar(m); }, // na fase o material é emprestado
      acionar(n) { acoes[n].faz(cs[cat]); },
      escolher(t) { if (J.estado().escolhida !== t) J.escolher(t); },
    };
    return lista;
  }
  window.ListaPecas = { PAGINAS, paginaDe, acoes, curto, criar };
})();
