// Malhas · Serra do Corisco (capítulo 6): a torre de rádio, o tubo novo da CMC, a vila dos mineiros, o pátio da mina, a
// captação e a casa de força. Mesmo jeito de 77 e 83: origem no chão, no centro, frente em +Z, `L` = a forma de longe.
// A barragem e a galeria são de 89; o que se mexe na história é de 91.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, galho = K.galho, folha = K.folha, dupla = K.folhaDupla, chanfrada = K.chanfrada, acaso = K.acaso, PI = Math.PI, MEIA = PI / 2, reg = Malhas.regUrbana;
  var palavra = Cenas.palavra, traco = Cenas.traco, F = [0, 0, 1];
  var VERM = 0x9a3f30, BRANCO = 0xc3bfb0, ACO = 0x7f8784, ACO2 = 0x5c6563, PRETO = 0x232527, MAD = 0x7a6144, MAD2 = 0x5c4730, FERR = 0x6b4a35, AZUL = 0x2f5d84, CONC = 0x9b978b, AMAR = 0xb9952f, TUBO = Cenas.TUBO_NOVO, FAIXA = Cenas.TUBO_FAIXA;
  var FERRO = { tom: 0.11, escala: 0.6, umido: 0.35, corUmida: COR.ferrugemEscura, forcaUmida: 0.45, ferrugem: 0.22, oc: 0.3, forca: 0.65, chao: true };
  var MADEIRA = { tom: 0.13, escala: 0.5, umido: 0.35, corUmida: COR.sujeira, forcaUmida: 0.55, oc: 0.3, forca: 0.65, chao: true }, LISO = { tom: 0.1, escala: 0.4, oc: 0.25, forca: 0.6, chao: true };
  function em(o, x, y, z, rx, ry, rz, fn) { K.transformar(o, x, y, z, rx || 0, ry || 0, rz || 0); fn(); K.semTransformar(o); }
  function escrito(o, texto, x, y, z, alt, g, cor) { palavra(o, function (u, v, h) { return [x + u, y + v, z + h]; }, texto, 0, 0, alt, g, cor, 0.004, F, 0); }
  function mov(id, n, guarda, fazer, acab, semCorpo) { K.registrar(id, n, fazer, acab); Construcoes.movel(id, guarda, semCorpo); }

  // ── a torre de rádio: 40 m de treliça vermelha e branca, que se vê de toda a serra ─────────────
  reg('torre-radio', 1, function (o, v, L) {
    var H = 40, n = L ? 6 : 13, i, k, y0, y1, w0, w1, c; o.variacao = 0.03;
    function meia(y) { return y > 34 ? 0.45 : 2.1 - 1.65 * Math.pow(y / 34, 0.8); }
    for (i = 0; i < n; i++) { // cada lance: quatro montantes, o quadro e os xis
      y0 = i * H / n; y1 = (i + 1) * H / n; w0 = meia(y0); w1 = meia(y1); c = Math.floor(y0 / 6) % 2 ? BRANCO : VERM;
      for (k = 0; k < 4; k++) {
        var a = k * MEIA + PI / 4, b = a + MEIA, r0 = w0 * 1.414, r1 = w1 * 1.414, e = L ? 0.16 : 0.13 - i * 0.004;
        barra(o, Math.cos(a) * r0, y0 - (i ? 0 : 0.4), Math.sin(a) * r0, Math.cos(a) * r1, y1, Math.sin(a) * r1, e, e, c);
        if (L && k % 2) continue;
        barra(o, Math.cos(a) * r0, y0, Math.sin(a) * r0, Math.cos(b) * r1, y1, Math.sin(b) * r1, 0.06, 0.06, c); if (L) continue;
        barra(o, Math.cos(b) * r0, y0, Math.sin(b) * r0, Math.cos(a) * r1, y1, Math.sin(a) * r1, 0.055, 0.055, c); barra(o, Math.cos(a) * r1, y1, Math.sin(a) * r1, Math.cos(b) * r1, y1, Math.sin(b) * r1, 0.06, 0.06, c);
      }
    }
    barra(o, 0, H - 0.3, 0, 0, H + 4.4, 0, 0.09, 0.09, VERM); for (i = 0; i < (L ? 2 : 5); i++) barra(o, -0.7 + i * 0.08, H + 0.6 + i * 0.7, 0, 0.7 - i * 0.08, H + 0.6 + i * 0.7, 0, 0.035, 0.035, ACO);
    for (i = 0; i < 2; i++) em(o, i ? -0.75 : 0.8, i ? 29 : 33, i ? 0.4 : -0.2, MEIA, 0, i ? 0.6 : -0.9, function () { cil(o, 0, 0, 0, 0.35, 0.95, 0.4, L ? 7 : 12, 0xb5b3a6, 'y', 1); }); // os pratos
    K.bolha(o, 0, H + 4.5, 0, 0.16, 0.2, 0.16, 6, 0xc04030, 0, 1); K.bolha(o, 0.6, 20.4, 0.6, 0.13, 0.17, 0.13, 6, 0xc04030, 0, 2); if (L) return;
    for (k = 0; k < 4; k++) { a = k * MEIA + PI / 4; var x = Math.cos(a) * 2.97, z = Math.sin(a) * 2.97; cl(o, x - 0.45, -0.6, z - 0.45, x + 0.45, 0.32, z + 0.45, CONC, 63 - 8); }
    for (i = 0; i < 2; i++) barra(o, 1.86 - i * 0.02, 0.4, i ? 0.24 : -0.24, 0.42, 34, i ? 0.24 : -0.24, 0.04, 0.04, ACO); for (i = 0; i < 46; i++) { var t = i / 46; barra(o, 1.86 - 1.44 * Math.pow(t, 0.92), 0.7 + t * 33, -0.24, 1.86 - 1.44 * Math.pow(t, 0.92), 0.7 + t * 33, 0.24, 0.022, 0.022, ACO); }
    galho(o, [[-1.7, 3.0, 1.7, 0.03], [-0.6, 24, 0.6, 0.03], [-0.3, 33, 0.3, 0.03]], 4, PRETO); cl(o, -0.9, 1.1, 1.98, 0.9, 1.75, 2.02, AMAR, 63); escrito(o, 'ALTA TENSAO', 0, 1.43, 2.022, 0.2, 0.032, 0x24251f);
  }, Object.assign({}, FERRO, { oc: 0 }) /* treliça: a sombra de contato não aparece e custava a maior parte da carga */, function () { return [['c', -2.05, -2.05, 0.45, 0.45, -1, 5, 'metal'], ['c', 2.05, -2.05, 0.45, 0.45, -1, 5, 'metal'], ['c', -2.05, 2.05, 0.45, 0.45, -1, 5, 'metal'], ['c', 2.05, 2.05, 0.45, 0.45, -1, 5, 'metal']]; });

  // ── o tubo novo, no lado da estrada ────────────────────────────────────────────────────────────
  // Lance de 6 m ao longo de X. 45-cenario.js inclina cada um com a ladeira (cerca do tipo `tubo`).
  reg('tubo-da-serra', 2, function (o, v, L) { // 1 = com a marca pintada
    var s; o.variacao = 0.02; cil(o, -3, 0.42, 0, 0.27, 0.27, 6, L ? 6 : 10, TUBO, 'x', 0); for (s = -1; s <= 1; s += 2) cl(o, s * 1.9 - 0.16, -0.5, -0.36, s * 1.9 + 0.16, 0.22, 0.36, CONC, 63 - 8); cil(o, 2.94, 0.42, 0, 0.36, 0.36, 0.12, L ? 6 : 10, 0x7f9095, 'x', 3); if (L) return;
    cil(o, -1.0, 0.42, 0, 0.273, 0.273, 0.24, 10, FAIXA, 'x', 0); for (s = 0; s < 6; s++) cil(o, 3.06, 0.42 + Math.sin(s * PI / 3) * 0.31, Math.cos(s * PI / 3) * 0.31, 0.025, 0.025, 0.03, 5, ACO2, 'x', 2);
    if (v) for (s = -1; s <= 1; s += 2) palavra(o, function (u, w, h) { var a = w / 0.27; return [s * u + 0.6, 0.42 + Math.sin(a) * (0.272 + h), s * Math.cos(a) * (0.272 + h)]; }, 'CMC', 0, 0.02, 0.24, 0.036, AZUL, 0.002, [0, 0.1, s], 0);
  }, { tom: 0.05, escala: 0.8, oc: 0.2, forca: 0.45, chao: true });
  reg('tubo-que-desce', 1, function (o, v, L) { // a ponta de um trecho: o cotovelo entra no chão (o tubo vem de −X)
    o.variacao = 0.02; galho(o, [[-0.6, 0.42, 0, 0.27], [0.1, 0.42, 0, 0.27], [0.55, 0.22, 0, 0.27], [0.72, -0.5, 0, 0.27]], L ? 6 : 10, TUBO, { suave: 1 }); cl(o, 0.2, -0.5, -0.5, 1.2, 0.06, 0.5, CONC, 63 - 8); if (!L) cil(o, -0.3, 0.42, 0, 0.273, 0.273, 0.2, 10, FAIXA, 'x', 0);
  }, { tom: 0.05, escala: 0.8, oc: 0.2, forca: 0.45, chao: true }, function () { return [['c', 0.2, 0, 0.8, 0.3, -0.5, 0.7, 'metal']]; });

  // "Água é vida", com um X por cima: a placa da CMC na beira da estrada
  reg('placa-cmc', 1, function (o, v, L) {
    var s, P = function (u, w, h) { return [u, w, 0.052 + h]; }; o.variacao = 0.03; for (s = -1; s <= 1; s += 2) barra(o, s * 1.5, -0.5, 0, s * 1.5, 3.3, 0, 0.12, 0.12, ACO2); cl(o, -2.1, 1.25, -0.02, 2.1, 3.35, 0.05, 0xc9cdc0, 63); cl(o, -2.1, 1.25, 0.05, 2.1, 1.75, 0.054, AZUL, 16);
    K.bolha(o, -1.45, 2.55, 0.05, 0.34, 0.42, 0.012, 9, 0x4f8fb0, 0, 1); folha(o, [-1.72, 2.75, 0.062, -1.18, 2.75, 0.062, -1.45, 3.22, 0.062], 0x4f8fb0, 0, 0, 1); if (!L) { escrito(o, 'AGUA', 0.35, 2.82, 0.052, 0.52, 0.082, AZUL); escrito(o, 'E VIDA', 0.4, 2.18, 0.052, 0.42, 0.068, AZUL); escrito(o, 'COMPANHIA MINERADORA CORISCO', 0, 1.5, 0.056, 0.15, 0.024, 0xdfe2d6); }
    traco(o, P, -1.9, 1.4, 1.9, 3.2, 0.2, 0xa3301f, 0.012, 0, 0, 1); traco(o, P, -1.8, 3.15, 1.85, 1.45, 0.2, 0xa3301f, 0.014, 0, 0, 1); if (L) return;
    for (s = 0; s < 5; s++) folha(o, [-1.5 + s * 0.75, 1.9 - s % 2 * 0.3, 0.068, -1.46 + s * 0.75, 1.9 - s % 2 * 0.3, 0.068, -1.48 + s * 0.75, 1.35 - s % 3 * 0.12, 0.068], 0xa3301f, 0, 0, 1); // a tinta escorreu
  }, FERRO, function () { return [['c', 0, 0, 2.1, 0.08, -1, 3.4, 'metal']]; }, 1);

  // ── o pátio da mina ────────────────────────────────────────────────────────────────────────────
  reg('vagoneta', 3, function (o, v, L) { // 0 cheia de minério, 1 vazia, 2 tombada
    function corpo() {
      var s, i, B = v === 1 ? 0x6f5a3a : 0x7a6a3c; cl(o, -0.5, 0.26, -0.8, 0.5, 0.36, 0.8, PRETO, 63); for (s = -1; s <= 1; s += 2) { K.perfil(o, [s * 0.42, 0.4, s * 0.72, 1.12, s * 0.66, 1.12, s * 0.36, 0.4], -0.85, 0.85, 'z', B); K.perfil(o, [-0.42, 0.4, 0.42, 0.4, 0.72, 1.12, -0.72, 1.12], s * 0.85 - 0.03, s * 0.85 + 0.03, 'z', B); if (!L) barra(o, s * 0.72, 1.12, -0.88, s * 0.72, 1.12, 0.88, 0.07, 0.07, FERR); if (!L) barra(o, -0.74, 1.12, s * 0.87, 0.74, 1.12, s * 0.87, 0.07, 0.07, FERR); }
      folha(o, [-0.42, 0.42, -0.83, 0.42, 0.42, -0.83, 0.42, 0.42, 0.83, -0.42, 0.42, 0.83], 0x3b3129, 0, 1, 0); for (i = 0; i < 4; i++) cil(o, (i & 1 ? 0.33 : -0.41), 0.17, (i & 2 ? 0.45 : -0.45), 0.17, 0.17, 0.08, L ? 6 : 10, ACO2, 'x', 3); for (s = L ? 3 : -1; s <= 1; s += 2) barra(o, 0, 0.34, s * 0.8, 0, 0.34, s * 1.05, 0.08, 0.06, PRETO);
      if (!v) { K.bolha(o, 0, 0.95, 0, 0.62, 0.38, 0.76, L ? 6 : 9, 0x54433a, 0.22, 4); if (!L) for (i = 0; i < 7; i++) K.bolha(o, (acaso(i) - 0.5) * 0.9, 1.16 + acaso(i * 3) * 0.12, (acaso(i * 7) - 0.5) * 1.2, 0.15, 0.12, 0.14, 5, i % 2 ? 0x66564a : 0x4a3d36, 0.3, i); } else if (!L) escrito(o, '9', 0, 0.78, 0.885, 0.3, 0.05, 0xb9b39c);
    }
    o.variacao = 0.06; if (v === 2) { em(o, 0, 0.62, 0, 0, 0.3, 1.75, corpo); if (!L) for (var i = 0; i < 8; i++) K.bolha(o, -1.1 - acaso(i * 3) * 1.1, 0.06, (acaso(i * 7) - 0.5) * 1.8, 0.2 + acaso(i) * 0.12, 0.16, 0.18, 5, i % 2 ? 0x66564a : 0x4a3d36, 0.3, i); } else corpo();
  }, FERRO, function (v) { return [['c', v === 2 ? -0.3 : 0, 0, v === 2 ? 0.75 : 0.72, 0.9, -1, v === 2 ? 0.95 : 1.15, 'metal']]; });
  reg('monte-de-rejeito', 2, function (o, v, L) {
    o.variacao = L ? 0.1 : 0; if (L) { K.bolha(o, 0, -0.1, 0, 3.0, 1.85 + v * 0.5, 2.3, 7, 0x5a4c40, 0.22, 3 + v); K.bolha(o, 2.1, -0.1, 0.9, 1.6, 0.9, 1.4, 6, 0x665749, 0.25, 8 + v); return; }
    K.pedra(o, 0, -0.1, 0, 3.0, 1.7 + v * 0.5, 2.3, 13, 8, 0x6b5b4c, 0.34, 3 + v); K.pedra(o, 2.1, -0.1, 0.9, 1.6, 0.9, 1.4, 11, 6, 0x776655, 0.34, 8 + v); K.superficie(o, 0, 1.5); o.variacao = 0.1;
    for (var i = 0; i < 12; i++) K.bolha(o, -3.2 + acaso(i * 3 + v) * 6.8, 0.05, 1.6 + acaso(i * 7) * 1.6, 0.2 + acaso(i) * 0.2, 0.16, 0.2, 5, i % 2 ? 0x6d5d4e : 0x4d4138, 0.3, i);
  }, { tom: 0.2, escala: 0.5, umido: 0.4, corUmida: 0x3b3a30, forcaUmida: 0.5, oc: 0.4, forca: 0.7, chao: true }, function (v) { return [['c', 0, 0, 2.3, 1.7, -1, 0.9, 'terra'], ['c', 0, 0, 1.4, 1.0, 0.8, 1.55 + v * 0.45, 'terra'], ['c', 2.4, 0.9, 1.1, 0.9, -1, 0.65, 'terra']]; });
  reg('madeirame', 1, function (o, v, L) { // escoras cortadas para a galeria que ninguém mais vai escorar
    for (var f = 0, k = 0; f < 3; f++) for (var i = 0; i < 5 - f; i++, k++) cil(o, -1.7, 0.16 + f * 0.27, (i - (4 - f) / 2) * 0.33, 0.155, 0.15, 3.3 + acaso(k) * 0.3, L ? 4 : 7, k % 2 ? MAD : 0x6b5638, 'x', 3, 0, 0xa58a62); if (!L) for (i = -1; i <= 1; i += 2) for (f = -1; f <= 1; f += 2) barra(o, i * 1.2, -0.3, f * 0.95, i * 1.2, 0.95, f * 0.95, 0.08, 0.08, MAD2);
  }, MADEIRA, function () { return [['c', 0, 0, 1.75, 0.85, -1, 0.75, 'madeira']]; });
  reg('capacetes', 2, function (o, v, L) { // o cavalete onde o turno pendurava o capacete e a lamparina: 0 meio cheio, 1 quase vazio
    var i, s; for (s = -1; s <= 1; s += 2) { barra(o, s * 1.0, 0, 0.25, s * 1.0, 1.6, 0, 0.06, 0.06, MAD2); barra(o, s * 1.0, 0, -0.25, s * 1.0, 1.6, 0, 0.06, 0.06, MAD2); } for (i = 0; i < 2; i++) cl(o, -1.1, 1.05 + i * 0.5, -0.04, 1.1, 1.15 + i * 0.5, 0.04, MAD, 63); if (L) return;
    for (i = 0; i < 10; i++) { var x = -0.88 + (i % 5) * 0.44, y = 1.1 + Math.floor(i / 5) * 0.5; cl(o, x - 0.012, y - 0.02, 0.04, x + 0.012, y + 0.02, 0.13, ACO, 63); if (acaso(i * 3 + v * 17) > (v ? 0.8 : 0.45)) continue; em(o, x, y - 0.12, 0.17, 0.15, 0, (acaso(i) - 0.5) * 0.3, function () { K.torno(o, 'y', 8, [[0, 0, 0.02, 0.13, 0.165, i % 3 ? AMAR : BRANCO, 2], [0.08, 0, 0, 0.1, 0.12, i % 3 ? AMAR : BRANCO, 2], [0.13, 0, 0, 0.02, 0.02, i % 3 ? AMAR : BRANCO, 2]], { suave: 0.8, tampas: 2 }); cil(o, 0, 0.06, 0.12, 0.035, 0.03, 0.03, 7, 0xd8d3bc, 'z', 2); }); }
  }, MADEIRA, function () { return [['c', 0, 0, 1.05, 0.2, -1, 1.6, 'madeira']]; });

  // ── captação e casa de força: a máquina parada e a que não parou ────────────────────────────────
  function motor(o, x, y, z, r, c, cor, L) { var i; K.torno(o, 'x', L ? 7 : 12, [[x, z, y, r * 0.8, r * 0.8, cor, 2], [x + 0.08, z, y, r, r, cor, 2], [x + c - 0.08, z, y, r, r, cor, 2], [x + c, z, y, r * 0.8, r * 0.8, cor, 2]], { suave: 0.7, tampas: 3 }); if (!L) for (i = 0; i < 7; i++) cl(o, x + 0.14, y - r * 0.7 + i * r * 0.22, z + r * 0.78, x + c - 0.14, y - r * 0.66 + i * r * 0.22, z + r * 1.05, 0x3d6a8c, 63 - 32); }
  reg('grupo-de-bomba', 1, function (o, v, L) { // 3,6 m: base, motor azul, voluta e o tubo novo que sobe e sai pelo telhado
    var i; o.variacao = 0.03; cl(o, -1.9, 0, -0.7, 1.9, 0.28, 0.7, CONC, 63 - 8); cl(o, -1.75, 0.28, -0.5, 1.6, 0.36, 0.5, ACO2, 63); motor(o, -1.7, 0.86, 0, 0.44, 1.5, AZUL, L); cl(o, -1.2, 1.24, -0.16, -0.75, 1.46, 0.16, 0x274f70, 63); barra(o, -0.2, 0.86, 0, 0.35, 0.86, 0, 0.14, 0.14, ACO); cl(o, -0.14, 0.62, -0.26, 0.22, 1.14, 0.26, AMAR, 63);
    K.torno(o, 'x', L ? 8 : 14, [[0.32, 0, 0.86, 0.36, 0.36, 0x35658f, 2], [0.42, 0, 0.86, 0.56, 0.56, 0x35658f, 2], [0.78, 0, 0.86, 0.56, 0.56, 0x35658f, 2], [0.9, 0, 0.86, 0.3, 0.3, 0x35658f, 2]], { suave: 0.6, tampas: 3 }); galho(o, [[0.9, 0.86, 0, 0.24], [1.9, 0.86, 0, 0.24], [2.2, 0.7, 0, 0.24], [2.28, -0.1, 0, 0.24]], L ? 6 : 10, TUBO, { suave: 1 }); galho(o, [[0.6, 1.3, 0, 0.2], [0.6, 7.6, 0, 0.2]], L ? 6 : 10, TUBO, { suave: 1 }); if (L) return;
    cil(o, 1.0, 0.86, 0, 0.34, 0.34, 0.07, 12, 0x7f9095, 'x', 3); cil(o, 0.6, 1.6, 0, 0.29, 0.29, 0.07, 12, 0x7f9095, 'y', 3); cil(o, 0.6, 2.0, 0, 0.203, 0.203, 0.2, 10, FAIXA, 'y', 0); em(o, 1.45, 1.18, 0.02, 0, 0, 0, function () { cil(o, 0, -0.1, 0, 0.03, 0.03, 0.2, 6, ACO, 'y', 0); cil(o, 0, 0.14, -0.03, 0.12, 0.12, 0.06, 12, PRETO, 'z', 3, 0, 0xd0cdbb); barra(o, 0, 0.14, 0.035, 0.05, 0.2, 0.035, 0.015, 0.006, VERM); }); // o manômetro ainda marca pressão
    for (i = 0; i < 4; i++) cil(o, i & 1 ? 1.45 : -1.6, 0.36, i & 2 ? 0.42 : -0.42, 0.04, 0.04, 0.05, 6, ACO, 'y', 2); palavra(o, function (u, w, h) { return [-0.95 + u, w, 0.45 + h]; }, 'CMC', 0, 1.0, 0.16, 0.025, 0xc9cdc0, 0.01, F, 0);
  }, LISO, function () { return [['c', 0, 0, 1.95, 0.7, 0, 1.45, 'metal'], ['c', 2.1, 0, 0.35, 0.3, 0, 1.1, 'metal']]; }); Construcoes.movel('grupo-de-bomba', null, true);
  // Os matacões da serra: pedra redonda e gasta, meio enterrada, com musgo em cima. 0 paredão de 9 m, 1 dois grandes em pé, 2 roda de pedras baixas
  var PEDRAS = [[[-2.9, 0.9, 0.2, 2.6, 2.7, 2.1], [0.6, 1.5, -0.5, 3.0, 3.7, 2.4], [3.6, 0.5, 0.5, 2.1, 2.0, 1.9], [-0.9, 0.2, 1.7, 1.2, 1.0, 1.0], [2.0, 0.1, 2.0, 0.8, 0.7, 0.7]], [[-0.5, 1.7, -0.2, 2.3, 3.5, 2.0], [1.9, 0.7, 0.6, 1.6, 1.9, 1.4], [-1.9, 0.1, 1.4, 0.8, 0.7, 0.7]], [[0, 0.35, 0, 1.4, 1.0, 1.15], [2.0, 0.15, 0.6, 0.85, 0.65, 0.75], [-1.5, 0.1, 0.9, 0.65, 0.5, 0.55], [0.9, 0.05, 1.7, 0.45, 0.36, 0.4], [-0.5, 0.05, 1.8, 0.32, 0.26, 0.3]]];
  reg('matacoes', 3, function (o, v, L) {
    var i, k, m = K.rgb(0x5d6538), q; o.variacao = 0.05;
    PEDRAS[v].forEach(function (q, n) { if (L && n > (v ? 1 : 2)) return; var c = [0x7d7a70, 0x86827a, 0x716e66][n % 3], s = n * 7 + v * 3 + 2; if (L) K.bolha(o, q[0], q[1], q[2], q[3] * 0.94, q[4], q[5], 6, c, 0.2, s); else K.pedra(o, q[0], q[1], q[2], q[3], q[4], q[5], q[3] > 1.2 ? 15 : 9, q[3] > 1.2 ? 9 : 5, c, 0.34, s); }); if (L) K.suavizar(o, 0, 1.3); else K.superficie(o, 0, 2.5);
    for (i = 0; i < o.p.length; i += 3) { q = o.p[i + 1]; k = Math.min(0.8, Math.max(0, o.n[i + 1] / (L ? 1 : 2.5) - 0.4) * 1.3 * K.ruido(o.p[i] * 0.9, 1, o.p[i + 2] * 0.9)); o.c[i] += (m[0] - o.c[i]) * k; o.c[i + 1] += (m[1] - o.c[i + 1]) * k; o.c[i + 2] += (m[2] - o.c[i + 2]) * k; }
  }, { tom: 0.2, escala: 0.9, umido: 0.3, corUmida: 0x4a4634, forcaUmida: 0.5, oc: 0.7, forca: 0.55, chao: true }, function (v) { return PEDRAS[v].filter(function (q) { return q[3] > 0.7; }).map(function (q) { return ['o', q[0], q[2], Math.min(q[3], q[5]) * 0.92, -2, q[1] + q[4] * 0.8, 'pedra']; }); });
  reg('turbina', 2, function (o, v, L) { // o gerador deitado da usina, 4 m de altura contando a excitatriz: 0 fechado, 1 com a tampa aberta
    var i, C = 0x5f7a6b, D = 0x4a6156; o.variacao = 0.03; cil(o, 0, 0, 0, 2.15, 2.15, 0.5, L ? 10 : 18, CONC, 'y', 2); cil(o, 0, 0.5, 0, 1.75, 1.75, 1.35, L ? 10 : 18, C, 'y', 2); cil(o, 0, 1.85, 0, 1.85, 1.85, 0.16, L ? 10 : 18, D, 'y', 3); cil(o, 0, 2.01, 0, 0.95, 0.8, 0.75, L ? 8 : 14, C, 'y', 2); cil(o, 0, 2.76, 0, 0.42, 0.42, 0.4, L ? 6 : 10, ACO, 'y', 2); if (L) return;
    for (i = 0; i < 12; i++) { var a = i * PI / 6, c = Math.cos(a), s = Math.sin(a); cl(o, c * 1.78 - 0.07, 0.5, s * 1.78 - 0.07, c * 1.78 + 0.07, 1.85, s * 1.78 + 0.07, D, 63 - 8); cil(o, c * 1.6, 2.01, s * 1.6, 0.05, 0.05, 0.06, 6, ACO, 'y', 2); }
    cl(o, -0.6, 0.75, 1.68, 0.6, 1.6, 1.78, v ? 0x1f2624 : D, 63); if (v) em(o, 1.15, 0.62, 2.05, 0.2, -0.5, 0, function () { cl(o, -0.6, 0, -0.02, 0.6, 0.85, 0.02, D, 63); }); else escrito(o, 'G' + (v + 1), 0, 1.18, 1.782, 0.42, 0.07, 0xb9b8a4);
    for (i = 0; i < 26; i++) { a = i * 2 * PI / 26; barra(o, Math.cos(a) * 2.08, 0.5, Math.sin(a) * 2.08, Math.cos(a) * 2.08, i % 13 === 3 ? 0.5 : 1.45, Math.sin(a) * 2.08, 0.03, 0.03, AMAR); } var R = []; for (i = 0; i <= 26; i++) { a = i * 2 * PI / 26; R.push([Math.cos(a) * 2.08, 1.45, Math.sin(a) * 2.08, 0.025]); } galho(o, R, 4, AMAR);
  }, LISO, function () { return [['o', 0, 0, 2.15, 0, 2.7, 'metal']]; }); Construcoes.movel('turbina', null, true);
  mov('vestigio-da-marta', 1, null, function (o) { // o canto dela: as garrafas vazias em fila, a manta e o binóculo na janela
    var i; o.variacao = 0.06; for (i = 0; i < 9; i++) cil(o, -0.7 + i * 0.17, 0, -0.1 + (i % 2) * 0.05, 0.04, 0.036, 0.24, 7, i % 3 ? 0x8fb0b4 : 0x9fbcae, 'y', 0), cil(o, -0.7 + i * 0.17, 0.24, -0.1 + (i % 2) * 0.05, 0.036, 0.014, 0.05, 7, 0x9fbcae, 'y', 2);
    chanfrada(o, -0.5, 0, 0.25, 0.4, 0.14, 0.7, 0.05, 0x8a4f3c); cl(o, -0.505, 0.03, 0.4, 0.405, 0.145, 0.46, 0xc9b98a, 63 - 8);
  }, LISO, true);

  // ── por dentro ─────────────────────────────────────────────────────────────────────────────────
  // A loja virou estação: na frente, a sala de espera dos técnicos; atrás da parede de z = 8, Marta e o transmissor.
  Construcoes.arrumar('torre-de-radio', { presas: { 1: 1, 2: 1 }, fora: [['galao', 0.8, 0, -0.7, 0, 0]], dentro: function () { return [
    ['escrivaninha', 1.3, 1.2, 0], ['cadeira-simples', 1.3, 2.1, 2], ['arquivo', 0.45, 3.4, 1], ['arquivo', 0.45, 4.1, 1, 0, { v: 1, vazio: 1 }], ['mesa-simples', 3.2, 4.8, 0], ['cadeira-simples', 2.5, 5.4, 1], ['cama-campanha', 0.85, 6.6, 0, 0, { g: 0.05 }], ['prateleira', 7.68, 2.4, 3, 0, { v: 2 }], ['bancada-oficina', 7.45, 5.4, 3],
    ['vestigio-da-marta', 4.1, 7.5, 0, 0, { g: 0 }], ['quadro-campanha', 5.6, 1.6, 0, 0, { v: 0, g: 0.25 }], ['bacias', 2.2, 7.4, 0], ['papeis', 4.6, 3.2, 0], ['mural', 0.11, 5.2, 1, 0, { v: 1, y: 1.2 }],
    ['radio-mesa', 1.6, 11.4, 2, 0, { y: 0.76, g: 0 }], ['mesa-simples', 1.6, 11.4, 0], ['cortina-azul', 7.55, 10.9, 1, 0, { g: 0 }], ['lampiao', 2.6, 11.4, 0, 0, { y: 0.78, g: 0 }]]; } });
  function casa(id, n) { Construcoes.arrumar(id, { dentro: function (M) { return M.concat([
    [['capacetes', 4.6, 3.55, 2, 0, { v: 0, g: 0 }], ['bacias', 1.2, 1.0, 0], ['galoes', 4.4, 1.2, 0]], [['mala', 6.9, 2.6, 1, 0, { v: 1 }], ['roupas', 7.8, 6.4, 0], ['garrafas-contadas', 2.5, 0.12, 0, 0, { y: 1.3, g: 0 }]], [['colchonete', 3.6, 2.2, 0], ['colchonete', 4.8, 2.4, 0], ['bacias', 1.0, 6.4, 0]],
    [['mesa-posta', 2.2, 2.0, 0], ['cadeira', 1.2, 2.1, 1], ['cadeira', 3.4, 1.9, 3, 0, { v: 1 }]], [['calendario', 0.11, 2.6, 1, 0, { y: 1.5, g: 0 }], ['caixa-cmc', 4.2, 1.0, 0], ['botas', 5.0, 1.0, 0]], [['mesa-virada', 3.4, 2.4, 1], ['louca', 2.2, 3.1, 0], ['papeis', 4.2, 1.6, 0]]][n]); } }); }
  Construcoes.movel('capacetes', null, true); for (var c = 0; c < 6; c++) casa('mineiro-' + (c + 1), c);
  // O galpão da mina: vestiário do Turno C de um lado, compressor e madeira do outro.
  Construcoes.arrumar('mina-do-corisco', { arq: 'galpao-metal', dentro: function () { return [
    ['quadro-turno', 5.2, 7.2, 0, 0, { g: 0 }], ['armario-aco', 1.0, 15.6, 2], ['armario-aco', 2.3, 15.6, 2, 0, { v: 1, vazio: 1 }], ['armario-aco', 3.6, 15.6, 2], ['banco-vestiario', 2.3, 13.6, 0], ['capacetes', 9.4, 15.2, 2, 0, { v: 1, g: 0 }], ['capacetes', 12.2, 15.2, 2, 0, { v: 0, g: 0 }], ['prateleira', 0.33, 9.0, 1, 0, { v: 2 }], ['prateleira', 0.33, 11.0, 1, 0, { v: 2 }],
    ['palete-dentro', 12.6, 4.2, 0], ['palete-dentro', 12.6, 6.2, 0, 0, { v: 1 }], ['engradado-bomba', 9.6, 10.6, 0, 0, { v: 2, g: 0.2 }], ['tubos-novos', 14.2, 10.8, 0, 0, { v: 1, g: 0 }], ['bancada-oficina', 17.6, 15.4, 2], ['tambor', 19.2, 12.0, 0], ['tambor', 19.3, 11.2, 0], ['painel-eletrico', 19.66, 9.0, 3], ['caixote', 6.4, 11.4, 0], ['papeis', 7.6, 5.0, 0],
    ['escrivaninha', 18.2, 1.2, 0], ['cadeira-simples', 18.2, 2.2, 2], ['arquivo', 19.6, 3.0, 3], ['armario-aco', 17.0, 5.6, 2], ['mural', 16.11, 2.0, 1, 0, { v: 1, y: 1.2 }], ['luminaria', 5, 5, 0, 0, { y: 6, g: 0 }], ['luminaria', 13, 8, 0, 0, { y: 6, g: 0 }]]; } });
  Construcoes.arrumar('paiol-da-mina', { dentro: function () { return [['engradado-municao', 1.1, 1.6, 1, 0, { g: 0 }], ['engradado-municao', 1.1, 3.6, 1, 0, { v: 1, vazio: 1, g: 0.05 }], ['prateleira', 9.67, 2.6, 3, 0, { v: 2 }], ['caixote', 9.2, 5.0, 0], ['caixote', 1.0, 5.4, 0], ['mesa-simples', 5, 6.6, 0], ['madeirame', 3.0, 7.0, 0, 0, { g: 0 }], ['papeis', 6.4, 3.6, 0], ['lampada-vermelha', 5, 4.2, 0, 0, { y: 2.6, g: 0, acesa: 2.6 }],
    ['armacao-do-paiol', 5, 4, 0, 0, { g: 0 }], ['caixas-de-dinamite', 8.7, 6.95, 2, 0, { g: 0 }], ['caixas-de-dinamite', 7.35, 7.05, 2, 0, { v: 1, g: 0 }], ['caixas-de-dinamite', 8.6, 0.95, 0, 0, { v: 1, g: 0.06 }], ['baldes-de-areia', 2.7, 0.12, 0, 0, { g: 0 }], ['mapa-da-galeria', 5, 7.88, 2, 0, { y: 1.12, g: 0 }], ['aviso-do-paiol', 9.88, 4.3, 3, 0, { g: 0 }], ['aviso-do-paiol', 0.12, 4.6, 1, 0, { v: 1, g: 0 }]]; } }); Construcoes.movel('madeirame', null, true);
  // Os dois galpões trancados: os mesmos do Distrito, com os portões baixados e a casa de força fechada dos lados.
  (function () {
    var OF = Construcoes.oficina, C = OF.arquetipo('galpao-metal'), G = OF.arquetipo('galpao-usina'), livre = '+ + + + + + + + + + +', pl = ['+#+H+H+#+P+#+#+H+H+#+'], i;
    for (i = 0; i < 8; i++) { if (i) pl.push(livre); pl.push('#                   #'); } pl.push('+#+#+#+#+#+#+#+#+#+#+');
    Construcoes.registrar('galpao-captacao', Object.assign({}, C, { familia: 'galpao-metal', portaoDentro: 0x3f5560, plantas: [C.plantas[0].map(function (l) { return l.replace(/G/g, 'H'); })] }), { saque: 'saque-industrial' });
    Construcoes.registrar('galpao-da-forca', Object.assign({}, G, { familia: 'galpao-usina', portaoDentro: 0x5a463a, aberto: 0, plantas: [pl], cima: [G.cima[0], G.cima[1], '########', '########'], cobrir: function (X, T) { G.cobrir(X, T); OF.empenaMetal(X, T, 16, 7.5, 2.2, 0); OF.empenaMetal(X, T, 16, 7.5, 2.2, 1); } }), { saque: 'saque-industrial' });
  })();
  // A captação: duas bombas que ninguém desligou. A água sai pelos fundos.
  Construcoes.arrumar('captacao', { arq: 'galpao-captacao', dentro: function () { return [
    ['grupo-de-bomba', 4.6, 9.6, 0, 0, { g: 0 }], ['grupo-de-bomba', 10.6, 9.6, 0, 0, { g: 0 }], ['painel-eletrico', 0.34, 4.4, 1], ['painel-eletrico', 0.34, 5.8, 1], ['tambor', 14.8, 14.6, 0], ['tambor', 14.0, 15.0, 0], ['caixa-cmc', 13.0, 1.4, 0], ['caixa-cmc', 13.8, 2.2, 0, 0, { g: 0.4 }], ['engradado-bomba', 13.6, 5.8, 0, 0, { v: 2, g: 0.1 }], ['bacias', 8.0, 6.4, 0],
    ['prateleira', 0.33, 13.6, 1, 0, { v: 2 }], ['bancada-amostras', 18.6, 13.8, 3, 0, { g: 0 }], ['armario-remedios', 19.6, 11.0, 3], ['escrivaninha', 17.4, 1.2, 0, 0, { g: 0 }], ['cadeira-simples', 17.4, 2.2, 2], ['arquivo', 19.6, 2.8, 3], ['radio-mesa', 18.6, 0.6, 0, 0, { y: 0 }], ['mural', 16.11, 3.4, 1, 0, { v: 1, y: 1.2 }], ['luminaria', 5, 6, 0, 0, { y: 6, g: 0 }], ['luminaria', 12, 11, 0, 0, { y: 6, g: 0 }]]; } });
  // A casa de força: dois geradores parados, a galeria do óleo e o painel das comportas no fundo.
  Construcoes.arrumar('casa-de-forca', { arq: 'galpao-da-forca', dentro: function () { return [
    ['turbina', 5.2, 8.4, 0, 0, { g: 0 }], ['turbina', 14.6, 8.4, 0, 0, { v: 1, g: 0 }], ['painel-eletrico', 2.0, 15.65, 2], ['painel-eletrico', 3.4, 15.65, 2], ['painel-eletrico', 16.6, 15.65, 2], ['painel-eletrico', 18.0, 15.65, 2], ['prateleira', 0.33, 3.4, 1, 0, { v: 2 }], ['bancada-oficina', 0.5, 12.6, 1], ['tambor', 19.2, 2.0, 0], ['tambor', 19.3, 2.9, 0], ['tambor', 18.4, 1.6, 0], ['armario-aco', 19.7, 6.0, 3], ['caixote', 12.6, 1.4, 0], ['papeis', 9.8, 5.6, 0], ['cadeira-simples', 11.4, 13.6, 2], ['luminaria', 5, 4, 0, 0, { y: 7, g: 0 }], ['luminaria', 15, 12, 0, 0, { y: 7, g: 0 }]]; } });
})();
