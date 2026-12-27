// O mundo em volta do terreno: relevo até o horizonte, água, céu, plantas ao vento e bichos de passagem. Carregar depois de pecas.js e antes de mapas.js.
// Um mapa ganha mundo quando tem `mundo: {...}` ou uma entrada em Cenario.MUNDOS[id]. O formato está em mundos.js.
(function () {
  const T = THREE, CX = 4, CZ = 4, TAU = Math.PI * 2, LONGE = 150, L = 64; // L = meia largura do desenho do chão
  const toque = matchMedia('(pointer: coarse)').matches;
  const GUARDA = 'jogo-construcao:cenario', NIVEIS = ['baixa', 'media', 'alta'];
  const pedido = window.CENARIO_NIVEL || new URLSearchParams(location.search).get('cenario');
  let nivel = NIVEIS.includes(pedido) ? pedido : 'media';
  // o aparelho que já não deu conta uma vez abre direto na baixa, por uma semana
  if (!pedido) try { const g = JSON.parse(localStorage.getItem(GUARDA)); if (g && Date.now() - g.quando < 6048e5) nivel = 'baixa'; } catch {}
  const QUANTO = { baixa: 0.42, media: 1, alta: 1.7 };

  // ---------- contas ----------
  const pr = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a + (b - a) * t;
  const acaso = (i, j = 0) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function ruido(x, z, s = 0) { // 0 a 1, liso
    const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), k = s * 131;
    return mix(mix(acaso(i + k, j), acaso(i + 1 + k, j), a), mix(acaso(i + k, j + 1), acaso(i + 1 + k, j + 1), a), b);
  }
  const soma = (x, z, s = 0) => ruido(x, z, s) * 0.57 + ruido(x * 2.1, z * 2.1, s + 1) * 0.29 + ruido(x * 4.3, z * 4.3, s + 2) * 0.14;
  const polar = (grau, d) => [Math.cos(grau * Math.PI / 180) * d, Math.sin(grau * Math.PI / 180) * d];
  const cor = c => new T.Color(c);

  // desenho feito em canvas vai para a placa como bytes: em alguns aparelhos (Chrome com Vulkan) a cópia direta do canvas chega vazia e o chão e o céu saem pretos
  const LEITURA = { willReadFrequently: true };
  const pintura = (x, vira = true) => { const { width: w, height: h } = x.canvas, t = new T.DataTexture(null, w, h); t.colorSpace = T.SRGBColorSpace; t.flipY = vira; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.pronta = () => { t.image.data = new Uint8Array(x.getImageData(0, 0, w, h).data.buffer); t.needsUpdate = true; return t; }; return t; };
  // ---------- material: neblina da distância, vento e o recuo do que ficaria na frente da casa ----------
  const U = { uT: { value: 0 }, uCam: { value: new T.Vector3(20, 9, 30) }, uVento: { value: 1 }, uNev: { value: cor('#cfe0f0') }, uNevS: { value: cor('#ffe8c8') }, uNevP: { value: new T.Vector3(24, 90, 30) }, uSol: { value: new T.Vector3(0.6, 0.4, 0.5) }, uRecuo: { value: 1 }, uLuz: { value: new T.Vector3(-0.6, 0.6, 0.4) }, uFace: { value: 0 } };
  const COMUM = `
uniform float uT, uVento, uRecuo, uFace; uniform vec3 uLuz; uniform vec3 uCam, uNev, uNevS, uNevP, uSol;
float teto(vec2 p) { // até que altura algo em p pode ir sem entrar entre a câmera e a casa
  vec2 c = uCam.xz - vec2(4.), d; float R = length(c); d = c / max(R, .01);
  float al = dot(p, d), la = abs(p.x * d.y - p.y * d.x);
  float w = uRecuo * smoothstep(12., 18., R) * (1. - smoothstep(14., 22., la)) * smoothstep(1., 7., al) * (1. - smoothstep(R + 1., R + 9., al));
  return mix(70., uCam.y * al / max(R, 1.) * .6 - .7, w);
}
vec4 nevoa(vec3 w) {
  vec2 p = w.xz - vec2(4.); float r = length(p), f = 1. - exp(-pow(max(0., r - uNevP.x) / uNevP.y, 1.35));
  f *= 1. - .42 * smoothstep(0., uNevP.z, w.y); f = max(f, smoothstep(124., 149., r));
  float s = pow(max(0., dot(p / max(r, .01), normalize(uSol.xz))), 5.);
  return vec4(mix(uNev, uNevS, s * .75), f);
}`;
  // a sombra é desenhada uma vez e guardada: só refaz quando uma árvore de perto some ou volta (uCamS é a câmera daquela hora)
  const uCamS = { value: new T.Vector3(20, 9, 30) };
  const tetoDe = (x, z, c) => { const cx = c.x - 4, cz = c.z - 4, R = Math.max(0.01, Math.hypot(cx, cz)), dx = cx / R, dz = cz / R, al = x * dx + z * dz, la = Math.abs(x * dz - z * dx), w = U.uRecuo.value * pr(12, 18, R) * (1 - pr(14, 22, la)) * pr(1, 7, al) * (1 - pr(R + 1, R + 9, al)); return mix(70, c.y * al / Math.max(R, 1) * 0.6 - 0.7, w); };
  const matSombra = new T.MeshDepthMaterial();
  matSombra.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uCam: uCamS }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + COMUM + '\nattribute vec3 pv;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 pe = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
transformed *= step(.55, (teto(pe.xz - vec2(4.)) - pe.y) / (pv.z * length(instanceMatrix[1].xyz)));
#endif`); };
  function material({ duplo = false, chao = null, nome }) {
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: duplo ? T.DoubleSide : T.FrontSide });
    m.customProgramCacheKey = () => 'cenario-' + nome;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, chao ? { uChao: { value: chao.mapa }, uGrao: { value: chao.grao } } : {});
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${COMUM}\nvarying vec4 vNv; varying vec2 vP; varying vec3 vM;${chao ? '' : '\nattribute vec3 pv;'}`)
        .replace('#include <color_vertex>', T.ShaderChunk.color_vertex.replace('instanceColor.rgb', 'mix(vec3(1.), instanceColor.rgb, pv.y)').replace(/vColor(\.xyz|\.rgb)? \*= instanceColor(\.xyz)?;/, 'vColor.rgb *= mix(vec3(1.), instanceColor.rgb, pv.y);'))
        .replace('#include <begin_vertex>', chao ? `#include <begin_vertex>
