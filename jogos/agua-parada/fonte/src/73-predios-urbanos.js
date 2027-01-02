// Prédios urbanos: tudo em que se entra em Santa Aurora e no Distrito Industrial. Três partes: a mobília
// que faltava (feita com `Malhas.kit`, como a de 36), a casca das cidades (parede de fora numa face, a de
// dentro em outra camada, andar por andar) e os arquétipos e usos, em dados como os da Vila.
//
// Plantas: as de 46-construcoes.js e mais estes caracteres de aresta:
//   W vitrine   Q porta de enrolar aberta   R porta de enrolar ao acaso   A portal sem folha   L janela larga
//   H portão fechado   espaço, na beirada do prédio: vão livre
// A parede de fora olha só para fora e a de dentro só para dentro: do alto de um andar não se vê nem se
// paga o outro lado, e a janela tem um vidro escuro de uma face, que da rua esconde o cômodo vazio.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, folha = K.folha, moldura = K.moldura, chanfrada = K.chanfrada, acaso1 = K.acaso, galho = K.galho;
  var FUNDO = 55, PAREDE = 23; // máscaras: sem a face de baixo; sem a de baixo e a de trás
  var MOVEL = { tom: 0.09, escala: 0.4, umido: 0.2, corUmida: 0x3d3528, forcaUmida: 0.4, oc: 0.26, forca: 0.7, chao: true };
  var ACO = { tom: 0.08, escala: 0.4, umido: 0.22, corUmida: COR.ferrugemEscura, forcaUmida: 0.4, ferrugem: 0.24, oc: 0.26, forca: 0.7, chao: true };
  var PANO = { tom: 0.12, escala: 0.3, oc: 0.2, forca: 0.6, chao: true };
  var M1 = 0x7a6144, M2 = 0x5c4730, M3 = 0x8f7552, CINZA = 0x7f8784, CINZA2 = 0x5d6564, ESMALTE = 0xbdbcb0, PRETO = 0x232527, INOX = 0x9aa3a4, FORMICA = 0xa9a08a;

  K.feitoDe(8.5, [ESMALTE, INOX, FORMICA, 0xb8b4a4, 0xa8a494, 0xb5b3a6, 0xbdbbae, 0x9c9a88, 0xa8a48e, 0x7c8178, 0x8d918c, 0x4d5a55, 0x5b6a64, 0x59707c]);
  K.feitoDe(10, [0x5f7060, 0x7a5a50, 0x86645a, 0x6b7d6b, 0xa39c86, 0xb5b09e, 0x6f7f86, 0x64737a, 0x7a6a78, 0x5f7480, 0x9a8a6a, 0x8a5a4c, 0x6a7a60]);
  // móvel(id, variações, guarda, fazer, acabamento, semCorpo): registra a malha e diz à montagem como tratá-la
  function movel(id, n, guarda, fazer, acab, semCorpo) { K.registrar(id, n, fazer, acab); Construcoes.movel(id, guarda, semCorpo); }
  function pernas(o, x, z, y1, l, cor) { for (var i = 0; i < 4; i++) { var a = (i & 1 ? 1 : -1) * x, b = (i & 2 ? 1 : -1) * z; cl(o, a - l, 0, b - l, a + l, y1, b + l, cor, 1 + 2 + 16 + 32); } }
  // mercadoria numa prateleira de x0 a x1: caixas e latas de tamanhos sortidos, com falhas de quem levou
  function mercadoria(o, x0, x1, y, z, fundo, sem, cores, cheio, alto) {
    var x = x0, k = sem * 13;
    while (x < x1 - 0.08) {
      var w = 0.12 + acaso1(++k) * 0.2, h = (alto || 0.3) * (0.45 + acaso1(k + 50) * 0.5); if (x + w > x1) w = x1 - x;
      if (acaso1(k + 90) < cheio) cl(o, x + 0.01, y, z - fundo * 0.5, x + w - 0.01, y + h, z + fundo * (0.3 + acaso1(k + 7) * 0.2), cores[Math.floor(acaso1(k + 33) * cores.length)], 4 + 16 + (acaso1(k + 3) < 0.5 ? 1 : 2));
      x += w + (acaso1(k + 21) < 0.25 ? 0.14 : 0.01);
    }
  }
  var CORES_M = { mercado: [0x9a5a3c, 0xb59a58, 0x6d7f5c, 0x8f4a40, 0xb8ae92, 0x5f7a88], ferragem: [0x6b5a44, 0x8a6a3c, 0x59626a, 0x9a5a34, 0x4d5148], remedio: [0xc2c0b2, 0x9db3ac, 0xb8a58c, 0x7f98a5, 0xa86a5c], livro: [0x6e4438, 0x4d5b4c, 0x4b5a6b, 0x8a7448, 0x5c4a3c, 0x9a8f78], pano: [0x7a6a78, 0x5f7480, 0x9a8a6a, 0x8a5a4c, 0x6a7a60] };
  // Prateleira de parede: 2k fechada, 2k + 1 revirada. k: 0 mercado, 1 ferragem, 2 remédio, 3 livro e papel, 4 roupa
  movel('prateleira', 10, ['estante', 1], function (o, v) {
    var vazia = v % 2, que = ['mercado', 'ferragem', 'remedio', 'livro', 'pano'][v >> 1], mad = que === 'livro' || que === 'pano', A = mad ? M1 : CINZA, B = mad ? M2 : CINZA2, i, n = 4, H = 1.95;
    cl(o, -0.8, 0, -0.2, -0.76, H, 0.18, B, 1 + 2 + 4 + 16); cl(o, 0.76, 0, -0.2, 0.8, H, 0.18, B, 1 + 2 + 4 + 16);
    folha(o, [-0.76, 0.1, -0.19, 0.76, 0.1, -0.19, 0.76, H, -0.19, -0.76, H, -0.19], mad ? 0x4a3a28 : 0x4d5250, 0, 0, 1);
    for (i = 0; i < n; i++) { var y = 0.12 + i * 0.46, cai = vazia && i === 2; if (cai) { folha(o, [-0.76, y, 0.17, 0.76, y - 0.38, 0.17, 0.76, y - 0.38, -0.18, -0.76, y, -0.18], A, 0, 1, 0); folha(o, [-0.76, y - 0.03, 0.17, 0.76, y - 0.41, 0.17, 0.76, y - 0.38, 0.17, -0.76, y, 0.17], B, 0, 0, 1); continue; } cl(o, -0.76, y - 0.03, -0.18, 0.76, y, 0.17, A, 4 + 16); mercadoria(o, -0.72, 0.72, y, -0.04, 0.3, i + v * 5, CORES_M[que], vazia ? 0.12 : [0.75, 0.5, 0.7, 0.45][i], que === 'livro' ? 0.36 : 0.4); }
    cl(o, -0.8, H, -0.2, 0.8, H + 0.05, 0.2, B, 4 + 16 + 1 + 2);
  }, MOVEL);
  // Gôndola de mercado, com dois lados (2 m ao longo de X)
  movel('gondola', 2, ['estante', 1], function (o, v) {
    var i, s, H = 1.45;
    cl(o, -1, 0, -0.4, 1, 0.14, 0.4, CINZA2, 1 + 2 + 16 + 32); cl(o, -1, 0.14, -0.03, 1, H, 0.03, 0x878d86, 16 + 32 + 4);
    for (s = -1; s <= 1; s += 2) { cl(o, s * 1 - 0.025, 0, -0.3, s * 1 + 0.025, H + 0.04, 0.3, CINZA2, 1 + 2 + 4); for (i = 0; i < 3; i++) { var y = 0.16 + i * 0.43, f = i ? 0.33 : 0.4; if (v && i === 1 && s > 0) continue; cl(o, -0.97, y - 0.02, s > 0 ? 0.03 : -f, 0.97, y, s > 0 ? f : -0.03, ESMALTE, 4 + (s > 0 ? 16 : 32)); K.transformar(o, 0, 0, 0, 0, s > 0 ? 0 : Math.PI, 0); mercadoria(o, -0.93, 0.93, y, 0.17, 0.3, i * 3 + s + v * 11, CORES_M.mercado, v ? 0.1 : 0.36, 0.36); K.semTransformar(o); } }
    if (v) { cil(o, -0.3, 0.05, 0.62, 0.05, 0.05, 0.12, 6, 0x9a5a3c, 'x', 3); cl(o, 0.3, 0, 0.5, 0.55, 0.14, 0.62, 0xb59a58, FUNDO); }
  }, ACO);
  movel('freezer', 2, ['geladeira', 1], function (o, v) {
    cl(o, -0.8, 0.08, -0.35, 0.8, 0.86, 0.35, ESMALTE, 1 + 2 + 16 + 32); cl(o, -0.74, 0, -0.3, 0.74, 0.08, 0.3, PRETO, 1 + 2 + 16 + 32); cl(o, -0.8, 0.3, 0.351, 0.8, 0.42, 0.355, 0x6f8a94, 16);
    folha(o, [-0.74, 0.7, -0.3, 0.74, 0.7, -0.3, 0.74, 0.7, 0.3, -0.74, 0.7, 0.3], 0x3a4244, 0, 1, 0);
    if (v) { K.folhaDupla(o, [-0.8, 0.88, -0.33, 0, 0.88, -0.33, 0, 1.5, -0.42, -0.8, 1.5, -0.42], ESMALTE, 0, 0, 1); cl(o, 0.02, 0.86, -0.35, 0.8, 0.92, 0.35, ESMALTE, FUNDO); } else for (var i = 0; i < 2; i++) { cl(o, -0.8 + i * 0.81, 0.86, -0.35, -0.01 + i * 0.81, 0.92, 0.35, i ? 0xb2b2a6 : ESMALTE, FUNDO); cl(o, -0.5 + i * 0.81, 0.88, 0.35, -0.3 + i * 0.81, 0.9, 0.38, CINZA2, 4 + 16); }
  }, ACO);
  // Geladeira de bebida com porta de vidro
  movel('expositor', 2, ['geladeira', 1], function (o, v) {
    cl(o, -0.38, 0, -0.33, 0.38, 1.95, 0.3, 0x8f3f38, 1 + 2 + 4 + 32); cl(o, -0.38, 1.62, 0.3, 0.38, 1.95, 0.32, 0xb8b09a, 16); cl(o, -0.38, 0, 0.3, 0.38, 0.2, 0.32, PRETO, 16);
    folha(o, [-0.34, 0.2, -0.2, 0.34, 0.2, -0.2, 0.34, 1.62, -0.2, -0.34, 1.62, -0.2], 0x6f7f82, 0, 0, 1); for (var i = 0; i < 4; i++) { var y = 0.24 + i * 0.35; cl(o, -0.34, y - 0.02, -0.2, 0.34, y, 0.24, INOX, 4 + 16); for (var j = 0; j < 4; j++) if (acaso1(i * 5 + j + v * 31) < (v ? 0.16 : 0.62)) cil(o, -0.24 + j * 0.16, y, 0.1, 0.035, 0.03, 0.2, 5, [0x5e6b52, 0x7d4a3c, 0x8a8f86][(i + j) % 3], 'y', 2); }
    if (v) { K.folhaDupla(o, [0.38, 0.2, 0.31, 0.62, 0.2, 0.9, 0.62, 1.62, 0.9, 0.38, 1.62, 0.31], 0x5d757c, 1, 0, 0.3); } else { cl(o, -0.38, 0.2, 0.28, -0.33, 1.62, 0.32, CINZA2, 16 + 1); cl(o, 0.33, 0.2, 0.28, 0.38, 1.62, 0.32, CINZA2, 16 + 2); folha(o, [-0.33, 1.2, 0.31, 0.05, 1.62, 0.31, -0.12, 1.62, 0.31, -0.33, 1.42, 0.31], 0x9db0b2, 0, 0, 1); }
  }, ACO);
  function registradora(o, x, y, z) { K.perfil(o, [z - 0.2, y, z + 0.2, y, z + 0.2, y + 0.1, z + 0.02, y + 0.2, z - 0.2, y + 0.22], x - 0.2, x + 0.2, 'x', 0x5a5f5c); cl(o, x - 0.12, y + 0.22, z - 0.16, x + 0.12, y + 0.34, z - 0.1, PRETO, FUNDO); folha(o, [x - 0.1, y + 0.24, z - 0.098, x + 0.1, y + 0.24, z - 0.098, x + 0.1, y + 0.32, z - 0.098, x - 0.1, y + 0.32, z - 0.098], 0x59705f, 0, 0, 1); }
  // Caixa de mercado: esteira ao longo de X e a registradora na ponta; revirado: gaveta arrancada
  movel('caixa-mercado', 2, ['balcao', 1], function (o, v) {
    cl(o, -1, 0, -0.32, 1, 0.8, 0.32, 0x8f8a78, 1 + 2 + 16 + 32); cl(o, -1.02, 0.8, -0.34, 1.02, 0.86, 0.34, CINZA2, FUNDO); cl(o, -0.95, 0.86, -0.24, 0.3, 0.865, 0.24, PRETO, 4); cl(o, -1, 0.3, 0.321, 1, 0.5, 0.325, 0x9a4a3c, 16);
    registradora(o, 0.66, 0.86, 0); if (v) { cl(o, 0.5, 0.02, 0.5, 0.9, 0.12, 0.85, 0x4a4f4c, FUNDO); folha(o, [0.1, 0.012, 0.6, 0.4, 0.012, 0.5, 0.45, 0.012, 0.72, 0.16, 0.012, 0.8], 0xb5ae92, 0, 1, 0); } else { cil(o, -0.5, 0.866, 0.05, 0.045, 0.045, 0.12, 6, 0x9a5a3c, 'y', 2); cl(o, -0.3, 0.866, -0.1, -0.12, 1.06, 0.0, 0xb59a58, FUNDO); }
    barra(o, 0.98, 0.8, -0.28, 0.98, 1.7, -0.28, 0.04, 0.04, CINZA2); cl(o, 0.84, 1.7, -0.3, 1.12, 1.92, -0.26, 0xb8b09a, 63);
  }, ACO);
  movel('registradora', 1, null, function (o) { registradora(o, 0, 0, 0); }, ACO, true);
  // Balcão com vitrine curva (açougue, padaria): 2 m ao longo de X, freguês em +Z
  movel('vitrine-balcao', 2, ['balcao', 1], function (o, v) {
    cl(o, -1, 0, -0.35, 1, 0.62, 0.35, ESMALTE, 1 + 2 + 16 + 32); cl(o, -1, 0.12, 0.351, 1, 0.24, 0.355, 0x6f8a94, 16); folha(o, [-0.97, 0.63, -0.33, 0.97, 0.63, -0.33, 0.97, 0.63, 0.33, -0.97, 0.63, 0.33], 0xa8adaa, 0, 1, 0);
    cl(o, -1, 1.14, -0.35, 1, 1.18, 0.12, INOX, 63); for (var s = -1; s <= 1; s += 2) K.perfil(o, [-0.35, 0.62, 0.35, 0.62, 0.3, 0.92, 0.12, 1.14, -0.35, 1.14], s * 0.985 - 0.015, s * 0.985 + 0.015, 'x', 0x7f9296);
    if (!v) K.folhaDupla(o, [-0.97, 0.62, 0.35, 0.97, 0.62, 0.35, 0.97, 0.68, 0.34, -0.97, 0.68, 0.34], 0x8ba1a4, 0, 0.2, 1); else { K.folhaDupla(o, [-0.97, 0.62, 0.35, -0.3, 0.62, 0.35, -0.97, 1.05, 0.2], 0x8ba1a4, 0, 0.3, 1); folha(o, [0.2, 0.01, 0.5, 0.42, 0.01, 0.45, 0.35, 0.01, 0.62], 0x9db0b2, 0, 1, 0); }
    for (var i = 0; i < 4; i++) cl(o, -0.88 + i * 0.46, 0.63, -0.2, -0.52 + i * 0.46, 0.66 + (v || i === 2 ? 0 : 0.05), 0.2, i % 2 ? 0x8d9290 : 0xb5ae98, FUNDO);
  }, ACO);
  movel('arquivo', 2, ['comoda', 1], function (o, v) {
    cl(o, -0.24, 0, -0.3, 0.24, 1.34, 0.28, CINZA, PAREDE); for (var i = 0; i < 4; i++) { var y = 0.05 + i * 0.325, a = v && (i === 1 || i === 3), z = a ? 0.62 : 0.3; if (a) { cl(o, -0.21, y, 0.28, 0.21, y + 0.2, z, CINZA2, 1 + 2); folha(o, [-0.2, y + 0.16, 0.3, 0.2, y + 0.16, 0.3, 0.2, y + 0.16, z, -0.2, y + 0.16, z], 0xb0a88e, 0, 1, 0); } cl(o, -0.225, y, z - 0.02, 0.225, y + 0.305, z, 0x8b9390, a ? 63 : 16 + 4); cl(o, -0.06, y + 0.17, z, 0.06, y + 0.2, z + 0.02, PRETO, 16 + 4); }
  }, ACO);
  movel('escrivaninha', 2, ['comoda', 1], function (o, v) {
    cl(o, -0.7, 0.72, -0.35, 0.7, 0.76, 0.35, M3, 63); cl(o, 0.28, 0.12, -0.32, 0.68, 0.72, 0.3, CINZA2, 1 + 2 + 32); cl(o, -0.68, 0, -0.32, -0.64, 0.72, 0.32, CINZA2, 1 + 2 + 16 + 32); cl(o, -0.64, 0.3, -0.32, 0.28, 0.72, -0.29, CINZA, 16 + 32);
    for (var i = 0; i < 3; i++) { var y = 0.14 + i * 0.19, z = v && i === 2 ? 0.58 : 0.32; if (z > 0.4) cl(o, 0.31, y, 0.3, 0.65, y + 0.13, z, CINZA2, 1 + 2 + 4); cl(o, 0.29, y, z - 0.02, 0.67, y + 0.17, z, CINZA, 16 + 4); }
    folha(o, [-0.45, 0.763, -0.05, -0.18, 0.763, -0.1, -0.13, 0.763, 0.18, -0.4, 0.763, 0.22], 0xb9b39c, 0, 1, 0); if (!v) { cil(o, 0.2, 0.76, -0.12, 0.04, 0.045, 0.1, 6, 0x7d4a3c, 'y', 2); cl(o, 0.36, 0.76, -0.2, 0.6, 0.86, 0.1, 0x8f8a74, FUNDO); } else cl(o, -0.5, 0, 0.5, -0.2, 0.05, 0.72, 0xa9a28a, FUNDO);
  }, MOVEL);
  movel('computador', 1, null, function (o) { K.perfil(o, [-0.22, 0.06, 0.16, 0.04, 0.18, 0.4, -0.02, 0.4, -0.22, 0.32], -0.2, 0.2, 'x', 0xa39c86); folha(o, [-0.16, 0.09, 0.176, 0.16, 0.09, 0.176, 0.16, 0.35, 0.183, -0.16, 0.35, 0.183], 0x1d2426, 0, 0, 1); cl(o, -0.15, 0, -0.14, 0.15, 0.05, 0.12, 0x8d8772, FUNDO); K.perfil(o, [0.26, 0, 0.42, 0, 0.42, 0.015, 0.26, 0.035], -0.22, 0.22, 'x', 0x969078); }, MOVEL, true);
  movel('cadeiras-espera', 1, null, function (o) {
    vara(o, -0.85, 0.36, 0, 0.85, 0.36, 0, 0.06, 0.06, PRETO); for (var s = -1; s <= 1; s += 2) { cl(o, s * 0.6 - 0.025, 0, -0.25, s * 0.6 + 0.025, 0.05, 0.25, PRETO, FUNDO); vara(o, s * 0.6, 0.04, 0, s * 0.6, 0.36, 0, 0.05, 0.05, PRETO); }
    for (var i = -1; i <= 1; i++) { var c = i === 1 ? 0x8a5a3c : 0x5f7480; K.folhaDupla(o, [i * 0.58 - 0.25, 0.42, 0.24, i * 0.58 + 0.25, 0.42, 0.24, i * 0.58 + 0.24, 0.4, -0.18, i * 0.58 - 0.24, 0.4, -0.18], c, 0, 1, 0); K.folhaDupla(o, [i * 0.58 - 0.24, 0.4, -0.18, i * 0.58 + 0.24, 0.4, -0.18, i * 0.58 + 0.22, 0.84, -0.3, i * 0.58 - 0.22, 0.84, -0.3], c, 0, 0.2, 1); }
  }, ACO);
  function vara(o, x0, y0, z0, x1, y1, z1, e, f, cor) { galho(o, [[x0, y0, z0, e * 0.6], [x1, y1, z1, e * 0.6]], 3, cor); }
  function colchaoAlto(o, y, z0, z1, l, cor) { cl(o, -l, y, z0, l, y + 0.14, z1, cor, 63 - 8); cl(o, -l * 0.6, y + 0.13, z0 + 0.06, l * 0.6, y + 0.22, z0 + 0.38, 0xc6c3b4, 63 - 8); }
  movel('cama-hospital', 2, null, function (o, v) { // 0 desfeita, 1 com as correias de segurar gente
    var s; for (s = -1; s <= 1; s += 2) { vara(o, s * 0.42, 0, -0.96, s * 0.42, 0.5, -0.96, 0.04, 0.04, INOX); vara(o, s * 0.42, 0, 0.96, s * 0.42, 0.5, 0.96, 0.04, 0.04, INOX); cl(o, s * 0.46 - 0.015, 0.66, -0.55, s * 0.46 + 0.015, 0.84, 0.35, INOX, 1 + 2 + 4); cl(o, -0.46, 0.42, s * 0.98 - 0.02, 0.46, s < 0 ? 1.0 : 0.8, s * 0.98 + 0.02, 0xb5b8ae, 63 - 8); }
    cl(o, -0.44, 0.44, -0.96, 0.44, 0.52, 0.96, CINZA2, 1 + 2); colchaoAlto(o, 0.52, -0.95, 0.94, 0.44, 0xb9c0ba);
    folha(o, [-0.445, 0.665, 0.05, 0.445, 0.67, -0.1, 0.445, 0.67, 0.93, -0.445, 0.665, 0.93], 0x7f9d99, 0, 1, 0); K.folhaDupla(o, [0.45, 0.67, -0.1, 0.5, 0.25, -0.05, 0.5, 0.2, 0.7, 0.45, 0.67, 0.9], 0x7f9d99, 1, 0.2, 0);
    if (v) for (s = 0; s < 2; s++) cl(o, -0.47, 0.6, -0.2 + s * 0.6, 0.47, 0.685, -0.12 + s * 0.6, 0x6b4a34, 1 + 2 + 4);
  }, ACO);
  movel('maca', 2, null, function (o, v) { // 0 de pé, 1 tombada
    if (v) K.transformar(o, 0, 0.32, 0, 0, 0, Math.PI / 2 - 0.12); var s, t;
    for (s = -1; s <= 1; s += 2) { vara(o, s * 0.28, 0.72, -0.9, s * 0.28, 0.72, 0.9, 0.035, 0.035, INOX); vara(o, s * 0.28, 0.7, -0.7, s * 0.26, 0.1, 0.55, 0.03, 0.03, INOX); vara(o, s * 0.28, 0.7, 0.7, s * 0.26, 0.1, -0.55, 0.03, 0.03, INOX); for (t = -1; t <= 1; t += 2) cl(o, s * 0.26 - 0.025, 0, t * 0.55 - 0.06, s * 0.26 + 0.025, 0.13, t * 0.55 + 0.06, PRETO, 1 + 2 + 16 + 32); }
    chanfrada(o, -0.29, 0.73, -0.92, 0.29, 0.82, 0.92, 0.03, 0x5d6f6c); folha(o, [-0.28, 0.825, -0.3, 0.28, 0.825, -0.42, 0.28, 0.825, 0.6, -0.28, 0.825, 0.75], 0xb6b9ae, 0, 1, 0); K.semTransformar(o);
  }, ACO);
  movel('soro', 1, null, function (o) { vara(o, 0, 0.05, 0, 0, 1.85, 0, 0.025, 0.025, INOX); vara(o, -0.14, 1.85, 0, 0.14, 1.85, 0, 0.02, 0.02, INOX); for (var i = 0; i < 3; i++) vara(o, 0, 0.09, 0, Math.cos(i * 2.1) * 0.24, 0.03, Math.sin(i * 2.1) * 0.24, 0.025, 0.02, CINZA2); K.folhaDupla(o, [0.07, 1.5, 0, 0.19, 1.5, 0, 0.19, 1.8, 0, 0.07, 1.8, 0], 0xaebdb8, 0, 0, 1); K.folhaDupla(o, [0.125, 1.5, 0, 0.135, 1.5, 0, 0.1, 0.8, 0.12, 0.09, 0.8, 0.12], 0xaebdb8, 0, 0, 1); }, ACO, true);
  movel('biombo', 1, null, function (o) { for (var i = 0; i < 3; i++) { var x0 = -0.9 + i * 0.6, z0 = i % 2 ? 0.14 : -0.14, z1 = -z0; K.folhaDupla(o, [x0 + 0.02, 0.25, z0, x0 + 0.58, 0.25, z1, x0 + 0.58, 1.7, z1, x0 + 0.02, 1.7, z0], i === 1 ? 0x93aaa3 : 0xa3b5ac, z0, 0, 1); vara(o, x0, 0, z0, x0, 1.75, z0, 0.03, 0.03, INOX); } vara(o, 0.9, 0, 0.14, 0.9, 1.75, 0.14, 0.03, 0.03, INOX); }, ACO);
  movel('armario-aco', 2, ['armario', 1], function (o, v) { // três portas de vestiário
    cl(o, -0.6, 0, -0.24, 0.6, 1.85, v ? -0.2 : 0.22, CINZA2, v ? 1 + 2 + 4 + 16 : 1 + 2 + 4); if (v) for (var q = -1; q <= 2; q++) cl(o, -0.21 + q * 0.4 - 0.01 - 0.18, 0, -0.2, -0.21 + q * 0.4 + 0.01 - 0.18, 1.85, 0.22, CINZA2, 1 + 2 + 16);
    for (var i = 0; i < 3; i++) { var x = -0.59 + i * 0.4, c = [0x6f8288, 0x788b90, 0x6a7c82][i]; if (v && i !== 1) { K.folhaDupla(o, [x, 0.04, 0.22, x + 0.1, 0.04, 0.58, x + 0.1, 1.82, 0.58, x, 1.82, 0.22], c, 1, 0, 0); cl(o, x + 0.01, 1.4, -0.2, x + 0.37, 1.42, 0.2, CINZA, 4 + 16); } else { cl(o, x, 0.04, 0.2, x + 0.38, 1.82, 0.235, c, 16 + 1 + 2 + 4); for (var j = 0; j < 3; j++) cl(o, x + 0.09, 1.58 + j * 0.06, 0.236, x + 0.29, 1.6 + j * 0.06, 0.238, PRETO, 16); cl(o, x + 0.31, 0.95, 0.236, x + 0.34, 1.07, 0.255, PRETO, 16 + 1 + 2); } }
    if (v) folha(o, [-0.5, 0.01, 0.4, -0.1, 0.01, 0.5, -0.15, 0.01, 0.85, -0.45, 0.01, 0.75], 0x6a6a58, 0, 1, 0);
  }, ACO);
  movel('armario-remedios', 2, ['armario', 1], function (o, v) {
    cl(o, -0.45, 0.1, -0.2, 0.45, 1.8, 0.18, ESMALTE, 1 + 2 + 4); pernas(o, 0.41, 0.16, 0.1, 0.02, INOX); folha(o, [-0.42, 0.12, -0.18, 0.42, 0.12, -0.18, 0.42, 1.76, -0.18, -0.42, 1.76, -0.18], 0x8f9a98, 0, 0, 1); cl(o, -0.45, 0.1, 0.16, 0.45, 0.66, 0.2, ESMALTE, 16 + 4);
    for (var i = 0; i < 3; i++) { cl(o, -0.42, 0.7 + i * 0.36, -0.18, 0.42, 0.715 + i * 0.36, 0.15, 0x9fb0ae, 4 + 16); mercadoria(o, -0.4, 0.4, 0.716 + i * 0.36, -0.02, 0.2, i + 40 + v * 9, CORES_M.remedio, v ? 0.12 : 0.6, 0.22); }
    if (v) K.folhaDupla(o, [0.45, 0.68, 0.18, 0.6, 0.68, 0.56, 0.6, 1.78, 0.56, 0.45, 1.78, 0.18], 0x9db0b0, 1, 0, 0.3); else { cl(o, -0.02, 0.68, 0.16, 0.02, 1.78, 0.2, ESMALTE, 16); folha(o, [-0.42, 1.4, 0.18, -0.1, 1.76, 0.18, -0.25, 1.76, 0.18, -0.42, 1.58, 0.18], 0xa9bcbc, 0, 0, 1); }
  }, ACO);
  movel('bancada-lab', 2, ['balcao', 1], function (o, v) { // 2 m ao longo de X
    cl(o, -1, 0.05, -0.32, 1, 0.84, 0.3, 0x8f988f, 1 + 2 + 16 + 32); cl(o, -1.02, 0.84, -0.35, 1.02, 0.9, 0.35, 0x3c4446, FUNDO); for (var i = 0; i < 4; i++) { cl(o, -0.98 + i * 0.5, 0.1, 0.3, -0.52 + i * 0.5, 0.8, v && i === 2 ? 0.31 : 0.315, v && i === 2 ? 0x23282a : 0xa5aea2, 16); cl(o, -0.8 + i * 0.5, 0.72, 0.316, -0.7 + i * 0.5, 0.75, 0.33, PRETO, 16 + 4); }
    cil(o, -0.7, 0.9, 0, 0.09, 0.02, 0.2, 7, 0x8fa8a4, 'y', 0); cil(o, -0.45, 0.9, 0.08, 0.035, 0.035, 0.18, 6, 0x6f8a62, 'y', 2); if (v) { cil(o, 0.0, 0.94, 0.05, 0.035, 0.035, 0.2, 6, 0x9db0b0, 'x', 3); return; }
    cl(o, 0.0, 0.9, -0.12, 0.5, 0.94, 0.02, M1, FUNDO); for (i = 0; i < 5; i++) cil(o, 0.05 + i * 0.1, 0.92, -0.05, 0.018, 0.018, 0.16, 5, [0x7a5a3c, 0x9db0b0, 0x7a5a3c, 0x6f8a62, 0x9db0b0][i], 'y', 2);
    cl(o, 0.66, 0.9, -0.14, 0.86, 0.94, 0.12, PRETO, FUNDO); barra(o, 0.76, 0.94, -0.1, 0.76, 1.2, -0.08, 0.05, 0.05, 0xb5b3a5); barra(o, 0.76, 1.24, 0.02, 0.76, 1.02, -0.02, 0.06, 0.06, PRETO); cl(o, 0.68, 1.0, -0.06, 0.84, 1.02, 0.1, PRETO, 63); // microscópio
  }, ACO);
  movel('bancada-oficina', 2, ['balcao', 1], function (o, v) {
    cl(o, -0.95, 0.78, -0.36, 0.95, 0.86, 0.36, M2, 63); pernas(o, 0.88, 0.3, 0.78, 0.045, CINZA2); cl(o, -0.88, 0.22, -0.32, 0.88, 0.26, 0.3, M1, 4 + 16); cl(o, -0.95, 0.95, -0.36, 0.95, 1.75, -0.33, 0x6b5a42, 16 + 4 + 1 + 2);
    for (var i = 0; i < 6; i++) if (!v || i % 3 === 0) { var x = -0.8 + i * 0.3; barra(o, x, 1.1, -0.32, x, 1.5, -0.32, 0.035, 0.02, INOX); cl(o, x - 0.05, 1.46, -0.33, x + 0.05, 1.56, -0.3, i % 2 ? 0x9a5a34 : CINZA2, 16 + 1 + 2); }
    cl(o, 0.5, 0.86, 0.1, 0.78, 0.92, 0.32, 0x4a5a62, FUNDO); cl(o, 0.52, 0.92, 0.14, 0.62, 1.05, 0.28, 0x4a5a62, FUNDO); cl(o, 0.66, 0.92, 0.14, 0.76, 1.05, 0.28, 0x4a5a62, FUNDO); barra(o, 0.76, 0.98, 0.21, 0.96, 0.98, 0.21, 0.03, 0.03, INOX);
    if (!v) { cl(o, -0.8, 0.26, -0.2, -0.3, 0.55, 0.2, 0x8a4a34, FUNDO); cl(o, -0.65, 0.86, -0.1, -0.25, 1.02, 0.14, 0x9a4a38, FUNDO); } else cl(o, -0.5, 0.0, 0.5, -0.1, 0.16, 0.74, 0x9a4a38, FUNDO);
  }, MOVEL);
  movel('torno-mecanico', 1, null, function (o) {
    cl(o, -1.05, 0, -0.32, -0.4, 0.75, 0.32, 0x55685c, FUNDO); cl(o, 0.6, 0, -0.32, 1.05, 0.75, 0.32, 0x55685c, FUNDO); cl(o, -1.1, 0.75, -0.3, 1.1, 0.9, 0.3, CINZA2, 63); chanfrada(o, -1.1, 0.9, -0.3, -0.45, 1.42, 0.28, 0.05, 0x5f7466); cil(o, -0.45, 1.16, 0, 0.17, 0.17, 0.12, 8, INOX, 'x', 2); cil(o, -0.33, 1.16, 0, 0.05, 0.05, 0.9, 6, 0x8a8f8e, 'x', 0);
    chanfrada(o, 0.62, 0.9, -0.16, 1.0, 1.28, 0.16, 0.04, 0x5f7466); cl(o, 0.0, 0.9, -0.2, 0.3, 1.06, 0.38, CINZA2, 63); cil(o, 0.15, 0.98, 0.38, 0.1, 0.1, 0.03, 8, INOX, 'z', 2); for (var i = 0; i < 3; i++) cl(o, -0.98 + i * 0.16, 1.18, 0.281, -0.9 + i * 0.16, 1.26, 0.3, [0x9a3a30, PRETO, 0xb89a45][i], 16 + 4 + 1 + 2);
  }, ACO);
  movel('prensa', 1, null, function (o) {
    cl(o, -0.6, 0, -0.5, 0.6, 0.7, 0.5, 0x57675f, FUNDO); cl(o, -0.6, 0.7, -0.5, 0.6, 2.7, -0.12, 0x62756a, 63); cl(o, -0.6, 2.0, -0.12, 0.6, 2.75, 0.45, 0x62756a, 63); cil(o, 0, 1.35, 0.14, 0.16, 0.16, 0.65, 8, INOX, 'y', 1); cl(o, -0.35, 1.22, -0.08, 0.35, 1.36, 0.38, CINZA2, 63); cl(o, -0.45, 0.7, -0.1, 0.45, 0.8, 0.44, CINZA2, FUNDO);
    folha(o, [-0.6, 2.0, 0.452, 0.6, 2.0, 0.452, 0.6, 2.14, 0.452, -0.6, 2.14, 0.452], 0xb08f3c, 0, 0, 1); cl(o, 0.6, 1.1, -0.2, 0.75, 1.5, 0.1, PRETO, 63);
  }, ACO);
  movel('tanque', 2, null, function (o, v) { // 0 de pé com 3,6 m; 1 deitado em berços
    var c = v ? 0x7f8a7c : 0x8a8f88, i;
    if (v) { K.torno(o, 'x', 10, [[-1.6, 0, 1.15, 0.5, 0.5, c, 2], [-1.4, 0, 1.15, 0.8, 0.8, c, 2], [1.4, 0, 1.15, 0.8, 0.8, c, 2], [1.6, 0, 1.15, 0.5, 0.5, c, 2]], { suave: 0.7 }); for (i = -1; i <= 1; i += 2) cl(o, i * 0.9 - 0.12, 0, -0.6, i * 0.9 + 0.12, 0.6, 0.6, COR.concreto, FUNDO); return; }
    pernas(o, 0.75, 0.75, 0.7, 0.07, CINZA2); K.torno(o, 'y', 10, [[0.35, 0, 0, 0.3, 0.3, c, 2], [0.75, 0, 0, 1.1, 1.1, c, 2], [3.2, 0, 0, 1.1, 1.1, c, 2], [3.55, 0, 0, 0.35, 0.35, 0x767c75, 2]], { suave: 0.7 }); barra(o, 1.1, 0.3, 0.2, 1.16, 3.3, 0.2, 0.03, 0.03, 0xb08f3c); barra(o, 1.1, 0.3, -0.2, 1.16, 3.3, -0.2, 0.03, 0.03, 0xb08f3c); for (i = 0; i < 7; i++) barra(o, 1.13, 0.6 + i * 0.4, -0.2, 1.13, 0.6 + i * 0.4, 0.2, 0.025, 0.025, 0xb08f3c); cil(o, 0, 0.1, 0, 0.1, 0.1, 0.3, 6, COR.ferrugem, 'y', 0);
  }, { tom: 0.12, escala: 0.8, umido: 0.6, corUmida: COR.ferrugemEscura, forcaUmida: 0.5, ferrugem: 0.34, oc: 0.4, forca: 0.6, chao: true });
  movel('esteira-dentro', 1, null, function (o) { // 4 m ao longo de X, subindo para +X
    var i, s; K.perfil(o, [-2, 0.62, 2, 1.62, 2, 1.7, -2, 0.7], -0.42, 0.42, 'z', PRETO); for (s = -1; s <= 1; s += 2) K.perfil(o, [-2.05, 0.56, 2.05, 1.58, 2.05, 1.78, -2.05, 0.76], s * 0.45 - 0.03, s * 0.45 + 0.03, 'z', 0xa0803a); for (i = 0; i < 3; i++) for (s = -1; s <= 1; s += 2) barra(o, -1.6 + i * 1.6, 0, s * 0.4, -1.6 + i * 1.6, 0.66 + i * 0.4, s * 0.4, 0.08, 0.08, CINZA2);
    for (i = 0; i < 5; i++) K.bolha(o, -1.5 + i * 0.6, 0.86 + i * 0.15, (i % 2 - 0.5) * 0.2, 0.2, 0.14, 0.18, 5, 0x6d5a48, 0.3, i + 2);
  }, ACO);
  movel('painel-eletrico', 2, ['armario', 1], function (o, v) {
    cl(o, -0.4, 0.1, -0.16, 0.4, 1.9, v ? -0.1 : 0.14, 0x7c857c, PAREDE); if (v) { for (var s = -1; s <= 1; s += 2) cl(o, s * 0.39 - 0.01, 0.1, -0.1, s * 0.39 + 0.01, 1.9, 0.14, 0x7c857c, 1 + 2 + 16); K.folhaDupla(o, [-0.4, 0.12, 0.14, -0.68, 0.12, 0.8, -0.68, 1.88, 0.8, -0.4, 1.88, 0.14], 0x88918a, 1, 0, 0.4); for (var i = 0; i < 6; i++) cl(o, -0.28 + (i % 3) * 0.2, 0.6 + (i > 2 ? 0.5 : 0), -0.1, -0.14 + (i % 3) * 0.2, 0.86 + (i > 2 ? 0.5 : 0), -0.04, PRETO, 16 + 4 + 1); galho(o, [[-0.1, 1.3, -0.04, 0.012], [0.0, 0.9, 0.12, 0.012], [0.1, 0.4, 0.05, 0.012]], 3, 0x9a4a38); return; }
    folha(o, [-0.14, 1.35, 0.142, 0.14, 1.35, 0.142, 0, 1.62, 0.142], 0xb89a45, 0, 0, 1); cl(o, 0.3, 0.9, 0.14, 0.34, 1.1, 0.17, PRETO, 16 + 1 + 2 + 4); for (var j = 0; j < 4; j++) cl(o, -0.25, 0.3 + j * 0.06, 0.141, 0.25, 0.32 + j * 0.06, 0.143, 0x4d544d, 16);
  }, ACO);
  function sacos(o, n, cor, sem) { for (var i = 0; i < n; i++) { var c = Math.floor(i / 4), j = i % 4, gi = c % 2, tom = acaso1(i + sem) < 0.4 ? cor[0] : cor[1]; if (!c && n > 4) cl(o, (gi ? (j % 2 ? 0 : -0.55) : (j % 2 ? 0.02 : -0.54)) , 0.14 + c * 0.15, j < 2 ? -0.44 : 0.02, (gi ? (j % 2 ? 0.55 : 0) : (j % 2 ? 0.56 : 0)), 0.28 + c * 0.15, j < 2 ? 0 : 0.44, tom, 1 + 2 + 16 + 32); else chanfrada(o, (gi ? (j % 2 ? 0 : -0.55) : (j % 2 ? 0.02 : -0.54)) , 0.14 + c * 0.15, j < 2 ? -0.44 : 0.02, (gi ? (j % 2 ? 0.55 : 0) : (j % 2 ? 0.56 : 0)), 0.28 + c * 0.15, j < 2 ? 0 : 0.44, 0.04, tom); } }
  movel('palete-dentro', 4, ['caixote', 2], function (o, v) { // 0 sacos de cimento, 1 caixas da CMC; 2 e 3, o que sobrou
    for (var i = 0; i < 4; i++) cl(o, -0.6, 0.09, -0.48 + i * 0.26, 0.6, 0.12, -0.3 + i * 0.26, M3, 4 + 16 + 32 + 1 + 2); for (i = -1; i <= 1; i++) cl(o, i * 0.52 - 0.05, 0, -0.48, i * 0.52 + 0.05, 0.09, 0.48, M2, 1 + 2 + 16 + 32);
    if (v % 2 === 0) { sacos(o, v ? 3 : 9, [0xa09a88, 0x8f8a7a], v); if (v) folha(o, [0.1, 0.125, -0.3, 0.55, 0.125, -0.4, 0.5, 0.125, 0.3, 0.2, 0.125, 0.4], 0xb5b0a0, 0, 1, 0); } else { var L = v > 1 ? [[-0.55, 0, 0]] : [[-0.55, 0, 0], [0.03, 0, 0], [-0.55, 0, 1], [0.03, 0, 1], [-0.3, 1, 0], [-0.4, 1, 1]]; for (i = 0; i < L.length; i++) { var x = L[i][0], y = 0.13 + L[i][1] * 0.42, z = -0.46 + L[i][2] * 0.47; cl(o, x, y, z, x + 0.54, y + 0.4, z + 0.45, 0x9a8258, FUNDO); cl(o, x + 0.1, y + 0.12, z + 0.451, x + 0.44, y + 0.28, z + 0.455, 0x3f6a80, 16); } }
  }, MOVEL);
  movel('tambor', 2, null, function (o, v) { // tambor de óleo: em pé ou tombado, com os dois vincos
    var A = v ? COR.ferrugem : 0x4f6a70, B = v ? COR.ferrugemEscura : 0x3f565c; if (v) K.transformar(o, -0.43, 0.29, 0, 0, 0.4, -Math.PI / 2);
    K.torno(o, 'y', 8, [[0, 0, 0, 0.28, 0.28, B, 1], [0.29, 0, 0, 0.28, 0.28, A, 1], [0.31, 0, 0, 0.295, 0.295, A, 1], [0.87, 0, 0, 0.28, 0.28, A, 1]], { tampas: 2 }); K.semTransformar(o); if (!v) cil(o, 0.13, 0.87, 0.08, 0.05, 0.05, 0.015, 6, 0x9b8a5c, 'y', 2);
  }, ACO);
  movel('bobina-dentro', 2, null, function (o, v) { if (!v) K.transformar(o, 0, 0.55, 0, 0, 0, 0); else K.transformar(o, 0, 0.36, 0, Math.PI / 2, 0, 0); for (var s = -1; s <= 1; s += 2) cil(o, 0, 0, s > 0 ? 0.28 : -0.34, 0.55, 0.55, 0.06, 10, M3, 'z', 3); cil(o, 0, 0, -0.28, 0.36, 0.36, 0.56, 9, 0x2e3032, 'z', 0); K.semTransformar(o); }, MOVEL);
  movel('empilhadeira-dentro', 1, null, function (o) {
    var A = 0xa8842f, s, i; chanfrada(o, -0.5, 0.3, -1.0, 0.5, 0.95, 0.4, 0.06, A); cl(o, -0.48, 0.95, -1.0, 0.48, 1.15, -0.5, PRETO, FUNDO); cl(o, -0.25, 0.95, -0.45, 0.25, 1.05, 0.0, PRETO, FUNDO); cl(o, -0.25, 1.05, -0.45, 0.25, 1.45, -0.36, PRETO, 63);
    for (s = -1; s <= 1; s += 2) { barra(o, s * 0.45, 0.95, -0.9, s * 0.45, 2.05, -0.7, 0.05, 0.05, PRETO); barra(o, s * 0.45, 0.95, 0.35, s * 0.45, 2.05, 0.15, 0.05, 0.05, PRETO); barra(o, s * 0.3, 0.1, 0.55, s * 0.3, 2.2, 0.5, 0.08, 0.1, CINZA2); cl(o, s * 0.25 - 0.06, 0.12, 0.6, s * 0.25 + 0.06, 0.17, 1.55, CINZA, 63); for (i = 0; i < 2; i++) cil(o, s * 0.5 - 0.1, 0.25, i ? 0.2 : -0.72, 0.25, 0.25, 0.2, 8, COR.borracha, 'x', 3); }
    cl(o, -0.5, 2.05, -0.72, 0.5, 2.1, 0.18, PRETO, 63); cl(o, -0.45, 0.3, 0.54, 0.45, 0.42, 0.6, CINZA2, 63); cl(o, -0.45, 0.8, 0.54, 0.45, 0.9, 0.6, CINZA2, 63); barra(o, 0, 0.95, 0.3, 0, 1.25, 0.15, 0.04, 0.04, PRETO);
  }, ACO);
  movel('cadeira-barbeiro', 1, null, function (o) { cil(o, 0, 0, 0, 0.3, 0.26, 0.06, 8, INOX, 'y', 2); cil(o, 0, 0.06, 0, 0.07, 0.07, 0.36, 6, INOX, 'y', 0); chanfrada(o, -0.27, 0.42, -0.24, 0.27, 0.56, 0.28, 0.04, 0x7a3a32); K.perfil(o, [-0.2, 0.55, -0.28, 0.55, -0.44, 1.12, -0.34, 1.14], -0.25, 0.25, 'x', 0x7a3a32); K.perfil(o, [-0.38, 1.15, -0.46, 1.15, -0.48, 1.32, -0.38, 1.32], -0.12, 0.12, 'x', 0x6a322c); for (var s = -1; s <= 1; s += 2) { cl(o, s * 0.31 - 0.035, 0.7, -0.26, s * 0.31 + 0.035, 0.76, 0.2, INOX, 63); barra(o, s * 0.31, 0.5, 0.05, s * 0.31, 0.7, 0.05, 0.04, 0.04, INOX); } cl(o, -0.2, 0.14, 0.38, 0.2, 0.18, 0.56, INOX, 63); barra(o, 0, 0.2, 0.42, 0, 0.42, 0.2, 0.05, 0.05, INOX); }, ACO);
  movel('espelho', 2, null, function (o, v) { cl(o, -0.55, 0, 0, 0.55, 0.95, 0.04, M2, 63 - 32); folha(o, [-0.5, 0.05, 0.042, 0.5, 0.05, 0.042, 0.5, 0.9, 0.042, -0.5, 0.9, 0.042], 0x7f9499, 0, 0, 1); folha(o, [-0.5, 0.35, 0.044, 0.1, 0.9, 0.044, -0.25, 0.9, 0.044, -0.5, 0.65, 0.044], 0xa3b4b6, 0, 0, 1); if (v) { folha(o, [0.05, 0.3, 0.046, 0.5, 0.12, 0.046, 0.5, 0.18, 0.046], PRETO, 0, 0, 1); folha(o, [0.05, 0.3, 0.046, 0.3, 0.9, 0.046, 0.24, 0.9, 0.046], PRETO, 0, 0, 1); } }, null, true);
  movel('arara', 2, null, function (o, v) { for (var s = -1; s <= 1; s += 2) { barra(o, s * 0.7, 0, 0, s * 0.7, 1.5, 0, 0.035, 0.035, INOX); cl(o, s * 0.7 - 0.02, 0, -0.25, s * 0.7 + 0.02, 0.04, 0.25, INOX, FUNDO); } barra(o, -0.7, 1.5, 0, 0.7, 1.5, 0, 0.03, 0.03, INOX); for (var i = 0; i < (v ? 3 : 8); i++) { var x = -0.6 + i * (v ? 0.35 : 0.16), l = 0.6 + acaso1(i + v * 7) * 0.35; K.folhaDupla(o, [x, 1.46, 0.03, x + 0.06, 1.38, 0.24, x + 0.06, 1.42 - l, 0.22, x - 0.02, 1.42 - l, -0.22, x - 0.02, 1.38, -0.24], CORES_M.pano[i % 5], 1, 0, 0); } }, PANO);
  movel('manequim', 2, null, function (o, v) { if (v) K.transformar(o, -0.6, 0.18, 0, 0, 0.3, -Math.PI / 2); var P = 0xb9a48c, R = 0x6a5a6e; cil(o, 0, 0, 0, 0.2, 0.2, 0.03, 8, INOX, 'y', 2); barra(o, 0, 0.03, 0, 0, 0.82, 0, 0.04, 0.04, INOX); K.torno(o, 'y', 7, [[0.5, 0, 0, 0.27, 0.2, R, 2], [0.95, 0, 0, 0.17, 0.12, R, 2], [1.2, 0, 0, 0.15, 0.11, R, 2], [1.44, 0, 0, 0.2, 0.11, R, 2], [1.5, 0, 0, 0.06, 0.06, P, 2], [1.58, 0, 0, 0.05, 0.05, P, 2], [1.66, 0, 0.01, 0.085, 0.1, P, 2], [1.78, 0, 0, 0.05, 0.06, P, 2]], { suave: 0.9, tampas: 2 }); K.semTransformar(o); }, PANO);
  movel('sinuca', 1, null, function (o) { cl(o, -1.1, 0.62, -0.62, 1.1, 0.82, 0.62, M2, 63); folha(o, [-1.0, 0.821, -0.52, 1.0, 0.821, -0.52, 1.0, 0.821, 0.52, -1.0, 0.821, 0.52], 0x4d6a50, 0, 1, 0); for (var i = 0; i < 4; i++) { var x = i & 1 ? 0.95 : -0.95, z = i & 2 ? 0.48 : -0.48; cl(o, x - 0.07, 0, z - 0.07, x + 0.07, 0.62, z + 0.07, M1, 51); } for (i = 0; i < 4; i++) K.bolha(o, -0.6 + i * 0.38, 0.85, (i * 0.37 % 0.7) - 0.3, 0.035, 0.035, 0.035, 5, [0xc6bfa6, 0x9a4438, 0xb89a45, 0x4b5a6b][i], 0, 1); barra(o, -0.3, 0.84, -0.4, 0.95, 0.88, 0.35, 0.02, 0.02, M3); }, MOVEL);
  movel('mesa-bar-dentro', 2, null, function (o, v) { if (v) K.transformar(o, 0, 0.36, 0, 1.25, 0.4, 0); cil(o, 0, 0.7, 0, 0.36, 0.36, 0.03, 9, 0x9a4a38, 'y', 3); cil(o, 0, 0, 0, 0.04, 0.04, 0.7, 5, CINZA2, 'y', 0); barra(o, -0.25, 0.02, 0, 0.25, 0.02, 0, 0.04, 0.04, CINZA2); barra(o, 0, 0.02, -0.25, 0, 0.02, 0.25, 0.04, 0.04, CINZA2); if (!v) { cil(o, 0.1, 0.73, 0.08, 0.035, 0.03, 0.2, 6, 0x4f5d42, 'y', 2); cil(o, -0.1, 0.73, -0.05, 0.03, 0.035, 0.1, 6, 0x9db0b0, 'y', 0); } K.semTransformar(o); }, ACO);
  movel('banqueta', 2, null, function (o, v) { if (v) K.transformar(o, 0, 0.17, 0.2, -Math.PI / 2, 0.7, 0); cil(o, 0, 0.68, 0, 0.17, 0.17, 0.06, 8, 0x7a3a32, 'y', 3); for (var i = 0; i < 4; i++) { var a = i * 1.571 + 0.78; barra(o, Math.cos(a) * 0.1, 0.68, Math.sin(a) * 0.1, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, 0.025, 0.025, CINZA2); } K.semTransformar(o); }, ACO);
  movel('engradados', 2, ['caixote', 1], function (o, v) { for (var i = 0; i < (v ? 2 : 4); i++) { var x = i > 2 ? 0.46 : 0, y = i > 2 ? 0 : i * 0.27, c = i % 2 ? 0x8f6a34 : 0x8a4438; cl(o, x - 0.21, y, -0.16, x + 0.21, y + 0.25, 0.16, c, 1 + 2 + 16 + 32); folha(o, [x - 0.2, y + 0.2, -0.15, x + 0.2, y + 0.2, -0.15, x + 0.2, y + 0.2, 0.15, x - 0.2, y + 0.2, 0.15], 0x2e2a24, 0, 1, 0); cl(o, x - 0.1, y + 0.14, 0.161, x + 0.1, y + 0.2, 0.163, 0x2e2a24, 16); } if (!v) for (i = 0; i < 6; i++) cil(o, -0.13 + (i % 3) * 0.13, 0.7, i > 2 ? 0.07 : -0.07, 0.03, 0.012, 0.18, 5, 0x5a4326, 'y', 2); }, MOVEL);
  movel('forno-padaria', 1, null, function (o) { cl(o, -0.8, 0, -0.55, 0.8, 1.75, 0.55, 0x8d918c, FUNDO); for (var i = 0; i < 3; i++) { moldura(o, [-0.7, 0.5 + i * 0.38, 0.56, 0.45, 0.5 + i * 0.38, 0.56, 0.45, 0.84 + i * 0.38, 0.56, -0.7, 0.84 + i * 0.38, 0.56], [0.06, 0.16], 0x6f7572, 0x1d1a17, 0.02, 0, 0, 1); barra(o, -0.6, 0.86 + i * 0.38, 0.6, 0.35, 0.86 + i * 0.38, 0.6, 0.025, 0.025, INOX); cil(o, 0.62, 0.66 + i * 0.38, 0.55, 0.04, 0.03, 0.03, 6, PRETO, 'z', 2); } cil(o, 0.4, 1.75, -0.2, 0.12, 0.12, 1.0, 7, 0x767b77, 'y', 0); }, ACO);
  movel('cofre', 2, ['armario', 1], function (o, v) { cl(o, -0.55, 0, -0.5, 0.55, 1.5, v ? 0.1 : 0.45, 0x4d5a55, FUNDO); if (v) { for (var s = -1; s <= 1; s += 2) cl(o, s * 0.49 - 0.06, 0, 0.1, s * 0.49 + 0.06, 1.5, 0.45, 0x4d5a55, 1 + 2 + 4 + 16); folha(o, [-0.43, 0.08, 0.102, 0.43, 0.08, 0.102, 0.43, 1.42, 0.102, -0.43, 1.42, 0.102], 0x1d2221, 0, 0, 1); cl(o, -0.43, 0.7, 0.1, 0.43, 0.73, 0.4, CINZA2, 4 + 16); K.transformar(o, -0.55, 0, 0.45, 0, -1.9, 0); } else K.transformar(o, -0.55, 0, 0.45, 0, 0, 0); cl(o, 0.05, 0.05, 0, 1.05, 1.45, 0.1, 0x5b6a64, 63); cil(o, 0.62, 0.8, 0.1, 0.05, 0.05, 0.06, 6, INOX, 'z', 2); for (var i = 0; i < 3; i++) barra(o, 0.62 - Math.cos(i * 1.047) * 0.17, 0.8 - Math.sin(i * 1.047) * 0.17, 0.15, 0.62 + Math.cos(i * 1.047) * 0.17, 0.8 + Math.sin(i * 1.047) * 0.17, 0.15, 0.03, 0.03, INOX); cil(o, 0.62, 1.12, 0.1, 0.07, 0.06, 0.03, 8, PRETO, 'z', 2); K.semTransformar(o); }, ACO);
  movel('caixa-eletronico', 2, null, function (o, v) { cl(o, -0.35, 0, -0.35, 0.35, 0.95, 0.35, 0x59707c, FUNDO); K.perfil(o, [-0.35, 0.95, 0.35, 0.95, 0.05, 1.12, 0.0, 1.62, 0.2, 1.72, 0.2, 1.85, -0.35, 1.85], -0.35, 0.35, 'x', 0x59707c); folha(o, [-0.22, 1.16, 0.052, 0.22, 1.16, 0.052, 0.22, 1.52, 0.015, -0.22, 1.52, 0.015], 0x1b2224, 0, 0.1, 1); cl(o, -0.35, 1.74, 0.201, 0.35, 1.84, 0.205, 0xb8b09a, 16); cl(o, -0.15, 0.6, 0.351, 0.15, 0.68, 0.355, PRETO, 16); if (v) { folha(o, [-0.3, 0.1, 0.353, 0.3, 0.1, 0.353, 0.26, 0.5, 0.353, -0.24, 0.52, 0.353], 0x14181a, 0, 0, 1); cl(o, -0.35, 0, 0.55, 0.25, 0.04, 0.95, 0x59707c, FUNDO); } }, ACO);
  // Guichê: balcão com vidro e a passagem de papel; 2 m ao longo de X, público em +Z
  movel('guiche', 2, ['balcao', 1], function (o, v) { cl(o, -1, 0, -0.25, 1, 1.02, 0.2, M1, 1 + 2 + 16 + 32); cl(o, -1.02, 1.02, -0.32, 1.02, 1.08, 0.32, M3, 63); cl(o, -0.95, 0.12, 0.2, 0.95, 0.9, 0.215, M2, 16); for (var s = -1; s <= 1; s += 2) cl(o, s * 0.98 - 0.02, 1.08, -0.03, s * 0.98 + 0.02, 2.0, 0.03, INOX, 51); cl(o, -1, 2.0, -0.03, 1, 2.06, 0.03, INOX, 63); K.folhaDupla(o, v ? [-0.96, 1.3, 0, -0.35, 1.3, 0, -0.96, 1.95, 0] : [-0.96, 1.3, 0, -0.1, 1.3, 0, -0.4, 2.0, 0, -0.96, 2.0, 0], 0x8ba1a4, 0, 0, 1); if (v) { cl(o, 0.2, 0, -0.75, 0.65, 0.12, -0.4, 0x4a4f4c, FUNDO); } else { K.folhaDupla(o, [0.5, 1.3, 0, 0.96, 1.3, 0, 0.96, 1.8, 0], 0x8ba1a4, 0, 0, 1); cl(o, 0.2, 1.08, -0.25, 0.5, 1.2, -0.05, 0x9a9378, FUNDO); } }, MOVEL);
  movel('beliche', 2, null, function (o, v) { for (var i = 0; i < 4; i++) cl(o, (i & 1 ? 0.46 : -0.46) - 0.03, 0, (i & 2 ? 0.97 : -0.97) - 0.03, (i & 1 ? 0.46 : -0.46) + 0.03, 1.75, (i & 2 ? 0.97 : -0.97) + 0.03, CINZA2, 55); for (i = 0; i < 2; i++) { var y = 0.34 + i * 0.95; cl(o, -0.46, y - 0.06, -0.97, 0.46, y, 0.97, CINZA2, 1 + 2 + 8 + 16 + 32); if (!(v && i)) colchaoAlto(o, y, -0.95, 0.95, 0.44, 0x8d9483); if (i === v) K.folhaDupla(o, [0.455, y + 0.14, -0.2, 0.5, y - 0.3, -0.15, 0.5, y - 0.28, 0.6, 0.455, y + 0.14, 0.8], 0x6a5a48, 1, 0.1, 0); } }, ACO);
  movel('cama-casal', 1, null, function (o) { cl(o, -0.72, 0.12, -1.0, 0.72, 0.32, 1.0, M2, 1 + 2 + 32); chanfrada(o, -0.7, 0.32, -0.98, 0.7, 0.52, 0.96, 0.05, 0xb3aa94); for (var s = -1; s <= 1; s += 2) chanfrada(o, s * 0.36 - 0.28, 0.51, 0.52, s * 0.36 + 0.28, 0.63, 0.88, 0.05, s > 0 ? 0xc4bda9 : 0xb0a894); folha(o, [-0.705, 0.535, -0.97, 0.705, 0.535, -0.97, 0.705, 0.55, 0.1, -0.705, 0.54, -0.3], 0x7d5a4c, 0, 1, 0); K.folhaDupla(o, [0.71, 0.54, -0.95, 0.78, 0.12, -0.9, 0.78, 0.1, 0.0, 0.71, 0.55, 0.1], 0x7d5a4c, 1, 0.1, 0); cl(o, -0.76, 0, 0.96, 0.76, 1.05, 1.03, M1, FUNDO); cl(o, -0.68, 0.6, 0.955, 0.68, 0.98, 0.96, M3, 32); }, MOVEL);
  movel('pia-cozinha', 2, ['comoda', 1], function (o, v) { cl(o, -0.8, 0.08, -0.28, 0.8, 0.8, 0.26, 0x9c9a88, 1 + 2 + 16); cl(o, -0.82, 0.8, -0.3, 0.82, 0.86, 0.3, INOX, PAREDE); folha(o, [-0.55, 0.862, -0.16, -0.1, 0.862, -0.16, -0.1, 0.862, 0.18, -0.55, 0.862, 0.18], 0x4d5557, 0, 1, 0); barra(o, -0.32, 0.86, -0.24, -0.32, 1.12, -0.24, 0.03, 0.03, INOX); barra(o, -0.32, 1.12, -0.24, -0.32, 1.1, -0.06, 0.03, 0.03, INOX); for (var i = 0; i < 4; i++) { if (v && i === 1) { cl(o, -0.38, 0.12, 0.262, -0.02, 0.76, 0.264, 0x23211c, 16); K.folhaDupla(o, [-0.02, 0.12, 0.27, 0.05, 0.12, 0.6, 0.05, 0.76, 0.6, -0.02, 0.76, 0.27], 0xa8a48e, 1, 0, 0); continue; } cl(o, -0.78 + i * 0.39, 0.12, 0.26, -0.41 + i * 0.39, 0.76, 0.275, 0xa8a48e, 16); } if (!v) { cil(o, 0.3, 0.86, 0, 0.13, 0.15, 0.1, 8, 0x7f8482, 'y', 0); cil(o, 0.3, 0.9, 0, 0.12, 0.12, 0.001, 8, 0x3a3630, 'y', 2); } cl(o, 0.55, 0.86, -0.15, 0.75, 1.0, 0.05, 0xa86a4c, FUNDO); }, MOVEL);
  movel('banheiro', 2, null, function (o, v) { cil(o, 0, 0, 0.05, 0.14, 0.2, 0.38, 8, ESMALTE, 'y', 0); cil(o, 0, 0.38, 0.05, 0.22, 0.22, 0.03, 8, v ? ESMALTE : 0x9a9484, 'y', 2); cl(o, -0.2, 0.38, -0.28, 0.2, 0.75, -0.12, ESMALTE, PAREDE + 32); if (v) folha(o, [-0.14, 0.415, -0.08, 0.14, 0.415, -0.08, 0.14, 0.415, 0.18, -0.14, 0.415, 0.18], 0x2b3230, 0, 1, 0); }, ACO);
  movel('lavatorio', 1, null, function (o) { K.perfil(o, [-0.25, 0.72, 0.1, 0.72, 0.2, 0.86, -0.25, 0.86], -0.26, 0.26, 'x', ESMALTE, null, [null, null, null, false]); folha(o, [-0.2, 0.862, -0.12, 0.2, 0.862, -0.12, 0.17, 0.862, 0.15, -0.17, 0.862, 0.15], 0x8a8f86, 0, 1, 0); cl(o, -0.07, 0, -0.2, 0.07, 0.72, -0.04, ESMALTE, 1 + 2 + 16); barra(o, 0, 0.86, -0.18, 0, 0.98, -0.12, 0.03, 0.03, INOX); }, ACO);
  movel('banheira', 1, null, function (o) { chanfrada(o, -0.4, 0.05, -0.85, 0.4, 0.58, 0.85, 0.05, ESMALTE); folha(o, [-0.32, 0.582, -0.76, 0.32, 0.582, -0.76, 0.32, 0.582, 0.76, -0.32, 0.582, 0.76], 0x24302b, 0, 1, 0); barra(o, 0, 0.58, -0.8, 0, 0.8, -0.72, 0.035, 0.035, INOX); }, ACO);
  movel('televisao', 2, null, function (o, v) { if (!v) { cl(o, -0.45, 0, -0.22, 0.45, 0.45, 0.22, M2, FUNDO); cl(o, -0.42, 0.05, 0.221, 0.42, 0.4, 0.224, M1, 16); } K.perfil(o, [-0.26, 0.5, 0.2, 0.46, 0.2, 0.96, -0.1, 0.96, -0.26, 0.86], -0.34, 0.34, 'x', 0x3a3632); folha(o, [-0.29, 0.52, 0.202, 0.18, 0.52, 0.202, 0.18, 0.91, 0.202, -0.29, 0.91, 0.202], v ? 0x111416 : 0x26302f, 0, 0, 1); for (var i = 0; i < 3; i++) cil(o, 0.26, 0.6 + i * 0.12, 0.2, 0.025, 0.025, 0.02, 6, INOX, 'z', 2); barra(o, 0, 0.96, -0.05, 0.3, 1.35, -0.08, 0.012, 0.012, INOX); barra(o, 0, 0.96, -0.05, -0.28, 1.32, -0.05, 0.012, 0.012, INOX); }, MOVEL);
  movel('radio-mesa', 1, null, function (o) { cl(o, -0.3, 0, -0.18, 0.3, 0.3, 0.16, 0x4b5450, FUNDO); cl(o, -0.27, 0.16, 0.161, -0.02, 0.26, 0.165, 0xa08f4a, 16); for (var i = 0; i < 3; i++) cil(o, 0.06 + i * 0.09, 0.1, 0.16, 0.03, 0.025, 0.02, 6, PRETO, 'z', 2); for (i = 0; i < 4; i++) cl(o, 0.04, 0.17 + i * 0.025, 0.161, 0.26, 0.18 + i * 0.025, 0.163, PRETO, 16); galho(o, [[-0.3, 0.1, 0.1, 0.012], [-0.42, 0.02, 0.2, 0.012], [-0.4, 0.02, 0.32, 0.012]], 3, PRETO); cl(o, -0.44, 0, 0.3, -0.36, 0.06, 0.42, PRETO, FUNDO); }, ACO, true);
  movel('mural', 3, null, function (o, v) { cl(o, -0.8, 0, 0, 0.8, 0.95, 0.03, M2, 63 - 32); folha(o, [-0.75, 0.05, 0.032, 0.75, 0.05, 0.032, 0.75, 0.9, 0.032, -0.75, 0.9, 0.032], v === 1 ? 0x44574c : 0x8a6f4c, 0, 0, 1); var i, x, y; if (v === 1) { for (i = 0; i < 5; i++) folha(o, [-0.6, 0.7 - i * 0.13, 0.034, -0.1 + acaso1(i) * 0.7, 0.7 - i * 0.13, 0.034, -0.1 + acaso1(i) * 0.7, 0.725 - i * 0.13, 0.034, -0.6, 0.725 - i * 0.13, 0.034], 0xb9bcae, 0, 0, 1); return; } for (i = 0; i < 7; i++) { x = -0.66 + (i % 4) * 0.36 + acaso1(i) * 0.06; y = (i > 3 ? 0.1 : 0.5) + acaso1(i + 9) * 0.06; folha(o, [x, y, 0.034 + i * 0.0006, x + 0.22, y + 0.015, 0.034 + i * 0.0006, x + 0.21, y + 0.3, 0.034 + i * 0.0006, x - 0.01, y + 0.29, 0.034 + i * 0.0006], [0xb9b39c, 0xa9b3b0, 0xc0b68e, 0xb08a74][i % 4], 0, 0, 1); } if (v === 2) { barra(o, -0.5, 0.7, 0.04, 0.2, 0.3, 0.04, 0.008, 0.012, 0x9a3a30); barra(o, 0.2, 0.3, 0.04, 0.55, 0.65, 0.04, 0.008, 0.012, 0x9a3a30); } }, null, true);
  movel('altar', 1, null, function (o) { cl(o, -1.1, 0, -0.45, 1.1, 0.92, 0.45, 0xa9a08c, FUNDO); cl(o, -1.2, 0.92, -0.52, 1.2, 1.0, 0.52, 0xb9b2a0, 63); for (var i = 0; i < 3; i++) moldura(o, [-1 + i * 0.68, 0.12, 0.452, -0.36 + i * 0.68, 0.12, 0.452, -0.36 + i * 0.68, 0.84, 0.452, -1 + i * 0.68, 0.84, 0.452], 0.12, 0xb9b2a0, 0x8f8672, 0.03, 0, 0, 1); folha(o, [-0.7, 1.002, -0.5, 0.5, 1.002, -0.5, 0.5, 1.002, 0.525, -0.7, 1.002, 0.525], 0xc6c0ae, 0, 1, 0); folha(o, [-0.7, 0.62, 0.53, 0.5, 0.6, 0.53, 0.5, 1.0, 0.527, -0.7, 1.0, 0.527], 0xbab39f, 0, 0, 1); for (i = -1; i <= 1; i += 2) { cil(o, i * 0.9, 1.0, 0, 0.07, 0.04, 0.22, 6, 0xa08a4c, 'y', 0); cil(o, i * 0.9, 1.22, 0, 0.025, 0.02, 0.2, 5, 0xc9c2ac, 'y', 2); } }, MOVEL);
  // Retábulo atrás do altar, 5 m ao longo de X: nicho central com a imagem, colunas e frontão
  movel('retabulo', 1, null, function (o) { var O = 0x9a7f45, B = 0xa39a84, s, i; cl(o, -2.5, 0, -0.25, 2.5, 0.9, 0.25, B, PAREDE); cl(o, -2.5, 0.9, -0.25, 2.5, 4.0, 0, 0x7f93a0, 16 + 1 + 2); for (s = -1; s <= 1; s += 2) for (i = 0; i < 2; i++) { var x = s * (i ? 2.3 : 0.95); cil(o, x, 1.02, 0.1, 0.13, 0.11, 2.7, 7, B, 'y', 0); cl(o, x - 0.18, 0.9, -0.08, x + 0.18, 1.02, 0.25, O, 63); cl(o, x - 0.18, 3.72, -0.08, x + 0.18, 3.86, 0.25, O, 63); } cl(o, -2.6, 3.86, -0.25, 2.6, 4.1, 0.3, B, 63); K.perfil(o, [-1.3, 4.1, 1.3, 4.1, 0.9, 4.7, 0, 5.05, -0.9, 4.7], -0.2, 0.12, 'z', B, 0x9a7f45); for (s = -1; s <= 1; s++) { K.perfil(o, [s * 1.62 - 0.5, 1.2, s * 1.62 + 0.5, 1.2, s * 1.62 + 0.5, 2.9, s * 1.62 + 0.3, 3.3, s * 1.62, 3.45, s * 1.62 - 0.3, 3.3, s * 1.62 - 0.5, 2.9], 0.0, 0.012, 'z', 0x4b5a66, null, [false, false, false, false, false, false, false], 2); cl(o, s * 1.62 - 0.4, 1.1, 0, s * 1.62 + 0.4, 1.2, 0.3, O, 63); if (s < 1) K.torno(o, 'y', 7, [[1.2, s * 1.62, 0.15, 0.22, 0.14, s ? 0x6e5240 : 0x5a7488, 2], [2.0, s * 1.62, 0.14, 0.18, 0.12, s ? 0x7d5f48 : 0x64809a, 2], [2.35, s * 1.62, 0.13, 0.2, 0.1, s ? 0x7d5f48 : 0xb8b2a0, 2], [2.45, s * 1.62, 0.14, 0.06, 0.06, 0xb09a80, 2], [2.55, s * 1.62, 0.14, 0.09, 0.09, 0xb09a80, 2], [2.72, s * 1.62, 0.13, 0.04, 0.05, 0x5c4730, 2]], { suave: 0.9, tampas: 2 }); } }, { tom: 0.1, escala: 0.5, umido: 0.3, corUmida: 0x5b5a44, forcaUmida: 0.35, oc: 0.4, forca: 0.7, chao: true });
  movel('confessionario', 1, null, function (o) { cl(o, -0.95, 0, -0.45, 0.95, 2.1, 0.4, M2, 1 + 2 + 4 + 16); K.perfil(o, [-0.5, 2.1, 0.5, 2.1, 0, 2.5], -0.45, 0.45, 'z', M1); for (var i = -1; i <= 1; i++) { if (i) folha(o, [i * 0.62 - 0.26, 0.1, 0.402, i * 0.62 + 0.26, 0.1, 0.402, i * 0.62 + 0.26, 1.9, 0.402, i * 0.62 - 0.26, 1.9, 0.402], 0x4a2f34, 0, 0, 1); else moldura(o, [-0.3, 0.1, 0.402, 0.3, 0.1, 0.402, 0.3, 1.9, 0.402, -0.3, 1.9, 0.402], [0.14, 0.06], M3, M1, 0.02, 0, 0, 1); } cl(o, -1.0, 2.05, -0.5, 1.0, 2.13, 0.46, M1, 63); }, MOVEL);
  movel('pia-batismal', 1, null, function (o) { K.torno(o, 'y', 8, [[0, 0, 0, 0.32, 0.32, 0xa39a86, 2], [0.1, 0, 0, 0.2, 0.2, 0xa39a86, 2], [0.62, 0, 0, 0.16, 0.16, 0xa39a86, 2], [0.75, 0, 0, 0.36, 0.36, 0xb0a894, 2], [0.95, 0, 0, 0.42, 0.42, 0xb0a894, 2]], { tampas: 0, suave: 0.6 }); K.folhaDupla(o, [-0.46, 0.97, -0.3, 0.3, 0.97, -0.46, 0.46, 0.96, 0.3, -0.3, 0.96, 0.46], 0xc2bca9, 0, 1, 0); K.folhaDupla(o, [-0.3, 0.96, 0.46, 0.46, 0.96, 0.3, 0.44, 0.6, 0.36, -0.26, 0.55, 0.5], 0xb5ae9a, 0.3, 0, 1); }, MOVEL); // coberta com a toalha do altar
  movel('sino', 1, null, function (o) { K.torno(o, 'y', 10, [[0, 0, 0, 0.62, 0.62, 0x8a7440, 2], [0.12, 0, 0, 0.55, 0.55, 0x7a6a40, 2], [0.5, 0, 0, 0.36, 0.36, 0x75683f, 2], [0.85, 0, 0, 0.3, 0.3, 0x6f6a48, 2], [1.0, 0, 0, 0.12, 0.12, 0x6f6a48, 2]], { suave: 0.8, tampas: 2 }); cil(o, 0, 0.02, 0, 0.59, 0.32, 0.6, 10, 0x2a251a, 'y', 2); cil(o, 0, -0.12, 0, 0.08, 0.05, 0.4, 6, PRETO, 'y', 1); cl(o, -0.95, 1.0, -0.11, 0.95, 1.24, 0.11, M2, 63); }, { tom: 0.12, escala: 0.4, oc: 0.2, forca: 0.5 }, true);
  movel('capotes', 1, null, function (o) { cl(o, -1, 1.65, -0.05, 1, 1.75, 0, M2, 63 - 32); for (var i = 0; i < 5; i++) { var x = -0.8 + i * 0.4; if (i === 3) { cl(o, x - 0.02, 1.6, 0, x + 0.02, 1.7, 0.08, INOX, 63); continue; } K.perfil(o, [x - 0.16, 0.75, x + 0.16, 0.75, x + 0.14, 1.55, x, 1.68, x - 0.14, 1.55], 0.0, 0.16, 'z', 0x8a7638); cl(o, x - 0.165, 0.9, 0.16, x + 0.165, 0.98, 0.168, 0xb8b48f, 16); cil(o, x, 1.76, 0.08, 0.17, 0.07, 0.15, 6, 0x9a3a30, 'y', 2); } for (i = 0; i < 4; i++) cl(o, -0.92 + i * 0.4, 0, 0.0, -0.7 + i * 0.4, 0.32, 0.22, PRETO, FUNDO); }, PANO);
  movel('gancheira', 1, null, function (o) { vara(o, -1, 2.1, 0, 1, 2.1, 0, 0.04, 0.05, INOX); for (var i = 0; i < 6; i++) galho(o, [[-0.8 + i * 0.32, 2.08, 0, 0.01], [-0.8 + i * 0.32, 1.92, 0, 0.01], [-0.76 + i * 0.32, 1.86, 0.03, 0.01], [-0.72 + i * 0.32, 1.92, 0, 0.006]], 3, INOX); for (i = -1; i <= 1; i += 2) vara(o, i * 0.95, 2.1, 0, i * 0.95, 2.86, 0, 0.03, 0.03, INOX); }, null, true);
  movel('luminaria', 2, null, function (o, v) { var y = v ? -0.45 : -0.2; barra(o, -0.5, -0.2, 0, -0.5, 0, 0, 0.012, 0.012, PRETO); barra(o, 0.5, y, 0, 0.5, v ? -0.2 : 0, 0, 0.012, 0.012, PRETO); K.transformar(o, 0, (y - 0.2) / 2, 0, 0, 0, v ? -0.25 : 0); cl(o, -0.62, -0.03, -0.09, 0.62, 0.02, 0.09, 0x9aa09a, 63 - 8); cl(o, -0.6, -0.06, -0.05, 0.6, -0.03, 0.05, 0xb9bdb0, 8 + 16 + 32); K.semTransformar(o); }, null, true);
  movel('ventilador', 1, null, function (o) { vara(o, 0, -0.35, 0, 0, 0, 0, 0.025, 0.025, PRETO); cil(o, 0, -0.45, 0, 0.09, 0.11, 0.12, 7, M2, 'y', 3); for (var i = 0; i < 4; i++) { var a = i * 1.571 + 0.3, c = Math.cos(a), s = Math.sin(a), q = i === 2 ? -0.3 : 0; K.folhaDupla(o, [c * 0.1 - s * 0.06, -0.4, s * 0.1 + c * 0.06, c * 0.1 + s * 0.06, -0.41, s * 0.1 - c * 0.06, c * 0.62 + s * 0.07, -0.42 + q, s * 0.62 - c * 0.07, c * 0.62 - s * 0.07, -0.4 + q, s * 0.62 + c * 0.07], M1, 0, 1, 0); } }, null, true);
  movel('sucata-pilha', 2, ['caixote', 1], function (o, v) { var i, c = [COR.ferrugem, 0x6d7a80, 0x8a7a4c, 0x55625a, COR.ferrugemEscura]; for (i = 0; i < 9; i++) { var a = i * 2.4, r = 0.3 + (i % 3) * 0.28, y = i < 6 ? 0.1 : 0.42; K.transformar(o, Math.cos(a) * r, y + 0.1, Math.sin(a) * r, 0.3 * (i % 3 - 1), a, 0.35 * (i % 2 ? 1 : -1)); if (i % 4 === 1) cil(o, 0, 0, -0.5, 0.06, 0.06, 1, 6, c[i % 5], 'z', 3); else cl(o, -0.32, -0.1, -0.22, 0.32, 0.12, 0.22, c[i % 5], 63); } K.semTransformar(o); if (!v) { K.transformar(o, 0.1, 0.62, 0, 0.3, 0.5, 0.2); cl(o, -0.45, -0.04, -0.35, 0.45, 0.02, 0.35, 0x7f4a40, 63); K.semTransformar(o); } }, { tom: 0.14, escala: 0.3, ferrugem: 0.45, oc: 0.3, forca: 0.7, chao: true });
  movel('cela', 1, null, function (o) { // 2 m de grade de cela ao longo de X, 2,6 m de altura
    for (var i = 0; i < 9; i++) cl(o, -0.99 + i * 0.245, 0, -0.014, -0.962 + i * 0.245, 2.6, 0.014, 0x474d4c, 1 + 16 + 32); for (i = 0; i < 3; i++) cl(o, -1, [0.08, 1.2, 2.56][i], -0.022, 1, [0.13, 1.26, 2.62][i], 0.022, 0x3c4241, 4 + 16 + 32);
  }, { tom: 0.1, escala: 0.4, ferrugem: 0.3, corFerrugem: COR.ferrugemEscura });
  // ── versões leves dos móveis da Vila: um andar inteiro de cidade cabe na conta ─────────────
  movel('fogao-velho', 2, ['fogao', 1], function (o, v) {
    cl(o, -0.36, 0.08, -0.3, 0.36, 0.86, 0.28, 0xb8b4a4, PAREDE); cl(o, -0.33, 0, -0.26, 0.33, 0.08, 0.24, PRETO, 1 + 2 + 16); folha(o, [-0.34, 0.865, -0.28, 0.34, 0.865, -0.28, 0.34, 0.865, 0.26, -0.34, 0.865, 0.26], 0x3f4443, 0, 1, 0);
    for (var i = 0; i < 4; i++) cil(o, (i & 1 ? 0.17 : -0.17), 0.87, (i & 2 ? 0.13 : -0.15), 0.09, 0.08, 0.025, 6, PRETO, 'y', 2); folha(o, [-0.3, 0.72, 0.284, 0.3, 0.72, 0.284, 0.3, 0.82, 0.284, -0.3, 0.82, 0.284], 0x7c8178, 0, 0, 1);
    if (v) { cl(o, -0.3, 0.14, 0.28, 0.3, 0.17, 0.7, 0xa8a494, 63); folha(o, [-0.29, 0.18, 0.282, 0.29, 0.18, 0.282, 0.29, 0.66, 0.282, -0.29, 0.66, 0.282], PRETO, 0, 0, 1); } else { cl(o, -0.3, 0.18, 0.28, 0.3, 0.66, 0.31, 0xa8a494, PAREDE); folha(o, [-0.2, 0.28, 0.312, 0.2, 0.28, 0.312, 0.2, 0.52, 0.312, -0.2, 0.52, 0.312], 0x2f3b40, 0, 0, 1); cl(o, -0.26, 0.6, 0.31, 0.26, 0.63, 0.34, INOX, 4 + 8 + 16); cil(o, -0.17, 0.89, -0.15, 0.13, 0.13, 0.13, 8, 0x8a4a3c, 'y', 2); }
  }, ACO);
  movel('gaveteiro', 2, ['comoda', 1], function (o, v) {
    cl(o, -0.48, 0.06, -0.24, 0.48, 0.84, 0.22, M2, 1 + 2 + 16 + 32); cl(o, -0.52, 0.84, -0.26, 0.52, 0.89, 0.26, M3, FUNDO);
    for (var i = 0; i < 3; i++) { var y = 0.1 + i * 0.245, a = v && i !== 1, z = a ? 0.5 : 0.24; if (a) { cl(o, -0.42, y, 0.22, 0.42, y + 0.16, z, M2, 1 + 2); folha(o, [-0.42, y + 0.12, 0.23, 0.42, y + 0.12, 0.23, 0.42, y + 0.12, z, -0.42, y + 0.12, z], CORES_M.pano[i], 0, 1, 0); } cl(o, -0.44, y, z - 0.02, 0.44, y + 0.22, z, M1, a ? 63 : 1 + 2 + 4 + 16); cl(o, -0.05, y + 0.1, z, 0.05, y + 0.13, z + 0.025, 0x9a8a5a, 4 + 16); }
    if (v) folha(o, [0.5, 0.012, 0.3, 0.8, 0.012, 0.42, 0.7, 0.012, 0.75, 0.44, 0.012, 0.6], CORES_M.pano[3], 0, 1, 0);
  }, MOVEL);
  movel('cadeira-simples', 2, null, function (o, v) {
    if (v) K.transformar(o, 0, 0.2, 0.2, -Math.PI / 2, 0.5, 0); cl(o, -0.2, 0.42, -0.2, 0.2, 0.46, 0.2, M3, 63);
    for (var i = 0; i < 4; i++) { var x = i & 1 ? 0.17 : -0.17, z = i & 2 ? 0.17 : -0.17; cl(o, x - 0.02, 0, z - 0.02, x + 0.02, z < 0 ? 0.92 : 0.42, z + 0.02, M1, 1 + 2 + 16 + 32); } cl(o, -0.19, 0.62, -0.18, 0.19, 0.88, -0.155, M3, 4 + 8 + 16 + 32);
    if (v) K.semTransformar(o);
  }, MOVEL);
  movel('bacias', 2, null, function (o, v) { // toda vasilha da casa, à espera
    [[0, 0, 0.26, 0x6f8a94, 0.16], [0.5, 0.1, 0.2, 0x9a5a4a, 0.14], [0.2, 0.46, 0.17, 0xb5ad94, 0.26]].forEach(function (b, i) { if (v && i === 1) return; cil(o, b[0], 0, b[1], b[2] * 0.8, b[2], b[4], 8, b[3], 'y', 0); cil(o, b[0], b[4] * 0.45, b[1], b[2] * 0.85, b[2] * 0.85, 0.005, 8, v ? 0x4d4a3e : 0x53666b, 'y', 2); });
  }, PANO, true);
  movel('galao', 2, null, function (o, v) { // dois galões de 20 L; v 1: vazios, um caído
    for (var i = 0; i < 2; i++) { if (v && i) K.transformar(o, 0.5, 0.15, 0.1, 0, 0.6, Math.PI / 2); else K.transformar(o, i * 0.36, 0, i * 0.12, 0, 0, 0); K.torno(o, 'y', 7, [[0, 0, 0, 0.14, 0.14, v ? 0x9fb0b2 : 0x6f94a6, 2], [0.36, 0, 0, 0.14, 0.14, v ? 0x9fb0b2 : 0x6f94a6, 2], [0.45, 0, 0, 0.05, 0.05, 0x8fa9b2, 2], [0.5, 0, 0, 0.05, 0.05, 0x9a5a4a, 2]]); K.semTransformar(o); }
  }, PANO, true);
  movel('mesa-posta', 1, null, function (o) { // pratos, panela e copos, para pôr em cima da mesa
    var P = [[-0.42, 0.14], [0.4, 0.16], [0.02, -0.24]]; P.forEach(function (p) { cil(o, p[0], 0, p[1], 0.1, 0.12, 0.015, 8, ESMALTE, 'y', 2); cil(o, p[0] + 0.17, 0, p[1] - 0.06, 0.03, 0.035, 0.1, 5, 0x8aa0a6, 'y', 2); }); cil(o, 0.02, 0, 0.1, 0.13, 0.13, 0.14, 8, 0x6b7274, 'y', 2); cl(o, 0.14, 0.1, 0.08, 0.32, 0.12, 0.12, PRETO, FUNDO);
  }, ACO, true);
  movel('refrigerador', 2, ['geladeira', 1], function (o, v) {
    cl(o, -0.33, 0.06, -0.3, 0.33, 1.6, 0.26, 0xb5b3a6, PAREDE); cl(o, -0.3, 0, -0.26, 0.3, 0.06, 0.24, PRETO, 1 + 2 + 16); cl(o, -0.33, 1.2, 0.26, 0.33, 1.6, 0.31, 0xbdbbae, PAREDE);
    if (v) { folha(o, [-0.3, 0.1, 0.262, 0.3, 0.1, 0.262, 0.3, 1.14, 0.262, -0.3, 1.14, 0.262], 0x59605e, 0, 0, 1); for (var i = 1; i < 3; i++) cl(o, -0.3, 0.1 + i * 0.35, 0.24, 0.3, 0.12 + i * 0.35, 0.27, INOX, 4 + 16); K.folhaDupla(o, [0.33, 0.08, 0.28, 0.72, 0.08, 0.74, 0.72, 1.17, 0.74, 0.33, 1.17, 0.28], 0xb5b3a6, 0.7, 0, -0.6); } else { cl(o, -0.33, 0.08, 0.26, 0.33, 1.17, 0.31, 0xbdbbae, PAREDE); cl(o, -0.29, 0.7, 0.31, -0.25, 1.1, 0.35, INOX, 1 + 2 + 16); }
    cl(o, -0.29, 1.26, 0.31, -0.25, 1.46, 0.35, INOX, 1 + 2 + 16); folha(o, [0.02, 1.3, 0.312, 0.16, 1.3, 0.312, 0.16, 1.44, 0.312, 0.02, 1.44, 0.312], 0x9a5a4a, 0, 0, 1);
  }, ACO);
  movel('guarda-roupa', 2, ['armario', 1], function (o, v) {
    cl(o, -0.55, 0.08, -0.28, 0.55, 1.92, 0.26, M2, 1 + 2 + 32 + 4); cl(o, -0.6, 1.9, -0.3, 0.6, 1.98, 0.32, M3, 63); cl(o, -0.55, 0, -0.26, 0.55, 0.08, 0.24, M1, 1 + 2 + 16);
    if (!v) for (var s = 0; s < 2; s++) { moldura(o, [s ? 0.01 : -0.54, 0.1, 0.27, s ? 0.54 : -0.01, 0.1, 0.27, s ? 0.54 : -0.01, 1.88, 0.27, s ? 0.01 : -0.54, 1.88, 0.27], [0.08, 0.14], M3, M2, 0.0, 0, 0, 1); cl(o, s ? 0.03 : -0.06, 0.9, 0.275, s ? 0.06 : -0.03, 1.05, 0.3, 0x9a8a5a, 1 + 2 + 4 + 16); }
    else { folha(o, [-0.53, 0.1, -0.2, 0.53, 0.1, -0.2, 0.53, 1.88, -0.2, -0.53, 1.88, -0.2], 0x33281c, 0, 0, 1); folha(o, [-0.53, 0.4, -0.2, 0.53, 0.4, -0.2, 0.53, 0.4, 0.24, -0.53, 0.4, 0.24], M1, 0, 1, 0); for (s = 0; s < 2; s++) { var d = s ? 1 : -1; K.folhaDupla(o, [d * 0.55, 0.1, 0.27, d * 0.95, 0.1, 0.62, d * 0.95, 1.88, 0.62, d * 0.55, 1.88, 0.27], M3, d * -0.6, 0, 0.7); } K.folhaDupla(o, [-0.3, 0.9, 0, 0.0, 0.85, 0.05, 0.02, 1.7, 0, -0.28, 1.7, 0], CORES_M.pano[1], 0, 0, 1); folha(o, [-0.3, 0.012, 0.36, 0.3, 0.012, 0.4, 0.4, 0.012, 0.9, -0.2, 0.012, 0.8], CORES_M.pano[3], 0, 1, 0); }
  }, MOVEL);
  movel('mesa-simples', 1, null, function (o) { cl(o, -0.7, 0.72, -0.42, 0.7, 0.77, 0.42, M3, 63); for (var i = 0; i < 4; i++) { var x = i & 1 ? 0.6 : -0.6, z = i & 2 ? 0.34 : -0.34; cl(o, x - 0.035, 0, z - 0.035, x + 0.035, 0.72, z + 0.035, M1, 1 + 2 + 16 + 32); } cl(o, -0.6, 0.62, 0.35, 0.6, 0.72, 0.37, M2, 16); cl(o, -0.6, 0.62, -0.37, 0.6, 0.72, -0.35, M2, 32); }, MOVEL);
  movel('sofa-velho', 2, null, function (o, v) { var P = [0x5f7060, 0x7a5a50][v]; chanfrada(o, -0.92, 0.1, -0.4, 0.92, 0.44, 0.4, 0.05, P); cl(o, -0.92, 0.4, -0.42, 0.92, 0.88, -0.2, P, FUNDO); for (var s = -1; s <= 1; s += 2) cl(o, s > 0 ? 0.76 : -0.94, 0.1, -0.42, s > 0 ? 0.94 : -0.76, 0.64, 0.4, P, FUNDO); cl(o, -0.74, 0.44, -0.2, -0.02, 0.54, 0.38, v ? 0x86645a : 0x6b7d6b, FUNDO); K.transformar(o, 0.38, 0.44, 0.06, 0, v ? 0.5 : 0.06, v ? 0.2 : 0); cl(o, -0.36, 0, -0.26, 0.36, 0.1, 0.32, v ? 0x86645a : 0x6b7d6b, FUNDO); K.semTransformar(o); }, PANO);
  movel('colchonete', 2, null, function (o, v) { if (v) K.transformar(o, 0, 0, 0, -1.25, 0, 0); chanfrada(o, -0.42, 0, -0.92, 0.42, 0.13, 0.92, 0.03, 0xa39c86); cl(o, -0.32, 0.13, -0.86, 0.32, 0.22, -0.54, 0xb5b09e, 63 - 8); folha(o, [-0.44, 0.136, -0.1, 0.44, 0.136, -0.2, 0.52, 0.136, 0.8, -0.36, 0.136, 0.86], 0x6f7f86, 0, 1, 0); folha(o, [0.44, 0.136, -0.2, 0.62, 0.012, -0.12, 0.7, 0.012, 0.74, 0.52, 0.136, 0.8], 0x64737a, 0.6, 0.8, 0); if (v) K.semTransformar(o); }, PANO, true);
  movel('panos', 2, null, function (o, v) { [[0, 0, 0.3], [0.5, 0.2, 0.24], [0.1, 0.55, 0.26], [0.62, 0.7, 0.2]].forEach(function (p, i) { var r = p[2], c = CORES_M.pano[(i + v * 2) % 5], h = 0.05 + (i % 2) * 0.04; folha(o, [p[0] - r, 0.01, p[1] - r * 0.6, p[0] - r * 0.1, h, p[1], p[0] - r * 0.7, 0.01, p[1] + r], c, -0.3, 1, 0); folha(o, [p[0] - r, 0.01, p[1] - r * 0.6, p[0] + r * 0.9, 0.01, p[1] - r * 0.8, p[0] - r * 0.1, h, p[1]], c, 0, 1, -0.3); folha(o, [p[0] + r * 0.9, 0.01, p[1] - r * 0.8, p[0] + r, 0.01, p[1] + r * 0.7, p[0] - r * 0.7, 0.01, p[1] + r], c, 0.3, 1, 0.3); folha(o, [p[0] - r * 0.1, h, p[1], p[0] + r * 0.9, 0.01, p[1] - r * 0.8, p[0] - r * 0.7, 0.01, p[1] + r], c, 0, 1, 0.3); }); }, PANO, true);

  // ══ a casca ══════════════════════════════════════════════════════════════════════════════════
  var OF = Construcoes.oficina, ESP = 0.1, MEIA = Math.PI / 2, SEM = { longe: null }, bloco = OF.bloco;
  var LIMO = K.rgb(0x4b5238);
  function guardada(k, fazer) { var P = OF.pecas(); return P[k] || (P[k] = fazer()); }
  function geo(k, acab, fazer) { return guardada(k, function () { var o = new K.Obra(); o.variacao = 0.04; fazer(o); if (acab) K.acabar(o, acab); return K.geometria(o); }); }
  // [x0, x1, y0, y1] do buraco de cada tipo de aresta, em 2 m de parede
  function furo(t, H) {
    switch (t) {
      case 'J': return [0.5, 1.5, 1, 2.1]; case 'L': return [0.15, 1.85, 0.95, 2.2]; case 'P': case 'V': return [0.55, 1.45, 0, 2.1];
      case 'W': return [0.12, 1.88, 0.5, 2.4]; case 'Q': case 'R': return [0.1, 1.9, 0, 2.45]; case 'A': return [0.1, 1.9, 0, 2.4];
      case 'G': return [0, 2, 0, H > 3.1 ? 3 : 2.6]; case ' ': return [0, 2, 0, H];
    }
    return null;
  }
  // Onde fica e como gira o painel de cada beirada: a face de fora é a −Z do painel.
  function beirada(lado, k, LX, LZ) { return lado === 0 ? [k * 2, 0, 0] : lado === 1 ? [k * 2 + 2, LZ, 2] : lado === 2 ? [0, k * 2 + 2, 1] : [LX, k * 2, -1]; }
  function pano(o, x0, x1, y0, y1, z, T, lado) { // reboco com o barrado (ou o pé úmido) separado
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    var b = T.terreo ? (T.barra ? T.barra[0] : 0.5) : 0, Y = b > y0 + 0.02 && b < y1 - 0.02 ? [y0, b, y1] : [y0, y1], i, n0 = o.n.length;
    for (i = 0; i < Y.length - 1; i++) folha(o, [x0, Y[i], z, x1, Y[i], z, x1, Y[i + 1], z, x0, Y[i + 1], z], T.barra && Y[i + 1] <= b + 0.001 ? T.barra[1] : T.base, 0, 0, lado);
    K.superficie(o, n0, 5.5);
  }
  // Umidade que sobe do chão, escorrido embaixo do que é saliente e manchas largas
  function sujar(o, T, sem) {
    for (var i = 0; i < o.p.length; i += 3) {
      var x = o.p[i], y = o.p[i + 1], z = o.p[i + 2], f = 1 + 0.22 * (K.ruido(x * 0.9 + sem * 3.7, y * 0.7 + sem, z + 5) - 0.5), k = T.terreo ? (y < 0.03 ? 0.62 : y < 0.6 ? 0.16 : 0) : 0;
      if (T.chapa) f = 1; else if (y > 2.95 && T.ultimo) f *= 0.74; else if (y > 2.95 && T.H < 3.1) f *= 0.88; // acima de 3 m a parede continua (painelAlto): sem faixa escura no meio
      if (o.p[i + 2] < -ESP - 0.005 && !T.terreo) f *= 1.02;
      for (var e = 0; e < 3; e++) o.c[i + e] = (o.c[i + e] + (LIMO[e] * 0.7 - o.c[i + e]) * k) * f;
    }
  }
  function caixilho(o, h, cor, soleira, fina) { // moldura do vão: serve à rua e ao cômodo
    var l = fina ? 0.045 : 0.075, z0 = fina ? -0.125 : -0.145, z1 = 0.125;
    cl(o, h[0] - l, h[2], z0, h[0], h[3] + l, z1, cor, 1 + 16 + 32); cl(o, h[1], h[2], z0, h[1] + l, h[3] + l, z1, cor, 2 + 16 + 32); cl(o, h[0], h[3], z0, h[1], h[3] + l, z1, cor, 8 + 16 + 32);
    if (soleira) cl(o, h[0] - l - 0.05, h[2] - 0.07, z0 - 0.06, h[1] + l + 0.05, h[2], z1 + 0.03, soleira, 4 + 16 + 32);
  }
  function tabua(o, x0, x1, y, torta, z, i) { var c = i % 2 ? 0x6b5236 : 0x7a6247; K.folhaDupla(o, [x0, y, z, x1, y + torta, z, x1, y + torta + 0.19, z, x0, y + 0.19, z], c, 0, 0, -1); folha(o, [x0, y + 0.19, z, x1, y + torta + 0.19, z, x1, y + torta + 0.19, z + 0.05, x0, y + 0.19, z + 0.05], 0x8a7354, 0, 1, 0); }
  function vidro(o, x0, x1, y0, y1, feitio) { // só a rua o vê; por dentro é vão aberto
    var m = y0 + (y1 - y0) * 0.55, A = feitio === 3 ? 0x7d7563 : 0x2f3d44, B = feitio === 3 ? 0x8d8470 : 0x49606a, C = feitio === 2 ? 0x16191a : A;
    folha(o, [x0, y0, 0.03, x1, y0, 0.03, x1, m, 0.03, x0, m, 0.03], C, 0, 0, -1); folha(o, [x0, m, 0.03, x1, m, 0.03, x1, y1, 0.03, x0, y1, 0.03], B, 0, 0, -1);
    if (feitio === 2) { K.folhaDupla(o, [x0, y0, 0, x0 + 0.34, y0, 0, x0, y0 + 0.5, 0], 0x6f8891, 0, 0, -1); K.folhaDupla(o, [x1, y1, 0, x1 - 0.3, y1, 0, x1, y1 - 0.42, 0], 0x6f8891, 0, 0, -1); }
    if (feitio === 1) folha(o, [x0, y0, 0.028, x0 + (x1 - x0) * 0.4, y0, 0.028, x0 + (x1 - x0) * 0.3, y1, 0.028, x0, y1, 0.028], 0x8f866f, 0, 0, -1); // cortina
  }
  // Chapa em pé: um plano só. A onda, a emenda e a ferrugem saem do material (Malhas: superfície 6,5).
  function lata(o, x0, x1, y0, y1, z, cor) { var n0 = o.n.length; folha(o, [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], cor, 0, 0, -1); K.superficie(o, n0, 6.5); }
  // Um painel de fora: tipo de aresta, tema e sorte `v`. T = { k, base, claro, escuro, esq, barra, terreo, ultimo, mold, vene, grade, chapa, rolo, H }
  function painelFora(t, T, v) {
    return guardada('u|' + t + '|' + T.k + (T.terreo ? 't' : 'a') + (T.ultimo ? 'u' : '') + '|' + v, function () {
      var o = new K.Obra(), z = -ESP, H = 3, h = furo(t, T.H), i, s; o.variacao = 0.004;
      if (t === 'H') { // portão de chapa fechado
        lata(o, 0, 2, 0.04, H, z - 0.025, T.portao);
        cl(o, 0, 1.4, z - 0.09, 2, 1.52, z - 0.04, T.escuro, 4 + 8 + 32); cl(o, 0, 0.1, z - 0.09, 2, 0.24, z - 0.04, T.escuro, 4 + 8 + 32); if (v % 2) cl(o, 1.8, 0.95, z - 0.12, 1.88, 1.25, z - 0.05, PRETO, 1 + 2 + 32);
        sujar(o, T, v); return K.geometria(o);
      }
      if (!h && T.chapa) { // telha metálica em pé, com o pé enferrujado ou a mureta
        lata(o, 0, 2, 0.55, H, z, T.claro); if (!T.barra) { i = o.c.length; lata(o, 0, 2, 0, 0.55, z, T.claro); var fer = K.rgb(0x6e5040), cla = K.rgb(T.claro); for (; i < o.c.length; i += 3) { s = o.p[i + 1] < 0.1 ? 0.9 : 0; for (var e3 = 0; e3 < 3; e3++) o.c[i + e3] = cla[e3] + (fer[e3] - cla[e3]) * s; } }
        if (T.barra) cl(o, 0, 0, z - 0.06, 2, 0.55, z, T.barra[1], 4 + 32); // mureta
        sujar(o, T, v); return K.geometria(o);
      }
      if (!h) {
        if (v === 1 && T.terreo) { pano(o, 0, 1.1, 0, H, z, T, -1); pano(o, 1.1, 2, 0, H, z, T, -1); } else pano(o, 0, 2, 0, H, z, T, -1);
        if (v === 2 && T.terreo && !T.lisa) { // reboco caído, com o tijolo à mostra
          var C = [0x8a5a45, 0x7d5341, 0x94664f]; for (i = 0; i < 4; i++) { var a0 = 0.45 + acaso1(i + 3) * 0.2, a1 = 1.15 + acaso1(i + 8) * 0.35 - i * 0.12, yy = 0.14 + i * 0.16; folha(o, [a0, yy, z - 0.006, a1, yy, z - 0.006, a1 - 0.05, yy + 0.15, z - 0.006, a0 + 0.05, yy + 0.15, z - 0.006], C[i % 3], 0, 0, -1); }
        }
        sujar(o, T, v); return K.geometria(o);
      }
      if (t === 'G') { if (h[3] < H) pano(o, 0, 2, h[3], H, z, T, -1); cl(o, 0, h[3] - 0.12, z - 0.05, 2, h[3], ESP, T.escuro, 8 + 16 + 32); sujar(o, T, v); return K.geometria(o); }
      pano(o, 0, h[0], 0, H, z, T, -1); pano(o, h[1], 2, 0, H, z, T, -1); pano(o, h[0], h[1], 0, h[2], z, T, -1); pano(o, h[0], h[1], h[3], H, z, T, -1);
      sujar(o, T, v);
      if (t === 'J' || t === 'L') {
        var tab = v >= 10, fv = v % 10; caixilho(o, h, T.esq, T.claro, T.mold === 3 || t === 'L');
        if (fv !== 4) { vidro(o, h[0], h[1], h[2], h[3], fv); cl(o, 0.98, h[2], -0.02, 1.02, h[3], 0.02, T.esq, 16 + 32); if (t === 'L') { cl(o, 0.55, h[2], -0.02, 0.585, h[3], 0.02, T.esq, 16 + 32); cl(o, 1.415, h[2], -0.02, 1.45, h[3], 0.02, T.esq, 16 + 32); } else cl(o, h[0], 1.62, -0.02, h[1], 1.66, 0.02, T.esq, 16 + 32); }
        if (T.mold === 1) { cl(o, h[0] - 0.24, h[3] + 0.16, -0.24, h[1] + 0.24, h[3] + 0.26, z, T.claro, 4 + 8 + 32); cl(o, h[0] - 0.19, h[2] - 0.32, -0.125, h[1] + 0.19, h[2] - 0.07, z, T.claro, 8 + 32); }
        if (T.mold === 2) { folha(o, [h[0] - 0.2, h[3] + 0.08, z - 0.05, h[1] + 0.2, h[3] + 0.08, z - 0.05, 1, h[3] + 0.36, z - 0.05], T.claro, 0, 0, -1); folha(o, [h[0] - 0.2, h[3] + 0.08, z, h[0] - 0.2, h[3] + 0.08, z - 0.05, 1, h[3] + 0.36, z - 0.05, 1, h[3] + 0.36, z], T.claro, -0.4, 1, 0); folha(o, [h[1] + 0.2, h[3] + 0.08, z, h[1] + 0.2, h[3] + 0.08, z - 0.05, 1, h[3] + 0.36, z - 0.05, 1, h[3] + 0.36, z], T.claro, 0.4, 1, 0); }
        if (T.vene && t === 'J') { // venezianas: abertas ao lado, ou uma fechada
          for (s = 0; s < 2; s++) { var fe = fv === 3 && s === 0, x0 = s ? h[1] + 0.03 : h[0] - 0.47, x1 = x0 + 0.44, zf = z - 0.05; if (fe) { x0 = h[0] + 0.01; x1 = 0.99; zf = z - 0.03; } moldura(o, [x1, h[2], zf, x0, h[2], zf, x0, h[3], zf, x1, h[3], zf], [0.14, 0.07], T.vene, T.vene2, 0.02, 0, 0, -1); if (!fe) folha(o, s ? [x1, h[2], zf, x1, h[2], z, x1, h[3], z, x1, h[3], zf] : [x0, h[2], zf, x0, h[2], z, x0, h[3], z, x0, h[3], zf], T.vene, s ? 1 : -1, 0, 0); else K.folhaDupla(o, [x0, h[2], zf + 0.02, x1, h[2], zf + 0.02, x1, h[3], zf + 0.02, x0, h[3], zf + 0.02], T.vene2, 0, 0, 1); }
        }
        if (T.grade && T.terreo && !tab) { for (i = 0; i < 5; i++) { var gx = h[0] + 0.1 + i * (h[1] - h[0] - 0.2) / 4; K.folhaDupla(o, [gx - 0.012, h[2], z - 0.07, gx + 0.012, h[2], z - 0.07, gx + 0.012, h[3], z - 0.07, gx - 0.012, h[3], z - 0.07], 0x2f3433, 0, 0, -1); } for (i = 0; i < 1; i++) K.folhaDupla(o, [h[0] - 0.05, h[2] + 0.52 + i * 0.8, z - 0.075, h[1] + 0.05, h[2] + 0.52 + i * 0.8, z - 0.075, h[1] + 0.05, h[2] + 0.55 + i * 0.8, z - 0.075, h[0] - 0.05, h[2] + 0.55 + i * 0.8, z - 0.075], 0x2f3433, 0, 0, -1); }
        if (tab) for (i = 0; i < 3; i++) tabua(o, h[0] - 0.13, h[1] + 0.13, h[2] + 0.02 + i * 0.36 + acaso1(i + v) * 0.05, (acaso1(i * 3 + v) - 0.5) * 0.14, z - 0.09, i);
      } else if (t === 'P' || t === 'V') {
        caixilho(o, h, T.esq, null, T.mold === 3); cl(o, h[0] - 0.1, -0.08, -0.3, h[1] + 0.1, 0.015, 0.1, 0x86837a, 1 + 2 + 4 + 32);
        if (T.mold === 1 || T.mold === 2) cl(o, h[0] - 0.24, h[3] + 0.16, -0.26, h[1] + 0.24, h[3] + 0.27, z, T.claro, 63 - 16);
      } else if (t === 'W') {
        caixilho(o, h, T.metal, T.claro, true); cl(o, 0.98, h[2], -0.03, 1.02, h[3], 0.03, T.metal, 16 + 32);
        var G = 0x7d969c, G2 = 0x5f7a82; // o que sobrou do vidro, nos caixilhos
        if (v % 3 !== 1) { K.folhaDupla(o, [h[0], h[2], 0, 0.98, h[2], 0, 0.7, h[2] + 0.24, 0, 0.35, h[2] + 0.16, 0, h[0], h[2] + 0.7, 0], G2, 0, 0, -1); K.folhaDupla(o, [h[0], h[3], 0, 0.98, h[3], 0, 0.98, h[3] - 0.5, 0, 0.62, h[3] - 0.2, 0, h[0], h[3] - 0.55, 0], G, 0, 0, -1); }
        if (v % 3 !== 2) { K.folhaDupla(o, [h[1], h[2], 0, h[1], h[2] + 0.9, 0, 1.55, h[2] + 0.3, 0, 1.02, h[2] + 0.12, 0, 1.02, h[2], 0], G2, 0, 0, -1); K.folhaDupla(o, [h[1], h[3], 0, 1.3, h[3], 0, h[1], h[3] - 0.6, 0], G, 0, 0, -1); }
        if (v % 3 === 2) for (i = 0; i < 3; i++) tabua(o, 0.98, 1.95, 0.7 + i * 0.55, (acaso1(i) - 0.5) * 0.16, z - 0.06, i);
      } else if (t === 'Q' || t === 'R') {
        var ab = t === 'Q' ? 2.12 : [0.03, 1.25, 2.12][v % 3], n = Math.max(1, Math.round((h[3] - ab) / 0.35)), C1 = T.rolo, C2 = T.rolo2;
        for (s = 0; s < 2; s++) cl(o, s ? 1.86 : 0.02, 0, -0.15, s ? 1.98 : 0.14, h[3], 0.1, T.metal, 1 + 2 + 32 + 16);
        cl(o, 0.02, h[3] - 0.03, -0.3, 1.98, 2.86, z, T.metal, 1 + 2 + 4 + 8 + 32);
        for (i = 0; i < n; i++) { var ya = ab + (h[3] - ab) * i / n, yb = ab + (h[3] - ab) * (i + 1) / n; folha(o, [0.12, ya, -0.045, 1.88, ya, -0.045, 1.88, yb, -0.02, 0.12, yb, -0.02], i % 2 ? C1 : C2, 0, -0.15, -1); }
        folha(o, [0.12, ab, -0.01, 1.88, ab, -0.01, 1.88, h[3], -0.01, 0.12, h[3], -0.01], C2, 0, 0, 1); cl(o, 0.12, ab - 0.03, -0.07, 1.88, ab + 0.04, 0.0, T.metal, 8 + 16 + 32 + 4);
      } else if (t === 'A') {
        caixilho(o, h, T.metal, null, true); cl(o, h[0], 2.1, -0.04, h[1], 2.15, 0.04, T.metal, 4 + 8 + 16 + 32); cl(o, h[0] - 0.05, -0.08, -0.35, h[1] + 0.05, 0.012, 0.1, 0x86837a, 1 + 2 + 4 + 32); K.folhaDupla(o, [h[0], h[3], 0, 1.2, h[3], 0, 0.7, 2.15, 0, h[0], 2.15, 0], 0x7d969c, 0, 0, -1);
        K.folhaDupla(o, [h[0], 0, 0.05, h[0] + 0.12, 0, 0.75, h[0] + 0.12, 2.08, 0.75, h[0], 2.08, 0.05], T.metal, 1, 0, 0); // uma folha escancarada
      }
      return K.geometria(o);
    });
  }
  // A faixa acima de 3 m nos prédios de pé-direito alto. t: '#' cega, 'B' basculante, '-' aberta
  function painelAlto(t, T, alto) {
    return guardada('ualto|' + t + '|' + T.k + '|' + alto, function () {
      var o = new K.Obra(), z = -ESP, h = alto - 3, i, y0 = Math.max(0.25, h - 1.35), y1 = h - 0.45; o.variacao = 0.02;
      function faixa(a, b) { if (T.chapa) lata(o, 0, 2, a, b, z, T.claro); else { var n0 = o.n.length; folha(o, [0, a, z, 2, a, z, 2, b, z, 0, b, z], T.base, 0, 0, -1); K.superficie(o, n0, 5.5); } }
      if (t === 'B') { faixa(0, y0); faixa(y1, h); folha(o, [0, y0, 0.0, 2, y0, 0.0, 2, y1, 0.0, 0, y1, 0.0], 0x3f535b, 0, 0, -1); for (i = 0; i < 3; i++) cl(o, i * 0.66, y0, -0.05, i * 0.66 + 0.04, y1, 0.03, T.metal, 16 + 32); cl(o, 0, y0 - 0.05, -0.17, 2, y0, z, T.metal, 4 + 8 + 32); K.folhaDupla(o, [0.7, y0 + 0.05, -0.22, 1.3, y0 + 0.05, -0.22, 1.3, y1 - 0.1, -0.02, 0.7, y1 - 0.1, -0.02], 0x55707a, 0, 0.4, -1); }
      else faixa(0, h);
      for (i = 0; i < o.p.length; i += 3) { var f = T.chapa ? 1 : 1 + 0.2 * (K.ruido(o.p[i] + 3, o.p[i + 1] + 9, 1) - 0.5); if (o.p[i + 1] > h - 0.02) f *= 0.8; o.c[i] *= f; o.c[i + 1] *= f; o.c[i + 2] *= f; }
      return K.geometria(o);
    });
  }
  // Lado cego de quem encosta no vizinho: uma empena só, rente à divisa, com as manchas de chuva
  function empena(LZ, alto, T, telha) {
    return guardada('uempena|' + LZ + '|' + alto + '|' + telha + '|' + T.k + '|' + (T.pint || 0), function () { // olha para −X, z de −0,1 a LZ + 0,1
      var o = new K.Obra(), i, j, n = 2, Y = [0, 0.7, alto * 0.62, alto], b = K.rgb(T.base), cz = K.rgb(0x8f8a7c), z = function (q) { return -ESP + (LZ + ESP * 2) * q / n; }; o.variacao = 0.02;
      for (i = 0; i < n; i++) for (j = 0; j < 3; j++) folha(o, [0, Y[j], z(i), 0, Y[j], z(i + 1), 0, Y[j + 1], z(i + 1), 0, Y[j + 1], z(i)], T.base, -1, 0, 0);
      if (telha) folha(o, [0, alto, -ESP, 0, alto, LZ + ESP, 0, alto + telha, LZ / 2], T.base, -1, 0, 0);
      for (i = 0; i < o.p.length; i += 3) { var y = o.p[i + 1], f = 0.78 + 0.34 * K.ruido(o.p[i + 2] * 0.5, y * 0.4, 3) - (y > alto - 0.1 ? 0.14 : 0), k = y < 0.05 ? 0.55 : 0; for (j = 0; j < 3; j++) { var c = b[j] * 0.45 + cz[j] * 0.55; o.c[i + j] = (c + (LIMO[j] * 0.7 - c) * k) * f; } }
      K.superficie(o, 0, 5.5);
      if (T.pint) { // reclame antigo pintado na empena, já quase sem cor: faixa, moldura e um círculo
        var c0 = [0x7f8f92, 0x9a7f6c, 0x86917c][T.pint % 3], c1 = [0xa39c86, 0x8a9294, 0xa8947a][T.pint % 3], e0 = LZ * 0.52; folha(o, [-0.004, alto * 0.42, e0, -0.004, alto * 0.42, e0 + 3.4, -0.004, alto * 0.88, e0 + 3.4, -0.004, alto * 0.88, e0], c0, -1, 0, 0); folha(o, [-0.008, alto * 0.5, e0, -0.008, alto * 0.5, e0 + 3.4, -0.008, alto * 0.58, e0 + 3.4, -0.008, alto * 0.58, e0], c1, -1, 0, 0); folha(o, [-0.008, alto * 0.62, e0 + 1.7, -0.008, alto * 0.73, e0 + 2.3, -0.008, alto * 0.84, e0 + 1.7, -0.008, alto * 0.73, e0 + 1.1], c1, -1, 0, 0);
      }
      return K.geometria(o);
    });
  }

  // ── por dentro ─────────────────────────────────────────────────────────────────────────────
  // Acabamento de cada cômodo: parede, barrado [altura, cor], rodapé e piso [desenho, cor, cor].
  var TINTAS = [0xb7ad95, 0xa3ad9c, 0xb8a288, 0x9da9ab];
  var ACAB = {
    sala: { piso: ['taco', 0x80603f, 0x8f6e4a], rod: 0x5c4a38 }, quarto: { piso: ['taco', 0x866646, 0x765a3c], rod: 0x5c4a38 }, corredor: { piso: ['ladrilho', 0x8a5a45, 0xa99c80], rod: 0x5c4a38 },
    cozinha: { parede: 0xb8b5a4, barra: [1.5, 0xa3b1af], rod: 0x6f7d7c, piso: ['ladrilho', 0x7c8a88, 0xb1ab98] }, banheiro: { parede: 0xb4b5aa, barra: [1.5, 0x8fa6a5], rod: 0x6a7c7c, piso: ['ladrilho', 0x9aa39c, 0x87938f] },
    loja: { piso: ['ceramica', 0x9a8f7a, 0x8c826f], rod: 0x6a5f50 }, deposito: { parede: 0xa09a88, rod: 0x7c776a, piso: ['cimento', 0x8a877d, 0x807d73] }, escada: { barra: [1.1, 0x7f8c86], rod: 0x4f5a56, piso: ['cimento', 0x8f8b80, 0x868277] },
    hospital: { parede: 0xb9bdb2, barra: [1.2, 0x86a196], rod: 0x5f7a70, piso: ['ceramica', 0xa3a99f, 0x979e95] }, escritorio: { parede: 0xb2aa96, rod: 0x5c4a38, piso: ['taco', 0x7a6044, 0x86694b] }, publico: { parede: 0xb8b29e, barra: [1.1, 0x86968a], rod: 0x55625a, piso: ['ladrilho', 0x9d9786, 0x928c7c] },
    igreja: { parede: 0xc3bca8, barra: [1.3, 0x94897a], rod: 0x6d6456, piso: ['ladrilho', 0xa79a80, 0x8a6b55] }, mercado: { parede: 0xb7b6a8, barra: [0.9, 0x9a6a50], rod: 0x5f5548, piso: ['ceramica', 0xa8a493, 0x9d9988] }, galpao: { parede: 0x7f8786, barra: [0.6, 0x85827a], rod: 0x716e66, piso: ['cimento', 0x817e75, 0x767369] }, usina: { parede: 0x746f63, barra: [1.45, 0x565c48], rod: 0x3a4032, piso: ['cimento', 0x6f6c62, 0x64625a] }, frio: { parede: 0xaab4b2, rod: 0x7f8a88, piso: ['cimento', 0x9aa09b, 0x8f9591] },
  };
  var DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  /** Células que o lance `e` = { i, j, d, de } ocupa: por elas passa o buraco do andar de cima. */
  function doLance(e) { return [[e.i, e.j], [e.i + DIR[e.d][0], e.j + DIR[e.d][1]]]; }
  function buracos(A, a) { var r = Object.create(null); (A.escadas || []).forEach(function (e) { if (e.de === a - 1) doLance(e).forEach(function (c) { r[c[0] + ',' + c[1]] = 1; }); }); return r; }

  // Tudo o que é parede, piso e forro de um andar, visto de dentro, em três malhas: `vista` (cômodos abertos
  // para a rua: desenham-se com a casca, ou da calçada se veria o prédio vazado), `poco` (onde passa a
  // escada: aparece também dos andares vizinhos) e `resto`.
  function meioTom(a, b) { return ((a >> 16 & 255) + (b >> 16 & 255) >> 1) << 16 | ((a >> 8 & 255) + (b >> 8 & 255) >> 1) << 8 | (a & 255) + (b & 255) >> 1; }
  function interno(p, A, a, L, D, cor, alto) {
    var chave = 'udentro|' + p.arq + '|' + a + '|' + cor + '|' + (D ? D.k : '');
    var P = OF.pecas(), r = {}, nomes = ['vista', 'poco', 'resto'], q;
    if (P[chave + '|ok']) { for (q = 0; q < 3; q++) r[nomes[q]] = P[chave + '|' + nomes[q]] || null; return r; }
    var pl = A.plantas[a], nx = A.nx, nz = A.nz, An = L.andares[a], sala = An.sala, O = {}, fim = [], onde = [], furos = buracos(A, a), sobe = buracos(A, a + 1), HP = A.divisoria || alto, i, j, k;
    for (q = 0; q < 3; q++) { O[nomes[q]] = new K.Obra(); O[nomes[q]].variacao = 0.004; }
    for (k = 0; k < An.S.length; k++) { fim[k] = A.salaPadrao || 'sala'; onde[k] = 'resto'; for (i = 0; i < An.S[k].j.length; i++) if (!a && 'VWRQAG P'.indexOf(An.S[k].j[i].t) >= 0) onde[k] = 'vista'; if (A.hall) onde[k] = 'vista'; }
    (A.salas && A.salas[a] || []).forEach(function (s) { fim[sala[s[1] * nx + s[0]]] = s[2]; });
    for (var c in furos) { k = c.split(','); k = sala[k[1] * nx + +k[0]]; if (onde[k] === 'resto') onde[k] = 'poco'; } for (c in sobe) { k = c.split(','); k = sala[k[1] * nx + +k[0]]; if (onde[k] === 'resto') onde[k] = 'poco'; }
    function acab(k) { var f = ACAB[fim[k]], g = D && D.salas && D.salas.indexOf(fim[k]) >= 0 ? D : null; return { parede: (g && g.parede) || f.parede || cor, barra: g && g.barra !== undefined ? g.barra : f.barra, azulejo: fim[k] === 'cozinha' || fim[k] === 'banheiro' || fim[k] === 'hospital', rod: f.rod, piso: (g && g.piso) || f.piso }; }
    function face(o, h, f, H, rodape) { // a face +Z do painel, com o buraco h
      function faixa(x0, x1, y0, y1) {
        if (x1 - x0 < 0.02 || y1 - y0 < 0.02) return;
        var Y = [y0], b = f.barra ? f.barra[0] : 0, w;
        if (y0 < 0.11 && y1 > 0.13) Y.push(0.12); if (b > y0 + 0.13 && b < y1 - 0.02) Y.push(b); if (A.alas) { if (H > 3.1 && y0 < 2.9 && y1 > 3.2) Y.push(2.4); } else if (y0 < 1.9 && y1 > 2.3) Y.push(2.1); /* o alto dos vãos, na parede toda: sem ele a luz pintada mudava em degrau ao lado da porta */ Y.push(y1);
        var n0 = o.n.length, az = f.azulejo && b ? 1 : 0; for (w = 0; w < Y.length - 1; w++) folha(o, [x0, Y[w], ESP, x1, Y[w], ESP, x1, Y[w + 1], ESP, x0, Y[w + 1], ESP], Y[w + 1] < 0.13 ? f.rod : Y[w + 1] <= b + 0.001 ? f.barra[1] : f.parede, 0, 0, 1), K.superficie(o, n0, az && Y[w + 1] <= b + 0.001 ? 4.5 : 6), n0 = o.n.length;
      }
      if (!h) return faixa(0, 2, 0, H);
      faixa(0, h[0], 0, H); faixa(h[1], 2, 0, H); faixa(h[0], h[1], 0, h[2]); faixa(h[0], h[1], h[3], H);
    }
    function aresta(t, i2, j2, deZ, ca, cb) { // ca: célula do lado −; cb: do lado +
      if (t === ' ') return;
      var fora = ca < 0 || cb < 0, H = fora ? alto : HP, h = furo(t, H), o, k;
      for (var s = 0; s < 2; s++) { // s = 1: a face que olha para o lado + (Z ou X)
        var cel = s ? cb : ca; if (cel < 0) continue; k = sala[cel]; o = O[onde[k]];
        if (deZ) K.transformar(o, i2 * 2, 0, s ? j2 * 2 + 2 : j2 * 2, 0, s ? MEIA : -MEIA, 0); else K.transformar(o, s ? i2 * 2 : i2 * 2 + 2, 0, j2 * 2, 0, s ? 0 : Math.PI, 0);
        if (t === 'M') { folha(o, [0, 0, ESP, 2, 0, ESP, 2, 1, ESP, 0, 1, ESP], acab(k).parede, 0, 0, 1); if (s || ca < 0 || cb < 0) cl(o, 0, 1, -ESP - 0.04, 2, 1.06, ESP + 0.04, 0x7f6a4c, 63); }
        else if (t === 'H') folha(o, [0, 0, 0.09, 2, 0, 0.09, 2, 3, 0.09, 0, 3, 0.09], A.portaoDentro || 0x6a5f58, 0, 0, 1), H > 3.1 && folha(o, [0, 3, ESP, 2, 3, ESP, 2, H, ESP, 0, H, ESP], acab(k).parede, 0, 0, 1);
        else face(o, h, acab(k), H);
        if (!fora && s && h && (t === 'P' || t === 'V')) { // guarnição de madeira
          var g = A.guarnicao || 0x6a4f36, g0 = o.p.length, S = 0.012 /* sobra para dentro do vão: rente a ele, a quina da parede piscava em pontos brancos */; cl(o, h[0] - 0.07, 0, -0.13, h[0] + S, h[3] + 0.07, 0.13, g, 1 + 2 + 16 + 32); cl(o, h[1] - S, 0, -0.13, h[1] + 0.07, h[3] + 0.07, 0.13, g, 1 + 2 + 16 + 32); cl(o, h[0], h[3] - S, -0.13, h[1], h[3] + 0.07, 0.13, g, 4 + 8 + 16 + 32); K.madeirar(o, g0);
        } else if (!fora && s && t === 'G') cl(o, 0, h[3], -ESP, 2, h[3] + 0.02, ESP, 0x8a8576, 8);
        K.semTransformar(o);
      }
    }
    for (j = 0; j <= nz; j++) for (i = 0; i < nx; i++) aresta(OF.arestaX(pl, i, j), i, j, false, j ? (j - 1) * nx + i : -1, j < nz ? j * nx + i : -1);
    for (i = 0; i <= nx; i++) for (j = 0; j < nz; j++) aresta(OF.arestaZ(pl, i, j), i, j, true, i ? j * nx + i - 1 : -1, i < nx ? j * nx + i : -1);
    // quinas soltas e pontas de parede: um montante fecha a fresta entre as faces
    function parede(t) { return t !== ' ' && t !== 'M' && t !== 'G'; }
    for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) {
      var n = i > 0 && parede(OF.arestaX(pl, i - 1, j)), s2 = i < nx && parede(OF.arestaX(pl, i, j)), u = j > 0 && parede(OF.arestaZ(pl, i, j - 1)), w2 = j < nz && parede(OF.arestaZ(pl, i, j)), tot = n + s2 + u + w2, beira = i === 0 || j === 0 || i === nx || j === nz;
      if (!tot || tot > 2 || (tot === 2 && (n && s2 || u && w2)) || beira) continue;
      var cel = limitar(j, 0, nz - 1) * nx + limitar(i, 0, nx - 1), ok = O[onde[sala[cel]]]; cl(ok, i * 2 - 0.115, 0, j * 2 - 0.115, i * 2 + 0.115, HP, j * 2 + 0.115, acab(sala[cel]).parede, 1 + 2 + 16 + 32);
    }
    function encosta(vi, vj) { return vi === 0 || vj === 0 || vi === nx || vj === nz || parede(OF.arestaX(pl, vi - 1, vj)) || parede(OF.arestaX(pl, vi, vj)) || parede(OF.arestaZ(pl, vi, vj - 1)) || parede(OF.arestaZ(pl, vi, vj)); }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var ck = i + ',' + j, ks = sala[j * nx + i], op = O[onde[ks]], x = i * 2, z = j * 2, f2 = acab(ks).piso, i0;
      if (!furos[ck]) {
        i0 = op.p.length; // a cor é uma só: régua, junta e xadrez são do material (Malhas: grão)
        if (f2[0] === 'taco') for (k = 0; k < 2; k++) folha(op, [x + k, 0, z, x + k + 1, 0, z, x + k + 1, 0, z + 2, x + k, 0, z + 2], f2[1], 0, 1, 0);
        else if (f2[0] === 'ladrilho') for (k = 0; k < 4; k++) folha(op, [x + (k & 1), 0, z + (k >> 1), x + (k & 1) + 1, 0, z + (k >> 1), x + (k & 1) + 1, 0, z + (k >> 1) + 1, x + (k & 1), 0, z + (k >> 1) + 1], meioTom(f2[1], f2[2]), 0, 1, 0);
        else folha(op, [x, 0, z, x + 2, 0, z, x + 2, 0, z + 2, x, 0, z + 2], f2[1], 0, 1, 0);
        K.superficie(op, i0, f2[0] === 'taco' ? 2 : f2[0] === 'ladrilho' ? 3 : f2[0] === 'ceramica' ? 4 : 5);
        for (k = i0; k < op.p.length; k += 3) { var vx = op.p[k] / 2, vz = op.p[k + 2] / 2, m = (vx % 1 || vz % 1 ? 0.97 : encosta(vx, vz) ? 0.72 : 1) * (0.86 + 0.28 * K.ruido(op.p[k] * 0.8, 4, op.p[k + 2] * 0.8)); op.c[k] *= m; op.c[k + 1] *= m; op.c[k + 2] *= m; }
      } else for (k = 0; k < 4; k++) { // a espessura da laje na boca da escada
        var di = [0, 1, 0, -1][k], dj = [-1, 0, 1, 0][k]; if (furos[(i + di) + ',' + (j + dj)]) continue;
        var xa = x + (di > 0 ? 2 : 0), xb = x + (di < 0 ? 0 : 2), za = z + (dj > 0 ? 2 : 0), zb = z + (dj < 0 ? 0 : 2); folha(op, [xa, -0.16, za, xb, -0.16, zb, xb, 0, zb, xa, 0, za], 0x86827a, -di, 0, -dj);
      }
      if (!A.semForro && !sobe[ck] && !(A.semForroEm && A.semForroEm[ck])) { i0 = op.p.length; var yf = (A.divisoria && A.forroBaixo && A.forroBaixo[ck] ? A.divisoria : alto) - 0.14; folha(op, [x, yf, z, x + 2, yf, z, x + 2, yf, z + 2, x, yf, z + 2], 0xaaa698, 0, -1, 0); for (k = i0; k < op.p.length; k += 3) { m = encosta(op.p[k] / 2, op.p[k + 2] / 2) ? 0.78 : 1; op.c[k] *= m; op.c[k + 1] *= m; op.c[k + 2] *= m; } }
    }
    if (A.dentroMais) A.dentroMais(O, a, K);
    for (q = 0; q < 3; q++) if (O[nomes[q]].p.length) r[nomes[q]] = P[chave + '|' + nomes[q]] = K.geometria(O[nomes[q]]); else r[nomes[q]] = null;
    P[chave + '|ok'] = {};
    return r;
  }

  // ── a montagem ─────────────────────────────────────────────────────────────────────────────
  var ESQ = [0x6b4a35, 0x4f6a5a, 0x55707f, 0x7a4438, 0x8c8f88], ROLOS = [[0x7d8683, 0x727a78], [0x6f8272, 0x647668], [0x8a7a5c, 0x7d6e53], [0x66788a, 0x5b6b7b], [0x8c5a4a, 0x7f5143]];
  /** O tema da fachada: o que as cores do mapa e o acaso do prédio decidem. */
  function tema(X) {
    var p = X.p, A = X.A, F = X.F, s = p.feitio, est = A.estilo !== undefined ? A.estilo : s % 3, pal = A.paleta || X.pal, e = est === 2 ? 4 : (s >> 2) % 4, ro = (s >> 4) % 5;
    var T = { est: est, base: pal.base, claro: pal.claro, escuro: pal.escuro, esq: A.esquadria || ESQ[e], metal: est === 2 ? 0x868c8b : 0x50575a, barra: F.barrado ? [0.95, F.barrado] : A.barra || (est === 1 ? [0.95, pal.escuro] : null), mold: A.mold !== undefined ? A.mold : est === 0 ? 1 : est === 1 ? 2 : 3, vene: est === 1 && !A.semVene ? [0x5a7365, 0x5c7788, 0x7a5a42, 0x6a7a72][e % 4] : 0, vene2: [0x4a6054, 0x4c6473, 0x664a36, 0x59675f][e % 4], pint: A.colado && s % 3 === 1 ? 1 + s % 5 : 0, grade: !!A.grade, chapa: !!A.chapa, rolo: ROLOS[ro][0], rolo2: ROLOS[ro][1], portao: A.portao || 0x7a4038, portao2: A.portao2, H: X.alto, terreo: true, ultimo: false, cor: X.nome };
    T.k = [A.paleta ? p.arq : X.nome, est, e, ro, F.barrado || 0, A.chapa ? 1 : 0, A.grade ? 1 : 0, T.portao].join('.');
    return T;
  }
  function andarDe(T, a, n) { return Object.assign({}, T, { terreo: a === 0, ultimo: a === n - 1 && T.H < 3.1 }); }
  function vazio(A, t) { return t === ' ' && A.aberto; }

  var TETO_COLADO = 1790;
  function casca(X) {
    var A = X.A, p = X.p, nx = X.nx, nz = X.nz, LX = X.LX, LZ = X.LZ, T = tema(X), a, r = Math.min(p.hx, p.hz), bx = A.hall ? X.mx(A.hall.U / 2 - A.hall.u0, LZ / 2) : p.x, bz = A.hall ? X.mz(A.hall.U / 2 - A.hall.u0, LZ / 2) : p.z, br = A.hall ? 26 : r, corD = (X.F.dentro && X.F.dentro.parede) || A.corDentro || TINTAS[(p.feitio >> 3) % 4], D = X.F.dentro || null, H = X.alto, andares = X.andares;
    p.corDentro = corD; p.tema = T; X.T = T; X.guarda = geo;
    if (window.__PULSY_TEST__ && window.__PULSY_TEST__.perfil) { var por0 = X.por; X.por = function (cam, g) { (window.__PULSY_TEST__.perfil[p.id] || (window.__PULSY_TEST__.perfil[p.id] = [])).push(Array.prototype.slice.call(arguments)); return por0.apply(null, arguments); }; }
    // os enfeites que não fazem falta (caixa-d'água, antena, varal, fio, ar-condicionado) só entram enquanto a
    // casa colada couber no orçamento de triângulos de fora: ficam para o fim, por ordem de importância
    var porC = X.por, conta = 0, fila = [];
    X.enfeite = function (ordem, custo, f) { if (A.colado) fila.push([ordem, custo, f]); else f(); };
    X.somar = function (n) { conta += n; };
    X.enfeitar = function () { fila.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (e) { if (conta + e[1] <= TETO_COLADO) e[2](); }); fila.length = 0; };
    if (A.colado) X.por = function (cam, g) { if (!cam && g) conta += Malhas.triangulos(g); return porC.apply(null, arguments); };
    X.box = function (cam, x, y, z, lx, ly, lz, cor, op) { X.por(cam, bloco(1, 1, 1, cor), x, y, z, 0, op || SEM, lx, ly, lz); }; // caixa centrada em x e z, apoiada em y
    X.peca = function (k, x, y, z, q, fazer, op) { X.por(0, geo(k, null, fazer), x, y, z, q || 0, op || SEM); };
    X.mais(function () { // o embasamento e o bloco de tudo o que é de fora
      Cenario.bloco(X.obra, bx, bz, br); if (p.urbano) X.obra.blocos[X.obra.blocos.length - 1].casa = p; // a fachada pintada some quando este bloco aparece
      X.por(0, bloco(1, 1, 1, 0x6e6f6b), LX / 2, -1.42, LZ / 2, 0, { longe: null, tom: 0.8 }, LX + (A.colado ? 0 : 0.24), 1.4, LZ + 0.24);
      X.caixa(LX / 2, LZ / 2, LX / 2 + (A.colado ? 0 : ESP), LZ / 2 + ESP, -1.4, 1.4, 'piso');
    });
    function lado(a2, qual) {
      var pl = A.plantas[a2], n = qual < 2 ? nx : nz, k, Ta = andarDe(T, a2, andares), y = a2 * H;
      if (A.colado && qual > 1) { if (!a2) X.por(0, empena(LZ, andares * H, T, A.telhado && T.est === 1 ? A.queda : 0), qual === 2 ? 0 : LX, 0, qual === 2 ? 0 : LZ, qual === 2 ? 0 : 2, SEM); return; }
      for (k = 0; k < n; k++) {
        var t = qual === 0 ? OF.arestaX(pl, k, 0) : qual === 1 ? OF.arestaX(pl, k, nz) : OF.arestaZ(pl, qual === 2 ? 0 : nx, k), B = beirada(qual, k, LX, LZ), sx = qual < 2 ? k * 2 : (qual === 2 ? 0 : LX), sz = qual < 2 ? (qual ? LZ : 0) : k * 2, q = OF.acaso(p.feitio % 509, sx + a2 * 31, sz + qual * 7), v = Math.floor(q * 97) % 3;
        if (t !== ' ') {
          if (t === 'J') v = (q < 0.3 ? 0 : q < 0.5 ? 1 : q < 0.78 ? 2 : 3) + (OF.tampada(p, a2, sx, sz, qual > 1) ? 10 : 0); else if (t === 'L') v = q < 0.5 ? 0 : 2; else if (t === 'R') { var ro = OF.rolo(p, sx, sz, qual > 1); v = ro === 0 ? 0 : ro < 2 ? 1 : 2; } else if (t === 'P' || t === 'V' || t === 'Q' || t === 'A' || t === 'G') v = 0;
          X.por(0, painelFora(t, qual === 1 && T.est < 3 && !A.nobre ? fundos(Ta) : Ta, v), B[0], y, B[1], B[2], SEM);
        }
        if (H > 3.01) { var alto = A.cima ? A.cima[qual][k] || '#' : '#'; if (alto !== '-') X.por(0, painelAlto(alto, T, H), B[0], y + 3, B[1], B[2], SEM); }
      }
    }
    if (T.chapa && !A.hall) X.mais(function () { for (var i = 0; i < 4; i++) X.box(0, i & 1 ? LX + 0.04 : -0.04, 0, i & 2 ? LZ + 0.04 : -0.04, 0.2, andares * H, 0.2, T.escuro); }); // cantoneira: fecha a quina das duas chapas
    // os fundos não têm enfeite
    function fundos(Ta) { return Ta.fund || (Ta.fund = Object.assign({}, Ta, { k: Ta.k + 'f', mold: 3, vene: 0, barra: X.F.barrado ? null : Ta.barra })); }
    function vaos(a2) { // colisão das paredes e as portas
      var pl = A.plantas[a2], y = a2 * H, i, j, HP = A.divisoria || H;
      function corrida(deZ, i0, n, H2) { var ini = -1; for (var k = 0; k <= n; k++) { var t = k < n ? (deZ ? OF.arestaZ(pl, i0, k) : OF.arestaX(pl, k, i0)) : ' '; if (t === '#' || t === 'H') { if (ini < 0) ini = k; continue; } if (ini < 0) continue; var c0 = ini * 2 - ESP, c1 = k * 2 + ESP; if (A.colado && !deZ) { c0 = Math.max(0, c0); c1 = Math.min(LX, c1); } var m = (c0 + c1) / 2, h = (c1 - c0) / 2; if (deZ) X.caixa(i0 * 2, m, ESP, h, y, H2, 'parede'); else X.caixa(m, i0 * 2, h, ESP, y, H2, 'parede'); ini = -1; } }
      for (j = 0; j <= nz; j++) corrida(false, j, nx, j && j < nz ? HP : H); for (i = 0; i <= nx; i++) corrida(true, i, nz, i && i < nx ? HP : H);
      function vao(t, lx, lz, deZ, fora) {
        if (t === '#' || t === 'H' || t === ' ' && !(fora && H > 3.1 && !A.aberto)) return;
        var H2 = fora ? H : HP, h = furo(t, H2);
        function parte(d0, d1, yb, alt) { if (d1 - d0 < 0.02 || alt < 0.05) return; var m = (d0 + d1) / 2, q = (d1 - d0) / 2; X.caixa(lx + (deZ ? 0 : m), lz + (deZ ? m : 0), deZ ? ESP : q, deZ ? q : ESP, y + yb, alt, 'parede'); }
        if (t === 'M') { parte(0, 2, 0, 1.06); return; }
        var fo = t === 'P' || t === 'V' ? 0.08 : 0; parte(0, h[0] - fo, 0, H2); parte(h[1] + fo, 2, 0, H2); parte(h[0], h[1], 0, h[2]); parte(h[0] - fo, h[1] + fo, h[3], H2 - h[3]);
        if (t === 'R') { var e = OF.rolo(p, lx, lz, deZ); if (e < 2) X.caixa(lx + (deZ ? 0 : 1), lz + (deZ ? 1 : 0), deZ ? 0.05 : 0.9, deZ ? 0.9 : 0.05, y + e, h[3] - e, 'metal'); }
        if (t === 'P') X.porta(lx + (deZ ? 0 : h[0]), y, lz + (deZ ? h[0] : 0), deZ ? -1 : 0, fora);
      }
      for (j = 0; j <= nz; j++) for (i = 0; i < nx; i++) vao(OF.arestaX(pl, i, j), i * 2, j * 2, false, j === 0 || j === nz);
      for (i = 0; i <= nx; i++) for (j = 0; j < nz; j++) vao(OF.arestaZ(pl, i, j), i * 2, j * 2, true, i === 0 || i === nx);
    }
    // rua mais baixa que o piso: degraus de cimento em cada porta de fora
    function degraus() {
      for (var q = 0; q < 4; q++) { if (A.colado && q > 1) continue; var n = q < 2 ? nx : nz; for (var k = 0; k < n; k++) {
        var t = q === 0 ? OF.arestaX(A.plantas[0], k, 0) : q === 1 ? OF.arestaX(A.plantas[0], k, nz) : OF.arestaZ(A.plantas[0], q === 2 ? 0 : nx, k); if ('PVQRAG'.indexOf(t) < 0) continue;
        var B = beirada(q, k, LX, LZ), dx = q === 2 ? -1 : q === 3 ? 1 : 0, dz = q === 0 ? -1 : q === 1 ? 1 : 0, cx = B[0] + (q === 0 ? 1 : q === 1 ? -1 : 0), cz = B[1] + (q === 2 ? -1 : q === 3 ? 1 : 0); if (A.semDegrau && A.semDegrau(q)) continue;
        var d = X.y0 - Mundo.altura(X.mx(cx + dx * 0.7, cz + dz * 0.7), X.mz(cx + dx * 0.7, cz + dz * 0.7)), m = d < 0.36 ? 0 : Math.min(6, Math.ceil(d / 0.21) - 1), w = t === 'P' || t === 'V' ? 1.3 : 2;
        for (var i = 0; i < m; i++) { var y = -d * (i + 1) / (m + 1), s = 0.3 + (i + 1) * 0.3; X.box(0, cx + dx * s / 2, -1.6, cz + dz * s / 2, dx ? s : w, 1.6 + y, dz ? s : w, 0x8d8a80); X.caixa(cx + dx * s / 2, cz + dz * s / 2, dx ? s / 2 : w / 2, dz ? s / 2 : w / 2, -1.6, 1.6 + y, 'piso'); }
      } }
    }
    X.mais(degraus);
    function laje(a2) { // o piso do andar, com os buracos das escadas
      var f = buracos(A, a2), i, j; if (!a2) return;
      for (j = 0; j < nz; j++) { var ini = -1; for (i = 0; i <= nx; i++) { if (i < nx && !f[i + ',' + j]) { if (ini < 0) ini = i; continue; } if (ini >= 0) { X.caixa(ini + i, j * 2 + 1, i - ini, 1, a2 * H - 0.14, 0.14, 'piso'); ini = -1; } } }
    }
    function geoAndar(a2) { return interno(p, A, a2, X.L, D, corD, H); }
    var opL = { luz: X.L, agua: null, longe: null };
    for (a = 0; a < andares; a++) (function (a2) { X.mais(function () { lado(a2, 0); }); X.mais(function () { lado(a2, 1); }); X.mais(function () { lado(a2, 2); lado(a2, 3); }); })(a);
    X.mais(function () { var g = geoAndar(0).vista; if (g) X.por(0, g, 0, 0, 0, 0, opL); });
    if (A.cobrir) X.mais(function () { A.cobrir(X, T); }); if (A.fachada) X.mais(function () { A.fachada(X, T); });
    X.mais(function () { rotulos(X, T); });
    var M = moveisDe(X).slice(); M.forEach(function (m, i) { m.ordem = i; }); 
    for (a = 0; a < andares; a++) (function (a2) {
      var y = X.y0 + a2 * H, so = andares === 1, ma = M.filter(function (m) { return (m[4] || 0) === a2 || (a2 === 0 && so); }), i;
      X.mais(function () {
        var g = geoAndar(a2).poco, lances = (A.escadas || []).filter(function (e) { return e.de === a2; });
        if (g || lances.length) { Cenario.bloco(X.obra, p.x, p.z, r, 'poco', a2 ? y - 3.5 : -1e9, y + 3.9); if (g) X.por(1, g, 0, y - X.y0, 0, 0, opL); lances.forEach(function (e) { lance(X, e, y - X.y0); }); }
        vaos(a2); laje(a2);
      });
      X.mais(function () {
        if (so) Cenario.bloco(X.obra, p.x, p.z, r, 'andar'); else Cenario.bloco(X.obra, p.x, p.z, r, 'andar', a2 ? y - 1.4 : -1e9, y + 1.9);
        var g = geoAndar(a2).resto, ms = OF.manchas(p, X.L, a2); if (g) X.por(1, g, 0, y - X.y0, 0, 0, opL); if (ms) X.por(1, ms, 0, 0, 0, 0, { agua: null, longe: null });
        if (!a2 && A.extraDentro) A.extraDentro(X, T);
      });
      if (!A.alas) { for (i = 0; i < ma.length; i += 2) (function (i2) { X.mais(function () { X.mobiliar(ma, i2, i2 + 2); }); })(i); return; }
      // prédio grande, de salas fechadas: a mobília de cada ala só se desenha para quem está por perto
      var G = Object.create(null); ma.forEach(function (m) { var k = 0, q; if (typeof A.alas === 'function') k = A.alas(m); else for (q = 0; q < A.alas[0].length; q++) if (m[1] > A.alas[0][q]) k++; for (q = 0; typeof A.alas !== 'function' && q < A.alas[1].length; q++) if (m[2] > A.alas[1][q]) k += 10; (G[k] || (G[k] = [])).push(m); });
      Object.keys(G).forEach(function (k) {
        var g = G[k], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n; g.forEach(function (m) { x0 = Math.min(x0, m[1]); x1 = Math.max(x1, m[1]); z0 = Math.min(z0, m[2]); z1 = Math.max(z1, m[2]); });
        var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R = A.raios && A.raios[k] !== undefined ? A.raios[k] : Math.max(-0.5, Math.sqrt((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0)) / 2 - 4.7);
        for (n = 0; n < g.length; n += 2) (function (n2) { X.mais(function () { if (!n2) Cenario.bloco(X.obra, X.mx(cx, cz), X.mz(cx, cz), R, 'andar', a2 ? y - 1.4 : -1e9, so ? 1e9 : y + 1.9); X.mobiliar(g, n2, n2 + 2); }); })(n);
      });
    })(a);
    if (A.passos) A.passos(X, T);
    if (X.F.fora && X.F.fora.length && !A.semFora) X.mais(function () { Cenario.bloco(X.obra, p.x, p.z, r, 'solto'); X.F.fora.forEach(function (f) { X.solto(f[0], f[1], f[2], f[3], f[4], f[5]); }); });
  }
  // Um lance de escada: a mesma peça da Vila, virada para onde sobe, e a rampa em cinco cunhas (a de cima não
  // pode ser maciça até embaixo, ou barraria quem vem subindo pelo lance de baixo).
  function lance(X, e, y) {
    var q = [0, 1, 2, -1][e.d], O = [[0, 0], [0, 1], [1, 1], [1, 0]][e.d], ox = (e.i + O[0]) * 2, oz = (e.j + O[1]) * 2, c = DIR[e.d], k, cx = e.i * 2 + 1, cz = e.j * 2 + 1;
    X.por(1, Malhas.peca('escada', X.A.escadaDe || 'madeira'), ox, y, oz, q, { luz: X.L, agua: null });
    for (k = 0; k < 5; k++) X.caixa(cx + c[0] * (-1 + 0.4 + k * 0.8), cz + c[1] * (-1 + 0.4 + k * 0.8), 0.94, 0.4, y + k * 0.6 - (k ? 0.3 : 0), 0.6 + (k ? 0.3 : 0), 'madeira', 0.6, false, q * MEIA);
  }
  // Mobília do uso (a do arquétipo, se o uso não trouxer a sua) e, na moradia, a cena
  function moveisDe(X) {
    var A = X.A, F = X.F, p = X.p, M = (F.plantas && (F.plantas[p.arq] || F.plantas['*'])) || null, r;
    if (M && !F.plantas[p.arq] && A.salao) M = noSalao(M, A.salao);
    if (M && A.lar && !F.casaToda) M = M.concat(A.lar[p.feitio % A.lar.length]); // em cima da loja mora gente
    r = M || A.moveis || [];
    if (!M && A.cenas) r = r.concat(A.cenas[p.feitio % A.cenas.length]);
    if (A.fixos) r = r.concat(A.fixos);
    return Construcoes.moveisEm(p, r);
  }
  // Os usos de loja são desenhados num salão de 6 × 8 m; no de 8 m o meio anda 1 m e a direita, 2
  function noSalao(M, larg) { if (larg === 6) return M; return M.map(function (m) { var n = m.slice(), d = m[4] ? 0 : m[2] > 8 ? 0 : m[1] > 4.55 ? 2 : m[1] > 1.45 ? 1 : 0; n[1] += d; return n; }); }
  function rotulos(X, T) {
    var A = X.A, F = X.F, p = X.p, i;
    if (A.letreiroEm && F.nome) { var lt = OF.letreiroDe(p); X.box(0, lt.x, lt.y - lt.h / 2, -0.2, lt.w, lt.h, 0.1, lt.cor); X.box(0, lt.x, lt.y + lt.h / 2, -0.2, lt.w + 0.12, 0.05, 0.16, T.metal); }
    if (F.fora && !A.semFora) F.fora.forEach(function (f) { X.somar(Malhas.triangulos(Cenario.geometria(f[0], f[4] || 0))); });
    if (F.toldo && A.toldoEm && (p.feitio >> 5) % 4) { // um em quatro já perdeu o toldo
      var j, w = A.toldoEm[1], tx = A.toldoEm[0], lona = OF.toldo(w, F.toldo[2], F.toldo[3]); X.enfeite(-1, Malhas.triangulos(lona) + 12, function () { X.somar(Malhas.triangulos(lona)); OF.inclinado(X.obra, lona, p, X.mx(tx, -0.72), X.y0 + 2.46, X.mz(tx, -0.72), -0.42, 1); for (j = 0; j < 2; j++) X.peca('uposte', tx + (j ? 1 : -1) * (w / 2 - 0.1), 0, -1.32, 0, function (o) { galho(o, [[0, -0.4, 0, 0.03], [0, 2.18, 0, 0.03]], 3, 0x4b4f51); }); });
    }
    if (F.cruz && A.letreiroEm) { X.box(0, X.LX - 0.4, 2.3, -0.75, 0.18, 0.56, 0.1, 0x3f7a55); X.box(0, X.LX - 0.4, 2.49, -0.75, 0.56, 0.18, 0.1, 0x3f7a55); X.box(0, X.LX - 0.4, 2.56, -0.4, 0.04, 0.04, 0.6, 0x4b4f51); }
    X.enfeitar();
  }

  // ── peças de fachada ───────────────────────────────────────────────────────────────────────
  var BARRA_C = 4 + 8 + 32; // friso de ponta a ponta: cima, baixo e frente
  function friso(X, x0, x1, y, h, sai, cor, k) { X.peca('ufriso|' + (x1 - x0) + '|' + h + '|' + sai + '|' + cor + '|' + (k || 0), x0, y, 0, 0, function (o) { cl(o, 0, 0, -ESP - sai, x1 - x0, h, -ESP, cor, k ? 63 - 16 : BARRA_C); }); }
  function grade(o, x0, z0, x1, z1, h, cor, passo) { // guarda-corpo de ferro entre dois pontos
    var dx = x1 - x0, dz = z1 - z0, l = Math.sqrt(dx * dx + dz * dz), n = Math.max(2, Math.round(l / (passo || 0.24))), i, nx = dz / l, nz = -dx / l; barra(o, x0, h, z0, x1, h, z1, 0.05, 0.05, cor); barra(o, x0, 0.1, z0, x1, 0.1, z1, 0.03, 0.03, cor);
    for (i = 1; i < n; i++) { var x = x0 + dx * i / n, z = z0 + dz * i / n, ux = dx / l * 0.013, uz = dz / l * 0.013; K.folhaDupla(o, [x - ux, 0.1, z - uz, x + ux, 0.1, z + uz, x + ux, h, z + uz, x - ux, h, z - uz], cor, nx, 0, nz); }
  }
  function sacada(X, x0, x1, y, T) { // laje de 0,95 m com guarda-corpo; pisa-se nela
    var w = x1 - x0, m = (x0 + x1) / 2; X.peca('usacada|' + w + '|' + T.claro, x0, y, 0, 0, function (o) { cl(o, 0, -0.14, -1.05, w, -0.005, -ESP, T.claro, 63 - 16); for (var i = 0; i < 2; i++) { var bx = i ? w - 0.28 : 0.28; K.folhaDupla(o, [bx, -0.14, -0.85, bx, -0.65, -ESP, bx, -0.14, -ESP], T.escuro, 1, 0, 0); folha(o, [bx - 0.06, -0.14, -0.85, bx + 0.06, -0.14, -0.85, bx + 0.06, -0.65, -ESP, bx - 0.06, -0.65, -ESP], T.claro, 0, -0.5, -0.8); } grade(o, 0.04, -1.0, w - 0.04, -1.0, 1, 0x2f3433, 0.4); grade(o, 0.04, -0.1, 0.04, -1.0, 1, 0x2f3433, 0.45); grade(o, w - 0.04, -0.1, w - 0.04, -1.0, 1, 0x2f3433, 0.45); });
    X.caixa(m, -0.55, w / 2, 0.5, y - 0.14, 0.14, 'piso'); X.caixa(m, -1.02, w / 2, 0.03, y, 1.02, 'metal'); X.caixa(x0 + 0.02, -0.55, 0.03, 0.5, y, 1.02, 'metal'); X.caixa(x1 - 0.02, -0.55, 0.03, 0.5, y, 1.02, 'metal');
  }
  function arCondicionado(X, x, y, lado) { X.peca('uar' + (lado || 0), x, y, lado ? X.LZ : 0, lado ? 2 : 0, function (o) { cl(o, -0.38, 0, -0.44, 0.38, 0.46, -ESP, 0x9d9c90, 63 - 16); cil(o, -0.1, 0.23, -0.446, 0.17, 0.17, 0.004, 7, 0x3c4141, 'z', 1); for (var i = -1; i <= 1; i += 2) K.folhaDupla(o, [i * 0.3, 0, -0.42, i * 0.3, -0.26, -ESP, i * 0.3, 0, -ESP], 0x5e3523, 1, 0, 0); folha(o, [-0.12, -0.9, -ESP - 0.006, 0.16, -0.9, -ESP - 0.006, 0.1, 0, -ESP - 0.006, -0.05, 0, -ESP - 0.006], 0x6b6a55, 0, 0, -1); }); }
  function antena(X, x, y, z) { X.peca('uantena', x, y, z, 0, function (o) { galho(o, [[0, 0, 0, 0.022], [0, 2.1, 0, 0.018]], 3, 0x6d7473); K.folhaDupla(o, [-0.5, 1.99, 0, 0.6, 1.99, 0, 0.6, 2.012, 0, -0.5, 2.012, 0], 0x6d7473, 0, 0, 1); for (var i = 0; i < 5; i++) K.folhaDupla(o, [-0.42 + i * 0.22, 1.99, -0.4 + i * 0.05, -0.42 + i * 0.22, 1.99, 0.4 - i * 0.05, -0.42 + i * 0.22, 2.01, 0.4 - i * 0.05, -0.42 + i * 0.22, 2.01, -0.4 + i * 0.05], 0x6d7473, 1, 0, 0); }); }
  function cano(X, x, y1, fundo) { X.peca('ucano' + y1, x, 0, fundo ? X.LZ : 0, fundo ? 2 : 0, function (o) { cl(o, -0.045, 0.1, -0.2, 0.045, y1, -0.11, 0x7f8078, 1 + 2 + 32); cl(o, -0.06, 0.05, -0.3, 0.06, 0.16, -0.11, 0x7f8078, 63 - 16); }); }
  function caixaDagua(X, x, y, z) { X.box(0, x, y, z, 1.5, 0.35, 1.5, 0x86827a); X.peca('utanque', x, y + 0.35, z, 0, function (o) { cil(o, 0, 0, 0, 0.6, 0.72, 0.72, 8, 0x6d8a9a, 'y', 0); cil(o, 0, 0.72, 0, 0.75, 0.3, 0.2, 8, 0x7f9aa8, 'y', 2); }); }
  function fio(X, x0, y0, z0, x1, y1, z1, k) { X.peca('ufio|' + [x0, y0, z0, x1, y1, z1].join('|'), 0, 0, 0, 0, function (o) { var L = [], i; for (i = 0; i <= 4; i++) { var t = i / 4; L.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - (k || 0.4) * 4 * t * (1 - t), z0 + (z1 - z0) * t, 0.014]); } galho(o, L, 3, 0x232425); }); }
  // Telhado de duas águas com a cumeeira ao longo de X. ponta: quanto passa nos lados
  function telhado(X, LX, LZ, y, sobe, beiral, ponta, T, oz) {
    X.por(0, guardada('utelhado|' + [LX, LZ, sobe, beiral, ponta, X.pal.telhado].join('|'), function () {
      var o = new K.Obra(), cor = X.pal.telhado, m = LZ / 2, s, r, c, S = sobe / m, l = Math.sqrt((m + beiral) * (m + beiral) + (S * (m + beiral)) * (S * (m + beiral))), n = Math.round(l / 0.92), nc = Math.round(LX / 2), x0 = -ponta, w = LX + ponta * 2; o.variacao = 0.13;
      for (s = 0; s < 2; s++) {
        var d = s ? 1 : -1, pt = function (t, alto) { var zz = -beiral + (m + beiral) * t, yy = -beiral * S + S * (m + beiral) * t + alto; return [yy, s ? LZ - zz : zz]; };
        for (r = 0; r < n; r++) { var a0 = pt(r / n, 0.16), a1 = pt((r + 1) / n, 0.1); for (c = 0; c < nc; c++) { var xa = x0 + w * (c + (r % 2 && c ? 0.4 : 0)) / nc, xb = x0 + w * (c + 1 + (r % 2 && c < nc - 1 ? 0.4 : 0)) / nc, q = acaso1(r * 17 + c * 5 + s * 3); folha(o, [xa, a0[0], a0[1], xb, a0[0], a0[1], xb, a1[0], a1[1], xa, a1[0], a1[1]], q < 0.13 ? COR.sujeira : q > 0.94 ? 0x6a6a50 : cor, 0, 1, d * S); } }
        var b0 = pt(0, -0.02), b1 = pt(0, 0.16), i0 = pt((beiral + 0.1) / (m + beiral), -0.02); folha(o, [x0, b0[0], b0[1], x0 + w, b0[0], b0[1], x0 + w, b1[0], b1[1], x0, b1[0], b1[1]], 0x5f4c36, 0, 0, d); folha(o, [x0, b0[0], b0[1], x0 + w, b0[0], b0[1], x0 + w, i0[0], i0[1], x0, i0[0], i0[1]], 0x7a6a52, 0, -1, 0);
        for (c = 0; c < 2; c++) { var xp = c ? x0 + w : x0, t1 = pt(1, -0.02), t2 = pt(1, 0.13); folha(o, [xp, b0[0], b0[1], xp, t1[0], t1[1], xp, t2[0], t2[1], xp, b1[0], b1[1]], 0x5f4c36, c ? 1 : -1, 0, 0); }
      }
      K.perfil(o, [m - 0.2, sobe + 0.04, m + 0.2, sobe + 0.04, m + 0.08, sobe + 0.2, m - 0.08, sobe + 0.2], x0, x0 + w, 'x', cor, 0x5f4c36, [false]);
      return K.geometria(o);
    }), 0, y, oz || 0, 0, SEM);
  }
  function aguas(X, LX, LZ, y, sobe, ponta, oz) { var m = LZ / 2; X.caixa(LX / 2, (oz || 0) + m / 2 - 0.15, LX / 2 + ponta, m / 2 + 0.15, y - 0.12, sobe + 0.24, 'telhado', sobe + 0.15); X.caixa(LX / 2, (oz || 0) + m * 1.5 + 0.15, LX / 2 + ponta, m / 2 + 0.15, y - 0.12, sobe + 0.24, 'telhado', sobe + 0.15, true); }
  // Laje de cobertura com platibanda; alt = [frente, fundos, esquerda, direita]
  function lajeAlta(X, T, alt, y) {
    var LX = X.LX, LZ = X.LZ, i, c = X.A.colado, yy = y === undefined ? X.topo : y; X.box(0, LX / 2, yy - 0.02, LZ / 2, LX - (c ? 0 : 0), 0.08, LZ, 0x77756c, { longe: null, tom: 0.9 }); X.caixa(LX / 2, LZ / 2, LX / 2 + (c ? 0 : ESP), LZ / 2 + ESP, yy - 0.14, 0.2, 'laje');
    X.por(0, geo('uplat|' + [LX, LZ, c || 0, T.k].concat(alt).join('|'), null, function (o) { // platibanda: rua, avesso e o capeamento
      var m = c ? 0 : ESP, x0 = -m, x1 = LX + m, z0 = -ESP, z1 = LZ + ESP, e = 0.18, k = 0.05;
      function lado(xa, za, xb, zb, nx, nz, h, cor) { var ix = -nx * e, iz = -nz * e, ox = nx * (c && nx ? 0 : k), oz = nz * k; var n0 = o.n.length; folha(o, [xa, 0, za, xb, 0, zb, xb, h, zb, xa, h, za], cor, nx, 0, nz); K.superficie(o, n0, 5.5); folha(o, [xa + ix, 0.04, za + iz, xb + ix, 0.04, zb + iz, xb + ix, h, zb + iz, xa + ix, h, za + iz], T.escuro, -nx, 0, -nz); folha(o, [xa + ox, h + 0.07, za + oz, xb + ox, h + 0.07, zb + oz, xb + ix * 1.25, h + 0.07, zb + iz * 1.25, xa + ix * 1.25, h + 0.07, za + iz * 1.25], T.claro, 0, 1, 0); folha(o, [xa + ox, h - 0.02, za + oz, xb + ox, h - 0.02, zb + oz, xb + ox, h + 0.07, zb + oz, xa + ox, h + 0.07, za + oz], T.claro, nx, 0, nz); }
      if (alt[0]) lado(x0, z0, x1, z0, 0, -1, alt[0], T.base); if (alt[1]) lado(x0, z1, x1, z1, 0, 1, alt[1], T.base); if (alt[2]) lado(x0, z0, x0, z1, -1, 0, alt[2], T.base); if (alt[3]) lado(x1, z0, x1, z1, 1, 0, alt[3], T.base);
      for (var q = 0; q < 4; q++) { var h0 = alt[0], h1 = alt[q < 2 ? 2 : 3]; if (q % 2 || h0 <= h1 || !h1) continue; var X0 = q < 2 ? x0 : x1, d = q < 2 ? -1 : 1; folha(o, [X0, h1, z0, X0, h1, z0 + e, X0, h0, z0 + e, X0, h0, z0], T.base, d, 0, 0); } // o topo mais alto da frente, visto de lado
    }), 0, yy, 0, 0, SEM);
    for (i = 0; i < 4; i++) { var h = alt[i], eX = i < 2; if (h) X.caixa(eX ? LX / 2 : i === 2 ? 0 : LX, eX ? (i ? LZ : 0) : LZ / 2, eX ? LX / 2 : 0.1, eX ? 0.1 : LZ / 2, yy, h, 'parede'); }
  }

  // ══ os arquétipos ════════════════════════════════════════════════════════════════════════════
  var VAZIO = { vazio: 1 };
  var MEUS = Object.create(null);
  function arq(id, A, op) { MEUS[id] = A; A.casca = casca; A.semTrilha = 1; A.teto = A.teto || 'laje'; A.piso = A.piso || 'concreto'; Construcoes.registrar(id, A, op || {}); }

  // ── os colados: 8 m de frente, encostados nos vizinhos ─────────────────────────────────────
  function cobrirColado(X, T) {
    var A = X.A, LX = X.LX, LZ = X.LZ, s = X.p.feitio;
    if (A.telhado && T.est === 1) { telhado(X, LX, LZ, X.topo, A.queda, 0.5, 0, T); aguas(X, LX, LZ, X.topo, A.queda, 0); if (s % 2) X.enfeite(3, 30, function () { antena(X, 6.2, X.topo + A.queda * 0.6, LZ * 0.68); }); return; }
    lajeAlta(X, T, [T.est === 0 ? 0.95 : T.est === 2 ? 0.8 : 1.05, 0.45, 0.4, 0.4]);
    X.enfeite(0, 40, function () { caixaDagua(X, 1.8 + (s % 3) * 1.6, X.topo + 0.06, LZ - 2.2); }); if (s % 3) X.enfeite(3, 30, function () { antena(X, 6.4, X.topo, LZ * 0.6); });
    if (s % 4 === 1) X.enfeite(4, 45, function () { X.peca('uvaral', 1.2, X.topo + 0.06, 3.2, 0, function (o) { barra(o, 0, 0, 0, 0, 1.7, 0, 0.05, 0.05, CINZA2); barra(o, 5, 0, 0, 5, 1.7, 0, 0.05, 0.05, CINZA2); barra(o, 0, 1.65, 0, 5, 1.6, 0, 0.012, 0.012, PRETO); for (var i = 0; i < 4; i++) K.folhaDupla(o, [0.8 + i * 1.0, 1.63, 0, 1.45 + i * 1.0, 1.62, 0, 1.4 + i * 1.0, 0.9 + (i % 2) * 0.25, 0.08, 0.82 + i * 1.0, 0.95 + (i % 2) * 0.25, 0.06], CORES_M.pano[i], 0, 0, 1); }); });
  }
  function fachadaColado(X, T) {
    var A = X.A, F = X.F, LX = X.LX, n = X.andares, topo = X.topo, s = X.p.feitio, loja = !!A.letreiroEm, i;
    // pilastras nas divisas: fecham a emenda com o vizinho e dão sombra à fachada
    var hP = topo + (A.telhado && T.est === 1 ? -0.05 : T.est === 2 ? 0.87 : 1.0);
    if (T.est !== 2) for (i = 0; i < 2; i++) X.peca('upil|' + hP + '|' + T.k, i ? LX - 0.26 : 0, 0, 0, 0, function (o) { cl(o, 0, 0, -0.17, 0.26, hP, -ESP, T.est === 1 ? T.claro : T.base, 1 + 2 + 32); cl(o, -0.0, 0, -0.2, 0.26, 0.5, -ESP, T.escuro, 1 + 2 + 4 + 32); }, { longe: null, pe: X.y0 });
    if (n > 1) friso(X, 0, LX, 2.92, 0.12, 0.1, T.claro);
    if (T.est === 0) { // platibanda com frisos, almofadas e o arremate em degraus
      friso(X, 0, LX, topo - 0.06, 0.15, 0.18, T.claro);
      X.peca('uarremate|' + T.k + (s % 2), LX / 2, topo + 0.95, 0, 0, function (o) {
        var P = s % 2 ? [-1.6, 0, 1.6, 0, 1.6, 0.25, 1.05, 0.25, 1.05, 0.5, 0.45, 0.5, 0.45, 0.72, -0.45, 0.72, -0.45, 0.5, -1.05, 0.5, -1.05, 0.25, -1.6, 0.25] : null;
        if (P) { cl(o, -1.6, 0, -0.12, 1.6, 0.25, 0.08, T.base, FUNDO); cl(o, -1.05, 0.25, -0.12, 1.05, 0.5, 0.08, T.base, FUNDO); cl(o, -0.45, 0.5, -0.12, 0.45, 0.74, 0.08, T.claro, FUNDO); }
        else { K.perfil(o, [-1.7, 0, 1.7, 0, 1.5, 0.22, 0.9, 0.5, 0.35, 0.66, -0.35, 0.66, -0.9, 0.5, -1.5, 0.22], -0.12, 0.08, 'z', T.base); K.perfil(o, [-1.8, 0.0, -1.5, 0.22, -0.9, 0.5, -0.35, 0.66, 0.35, 0.66, 0.9, 0.5, 1.5, 0.22, 1.8, 0.0, 1.5, 0.3, 0.9, 0.58, 0.35, 0.75, -0.35, 0.75, -0.9, 0.58, -1.5, 0.3].slice(0, 0).concat([-0.3, 0.75, 0.3, 0.75, 0.0, 1.02]), -0.1, 0.06, 'z', T.claro); }
      });
      if (!loja || n > 1) for (i = 0; i < 3; i++) X.peca('ualmof|' + T.k, 0.55 + i * 2.4, topo + 0.24, 0, 0, function (o) { folha(o, [2.1, 0, -0.106, 0, 0, -0.106, 0, 0.56, -0.106, 2.1, 0.56, -0.106], T.claro, 0, 0, -1); folha(o, [2.04, 0.06, -0.11, 0.06, 0.06, -0.11, 0.06, 0.5, -0.11, 2.04, 0.5, -0.11], T.escuro, 0, 0, -1); });
    } else if (T.est === 1) {
      friso(X, 0, LX, topo - 0.3, 0.12, 0.08, T.claro); friso(X, 0, LX, topo - 0.18, 0.16, 0.2, T.claro);
      if (!A.telhado) { X.peca('uvoluta|' + T.k, 0, topo + 1.05, 0, 0, function (o) { K.perfil(o, [0.2, 0, 2.4, 0, 2.2, 0.16, 1.4, 0.26, 0.5, 0.2], -0.12, 0.08, 'z', T.base); K.perfil(o, [5.6, 0, 7.8, 0, 7.5, 0.2, 6.6, 0.26, 5.8, 0.16], -0.12, 0.08, 'z', T.base); K.perfil(o, [2.6, 0, 5.4, 0, 5.1, 0.45, 4.5, 0.72, 3.5, 0.72, 2.9, 0.45], -0.13, 0.08, 'z', T.base); cil(o, 4, 0.36, -0.14, 0.2, 0.2, 0.02, 8, T.escuro, 'z', 1); }); }
    } else { // anos 70: marquise, pastilha e a lâmina vertical
      if (n > 1) X.peca('ulamina|' + topo + '|' + T.k, 5.98, 0, 0, 0, function (o) { cl(o, -0.11, 2.95, -0.5, 0.11, topo + 1.15, -ESP, T.claro, 1 + 2 + 4 + 8 + 32); });
      friso(X, 0, LX, topo + 0.5, 0.1, 0.03, T.escuro);
      if (n > 1 || !loja) { if (!F.toldo || n === 1) X.peca('umarquise|' + n + '|' + T.k, 0, n > 1 ? 2.78 : 2.62, 0, 0, function (o) { var a0 = n > 1 ? 0 : 1.6, a1 = n > 1 ? LX : 4.4; cl(o, a0, 0, -1.15, a1, 0.16, -ESP, 0xa9a596, 63 - 16); cl(o, a0, 0.02, -1.17, a1, 0.12, -1.15, T.escuro, 32); }); }
      if (n > 1) for (i = 0; i < 4; i++) X.peca('upastilha|' + (s % 3), i * 2 + 0.06, 3.06, 0, 0, function (o) { var C = [[0x6f8f92, 0x86a3a3], [0x9a7a56, 0xb09470], [0x7d9079, 0x95a68d]][s % 3], a, b; for (a = 0; a < 3; a++) for (b = 0; b < 1; b++) folha(o, [a * 0.63, 0, -0.107, a * 0.63 + 0.6, 0, -0.107, a * 0.63 + 0.6, 0.8, -0.107, a * 0.63, 0.8, -0.107], C[(a + b + i) % 2], 0, 0, -1); });
    }
    if (A.sacada && n > 1) sacada(X, A.sacada[0], A.sacada[1], 3, T);
    if (n > 1) X.enfeite(1, 35, function () { arCondicionado(X, T.est === 2 ? 3.0 : 7.0 - (s % 2) * 6, T.est === 2 ? 3.3 : 3.32, 0); });
    cano(X, 7.82, topo); if (s % 2) X.enfeite(5, 35, function () { arCondicionado(X, 5 + (s % 3) * 0.3, n > 1 ? 5.35 : 2.35, 1); });
    if (s % 5 < 3) X.enfeite(2, 24, function () { fio(X, 0.1, topo - 0.45, -0.16, LX - 0.1, topo - 0.62, -0.16, 0.12); });
  }
  // As cenas das moradias (sem uso), no nível das da Vila. Quem encosta na rua fechou o que pôde.
  var CENAS_COLADA = [
    // a família comia quando a água acabou: mesa posta, panela no fogão, a criança desenhava no chão
    [['mesa-simples', 1.6, 4.4, 0], ['mesa-posta', 1.6, 4.4, 0, 0, { y: 0.775 }], ['cadeira-simples', 1.3, 5.2, 2], ['cadeira-simples', 1.9, 3.65, 0, 0, { g: 0.2 }], ['cadeira-simples', 0.4, 4.4, 1], ['sofa-velho', 0.62, 1.6, 1], ['brinquedo', 1.9, 1.4, 0, 0, { v: 0 }], ['papeis', 2.6, 2.0, 0], ['televisao', 3.6, 1.2, 3], ['panos', 6.0, 2.7, 0], ['mala', 5.2, 3.2, 1, 0, { v: 1 }]],
    // a casa virou ponto de espera: colchões na sala, vasilhas numeradas, malas prontas
    [['colchonete', 0.7, 1.4, 0], ['colchonete', 1.75, 1.45, 0, 0, { g: 0.1 }], ['colchonete', 0.75, 3.8, 0], ['mala', 0.5, 5.7, 0, 0, { v: 0 }], ['mala', 1.3, 5.7, 0, 0, { v: 1 }], ['mala', 1.95, 5.1, 0, 0, { v: 0, g: 0.2 }], ['bacias', 2.6, 2.6, 0], ['galao', 3.4, 0.5, 0], ['cadeira-simples', 0.42, 2.75, 1], ['quadro', 0.11, 2.6, 1, 0, { v: 0, y: 1.65 }], ['radio-mesa', 0.42, 2.75, 1, 0, { y: 0.47, g: 0 }]],
    // barricada: o sofá em pé contra a janela, a mesa de escudo, um corredor até os fundos
    [['sofa-velho', 0.95, 0.62, 0], ['colchonete', 0.95, 0.3, 0, 0, { v: 1, y: 0.86 }], ['mesa-virada', 0.9, 2.2, 1], ['armario-tombado', 1.1, 5.4, 0], ['cadeira-simples', 2.4, 3.2, 1, 0, { v: 1 }], ['papeis', 2.6, 4.4, 0, 0, { v: 1 }], ['galao', 0.7, 3.9, 0, 0, { v: 1 }], ['mesa-posta', 1.5, 3.4, 0, 0, { y: 0 }], ['panos', 6.3, 2.8, 0, 0, { v: 1 }], ['quadro', 0.11, 4.4, 1, 0, { v: 1, y: 1.6 }]],
    // gente que bebia: copos e garrafas por toda parte, a poltrona virada para a torneira
    [['sofa-velho', 1.2, 4.9, 2], ['mesa-simples', 1.3, 3.0, 0], ['mesa-posta', 1.3, 3.0, 0, 0, { y: 0.775 }], ['mesa-posta', 2.6, 3.6, 1, 0, { y: 0 }], ['mesa-posta', 2.2, 1.6, 2, 0, { y: 0 }], ['bacias', 3.2, 5.4, 1], ['bacias', 1.4, 6.6, 0], ['galao', 3.4, 2.4, 0, 0, { v: 1 }], ['televisao', 0.4, 1.4, 1], ['cadeira-simples', 2.4, 7.3, 1], ['quadro', 0.11, 3.0, 1, 0, { v: 2, y: 1.7 }], ['papeis', 5.6, 3.0, 0]],
  ];
  arq('casa-colada', {
    nx: 4, nz: 5, colado: 1, telhado: 1, queda: 1.6, tabuas: 0.2, grade: 1, piso: 'madeira', escadaDe: 'madeira',
    plantas: [[
      '+J+P+J+J+',
      '#   #   #',
      '+ + + + +',
      '#   P   #',
      '+ + +#+#+',
      '#   P   #',
      '+#+V+ + +',
      '#   #   #',
      '+ + +#+#+',
      '#   P   #',
      '+J+P+#+J+']],
    salas: [[[0, 0, 'sala'], [2, 0, 'quarto'], [2, 2, 'quarto'], [0, 3, 'cozinha'], [2, 4, 'banheiro']]],
    moveis: [['cama-casal', 6.7, 1.9, 1], ['guarda-roupa', 5.0, 0.42, 0], ['gaveteiro', 4.42, 1.1, 1], ['beliche', 7.35, 5.0, 0], ['guarda-roupa', 5.2, 7.58, 2], ['pia-cozinha', 0.45, 7.3, 1], ['fogao-velho', 0.5, 8.75, 1], ['refrigerador', 3.5, 6.6, 3], ['banheiro', 7.5, 9.0, 3], ['lavatorio', 5.6, 8.35, 0]],
    cenas: CENAS_COLADA, cobrir: cobrirColado, fachada: fachadaColado,
  }, { saque: 'saque-casa' });

  arq('sobrado-colado', {
    nx: 4, nz: 5, colado: 1, telhado: 1, queda: 1.6, tabuas: 0.2, grade: 1, piso: 'madeira', sacada: [2.15, 5.85],
    escadas: [{ i: 3, j: 1, d: 0, de: 0 }],
    plantas: [[
      '+J+P+J+J+',
      '#       #',
      '+ + + + +',
      '#     # #',
      '+ + + + +',
      '#     # #',
      '+#+#+V+#+',
      '#     P #',
      '+ + + +#+',
      '#       #',
      '+J+P+#+J+'], [
      '+J+P+J+J+',
      '#   #   #',
      '+ + + +#+',
      '#   # # #',
      '+ + +P+ +',
      '#   P # #',
      '+#+#+ + +',
      '#   P   #',
      '+ + +P+#+',
      '#   #   #',
      '+J+#+J+#+']],
    salas: [[[0, 0, 'sala'], [0, 3, 'cozinha'], [3, 3, 'banheiro']], [[0, 0, 'quarto'], [2, 0, 'quarto'], [2, 2, 'corredor'], [0, 3, 'quarto'], [2, 4, 'banheiro']]],
    moveis: [['pia-cozinha', 0.45, 7.4, 1], ['fogao-velho', 0.5, 9.0, 1], ['refrigerador', 5.4, 9.5, 2], ['mesa-simples', 3.0, 7.6, 0], ['banheiro', 7.4, 7.4, 3], ['guarda-roupa', 5.55, 3.4, 3],
      ['cama-casal', 1.2, 4.7, 2, 1], ['guarda-roupa', 0.4, 2.6, 1, 1], ['gaveteiro', 2.6, 5.68, 2, 1], ['beliche', 7.3, 1.05, 0, 1], ['guarda-roupa', 4.42, 2.4, 1, 1], ['cama', 0.7, 8.7, 0, 1], ['gaveteiro', 3.65, 9.2, 3, 1], ['banheiro', 7.4, 9.0, 3, 1], ['lavatorio', 5.0, 9.6, 2, 1]],
    cenas: [
      // a mala no alto da escada: não coube tudo
      [['sofa-velho', 0.62, 2.6, 1], ['televisao', 3.6, 5.55, 2], ['mala', 7.0, 0.7, 0, 0, { v: 0, g: 0.3 }], ['mala', 6.2, 1.1, 1, 0, { v: 2, vazio: 1 }], ['panos', 4.8, 1.9, 0], ['cadeira-simples', 2.6, 6.8, 0, 0, { v: 1 }], ['mesa-posta', 3.0, 7.6, 0, 0, { y: 0.775 }], ['quadro', 0.11, 4.6, 1, 0, { v: 0, y: 1.65 }], ['panos', 2.4, 2.3, 0, 1], ['papeis', 4.9, 4.9, 0, 1], ['brinquedo', 5.0, 0.9, 0, 1, { v: 1 }]],
      // subiram todos: a escada bloqueada, a vida no andar de cima
      [['armario-tombado', 3.1, 4.6, 1], ['sofa-velho', 1.3, 0.62, 0], ['mesa-virada', 1.3, 2.4, 0], ['cadeira-simples', 3.4, 2.4, 1, 0, { v: 1 }], ['papeis', 2.6, 3.4, 0], ['bacias', 1.8, 9.0, 0], ['colchonete', 1.4, 7.2, 1, 1], ['galao', 1.9, 6.6, 0, 1], ['mesa-posta', 2.5, 1.0, 0, 1, { y: 0 }], ['colchonete', 5.2, 1.0, 0, 1], ['radio-mesa', 2.6, 5.68, 2, 1, { y: 0.86 }]],
      // aniversário interrompido
      [['mesa-simples', 2.6, 3.0, 0], ['mesa-posta', 2.6, 3.0, 0, 0, { y: 0.775 }], ['cadeira-simples', 1.9, 3.8, 2], ['cadeira-simples', 3.3, 3.85, 2, 0, { g: 0.3 }], ['cadeira-simples', 2.0, 2.1, 0], ['cadeira-simples', 4.3, 2.4, 3, 0, { v: 1 }], ['cadeira-simples', 3.6, 1.2, 1, 0, { v: 1 }], ['brinquedo', 1.0, 1.2, 0, 0, { v: 0 }], ['brinquedo', 1.0, 4.9, 0, 0, { v: 1 }], ['quadro', 0.11, 3.0, 1, 0, { v: 0, y: 1.7 }], ['brinquedo', 5.0, 1.6, 0, 1, { v: 0 }], ['mala', 2.8, 1.0, 1, 1, { v: 1 }]],
      // saqueada: gavetas no chão, o colchão rasgado, ninguém voltou
      [['sofa-velho', 1.4, 1.5, 0, 0, { v: 1, g: 0.6 }], ['prateleira', 0.3, 4.6, 1, 0, { v: 7, vazio: 1 }], ['mesa-virada', 3.6, 2.8, 1], ['papeis', 2.2, 3.4, 0], ['papeis', 4.8, 1.2, 0, 0, { v: 1 }], ['cadeira-simples', 1.4, 9.0, 1, 0, { v: 1 }], ['panos', 2.6, 3.6, 0, 1], ['panos', 2.0, 7.2, 0, 1, { v: 1 }], ['colchonete', 2.4, 1.0, 1, 1], ['papeis', 4.8, 6.9, 0, 1], ['quadro', 0.11, 2.4, 1, 0, { v: 1, y: 1.6 }]],
    ],
    cobrir: cobrirColado, fachada: fachadaColado,
  }, { saque: 'saque-casa' });

  // Por cima da loja: a moradia de quem trabalhava embaixo
  var LAR_CIMA = [['guarda-roupa', 0.4, 8.6, 1, 1], ['cama-casal', 1.0, 10.9, 0, 1], ['gaveteiro', 0.4, 9.7, 1, 1], ['pia-cozinha', 5.6, 11.65, 2, 1], ['fogao-velho', 7.55, 11.5, 2, 1], ['refrigerador', 4.45, 9.3, 1, 1], ['banheiro', 7.45, 9.2, 3, 1], ['sofa-velho', 5.4, 2.6, 3, 1], ['prateleira', 0.3, 4.6, 1, 1, { v: 6 }]];
  function comLar(L) { return L.map(function (m) { var n = m.slice(); n[4] = 1; return n; }); }
  var LARES = [
    LAR_CIMA.concat(comLar([['mesa-simples', 2.6, 3.0, 0], ['mesa-posta', 2.6, 3.0, 0, 0, { y: 0.775 }], ['cadeira-simples', 2.2, 3.9, 2], ['cadeira-simples', 3.2, 2.1, 0, 0, { g: 0.3 }], ['televisao', 0.4, 1.4, 1], ['mala', 4.6, 6.6, 0, 0, { v: 1 }], ['quadro', 0.11, 3.0, 1, 0, { v: 0, y: 1.65 }], ['panos', 2.4, 9.4, 0]])),
    LAR_CIMA.concat(comLar([['colchonete', 1.0, 1.4, 0], ['colchonete', 2.1, 1.4, 0], ['colchonete', 3.2, 1.45, 0, 0, { g: 0.1 }], ['bacias', 1.2, 3.4, 0], ['galao', 2.6, 5.4, 0], ['brinquedo', 3.0, 3.6, 0, 0, { v: 1 }], ['radio-mesa', 0.3, 4.6, 1, 0, { y: 1.86 }], ['papeis', 4.2, 4.2, 0], ['mala', 2.4, 11.4, 1, 0, { v: 0 }]])),
    LAR_CIMA.concat(comLar([['mesa-virada', 3.0, 2.8, 1], ['cadeira-simples', 1.6, 2.2, 1, 0, { v: 1 }], ['cadeira-simples', 4.2, 4.4, 3, 0, { v: 1 }], ['panos', 2.2, 4.0, 0, 0, { v: 1 }], ['papeis', 1.4, 3.6, 0], ['armario-tombado', 2.6, 9.2, 0], ['quadro', 0.11, 1.4, 1, 0, { v: 2, y: 1.6 }], ['mesa-posta', 3.6, 5.2, 0, 0, { y: 0 }]])),
    LAR_CIMA.concat(comLar([['mesa-simples', 1.6, 2.6, 1], ['radio-mesa', 1.6, 2.5, 0, 0, { y: 0.775 }], ['cadeira-simples', 2.5, 2.6, 3], ['mural', 0.11, 2.6, 1, 0, { v: 2, y: 1.2 }], ['caixa-cmc', 3.6, 0.7, 0], ['galao', 0.7, 0.8, 0], ['galao', 3.6, 5.4, 0, 0, { v: 1 }], ['papeis', 2.8, 3.8, 0], ['colchonete', 5.0, 0.8, 1]])),
  ];
  arq('sobrado-loja', {
    nx: 4, nz: 6, colado: 1, telhado: 1, queda: 1.8, tabuas: 0.12, salao: 6, letreiroEm: [3, 3.46, 5.2, 0.66], toldoEm: [3, 5.7], sacada: [6.1, 7.9],
    escadas: [{ i: 3, j: 1, d: 0, de: 0 }], lar: LARES,
    plantas: [[
      '+Q+R+W+P+',
      '#     P #',
      '+ + + + +',
      '#     # #',
      '+ + + + +',
      '#     # #',
      '+ + + +#+',
      '#     P #',
      '+#+P+#+#+',
      '#       #',
      '+ + + + +',
      '#       #',
      '+J+P+#+J+'], [
      '+J+J+J+P+',
      '#       #',
      '+ + + +#+',
      '#     # #',
      '+ + + + +',
      '#     # #',
      '+#+#+V+ +',
      '#   P   #',
      '+ + +P+P+',
      '#   # # #',
      '+ + + +#+',
      '#   #   #',
      '+J+J+#+J+']],
    salas: [[[0, 0, 'loja'], [3, 0, 'escada'], [3, 3, 'banheiro'], [0, 4, 'deposito']], [[0, 0, 'sala'], [2, 3, 'corredor'], [0, 3, 'quarto'], [2, 4, 'cozinha'], [3, 4, 'banheiro']]],
    cobrir: cobrirColado, fachada: fachadaColado,
  }, { saque: 'saque-mercado' });

  arq('loja-colada', {
    nx: 4, nz: 6, colado: 1, tabuas: 0.12, salao: 8, letreiroEm: [4, 3.5, 6.4, 0.72], toldoEm: [4, 7.2],
    plantas: [[
      '+W+Q+R+W+',
      '#       #',
      '+ + + + +',
      '#       #',
      '+ + + + +',
      '#       #',
      '+ + + + +',
      '#       #',
      '+#+P+#+#+',
      '#     P #',
      '+ + + + +',
      '#     # #',
      '+J+P+#+J+']],
    salas: [[[0, 0, 'loja'], [0, 4, 'deposito'], [3, 4, 'escritorio']]],
    fixos: [['escrivaninha', 7.5, 10.9, 3], ['arquivo', 7.62, 8.5, 3], ['cadeira-simples', 6.7, 10.9, 1]],
    cobrir: cobrirColado, fachada: fachadaColado,
  }, { saque: 'saque-mercado' });

  // ── os grandes ─────────────────────────────────────────────────────────────────────────────
  movel('mangueira-bombeiro', 1, null, function (o) { K.torno(o, 'y', 11, [[0, 0, 0, 0.42, 0.42, 0xa39a80, 2], [0.09, 0, 0, 0.42, 0.42, 0xb5ac90, 2], [0.1, 0, 0, 0.3, 0.3, 0x8f866c, 2], [0.09, 0, 0, 0.12, 0.12, 0xa39a80, 2]]); galho(o, [[0.4, 0.05, 0, 0.04], [0.9, 0.04, 0.35, 0.04], [1.5, 0.04, 0.1, 0.04], [1.9, 0.05, 0.3, 0.03]], 5, 0xb5ac90); cil(o, 2.0, 0.06, 0.33, 0.05, 0.035, 0.22, 6, 0xa8893c, 'x', 3); }, PANO, true);
  movel('banco-vestiario', 1, null, function (o) { for (var i = 0; i < 3; i++) cl(o, -0.8, 0.42, -0.2 + i * 0.14, 0.8, 0.46, -0.08 + i * 0.14, M3, 63); for (i = -1; i <= 1; i += 2) cl(o, i * 0.6 - 0.03, 0, -0.18, i * 0.6 + 0.03, 0.42, 0.18, 0x55605f, 1 + 2 + 16 + 32); }, MOVEL);
  movel('banco-nave', 1, null, function (o) { cl(o, -1.2, 0.42, -0.2, 1.2, 0.47, 0.2, M3, 4 + 8 + 16); K.folhaDupla(o, [-1.2, 0.47, -0.2, 1.2, 0.47, -0.2, 1.2, 0.92, -0.28, -1.2, 0.92, -0.28], M2, 0, 0, 1); cl(o, -1.22, 0.9, -0.31, 1.22, 0.95, -0.24, M3, 4 + 16 + 32); for (var s = -1; s <= 1; s += 2) K.folhaDupla(o, [s * 1.21, 0, -0.26, s * 1.21, 0, 0.18, s * 1.21, 0.62, 0.2, s * 1.21, 0.95, -0.29], M1, s, 0, 0); }, MOVEL);
  function vao(nx, n) { var r = [], i, a = '', b = '#'; for (i = 0; i <= nx; i++) a += i < nx ? '+ ' : '+'; for (i = 0; i < nx; i++) b += i < nx - 1 ? '  ' : ' #'; for (i = 0; i < n; i++) { if (i) r.push(a); r.push(b); } return r; }
  function movs(id, L, a, op) { return L.map(function (m) { return [id, m[0], m[1], m[2] || 0, a || 0, m[3] ? m[3] : op || undefined]; }); }
  function pilar(X, x, z, l, h, cor, cam) { if (cam) X.por(1, bloco(l, h, l, cor), x, 0, z, 0, { luz: X.L, longe: null, agua: null }); else X.box(0, x, 0, z, l, h, l, cor); X.caixa(x, z, l / 2, l / 2, -1, h + 1, 'parede'); }
  // Cobertura de metal de duas águas (cumeeira em X) com lanternim, vista dos dois lados
  function telhaMetal(X, LX, LZ, y, sobe, beiral, ponta, lant) {
    X.por(0, guardada('utmetal|' + [LX, LZ, sobe, beiral, ponta, lant].join('|'), function () {
      var o = new K.Obra(), m = LZ / 2, S = sobe / m, w = LX + ponta * 2, n = Math.round(LX / 2), s, i, r, C = [0x7c8584, 0x737c7c, 0x858c87], L0 = lant ? 1.3 : 0; o.variacao = 0.05;
      for (s = 0; s < 2; s++) { var d = s ? 1 : -1, Z = function (t) { return s ? LZ - t : t; }, H = function (t) { return S * t; }, T = [-beiral, m * 0.48, m - L0];
        for (r = 0; r < 2; r++) for (i = 0; i < n; i++) { var xa = -ponta + w * i / n, xb = -ponta + w * (i + 1) / n, q = acaso1(i * 7 + r * 3 + s * 13); folha(o, [xa, H(T[r]) + 0.1, Z(T[r]), xb, H(T[r]) + 0.1, Z(T[r]), xb, H(T[r + 1]) + 0.1, Z(T[r + 1]), xa, H(T[r + 1]) + 0.1, Z(T[r + 1])], q < 0.16 ? 0x7d5a48 : q > 0.93 ? 0xa3a799 : C[(i + r) % 3], 0, 1, d * S); }
        for (i = 0; i < n; i += 2) { xa = -ponta + w * i / n; xb = -ponta + w * Math.min(n, i + 2) / n; folha(o, [xa, H(T[0]), Z(T[0]), xb, H(T[0]), Z(T[0]), xb, H(T[2]), Z(T[2]), xa, H(T[2]), Z(T[2])], (i >> 1) % 2 ? 0x5a5f5d : 0x545957, 0, -1, 0); }
        folha(o, [-ponta, H(T[0]) - 0.12, Z(T[0]), w - ponta, H(T[0]) - 0.12, Z(T[0]), w - ponta, H(T[0]) + 0.12, Z(T[0]), -ponta, H(T[0]) + 0.12, Z(T[0])], 0x5b4a40, 0, 0, d);
        if (lant) { var z0 = Z(m - L0), z1 = Z(m - L0 - 0.25), y0 = H(m - L0); K.folhaDupla(o, [0, y0 + 0.5, z0, LX, y0 + 0.5, z0, LX, y0 + 0.62, z0, 0, y0 + 0.62, z0], 0x4e5553, 0, 0, d); for (i = 0; i <= n / 2; i++) cl(o, LX * i / (n / 2) - 0.04, y0, z0 - 0.04, LX * i / (n / 2) + 0.04, y0 + 0.95, z0 + 0.04, 0x4e5553, 1 + 2 + 16 + 32); folha(o, [-ponta, y0 + 0.9, z1, w - ponta, y0 + 0.9, z1, w - ponta, y0 + 1.25, Z(m), -ponta, y0 + 1.25, Z(m)], C[s], 0, 1, d * 0.3); folha(o, [-ponta, y0 + 0.86, z1, w - ponta, y0 + 0.86, z1, w - ponta, y0 + 1.2, Z(m), -ponta, y0 + 1.2, Z(m)], 0x5a5f5d, 0, -1, 0); }
      }
      return K.geometria(o);
    }), 0, y, 0, 0, SEM);
    aguas(X, LX, LZ, y, sobe, ponta);
  }
  function tesoura(X, x, LZ, y, sobe, cor) { // treliça de metal atravessando o vão
    X.por(1, geo('utesoura|' + LZ + '|' + sobe, null, function (o) { var m = LZ / 2, i, n = 4, s; barra(o, 0, 0, 0, 0, 0, LZ, 0.12, 0.14, cor); for (s = 0; s < 2; s++) { var Z = function (t) { return s ? LZ - t : t; }; barra(o, 0, 0, Z(0), 0, sobe - 0.05, m, 0.12, 0.14, cor); for (i = 1; i < n; i++) { vara(o, 0, 0, Z(m * i / n), 0, sobe * i / n, Z(m * i / n), 0.07, 0.07, cor); vara(o, 0, sobe * i / n, Z(m * i / n), 0, 0, Z(m * (i + 1) / n), 0.06, 0.06, cor); } } }), x, y, 0, 0, { luz: X.L, longe: null, agua: null });
  }
  function longarinas(X, H, lados) { // perfis deitados que seguram a chapa, vistos por dentro
    X.por(1, geo('ulongar|' + H + '|' + lados, null, function (o) { var LX = X.LX, LZ = X.LZ, C = 0x5a6463, k, y; for (k = 0; k < Math.floor((H - 3.2) / 1.3); k++) { y = 3.35 + k * 1.3; cl(o, 0, y, 0.1, LX, y + 0.12, 0.22, C, 4 + 8 + 16); cl(o, 0, y, LZ - 0.22, LX, y + 0.12, LZ - 0.1, C, 4 + 8 + 32); if (lados) { cl(o, 0.1, y, 0, 0.22, y + 0.12, LZ, C, 1 + 4 + 8); cl(o, LX - 0.22, y, 0, LX - 0.1, y + 0.12, LZ, C, 2 + 4 + 8); } } }), 0, 0, 0, 0, { luz: X.L, longe: null, agua: null });
  }
  function empenaMetal(X, T, LZ, y, sobe, so) { for (var s = 0; s < 2; s++) if (so === undefined || so === s) X.por(0, geo('uempmetal|' + LZ + '|' + T.k, null, function (o) { for (var d = 0; d < 2; d++) for (var i = 0; i < 4; i++) { var a = i * LZ / 8, b = (i + 1) * LZ / 8, f = function (t) { return sobe * t / (LZ / 2); }, Z = function (t) { return d ? LZ - t : t; }; var n0 = o.n.length; folha(o, [-0.02, 0, Z(a), -0.02, 0, Z(b), -0.02, f(b), Z(b), -0.02, f(a), Z(a)], T.claro, -1, 0, 0); K.superficie(o, n0, 6.5); folha(o, [0, 0, Z(a), 0, 0, Z(b), 0, f(b), Z(b), 0, f(a), Z(a)], (i + d) % 2 ? 0x353c3d : 0x3a4243, 1, 0, 0); } }), s ? X.LX : 0, y, s ? LZ : 0, s ? 2 : 0, SEM); }
  OF.empenaMetal = empenaMetal;   // para os galpões de 90-malhas-serra.js

  // supermercado: 24 × 16, marquise corrida e o salão das gôndolas
  arq('supermercado', {
    nx: 12, nz: 8, alas: function (m) { return m[2] < 12 ? 'salao' : m[1] < 14 ? 'dep' : m[1] < 18 ? 'frio' : 'esc'; }, pe: 1.3, estilo: 2, tabuas: 0.05, salaPadrao: 'mercado', letreiroEm: [12, 4.2, 9.5, 1.05], barra: [0.95, 0x8a4a3c],
    cima: ['', '############', '#B##B###', '#B##B###'], longe: [[12, 3.9, -0.1, 11, 1.7, 0.3, 0x8a4a3c, 'cor']],
    plantas: [['+W+W+Q+Q+W+W+W+W+W+W+#+P+'].concat(vao(12, 6), ['+#+#+#+P+#+#+#+#+V+#+P+#+', '#             #   #     #', '+ + + + + + + + + + + + +', '#             #   #     #', '+#+J+Q+R+#+J+#+#+#+J+P+J+'])],
    salas: [[[0, 0, 'mercado'], [0, 6, 'deposito'], [7, 6, 'frio'], [9, 6, 'escritorio']]], raios: { dep: -2, frio: -2.5, esc: -1.5 },
    // as filas ficaram marcadas por carrinhos; a barricada de gôndolas fecha o fundo à direita
    moveis: [].concat(movs('caixa-mercado', [[8.6, 2.6, 1], [11.0, 2.6, 1, { v: 1, vazio: 1 }], [13.4, 2.6, 1], [15.8, 2.6, 1]]),
      movs('gondola', [[4.0, 6.4, 1], [4.0, 8.5, 1, { v: 1, vazio: 1 }], [7.0, 6.4, 1, { v: 1, vazio: 1 }], [7.0, 8.5, 1], [10.0, 6.4, 1], [10.0, 8.5, 1, { v: 1, vazio: 1 }], [13.0, 6.4, 1, { v: 1, vazio: 1 }], [13.0, 8.6, 1, { v: 1, vazio: 1, g: 0.35 }], [18.6, 8.2, 0, { v: 1, vazio: 1, g: 0.5 }]]),
      movs('freezer', [[23.5, 5.4, 3], [23.5, 7.2, 3, { v: 1, vazio: 1 }]]), movs('expositor', [[0.45, 4.2, 1], [0.45, 5.1, 1], [0.45, 6.0, 1, VAZIO]]), movs('prateleira', [[9.4, 11.72, 2, { v: 0 }], [11.2, 11.72, 2, { v: 1, vazio: 1 }], [14.4, 11.72, 2, { v: 1, vazio: 1 }]]),
      [['carrinho', 5.4, 3.8, 1, 0, { g: 0.4 }], ['papeis', 9.6, 4.6, 0], ['caixote', 17.2, 9.4, 0, 0, VAZIO], ['galao', 20.6, 9.0, 0, 0, { v: 1 }], ['mural', 0.11, 2.4, 1, 0, { v: 1, y: 1.2 }],
        ['luminaria', 6, 4.2, 0, 0, { y: 3.72, g: 0 }], ['luminaria', 12, 4.2, 0, 0, { y: 3.72, g: 0, v: 1 }], ['luminaria', 6, 9, 0, 0, { y: 3.72, g: 0 }],
        ['palete-dentro', 1.4, 13.2, 0], ['palete-dentro', 1.4, 14.9, 0, 0, { v: 1 }], ['engradados', 9.6, 12.5, 0], ['engradados', 12.6, 15.5, 2, 0, { v: 1, vazio: 1 }], ['colchonete', 13.0, 12.9, 0],
        ['gancheira', 16, 14.6, 0, 0, { g: 0 }], ['freezer', 14.6, 15.4, 2],
        ['escrivaninha', 19.4, 15.3, 2], ['computador', 19.4, 15.3, 2, 0, { y: 0.76, g: 0 }], ['cofre', 23.2, 12.8, 3, 0, { v: 1, vazio: 1 }], ['arquivo', 18.45, 13.6, 1], ['cadeira-simples', 20.0, 14.2, 0], ['papeis', 21.4, 13.6, 0]]),
    cobrir: function (X, T) {
      lajeAlta(X, T, [0.35, 0.4, 0.4, 0.4]); X.box(0, 12, 3.86, -0.07, 12, 1.75, 0.24, T.base, { longe: null, pele: 5.5 }); X.box(0, 12, 5.61, -0.07, 12.2, 0.1, 0.34, T.escuro); caixaDagua(X, 20, X.topo + 0.06, 12.5); caixaDagua(X, 17.6, X.topo + 0.06, 12.5);
      X.peca('uexaustor', 5, X.topo + 0.06, 10, 0, function (o) { for (var i = 0; i < 2; i++) { cl(o, i * 2, 0, 0, i * 2 + 1.4, 0.9, 1.4, 0x8b9190, FUNDO); cil(o, i * 2 + 0.7, 0.9, 0.7, 0.45, 0.4, 0.12, 8, 0x4b5251, 'y', 3); } });
    },
    fachada: function (X, T) {
      X.peca('usupmarq|' + T.k, 0, 2.62, 0, 0, function (o) { cl(o, 0, 0, -1.9, 24, 0.2, -ESP, 0xa9a596, 63 - 16); cl(o, -0.02, 0.03, -1.94, 24.02, 0.24, -1.9, 0x8a4a3c, 1 + 2 + 4 + 8 + 32); }); for (var i = 0; i < 4; i++) pilar(X, 0.3 + i * 7.8, -1.7, 0.18, 2.62, 0x8a8f8d);
      for (i = 0; i < 5; i++) friso(X, 0, 24, 3.05 + i * 0.16, 0.05, 0.02, T.escuro); cano(X, 7.9, 3.9, true); arCondicionado(X, 20.4, 2.5, 1);
      X.peca('udoca', 4, 0, 16, 2, function (o) { K.perfil(o, [-3.4, 2.75, -ESP, 2.75, -ESP, 2.95, -3.4, 2.85], -4.6, 0.6, 'x', 0x7d8583); });
    },
  }, { saque: 'saque-mercado' });

  // rodoviária: 24 × 12, os 4 m da frente são a plataforma coberta
  arq('rodoviaria', {
    nx: 12, nz: 4, larg: 24, prof: 12, oz: 4, pe: 1.3, estilo: 2, salaPadrao: 'publico', letreiroEm: [12, 3.27, 6, 0.48], cobre: [[0, 0, 24, 4, 3.6]], semDegrau: function (q) { return q === 0; }, longe: [[12, 3.5, -2.2, 25, 0.55, 5, 0xa9a596, 'cor']],
    cima: ['####BBB#####', '###BBBBB####', '', ''],
    plantas: [[
      '+J+J+J+#+G+G+G+#+W+Q+W+#+',
      '#     M         #       #',
      '+ + + + + + + + + + + + +',
      '#     P         V       #',
      '+#+P+#+ + + + + +#+#+V+#+',
      '#     #         P   #   #',
      '+ + + + + + + + + + + + +',
      '#     #         #   #   #',
      '+J+#+J+W+W+P+W+W+J+#+P+J+']],
    salas: [[[0, 0, 'escritorio'], [0, 2, 'escritorio'], [3, 0, 'publico'], [8, 0, 'loja'], [8, 2, 'banheiro'], [10, 2, 'deposito']]],
    // o último ônibus não veio: as malas continuam em fila, com nome e destino
    moveis: [].concat(movs('cadeiras-espera', [[9.4, 3.4, 0], [11.4, 3.4, 0], [9.4, 5.2, 0], [11.4, 5.2, 0, { g: 0.2 }], [13.6, 5.2, 0]]), [['mala', 8.2, 1.3, 0], ['mala', 8.3, 2.1, 0, 0, { v: 1 }], ['mala', 8.4, 2.9, 0], ['mala', 14.6, 2.6, 0, 0, { v: 2, vazio: 1 }], ['panos', 14.2, 3.4, 0], ['papeis', 12.6, 1.8, 0], ['colchonete', 14.9, 6.2, 0], ['brinquedo', 10.4, 6.4, 0], ['mural', 6.11, 5.4, 1, 0, { v: 1, y: 1.2 }], ['luminaria', 11, 4, 0, 0, { y: 3.72, g: 0 }], ['luminaria', 14, 6.6, 0, 0, { y: 3.72, g: 0, v: 1 }],
      ['balcao', 5.4, 1.0, 1, 0, { g: 0 }], ['registradora', 5.4, 0.6, 1, 0, { y: 0.95, g: 0 }], ['cadeira-simples', 4.3, 1.0, 1], ['escrivaninha', 1.3, 1.0, 0], ['computador', 1.3, 1.0, 0, 0, { y: 0.76, g: 0 }], ['arquivo', 0.45, 3.0, 1], ['papeis', 3.2, 2.4, 0], ['armario-aco', 1.0, 4.4, 0], ['radio-mesa', 4.6, 7.4, 2, 0, { y: 0.76, g: 0 }], ['escrivaninha', 4.6, 7.4, 2], ['cadeira-simples', 4.6, 6.5, 0], ['colchonete', 1.0, 6.6, 0],
      ['vitrine-balcao', 19.8, 2.5, 2], ['vitrine-balcao', 21.85, 2.5, 2, 0, { v: 1, vazio: 1 }], ['prateleira', 23.7, 1.2, 3, 0, { v: 1, vazio: 1 }], ['mesa-bar-dentro', 17.4, 0.9, 0], ['banqueta', 18.1, 0.8, 0], ['expositor', 23.55, 3.4, 3], ['banqueta', 19.8, 1.6, 0, 0, { v: 1 }],
      ['banheiro', 19.4, 7.5, 2], ['banheiro', 18.3, 7.5, 2, 0, { v: 1 }], ['lavatorio', 19.7, 5.2, 3], ['armario-aco', 20.45, 7.2, 1], ['armario-aco', 23.6, 5.2, 3], ['armario-aco', 23.6, 6.5, 3, 0, VAZIO], ['mala', 22.9, 7.5, 0]]),
    cobrir: function (X, T) { lajeAlta(X, T, [0.3, 0.4, 0.4, 0.4]); caixaDagua(X, 21, X.topo + 0.06, 6); },
    fachada: function (X, T) {
      X.box(0, 12, -1.42, -2, 24, 1.42, 4, 0x8b887d); X.caixa(12, -2, 12, 2, -1.4, 1.4, 'piso'); X.box(0, 12, 0, -3.92, 24, 0.02, 0.16, 0xb59a45);
      X.peca('udobrada', 0, 3.55, 0, 0, function (o) { for (var i = 0; i < 6; i++) { var x = -0.5 + i * 4.1667, m = x + 2.0833, b = x + 4.1667; folha(o, [x, 0.55, -4.7, m, 0, -4.7, m, 0, -ESP, x, 0.55, -ESP], 0x9b978a, 0.2, -1, 0); folha(o, [m, 0, -4.7, b, 0.55, -4.7, b, 0.55, -ESP, m, 0, -ESP], 0x918d80, -0.2, -1, 0); folha(o, [x, 0.7, -4.7, m, 0.15, -4.7, m, 0.15, -ESP, x, 0.7, -ESP], 0x8a877b, -0.2, 1, 0); folha(o, [m, 0.15, -4.7, b, 0.7, -4.7, b, 0.7, -ESP, m, 0.15, -ESP], 0x838075, 0.2, 1, 0); folha(o, [x, 0.55, -4.7, m, 0, -4.7, m, 0.15, -4.7, x, 0.7, -4.7], 0xb0ab9b, 0, 0, -1); folha(o, [m, 0, -4.7, b, 0.55, -4.7, b, 0.7, -4.7, m, 0.15, -4.7], 0xb0ab9b, 0, 0, -1); } });
      X.caixa(12, -2.4, 12.4, 2.3, 3.55, 0.6, 'laje');
      for (var i = 0; i < 6; i++) { var x = 1.5833 + i * 4.1667; X.peca('upilarv', x, 0, -3.3, 0, function (o) { K.perfil(o, [-0.12, 0, 0.12, 0, 0.42, 3.55, -0.42, 3.55], -0.13, 0.13, 'z', 0xa39f91, 0x8d897b, [false]); }); X.caixa(x, -3.3, 0.16, 0.16, -1, 4.6, 'parede'); }
      X.peca('ubanco', 0, 0, 0, 0, function (o) { for (var i = 0; i < 3; i++) { var x = [3, 19, 21.6][i]; cl(o, x - 0.9, 0.4, -0.7, x + 0.9, 0.48, -0.25, 0x7a6247, 63); cl(o, x - 0.7, 0, -0.62, x - 0.55, 0.4, -0.3, 0x86837a, 1 + 2 + 32); cl(o, x + 0.55, 0, -0.62, x + 0.7, 0.4, -0.3, 0x86837a, 1 + 2 + 32); } }); [3, 19, 21.6].forEach(function (x) { X.caixa(x, -0.48, 0.9, 0.24, 0, 0.48, 'movel'); });
      X.solto('mala', 7.0, -2.6, 0, 0, 0.2); X.solto('mala', 7.9, -2.5, 0, 1, 0); X.solto('mala', 8.8, -2.6, 0, 2, -0.2); X.solto('papeis', 13, -2.2, 0, 0);
    },
  }, { saque: 'saque-casa' });

  // prédio: 12 × 12, térreo de comércio, três andares de apartamentos e o terraço
  function apartamento(a, L) { return L.map(function (m) { var n = m.slice(); n[4] = a; return n; }); }
  function espelhado(a, L) { return L.map(function (m) { var n = m.slice(); n[1] = 12 - m[1]; n[3] = m[3] === 1 ? 3 : m[3] === 3 ? 1 : m[3]; n[4] = a; return n; }); }
  var APTO = [['pia-cozinha', 1.1, 4.42, 0], ['refrigerador', 0.5, 5.3, 1], ['banheiro', 0.45, 7.5, 1], ['cama-casal', 1.0, 10.8, 2], ['guarda-roupa', 3.55, 11.2, 3], ['gaveteiro', 0.4, 8.6, 1]];
  var CENA_APTO = [
    [['mesa-simples', 1.6, 1.6, 0], ['mesa-posta', 1.6, 1.6, 0, 0, { y: 0.775 }], ['cadeira-simples', 1.4, 2.4, 2], ['televisao', 0.4, 3.2, 1], ['quadro', 0.11, 2.2, 1, 0, { v: 0, y: 1.7 }], ['mala', 2.6, 9.4, 0]],
    [['colchonete', 0.8, 1.4, 0], ['colchonete', 1.9, 1.4, 0, 0, { g: 0.1 }], ['galao', 3.2, 0.8, 0], ['bacias', 0.7, 3.4, 0], ['brinquedo', 2.6, 2.6, 0], ['mural', 0.11, 2.4, 1, 0, { v: 2, y: 1.2 }]],
    [['sofa-velho', 0.62, 1.6, 1], ['mesa-virada', 2.6, 1.0, 0], ['papeis', 2.2, 2.4, 0], ['panos', 1.2, 3.2, 0, 0, { v: 1 }], ['cadeira-simples', 2.4, 9.2, 0, 0, { v: 1 }]],
  ];
  var AP = [
    'J   #   #   J', '+ + + + + + +', '#   P   P   #', '+#+V+ + +V+#+', '#   # # #   #', '+#+ + + + +#+', '# P # # # P #', '+#+V+ + +V+#+', 'J   #   #   J', '+ + + + + + +', '#   #   #   #', '+J+J+J+J+J+J+'];
  arq('predio', {
    nx: 6, nz: 6, alas: [[6], []], estilo: 2, mold: 3, semVene: 1, tabuas: 0.1, escadaDe: 'concreto', salaPadrao: 'escada', escadas: [0, 1, 2, 3].map(function (a) { return { i: 3, j: 2, d: 0, de: a }; }),
    longe: [[7, 12, 7, 2.4, 2.6, 6.2, null, 'cor'], [2, 12.6, 9.4, 1.6, 1.4, 1.6, 0x7f9aa8, 'cor']],
    plantas: [[
      '+W+Q+P+J+Q+W+', '#   #   #   #', '+ + + + + + +', '#   P   P   #', '+ + + + + + +', '#   # # #   #', '+ + + + + + +', '#   # # #   #', '+#+#+ + +#+#+', '#   P   P   #', '+ + + + + + +', '#   #   #   #', '+J+J+P+J+J+J+'],
      ['+J+L+J+J+L+J+'].concat(AP), ['+J+L+J+J+L+J+'].concat(AP), ['+J+L+J+J+L+J+'].concat(AP)],
    salas: [[[0, 0, 'loja'], [4, 0, 'loja'], [2, 0, 'escada'], [0, 4, 'deposito'], [4, 4, 'escritorio']]].concat([0, 1, 2].map(function () { return [[0, 0, 'sala'], [5, 0, 'sala'], [2, 0, 'escada'], [1, 2, 'cozinha'], [4, 2, 'cozinha'], [0, 3, 'banheiro'], [5, 3, 'banheiro'], [0, 4, 'quarto'], [5, 4, 'quarto']]; })),
    // térreo: bazar e chaveiro. 1º: duas famílias. 2º: a banheira cheia que ninguém bebeu. 3º: sala alugada pela CMC
    moveis: [['balcao', 1.2, 4.6, 2], ['prateleira', 0.3, 2.4, 1, 0, { v: 1, vazio: 1 }], ['prateleira', 1.0, 7.72, 2, 0, { v: 0 }], ['papeis', 2.6, 3.0, 0], ['prateleira', 11.7, 2.4, 3, 0, { v: 2 }], ['bancada-oficina', 10.8, 7.5, 2], ['balcao', 10.8, 4.6, 2, 0, { v: 1, vazio: 1 }], ['mural', 4.11, 0.9, 1, 0, { y: 1.2 }], ['armario-aco', 7.62, 11.1, 3], ['cama', 0.7, 10.8, 2], ['guarda-roupa', 3.5, 11.4, 3], ['radio-mesa', 1.8, 11.5, 0, 0, { y: 0 }], ['painel-eletrico', 11.7, 9.4, 3], ['tambor', 11.5, 11.4, 0]].concat(
      apartamento(1, APTO.concat(CENA_APTO[0])), espelhado(1, APTO.concat(CENA_APTO[1])), apartamento(2, APTO.concat(CENA_APTO[2])),
      [['banheira', 11.4, 6.95, 0, 2], ['bacias', 10.6, 6.6, 0, 2], ['pia-cozinha', 10.9, 4.42, 0, 2], ['galao', 11.4, 5.4, 0, 2], ['sofa-velho', 11.35, 1.6, 3, 2], ['mural', 11.89, 3.2, 3, 2, { v: 2, y: 1.2 }], ['cama', 11.3, 10.8, 2, 2], ['guarda-roupa', 8.45, 11.2, 1, 2], ['papeis', 10.0, 9.4, 0, 2]],
      [['escrivaninha', 1.2, 1.0, 0, 3], ['computador', 1.2, 1.0, 0, 3, { y: 0.76, g: 0 }], ['escrivaninha', 0.6, 3.2, 1, 3], ['arquivo', 3.65, 0.6, 3, 3], ['arquivo', 3.65, 1.3, 3, 3, VAZIO], ['mural', 0.11, 1.8, 1, 3, { v: 1, y: 1.2 }], ['papeis', 2.4, 2.2, 0, 3], ['pia-cozinha', 1.1, 4.42, 0, 3], ['banheiro', 0.45, 7.5, 1, 3], ['prateleira', 0.3, 9.4, 1, 3, { v: 6 }], ['arquivo', 0.6, 11.6, 2, 3], ['caixa-cmc', 2.2, 11.3, 0, 3], ['caixa-cmc', 3.4, 11.3, 0, 3], ['papeis', 2.4, 9.6, 0, 3, { v: 1 }]], espelhado(3, APTO.concat(CENA_APTO[2]))),
    cobrir: function (X, T) {
      var y = X.topo, L = [[3, 6, 3, 6], [10, 6, 2, 6], [7, 2, 1, 2], [7, 10, 1, 2]], i; // laje com a boca da escada (x 6–8, z 4–8)
      L.forEach(function (l) { X.box(0, l[0], y - 0.02, l[1], l[2] * 2, 0.06, l[3] * 2, 0x7d7a70); X.caixa(l[0], l[1], l[2], l[3], y - 0.14, 0.18, 'laje'); });
      for (i = 0; i < 4; i++) { var eX = i < 2; X.box(0, eX ? 6 : i === 2 ? 0 : 12, y, eX ? (i ? 12 : 0) : 6, eX ? 12.2 : 0.2, 1.05, eX ? 0.2 : 11.8, T.base); X.box(0, eX ? 6 : i === 2 ? 0 : 12, y + 1.05, eX ? (i ? 12 : 0) : 6, eX ? 12.3 : 0.3, 0.07, eX ? 0.3 : 12.3, T.claro); X.caixa(eX ? 6 : i === 2 ? 0 : 12, eX ? (i ? 12 : 0) : 6, eX ? 6 : 0.1, eX ? 0.1 : 6, y, 1.1, 'parede'); }
      // casa da escada: paredes de 12 cm vistas dos dois lados, com a porta para o lado oeste
      var W = [[5.94, 6, 0.12, 4], [8.06, 7, 0.12, 6], [7, 3.94, 2.24, 0.12], [7, 10.06, 2.24, 0.12]]; W.forEach(function (w) { X.box(0, w[0], y, w[1], w[2], 2.5, w[3], T.claro, { longe: null }); X.caixa(w[0], w[1], w[2] / 2, w[3] / 2, y, 2.5, 'parede'); });
      X.box(0, 5.94, y + 2.1, 9, 0.12, 0.4, 2, T.claro); X.box(0, 7, y + 2.5, 7, 2.5, 0.12, 6.4, 0x86827a); X.caixa(7, 7, 1.2, 3.2, y + 2.5, 0.12, 'laje'); X.peca('uportaterraco', 5.94, y, 8.05, 0, function (o) { K.folhaDupla(o, [0, 0.02, 0, -0.8, 0.02, -0.5, -0.8, 2.05, -0.5, 0, 2.05, 0], 0x5f6f78, 0.5, 0, -0.8); });
      caixaDagua(X, 2, y + 0.06, 9.4); caixaDagua(X, 3.8, y + 0.06, 9.4); X.caixa(2.9, 9.4, 1.8, 0.8, y, 1.7, 'parede'); antena(X, 10.6, y, 10.4);
      X.peca('ucolchaoterraco', 0, y + 0.06, 0, 0, function (o) { chanfrada(o, 9.0, 0, 1.0, 9.9, 0.16, 2.8, 0.04, 0x8d8a7c); cl(o, 9.1, 0.16, 1.1, 9.8, 0.26, 1.5, 0xaaa594, 63 - 8); K.folhaDupla(o, [8.6, 1.9, 0.4, 11.4, 1.8, 0.4, 11.4, 1.5, 3.2, 8.6, 1.55, 3.2], 0x5f7a86, 0, 1, 0); barra(o, 8.6, 0, 3.2, 8.6, 1.55, 3.2, 0.05, 0.05, M2); barra(o, 11.4, 0, 3.2, 11.4, 1.5, 3.2, 0.05, 0.05, M2); }); X.caixa(9.45, 1.9, 0.45, 0.9, y, 0.2, 'movel'); // alguém vigiou a cidade daqui
    },
    fachada: function (X, T) {
      var i, a; for (a = 1; a < 5; a++) X.peca('ufaixapredio|' + T.k, 0, a * 3 - 0.16, 0, 0, function (o) { cl(o, -ESP - 0.06, 0, -ESP - 0.12, 12 + ESP + 0.06, 0.16, -ESP, T.claro, 63 - 16); cl(o, -ESP - 0.06, 0, 12 + ESP, 12 + ESP + 0.06, 0.16, 12 + ESP + 0.06, T.claro, 63 - 32); });
      X.peca('umarqpredio|' + T.k, 0, 2.7, 0, 0, function (o) { cl(o, -0.1, 0, -1.5, 12.1, 0.18, -ESP, 0xa9a596, 63 - 16); cl(o, -0.12, 0.02, -1.53, 12.12, 0.16, -1.5, T.escuro, 32); });
      for (i = 0; i < 2; i++) X.peca('ulamina12|' + T.k, 4 + i * 4, 3, 0, 0, function (o) { cl(o, -0.1, 0, -0.42, 0.1, 9.9, -ESP, T.escuro, 1 + 2 + 4 + 8 + 32); });
      for (a = 1; a < 4; a++) for (i = 0; i < 2; i++) X.peca('upeitoril|' + (X.p.feitio % 3), 0.35 + i * 8, a * 3 + 0.2, 0, 0, function (o) { var C = [[0x6f8f92, 0x86a3a3], [0x9a7a56, 0xb09470], [0x7d9079, 0x95a68d]][X.p.feitio % 3]; for (var q = 0; q < 5; q++) folha(o, [q * 0.66, 0, -0.107, q * 0.66 + 0.62, 0, -0.107, q * 0.66 + 0.62, 0.62, -0.107, q * 0.66, 0.62, -0.107], C[q % 2], 0, 0, -1); });
      for (i = 0; i < 5; i++) { a = 1 + (i * 2 + X.p.feitio) % 3; arCondicionado(X, [1, 11, 3, 9, 5][i], a * 3 + 0.36 - (i > 1 ? 0 : 0), i % 2); } cano(X, 6.2, 12, true);
      fio(X, 0.2, 11.6, -0.2, 11.8, 9.2, -0.2, 0.5);
    },
  }, { saque: 'saque-casa' });

  // hospital: 24 × 16 em dois andares
  var LEITOS = function (a) { return movs('cama-hospital', [[1.1, 9.4, 1], [1.1, 11.4, 1, { v: 1 }], [1.1, 13.6, 1], [6.9, 11.2, 3, { v: 1 }], [6.9, 13.6, 3]], a); };
  arq('hospital', {
    nx: 12, nz: 8, alas: function (m) { return m[2] < 6 ? 'f' + (m[1] < 4 ? 0 : m[1] < 8 ? 1 : m[1] < 16 ? 2 : m[1] < 20 ? 3 : 4) : m[2] < 8 ? 'c' + Math.floor(m[1] / 12) : 't' + (m[1] < 8 ? 0 : m[1] < 16 ? 1 : 2); }, estilo: 2, mold: 3, semVene: 1, tabuas: 0.1, escadaDe: 'concreto', salaPadrao: 'hospital', guarnicao: 0x7f8c88, paleta: { base: 0xb9bcb0, escuro: 0x5f7f86, claro: 0xcfd1c6, detalhe: 0x4a5558, telhado: 0x7f4a35 }, letreiroEm: [12, 3.32, 6.6, 0.56], escadas: [{ i: 5, j: 4, d: 1, de: 0 }],
    longe: [[12, 6, 5, 4.4, 2.6, 4, 0x5f7f86, 'cor'], [12, 2.7, -1.7, 8.6, 0.3, 3.2, 0xb9bcb0, 'cor']],
    plantas: [[
      '+J+J+#+J+W+A+A+W+J+#+J+J+', 'J   #   #       #   #   J', '+ + + + + + + + + + + + +', '#   #   #       P   #   #', '+ + + + + + + + + + + + +', '#   #   #       M   #   #', '+P+#+P+#+ + + + +#+#+#+P+', 'J                       J', '+#+V+#+#+ +#+#+ +#+#+V+#+', 'J       #       #       J', '+ + + + +#+#+#+P+ + + + +', '#       #       #       #', '+ + + + + + + + + + + + +', 'J       #       #       J', '+ + + + + + + + + + + + +', '#       #       #       #', '+J+#+J+#+J+P+#+J+#+J+#+J+'], [
      '+J+J+#+J+L+L+L+L+J+#+J+J+', 'J   #   #       #   #   J', '+ + + + + + + + + + + + +', '#   #   #       #   #   #', '+ + + + + + + + + + + + +', '#   #   #       #   #   #', '+P+#+P+#+ + + + +P+#+P+#+', 'J                       J', '+#+V+#+#+ +#+#+ +#+#+P+#+', 'J       # #     #       J', '+ + + + +#+#+#+P+ + + + +', '#       #       #       #', '+ + + + + + + + + + + + +', 'J       #       #       J', '+ + + + + + + + + + + + +', '#       #       #       #', '+J+#+J+#+J+#+J+J+#+J+#+J+']],
    salas: [[[8, 0, 'deposito'], [10, 0, 'deposito'], [4, 5, 'cozinha']], [[4, 5, 'cozinha']]],
    moveis: [].concat([['guiche', 10.2, 4.6, 2], ['guiche', 12.25, 4.6, 2, 0, { v: 1, vazio: 1 }], ['cadeiras-espera', 9.0, 1.6, 1], ['cadeiras-espera', 14.9, 1.4, 3], ['maca', 13.6, 7.0, 0, 0, { g: 1.2 }], ['papeis', 11.0, 2.4, 0], ['papeis', 12.4, 6.8, 0, 0, { v: 1 }], ['mural', 8.11, 2.6, 1, 0, { v: 1, y: 1.2 }], ['arquivo', 10.8, 5.75, 0],
      // consultórios
      ['maca', 0.6, 1.6, 0], ['armario-remedios', 3.75, 1.4, 3], ['escrivaninha', 2.6, 2.8, 2], ['lavatorio', 0.4, 4.6, 1], ['maca', 4.6, 1.4, 0], ['armario-remedios', 7.72, 3.4, 3, 0, VAZIO], ['armario-aco', 7.7, 1.4, 3], 
      // farmácia do hospital e a sala dos bebedouros arrancados
      ['armario-remedios', 19.72, 1.0, 3], ['armario-remedios', 19.72, 2.2, 3], ['prateleira', 18.0, 0.34, 0, 0, { v: 4 }], ['sucata-pilha', 21.6, 1.8, 0], ['lavatorio', 23.4, 1.0, 3], ['lavatorio', 21.0, 3.2, 2, 0, { g: 0.6 }], ['galao', 23.4, 2.2, 0, 0, { v: 1 }],
      // corredor
      ['maca', 18.0, 6.42, 1, 0, { g: 0 }],
      // esterilização
      ['pia-cozinha', 9.0, 15.6, 2], ['armario-aco', 8.4, 12.0, 1], ['mesa-simples', 14.4, 13.4, 1],
      // enfermaria da direita: bacias embaixo de cada torneira
      ['cama-hospital', 17.1, 9.4, 1], ['cama-hospital', 17.1, 11.6, 1], ['cama-hospital', 17.1, 13.8, 1, 0, { v: 1 }], ['cama-hospital', 22.9, 13.2, 3], ['armario-aco', 23.65, 14.9, 3], ['bacias', 20.0, 15.2, 0], ['soro', 18.4, 10.6, 0], ['armario-remedios', 18.6, 8.32, 0]], LEITOS(0), [['soro', 2.4, 10.4, 0], ['gaveteiro', 4.0, 15.6, 2], ['armario-aco', 5.6, 15.65, 2], ['panos', 4.0, 11.6, 0], ['papeis', 3.8, 9.4, 0]],
      // em cima: posto de enfermagem, quartos, enfermaria amarrada e o isolamento
      [['balcao', 11.0, 3.4, 0, 1], ['balcao', 13.05, 3.4, 0, 1, { v: 1, vazio: 1 }], ['armario-remedios', 8.35, 2.0, 1, 1], ['computador', 11.0, 3.4, 0, 1, { y: 0.95, g: 0 }], ['cama-hospital', 1.0, 1.6, 0, 1], ['armario-aco', 3.7, 1.4, 3, 1], ['cama-hospital', 5.0, 1.6, 0, 1, { v: 1 }], ['armario-aco', 7.7, 1.4, 3, 1, VAZIO], ['cama-hospital', 19.0, 1.6, 0, 1], ['cadeira-simples', 17.2, 1.4, 1, 1], ['cama-hospital', 23.0, 1.6, 0, 1, { v: 1 }], ['armario-remedios', 20.32, 3.6, 1, 1], ['mural', 12.0, 7.89, 2, 1, { v: 2, y: 1.2 }]],
      LEITOS(1), [['armario-remedios', 4.0, 15.7, 2, 1], ['armario-aco', 5.4, 15.65, 2, 1, VAZIO], ['pia-cozinha', 9.0, 15.6, 2, 1], ['armario-aco', 8.4, 12.0, 1, 1], ['colchonete', 14.6, 14.4, 0, 1]],
      movs('cama-hospital', [[17.1, 10.0, 1, { v: 1 }], [17.1, 12.4, 1, { v: 1 }], [22.9, 10.0, 3, { v: 1 }], [22.9, 12.4, 3, { v: 1 }]], 1), movs('biombo', [[17.4, 11.2, 0], [22.6, 11.2, 0]], 1), movs('soro', [[18.3, 9.6], [21.7, 12.0]], 1), [['armario-remedios', 18.0, 15.7, 2, 1], ['bancada-lab', 21.4, 15.6, 2, 1]]),
    cobrir: function (X, T) {
      lajeAlta(X, T, [0.8, 0.5, 0.5, 0.5]); X.box(0, 12, 6, 5, 4.4, 2.6, 4, T.escuro); X.box(0, 12, 8.6, 5, 4.7, 0.12, 4.3, T.claro);
      X.peca('uH', 12, 7.3, 2.9, 0, function (o) { cl(o, -0.95, -0.95, -0.08, 0.95, 0.95, 0.1, 0x3f6f8a, 63 - 16); cl(o, -0.6, -0.65, -0.14, -0.28, 0.65, -0.08, 0xd2d4c8, 63 - 16); cl(o, 0.28, -0.65, -0.14, 0.6, 0.65, -0.08, 0xd2d4c8, 63 - 16); cl(o, -0.28, -0.15, -0.14, 0.28, 0.15, -0.08, 0xd2d4c8, 4 + 8 + 32); });
      caixaDagua(X, 18, 6.06, 12); caixaDagua(X, 20, 6.06, 12); X.peca('ugerador', 4, 6.06, 11, 0, function (o) { cl(o, 0, 0, 0, 2.4, 1.2, 1.3, 0x7d8583, FUNDO); cil(o, 1.8, 1.2, 0.65, 0.12, 0.12, 0.8, 6, PRETO, 'y', 3); });
    },
    fachada: function (X, T) {
      friso(X, 0, 24, 2.92, 0.14, 0.08, T.claro); friso(X, 0, 24, 5.85, 0.15, 0.1, T.claro); friso(X, 0, 24, 0.95, 0.08, 0.015, T.escuro); friso(X, 0, 24, 4.0 - 0.2, 0.08, 0.015, T.escuro);
      X.box(0, 12, 2.62, -1.7, 8.6, 0.22, 3.2, 0xa9a596); X.box(0, 12, 2.62, -3.32, 8.7, 0.3, 0.1, T.escuro); pilar(X, 8.1, -3.0, 0.24, 2.62, 0x9d9a8c); pilar(X, 15.9, -3.0, 0.24, 2.62, 0x9d9a8c); X.caixa(12, -1.7, 4.3, 1.6, 2.62, 0.22, 'laje');
      for (var i = 0; i < 5; i++) X.peca('ubrise|' + T.k, 8.35 + i * 1.8, 3.75, 0, 0, function (o) { cl(o, -0.05, 0, -0.55, 0.05, 1.9, -ESP, T.escuro, 63 - 16); });
      arCondicionado(X, 3, 3.4); arCondicionado(X, 21, 3.4); arCondicionado(X, 19, 0.5 + 1.9, 1); arCondicionado(X, 5.0, 3.35, 1); cano(X, 4, 6, true); cano(X, 20, 6, true); cano(X, 7.95, 6);
      X.solto('maca', 5.6, -2.2, 1, 1, 0.3); X.solto('fita', 9.4, -3.6, 0, 1, 0); X.solto('barreira', 17.6, -3.2, 0, 0, 0.2);
    },
  }, { saque: 'saque-hospital' });

  // prédio público: 20 × 12 em dois andares, com o corpo central adiantado
  var PUB_C = 'J                   J';
  arq('publico', {
    nx: 10, nz: 6, alas: [[6, 14], [7]], estilo: 0, mold: 1, tabuas: 0.08, grade: 1, nobre: 1, salaPadrao: 'publico', letreiroEm: [10, 6.52, 6.4, 0.6], escadas: [{ i: 4, j: 4, d: 1, de: 0 }], escadaDe: 'madeira',
    longe: [[10, 6, 0, 8.4, 1.9, 0.6, null, 'cor']],
    plantas: [[
      '+J+J+#+J+V+P+J+#+J+J+', 'J     #       #     J', '+ + + + + + + + + + +', '#     P       P     #', '+ + + + + + + + + + +', '#     #       #     #', '+#+#+#+ + + + +#+#+#+', PUB_C, '+#+V+#+ +#+#+ +#+V+#+', '#     #       #     #', '+ + + +#+#+#+P+ + + +', '#     #       #     #', '+J+#+J+#+P+J+#+J+#+J+'], [
      '+J+J+#+J+P+V+J+#+J+J+', 'J     #       #     J', '+ + + + + + + + + + +', '#     #       #     #', '+ + + + + + + + + + +', '#     #       #     #', '+#+P+#+#+V+#+#+#+P+#+', PUB_C, '+#+V+#+ +#+#+ +#+V+#+', '#     # #     #     #', '+ + + +#+#+#+P+ + + +', '#     #       #     #', '+J+#+J+#+J+J+#+J+#+J+']],
    salas: [[[0, 0, 'escritorio'], [7, 0, 'escritorio'], [0, 4, 'escritorio'], [7, 4, 'escritorio'], [3, 5, 'deposito']], [[0, 0, 'escritorio'], [3, 0, 'escritorio'], [7, 0, 'escritorio'], [0, 4, 'escritorio'], [7, 4, 'escritorio'], [3, 5, 'banheiro']]],
    cobrir: function (X, T) {
      lajeAlta(X, T, [0.55, 0.45, 0.45, 0.45]); caixaDagua(X, 4, 6.06, 9); caixaDagua(X, 16, 6.06, 9);
      X.peca('ufrontao|' + T.k, 10, 6, 0, 0, function (o) { cl(o, -4.2, 0, -0.19, 4.2, 0.95, 0.12, T.base, FUNDO); K.perfil(o, [-4.4, 0.95, 4.4, 0.95, 4.4, 1.08, 0, 1.95, -4.4, 1.08], -0.42, 0.12, 'z', T.claro); folha(o, [-3.4, 1.12, -0.43, 3.4, 1.12, -0.43, 0, 1.78, -0.43], T.escuro, 0, 0, -1); });
      X.peca('umastro', 10, 7.7, -0.1, 0, function (o) { barra(o, 0, 0, 0, 0, 2.6, 0, 0.06, 0.06, INOX); K.folhaDupla(o, [0.03, 2.5, 0, 1.0, 2.3, 0.15, 0.9, 1.7, 0.05, 0.6, 1.95, 0.1, 0.03, 1.85, 0], 0x7d8a72, 0, 0, -1); });
    },
    fachada: function (X, T) {
      friso(X, 0, 20, 2.9, 0.14, 0.12, T.claro); friso(X, 0, 20, 5.72, 0.12, 0.1, T.claro); friso(X, 0, 20, 5.84, 0.18, 0.26, T.claro); var i;
      for (i = 0; i < 4; i++) X.peca('ucoluna|' + T.k, 6 + [0, 1.95, 6.05, 8][i], 0, 0, 0, function (o) { cl(o, -0.24, 0, -0.36, 0.24, 0.45, -ESP, T.escuro, 1 + 2 + 4 + 32); cl(o, -0.17, 0.45, -0.28, 0.17, 5.5, -ESP, T.claro, 1 + 2 + 32); cl(o, -0.25, 5.5, -0.36, 0.25, 5.72, -ESP, T.claro, 1 + 2 + 8 + 32); });
      for (i = 0; i < 2; i++) X.peca('upilq|' + T.k, i ? 19.7 : -0.1, 0, 0, 0, function (o) { cl(o, 0, 0, -0.2, 0.4, 5.72, -ESP, T.claro, 1 + 2 + 32); });
      sacada(X, 8.2, 11.8, 3, T);
      for (i = 0; i < 2; i++) { X.box(0, 10, -0.3 + i * 0.14 - 0.4, -0.9 + i * 0.4, 6.4 - i * 0.8, 0.44, 1.6 - i * 0.8, 0x9a978b); X.caixa(10, -0.9 + i * 0.4, 3.2 - i * 0.4, 0.8 - i * 0.4, -1, 0.74 + i * 0.14, 'piso'); }
      arCondicionado(X, 5, 3.4, 1); arCondicionado(X, 17, 3.4, 1); cano(X, 6, 6, true); cano(X, 14, 6, true);
    },
  }, { saque: 'saque-escritorio' });

  // guarita: 4 × 4
  arq('guarita', {
    nx: 2, nz: 2, estilo: 2, mold: 3, semVene: 1, salaPadrao: 'escritorio',
    plantas: [['+J+J+', 'J   J', '+ + +', 'P   J', '+#+J+']], salas: [[[0, 0, 'escritorio']]],
    moveis: [['balcao', 2.0, 0.6, 0, 0, { g: 0 }], ['radio-mesa', 2.5, 0.55, 0, 0, { y: 0.95, g: 0 }], ['cadeira-simples', 1.6, 1.4, 2], ['armario-aco', 1.0, 3.66, 2], ['bacias', 3.4, 3.4, 0], ['mural', 3.0, 3.89, 2, 0, { v: 2, y: 1.2 }], ['papeis', 2.4, 2.2, 0]],
    cobrir: function (X, T) { X.box(0, 2, 2.98, 2, 5.2, 0.18, 5.2, 0xa9a596); X.box(0, 2, 2.98, -0.61, 5.24, 0.2, 0.04, T.escuro); X.caixa(2, 2, 2.6, 2.6, 2.98, 0.2, 'laje'); X.peca('uholofote', 0.5, 3.16, 0, 0, function (o) { barra(o, 0, 0, 0, 0, 1.2, 0, 0.06, 0.06, PRETO); cl(o, -0.25, 1.1, -0.3, 0.25, 1.45, -0.05, 0x5a6360, 63); folha(o, [-0.2, 1.14, -0.305, 0.2, 1.14, -0.305, 0.2, 1.41, -0.305, -0.2, 1.41, -0.305], 0xa9b0a0, 0, 0, -1); }); antena(X, 3.4, 3.16, 3.2); },
  }, { saque: 'saque-escritorio' });

  // ── a matriz: três naves, torre com relógio parado e sino, a que se sobe ───────────────────
  var MZ = { base: 0xc4bca8, escuro: 0x8d8674, claro: 0xd8d1be, detalhe: 0x55483a, telhado: 0x8a5238 };
  function paredeLivre(o, x0, z0, x1, z1, y0, y1, cor, nx, nz, faixas) { var n0 = o.n.length; for (var i = 0; i < faixas; i++) { var a = y0 + (y1 - y0) * i / faixas, b = y0 + (y1 - y0) * (i + 1) / faixas; folha(o, [x0, a, z0, x1, a, z1, x1, b, z1, x0, b, z0], cor, nx, 0, nz); } K.superficie(o, n0, 5.5); }
  function torre(X) {
    var T = 4, y1 = 9.6, y2 = 12.3, i;
    X.peca('umztorre', 0, 0, 0, 0, function (o) { // fuste, cunhais, frisos, câmara do sino e a agulha
      o.variacao = 0.02; var e = ESP, a = -e, b = T + e, Y0 = 6, k, s, B = MZ.base, C = MZ.claro;
      function quatro(f) { for (var q = 0; q < 4; q++) { K.transformar(o, T / 2, 0, T / 2, 0, q * MEIA, 0); f(q); K.semTransformar(o); } } // cada face olha para −Z local
      quatro(function (q) {
        var M = T / 2 + e; paredeLivre(o, -M, -M, M, -M, q === 1 || q === 0 ? 5.9 : 0.02, y1 + 0.95, B, 0, -1, 3); // as faces da nave só aparecem acima do telhado; as da rua já têm painel até 6 m
        for (s = -1; s <= 1; s += 2) cl(o, s < 0 ? -M - 0.1 : M - 0.38, 0, -M - 0.1, s < 0 ? -M + 0.38 : M + 0.1, y2, -M, C, 1 + 2 + 32);
        cl(o, -M - 0.16, 6.0, -M - 0.16, M + 0.16, 6.22, -M, C, BARRA_C); cl(o, -M - 0.16, y1 - 0.12, -M - 0.16, M + 0.16, y1 + 0.12, -M, C, BARRA_C); cl(o, -M - 0.28, y2, -M - 0.28, M + 0.28, y2 + 0.3, -M + 0.3, C, BARRA_C);
        // sineira: dois pilares, o arco em três folhas e o peitoril
        paredeLivre(o, -M, -M, -0.8, -M, y1 + 0.95, y2, B, 0, -1, 1); paredeLivre(o, 0.8, -M, M, -M, y1 + 0.95, y2, B, 0, -1, 1);
        folha(o, [-0.8, 11.7, -M, -0.45, 12.05, -M, -0.45, y2, -M, -0.8, y2, -M], B, 0, 0, -1); folha(o, [0.45, 12.05, -M, 0.8, 11.7, -M, 0.8, y2, -M, 0.45, y2, -M], B, 0, 0, -1); folha(o, [-0.45, 12.05, -M, 0.45, 12.05, -M, 0.45, y2, -M, -0.45, y2, -M], B, 0, 0, -1);
        for (s = -1; s <= 1; s += 2) folha(o, [s * 0.8, y1 + 0.95, -M, s * 0.8, y1 + 0.95, -M + 0.3, s * 0.8, 11.7, -M + 0.3, s * 0.8, 11.7, -M], C, -s, 0, 0); cl(o, -0.95, y1 + 0.88, -M - 0.1, 0.95, y1 + 1.0, -M + 0.32, C, 4 + 8 + 16 + 32);
        // por dentro da câmara e do fuste
        var N = -T / 2 + 0.12; paredeLivre(o, -1.9, N, 1.9, N, 5.9, y1 + 0.95, 0xa8a18f, 0, 1, 2); paredeLivre(o, -1.9, N, -0.8, N, y1 + 0.95, y2 + 0.02, 0xa8a18f, 0, 1, 1); paredeLivre(o, 0.8, N, 1.9, N, y1 + 0.95, y2 + 0.02, 0xa8a18f, 0, 1, 1);
        // relógio parado às 4h20, na frente e do lado da praça
        if (q === 1 || q === 0) { cil(o, 0, 8.2, -M - 0.02, 0.95, 0.95, 0.1, 14, C, 'z', 1); cil(o, 0, 8.2, -M - 0.05, 0.8, 0.8, 0.04, 14, 0xa49c86, 'z', 1); for (k = 0; k < 12; k += 3) { var an = k * Math.PI / 6; folha(o, [Math.sin(an) * 0.6 - 0.04, 8.2 + Math.cos(an) * 0.6 - 0.07, -M - 0.1, Math.sin(an) * 0.6 + 0.04, 8.2 + Math.cos(an) * 0.6 - 0.07, -M - 0.1, Math.sin(an) * 0.6 + 0.04, 8.2 + Math.cos(an) * 0.6 + 0.07, -M - 0.1, Math.sin(an) * 0.6 - 0.04, 8.2 + Math.cos(an) * 0.6 + 0.07, -M - 0.1], PRETO, 0, 0, -1); } barra(o, 0, 8.2, -M - 0.12, -0.36, 7.98, -M - 0.12, 0.05, 0.02, PRETO); barra(o, 0, 8.2, -M - 0.12, -0.56, 7.88, -M - 0.13, 0.035, 0.02, PRETO); }
      });
      cil(o, T / 2, y2 + 0.3, T / 2, 3.05, 0.1, 3.3, 4, 0x8a5238, 'y', 0, Math.PI / 4);
      folha(o, [-0.2, y2 + 0.31, -0.2, T + 0.2, y2 + 0.31, -0.2, T + 0.2, y2 + 0.31, T + 0.2, -0.2, y2 + 0.31, T + 0.2], C, 0, 1, 0); folha(o, [0, y2, 0, T, y2, 0, T, y2, T, 0, y2, T], 0x6f6048, 0, -1, 0);
      cl(o, T / 2 - 0.05, y2 + 3.5, T / 2 - 0.05, T / 2 + 0.05, y2 + 5.0, T / 2 + 0.05, PRETO, FUNDO); cl(o, T / 2 - 0.05, y2 + 4.35, T / 2 - 0.42, T / 2 + 0.05, y2 + 4.45, T / 2 + 0.42, PRETO, 63);
    });
    for (i = 0; i < 4; i++) X.caixa(i < 2 ? T / 2 : i === 2 ? 0 : T, i < 2 ? (i ? T : 0) : T / 2, i < 2 ? T / 2 : ESP, i < 2 ? ESP : T / 2, 6, 4.6, 'parede');
    X.caixa(T / 2, T / 2, T / 2 + 0.2, T / 2 + 0.2, y2, 0.4, 'laje');
  }
  // A escada da torre: seis lances de 1,6 m rentes às paredes, com um patamar em cada quina
  var LANCES = [[1.15, 0.6, 1, 0], [3.4, 1.15, 0, 1], [2.85, 3.4, -1, 0], [0.6, 2.85, 0, -1], [1.15, 0.6, 1, 0], [3.4, 1.15, 0, 1]];
  function subirTorre(X) {
    X.por(1, geo('umzescada', null, function (o) {
      var M = 0x6b5236, N = 0x7a6247, i, k; o.variacao = 0.08;
      for (i = 0; i < 6; i++) { var L = LANCES[i], y = i * 1.6, r = 1.7, px = L[2] ? 0 : 0.5, pz = L[2] ? 0.5 : 0, ex = L[0] + L[2] * r, ez = L[1] + L[3] * r;
        for (k = 0; k < 7; k++) { var a = (k + 0.5) / 7 * r, cx = L[0] + L[2] * a, cz = L[1] + L[3] * a, hy = y + 1.6 * (k + 1) / 7, dx = L[2] ? 0.13 : 0.5, dz = L[2] ? 0.5 : 0.13; cl(o, cx - dx, hy - 0.05, cz - dz, cx + dx, hy, cz + dz, k % 2 ? M : N, L[2] ? 1 + 2 + 4 + 8 : 4 + 8 + 16 + 32); }
        for (k = -1; k <= 1; k += 2) K.folhaDupla(o, [L[0] + px * k, y - 0.06, L[1] + pz * k, ex + px * k, y + 1.5, ez + pz * k, ex + px * k, y + 1.68, ez + pz * k, L[0] + px * k, y + 0.12, L[1] + pz * k], 0x55432f, pz * k, 0, px * k);
        var ix = (2 - (L[0] + ex) / 2) > 0 ? 1 : -1, iz = (2 - (L[1] + ez) / 2) > 0 ? 1 : -1, gx = L[2] ? 0 : 0.5 * ix, gz = L[2] ? 0.5 * iz : 0; galho(o, [[L[0] + gx, y + 0.9, L[1] + gz, 0.035], [ex + gx, y + 2.5, ez + gz, 0.035]], 3, M); galho(o, [[L[0] + gx, y, L[1] + gz, 0.035], [L[0] + gx, y + 0.95, L[1] + gz, 0.035]], 3, M);
        if (i < 5) { var qx = i % 4 === 0 || i % 4 === 1 ? 3.4 : 0.6, qz = i % 4 === 1 || i % 4 === 2 ? 3.4 : 0.6; cl(o, qx - 0.55, y + 1.5, qz - 0.55, qx + 0.55, y + 1.6, qz + 0.55, N, 63); }
      }
      cl(o, 0.1, 9.46, 1.2, 2.8, 9.6, 3.9, 0x7a6247, 63); cl(o, 2.8, 9.46, 2.85, 3.9, 9.6, 3.9, 0x6b5236, 63); // o piso do sino
      barra(o, 0.1, 10.5, 1.22, 2.78, 10.5, 1.22, 0.06, 0.06, M); barra(o, 2.78, 10.5, 1.22, 2.78, 10.5, 2.8, 0.06, 0.06, M); for (k = 0; k < 5; k++) { var gx2 = k < 3 ? 0.2 + k * 1.28 : 2.78, gz2 = k < 3 ? 1.22 : 1.22 + (k - 2) * 0.78; barra(o, gx2, 9.6, gz2, gx2, 10.5, gz2, 0.05, 0.05, M); }
      galho(o, [[1.5, 10.6, 2.4, 0.015], [1.5, 7.2, 2.35, 0.015], [1.58, 5.4, 2.3, 0.012]], 3, 0x8d7f5c); // a corda, cortada
    }), 0, 0, 0, 0, { luz: X.L, longe: null, agua: null });
    LANCES.forEach(function (L, i) {
      var y = i * 1.6, k, r = 1.7, q = L[2] === 1 ? 1 : L[2] === -1 ? -1 : L[3] === 1 ? 0 : 2;
      for (k = 0; k < 4; k++) X.caixa(L[0] + L[2] * (k + 0.5) / 4 * r, L[1] + L[3] * (k + 0.5) / 4 * r, 0.52, r / 8, y + k * 0.4 - 0.12, 0.52, 'madeira', 0.4, false, q * MEIA);
      if (i < 5) { var qx = i % 4 === 0 || i % 4 === 1 ? 3.4 : 0.6, qz = i % 4 === 1 || i % 4 === 2 ? 3.4 : 0.6; X.caixa(qx, qz, 0.56, 0.56, y + 1.42, 0.18, 'madeira'); }
    });
    X.caixa(1.45, 2.55, 1.35, 1.35, 9.46, 0.14, 'madeira'); X.caixa(3.35, 3.38, 0.6, 0.55, 9.46, 0.14, 'madeira'); X.caixa(1.45, 1.22, 1.35, 0.04, 9.6, 0.9, 'madeira'); X.caixa(2.78, 2.0, 0.04, 0.78, 9.6, 0.9, 'madeira');
    X.por(0, Cenario.geometria('sino', 0), 1.5, 10.5, 2.5, 0, { longe: null, agua: null });
  }
  function aguaTelha(X, x0, x1, zA, yA, zB, yB, k) { // um pano de telha da beirada (A) à cumeeira (B)
    X.por(0, guardada('umztelha|' + k, function () { var o = new K.Obra(), nr = Math.max(2, Math.round(Math.abs(zB - zA) / 1.1)), nc = Math.round((x1 - x0) / 2), r, c, d = zB > zA ? -1 : 1; o.variacao = 0.13;
      for (r = 0; r < nr; r++) for (c = 0; c < nc; c++) { var a = r / nr, b = (r + 1) / nr, q = acaso1(r * 13 + c * 7 + zA), X0 = x0 + (x1 - x0) * c / nc, X1 = x0 + (x1 - x0) * (c + 1) / nc, z0 = zA + (zB - zA) * a, z1 = zA + (zB - zA) * b; folha(o, [X0, yA + (yB - yA) * a + 0.18, z0, X1, yA + (yB - yA) * a + 0.18, z0, X1, yA + (yB - yA) * b + 0.12, z1, X0, yA + (yB - yA) * b + 0.12, z1], q < 0.13 ? COR.sujeira : q > 0.94 ? 0x6a6a50 : MZ.telhado, 0, 1, d * 0.5); }
      folha(o, [x0, yA - 0.02, zA, x1, yA - 0.02, zA, x1, yA + 0.18, zA, x0, yA + 0.18, zA], 0x5f4c36, 0, 0, d); folha(o, [x0, yA - 0.02, zA, x1, yA - 0.02, zA, x1, yA - 0.02, zA - d * 0.6, x0, yA - 0.02, zA - d * 0.6], 0x7a6a52, 0, -1, 0); return K.geometria(o); }), 0, 0, 0, 0, SEM);
  }
  arq('matriz', {
    nx: 12, nz: 7, alas: function (m) { return m[2] < 4 && m[1] > 16 ? 's' : m[2] < 4 && m[1] < 4 ? 't' : m[2] > 10.4 ? 'abrigo' : 'nave'; }, raios: { nave: 7, abrigo: 3, s: -1 }, pe: 2, esquadria: 0x5e4630, estilo: 0, mold: 1, semVene: 1, nobre: 1, tabuas: 0.05, semDegrau: function (q) { return q === 2; }, paleta: MZ, salaPadrao: 'igreja', queda: 3.6, igreja: 0, guarnicao: 0x5a4430, semForroEm: { '0,0': 1, '1,0': 1, '0,1': 1, '1,1': 1 },
    cima: ['####B#B#B###', '#B#B#B#B##B#', '#######', '#######'],
    longe: [[2, 0, 2, 4.5, 12.6, 4.5, null, 'torre'], [2, 12.6, 2, 4.9, 3.3, 4.9, 0x8a5238, 'telha', 'ponta'], [-0.27, 7.3, 2, 0.1, 1.8, 1.8, null, 'relogio'], [0, 6, 7, 0.4, 3.9, 6.4, null, 'cor']],
    plantas: [[
      '+#+#+#+J+#+J+#+J+#+J+P+#+',
      '#   #           #       #', '+ + + + + + + + + + + + +', '#   #           #       #',
      '+#+P+G+#+G+#+G+#+#+P+#+#+',
      '#                       #', '+ + + + + + + + + + + + +', 'G                       #', '+ + + + + + + + + + + + +', '#                       #',
      '+G+#+G+#+G+#+G+#+G+ + + +',
      '#                       #', '+ + + + + + + + + + + + +', '#                       #',
      '+#+J+#+J+#+J+#+J+#+J+P+#+']],
    salas: [[[0, 0, 'deposito'], [2, 0, 'igreja'], [8, 0, 'escritorio'], [2, 3, 'igreja']]],
    // a cidade se abrigou aqui: bancos juntados viraram camas, e os nomes de quem saiu para buscar água estão no mural
    moveis: [['retabulo', 23.62, 7, 3, 0, { g: 0 }], ['altar', 21.2, 7, 3, 0, { g: 0 }]].concat(movs('banco-nave', [[4.4, 5.6, 1], [6.0, 5.6, 1], [7.6, 5.6, 1], [9.2, 5.6, 1, { g: 0.15 }], [12.4, 5.55, 1], [14.2, 5.6, 1], [4.4, 8.4, 1], [6.0, 8.4, 1], [7.6, 8.5, 1, { g: -0.25 }], [12.4, 8.4, 1], [14.2, 8.4, 1]]),
      [['pia-batismal', 5.2, 2.0, 0], ['confessionario', 12.6, 0.6, 0], ['confessionario', 6.0, 13.4, 2], ['mural', 4.11, 1.4, 1, 0, { v: 1, y: 1.2 }], ['mural', 9.0, 13.89, 2, 0, { v: 2, y: 1.2 }],
        ['colchonete', 9.6, 1.2, 0], ['colchonete', 10.8, 1.2, 0, 0, { g: 0.1 }], ['colchonete', 8.6, 12.6, 0], ['colchonete', 9.8, 12.6, 0], ['colchonete', 13.0, 12.5, 0, 0, { g: 0.15 }], ['brinquedo', 11.4, 12.6, 0], ['galao', 15.6, 13.2, 0], ['galao', 16.4, 13.3, 1, 0, { v: 1 }], ['bacias', 17.6, 12.6, 0], ['mesa-simples', 18.4, 11.6, 0], ['mesa-posta', 18.4, 11.6, 0, 0, { y: 0.775 }], ['caixa-cmc', 16.2, 11.6, 0], ['mala', 7.4, 11.4, 0, 0, { v: 1 }], ['papeis', 18.6, 7.4, 0],
        ['guarda-roupa', 16.45, 1.2, 1], ['gaveteiro', 19.0, 0.4, 0], ['escrivaninha', 23.4, 2.0, 3], ['guarda-roupa', 21.6, 3.55, 2], ['cadeira-simples', 22.3, 2.0, 1], ['quadro', 19.4, 0.11, 0, 0, { v: 2, y: 1.7 }], ['caixote', 2.0, 2.0, 0]]),
    cobrir: function (X, T) {
      aguaTelha(X, 4.1, 24.3, -0.55, 5.72, 7, 9.6, 'a'); aguaTelha(X, 0, 4.1, 4.1, 8.1, 7, 9.6, 'b'); aguaTelha(X, 0, 24.3, 14.55, 5.72, 7, 9.6, 'c');
      X.peca('umzempena', 0, 6, 0, 0, function (o) { folha(o, [24.1, 0, -0.1, 24.1, 0, 14.1, 24.1, 3.55, 7], MZ.base, 1, 0, 0); K.perfil(o, [6.8, 3.74, 7.2, 3.74, 7.08, 3.9, 6.92, 3.9], 0, 24.2, 'x', MZ.telhado, 0x5f4c36, [false]);
        // o frontão: volutas, óculo e a cruz
        K.perfil(o, [4.0, 0, 14.1, 0, 14.1, 0.5, 12.9, 0.75, 11.7, 1.5, 10.9, 2.5, 9.7, 3.0, 8.9, 3.9, 7.0, 4.45, 5.1, 3.9, 4.3, 3.0, 4.0, 2.9], -0.12, 0.22, 'x', MZ.base); K.perfil(o, [8.9, 3.9, 9.05, 4.05, 7.0, 4.65, 4.95, 4.05, 5.1, 3.9, 7.0, 4.45], -0.24, 0.26, 'x', MZ.claro);
        cl(o, -0.3, -0.12, 4.0, -ESP, 0.14, 14.2, MZ.claro, 2 + 4 + 8); cil(o, -0.2, 2.1, 7, 0.72, 0.72, 0.08, 12, MZ.claro, 'x', 1); cil(o, -0.21, 2.1, 7, 0.55, 0.55, 0.01, 12, 0x3a4c58, 'x', 1); for (var i = 0; i < 2; i++) barra(o, -0.225, 2.1 - (i ? 0 : 0.55), 7 - (i ? 0.55 : 0), -0.225, 2.1 + (i ? 0 : 0.55), 7 + (i ? 0.55 : 0), 0.05, 0.02, MZ.claro);
        for (i = 0; i < 3; i++) { var zj = [5.1, 8.9, 11.8][i], yj = i > 1 ? -1.7 : -1.75; cl(o, -0.2, yj - 0.12, zj - 0.62, -ESP, yj, zj + 0.62, MZ.claro, 2 + 4 + 8); cl(o, -0.16, yj, zj - 0.5, -ESP, yj + 1.55, zj + 0.5, MZ.claro, 2 + 4 + 16 + 32); folha(o, [-0.165, yj + 0.06, zj - 0.4, -0.165, yj + 0.06, zj + 0.4, -0.165, yj + 1.1, zj + 0.4, -0.165, yj + 1.45, zj, -0.165, yj + 1.1, zj - 0.4], 0x35454f, -1, 0, 0); }
        cl(o, -0.05, 4.6, 6.94, 0.07, 6.0, 7.06, PRETO, FUNDO); cl(o, -0.05, 5.4, 6.6, 0.07, 5.52, 7.4, PRETO, 63);
      });
      // (o telhado para na parede da torre: a escada passa por dentro dela)
      X.caixa(14, 3.35, 10.2, 3.65, 5.88, 3.84, 'telhado', 3.75); X.caixa(2, 5.5, 2, 1.5, 7.9, 1.82, 'telhado', 1.6); X.caixa(12, 10.65, 12.2, 3.65, 5.88, 3.84, 'telhado', 3.75, true); torre(X);
    },
    fachada: function (X, T) {
      X.peca('umzfrente', 0, 0, 0, 0, function (o) { var i; // pilastras, nichos e o portal de pedra com as folhas abertas
        [4.25, 9.9, 13.75].forEach(function (z) { cl(o, -0.28, 0, z - 0.25, -ESP, 6, z + 0.25, MZ.claro, 2 + 16 + 32); cl(o, -0.36, 0, z - 0.33, -ESP, 0.6, z + 0.33, MZ.escuro, 2 + 4 + 16 + 32); }); cl(o, -0.36, 0, 5.72, -ESP, 3.3, 6.0, MZ.escuro, 2 + 16 + 32); cl(o, -0.36, 0, 8.0, -ESP, 3.3, 8.28, MZ.escuro, 2 + 16 + 32); cl(o, -0.42, 3.2, 5.6, -ESP, 3.5, 8.4, MZ.claro, 2 + 4 + 8 + 16 + 32); K.perfil(o, [5.6, 3.5, 8.4, 3.5, 7.0, 4.3], -0.36, -ESP, 'x', MZ.escuro);
        for (i = 0; i < 2; i++) { var z = i ? 8.0 : 6.0, d = i ? 1 : -1; cl(o, 0.12, 0.02, i ? 8.0 : 5.0, 0.2, 2.98, i ? 9.0 : 6.0, 0x5a4430, 1 + 16 + 32); moldura(o, [0.205, 0.15, z + d * 0.9, 0.205, 0.15, z + d * 0.1, 0.205, 2.8, z + d * 0.1, 0.205, 2.8, z + d * 0.9], [0.09, 0.05], 0x6b5236, 0x4a3826, -0.02, 1, 0, 0); }
        cl(o, -ESP - 0.03, 1.4, 11.2, -ESP, 3.6, 12.4, MZ.escuro, 2); cl(o, -ESP - 0.2, 1.2, 11.0, -ESP, 1.4, 12.6, MZ.claro, 2 + 4 + 8 + 16 + 32); K.torno(o, 'y', 7, [[1.4, -ESP - 0.12, 11.8, 0.3, 0.2, 0xb0a894, 2], [2.4, -ESP - 0.12, 11.8, 0.2, 0.16, 0xb0a894, 2], [2.75, -ESP - 0.12, 11.8, 0.1, 0.1, 0xb0a894, 2], [3.0, -ESP - 0.12, 11.8, 0.13, 0.13, 0xb0a894, 2], [3.15, -ESP - 0.12, 11.8, 0.04, 0.04, 0xb0a894, 2]]);
        for (i = 0; i < 6; i++) { cl(o, 3.8 + i * 4, 0, 14.1, 4.25 + i * 4 - 0.05, 5.6, 14.45, MZ.claro, 1 + 2 + 16); if (i) cl(o, 3.8 + i * 4, 0, -0.45, 4.2 + i * 4, 5.6, -0.1, MZ.claro, 1 + 2 + 32); }
      });
      for (var i = 0; i < 5; i++) X.caixa(8 + i * 4, 14.25, 0.2, 0.2, -1, 6.6, 'parede');
      for (i = 0; i < 3; i++) { var d = 0.5 * (3 - i), y = 0.0 - 0.15 * (2 - i); X.box(0, -d / 2 - 0.1, -1.4, 7, d, 1.4 + y, 7.5 - i * 0.9, 0x9a978b); X.caixa(-d / 2 - 0.1, 7, d / 2, 3.75 - i * 0.45, -1.4, 1.4 + y, 'piso'); }
      X.solto('papeis', -2.6, 6.4, 0, 0); X.solto('cadeira', -2.4, 9.6, 1, 1, 0.3);
    },
    passos: function (X) { X.mais(function () { Cenario.bloco(X.obra, X.mx(2, 2), X.mz(2, 2), -2, 'andar'); subirTorre(X); }); },
    extraDentro: function (X) { X.por(1, geo('umzarcos', null, function (o) { // as colunas aparentes e o arco-cruzeiro
      var i, k; for (k = 0; k < 2; k++) for (i = 0; i < 6; i++) { var x = (k ? 2 : 6) + i * 4 - (k ? 0 : 0), z = k ? 10 : 4; if (x > 20) continue; for (var s = 0; s < 2; s++) { var xx = x + s * 2; if (xx > 20 || (k && xx > 18.1)) continue; cl(o, xx - 0.16, 0, z - 0.17, xx + 0.16, 5.86, z + 0.17, 0xcbc4b0, 1 + 2 + 16 + 32); cl(o, xx - 0.24, 2.9, z - 0.23, xx + 0.24, 3.08, z + 0.23, 0xa39a80, 1 + 2 + 16 + 32); } }
      cl(o, 18.3, 5.0, 4.1, 18.6, 5.86, 9.9, 0xcbc4b0, 1 + 2 + 8); cl(o, 19.6, 0, 4.1, 24, 0.16, 9.9, 0x8a6b55, 2 + 4);
    }), 0, 0, 0, 0, { luz: X.L, longe: null, agua: null }); X.caixa(21.8, 7, 2.2, 2.9, 0, 0.16, 'piso'); },
  }, { saque: 'saque-casa' });

  // quartel dos bombeiros
  arq('quartel', {
    nx: 8, nz: 6, alas: [[10], []], pe: 1.5, estilo: 2, mold: 3, semVene: 1, barra: [0.95, 0x8e4a40], salaPadrao: 'deposito', letreiroEm: [5, 4.0, 6, 0.7], guarnicao: 0x6d7473,
    cima: ['', '#B##BB##', '#B##B#', '#B##B#'], longe: [[2, 4.5, 10, 3.2, 5.4, 3.2, 0x8e4a40, 'cor']],
    plantas: [['+G+G+#+G+G+J+P+J+', '#         #     #', '+ + + + + + + + +', '#         P     #', '+ + + + + +#+#+V+', '#         #     J', '+ + + + + + + + +', '#         V     #', '+ + + + + +P+#+#+', '#         #     J', '+ + + + + + + + +', '#         #     #', '+J+J+#+J+P+J+#+J+']],
    salas: [[[0, 0, 'deposito'], [5, 0, 'escritorio'], [5, 2, 'banheiro'], [5, 4, 'quarto']]],
    // os caminhões saíram cheios e não voltaram: sobraram as mangueiras, a escala na parede e um rádio ligado à bateria
    moveis: [['capotes', 9.85, 4.8, 3, 0, { g: 0 }], ['capotes', 9.85, 2.0, 3, 0, { g: 0 }], ['bancada-oficina', 4.6, 11.55, 2], ['bobina-dentro', 0.6, 9.4, 1], ['bobina-dentro', 0.6, 10.4, 1, 0, { v: 1 }], ['tambor', 0.6, 7.4, 0], ['armario-aco', 0.4, 4.4, 1], ['armario-aco', 0.4, 5.8, 1, 0, { v: 1, vazio: 1 }], ['mangueira-bombeiro', 6.0, 7.0, 0], ['caixote', 1.0, 11.2, 0], ['palete-dentro', 2.4, 11.2, 0, 0, { v: 1 }], ['galao', 3.6, 6.6, 0, 0, { v: 1 }], ['cone', 3.0, 3.4, 0], ['cone', 7.6, 3.8, 0, 0, { v: 1 }],
      ['escrivaninha', 15.5, 2.6, 3], ['radio-mesa', 15.5, 2.6, 3, 0, { y: 0.76, g: 0 }], ['mural', 15.89, 2.6, 3, 0, { v: 2, y: 1.3 }], ['arquivo', 15.6, 0.5, 3], ['cadeira-simples', 14.6, 2.6, 1], ['balcao', 11.4, 1.0, 1],
      ['armario-aco', 13.6, 4.4, 0], ['armario-aco', 12.4, 7.7, 2], ['armario-aco', 13.7, 7.7, 2, 0, VAZIO], ['lavatorio', 15.7, 7.2, 3], ['banheiro', 15.6, 6.4, 3], ['banco-vestiario', 13.2, 6.1, 0],
      ['beliche', 13.0, 10.9, 2], ['beliche', 15.4, 10.6, 2, 0, { v: 1 }], ['beliche', 10.7, 10.9, 2], ['armario-aco', 14.0, 8.4, 0], ['mala', 12.0, 9.4, 0, 0, { v: 1 }], ['papeis', 13.6, 9.6, 0]],
    cobrir: function (X, T) {
      lajeAlta(X, T, [1.0, 0.45, 0.45, 0.45]); caixaDagua(X, 13, 4.56, 9);
      X.peca('utorretreino', 0.4, 4.5, 8.4, 0, function (o) { // torre de treino: quadro de concreto, três lajes, janelas abertas e a corda
        var i, k, V = 0x8e4a40, C = 0xa9a596; for (i = 0; i < 4; i++) { var x = i & 1 ? 2.9 : 0, z = i & 2 ? 2.9 : 0; cl(o, x, 0, z, x + 0.3, 5.2, z + 0.3, C, 1 + 2 + 16 + 32); }
        for (k = 1; k < 4; k++) cl(o, 0, k * 1.75 - 0.16, 0, 3.2, k * 1.75, 3.2, C, 63); for (k = 0; k < 2; k++) { folha(o, [0.3, k * 1.75 + 0.02, 0.1, 2.9, k * 1.75 + 0.02, 0.1, 2.9, k * 1.75 + 0.7, 0.1, 0.3, k * 1.75 + 0.7, 0.1], V, 0, 0, -1); K.folhaDupla(o, [0.1, k * 1.75, 0.3, 0.1, k * 1.75, 2.9, 0.1, k * 1.75 + 1.59, 2.9, 0.1, k * 1.75 + 1.59, 0.3], V, -1, 0, 0); }
        grade(o, 0.1, 0.1, 3.1, 0.1, 6.1, 0x2f3433, 0.75); barra(o, 0.1, 6.1, 0.1, 0.1, 6.1, 3.1, 0.05, 0.05, 0x2f3433); galho(o, [[1.6, 5.1, -0.02, 0.018], [1.6, 2.4, -0.05, 0.018], [1.75, 0.2, -0.1, 0.018]], 3, 0x9a8a5e);
        barra(o, 2.9, 5.25, 2.9, 2.9, 7.2, 2.9, 0.07, 0.07, 0x6d7473); K.torno(o, 'x', 7, [[2.4, 7.2, 2.9, 0.3, 0.3, 0x7a4038, 2], [2.75, 7.2, 2.9, 0.12, 0.12, 0x7a4038, 2], [3.05, 7.2, 2.9, 0.12, 0.12, 0x7a4038, 2], [3.4, 7.2, 2.9, 0.3, 0.3, 0x7a4038, 2]]); // a sirene
      });
    },
    fachada: function (X, T) {
      friso(X, 0, 16, 3.2, 0.14, 0.14, T.claro); friso(X, 0, 16, 4.36, 0.14, 0.1, 0x8e4a40); X.box(0, 13, 2.7, -0.7, 5.6, 0.16, 1.2, 0xa9a596);
      for (var i = 0; i < 4; i++) X.box(0, [0.1, 4.0, 6.0, 9.9][i], 0, -0.16, 0.3, 3.2, 0.16, 0x8e4a40); for (i = 0; i < 2; i++) { X.box(0, 2.15 + i * 5.85, 2.62, 0.35, 3.6, 0.36, 0.4, 0x6d7473); X.box(0, 2 + i * 6, 0.005, -1.8, 0.16, 0.015, 3.2, 0xb59a45); }
      arCondicionado(X, 13.4, 2.3, 1); cano(X, 10.2, 4.5, true); X.solto('cone', 1.0, -2.4, 0, 0, 0); X.solto('barreira', 5.0, -3.0, 0, 0, 0.1); X.solto('mangueira-bombeiro', 6.6, -1.8, 0, 0, 0.6);
    },
  }, { saque: 'saque-ferramenta' });

  // ── os galpões do Distrito ─────────────────────────────────────────────────────────────────
  var CHAPAS = { base: 0x7d8988, escuro: 0x55605f, claro: 0x8b9694, detalhe: 0x3b444a, telhado: 0x7a7f7a };
  arq('galpao-metal', {
    nx: 10, nz: 8, alas: function (m) { return m[1] < 15.9 ? 'nave' : m[4] ? 'mez' : 'esc'; }, raios: { mez: -1, esc: -1.5 }, pe: 2, chapa: 1, estilo: 2, mold: 3, semVene: 1, semForro: 1, divisoria: 3, salaPadrao: 'galpao', letreiroEm: [6, 4.1, 7, 0.9], queda: 1.9, portao: 0x4f6a78, escadaDe: 'concreto', escadas: [{ i: 8, j: 4, d: 2, de: 0 }],
    cima: ['#######BB#', '#B#BB#B#B#', '#B#BB#B#', '#B#BB#B#'], longe: [[10, 7.7, 8, 19, 0.9, 2.6, null, 'zinco']],
    plantas: [['+#+#+G+G+#+#+#+#+P+J+', '#               #   #', '+ + + + + + + + + + +', '#               P   #', '+ + + + + + + + + + +', '#               #   #', '+ + + + + + + + +#+#+'].concat(vao(10, 5), ['+#+G+G+#+#+J+#+J+#+P+'])],
    salas: [[[0, 0, 'galpao'], [8, 0, 'escritorio']]],
    moveis: null,
    cobrir: function (X, T) { telhaMetal(X, 20, 16, 6, 1.9, 0.5, 0.35, true); empenaMetal(X, T, 16, 6, 1.9); for (var i = 0; i < 2; i++) X.peca('uexaustorg', 4 + i * 11, 6.9, 4, 0, function (o) { cil(o, 0, 0, 0, 0.28, 0.28, 0.6, 7, 0x6d7473, 'y', 0); cil(o, 0, 0.6, 0, 0.42, 0.3, 0.4, 8, 0x8b9190, 'y', 3); }); },
    fachada: function (X, T) {
      X.box(0, 6, 3.02, -0.18, 4.6, 0.2, 0.2, T.escuro); X.peca('ucorredica', 0, 0, 0, 0, function (o) { lata(o, 8.05, 10.05, 0.05, 3, -0.18, T.portao); cl(o, 8.05, 0.05, -0.2, 8.13, 3, -0.15, T.escuro, 1 + 2 + 32); cl(o, 9.97, 0.05, -0.2, 10.05, 3, -0.15, T.escuro, 1 + 2 + 32); cl(o, 8.05, 1.4, -0.21, 10.05, 1.5, -0.17, T.escuro, 4 + 8 + 32); }); X.caixa(9.05, -0.18, 1, 0.08, 0, 3, 'metal');
      X.box(0, 18, 2.55, -0.6, 3.6, 0.1, 1.0, 0x7d8583); arCondicionado(X, 19.2, 3.4);
      for (var i = 0; i < 2; i++) { X.box(0, i ? 8.2 : 3.8, 0, -0.5, 0.22, 1.1, 0.22, 0xb59a45); X.caixa(i ? 8.2 : 3.8, -0.5, 0.12, 0.12, -1, 2.1, 'metal'); } cano(X, 0.4, 6);
    },
    extraDentro: function (X) {
      longarinas(X, 6, 1); var i, F0 = 0x5f6b6a; for (i = 0; i < 4; i++) tesoura(X, 2.5 + i * 5, 16, 6, 1.9, F0); for (i = 0; i < 4; i++) { X.por(1, bloco(0.2, 6, 0.26, F0), 2.5 + i * 5, 0, 0.24, 0, { luz: X.L, longe: null, agua: null }); X.por(1, bloco(0.2, 6, 0.26, F0), 2.5 + i * 5, 0, 15.76, 0, { luz: X.L, longe: null, agua: null }); }
      // mezanino por cima do escritório
      X.por(1, geo('umezanino', null, function (o) { cl(o, 15.9, 2.88, 0.1, 19.9, 3.0, 6.1, 0x7a6a50, 4); cl(o, 15.88, 2.86, 0.1, 15.9, 3.02, 6.1, 0x5f6b6a, 2); cl(o, 15.9, 2.86, 6.08, 19.9, 3.02, 6.12, 0x5f6b6a, 16); grade(o, 15.96, 0.15, 15.96, 6.05, 4.0, 0x3b4442, 99); grade(o, 18.05, 6.05, 19.9, 6.05, 4.0, 0x3b4442, 99); for (var i = 0; i < 9; i++) barra(o, 15.96, 3.0, 0.4 + i * 0.7, 15.96, 4.0, 0.4 + i * 0.7, 0.03, 0.03, 0x3b4442); barra(o, 15.96, 3.5, 0.15, 15.96, 3.5, 6.05, 0.03, 0.03, 0x3b4442); }), 0, 0, 0, 0, { luz: X.L, longe: null, agua: null });
      X.caixa(17.95, 3.05, 2.0, 3.05, 2.86, 0.14, 'piso'); X.caixa(15.96, 3.05, 0.04, 3.0, 3, 1.02, 'metal'); X.caixa(19.0, 6.05, 0.95, 0.04, 3, 1.02, 'metal');
    },
  }, { saque: 'saque-industrial' });

  arq('galpao-usina', {
    nx: 10, nz: 8, pe: 2.5, chapa: 1, estilo: 2, mold: 3, semVene: 1, aberto: 1, semForro: 1, salaPadrao: 'galpao', letreiroEm: [10, 5.1, 8, 1.0], queda: 2.2, portao: 0x7a5340, portao2: 0x6b4a3a, paleta: { base: 0x86786a, escuro: 0x5d5148, claro: 0x958775, detalhe: 0x3b3a36, telhado: 0x7a7f7a },
    cima: ['#B#BB#BB#B', '#B#BB#BB#B', '--------', '--------'], longe: [[10, 9.55, 8, 20, 1.0, 2.6, null, 'zinco']],
    plantas: [['+#+G+G+#+#+#+#+H+H+#+', '                     ', '+ + + + + + + + + + +', '                     ', '+ + + + + + + + + + +', '                     ', '+ + + + + + + + + + +', '                     ', '+ + + + + + + + + + +', '                     ', '+ + + + + + + + + + +', '                     ', '+ + + + + + + + + + +', '                     ', '+ + + + + + + + + + +', '                     ', '+#+#+G+G+#+J+#+J+P+#+']],
    salas: [[[0, 0, 'galpao']]], moveis: null,
    cobrir: function (X, T) { telhaMetal(X, 20, 16, 7.5, 2.2, 0.5, 0, true); },
    fachada: function (X, T) { X.box(0, 4, 3.02, -0.18, 4.6, 0.2, 0.2, T.escuro); friso(X, 0, 20, 7.3, 0.16, 0.12, T.escuro); for (var i = 0; i < 3; i++) X.box(0, i * 10, 0, -0.16, 0.4, 7.4, 0.2, T.escuro); cano(X, 9, 7.5, true); },
    extraDentro: function (X) {
      longarinas(X, 7.5, 0); var i, C = 0x6b5a4c, op = { luz: X.L, longe: null, agua: null }; for (i = 0; i < 2; i++) { tesoura(X, 5 + i * 10, 16, 7.5, 2.2, C); for (var k = 0; k < 2; k++) { var z = k ? 15.6 : 0.4; X.por(1, bloco(0.32, 7.5, 0.4, C), 5 + i * 10, 0, z, 0, op); X.caixa(5 + i * 10, z, 0.16, 0.2, 0, 7.5, 'metal'); } }
      X.por(1, geo('uponterolante', null, function (o) { var V = 0xa8893c; for (var k = 0; k < 2; k++) cl(o, 0, 5.8, k ? 15.2 : 0.5, 20, 6.1, k ? 15.5 : 0.8, C, 63); for (k = 0; k < 2; k++) cl(o, 12.2 + k * 1.0, 6.1, 0.5, 12.5 + k * 1.0, 6.6, 15.5, V, 63); cl(o, 12.1, 6.6, 6.2, 13.6, 7.0, 7.6, PRETO, FUNDO); galho(o, [[12.85, 6.1, 6.9, 0.03], [12.85, 3.4, 6.9, 0.03]], 4, PRETO); K.torno(o, 'y', 6, [[3.4, 12.85, 6.9, 0.16, 0.16, V, 2], [3.1, 12.85, 6.9, 0.14, 0.14, V, 2], [2.9, 12.85, 6.9, 0.05, 0.05, PRETO, 2]]); }), 0, 0, 0, 0, op);
    },
  }, { saque: 'saque-industrial' });

  // A usina por dentro (capítulo 4): os três galpões em fila são um salão de 60 × 16 m às escuras, com as pontas e os
  // portões fechados e as janelas tapadas de pó. Entra-se pelo portão do oeste ou pelas portas dos fundos do oeste e do
  // meio; no meio, o tanque vai de parede a parede e só a passarela atravessa. `cena` é de 81-cenas-distrito.js.
  // u corre de leste (0) para oeste (60); v, da frente (0) para os fundos (16).
  var USINA = { U: 60, V: 16, alto: 7.5, breu: 0.85, amb: [0.2, 0.225, 0.205], F: [
    [50, 1.6, -0.6, 19, 4.6, 4.4, 4.0, 0, 0, 1],                                   // o portão aberto
    [29.6, 9.4, 8.2, 16, 5.2, 6.2, 5.2, 0, -1, 0], [53.5, 9.2, 8.2, 13, 1.6, 1.9, 1.7, 0, -1, 0], [13.4, 9.2, 7.8, 13, 1.3, 1.5, 1.4, 0, -1, 0], // telha que caiu
    [7.0, 0.95, 11.6, 20, 4.6, 1.95, 0.6, 0.9, 0.25, -0.35], [6.6, 1.3, 11.6, 8, 1.5, 0.6, 0.16], [1.15, 2.5, 4.6, 6.5, 2.6, 2.1, 1.3, 0, -1, 0], // a boca da caldeira e a lâmpada da bancada
  ] };
  [['usina-oeste', 40, ' ', '#', ['+#+#+#+#+G+G+#+H+H+#+', '+#+#+H+H+#+#+#+J+P+#+'], 10], ['usina-meio', 20, ' ', ' ', ['+H+H+#+#+#+#+#+#+H+H+', '+H+H+#+#+#+#+#+#+P+#+'], 0], ['usina-leste', 0, '#', ' ', ['+#+H+H+#+#+J+#+H+H+#+', '+#+#+H+H+#+J+#+J+P+#+'], 0]].forEach(function (q) {
    var G = MEUS['galpao-usina'], lados = [q[2], q[3]], pl = [q[4][0]], i, livre = '+ + + + + + + + + + +'; for (i = 0; i < 8; i++) { if (i) pl.push(livre); pl.push(lados[0] + '                   ' + lados[1]); } pl.push(q[4][1]);
    var A = Object.assign({}, G, { familia: 'galpao-usina', hall: Object.assign({ u0: q[1] }, USINA), salaPadrao: 'usina', tabuas: 1, plantas: [pl], portaoDentro: 0x5a463a, cima: [G.cima[0], G.cima[1], lados[0] === '#' ? '########' : '--------', lados[1] === '#' ? '########' : '--------'],
      cobrir: function (X, T) { G.cobrir(X, T); if (lados[0] === '#') empenaMetal(X, T, 16, 7.5, 2.2, 0); if (lados[1] === '#') empenaMetal(X, T, 16, 7.5, 2.2, 1); },
      fachada: function (X, T) { X.box(0, q[5] || 4, 3.02, -0.18, 4.6, 0.2, 0.2, T.escuro); friso(X, 0, 20, 7.3, 0.16, 0.12, T.escuro); for (var i = 0; i < 3; i++) X.box(0, i * 10, 0, -0.16, 0.4, 7.4, 0.2, T.escuro); cano(X, 9, 7.5, true); if (A.cena) A.cena(X, T); },
    }); arq(q[0], A, { saque: 'saque-industrial' }); A.moveis = null;
  });

  // ══ os usos ══════════════════════════════════════════════════════════════════════════════════
  // plantas['*']: salão de 6 × 8 m com a porta na rua e o depósito atrás (z de 8 a 12), a planta das lojas
  // coladas e dos sobrados. A lista por arquétipo manda quando existe.
  var TENHO = Object.create(null);
  function uso(nome, U) { U.nome = U.nome || nome; if (U.dentro) { U.dentro.k = nome; U.dentro.salas = U.dentro.salas || ['loja']; } U.fora = U.fora || []; TENHO[nome] = U; Construcoes.uso(nome, U); }
  uso('padaria-cid', { cor: 10, barrado: 0x7a5a3e, tabua: 0x6a5238, toldo: [4, 6.4, 0x6f7c62, 0xb9b3a0], saque: 'saque-cozinha', fora: [['lixeira', 5.3, -0.6, 0, 0]], dentro: { parede: 0xbfb394, barra: [1.3, 0xb7bcb0], piso: ['ladrilho', 0xa98a62, 0x8a5c44] },
    // a última fornada ficou no forno; a farinha cobre o chão do depósito
    plantas: { '*': [['vitrine-balcao', 2.75, 4.6, 2], ['vitrine-balcao', 4.8, 4.6, 2], ['registradora', 5.4, 4.6, 2, 0, { y: 1.18, g: 0 }], ['prateleira', 1.2, 7.72, 2, 0, { v: 0 }], ['prateleira', 0.3, 6.6, 1, 0, { v: 1, vazio: 1 }], ['mesa-bar-dentro', 1.1, 1.9, 0], ['banqueta', 0.55, 2.5, 0], ['banqueta', 1.8, 2.3, 0, 0, { v: 1 }], ['expositor', 5.6, 2.4, 3], ['papeis', 3.2, 2.6, 0],
      ['forno-padaria', 0.95, 11.3, 2], ['mesa-simples', 3.0, 10.2, 0], ['palete-dentro', 5.6, 11.2, 0], ['guarda-roupa', 0.42, 9.2, 1], ['bacias', 4.6, 8.8, 0]] } });
  uso('bar', { cor: 15, barrado: 0x5f7a68, tabua: 0x7a4038, toldo: [4, 6.4, 0x8e4a40, 0xb9b3a0], saque: 'saque-cozinha', fora: [['cadeira-simples', 5.0, -0.8, 1, 1]], dentro: { parede: 0x9fae9a, barra: [1.3, 0x5f7a70], piso: ['ladrilho', 0x8a5a45, 0xa99c80] },
    // o último freguês deixou o jogo pela metade; as garrafas foram a primeira coisa a sumir
    plantas: { '*': [['balcao', 1.8, 4.1, 1], ['balcao', 1.8, 6.12, 1], ['banqueta', 2.55, 4.2, 0], ['banqueta', 2.55, 5.1, 0], ['banqueta', 2.7, 5.9, 0, 0, { v: 1 }], ['prateleira', 0.3, 6.6, 1, 0, { v: 1, vazio: 1 }], ['prateleira', 0.3, 4.8, 1, 0, { v: 0 }], ['sinuca', 4.35, 4.9, 1], ['mesa-bar-dentro', 1.2, 1.7, 0], ['cadeira-simples', 0.6, 2.4, 1], ['cadeira-simples', 1.9, 1.3, 3], ['mesa-bar-dentro', 2.9, 2.6, 0, 0, { v: 1 }], ['freezer', 5.55, 2.6, 3], ['televisao', 0.3, 3.4, 1, 0, { v: 1, y: 1.5 }], ['ventilador', 3, 4, 0, 0, { y: 2.86, g: 0 }],
      ['engradados', 0.8, 11.3, 0], ['engradados', 2.0, 11.4, 1, 0, { v: 1, vazio: 1 }], ['freezer', 4.6, 11.4, 2], ['pia-cozinha', 0.45, 9.4, 1]] } });
  uso('farmacia-cid', { cor: 14, barrado: 0x5f7a68, tabua: 0x4f6b50, cruz: 1, saque: 'saque-farmacia', fora: [['caixa-cmc', 5.2, -0.6, 0, 1], ['papeis', 4.8, -1.3, 0, 0]], dentro: { parede: 0xb9bcb0, barra: [1.0, 0x8fa79c], piso: ['ceramica', 0xa7aaa0, 0x9a9e95] },
    // fila organizada até o fim: a fita no chão, o vidro do guichê e a lista de quem levou o último remédio
    plantas: { '*': [['guiche', 1.6, 5.4, 2], ['guiche', 3.65, 5.4, 2, 0, { v: 1, vazio: 1 }], ['prateleira', 1.2, 7.72, 2, 0, { v: 4 }], ['prateleira', 0.3, 6.6, 1, 0, { v: 5, vazio: 1 }], ['armario-remedios', 4.5, 7.7, 2], ['prateleira', 0.3, 2.6, 1, 0, { v: 5, vazio: 1 }], ['prateleira', 5.72, 2.4, 3, 0, { v: 4 }], ['cadeiras-espera', 3.0, 2.6, 0], ['papeis', 2.6, 4.2, 0], ['mural', 0.11, 4.3, 1, 0, { v: 2, y: 1.2 }],
      ['armario-aco', 1.0, 11.65, 2], ['palete-dentro', 4.2, 11.2, 0, 0, { v: 1 }], ['caixa-cmc', 5.4, 10.6, 0], ['colchonete', 1.2, 9.4, 0]] } });
  uso('mercearia', { cor: 9, barrado: 0x7a4a38, tabua: 0x6b4a36, toldo: [4, 6.4, 0x7a6a4a, 0xb9b3a0], saque: 'saque-mercado', fora: [['caixote', 5.2, -0.65, 0, 2]], dentro: { parede: 0xb5a47e, barra: null, piso: ['ladrilho', 0x9a8a68, 0x7c5a44] },
    // racionamento: a placa "2 por família" e a balança ainda no balcão
    plantas: { '*': [['balcao', 4.6, 2.2, 1], ['registradora', 4.6, 2.0, 3, 0, { y: 0.95, g: 0 }], ['prateleira', 0.3, 2.0, 1, 0, { v: 0 }], ['prateleira', 0.3, 3.8, 1, 0, { v: 1, vazio: 1 }], ['prateleira', 0.3, 5.6, 1, 0, { v: 0 }], ['gondola', 2.8, 4.0, 1], ['prateleira', 1.2, 7.72, 2, 0, { v: 1, vazio: 1 }], ['freezer', 5.5, 5.0, 3], ['mural', 5.89, 3.6, 3, 0, { v: 1, y: 1.2 }], ['caixote', 4.4, 3.6, 0], ['papeis', 3.4, 2.0, 0],
      ['palete-dentro', 1.2, 11.0, 0], ['engradados', 4.4, 11.4, 2], ['caixote', 3.6, 9.0, 0]] } });
  uso('roupas', { cor: 12, barrado: 0x7a5a68, tabua: 0x6a4a5c, saque: 'saque-casa', fora: [['panos', 2.4, -1.0, 0, 1]], dentro: { parede: 0xb8a49a, barra: null, piso: ['taco', 0x8f7352, 0xa08460] },
    // o vestido da vitrine continua de pé; as roupas viraram cama de quem se escondeu no provador
    plantas: { '*': [['manequim', 4.7, 0.9, 2], ['manequim', 3.6, 0.8, 2, 0, { v: 1 }], ['arara', 1.0, 3.0, 1], ['arara', 3.0, 3.4, 0, 0, { v: 1 }], ['arara', 5.0, 4.0, 1], ['balcao', 2.6, 6.2, 2], ['registradora', 2.6, 6.2, 2, 0, { y: 0.95, g: 0 }], ['prateleira', 0.3, 5.6, 1, 0, { v: 8 }], ['prateleira', 1.2, 7.72, 2, 0, { v: 9, vazio: 1 }], ['espelho', 5.89, 6.2, 3, 0, { y: 0.6 }], ['panos', 3.6, 5.0, 0], ['panos', 1.6, 1.8, 0, 0, { v: 1 }],
      ['guarda-roupa', 1.0, 11.6, 2], ['colchonete', 4.8, 10.6, 0], ['panos', 3.6, 9.6, 0], ['caixote', 5.4, 11.3, 0]] } });
  uso('moveis', { cor: 17, barrado: 0x5f4c36, tabua: 0x5e4a30, saque: 'saque-casa', dentro: { parede: 0xb2a68c, barra: null, piso: ['taco', 0x80603f, 0x8f6e4a] },
    // o mostruário virou abrigo: dormiram nas camas com a etiqueta do preço
    plantas: { '*': [['cama-casal', 1.1, 3.2, 1], ['sofa-velho', 4.9, 3.0, 3], ['televisao', 3.2, 3.0, 1], ['guarda-roupa', 0.4, 5.6, 1], ['gaveteiro', 1.4, 7.66, 2], ['guarda-roupa', 4.45, 7.6, 2], ['mesa-simples', 4.6, 5.6, 0], ['cadeira-simples', 3.4, 5.4, 1], ['cadeira-simples', 5.4, 4.9, 1, 0, { v: 1 }], ['mesa-posta', 4.6, 5.6, 0, 0, { y: 0.775 }], ['galao', 2.4, 4.6, 0, 0, { v: 1 }],
      ['guarda-roupa', 0.9, 11.6, 2], ['armario-tombado', 4.6, 10.6, 0], ['gaveteiro', 5.2, 8.4, 0]] } });
  uso('ferragens', { cor: 11, barrado: 0x55606a, tabua: 0x4b5557, saque: 'saque-ferramenta', fora: [['carrinho', 4.9, -0.75, 1, 0]], dentro: { parede: 0xa7a496, barra: null, piso: ['cimento', 0x8a867b, 0x807c71] },
    // compraram toda a mangueira, todo cadeado e toda tábua: sobrou o que não segura porta
    plantas: { '*': [['balcao', 1.4, 5.8, 2], ['balcao', 3.45, 5.8, 2, 0, { v: 1, vazio: 1 }], ['registradora', 1.4, 5.8, 2, 0, { y: 0.95, g: 0 }], ['prateleira', 0.3, 1.9, 1, 0, { v: 2 }], ['prateleira', 0.3, 3.7, 1, 0, { v: 3, vazio: 1 }], ['prateleira', 5.72, 3.0, 3, 0, { v: 2 }], ['prateleira', 5.72, 4.8, 3, 0, { v: 2 }], ['prateleira', 1.2, 7.72, 2, 0, { v: 3, vazio: 1 }], ['gondola', 3.0, 3.0, 1, 0, { v: 1, vazio: 1 }], ['bobina-dentro', 4.5, 7.3, 0],
      ['bancada-oficina', 1.3, 11.5, 2], ['palete-dentro', 4.4, 11.1, 0], ['barril', 5.55, 11.5, 0, 0, { v: 1 }]] } });
  uso('eletronicos', { cor: 13, barrado: 0x4d5f70, tabua: 0x3f5468, saque: 'saque-eletrica', dentro: { parede: 0xa3abac, barra: null, piso: ['ceramica', 0x9a988e, 0x8d8c83] },
    // uma parede de televisores mudos; o último aviso da CMC passou aqui para uma calçada cheia
    plantas: { '*': [['televisao', 5.55, 1.8, 3], ['televisao', 5.55, 2.8, 3], ['televisao', 5.55, 3.8, 3], ['televisao', 0.4, 2.2, 1], ['prateleira', 0.3, 3.9, 1, 0, { v: 3, vazio: 1 }], ['prateleira', 0.3, 5.7, 1, 0, { v: 2 }], ['balcao', 3.4, 5.6, 2], ['balcao', 5.0, 5.6, 2, 0, { v: 1, vazio: 1 }], ['computador', 3.4, 5.6, 2, 0, { y: 0.95, g: 0 }], ['televisao', 2.6, 3.4, 0, 0, { g: 0.6 }], ['papeis', 3.4, 1.8, 0], ['armario-aco', 1.1, 7.7, 2],
      ['bancada-oficina', 1.4, 11.5, 2], ['radio-mesa', 1.2, 11.5, 2, 0, { y: 0.86, g: 0 }], ['painel-eletrico', 5.6, 8.35, 0], ['caixote', 4.6, 11.2, 0]] } });
  uso('barbearia', { cor: 16, barrado: 0x5f7786, tabua: 0x7a4038, saque: 'saque-casa', dentro: { parede: 0xb7bab0, barra: [1.2, 0x7f98a5], piso: ['ladrilho', 0x4f5452, 0xb1ac9c] },
    // a toalha no encosto e a navalha na pia: saiu no meio de uma barba
    plantas: { '*': [['cadeira-barbeiro', 1.5, 2.4, 3], ['cadeira-barbeiro', 1.5, 4.2, 3], ['cadeira-barbeiro', 1.5, 6.0, 3, 0, { g: 0.7 }], ['espelho', 0.11, 2.4, 1, 0, { y: 1.05 }], ['espelho', 0.11, 4.2, 1, 0, { y: 1.05, v: 1 }], ['espelho', 0.11, 6.0, 1, 0, { y: 1.05 }], ['gaveteiro', 0.32, 3.3, 1], ['gaveteiro', 0.32, 5.1, 1, 0, VAZIO], ['cadeiras-espera', 5.5, 2.8, 3], ['cadeiras-espera', 5.5, 5.0, 3], ['gaveteiro', 4.4, 7.68, 2], ['registradora', 4.4, 7.68, 2, 0, { y: 0.89, g: 0 }], ['televisao', 5.7, 7.6, 3, 0, { v: 1, y: 1.6 }], ['ventilador', 3, 4, 0, 0, { y: 2.86, g: 0 }],
      ['guarda-roupa', 1.0, 11.6, 2], ['lavatorio', 4.6, 11.7, 2], ['prateleira', 0.3, 9.4, 1, 0, { v: 8 }]] } });
  uso('papelaria', { cor: 13, barrado: 0x6a5a48, tabua: 0x4f5f7a, saque: 'saque-escritorio', fora: [['papeis', 3.0, -1.0, 0, 0]], dentro: { parede: 0xb3ab97, barra: null, piso: ['taco', 0x8a6c4a, 0x7a5d3e] },
    // imprimiram aqui os avisos da CMC: "A água é segura", pilhas deles, até o papel acabar
    plantas: { '*': [['prateleira', 0.3, 2.0, 1, 0, { v: 6 }], ['prateleira', 0.3, 3.8, 1, 0, { v: 7, vazio: 1 }], ['prateleira', 0.3, 5.6, 1, 0, { v: 6 }], ['prateleira', 5.72, 3.2, 3, 0, { v: 7, vazio: 1 }], ['prateleira', 5.72, 5.0, 3, 0, { v: 6 }], ['balcao', 3.4, 6.2, 2], ['registradora', 3.0, 6.2, 2, 0, { y: 0.95, g: 0 }], ['gondola', 3.0, 3.4, 1, 0, { v: 1, vazio: 1 }], ['papeis', 2.0, 5.0, 0], ['papeis', 4.2, 4.4, 0, 0, { v: 1 }], ['mural', 2.0, 7.89, 2, 0, { y: 1.2 }],
      ['escrivaninha', 1.3, 11.4, 2], ['computador', 1.3, 11.4, 2, 0, { y: 0.76, g: 0 }], ['arquivo', 4.0, 11.6, 2], ['caixote', 5.4, 10.7, 0], ['papeis', 2.4, 9.8, 0]] } });
  uso('banco', { cor: 16, barrado: 0x55606a, tabua: 0x3f5468, saque: 'saque-escritorio', dentro: { parede: 0xb1b0a2, barra: [1.1, 0x7d8b8c], piso: ['ladrilho', 0x9a968a, 0x8a877c], salas: ['loja'] },
    // corrida ao banco: as senhas no chão, o caixa arrombado, o cofre aberto e cheio de papel que não vale mais nada
    plantas: { '*': [['caixa-eletronico', 0.45, 2.3, 1], ['caixa-eletronico', 0.45, 3.3, 1, 0, { v: 1 }], ['guiche', 1.4, 5.6, 2], ['guiche', 3.45, 5.6, 2, 0, { v: 1, vazio: 1 }], ['cadeiras-espera', 4.0, 2.8, 0], ['cadeiras-espera', 4.0, 4.0, 0], ['escrivaninha', 1.3, 7.3, 2], ['computador', 1.3, 7.3, 2, 0, { y: 0.76, g: 0 }], ['arquivo', 0.35, 6.4, 1], ['papeis', 2.4, 3.6, 0], ['papeis', 3.0, 1.9, 0, 0, { v: 1 }], ['mural', 5.89, 3.4, 3, 0, { y: 1.2 }],
      ['cofre', 1.4, 11.3, 2, 0, { v: 1, vazio: 1 }], ['cofre', 0.6, 9.0, 1], ['arquivo', 4.4, 11.65, 2], ['arquivo', 5.0, 11.65, 2, 0, VAZIO], ['papeis', 2.0, 10.0, 0]] } });
  uso('acougue', { cor: 16, barrado: 0x8e4a40, tabua: 0x7a4038, saque: 'saque-cozinha', dentro: { parede: 0xbabbb2, barra: [1.8, 0xa9b4b1], piso: ['ladrilho', 0x9fa49e, 0x8f9690] },
    // ganchos vazios e tudo lavado: a última coisa que fizeram foi limpar
    plantas: { '*': [['vitrine-balcao', 2.75, 4.2, 2], ['vitrine-balcao', 4.8, 4.2, 2, 0, { v: 1, vazio: 1 }], ['registradora', 5.4, 4.2, 2, 0, { y: 1.18, g: 0 }], ['gancheira', 1.6, 7.6, 0, 0, { y: 0, g: 0 }], ['gancheira', 4.0, 7.6, 0, 0, { y: 0, g: 0 }], ['mesa-simples', 2.0, 6.6, 0], ['freezer', 5.55, 5.7, 3], ['cadeiras-espera', 0.5, 2.4, 1], ['bacias', 3.8, 6.4, 0],
      ['freezer', 1.2, 11.5, 2], ['freezer', 0.5, 9.4, 1, 0, { v: 1, vazio: 1 }], ['expositor', 4.35, 8.45, 0], ['engradados', 4.8, 11.3, 0]] } });
  uso('hotel', { casaToda: 1, cor: 12, barrado: 0x84625a, tabua: 0x5e3f38, saque: 'saque-casa', dentro: { parede: 0xb3a286, barra: [1.0, 0x7a5f4c], piso: ['ladrilho', 0x8a5a45, 0xa99c80] },
    // recepção com as chaves no quadro; em cima, três quartos: um deles trancado por dentro até o fim
    plantas: { 'sobrado-loja': [['balcao', 1.4, 5.6, 2], ['registradora', 1.4, 5.6, 2, 0, { y: 0.95, g: 0 }], ['mural', 1.4, 7.89, 2, 0, { y: 1.2 }], ['guarda-roupa', 0.42, 7.0, 1], ['sofa-velho', 5.35, 5.0, 3], ['sofa-velho', 0.62, 2.4, 1], ['mesa-bar-dentro', 1.9, 2.4, 0], ['televisao', 5.6, 3.0, 3], ['mala', 3.6, 1.6, 0], ['mala', 4.4, 2.0, 1, 0, { v: 1 }], ['papeis', 3.0, 4.2, 0], ['ventilador', 3, 4, 0, 0, { y: 2.86, g: 0 }],
      ['beliche', 0.7, 11.0, 2], ['pia-cozinha', 5.6, 11.65, 2], ['caixote', 7.3, 8.8, 0], ['mesa-simples', 4.4, 9.4, 0],
      ['cama-casal', 1.0, 4.9, 2, 1], ['cama-casal', 1.0, 1.2, 0, 1], ['gaveteiro', 0.35, 3.0, 1, 1], ['guarda-roupa', 3.0, 5.6, 2, 1], ['cama', 4.4, 1.2, 0, 1], ['panos', 3.2, 2.6, 0, 1], ['mala', 2.4, 2.0, 0, 1, { v: 2, vazio: 1 }], ['quadro', 0.11, 3.0, 1, 1, { v: 2, y: 1.7 }], ['cama-casal', 1.0, 10.9, 2, 1], ['guarda-roupa', 0.4, 8.6, 1, 1], ['gaveteiro', 0.4, 9.7, 1, 1], ['colchonete', 2.6, 9.6, 0, 1], ['banheiro', 7.45, 9.2, 3, 1], ['banheira', 4.6, 11.0, 0, 1], ['lavatorio', 7.3, 11.6, 2, 1]] } });
  var ESC_CIMA = [['escrivaninha', 1.6, 1.2, 0, 1], ['arquivo', 0.45, 3.2, 1, 1], ['arquivo', 0.45, 4.0, 1, 1, VAZIO], ['escrivaninha', 18.2, 1.2, 0, 1], ['arquivo', 19.5, 3.4, 3, 1], ['papeis', 16.4, 2.4, 0, 1], ['escrivaninha', 10.0, 2.6, 0, 1], ['cadeira-simples', 10.0, 1.4, 0, 1], ['prateleira', 6.3, 3.6, 1, 1, { v: 6 }], ['guarda-roupa', 13.55, 4.6, 3, 1], ['mural', 13.89, 2.4, 3, 1, { v: 1, y: 1.2 }], ['prateleira', 1.6, 11.7, 2, 1, { v: 6 }], ['mesa-simples', 3.0, 9.6, 0, 1], ['prateleira', 17.6, 11.7, 2, 1, { v: 7, vazio: 1 }], ['caixote', 19.0, 9.0, 0, 1], ['banheiro', 9.0, 11.5, 2, 1], ['lavatorio', 11.6, 11.7, 2, 1], ['cadeiras-espera', 12.4, 6.36, 0, 1]];
  uso('delegacia', { cor: 13, barrado: 0x4d5f70, tabua: 0x3f5468, saque: 'saque-policia', fora: [['barreira', 5.4, -3.0, 0, 0], ['barreira', 14.2, -3.2, 0, 0], ['cone', 8.0, -3.4, 0, 1], ['fita', 11.0, -3.6, 0, 1]],
    // as grades abertas por dentro: soltaram todos quando a água chegou aos fundos
    plantas: { publico: [['guiche', 8.2, 3.6, 2], ['guiche', 12.6, 3.6, 2, 0, { v: 1, vazio: 1 }], ['cadeiras-espera', 6.5, 1.6, 1], ['cadeiras-espera', 13.5, 1.6, 3], ['mural', 6.11, 4.8, 1, 0, { v: 2, y: 1.2 }], ['papeis', 10.4, 2.4, 0], ['escrivaninha', 1.6, 1.4, 0], ['computador', 1.6, 1.4, 0, 0, { y: 0.76, g: 0 }], ['escrivaninha', 3.8, 4.6, 2], ['arquivo', 0.45, 3.4, 1], ['arquivo', 0.45, 4.1, 1], ['arquivo', 0.45, 4.8, 1, 0, VAZIO],
      ['armario-aco', 19.6, 1.4, 3], ['armario-aco', 19.6, 2.8, 3], ['armario-aco', 19.6, 4.2, 3, 0, { v: 1, vazio: 1 }], ['cofre', 16.2, 5.3, 2], ['mesa-simples', 17.0, 1.4, 0], ['radio-mesa', 17.0, 1.4, 0, 0, { y: 0.775 }],
      ['cela', 1.0, 9.7, 0, 0, { g: 0 }], ['cela', 5.0, 9.7, 0, 0, { g: 0 }], ['cela', 3.0, 10.9, 1, 0, { g: 0 }], ['cama', 0.7, 10.9, 0], ['cama', 5.2, 10.9, 0], ['bacias', 1.8, 11.4, 0], ['panos', 4.4, 11.0, 0], ['cela', 19.0, 9.7, 0, 0, { g: 0 }], ['cama', 19.3, 10.9, 0], ['caixa-cmc', 16.0, 8.6, 0], ['guarda-roupa', 10.4, 11.6, 2], ['caixote', 7.0, 11.4, 0], ['colchonete', 11.0, 7.4, 1]].concat(ESC_CIMA) } });
  uso('prefeitura', { cor: 16, barrado: 0x8a857a, tabua: 0x4d4238, saque: 'saque-escritorio', fora: [['papeis', 8.4, -2.6, 0, 0], ['papeis', 12.0, -3.0, 0, 1]],
    // protocolo com a fila de pedidos de água; no gabinete, a ata que a CMC mandou assinar
    plantas: { publico: [['guiche', 7.6, 4.4, 2], ['guiche', 12.6, 4.4, 2], ['cadeiras-espera', 6.5, 1.8, 1], ['cadeiras-espera', 13.5, 1.8, 3], ['mural', 13.89, 4.6, 3, 0, { v: 1, y: 1.2 }], ['papeis', 10.0, 2.4, 0], ['papeis', 9.2, 5.0, 0, 0, { v: 1 }], ['escrivaninha', 1.6, 1.4, 0], ['computador', 1.6, 1.4, 0, 0, { y: 0.76, g: 0 }], ['escrivaninha', 3.6, 4.8, 2], ['arquivo', 0.45, 3.4, 1], ['arquivo', 0.45, 4.1, 1], ['prateleira', 19.7, 2.0, 3, 0, { v: 6 }], ['prateleira', 19.7, 3.8, 3, 0, { v: 7, vazio: 1 }], ['escrivaninha', 16.6, 2.0, 0],
      ['prateleira', 0.3, 9.4, 1, 0, { v: 6 }], ['prateleira', 0.3, 11.0, 1, 0, { v: 7, vazio: 1 }], ['prateleira', 3.0, 11.7, 2, 0, { v: 6 }], ['arquivo', 5.6, 11.4, 3], ['cofre', 19.2, 11.2, 2], ['escrivaninha', 16.4, 10.6, 2], ['papeis', 17.8, 9.4, 0], ['guarda-roupa', 7.0, 11.6, 2], ['caixote', 11.8, 11.4, 0], ['quadro', 10.0, 7.89, 2, 0, { v: 2, y: 1.6 }]].concat(ESC_CIMA) } });
  uso('laboratorio', { cor: 14, barrado: 0x5f7a69, tabua: 0x3f5f58, saque: 'saque-laboratorio', fora: [['caixa-cmc', 7.0, -2.4, 0, 0], ['caixa-cmc', 7.8, -2.6, 0, 1], ['fita', 12.0, -3.2, 0, 0]], dentro: { parede: 0xb7bbb0, barra: [1.2, 0x8fa79c], piso: ['ceramica', 0xa3a99f, 0x979e95], salas: ['publico', 'escritorio'] },
    // as amostras de cada bairro em fila, com data; as últimas não foram abertas
    plantas: { publico: [['balcao', 8.4, 4.0, 2], ['computador', 8.4, 4.0, 2, 0, { y: 0.95, g: 0 }], ['cadeiras-espera', 6.5, 1.8, 1], ['cadeiras-espera', 13.5, 1.8, 3], ['mural', 13.89, 4.6, 3, 0, { v: 1, y: 1.2 }], ['papeis', 11.0, 3.0, 0], ['bancada-lab', 1.6, 1.0, 0], ['bancada-lab', 4.4, 5.5, 2, 0, { v: 1, vazio: 1 }], ['armario-remedios', 0.35, 4.0, 1], ['bancada-lab', 18.4, 1.0, 0], ['bancada-lab', 16.0, 5.5, 2], ['expositor', 19.5, 3.6, 3],
      ['tanque', 1.5, 11.0, 0, 0, { v: 1 }], ['painel-eletrico', 5.75, 8.8, 3], ['tambor', 3.0, 11.4, 0], ['armario-aco', 19.6, 10.0, 3], ['caixa-cmc', 16.0, 11.4, 0], ['caixa-cmc', 17.0, 11.4, 0, 0, { v: 1, vazio: 1 }], ['palete-dentro', 18.6, 11.2, 0, 0, { v: 1 }], ['pia-cozinha', 7.4, 11.65, 2], ['guarda-roupa', 10.6, 11.6, 2]].concat(ESC_CIMA) } });
  uso('escritorio-cmc', { cor: 7, barrado: 0x3f5f70, tabua: 0x35525f, saque: 'saque-escritorio', fora: [['caixa-cmc', 6.8, -2.2, 0, 0], ['barreira', 13.4, -3.0, 0, 0]], dentro: { parede: 0xaeb6b4, barra: [1.0, 0x6f8c96], piso: ['ceramica', 0xa3a59d, 0x969990], salas: ['publico', 'escritorio'] },
    // tudo arrumado menos os arquivos: esvaziaram as gavetas antes de fechar a porta
    plantas: { publico: [['balcao', 8.4, 4.2, 2], ['computador', 8.4, 4.2, 2, 0, { y: 0.95, g: 0 }], ['sofa-velho', 6.65, 1.15, 1], ['sofa-velho', 13.35, 1.15, 3], ['mural', 13.89, 4.4, 3, 0, { v: 1, y: 1.2 }], ['caixa-cmc', 12.2, 5.4, 0], ['escrivaninha', 1.6, 1.2, 0], ['computador', 1.6, 1.2, 0, 0, { y: 0.76, g: 0 }], ['escrivaninha', 1.6, 4.4, 2], ['arquivo', 5.6, 1.0, 3, 0, VAZIO], ['arquivo', 5.6, 1.8, 3, 0, VAZIO], ['arquivo', 0.45, 2.8, 1], ['papeis', 4.0, 3.0, 0, 0, { v: 1 }], ['escrivaninha', 18.4, 1.2, 0], ['escrivaninha', 18.4, 4.4, 2], ['armario-aco', 14.4, 1.0, 1],
      ['prateleira', 0.3, 9.4, 1, 0, { v: 6 }], ['arquivo', 2.0, 11.6, 2], ['arquivo', 2.7, 11.6, 2, 0, VAZIO], ['arquivo', 3.4, 11.6, 2], ['cofre', 19.2, 11.2, 2, 0, { v: 1, vazio: 1 }], ['caixa-cmc', 15.0, 11.4, 0], ['caixa-cmc', 16.0, 11.4, 0], ['armario-aco', 7.0, 11.65, 2], ['caixote', 11.6, 11.4, 0]].concat(ESC_CIMA) } });

  var MEZANINO = [['escrivaninha', 18.0, 0.6, 0, 1], ['radio-mesa', 18.0, 0.6, 0, 1, { y: 0.76, g: 0 }], ['arquivo', 19.6, 2.0, 3, 1], ['armario-aco', 19.6, 3.6, 3, 1], ['colchonete', 17.0, 3.0, 0, 1]], ESC_GALPAO = [['escrivaninha', 18.8, 1.2, 0], ['arquivo', 19.55, 3.0, 3], ['armario-aco', 17.4, 5.65, 2], ['mural', 16.11, 1.2, 1, 0, { v: 2, y: 1.2 }], ['cadeira-simples', 18.4, 2.2, 2]];
  uso('deposito', { cor: 7, tabua: 0x4b5a5c, saque: 'saque-industrial', fora: [['palete-dentro', 1.4, -1.0, 0, 2]],
    // o estoque da CMC: água engarrafada para poucos, guardada atrás de cimento
    plantas: { 'galpao-metal': [].concat(movs('palete-dentro', [[2.0, 3.4, 0], [3.6, 3.4, 0, { v: 1 }], [2.0, 5.0, 0, { v: 2, vazio: 1 }], [2.0, 9.6, 0, { v: 1 }], [3.6, 9.6, 0], [2.0, 11.2, 0], [13.6, 9.4, 0, { v: 1 }]]), movs('prateleira', [[10.6, 2.0, 0, { v: 2 }], [11.8, 2.0, 0, { v: 2 }], [10.6, 6.0, 0, { v: 3, vazio: 1 }]]), [['empilhadeira-dentro', 7.6, 6.4, 0, 0, { g: 0.4 }], ['bobina-dentro', 14.4, 14.6, 0], ['bobina-dentro', 13.0, 14.7, 1, 0, { v: 1 }], ['tambor', 0.7, 14.8, 0], ['caixa-cmc', 10.2, 10.0, 0], ['caixa-cmc', 11.0, 10.2, 0, 0, { v: 1, vazio: 1 }], ['papeis', 9.0, 9.0, 0], ['painel-eletrico', 0.3, 7.4, 1], ['luminaria', 5, 8, 0, 0, { y: 6, g: 0 }], ['luminaria', 13, 8, 0, 0, { y: 6, g: 0 }]], ESC_GALPAO, MEZANINO),
      'galpao-usina': [].concat(movs('palete-dentro', [[2.0, 11.4, 0], [3.8, 11.4, 0, { v: 1 }], [8.6, 3.0, 0], [8.6, 4.6, 0, { v: 2, vazio: 1 }], [10.6, 3.0, 0, { v: 1 }], [17.0, 6.0, 0], [18.6, 6.0, 0, { v: 1 }]]), movs('prateleira', [[12.6, 14.6, 2, { v: 2 }], [13.8, 14.6, 2, { v: 2 }], [15.6, 12.6, 1, { v: 2 }]]), [['tanque', 17.6, 2.6, 0, 0, { v: 1 }], ['esteira-dentro', 9.4, 8.6, 0], ['bobina-dentro', 1.4, 14.4, 0], ['bobina-dentro', 2.8, 14.6, 1, 0, { v: 1 }], ['tambor', 18.8, 13.8, 0], ['tambor', 18.0, 14.6, 0], ['caixote', 7.0, 14.2, 0], ['painel-eletrico', 11.6, 0.35, 0], ['papeis', 11.0, 11.0, 0]]) } });
  uso('ferro-velho', { cor: 9, tabua: 0x6d4a38, saque: 'saque-sucata', fora: [['pneus', 9.6, -1.2, 0, 0], ['tambor', 2.6, -0.8, 0, 1]],
    // separavam cobre e latão por monte; o último monte é só torneira
    plantas: { 'galpao-metal': [].concat(movs('sucata-pilha', [[2.2, 3.4, 0], [2.4, 7.4, 1, { v: 1, vazio: 1 }], [2.4, 11.6, 0], [10.6, 4.4, 2], [10.4, 12.6, 1], [13.4, 11.4, 0]]), [['prensa', 14.4, 14.6, 2], ['tanque', 12.6, 1.8, 0, 0, { v: 1 }], ['pneus', 1.0, 14.6, 0], ['pneus', 7.0, 14.8, 0], ['bobina-dentro', 5.8, 11.0, 0], ['tambor', 14.6, 9.4, 0], ['tambor', 15.2, 10.2, 0, 0, { v: 1 }], ['carrinho', 6.8, 7.4, 0, 0, { g: 0.5 }], ['bancada-oficina', 0.5, 5.4, 1], ['lavatorio', 4.6, 12.6, 0, 0, { g: 0.6 }], ['painel-eletrico', 13.8, 0.35, 0], ['caixote', 14.8, 4.4, 0]], ESC_GALPAO, MEZANINO) } });
  uso('oficina-ind', { cor: 7, tabua: 0x5a4a38, saque: 'saque-oficina', fora: [['pneus', 1.2, -1.2, 0, 0]],
    // tentaram fazer um filtro com o que havia; a peça ainda está presa no torno
    plantas: { 'galpao-metal': [].concat([['torno-mecanico', 2.4, 4.0, 1], ['torno-mecanico', 2.4, 7.4, 1], ['prensa', 1.6, 11.4, 1], ['bancada-oficina', 5.0, 15.4, 2], ['bancada-oficina', 0.5, 14.0, 1], ['bancada-oficina', 10.6, 15.4, 2, 0, { v: 1, vazio: 1 }], ['tanque', 13.8, 3.0, 0], ['tanque', 11.0, 3.0, 0], ['painel-eletrico', 9.6, 0.35, 0], ['painel-eletrico', 12.4, 0.35, 0], ['armario-aco', 14.2, 15.6, 2], ['armario-aco', 15.5, 15.6, 2, 0, { v: 1, vazio: 1 }], ['bobina-dentro', 10.4, 10.2, 0], ['palete-dentro', 13.6, 10.4, 0], ['caixote', 13.0, 7.4, 0], ['esteira-dentro', 8.6, 7.6, 1], ['papeis', 5.0, 9.4, 0], ['tambor', 6.0, 12.2, 0]], ESC_GALPAO, MEZANINO),
      'galpao-usina': [['torno-mecanico', 2.6, 11.4, 0], ['torno-mecanico', 2.6, 14.4, 0], ['prensa', 9.4, 3.0, 0], ['prensa', 11.6, 3.0, 0], ['esteira-dentro', 9.4, 9.0, 0], ['tanque', 17.6, 3.0, 0], ['tanque', 17.6, 6.0, 0], ['painel-eletrico', 7.2, 0.35, 0], ['painel-eletrico', 12.4, 0.35, 0], ['bancada-oficina', 14.0, 15.4, 2], ['armario-aco', 16.6, 11.8, 3], ['armario-aco', 16.6, 13.2, 3], ['palete-dentro', 8.0, 13.0, 0], ['palete-dentro', 8.0, 11.4, 0, 0, { v: 1 }], ['caixote', 11.4, 12.6, 0], ['bobina-dentro', 13.8, 11.4, 0], ['tambor', 18.8, 9.2, 0], ['papeis', 5.4, 7.8, 0]] } });
  // Sem uso dito pelo mapa, o arquétipo mostra o mais comum
  [['galpao-metal', 'deposito'], ['galpao-usina', 'deposito'], ['usina-oeste', 'deposito'], ['usina-meio', 'deposito'], ['usina-leste', 'deposito'], ['publico', 'prefeitura'], ['sobrado-loja', 'mercearia'], ['loja-colada', 'ferragens']].forEach(function (p) { var A = MEUS[p[0]], M = TENHO[p[1]].plantas; A.moveis = M[p[0]] || M[A.familia] || (A.salao ? noSalao(M['*'], A.salao) : M['*']); if (A.lar) A.moveis = A.moveis.concat(A.lar[0]); });

  if (window.__PULSY_TEST__) { // para testar-predios.mjs: pôr o jogador num andar e olhar de onde se queira
    var olho = null;
    window.__PULSY_TEST__.urbanos = {
      levar: function (x, y, z) { Jogador.teleportar(x, z); Jogador.pos.y = Colisao.pisoEm(x, z, y + 0.4); return Jogador.pos.y; },
      pecas: function () { return Construcoes.oficina.pecas(); }, triangulos: Malhas.triangulos, arquetipos: MEUS, usos: TENHO,
      contorno: function (id) { // caixa do desenho de fora (só a casca), no espaço do corpo
        var P = window.__PULSY_TEST__.perfil, r = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; window.__PULSY_TEST__.perfil = {}; window.__PULSY_TEST__.construcoes(id);
        (window.__PULSY_TEST__.perfil[id] || []).forEach(function (t) { if (t[0]) return; var a = t[1].attributes.position.array, q = (t[5] || 0) * MEIA, c = Math.cos(q), s = Math.sin(q), sx = t[7] || 1, sy = t[8] || 1, sz = t[9] || 1; for (var i = 0; i < a.length; i += 3) { var x = a[i] * sx, y = a[i + 1] * sy + t[3], z = a[i + 2] * sz, X = t[2] + x * c + z * s, Z = t[4] - x * s + z * c; r[0] = Math.min(r[0], X); r[3] = Math.max(r[3], X); r[1] = Math.min(r[1], y); r[4] = Math.max(r[4], y); r[2] = Math.min(r[2], Z); r[5] = Math.max(r[5], Z); } });
        window.__PULSY_TEST__.perfil = P; return r;
      },
      olho: function (o) { olho = o; },
      geometria: function (id, v) { var g = Cenario.geometria(id, v || 0), b = g.boundingBox; return { tri: Malhas.triangulos(g), caixa: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z] }; },
    };
    Sistemas.registrar({ nome: 'olho-de-teste', ordem: 999, atualizar: function () { if (olho) { var c = Palco.camera; c.position.set(olho[0], olho[1], olho[2]); c.lookAt(olho[3], olho[4], olho[5]); } } });
  }
})();
