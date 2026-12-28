// Minhas construções: guarda várias obras no aparelho e mostra a galeria.
// Cada obra é uma chave que se explica sozinha (nome, paisagem, cores, datas e peças): não há índice para estragar nem dessincronizar.
// As chaves antigas (casa:1 e livre:<mapa>) aparecem na lista como estão; a primeira mudança grava a cópia nova e a antiga continua intacta.
(function () {
  const RAIZ = 'jc-teste:', OBRA = RAIZ + 'obra:', CAPA = RAIZ + 'capa:', ORDEM = RAIZ + 'ordem:', TINTA = RAIZ + 'tinta:', ABERTA = RAIZ + 'obra-aberta', PALETA = RAIZ + 'paleta', FEITAS = RAIZ + 'fases';
  const vitrine = window.parent !== window; // dentro da live não mexe na obra aberta nem tira retrato
  const pega = k => { try { return localStorage.getItem(k); } catch { return null; } }, json = k => { try { return JSON.parse(pega(k)); } catch { return null; } };
  const apagaChave = k => { try { localStorage.removeItem(k); } catch {} };
  const chaves = () => { try { return Object.keys(localStorage); } catch { return []; } };
  const boa = p => Array.isArray(p) && Object.hasOwn(Pecas.PECAS, p[0]) && (p.length === 5 || p.length === 6) && p.slice(1).every(Number.isInteger) && (p[5] || 0) >= 0 && (p[5] || 0) < Pecas.ACABAMENTOS.length;
  const pisosBons = v => { const r = {}; if (v && typeof v === 'object') for (const [c, n] of Object.entries(v)) if (/^c(,-?\d+){3}(,[ab])?$/.test(c) && Number.isInteger(n) && n > 0) r[c] = n; return r; }; // revestimento de cada piso, por vaga
  const mapaDe = id => Pecas.MAPAS.find(m => m.id === id);
  let problema = ''; const ouvintes = [], vigias = []; // vigia = pergunta "o que eu abri mudou fora desta página?" (outra aba, ou página antiga devolvida pelo Voltar)
  const mudouFora = () => vigias.some(f => { try { return f(); } catch { return false; } });

  // '' = gravou e conferiu; 'cheio' ou 'bloqueado' = não gravou
  function gravar(k, texto) {
    const tenta = () => { try { localStorage.setItem(k, texto); return localStorage.getItem(k) === texto ? '' : 'bloqueado'; } catch (e) { return e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22) ? 'cheio' : 'bloqueado'; } };
    let r = tenta(); if (r === 'cheio') { for (const some of [CAPA, ORDEM]) { const l = chaves().filter(c => c.startsWith(some)); if (r === 'cheio' && l.length) { l.forEach(apagaChave); r = tenta(); } } } // a foto se tira de novo e o vídeo vive sem a ordem; a construção não
    if (r === 'cheio') { try { if (!localStorage.length) r = 'bloqueado'; } catch { r = 'bloqueado'; } }
    return r;
  }
  const avisa = r => { if (problema === 'outra') r = 'outra'; /* só abrir de novo resolve */ problema = r; ouvintes.forEach(f => f(r)); return !r; };

  // cor dos móveis: chave só dela (docs/pintura-moveis.md). de = data de criação da obra, 0 nas fases
  function lerTintas(id, de) { const d = json(TINTA + id), t = {}; if (!d || typeof d.t !== 'object' || !d.t || (d.de || 0) !== (de || 0)) return t; for (const [k, c] of Object.entries(d.t)) if (c && Pecas.Tintas.valida(c)) t[k] = c; return t; }
  function gravarTintas(id, t, de) { if (!Object.keys(t).length) { apagaChave(TINTA + id); return true; } const s = JSON.stringify({ v: 1, de: de || 0, t }); return pega(TINTA + id) === s || avisa(gravar(TINTA + id, s)); }
  function montar(id, d) { // separa o que esta versão do jogo não conhece, para não perder na próxima gravação
    const ps = Array.isArray(d.pecas) ? d.pecas : [];
    return { id, nome: String(d.nome || 'Construção').slice(0, 40), mapa: mapaDe(d.mapa) ? d.mapa : '', mapaPedido: d.mapa || '', cores: d.cores || '', criada: d.criada || 0, mudou: d.mudou || 0, pecas: ps.filter(boa), estranhas: ps.filter(p => !boa(p)), pisos: pisosBons(d.pisos), terra: terraBoa(d.terra), tintas: lerTintas(id, d.criada), guardada: true };
  }
  function ler(id) {
    const d = json(OBRA + id); if (d && Array.isArray(d.pecas)) return { ...montar(id, d), cru: pega(OBRA + id) };
    const velha = id === 'casa' ? RAIZ + 'casa:1' : id.startsWith('livre-') ? RAIZ + 'livre:' + id.slice(6) : null, ps = velha && json(velha); if (!Array.isArray(ps)) return null;
    const mapa = id === 'casa' ? '' : id.slice(6); return { ...montar(id, { nome: mapa ? mapaDe(mapa)?.nome || 'Construção' : 'Minha casa', mapa, cores: pega(PALETA) || '', pecas: ps }), cru: pega(OBRA + id) };
  }
  function lista() {
    const ids = new Set(); for (const k of chaves()) { if (k.startsWith(OBRA)) ids.add(k.slice(OBRA.length)); else if (k === RAIZ + 'casa:1') ids.add('casa'); else if (k.startsWith(RAIZ + 'livre:') && json(k)?.length) ids.add('livre-' + k.slice(RAIZ.length + 6)); }
    return [...ids].map(ler).filter(Boolean).sort((a, b) => b.mudou - a.mudou || (a.nome < b.nome ? -1 : 1));
  }
  // terra da colina: { 'i,k': blocos }
  const terraBoa = v => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([c, n]) => /^-?\d+,-?\d+$/.test(c) && Number.isInteger(n) && n > 0 && n < 7));
  function salvar(o, pecas, pisos, tintas, terra) {
    if (o.apagada) return true; if (pega(OBRA + o.id) !== (o.cru ?? null)) return avisa('outra'); // o que está guardado não é mais o que esta página leu: gravar agora apagaria o trabalho da outra
    if (pecas) o.pecas = pecas; if (pisos) o.pisos = pisos; if (tintas) o.tintas = tintas; if (terra) o.terra = terra; const agora = Date.now(); o.criada = o.criada || agora; o.mudou = agora;
    const texto = JSON.stringify({ v: 1, nome: o.nome, mapa: o.mapa || o.mapaPedido, cores: o.cores, criada: o.criada, mudou: o.mudou, pecas: [...o.pecas, ...o.estranhas], ...(Object.keys(o.pisos || {}).length ? { pisos: o.pisos } : {}), ...(Object.keys(o.terra || {}).length ? { terra: o.terra } : {}) }), ok = avisa(gravar(OBRA + o.id, texto)); if (ok) { o.guardada = true; o.cru = texto; } return ok && gravarTintas(o.id, o.tintas || {}, o.criada);
  }
  const nova = (id, nome, mapa, pecas = []) => ({ id, nome, mapa, mapaPedido: mapa, cores: '', criada: 0, mudou: 0, pecas, estranhas: [], pisos: {}, tintas: {}, terra: {}, guardada: false, cru: pega(OBRA + id) });
  // lista das fases vencidas: sempre relida na hora, porque outra aba pode ter vencido outra fase
  const vencidas = () => { const f = json(FEITAS); return Array.isArray(f) ? f : []; };
  function venceu(n) { const f = vencidas(); if (f.includes(n)) return true; f.push(n); return avisa(gravar(FEITAS, JSON.stringify(f))); }
  const idNovo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function apagar(o) { o.apagada = true; apagaChave(OBRA + o.id); apagaChave(CAPA + o.id); apagaChave(TINTA + o.id); apagaChave(ORDEM + o.id); if (o.id === 'casa') apagaChave(RAIZ + 'casa:1'); if (o.id.startsWith('livre-')) apagaChave(RAIZ + 'livre:' + o.id.slice(6)); if (pega(ABERTA) === o.id) apagaChave(ABERTA); }

  // qual obra este endereço abre: ?livre&obra=<id>, ?livre&mapa=<mapa> ou a última em que se mexeu
  function daPagina(q) {
    let o = q.get('obra') && ler(q.get('obra')); const m = mapaDe(q.get('mapa'));
    if (!o && m) o = ler('livre-' + m.id) || nova('livre-' + m.id, m.nome, m.id);
    if (!o) { const ult = pega(ABERTA); o = (ult && ler(ult)) || lista()[0]; }
    if (!o) { o = nova('casa', 'Minha casa', '', null); o.cores = pega(PALETA) || ''; } // quem chega pela primeira vez vê a casinha de exemplo
    if (!vitrine && o.guardada) { try { localStorage.setItem(ABERTA, o.id); } catch {} }
    return o;
  }

  // ---------- fundações prontas: só a base, em desenhos sorteados, para a pessoa continuar do jeito dela ----------
  const BASE = RAIZ + 'base';
  const ret = (x, y, w, h) => { const c = []; for (let i = 0; i < w; i++) for (let k = 0; k < h; k++) c.push([x + i, y + k]); return c; };
  const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const DESENHOS = [
    ['Retângulo', () => ret(0, 0, sorte(3, 5), sorte(2, 4))],
    ['Em L', () => [...ret(0, 0, sorte(4, 5), 2), ...ret(0, 2, 2, sorte(2, 3))]],
    ['Em U', () => { const w = sorte(4, 6), a = w > 4 ? 2 : 1, h = sorte(2, 3); return [...ret(0, 0, w, 2), ...ret(0, 2, a, h), ...ret(w - a, 2, a, h)]; }],
    ['Em T', () => { const w = sorte(4, 5); return [...ret(0, 0, w, 2), ...ret(1, 2, w - 2, sorte(2, 3))]; }],
    ['Em cruz', () => [...ret(0, 2, 6, 2), ...ret(2, 0, 2, 2), ...ret(2, 4, 2, 2)]],
    ['Com varanda', () => { const w = sorte(3, 4), h = sorte(3, 4); return [...ret(0, 0, w, h), ...ret(w, 0, sorte(1, 2), 1)]; }],
    ['Duas alas', () => [...ret(0, 0, 3, 3), ...ret(3, 2, sorte(2, 3), 3)]],
    ['Pátio no meio', () => { const w = sorte(4, 5), h = sorte(4, 5); return ret(0, 0, w, h).filter(([x, y]) => !x || !y || x === w - 1 || y === h - 1); }],
  ];
  const sortearBases = (n = 5) => [...DESENHOS].sort(() => Math.random() - 0.5).slice(0, n).map(([nome, f]) => ({ nome, cel: f() }));
  const vira = cel => { const r = cel.map(([x, y]) => [y, -x]), m = Math.min(...r.map(c => c[1])); return r.map(([x, y]) => [x, y - m]); };
  const desenho = cel => { const w = 1 + Math.max(...cel.map(c => c[0])), h = 1 + Math.max(...cel.map(c => c[1])), n = Math.max(w, h); return `<svg viewBox="${(w - n) / 2} ${(h - n) / 2} ${n} ${n}" aria-hidden="true">${cel.map(([x, y]) => `<rect x="${x + 0.06}" y="${y + 0.06}" width=".88" height=".88" rx=".14"/>`).join('')}</svg>`; };
  // procura no terreno deste cenário onde o desenho cabe inteiro (sem água, poste ou morador), o mais perto do meio
  function fundar(J, id) {
    let p; try { p = JSON.parse(sessionStorage.getItem(BASE)); sessionStorage.removeItem(BASE); } catch {}
    if (!p || p.id !== id || J.mapa.size) return;
    const A = J.area; let cel = p.cel, melhor = null, parte = [];
    const chao = (i, k) => ['fundacao', 'palafita'].map(t => ({ t, i, k, l: 0, r: 0, m: 0 })).find(q => !J.motivo(q)); // na água a base é palafita
    for (let g = 0; g < 4 && !melhor; g++, cel = vira(cel)) {
      const w = 1 + Math.max(...cel.map(c => c[0])), h = 1 + Math.max(...cel.map(c => c[1]));
      for (let i = A.i0; i <= A.i1 - w + 1; i++) for (let k = A.k0; k <= A.k1 - h + 1; k++) {
        const ps = cel.map(([x, y]) => chao(i + x, k + y)).filter(Boolean), d = Math.hypot(i + w / 2 - 2, k + h / 2 - 2);
        if (ps.length === cel.length && (!melhor || d < melhor[0])) melhor = [d, ps];
        if (ps.length > parte.length) parte = ps;
      }
    }
    const ps = melhor ? melhor[1] : parte.length >= 4 ? parte : null; // em cenário apertado vai o pedaço que couber
    if (!ps) return J.recado('Essa fundação não coube neste cenário. Monte a sua com as Peças.');
    J.carregar(ps.map(q => [q.t, q.i, q.k, q.l, q.r, q.m])); J.salvar();
    if (!melhor) J.recado('Coube só uma parte da fundação neste cenário. Complete com as Peças.');
  }

  // ---------- telas ----------
  const CSS = `#obras{width:min(720px,95vw)}#obras h3{font-size:19px;margin:20px 0 10px}
.obras{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.obra{background:#372c69;border-radius:16px;overflow:hidden;display:flex;flex-direction:column}.obra.aberta{outline:3px solid var(--lume);outline-offset:-3px}
#obras .obra .foto{display:flex;align-items:flex-end;width:100%;aspect-ratio:400/230;margin:0;padding:0;border-radius:0;text-align:left;background-size:cover;background-position:center}
.obra .foto span{display:block;width:100%;padding:26px 12px 8px;background:linear-gradient(#1f194200,#1f1942e6 45%);line-height:1.2;overflow-wrap:anywhere}.obra b{display:block;font-size:18px}.obra small{font-size:13.5px}
.obra .bs{display:flex;gap:6px;padding:8px}.obra .bs button{flex:1 1 0;display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:4px 8px;border-radius:12px;background:#4d3f88;font-size:15.5px}.obra .bs .ok{background:var(--lume);color:var(--noite);font-weight:700}.obra .bs .mais{flex:0 0 50px}.obra .bs[hidden]{display:none}.obra .bs+.bs{padding-top:0}.obra .filmes button{font-size:14.5px;line-height:1.15}.obra .bs svg{width:19px;height:19px}.obra .bs .mais svg{width:26px;height:26px;stroke-width:3.6}.obra .bs .apaga{background:#8e1f3c;color:#fff}
#paisagens{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin:6px 0 4px;max-height:23vh;overflow:auto;padding:3px}body #outrasbases{min-height:40px;padding:4px 10px;font-size:14px;margin:4px 0}#bases{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:8px;margin:6px 0 4px;padding:3px}body #bases button{display:grid;justify-items:center;align-content:center;gap:4px;min-height:76px;margin:0;padding:4px;font-size:13px;border-radius:12px}#bases svg{width:46px;height:46px;fill:currentColor;stroke:none}body #bases button[aria-pressed=true]{background:var(--acao);color:#fff}#paisagens button{padding:0;min-height:84px;border-radius:12px;overflow:hidden;display:flex;align-items:flex-end;text-align:left;background-size:cover;background-position:center;font-size:14.5px}#paisagens span{width:100%;background:#1f1942d9;padding:6px 9px;line-height:1.15}#paisagens [aria-pressed=true]{outline:3px solid var(--lume)}#paisagens [aria-pressed=true] span{background:var(--lume);color:var(--noite);font-weight:700}
dialog label.campo{display:block;margin-bottom:10px}dialog .campo input{display:block;width:100%;min-height:48px;margin-top:4px;padding:6px 14px;border-radius:12px;border:2px solid #6b5fa3;background:#1f1942;color:inherit;font:inherit}.miolo>.ruim{background:#8e1f3c;color:#fff;border-radius:12px;padding:9px 14px}.miolo>.ruim[hidden]{display:none}
#nova{width:min(560px,94vw)}#pergunta .perigo{background:#a3264a;color:#fff;font-weight:700}#gravado video{display:block;width:100%;max-height:50vh;border-radius:12px;background:#1f1942}#gravado a{display:flex;align-items:center;justify-content:center;min-height:50px;margin-top:8px;border-radius:14px;background:var(--lume);color:var(--noite);font-weight:700}
#semsalvar{position:fixed;left:50%;transform:translateX(-50%);top:calc(122px + env(safe-area-inset-top));width:min(420px,92vw);min-height:48px;padding:9px 16px;border-radius:12px;background:#8e1f3c;color:#fff;font-size:15.5px;line-height:1.25}#semsalvar[hidden]{display:none}`;
  const HTML = `<dialog id="obras"><h2>Minhas construções</h2><p class="ruim" hidden></p><button type="button" class="ok" id="obranova">Nova construção</button><p id="semobras" style="margin:14px 0 4px">Quando você construir alguma coisa, ela aparece aqui.</p><h3 id="tlivres">Construção livre</h3><div class="obras" id="livres"></div><h3 id="tfases">Fases concluídas</h3><div class="obras" id="prontas"></div></dialog>
<dialog id="nova"><h2>Nova construção</h2><p class="ruim" hidden></p><label class="campo">Nome<input id="nomenova" maxlength="40" autocomplete="off" enterkeyhint="done"></label><p style="margin:0">Paisagem. É sempre um terreno em branco: o que você já construiu continua guardado.</p><div id="paisagens"></div><p style="margin:8px 0 0">Começar com</p><div id="bases"></div><button type="button" id="outrasbases">Sortear outros desenhos</button><button type="button" id="jafeitas" hidden>Continuar uma que já fiz</button><button type="button" class="ok" id="criar">Criar</button><button type="button" id="fecharnova">Cancelar</button></dialog>
<dialog id="pergunta"><h2></h2><p></p><label class="campo">Nome<input maxlength="40" autocomplete="off" enterkeyhint="done"></label><button type="button" class="ok" id="sim"></button><button type="button" id="nao">Cancelar</button></dialog>
<dialog id="filme"><h2></h2><p></p><button type="button" class="ok" id="editar">Continuar construindo</button><button type="button" id="gravar">Salvar ou compartilhar o vídeo</button><button type="button" id="denovo">Ver de novo</button><button type="button" id="outrofilme"></button></dialog>
<dialog id="gravado"><h2>Vídeo pronto</h2><video controls playsinline></video><a>Salvar vídeo</a><button type="button" id="mandar" hidden>Compartilhar</button></dialog>
<button type="button" id="semsalvar" role="alert" hidden></button>`;
  const MOTIVO = { outra: 'Esta construção mudou em outra janela. Toque aqui para abrir a mais nova.', cheio: 'Não deu pra salvar: o espaço deste navegador acabou. Apague uma construção que você não quer mais.', bloqueado: 'Este navegador não está deixando salvar. Se for uma aba anônima, abra o jogo numa aba normal.' };
  const icone = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, VIDEO = icone('M4 6.5h11v11H4zM15 11l5.5-3.5v9L15 13'), MAIS = icone('M5.5 12h.01M12 12h.01M18.5 12h.01');

  // chamar antes de Motor.criar: põe os diálogos na página para a interface e os sons acharem
  function preparar() { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); document.body.insertAdjacentHTML('beforeend', HTML); }

  function ligar({ J, obra: livre, fase, jeito = () => null }) { // fase = número da fase aberta, ou 0; jeito() = a obra da pessoa, quando ela constrói na fase do seu jeito
    const el = id => document.getElementById(id), abre = d => { if (!d.open) d.showModal(); }, daVez = () => jeito() || (fase ? null : livre), /* a obra do meu jeito vale também na construção de uma região, que não tem número de fase */ recomeca = () => { const q = new URLSearchParams(location.search); if (!q.has('regiao')) return fase ? `?fase=${fase}&modo=projeto` : '?livre'; q.set('modo', 'projeto'); return '?' + q; }, fotoId = () => daVez() ? daVez().id : 'fase-' + fase, nomeAtual = () => daVez() ? daVez().nome : Fases.FASES[fase - 1].nome;
    const feitas = () => { const f = json(FEITAS); return Array.isArray(f) ? f.filter(n => Fases.FASES[n - 1]).sort((a, b) => a - b) : []; };
    const paisagem = id => { const n = Fases.FASES.findIndex(f => f.mapa.id === id) + 1, m = mapaDe(id); if (m && !n) return Cenario.capa(m); return `url(mapas/${m ? n : 0}.jpg),linear-gradient(${m ? m.ceu : '#2c2a63 0%,#6d4488 38%,#d86f7f 70%,#ffab73 100%'})`; };
    const titulo = () => { if (fase) return; const n = J.mapa.size; el('nomeobra').textContent = 'Construção livre'; el('placar').textContent = `${livre.guardada ? livre.nome : 'Fim de tarde'} · ${n === 1 ? '1 peça' : `${n} peças`}`; }; titulo();

    // ---------- aviso de armazenamento ----------
    const pinta = r => { el('semsalvar').hidden = !r; el('semsalvar').textContent = MOTIVO[r] || ''; for (const d of ['obras', 'nova']) { const p = el(d).querySelector('.ruim'); p.hidden = !r; p.textContent = MOTIVO[r] || ''; } if (!r) titulo(); };
    ouvintes.push(pinta); el('semsalvar').onclick = () => { if (problema === 'outra') location.reload(); else if (problema === 'cheio') mostrar(); else el('semsalvar').hidden = true; };
    // ---------- a mesma construção aberta em dois lugares ----------
    const RELEU = RAIZ + 'releu'; let avisouOutra = false;
    ouvintes.push(r => { if (r !== 'outra' || avisouOutra || vitrine) return; avisouOutra = true; J.cancelar(); if (el('pergunta').open) return; perguntar({ titulo: 'Esta construção mudou em outra janela', texto: 'Para não apagar o que foi feito lá, nada mais é salvo aqui. Abra a mais nova para continuar. A última peça posta nesta janela pode não ter sido guardada.', sim: 'Abrir a mais nova' }).then(v => { if (v) location.reload(); }); });
    vigias.push(() => { const o = daVez(); return !!o && !o.apagada && pega(OBRA + o.id) !== (o.cru ?? null); });
    if (!vitrine) {
      addEventListener('storage', () => { if (mudouFora()) avisa('outra'); });
      addEventListener('pageshow', e => { if (e.persisted && mudouFora()) { try { sessionStorage.setItem(RELEU, '1'); } catch {} location.reload(); } }); // o Voltar do aparelho devolve a página como estava: se a obra andou depois, abre de novo em vez de gravar a velha por cima
      try { if (sessionStorage.getItem(RELEU)) { sessionStorage.removeItem(RELEU); setTimeout(() => J.recado('Abri a versão mais nova desta construção.'), 600); } } catch {}
    }

    // ---------- em que ordem as peças entraram ----------
    const rastro = vitrine ? null : Obra.rastro({ J, id: fotoId, le: id => json(ORDEM + id), grava: (id, v) => { try { localStorage.setItem(ORDEM + id, JSON.stringify(v)); } catch {} } }); // sem espaço o vídeo usa a ordem sensata
    if (rastro) J.ouvir(rastro.olhar);

    // ---------- capa: tirada quando a pessoa para de mexer ----------
    let vista = J.versao(), suja = J.mapa.size > 0 && !pega(CAPA + fotoId()), hora = 0;
    function fotografar() {
      if (!suja || vitrine || !J.mapa.size || (daVez() ? !daVez().guardada || daVez().apagada : !feitas().includes(fase))) return; let c; try { c = Passeio.capa(J); } catch (e) { console.error(e); } if (!c) return;
      suja = false; try { localStorage.setItem(CAPA + fotoId(), c); } catch {} // sem espaço para a foto a galeria mostra a paisagem
    }
    const agenda = seg => { clearTimeout(hora); hora = setTimeout(() => { const e = J.estado(); if (e.escolhida || e.tirando || Passeio.atual) agenda(2); else fotografar(); }, seg * 1000); };
    J.ouvir(() => { if (J.versao() !== vista) { vista = J.versao(); suja = true; if (!J.mapa.size) apagaChave(CAPA + fotoId()); agenda(2.5); } }); if (suja) agenda(2.5);
    addEventListener('pagehide', fotografar);

    // ---------- vídeo ----------
    const NOMES = { passeio: 'Passear pela casa', obra: 'Ver a construção' }; let filme = 'passeio';
    async function assistir(gravar, qual = 'passeio') {
      if (!J.mapa.size) return J.recado('Coloque uma peça primeiro.'); filme = qual; let obra = null, daPessoa = false;
      if (qual === 'obra') { if (rastro) rastro.olhar(); obra = Obra.fila(J, rastro ? rastro.ordem() : []); daPessoa = obra.daPessoa; obra.frase = daPessoa ? 'Na ordem em que você construiu' : 'Do terreno vazio até a casa pronta'; }
      if (!gravar) Som.mudo(Som.mudo()); // acorda o som se o navegador deixar
      let r; try { r = await Passeio.ver(J, { nome: nomeAtual(), gravar, obra, salvar: qual === 'obra' && !gravar && Passeio.podeGravar() ? () => assistir(true, qual) : null }); } catch (e) { console.error(e); return perguntar({ titulo: gravar ? 'Não deu pra gravar' : 'O vídeo parou', texto: gravar ? 'Este navegador não conseguiu gravar o vídeo. Você ainda pode assistir.' : 'Algo deu errado no vídeo. Sua construção está salva.', sim: 'Entendi' }); }
      if (r.video) mostrarGravado(r.video); else if (r.inteiro) { el('filme').querySelector('h2').textContent = nomeAtual(); el('filme').querySelector('p').textContent = qual !== 'obra' ? 'Esse foi o passeio pela construção.' : daPessoa ? 'Foi assim que você construiu, peça por peça.' : 'Do terreno vazio até a casa pronta.'; el('outrofilme').textContent = NOMES[qual === 'obra' ? 'passeio' : 'obra']; el('gravar').hidden = !Passeio.podeGravar(); abre(el('filme')); }
    }
    let endereco = null;
    function mostrarGravado({ blob, tipo }) {
      const d = el('gravado'), nome = (nomeAtual().normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'construcao') + '.' + tipo, a = d.querySelector('a'), arq = new File([blob], nome, { type: blob.type });
      endereco = URL.createObjectURL(blob); d.querySelector('video').src = endereco; a.href = endereco; a.download = nome; a.textContent = `Salvar vídeo (${(blob.size / 1e6).toFixed(1).replace('.', ',')} MB)`;
      let pode = false; try { pode = J.toque && navigator.canShare && navigator.canShare({ files: [arq] }); } catch {} el('mandar').hidden = !pode; el('mandar').onclick = () => navigator.share({ files: [arq], title: nomeAtual() }).catch(() => {}); abre(d);
    }
    el('gravado').addEventListener('close', () => { const v = el('gravado').querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); setTimeout(() => URL.revokeObjectURL(endereco), 60000); }); // o download pode ainda estar lendo o arquivo
    el('editar').onclick = () => el('filme').close(); el('denovo').onclick = () => assistir(false, filme); el('gravar').onclick = () => assistir(true, filme); el('outrofilme').onclick = () => assistir(false, filme === 'obra' ? 'passeio' : 'obra');

    // ---------- pergunta (nome ou confirmação) ----------
    let responde = null;
    function perguntar({ titulo, texto = '', campo, sim, perigo }) {
      const d = el('pergunta'), i = d.querySelector('input'); d.querySelector('h2').textContent = titulo; d.querySelector('p').textContent = texto; d.querySelector('p').hidden = !texto; i.parentNode.style.display = campo === undefined ? 'none' : ''; i.value = campo || ''; el('sim').textContent = sim; el('sim').className = perigo ? 'perigo' : 'ok'; el('nao').hidden = sim === 'Entendi';
      abre(d); if (campo !== undefined) i.select(); return new Promise(r => { responde = r; });
    }
    const fechaPergunta = v => { const r = responde; responde = null; el('pergunta').close(); if (r) r(v); };
    el('sim').onclick = () => fechaPergunta(el('pergunta').querySelector('input').value.trim() || true); el('nao').onclick = () => fechaPergunta(null); el('pergunta').addEventListener('close', () => { if (responde) fechaPergunta(null); });
    el('pergunta').querySelector('input').onkeydown = e => { if (e.key === 'Enter') el('sim').click(); };

    // ---------- galeria ----------
    const continuar = () => { el('obras').close(); Inicio.entrar(); };
    const ir = q => { fotografar(); location.search = q; };
    function cartao({ nome, detalhe, fundo, aberta, video, opcoes, abrir }) {
      const d = document.createElement('article'); d.className = 'obra' + (aberta ? ' aberta' : '');
      d.innerHTML = `<button type="button" class="foto"><span><b></b><small></small></span></button><div class="bs"><button type="button" class="ok">${aberta ? 'Continuar' : 'Abrir'}</button>${opcoes ? `<button type="button" class="mais" aria-expanded="false">${MAIS}</button>` : ''}</div>${video ? `<div class="bs filmes"><button type="button" class="v">${NOMES.passeio}</button><button type="button" class="o">${NOMES.obra}</button></div>` : ''}${opcoes ? '<div class="bs" hidden><button type="button" class="ren">Renomear</button><button type="button" class="dup">Duplicar</button><button type="button" class="apaga">Apagar</button></div>' : ''}`;
      const q = s => d.querySelector(s); q('b').textContent = nome; q('small').textContent = detalhe; q('.foto').style.backgroundImage = fundo; q('.foto').onclick = q('.ok').onclick = abrir; q('.ok').setAttribute('aria-label', `Abrir ${nome}`); if (video) { q('.v').onclick = () => video('passeio'); q('.o').onclick = () => video('obra'); }
      if (opcoes) { const m = q('.mais'), l = d.lastElementChild; m.setAttribute('aria-label', `Mais opções de ${nome}`); m.onclick = () => { l.hidden = !l.hidden; m.setAttribute('aria-expanded', !l.hidden); if (!l.hidden) l.scrollIntoView({ block: 'nearest' }); }; q('.ren').onclick = opcoes.renomear; q('.dup').onclick = opcoes.duplicar; q('.apaga').onclick = opcoes.apagar; }
      return d;
    }
    const quantas = n => n === 1 ? '1 peça' : `${n} peças`, dia = t => t ? ', ' + new Date(t).toLocaleDateString('pt-BR') : '';
    function listar() {
      const todas = lista(), f = feitas();
      el('livres').replaceChildren(...todas.map(o => {
        const aberta = o.id === daVez()?.id, viva = aberta ? daVez() : o, foto = pega(CAPA + o.id);
        return cartao({ nome: o.nome, detalhe: `${mapaDe(o.mapa)?.nome || 'Fim de tarde'}, ${quantas(o.pecas.length)}${dia(o.mudou)}`, fundo: foto ? `url(${foto})` : paisagem(o.mapa), aberta,
          abrir: () => aberta ? continuar() : ir(`?livre&obra=${o.id}`), video: o.pecas.length ? qual => aberta ? (Inicio.entrar(true), assistir(false, qual)) : ir(`?livre&obra=${o.id}&video${qual === 'obra' ? '=obra' : ''}`) : null,
          opcoes: {
            async renomear() { const n = await perguntar({ titulo: 'Renomear', campo: o.nome, sim: 'Salvar nome' }); if (typeof n !== 'string') return; viva.nome = n; salvar(viva, aberta ? pecasDe() : undefined); titulo(); listar(); },
            duplicar() { const c = { ...viva, cru: null, id: idNovo(), nome: `${o.nome.slice(0, 32)} (cópia)`, criada: 0, pecas: aberta ? pecasDe() : viva.pecas, pisos: aberta ? J.pisos() : viva.pisos, terra: aberta ? J.terras() : viva.terra, tintas: aberta ? J.tintas() : viva.tintas }; if (salvar(c)) for (const [k, v] of [[CAPA, foto], [ORDEM, pega(ORDEM + o.id)]]) if (v) { try { localStorage.setItem(k + c.id, v); } catch {} } listar(); },
            async apagar() { if (!await perguntar({ titulo: `Apagar ${o.nome}?`, texto: `${quantas(o.pecas.length)}. Depois de apagar não dá pra recuperar.`, sim: 'Apagar', perigo: true })) return; const devia = problema; /* o que ficou de fora entra agora que abriu espaço */ apagar(viva); avisa(''); if (aberta) { location.search = recomeca(); return; } if (devia) J.salvar(); listar(); },
          } });
      }));
      el('semobras').hidden = todas.length + f.length > 0; el('tlivres').hidden = !todas.length; el('tfases').hidden = !f.length;
      el('prontas').replaceChildren(...f.map(n => {
        const F = Fases.FASES[n - 1], foto = pega(CAPA + 'fase-' + n), aberta = n === fase && !daVez(), ps = json(`${RAIZ}fase:${n}`)?.length || 0;
        return cartao({ nome: `${n}. ${F.nome}`, detalhe: `${F.mapa.nome}, ${quantas(ps)}`, fundo: foto ? `url(${foto})` : `url(mapas/${n}.jpg),linear-gradient(${F.mapa.ceu})`, aberta, abrir: () => aberta ? continuar() : ir(`?fase=${n}&modo=projeto`), video: ps ? qual => aberta ? (Inicio.entrar(true), assistir(false, qual)) : ir(`?fase=${n}&modo=projeto&video${qual === 'obra' ? '=obra' : ''}`) : null });
      }));
    }
    const pecasDe = () => [...J.mapa.values()].map(p => [p.t, p.i, p.k, p.l, p.r, p.m || 0]);
    function mostrar() { J.cancelar(); fotografar(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); listar(); abre(el('obras')); Janelas.aoTopo(el('obras')); }

    // ---------- nova ----------
    let escolhido = '', digitou = false;
    const sugere = () => { const b = mapaDe(escolhido)?.nome || 'Minha casa', nomes = new Set(lista().map(o => o.nome)); let n = b, j = 2; while (nomes.has(n)) n = `${b} ${j++}`; return n; };
    function paisagens() {
      el('paisagens').replaceChildren(...[{ id: '', nome: 'Fim de tarde' }, ...Pecas.MAPAS].map(m => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = m.id; b.style.backgroundImage = paisagem(m.id); b.setAttribute('aria-pressed', m.id === escolhido); const s = document.createElement('span'); s.textContent = m.nome; b.append(s); return b; }));
      if (!digitou) el('nomenova').value = sugere();
    }
    let bases = [], base = -1;
    function mostraBases() {
      el('bases').replaceChildren(...[null, ...bases].map((d, n) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.n = n - 1; b.setAttribute('aria-pressed', n - 1 === base); b.innerHTML = d ? `${desenho(d.cel)}<span>${d.nome}</span>` : '<span>Vazio</span>'; return b; }));
    }
    function novaObra(jaFeitas) { // jaFeitas: veio de "Construção livre", então oferece voltar para uma obra começada
      escolhido = ''; digitou = false; base = -1; bases = sortearBases(); paisagens(); mostraBases();
      el('jafeitas').hidden = !(jaFeitas && lista().some(o => o.pecas.length)); abre(el('nova'));
    }
    el('obranova').onclick = () => novaObra(false);
    el('bases').onclick = e => { const b = e.target.closest('button'); if (!b) return; base = +b.dataset.n; for (const x of el('bases').children) x.setAttribute('aria-pressed', x === b); };
    el('outrasbases').onclick = () => { bases = sortearBases(); base = -1; mostraBases(); };
    el('jafeitas').onclick = () => { el('nova').close(); el('obranova').blur(); mostrar(); };
    el('nomenova').oninput = () => { digitou = true; }; el('nomenova').onkeydown = e => { if (e.key === 'Enter') el('criar').click(); };
    el('paisagens').onclick = e => { const b = e.target.closest('button'); if (!b) return; escolhido = b.dataset.id; if (!digitou) el('nomenova').value = sugere(); for (const x of el('paisagens').children) x.setAttribute('aria-pressed', x === b); };
    el('fecharnova').onclick = () => el('nova').close();
    el('criar').onclick = () => { const o = nova(idNovo(), el('nomenova').value.trim() || sugere(), escolhido); if (!salvar(o)) return; if (bases[base]) { try { sessionStorage.setItem(BASE, JSON.stringify({ id: o.id, cel: bases[base].cel })); } catch {} } ir(`?livre&obra=${o.id}`); };

    if (/[?&]video\b/.test(location.search)) { const qual = /[?&]video=obra\b/.test(location.search) ? 'obra' : 'passeio'; history.replaceState(null, '', location.search.replace(/&video\b(=\w*)?/, '')); document.querySelectorAll('dialog[open]').forEach(d => d.close()); if (J.mapa.size) setTimeout(() => assistir(false, qual), 700); }
    if (problema) pinta(problema);
    if (!fase) fundar(J, livre.id);
    return { mostrar, assistir, fotografar, nova: () => novaObra(true), rotulo: titulo };
  }

  window.Galeria = { gravar, avisar: avisa, vigiar: f => vigias.push(f), vencidas, venceu, lerTintas, gravarTintas, daPagina, preparar, ligar, lista, ler, nova, idNovo, boa, pisosBons, terraBoa, salvar, apagar };
})();
