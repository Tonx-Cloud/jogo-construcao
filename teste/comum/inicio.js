// Tela inicial: a obra da pessoa viva atrás, com a câmera passeando, e os caminhos do jogo por cima.
// Carrega antes de tudo, logo no começo do body, porque é aqui que se decide que obra este endereço abre.
(function () {
  const RAIZ = 'jc-teste:', ULTIMA = RAIZ + 'ultima', VISTA = RAIZ + 'novidades';
  const pega = k => { try { return localStorage.getItem(k); } catch { return null; } }, json = k => { try { return JSON.parse(pega(k)); } catch { return null; } };
  const grava = (k, v) => { try { localStorage.setItem(k, v); } catch {} }, chaves = () => { try { return Object.keys(localStorage); } catch { return []; } };
  const temObra = id => Array.isArray(json(`${RAIZ}obra:${id}`)?.pecas) || !!json(id === 'casa' ? RAIZ + 'casa:1' : `${RAIZ}livre:${id.replace(/^livre-/, '')}`)?.length;
  const existe = u => /^fase:[1-9]\d?$/.test(u) || /^obra:/.test(u) && temObra(u.slice(5)) || /^regiao:[\w-]+:[\w-]+$/.test(u) && Array.isArray(json(RAIZ + u)); // regiao:<região>:<construção> = obra que só existe numa região; a gaveta dela tem o mesmo nome

  // 'fase:N' ou 'obra:<id>'. Quem já jogava antes desta tela não tem a anotação: vale a fase começada, depois a última obra, depois a última fase pronta
  function ultima() {
    const u = pega(ULTIMA); if (u && existe(u)) return u;
    const feitas = [json(RAIZ + 'fases')].flat().filter(Number.isInteger), comecadas = chaves().map(k => /^jogo-construcao:fase:(\d+)$/.exec(k)).filter(m => m && json(m[0])?.length && !feitas.includes(+m[1])).map(m => +m[1]);
    if (comecadas.length) return 'fase:' + Math.max(...comecadas);
    const aberta = 'obra:' + pega(RAIZ + 'obra-aberta'); if (existe(aberta)) return aberta;
    const obras = chaves().filter(k => k.startsWith(RAIZ + 'obra:')).map(k => [k.slice(RAIZ.length), json(k)?.mudou || 0]).filter(([k]) => existe(k)).sort((a, b) => b[1] - a[1]);
    return obras.length ? obras[0][0] : feitas.length ? 'fase:' + Math.max(...feitas) : null;
  }

  const q = new URLSearchParams(location.search), moldura = window.parent !== window; // moldura = dentro da live
  const estado = muda => { try { history.replaceState({ ...history.state, ...muda.estado }, '', muda.endereco); } catch {} };
  // ?inicio abre a tela em qualquer endereço, até no teste automático. Recarregar com ela aberta também volta para ela
  let aberto = !moldura && (q.has('inicio') || !!history.state?.inicio || !navigator.webdriver && !['fase', 'livre', 'obra', 'mapa', 'cenario', 'video', 'live'].some(k => q.has(k))), novo = false;
  if (aberto) {
    const u = ultima(); novo = !u; q.delete('inicio');
    if (!q.has('fase') && !q.has('livre')) { if (u && u.startsWith('regiao:')) { q.set('regiao', u.split(':')[1]); q.set('obra', u.split(':')[2]); } else if (u && u.startsWith('fase:')) q.set('fase', u.slice(5)); else { q.set('livre', ''); if (u) q.set('obra', u.slice(5)); } }
    estado({ estado: { inicio: 1 }, endereco: '?' + q.toString().replace(/=(?=&|$)/g, '') }); document.body.classList.add('inicio');
  }

  let api = null, camera = null;
  function ligar({ J, GAL, MODO, FASE, fase, OBRA, regiao, abrirFase, mostrarFases, prontas, som }) {
    const el = id => document.getElementById(id), tela = el('inicio'), folha = el('folhainicio'), parado = matchMedia('(prefers-reduced-motion: reduce)').matches, C = () => J._.controles;
    const anota = () => { if (!moldura) grava(ULTIMA, regiao ? 'regiao:' + regiao : FASE ? 'fase:' + fase : 'obra:' + OBRA.id); }, nova = () => (window.NOVIDADES[0] || {}).id;
    const afasta = () => { if (!aberto) return; const lado = folha.offsetWidth < innerWidth - 2; J.folga(lado ? 0 : folha.offsetHeight, lado ? folha.offsetWidth : 0); };
    const bolinha = () => { for (const b of document.querySelectorAll('[data-i=novidades]')) b.classList.toggle('nova', pega(VISTA) !== nova()); };

    // a vista volta para onde estava antes do passeio; girou o aparelho no meio, fica como está
    function devolve(ja) {
      const v = camera; camera = null; C().autoRotate = false; if (!v || v.w !== innerWidth || v.h !== innerHeight) return;
      const { cam } = J._, alvo = C().target, de = new THREE.Spherical().setFromVector3(cam.position.clone().sub(alvo)), ate = new THREE.Spherical().setFromVector3(v.pos.clone().sub(v.alvo)), alvo0 = alvo.clone(), giro = Math.atan2(Math.sin(ate.theta - de.theta), Math.cos(ate.theta - de.theta));
      const poe = u => { const s = new THREE.Spherical(de.radius + (ate.radius - de.radius) * u, de.phi + (ate.phi - de.phi) * u, de.theta + giro * u); alvo.lerpVectors(alvo0, v.alvo, u); cam.position.setFromSpherical(s).add(alvo); C().update(); };
      if (ja || parado) return poe(1);
      let ini = 0, larga = false; const solta = () => { larga = true; }; addEventListener('pointerdown', solta, { once: true, capture: true });
      requestAnimationFrame(function passo(t) { if (larga || aberto || Passeio.atual) return; ini = ini || t; const u = Math.min(1, (t - ini) / 600); poe(1 - (1 - u) ** 3); if (u < 1) requestAnimationFrame(passo); else removeEventListener('pointerdown', solta, { capture: true }); });
    }
    function mostrar() {
      aberto = true; document.body.classList.add('inicio'); tela.classList.add('pronto'); tela.classList.toggle('novo', novo);
      const nome = el('nomeobra').textContent, conta = el('placar').textContent.replace(/^Fase \d+, /, ''), n = prontas();
      el('jogar').firstElementChild.textContent = novo ? 'Jogar' : 'Continuar'; el('jogar').lastElementChild.textContent = novo ? '' : `${nome}, ${conta}`; el('quantasfases').textContent = n ? n === 1 ? '1 pronta' : `${n} prontas` : '';
      for (const b of tela.querySelectorAll('.so-volta')) b.hidden = novo; if (novo) grava(VISTA, nova()); bolinha(); // quem chega agora não tem novidade
      camera = { pos: J._.cam.position.clone(), alvo: C().target.clone(), w: innerWidth, h: innerHeight }; C().autoRotate = !parado; C().autoRotateSpeed = 0.35;
      afasta(); el('jogar').focus();
    }
    function entrar(soSair) { // soSair: quem chamou já sabe o que mostrar, como o vídeo
      if (!aberto) return; aberto = false; novo = false; document.body.classList.remove('inicio'); J.folga(0, 0); devolve(soSair); estado({ estado: { inicio: undefined } }); anota(); if (MODO && !soSair) MODO.entrar();
    }
    function voltar() {
      document.querySelectorAll('dialog[open]').forEach(d => d.close()); if (aberto) return; J.cancelar(); if (document.body.classList.contains('com-cartela')) Cartela.fechar();
      J.salvar(); GAL.fotografar(); novo = !ultima(); estado({ estado: { inicio: 1 } }); mostrar();
    }

    // ---------- botões ----------
    const FAZ = {
      jogar: () => novo ? abrirFase(1) : entrar(), fases: mostrarFases, obras: () => GAL.mostrar(), livre: () => GAL.nova(), som, inicio: voltar,
      como() { figuras(el('como')); troca('como'); }, mais: () => troca('mais'),
      quem() { let atual = 'vovo'; try { atual = localStorage.getItem('jc-teste:personagem') || 'vovo'; } catch { /* sem armazenamento, fica o vovô */ }
        for (const b of el('personagem').querySelectorAll('[data-quem]')) { b.classList.toggle('ok', b.dataset.quem === atual); b.onclick = () => { try { localStorage.setItem('jc-teste:personagem', b.dataset.quem); } catch { return el('personagem').close(); } J.salvar(); location.reload(); }; }
        troca('personagem'); },
      novidades() { el('novas').innerHTML = window.NOVIDADES.map(v => `<li><img alt="" data-fig="${v.t}"><div><b>${v.titulo}</b><p>${v.texto}</p><small>${v.dia}</small></div></li>`).join(''); figuras(el('novidades')); grava(VISTA, nova()); bolinha(); troca('novidades'); },
    };
    const troca = id => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); el(id).showModal(); };
    const figuras = d => { for (const i of d.querySelectorAll('img[data-fig]')) { const t = i.dataset.fig; i.removeAttribute('data-fig'); if (J.PECAS[t]) i.src = J.miniatura(t, 0); } };
    for (const b of document.querySelectorAll('[data-i]')) b.onclick = () => FAZ[b.dataset.i]();
    // atalhos da obra não valem aqui; numa janela aberta por cima, o teclado é dela
    addEventListener('keydown', e => { if (aberto && !document.querySelector('dialog[open]')) e.stopPropagation(); }, true);
    addEventListener('resize', () => setTimeout(afasta)); // depois da estante, que também mexe na folga
    api = { entrar, voltar }; bolinha(); if (aberto) mostrar(); else anota();
  }
  window.Inicio = { ligar, aberto: () => aberto, entrar: s => { if (api) api.entrar(s); }, voltar: () => { if (api) api.voltar(); }, ultima };
})();
