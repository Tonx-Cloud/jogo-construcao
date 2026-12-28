// O estilo Fim de tarde: cores, luz, material e a ilha do modo livre. Usado pelo jogo e pelo joguinho de juntar.
(function () {
  const T = THREE;
window.ESTILO = {
  raio: 0.05, seg: 2, bisel: 0.03, esp: 0.22, temPoste: true, poste: 0.28, tabuas: 6, fresta: 0.025, barriga: 0.42, vigas: true, pedras: true, acesa: true, corBrilho: '#ff9d3c',
  arco: [0.42, 1.8], arcoPorta: [0.5, 1.8], fiadas: 7, colunas: 6, floreira: true,
  c: {
    parede: '#ffe2c4', parede2: '#e0a58f', empena: '#f7cdb0', rodape: '#8a5648', viga: '#8d5747', viga2: '#6d4040',
    pedra: '#a39bb8', pedra2: '#7f7799', pedra3: '#6a6388', piso: '#c98a5f', piso2: '#bb7b54', moldura: '#7a4a40', moldura2: '#8d5747',
    vidro: '#ffd98a', vidro2: '#ffb04a', porta: '#3f9b91', porta2: '#2a7673', metal: '#ffcf6b',
    telhas: ['#2f8f98', '#3aa0a6', '#277f8c', '#46aeb0'], cumeeira: '#24707f', beiral: '#8d5747', beiral2: '#5f3a3f',
    cerca: '#b57a5a', cerca2: '#ffcf6b', movel: '#b87650', movel2: '#8d5747', lencol: '#fff0dc', tecido: '#d9576c', tecido2: '#4a6fc0',
    lampada: '#ffd98a', vaso: '#c8644e', folha: '#4f9a6a', folha2: '#68b077', flor: '#ff8f9e', flor2: '#ffe08a',
    pele: '#f7c8a0', roupa: '#d9576c', bota: '#4a2f45', olho: '#2a1c3a', bochecha: '#f08f86', chapeu: '#e0b060',
  },
  sol: { cor: '#ffc59a', forca: 2.7, de: [13, 10, 8] }, olhar: [0.62, 0.42, 1], corMalha: '#ffe2b0', verde: '#3dffa0', vermelho: '#ff3355',
  ambiente(cena) {
    cena.add(new T.HemisphereLight('#a99bf0', '#d07a78', 1.55));
    const [x, z] = Pecas.PAISAGEM.poste, l = new T.PointLight('#ff9d45', 16, 8, 1.7); l.position.set(x, 2.1, z + 0.3); cena.add(l);
  },
  material() {
    const m = new T.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
float bo = pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
outgoingLight += vec3(1.,.55,.5)*bo*.22*(diffuseColor.rgb+.25);
#include <opaque_fragment>`);
    };
    return m;
  },
  telha(o, w, h, cor, p) {
    const g = new T.CylinderGeometry(w * 0.52, w * 0.46, h, 9, 1); g.rotateX(-Math.PI / 2);
    o.por(g, cor, { ...p, sy: 0.42 });
  },
  enfeiteParede(o) { for (const l of [-1, 1]) o.bloco(0.13, 1.9, o.est.esp + 0.05, o.est.c.viga, { x: l * 0.47, y: 1.1, rz: l * 0.42, r: 0.03 }); },
  cenario(o) {
    const P = Pecas.PAISAGEM, [cx, cz] = P.centro, R = P.raio;
    const junta = (...a) => !!window.Cenario && Cenario.junta(...a);
    if (!window.Cenario || !Cenario.coletando) o.torno([[0, -5], [R * 0.25, -4.6], [R * 0.55, -3.2], [R * 0.82, -1.7], [R - 0.2, -0.7], [R, -0.3], [R - 0.3, -0.05], [R - 0.9, 0]], '#7d6a8f', { x: cx, z: cz, lados: 56, base: '#4d3f73' }).cil(R - 0.12, R - 0.3, 0.4, '#5f9a72', { x: cx, z: cz, y: -0.2, lados: 72 });
    for (const [x, z, s] of P.arvores) {
      if (junta('copa', x, z, s, ['#e58a6a', '#d97468', '#f0a070'])) continue;
      o.torno([[0.34, 0], [0.2, 0.3], [0.15, 0.9], [0.22, 1.7], [0, 1.8]].map(p => [p[0] * s, p[1] * s]), '#8d5747', { x, z, lados: 12, base: '#5f3a3f' });
      for (let j = 0; j < 6; j++) { const a = j * 2.2 + x, d = j ? 0.62 : 0; o.bola((j ? 0.72 : 0.95) * s, ['#e58a6a', '#d97468', '#f0a070'][j % 3], { x: x + Math.cos(a) * d * s, z: z + Math.sin(a) * d * s, y: (2.2 + (j % 3) * 0.32) * s, sy: 0.82, base: '#a34f6a', lados: 16 }); }
    }
    for (const [x, z, s] of P.moitas) if (!junta('moita', x, z, s, ['#7cb884'])) for (let j = 0; j < 3; j++) o.bola([0.55, 0.42, 0.38][j] * s, '#68a878', { x: x + [0, 0.5, -0.45][j] * s, z: z + [0, 0.15, 0.1][j], y: 0.28 * s, base: '#3f7568', lados: 14 });
    for (const [x, z, s] of P.pedras) o.bola(0.6 * s, '#a39bb8', { x, z, y: 0.14, sy: 0.6, base: '#6a6388', lados: 12 });
    const [px, pz] = P.poste;
    o.cil(0.2, 0.28, 0.16, '#7f7799', { x: px, z: pz, y: 0.08 }).cil(0.05, 0.07, 2, '#6d4040', { x: px, z: pz, y: 1.05 });
    o.bloco(0.34, 0.42, 0.34, '#ffd98a', { x: px, z: pz, y: 2.2, luz: true, r: 0.1 }).torno([[0, 0.24], [0.08, 0.18], [0.32, 0], [0, 0]], '#24707f', { x: px, z: pz, y: 2.42, vinco: 0.7 });
    o.brilhos.push([px, 2.2, pz, 2.6]);
    Pecas.boneco(o, P.boneco[0], P.boneco[1], 0.5);
  },
  animar(cena) { // vaga-lumes
    const n = 26, p = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, 'rgba(255,220,130,.8)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const pts = new T.Points(g, new T.PointsMaterial({ map: new T.CanvasTexture(c), size: 0.3, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; cena.add(pts);
    const f = t => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = 5.5 + (i * 37 % 50) / 10; p[i * 3] = 4 + Math.cos(a + t * 0.05) * r + Math.sin(t * 0.7 + i) * 0.5; p[i * 3 + 1] = 0.7 + (i % 7) * 0.35 + Math.sin(t * 0.9 + i * 2) * 0.3; p[i * 3 + 2] = 4 + Math.sin(a + t * 0.05) * r + Math.cos(t * 0.6 + i) * 0.5; } g.attributes.position.needsUpdate = true; };
    f(0); return f;
  },
  luzMini(m) { m.add(new T.HemisphereLight('#fff', '#e0b0b0', 2.4)); const d = new T.DirectionalLight('#ffe6cc', 2.6); d.position.set(3, 5, 4); m.add(d); },
  margens: (w, h) => h < 500 ? { cima: 20, baixo: 90, dir: 60 } : { cima: 70, baixo: w < 700 ? 200 : 110, dir: w < 700 ? 20 : 0 },
};
})();
