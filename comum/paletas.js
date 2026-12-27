// Paletas de três cores: a primeira é a parede, a segunda o telhado, a terceira o destaque.
// Combinações "Wada N" e valores hex: github.com/mattdesl/dictionary-of-colour-combinations (MIT), a partir de
// "A Dictionary of Color Combinations", de Sanzo Wada. Pesquisa e fontes: pesquisa/cores.md
// MIT License, Copyright (c) 2020 Matt DesLauriers. Permission is hereby granted, free of charge, to any person obtaining a copy of
// this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without
// limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
// persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this
// permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT
// WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
// PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
// WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
// DEALINGS IN THE SOFTWARE.
(function () {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = v => '#' + v.map(n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const q = rgb(b); return hex(rgb(a).map((n, i) => n + (q[i] - n) * t)); };
  const claro = (c, t) => mix(c, '#fff6ea', t), escuro = (c, t) => mix(c, '#221430', t); // tons quentes/arroxeados, como o resto do jogo
  const lum = h => { const [r, g, b] = rgb(h).map(n => (n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  function derivar([p, t, d]) {
    let parede = p, telha = t;
    while (lum(parede) < 0.42) parede = claro(parede, 0.08);
    if (lum(parede) > 0.8) parede = mix(parede, '#f0d0b8', 0.25); // parede quase branca estoura no sol
    if (lum(telha) < 0.025) telha = claro(telha, 0.14); // telhado preto perde o volume
    while (contraste(parede, telha) < 2) telha = escuro(telha, 0.08);
    const viga = mix(escuro(telha, 0.2), '#8d5747', 0.5), porta = contraste(d, parede) < 1.3 ? escuro(d, 0.25) : d;
    const pedra = mix('#a39bb8', telha, 0.2), movel = mix('#b87650', d, 0.2), piso = mix('#c98a5f', d, 0.15);
    return {
      parede, parede2: mix(parede, escuro(d, 0.25), 0.22), empena: mix(parede, d, 0.14), rodape: escuro(viga, 0.1), viga, viga2: escuro(viga, 0.25),
      pedra, pedra2: escuro(pedra, 0.22), pedra3: escuro(pedra, 0.36), piso, piso2: escuro(piso, 0.08), moldura: escuro(viga, 0.15), moldura2: viga,
      porta, porta2: escuro(porta, 0.28), telhas: [telha, claro(telha, 0.08), escuro(telha, 0.1), claro(telha, 0.14)], cumeeira: escuro(telha, 0.24),
      beiral: viga, beiral2: escuro(viga, 0.35), cerca: mix('#b57a5a', viga, 0.35), cerca2: claro(d, 0.2),
      movel, movel2: escuro(movel, 0.25), lencol: claro(p, 0.8), tecido: d, tecido2: telha, vaso: mix('#c8644e', d, 0.35),
      flor: claro(d, 0.2), flor2: claro(p, 0.3),
    };
  }

  // [id, nome, parede, telhado, destaque, número no livro (0 = própria)]
  Pecas.PALETAS = [
    ["mar-e-mel", "Mar e mel", '#f5ecc2', '#064f6e', '#f99d1b', 151],
    ["ardosia-verde", "Ardósia verde", '#fbe6a0', '#112f2c', '#f48067', 166],
    ["lagoa", "Lagoa", '#f5ecc2', '#007190', '#099197', 208],
    ["azul-linho", "Azul e linho", '#a7d4e4', '#064f6e', '#c2ae93', 167],
    ["limao", "Limão no quintal", '#b5decc', '#762c19', '#f8ed43', 173],
    ["noite-brasa", "Marfim e brasa", '#ebd3a2', '#111314', '#d96629', 190],
    ["violeta", "Marfim e violeta", '#ebd3a2', '#4f4086', '#a36752', 214],
    ["bosque", "Bosque", '#f5ecc2', '#437742', '#97acc8', 135],
    ["cereja", "Cereja", '#ffefae', '#a62c37', '#b6bfc1', 228],
    ["oliveira", "Oliveira", '#ffefae', '#555832', '#eea78c', 203],
    ["rosa-antigo", "Rosa antigo", '#e0b3b6', '#793327', '#5a82b3', 231],
    ["concha", "Concha", '#fdd4bd', '#5a82b3', '#eb5324', 194],
    ["canela", "Canela e cacau", '#fdc57e', '#71502f', '#a7d4e4', 234],
    ["hortela", "Hortelã", '#b5decc', '#34454c', '#96d1aa', 202],
    ["bandeirinha", "Festa junina", '#fff200', '#006eb8', '#cc1236', 154],
    ["algodao-doce", "Algodão-doce", '#f9c1ce', '#0093a5', '#a5c8d1', 227],
    ["farol", "Farol", '#f3a257', '#1c4286', '#dd4027', 179],
    ['chale', 'Chalé vermelho', '#c0554a', '#3a2f4f', '#f3e3c3', 0],
    ['turquesa', 'Cal e turquesa', '#fff1dc', '#1f7f86', '#d9576c', 0],
  ].map(([id, nome, a, b, c, n]) => ({ id, nome, origem: n ? `Wada ${n}` : 'própria', cores: [a, b, c], c: derivar([a, b, c]) }));

  // sugestões: nos climas pesou o contraste medido nas fotos; dia, floresta e os acabamentos 4 a 11 são só critério de cor, sem foto
  Pecas.combina = {
    // nos acabamentos 1 a 3 parede, telhado e porta têm cor própria: a paleta só muda móveis, flores e detalhes
    acabamento: [
      Pecas.PALETAS.map(p => p.id), // 0 Madeira
      ['lagoa', 'azul-linho', 'hortela', 'violeta'], // 1 Pedra
      ['cereja', 'ardosia-verde', 'mar-e-mel', 'noite-brasa'], // 2 Oriental
      ['azul-linho', 'farol', 'noite-brasa'], // 3 Ferro
      ['hortela', 'mar-e-mel', 'bosque'], // 4 Tijolinho
      ['lagoa', 'azul-linho', 'algodao-doce'], // 5 Vidro
      ['oliveira', 'canela', 'noite-brasa'], // 6 Medieval
      ['bosque', 'limao', 'oliveira'], // 7 Bambu
      ['canela', 'bosque', 'chale'], // 8 Toras
      ['limao', 'turquesa', 'canela'], // 9 Barro
      ['azul-linho', 'violeta', 'rosa-antigo'], // 10 Mármore
      ['lagoa', 'bandeirinha', 'mar-e-mel', 'turquesa'], // 11 Azulejo
    ],
    clima: {
      noite: ['mar-e-mel', 'ardosia-verde', 'cereja', 'oliveira', 'turquesa'],
      dia: ['bandeirinha', 'turquesa', 'lagoa', 'concha', 'limao'],
      neve: ['noite-brasa', 'chale', 'farol', 'hortela', 'ardosia-verde'],
      deserto: ['noite-brasa', 'chale', 'farol', 'hortela', 'mar-e-mel'],
      praia: ['noite-brasa', 'farol', 'azul-linho', 'mar-e-mel', 'chale'],
      floresta: ['noite-brasa', 'limao', 'rosa-antigo', 'mar-e-mel', 'bandeirinha'],
    },
  };

  Pecas.comPaleta = (est, id) => { const p = Pecas.PALETAS.find(q => q.id === id); return p ? { ...est, c: { ...est.c, ...p.c } } : est; };
  Pecas.contraste = contraste;
})();
