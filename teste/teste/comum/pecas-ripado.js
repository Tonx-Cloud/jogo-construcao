// Ripado: parede e cerca de ripa fina com vão entre elas. Carregar depois de materiais.js, porque usa o colmo do bambu. As regras são as de parede e de cerca (Pecas.PAREDES_NOVAS e CERCAS_NOVAS).
(function () {
  const T = THREE, { H, FORMAS, PECAS, CATEGORIAS, tom, colmo } = Pecas, G = Math.PI / 2;
  // o poste de 12 cm fica no meio da emenda, então sobra 1,88 m: 12 ripas de 7 cm e 13 vãos de 8 cm
  const N = 12, RIPA = 0.07, POSTE = 0.12, PASSO = RIPA + (2 - POSTE - N * RIPA) / (N + 1);
  const CLARA = { ripa: '#e9c998', quadro: '#d2a671' }, VERDE = { ripa: '#b5decc', quadro: '#98cdb7' };
  const TONS = [0, -0.05, 0.13, -0.09, 0.05, -0.02, 0.17, -0.06, 0.09, -0.1, 0.03, 0.12];
  const ripas = fn => { for (let j = 0; j < N; j++) fn((j - (N - 1) / 2) * PASSO, TONS[j], j); };
  const arco = (w, h) => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: 5 }, (_, i) => { const a = Math.PI * i / 4; return [Math.cos(a) * w / 2, h - w / 2 + Math.sin(a) * w / 2]; })];

  const comum = Pecas.comAcabamento; Pecas.comAcabamento = (est, m, ...r) => { const e = comum(est, m, ...r); return m ? { ...e, acabamento: m } : e; }; // sem acabamento a ripa é clara; com ele, segue a cor da cerca

  function quadro(o, k, alto, travessas) {
    for (const x of [-1, 1]) if (k.bambu) o.por(colmo(0.065, alto, x + 2, 8), k.quadro, { x, base: tom(k.quadro, -0.2) }); else o.bloco(POSTE, alto, POSTE, k.quadro, { x, y: alto / 2, r: 0.02, base: tom(k.quadro, -0.12) });
    for (const [y, h] of travessas) {
      if (k.bambu) { for (const z of [-0.05, 0.05]) o.por(colmo(0.032, 2 - POSTE, y * 3 + z, 6), k.quadro, { x: 1 - POSTE / 2, y, z, rz: G }); for (const x of [-0.93, 0.93]) o.cil(0.075, 0.075, 0.07, k.amarra, { x, y, rz: G, lados: 8 }); }
      else o.bloco(2 - POSTE, h, 0.095, k.quadro, { y, r: 0.015 });
    }
  }
  const material = (o, fixa) => { const c = o.est.c; return fixa || (c.amarra ? { bambu: true, ripa: c.parede, quadro: c.viga, amarra: c.amarra } : o.est.acabamento ? { ripa: c.cerca, quadro: c.viga } : CLARA); };
  const parede = fixa => o => {
    const k = material(o, fixa); quadro(o, k, H, [[0.09, 0.12], [H / 2, 0.09], [H - 0.08, 0.13]]);
    ripas((x, t, j) => k.bambu ? o.por(colmo(0.034, H - 0.06, j, 6), tom(k.ripa, t), { x, y: 0.03 }) : o.por(new T.BoxGeometry(RIPA, H - 0.06, 0.04), tom(k.ripa, t), { x, y: H / 2, base: tom(k.ripa, t - 0.07) }));
  };
  const cerca = fixa => o => {
    const k = material(o, fixa); quadro(o, k, 0.9, [[0.2, 0.08], [0.68, 0.08]]);
    ripas((x, t, j) => { const h = 0.86; if (k.bambu) return o.por(colmo(0.034, h, j, 6), tom(k.ripa, t), { x, y: 0.03 }); const g = new T.ExtrudeGeometry(new T.Shape(arco(RIPA, h).map(p => new T.Vector2(...p))), { depth: 0.04, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0.04, -0.02); o.por(g, tom(k.ripa, t), { x, base: tom(k.ripa, t - 0.07) }); });
  };
  Object.assign(FORMAS, { ripado: parede(), ripadoverde: parede(VERDE), cercaripada: cerca(), cercaripadaverde: cerca(VERDE) });
  Object.assign(PECAS, { ripado: 'Ripado', ripadoverde: 'Ripado verde', cercaripada: 'Cerca ripada', cercaripadaverde: 'Cerca ripada verde' });
  CATEGORIAS.find(c => c.nome === 'Parede').pecas.push('ripado', 'ripadoverde'); CATEGORIAS.find(c => c.pecas.includes('cerca')).pecas.push('cercaripada', 'cercaripadaverde');
  Pecas.ESTRUTURA.push('ripado', 'cercaripada'); // as verdes têm cor própria, então não mudam com o acabamento
  Pecas.PAREDES_NOVAS.push('ripado', 'ripadoverde'); Pecas.CERCAS_NOVAS.push('cercaripada', 'cercaripadaverde');
  Object.assign(Pecas.ALTURAS, { ripado: 1.1, ripadoverde: 1.1, cercaripada: 0.5, cercaripadaverde: 0.5 });
})();
