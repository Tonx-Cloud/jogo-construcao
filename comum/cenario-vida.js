// O que se mexe no cenário: bando de pássaros, rajada de folhas, borboletas, neve, fumaça, barco, balão. Quase tudo em doses, com pausas. Carregar depois de cenario.js.
// O movimento é feito na placa de vídeo: aqui só muda posição de grupo e o relógio.
(function () {
  Cenario.vida = function ({ T, U, por, W, m, altura, acaso, mix, pr, TAU, CX, CZ, matCopa, Molde, nivel, quanto, COMUM, toque, pousos = [], toca = null, fora, yMar, Mg, mare }) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const v = W.vida || {}, partes = [], C = new T.Vector3(CX, 0, CZ), tmp = new T.Color(), M4 = new T.Matrix4();
    let sorte = 7; const dado = (a, b) => mix(a, b, acaso(sorte++, Math.floor(performance.now()) & 1023));
    // chama inicio, passo(0 a 1) e fim, com pausa entre uma vez e outra
    function deVezEmQuando({ dur, pausa, primeira, inicio, passo, fim, soMedia }) {
      let comeca = primeira, ate = 0, vivo = false; partes.push((t, cam) => {
        if (!vivo && t >= comeca) { if (comeca + 2 < t) { comeca = t + dado(1, 4); return; } if (soMedia && nivel() === 'baixa') { comeca = t + 30; return; } vivo = true; ate = t + dado(...dur); comeca = t; inicio(t, cam); }
        if (vivo) { const u = (t - comeca) / (ate - comeca); if (u >= 1) { vivo = false; comeca = t + dado(...pausa); fim(); } else passo(u, t, cam); }
      });
    }
    const agora = performance.now() / 1000;
    const direcao = cam => { const f = new T.Vector3(CX - cam.position.x, 0, CZ - cam.position.z); if (f.length() < 5) cam.getWorldDirection(f).setY(0); f.normalize(); return [f, new T.Vector3(-f.z, 0, f.x)]; };
    const noAr = (g, frag, vert, uni, n, extra = {}) => { const o = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, ...uni }, vertexShader: vert, fragmentShader: frag, ...extra }), n); o.frustumCulled = false; return o; };
    const FRAG = 'uniform vec3 uNev; varying vec3 vC; varying vec4 vNv; void main() { gl_FragColor = vec4(mix(vC, vNv.rgb, vNv.a * .8), 1.);\n#include <colorspace_fragment>\n}';

    // ---------- bando ----------
    if (v.passaros !== false) {
      const p = v.passaros || {}, n = p.n || 9, tam = p.tam || 1, asa = [], corpo = [];
      const c1 = tmp.set(p.cor || '#ffffff').toArray(), c2 = tmp.set(p.ponta || '#c9d3e6').toArray(), pos = [], cor = [], ab = [], tri = (a, b, c, k1, k2 = k1, k3 = k1) => { for (const [q, k] of [[a, k1], [b, k2], [c, k3]]) { pos.push(...q); cor.push(...k); ab.push(Math.abs(q[0])); } };
      for (const s of [-1, 1]) { tri([0, 0.03, -0.2], [s * 0.42, 0.03, -0.24], [0, 0.03, 0.12], c1); tri([s * 0.42, 0.03, -0.24], [s * 0.4, 0.03, 0.0], [0, 0.03, 0.12], c1); tri([s * 0.42, 0.03, -0.24], [s * 0.95, 0.03, 0.02], [s * 0.4, 0.03, 0.0], c1, c2, c1); tri([0, 0.09, -0.1], [s * 0.08, 0, 0], [0, 0, -0.42], c1); tri([0, 0.09, -0.1], [s * 0.08, 0, 0], [0, 0.03, 0.34], c1); tri([0, -0.07, 0], [s * 0.08, 0, 0], [0, 0, -0.42], c2); tri([0, 0.03, 0.2], [s * 0.1, 0.02, 0.46], [0, 0.03, 0.38], c2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setAttribute('ab', new T.Float32BufferAttribute(ab, 1));
      const o = noAr(g, FRAG, `${COMUM} attribute vec3 color; attribute float ab; varying vec3 vC; varying vec4 vNv;
void main() { vec3 i = instanceMatrix[3].xyz; float f = i.x * 1.7 + i.z * 2.3, bate = smoothstep(-.35, .25, sin(uT * .8 + f)); vec3 p = position; float w = sin(uT * ${(p.bate || 9).toFixed(1)} + f) * bate + (1. - bate) * .25;
p.y += ab * w * .62 - ab * ab * w * .12; p *= length(instanceMatrix[0].xyz); vec3 q = i + p + vec3(sin(uT * .7 + f) * .5, sin(uT * .9 + f * 1.3) * .45, cos(uT * .6 + f) * .4); vec4 a = modelMatrix * vec4(q, 1.); vNv = nevoa(a.xyz); vC = color; gl_Position = projectionMatrix * viewMatrix * a; }`, {}, n);
      for (let j = 0; j < n; j++) { const k = Math.ceil(j / 2), s = j % 2 ? 1 : -1, e = tam * (0.9 + acaso(j, 61) * 0.25); o.setMatrixAt(j, M4.makeScale(e, e, e).setPosition(s * k * 1.45 * tam + (acaso(j, 62) - 0.5) * 0.9, (acaso(j, 63) - 0.5) * 1.3, k * 1.25 * tam + (acaso(j, 64) - 0.5) * 0.9)); }
      o.visible = false; por(o); o.matrixAutoUpdate = true; let de = new T.Vector3(), ate = new T.Vector3(), curva = 0;
      deVezEmQuando({ dur: p.dur || [15, 22], pausa: p.pausa || [12, 28], primeira: agora + dado(3, 7),
        inicio(t, cam) { // cruza o que a câmera está vendo, do outro lado da casa
          const [f, s] = direcao(cam), R = Math.hypot(cam.position.x - CX, cam.position.z - CZ), d = dado(16, 38), lado = dado(0, 1) > 0.5 ? 1 : -1, larg = (d + R) * 0.85, olhar = new T.Vector3(); cam.getWorldDirection(olhar); const y = Math.max(8.5, Math.min(34, cam.position.y + (d + R) * Math.tan(Math.asin(olhar.y) + dado(0.1, 0.19))));
          de.copy(C).addScaledVector(f, d + dado(-6, 6)).addScaledVector(s, -larg * lado).setY(y); ate.copy(C).addScaledVector(f, d + dado(-4, 12)).addScaledVector(s, larg * lado).setY(y + dado(-2, 4)); curva = dado(-7, 7); o.visible = true; },
        passo(u) { o.position.lerpVectors(de, ate, u); const dx = ate.x - de.x, dz = ate.z - de.z, l = Math.hypot(dx, dz), k = Math.sin(u * Math.PI) * curva, dk = Math.cos(u * Math.PI) * Math.PI * curva; o.position.x += -dz / l * k; o.position.z += dx / l * k; o.rotation.y = Math.atan2(-(dx - dz / l * dk), -(dz + dx / l * dk)); },
        fim() { o.visible = false; } });
    }

    // ---------- rajada de folhas ----------
    if (v.folhas !== false) {
      const p = v.folhas || {}, cores = p.cor || ['#8fc46c', '#c4d86a', '#6fae62'], n = p.n || 34, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.13, 0.065, 0.02, 0, 0, 0, 0.13, 0, 0, -0.13, 0, 0, 0.13, -0.065, 0.02, 0], 3));
      const uF = { uU: { value: 0 }, uDir: { value: new T.Vector3(1, 0, 0) } };
      const o = noAr(g, FRAG, `${COMUM} uniform float uU; uniform vec3 uDir; varying vec3 vC; varying vec4 vNv;
void main() { vec3 i = instanceMatrix[3].xyz; float f = i.x, u = clamp(uU * 1.5 - fract(f * 7.13) * .5, 0., 1.), e = smoothstep(0., .1, u) * (1. - smoothstep(.85, 1., u)), s = uT * (2.2 + fract(f * 3.7) * 2.) + f * 9.;
vec3 p = position * length(instanceMatrix[0].xyz) * e; float c = cos(s), n = sin(s); p.yz = mat2(c, n, -n, c) * p.yz; c = cos(s * .7); n = sin(s * .7); p.xy = mat2(c, n, -n, c) * p.xy;
vec3 lado = vec3(-uDir.z, 0., uDir.x); vec3 q = vec3(4., 0., 4.) + uDir * mix(-19., 19., u) + lado * ((fract(f * 1.618) - .5) * 24. + sin(u * 7. + f * 5.) * 1.4); q.y = i.y + sin(u * 9. + f * 11.) * .9 + u * 1.2;
p *= smoothstep(5., 8., distance(uCam, q)); vec4 a = vec4(q + p, 1.); vNv = nevoa(a.xyz); vC = instanceColor * (.86 + .14 * sin(s)); gl_Position = projectionMatrix * viewMatrix * a; }`, uF, n);
      for (let j = 0; j < n; j++) { const e = (p.tam || 1) * (0.8 + acaso(j, 71) * 0.7); o.setMatrixAt(j, M4.makeScale(e, e, e).setPosition(acaso(j, 72) * 10, 0.7 + acaso(j, 73) ** 1.6 * 5.5, 0)); o.setColorAt(j, tmp.set(cores[j % cores.length])); }
      o.visible = false; por(o); deVezEmQuando({ dur: [6.5, 9.5], pausa: p.pausa || [13, 30], primeira: agora + dado(7, 14),
        inicio(t, cam) { const [, s] = direcao(cam), k = dado(0, 1) > 0.5 ? 1 : -1; uF.uDir.value.copy(s).multiplyScalar(k); uF.uU.value = 0; o.visible = true; },
        passo(u) { uF.uU.value = u; U.uVento.value = 1 + Math.sin(Math.min(1, u * 1.1) * Math.PI) * 1.5; }, fim() { o.visible = false; U.uVento.value = 1; } }); // o capim e as copas sentem a mesma rajada
    }

    // ---------- borboletas ----------
    if (v.borboletas ?? m.dia) {
      const n = 6, g = new T.BufferGeometry(), a = []; for (const s of [-1, 1]) a.push(0, 0, -0.07, s * 0.2, 0, -0.17, s * 0.17, 0, 0.04, 0, 0, -0.07, s * 0.17, 0, 0.04, 0, 0, 0.07, 0, 0, 0, s * 0.17, 0, 0.04, s * 0.12, 0, 0.17); g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
      const uB = { uV: { value: 0 } }, cores = v.borboletaCor || ['#ffd45c', '#ff9db0', '#ffffff', '#ffb067', '#9fc4ff'];
      const o = noAr(g, FRAG, `${COMUM} uniform float uV; varying vec3 vC; varying vec4 vNv;
void main() { vec3 i = instanceMatrix[3].xyz; float f = i.x * 2.4, a0 = f + uT * .13, r = 9.6 + i.z, w = sin(uT * 10. + f * 3.) * 1.05; vec3 p = position * uV; p.y = abs(p.x) * sin(w); p.x *= cos(w); float g = -a0 + sin(uT * .8 + f) * .7, c = cos(g), n = sin(g); p.xz = mat2(c, -n, n, c) * p.xz;
vec3 q = vec3(4. + cos(a0) * r + sin(uT * .9 + f) * .8, 1. + mod(i.x, 3.) * .45 + sin(uT * 1.4 + f * 2.) * .4, 4. + sin(a0) * r + cos(uT * .7 + f) * .6); p *= smoothstep(4., 7., distance(uCam, q)); vNv = vec4(0.); vC = instanceColor * (.85 + .15 * cos(w)); gl_Position = projectionMatrix * viewMatrix * vec4(q + p, 1.); }`, uB, n);
      for (let j = 0; j < n; j++) { o.setMatrixAt(j, M4.makeTranslation(j, 0, acaso(j, 81) * 3)); o.setColorAt(j, tmp.set(cores[j % cores.length])); } o.visible = false; por(o);
      deVezEmQuando({ dur: [18, 30], pausa: [10, 24], primeira: agora + 1, soMedia: true, inicio() { o.visible = true; }, passo(u) { uB.uV.value = pr(0, 0.05, u) * (1 - pr(0.94, 1, u)); }, fim() { o.visible = false; } });
    }

    // ---------- pontos: neve, pétalas, brasas, vaga-lumes, fumaça ----------
    const redondo = 'float d = length(gl_PointCoord - .5) * 2.;', pontos = (n, pos, vert, frag, uni, soma) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: soma ? T.AdditiveBlending : T.NormalBlending, uniforms: { ...U, uEsc: { value: 700 }, ...uni }, vertexShader: vert, fragmentShader: frag + '\n#include <colorspace_fragment>\n}' })); o.frustumCulled = false; por(o); o.onBeforeRender = r => { const c = r.getContext(); o.material.uniforms.uEsc.value = c.drawingBufferHeight; }; return o; };
    if (v.caindo) { // {cor, n, tam, vel, sempre} vel negativa sobe
      const p = v.caindo, n = Math.round((p.n || 220) * quanto), a = []; for (let j = 0; j < n; j++) a.push(acaso(j, 91), acaso(j, 92), acaso(j, 93));
      const u = { uCor: { value: tmp.clone().set(p.cor) }, uF: { value: p.sempre ?? 0 }, uTam: { value: p.tam || 0.12 } };
      const o = pontos(n, a, `uniform float uT, uEsc, uTam, uF; uniform vec3 uCam; varying float vA; void main() { vec3 s = position; float h = fract(s.y - uT * ${((p.vel ?? 1) / 16).toFixed(4)} * (.7 + s.x * .6)); vec3 q = vec3(4. + (s.x - .5) * 46. + sin(uT * .5 + s.z * 40.) * ${(p.onda ?? 1).toFixed(2)}, h * 16. - .4, 4. + (s.z - .5) * 46. + cos(uT * .4 + s.x * 40.) * ${(p.onda ?? 1).toFixed(2)});
vA = step(fract(s.x * 13.7 + s.z * 3.1), uF) * smoothstep(5., 8., distance(uCam, q)) * smoothstep(0., .06, h) * smoothstep(1., .85, h); vec4 v = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v; gl_PointSize = vA > 0. ? min(26., uTam * (.6 + s.z * .8) * uEsc * projectionMatrix[1][1] * .5 / -v.z) : 0.; }`,
        `uniform vec3 uCor; varying float vA; void main() { ${redondo} gl_FragColor = vec4(uCor, vA * smoothstep(1., .45, d) * .92);`, u, p.brilha);
      if (p.sempre === undefined) o.visible = false;
      deVezEmQuando({ dur: p.dur || [14, 24], pausa: p.pausa || [10, 22], primeira: agora + 2, inicio() { o.visible = true; }, passo(x) { u.uF.value = Math.max(p.sempre ?? 0, pr(0, 0.25, x) * (1 - pr(0.75, 1, x))); }, fim() { if (p.sempre === undefined) o.visible = false; } });
    }
    if (v.vagalumes ?? !m.dia) {
      const n = 26, a = []; for (let j = 0; j < n; j++) a.push(j * 2.4, 5.6 + (j * 37 % 60) / 9, j); pontos(n, a, 'uniform float uT, uEsc; varying float vA; void main() { float a = position.x + uT * .05, r = position.y, i = position.z; vec4 v = viewMatrix * vec4(4. + cos(a) * r + sin(uT * .7 + i) * .5, .6 + mod(i, 7.) * .33 + sin(uT * .9 + i * 2.) * .3, 4. + sin(a) * r + cos(uT * .6 + i) * .5, 1.); vA = smoothstep(-.5, .7, sin(uT * .8 + i * 1.9)); gl_Position = projectionMatrix * v; gl_PointSize = .34 * uEsc * projectionMatrix[1][1] * .5 / -v.z; }',
        `uniform vec3 uCor; varying float vA; void main() { ${redondo} gl_FragColor = vec4(uCor * (smoothstep(1., 0., d) * .75 + smoothstep(.35, .1, d)), vA * smoothstep(1., .1, d));`, { uCor: { value: tmp.clone().set(v.luzCor || '#ffd98a') } }, true);
    }
    if (v.fumaca) { // [[x, y, z]] em volta do centro do terreno
      const a = [], K = 9; v.fumaca.forEach(([x, y, z], q) => { for (let j = 0; j < K; j++) a.push(x + CX + (j + q * 0.37) / K, y, z + CZ); }); const forte = v.fumacaTam || 1;
      const o = pontos(a.length / 3, a, `${COMUM} uniform float uEsc; varying float vA; varying vec4 vNv; void main() { float s = fract(position.x * ${(K).toFixed(1)}) ; float i = floor(position.x * 9.); float u = fract(uT * .075 + i / 9.); vec3 q = position + vec3(u * u * 4.2 + sin(uT * .6 + i) * .25 * u, u * 5.5, u * 1.6) * ${forte.toFixed(2)}; vNv = nevoa(q); vec4 v = viewMatrix * vec4(q, 1.); vA = smoothstep(0., .12, u) * pow(1. - u, 1.4); gl_Position = projectionMatrix * v; gl_PointSize = (.5 + u * 2.1) * ${forte.toFixed(2)} * uEsc * projectionMatrix[1][1] * .5 / -v.z; }`,
        `uniform vec3 uCor; varying float vA; varying vec4 vNv; void main() { ${redondo} gl_FragColor = vec4(mix(uCor, vNv.rgb, vNv.a * .7), vA * smoothstep(1., .35, d) * .6);`, { uCor: { value: tmp.clone().set(v.fumacaCor || '#fff6ee') } }); o.renderOrder = 2;
    }

    // ---------- barco e balão ----------
    const inteiro = mo => { const o = new T.Mesh(mo.pronto(), matCopa); o.frustumCulled = false; por(o); o.matrixAutoUpdate = true; return o; };
    // maior pedaço do arco com água funda embaixo do casco inteiro; sem pedaço que preste, sem barco
    const naAgua = b => {
      const y = b.y ?? W.yMar ?? -0.25, esc = b.tam || 1, r = 2.4 * esc + 0.8, n = Math.ceil(Math.abs(b.a1 - b.a0) * Math.PI / 180 * b.d / 0.7), livre = j => {
        const a = mix(b.a0, b.a1, j / n) * Math.PI / 180, x = Math.cos(a) * b.d, z = Math.sin(a) * b.d; if (Math.max(Math.abs(x), Math.abs(z)) < 9.2 + r || (b.evita || []).some(e => Math.hypot(x - e[0], z - e[1]) < e[2] + r)) return false;
        for (let k = 0; k < 13; k++) { const w = k * TAU / 12, q = k < 12 ? r : 0; if (altura(x + Math.cos(w) * q, z + Math.sin(w) * q) > y - 0.45) return false; } return true;
      };
      let de = 0, ate = -1, i = -1; for (let j = 0; j <= n; j++) { if (!livre(j)) i = -1; else { if (i < 0) i = j; if (j - i > ate - de) { de = i; ate = j; } } }
      const f = (ate - de) / n; return f * n * 0.7 < 9 * esc ? null : { ...b, a0: mix(b.a0, b.a1, de / n), a1: mix(b.a0, b.a1, ate / n), dur: Math.max(40, (b.dur || 150) * f) };
    };
    for (const b of (v.barcos || []).map(naAgua).filter(Boolean)) { // {a0, a1 (graus), d, casco, vela, dur, evita: [[x, z, raio]]}: atravessa devagar, dá meia-volta na ponta e volta
      const mo = new Molde(4), c = b.casco || '#d9576c', perfil = [[-2, 0.95], [-1.5, 0], [1.3, 0], [2.3, 1.1]], larg = [0.12, 0.55, 0.55, 0.04], q = []; for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const A = [perfil[j][0], perfil[j][1], larg[j] * s], B = [perfil[j + 1][0], perfil[j + 1][1], larg[j + 1] * s], A2 = [A[0], 0.95 + (j ? 0 : 0), larg[j] * s * 1.35], B2 = [B[0], j === 2 ? 1.1 : 0.95, larg[j + 1] * s * 1.35]; q.push(...(s > 0 ? [...A, ...B, ...B2, ...A, ...B2, ...A2] : [...A, ...B2, ...B, ...A, ...A2, ...B2])); }
      q.push(-2, 0.86, -0.2, -2, 0.86, 0.2, 1.3, 0.86, 0.75, -2, 0.86, -0.2, 1.3, 0.86, 0.75, 1.3, 0.86, -0.75, 1.3, 0.86, -0.75, 1.3, 0.86, 0.75, 2.2, 1, 0); mo.tris(q, c, '#6a4a5c'); mo.cano(0.05, 0.08, 4.4, '#a8785a', '#7a5648', { y: 0.8 });
      const ve = []; for (const [p, k] of [[[[0.14, 1.3], [2.1, 1.4], [0.14, 5]], 0.34], [[[-0.14, 1.4], [-1.7, 1.45], [-0.14, 4.3]], 0.26]]) { const [A, B, D] = p, me = [(A[0] + B[0] + D[0]) / 3, (A[1] + B[1] + D[1]) / 3, k]; const P = x => x.length > 2 ? x : [...x, 0]; for (const [x, y] of [[A, B], [B, D], [D, A]]) { ve.push(...P(x), ...P(y), ...me, ...P(y), ...P(x), me[0], me[1], me[2] - 0.02); } } mo.tris(ve, b.vela || '#fff6e6', b.vela2 || '#f0dcd0');
      const o = inteiro(mo); o.name = 'barco'; const y0 = (b.y ?? W.yMar ?? -0.25) - 0.18, esc = b.tam || 1, dur = b.dur || 150; o.scale.setScalar(esc); const fase = b.fase || 0;
      partes.push(t => { const u = ((t / dur + fase) % 2 + 2) % 2, k = u < 1 ? u : 2 - u, s = k * k * (3 - 2 * k), a = mix(b.a0, b.a1, s) * Math.PI / 180, h = Math.min(0.2, 7 / dur), vira = u < 0.5 || u > 1.5 ? pr(-h, h, u > 1.5 ? u - 2 : u) * 2 - 1 : 1 - pr(1 - h, 1 + h, u) * 2, vai = vira * Math.sign(b.a1 - b.a0); o.position.set(CX + Math.cos(a) * b.d, y0 + Math.sin(t * 0.9 + b.d) * 0.09, CZ + Math.sin(a) * b.d); o.rotation.set(Math.sin(t * 0.8) * 0.05, -a - vai * Math.PI / 2, Math.sin(t * 0.6 + 1) * 0.03); });
    }
    if (v.balao) {
      const mo = new Molde(8), cs = v.balao.cor || ['#e8574c', '#fff0dc'], L2 = 16, pf = [[0.35, 1.7], [1.15, 2.7], [1.95, 4], [2.2, 5.3], [1.75, 6.6], [0.9, 7.3], [0, 7.5]];
      for (let j = 0; j < L2; j++) { const a = j / L2 * TAU, b = (j + 1) / L2 * TAU, t3 = []; for (let k = 0; k < pf.length - 1; k++) { const P = (q, s) => [Math.cos(s) * pf[q][0], pf[q][1], Math.sin(s) * pf[q][0]]; t3.push(...P(k, a), ...P(k + 1, a), ...P(k + 1, b), ...P(k, a), ...P(k + 1, b), ...P(k, b)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(t3, 3)); g.computeVertexNormals(); const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i++) { const w = new T.Vector3(p.getX(i), (p.getY(i) - 5) * 0.8, p.getZ(i)).normalize(); n.setXYZ(i, w.x, w.y, w.z); } mo.por(g, cs[(j >> 1) % cs.length], cs[(j >> 1) % cs.length]); }
      mo.caixa(0.8, 0.6, 0.8, '#b87f4e', '#7a5040'); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mo.caixa(0.04, 1.3, 0.04, '#7a5040', '#7a5040', { x: x * 0.34, z: z * 0.34, y: 0.5 });
      const o = inteiro(mo), b = v.balao; o.visible = false; let a0 = 0, a1 = 0; o.scale.setScalar(b.tam || 1);
      deVezEmQuando({ dur: [70, 95], pausa: [25, 60], primeira: agora + dado(2, 5), inicio(t, cam) { const f = Math.atan2(CZ - cam.position.z, CX - cam.position.x), k = dado(0, 1) > 0.5 ? 1 : -1; a0 = f - k * 0.62; a1 = f + k * 0.62; o.visible = true; }, passo(u, t) { const a = mix(a0, a1, u), d = b.d || 62; o.position.set(CX + Math.cos(a) * d, mix(-8, b.y || 13, pr(0, 0.35, u)) - 16 * pr(0.8, 1, u) + Math.sin(t * 0.5) * 0.3, CZ + Math.sin(a) * d); o.rotation.set(Math.sin(t * 0.7) * 0.03, t * 0.05, Math.cos(t * 0.6) * 0.03); }, fim() { o.visible = false; } });
    }
    for (const p of v.pas || []) { const mo = new Molde(3), f = p.tam || 3; for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = (x, y, z) => [c * x - s * y, s * x + c * y, z]; const q = (x0, y0, x1, y1, z) => [...P(x0, y0, z), ...P(x1, y0, z), ...P(x1, y1, z), ...P(x0, y0, z), ...P(x1, y1, z), ...P(x0, y1, z), ...P(x0, y0, z - 0.03), ...P(x1, y1, z - 0.03), ...P(x1, y0, z - 0.03), ...P(x0, y0, z - 0.03), ...P(x0, y1, z - 0.03), ...P(x1, y1, z - 0.03)]; mo.tris([...q(-0.05, 0, 0.05, f, 0), ...q(0.05, 0.5, 0.55, f, -0.02)], p.cor || '#fff4e2', p.cor || '#fff4e2'); } const o = inteiro(mo); o.position.set(p.x + CX, p.solo ? altura(p.x, p.z) + p.solo : p.y, p.z + CZ); partes.push(t => { o.rotation.set(0, p.ry, t * 0.55); }); }

    // ---------- bichos da beira ---------- só fora da área de construir; um acontecimento por vez, e nada levanta voo com peça na mão (até 40 s, para a live não ficar sem)
    const bi = (Mg && Mg.bichos) || {}, naMao = () => { try { return J.mestre.estado().flutua; } catch { return false; } };
    if (bi.siri && nivel() !== 'baixa') {
      const mo = new Molde(0.4), c = bi.siri, c2 = '#' + new T.Color(c).multiplyScalar(0.62).getHexString(); mo.bola(0.17, c, c2, { y: 0.14, sx: 1.35, sy: 0.62, d: 1, calombo: 0.04 });
      for (const l of [-1, 1]) { mo.bola(0.035, '#fff6ea', '#fff6ea', { x: l * 0.07, y: 0.27, z: 0.12, d: 0, calombo: 0 }).bola(0.02, '#2a2040', '#2a2040', { x: l * 0.07, y: 0.275, z: 0.15, d: 0, calombo: 0 }).bola(0.085, c, c2, { x: l * 0.27, y: 0.15, z: 0.16, sy: 0.75, sz: 1.3, d: 1, calombo: 0.05 }); for (let j = 0; j < 3; j++) { const z = -0.1 + j * 0.09; const T3 = [[0.15, 0.16, -0.025], [0.36, 0.2, 0], [0.15, 0.12, 0.025], [0.34, 0.2, -0.015], [0.44, 0, 0], [0.38, 0.19, 0.02]].map(([a, b, d]) => [l * a, b, z + d]); mo.tris([0, 1, 2, 2, 1, 0, 3, 4, 5, 5, 4, 3].flatMap(q => T3[q]), c2, c2); } }
      const casa = toca;
      if (casa) { const o = new T.Mesh(mo.pronto(), matCopa); o.frustumCulled = false; por(o); o.matrixAutoUpdate = true; o.name = 'siri'; const [x0, z0, ux, uz, esq, dir] = casa; let anda = 0, alvo = 0, espera = 0, sobe = 0, ant = 0; o.rotation.order = 'YXZ'; o.scale.setScalar(bi.tamSiri || 1.15);
        partes.push(t => { const dt = Math.min(0.1, Math.max(0, t - ant)); ant = t; const cheia = mare ? mare() : 0, quer = cheia > 0.35 ? 0.55 : cheia < -0.5 ? -0.12 : 0.12; // a onda vem, ele corre para cima; a onda volta, ele desce atrás
          const ds = Math.max(-0.35 * dt, Math.min(1.1 * dt, quer - sobe)); sobe += ds; let da = 0; if (t > espera) { da = Math.max(-0.55 * dt, Math.min(0.55 * dt, alvo - anda)); anda += da; if (Math.abs(alvo - anda) < 0.01) { espera = t + dado(1.2, 5); alvo = dado(-esq, dir); } }
          const x = x0 + ux * sobe - uz * anda, z = z0 + uz * sobe + ux * anda, mexe = Math.abs(ds) + Math.abs(da) > 0.05 * dt; o.position.set(x + CX, altura(x, z) + 0.01 + (mexe ? Math.abs(Math.sin(t * 17)) * 0.025 : 0), z + CZ); o.rotation.set(0, Math.atan2(-ux, -uz), mexe ? Math.sin(t * 17) * 0.07 : 0); }); }
    }
    // uma ave de verdade: pousada (asa fechada) ou voando, no mesmo desenho; pousa na pedra, olha em volta, dá uma volta no mar e volta
    for (const [n, a] of (nivel() === 'baixa' ? [] : bi.aves || []).entries()) {
      const pos = [], cor = [], ab = [], C3 = c => tmp.set(c).toArray(), tri = (p, k, f = 0) => { for (const [i, q] of p.entries()) { pos.push(...q); cor.push(...(Array.isArray(k[0]) ? k[i] : k)); ab.push(f === 1 ? Math.max(0, Math.abs(q[0]) - 0.07) : f); } };
      const bola = (x, y, z, rx, ry, rz, k1, k2) => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map(q => [p.getX(i + q), p.getY(i + q), p.getZ(i + q)]), l = v.map(q => { const u = Math.max(0, Math.min(1, q[1] * 0.6 + 0.5)); return k2.map((c, m2) => c + (k1[m2] - c) * u); }); tri(v.map(q => [x + q[0] * rx, y + q[1] * ry, z + q[2] * rz]), l); } };
      const dorso = C3(a.dorso), peito = C3(a.peito || '#ffffff'), cab = C3(a.cabeca || a.peito || '#ffffff'), bico = C3(a.bico || '#ffb03c'), pe = C3(a.pe || a.bico || '#ffb03c'), ponta = C3(a.ponta || a.dorso), preto = C3('#2a2040'), som = peito.map(c => c * 0.78);
      bola(0, 0.27, 0, 0.12, 0.13, 0.24, peito, som); bola(0, 0.33, -0.05, 0.1, 0.1, 0.2, dorso, dorso.map(c => c * 0.85)); bola(0, 0.45, 0.19, 0.095, 0.095, 0.1, cab, cab.map(c => c * 0.85)); if (a.rosto) bola(0, 0.45, 0.225, 0.078, 0.07, 0.075, C3(a.rosto), C3(a.rosto));
      const bl = a.bicoAlto || 0.03, bc = a.bicoLongo || 0.17; for (const l of [-1, 1]) { tri([[l * 0.035, 0.44, 0.27], [0, 0.44 + bl, 0.27], [0, 0.425, 0.27 + bc]], bico); tri([[l * 0.035, 0.44, 0.27], [0, 0.425, 0.27 + bc], [0, 0.44 - bl, 0.27]], bico.map(c => c * 0.8)); bola(l * 0.075, 0.475, 0.245, 0.017, 0.02, 0.017, preto, preto);
        tri([[l * 0.05, 0.17, 0.02], [l * 0.075, 0.17, 0.02], [l * 0.06, 0, 0.03]], pe, -1); tri([[l * 0.06, 0.005, -0.02], [l * 0.02, 0.005, 0.09], [l * 0.1, 0.005, 0.09]], pe, -1);
        tri([[l * 0.07, 0.36, 0.1], [l * 0.42, 0.36, 0.12], [l * 0.07, 0.36, -0.13]], dorso, 1); tri([[l * 0.42, 0.36, 0.12], [l * 0.4, 0.36, -0.08], [l * 0.07, 0.36, -0.13]], dorso, 1); tri([[l * 0.42, 0.36, 0.12], [l * 0.85, 0.36, -0.08], [l * 0.4, 0.36, -0.08]], [dorso, ponta, dorso], 1); // borda grossa e lado de baixo: de frente a asa não pode virar um fio
        const R0 = [l * 0.07, 0.36, 0.1], R1 = [l * 0.07, 0.295, 0.09], M0 = [l * 0.42, 0.36, 0.12], M1 = [l * 0.42, 0.31, 0.11], PT = [l * 0.85, 0.36, -0.08], TR = [l * 0.07, 0.36, -0.13], TM = [l * 0.4, 0.36, -0.08]; for (const f of [[R0, R1, M1], [R0, M1, M0], [M0, M1, PT]]) tri(f, dorso.map(c => c * 0.92), 1); for (const f of [[R1, TR, TM], [R1, TM, M1], [M1, TM, PT]]) tri(f, som, 1); }
      const rl = a.rabo || 0.16; tri([[-0.05, 0.29, -0.2], [0.05, 0.29, -0.2], [0.07, 0.27, -0.22 - rl]], ponta); tri([[-0.05, 0.29, -0.2], [0.07, 0.27, -0.22 - rl], [-0.07, 0.27, -0.22 - rl]], ponta);
      const lugar = pousos.filter(p => fora(p[0], p[2]) > 1 && altura(p[0], p[2]) > yMar - 0.45).sort((p, q) => Math.hypot(p[0] - (n ? -11 : 11), p[2] - 7) - Math.hypot(q[0] - (n ? -11 : 11), q[2] - 7))[0]; if (!lugar) continue;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setAttribute('ab', new T.Float32BufferAttribute(ab, 1));
      const u = { uAsa: { value: 0 }, uOlha: { value: 0 } }, o = noAr(g, FRAG, `${COMUM} attribute vec3 color; attribute float ab; uniform float uAsa, uOlha; varying vec3 vC; varying vec4 vNv;
void main() { vec3 p = position; float w = max(ab, 0.), s = sign(p.x), cab = step(.4, p.y) * step(.08, p.z) * step(ab, .001); if (ab < 0.) { p.y = mix(p.y, .17, uAsa); p.z = mix(p.z, p.z - .16, uAsa); }
if (w > 0.) { float b = sin(uT * ${(a.bate || 8).toFixed(1)}) * .75 + .12; vec3 aberta = p + vec3(-s * w * abs(b) * .25, w * b * .9, 0.), fechada = vec3(s * (.115 - w * .06), .33 - w * .06, 0.) + vec3(s * (.02 + (p.y - .36) * .5), -.03 - p.z * .75, p.z * .3 - w * .36); p = mix(fechada, aberta, uAsa); }
float c = cos(uOlha * cab), n = sin(uOlha * cab); p.xz = vec2(p.x, p.z - .19 * cab) * mat2(c, -n, n, c) + vec2(0., .19 * cab); vec4 q = modelMatrix * vec4(p, 1.); vNv = nevoa(q.xyz); vC = color; gl_Position = projectionMatrix * viewMatrix * q; }`, u, 1);
      o.setMatrixAt(0, M4.identity()); por(o); o.matrixAutoUpdate = true; o.name = 'ave'; const P0 = new T.Vector3(lugar[0] + CX, lugar[1], lugar[2] + CZ), giro0 = Math.atan2(20 - P0.x, 26 - P0.z), tam = a.tam || 1; o.scale.setScalar(tam); o.position.copy(P0); o.rotation.y = giro0;
      const L2 = n ? -1 : 1, volta = new T.CatmullRomCurve3([[0, 0, 0], [2 * L2, 1.6, 3], [6 * L2, 3.8, 9], [2 * L2, 5.2, 17], [-9 * L2, 5.4, 18], [-13 * L2, 4.6, 10], [-7 * L2, 3, 4], [-1.6 * L2, 0.9, 1.5]].map(p => new T.Vector3(...p).add(P0)), true, 'centripetal'), V1 = new T.Vector3();
      let sai = agora + 9 + n * 17 + dado(0, 6), voa = 0; const limite = 40, dur = a.dur || 15; partes.push(t => {
        if (!voa && t > sai && (!naMao() || t > sai + limite)) voa = t; if (!voa) { u.uAsa.value = 0; u.uOlha.value = Math.sin(t * 0.7 + n) > 0.2 ? 0.7 * Math.sign(Math.sin(t * 0.23 + n)) : 0; return; }
        const k = (t - voa) / dur; if (k >= 1) { voa = 0; sai = t + dado(22, 45); o.position.copy(P0); o.rotation.set(0, giro0, 0); return; }
        const e = k < 0.5 ? k * k * (3 - 2 * k) * 0.4 + k * 0.6 : k * 0.6 + k * k * (3 - 2 * k) * 0.4; volta.getPointAt(e, o.position); volta.getTangentAt(e, V1); u.uAsa.value = pr(0, 0.03, k) * (1 - pr(0.97, 1, k)); u.uOlha.value = 0; o.rotation.y = Math.atan2(V1.x, V1.z); }); 
    }

    let ant = -1; return (t, cam) => { if (t === ant) return; ant = t; for (const f of partes) f(t, cam); };
  };
})();
