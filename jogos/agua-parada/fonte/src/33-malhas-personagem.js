// Malhas · personagem: o sobrevivente em 10 partes rígidas (o Afogado: 38), as poses e a montagem.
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
  function cabeca() {
    var o = new Obra(), s, i, pele = TOM.pele, cab = TOM.cabelo, L = [], f;
    o.variacao = 0.015;
    torno(o, 'y', 6, [[-0.05, 0, -0.012, 0.066, 0.068, pele, 2], [0.105, 0, -0.014, 0.056, 0.058, pele, 2]], { tampas: 0, suave: 1.2, giro: 0.52 });
    for (i = 0; i < 6; i++) { f = FACE[i]; L.push([f[0], 0, f[1], f[2], f[3], pele, 2.3]); }
    torno(o, 'y', 8, L, {
      giro: Math.PI / 2, tampas: 1, suave: 0.85,
      ajustar: function (a, k, p) { if (Math.abs(p[1] - 0.206) < 0.001 && p[2] > 0.03 && Math.abs(p[0]) > 0.01) p[2] -= 0.01; },   // órbita
    });
    // barba por fazer e face encovada, na cor do vértice
    var barba = K.rgb(0x6b5546);
    for (i = 0; i < o.p.length; i += 3) if (o.p[i + 1] > 0.07) {
      var k0 = o.p[i + 1] < 0.12 ? 0.42 : (o.p[i + 1] < 0.17 && o.p[i + 2] < 0.075 ? 0.24 : 0);
      for (s = 0; s < 3; s++) o.c[i + s] += (barba[s] - o.c[i + s]) * k0;
    }
    // nariz: cunha
    var n0 = zEm(0, 0.21), n1 = zEm(0, 0.158), P = [0, 0.216, n0 + 0.004], Q = [0, 0.166, n1 + 0.022], B = [0, 0.153, n1 + 0.003];
    for (s = -1; s <= 1; s += 2) {
      var A = [s * 0.017, 0.157, zEm(0.017, 0.157) + 0.001];
      folha(o, P.concat(Q, A), pele, s, 0, 0.6); folha(o, Q.concat(A, B), 0x9a6d4f, s * 0.3, -1, 0.3);
      mancha(o, s * 0.013, s * 0.054, 0.191, 0.216, 0x85604a, 0.0014, -0.002);       // sombra da órbita
      mancha(o, s * 0.02, s * 0.048, 0.197, 0.209, 0xcfc8ba, 0.0026);
      mancha(o, s * 0.028, s * 0.039, 0.196, 0.2095, 0x2b1c12, 0.0038);
      mancha(o, s * 0.012, s * 0.057, 0.216, 0.229, cab, 0.0045, 0.003);              // sobrancelha
      mancha(o, 0, s * 0.026, 0.126, 0.134, 0x7d4d3c, 0.002, 0.002);
      folha(o, [s * 0.075, 0.172, 0.006, s * 0.092, 0.178, -0.016, s * 0.095, 0.218, -0.02, s * 0.077, 0.222, 0.006], pele, s, 0, 0.6);  // orelha
      folha(o, [s * 0.076, 0.172, -0.03, s * 0.092, 0.178, -0.016, s * 0.095, 0.218, -0.02], pele, s, 0, -0.6);
    }
    // cabelo: calota com a franja desencontrada e a parte de trás até a nuca
    torno(o, 'y', 8, [[0.246, 0, -0.01, 0.087, 0.105, cab, 2.3], [0.3, 0, -0.014, 0.087, 0.105, cab, 2.3], [0.348, 0, -0.02, 0.05, 0.062, cab, 2.1]], { giro: Math.PI / 2, tampas: 2, suave: 0.9,
      ajustar: function (a, k, p) { if (a === 0 && p[2] > 0.02) p[1] += k === 0 ? 0.026 : 0.012; else if (a) p[1] += 0.014 * (K.acaso(k * 3 + a) - 0.4); } });
    torno(o, 'y', 8, [[0.128, 0, -0.016, 0.066, 0.074, cab, 2.2], [0.25, 0, -0.01, 0.0875, 0.105, cab, 2.2]], { giro: Math.PI / 2, tampas: 0, arco: [2, 6], suave: 0.9, ajustar: function (a, k, p) { if (!a && (k === 2 || k === 6)) { p[1] = 0.19; p[0] *= 1.27; p[2] += 0.01; } } });
    K.acabar(o, { tom: 0.05, escala: 0.06, oc: 0.07, forca: 0.5 });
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
  function tronco() {
    var o = new Obra(), s, i, g = Math.PI / 8, R;
    o.variacao = 0.015;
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
  // ── braços (feitos para o lado E, +X; o D é espelhado) ───────────────────────────────────
  function braco() {
    var o = new Obra(), C = TOM.jaqueta;
    o.variacao = 0.015;
    torno(o, 'y', 6, [[0.046, -0.04, -0.004, 0.024, 0.034, C, 2], [0.02, -0.01, -0.002, 0.056, 0.06, C, 2], [-0.06, 0, 0, 0.066, 0.069, C, 2], [-0.29, 0.002, -0.002, 0.051, 0.055, C, 2]], { tampas: 0, suave: 1.2 });
    K.acabar(o, { tom: 0.1, escala: 0.1, oc: 0.1, forca: 0.5 });
    return K.geometria(o);
  }
  function antebraco() {
    var o = new Obra(), P = TOM.pele, C = TOM.jaqueta;
    o.variacao = 0.015;
    torno(o, 'y', 6, [[0.035, 0, -0.004, 0.028, 0.03, C, 2], [-0.005, 0.001, -0.004, 0.053, 0.056, C, 2], [-0.19, 0, 0, 0.041, 0.045, TOM.jaquetaEscura, 2], [-0.243, 0, 0, 0.041, 0.045, 0x2c363a, 2]], { tampas: 2, suave: 1.2 });
    // mão: a palma olha para dentro (−X no lado E), o polegar para a frente, os dedos meio fechados
    torno(o, 'y', 4, [[-0.225, 0, 0, 0.03, 0.036, P, 2.6], [-0.27, 0.002, 0.002, 0.027, 0.052, P, 2.6], [-0.345, -0.004, 0.004, 0.023, 0.053, P, 2.6], [-0.415, -0.036, 0.004, 0.013, 0.04, P, 2.6]], { giro: Math.PI / 4, tampas: 2, suave: 0.6 });
    K.galho(o, [[-0.004, -0.268, 0.036, 0.018], [-0.026, -0.348, 0.066, 0.01]], 4, P, { tampas: 2, suave: 0.9 });
    K.acabar(o, { tom: 0.09, escala: 0.09, oc: 0.07, forca: 0.5 });
    return K.geometria(o);
  }

  // ── pernas ───────────────────────────────────────────────────────────────────────────────
  function perna() {
    var o = new Obra(), C = TOM.calca;
    o.variacao = 0.015;
    torno(o, 'y', 6, [[0.05, -0.016, 0, 0.052, 0.068, C, 2], [-0.07, 0.002, 0, 0.09, 0.098, C, 2], [-0.425, 0, 0.006, 0.066, 0.071, C, 2]], { tampas: 0, suave: 1.2 });
    folha(o, [0.0965, -0.17, 0.038, 0.0965, -0.17, -0.038, 0.09, -0.28, -0.034, 0.09, -0.28, 0.034], 0x5d5649, 1, 0, 0);  // bolso lateral
    K.acabar(o, { tom: 0.12, escala: 0.13, oc: 0.12, forca: 0.45 });
    return K.geometria(o);
  }
  function canela() {
    var o = new Obra(), C = TOM.calca, i, k, po = K.rgb(COR.sujeira);
    o.variacao = 0.015;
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

  // O 'afogado' é feito em 38-malhas-afogado.js, com as mesmas medidas e a mesma ordem de partes.
  function partes() {
    return K.guardar('partes|sobrevivente', function () {
      var b = braco(), a = antebraco(), p = perna(), c = canela(), h = cabeca(), t = tronco();
      var L = [h, t, b, Malhas.espelhada(b), p, Malhas.espelhada(p), a, Malhas.espelhada(a), c, Malhas.espelhada(c)];
      return {
        variante: 'sobrevivente', geometrias: L, medidas: BONECO,
        cabeca: L[0], tronco: L[1], braco: L[2], perna: L[4], antebraco: L[6], canela: L[8],
        dispose: function () { for (var i = 0; i < L.length; i++) L[i].dispose(); },
      };
    });
  }

  // Tons por parte, na ordem de BONECO.ordem (os dos Afogados: 38-malhas-afogado.js).
  var APARENCIAS = [[0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff]];
  function aparencias() { return APARENCIAS; }

  K.TOM = TOM; K.frenteDe = frenteDe;
  Malhas.BONECO = BONECO;
  Malhas.partes = partes;
  Malhas.aparencias = aparencias;
})();
