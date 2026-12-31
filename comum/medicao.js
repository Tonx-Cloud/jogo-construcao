// Medição de uso com o Google Analytics 4: só no link oficial, sem login e sem nada que a pessoa escreva. Desliga em "Mais".
// O tempo de jogo e a volta em outro dia o GA4 conta sozinho; daqui saem só o começo do jogo, as fases e a construção livre terminada.
// Sem internet ou com o Google bloqueado, o jogo não muda.
(function () {
  const ID = 'G-HS8BFKZ2H7', CHAVE = 'jogos-do-ton:medicao', CAMINHO = '/jogo-construcao/', JOGO = 'fim-de-tarde'; // a chave vale para os quatro: site e jogos do Ton
  const q = new URLSearchParams(location.search), el = id => document.getElementById(id);
  // só a raiz do site: o link de teste é /jogo-construcao/teste/. Fora também robô, live (e a moldura dela), modo assistir e filmagem
  const vale = location.hostname === 'tonx-cloud.github.io' && location.pathname.startsWith(CAMINHO) && !location.pathname.slice(CAMINHO.length).includes('/')
    && !navigator.webdriver && window.parent === window && !['live', 'assistir', 'video'].some(k => q.has(k));
  let ligada = true; try { ligada = localStorage.getItem(CHAVE) !== 'nao'; } catch {}
  let comecou = false, posto = false; const ja = new Set();

  // de qual postagem a pessoa veio: só as três marcas do link, e só letra minúscula, número, - e _ (texto livre, e-mail ou endereço não passam)
  const marcas = new URLSearchParams(); for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) { const v = q.get(k); if (/^[a-z0-9_-]{1,30}$/.test(v || '')) marcas.set(k, v); }
  const origem = String(marcas) && '?' + marcas;
  // o biscoito do Google vale para os quatro, para a mesma pessoa não virar quatro visitantes; apagar precisa repetir a pasta e o domínio
  const apagaBiscoitos = () => { for (const c of document.cookie.split(';')) { const nome = c.split('=')[0].trim(); if (nome === '_ga' || nome === '_ga_' + ID.slice(2)) for (const d of ['', `;domain=${location.hostname}`, `;domain=.${location.hostname}`]) document.cookie = `${nome}=;max-age=0;path=/${d}`; } };
  const semBusca = u => { try { const x = new URL(u); return x.origin + x.pathname; } catch { return ''; } };
  const poe = () => { if (!ligada || posto) return; posto = true; const s = document.createElement('script'); s.async = true; s.dataset.opcional = '1'; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.append(s); }; // data-opcional: se faltar, a página não se recarrega
  // o que já estava na fila do Google (ou do contador do LabirinTON) na hora de desligar também não sai
  let cortou = false;
  function corta() {
    if (cortou) return; cortou = true; const fora = u => { u = String(u && u.url || u); return !ligada && /^https:\/\/[^/]*(google-analytics|analytics\.google|doubleclick|cloudflareinsights)\.(com|net)\//.test(u); };
    const f = window.fetch, b = navigator.sendBeacon; window.fetch = function (u) { return fora(u) ? Promise.resolve(new Response(null, { status: 204 })) : f.apply(window, arguments); };
    if (b) navigator.sendBeacon = function (u) { return fora(u) || b.apply(navigator, arguments); };
  }
  function comeca() {
    window['ga-disable-' + ID] = !ligada; if (!vale) return; if (!ligada) { corta(); return apagaBiscoitos(); }
    if (!comecou) {
      comecou = true; window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
      // a etiqueta desta conta se configura sozinha ao carregar e ignora o gtag('config') da página: só vale o 'set' feito antes do 'js'.
      // E o page_view automático não leva o nome do jogo; por isso ele é desligado aqui e mandado à mão, uma vez
      gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
      gtag('set', { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_path: '/', page_location: location.origin + location.pathname + origem, page_referrer: semBusca(document.referrer) });
      gtag('js', new Date()); gtag('event', 'page_view', { jogo: JOGO });
      addEventListener('load', poe); // depois de o jogo abrir
    }
    if (document.readyState === 'complete') poe();
  }
  function envia(nome, dados) { if (!vale || !ligada || !comecou || ja.has(nome)) return; ja.add(nome); gtag('event', nome, { jogo: JOGO, ...dados }); } // uma vez por abertura da página

  // o nome do vídeo salvo leva o nome da obra: o clique nesse link não passa daqui, e o download acontece do mesmo jeito
  if (vale) for (const tipo of ['click', 'auxclick']) addEventListener(tipo, e => { if (e.target.closest && e.target.closest('a[download]')) e.stopPropagation(); }, true);

  // ---------- fases e construção livre ----------
  const fase = +q.get('fase'), naFase = !!(window.Fases && Fases.FASES[fase - 1]);
  const iniciou = () => { if (window.Inicio && Inicio.aberto()) return; envia('comecou_a_jogar'); if (naFase) envia('fase_iniciada', { fase }); };
  if (window.Inicio) new MutationObserver(iniciou).observe(document.body, { attributes: true, attributeFilter: ['class'] }); // sair da tela inicial tira a classe do body
  if (naFase) {
    const venceu = Galeria.venceu; Galeria.venceu = n => { const ok = venceu(n); if (ok) envia('fase_concluida', { fase: n }); return ok; };
  }
  // "Terminei" fora da fase é o fim da construção livre; se a obra não coube no aparelho, o aviso aparece e não conta
  addEventListener('click', e => { if (!naFase && e.target.closest && e.target.closest('#terminei') && el('semsalvar')?.hidden !== false) envia('livre_terminada'); });

  // ---------- aviso na tela inicial e chave em "Mais" ----------
  let aviso = null, chave = null;
  const pinta = () => {
    if (aviso) aviso.textContent = ligada ? 'O jogo mede o uso com o Google Analytics, sem pedir seu nome. Dá pra desligar em Mais.' : 'Medição de uso desligada nos jogos do Ton.';
    if (chave) chave.setAttribute('aria-checked', ligada);
  };
  function muda(liga) { ligada = liga; comeca(); pinta(); iniciou(); }
  if (vale && el('inicio')) { // no alto da tela, por cima do cenário: dentro da folha de botões ele empurrava o título para fora em aparelho pequeno
    const s = document.createElement('style'); s.textContent = '#avisomedicao{position:absolute;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));width:fit-content;max-width:440px;margin:0 auto;padding:6px 12px;border-radius:12px;background:#2a2350d9;color:#fff0dc;font-size:12px;line-height:1.3;text-align:center;pointer-events:none}@media(orientation:landscape){#avisomedicao{right:auto;max-width:46vw;margin:0}}'; document.head.append(s);
    aviso = document.createElement('p'); aviso.id = 'avisomedicao'; el('inicio').append(aviso);
  }
  if (vale && el('mais')) {
    chave = document.createElement('button'); chave.type = 'button'; chave.id = 'medicaomais'; chave.className = 'linha-menu'; chave.setAttribute('role', 'switch');
    chave.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-6M12 20V5M19 20v-9"/></svg><span>Medição de uso</span><i class="liga"></i>';
    chave.onclick = () => { try { if (ligada) localStorage.setItem(CHAVE, 'nao'); else localStorage.removeItem(CHAVE); } catch {} muda(!ligada); };
    el('mais').append(chave);
  }
  addEventListener('storage', e => { if (e.key === CHAVE) muda(e.newValue !== 'nao'); }); // desligou em outra aba
  comeca(); pinta(); iniciou(); // quem abre direto numa fase, sem a tela inicial
})();
