// Bichos: vira-latas, galinhas, gado, cavalo, passarinhos e garças. O vale tem dono além dos Afogados.
//
// UMA chamada de desenho para todos. Cada bicho tem uma vaga fixa num buffer único (com a forma colada, a de
// perto e a de longe) e uma linha numa textura de números: lugar, cores e 16 ângulos. Quem dobra perna, pescoço, rabo e
// asa é o vertex shader; o JavaScript só decide os ângulos. O índice é refeito quando muda quem aparece, e a
// sombra de contato vai na mesma malha. Teto de triângulos por qualidade: QUALIDADES.*.bichos.
//
// Cada grupo mora num NINHO (lugar, espécie, quantos), sempre o mesmo pela semente. O ninho acorda quando o
// jogador chega perto, com os bichos fora da vista dele, e dorme longe. Bicho não morre: tiro, grito e Afogado
// espantam, e quem fugiu volta depois. O que late ou levanta voo está dizendo que vem alguém.
QUALIDADES.alta.bichos = 5600; QUALIDADES.media.bichos = 2650; QUALIDADES.baixa.bichos = 780;

var Bichos = (function () {
  var CAO = 0, GALINHA = 1, BOI = 2, CAVALO = 3, AVE = 4, GARCA = 5, ESPECIES = 6;
  var NOMES = ['cao', 'galinha', 'boi', 'cavalo', 'ave', 'garca'];
  var VAGAS = [3, 7, 5, 1, 14, 4], N = 34, INICIO = [0, 3, 10, 15, 16, 30];
  var LIVRE = 0, CALMO = 1, ANDA = 2, ALERTA = 3, FOGE = 4, LATE = 5, SEGUE = 6, ESPERA = 7, VOA = 8, POUSA = 9;
  var ESTADOS = ['livre', 'calmo', 'anda', 'alerta', 'foge', 'late', 'segue', 'espera', 'voa', 'pousa'];
  var DOIS_PI = Math.PI * 2, TX = 9;                       // TX = pontos da textura por bicho
  // canais de ângulo (0 = sempre zero). Perna: FE, FD, TE, TD. A ave usa 8 e 9 nas pernas e 10, 11 e 14 na asa.
  var PESC = 1, CABE = 2, MAND = 3, CABY = 4, RABX = 5, RABY = 6, OREL = 7, QUAD = 8, JOEL = 12, ASA = 10, BATE = 11, PONTA = 14;

  // ficha de cada espécie. `andar`, `trote`, `galope` em m/s; `perna` = do quadril ao chão; `fundo` = água que aceita (m)
  // `medo` = distância do jogador andando; `medoAf` = do Afogado; `ouve` = parte do raio do barulho que o espanta.
  var FICHA = [
    { andar: 0.9, trote: 2.6, galope: 6.8, gira: 6, perna: 0.45, raio: 0.22, alto: 0.6, fundo: 0.25, medo: 1.9, medoAf: 6, ouve: 0.75, sombra: [0.22, 0.48], perto: 13, corpo: 0.5, fibra: 3.2 },
    { andar: 0.35, trote: 1.6, galope: 3.6, gira: 9, perna: 0.17, raio: 0.12, alto: 0.4, fundo: 0.03, medo: 3.3, medoAf: 7, ouve: 0.7, sombra: [0.13, 0.2], perto: 9, corpo: 0.25, fibra: -3.4 },
    { andar: 0.6, trote: 2.2, galope: 4.6, gira: 1.7, perna: 1.02, raio: 0.6, alto: 1.5, fundo: 0.3, medo: 3.4, medoAf: 9, ouve: 0.6, sombra: [0.5, 1.2], perto: 20, corpo: 1.3, fibra: 1.7 },
    { andar: 0.8, trote: 3.2, galope: 8.5, gira: 2.4, perna: 1.18, raio: 0.55, alto: 1.8, fundo: 0.3, medo: 5.5, medoAf: 15, ouve: 0.8, sombra: [0.42, 1.1], perto: 22, corpo: 1.4, fibra: 1.9 },
    { andar: 0.45, trote: 0.7, galope: 0.7, gira: 10, perna: 0.05, raio: 0.06, alto: 0.2, fundo: 0.02, medo: 5.5, medoAf: 9, ouve: 1, sombra: [0.07, 0.12], perto: 7, corpo: 0.6, fibra: -5 },
    { andar: 0.3, trote: 0.6, galope: 0.6, gira: 3, perna: 0.42, raio: 0.12, alto: 1, fundo: 0.38, medo: 9, medoAf: 13, ouve: 1, sombra: [0.15, 0.3], perto: 17, corpo: 1, fibra: -3.1 },
  ];
  // pelagem: [cor, cor das marcas, desenho (0 liso, 1 malhado, 2 carijó, 3 rajado), tamanho]
  var PELAGENS = [
    [[0xa87c4a, 0x4a3324, 0, 1], [0x2e2a27, 0xd8cfc0, 0, 0.92], [0x9a8a74, 0xe0d8c6, 1, 1.06], [0x6b4a2e, 0x2a211b, 3, 0.96]],
    [[0x8a4524, 0x3a221a, 0, 1], [0x9a958a, 0x35332f, 2, 1.04], [0xc9a876, 0x6e4a2a, 0, 0.95], [0x2b2420, 0x6b3a1e, 0, 1], [0xd8d2c2, 0xb9ac92, 0, 0.98]],
    [[0xe6dccb, 0x8d8272, 0, 1], [0xefe6d6, 0xa3988a, 0, 0.95], [0xc9bfb0, 0x5f574e, 0, 1.03], [0xd2cabb, 0x2c2624, 1, 0.94], [0x8d5a37, 0x4b2d1d, 0, 0.92]],
    [[0x7c4526, 0x2a1f19, 0, 1], [0xa08a66, 0x2c231d, 0, 1]],
    [[0xa5806a, 0x5a4a44, 0, 1.25], [0x7d8794, 0x3c444f, 0, 1.6], [0x1a1c21, 0x101114, 0, 1.6], [0xc9a33a, 0x6d6a38, 0, 1.05]],
    [[0xe9e8e0, 0xd8d6cc, 0, 1], [0xe6e2d4, 0xd9b98a, 0, 0.62]],
  ];

  // ── modelagem: tubos de anéis e folhas, com até 3 dobras em X por vértice ─────────────────
  // Três formas: 0 = colado no jogador (anéis amaciados), 1 = perto, 2 = longe.
  // Cor = [tinta, pelo?, marca]: pelo 1 usa a pelagem (marca 1 = a cor das marcas; negativa = barriga clara);
  // pelo 0 usa a tinta como está, e a marca vira brilho (olho, focinho molhado).
  var PELO = [0xffffff, 1, 0], MARCA = [0xffffff, 1, 1], CLARO = [0xffffff, 1, -0.75], OLHO = [0x0b0908, 0, 1], NADA = [0, 0, 0, 0], _c = new THREE.Color();
  function Molde() { return { p: [], c: [], m: [], j: [], g: [], i: [], t: [], s: [] }; }
  function vertice(M, x, y, z, cor, luz, J, w, G, redondo) {
    var k, q, a;
    M.p.push(x, y, z); _c.set(cor[0]); M.t.push(redondo ? 1 : 0);
    M.c.push(Math.sqrt(_c.r * luz), Math.sqrt(_c.g * luz), Math.sqrt(_c.b * luz)); M.m.push(cor[1], cor[2]);
    for (k = 0; k < 3; k++) { q = J && J[k]; a = w === undefined ? 1 : typeof w === 'number' ? (k ? 1 : w) : w[k]; if (q) M.j.push(q[0], q[1], q[2], a); else M.j.push(0, 0, 0, 0); }
    G = G || NADA; M.g.push(G[0], G[1], G[2] * (G[4] ? (typeof w === 'number' ? w : w ? w[1] : 1) : 1), G[3] || 0);
    return M.p.length / 3 - 1;
  }
  function pesos(w) { return w === undefined ? [1, 1, 1] : typeof w === 'number' ? [w, 1, 1] : w; }
  /** Um anel a mais entre cada dois, na curva que passa por todos: o contorno deixa de ser quebrado. */
  function amaciar(A) {
    var S = [], k, c, n = A.length;
    for (k = 0; k < n; k++) {
      S.push(A[k]); if (k + 1 === n) break;
      var a = A[Math.max(0, k - 1)], b = A[k], d = A[k + 1], e = A[Math.min(n - 1, k + 2)], r = [];
      for (c = 0; c < 7; c++) r[c] = c === 4 || c === 5 ? 0 : (9 * ((b[c] || 0) + (d[c] || 0)) - (a[c] || 0) - (e[c] || 0)) / 16;
      r[2] = Math.max(r[2], Math.min(b[2], d[2])); r[3] = Math.max(r[3], Math.min(b[3], d[3]));
      if (typeof b[4] === 'object' || typeof d[4] === 'object') { var u = pesos(b[4]), v = pesos(d[4]); r[4] = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, 1]; }
      else r[4] = ((b[4] === undefined ? 1 : b[4]) + (d[4] === undefined ? 1 : d[4])) / 2;
      S.push(r);
    }
    return S;
  }
  /**
   * Tubo por anéis [z, y, meia-largura, meia-altura, peso da dobra, 1 = some de longe e 2 = só colado, desvio em x].
   * O.x = deslocamento; O.lados = [colado, perto, longe]; O.j = dobras; O.cor(z, alto −1..1, k, y, lado) ou fixa;
   * O.forma(lado, alto, z) aperta o anel; O.duro = não amacia; O.solda = [anéis do corpo, alcance]: ver soldar().
   */
  function tubo(M, nv, aneis, O) {
    var A = nv === 2 ? aneis.filter(function (r) { return !r[5]; }) : nv ? aneis.filter(function (r) { return r[5] !== 2; }) : O.duro ? aneis : amaciar(aneis), L = O.lados[nv], n = A.length, b = M.p.length / 3, x0 = O.x || 0, k, i;
    if (L < 3) return;
    for (k = 0; k < n; k++) {
      var r = A[k], a = A[Math.max(0, k - 1)], d = A[Math.min(n - 1, k + 1)], tz = d[0] - a[0], ty = d[1] - a[1], t = Math.sqrt(tz * tz + ty * ty) || 1;
      tz /= t; ty /= t;
      for (i = 0; i < L; i++) {
        var g = (i + 0.5) / L * DOIS_PI, c = Math.cos(g), s = Math.sin(g), f = O.forma ? O.forma(c, s, r[0], r[1]) : 1, h = r[3] * s;
        vertice(M, x0 + (r[6] || 0) + r[2] * c * f, r[1] + h * tz, r[0] - h * ty, typeof O.cor === 'function' ? O.cor(r[0], s, k, r[1], c) : O.cor, (O.luz || 1) * (O.sombra ? O.sombra(c, s, r[1]) : 1), O.j, r[4] === undefined ? 1 : r[4], O.g, true);
      }
    }
    for (k = 0; k + 1 < n; k++) for (i = 0; i < L; i++) { var p = b + k * L + i, q = b + k * L + (i + 1) % L; M.i.push(p, q, q + L, p, q + L, p + L); }
    for (i = 1; i + 1 < L; i++) { if (nv < 2) M.i.push(b, b + i + 1, b + i); p = b + (n - 1) * L; M.i.push(p, p + i, p + i + 1); }
    if (O.solda && nv < 2) M.s.push([b, M.p.length / 3, O.solda[0], O.solda[1]]);
  }
  /** Folha: leque de pontos [x, y, z, peso]. Vista dos dois lados. */
  function folha(M, pts, cor, J, G, luz) {
    var b = M.p.length / 3;
    for (var i = 0; i < pts.length; i++) vertice(M, pts[i][0], pts[i][1], pts[i][2], pts[i][4] || cor, luz || 0.9, J, pts[i][3] === undefined ? 1 : pts[i][3], G);
    for (i = 1; i + 1 < pts.length; i++) M.i.push(b, b + i, b + i + 1);
  }
  /** Pano: linhas de pontos [x, y, z, peso, luz], costuradas entre si (crina, pena comprida, franja). */
  function pano(M, linhas, cor, J, G) {
    var b = M.p.length / 3, n = linhas[0].length, k, i;
    for (k = 0; k < linhas.length; k++) for (i = 0; i < n; i++) { var q = linhas[k][i]; vertice(M, q[0], q[1], q[2], cor, q[4] || 0.9, J, q[3] === undefined ? 1 : q[3], G); }
    for (k = 0; k + 1 < linhas.length; k++) for (i = 0; i + 1 < n; i++) { var p = b + k * n + i; M.i.push(p, p + 1, p + n + 1, p, p + n + 1, p + n); }
  }
  /** Orelha em concha: base larga, dois lados, ponta e a dobra do meio para trás. */
  function concha(M, a, b, meio, c, d, ponta, cor, dentro, J, G) {
    var o = M.p.length / 3, P = [a, b, c, d, ponta];
    vertice(M, meio[0], meio[1], meio[2], dentro, 0.6, J, 1, G);
    for (var i = 0; i < 5; i++) vertice(M, P[i][0], P[i][1], P[i][2], cor, i < 2 ? 0.7 : 0.95, J, 1, G);
    M.i.push(o, o + 1, o + 2, o, o + 2, o + 4, o, o + 4, o + 5, o, o + 5, o + 3, o, o + 3, o + 1);
  }
  /** Olho de cada lado, virado `gira` para a frente: pálpebra, íris e pupila de perto; de longe, só o escuro. */
  function olhos(M, nv, x, y, z, r, gira, iris, J, G) {
    var n = nv ? 4 : 6, cg = Math.cos(gira), sg = Math.sin(gira), k, s, b, q;
    function ponto(s, raio, fora, k, cor, luz) { var a = (k + 0.5) / n * DOIS_PI, h = Math.cos(a) * raio, v = Math.sin(a) * raio * 0.86; vertice(M, s * (x + cg * fora - sg * h), y + v, z + sg * fora + cg * h, cor, luz, J, 1, G, false); }
    for (s = -1; s <= 1; s += 2) {
      b = M.p.length / 3; vertice(M, s * (x + cg * r * 0.55), y, z + sg * r * 0.55, OLHO, 1, J, 1, G);
      if (!nv) for (k = 0; k < n; k++) ponto(s, r * 0.62, r * 0.42, k, iris, 1);
      for (k = 0; k < n; k++) ponto(s, r * 1.12, -r * 0.18, k, [0x14100e, 0, nv ? 1 : 0.1], 1);
      for (k = 0; k < n; k++) {
        q = (k + 1) % n; if (s > 0) M.i.push(b, b + 1 + q, b + 1 + k); else M.i.push(b, b + 1 + k, b + 1 + q);
        if (!nv) { var i0 = b + 1 + k, i1 = b + 1 + q; if (s > 0) M.i.push(i0, i1, i1 + n, i0, i1 + n, i0 + n); else M.i.push(i0, i1 + n, i1, i0, i0 + n, i1 + n); }
      }
    }
  }
  /** Perna com quadril e joelho. `pts` = [z, y, rx, rz, peso no quadril, peso no joelho, some de longe, desvio para fora]. */
  function perna(M, nv, lado, x, canal, jz, jy, qz, qy, pts, lados, cor, solda) {
    tubo(M, nv, pts.map(function (p) { return [p[0], p[1], p[2], p[3], [p[5], p[4], 1], p[6], (p[7] || 0) * lado]; }), {
      x: lado * x, lados: lados, j: [[jy, jz, canal + 4], [qy, qz, canal]], cor: cor, duro: true, solda: solda,
      sombra: function (c, s, y) { return c * lado < -0.2 && y > jy * 0.9 ? 0.72 : 1; } });
  }

  // o corpo de cada um, à parte: as pernas e o pescoço se soldam nele
  var TRONCO = [
    [[-0.335, 0.5, 0.02, 0.03], [-0.315, 0.492, 0.06, 0.068, 1, 1], [-0.25, 0.478, 0.088, 0.1], [-0.15, 0.471, 0.085, 0.093, 1, 2], [-0.05, 0.467, 0.082, 0.09], [0.06, 0.454, 0.091, 0.113, 1, 1], [0.16, 0.444, 0.096, 0.13], [0.235, 0.456, 0.08, 0.112, 1, 2], [0.285, 0.477, 0.054, 0.076], [0.31, 0.49, 0.018, 0.028, 1, 2]],
    [[-0.205, 0.322, 0.01, 0.016], [-0.165, 0.298, 0.036, 0.044, 1, 2], [-0.105, 0.262, 0.063, 0.069], [-0.04, 0.236, 0.08, 0.083, 1, 1], [0.03, 0.223, 0.084, 0.09], [0.09, 0.233, 0.07, 0.081, 1, 1], [0.135, 0.258, 0.042, 0.053], [0.156, 0.274, 0.012, 0.018, 1, 2]],
    [[-0.96, 1.26, 0.07, 0.08], [-0.9, 1.21, 0.22, 0.22], [-0.7, 1.13, 0.3, 0.32, 1, 1], [-0.36, 1.03, 0.34, 0.41], [0.02, 1.0, 0.34, 0.425, 1, 1], [0.34, 1.02, 0.29, 0.415], [0.58, 1.08, 0.215, 0.36, 1, 1], [0.75, 1.13, 0.1, 0.21]],
    [[-0.86, 1.29, 0.07, 0.1], [-0.79, 1.26, 0.21, 0.25], [-0.58, 1.22, 0.285, 0.32, 1, 1], [-0.22, 1.16, 0.26, 0.295], [0.12, 1.15, 0.262, 0.335, 1, 1], [0.4, 1.19, 0.23, 0.36], [0.6, 1.2, 0.16, 0.28, 1, 1], [0.7, 1.21, 0.07, 0.14]],
    [[-0.075, 0.09, 0.008, 0.01], [-0.04, 0.085, 0.026, 0.028, 1, 1], [0.01, 0.086, 0.034, 0.037], [0.045, 0.1, 0.026, 0.031, 1, 1], [0.064, 0.112, 0.01, 0.014]],
    [[-0.25, 0.44, 0.01, 0.014], [-0.18, 0.475, 0.048, 0.048, 1, 1], [-0.05, 0.53, 0.074, 0.082], [0.07, 0.575, 0.06, 0.074, 1, 1], [0.145, 0.603, 0.018, 0.026]],
  ];

  function cao(nv) {
    var M = Molde(), longe = nv === 2, T = TRONCO[CAO], P = [0.49, 0.2, PESC], C = [0.645, 0.335, CABE], Y = [0.24, CABY, 1, 0, 1], s, k, B = [0.625, 0.42, MAND], NARIZ = [0x171211, 0, 0.55], UNHA = [0x2a2320, 0, 0.1];
    tubo(M, nv, T, { lados: [10, 7, 4], cor: function (z, a) { return a < -0.55 ? CLARO : z > 0.27 && a < 0.4 ? CLARO : PELO; }, forma: function (c, a, z) { return z > -0.1 && a < 0 ? 1 + a * 0.3 : a > 0.6 ? 0.93 : 1; } });
    // pescoço e cabeça: nuca, testa, o degrau dos olhos e o focinho
    tubo(M, nv, [[0.1, 0.455, 0.055, 0.075, [0, 0, 1]], [0.195, 0.532, 0.068, 0.088, [0, 0.15, 1]], [0.255, 0.598, 0.054, 0.067, [0, 0.6, 1], 1], [0.305, 0.65, 0.048, 0.056, [0.4, 1, 1]], [0.345, 0.683, 0.058, 0.058, 1, 1], [0.39, 0.692, 0.068, 0.064], [0.43, 0.682, 0.059, 0.056, 1, 2], [0.458, 0.663, 0.043, 0.0445], [0.5, 0.648, 0.034, 0.035, 1, 2], [0.545, 0.642, 0.0295, 0.0305], [0.562, 0.641, 0.016, 0.018, 1, 2]],
      { lados: [10, 6, 4], j: [C, P], g: Y, solda: [T, 0.035], cor: function (z, a) { return z > 0.468 ? MARCA : z < 0.3 && z > 0.17 && a < -0.35 ? CLARO : PELO; } });
    tubo(M, nv, [[0.545, 0.655, 0.01, 0.01, 1, 2], [0.562, 0.657, 0.0165, 0.0135], [0.577, 0.654, 0.008, 0.008]], { lados: [6, 5, 0], duro: true, j: [C, P], g: Y, cor: NARIZ });
    tubo(M, nv, [[0.41, 0.63, 0.034, 0.018], [0.48, 0.614, 0.028, 0.0155, 1, 2], [0.535, 0.611, 0.018, 0.011], [0.55, 0.612, 0.007, 0.005]], { lados: [6, 4, 0], duro: true, j: [B, C, P], g: Y, cor: MARCA, luz: 0.7 });
    if (!longe) { folha(M, [[-0.015, 0.622, 0.45], [0.015, 0.622, 0.45], [0.012, 0.621, 0.538], [-0.012, 0.621, 0.538]], [0xb05a60, 0, 0.1], [B, C, P], Y); olhos(M, nv, 0.0505, 0.694, 0.442, 0.0125, 0.75, [0x4a2a12, 0, 0.8], [C, P], Y); }
    for (s = -1; s <= 1; s += 2) {
      // orelha que levanta e dobra na ponta: a cara do vira-lata
      var O = [[0.735, 0.375, OREL], C, P];
      concha(M, [s * 0.026, 0.745, 0.407], [s * 0.069, 0.714, 0.35], [s * 0.052, 0.765, 0.372], [s * 0.056, 0.807, 0.402], [s * 0.097, 0.782, 0.362], [s * 0.084, 0.808, 0.386], MARCA, [0x8a5a4c, 0, 0], O, Y);
      folha(M, [[s * 0.056, 0.807, 0.402], [s * 0.084, 0.808, 0.386], [s * 0.097, 0.782, 0.362], [s * 0.113, 0.744, 0.414], [s * 0.09, 0.752, 0.428]], MARCA, O, Y, 1);
      perna(M, nv, s, 0.066, s < 0 ? QUAD : QUAD + 1, 0.185, 0.235, 0.185, 0.44, [[0.17, 0.55, 0.018, 0.045, 0, 0, 2, -0.03], [0.185, 0.47, 0.034, 0.07, 0.12, 0, 0, -0.002], [0.187, 0.395, 0.036, 0.054, 0.6, 0, 2], [0.18, 0.31, 0.03, 0.038, 0.95, 0.05], [0.172, 0.245, 0.0245, 0.031, 1, 0.35, 1], [0.18, 0.19, 0.0205, 0.024, 1, 0.9, 2], [0.186, 0.11, 0.0185, 0.0205, 1, 1], [0.189, 0.055, 0.0195, 0.022, 1, 1, 2], [0.196, 0.022, 0.0225, 0.027, 1, 1]], [7, 4, 3], function (z, a, k, y) { return y < 0.1 ? MARCA : a < -0.5 && y < 0.35 ? CLARO : PELO; }, [T, 0.03]);
      perna(M, nv, s, 0.066, s < 0 ? QUAD + 2 : QUAD + 3, -0.225, 0.225, -0.195, 0.45, [[-0.2, 0.55, 0.018, 0.07, 0, 0, 2, -0.03], [-0.205, 0.468, 0.035, 0.097, 0.12, 0, 0, -0.002], [-0.196, 0.385, 0.04, 0.083, 0.6, 0, 2], [-0.196, 0.31, 0.034, 0.058, 0.95, 0.05], [-0.218, 0.247, 0.025, 0.037, 1, 0.4, 1], [-0.25, 0.185, 0.0185, 0.025, 1, 1], [-0.267, 0.145, 0.0165, 0.026, 1, 1, 2], [-0.254, 0.08, 0.0165, 0.0185, 1, 1, 2], [-0.244, 0.022, 0.021, 0.025, 1, 1]], [7, 4, 3], function (z, a, k, y) { return y < 0.09 ? MARCA : a < -0.5 && y < 0.4 ? CLARO : PELO; }, [T, 0.035]);
      // as patas: dedos na frente, unha na ponta
      for (k = 0; k < 2; k++) { var pz = k ? -0.268 : 0.168, pw = k ? -0.36 : -0.5, q = s < 0 ? QUAD + k * 2 : QUAD + 1 + k * 2; tubo(M, nv, [[pz, 0.02, 0.016, 0.015, pw, 2], [pz + 0.03, 0.025, 0.0275, 0.0235, pw], [pz + 0.064, 0.018, 0.0265, 0.018, pw], [pz + 0.084, 0.009, 0.015, 0.009, pw, 2]], { x: s * 0.066, lados: [6, 4, 0], duro: true, j: k ? [[0.03, -0.248, q + 4], [0.225, -0.225, q + 4], [0.45, -0.195, q]] : [[0.03, 0.19, q + 4], [0.235, 0.185, q + 4], [0.44, 0.185, q]], cor: function (z) { return z > pz + 0.07 ? UNHA : MARCA; } }); }
    }
    var R = [-0.3, RABY, 1, 0, 1], RJ = [[0.525, -0.3, RABX]];
    tubo(M, nv, [[-0.29, 0.515, 0.024, 0.028, 0.05], [-0.345, 0.55, 0.024, 0.026, 0.35, 2], [-0.395, 0.61, 0.026, 0.029, 0.7], [-0.41, 0.68, 0.025, 0.028, 0.95, 1], [-0.39, 0.745, 0.019, 0.021, 1.12, 2], [-0.345, 0.785, 0.004, 0.005, 1.2]], { lados: [7, 5, 3], j: RJ, g: R, cor: function (z, a, k, y) { return y > 0.72 ? MARCA : a < -0.3 && z < -0.35 ? CLARO : PELO; } });
    if (!nv) {   // pelo comprido onde ele aparece no contorno: peito e rabo
      for (s = -1; s <= 1; s++) folha(M, [[s * 0.026 - 0.02, 0.455, 0.288], [s * 0.026 + 0.02, 0.455, 0.288], [s * 0.03, 0.4, 0.286 - Math.abs(s) * 0.02]], CLARO, null, null, 0.95);
      for (k = 0; k < 4; k++) { var w0 = 0.45 + k * 0.18, yy = 0.585 + k * 0.045, zz = [-0.392, -0.428, -0.436, -0.422][k]; folha(M, [[0, yy + 0.018, zz + 0.012, w0 + 0.1], [0, yy - 0.022, zz + 0.014, w0], [0, yy - 0.012, zz - 0.012, w0]], CLARO, RJ, R, 0.95); }
    }
    return M;
  }

  function galinha(nv, galo) {
    var M = Molde(), longe = nv === 2, T = TRONCO[GALINHA], P = [0.255, 0.075, PESC], C = [0.365, 0.145, CABE], Y = [0.09, CABY, 1, 0, 1], s, k, i, VERM = [0x9e1f1a, 0, 0.12], BICO = [0xc99a3e, 0, 0.2], PE = [0xb98b35, 0, 0.1], COLAR = galo ? [0xc7782a, 0, 0] : PELO, VERDE = [0x14302a, 0, 0.5];
    tubo(M, nv, T, { lados: [10, 7, 5], cor: PELO, forma: function (c, a) { return a > 0.5 ? 0.9 : 1; } });
    tubo(M, nv, [[0.05, 0.245, 0.04, 0.05, [0, 0, 1]], [0.1, 0.295, 0.043, 0.049, [0, 0.35, 1]], [0.125, 0.332, 0.029, 0.033, [0, 0.75, 1], 1], [0.139, 0.362, 0.021, 0.0235, [0.5, 1, 1], 2], [0.152, 0.386, 0.0235, 0.0235], [0.172, 0.39, 0.021, 0.021, 1, 1], [0.19, 0.385, 0.01, 0.012]], { lados: [9, 5, 4], j: [C, P], g: Y, solda: [T, 0.02], cor: function (z) { return z > 0.158 ? VERM : z > 0.07 ? COLAR : PELO; } });
    if (longe) folha(M, [[-0.007, 0.387, 0.188], [0.007, 0.387, 0.188], [0, 0.375, 0.222]], BICO, [C, P], Y);
    else tubo(M, nv, [[0.178, 0.387, 0.0095, 0.0095], [0.2, 0.384, 0.0065, 0.0075], [0.219, 0.374, 0.001, 0.0015]], { lados: [5, 4, 0], duro: true, j: [C, P], g: Y, cor: BICO });
    var cr = galo ? 1.7 : 1;
    folha(M, [[0, 0.4, 0.125], [0, 0.403, 0.195], [0, 0.405 + 0.03 * cr, 0.187], [0, 0.413 + 0.014 * cr, 0.175], [0, 0.41 + 0.036 * cr, 0.164], [0, 0.413 + 0.016 * cr, 0.151], [0, 0.41 + 0.034 * cr, 0.139], [0, 0.41 + 0.012 * cr, 0.13], [0, 0.406 + 0.022 * cr, 0.116]], VERM, [C, P], Y);
    if (!longe) {
      for (s = -1; s <= 1; s += 2) {
        folha(M, [[s * 0.006, 0.376, 0.19], [s * 0.012, 0.372, 0.17], [s * 0.014, 0.366 - 0.02 * cr, 0.171], [s * 0.01, 0.366 - 0.03 * cr, 0.179], [s * 0.007, 0.366 - 0.018 * cr, 0.189]], VERM, [C, P], Y);
        folha(M, [[s * 0.0245, 0.386, 0.151], [s * 0.0245, 0.379, 0.158], [s * 0.0235, 0.366, 0.152], [s * 0.0245, 0.377, 0.146]], [0xe8dcc6, 0, 0], [C, P], Y);          // o brinco branco
      }
      olhos(M, nv, 0.0192, 0.396, 0.171, 0.0056, 0.3, [0xb8641c, 0, 0.8], [C, P], Y);
    }
    // rabo em leque: penas que sobem em duas fileiras; o do galo são foices compridas
    var F = longe ? 1 : nv ? 2 : 3;
    for (k = -F; k <= F; k++) {
      var an = 1.02 - Math.abs(k) * 0.17, ca = Math.cos(an), sa = Math.sin(an), l = 0.135 - Math.abs(k) * 0.012, lx = k * 0.017, w = longe ? 0.045 : 0.026;
      folha(M, [[k * 0.007, 0.292, -0.14], [lx * 0.7, 0.292 + sa * l * 0.72 + ca * w, -0.14 - ca * l * 0.72 + sa * w], [lx, 0.292 + sa * l + ca * w * 0.5, -0.14 - ca * l + sa * w * 0.5], [lx * 1.1, 0.292 + sa * l * 0.96 - ca * w * 0.6, -0.14 - ca * l * 0.96 - sa * w * 0.6], [lx * 0.8, 0.292 + sa * l * 0.6 - ca * w, -0.14 - ca * l * 0.6 - sa * w]], MARCA, null, null, k & 1 ? 0.95 : 0.75);
    }
    if (galo) for (k = -1; k <= 1; k++) {
      var L = [[0.29, -0.15, 0.014], [0.38, -0.2, 0.024], [0.43, -0.27, 0.026], [0.41, -0.34, 0.022], [0.33, -0.385, 0.003]];
      pano(M, L.map(function (q, n) { return [[k * (0.01 + n * 0.012), q[0] + q[2] * 0.7, q[1] - q[2] * 0.2, 1, 1], [k * (0.014 + n * 0.014), q[0] - q[2] * 0.7, q[1] + q[2] * 0.5, 1, 0.8]]; }), VERDE);
    }
    for (s = -1; s <= 1; s += 2) {
      // asa fechada: um volume encostado no corpo, com as penas grandes saindo por trás
      if (longe) folha(M, [[s * 0.066, 0.29, 0.07], [s * 0.1, 0.24, 0.075], [s * 0.104, 0.205, 0.0], [s * 0.07, 0.235, -0.165], [s * 0.07, 0.295, -0.08]], MARCA, null, null, 0.85);
      else {
        tubo(M, nv, [[0.085, 0.262, 0.008, 0.018, 1, 0, s * -0.012], [0.055, 0.258, 0.02, 0.045, 1, 2, s * -0.004], [0.0, 0.25, 0.024, 0.058, 1, 0, s * 0.003], [-0.07, 0.25, 0.02, 0.05, 1, 0, 0], [-0.13, 0.262, 0.013, 0.031, 1, 2, s * -0.018], [-0.185, 0.278, 0.003, 0.008, 1, 0, s * -0.034]], { x: s * 0.071, lados: [7, 5, 0], cor: function (z, a) { return z > 0.0 && a > -0.4 ? PELO : [0xffffff, 1, 0.7]; } });
        folha(M, [[s * 0.06, 0.27, 0.07], [s * 0.2, 0.27, 0.075], [s * 0.2, 0.27, -0.08], [s * 0.06, 0.27, -0.07]], PELO, null, [0.06, 0.14, 0, s]); folha(M, [[s * 0.2, 0.27, 0.075], [s * 0.27, 0.27, 0.055], [s * 0.31, 0.27, 0.01], [s * 0.3, 0.27, -0.06], [s * 0.26, 0.27, -0.09], [s * 0.2, 0.27, -0.08]], MARCA, null, [0.06, 0.14, 0, s]);
      }
      perna(M, nv, s, 0.042, s < 0 ? QUAD : QUAD + 1, 0.022, 0.105, 0.0, 0.17, [[0.0, 0.235, 0.018, 0.03, 0, 0, 2, -0.008], [0.006, 0.185, 0.031, 0.043, 0.3, 0], [0.016, 0.14, 0.021, 0.026, 0.9, 0, 1], [0.021, 0.116, 0.011, 0.013, 1, 0.3, 2], [0.021, 0.108, 0.0085, 0.0095, 1, 0.5], [0.01, 0.055, 0.0072, 0.0078, 1, 1, 2], [0.012, 0.01, 0.0078, 0.009, 1, 1]], [6, 4, 3], function (z, a, q, y) { return y > 0.112 ? PELO : PE; }, [T, 0.012]);
      var PJ = [[0.105, 0.022, s < 0 ? JOEL : JOEL + 1], [0.17, 0, s < 0 ? QUAD : QUAD + 1]], x0 = s * 0.042;
      if (longe) folha(M, [[x0 - 0.012, 0.005, 0.0], [x0 + 0.012, 0.005, 0.0], [x0, 0.004, 0.055]], PE, PJ);
      else for (k = -1; k <= 2; k++) {   // três dedos para a frente e um para trás, em telhadinho
        var a0 = k === 2 ? Math.PI : k * 0.52, dl = k === 2 ? 0.026 : k ? 0.042 : 0.052, dx = Math.sin(a0), dz = Math.cos(a0); i = M.p.length / 3;
        vertice(M, x0 - dz * 0.0065, 0.003, 0.01 + dx * 0.0065, PE, 0.7, PJ); vertice(M, x0, 0.015, 0.01, PE, 1, PJ); vertice(M, x0 + dz * 0.0065, 0.003, 0.01 - dx * 0.0065, PE, 0.7, PJ); vertice(M, x0 + dx * dl, 0.004, 0.01 + dz * dl, PE, 0.9, PJ);
        M.i.push(i, i + 1, i + 3, i + 1, i + 2, i + 3);
      }
    }
    return M;
  }

  function boi(nv) {
    var M = Molde(), longe = nv === 2, T = TRONCO[BOI], P = [1.12, 0.56, PESC], C = [1.4, 1.1, CABE], Y = [0.62, CABY, 1, 0, 1], s, k, CASCO = [0x2a2420, 0, 0.12], CHIFRE = [0x6d6150, 0, 0.2], FOCINHO = [0x2b2523, 0, 0.4], pele = function (z, a) { return a < -0.75 && z < 0.5 ? MARCA : PELO; };
    tubo(M, nv, T, { lados: [11, 7, 5], cor: pele, forma: function (c, a) { return Math.pow(Math.abs(c) + 0.001, -0.14); } });
    // o cupim do zebu, que nasce das costas e desce para o pescoço
    tubo(M, nv, [[-0.02, 1.26, 0.07, 0.1], [0.13, 1.335, 0.125, 0.19], [0.29, 1.385, 0.14, 0.255, 1, 1], [0.44, 1.375, 0.125, 0.255], [0.6, 1.27, 0.09, 0.185, 1, 1], [0.74, 1.2, 0.05, 0.1]], { lados: [8, 5, 4], solda: [T, 0.09], cor: function (z, a) { return a > 0.6 ? [0xffffff, 1, 0.4] : PELO; } });
    tubo(M, nv, [[0.4, 1.1, 0.16, 0.28, [0, 0, 1]], [0.6, 1.19, 0.165, 0.31, [0, 0.12, 1], 1], [0.8, 1.27, 0.13, 0.235, [0, 0.55, 1]], [1.0, 1.365, 0.094, 0.16, [0.5, 1, 1], 1], [1.09, 1.42, 0.095, 0.122], [1.17, 1.405, 0.103, 0.112, 1, 1], [1.28, 1.3, 0.08, 0.092, 1, 2], [1.4, 1.185, 0.06, 0.07], [1.47, 1.115, 0.06, 0.062, 1, 2], [1.515, 1.07, 0.044, 0.044, 1, 1], [1.53, 1.055, 0.015, 0.018]],
      { lados: [10, 6, 4], j: [C, P], g: Y, solda: [T, 0.1], cor: function (z) { return z > 1.43 ? FOCINHO : z > 1.33 ? MARCA : PELO; } });
    tubo(M, nv, [[1.18, 1.31, 0.055, 0.055], [1.34, 1.18, 0.05, 0.05], [1.435, 1.095, 0.045, 0.045], [1.478, 1.055, 0.022, 0.022]], { lados: [6, 4, 0], duro: true, j: [[1.27, 1.16, MAND], C, P], g: Y, cor: MARCA, luz: 0.8 });
    // barbela: a pele solta do queixo ao peito, ondulada
    pano(M, [[[0, 0.98, 0.6, [0, 0, 1]], [0.012, 0.8, 0.62, [0, 0.03, 1], 0.7]], [[0, 1.03, 0.72, [0, 0.25, 1]], [-0.014, 0.77, 0.74, [0, 0.2, 1], 0.85]], [[0, 1.1, 0.86, [0, 0.6, 1]], [0.014, 0.87, 0.87, [0, 0.45, 1], 0.7]], [[0, 1.19, 0.99, [0.3, 0.9, 1]], [-0.01, 1.04, 0.99, [0.2, 0.8, 1], 0.85]], [[0, 1.27, 1.12, [0.7, 1, 1]], [0, 1.2, 1.12, [0.7, 1, 1], 0.8]]], PELO, [C, P], Y);
    if (!longe) olhos(M, nv, 0.0905, 1.4, 1.205, 0.021, 0.35, [0x2c1a10, 0, 0.9], [C, P], Y);
    if (!nv) olhos(M, 1, 0.03, 1.105, 1.515, 0.011, 1.1, OLHO, [C, P], Y);        // as ventas
    for (s = -1; s <= 1; s += 2) {
      tubo(M, nv, [[1.095, 1.49, 0.026, 0.026, 1, 0, s * 0.055], [1.085, 1.56, 0.021, 0.021, 1, 0, s * 0.088], [1.06, 1.63, 0.013, 0.013, 1, 0, s * 0.112], [1.03, 1.69, 0.002, 0.002, 1, 0, s * 0.118]], { lados: [6, 4, 0], duro: true, j: [C, P], g: Y, cor: CHIFRE });
      if (longe) folha(M, [[s * 0.04, 1.5, 1.1], [s * 0.08, 1.5, 1.1], [s * 0.12, 1.68, 1.05]], CHIFRE, [C, P], Y);
      // orelha comprida e caída, em concha virada para a frente
      concha(M, [s * 0.074, 1.475, 1.06], [s * 0.088, 1.41, 1.1], [s * 0.148, 1.345, 1.045], [s * 0.132, 1.385, 1.01], [s * 0.2, 1.33, 1.115], [s * 0.2, 1.165, 1.09], PELO, [0x8a6a58, 0, 0], [[1.45, 1.1, OREL], C, P], Y);
      perna(M, nv, s, 0.165, s < 0 ? QUAD : QUAD + 1, 0.48, 0.52, 0.45, 1.02, [[0.43, 1.3, 0.05, 0.12, 0, 0, 2, -0.06], [0.45, 1.1, 0.095, 0.2, 0.1, 0], [0.455, 0.92, 0.1, 0.16, 0.5, 0, 2], [0.462, 0.76, 0.08, 0.11, 0.88, 0], [0.473, 0.61, 0.056, 0.068, 1, 0.12, 2], [0.48, 0.54, 0.056, 0.063, 1, 0.5], [0.478, 0.47, 0.053, 0.057, 1, 0.95, 2], [0.47, 0.37, 0.039, 0.043, 1, 1, 2], [0.47, 0.2, 0.036, 0.04, 1, 1, 1], [0.476, 0.13, 0.046, 0.05, 1, 1, 2], [0.484, 0.1, 0.043, 0.05, 1, 1], [0.487, 0.094, 0.05, 0.06, 1, 1, 1], [0.5, 0.004, 0.058, 0.078, 1, 1]], [7, 4, 3], function (z, a, k, y) { return y < 0.097 ? CASCO : y < 0.5 ? MARCA : PELO; }, [T, 0.07]);
      perna(M, nv, s, 0.18, s < 0 ? QUAD + 2 : QUAD + 3, -0.8, 0.54, -0.68, 1.06, [[-0.7, 1.33, 0.06, 0.15, 0, 0, 2, -0.07], [-0.7, 1.12, 0.12, 0.25, 0.1, 0], [-0.688, 0.92, 0.112, 0.21, 0.5, 0, 2], [-0.7, 0.76, 0.083, 0.14, 0.88, 0.05], [-0.765, 0.63, 0.055, 0.085, 1, 0.25, 2], [-0.835, 0.535, 0.045, 0.064, 1, 0.8], [-0.838, 0.45, 0.042, 0.054, 1, 1, 2], [-0.815, 0.28, 0.036, 0.041, 1, 1, 2], [-0.79, 0.13, 0.046, 0.05, 1, 1, 2], [-0.782, 0.1, 0.043, 0.05, 1, 1], [-0.78, 0.094, 0.05, 0.06, 1, 1, 1], [-0.765, 0.004, 0.058, 0.078, 1, 1]], [7, 4, 3], function (z, a, k, y) { return y < 0.097 ? CASCO : y < 0.45 ? MARCA : PELO; }, [T, 0.08]);
    }
    tubo(M, nv, [[-0.93, 1.35, 0.035, 0.04, 0], [-0.995, 1.25, 0.026, 0.028, 0.1, 1], [-1.05, 1.05, 0.019, 0.02, 0.3, 1], [-1.07, 0.75, 0.014, 0.015, 0.7], [-1.07, 0.6, 0.036, 0.034, 0.88, 1], [-1.07, 0.5, 0.034, 0.03, 1, 1], [-1.07, 0.36, 0.005, 0.006, 1.1]], { lados: [6, 4, 3], j: [[1.32, -0.98, RABX]], g: [-0.98, RABY, -0.8, 0, 1], cor: function (z, a, k, y) { return y < 0.64 ? [0x1d1917, 0, 0] : PELO; } });
    return M;
  }

  function cavalo(nv) {
    var M = Molde(), longe = nv === 2, T = TRONCO[CAVALO], P = [1.26, 0.46, PESC], C = [1.82, 0.98, CABE], Y = [0.52, CABY, 1, 0, 1], s, k, CRINA = MARCA, CASCO = [0x2b2420, 0, 0.12];
    tubo(M, nv, T, { lados: [11, 7, 5], cor: PELO });
    tubo(M, nv, [[0.24, 1.2, 0.13, 0.24, [0, 0, 1]], [0.42, 1.31, 0.152, 0.33, [0, 0.05, 1], 1], [0.63, 1.47, 0.114, 0.255, [0, 0.45, 1]], [0.82, 1.66, 0.09, 0.185, [0, 0.9, 1], 1], [0.96, 1.81, 0.079, 0.132, [0.8, 1, 1]], [1.06, 1.83, 0.084, 0.115], [1.15, 1.755, 0.077, 0.113, 1, 2], [1.24, 1.645, 0.06, 0.088, 1, 1], [1.34, 1.53, 0.048, 0.063], [1.43, 1.43, 0.051, 0.057, 1, 2], [1.48, 1.375, 0.043, 0.045], [1.5, 1.35, 0.016, 0.018, 1, 2]], { lados: [10, 6, 4], j: [C, P], g: Y, solda: [T, 0.1], cor: function (z, a) { return z > 1.39 ? MARCA : z > 1.1 && z < 1.37 && a > 0.8 ? [0xd9cfbd, 0, 0] : PELO; } });   // estrela na testa
    tubo(M, nv, [[1.12, 1.665, 0.05, 0.05], [1.26, 1.515, 0.042, 0.04], [1.38, 1.39, 0.036, 0.028], [1.43, 1.345, 0.016, 0.013]], { lados: [6, 4, 0], duro: true, j: [[1.62, 1.12, MAND], C, P], g: Y, cor: function (z) { return z > 1.32 ? MARCA : PELO; }, luz: 0.85 });
    if (!longe) olhos(M, nv, 0.0755, 1.785, 1.125, 0.026, 0.35, [0x2a180e, 0, 0.9], [C, P], Y);
    if (!nv) olhos(M, 1, 0.04, 1.402, 1.468, 0.012, 0.9, OLHO, [C, P], Y);
    // crina: um pano só, da cernelha à nuca, caído para um lado, com a barra em pontas
    var L = [[0.2, 1.525, 0], [0.31, 1.6, 0.03], [0.42, 1.665, 0.15], [0.53, 1.725, 0.32], [0.64, 1.79, 0.55], [0.75, 1.855, 0.8], [0.86, 1.92, 0.95], [0.95, 1.955, 1]], R = [];
    for (k = 0; k < L.length; k += longe ? 7 : nv ? 1 : 1) {
      var q = L[k], cb = k > 6 ? 0.9 : k > 5 ? 0.5 : 0, w = [cb, q[2], 1], u0 = [0.35, 0.72, 1][Math.min(k, 2)], lar = (0.155 - k * 0.0085) * u0, cai = (k & 1 ? 0.31 : 0.2) * (1 - k * 0.04) * u0, lz = k & 1 ? 1.9 : 1.3;
      R.push([[-0.016, q[1] - 0.012, q[0] - 0.01, w, lz], [0.02, q[1] + 0.022, q[0] + 0.006, w, lz], [lar * 0.78, q[1] - 0.06 * u0, q[0] + 0.035 * u0, w, lz * 0.95], [lar, q[1] - 0.15 * u0, q[0] + 0.07 * u0, w, lz * 0.8], [lar * 0.98, q[1] - cai, q[0] + 0.1 * u0, w, lz * 0.65]]);
    }
    pano(M, R, CRINA, [C, P], Y);
    if (!longe) folha(M, [[-0.034, 1.94, 1.0], [0.036, 1.94, 1.0], [0.032, 1.865, 1.115], [0.012, 1.79, 1.2], [-0.006, 1.85, 1.145], [-0.024, 1.83, 1.155]], CRINA, [C, P], Y);
    for (s = -1; s <= 1; s += 2) {
      if (longe) folha(M, [[s * 0.028, 1.93, 0.99], [s * 0.07, 1.915, 1.0], [s * 0.056, 2.045, 1.02]], PELO, [[1.92, 1.0, OREL], C, P], Y, 0.75);
      else concha(M, [s * 0.026, 1.925, 1.02], [s * 0.074, 1.905, 1.0], [s * 0.054, 1.96, 0.985], [s * 0.03, 1.985, 1.025], [s * 0.078, 1.975, 1.005], [s * 0.052, 2.06, 1.03], PELO, [0x4a2c20, 0, 0], [[1.92, 1.0, OREL], C, P], Y);
      perna(M, nv, s, 0.138, s < 0 ? QUAD : QUAD + 1, 0.44, 0.6, 0.42, 1.16, [[0.39, 1.43, 0.045, 0.1, 0, 0, 2, -0.06], [0.41, 1.23, 0.09, 0.19, 0.1, 0], [0.42, 1.04, 0.088, 0.14, 0.5, 0, 2], [0.42, 0.88, 0.068, 0.098, 0.88, 0], [0.432, 0.7, 0.047, 0.058, 1, 0.12, 2], [0.44, 0.6, 0.049, 0.056, 1, 0.55], [0.438, 0.53, 0.043, 0.049, 1, 1, 2], [0.432, 0.36, 0.03, 0.035, 1, 1, 2], [0.437, 0.21, 0.032, 0.037, 1, 1, 1], [0.447, 0.16, 0.04, 0.045, 1, 1, 2], [0.462, 0.112, 0.036, 0.042, 1, 1], [0.466, 0.104, 0.044, 0.054, 1, 1, 1], [0.487, 0.004, 0.058, 0.077, 1, 1]], [7, 4, 3], function (z, q, i, y) { return y < 0.108 ? CASCO : y < 0.62 ? MARCA : PELO; }, [T, 0.07]);
      perna(M, nv, s, 0.15, s < 0 ? QUAD + 2 : QUAD + 3, -0.7, 0.62, -0.58, 1.2, [[-0.56, 1.45, 0.05, 0.15, 0, 0, 2, -0.06], [-0.58, 1.26, 0.13, 0.265, 0.1, 0], [-0.566, 1.05, 0.124, 0.222, 0.5, 0, 2], [-0.582, 0.88, 0.09, 0.148, 0.88, 0.05], [-0.655, 0.73, 0.052, 0.08, 1, 0.25, 2], [-0.737, 0.615, 0.043, 0.062, 1, 0.8], [-0.736, 0.53, 0.039, 0.052, 1, 1, 2], [-0.712, 0.36, 0.031, 0.037, 1, 1, 2], [-0.695, 0.21, 0.032, 0.037, 1, 1, 1], [-0.685, 0.16, 0.04, 0.045, 1, 1, 2], [-0.67, 0.112, 0.036, 0.042, 1, 1], [-0.666, 0.104, 0.044, 0.054, 1, 1, 1], [-0.645, 0.004, 0.058, 0.077, 1, 1]], [7, 4, 3], function (z, q, i, y) { return y < 0.108 ? CASCO : y < 0.55 ? MARCA : PELO; }, [T, 0.08]);
    }
    var RJ = [[1.4, -0.84, RABX]], RG = [-0.84, RABY, -0.8, 0, 1];
    tubo(M, nv, [[-0.82, 1.4, 0.035, 0.04, 0], [-0.9, 1.34, 0.045, 0.046, 0.1, 1], [-0.96, 1.18, 0.06, 0.056, 0.3, 1], [-0.985, 0.95, 0.072, 0.064, 0.55], [-0.975, 0.72, 0.064, 0.056, 0.8, 1], [-0.95, 0.54, 0.036, 0.032, 1, 1], [-0.93, 0.42, 0.006, 0.007, 1.1]], { lados: [7, 5, 3], j: RJ, g: RG, cor: CRINA });
    if (!nv) for (k = -1; k <= 1; k++) folha(M, [[k * 0.03 - 0.02, 0.8, -0.99, 0.72], [k * 0.03 + 0.02, 0.8, -0.99, 0.72], [k * 0.05, 0.38 + Math.abs(k) * 0.06, -0.95 + k * 0.015, 1.1]], CRINA, RJ, RG, 1.2);
    return M;
  }

  // Voando ou no chão: a asa aberta é uma peça à parte, que encolhe até sumir quando fecha.
  function asas(M, nv, y, z, dentro, li, lf, cIn, cOut, branco) {
    var longe = nv === 2;
    for (var s = -1; s <= 1; s += 2) {
      var x1 = s * (dentro + li), x2 = s * (dentro + li + lf), G = [dentro, li, 0, s], X = function (u) { return x1 + (x2 - x1) * u; };
      folha(M, [[s * dentro, y, z + cIn * 0.42], [x1, y, z + cIn * 0.5], [x1, y, z - cIn * 0.5], [s * dentro, y, z - cIn * 0.58]], PELO, null, G);
      // a barra clara no meio da asa: é ela que pisca quando o bando levanta
      if (branco) folha(M, [[x1 - s * li * 0.28, y + 0.003, z + cIn * 0.44], [x1 + s * lf * 0.16, y + 0.003, z + cIn * 0.46], [x1 - s * li * 0.02, y + 0.003, z - cIn * 0.44]], PELO, null, G, 2.6);
      if (longe) folha(M, [[x1, y, z + cIn * 0.5], [x2, y, z - cOut * 0.3], [x1, y, z - cIn * 0.5]], MARCA, null, G, 0.8);
      else if (nv) folha(M, [[x1, y, z + cIn * 0.5], [X(0.6), y, z + cOut * 0.35], [x2, y, z - cOut * 0.35], [X(0.55), y, z - cOut * 0.75], [x1, y, z - cIn * 0.5]], MARCA, null, G, 0.8);
      else {   // de perto, a ponta abre em dedos
        folha(M, [[x1, y, z + cIn * 0.5], [X(0.6), y, z + cOut * 0.35], [X(0.72), y, z + cOut * 0.1], [X(0.6), y, z - cOut * 0.45], [x1, y, z - cIn * 0.5]], MARCA, null, G, 0.8);
        for (var k = 0; k < 4; k++) { var a = 0.2 + k * 0.33, u = 0.62 - k * 0.05, zz = z + cOut * (0.22 - k * 0.19), l = 0.38 - k * 0.03, xp = u + l * Math.cos(a), zp = zz - Math.sin(a) * l * lf * 0.8; folha(M, [[X(u - 0.1), y, zz + cOut * 0.12], [X(xp - 0.05), y, zp + cOut * 0.13], [X(xp), y, zp - cOut * 0.04], [X(xp - 0.12), y, zp - cOut * 0.13], [X(u - 0.16), y, zz - cOut * 0.2]], MARCA, null, G, k & 1 ? 0.95 : 0.75); }
      }
    }
  }
  function ave(nv) {
    var M = Molde(), longe = nv === 2, T = TRONCO[AVE], P = [0.105, 0.045, PESC], Y = [0.045, CABY, 1, 0, 1], s, k, PATA = [0x7c4a40, 0, 0];
    tubo(M, nv, T, { lados: [8, 5, 4], cor: function (z, a) { return a > 0.5 ? MARCA : a < -0.5 ? [0xffffff, 1, -0.4] : PELO; } });
    tubo(M, nv, [[0.035, 0.108, 0.022, 0.026, 0], [0.056, 0.13, 0.019, 0.02, 0.8, 1], [0.07, 0.139, 0.0185, 0.0175, 1], [0.084, 0.137, 0.0135, 0.013, 1, 1], [0.093, 0.134, 0.004, 0.005, 1]], { lados: [8, 4, 3], j: [P], g: Y, cor: PELO, solda: [T, 0.008] });
    if (nv) folha(M, [[-0.004, 0.136, 0.086], [0.004, 0.136, 0.086], [0, 0.13, 0.108]], [0x2c2622, 0, 0], [P], Y);
    else tubo(M, nv, [[0.087, 0.1355, 0.0042, 0.0042], [0.111, 0.131, 0.0006, 0.0008]], { lados: [4, 3, 0], duro: true, j: [P], g: Y, cor: [0x2c2622, 0, 0.2] });
    pano(M, [[[-0.012, 0.094, -0.05], [0.012, 0.094, -0.05]], [[-0.021, 0.079, -0.153], [0.021, 0.079, -0.153]]], MARCA);
    if (nv === 1) for (s = -1; s <= 1; s += 2) {
      folha(M, [[s * 0.024, 0.118, 0.04], [s * 0.038, 0.098, 0.028], [s * 0.0365, 0.082, -0.02], [s * 0.012, 0.085, -0.118], [s * 0.022, 0.108, -0.04]], MARCA, null, null, 0.85);
      folha(M, [[s * 0.012 - 0.003, 0.065, 0.005], [s * 0.012 + 0.003, 0.065, 0.005], [s * 0.012, 0.0, 0.018]], PATA, [[0.065, 0.005, QUAD]]);
    }
    if (!nv) {
      olhos(M, nv, 0.0165, 0.142, 0.077, 0.0036, 0.35, [0x5a2a14, 0, 0.8], [P], Y);
      for (s = -1; s <= 1; s += 2) {
        // asa fechada, encostada, com a ponta passando da raiz do rabo
        tubo(M, nv, [[0.045, 0.108, 0.003, 0.008, 1, 0, s * -0.005], [0.025, 0.103, 0.008, 0.02, 1, 0, 0], [-0.02, 0.096, 0.008, 0.02, 1, 0, 0], [-0.065, 0.091, 0.005, 0.012, 1, 0, s * -0.013], [-0.118, 0.087, 0.001, 0.003, 1, 0, s * -0.021]], { x: s * 0.0295, lados: [6, 5, 0], duro: true, cor: MARCA });
        tubo(M, nv, [[0.0, 0.072, 0.007, 0.009], [0.004, 0.05, 0.003, 0.0035], [0.006, 0.004, 0.0022, 0.0026]], { x: s * 0.012, lados: [4, 3, 0], duro: true, j: [[0.065, 0.005, QUAD]], cor: function (z, a, i) { return i ? PATA : PELO; } });
        for (k = -1; k <= 1; k++) folha(M, [[s * 0.012 - 0.0022, 0.002, 0.005], [s * 0.012 + 0.0022, 0.002, 0.005], [s * 0.012 + k * 0.009, 0.0015, 0.025 - Math.abs(k) * 0.004]], PATA, [[0.065, 0.005, QUAD]]);
      }
    }
    asas(M, nv, 0.105, 0.01, 0.024, 0.07, 0.1, 0.075, 0.06, true);
    return M;
  }
  function garca(nv) {
    var M = Molde(), longe = nv === 2, T = TRONCO[GARCA], P = [0.6, 0.12, PESC], C = [0.9, 0.2, CABE], Y = [0.12, CABY, 1, 0, 1], s, k, PRETO = [0x1b1a18, 0, 0.1], BICO = [0xc79a2c, 0, 0.3];
    tubo(M, nv, T, { lados: [9, 7, 5], cor: function (z, a) { return a > 0.6 ? MARCA : PELO; } });
    // pescoço em S: sai do peito, recua e avança até a cabeça
    tubo(M, nv, [[0.06, 0.575, 0.034, 0.045, [0, 0, 1]], [0.125, 0.61, 0.03, 0.034, [0, 0.25, 1], 1], [0.172, 0.65, 0.021, 0.023, [0, 0.5, 1]], [0.19, 0.71, 0.017, 0.018, [0, 0.8, 1], 1], [0.16, 0.77, 0.015, 0.016, [0, 1, 1]], [0.145, 0.835, 0.015, 0.0155, [0.2, 1, 1], 1], [0.178, 0.893, 0.0165, 0.018, [0.8, 1, 1]], [0.212, 0.91, 0.0195, 0.019, 1, 1], [0.248, 0.906, 0.011, 0.011]], { lados: [8, 6, 4], j: [C, P], g: Y, cor: PELO, solda: [T, 0.02] });
    tubo(M, nv, [[0.243, 0.907, 0.0095, 0.0105], [0.31, 0.897, 0.006, 0.0065, 1, 1], [0.375, 0.885, 0.001, 0.0015]], { lados: [5, 4, 3], duro: true, j: [C, P], g: Y, cor: BICO });
    if (!longe) {
      olhos(M, nv, 0.0178, 0.915, 0.226, 0.0047, 0.4, [0xc9a21e, 0, 0.7], [C, P], Y);
      for (s = -1; s <= 1; s += 2) folha(M, [[s * 0.008, 0.922, 0.2], [s * 0.012, 0.912, 0.195], [s * 0.01, 0.875, 0.125]], PELO, [C, P], Y, 0.95);         // o penacho da nuca
      for (k = -2; k <= 2; k++) folha(M, [[k * 0.012 - 0.008, 0.545 - Math.abs(k) * 0.008, -0.12], [k * 0.012 + 0.008, 0.545 - Math.abs(k) * 0.008, -0.12], [k * 0.018, 0.405 - Math.abs(k) * 0.006, -0.325]], PELO, null, null, k & 1 ? 0.95 : 0.82);   // as penas finas das costas
    }
    for (s = -1; s <= 1; s += 2) {
      if (longe) folha(M, [[s * 0.052, 0.61, 0.06], [s * 0.08, 0.55, 0.03], [s * 0.06, 0.45, -0.17], [s * 0.02, 0.42, -0.29], [s * 0.035, 0.54, -0.1]], MARCA, null, null, 0.92);
      else tubo(M, nv, [[0.085, 0.595, 0.006, 0.02, 1, 0, s * -0.012], [0.04, 0.57, 0.016, 0.052], [-0.06, 0.525, 0.016, 0.056], [-0.17, 0.47, 0.009, 0.032, 1, 0, s * -0.018], [-0.275, 0.42, 0.002, 0.006, 1, 0, s * -0.045]], { x: s * 0.062, lados: [7, 5, 0], cor: MARCA });
      perna(M, nv, s, 0.032, s < 0 ? QUAD : QUAD + 1, -0.03, 0.27, 0.0, 0.47, [[0.0, 0.5, 0.018, 0.032, 0, 0], [-0.008, 0.44, 0.0125, 0.016, 0.7, 0, 1], [-0.015, 0.4, 0.0075, 0.009, 1, 0], [-0.028, 0.29, 0.0068, 0.0072, 1, 0.2, 1], [-0.03, 0.268, 0.0095, 0.0098, 1, 0.5], [-0.028, 0.245, 0.0066, 0.007, 1, 0.9, 1], [-0.01, 0.01, 0.006, 0.0062, 1, 1]], [6, 4, 3], function (z, a, k, y) { return y > 0.43 ? PELO : PRETO; });
      if (!longe) for (k = -1; k <= 1; k++) folha(M, [[s * 0.032 - 0.005, 0.008, -0.01], [s * 0.032 + 0.005, 0.008, -0.01], [s * 0.032 + k * 0.03, 0.004, 0.065]], PRETO, [[0.27, -0.03, s < 0 ? JOEL : JOEL + 1], [0.47, 0, s < 0 ? QUAD : QUAD + 1]]);
    }
    asas(M, nv, 0.58, -0.04, 0.05, 0.27, 0.36, 0.2, 0.17);
    return M;
  }

  // ── o buffer único ───────────────────────────────────────────────────────────────────────
  var pedacosDeIndice = [], malha = null, textura = null, D = new Float32Array(N * TX * 4), indice = null, aIndice = null, faixa = { start: 0, count: 0 };
  /** Onde a perna e o pescoço entram no corpo, a luz passa a ser a do corpo: a emenda some. */
  function soldar(M, n) {
    M.s.forEach(function (S) {
      var A = S[2], i, k;
      for (i = S[0]; i < S[1]; i++) {
        var x = M.p[i * 3], y = M.p[i * 3 + 1], z = M.p[i * 3 + 2];
        for (k = 0; k + 2 < A.length && A[k + 1][0] < z; k++);
        var a = A[k], b = A[k + 1], t = (z - a[0]) / (b[0] - a[0]); if (t < 0 || t > 1) continue;
        var cy = a[1] + (b[1] - a[1]) * t, rx = a[2] + (b[2] - a[2]) * t, ry = a[3] + (b[3] - a[3]) * t, u = x / rx, v = (y - cy) / ry, q = Math.sqrt(u * u + v * v) || 1, w = 1 - (q - 1) * Math.min(rx, ry) / S[3];
        if (w <= 0) continue; w = Math.min(1, w); w = w * w * (3 - 2 * w);
        var nx = u / rx, ny = v / ry, nz = -((b[2] - a[2]) * Math.abs(u) / rx + (b[3] - a[3]) * Math.abs(v) / ry + (b[1] - a[1]) * v / ry) / q / (b[0] - a[0]), l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, o = i * 3;
        nx = n[o] * (1 - w) + nx / l * w; ny = n[o + 1] * (1 - w) + ny / l * w; nz = n[o + 2] * (1 - w) + nz / l * w; l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        n[o] = nx / l; n[o + 1] = ny / l; n[o + 2] = nz / l;
      }
    });
  }
  function normais(M) {
    var n = new Float32Array(M.p.length), p = M.p, i, k;
    for (i = 0; i < M.i.length; i += 3) {
      var a = M.i[i] * 3, b = M.i[i + 1] * 3, c = M.i[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      var x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (k = 0; k < 3; k++) { var o = M.i[i + k] * 3; n[o] += x; n[o + 1] += y; n[o + 2] += z; }
    }
    for (i = 0; i < n.length; i += 3) { var l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    soldar(M, n);
    for (i = 0; i < M.t.length; i++) if (M.t[i]) { l = Math.sqrt(0.83 + 0.17 * n[i * 3 + 1]); for (k = 0; k < 3; k++) M.c[i * 3 + k] *= l; }      // a barriga recebe menos luz que as costas
    return n;
  }
  /** O molde em blocos de números prontos para copiar: um por atributo do buffer. */
  function fechar(M) {
    var nv = M.p.length / 3, n = normais(M), q = new Float32Array(nv * 4), J = [new Float32Array(nv * 4), new Float32Array(nv * 4), new Float32Array(nv * 4)], i, k;
    for (i = 0; i < nv; i++) { q[i * 4 + 1] = M.m[i * 2]; q[i * 4 + 2] = M.m[i * 2 + 1]; for (k = 0; k < 12; k++) J[k >> 2][i * 4 + (k & 3)] = M.j[i * 12 + k]; }
    return { nv: nv, i: M.i, b: [new Float32Array(M.p), n, new Float32Array(M.c), q, J[0], J[1], J[2], new Float32Array(M.g)] };
  }
  var montagem = 0;
  function montar() {
    var t0 = agora(), fazer = [cao, galinha, boi, cavalo, ave, garca], NOMES_A = ['position', 'normal', 'aCor', 'aQuem', 'aJ1', 'aJ2', 'aJ3', 'aG'], T = [3, 3, 3, 4, 4, 4, 4, 4], e, v, q, k, i, moldes = [], maximo = 0, total = 0, b = 0;
    for (e = 0; e < ESPECIES; e++) moldes.push([0, 1, 2].map(function (l) { return fechar(fazer[e](l)); }));
    var gl = [0, 1, 2].map(function (l) { return fechar(galinha(l, true)); });
    function molde(e, v, q) { return e === GALINHA && v === 0 ? gl[q] : moldes[e][q]; }
    for (e = 0; e < ESPECIES; e++) for (v = 0; v < VAGAS[e]; v++) { total += 4; for (q = 0; q < 3; q++) total += molde(e, v, q).nv; }
    var A = T.map(function (n) { return new Float32Array(total * n); });
    for (e = 0; e < ESPECIES; e++) for (v = 0; v < VAGAS[e]; v++) {
      var vaga = INICIO[e] + v, S = FICHA[e].sombra, par = { sombra: [b, b + 2, b + 1, b, b + 3, b + 2], tri: [0, 0, 0], idx: [null, null, null] };
      for (k = 0; k < 4; k++) { A[0].set([k === 0 || k === 3 ? -1 : 1, 0, k < 2 ? -1 : 1], (b + k) * 3); A[1].set([S[0], FICHA[e].perna, S[1]], (b + k) * 3); A[3].set([vaga, 0, 0, 1], (b + k) * 4); }
      b += 4;
      for (q = 0; q < 3; q++) {
        var M = molde(e, v, q);
        for (k = 0; k < 8; k++) A[k].set(M.b[k], b * T[k]);
        for (i = 0; i < M.nv; i++) A[3][(b + i) * 4] = vaga;
        var I = par.idx[q] = new Uint16Array(M.i.length); for (i = 0; i < I.length; i++) I[i] = M.i[i] + b;
        par.tri[q] = I.length / 3; b += M.nv;
      }
      pedacosDeIndice.push(par); maximo += par.idx[0].length + 6;
    }
    var g = new THREE.BufferGeometry();
    for (k = 0; k < 8; k++) g.setAttribute(NOMES_A[k], new THREE.BufferAttribute(A[k], T[k]));
    indice = new Uint16Array(maximo); aIndice = new THREE.BufferAttribute(indice, 1); aIndice.setUsage(THREE.DynamicDrawUsage);
    g.setIndex(aIndice); g.setDrawRange(0, 0);
    montagem = agora() - t0;
    return g;
  }

  function material() {
    return new THREE.ShaderMaterial({
      // transparente só por causa da sombra de contato: o bicho sai com alfa 1 e escreve no z como qualquer outro
      name: 'bichos', transparent: true, premultipliedAlpha: true, depthWrite: true, side: THREE.DoubleSide, fog: true,
      uniforms: Palco.uniformes({ dados: { value: textura }, solo: { value: Mundo.texSolo } }),
      vertexShader: [
        'attribute vec3 aCor; attribute vec4 aQuem; attribute vec4 aJ1; attribute vec4 aJ2; attribute vec4 aJ3; attribute vec4 aG;',
        'uniform highp sampler2D dados;',
        'varying vec4 vCor; varying vec3 vN; varying vec3 vP; varying vec4 vPelo; varying vec3 vA; varying vec3 vB; varying float vEscala;',
        '#include <fog_pars_vertex>',
        'vec4 L( int k ) { return texelFetch( dados, ivec2( k, int( aQuem.x + 0.5 ) ), 0 ); }',
        'float canal( float c ) { int i = int( c + 0.5 ); vec4 t = L( 4 + i / 4 ); i = i % 4; return i == 0 ? t.x : i == 1 ? t.y : i == 2 ? t.z : t.w; }',
        'void dobrar( inout vec3 p, inout vec3 n, vec4 j ) {', // em torno de um eixo X que passa em (y, z)
        '  if ( j.w == 0.0 ) return;',
        '  float a = canal( j.z ) * j.w, c = cos( a ), s = sin( a ); vec2 q = p.yz - j.xy;',
        '  p.yz = j.xy + vec2( c * q.x - s * q.y, s * q.x + c * q.y ); n.yz = vec2( c * n.y - s * n.z, s * n.y + c * n.z );',
        '}',
        'void main() {',
        '  vec4 onde = L( 0 ), giro = L( 1 ), a = L( 2 ), b = L( 3 ), chao = L( 8 );',
        '  vec3 p = position, n = normal; float cy = cos( onde.w ), sy = sin( onde.w );',
        '  vCor = aQuem.w > 0.5 ? vec4( 0.0 ) : vec4( aCor * aCor * ( 1.0 - aQuem.y ), aCor.r * aCor.r * aQuem.y ); vA = a.rgb; vB = b.rgb; vP = position; vPelo = vec4( aQuem.yz, a.w, giro.w ); vEscala = b.w; vec3 mundo;',
        '  if ( aQuem.w > 0.5 ) {', // a sombra: um quadrado deitado na ladeira
        '    float alto = max( onde.y - chao.z, 0.0 ), abre = 1.0 + alto * 0.25; vec2 q = p.xz * n.xz * giro.z * abre * 1.45;',
        '    q = vec2( cy * q.x + sy * q.y, cy * q.y - sy * q.x ) + vec2( sy, cy ) * sin( giro.x ) * n.y * giro.z;',
        '    mundo = vec3( onde.x + q.x, chao.z + chao.x * q.x + chao.y * q.y + 0.035, onde.z + q.y ); vN = vec3( p.xz, 2.0 ); vPelo.w = chao.w * ( 1.0 - 0.6 * giro.w ) / ( 1.0 + alto * 0.7 );',
        '  } else {',
        '    dobrar( p, n, aJ1 ); dobrar( p, n, aJ2 ); dobrar( p, n, aJ3 );',
        '    if ( abs( aG.w ) > 0.5 ) {', // asa em dois segmentos; fechada, some dentro do corpo
        '      float abre = canal( 10.0 ), d = ( abs( position.x ) - aG.x ) * abre, li = min( d, aG.y * abre ), lf = d - li, u = canal( 11.0 ), w = u + canal( 14.0 );',
        '      p.x = aG.w * ( aG.x + li * cos( u ) + lf * cos( w ) ); p.y += li * sin( u ) + lf * sin( w );',
        '      if ( lf > 0.001 ) u = w; n = vec3( -aG.w * sin( u ), cos( u ), 0.0 );',
        '    } else if ( aG.z > 0.0 ) {', // vira para o lado
        '      float g = canal( aG.y ) * aG.z, c = cos( g ), s = sin( g ); vec2 q = vec2( p.x, p.z - aG.x );',
        '      p.x = c * q.x + s * q.y; p.z = aG.x + c * q.y - s * q.x; n.xz = vec2( c * n.x + s * n.z, c * n.z - s * n.x );',
        '    } else if ( aG.z < 0.0 ) p.x += canal( aG.y ) * -aG.z;', // rabo comprido: balança de lado
        '    float c = cos( giro.y ), s = sin( giro.y ); p.xy = vec2( c * p.x - s * p.y, s * p.x + c * p.y ); n.xy = vec2( c * n.x - s * n.y, s * n.x + c * n.y );',
        '    c = cos( giro.x ); s = sin( giro.x ); p.yz = vec2( c * p.y - s * p.z, s * p.y + c * p.z ); n.yz = vec2( c * n.y - s * n.z, s * n.y + c * n.z );',
        '    p *= giro.z; mundo = onde.xyz + vec3( cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x ); vN = vec3( cy * n.x + sy * n.z, n.y, cy * n.z - sy * n.x );',
        '  }',
        '  vec4 mvPosition = viewMatrix * vec4( mundo, 1.0 );',
        '  gl_Position = projectionMatrix * mvPosition;',
        '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        '#include <common>',
        'uniform sampler2D solo; uniform vec3 luzSol; uniform vec3 luzCeu; uniform vec3 luzChao; uniform vec3 solDir;',
        'varying vec4 vCor; varying vec3 vN; varying vec3 vP; varying vec4 vPelo; varying vec3 vA; varying vec3 vB; varying float vEscala;',
        '#include <fog_pars_fragment>',
        'void main() {',
        '  float nd = length( vNevoa );',
        '  if ( vN.z > 1.5 ) { float r = 1.0 - smoothstep( 0.1, 1.0, length( vN.xy ) ); float k = r * vPelo.w * ( 1.0 - smoothstep( fogNear, fogFar, nd ) ); if ( k < 0.01 ) discard; gl_FragColor = vec4( vec3( 0.03, 0.035, 0.05 ) * k, k ); return; }',
        '  vec3 olho = -vNevoa / max( nd, 0.001 ), n = normalize( vN ); if ( dot( n, olho ) < 0.0 ) n = -n;',
        // pelo e pena: os fios da textura do chão, deitados ao longo do corpo; no peito e na cara, de cima para baixo
        '  float esc = abs( vEscala ), junto = 1.0 - smoothstep( 5.0, 16.0, nd ); vec3 nr = cross( dFdx( vP ), dFdy( vP ) ); float frente = smoothstep( 0.55, 0.9, abs( nr.z ) / max( length( nr ), 1e-9 ) );',
        '  float fio = mix( texture2D( solo, vec2( vP.z * 0.6 + vP.x * 0.4, vP.y - vP.z * 0.25 ) * esc ).r, texture2D( solo, vec2( vP.y * 0.6, vP.x * 1.1 ) * esc ).r, frente );',
        '  float marca = max( vPelo.y, 0.0 ), malha = texture2D( solo, vec2( vP.z + vP.x * 0.6, vP.y + vP.x * 0.35 ) * esc * 0.19 + vA.xy * 3.0 ).a;',
        '  if ( vPelo.z > 2.5 ) marca = max( marca, 0.75 * smoothstep( 0.1, 0.7, sin( vP.z * 62.0 + malha * 14.0 ) ) );',
        '  else if ( vPelo.z > 1.5 ) marca = max( marca * 0.5, smoothstep( -0.1, 0.35, sin( ( vP.y * 1.2 + vP.z * 0.8 + ( fio - 0.5 ) * 0.02 ) * 260.0 ) ) );',
        '  else if ( vPelo.z > 0.5 ) marca = smoothstep( 0.48, 0.53, malha + ( fio - 0.5 ) * 0.07 );',
        '  vec3 pele = mix( mix( vA, sqrt( vA ) * vec3( 0.86, 0.8, 0.7 ), max( -vPelo.y, 0.0 ) * step( vPelo.z, 0.5 ) ), vB, marca * 0.92 ) * ( 0.76 + 0.48 * fio ) * ( 0.9 + 0.2 * malha );',
        '  if ( vEscala < 0.0 ) {', // penas em escama, uma fileira por cima da outra, com a ponta escura
        '    vec2 e = vec2( -vP.z, vP.y + abs( vP.x ) * 0.6 ) * esc * esc * 6.0; e.x *= 0.8; e.y += 0.5 * mod( floor( e.x ), 2.0 ); float nitido = clamp( 1.3 - 1.6 * fwidth( e.x ), 0.0, 1.0 ); vec2 f = vec2( fract( e.x ), fract( e.y ) - 0.5 );',
        '    float ponta = smoothstep( 0.72, 0.98, f.x + f.y * f.y * 1.7 ); pele *= 1.0 + nitido * ( 0.12 * ( 1.0 - f.x ) - 0.26 * ponta ) * ( 1.0 - 0.7 * vA.g );',
        '  } else n = normalize( n + vec3( 0.0, ( fio - 0.5 ) * 0.5 * junto * vCor.a, 0.0 ) );', // cada fio pega a luz de um jeito
        '  vec3 c = vCor.rgb + vCor.a * pele;',
        '  float s = vPelo.w, nl = dot( n, solDir ), ceu = n.y * 0.5 + 0.5, beira = 1.0 - max( dot( n, olho ), 0.0 );',
        '  vec3 luz = luzSol * max( nl * 0.9 + 0.1, 0.0 ) * ( 1.0 - 0.9 * s ) + mix( luzChao, luzCeu, ceu ) * ( 1.0 - 0.4 * s );',
        '  luz += ( luzCeu * 0.5 + luzSol * 0.35 * ( 1.0 - s ) * max( -dot( olho, solDir ), 0.0 ) ) * beira * beira * beira * ( 0.35 + 0.65 * ceu );', // contorno de céu, e o pelo aceso contra o sol
        '  luz += luzesDePerto( cameraPosition + vNevoa, n ); luz *= 1.0 - 0.16 * clima[ 0 ].x;',   // vela, fogueira, poste, lanterna; molhado escurece
        '  c *= luz;',
        '  float liso = vPelo.y * ( 1.0 - vPelo.x ); if ( liso > 0.01 ) { float e = max( dot( n, normalize( olho + solDir ) ), 0.0 ); e *= e; e *= e; e *= e; e *= e; e *= e; c += ( luzSol * e * 0.6 * ( 1.0 - s ) + luzCeu * 0.04 ) * liso; }',
        '  gl_FragColor = vec4( c, 1.0 );',
        '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '#include <fog_fragment>',
        '}'].join('\n'),
    });
  }

  // ── estado ───────────────────────────────────────────────────────────────────────────────
  function F() { return new Float32Array(N); }
  var X = F(), Y = F(), Z = F(), RUMO = F(), AX = F(), AZ = F(), FASE = F(), MOV = F(), RITMO = F(), TEMPO = F(), PENSA = F(), DUR = F(), VEL = F(), VY = F(), TAM = F(), JEITO = F(), DIST = F(), PRESO = F(), GX = F(), GZ = F(), LUZ = F(), SOBRA = F(), LATIDO = F(), OLHA = F(), VOZ = F(), CANSA = F(), VX = F(), VZ = F(), CAI = F(), SENTA = F(), DEITA = F();
  var EST = new Uint8Array(N), ESP = new Uint8Array(N), ATO = new Uint8Array(N), COR = new Uint8Array(N), NIV = new Uint8Array(N), VISIVEL = new Uint8Array(N), NOFIO = new Uint8Array(N), NINHO = new Int16Array(N).fill(-1), SOLIDO = new Int32Array(N);
  var ninhos = null, vivos = 0, ligado = true, relogio = 0, quadro = 0, tempo = 0, hora = 16.5, px0 = 1e9, pz0 = 1e9, sorte = Sorte.de(63, 0, 0), sinal = -1, mostra = false, desenhados = 0, triangulos = 0, custo = 0, noite = 0;
  var corpo = { x: 0, y: 0, z: 0, raio: 0.2, altura: 0.6 }, bateu = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 }, lugarAf = { x: 0, y: 0, z: 0 };
  var AFX = new Float32Array(40), AFZ = new Float32Array(40), nAf = 0, relAf = 0, OP = { tom: 1, atraso: 0, y: 0 }, aoSoar = null;
  for (var ie = 0; ie < ESPECIES; ie++) for (var iv = 0; iv < VAGAS[ie]; iv++) ESP[INICIO[ie] + iv] = ie;

  function som(nome, v, x, y, z, tom, atraso) {
    if (aoSoar) aoSoar(nome, x, z);
    if (typeof Som === 'undefined') return;
    OP.tom = tom || 1; OP.atraso = atraso || 0; OP.y = y; Som.tocar(nome, v, x, z, OP);
  }
  function fundoEm(x, z) { return typeof Agua !== 'undefined' ? Agua.fundo(x, z) : 0; }
  /** Bicho desta espécie não pisa em (x, z): casa, água funda demais, beira do mapa. */
  function proibido(e, x, z) {
    if (Math.abs(x) > 1005 || Math.abs(z) > 1005) return true;
    if (typeof Construcoes !== 'undefined' && Construcoes.ocupa(x, z, FICHA[e].raio)) return true;
    return fundoEm(x, z) > FICHA[e].fundo;
  }
  function cabe(e, x, z) { return !proibido(e, x, z) && Colisao.livre(x, z, FICHA[e].raio + 0.08); }
  /** Dá para ir em linha reta de (x, z) até (x2, z2)? Olha de metro e meio em metro e meio. */
  function caminho(e, x, z, x2, z2) {
    var dx = x2 - x, dz = z2 - z, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dz * dz) / 1.5));
    for (var k = 1; k <= n; k++) if (!cabe(e, x + dx * k / n, z + dz * k / n)) return false;
    return true;
  }

  // ── onde cada grupo mora ─────────────────────────────────────────────────────────────────
  function ninho(e, x, z, r, n, extra) { ninhos.push({ e: e, x: x, z: z, r: r, n: n, dorme: 0, ativos: 0, fio: extra && extra.fio || null, pelagem: extra && extra.pelagem !== undefined ? extra.pelagem : -1, seco: !!(extra && extra.seco), id: ninhos.length }); }
  function povoarMapa() {
    ninhos = [];
    var m = typeof Estradas !== 'undefined' ? Estradas.mapa() : {}, s = Sorte.de(Mundo.semente, 63, 1), i, k, a, x, z;
    // quintal do sítio (o primeiro lugar aonde se vai), a fazenda e os fundos de algumas casas da Vila
    ninho(GALINHA, -690, 534, 5, 5); ninho(GALINHA, -428, -138, 6, 5); ninho(GALINHA, -168, 62, 5, 4); ninho(GALINHA, -846, 548, 5, 4);
    for (i = 0; m.casas && i < m.casas.length; i += 3) { a = m.casas[i]; k = a[3] * Math.PI / 2; ninho(GALINHA, a[1] - Math.sin(k) * 11, a[2] - Math.cos(k) * 11, 4.5, 3 + Math.floor(s() * 2)); }
    [[-682, 560], [-556, 672], [-585, 260], [-505, 262], [-418, 270], [-420, 190], [-268, 238], [-415, -160], [-172, 58], [180, 130], [300, 210], [470, 60], [520, 640], [-520, -565]].forEach(function (c, q) { ninho(CAO, c[0], c[1], 14, q === 2 || q === 4 ? 2 : 1); });
    [[-652, 486, 4], [-452, -196, 5], [-360, -120, 4], [-838, 610, 4], [-300, 470, 5], [-690, 380, 4], [-250, 110, 4], [60, 520, 4], [330, 560, 4], [-820, 260, 5], [-560, 20, 5]].forEach(function (c) { ninho(BOI, c[0], c[1], 13, c[2]); ninho(GARCA, c[0] + 3, c[1] - 4, 8, 2, { pelagem: 1, seco: true }); });
    [[-672, 462], [-398, -178], [-832, 582], [-330, 340], [-250, 560]].forEach(function (c) { ninho(CAVALO, c[0], c[1], 14, 1); });
    // bandos: praça, posto, estrada e campo
    [[-424, 257, 10, 1], [-566, 676, 6, 0], [-742, 706, 6, 0], [-704, 548, 5, 3], [-470, 262, 6, 1], [-560, 262, 6, 0], [290, 178, 10, 1], [300, 120, 10, 1], [480, 600, 6, 1]].forEach(function (c) { ninho(AVE, c[0], c[1], 3.2, c[2], { pelagem: c[3] }); });
    for (z = -15; z < 15; z++) for (x = -15; x < 15; x++) {
      var r = Sorte.de(Mundo.semente + 63, x, z);
      if (r() < 0.42) ninho(AVE, (x + 0.15 + r() * 0.7) * 66, (z + 0.15 + r() * 0.7) * 66, 3, 4 + Math.floor(r() * 4), { pelagem: r() < 0.6 ? 0 : 3 });
    }
    fios(m, s);
    // garças na beira de tudo o que é água parada
    if (typeof Agua !== 'undefined') {
      for (i = 0; i < Agua.corpos.length; i++) { var l = Agua.corpos[i]; if (!l.ret) for (k = 0; k < 2; k++) beira(l.x, l.z, s() * DOIS_PI); }
      for (i = 6; i < Agua.rio.length; i += 9) { var q = Agua.rio[i], d = i & 1 ? 1 : -1; if (s() < 0.7) beira(q.x, q.z, Math.atan2(q.nx * d, q.nz * d)); }
    }
  }
  /** Do meio da água para fora até ficar raso: é ali que a garça pesca. */
  function beira(x, z, a) {
    for (var d = 2; d < 40; d += 0.5) { var bx = x + Math.sin(a) * d, bz = z + Math.cos(a) * d, f = fundoEm(bx, bz); if (d > 3 && f < 0.3) { if (f > 0.02) ninho(GARCA, bx, bz, 2.5, 1, { pelagem: 0 }); return; } }
  }
  // Os fios são os de 45-cenario (mesma semente, mesma conta): só o do lado que nunca arrebenta.
  function fios(m, s) {
    if (!m.postes) return;
    for (var i = 0; i < m.postes.length; i++) {
      var d = m.postes[i], r = Sorte.de(Mundo.semente, 452, i), ant = null, resto = d[2] * 0.4;
      for (var k = 0; k + 1 < d[0].length; k++) {
        var a = m.nos[d[0][k]], b = m.nos[d[0][k + 1]];
        if (!a || !b) continue;
        var dx = b[0] - a[0], dz = b[1] - a[1], L = Math.sqrt(dx * dx + dz * dz), u = resto; dx /= L; dz /= L;
        for (; u < L; u += d[2]) {
          var p = { x: a[0] + dx * u - dz * d[1], z: a[1] + dz * u + dx * d[1], rumo: Math.atan2(dx, dz), torto: (r() - 0.5) * 0.09 }; r(); r();
          if (Estradas.ocupa(p.x, p.z, 0.2) || (typeof Construcoes !== 'undefined' && Construcoes.ocupa(p.x, p.z, 0.6))) continue;
          if (ant && s() < 0.45) ninho(AVE, (ant.x + p.x) / 2, (ant.z + p.z) / 2, 6, 3 + Math.floor(s() * 5), { fio: [ant, p], pelagem: s() < 0.6 ? 2 : 0 });
          ant = p;
        }
        resto = u - L;
      }
    }
  }
  var noFio = { x: 0, y: 0, z: 0, rumo: 0 };
  /** Ponto `u` (0..1) do fio esquerdo entre dois postes, com a barriga em 5 retas como o cenário desenha. */
  function pontoDoFio(f, u) {
    var a = f[0], b = f[1], k = Math.min(4, Math.floor(u * 5)), v = u * 5 - k, ya = Mundo.altura(a.x, a.z) + 7.05, yb = Mundo.altura(b.x, b.z) + 7.05, q, t;
    var ax = a.x - Math.cos(a.rumo) * 0.8, az = a.z + Math.sin(a.rumo) * 0.8, bx = b.x - Math.cos(b.rumo) * 0.8, bz = b.z + Math.sin(b.rumo) * 0.8;
    noFio.y = 0; for (q = 0; q < 2; q++) { t = (k + q) / 5; noFio.y += (ya * (1 - t) + yb * t - 4 * t * (1 - t) * 0.95) * (q ? v : 1 - v); }
    noFio.x = ax + (bx - ax) * u; noFio.z = az + (bz - az) * u; noFio.rumo = Math.atan2(bx - ax, bz - az);
    return noFio;
  }

  // ── nascer e sumir ───────────────────────────────────────────────────────────────────────
  function alcance() { return Palco.q.longe; }
  /** (x, z) com folga `r` está fora do que o jogador vê? Além da névoa, ou longe e às costas. */
  function escondido(x, z, r) {
    var dx = x - Jogador.pos.x, dz = z - Jogador.pos.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d - r > alcance() + 1) return true;
    var fx = -Math.sin(Jogador.yaw), fz = -Math.cos(Jogador.yaw);
    return d - r > 26 && (fx * dx + fz * dz) / d < -0.05;       // 1ª e 3ª pessoa cabem em 90 graus para cada lado
  }
  function tingir(i, e, n) {
    var L = PELAGENS[e], k = n.pelagem >= 0 ? n.pelagem : Math.floor(sorte() * L.length), P = L[k], o = i * TX * 4;
    if (e === GALINHA && i === INICIO[e]) P = [0xa8501c, 0x231a16, 0, 1.18];                  // o galo
    COR[i] = k; TAM[i] = P[3] * (0.94 + sorte() * 0.12);
    _c.set(P[0]).multiplyScalar(0.92 + sorte() * 0.16); D[o + 8] = _c.r; D[o + 9] = _c.g; D[o + 10] = _c.b; D[o + 11] = P[2];
    _c.set(P[1]); D[o + 12] = _c.r; D[o + 13] = _c.g; D[o + 14] = _c.b; D[o + 15] = FICHA[e].fibra;
  }
  function vagaLivre(e, galo) {
    for (var v = e === GALINHA && !galo ? 1 : 0; v < VAGAS[e]; v++) if (EST[INICIO[e] + v] === LIVRE) return INICIO[e] + v;
    return -1;
  }
  function criar(e, x, z, n, estado) {
    var i = vagaLivre(e, n.ativos === 0), k, o;
    if (i < 0) return -1;
    EST[i] = estado || CALMO; NINHO[i] = n.id; n.ativos++; vivos++;
    X[i] = x; Z[i] = z; Y[i] = Colisao.pisoEm(x, z, Mundo.altura(x, z) + 0.6); RUMO[i] = sorte() * DOIS_PI; AX[i] = x; AZ[i] = z;
    FASE[i] = sorte(); MOV[i] = RITMO[i] = TEMPO[i] = VEL[i] = VY[i] = PRESO[i] = GX[i] = GZ[i] = SOBRA[i] = LATIDO[i] = OLHA[i] = CANSA[i] = VX[i] = VZ[i] = CAI[i] = SENTA[i] = DEITA[i] = 0;
    JEITO[i] = 0.9 + sorte() * 0.2; PENSA[i] = sorte() * 0.4; DUR[i] = 1 + sorte() * 5; ATO[i] = sorte() < 0.6 ? 1 : 0; VOZ[i] = 3 + sorte() * 14; NIV[i] = 2; NOFIO[i] = 0; SOLIDO[i] = 0;
    LUZ[i] = typeof Pedacos !== 'undefined' && Pedacos.sombraEm ? Pedacos.sombraEm(x, z) : 0;
    tingir(i, e, n);
    o = i * TX * 4 + 16; for (k = 0; k < 16; k++) D[o + k] = 0;
    inclinar(i); posar(i, 1);
    return i;
  }
  function soltarCorpo(i) { if (SOLIDO[i]) { Colisao.remover(SOLIDO[i]); SOLIDO[i] = 0; } }
  function liberar(i) {
    if (EST[i] === LIVRE) return;
    soltarCorpo(i);
    EST[i] = LIVRE; vivos--; VISIVEL[i] = 0;
    var n = ninhos[NINHO[i]]; if (n) n.ativos--;
    NINHO[i] = -1;
  }
  function limpar() { for (var i = 0; i < N; i++) liberar(i); if (ninhos) for (i = 0; i < ninhos.length; i++) { ninhos[i].ativos = 0; ninhos[i].dorme = 0; } }

  function acordarNinho(n, chegando, jaVale) {
    var e = n.e, k, t, feitos = 0, cob = alcance();
    for (k = 0; k < n.n; k++) {
      if (chegando) {                                                       // o bando volta voando, de trás da névoa
        var a = sorte() * DOIS_PI, vx = Jogador.pos.x + Math.sin(a) * (cob + 4), vz = Jogador.pos.z + Math.cos(a) * (cob + 4), i = criar(e, vx, vz, n, POUSA);
        if (i < 0) break;
        if (n.fio) { pontoDoFio(n.fio, 0.14 + 0.72 * (k + 0.3 + sorte() * 0.4) / n.n); AX[i] = noFio.x; AZ[i] = noFio.z; CAI[i] = noFio.y; NOFIO[i] = 1; }
        else { for (t = 0; t < 8; t++) { AX[i] = n.x + (sorte() - 0.5) * 2 * n.r; AZ[i] = n.z + (sorte() - 0.5) * 2 * n.r; if (cabe(e, AX[i], AZ[i])) break; } if (t === 8) { liberar(i); continue; } CAI[i] = Mundo.altura(AX[i], AZ[i]); }
        Y[i] = CAI[i] + 14 + sorte() * 8; feitos++; continue;
      }
      if (n.fio) { pontoDoFio(n.fio, 0.14 + 0.72 * (k + 0.3 + sorte() * 0.4) / n.n); if (!jaVale && !escondido(noFio.x, noFio.z, 1.5)) continue; i = criar(e, noFio.x, noFio.z, n, CALMO); if (i < 0) break; Y[i] = noFio.y; NOFIO[i] = 1; RUMO[i] = noFio.rumo + (sorte() < 0.75 ? 1 : -1) * 1.5708; ATO[i] = 0; feitos++; continue; }
      for (t = 0; t < 10; t++) {
        var r = Math.sqrt(sorte()) * n.r, b = sorte() * DOIS_PI, x = n.x + Math.sin(b) * r, z = n.z + Math.cos(b) * r;
        if ((!jaVale && !escondido(x, z, 1.5)) || !cabe(e, x, z) || (e === BOI && typeof Estradas !== 'undefined' && Estradas.ocupa(x, z, 1))) continue;
        if (criar(e, x, z, n, CALMO) >= 0) feitos++;
        break;
      }
    }
    if (!feitos) n.dorme = tempo + 20; else n.dorme = 0;
  }
  /** Meio segundo entre uma volta e outra: quem chegou perto acorda, quem ficou longe some. */
  function cuidarDosNinhos(jaVale) {
    var p = Jogador.pos, cob = alcance(), i, d, dx, dz; lerClima();
    for (i = 0; i < N; i++) {
      if (EST[i] === LIVRE) continue;
      dx = X[i] - p.x; dz = Z[i] - p.z; d = Math.sqrt(dx * dx + dz * dz);
      if (ninhos[NINHO[i]] && ninhos[NINHO[i]].dorme < 1e8 && recolhido(ESP[i]) && escondido(X[i], Z[i], 3)) { liberar(i); continue; }      // foi dormir, sem ninguém ver
      if (d > cob + (EST[i] === VOA ? 6 : 22)) { var q = ninhos[NINHO[i]]; if (EST[i] === VOA && q) q.dorme = Math.max(q.dorme, tempo + 45 + sorte() * 60); liberar(i); }
    }
    if (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.morto) return;
    // do mais perto para o mais longe: as vagas são poucas e valem mais onde o jogador está
    for (var vez = 0; vez < (jaVale ? 24 : 3); vez++) {
      var melhor = -1, menor = 1e9, como = 0;
      for (i = 0; i < ninhos.length; i++) {
        var n = ninhos[i];
        if (n.ativos > 0 || n.dorme > tempo || recolhido(n.e)) continue;
        dx = n.x - p.x; dz = n.z - p.z; if (dx > cob + 30 || dx < -cob - 30 || dz > cob + 30 || dz < -cob - 30) continue;
        d = Math.sqrt(dx * dx + dz * dz);
        if (d >= menor || d > cob + n.r + 14) continue;
        var c = jaVale || escondido(n.x, n.z, n.r + 2) ? 1 : (n.e === AVE || n.e === GARCA) && n.voltou && d > 16 ? 2 : 0;
        if (c && (vagaLivre(n.e, true) >= 0 || cederVaga(n.e, d + 25))) { melhor = i; menor = d; como = c; }
      }
      if (melhor < 0) break;
      n = ninhos[melhor];
      if (typeof Afogados !== 'undefined' && Afogados.perto(n.x, n.z, 16) > 0) { n.dorme = tempo + 5; continue; }      // com Afogado ali, ninguém mora
      acordarNinho(n, como === 2, jaVale);
    }
  }
  /** Sem vaga: um grupo da mesma espécie, mais longe que `d` e fora da vista, dá o lugar. */
  function cederVaga(e, d) {
    for (var v = 0; v < VAGAS[e]; v++) {
      var i = INICIO[e] + v;
      if (EST[i] === LIVRE || DIST[i] < d || EST[i] >= ESPERA || !escondido(X[i], Z[i], 3)) continue;
      var q = NINHO[i], k, j, pode = true;
      for (k = 0; k < VAGAS[e]; k++) { j = INICIO[e] + k; if (EST[j] !== LIVRE && NINHO[j] === q && (EST[j] >= ESPERA || !escondido(X[j], Z[j], 3))) pode = false; }
      if (!pode) continue;                                                    // o grupo sai inteiro ou não sai
      for (k = 0; k < VAGAS[e]; k++) if (NINHO[INICIO[e] + k] === q) liberar(INICIO[e] + k);
      return true;
    }
    return false;
  }

  // ── cabeça ───────────────────────────────────────────────────────────────────────────────
  function lerAfogados() {
    nAf = 0;
    if (typeof Afogados === 'undefined' || !Afogados.ativos) return;
    for (var i = 0; i < 40; i++) if (Afogados.lugar(i, lugarAf)) { AFX[nAf] = lugarAf.x; AFZ[nAf] = lugarAf.z; nAf++; }
  }
  var afD = 0, afX = 0, afZ = 0;
  function afogadoPerto(x, z) {
    var m = 1e9;
    for (var k = 0; k < nAf; k++) { var dx = AFX[k] - x, dz = AFZ[k] - z, d = dx * dx + dz * dz; if (d < m) { m = d; afX = AFX[k]; afZ = AFZ[k]; } }
    afD = Math.sqrt(m);
    return afD;
  }
  function mudar(i, estado, dura) { EST[i] = estado; TEMPO[i] = 0; DUR[i] = dura; if (estado !== CALMO) soltarCorpo(i); }
  /** Foge de (fx, fz): procura um rumo livre, do mais direto ao mais torto. */
  function fugir(i, fx, fz, longe) {
    var e = ESP[i], a = Math.atan2(X[i] - fx, Z[i] - fz) + (sorte() - 0.5) * 0.6, d = longe * (0.8 + sorte() * 0.5), k, s = sorte() < 0.5 ? 1 : -1;
    if (EST[i] === LIVRE || EST[i] >= ESPERA) return;
    if (e === AVE || e === GARCA) { decolar(i, fx, fz, sorte() * (e === AVE ? 0.45 : 0.3)); return; }
    for (k = 0; k < 9; k++) {
      var b = a + s * (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.55, dd = k > 4 ? d * 0.5 : d, x = X[i] + Math.sin(b) * dd, z = Z[i] + Math.cos(b) * dd;
      if (caminho(e, X[i], Z[i], x, z)) break;
    }
    if (k === 9) { x = X[i] + Math.sin(a) * 2; z = Z[i] + Math.cos(a) * 2; }
    if (EST[i] !== FOGE) {
      if (e === GALINHA) som('galinha-susto', 0.8, X[i], Y[i], Z[i], 0.95 + sorte() * 0.15);
      else if (e === CAVALO) som('cavalo-relincha', 0.9, X[i], Y[i], Z[i], 1);
      else if (e === BOI && sorte() < 0.3) som('boi-muge', 0.7, X[i], Y[i], Z[i], 1.12);
    }
    mudar(i, FOGE, 3 + sorte() * 3); AX[i] = x; AZ[i] = z; PRESO[i] = 0;
  }
  function decolar(i, fx, fz, atraso) {
    mudar(i, ESPERA, atraso);
    var a = Math.atan2(X[i] - fx, Z[i] - fz) + (sorte() - 0.5) * 1.1, k, s = sorte() < 0.5 ? 1 : -1, b = a, c = 0.78, h = 0.62;
    for (k = 0; k < 7; k++) { // o lado que tem céu livre por 14 m
      b = a + s * (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.6;
      if (!Colisao.raio(X[i], Y[i] + 0.35, Z[i], Math.sin(b) * c, h, Math.cos(b) * c, 14, bateu)) break;
    }
    AX[i] = b; VEL[i] = ESP[i] === AVE ? 6.5 + sorte() * 2.5 : 4.6;
    var n = ninhos[NINHO[i]]; if (n) { n.voltou = true; n.dorme = tempo + 40 + sorte() * 50; }
  }
  /** O bando inteiro sai junto: um só susto por ninho. */
  function espantarBando(q, fx, fz) {
    var n = ninhos[q], tem = 0, x = 0, y = 0, z = 0, e = 0;
    for (var i = 0; i < N; i++) if (NINHO[i] === q && EST[i] > LIVRE && EST[i] < ESPERA) { decolar(i, fx, fz, 0.02 + sorte() * 0.5); tem++; x += X[i]; y += Y[i]; z += Z[i]; e = ESP[i]; }
    if (!tem) return;
    if (e === GARCA) som('garca', 0.8, x / tem, y / tem, z / tem, n.seco ? 1.2 : 1); else som('bando-voa', Math.min(1.1, 0.45 + tem * 0.1), x / tem, y / tem, z / tem, 1);
  }

  function aoBarulho(x, z, raio, origem) {
    if (!vivos || !(raio > 6.5) || origem === 'passo') return;
    for (var i = 0; i < N; i++) {
      var s = EST[i];
      if (s === LIVRE || s >= ESPERA) continue;
      var F0 = FICHA[ESP[i]], dx = X[i] - x, dz = Z[i] - z, d = Math.sqrt(dx * dx + dz * dz), a = raio * F0.ouve;
      if (d > a) continue;
      if (ESP[i] === AVE || ESP[i] === GARCA) espantarBando(NINHO[i], x, z);
      else if (raio > 25) fugir(i, x, z, ESP[i] === GALINHA ? 9 : 24);
      else if (s !== FOGE && s !== LATE) { mudar(i, ALERTA, 2 + sorte() * 2); OLHA[i] = Math.atan2(x - X[i], z - Z[i]); }
    }
  }
  Eventos.ouvir('barulho', aoBarulho);
  var chuva = 0, noitePresa = -1;
  function lerClima() {
    if (typeof Clima !== 'undefined') { hora = Clima.hora; chuva = Clima.chuva; }
    noite = noitePresa >= 0 ? noitePresa : hora >= 19.5 || hora < 5 ? 1 : hora > 17.6 ? (hora - 17.6) / 1.9 : hora < 6 ? 6 - hora : 0;
  }
  /** Ninho quieto: à noite ninguém voa nem cisca, e na chuva forte o bando está abrigado. */
  function recolhido(e) { return e === AVE ? noite > 0.75 || chuva > 0.35 : e === GARCA || e === GALINHA ? noite > 0.9 : false; }

  function passear(i, r) { // um ponto alcançável em volta do ninho
    var n = ninhos[NINHO[i]], e = ESP[i];
    for (var k = 0; k < 5; k++) {
      var a = sorte() * DOIS_PI, d = Math.sqrt(sorte()) * r, x = n.x + Math.sin(a) * d, z = n.z + Math.cos(a) * d, dx = x - X[i], dz = z - Z[i], L = Math.sqrt(dx * dx + dz * dz);
      if (L < 0.4) continue;
      var m = e === GALINHA || e === AVE ? 1.6 : e === BOI ? 5 : e === GARCA ? 1.5 : 14; if (L > m && dentroDoNinho(i, n)) { x = X[i] + dx / L * m; z = Z[i] + dz / L * m; }
      if (e === GARCA && !n.seco && fundoEm(x, z) < 0.02) continue;
      if (caminho(e, X[i], Z[i], x, z)) { mudar(i, ANDA, 4 + L * 3 / FICHA[e].andar); AX[i] = x; AZ[i] = z; return true; }
    }
    return false;
  }
  function dentroDoNinho(i, n) { var dx = X[i] - n.x, dz = Z[i] - n.z; return dx * dx + dz * dz < (n.r + 6) * (n.r + 6); }
  function calmar(i) { mudar(i, CALMO, 2 + sorte() * (ESP[i] === BOI || ESP[i] === CAVALO ? 14 : ESP[i] === GARCA ? 12 : 4)); ATO[i] = ESP[i] === CAO ? jeitoDoCao(i) : sorte() < 0.72 ? 1 : 0; }
  /** 0 parado, 1 fareja, 2 senta, 3 deita, 4 senta e se coça. À noite, quase sempre deita. */
  function jeitoDoCao(i) { var r = sorte(), a = noite > 0.6 && r < 0.7 ? 3 : r < 0.25 ? 2 : r < 0.42 ? 3 : r < 0.54 ? 4 : r < 0.82 ? 1 : 0; if (a === 3) DUR[i] = 9 + sorte() * 16; else if (a === 4) DUR[i] = 3.5 + sorte() * 2.5; return a; }

  function pensar(i, dt) {
    var e = ESP[i], F0 = FICHA[e], s = EST[i], p = Jogador.pos, dx = p.x - X[i], dz = p.z - Z[i], d = DIST[i], n = ninhos[NINHO[i]], v2 = Jogador.vx * Jogador.vx + Jogador.vz * Jogador.vz;
    var medo = F0.medo * (Jogador.agachado ? 0.45 : v2 > 16 ? 1.7 : v2 < 0.05 ? 0.7 : 1), ave = e === AVE || e === GARCA;
    if (NOFIO[i]) medo *= 0.6;
    if (nAf) afogadoPerto(X[i], Z[i]); else afD = 1e9;
    if (ave) {
      if (s >= ESPERA) return;
      if (afD < F0.medoAf) { espantarBando(NINHO[i], afX, afZ); return; }
      if (d < medo && Math.abs(p.y - Y[i]) < 9) { espantarBando(NINHO[i], p.x, p.z); return; }
    } else if (e === CAO) {
      if (afD < F0.medoAf && s !== FOGE) { fugir(i, afX, afZ, 11); return; }
      if (afD < 25 && s !== FOGE) { if (s !== LATE) { mudar(i, LATE, 1e9); LATIDO[i] = 0.2 + sorte() * 0.5; } OLHA[i] = Math.atan2(afX - X[i], afZ - Z[i]); return; }
      if (s === LATE && afD > 29) { mudar(i, ALERTA, 3); return; }
      if (d < medo && s !== FOGE) { if (v2 > 1 && !Jogador.agachado) fugir(i, p.x, p.z, 6); else { mudar(i, ALERTA, 2); OLHA[i] = Math.atan2(dx, dz); } return; }
      if (s === SEGUE) {
        var nx = X[i] - n.x, nz = Z[i] - n.z;
        if (TEMPO[i] > DUR[i] || d > 45 || nx * nx + nz * nz > 85 * 85) { CANSA[i] = 40 + sorte() * 40; if (!passear(i, n.r)) calmar(i); return; }
        if (d > 9.5) { AX[i] = p.x; AZ[i] = p.z; ATO[i] = d > 17 ? 1 : 0; VEL[i] = 1; } else if (d < 6.5) VEL[i] = 0;
        return;
      }
      if ((s === CALMO || s === ANDA) && CANSA[i] <= 0 && d < 17 && sorte() < 0.25) { mudar(i, SEGUE, 25 + sorte() * 35); VEL[i] = 0; return; }
    } else {
      if (afD < F0.medoAf) { if (s !== FOGE || TEMPO[i] > 1.2) fugir(i, afX, afZ, e === GALINHA ? 9 : 22); return; }
      if (d < medo) { if (s !== FOGE || TEMPO[i] > 1) { if (e === GALINHA || v2 > 9) fugir(i, p.x, p.z, e === GALINHA ? 5.5 : 14); else afastarSe(i, p.x, p.z); } return; }
    }
    if (s === FOGE) { if (TEMPO[i] > DUR[i] || (AX[i] - X[i]) * (AX[i] - X[i]) + (AZ[i] - Z[i]) * (AZ[i] - Z[i]) < 0.5) { mudar(i, ALERTA, 2 + sorte() * 3); OLHA[i] = Math.atan2(dx, dz); } return; }
    if (s === ALERTA) { if (TEMPO[i] > DUR[i]) { if (dentroDoNinho(i, n) || !passear(i, n.r)) calmar(i); } return; }
    if (s === ANDA) { if (TEMPO[i] > DUR[i] || PRESO[i] > 0.8) { PRESO[i] = 0; calmar(i); } return; }
    if (s === CALMO) {
      // de longe já repara em quem chega: o gado ergue a cabeça e encara
      if ((e === BOI || e === CAVALO) && d < 15 && TEMPO[i] > 1.5 && ATO[i] === 1 && sorte() < 0.2) { ATO[i] = 0; TEMPO[i] = 0; DUR[i] = 4 + sorte() * 4; }
      if (TEMPO[i] > DUR[i]) { if (NOFIO[i] || sorte() < 0.35 || !passear(i, n.r)) { calmar(i); if (NOFIO[i]) ATO[i] = 0; } }
    }
  }
  function afastarSe(i, fx, fz) { // sem susto: anda uns metros para o lado
    var a = Math.atan2(X[i] - fx, Z[i] - fz) + (sorte() - 0.5) * 1.2, k;
    for (k = 0; k < 5; k++) { var b = a + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.7, x = X[i] + Math.sin(b) * 6, z = Z[i] + Math.cos(b) * 6; if (caminho(ESP[i], X[i], Z[i], x, z)) { mudar(i, ANDA, 12); AX[i] = x; AZ[i] = z; return; } }
  }

  // ── corpo ────────────────────────────────────────────────────────────────────────────────
  function inclinar(i) { // ladeira debaixo do bicho
    var h = 0.35 + FICHA[ESP[i]].corpo * 0.4, x = X[i], z = Z[i];
    GX[i] = limitar((Mundo.altura(x + h, z) - Mundo.altura(x - h, z)) / (2 * h), -0.6, 0.6); GZ[i] = limitar((Mundo.altura(x, z + h) - Mundo.altura(x, z - h)) / (2 * h), -0.6, 0.6);
  }
  function andar(i, vel, dt) {
    var e = ESP[i], F0 = FICHA[e], tx = AX[i] - X[i], tz = AZ[i] - Z[i], L = Math.sqrt(tx * tx + tz * tz), g = Math.atan2(tx, tz) - RUMO[i];
    if (L < 0.15) return 0;
    g -= Math.round(g / DOIS_PI) * DOIS_PI; RUMO[i] += g * Math.min(1, F0.gira * dt * (vel > F0.trote ? 1.5 : 1));
    var frente = Math.cos(g), passo = Math.min(L, vel * dt * Math.max(e === BOI || e === CAVALO ? 0.15 : 0.3, frente)), mx = Math.sin(RUMO[i]) * passo, mz = Math.cos(RUMO[i]) * passo;
    var x = X[i], z = Z[i], olha = F0.raio + 0.25;
    if (proibido(e, x + Math.sin(RUMO[i]) * olha + mx, z + Math.cos(RUMO[i]) * olha + mz)) { // vira de lado; se já está dentro do proibido, deixa sair
      PRESO[i] += dt; if (!proibido(e, x, z)) { if (PRESO[i] > 0.4) { if (EST[i] === FOGE) fugir(i, x + Math.sin(RUMO[i]) * 3, z + Math.cos(RUMO[i]) * 3, 7); else if (EST[i] === SEGUE) VEL[i] = 0; PRESO[i] = 1; } return 0; }
    }
    corpo.x = x; corpo.y = Y[i]; corpo.z = z; corpo.raio = F0.raio; corpo.altura = F0.alto;
    Colisao.mover(corpo, mx, mz);
    var ax = corpo.x - x, az = corpo.z - z, andou = Math.sqrt(ax * ax + az * az);
    if (andou > passo * 1.6 + 0.01) andou = passo;
    if (proibido(e, corpo.x, corpo.z) && !proibido(e, x, z)) return 0;      // deslizou para dentro de uma soleira: não vai
    X[i] = corpo.x; Z[i] = corpo.z;
    if (andou < passo * 0.35) PRESO[i] += dt; else PRESO[i] = Math.max(0, PRESO[i] - dt);
    if (PRESO[i] > 0.9 && EST[i] === FOGE) { PRESO[i] = 0; fugir(i, x + Math.sin(RUMO[i]) * 3, z + Math.cos(RUMO[i]) * 3, 7); }
    Y[i] = Colisao.pisoEm(X[i], Z[i], Y[i] + 0.45);
    return andou;
  }
  function virarPara(i, a, k) { var g = a - RUMO[i]; g -= Math.round(g / DOIS_PI) * DOIS_PI; RUMO[i] += g * Math.min(1, k); }
  function vai(o, c, alvo, k) { D[o + c] += (alvo - D[o + c]) * k; }
  function dobraDe(v) { return v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v); }

  // passadas: em que ponto do ciclo cada perna pousa (FE, FD, TE, TD), quanto tempo fica no chão e a abertura
  var GAIT = [[0.25, 0.75, 0, 0.5], [0.5, 0, 0, 0.5], [0.5, 0.62, 0.02, 0.14]], CHAO = [0.62, 0.48, 0.3], ABRE = [0.36, 0.5, 0.78], BICO2 = [0, 0.5];
  function quadrupede(i, o, andou) {
    var e = ESP[i], F0 = FICHA[e], m = MOV[i], r = RITMO[i], g = r < 1 ? 0 : 1, u = r - g, q, f, c, A = misturar(ABRE[g], ABRE[g + 1] || ABRE[2], u) * (e === CAO ? 1.1 : 1), duty = misturar(CHAO[g], CHAO[Math.min(2, g + 1)], u);
    FASE[i] += andou / (2 * F0.perna * TAM[i] * Math.sin(A) / duty); FASE[i] -= Math.floor(FASE[i]);
    var sobe = 0;
    for (q = 0; q < 4; q++) {
      f = FASE[i] + misturar(GAIT[g][q], GAIT[Math.min(2, g + 1)][q], u); f -= Math.floor(f);
      if (f < duty) { c = A * (2 * f / duty - 1); sobe = 0; } else { f = (f - duty) / (1 - duty); c = A * (1 - 2 * dobraDe(f)); sobe = Math.sin(f * Math.PI); }
      D[o + QUAD + q] = c * m - (q < 2 ? 0.25 : 0.32) * sobe * m; D[o + JOEL + q] = (q < 2 ? 1.05 + r * 0.25 : 0.95 + r * 0.2) * sobe * m * (q < 2 ? 1 : 0.75);
    }
  }
  var bob = 0, arfa = 0, estatua = false;
  function passada(i, o, andou) {
    var t = FASE[i] * DOIS_PI, m = MOV[i], r = RITMO[i], h = FICHA[ESP[i]].perna;
    quadrupede(i, o, andou);
    bob = m * h * (r < 1 ? 0.012 * Math.cos(t * 2) * (1 + r) : misturar(0.03 * Math.cos(t * 2), 0.07 * Math.sin(t + 0.6), r - 1));
    arfa = m * (r > 1 ? (r - 1) * 0.1 * Math.sin(t + 2.2) : 0);
  }

  function posar(i, dt) {
    var e = ESP[i], o = i * TX * 4, c = o + 16, s = EST[i], v = VEL[i], andou = SOBRA[i], k = suave(9, dt), kl = suave(4, dt), t = TEMPO[i], F0 = FICHA[e], p = 0, rol = 0, frente = 0, y = Y[i], j = tempo * JEITO[i] + i * 3.7;
    SOBRA[i] = 0; bob = 0; arfa = 0;
    var anda = dt > 0 ? Math.abs(andou) / dt : 0, alvoR = anda > (F0.trote + F0.galope) * 0.5 ? 2 : anda > F0.trote * 0.62 ? 1 : 0;
    MOV[i] += ((Math.abs(andou) > 0.0008 * F0.corpo ? 1 : 0) - MOV[i]) * suave(10, dt); RITMO[i] += (alvoR - RITMO[i]) * suave(6, dt);
    var fx = Math.sin(RUMO[i]), fz = Math.cos(RUMO[i]), sobeLadeira = GX[i] * fx + GZ[i] * fz, ladoLadeira = GX[i] * fz - GZ[i] * fx;
    // para onde a cabeça vira: o que assusta, o jogador ou nada
    var olha = 0, encara = s === ALERTA || s === LATE || (s === SEGUE && VEL[i] === 0) || (s === CALMO && ATO[i] === 0 && DIST[i] < 16 && e !== GALINHA);
    if (encara) { olha = (s === ALERTA || s === LATE ? OLHA[i] : Math.atan2(Jogador.pos.x - X[i], Jogador.pos.z - Z[i])) - RUMO[i]; olha -= Math.round(olha / DOIS_PI) * DOIS_PI; olha = limitar(olha, -1.15, 1.15); }
    else if (s === CALMO && ATO[i] === 0) olha = Math.sin(j * 0.55) * 0.7 * Math.sin(j * 0.23 + 1);
    vai(c, CABY, olha, k);

    if (e === CAO) {
      passada(i, c, andou);
      var fareja = s === CALMO && ATO[i] === 1, senta = s === CALMO && (ATO[i] === 2 || ATO[i] === 4) || (s === SEGUE && VEL[i] === 0 && t > 3), la = 0;
      if (s === LATE && LATIDO[i] < 0) { la = -LATIDO[i]; la = la < 0.07 ? la / 0.07 : la < 0.24 ? 1 - (la - 0.07) / 0.17 : 0; }
      SENTA[i] += ((senta ? 1 : 0) - SENTA[i]) * suave(5, dt); var se = dobraDe(SENTA[i]);
      DEITA[i] += ((s === CALMO && ATO[i] === 3 ? 1 : 0) - DEITA[i]) * suave(s === CALMO ? 3.2 : 11, dt); var de = dobraDe(DEITA[i]), dorme = de * (noite > 0.5 && DIST[i] > 5 ? 1 : 0);
      vai(c, PESC, fareja ? 1.3 + Math.sin(j * 1.1) * 0.12 : RITMO[i] > 1.4 ? 0.55 : s === LATE ? 0.05 : se * 0.42 + dorme * 1.15 + MOV[i] * 0.2, dorme ? kl : k); vai(c, CABE, fareja ? -0.15 + Math.sin(j * 7) * 0.06 : s === LATE ? -0.1 : se * 0.42 - dorme * 0.75 - MOV[i] * 0.12, k);
      if (la) { D[c + CABE] = -0.1 - 0.42 * la; D[c + PESC] = 0.05 - 0.16 * la; D[c + MAND] = 0.62 * la; } else vai(c, MAND, s === SEGUE || (RITMO[i] > 0.8 && MOV[i] > 0.5) ? 0.24 + Math.sin(j * 17) * 0.05 : 0, k);
      vai(c, OREL, s === FOGE ? -0.8 : s === LATE || s === ALERTA ? 0.18 : Math.sin(j * 0.9) > 0.92 ? 0.35 * Math.sin(tempo * 24) : MOV[i] * -0.2, suave(14, dt));
      vai(c, RABX, s === FOGE ? -1.5 : s === LATE ? 0.35 : fareja ? -0.3 : 0, kl);
      D[c + RABY] = s === FOGE ? 0 : (s === SEGUE ? 0.65 : s === LATE ? 0.14 : 0.2) * Math.sin(tempo * (s === SEGUE ? 13 : 7) + i);
      p = arfa - se * 0.85 - la * 0.07; bob -= de * 0.285; if (la) y += 0.02 * la;
      // sentado, o corpo gira em volta das patas da frente, que ficam onde estavam
      frente = se * 0.39 * TAM[i];
      if (se > 0.01) { D[c + QUAD] += 0.85 * se; D[c + QUAD + 1] += 0.85 * se; D[c + QUAD + 2] -= 0.7 * se; D[c + QUAD + 3] -= 0.7 * se; D[c + JOEL + 2] += 2.35 * se; D[c + JOEL + 3] += 2.35 * se; }
      if (de > 0.01) { D[c + QUAD] += 0.88 * de; D[c + QUAD + 1] += 0.82 * de; D[c + JOEL] -= 2.4 * de; D[c + JOEL + 1] -= 2.3 * de; D[c + QUAD + 2] -= 1.35 * de; D[c + QUAD + 3] -= 1.3 * de; D[c + JOEL + 2] += 2.55 * de; D[c + JOEL + 3] += 2.5 * de; }
      if (s === CALMO && ATO[i] === 4 && se > 0.85) {      // a pata de trás na orelha
        var co = Math.min(1, t - 0.6) * Math.min(1, Math.max(0, (DUR[i] - t) * 2)); if (co > 0) { D[c + QUAD + 3] -= (1.45 + 0.12 * Math.sin(tempo * 27)) * co; D[c + JOEL + 3] += (-1.0 + 0.35 * Math.sin(tempo * 27)) * co; D[c + CABY] = D[c + CABY] * (1 - co) + 0.3 * co; D[c + CABE] += 0.3 * co; rol = -0.14 * co; }
      }
    } else if (e === BOI || e === CAVALO) {
      passada(i, c, andou);
      var pasta = s === CALMO && ATO[i] === 1, bo = e === BOI;
      vai(c, PESC, pasta ? (bo ? 1.42 : 1.72) + Math.sin(j * 0.9) * 0.05 : RITMO[i] > 1.4 ? 0.3 : s === ALERTA ? -0.16 : 0.1 + MOV[i] * 0.12, suave(2.2, dt)); vai(c, CABE, pasta ? (bo ? -0.52 : -0.88) + Math.sin(j * 5.2) * 0.05 : s === ALERTA ? 0.1 : -0.05, suave(2.6, dt));
      D[c + PESC] += MOV[i] * 0.02 * Math.sin(FASE[i] * DOIS_PI * 2);
      vai(c, MAND, CAI[i] > 0 ? 0.34 : pasta || (bo && s === CALMO) ? (bo ? 0.022 : 0.07) * (1 + Math.sin(j * 6.5)) : 0, k); if (CAI[i] > 0) CAI[i] -= dt;
      var ab = Math.sin(j * 1.15) * Math.sin(j * 0.31 + i); ab = ab > 0.15 ? Math.sin(tempo * 5.5 + i) * ab : 0.12 * Math.sin(j * 0.8);
      vai(c, RABY, ab * 0.75, suave(7, dt)); vai(c, RABX, s === FOGE ? 0.75 : Math.abs(ab) * 0.2, kl);
      vai(c, OREL, s === ALERTA ? -0.5 : Math.sin(j * 0.7) > 0.93 ? 0.5 * Math.sin(tempo * 21) : bo ? 0 : s === FOGE ? -0.9 : 0, suave(14, dt));
      p = arfa + (pasta && !bo ? 0.03 : 0);
    } else if (e === GALINHA) {
      anda2(i, c, andou, 0.75);
      var cisca = s === CALMO && ATO[i] === 1, bi = 0, w = (j * 0.42) % 1, foge = s === FOGE;
      if (cisca) { if (w < 0.55) { bi = 0.62 + 0.38 * Math.abs(Math.sin(w * 26)); } else if (w < 0.8) { var pe = (w * 26 | 0) & 1; D[c + QUAD + pe] = 0.5 * Math.sin(w * 60); } }
      vai(c, PESC, cisca ? 1.75 * bi : foge ? 0.5 : 0, suave(16, dt)); vai(c, CABE, cisca ? -0.35 * bi : foge ? -0.3 : 0, suave(16, dt));
      if (MOV[i] > 0.3 && !foge) D[c + PESC] += 0.28 * Math.sin(FASE[i] * DOIS_PI * 2) * MOV[i];           // a cabeça vai em trancos
      vai(c, ASA, foge ? 1 : 0, suave(14, dt)); D[c + BATE] = 0.5 + 0.85 * Math.sin(tempo * 34 + i); D[c + PONTA] = -0.3 + 0.4 * Math.sin(tempo * 34 + i - 1);
      p = cisca ? 0.4 * bi : foge ? 0.12 : 0; p = CAI[i] += (p - CAI[i]) * suave(12, dt); bob = foge ? 0.03 * Math.abs(Math.sin(FASE[i] * DOIS_PI)) : 0;
    } else {
      var voa = s === VOA || s === POUSA, gz = e === GARCA, grande = gz ? 1 : 0;
      vai(c, ASA, voa || s === ESPERA && t > DUR[i] - 0.12 ? 1 : 0, suave(voa ? 16 : 9, dt));
      if (voa) {
        var ritmo = gz ? 14 : 44, forca = VY[i] > 1.2 || s === POUSA && VEL[i] < 4 ? 1 : gz ? 0.75 : Math.sin(tempo * 2.4 + i * 2) > -0.25 ? 0.9 : 0.12;
        FASE[i] += dt * (gz ? 0.9 : 1); var w2 = tempo * ritmo * JEITO[i] + i * 2.1;
        D[c + BATE] = 0.15 + (gz ? 0.6 : 0.95) * forca * Math.sin(w2); D[c + PONTA] = (gz ? -0.12 : -0.1) + (gz ? 0.5 : 0.6) * forca * Math.sin(w2 - 1.1);
        p = -limitar(VY[i] * 0.09, -0.35, 0.55); y += (gz ? 0.05 : 0.012) * forca * -Math.sin(w2); rol = limitar(-VZ[i] * 0.35, -0.6, 0.6);
        vai(c, QUAD, gz ? 1.45 : 1.3, kl); vai(c, QUAD + 1, gz ? 1.45 : 1.3, kl); vai(c, JOEL, 0.1, k); vai(c, JOEL + 1, 0.1, k);
        vai(c, PESC, gz ? -1.05 : 0.5, kl); vai(c, CABE, gz ? 1.15 : 0, kl); sobeLadeira = ladoLadeira = 0;
      } else if (gz) {
        anda2(i, c, andou, 0.5);
        // pesca: abaixa devagar, espera, e o bote é seco
        var b0 = s === CALMO && ATO[i] === 1 ? (j * 0.16) % 1 : 0, bote = b0 > 0.9 ? Math.sin((b0 - 0.9) * 31.4) : 0;
        vai(c, PESC, s === ALERTA || DIST[i] < 15 ? -0.12 : b0 > 0.35 ? 0.75 + bote * 1.0 : 0.1 + MOV[i] * 0.15, suave(bote > 0.01 ? 30 : 2, dt)); vai(c, CABE, b0 > 0.35 && DIST[i] >= 15 ? 0.1 + bote * 0.25 : 0, suave(bote > 0.01 ? 30 : 2, dt));
      } else {
        var bica = s === CALMO && ATO[i] === 1 && !NOFIO[i] ? Math.max(0, Math.sin(j * 6.5)) * (Math.sin(j * 1.3) > -0.2 ? 1 : 0) : 0;
        vai(c, PESC, bica * 1.6, suave(22, dt)); vai(c, QUAD, 0, k);
        D[c + CABY] = Math.round(Math.sin(j * 1.9) * 2) * 0.35 * (1 - bica);                                  // passarinho vira a cabeça em saltos
        p = CAI[i] = bica * 0.7; bob = MOV[i] * 0.025 * Math.abs(Math.sin(FASE[i] * DOIS_PI * 2)); if (andou) { FASE[i] += andou / 0.16; FASE[i] -= Math.floor(FASE[i]); }
        if (NOFIO[i]) { y += 0.012 * Math.sin(tempo * 1.1 + NINHO[i]) - 0.022; p = -0.35; }                         // agarrado no fio, corpo em pé
      }
    }
    if (typeof Pedacos !== 'undefined' && Pedacos.sombraEm && !NOFIO[i]) LUZ[i] += ((EST[i] === VOA && Y[i] - CAI[i] > 6 ? 0 : Pedacos.sombraEm(X[i], Z[i])) - LUZ[i]) * suave(8, dt);
    var segue = e === GALINHA || e === AVE ? 0.6 : 0.85;
    D[o] = X[i] + fx * frente; D[o + 1] = y + bob * TAM[i]; D[o + 2] = Z[i] + fz * frente; D[o + 3] = RUMO[i];
    D[o + 4] = p - Math.atan(sobeLadeira) * segue; D[o + 5] = rol + Math.atan(ladoLadeira) * (F0.corpo > 1.2 ? 0.35 : 0.5); D[o + 6] = TAM[i]; D[o + 7] = LUZ[i];
    var chao = EST[i] >= VOA || NOFIO[i] ? Mundo.altura(X[i], Z[i]) : Y[i];
    D[o + 32] = GX[i]; D[o + 33] = GZ[i]; D[o + 34] = chao; D[o + 35] = NOFIO[i] && EST[i] < VOA ? 0 : 0.62;
  }
  function anda2(i, c, andou, A) { // duas pernas
    var m = MOV[i], h = FICHA[ESP[i]].perna * TAM[i], q, f, s, a;
    FASE[i] += andou / (2 * h * Math.sin(A) / 0.58); FASE[i] -= Math.floor(FASE[i]);
    for (q = 0; q < 2; q++) { f = FASE[i] + BICO2[q]; f -= Math.floor(f); if (f < 0.58) { a = A * (2 * f / 0.58 - 1); s = 0; } else { f = (f - 0.58) / 0.42; a = A * (1 - 2 * dobraDe(f)); s = Math.sin(f * Math.PI); } D[c + QUAD + q] = (a - 0.5 * s) * m; D[c + JOEL + q] = 1.3 * s * m; }
  }

  function voar(i, dt) {
    var e = ESP[i], alvoVy, chao, g;
    if (EST[i] === VOA) {
      if (TEMPO[i] < 1.4) alvoVy = e === AVE ? 4.6 : 2.6; else alvoVy = Y[i] - CAI[i] < 16 ? 1.7 : 0.35;
      VY[i] += (alvoVy - VY[i]) * suave(5, dt);
      // árvore ou casa na frente: sobe mais e desvia
      LATIDO[i] -= dt;
      if (LATIDO[i] <= 0) { LATIDO[i] = 0.22; if (Y[i] - CAI[i] < 11 && Colisao.raio(X[i], Y[i], Z[i], Math.sin(RUMO[i]), 0, Math.cos(RUMO[i]), 6, bateu)) { AX[i] += (i & 1 ? 1 : -1) * 0.7; VY[i] = 5; } CAI[i] = Mundo.altura(X[i], Z[i]); if (TEMPO[i] > 2) AX[i] += Math.sin(tempo * 0.7 + NINHO[i]) * 0.09; }
      g = AX[i] - RUMO[i]; g -= Math.round(g / DOIS_PI) * DOIS_PI; VZ[i] += (g - VZ[i]) * suave(4, dt); RUMO[i] += g * suave(TEMPO[i] < 0.3 ? 14 : 3, dt);
      var h = VEL[i] * Math.min(1, 0.35 + TEMPO[i] * 1.6);
      moverNoAr(i, Math.sin(RUMO[i]) * h * dt, VY[i] * dt, Math.cos(RUMO[i]) * h * dt);
      if (TEMPO[i] > 40 && escondido(X[i], Z[i], 3)) liberar(i);
      return;
    }
    // POUSA: desce em curva até o lugar marcado e freia no fim
    var dx = AX[i] - X[i], dz = AZ[i] - Z[i], d = Math.sqrt(dx * dx + dz * dz), dy = CAI[i] - Y[i];
    g = Math.atan2(dx, dz) - RUMO[i]; g -= Math.round(g / DOIS_PI) * DOIS_PI; VZ[i] += (g - VZ[i]) * suave(4, dt); RUMO[i] += g * suave(d < 12 ? 6 : 2.5, dt);
    VEL[i] = Math.min(e === AVE ? 8 : 5.5, 0.9 + d * 0.8);
    alvoVy = d > 24 ? dy * 0.05 : dy * Math.max(0.35, VEL[i] / Math.max(d, 0.4)); alvoVy = limitar(alvoVy, -4, 4); VY[i] += (alvoVy - VY[i]) * suave(6, dt);
    moverNoAr(i, Math.sin(RUMO[i]) * VEL[i] * dt, VY[i] * dt, Math.cos(RUMO[i]) * VEL[i] * dt);
    if (Y[i] < CAI[i] && !NOFIO[i]) Y[i] = CAI[i];
    if (d < 0.3 && Math.abs(CAI[i] - Y[i]) < 0.25) { X[i] = AX[i]; Z[i] = AZ[i]; Y[i] = CAI[i]; VEL[i] = VY[i] = VZ[i] = 0; CAI[i] = 0; calmar(i); inclinar(i); if (NOFIO[i]) { ATO[i] = 0; RUMO[i] = pontoRumo(i); } }
    else if (TEMPO[i] > 45 && escondido(X[i], Z[i], 3)) liberar(i);
  }
  function pontoRumo(i) { var f = ninhos[NINHO[i]].fio; return Math.atan2(f[1].x - f[0].x, f[1].z - f[0].z) + (i & 1 ? 1.5708 : -1.5708); }
  /** Anda no ar sem atravessar parede: se há algo no passo, só sobe. */
  function moverNoAr(i, mx, my, mz) {
    var L = Math.sqrt(mx * mx + my * my + mz * mz);
    if (L > 1e-5 && Colisao.raio(X[i], Y[i] + 0.1, Z[i], mx / L, my / L, mz / L, L + 0.25, bateu)) { if (bateu.tipo !== 'terreno' || EST[i] === VOA) { mx = mz = 0; my = Math.abs(my) + 0.02; if (Colisao.raio(X[i], Y[i] + 0.1, Z[i], 0, 1, 0, my + 0.25, bateu)) my = 0; } }
    X[i] += mx; Y[i] += my; Z[i] += mz;
  }

  function vozes(i, dt) { // conversa de cada um, sem susto
    VOZ[i] -= dt;
    if (VOZ[i] > 0 || EST[i] > ANDA && EST[i] !== SEGUE) return;
    var e = ESP[i], d = DIST[i];
    if (e === GALINHA) { VOZ[i] = 3 + sorte() * 9; if (i === INICIO[GALINHA] && (hora > 5 && hora < 9 || sorte() < 0.12) && noite < 0.5) { VOZ[i] = 40 + sorte() * 60; som('galo', 0.9, X[i], Y[i], Z[i], 1); } else if (d < 22 && noite < 0.7) som('galinha', 0.5 + sorte() * 0.3, X[i], Y[i], Z[i], 0.92 + sorte() * 0.2); }
    else if (e === BOI) { VOZ[i] = 18 + sorte() * 40; if (d < 60) { CAI[i] = 1.5; som('boi-muge', 0.6 + sorte() * 0.3, X[i], Y[i], Z[i], 0.92 + sorte() * 0.16); } }
    else if (e === CAVALO) { VOZ[i] = 30 + sorte() * 60; if (d < 40) { CAI[i] = 1; som('cavalo-bufa', 0.7, X[i], Y[i], Z[i], 1); } }
    else if (e === AVE) { VOZ[i] = 4 + sorte() * 16; if (d < 24 && noite < 0.4) som('passarinho', 0.4 + sorte() * 0.3, X[i], Y[i], Z[i], COR[i] === 2 ? 0.72 : COR[i] === 1 ? 0.8 : 1 + sorte() * 0.1); }
    else VOZ[i] = 30;
  }

  // Sapo na beira, peixe, galo ao amanhecer e um uivo ao longe: vêm de um lugar do mundo. (Grilo e coruja são de 20-som.)
  var proxSapo = 4, proxGalo = 6, proxUivo = 60, proxPeixe = 5;
  function vale(dt) {
    var p = Jogador.pos, a, r, x, z, k, d;
    proxSapo -= dt; proxGalo -= dt; proxUivo -= dt; proxPeixe -= dt;
    if (proxPeixe <= 0) {
      proxPeixe = 2.5 + sorte() * 6;
      for (k = 0; k < 7; k++) { a = sorte() * DOIS_PI; r = 5 + sorte() * 30; x = p.x + Math.sin(a) * r; z = p.z + Math.cos(a) * r; if (fundoEm(x, z) > 0.45) { if (chuva < 0.1 && typeof Ar !== 'undefined' && Ar.anel) { Ar.anel(x, Agua.nivel(x, z), z); Agua.onda(x, z, 0.7); } som('peixe', 0.5 + sorte() * 0.4, x, p.y, z, 0.9 + sorte() * 0.3); break; } }
    }
    if (proxSapo <= 0) { // de dia, um ou outro; à noite, sempre; na chuva, o brejo inteiro
      var muito = Math.max(noite, chuva > 0.05 ? 1 + chuva : 0); proxSapo = muito > 0.2 ? (0.7 + sorte() * 2.2) / Math.max(1, muito) : 5 + sorte() * 14;
      for (k = 0; k < 6; k++) { a = sorte() * DOIS_PI; r = 7 + sorte() * 28; x = p.x + Math.sin(a) * r; z = p.z + Math.cos(a) * r; var m = typeof Agua !== 'undefined' ? Agua.margem(x, z) : 9; if (m > -3 && m < (chuva > 0.05 ? 9 : 2.5)) { som('sapo', 0.45 + sorte() * 0.4, x, p.y, z, 0.8 + sorte() * 0.5); break; } }
    }
    if (proxGalo <= 0) { // antes do sol, de um quintal com galinha, mesmo longe
      proxGalo = 6; k = -1; d = 170 * 170;
      if (hora > 4.6 && hora < 7.6 && chuva < 0.3) for (var i = 0; i < ninhos.length; i++) { var n = ninhos[i]; if (n.e !== GALINHA) continue; r = (n.x - p.x) * (n.x - p.x) + (n.z - p.z) * (n.z - p.z); if (r < d) { d = r; k = i; } }
      if (k >= 0) { d = Math.sqrt(d); r = Math.min(1, 55 / Math.max(d, 1)); som('galo', d < 40 ? 0.9 : 0.6, p.x + (ninhos[k].x - p.x) * r, p.y, p.z + (ninhos[k].z - p.z) * r, 0.94 + sorte() * 0.12); proxGalo = 9 + sorte() * 16; }
    }
    if (proxUivo <= 0) { proxUivo = (noite > 0.5 ? 45 : 160) + sorte() * 90; a = sorte() * DOIS_PI; som('cao-uiva', 0.8, p.x + Math.sin(a) * 55, p.y, p.z + Math.cos(a) * 55, 0.92 + sorte() * 0.16); }
  }

  function mexer(i, dt) {
    var s = EST[i], e = ESP[i], F0 = FICHA[e], v = 0, andou = 0;
    TEMPO[i] += dt; if (CANSA[i] > 0) CANSA[i] -= dt;
    if (s === ESPERA) { if (TEMPO[i] > DUR[i]) { EST[i] = VOA; TEMPO[i] = 0; NOFIO[i] = 0; VY[i] = 2.4; CAI[i] = Mundo.altura(X[i], Z[i]); RUMO[i] += (AX[i] - RUMO[i] - Math.round((AX[i] - RUMO[i]) / DOIS_PI) * DOIS_PI) * 0.6; LATIDO[i] = 0.2; } }
    else if (s >= VOA) voar(i, dt);
    else if (s === FOGE) v = F0.galope * JEITO[i] * (e === BOI || e === CAVALO ? Math.min(1, 0.45 + TEMPO[i] * 0.6) : 1);
    else if (s === ANDA) v = F0.andar * JEITO[i] * (e === CAO ? 1.25 : 1);
    else if (s === SEGUE) { if (VEL[i] > 0) v = ATO[i] ? F0.galope * 0.72 : F0.trote * JEITO[i]; else if (TEMPO[i] > 0.4) virarPara(i, Math.atan2(Jogador.pos.x - X[i], Jogador.pos.z - Z[i]), 2.5 * dt); }
    else if (s === ALERTA) virarPara(i, OLHA[i], (e === BOI ? 0.5 : 2) * dt);
    else if (s === LATE) {
      virarPara(i, OLHA[i], 7 * dt); LATIDO[i] -= dt;
      if (LATIDO[i] < 0 && LATIDO[i] + dt >= 0) som('cao-late', 1, X[i], Y[i] + 0.6, Z[i], (COR[i] === 0 ? 1 : 0.86 + COR[i] * 0.08) * (0.97 + sorte() * 0.06));
      if (LATIDO[i] < -0.26) LATIDO[i] = sorte() < 0.68 ? 0.08 + sorte() * 0.12 : 0.7 + sorte() * 0.9;                   // dois ou três seguidos, e um respiro
      if (nAf && afogadoPerto(X[i], Z[i]) < 11 && DIST[i] < 60) { AX[i] = X[i] * 2 - afX; AZ[i] = Z[i] * 2 - afZ; andou = -recuar(i, 0.9 * dt); }   // late e recua sem dar as costas
    }
    if (v > 0) andou = andar(i, v, dt);
    if (EST[i] === LIVRE) return;
    // gado parado barra a passagem; andando, é ele que sai de cima do jogador
    if ((e === BOI || e === CAVALO) && EST[i] === CALMO && !SOLIDO[i] && DIST[i] < 25 && DIST[i] > 1.4) SOLIDO[i] = Colisao.inserirCirculo(X[i], Z[i], F0.raio, Y[i] - 0.2, F0.alto, 'terra');
    else if (DIST[i] < F0.raio + 0.35 && EST[i] < ESPERA && !SOLIDO[i]) { var q = (F0.raio + 0.35 - DIST[i]) / Math.max(DIST[i], 0.05); empurrar(i, (X[i] - Jogador.pos.x) * q, (Z[i] - Jogador.pos.z) * q); }
    SOBRA[i] += andou;
  }
  function empurrar(i, mx, mz) {
    corpo.x = X[i]; corpo.y = Y[i]; corpo.z = Z[i]; corpo.raio = FICHA[ESP[i]].raio; corpo.altura = FICHA[ESP[i]].alto; Colisao.mover(corpo, mx, mz);
    if (proibido(ESP[i], corpo.x, corpo.z)) return 0;
    X[i] = corpo.x; Z[i] = corpo.z; Y[i] = Colisao.pisoEm(X[i], Z[i], Y[i] + 0.45);
    return Math.sqrt(mx * mx + mz * mz);
  }
  function recuar(i, passo) { var dx = AX[i] - X[i], dz = AZ[i] - Z[i], L = Math.sqrt(dx * dx + dz * dz) || 1; return empurrar(i, dx / L * passo, dz / L * passo); }

  var ACUM = F();
  function atualizar(dt) {
    if (!malha) return;
    var t0 = agora(), p = Jogador.pos, i, dx, dz;
    if (!ninhos) povoarMapa();
    tempo += dt; quadro++; relogio -= dt; relAf -= dt;
    dx = p.x - px0; dz = p.z - pz0; px0 = p.x; pz0 = p.z;
    if (ligado && dx * dx + dz * dz > 900) { limpar(); cuidarDosNinhos(true); relogio = 0.5; }              // chegou agora: o mundo em volta também
    if (relAf <= 0) { relAf = 0.2; lerAfogados(); }
    if (relogio <= 0 && ligado) { relogio = 0.5; cuidarDosNinhos(false); }
    if (ligado) vale(dt);
    for (i = 0; i < N; i++) {
      if (EST[i] === LIVRE) continue;
      dx = p.x - X[i]; dz = p.z - Z[i]; var d = DIST[i] = Math.sqrt(dx * dx + dz * dz);
      // longe, ou fora da vista: menos vezes por segundo, com o tempo acumulado
      var a = ACUM[i] += dt, cada = !VISIVEL[i] && d > 12 ? 4 : d > 45 ? 3 : d > 26 ? 2 : 1;
      if ((quadro + i) % cada) continue;
      ACUM[i] = 0; if (a > 0.2) a = 0.2;
      PENSA[i] -= a;
      if (PENSA[i] <= 0 && !estatua) { PENSA[i] = d < 25 ? 0.14 : d < 60 ? 0.3 : 0.7; pensar(i, a); if (MOV[i] > 0.1) inclinar(i); vozes(i, 0.02 + (d < 25 ? 0.14 : d < 60 ? 0.3 : 0.7)); }
      if (EST[i] === LIVRE) continue;
      mexer(i, a);
      if (EST[i] !== LIVRE) posar(i, a);
    }
    custo += (agora() - t0 - custo) * 0.05;
  }

  // ── o que vai para a tela ────────────────────────────────────────────────────────────────
  var ORD = new Int16Array(N), DC = F();
  function compor(camera, q) {
    var i, j, n = 0, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, teto = Number.isFinite(q.bichos) ? q.bichos : 2600, fator = q.nome === 'alta' ? 1.4 : q.nome === 'media' ? 1 : 0.6;
    if (!malha) return;
    if (malha.visible !== mostra) return;                              // alguém (um teste) escondeu por fora: respeita
    var marca = 17, soma = 0, quer = 0;
    for (i = 0; i < N; i++) {
      VISIVEL[i] = 0;
      if (EST[i] === LIVRE) continue;
      var F0 = FICHA[ESP[i]], dx = X[i] - cx, dy = Y[i] - cy, dz = Z[i] - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > q.longe + 1 || !Pedacos.naVista(X[i], Y[i] + F0.alto * 0.5, Z[i], F0.corpo * 1.1)) continue;
      VISIVEL[i] = 1; DC[i] = d;
      for (j = n++; j > 0 && DC[ORD[j - 1]] > d; j--) ORD[j] = ORD[j - 1];
      ORD[j] = i;
    }
    for (j = 0; j < n; j++) {
      i = ORD[j]; var I = pedacosDeIndice[i], lim = FICHA[ESP[i]].perto * fator, nivel = DC[i] < lim * (NIV[i] < 2 ? 1.08 : 0.95) ? DC[i] < lim * 0.45 * (NIV[i] === 0 ? 1.08 : 0.95) ? 0 : 1 : 2;
      // guarda lugar para os que vêm atrás aparecerem ao menos na forma leve
      while (nivel < 2 && soma + I.tri[nivel] + 2 + (n - j - 1) * 90 > teto) nivel++;
      if (soma + I.tri[nivel] + 2 > teto) { VISIVEL[i] = 0; ORD[j] = -1; continue; }
      NIV[i] = nivel; soma += I.tri[nivel] + 2; quer++;
      marca = Math.imul(marca, 31) + i * 3 + nivel | 0;
    }
    desenhados = quer; triangulos = soma;
    if (marca !== sinal) {
      sinal = marca; var o = 0;
      for (j = 0; j < n; j++) if (ORD[j] >= 0) { indice.set(pedacosDeIndice[ORD[j]].sombra, o); o += 6; }
      for (j = 0; j < n; j++) if (ORD[j] >= 0) { var L = pedacosDeIndice[ORD[j]].idx[NIV[ORD[j]]]; indice.set(L, o); o += L.length; }
      malha.geometry.setDrawRange(0, o);
      if (o) Pedacos.enviar(aIndice, faixa, o);
    }
    if (quer) textura.needsUpdate = true;
    malha.visible = mostra = quer > 0;
  }

  function iniciar() {
    if (malha) return;
    textura = new THREE.DataTexture(D, TX, N, THREE.RGBAFormat, THREE.FloatType);
    textura.magFilter = textura.minFilter = THREE.NearestFilter; textura.needsUpdate = true;
    malha = new THREE.Mesh(montar(), material());
    malha.name = 'bichos'; malha.frustumCulled = false; malha.matrixAutoUpdate = false; malha.visible = false; malha.userData.semSombra = true;
    malha.renderOrder = -0.45;                                          // depois do asfalto, antes da água: a perna da garça fica debaixo dela
    Palco.cena.add(malha);
    Palco.aoDesenhar(compor);
  }
  function novaPartida() { if (ninhos) limpar(); px0 = 1e9; tempo = 0; sorte = Sorte.de(Mundo.semente, 63, 7); hora = 16.5; noite = 0; chuva = 0; }

  Sistemas.registrar({ nome: 'bichos', ordem: 63, iniciar: iniciar, novaPartida: novaPartida, carregar: novaPartida, atualizar: atualizar });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.bichos = {
    ambiente: function (liga) { ligado = !!liga; if (!ligado && ninhos) { limpar(); px0 = 1e9; } },
    lista: function () { var l = []; for (var i = 0; i < N; i++) if (EST[i] !== LIVRE) l.push({ id: i, especie: NOMES[ESP[i]], estado: ESTADOS[EST[i]], ato: ATO[i], x: X[i], y: Y[i], z: Z[i], rumo: RUMO[i], dist: DIST[i], ninho: NINHO[i], fio: !!NOFIO[i], nivel: NIV[i], visivel: !!VISIVEL[i], mov: MOV[i], ritmo: RITMO[i], proibido: EST[i] < ESPERA && !NOFIO[i] && proibido(ESP[i], X[i], Z[i]) }); return l; },
    info: function () { return { vivos: vivos, desenhados: desenhados, triangulos: triangulos, custoMs: custo, ninhos: ninhos ? ninhos.length : 0, visivel: malha.visible, tri: pedacosDeIndice.map(function (p) { return p.tri; }), vertices: malha.geometry.attributes.position.count, montagemMs: montagem, poses: function (i) { return [SENTA[i], DEITA[i]]; }, vagas: N }; },
    ninhos: function (e) { if (!ninhos) povoarMapa(); return ninhos.filter(function (n) { return !e || NOMES[n.e] === e; }).map(function (n) { return { id: n.id, e: NOMES[n.e], x: n.x, z: n.z, r: n.r, n: n.n, fio: !!n.fio, dorme: n.dorme, ativos: n.ativos, seco: n.seco }; }); },
    /** Um bicho no ponto exato, parado, com `ato`; pelagem opcional. O ninho é de mentira. */
    por: function (nome, x, z, rumo, ato, pelagem) { var e = NOMES.indexOf(nome); if (!ninhos) povoarMapa(); var n = { e: e, x: x, z: z, r: 2, n: 1, dorme: 1e9, ativos: 1, fio: null, pelagem: pelagem === undefined ? 0 : pelagem, id: ninhos.length }; ninhos.push(n); var i = criar(e, x, z, n, CALMO); if (i < 0) return -1; RUMO[i] = rumo || 0; ATO[i] = ato || 0; DUR[i] = 1e6; px0 = Jogador.pos.x; pz0 = Jogador.pos.z; for (var k = 0; k < 40; k++) posar(i, 0.05); return i; },
    mandar: function (i, estado, ax, az) { mudar(i, ESTADOS.indexOf(estado), 1e6); AX[i] = ax; AZ[i] = az; },
    barulho: function (x, z, r, o) { Eventos.emitir('barulho', x, z, r, o || 'teste'); },
    estatua: function (v) { estatua = v; },
    ouvir: function (fn) { aoSoar = fn; }, limpar: limpar, noite: function (v) { noitePresa = v; lerClima(); }, escondido: escondido, malha: function () { return malha; }, canais: function (i) { return Array.from(D.subarray(i * TX * 4, (i + 1) * TX * 4)); },
  };
  return { get vivos() { return vivos; }, get noite() { return noite; }, limpar: limpar, susto: function (x, z, raio) { aoBarulho(x, z, raio, 'susto'); } };
})();
