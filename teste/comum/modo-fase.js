// Na fase, a pessoa escolhe: seguir as dicas (o projeto guiado) ou fazer do seu jeito (mesmo terreno, casa guardada nas construções dela).
// São duas gavetas: a fase continua em fase:N, e a casa do seu jeito vira a obra jeito-N. Nada é trocado na tela sem antes estar salvo.
(function () {
  const RAIZ = 'jc-teste:', ULTIMO = RAIZ + 'modo', FEITAS = RAIZ + 'fases', DICAS = 'dicas', JEITO = 'jeito', QUIETO = 'quieto'; // quieto = caminho do projeto sem a guia, como era antes
  // até a versão 17 o projeto pedia estas calçadas viradas: quem obedeceu não pode ver a peça em vermelho. fase: [peça, i, k, l, vale o giro velho?, giro certo]
  const GIRO_VELHO = { 4: ['calcadacurva', 3, 5, -1, r => r === 2, 0], 25: ['calcada', 1, 4, -1, r => r % 2 === 0, 1] };
  const conserta = (n, ps) => { const v = GIRO_VELHO[n]; return v ? ps.map(p => v.slice(0, 4).every((x, j) => p[j] === x) && v[4](p[4]) ? [...p.slice(0, 4), v[5], ...p.slice(5)] : p) : ps; };
  const pega = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const grava = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
  const crua = p => [p.t, p.i, p.k, p.l, p.r, p.m || 0], vazia = c => !c.pecas.length && !Object.keys(c.terra || {}).length, marca = p => [p[0], p[1], p[2], p[3], p[4], p[5] || 0].join();
  // casa = { pecas, pisos, tintas }; pisos é o revestimento por vaga e tintas a cor de cada móvel, gravados à parte
  const contem = (a, b) => { const s = new Set(a.pecas.map(marca)); return b.pecas.every(p => s.has(marca(p))) && Object.entries(b.pisos).every(([c, n]) => a.pisos[c] === n) && Object.entries(b.tintas || {}).every(([c, n]) => (a.tintas || {})[c] === n) && Object.entries(b.terra || {}).every(([c, n]) => (a.terra || {})[c] === n); }, iguais = (a, b) => contem(a, b) && contem(b, a);

  // o que fazer com a casa da tela quando a pessoa volta para as dicas: 'fica', 'traz' (a das dicas) ou 'pergunta'
  function aoVoltar(tela, dasDicas, feita) {
    if (vazia(dasDicas) || iguais(tela, dasDicas)) return 'fica';
    if (vazia(tela)) return 'traz';
    return !feita && contem(tela, dasDicas) ? 'fica' : 'pergunta'; // fase já vencida: a casa pronta não se troca sem perguntar
  }
  // próxima peça que dá para pôr agora: primeiro o tipo que já está na mão, depois a ordem do projeto
  function proxima(faltam, mao, J) {
    const da = p => { const q = J.mapa.get(J.chave(p)); return !(q && q.r !== p.r) && !J.motivo(p); }; // o encaixe por cima de outra peça herda o giro dela, então giro errado só sai tirando
    const igual = mao ? faltam.filter(p => p.t === mao.t && (p.m || 0) === (mao.m || 0)) : [];
    return igual.find(da) || faltam.find(da) || null;
  }

  const CSS = `#cartao{width:min(420px,92vw)}#cartao .miolo>p{margin-bottom:10px;opacity:.9}#cartao canvas{display:block;width:100%;height:auto;max-height:26vh;object-fit:contain;border-radius:14px;background:linear-gradient(#4b3f86,#a8628e)}#cartao [hidden]{display:none}
#cartao .op{display:block;width:100%;min-height:76px;margin-top:10px;padding:10px 16px;border-radius:16px;background:#46397c;text-align:left;line-height:1.25}#cartao .op b{display:block;font-size:20px}#cartao .op small{font-size:15px}#cartao .op.sim{background:var(--lume);color:var(--noite)}`;
  const HTML = `<dialog id="cartao"><h2></h2><p></p><canvas width="560" height="420" role="img" aria-label="A casa do projeto"></canvas><button type="button" class="op"><b></b><small></small></button><button type="button" class="op"><b></b><small></small></button></dialog>
<dialog id="pronto"><h2>Sua casa ficou pronta!</h2><p></p><button type="button" id="seguinte">Próxima fase</button><button type="button" class="ok" id="erguer">Ver a construção</button><button type="button" id="passear">Passear pela casa</button><div class="quietos"><button type="button" id="voltardicas">Seguir as dicas</button><button type="button" id="seguirobra">Continuar construindo</button><button type="button" data-i="inicio">Início</button></div></dialog>`;

  function confete() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let j = 0; j < 46; j++) { const d = document.createElement('i'); d.className = 'confete'; d.style.cssText = `left:${Math.random() * 100}vw;background:${['#ffc46b', '#ff8f9e', '#8fd6e0', '#a9e5b8', '#fff0dc'][j % 5]};animation-delay:${Math.random() * 1.4}s`; document.body.append(d); setTimeout(() => d.remove(), 4600); }
  }

  // chamar antes de Motor.criar: diz com que peças a fase abre e onde ela se salva
  function preparar(n, FASE, naRegiao) { // naRegiao = { id, guarda, feita() } da construção que só existe numa região e não tem número
    const q = new URLSearchParams(location.search), GUARDA = naRegiao ? naRegiao.guarda : `${RAIZ}fase:${n}`, MODO = `${ULTIMO}:${naRegiao ? naRegiao.id : n}`, ID = `jeito-${naRegiao ? naRegiao.id : n}`, TINTA = naRegiao ? naRegiao.id : 'fase-' + n;
    const robo = window.parent !== window || q.has('live') || (navigator.webdriver && !q.has('cartao') && !Inicio.aberto()); // live, filmagem e testes automáticos: abre direto, como sempre abriu
    const json = k => { try { return JSON.parse(pega(k)); } catch { return null; } };
    let vista = null; // o texto de fase:N que esta página leu ou gravou por último; se o guardado for outro, alguém gravou por fora
    let estranhas = []; // o que esta versão do jogo não conhece fica guardado e volta para o save como veio, como nas construções livres
    const daFase = () => { vista = pega(GUARDA); const c = json(GUARDA), boa = Array.isArray(c); estranhas = boa ? c.filter(p => !Galeria.boa(p)) : []; return { pecas: boa ? conserta(n, c.filter(Galeria.boa)) : [], pisos: boa ? Galeria.pisosBons(json(GUARDA + ':pisos')) : {}, terra: boa ? Galeria.terraBoa(json(GUARDA + ':terra')) : {}, tintas: boa ? Galeria.lerTintas(TINTA) : {} }; };
    // a fase grava pelo mesmo caminho das construções livres: sem espaço, as fotos saem primeiro; se nem assim couber, a pessoa é avisada
    const guarda = (k, v, tem) => { if (tem) return Galeria.gravar(k, JSON.stringify(v)); try { localStorage.removeItem(k); } catch {} return ''; };
    const gravaFase = c => {
      if (pega(GUARDA) !== vista) return Galeria.avisar('outra');
      const texto = JSON.stringify([...c.pecas, ...estranhas]), casa = Galeria.gravar(GUARDA, texto); if (!casa) vista = texto; // a casa primeiro: armazenamento cheio na cor não pode custar a casa
      const r = casa || guarda(GUARDA + ':terra', c.terra, Object.keys(c.terra || {}).length) || guarda(GUARDA + ':pisos', c.pisos, Object.keys(c.pisos).length), cor = Galeria.gravarTintas(TINTA, c.tintas || {});
      if (r || cor) Galeria.avisar(r); return !r && cor;
    };
    const feita = () => { if (naRegiao) return naRegiao.feita(); try { return JSON.parse(pega(FEITAS)).includes(n); } catch { return false; } };
    const pedido = robo ? null : q.get('modo'), guardado = robo ? null : pega(MODO), filme = q.has('video');
    if (pedido) { q.delete('modo'); history.replaceState(null, '', '?' + q.toString().replace(/=(?=&|$)/g, '')); }
    let modo = [DICAS, JEITO, QUIETO].includes(guardado) ? guardado : null;
    if (pedido === 'projeto' && modo !== DICAS) modo = QUIETO; // a galeria pede a casa da fase, não a que foi feita do seu jeito
    const novaObra = () => { const o = Galeria.nova(ID, `${FASE.nome}, do meu jeito`.slice(0, 40), FASE.mapa.id); o.cores = FASE.paleta || ''; return o; };
    let obra = modo === JEITO ? Galeria.ler(ID) || novaObra() : null, falhou = false;
    const inicio = obra && !vazia(obra) ? obra : daFase(); if (vista === null) vista = pega(GUARDA);
    Galeria.vigiar(() => modo !== JEITO && pega(GUARDA) !== vista);

    function salvar(casa, sempre) {
      let ok = true;
      if (modo !== JEITO) ok = gravaFase(casa);
      else if (sempre || obra.guardada || !iguais(casa, daFase())) ok = Galeria.salvar(obra, casa.pecas, casa.pisos, casa.tintas, casa.terra); // só virou construção da pessoa quando ela mudou alguma coisa
      falhou = !ok; return ok;
    }

    const api = {
      pecas: inicio.pecas, pisos: inicio.pisos, tintas: inicio.tintas || {}, terra: inicio.terra, salvar: (pecas, pisos, tintas, terra) => salvar({ pecas, pisos, tintas, terra }), salvou: () => !falhou, jeito: () => modo === JEITO, obra: () => modo === JEITO ? obra : null, fila: () => [], pronta: () => false, pegar() {}, sugerir() {}, conferiu() {}, entrar() {},
      ligar({ J, GAL, refaz, abrirProjeto, seguir, ultima, seguirDiz }) {
        const el = id => document.getElementById(id), cartao = el('cartao'), ops = [...cartao.querySelectorAll('.op')], tela = () => ({ pecas: [...J.mapa.values()].map(crua), pisos: J.pisos(), tintas: J.tintas ? J.tintas() : {}, terra: J.terras ? J.terras() : {} }), risco = J._.ajudas[J._.ajudas.length - 1];
        const pecaVez = document.createElement('button'), fim = document.createElement('button'); let estado = null, quis = null, entregar = false, etapa = -1, quadro = false;
        pecaVez.type = fim.type = 'button'; pecaVez.id = 'pecadavez'; pecaVez.className = 'bl grande'; fim.className = 'bl bt'; pecaVez.innerHTML = '<img alt=""><span><small>Peça da vez</small><b></b></span>'; fim.id = 'terminei'; fim.textContent = 'Terminei'; el('abrir').after(fim); el('vez').after(pecaVez); pecaVez.hidden = fim.hidden = true;

        // ---------- a peça certa na mão ----------
        const estilosDe = t => ((Pecas.VARIANTES || {})[t] || []).length, naMao = () => { const s = J.estado(), t = s.escolhida; return t && { t, m: Pecas.ESTRUTURA.includes(t) ? s.acabamento : estilosDe(t) ? s.cor % estilosDe(t) : 0 }; };
        const mesma = (p, q) => p.t === q.t && (p.m || 0) === (q.m || 0), todas = () => estado.etapas.flatMap(e => e.faltam);
        // quis = peça que a pessoa pegou na coluna da direita: enquanto couber outra igual, continua nela, mesmo que seja de uma etapa adiante
        const daVez = () => { const e = estado.etapas.find(x => x.faltam.length), dela = quis && proxima(todas().filter(p => mesma(p, quis)), null, J); if (!dela) quis = null; return dela || (e && proxima(e.faltam, naMao(), J)); };
        let figura = '', proximas = [];
        function mostraVez() { // botão grande do rodapé e coluna da direita, com o desenho da peça que vão entregar
          const e = estado && estado.etapas.find(x => x.faltam.length); pecaVez.hidden = !e || modo === JEITO || robo; // nos outros caminhos, tocar nele liga as dicas
          if (pecaVez.hidden) { figura = ''; proximas = []; return; }
          const mao = naMao(), chave = [J.versao(), mao && mao.t, mao && mao.m, quis && quis.t].join(); if (chave === figura) return; figura = chave; // este aviso chega a cada movimento do mouse
          const p = daVez() || e.faltam[0]; pecaVez.firstElementChild.src = J.miniatura(p.t, p.m || 0); pecaVez.querySelector('b').textContent = J.PECAS[p.t]; pecaVez.setAttribute('aria-label', `Peça da vez: ${J.PECAS[p.t]}`);
          const g = [{ t: p.t, m: p.m || 0, n: 0, da: false }];
          for (const q of todas()) { let x = g.find(y => mesma(y, q)); if (!x) g.push(x = { t: q.t, m: q.m || 0, n: 0, da: false }); x.n++; x.da = x.da || !J.motivo(q); }
          proximas = g;
        }
        J.ouvir(mostraVez);
        function entrega(aviso) {
          const n = estado.etapas.findIndex(e => e.faltam.length); if (n < 0) return;
          const s = J.estado(), p = daVez(), nova = etapa >= 0 && n > etapa; etapa = n;
          if (!p) return J.recado('Tire as peças em vermelho pra continuar.');
          const e = estado.etapas.find(x => x.faltam.includes(p));
          if (Pecas.ESTRUTURA.includes(p.t) && s.acabamento !== (p.m || 0)) J.acabar(p.m || 0);
          if (s.escolhida !== p.t) J.escolher(p.t);
          if (estilosDe(p.t) && J.estado().cor % estilosDe(p.t) !== (p.m || 0)) J.variar(p.m || 0);
          J.apontar({ ...p, m: p.m || 0 });
          if (!falhou) J.recado(aviso || `${nova ? 'Etapa pronta! ' : ''}${e.nome}: ${J.PECAS[p.t].toLowerCase()}. ${J.toque ? 'Toque em Confirmar.' : 'Clique pra confirmar.'}`);
        }
        api.fila = () => proximas; api.pronta = () => !!estado && estado.pronta && modo !== JEITO;
        api.pegar = (t, m) => {
          const ps = todas().filter(p => mesma(p, { t, m })); if (!ps.length) return; if (!proxima(ps, null, J)) return J.recado(`${J.PECAS[t]} fica pra depois: ${J.motivo(ps[0]) || 'tem outra peça no lugar'}.`);
          if (modo !== DICAS) aplicar(DICAS, { pegar: false }); quis = { t, m }; entrega();
        };
        api.conferiu = e => { // só no caminho do projeto, e só quando a construção mudou
          estado = e; figura = '';
          if (modo === DICAS && !e.pronta && !J.estado().tirando && J.estado().revestindo == null && !J.estado().cavando && (entregar || J.estado().escolhida)) entrega(); entregar = false; mostraVez();
        };
        J.ouvir(() => { fim.hidden = modo !== JEITO || !J.mapa.size; });
        pecaVez.onclick = api.sugerir = () => { quis = null; modo === DICAS ? entrega() : aplicar(DICAS); };

        // ---------- troca ----------
        function aplicar(novo, { pegar = novo === DICAS, lembrar = true } = {}) {
          modo = novo; document.body.classList.toggle('jeito', novo === JEITO); risco.visible = novo !== JEITO;
          if (lembrar && novo && !robo) { grava(MODO, novo); if (novo !== QUIETO) grava(ULTIMO, novo); }
          el('modo').hidden = robo; el('modo').lastElementChild.textContent = novo === JEITO ? 'Meu jeito' : novo === DICAS ? 'Com dicas' : 'Sem dicas'; el('modo').setAttribute('aria-label', `Trocar entre seguir as dicas e fazer do meu jeito. Agora: ${el('modo').lastElementChild.textContent}`);
          etapa = -1; quis = null; entregar = pegar; if (novo !== DICAS || !pegar) J.cancelar(); refaz(novo === DICAS); fim.hidden = novo !== JEITO || !J.mapa.size; mostraVez();
        }
        const poe = c => { if (!iguais(c, tela())) J.carregar(c.pecas, c.pisos, c.tintas, c.terra); }, naoSalvou = () => { J.recado('Não deu pra salvar esta casa, então não troquei.'); return false; };
        function irJeito() {
          if (modo === JEITO) return true; const o = Galeria.ler(ID), troca = o && !vazia(o) && !iguais(o, tela());
          if (troca && J.mapa.size && !salvar(tela())) return naoSalvou(); GAL.fotografar(); J.cancelar(); obra = o || novaObra();
          modo = JEITO; if (troca) poe(o); aplicar(JEITO);
          J.recado(troca ? 'Esta é a sua casa. A das dicas ficou guardada.' : 'Agora é do seu jeito. O projeto é só inspiração.'); return true;
        }
        function irDicas(qual) { // qual = 'tela' ou 'fase', quando a pessoa já respondeu
          if (modo !== JEITO) { aplicar(DICAS); return true; }
          const agora = tela(), velha = daFase(), acao = qual || aoVoltar(agora, velha, feita()); if (acao === 'pergunta') { perguntar(); return false; }
          const fica = acao === 'fica' || acao === 'tela';
          if (!salvar(agora) && (!fica || !vazia(velha))) return naoSalvou();
          if (qual === 'tela' && !contem(agora, velha)) { const c = Galeria.nova(Galeria.idNovo(), `${FASE.nome}, com as dicas`.slice(0, 40), FASE.mapa.id, velha.pecas); c.pisos = velha.pisos; c.tintas = velha.tintas; c.terra = velha.terra; c.cores = FASE.paleta || ''; if (!Galeria.salvar(c)) return naoSalvou(); }
          GAL.fotografar(); J.cancelar(); modo = DICAS; if (!fica) poe(velha); salvar(tela()); aplicar(DICAS);
          const falta = estado.total - estado.certas, sobra = estado.erradas.length;
          if (!falhou && !estado.pronta) J.recado(`${falta ? `${falta === 1 ? 'Falta 1 peça' : `Faltam ${falta} peças`}, em azul.` : 'Não falta nada.'}${sobra ? ` ${sobra === 1 ? 'Sobra 1' : `Sobram ${sobra}`}, em vermelho.` : ''}`); return true;
        }

        // ---------- cartão ----------
        function mostra(titulo, texto, a, b, imagem) {
          J.cancelar(); cartao.querySelector('h2').textContent = titulo; cartao.querySelector('p').textContent = texto; cartao.querySelector('canvas').hidden = !imagem;
          if (imagem && !quadro) { quadro = true; J.retrato(cartao.querySelector('canvas'), FASE.etapas.flatMap(e => e.pecas), 0.62, false, 'p'); }
          [a, b].forEach((o, i) => { ops[i].querySelector('b').textContent = o.nome; ops[i].querySelector('small').textContent = o.diz; ops[i].classList.toggle('sim', !!o.sim); ops[i].onclick = () => { cartao.close(); o.faz(); }; });
          if (!cartao.open) cartao.showModal(); ops[b.sim ? 1 : 0].focus();
        }
        function escolher() {
          const ult = modo || pega(ULTIMO) || DICAS;
          mostra(FASE.nome, modo ? 'Como você quer continuar?' : `${FASE.mapa.nome}. Como você quer construir?`,
            { nome: 'Seguir as dicas', diz: 'A peça certa vem na mão e o lugar aparece em azul.', sim: ult !== JEITO, faz: () => irDicas() },
            { nome: 'Do meu jeito', diz: 'Mesmo lugar, sua ideia. Fica em Minhas construções.', sim: ult === JEITO, faz: irJeito }, true);
        }
        function perguntar() {
          mostra('Com qual casa?', 'As duas continuam guardadas.',
            { nome: 'Esta aqui', diz: 'As dicas mostram o que falta e o que sobra nela.', sim: true, faz: () => irDicas('tela') },
            { nome: 'A que eu tinha nas dicas', diz: feita() ? 'A casa pronta do projeto.' : 'Continua de onde parou.', faz: () => irDicas('fase') });
        }
        el('modo').onclick = escolher;

        // ---------- terminei ----------
        fim.onclick = () => {
          if (!salvar(tela(), true)) return naoSalvou(); J.cancelar(); J.cao.festa(); J.mestre.festa(); confete();
          const f = feita(); el('pronto').querySelector('p').textContent = `Ela está em Minhas construções.${f ? '' : seguirDiz ? ' Pra levar pra região, siga as dicas: o que já combina com o projeto conta.' : ' Pra abrir a próxima fase, siga as dicas: o que já combina com o projeto conta.'}`; el('seguinte').hidden = !f; el('seguinte').classList.toggle('ok', f); el('erguer').classList.toggle('ok', !f); el('seguinte').textContent = seguirDiz || (ultima ? 'Ver as fases' : 'Próxima fase'); el('voltardicas').hidden = f;
          setTimeout(() => { if (modo === JEITO && !document.querySelector('dialog[open]') && !Inicio.aberto()) el('pronto').showModal(); }, 1700);
        };
        el('passear').onclick = () => { el('pronto').close(); GAL.assistir(false); }; el('erguer').onclick = () => { el('pronto').close(); GAL.assistir(false, 'obra'); }; el('seguirobra').onclick = () => el('pronto').close(); el('voltardicas').onclick = () => { el('pronto').close(); irDicas(); }; el('seguinte').onclick = () => { el('pronto').close(); seguir(); };

        api.dicas = liga => { if (liga) irDicas(); else aplicar(QUIETO); };
        api.entrar = () => {
          if (robo) { aplicar(null); if (!estado.certas) abrirProjeto(); }
          else if (modo) aplicar(modo, { pegar: modo === DICAS && !filme });
          else { aplicar(null); if (!J.mapa.size) escolher(); else if (!estado.certas) abrirProjeto(); } // construção de antes desta novidade abre como abria
        };
        if (Inicio.aberto()) aplicar(modo, { pegar: false, lembrar: false }); else api.entrar(); // na tela inicial a obra só aparece; peça na mão e janelas ficam para quando a pessoa entrar
      },
    };
    return api;
  }

  function telas() { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); document.body.insertAdjacentHTML('beforeend', HTML); }
  window.ModoFase = { preparar, telas, confete, aoVoltar, proxima };
})();
