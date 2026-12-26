// O lugar no ouvido: que espaço é este (campo, rua, sala, galpão ou túnel), como ele responde e o que se ouve nele.
//
//   Lugares.qual(x, y, z)       'campo' | 'rua' | 'sala' | 'galpao' | 'tunel'
//   Lugares.eco(c, lugar)       a resposta do lugar a um estalo, para o ConvolverNode de 20-som.js (null no campo)
//   Lugares.voz(lugar, hora, noite, rio)   o próximo bicho ou ruído do lugar, sorteado
//
// O eco é estéreo e nasce aqui, sem gravação: reflexões soltas (as paredes) e depois a cauda que escurece. No campo não
// há nenhum, e a mesa desliga o nó: não custa nada. Os sons do lugar são receitas no feitio de 16-sons-de-arma.js.
var Lugares = (function () {
  // reflexões [s, força], cauda (s), corte inicial e final do agudo (0..1 do filtro), quanto volta para a mesa
  var ECOS = {
    sala: { seg: 0.42, bate: [[0.006, 0.8], [0.011, 0.7], [0.017, 0.6], [0.026, 0.45], [0.038, 0.35]], cauda: 0.5, abre: 0.6, fecha: 0.2, volta: 0.3 },
    galpao: { seg: 1.35, bate: [[0.021, 0.6], [0.034, 0.7], [0.052, 0.5], [0.079, 0.5], [0.12, 0.35]], cauda: 0.55, abre: 0.55, fecha: 0.12, volta: 0.42 },
    tunel: { seg: 2.3, bate: [[0.013, 0.7], [0.027, 0.7], [0.041, 0.6], [0.083, 0.5], [0.16, 0.45], [0.31, 0.4]], cauda: 0.7, abre: 0.5, fecha: 0.07, volta: 0.62 },
    rua: { seg: 0.95, bate: [[0.047, 0.8], [0.071, 0.6], [0.118, 0.7], [0.173, 0.5], [0.262, 0.4], [0.39, 0.25]], cauda: 0.16, abre: 0.5, fecha: 0.16, volta: 0.24 },
  };
  function qual(x, y, z) {
    if (typeof Tunel !== 'undefined' && Tunel.coberto && Tunel.coberto(x, y + 1, z)) return 'tunel';
    if (typeof Construcoes !== 'undefined' && Construcoes.casaEm) {
      var A = Construcoes.casaEm(x, y + 1, z);
      if (A) return (A.pe || 1) > 1.2 || A.nx * A.nz >= 70 ? 'galpao' : 'sala';
      if (Construcoes.dentro(x, y + 1, z)) return typeof Base !== 'undefined' && Base.coberto(x, y + 1, z) ? 'sala' : 'rua';
    }
    var q = typeof Mundo !== 'undefined' ? Mundo.zona(x, z) : 0;
    return q === 3 || q === 4 ? 'rua' : 'campo';
  }
  /** Feito em 24 kHz e esticado para a taxa do contexto (o convolver só aceita a dele). */
  function eco(c, lugar) {
    var E = ECOS[lugar]; if (!E) return null;
    var T = 24000, n = Math.floor(E.seg * T), meio = new Float32Array(n + 1), b = c.createBuffer(2, Math.ceil(E.seg * c.sampleRate), c.sampleRate), k, i, j;
    for (k = 0; k < 2; k++) {
      var s = b.getChannelData(k), r = T / c.sampleRate, m = 0, seco = n / 60;
      for (i = 0; i < n; i++) {
        var u = i / n, corte = E.abre + (E.fecha - E.abre) * Math.sqrt(u);
        m += ((Math.random() * 2 - 1) * E.cauda * Math.exp(-6.9 * u) * Math.min(1, i / seco) - m) * corte;
        meio[i] = m;
      }
      for (j = 0; j < E.bate.length; j++) { // cada parede: um estalo de 2 ms, um pouco diferente em cada ouvido
        var o = Math.floor(E.bate[j][0] * (k ? 1.07 : 1) * T), v = E.bate[j][1] * (j % 2 === k ? 1 : 0.6);
        for (i = 0; i < 48 && o + i < n; i++) meio[o + i] += (Math.random() * 2 - 1) * v * (1 - i / 48);
      }
      for (i = 0; i < s.length; i++) { var x = i * r, a = Math.floor(x), f = x - a; s[i] = a < n ? meio[a] * (1 - f) + meio[a + 1] * f : 0; }
      meio.fill(0);
    }
    return b;
  }
  function volta(lugar) { return ECOS[lugar] ? ECOS[lugar].volta : 0; }

  // ── quem fala em cada lugar ──────────────────────────────────────────────────────────────
  // [som, peso, de que hora, até que hora] · a noite é 20 a 5
  var FALA = {
    campo: [['passaro', 3, 5, 19], ['bem-te-vi', 4, 5, 18.5], ['sabia', 5, 4.6, 8], ['sabia', 5, 16.5, 19.4], ['quero-quero', 2, 5, 20], ['cigarra', 4, 10, 18.6], ['coruja', 3, 19, 5], ['bacurau', 5, 18.8, 5.4], ['galho', 1.2, 0, 24]],
    rua: [['bem-te-vi', 2, 5, 18.5], ['pombo', 4, 6, 18], ['chapa', 3, 0, 24], ['janela-bate', 3, 0, 24], ['lata-rola', 2.5, 0, 24], ['coruja', 1.5, 19, 5], ['ranger', 1.5, 0, 24]],
    sala: [['ranger', 3, 0, 24], ['madeira-estala', 4, 0, 24], ['rato', 2.5, 0, 24], ['janela-bate', 1, 0, 24]],
    galpao: [['chapa', 4, 0, 24], ['pingo', 4, 0, 24], ['pombo', 2.5, 6, 18], ['rato', 1.5, 0, 24], ['ranger', 1.5, 0, 24]],
    tunel: [['pingo', 9, 0, 24], ['pedra-solta', 1.6, 0, 24], ['chapa', 0.5, 0, 24]],
  };
  // de quanto em quanto tempo: [mínimo, sorteio] em s
  var ESPERA = { campo: [7, 15], rua: [11, 20], sala: [12, 22], galpao: [7, 13], tunel: [1.6, 4.2] };
  var ultima = '';
  function sortear(lugar, hora) {
    var F = FALA[lugar] || FALA.campo, soma = 0, i, r, vale = [];
    for (i = 0; i < F.length; i++) { var a = F[i][2], b = F[i][3], cabe = a <= b ? hora >= a && hora < b : hora >= a || hora < b; vale[i] = cabe ? F[i][1] * (F[i][0] === ultima && lugar !== 'tunel' ? 0.25 : 1) : 0; soma += vale[i]; }
    r = Math.random() * soma;
    for (i = 0; i < F.length; i++) { r -= vale[i]; if (vale[i] > 0 && r <= 0) return (ultima = F[i][0]); }
    return '';
  }
  function espera(lugar) { var E = ESPERA[lugar] || ESPERA.campo; return E[0] + Math.random() * E[1]; }
  return { qual: qual, eco: eco, volta: volta, sortear: sortear, espera: espera, FALA: FALA, ECOS: ECOS };
})();

