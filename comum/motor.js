// Cena, câmera, encaixe e regras de apoio. Os três estilos usam este mesmo motor.
(function () {
  const T = THREE, { S, H, F, R, Obra, FORMAS, PECAS, CATEGORIAS, CASA } = Pecas;
  // o terreno pode crescer por mapa (est.area); ESCALA = quanto a diagonal dele passa da do terreno comum
  const AREA = { i0: -2, i1: 5, k0: -2, k1: 5 };
  const CENTRO = new T.Vector3(3.6, 1.7, 2.7);
  let ESCALA = 1;
  function usarArea(a) {
    if (!a) return; Object.assign(AREA, a); CENTRO.x += AREA.i0 + AREA.i1 - 3; CENTRO.z += AREA.k0 + AREA.k1 - 3;
    ESCALA = Math.max(1, Math.hypot(AREA.i1 - AREA.i0 + 1, AREA.k1 - AREA.k0 + 1) / Math.hypot(8, 8));
  }
  const foraDaArea = p => { const m = FAMILIA[p.t] === 'p' ? 1 : 0; if (metade(p.t) === 'borda' && !foraDaArea({ t: 'parede', i: p.i + DIR[p.r][0], k: p.k + DIR[p.r][1] })) return ''; return p.i < AREA.i0 || p.k < AREA.k0 || p.i > AREA.i1 + m || p.k > AREA.k1 + m ? 'aqui já é fora do terreno' : ''; };
  // pecas-novas.js pode registrar peças sem mexer aqui: PAREDES_NOVAS (encaixam na borda e seguram telhado), CERCAS_NOVAS (borda, não seguram), FAMILIAS (tipo -> letra) e ALTURAS (tipo -> meio da peça)
  const PAREDES = ['parede', 'porta', 'janela', 'portao', ...(Pecas.PAREDES_NOVAS || [])], CERCAS = ['cerca', ...(Pecas.CERCAS_NOVAS || [])];
  // construir na água: BASES seguram casa; SO_AGUA só vão em célula de água, e nada mais vai nela direto no chão
  const BASES = ['fundacao', 'fundtri', 'meiabase', 'palafita', 'casco', 'cascoproa'], SO_AGUA = Pecas.SO_AGUA = ['palafita', 'casco', 'cascoproa', 'ponte', 'pontearco', 'barco', 'canoa', 'veleiro', 'gondola', 'nenufar', 'boia', ...(Pecas.NA_AGUA_NOVAS || [])];
  let agua = new Set();
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const toque = matchMedia('(pointer: coarse)').matches;
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- relevo ----------
  // est.relevo = { 'i,k': n }: o chão dessa célula fica n andares acima. Tudo que vai direto no chão sobe junto: fundação no nível n, enfeite de grama no n - 1.
  // As regras de apoio não sabem disso: recebem a peça e o mapa descontados do nível do chão, como se o terreno fosse plano.
  // est.nivelBase = nível em que o marceneiro e o cachorro andam (buraco no chão: o terreno é 1 e o buraco é 0)
  let relevo = new Map(), nivelBase = 0;
  const nivelDo = (i, k) => relevo.get(`${i},${k}`) || 0;
  const nivelDe = p => FAMILIA[p.t] === 'p' ? Math.min(nivelDo(p.i, p.k), nivelDo(p.i - 1, p.k), nivelDo(p.i, p.k - 1), nivelDo(p.i - 1, p.k - 1)) : ehBorda(p.t) || ehAnexo(p.t) ? Math.min(nivelDo(p.i, p.k), nivelDo(p.i + DIR[p.r][0], p.k + DIR[p.r][1])) : nivelDo(p.i, p.k);
  const noChaoDireto = t => FAMILIA[t] === 'k' || FAMILIA[t] === 'v' || Pecas.NA_GRAMA.includes(t) || SO_AGUA.includes(t);
  const vaiNoTerreno = t => BASES.includes(t) || t === 'degrau' || t === 'curvaonda' || t === 'pontaonda' || noChaoDireto(t);
  const subirChave = (c, n) => c.replace(/,(-?\d+)(,[ab])?$/, (_, l, m = '') => `,${+l + n}${m}`);
  function relativo(p, tem) { // null = pode seguir como está
    if (!relevo.size || tem.nivel !== undefined) return null;
    const n = nivelDe(p), l = p.l - n;
    if (l < 0 && !(l === -1 && noChaoDireto(p.t))) return { erro: 'aqui é terra. Essa peça vai mais para cima' };
    if (!n) return null;
    const q = c => tem(subirChave(c, n)); q.nivel = n; return { p: { ...p, l }, tem: q };
  }
  function usarRelevo(est) {
    if (!est.relevo) return; for (const [c, n] of Object.entries(est.relevo)) if (n) relevo.set(c, n);
    nivelBase = est.nivelBase || 0; CENTRO.y += nivelBase * H * 0.6 + (est.alturaCentro || 0);
  }

  // ---------- encaixe ----------
  const chaveBorda = (i, k, l, r) => r === 0 ? `e,z,${i},${k + 1},${l}` : r === 2 ? `e,z,${i},${k},${l}` : r === 1 ? `e,x,${i + 1},${k},${l}` : `e,x,${i},${k},${l}`;
  const ehBorda = t => PAREDES.includes(t) || CERCAS.includes(t) || igual(t) === 'empena' || t === 'rampa' || t === 'rampainv';
  const FAMILIA = { fundacao: 'c', fundtri: 'c', degrau: 'c', piso: 'c', pisotri: 'c', telhado: 't', canto: 't', vale: 't', piramide: 't', pilar: 'p', chamine: 'h', tapete: 'g', tapeteg: 'g', paredediag: 'd', cercadiag: 'd', calcada: 'k', calcadacurva: 'k', patio: 'k', palafita: 'c', casco: 'c', cascoproa: 'c', ponte: 'k', pontearco: 'k', ...Pecas.FAMILIAS };
  // telhado novo se comporta como outro conhecido; anexo (família 'a') vai preso do lado de fora de uma parede
  const igual = t => (Pecas.IGUAIS || {})[t] || t, ehAnexo = t => FAMILIA[t] === 'a', ehTorre = q => !!q && (q.t === 'torre' || q.t === 'torreporta'), SO_TORRE = ['cone', 'farol'], CERCAS_DO_MEIO = ['cercadomeio'];
  const ehCobertura = t => FAMILIA[t] === 't';
  // ---------- metades ----------
  // Pecas.METADES diz como a peça divide a vaga: 'borda' = meia largura, sempre do lado -x dela (a outra metade é a mesma borda, posta pela célula vizinha);
  // 'frente' = meia célula do lado do giro; 'esq' e 'dir' = meia célula à esquerda ou à direita do giro. A vaga inteira guarda a chave de sempre; as metades ganham ',a' (lado menor) ou ',b'
  const metade = t => (Pecas.METADES || {})[t];
  const lado = p => { const m = metade(p.t); return m === 'frente' ? p.r : m === 'esq' ? (p.r + 3) % 4 : m === 'dir' ? (p.r + 1) % 4 : -1; }; // -1 = célula inteira
  const naBorda = p => metade(p.t) !== 'borda' ? 3 : p.r === 0 || p.r === 3 ? 1 : 2; // que metades da borda a peça ocupa: 1 = menor, 2 = maior, 3 = as duas
  const cobre = (p, g) => { const s = lado(p); return s < 0 || s === g ? 3 : s === (g + 2) % 4 ? 0 : s < 2 ? 2 : 1; }; // que metades da borda g a peça de célula alcança
  const colide = (p, q) => lado(p) < 0 || lado(q) < 0 || lado(p) !== (lado(q) + 2) % 4;
  const juntas = (tem, c) => [tem(c), tem(c + ',a'), tem(c + ',b')].filter(Boolean);
  const tocaCanto = (q, x, z) => { const s = lado(q); return s < 0 || (DIR[s][0] ? DIR[s][0] === x : DIR[s][1] === z); };
  const noEixo = (p, n) => lado(p) >= 0 && lado(p) % 2 === n.r % 2; // a parede do meio corre pela beira de dentro dessa metade
  const PASSAGENS = ['porta', 'portao', 'portadupla', 'arcada', 'mourisco', 'portaoferro', 'meiapassagem', ...(Pecas.PASSAGENS_NOVAS || [])], passa = t => PASSAGENS.includes(t) || igual(t) === 'empena';
  const fechado = (tem, i, k, l, g) => juntas(tem, chaveBorda(i, k, l, g)).reduce((s, q) => passa(q.t) ? s : s | naBorda(q), 0);
  const sobe = q => ['escada', 'meiaescada', 'meiaescadadir'].includes(q.t);
  function chave(p) {
    const { t, i, k, l, r } = p, m = metade(t);
    if (FAMILIA[t] === 'v') return `${l < 0 ? 'v' : 'm'},${i},${k},${l}`; // na rua tem vaga própria, em cima da calçada; dentro de casa é um móvel
    if (ehBorda(t)) return chaveBorda(i, k, l, r) + (m ? naBorda(p) === 1 ? ',a' : ',b' : '');
    return ehAnexo(t) ? 'a' + chaveBorda(i, k, l, r) : `${FAMILIA[t] || 'm'},${i},${k},${l}${m ? lado(p) > 1 ? ',a' : ',b' : ''}`;
  }
  const alturaNivel = l => l < 0 ? 0 : F + l * H; // nível -1 = direto na grama
  function lugar(p) {
    const v = new T.Vector3((p.i + 0.5) * S, alturaNivel(p.l), (p.k + 0.5) * S);
    if (BASES.includes(p.t) || p.t === 'degrau') v.y = folgaChao + nivelDo(p.i, p.k) * H;
    else if (relevo.size && !ehBorda(p.t) && !ehAnexo(p.t) && p.l < nivelDe(p)) v.y = nivelDe(p) * H; // enfeite direto no chão alto
    if (FAMILIA[p.t] === 'p') v.set(p.i * S, v.y, p.k * S);
    if (p.l < 0 && FAMILIA[p.t] === 'v') v.y = agua.has(`${p.i},${p.k}`) ? 0.12 : 0.05; // piso da ponte, piso da rua
    if (ehBorda(p.t) || ehAnexo(p.t)) { v.x += DIR[p.r][0]; v.z += DIR[p.r][1]; }
    return v;
  }
  const MEIO = H / 2, TETO = R / 2;
  const ALTURA_ALVO = { palafita: F, casco: F, cascoproa: F, ponte: 0.2, pontearco: 0.4, ...Pecas.ALTURAS, fundacao: F, fundtri: F, degrau: 0.2, piso: 0, pisotri: 0, pilar: MEIO, parede: MEIO, porta: MEIO, janela: MEIO, portao: MEIO, paredediag: MEIO, rampa: MEIO, rampainv: MEIO, cerca: 0.45, cercadiag: 0.45, telhado: TETO, canto: TETO, vale: TETO, piramide: TETO, empena: TETO, chamine: 1.3, escada: MEIO, cantoescada: MEIO, tapete: 0, tapeteg: 0, calcada: 0.05, calcadacurva: 0.05, patio: 0.05 };
  function alvo(p) {
    const v = lugar(p); v.y += ALTURA_ALVO[p.t] ?? 0.4;
    if (metade(p.t)) { const d = DIR[metade(p.t) === 'borda' ? (p.r + 3) % 4 : lado(p)]; v.x += d[0] / 2; v.z += d[1] / 2; } // meio da metade, para o ímã saber qual das duas
    return v;
  }

  const obstaculos = [];
  // terra da colina: { 'i,k': blocos de meio andar }. Não é peça, não entra na lista nem na conta da casa
  const terras = new Map(), terraDe = (i, k) => terras.get(`${i},${k}`)?.n || 0;
  if (Pecas.encosta) { Pecas.encosta.parede = t => PAREDES.includes(t); Pecas.encosta.deQuadrado = t => !ehBorda(t) && !ehAnexo(t) && FAMILIA[t] !== 'p' && FAMILIA[t] !== 'h'; }
  let folgaChao = 0; // no Gibi a peça sobe um tico pro traço de baixo aparecer

  const ehTri = q => q.t === 'fundtri' || q.t === 'pisotri';
  // o triângulo só tem borda reta no fundo e na esquerda (já girado)
  const temBorda = (q, g) => !!q && q.t !== 'degrau' && (!ehTri(q) || g === (q.r + 2) % 4 || g === (q.r + 3) % 4);
  // perfil de cada lado da cobertura: 'B' beiral, 'A' cumeeira, 'R<n>' subindo para a direção n
  function perfil(q, g) {
    const d = (g - q.r + 4) % 4, r = q.r, t = igual(q.t);
    if (t === 'piramide') return 'B';
    if (t === 'telhado') return d === 0 ? 'B' : d === 2 ? 'A' : 'R' + (r + 2) % 4;
    if (t === 'canto') return d < 2 ? 'B' : 'R' + (d === 3 ? (r + 2) % 4 : (r + 3) % 4);
    return d >= 2 ? 'A' : 'R' + (d === 1 ? (r + 2) % 4 : (r + 3) % 4);
  }

  // devolve '' se a peça tem onde se apoiar, ou o motivo em português
  function faltaApoio(p, tem) {
    const rel = relativo(p, tem); if (rel) return rel.erro || faltaApoio(rel.p, rel.tem);
    const { t, i, k, l, r } = p;
    const chao = (a, b, n) => { const c = `c,${a},${b},${n}`, q = tem(c); return q ? (q.t !== 'degrau' ? q : null) : tem(c + ',a') && tem(c + ',b') ? { t: 'piso', r: 0 } : null; }; // duas metades valem uma inteira
    const meios = (a, b, n) => [tem(`c,${a},${b},${n},a`), tem(`c,${a},${b},${n},b`)].filter(Boolean);
    const pisoEm = (a, b, n, g) => { const q = chao(a, b, n); return q ? (temBorda(q, g) ? 3 : 0) : meios(a, b, n).reduce((s, x) => s | cobre(x, g), 0); };
    const paredeEm = (a, b, n, g) => juntas(tem, chaveBorda(a, b, n, g)).reduce((s, q) => PAREDES.includes(q.t) ? s | naBorda(q) : s, 0);
    const pilarEm = (a, b, n) => tem(`p,${a},${b},${n}`);
    const noChao = l < 0 || (l === 0 && FAMILIA[t] === 'c'), molhado = agua.has(`${i},${k}`);
    if (l < 0 && molhado && FAMILIA[t] === 'v' && tem(`k,${i},${k},-1`)?.t === 'ponte') return '';
    if (noChao && SO_AGUA.includes(t) !== molhado) return molhado ? 'aqui é água. Use palafita, casco ou ponte' : 'essa peça vai na água';
    if (Pecas.encosta) { const e = Pecas.encosta.falta(p, tem); if (e !== undefined) return e; }
    if (BASES.includes(t)) return '';
    if (t === 'degrau') return pisoEm(i - DIR[r][0], k - DIR[r][1], 0, r) === 3 ? '' : 'o degrau precisa encostar numa fundação. Tente girar';
    if (ehAnexo(t)) {
      const q = tem(chaveBorda(i, k, l, r)); if (!q || !PAREDES.includes(q.t)) return 'isso vai preso numa parede';
      if ((Pecas.PAREDE_LISA || []).includes(t) && q.t !== 'parede') return 'precisa de uma parede lisa, sem porta nem janela';
      if (temBorda(chao(i + DIR[r][0], k + DIR[r][1], l), (r + 2) % 4) && (t === 'sacada' || !temBorda(chao(i, k, l), r))) return 'o lado de fora precisa estar livre. Tente girar';
      return t === 'sacada' && l < 1 ? 'a sacada vai no andar de cima' : '';
    }
    if (ehBorda(t)) {
      const ladoI = i + DIR[r][0], ladoK = k + DIR[r][1];
      if (igual(t) === 'empena') return l > 0 && paredeEm(i, k, l - 1, r) ? '' : 'a lateral do telhado vai em cima de uma parede';
      const quer = naBorda(p), segura = pisoEm(i, k, l, r) | pisoEm(ladoI, ladoK, l, (r + 2) % 4) | (l > 0 && !CERCAS.includes(t) ? paredeEm(i, k, l - 1, r) : 0);
      if ((segura & quer) === quer) return ''; if (segura) return quer === 3 ? 'só metade tem apoio embaixo. Use meia parede' : 'essa metade está sem apoio. Tente girar';
      return `falta fundação ou piso embaixo da ${CERCAS.includes(t) ? 'cerca' : 'parede'}`;
    }
    if (FAMILIA[t] === 'n') { // parede no meio da célula, pela beira de uma meia base ou dividindo uma inteira
      const n = l > 0 && tem(`n,${i},${k},${l - 1}`), emCima = n && !CERCAS_DO_MEIO.includes(n.t) && n.r % 2 === r % 2;
      if (t === 'empenadomeio') return emCima ? '' : 'a lateral do meio vai em cima de uma parede do meio';
      const q = chao(i, k, l), ms = meios(i, k, l); if (q) return ehTri(q) ? 'não cabe em cima do triângulo' : '';
      if (ms.some(x => noEixo(x, p)) || (emCima && !CERCAS_DO_MEIO.includes(t))) return '';
      return ms.length ? 'a parede do meio segue a beira da meia base. Tente girar' : 'falta fundação ou piso embaixo';
    }
    if (ehTorre(p)) { const q = chao(i, k, l); return (q && !ehTri(q)) || (l > 0 && ehTorre(tem(`d,${i},${k},${l - 1}`))) ? '' : 'a torre precisa de fundação, piso ou outra torre embaixo'; }
    if (SO_TORRE.includes(t)) return l > 0 && ehTorre(tem(`d,${i},${k},${l - 1}`)) ? '' : 'isso vai em cima de uma torre';
    if (FAMILIA[t] === 'd') {
      const q = chao(i, k, l), d = l > 0 && tem(`d,${i},${k},${l - 1}`);
      if ((q && (!ehTri(q) || q.r % 2 === r % 2)) || (d && d.t === 'paredediag' && d.r % 2 === r % 2)) return '';
      return q ? 'a diagonal precisa seguir o corte do triângulo. Tente girar' : 'falta fundação ou piso embaixo';
    }
    if (FAMILIA[t] === 'p') {
      // o pilar fica no encontro de quatro quadrados; no triângulo, o canto cortado não segura
      const segura = (a, b, x, z) => { const q = chao(a, b, l); if (!q) return meios(a, b, l).some(h => tocaCanto(h, x, z)); if (!ehTri(q)) return true; const m = [DIR[q.r][0] + DIR[(q.r + 1) % 4][0], DIR[q.r][1] + DIR[(q.r + 1) % 4][1]]; return m[0] !== x || m[1] !== z; };
      return segura(i, k, -1, -1) || segura(i - 1, k, 1, -1) || segura(i, k - 1, -1, 1) || segura(i - 1, k - 1, 1, 1) || (l > 0 && pilarEm(i, k, l - 1)) ? '' : 'falta fundação embaixo do pilar';
    }
    if (t === 'piso' || t === 'alcapao' || t === 'pisotri' || t === 'meiopiso' || ehCobertura(t)) {
      if (l < 1) return 'precisa de parede ou pilar embaixo';
      if (t === 'alcapao') { const q = chao(i, k, l - 1); if (!q || ehTri(q)) return 'a escada do alçapão precisa de um piso inteiro embaixo para pousar'; }
      // parede só do lado da cumeeira não segura o telhado: ele ficaria voando. A não ser que o andar de cima continue do outro lado (saia de pagode)
      for (let g = 0; g < 4; g++) if (paredeEm(i, k, l - 1, g) & cobre(p, g) && (ehCobertura(t) ? perfil(p, g) !== 'A' || pisoEm(i + DIR[g][0], k + DIR[g][1], l, (g + 2) % 4) & cobre(p, g) : temBorda(p, g))) return '';
      const d = tem(`d,${i},${k},${l - 1}`); if (ehTorre(d)) return ''; if (d && d.t === 'paredediag' && lado(p) < 0 && igual(t) !== 'telhado' && (t !== 'pisotri' || d.r % 2 === r % 2)) return '';
      const n = tem(`n,${i},${k},${l - 1}`); if (n && !CERCAS_DO_MEIO.includes(n.t) && (lado(p) < 0 || noEixo(p, n))) return '';
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (pilarEm(i + a, k + b, l - 1) && tocaCanto(p, a * 2 - 1, b * 2 - 1)) return '';
      if (juntas(tem, `${FAMILIA[t]},${i},${k},${l}`).some(q => !colide(p, q) && (!ehCobertura(t) || q.r === r))) return ''; // encostada na outra metade
      for (let g = 0; g < 4; g++) {
        const [a, b] = DIR[g], o = (g + 2) % 4;
        if (!ehCobertura(t)) { if (temBorda(p, g) && cobre(p, g) & pisoEm(i + a, k + b, l, o)) return ''; continue; }
        const meu = perfil(p, g); // emenda quando os dois lados têm o mesmo perfil
        for (const q of juntas(tem, `t,${i + a},${k + b},${l}`)) if (meu !== 'B' && meu === perfil(q, o) && cobre(p, g) & cobre(q, o)) return '';
      }
      return 'precisa de parede ou pilar embaixo';
    }
    if (t === 'chamine') return ['telhado', ...(Pecas.COM_CHAMINE || [])].includes(tem(`t,${i},${k},${l}`)?.t) ? '' : 'a chaminé vai em cima do telhado';
    if (l < 0) return juntas(tem, `c,${i},${k},0`).length ? 'aqui já tem fundação' : '';
    const q = chao(i, k, l), ms = meios(i, k, l); if (!q && ms.length) return ms.some(x => lado(x) === lado(p)) ? '' : 'não cabe em cima de meia base';
    return !q ? 'falta fundação ou piso embaixo' : ehTri(q) ? 'não cabe em cima do triângulo' : '';
  }
  const ehEscada = q => q && (sobe(q) || q.t === 'cantoescada');
  function ocupado(p, tem) {
    const rel = relativo(p, tem); if (rel) return rel.erro || ocupado(rel.p, rel.tem);
    const { t, i, k, l, r } = p, q0 = tem(chave(p));
    if (q0 && !trocaPiso(p, q0)) { if (podeTrocar(p, q0)) return ''; return 'já tem peça nesse lugar'; }
    const movel = !ehBorda(t) && (!FAMILIA[t] || FAMILIA[t] === 'v'), naCelula = (f, n) => juntas(tem, `${f},${i},${k},${n}`), d = tem(`d,${i},${k},${l}`), n = tem(`n,${i},${k},${l}`);
    if (ehBorda(t) ? juntas(tem, chaveBorda(i, k, l, r)).some(q => naBorda(q) & naBorda(p)) : movel && naCelula('m', l).some(q => colide(p, q))) return 'já tem peça nesse lugar';
    if ((FAMILIA[t] === 'c' || ehCobertura(t)) && naCelula(FAMILIA[t], l).some(q => q !== q0 && colide(p, q))) return lado(p) >= 0 && !tem(`${FAMILIA[t]},${i},${k},${l}`) ? 'não fecha com a outra metade. Tente girar' : 'já tem peça nesse lugar';
    if (l < 1 && (l < 0 || FAMILIA[t] === 'c')) {
      for (const [x, z, nome] of obstaculos) if (Math.floor(x / S) === i && Math.floor(z / S) === k) return nome;
      if (l < 0 && FAMILIA[t] === 'v') return tem(`m,${i},${k},-1`) ? 'tem um enfeite no jardim nesse lugar' : '';
      if (FAMILIA[t] !== 'k' && tem(`v,${i},${k},-1`)) return `tem ${PECAS[tem(`v,${i},${k},-1`).t].toLowerCase()} nesse lugar`;
      if (l < 0 && tem(`${FAMILIA[t] === 'k' ? 'm' : 'k'},${i},${k},-1`)) return FAMILIA[t] === 'k' ? 'tem um enfeite no jardim nesse lugar' : 'tem calçada nesse lugar';
      if (l === 0 && tem(`k,${i},${k},-1`)) return 'tem calçada nesse lugar';
      if (l === 0 && tem(`m,${i},${k},-1`)) return 'tem um enfeite no jardim nesse lugar';
    }
    if (Pecas.encosta) { const e = Pecas.encosta.ocupa(p, tem, terraDe); if (e) return e; if (t === 'curvaonda') for (const [x, z, nome] of obstaculos) if (Math.floor(x / S) === i && Math.floor(z / S) === k) return nome; }
    const telhadoAqui = 'tem um telhado no caminho', tetos = naCelula('t', l);
    if (ehBorda(t) && igual(t) !== 'empena') {
      const bate = (q, g) => perfil(q, g) !== 'A' && cobre(q, g) & naBorda(p);
      if (tetos.some(q => bate(q, r)) || juntas(tem, `t,${i + DIR[r][0]},${k + DIR[r][1]},${l}`).some(q => bate(q, (r + 2) % 4))) return telhadoAqui;
    }
    if (FAMILIA[t] === 'p') for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (juntas(tem, `t,${i + a},${k + b},${l}`).some(q => tocaCanto(q, a ? 1 : -1, b ? 1 : -1))) return telhadoAqui;
    if (ehCobertura(t)) {
      for (let g = 0; g < 4; g++) if (perfil(p, g) !== 'A' && juntas(tem, chaveBorda(i, k, l, g)).some(q => igual(q.t) !== 'empena' && naBorda(q) & cobre(p, g))) return 'tem uma parede no caminho';
      if (n && !(n.t === 'empenadomeio' && noEixo(p, n))) return 'tem uma parede no caminho';
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (tem(`p,${i + a},${k + b},${l}`) && tocaCanto(p, a * 2 - 1, b * 2 - 1)) return 'tem um pilar no caminho';
      if (d || naCelula('m', l).some(q => colide(p, q))) return 'tem uma peça no caminho';
    }
    if ((FAMILIA[t] === 'c' || ehCobertura(t)) && l > 0 && naCelula('m', l - 1).some(q => ehEscada(q) && colide(p, q))) return 'a escada precisa desse vão livre';
    if (ehEscada(p) && [...naCelula('c', l + 1), ...naCelula('t', l + 1)].some(q => colide(p, q))) return 'não tem vão livre em cima pra escada';
    // alçapão: a célula de baixo recebe a escada e a de cima precisa deixar a tampa levantar (tapete embaixo pode)
    if (t === 'alcapao') {
      if (naCelula('m', l - 1).length || tem(`d,${i},${k},${l - 1}`) || tem(`n,${i},${k},${l - 1}`)) return 'a escada do alçapão desce aqui: deixe o quadrado de baixo livre';
      if (naCelula('m', l).length || d || n || tem(`g,${i},${k},${l}`)) return 'a tampa do alçapão precisa do quadrado livre em cima';
    } else if (movel || ['d', 'n', 'g'].includes(FAMILIA[t])) {
      if (FAMILIA[t] !== 'g' && tem(`c,${i},${k},${l + 1}`)?.t === 'alcapao') return 'a escada do alçapão desce aqui';
      if (tem(`c,${i},${k},${l}`)?.t === 'alcapao') return 'em cima do alçapão precisa ficar livre';
    }
    if (movel && d && d.t !== 'fundoonda') return 'tem uma diagonal no caminho';
    if (movel && n && !noEixo(p, n)) return 'tem uma parede no meio';
    if (FAMILIA[t] === 'd' && (n || (t !== 'fundoonda' && naCelula('m', l).length))) return n ? 'tem uma parede no caminho' : 'tem um móvel no caminho';
    if (FAMILIA[t] === 'n') {
      if (d) return 'tem uma diagonal no caminho'; if (naCelula('m', l).some(q => !noEixo(q, p))) return 'tem um móvel no caminho';
      if (tetos.some(q => !(t === 'empenadomeio' && noEixo(q, p)))) return telhadoAqui;
    }
    if ((movel || FAMILIA[t] === 'd' || FAMILIA[t] === 'g') && tetos.some(q => colide(p, q))) return telhadoAqui;
    return peDaEscada(p, tem, movel);
  }
  // quem sobe chega pelo lado do giro: ali não pode ter parede, cerca nem móvel. Só vale para peça nova; casa salva abre do jeito que estava
  function peDaEscada(p, tem, movel) {
    const { t, i, k, l, r } = p, livre = q => q.t === 'cantoescada' || lado(q) >= 0, aviso = 'aqui é o pé da escada, precisa de passagem livre';
    if (sobe(p)) {
      const quer = cobre(p, r), a = i + DIR[r][0], b = k + DIR[r][1];
      if ((fechado(tem, i, k, l, r) & quer) === quer) return 'a escada começaria numa parede. Gire, ou deixe uma passagem na frente do primeiro degrau';
      if (tem(`d,${a},${b},${l}`) || juntas(tem, `m,${a},${b},${l}`).some(q => !livre(q))) return 'tem uma peça na frente do primeiro degrau';
    }
    if (ehBorda(t) && !passa(t)) for (const [a, b, g] of [[i, k, r], [i + DIR[r][0], k + DIR[r][1], (r + 2) % 4]]) {
      const tapa = fechado(tem, a, b, l, g) | naBorda(p); if (juntas(tem, `m,${a},${b},${l}`).some(q => sobe(q) && q.r === g && (tapa & cobre(q, g)) === cobre(q, g))) return aviso;
    }
    if ((movel && !livre(p)) || FAMILIA[t] === 'd') for (let g = 0; g < 4; g++) if (juntas(tem, `m,${i + DIR[g][0]},${k + DIR[g][1]},${l}`).some(q => sobe(q) && q.r === (g + 2) % 4)) return aviso;
    return '';
  }
  const trocaPiso = (p, q) => p.t === 'alcapao' && q.t === 'piso'; // abre o alçapão num piso pronto
  // mesma peça, mesmo lugar, outro acabamento: troca sem demolir
  const podeTrocar = (p, q) => q.t === p.t && ((q.m || 0) !== (p.m || 0) || (p.c && p.c !== q.c)) && (q.r === p.r || (BASES.includes(p.t) && !metade(p.t)) || p.t === 'piso' || FAMILIA[p.t] === 'p' || igual(p.t) === 'piramide' || (ehBorda(p.t) && !['empena', 'rampa', 'rampainv'].includes(igual(p.t))));

  // ---------- jogo ----------
  function criar(est) {
    usarArea(est.area); usarRelevo(est); terras.clear();
    if (est.obstaculos) obstaculos.push(...est.obstaculos); else obstaculos.push([...Pecas.PAISAGEM.boneco, 'o morador está nesse lugar']);
    agua = new Set((est.agua || []).map(c => c.join()));
    if (est.temPoste) obstaculos.push([...Pecas.PAISAGEM.poste, 'tem um poste nesse lugar']);
    const tela = document.getElementById('tela');
    folgaChao = est.contorno ? 0.03 : 0;
    const rend = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
    rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFShadowMap;
    rend.toneMapping = est.tons ?? T.NoToneMapping;
    const cena = new T.Scene();
    const cam = new T.PerspectiveCamera(30, 1, 1, est.longe || 160 * ESCALA);
    est.ambiente(cena);

    const sol = new T.DirectionalLight(est.sol.cor, est.sol.forca);
    sol.position.copy(CENTRO).add(new T.Vector3(...est.sol.de).multiplyScalar(ESCALA));
    sol.target.position.copy(CENTRO); sol.castShadow = true;
    const grande = ESCALA > 1.3; sol.shadow.mapSize.setScalar(toque && !grande ? 1024 : 2048);
    Object.assign(sol.shadow.camera, { left: -13 * ESCALA, right: 13 * ESCALA, top: 13 * ESCALA, bottom: -13 * ESCALA, near: 1, far: 60 * ESCALA });
    sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.05; sol.shadow.radius = grande && !toque ? 1.5 : 3;
    cena.add(sol, sol.target);
    // a sombra só é refeita quando a construção muda: poupa bastante no celular
    rend.shadowMap.autoUpdate = false;
    const mudouSombra = () => { rend.shadowMap.needsUpdate = true; };
    // o aparelho pode tomar a placa de vídeo e devolver depois: a sombra se perde junto e precisa ser refeita (e textura feita em canvas usa willReadFrequently, que a mantém na memória comum)
    // sem a placa a tela fica branca: melhor mostrar o céu da página até ela voltar
    tela.addEventListener('webglcontextlost', () => { tela.style.visibility = 'hidden'; });
    tela.addEventListener('webglcontextrestored', () => { tela.style.visibility = ''; mudouSombra(); });

    const material = est.material();
    const matLuz = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const matTraco = est.contorno && new T.ShaderMaterial({
      side: T.BackSide, uniforms: { cor: { value: new T.Color(est.contorno.cor) }, larg: { value: est.contorno.largura } },
      vertexShader: 'attribute vec3 suave; uniform float larg; void main(){ vec4 a = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*suave); a.xyz += n*larg*clamp(-a.z,8.,30.); gl_Position = projectionMatrix*a; }',
      fragmentShader: 'uniform vec3 cor; void main(){ gl_FragColor = vec4(cor,1.); \n#include <colorspace_fragment>\n }',
    });
    const texBrilho = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.35, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
    })();
    const matVidro = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide });
    // vapor: a parte de vidro branca pura ondula para cima. A conta é da placa de vídeo, então não refaz malha nem lote
    const relogio = { value: 0 }, sobeVapor = q => { q.uniforms.relogio = relogio; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float relogio;').replace('#include <begin_vertex>', `#include <begin_vertex>
if ( min( color.r, min( color.g, color.b ) ) > .998 ) { float onda = position.y * 9. - relogio * 1.6 + position.x * 5.; transformed.x += sin( onda ) * .05; transformed.z += cos( onda * .8 ) * .03; transformed.y += sin( relogio * .7 + position.x * 11. ) * .035; }`); };
    matVidro.onBeforeCompile = sobeVapor;
    const matBrilho = new T.SpriteMaterial({ map: texBrilho, color: est.corBrilho || '#ffb454', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 });

    function montar(geos) {
      const g = new T.Group();
      if (geos.corpo) {
        const m = new T.Mesh(geos.corpo, material); m.castShadow = m.receiveShadow = true; g.add(m);
        if (matTraco) g.add(new T.Mesh(geos.corpo, matTraco));
      }
      if (geos.luz) g.add(new T.Mesh(geos.luz, matLuz));
      if (geos.vidro) g.add(new T.Mesh(geos.vidro, matVidro));
      for (const [x, y, z, t] of geos.brilhos) { const s = new T.Sprite(matBrilho); s.position.set(x, y, z); s.scale.setScalar(t); g.add(s); }
      return g;
    }
    const cache = {};
    // x: o que muda numa peça sem mudar a peça ('vao': escada com guarda-corpo no andar de cima; 'piso3_1': revestimento 3 numa peça de giro 1; '~azul+mel': cor do móvel)
    const faz = (t, m, x) => { const V = (Pecas.VARIANTES || {})[t], o = new Obra(V ? est : Pecas.comAcabamento(est, m)), v = /^piso(\d+)_(\d)$/.exec(x); if (V) o.variante = V[m] || V[0]; if (x[0] === '~') Pecas.Tintas.pintar(o, t, m, x.slice(1)); if (x[0] === '^') o.feitio = x; const co = /^corda(\d+)_(\d+)$/.exec(x); if (co) o.cordas = [+co[1], +co[2]]; if (v) Pecas.reveste(o, t, +v[1], +v[2]); else FORMAS[t](o); if (x === 'vao') Pecas.vaoEscada(o); return Pecas.enxuga(o.geos()); };
    const usos = new Map(); // só as malhas da colina, que mudam a cada bloco de terra
    function usar(p, s) { if (!p.x || p.x[0] !== '^') return; const c = p.t + (p.m || 0) + p.x, n = (usos.get(c) || 0) + s; if (n > 0) return void usos.set(c, n); usos.delete(c); const g = cache[c]; delete cache[c]; delete abertas[c]; if (g) for (const q of [g.corpo, g.luz, g.vidro]) if (q) { q.userData.avulsa = true; q.dispose(); } }
    const geosDe = (t, m = 0, x = '') => cache[t + m + x] || (cache[t + m + x] = faz(t, m, x));
    const cacheLonge = {}, nomeLonge = p => p.t + (p.m || 0) + (p.x || '');
    const geosLonge = p => cacheLonge[nomeLonge(p)] || (cacheLonge[nomeLonge(p)] = (() => { Pecas.longe = true; try { return faz(p.t, p.m, p.x); } finally { Pecas.longe = false; } })());

    const abertas = {}; // a mesma peça partida em folhas, só para os tipos que alguém abriu
    const aberta = (t, m = 0, x = '') => abertas[t + m + x] || (abertas[t + m + x] = (() => { const o = new Obra(Pecas.comAcabamento(est, m)); o.mexendo = true; if (x[0] === '^') o.feitio = x; FORMAS[t](o); return o.aberta(); })());

    const cenario = new Obra(est); est.cenario(cenario); cena.add(montar(cenario.geos()));

    // malha de pontinhos que aparece só na hora de construir
    const pts = [];
    for (let i = AREA.i0; i <= AREA.i1 + 1; i++) for (let k = AREA.k0; k <= AREA.k1 + 1; k++) { const g = new T.CircleGeometry(0.075, 12); g.rotateX(-Math.PI / 2); g.translate(i * S, 0.03 + Math.max(nivelDo(i, k), nivelDo(i - 1, k), nivelDo(i, k - 1), nivelDo(i - 1, k - 1)) * H, k * S); pts.push(g); }
    const malha = new T.Mesh(T.mergeGeometries(pts), new T.MeshBasicMaterial({ color: est.corMalha || '#ffffff', transparent: true, opacity: 0.75, depthWrite: false }));
    cena.add(malha);

    const mapa = new Map(); // chave -> peça
    const casa = new T.Group(); cena.add(casa);
    // poucas chamadas de desenho mesmo com a casa grande. Desligado até o erro de shader na abertura ser resolvido; ?lotes na barra liga
    const lotes = window.Lotes && !matTraco && /[?&]lotes/.test(location.search) ? Lotes.criar(cena, casa, { corpo: material, luz: matLuz, vidro: matVidro, brilho: matBrilho, novo: k => k === 'corpo' ? est.material() : k === 'luz' ? matLuz.clone() : Object.assign(matVidro.clone(), { onBeforeCompile: sobeVapor }), longe: p => p.x && p.x[0] === '^' ? geosDe(p.t, p.m, p.x) : cacheLonge[nomeLonge(p)], fazLonge: geosLonge }) : null;
    if (lotes) cena.onBeforeRender = (r, c, camera) => lotes.prepara(camera, r.domElement.height);
    const historico = [], saindo = [];
    let telhadoVisivel = true, versao = 0, corte = null, corteVisto = ''; // corte = andar em que ele está, dentro de casa: o que fica acima some
    const aparece = p => (corte === null || p.l <= corte) && (telhadoVisivel || !ehTelhado(p.t));
    const tem = c => mapa.get(c);
    const pintavel = t => !!est.tintas && !!window.Pecas.Tintas && Pecas.Tintas.tem(t); // sem est.tintas (a live) o jogo não pinta
    // p.solta = true: a peça está mexendo ou aberta, não pode entrar em lote. As malhas inteiras se escondem e o grupo partido entra no lugar.
    function soltar(p, grupo) { p.solta = true; for (const o of p.obj.children) o.visible = false; p.obj.add(grupo); }
    function assentar(p, grupo) { p.solta = false; p.obj.remove(grupo); for (const o of p.obj.children) o.visible = true; }
    const abre = Abre.criar({ mapa, chave, molde: aberta, montar, soltar, assentar, sombra: mudouSombra, parado: semMovimento, som: (nome, p) => Som.efeito(p.t === 'shoji' ? 'correr' : nome) });
    const ehTelhado = t => ehCobertura(t) || igual(t) === 'empena' || t === 'empenadomeio' || FAMILIA[t] === 'h';

    // a ponte tira a corda do lado onde outra passagem encosta, e fecha a ponta que sobra na água quando vira esquina
    function cordas(p, ver) {
      let ligado = 0, quantos = 0;
      for (let d = 0; d < 4; d++) {
        const w = (d + p.r) % 4, i = p.i + DIR[w][0], k = p.k + DIR[w][1], q = ver(`k,${i},${k},-1`);
        if (q ? q.t !== 'pontearco' || q.r % 2 === w % 2 : ['', ',a', ',b'].some(s => ver(`c,${i},${k},0${s}`))) { ligado |= 1 << d; quantos++; }
      }
      let corda = 10 & ~ligado;
      if (quantos > 1) for (const d of [0, 2]) { const w = (d + p.r) % 4, i = p.i + DIR[w][0], k = p.k + DIR[w][1]; if (!(ligado & 1 << d) && (agua.has(`${i},${k}`) || est.mar && est.mar(i, k))) corda |= 1 << d; } // agua só vai até a beira do terreno; est.mar conhece a água de fora
      return ligado || corda !== 10 ? `corda${corda}_${ligado}` : '';
    }
    function feitio(p) {
      if (Pecas.encosta && Pecas.encosta.usa(p.t)) return Pecas.encosta.feitio(p, tem, terraDe);
      if (p.rv) return `piso${p.rv}_${p.r % 4}`; if (p.c) return '~' + p.c; if (p.t === 'ponte') return cordas(p, tem);
      if (p.t !== 'escada' || naCelulaDe('m', p.i, p.k, p.l + 1)) return '';
      const [a, b] = p.r % 2 ? [0, 1] : [1, 0]; return [1, -1].some(s => naCelulaDe('c', p.i + s * a, p.k + s * b, p.l + 1)) ? 'vao' : '';
    }
    function naCelulaDe(f, i, k, l) { const c = `${f},${i},${k},${l}`; return tem(c) || tem(c + ',a') || tem(c + ',b'); }
    // troca as malhas dentro do mesmo grupo: quem guardou p.obj continua com a peça certa
    function revestir(p) {
      const x = feitio(p); if (x === p.x) return; abre.esquecer(p); usar(p, -1); p.x = x; usar(p, 1); const g = montar(geosDe(p.t, p.m, x)); p.obj.remove(...p.obj.children); p.obj.add(...g.children); p.obj.userData.feitio = (p.obj.userData.feitio || 0) + 1;
    }
    function revestirVizinhas(q) { // escada pelo vão; frente e terra da colina pela altura do gramado em volta
      const e = Pecas.encosta, colina = e && (e.usa(q.t) || q.t === 'lareira'), perto = p => colina && e.usa(p.t) && Math.abs(p.i - q.i) <= e.LONGE && Math.abs(p.k - q.k) <= e.LONGE;
      for (const p of mapa.values()) if (p.t === 'escada' || p.t === 'ponte' || perto(p)) revestir(p); if (colina) for (const p of terras.values()) if (perto(p)) revestir(p);
    }
    function aterrar(i, k, n) {
      const c = `${i},${k}`; let p = terras.get(c); if ((p ? p.n : 0) === n) return false;
      if (!n) { usar(p, -1); terras.delete(c); casa.remove(p.obj); } else if (p) p.n = n; else {
        p = { t: 'terra', i, k, l: 0, r: 0, m: 0, n, x: '' }; terras.set(c, p); const g = p.obj = new T.Group(); g.position.set((i + 0.5) * S, nivelDo(i, k) * H, (k + 0.5) * S); g.userData.peca = p; g.userData.terra = true; casa.add(g);
      }
      revestirVizinhas(p); versao++; mudouSombra(); return true;
    }
    const terraTem = () => Object.fromEntries([...terras].map(([c, p]) => [c, p.n])), MAXTERRA = 6;
    function semTerra(i, k) { // por que esse quadrado não aceita terra
      if (foraDaArea({ t: 'fundacao', i, k, l: 0, r: 0 })) return 'fora do terreno'; if (agua.has(`${i},${k}`)) return 'a terra não vai na água';
      if (naCelulaDe('c', i, k, 0) || tem(`d,${i},${k},0`)) return 'aqui tem casa. A terra vai em volta'; if (['m', 'v', 'k'].some(f => naCelulaDe(f, i, k, -1))) return 'tire antes o que está nesse quadrado';
      return obstaculos.some(([x, z]) => Math.floor(x / S) === i && Math.floor(z / S) === k) ? 'esse quadrado já está ocupado' : '';
    }
    function trocarTerra(nova) { for (const c of [...terras.keys()]) if (!(nova || {})[c]) aterrar(...c.split(',').map(Number), 0); for (const [c, n] of Object.entries(nova || {})) { const [i, k] = c.split(',').map(Number); if (Number.isInteger(n) && n > 0 && n <= MAXTERRA && !semTerra(i, k)) aterrar(i, k, n); } }
    const caixas = {}, caixaDe = p => caixas[p.t + (p.m || 0)] ||= (() => { const g = geosDe(p.t, p.m || 0).corpo; if (g) g.computeBoundingBox(); return g && g.boundingBox; })();
    function pose(p) { // onde a peça fica na cena. Quase sempre é a vaga e o giro; no quadrado curvo da colina o móvel vai para a diagonal
      const v = lugar(p); let ang = p.r * Math.PI / 2; const e = Pecas.encosta; if (!e) return [v, ang];
      if (p.t === 'chamineonda') { const q = tem(`t,${p.i},${p.k},${p.l}`); if (q) ang = q.r * Math.PI / 2; } else if (!ehBorda(p.t) && (!FAMILIA[p.t] || FAMILIA[p.t] === 'v')) { const c = e.noCanto(p, tem, caixaDe(p)); if (c) { v.x += c.x; v.z += c.z; ang = c.ang; } }
      return [v, ang];
    }
    function posar(p, g) { const [v, a] = pose(p); g.position.copy(v); g.rotation.y = a; }
    function incluir(p, animar) {
      p.x = feitio(p); usar(p, 1); const g = montar(geosDe(p.t, p.m, p.x));
      posar(p, g); g.userData.peca = p;
      p.obj = g; mapa.set(chave(p), p); casa.add(g); versao++;
      g.visible = aparece(p);
      if (animar && !semMovimento) p.nasceu = performance.now();
      revestirVizinhas(p); mudouSombra();
    }
    function excluir(p) { abre.esquecer(p); usar(p, -1); mapa.delete(chave(p)); casa.remove(p.obj); versao++; revestirVizinhas(p); mudouSombra(); }

    // peças que ficariam no ar se "fora" sumisse (parte da fundação e vai subindo)
    function soltasSem(fora) {
      const firmes = new Map(), resto = new Set([...mapa.values()].filter(p => p !== fora));
      for (let mudou = true; mudou;) {
        mudou = false;
        for (const p of resto) if (!faltaApoio(p, c => firmes.get(c))) { firmes.set(chave(p), p); resto.delete(p); mudou = true; }
      }
      return [...resto];
    }

    // ---------- casa guardada no aparelho ----------
    const GUARDA = est.guarda || 'jogo-construcao:casa:1';
    const lista = () => [...mapa.values()].map(p => [p.t, p.i, p.k, p.l, p.r, p.m || 0]);
    // a cor de cada móvel fica numa chave à parte, que a versão antiga do jogo não lê nem apaga: a peça salva continua a mesma
    const nomeTinta = p => chave(p) + ' ' + p.t, tintas = () => { const t = {}; for (const p of mapa.values()) if (p.c) t[nomeTinta(p)] = p.c; return t; };
    function guardar() { if (est.salvar) return est.salvar(lista(), pisosDe(), tintas(), terraTem()); try { localStorage.setItem(GUARDA, JSON.stringify(lista())); const v = pisosDe(); if (Object.keys(v).length) localStorage.setItem(GUARDA + ':pisos', JSON.stringify(v)); else localStorage.removeItem(GUARDA + ':pisos'); if (terras.size) localStorage.setItem(GUARDA + ':terra', JSON.stringify(terraTem())); else localStorage.removeItem(GUARDA + ':terra'); return true; } catch { return false; } } // aba anônima ou sem espaço
    function guardada() {
      try {
        const c = JSON.parse(localStorage.getItem(GUARDA));
        return Array.isArray(c) && c.every(p => Array.isArray(p) && PECAS[p[0]] && (p.length === 5 || p.length === 6) && p.slice(1).every(Number.isInteger) && (p[5] || 0) < Pecas.ACABAMENTOS.length) ? c : null;
      } catch { return null; }
    }
    function serve(p, novo) {
      const q = { t: p.t, i: p.i, k: p.k, l: p.l, r: p.r, m: p.m || 0, ...novo }, c = chave(p); if (chave(q) !== c) return false;
      mapa.delete(c); const ok = !(foraDaArea(q) || faltaApoio(q, tem) || ocupado(q, tem)); mapa.set(c, p); return ok;
    }
    const reveste = t => (Pecas.REVESTIVEIS || []).includes(t);
    function trocarCasa(nova, pisos, cores, terra) {
      trocarTerra(null);
      for (const p of [...mapa.values()]) excluir(p);
      for (const [t, i, k, l, r, m = 0] of nova) { const p = { t, i, k, l, r, m }, c = cores && cores[nomeTinta(p)], rv = pisos && pisos[chave(p)]; if (reveste(t) && Pecas.REVESTIMENTOS[rv - 1]) p.rv = rv; if (c && pintavel(t)) p.c = c; incluir(p); }
      trocarTerra(terra);
    }
    // o revestimento é gravado à parte: versões antigas do jogo recusam peça com campo a mais
    const pisosDe = () => { const r = {}; for (const p of mapa.values()) if (p.rv) r[chave(p)] = p.rv; return r; };
    const pisosGuardados = () => { try { return JSON.parse(localStorage.getItem(GUARDA + ':pisos')) || {}; } catch { return {}; } };
    const terraGuardada = () => { try { const v = JSON.parse(localStorage.getItem(GUARDA + ':terra')); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
    { const g = !est.salvar && guardada(); trocarCasa(g || est.casa || CASA, g ? pisosGuardados() : est.pisos, est.tintas, g ? terraGuardada() : est.terra); }
    const semApoio = soltasSem(null).map(p => p.t);

    // ---------- fantasma ----------
    // luz macia no chão, em volta da peça escolhida: um quadrado só, sem contorno por cima da cor
    const texLuz = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createImageData(128, 128); for (let j = 0; j < 128 * 128; j++) { const a = Math.abs(j % 128 - 63.5) / 64, b = Math.abs((j >> 7) - 63.5) / 64, q = Math.max(0, Math.min(1, (1 - (a ** 4 + b ** 4) ** 0.25) / 0.42)); g.data.set([255, 255, 255, 255 * q * q * (3 - 2 * q)], j * 4); } x.putImageData(g, 0, 0); return new T.CanvasTexture(c); })();
    const luz = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: texLuz, color: '#fff1bd', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); luz.visible = false; luz.renderOrder = 3; cena.add(luz);
    function iluminar(o) {
      luz.visible = !!o; if (!o) return; o.updateWorldMatrix(true, true); const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()); b.getCenter(luz.position); luz.position.y = o.parent.position.y + 0.035; luz.scale.set(s.x + 1.1, 1, s.z + 1.1);
    }
    const matFantasma = new T.MeshLambertMaterial({ transparent: true, opacity: 0.68, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const fantasma = new T.Group(); fantasma.visible = false; cena.add(fantasma);
    const VERDE = new T.Color(est.verde || '#39d66b'), VERM = new T.Color(est.vermelho || '#ff3b3b');
    let acabamento = 0, api_guia, api_planta;
    let cor = 0; const acabDe = t => { const v = (Pecas.VARIANTES || {})[t]; return v ? cor % v.length : Pecas.ESTRUTURA.includes(t) ? acabamento : 0; };
    let escolhida = null, revestindo = null, cavando = null, giro = 0, desvio = 0, prev = null, tirando = false, pintando = false, marcada = null, tipoFantasma = null;
    const naLata = {}, corDe = t => naLata[t] || ''; // última cor usada em cada tipo de móvel que está na mão
    const ponteiro = new T.Vector2(0, 0); let temPonteiro = false;
    const ouvintes = [];
    const estado = () => ({ acabamento, cor, revestindo, escolhida: cavando ? (cavando > 0 ? 'levantarterra' : 'abaixarterra') : revestindo === null ? escolhida : 'revestir' + revestindo, giro, prev, tirando, pintando, marcada, tinta: pintando ? marcada && (marcada.c || '') : revestindo === null && escolhida && pintavel(escolhida) ? corDe(escolhida) : null, telhadoVisivel, podeDesfazer: historico.length > 0, toque, cavando });
    const avisar = extra => ouvintes.forEach(f => f({ ...estado(), ...extra }));

    function vestir(t) {
      const m = acabDe(t);
      if (tipoFantasma === t + m) return; tipoFantasma = t + m; fantasma.clear();
      const g = geosDe(t, m);
      for (const geo of [g.corpo, g.luz, g.vidro]) if (geo) { const m = new T.Mesh(geo, matFantasma); m.renderOrder = 5; fantasma.add(m); }
    }
    function mostrar() {
      fantasma.visible = !!(escolhida && prev);
      malha.visible = !!cavando || (!!escolhida && vaiNoTerreno(escolhida)); // para o resto, o ímã basta
      if (!fantasma.visible) return;
      vestir(escolhida);
      posar(prev, fantasma);
      fantasma.scale.setScalar(prev.ok ? 1 : 1.015);
      const c = prev.ok ? VERDE : VERM; matFantasma.color.copy(c); matFantasma.emissive.copy(c).multiplyScalar(0.35);
    }

    const ray = new T.Raycaster(), planoChao = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const v1 = new T.Vector3();
    const naTela = p => { v1.copy(alvo(p)).project(cam); return [(v1.x + 1) / 2 * innerWidth, (1 - v1.y) / 2 * innerHeight]; };
    const niveis = t => { const b = niveisPlano(t); if (!relevo.size) return b; const m = Math.max(...relevo.values()), v = new Set(b); for (const l of b) for (let n = 1; n <= m; n++) v.add(l + n); return [...v].sort((x, y) => x - y); };
    const niveisPlano = t => BASES.includes(t) || t === 'degrau' ? [0] : t === 'piso' || t === 'alcapao' || t === 'pisotri' || t === 'meiopiso' || ehTelhado(t) ? [1, 2, 3, 4] : FAMILIA[t] === 'k' ? [-1] : SO_AGUA.includes(t) ? [-1] : Pecas.NA_GRAMA.includes(t) ? [-1, 0, 1, 2, 3] : [0, 1, 2, 3];
    function avaliar(p) {
      p.motivo = foraDaArea(p) || ocupado(p, tem) || faltaApoio(p, tem); p.ok = !p.motivo; return p;
    }
    function escondida(p) {
      const a = alvo(p), d = a.distanceTo(cam.position); ray.set(cam.position, a.sub(cam.position).normalize()); ray.far = d - 0.7;
      const h = ray.intersectObjects(casa.children.filter(o => o.visible).map(o => o.children[0]), false).length; ray.far = Infinity; return h > 0;
    }
    // telhado encostado em outro se vira igual a ele: na fileira, o mesmo lado; do outro lado da cumeeira, o oposto. Na ponta, a parede de baixo aceita qualquer giro e a peça ficava torta
    function giroDoVizinho(t, i, k, l) {
      if (FAMILIA[t] !== 't' || igual(t) !== 'telhado') return undefined;
      let melhor, nota = 0;
      for (let r = 0; r < 4; r++) {
        const tem1 = (g, quero) => { const [a, b] = DIR[g]; return juntas(tem, `t,${i + a},${k + b},${l}`).some(q => igual(q.t) === 'telhado' && q.r === quero); };
        const n = (tem1((r + 1) % 4, r) ? 2 : 0) + (tem1((r + 3) % 4, r) ? 2 : 0) + (tem1((r + 2) % 4, (r + 2) % 4) ? 1 : 0);
        if (n > nota) { nota = n; melhor = r; }
      }
      return melhor;
    }
    const ladoCerto = (t, i, k, l) => (Pecas.encosta ? Pecas.encosta.giro({ t, i, k, l }, tem) : undefined) ?? giroDoVizinho(t, i, k, l);
    function procurar(sugerir) {
      if (!escolhida) { prev = null; return; }
      const t = escolhida, px = (ponteiro.x + 1) / 2 * innerWidth, py = (1 - ponteiro.y) / 2 * innerHeight;
      cam.updateMatrixWorld(); casa.updateMatrixWorld(true); // na abertura nada foi desenhado ainda e o raio não acharia a casa
      const grande = ESCALA > 1, dist = cam.position.distanceTo(grande ? controles.target : CENTRO), celPx = S * innerHeight / (2 * dist * Math.tan(cam.fov * Math.PI / 360));
      const borda = ehBorda(t) || ehAnexo(t);
      const livres = [], limite = 1.15 + dist * 0.012;
      let melhor = null, nota = 1e9, perto = null, notaPerto = 1e9;
      const volta = metade(t) === 'borda' ? 1 : 0, fim = volta || FAMILIA[t] === 'p' ? 1 : 0; // a metade de fora de uma borda da beirada é posta pela célula vizinha
      for (const l of niveis(t)) for (let i = AREA.i0 - volta; i <= AREA.i1 + fim; i++) for (let k = AREA.k0 - volta; k <= AREA.k1 + fim; k++) {
        // no terreno grande, o que está longe do ponteiro nem entra na conta
        if (grande && !sugerir) { const [x, y] = naTela({ t: 'piso', i, k, l, r: 0 }); if (Math.hypot(x - px, y - py) / celPx > limite + 3) continue; }
        const certo = ladoCerto(t, i, k, l); // peça que tem um lado certo já vem virada; o botão Girar conta a partir dele
        for (const r of borda ? [0, 1, 2, 3] : [certo === undefined ? giro : (certo + desvio) % 4]) {
          const p = { t, i, k, l, r, m: acabDe(t), c: corDe(t) };
          if (volta && foraDaArea(p)) continue; const falta = faltaApoio(p, tem); if (falta) continue; // sem apoio nem disputa o ímã
          const [x, y] = naTela(p);
          let n = Math.hypot(x - px, y - py) / celPx + alvo(p).distanceTo(cam.position) * 0.012;
          if (borda && r !== giro) n += 0.45 + ((r - giro + 4) % 4) * 0.01;
          if (tem(chave(p)) || ocupado(p, tem)) { if (n < notaPerto) { notaPerto = n; perto = p; } } else { if (guiando && guiando(p)) n -= 0.5; livres.push([n, p]); }
        }
      }
      // entre as vagas livres mais próximas, fica com a primeira que não esteja escondida atrás da casa
      livres.sort((a, b) => a[0] - b[0]);
      if (livres.length) { [nota, melhor] = livres.slice(0, 8).find(([n, p]) => n < limite + (sugerir ? 3 : 0) && !escondida(p)) || (sugerir && livres.find(([, p]) => !escondida(p))) || livres[0]; if (sugerir) nota = 0; }
      // vaga livre ganha da ocupada, a não ser que o ponteiro esteja bem em cima da ocupada
      if (melhor && nota < limite && !(perto && notaPerto < nota - 0.75)) prev = avaliar(melhor);
      else if (perto && notaPerto < limite) prev = avaliar(perto);
      else {
        ray.setFromCamera(ponteiro, cam);
        if (!ray.ray.intersectPlane(planoChao, v1)) { mostrar(); return; }
        const lim = (n, a, b) => Math.max(a, Math.min(b, n));
        const p = { t, i: lim(Math.floor(v1.x / S), AREA.i0, AREA.i1), k: lim(Math.floor(v1.z / S), AREA.k0, AREA.k1), l: niveis(t)[0], r: giro, m: acabDe(t), c: corDe(t) };
        prev = avaliar(p);
      }
    }

    // muda só a cor, o estilo ou o material da peça na mão: lugar e giro ficam, porque podem ter vindo de uma dica. Só o material procura outra vaga, e só se deixou de caber nesta
    function noLugar(podeSair) {
      if (!prev || prev.t !== escolhida) return procurar(!temPonteiro || toque);
      const cabia = prev.ok; prev = avaliar({ ...prev, m: acabDe(escolhida), c: corDe(escolhida) }); if (podeSair && cabia && !prev.ok) procurar(!temPonteiro || toque);
    }

    // no toque não há ponteiro parado em cima do lugar: a peça gira onde está, pulando os giros que não cabem
    function giraNoLugar() {
      const op = [1, 2, 3].map(n => avaliar({ ...prev, r: (prev.r + n) % 4 })); prev = op.find(p => p.ok) || op[0]; if (ladoCerto(prev.t, prev.i, prev.k, prev.l) === undefined) giro = prev.r;
    }

    // ---------- projeto da fase: planta no chão, guia e retrato ----------
    let guiando = null;
    const guia = new T.Group(); cena.add(guia);
    const matGuia = new T.MeshLambertMaterial({ color: '#8fd4ff', emissive: '#3b78c9', transparent: true, opacity: 0.34, depthWrite: false });
    api_guia = (faltam, erradas, confere) => {
      guia.clear(); guiando = confere || null;
      for (const [ps, mt, e] of [[faltam || [], matGuia, 1], [erradas || [], matMarca, 1.01]]) for (const p of ps) {
        const q = geosDe(p.t, p.m, p.x), g = new T.Group(); for (const geo of [q.corpo, q.luz, q.vidro]) if (geo) g.add(new T.Mesh(geo, mt));
        posar(p, g); g.scale.setScalar(e); g.renderOrder = 4; guia.add(g);
      }
    };
    api_planta = casas => { // contorno da casa riscado no terreno
      const tem2 = new Set(casas.map(c => c.join())), gs = [];
      for (const [i, k] of casas) DIR.forEach(([a, b]) => { if (tem2.has([i + a, k + b].join())) return; const g = new T.PlaneGeometry(a ? 0.13 : S + 0.13, a ? S + 0.13 : 0.13); g.rotateX(-Math.PI / 2); g.translate((i + 0.5 + a / 2) * S, 0.035 + nivelDo(i, k) * H, (k + 0.5 + b / 2) * S); gs.push(g); });
      const risco = new T.Mesh(T.mergeGeometries(gs), new T.MeshBasicMaterial({ color: '#fff0dc', transparent: true, opacity: 0.85, depthWrite: false })); cena.add(risco); api._.ajudas.push(risco);
    };

    const matMarca = new T.MeshBasicMaterial({ color: VERM, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const marca = new T.Group(); cena.add(marca);
    function marcar(p) {
      marcada = p; marca.clear(); iluminar(p && pintando ? p.obj.children[0] : null); if (!p || pintando) return; // pintando, a luz fica no chão e a cor da peça aparece inteira
      const g = geosDe(p.t, p.m, p.x); for (const geo of [g.corpo, g.luz, g.vidro]) if (geo) marca.add(new T.Mesh(geo, matMarca));
      marca.position.copy(p.obj.position); marca.rotation.copy(p.obj.rotation);
    }
    let ultimoToque = null; // o ponto da peça onde o último toque bateu
    function pecaNoPonteiro() {
      ray.setFromCamera(ponteiro, cam);
      const alvos = casa.children.filter(o => o.visible).flatMap(o => o.children.filter(q => q.isMesh));
      const h = ray.intersectObjects(alvos, false)[0]; ultimoToque = h ? h.point.clone() : null;
      const p = h && h.object.parent.userData.peca; return p && p.t !== 'terra' ? p : null;
    }
    function repintar(p, c) { p.c = c; revestir(p); versao++; mudouSombra(); }

    // ---------- revestimentos ----------
    let pincelada = null; // o que mudou desde que o dedo encostou: um arrasto inteiro se desfaz de uma vez
    function vestirPiso(p, n) {
      if (!reveste(p.t) || (n && !Pecas.REVESTIMENTOS[n - 1]) || (p.rv || 0) === n) return false; if (n) p.rv = n; else delete p.rv; revestir(p); versao++; return true;
    }
    function pisoNoPonteiro() { // móvel, tapete e parede de meio contam como o chão embaixo deles; parede e telhado tapam
      ray.setFromCamera(ponteiro, cam); const h = ray.intersectObjects(casa.children.filter(o => o.visible).flatMap(o => o.children.filter(q => q.isMesh)), false)[0]; if (!h) return null;
      const p = h.object.parent.userData.peca; if (p.t === 'terra') return null; if (reveste(p.t)) return p; if (!['m', 'g', 'n', 'd', 'p'].includes(FAMILIA[p.t] || 'm') || ehBorda(p.t)) return null;
      const c = `c,${Math.floor(h.point.x / S)},${Math.floor(h.point.z / S)},${p.l}`, q = tem(c); if (q) return reveste(q.t) ? q : null;
      return [tem(c + ',a'), tem(c + ',b')].find(x => x && (((x.r % 2 ? h.point.x : h.point.z) / S % 1 + 1) % 1 > 0.5) === x.r < 2) || null;
    }
    function pintar() {
      const p = pisoNoPonteiro(); if (!p) return false; const c = chave(p), antes = p.rv || 0; if (!vestirPiso(p, revestindo)) return true;
      if (!pincelada.some(x => x[0] === c)) pincelada.push([c, antes]); Som.efeito('encaixar', { material: Som.material(p.t, p.m) }); mudouSombra(); return true;
    }
    function largar() { if (pincelada && pincelada.length) { historico.push({ revestiu: pincelada }); guardar(); avisar(); } pincelada = null; }
    function modoRevestir(n) { largar(); tirando = pintando = false; escolhida = null; prev = null; marcar(null); mostrar(); revestindo = revestindo === n ? null : n; dedoGira(); Som.efeito('toque'); avisar(); }
    function sairRevestir() { largar(); if (cavando !== null) { fecharPassada(); cavando = null; dedoGira(); } if (revestindo !== null) { revestindo = null; dedoGira(); } }
    // com um piso na mão, um dedo ou o botão esquerdo pintam; dois dedos ou o botão direito giram a câmera
    function dedoGira() { const v = revestindo !== null || cavando !== null; controles.touches.ONE = v ? null : T.TOUCH.ROTATE; controles.mouseButtons.LEFT = v ? null : T.MOUSE.ROTATE; controles.mouseButtons.RIGHT = v ? T.MOUSE.ROTATE : T.MOUSE.PAN; }

    // ---------- terra da colina ----------
    let passada = null, avisou = ''; // cavando: 1 levanta, -1 abaixa. passada: { quadrado: altura de antes }; cada quadrado muda uma vez por arrasto
    function cavar() {
      ray.setFromCamera(ponteiro, cam); const h = ray.intersectObjects(casa.children.filter(o => o.visible).flatMap(o => o.children.filter(q => q.isMesh)), false)[0], p = h && h.object.parent.userData.peca; let i, k;
      if (p && p.t === 'terra') ({ i, k } = p); else { if (h) { i = Math.floor(h.point.x / S); k = Math.floor(h.point.z / S); } else { if (!ray.ray.intersectPlane(planoChao, v1)) return; i = Math.floor(v1.x / S); k = Math.floor(v1.z / S); } }
      return cavarEm(i, k);
    }
    function cavarEm(i, k) {
      const c = `${i},${k}`; if (passada.has(c)) return; const n = terraDe(i, k), motivo = semTerra(i, k); passada.set(c, n);
      if (motivo) { if (!avisou) avisar({ erro: avisou = motivo }); return; } if (aterrar(i, k, Math.max(0, Math.min(MAXTERRA, n + cavando)))) Som.efeito('encaixar', { material: 'terra' });
    }
    function fecharPassada(desiste) {
      if (!passada) return; const mudou = [...passada].filter(([c, n]) => terraDe(...c.split(',').map(Number)) !== n); passada = null; avisou = ''; if (!mudou.length) return;
      if (desiste) { for (const [c, n] of mudou) aterrar(...c.split(',').map(Number), n); return; } historico.push({ aterrou: mudou }); guardar(); avisar();
    }
    function modoTerra(n) { const v = cavando === n ? null : n; sairRevestir(); fecharPassada(); tirando = pintando = false; escolhida = null; prev = null; marcar(null); cavando = v; mostrar(); dedoGira(); Som.efeito('toque'); avisar(); }
    function cobrirCasa() {
      if (!Pecas.encosta) return 0; const quer = Pecas.encosta.cobrir([...mapa.values()], (i, k) => !semTerra(i, k)), mudou = [];
      for (const [i, k, n] of quer) { const antes = terraDe(i, k); if (antes < n && aterrar(i, k, n)) mudou.push([`${i},${k}`, antes]); } // o que a pessoa já levantou mais alto fica
      if (!mudou.length) { naoDeu(); avisar({ erro: quer.length ? 'A casa já está coberta.' : 'Coloque antes o teto de grama. A terra encosta nele.' }); return 0; }
      historico.push({ aterrou: mudou }); Som.efeito('encaixar', { material: 'terra' }); guardar(); avisar(); return mudou.length;
    }

    const pousou = p => { Som.efeito('encaixar', { material: Som.material(p.t, p.m) }); if (Math.random() < 0.22) Som.voz(['orgulho', 'animado', 'esforco'][Math.floor(Math.random() * 3)]); };
    const naoDeu = () => { Som.efeito('naocabe'); if (Math.random() < 0.4) Som.voz('irritado'); };
    const api = {
      est, PECAS, CATEGORIAS, toque, estado,
      ouvir(f) { ouvintes.push(f); f(estado()); },
      escolher(t) {
        if (/^(levantar|abaixar)terra$/.test(t)) return modoTerra(t[0] === 'l' ? 1 : -1); const rv = /^revestir(\d+)$/.exec(t); if (rv) return modoRevestir(+rv[1]); sairRevestir();
        tirando = pintando = false; marcar(null); desvio = 0; escolhida = escolhida === t ? null : t; Som.efeito(escolhida ? 'pegar' : 'toque');
        const sugerir = !temPonteiro || toque;
        if (sugerir) { ponteiro.copy(centroLivre()); if (niveis(t)[0] < 0 || BASES.includes(t) || t === 'degrau') ponteiro.y -= 0.24; }
        procurar(sugerir); mostrar(); avisar();
      },
      revestir(c, n) { const p = tem(typeof c === 'string' ? c : chave(c)); if (!p || !vestirPiso(p, n)) return false; guardar(); mudouSombra(); avisar(); return true; }, // para a filmagem e as fases
      pisos: pisosDe,
      cancelar() { sairRevestir(); escolhida = null; prev = null; tirando = pintando = false; marcar(null); mostrar(); avisar(); },
      apontar(p) { if (escolhida !== p.t) return; giro = p.r; prev = avaliar({ ...p }); mostrar(); avisar(); return prev.motivo; },
      girar() { if (!escolhida) return; giro = (giro + 1) % 4; desvio = (desvio + 1) % 4; Som.efeito('girar'); if (toque && prev) giraNoLugar(); else procurar(!temPonteiro); mostrar(); avisar(); },
      colocar() {
        desvio = 0;
        if (tirando) return api.tirarMarcada();
        if (!escolhida || !prev || !prev.ok) { naoDeu(); return avisar({ tremer: true }); }
        const p = { t: prev.t, i: prev.i, k: prev.k, l: prev.l, r: prev.r, m: prev.m, c: pintavel(prev.t) ? corDe(prev.t) : '' }, antiga = tem(chave(p));
        if (antiga) { if (antiga.t === p.t) p.r = antiga.r; excluir(antiga); }
        const voo = semMovimento ? null : api.mestre.soltar();
        incluir(p, true); if (voo) p.voo = voo; else pousou(p); historico.push({ pos: p, antiga }); api.cao.colocou(alvo(p)); if (p.t === 'casinhacao') api.cao.casinha(p.obj); const salvou = guardar();
        procurar(!temPonteiro); mostrar(); avisar(salvou ? {} : { erro: 'Peça colocada, mas este navegador não deixou salvar.' });
      },
      // pintar: 'parte' é 0 (cor principal) ou 1 (segunda); id vazio volta à cor original. Vale para o móvel marcado ou para o que está na mão
      modoPintar() { const v = !pintando; sairRevestir(); escolhida = null; prev = null; tirando = false; marcar(null); pintando = v; mostrar(); avisar(); },
      pintavel, tintas,
      folga(baixo = 0, lado = 0) { folgaAlvo = [baixo, lado]; if (semMovimento) { folga = [...folgaAlvo]; enquadrar(); } }, // painel aberto embaixo ou na direita: a vista se afasta dele, sem mudar a distância da câmera
      pintarPeca(p) { if (!pintando) api.modoPintar(); marcar(p); Som.efeito('pegar'); avisar(); },
      tingir(parte, id) {
        const p = pintando ? marcada : null, t = p ? p.t : escolhida; if (!t || !pintavel(t)) return;
        const { separa, junta } = Pecas.Tintas, antes = p ? p.c || '' : corDe(t), partes = separa(antes); partes[parte] = id; for (let j = 0; j < partes.length; j++) partes[j] = partes[j] || ''; const c = junta(partes); if (c === antes) return;
        Som.efeito('toque'); if (!p) { naLata[t] = c; noLugar(); mostrar(); return avisar(); }
        repintar(p, c); historico.push({ pintou: nomeTinta(p), onde: chave(p), antes }); avisar(guardar() ? {} : { erro: 'Pintado, mas este navegador não deixou salvar.' });
      },
      modoTirar() { const v = !tirando; sairRevestir(); escolhida = null; prev = null; pintando = false; tirando = v; marcar(null); mostrar(); avisar(); },
      tirarMarcada() {
        if (!marcada) { naoDeu(); return avisar({ tremer: true }); }
        const soltas = soltasSem(marcada);
        if (soltas.length) naoDeu();
        if (soltas.length) return avisar({ tremer: true, erro: `Tem peça apoiada aqui (${PECAS[soltas[0].t].toLowerCase()}). Tire essa primeiro.` });
        const p = marcada; Som.efeito('tirar', { material: Som.material(p.t, p.m) }); api.cao.tirou(alvo(p)); api.mestre.tirou(alvo(p)); excluir(p); if (!semMovimento) { p.obj.visible = true; casa.add(p.obj); saindo.push([p.obj, performance.now()]); } historico.push({ tirou: p }); guardar(); marcar(null); avisar();
      },
      desfazer() {
        const h = historico.pop(); if (!h) return; Som.efeito('desfazer');
        if (h.pintou) { const p = tem(h.onde); if (p && nomeTinta(p) === h.pintou) { repintar(p, h.antes); } } else if (h.trocou) trocarCasa(h.trocou, h.pisos, h.tintas, h.terra); else if (h.aterrou) for (const [c, n] of h.aterrou) aterrar(...c.split(',').map(Number), n); else if (h.revestiu) { for (const [c, n] of h.revestiu) if (tem(c)) vestirPiso(tem(c), n); mudouSombra(); } else { const some = p => { const q = p && tem(chave(p)); if (q) excluir(q); }; /* trocar em lote, apagar e recomeçar refazem todas as peças: a que vale é a que está na vaga agora, não a que o histórico guardou */ if (h.pos) { some(h.pos); if (h.antiga) { some(h.antiga); incluir(h.antiga, true); } } else { some(h.tirou); incluir(h.tirou, true); } }
        guardar();
        marcar(null); procurar(!temPonteiro); mostrar(); avisar();
      },
      abre, soltar, assentar,
      modoTerra, cobrir: cobrirCasa, terra: terraDe, terras: terraTem, guia: (...a) => api_guia(...a), planta: c => api_planta(c), versao: () => versao, chave, mapa,
      passa: (i, k, l, r) => fechado(tem, i, k, l, r) !== 3, // dá para atravessar essa borda? meia aberta conta
      motivo: p => foraDaArea(p) || faltaApoio(p, tem) || ocupado(p, tem),
      apoiada: (p, com) => !faltaApoio(p, com), // com(vaga) = a peça que já está lá
      nivel: nivelDo, area: { ...AREA }, centro: CENTRO.clone(),
      variar(n) { cor = n; Som.efeito('toque'); if (escolhida) noLugar(); mostrar(); avisar(); },
      acabar(m) { acabamento = m; Som.efeito('toque'); if (escolhida) noLugar(true); mostrar(); avisar(); },
      salvar: guardar,
      // apagar um grupo leva junto o que ficaria sem apoio; o que já estava solto não entra na conta
      caemCom(sai) {
        const jaSoltas = new Set(soltasSem(null)), resto = new Set([...mapa.values()].filter(p => !sai.includes(p) && !jaSoltas.has(p))), firmes = new Map();
        for (let mudou = true; mudou;) { mudou = false; for (const p of resto) if (!faltaApoio(p, c => firmes.get(c))) { firmes.set(chave(p), p); resto.delete(p); mudou = true; } }
        return [...resto];
      },
      apagar(ps) {
        if (!ps.length) return; historico.push({ trocou: lista(), pisos: pisosDe(), tintas: tintas(), terra: terraTem() }); Som.efeito('tirar', { material: Som.material(ps[0].t, ps[0].m) });
        for (const p of ps) if (mapa.get(chave(p)) === p) excluir(p);
        guardar(); api.cancelar();
      },
      recado: t => avisar({ recado: t }),
      // peças do mesmo menu que entram na mesma vaga desta, com pelo menos um lugar onde servem
      trocasDe(ps) {
        const t = ps[0].t, cat = Pecas.CATEGORIAS.find(c => c.pecas.includes(t)); if (!cat) return [];
        return cat.pecas.filter(n => n !== t && ps.some(p => serve(p, { t: n })));
      },
      // troca no lugar, sem desmontar; o que não servir fica como estava, e nada pode ficar no ar
      trocarTodas(ps, novo) {
        const antes = lista(), pisos = pisosDe(), cores = tintas(), terra = terraTem(), soltas = soltasSem(null).length; let n = 0;
        for (const p of ps) { if (!serve(p, novo)) continue; excluir(p); const q = { t: p.t, i: p.i, k: p.k, l: p.l, r: p.r, m: p.m || 0, ...novo }; if (p.c && q.t === p.t) q.c = p.c; if (p.rv && reveste(q.t)) q.rv = p.rv; incluir(q); n++; }
        if (n && soltasSem(null).length > soltas) { trocarCasa(antes, pisos, cores, terra); n = 0; }
        if (n) { historico.push({ trocou: antes, pisos, tintas: cores, terra }); Som.efeito('encaixar', { material: Som.material(novo.t || ps[0].t, novo.m ?? ps[0].m) }); guardar(); } else naoDeu();
        api.cancelar(); return n;
      },
      carregar(ps, pisos, cores, terra) { trocarCasa(ps, pisos, cores, terra); historico.length = 0; api.cancelar(); }, // troca a construção inteira sem gravar; desfazer não atravessa de uma para a outra
      recomecar(vazio) {
        historico.push({ trocou: lista(), pisos: pisosDe(), tintas: tintas(), terra: terraTem() }); trocarCasa(vazio ? [] : CASA); guardar();
        api.cancelar();
      },
      cobre: ehTelhado,
      telhado() {
        telhadoVisivel = !telhadoVisivel; Som.efeito(telhadoVisivel ? 'fechar' : 'abrir');
        for (const p of mapa.values()) p.obj.visible = aparece(p);
        mudouSombra(); avisar({ recado: telhadoVisivel ? 'Telhado de volta.' : 'Telhado escondido. Toque de novo para pôr de volta.' });
      },
      // usado só para conferir o desempenho e as regras durante os testes
      medir() { return { chamadas: rend.info.render.calls, triangulos: rend.info.render.triangles, pecas: mapa.size, semApoio, pr: rend.getPixelRatio() }; },
      // ajudas = o que é só de construir e some no passeio e na capa: pontinhos, fantasma, guia e marca
      _: { cam, rend, cena, casa, mapa, terras, incluir, aterrar, cavar: (i, k) => cavarEm(i, k), abrePassada: () => { passada = new Map(); }, fecharPassada, usos, cache, naTela, ajudas: [malha, fantasma, guia, marca, luz], get controles() { return controles; }, desenhar: () => rend.render(cena, cam) },
    };

    // ---------- miniaturas ----------
    let refazFotos;
    (function () {
      // o aparelho pode tomar a placa no meio do desenho e só avisar depois: a leitura volta vazia. Foto vazia não é guardada: fica na fila e é refeita nos quadros seguintes
      const fila = new Map(), gl = rend.getContext(), VAZIA = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#'; let tentou = 0;
      const leu = (rt, w, h, b) => { b.fill(0); rend.readRenderTargetPixels(rt, 0, 0, w, h, b); return !gl.isContextLost() && b.some(v => v); };
      const espera = (chave, foto) => { fila.set(chave, foto); tentou = 0; };
      refazFotos = () => { // uma por quadro; se a placa segue sem desenhar, para e espera ela voltar
        if (!fila.size || tentou > 60 || gl.isContextLost()) return;
        const [chave, foto] = fila.entries().next().value; if (foto()) { fila.delete(chave); tentou = 0; } else tentou++;
      };
      tela.addEventListener('webglcontextrestored', () => { tentou = 0; });
      const lado = 176, c2 = new T.PerspectiveCamera(24, 1, 0.1, 50), mini = new T.Scene();
      est.luzMini ? est.luzMini(mini) : (mini.add(new T.HemisphereLight('#fff', '#b9b4c8', 2)), (() => { const d = new T.DirectionalLight('#fff', 2.4); d.position.set(3, 5, 4); mini.add(d); })());
      rend.setClearColor(0, 0); const prontas = {};
      const alfa = document.createElement('canvas'); alfa.width = alfa.height = lado; const x = alfa.getContext('2d', { willReadFrequently: true });
      const alvoRT = new T.WebGLRenderTarget(lado, lado, { samples: 4, colorSpace: T.SRGBColorSpace }), buf = new Uint8Array(lado * lado * 4);
      api.miniatura = (t, qual, c = '') => { // desenhada só quando a roda pede, para o jogo abrir rápido
        const m = qual ?? acabDe(t), chave = t + m + c, foto = prontas[chave] || fotografa(t, m, c); if (foto) return prontas[chave] = foto;
        espera(chave, () => { const nova = fotografa(t, m, c); if (!nova) return false; prontas[chave] = nova; for (const i of document.images) if (i.src === VAZIA + chave) i.src = nova; return true; });
        return VAZIA + chave;
      };
      function fotografa(t, m, c) {
        const sombra = rend.shadowMap.needsUpdate; rend.shadowMap.needsUpdate = false;
        const g = montar(geosDe(t, m, c && '~' + c)); g.children.filter(o => o.isSprite).forEach(o => g.remove(o)); g.traverse(o => { o.receiveShadow = false; }); mini.add(g);
        const e = new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere());
        c2.position.copy(e.center).add(new T.Vector3(0.75, 0.6, 1).normalize().multiplyScalar(e.radius / Math.sin(12 * Math.PI / 180) * 0.93)); c2.lookAt(e.center);
        rend.setRenderTarget(alvoRT); rend.clear(); rend.render(mini, c2);
        const boa = leu(alvoRT, lado, lado, buf); mini.remove(g); rend.setRenderTarget(null); rend.shadowMap.needsUpdate = sombra; if (!boa) return '';
        const im = x.createImageData(lado, lado);
        for (let y = 0; y < lado; y++) im.data.set(buf.subarray((lado - 1 - y) * lado * 4, (lado - y) * lado * 4), y * lado * 4);
        x.putImageData(im, 0, 0); return alfa.toDataURL();
      }
      // desenho do projeto pronto, para girar na tela do projeto
      const LW = 560, LH = 420, c3 = new T.PerspectiveCamera(26, LW / LH, 1, 200); let rt3, buf3, grupo3 = {};
      api.retrato = (tela2, ...o) => { fila.delete(tela2); if (!retrata(tela2, ...o)) espera(tela2, () => retrata(tela2, ...o)); };
      function retrata(tela2, pecas, giroR, dentro, chaveR) {
        rt3 = rt3 || new T.WebGLRenderTarget(LW, LH, { samples: 4, colorSpace: T.SRGBColorSpace }); buf3 = buf3 || new Uint8Array(LW * LH * 4);
        const g = grupo3[chaveR + dentro] || (grupo3[chaveR + dentro] = (() => { const h = new T.Group(); for (const p of pecas) { if (dentro && ehTelhado(p.t)) continue; const q = montar(geosDe(p.t, p.m, p.rv ? feitio(p) : p.t === 'ponte' ? cordas(p, c => pecas.find(q => chave(q) === c)) : p.x)); q.children.filter(o => o.isSprite).forEach(o => q.remove(o)); q.traverse(o => { o.receiveShadow = false; }); q.position.copy(lugar(p)); q.rotation.y = p.r * Math.PI / 2; h.add(q); } return h; })());
        const e = new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere()), alto = dentro ? 0.95 : 0.5, sombra = rend.shadowMap.needsUpdate; rend.shadowMap.needsUpdate = false;
        c3.position.set(Math.sin(giroR) * Math.cos(alto), Math.sin(alto), Math.cos(giroR) * Math.cos(alto)).multiplyScalar(e.radius / Math.sin(13 * Math.PI / 180) * 0.92).add(e.center); c3.lookAt(e.center);
        mini.add(g); rend.setRenderTarget(rt3); rend.clear(); rend.render(mini, c3); const boa = leu(rt3, LW, LH, buf3); rend.setRenderTarget(null); mini.remove(g); rend.shadowMap.needsUpdate = sombra; if (!boa) return false;
        if (tela2.width !== LW) { tela2.width = LW; tela2.height = LH; }
        const x2 = tela2.getContext('2d', { willReadFrequently: true }), im = x2.createImageData(LW, LH); for (let y = 0; y < LH; y++) im.data.set(buf3.subarray((LH - 1 - y) * LW * 4, (LH - y) * LW * 4), y * LW * 4); x2.putImageData(im, 0, 0); return true;
      }
    })();

    // ---------- câmera ----------
    const controles = new T.OrbitControls(cam, tela);
    controles.enableDamping = true; controles.dampingFactor = 0.08; controles.maxPolarAngle = 1.42; controles.minPolarAngle = 0.25; controles.screenSpacePanning = false; controles.enablePan = toque || ESCALA > 1;
    controles.target.copy(CENTRO);
    let margens = { cima: 0, baixo: 0, esq: 0, dir: 0 };
    let ultimaDist = 0, folga = [0, 0], folgaAlvo = [0, 0];
    const enquadrar = () => cam.setViewOffset(innerWidth, innerHeight, (Math.max(margens.dir, folga[1]) - margens.esq) / 2, (Math.max(margens.baixo, folga[0]) - margens.cima) / 2, innerWidth, innerHeight);
    function medidas() {
      if (api.aoMedir) api.aoMedir(true); // o passeio devolve a câmera do jogo antes da conta e a retoma depois
      const w = innerWidth, h = innerHeight; margens = { cima: 0, baixo: 0, esq: 0, dir: 0, ...(est.margens ? est.margens(w, h) : {}) };
      rend.setPixelRatio(Math.min(devicePixelRatio, window.Cenario ? Cenario.nitidez() : 2)); rend.setSize(w, h);
      cam.aspect = w / h;
      enquadrar();
      const tan = Math.tan(cam.fov * Math.PI / 360), lh = (h - margens.cima - margens.baixo) / h, lw = (w - margens.esq - margens.dir) / w;
      const d = Math.max(4.3 / (tan * lh), 5.9 / (tan * cam.aspect * lw));
      const dir = cam.position.lengthSq() ? cam.position.clone().sub(controles.target) : new T.Vector3(...est.olhar);
      const prop = ultimaDist ? dir.length() / ultimaDist : ESCALA > 1 ? 1.55 : 1; ultimaDist = d;
      cam.position.copy(controles.target).add(dir.normalize().multiplyScalar(d * prop));
      controles.minDistance = d * 0.4; controles.maxDistance = d * 1.6 * ESCALA; controles.update();
      mudouSombra(); if (api.aoMedir) api.aoMedir(false);
    }
    function centroLivre() {
      const w = innerWidth, h = innerHeight;
      return new T.Vector2((margens.esq + (w - margens.dir)) / w - 1, 1 - (margens.cima + (h - margens.baixo) * 1.0) / h);
    }
    addEventListener('resize', medidas); medidas();

    // ---------- entrada ----------
    let apertou = null, pendente = false, ultimoLugar = null; // o toque anterior com peça na mão, para o toque duplo
    const ler = e => { ponteiro.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); temPonteiro = true; };
    // dois dedos: a pinça e o arrasto são do OrbitControls; o giro por torção é feito aqui
    const dedos = new Map(), CIMA = new T.Vector3(0, 1, 0);
    let torcao = null;
    const angulo = () => { const [a, b] = [...dedos.values()]; return Math.atan2(b.y - a.y, b.x - a.x); };
    const soltarDedo = e => { dedos.delete(e.pointerId); torcao = null; };
    tela.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); torcao = dedos.size === 2 ? angulo() : null;
    }, true);
    tela.addEventListener('pointermove', e => {
      if (!dedos.has(e.pointerId)) return;
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (torcao !== null) {
        const a = angulo(), d = Math.atan2(Math.sin(a - torcao), Math.cos(a - torcao)); torcao = a;
        cam.position.sub(controles.target).applyAxisAngle(CIMA, d).add(controles.target);
      }
    });
    addEventListener('pointerup', soltarDedo); addEventListener('pointercancel', soltarDedo);
    // Toque ou arrasto? Quem decide é o tamanho do movimento: até FOLGA o dedo só tremeu, a vista fica parada e o toque vale. Passou disso é arrasto até soltar, mesmo que o dedo volte.
    const FOLGA = 12;
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch' || revestindo !== null || cavando !== null || !apertou || apertou === 'gesto' || apertou.longe || e.pointerId !== apertou.id) return;
      if (Math.hypot(e.clientX - apertou.x, e.clientY - apertou.y) <= FOLGA) return e.stopImmediatePropagation();
      apertou.longe = true; if (controles._rotateStart) controles._rotateStart.set(e.pageX, e.pageY); // começa a girar daqui, sem pular a folga
    }, true);
    // um dedo sempre gira a vista, com peça na mão ou não; pintando piso ele pinta, e são os dois dedos que giram
    ouvintes.push(e => { const ocupada = e.revestindo !== null || !!e.cavando; controles.touches.ONE = ocupada ? null : T.TOUCH.ROTATE; controles.touches.TWO = ocupada ? T.TOUCH.DOLLY_ROTATE : T.TOUCH.DOLLY_PAN; });
    controles.addEventListener('change', () => { // não deixa a câmera sair do terreno
      const t = controles.target, x = Math.max(AREA.i0 * S + 1, Math.min(AREA.i1 * S + 1, t.x)), z = Math.max(AREA.k0 * S + 1, Math.min(AREA.k1 * S + 1, t.z));
      if (x !== t.x || z !== t.z) { cam.position.x += x - t.x; cam.position.z += z - t.z; t.x = x; t.z = z; }
    });
    // altura da câmera: 0 = rente ao chão, 1 = vista de cima
    const PMIN = controles.minPolarAngle, PMAX = controles.maxPolarAngle;
    api.altura = v => {
      if (v !== undefined) {
        const s = new T.Spherical().setFromVector3(cam.position.clone().sub(controles.target)); s.phi = PMAX - Math.max(0, Math.min(1, v)) * (PMAX - PMIN);
        cam.position.setFromSpherical(s).add(controles.target);
      }
      return (PMAX - controles.getPolarAngle()) / (PMAX - PMIN);
    };
    tela.addEventListener('pointerdown', e => { apertou = apertou || !e.isPrimary ? 'gesto' : { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    tela.addEventListener('pointerdown', e => {
      if (cavando === null) return; if (!e.isPrimary || dedos.size > 1) return fecharPassada(true); if (e.button) return; ler(e); passada = new Map(); cavar(); // o segundo dedo é gesto de câmera: a passada volta atrás
    });
    tela.addEventListener('pointermove', e => { if (passada && e.isPrimary) { ler(e); cavar(); } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.isPrimary) fecharPassada(n === 'pointercancel'); });
    tela.addEventListener('pointerdown', e => {
      if (revestindo === null) return;
      if (!e.isPrimary || dedos.size > 1) { if (pincelada) { for (const [c, n] of pincelada) if (tem(c)) vestirPiso(tem(c), n); mudouSombra(); pincelada = null; } return; } // o segundo dedo mostra que era gesto de câmera
      if (e.button) return; ler(e); pincelada = []; if (!pintar()) avisar({ erro: 'Toque num piso ou numa base. Se o telhado tapar, use Ver por dentro.' });
    });
    tela.addEventListener('pointermove', e => { if (pincelada && e.isPrimary) { ler(e); pintar(); } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.isPrimary) largar(); });
    addEventListener('pointercancel', () => { apertou = null; });
    tela.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      ler(e); pendente = true;
    });
    addEventListener('pointerup', e => {
      const a = apertou; if (e.isPrimary) apertou = null;
      if (!a || a === 'gesto' || e.target !== tela || e.button > 0 || a.longe || Math.hypot(e.clientX - a.x, e.clientY - a.y) > (e.pointerType === 'touch' ? FOLGA : 8)) return;
      if (revestindo !== null || cavando !== null) return; ler(e); const mouse = e.pointerType === 'mouse';
      if (pintando) { const p = pecaNoPonteiro(); if (p && pintavel(p.t)) api.pintarPeca(p); else avisar({ recado: p ? `${PECAS[p.t]} não se pinta aqui. Toque num móvel.` : 'Toque no móvel que você quer pintar.' }); }
      else if (tirando) {
        const p = pecaNoPonteiro(); marcar(p); avisar();
        if (mouse && p) api.tirarMarcada();
      } else if (escolhida) {
        // dois toques rápidos no mesmo lugar confirmam: o primeiro escolhe, o segundo coloca
        const antes = ultimoLugar, agora = performance.now();
        ultimoLugar = mouse ? null : { t: agora, x: e.clientX, y: e.clientY, peca: escolhida };
        if (antes && !mouse && prev?.ok && antes.peca === escolhida && agora - antes.t < 450 && Math.hypot(e.clientX - antes.x, e.clientY - antes.y) < 40) { ultimoLugar = null; api.colocar(); }
        else { procurar(); mostrar(); avisar(); if (mouse) api.colocar(); }
      } else { ray.setFromCamera(ponteiro, cam); if (ray.intersectObject(cao.grupo, true).length) { cao.carinho(); Som.voz('carinho'); } else if (ray.intersectObject(mestre.grupo, true).length) mestre.acenar(); else { const p = pecaNoPonteiro(); if (abre.pode(p)) abre.alternar(p); else chamar(p); } } // com peça na mão ou tirando, o toque é da obra
    });
    // mão vazia: o toque chama o carpinteiro para aquele lugar, por fora ou por dentro da casa
    function chamar(p) {
      const telha = p && telhadoVisivel && ehTelhado(p.t); // tocou no telhado: é o lugar atrás dele, por fora
      if (p && !telha && jeitoDe(p)) return usarMovel(p, jeitoDe(p));
      if (p && sobe(p) | p.t === 'cantoescada') return escalar(p); // tocou na escada: vai para a outra ponta
      const alvo = p && ultimoToque && !telha ? ultimoToque : ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -nivelBase * H), new T.Vector3()); if (!alvo) return;
      const r = trajeto(mestre.casaAtual(), alvo, telha); if (!r) return;
      mestre.andar(r.pontos); Som.efeito('toque');
      const { i, k, l } = r.fim; if (p && !telha && p.l >= 1 && l < p.l && FAMILIA[p.t] === 'c') avisar({ recado: 'Não tem caminho até aí em cima. Falta escada ou passagem.' });
    }
    // o que ele sabe usar
    const USOS = [[/^(cama|beliche|futon|rededormir)/, 'deitar'], [/^(banco$|balanco)/, 'admirar'], [/^(cadeira|sofa|poltrona)/, 'sentar'], [/^(fogao(?!sauna)|fogueira$)/, 'cozinhar'], [/^mesa/, 'comer'], [/^geladeira/, 'pegar'], [/^(banheira|ofuro)/, 'banho'], [/^(estante|escrivaninha)/, 'ler'], [/^piano/, 'tocar'], [/^(lareira|fogaosauna)/, 'aquecer'], [/^pia$/, 'lavar']];
    const jeitoDe = p => (USOS.find(([re]) => re.test(p.t)) || [])[1];
    function usarMovel(p, jeito) {
      const t = trajeto(mestre.casaAtual(), alvo(p)); if (!t) return;
      if (t.fim.l !== Math.max(-1, p.l) && p.l >= 1 || Math.abs(t.fim.i - p.i) + Math.abs(t.fim.k - p.k) > 1) { mestre.andar(t.pontos); return avisar({ recado: 'Não tem caminho até aí. Falta porta, escada ou passagem.' }); }
      const bases = [...mapa.values()].filter(q => q.t === 'fundacao' || q.t === 'palafita'), media = c => bases.reduce((s, q) => s + (q[c] + 0.5) * S, 0) / bases.length;
      mestre.andar(t.pontos); mestre.usar(jeito, p.obj, jeito === 'admirar' && bases.length ? { x: media('i'), z: media('k') } : null); Som.efeito('toque');
    }
    function escalar(p) {
      const de = mestre.casaAtual(), desce = de.l > p.l, lados = p.t === 'cantoescada' ? [(p.r + 2) % 4, (p.r + 3) % 4] : [(p.r + 2) % 4];
      let r = null;
      for (const g of lados) { const s = desce ? -1 : 1, i = p.i + DIR[g][0] * s, k = p.k + DIR[g][1] * s, l = p.l + (desce ? 0 : 1);
        const t = trajeto(de, new T.Vector3((i + 0.5) * S, F + l * H, (k + 0.5) * S)); if (!t) continue; r = r || t; if (t.fim.i === i && t.fim.k === k && t.fim.l === l) { r = t; break; } }
      if (!r) return;
      mestre.andar(r.pontos); Som.efeito('toque');
      if (!desce && r.fim.l <= p.l) avisar({ recado: 'Essa escada não leva a lugar nenhum: falta piso ou passagem lá em cima.' });
    }
    function trajeto(de, alvo, soFora) { // o mapa de caminhada é o mesmo do passeio em vídeo; no campo sem lista própria, árvore e pedra também barram
      const fixos = est.fixos || [...obstaculos, ...Pecas.PAISAGEM.arvores, ...Pecas.PAISAGEM.moitas, ...Pecas.PAISAGEM.pedras].map(([x, z]) => [x, z]);
      try { return Caminhada.trajeto({ mapa, chave, area: api.area, nivel: api.nivel, terra: api.terra, abre, est: { ...est, fixos } }, T, de, alvo, soFora); } catch (e) { console.error(e); return null; }
    }
    addEventListener('keydown', e => {
      if (e.target.matches && e.target.matches('input')) return; // digitando o nome da construção
      if (e.key === 'r' || e.key === 'R') { if (!e.ctrlKey) api.girar(); }
      else if (e.key === 'Escape') api.cancelar();
      else if (e.key === 'x' || e.key === 'X') api.modoTirar();
      else if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && est.tintas) api.modoPintar();
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); api.desfazer(); }
      else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !document.querySelector('dialog[open], #veu.aberto')) { e.preventDefault(); api.altura(api.altura() + (e.key === 'ArrowUp' ? 0.05 : -0.05)); }
    });

    // ---------- mascote ----------
    const caminhos = Pecas.caminhos(nivelBase ? c => tem(subirChave(c, nivelBase)) : tem, obstaculos, est.fixos && [...est.fixos, ...(est.cheios || [])], (i, k) => nivelDo(i, k) !== nivelBase || (agua.has(`${i},${k}`) && !tem(`k,${i},${k},${nivelBase - 1}`)), AREA);
    const mestre = api.mestre = Pecas.marceneiro(cena, { est, material, cam, caminhos, parado: semMovimento, casa: {
      existe: n => mapa.has(`c,${n.i},${n.k},${n.l}`), sair: de => trajeto(de, null),
      abre: (p, sentido) => abre.pode(p) && !abre.aberta(p) && (abre.abrir(p, { sentido }), true), fecha: p => { if (mapa.has(chave(p))) abre.fechar(p); } } });
    const cao = api.cao = Pecas.cachorro(cena, { est, material, cam, caminhos, dono: mestre, parado: semMovimento, vaos: () => [...mapa.values()].filter(p => p.l === 0 && /^(porta|janela|veneziana|shoji|oculo|meiajanela)/.test(p.t)).map(p => {
      const [a, b] = DIR[p.r], piso = (i, k) => mapa.has(`c,${i},${k},0`), fora = piso(p.i + a, p.k + b) ? (piso(p.i, p.k) ? null : [p.i, p.k]) : [p.i + a, p.k + b];
      return fora && { fora, ponto: new T.Vector3((p.i + 0.5 + a * 0.5) * S, 1, (p.k + 0.5 + b * 0.5) * S) }; }).filter(Boolean) });
    if (nivelBase) mestre.grupo.position.y = cao.grupo.position.y = nivelBase * H;
    const naMao = () => escolhida && prev ? { chave: escolhida + prev.m + corDe(escolhida), montar: () => { const g = montar(geosDe(prev.t, prev.m, corDe(prev.t) && '~' + corDe(prev.t))); g.traverse(o => { o.castShadow = false; }); return g; }, lugar: lugar(prev), giro: prev.r * Math.PI / 2, centro: alvo(prev) } : null;

    // ---------- quadro a quadro ----------
    const anima = est.animar && est.animar(cena, casa);
    // entrou em casa: telhado, piso de cima e andares de cima somem sozinhos; saiu, voltam
    function acompanha() {
      const o = mestre.onde(), i = Math.floor(o.x / S), k = Math.floor(o.z / S), l = Math.max(0, Math.floor((o.y - F) / H + 0.5));
      const pode = o.y > 0.25 && !(window.Passeio && Passeio.atual) && !(window.Inicio && Inicio.aberto()), visto = `${pode},${i},${k},${l},${versao}`;
      if (visto === corteVisto) return; corteVisto = visto;
      const novo = pode && [...mapa.values()].some(p => p.i === i && p.k === k && p.l > l && (FAMILIA[p.t] === 'c' || ehTelhado(p.t))) ? l : null;
      if (novo === corte) return; corte = novo; for (const p of mapa.values()) p.obj.visible = aparece(p); mudouSombra();
    }
    function quadro(agora) {
      if (pendente) {
        pendente = false;
        if (tirando) { const p = pecaNoPonteiro(); if (p !== marcada) { marcar(p); avisar(); } }
        else if (escolhida) { const a = prev && chave(prev) + prev.r + prev.ok; procurar(); mostrar(); if (a !== (prev && chave(prev) + prev.r + prev.ok)) avisar(); }
      }
      for (const s of [...saindo]) { // a peça tirada sobe e some
        const x = Math.min(1, (agora - s[1]) / 380); s[0].position.y += 0.03 + x * 0.05; s[0].scale.setScalar(Math.max(0.01, 1 - x * x)); mudouSombra();
        if (x === 1) { casa.remove(s[0]); saindo.splice(saindo.indexOf(s), 1); }
      }
      for (const p of mapa.values()) if (p.nasceu && p.voo) { // desce da mão do marceneiro até o encaixe
        const x = Math.max(0, Math.min(1, (agora - p.nasceu) / 300)), q = x * x * (3 - 2 * x), [onde, fim] = pose(p), volta = Math.atan2(Math.sin(p.voo.giro - fim), Math.cos(p.voo.giro - fim));
        p.obj.position.lerpVectors(p.voo.pos, onde, q); p.obj.rotation.y = fim + volta * (1 - q);
        if (x === 1) { p.voo = null; p.nasceu = agora; p.pouso = true; pousou(p); }
        mudouSombra();
      } else if (p.nasceu && p.pouso) { // assenta com um amassadinho
        const x = Math.min(1, (agora - p.nasceu) / 220), a = Math.sin(x * Math.PI) * 0.09; p.obj.scale.set(1 + a, 1 - a, 1 + a);
        if (x === 1) { p.obj.scale.setScalar(1); p.nasceu = 0; p.pouso = false; }
        mudouSombra();
      } else if (p.nasceu) {
        const x = Math.min(1, (agora - p.nasceu) / 320), q = 1 - Math.pow(1 - x, 3), pulo = Math.sin(x * Math.PI) * 0.14;
        p.obj.scale.set(q * (1 + pulo) + (1 - q) * 0.6, q * (1 - pulo) + (1 - q) * 0.3, q * (1 + pulo) + (1 - q) * 0.6);
        if (x === 1) { p.obj.scale.setScalar(1); p.nasceu = 0; }
        mudouSombra();
      }
      abre.quadro(agora);
      if (fantasma.visible && !semMovimento) matFantasma.opacity = 0.66 + Math.sin(agora / 260) * 0.08;
      if (!semMovimento) relogio.value = agora / 1000 % 3600;
      if (!api.filmando && folga.some((v, n) => v !== folgaAlvo[n])) { folga = folga.map((v, n) => Math.abs(folgaAlvo[n] - v) < 1 ? folgaAlvo[n] : v + (folgaAlvo[n] - v) * 0.18); enquadrar(); }
      if (luz.visible && !semMovimento) luz.material.opacity = 0.86 + Math.sin(agora / 420) * 0.14;
      if (anima) anima(semMovimento ? 0 : agora / 1000, cam);
      mestre.quadro(agora / 1000, naMao(), marcada ? alvo(marcada) : null);
      acompanha();
      cao.quadro(agora / 1000, escolhida && prev ? alvo(prev) : null);
      controles.update(); refazFotos();
      // girando em volta da casa a câmera pode entrar num morro: ela passa por cima, só neste quadro
      const y = cam.position.y, piso = est.longe && window.Cenario && !api.filmando ? Cenario.altura(cam.position.x, cam.position.z) + 1.8 : -1e3;
      if (y < piso) { cam.position.y = piso; cam.lookAt(controles.target); } rend.render(cena, cam); if (y < piso) { cam.position.y = y; cam.lookAt(controles.target); }
      if (api.aoDesenhar) api.aoDesenhar(agora);
      requestAnimationFrame(quadro);
    }
    mostrar();
    requestAnimationFrame(quadro);
    window.Jogo = api;
    return api;
  }

  // ---------- interface comum ----------
  const ICONES = {
    girar: '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.6h-4.6"/>', colocar: '<path d="M5 12.5l4.6 4.6L19.5 7"/>', cancelar: '<path d="M6 6l12 12M18 6L6 18"/>',
    desfazer: '<path d="M9 6L4.5 10.5 9 15M5 10.5h9a5 5 0 0 1 0 10h-3"/>', tirar: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5"/>',
    pintar: '<path d="M4 20c0-3 1.5-4.5 3.5-4.5S11 17 11 18.5 9.5 21 7.5 21 5 20.5 4 20zM9.5 14.5L18 4.2c1.2-1.3 3 .4 1.9 1.8L12 16"/>',
    sugestao: '<path d="M9.5 20.5h5M9 17.5h6v-2.3a5.8 5.8 0 1 0-6 0z"/>', estante: '<path d="M3 11h18M3 20h18M5 11V5h5v6M14 11V7.5h5V11M6 20v-5h4v5M14 20l2.5-5 2.5 5"/>', modo: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>', material: '<path d="M4 5h16v14H4zM4 9.7h16M4 14.3h16M10 5v4.7M15 9.7v4.6M9 14.3V19"/>',
    telhado: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12zM12 14.8a2.8 2.8 0 100-5.6 2.8 2.8 0 000 5.6z"/>', voltar: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', inicio: '<path d="M3 12l9-7.5L21 12M6 11v8.5h12V11"/>', ver: '<path d="M3 8h11v9H3zM14 11.5l7-3.5v9l-7-3.5"/>', construir: '<path d="M4 20l9.5-9.5M11 5.5l3-2 6.5 6.5-2 3-2.5-.5-4.5-4.5z"/>',
  };
  function ligarInterface(J) {
    const $ = s => document.querySelectorAll(s);
    for (const el of $('[data-icone]')) el.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[el.dataset.icone]}</svg>`);
    const acoes = { inicio: () => window.Inicio && Inicio.voltar(), girar: J.girar, colocar: J.colocar, cancelar: J.cancelar, desfazer: J.desfazer, tirar: J.modoTirar, pintar: J.modoPintar, telhado: J.telhado };
    for (const el of $('[data-acao]')) el.addEventListener('click', () => { acoes[el.dataset.acao](); el.blur(); });
    const cats = document.querySelector('[data-cats]'), pecas = document.querySelector('[data-pecas]');
    let cat = 0;
    function lista() {
      pecas.innerHTML = '';
      for (const t of CATEGORIAS[cat].pecas) {
        const b = document.createElement('button'); b.className = 'peca'; b.type = 'button'; b.dataset.t = t;
        b.innerHTML = `<img alt="" src="${J.miniatura(t)}"><span>${PECAS[t]}</span>`;
        b.setAttribute('aria-pressed', J.estado().escolhida === t);
        b.onclick = () => { J.escolher(t); b.blur(); }; pecas.append(b);
      }
      pecas.scrollLeft = 0;
      [...cats.children].forEach((c, i) => c.setAttribute('aria-pressed', i === cat));
    }
    if (cats) {
      CATEGORIAS.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cat'; b.textContent = c.nome; b.onclick = () => { cat = i; lista(); b.blur(); }; cats.append(b); });
      lista();
    }
    const aviso = document.querySelector('[data-aviso]');
    J.ouvir(e => {
      for (const b of $('.peca')) b.setAttribute('aria-pressed', b.dataset.t === e.escolhida);
      const modo = e.pintando ? 'pintar' : e.tirando ? 'tirar' : e.revestindo !== null || e.cavando ? 'revestir' : e.escolhida ? 'colocar' : 'ver';
      document.body.dataset.modo = modo; document.body.dataset.cabe = e.prev ? (e.prev.ok ? 'sim' : 'nao') : '';
      for (const b of $('[data-acao=colocar]')) { b.querySelector('span').textContent = e.tirando ? 'Tirar' : 'Confirmar'; b.disabled = e.tirando ? !e.marcada : !(e.prev && e.prev.ok); }
      for (const b of $('[data-acao=desfazer]')) b.disabled = !e.podeDesfazer;
      for (const b of $('[data-acao=tirar]')) b.setAttribute('aria-pressed', e.tirando);
      for (const b of $('[data-acao=pintar]')) b.setAttribute('aria-pressed', e.pintando);
      for (const b of $('[data-acao=telhado]')) { b.hidden = e.telhadoVisivel && ![...J.mapa.values()].some(p => J.cobre(p.t)); b.setAttribute('aria-pressed', !e.telhadoVisivel); b.querySelector('span').textContent = e.telhadoVisivel ? 'Ver por dentro' : 'Pôr o telhado'; }
      let txt = J.mapa.size ? '' : 'Toque em Peças pra começar.';
      if (e.pintando) txt = e.marcada ? `Pintando: ${PECAS[e.marcada.t].toLowerCase()}. Escolha a cor.` : `${J.toque ? 'Toque' : 'Clique'} no móvel que você quer pintar.`;
      else if (e.tirando) txt = e.marcada ? `Selecionada: ${PECAS[e.marcada.t].toLowerCase()}. ${J.toque ? 'Toque em Tirar.' : 'Clique pra tirar.'}` : `${J.toque ? 'Toque' : 'Passe o mouse'} na peça que você quer tirar.`;
      else if (e.escolhida && e.prev) txt = e.prev.ok ? (J.toque ? 'Cabe aqui. Toque de novo rapidinho pra confirmar.' : 'Cabe aqui. Clique pra confirmar, aperte R pra girar.') : `Não cabe: ${e.prev.motivo}.`;
      if (e.revestindo !== null) txt = `${J.toque ? 'Toque' : 'Clique'} num piso ou numa base para pôr ${PECAS[e.escolhida].toLowerCase()}. Arraste para fazer vários.${J.toque ? ' Dois dedos giram.' : ' O botão direito gira.'}`;
      if (e.cavando) txt = `${J.toque ? 'Passe o dedo' : 'Clique e arraste'} no gramado para ${e.cavando > 0 ? 'levantar' : 'abaixar'} a terra.${J.toque ? ' Dois dedos giram.' : ' O botão direito gira.'}`;
      if (e.erro) txt = e.erro; else if (e.recado) txt = e.recado;
      aviso.textContent = txt; aviso.classList.toggle('convite', txt === 'Toque em Peças pra começar.'); aviso.classList.toggle('ruim', !!e.erro || (e.prev ? !e.prev.ok : false));
      if (e.tremer) { aviso.classList.remove('treme'); void aviso.offsetWidth; aviso.classList.add('treme'); }
    });
  }
  window.Motor = { criar, ligarInterface, ICONES };
})();
