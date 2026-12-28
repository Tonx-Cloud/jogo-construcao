// O alcance do desenho na rua da cidade: mede o tempo de cada quadro e encurta ou estica sozinho, devagar e com folga.
// Não usa three.js nem a página: as mesmas contas rodam no node (testes/cidade_alcance.js).
//   const a = Alcance.criar({ inicio }); a.quadro(ms) a cada quadro; a.valor = alcance em metros, já amaciado; a.meta = para onde ele vai
//   Alcance.perto(d, A, antes)  -> a casa a d metros usa a versão completa?        (entra a 0,42 A, sai a 0,5 A)
//   Alcance.guardar(d, A, tem)  -> a versão completa fica na memória?              (entra a 0,5 A + 10 m, sai a 0,5 A + 24 m)
//   Alcance.some(d, Aef, antes) -> a casa já sumiu inteira na neblina?             (some a Aef + 8 m, volta a Aef + 6 m)
(function () {
  const entre = (v, a, b) => Math.max(a, Math.min(b, v));
  const PADRAO = {
    min: 16, max: 90, inicio: 60, // metros
    janela: 900, // ms de quadros somados antes de decidir
    lentas: 2, rapidas: 4, // janelas seguidas para encurtar e para esticar: encurta logo, estica com calma
    lento: 28, rapido: 20, // ms por quadro; entre os dois fica a folga, onde nada muda
    corta: 0.84, cresce: 1.1, // quanto a meta muda de cada vez
    desce: 6, sobe: 3, // metros por segundo que o alcance anda até a meta: nada pula na tela
    descanso: 25000, descansoMax: 600000, // ms sem passar do ponto em que ficou lento; dobra a cada tentativa que dá errado
    salto: 250, // quadro mais longo que isso é troca de aba ou carga, não é o aparelho
  };
  function criar(o = {}) {
    const c = { ...PADRAO, ...o }, a = {
      c, meta: entre(c.inicio, c.min, c.max), valor: entre(c.inicio, c.min, c.max), media: 0, piso: 16.7, tempo: 0, teto: Infinity, tetoAte: 0, antes: 0, descanso: c.descanso, cortes: 0, esticadas: 0, ultima: '',
      soma: 0, n: 0, nLentas: 0, nRapidas: 0,
      limites() { return { lento: Math.max(c.lento, a.piso * 1.15), rapido: Math.max(c.rapido, a.piso * 1.06) }; }, // piso = o melhor que este aparelho faz; quem só dá 30 quadros por segundo não fica preso no alcance mínimo
      quadro(ms) {
        if (!(ms > 0) || ms > c.salto) { a.soma = a.n = 0; return a.valor; }
        a.tempo += ms; a.soma += ms; a.n++;
        const passo = (a.meta < a.valor ? c.desce : c.sobe) * ms / 1000; a.valor = Math.abs(a.meta - a.valor) <= passo ? a.meta : a.valor + Math.sign(a.meta - a.valor) * passo;
        if (a.soma < c.janela) return a.valor;
        const media = a.media = a.soma / a.n; a.soma = a.n = 0; if (media < a.piso) a.piso = media;
        const { lento, rapido } = a.limites();
        if (media > lento) {
          a.nRapidas = 0; if (++a.nLentas < c.lentas) return a.valor; a.nLentas = 0; if (a.meta <= c.min) { if (a.valor === a.meta) a.piso = media; return a.valor; } // já no mínimo e ainda lento: este é o piso do aparelho, encurtar mais não ajuda
          const falhou = a.ultima === 'estica'; if (falhou) a.descanso = Math.min(c.descansoMax, a.descanso * 2); // esticou e ficou lento: volta para onde estava bom e espera mais antes de tentar de novo
          a.teto = a.meta; a.tetoAte = a.tempo + a.descanso; a.meta = Math.max(c.min, falhou ? a.antes : a.meta * c.corta); a.cortes++; a.ultima = 'corta';
        } else if (media < rapido) {
          a.nLentas = 0; if (++a.nRapidas < c.rapidas || a.valor !== a.meta) return a.valor; a.nRapidas = 0;
          let nova = Math.min(c.max, a.meta * c.cresce); if (a.tempo < a.tetoAte) nova = Math.min(nova, a.teto * 0.9); // fica um degrau abaixo de onde ficou lento
          if (nova > a.meta + 0.5) { a.antes = a.meta; a.meta = nova; a.esticadas++; a.ultima = 'estica'; }
        } else a.nLentas = a.nRapidas = 0;
        return a.valor;
      },
    };
    return a;
  }
  const perto = (d, A, antes) => d < A * (antes ? 0.5 : 0.42);
  const guardar = (d, A, tem) => d < A * 0.5 + (tem ? 24 : 10);
  const some = (d, Aef, antes) => d > Aef + (antes ? 6 : 8);
  (typeof window !== 'undefined' ? window : globalThis).Alcance = { criar, perto, guardar, some, PADRAO };
})();