transformed.y = min(transformed.y, max(teto(transformed.xz - vec2(4.)), min(transformed.y, transformed.y * (1. - smoothstep(14., 19., length(transformed.xz - vec2(4.)))))));` : `#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 pe = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
float vt = sin(uT * 1.25 + pe.x * .31 + pe.z * .23) + .45 * sin(uT * 3.1 + pe.x * .9 + position.x * 2.3 + position.y * 1.7);
transformed.xz += vec2(.9, .45) * vt * pv.x * uVento;
transformed *= smoothstep(.3, .85, (teto(pe.xz - vec2(4.)) - pe.y) / (pv.z * length(instanceMatrix[1].xyz))) * smoothstep(1., 2.4, distance(uCam, pe + vec3(0., pv.z * .4, 0.)));
float alta = step(1.1, pv.z * length(instanceMatrix[1].xyz)) * uRecuo * smoothstep(12., 18., distance(uCam.xz, vec2(4.)));
transformed *= mix(1., smoothstep(8., 13., distance(uCam.xz, pe.xz)), alta); // árvore grudada na câmera, no celular em pé
#endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
vec4 wn = vec4(transformed, 1.);
#ifdef USE_INSTANCING
wn = instanceMatrix * wn;
#endif
wn = modelMatrix * wn; vNv = nevoa(wn.xyz); vP = wn.xz; vM = wn.xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vNv; varying vec2 vP; varying vec3 vM;${chao ? '\nuniform sampler2D uChao, uGrao; uniform vec3 uLuz; uniform float uFace;' : ''}`)
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vNv.rgb, vNv.a);\n#include <opaque_fragment>');
      if (chao) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q = vP - vec2(4.); float r = max(abs(q.x), abs(q.y)); vec4 g = texture2D(uGrao, vP * .19); vec3 tinta = texture2D(uChao, q / ${(2 * L).toFixed(1)} + .5).rgb; tinta = mix(diffuseColor.rgb, tinta, step(.0005, tinta.r + tinta.g + tinta.b)); // textura vazia: fica a cor da malha, nunca preto
  diffuseColor.rgb = mix(tinta, diffuseColor.rgb, smoothstep(${(L * 0.8).toFixed(1)}, ${(L * 0.97).toFixed(1)}, r));
  diffuseColor.rgb *= 1. + (g.g - .5) * .26 * (1. - smoothstep(20., 60., r));
  vec3 fn = normalize(cross(dFdx(vM), dFdy(vM))); fn *= sign(fn.y + 1e-4); // serra talhada: cada face pega a luz inteira ou fica na sombra
  float fl = smoothstep(-.12, .42, dot(fn, uLuz)), fk = uFace * smoothstep(48., 72., length(q)) * smoothstep(.1, .4, 1. - fn.y);
  diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.5, .56, .78), vec3(1.16, 1.12, 1.04), fl), fk); }`);
      else if (duplo) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); // folha acende igual dos dois lados
    };
    return m;
  }
  const grao = (() => { let t; return () => { // R = manchas largas, G = grão fino; emenda sem costura
    if (t) return t; const n = 128, d = new Uint8Array(n * n * 4), lat = (x, y, p, s) => { const e = n / p, i = Math.floor(x / e), j = Math.floor(y / e), u = pr(0, 1, x / e - i), v = pr(0, 1, y / e - j), h = (a, b) => acaso((a % p) + s * 57, b % p); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k] = 255 * (lat(x, y, 8, 1) * 0.65 + lat(x, y, 16, 2) * 0.35); d[k + 1] = 255 * (lat(x, y, 16, 3) * 0.45 + lat(x, y, 32, 4) * 0.35 + lat(x, y, 64, 5) * 0.2); d[k + 3] = 255; }
    t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }; })();

  // ---------- formas leves ----------
  // junta pedaços com cor em degradê; pv = (quanto balança, quanto pega a cor da muda, altura da planta)
  class Molde {
    constructor(alt = 1) { this.g = []; this.alt = alt; }
    por(g, c1, c0 = c1, { peso = 0, tinge = 0, y = null } = {}) {
      g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
      const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), v = new Float32Array(n * 3), a = cor(c1), b = cor(c0), q = new T.Color(); g.computeBoundingBox();
      const [y0, y1] = y || [g.boundingBox.min.y, g.boundingBox.max.y];
      for (let i = 0; i < n; i++) { q.copy(b).lerp(a, Math.max(0, Math.min(1, (p.getY(i) - y0) / Math.max(1e-3, y1 - y0)))).toArray(c, i * 3); v[i * 3] = typeof peso === 'function' ? peso(p.getX(i), p.getY(i), p.getZ(i)) : peso; v[i * 3 + 1] = tinge; v[i * 3 + 2] = this.alt; }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('pv', new T.BufferAttribute(v, 3)); this.g.push(g); return this;
    }
    bola(r, c1, c0, { x = 0, y = 0, z = 0, sy = 1, sx = 1, sz = 1, d = 1, calombo = 0.12, ...o } = {}) {
      const g = new T.IcosahedronGeometry(1, d), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const f = 1 + (ruido(v.x * 2.2 + x * 3 + 9, v.y * 2.2 + v.z * 1.7 + z * 5 + 9) - 0.5) * 2 * calombo; n.setXYZ(i, v.x / sx, v.y / sy, v.z / sz); p.setXYZ(i, v.x * r * f * sx + x, v.y * r * f * sy + y, v.z * r * f * sz + z); }
      g.normalizeNormals(); return this.por(g, c1, c0, o);
    }
    cano(r1, r0, h, c1, c0, { x = 0, y = 0, z = 0, lados = 6, ...o } = {}) { return this.por(new T.CylinderGeometry(r1, r0, h, lados, 1, true).translate(x, y + h / 2, z), c1, c0, o); }
    caixa(w, h, d, c1, c0, { x = 0, y = 0, z = 0, ry = 0, ...o } = {}) { return this.por(new T.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z), c1, c0, o); }
    tris(v, c1, c0, o) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); if (o && o.cima) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); } return this.por(g, c1, c0, o); }
    pronto() { return T.mergeGeometries(this.g); }
  }
  // saia de pinheiro: ponta, meio e barra recortada, com o lado de baixo
  function saia(lados, r, h, y, onda) {
    const v = [], P = j => { const a = j / lados * TAU, q = r * (j % 2 ? 1 : 1 - onda); return [Math.cos(a) * q, y - (j % 2 ? 0.06 * r : 0), Math.sin(a) * q]; }, M = j => { const a = j / lados * TAU, q = r * 0.5; return [Math.cos(a) * q, y + h * 0.42, Math.sin(a) * q]; };
    for (let j = 0; j < lados; j++) { const a = P(j), b = P(j + 1), c = M(j), d = M(j + 1); v.push(0, y + h, 0, ...d, ...c, ...c, ...d, ...b, ...c, ...b, ...a, ...a, ...b, 0, y + h * 0.16, 0); }
    return v;
  }
  function lisa(m) { // junta as normais dos vértices iguais, senão a planta fica facetada
    const p = m.attributes.position, n = m.attributes.normal, s = new Map(), k = i => `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    for (let i = 0; i < p.count; i++) { const c = k(i), v = s.get(c) || s.set(c, new T.Vector3()).get(c); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); }
    for (let i = 0; i < p.count; i++) { const v = s.get(k(i)); const l = v.length() || 1; n.setXYZ(i, v.x / l, v.y / l, v.z / l); } return m;
  }
  const SOMBRA = '#8f7fa8', BRANCO = '#ffffff';
  const MOLDES = {
    copa(perto) { // árvore redonda
      const m = new Molde(3.6), w = (x, y) => Math.max(0, y - 1) * 0.035; m.cano(0.13, 0.26, 2, '#8d5f4a', '#5f3f42', { lados: perto ? 8 : 5 });
      if (!perto) return m.bola(1.25, BRANCO, SOMBRA, { y: 2.45, sy: 0.92, calombo: 0.24, peso: w, tinge: 1 }).pronto();
      if (perto === 'meia') { for (const [x, y, z, r] of [[0, 2.65, 0, 0.98], [0.62, 2.2, 0.28, 0.72], [-0.6, 2.25, 0.2, 0.7], [0.05, 2.2, -0.66, 0.72]]) m.bola(r, BRANCO, SOMBRA, { x, y, z, sy: 0.9, calombo: 0.14, peso: w, tinge: 1 }); return m.pronto(); }
      m.bola(1.0, BRANCO, SOMBRA, { y: 2.6, d: 2, peso: w, tinge: 1, y0: 0 });
      for (let j = 0; j < 6; j++) { const a = j * 1.05 + 0.3; m.bola(0.62 + (j % 2) * 0.12, '#fbf6f0', '#9486ac', { x: Math.cos(a) * 0.78, z: Math.sin(a) * 0.78, y: 2.15 + (j % 3) * 0.28, sy: 0.88, peso: w, tinge: 1 }); }
      return m.pronto();
    },
    pinheiro(perto, neve) {
      const m = new Molde(4), n = perto ? 5 : 3, lados = perto ? 16 : 10; m.cano(0.12, 0.2, 0.9, '#6d4a40', '#4a3238', { lados: 6 });
      const g = new Molde(4); for (let j = 0; j < n; j++) { const f = j / (n - 1), r = mix(1.12, 0.5, f), y = mix(0.62, 2.75, f), h = mix(1.5, 1.25, f); g.tris(saia(lados, r, h, y, 0.16), neve ? '#f6f8ff' : '#ffffff', neve ? '#5f9490' : '#74809c', { peso: (x, q) => q * 0.022, tinge: neve ? 0.4 : 1, y: neve ? [y - 0.05, y + h * 0.4] : [y - 0.1, y + h * 0.8] }); }
      m.g.push(lisa(g.pronto())); return m.pronto();
    },
    palmeira(perto) {
      const m = new Molde(4.6), S = perto ? 6 : 4, lados = perto ? 7 : 5, c = f => [f * f * 0.95, f * 3.7], tr = [];
      for (let s = 0; s < S; s++) for (let j = 0; j < lados; j++) { const q = (u, k) => { const f = u / S, [x, y] = c(f), r = mix(0.2, 0.11, f) * (1 + (u % 2) * 0.12), a = k / lados * TAU; return [x + Math.cos(a) * r, y, Math.sin(a) * r]; }, a = q(s, j), b = q(s, j + 1), d = q(s + 1, j), e = q(s + 1, j + 1); tr.push(...a, ...d, ...e, ...a, ...e, ...b); }
      const w = (x, y) => Math.max(0, y - 1.5) ** 1.4 * 0.028; m.tris(tr, '#b98a63', '#7f5748', { peso: w });
      const N = perto ? 9 : 7, seg = perto ? 5 : 3; for (let j = 0; j < N; j++) {
        const a = j / N * TAU + 0.3, ca = Math.cos(a), sa = Math.sin(a), v = [], comp = 1.9 + (j % 3) * 0.18, sobe = 0.55 + (j % 2) * 0.35;
        const e = f => [0.95 + ca * f * comp, 3.7 + sobe * f * 1.25 - f * f * (1.35 + sobe * 0.7), sa * f * comp], lar = f => 0.34 * Math.sin(Math.min(1, f * 1.15 + 0.12) * Math.PI) + 0.03;
        for (let s = 0; s < seg; s++) { const f0 = s / seg, f1 = (s + 1) / seg, A = e(f0), B = e(f1), l0 = lar(f0), l1 = lar(f1) * 0.9, la = l => [-sa * l, -l * 0.45, ca * l]; for (const k of [1, -1]) { const p = la(l0), q = la(l1), a0 = [A[0] + p[0] * k, A[1] + p[1], A[2] + p[2] * k], b0 = [B[0] + q[0] * k, B[1] + q[1], B[2] + q[2] * k]; k > 0 ? v.push(...A, ...b0, ...B, ...A, ...a0, ...b0) : v.push(...A, ...B, ...b0, ...A, ...b0, ...a0); } }
        m.tris(v, j % 2 ? BRANCO : '#e6f0e0', '#8a86b0', { peso: (x, y, z) => w(x, y) + Math.hypot(x - 0.95, z) * 0.035, tinge: 1, y: [2.6, 4.1], cima: true });
      }
      for (let j = 0; j < 3; j++) m.bola(0.14, '#8a5a44', '#5a3a3a', { x: 0.95 + Math.cos(j * 2.1) * 0.2, z: Math.sin(j * 2.1) * 0.2, y: 3.55, d: 0, peso: w(0, 3.55) }); return m.pronto();
    },
    cipreste() { const m = new Molde(4); return m.cano(0.1, 0.15, 0.6, '#6d4a40', '#4a3238', { lados: 5 }).bola(1, BRANCO, SOMBRA, { y: 2.2, sx: 0.5, sz: 0.5, sy: 1.85, calombo: 0.1, peso: (x, y) => y * 0.02, tinge: 1 }).pronto(); },
    moita(perto) { const m = new Molde(1); if (!perto) return m.bola(0.62, BRANCO, SOMBRA, { y: 0.32, sy: 0.72, calombo: 0.3, peso: (x, y) => y * 0.03, tinge: 1 }).pronto(); for (const [x, z, r] of [[0, 0, 0.56], [0.5, 0.15, 0.42], [-0.45, 0.1, 0.4]]) m.bola(r, BRANCO, SOMBRA, { x, z, y: r * 0.55, sy: 0.9, d: perto ? 2 : 1, peso: (a, y) => y * 0.03, tinge: 1 }); return m.pronto(); },
    pedra() { return new Molde(0.8).bola(0.7, BRANCO, '#7d78a0', { y: 0.12, sy: 0.7, calombo: 0.34, tinge: 1 }).pronto(); },
    capim() {
      const m = new Molde(0.6); for (let j = 0; j < 6; j++) { const a = j * 1.1 + 0.4, r = 0.05 + (j % 3) * 0.05, ca = Math.cos(a), sa = Math.sin(a), h = 0.42 + (j * 7 % 5) * 0.07, t = 0.12 + (j % 3) * 0.08, l = 0.042, p = (f, k) => [ca * (r + t * f * f) - sa * l * k * (1 - f * 0.8), h * f, sa * (r + t * f * f) + ca * l * k * (1 - f * 0.8)]; m.tris([...p(0, -1), ...p(0, 1), ...p(0.55, 1), ...p(0, -1), ...p(0.55, 1), ...p(0.55, -1), ...p(0.55, -1), ...p(0.55, 1), ...p(1, 0)], '#ffffff', '#8f98a8', { peso: (x, y) => y * y * 0.32, tinge: 1, y: [0, 0.55], cima: true }); }
      return m.pronto();
    },
    flor() {
      const m = new Molde(0.5), v = []; for (const [x, z, h, g] of [[0, 0, 0.36, 0], [0.17, 0.1, 0.26, 0.6]]) {
        m.tris([x - 0.014, 0, z, x + 0.014, 0, z, x, h, z], '#6fae62', '#4f8a5a', { peso: (a, y) => y * y * 0.4, cima: true }); const w = h * h * 0.4;
        for (let j = 0; j < 5; j++) { const a = j * TAU / 5 + g, b = a + 0.62, c = a - 0.62; m.tris([x, h, z, x + Math.cos(b) * 0.09, h + 0.03, z + Math.sin(b) * 0.09, x + Math.cos(a) * 0.12, h + 0.02, z + Math.sin(a) * 0.12, x, h, z, x + Math.cos(a) * 0.12, h + 0.02, z + Math.sin(a) * 0.12, x + Math.cos(c) * 0.09, h + 0.03, z + Math.sin(c) * 0.09], BRANCO, '#f0e4f0', { peso: w, tinge: 1, cima: true }); }
        m.tris([x - 0.03, h + 0.045, z - 0.03, x, h + 0.045, z + 0.04, x + 0.035, h + 0.045, z - 0.02], '#ffd45c', '#ffd45c', { peso: w, cima: true });
      } return m.pronto();
    },
    casinha() { // aldeia ao longe: parede clara, telhado na cor da muda
      const m = new Molde(3), w = 1.1, d = 1.5, h = 1.3; m.caixa(w * 2, h, d * 2, '#fff4e2', '#e0c4b8').caixa(0.34, 0.9, 0.34, '#d8b4a0', '#b88f88', { x: 0.5, y: 1.9, z: -0.6 });
      const W = w * 1.22, D = d * 1.16, t = h + 1.25, e = h - 0.12; m.tris([-W, e, -D, -W, e, D, 0, t, D, -W, e, -D, 0, t, D, 0, t, -D, W, e, D, W, e, -D, 0, t, -D, W, e, D, 0, t, -D, 0, t, D], BRANCO, '#c8b4c8', { tinge: 1 }); m.tris([-w, h, d, w, h, d, 0, t, d, w, h, -d, -w, h, -d, 0, t, -d], '#fff0dc', '#f0d8c4');
      for (const x of [-0.5, 0.5]) m.caixa(0.36, 0.42, 0.06, '#5f6a94', '#5f6a94', { x, y: 0.5, z: d }); return m.pronto();
    },
    vaca() { return new Molde(1.2).bola(0.5, '#fffaf2', '#d8c4c8', { y: 0.72, sx: 1.35, sy: 0.8, sz: 0.75, d: 1, calombo: 0.05 }).bola(0.24, '#8a5a48', '#6a4440', { x: 0.78, y: 0.92, d: 1, calombo: 0 }).bola(0.3, '#8a5a48', '#8a5a48', { x: -0.2, y: 0.88, sy: 0.6, d: 0, z: 0.16 }).cano(0.07, 0.07, 0.45, '#e8d8d0', '#7a5a50', { x: 0.36, z: 0.18, lados: 4 }).cano(0.07, 0.07, 0.45, '#e8d8d0', '#7a5a50', { x: -0.36, z: -0.18, lados: 4 }).cano(0.07, 0.07, 0.45, '#e8d8d0', '#7a5a50', { x: 0.36, z: -0.18, lados: 4 }).cano(0.07, 0.07, 0.45, '#e8d8d0', '#7a5a50', { x: -0.36, z: 0.18, lados: 4 }).pronto(); },
    feno() { return new Molde(1.2).por(new T.CylinderGeometry(0.6, 0.6, 1, 14).rotateZ(Math.PI / 2).translate(0, 0.58, 0), '#f0c46c', '#b9824a').pronto(); },
    bambu(perto) { const m = new Molde(6.4), w = (x, y) => y * y * 0.006, N = 4; for (let j = 0; j < N; j++) { const a = j * 2.4, x = Math.cos(a) * 0.42 * (j ? 1 : 0), z = Math.sin(a) * 0.42 * (j ? 1 : 0), h = 5 + (j * 7 % 5) * 0.34; for (let k = 0; k < (perto ? 4 : 1); k++) { const e = perto ? h / 4 : h; m.cano(0.075, 0.09, e * 0.985, k % 2 ? '#a8cc78' : '#98c06a', '#6f9f58', { x, z, y: k * e, lados: 5, peso: w }); } for (let k = 0; k < (perto ? 3 : 2); k++) { const b = j * 1.7 + k * 2.1; m.bola(0.62 - k * 0.07, BRANCO, SOMBRA, { x: x + Math.cos(b) * 0.36, z: z + Math.sin(b) * 0.36, y: h - 0.2 - k * (perto ? 0.8 : 1.1), sy: 0.5, d: 0, calombo: 0.2, peso: w, tinge: 1 }); } } return m.pronto(); },
    junco() { const m = new Molde(1.4); for (let j = 0; j < 5; j++) { const a = j * 1.9, x = Math.cos(a) * 0.16, z = Math.sin(a) * 0.16, h = 0.95 + (j % 3) * 0.25; m.tris([x - 0.03, 0, z, x + 0.03, 0, z, x * 1.5, h, z * 1.5], BRANCO, '#8f98a8', { peso: (q, y) => y * y * 0.12, tinge: 1, cima: true }); if (j % 2) m.cano(0.045, 0.045, 0.28, '#8a5a3c', '#6d4638', { x: x * 1.4, z: z * 1.4, y: h - 0.2, lados: 5, peso: h * h * 0.12 }); } return m.pronto(); },
    tufo() { const m = new Molde(1); for (let j = 0; j < 9; j++) { const a = j * 0.7, q = 0.3 + (j % 3) * 0.24, x = Math.cos(a) * q, z = Math.sin(a) * q, s = 0.07; m.tris([-Math.sin(a) * s, 0, Math.cos(a) * s, Math.sin(a) * s, 0, -Math.cos(a) * s, x, 0.95 - q * 0.6, z], BRANCO, '#8f88a8', { tinge: 1, cima: true, peso: 0.01 }); } return m.pronto(); },
    cacto() { const m = new Molde(3), b = (x, y, h, r) => m.por(lisa(new T.CapsuleGeometry(r, h - r * 2, 2, 7).toNonIndexed().translate(x, y + h / 2, 0)), BRANCO, SOMBRA, { tinge: 1 }); b(0, -0.2, 2.5, 0.3); b(0.6, 0.9, 1, 0.17); b(-0.58, 0.7, 1.1, 0.17); return m.cano(0.13, 0.13, 0.5, BRANCO, BRANCO, { x: 0, y: 0, lados: 5, tinge: 1 }).bola(0.13, '#ff8f9e', '#ff7f94', { y: 2.45, d: 0 }).pronto(); },
  };
  const DUPLAS = ['palmeira', 'capim', 'flor', 'junco', 'tufo'];

  // ---------- montagem ----------
  let coleta = null; // enquanto o mapa monta o terreno, as árvores de perto vêm para cá em vez de virar malha parada
  let atual = null;

  function construir(cena, m, W, est, perto) {
    let tm = performance.now(); const tempos = {}, marca = k => { const a = performance.now(); tempos[k] = Math.round(a - tm); tm = a; };
    const R0 = W.R0 || 14, q = QUANTO[nivel], alta = nivel === 'alta', grupo = new T.Group(); grupo.name = 'cenario'; cena.add(grupo);
    const por = o => { o.matrixAutoUpdate = false; o.updateMatrix(); o.raycast = () => {}; grupo.add(o); return o; };
    const cerca = W.cerca || [9.2, 9.2], mar = m.mar || W.mar, yMar = W.yMar ?? -0.25;

    // relevo
    const rios = (W.rios || []).map(r => { const c = new T.CatmullRomCurve3(r.pts.map(([x, z, y]) => new T.Vector3(x, y ?? r.y, z))), n = r.n || 48; const ps = c.getSpacedPoints(n), f = r.larg * 2.5 + 4, xs = ps.map(p => p.x), zs = ps.map(p => p.z); return { ...r, ps, curva: c, x0: Math.min(...xs) - f, x1: Math.max(...xs) + f, z0: Math.min(...zs) - f, z1: Math.max(...zs) + f }; });
    // atrás da casa, na câmera de abertura, a serra tem que caber no quadro com céu por cima
    const visao = (est.olhar && Math.atan2(est.olhar[2], est.olhar[0]) * 180 / Math.PI + 180) || 238, picos = (W.picos || []).map((p, j) => { const l = Math.abs(((p.a - visao) % 360 + 540) % 360 - 180), y0 = p.y0 ?? W.fundo ?? 0, topo = (W.topo ?? 13.5) * (0.82 + 0.36 * acaso(j, 77)) * (p.d / 105), h = l < 48 && p.d > 60 && !p.livre ? mix(Math.min(p.h, topo - y0), p.h, pr(34, 48, l)) : p.h; return { ...p, h }; });
    const vale = (x, z, h) => {
      for (const r of rios) { if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue; let d = 1e9, y = 0; for (const p of r.ps) { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) { d = e; y = p.y; } } d = Math.sqrt(d); const b = r.larg / 2; if (d < b * 3.2 + 2) h = mix(y - 0.9, Math.max(h, y + 0.25), pr(b * 0.75, b * 1.25 + 0.6, d)) * 1; if (d < b * 5 + 4) h = mix(Math.min(h, y + 0.5 + d * 0.12), h, pr(b * 1.5, b * 5 + 4, d)); }
      for (const g of W.lagos || []) { const d = Math.hypot(x - g.x, z - g.z) / g.r * (0.86 + ruido(x * 0.12, z * 0.12, 7) * 0.28); if (d < 2) h = d < 1.15 ? mix(g.y - 1.4, g.y + 0.3, pr(0.8, 1.15, d)) : mix(g.y + 0.3, Math.max(h, g.y + 0.3), pr(1.15, 2, d)); }
      return h;
    };
    const pico = (p, x, z) => { const [px, pz] = p.xz || (p.xz = polar(p.a, p.d)), dx = x - px, dz = z - pz, q = dx * dx + dz * dz; if (q > p.r * p.r * 1.8) return -1e3; let d = Math.sqrt(q) / p.r; const a = Math.atan2(dz, dx), s = p.a * 0.7; d *= 1 + 0.16 * Math.sin(a * 3 + s) + 0.1 * Math.sin(a * 5 + s * 2.3); d += (soma(x * 0.09, z * 0.09, 3) - 0.5) * (p.liso ? 0.1 : 0.34); let v = Math.max(0, 1 - d); if (p.cratera && v > p.cratera) v = Math.max(p.cratera - 0.09, 2 * p.cratera - v); if (p.mesa) return (p.y0 ?? W.fundo ?? 0) + p.h * (0.16 * pr(0, 0.22, v) + 0.36 * pr(0.22, 0.32, v) + 0.08 * pr(0.32, 0.45, v) + 0.4 * pr(0.45, 0.54, v)); return (p.y0 ?? W.fundo ?? 0) + p.h * (p.liso ? v * v * (3 - 2 * v) : Math.pow(v, 1.12) * (0.72 + 0.34 * (1 - Math.abs(Math.sin(a * 2.5 + s))) * pr(1, 0.7, v) + 0.34 * pr(0.6, 1, v)) * (0.93 + 0.14 * ruido(x * 0.17, z * 0.17, 5))); };
    const molha = mar ? (x, z) => mar(Math.floor((x + CX) / 2), Math.floor((z + CZ) / 2)) : null;
    const seco = !mar ? () => 1 : (x, z, r) => { // 1 = terra; a margem reta do terreno vai ficando natural ao se afastar
      if (W.reto && r > R0) return molha(x, z) ? 0 : 1; const s = pr(R0, R0 + 14, r), e = 1 + s * 4.6, ox = (ruido(x * 0.11, z * 0.11, 11) - 0.5) * 9 * s, oz = (ruido(x * 0.11, z * 0.11, 12) - 0.5) * 9 * s; 
      let n = 0; for (let j = 0; j < 17; j++) { const a = j * 2.4, d = e * Math.sqrt(j / 17); n += molha(x + ox + Math.cos(a) * d, z + oz + Math.sin(a) * d) ? 0 : 1; } return n / 17;
    };
    const bruta = (x, z) => { const r = Math.hypot(x, z); let h = W.perfil(x, z, r); for (const p of picos) if (!p.ilha) h = Math.max(h, pico(p, x, z)); return vale(x, z, h); }, ilhas = picos.filter(p => p.ilha), comIlha = (x, z, h) => { for (const p of ilhas) h = Math.max(h, pico(p, x, z)); return h; };
    const altura = (x, z) => {
      const r = Math.hypot(x, z), b = W.beira ? W.beira(x, z) : 0; if (r <= R0) return mar && !seco(x, z, r) ? yMar - 1 : b;
      const t = pr(R0, R0 + (W.ombro || 9), r); let h = bruta(x, z);
      if (mar) { const s = seco(x, z, r), k = pr(0.34, 0.62, s); h = mix(yMar - 2.2, Math.max(h, 0.02) * pr(0.5, 1, s) + 0.0, k); return comIlha(x, z, s > 0.6 ? mix(b, h, t) : s < 0.36 ? Math.min(h, yMar - 0.8) : h); }
      return comIlha(x, z, mix(b, h, t));
    };

    marca('nada');
    // cor do chão: manchas, mata, pedra na ladeira, neve no alto, areia na beira
    const C = Object.fromEntries(Object.entries(W.cor).map(([k, v]) => [k, cor(v)])), tmp = new T.Color();
    const corDe = (x, z, h, ladeira, fino) => {
      const r = Math.hypot(x, z), n = soma(x * 0.07, z * 0.07, 21); tmp.copy(C.chao).lerp(C.chao2 || C.chao, pr(0.42, 0.66, n) * 0.85);
      if (C.longe) tmp.lerp(C.longe, pr(24, 60, r) * 0.8);
      if (W.pinta && r > R0 + 3) W.pinta(tmp, x, z, h, r, fino, C);
      if (C.rocha) tmp.lerp(tmp2.copy(C.rocha).lerp(C.rocha2 || C.rocha, ruido(x * 0.13, h * 0.35 + z * 0.13, 23)), pr(W.pedraDe || 0.62, (W.pedraDe || 0.62) + 0.3, ladeira + (n - 0.5) * 0.3));
      if (C.neve && W.neve !== undefined) tmp.lerp(C.neve, pr(-1.6, 1.6, h - W.neve - (soma(x * 0.1, z * 0.1, 25) - 0.5) * 6) * (1 - 0.55 * pr(1.5, 2.6, ladeira)));
      if (C.areia) tmp.lerp(C.areia, 1 - pr(W.praia ? W.praia * 0.45 : 0.1, W.praia || 0.5, h - yMar + (n - 0.5) * 0.4));
      return tmp;
    }, tmp2 = new T.Color();

    // desenho do chão num canvas: cor de cada ponto, trilhas e a sombra embaixo das árvores
    const N = nivel === 'baixa' ? 512 : 1024, G = 97, alt = new Float32Array(G * G), passo = 2 * L / (G - 1); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) alt[j * G + i] = altura(i * passo - L, j * passo - L);
    const lida = (x, z) => { const u = Math.max(0, Math.min(G - 1.001, (x + L) / passo)), v = Math.max(0, Math.min(G - 1.001, (z + L) / passo)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * G + i; return mix(mix(alt[k], alt[k + 1], a), mix(alt[k + G], alt[k + G + 1], a), b); };
    const naGrade = (x, z) => Math.abs(x) < L - 2 && Math.abs(z) < L - 2, rapida = (x, z) => naGrade(x, z) ? lida(x, z) : altura(x, z); // a grade já calculada serve para quase tudo
    const inclina = (x, z) => Math.hypot(lida(x + 1, z) - lida(x - 1, z), lida(x, z + 1) - lida(x, z - 1)) / 2;
    marca('grade');
    const tela = document.createElement('canvas'); tela.width = tela.height = N; const pin = tela.getContext('2d', LEITURA), peq = document.createElement('canvas'), K = nivel === 'baixa' ? 128 : alta ? 256 : 192; peq.width = peq.height = K;
    { const x = peq.getContext('2d', LEITURA), im = x.createImageData(K, K); for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const a = (i + 0.5) / K * 2 * L - L, b = (j + 0.5) / K * 2 * L - L, c = corDe(a, b, lida(a, b), inclina(a, b), true), k = (j * K + i) * 4, h = c.getHex(); im.data[k] = h >> 16; im.data[k + 1] = h >> 8 & 255; im.data[k + 2] = h & 255; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); pin.imageSmoothingQuality = 'high'; pin.drawImage(peq, 0, 0, N, N); }
    marca('tinta');
    const px = v => (v + L) / (2 * L) * N, u1 = N / (2 * L);
    const mancha = (x, z, r, c, op) => { const g = pin.createRadialGradient(px(x), px(z), 0, px(x), px(z), r * u1); g.addColorStop(0, c); g.addColorStop(0.45, c); g.addColorStop(1, c.slice(0, 7) + '00'); pin.globalAlpha = op; pin.fillStyle = g; pin.fillRect(px(x - r), px(z - r), r * 2 * u1, r * 2 * u1); pin.globalAlpha = 1; };
    const trilhas = (W.trilhas || []).map(t => ({ ...t, ps: new T.CatmullRomCurve3(t.pts.map(([x, z]) => new T.Vector3(x, 0, z))).getSpacedPoints(60) }));
    pin.lineCap = pin.lineJoin = 'round';
    for (const t of trilhas) for (const [l, c, op] of [[1.5, t.beira || t.cor, 0.35], [1, t.cor, 0.95], [0.35, t.luz || t.cor, 0.45]]) { pin.globalAlpha = op; pin.strokeStyle = c; pin.lineWidth = t.larg * l * u1; pin.beginPath(); t.ps.forEach((p, j) => pin[j ? 'lineTo' : 'moveTo'](px(p.x), px(p.z))); pin.stroke(); pin.globalAlpha = 1; }
    if (W.toques) for (let j = 0; j < 900; j++) { const a = j * 2.39996, r = 3 + Math.sqrt(j / 900) * 44, x = Math.cos(a) * r, z = Math.sin(a) * r; if (mar && molha(x, z)) continue; pin.globalAlpha = 0.16 + acaso(j) * 0.16; pin.strokeStyle = W.toques[j % W.toques.length]; pin.lineWidth = 0.09 * u1; const X = px(x), Z = px(z), s = (0.25 + acaso(j, 2) * 0.3) * u1; pin.beginPath(); pin.moveTo(X - s, Z - s * 0.5); pin.quadraticCurveTo(X, Z + s * 0.5, X + s, Z - s * 0.5); pin.stroke(); } pin.globalAlpha = 1;

    marca('traços');
    // malha do chão em anéis que vão abrindo; na baixa usa um vértice sim, um não
    const A = alta ? 216 : 144, razao = alta ? 1.045 : 1.06, raios = [R0]; while (raios[raios.length - 1] < LONGE) raios.push(Math.max(raios[raios.length - 1] + 0.7, raios[raios.length - 1] * razao)); if (raios.length % 2 === 0) raios.push(LONGE * 1.03);
    const pos = [], cs = [], ix = [], ixB = [], corda = j => { const a = ((j / A * 72) % 1 - 0.5) * TAU / 72; return Math.cos(TAU / 144) / Math.cos(a); }; // o terreno do mapa é um polígono de 72 lados
    raios.forEach((r, n) => { for (let j = 0; j < A; j++) { const a = j / A * TAU, e = n ? r : mar ? r * corda(j) : r, x = Math.cos(a) * e, z = Math.sin(a) * e; pos.push(x + CX, altura(x, z), z + CZ); } });
    raios.forEach((r, n) => { for (let j = 0; j < A; j++) { const H = (n2, k) => pos[(Math.max(0, Math.min(raios.length - 1, n2)) * A + (k + A) % A) * 3 + 1], i = (n * A + j) * 3, dr = raios[Math.min(raios.length - 1, n + 1)] - raios[Math.max(0, n - 1)], dl = r * TAU / A * 2; corDe(pos[i] - CX, pos[i + 2] - CZ, pos[i + 1], Math.hypot((H(n + 1, j) - H(n - 1, j)) / dr, (H(n, j + 1) - H(n, j - 1)) / dl), false).toArray(cs, cs.length); } }); // inclinação pelos vizinhos da malha
    const tri = (lista, p) => { for (let n = 0; n + p < raios.length; n += p) for (let j = 0; j < A; j += p) { const a = n * A + j, b = n * A + (j + p) % A, c = a + p * A, d = b + p * A; lista.push(a, b, d, a, d, c); } }; tri(ix, 1); tri(ixB, 2);
    const base = pos.length / 3, plano = (x, z) => { pos.push(x + CX, 0, z + CZ); cs.push(C.chao.r, C.chao.g, C.chao.b); return pos.length / 3 - 1; };
    if (!W.pisoProprio) {
      if (mar && Pecas.CENARIO && !W.semRecorte) for (let i = -6; i < 10; i++) for (let k = -6; k < 10; k++) { if (mar(i, k)) continue; const p = Pecas.CENARIO.recorte(i, k), v = p.map(([x, z]) => plano(x - CX, z - CZ)); for (let n = 1; n < v.length - 1; n++) { ix.push(v[0], v[n + 1], v[n]); ixB.push(v[0], v[n + 1], v[n]); } }
      else if (W.piso) W.piso((a, b, c) => { const v = [a, b, c].map(p => plano(p[0] - CX, p[1] - CZ)); ix.push(...v); ixB.push(...v); });
      else { const c = plano(0, 0); for (let j = 0; j < A; j++) ix.push(c, (j + 1) % A, j); for (let j = 0; j < A; j += 2) ixB.push(c, (j + 2) % A, j); }
    }
    const gc = new T.BufferGeometry(); gc.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gc.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); gc.setIndex(ix); gc.computeVertexNormals();
    { const n = gc.attributes.normal; for (let j = 0; j < A; j++) n.setXYZ(j, 0, 1, 0); for (let j = base; j < n.count; j++) n.setXYZ(j, 0, 1, 0); }

    marca('chao');
    // ---------- plantas ----------
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), E = new T.Vector3(), CIMA = new T.Vector3(0, 1, 0), matCopa = material({ nome: 'copa' }), matFolha = material({ nome: 'folha', duplo: true }), mudas = [];
    const longeDe = (ps, x, z, d) => ps.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > d * d);
    const sombras = []; let refaz = false, antes = '', olhou = 0; uCamS.value.copy(U.uCam.value);
    function plantar(tipo, perto2, lista, sombra) { // lista de [x, z, y, tamanho, giro, cor]
      if (!lista.length) return; const [t, neve] = tipo.split('-'), g = MOLDES[t](perto2, !!neve), im = new T.InstancedMesh(g, DUPLAS.includes(t) ? matFolha : matCopa, lista.length);
      lista.forEach(([x, z, y, s, giro, c], j) => { im.setMatrixAt(j, M4.compose(V.set(x + CX, y, z + CZ), Q.setFromAxisAngle(CIMA, giro), Array.isArray(s) ? E.set(...s) : E.setScalar(s))); im.setColorAt(j, tmp.set(c)); });
      im.frustumCulled = false; im.castShadow = !!sombra; if (sombra) { im.customDepthMaterial = matSombra; const alto = g.attributes.pv.array[2]; for (const [x, z, y, s] of lista) sombras.push([x, z, y, alto * (Array.isArray(s) ? s[1] : s)]); im.onBeforeRender = r => { if (refaz) { refaz = false; r.shadowMap.needsUpdate = true; } }; } im.receiveShadow = false; im.userData = { total: lista.length, tipo, perto: !!perto2 }; por(im); mudas.push(im); return im;
    }
    // árvores que o próprio mapa colocou no terreno
    const juntas = {}; for (const [tipo, x, z, s, cores, y = 0] of perto) (juntas[tipo] = juntas[tipo] || []).push([x - CX, z - CZ, y, s, x * 1.7 + z, (cores && cores[Math.floor(acaso(x * 9, z * 7) * cores.length)]) || '#6fae7a']);
    for (const t in juntas) { for (const [x, z, , s] of juntas[t]) mancha(x, z, (t === 'moita' ? 0.9 : 1.7) * s, W.sombra || '#3a4a6a', 0.3); plantar(t, true, juntas[t], true); }
    for (const p of W.plantas || []) {
      const n = Math.round(p.n * (p.fixo ? 1 : q === 0.42 ? 1 : q)), l = [], [r0, r1] = p.r; for (let j = 0; l.length < n && j < n * 14; j++) {
        const a = j * 2.39996 + (p.semente || 0), f = (j * 0.7548776662 + 0.13) % 1, r = p.reto ? r0 + (r1 - r0) * f : Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * Math.pow(f, p.junto || 1.5)), x = Math.cos(a) * r + (acaso(j, 3) - 0.5) * 2, z = Math.sin(a) * r + (acaso(j, 4) - 0.5) * 2;
        if (Math.abs(x) < cerca[0] && Math.abs(z) < cerca[1]) continue; if (W.livre && W.livre(x, z)) continue; if (r < R0 && [...(m.lista || []), m.morador].some(c => c && Math.hypot(c[0] - CX - x, c[1] - CZ - z) < 0.8)) continue;
        if (mar && (r < R0 + 1 ? molha(x + 0.4, z + 0.4) || molha(x - 0.4, z - 0.4) || molha(x + 0.4, z - 0.4) || molha(x - 0.4, z + 0.4) : rapida(x, z) < yMar + 0.35)) continue;
        if (p.mata && soma(x * 0.055, z * 0.055, p.mancha || 31) < p.mata) continue; const h = rapida(x, z), li = naGrade(x, z) ? inclina(x, z) : Math.hypot(altura(x + 0.8, z) - h, altura(x, z + 0.8) - h) / 0.8; if (h < yMar + 0.3 && (mar || W.oceano)) continue; if (li > (p.ladeira || 0.75)) continue; if (p.alto !== undefined && h > p.alto) continue; if (p.baixo !== undefined && h < p.baixo) continue;
        if (!trilhas.every(t => longeDe(t.ps, x, z, t.larg * 0.6 + (p.folga ?? 0.8)))) continue; if (!rios.every(t => longeDe(t.ps, x, z, t.larg * 0.6 + 0.7 + (p.folga ?? 0.8)))) continue;
        if ((W.lagos || []).some(g => Math.hypot(x - g.x, z - g.z) < g.r * 1.2 + 0.5) || (W.vila || []).some(v => Math.hypot(x - v[0], z - v[1]) < 3.4)) continue; if (p.onde && !p.onde(x, z, h, r)) continue;
        const s = mix(p.s[0], p.s[1], acaso(j, 5)); l.push([x, z, h - 0.05 * s, s, acaso(j, 6) * TAU, p.cor[Math.floor(acaso(j, 7) * p.cor.length)]]);
      } const d = a => Math.hypot(a[0], a[1]), corte = p.t === 'copa' ? 40 : 0; // a árvore redonda de perto tem mais gomos que a de longe
      for (const [q2, ls] of corte ? [['meia', l.filter(a => d(a) < corte)], [false, l.filter(a => d(a) >= corte)]] : [[false, l]]) { const im = plantar(p.t, q2, ls, false); if (im) { im.userData.some = p.some; im.userData.perto = false; if (p.chao) im.userData.pe = ls.map(a => [a[0], a[1], p.chao * a[3]]); } }
    }
    if (W.vila) { plantar('casinha', false, W.vila.map(([x, z, giro, s, c]) => [x, z, altura(x, z) - 0.1, s, giro, c]), false).userData.fixo = true; for (const v of W.vila) mancha(v[0], v[1], 3.4 * v[3], W.sombra || '#3a4a6a', 0.3); }
    const mapa = pintura(pin, false); mapa.anisotropy = 4;
    const chao = new T.Mesh(gc, material({ nome: 'chao', chao: { mapa, grao: grao() } })); chao.receiveShadow = true; chao.frustumCulled = false; chao.name = 'chao'; chao.renderOrder = 10; por(chao); // pinta depois da casa, das plantas e da água: o que está coberto nem é calculado

    marca('plantas');
    // ---------- marcos: moinho, farol, igreja, balão... tudo numa malha só ----------
    const molde = new Molde(1); if (W.marcos) { W.marcos(molde, { altura, polar, cor, T }); const g = molde.pronto(); g.translate(CX, 0, CZ); const o = new T.Mesh(g, matCopa); o.frustumCulled = false; por(o); }

    // ---------- água ----------
    const gsA = []; const aguaCor = W.agua || { raso: '#8fd6d8', fundo: '#3f8fc0' }, raso = cor(aguaCor.raso), fundoA = cor(aguaCor.fundo);
    const malhaAgua = (p, c, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(i); gsA.push(g); };
    if ((mar && !m.lagoa) || W.oceano) {
      const p = [], c = [], i = [], An = 72, rs = [0]; for (let r = 3; r < LONGE * 1.03; r = Math.max(r + 1.8, r * 1.11)) rs.push(r); rs.push(LONGE * 1.05);
      rs.forEach((r, n) => { for (let j = 0; j < An; j++) { const a = j / An * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r; p.push(x + CX, yMar, z + CZ); let d = 1; if (W.oceano) d = pr(0.1, 2.2, yMar - rapida(x, z)); else for (let k = 0; k < 8; k++) { const f = r < R0 + 2 ? 1.6 : 2 + r * 0.05, u = x + Math.cos(k * 0.785) * f, w = z + Math.sin(k * 0.785) * f, e = Math.hypot(u, w); if (rapida(u, w) > yMar - 0.1 && e < LONGE) d -= 0.16; } if (!W.oceano) d = mix(1, d, pr(9, 15, r)); /* perto do meio as faces são compridas e a cor viraria raio */ tmp.copy(raso).lerp(fundoA, Math.max(0, d)).toArray(c, c.length); } });
      for (let n = 0; n < rs.length - 1; n++) for (let j = 0; j < An; j++) { const a = n * An + j, b = n * An + (j + 1) % An; i.push(a, b, b + An, a, b + An, a + An); } malhaAgua(p, c, i);
    }
    if (mar && m.lagoa) for (const [i, k] of m.agua || []) { const x = i * 2, z = k * 2, y = yMar; malhaAgua([x, y, z, x + 2.02, y, z, x + 2.02, y, z + 2.02, x, y, z + 2.02], [0, 1, 2, 3].flatMap(() => tmp.copy(raso).lerp(fundoA, 0.4).toArray()), [0, 2, 1, 0, 3, 2]); }
    for (const g of W.lagos || []) { const p = [g.x + CX, g.y, g.z + CZ], c = [...fundoA.toArray()], i = []; for (let j = 0; j < 28; j++) { const a = j / 28 * TAU; p.push(g.x + CX + Math.cos(a) * g.r * 1.35, g.y, g.z + CZ + Math.sin(a) * g.r * 1.35); c.push(...raso.toArray()); i.push(0, (j + 1) % 28 + 1, j + 1); } malhaAgua(p, c, i); }
    for (const r of rios) { const p = [], c = [], i = [], n = r.ps.length - 1; r.ps.forEach((v, j) => { const t = r.curva.getTangentAt(j / n), l = Math.hypot(t.x, t.z) || 1, b = r.larg * 0.62; for (const k of [-1, 0, 1]) { p.push(v.x + CX - t.z / l * b * k, v.y, v.z + CZ + t.x / l * b * k); tmp.copy(k ? raso : fundoA).toArray(c, c.length); } if (j < n) { const a = j * 3; for (const k of [0, 1]) i.push(a + k, a + k + 1, a + k + 4, a + k, a + k + 4, a + k + 3); } }); malhaAgua(p, c, i); }
    if (gsA.length) {
      const mt = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); mt.customProgramCacheKey = () => 'cenario-agua';
      mt.onBeforeCompile = s => {
        Object.assign(s.uniforms, U, { uGrao: { value: grao() }, uBrilho: { value: cor(aguaCor.brilho || '#ffffff') }, uForca: { value: aguaCor.forca ?? 0.5 } });
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${COMUM}\nvarying vec4 vNv; varying vec3 vW;`).replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vNv = nevoa(vW);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vNv; varying vec3 vW; uniform sampler2D uGrao; uniform vec3 uBrilho, uNev, uNevS, uSol; uniform float uT, uForca;').replace('#include <opaque_fragment>', `
vec3 vis = normalize(cameraPosition - vW); float ras = pow(1. - max(vis.y, 0.), 5.), dl = length(cameraPosition - vW);
outgoingLight = mix(outgoingLight, uNev, ras * .5);
float g1 = texture2D(uGrao, vW.xz * vec2(.028, .085) + vec2(uT * .006, uT * .011)).r, g2 = texture2D(uGrao, vW.xz * vec2(.041, .12) - vec2(uT * .009, uT * .006)).r;
float on = g1 + g2; outgoingLight *= 1. + (on - 1.) * .22;
float ris = smoothstep(1.16, 1.25, on) * (1. - smoothstep(1.27, 1.4, on)) * smoothstep(.5, .6, texture2D(uGrao, vW.xz * vec2(.06, .035) + vec2(uT * .004, 0.)).r); vec3 meio = normalize(vis + normalize(uSol));
outgoingLight += uBrilho * ris * uForca * (.34 + 1.1 * pow(max(meio.y, 0.), 40.)) * (1. - smoothstep(50., 125., dl));
outgoingLight = mix(outgoingLight, vNv.rgb, vNv.a);
#include <opaque_fragment>`);
      };
      const o = new T.Mesh(T.mergeGeometries(gsA), mt); o.frustumCulled = false; o.name = 'agua'; o.renderOrder = 5; por(o);
    }

    marca('agua');
    const mexe = [];
    if (mar && Pecas.CENARIO && Pecas.CENARIO.costa && !W.semRecorte) { // duas faixas de espuma na margem, uma perto e outra mais solta
      const v = [], ls = Pecas.CENARIO.costa(m).filter(c => !c[6]); for (const [x1, z1, x2, z2, nx, nz] of ls) { const l = Math.hypot(x2 - x1, z2 - z1) || 1, ux = (x2 - x1) / l * 0.09, uz = (z2 - z1) / l * 0.09; for (const [a, b] of [[0.06, 0.27], [0.55, 0.63]]) { const P = [[x1 - ux + nx * a, z1 - uz + nz * a], [x2 + ux + nx * a, z2 + uz + nz * a], [x2 + ux + nx * b, z2 + uz + nz * b], [x1 - ux + nx * b, z1 - uz + nz * b]]; for (const k of [0, 1, 2, 0, 2, 3]) v.push(P[k][0], yMar + 0.02, P[k][1]); } }
      if (v.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: aguaCor.espuma || '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide })); o.renderOrder = 1; o.frustumCulled = false; por(o); mexe.push(t => { o.material.opacity = (aguaCor.forca ?? 0.5) * (0.85 + Math.sin(t * 1.1) * 0.3); }); }
    }
    if (W.extra) { const f = W.extra({ cena: grupo, est, m, por, T, altura, polar, C: Pecas.CENARIO || {}, U }); if (f) mexe.push(f); }

    // ---------- céu ----------
    const paradas = (W.ceu || m.ceu).split(',').map(s => { const [c, p] = s.trim().split(/\s+/); return [parseFloat(p) / 100, c]; });
    const faixaCeu = document.createElement('canvas'); faixaCeu.width = 2; faixaCeu.height = 128; const xCeu = faixaCeu.getContext('2d', LEITURA); { const x = xCeu, g = x.createLinearGradient(0, 0, 0, 128); for (const [p, c] of paradas) g.addColorStop(p, c); x.fillStyle = g; x.fillRect(0, 0, 2, 128); }
    const doCeu = p => { for (let j = 1; j < paradas.length; j++) if (p <= paradas[j][0]) return cor(paradas[j - 1][1]).lerp(cor(paradas[j][1]), (p - paradas[j - 1][0]) / (paradas[j][0] - paradas[j - 1][0])); return cor(paradas[paradas.length - 1][1]); };
    const sol = W.astro ? new T.Vector3(...polar(W.astro.a, 1), 0).set(polar(W.astro.a, 1)[0], Math.tan(W.astro.alto * Math.PI / 180), polar(W.astro.a, 1)[1]).normalize() : new T.Vector3(...(m.sol[2] || est.sol.de)).normalize();
    U.uNev.value.copy(W.bruma ? cor(W.bruma) : doCeu(0.86)); U.uNevS.value.copy(W.brumaSol ? cor(W.brumaSol) : doCeu(1)); U.uNevP.value.set(...(W.neblina || [26, 95, 34])); U.uSol.value.copy(sol); { const l = (m.sol && m.sol[2]) || est.sol.de || [-10, 13, 9]; U.uLuz.value.set(l[0], Math.hypot(l[0], l[2]) * 0.45, l[2]).normalize(); U.uFace.value = W.face ?? ((W.picos || []).some(p => !p.liso && !p.ilha) ? 1 : 0.45); }
    const tc = pintura(xCeu).pronta(); tc.generateMipmaps = false; tc.minFilter = T.LinearFilter;
    const FIM = 'vec3 dv = mat3(viewMatrix) * position; gl_Position = projectionMatrix * vec4(dv * 50., 1.); gl_Position.z = gl_Position.w * .99999;';
    const ceu = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: true, uniforms: { uCeu: { value: tc }, uNev: U.uNev, uNevS: U.uNevS, uSol: U.uSol, uAstro: { value: cor(W.astro ? W.astro.cor : '#fff4d8') }, uTam: { value: W.astro ? Math.cos(W.astro.tam * Math.PI / 180) : 2 }, uHalo: { value: W.astro ? W.astro.halo ?? 0.55 : 0.4 } },
      vertexShader: `varying vec3 vD; void main() { vD = position; ${FIM} }`,
      fragmentShader: `uniform sampler2D uCeu; uniform vec3 uNev, uNevS, uSol, uAstro; uniform float uTam, uHalo; varying vec3 vD;
void main() { vec3 d = normalize(vD); float h = max(d.y, 0.), s = pow(max(0., dot(normalize(d.xz + 1e-5), normalize(uSol.xz))), 5.), a = max(0., dot(d, uSol));
  vec3 c = texture2D(uCeu, vec2(.5, pow(clamp(h / .8, 0., 1.), .62))).rgb, n = mix(uNev, uNevS, s * .75); c = mix(n, c, smoothstep(0., .13, d.y) * step(.0005, c.r + c.g + c.b));
  c += uAstro * (pow(a, 90.) * .55 + pow(a, 9.) * .22) * uHalo * smoothstep(-.06, .05, d.y); c = mix(c, uAstro, smoothstep(uTam - .0005, uTam + .0004, a) * smoothstep(-.02, .0, d.y));
  gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}` })); ceu.name = 'ceu'; ceu.renderOrder = 20; /* por último entre os opacos, só onde sobrou céu */ ceu.frustumCulled = false; por(ceu);
    if (W.estrelas) {
      const p = [], c = []; for (let j = 0; j < W.estrelas * q; j++) { const via = W.via && j % 2, h = via ? 0.05 + acaso(j, 1) * 0.9 : Math.pow(acaso(j, 1), 0.8) * 0.96 + 0.03, a = via ? 3.9 + h * 0.9 + (acaso(j, 2) + acaso(j, 8) - 1) * 0.32 : acaso(j, 2) * TAU, r = Math.sqrt(1 - Math.min(0.99, h * h)); p.push(Math.cos(a) * r, h, Math.sin(a) * r); tmp.set(['#ffffff', '#ffe6bc', '#c4d8ff'][j % 3]).multiplyScalar(0.45 + acaso(j, 9) * 0.6); c.push(tmp.r, tmp.g, tmp.b); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      const o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, uniforms: { uT: U.uT }, vertexShader: `uniform float uT; varying vec3 vC; void main() { vC = color * (.75 + .25 * sin(uT * 1.7 + position.x * 91.)) * smoothstep(.02, .16, position.y); ${FIM} gl_PointSize = 1.4 + 2.2 * fract(position.z * 57.3); }`, fragmentShader: 'varying vec3 vC; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC, smoothstep(.5, .2, d));\n#include <colorspace_fragment>\n }' })); o.frustumCulled = false; o.renderOrder = -19; por(o);
    }
    const giros = [];
    if (W.nuvens !== false) { // nuvens pintadas: três desenhos num canvas, em placas viradas para o meio
      const w = W.nuvens || {}, c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d', LEITURA), luz = w.cor || '#ffffff', som = w.base || '#c6d8ee';
      for (let k = 0; k < 4; k++) { const bs = []; for (let j = 0; j < 15; j++) { const u = (j + 0.5) / 15 * 2 - 1, r = (1 - u * u * 0.8) * (26 + acaso(j, k) * 30); bs.push([k * 256 + 128 + u * 92, 176 - r * 0.75 - acaso(j, k + 9) * 34 * (1 - u * u), r]); }
        x.save(); x.beginPath(); x.rect(k * 256 + 2, 0, 252, 190); x.clip(); for (const [dy, a, b] of [[0, som, som], [-7, luz, som]]) for (const [bx, by, r] of bs) { const g = x.createLinearGradient(0, by - r, 0, by + r * 1.1); g.addColorStop(0, a); g.addColorStop(0.45, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.arc(bx, by + dy, r * (dy ? 0.95 : 1), 0, 7); x.fill(); } x.restore();
        x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, 150, 0, 192); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(k * 256, 150, 256, 106); x.globalCompositeOperation = 'source-over'; }
      const t = pintura(x).pronta(), n = w.n ?? 11, p = [], uv = [], id = [], op = [];
      for (let j = 0; j < n; j++) { const a = j / n * TAU + acaso(j, 41) * 0.5, y = (w.y ?? 30) + acaso(j, 42) * (w.dy ?? 26), s = (w.s ?? 26) * (0.7 + acaso(j, 43) * 0.8), d = 138, k = j % 4, ca = Math.cos(a), sa = Math.sin(a), b = p.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(ca * d - sa * u * s, y + v * s, sa * d + ca * u * s); uv.push((k + (u + 1) / 2) / 4, v); } id.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(id);
      const o = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, opacity: w.op ?? 0.92 })); o.position.set(CX, 0, CZ); o.frustumCulled = false; o.renderOrder = -18; por(o); o.matrixAutoUpdate = true; giros.push([o, w.vel ?? 0.0022]);
    }

    const vida = Cenario.vida ? Cenario.vida({ T, U, cena: grupo, por, W, m, est, altura, polar, ruido, acaso, mix, pr, TAU, CX, CZ, material, matCopa, matFolha, Molde, lisa, nivel: () => nivel, quanto: q, COMUM, toque }) : null;

    // teto de triângulos por nível: quem paga a conta é a quantidade de plantas de longe, nunca o relevo
    const TETO = { baixa: 22e3, media: 57e3, alta: 13e4 }, conta = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
    function qualidade() {
      const b = nivel === 'baixa'; gc.setIndex(b ? ixB : ix); let fixos = (perto && perto.gasto) || 0, soltas = 0;
      // na baixa ficam só os quatro grupos de longe que mais aparecem
      const longe = mudas.filter(i => !i.userData.fixo && !i.userData.perto && !i.userData.some).sort((x, y) => conta(y.geometry) * y.userData.total - conta(x.geometry) * x.userData.total);
      for (const i of mudas) { const d = i.userData; i.visible = !(b && (d.some || longe.indexOf(i) > 3)); d.quer = d.fixo || d.perto ? d.total : d.total * (b ? 0.42 : 1); if (i.visible) { const t = conta(i.geometry) * d.quer; if (d.fixo || d.perto) fixos += t; else soltas += t; } }
      grupo.traverse(o => { if (o.isMesh && !mudas.includes(o) && o.geometry) fixos += conta(o.geometry) * (o.isInstancedMesh ? o.count : 1); });
      const f = Math.min(1, Math.max(0.3, (TETO[nivel] - fixos) / Math.max(1, soltas)));
      for (const i of mudas) { const d = i.userData; i.count = d.fixo || d.perto ? d.total : Math.ceil(d.quer * f); }
    }
    qualidade(); for (const i of mudas) if (i.visible && i.userData.pe) for (const [x, z, r] of i.userData.pe.slice(0, i.count)) if (Math.abs(x) < L && Math.abs(z) < L) mancha(x, z, r, W.sombra || '#3a4a6a', 0.32); // sombra no pé só de quem aparece
    mapa.pronta();
    marca('resto');
    // rede de segurança: se um shader do cenário não compilar neste aparelho, troca por um material simples; sem o céu aparece o degradê da página
    let olhadas = 0; chao.onBeforeRender = R => {
      if (olhadas++ > 90 || R.getContext().isContextLost()) return;
      grupo.traverse(o => { const p = o.material && !o.trocado && R.properties.get(o.material).currentProgram; if (!p || !p.diagnostics || p.diagnostics.runnable) return; o.trocado = true; Cenario.trocas++;
        requestAnimationFrame(() => { if (o === ceu || o.isPoints || o.material.transparent || o.material.isShaderMaterial) o.visible = false; else o.material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); }); });
    };
    return { tempos,
      altura: (x, z) => altura(x - CX, z - CZ), qualidade, grupo,
      quadro(t, cam) { U.uT.value = t; U.uCam.value.copy(cam.position);
        if (sombras.length && Math.abs(t - olhou) > 0.4) { olhou = t; let k = ''; for (const [x, z, y, h] of sombras) k += (tetoDe(x, z, cam.position) - y) / h > 0.55 ? 1 : 0; if (k !== antes) { antes = k; uCamS.value.copy(cam.position); refaz = true; } }
        for (const [o, v] of giros) o.rotation.y = t * v; for (const f of mexe) f(t, cam); if (vida) vida(t, cam); },
    };
  }

  // ---------- desce de nível sozinho quando o aparelho não acompanha ----------
  function vigia(rebaixar) {
    let ini = 0, n = 0, ruins = 0, ant = 0; const t0 = performance.now();
    return () => {
      const a = performance.now(); if (document.hidden || a - ant > 500 || a - t0 < 5000) { ini = a; n = 0; ant = a; return; } ant = a; n++;
      if (a - ini > 2500) { const f = n * 1000 / (a - ini); ini = a; n = 0; ruins = f < 38 ? ruins + 1 : 0; if (ruins >= 2) { ruins = 0; rebaixar(f); } }
    };
  }

  const Cenario = window.Cenario = {
    MUNDOS: {}, trocas: 0, get nivel() { return nivel; }, L, LONGE, ruido, soma, acaso, pr, mix, polar, MOLDES, Molde,
    mundo: m => (m && (m.mundo || Cenario.MUNDOS[m.id])) || null,
    // capa de paisagem no menu: a foto, se existe em mapas/ (lista mantida por testes/cenario_lista_capas.py), ou um desenho com as cores do lugar
    CAPAS: 'cais cidade'.split(' '),
    capa(m) {
      const ceu = `linear-gradient(${m.ceu})`; if (Cenario.CAPAS.includes(m.id)) return `url(mapas/${m.id}.jpg),${ceu}`;
      const W = Cenario.mundo(m) || {}, c = W.cor || {}, perto = c.chao || (m.hemi && m.hemi[1]) || '#7fae6a', meio = '#' + cor(c.longe || perto).lerp(cor('#4a3f78'), 0.22).getHexString(), fundo = '#' + cor(c.rocha || c.longe || perto).lerp(cor(W.bruma || '#c8c4e4'), 0.55).getHexString(), agua = m.mar && W.agua && W.agua.fundo;
      const morro = (x, y, l, a, k) => `radial-gradient(${l}% ${a}% at ${x}% ${y}%,${k} 99%,transparent 100%)`;
      return [agua && `linear-gradient(transparent 82%,${agua} 82.5%)`, morro(50, 128, 125, 62, perto), morro(14, 108, 48, 56, meio), morro(88, 112, 56, 58, meio), morro(38, 104, 30, 68, fundo), morro(72, 106, 36, 62, fundo), ceu].filter(Boolean).join(',');
    },
    // mapas.js pergunta antes de desenhar cada árvore: true = já foi guardada aqui, com vento
    junta(tipo, x, z, s, cores, y) { if (!coleta) return false; coleta.push([tipo, x, z, s, cores, y]); return true; },
    get coletando() { return !!coleta; },
    coletar(sim) { if (sim) coleta = []; else { const c = coleta || []; coleta = null; return c; } },
    montar(cena, m, est, perto) {
      const W = Cenario.mundo(m); atual = construir(cena, m, W, est, perto);
      const olha = pedido ? null : vigia(() => { if (nivel === 'baixa') return; nivel = nivel === 'alta' ? 'media' : 'baixa'; atual.qualidade(); if (nivel === 'baixa') { try { localStorage.setItem(GUARDA, JSON.stringify({ quando: Date.now() })); } catch {} dispatchEvent(new Event('resize')); } });
      return (t, cam) => { atual.quadro(t, cam); if (olha) olha(); };
    },
    // o modo livre sem mapa: mantém a luz, o poste e o morador do estilo, e ganha o mundo do campo
    livre(est) {
      const W = Cenario.MUNDOS.livre || Cenario.MUNDOS.campo, P = Pecas.PAISAGEM, m = { id: 'livre', mundo: W, dia: false, sol: [], ceu: '#2c2a63 0%,#6d4488 38%,#d86f7f 70%,#ffab73 100%', lista: [...P.arvores, ...P.moitas, ...P.pedras], morador: P.boneco }; let perto = [];
      return { ...est, longe: 330, olhar: [0.62, 0.3, 1], cenario(o) { Cenario.coletar(true); est.cenario(o); perto = Cenario.coletar(false); }, animar: cena => Cenario.montar(cena, m, est, perto) };
    },
    trocar(n) { nivel = n; if (atual) atual.qualidade(); },
    get tempos() { return atual && atual.tempos; },
    altura: (x, z) => atual ? atual.altura(x, z) : 0,
    nitidez: () => nivel === 'baixa' ? 1.25 : 2, // teto do pixelRatio
  };
})();
