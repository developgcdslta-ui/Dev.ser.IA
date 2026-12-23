// Malhas · personagem: o sobrevivente e o Afogado em 10 partes rígidas, as poses e a montagem.
//
//   Malhas.partes(variante)     'sobrevivente' (padrão) | 'afogado' → { geometrias, medidas, dispose }
//   Malhas.aparencias(variante) lista de tons por parte (hex, na ordem de medidas.ordem) para a cor
//                               da instância: várias roupas e peles sem uma chamada a mais
//   Malhas.pose(tipo, fase, saida, mira, M) tipos em Malhas.poses; `mira` = inclinação do olhar;
//                               M = { passo, corrida, giro } da passada do sobrevivente (opcional)
//   Malhas.ciclo(vel, corrida)  metros por ciclo de passada; Malhas.pousos(tipo, M) fases em que os pés pousam
//   Malhas.viver / abaixar / assentar     mexem numa pose pronta: vida parada, joelhos que cedem, pés no chão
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
    tornozelo: 0.06,                  // da sola ao tornozelo (dobra no vertex shader dos Bonecos)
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
        torno(o, 'y', 5, [[0.052, 0, 0.002, 0.036, 0.04, C, 2], [0.0, 0, 0.004, 0.061, 0.067, C, 2], [-0.11, 0, 0, 0.064, 0.068, C, 2]], { tampas: 0, giro: 0.95, suave: 1.2, ajustar: function (a, q, p) { if (a > 1) p[1] -= 0.09 * K.acaso(q * 9 + 2); } });
        torno(o, 'y', 4, [[-0.08, 0, -0.004, 0.05, 0.054, TOM.aPele, 2], [-0.4, 0, -0.012, 0.032, 0.038, TOM.aPele, 2]], { tampas: 0, giro: 0.78, suave: 1.7 });
      } else torno(o, 'y', 5, [[0.052, 0, 0.002, 0.036, 0.04, C, 2], [0.0, 0, 0.004, 0.061, 0.067, C, 2], [-0.375, 0, -0.008, 0.056, 0.062, C, 2]], { tampas: 0, giro: 0.95, suave: 1.2, ajustar: function (a, q, p) { if (a > 1) p[1] -= 0.035 * K.acaso(q * 9 + 2); } });
      K.perfil(o, [-0.07, -0.43, 0.16, -0.43, 0.15, -0.4, 0.035, -0.35, -0.06, -0.35], -0.038, 0.042, 'x', cp, cp, [false]);
      K.acabar(o, { tom: 0.12, escala: 0.13, oc: 0.1, forca: 0.55 });
      molhar(o, -0.05, 0.4);
      return K.geometria(o);
    }
    // joelho sugerido (o anel de cima avança); barra da calça dentro da bota
    // e fecha por cima com uma calota no centro da junta: dobrado, não abre buraco
    torno(o, 'y', 6, [[0.062, 0, 0.004, 0.026, 0.03, C, 2], [0.034, 0, 0.007, 0.055, 0.06, C, 2], [-0.012, 0, 0.01, 0.0655, 0.072, C, 2], [-0.12, 0, -0.008, 0.066, 0.071, C, 2], [-0.255, 0, -0.004, 0.058, 0.062, C, 2]], { tampas: 0, suave: 1.2 });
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
  // NEGATIVO e o joelho com canela POSITIVA. `z` e `y` no nome = os outros eixos. `altura` e `ladoZ`
  // levam o quadril (para cima e para a frente) e `lado` o balança; as pernas são resolvidas para a
  // sola continuar onde pisou. `pernaY` vira o quadril com as pernas, `pernaP` vira só o plano da
  // passada e `canelaY` desvira o pé (andar de lado). `canelaEp`/`canelaDp` dobram o tornozelo (o pé é
  // articulado no vertex shader dos Bonecos, sem uma parte a mais; positivo = ponta para baixo). `tombo` inclina o corpo inteiro pelos pés (chão
  // em ladeira). `punho*` gira a arma na mão. Quem mistura só o tronco deixa de fora perna*, canela*,
  // altura, lado*, tombo e chao.
  var CAMPOS = ['cabeca', 'cabecaY', 'cabecaZ', 'tronco', 'troncoY', 'troncoZ', 'bracoE', 'bracoEy', 'bracoEz', 'bracoD', 'bracoDy', 'bracoDz', 'antebracoE', 'antebracoD',
    'pernaE', 'pernaEz', 'pernaD', 'pernaDz', 'canelaE', 'canelaD', 'canelaEp', 'canelaDp', 'altura', 'lado', 'ladoZ', 'pernaY', 'pernaP', 'canelaY', 'tombo', 'chao', 'punhoX', 'punhoY', 'punhoZ'];
  var DE_PERNA = ['pernaE', 'pernaEz', 'pernaD', 'pernaDz', 'canelaE', 'canelaD', 'canelaEp', 'canelaDp', 'altura', 'lado', 'ladoZ', 'pernaY', 'pernaP', 'canelaY'];
  var DP = Math.PI * 2, L1 = BONECO.perna, TORNOZELO = BONECO.tornozelo, L2 = BONECO.canela - TORNOZELO, CALCANHAR = 0.075, PONTA = 0.15;  // do tornozelo ao calcanhar e à ponta do pé
  // Curva por pontos [t, v, t, v...], suave entre eles.
  function curva(L, t) {
    var n = L.length;
    if (t <= L[0]) return L[1];
    for (var i = 2; i < n; i += 2) if (t < L[i]) { var u = (t - L[i - 2]) / (L[i] - L[i - 2]); u = u * u * (3 - 2 * u); return L[i - 1] + (L[i + 1] - L[i - 1]) * u; }
    return L[n - 1];
  }
  function positivo(v) { return v > 0 ? v : 0; }
  function mescla(a, b, k) { return a + (b - a) * k; }
  function prender(v, a, b) { return v < a ? a : v > b ? b : v; }
  // Quanto a perna alcança para baixo do quadril, contando calcanhar e ponta do pé dobrado em `pe`.
  function alcance(coxa, joelho, pe, vira) {
    var b = coxa + joelho, t = b + pe, s = Math.sin(t) * (vira || 1);
    return L1 * Math.cos(coxa) + L2 * Math.cos(b) + TORNOZELO * Math.cos(t) + Math.max(-CALCANHAR * s, PONTA * s);
  }
  /** Pés chatos no chão (o quanto o tornozelo deixa; `comPe` = o pé já está dobrado) e o quadril na altura em que o mais baixo encosta. */
  function assentar(s, comPe) {
    if (!comPe) {
      s.canelaEp = prender(-s.pernaE - s.canelaE, PE_MIN, PE_MAX); s.canelaDp = prender(-s.pernaD - s.canelaD, PE_MIN, PE_MAX);
    }
    s.altura = Math.max(alcance(s.pernaE, s.canelaE, s.canelaEp), alcance(s.pernaD, s.canelaD, s.canelaDp)) - BONECO.quadril;
  }

  // ── a perna que pisa ─────────────────────────────────────────────────────────────────────
  // Coxa e joelho que levam o tornozelo a `y` abaixo e `z` à frente do quadril.
  var _d = { coxa: 0, joelho: 0, pe: 0 }, PE_MIN = -0.62, PE_MAX = 0.85, MAIOR = (L1 + L2) * 0.9995;
  function dobrar(y, z) {
    var d2 = y * y + z * z, g = Math.atan2(z, y);
    if (d2 > MAIOR * MAIOR) d2 = MAIOR * MAIOR; else if (d2 < 0.03) d2 = 0.03;
    var d = Math.sqrt(d2), A = Math.acos(prender((L1 * L1 + d2 - L2 * L2) / (2 * L1 * d), -1, 1)), B = Math.acos(prender((L2 * L2 + d2 - L1 * L1) / (2 * L2 * d), -1, 1));
    _d.coxa = -(g + A); _d.joelho = A + B;
  }
  // Pé pisado em `z` (o tornozelo, com o pé chato) e virado `t`: para a frente apoia o calcanhar, para trás a ponta.
  function pisar(H, z, t, vira) {
    var c = Math.cos(t), s = Math.sin(t), p = t < 0 ? CALCANHAR * vira : -PONTA * vira;
    dobrar(H - TORNOZELO * c + p * s, z - p + TORNOZELO * s + p * c);
    _d.pe = t - _d.coxa - _d.joelho;
  }
  /** As duas pernas de uma pose parada: quadril a H do chão, cada pé no seu lugar (para a frente do quadril). */
  function plantar(s, H, zE, zD) {
    for (var k = 0; k < 2; k++) {
      var z = k ? zD : zE, t = 0, n = 0, q;
      pisar(H, z, 0, 1);
      // o tornozelo não dobra tanto: o calcanhar ou a ponta sai do chão
      while ((_d.pe < PE_MIN - 0.01 || _d.pe > PE_MAX + 0.01) && n++ < 5) { q = _d.coxa + _d.joelho; t = q + prender(_d.pe, PE_MIN, PE_MAX); pisar(H, z, t, 1); }
      q = prender(_d.pe, PE_MIN, PE_MAX);
      if (k) { s.pernaD = _d.coxa; s.canelaD = _d.joelho; s.canelaDp = q; } else { s.pernaE = _d.coxa; s.canelaE = _d.joelho; s.canelaEp = q; }
    }
    s.altura = H - BONECO.quadril;
  }
  /** Abaixa o quadril `d` metros sem tirar os pés do lugar (pouso, tiro na perna). */
  function abaixar(s, d) {
    if (d < 0.001) return;
    for (var k = 0; k < 2; k++) {
      var c = k ? s.pernaD : s.pernaE, b = c + (k ? s.canelaD : s.canelaE), t = b + (k ? s.canelaDp : s.canelaEp);
      dobrar(Math.max(0.1, L1 * Math.cos(c) + L2 * Math.cos(b) - d), -L1 * Math.sin(c) - L2 * Math.sin(b));
      t = prender(t - _d.coxa - _d.joelho, PE_MIN, PE_MAX);
      if (k) { s.pernaD = _d.coxa; s.canelaD = _d.joelho; s.canelaDp = t; } else { s.pernaE = _d.coxa; s.canelaE = _d.joelho; s.canelaEp = t; }
    }
    s.altura = Math.max(s.altura - d, alcance(s.pernaE, s.canelaE, s.canelaEp) - BONECO.quadril, alcance(s.pernaD, s.canelaD, s.canelaDp) - BONECO.quadril);
  }

  // ── passadas ─────────────────────────────────────────────────────────────────────────────
  // Uma passada = quanto tempo cada pé fica no chão (D, do ciclo), onde ele pousa (`frente`, a parte do
  // alcance), quanto o quadril sobe (Ha, mais alto em Hf) e quanto o joelho dobra e sobe no ar. O resto sai da conta:
  // no chão o pé recua exatamente o que o corpo anda, seja qual for o tamanho do ciclo, e rola do calcanhar
  // para a ponta. O pé D pousa na fase 0,25 e o E em 0,25 + `meio`.
  var ANDA = { D: 0.4, frente: 0.45, Ha: 0.012, Hf: 0.25, dobra: 0.75, teto: 0.846, meio: 0.5, puxa: 1, bate: -0.34, larga: 0.75, sobe: 0.06 };
  var CORRE = { D: 0.225, frente: 0.44, Ha: 0.02, Hf: 0.362, dobra: 1.2, teto: 0.83, meio: 0.5, puxa: 1, bate: -0.16, larga: 0.85, sobe: 0.72 };
  var AGACHA = { D: 0.6, frente: 0.72, Ha: 0.01, Hf: 0.3, dobra: 0.3, teto: 0.66, meio: 0.5, puxa: 1, bate: -0.12, larga: 0.55, sobe: 0.03 };
  var ARRASTA = { D: 0.6, frente: 0.5, Ha: 0.018, Hf: 0.3, dobra: 0.4, teto: 0.825, meio: 0.54, puxa: 0.1, bate: -0.12, larga: 0.5, sobe: 0.03 };   // a perna D quase não levanta
  var PERSEGUE = { D: 0.47, frente: 0.48, Ha: 0.02, Hf: 0.25, dobra: 0.85, teto: 0.81, meio: 0.47, puxa: 0.6, bate: -0.25, larga: 0.7, sobe: 0.03 };
  var MANCA = { D: 0.6, frente: 0.46, Ha: 0.028, Hf: 0.3, dobra: 0.5, teto: 0.82, meio: 0.4, puxa: 0.3, bate: -0.15, larga: 0.5, sobe: 0.03 };
  var P = { D: 0, a: 0, Ha: 0, Hf: 0, H: 0, dobra: 0, meio: 0, puxa: 1, ciclo: 1, vira: 1, bate: 0, larga: 0, sobe: 0 };  // a passada de agora, já com o ciclo
  function quadrilEm(u) { return P.H + P.Ha * Math.cos(4 * Math.PI * (u - P.Hf)); }
  // Altura do quadril em que a perna ainda alcança o pé pisado em `z` e virado `t`.
  function tetoEm(z, t) {
    var c = Math.cos(t), s = Math.sin(t), p = t < 0 ? CALCANHAR * P.vira : -PONTA * P.vira, x = z - p + TORNOZELO * s + p * c;
    return TORNOZELO * c - p * s + Math.sqrt(Math.max(0.02, MAIOR * MAIOR - x * x));
  }
  /** Prepara `P`: a mistura `k` de duas passadas num ciclo de `ciclo` metros. */
  function armar(A, B, k, ciclo, vira) {
    // andando, passo curto = pé mais tempo no chão e quadril que sobe no meio dele
    var lento = A === ANDA ? (1 - k) * prender((2.26 - ciclo) / 1.1, 0, 1) : 0;
    P.ciclo = ciclo; P.vira = vira; P.D = mescla(A.D, B.D, k) + 0.2 * lento; P.Ha = mescla(A.Ha, B.Ha, k) + 0.01 * lento;
    P.Hf = mescla(A.Hf, B.Hf, k) + 0.05 * lento; P.dobra = mescla(A.dobra, B.dobra, k) - 0.2 * lento; P.meio = mescla(A.meio, B.meio, k); P.puxa = mescla(A.puxa, B.puxa, k);
    P.bate = mescla(A.bate, B.bate, k); P.larga = mescla(A.larga, B.larga, k) - 0.15 * lento; P.sobe = mescla(A.sobe, B.sobe, k);
    P.a = P.D * ciclo * mescla(A.frente, B.frente, k);
    P.H = 9; P.H = Math.min(mescla(A.teto, B.teto, k), tetoEm(P.a, P.bate) - 0.004 - P.Ha * Math.cos(4 * Math.PI * P.Hf), tetoEm(P.a - P.D * ciclo, P.larga) - 0.004 - P.Ha * Math.cos(4 * Math.PI * (P.D - P.Hf)));
  }
  // Com o pé no chão, `w` = 0..1 do apoio: chega de calcanhar, fica chato e sai pela ponta.
  function noChao(u) {
    var w = u / P.D, t = w < 0.18 ? P.bate * (1 - w / 0.18) * (1 - w / 0.18) : w > 0.5 ? P.larga * (w - 0.5) * (w - 0.5) * 4 : 0;
    pisar(quadrilEm(u), P.a - P.ciclo * u, t, P.vira);
  }
  /** Uma perna em `u` (0 = o pé pousa): enche `_d`. `levanta` 0..1 = quanto tira o pé do chão. */
  function pernaEm(u, levanta) {
    u -= Math.floor(u);
    if (u <= P.D) { noChao(u); return; }
    // no ar: sai com a velocidade de quem largou o chão e chega com a de quem vai pousar
    var h = 0.015, T = 1 - P.D, w = (u - P.D) / T, w2 = w * w, w3 = w2 * w, c0, j0, p0, vc0, vj0, c1, j1, p1, vc1, vj1;
    noChao(P.D - h); vc0 = _d.coxa; vj0 = _d.joelho; noChao(P.D); c0 = _d.coxa; j0 = _d.joelho; p0 = _d.pe; vc0 = prender((c0 - vc0) / h * T, -3, 3); vj0 = prender((j0 - vj0) / h * T, 0, 4);
    noChao(h); vc1 = _d.coxa; vj1 = _d.joelho; noChao(0); c1 = _d.coxa; j1 = _d.joelho; p1 = _d.pe; vc1 = prender((vc1 - c1) / h * T, -3, 3); vj1 = prender((vj1 - j1) / h * T, -2, 2);
    var a = 2 * w3 - 3 * w2 + 1, b = w3 - 2 * w2 + w, e = 3 * w2 - 2 * w3, g = w3 - w2, s = Math.pow(w, 1.35) * (1 - w) * (1 - w) * 6.1;  // o joelho dobra cedo e chega esticando
    _d.coxa = a * c0 + b * vc0 + e * c1 + g * vc1 - 0.1 * levanta * P.dobra * s - P.sobe * 6.75 * w2 * (1 - w);
    _d.joelho = Math.max(0.03, a * j0 + b * vj0 + e * j1 + g * vj1 + P.dobra * levanta * s + P.sobe * 6 * w2 * (1 - w));
    _d.pe = mescla(p0, p1, prender(w * 1.6, 0, 1));
    // a sola não entra no chão: quem quase não levanta o pé, arrasta
    var H = quadrilEm(u) - 0.025 * levanta * Math.min(1, w * 6, (1 - w) * 6), falta = alcance(_d.coxa, _d.joelho, _d.pe, P.vira) - H;
    if (falta > 0) {
      var q = _d.coxa + _d.joelho, t = q + _d.pe;
      dobrar(L1 * Math.cos(_d.coxa) + L2 * Math.cos(q) - falta, -L1 * Math.sin(_d.coxa) - L2 * Math.sin(q));
      _d.pe = t - _d.coxa - _d.joelho;
    }
  }
  // Tabelas das passadas de ciclo fixo (Afogados): 64 fases × [coxa, joelho e pé E, coxa, joelho e pé D, quadril].
  var N_TAB = 64;
  function tabelar(A, ciclo) {
    var L = new Float32Array((N_TAB + 1) * 7), i, f, o;
    armar(A, A, 0, ciclo, 1);
    for (i = 0; i <= N_TAB; i++) {
      f = i / N_TAB; o = i * 7;
      pernaEm(f - 0.25 - P.meio, 1); L[o] = _d.coxa; L[o + 1] = _d.joelho; L[o + 2] = _d.pe;
      pernaEm(f - 0.25, P.puxa); L[o + 3] = _d.coxa; L[o + 4] = _d.joelho; L[o + 5] = _d.pe; L[o + 6] = quadrilEm(f - 0.25) - BONECO.quadril;
    }
    L.ciclo = ciclo; L.D = A.D; L.meio = A.meio;
    return L;
  }
  var TABELAS = {};
  // ciclo (m) de cada passada de tamanho fixo
  var CICLOS = { arrastando: 1.02, perseguindo: 1.9, ferido: 1.25, mancando: 1.33, correndo: 3.5 }, PASSADAS = { arrastando: ARRASTA, perseguindo: PERSEGUE, ferido: MANCA, mancando: MANCA };
  function daTabela(s, tipo, fase) {
    var L = TABELAS[tipo] || (TABELAS[tipo] = tabelar(PASSADAS[tipo], CICLOS[tipo])), x = (fase - Math.floor(fase)) * N_TAB, i = Math.min(N_TAB - 1, Math.floor(x)), k = x - i, o = i * 7;
    s.pernaE = mescla(L[o], L[o + 7], k); s.canelaE = mescla(L[o + 1], L[o + 8], k); s.canelaEp = mescla(L[o + 2], L[o + 9], k);
    s.pernaD = mescla(L[o + 3], L[o + 10], k); s.canelaD = mescla(L[o + 4], L[o + 11], k); s.canelaDp = mescla(L[o + 5], L[o + 12], k); s.altura = mescla(L[o + 6], L[o + 13], k);
  }
  /**
   * Passada do sobrevivente: `M` = { passo: metros por ciclo, corrida: 0 andando .. 1 correndo, giro: para que
   * lado anda em relação ao corpo (-π/2..π/2; de costas a FASE anda para trás) }. Sem M, a passada padrão.
   */
  function passada(s, fase, A, B, k, M, padrao) {
    var giro = M ? M.giro || 0 : 0, sobra = 0;
    if (giro) { // o quadril vira até 46°; o resto do rumo é só o plano da perna, com o pé torcido de volta
      s.pernaY = Math.max(-0.8, Math.min(0.8, giro)); sobra = giro - s.pernaY; s.pernaP = sobra; s.canelaY = -sobra; s.troncoY += s.pernaY * 0.16;
    }
    armar(A, B, k, M && M.passo > 0 ? M.passo : padrao, sobra ? Math.cos(sobra) : 1);
    pernaEm(fase - 0.25 - P.meio, 1); s.pernaE = _d.coxa; s.canelaE = _d.joelho; s.canelaEp = _d.pe;
    pernaEm(fase - 0.25, P.puxa); s.pernaD = _d.coxa; s.canelaD = _d.joelho; s.canelaDp = _d.pe;
    ultimoD = P.D;
    s.altura = quadrilEm(fase - 0.25) - BONECO.quadril;
  }
  /** Ciclo (metros por duas passadas) natural para a velocidade: passo curto devagar, longo depressa. */
  function ciclo(vel, corrida) { return mescla(0.98 + 0.4 * vel, 1.62 + 0.335 * vel, corrida || 0); }
  /** Quando os pés pousam, na fase 0..1, indo para a frente e para trás: [D, E, D de costas, E de costas]. */
  var POUSA = new Float32Array(4), ultimoD = 0.5;
  function pousos(tipo) {
    var A = PASSADAS[tipo], D = A ? A.D : ultimoD, m = A ? A.meio : 0.5;
    POUSA[0] = 0.25; POUSA[1] = 0.25 + m; POUSA[2] = 0.25 + D; POUSA[3] = (0.25 + D + m) % 1;
    return POUSA;
  }

  // Curvas dos golpes (fase 0..1): preparar, bater, voltar.
  var GOLPE_BRACO = [0, -0.5, 0.32, -2.75, 0.5, -0.75, 0.62, -0.35, 1, -0.5], GOLPE_COTOVELO = [0, -1.1, 0.32, -1.5, 0.48, -0.15, 0.65, -0.25, 1, -1.1];
  var GOLPE_GIRO = [0, 0, 0.32, -0.45, 0.52, 0.5, 1, 0], GOLPE_TRONCO = [0, 0.06, 0.32, -0.12, 0.52, 0.38, 0.7, 0.3, 1, 0.06], GOLPE_ABRE = [0, -0.1, 0.32, -0.4, 0.5, 0.35, 1, -0.1];
  var BOTE = [0, 0, 0.3, 0.35, 0.5, 1, 0.68, 0.9, 1, 0];
  // Quedas: fase 0..1 até o tronco bater no chão (depois de 1, o quique), com o quadril, os pés e o tronco
  // cada um no seu tempo: os joelhos cedem, o quadril desce, o tronco vem por último.
  var QUEDA_COSTAS = { H: [0, 0.83, 0.34, 0.5, 0.78, 0.13, 1, 0.115], Z: [0, 0, 0.34, -0.13, 0.78, -0.43, 1, -0.5], E: [0, 0.06, 0.34, 0.07, 0.78, 0.2, 1, 0.3], D: [0, -0.06, 0.34, -0.02, 0.78, 0.06, 1, 0.14] };
  var QUEDA_BRUCOS = { H: [0, 0.83, 0.38, 0.52, 0.62, 0.47, 1, 0.15], Z: [0, 0, 0.38, 0.4, 0.62, 0.5, 1, 0.66], E: [0, 0.05, 0.38, -0.14, 0.7, -0.2, 1, -0.34], D: [0, -0.05, 0.38, -0.2, 0.7, -0.2, 1, -0.28] };
  // Levantar: senta (0..0,36), firma um joelho (0,68), fica de pé (1).
  var SOBE_COSTAS = { H: [0, 0.115, 0.36, 0.14, 0.52, 0.3, 0.7, 0.5, 1, 0.83], Z: [0, -0.5, 0.36, -0.42, 0.7, -0.1, 1, 0], E: [0, 0.3, 0.36, 0.12, 1, 0.06], D: [0, 0.14, 0.4, -0.02, 0.62, -0.44, 0.76, -0.4, 1, -0.06], T: [0, -1.5, 0.36, 0.32, 0.6, 0.85, 0.8, 0.6, 1, 0.2] };
  var SOBE_BRUCOS = { H: [0, 0.15, 0.36, 0.44, 0.68, 0.5, 1, 0.83], Z: [0, 0.66, 0.36, 0.42, 0.68, 0.2, 1, 0], E: [0, -0.34, 0.36, -0.16, 0.62, 0.2, 1, 0.06], D: [0, -0.28, 0.36, -0.2, 1, -0.06], T: [0, 1.5, 0.36, 1.2, 0.68, 0.7, 1, 0.2] };
  function deitar(s, C, f) {
    s.ladoZ = curva(C.Z, f);
    var H = curva(C.H, f), c, b, k;
    plantar(s, H, curva(C.E, f) - s.ladoZ, curva(C.D, f) - s.ladoZ);
    // o joelho apoia no chão, não entra nele
    for (k = 0; k < 2; k++) {
      c = k ? s.pernaD : s.pernaE; b = c + (k ? s.canelaD : s.canelaE);
      if (H - L1 * Math.cos(c) > 0.075) continue;
      c = (c < 0 ? -1 : 1) * Math.acos(prender((H - 0.075) / L1, -1, 1)); b = Math.min(b, 1.6);
      if (k) { s.pernaD = c; s.canelaD = b - c; s.canelaDp = prender(2.35 - b, PE_MIN, PE_MAX); } else { s.pernaE = c; s.canelaE = b - c; s.canelaEp = prender(2.35 - b, PE_MIN, PE_MAX); }
    }
  }

  function pose(tipo, fase, saida, mira, M) {
    var s = saida, a = fase * DP, sn = Math.sin(a), cs = Math.cos(a), k, i, f, q;
    for (i = 0; i < CAMPOS.length; i++) s[CAMPOS[i]] = 0;
    s.bracoEz = 0.09; s.bracoDz = -0.09; s.antebracoE = -0.16; s.antebracoD = -0.16; s.pernaEz = 0.035; s.pernaDz = -0.035;
    f = fase < 0 ? 0 : (fase > 1 ? 1 : fase);
    if (tipo === 'andando' || tipo === 'correndo') {     // a mesma passada: k = 0 andando, 1 correndo
      k = tipo === 'correndo' ? 1 : M ? M.corrida || 0 : 0;
      q = M && M.passo > 0 ? Math.min(1, M.passo / 2.2) : 1;  // passo curto, braço curto
      s.bracoE = -sn * mescla(0.44 * q, 0.85, k) - 0.05 * k; s.bracoD = sn * mescla(0.44 * q, 0.85, k) - 0.05 * k;
      s.antebracoE = mescla(-0.3 - 0.24 * q * positivo(sn), -1.35 - 0.25 * sn, k); s.antebracoD = mescla(-0.3 - 0.24 * q * positivo(-sn), -1.35 + 0.25 * sn, k);
      s.bracoEz = 0.1 + 0.04 * k; s.bracoDz = -0.1 - 0.04 * k;
      s.tronco = mescla(0.05 + 0.03 * q, 0.25, k) - mescla(0.014, 0.03, k) * Math.cos(a * 2 + 0.5); s.troncoY = -sn * mescla(0.12 * q, 0.2, k); s.troncoZ = cs * mescla(0.028, 0.035, k);
      s.cabeca = mescla(-0.03, -0.17, k) + 0.012 * Math.cos(a * 2 + 1.3); s.cabecaY = sn * mescla(0.1 * q, 0.17, k); s.cabecaZ = -cs * mescla(0.02, 0.03, k);
      s.lado = -cs * mescla(0.022, 0.014, k); s.pernaEz -= s.lado; s.pernaDz -= s.lado;
      passada(s, fase, ANDA, CORRE, k, M, mescla(2.26, 3.5, k));
    } else if (tipo === 'agachado') {
      k = sn * 0.01;
      s.pernaEz = 0.14; s.pernaDz = -0.12; s.tronco = 0.5 + k; s.cabeca = -0.42 - k; s.ladoZ = -0.05;
      s.bracoE = -0.78 - sn * 0.02; s.bracoD = -0.62 + sn * 0.02; s.antebracoE = -0.95; s.antebracoD = -1.0;
      plantar(s, 0.655 + 0.004 * sn, 0.34, -0.17);
    } else if (tipo === 'agachado-andando') {
      s.troncoY = -sn * 0.1; s.lado = -cs * 0.02; s.pernaEz = 0.1; s.pernaDz = -0.1; s.tronco = 0.52 + 0.02 * Math.cos(a * 2); s.cabeca = -0.43; s.cabecaY = sn * 0.08;
      s.bracoE = -0.75 - sn * 0.15; s.bracoD = -0.6 + sn * 0.15; s.antebracoE = -0.95; s.antebracoD = -1.0;
      passada(s, fase, AGACHA, AGACHA, 0, M, 1.1);
    } else if (tipo === 'pulando') {                     // 0 = saiu do chão, 0,5 = no alto, 1 = vai tocar
      k = Math.sin(f * Math.PI);
      s.pernaE = -0.25 - 0.75 * k; s.canelaE = 0.3 + 1.05 * k; s.pernaD = 0.3 - 0.35 * k; s.canelaD = 0.25 + 0.75 * k;
      s.bracoE = -0.4 - 0.7 * k; s.bracoD = 0.25 - 0.8 * k; s.bracoEz = 0.25 + 0.35 * k; s.bracoDz = -0.25 - 0.35 * k; s.antebracoE = -0.7; s.antebracoD = -0.7;
      s.tronco = 0.12 + 0.16 * k; s.cabeca = -0.1;
    } else if (tipo === 'ferido') {                      // manca da perna direita, mão na barriga
      daTabela(s, tipo, fase);
      s.bracoE = -sn * 0.22 - 0.12; s.antebracoE = -0.45; s.bracoD = -0.28; s.bracoDy = 0.62; s.bracoDz = -0.28; s.antebracoD = -1.55;
      s.tronco = 0.3 + 0.04 * positivo(-cs); s.troncoZ = -0.1 + 0.07 * cs; s.troncoY = 0.08 - sn * 0.06; s.cabeca = -0.1; s.cabecaZ = 0.07; s.lado = 0.018 + cs * 0.02;
    } else if (tipo === 'mirando' || tipo === 'mirando-longa' || tipo === 'mirando-curta') {
      var L = tipo === 'mirando-curta' ? MIRA_CURTA : MIRA_LONGA;
      s.bracoD = L[0]; s.bracoDy = L[1]; s.bracoDz = L[2]; s.antebracoD = L[3]; s.bracoE = L[4]; s.bracoEy = L[5]; s.bracoEz = L[6]; s.antebracoE = L[7];
      s.punhoX = L[8]; s.punhoY = L[9]; s.punhoZ = L[10]; s.troncoY = L[11]; s.cabecaY = -L[11]; s.cabecaZ = L[12]; s.cabeca = L[13];
      s.pernaE = -0.34; s.canelaE = 0.3; s.pernaD = 0.2; s.canelaD = 0.16; s.pernaEz = 0.08; s.pernaDz = -0.12;
      s.tronco = 0.0 + sn * 0.006 + (Number.isFinite(mira) ? mira : 0); assentar(s);
    } else if (tipo === 'golpeando') {
      s.bracoD = curva(GOLPE_BRACO, f); s.antebracoD = curva(GOLPE_COTOVELO, f); s.bracoDz = curva(GOLPE_ABRE, f); s.troncoY = curva(GOLPE_GIRO, f); s.tronco = curva(GOLPE_TRONCO, f);
      s.cabecaY = -s.troncoY * 0.8; s.cabeca = -s.tronco * 0.5; s.antebracoE = -1.15; s.punhoX = 0.25;
      s.bracoE = curva(GOLPE_EQUILIBRA, f); s.bracoEz = 0.2 + 0.25 * positivo(s.troncoY);   // o braço esquerdo sobe no preparo e varre para trás no golpe
      // o quadril avança 25 cm sobre a perna da frente, que dá o passo; a de trás fica
      k = curva(BOTE, f); s.ladoZ = 0.25 * k - 0.04; plantar(s, 0.835 - 0.085 * k, 0.1 + 0.36 * k - s.ladoZ, -0.14 - s.ladoZ);
    } else if (tipo === 'atacando') {                    // tapa largo com o braço direito
      k = curva(BOTE, f);
      s.bracoD = curva(GOLPE_BRACO, f) * 0.8; s.bracoDz = curva(GOLPE_ABRE, f) - 0.15; s.antebracoD = -0.5 + 0.3 * k; s.bracoE = -0.7 - 0.45 * k; s.antebracoE = -0.6; s.bracoEz = 0.15;
      s.troncoY = curva(GOLPE_GIRO, f); s.tronco = 0.16 + 0.3 * k; s.cabeca = -0.12 * k; s.cabecaY = -s.troncoY * 0.7; s.cabecaZ = 0.12;
      s.pernaE = -0.15 - 0.35 * k; s.canelaE = 0.2 + 0.25 * k; s.pernaD = 0.15 + 0.2 * k; s.canelaD = 0.18; assentar(s);
    } else if (tipo === 'arrastando') {                  // Afogado andando: puxa a perna direita, torto
      daTabela(s, tipo, fase); s.pernaDz = -0.09;
      s.tronco = 0.24 + 0.05 * Math.cos(a * 2 + 0.6); s.troncoZ = 0.1 + 0.09 * cs; s.troncoY = -0.12 - 0.13 * sn; s.lado = -0.03 * cs; s.pernaEz -= s.lado; s.pernaDz -= s.lado;
      s.cabeca = 0.1 + 0.05 * Math.sin(a * 2); s.cabecaZ = 0.26 + 0.06 * sn; s.cabecaY = 0.12;
      s.bracoE = -0.72 + 0.1 * Math.sin(a + 0.8); s.antebracoE = -0.75 - 0.1 * cs; s.bracoEz = 0.14; s.bracoD = -0.12 + 0.2 * Math.sin(a - 0.5); s.antebracoD = -0.22; s.bracoDz = -0.16;
    } else if (tipo === 'perseguindo' || tipo === 'mancando') { // o mesmo corpo, mais depressa, braços à frente
      daTabela(s, tipo, fase);
      s.tronco = 0.38 + 0.05 * Math.cos(a * 2); s.troncoZ = 0.05 + 0.08 * cs; s.troncoY = -0.16 * sn; s.lado = -0.03 * cs; s.pernaEz -= s.lado; s.pernaDz -= s.lado; s.cabeca = -0.22; s.cabecaZ = 0.18 + 0.05 * sn;
      s.bracoE = -1.35 + 0.14 * sn; s.antebracoE = -0.4; s.bracoEz = 0.08; s.bracoD = -1.05 - 0.16 * sn; s.antebracoD = -0.7; s.bracoDz = -0.12;
      if (tipo === 'mancando') { s.troncoZ -= 0.14 * positivo(cs) + 0.04; s.tronco += 0.12 * positivo(-sn); s.bracoD += 0.5; }
    } else if (tipo === 'agarrando') {                   // bote com os dois braços
      k = curva(BOTE, f);
      s.bracoE = -0.95 - 0.75 * k; s.bracoD = -0.85 - 0.8 * k; s.antebracoE = -0.9 + 0.68 * k; s.antebracoD = -0.8 + 0.6 * k; s.bracoEy = 0.2 - 0.42 * k; s.bracoDy = -0.2 + 0.42 * k; s.bracoEz = 0.28 - 0.2 * k; s.bracoDz = -0.28 + 0.2 * k;
      s.tronco = 0.16 + 0.36 * k; s.cabeca = -0.05 - 0.3 * k; s.cabecaZ = 0.2 - 0.1 * k; s.pernaE = -0.12 - 0.5 * k; s.canelaE = 0.2 + 0.35 * k; s.pernaD = 0.12 + 0.3 * k; s.canelaD = 0.2; assentar(s);
    } else if (tipo === 'caido') {                       // de costas: os joelhos cedem, senta e o tronco bate por último
      deitar(s, QUEDA_COSTAS, f);
      k = f < 0.34 ? 0 : (f - 0.34) / 0.66; q = quique(fase);
      s.tronco = 0.16 - 0.42 * curva([0, 0, 0.34, 1], f) - 1.24 * k * k + q;
      s.cabeca = curva([0, 0.1, 0.34, 0.3, 0.85, 0.62, 1, 0.02], f) - q * 1.5; s.cabecaY = 0.5 * k * k; s.cabecaZ = 0.12;
      s.bracoE = curva([0, -0.3, 0.34, -1.0, 0.8, -1.25, 1, -0.12], f) - q * 3; s.bracoD = curva([0, -0.3, 0.34, -0.8, 0.8, -1.5, 1, -0.06], f) - q * 4;
      s.bracoEz = 0.12 + 0.95 * k * k; s.bracoDz = -0.12 - 0.6 * k * k; s.antebracoE = -0.35 - 0.1 * k; s.antebracoD = -0.45 + 0.25 * k;
      s.pernaEz = 0.035 + 0.16 * k; s.pernaDz = -0.035 - 0.05 * k;
    } else if (tipo === 'caindo') {                      // de bruços: cai de joelhos e depois de cara
      deitar(s, QUEDA_BRUCOS, f);
      k = f < 0.4 ? 0 : (f - 0.4) / 0.6; q = quique(fase);
      s.tronco = 0.16 + 0.24 * curva([0, 0, 0.3, 1, 0.42, 0.6], f) + 1.24 * k * k - q;
      s.cabeca = curva([0, 0.1, 0.4, 0.4, 0.85, -0.3, 1, -0.04], f) + q; s.cabecaY = 0.9 * k * k; s.cabecaZ = 0.12 * (1 - k);
      s.bracoE = curva([0, -0.3, 0.38, -0.2, 0.8, -1.7, 1, -2.35], f); s.bracoD = curva([0, -0.2, 0.38, 0.1, 0.8, -0.9, 1, 0.06], f);
      s.bracoEz = 0.12 + 0.4 * k; s.bracoDz = -0.12 - 0.35 * k; s.antebracoE = -0.4 - 0.25 * k; s.antebracoD = -0.45 + 0.3 * k;
      s.pernaEz = 0.035 + 0.08 * k; s.pernaDz = -0.035 - 0.1 * k;
    } else if (tipo === 'levantando' || tipo === 'levantando-brucos') {
      var S = tipo === 'levantando' ? SOBE_COSTAS : SOBE_BRUCOS, deB = S === SOBE_BRUCOS;
      deitar(s, S, f); s.tronco = curva(S.T, f);
      s.cabeca = deB ? curva([0, -0.04, 0.36, 0.2, 0.7, -0.2, 1, 0.1], f) : curva([0, 0.02, 0.2, 0.5, 0.45, -0.1, 0.7, -0.3, 1, 0.1], f);
      s.cabecaY = curva([0, deB ? 0.9 : 0.5, 0.4, 0, 1, 0], f); s.cabecaZ = 0.15;
      // de costas empurra o chão para trás e apoia a mão no joelho; de bruços empurra o chão para baixo
      s.bracoE = deB ? curva([0, -2.35, 0.2, -1.7, 0.36, -1.35, 0.68, -0.9, 1, -0.3], f) : curva([0, -0.12, 0.2, 0.5, 0.36, 0.25, 0.62, -0.95, 0.8, -0.8, 1, -0.3], f);
      s.bracoD = deB ? curva([0, 0.06, 0.2, -0.9, 0.36, -1.25, 0.68, -0.4, 1, -0.2], f) : curva([0, -0.06, 0.2, 0.75, 0.36, 0.6, 0.62, -0.3, 1, -0.2], f);
      k = 1 - f; s.bracoEz = 0.12 + (deB ? 0.4 : 0.95) * k * k; s.bracoDz = -0.12 - (deB ? 0.35 : 0.6) * k * k; s.antebracoE = curva([0, -0.45, 0.36, -0.1, 0.65, -0.5, 1, -0.3], f); s.antebracoD = curva([0, -0.2, 0.36, -0.1, 1, -0.3], f);
      s.pernaEz = 0.06; s.pernaDz = -0.06;
    } else if (tipo === 'parado-afogado') {              // balança, ombros caídos, cabeça de lado
      s.tronco = 0.2 + 0.03 * sn; s.troncoZ = 0.05 * Math.sin(a + 1); s.troncoY = 0.06 * cs; s.cabeca = 0.2 + 0.05 * Math.sin(a + 0.7); s.cabecaZ = 0.24 + 0.05 * cs; s.cabecaY = 0.1 * sn;
      s.bracoE = -0.22 + 0.05 * sn; s.bracoD = -0.14 - 0.05 * sn; s.antebracoE = -0.28; s.antebracoD = -0.18; s.lado = 0.015 * sn;
      firmar(s, 0.835, 0.1, -0.08, sn);
    } else if (tipo === 'parado-afogado-2') {            // o peso na outra perna, um ombro caído, um joelho mole
      s.tronco = 0.12 + 0.025 * sn; s.troncoZ = -0.14 + 0.04 * Math.sin(a + 0.6); s.troncoY = 0.22 + 0.05 * cs; s.cabeca = 0.28 + 0.05 * Math.sin(a + 1.2); s.cabecaZ = -0.3 + 0.05 * cs; s.cabecaY = -0.18 + 0.06 * sn;
      s.bracoE = 0.06 + 0.06 * sn; s.bracoD = -0.42 - 0.05 * cs; s.antebracoE = -0.12; s.antebracoD = -0.62; s.bracoDz = -0.16; s.lado = -0.03 + 0.014 * sn; s.pernaEz = 0.06;
      firmar(s, 0.838, -0.16, 0.07, sn); s.canelaE += 0.16; s.pernaE -= 0.1;
    } else if (tipo === 'parado-afogado-3') {            // curvado para a frente, os braços pendurados, a cabeça solta
      s.tronco = 0.74 + 0.05 * sn; s.troncoZ = 0.05 * cs; s.troncoY = -0.1 + 0.07 * Math.sin(a + 0.5); s.cabeca = 0.42 + 0.08 * Math.sin(a + 0.9); s.cabecaZ = 0.14 + 0.08 * cs;
      s.bracoE = -0.72 + 0.1 * Math.sin(a + 0.4); s.bracoD = -0.66 + 0.1 * Math.sin(a + 0.9); s.antebracoE = -0.12; s.antebracoD = -0.2; s.lado = 0.016 * sn; s.ladoZ = -0.1; s.pernaEz = 0.09; s.pernaDz = -0.09;
      firmar(s, 0.8, 0.15, 0.04, sn);
    } else {                                             // 'parado': respira
      s.tronco = 0.02 + sn * 0.014; s.troncoZ = 0.008 * cs; s.cabeca = -0.015 - sn * 0.012;
      s.bracoE = -0.03 + sn * 0.02; s.bracoD = -0.05 - sn * 0.015; s.bracoEz = 0.11 + sn * 0.014; s.bracoDz = -0.11 - sn * 0.014; s.antebracoE = -0.24 - sn * 0.02; s.antebracoD = -0.28 - sn * 0.02;
      s.pernaEz = 0.06; s.pernaDz = -0.07; plantar(s, 0.852 + 0.002 * sn, 0.04, -0.03);
    }
    return s;
  }
  var GOLPE_EQUILIBRA = [0, -0.55, 0.32, -0.9, 0.52, 0.3, 0.72, 0.2, 1, -0.55];
  function quique(f) { return f <= 1 ? 0 : f < 1.3 ? 0.07 * Math.sin((f - 1) / 0.3 * Math.PI) : 0; }   // 4°
  // Pés parados enquanto o quadril balança para os lados.
  function firmar(s, H, zE, zD, sn) { plantar(s, H + 0.003 * sn, zE - s.ladoZ, zD - s.ladoZ); s.pernaEz -= s.lado * 1.15; s.pernaDz -= s.lado * 1.15; }

  // Número fixo 0..1 para a fatia `n` do tempo de um boneco: sorteio sem guardar nada.
  function acaso(n, semente) { var x = Math.sin(n * 12.9898 + semente * 78.233) * 43758.5453; return x - Math.floor(x); }
  // Valor que muda de fatia em fatia (a cada `T` s, em `d` s): 0 na maior parte delas, conforme `chance`.
  function deVezEm(t, T, d, chance, semente) {
    var n = Math.floor(t / T), u = (t - n * T) / d, q = acaso(n, semente), r = acaso(n - 1, semente);
    q = q < chance ? (q / chance) * 2 - 1 : 0; r = r < chance ? (r / chance) * 2 - 1 : 0;
    q = q ? (q < 0 ? -0.45 : 0.45) + q * 0.55 : 0; r = r ? (r < 0 ? -0.45 : 0.45) + r * 0.55 : 0;
    return u >= 1 ? q : mescla(r, q, u * u * (3 - 2 * u));
  }
  /**
   * Vida de quem está parado, por cima da pose. `t` = tempo do boneco, `semente` = cada um de um jeito, `q` = 0..1.
   * Sobrevivente: troca o peso de perna e olha em volta. Afogado: a cabeça tomba e, raramente, um espasmo.
   */
  function viver(s, t, semente, q, afogado) {
    if (q <= 0) return;
    var w;
    if (afogado) {
      w = 0.75 + 0.5 * acaso(1, semente);
      s.cabecaZ += q * 0.2 * deVezEm(t, 3.1 * w + 1, 0.9, 0.55, semente); s.cabeca += q * 0.18 * deVezEm(t, 4.3 * w, 1.1, 0.5, semente + 3); s.cabecaY += q * 0.35 * deVezEm(t, 5.7 * w, 1.6, 0.35, semente + 5);
      s.troncoZ += q * 0.05 * Math.sin(t * 0.9 * w + semente); s.tronco += q * 0.05 * Math.sin(t * 0.63 * w + semente * 2);
      w = t / (6.5 * w); w -= Math.floor(w); w *= 18;                       // espasmo: 1/18 da fatia
      if (w < 1 && acaso(Math.floor(t / (6.5 * (0.75 + 0.5 * acaso(1, semente)))), semente + 9) < 0.45) {
        w = Math.sin(w * Math.PI) * Math.sin(w * 15) * q;
        s.cabecaY += w * 0.3; s.cabeca -= Math.abs(w) * 0.22; s.troncoY += w * 0.09; s.bracoD -= Math.abs(w) * 0.3; s.antebracoD -= Math.abs(w) * 0.35; s.bracoEz += Math.abs(w) * 0.12;
      }
      return;
    }
    // o peso vai para uma perna; a outra amolece o joelho
    w = deVezEm(t, 5.2, 1.1, 0.8, semente) * q;
    s.lado += w * 0.034; s.pernaEz -= w * 0.039; s.pernaDz -= w * 0.039; s.troncoZ -= w * 0.05; s.cabecaZ += w * 0.035;
    if (w > 0) { s.canelaD += w * 0.22; s.pernaD -= w * 0.12; } else { s.canelaE -= w * 0.22; s.pernaE += w * 0.12; }
    w = deVezEm(t + 1.7, 3.7, 0.6, 0.45, semente + 4) * q;
    s.cabecaY += w * 0.62; s.troncoY += w * 0.16; s.cabeca += 0.08 * Math.abs(w) - 0.1 * q * Math.abs(deVezEm(t, 7.9, 0.8, 0.3, semente + 7));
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
    var e = escala || 1, h = BONECO.quadril + s.altura, M = matrizes, py = s.pernaY || 0, pz = s.ladoZ || 0, qx = BONECO.quadrilX * Math.cos(py), qz = BONECO.quadrilX * Math.sin(py), pg = py + (s.pernaP || 0);
    _raiz.makeTranslation(x, y + s.chao * e, z);
    _a.makeRotationY(rumo || 0); _raiz.multiply(_a);
    if (s.tombo) { _a.makeRotationX(s.tombo); _raiz.multiply(_a); }
    if (e !== 1) { _a.makeScale(e, e, e); _raiz.multiply(_a); }
    parteEm(_raiz, s.lado, h, pz, s.tronco, s.troncoY, s.troncoZ, _peito);
    M[1].copy(_peito);
    parteEm(_peito, 0, BONECO.pescoco, 0, s.cabeca, s.cabecaY, s.cabecaZ, M[0]);
    parteEm(_peito, BONECO.ombroX, BONECO.ombro, 0, s.bracoE, s.bracoEy, s.bracoEz, M[2]);
    parteEm(_peito, -BONECO.ombroX, BONECO.ombro, 0, s.bracoD, s.bracoDy, s.bracoDz, M[3]);
    parteEm(_raiz, s.lado + qx, h, pz - qz, s.pernaE, pg, s.pernaEz, M[4]);
    parteEm(_raiz, s.lado - qx, h, pz + qz, s.pernaD, pg, s.pernaDz, M[5]);
    if (M.length < 10) return M;
    parteEm(M[2], 0, -BONECO.braco, 0, s.antebracoE, 0, 0, M[6]);
    parteEm(M[3], 0, -BONECO.braco, 0, s.antebracoD, 0, 0, M[7]);
    parteEm(M[4], 0, -BONECO.perna, 0, s.canelaE, 0, 0, M[8]);
    parteEm(M[5], 0, -BONECO.perna, 0, s.canelaD, 0, 0, M[9]);
    if (s.canelaY) { _b.makeRotationY(s.canelaY); M[8].multiply(_b); M[9].multiply(_b); }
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
  Malhas.CAMPOS = CAMPOS; Malhas.assentar = assentar; Malhas.abaixar = abaixar; Malhas.viver = viver;
  Malhas.ciclo = ciclo; Malhas.CICLOS = CICLOS; Malhas.pousos = pousos;
  Malhas.armaNaMao = armaNaMao;
  Malhas.poses = ['parado', 'andando', 'correndo', 'agachado', 'agachado-andando', 'pulando', 'ferido', 'mirando', 'mirando-curta', 'golpeando',
    'parado-afogado', 'parado-afogado-2', 'parado-afogado-3', 'arrastando', 'perseguindo', 'mancando', 'atacando', 'agarrando', 'caindo', 'caido', 'levantando', 'levantando-brucos'];
})();
