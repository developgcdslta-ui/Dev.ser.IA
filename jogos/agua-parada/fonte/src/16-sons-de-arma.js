// A voz de cada arma. Até a 0.16.0 dez armas dividiam três tiros; aqui cada uma tem o seu, e o que se ouve diz qual é
// de olhos fechados: calibre pelo peito (Hz), carga pelo corpo (s), cano pela cauda, mecanismo pelo que tilinta depois.
//
//   revólver           mais grave e comprido que a pistola, sem ferrolho       submetralhadora  seco e curto: cabem 10 por segundo
//   rifle de caça      estala e o vale devolve por dois segundos               arma de cano     rouco, com o tubo tremendo junto
//   lança-granadas     tampa que salta: "tunf"                                 silenciada       sopro e ferrolho, sem estrondo
//   besta              corda e madeira                                         lança-chamas     sopro que se emenda no seguinte
//
// Só receitas, no feitio de 21-som-receitas.js, que chama isto com as peças dele (P) e registra: nome: [ficha, variantes, fn].
var SonsDeArma = function (P) {
  var R = P.R, ruido = P.ruido, nota = P.nota, sat = P.sat, modos = P.modos, graos = P.graos, bolhas = P.bolhas, baque = P.baque, pano = P.pano, FERRO = P.FERRO, CHAPA = P.CHAPA, TABUA = P.TABUA;
  var L = {};
  function par(nome, alcance, volta, T, casa) {
    var C = {}, k; for (k in T) C[k] = T[k];
    C.ecos = P.CASA; C.cauda = casa;
    L[nome] = [[alcance, 1, 3, volta, 'tiros'], 2, P.tiro(T)]; L[nome + '-casa'] = [[alcance * 0.75, 1, 3, casa[3] + 0.25, 'tiros'], 2, P.tiro(C)];
  }
  par('tiro-revolver', 34, 1.5, { k: 4, vol: 0.9, estalo: 1.1, sopro: 4600, peito: 980, forca: 1, f0: 300, f1: 78, corpo: 0.2, mec: 0, ecos: [[0.14, 1400, 0.2], [0.31, 1000, 0.16], [0.56, 700, 0.11]], cauda: [2100, 400, 0.32, 1.3] }, [3300, 1000, 0.4, 0.45]);
  par('tiro-smg', 30, 0.75, { k: 3.8, vol: 1, estalo: 1.1, sopro: 5800, peito: 1420, forca: 0.8, f0: 350, f1: 120, corpo: 0.1, mec: 0.028, ecos: [[0.12, 1600, 0.12], [0.26, 1100, 0.08]], cauda: [2400, 600, 0.18, 0.6] }, [4000, 1500, 0.28, 0.24]);
  par('tiro-rifle', 48, 2.2, { k: 4.6, vol: 0.96, estalo: 1.8, sopro: 7000, peito: 1120, forca: 1.1, f0: 240, f1: 64, corpo: 0.24, mec: 0, ecos: [[0.2, 1600, 0.24], [0.45, 1100, 0.2], [0.82, 760, 0.16], [1.2, 560, 0.1]], cauda: [2400, 340, 0.36, 2] }, [4000, 900, 0.46, 0.55]);
  par('tiro-cano', 34, 1.6, { k: 5, vol: 0.92, estalo: 0.5, sopro: 3000, peito: 700, forca: 1.2, f0: 210, f1: 58, corpo: 0.22, mec: 0, ecos: [[0.14, 1200, 0.25], [0.33, 850, 0.18], [0.6, 600, 0.13]], cauda: [1700, 300, 0.36, 1.4] }, [2300, 700, 0.44, 0.5]);
  ['tiro-cano', 'tiro-cano-casa'].forEach(function (n) { var antes = L[n][2]; L[n][2] = function (m, s, t) { modos(m, s, R(310, 340), CHAPA, 0.16, t + 0.03); return antes(m, s, t); }; });   // o tubo treme

  // a tampa que salta do cano largo, e o cano oco respondendo
  L['lanca-granada'] = [[26, 1, 3, 0.9, 'tiros'], 2, function (m, s, t) {
    var q = sat(m, s, 3.5, 0.8), v = R(0.95, 1.05);
    nota(m, q, 'triangle', 420 * v, 130, 0.09, 1.1, t, 0.002, 0.2); ruido(m, q, 'bandpass', 760 * v, 380, 0.9, 1.6, t, 0.001, 0.14); ruido(m, q, 'highpass', 1800, 0, 0.5, 0.3, t, 0.0005, 0.02);
    modos(m, s, 520 * v, [[1, 1, 0.16], [2.1, 0.5, 0.09]], 0.12, t + 0.01);
    ruido(m, s, 'bandpass', 900, 500, 0.5, 0.13, t + 0.2, 0.05, 0.3);
    return ruido(m, s, 'lowpass', 1500, 400, 0.4, 0.2, t + 0.02, 0.03, 0.7);
  }];
  // com silenciador: o gás escapa devagar e o que mais se ouve é a própria arma
  L.abafado = [[7, 2.0, 3, 0.32], 3, function (m, s, t) {
    var v = R(0.93, 1.07);
    ruido(m, s, 'bandpass', 1500 * v, 800, 0.6, 0.8, t, 0.0012, 0.075); ruido(m, s, 'highpass', 3000, 0, 0.5, 0.16, t, 0.001, 0.05); nota(m, sat(m, s, 2, 0.25), 'triangle', 270, 130, 0.03, 0.8, t, 0.001, 0.06);
    modos(m, s, 1750 * v, FERRO, 0.1, t + 0.03); modos(m, s, 1350 * v, FERRO, 0.1, t + 0.062);
    return ruido(m, s, 'bandpass', 1900, 900, 0.5, 0.09, t + 0.03, 0.02, 0.2);
  }];
  L['besta-solta'] = [[9, 1.8, 3, 0.55], 2, function (m, s, t) {
    var q = sat(m, s, 2.2, 0.4), v = R(0.95, 1.05), i;
    for (i = 1; i < 5; i++) nota(m, s, 'triangle', 168 * v * i * (1 + i * 0.004), 0, 0, 0.3 / i, t, 0.001, 0.26 / Math.sqrt(i));      // a corda bate e vibra
    ruido(m, q, 'bandpass', 1500 * v, 800, 0.7, 1.4, t, 0.0006, 0.035); modos(m, q, 300 * v, TABUA, 0.5, t + 0.002);                  // o arco de madeira dá o tranco
    return ruido(m, s, 'bandpass', 3400, 1500, 1.6, 0.26, t + 0.02, 0.05, 0.22);                                                    // e a flecha vai embora
  }];
  // um pedaço de sopro com começo e fim macios: cinco por segundo viram um só
  L['lanca-chamas'] = [[17, 0.54, 2, 0.62, undefined, 16000], 3, function (m, s, t) {
    ruido(m, s, 'bandpass', R(560, 680), 760, 0.5, 0.9, t, 0.13, 0.45); ruido(m, s, 'bandpass', R(1700, 2100), 1300, 0.5, 0.34, t, 0.1, 0.42);
    for (var i = 0; i < 9; i++) ruido(m, s, 'bandpass', R(500, 1300), 0, 1.5, R(0.15, 0.4), t + R(0.05, 0.35), 0.012, R(0.03, 0.07));  // a língua de fogo bate
    return t + 0.58;
  }];

  // ── o que se mexe na arma ───────────────────────────────────────────────────────────────────
  L.bomba = [[7, 1.25, 1, 0.36], 3, function (m, s, t) {                          // escopeta: para trás e para a frente
    var v = R(0.95, 1.05), q = sat(m, s, 2.6, 0.32);
    ruido(m, s, 'bandpass', 1500 * v, 2400, 1.1, 0.2, t, 0.03, 0.06); modos(m, s, 860 * v, FERRO, 0.14, t + 0.055); ruido(m, q, 'bandpass', 1250 * v, 0, 0.7, 1.2, t + 0.055, 0.0006, 0.035);
    ruido(m, s, 'bandpass', 2300 * v, 1300, 1.1, 0.2, t + 0.15, 0.03, 0.05); nota(m, q, 'triangle', 250, 130, 0.03, 0.8, t + 0.215, 0.0008, 0.05); ruido(m, q, 'bandpass', 1700 * v, 900, 0.7, 1.7, t + 0.215, 0.0005, 0.045);
    return modos(m, s, 1080 * v, FERRO, 0.17, t + 0.216);
  }];
  L['ferrolho-rifle'] = [[7, 1.4, 1, 0.75], 2, function (m, s, t) {               // sobe, puxa, empurra, desce: quatro tempos
    var v = R(0.96, 1.04);
    modos(m, s, 1500 * v, FERRO, 0.1, t); ruido(m, s, 'bandpass', 1900, 2900, 1.4, 0.13, t + 0.07, 0.05, 0.07); modos(m, s, 980 * v, FERRO, 0.15, t + 0.18); ruido(m, s, 'highpass', 1700, 0, 0.6, 0.2, t + 0.18, 0.0005, 0.02);
    ruido(m, s, 'bandpass', 2800, 1700, 1.4, 0.13, t + 0.34, 0.06, 0.07); modos(m, s, 1120 * v, FERRO, 0.14, t + 0.47);
    nota(m, sat(m, s, 2, 0.2), 'triangle', 280, 160, 0.03, 0.8, t + 0.58, 0.001, 0.05); return modos(m, s, 1380 * v, FERRO, 0.16, t + 0.58);
  }];
  L['tambor-abre'] = [[6, 1.7, 1, 0.3], 2, function (m, s, t) { modos(m, s, 2100, FERRO, 0.09, t); ruido(m, s, 'bandpass', 2600, 1700, 2, 0.12, t + 0.02, 0.02, 0.05); modos(m, s, 700, [[1, 1, 0.09], [2.3, 0.7, 0.07], [3.9, 0.4, 0.04]], 0.1, t + 0.09); return ruido(m, s, 'bandpass', 1400, 0, 0.8, 0.2, t + 0.09, 0.0006, 0.03); }];
  L['tambor-fecha'] = [[6, 1.8, 1, 0.3], 2, function (m, s, t) { var q = sat(m, s, 2.6, 0.3); for (var i = 0; i < 3; i++) modos(m, s, 2500 - i * 90, FERRO, 0.05, t + i * 0.022); nota(m, q, 'triangle', 330, 170, 0.03, 0.8, t + 0.075, 0.0006, 0.05); ruido(m, q, 'bandpass', 1900, 1000, 0.7, 1.5, t + 0.075, 0.0005, 0.035); return modos(m, s, 1010, FERRO, 0.17, t + 0.076); }];
  L['tambor-gira'] = [[5, 1.0, 1, 0.8], 1, function (m, s, t) { var x = t; for (var i = 0; i < 13; i++) { modos(m, s, 2450 * R(0.97, 1.03), FERRO, 0.1 * (1 - i * 0.045), x); x += 0.028 + i * i * 0.0006; } return x + 0.04; }];
  L['cano-abre'] = [[6, 1.6, 1, 0.45], 1, function (m, s, t) { modos(m, s, 1250, FERRO, 0.13, t); P.ranger(m, s, t + 0.04, 0.3, 0.2); modos(m, s, 430, CHAPA, 0.09, t + 0.22); return ruido(m, s, 'bandpass', 900, 0, 0.8, 0.25, t + 0.22, 0.001, 0.05); }];
  L['cano-fecha'] = [[7, 1.6, 1, 0.4], 2, function (m, s, t) { var q = sat(m, s, 2.8, 0.4); nota(m, q, 'triangle', 230, 110, 0.04, 0.9, t, 0.0008, 0.09); ruido(m, q, 'bandpass', 1300, 700, 0.6, 1.8, t, 0.0005, 0.05); modos(m, s, 470, CHAPA, 0.12, t); return modos(m, s, 1600, FERRO, 0.1, t + 0.04); }];
  L['corda-besta'] = [[6, 1.5, 1, 0.6], 1, function (m, s, t) { P.ranger(m, s, t, 0.4, 0.36); for (var i = 0; i < 6; i++) modos(m, s, 1700 + i * 60, FERRO, 0.04, t + 0.04 + i * 0.055); ruido(m, s, 'highpass', 1700, 0, 0.6, 0.35, t + 0.36, 0.0005, 0.03); return modos(m, s, 900, FERRO, 0.18, t + 0.36); }];
  // latão no chão duro: três quiques, cada um mais baixo e mais junto do outro
  L['capsula-cai'] = [[4, 1.3, 0, 0.5], 3, function (m, s, t) { var f = R(3000, 3900), x = t, v = 0.14, d = R(0.11, 0.15), i; for (i = 0; i < 4; i++) { modos(m, s, f * R(0.97, 1.03), [[1, 1, 0.07], [1.58, 0.7, 0.05], [2.34, 0.35, 0.03]], v, x); x += d; d *= 0.58; v *= 0.62; } return x + 0.08; }];
  L['cartucho-cai'] = [[4, 3.2, 0, 0.4], 2, function (m, s, t) { var x = t, v = 0.3, d = R(0.1, 0.13), i; for (i = 0; i < 3; i++) { ruido(m, s, 'bandpass', R(1300, 1700), 900, 2.2, v, x, 0.0006, 0.03); modos(m, s, R(2300, 2600), FERRO, v * 0.12, x); x += d; d *= 0.6; v *= 0.55; } return x + 0.05; }];

  // ── golpes ──────────────────────────────────────────────────────────────────────────────────
  L['golpe-corte'] = [[9, 1.3, 2, 0.42], 3, function (m, s, t) {                   // lâmina: entra rasgando antes do peso
    var q = sat(m, s, 2.6, 0.45), v = R(0.92, 1.08);
    ruido(m, s, 'bandpass', 4200 * v, 1900, 1.2, 0.5, t, 0.002, 0.05); nota(m, q, 'triangle', 290 * v, 140, 0.03, 0.5, t + 0.008, 0.001, 0.07); ruido(m, q, 'bandpass', 1300 * v, 700, 0.6, 1.9, t + 0.008, 0.0008, 0.06);
    graos(m, s, 5, t + 0.02, 0.06, 1800, 3400, 0.35); return ruido(m, s, 'bandpass', 2100 * v, 620, 1.8, 0.75, t + 0.035, 0.02, 0.2);
  }];
  L['golpe-soco'] = [[7, 1.3, 2, 0.28], 3, function (m, s, t) { var v = R(0.9, 1.1); baque(m, s, 210 * v, 760 * v, 0.42, t, 0.075); ruido(m, s, 'bandpass', 1700 * v, 900, 0.9, 0.32, t, 0.0008, 0.04); return pano(m, s, 1300, 800, 0.1, t + 0.02, 0.01, 0.09); }];
  // quem bate com força solta o ar: um "hf" curto, sem voz de ninguém
  L.esforco = [[1e9, 1.9, 1, 0.34], 3, function (m, s, t) { var v = R(0.93, 1.07); [[620, 0.5], [1350, 0.5], [2600, 0.24]].forEach(function (p) { ruido(m, s, 'bandpass', p[0] * v, p[0] * v * 0.78, 2.4, p[1], t, 0.018, 0.17); }); return nota(m, s, 'triangle', 142 * v, 104 * v, 0.1, 0.1, t + 0.01, 0.02, 0.11); }];

  // ── onde a bala bate ────────────────────────────────────────────────────────────────────────
  L['impacto-parede'] = [[10, 1.8, 1, 0.5], 3, function (m, s, t) { var v = R(0.88, 1.12); ruido(m, s, 'highpass', 2400, 0, 0.6, 0.4, t, 0.0004, 0.014); ruido(m, s, 'bandpass', 1900 * v, 850, 0.7, 0.8, t, 0.0005, 0.05); baque(m, s, 260, 900 * v, 0.2, t, 0.05); return graos(m, s, 14, t + 0.04, 0.3, 1500, 4300, 0.2); }];   // estala e esfarela
  L['impacto-agua'] = [[11, 0.93, 1, 0.55], 2, function (m, s, t) { ruido(m, s, 'bandpass', 2600, 700, 0.6, 0.7, t, 0.001, 0.09); nota(m, s, 'sine', 380, 900, 0.07, 0.3, t + 0.03, 0.008, 0.1); graos(m, s, 10, t + 0.09, 0.28, 2200, 5200, 0.13); return bolhas(m, s, 5, t + 0.05, 0.25, 420, 1000, 0.12); }];
  return L;
};
