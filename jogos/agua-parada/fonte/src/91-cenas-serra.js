// Cenas do capítulo 6 (Serra do Corisco): a portinhola da Marta, o armário do segredo, as cargas do Ivo, o painel e os
// volantes das comportas, as chaves das bombas. ONDE está cada coisa vem de ativos/dados/cenas.json; aqui está a forma.
// O que fica parado (torre, galpões, bombas, geradores) é de 90; a barragem e a galeria são de 89; a regra, de 78 e 92.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, galho = K.galho, folha = K.folha, chanfrada = K.chanfrada, acaso = K.acaso, PI = Math.PI;
  var O = Cenas.oficina, forma = O.forma, giraEm = O.giraEm, palavra = Cenas.palavra, F = [0, 0, 1], NADA = 0.0001;
  var ACO = 0x7f8784, ACO2 = 0x5c6563, PRETO = 0x232527, AMAR = 0xb9952f, VERM = 0xa03c2e, VERDE = 0x4a6156, MAD = 0x7a6144, MAD2 = 0x5c4730, PAPEL = 0xc8c2aa, CONC = 0x9b978b;
  var FERRO = { tom: 0.12, escala: 0.6, umido: 0.35, corUmida: COR.ferrugemEscura, forcaUmida: 0.4, ferrugem: 0.2, oc: 0.35, forca: 0.65, chao: true }, LISO = { tom: 0.08, escala: 0.4, oc: 0.2, forca: 0.55 };
  function vai(v) { return v * v * (3 - 2 * v); }
  function em(o, x, y, z, rx, ry, rz, fn) { K.transformar(o, x, y, z, rx || 0, ry || 0, rz || 0); fn(); K.semTransformar(o); }
  function escrito(o, texto, x, y, z, alt, g, cor) { palavra(o, function (u, v, h) { return [x + u, y + v, z + h]; }, texto, 0, 0, alt, g, cor, 0.003, F, 0); }
  /** Aparece com `v` (a junta 1) ou some com ele (a junta 2). */
  function acende(v, k, M) { var e = (k === 1) === (v > 0.5) ? 1 : NADA; M.makeScale(e, e, e); }

  // A portinhola: uma janelinha de correr na parede do transmissor, com luz atrás e o balcão de tábua onde se deixa a água.
  forma('portinhola', 40, function (o, J, A) {
    var i, s; o.variacao = 0.04; cl(o, -0.44, -0.3, 0, 0.44, -0.24, 0.05, MAD2, 63 - 32); cl(o, -0.44, 0.24, 0, 0.44, 0.3, 0.05, MAD2, 63 - 32); for (s = -1; s <= 1; s += 2) cl(o, s > 0 ? 0.38 : -0.44, -0.24, 0, s > 0 ? 0.44 : -0.38, 0.24, 0.05, MAD2, 63 - 32);
    A(6, function () { folha(o, [-0.38, -0.24, 0.006, 0.38, -0.24, 0.006, 0.38, 0.24, 0.006, -0.38, 0.24, 0.006], 0xd9a24a, 0, 0, 1); }); for (i = 0; i < 4; i++) barra(o, -0.24 + i * 0.16, -0.24, 0.018, -0.24 + i * 0.16, 0.24, 0.018, 0.014, 0.014, ACO2);
    cl(o, -0.46, -0.36, 0, 0.46, -0.31, 0.26, MAD, 63); for (s = -1; s <= 1; s += 2) barra(o, s * 0.34, -0.6, 0.02, s * 0.34, -0.36, 0.2, 0.035, 0.035, MAD2); cl(o, -0.3, 0.36, 0.0, 0.3, 0.56, 0.008, PAPEL, 63); escrito(o, 'MARTA', 0, 0.49, 0.009, 0.075, 0.013, 0x2b2925); escrito(o, 'BATA AQUI', 0, 0.405, 0.009, 0.042, 0.008, 0x8c2f24);
    J(1, function () { cl(o, -0.385, -0.235, 0.028, 0.385, 0.235, 0.046, 0x8a7350, 63); cl(o, 0.22, -0.06, 0.046, 0.26, 0.06, 0.07, PRETO, 63); });
    J(2, function () { for (i = 0; i < 3; i++) { cil(o, -0.24 + i * 0.13, -0.31, 0.14, 0.04, 0.036, 0.2, 7, 0x7fa9b4, 'y', 0); cil(o, -0.24 + i * 0.13, -0.11, 0.14, 0.036, 0.014, 0.05, 7, 0x9fc4c8, 'y', 2); cil(o, -0.24 + i * 0.13, -0.06, 0.14, 0.016, 0.016, 0.02, 6, 0x2f5d84, 'y', 2); } }); // as três garrafas
  }, function (v, k, M) { if (k === 1) M.makeTranslation(-0.7 * vai(Math.min(1, v * 1.5)), 0, 0); else { var e = v > 0.5 ? 1 : NADA; M.makeScale(e, e, e); } }, LISO);

  // O armário da torre: aço cinza com disco de segredo; por dentro, a prateleira que Marta guardou para o neto.
  forma('armario-da-torre', 40, function (o, J) {
    var i, s, C = 0x5f6b66, D = 0x47524d; o.variacao = 0.03; cl(o, -0.46, 0, -0.42, 0.46, 0.06, 0.2, D, 63); for (s = -1; s <= 1; s += 2) cl(o, s > 0 ? 0.42 : -0.46, 0.06, -0.42, s > 0 ? 0.46 : -0.42, 1.9, 0.18, C, 63); cl(o, -0.46, 1.86, -0.42, 0.46, 1.92, 0.2, D, 63); folha(o, [-0.42, 0.06, -0.4, 0.42, 0.06, -0.4, 0.42, 1.86, -0.4, -0.42, 1.86, -0.4], 0x2b3230, 0, 0, 1);
    for (i = 0; i < 3; i++) cl(o, -0.42, 0.5 + i * 0.45, -0.4, 0.42, 0.52 + i * 0.45, 0.12, D, 4 + 16); cl(o, -0.34, 0.06, -0.3, 0.1, 0.3, 0.05, 0x5f6845, 63); cl(o, -0.3, 0.52, -0.28, 0.02, 0.74, 0.02, 0xc9c5b6, 63); cl(o, -0.18, 0.58, 0.021, -0.1, 0.68, 0.024, 0x3f7a55, 16); for (i = 0; i < 2; i++) cil(o, 0.16 + i * 0.13, 0.97, -0.1, 0.04, 0.036, 0.24, 7, 0x7fa9b4, 'y', 2);
    cl(o, -0.3, 0.97, -0.2, -0.02, 1.1, 0.0, 0x757a52, 63); chanfrada(o, -0.3, 1.42, -0.25, 0.25, 1.52, 0.0, 0.03, 0x9a4a3c); // o casaco vermelho pequeno
    J(1, function () { cl(o, -0.42, 0.065, 0.16, 0.42, 1.855, 0.2, 0x6c7973, 63); cil(o, 0.18, 1.1, 0.2, 0.085, 0.085, 0.03, 14, ACO, 'z', 2, 0, PRETO); for (i = 0; i < 10; i++) { var a = i * PI / 5; cl(o, 0.18 + Math.cos(a) * 0.066 - 0.004, 1.1 + Math.sin(a) * 0.066 - 0.004, 0.23, 0.18 + Math.cos(a) * 0.066 + 0.004, 1.1 + Math.sin(a) * 0.066 + 0.004, 0.232, 0xd8d3bc, 16); } barra(o, 0.18, 1.1, 0.24, 0.18, 1.15, 0.24, 0.02, 0.02, 0xd8d3bc); barra(o, 0.3, 0.86, 0.23, 0.3, 1.0, 0.23, 0.028, 0.028, ACO); cl(o, -0.32, 1.5, 0.2, 0.02, 1.62, 0.204, PAPEL, 16); escrito(o, 'NILO', -0.15, 1.56, 0.205, 0.07, 0.012, 0x2f5d84); });
  }, function (v, k, M) { giraEm(M, -0.42, 0, 0.18, 1, -1.9 * vai(v)); }, LISO);

  // A chave pendurada no prego atrás do quadro, com a etiqueta
  forma('chave-do-paiol', 24, function (o) { cil(o, 0, 0.05, 0, 0.008, 0.008, 0.05, 5, ACO, 'z', 2); O.argola(o, 0, 0, 0.012, 0.026, 0.004, 0xb0924a); cl(o, -0.007, -0.12, 0.01, 0.007, -0.024, 0.016, 0xb0924a, 63); cl(o, 0.007, -0.12, 0.01, 0.03, -0.09, 0.016, 0xb0924a, 63); cl(o, -0.055, -0.1, 0.004, -0.018, -0.03, 0.008, 0xc8a25a, 63); escrito(o, 'P', -0.036, -0.065, 0.009, 0.036, 0.007, 0x2b2925); });

  // O caixote das cargas: três embrulhos com fita amarela na palha, e o detonador num pano
  function carga(o, luz) { var i; for (i = 0; i < 3; i++) cil(o, -0.13, 0.05 + (i > 1 ? 0.085 : 0), (i > 1 ? 0 : (i - 0.5) * 0.1), 0.05, 0.05, 0.26, 7, [0x9a5a3c, 0x8f5238, 0xa3623f][i], 'x', 3); for (i = 0; i < 2; i++) cl(o, -0.09 + i * 0.13, -0.004, -0.108, -0.04 + i * 0.13, 0.19, 0.108, AMAR, 63); cl(o, -0.05, 0.185, -0.045, 0.06, 0.225, 0.045, PRETO, 63); galho(o, [[-0.03, 0.2, 0.045, 0.006], [-0.1, 0.18, 0.12, 0.006], [-0.12, 0.09, 0.09, 0.006]], 4, VERM); if (luz) luz(); }
  forma('cargas-do-ivo', 30, function (o, J) {
    var i, s; o.variacao = 0.05; cl(o, -0.5, 0, -0.26, 0.5, 0.03, 0.26, MAD2, 63); for (s = -1; s <= 1; s += 2) { cl(o, -0.5, 0.03, s * 0.25 - 0.012, 0.5, 0.24, s * 0.25 + 0.012, MAD, 63); cl(o, s * 0.49 - 0.012, 0.03, -0.25, s * 0.49 + 0.012, 0.24, 0.25, MAD, 63); } K.bolha(o, 0, 0.05, 0, 0.44, 0.06, 0.2, 7, 0xb59a5c, 0.2, 5); escrito(o, 'IVO', -0.3, 0.135, 0.263, 0.1, 0.017, 0x2b2925); escrito(o, 'GALERIA 9', 0.14, 0.135, 0.263, 0.07, 0.012, 0x8c2f24);
    J(1, function () { for (i = 0; i < 3; i++) em(o, -0.3 + i * 0.27, 0.07, 0, 0, PI / 2 + (acaso(i) - 0.5) * 0.3, 0, function () { carga(o); }); em(o, 0.72, 0, 0.05, 0, -0.3, 0, function () { cl(o, -0.09, 0, -0.06, 0.09, 0.05, 0.06, PRETO, 63); cil(o, 0, 0.05, 0, 0.026, 0.022, 0.022, 9, VERM, 'y', 2); barra(o, 0.07, 0.04, -0.05, 0.13, 0.2, -0.08, 0.01, 0.01, ACO); }); });
  }, function (v, k, M) { var e = v > 0.5 ? NADA : 1; M.makeScale(e, e, e); }, LISO);

  // Uma carga no pilar: antes, só o X de tinta amarela; depois, o embrulho preso com arame e a luz vermelha
  forma('carga-no-pilar', 60, function (o, J, A) {
    J(2, function () { barra(o, -0.2, -0.2, 0.03, 0.2, 0.2, 0.03, 0.05, 0.012, 0xd6b03a); barra(o, 0.2, -0.2, 0.03, -0.2, 0.2, 0.03, 0.05, 0.012, 0xd6b03a); });
    J(1, function () { em(o, 0, -0.1, 0.12, 0, 0, 0, function () { carga(o, function () { A(6, function () { K.bolha(o, 0.03, 0.245, 0, 0.02, 0.02, 0.02, 6, 0xff4a30, 0, 1); }); }); }); galho(o, [[-0.55, 0.0, -0.3, 0.008], [-0.2, 0.0, 0.05, 0.008], [0.2, 0.02, 0.05, 0.008], [0.55, 0.0, -0.3, 0.008]], 4, ACO); });
  }, acende, LISO);

  // A boca da mina, do lado de fora: o ponto de onde o Ivo ia apertar o botão (bobina de fio e o caixote virado)
  forma('ponto-do-detonador', 60, function (o, J, A) {
    var i, s; o.variacao = 0.05; cl(o, -0.35, 0, -0.25, 0.35, 0.5, 0.25, MAD, 63 - 8); for (i = 0; i < 2; i++) cl(o, -0.36, 0.08 + i * 0.26, -0.26, 0.36, 0.15 + i * 0.26, 0.26, MAD2, 63); escrito(o, 'IVO', 0, 0.27, 0.262, 0.1, 0.017, 0x2b2925); cil(o, 0.62, 0, 0.02, 0.17, 0.17, 0.03, 12, MAD2, 'y', 2); cil(o, 0.62, 0.03, 0.02, 0.1, 0.1, 0.16, 10, VERM, 'y', 0); cil(o, 0.62, 0.19, 0.02, 0.17, 0.17, 0.03, 12, MAD2, 'y', 3); for (s = 0; s < 3; s++) cil(o, -0.2 + s * 0.1, 0.5, 0.08, 0.015, 0.012, 0.05, 5, 0xc8c2aa, 'x', 2);
    J(1, function () { cl(o, -0.13, 0.5, -0.14, 0.13, 0.6, 0.02, PRETO, 63); cil(o, 0, 0.6, -0.06, 0.04, 0.034, 0.035, 10, VERM, 'y', 2); A(6, function () { K.bolha(o, 0.09, 0.61, -0.02, 0.014, 0.014, 0.014, 5, 0xff4a30, 0, 1); }); });
  }, function (v, k, M) { var e = v > 0.25 && v < 0.75 ? 1 : NADA; M.makeScale(e, e, e); }, LISO); // 0,5 = pronto para apertar

  // O painel das comportas: mesa de aço inclinada, três mostradores, três luzes e a alavanca geral
  forma('painel-comportas', 60, function (o, J, A) {
    var i, s, C = 0x6d7f74; o.variacao = 0.03; cl(o, -1.2, 0, -0.35, 1.2, 0.86, 0.3, C, 63 - 8); K.perfil(o, [-0.35, 0.86, 0.36, 0.86, 0.3, 0.98, -0.2, 1.32, -0.35, 1.32], -1.22, 1.22, 'x', 0x7c8d82); cl(o, -1.2, 1.32, -0.35, 1.2, 2.0, -0.2, C, 63); escrito(o, 'COMPORTAS', 0, 1.86, -0.199, 0.12, 0.02, 0xd8d6c8);
    for (i = 0; i < 3; i++) { var x = -0.78 + i * 0.78; cil(o, x, 1.6, -0.2, 0.15, 0.15, 0.03, 16, PRETO, 'z', 2, 0, 0xd8d3bc); barra(o, x, 1.6, -0.165, x - 0.08, 1.54, -0.165, 0.014, 0.006, VERM); for (s = 0; s < 5; s++) { var a = PI * (0.1 + s * 0.2); cl(o, x + Math.cos(a) * 0.115 - 0.005, 1.6 + Math.sin(a) * 0.115 - 0.005, -0.17, x + Math.cos(a) * 0.115 + 0.005, 1.6 + Math.sin(a) * 0.115 + 0.005, -0.166, PRETO, 16); } escrito(o, String(i + 1), x, 1.4, -0.199, 0.07, 0.013, 0xd8d6c8); }
    for (i = 0; i < 14; i++) cil(o, -1.05 + (i % 7) * 0.16, 1.02 + Math.floor(i / 7) * 0.13, 0.27 - Math.floor(i / 7) * 0.2, 0.022, 0.02, 0.03, 7, [VERM, 0x3f7a55, AMAR, PRETO][i % 4], 'y', 2); cl(o, 0.55, 0.95, 0.0, 0.95, 1.2, 0.2, PRETO, 63);
    function luz(cor) { A(6, function () { for (i = 0; i < 3; i++) K.bolha(o, -0.52 + i * 0.78, 1.6, -0.18, 0.045, 0.045, 0.03, 8, cor, 0, 1); }); }
    J(1, function () { barra(o, 0.75, 1.12, 0.1, 0.75, 1.52, 0.16, 0.04, 0.04, ACO); K.bolha(o, 0.75, 1.55, 0.165, 0.05, 0.05, 0.05, 8, VERM, 0, 1); }); J(2, function () { luz(0x46e07a); }); J(3, function () { luz(0xe0402a); });
  }, function (v, k, M) { if (k === 1) giraEm(M, 0, 1.12, 0.1, 0, 1.0 * vai(v)); else { var e = (k === 2) === (v > 0.9) ? 1 : NADA; M.makeScale(e, e, e); } }, LISO);

  // O volante de uma comporta, na crista: pedestal de ferro, a roda de um metro deitada para quem gira e a haste que desce
  forma('volante-comporta', 120, function (o, J) {
    var i, a, C = 0x55665c; o.variacao = 0.04; cl(o, -0.42, 0, -0.42, 0.42, 0.16, 0.42, CONC, 63 - 8); K.torno(o, 'y', 10, [[0.16, 0, 0, 0.3, 0.3, C, 2], [0.28, 0, 0, 0.2, 0.2, C, 2], [0.9, 0, 0, 0.15, 0.15, C, 2], [1.0, 0, 0, 0.24, 0.24, C, 2], [1.24, 0, 0, 0.24, 0.24, C, 2], [1.3, 0, 0, 0.12, 0.12, C, 2]], { suave: 0.5, tampas: 2 });
    cil(o, 0, 1.12, 0.2, 0.09, 0.09, 0.2, 9, ACO2, 'z', 2); cl(o, -0.2, 0.5, 0.15, 0.2, 0.7, 0.17, AMAR, 63); escrito(o, 'COMPORTA', 0, 0.6, 0.171, 0.062, 0.011, 0x24251f); cil(o, 0, 1.3, 0, 0.05, 0.05, 1.5, 7, ACO, 'y', 2);
    J(1, function () { var R = 0xa8402f, L = []; for (i = 0; i <= 20; i++) { a = i * 2 * PI / 20; L.push([Math.cos(a) * 0.5, 1.12 + Math.sin(a) * 0.5, 0.42, 0.03]); } galho(o, L, 6, R); for (i = 0; i < 6; i++) { a = i * PI / 3; barra(o, 0, 1.12, 0.41, Math.cos(a) * 0.5, 1.12 + Math.sin(a) * 0.5, 0.42, 0.045, 0.025, R); } cil(o, 0, 1.12, 0.36, 0.09, 0.08, 0.12, 10, ACO2, 'z', 2); cil(o, 0.34, 1.12 + 0.36, 0.44, 0.022, 0.022, 0.16, 6, MAD, 'z', 2); });
  }, function (v, k, M) { giraEm(M, 0, 1.12, 0, 2, -v * PI * 10); }, FERRO);

  // A chave geral de uma bomba: caixa de ferro num poste, com a alavanca grande e a lâmpada
  forma('chave-da-bomba', 50, function (o, J, A) {
    var i; o.variacao = 0.04; cil(o, 0, 0, 0, 0.05, 0.05, 1.0, 8, ACO2, 'y', 0); cl(o, -0.2, 0, -0.2, 0.2, 0.05, 0.2, CONC, 63 - 8); chanfrada(o, -0.24, 0.95, -0.12, 0.24, 1.62, 0.1, 0.03, 0x4f6a78); cl(o, -0.17, 1.42, 0.1, 0.17, 1.54, 0.105, PAPEL, 16); escrito(o, 'BOMBA', 0, 1.48, 0.106, 0.062, 0.011, 0x8c2f24); cl(o, 0.13, 1.08, 0.1, 0.19, 1.36, 0.105, PRETO, 16); for (i = 0; i < 2; i++) galho(o, [[-0.1 + i * 0.2, 0.96, -0.02, 0.02], [-0.14 + i * 0.2, 0.4, -0.1, 0.02], [-0.3, 0.06, -0.5, 0.02]], 5, PRETO);
    J(1, function () { cil(o, 0.24, 1.22, 0, 0.05, 0.05, 0.05, 8, ACO, 'x', 2); barra(o, 0.29, 1.22, 0, 0.29, 1.56, 0.04, 0.035, 0.035, ACO); cil(o, 0.29, 1.52, 0.035, 0.03, 0.034, 0.14, 8, VERM, 'y', 2); });
    J(2, function () { A(6, function () { K.bolha(o, -0.12, 1.3, 0.1, 0.035, 0.035, 0.025, 8, 0xe0402a, 0, 1); }); }); J(3, function () { A(6, function () { K.bolha(o, -0.12, 1.3, 0.1, 0.035, 0.035, 0.025, 8, 0x46e07a, 0, 1); }); });
  }, function (v, k, M) { if (k === 1) giraEm(M, 0, 1.22, 0, 0, 2.5 * vai(v)); else { var e = (k === 2) === (v > 0.6) ? 1 : NADA; M.makeScale(e, e, e); } }, FERRO);
})();
