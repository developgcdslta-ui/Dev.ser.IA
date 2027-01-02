// Cenas: as coisas da história no mundo. ONDE está cada uma vem de ativos/dados/cenas.json; aqui está a forma.
// Duas partes:
//   1. o que não se mexe (ponte, guarita, malas, vasilhas viradas, bancos empilhados…) é objeto de cenário ou
//      móvel como os outros e entra na malha do pedaço ou do prédio: nenhuma chamada de desenho a mais;
//   2. o que a história mexe (papel, chave, maleta, portão, volante, água do chafariz) vai numa malha só, com o
//      que está perto do jogador. Abrir, girar e brilhar é número no shader: a malha só é refeita quando muda
//      quem está nela, uma coisa por quadro.
var Cenas = (function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, galho = K.galho, folha = K.folha, dupla = K.folhaDupla, moldura = K.moldura, chanfrada = K.chanfrada, acaso = K.acaso, PI = Math.PI;
  var M1 = 0x7a6144, M2 = 0x5c4730, M3 = 0x8f7552, PRETO = 0x232527, ACO = 0x7f8784, INOX = 0x9aa3a4, LATAO = 0xb0924a, VERDE_EB = 0x69734f, FITA = 0xc9b98a, FUNDO = 55;

  // ── escrita: letras de traço, para título e pichação ───────────────────────────────────────
  var LETRA = {
    A: [0, 0, 0, 3, 0, 3, 1, 4, 1, 4, 2, 3, 2, 3, 2, 0, 0, 1.7, 2, 1.7], B: [0, 0, 0, 4, 0, 4, 1.7, 3.7, 1.7, 3.7, 1.7, 2.3, 0, 2, 1.7, 2.1, 2, 1.8, 2, 0.4, 0, 0, 1.8, 0.2], C: [2, 3.8, 0.4, 4, 0.1, 3.8, 0.1, 0.3, 0.3, 0, 2, 0.2],
    D: [0, 0, 0, 4, 0, 4, 1.4, 3.8, 1.5, 3.8, 2, 3, 2, 3, 2, 1, 2, 1, 1.4, 0.2, 0, 0, 1.5, 0.2], E: [0, 0, 0, 4, 0, 4, 1.9, 4, 0, 2.1, 1.5, 2.1, 0, 0, 1.9, 0], F: [0, 0, 0, 4, 0, 4, 1.9, 4, 0, 2.1, 1.5, 2.1], G: [2, 3.8, 0.4, 4, 0.1, 3.8, 0.1, 0.3, 0.3, 0, 2, 0.1, 2, 0, 2, 1.8, 1.1, 1.8, 2, 1.8],
    H: [0, 0, 0, 4, 2, 0, 2, 4, 0, 2, 2, 2], I: [1, 0, 1, 4], L: [0, 0, 0, 4, 0, 0, 1.8, 0], M: [0, 0, 0, 4, 0, 4, 1, 2.2, 1, 2.2, 2, 4, 2, 4, 2, 0], N: [0, 0, 0, 4, 0, 4, 2, 0, 2, 0, 2, 4], O: [0.2, 4, 1.8, 4, 0, 3.8, 0, 0.2, 2, 3.8, 2, 0.2, 0.2, 0, 1.8, 0],
    P: [0, 0, 0, 4, 0, 4, 1.8, 3.8, 2, 3.7, 2, 2.2, 0, 1.9, 1.9, 2], Q: [0.2, 4, 1.8, 4, 0, 3.8, 0, 0.2, 2, 3.8, 2, 0.2, 0.2, 0, 1.8, 0, 1.2, 0.8, 2.2, -0.5], R: [0, 0, 0, 4, 0, 4, 1.8, 3.8, 2, 3.7, 2, 2.2, 0, 1.9, 1.9, 2, 0.8, 1.9, 2, 0], S: [2, 3.7, 0.3, 4, 0, 3.7, 0, 2.3, 0.1, 2.1, 1.9, 1.9, 2, 1.7, 2, 0.3, 1.8, 0, 0, 0.3],
    T: [0, 4, 2, 4, 1, 4, 1, 0], U: [0, 4, 0, 0.3, 0.2, 0, 1.8, 0, 2, 0.3, 2, 4], V: [0, 4, 1, 0, 1, 0, 2, 4], X: [0, 0, 2, 4, 0, 4, 2, 0], Z: [0, 4, 2, 4, 2, 4, 0, 0, 0, 0, 2, 0], '1': [0.3, 3.2, 1.1, 4, 1.1, 4, 1.1, 0], '2': [0, 3.6, 1.8, 4, 2, 3.7, 1.9, 2.3, 1.9, 2.3, 0, 0, 0, 0, 2, 0],
    '0': [0.2, 4, 1.8, 4, 0, 3.8, 0, 0.2, 2, 3.8, 2, 0.2, 0.2, 0, 1.8, 0], '5': [1.9, 4, 0.1, 4, 0.1, 4, 0, 2.3, 0, 2.3, 1.8, 2.4, 2, 2.1, 2, 0.4, 1.8, 0.1, 0, 0.2], '6': [1.8, 4, 0.3, 3.6, 0.1, 3.4, 0, 0.3, 0.2, 0, 1.8, 0, 2, 0.3, 2, 1.9, 1.8, 2.2, 0.1, 2.1], '7': [0, 4, 2, 4, 2, 4, 0.7, 0], '8': [0.3, 4, 1.7, 4, 0.1, 3.8, 0.1, 2.3, 1.9, 3.8, 1.9, 2.3, 0.2, 2.1, 1.8, 2.1, 0, 1.9, 0, 0.2, 2, 1.9, 2, 0.2, 0.2, 0, 1.8, 0], '9': [0.3, 4, 1.7, 4, 0, 3.7, 0, 2.2, 2, 3.8, 2, 0.5, 0.2, 1.9, 1.9, 1.9, 1.8, 0.2, 0.2, 0],
    '3': [0, 4, 1.8, 3.9, 2, 3.7, 1.9, 2.2, 0.7, 2.1, 1.9, 2, 2, 1.8, 2, 0.3, 1.8, 0, 0, 0.2], '4': [1.5, 0, 1.5, 4, 1.5, 4, 0, 1.4, 0, 1.4, 2.2, 1.4], '~': [0.3, 4.6, 1.7, 4.9],
  };
  /** Um traço de (u0, v0) a (u1, v1), da grossura dada, na superfície `P(u, v, altura)`. */
  function traco(o, P, u0, v0, u1, v1, g, cor, h, nx, ny, nz) {
    var du = u1 - u0, dv = v1 - v0, l = Math.sqrt(du * du + dv * dv) || 1; du *= g / 2 / l; dv *= g / 2 / l;
    var a = P(u0 - du * 0.8 + dv, v0 - dv * 0.8 - du, h), b = P(u1 + du * 0.8 + dv, v1 + dv * 0.8 - du, h), c = P(u1 + du * 0.8 - dv, v1 + dv * 0.8 + du, h), d = P(u0 - du * 0.8 - dv, v0 - dv * 0.8 + du, h);
    folha(o, [a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]], cor, nx, ny, nz);
  }
  /** Palavra centrada em (u, v), com `alt` de altura. `mao`: quanto a mão treme. */
  function palavra(o, P, texto, u, v, alt, g, cor, h, N, mao) {
    var e = alt / 4, passo = e * 2.9, x = u - (texto.length * passo - e * 0.9) / 2, i, k, m = mao || 0;
    for (i = 0; i < texto.length; i++, x += passo) {
      var T = LETRA[texto.charAt(i)], jy = (acaso(i * 7 + texto.length) - 0.5) * alt * m; if (!T) continue;
      for (k = 0; k < T.length; k += 4) traco(o, P, x + T[k] * e, v + jy + (T[k + 1] - 2) * e, x + T[k + 2] * e, v + jy + (T[k + 3] - 2) * e, g, cor, h, N[0], N[1], N[2]);
    }
  }

  // ── papel: folha dobrada e solta embaixo, presa por fita, com as linhas de quem escreveu ───
  // tipo → [largura, altura, cor do papel]
  var PAPEL = { aviso: [0.4, 0.3, 0xcfc4a2], caderno: [0.23, 0.32, 0xd8d3bd], crianca: [0.34, 0.25, 0xdcd7c4], oficial: [0.25, 0.35, 0xd3cdb8], laudo: [0.25, 0.35, 0xc9cbb8] };
  function papel(o, tipo, deitado, titulo) {
    var D = PAPEL[tipo], W = D[0], H = D[1], c = D[2], i, k, N = deitado ? [0, 1, 0] : [0, 0, 1], TINTA = tipo === 'laudo' || tipo === 'caderno' ? 0x2f3a55 : 0x2b2925;
    function P(u, v, h) { // a dobra do meio e a ponta de baixo, que levanta
      var t = 0.5 - v / H, z = 0.005 + (deitado ? 0.012 * t * t + 0.01 * Math.abs(u / W) : 0.034 * t * t * t) + 0.004 * (1 - Math.min(1, Math.abs(v) / 0.03)) + (h || 0);
      return deitado ? [u, z, -v] : [u, v, z];
    }
    o.variacao = 0.015;
    var V = [0.5, 0.2, 0, -0.22, -0.5];
    for (i = 0; i < 4; i++) for (k = 0; k < 2; k++) {
      var u0 = (k - 0.5) * W, u1 = k * 0.5 * W, v0 = V[i + 1] * H, v1 = V[i] * H, a, b, d, e; u0 = k ? 0 : -W / 2; u1 = k ? W / 2 : 0;
      a = P(u0, v0); b = P(u1, v0); d = P(u1, v1); e = P(u0, v1);
      var L = [a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], e[0], e[1], e[2]]; (i === 3 ? dupla : folha)(o, L, c, N[0], N[1], N[2]);
    }
    var claro = o.p.length; for (i = 0; i < claro; i += 3) if (o.p[i] > 0.001) { o.c[i] *= 0.95; o.c[i + 1] *= 0.94; o.c[i + 2] *= 0.92; } // meia folha na sombra da dobra
    function linha(v, x0, x1, g, cor, sem) { for (var x = x0, n = 0; x < x1 - 0.01; n++) { var w = Math.min(x1 - x, 0.02 + acaso(sem * 13 + n * 5) * 0.045); traco(o, P, x, v + (acaso(sem + n) - 0.5) * 0.002, x + w, v + (acaso(sem + n + 3) - 0.5) * 0.002, g, cor, 0.0022, N[0], N[1], N[2]); x += w + 0.011; } }
    function risco(u0, v0, u1, v1, g, cor, h) { traco(o, P, u0, v0, u1, v1, g, cor, h || 0.0022, N[0], N[1], N[2]); }
    if (tipo === 'aviso') { var tl = Math.min(0.062, 0.36 / ((titulo || 'AVISO').length * 0.725)); palavra(o, P, titulo || 'AVISO', 0, H * 0.29, tl, tl * 0.17, 0x8c2f24, 0.003, N, 0.08); for (i = 0; i < 5; i++) linha(H * 0.1 - i * 0.034, -W * 0.43, W * (i === 4 ? 0.02 : 0.42 - acaso(i) * 0.1), 0.007, TINTA, i * 9 + 2); }
    else if (tipo === 'caderno') {
      risco(-W * 0.36, -H * 0.49, -W * 0.36, H * 0.49, 0.0018, 0xb0675a); for (i = 0; i < 9; i++) risco(-W * 0.49, H * 0.36 - i * 0.03, W * 0.49, H * 0.36 - i * 0.03, 0.0012, 0x9aaebb, 0.0015);
      for (i = 0; i < 9; i++) linha(H * 0.385 - i * 0.03, -W * 0.33, W * (i === 8 ? 0.1 : 0.45 - acaso(i + 4) * 0.12), 0.0052, TINTA, i * 11 + 4); for (i = 0; i < 4; i++) risco(-W * 0.45, H * (0.36 - i * 0.23), -W * 0.45 + 0.006, H * (0.36 - i * 0.23), 0.007, 0x57544a);
    } else if (tipo === 'crianca') { // casa, sol, gente de mão dada e o helicóptero, de giz de cera
      var A = 0x3f6f9a, R = 0xa8402f, G = 0x5b7a3a, Y = 0xd0a02c;
      risco(-0.15, -0.07, 0.15, -0.072, 0.006, G); risco(-0.13, -0.068, -0.13, -0.015, 0.006, R); risco(-0.06, -0.068, -0.06, -0.015, 0.006, R); risco(-0.14, -0.015, -0.095, 0.025, 0.006, R); risco(-0.095, 0.025, -0.05, -0.015, 0.006, R); risco(-0.13, -0.015, -0.06, -0.015, 0.006, R); risco(-0.105, -0.068, -0.105, -0.04, 0.011, M1);
      for (i = 0; i < 6; i++) risco(-0.125 + Math.cos(i * 1.05) * 0.016, 0.085 + Math.sin(i * 1.05) * 0.016, -0.125 + Math.cos(i * 1.05) * 0.03, 0.085 + Math.sin(i * 1.05) * 0.03, 0.005, Y); risco(-0.131, 0.085, -0.119, 0.085, 0.016, Y);
      [[0.0, 0.052, R], [0.032, 0.034, A]].forEach(function (q) { risco(q[0], -0.068, q[0], -0.068 + q[1] * 0.7, 0.006, q[2]); risco(q[0] - 0.003, -0.066 + q[1], q[0] + 0.004, -0.066 + q[1], 0.013, 0xb98a66); risco(q[0] - 0.014, -0.07 + q[1] * 0.45, q[0] + 0.014, -0.07 + q[1] * 0.5, 0.004, q[2]); });
      risco(0.07, 0.05, 0.115, 0.05, 0.026, 0x6b7d58); risco(0.115, 0.055, 0.155, 0.062, 0.008, 0x6b7d58); risco(0.04, 0.078, 0.145, 0.08, 0.004, PRETO); risco(0.092, 0.06, 0.092, 0.08, 0.004, PRETO); risco(0.078, 0.05, 0.088, 0.05, 0.014, A, 0.003);
      for (i = 0; i < 2; i++) linha(-0.092 - i * 0.016, -0.15, i ? 0.02 : 0.13, 0.005, 0x4a4a55, i * 5 + 1); linha(0.1, -0.07, 0.03, 0.005, 0x4a4a55, 8);
    } else if (tipo === 'oficial') {
      risco(-W * 0.4, H * 0.43, -W * 0.25, H * 0.43, 0.03, 0x4f6350); risco(-W * 0.18, H * 0.45, W * 0.42, H * 0.45, 0.007, TINTA); risco(-W * 0.18, H * 0.41, W * 0.25, H * 0.41, 0.005, 0x6b675c); risco(-W * 0.44, H * 0.365, W * 0.44, H * 0.365, 0.002, TINTA);
      palavra(o, P, titulo || 'COMUNICADO', 0, H * 0.29, titulo ? 0.03 : 0.024, 0.0045, TINTA, 0.0025, N, 0); for (i = 0; i < 9; i++) linha(H * 0.2 - i * 0.019, -W * 0.43, W * (i === 8 ? 0 : 0.43), 0.0042, 0x45423b, i * 7);
      for (i = 0; i < 8; i++) { var g0 = i * PI / 4, g1 = g0 + PI / 4; risco(W * 0.24 + Math.cos(g0) * 0.03, -H * 0.37 + Math.sin(g0) * 0.03, W * 0.24 + Math.cos(g1) * 0.03, -H * 0.37 + Math.sin(g1) * 0.03, 0.004, 0x5a4a7a, 0.003); } risco(W * 0.16, -H * 0.375, W * 0.32, -H * 0.36, 0.006, 0x5a4a7a, 0.003);
    } else { // laudo: formulário de quadros, preenchido à mão
      risco(-W * 0.44, H * 0.44, W * 0.44, H * 0.44, 0.02, 0x5f7f86); [0.38, 0.3, 0.22, -0.3, -0.42].forEach(function (v) { risco(-W * 0.44, H * v, W * 0.44, H * v, 0.0018, 0x5a5f58); }); risco(-W * 0.44, H * 0.38, -W * 0.44, -H * 0.42, 0.0018, 0x5a5f58); risco(W * 0.44, H * 0.38, W * 0.44, -H * 0.42, 0.0018, 0x5a5f58); risco(0, H * 0.38, 0, H * 0.22, 0.0018, 0x5a5f58);
      linha(H * 0.335, -W * 0.4, -W * 0.05, 0.005, TINTA, 3); linha(H * 0.335, W * 0.05, W * 0.38, 0.005, TINTA, 5); linha(H * 0.255, -W * 0.4, -W * 0.1, 0.005, TINTA, 6); for (i = 0; i < 7; i++) linha(H * 0.16 - i * 0.022, -W * 0.4, W * (i === 6 ? 0.05 : 0.4), 0.0052, TINTA, i * 5 + 9); linha(-H * 0.36, W * 0.02, W * 0.36, 0.006, TINTA, 31);
    }
    if (!deitado) for (i = 0; i < 2; i++) { var s = i ? 1 : -1; K.transformar(o, s * W * 0.46, H * 0.47, 0.009, 0, 0, -s * 0.7); cl(o, -0.035, -0.012, 0, 0.035, 0.012, 0.0015, FITA, 16); K.semTransformar(o); }
  }
  function livro(o) { // aberto no meio: miolo grosso, capa escura e as duas páginas escritas
    var i, s; o.variacao = 0.02;
    cl(o, -0.23, 0, -0.16, 0.23, 0.008, 0.16, 0x4a3a34, 63 - 8);
    for (s = -1; s <= 1; s += 2) {
      var P = function (u, v, h) { var x = Math.abs(u); return [u, 0.012 + 0.02 * Math.sin(Math.min(1, x / 0.1) * PI / 2) - x * 0.03 + (h || 0), -v]; }, U = [0, 0.03, 0.1, 0.215];
      for (i = 0; i < 3; i++) { var a = P(s * U[i], -0.15), b = P(s * U[i + 1], -0.15), c = P(s * U[i + 1], 0.15), d = P(s * U[i], 0.15); folha(o, [a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]], i ? 0xd6cfb4 : 0xb3aa8c, 0, 1, 0); folha(o, [a[0], 0.008, 0.15, b[0], 0.008, 0.15, b[0], b[1], 0.15, a[0], a[1], 0.15], 0xbdb494, 0, 0, 1); }
      folha(o, [s * 0.215, 0.008, 0.15, s * 0.215, 0.008, -0.15, s * 0.215, P(s * 0.215, 0)[1], -0.15, s * 0.215, P(s * 0.215, 0)[1], 0.15], 0xbdb494, s, 0, 0);
      for (i = 0; i < 11; i++) { var v = 0.12 - i * 0.023; if (s > 0 && i > 7) continue; traco(o, P, s * 0.045, v, s * 0.1, v, 0.005, 0x2f3a55, 0.002, 0, 1, 0); traco(o, P, s * 0.112, v, s * (0.16 + acaso(i + s) * 0.04), v, 0.005, 0x2f3a55, 0.002, 0, 1, 0); }
    }
    barra(o, 0.1, 0.034, 0.12, 0.2, 0.03, 0.02, 0.009, 0.009, 0x2f4a6a);
  }

  // ── formas da malha da história ────────────────────────────────────────────────────────────
  // forma(id, até quantos metros se vê, fazer(o, J), mover(v, k, M)): J(k, fn) põe na junta k (1 em diante) o que
  // `fn` desenhar, e `mover` diz a matriz da junta para o estado v (0 a 1), no espaço da coisa.
  var F = Object.create(null);
  function forma(id, longe, fazer, mover, acab) { F[id] = { longe: longe, fazer: fazer, mover: mover || null, acab: acab, juntas: 0, geo: null }; }
  var CHAO = { tom: 0.09, escala: 0.3, oc: 0.2, forca: 0.65, chao: true }, FERRO = { tom: 0.1, escala: 0.4, ferrugem: 0.3, corFerrugem: COR.ferrugem, oc: 0.2, forca: 0.6 };
  var AVISOS = { 'papel-aviso': 'FECHADO', 'papel-regras': 'REGRAS', 'papel-nao': 'NAO ATRAVESSE', 'papel-esvazie': 'ESVAZIE', 'papel-oficial': 'COMBOIO 14' };
  Object.keys(AVISOS).forEach(function (k) { forma(k, 24, function (o) { papel(o, k === 'papel-oficial' ? 'oficial' : 'aviso', false, AVISOS[k]); }); });
  ['caderno', 'crianca', 'laudo'].forEach(function (k) { forma('papel-' + k, 24, function (o) { papel(o, k, false); }); });
  Object.keys(PAPEL).forEach(function (k) { forma('papel-' + k + '-deitado', 20, function (o) { papel(o, k, true); }); });
  forma('livro', 20, livro);

  function argola(o, x, y, z, r, g, cor, n) { var L = [], i; n = n || 8; for (i = 0; i <= n; i++) L.push([x + Math.sin(i * 2 * PI / n) * r, y - Math.cos(i * 2 * PI / n) * r, z, g]); galho(o, L, 4, cor); }
  function etiqueta(o, x, y, cor, escrito) { galho(o, [[0, 0, 0.012, 0.0025], [x * 0.5, y * 0.4 - 0.01, 0.018, 0.0025], [x, y, 0.014, 0.0025]], 3, 0xb9ab86); K.transformar(o, x, y, 0.012, 0, 0, 0.25); dupla(o, [-0.03, -0.095, 0, 0.03, -0.095, 0, 0.03, -0.012, 0, -0.03, -0.012, 0], cor, 0, 0, 1); folha(o, [-0.018, -0.012, 0, 0.018, -0.012, 0, 0.008, 0.008, 0, -0.008, 0.008, 0], cor, 0, 0, 1); for (var i = 0; i < escrito; i++) folha(o, [-0.021, -0.04 - i * 0.017, 0.002, 0.02 - i * 0.006, -0.04 - i * 0.017, 0.002, 0.02 - i * 0.006, -0.034 - i * 0.017, 0.002, -0.021, -0.034 - i * 0.017, 0.002], 0x33302b, 0, 0, 1); K.semTransformar(o); }
  function prego(o) { cil(o, 0, 0.028, -0.01, 0.006, 0.006, 0.04, 5, ACO, 'z', 2); }
  // chave grande de ferro, de porta de igreja, pendurada num prego
  forma('chave-de-ferro', 22, function (o) { prego(o); argola(o, 0, 0, 0.012, 0.03, 0.0065, 0x5a5650); galho(o, [[0, -0.03, 0.012, 0.008], [0, -0.165, 0.012, 0.0075]], 6, 0x635e56, { tampas: 2 }); cl(o, 0.004, -0.16, 0.007, 0.042, -0.142, 0.017, 0x635e56); cl(o, 0.004, -0.132, 0.007, 0.034, -0.118, 0.017, 0x635e56); cil(o, 0, -0.052, 0.012, 0.012, 0.012, 0.012, 6, 0x6d675c, 'y', 3); etiqueta(o, -0.055, -0.035, 0xc9bb93, 2); });
  // chave de cadeado do Exército, de latão, com a chapa vermelha
  forma('chave-de-cadeado', 22, function (o) { prego(o); argola(o, 0, 0, 0.012, 0.024, 0.0035, INOX); for (var i = 0; i < 2; i++) { K.transformar(o, i * 0.012, -0.022, 0.012 + i * 0.006, 0, 0, i ? 0.35 : -0.12); cil(o, 0, -0.02, -0.003, 0.021, 0.021, 0.006, 8, LATAO, 'z', 3); cl(o, -0.007, -0.095, -0.003, 0.007, -0.035, 0.003, LATAO); for (var k = 0; k < 3; k++) cl(o, 0.007, -0.088 + k * 0.017, -0.003, 0.013, -0.079 + k * 0.017, 0.003, LATAO); K.semTransformar(o); } etiqueta(o, -0.05, -0.03, 0xa8433a, 1); });
  // chave de carro deitada, com o chaveiro da rodoviária
  function chaveDeCarro(o) { chanfrada(o, -0.02, -0.02, -0.006, 0.02, 0.025, 0.008, 0.007, PRETO); cl(o, -0.006, -0.08, -0.002, 0.006, -0.02, 0.003, INOX); cl(o, 0.006, -0.07, -0.002, 0.011, -0.055, 0.003, INOX); argola(o, 0, 0.035, 0, 0.014, 0.002, INOX, 6); cl(o, -0.02, 0.05, -0.004, 0.02, 0.12, 0.004, 0x9c4438); folha(o, [-0.013, 0.07, 0.0055, 0.013, 0.07, 0.0055, 0.013, 0.1, 0.0055, -0.013, 0.1, 0.0055], 0xd5cfb8, 0, 0, 1); }
  forma('cracha', 20, function (o) { // o cartão com a foto, a faixa azul da CMC e o cordão embolado
    K.transformar(o, 0, 0.012, 0, -PI / 2 + 0.12, 0, 0.3); cl(o, -0.045, -0.065, -0.002, 0.045, 0.065, 0.003, 0xd6d3c4); cl(o, -0.045, 0.036, 0.003, 0.045, 0.065, 0.0045, 0x2f5d84, 16 + 8); cl(o, -0.036, -0.014, 0.003, -0.004, 0.028, 0.0045, 0x9fb0b4, 16); cl(o, -0.026, -0.012, 0.0045, -0.014, 0.008, 0.006, 0xb98a66, 16); cl(o, -0.027, 0.008, 0.0045, -0.013, 0.02, 0.006, 0x3a2c22, 16);
    for (var i = 0; i < 3; i++) cl(o, 0.003, 0.02 - i * 0.013, 0.003, 0.036 - i * 0.006, 0.0245 - i * 0.013, 0.0045, 0x3c4043, 16); for (i = 0; i < 9; i++) cl(o, -0.035 + i * 0.008, -0.05, 0.003, -0.031 + i * 0.008, -0.03, 0.0045, PRETO, 16); cl(o, -0.01, 0.062, -0.001, 0.01, 0.08, 0.004, INOX); K.semTransformar(o);
    galho(o, [[-0.025, 0.02, -0.075, 0.005], [0.03, 0.02, -0.11, 0.005], [0.1, 0.014, -0.07, 0.005], [0.12, 0.012, 0.0, 0.005], [0.07, 0.012, 0.07, 0.005], [-0.02, 0.012, 0.09, 0.005], [-0.08, 0.012, 0.05, 0.005], [-0.095, 0.012, -0.03, 0.005], [-0.03, 0.022, -0.078, 0.005]], 4, 0x2f5d84);
  });
  function radio(o) { // caixinha cinza e laranja, alto-falante, sintonia e a antena puxada
    o.variacao = 0.02; chanfrada(o, -0.1, 0, -0.03, 0.1, 0.135, 0.03, 0.012, 0x4d5552); cl(o, -0.094, 0.006, 0.03, 0.094, 0.128, 0.034, 0x3a403e, 63 - 32); cil(o, -0.046, 0.064, 0.034, 0.04, 0.04, 0.003, 10, 0x2a2e2d, 'z', 2); for (var i = 0; i < 5; i++) cl(o, -0.08, 0.036 + i * 0.013, 0.037, -0.012, 0.041 + i * 0.013, 0.0395, 0x6d7672, 16);
    cl(o, 0.004, 0.088, 0.034, 0.084, 0.118, 0.037, 0xd0b26a, 16); cl(o, 0.036, 0.088, 0.037, 0.039, 0.118, 0.039, 0xa8402f, 16); cil(o, 0.066, 0.045, 0.034, 0.02, 0.018, 0.012, 9, 0xb5622f, 'z', 2); cil(o, 0.022, 0.045, 0.034, 0.013, 0.012, 0.01, 8, 0x8b9390, 'z', 2);
    galho(o, [[0.085, 0.13, -0.015, 0.0045], [0.0, 0.145, -0.02, 0.0035], [-0.09, 0.15, -0.02, 0.003]], 5, INOX, { tampas: 2 }); galho(o, [[-0.085, 0.13, 0, 0.005], [-0.06, 0.165, 0, 0.005], [0.03, 0.165, 0, 0.005], [0.055, 0.13, 0, 0.005]], 4, PRETO);
  }
  // Caixa de abrir: junta 1 é a tampa (abre na primeira metade), junta 2 é o que havia dentro (some quando fica vazia).
  function caixa(x, y, z, eixo, max) { return function (v, k, M) { if (k === 1) { var t = Math.min(1, v * 2); giraEm(M, x, y, z, eixo, max * t * (2 - t)); } else { var e = v > 0.01 && v < 0.999 ? 1 : 0.0001; M.makeScale(e, e, e); } }; }
  forma('maleta', 40, function (o, J) { // caixa de socorro branca, cruz VERDE, fecho de latão
    var B = 0xc9c5b4, V = 0x3f7a55, i; o.variacao = 0.02;
    cl(o, -0.24, 0, -0.15, 0.24, 0.02, 0.15, B, 63); for (i = 0; i < 2; i++) { cl(o, i ? 0.225 : -0.24, 0.02, -0.15, i ? 0.24 : -0.225, 0.2, 0.15, B, 63 - 8); cl(o, -0.225, 0.02, i ? 0.135 : -0.15, 0.225, 0.2, i ? 0.15 : -0.135, B, 63 - 8); }
    folha(o, [-0.22, 0.03, -0.13, 0.22, 0.03, -0.13, 0.22, 0.03, 0.13, -0.22, 0.03, 0.13], 0x6e6a5e, 0, 1, 0); cl(o, -0.055, 0.075, 0.15, 0.055, 0.11, 0.153, V, 16); cl(o, -0.0175, 0.038, 0.15, 0.0175, 0.147, 0.1535, V, 16);
    for (i = 0; i < 8; i++) chanfrada(o, (i & 1 ? 0.19 : -0.24) + 0, (i & 2) * 0.09, (i & 4 ? 0.11 : -0.156), (i & 1 ? 0.246 : -0.19), (i & 2) * 0.09 + 0.022, (i & 4 ? 0.156 : -0.11), 0.004, 0x7f8784);
    J(2, function () { K.transformar(o, -0.07, 0.1, -0.035, -PI / 2, 0, 0); radio(o); K.transformar(o, 0, 0, 0, 0, 0, 0); cil(o, 0.13, 0.03, 0.05, 0.035, 0.035, 0.07, 8, 0xd8d5c8, 'y', 2); cl(o, 0.09, 0.03, -0.1, 0.2, 0.08, -0.03, 0xb7c2b0, FUNDO); K.semTransformar(o); });
    J(1, function () { cl(o, -0.245, 0.2, -0.155, 0.245, 0.262, 0.155, B, 63 - 8); folha(o, [-0.225, 0.205, -0.135, 0.225, 0.205, -0.135, 0.225, 0.205, 0.135, -0.225, 0.205, 0.135], 0x8a8676, 0, -1, 0); cl(o, -0.12, 0.262, -0.0375, 0.12, 0.266, 0.0375, V, 4); cl(o, -0.0375, 0.262, -0.12, 0.0375, 0.2665, 0.12, V, 4); for (var s = -1; s <= 1; s += 2) cl(o, s * 0.15 - 0.018, 0.165, 0.15, s * 0.15 + 0.018, 0.225, 0.165, LATAO, 63 - 32); galho(o, [[-0.06, 0.225, 0.155, 0.008], [-0.05, 0.215, 0.19, 0.008], [0.05, 0.215, 0.19, 0.008], [0.06, 0.225, 0.155, 0.008]], 5, PRETO); });
  }, caixa(0, 0.2, -0.15, 0, -1.9), CHAO);
  forma('mala', 40, function (o, J) { // mala de viagem de couro, com cinta; aberta mostra a roupa e a garrafa
    var C = 0x7c4f35, C2 = 0x5c3a28, i; o.variacao = 0.04;
    cl(o, -0.36, 0, -0.24, 0.36, 0.015, 0.24, C2, 63); for (i = 0; i < 2; i++) { cl(o, i ? 0.34 : -0.36, 0.015, -0.24, i ? 0.36 : -0.34, 0.13, 0.24, C, 63 - 8); cl(o, -0.34, 0.015, i ? 0.22 : -0.24, 0.34, 0.13, i ? 0.24 : -0.22, C, 63 - 8); }
    J(2, function () { [[-0.2, -0.08, 0x8a8f7a], [0.02, -0.1, 0x9a6a55], [-0.12, 0.1, 0x6f8494], [0.14, 0.08, 0xb7a884]].forEach(function (q, n) { chanfrada(o, q[0] - 0.13, 0.015, q[1] - 0.1, q[0] + 0.12, 0.075 + (n % 2) * 0.025, q[1] + 0.1, 0.02, q[2]); }); cil(o, 0.27, 0.05, -0.14, 0.035, 0.035, 0.24, 8, 0x8fb0bc, 'z', 3); cil(o, 0.27, 0.05, 0.1, 0.014, 0.014, 0.03, 6, 0x3f6f9a, 'z', 2); });
    for (i = 0; i < 4; i++) chanfrada(o, i & 1 ? 0.3 : -0.367, 0, i & 2 ? 0.18 : -0.247, i & 1 ? 0.367 : -0.3, 0.05, i & 2 ? 0.247 : -0.18, 0.01, C2);
    J(1, function () { cl(o, -0.365, 0.13, -0.245, 0.365, 0.21, 0.245, C, 63 - 8); folha(o, [-0.35, 0.133, -0.23, 0.35, 0.133, -0.23, 0.35, 0.133, 0.23, -0.35, 0.133, 0.23], 0xa08f73, 0, -1, 0); for (var s = -1; s <= 1; s += 2) { cl(o, s * 0.2 - 0.025, 0.05, -0.25, s * 0.2 + 0.025, 0.216, 0.25, C2, 4 + 16); cl(o, s * 0.2 - 0.02, 0.1, 0.25, s * 0.2 + 0.02, 0.15, 0.258, LATAO, 63 - 32); } galho(o, [[-0.08, 0.15, 0.245, 0.012], [-0.06, 0.15, 0.29, 0.012], [0.06, 0.15, 0.29, 0.012], [0.08, 0.15, 0.245, 0.012]], 5, C2); etiquetaDeMala(o); });
  }, caixa(0, 0.13, -0.24, 0, -1.95), CHAO);
  function etiquetaDeMala(o) { K.transformar(o, 0.03, 0.214, 0.09, -PI / 2, 0, 0.35); cl(o, -0.05, -0.03, 0, 0.05, 0.03, 0.002, 0xd1c7a4, 16); cl(o, -0.035, 0.0, 0.002, 0.03, 0.006, 0.004, 0x33302b, 16); cl(o, -0.035, -0.014, 0.002, 0.012, -0.008, 0.004, 0x33302b, 16); K.semTransformar(o); }
  forma('porta-luvas', 30, function (o, J) { // a boca no painel, com o pé de cabra atravessado e a tampa que cai
    cl(o, -0.19, -0.1, -0.1, 0.19, 0.1, 0.0, 0x34383a, 1 + 2 + 4 + 8 + 32); folha(o, [-0.17, -0.08, 0.001, 0.17, -0.08, 0.001, 0.17, 0.08, 0.001, -0.17, 0.08, 0.001], 0x0d0e0f, 0, 0, 1); moldura(o, [-0.19, -0.1, 0.004, 0.19, -0.1, 0.004, 0.19, 0.1, 0.004, -0.19, 0.1, 0.004], [0.06, 0.1], 0x3f4446, 0x0d0e0f, 0.004, 0, 0, 1); J(2, function () { galho(o, [[-0.16, -0.055, 0.012, 0.011], [0.13, 0.03, 0.02, 0.011], [0.155, 0.055, 0.03, 0.009]], 6, 0x8c2f24, { tampas: 3 }); cl(o, -0.12, -0.078, 0.001, 0.06, -0.05, 0.012, 0xb8b196, FUNDO); });
    J(1, function () { cl(o, -0.172, -0.085, 0.006, 0.172, 0.085, 0.022, 0x4a5052, 63); cl(o, -0.03, 0.045, 0.022, 0.03, 0.065, 0.032, INOX, 63 - 32); });
  }, caixa(0, -0.085, 0.006, 0, 1.75));
  forma('caixa-suprimentos', 60, function (o, J) { // caixote militar verde com estêncil e cantoneiras
    var V = VERDE_EB, i, s; o.variacao = 0.05;
    for (i = 0; i < 3; i++) for (s = -1; s <= 1; s += 2) { cl(o, -0.6, 0.06 + i * 0.16, s > 0 ? 0.31 : -0.34, 0.6, 0.212 + i * 0.16, s > 0 ? 0.34 : -0.31, V, 63); cl(o, s > 0 ? 0.57 : -0.6, 0.06 + i * 0.16, -0.31, s > 0 ? 0.6 : -0.57, 0.212 + i * 0.16, 0.31, V, 63); }
    cl(o, -0.57, 0.06, -0.31, 0.57, 0.1, 0.31, 0x3f4730, 4); for (s = -1; s <= 1; s += 2) cl(o, s * 0.42 - 0.05, 0, -0.34, s * 0.42 + 0.05, 0.06, 0.34, M2, 63); for (i = 0; i < 4; i++) cl(o, i & 1 ? 0.54 : -0.615, 0.05, i & 2 ? 0.29 : -0.355, i & 1 ? 0.615 : -0.54, 0.55, i & 2 ? 0.355 : -0.29, 0x474d3a, 63 - 8);
    palavra(o, function (u, v, h) { return [u, v, 0.341 + h]; }, 'SUPRIMENTOS', 0, 0.36, 0.075, 0.013, 0xc7c4ad, 0.003, [0, 0, 1], 0); palavra(o, function (u, v, h) { return [u, v, 0.341 + h]; }, 'EMBARQUE 3', 0, 0.22, 0.05, 0.009, 0xc7c4ad, 0.003, [0, 0, 1], 0);
    J(2, function () { for (i = 0; i < 4; i++) cil(o, -0.4 + i * 0.13, 0.1, -0.1, 0.045, 0.045, 0.2, 7, i % 2 ? 0x9a8c60 : 0x8d9aa0, 'y', 2); chanfrada(o, 0.12, 0.1, -0.22, 0.5, 0.3, 0.2, 0.03, 0x6d6f55); barra(o, -0.45, 0.22, 0.2, 0.3, 0.4, 0.05, 0.03, 0.03, M3); });
    J(1, function () { for (var k = 0; k < 4; k++) cl(o, -0.62, 0.545, -0.36 + k * 0.18, 0.62, 0.585, -0.186 + k * 0.18, V, 63); for (k = -1; k <= 1; k += 2) { cl(o, k * 0.42 - 0.04, 0.585, -0.35, k * 0.42 + 0.04, 0.605, 0.35, 0x474d3a, 63 - 8); cl(o, k * 0.3 - 0.03, 0.47, 0.36, k * 0.3 + 0.03, 0.59, 0.375, ACO, 63 - 32); } });
  }, caixa(0, 0.545, -0.35, 0, -1.85), CHAO);
  forma('caixa-de-chaves', 24, function (o, J) { // cofrinho de guichê: a tampa levanta e a chave está dentro
    var C = 0x66756f, i; cl(o, -0.16, 0, -0.11, 0.16, 0.015, 0.11, C, 63); for (i = 0; i < 2; i++) { cl(o, i ? 0.15 : -0.16, 0.015, -0.11, i ? 0.16 : -0.15, 0.09, 0.11, C, 63 - 8); cl(o, -0.15, 0.015, i ? 0.1 : -0.11, 0.15, 0.09, i ? 0.11 : -0.1, C, 63 - 8); }
    folha(o, [-0.15, 0.02, -0.1, 0.15, 0.02, -0.1, 0.15, 0.02, 0.1, -0.15, 0.02, 0.1], 0x3a3430, 0, 1, 0); cl(o, -0.15, 0.015, -0.02, 0.15, 0.05, -0.012, C, 63 - 8); for (i = 0; i < 4; i++) cil(o, -0.11 + i * 0.07, 0.02, -0.06, 0.016, 0.016, 0.012, 7, i % 2 ? LATAO : INOX, 'y', 2); cl(o, -0.03, 0.04, 0.11, 0.03, 0.07, 0.114, 0xd1c7a4, 16);
    J(2, function () { K.transformar(o, 0.07, 0.03, 0.045, -PI / 2, 0, 1.45); chaveDeCarro(o); K.semTransformar(o); });
    J(1, function () { cl(o, -0.165, 0.09, -0.115, 0.165, 0.115, 0.115, C, 63); galho(o, [[-0.05, 0.115, 0, 0.006], [-0.045, 0.14, 0, 0.006], [0.045, 0.14, 0, 0.006], [0.05, 0.115, 0, 0.006]], 5, INOX); cl(o, -0.012, 0.07, 0.112, 0.012, 0.1, 0.12, LATAO, 63 - 32); });
  }, caixa(0, 0.09, -0.11, 0, -1.8));
  forma('placa-pichada', 70, function (o) { // placa verde da rodovia, com o recado em cima do que ela dizia
    var i, P = function (u, v, h) { return [u, v, 0.032 + h]; }, N = [0, 0, 1];
    for (i = -1; i <= 1; i += 2) cil(o, i * 0.75, -0.3, -0.03, 0.045, 0.045, 2.75, 7, ACO, 'y', 2); cl(o, -1.1, 1.15, 0, 1.1, 2.4, 0.028, COR.placaBorda, 63); folha(o, [-1.06, 1.19, 0.03, 1.06, 1.19, 0.03, 1.06, 2.36, 0.03, -1.06, 2.36, 0.03], COR.placa, 0, 0, 1);
    cl(o, -0.95, 2.2, 0.03, -0.1, 2.27, 0.0315, 0x8f9a86, 16); cl(o, -0.95, 2.06, 0.03, 0.2, 2.13, 0.0315, 0x8f9a86, 16); cl(o, 0.55, 2.06, 0.03, 0.9, 2.13, 0.0315, 0x8f9a86, 16);
    palavra(o, P, 'ELES', -0.42, 1.99, 0.34, 0.052, 0xd6d0bd, 0.004, N, 0.12); palavra(o, P, 'ESCUTAM', 0.02, 1.5, 0.36, 0.056, 0xa33327, 0.006, N, 0.14);
    [[-0.86, 1.32, 0.13], [-0.32, 1.33, 0.1], [0.1, 1.32, 0.12], [0.62, 1.33, 0.09]].forEach(function (q) { traco(o, P, q[0], q[1], q[0] + 0.004, q[1] - q[2], 0.018, 0xa33327, 0.006, 0, 0, 1); }); traco(o, P, 0.45, 2.15, 0.9, 1.85, 0.03, 0xd6d0bd, 0.004, 0, 0, 1); traco(o, P, 0.9, 1.85, 0.74, 1.87, 0.03, 0xd6d0bd, 0.004, 0, 0, 1); traco(o, P, 0.9, 1.85, 0.84, 1.99, 0.03, 0xd6d0bd, 0.004, 0, 0, 1);
  }, null, { tom: 0.1, escala: 0.7, ferrugem: 0.16, oc: 0.2, forca: 0.4 });
  forma('placa-oficial', 60, function (o) { // chapa parafusada no alambrado
    var P = function (u, v, h) { return [u, v, 0.012 + h]; }, N = [0, 0, 1], i; cl(o, -0.62, -0.42, 0, 0.62, 0.42, 0.012, 0xcdc8b4, 63); cl(o, -0.62, 0.24, 0.012, 0.62, 0.42, 0.0135, 0x55603f, 16); palavra(o, P, 'EMBARQUE 3', 0, 0.33, 0.1, 0.017, 0xd6d1bd, 0.004, N, 0);
    for (i = 0; i < 4; i++) { cl(o, -0.52, 0.14 - i * 0.06, 0.012, 0.1 + acaso(i) * 0.38, 0.165 - i * 0.06, 0.0145, 0x3b3a34, 16); cil(o, i & 1 ? 0.57 : -0.57, i & 2 ? 0.2 : -0.38, 0.012, 0.018, 0.018, 0.008, 6, ACO, 'z', 2); } K.transformar(o, 0, -0.2, 0.018, 0, 0, 0.07); cl(o, -0.56, -0.085, 0, 0.56, 0.085, 0.002, 0x9a3a2e, 16); palavra(o, function (u, v, h) { return [u, v, h]; }, 'DESATIVADO', 0, 0, 0.105, 0.018, 0xe0dac6, 0.005, N, 0); K.semTransformar(o);
  }, null, { tom: 0.08, escala: 0.4, ferrugem: 0.16 });
  forma('registro-caixa', 70, function (o, J) { // o cano que desce da caixa-d'água, a bica e a alavanca do registro
    var A = 0x5f7a86, F1 = 0x8a5a44; galho(o, [[0, 8.3, 0, 0.07], [0, 1.5, 0, 0.07], [0, 0.95, 0, 0.07], [0, 0.95, 0.35, 0.065], [0, 0.72, 0.42, 0.06]], 8, A); [7.9, 5.6, 3.3, 1.6].forEach(function (y) { cil(o, 0, y, 0, 0.115, 0.115, 0.05, 8, F1, 'y', 3); }); cil(o, 0, -0.2, 0, 0.05, 0.05, 1.12, 6, ACO, 'y', 0); cl(o, -0.35, -0.3, 0.12, 0.35, 0.1, 0.75, COR.concreto, 63 - 8); folha(o, [-0.24, 0.104, 0.22, 0.24, 0.104, 0.22, 0.24, 0.104, 0.65, -0.24, 0.104, 0.65], 0x3f4a42, 0, 1, 0);
    K.torno(o, 'z', 8, [[0.1, 0, 0.95, 0.1, 0.1, F1, 2], [0.14, 0, 0.95, 0.12, 0.12, F1, 2], [0.24, 0, 0.95, 0.12, 0.12, F1, 2], [0.28, 0, 0.95, 0.1, 0.1, F1, 2]]); cil(o, 0, 1.0, 0.19, 0.035, 0.035, 0.14, 6, ACO, 'y', 2); cl(o, -0.16, 1.3, 0.075, 0.16, 1.5, 0.082, 0xc8c2aa, 63); palavra(o, function (u, v, h) { return [u, v, 0.083 + h]; }, 'AGUA BOA', 0, 1.4, 0.048, 0.008, 0x2f5d84, 0.003, [0, 0, 1], 0.05);
    J(1, function () { cl(o, -0.02, 1.13, 0.17, 0.26, 1.155, 0.21, 0xa8402f, 63); cil(o, 0, 1.11, 0.19, 0.035, 0.035, 0.05, 6, ACO, 'y', 2); });
  }, function (v, k, M) { giraEm(M, 0, 1.13, 0.19, 1, -1.5 * v); }, FERRO);
  forma('volante', 60, function (o, J) { // registro geral: cano grosso no chão, corpo flangeado, haste e a roda vermelha
    var A = 0x4f6a78, B = 0x3d5561, i; galho(o, [[-1.2, 0.42, -0.25, 0.2], [1.2, 0.42, -0.25, 0.2]], 10, A, { tampas: 3, corTampa: 0x1d2426 }); for (i = -1; i <= 1; i += 2) { cil(o, i * 0.42 - 0.03, 0.42, -0.25, 0.31, 0.31, 0.06, 12, B, 'x', 3); cil(o, i * 1.0 - 0.03, 0.42, -0.25, 0.27, 0.27, 0.06, 12, B, 'x', 3); cl(o, i * 0.9 - 0.12, 0, -0.45, i * 0.9 + 0.12, 0.25, -0.05, COR.concreto, 63 - 8); for (var k = 0; k < 6; k++) cil(o, i * 0.42 + (i > 0 ? 0.03 : -0.055), 0.42 + Math.sin(k * PI / 3) * 0.26, -0.25 + Math.cos(k * PI / 3) * 0.26, 0.022, 0.022, 0.025, 5, INOX, 'x', 3); }
    K.torno(o, 'y', 10, [[0.2, 0, -0.25, 0.3, 0.28, A, 3], [0.66, 0, -0.25, 0.3, 0.28, A, 3], [0.72, 0, -0.25, 0.2, 0.2, A, 2], [0.95, 0, -0.25, 0.16, 0.16, B, 2], [1.0, 0, -0.25, 0.09, 0.09, B, 2]], {}); cl(o, -0.06, 0.92, -0.31, 0.06, 1.22, -0.02, B, 63); cl(o, -0.16, 0.5, 0.03, 0.16, 0.62, 0.045, 0xc8c2aa, 63); palavra(o, function (u, v, h) { return [u, v, 0.046 + h]; }, 'GERAL', 0, 0.56, 0.06, 0.01, 0x8c2f24, 0.003, [0, 0, 1], 0);
    J(1, function () { var R = 0xa03c2e, L = [], a; for (i = 0; i <= 14; i++) { a = i * 2 * PI / 14; L.push([Math.cos(a) * 0.33, 1.12 + Math.sin(a) * 0.33, 0.1, 0.024]); } galho(o, L, 5, R); for (i = 0; i < 5; i++) { a = i * 2 * PI / 5 + 0.3; barra(o, 0, 1.12, 0.08, Math.cos(a) * 0.33, 1.12 + Math.sin(a) * 0.33, 0.1, 0.035, 0.02, R); } cil(o, 0, 1.12, -0.03, 0.06, 0.05, 0.16, 8, 0x5c6664, 'z', 2); });
  }, function (v, k, M) { giraEm(M, 0, 1.12, 0, 2, -v * PI * 6); }, FERRO);
  // As duas folhas do portão da Ponte Velha. Fecham em x = 0; abrem para o lado da ponte (+Z).
  var FOLHA = 2.85;
  forma('portao-ponte', 140, function (o, J) {
    function lado(s) { var i, V = VERDE_EB, x0 = s * 0.05, x1 = s * (FOLHA - 0.06), t = 0.07;
      barra(o, x0, 0.18, 0, x0, 2.35, 0, t, t, V); barra(o, x1, 0.12, 0, x1, 2.35, 0, t, t, V); [0.2, 1.25, 2.32].forEach(function (y) { barra(o, x0, y, 0, x1, y, 0, t, t, V); }); barra(o, x0, 0.22, 0, x1, 1.23, 0, 0.05, 0.04, V); barra(o, x1, 1.28, 0, x0, 2.3, 0, 0.05, 0.04, V);
      for (i = 1; i < 11; i++) { var x = x0 + (x1 - x0) * i / 11; dupla(o, [x - 0.012, 0.2, 0, x + 0.012, 0.2, 0, x + 0.012, 2.3, 0, x - 0.012, 2.3, 0], 0x6d7568, 0, 0, 1); } for (i = 0; i < 8; i++) { var y = 0.42 + i * 0.25; dupla(o, [x0, y, 0.004, x1, y, 0.004, x1, y + 0.02, 0.004, x0, y + 0.02, 0.004], 0x5f675a, 0, 0, 1); }
      serpentina(o, x0, 2.52, 0, x1, 2.52, 0, 0.17, 7); for (i = 0; i < 2; i++) cil(o, x1 - s * 0.0, 0.5 + i * 1.4, 0, 0.055, 0.055, 0.14, 6, PRETO, 'y', 3);
      if (s < 0) { cl(o, -2.0, 1.32, -0.06, -0.7, 2.02, -0.04, 0xb9a24a, 63); var P = function (u, v, h) { return [-u - 1.35, v, -0.061 - h]; }; palavra(o, P, 'PONTE', 0, 1.84, 0.17, 0.03, PRETO, 0.004, [0, 0, -1], 0); palavra(o, P, 'FECHADA', 0, 1.53, 0.2, 0.036, 0x8c2f24, 0.004, [0, 0, -1], 0); }
      else { cl(o, 0.75, 1.36, -0.055, 1.75, 1.96, -0.04, 0xa03c2e, 63); var Q = function (u, v, h) { return [-u + 1.25, v, -0.056 - h]; }; palavra(o, Q, 'PARE', 0, 1.66, 0.3, 0.05, 0xd9d4c2, 0.004, [0, 0, -1], 0); }
    }
    J(1, function () { lado(-1); }); J(2, function () { lado(1); });
    J(3, function () { var i; for (i = 0; i < 7; i++) argola(o, -0.12 + i * 0.04, 1.28 - Math.sin(i / 6 * PI) * 0.1, -0.055 - (i % 2) * 0.012, 0.03, 0.007, ACO, 6); cl(o, -0.055, 1.02, -0.1, 0.055, 1.14, -0.055, LATAO, 63); argola(o, 0, 1.15, -0.077, 0.036, 0.009, INOX, 8); });
  }, function (v, k, M) { var a = v * v * (3 - 2 * v) * 1.72; if (k === 1) giraEm(M, -FOLHA, 0, 0, 1, a * -1); else if (k === 2) giraEm(M, FOLHA, 0, 0, 1, a); else M.makeScale(v > 0.01 ? 0.0001 : 1, v > 0.01 ? 0.0001 : 1, v > 0.01 ? 0.0001 : 1); }, { tom: 0.1, escala: 0.6, ferrugem: 0.24, corFerrugem: COR.ferrugem });
  function serpentina(o, x0, y0, z0, x1, y1, z1, r, voltas) { // arame farpado em rolo: fita quebrada, quatro pontos por volta
    var n = voltas * 5, i, L = Math.sqrt((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0)) || 1, ux = (z1 - z0) / L, uz = -(x1 - x0) / L, a, p = null;
    for (i = 0; i <= n; i++) { a = i / n * voltas * 2 * PI; var t = i / n, q = [x0 + (x1 - x0) * t + ux * Math.cos(a) * r, y0 + (y1 - y0) * t + Math.sin(a) * r, z0 + (z1 - z0) * t + uz * Math.cos(a) * r]; if (p) { dupla(o, [p[0], p[1] - 0.011, p[2], q[0], q[1] - 0.011, q[2], q[0], q[1] + 0.011, q[2], p[0], p[1] + 0.011, p[2]], i % 3 ? 0x8d938f : 0x6b6f6b, ux, 0.2, uz); if (i % 2) dupla(o, [q[0] - 0.03, q[1] + 0.02, q[2], q[0] + 0.03, q[1] - 0.02, q[2], q[0], q[1] + 0.04, q[2] + 0.02], 0x9ba19c, ux, 0.3, uz); } p = q; }
  }
  // ── o que não se mexe: objetos do cenário e móveis das cenas (entram na malha do pedaço) ───
  var TINTA = { tom: 0.09, escala: 0.35, ferrugem: 0.12, oc: 0.25, forca: 0.6, chao: true }, PANO = { tom: 0.1, escala: 0.3, oc: 0.2, forca: 0.5 };
  function reg(id, n, fazer, acab, corpos, guarda) { K.registrar(id, n, fazer, acab); Malhas.corpos[id] = corpos || function () { return []; }; if (corpos === undefined) Construcoes.movel(id, guarda || null, true); }
  function balde(o, x, z, r, h, cor, alca) { cil(o, x, 0, z, r, r * 0.76, h, 10, cor, 'y', 2); cil(o, x, 0, z, r * 1.07, r * 1.07, 0.022, 10, cor, 'y', 2); if (alca) galho(o, [[x - r * 1.05, 0.03, z, 0.005], [x - r * 0.7, 0.012, z + r * 1.15, 0.005], [x + r * 0.7, 0.012, z + r * 1.15, 0.005], [x + r * 1.05, 0.03, z, 0.005]], 3, ACO); }
  reg('vasilhas-viradas', 3, function (o, v) { // balde, bacia, panela, lata: tudo de boca para baixo, enfileirado
    o.variacao = 0.05; var B = [0x5f7f92, 0xb5623f, 0x8f9a94][v];
    balde(o, -0.62, 0.02, 0.16, 0.27, B, 1); cil(o, -0.2, 0, -0.04, 0.24, 0.19, 0.1, 12, [0x9aa3a4, 0x5f7f92, 0xa8a48e][v], 'y', 2); cil(o, 0.24, 0, 0.03, 0.125, 0.12, 0.15, 10, INOX, 'y', 2); cl(o, 0.34, 0.1, 0.015, 0.4, 0.12, 0.045, PRETO); cl(o, 0.08, 0.1, 0.015, 0.14, 0.12, 0.045, PRETO); cil(o, 0.56, 0, -0.03, 0.085, 0.085, 0.13, 9, v === 1 ? 0xb39a4a : LATAO, 'y', 2);
    if (v !== 2) balde(o, 0.86, 0.02, 0.13, 0.22, v ? 0x8f9a94 : 0xb5623f); if (v) { cil(o, -0.2, 0.1, -0.04, 0.16, 0.13, 0.07, 10, 0xc8c2aa, 'y', 2); cil(o, 0.24, 0.15, 0.03, 0.05, 0.045, 0.09, 8, 0xb9c4c0, 'y', 2); } else for (var i = 0; i < 3; i++) cil(o, 0.0 + i * 0.09, 0, 0.27, 0.034, 0.028, 0.09, 7, 0xb9c4c0, 'y', 2);
  }, TINTA);
  function bota(o, x, z, giro, k, cor, tomba) { K.transformar(o, x, tomba ? 0.055 * k : 0, z, 0, giro, tomba || 0); cil(o, 0, 0.07 * k, -0.045 * k, 0.05 * k, 0.062 * k, 0.24 * k, 8, cor, 'y', 0); cil(o, 0, 0.308 * k, -0.045 * k, 0.053 * k, 0.053 * k, 0.001, 8, 0x17130f, 'y', 2); chanfrada(o, -0.05 * k, 0.018 * k, -0.105 * k, 0.05 * k, 0.12 * k, 0.17 * k, 0.03 * k, cor); cl(o, -0.054 * k, 0, -0.11 * k, 0.054 * k, 0.02 * k, 0.175 * k, 0x2b2621); cl(o, -0.056 * k, 0.27 * k, -0.06 * k, 0.056 * k, 0.285 * k, -0.03 * k, 0x3b2c20); K.semTransformar(o); }
  reg('botas', 1, function (o) { o.variacao = 0.06; bota(o, -0.27, 0, 0.08, 1.12, 0x5a3f2a); bota(o, -0.12, 0.02, -0.05, 1.12, 0x5a3f2a); bota(o, 0.13, 0.01, 0.12, 0.9, 0x7a4a33); bota(o, 0.26, -0.01, -0.02, 0.9, 0x7a4a33); folha(o, [-0.42, 0.004, -0.17, 0.42, 0.004, -0.17, 0.42, 0.004, 0.23, -0.42, 0.004, 0.23], 0x6d6248, 0, 1, 0); }, TINTA);
  reg('bone-na-cerca', 1, function (o) { // o boné do menino, enfiado na ponta do mourão
    var C = 0xa03c2e; K.transformar(o, 0, 1.25, 0, 0.1, 0, 0.12); K.torno(o, 'y', 10, [[0, 0, 0, 0.098, 0.112, C, 2], [0.045, 0, 0, 0.096, 0.108, C, 2], [0.085, 0, -0.004, 0.07, 0.08, C, 2], [0.105, 0, -0.008, 0.03, 0.034, C, 2]], { tampas: 2, suave: 0.5 }); cil(o, 0, 0.104, -0.008, 0.01, 0.008, 0.012, 6, 0xd6d0bd, 'y', 2);
    dupla(o, [-0.085, 0.006, 0.07, -0.07, -0.012, 0.17, -0.025, -0.014, 0.205, 0.025, -0.014, 0.205, 0.07, -0.012, 0.17, 0.085, 0.006, 0.07], 0x7e2d22, 0, 1, 0.1); cl(o, -0.034, 0.03, 0.098, 0.034, 0.078, 0.108, 0xd6d0bd, 16); cl(o, -0.012, 0.038, 0.108, 0.012, 0.07, 0.11, 0x3f6f9a, 16); K.semTransformar(o);
  }, PANO); Malhas.aprumo['bone-na-cerca'] = 1;
  reg('mesa-dois', 1, function (o) { // posta para dois: prato, copo, talher, a jarra seca no meio e a flor que secou
    var s, k; o.variacao = 0.02;
    for (s = -1; s <= 1; s += 2) { K.transformar(o, s * 0.3, 0, s * 0.17, 0, s > 0 ? 0 : PI, 0); folha(o, [-0.23, 0.002, -0.15, 0.23, 0.002, -0.15, 0.23, 0.002, 0.15, -0.23, 0.002, 0.15], 0xb8895a, 0, 1, 0); folha(o, [-0.2, 0.003, -0.12, 0.2, 0.003, -0.12, 0.2, 0.003, 0.12, -0.2, 0.003, 0.12], 0xc9bb93, 0, 1, 0); cil(o, 0, 0.003, 0, 0.07, 0.118, 0.018, 12, 0xd8d5c8, 'y', 0); cil(o, 0, 0.012, 0, 0.09, 0.09, 0.002, 12, 0xc4c2b4, 'y', 2);
      cl(o, 0.15, 0.003, -0.09, 0.162, 0.008, 0.09, INOX, 63 - 8); cl(o, 0.146, 0.003, -0.1, 0.168, 0.008, -0.04, INOX, 63 - 8); cl(o, -0.164, 0.003, -0.09, -0.15, 0.008, 0.09, INOX, 63 - 8); for (k = 0; k < 3; k++) cl(o, -0.17 + k * 0.01, 0.003, -0.12, -0.166 + k * 0.01, 0.008, -0.08, INOX, 63 - 8); cil(o, 0.13, 0.003, -0.13, 0.03, 0.036, 0.1, 9, 0x9fb7b5, 'y', 0); cil(o, 0.13, 0.016, -0.13, 0.029, 0.029, 0.002, 8, 0x6f8684, 'y', 2); K.semTransformar(o); }
    K.torno(o, 'y', 10, [[0, 0, 0, 0.055, 0.055, 0xb5623f, 2], [0.07, 0, 0, 0.082, 0.082, 0xb5623f, 2], [0.15, 0, 0, 0.05, 0.05, 0xa85838, 2], [0.19, 0, 0, 0.062, 0.062, 0xb5623f, 2]], { tampas: 0, suave: 0.6 }); for (k = 0; k < 4; k++) { var a = k * 1.7 + 0.4; galho(o, [[0, 0.12, 0, 0.004], [Math.cos(a) * 0.06, 0.32, Math.sin(a) * 0.06, 0.003], [Math.cos(a) * 0.13, 0.35 - k * 0.012, Math.sin(a) * 0.13, 0.003]], 3, 0x6d6238); K.bolha(o, Math.cos(a) * 0.135, 0.335 - k * 0.012, Math.sin(a) * 0.135, 0.022, 0.018, 0.022, 5, 0x9a7440, 0.2, k); }
  }, null);
  reg('tampa-poco', 1, function (o) { // tábuas pregadas em duas travessas e a pedra em cima
    var i, x; o.variacao = 0.1; for (i = 0; i < 6; i++) { x = -0.7 + i * 0.235; var h = Math.sqrt(Math.max(0.05, 0.76 * 0.76 - Math.pow(x + 0.115, 2))); cl(o, x, 0.83, -h, x + 0.225, 0.86, h * (i === 4 ? 0.86 : 1), i % 2 ? M1 : M3); } for (i = -1; i <= 1; i += 2) cl(o, -0.66, 0.8, i * 0.42 - 0.05, 0.66, 0.83, i * 0.42 + 0.05, M2, 63 - 4); K.bolha(o, 0.44, 0.91, -0.34, 0.13, 0.075, 0.1, 7, 0x8b877b, 0.2, 5);
  }, { tom: 0.12, escala: 0.4, oc: 0.2, forca: 0.6 });
  Malhas.aprumo['tampa-poco'] = 1;
  reg('quadro-avisos', 1, function (o) { // cortiça com moldura, percevejos e o que sobrou de avisos velhos
    var i, C = [0xcfc4a2, 0xb8c2b4, 0xd3c79a, 0xc9b0a0]; cl(o, -0.95, -0.6, 0, 0.95, 0.6, 0.02, 0x8d6b45, 63 - 32); for (i = 0; i < 2; i++) { cl(o, -1.0, i ? 0.57 : -0.65, 0, 1.0, i ? 0.65 : -0.57, 0.04, M2, 63 - 32); cl(o, i ? 0.93 : -1.0, -0.57, 0, i ? 1.0 : -0.93, 0.57, 0.04, M2, 63 - 32); }
    [[-0.62, 0.2, 0.26, 0.34, 0.06], [-0.6, -0.27, 0.3, 0.2, -0.08], [0.6, 0.24, 0.3, 0.22, 0.04], [0.7, -0.2, 0.22, 0.3, -0.05]].forEach(function (q, n) { K.transformar(o, q[0], q[1], 0.022, 0, 0, q[4]); cl(o, -q[2] / 2, -q[3] / 2, 0, q[2] / 2, q[3] / 2, 0.003, C[n], 16); for (var k = 0; k < 4; k++) cl(o, -q[2] * 0.4, q[3] * (0.28 - k * 0.17), 0.003, q[2] * (0.4 - acaso(n + k) * 0.25), q[3] * (0.28 - k * 0.17) + 0.009, 0.0045, 0x5a554a, 16); cil(o, 0, q[3] * 0.44, 0.003, 0.012, 0.009, 0.01, 6, 0xa8402f, 'z', 2); K.semTransformar(o); }); cl(o, -0.06, -0.52, 0.02, 0.05, -0.42, 0.023, 0xb3a988, 16); cil(o, 0.2, 0.5, 0.02, 0.012, 0.009, 0.01, 6, 0xb08a30, 'z', 2);
  }, null);
  reg('copos-em-fila', 2, function (o, v) { // um copo para cada um: 0 no banco da nave, 1 em cima da mesa, com a concha de medir
    for (var i = 0, n = v ? 12 : 14; i < n; i++) { var x = (i - (n - 1) / 2) * (v ? 0.096 : 0.13) + (acaso(i) - 0.5) * 0.012, z = (acaso(i + 9) - 0.5) * 0.02, t = Math.floor(acaso(i + 40 + v) * 4), r = [0.032, 0.036, 0.03, 0.034][t], h = [0.1, 0.08, 0.12, 0.09][t], agua = (i + v) % 5 === 0; cil(o, x, 0, z, r * 0.82, r, h, 6, [0x9fb7b5, 0xb5623f, 0xa9b8b0, 0xc8c2aa][t], 'y', 0); cil(o, x, agua ? h * 0.4 : 0.012, z, r * 0.85, r * 0.85, 0.001, 6, agua ? 0x86a3a6 : 0x5c645f, 'y', 2); }
    if (v) { cil(o, 0.3, 0, 0.2, 0.03, 0.045, 0.045, 7, INOX, 'y', 0); cil(o, 0.3, 0.012, 0.2, 0.032, 0.032, 0.001, 7, 0x6f7876, 'y', 2); barra(o, 0.26, 0.04, 0.2, 0.0, 0.055, 0.24, 0.012, 0.005, INOX); }
  }, null);
  function banco(o, L) { var s; cl(o, -L, 0.42, -0.2, L, 0.46, 0.2, M1); barra(o, -L, 0.72, -0.24, L, 0.72, -0.24, 0.03, 0.3, M2); for (s = -1; s <= 1; s += 2) K.perfil(o, [-0.27, 0, 0.22, 0, 0.22, 0.5, -0.17, 0.5, -0.24, 0.92, -0.3, 0.92], s * L - 0.03, s * L + 0.03, 'x', M2); }
  reg('bancos-empilhados', 1, function (o) { // três bancos da nave travando a porta: um de pé, um emborcado em cima, um de escora
    o.variacao = 0.07; K.transformar(o, 0, 0, -0.3, 0, 0.03, 0); banco(o, 1.2); K.transformar(o, 0.1, 1.42, -0.34, PI, -0.07, 0.02); banco(o, 1.2); K.transformar(o, -0.35, 0.16, -0.95, 0.12, 0.1, 0.62); banco(o, 1.1); K.semTransformar(o); cl(o, 0.5, 1.42, -0.55, 0.95, 1.72, -0.15, M3); barra(o, -1.15, 0.02, -1.5, -0.6, 1.7, -0.1, 0.08, 0.05, M3);
  }, { tom: 0.1, escala: 0.4, oc: 0.3, forca: 0.6 }, function () { return [['c', 0, -0.45, 1.25, 0.6, 0, 1.7, 'madeira']]; });
  reg('malas-fila', 3, function (o, v) { // ficaram no lugar da fila: mala, trouxa, mochila, galão
    var x = -1.5, i, C = [0x6d4a35, 0x4f5f6b, 0x7a3f36, 0x59614a, 0x8a7a5a, 0x3f4650]; o.variacao = 0.05;
    for (i = 0; i < 5; i++) { var c = C[(i * 2 + v * 3) % 6], t = (i + v) % 5, g = (acaso(i + v * 7) - 0.5) * 0.5; K.transformar(o, x + 0.3, 0, (acaso(i * 3 + v) - 0.5) * 0.16, 0, g, 0);
      if (t === 0) { chanfrada(o, -0.27, 0.02, -0.1, 0.27, 0.62, 0.1, 0.03, c); for (var s = -1; s <= 1; s += 2) cl(o, s * 0.17 - 0.018, 0.02, -0.105, s * 0.17 + 0.018, 0.625, 0.105, 0x3a2a20, 16 + 32 + 4); galho(o, [[-0.08, 0.6, 0, 0.011], [-0.06, 0.67, 0, 0.011], [0.06, 0.67, 0, 0.011], [0.08, 0.6, 0, 0.011]], 4, PRETO); cl(o, 0.02, 0.36, 0.1, 0.13, 0.43, 0.104, 0xd1c7a4, 16); }
      else if (t === 1) { K.bolha(o, 0, 0.22, 0, 0.27, 0.23, 0.22, 8, c, 0.12, v + 3); K.bolha(o, 0.02, 0.46, 0, 0.07, 0.09, 0.07, 6, c, 0.2, v + 5); dupla(o, [0, 0.45, 0, 0.17, 0.55, 0.05, 0.12, 0.43, 0.08], c, 0, 1, 0.4); }
      else if (t === 2) { chanfrada(o, -0.18, 0, -0.12, 0.18, 0.46, 0.13, 0.06, c); chanfrada(o, -0.14, 0.05, 0.1, 0.14, 0.26, 0.19, 0.03, 0x3a3f40); galho(o, [[-0.05, 0.45, -0.04, 0.01], [0, 0.52, -0.04, 0.01], [0.05, 0.45, -0.04, 0.01]], 4, PRETO); }
      else if (t === 3) { K.transformar(o, x + 0.3, 0, 0.02, 0, g, 0); chanfrada(o, -0.33, 0, -0.21, 0.33, 0.2, 0.21, 0.04, c); cl(o, -0.02, 0.0, -0.215, 0.02, 0.205, 0.215, 0x3a2a20, 16 + 32 + 4); K.transformar(o, x + 0.27, 0.2, 0, 0, g + 0.3, 0); chanfrada(o, -0.22, 0, -0.15, 0.22, 0.15, 0.15, 0.03, C[(i + 4) % 6]); }
      else { chanfrada(o, -0.13, 0, -0.1, 0.13, 0.36, 0.1, 0.035, 0x8fb0bc); cil(o, 0.05, 0.36, 0, 0.03, 0.03, 0.04, 7, 0x3f6f9a, 'y', 2); }
      x += 0.62; } K.semTransformar(o);
  }, CHAO);
  reg('colchonetes', 1, function (o) { // três em fila, com a manta de cada um e um travesseiro que ficou
    o.variacao = 0.05; [[-1.0, 0x5f7480, 0x8a7a5a], [0, 0x7d6a55, 0x6d4a45], [1.04, 0x5f7480, 0x59614a]].forEach(function (q, i) { K.transformar(o, q[0], 0, (i % 2) * 0.12, 0, (i - 1) * 0.06, 0); chanfrada(o, -0.36, 0, -0.95, 0.36, 0.08, 0.95, 0.025, q[1]); if (i !== 1) chanfrada(o, -0.24, 0.07, -0.9, 0.24, 0.17, -0.56, 0.05, 0xc4bda6); if (i === 1) for (var k = 0; k < 3; k++) chanfrada(o, -0.26, 0.075 + k * 0.045, 0.45, 0.24, 0.125 + k * 0.045, 0.82, 0.02, k % 2 ? 0x8a5a44 : q[2]); else { folha(o, [-0.37, 0.095, -0.2, 0.3, 0.11, -0.32, 0.38, 0.095, 0.9, -0.34, 0.09, 0.85], q[2], 0, 1, 0); folha(o, [0.3, 0.11, -0.32, 0.38, 0.095, 0.9, 0.43, 0.005, 0.92, 0.42, 0.005, -0.3], q[2], 1, 0.3, 0); folha(o, [-0.34, 0.09, 0.85, 0.38, 0.095, 0.9, 0.4, 0.005, 1.02, -0.34, 0.005, 1.0], q[2], 0, 0.3, 1); } K.semTransformar(o); });
  }, CHAO);
  reg('h-de-cal', 1, function (o) { // o H de pouso, caiado à mão no capim: a cal falha e escorre
    var i, k; o.variacao = 0.06; function faixa(x0, z0, x1, z1, n) { for (i = 0; i < n; i++) { var a = i / n, b = (i + 1) / n - 0.012, j = (acaso(i * 3 + x0 * 7 + z0) - 0.5) * 0.1, k2 = (acaso(i * 5 + x1 * 3) - 0.5) * 0.1, px = z1 !== z0 ? 0.32 : 0, pz = px ? 0 : 0.32; if (acaso(i * 11 + x0 + z1 * 2) < 0.07) continue; folha(o, [x0 + (x1 - x0) * a - px + j, 0.08, z0 + (z1 - z0) * a - pz - j, x0 + (x1 - x0) * a + px - k2, 0.08, z0 + (z1 - z0) * a + pz + k2, x0 + (x1 - x0) * b + px + j, 0.08, z0 + (z1 - z0) * b + pz - j, x0 + (x1 - x0) * b - px + k2, 0.08, z0 + (z1 - z0) * b - pz + k2], i % 4 === 2 ? 0xb3b09c : 0xc9c6b4, 0, 1, 0); } }
    faixa(-1.7, -2.8, -1.7, 2.8, 8); faixa(1.7, -2.8, 1.7, 2.8, 8); faixa(-1.38, 0, 1.38, 0, 4); for (k = 0; k < 20; k++) { var a = k * PI / 10, b = a + PI / 10 - 0.03; if (k % 7 === 5) continue; folha(o, [Math.cos(a) * 4.6, 0.06, Math.sin(a) * 4.6, Math.cos(b) * 4.6, 0.06, Math.sin(b) * 4.6, Math.cos(b) * 5.05, 0.06, Math.sin(b) * 5.05, Math.cos(a) * 5.05, 0.06, Math.sin(a) * 5.05], 0xbfbca8, 0, 1, 0); }
  }, { tom: 0.16, escala: 0.8 });
  reg('biruta', 1, function (o) { // o mastro do pouso, com a biruta murcha
    cil(o, 0, -0.3, 0, 0.05, 0.035, 5.3, 6, 0xb7b2a3, 'y', 2); cl(o, -0.25, -0.2, -0.25, 0.25, 0.1, 0.25, COR.concreto, 63 - 8); galho(o, [[0, 4.85, 0, 0.012], [0.22, 4.85, 0, 0.012]], 4, ACO); var L = [[0.2, 4.95, 0, 0.17], [0.42, 4.72, 0.02, 0.155], [0.52, 4.35, 0.03, 0.13], [0.55, 3.95, 0.02, 0.1], [0.54, 3.6, 0.05, 0.075]], i; for (i = 0; i < 4; i++) galho(o, [L[i], L[i + 1]], 8, i % 2 ? 0xc9c1a8 : 0xb5502f); for (i = 0; i < 3; i++) { var a = i * 2.1; galho(o, [[0, 3.4, 0, 0.006], [Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5, 0.006]], 3, ACO); }
  }, FERRO, function () { return [['o', 0, 0, 0.16, -1, 5, 'metal']]; }); Malhas.aprumo.biruta = 1;
  reg('bebedouros-empilhados', 1, function (o) { // arrancados da parede e jogados num canto, os canos para fora
    var C = [0x9aa3a4, 0xb0b4aa, 0x8c979a]; o.variacao = 0.05;
    [[-0.5, 0, 0, 0.12, 0], [0.28, 0, 0.06, -0.2, 0], [-0.12, 0.95, 0.03, 0.08, 1.52], [-0.25, 0, 0.62, 0.3, 1.57]].forEach(function (q, i) {
      var L = q[4] ? 0.45 : 0, y = q[4] ? 0.45 : 0.95; K.transformar(o, q[0], q[1] + (q[4] ? 0.17 : 0), q[2], 0, q[3], q[4]); K.perfil(o, [-0.14, -0.17, 0.14, -0.17, 0.17, -0.14, 0.17, 0.17, -0.17, 0.17, -0.17, -0.14], -L, y, 'y', C[i % 3], null, null, q[4] ? 3 : 2);
      cil(o, 0, y, 0.02, 0.12, 0.12, 0.004, 7, 0x59625f, 'y', 2); galho(o, [[-0.08, y, -0.08, 0.013], [-0.08, y + 0.12, -0.08, 0.013], [0, y + 0.1, 0.03, 0.011]], 3, INOX); cl(o, -0.11, y - 0.4, 0.17, 0.11, y - 0.18, 0.174, 0x5d6b70, 16); cl(o, -0.08, y - 0.62, 0.17, 0.08, y - 0.5, 0.173, 0x3f6f9a, 16); galho(o, [[0, y - 0.7, -0.16, 0.014], [0.06, y - 0.85, -0.3, 0.014]], 3, 0x7a5a48);
    }); K.semTransformar(o);
  }, { tom: 0.08, escala: 0.4, ferrugem: 0.18, oc: 0.25, forca: 0.6, chao: true }, function () { return []; }); Construcoes.movel('bebedouros-empilhados', null, false);
  reg('gaveta-aberta', 1, function (o) { cl(o, -0.19, 0, 0, 0.19, 0.012, 0.36, 0x59625f, 4 + 8); for (var s = -1; s <= 1; s += 2) cl(o, s * 0.19 - 0.006, 0, 0, s * 0.19 + 0.006, 0.17, 0.36, 0x6f7b7d); cl(o, -0.21, -0.01, 0.35, 0.21, 0.24, 0.375, 0x7d8a8e); cl(o, -0.05, 0.1, 0.375, 0.05, 0.13, 0.395, PRETO); for (s = 0; s < 7; s++) cl(o, -0.17, 0.012, 0.03 + s * 0.042, 0.17, 0.17 + acaso(s) * 0.035, 0.07 + s * 0.042, [0xc2ae7e, 0xb8a272, 0xcbbb90][s % 3], s === 6 ? 4 + 16 : 4); cl(o, -0.15, 0.206, 0.05, 0.16, 0.212, 0.29, 0xc9b98a); }, null);
  reg('agua-de-banheira', 1, function (o) { // cheia até a borda, parada, e o que transbordou no piso
    var i, L; folha(o, [-0.33, 0.588, -0.78, 0.33, 0.588, -0.78, 0.33, 0.588, 0.78, -0.33, 0.588, 0.78], 0x4d6a66, 0, 1, 0); [[-0.1, 0.18, 0.09], [0.12, -0.3, 0.06], [0.02, 0.5, 0.05]].forEach(function (q) { folha(o, [q[0] - q[2], 0.592, q[1] - 0.012, q[0] + q[2], 0.592, q[1], q[0], 0.592, q[1] + 0.02], 0xa9c4c2, 0, 1, 0); });
    L = []; for (i = 0; i < 11; i++) { var b = i * 2 * PI / 11, r = 0.8 + acaso(i + 2) * 0.35; L.push(Math.cos(b) * r * 0.8, 0.008, Math.sin(b) * r); } folha(o, L, 0x586a68, 0, 1, 0);
  }, null);
  reg('banco-de-onibus', 1, function (o) { // poltrona dupla arrancada do ônibus, na calçada
    var s, A = 0x3f5f74, B = 0x55707f; o.variacao = 0.04; for (s = -1; s <= 1; s += 2) { K.transformar(o, s * 0.235, 0.36, 0, -0.06, 0, 0); chanfrada(o, -0.22, 0, -0.22, 0.22, 0.13, 0.25, 0.035, A, B); K.transformar(o, s * 0.235, 0.42, -0.2, -0.2, 0, 0); chanfrada(o, -0.215, 0, -0.07, 0.215, 0.72, 0.05, 0.035, A); chanfrada(o, -0.14, 0.56, 0.02, 0.14, 0.7, 0.075, 0.02, 0xb9b3a0); } K.semTransformar(o); galho(o, [[-0.44, 0, 0.22, 0.017], [-0.44, 0.35, 0.18, 0.017], [-0.44, 0.35, -0.2, 0.017], [-0.44, 0, -0.3, 0.017]], 5, ACO); galho(o, [[0.44, 0, 0.22, 0.017], [0.44, 0.35, 0.18, 0.017], [0.44, 0.35, -0.2, 0.017], [0.44, 0, -0.3, 0.017]], 5, ACO); barra(o, -0.45, 0.33, 0.15, 0.45, 0.33, 0.15, 0.03, 0.03, ACO); galho(o, [[-0.42, 1.12, -0.36, 0.014], [0, 1.16, -0.37, 0.014], [0.42, 1.12, -0.36, 0.014]], 5, INOX); folha(o, [0.12, 0.494, -0.05, 0.3, 0.494, -0.02, 0.27, 0.488, 0.12, 0.1, 0.488, 0.08], 0xa08a5c, 0, 1, 0.05);
  }, CHAO, function () { return [['c', 0, 0, 0.46, 0.28, -1, 0.5, 'metal'], ['c', 0, -0.28, 0.46, 0.08, -1, 1.1, 'metal']]; });

  reg('tabuas-na-porta', 1, function (o) { // porta pregada por fora: três tábuas atravessadas
    [[0.55, 0.1], [1.15, -0.16], [1.72, 0.07]].forEach(function (q, i) { K.transformar(o, 0, q[0], -0.03 - (i === 1 ? 0.026 : 0), 0, 0, q[1]); cl(o, -0.72, -0.075, -0.014, 0.72, 0.075, 0.014, i % 2 ? M3 : M1); for (var s = -1; s <= 1; s += 2) for (var k = -1; k <= 1; k += 2) cil(o, s * 0.62, k * 0.035, -0.019, 0.008, 0.008, 0.006, 5, 0x5a5650, 'z', 1); }); K.semTransformar(o);
  }, { tom: 0.12, escala: 0.4, forca: 0.6 });

  // Ponte Velha: o posto militar da cabeceira oeste e o parapeito de concreto do aterro
  function saco(o, x, y, z, giro, k) { K.transformar(o, x, y, z, 0, giro, (acaso(k * 7) - 0.5) * 0.12); K.torno(o, 'x', 5, [[-0.27, 0, 0, 0.045, 0.09, 0x8f8464, 2], [-0.2, 0, 0, 0.088, 0.155, k % 3 ? 0x9c9070 : 0x8a7f60, 2], [0.2, 0, 0, 0.088, 0.155, k % 3 ? 0x9c9070 : 0x8a7f60, 2], [0.27, 0, 0, 0.045, 0.09, 0x8f8464, 2]], { suave: 0.7 }); K.semTransformar(o); }
  reg('sacos-areia', 2, function (o, v) { // 0 em meia-lua, 1 reto e mais baixo, já meio desmontado
    var f, i, k = 0; o.variacao = 0.05; for (f = 0; f < (v ? 3 : 4); f++) for (i = 0; i < 7 - (v ? f : 0); i++) { k++; if (f === 3 && (i === 0 || i === 6 || i === 3 || i === 2)) continue; var u = i - 3 + (f % 2 ? 0.45 : 0) + (v ? f * 0.5 : 0), a = u * 0.31; if (v) saco(o, u * 0.52, 0.08 + f * 0.155, (acaso(k) - 0.5) * 0.06, (acaso(k + 5) - 0.5) * 0.2, k); else saco(o, Math.sin(a) * 1.65, 0.08 + f * 0.155, -1.65 + Math.cos(a) * 1.65, a, k); } if (v) saco(o, 1.7, 0.08, 0.6, 1.1, 90);
  }, { tom: 0.12, escala: 0.35, umido: 0.25, corUmida: COR.sujeira, forcaUmida: 0.5, oc: 0.35, forca: 0.7, chao: true }, function (v) { return v ? [['c', 0, 0, 1.75, 0.18, -1, 0.5, 'pedra']] : [['c', 0, -0.05, 0.75, 0.2, -1, 0.62, 'pedra'], ['c', -1.12, -0.46, 0.55, 0.2, -1, 0.62, 'pedra', { r: -0.72 }], ['c', 1.12, -0.46, 0.55, 0.2, -1, 0.62, 'pedra', { r: 0.72 }]]; });
  reg('guarita-militar', 1, function (o) { // madeira pintada, telhado de zinco, janela de vigia nos três lados; a porta é em −Z… do lado da estrada (+X)
    var V = 0x6a7350, D = 0x55603f, s, i, H = 2.25; o.variacao = 0.06;
    cl(o, -1.0, -0.6, -1.0, 1.0, 0.12, 1.0, COR.concreto, 63 - 8); for (i = 0; i < 4; i++) cl(o, (i & 1 ? 0.88 : -0.98), 0.12, (i & 2 ? 0.88 : -0.98), (i & 1 ? 0.98 : -0.88), H, (i & 2 ? 0.98 : -0.88), D, 63 - 8);
    function pano(k, porta) { K.transformar(o, 0, 0, 0, 0, k * PI / 2, 0); if (porta) { cl(o, -0.88, 0.12, 0.9, -0.42, H, 0.96, V); cl(o, 0.42, 0.12, 0.9, 0.88, H, 0.96, V); cl(o, -0.42, 2.05, 0.9, 0.42, H, 0.96, V); } else { for (i = 0; i < 6; i++) cl(o, -0.88 + i * 0.2934, 0.12, 0.9, -0.594 + i * 0.2934, 1.12, 0.95 + (i % 2) * 0.008, i % 2 ? V : 0x626b4a, 16 + 32); cl(o, -0.9, 1.1, 0.84, 0.9, 1.17, 1.04, D); cl(o, -0.88, 1.9, 0.9, 0.88, H, 0.96, V, 16 + 32 + 8); cl(o, -0.03, 1.17, 0.91, 0.03, 1.9, 0.95, D, 63 - 12); } }
    pano(0); pano(2); pano(3); pano(1, true); K.semTransformar(o);
    for (i = 0; i < 8; i++) { var x = -1.35 + i * 0.3375; dupla(o, [x, 2.55, -1.35, x + 0.169, 2.585, -1.35, x + 0.169, 2.325, 1.35, x, 2.29, 1.35], 0x8b8f88, 0, 1, 0.1); dupla(o, [x + 0.169, 2.585, -1.35, x + 0.3375, 2.55, -1.35, x + 0.3375, 2.29, 1.35, x + 0.169, 2.325, 1.35], 0x7c807a, 0, 1, 0.1); } for (s = -1; s <= 1; s += 2) { barra(o, -1.0, s < 0 ? 2.5 : 2.27, s * 0.93, 1.0, s < 0 ? 2.5 : 2.27, s * 0.93, 0.08, 0.08, M2); }
    cl(o, -0.85, 0.95, -0.85, 0.3, 1.0, -0.4, M1); cl(o, -0.7, 1.0, -0.75, -0.42, 1.16, -0.52, 0x4d5552); galho(o, [[-0.45, 1.15, -0.7, 0.008], [-0.42, 1.75, -0.72, 0.004]], 4, INOX); cl(o, -0.2, 1.0, -0.78, 0.12, 1.015, -0.55, 0xd3cdb8, 4 + 16); cil(o, -0.1, 0.12, 0.1, 0.17, 0.15, 0.5, 8, M2, 'y', 2); for (i = 0; i < 4; i++) cl(o, 0.55 + 0, 1.3 + i * 0.12, 0.965, 0.85, 1.35 + i * 0.12, 0.97, 0xc7c4ad, 16);
  }, { tom: 0.1, escala: 0.6, ferrugem: 0.14, oc: 0.35, forca: 0.7, chao: true }, function () { return [['c', 0, 0, 1.0, 1.0, -1, 0.12, 'piso'], ['c', 0, 0.93, 0.98, 0.06, 0, 1.17, 'madeira'], ['c', 0, -0.93, 0.98, 0.06, 0, 1.17, 'madeira'], ['c', -0.93, 0, 0.06, 0.98, 0, 1.17, 'madeira'], ['c', 0.93, 0.68, 0.06, 0.27, 0, 2.3, 'madeira'], ['c', 0.93, -0.68, 0.06, 0.27, 0, 2.3, 'madeira'], ['o', -0.93, 0.93, 0.08, 0, 2.3, 'madeira'], ['o', -0.93, -0.93, 0.08, 0, 2.3, 'madeira'], ['c', -0.28, -0.62, 0.56, 0.23, 0, 1.0, 'madeira']]; }); Malhas.aprumo['guarita-militar'] = 1;
  reg('batente-portao', 1, function (o) { // os dois mourões de aço do portão, as muretas até a cerca, o holofote e a tábua dos avisos
    var s, i, F1 = FOLHA + 0.06; for (s = -1; s <= 1; s += 2) { cl(o, s * F1 + (s > 0 ? 0 : -0.18), -0.8, -0.09, s * F1 + (s > 0 ? 0.18 : 0), 2.9, 0.09, 0x59634a); cl(o, s * F1 + (s > 0 ? -0.03 : -0.21), 2.9, -0.12, s * F1 + (s > 0 ? 0.21 : 0.03), 2.96, 0.12, 0x474d3a);
      K.perfil(o, [-0.3, -0.7, 0.3, -0.7, 0.3, 0.12, 0.12, 0.35, 0.09, 0.95, -0.09, 0.95, -0.12, 0.35, -0.3, 0.12], s > 0 ? F1 + 0.2 : -F1 - 2.2, s > 0 ? F1 + 2.2 : -F1 - 0.2, 'x', 0xa09c8f, null, null, 3); for (i = 0; i < 5; i++) { var x = s * (F1 + 0.35 + i * 0.4); folha(o, [x, 0.42, -0.118, x + 0.2, 0.42, -0.118, x + 0.32, 0.9, -0.096, x + 0.12, 0.9, -0.096], i % 2 ? 0x2b2d2c : 0xb39a3a, 0, 0, -1); } }
    galho(o, [[F1 + 0.09, 2.96, 0, 0.03], [F1 + 0.09, 3.7, 0, 0.03], [F1 + 0.09, 3.85, -0.3, 0.025]], 5, ACO); cl(o, F1 - 0.12, 3.72, -0.55, F1 + 0.3, 3.95, -0.3, 0x474d3a); folha(o, [F1 - 0.09, 3.7, -0.52, F1 + 0.27, 3.7, -0.52, F1 + 0.27, 3.9, -0.56, F1 - 0.09, 3.9, -0.56], 0xb9b8a0, 0, -0.3, -1);
    for (i = -1; i <= 1; i += 2) cl(o, F1 + 1.2 + i * 0.62 - 0.04, 0, -0.42, F1 + 1.2 + i * 0.62 + 0.04, 2.0, -0.36, M2); for (i = 0; i < 4; i++) cl(o, F1 + 0.5, 1.05 + i * 0.235, -0.45, F1 + 1.9, 1.275 + i * 0.235, -0.42, i % 2 ? M1 : M3); cl(o, F1 + 0.65, 1.62, -0.454, F1 + 0.95, 1.9, -0.45, 0xb8c2b4, 32); cl(o, F1 + 1.5, 1.2, -0.454, F1 + 1.76, 1.36, -0.45, 0xcbbb90, 32);
  }, { tom: 0.1, escala: 0.6, ferrugem: 0.16, oc: 0.3, forca: 0.6, chao: true }, function () { var F1 = FOLHA + 0.15; return [['c', -F1, 0, 0.14, 0.14, -1, 3, 'metal'], ['c', F1, 0, 0.14, 0.14, -1, 3, 'metal'], ['c', -F1 - 1.1, 0, 1.05, 0.24, -1, 2.4, 'concreto'], ['c', F1 + 1.1, 0, 1.05, 0.24, -1, 2.4, 'concreto'], ['c', F1 + 1.1, -0.42, 0.74, 0.06, -1, 2, 'madeira']]; }); Malhas.aprumo['batente-portao'] = 1;
  reg('concertina', 1, function (o) { serpentina(o, -1.35, 2.62, 0, 1.35, 2.62, 0, 0.2, 6); }, null);
  reg('parapeito', 2, function (o, v) { // guarda-corpo de 1930: pilar, balaústres e corrimão; o segundo já perdeu um pedaço
    var C = 0xaaa594, D = 0x98937f, i; o.variacao = 0.06; cl(o, -0.2, -1.4, -2.0, 0.2, 0.16, 2.0, D, 63 - 8); cl(o, -0.19, 0.16, -2.0, 0.19, 1.12, -1.62, C, 63 - 8); K.perfil(o, [-0.24, 1.12, 0.24, 1.12, 0.24, 1.2, 0, 1.3, -0.24, 1.2], -2.05, -1.57, 'z', D); cl(o, -0.14, 0.78, -1.62, 0.14, 0.94, v ? -0.3 : 2.0, C); for (i = 0; i < 7; i++) if (!v || i < 3) cl(o, -0.075, 0.16, -1.4 + i * 0.48, 0.075, 0.78, -1.22 + i * 0.48, C, 1 + 2 + 16 + 32); if (v) { K.transformar(o, 0.55, 0.12, 0.7, 0.05, 0.6, 1.5); cl(o, -0.14, -0.08, -0.8, 0.14, 0.08, 0.75, C); K.semTransformar(o); for (i = 0; i < 3; i++) { barra(o, 0, 0.1, 0.1 + i * 0.6, 0.03, 0.42, 0.14 + i * 0.6, 0.02, 0.02, COR.ferrugem); K.bolha(o, 0.35 + i * 0.12, 0.05, 1.2 - i * 0.5, 0.12, 0.08, 0.1, 6, D, 0.25, i); } }
  }, { tom: 0.13, escala: 0.6, umido: 0.4, corUmida: 0x5d6148, forcaUmida: 0.6, oc: 0.35, forca: 0.7, chao: true }, function (v) { return [['c', 0, 0, 0.2, 2.02, -1, v ? 0.5 : 0.95, 'concreto', { f: true }]]; });

  // O caminhão tombado barrava pela caixa que cobre também a carga espalhada: não se chegava à lona, onde está a circular.
  Malhas.corpos['caminhao-tombado'] = function () { return [['c', 0.43, -0.17, 1.33, 3.83, -1, 2.4, 'veiculo'], ['c', 2.6, -2.4, 0.42, 0.34, -1, 0.5, 'madeira', { r: 0.5 }], ['c', 2.3, -4.6, 0.4, 0.3, -1, 0.45, 'madeira', { r: -0.3 }]]; };

  // ── as cenas nos prédios (Construcoes.arrumar: vale só para o prédio citado) ───────────────
  function mais(L) { return function (M) { return M.concat(L); }; }
  Construcoes.arrumar('casa-do-sitio', { dentro: function (M) { return M.map(function (m) { return m[0] === 'louca' ? ['mesa-dois', m[1], m[2], 0, 0, { y: 0.775, g: 0 }] : m; }); }, fora: [['botas', 3.6, -0.02, -0.42, 2]] });
  Construcoes.arrumar('mercadinho-da-vila', { presas: { 1: 1 }, fora: [['tabuas-na-porta', 7, 0, -0.13, 0]] });
  Construcoes.arrumar('igreja-da-vila', { presas: { 0: 1 }, dentro: function (M) { return M.map(function (m) { return m[0] === 'louca' ? ['copos-em-fila', m[1], m[2], 1, 0, { v: 1, y: 0.775, g: 0 }] : m; }).concat([['bancos-empilhados', 13, 9.86, 0, 0, { g: 0 }], ['quadro-avisos', 5, 0.105, 0, 0, { y: 1.62, g: 0 }], ['copos-em-fila', 3.6, 7.0, 1, 0, { y: 0.462, g: 0 }]]); } });
  Construcoes.arrumar('posto-policial', { dentro: function (M) { return M.map(function (m) { return m[0] === 'grade' && m[5] && m[5].l ? ['grade', 2.13, 5.4, 0, 0, { g: 0, l: 0.485 }] : m; }); } }); // a cela ficou fechada
  Construcoes.arrumar('hospital-santa-aurora', { dentro: function (M) { // saem miudezas repetidas (nenhuma se vasculha) para as da história caberem no teto do interior
    return M.filter(function (m) { var k = m[0] + m[1]; return m[4] || k !== 'galao23.4' && k !== 'maca18' && k !== 'lavatorio21' && k !== 'papeis11' && k !== 'papeis12.4' && k !== 'papeis3.8' && k !== 'soro18.4'; }).concat([['gaveta-aberta', 10.8, 5.97, 0, 0, { y: 1.02, g: 0 }], ['bebedouros-empilhados', 21.1, 5.5, 2, 0, { v: 0, g: 0.08 }]]); } });
  Construcoes.arrumar('edificio-aurora', { dentro: function (M) { var B = M.filter(function (m) { return m[0] === 'banheira' && m[4] === 2; })[0]; return B ? M.concat([['agua-de-banheira', B[1], B[2], B[3], 2, { y: 0.01, g: 0 }]]) : M; } });

  // Água do chafariz: o espelho da bacia, as três cortinas e os bicos. Junta 1 desce o nível; junta 2 recolhe os jatos.
  forma('chafariz-agua', 90, function (o, J, A) {
    var i, n = 16, cor = 0x46605c, claro = 0xa9c0bf; o.variacao = 0.05;
    function espelho(y, r) { for (var k = 0; k < n; k += 2) { var a = k * 2 * PI / n, b = a + 2 * PI / n, c = b + 2 * PI / n; folha(o, [0, y, 0, Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r, Math.cos(c) * r, y, Math.sin(c) * r], cor, 0, 1, 0); } }
    function cortina(r0, y0, r1, y1, m) { for (var k = 0; k < m; k++) { var a = (k + 0.12) * 2 * PI / m, b = (k + 0.88) * 2 * PI / m, L = [[r0, y0], [r0 + (r1 - r0) * 0.55, y0 + (y1 - y0) * 0.2], [r0 + (r1 - r0) * 0.88, y0 + (y1 - y0) * 0.58], [r1, y1]]; for (var j = 0; j < 3; j++) { var p = L[j], q = L[j + 1], m0 = (a + b) / 2; dupla(o, [Math.cos(a) * p[0], p[1], Math.sin(a) * p[0], Math.cos(b) * p[0], p[1], Math.sin(b) * p[0], Math.cos(b) * q[0], q[1], Math.sin(b) * q[0], Math.cos(a) * q[0], q[1], Math.sin(a) * q[0]], claro, Math.cos(m0), 0.4, Math.sin(m0)); } } }
    J(1, function () { A(3, function () { espelho(0.5, 2.07); }); });
    J(2, function () { A(3, function () { espelho(1.485, 1.02); espelho(2.23, 0.52); }); A(4, function () { cortina(0.58, 2.24, 0.78, 1.49, 7); cortina(1.14, 1.51, 1.42, 0.5, 10); for (i = 0; i < 6; i++) { var a = i * PI / 3 + 0.4, L = [], j; for (j = 0; j <= 5; j++) { var t = j / 5; L.push([Math.cos(a) * (0.05 + t * 0.4), 2.72 + 1.5 * t - 2.0 * t * t, Math.sin(a) * (0.05 + t * 0.4), 0.022 + t * 0.01]); } galho(o, L, 4, claro); } }); });
  }, function (v, k, M) { if (k === 1) M.makeTranslation(0, (v - 1) * 0.6, 0); else { var e = v < 0.02 ? 0 : v > 0.7 ? 1 : v / 0.7; M.makeScale(e, e, e); } });
  forma('luz-alarme', 60, function (o, J, A) { // as setas do sedã: apagadas até o alarme tocar
    A(1, function () { for (var i = 0; i < 4; i++) { var s = i & 1 ? 1 : -1, z = i & 2 ? 1 : -1; cl(o, s * 0.68 - 0.06, 0.42, z * 2.13 - 0.02, s * 0.68 + 0.06, 0.54, z * 2.13 + 0.03 * z, 0xb06a24, 63); } });
    A(2, function () { cl(o, -0.02, 1.0, 0.78, 0.02, 1.03, 0.82, 0x8a2a20, 63); });
  });
  forma('colcha', 14, function (o) { // manta de quadrados de crochê, esticada na cama (os pés para +Z)
    var C = [0x87625a, 0xa69a7c, 0x737f84, 0x7f8571, 0x9a8475], i, k; o.variacao = 0.06;
    for (i = 0; i < 5; i++) for (k = 0; k < 6; k++) { var x = -0.51 + i * 0.204, z = -0.12 + k * 0.19, c = C[(i * 2 + k * 3) % 5]; folha(o, [x, 0.578, z, x + 0.204, 0.578, z, x + 0.204, 0.578, z + 0.19, x, 0.578, z + 0.19], c, 0, 1, 0); folha(o, [x + 0.06, 0.581, z + 0.055, x + 0.144, 0.581, z + 0.055, x + 0.144, 0.581, z + 0.135, x + 0.06, 0.581, z + 0.135], 0xb5ad98, 0, 1, 0); }
    for (k = 0; k < 6; k++) for (i = -1; i <= 1; i += 2) dupla(o, [i * 0.512, 0.578, -0.12 + k * 0.19, i * 0.512, 0.578, 0.07 + k * 0.19, i * 0.53, 0.3 + (k % 2) * 0.02, 0.07 + k * 0.19, i * 0.53, 0.3 + (k % 2) * 0.02, -0.12 + k * 0.19], C[(k * 3 + i + 1) % 5], i, 0, 0); for (i = 0; i < 5; i++) dupla(o, [-0.51 + i * 0.204, 0.578, 1.02, -0.306 + i * 0.204, 0.578, 1.02, -0.306 + i * 0.204, 0.32, 1.04, -0.51 + i * 0.204, 0.32, 1.04], C[(i * 2 + 1) % 5], 0, 0, 1);
  });

  // ── o portão do Túnel do Mirante ───────────────────────────────────────────────────────────
  // Duas folhas de 4 m que fecham em x = 0 e abrem para dentro da galeria (+Z); quem corta está em −Z. Estado: 0 a 0,9 o
  // maçarico contorna a chapa da tranca, soldada por cima da emenda; de 0,9 a 1 ela cai e as folhas abrem.
  var MEIO_T = 4, CORTE = { x: 0.75, y0: 0.55, y1: 1.95, fim: 0.9 }, COMP_T = 2 * (CORTE.y1 - CORTE.y0) + 2 * CORTE.x;
  /** Onde o corte está quando andou `s` (0 a 1): sobe à esquerda de quem corta, atravessa e desce. */
  function noCorte(s, q) { var d = limitar(s, 0, 1) * COMP_T, h = CORTE.y1 - CORTE.y0; if (d < h) { q.x = CORTE.x; q.y = CORTE.y0 + d; } else if (d < h + 2 * CORTE.x) { q.x = CORTE.x - (d - h); q.y = CORTE.y1; } else { q.x = -CORTE.x; q.y = CORTE.y1 - (d - h - 2 * CORTE.x); } return q; }
  function quantoCorte(x, y) { var h = CORTE.y1 - CORTE.y0, e = CORTE.x - 0.03; return (x > e ? y - CORTE.y0 : x < -e ? h + 2 * CORTE.x + CORTE.y1 - y : h + CORTE.x - x) / COMP_T; }
  forma('portao-tunel', 140, function (o, J, A) {
    var AC = 0x6c7370, AE = 0x4c5350, N = [0, 0, -1], P = function (u, v, h) { return [-u, v, -0.012 - h]; };
    function rebite(x, y, z) { var r = 0.022; folha(o, [x - r, y, z, x, y - r, z, x, y, z - 0.016], AC, -1, -1, -1); folha(o, [x, y - r, z, x + r, y, z, x, y, z - 0.016], AE, 1, -1, -1); folha(o, [x + r, y, z, x, y + r, z, x, y, z - 0.016], 0x87908b, 1, 1, -1); folha(o, [x, y + r, z, x - r, y, z, x, y, z - 0.016], 0x87908b, -1, 1, -1); }
    function lado(s) {
      var i, k, x0 = 0.015, x1 = MEIO_T - 0.03, T = 3.93, n = 4, w = (x1 - x0) / n;
      function f(a, b) { return s > 0 ? [a, b] : [-b, -a]; }
      function cx(a, y0, z0, b, y1, z1, cor, m) { var q = f(a, b); cl(o, q[0], y0, z0, q[1], y1, z1, cor, m); }
      for (i = 0; i < n; i++) cx(x0 + w * i, 0.05, 0, x0 + w * (i + 1), T, 0.05, i % 2 ? 0x656c69 : 0x6f7673, 16 + 32 + (i === 0 || i === n - 1 ? 3 : 0) + 4 + 8);
      [0.05, 1.2, 2.42, T - 0.16].forEach(function (y, q) { cx(x0, y, -0.085, x1, y + 0.15, 0, AE, 63 - 16); for (i = 0; i < 9; i++) rebite(s * (x0 + 0.2 + i * (x1 - x0 - 0.4) / 8), y + 0.075, -0.085); if (q) cx(x0, y, 0.05, x1, y + 0.1, 0.12, AE, 63 - 32); });
      cx(x1 - 0.16, 0.2, -0.07, x1, T - 0.16, 0, AE, 63 - 16 - 12); cx(x0, 0.2, -0.06, x0 + 0.1, T - 0.16, 0, AE, 63 - 16 - 12);
      for (i = 0; i < 8; i++) rebite(s * (x1 - 0.08), 0.42 + i * 0.44, -0.07);
      // faixa de perigo, entre a travessa de baixo e a do meio
      for (i = 0; i < 9; i++) { var a = 1.0 + i * 0.32, q2 = [a, 0.32, a + 0.16, 0.32, a + 0.38, 0.72, a + 0.22, 0.72]; if (a + 0.38 > x1 - 0.18) break; folha(o, [s * q2[0], q2[1], -0.004, s * q2[2], q2[3], -0.004, s * q2[4], q2[5], -0.004, s * q2[6], q2[7], -0.004], 0xb9952f, 0, 0, -1); }
      for (k = 0; k < 3; k++) { cil(o, s * MEIO_T - 0.0, 0.5 + k * 1.35, -0.02, 0.075, 0.075, 0.26, 7, 0x3a403d, 'y', 3); cx(x1 - 0.85, 0.57 + k * 1.35, -0.1, x1, 0.69 + k * 1.35, -0.07, 0x3a403d, 63 - 16); }
      if (s > 0) { palavra(o, P, 'FECHADO', -2.05, 3.13, 0.62, 0.1, 0xc9c3ae, 0.004, N, 0); palavra(o, P, 'TEM GENTE AQUI', -2.2, 1.84, 0.21, 0.03, 0xb9b8ae, 0.005, N, 0.22); }
      else { palavra(o, P, 'POR ORDEM DA', 2.0, 3.34, 0.29, 0.05, 0xc9c3ae, 0.004, N, 0); palavra(o, P, 'DEFESA CIVIL', 2.0, 2.92, 0.29, 0.05, 0xc9c3ae, 0.004, N, 0); palavra(o, P, 'CADE A AGUA', 2.12, 1.86, 0.27, 0.042, 0x8c2f24, 0.005, N, 0.2); for (i = 0; i < 11; i++) traco(o, P, 1.05 + i * 0.09 + Math.floor(i / 5) * 0.08, 2.18, 1.07 + i * 0.09 + Math.floor(i / 5) * 0.08, 2.34, 0.018, 0xb9b8ae, 0.005, 0, 0, -1); }
      // o rasgo do maçarico: só aparece até onde o corte chegou
      A(7, function () { var g = 0.02, z = -0.108, c = [[CORTE.x, CORTE.y0, CORTE.x, CORTE.y1], [CORTE.x, CORTE.y1, 0, CORTE.y1]]; c.forEach(function (q) { folha(o, q[0] === q[2] ? [s * (q[0] - g), q[1], z, s * (q[0] + g), q[1], z, s * (q[0] + g), q[3], z, s * (q[0] - g), q[3], z] : [s * q[0], q[1] - g, z, 0, q[1] - g, z, 0, q[1] + g, z, s * q[0], q[1] + g, z], 0xffffff, 0, 0, -1); }); });
    }
    J(1, function () { lado(1); }); J(2, function () { lado(-1); });
    J(3, function () { // a chapa soldada na emenda, com a tranca
      var x = CORTE.x, i, z = -0.105; cl(o, -x, CORTE.y0, z, x, CORTE.y1, -0.086, 0x7b6a58, 63); for (i = 0; i < 2; i++) { cl(o, -x + 0.06, 0.8 + i * 0.72, z - 0.07, x - 0.06, 0.93 + i * 0.72, z, 0x3f4543, 63 - 16); for (var k = -1; k <= 1; k += 2) cl(o, k * 0.42 - 0.06, 0.76 + i * 0.72, z - 0.1, k * 0.42 + 0.06, 0.97 + i * 0.72, z, AE, 63 - 16); }
      cl(o, -0.13, 1.1, z - 0.09, 0.13, 1.4, z, LATAO, 63 - 16); argola(o, 0, 1.44, z - 0.05, 0.09, 0.02, INOX, 8); for (i = 0; i < 12; i++) { var h = i < 6; rebite(h ? -x + 0.12 + i * 0.252 : (i & 1 ? 1 : -1) * (x - 0.05), h ? (i & 1 ? CORTE.y1 - 0.05 : CORTE.y0 + 0.05) : 0.75 + (i - 6) * 0.17, z); }
    });
  }, function (v, k, M) {
    var t = limitar((v - CORTE.fim) / (1 - CORTE.fim), 0, 1), q, a;
    if (k < 3) { q = limitar((t - 0.25) / 0.72, 0, 1); a = q * q * (3 - 2 * q) * 1.53; giraEm(M, k === 1 ? MEIO_T : -MEIO_T, 0, 0, 1, k === 1 ? a : -a); } else { q = limitar(t / 0.3, 0, 1); q *= q; giraEm(M, 0, CORTE.y0, -0.1, 0, -q * PI / 2); M.elements[13] -= (CORTE.y0 - 0.06) * q; M.elements[14] -= 0.12 * q; }
  }, { tom: 0.12, escala: 0.7, ferrugem: 0.3, corFerrugem: COR.ferrugem, oc: 0.15, forca: 0.5, chao: true });

  // ── o que ficou diante do túnel, e a barreira do lado de lá ────────────────────────────────
  // Uma camada de rocha: anel de sete cantos tortos entre dois níveis, com a mesa de cima.
  function camada(o, x, z, y0, y1, a, b, giro, k, cor, mesa) {
    var abre = y0 < -5 ? 1.15 : 1, n = 7, P = [], Q = [], M = [], i, m; for (i = 0; i < n; i++) { var g = giro + (i + (acaso(k * 7 + i) - 0.5) * 0.5) * 2 * PI / n, r = 0.8 + acaso(k * 13 + i) * 0.38, t = 0.84 + acaso(k * 3 + i) * 0.14, c = Math.cos(g), d = Math.sin(g); P.push([x + c * a * r * abre, y0, z + d * b * r * abre + (abre - 1) * 4]); Q.push([x + c * a * r * t, y1 + (acaso(k * 5 + i) - 0.5) * 0.45, z + d * b * r * t]); }
    for (i = 0; i < n; i++) { m = (i + 1) % n; var A = P[i], B = P[m], C = Q[m], D = Q[i], nx = (A[0] + B[0]) / 2 - x, nz = (A[2] + B[2]) / 2 - z; if (acaso(k + i * 2) > 0.5) { folha(o, [A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]], cor, nx, 0.1, nz); folha(o, [A[0], A[1], A[2], C[0], C[1], C[2], D[0], D[1], D[2]], cor, nx, 0.1, nz); } else { folha(o, [A[0], A[1], A[2], B[0], B[1], B[2], D[0], D[1], D[2]], cor, nx, 0.1, nz); folha(o, [B[0], B[1], B[2], C[0], C[1], C[2], D[0], D[1], D[2]], cor, nx, 0.1, nz); } M.push(D[0], D[1], D[2]); }
    folha(o, M, mesa, 0, 1, 0);
  }
  var ROCHA = [0x7f7464, 0x685e51, 0x8a7d6a, 0x726858], MESA = [0x8f8862, 0x7f7f55];
  // Feito para a encosta sul do morro: a frente é +Z, cada camada recua para dentro do barranco. 0 paredão, 1 espigão, 2 blocos caídos.
  reg('rochedo', 3, function (o, v) {
    var i, k; o.variacao = 0.06;
    if (v === 2) { [[0, 0, 1.15, 0.95, 1.35], [1.9, 0.5, 0.75, 0.6, 0.95], [-1.4, 0.8, 0.6, 0.5, 0.7], [0.8, 1.6, 0.42, 0.36, 0.45], [-0.5, 1.8, 0.3, 0.26, 0.3], [2.9, 1.3, 0.3, 0.26, 0.32]].forEach(function (q, n) { camada(o, q[0], q[1], -0.8, q[4], q[2], q[3], n, n + 40, ROCHA[n & 3], ROCHA[(n + 2) & 3]); }); K.empedrar(o); return; }
    var C = v ? [[0, 0, 2.4, 2.0, 4], [1.9, 0.7, 1.4, 1.2, 2]] : [[-2.4, 0.3, 2.5, 2.0, 3], [1.0, -0.2, 2.9, 2.2, 5], [3.9, 0.5, 2.0, 1.7, 2], [-4.6, 0.8, 1.5, 1.3, 1]];
    C.forEach(function (q, n) { var y = -1.6 + n * 0.35; for (k = 0; k < q[4]; k++) { var h = 1.15 + acaso(n * 5 + k * 3 + v) * 1.0, e = 1 - k * 0.13; camada(o, q[0] + (acaso(k * 3 + n) - 0.5) * 0.7, q[1] - k * 0.55, k ? y - 0.3 : -16, y + h, q[2] * e, q[3] * e, k * 0.8 + n, k * 11 + n * 5 + v * 17, ROCHA[(k + n) & 3], k === q[4] - 1 ? MESA[n & 1] : ROCHA[(k + n + 2) & 3]); y += h; } }); K.empedrar(o);
  }, { tom: 0.24, escala: 1.3, oc: 1.0, forca: 0.75 }, function (v) { return v === 0 ? [['c', -2.4, 0.2, 1.9, 1.5, -16, 3.0, 'pedra'], ['c', 1.0, -0.6, 2.2, 1.8, -16, 5.4, 'pedra'], ['c', 3.9, 0.4, 1.6, 1.3, -16, 1.6, 'pedra'], ['c', -0.6, 1.0, 5.4, 1.9, -16, -4, 'pedra']] : v === 1 ? [['o', 0, -0.4, 1.8, -16, 5, 'pedra'], ['o', 1.9, 0.6, 1.1, -16, 1.8, 'pedra'], ['o', 0.5, 0.8, 2.3, -16, -4, 'pedra']] : [['o', 0, 0, 1.0, -1, 1.2, 'pedra'], ['o', 1.9, 0.5, 0.65, -1, 0.8, 'pedra'], ['o', -1.4, 0.8, 0.5, -1, 0.55, 'pedra']]; });
  Malhas.aprumo.rochedo = 1;

  // As portas da frente do sedã, escancaradas: vai no mesmo lugar e rumo do carro. 0 as duas, 1 só a do motorista (+X), 2 só a outra.
  reg('portas-do-sedan', 3, function (o, v) {
    var s, L = 0x5c6f78, E = 0x17181a, F = 0x3f3a33; o.variacao = 0.03;
    for (s = -1; s <= 1; s += 2) { if (v && (v === 1) !== (s > 0)) continue; var x = s * 0.88;
      dupla(o, [x, 0.33, -0.22, x, 0.33, 0.84, x, 0.62, 0.84, x, 0.62, -0.22], E, s, 0, 0); dupla(o, [x, 0.62, -0.22, x, 0.62, 0.84, s * 0.825, 0.92, 0.84, s * 0.825, 0.92, -0.22], E, s, 0.1, 0); // o vão escuro
      folha(o, [s * 0.888, 0.36, 0.02, s * 0.888, 0.36, 0.5, s * 0.886, 0.6, 0.44, s * 0.886, 0.6, 0.02], F, s, 0, 0); folha(o, [s * 0.886, 0.6, -0.02, s * 0.886, 0.6, 0.16, s * 0.836, 0.9, 0.06, s * 0.836, 0.9, -0.12], F, s, 0, 0); // a beira do banco
      K.transformar(o, s * 0.89, 0, 0.86, 0, s * 1.12, 0); // a folha gira na coluna da frente
      cl(o, -0.03, 0.3, -1.1, 0.03, 0.9, 0, L, 63); cl(o, s > 0 ? -0.05 : 0.03, 0.4, -1.0, s > 0 ? -0.03 : 0.05, 0.82, -0.1, F, 63); cl(o, s > 0 ? -0.09 : 0.05, 0.62, -0.75, s > 0 ? -0.05 : 0.09, 0.67, -0.4, E, 63);
      barra(o, 0, 0.9, -1.07, -s * 0.13, 1.36, -0.95, 0.04, 0.05, L); barra(o, 0, 0.9, -0.03, -s * 0.13, 1.36, -0.5, 0.04, 0.05, L); barra(o, -s * 0.13, 1.36, -0.95, -s * 0.13, 1.36, -0.5, 0.04, 0.05, L);
      K.semTransformar(o); }
  }, { tom: 0.08, escala: 0.5, ferrugem: 0.42, umido: 0.55, corUmida: COR.sujeira, forcaUmida: 0.6, oc: 0.3, forca: 0.6, chao: true }, function (v) { var L = []; if (v !== 2) L.push(['c', 1.37, 0.62, 0.52, 0.06, 0, 1.3, 'veiculo', { r: -0.46 }]); if (v !== 1) L.push(['c', -1.37, 0.62, 0.52, 0.06, 0, 1.3, 'veiculo', { r: 0.46 }]); return L; });

  // Garrafas e galões vazios, alinhados no meio-fio por quem esperou (2,6 m ao longo de X). 1 tem duas caídas.
  reg('garrafas-em-fila', 2, function (o, v) {
    var i, C = [0x9fb8bd, 0x7fa3ae, 0x8fae92, 0xb7bcb0, 0x6f93a6]; o.variacao = 0.05;
    for (i = 0; i < 13; i++) { var x = -1.25 + i * 0.205 + (acaso(i + v * 5) - 0.5) * 0.02, z = (acaso(i * 3 + v) - 0.5) * 0.03, g = i % 5 === 2, r = g ? 0.085 : 0.045, h = g ? 0.24 : 0.2, c = C[(i * 2 + v) % 5]; if (v && i === 9) continue;
      if (v && (i === 4 || i === 10)) { cil(o, x, 0.045, z + 0.12, 0.045, 0.045, 0.2, 6, c, 'x', 3); cil(o, x + 0.2, 0.045, z + 0.12, 0.045, 0.014, 0.07, 6, c, 'x', 0); continue; }
      cil(o, x, 0, z, r, r, h, 6, c, 'y', 0); cil(o, x, h, z, r, 0.015, g ? 0.06 : 0.075, 6, c, 'y', 0); cil(o, x, h + 0.06, z, 0.016, 0.016, 0.025, 5, i % 3 ? 0x3f6f9a : 0xb9b8a8, 'y', 2); if (!g) cil(o, x, 0.07, z, r * 1.03, r * 1.03, 0.06, 6, [0xa03c2e, 0x4b7a55, 0x3f6f9a][i % 3], 'y', 0); }
  }, { tom: 0.06, escala: 0.3, umido: 0.06, corUmida: COR.sujeira, forcaUmida: 0.5 }, function () { return []; });

  // Cancela da quarentena: a vara de 7,4 m baixada sobre a pista (X), o contrapeso e as duas bases.
  reg('cancela-quarentena', 1, function (o) {
    var i, B = 0xa9a493, R = 0x9a3a2c; o.variacao = 0.04; K.chanfrada(o, -4.75, -0.6, -0.32, -4.05, 1.0, 0.32, 0.05, 0x8d897c); cl(o, -4.5, 1.0, -0.14, -4.3, 1.28, 0.14, ACO); cl(o, -5.9, 0.98, -0.2, -5.3, 1.3, 0.2, 0x4c5350); barra(o, -5.35, 1.14, 0, -4.3, 1.14, 0, 0.12, 0.12, ACO);
    for (i = 0; i < 8; i++) barra(o, -4.3 + i * 1.05, 1.14 - i * 0.004, 0, -3.25 + i * 1.05, 1.136 - i * 0.004, 0, 0.11, 0.11, i % 2 ? R : B); for (i = 0; i < 4; i++) { barra(o, -2.9 + i * 1.9, 1.1, 0, -2.9 + i * 1.9, 0.42, 0, 0.02, 0.02, ACO); } barra(o, -2.9, 0.42, 0, 2.8, 0.42, 0, 0.03, 0.03, ACO);
    cl(o, 4.02, -0.6, -0.16, 4.3, 1.02, 0.16, 0x8d897c); cl(o, 4.0, 1.02, -0.17, 4.06, 1.24, 0.17, ACO); cl(o, 4.26, 1.02, -0.17, 4.32, 1.24, 0.17, ACO);
    K.transformar(o, 0, 0, 0.075, 0, 0, 0); cl(o, -0.62, 0.72, 0, 0.62, 1.5, 0.02, 0x2a2c2b, 63); cl(o, -0.58, 0.76, 0.02, 0.58, 1.46, 0.024, 0xb9b3a0, 16); var N = [0, 0, 1], P = function (u, w, h) { return [u, w, 0.024 + h]; }; palavra(o, P, 'PARE', 0, 1.23, 0.3, 0.055, R, 0.003, N, 0); palavra(o, P, 'ZONA FECHADA', 0, 0.9, 0.12, 0.02, 0x2b2925, 0.003, N, 0); K.semTransformar(o);
  }, { tom: 0.1, escala: 0.6, ferrugem: 0.2, umido: 0.3, corUmida: COR.sujeira, forcaUmida: 0.5, oc: 0.25, forca: 0.6 }, function () { return [['c', -4.6, 0, 0.75, 0.34, -1, 1.3, 'concreto'], ['c', 4.16, 0, 0.16, 0.17, -1, 1.2, 'concreto'], ['c', 0, 0, 4.1, 0.08, 0.35, 1.2, 'metal', { f: true }]]; });
  Malhas.aprumo['cancela-quarentena'] = 1;

  // Painel da quarentena: dois mourões e uma chapa de 3,4 m, virada para +Z.
  reg('placa-quarentena', 1, function (o) {
    var N = [0, 0, 1], P = function (u, w, h) { return [u, w, 0.05 + h]; }, i, T = 0x2b2925, R = 0x8c2f24; o.variacao = 0.03; for (i = -1; i <= 1; i += 2) { cl(o, i * 1.35 - 0.06, -0.8, -0.1, i * 1.35 + 0.06, 3.5, 0.02, M2, 63 - 8); barra(o, i * 1.35, 1.9, -0.05, i * 1.35, 0, -1.1, 0.08, 0.08, M2); }
    cl(o, -1.75, 1.35, 0.02, 1.75, 3.45, 0.05, 0xb5ae98, 63); cl(o, -1.75, 2.72, 0.05, 1.75, 3.45, 0.054, R, 16); palavra(o, P, 'QUARENTENA', 0, 3.08, 0.44, 0.07, 0xd6d0ba, 0.008, N, 0);
    palavra(o, P, 'DAQUI NINGUEM PASSA', 0, 2.42, 0.22, 0.036, T, 0.004, N, 0); palavra(o, P, 'VOLTE PARA CASA', 0, 2.05, 0.22, 0.036, T, 0.004, N, 0); palavra(o, P, 'QUE CASA', 0.35, 1.62, 0.3, 0.045, 0x7a1f18, 0.01, N, 0.25); traco(o, P, -1.45, 2.04, 1.45, 2.08, 0.04, 0x7a1f18, 0.009, 0, 0, 1);
    for (i = 0; i < 5; i++) K.bolha(o, [-1.2, -0.4, 0.62, 1.3, 1.52][i], [2.9, 1.6, 3.2, 1.75, 2.6][i], 0.062, 0.022, 0.022, 0.008, 5, 0x1c1a18, 0.2, i);
  }, { tom: 0.1, escala: 0.6, ferrugem: 0.22, corFerrugem: COR.ferrugem, umido: 0.4, corUmida: COR.sujeira, forcaUmida: 0.5, oc: 0.2, forca: 0.5 }, function () { return [['c', 0, 0, 1.8, 0.09, -1, 3.4, 'metal']]; });
  Malhas.aprumo['placa-quarentena'] = 1;

  // ── a malha ────────────────────────────────────────────────────────────────────────────────
  var MAXJ = 20, MAXV = 13500; // vértices: 4 500 triângulos é muito mais do que cabe em volta do jogador
  var S = { coisas: Object.create(null), lista: [], portas: null, malha: null, mat: null, n: 0, relogio: 0, fila: null, vez: 0, nv: 0, nj: 1, alvo: '', pulso: 0, q: 'media', pronto: false, formas: [0, 0, 0], refeitas: 0, pior: 0 };
  var U = { uJ: { value: [] }, uAlvo: { value: -1 }, uPulso: { value: 0 }, uAlarme: { value: 0 }, uCorte: { value: 0 }, uPonta: { value: new THREE.Vector4(0, -1e4, 0, 0) } }, a4 = new THREE.Matrix4(), b4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), n3 = new THREE.Vector3(), SEM_SOL = null;
  for (var ij = 0; ij < MAXJ; ij++) U.uJ.value.push(new THREE.Matrix4());
  function giraEm(M, x, y, z, eixo, a) { // rotação em torno de um eixo que passa por (x, y, z)
    if (eixo === 0) M.makeRotationX(a); else if (eixo === 1) M.makeRotationY(a); else M.makeRotationZ(a);
    var e = M.elements; e[12] = x - (e[0] * x + e[4] * y + e[8] * z); e[13] = y - (e[1] * x + e[5] * y + e[9] * z); e[14] = z - (e[2] * x + e[6] * y + e[10] * z); return M;
  }
  /** A geometria de uma forma: posição, normal, cor e a marca [junta, efeito] de cada vértice. */
  function geo(f) {
    if (f.geo) return f.geo;
    var o = new K.Obra(), ju = [], ef = [], jv = 0, av = 0; o.variacao = 0.04;
    function encher() { while (ju.length < o.p.length / 3) { ju.push(jv); ef.push(av); } }
    f.fazer(o, function (k, fn) { encher(); var a = jv; jv = k; fn(); encher(); jv = a; if (k > f.juntas) f.juntas = k; }, function (k, fn) { encher(); var a = av; av = k; fn(); encher(); av = a; });
    encher(); var rasgo = null; if (f === F['portao-tunel']) { rasgo = new Uint8Array(ef.length); for (var q = 0; q < ef.length; q++) if (ef[q] === 7) rasgo[q] = limitar(quantoCorte(o.p[q * 3], o.p[q * 3 + 1]), 0, 1) * 255; } if (f.acab) K.acabar(o, f.acab);
    return (f.geo = { p: new Float32Array(o.p), n: new Float32Array(o.n), c: new Float32Array(o.c), j: new Uint8Array(ju), e: new Uint8Array(ef), s: rasgo, nv: o.p.length / 3 });
  }
  function material() {
    var m = Malhas.material('cenario').clone(); m.name = 'malhas-historia';
    m.onBeforeCompile = function (sh) {
      for (var k in U) sh.uniforms[k] = U[k]; sh.uniforms.tempo = Palco.uniformes(null).tempo;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 marca;\nuniform mat4 uJ[ ' + MAXJ + ' ];\nuniform float uAlvo;\nuniform float uPulso;\nvarying float vBrilho;\nvarying float vEf;\nvarying float vRasgo;\nvarying vec3 vMundo;\nvarying vec3 vLoc;\n')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n mat4 mJ = uJ[ int( marca.x + 0.5 ) ]; objectNormal = mat3( mJ ) * objectNormal;')
        .replace('#include <begin_vertex>', 'vec3 transformed = ( mJ * vec4( position, 1.0 ) ).xyz; vBrilho = abs( marca.y - uAlvo ) < 0.5 ? uPulso : 0.0; vEf = marca.z; vRasgo = marca.w / 255.0; vMundo = transformed; vLoc = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uAlarme;\nuniform float uCorte;\nuniform vec4 uPonta;\nuniform float tempo;\nvarying float vBrilho;\nvarying float vEf;\nvarying float vRasgo;\nvarying vec3 vMundo;\nvarying vec3 vLoc;\n')
        .replace('#include <color_fragment>', '#include <color_fragment>\n if ( vEf > 6.5 ) { if ( vRasgo > uCorte ) discard; diffuseColor.rgb = vec3( 0.012, 0.011, 0.01 ); }\n else if ( vEf > 4.5 ) { }\n else if ( vEf > 3.5 ) { float a = atan( vLoc.z - ' + '157.0' + ', vLoc.x - ' + '262.0' + ' ) * 26.0, r = sin( a * 3.1 + 1.7 * sin( a ) ) * 0.5 + sin( a * 7.3 + vLoc.y * 9.0 + tempo * 15.0 ) * 0.5; if ( r < -0.18 ) discard; diffuseColor.rgb *= 0.82 + 0.4 * r; }'
          + '\n else if ( vEf > 2.5 ) { vec2 p = vLoc.xz; float o = sin( p.x * 9.0 + tempo * 3.1 ) + sin( p.y * 11.0 - tempo * 2.6 ) + sin( ( p.x + p.y ) * 17.0 + tempo * 4.7 ); diffuseColor.rgb *= 0.86 + 0.16 * o + 0.5 * smoothstep( 1.7, 2.6, o ); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if ( vEf > 4.5 && vEf < 5.5 ) totalEmissiveRadiance += diffuseColor.rgb * ( 2.3 + 0.5 * sin( tempo * 7.0 + vLoc.x * 9.0 ) + 0.4 * sin( tempo * 11.3 + vLoc.y * 14.0 + vLoc.z * 5.0 ) ); else if ( vEf > 5.5 && vEf < 6.5 ) totalEmissiveRadiance += diffuseColor.rgb * 1.5;\n totalEmissiveRadiance += ( diffuseColor.rgb * 0.75 + vec3( 0.05, 0.042, 0.022 ) ) * vBrilho;\n if ( vEf > 0.5 && vEf < 1.5 ) totalEmissiveRadiance += vec3( 1.6, 0.62, 0.1 ) * uAlarme; else if ( vEf > 1.5 && vEf < 2.5 ) totalEmissiveRadiance += vec3( 1.4, 0.08, 0.04 ) * step( 0.86, fract( tempo * 0.55 ) );'
          + '\n if ( vEf > 6.5 ) { float q = max( uCorte - vRasgo, 0.0 ); totalEmissiveRadiance += ( vec3( 3.4, 2.3, 1.1 ) * exp( -q * 220.0 ) + vec3( 2.2, 0.5, 0.06 ) * exp( -q * 34.0 ) + vec3( 0.7, 0.05, 0.0 ) * exp( -q * 9.0 ) ) * uPonta.w; }'
          + '\n if ( uPonta.w > 0.01 ) { vec3 d = vMundo - uPonta.xyz; float k = dot( d, d ); totalEmissiveRadiance += ( diffuseColor.rgb + 0.02 ) * vec3( 1.0, 0.5, 0.16 ) * uPonta.w * ( 5.0 * exp( -k * 40.0 ) + 0.9 * exp( -k * 1.6 ) ) * ( 0.85 + 0.15 * sin( tempo * 43.0 ) ); }');
   };
    m.customProgramCacheKey = function () { return 'historia-3'; };
    return m;
  }
  function criar() {
    var g = new THREE.BufferGeometry(), at = { position: new THREE.BufferAttribute(new Float32Array(MAXV * 3), 3), normal: new THREE.BufferAttribute(new Int8Array(MAXV * 4), 4, true), color: new THREE.BufferAttribute(new Float32Array(MAXV * 3), 3), marca: new THREE.BufferAttribute(new Uint8Array(MAXV * 4), 4) };
    for (var k in at) { at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
    g.setDrawRange(0, 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    S.mat = material(); S.malha = new THREE.Mesh(g, S.mat); S.malha.name = 'historia'; S.malha.matrixAutoUpdate = false; S.malha.receiveShadow = true; S.malha.castShadow = false; S.malha.visible = false; S.malha.userData.semSombra = true;
    Palco.cena.add(S.malha);
  }

  // ── onde está cada coisa ───────────────────────────────────────────────────────────────────
  function predio(id) { var P = Construcoes.predios(); for (var i = 0; i < P.length; i++) if (P[i].id === id) return P[i]; return null; }
  function ler(d) {
    S.coisas = Object.create(null); S.lista = []; S.portas = d.portas || null;
    for (var id in d.coisas) {
      var q = d.coisas[id], e = q.e || q.l, c = { id: id, F: F[q.f] || null, p: q.p || '', e: e, casa: null, v: id === 'chafariz' ? 1 : 0, sumiu: false, dentro: false, na: false, j0: 0, slot: -1, M: new THREE.Matrix4(), I: new THREE.Matrix4(), L: { x: 0, y: 0, z: 0, giro: 0, pronto: false }, certo: false };
      if (q.f && !c.F && window.console && console.warn) console.warn('[cenas] forma desconhecida: ' + q.f);
      S.coisas[id] = c; S.lista.push(c);
    }
    S.pronto = true; S.relogio = 0; portaoFecha(S.coisas['portao-ponte']); portaoDoTunel(S.coisas['portao-tunel']); portaoDaSerra(S.coisas['portao-serra']);
  }
  function assentar(c) { // do espaço do prédio (ou do chão) para o mundo, uma vez só
    if (c.certo) return; c.certo = true;
    var L = c.L, e = c.e, g = (e[3] || 0) * PI / 180;
    if (c.p) {
      var p = c.casa = predio(c.p); if (!p) return;
      var A = p.A, lx = e[0] + (A.ox || 0) - p.hx, lz = e[2] + (A.oz || 0) - p.hz; L.x = p.x + lx * p.c + lz * p.s; L.z = p.z - lx * p.s + lz * p.c; L.y = Construcoes.piso(p) + e[1]; L.giro = p.rumo + g;
    } else { L.x = e[0]; L.z = e[2]; L.y = Mundo.altura(e[0], e[2]) + Estradas.capa(e[0], e[2]) + e[1]; L.giro = g; }
    c.M.makeRotationY(L.giro); if (e[4]) c.M.multiply(a4.makeRotationX(-e[4] * PI / 180)); c.M.setPosition(L.x, L.y, L.z); c.I.copy(c.M).invert();
  }
  function dentroDoPredio(c) { var A = c.casa.A; return c.e[0] > 0 && c.e[2] > 0 && c.e[0] < A.nx * 2 && c.e[2] < A.nz * 2; }
  function montado(c) { return c.p ? !!c.casa && Cenario.montado(c.casa) : Pedacos.pronto(Math.floor(c.L.x / 64), Math.floor(c.L.z / 64)); }

  // ── quem está na malha ─────────────────────────────────────────────────────────────────────
  function juntas(c) { // refaz as matrizes das juntas de uma coisa que está na malha
    if (!c.na || !c.F.mover) return;
    for (var k = 1; k <= c.F.juntas; k++) { c.F.mover(c.v, k, a4); U.uJ.value[c.j0 + k].copy(c.M).multiply(a4).multiply(c.I); }
  }
  function copiar(c, slot) { // escreve a coisa no fim da malha que está sendo feita
    var f = c.F, G = geo(f), at = S.malha.geometry.attributes, P = at.position.array, N = at.normal.array, C = at.color.array, Q = at.marca.array, e = c.M.elements, i, o = S.nv, j = f.mover ? S.nj : 0;
    if (o + G.nv > MAXV || (f.mover && S.nj + f.juntas >= MAXJ)) return;
    var luz = c.casa && dentroDoPredio(c) ? c.casa.luz : null, sala = luz ? luz.salaEm(c.e[0], c.e[1], c.e[2]) : 0; if (luz && !SEM_SOL) { var d = Palco.direcaoSol, h = Math.sqrt(d.x * d.x + d.z * d.z); SEM_SOL = [-d.x / h * d.y, h, -d.z / h * d.y]; }
    for (i = 0; i < G.nv; i++, o++) {
      var x = G.p[i * 3], y = G.p[i * 3 + 1], z = G.p[i * 3 + 2], nx = G.n[i * 3], ny = G.n[i * 3 + 1], nz = G.n[i * 3 + 2], r = G.c[i * 3], g = G.c[i * 3 + 1], b = G.c[i * 3 + 2], X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], mx = e[0] * nx + e[4] * ny + e[8] * nz, my = e[1] * nx + e[5] * ny + e[9] * nz, mz = e[2] * nx + e[6] * ny + e[10] * nz;
      if (luz) { luz.em(X, Y, Z, mx, my, mz, sala); r = (r + 0.02) * luz.r; g = (g + 0.018) * luz.g; b = (b + 0.016) * luz.b; mx = SEM_SOL[0]; my = SEM_SOL[1]; mz = SEM_SOL[2]; } // debaixo de teto a luz vem pintada, como a dos móveis
      P[o * 3] = X; P[o * 3 + 1] = Y; P[o * 3 + 2] = Z; N[o * 4] = mx * 127; N[o * 4 + 1] = my * 127; N[o * 4 + 2] = mz * 127; C[o * 3] = r; C[o * 3 + 1] = g; C[o * 3 + 2] = b;
      Q[o * 4] = G.j[i] ? j - 1 + G.j[i] : 0; Q[o * 4 + 1] = slot; Q[o * 4 + 2] = G.e[i]; Q[o * 4 + 3] = G.s ? G.s[i] : 0;
    }
    c.prox = j; if (f.mover) S.nj += f.juntas; S.nv = o; c.entrou = true;
  }
  var ESCALA = { alta: 1, media: 0.85, baixa: 0.65 };
  function ronda() { // três vezes por segundo: quem está pronto e quem entra ou sai da malha
    var p = Jogador.pos, k = ESCALA[S.q] || 0.65, mudou = false, i;
    for (i = 0; i < S.lista.length; i++) {
      var c = S.lista[i], L = c.L; assentar(c);
      var dx = L.x - p.x, dz = L.z - p.z, d = Math.sqrt(dx * dx + dz * dz); L.pronto = d < 150 && montado(c);
      if (!c.F) continue;
      var longe = c.F.longe > 60 ? c.F.longe : c.F.longe * k, dentro = !c.sumiu && L.pronto && d < longe + (c.dentro ? 3 : 0) && (!c.p || Math.abs(L.y - p.y) < 4.5);
      if (dentro !== c.dentro) { c.dentro = dentro; mudou = true; }
    }
    if (mudou || S.sujo) { S.sujo = false; S.vez = 0; S.nv = 0; S.nj = 1; S.fazendo = true; S.slot = 0; S.raio = 0; for (i = 0; i < S.lista.length; i++) S.lista[i].entrou = false; }
  }
  function andar(tudo) { // uma coisa por quadro; enquanto isso a placa continua desenhando a malha de antes
    var t0 = agora();
    while (S.fazendo) {
      while (S.vez < S.lista.length && !S.lista[S.vez].dentro) S.vez++;
      if (S.vez < S.lista.length) { var c = S.lista[S.vez++]; c.slotNovo = ++S.slot; copiar(c, c.slotNovo); if (!tudo) break; continue; }
      publicar();
    }
    S.pior = Math.max(S.pior, agora() - t0);
  }
  function publicar() {
    var g = S.malha.geometry, at = g.attributes, i, k, n = S.nv, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (k in at) { at[k].clearUpdateRanges(); if (n) at[k].addUpdateRange(0, n * at[k].itemSize); at[k].needsUpdate = true; }
    g.setDrawRange(0, n); S.malha.visible = n > 0; S.fazendo = false; S.refeitas++;
    for (i = 0; i < S.lista.length; i++) { var c = S.lista[i]; c.na = c.entrou; if (!c.na) { c.slot = -1; continue; } c.slot = c.slotNovo; c.j0 = c.prox - 1; juntas(c); var r = 3; x0 = Math.min(x0, c.L.x - r); x1 = Math.max(x1, c.L.x + r); y0 = Math.min(y0, c.L.y - 1); y1 = Math.max(y1, c.L.y + (c.F === F['registro-caixa'] ? 9 : r)); z0 = Math.min(z0, c.L.z - r); z1 = Math.max(z1, c.L.z + r); }
    if (n) { g.boundingSphere.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.boundingSphere.radius = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0)) / 2; }
    U.uAlvo.value = alvoNaMalha();
  }
  function alvoNaMalha() { var c = S.alvo ? S.coisas[S.alvo] : null; return c && c.na ? c.slot : -1; }

  // ── o portão: três formas de colisão, uma fechada no vão ou as duas folhas encostadas de lado ─
  function portaoFecha(c) {
    if (!c) return; assentar(c);
    var quer = c.v < 0.02 ? 1 : c.v > 0.97 ? 2 : 0, L = c.L, co = Math.cos(L.giro), se = Math.sin(L.giro), i;
    if (S.formas[2] === quer) return;
    for (i = 0; i < 2; i++) if (S.formas[i]) { Colisao.remover(S.formas[i]); S.formas[i] = 0; }
    S.formas[2] = quer;
    if (quer === 1) S.formas[0] = Colisao.inserirCaixa({ x: L.x, z: L.z, lx: FOLHA + 0.1, lz: 0.12, y: L.y - 1, altura: 3.8, rumo: L.giro, tipo: 'metal' });
    if (quer === 2) for (i = 0; i < 2; i++) { var s = i ? 1 : -1, x = s * (FOLHA + 0.2), z = FOLHA / 2; S.formas[i] = Colisao.inserirCaixa({ x: L.x + x * co + z * se, z: L.z - x * se + z * co, lx: 0.1, lz: FOLHA / 2, y: L.y - 1, altura: 3.4, rumo: L.giro + s * 0.15, tipo: 'metal' }); }
  }

  // O do túnel: inteiro no vão até as folhas acabarem de abrir (estado > 0,97); depois, uma folha encostada em cada parede.
  var TUNEL = { formas: [0, 0], quer: -1, antes: 0, sem: 0, ponta: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0 } };
  function portaoDoTunel(c) {
    if (!c) return; assentar(c); if (typeof Tunel !== 'undefined') Tunel.portao(c.v);
    var quer = c.v > 0.97 ? 2 : 1, L = c.L, co = Math.cos(L.giro), se = Math.sin(L.giro), i, F2 = TUNEL.formas, q = noCorte(c.v / CORTE.fim, TUNEL.q), P = TUNEL.ponta, V = U.uPonta.value;
    P.x = L.x + q.x * co - 0.12 * se; P.y = L.y + q.y; P.z = L.z - q.x * se - 0.12 * co; 
    U.uCorte.value = c.v / CORTE.fim; V.x = P.x; V.y = P.y; V.z = P.z;
    if (c.v > TUNEL.antes && c.v < CORTE.fim + 0.02) { V.w = 1; TUNEL.sem = 0; } TUNEL.antes = c.v;   // só esquenta avançando: parado, ou voltando atrás, esfria
    if (TUNEL.quer === quer) return; TUNEL.quer = quer;
    for (i = 0; i < 2; i++) if (F2[i]) { Colisao.remover(F2[i]); F2[i] = 0; }
    if (quer === 1) F2[0] = Colisao.inserirCaixa({ x: L.x, z: L.z, lx: MEIO_T + 0.4, lz: 0.16, y: L.y - 1, altura: 6.6, rumo: L.giro, tipo: 'metal' });
    else for (i = 0; i < 2; i++) { var x = (i ? 1 : -1) * (MEIO_T - 0.02), z = MEIO_T / 2; F2[i] = Colisao.inserirCaixa({ x: L.x + x * co + z * se, z: L.z - x * se + z * co, lx: 0.09, lz: MEIO_T / 2, y: L.y - 1, altura: 4.9, rumo: L.giro, tipo: 'metal' }); }
  }
  // O da Serra corre para trás do muro: um corpo só, no vão, até a folha ter passado de todo.
  var SERRA = { forma: 0, quer: -1 };
  function portaoDaSerra(c) {
    if (!c) return; assentar(c); var quer = c.v > 0.9 ? 0 : 1, L = c.L; if (SERRA.quer === quer) return; SERRA.quer = quer; if (SERRA.forma) { Colisao.remover(SERRA.forma); SERRA.forma = 0; }
    if (quer) SERRA.forma = Colisao.inserirCaixa({ x: L.x - 0.62 * Math.sin(L.giro), z: L.z - 0.62 * Math.cos(L.giro), lx: 3.8, lz: 0.12, y: L.y - 1, altura: 4.9, rumo: L.giro, tipo: 'metal' });
  }
  /** O corte parou de avançar: a brasa se apaga em dois segundos. */
  function esfriar(dt) { var V = U.uPonta.value; if (V.w > 0) { TUNEL.sem += dt; if (TUNEL.sem > 0.2) V.w = Math.max(0, V.w - dt * 0.6); } }

  // ── o que os outros chamam ─────────────────────────────────────────────────────────────────
  function lugar(id) { var c = S.coisas[id]; if (!c) return null; assentar(c); return c.L; }
  function sumir(id, sim) { var c = S.coisas[id]; sim = sim !== false; if (!c || c.sumiu === sim) return; c.sumiu = sim; S.relogio = 0; }
  function estado(id, v) {
    var c = S.coisas[id]; if (!c) return; v = v < 0 ? 0 : v > 1 ? 1 : +v || 0; if (c.v === v) return; c.v = v;
    if (id === 'sedan-alarme') U.uAlarme.value = v; else if (id === 'portao-ponte') portaoFecha(c); else if (id === 'portao-tunel') portaoDoTunel(c); else if (id === 'portao-serra') portaoDaSerra(c);
    juntas(c);
  }
  function destacar(id) { S.alvo = id || ''; U.uAlvo.value = alvoNaMalha(); }
  function limpar() { for (var i = 0; i < S.lista.length; i++) { var c = S.lista[i]; sumir(c.id, false); estado(c.id, c.id === 'chafariz' ? 1 : 0); } destacar(''); }

  var GRANDES = { 'portao-tunel': 1, 'portao-serra': 1, 'caixa-vermelha': 1 };
  Sistemas.registrar({
    nome: 'cenas', ordem: 77.5, // antes da Historia (78): partida nova zera aqui e ela arruma por cima
    iniciar: function () { criar(); Ativos.json('dados/cenas.json').then(ler).catch(function (e) { if (window.console && console.warn) console.warn('[cenas]', e && e.message ? e.message : e); }); },
    // o portão do túnel e o que vem depois dele em F (81: o Distrito) ficam para depois do título; os três maiores, não: cada um seguraria a tela uns 60 ms no S10+
    aquece: function () { var L = [], tarde = false; Object.keys(F).forEach(function (k) { var f = function () { geo(F[k]); }; tarde = tarde || k === 'portao-tunel'; if (tarde && !GRANDES[k]) Sistemas.deixar(f, true); else L.push(f); }); return L; },
    novaPartida: limpar,
    atualizar: function (dt) {
      if (!S.pronto) return;
      esfriar(dt); S.pulso = (S.pulso + dt * 2.6) % (2 * PI); U.uPulso.value = 0.3 + 0.3 * Math.sin(S.pulso);
      S.relogio -= dt; if (S.relogio <= 0 && !S.fazendo) { S.relogio = 0.33; S.q = Palco.info().qualidade; ronda(); }
      if (S.fazendo) andar(false);
    },
    descartar: function () { if (S.malha) { Palco.cena.remove(S.malha); S.malha.geometry.dispose(); S.mat.dispose(); S.malha = null; } for (var k in F) F[k].geo = null; S.pronto = false; },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.cenas = (function () {
    var cam = null; Palco.aoDesenhar(function (c) { if (!cam) return; c.position.set(cam[0], cam[1], cam[2]); c.lookAt(cam[3], cam[4], cam[5]); if (cam[6]) { c.fov = cam[6]; c.updateProjectionMatrix(); } c.updateMatrixWorld(); });
    return {
      lista: function () { return S.lista.map(function (c) { assentar(c); return { id: c.id, f: !!c.F, p: c.p, x: c.L.x, y: c.L.y, z: c.L.z, giro: c.L.giro, pronto: c.L.pronto, na: c.na, tris: c.F ? geo(c.F).nv / 3 : 0 }; }); },
      portas: function () { return S.portas; }, lugar: function (id) { var L = lugar(id); return L ? { x: L.x, y: L.y, z: L.z, giro: L.giro, pronto: L.pronto } : null; }, mesmo: function (id) { return lugar(id) === lugar(id); },
      sumir: sumir, estado: estado, destacar: destacar, ponta: function () { return [TUNEL.ponta.x, TUNEL.ponta.y, TUNEL.ponta.z, U.uPonta.value.w]; }, ja: function () { ronda(); andar(true); }, uso: function () { return { vertices: S.malha.geometry.drawRange.count, triangulos: S.malha.geometry.drawRange.count / 3, juntas: S.nj, refeitas: S.refeitas, pior: S.pior }; }, zerarPior: function () { S.pior = 0; },
      por: function (x, z, rumo, y) { Jogador.posicionar(x, z, rumo || 0, y); }, camera: function (v) { cam = v; },
      /** Raio contra as malhas de verdade (cenário e interior): [distância, nx, ny, nz] ou null. É como o teste sabe que o papel encosta em alguma coisa. */
      mira: function (ox, oy, oz, dx, dy, dz, max) {
        var melhor = max || 50, r = null; Palco.cena.traverse(function (m) {
          if (!m.isMesh || !m.visible || (m.name !== 'cenario' && m.name !== 'interior') || !m.geometry.index) return; var P = m.geometry.attributes.position.array, I = m.geometry.index.array, n = m.geometry.drawRange.count;
          for (var i = 0; i < n; i += 3) { var a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2]; if (Math.abs(ax - ox) > max + 5 || Math.abs(az - oz) > max + 5) continue; var e1x = P[b] - ax, e1y = P[b + 1] - ay, e1z = P[b + 2] - az, e2x = P[c] - ax, e2y = P[c + 1] - ay, e2z = P[c + 2] - az, hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (det < 1e-9) continue; var sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; var qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue; var t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > 0 && t < melhor) { melhor = t; var nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x, l = Math.sqrt(nx * nx + ny * ny + nz * nz); r = [t, nx / l, ny / l, nz / l]; } }
        }); return r;
      },
    };
  })();

  return { lugar: lugar, sumir: sumir, estado: estado, destacar: destacar, serpentina: serpentina, palavra: palavra, traco: traco,
    // para 81-cenas-distrito.js: as mesmas ferramentas das cenas dos capítulos 1 a 3
    oficina: { forma: forma, reg: reg, caixa: caixa, giraEm: giraEm, argola: argola, papel: papel, mais: mais, bota: bota, radio: radio, CHAO: CHAO, FERRO: FERRO, TINTA: TINTA, PANO: PANO },
    /** Onde está a brasa do corte no portão do túnel, no mundo e no estado de agora. */
    pontaDoCorte: function (saida) { var q = saida || {}, P = TUNEL.ponta; q.x = P.x; q.y = P.y; q.z = P.z; return q; } };
})();
