// Cenas do capítulo 4 (Ferro e Fumaça): garagem do Tião, armazém da CMC, usina, ferro-velho e laboratório.
// ONDE está cada coisa vem de ativos/dados/cenas.json; aqui está a forma. O que se mexe entra na malha da história
// (`forma`, de 79); o que fica parado é móvel do prédio ou objeto do pedaço, sem chamada de desenho a mais.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, O = Cenas.oficina, forma = O.forma, giraEm = O.giraEm;
  forma('caixa-vermelha', 30, function (o, J) { cl(o, -0.2, -0.25, 0, 0.2, 0.25, 0.1, 0x3a2220, 63); J(2, function () { cl(o, -0.02, -0.1, 0.1, 0.02, 0.05, 0.12, 0xb0924a); }); J(1, function () { cl(o, -0.2, -0.25, 0.1, 0.2, 0.25, 0.13, 0xa8322a); }); }, function (v, k, M) { if (k === 1) giraEm(M, -0.2, 0, 0.1, 1, -v * 1.9); else { var e = v > 0.01 && v < 0.999 ? 1 : 0.0001; M.makeScale(e, e, e); } });
  forma('ferramentas-do-tiao', 30, function (o, J) { J(1, function () { cl(o, -0.03, -0.15, 0, 0.03, 0.15, 0.02, 0x9aa3a4); }); }, function (v, k, M) { var e = v > 0.5 ? 0.0001 : 1; M.makeScale(e, e, e); });
  forma('peca-bateria', 24, function (o) { cl(o, -0.13, 0, -0.085, 0.13, 0.19, 0.085, 0x232527); });
  forma('peca-pneu', 40, function (o) { cil(o, 0, 0.32, 0, 0.32, 0.32, 0.2, 12, COR.borracha, 'z', 3); });
  forma('macarico', 30, function (o) { cl(o, -0.3, 0, -0.03, 0.2, 0.06, 0.03, 0xb0924a); });
  forma('caldeira-fogo', 60, function (o) { cl(o, -0.5, 0.6, 0, 0.5, 0.9, 0.02, 0xd0702a); });
  forma('radio-do-tiao', 26, function (o, J, A) { O.radio(o); A(2, function () { cl(o, 0.05, 0.06, 0.03, 0.07, 0.08, 0.05, 0x8a2a20); }); });
  forma('armario-lab', 34, function (o, J) { cl(o, -0.45, 0, -0.2, 0.45, 1.8, 0.18, 0xbdbcb0, 63); J(1, function () { cl(o, -0.44, 0.1, 0.18, 0.44, 1.76, 0.2, 0x9db0b0); }); }, function (v, k, M) { giraEm(M, -0.44, 0, 0.18, 1, -v * 1.7); });
})();
