// Malhas · Afogado: a forma, a roupa e as PEÇAS TROCÁVEIS de quem a água levou.
//
//   Malhas.partes('afogado')            as mesmas 10 partes e medidas do sobrevivente (BONECO), com `trocas`
//   Malhas.aparencias('afogado', tipo)  tons por parte: a roupa de cada tipo (sem tipo = andarilho)
//   Malhas.pecasDoAfogado(tipo, n)      número das peças do enésimo daquele tipo, para `Bonecos.vestir`
//   Malhas.formaDoAfogado(tipo)         [largura, altura, fundo] do corpo, vezes a `escala` dos dados
//   Malhas.luzDePersonagem(shader)      luz mínima, contorno de céu e brilho molhado (material dos Bonecos)
//
// PEÇAS TROCÁVEIS. A geometria tem dois lugares reservados: um na cabeça (cabelo, boné, capacete) e um
// no tronco (algas, costelas, barriga, colete, camisola). O que vai em cada lugar está numa textura de
// números, uma variação por linha, e o vertex shader troca posição, normal e cor pelo que a instância
// pediu. Variação nova não custa chamada NEM triângulo: o lugar tem sempre o mesmo tamanho, e o que
// sobra vira triângulo sem área. Atributo `peca`: 0 = fixo; −1 = fixo com o tom da PELE (o da cabeça);
// 1 + coluna = lugar da cabeça; 1000 + coluna = lugar do tronco. As peças também usam o tom da pele.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, torno = K.torno, folha = K.folha, dupla = K.folhaDupla, Obra = K.Obra, acaso = K.acaso, ruido = K.ruido;
  var LUGAR_CABECA = 40, LUGAR_TRONCO = 38;             // triângulos de cada lugar
  var T = {
    pele: 0xbfc4b4, costela: 0xa3a899, peleFunda: 0x8f978b, roxo: 0x7b7484, limo: 0x7f8a68, veia: 0x6f7f84, olho: 0xe9efdf, orbita: 0x4c4f50, boca: 0x26292a, dente: 0x9c9984,
    camisa: 0xd2d1c4, calca: 0xb9b8b0, pano: 0x9b9a8c, cabelo: 0x373a33, cabeloMolhado: 0x23271f, alga: 0x55682f, algaEscura: 0x36451f, lama: 0x4e4231, lamaSeca: 0x7d6b4e,
    amarelo: 0xd0a53a, amareloSujo: 0x9c7a34, faixa: 0xd9dccb, colete: 0xdb8438, coleteEscuro: 0x7d4524, metal: 0x6a7072, lona: 0x5c6253,
  };
  function mistura(c, i, m, k) { c[i] += (m[0] - c[i]) * k; c[i + 1] += (m[1] - c[i + 1]) * k; c[i + 2] += (m[2] - c[i + 2]) * k; }
  function entre(a, b, v) { v = (v - a) / (b - a); v = v < 0 ? 0 : (v > 1 ? 1 : v); return v * v * (3 - 2 * v); }

  // Pele de quem ficou debaixo d'água: manchas roxas e de limo, fundo escuro.
  function encharcarPele(o, de, ate, semente) {
    var roxo = K.rgb(T.roxo), limo = K.rgb(T.limo), i;
    for (i = de * 3; i < ate * 3; i += 3) {
      var x = o.p[i], y = o.p[i + 1], z = o.p[i + 2];
      mistura(o.c, i, roxo, 0.62 * entre(0.5, 0.78, ruido(x * 15 + semente, y * 13, z * 15 + 4)));
      mistura(o.c, i, limo, 0.6 * entre(0.52, 0.8, ruido(x * 11 + 9, y * 10 + semente, z * 11)));
    }
  }
  // Roupa encharcada: escurece de baixo (`de`) para cima (`ate`), puxando para o verde do limo.
  function molhar(o, de, ate, quanto) {
    for (var i = 0; i < o.p.length; i += 3) { var k = (1 - entre(de, ate, o.p[i + 1] + 0.05 * ruido(o.p[i] * 14, 3, o.p[i + 2] * 14))) * quanto, f = 1 - k; o.c[i] *= f * (1 - 0.14 * k); o.c[i + 1] *= f; o.c[i + 2] *= f * (1 - 0.06 * k); }
  }
  // Barro: cobre tudo abaixo de `cheio` e acaba em manchas até `fim`.
  function enlamear(o, cheio, fim) {
    var a = K.rgb(T.lama), b = K.rgb(T.lamaSeca);
    for (var i = 0; i < o.p.length; i += 3) {
      var y = o.p[i + 1] + 0.1 * (ruido(o.p[i] * 13 + 5, o.p[i + 1] * 9, o.p[i + 2] * 13) - 0.5), k = 1 - entre(cheio, fim, y);
      mistura(o.c, i, a, k * 0.92); mistura(o.c, i, b, entre(0.2, 0.7, k) * (1 - entre(0.7, 1, k)) * 0.6);
    }
  }

  // ── cabeça ───────────────────────────────────────────────────────────────────────────────
  // Anéis de 8 lados com um vértice bem na frente: [y, centro z, meia largura, meia profundidade].
  // Queixo caído, face encovada, maçãs altas. O de baixo entra no pescoço: não há fresta na nuca.
  var FACE = [[0.052, 0.018, 0.04, 0.058], [0.104, 0.012, 0.053, 0.08], [0.158, 0.002, 0.065, 0.089], [0.208, -0.004, 0.081, 0.093], [0.268, -0.01, 0.081, 0.101], [0.332, -0.019, 0.05, 0.063]];
  function zEm(x, y) {
    for (var i = 0; i < FACE.length - 2 && FACE[i + 1][0] < y; i++);
    var A = FACE[i], B = FACE[i + 1], t = (y - A[0]) / (B[0] - A[0]), c = A[1] + (B[1] - A[1]) * t, rx = A[2] + (B[2] - A[2]) * t, rz = A[3] + (B[3] - A[3]) * t;
    var q = Math.pow(0.7071, 2 / 2.3), xl = rx * q, zl = rz * q;
    return c + rz + (zl - rz) * Math.min(1, Math.abs(x) / xl);
  }
  function colada(o, pts, cor, sobra) {                               // [x, y, x, y...] na pele do rosto
    var L = [], i;
    for (i = 0; i < pts.length; i += 2) L.push(pts[i], pts[i + 1], zEm(pts[i], pts[i + 1]) + sobra);
    folha(o, L, cor, 0, 0, 1);
  }
  var INCLINA = [0, -0.04, 0.022, 0.14, 0, 0.05];                      // pescoço vencido, cabeça caída
  function inclinar(o) { K.transformar.apply(null, [o].concat(INCLINA)); }
  function escalar(g) { g.scale(1.05, 1.05, 1.05); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }

  function cabeca() {
    var o = new Obra(), s, i, L = [], n;
    o.variacao = 0.02;
    inclinar(o);
    torno(o, 'y', 5, [[-0.05, 0, -0.016, 0.068, 0.068, T.pele, 2], [0.112, 0, -0.012, 0.05, 0.056, T.pele, 2]], { tampas: 0, suave: 1.3, giro: 0.94 });
    for (i = 0; i < FACE.length; i++) L.push([FACE[i][0], 0, FACE[i][1], FACE[i][2], FACE[i][3], T.pele, 2.3]);
    torno(o, 'y', 8, L, {
      giro: Math.PI / 2, tampas: 3, suave: 0.95,
      ajustar: function (a, k, p) { if (a === 3 && p[2] > 0.03 && Math.abs(p[0]) > 0.01) p[2] -= 0.012; if (a > 3) p[1] += 0.008 * (acaso(k * 3 + a) - 0.5); },
    });
    n = o.p.length / 3;
    encharcarPele(o, 0, n, 1.7);
    // sombra das órbitas e das faces encovadas, na cor do vértice
    for (i = 0; i < o.p.length; i += 3) if (o.p[i + 2] > 0.03) { var y = o.p[i + 1] + 0.04, f = 1 - 0.3 * (1 - Math.min(1, Math.abs(y - 0.16) / 0.045)) - 0.22 * (1 - Math.min(1, Math.abs(y - 0.205) / 0.03)); o.c[i] *= f; o.c[i + 1] *= f; o.c[i + 2] *= f; }
    var n0 = zEm(0, 0.215), n1 = zEm(0, 0.164), P = [0, 0.218, n0 + 0.002], Q = [0, 0.172, n1 + 0.019], B = [0, 0.16, n1 + 0.003];
    for (s = -1; s <= 1; s += 2) {
      var A = [s * 0.018, 0.163, zEm(0.018, 0.163) + 0.001];
      folha(o, P.concat(Q, A), T.pele, s, 0, 0.6); folha(o, Q.concat(A, B), T.peleFunda, s * 0.3, -1, 0.3);
      // olho fundo: a cova escura caída para fora e, dentro dela, o branco leitoso
      colada(o, [s * 0.011, 0.214, s * 0.03, 0.227, s * 0.057, 0.213, s * 0.048, 0.183, s * 0.02, 0.186], T.orbita, 0.003);
      colada(o, [s * 0.021, 0.2, s * 0.028, 0.207, s * 0.044, 0.206, s * 0.048, 0.199, s * 0.034, 0.194], T.olho, 0.0065);
      // boca aberta de queixo caído
      colada(o, [0, 0.141, s * 0.02, 0.135, s * 0.026, 0.104, 0, 0.104], T.boca, 0.004); colada(o, [0, 0.104, s * 0.026, 0.104, s * 0.017, 0.08, 0, 0.074], T.boca, 0.004);
      colada(o, [0, 0.136, s * 0.017, 0.132, s * 0.018, 0.125, 0, 0.128], T.dente, 0.0055);
      colada(o, [s * 0.052, 0.18, s * 0.03, 0.163, s * 0.043, 0.128], T.veia, 0.0022);            // veia da face
      folha(o, [s * 0.072, 0.168, -0.004, s * 0.091, 0.196, -0.024, s * 0.076, 0.214, -0.002], T.peleFunda, s, 0, 0.6);
    }
    K.semTransformar(o);
    K.acabar(o, { tom: 0.05, escala: 0.06, oc: 0.05, forca: 0.45 });
    return { g: escalar(K.geometria(o)) };
  }

  // ── o lugar da cabeça ────────────────────────────────────────────────────────────────────
  // Calota rente à cabeça, com a linha do cabelo desencontrada e mais alta na testa.
  function calota(o, cor, sobra, baixo, alto) {
    torno(o, 'y', 8, [[baixo, 0, -0.011, 0.082 + sobra, 0.101 + sobra, cor, 2.3], [alto, 0, -0.02, 0.056 + sobra * 0.7, 0.07 + sobra * 0.7, cor, 2.2]],
      { giro: Math.PI / 2, tampas: 2, suave: 1.1, ajustar: function (a, k, p) { if (!a) p[1] += 0.016 * (acaso(k * 5 + 1) - 0.4) + (p[2] > 0.05 ? 0.045 : (p[2] > -0.03 ? 0.02 : 0)); } });
  }
  function mecha(o, pts, cor) { colada(o, pts, cor, 0.011); }
  function capacete(o, casco, aba, lanterna, sujo) {
    // aba larga que pende na frente, casco alto e o suporte da lanterna: a silhueta de longe é esta
    torno(o, 'y', 8, [[0.232, 0, 0.008, 0.12, 0.15, aba, 2.1], [0.256, 0, -0.01, 0.093, 0.113, casco, 2.1], [0.352, 0, -0.018, 0.06, 0.075, casco, 2]],
      { giro: Math.PI / 2, tampas: 2, suave: 0.8, ajustar: function (a, k, p) { if (!a && p[2] > 0.08) p[1] -= 0.012; } });
    if (lanterna) folha(o, [-0.026, 0.274, 0.1, 0.026, 0.274, 0.1, 0.022, 0.318, 0.084, -0.022, 0.318, 0.084], lanterna, 0, 0, 1);
    var c = K.rgb(sujo), i;
    for (i = 0; i < o.p.length; i += 3) mistura(o.c, i, c, 0.75 * entre(0.42, 0.75, ruido(o.p[i] * 14, o.p[i + 1] * 14 + 2, o.p[i + 2] * 14)));
  }
  function longo(o) {                                                 // cabelo comprido, colado e escorrido até as costas
    calota(o, T.cabeloMolhado, 0.006, 0.222, 0.34);
    var B = [[-0.092, 0.046], [-0.076, -0.07], [0, -0.118], [0.076, -0.07], [0.092, 0.046]], C = [-0.15, -0.22, -0.25, -0.2, -0.17], i;
    for (i = 0; i < 4; i++) {
      var a = B[i], b = B[i + 1];
      folha(o, [a[0], 0.275, a[1] - 0.01, b[0], 0.275, b[1] - 0.01, b[0] * 1.1, C[i + 1], b[1] * 0.9 - 0.055, a[0] * 1.1, C[i], a[1] * 0.9 - 0.055], i % 2 ? T.cabelo : T.cabeloMolhado, a[0] + b[0], 0, a[1] + b[1]);
    }
    mecha(o, [-0.074, 0.288, -0.02, 0.296, -0.056, 0.12], T.cabeloMolhado); mecha(o, [0.02, 0.296, 0.076, 0.286, 0.066, 0.09], T.cabelo);
  }
  var CABECAS = {
    calvo: function (o) {                                              // limo e uma alga largada na cabeça
      dupla(o, [-0.03, 0.352, 0.03, 0.05, 0.34, 0.02, 0.1, 0.2, 0.0], T.alga, 0.6, 0.6, 0.4); dupla(o, [0.02, 0.35, -0.05, 0.075, 0.32, -0.07, 0.085, 0.14, -0.085], T.algaEscura, 0.6, 0.4, -0.5);
      dupla(o, [-0.06, 0.33, 0.045, -0.02, 0.345, 0.055, -0.052, 0.235, 0.098], T.alga, -0.2, 0.3, 1);
    },
    curto: function (o) {                                              // colado na cabeça, da testa à nuca
      var LINHA = [0.292, 0.272, 0.2, 0.13, 0.12, 0.13, 0.2, 0.272];   // onde o cabelo começa em cada um dos 8 lados
      torno(o, 'y', 8, [[0.2, 0, 0, 1, 1, T.cabelo, 2.3], [0.258, 0, -0.012, 0.09, 0.11, T.cabelo, 2.3], [0.351, 0, -0.022, 0.05, 0.062, T.cabeloMolhado, 2.1]], { giro: Math.PI / 2, tampas: 2, suave: 1.1, ajustar: function (a, k, p) {
        if (a === 1) p[1] = Math.max(p[1], LINHA[k] + 0.014) + 0.01 * (acaso(k * 7) - 0.5);
        if (a) return;
        var y = LINHA[k], q = 0; while (q < FACE.length - 2 && FACE[q + 1][0] < y) q++;
        var A = FACE[q], B = FACE[q + 1], t = (y - A[0]) / (B[0] - A[0]);
        p[1] = y; p[0] *= A[2] + (B[2] - A[2]) * t + 0.007; p[2] = p[2] * (A[3] + (B[3] - A[3]) * t + 0.007) + A[1] + (B[1] - A[1]) * t;
      } });
      mecha(o, [-0.05, 0.288, 0.0, 0.3, -0.03, 0.222], T.cabeloMolhado); mecha(o, [0.012, 0.299, 0.06, 0.284, 0.05, 0.226], T.cabeloMolhado);
    },
    longo: longo,
    bone: function (o) {
      calota(o, 0x8d6552, 0.007, 0.226, 0.342);
      dupla(o, [-0.066, 0.262, 0.078, 0.066, 0.262, 0.078, 0.05, 0.246, 0.176, -0.05, 0.246, 0.176], 0x5a3f35, 0, 1, 0.1);
      for (var i = 0; i < 4; i++) { var a = Math.PI + 0.32 + i * 0.64, b = a + 0.64; folha(o, [Math.cos(a) * 0.084, 0.262, Math.sin(a) * 0.102 - 0.012, Math.cos(b) * 0.084, 0.262, Math.sin(b) * 0.102 - 0.012, Math.cos(b) * 0.074, 0.14, Math.sin(b) * 0.088 - 0.012], T.cabeloMolhado, Math.cos(a + 0.3), 0, Math.sin(a + 0.3)); }
    },
    obra: function (o) { capacete(o, T.amarelo, T.amareloSujo, T.metal, 0x5d5233); },
    mina: function (o) {                                               // o do blindado: aba escura, visor e a lanterna morta
      capacete(o, 0xc4c1ae, 0x3f4344, 0x23282a, 0x6a5a42);
    },
    sirene: function (o) {                                             // cabelo comprido e o papo de sapo, inchado de ar e água
      longo(o);
      var ap = [0, 0.012, 0.15], V = [[0, 0.07, 0.075], [0.085, 0.03, 0.03], [0.055, -0.06, 0.04], [-0.055, -0.06, 0.04], [-0.085, 0.03, 0.03]], n = o.p.length / 3, i;
      for (i = 0; i < 5; i++) { var a = V[i], b = V[(i + 1) % 5]; folha(o, a.concat(b, ap), 0xd2c3b4, a[0] + b[0], a[1] + b[1], 0.12); }
      K.suavizar(o, n, 1.7);
    },
  };

  // ── tronco ───────────────────────────────────────────────────────────────────────────────
  // Camisa colada no corpo, ombros caídos, barra rasgada. O último anel é o trapézio: encurta o pescoço.
  var TORSO = [[-0.06, 0, 0.0, 0.176, 0.13, 0, 2.5], [0.15, 0, 0.004, 0.147, 0.108, 0, 2.5], [0.45, 0, -0.008, 0.188, 0.116, 0, 2.5], [0.604, 0, -0.014, 0.07, 0.068, 0, 2]];
  function peito(o, pts, cor, sobra) {
    var L = [], i;
    for (i = 0; i < pts.length; i += 2) L.push(pts[i], pts[i + 1], K.frenteDe(TORSO, pts[i], pts[i + 1], sobra || 0.004));
    folha(o, L, cor, 0, 0.1, 1);
  }
  function tronco() {
    var o = new Obra(), R = TORSO.map(function (a) { a = a.slice(); a[5] = T.camisa; return a; }), n;
    o.variacao = 0.02;
    torno(o, 'y', 8, R, { giro: Math.PI / 8, tampas: 0, suave: 1.1, ajustar: function (a, k, p) { if (a === 0) p[1] -= 0.09 * acaso(k * 7 + 3); } });
    folha(o, [-0.15, -0.09, -0.05, 0.15, -0.09, -0.05, 0.1, -0.09, 0.09, -0.1, -0.09, 0.09], 0x2a2a26, 0, -1, 0);
    n = o.p.length / 3;
    peito(o, [-0.05, 0.575, 0.05, 0.575, 0.008, 0.47], T.peleFunda, 0.005);        // gola aberta
    peito(o, [0.03, 0.34, 0.085, 0.3, 0.078, 0.18, 0.045, 0.15], T.pele);    // rasgo com a pele à mostra
    K.acabar(o, { tom: 0.16, escala: 0.16, oc: 0.16, forca: 0.5 });
    molhar(o, 0.0, 0.42, 0.55);
    return { g: K.geometria(o), pele: [[n, o.p.length / 3]] };
  }

  // ── o lugar do tronco ────────────────────────────────────────────────────────────────────
  function fio(o, x, y, z, cai, larg, cor, nx, nz) {                    // alga pendurada: larga em cima, torta e em ponta
    var ax = Math.abs(nz) * larg, az = -nx * larg * (nz < 0 ? -1 : 1);
    dupla(o, [x - ax, y, z - az, x + ax, y - 0.02, z + az, x + ax * 0.7 + nx * 0.02, y - cai * 0.55, z + az * 0.7 + nz * 0.02, x - ax * 0.5 + nx * 0.03, y - cai, z - az * 0.5 + nz * 0.03], cor, nx, 0.1, nz);
  }
  var TRONCOS = {
    algas: function (o) {
      fio(o, 0.1, 0.6, 0.05, 0.42, 0.035, T.alga, 0.1, 1); fio(o, -0.17, 0.52, 0.0, 0.46, 0.04, T.algaEscura, -1, 0.2);
      fio(o, -0.06, 0.6, -0.09, 0.5, 0.05, T.alga, 0, -1); fio(o, 0.1, 0.52, -0.11, 0.62, 0.03, T.algaEscura, 0.2, -1);
      dupla(o, [0.07, 0.6, 0.05, 0.13, 0.58, 0.0, 0.05, 0.59, -0.09, 0.0, 0.62, -0.05], T.alga, 0.2, 1, 0); fio(o, -0.1, 0.0, 0.12, 0.3, 0.025, T.alga, 0, 1);
    },
    // a regata aberta no peito: costelas à mostra, espinha saltada e trapos na cintura
    costelas: function (o) {
      peito(o, [-0.04, 0.545, 0.045, 0.55, 0.066, 0.42, -0.07, 0.41], T.pele, 0.012); peito(o, [-0.07, 0.41, 0.066, 0.42, 0.062, 0.26, 0.01, 0.13, -0.05, 0.25], T.pele, 0.012);
      for (var i = 0; i < 3; i++) for (var s = -1; s <= 1; s += 2) { var y = 0.4 - i * 0.05; peito(o, [s * 0.014, y, s * 0.056, y - 0.014, s * 0.053, y - 0.022, s * 0.018, y - 0.01], T.costela, 0.016); }
      for (i = 0; i < 6; i++) folha(o, [-0.016, 0.5 - i * 0.08, -0.128 + Math.abs(i - 1) * 0.004, 0.016, 0.5 - i * 0.08, -0.128 + Math.abs(i - 1) * 0.004, 0, 0.455 - i * 0.08, -0.134 + Math.abs(i - 1) * 0.004], T.peleFunda, 0, 0, -1);
      fio(o, 0.13, 0.03, 0.07, 0.34, 0.03, T.pano, 0.6, 0.8); fio(o, -0.14, 0.04, -0.06, 0.3, 0.04, T.pano, -0.7, -0.7);
    },
    // a barriga d'água que estourou a camisa
    barriga: function (o) {
      torno(o, 'z', 6, [[0.02, 0, 0.125, 0.174, 0.215, T.pele, 2.2], [0.135, 0, 0.12, 0.155, 0.185, T.pele, 2.1], [0.205, 0, 0.105, 0.088, 0.105, T.pele, 2]], { giro: 0.52, tampas: 2, suave: 1.4 });
      folha(o, [-0.012, 0.092, 0.209, 0.012, 0.092, 0.209, 0, 0.115, 0.208], T.orbita, 0, 0, 1);
      var i, a; for (i = 0; i < 4; i++) { a = 0.5 + i * 1.5; folha(o, [Math.cos(a) * 0.045, 0.11 + Math.sin(a) * 0.055, 0.21, Math.cos(a + 0.14) * 0.16, 0.12 + Math.sin(a + 0.14) * 0.185, 0.138, Math.cos(a + 0.25) * 0.156, 0.12 + Math.sin(a + 0.25) * 0.18, 0.14], T.veia, Math.cos(a), Math.sin(a), 1.5); }
      encharcarPele(o, 0, o.p.length / 3, 6);
      fio(o, 0.12, 0.42, 0.1, 0.3, 0.03, T.alga, 0.3, 1);
    },
    // colete da mineradora: laranja desbotado, duas faixas claras e ombreiras
    colete: function (o) {
      torno(o, 'y', 8, [[-0.03, 0, 0.004, 0.205, 0.158, T.colete, 2.8], [0.5, 0, -0.004, 0.198, 0.142, T.colete, 2.8]], { giro: Math.PI / 8, tampas: 0, suave: 0.9 });
      torno(o, 'y', 8, [[0.17, 0, 0.004, 0.207, 0.158, T.faixa, 2.8], [0.225, 0, 0.004, 0.206, 0.157, T.faixa, 2.8]], { giro: Math.PI / 8, tampas: 0, suave: 0.9 });
      for (var s = -1; s <= 1; s += 2) folha(o, [s * 0.05, 0.6, -0.02, s * 0.2, 0.53, -0.06, s * 0.2, 0.52, 0.06, s * 0.09, 0.51, 0.13], T.coleteEscuro, s * 0.3, 1, 0.2);
    },
    // camisola de hospital, comprida e encharcada: a silhueta da sirene
    camisola: function (o) {
      torno(o, 'y', 7, [[-0.62, 0, -0.03, 0.27, 0.27, 0xb9c1bb, 2.2], [-0.3, 0, -0.01, 0.235, 0.22, 0xc9d0c9, 2.2], [0.1, 0, 0.002, 0.164, 0.126, 0xd6dbd2, 2.4]], { giro: 0.22, tampas: 0, suave: 1.2, ajustar: function (a, k, p) { if (!a) { p[1] += 0.17 * acaso(k * 3 + 2); p[0] *= 0.9 + 0.2 * acaso(k + 9); } } });
      fio(o, 0.1, 0.08, 0.15, 0.5, 0.035, T.alga, 0.2, 1); fio(o, -0.13, 0.1, -0.13, 0.6, 0.04, T.algaEscura, -0.6, -1);
      molhar(o, -0.55, 0.1, 0.5);
    },
  };

  // ── braços e pernas (feitos para o lado E, +X; o D é espelhado) ──────────────────────────
  function braco() {
    var o = new Obra(), n;
    o.variacao = 0.02;
    torno(o, 'y', 5, [[0.05, -0.06, -0.006, 0.022, 0.036, T.camisa, 2], [-0.02, -0.004, 0, 0.06, 0.063, T.camisa, 2], [-0.18, 0.004, 0, 0.052, 0.054, T.camisa, 2]], { tampas: 0, giro: 0.3, suave: 1.3, ajustar: function (a, k, p) { if (a === 2) p[1] -= 0.09 * acaso(k * 5 + 1); } });
    n = o.p.length / 3;
    torno(o, 'y', 4, [[-0.14, 0, 0, 0.044, 0.044, T.pele, 2], [-0.305, 0, 0, 0.037, 0.038, T.pele, 2]], { tampas: 0, giro: 0.3, suave: 1.7 });
    encharcarPele(o, n, o.p.length / 3, 3);
    K.acabar(o, { tom: 0.1, escala: 0.1, oc: 0.08, forca: 0.45 });
    return { g: K.geometria(o), pele: [[n, o.p.length / 3]] };
  }
  function antebraco() {
    var o = new Obra();
    o.variacao = 0.02;
    torno(o, 'y', 5, [[0.012, 0, -0.002, 0.041, 0.043, T.pele, 2], [-0.24, 0, 0, 0.026, 0.031, T.pele, 2]], { tampas: 0, giro: 0.3, suave: 1.3 });
    encharcarPele(o, 0, o.p.length / 3, 8);
    // mão inchada de dedos curvos: o maço de dedos e o polegar
    torno(o, 'y', 4, [[-0.23, 0, 0, 0.027, 0.034, T.pele, 2.6], [-0.325, -0.002, 0.004, 0.023, 0.052, T.peleFunda, 2.6]], { giro: Math.PI / 4, tampas: 0, suave: 0.9 });
    K.galho(o, [[-0.002, -0.32, 0.006, 0.036], [-0.042, -0.425, 0.012, 0.022]], 4, T.peleFunda, { tampas: 2, suave: 0.9, giro: 0.78 });
    K.galho(o, [[-0.004, -0.268, 0.034, 0.02], [-0.026, -0.35, 0.068, 0]], 3, T.peleFunda, { suave: 0.9 });
    K.acabar(o, { tom: 0.09, escala: 0.09, oc: 0.06, forca: 0.45 });
    return { g: K.geometria(o) };
  }
  function perna() {
    var o = new Obra();
    o.variacao = 0.02;
    torno(o, 'y', 5, [[0.03, -0.012, 0, 0.072, 0.087, T.calca, 2], [-0.44, 0, 0.004, 0.058, 0.064, T.calca, 2]], { tampas: 0, giro: 0.95, suave: 1.3 });
    K.acabar(o, { tom: 0.12, escala: 0.13, oc: 0.12, forca: 0.4 });
    molhar(o, -0.4, 0.05, 0.42);
    enlamear(o, -0.56, -0.38);
    return { g: K.geometria(o) };
  }
  function canela(descalco) {
    var o = new Obra(), n = null, cp = descalco ? T.peleFunda : 0x4b443a;
    o.variacao = 0.02;
    if (descalco) {                                                    // calça rasgada no joelho, pé descalço
      torno(o, 'y', 5, [[0.052, 0, 0.002, 0.036, 0.04, T.calca, 2], [0.0, 0, 0.004, 0.061, 0.067, T.calca, 2], [-0.11, 0, 0, 0.066, 0.07, T.calca, 2]], { tampas: 0, giro: 0.95, suave: 1.2, ajustar: function (a, q, p) { if (a > 1) p[1] -= 0.09 * acaso(q * 9 + 2); } });
      n = o.p.length / 3;
      torno(o, 'y', 4, [[-0.08, 0, -0.004, 0.048, 0.052, T.pele, 2], [-0.4, 0, -0.012, 0.031, 0.037, T.pele, 2]], { tampas: 0, giro: 0.78, suave: 1.7 });
    } else torno(o, 'y', 5, [[0.052, 0, 0.002, 0.036, 0.04, T.calca, 2], [0.0, 0, 0.004, 0.061, 0.067, T.calca, 2], [-0.38, 0, -0.008, 0.055, 0.061, T.calca, 2]], { tampas: 0, giro: 0.95, suave: 1.2, ajustar: function (a, q, p) { if (a === 2) p[1] -= 0.03 * acaso(q * 9 + 2); } });
    K.perfil(o, [-0.07, -0.43, 0.165, -0.43, 0.05, -0.355, -0.06, -0.35], -0.038, 0.042, 'x', cp, cp, [false]);
    K.acabar(o, { tom: 0.12, escala: 0.13, oc: 0.08, forca: 0.45 });
    molhar(o, -0.3, 0.1, 0.4);
    enlamear(o, -0.26, 0.02);
    return { g: K.geometria(o), pele: n === null ? null : [[n, o.p.length / 3]] };
  }

  // ── montagem ─────────────────────────────────────────────────────────────────────────────
  // Junta à geometria de uma parte o lugar vazio (`lugar` triângulos) e o atributo `peca`.
  function comPeca(P, lugar, base) {
    var g = P.g, a = g.attributes, n = a.position.count, t = n + lugar * 3, i, k, nomes = ['position', 'normal', 'color'], peca = new Float32Array(t);
    if (lugar) for (i = 0; i < 3; i++) { var v = new Float32Array(t * 3); v.set(a[nomes[i]].array); g.setAttribute(nomes[i], new THREE.BufferAttribute(v, 3)); }
    if (P.pele) for (i = 0; i < P.pele.length; i++) for (k = P.pele[i][0]; k < P.pele[i][1]; k++) peca[k] = -1;
    for (i = n; i < t; i++) peca[i] = base + i - n;
    g.setAttribute('peca', new THREE.BufferAttribute(peca, 1));
    return g;
  }
  function espelho(g) { var e = Malhas.espelhada(g), a = g.attributes.peca; if (a) e.setAttribute('peca', a.clone()); return e; } // troca vértices dentro do triângulo: `peca` é igual nos três
  // A textura de peças: 3 linhas (posição, normal, cor) por variação; colunas = vértices do maior lugar.
  function gravar(lista, nomes, dados, W, lugar, comeca) {
    nomes.forEach(function (nome, i) {
      var o = new Obra(), k;
      o.variacao = 0.03;
      if (comeca === 0) inclinar(o);
      lista[nome](o);
      K.semTransformar(o);
      K.acabar(o, { tom: 0.1, escala: 0.09, oc: 0.05, forca: 0.35 });
      var n = o.p.length / 3, e = comeca === 0 ? 1.05 : 1, L = (comeca + i + 1) * 3 * W * 4;
      if (n > lugar * 3 && window.console) console.warn('[afogado] a peça "' + nome + '" passou do lugar: ' + n / 3 + ' de ' + lugar);
      for (k = 0; k < Math.min(n, lugar * 3); k++) for (var c = 0; c < 3; c++) { dados[L + k * 4 + c] = o.p[k * 3 + c] * e; dados[L + W * 4 + k * 4 + c] = o.n[k * 3 + c]; dados[L + W * 8 + k * 4 + c] = o.c[k * 3 + c]; }
      medidas[nome] = n / 3;
    });
  }
  var medidas = {}, NC = Object.keys(CABECAS), NT = Object.keys(TRONCOS), partesDeAntes = Malhas.partes, tonsDeAntes = Malhas.aparencias;
  function partes() {
    return K.guardar('partes|afogado', function () {
      var c = canela(false), d = canela(true), b = comPeca(braco(), 0, 0), a = comPeca(antebraco(), 0, 0), p = comPeca(perna(), 0, 0), h = comPeca(cabeca(), LUGAR_CABECA, 1), t = comPeca(tronco(), LUGAR_TRONCO, 1000);
      var gc = comPeca(c, 0, 0), gd = comPeca(d, 0, 0), ce = espelho(gd), W = Math.max(LUGAR_CABECA, LUGAR_TRONCO) * 3, H = (NC.length + NT.length + 2) * 3, dados = new Float32Array(W * H * 4);
      gd.dispose();
      gravar(CABECAS, NC, dados, W, LUGAR_CABECA, 0); gravar(TRONCOS, NT, dados, W, LUGAR_TRONCO, NC.length + 1);
      var L = [h, t, b, espelho(b), p, espelho(p), a, espelho(a), gc, ce];
      return {
        variante: 'afogado', geometrias: L, medidas: Malhas.BONECO, trocas: { largura: W, altura: H, dados: dados, tronco: NC.length + 1 }, pecas: medidas,
        cabeca: h, tronco: t, braco: b, perna: p, antebraco: a, canela: gc,
        dispose: function () { for (var i = 0; i < L.length; i++) L[i].dispose(); },
      };
    });
  }

  // ── quem é quem ──────────────────────────────────────────────────────────────────────────
  // Tons por parte, na ordem de BONECO.ordem. A cabeça dá o tom da pele do corpo todo e das peças.
  function traje(pele, camisa, calca) { return [pele, camisa, camisa, camisa, calca, calca, pele, pele, calca, calca]; }
  function regata(pele, camisa, calca) { var t = traje(pele, camisa, calca); t[2] = t[3] = pele; return t; }
  var GENTE = {
    andarilho: {
      tons: [traje(0xeef5ea, 0xbfa389, 0x8593a0), traje(0xdbe8e2, 0x98afbd, 0xa3917a), traje(0xf5f2e2, 0xe6e1d0, 0x7a7d82), traje(0xcfdecb, 0x98a176, 0x938a7e), traje(0xe5e6ee, 0xb87565, 0x7f838b), traje(0xd7e2cf, 0x868c8f, 0xb6ae98)],
      cabeca: ['curto', 'longo', 'bone', 'calvo', 'curto', 'obra', 'calvo'], tronco: ['algas', '', 'algas', '', ''], forma: [1, 1, 1],
    },
    // regata escura (a manga leva o tom da pele), comprido e seco
    corredor: { tons: [regata(0xe3ecdc, 0x6f7f8c, 0x9a8a70), regata(0xd4dfdd, 0x8f6b5c, 0x7d8890), regata(0xeeead9, 0x74785e, 0x70757c)], cabeca: ['curto', 'calvo'], tronco: ['costelas'], forma: [0.92, 1.06, 0.9] },
    inchado: { tons: [traje(0xcfe0c8, 0xb9b8a2, 0x7d8a90), traje(0xc4d9cf, 0x9aa7ae, 0x8f8672), traje(0xd9ddbf, 0xb08e79, 0x7b7f84)], cabeca: ['calvo', 'calvo', 'curto'], tronco: ['barriga'], forma: [1, 0.98, 0.94] },
    sirene: { tons: [traje(0xeaf2f2, 0xdfe6e0, 0xc4cdc6), traje(0xdfe9ee, 0xd3dcdc, 0xb9c4c2)], cabeca: ['sirene'], tronco: ['camisola'], forma: [0.96, 1.02, 0.98] },
    blindado: { tons: [traje(0xdbe4d8, 0x7f8a92, 0x747d86), traje(0xe4e2d2, 0x8a8672, 0x7f7a6c)], cabeca: ['mina'], tronco: ['colete'], forma: [1, 1, 0.96] },
  };
  function gente(tipo) { return GENTE[tipo] || GENTE.andarilho; }
  Malhas.partes = function (variante) { return variante === 'afogado' ? partes() : partesDeAntes(variante); };
  Malhas.aparencias = function (variante, tipo) { return variante === 'afogado' ? gente(tipo).tons : tonsDeAntes(variante); };
  Malhas.pecasDoAfogado = function (tipo, n) {
    var G = gente(tipo), a = NC.indexOf(G.cabeca[n % G.cabeca.length]) + 1, b = NT.indexOf(G.tronco[(n + (n / G.cabeca.length | 0)) % G.tronco.length]) + 1;
    return a + b * 16;
  };
  Malhas.formaDoAfogado = function (tipo) { return gente(tipo).forma; };

  // ── luz de personagem ────────────────────────────────────────────────────────────────────
  // Roupa escura à sombra vira mancha preta com o Lambert puro. Soma um mínimo de luz, um contorno do
  // céu (onde a superfície vira de lado) e, com `umido` > 0, o brilho do sol e do céu na pele e no pano
  // encharcados. Barato: um produto escalar por pixel a mais.
  Malhas.luzDePersonagem = function (sh, umido) {
    sh.uniforms.umido = { value: umido || 0 };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float umido;')
      .replace('#include <lights_fragment_end>', ['#include <lights_fragment_end>', '{',
        '  vec3 olhar = normalize( vViewPosition ), alto = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;',
        '  float beira = 1.0 - clamp( dot( normal, olhar ), 0.0, 1.0 ), ceu = dot( normal, alto ) * 0.5 + 0.5;',
        '  beira *= beira; beira *= beira * 0.6 + 0.4;',
        '  totalEmissiveRadiance += ( diffuseColor.rgb * 0.16 + vec3( 0.009, 0.011, 0.014 ) ) * ( 0.55 + 0.45 * ceu );',
        '  totalEmissiveRadiance += vec3( 0.36, 0.44, 0.52 ) * beira * ceu * ( 0.15 + 0.09 * umido );',
        '#if NUM_DIR_LIGHTS > 0',
        '  float molhado = max( dot( normal, normalize( olhar + directionalLights[ 0 ].direction ) ), 0.0 );',
        '  molhado *= molhado; molhado *= molhado; molhado *= molhado; molhado *= molhado; molhado *= molhado;',
        '  totalEmissiveRadiance += vec3( 1.0, 0.86, 0.66 ) * molhado * umido * 0.34 * dot( diffuseColor.rgb, vec3( 0.6 ) );',
        '#endif', '}'].join('\n'));
  };
})();
