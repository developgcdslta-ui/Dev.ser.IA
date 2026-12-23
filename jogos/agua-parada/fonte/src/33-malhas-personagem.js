// Malhas · personagem: o sobrevivente e o Afogado em 10 partes rígidas, as poses e a montagem.
//
//   Malhas.partes(variante)     'sobrevivente' (padrão) | 'afogado' → { geometrias, medidas, dispose }
//   Malhas.aparencias(variante) lista de tons por parte (hex, na ordem de medidas.ordem) para a cor
//                               da instância: várias roupas e peles sem uma chamada a mais
//   Malhas.pose(tipo, fase, saida, mira)    tipos em Malhas.poses; `mira` = inclinação do olhar
//   Malhas.poseDupla(pernas, faseP, tronco, faseT, saida, mira)   andar e mirar ao mesmo tempo
//   Malhas.boneco(pose, x, y, z, rumo, escala, matrizes)          10 matrizes, sem alocar
//   Malhas.armaNaMao(pose, matrizes, saida, id)  Matrix4 para desenhar `Malhas.arma(id)` na mão direita
//
// Cada parte tem a origem NA ARTICULAÇÃO: cabeça no pescoço, tronco no quadril, braço no ombro,
// antebraço no cotovelo, perna no quadril, canela no joelho. As 6 primeiras estão na ordem antiga.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, torno = K.torno, folha = K.folha, Obra = K.Obra;
  var BONECO = {
    altura: 1.8, frente: '+Z',
    quadril: 0.86,                    // altura do quadril (origem do tronco e das pernas)
    quadrilX: 0.095,                  // cada perna fica a ±quadrilX
    pescoco: 0.585,                    // do quadril ao pescoço (origem da cabeça), ao longo do tronco
    ombro: 0.505,                     // do quadril ao ombro, ao longo do tronco
    ombroX: 0.2,                      // cada braço fica a ±ombroX
    braco: 0.29, antebraco: 0.25,     // ombro → cotovelo → punho
    mao: 0.33,                        // cotovelo → centro da mão fechada
    perna: 0.43, canela: 0.43,        // quadril → joelho → sola
    olhos: 1.66,                      // altura da câmera em 1ª pessoa
    ordem: ['cabeca', 'tronco', 'bracoE', 'bracoD', 'pernaE', 'pernaD', 'antebracoE', 'antebracoD', 'canelaE', 'canelaD'],
  };
  // Cores do sobrevivente: jaqueta azul-petróleo gasta (contrasta com o mato), mochila de lona.
  var TOM = {
    pele: 0xb58560, cabelo: 0x2a211b, jaqueta: 0x46606b, jaquetaEscura: 0x33474f, gola: 0x7b6a4e, calca: 0x5a5346,
    bota: 0x3b2c21, sola: 0x1d1a17, lona: 0x8a7046, lonaEscura: 0x64502f, alca: 0x3d3527, camisa: 0x9c9482, manta: 0x7d4636,
    // o Afogado é pálido de propósito: a cor da instância dá a roupa e a pele de cada um
    aPele: 0xa9b3a0, aPeleEscura: 0x7f8c7c, aCabelo: 0x2c302b, aCamisa: 0xc6c5b8, aCalca: 0xa5a49c, aAlga: 0x3f4f2c, aOlho: 0xe6ecd8, aPano: 0x8e8d80,
  };

  // ── cabeça ───────────────────────────────────────────────────────────────────────────────
  // Anéis de 8 lados com um vértice bem na frente; olhos, sobrancelha e boca assentam na superfície
  // calculada por `zEm`.
  var FACE = [ // y, centro z, meia largura, meia profundidade
    [0.082, 0.004, 0.044, 0.06], [0.104, 0.012, 0.056, 0.09], [0.15, 0.004, 0.071, 0.094], [0.206, -0.003, 0.078, 0.09], [0.23, -0.004, 0.08, 0.099], [0.28, -0.012, 0.08, 0.098], [0.322, -0.018, 0.06, 0.077]];
  function zEm(x, y) {
    for (var i = 0; i < FACE.length - 2 && FACE[i + 1][0] < y; i++);
    var A = FACE[i], B = FACE[i + 1], t = (y - A[0]) / (B[0] - A[0]), c = A[1] + (B[1] - A[1]) * t, rx = A[2] + (B[2] - A[2]) * t, rz = A[3] + (B[3] - A[3]) * t;
    var q = Math.pow(0.7071, 2 / 2.3), xl = rx * q, zl = rz * q;      // vértice a 45°
    return c + rz + (zl - rz) * Math.min(1, Math.abs(x) / xl);
  }
  function mancha(o, x0, x1, y0, y1, cor, sobra, queda) {              // retângulo colado no rosto (um lado só)
    var e = sobra || 0.002, q = queda || 0;
    folha(o, [x0, y0, zEm(x0, y0) + e, x1, y0 + q, zEm(x1, y0) + e, x1, y1 + q, zEm(x1, y1) + e, x0, y1, zEm(x0, y1) + e], cor, 0, 0, 1);
  }
  function cabeca(af) {
    var o = new Obra(), s, i, pele = af ? TOM.aPele : TOM.pele, cab = af ? TOM.aCabelo : TOM.cabelo, L = [], f;
    o.variacao = 0.015;
    if (af) K.transformar(o, 0, -0.016, 0.03, 0.15, 0, 0.06);          // pescoço vencido, cabeça caída
    torno(o, 'y', af ? 5 : 6, [[-0.05, 0, -0.012, 0.066, 0.068, pele, 2], [0.105, 0, -0.014, 0.056, 0.058, pele, 2]], { tampas: 0, suave: 1.2, giro: 0.52 });
    for (i = 0; i < (af ? 7 : 6); i++) { f = FACE[i]; if (af && (i === 0 || i === 4)) continue; L.push([f[0], 0, f[1], f[2] * (af && i === 2 ? 0.9 : 1), f[3], af && i > 4 ? cab : pele, 2.3]); }
    torno(o, 'y', 8, L, {
      giro: Math.PI / 2, tampas: af ? 2 : 1, suave: 0.85,
      ajustar: function (a, k, p) {
        if (Math.abs(p[1] - 0.206) < 0.001 && p[2] > 0.03 && Math.abs(p[0]) > 0.01) p[2] -= af ? 0.014 : 0.006;   // órbita
        if (af && p[1] > 0.25) { p[1] += 0.014 * (K.acaso(k + a) - 0.5); if (p[2] < 0.03) { p[0] *= 1.07; p[2] -= 0.01; } }
      },
    });
    // nariz: cunha
    var n0 = zEm(0, 0.21), n1 = zEm(0, 0.158), P = [0, 0.216, n0 + 0.004], Q = [0, 0.166, n1 + 0.022], B = [0, 0.153, n1 + 0.003];
    for (s = -1; s <= 1; s += 2) {
      var A = [s * 0.017, 0.157, zEm(0.017, 0.157) + 0.001];
      folha(o, P.concat(Q, A), pele, s, 0, 0.6); folha(o, Q.concat(A, B), pele, s * 0.3, -1, 0.3);
      if (af) {
        mancha(o, s * 0.018, s * 0.05, 0.196, 0.216, TOM.aOlho, 0.005, -0.003);
        mancha(o, 0, s * 0.026, 0.117, 0.139, 0x34382f, 0.002, -0.004);              // boca entreaberta
      } else {
        mancha(o, s * 0.018, s * 0.049, 0.196, 0.211, 0xcfc8ba, 0.002);
        mancha(o, s * 0.026, s * 0.04, 0.195, 0.212, 0x2b1c12, 0.0032);
        mancha(o, s * 0.012, s * 0.056, 0.22, 0.23, cab, 0.003, 0.002);              // sobrancelha
        mancha(o, 0, s * 0.025, 0.127, 0.134, 0x7d4d3c, 0.002);
        folha(o, [s * 0.075, 0.172, 0.006, s * 0.092, 0.178, -0.016, s * 0.095, 0.218, -0.02, s * 0.077, 0.222, 0.006], pele, s, 0, 0.6);  // orelha
        folha(o, [s * 0.076, 0.172, -0.03, s * 0.092, 0.178, -0.016, s * 0.095, 0.218, -0.02], pele, s, 0, -0.6);
      }
    }
    if (af) {
      // cabelo molhado escorrido na testa e um fio de alga
      var M = [[-0.05, 0.022], [0.018, 0.03], [0.058, 0.012]];
      for (i = 0; i < 3; i++) { var x = M[i][0]; folha(o, [x - 0.02, 0.29, zEm(Math.abs(x), 0.28) + 0.004, x + 0.02, 0.29, zEm(Math.abs(x), 0.28) + 0.004, x + 0.006, 0.235 - M[i][1], zEm(Math.abs(x), 0.23) + 0.009], cab, 0, 0, 1); }
      K.folhaDupla(o, [0.062, 0.31, 0.02, 0.09, 0.28, -0.005, 0.1, 0.12, 0.012], TOM.aAlga, 1, 0, 0.3);
    } else {
      // cabelo: calota com a franja desencontrada e a parte de trás até a nuca
      torno(o, 'y', 8, [[0.246, 0, -0.01, 0.087, 0.105, cab, 2.3], [0.3, 0, -0.014, 0.087, 0.105, cab, 2.3], [0.348, 0, -0.02, 0.05, 0.062, cab, 2.1]], { giro: Math.PI / 2, tampas: 2, suave: 0.9,
        ajustar: function (a, k, p) { if (a === 0 && p[2] > 0.02) p[1] += k === 0 ? 0.026 : 0.012; else if (a) p[1] += 0.014 * (K.acaso(k * 3 + a) - 0.4); } });
      torno(o, 'y', 8, [[0.128, 0, -0.016, 0.066, 0.074, cab, 2.2], [0.25, 0, -0.01, 0.0875, 0.105, cab, 2.2]], { giro: Math.PI / 2, tampas: 0, arco: [2, 6], suave: 0.9, ajustar: function (a, k, p) { if (!a && (k === 2 || k === 6)) { p[1] = 0.19; p[0] *= 1.27; p[2] += 0.01; } } });
    }
    K.semTransformar(o);
    K.acabar(o, { tom: 0.05, escala: 0.06, oc: 0.07, forca: 0.55 });
    var g = K.geometria(o);
    g.scale(1.05, 1.05, 1.05); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  // ── tronco ───────────────────────────────────────────────────────────────────────────────
  // Frente do tronco em (x, y): o que é colado no peito (zíper, alça, bolso, rasgo) sai daqui.
  function frenteDe(aneis, x, y, sobra) {
    for (var i = 0; i < aneis.length - 2 && aneis[i + 1][0] < y; i++);
    var A = aneis[i], B = aneis[i + 1], t = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0]))), e = 2 / 2.5, p = Math.pow(0.9239, e), m = Math.pow(0.3827, e);
    var rx = A[3] + (B[3] - A[3]) * t, rz = A[4] + (B[4] - A[4]) * t, c = A[2] + (B[2] - A[2]) * t, ax = Math.abs(x), z;
    z = ax <= m * rx ? p * rz : (p + (m - p) * Math.min(1.1, (ax - m * rx) / ((p - m) * rx))) * rz;
    return c + z + (sobra || 0.003);
  }
  function colado(o, aneis, pts, cor, sobra) {                          // pts = [x,y, x,y...] no peito
    var L = [], i;
    for (i = 0; i < pts.length; i += 2) L.push(pts[i], pts[i + 1], frenteDe(aneis, pts[i], pts[i + 1], sobra));
    folha(o, L, cor, 0, 0.1, 1);
  }
  function tronco(af) {
    var o = new Obra(), s, i, g = Math.PI / 8, R;
    o.variacao = 0.015;
    if (af) {
      var C = TOM.aCamisa;
      R = [[-0.05, 0, 0.0, 0.182, 0.136, C, 2.5], [0.16, 0, 0.0, 0.148, 0.106, C, 2.5], [0.46, 0, -0.014, 0.198, 0.112, C, 2.5], [0.562, 0, -0.01, 0.115, 0.08, C, 2.3]];
      torno(o, 'y', 8, R, { giro: g, tampas: 2, suave: 1.1, ajustar: function (a, k, p) { if (a === 0) p[1] -= 0.08 * K.acaso(k * 7 + 3); } }); // barra rasgada
      colado(o, R, [0.03, 0.37, 0.085, 0.33, 0.075, 0.2, 0.045, 0.17], TOM.aPele); // rasgo com a pele à mostra
      colado(o, R, [-0.05, 0.05, -0.012, 0.075, -0.02, -0.02], TOM.aPano);
      K.folhaDupla(o, [-0.14, 0.5, -0.03, -0.085, 0.545, 0.03, -0.095, 0.27, 0.125], TOM.aAlga, -0.3, 0.5, 1);   // alga no ombro
      K.acabar(o, { tom: 0.16, escala: 0.16, oc: 0.16, forca: 0.55 });
      molhar(o, 0.3, 0.45);
      return K.geometria(o);
    }
    var J = TOM.jaqueta, D = TOM.jaquetaEscura;
    torno(o, 'y', 8, [[-0.1, 0, 0, 0.12, 0.088, TOM.calca, 2.4], [0.0, 0, 0, 0.16, 0.112, TOM.calca, 2.5]], { giro: g, tampas: 1, suave: 0.9 });
    R = [[-0.055, 0, 0, 0.186, 0.142, J, 2.5], [0.13, 0, 0.002, 0.158, 0.118, J, 2.5], [0.33, 0, 0.004, 0.193, 0.132, J, 2.5], [0.485, 0, -0.008, 0.192, 0.106, J, 2.5], [0.59, 0, -0.012, 0.078, 0.07, J, 2.2]];
    torno(o, 'y', 8, R, { giro: g, tampas: 0, suave: 1.0 });
    folha(o, [-0.17, -0.054, -0.06, 0.17, -0.054, -0.06, 0.09, -0.054, 0.12, -0.09, -0.054, 0.12], D, 0, -1, 0);
    torno(o, 'y', 8, [[0.558, 0, -0.012, 0.092, 0.083, D, 2], [0.64, 0, -0.018, 0.08, 0.076, D, 2]], { giro: Math.PI / 2 + g, tampas: 0, arco: [0, 7], suave: 0.9 }); // gola aberta na frente
    colado(o, R, [-0.05, 0.6, 0.05, 0.6, 0.0, 0.49], TOM.camisa, 0.006);
    for (i = 0; i < 3; i++) colado(o, R, [-0.006, R[i][0], 0.006, R[i][0], 0.006, R[i + 1][0], -0.006, R[i + 1][0]], 0x232a2c, 0.003); // zíper
    for (s = -1; s <= 1; s += 2) {
      colado(o, R, [s * 0.035, 0.29, s * 0.088, 0.29, s * 0.088, 0.325, s * 0.035, 0.325], D, 0.006);
      colado(o, R, [s * 0.05, 0.015, s * 0.08, 0.075, s * 0.095, 0.07, s * 0.065, 0.01], D, 0.003);
      // alça da mochila: do alto das costas, por cima do ombro, à axila
      var A = [[0.115, 0.5, -0.11], [0.112, 0.556, -0.02], [0.112, 0.475, 0], [0.12, 0.32, 0], [0.165, 0.19, 0]];
      for (i = 2; i < 5; i++) A[i][2] = frenteDe(R, A[i][0], A[i][1], 0.004);
      for (i = 0; i < 4; i++) folha(o, [s * (A[i][0] - 0.021), A[i][1] + 0.007, A[i][2] + 0.006, s * (A[i][0] + 0.021), A[i][1], A[i][2], s * (A[i + 1][0] + 0.021), A[i + 1][1], A[i + 1][2], s * (A[i + 1][0] - 0.021), A[i + 1][1] + 0.007, A[i + 1][2] + 0.006], TOM.alca, 0, i < 2 ? 1 : 0.1, i < 2 ? (i ? 0.6 : -0.6) : 1);
    }
    // mochila: corpo, bolso e manta enrolada com duas correias
    torno(o, 'y', 8, [[0.05, 0, -0.19, 0.122, 0.07, TOM.lona, 3.4], [0.36, 0, -0.192, 0.132, 0.084, TOM.lonaEscura, 3.4], [0.455, 0, -0.165, 0.1, 0.05, TOM.lonaEscura, 3]], { giro: g, suave: 0.7 });
    K.perfil(o, [-0.255, 0.085, -0.32, 0.1, -0.315, 0.215, -0.262, 0.245], -0.085, 0.085, 'x', TOM.lona, TOM.lonaEscura, [null, null, TOM.lonaEscura, false]);
    K.cil(o, -0.16, 0.505, -0.175, 0.056, 0.056, 0.32, 6, TOM.manta, 'x', 3, 0.2, 0x5d3328);
    for (s = -1; s <= 1; s += 2) folha(o, [s * 0.09 - 0.01, 0.49, -0.235, s * 0.09 + 0.01, 0.49, -0.235, s * 0.09 + 0.01, 0.35, -0.276, s * 0.09 - 0.01, 0.35, -0.276], TOM.alca, 0, 0.1, -1);
    K.acabar(o, { tom: 0.1, escala: 0.14, oc: 0.16, forca: 0.65 });
    return K.geometria(o);
  }
  // Roupa encharcada: escurece de baixo para cima (y no referencial da parte).
  function molhar(o, ate, quanto) {
    for (var i = 0; i < o.p.length; i += 3) { var k = Math.max(0, Math.min(1, (ate - o.p[i + 1]) / 0.35)) * quanto, f = 1 - k; o.c[i] *= f * (1 - 0.08 * k); o.c[i + 1] *= f; o.c[i + 2] *= f; }
  }

  // ── braços (feitos para o lado E, +X; o D é espelhado) ───────────────────────────────────
  function braco(af) {
    var o = new Obra(), C = af ? TOM.aCamisa : TOM.jaqueta;
    o.variacao = 0.015;
    if (af) {
      torno(o, 'y', 5, [[0.044, -0.05, -0.004, 0.018, 0.034, C, 2], [-0.015, -0.004, 0, 0.062, 0.064, C, 2], [-0.18, 0.004, 0, 0.055, 0.056, C, 2]], { tampas: 0, giro: 0.3, suave: 1.2, ajustar: function (a, k, p) { if (a === 2) p[1] -= 0.08 * K.acaso(k * 5 + 1); } });
      torno(o, 'y', 4, [[-0.15, 0, 0, 0.044, 0.044, TOM.aPele, 2], [-0.3, 0, 0, 0.037, 0.038, TOM.aPele, 2]], { tampas: 0, giro: 0.3, suave: 1.7 });
    } else torno(o, 'y', 6, [[0.046, -0.04, -0.004, 0.024, 0.034, C, 2], [0.02, -0.01, -0.002, 0.056, 0.06, C, 2], [-0.06, 0, 0, 0.066, 0.069, C, 2], [-0.29, 0.002, -0.002, 0.051, 0.055, C, 2]], { tampas: 0, suave: 1.2 });
    K.acabar(o, { tom: 0.1, escala: 0.1, oc: 0.1, forca: 0.5 });
    return K.geometria(o);
  }
  function antebraco(af) {
    var o = new Obra(), P = af ? TOM.aPele : TOM.pele, D = af ? TOM.aPeleEscura : TOM.pele, C = TOM.jaqueta;
    o.variacao = 0.015;
    if (af) torno(o, 'y', 5, [[0.012, 0, -0.002, 0.041, 0.043, P, 2], [-0.24, 0, 0, 0.027, 0.032, P, 2]], { tampas: 0, giro: 0.3, suave: 1.3 });
    else {
      torno(o, 'y', 6, [[0.035, 0, -0.004, 0.028, 0.03, C, 2], [-0.005, 0.001, -0.004, 0.053, 0.056, C, 2], [-0.19, 0, 0, 0.041, 0.045, TOM.jaquetaEscura, 2], [-0.243, 0, 0, 0.041, 0.045, 0x20282b, 2]], { tampas: 2, suave: 1.2 });
    }
    // mão: a palma olha para dentro (−X no lado E), o polegar para a frente, os dedos meio fechados
    torno(o, 'y', 4, af ? [[-0.23, 0, 0, 0.028, 0.036, D, 2.6], [-0.33, -0.004, 0.004, 0.022, 0.05, D, 2.6], [-0.43, -0.052, 0.008, 0.01, 0.034, D, 2.6]]
      : [[-0.225, 0, 0, 0.03, 0.036, P, 2.6], [-0.27, 0.002, 0.002, 0.027, 0.052, P, 2.6], [-0.345, -0.004, 0.004, 0.023, 0.053, P, 2.6], [-0.415, -0.036, 0.004, 0.013, 0.04, P, 2.6]], { giro: Math.PI / 4, tampas: 2, suave: 0.6 });
    K.galho(o, [[-0.004, -0.268, 0.036, 0.018], [-0.026, -0.348, 0.066, 0.01]], af ? 3 : 4, D, { tampas: 2, suave: 0.9 });
    K.acabar(o, { tom: 0.09, escala: 0.09, oc: 0.07, forca: 0.5 });
    return K.geometria(o);
  }

  // ── pernas ───────────────────────────────────────────────────────────────────────────────
  function perna(af) {
    var o = new Obra(), C = af ? TOM.aCalca : TOM.calca;
    o.variacao = 0.015;
    if (af) torno(o, 'y', 5, [[0.03, -0.012, 0, 0.07, 0.085, C, 2], [-0.44, 0, 0.004, 0.06, 0.066, C, 2]], { tampas: 0, giro: 0.95, suave: 1.3 });
    else {
      torno(o, 'y', 6, [[0.05, -0.016, 0, 0.052, 0.068, C, 2], [-0.07, 0.002, 0, 0.09, 0.098, C, 2], [-0.425, 0, 0.006, 0.066, 0.071, C, 2]], { tampas: 0, suave: 1.2 });
      folha(o, [0.0965, -0.17, 0.038, 0.0965, -0.17, -0.038, 0.09, -0.28, -0.034, 0.09, -0.28, 0.034], 0x4a4439, 1, 0, 0);  // bolso lateral
    }
    K.acabar(o, { tom: 0.12, escala: 0.13, oc: 0.12, forca: 0.45 });
    if (af) molhar(o, 0.05, 0.3);
    return K.geometria(o);
  }
  function canela(af, lado) {
    var o = new Obra(), C = af ? TOM.aCalca : TOM.calca, i, k, po = K.rgb(COR.sujeira);
    o.variacao = 0.015;
    if (af) {
      var cp = lado ? TOM.aPeleEscura : 0x3a352e;
      if (lado) {                                       // perna rasgada no joelho, pé descalço
        torno(o, 'y', 5, [[0.02, 0, 0, 0.058, 0.063, C, 2], [-0.11, 0, 0, 0.064, 0.068, C, 2]], { tampas: 0, giro: 0.95, suave: 1.2, ajustar: function (a, q, p) { if (a) p[1] -= 0.09 * K.acaso(q * 9 + 2); } });
        torno(o, 'y', 4, [[-0.08, 0, -0.004, 0.05, 0.054, TOM.aPele, 2], [-0.4, 0, -0.012, 0.032, 0.038, TOM.aPele, 2]], { tampas: 0, giro: 0.78, suave: 1.7 });
      } else torno(o, 'y', 5, [[0.02, 0, 0, 0.058, 0.063, C, 2], [-0.375, 0, -0.008, 0.056, 0.062, C, 2]], { tampas: 0, giro: 0.95, suave: 1.2, ajustar: function (a, q, p) { if (a) p[1] -= 0.035 * K.acaso(q * 9 + 2); } });
      K.perfil(o, [-0.07, -0.43, 0.16, -0.43, 0.15, -0.4, 0.035, -0.35, -0.06, -0.35], -0.038, 0.042, 'x', cp, cp, [false]);
      K.acabar(o, { tom: 0.12, escala: 0.13, oc: 0.1, forca: 0.55 });
      molhar(o, -0.05, 0.4);
      return K.geometria(o);
    }
    // joelho sugerido (o anel de cima avança); barra da calça dentro da bota
    torno(o, 'y', 6, [[0.02, 0, 0.012, 0.062, 0.068, C, 2], [-0.12, 0, -0.008, 0.066, 0.071, C, 2], [-0.255, 0, -0.004, 0.058, 0.062, C, 2]], { tampas: 0, suave: 1.2 });
    torno(o, 'y', 6, [[-0.235, 0, -0.004, 0.061, 0.066, TOM.bota, 2], [-0.4, 0, -0.012, 0.047, 0.057, TOM.bota, 2]], { tampas: 1, suave: 1.2 });
    torno(o, 'z', 6, [[-0.084, 0, -0.392, 0.036, 0.034, TOM.bota, 2.4], [-0.01, 0, -0.37, 0.047, 0.056, TOM.bota, 2.4], [0.09, 0.003, -0.392, 0.05, 0.038, TOM.bota, 2.4], [0.17, 0.004, -0.406, 0.034, 0.022, TOM.bota, 2.4]],
      { suave: 0.75, ajustar: function (a, q, p) { if (p[1] < -0.4) p[1] = -0.43; } });
    for (i = 0; i < 2; i++) folha(o, [-0.02, -0.35 + i * 0.045, 0.051 - i * 0.002, 0.02, -0.35 + i * 0.045, 0.051 - i * 0.002, 0.02, -0.338 + i * 0.045, 0.052 - i * 0.002, -0.02, -0.338 + i * 0.045, 0.052 - i * 0.002], 0x8d7c5e, 0, 0, 1); // cadarço
    K.acabar(o, { tom: 0.12, escala: 0.12, oc: 0.1, forca: 0.5 });
    for (i = 0; i < o.p.length; i += 3) if (o.p[i + 1] < -0.3) { // poeira na bota
      k = (-0.3 - o.p[i + 1]) / 0.13 * 0.3; o.c[i] += (po[0] - o.c[i]) * k; o.c[i + 1] += (po[1] - o.c[i + 1]) * k; o.c[i + 2] += (po[2] - o.c[i + 2]) * k;
    }
    return K.geometria(o);
  }

  function partes(variante) {
    var af = variante === 'afogado';
    return K.guardar('partes|' + (af ? 'afogado' : 'sobrevivente'), function () {
      var b = braco(af), a = antebraco(af), p = perna(af), c = canela(af, false), h = cabeca(af), t = tronco(af), cd = af ? canela(true, true) : c;
      var L = [h, t, b, Malhas.espelhada(b), p, Malhas.espelhada(p), a, Malhas.espelhada(a), c, Malhas.espelhada(cd)];
      if (cd !== c) cd.dispose();
      return {
        variante: af ? 'afogado' : 'sobrevivente', geometrias: L, medidas: BONECO,
        cabeca: L[0], tronco: L[1], braco: L[2], perna: L[4], antebraco: L[6], canela: L[8],
        dispose: function () { for (var i = 0; i < L.length; i++) L[i].dispose(); },
      };
    });
  }

  // Tons por parte, na ordem de BONECO.ordem: [cabeça, tronco, braços, pernas, antebraços, canelas].
  function traje(pele, camisa, calca) { return [pele, camisa, camisa, camisa, calca, calca, pele, pele, calca, calca]; }
  var APARENCIAS = {
    sobrevivente: [traje(0xffffff, 0xffffff, 0xffffff)],
    afogado: [
      traje(0xe9f2e4, 0xa88f7a, 0x6f7c86),   // camisa de barro, jeans
      traje(0xd3e2dc, 0x7f94a0, 0x8a7a66),   // azul desbotado, cáqui
      traje(0xf2efdc, 0xd8d3c2, 0x5c5f62),   // branca encardida, calça escura
      traje(0xc3d4c0, 0x7d8560, 0x7b7368),   // uniforme verde
      traje(0xdfe0ea, 0x9a5f52, 0x64686f),   // vermelho gasto
      traje(0xccd9c4, 0x5f6466, 0xa19a86),   // moletom cinza
    ],
  };
  function aparencias(variante) { return APARENCIAS[variante] || APARENCIAS.sobrevivente; }

  // ── poses ────────────────────────────────────────────────────────────────────────────────
  // `fase` vai de 0 a 1 (um ciclo de passada, um golpe inteiro, ou do em pé ao chão). Não aloca.
  // Ângulos em radianos. Sem sufixo = rotation.x da parte: num membro pendurado, NEGATIVO leva para
  // a frente; no tronco e na cabeça, positivo inclina para a frente. O cotovelo dobra com antebraço
  // NEGATIVO e o joelho com canela POSITIVA. `z` e `y` no nome = os outros eixos. `altura` é o sobe
  // e desce do corpo, calculado para a sola encostar no chão; `lado` balança o quadril; `tombo`
  // deita o corpo pelos pés e `chao` levanta o corpo deitado. `punho*` gira a arma na mão.
  var CAMPOS = ['cabeca', 'cabecaY', 'cabecaZ', 'tronco', 'troncoY', 'troncoZ', 'bracoE', 'bracoEy', 'bracoEz', 'bracoD', 'bracoDy', 'bracoDz', 'antebracoE', 'antebracoD',
    'pernaE', 'pernaEz', 'pernaD', 'pernaDz', 'canelaE', 'canelaD', 'altura', 'lado', 'tombo', 'chao', 'punhoX', 'punhoY', 'punhoZ'];
  var DE_PERNA = ['pernaE', 'pernaEz', 'pernaD', 'pernaDz', 'canelaE', 'canelaD', 'altura', 'lado'];
  var DP = Math.PI * 2;
  // Curva por pontos [t, v, t, v...], suave entre eles.
  function curva(L, t) {
    var n = L.length;
    if (t <= L[0]) return L[1];
    for (var i = 2; i < n; i += 2) if (t < L[i]) { var u = (t - L[i - 2]) / (L[i] - L[i - 2]); u = u * u * (3 - 2 * u); return L[i - 1] + (L[i + 1] - L[i - 1]) * u; }
    return L[n - 1];
  }
  function positivo(v) { return v > 0 ? v : 0; }
  // Quanto a perna alcança para baixo do quadril, contando calcanhar e ponta do pé.
  function alcance(coxa, joelho) {
    var b = coxa + joelho, c = Math.cos(b), s = Math.sin(b);
    return BONECO.perna * Math.cos(coxa) + BONECO.canela * c + Math.max(-0.085 * s, 0.17 * s);
  }
  function assentar(s) { s.altura = Math.max(alcance(s.pernaE, s.canelaE), alcance(s.pernaD, s.canelaD)) - BONECO.quadril; }
  // Passada: amp = abertura da coxa, joelho = dobra no balanço, apoio = dobra com o pé no chão.
  function passada(s, a, amp, joelho, apoio, adiante) {
    s.pernaE = Math.sin(a) * amp - adiante; s.pernaD = -Math.sin(a) * amp - adiante;
    s.canelaE = apoio + joelho * Math.pow(positivo(-Math.cos(a + 0.4)), 1.3); s.canelaD = apoio + joelho * Math.pow(positivo(Math.cos(a + 0.4)), 1.3);
  }
  // Curvas dos golpes (fase 0..1): preparar, bater, voltar.
  var GOLPE_BRACO = [0, -0.5, 0.32, -2.75, 0.5, -0.75, 0.62, -0.35, 1, -0.5], GOLPE_COTOVELO = [0, -1.1, 0.32, -1.5, 0.48, -0.15, 0.65, -0.25, 1, -1.1];
  var GOLPE_GIRO = [0, 0, 0.32, -0.45, 0.52, 0.5, 1, 0], GOLPE_TRONCO = [0, 0.06, 0.32, -0.12, 0.52, 0.38, 0.7, 0.3, 1, 0.06], GOLPE_ABRE = [0, -0.1, 0.32, -0.4, 0.5, 0.35, 1, -0.1];
  var BOTE = [0, 0, 0.3, 0.35, 0.5, 1, 0.68, 0.9, 1, 0];

  function pose(tipo, fase, saida, mira) {
    var s = saida, a = fase * DP, sn = Math.sin(a), cs = Math.cos(a), k, i, f;
    for (i = 0; i < CAMPOS.length; i++) s[CAMPOS[i]] = 0;
    s.bracoEz = 0.09; s.bracoDz = -0.09; s.antebracoE = -0.16; s.antebracoD = -0.16; s.pernaEz = 0.035; s.pernaDz = -0.035;
    f = fase < 0 ? 0 : (fase > 1 ? 1 : fase);
    if (tipo === 'andando') {
      passada(s, a, 0.44, 0.85, 0.07, 0.06);
      s.bracoE = -sn * 0.42; s.bracoD = sn * 0.42; s.antebracoE = -0.3 - 0.22 * positivo(sn); s.antebracoD = -0.3 - 0.22 * positivo(-sn);
      s.tronco = 0.07 + 0.015 * Math.cos(a * 2); s.troncoY = -sn * 0.11; s.troncoZ = cs * 0.028; s.cabecaY = sn * 0.09; s.cabecaZ = -cs * 0.02; s.cabeca = -0.03;
      s.lado = cs * 0.022; assentar(s);
    } else if (tipo === 'correndo') {
      passada(s, a, 0.82, 1.55, 0.2, 0.22);
      s.bracoE = -sn * 0.85 - 0.05; s.bracoD = sn * 0.85 - 0.05; s.antebracoE = -1.35 - 0.25 * sn; s.antebracoD = -1.35 + 0.25 * sn; s.bracoEz = 0.14; s.bracoDz = -0.14;
      s.tronco = 0.27 + 0.03 * Math.cos(a * 2); s.troncoY = -sn * 0.2; s.troncoZ = cs * 0.035; s.cabeca = -0.18; s.cabecaY = sn * 0.17; s.cabecaZ = -cs * 0.03;
      s.lado = cs * 0.018; assentar(s); s.altura += 0.055 * sn * sn;
    } else if (tipo === 'agachado' || tipo === 'agachado-andando') {
      if (tipo === 'agachado') { s.pernaE = -1.5; s.canelaE = 1.75; s.pernaD = -0.75; s.canelaD = 1.72; k = sn * 0.01; }
      else { s.pernaE = -1.08 + sn * 0.42; s.pernaD = -1.08 - sn * 0.42; s.canelaE = 1.4 + 0.5 * positivo(-cs); s.canelaD = 1.4 + 0.5 * positivo(cs); s.troncoY = -sn * 0.1; s.lado = cs * 0.02; k = 0; }
      s.pernaEz = 0.12; s.pernaDz = -0.12; s.tronco = 0.5 + k; s.cabeca = -0.4 - k;
      s.bracoE = -0.75 - sn * (tipo === 'agachado' ? 0.02 : 0.15); s.bracoD = -0.6 + sn * (tipo === 'agachado' ? 0.02 : 0.15); s.antebracoE = -0.95; s.antebracoD = -1.0;
      assentar(s);
    } else if (tipo === 'pulando') {                     // 0 = saiu do chão, 0,5 = no alto, 1 = vai tocar
      k = Math.sin(f * Math.PI);
      s.pernaE = -0.25 - 0.75 * k; s.canelaE = 0.3 + 1.05 * k; s.pernaD = 0.3 - 0.35 * k; s.canelaD = 0.25 + 0.75 * k;
      s.bracoE = -0.4 - 0.7 * k; s.bracoD = 0.25 - 0.8 * k; s.bracoEz = 0.25 + 0.35 * k; s.bracoDz = -0.25 - 0.35 * k; s.antebracoE = -0.7; s.antebracoD = -0.7;
      s.tronco = 0.12 + 0.16 * k; s.cabeca = -0.1;
    } else if (tipo === 'ferido') {                      // manca da perna direita, mão na barriga
      s.pernaE = sn * 0.36 - 0.12; s.pernaD = -sn * 0.18 - 0.1; s.canelaE = 0.14 + 0.7 * positivo(-Math.cos(a + 0.4)); s.canelaD = 0.3 + 0.18 * positivo(cs);
      s.bracoE = -sn * 0.22 - 0.12; s.antebracoE = -0.45; s.bracoD = -0.28; s.bracoDy = 0.62; s.bracoDz = -0.28; s.antebracoD = -1.55;
      s.tronco = 0.3 + 0.04 * positivo(-cs); s.troncoZ = -0.1 + 0.07 * cs; s.troncoY = 0.08 - sn * 0.06; s.cabeca = -0.1; s.cabecaZ = 0.07; s.lado = 0.018 + cs * 0.02; assentar(s);
    } else if (tipo === 'mirando' || tipo === 'mirando-longa' || tipo === 'mirando-curta') {
      var L = tipo === 'mirando-curta' ? MIRA_CURTA : MIRA_LONGA;
      s.bracoD = L[0]; s.bracoDy = L[1]; s.bracoDz = L[2]; s.antebracoD = L[3]; s.bracoE = L[4]; s.bracoEy = L[5]; s.bracoEz = L[6]; s.antebracoE = L[7];
      s.punhoX = L[8]; s.punhoY = L[9]; s.punhoZ = L[10]; s.troncoY = L[11]; s.cabecaY = -L[11]; s.cabecaZ = L[12]; s.cabeca = L[13];
      s.pernaE = -0.34; s.canelaE = 0.3; s.pernaD = 0.2; s.canelaD = 0.16; s.pernaEz = 0.08; s.pernaDz = -0.12;
      s.tronco = 0.0 + sn * 0.006 + (Number.isFinite(mira) ? mira : 0); assentar(s);
    } else if (tipo === 'golpeando') {
      s.bracoD = curva(GOLPE_BRACO, f); s.antebracoD = curva(GOLPE_COTOVELO, f); s.bracoDz = curva(GOLPE_ABRE, f); s.troncoY = curva(GOLPE_GIRO, f); s.tronco = curva(GOLPE_TRONCO, f);
      s.cabecaY = -s.troncoY * 0.8; s.cabeca = -s.tronco * 0.5; s.bracoE = -0.55 - s.troncoY * 0.7; s.antebracoE = -1.15; s.bracoEz = 0.2; s.punhoX = 0.25;
      k = curva(BOTE, f); s.pernaE = -0.2 - 0.32 * k; s.canelaE = 0.22 + 0.3 * k; s.pernaD = 0.16 + 0.22 * k; s.canelaD = 0.2 + 0.1 * k; assentar(s);
    } else if (tipo === 'atacando') {                    // tapa largo com o braço direito
      k = curva(BOTE, f);
      s.bracoD = curva(GOLPE_BRACO, f) * 0.8; s.bracoDz = curva(GOLPE_ABRE, f) - 0.15; s.antebracoD = -0.5 + 0.3 * k; s.bracoE = -0.7 - 0.45 * k; s.antebracoE = -0.6; s.bracoEz = 0.15;
      s.troncoY = curva(GOLPE_GIRO, f); s.tronco = 0.16 + 0.3 * k; s.cabeca = -0.12 * k; s.cabecaY = -s.troncoY * 0.7; s.cabecaZ = 0.12;
      s.pernaE = -0.15 - 0.35 * k; s.canelaE = 0.2 + 0.25 * k; s.pernaD = 0.15 + 0.2 * k; s.canelaD = 0.18; assentar(s);
    } else if (tipo === 'arrastando') {                  // Afogado andando: puxa a perna direita, torto
      s.pernaE = sn * 0.34 - 0.12; s.canelaE = 0.16 + 0.55 * positivo(-Math.cos(a + 0.35)); s.pernaD = -sn * 0.24 + 0.08; s.canelaD = 0.12 + 0.12 * positivo(cs); s.pernaDz = -0.09;
      s.tronco = 0.24 + 0.05 * Math.cos(a * 2 + 0.6); s.troncoZ = 0.1 + 0.09 * cs; s.troncoY = -0.12 - 0.13 * sn; s.lado = 0.03 * cs;
      s.cabeca = 0.1 + 0.05 * Math.sin(a * 2); s.cabecaZ = 0.26 + 0.06 * sn; s.cabecaY = 0.12;
      s.bracoE = -0.72 + 0.1 * Math.sin(a + 0.8); s.antebracoE = -0.75 - 0.1 * cs; s.bracoEz = 0.14; s.bracoD = -0.12 + 0.2 * Math.sin(a - 0.5); s.antebracoD = -0.22; s.bracoDz = -0.16; assentar(s);
    } else if (tipo === 'perseguindo') {                 // o mesmo corpo, mais depressa, braços à frente
      passada(s, a, 0.56, 1.0, 0.22, 0.16); s.canelaD *= 0.6;
      s.tronco = 0.4 + 0.05 * Math.cos(a * 2); s.troncoZ = 0.05 + 0.08 * cs; s.troncoY = -0.16 * sn; s.lado = 0.03 * cs; s.cabeca = -0.22; s.cabecaZ = 0.18 + 0.05 * sn;
      s.bracoE = -1.35 + 0.14 * sn; s.antebracoE = -0.4; s.bracoEz = 0.08; s.bracoD = -1.05 - 0.16 * sn; s.antebracoD = -0.7; s.bracoDz = -0.12; assentar(s); s.altura += 0.02 * sn * sn;
    } else if (tipo === 'agarrando') {                   // bote com os dois braços
      k = curva(BOTE, f);
      s.bracoE = -0.95 - 0.75 * k; s.bracoD = -0.85 - 0.8 * k; s.antebracoE = -0.9 + 0.68 * k; s.antebracoD = -0.8 + 0.6 * k; s.bracoEy = 0.2 - 0.42 * k; s.bracoDy = -0.2 + 0.42 * k; s.bracoEz = 0.28 - 0.2 * k; s.bracoDz = -0.28 + 0.2 * k;
      s.tronco = 0.16 + 0.36 * k; s.cabeca = -0.05 - 0.3 * k; s.cabecaZ = 0.2 - 0.1 * k; s.pernaE = -0.12 - 0.5 * k; s.canelaE = 0.2 + 0.35 * k; s.pernaD = 0.12 + 0.3 * k; s.canelaD = 0.2; assentar(s);
    } else if (tipo === 'caido' || tipo === 'caindo') {  // 'caido' tomba de costas; 'caindo', de bruços
      var tras = tipo === 'caido' ? -1 : 1, j = Math.sin(Math.min(1, f * 1.5) * Math.PI);
      k = f * f * (3 - 2 * f); k = k * k * (2 - k);
      s.tombo = tras * Math.PI / 2 * k; s.chao = (tras < 0 ? 0.125 : 0.13) * k;
      s.pernaE = -0.5 * j - 0.1 * k; s.canelaE = 0.95 * j + 0.22 * k; s.pernaD = -0.35 * j; s.canelaD = 0.85 * j + 0.05 * k; s.pernaEz = 0.035 + 0.14 * k; s.pernaDz = -0.035 - 0.16 * k;
      assentar(s); s.altura *= 1 - k;
      s.tronco = 0.25 * j * tras * -0.4; s.cabeca = tras < 0 ? 0.3 * j - 0.05 * k : 0.3 * j - 0.1 * k; s.cabecaY = 0.65 * k; s.cabecaZ = 0.12 * (1 - k);
      s.bracoE = -0.5 * j + (tras < 0 ? 0.08 : -0.12) * k; s.bracoD = -0.9 * j + (tras < 0 ? 0.05 : -0.1) * k; s.bracoEz = 0.09 + 1.0 * k; s.bracoDz = -0.09 - 0.55 * k; s.antebracoE = -0.25 - 0.15 * k; s.antebracoD = -0.3 + 0.1 * k;
      if (tras > 0) { s.bracoEz += 0.7 * k; s.pernaE = -0.5 * j; s.canelaE = 0.95 * j + 0.05 * k; }
    } else if (tipo === 'parado-afogado') {              // balança, ombros caídos, cabeça de lado
      s.tronco = 0.2 + 0.03 * sn; s.troncoZ = 0.05 * Math.sin(a + 1); s.troncoY = 0.06 * cs; s.cabeca = 0.2 + 0.05 * Math.sin(a + 0.7); s.cabecaZ = 0.24 + 0.05 * cs; s.cabecaY = 0.1 * sn;
      s.bracoE = -0.22 + 0.05 * sn; s.bracoD = -0.14 - 0.05 * sn; s.antebracoE = -0.28; s.antebracoD = -0.18; s.pernaE = -0.12; s.canelaE = 0.2; s.pernaD = 0.06; s.canelaD = 0.1; s.lado = 0.015 * sn; assentar(s);
    } else {                                             // 'parado': respira e troca o peso de lado
      s.tronco = 0.02 + sn * 0.012; s.troncoZ = 0.012 * cs; s.cabeca = -0.015 - sn * 0.012; s.cabecaY = 0.06 * cs;
      s.bracoE = -0.03 + sn * 0.02; s.bracoD = -0.05 - sn * 0.015; s.bracoEz = 0.11 + sn * 0.012; s.bracoDz = -0.11 - sn * 0.012; s.antebracoE = -0.24 - sn * 0.02; s.antebracoD = -0.28 - sn * 0.02;
      s.pernaE = -0.05; s.canelaE = 0.07; s.pernaD = 0.03; s.canelaD = 0.05; s.pernaEz = 0.06; s.pernaDz = -0.07; s.lado = 0.008; assentar(s);
    }
    return s;
  }
  // Ângulos da mira, achados por busca (a mão direita no punho, a esquerda na telha, o cano em +Z):
  // braçoD x,y,z, antebraçoD, braçoE x,y,z, antebraçoE, punho x,y,z, tronco y, cabeça z, cabeça x
  var MIRA_LONGA = [-0.668, 0.645, -0.84, -1.699, -1.193, 0.026, 0.209, -0.626, 0.66, -0.558, -0.679, -0.5, 0.13, 0.2];
  var MIRA_CURTA = [-1.248, 0.309, -0.756, -0.898, -1.008, -0.214, 0.624, -1.198, 0.489, -0.564, -0.57, -0.1, 0.02, 0.06];

  var _pernas = {};
  function poseDupla(pernas, faseP, tronco, faseT, saida, mira) {
    var i;
    pose(pernas, faseP, _pernas); pose(tronco, faseT, saida, mira);
    for (i = 0; i < DE_PERNA.length; i++) saida[DE_PERNA[i]] = _pernas[DE_PERNA[i]];
    return saida;
  }

  // ── montagem ─────────────────────────────────────────────────────────────────────────────
  // Monta as matrizes de um boneco (na ordem de BONECO.ordem) para `setMatrixAt`. (x,y,z) = pés;
  // rumo = rotation.y; não aloca. Com só 6 matrizes na lista, monta as 6 primeiras partes.
  var _raiz = new THREE.Matrix4(), _peito = new THREE.Matrix4(), _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _c = new THREE.Matrix4();
  function parteEm(base, x, y, z, rx, ry, rz, alvo) {
    _a.makeTranslation(x, y, z);
    alvo.multiplyMatrices(base, _a);
    if (ry) { _b.makeRotationY(ry); alvo.multiply(_b); }
    if (rz) { _b.makeRotationZ(rz); alvo.multiply(_b); }
    if (rx) { _b.makeRotationX(rx); alvo.multiply(_b); }
  }
  function boneco(s, x, y, z, rumo, escala, matrizes) {
    var e = escala || 1, h = BONECO.quadril + s.altura, M = matrizes;
    _raiz.makeTranslation(x, y + s.chao * e, z);
    _a.makeRotationY(rumo || 0); _raiz.multiply(_a);
    if (s.tombo) { _a.makeRotationX(s.tombo); _raiz.multiply(_a); }
    if (e !== 1) { _a.makeScale(e, e, e); _raiz.multiply(_a); }
    parteEm(_raiz, s.lado, h, 0, s.tronco, s.troncoY, s.troncoZ, _peito);
    M[1].copy(_peito);
    parteEm(_peito, 0, BONECO.pescoco, 0, s.cabeca, s.cabecaY, s.cabecaZ, M[0]);
    parteEm(_peito, BONECO.ombroX, BONECO.ombro, 0, s.bracoE, s.bracoEy, s.bracoEz, M[2]);
    parteEm(_peito, -BONECO.ombroX, BONECO.ombro, 0, s.bracoD, s.bracoDy, s.bracoDz, M[3]);
    parteEm(_raiz, s.lado + BONECO.quadrilX, h, 0, s.pernaE, 0, s.pernaEz, M[4]);
    parteEm(_raiz, s.lado - BONECO.quadrilX, h, 0, s.pernaD, 0, s.pernaDz, M[5]);
    if (M.length < 10) return M;
    parteEm(M[2], 0, -BONECO.braco, 0, s.antebracoE, 0, 0, M[6]);
    parteEm(M[3], 0, -BONECO.braco, 0, s.antebracoD, 0, 0, M[7]);
    parteEm(M[4], 0, -BONECO.perna, 0, s.canelaE, 0, 0, M[8]);
    parteEm(M[5], 0, -BONECO.perna, 0, s.canelaD, 0, 0, M[9]);
    return M;
  }
  // Onde desenhar a arma: origem dela (a empunhadura) no centro da mão direita, cano no rumo do
  // antebraço, corrigido pelo punho da pose. Use depois de `boneco`, com as mesmas matrizes.
  var _virada = new THREE.Matrix4().set(-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
  function armaNaMao(s, matrizes, saida, id) {
    var info = id ? Malhas.armaInfo(id) : null;
    parteEm(matrizes[7], 0, -BONECO.mao, 0.012, s.punhoX, s.punhoY, s.punhoZ, _c);
    saida.multiplyMatrices(_c, _virada);
    if (!info || info.tipo !== 'corpo') { _a.makeTranslation(0, 0.05, -0.01); saida.multiply(_a); } // a mão fecha no meio do cabo, 5 cm abaixo da origem
    return saida;
  }

  K.TOM = TOM;
  Malhas.BONECO = BONECO;
  Malhas.partes = partes;
  Malhas.aparencias = aparencias;
  Malhas.pose = pose;
  Malhas.poseDupla = poseDupla;
  Malhas.boneco = boneco;
  Malhas.armaNaMao = armaNaMao;
  Malhas.poses = ['parado', 'andando', 'correndo', 'agachado', 'agachado-andando', 'pulando', 'ferido', 'mirando', 'mirando-curta', 'golpeando',
    'parado-afogado', 'arrastando', 'perseguindo', 'atacando', 'agarrando', 'caindo', 'caido'];
})();
