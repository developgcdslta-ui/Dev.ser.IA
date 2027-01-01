// Malhas · Afogado: a forma, a roupa e o MATERIAL de quem a água levou.
//
//   Malhas.partes('afogado', longe)     as mesmas 10 partes e medidas do sobrevivente (BONECO); `longe` = o nível leve
//   Malhas.aparencias('afogado', tipo)  tons por parte: a roupa de cada tipo (sem tipo = andarilho)
//   Malhas.pecasDoAfogado(tipo, n)      número do feitio do enésimo daquele tipo, para `Bonecos.vestir`
//   Malhas.feitioDoAfogado(numero)      { cabeca, tronco (nomes das peças), manga, barra, calca, gola, rasgo, agua, ... }
//   Malhas.formaDoAfogado(tipo)         [largura, altura, fundo] do corpo, vezes a `escala` dos dados
//   Malhas.materialDePersonagem(shader, umido)  pano, pele, rosto, lodo e luz de todos os Bonecos
//
// Os dois níveis saem das MESMAS medidas e do mesmo material: trocar um pelo outro a 10 m só muda o contorno.
(function () {
  var K = Malhas.kit, U = K.gente, acaso = K.acaso, rgb = K.rgb, RAD = Math.PI / 180, NY = U.ORIGEM[0][1], Q = U.ORIGEM[1][1];
  var LUGARES = [[300, 120], [72, 52]];                  // triângulos de cada lugar [cabeça, tronco], de perto e de longe
  var T = {
    pele: 0xc6c9ba, peleFunda: 0x8f978b, camisa: 0xd2d1c4, calca: 0xb9b8b0, pano: 0x9b9a8c, alga: 0x4c5f2b, algaEscura: 0x324020, lama: 0x4e4231,
    amarelo: 0xc79a34, amareloSujo: 0x8f6f31, faixa: 0xd9dccb, colete: 0xd8803a, coleteEscuro: 0x7d4524, metal: 0x6a7072,
  };

  // ── o corpo: seco, de ombros caídos e barriga funda ──────────────────────────────────────
  var M = {
    T: [[-0.045, 0.002, 0.143, 0.098, 0.11, 2.2, 1], [0.05, 0, 0.138, 0.094, 0.098, 2.2], [0.145, -0.002, 0.127, 0.09, 0.088, 2.2, 1], [0.26, -0.004, 0.142, 0.102, 0.1, 2.3],
      [0.345, -0.007, 0.15, 0.106, 0.112, 2.3, 1], [0.437, -0.014, 0.152, 0.093, 0.114, 2.3], [0.515, -0.022, 0.141, 0.072, 0.092, 2.1, 1], [0.592, -0.026, 0.078, 0.062, 0.066, 2, 1]],
    B: [[30, 0.168, -0.062, 0.066, 0.066, -0.012, 0, 0.35], [62, 0.188, -0.095, 0.058, 0.06, -0.006, 0, 0.82, 1], [88, 0.195, -0.16, 0.045, 0.051, 0, 0, 1],
      [90, 0.197, -0.254, 0.039, 0.043, -0.002, 1, 0.14], [90, 0.2, -0.29, 0.042, 0.047, -0.006, 1, 0.5, 1], [90, 0.2, -0.328, 0.039, 0.045, -0.002, 1, 0.86], [90, 0.2, -0.42, 0.035, 0.041, 0, 1, 1], [90, 0.2, -0.53, 0.0245, 0.031, 0, 1, 1, 1]],
    P: [[90, 0.092, -0.115, 0.079, 0.091, -0.002, 0, 0.6], [90, 0.095, -0.21, 0.07, 0.081, 0.002, 0, 1, 1], [90, 0.095, -0.35, 0.055, 0.062, 0.003, 0, 1], [90, 0.095, -0.395, 0.052, 0.061, 0.006, 1, 0.18],
      [90, 0.095, -0.43, 0.053, 0.062, 0.009, 1, 0.5, 1], [90, 0.095, -0.468, 0.05, 0.058, 0.004, 1, 0.84], [90, 0.095, -0.56, 0.05, 0.057, -0.012, 1, 1], [90, 0.095, -0.7, 0.043, 0.047, -0.013, 1, 1], [90, 0.095, -0.79, 0.034, 0.041, -0.012, 1, 1, 1]],
    virilha: -0.1,
  };
  // Queixo caído, faces fundas embaixo da maçã, bochecha que pende por cima da mandíbula.
  var CARA = {
    H: [[-0.08, -0.08, -0.03, 0.06, 0.048, 0.05, 0, 1], [0.012, 0.0, -0.018, 0.049, 0.046, 0.055, 0.5], [0.063, 0.066, 0.004, 0.046, 0.05, 0.068, 1], [0.066, 0.1, 0.01, 0.052, 0.084, 0.082, 1, 1],
      [0.106, 0.13, 0.006, 0.069, 0.09, 0.094, 1], [0.158, 0.16, 0.002, 0.0735, 0.095, 0.101, 1, 1], [0.19, 0.19, -0.001, 0.0805, 0.095, 0.105, 1], [0.215, 0.216, -0.004, 0.08, 0.088, 0.107, 1, 1],
      [0.241, 0.242, -0.006, 0.081, 0.102, 0.108, 1], [0.292, 0.29, -0.01, 0.079, 0.095, 0.1, 1, 1], [0.337, 0.333, -0.016, 0.053, 0.057, 0.066, 1, 1]],
    topo: [0.355, -0.018], cor: rgb(T.pele),
    relevo: { '5,0': 0.02, '6,0': 0.011, '7,0': 0.004, '7,17': -0.012, '7,34': -0.011, '6,34': 0.005, '4,0': -0.004, '4,17': -0.003, '5,34': -0.004, '4,34': -0.006, '3,0': 0.003 },
    // órbita funda, maçã saltada, face chupada, boca frouxa (a mesma conta do jogador: 33)
    rosto: [[0.031, 0.2085, 0.0185, 0.0145, -0.0125], [0.0315, 0.2045, 0.0098, 0.0078, 0.0056], [0.03, 0.2345, 0.022, 0.0072, 0.0052], [0, 0.236, 0.012, 0.009, 0.001], [0.05, 0.1795, 0.0155, 0.0105, 0.0068],
      [0.046, 0.142, 0.0165, 0.02, -0.0085], [0, 0.134, 0.024, 0.015, 0.0045], [0, 0.1415, 0.015, 0.0036, 0.0034], [0, 0.112, 0.0145, 0.0045, 0.0042], [0, 0.125, 0.017, 0.0075, -0.0085], [0, 0.0925, 0.015, 0.0115, 0.0075],
      [0.0112, 0.1625, 0.004, 0.0046, 0.0046], [0.05, 0.112, 0.012, 0.014, 0.0034]],
  };

  // Mão de afogado: palma comprida, três dedos (o do meio são dois juntos) crispados e o polegar.
  function mao(C, s) {
    var R = C.aneis.bracos[s > 0 ? 0 : 1], A = R[R.length - 1], F = s > 0 ? 6 : 7, X = U.ORIGEM[F][0], Y = U.ORIGEM[F][1], N = C.nivel ? 6 : 8, k, i, p, cor = CARA.cor, L = [], roxo = [cor[0] * 0.62, cor[1] * 0.62, cor[2] * 0.68];
    function P(x, y, z, r) { return [X + s * x, Y + y, z, r]; }
    for (k = 0; k <= N; k++) { i = C.copia(A[k], 0); C.v[i].c = cor; L.push(i); }
    p = []; for (k = 0; k < N; k++) { var f = k * 2 * Math.PI / N; p.push(P(0.004 + U.quinar(Math.cos(f), 0.8) * 0.0155, C.nivel ? -0.34 : -0.325, 0.004 + U.quinar(Math.sin(f), 0.8) * 0.044).slice(0, 3)); }
    p = C.anel(p, F, 1, 0, cor); C.tecer(L, p);
    if (C.nivel) { for (k = 0; k <= N; k++) C.v[p[k]].c = roxo; C.ponta(p, X - s * 0.03, Y - 0.4, 0.01, F, 1); return; }
    C.tampar(p, [0, -1, 0]);
    [[0.032, 0.0115, 0.0], [0.005, 0.0135, 0.012], [-0.026, 0.0105, -0.006]].forEach(function (d) {
      C.dedo([P(0.006, -0.313, d[0], d[1] * 1.15), P(0.006, -0.365 - d[2], d[0] * 1.18, d[1]), P(-0.031, -0.4 - d[2], d[0] * 1.25 + 0.004, 0)], F, 0, cor);
    });
    C.dedo([P(-0.002, -0.268, 0.032, 0.0155), P(-0.012, -0.318, 0.062, 0.0105), P(-0.036, -0.35, 0.058, 0)], F, 0, cor);
    for (i = p[p.length - 1] + 1; i < C.v.length; i++) if (C.v[i].y < Y - 0.35) C.v[i].c = roxo;   // pontas roxas
  }
  function corpo(nivel) {
    var C = new U.Corpo(nivel);
    U.corpo(C, M); U.pe(C, 1, 1.05, 1.02, 1.2); C.liso = 0; U.pe(C, -1, 1.05, 1.02, 1.2); C.liso = 0;
    mao(C, 1); mao(C, -1); C.liso = 9; U.cabeca(C, CARA);
    C.normais(); C.ocluir(0.12, 0.6);
    return C;
  }

  // ── o lugar da cabeça ────────────────────────────────────────────────────────────────────
  var CAB = [1, 1, 1], ESC = [0.78, 0.78, 0.78], CLA = [1.45, 1.4, 1.35], cor = function (h) { return rgb(h); };
  var RAIZ = [[0, 0.29], [17, 0.288], [34, 0.276], [54, 0.25], [72, 0.222], [82, 0.186], [98, 0.2], [108, 0.16], [122, 0.118], [150, 0.092], [180, 0.082]];
  function raiz(g) { return U.raizEm(RAIZ, g); }
  function mechas(C, L, larg) { L.forEach(function (m, i) { U.mecha(C, CARA, m, larg * (0.8 + 0.4 * acaso(i * 7 + larg * 999)), i % 3 === 1 ? CLA : i % 3 ? ESC : CAB, C.nivel > 0); }); }
  // Fio comprido: nasce no alto, desce rente à cabeça e pende até `fim`, com o peso passando ao tronco.
  function comprido(g, fim, abre) {
    var p = U.naCabeca(CARA, g, 0.12, 0.012), a = g * RAD, x = p[0] * 0.96 + Math.sin(a) * abre * 0.5, z = p[2] * (p[2] < 0 ? 1.05 : 0.9) + Math.cos(a) * abre - (p[2] < 0 ? 0.014 : 0);
    return [[g * 0.92, 0.315, 0.004], [g, 0.2, 0.015], [g, 0.02, 0, x, z, 0.75], [g, fim, 0, x * 1.1, z * 1.1 - 0.012, 0.45]];
  }
  var CABECAS = {
    curto: function (C) {                                               // colado na testa em pontas molhadas
      U.calota(C, CARA, raiz, 0.012, 6, CAB, ESC);
      mechas(C, C.nivel ? [[[-10, 0.32, 0.01], [-20, 0.245, 0.009]]] : [[[6, 0.33, 0.01], [2, 0.29, 0.012], [-7, 0.243, 0.007]], [[-20, 0.33, 0.01], [-25, 0.28, 0.012], [-31, 0.24, 0.006]], [[30, 0.33, 0.01], [26, 0.28, 0.012], [19, 0.25, 0.006]], [[62, 0.3, 0.01], [66, 0.24, 0.01], [70, 0.17, 0.006]], [[-64, 0.3, 0.01], [-67, 0.24, 0.01], [-72, 0.165, 0.006]], [[165, 0.2, 0.01], [170, 0.12, 0.012], [172, 0.05, 0.014]]], 0.017);
    },
    ralo: function (C) {                                                // calvo em cima: só o que sobrou, escorrido
      mechas(C, C.nivel ? [[[60, 0.27, 0.008], [70, 0.11, 0.01]], [[-60, 0.27, 0.008], [-70, 0.11, 0.01]], [[140, 0.25, 0.01], [150, 0.06, 0.012]], [[-140, 0.25, 0.01], [-150, 0.06, 0.012]], [[180, 0.26, 0.01], [180, 0.05, 0.012]]]
        : [[[58, 0.28, 0.007], [68, 0.2, 0.009], [72, 0.1, 0.012]], [[-58, 0.28, 0.007], [-68, 0.2, 0.009], [-74, 0.09, 0.012]], [[96, 0.27, 0.007], [100, 0.18, 0.012], [104, 0.07, 0.014]], [[-96, 0.27, 0.007], [-100, 0.18, 0.012], [-104, 0.08, 0.014]],
          [[130, 0.27, 0.008], [134, 0.16, 0.012], [138, 0.04, 0.016]], [[-130, 0.27, 0.008], [-134, 0.16, 0.012], [-138, 0.05, 0.016]], [[160, 0.27, 0.008], [162, 0.16, 0.012], [165, 0.03, 0.016]], [[-160, 0.27, 0.008], [-162, 0.16, 0.012], [-165, 0.03, 0.016]]].map(function (m) { return m.map(function (q, i) { return [q[0], Math.min(0.332, q[1]), q[2] * (i ? 0.4 : 0.05)]; }); }), C.nivel ? 0.02 : 0.0062);
    },
    longo: function (C) {
      U.calota(C, CARA, function (g) { return raiz(g) + 0.012; }, 0.013, 6, CAB, CAB);
      if (C.nivel) { mechas(C, [[[100, 0.3, 0.01], [100, -0.12, 0, 0.09, -0.05, 0.5]]], 0.05); return; }
      mechas(C, [comprido(58, -0.06, 0.006), comprido(78, -0.15, 0.01), comprido(-60, -0.11, 0.006), comprido(-80, -0.17, 0.01), comprido(108, -0.2, 0.013), comprido(-110, -0.18, 0.013), comprido(142, -0.23, 0.014), comprido(-140, -0.21, 0.014), comprido(180, -0.24, 0.015)], 0.026);
    },
    bone: function (C) {
      var P = cor(0x8d6552), B = cor(0x5a3f35), k, a = [], b = [];
      U.calota(C, CARA, function (g) { return 0.262 - 0.01 * Math.cos(g * RAD); }, 0.012, 4, P, [P[0] * 0.8, P[1] * 0.8, P[2] * 0.8], 0.3); C.liso++;
      for (k = -2; k <= 2; k++) { var p = U.naCabeca(CARA, (k * 24 + 360) % 360, 0.254, 0.012); a.push(p); b.push([p[0] * 0.86, p[1] - 0.02, p[2] + 0.075 * (1 - Math.abs(k) * 0.24)]); }
      C.tecer(C.anel(a, 0, 1, 4, B, true), C.anel(b, 0, 1, 4, B, true), [0, 1, 0.1]);
      if (C.nivel) return;
      C.liso++; C.tecer(C.anel(a, 0, 1, 4, [B[0] * 0.5, B[1] * 0.5, B[2] * 0.5], true), C.anel(b, 0, 1, 4, [B[0] * 0.5, B[1] * 0.5, B[2] * 0.5], true), [0, -1, 0]);
      mechas(C, [[[-70, 0.25, 0.008], [-74, 0.2, 0.011], [-78, 0.13, 0.01]], [[72, 0.25, 0.008], [76, 0.19, 0.011], [80, 0.12, 0.01]], [[150, 0.25, 0.008], [152, 0.17, 0.014], [156, 0.06, 0.016]], [[-150, 0.25, 0.008], [-152, 0.17, 0.014], [-156, 0.05, 0.016]]], 0.026);
    },
    gorro: function (C) {                                               // gorro de lã murcho, com a dobra
      var P = cor(0x5f6b70), D = cor(0x47525a);
      U.calota(C, CARA, function (g) { return 0.25 - 0.03 * (1 - Math.cos(g * RAD)) / 2; }, 0.02, 4, P, D, 0.285); if (C.nivel) return;
      mechas(C, [[[-40, 0.258, 0.012], [-46, 0.21, 0.01], [-52, 0.17, 0.006]], [[100, 0.24, 0.01], [102, 0.17, 0.012], [104, 0.08, 0.012]], [[-104, 0.24, 0.01], [-106, 0.17, 0.012], [-108, 0.09, 0.012]], [[170, 0.22, 0.01], [172, 0.12, 0.014], [172, 0.03, 0.016]]], 0.022);
    },
    obra: function (C) { U.capaceteDeObra(C, CARA, cor(T.amarelo), cor(T.amareloSujo), null); },
    mina: function (C) { U.capaceteDeObra(C, CARA, cor(0xb8b49e), cor(0x3f4344), cor(0x23282a)); },   // o do blindado: aba escura e a lanterna morta
    calvo: function (C) {                                               // uma alga largada na cabeça
      var A = cor(T.alga), B = cor(T.algaEscura), L = [[[12, 0.345, 0.006], [-10, 0.31, 0.01], [-30, 0.22, 0.008]], [[60, 0.335, 0.006], [72, 0.26, 0.012], [80, 0.15, 0.005]], [[150, 0.335, 0.006], [160, 0.24, 0.012], [158, 0.09, 0.006]], [[-100, 0.335, 0.006], [-96, 0.25, 0.012], [-92, 0.17, 0.005]]];
      L.forEach(function (m, i) { var z = C.v.length; m.forEach(function (q) { q[1] = Math.min(q[1], 0.33); q[2] = 0.005; }); U.mecha(C, CARA, m, 0.017, i & 1 ? B : A, C.nivel > 0); for (; z < C.v.length; z++) C.v[z].zona = 4; });
    },
    sirene: function (C) {                                              // cabelo comprido e o papo inchado de ar e água
      var P = rgb(T.pele), k, a = [], b = [], n = C.nivel ? 5 : 7, A, B;
      U.calota(C, CARA, function (g) { return raiz(g) + 0.012; }, 0.013, 6, CAB, CAB);
      for (k = 0; k < n; k++) { var g = (k / (n - 1) - 0.5) * 2.5, c = Math.cos(g), s = Math.sin(g); a.push([s * 0.056, NY + 0.055 - 0.012 * (1 - c), 0.0 + c * 0.052]); b.push([s * 0.074, NY - 0.006, -0.008 + c * 0.108]); }
      A = C.anel(a, 0, 0.9, 0, P, true); B = C.anel(b, 0, 0.55, 0, P, true); C.tecer(A, B, [0, 0.2, 1]);
      C.tecer(B, C.anel(b.map(function (p) { return [p[0] * 0.7, NY - 0.07, p[2] * 0.62]; }), 0, 0.15, 0, P, true), [0, -0.2, 1]);
      if (C.nivel) return;
      mechas(C, [comprido(64, -0.13, 0.004), comprido(82, -0.22, 0.01), comprido(-66, -0.16, 0.004), comprido(-84, -0.2, 0.01), comprido(160, -0.27, 0.012), comprido(-160, -0.29, 0.012)], 0.03);
    },
  };

  // ── o lugar do tronco ────────────────────────────────────────────────────────────────────
  // Alga ou trapo pendurado: larga em cima, torta e em ponta, dos dois lados. (g, y) = onde nasce, em volta do tronco.
  function fio(C, g, y, cai, larg, c, zona, sobra) {
    var a = g * RAD, p = U.noTronco(M, a, y, 0.008), s = Math.sin(a), f = Math.cos(a), l = [f, 0, -s], solta = sobra === undefined ? 0.02 : sobra, q = [p, [], []];
    q[1] = U.noTronco(M, a, Math.max(-0.045, y - cai * 0.5), 0.01 + solta); q[1][1] = p[1] - cai * 0.5; q[1][0] += f * 0.012; q[1][2] -= s * 0.012;
    q[2] = U.noTronco(M, a, Math.max(-0.045, y - cai), 0.012 + solta * 1.4); q[2][1] = p[1] - cai; q[2][0] -= f * 0.01;
    C.fita(q, [larg, larg * 0.8, 0.002], l, 1, 1, zona || 4, c, [s, 0, f]); C.liso++;
    if (!C.nivel) { C.fita(q, [larg, larg * 0.8, 0.002], l, 1, 1, zona || 4, [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6], [-s, 0, -f]); C.liso++; }
  }
  var A1 = rgb(T.alga), A2 = rgb(T.algaEscura), PN = rgb(T.pano);
  var TRONCOS = {
    algas: function (C) {
      fio(C, 40, 0.53, 0.38, 0.026, A1); fio(C, -85, 0.42, 0.4, 0.03, A2); fio(C, 200, 0.55, 0.5, 0.034, A1); fio(C, 160, 0.4, 0.42, 0.024, A2); fio(C, -30, 0.06, 0.24, 0.02, A1);
      C.fita([U.noTronco(M, 0.7, 0.5, 0.012), U.noTronco(M, 1.4, 0.55, 0.016), U.noTronco(M, 2.6, 0.55, 0.014), U.noTronco(M, 3.5, 0.48, 0.012)], [0.02, 0.028, 0.026, 0.008], [0, 0.7, 0.5], 1, 1, 4, A2, [0.3, 1, 0]);
    },
    trapos: function (C) { fio(C, 22, 0.03, 0.2, 0.04, PN, 4, 0.03); fio(C, 75, 0.02, 0.26, 0.045, PN, 4, 0.03); fio(C, 140, 0.03, 0.22, 0.05, PN, 4, 0.03); fio(C, 215, 0.03, 0.28, 0.05, PN, 4, 0.03); fio(C, 290, 0.02, 0.2, 0.045, PN, 4, 0.03); },
    // mochila de quem fugiu, ainda nas costas
    mochila: function (C) {
      var a = rgb(0x6d4f45), b = rgb(0x47342e), n = C.nivel ? 6 : 8; C.saco([[Q + 0.1, -0.175, 0.11, 0.055], [Q + 0.18, -0.19, 0.125, 0.072], [Q + 0.42, -0.18, 0.115, 0.066], [Q + 0.48, -0.16, 0.08, 0.04]].filter(function (p, i) { return !C.nivel || i !== 1; }), n, 3.2, 1, 1, 4, [b, a, a, b], 3); C.liso++;
      for (var s = -1; s <= 1; s += 2) C.fita([[0.085, 0.46, 1], [0.09, 0.525, 1], [0.09, 0.53, 0], [0.098, 0.4, 0], [0.12, 0.2, 0]].map(function (p) { return U.noPeito(M, s * p[0], p[1], 0.01, p[2] === 1); }), 0.016, [1, 0, 0], 1, 1, 4, b, [0, 0.7, 0.7]);
    },
    // a barriga d'água que estourou a camisa: um corpo só com o tronco, dos quadris ao peito
    barriga: function (C) {
      var N = C.nivel ? 7 : 11, L = [[-0.05, 0.0, 0.7], [0.0, 0.05, 1], [0.08, 0.085, 1.05], [0.17, 0.08, 1.02], [0.26, 0.042, 0.95], [0.34, 0.002, 0.8]], ant = null, k, A, P = rgb(T.pele);
      L.forEach(function (q, i) {
        if (C.nivel && (i === 1 || i === 4)) return;
        A = []; for (k = 0; k < N; k++) { var g = (k / (N - 1) - 0.5) * 2 * 1.75 * q[2], c = Math.cos(g * 0.86), p = U.noTronco(M, g, q[0], 0.004 + q[1] * Math.max(0, c)); p[1] -= 0.015 * Math.max(0, c); A.push(p); }
        A = C.anel(A, 1, 1, 0, P, true); if (ant) C.tecer(ant, A, [0, 0, 1]); ant = A;
      });
    },
    // colete da mineradora: laranja desbotado e duas faixas claras, aberto dos lados
    colete: function (C) {
      var a = rgb(T.colete), f = rgb(T.faixa);
      U.colete(C, M, C.nivel ? [[-0.05, 0.03], [0.34, 0.028], [0.52, 0.012]] : [[-0.05, 0.034], [0.14, 0.03], [0.34, 0.028], [0.44, 0.022], [0.535, 0.01]].slice(C.nivel), [a, a, a, a, a], 4); C.liso++;
      U.colete(C, M, C.nivel ? [[0.09, 0.044], [0.135, 0.044]] : [[0.09, 0.0345], [0.135, 0.0345]], [f, f], 5); C.liso++;
    },
    // camisola de hospital, comprida e encharcada: a barra acompanha as coxas
    camisola: function (C) {
      var N = C.nivel ? 8 : 12, L = [[0.16, 0.012, 0, 1], [-0.05, 0.03, 0, 1], [-0.26, 0.05, 0.45, 1.04], [-0.47, 0.062, 0.5, 1.1]], ant = null, k, A;
      L.forEach(function (q, i) {
        if (C.nivel && i === 1) return;
        A = []; for (k = 0; k < N; k++) {
          var g = k * 2 * Math.PI / N, p = U.noTronco(M, g, Math.max(-0.045, q[0]), q[1] * (C.nivel && i > 1 ? 1.6 : 1)), s = Math.sin(g), w = q[2] * Math.min(1, Math.abs(s) * 1.6);
          p[1] = Q + q[0] - (i === 3 ? 0.11 * acaso(k * 3 + 2) : 0); p[0] *= q[3]; p[2] = p[2] * q[3] - (i > 1 ? 0.012 : 0) + (i > 1 ? (k & 1 ? 0.012 : -0.01) * (Math.cos(g) > 0 ? 1 : -1) : 0);
          if (w > 0.02) p.push(w, s > 0 ? 4 : 5); A.push(p);
        }
        A = C.anel(A, 1, 1, 1, i === 3 ? [0.82, 0.84, 0.76] : null); if (ant) C.tecer(ant, A); ant = A;
      });
    },
  };

  // ── montagem ─────────────────────────────────────────────────────────────────────────────
  var partesDeAntes = Malhas.partes, tonsDeAntes = Malhas.aparencias;
  function partes(longe) {
    var nivel = longe ? 1 : 0;
    return K.guardar('partes|afogado|' + nivel, function () {
      var C = corpo(nivel), L = U.repartir(C, LUGARES[nivel]), Z = U.gravar(LUGARES[nivel], [CABECAS, TRONCOS], nivel);
      return {
        variante: 'afogado', corpo: C.triangulos(), geometrias: L, medidas: Malhas.BONECO, trocas: Z, triangulos: C.triangulos() + LUGARES[nivel][0] + LUGARES[nivel][1],
        base: { pele: 0xffffff, camisa: T.camisa, calca: T.calca }, veste: Object.assign(feitio(0), { cabeca: 0, tronco: 0, costas: 0 }),
        cabeca: L[0], tronco: L[1], braco: L[2], perna: L[4], antebraco: L[6], canela: L[8],
        dispose: function () { for (var i = 0; i < L.length; i++) L[i].dispose(); },
      };
    });
  }

  // ── quem é quem ──────────────────────────────────────────────────────────────────────────
  // Tons por parte, na ordem de BONECO.ordem: a cabeça dá a pele, o tronco a camisa, a perna a calça.
  function traje(pele, camisa, calca) { return [pele, camisa, camisa, camisa, calca, calca, pele, pele, calca, calca]; }
  function trajes(peles, camisas, calcas, n) { var L = [], i; for (i = 0; i < n; i++) L.push(traje(peles[(i * 3 + 1) % peles.length], camisas[i % camisas.length], calcas[(i * 5 + (i / 4 | 0)) % calcas.length])); return L; }
  var CALCAS = [0x7f94ad, 0xb39c79, 0x7b8086, 0x958c79, 0x6f837c, 0x65728a, 0xbdb2a0], CABELOS = [0x352e28, 0x44362c, 0x5a4634, 0x66625a, 0x33363a, 0x7a694e, 0x98948a], SAPATOS = [0x3b3630, 0x2a2a2b, 0x5a4a38, 0x6b6d6a];
  var GENTE = {
    andarilho: {
      tons: trajes([0xf4faf0, 0xe9dccb, 0xe2efe9, 0xfdfaec, 0xc4b2a0, 0xdfead8, 0xf0f1f8, 0xccb8a4], [0xb0866a, 0x7f9cb0, 0xd9d3bf, 0x7f8a5c, 0xa85a4c, 0x5f6669, 0xc2a35e, 0x6d5f78, 0x4f7a72, 0x9a9f9c, 0x7b4b3c], CALCAS, 22),
      cabeca: ['curto', 'longo', 'ralo', 'bone', 'curto', 'gorro', 'calvo', 'longo', 'ralo', 'obra'], tronco: ['', 'algas', '', 'mochila', '', 'trapos', ''], forma: [1, 1, 1],
      manga: [0.17, 0.52, 0.2, 0.05, 0.3, 0.52, 0.15], barra: [0.77, 0.74, 0.8, 0.9, 0.76], calca: [0.1, 0.09, 0.42, 0.08, 0.3, 0.12, 0.52], gola: [0.05, 0.02, 0.12, 0.2, 0.04], descalco: 0.45, rasgo: 0.7, magreza: 0.35, estampa: [0, 1, 3, 0, 2, 3, 4, 1], folga: 1,
    },
    // regata escura, aberta no peito; comprido e seco
    corredor: { tons: trajes([0xeef6e8, 0xe0d3c0, 0xe0ebe9, 0xf6f2e2], [0x46535e, 0x6d4438, 0x50543c, 0x3c3f45], CALCAS, 9), cabeca: ['curto', 'ralo', 'gorro', 'calvo'], tronco: ['', 'trapos'], forma: [0.94, 1.06, 0.92],
      manga: [-0.02, 0.02], barra: [0.8, 0.92, 0.78], calca: [0.32, 0.46, 0.12], gola: [0.27, 0.33, 0.22], descalco: 0.75, rasgo: 0.9, magreza: 1, folga: 0.7 },
    inchado: { tons: trajes([0xd8e8d2, 0xcbe0d8, 0xe2e4c8, 0xc2cab2], [0xa9a792, 0x8496a0, 0x9c7760, 0x6f7a5e], CALCAS, 9), cabeca: ['ralo', 'calvo', 'curto', 'bone'], tronco: ['barriga'], forma: [0.94, 0.98, 0.86],
      manga: [0.14, 0.2, 0.05], barra: [0.98, 1.02], calca: [0.1, 0.3, 0.2], gola: [0.08, 0.16], descalco: 0.6, rasgo: 0.8, magreza: 0, estampa: [0, 2, 1], folga: 0.5 },
    sirene: { tons: trajes([0xeaf2f2, 0xdfe9ee, 0xd6dccb], [0xe6efe6, 0xdfe8ee, 0xefecdc], [0xe8f0f0], 6), cabeca: ['sirene'], tronco: ['camisola'], forma: [0.96, 1.02, 0.98],
      manga: [0.13, 0.2], barra: [0.15], calca: [0.8], gola: [0.09, 0.05], descalco: 1, rasgo: 0.35, magreza: 0.5, folga: 0.5 },
    blindado: { tons: trajes([0xe6eee4, 0xe6dccb, 0xeeecdd], [0x56636e, 0x6a6753, 0x4a5358], [0x47525e, 0x5c584c, 0x3f474e], 6), cabeca: ['mina'], tronco: ['colete'], forma: [1.02, 1, 0.98],
      manga: [0.52, 0.5], barra: [0.77], calca: [0.09], gola: [0.03], descalco: 0, rasgo: 0.35, magreza: 0, folga: 0.8 },
  };
  var TIPOS = Object.keys(GENTE), feitios = Object.create(null);
  function gente(tipo) { return GENTE[tipo] || GENTE.andarilho; }
  /** O corte da roupa e as peças do feitio `numero`: sempre o mesmo para o mesmo número. */
  function feitio(numero) {
    if (feitios[numero]) return feitios[numero];
    var tipo = TIPOS[Math.floor(numero / 1000)] || 'andarilho', G = GENTE[tipo], n = numero % 1000, d = function (L, k) { return L[Math.floor(acaso(n * 3.7 + k * 11.3) * L.length) % L.length]; }, a = function (k) { return acaso(n * 5.1 + k * 7.9); };
    var c = G.cabeca[n % G.cabeca.length], solto = acaso(n + 0.5) < G.descalco;
    var F = {
      nomeCabeca: c, nomeTronco: G.tronco[(n + (n / G.cabeca.length | 0)) % G.tronco.length], manga: d(G.manga, 1) + (a(2) - 0.5) * 0.03, barra: d(G.barra, 3) + (a(4) - 0.5) * 0.03, calca: d(G.calca, 5) + (a(6) - 0.5) * 0.04, gola: d(G.gola, 7),
      agua: 0.55 + a(8) * 0.75, rasgo: G.rasgo * (0.5 + 0.5 * a(9)), cabelo: CABELOS[Math.floor(a(10) * CABELOS.length)], sapato: solto ? -1 : SAPATOS[n % SAPATOS.length], careca: c === 'ralo' ? 0.5 : c === 'calvo' ? 0 : 1, lama: 0.14 + a(11) * 0.32, magreza: G.magreza * (0.5 + 0.5 * a(12)),
      rosto: tipo === 'sirene' ? 2 : [0, 4, 1, 5][(n + (n / 4 | 0)) % 4], semente: a(13),
      estampa: G.estampa ? G.estampa[(n * 3 + (n / G.estampa.length | 0)) % G.estampa.length] : 0, folga: Math.min(0.99, G.folga * (0.55 + 0.45 * a(14))),
    };
    return (feitios[numero] = F);
  }
  Malhas.partes = function (variante, longe) { return variante === 'afogado' ? partes(longe) : partesDeAntes(variante); };
  Malhas.aparencias = function (variante, tipo) { return variante === 'afogado' ? gente(tipo).tons : tonsDeAntes(variante); };
  Malhas.pecasDoAfogado = function (tipo, n) { return Math.max(0, TIPOS.indexOf(tipo)) * 1000 + n % 1000; };
  Malhas.feitioDoAfogado = feitio;
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.feitios = function (tipo, n) { var L = [], i; for (i = 0; i < n; i++) L.push(feitio(Malhas.pecasDoAfogado(tipo, i))); return L; };
  Malhas.formaDoAfogado = function (tipo) { return gente(tipo).forma; };

  // ── a trama: a única textura de detalhe, 128 × 128, que se repete ────────────────────────
  // R = fios do pano · G = manchas suaves · B = dobras do pano · A = veias
  function trama() {
    return K.guardar('trama', function () {
      var N = 128, D = new Uint8Array(N * N * 4), x, y, i;
      function h(i, j, p, s) { i = ((i % p) + p) % p; j = ((j % p) + p) % p; var v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }
      function r(u, v, p, s) { u *= p; v *= p; var i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h(i, j, p, s) * (1 - a) + h(i + 1, j, p, s) * a) * (1 - b) + (h(i, j + 1, p, s) * (1 - a) + h(i + 1, j + 1, p, s) * a) * b; }
      function f(u, v, p, s) { return r(u, v, p, s) * 0.5 + r(u, v, p * 2, s + 1) * 0.28 + r(u, v, p * 4, s + 2) * 0.15 + r(u, v, p * 8, s + 3) * 0.07; }
      function crista(v, k) { v = 1 - Math.abs(v * 2 - 1); return Math.pow(v < 0 ? 0 : v, k); }
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var u = x / N, v = y / N, o = (y * N + x) * 4, a = u * 32, b = v * 32, q = ((Math.floor(a) + Math.floor(b)) & 1), t = q ? Math.sin((a % 1) * Math.PI) : Math.sin((b % 1) * Math.PI);
        D[o] = 255 * (0.25 + 0.55 * t + 0.2 * h(x, y, N, 5));
        D[o + 1] = 255 * Math.max(0, Math.min(1, (f(u, v, 4, 11) - 0.5) * 1.5 + 0.5));
        var w = r(u, v, 3, 21) * 0.35, c = crista(r(u + v + w * 0.4, v * 2 + w, 3, 31), 1.7), e = crista(r(u * 2 + w, v - u + w * 0.5, 4, 41), 2.4);
        D[o + 2] = 255 * Math.min(1, 0.72 * c + 0.45 * e);
        i = crista(f(u + w * 0.3, v, 3, 51), 26) + 0.7 * crista(f(u, v + w * 0.3, 5, 61), 30); D[o + 3] = 255 * Math.min(1, i);
      }
      var tx = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.anisotropy = 2; tx.needsUpdate = true;
      return tx;
    });
  }

  // ── os rostos: 6 pinturas de frente num quadro só (4 de Afogado, a da sirene e a do sobrevivente) ─
  // Cada quadro cobre x −0,1..0,1 e y 0,04..0,36 da cabeça. Cor guardada como raiz(linear ÷ 2): vai até 2,
  // para o branco do olho sair mais claro que a pele que o multiplica. Alfa = relevo fino (rugas, lábios, pálpebras).
  // A sombra das formas (cova do olho, lado do nariz, embaixo do lábio) sai da mesma escultura que faz a malha.
  var ROSTOS = [3, 2];
  function rostos() {
    return K.guardar('rostos', function () {
      var W = 232, H = 304, cv = document.createElement('canvas'), g, i; cv.width = W * ROSTOS[0]; cv.height = H * ROSTOS[1]; g = cv.getContext('2d', { willReadFrequently: true });
      function css(l, a) { return 'rgba(' + [0, 1, 2].map(function (k) { return Math.round(255 * Math.sqrt(Math.min(2, l[k]) / 2)); }).join(',') + ',' + (a === undefined ? 1 : a) + ')'; }
      function L(hex, k) { var c = rgb(hex); k = k || 1; return [c[0] * k, c[1] * k, c[2] * k]; }
      function X(x) { return (x / 0.2 + 0.5) * W; } function Y(y) { return (1 - (y - 0.04) / 0.32) * H; } var E = W / 0.2;
      function nuvem(x, y, rx, ry, c, a, giro) { g.save(); g.translate(X(x), Y(y)); g.rotate(giro || 0); g.scale(rx * E, ry * H / 0.32); var d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, css(c, a)); d.addColorStop(0.45, css(c, a * 0.72)); d.addColorStop(0.75, css(c, a * 0.25)); d.addColorStop(1, css(c, 0)); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); }
      function caminho(pts) { g.beginPath(); g.moveTo(X(pts[0]), Y(pts[1])); for (var i = 2; i < pts.length; i += 4) g.quadraticCurveTo(X(pts[i]), Y(pts[i + 1]), X(pts[i + 2]), Y(pts[i + 3])); }
      function forma(pts, c, a) { caminho(pts); g.closePath(); g.fillStyle = css(c, a); g.fill(); }
      function traco(pts, larg, c, a) { caminho(pts); g.lineWidth = larg * E; g.lineCap = 'round'; g.strokeStyle = css(c, a); g.stroke(); }
      function veia(x, y, a, n, larg, c) { var i; g.beginPath(); g.moveTo(X(x), Y(y)); for (i = 0; i < n; i++) { a += (acaso(x * 900 + i * 3 + y * 77) - 0.5) * 1.1; x += Math.cos(a) * 0.009; y += Math.sin(a) * 0.009; g.lineTo(X(x), Y(y)); if (i === 1 && n > 3) (function (x, y, a) { g.stroke(); veia(x, y, a, n - 2, larg * 0.7, c); g.beginPath(); g.moveTo(X(x), Y(y)); })(x, y, a + 0.8); } g.lineWidth = larg * E; g.strokeStyle = css(c, 0.3); g.stroke(); }
      // fios soltos ao longo de um arco: sobrancelha, bigode, barba
      function fios(n, semente, fn, larg, c, a) { g.lineWidth = larg * E; g.lineCap = 'round'; g.strokeStyle = css(c, a); for (var i = 0; i < n; i++) { var q = fn(acaso(i * 1.7 + semente), acaso(i * 2.3 + semente + 0.5), acaso(i * 3.1 + semente + 0.25)); if (!q) continue; g.beginPath(); g.moveTo(X(q[0]), Y(q[1])); g.lineTo(X(q[0] + q[2]), Y(q[1] + q[3])); g.stroke(); } }
      function quadro(k, cor) { g.setTransform(1, 0, 0, 1, (k % ROSTOS[0]) * W, Math.floor(k / ROSTOS[0]) * H); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = css(cor); g.fillRect(0, 0, W, H); }
      function mancha(n, semente, c, a) { for (var i = 0; i < n; i++) nuvem((acaso(i + semente) - 0.5) * 0.17, 0.06 + acaso(i * 1.9 + semente) * 0.26, 0.006 + acaso(i * 2.7 + semente) * 0.018, 0.005 + acaso(i * 3.3 + semente) * 0.014, c, a * (0.4 + 0.6 * acaso(i * 4.1 + semente)), acaso(i) * 3); }

      function afogado(k, op) {
        var P = L(T.pele, op.claro), s, roxo = L(0x6f6474), fundo = L(0x2c2a30), verde = L(0x7f8f6c), azul = L(0x5f7480), pouca = L(0x877f80), v = op.idade || 0; quadro(k, P);
        nuvem(-0.05, 0.3, 0.05, 0.035, verde, 0.4); nuvem(0.045, 0.12, 0.05, 0.04, verde, 0.35); nuvem(0.03, 0.29, 0.03, 0.025, roxo, 0.3);
        mancha(16, k * 31 + 3, roxo, 0.3); mancha(14, k * 17 + 9, L(T.pele, 1.3), 0.32);
        for (s = -1; s <= 1; s += 2) {
          var o = op.torto && s > 0 ? 0.55 : 1;
          nuvem(s * 0.055, 0.138, 0.024, 0.036, fundo, 0.2 * op.magro, s * 0.25);
          nuvem(s * 0.032, 0.206, 0.03, 0.026, roxo, 0.55 * op.roxo, s * 0.12); nuvem(s * 0.0305, 0.211, 0.021, 0.014, fundo, 0.42 * op.roxo, s * 0.15); nuvem(s * 0.0175, 0.21, 0.009, 0.012, fundo, 0.4);   // órbita
          nuvem(s * 0.036, 0.1885, 0.021, 0.0085, L(0x9a8f98), 0.5, s * -0.1); traco([s * 0.018, 0.1935, s * 0.035, 0.1805, s * 0.053, 0.195], 0.0013, fundo, 0.42);   // bolsa embaixo do olho
          // olho: globo leitoso, a íris apagada, a sombra da pálpebra por cima
          var h = op.olho * o, olho = [s * 0.0165, 0.2035, s * 0.03, 0.2065 + h, s * 0.0465, 0.202, s * 0.031, 0.2015 - h * 0.62, s * 0.0165, 0.2035];
          forma(olho, L(0xcfd2bf, 1.2), 1); g.save(); caminho(olho); g.clip();
          nuvem(s * 0.0305, 0.2042, 0.0075, 0.007, L(op.iris || 0x8f9c98), 0.95); nuvem(s * 0.0305, 0.2042, 0.0034, 0.0032, L(0x5a625f), 0.75); nuvem(s * 0.0305, 0.2042, 0.0062, 0.0056, L(0xd6ddd2, 1.2), 0.4);
          nuvem(s * 0.045, 0.2035, 0.0075, 0.006, L(0x86605c), 0.6); nuvem(s * 0.0175, 0.2035, 0.005, 0.005, L(0x86605c), 0.65); nuvem(s * 0.031, 0.2095 + h * 0.35, 0.021, 0.0052, fundo, 0.75); nuvem(s * 0.0325, 0.2062, 0.0013, 0.0012, L(0xffffff, 1.8), 0.9);
          g.restore();
          traco([s * 0.0155, 0.2035, s * 0.03, 0.2075 + h, s * 0.048, 0.201], 0.0017, fundo, 0.8); traco([s * 0.0165, 0.203, s * 0.031, 0.2008 - h * 0.62, s * 0.047, 0.2015], 0.0012, L(0x7d5a5c), 0.75);
          traco([s * 0.0165, 0.2095, s * 0.03, 0.2165 + h * 0.5, s * 0.0495, 0.207], 0.0011, fundo, 0.5);     // dobra da pálpebra
          // sobrancelha rala, em fios, que sobe para o meio
          fios(Math.round(60 * op.sobra), k * 7 + s, function (a, b, c) { var x = 0.012 + a * 0.044; return [s * x, 0.2425 - a * a * 0.0155 + (b - 0.5) * 0.007, s * (0.003 + c * 0.003), 0.0015 - a * 0.0035]; }, 0.0007, L(op.pelo || 0x2a2622), 0.42);
          traco([s * 0.0065, 0.24, s * 0.009, 0.232, s * 0.007, 0.224], 0.0013, fundo, 0.28);
          nuvem(s * 0.0165, 0.17, 0.008, 0.017, fundo, 0.2); forma([s * 0.0045, 0.1562, s * 0.007, 0.1608, s * 0.012, 0.1575, s * 0.0095, 0.1545, s * 0.0045, 0.1562], L(0x141213), 0.92);    // narina
          [0.0075, 0.0045, 0.002].forEach(function (e) { traco([s * 0.0175, 0.166, s * 0.031, 0.148, s * 0.0335, 0.114], e, fundo, 0.1 + v * 0.05); traco([s * 0.031, 0.112, s * 0.036, 0.096, s * 0.028, 0.08], e, fundo, 0.09); });   // a bochecha que pende
          for (i = 0; i < 2 + v * 2; i++) traco([s * 0.05, 0.206 - i * 0.004, s * 0.057, 0.206 - i * 0.0058, s * (0.064 + i % 2 * 0.004), 0.21 - i * 0.0085], 0.0007, fundo, 0.2);   // pé de galinha
          veia(s * 0.07, 0.27, s > 0 ? 3.6 : -0.5, 5, 0.0013, azul); veia(s * 0.066, 0.17, s > 0 ? 3.9 : -0.8, 5, 0.0011, azul); veia(s * 0.028, 0.32, -1.5, 4, 0.0011, azul);
        }
        for (i = 0; i < 1 + v * 3; i++) traco([-0.042 + acaso(i + k) * 0.012, 0.262 + i * 0.0085, 0, 0.268 + i * 0.009, 0.044 - acaso(i * 2 + k) * 0.014, 0.261 + i * 0.0085], 0.001, fundo, 0.17);
        // boca frouxa: lábio seco e rachado, o fundo escuro, os dentes de cima e os de baixo
        var b = op.boca, w = op.larga, yb = 0.121 - b, bo = [-w, 0.1235, 0, 0.1405, w, 0.1235, w * 0.55, yb - 0.002, 0, yb - 0.003, -w * 0.55, yb - 0.002, -w, 0.1235];
        nuvem(0, 0.119, w * 1.7, 0.026 + b, L(0x6a5c66), 0.45);
        forma([-w * 1.14, 0.1235, -w * 0.4, 0.1465, 0, 0.143, w * 0.4, 0.1465, w * 1.14, 0.1235, w * 0.66, yb - 0.0085, 0, yb - 0.0095, -w * 0.66, yb - 0.0085, -w * 1.14, 0.1235], pouca, 0.85);
        forma(bo, L(0x191214), 1); g.save(); caminho(bo); g.clip();
        nuvem(0, yb + 0.004, w * 0.75, 0.007, L(0x5c4247), 0.75);                                           // língua
        for (i = -4; i <= 4; i++) {
          if (op.falha && (i === 1 || i === -3)) continue;
          var xd = i * w * 0.21, yd = 0.1335 - i * i * 0.00042; g.fillStyle = css(L(i & 1 ? 0xb0a784 : 0x9d9473)); g.beginPath(); g.moveTo(X(xd - w * 0.098), Y(yd + 0.004)); g.lineTo(X(xd + w * 0.098), Y(yd + 0.004)); g.lineTo(X(xd + w * 0.088), Y(yd - 0.0052 + acaso(i + k * 5 + 9) * 0.0016)); g.lineTo(X(xd - w * 0.088), Y(yd - 0.0052 + acaso(i + k * 5 + 3) * 0.0016)); g.closePath(); g.fill();
          if (Math.abs(i) < 4 && b > 0.008) { var yt = yb + 0.001 - i * i * 0.0002; g.fillStyle = css(L(0x958b6c)); g.fillRect(X(xd - w * 0.085), Y(yt), w * 0.17 * E, 0.006 * E); }
        }
        nuvem(0, 0.1375, w * 1.1, 0.0036, L(0x0c0809), 0.45); nuvem(-w, 0.124, w * 0.3, 0.006, L(0x0c0809), 0.7); nuvem(w, 0.124, w * 0.3, 0.006, L(0x0c0809), 0.7); g.restore();
        for (i = 0; i < 9; i++) { var xl = (i / 8 - 0.5) * w * 1.5; traco([xl, yb - 0.0035 + Math.abs(xl) * 0.12, xl, yb - 0.006, xl * 0.97, yb - 0.0085 + Math.abs(xl) * 0.14], 0.0006, fundo, 0.5); }
        for (s = -1; s <= 1; s += 2) traco([s * w * 1.1, 0.123, s * w * 1.22, 0.115, s * w * 1.17, 0.104], 0.0016, fundo, 0.45);
        if (op.barba) fios(420, k + 40, function (a, b, c) { var x = (a - 0.5) * 0.14, y = 0.066 + b * 0.09; if (y > 0.11 && Math.abs(x) < w * 1.2 && y < 0.146) return null; return [x, y, (c - 0.5) * 0.002, -0.0035]; }, 0.0007, L(op.pelo || 0x2a2622), 0.5);
        g.restore();
      }
      afogado(0, { olho: 0.0062, sobra: 1, boca: 0.006, larga: 0.0235, magro: 1, roxo: 1, barba: true });
      afogado(1, { olho: 0.0052, torto: true, sobra: 0.5, boca: 0.013, larga: 0.021, magro: 1.5, roxo: 0.8, idade: 1, falha: true, pelo: 0x77756c });
      afogado(2, { olho: 0.0074, sobra: 0.6, boca: 0.017, larga: 0.0205, magro: 0.8, roxo: 0.75, claro: 1.06 });
      afogado(4, { olho: 0.0068, sobra: 0.75, boca: 0.002, larga: 0.0205, magro: 0.6, roxo: 1.15, claro: 1.04, iris: 0x7f9a94 });
      afogado(5, { olho: 0.0045, sobra: 1.4, boca: 0.0095, larga: 0.0255, magro: 1.2, roxo: 0.65, idade: 0.6, iris: 0xa3a58c, pelo: 0x3a3029 });
      // o sobrevivente
      (function () {
        var P = L(K.TOM.pele), s, som = L(0x5e3d2b), barba = L(0x4f3b2f), cab = L(K.TOM.cabelo), fundo = L(0x2a1a12), claro = L(0xcf9d79), verm = L(0xa8634a); quadro(3, P);
        mancha(14, 5, claro, 0.22); mancha(12, 21, L(0x8f5f45), 0.2); nuvem(0, 0.166, 0.017, 0.012, verm, 0.22); nuvem(-0.05, 0.172, 0.024, 0.016, verm, 0.2); nuvem(0.05, 0.172, 0.024, 0.016, verm, 0.2);
        // barba de alguns dias: um tom por baixo e os fios por cima, rala nas bochechas
        nuvem(0, 0.09, 0.07, 0.036, barba, 0.42); nuvem(-0.056, 0.122, 0.026, 0.04, barba, 0.3); nuvem(0.056, 0.122, 0.026, 0.04, barba, 0.3); nuvem(0, 0.1475, 0.027, 0.0068, barba, 0.4);
        fios(1500, 3, function (a, b, c) { var x = (a - 0.5) * 0.152, y = 0.058 + b * 0.112, m = Math.abs(x); if (y > 0.112 && y < 0.1435 && m < 0.029) return null; if (y > 0.155 - 0.02 * Math.max(0, 1 - m / 0.07) || (y > 0.146 && m < 0.05 && m > 0.026) || (y > 0.1535 && m < 0.05)) return null; if (m > 0.03 && m < 0.055 && y > 0.125 && c < 0.6) return null; return [x, y, x * 0.018 + (c - 0.5) * 0.0012, -0.0028]; }, 0.00065, cab, 0.42);
        for (s = -1; s <= 1; s += 2) {
          nuvem(s * 0.031, 0.2135, 0.024, 0.0155, som, 0.4, s * 0.1); nuvem(s * 0.0175, 0.2125, 0.008, 0.011, som, 0.42); nuvem(s * 0.034, 0.1935, 0.019, 0.006, L(0x7a4f45), 0.4); traco([s * 0.02, 0.195, s * 0.034, 0.1865, s * 0.049, 0.196], 0.001, som, 0.4);
          var olho = [s * 0.017, 0.2043, s * 0.03, 0.2148, s * 0.0462, 0.2055, s * 0.032, 0.1985, s * 0.017, 0.2043];
          forma(olho, L(0xb9afa1), 1); g.save(); caminho(olho); g.clip();
          nuvem(s * 0.031, 0.2062, 0.0074, 0.0074, L(0x3a2618), 1); nuvem(s * 0.031, 0.2062, 0.0068, 0.0068, L(0x3f2a1a), 1); nuvem(s * 0.0302, 0.2045, 0.0042, 0.0034, L(0x7a5230), 0.75); nuvem(s * 0.031, 0.2062, 0.0032, 0.0032, L(0x080504), 1); nuvem(s * 0.031, 0.2062, 0.0028, 0.0028, L(0x080504), 1);
          nuvem(s * 0.0178, 0.2043, 0.0042, 0.0036, L(0xa8645a), 0.75); nuvem(s * 0.0455, 0.2055, 0.006, 0.005, L(0x8a6a5c), 0.55); nuvem(s * 0.031, 0.2132, 0.02, 0.0042, fundo, 0.72); nuvem(0.0018 + s * 0.031, 0.2084, 0.0015, 0.0015, L(0xffffff, 2), 1);
          g.restore();
          traco([s * 0.016, 0.2038, s * 0.03, 0.2158, s * 0.0475, 0.2052], 0.0019, fundo, 0.92); traco([s * 0.018, 0.2035, s * 0.032, 0.1975, s * 0.046, 0.2048], 0.0009, L(0x6e4436), 0.85); traco([s * 0.0175, 0.2105, s * 0.031, 0.2208, s * 0.05, 0.2085], 0.0011, som, 0.75);   // dobra da pálpebra
          // sobrancelha em fios: cheia no meio, fina na ponta
          fios(150, 11 + s, function (a, b, c) { var x = 0.0115 + a * 0.0455; return [s * x, 0.2262 + Math.sin(Math.min(1, a * 1.5) * 1.57) * 0.0078 - Math.max(0, a - 0.6) * 0.014 + (b - 0.5) * 0.0068 * (1 - a * 0.65), s * (0.0018 + c * 0.0026), 0.0022 - a * 0.0036]; }, 0.0007, cab, 0.6);
          nuvem(s * 0.0155, 0.172, 0.0065, 0.016, som, 0.22); forma([s * 0.0045, 0.1558, s * 0.0068, 0.1602, s * 0.0115, 0.1575, s * 0.009, 0.1542, s * 0.0045, 0.1558], L(0x24130e), 0.92);
          [0.0065, 0.004, 0.0018].forEach(function (e) { traco([s * 0.0175, 0.164, s * 0.0285, 0.151, s * 0.031, 0.132], e, som, 0.1); });
          for (i = 0; i < 3; i++) traco([s * 0.05, 0.2065 - i * 0.0035, s * 0.056, 0.206 - i * 0.0055, s * 0.062, 0.21 - i * 0.008], 0.0007, som, 0.4);
        }
        forma([-0.0235, 0.1332, -0.009, 0.142, 0, 0.1392, 0.009, 0.142, 0.0235, 0.1332, 0, 0.131, -0.0235, 0.1332], L(0x8a5545), 0.8); forma([-0.0215, 0.1326, 0, 0.1318, 0.0215, 0.1326, 0, 0.1185, -0.0215, 0.1326], L(0xa06a55), 0.75);
        nuvem(0, 0.1262, 0.011, 0.0026, L(0xc58d74), 0.45); traco([-0.0245, 0.1334, -0.01, 0.1318, 0, 0.1332, 0.01, 0.1318, 0.0245, 0.1334], 0.0013, L(0x33180f), 0.9);
        for (i = 0; i < 7; i++) traco([(i - 3) * 0.004, 0.1305, (i - 3) * 0.0042, 0.127, (i - 3) * 0.004, 0.1235], 0.00045, L(0x6d3d30), 0.4);
        for (i = 0; i < 3; i++) traco([-0.04 + i * 0.004, 0.258 + i * 0.0095, 0, 0.2645 + i * 0.0095, 0.038 - i * 0.003, 0.258 + i * 0.0095], 0.0009, som, 0.3); traco([-0.005, 0.226, -0.0065, 0.233, -0.0045, 0.241], 0.001, som, 0.4); traco([0.005, 0.227, 0.006, 0.233, 0.0045, 0.239], 0.001, som, 0.3);
        traco([0.052, 0.165, 0.058, 0.156, 0.0555, 0.146], 0.0015, L(0xdcb094), 0.75); traco([0.0535, 0.1645, 0.0592, 0.156, 0.057, 0.146], 0.0007, som, 0.5);                       // cicatriz antiga na maçã
        nuvem(-0.03, 0.283, 0.02, 0.008, L(0x4d3b2c), 0.3); nuvem(0.045, 0.19, 0.016, 0.006, L(0x4d3b2c), 0.28);   // sujeira da estrada
        g.restore();
      })();
      g.setTransform(1, 0, 0, 1, 0, 0);
      return relevar(cv, g, W, H);
    });
  }
  // A luz de cima presa na forma e o relevo fino no alfa. A escultura é lisa: basta medi-la de 4 em 4 pontos.
  function relevar(cv, g, W, H) {
    var D = g.getImageData(0, 0, cv.width, cv.height).data, N = new Uint8Array(D.length), w = W / 4, h = H / 4, F = [null, null], k, x, y, i, q, LW = cv.width;
    [CARA.rosto, U.CABECA_J.rosto].forEach(function (R, n) {
      var Z = new Float32Array(w * h), B = new Float32Array(w * h), S = new Float32Array(w * h), y, x, a, b, t, m;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) Z[y * w + x] = U.esculpir(R, ((x + 0.5) / w - 0.5) * 0.2, 0.04 + (1 - (y + 0.5) / h) * 0.32);
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) { t = m = 0; for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) if (y + a >= 0 && y + a < h && x + b >= 0 && x + b < w) { t += Z[(y + a) * w + x + b]; m++; } B[y * w + x] = t / m; }
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var s = (Z[Math.min(h - 1, y + 1) * w + x] - Z[Math.max(0, y - 1) * w + x]) / 0.0084, c = (Z[y * w + x] - B[y * w + x]) * 85;     // virado para cima fica claro; o que está numa cova, escuro
        S[y * w + x] = Math.max(0.42, Math.min(1.35, 1 + Math.max(-0.42, Math.min(0.2, s * 0.3)) + Math.max(-0.4, Math.min(0.16, c))));
      }
      F[n] = S;
    });
    for (k = 0; k < ROSTOS[0] * ROSTOS[1]; k++) {
      var S = F[k === 3 ? 1 : 0], x0 = (k % ROSTOS[0]) * W, y0 = Math.floor(k / ROSTOS[0]) * H, l = function (x, y) { var j = ((y0 + Math.max(0, Math.min(H - 1, y))) * LW + x0 + Math.max(0, Math.min(W - 1, x))) * 4; return D[j] * 0.3 + D[j + 1] * 0.6 + D[j + 2] * 0.1; };
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        i = ((y0 + y) * LW + x0 + x) * 4; q = ((cv.height - 1 - y0 - y) * LW + x0 + x) * 4;
        var fx = Math.max(0, Math.min(w - 1.001, (x + 0.5) / 4 - 0.5)), fy = Math.max(0, Math.min(h - 1.001, (y + 0.5) / 4 - 0.5)), ix = fx | 0, iy = fy | 0, j0 = iy * w + ix; fx -= ix; fy -= iy;
        var v = Math.sqrt((S[j0] * (1 - fx) + S[j0 + 1] * fx) * (1 - fy) + (S[j0 + w] * (1 - fx) + S[j0 + w + 1] * fx) * fy);        // a cor já está em raiz
        N[q] = Math.min(255, D[i] * v); N[q + 1] = Math.min(255, D[i + 1] * v); N[q + 2] = Math.min(255, D[i + 2] * v);
        N[q + 3] = Math.max(0, Math.min(255, 128 + (l(x, y) - (l(x - 4, y) + l(x + 4, y) + l(x, y - 4) + l(x, y + 4)) / 4) * 1.6));
      }
    }
    var tx = new THREE.DataTexture(N, cv.width, cv.height, THREE.RGBAFormat, THREE.UnsignedByteType); tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.anisotropy = 4; tx.needsUpdate = true;
    return tx;
  }

  // ── o material ───────────────────────────────────────────────────────────────────────────
  // Entradas (de 41-bonecos): vCorpo = lugar no corpo de pé; vFe = (u, v, zona); vA = tom da zona + semente;
  // vB = tom do que aparece fora do pano de cima + linha d'água; vP = pele + rasgo; vM = manga, barra, calça, gola
  // (na cabeça: rosto, quanto de cabelo, –, –); vS = luz, lama, magreza. `detalhe`: 1 = tudo; 0,5 (de longe) = sem fio nem
  // relevo, que ali já não se veem; 0 (qualidade baixa) = sem trama. Tudo em espaço do corpo: nada nada.
  var PANO = [
    '{',
    '  float zn = floor( vFe.z + 0.5 ), pano = 0.0, pele = 0.0, duro = 0.0, alt = 0.0, borda = 1.0;',
    '  vec3 q = vCorpo, c = vColor.rgb, tomPano = vA.rgb;',
    '  vec4 fi = vec4( 0.55, 0.5, 0.5, 0.0 ), la = vec4( 0.5, 0.5, 0.45, 0.0 );',
    '  if ( detalhe > 0.75 ) fi = texture2D( trama, vFe.xy * 13.8 );',
    '  if ( detalhe > 0.25 ) { la = texture2D( trama, vFe.xy * vec2( 2.3, 1.75 ) + vec2( vA.w * 3.7, vA.w * 9.1 ) ); }',
    '  float irreg = ( la.g - 0.5 ) * 0.16 * vP.w + ( fi.g - 0.5 ) * 0.03 * vP.w;',
    // distância até a beira do pano (+ = coberto), por zona
    '  float d = 1.0;',
    '  if ( zn == 2.0 ) d = vM.x - ( 1.365 - q.y ) + irreg;',
    '  else if ( zn == 1.0 || zn == 3.0 ) {',
    '    float barra = q.y - vM.y + irreg, cos_ = zn == 1.0 ? 0.93 - q.y : q.y - vM.z + irreg;',
    '    float gola = 1.435 - ( q.z > -0.02 ? vM.w * ( 1.0 - min( abs( q.x ) * 9.0 * ( 0.24 / ( vM.w + 0.14 ) ), 1.0 ) ) : 0.0 ) - q.y + irreg * 0.4 + ( vS.w < -8.5 ? 0.06 : 0.0 );',
    '    if ( barra > 0.0 ) { d = min( barra, zn == 1.0 ? gola : 1.0 ); borda = smoothstep( 0.0, 0.004, barra ); if ( zn == 3.0 ) tomPano = vB.rgb; }',
    '    else { d = cos_; if ( zn == 1.0 ) tomPano = vB.rgb; borda = d > 0.0 ? 0.62 + 0.38 * smoothstep( 0.0, 0.022, -barra ) : 1.0; }',
    '    if ( zn == 1.0 && barra < 0.0 && cos_ < 0.0 ) d = max( cos_, barra );',
    '  }',
    '  if ( zn >= 1.0 && zn <= 3.0 ) {',
    '    float furo = ( 0.98 - 0.26 * vP.w - la.g ) * 0.25; d = vP.w > 0.0 ? min( d, furo ) : d;',
    '    float f = max( fwidth( d ), 0.0006 ); pano = smoothstep( -f, f, d ); pele = 1.0 - pano;',
    '  } else if ( zn == 0.0 || zn == 7.0 ) pele = 1.0; else if ( zn == 4.0 ) { pano = 1.0; tomPano = vec3( vS.x ); d = 0.1; } else if ( zn == 8.0 ) { if ( vA.r < 0.0 ) pele = 1.0; else duro = 1.0; } else if ( zn == 5.0 ) duro = 1.0;',
    '  float agua = vB.w + ( la.g - 0.5 ) * 0.12, seco = smoothstep( agua - 0.05, agua + 0.03, q.y ), brilho = 0.35;',
    '  vec3 cp = c * vP.rgb, cr = c * tomPano;',
    // ── pele
    '  if ( pele > 0.0 ) {',
    '    if ( zn == 7.0 ) {',
    '      vec2 f = vFe.xy; if ( pisca > 0.0 ) { float ab = mix( 0.2155, 0.1995, pisca ), p = smoothstep( 0.021, 0.0165, abs( abs( f.x ) - 0.0315 ) ); if ( f.y > ab && f.y < 0.226 ) f.y = mix( f.y, 0.2165 + ( f.y - ab ) * 0.0095 / ( 0.226 - ab ), p ); }',
    '      vec2 uv = clamp( vec2( f.x * 5.0 + 0.5, ( f.y - 0.04 ) * 3.125 ), 0.012, 0.988 ), qd = vec2( mod( vM.x, 3.0 ), 1.0 - floor( vM.x / 3.0 ) );',
    '      vec4 r = texture2D( rostos, ( uv + qd ) * vec2( 1.0 / 3.0, 0.5 ) ); cp = c * mix( r.rgb * r.rgb * 2.2, corPele, smoothstep( 0.07, 0.092, abs( vFe.x ) + max( 0.0, 0.13 - vFe.y ) * 0.7 ) ) * vP.rgb * ( 1.0 - 0.7 * pisca * smoothstep( 0.0016, 0.0006, abs( vFe.y - 0.2003 ) ) * smoothstep( 0.0165, 0.0145, abs( abs( vFe.x ) - 0.0315 ) ) ); alt += ( r.a - 0.5 ) * 0.0024;',
    '    } else if ( zn != 0.0 ) cp *= corPele;',
    '    if ( umido > 0.5 ) {',
    '      float r = smoothstep( 0.52, 0.8, la.g ), v = smoothstep( 0.55, 0.2, la.g ) * 0.55;',
    '      if ( zn != 7.0 ) { cp *= mix( vec3( 1.0 ), vec3( 0.62, 0.5, 0.62 ), r * 0.75 ); cp *= mix( vec3( 1.0 ), vec3( 0.72, 0.82, 0.58 ), v ); cp *= 1.0 - vec3( 0.5, 0.36, 0.28 ) * la.a * 0.7; }',
    '      cp *= mix( vec3( 0.74, 0.8, 0.72 ), vec3( 1.0 ), seco * 0.6 + 0.4 );',
    // costelas e clavícula de quem é seco
    '      if ( zn == 1.0 && vS.z > 0.0 ) { float o = smoothstep( 0.012, 0.05, abs( q.x ) ) * smoothstep( 1.38, 1.3, q.y ) * smoothstep( 1.04, 1.1, q.y ) * vS.z, s = sin( ( q.y + abs( q.x ) * 0.35 ) * 170.0 ); cp *= 1.0 - 0.3 * o * smoothstep( 0.1, -0.9, s ); alt += 0.0035 * o * s; }',
    '      if ( zn == 8.0 && q.z > 0.1 ) cp *= 0.6 + 0.4 * smoothstep( 0.0, 0.004, abs( fract( q.x * 58.0 ) - 0.5 ) * 0.017 );',  // dedos do pé
    '    }',
    // cabelo pintado no couro: some a emenda entre a mecha e a testa
    '    if ( vCorpo.y > 1.5 && zn != 4.0 && ehCabeca > 0.5 ) { float g = q.z / ( length( q.xz ) + 0.001 ), l = 1.527 + 0.095 * smoothstep( -0.5, -0.05, g ) + 0.04 * smoothstep( 0.1, 0.3, g ) + 0.062 * smoothstep( 0.3, 0.72, g ), k = smoothstep( l - 0.004, l + 0.014, q.y + ( fi.g - 0.5 ) * 0.03 ) * vM.y * smoothstep( 0.0835, 0.0815, abs( q.x ) ); float fio = texture2D( trama, vec2( vFe.x * 16.0, q.y * 0.55 ) ).g; cp = mix( cp, vA.rgb * ( 0.2 + 1.5 * fio * fio + 0.3 * fio ), k * 0.92 ); }',
    '    cp *= 0.93 + 0.14 * fi.g; alt += ( fi.g * 0.0009 + la.a * 0.0006 * umido ) * pele; brilho = mix( 0.35, 1.0, umido );',
    '    if ( zn >= 1.0 && zn <= 3.0 ) cp *= 1.0 - 0.55 * smoothstep( -0.022, 0.0, d );',            // sombra do pano na pele
    '  }',
    // ── pano: trama, dobra, bainha, costura
    '  if ( pano > 0.0 ) {',
    '    float aperta = zn == 4.0 ? 0.55 : 1.0;',
    '    cr *= mix( 1.0, 0.76 + 0.46 * la.b, aperta ) * ( 0.89 + 0.2 * fi.r ) * ( 0.88 + 0.24 * la.g );',
    '    alt += ( la.b * 0.0085 * aperta + fi.r * 0.0004 ) * pano;',
    '    if ( zn < 4.0 ) {',
    '      cr *= borda; cr *= 1.0 - 0.32 * smoothstep( 0.0045, 0.0, abs( d - 0.014 ) ) * step( 0.0, d ) * ( 1.0 - 0.7 * vP.w ); cr *= 1.0 + 0.25 * smoothstep( 0.004, 0.0, d ) * vP.w;',
    '      float cz = abs( q.z + ( zn == 1.0 ? 0.004 : 0.0 ) ), costura = smoothstep( 0.0042, 0.0016, cz ) * ( zn == 2.0 ? 0.0 : 1.0 ); cr *= 1.0 - 0.42 * costura; alt -= 0.0016 * costura;',
    '      if ( zn == 3.0 && umido < 0.5 ) { float b = smoothstep( 0.0035, 0.001, abs( cz - 0.009 ) ) * step( 0.35, fract( q.y * 130.0 ) ); cr *= 1.0 + 0.5 * b; }',
    '      if ( zn == 1.0 && barraPerto( q.y, vM.y ) > 0.5 && umido > 0.5 ) cr *= 0.93;',
    // estampa (−vS.w): 1 xadrez, 2 listrada, 3 de botão, 4 faixa no peito, 9 a jaqueta e a calça do jogador. `blusa` = pano de cima
    '      float est = -vS.w, xf = abs( q.x ); bool blusa = zn == 2.0 || q.y > vM.y, frente = q.z > 0.03;',
    '      if ( est > 0.5 && est < 8.5 && blusa ) {',
    '        vec2 g = vec2( vFe.x, q.y ) * ( est < 1.5 ? vec2( 18.4, 17.0 ) : vec2( 18.4, 13.0 ) ), w = clamp( fwidth( g ) * 1.5, 0.04, 0.5 ), s = smoothstep( 0.5 - w, 0.5 + w, abs( fract( g ) - 0.5 ) * 2.0 );',
    '        if ( est < 1.5 ) cr *= ( 0.42 + 0.42 * s.x + 0.42 * s.y ) * ( 1.0 + 0.35 * smoothstep( 0.9, 0.97, abs( fract( g.x ) - 0.5 ) * 2.0 ) );',
    '        else if ( est < 2.5 ) cr = mix( cr * 0.5, mix( cr, vec3( dot( cr, vec3( 0.4 ) ) + 0.1 * vS.x ), 0.55 ) * 1.25, s.y );',
    '        else if ( est > 3.5 ) { float f = zn == 2.0 ? step( 1.24, q.y ) : smoothstep( 0.0, 0.004, 0.045 - abs( q.y - 1.235 ) ); cr = mix( cr, vec3( dot( cr, vec3( 0.42 ) ) + 0.14 * vS.x ), f * 0.85 ); }',
    '        if ( ( est < 1.5 || est > 2.5 && est < 3.5 ) && zn != 2.0 && frente ) {', // carcela, botões e um bolso
    '          cr *= 1.0 - 0.45 * smoothstep( 0.003, 0.001, abs( xf - 0.0135 ) ); float b = length( vec2( q.x, ( fract( q.y * 11.0 ) - 0.5 ) / 11.0 ) ); cr = mix( cr, vec3( 0.34, 0.32, 0.27 ) * vS.x, smoothstep( 0.0058, 0.0044, b ) ); alt += 0.0014 * smoothstep( 0.007, 0.004, b );',
    '          vec2 k = abs( vec2( q.x - 0.072, q.y - 1.2 ) ) - vec2( 0.034, 0.04 ); float r = max( k.x, k.y ); cr *= 1.0 - 0.4 * smoothstep( 0.003, 0.0012, abs( r ) ) - 0.3 * smoothstep( 0.0025, 0.001, abs( q.y - 1.218 ) ) * step( r, 0.0 ); alt += 0.0012 * smoothstep( 0.002, -0.001, r );',
    '        }',
    '      }',
    '      if ( est > 8.5 ) {',
    '        if ( blusa || zn == 1.0 ) {', // pala escura no ombro com vivo claro, cotoveleira, recorte do lado
    '          float l = q.y - ( zn == 2.0 ? 1.285 : 1.292 - 0.05 * smoothstep( 0.06, 0.0, xf ) * step( q.z, 0.0 ) ), c9 = smoothstep( 0.05, 0.045, length( vec2( ( q.y - 1.05 ) * 0.62, q.z + 0.045 ) ) ) * step( 1.5, zn );',
    '          cr *= mix( 1.0, 0.5, max( smoothstep( -0.002, 0.002, l ), c9 ) ); cr = mix( cr, vec3( 0.2, 0.34, 0.4 ) * vS.x, smoothstep( 0.0042, 0.0026, abs( l ) ) * 0.8 ); alt += 0.0012 * smoothstep( -0.002, 0.002, l );',
    '          if ( zn == 1.0 ) { float r = abs( xf - 0.118 + 0.1 * abs( q.y - 1.1 ) ); cr *= 1.0 - 0.4 * smoothstep( 0.003, 0.001, r ); alt -= 0.001 * smoothstep( 0.004, 0.001, r ); }',
    '        } else {', // bolso cargo no lado da coxa, com aba
    '          float s = ( xf - 0.095 ) / 0.085; vec2 k = abs( vec2( q.z - 0.004, q.y - 0.62 ) ) - vec2( 0.046, 0.068 ); float r = max( k.x, k.y ), o = step( 0.35, s ); cr *= 1.0 - o * ( 0.42 * smoothstep( 0.0032, 0.0012, abs( r ) ) + 0.42 * smoothstep( 0.003, 0.001, abs( q.y - 0.652 ) ) * step( r, 0.0 ) ); alt += 0.004 * o * smoothstep( 0.003, -0.003, r ); cr *= 1.0 + 0.16 * o * step( r, 0.0 ) * step( 0.652, q.y );',
    '        }',
    '      }',
    // calça gasta na frente da coxa e no joelho; franzido atrás do joelho e em cima do sapato
    '      if ( zn == 3.0 && !blusa ) { float f = smoothstep( 0.0, 0.05, q.z ), d1 = ( q.y - 0.64 ) / 0.12, d2 = ( q.y - 0.45 ) / 0.05; cr *= 1.0 + 0.32 * f * ( exp( -d1 * d1 ) + 0.8 * exp( -d2 * d2 ) ) * ( 0.5 + la.g ); float z9 = exp( -pow( ( q.y - vM.z - 0.07 ) / 0.05, 2.0 ) ) + 0.7 * exp( -d2 * d2 ) * ( 1.0 - f ); float o = sin( q.y * 150.0 + la.g * 16.0 + la.b * 8.0 + vFe.x * 30.0 ); alt += 0.0026 * z9 * o; cr *= 1.0 - 0.13 * z9 * smoothstep( 0.2, -0.9, o ); }',
    '    }',
    '  }',
    '  if ( duro > 0.0 ) { cr = c * ( zn == 8.0 ? vA.rgb : vec3( vS.x ) ) * ( 0.86 + 0.26 * la.g ) * ( 0.94 + 0.1 * fi.g ); alt += fi.g * 0.0005; brilho = 0.55; }',
    '  if ( zn == 6.0 ) { float s = texture2D( trama, vec2( vFe.x * 16.0, vFe.y * 0.55 ) ).g, s2 = texture2D( trama, vec2( vFe.x * 41.0, vFe.y * 0.9 ) ).g; float fio = mix( s, s2, 0.5 ); cr = mix( c, vec3( 0.95 ), 0.45 * umido ) * vA.rgb * ( 0.36 + 1.05 * fio * fio + 0.45 * fio ); alt += s * 0.004 * detalhe; brilho = mix( 0.5, 1.6, umido ); }',
    // ── água e lodo: encharcado embaixo, a crosta na linha d'água, escorridos, barro nos pés
    '  if ( umido > 0.5 ) {',
    '    if ( zn != 7.0 && zn != 6.0 ) {',
    '      cr *= mix( vec3( 0.56, 0.6, 0.55 ), vec3( 1.0 ), seco ); brilho = mix( brilho, max( brilho, 0.8 ), 1.0 - seco );',
    '      float crosta = exp( -pow( ( q.y - agua ) / 0.018, 2.0 ) ) * ( 0.35 + 0.65 * fi.g ) + 0.4 * exp( -pow( ( q.y - agua - 0.07 ) / 0.01, 2.0 ) ) * la.g, escorre = smoothstep( 0.62, 0.85, texture2D( trama, vec2( vFe.x * 5.0, vFe.y * 0.35 + vA.w ) ).g ) * step( q.y, agua ) * detalhe * smoothstep( 0.35, 0.65, la.b );',
    '      cr = mix( cr, vec3( 0.115, 0.115, 0.06 ) * vS.x, clamp( crosta * 0.6 + escorre * 0.26, 0.0, 0.8 ) ); cp = mix( cp, vec3( 0.115, 0.115, 0.06 ) * vS.x, clamp( crosta * 0.35 + escorre * 0.3, 0.0, 0.6 ) );',
    '    }',
    '  }',
    '  { float l = ( 1.0 - smoothstep( vS.y * 0.35, vS.y, q.y + ( la.g - 0.5 ) * 0.3 * vS.y * 2.0 ) ) * ( zn == 4.0 ? 0.0 : duro > 0.0 ? 0.5 : 1.0 ); vec3 b = vec3( 0.082, 0.054, 0.031 ) * ( 0.8 + 0.7 * fi.g ) * vS.x; cr = mix( cr, b, l * 0.88 ); cp = mix( cp, b, l * 0.8 ); }',
    '  diffuseColor.rgb = pele >= 1.0 ? cp : mix( cr, cp, pele ); molhadoAqui = brilho;',
    // relevo pela derivada da altura, em metros
    '  if ( detalhe > 0.75 ) {',
    '    vec3 sx = dFdx( -vViewPosition ), sy = dFdy( -vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dt = dot( sx, r1 );',
    '    vec2 dh = vec2( dFdx( alt ), dFdy( alt ) ); float perto = clamp( 3.2 - length( fwidth( vFe.xy ) ) * 260.0, 0.0, 1.0 ); vec3 g = sign( dt ) * ( dh.x * r1 + dh.y * r2 ) * perto;',
    '    float ld = abs( dt ), lg = length( g ); if ( lg > ld * 0.9 ) g *= ld * 0.9 / lg; normal = normalize( ld * normal - g + 1e-12 * normal );',
    '  }',
    '}'].join('\n');
  // Roupa escura à sombra vira mancha preta com o Lambert puro: soma um mínimo de luz, um contorno de céu (onde a
  // superfície vira de lado) e, no que está molhado, o brilho do sol e do céu.
  var LUZ = ['{',
    '  vec3 olhar = normalize( vViewPosition ), alto = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;',
    '  float beira = 1.0 - clamp( dot( normal, olhar ), 0.0, 1.0 ), ceu = dot( normal, alto ) * 0.5 + 0.5, m = molhadoAqui * ( 0.3 + 0.7 * umido );',
    '  beira *= beira; beira *= beira * 0.6 + 0.4;',
    '  totalEmissiveRadiance += ( diffuseColor.rgb * 0.16 + vec3( 0.006, 0.008, 0.010 ) ) * ( 0.55 + 0.45 * ceu );',
    '  totalEmissiveRadiance += vec3( 0.36, 0.44, 0.52 ) * beira * ceu * ( 0.10 + 0.12 * m );',
    '#if NUM_DIR_LIGHTS > 0',
    '  float r = max( dot( normal, normalize( olhar + directionalLights[ 0 ].direction ) ), 0.0 ), r2 = r * r; r2 *= r2; r2 *= r2; r2 *= r2; float r3 = r2 * r2; r3 *= r3;',
    '  totalEmissiveRadiance += vec3( 1.0, 0.86, 0.66 ) * ( r2 * 0.10 + r3 * 0.22 ) * m * ( 0.25 + dot( diffuseColor.rgb, vec3( 0.7 ) ) );',
    '#endif', '}'].join('\n');
  var DECLARA = ['uniform sampler2D trama, rostos;', 'uniform float umido, detalhe, pisca; uniform vec3 corPele;', 'varying vec3 vCorpo, vFe; flat varying vec4 vA, vB, vP, vM; flat varying vec4 vS;', 'float molhadoAqui = 0.0;', '#define ehCabeca vS.w', 'float barraPerto( float y, float b ) { return step( b, y ) * step( y, b + 0.03 ); }'].join('\n');
  Malhas.pisca = { value: 0 };                            // pálpebra de quem está vivo, 0..1 (os Afogados não piscam)
  Malhas.materialDePersonagem = function (sh, umido, detalhe) {
    var p = rgb(T.pele); if (!umido) p = rgb(K.TOM.pele);
    sh.uniforms.umido = { value: umido || 0 }; sh.uniforms.pisca = umido ? { value: 0 } : Malhas.pisca; sh.uniforms.detalhe = detalhe; sh.uniforms.trama = { value: trama() }; sh.uniforms.rostos = { value: rostos() }; sh.uniforms.corPele = { value: new THREE.Vector3(p[0], p[1], p[2]) };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + DECLARA)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + PANO)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LUZ);
  };
})();
