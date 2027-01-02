// O que faltava à beira da estrada: a Ponte Caída de verdade, e as coisas de quem morava no caminho (cruz de beira de estrada,
// capelinha, porteira, quiosque do pesqueiro, galinheiro, horta). ONDE cada uma está vem do gerador do mapa (`campo`).
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, folha = K.folha, folhaDupla = K.folhaDupla, galho = K.galho, acaso = K.acaso, PI = Math.PI, reg = Malhas.regUrbana;
  var CONC = 0x8f8a7d, CONC2 = 0x7b7669, ASF = 0x3f3e3a, FERRO = 0x6e4a34, MAD = 0x7a6144, MAD2 = 0x5c4730, CAL = 0xc9c3b0, PALHA = 0x8d7a4e, PALHA2 = 0x75643e;
  var VELHO = { tom: 0.16, escala: 1.2, umido: 1.2, corUmida: 0x4f523a, forcaUmida: 0.5, oc: 0.6, forca: 0.65 }, RURAL = { tom: 0.12, escala: 0.6, umido: 0.35, corUmida: 0x5d5a3c, forcaUmida: 0.45, oc: 0.35, forca: 0.6, chao: true };
  function em(o, x, y, z, rx, ry, rz, fn) { K.transformar(o, x, y, z, rx || 0, ry || 0, rz || 0); fn(); K.semTransformar(o); }

  // Um pedaço de tabuleiro de z0 a z1 (12 m de largura): asfalto, laje, três longarinas, guarda-corpo e, na ponta partida, os vergalhões.
  function tabuleiro(o, z0, z1, L, quebra, torto) {
    var i, s, n = L ? 1 : 4, w = 12 / n, k;
    for (i = 0; i < n; i++) { // a beira partida é em dentes: cada faixa acaba num ponto
      var x0 = -6 + i * w, f = quebra ? z1 - (L ? 0.8 : [0.2, 1.7, 0.7, 2.4][i]) : z1;
      cl(o, x0, -0.06, z0, x0 + w, 0.02, f - 0.35, ASF, 4 + 16); cl(o, x0, -0.55, z0, x0 + w, -0.06, f, CONC, 63 - 4 - 32); if (!L) cl(o, x0, -0.06, f - 0.35, x0 + w, -0.02, f, CONC2, 4);
      if (quebra && !L) for (k = 0; k < 5; k++) { var x = x0 + 0.3 + k * 0.6, a = acaso(i * 7 + k); galho(o, [[x, -0.2, f - 0.1, 0.018], [x + (a - 0.5) * 0.2, -0.24 - a * 0.1, f + 0.4 + a * 0.4, 0.016], [x + (a - 0.5) * 0.7, -0.5 - a * 0.7, f + 0.7 + a * 0.7, 0.012]], 4, FERRO); }
    }
    for (i = -1; i <= 1; i++) cl(o, i * 4 - 0.32, -1.5, z0, i * 4 + 0.32, -0.55, z1 - (quebra ? 1.1 : 0), CONC2, 63 - 4);
    if (!L) { for (i = 0; i < Math.floor((z1 - z0) / 4); i++) cl(o, -0.08, 0.02, z0 + 0.6 + i * 4, 0.08, 0.026, z0 + 2.6 + i * 4, 0xb49a4c, 4); }
    for (s = -1; s <= 1; s += 2) { // guarda-corpo: um lado perdeu o último lance
      var fim = z1 - (quebra ? (s > 0 ? 4.4 : 1.6) : 0); cl(o, s * 5.9 - 0.14, 0.72, z0, s * 5.9 + 0.14, 0.94, fim, CONC, 63); cl(o, s * 5.9 - 0.2, -0.06, z0, s * 5.9 + 0.2, 0.2, z1 - (quebra ? 1 : 0), CONC, 63 - 8);
      if (!L) for (k = z0 + 0.4; k < fim; k += 1.9) cl(o, s * 5.9 - 0.1, 0.2, k, s * 5.9 + 0.1, 0.72, k + 0.24, CONC2, 1 + 2 + 16 + 32);
    }
  }
  function carro(o, L) { // o que ficou pendurado: sedã de frente para o rio
    var C = 0x8c3f34; cl(o, -0.85, 0.35, -2.1, 0.85, 0.85, 2.1, C, 63); K.perfil(o, [-1.3, 0.85, 1.0, 0.85, 0.5, 1.42, -0.85, 1.42], -0.74, 0.74, 'x', 0x2b3236, C); if (L) return;
    [[-0.78, -1.35], [0.78, -1.35], [-0.78, 1.35], [0.78, 1.35]].forEach(function (r) { cil(o, r[0] - 0.1, 0.33, r[1], 0.33, 0.33, 0.2, 10, 0x1d1d1c, 'x', 3); }); cl(o, -0.8, 0.6, 2.1, -0.45, 0.76, 2.13, 0xd8d2b4, 16); cl(o, 0.45, 0.6, 2.1, 0.8, 0.76, 2.13, 0xd8d2b4, 16);
  }
  // 0 = cabeceira (a origem na pista, +Z para o vão); 1 = o meio: dois pilares e o tabuleiro tombado (a origem no leito); 2 = cabeceira com o carro pendurado
  reg('ponte-caida', 3, function (o, v, L) {
    var i, s, H = 9.4; o.variacao = 0.04;
    if (v !== 1) {
      tabuleiro(o, -5, 9.5, L, true); cl(o, -6.2, -7, 1.2, 6.2, -0.5, 2.6, CONC2, 63 - 4 - 8); for (s = -1; s <= 1; s += 2) cl(o, s * 5.7 - 0.5, -7, -4, s * 5.7 + 0.5, -0.5, 1.3, CONC2, 63 - 4 - 8);
      if (v === 2) em(o, 1.9, 0.42, 7.2, 0.52, 0.18, 0, function () { carro(o, L); }); return;
    }
    for (i = 0; i < 2; i++) { var z = i ? 5.4 : -5.8, h = i ? H - 2.6 : H; for (s = -1; s <= 1; s += 2) { cil(o, s * 3.2, -2, z, 0.62, 0.58, h + 2, L ? 6 : 12, CONC, 'y', i ? 2 : 0); if (!L) cil(o, s * 3.2, -2, z, 1.25, 1.1, 2.6, 10, CONC2, 'y', 2); }
      if (!i) cl(o, -5.4, h, z - 0.7, 5.4, h + 0.9, z + 0.7, CONC, 63); else if (!L) for (s = -1; s <= 1; s += 2) for (var k = 0; k < 6; k++) { var a = k * PI / 3; galho(o, [[s * 3.2 + Math.cos(a) * 0.4, h - 0.1, z + Math.sin(a) * 0.4, 0.02], [s * 3.2 + Math.cos(a) * 0.5, h + 0.5 + acaso(k + s) * 0.5, z + Math.sin(a) * 0.6, 0.016]], 4, FERRO); } }
    em(o, -0.4, 2.9, 0.2, 0.62, 0.05, 0.06, function () { tabuleiro(o, -7.4, 7.4, L, true); }); // caiu inteiro, encostado no pilar de lá
    if (!L) { cl(o, 3.6, -1, 8.2, 6.4, 0.7, 10.4, CONC2, 63 - 8); cl(o, -5.2, -1, -9.2, -3.4, 0.5, -7.8, CONC, 63 - 8); }
  }, VELHO, function (v) {
    if (v === 1) return [['o', -3.2, -5.8, 0.7, -2, 10.3, 'pedra'], ['o', 3.2, -5.8, 0.7, -2, 10.3, 'pedra'], ['o', -3.2, 5.4, 0.7, -2, 6.8, 'pedra'], ['o', 3.2, 5.4, 0.7, -2, 6.8, 'pedra'], ['c', -0.4, -4.4, 6.2, 2.2, -2, 3.2, 'pedra'], ['c', -0.4, 2, 6.2, 4, 1, 6, 'pedra']];
    var r = [['c', 0, 1.6, 6, 6.6, -1.5, 0.02, 'pedra'], ['c', -5.9, 1.4, 0.2, 6.4, 0, 0.94, 'pedra'], ['c', 5.9, 0, 0.2, 5, 0, 0.94, 'pedra'], ['c', 0, 1.9, 6.2, 0.7, -7, -0.5, 'pedra'], ['c', 0, 8.3, 6, 0.08, 0, 1.1, 'arame', { f: true }]]; // ninguém passa da beira
    if (v === 2) r.push(['c', 1.9, 6.6, 1, 1.8, 0, 1.6, 'metal']); return r;
  }, 1);

  // Cruz de beira de estrada, com flor de pano e um nome que o tempo levou
  reg('cruz-estrada', 2, function (o, v, L) {
    o.variacao = 0.05; cl(o, -0.045, -0.2, -0.045, 0.045, v ? 0.95 : 1.15, 0.045, CAL, 63 - 8); cl(o, -0.3, v ? 0.6 : 0.76, -0.04, 0.3, v ? 0.69 : 0.85, 0.04, CAL, 63); if (L) return;
    for (var i = 0; i < 7; i++) { var a = i * PI * 2 / 7; K.bolha(o, Math.cos(a) * 0.13, (v ? 0.64 : 0.8) + Math.sin(a) * 0.13, 0.06, 0.045, 0.045, 0.03, 5, [0xa8483c, 0xc9a23c, 0x7d6a9a][i % 3], 0.1, i); }
    cl(o, -0.35, -0.1, 0.12, 0.35, 0.1, 0.5, CONC2, 63 - 8); cil(o, -0.18, 0.1, 0.3, 0.04, 0.05, 0.13, 7, 0x8a4a35, 'y', 2); cil(o, 0.16, 0.1, 0.28, 0.025, 0.025, 0.1, 6, 0xd9d4c0, 'y', 2);
  }, RURAL, function () { return [['o', 0, 0, 0.12, -0.2, 1.1, 'madeira']]; }, 1);

  // Capelinha: dois metros de alvenaria caiada, telhadinho de duas águas e o santo que alguém levou
  reg('capelinha', 1, function (o, v, L) {
    var i; o.variacao = 0.05; cl(o, -0.8, -0.3, -0.7, 0.8, 0.35, 0.7, CONC, 63 - 8); cl(o, -0.65, 0.35, -0.6, 0.65, 1.7, -0.45, CAL, 63 - 8); cl(o, -0.65, 0.35, -0.45, -0.5, 1.7, 0.55, CAL, 63 - 8); cl(o, 0.5, 0.35, -0.45, 0.65, 1.7, 0.55, CAL, 63 - 8);
    folha(o, [-0.65, 1.7, -0.6, 0.65, 1.7, -0.6, 0, 2.25, -0.6], CAL, 0, 0, -1); folhaDupla(o, [-0.65, 1.7, 0.5, 0.65, 1.7, 0.5, 0, 2.25, 0.5], CAL, 0, 0, 1);
    for (i = -1; i <= 1; i += 2) folhaDupla(o, [i * 0.82, 1.6, -0.75, i * 0.82, 1.6, 0.75, 0, 2.34, 0.75, 0, 2.34, -0.75], 0x9a5a3e, i * 0.6, 0.7, 0); if (L) return;
    cl(o, -0.03, 2.3, 0.4, 0.03, 2.75, 0.46, MAD2, 63); cl(o, -0.14, 2.52, 0.4, 0.14, 2.58, 0.46, MAD2, 63); cl(o, -0.5, 0.35, -0.45, 0.5, 0.8, -0.05, 0x5f7f92, 63 - 8); cl(o, -0.5, 0.35, -0.44, 0.5, 1.7, -0.43, 0x6f8fa2, 16);
    for (i = 0; i < 5; i++) cil(o, -0.36 + i * 0.18, 0.8, -0.2 + (i % 2) * 0.06, 0.025, 0.03, 0.05 + acaso(i) * 0.09, 6, 0xddd6bd, 'y', 2); cil(o, 0.3, 0.35, 0.3, 0.07, 0.09, 0.18, 8, 0x8a4a35, 'y', 0); galho(o, [[0.3, 0.5, 0.3, 0.012], [0.36, 0.8, 0.34, 0.008]], 4, 0x6b6a3a);
  }, RURAL, function () { return [['c', 0, 0, 0.8, 0.7, -0.3, 0.4, 'pedra'], ['c', 0, -0.5, 0.65, 0.12, 0.3, 2.2, 'pedra'], ['c', -0.58, 0, 0.1, 0.6, 0.3, 1.9, 'pedra'], ['c', 0.58, 0, 0.1, 0.6, 0.3, 1.9, 'pedra']]; }, 1);

  // Porteira de fazenda: 0 fechada, 1 aberta contra a cerca
  reg('porteira', 2, function (o, v, L) {
    var i, s; o.variacao = 0.06; for (s = -1; s <= 1; s += 2) cil(o, s * 2.1, -0.4, 0, 0.13, 0.11, 2.3, L ? 5 : 8, MAD2, 'y', 2); cl(o, -2.5, 2.5, -0.06, 2.5, 2.72, 0.06, MAD, 63); for (s = -1; s <= 1; s += 2) cl(o, s * 2.1 - 0.07, 1.8, -0.07, s * 2.1 + 0.07, 2.5, 0.07, MAD2, 63 - 4);
    em(o, -1.98, 0, 0, 0, v ? -1.75 : 0.04, 0, function () { for (i = 0; i < 5; i += L ? 2 : 1) cl(o, 0, 0.25 + i * 0.27, -0.03, 3.9, 0.38 + i * 0.27, 0.03, i % 2 ? MAD : 0x857052, L ? 48 : 63); for (i = 0; i < (L ? 0 : 2); i++) cl(o, 0.05 + i * 3.7, 0.2, 0.03, 0.17 + i * 3.7, 1.52, 0.07, MAD2, 63); if (!L) barra(o, 0.1, 0.3, 0.05, 3.8, 1.42, 0.05, 0.1, 0.04, MAD2); });
  }, RURAL, function (v) { var r = [['o', -2.1, 0, 0.16, -0.4, 2.6, 'madeira'], ['o', 2.1, 0, 0.16, -0.4, 2.6, 'madeira']]; r.push(v ? ['c', -2.3, -1.9, 0.1, 1.9, 0, 1.6, 'madeira'] : ['c', 0, 0, 1.95, 0.1, 0, 1.6, 'madeira']); return r; }, 1);

  // Quiosque de palha do pesqueiro: seco, redondo, com o balcão em volta e o quadro de preços
  reg('quiosque', 1, function (o, v, L) {
    var n = L ? 7 : 12, i, k, a, b; o.variacao = 0.08; cil(o, 0, -0.5, 0, 2.6, 2.5, 0.66, n, CONC, 'y', 2);
    for (i = 0; i < 6; i++) { a = i * PI / 3 + 0.2; cil(o, Math.cos(a) * 2.1, 0.1, Math.sin(a) * 2.1, 0.09, 0.08, 2.3, L ? 4 : 6, MAD2, 'y', 0); }
    var n0 = o.n.length; for (k = 0; k < (L ? 1 : 3); k++) for (i = 0; i < n; i++) { a = i * 2 * PI / n; b = (i + 1) * 2 * PI / n; var r0 = L ? 3.2 : 3.2 - k * 1.05, r1 = L ? 0.1 : Math.max(0.1, 1.95 - k * 1.0), y0 = 2.15 + (3.2 - r0) * 0.62, y1 = y0 + (r0 - r1) * 0.66, f = 1 + (acaso(i + k * 13) - 0.5) * 0.06;
      folhaDupla(o, [Math.cos(a) * r0 * f, y0 - acaso(i + k * 5) * 0.14, Math.sin(a) * r0 * f, Math.cos(b) * r0, y0 - acaso(i + 1 + k * 5) * 0.14, Math.sin(b) * r0, Math.cos(b) * r1, y1, Math.sin(b) * r1, Math.cos(a) * r1, y1, Math.sin(a) * r1], (i + k) % 3 ? PALHA : PALHA2, Math.cos((a + b) / 2) * 0.5, 0.8, Math.sin((a + b) / 2) * 0.5); } K.superficie(o, n0, 1.5);
    for (i = 0; i < 4; i++) { a = i * PI / 3 + 0.2; b = a + PI / 3; barra(o, Math.cos(a) * 2.1, 1.05, Math.sin(a) * 2.1, Math.cos(b) * 2.1, 1.05, Math.sin(b) * 2.1, 0.4, 0.06, MAD); if (!L) for (k = 0; k < 5; k++) { var t = (k + 0.5) / 5; cl(o, Math.cos(a) * 2.1 * (1 - t) + Math.cos(b) * 2.1 * t - 0.12, 0.16, Math.sin(a) * 2.1 * (1 - t) + Math.sin(b) * 2.1 * t - 0.03, Math.cos(a) * 2.1 * (1 - t) + Math.cos(b) * 2.1 * t + 0.12, 1.02, Math.sin(a) * 2.1 * (1 - t) + Math.sin(b) * 2.1 * t + 0.03, k % 2 ? MAD : 0x86704e, 63 - 8); } }
    if (L) return; for (i = 0; i < 3; i++) cil(o, -0.6 + i * 0.5, 0.16, 0.2 - i * 0.3, 0.17, 0.15, 0.55, 7, MAD2, 'y', 2); cl(o, 1.0, 1.4, 1.86, 1.9, 2.0, 1.9, 0x2d3a33, 63); cil(o, -0.9, 1.08, 1.75, 0.05, 0.05, 0.22, 6, 0x5b7a52, 'y', 2); cil(o, -0.6, 1.08, 1.9, 0.05, 0.05, 0.22, 6, 0x7a5a32, 'y', 2);
  }, RURAL, function () { var r = [['o', 0, 0, 2.5, -0.5, 0.16, 'pedra']], i; for (i = 0; i < 6; i++) { var a = i * PI / 3 + 0.2; r.push(['o', Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0.12, 0, 2.4, 'madeira']); if (i < 4) { var b = a + PI / 6; r.push(['c', Math.cos(b) * 1.82, Math.sin(b) * 1.82, 1.0, 0.2, 0.1, 1.08, 'madeira', { r: PI / 2 - b }]); } } return r; }, 1);

  // Galinheiro de ripas com a porta aberta e o poleiro vazio
  reg('galinheiro', 1, function (o, v, L) {
    var i, s; o.variacao = 0.08; for (i = 0; i < 4; i++) cl(o, (i & 1 ? 1.2 : -1.3), -0.3, (i & 2 ? 0.8 : -0.9), (i & 1 ? 1.3 : -1.2), i & 2 ? 1.5 : 1.85, (i & 2 ? 0.9 : -0.8), MAD2, 63 - 8);
    folhaDupla(o, [-1.55, 1.84, -1.15, 1.55, 1.9, -1.15, 1.55, 1.45, 1.15, -1.55, 1.42, 1.15], 0x8a8d8a, 0, 1, 0.2); cl(o, -1.25, 0.3, -0.88, 1.25, 1.8, -0.83, L ? 0x5e4d38 : MAD, 63 - 8); if (L) { for (s = -1; s <= 1; s += 2) cl(o, s * 1.25 - 0.02, 0.3, -0.85, s * 1.25 + 0.02, 1.5, 0.85, 0x6a5840, 63); return; }
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 8; i++) cl(o, s * 1.25 - 0.02, 0.05 + acaso(i + s * 9) * 0.1, -0.8 + i * 0.22, s * 1.25 + 0.02, 1.62 - i * 0.03, -0.68 + i * 0.22, i % 3 ? MAD : 0x8a7452, 63 - 8); for (i = 0; i < 6; i++) if (i !== 3 && i !== 4) cl(o, -1.15 + i * 0.42, 0.05, 0.82, -1.03 + i * 0.42, 1.46, 0.86, i % 2 ? MAD : 0x86704e, 63 - 8);
    barra(o, -1.2, 0.85, -0.3, 1.2, 0.85, -0.3, 0.05, 0.05, MAD2); cl(o, -1.1, 0.0, -0.75, 0.2, 0.35, -0.35, 0x86704e, 63 - 8); em(o, 0.62, 0.05, 0.9, 0, -1.1, 0, function () { cl(o, 0, 0, -0.02, 0.8, 1.35, 0.02, 0x86704e, 63); });
  }, RURAL, function () { return [['c', 0, -0.85, 1.3, 0.08, -0.3, 1.8, 'madeira'], ['c', -1.25, 0, 0.08, 0.9, -0.3, 1.6, 'madeira'], ['c', 1.25, 0, 0.08, 0.9, -0.3, 1.6, 'madeira'], ['c', -0.7, 0.85, 0.5, 0.06, -0.3, 1.5, 'madeira']]; }, 1);

  // Horta de três canteiros: couve passada, tomateiro na estaca, terra seca
  reg('horta', 1, function (o, v, L) {
    var i, k, j; o.variacao = 0.1; for (i = 0; i < 3; i++) { k = i * 1.25 - 1.25; K.perfil(o, [k - 0.45, -0.05, k + 0.45, -0.05, k + 0.3, 0.16, k - 0.3, 0.16], -1.9, 1.9, 'z', 0x5a4431, 0x4e3b2a); }
    if (L) { cl(o, -0.03, 0.35, -1.6, 0.03, 1.28, 1.5, 0x6d7038, 1 + 2); return; } for (i = 0; i < 3; i++) for (k = 0; k < 6; k++) { var x = i * 1.25 - 1.25 + (acaso(i * 9 + k) - 0.5) * 0.2, z = -1.6 + k * 0.62;
      if (i === 1) { barra(o, x, 0.1, z, x + 0.05, 1.25, z, 0.03, 0.03, MAD); for (j = 0; j < 4; j++) folhaDupla(o, [x, 0.3 + j * 0.22, z, x + 0.2 * (j % 2 ? 1 : -1), 0.36 + j * 0.22, z + 0.12, x + 0.1 * (j % 2 ? 1 : -1), 0.44 + j * 0.22, z - 0.1], 0x6d7038, 0, 0.7, 0.7); }
      else for (j = 0; j < 5; j++) { var a = j * 1.256 + k, c = Math.cos(a), s = Math.sin(a); folhaDupla(o, [x, 0.15, z, x + c * 0.2 - s * 0.08, 0.34, z + s * 0.2 + c * 0.08, x + c * 0.34, 0.26, z + s * 0.34, x + c * 0.2 + s * 0.08, 0.34, z + s * 0.2 - c * 0.08], j % 2 ? 0x5e6e3a : 0x73793f, 0, 1, 0); } }
  }, RURAL, function () { return []; }, 1);
})();

