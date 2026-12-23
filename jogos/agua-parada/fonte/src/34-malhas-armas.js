// Malhas · armas e mãos. Toda arma tem a origem na EMPUNHADURA (onde a mão direita fecha), o cano
// para −Z e cima = +Y: serve presa à câmera em 1ª pessoa e na mão do boneco (`Malhas.armaNaMao`).
//
//   Malhas.arma(id)       geometria (ids em Malhas.armas)
//   Malhas.armaInfo(id)   { tipo, cano, apoio, maoD, maoE, mira, primeira, comprimento }
//       tipo: 'curta' | 'longa' | 'corpo'    cano: boca do cano (ou a ponta que bate)
//       maoD, maoE: qual geometria de `maos()` usar (maoE null = uma mão só)
//       apoio: onde vai a mão esquerda, no espaço da arma    mira: altura da linha de mira
//       primeira: posição e giro sugeridos no espaço da câmera, sem mirar
//   Malhas.maos()         { direita, direitaCabo, esquerda, esquerdaCurta }: mãos com antebraço e manga
//       direita e direitaCabo ficam na mesma transformação da arma; esquerda vai em `apoio`
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, TOM = K.TOM, Obra = K.Obra, cl = K.cl, cil = K.cil, galho = K.galho, folha = K.folha;
  var ACO = 0x4b5154, ACO_CLARO = 0x7b8386, ACO_ESCURO = 0x2d3134, PLASTICO = 0x26292a, NOGUEIRA = 0x67503a, NOGUEIRA_ESCURA = 0x4a3828;

  // Contorno lateral convexo (z, y) com as quinas chanfradas: coronha, caixa, ferrolho, cabo.
  // `m` = meia largura; `ch` = chanfro (0 = quina viva, bem mais barato).
  function talhe(o, pts, m, ch, cor, x) {
    var n = pts.length / 2, i, k, L = [], area = 0, D = [], x0 = x || 0;
    for (i = 0; i < n; i++) { k = (i + 1) % n; area += pts[i * 2] * pts[k * 2 + 1] - pts[k * 2] * pts[i * 2 + 1]; }
    var s = area > 0 ? 1 : -1;
    for (i = 0; i < n; i++) {                         // desloca cada ponto para dentro pela bissetriz
      var a = (i + n - 1) % n, b = (i + 1) % n, ux = pts[i * 2] - pts[a * 2], uy = pts[i * 2 + 1] - pts[a * 2 + 1], vx = pts[b * 2] - pts[i * 2], vy = pts[b * 2 + 1] - pts[i * 2 + 1];
      var lu = Math.sqrt(ux * ux + uy * uy) || 1, lv = Math.sqrt(vx * vx + vy * vy) || 1; ux /= lu; uy /= lu; vx /= lv; vy /= lv;
      var nx = -(uy + vy) * s, ny = (ux + vx) * s, d = nx * nx + ny * ny; if (d < 0.2) d = 0.2;
      L.push(pts[i * 2] + nx * ch * 2 / d, pts[i * 2 + 1] + ny * ch * 2 / d);
    }
    var cz = 0, cy = 0; for (i = 0; i < n; i++) { cz += pts[i * 2] / n; cy += pts[i * 2 + 1] / n; }
    if (!ch) { K.perfil(o, pts, x0 - m, x0 + m, 'x', cor); return; }
    K.perfil(o, pts, x0 - m + ch, x0 + m - ch, 'x', cor, cor, null, 0);
    for (var l = -1; l <= 1; l += 2) {
      for (i = 0; i < n; i++) {
        k = (i + 1) % n;
        var P = [x0 + l * (m - ch), pts[i * 2 + 1], pts[i * 2], x0 + l * (m - ch), pts[k * 2 + 1], pts[k * 2], x0 + l * m, L[k * 2 + 1], L[k * 2], x0 + l * m, L[i * 2 + 1], L[i * 2]];
        K.face(o, P, 4, cor, x0, cy, cz);
      }
      D.length = 0; for (i = 0; i < n; i++) D.push(x0 + l * m, L[i * 2 + 1], L[i * 2]);
      folha(o, D, cor, l, 0, 0);
    }
  }
  function cano(o, z0, z1, y, r, cor, lados) { cil(o, 0, y, z1, r, r, z0 - z1, lados || 7, cor, 'z', 1, 0, 0x0d0e0f); }
  function guarda(o, z0, z1, y) {                      // guarda-mato: arco fino
    galho(o, [[0, y, z0, 0.0035], [0, y - 0.026, z0 + 0.004, 0.0035], [0, y - 0.03, z1 - 0.012, 0.0035], [0, y, z1, 0.0035]], 4, ACO_ESCURO);
    galho(o, [[0, y, (z0 + z1) / 2 + 0.004, 0.003], [0, y - 0.02, (z0 + z1) / 2 - 0.003, 0.0022]], 3, ACO_CLARO);
  }

  var ARMAS = {
    'pistola': {
      fazer: function (o) {
        talhe(o, [-0.155, 0.006, -0.155, 0.032, -0.148, 0.04, 0.036, 0.04, 0.045, 0.03, 0.045, 0.006], 0.0145, 0.004, ACO);
        talhe(o, [-0.148, -0.012, -0.15, 0.006, 0.04, 0.006, 0.042, -0.006, 0.02, -0.014], 0.012, 0, ACO_ESCURO);
        talhe(o, [-0.02, -0.01, 0.026, -0.006, 0.056, -0.108, 0.016, -0.114], 0.0145, 0.004, NOGUEIRA);
        cil(o, 0, 0.024, -0.158, 0.007, 0.007, 0.01, 7, ACO_ESCURO, 'z', 1, 0, 0x0d0e0f);
        guarda(o, -0.07, -0.018, -0.012);
        cl(o, 0.0146, 0.022, -0.075, 0.0152, 0.036, -0.03, 0x17191a, 1);         // janela de ejeção
        for (var i = 0; i < 4; i++) { cl(o, 0.0146, 0.01, 0.014 + i * 0.007, 0.0154, 0.036, 0.017 + i * 0.007, ACO_ESCURO, 1); cl(o, -0.0154, 0.01, 0.014 + i * 0.007, -0.0146, 0.036, 0.017 + i * 0.007, ACO_ESCURO, 2); }
        cl(o, -0.002, 0.04, -0.148, 0.002, 0.046, -0.14, ACO_CLARO, 63 - 8); cl(o, -0.009, 0.04, 0.028, 0.009, 0.047, 0.036, ACO_ESCURO, 63 - 8);
        K.barra(o, 0, 0.018, 0.043, 0, 0.034, 0.056, 0.007, 0.008, ACO_ESCURO);
      },
      tipo: 'curta', cano: [0, 0.024, -0.16], apoio: [0, 0, 0], mira: 0.049, comprimento: 0.21,
    },
    'revolver': {
      fazer: function (o) {
        cano(o, -0.055, -0.205, 0.028, 0.0095, ACO, 8);
        talhe(o, [-0.2, 0.008, -0.2, 0.018, -0.055, 0.02, -0.055, 0.004], 0.0065, 0, ACO);          // reforço sob o cano
        cl(o, -0.002, 0.036, -0.2, 0.002, 0.046, -0.186, ACO_CLARO, 63 - 8);
        cil(o, 0, 0.018, -0.056, 0.0205, 0.0205, 0.044, 8, ACO_CLARO, 'z', 3, 0.39, ACO_ESCURO);        // tambor
        for (var i = 0; i < 6; i++) { var a = 0.39 + i * Math.PI / 3; cil(o, Math.cos(a) * 0.0125, 0.018 + Math.sin(a) * 0.0125, -0.0575, 0.0042, 0.0042, 0.002, 4, 0x0d0e0f, 'z', 1); }
        cl(o, -0.007, 0.037, -0.058, 0.007, 0.043, 0.0, ACO); cl(o, -0.007, -0.006, -0.058, 0.007, -0.001, 0.0, ACO);
        talhe(o, [-0.012, -0.012, -0.012, 0.042, 0.012, 0.042, 0.03, 0.022, 0.026, -0.012], 0.0095, 0.002, ACO);
        talhe(o, [-0.006, -0.01, 0.027, -0.006, 0.046, -0.06, 0.014, -0.066], 0.013, 0.004, NOGUEIRA);
        talhe(o, [0.014, -0.066, 0.046, -0.06, 0.07, -0.102, 0.034, -0.114], 0.0145, 0.005, NOGUEIRA);
        guarda(o, -0.05, -0.002, -0.006);
        K.barra(o, 0, 0.022, 0.02, 0, 0.05, 0.034, 0.006, 0.009, ACO_ESCURO);
      },
      tipo: 'curta', cano: [0, 0.028, -0.206], apoio: [0, 0, 0], mira: 0.049, comprimento: 0.28,
    },
    'escopeta': {
      fazer: function (o) {
        talhe(o, [0.045, 0.0, 0.045, 0.036, 0.13, 0.03, 0.13, -0.036, 0.075, -0.03], 0.0195, 0, NOGUEIRA);
        talhe(o, [0.13, -0.036, 0.13, 0.03, 0.365, 0.012, 0.37, -0.115], 0.021, 0.007, NOGUEIRA);
        talhe(o, [0.365, 0.013, 0.37, -0.117, 0.385, -0.117, 0.38, 0.013], 0.021, 0, PLASTICO);
        talhe(o, [0.005, -0.015, 0.05, 0.004, 0.085, -0.055, 0.04, -0.075], 0.0165, 0, NOGUEIRA);
        talhe(o, [-0.2, -0.014, -0.205, 0.03, -0.19, 0.042, 0.04, 0.042, 0.06, 0.028, 0.055, -0.008, 0.02, -0.014], 0.021, 0.004, ACO);
        cl(o, 0.0212, 0.008, -0.15, 0.022, 0.032, -0.07, 0x141617, 1);
        cano(o, -0.19, -0.76, 0.028, 0.0125, ACO, 8); cano(o, -0.19, -0.66, -0.002, 0.0115, ACO_ESCURO, 7);
        cl(o, -0.014, -0.012, -0.675, 0.014, 0.036, -0.655, ACO_ESCURO);
        K.torno(o, 'z', 8, [[-0.52, 0, -0.003, 0.02, 0.02, NOGUEIRA_ESCURA, 2.6], [-0.505, 0, -0.003, 0.025, 0.024, NOGUEIRA_ESCURA, 2.6], [-0.33, 0, -0.003, 0.025, 0.024, NOGUEIRA_ESCURA, 2.6], [-0.315, 0, -0.003, 0.02, 0.02, NOGUEIRA_ESCURA, 2.6]], { giro: Math.PI / 8, tampas: 0 });
        guarda(o, -0.06, 0.006, -0.014); cil(o, 0, 0.0405, -0.75, 0.004, 0.003, 0.008, 5, COR.luz, 'y', 2);
      },
      tipo: 'longa', cano: [0, 0.028, -0.765], apoio: [0, -0.005, -0.41], mira: 0.05, comprimento: 1.14,
    },
    'submetralhadora': {
      fazer: function (o) {
        talhe(o, [-0.235, -0.004, -0.24, 0.03, -0.225, 0.046, 0.075, 0.046, 0.09, 0.036, 0.09, -0.004], 0.02, 0.005, ACO);
        talhe(o, [-0.02, -0.004, 0.028, -0.004, 0.05, -0.105, 0.006, -0.11], 0.0145, 0.004, PLASTICO);
        talhe(o, [-0.15, -0.004, -0.108, -0.004, -0.112, -0.185, -0.152, -0.185], 0.0115, 0, ACO_ESCURO);  // carregador reto
        talhe(o, [-0.158, -0.004, -0.158, -0.035, -0.1, -0.035, -0.1, -0.004], 0.0155, 0, ACO);
        K.torno(o, 'z', 8, [[-0.36, 0, 0.022, 0.016, 0.016, ACO_ESCURO, 2], [-0.235, 0, 0.022, 0.0175, 0.0175, ACO_ESCURO, 2]], { giro: 0.39, tampas: 1 });
        for (var i = 0; i < 3; i++) { cl(o, 0.0145, 0.018, -0.345 + i * 0.036, 0.0172, 0.027, -0.325 + i * 0.036, 0x0d0e0f, 1); cl(o, -0.0172, 0.018, -0.345 + i * 0.036, -0.0145, 0.027, -0.325 + i * 0.036, 0x0d0e0f, 2); }
        cano(o, -0.355, -0.4, 0.022, 0.009, ACO_CLARO, 7);
        // coronha de arame, aberta
        galho(o, [[0.016, 0.03, 0.09, 0.0045], [0.016, 0.026, 0.29, 0.0045], [0.016, -0.075, 0.3, 0.0045]], 4, ACO_CLARO); galho(o, [[-0.016, 0.03, 0.09, 0.0045], [-0.016, 0.026, 0.29, 0.0045], [-0.016, -0.075, 0.3, 0.0045]], 4, ACO_CLARO);
        cl(o, -0.02, -0.085, 0.293, 0.02, -0.07, 0.307, ACO_ESCURO);
        guarda(o, -0.07, -0.016, -0.004); cl(o, 0.02, 0.02, -0.16, 0.034, 0.028, -0.15, ACO_CLARO); cl(o, -0.003, 0.046, -0.23, 0.003, 0.058, -0.22, ACO_ESCURO, 63 - 8); cl(o, -0.012, 0.046, 0.05, 0.012, 0.057, 0.062, ACO_ESCURO, 63 - 8);
      },
      tipo: 'longa', cano: [0, 0.022, -0.405], apoio: [0, 0.0, -0.21], mira: 0.06, comprimento: 0.71,
    },
    'fuzil': {
      fazer: function (o) {
        talhe(o, [0.075, 0.004, 0.075, 0.036, 0.34, 0.022, 0.345, -0.1, 0.3, -0.098], 0.019, 0.006, NOGUEIRA);
        talhe(o, [0.34, 0.023, 0.345, -0.102, 0.356, -0.102, 0.352, 0.023], 0.0195, 0, ACO_ESCURO);
        talhe(o, [-0.25, -0.012, -0.255, 0.028, -0.24, 0.044, 0.05, 0.044, 0.082, 0.03, 0.08, -0.004, 0.03, -0.012], 0.0195, 0.004, ACO);
        talhe(o, [-0.02, -0.01, 0.028, -0.008, 0.056, -0.1, 0.012, -0.108], 0.0145, 0.004, NOGUEIRA_ESCURA);
        talhe(o, [-0.155, -0.01, -0.085, -0.01, -0.1, -0.1, -0.165, -0.09], 0.0125, 0, ACO_ESCURO);          // carregador curvo
        talhe(o, [-0.165, -0.09, -0.1, -0.1, -0.13, -0.175, -0.19, -0.155], 0.0125, 0, ACO_ESCURO);
        talhe(o, [-0.5, -0.004, -0.505, 0.022, -0.49, 0.036, -0.25, 0.04, -0.25, -0.012], 0.0215, 0.006, NOGUEIRA);
        cano(o, -0.5, -0.76, 0.016, 0.0095, ACO, 7);
        K.torno(o, 'z', 6, [[-0.81, 0, 0.016, 0.013, 0.013, ACO_ESCURO, 2], [-0.755, 0, 0.016, 0.013, 0.013, ACO_ESCURO, 2]], { tampas: 3 });
        cl(o, -0.003, 0.02, -0.71, 0.003, 0.056, -0.7, ACO_ESCURO, 63 - 8); cl(o, -0.011, 0.044, -0.03, 0.011, 0.056, -0.015, ACO_ESCURO, 63 - 8);
        cl(o, 0.0195, 0.014, -0.17, 0.0205, 0.034, -0.08, 0x141617, 1); cl(o, 0.0195, 0.024, -0.075, 0.036, 0.033, -0.064, ACO_CLARO);
        guarda(o, -0.078, -0.018, -0.012);
      },
      tipo: 'longa', cano: [0, 0.016, -0.815], apoio: [0, 0.004, -0.36], mira: 0.058, comprimento: 1.17,
    },
    'rifle-de-caca': {
      fazer: function (o) {
        talhe(o, [0.0, -0.022, 0.0, 0.024, 0.12, 0.024, 0.115, -0.05, 0.05, -0.05], 0.0175, 0.006, NOGUEIRA);
        talhe(o, [0.115, -0.05, 0.12, 0.024, 0.2, 0.036, 0.375, 0.022, 0.38, -0.1], 0.0195, 0.007, NOGUEIRA);
        talhe(o, [0.375, 0.023, 0.38, -0.102, 0.393, -0.1, 0.388, 0.022], 0.0195, 0, 0x5a2f22);
        talhe(o, [-0.58, 0.004, -0.585, 0.016, 0.0, 0.025, 0.0, -0.022, -0.2, -0.02], 0.0185, 0.007, NOGUEIRA);
        cil(o, 0, 0.032, -0.19, 0.0145, 0.0145, 0.2, 8, ACO, 'z', 3); cil(o, 0, 0.03, -0.87, 0.0085, 0.012, 0.69, 7, ACO, 'z', 1, 0, 0x0d0e0f);
        galho(o, [[0.01, 0.034, -0.012, 0.0045], [0.036, 0.022, -0.008, 0.004], [0.044, 0.004, -0.004, 0.0075]], 5, ACO_CLARO, { tampas: 2 });    // alavanca do ferrolho
        // luneta
        K.torno(o, 'z', 6, [[-0.235, 0, 0.073, 0.0185, 0.0185, ACO_ESCURO, 2], [-0.19, 0, 0.073, 0.0185, 0.0185, ACO_ESCURO, 2], [-0.17, 0, 0.073, 0.0115, 0.0115, ACO_ESCURO, 2], [0.0, 0, 0.073, 0.0115, 0.0115, ACO_ESCURO, 2], [0.02, 0, 0.073, 0.0155, 0.0155, ACO_ESCURO, 2], [0.06, 0, 0.073, 0.0155, 0.0155, ACO_ESCURO, 2]], { tampas: 0 });
        cil(o, 0, 0.073, -0.2345, 0.0165, 0.0165, 0.001, 6, COR.vidroClaro, 'z', 1); cil(o, 0, 0.073, 0.059, 0.0135, 0.0135, 0.0008, 6, COR.vidro, 'z', 2);
        cl(o, -0.006, 0.044, -0.15, 0.006, 0.064, -0.135, ACO_ESCURO, 63 - 8 - 4); cl(o, -0.006, 0.044, -0.04, 0.006, 0.064, -0.025, ACO_ESCURO, 63 - 8 - 4);
        guarda(o, -0.06, 0.004, -0.021);
      },
      tipo: 'longa', cano: [0, 0.03, -0.875], apoio: [0, -0.002, -0.34], mira: 0.073, comprimento: 1.27,
    },
    'besta': {
      fazer: function (o) {
        talhe(o, [0.03, -0.012, 0.03, 0.026, 0.15, 0.022, 0.32, 0.02, 0.325, -0.09, 0.14, -0.03], 0.0185, 0.006, NOGUEIRA);
        talhe(o, [-0.42, 0.002, -0.42, 0.024, 0.03, 0.028, 0.03, -0.014, -0.1, -0.014], 0.017, 0.005, NOGUEIRA);
        talhe(o, [-0.016, -0.012, 0.03, -0.01, 0.052, -0.1, 0.012, -0.106], 0.0145, 0.004, NOGUEIRA_ESCURA);
        cl(o, -0.012, 0.026, -0.42, 0.012, 0.033, 0.0, ACO_ESCURO, 63 - 8);                                // trilho
        talhe(o, [-0.45, -0.006, -0.45, 0.032, -0.405, 0.032, -0.405, -0.006], 0.026, 0.005, ACO);
        for (var s = -1; s <= 1; s += 2) {                                                                // braços do arco
          K.barra(o, s * 0.02, 0.013, -0.43, s * 0.2, 0.013, -0.405, 0.012, 0.026, ACO_ESCURO); K.barra(o, s * 0.2, 0.013, -0.405, s * 0.325, 0.013, -0.33, 0.009, 0.02, ACO_ESCURO);
          galho(o, [[s * 0.322, 0.015, -0.332, 0.0025], [s * 0.012, 0.037, -0.085, 0.0025]], 3, 0xb7ae98);  // corda armada
        }
        cil(o, 0, 0.04, -0.43, 0.004, 0.004, 0.35, 4, 0x9a7a4e, 'z', 0); cil(o, 0, 0.04, -0.475, 0, 0.008, 0.045, 4, ACO_CLARO, 'z', 2);   // virote
        folha(o, [0, 0.042, -0.09, 0, 0.042, -0.15, 0.0, 0.058, -0.12], COR.vermelhoVelho, 1, 0, 0); folha(o, [0, 0.042, -0.09, 0, 0.042, -0.15, 0.0, 0.058, -0.12], COR.vermelhoVelho, -1, 0, 0);
        galho(o, [[-0.03, 0.0, -0.448, 0.005], [-0.034, -0.03, -0.5, 0.005], [0.034, -0.03, -0.5, 0.005], [0.03, 0.0, -0.448, 0.005]], 4, ACO_CLARO);  // estribo
        cl(o, -0.013, 0.028, -0.088, 0.013, 0.05, -0.05, ACO); guarda(o, -0.07, -0.014, -0.012);
      },
      tipo: 'longa', cano: [0, 0.04, -0.48], apoio: [0, 0.004, -0.27], mira: 0.052, comprimento: 0.82,
    },
    'pe-de-cabra': {
      fazer: function (o) {
        var V = 0x6f4238;
        galho(o, [[0, 0, 0.13, 0.0115], [0, 0, -0.44, 0.0115], [0, 0.006, -0.5, 0.012], [0, 0.034, -0.545, 0.0125], [0, 0.075, -0.548, 0.0125], [0, 0.105, -0.515, 0.012]], 6, V, { giro: 0.52 });
        for (var s = -1; s <= 1; s += 2) K.barra(o, s * 0.006, 0.104, -0.518, s * 0.0135, 0.128, -0.47, 0.01, 0.007, ACO_CLARO);     // unha fendida
        galho(o, [[0, 0, 0.13, 0.012], [0, -0.004, 0.165, 0.0115], [0, -0.014, 0.19, 0.011]], 6, V, { giro: 0.52 });
        K.perfil(o, [0.186, -0.021, 0.19, -0.003, 0.232, -0.03, 0.231, -0.034], -0.0165, 0.0165, 'x', ACO_CLARO);
        for (s = 0; s < 3; s++) galho(o, [[0, 0, 0.09 - s * 0.05, 0.0138], [0, 0, 0.055 - s * 0.05, 0.0138]], 6, s % 2 ? 0x23211e : 0x2d2a26, { giro: 0.52 + s * 0.2, tampas: 3 });   // fita no cabo
      },
      tipo: 'corpo', cano: [0, 0.09, -0.54], apoio: null, mira: 0, comprimento: 0.78, desgaste: 0.42,
    },
    'bastao': {
      fazer: function (o) {
        var i, R = [[0.1, 0.02], [0.088, 0.021], [0.08, 0.0125], [-0.12, 0.0145], [-0.36, 0.027], [-0.62, 0.0325], [-0.665, 0.029], [-0.685, 0.016]], A = [];
        for (i = 0; i < R.length; i++) A.push([R[i][0], 0, 0, R[i][1], R[i][1], i < 3 ? NOGUEIRA_ESCURA : 0x8f7857, 2]);
        K.torno(o, 'z', 8, A, { suave: 0.7 });
        for (i = 0; i < 3; i++) K.torno(o, 'z', 8, [[0.066 - i * 0.05, 0, 0, 0.0158, 0.0158, 0x2d2a26, 2], [0.024 - i * 0.05, 0, 0, 0.0168, 0.0168, 0x2d2a26, 2]], { tampas: 0, giro: i * 0.2 });
        for (i = 0; i < 7; i++) {                                                                         // pregos
          var a = i * 2.4, z = -0.46 - i * 0.027, c = Math.cos(a), s = Math.sin(a);
          galho(o, [[c * 0.024, s * 0.024, z, 0.0026], [c * 0.062, s * 0.062, z - 0.004, 0.0018]], 3, ACO_CLARO, { tampas: 2 });
        }
      },
      tipo: 'corpo', cano: [0, 0, -0.6], apoio: null, mira: 0, comprimento: 0.78,
    },
    'facao': {
      fazer: function (o) {
        talhe(o, [0.1, -0.022, 0.108, 0.006, 0.09, 0.017, -0.03, 0.017, -0.034, -0.016, 0.06, -0.017], 0.0125, 0.004, NOGUEIRA_ESCURA);
        for (var i = 0; i < 3; i++) for (var s = -1; s <= 1; s += 2) cil(o, s * 0.0125 - (s < 0 ? 0.0018 : 0), 0, 0.075 - i * 0.04, 0.0045, 0.0045, 0.0018, 5, ACO_CLARO, 'x', s > 0 ? 2 : 1);
        talhe(o, [-0.03, -0.03, -0.03, 0.026, -0.042, 0.026, -0.042, -0.03], 0.016, 0, ACO_ESCURO);
        // lâmina: dorso grosso em cima, fio em baixo, barriga larga perto da ponta
        var D = [[-0.042, 0.018], [-0.3, 0.022], [-0.45, 0.03], [-0.52, 0.012]], G = [[-0.042, -0.006], [-0.3, -0.008], [-0.45, -0.01], [-0.515, 0.0]], F2 = [[-0.042, -0.02], [-0.3, -0.028], [-0.45, -0.04], [-0.51, -0.02]];
        for (i = 0; i < 3; i++) {
          for (s = -1; s <= 1; s += 2) {
            var e = s * 0.0028;
            folha(o, [e, D[i][1], D[i][0], e, D[i + 1][1], D[i + 1][0], e, G[i + 1][1], G[i + 1][0], e, G[i][1], G[i][0]], i % 2 ? ACO_CLARO : 0x63696b, s, 0, 0);
            folha(o, [e, G[i][1], G[i][0], e, G[i + 1][1], G[i + 1][0], 0, F2[i + 1][1], F2[i + 1][0], 0, F2[i][1], F2[i][0]], 0xa3aaab, s, -0.2, 0);
          }
          folha(o, [-0.0028, D[i][1], D[i][0], 0.0028, D[i][1], D[i][0], 0.0028, D[i + 1][1], D[i + 1][0], -0.0028, D[i + 1][1], D[i + 1][0]], ACO, 0, 1, 0);
        }
        folha(o, [-0.0028, 0.012, -0.52, 0.0028, 0.012, -0.52, 0, -0.02, -0.51], ACO, 0, 0, -1);
      },
      tipo: 'corpo', cano: [0, 0, -0.5], apoio: null, mira: 0, comprimento: 0.63, desgaste: 0.3,
    },
    'machado': {
      fazer: function (o) {
        var cabo = [[0.15, -0.012, 0.017], [0.12, -0.008, 0.0135], [-0.05, 0.004, 0.0125], [-0.3, 0.004, 0.0125], [-0.52, 0, 0.0135]], i, L = [];
        for (i = 0; i < cabo.length; i++) L.push([cabo[i][0], 0, cabo[i][1], cabo[i][2] * 0.75, cabo[i][2] * 1.25, 0x80694c, 2]);
        K.torno(o, 'z', 7, L, { suave: 0.8 });
        for (i = 0; i < 2; i++) K.torno(o, 'z', 7, [[0.075 - i * 0.055, 0, -0.003 + i * 0.004, 0.0118, 0.0182, 0x2d2a26, 2], [0.028 - i * 0.055, 0, 0.0005 + i * 0.004, 0.0118, 0.0182, 0x35312b, 2]], { tampas: 0, giro: i * 0.3 });
        // cabeça: olho, corpo que afina e fio curvo (corta para −Y)
        talhe(o, [-0.515, 0.045, -0.445, 0.045, -0.44, -0.028, -0.52, -0.028], 0.0195, 0.004, ACO);
        var A = [[-0.52, -0.028, 0.016], [-0.44, -0.028, 0.016]], B = [[-0.55, -0.095, 0.008], [-0.42, -0.095, 0.008]], C = [[-0.565, -0.118, 0], [-0.485, -0.13, 0], [-0.405, -0.118, 0]], s;
        for (s = -1; s <= 1; s += 2) {
          folha(o, [s * A[0][2], A[0][1], A[0][0], s * A[1][2], A[1][1], A[1][0], s * B[1][2], B[1][1], B[1][0], s * B[0][2], B[0][1], B[0][0]], 0x6b4036, s, 0, 0);
          folha(o, [s * B[0][2], B[0][1], B[0][0], s * B[1][2], B[1][1], B[1][0], 0, C[2][1], C[2][0], 0, C[1][1], C[1][0], 0, C[0][1], C[0][0]], 0xa3aaab, s, -0.1, 0);
        }
        for (i = 0; i < 2; i++) { folha(o, [-A[i][2], A[i][1], A[i][0], A[i][2], A[i][1], A[i][0], B[i][2], B[i][1], B[i][0], -B[i][2], B[i][1], B[i][0]], ACO, 0, 0.2, i ? 1 : -1); folha(o, [-B[i][2], B[i][1], B[i][0], B[i][2], B[i][1], B[i][0], 0, C[i * 2][1], C[i * 2][0]], ACO_CLARO, 0, 0.2, i ? 1 : -1); }
        cl(o, -0.004, 0.0, -0.532, 0.004, 0.02, -0.514, COR.madeira);
      },
      tipo: 'corpo', cano: [0, -0.1, -0.485], apoio: null, mira: 0, comprimento: 0.72, desgaste: 0.25,
    },
  };
  // Onde a arma fica na câmera, sem mirar: x direita, y cima, z para trás; giros em radianos.
  var PRIMEIRA = { curta: { x: 0.13, y: -0.135, z: -0.36, rx: 0.03, ry: 0.05, rz: 0 }, longa: { x: 0.14, y: -0.16, z: -0.3, rx: 0.02, ry: 0.06, rz: 0 }, corpo: { x: 0.2, y: -0.2, z: -0.42, rx: 0.75, ry: 0.35, rz: 0.12 } };

  function arma(id) {
    var A = ARMAS[id];
    if (!A) return null;
    return K.guardar('arma|' + id, function () {
      var o = new Obra();
      o.variacao = 0.04;
      A.fazer(o);
      K.acabar(o, { tom: 0.09, escala: 0.05, oc: 0.05, forca: 0.55, ferrugem: A.desgaste || 0.16, corFerrugem: 0x6b4630 });
      return K.geometria(o);
    });
  }
  function ponto(v) { return v ? { x: v[0], y: v[1], z: v[2] } : null; }
  var infos = {};
  function armaInfo(id) {
    var A = ARMAS[id];
    if (!A) return null;
    return infos[id] || (infos[id] = { id: id, tipo: A.tipo, cano: ponto(A.cano), punho: { x: 0, y: 0, z: 0 }, apoio: ponto(A.apoio), maoD: A.tipo === 'corpo' ? 'direitaCabo' : 'direita', maoE: A.apoio ? (A.tipo === 'curta' ? 'esquerdaCurta' : 'esquerda') : null, mira: A.mira, primeira: PRIMEIRA[A.tipo], comprimento: A.comprimento });
  }

  // ── mãos em 1ª pessoa ────────────────────────────────────────────────────────────────────
  function manga(o, P, Q) {                            // punho da jaqueta em P até perto do cotovelo em Q
    function em(t, r) { return [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t, r]; }
    galho(o, [em(0, 0.037), em(0.1, 0.043)], 8, 0x20282b, { tampas: 1, suave: 0.9 });
    galho(o, [em(0.09, 0.047), em(0.25, 0.046), em(0.42, 0.052), em(0.58, 0.051), em(1, 0.066)], 8, TOM.jaqueta, { tampas: 1, suave: 1.0 });
  }
  function punhoFechado(o, pele) {                     // fecha em volta de um cabo em pé (eixo Y) na origem
    var i, y;
    galho(o, [[0.036, -0.088, 0.135, 0.025], [0.027, -0.067, 0.085, 0.027], [0.028, -0.058, 0.05, 0.036], [0.031, -0.05, 0.012, 0.034], [0.03, -0.045, -0.012, 0.024]], 6, pele, { suave: 1.1, tampas: 2 });
    for (i = 0; i < 3; i++) {
      y = -0.036 - i * 0.021;
      galho(o, [[0.036, y, 0.006 + i * 0.005, 0.0115], [0.03, y - 0.001, -0.03 + i * 0.008, 0.0112], [-0.004, y - 0.002, -0.041 + i * 0.008, 0.0105], [-0.026, y - 0.002, -0.022 + i * 0.008, 0.009]], 5, pele, { suave: 0.8, tampas: 2 });
    }
    galho(o, [[0.026, -0.05, 0.05, 0.022], [0.004, -0.026, 0.042, 0.0155], [-0.016, -0.011, 0.014, 0.0115], [-0.0205, -0.007, -0.018, 0.0098], [-0.0205, -0.007, -0.027, 0.005]], 6, pele, { suave: 0.9, tampas: 2 });   // polegar
  }
  function maos() {
    return K.guardar('maos', function () {
      var pele = TOM.pele, o = new Obra(), i, z, R = {};
      function pronta() { K.acabar(o, { tom: 0.07, escala: 0.05, oc: 0.045, forca: 0.6 }); return K.geometria(o); }
      o.variacao = 0.01;
      punhoFechado(o, pele);
      galho(o, [[0.034, -0.014, 0.004, 0.0115], [0.026, -0.012, -0.03, 0.0105], [0.012, -0.018, -0.052, 0.008]], 5, pele, { suave: 0.8, tampas: 2 });     // indicador no gatilho
      manga(o, [0.028, -0.072, 0.095], [0.11, -0.2, 0.44]);
      R.direita = pronta();
      // o mesmo punho deitado: cabo ao longo de Z, a palma vem da direita e de baixo
      o = new Obra(); o.variacao = 0.01;
      o.m = new THREE.Matrix4().makeRotationZ(-2.0).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0.05, 0.004));
      punhoFechado(o, pele);
      galho(o, [[0.034, -0.014, 0.004, 0.0115], [0.028, -0.014, -0.032, 0.0112], [-0.004, -0.014, -0.043, 0.0105], [-0.026, -0.014, -0.022, 0.009]], 5, pele, { suave: 0.8, tampas: 2 });
      var w = new THREE.Vector3(0.026, -0.066, 0.092).applyMatrix4(o.m);
      K.semTransformar(o);
      manga(o, [w.x, w.y, w.z], [w.x + 0.13, w.y - 0.16, w.z + 0.36]);
      R.direitaCabo = pronta();
      // esquerda: palma para cima, apoiando a telha (cano ao longo de Z) na origem
      o = new Obra(); o.variacao = 0.01;
      galho(o, [[-0.07, -0.082, 0.112, 0.025], [-0.052, -0.062, 0.072, 0.027], [-0.034, -0.05, 0.04, 0.034], [-0.012, -0.043, 0.006, 0.034], [-0.004, -0.04, -0.03, 0.026]], 6, pele, { suave: 1.1, tampas: 2 });
      for (i = 0; i < 4; i++) {
        z = 0.028 - i * 0.0225;
        galho(o, [[0.0, -0.043, z, 0.0125], [0.03, -0.03, z - 0.004, 0.0115], [0.038, -0.004, z - 0.006, 0.0108], [0.029, 0.018, z - 0.006, 0.009]], 5, pele, { suave: 0.8, tampas: 2 });
      }
      galho(o, [[-0.03, -0.034, 0.02, 0.017], [-0.037, -0.006, -0.006, 0.0135], [-0.029, 0.014, -0.034, 0.0095]], 5, pele, { suave: 0.9, tampas: 2 });
      manga(o, [-0.056, -0.066, 0.082], [-0.19, -0.23, 0.36]);
      R.esquerda = pronta();
      // esquerda na arma curta: o punho espelhado e um pouco maior, por cima dos dedos da direita
      o = new Obra(); o.variacao = 0.01;
      o.m = new THREE.Matrix4().makeTranslation(-0.003, -0.018, -0.008).multiply(new THREE.Matrix4().makeRotationY(-0.35)).multiply(new THREE.Matrix4().makeScale(-1.16, 0.96, 1.16));
      punhoFechado(o, pele);
      w.set(0.026, -0.066, 0.092).applyMatrix4(o.m);
      K.semTransformar(o);
      manga(o, [w.x, w.y, w.z], [w.x - 0.16, w.y - 0.16, w.z + 0.34]);
      R.esquerdaCurta = pronta();
      R.dispose = function () { R.direita.dispose(); R.direitaCabo.dispose(); R.esquerda.dispose(); R.esquerdaCurta.dispose(); };
      return R;
    });
  }

  Malhas.arma = arma;
  Malhas.armas = Object.keys(ARMAS);
  Malhas.armaInfo = armaInfo;
  Malhas.maos = maos;
})();
