// Cenas do capítulo 5 (Quarentena): a gaveta do capitão, o cartão e o Portão da Serra. ONDE está cada coisa vem de
// ativos/dados/cenas.json; aqui está a forma. O que fica parado (mesa, batentes, tendas) é de 83 e 84.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, galho = K.galho, folha = K.folha, acaso = K.acaso, PI = Math.PI;
  var O = Cenas.oficina, forma = O.forma, palavra = Cenas.palavra, CMC = 0x2f5d84, ACO = 0x7f8784, PRETO = 0x232527;
  var FERRO = { tom: 0.12, escala: 0.7, umido: 0.35, corUmida: COR.ferrugemEscura, forcaUmida: 0.4, ferrugem: 0.24, oc: 0.4, forca: 0.7, chao: true };
  function vai(v) { return v * v * (3 - 2 * v); }

  // A gaveta de aço da escrivaninha (83, `mesa-do-renan`): a origem é o centro da frente, que olha para +Z. Fechada, tapa o vão.
  forma('gaveta-do-renan', 26, function (o, J) {
    J(1, function () { var V = 0x6b7560, W = 0.18, i; o.variacao = 0.03; cl(o, -W, -0.13, 0, W, 0.14, 0.018, 0x77826b, 63); cl(o, -0.07, -0.02, 0.018, 0.07, 0.0, 0.045, ACO, 63); cl(o, -0.05, 0.06, 0.018, 0.05, 0.095, 0.022, 0xc9c2a4, 63); for (i = 0; i < 3; i++) cl(o, -0.035, 0.068 + i * 0.008, 0.022, 0.03 - i * 0.012, 0.071 + i * 0.008, 0.0235, 0x3c4043, 16);
      for (i = -1; i <= 1; i += 2) cl(o, i * W - (i > 0 ? 0.012 : 0), -0.12, -0.56, i * W + (i > 0 ? 0 : 0.012), 0.05, 0, V, 63); cl(o, -W, -0.13, -0.56, W, -0.115, 0, 0x4d5546, 63); cl(o, -W, -0.12, -0.56, W, 0.05, -0.545, V, 63);
      cl(o, -0.15, -0.115, -0.5, 0.02, -0.09, -0.34, 0x39443a, 63); cil(o, 0.09, -0.098, -0.46, 0.016, 0.012, 0.13, 6, 0x5c4730, 'z', 2); for (i = 0; i < 3; i++) cil(o, 0.12, -0.1, -0.24 + i * 0.03, 0.007, 0.006, 0.03, 5, 0xb0924a, 'x', 2); }); // caderneta, cachimbo, três cápsulas
  }, function (v, k, M) { M.makeTranslation(0, 0, 0.44 * vai(Math.min(1, v * 1.6))); }, { tom: 0.1, escala: 0.3, oc: 0.2, forca: 0.6 });

  forma('cartao-da-quarentena', 20, function (o) { // plástico branco com a faixa vermelha, o chip e o clipe
    K.transformar(o, 0, 0.012, 0, -PI / 2 + 0.1, 0, 0.35); cl(o, -0.055, -0.036, -0.002, 0.055, 0.036, 0.003, 0xd9d6c8); cl(o, -0.055, 0.014, 0.003, 0.055, 0.036, 0.0045, 0xa83f26, 16 + 8); cl(o, -0.043, -0.02, 0.003, -0.022, -0.002, 0.0045, 0xb0924a, 16); for (var i = 0; i < 3; i++) cl(o, -0.012, -0.006 - i * 0.01, 0.003, 0.045 - i * 0.012, -0.002 - i * 0.01, 0.0045, 0x3c4043, 16);
    palavra(o, function (u, v, h) { return [u, v, 0.0046 + h]; }, 'SERRA', 0, 0.025, 0.013, 0.0024, 0xe9e4d2, 0.0006, [0, 0, 1], 0); cl(o, -0.012, 0.034, -0.003, 0.012, 0.05, 0.005, ACO); K.semTransformar(o);
  });

  // O portão de correr: uma folha de 7,6 m em quadro de aço, chapa ondulada embaixo e tela em cima, sobre três rodas. Corre
  // para a esquerda (−X) por trás do muro. Junta 2 é a luz verde do leitor e do topo do poste; junta 3, a vermelha.
  forma('portao-serra', 140, function (o, J, A) {
    J(1, function () { var i, V = 0x5b6a63, E = 0x434e49, Z = -0.62, a = -3.75, b = 3.75, y; o.variacao = 0.05;
      [0.22, 1.5, 3.4].forEach(function (y) { barra(o, a, y, Z, b, y, Z, 0.11, 0.09, E); }); for (i = 0; i <= 5; i++) barra(o, a + i * 1.5, 0.16, Z, a + i * 1.5, 3.45, Z, i % 5 ? 0.08 : 0.12, 0.09, E); for (i = 0; i < 5; i++) barra(o, a + i * 1.5, i % 2 ? 3.4 : 1.5, Z - 0.02, a + i * 1.5 + 1.5, i % 2 ? 1.5 : 3.4, Z - 0.02, 0.05, 0.04, E);
      for (i = 0; i < 30; i++) { var x = a + i * 0.25; for (var s = -1; s <= 1; s += 2) folha(o, [x, 0.25, Z + (i % 2 ? 0.03 : -0.015) + s * 0.012, x + 0.25, 0.25, Z + (i % 2 ? -0.015 : 0.03) + s * 0.012, x + 0.25, 1.5, Z + (i % 2 ? -0.015 : 0.03) + s * 0.012, x, 1.5, Z + (i % 2 ? 0.03 : -0.015) + s * 0.012], i % 7 === 3 ? 0x6f7a70 : V, 0, 0, s); }
      for (i = 0; i < 38; i++) { x = a + 0.1 + i * 0.2; K.folhaDupla(o, [x - 0.008, 1.52, Z, x + 0.008, 1.52, Z, x + 0.008, 3.38, Z, x - 0.008, 3.38, Z], 0x79827c, 0, 0, 1); } for (i = 0; i < 9; i++) { y = 1.7 + i * 0.2; K.folhaDupla(o, [a, y, Z + 0.004, b, y, Z + 0.004, b, y + 0.014, Z + 0.004, a, y + 0.014, Z + 0.004], 0x79827c, 0, 0, 1); }
      if (Cenas.serpentina) Cenas.serpentina(o, a, 3.66, Z, b, 3.66, Z, 0.19, 15); for (i = 0; i < 3; i++) cil(o, a + 0.6 + i * 3.15, 0.1, Z - 0.05, 0.1, 0.1, 0.1, 9, PRETO, 'z', 3, 0, ACO);
      cl(o, -1.5, 1.75, Z + 0.05, 1.5, 2.85, Z + 0.075, 0xb9b8a8, 63); cl(o, -1.5, 2.55, Z + 0.075, 1.5, 2.85, Z + 0.08, 0xa03c2e, 16); var P = function (u, v, h) { return [u, v, Z + 0.081 + h]; }; palavra(o, P, 'ACESSO RESTRITO', 0, 2.7, 0.16, 0.026, 0xe3dcc4, 0.003, [0, 0, 1], 0); palavra(o, P, 'SO COM CARTAO', 0, 2.3, 0.19, 0.032, 0x2b2925, 0.003, [0, 0, 1], 0); palavra(o, P, 'CMC', 0, 1.96, 0.18, 0.034, CMC, 0.003, [0, 0, 1], 0); });
    function luz(cor) { A(6, function () { cil(o, 2.84, 1.27, 1.42, 0.022, 0.018, 0.016, 8, cor, 'z', 2); K.bolha(o, 3.95, 4.42, 0, 0.13, 0.16, 0.13, 9, cor, 0, 1); }); }
    J(2, function () { luz(0x46e07a); }); J(3, function () { luz(0xe0402a); });
  }, function (v, k, M) { if (k === 1) M.makeTranslation(-7.35 * vai(v), 0, 0); else { var e = (k === 2) === (v > 0.0005) ? 1 : 0.0001; M.makeScale(e, e, e); } }, FERRO);
})();
