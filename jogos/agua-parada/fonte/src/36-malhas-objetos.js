// Malhas · objetos de cenário: beira de estrada, quintal e mobília. Origem no chão, no centro, e a
// frente (porta do armário, tela da bomba, face da placa) em +Z.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, galho = K.galho, folha = K.folha, moldura = K.moldura, chanfrada = K.chanfrada, acaso = K.acaso;
  var reg = K.registrar;
  var FERRO = { tom: 0.1, escala: 0.5, umido: 0.3, corUmida: COR.ferrugemEscura, forcaUmida: 0.4, ferrugem: 0.34, oc: 0.3, forca: 0.65, chao: true };
  var MOVEL = { tom: 0.09, escala: 0.4, umido: 0.22, corUmida: 0x3d3528, forcaUmida: 0.4, oc: 0.3, forca: 0.75, chao: true };
  function pes(o, x, z, y0, y1, l, cor, fino) { for (var s = -1; s <= 1; s += 2) for (var t = -1; t <= 1; t += 2) K.perfil(o, [s * x - l, t * z - l, s * x + l, t * z - l, s * x + l, t * z + l, s * x - l, t * z + l], y0, y1, 'y', cor, cor, null, fino ? 0 : 1); }

  // ── estrada ──────────────────────────────────────────────────────────────────────────────
  // Poste de luz e fio: 0 inteiro, 1 torto e com o fio arrebentado. Os fios até o próximo poste são
  // o objeto 'fio' (24 m para +Z, a partir dos isoladores).
  reg('poste', 2, function (o, v) {
    var q = v ? 0.09 : 0, C = 0x7d7a70, i, x;
    if (v) K.transformar(o, 0, 0, 0, 0.03, 0, q);
    galho(o, [[0, -0.4, 0, 0.17], [0, 3.2, 0, 0.13], [0, 7.4, 0, 0.095]], 8, C, { tampas: 2, giro: 0.39, suave: 0.6 });
    barra(o, -0.95, 6.75, 0.1, 0.95, 6.75, 0.1, 0.1, 0.11, COR.madeiraEscura);                       // cruzeta
    barra(o, -0.5, 6.7, 0.1, 0, 6.2, 0.08, 0.035, 0.035, COR.metalEscuro); barra(o, 0.5, 6.7, 0.1, 0, 6.2, 0.08, 0.035, 0.035, COR.metalEscuro);
    for (i = -1; i <= 1; i++) { x = i * 0.8; cil(o, x, 6.8, 0.1, 0.045, 0.03, 0.13, 6, 0x5b4238, 'y', 2); }
    galho(o, [[0, 5.5, 0.08, 0.035], [0, 6.0, 0.6, 0.032], [0, 6.12, 1.35, 0.03]], 5, COR.metalEscuro, {});
    K.perfil(o, [1.25, 6.08, 1.85, 6.1, 1.8, 6.18, 1.3, 6.2], -0.12, 0.12, 'x', COR.metal); cl(o, -0.09, 6.05, 1.32, 0.09, 6.09, 1.78, COR.luz, 8);
    cil(o, 0.0, 4.95, -0.33, 0.2, 0.2, 0.62, 8, 0x6a7072, 'y', 3); cl(o, -0.05, 5.1, -0.16, 0.05, 5.4, -0.08, COR.metalEscuro);      // transformador
    if (v) galho(o, [[-0.8, 6.9, 0.1, 0.012], [-0.95, 5.0, 0.6, 0.012], [-1.15, 2.2, 1.0, 0.012], [-1.1, 0.12, 1.5, 0.012], [-0.4, 0.03, 2.3, 0.012]], 3, COR.preto);
  }, { tom: 0.12, escala: 0.8, umido: 0.8, forcaUmida: 0.45, oc: 0.35, forca: 0.6, chao: true });
  reg('fio', 1, function (o) {
    for (var i = -1; i <= 1; i++) { var L = [], k; for (k = 0; k <= 6; k++) { var t = k / 6; L.push([i * 0.8, 6.92 - (1.1 + i * 0.12) * 4 * t * (1 - t), 0.1 + 24 * t, 0.013]); } galho(o, L, 3, 0x232425); }
  }, null);
  // Placa: 0 de indicação (verde), 1 de curva (losango amarelo), 2 enferrujada e torta. Sem texto.
  reg('placa', 3, function (o, v) {
    if (v === 2) K.transformar(o, 0, 0, 0, -0.12, 0.2, 0.14);
    if (v === 1) {
      cil(o, 0, -0.2, 0, 0.035, 0.035, 2.75, 6, COR.metal, 'y', 2);
      folha(o, [0, 1.62, 0.05, 0.45, 2.07, 0.05, 0, 2.52, 0.05, -0.45, 2.07, 0.05], COR.preto, 0, 0, 1); folha(o, [0, 1.66, 0.054, 0.41, 2.07, 0.054, 0, 2.48, 0.054, -0.41, 2.07, 0.054], 0xb8963f, 0, 0, 1);
      folha(o, [0, 1.62, 0.045, 0.45, 2.07, 0.045, 0, 2.52, 0.045, -0.45, 2.07, 0.045], COR.metal, 0, 0, -1);
      folha(o, [-0.1, 1.86, 0.058, -0.03, 1.86, 0.058, -0.03, 2.1, 0.058, -0.1, 2.12, 0.058], COR.preto, 0, 0, 1); folha(o, [-0.1, 2.12, 0.058, -0.03, 2.05, 0.058, 0.1, 2.18, 0.058, 0.05, 2.24, 0.058], COR.preto, 0, 0, 1); folha(o, [0.18, 2.31, 0.058, 0.0, 2.28, 0.058, 0.15, 2.13, 0.058], COR.preto, 0, 0, 1);
      return;
    }
    var s, V = v ? 0x5b6a52 : COR.placa;
    for (s = -1; s <= 1; s += 2) cil(o, s * 0.55, -0.2, 0, 0.04, 0.04, 2.75, 6, COR.metal, 'y', 2);
    cl(o, -0.9, 1.6, 0.045, 0.9, 2.5, 0.07, COR.placaBorda); cl(o, -0.86, 1.64, 0.07, 0.86, 2.46, 0.074, V, 16);
    var B = [[-0.72, 2.2, 0.62, 0.1], [-0.72, 2.0, 0.4, 0.07], [-0.72, 1.8, 0.75, 0.07]], i;
    for (i = 0; i < 3; i++) cl(o, B[i][0], B[i][1], 0.074, B[i][0] + B[i][2], B[i][1] + B[i][3], 0.077, COR.placaBorda, 16);
    folha(o, [0.45, 1.95, 0.077, 0.62, 2.12, 0.077, 0.45, 2.29, 0.077], COR.placaBorda, 0, 0, 1); cl(o, 0.2, 2.08, 0.074, 0.46, 2.16, 0.077, COR.placaBorda, 16);
  }, function (v) { return { tom: 0.1, escala: 0.6, ferrugem: v === 2 ? 0.52 : 0.26, oc: 0.2, forca: 0.5, chao: true }; });
  // Barreira de concreto de 2 m, ao longo de X: 0 inteira, 1 quebrada na ponta com a ferragem à mostra.
  reg('barreira', 2, function (o, v) {
    var P = [-0.3, 0, 0.3, 0, 0.3, 0.09, 0.15, 0.32, 0.09, 0.82, -0.09, 0.82, -0.15, 0.32, -0.3, 0.09], C = COR.concreto, x1 = v ? 0.55 : 1;
    K.perfil(o, P, -1, 0, 'x', C, C, [false], 1); K.perfil(o, P, 0, x1, 'x', C, C, [false], 2);
    if (v) {
      K.perfil(o, [-0.29, 0, 0.29, 0, 0.27, 0.1, 0.14, 0.3, -0.13, 0.34], 0.55, 0.86, 'x', C); K.bolha(o, 1.12, 0.07, 0.22, 0.17, 0.1, 0.14, 5, C, 0.3, 4); K.bolha(o, 0.95, 0.05, -0.38, 0.11, 0.07, 0.1, 5, C, 0.3, 9);
      galho(o, [[0.5, 0.7, 0.03, 0.01], [0.78, 0.74, 0.05, 0.01], [0.95, 0.62, 0.12, 0.01]], 4, COR.ferrugem); galho(o, [[0.5, 0.55, -0.05, 0.01], [0.85, 0.5, -0.06, 0.01]], 4, COR.ferrugem);
    }
    for (var i = 0; i < (v ? 2 : 4); i++) for (var s = -1; s <= 1; s += 2) folha(o, [-0.86 + i * 0.46, 0.45, s * 0.136, -0.66 + i * 0.46, 0.45, s * 0.136, -0.56 + i * 0.46, 0.66, s * 0.111, -0.76 + i * 0.46, 0.66, s * 0.111], i % 2 ? 0xa89a7c : 0x9a6a3c, 0, 0.15, s);     // faixas gastas
  }, { tom: 0.14, escala: 0.5, umido: 0.3, forcaUmida: 0.6, oc: 0.35, forca: 0.65, chao: true });
  // Guard-rail de 4 m ao longo de X, a onda para +Z: 0 inteiro, 1 amassado.
  reg('guard-rail', 2, function (o, v) {
    var XS = [-2, -1, 0, 1, 2], i, k, P = [0.4, 0.0, 0.46, 0.07, 0.55, 0.0, 0.64, 0.07, 0.7, 0.0], D = v ? [0, -0.05, -0.42, -0.2, 0] : [0, 0, 0, 0, 0], Q = v ? [0, 0, -0.14, -0.05, 0] : [0, 0, 0, 0, 0];
    for (i = 0; i < 4; i++) for (k = 0; k < 4; k++) {
      var L = [XS[i], P[k * 2] + Q[i], 0.1 + P[k * 2 + 1] + D[i], XS[i + 1], P[k * 2] + Q[i + 1], 0.1 + P[k * 2 + 1] + D[i + 1], XS[i + 1], P[k * 2 + 2] + Q[i + 1], 0.1 + P[k * 2 + 3] + D[i + 1], XS[i], P[k * 2 + 2] + Q[i], 0.1 + P[k * 2 + 3] + D[i]];
      K.folhaDupla(o, L, 0x8b8f8e, 0, k % 2 ? -0.5 : 0.5, 1);
    }
    for (i = -1; i <= 1; i += 2) { cl(o, i * 1.5 - 0.06, -0.3, -0.06, i * 1.5 + 0.06, 0.74, 0.02, 0x73736d, 63 - 8); cl(o, i * 1.5 - 0.05, 0.42, 0.02, i * 1.5 + 0.05, 0.68, 0.1, COR.metalEscuro, 4 + 8 + 1 + 2); }
  }, FERRO);

  // ── quintal e posto ──────────────────────────────────────────────────────────────────────
  reg('barril', 3, function (o, v) {
    var c = v === 1 ? COR.azulVelho : (v === 2 ? 0x7d7a4c : 0x7a5a48), i, H = [[0.01, 0.29], [0.28, 0.285], [0.305, 0.304], [0.33, 0.285], [0.6, 0.304], [0.625, 0.285], [0.89, 0.296]], L = [];
    for (i = 0; i < H.length; i++) L.push([H[i][0], 0, 0, H[i][1], H[i][1], c, 2]);
    if (v === 2) K.transformar(o, -0.45, 0.295, 0, 0, 0.3, -Math.PI / 2);                              // tombado
    K.torno(o, 'y', 9, L, { tampas: v === 2 ? 1 : 0, suave: 0.8 });
    cil(o, 0, 0.862, 0, 0.283, 0.283, 0.002, 9, v === 2 ? 0x2a2622 : c, 'y', 2); cil(o, 0.15, 0.864, 0.08, 0.035, 0.035, 0.022, 6, COR.metalEscuro, 'y', 2); cil(o, -0.17, 0.864, -0.06, 0.02, 0.02, 0.018, 5, COR.metalEscuro, 'y', 2);
    K.semTransformar(o);
  }, function (v) { return { tom: 0.12, escala: 0.4, umido: 0.3, corUmida: COR.ferrugemEscura, forcaUmida: 0.55, ferrugem: v === 1 ? 0.42 : 0.5, oc: 0.25, forca: 0.6, chao: true }; });
  reg('caixote', 2, function (o, v) {
    var i, k, s, t, h = v ? 0.5 : 0.76, w = v ? 0.5 : 0.38, d = v ? 0.32 : 0.38, C, n = v ? 3 : 4;
    cl(o, -w + 0.02, 0.01, -d + 0.02, w - 0.02, h - 0.02, d - 0.02, 0x2c241a, 63 - 8);                // o escuro atrás das frestas
    for (i = 0; i < n; i++) {                                                                         // ripas
      var y0 = i * h / n + 0.008, y1 = (i + 1) * h / n - 0.008; C = acaso(i * 3 + v) < 0.5 ? COR.madeira : 0x7d6748;
      for (s = -1; s <= 1; s += 2) { folha(o, [-w, y0, s * d, w, y0, s * d, w, y1, s * d, -w, y1, s * d], C, 0, 0, s); folha(o, [s * w, y0, -d, s * w, y0, d, s * w, y1, d, s * w, y1, -d], C, s, 0, 0); }
      if (!(v && i === 1)) folha(o, [-w, h, -d + i * 2 * d / n + 0.008, w, h, -d + i * 2 * d / n + 0.008, w, h, -d + (i + 1) * 2 * d / n - 0.008, -w, h, -d + (i + 1) * 2 * d / n - 0.008], C, 0, 1, 0);
    }
    for (s = -1; s <= 1; s += 2) for (t = -1; t <= 1; t += 2) { cl(o, s * w - 0.035, 0, t * d - 0.03 + t * 0.015, s * w + 0.035, h + 0.012, t * d + 0.03 + t * 0.0, COR.madeiraEscura, 1 + 2 + 16 + 32 + 4); }
    for (k = -1; k <= 1; k += 2) barra(o, -w + 0.04, 0.06, k * (d + 0.012), w - 0.04, h - 0.06, k * (d + 0.012), 0.024, 0.085, COR.madeiraEscura);
  }, { tom: 0.13, escala: 0.35, umido: 0.2, forcaUmida: 0.5, oc: 0.2, forca: 0.6, chao: true });
  reg('caixa-dagua', 1, function (o) {
    var s, t, i, M = 0x55524c;
    for (s = -1; s <= 1; s += 2) for (t = -1; t <= 1; t += 2) { barra(o, s * 1.05, -0.2, t * 1.05, s * 0.82, 4, t * 0.82, 0.14, 0.14, M); cl(o, s * 1.05 - 0.2, -0.2, t * 1.05 - 0.2, s * 1.05 + 0.2, 0.12, t * 1.05 + 0.2, COR.concreto, 63 - 8); }
    for (i = 0; i < 4; i++) { var c = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]][i]; barra(o, c[0] * 0.98, 1.0, c[1] * 0.98, c[2] * 0.87, 3.2, c[3] * 0.87, 0.045, 0.045, COR.ferrugem); barra(o, c[0] * 0.94, 2.1, c[1] * 0.94, c[2] * 0.94, 2.1, c[3] * 0.94, 0.06, 0.06, M); }
    cl(o, -1.15, 4, -1.15, 1.15, 4.14, 1.15, COR.madeiraEscura);
    K.torno(o, 'y', 10, [[4.14, 0, 0, 1.0, 1.0, 0x8a8d86, 2], [4.2, 0, 0, 1.05, 1.05, 0x8a8d86, 2], [5.02, 0, 0, 1.0, 1.0, COR.ferrugem, 2], [5.1, 0, 0, 1.0, 1.0, 0x8a8d86, 2], [5.86, 0, 0, 1.02, 1.02, 0x6d706b, 2], [5.92, 0, 0, 1.12, 1.12, 0x6d706b, 2], [6.35, 0, 0, 0.12, 0.12, 0x6d706b, 2]], { tampas: 2 });
    for (s = -1; s <= 1; s += 2) barra(o, 0.2 * s, 0.1, 1.12, 0.2 * s, 5.9, 1.12, 0.035, 0.035, COR.metalEscuro);                    // escada
    for (i = 0; i < 11; i++) galho(o, [[-0.2, 0.5 + i * 0.5, 1.12, 0.015], [0.2, 0.5 + i * 0.5, 1.12, 0.015]], 3, COR.metalEscuro);
    galho(o, [[-0.5, 4.1, -0.6, 0.05], [-0.5, 0, -0.6, 0.05]], 6, 0x6d706b);
  }, { tom: 0.14, escala: 0.9, umido: 0.7, corUmida: COR.ferrugemEscura, forcaUmida: 0.5, ferrugem: 0.38, oc: 0.8, forca: 0.6, chao: true });
  reg('bomba', 1, function (o) {
    var V = 0x8c4a3e, s;
    cl(o, -0.62, 0, -0.4, 0.62, 0.15, 0.4, COR.concreto, 63 - 8);
    chanfrada(o, -0.36, 0.15, -0.23, 0.36, 1.5, 0.23, 0.035, V); chanfrada(o, -0.42, 1.5, -0.26, 0.42, 1.82, 0.26, 0.05, COR.brancoSujo);
    for (s = -1; s <= 1; s += 2) {
      moldura(o, [-0.29, 0.98, s * 0.232, 0.29, 0.98, s * 0.232, 0.29, 1.42, s * 0.232, -0.29, 1.42, s * 0.232], [0.08, 0.1], COR.metal, 0x23292b, 0.03, 0, 0, s);
      folha(o, [-0.2, 1.24, s * 0.212, 0.12, 1.24, s * 0.212, 0.12, 1.34, s * 0.212, -0.2, 1.34, s * 0.212], 0xa9a68c, 0, 0, s); folha(o, [-0.2, 1.08, s * 0.212, 0.0, 1.08, s * 0.212, 0.0, 1.17, s * 0.212, -0.2, 1.17, s * 0.212], 0xa9a68c, 0, 0, s);
      folha(o, [-0.28, 0.32, s * 0.233, 0.28, 0.32, s * 0.233, 0.28, 0.86, s * 0.233, -0.28, 0.86, s * 0.233], 0x6f3a31, 0, 0, s); folha(o, [-0.28, 0.6, s * 0.236, 0.28, 0.66, s * 0.236, 0.28, 0.76, s * 0.236, -0.28, 0.7, s * 0.236], COR.brancoSujo, 0, 0, s);
    }
    cl(o, 0.36, 1.0, -0.08, 0.42, 1.36, 0.08, COR.metalEscuro); barra(o, 0.44, 1.28, 0.02, 0.5, 1.05, 0.02, 0.045, 0.05, COR.preto); galho(o, [[0.46, 1.3, 0.02, 0.018], [0.56, 1.36, 0.05, 0.014]], 5, COR.metal, { tampas: 2 });
    galho(o, [[0.5, 1.05, 0.02, 0.02], [0.6, 0.6, 0.1, 0.02], [0.62, 0.22, 0.14, 0.02], [0.52, 0.2, 0.08, 0.02], [0.4, 0.6, 0, 0.02], [0.36, 0.9, 0, 0.02]], 5, COR.preto);
  }, FERRO);

  // ── mobília ──────────────────────────────────────────────────────────────────────────────
  var M1 = 0x7a6144, M2 = 0x5c4730, M3 = 0x8f7552;
  reg('mesa', 1, function (o) {
    for (var i = 0; i < 4; i++) K.perfil(o, [-0.72, -0.4 + i * 0.2 + 0.004, 0.72, -0.4 + i * 0.2 + 0.004, 0.72, -0.2 + i * 0.2 - 0.004, -0.72, -0.2 + i * 0.2 - 0.004], 0.735, 0.775, 'y', i % 2 ? M1 : M3);
    cl(o, -0.62, 0.64, -0.32, 0.62, 0.735, 0.32, M2, 1 + 2 + 16 + 32); pes(o, 0.6, 0.31, 0, 0.735, 0.034, M2, true);
    cil(o, 0.35, 0.775, 0.1, 0.055, 0.1, 0.05, 8, 0xb5ae9c, 'y', 1); cil(o, 0.35, 0.785, 0.1, 0.05, 0.05, 0.001, 8, 0x8a8472, 'y', 2);       // tigela esquecida
  }, MOVEL);
  reg('cadeira', 2, function (o, v) {
    if (v) K.transformar(o, 0, 0.215, 0.1, -Math.PI / 2, 0.5, 0);                                     // caída de costas
    chanfrada(o, -0.21, 0.43, -0.21, 0.21, 0.465, 0.21, 0.012, M3); pes(o, 0.175, 0.175, 0, 0.43, 0.02, M2, false);
    var s; for (s = -1; s <= 1; s += 2) { barra(o, s * 0.18, 0.46, -0.19, s * 0.18, 0.95, -0.25, 0.034, 0.034, M2); barra(o, s * 0.175, 0.2, -0.17, s * 0.175, 0.2, 0.17, 0.02, 0.025, M2); }
    barra(o, -0.17, 0.88, -0.242, 0.17, 0.88, -0.242, 0.02, 0.1, M1); barra(o, -0.17, 0.68, -0.217, 0.17, 0.68, -0.217, 0.02, 0.07, M1);
  }, MOVEL);
  reg('cama', 1, function (o) {
    cl(o, -0.5, 0.2, -1.0, 0.5, 0.33, 1.0, M2, 1 + 2 + 16 + 32 + 8); pes(o, 0.45, 0.94, 0, 0.2, 0.04, M2, true);
    chanfrada(o, -0.48, 0.33, -0.97, 0.48, 0.53, 0.97, 0.05, 0xb3aa94);
    chanfrada(o, -0.3, 0.52, 0.52, 0.32, 0.64, 0.9, 0.05, 0xc4bda9);                                  // travesseiro
    // cobertor revirado, caindo de um lado
    folha(o, [-0.485, 0.545, -0.98, 0.49, 0.545, -0.98, 0.49, 0.56, -0.2, -0.485, 0.55, -0.35], 0x5d6f78, 0, 1, 0); folha(o, [-0.485, 0.55, -0.35, 0.49, 0.56, -0.2, 0.46, 0.6, 0.12, -0.2, 0.61, 0.02], 0x6c7f88, 0, 1, 0.1); folha(o, [-0.485, 0.55, -0.35, -0.2, 0.61, 0.02, -0.42, 0.58, 0.05], 0x5d6f78, 0, 1, 0.1);
    K.folhaDupla(o, [0.495, 0.55, -0.98, 0.53, 0.2, -0.95, 0.55, 0.1, -0.4, 0.495, 0.56, -0.2], 0x5d6f78, 1, 0.1, 0); folha(o, [-0.485, 0.545, -0.985, 0.49, 0.545, -0.985, 0.5, 0.25, -1.01, -0.48, 0.3, -1.01], 0x55666f, 0, 0.1, -1);
    moldura(o, [-0.52, 0.2, 0.985, 0.52, 0.2, 0.985, 0.52, 1.05, 0.985, -0.52, 1.05, 0.985], [0.09, 0.1], M1, M2, 0.015, 0, 0, -1); cl(o, -0.52, 0.2, 0.985, 0.52, 1.05, 1.04, M1, 63 - 8 - 32); // cabeceira
  }, MOVEL);
  reg('fogao', 1, function (o) {
    var B = 0xb8b3a4, i, s;
    chanfrada(o, -0.38, 0.06, -0.3, 0.38, 0.86, 0.3, 0.02, B, 0x55585a); pes(o, 0.33, 0.25, 0, 0.06, 0.025, COR.preto, true);
    moldura(o, [-0.31, 0.16, 0.302, 0.31, 0.16, 0.302, 0.31, 0.62, 0.302, -0.31, 0.62, 0.302], [0.12, 0.2], 0xa39e90, 0x1d2022, 0.012, 0, 0, 1);
    barra(o, -0.26, 0.655, 0.335, 0.26, 0.655, 0.335, 0.022, 0.022, COR.metal); for (s = -1; s <= 1; s += 2) barra(o, s * 0.24, 0.655, 0.3, s * 0.24, 0.655, 0.335, 0.02, 0.02, COR.metal);
    for (i = 0; i < 5; i++) cil(o, -0.28 + i * 0.14, 0.77, 0.3, 0.022, 0.018, 0.025, 6, COR.preto, 'z', 2);
    for (i = 0; i < 4; i++) { var x = i % 2 ? 0.17 : -0.17, z = i < 2 ? 0.13 : -0.13; cil(o, x, 0.862, z, 0.05, 0.04, 0.012, 7, 0x26292a, 'y', 2); barra(o, x - 0.11, 0.885, z, x + 0.11, 0.885, z, 0.012, 0.014, COR.preto); barra(o, x, 0.885, z - 0.11, x, 0.885, z + 0.11, 0.012, 0.014, COR.preto); }
    cil(o, -0.17, 0.893, -0.13, 0.1, 0.105, 0.11, 9, 0x6c6f6e, 'y', 0); cil(o, -0.17, 0.96, -0.13, 0.1, 0.1, 0.001, 9, 0x2b2620, 'y', 2); // panela
    folha(o, [-0.38, 0.86, -0.3, 0.38, 0.86, -0.3, 0.38, 1.22, -0.33, -0.38, 1.22, -0.33], 0xa39e90, 0, 0.1, 1); folha(o, [-0.38, 0.86, -0.3, 0.38, 0.86, -0.3, 0.38, 1.22, -0.34, -0.38, 1.22, -0.34], 0xa39e90, 0, 0, -1); // tampa aberta
  }, { tom: 0.09, escala: 0.35, umido: 0.3, corUmida: COR.ferrugemEscura, forcaUmida: 0.5, ferrugem: 0.2, oc: 0.2, forca: 0.7, chao: true });
  reg('geladeira', 2, function (o, v) {
    var B = v ? 0x8d9c93 : 0xbcb7a8;
    chanfrada(o, -0.34, 0.05, -0.32, 0.34, 1.66, 0.25, 0.04, B); cl(o, -0.3, 0, -0.28, 0.3, 0.05, 0.22, COR.preto, 1 + 2 + 16 + 32);
    chanfrada(o, -0.335, 0.07, 0.255, 0.335, 1.1, 0.33, 0.022, B); chanfrada(o, -0.335, 1.115, 0.255, 0.335, 1.64, 0.33, 0.022, B);
    barra(o, -0.27, 0.72, 0.352, -0.27, 1.05, 0.352, 0.028, 0.03, COR.metal); barra(o, -0.27, 1.16, 0.352, -0.27, 1.36, 0.352, 0.028, 0.03, COR.metal);
    cl(o, 0.1, 1.5, 0.33, 0.26, 1.54, 0.334, COR.metalEscuro, 16); folha(o, [-0.05, 0.8, 0.332, 0.1, 0.78, 0.332, 0.12, 0.95, 0.332, -0.03, 0.97, 0.332], 0xc9bf9c, 0, 0, 1);       // papel com ímã
  }, { tom: 0.08, escala: 0.4, umido: 0.4, corUmida: COR.ferrugemEscura, forcaUmida: 0.55, ferrugem: 0.2, oc: 0.22, forca: 0.7, chao: true });
  reg('sofa', 2, function (o, v) {
    var C = v ? 0x6e5a48 : 0x5f6b58, D = v ? 0x5a4838 : 0x4d5848, i, s;
    cl(o, -0.95, 0.08, -0.4, 0.95, 0.3, 0.38, D, 63 - 8); pes(o, 0.86, 0.32, 0, 0.08, 0.035, COR.preto, true);
    for (s = -1; s <= 1; s += 2) chanfrada(o, s > 0 ? 0.76 : -0.97, 0.1, -0.42, s > 0 ? 0.97 : -0.76, 0.62, 0.42, 0.06, C);
    K.perfil(o, [-0.44, 0.1, -0.2, 0.3, -0.27, 0.8, -0.33, 0.86, -0.44, 0.84, -0.48, 0.76], -0.78, 0.78, 'x', C, D);                    // encosto
    for (i = 0; i < 2; i++) { chanfrada(o, -0.755 + i * 0.76, 0.29, -0.24, -0.005 + i * 0.76, 0.46, 0.4, 0.05, i ? C : 0x6a765f - (v ? 0x030f12 : 0)); }
    for (i = 0; i < 2; i++) K.perfil(o, [-0.25, 0.46, -0.1, 0.46, -0.17, 0.8, -0.27, 0.82], -0.74 + i * 0.76, -0.02 + i * 0.76, 'x', C, D);
    folha(o, [0.2, 0.463, 0.05, 0.42, 0.463, 0.0, 0.5, 0.463, 0.18, 0.3, 0.463, 0.24], 0xb9ad8c, 0, 1, 0);                              // espuma no rasgo
  }, { tom: 0.13, escala: 0.4, umido: 0.3, corUmida: 0x3c3d2a, forcaUmida: 0.55, oc: 0.28, forca: 0.75, chao: true });
  // Armário fechado (contêiner): duas portas almofadadas, uma mal fechada.
  reg('armario', 1, function (o) {
    cl(o, -0.5, 0.08, -0.27, 0.5, 1.88, 0.25, M2, 63 - 8 - 16); cl(o, -0.5, 0.08, 0.2, 0.5, 1.88, 0.249, 0x241c14, 16); pes(o, 0.44, 0.21, 0, 0.08, 0.035, M2, true);
    var F = [0.12, 1.84];
    moldura(o, [-0.485, F[0], 0.272, -0.005, F[0], 0.272, -0.005, 1.0, 0.272, -0.485, 1.0, 0.272], [0.16, 0.09], M1, M3, 0.014, 0, 0, 1); moldura(o, [-0.485, 1.0, 0.272, -0.005, 1.0, 0.272, -0.005, F[1], 0.272, -0.485, F[1], 0.272], [0.16, 0.09], M1, M3, 0.014, 0, 0, 1);
    moldura(o, [0.005, F[0], 0.315, 0.485, F[0], 0.272, 0.485, 1.0, 0.272, 0.005, 1.0, 0.315], [0.16, 0.09], M1, M3, 0.014, -0.09, 0, 1); moldura(o, [0.005, 1.0, 0.315, 0.485, 1.0, 0.272, 0.485, F[1], 0.272, 0.005, F[1], 0.315], [0.16, 0.09], M1, M3, 0.014, -0.09, 0, 1);
    folha(o, [0.005, F[0], 0.25, 0.005, F[0], 0.315, 0.005, F[1], 0.315, 0.005, F[1], 0.25], M2, -1, 0, 0);
    cil(o, -0.045, 0.98, 0.272, 0.012, 0.018, 0.03, 6, COR.metal, 'z', 2); cil(o, 0.045, 0.98, 0.31, 0.012, 0.018, 0.03, 6, COR.metal, 'z', 2);
    K.perfil(o, [-0.3, 1.88, 0.31, 1.88, 0.34, 1.96, -0.3, 1.96], -0.54, 0.54, 'x', M1);              // cornija
  }, MOVEL);
  // Estante aberta (contêiner): prateleiras com o que sobrou em cima.
  reg('estante', 1, function (o) {
    var i, s, A = 0x6b7173;
    for (s = -1; s <= 1; s += 2) for (i = -1; i <= 1; i += 2) K.perfil(o, [s * 0.48 - 0.02, i * 0.17 - 0.02, s * 0.48 + 0.02, i * 0.17 - 0.02, s * 0.48 + 0.02, i * 0.17 + 0.02, s * 0.48 - 0.02, i * 0.17 + 0.02], 0, 1.84, 'y', COR.metalEscuro, COR.metalEscuro, null, 2);
    for (i = 0; i < 4; i++) cl(o, -0.47, 0.12 + i * 0.55, -0.18, 0.47, 0.15 + i * 0.55, 0.18, A, 4 + 8 + 16 + 32);
    barra(o, -0.47, 0.2, -0.185, 0.47, 1.7, -0.185, 0.012, 0.03, COR.metalEscuro); barra(o, 0.47, 0.2, -0.187, -0.47, 1.7, -0.187, 0.012, 0.03, COR.metalEscuro);
    chanfrada(o, -0.42, 0.7, -0.13, -0.1, 0.94, 0.12, 0.012, 0x9a7e58); folha(o, [-0.28, 0.942, -0.12, -0.24, 0.942, -0.12, -0.24, 0.942, 0.11, -0.28, 0.942, 0.11], 0xbdb08c, 0, 1, 0);      // papelão com fita
    for (i = 0; i < 3; i++) cil(o, 0.1 + i * 0.12, 0.7, (i % 2) * 0.08 - 0.03, 0.045, 0.045, 0.12, 7, [0x7d4a3c, 0x8d8a7a, 0x5e6b52][i], 'y', 2);                                             // latas
    chanfrada(o, 0.02, 1.25, -0.12, 0.38, 1.42, 0.1, 0.015, COR.verdeVelho); cil(o, -0.25, 1.25, 0, 0.05, 0.05, 0.2, 7, 0x6d7c74, 'y', 0); cil(o, -0.25, 1.45, 0, 0.05, 0.018, 0.07, 7, 0x6d7c74, 'y', 2);
    chanfrada(o, 0.06, 0.15, -0.14, 0.42, 0.42, 0.13, 0.015, 0x7f8a8c); cil(o, -0.25, 0.15, 0.02, 0.09, 0.1, 0.16, 8, 0x8a5a42, 'y', 2, 0, 0x2a2622);
    cl(o, -0.3, 1.8, -0.1, 0.1, 1.86, 0.1, 0x8d7c5e);
  }, { tom: 0.09, escala: 0.3, umido: 0.25, corUmida: COR.ferrugemEscura, forcaUmida: 0.5, ferrugem: 0.26, oc: 0.22, forca: 0.7, chao: true });
})();