// O porta-malas dos carros parados abrindo à vista. Enquanto se vasculha, a tampa (ou as duas folhas de trás) sai da malha
// do cenário e gira aqui, em malhas próprias; no fim ela volta para lá já aberta, ou fechada, se a busca parou no meio.
// Não custa nada fora desse segundo: são no máximo três desenhos a mais, e só um carro por vez.
//
//   CarrosAbertos.abrir(r) / .fechar(r)     r = recipiente de 45-cenario com `partes` (Malhas.partesDoCarro)
var CarrosAbertos = (function () {
  var A = { r: null, k: 0, quer: 0, fim: 0, malhas: [] }, _m = new THREE.Matrix4(), _g = new THREE.Matrix4();
  function som(tom) { if (typeof Som !== 'undefined') Som.tocar('porta-carro', 0.75, A.r.x, A.r.z, { tom: tom }); }
  /** A forma com a tinta deste carro e o pé escurecido, como em 45-cenario `copiar`. */
  function pintada(g, r) {
    var n = g.clone(), p = n.attributes.position.array, q = n.attributes.normal.array, c = n.attributes.color.array, T = r.tinta, i;
    for (i = 0; i < p.length; i += 3) {
      var s = (p[i + 1] + 0.1) * 1.6, tom = s < 1 ? 0.72 + 0.28 * Math.max(0, s) : 1, l = q[i] * q[i] + q[i + 1] * q[i + 1] + q[i + 2] * q[i + 2], t = T && l > 42 && l < 56;
      c[i] *= tom * (t ? T[0] : 1); c[i + 1] *= tom * (t ? T[1] : 1); c[i + 2] *= tom * (t ? T[2] : 1);
    }
    return n;
  }
  function limpar() { A.malhas.forEach(function (m) { Palco.cena.remove(m); m.geometry.dispose(); }); A.malhas.length = 0; A.r = null; A.k = A.quer = A.fim = 0; }
  function montar(r) {
    var P = r.partes; A.r = r; A.k = 0; A.fim = 0;
    [{ g: P.vao }].concat(P.tampas).forEach(function (t) {
      var m = new THREE.Mesh(pintada(t.g, r), Malhas.material('cenario')); m.name = 'carro-abrindo'; m.matrixAutoUpdate = false; m.receiveShadow = true; m.userData.semSombra = true; m.userData.t = t.eixo ? t : null;
      Palco.cena.add(m); A.malhas.push(m);
    });
    por(); Cenario.segurar(r, true);
  }
  function por() {
    var k = A.k * A.k * (3 - 2 * A.k), i;
    for (i = 0; i < A.malhas.length; i++) {
      var m = A.malhas[i], t = m.userData.t; m.matrix.copy(A.r.m);
      if (t) { // a segunda folha sai um pouco depois da primeira
        var a = t.ang * (t.lado < 0 ? Math.max(0, k * 1.25 - 0.25) : t.lado ? Math.min(1, k * 1.25) : k); _m.makeTranslation(t.x, t.y, t.z); if (t.eixo === 'x') _g.makeRotationX(a); else _g.makeRotationY(a); _m.multiply(_g); _g.makeTranslation(-t.x, -t.y, -t.z); _m.multiply(_g); m.matrix.multiply(_m);
      }
      m.matrixWorldNeedsUpdate = true;
    }
  }
  function abrir(r) {
    if (!r || !r.partes || !r.partes.tampas.length || r.aberto || !r.obra) return;
    if (A.r && A.r !== r) { if (A.r.obra) Cenario.segurar(A.r, false); limpar(); }
    if (!A.r) montar(r);
    A.quer = 1; A.fim = 0; som(1);
  }
  /** No fim da busca o carro já consta como aberto, e a tampa não desce. */
  function fechar(r) { if (A.r && A.r === r && !r.aberto) A.quer = 0; }
  Sistemas.registrar({
    nome: 'carros-abertos', ordem: 98, novaPartida: function () { if (A.r) { if (A.r.obra) Cenario.segurar(A.r, false); limpar(); } },
    atualizar: function (dt) {
      var r = A.r; if (!r) return;
      if (!r.obra) { limpar(); return; }                                      // o pedaço foi embora
      if (r.aberto && A.k === 1 || A.fim) { // a malha do cenário já tem a forma certa? Só então esta some
        if (r.meio) { Cenario.segurar(r, false); A.fim = 1; } else if (!Cenario.assentando(r.obra) && ++A.fim > 2) limpar();
        return;
      }
      if (r.aberto) A.quer = 1;
      if (A.k !== A.quer) { A.k = A.quer ? Math.min(1, A.k + dt / 0.75) : Math.max(0, A.k - dt / 0.5); por(); if (!A.k) { som(0.86); A.fim = 1; } }
    },
  });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.carrosAbertos = function () { return [A.r ? A.r.id : '', A.k, A.malhas.length]; };
  return { abrir: abrir, fechar: fechar, get aberto() { return A.r ? A.k : -1; }, get malhas() { return A.malhas; } };
})();