var SonsDoLugar = function (P) {
  var R = P.R, ruido = P.ruido, nota = P.nota, sat = P.sat, modos = P.modos, graos = P.graos, bolhas = P.bolhas, baque = P.baque, FERRO = P.FERRO, CHAPA = P.CHAPA, TABUA = P.TABUA;
  /** Assobio de ave: [[s, Hz], ...] ligados, com harmônicos e o eco da encosta. */
  function canto(m, s, t, pontos, vol, harm, eco) {
    var c = m.c, d = pontos[pontos.length - 1][0], k, i, h;
    for (k = 0; k < (eco ? 3 : 1); k++) for (h = 0; h < harm.length; h++) {
      var o = c.createOscillator(), g = c.createGain(), x = t + k * 0.21, v = vol * harm[h] * [1, 0.2, 0.09][k];
      o.frequency.setValueAtTime(pontos[0][1] * (h + 1), x); for (i = 1; i < pontos.length; i++) o.frequency.linearRampToValueAtTime(pontos[i][1] * (h + 1), x + pontos[i][0]);
      g.gain.setValueAtTime(0, x); g.gain.linearRampToValueAtTime(v, x + Math.min(0.018, d * 0.25)); g.gain.setValueAtTime(v, x + d * 0.7); g.gain.linearRampToValueAtTime(0, x + d);
      o.connect(g); g.connect(s); o.start(x); o.stop(x + d + 0.01);
    }
    return t + d;
  }
  var RICO = [1, 0.42, 0.2], LIMPO = [1, 0.1], LONGE = 1e9;
  return {
    // três notas que todo mundo no Brasil conhece: a do meio curta, a última desce
    'bem-te-vi': [[LONGE, 0.17, 0, 1.7, 'ambiente'], 2, function (m, s, t) {
      var v = R(0.95, 1.05), x = canto(m, s, t, [[0, 2050 * v], [0.05, 2750 * v], [0.15, 2900 * v], [0.2, 2350 * v]], 0.2, RICO, true) + 0.05;
      x = canto(m, s, x, [[0, 2300 * v], [0.05, 2650 * v], [0.1, 2350 * v]], 0.15, RICO, true) + 0.04; canto(m, s, x, [[0, 2500 * v], [0.06, 3250 * v], [0.17, 3050 * v], [0.38, 2000 * v]], 0.22, RICO, true); return x + 1; }],
    // sabiá-laranjeira: frases de flauta, macias, sem pressa
    'sabia': [[LONGE, 0.2, 0, 3.6, 'ambiente', 12000], 2, function (m, s, t) {
      var F = [1870, 2210, 1660, 2480, 1980, 2100, 1480], x = t, i, n = 6 + Math.floor(Math.random() * 3);
      for (i = 0; i < n; i++) { var f = F[(i * 3 + Math.floor(R(0, 2))) % F.length] * R(0.98, 1.02), d = R(0.16, 0.34); canto(m, s, x, [[0, f * R(0.86, 1.1)], [d * 0.3, f], [d * 0.75, f * R(0.97, 1.04)], [d, f * R(0.84, 1.08)]], 0.2, LIMPO, true); x += d + R(0.04, 0.12); }
      return x + 0.5; }],
    'quero-quero': [[LONGE, 0.16, 0, 1.6, 'ambiente'], 1, function (m, s, t) {
      var x = t, i, n = 5 + Math.floor(Math.random() * 3); for (i = 0; i < n; i++) { var v = R(0.96, 1.04); canto(m, s, x, [[0, 1500 * v], [0.03, 2550 * v], [0.09, 2700 * v], [0.13, 1700 * v]], 0.16, [1, 0.7, 0.5, 0.3], true); x += i % 2 ? 0.24 : 0.15; } return x + 0.5; }],
    // bacurau: "curi-an-go", a noite inteira, sempre igual
    'bacurau': [[LONGE, 0.18, 0, 2.6, 'ambiente', 12000], 1, function (m, s, t) {
      for (var i = 0; i < 2; i++) { var x = t + i * 1.15; canto(m, s, x, [[0, 1050], [0.06, 1350], [0.1, 1100]], 0.12, LIMPO, true); canto(m, s, x + 0.12, [[0, 1150], [0.1, 1980], [0.22, 1850], [0.36, 1180]], 0.22, LIMPO, true); canto(m, s, x + 0.5, [[0, 1150], [0.12, 980]], 0.08, LIMPO, true); } return t + 2.4; }],
    'pombo': [[LONGE, 0.18, 0, 1.7, 'ambiente', 12000], 2, function (m, s, t) { var x = t, i; for (i = 0; i < 3; i++) { var d = i === 1 ? 0.42 : 0.2, f = R(395, 425); canto(m, s, x, [[0, f * 0.9], [d * 0.3, f * 1.12], [d, f * 0.92]], 0.24, [1, 0.5, 0.24, 0.1], false); ruido(m, s, 'bandpass', 900, 0, 2, 0.05, x, d * 0.3, d * 0.6); x += d + 0.11; } return x + 0.1; }],
    'galho': [[14, 0.4, 0, 1.1, 'ambiente', 16000], 2, function (m, s, t) { P.ranger(m, s, t, 0.26, R(0.5, 0.8)); return ruido(m, s, 'bandpass', 3100, 2200, 0.6, 0.12, t, 0.35, 0.5); }],
    'janela-bate': [[20, 0.5, 0, 0.9, 'ambiente', 16000], 2, function (m, s, t) { P.ranger(m, s, t, 0.13, 0.22); var x = t + 0.26; modos(m, s, R(270, 330), TABUA, 0.2, x); ruido(m, s, 'bandpass', 1300, 700, 0.7, 0.4, x, 0.001, 0.05); graos(m, s, 4, x, 0.05, 2600, 4200, 0.12); modos(m, s, R(270, 330), TABUA, 0.08, x + 0.19); return x + 0.45; }],
    'lata-rola': [[20, 0.45, 0, 1.6, 'ambiente', 16000], 2, function (m, s, t) { var x = t, i, d = 0.07; for (i = 0; i < 13; i++) { modos(m, s, R(900, 1250), CHAPA, 0.1 * R(0.4, 1) * (1 - i / 16), x); x += d * R(0.7, 1.4); d *= 1.07; } return x + 0.15; }],
    'madeira-estala': [[12, 1.0, 0, 0.6, 'ambiente', 16000], 3, function (m, s, t) { var x = t, i, n = 1 + Math.floor(Math.random() * 3); for (i = 0; i < n; i++) { ruido(m, s, 'bandpass', R(1500, 2400), 0, 2, 0.35, x, 0.0004, 0.014); modos(m, s, R(330, 480), TABUA, 0.16, x); x += R(0.06, 0.19); } return x + 0.1; }],
    'rato': [[10, 1.4, 0, 1.1, 'ambiente'], 2, function (m, s, t) { var x = t, i; for (i = 0; i < 22; i++) { ruido(m, s, 'bandpass', R(2600, 4200), 0, 2.5, R(0.08, 0.2), x, 0.0004, 0.01); x += R(0.02, 0.045); } if (Math.random() < 0.6) canto(m, s, x + 0.05, [[0, 4300], [0.04, 5400], [0.09, 4600]], 0.05, [1], false); return x + 0.2; }],
    // a gota que cai na poça: um "ploc" que sobe. O túnel é que faz o resto
    'pingo': [[16, 1.1, 0, 0.35, 'ambiente', 16000], 4, function (m, s, t) { var f = R(680, 1250); ruido(m, s, 'bandpass', 3200, 0, 1.5, 0.1, t, 0.0004, 0.008); nota(m, s, 'sine', f, f * 1.7, 0.05, 0.3, t + 0.004, 0.003, 0.09); return nota(m, s, 'sine', f * 1.5, f * 2.3, 0.04, 0.12, t + 0.06, 0.003, 0.05); }],
    'pedra-solta': [[22, 0.85, 0, 1.4, 'ambiente', 16000], 2, function (m, s, t) { var x = t, i, d = 0.2, v = 0.35; for (i = 0; i < 6; i++) { ruido(m, s, 'bandpass', R(900, 1700), 600, 1.4, v, x, 0.0005, 0.035); modos(m, s, R(700, 1100), TABUA, v * 0.3, x); x += d; d *= R(0.65, 0.95); v *= 0.75; } return graos(m, s, 9, t + 0.1, 0.8, 1500, 3800, 0.08); }],
    // chão de ladrilho e cimento, por dentro: seco, com areia embaixo da sola
    'passo-piso': [[5, 2.6, 0, 0.3], 3, function (m, s, t) { var v = R(0.9, 1.1); ruido(m, s, 'bandpass', 1650 * v, 950, 0.8, 0.32, t, 0.0006, 0.028); nota(m, s, 'triangle', 410 * v, 240, 0.02, 0.12, t, 0.001, 0.03); graos(m, s, 4, t + 0.012, 0.07, 2600, 5600, 0.09); return ruido(m, s, 'bandpass', 2500 * v, 1500, 0.8, 0.16, t + 0.062, 0.003, 0.035); }],
    // água correndo entre pedras: volta no tempo, toca enquanto o rio está perto
    'laco-rio': [null, 0, function (m, s, t, d) {
      for (var x = t; x < t + d; x += R(0.012, 0.035)) { var f = R(380, 1500), k = R(0.03, 0.09); nota(m, s, 'sine', f, f * R(1.15, 1.7), k, R(0.02, 0.085), x, 0.006, k * 1.3); }
      for (var y = t; y < t + d - 0.6; y += R(0.25, 0.6)) ruido(m, s, 'bandpass', R(900, 2200), 0, 0.8, R(0.03, 0.09), y, 0.2, 0.5); }],
  };
};
