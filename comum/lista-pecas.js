// Lista de peças do menu de construir: abas, prateleiras, materiais e o que cada toque faz. Não desenha nada: quem mostra é a estante.js.
(function () {
  const PAGINAS = [
    ['Construir', ['Base', 'Parede', 'Telhado', 'Pisos', 'Escada', 'Metade', 'Fachada', 'Colina']],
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
    const estrutura = t => Pecas.ESTRUTURA.includes(t), estilos = t => (Pecas.VARIANTES || {})[t] || [];
    const jeito = e => estrutura(e.escolhida) ? e.acabamento : estilos(e.escolhida).length ? e.cor % estilos(e.escolhida).length : 0; // material da peça de construção ou estilo do móvel que está na mão
    const lista = {
      estrutura, estilos, jeito, pagina: () => pagina, irParaPagina(p) { pagina = p; },
      paginas: () => PAGINAS.map(([nome], n) => ({ n, nome, sim: n === pagina })),
      prateleiras() {
        const fila = MODO ? MODO.fila() : [], daqui = t => paginaDe(cs.find(c => c.pecas.includes(t)) || cs[0]) === pagina;
        const agora = [...new Set([...fila.map(p => p.t), ...usadas.map(p => p.t)])].filter(t => J.PECAS[t] && daqui(t)).slice(0, 8), vez = fila[0] && fila[0].t;
        return [...(agora.length ? [{ nome: fila.some(p => daqui(p.t)) ? 'Agora' : 'Usadas por último', pecas: agora.map(t => ({ ...dado(t), vez: t === vez })) }] : []), ...daPagina(pagina).map(c => ({ nome: c.dentroDe ? `${c.dentroDe}: ${c.nome.toLowerCase()}` : c.nome, pecas: c.pecas.map(t => dado(t, c.nome)) }))];
      },
      figura: (t, m) => J.miniatura(t, m), // cada peça é desenhada uma vez por material e fica guardada; a coluna da direita usa esta mesma figura
      material: () => pagina ? '' : Pecas.ACABAMENTOS[J.estado().acabamento].nome,
      estilo() { const e = J.estado(), v = e.escolhida ? estilos(e.escolhida) : []; return v.length > 1 ? v[jeito(e)].nome : ''; }, // nome do estilo do móvel que está na mão
      materiais() { const e = J.estado(), t = e.escolhida && estrutura(e.escolhida) ? e.escolhida : 'parede'; return Pecas.ACABAMENTOS.map((a, m) => ({ t, m, nome: a.nome, sim: m === e.acabamento, falta: !FASE && !Carteira.tem(m) })); }, // na fase o material é emprestado
      modelos() { const e = J.estado(), t = e.escolhida; return estilos(t).map((v, m) => ({ t, m, nome: v.nome, sim: m === jeito(e) })); }, // o mesmo móvel em cada estilo
      botoes: () => acoes.map((a, n) => ({ n, nome: a.nome(PAGINAS[pagina][0]) })).filter(b => b.nome),
      ultimas: () => usadas.slice(0, 4),
      // ---------- toques ----------
      irParaVez() { const v = MODO && MODO.fila()[0], c = v && cs.find(q => q.pecas.includes(v.t)); if (c) pagina = paginaDe(c); },
      acionar(n) { acoes[n].faz(PAGINAS[pagina][0]); },
      acabar: m => J.acabar(m), variar: m => J.variar(m),
      escolher(t, m) { if (m !== undefined && estrutura(t) && J.estado().acabamento !== m) J.acabar(m); if (J.estado().escolhida !== t) J.escolher(t); if (m !== undefined && estilos(t).length && jeito(J.estado()) !== m) J.variar(m); },
    };
    // ---------- sugestões da construção livre: olha o que já está na obra e oferece o que combina ----------
    const FORA = ['levantarterra', 'abaixarterra'];
    const contar = l => { const c = new Map(); for (const x of l) c.set(x, (c.get(x) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1]).map(x => x[0]); };
    lista.sugerir = n => {
      const ps = [...J.mapa.values()], tem = new Set(ps.map(p => p.t)), out = [];
      const forte = contar(ps.filter(p => estrutura(p.t)).map(p => p.m || 0))[0] || 0, mat = Carteira.tem(forte) ? forte : 0; // o material que mais aparece na obra
      const vai = (t, m) => { if (out.length < n && J.PECAS[t] && !FORA.includes(t) && !out.some(p => p.t === t)) out.push({ t, m: m ?? (estrutura(t) ? mat : usadas.find(u => u.t === t)?.m || 0) }); };
      if (!ps.length) { for (const t of ['fundacao', 'piso', 'pilar']) vai(t); return out; }
      const recentes = [...new Set([...usadas.map(u => u.t).filter(t => tem.has(t)), ...ps.map(p => p.t).reverse()])];
      if (n > 1) vai(recentes[0]); // a que acabou de usar, para repetir
      // o que ainda falta na casa
      const paredes = ps.filter(p => /^(parede|porta|janela|ripado)/.test(p.t)).length, algum = re => ps.some(p => re.test(p.t)), coberta = ps.some(p => J.cobre(p.t));
      const falta = !paredes ? ['parede', 'porta', 'janela'] : [!algum(/porta/) && 'porta', paredes > 1 && !algum(/janela/) && 'janela', paredes > 3 && !coberta && 'telhado'].filter(Boolean), par = [];
      // parecidas: vizinhas na mesma prateleira do que está em uso, trocando de vez em quando
      for (const t of recentes.slice(0, 4)) {
        const c = cs.find(q => q.pecas.includes(t)); if (!c) continue;
        const i = c.pecas.indexOf(t), perto = c.pecas.filter(q => !tem.has(q)).sort((a, b) => Math.abs(c.pecas.indexOf(a) - i) - Math.abs(c.pecas.indexOf(b) - i)).slice(0, 4);
        if (perto.length) par.push(perto[Math.floor(ps.length / 3) % perto.length]);
      }
      for (let j = 0; j < 4; j++) for (const t of [falta[j], par[j]]) if (t) vai(t); // uma que falta, uma parecida
      for (const t of [...contar(ps.map(p => p.t)), 'fundacao', 'parede', 'porta', 'janela']) vai(t);
      return out;
    };
    const usou = (t, m) => { const n = usadas.findIndex(p => p.t === t && p.m === m); if (n === 0) return; if (n > 0) usadas.splice(n, 1); usadas.unshift({ t, m }); };
    for (const p of J.mapa.values()) usou(p.t, p.m || 0);
    J.ouvir(() => { const e = J.estado(); if (e.escolhida) usou(e.escolhida, jeito(e)); });
    return lista;
  }
  window.ListaPecas = { PAGINAS, paginaDe, acoes, curto, criar };
})();