// O que a cheia deixou de pé dentro d'água: a árvore morta que o açude e a represa cobriram, a canoa no fundo raso e a cerca
// que entra pela água adentro. Lugares no mapa.json (`objetos`); na represa, as árvores vão na mesma chamada da multidão (89).
(function () {
  var K = Malhas.kit, galho = K.galho, folha = K.folha, acaso = K.acaso, PI = Math.PI, SECA = 0x8f887a, LIMO = 0x4b4a38, MORTA = { tom: 0.16, escala: 0.5, umido: 1.5, corUmida: 0x3f4030, forcaUmida: 0.75, oc: 0 };
  /** Tronco morto de pé, sem folha, galhos quebrados. `alto` da base (no lodo) à ponta; `L` = de longe. */
  K.arvoreMorta = function (o, s, alto, L) {
    var i, k, n = L ? 4 : 7, P = [], tx = (acaso(s) - 0.5) * 0.9, tz = (acaso(s + 1) - 0.5) * 0.9, r = 0.15 + alto * 0.018, lados = L ? 4 : 7;
    for (i = 0; i < n; i++) { k = i / (n - 1); P.push([tx * k * k + (acaso(s * 3 + i) - 0.5) * 0.16 * k, alto * k - 0.2, tz * k * k + (acaso(s * 5 + i) - 0.5) * 0.16 * k, r * (1 - k * 0.78) * (i ? 1 : 1.35)]); }
    galho(o, P, lados, SECA, { suave: L ? 0 : 0.9, tampas: 2, corTampa: 0xa79b82 });
    for (i = 0; i < (L ? 3 : 6); i++) {
      k = 0.4 + 0.52 * (i + acaso(s * 7 + i) * 0.7) / (L ? 3 : 6); var j = Math.min(n - 2, Math.floor(k * (n - 1))), f = k * (n - 1) - j, A = P[j], B = P[j + 1], x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, z = A[2] + (B[2] - A[2]) * f;
      var a = i * 2.4 + acaso(s * 11 + i) * 1.2, c = (0.5 + acaso(s * 13 + i) * 1.1) * (1.15 - k * 0.6) * alto * 0.2, q = r * (1 - k * 0.78) * 0.55, sobe = 0.35 + acaso(s * 17 + i) * 0.6, sa = Math.sin(a), ca = Math.cos(a);
      if (L) { galho(o, [[x, y, z, q], [x + sa * c, y + c * sobe, z + ca * c, q * 0.3]], 3, SECA); continue; }
      galho(o, [[x, y, z, q], [x + sa * c * 0.45, y + c * sobe * 0.3, z + ca * c * 0.45, q * 0.75], [x + sa * c * 0.8, y + c * sobe * 0.85, z + ca * c * 0.75, q * 0.5], [x + sa * c, y + c * sobe * 1.35, z + ca * c * 0.9, q * 0.22]], 5, SECA, { suave: 0.9 });
      if (c > 0.5) galho(o, [[x + sa * c * 0.6, y + c * sobe * 0.5, z + ca * c * 0.6, q * 0.5], [x + sa * c * 0.9 + ca * 0.2, y + c * sobe * 0.5 + 0.12, z + ca * c * 0.9 - sa * 0.25, q * 0.18]], 4, SECA);
    }
  };
  Malhas.regUrbana('arvore-afogada', 3, function (o, v, L) { o.variacao = 0.06; K.arvoreMorta(o, 5 + v * 31, 4.6 + v * 0.9, L); }, MORTA, function () { return [['o', 0, 0, 0.24, -1, 5, 'madeira']]; }, 1);
  Malhas.regUrbana('canoa-afundada', 1, function (o, v, L) { // de tábua, com a popa no lodo e a proa para fora
    var C = 0x7c6a4c, D = 0x54462f, i, n = L ? 5 : 9, A = []; o.variacao = 0.06; K.transformar(o, 0, 0.42, 0, -0.17, 0, 0.13);
    for (i = 0; i < n; i++) { var t = i / (n - 1) * 2 - 1, w = 0.44 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.7) + 0.02; A.push([t * 1.9, w, 0.1 * t * t, 0.34 + 0.16 * t * t]); } // z, meia largura, fundo, borda
    for (i = 0; i < n - 1; i++) for (var s = -1; s <= 1; s += 2) {
      var a = A[i], b = A[i + 1], P = [s * a[1] * 0.62, a[2], a[0], s * b[1] * 0.62, b[2], b[0], s * b[1], b[3], b[0], s * a[1], a[3], a[0]]; folha(o, P, C, s, -0.3, 0); folha(o, P, D, -s, 0.3, 0);
      P = [0, a[2], a[0], 0, b[2], b[0], s * b[1] * 0.62, b[2], b[0], s * a[1] * 0.62, a[2], a[0]]; folha(o, P, D, 0, 1, 0);
      if (!L) K.barra(o, s * a[1], a[3], a[0], s * b[1], b[3], b[0], 0.045, 0.03, 0x8f7c5a);
    }
    for (i = -1; i <= 1; i += 2) K.cl(o, -0.36, 0.25, i * 0.75 - 0.1, 0.36, 0.28, i * 0.75 + 0.1, 0x86734f); K.semTransformar(o);
  }, { tom: 0.16, escala: 0.4, umido: 0.75, corUmida: 0x3f4030, forcaUmida: 0.75, oc: 0.2, forca: 0.5 }, function () { return [['c', 0, 0, 0.42, 1.8, -0.5, 1.1, 'madeira']]; }, 1);
  Malhas.regUrbana('cerca-afogada', 1, function (o, v, L) { // cinco mourões ao longo de X: o primeiro na beira, o último só com a ponta de fora
    var i, k, T = []; o.variacao = 0.06;
    for (i = 0; i < 5; i++) { var x = i * 2.1, t = (acaso(i * 3 + 2) - 0.5) * 0.34, u = (acaso(i * 5 + 1) - 0.5) * 0.3, h = 1.5 - i * 0.05; galho(o, [[x, -0.9, 0, 0.085], [x + t * 0.5, h * 0.5, u * 0.5, 0.075], [x + t, h, u, 0.065]], L ? 4 : 6, i % 2 ? 0x84795f : SECA, { suave: 0.9, tampas: 2, corTampa: 0xa0937a }); T.push([x + t, h, u]); }
    if (!L) for (k = 0; k < 2; k++) for (i = 0; i < 4; i++) { var a = T[i], b = T[i + 1], y = 0.12 + k * 0.42, solto = k && i === 2; if (solto) { galho(o, [[a[0], a[1] - y, a[2], 0.009], [a[0] + 0.5, a[1] - y - 0.5, a[2] + 0.2, 0.009], [a[0] + 0.7, a[1] - 1.5, a[2] + 0.3, 0.009]], 3, 0x4a4038); continue; } galho(o, [[a[0], a[1] - y, a[2], 0.009], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - y - 0.1, (a[2] + b[2]) / 2, 0.009], [b[0], b[1] - y, b[2], 0.009]], 3, 0x4a4038); }
  }, { tom: 0.16, escala: 0.4, umido: 0.9, corUmida: 0x3f4030, forcaUmida: 0.75, oc: 0 }, function () { return [0, 1, 2, 3, 4].map(function (i) { return ['o', i * 2.1, 0, 0.1, -1, 1.4, 'madeira']; }); }, 1);
  Malhas.regUrbana('trapiche', 1, function (o, v, L) { // trapiche de pesca: estrado torto sobre estacas, com uma tábua faltando
    var i, s; o.variacao = 0.08; for (i = 0; i < 4; i++) for (s = -1; s <= 1; s += 2) galho(o, [[s * 0.55, -1.9, i * 1.5 + 0.2, 0.07], [s * 0.55 + (acaso(i + s) - 0.5) * 0.08, i % 2 || s > 0 ? 0.28 : 0.75, i * 1.5 + 0.2, 0.06]], L ? 4 : 6, 0x6f6450, { suave: 0.9, tampas: 2, corTampa: 0x988a6c });
    for (s = -1; s <= 1; s += 2) K.barra(o, s * 0.5, 0.2, 0, s * 0.5, 0.16, 4.9, 0.09, 0.12, 0x6a5c44);
    for (i = 0; i < (L ? 5 : 19); i++) { if (!L && (i === 11 || i === 12)) continue; var z = L ? i * 1 : i * 0.265, w = L ? 0.96 : 0.23, g = L ? 0 : (acaso(i * 7) - 0.5) * 0.07; K.transformar(o, (acaso(i * 3) - 0.5) * 0.1, 0.29 - z * 0.008, z + w / 2, (acaso(i * 5) - 0.5) * 0.03, g, (acaso(i * 11) - 0.5) * 0.04); K.cl(o, -0.68, -0.02, -w / 2, 0.68, 0.02, w / 2, i % 3 ? 0x8b7c60 : 0x7a6c52); K.semTransformar(o); }
  }, { tom: 0.16, escala: 0.4, umido: 1.0, corUmida: 0x3f4030, forcaUmida: 0.7, oc: 0.2, forca: 0.5 }, function () { return [['c', 0, 2.5, 0.66, 2.5, -1, 0.31, 'piso']]; }, 1);
})();
