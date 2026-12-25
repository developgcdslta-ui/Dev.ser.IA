// O que se come, bebe e usa, na mão: a forma de cada item e o caminho das duas mãos enquanto isso.
// Quem desenha é 56-armas.js, em 1ª e em 3ª pessoa; quem escolhe o gesto é 50-jogador.js.
//
// Item em pé na origem, que é o eixo da mão `Copo` (o raio diz quanto os dedos abrem) ou o meio da `Palma`.
// Caminho = [t, x, y, z, rx, ry, rz, t, ...] no espaço da câmera, t de 0 a 1; a boca de quem joga fica logo abaixo da tela.
var Coisas = (function () {
  var K, cache = Object.create(null);
  // modo: que gesto; forma: que malha; raio: da mão em volta; cor, cor2: rótulo e conteúdo; dura: segundos do gesto
  var TABELA = {
    'lata-de-feijao': { modo: 'colher', forma: 'lata', raio: 0.034, cor: 0x9a3f28, cor2: 0x4a2418 }, 'lata-de-milho': { modo: 'colher', forma: 'lata', raio: 0.034, cor: 0x557f3d, cor2: 0xd9b13c },
    'lata-de-sardinha': { modo: 'colher', forma: 'sardinha', palma: 1, cor: 0x46738a, cor2: 0x8a969a }, 'mandioca-cozida': { modo: 'colher', forma: 'tigela', palma: 1, sobe: 0.012, cor: 0xbdb59c, cor2: 0xe6d7a2 },
    'prato-de-arroz-e-feijao': { modo: 'colher', forma: 'prato', palma: 1, sobe: 0.034, cor: 0xc9c3ae, cor2: 0xe9e2cc }, 'sopa-quente': { modo: 'colher', forma: 'tigela', palma: 1, sobe: 0.012, cor: 0xbdb59c, cor2: 0xb5601f },
    biscoito: { modo: 'beliscar', forma: 'pacote', raio: 0.028, cor: 0xc47a2c, cor2: 0xd9b67c, pega: 'bolacha', vezes: 2 },
    rapadura: { modo: 'comer', forma: 'tijolo', raio: 0.024, cor: 0x8a5426, cor2: 0xa8703a }, 'carne-seca': { modo: 'comer', forma: 'tira', raio: 0.02, cor: 0x6e2b1d, cor2: 0xa86a52 },
    manga: { modo: 'comer', forma: 'manga', raio: 0.036, cor: 0xd08f2a, cor2: 0xe9b33e }, mandioca: { modo: 'comer', forma: 'raiz', raio: 0.026, cor: 0x6a4a30, cor2: 0xe6dcc2 },
    'agua-limpa': { modo: 'beber', forma: 'garrafa', raio: 0.031, cor: 0x4d93b4, cor2: 0x2f6f95, tampa: 0x2b6d96 }, 'agua-suja': { modo: 'beber', forma: 'garrafa', raio: 0.031, cor: 0x6e5d30, cor2: 0x5c5a3a, tampa: 0x54543c },
    'soro-caseiro': { modo: 'beber', forma: 'garrafa', raio: 0.031, cor: 0xb9c6b9, cor2: 0xb04f38, tampa: 0xb04f38 }, 'agua-de-coco': { modo: 'beber', forma: 'coco', raio: 0.052, cor: 0x5f8a3b, cor2: 0xe9e0c4 },
    'remedio-estomago': { modo: 'beber', forma: 'vidro', raio: 0.022, cor: 0x6b4420, cor2: 0xdccfa8, tampa: 0xd9d4c2, curto: 1 },
    analgesico: { modo: 'engolir', forma: 'cartela', cor: 0x54779c, cor2: 0xc9ccc2, pega: 'comprimido', vezes: 1 }, antibiotico: { modo: 'engolir', forma: 'cartela', cor: 0xad4c35, cor2: 0xc9ccc2, pega: 'comprimido', vezes: 1 },
    adrenalina: { modo: 'injetar', forma: 'injetor', raio: 0.02, cor: 0xcf7d1c, cor2: 0xdde1d5 },
    atadura: { modo: 'enfaixar', forma: 'rolo', cor: 0xe9e1ca, cor2: 0xcfc5a8 }, 'kit-medico': { modo: 'enfaixar', forma: 'rolo', cor: 0xe9e1ca, cor2: 0xcfc5a8 },
    tala: { modo: 'enfaixar', forma: 'rolo', cor: 0xe9e1ca, cor2: 0xcfc5a8, tala: 1 }, 'pomada-de-ervas': { modo: 'enfaixar', forma: 'pote', passa: 1, cor: 0x7f8f52, cor2: 0xcfcab4 },
  };
  var DURA = { colher: 2.8, beliscar: 2.2, comer: 2.4, beber: 2, engolir: 1.3, injetar: 1.1, enfaixar: 1.8 };

  // ── formas ───────────────────────────────────────────────────────────────────────────────
  // `n`: quanto já se comeu ou bebeu (0 inteiro .. 3 quase nada)
  /** O lado de dentro de um vaso: as mesmas faces do torno, viradas para o eixo, e um fundo da última cor. */
  function oco(o, lados, aneis, sem) {
    var de = o.p.length, n = aneis.length - 1, f = aneis[n], x = f[1], i, q, t;
    K.torno(o, 'y', lados, aneis, { tampas: 0, suave: 0.9, miolo: [x, (aneis[0][0] + f[0]) / 2, 0] });
    for (i = de; i < o.p.length; i += 9) for (q = 0; q < 3; q++) {
      t = o.p[i + 3 + q]; o.p[i + 3 + q] = o.p[i + 6 + q]; o.p[i + 6 + q] = t; o.n[i + q] = -o.n[i + q];
      t = -o.n[i + 3 + q]; o.n[i + 3 + q] = -o.n[i + 6 + q]; o.n[i + 6 + q] = t; t = o.c[i + 3 + q]; o.c[i + 3 + q] = o.c[i + 6 + q]; o.c[i + 6 + q] = t;
    }
    if (!sem) K.torno(o, 'y', lados, [[f[0] - 0.002, x, 0, f[3], f[4], f[5], f[6]], [f[0], x, 0, f[3], f[4], f[5], f[6]]], { tampas: 2 });
  }
  var METAL = 0x9aa2a4, METAL2 = 0x7b8488, FORMAS = {
    lata: function (o, I, n) {
      var R = I.raio, x = R - 0.02, a = Math.PI / 12;
      K.torno(o, 'y', 14, [[-0.05, x, 0, R * 0.94, R * 0.94, METAL2], [-0.047, x, 0, R, R, METAL], [-0.043, x, 0, R * 0.965, R * 0.965, I.cor], [-0.012, x, 0, R * 0.965, R * 0.965, 0xe2dcc6], [0.012, x, 0, R * 0.965, R * 0.965, I.cor], [0.043, x, 0, R * 0.965, R * 0.965, METAL], [0.047, x, 0, R, R, METAL], [0.05, x, 0, R * 0.95, R * 0.95, METAL2]], { suave: 0.8, tampas: 1 });
      oco(o, 14, [[0.05, x, 0, R * 0.95, R * 0.95, METAL2], [0.03 - n * 0.018, x, 0, R * 0.93, R * 0.93, 0x5b6265]]);   // por dentro
      for (var i = 0; i < 3; i++) K.bolha(o, x + Math.cos(i * 2.1) * R * 0.35, 0.03 - n * 0.018, Math.sin(i * 2.1) * R * 0.35, R * 0.62, 0.008, R * 0.62, 7, I.cor2, 0.3, i);
      K.torno(o, 'z', 12, [[-R * 0.9 - 0.004, x, 0.05 + R * 0.75, R * 0.88, R * 0.8, METAL], [-R * 0.9, x, 0.05 + R * 0.72, R * 0.9, R * 0.82, METAL2]], { giro: a });        // a tampa dobrada para trás
    },
    sardinha: function (o, I, n) {
      K.torno(o, 'y', 14, [[0, 0, 0, 0.034, 0.048, METAL2, 3.4], [0.004, 0, 0, 0.038, 0.052, I.cor, 3.4], [0.021, 0, 0, 0.038, 0.052, METAL, 3.4], [0.025, 0, 0, 0.0395, 0.0535, METAL, 3.4]], { suave: 0.7, tampas: 1 });
      oco(o, 14, [[0.025, 0, 0, 0.0395, 0.0535, METAL, 3.4], [0.012, 0, 0, 0.035, 0.049, 0x6b5a34, 3.4]]);
      for (var i = n; i < 4; i++) K.bolha(o, -0.0225 + i * 0.015, 0.016, 0, 0.0085, 0.007, 0.04, 7, i % 2 ? 0x8f9a9c : 0x76848a, 0.12, i);
      K.galho(o, [[0, 0.024, -0.052, 0.004], [0, 0.036, -0.062, 0.006], [0, 0.05, -0.058, 0.006]], 7, METAL, { tampas: 3 });                                                    // a tampa enrolada
    },
    tigela: function (o, I, n) {
      K.torno(o, 'y', 14, [[0, 0, 0, 0.026, 0.026, I.cor], [0.008, 0, 0, 0.034, 0.034, I.cor], [0.03, 0, 0, 0.055, 0.055, I.cor], [0.05, 0, 0, 0.062, 0.062, I.cor]], { suave: 1, tampas: 1 });
      oco(o, 14, [[0.05, 0, 0, 0.062, 0.062, I.cor], [0.042 - n * 0.008, 0, 0, 0.058 - n * 0.004, 0.058 - n * 0.004, I.cor2]]);
      for (var i = 0; i < 4 - n; i++) K.bolha(o, Math.cos(i * 1.9) * 0.028, 0.043 - n * 0.008, Math.sin(i * 1.9) * 0.028, 0.011, 0.006, 0.009, 6, i % 2 ? 0x7d8f3c : 0xd8b26a, 0.3, i);
    },
    prato: function (o, I, n) {
      K.torno(o, 'y', 16, [[0, 0, 0, 0.045, 0.045, I.cor], [0.006, 0, 0, 0.05, 0.05, I.cor], [0.018, 0, 0, 0.086, 0.086, I.cor], [0.021, 0, 0, 0.086, 0.086, 0xdcd6c2]], { suave: 0.9, tampas: 1 });
      oco(o, 16, [[0.021, 0, 0, 0.086, 0.086, 0xdcd6c2], [0.009, 0, 0, 0.056, 0.056, 0xc4bda6]]);
      if (n < 3) K.bolha(o, -0.02, 0.012, 0, 0.034, 0.03 - n * 0.008, 0.044, 9, I.cor2, 0.16, 2);
      K.bolha(o, 0.024, 0.01, 0.002, 0.03, 0.02 - n * 0.005, 0.042, 9, 0x5a2b1f, 0.16, 5);
    },
    pacote: function (o, I, n) {
      var R = I.raio, x = R - 0.02, t = 0.06 - n * 0.012, i;
      K.torno(o, 'y', 12, [[-0.075, x, 0, R * 0.5, R * 0.5, I.cor], [-0.07, x, 0, R, R, I.cor], [-0.02, x, 0, R, R, 0xe9ddb8], [0.012, x, 0, R, R, I.cor], [0.045, x, 0, R * 1.02, R * 1.02, I.cor], [0.062, x, 0, R * 1.12, R * 1.02, I.cor]], { suave: 0.9, tampas: 1, ajustar: function (a, k, p) { if (a === 5) p[1] += (k % 3 - 1) * 0.006; } });
      oco(o, 12, [[0.06, x, 0, R * 1.1, R, 0xb9bfbd], [t - 0.03, x, 0, R * 0.95, R * 0.95, 0x8f9694]]);
      for (i = 0; i < 3; i++) K.cil(o, x + (i - 1) * 0.0012, t - 0.03 + i * 0.0075, 0, R * 0.9, R * 0.9, 0.0062, 11, i % 2 ? 0xc79a5c : I.cor2, 'y');
    },
    bolacha: function (o, I) { K.cil(o, 0, -0.0035, -0.012, 0.025, 0.025, 0.007, 12, 0xd9b67c, 'y'); for (var i = 0; i < 5; i++) K.cil(o, Math.cos(i * 1.26) * 0.013, 0.003, -0.012 + Math.sin(i * 1.26) * 0.013, 0.002, 0.002, 0.001, 5, 0x8a5f30, 'y'); },
    tijolo: function (o, I, n) {
      var x = I.raio - 0.02, y = 0.055 - n * 0.026;
      K.chanfrada(o, x - 0.021, -0.055, -0.03, x + 0.021, y, 0.03, 0.005, I.cor, I.cor2);
      if (n) for (var i = 0; i < 3; i++) K.bolha(o, x, y, -0.02 + i * 0.02, 0.02, 0.006, 0.011, 6, I.cor2, 0.4, i + n);                                              // a mordida
      else { K.cl(o, x - 0.0213, -0.02, -0.0302, x + 0.0213, -0.018, 0.0302, 0x6d3f1b); K.cl(o, x - 0.0213, 0.018, -0.0302, x + 0.0213, 0.02, 0.0302, 0x6d3f1b); }
    },
    tira: function (o, I, n) {
      var y = 0.085 - n * 0.032, P = [], i; for (i = 0; i <= 6; i++) { var t = i / 6, a = -0.075 + (y + 0.075) * t; P.push([a, Math.sin(a * 55) * 0.006, Math.cos(a * 38) * 0.005, 0.007 + 0.002 * Math.sin(a * 90), 0.021 + 0.005 * Math.sin(a * 70 + 1), i % 2 ? I.cor : 0x7d3424, 2.6]); }
      K.torno(o, 'y', 8, P, { suave: 0.7, tampas: 3 }); for (i = 0; i < 4 - n; i++) K.galho(o, [[0.009, -0.05 + i * 0.03, -0.014, 0.0014], [0.0105, -0.038 + i * 0.03, 0, 0.002], [0.009, -0.045 + i * 0.03, 0.014, 0.0012]], 4, I.cor2, {});
    },
    manga: function (o, I, n) {
      var x = I.raio - 0.02, y = 0.052 - n * 0.022, A = [], i; for (i = 0; i <= 6; i++) { var a = -0.05 + (y + 0.05) * i / 6, r = I.raio * Math.sqrt(Math.max(0.02, 1 - Math.pow((a + 0.002) / 0.054, 2))); A.push([a, x + a * 0.12, 0, r, r * 0.88, a > 0.012 ? 0xb8502a : a > -0.012 ? 0xc8752a : I.cor]); }
      K.torno(o, 'y', 11, A, { suave: 1.3, tampas: 3 });
      if (n) K.bolha(o, x + y * 0.12, y, 0, I.raio * 0.82, 0.007, I.raio * 0.72, 8, I.cor2, 0.35, n); else { K.galho(o, [[x + 0.006, 0.05, 0, 0.003], [x + 0.01, 0.064, 0.003, 0.0022]], 5, 0x5a4a2a, { tampas: 2 }); }
    },
    raiz: function (o, I, n) {
      var x = I.raio - 0.02, y = 0.08 - n * 0.032, A = [], i; for (i = 0; i <= 5; i++) { var t = i / 5, a = -0.1 + (y + 0.1) * t, r = 0.026 * (0.55 + 0.45 * Math.sin(Math.min(1, (a + 0.115) / 0.12) * 1.57)); A.push([a, x + 0.004 * Math.sin(a * 40), 0, r, r, i % 2 ? I.cor : 0x5c3f28]); }
      K.torno(o, 'y', 10, A, { suave: 0.8, tampas: 1 }); K.bolha(o, x, y, 0, 0.0245, 0.006, 0.0245, 9, I.cor2, n ? 0.35 : 0.08, n);
    },
    garrafa: function (o, I, n) {
      var R = I.raio, x = R - 0.02, claro = 0xa9bcc0, nivel = [0.052, 0.03, -0.01, -0.05][n], A = [[-0.092, 0.84, I.cor], [-0.086, 1, I.cor], [-0.05, 1, I.cor], [-0.046, 0.93, I.cor], [-0.04, 1, I.cor], [-0.03, 1.012, 0xdfe3da], [0.018, 1.012, I.cor], [0.03, 1, I.cor], [0.034, 0.93, I.cor], [0.04, 1, I.cor], [0.062, 0.86, I.cor], [0.082, 0.46, I.cor], [0.092, 0.41, claro], [0.104, 0.41, claro]], i;
      K.torno(o, 'y', 12, A.map(function (a) { return [a[0], x, 0, R * a[1], R * a[1], a[2] === I.cor && a[0] >= nivel ? claro : a[2]]; }), { suave: 0.9, tampas: 1 });
      oco(o, 12, [[0.104, x, 0, R * 0.41, R * 0.41, claro], [0.085, x, 0, R * 0.34, R * 0.34, 0x5f7075]]);
      K.torno(o, 'y', 12, [[-0.018, x, 0, R * 1.02, R * 1.02, I.cor2], [0.006, x, 0, R * 1.02, R * 1.02, I.cor2]], { tampas: 0, suave: 0.9 });                                    // a faixa do rótulo
    },
    vidro: function (o, I, n) {
      var R = I.raio, x = R - 0.02; K.torno(o, 'y', 11, [[-0.05, x, 0, R * 0.9, R * 0.9, I.cor], [-0.046, x, 0, R, R, I.cor], [0.024, x, 0, R, R, I.cor], [0.036, x, 0, R * 0.56, R * 0.56, I.cor], [0.05, x, 0, R * 0.52, R * 0.52, 0x4c2f16]], { suave: 0.9 });
      K.torno(o, 'y', 11, [[-0.034, x, 0, R * 1.02, R * 1.02, I.cor2], [0.01, x, 0, R * 1.02, R * 1.02, I.cor2]], { tampas: 0, suave: 0.9 }); K.torno(o, 'y', 11, [[-0.016, x, 0, R * 1.03, R * 1.03, 0x8d6a3c], [-0.008, x, 0, R * 1.03, R * 1.03, 0x8d6a3c]], { tampas: 0, suave: 0.9 });
    },
    coco: function (o, I, n) {
      var R = I.raio, x = R - 0.02; K.torno(o, 'y', 12, [[-0.055, x, 0, R * 0.42, R * 0.42, 0x4e7331], [-0.04, x, 0, R * 0.82, R * 0.82, I.cor], [0, x, 0, R, R, I.cor], [0.03, x, 0, R * 0.84, R * 0.84, 0x7aa04c], [0.05, x, 0, R * 0.56, R * 0.56, I.cor2]], { suave: 1.1, tampas: 1 });
      K.torno(o, 'y', 12, [[0.0495, x, 0, R * 0.56, R * 0.56, I.cor2], [0.052, x, 0, R * 0.28, R * 0.28, 0xd4cbad]], { tampas: 0 }); oco(o, 12, [[0.052, x, 0, R * 0.28, R * 0.28, 0xd4cbad], [0.04, x, 0, R * 0.24, R * 0.24, 0x9db5b2]]);
      K.galho(o, [[x + 0.006, 0.035, 0.002, 0.0034], [x, 0.085, 0.012, 0.0034], [x - 0.004, 0.105, 0.03, 0.0034]], 6, 0xb8402f, { tampas: 2 });
    },
    cartela: function (o, I, n) {                             // entre o polegar e os dedos, em pé
      K.cl(o, -0.026, -0.012, -0.002, 0.026, 0.072, 0, I.cor2); K.cl(o, -0.026, 0.056, -0.0026, 0.026, 0.072, 0.0006, I.cor);
      for (var i = 0; i < 8; i++) { if (n && i === 7) { K.cil(o, 0.012, 0.0465, 0.0004, 0.007, 0.007, 0.0006, 8, 0x4b4f4c, 'z'); continue; } K.cil(o, (i % 2 ? 0.012 : -0.012), 0.0015 + Math.floor(i / 2) * 0.015, 0, 0.0066, 0.0048, 0.0038, 9, 0xe6e4d8, 'z'); }
    },
    comprimido: function (o) { K.bolha(o, 0, 0, -0.004, 0.0072, 0.0044, 0.0044, 8, 0xeceadf, 0, 1); },
    injetor: function (o, I) { K.torno(o, 'y', 10, [[-0.072, 0, 0, 0.0032, 0.0032, 0x23211e], [-0.066, 0, 0, 0.0085, 0.0085, 0x23211e], [-0.058, 0, 0, 0.0145, 0.0145, I.cor], [-0.016, 0, 0, 0.0148, 0.0148, I.cor2], [0.05, 0, 0, 0.0145, 0.0145, 0x54606a], [0.062, 0, 0, 0.0125, 0.0125, 0x54606a]], { suave: 0.8 }); },
    rolo: function (o, I) {                                    // deitado ao longo de X, entre os dedos
      K.torno(o, 'x', 13, [[-0.026, 0, -0.018, 0.019, 0.019, I.cor], [-0.026, 0, -0.018, 0.023, 0.023, I.cor], [0.026, 0, -0.018, 0.023, 0.023, I.cor2], [0.0262, 0, -0.018, 0.012, 0.012, 0x8d8468]], { suave: 0.8 });
    },
    pote: function (o, I) { K.torno(o, 'y', 12, [[0, 0, 0, 0.026, 0.026, I.cor], [0.003, 0, 0, 0.028, 0.028, I.cor], [0.028, 0, 0, 0.028, 0.028, I.cor2], [0.034, 0, 0, 0.03, 0.03, I.cor2]], { suave: 0.8 }); },
    tampinha: function (o, I) { var q = I.curto ? 0.9 : 1; K.torno(o, 'y', 10, [[-0.007, 0, 0, 0.0145 * q, 0.0145 * q, I.tampa], [0.007, 0, 0, 0.0142 * q, 0.0142 * q, I.tampa], [0.0085, 0, 0, 0.012 * q, 0.012 * q, I.tampa]], { suave: 0.7 }); },
    // a colher aponta para (−0,045, −0,05, −0,085) a partir dos dedos: COLHER é a ponta
    colher: function (o, I, n) {
      K.galho(o, [[0.026, 0.03, 0.05, 0.0034], [0, 0, 0, 0.0028], [-0.03, -0.034, -0.057, 0.0024]], 6, METAL, { tampas: 1, suave: 0.9 });
      o.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.25, 0.48, 0.1, 'YXZ')).setPosition(-0.041, -0.0465, -0.078); K.torno(o, 'y', 9, [[-0.006, 0, 0, 0.005, 0.008, METAL2], [-0.002, 0, 0, 0.0125, 0.019, METAL], [0.0005, 0, 0, 0.0135, 0.0205, METAL]], { suave: 0.9, tampas: 1 });
      if (!n) K.bolha(o, 0, 0, 0, 0.0115, 0.0055, 0.0175, 7, I.cor2, 0.25, 3); o.m = null;
    },
    // as voltas no antebraço, ao longo do Z da manga (56): 9 anéis, na ordem em que aparecem
    voltas: function (o, I) {
      var i, z, r; if (I.tala) for (i = -1; i <= 1; i += 2) K.cl(o, i * 0.038 - 0.006, -0.012, 0.03, i * 0.038 + 0.006, 0.012, 0.3, i < 0 ? 0xa87f52 : 0x966f45);
      for (i = 0; i < 9; i++) { z = 0.055 + i * 0.019; r = 0.0435 + z * 0.018 + (I.passa ? 0 : i % 2) * 0.0012 + (I.tala ? 0.003 : I.passa ? -0.0015 : 0); K.torno(o, 'z', 12, [[z - 0.013, 0, 0, r - 0.004, r - 0.004, I.passa ? 0x8f9468 : I.cor2], [z - 0.01, 0, 0, r, r, I.passa ? 0xa6a981 : I.cor], [z + 0.012, 0, 0, r, r, I.passa ? 0x9ea27a : I.cor], [z + 0.0145, 0, 0, r - 0.004, r - 0.004, I.passa ? 0x8f9468 : I.cor2]], { tampas: 0, suave: 0.8, giro: I.passa ? 0 : i * 0.3, arco: I.passa ? [i % 3 ? 1 : 2, 5 + i % 2] : null, ajustar: function (a, k, p) { p[2] += Math.sin(k * 1.05 + 0.6) * (I.passa ? 0.002 : 0.006); } }); }
    },
  };
  var COLHER = [-0.041, -0.044, -0.08], VOLTAS = 9;
  /** A malha de `forma` no jeito do item `id`, no passo `n`. Nasce na primeira vez que se pede. */
  function malha(id, forma, n) {
    if (forma === 'cartela' && n > 1) n = 1;
    var I = TABELA[id], ch = id + '|' + forma + '|' + (n || 0);
    if (!I || !FORMAS[forma]) return null;
    if (cache[ch]) return cache[ch];
    K = Malhas.kit; var o = new K.Obra(); o.variacao = 0.03; FORMAS[forma](o, I, n || 0);
    K.acabar(o, { tom: 0.05, escala: 0.03 });
    return (cache[ch] = K.geometria(o));
  }
  /** Uma malha por quadro, enquanto a arma ainda desce: nenhuma nasce de repente no meio do gesto. */
  function preparar(id) {
    var I = TABELA[id], k, i; if (!I) return;
    var L = [[I.forma, 0], I.modo === 'colher' ? ['colher', 0] : I.modo === 'enfaixar' ? ['voltas', 0] : I.tampa ? ['tampinha', 0] : I.pega ? [I.pega, 0] : null, I.modo === 'colher' ? ['colher', 1] : null];
    for (i = 1; i <= CAMINHO[I.modo].passo.length; i++) L.push([I.forma, i]);
    for (i = 0; i < L.length; i++) { if (!L[i]) continue; k = L[i][1]; if (!cache[id + '|' + L[i][0] + '|' + k]) { malha(id, L[i][0], k); return; } }
  }
  /** De que é esta geometria (id|forma|passo), para os testes. */
  function qual(g) { for (var k in cache) if (cache[k] === g) return k; return ''; }
  function item(id) { return TABELA[id] || null; }
  function largar() { for (var k in cache) cache[k].dispose(); cache = Object.create(null); }

  // ── os caminhos ──────────────────────────────────────────────────────────────────────────
  // e = esquerda (quem segura o item), d = direita. `passo`: quando o item muda de cara.
  var CAMINHO = {
    comer: { e: [0, -0.09, -0.13, -0.42, 0.25, 0.2, 0.1, 0.12, -0.08, -0.115, -0.41, 0.3, 0.2, 0.1, 0.24, -0.02, -0.15, -0.27, 0.8, 0.1, 0, 0.32, -0.017, -0.156, -0.26, 0.72, 0.05, 0.12, 0.42, -0.075, -0.115, -0.4, 0.3, 0.25, 0.1, 0.54, -0.02, -0.155, -0.27, 0.8, 0.1, 0, 0.62, -0.017, -0.16, -0.26, 0.72, 0.05, -0.12, 0.72, -0.075, -0.12, -0.4, 0.3, 0.2, 0.1, 0.83, -0.02, -0.16, -0.265, 0.8, 0.1, 0, 0.9, -0.025, -0.175, -0.26, 0.7, 0.05, 0.1, 1, -0.09, -0.2, -0.38, 0.4, 0.2, 0.1], passo: [0.31, 0.61, 0.89] },
    beber: { e: [0, -0.09, -0.12, -0.42, 0.12, 0.2, 0.08, 0.2, -0.07, -0.11, -0.4, 0.18, 0.15, 0.06, 0.36, -0.03, -0.12, -0.32, 0.95, 0.05, 0.05, 0.46, -0.015, -0.098, -0.29, 1.5, 0, 0.02, 0.6, -0.015, -0.09, -0.285, 1.7, 0, -0.02, 0.76, -0.015, -0.082, -0.28, 1.88, 0, 0.02, 0.86, -0.03, -0.12, -0.32, 1.0, 0.05, 0.03, 1, -0.09, -0.15, -0.4, 0.2, 0.2, 0.08], passo: [0.5, 0.62, 0.74], tampa: 0.17, abre: [0.02, 0.17] },
    colher: { e: [0, -0.075, -0.145, -0.4, 0.34, 0.1, 0.02, 0.5, -0.07, -0.14, -0.395, 0.38, 0.14, 0.03, 1, -0.075, -0.15, -0.4, 0.34, 0.1, 0.02], vezes: 3, passo: [0.07, 0.4, 0.735] },
    beliscar: { e: [0, -0.08, -0.14, -0.4, 0.36, 0.1, 0.05, 0.5, -0.075, -0.135, -0.395, 0.4, 0.14, 0.05, 1, -0.08, -0.145, -0.4, 0.36, 0.1, 0.05], vezes: 2, passo: [0.08, 0.57] },
    engolir: { e: [0, -0.06, -0.13, -0.38, -0.05, 0.15, 0, 0.4, -0.055, -0.12, -0.375, 0, 0.1, 0, 0.6, -0.075, -0.14, -0.385, 0, 0.2, 0.1, 1, -0.1, -0.22, -0.4, -0.1, 0.2, 0.1], passo: [0.3] },
    injetar: { e: [0, -0.07, -0.1, -0.4, 0.1, 0.2, 0.05, 0.28, -0.07, -0.075, -0.4, 0.25, 0.2, 0.05, 0.42, -0.07, -0.185, -0.36, -0.15, 0.1, 0, 0.5, -0.07, -0.17, -0.36, -0.15, 0.1, 0, 0.75, -0.07, -0.178, -0.36, -0.15, 0.1, 0.02, 1, -0.08, -0.14, -0.4, 0.1, 0.2, 0.05], passo: [] },
    'beber-agua': { e: [0, -0.045, -0.24, -0.36, -0.3, -0.25, 0, 1, -0.045, -0.24, -0.36, -0.3, -0.25, 0], passo: [] },
    vasculhar: { e: [0, -0.1, -0.2, -0.4, 0, 0, 0, 1, -0.1, -0.2, -0.4, 0, 0, 0], passo: [] },
    enfaixar: { e: [0, -0.1, -0.2, -0.4, 0, 0, 0, 1, -0.1, -0.2, -0.4, 0, 0, 0], passo: [] },
  };
  /** O gesto do item e quanto dura. Sem malha própria, o gesto antigo de cada tipo. */
  function gesto(id, tipo) { var I = TABELA[id], m = I ? I.modo : tipo === 'beber' ? 'beber' : tipo === 'curar' ? 'engolir' : 'comer'; return { nome: m, dura: DURA[m] * (I && I.curto ? 0.7 : 1) }; }

  Sistemas.registrar({ nome: 'coisas', ordem: 15, descartar: largar });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.coisas = { ids: function () { return Object.keys(TABELA); }, item: item, malha: malha, gesto: gesto };
  return { item: item, malha: malha, preparar: preparar, gesto: gesto, qual: qual, CAMINHO: CAMINHO, COLHER: COLHER, VOLTAS: VOLTAS };
})();
