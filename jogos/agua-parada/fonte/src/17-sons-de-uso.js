// O que se come, bebe e usa, no ouvido: cada item de 15-coisas-na-mao.js com o som do que ele é, no instante em que a mão faz.
// `tempo(id, gesto)` devolve [[fração do gesto, som, volume, tom], ...]; quem toca é 50-jogador.js, andando com o gesto.
// As receitas seguem o feitio de 16-sons-de-arma.js.
var SonsDeUso = function (P) {
  var R = P.R, ruido = P.ruido, nota = P.nota, modos = P.modos, graos = P.graos, bolhas = P.bolhas, baque = P.baque, pano = P.pano, FERRO = P.FERRO, TABUA = P.TABUA;
  var LATA = [[1, 0.8, 0.09], [1.63, 1, 0.12], [2.41, 0.7, 0.08], [3.77, 0.45, 0.05]], LOUCA = [[1, 1, 0.16], [2.76, 0.6, 0.1], [4.9, 0.3, 0.05]], PERTO = 1e9;
  function f(v, seg, taxa) { return [PERTO, v, 2, seg, undefined, taxa]; }
  /** Raspa em `n` trancos: metal ou louça contra metal. */
  function raspa(m, s, t, d, fa, fb, q, vol) { for (var i = 0, n = Math.round(d / 0.018); i < n; i++) ruido(m, s, 'bandpass', (fa + (fb - fa) * i / n) * R(0.94, 1.06), 0, q, vol * R(0.4, 1) * Math.sin(Math.PI * (i + 0.5) / n), t + i * 0.018, 0.002, 0.022); return t + d + 0.03; }
  function boca(m, s, t, n, passo, vol, agudo) { for (var i = 0; i < n; i++) { var x = t + i * passo * R(0.92, 1.08), v = vol * (1 - i * 0.14); ruido(m, s, 'bandpass', R(520, 680), 420, 1.4, v, x, 0.018, 0.07); graos(m, s, 4, x, 0.05, 900, 2200 + agudo, v * 0.6); ruido(m, s, 'bandpass', R(1500, 1900), 1100, 2.4, v * 0.35, x + 0.07, 0.008, 0.035); } return t + n * passo + 0.06; }
  return {
    'colher-lata': [f(1.5, 0.45), 3, function (m, s, t) { modos(m, s, R(1150, 1350), LATA, 0.07, t); raspa(m, s, t + 0.03, 0.22, 2300, 3300, 5, 0.3); return modos(m, s, R(1500, 1750), LATA, 0.06, t + 0.29); }],
    'colher-prato': [f(1.7, 0.5), 3, function (m, s, t) { modos(m, s, R(1850, 2100), LOUCA, 0.07, t); raspa(m, s, t + 0.04, 0.16, 3000, 3900, 6, 0.2); return modos(m, s, R(2000, 2300), LOUCA, 0.05, t + 0.24); }],
    'mastiga': [f(2.1, 0.85, 16000), 3, function (m, s, t) { return boca(m, s, t, 3, 0.235, 0.55, 0); }],
    'crocante': [f(1.1, 0.75), 3, function (m, s, t) { ruido(m, s, 'highpass', 1900, 0, 0.7, 0.5, t, 0.0005, 0.02); graos(m, s, 26, t, 0.09, 1500, 5200, 0.75); for (var i = 1; i < 4; i++) { graos(m, s, 15 - i * 3, t + i * 0.185, 0.07, 1200, 4200, 0.5 - i * 0.1); ruido(m, s, 'bandpass', 620, 460, 1.2, 0.3, t + i * 0.185 + 0.05, 0.015, 0.06); } return t + 0.7; }],
    'dentada': [f(1.2, 0.5, 16000), 3, function (m, s, t) { ruido(m, s, 'bandpass', 900, 1500, 1.3, 0.35, t, 0.05, 0.05); graos(m, s, 9, t + 0.05, 0.1, 700, 2300, 0.8); ruido(m, s, 'bandpass', 1500, 700, 0.8, 0.5, t + 0.13, 0.002, 0.06); return ruido(m, s, 'bandpass', 600, 430, 1.4, 0.4, t + 0.25, 0.02, 0.1); }],   // puxa com o dente até soltar
    'fruta': [f(1.2, 0.6, 16000), 3, function (m, s, t) { graos(m, s, 7, t, 0.05, 900, 2600, 0.55); ruido(m, s, 'bandpass', 1300, 620, 1.1, 0.6, t + 0.02, 0.01, 0.12); bolhas(m, s, 5, t + 0.05, 0.16, 480, 1100, 0.16); ruido(m, s, 'bandpass', 1900, 2600, 2.6, 0.24, t + 0.24, 0.07, 0.06); return bolhas(m, s, 2, t + 0.3, 0.08, 600, 1000, 0.1); }],   // o caldo escorre e se chupa
    'sorve': [f(1.2, 0.6, 16000), 2, function (m, s, t) { for (var i = 0; i < 9; i++) ruido(m, s, 'bandpass', 1250 + i * 130, 0, 3, R(0.22, 0.42), t + i * 0.03, 0.01, 0.035); bolhas(m, s, 4, t + 0.05, 0.22, 520, 1200, 0.1); nota(m, s, 'sine', 320, 600, 0.07, 0.2, t + 0.38, 0.012, 0.09); return ruido(m, s, 'bandpass', 700, 980, 3, 0.3, t + 0.38, 0.015, 0.08); }],
    'pacote': [f(1.3, 0.5), 3, function (m, s, t) { graos(m, s, 30, t, 0.32, 2400, 7200, 0.42); ruido(m, s, 'highpass', 3800, 0, 0.5, 0.1, t, 0.08, 0.2); return graos(m, s, 9, t + 0.3, 0.1, 1800, 5200, 0.3); }],
    'tampa': [f(2.2, 0.5), 2, function (m, s, t) { for (var i = 0; i < 7; i++) ruido(m, s, 'bandpass', 1900 + i * 90, 0, 3.5, i ? 0.24 : 0.5, t + i * 0.042, 0.0008, 0.018); nota(m, s, 'sine', 620, 1050, 0.03, 0.14, t + 0.32, 0.002, 0.05); return ruido(m, s, 'bandpass', 1500, 2600, 1, 0.12, t + 0.32, 0.01, 0.08); }],   // o lacre estala, a rosca anda, e abre
    'gole': [f(1.95, 0.42, 16000), 4, function (m, s, t) { var v = R(0.92, 1.1); nota(m, s, 'sine', 300 * v, 610 * v, 0.07, 0.24, t, 0.012, 0.1); ruido(m, s, 'bandpass', 720, 1080, 3, 0.45, t, 0.015, 0.09); nota(m, s, 'sine', 210 * v, 330 * v, 0.05, 0.12, t + 0.1, 0.01, 0.07); return bolhas(m, s, 4, t + 0.12, 0.14, 480, 980, 0.13); }],   // a goela e a bolha que sobe na garrafa
    'alivio': [f(1.1, 0.75, 16000), 2, function (m, s, t) { [[700, 0.36], [1500, 0.4], [2700, 0.2]].forEach(function (p) { ruido(m, s, 'bandpass', p[0] * R(0.96, 1.04), p[0] * 0.8, 2.2, p[1], t, 0.06, 0.55); }); return t + 0.62; }],
    'cartela': [f(1.5, 0.35), 2, function (m, s, t) { ruido(m, s, 'bandpass', 2600, 1700, 1.6, 0.4, t, 0.02, 0.03); ruido(m, s, 'highpass', 2200, 0, 0.8, 0.7, t + 0.06, 0.0004, 0.014); modos(m, s, 1500, [[1, 1, 0.02], [2.2, 0.6, 0.015]], 0.24, t + 0.06); return graos(m, s, 9, t + 0.07, 0.13, 3000, 6800, 0.3); }],   // o plástico cede e o alumínio rasga
    'injetor': [f(1.4, 0.7), 1, function (m, s, t) { modos(m, s, 1700, FERRO, 0.18, t); baque(m, s, 330, 1300, 0.22, t, 0.05); ruido(m, s, 'bandpass', 4200, 5600, 1.4, 0.24, t + 0.02, 0.02, 0.36); return modos(m, s, 2300, FERRO, 0.09, t + 0.42); }],
    'pano-rasga': [f(1.1, 0.5), 2, function (m, s, t) { for (var i = 0; i < 30; i++) ruido(m, s, 'bandpass', 1500 + i * 70, 0, 1.2, R(0.18, 0.4), t + i * 0.0105, 0.0004, 0.015); return pano(m, s, 1300, 900, 0.15, t + 0.33, 0.02, 0.08); }],
    'pano-enrola': [f(1.4, 0.5), 3, function (m, s, t) { pano(m, s, R(900, 1200), 1900, 0.24, t, 0.09, 0.12); return pano(m, s, 1900, 1100, 0.2, t + 0.19, 0.06, 0.12); }],
    'pano-aperta': [f(1.4, 0.4), 2, function (m, s, t) { pano(m, s, 1000, 2300, 0.26, t, 0.1, 0.05); ruido(m, s, 'bandpass', 760, 480, 1, 0.4, t + 0.15, 0.003, 0.06); return P.ranger(m, s, t + 0.08, 0.08, 0.12); }],
    'pomada': [f(1.3, 0.55, 16000), 2, function (m, s, t) { ruido(m, s, 'bandpass', 900, 1500, 1.8, 0.4, t, 0.08, 0.12); bolhas(m, s, 4, t + 0.03, 0.15, 500, 1000, 0.1); return ruido(m, s, 'bandpass', 1500, 850, 1.8, 0.36, t + 0.24, 0.08, 0.14); }],
    'tala': [f(1.3, 0.3), 1, function (m, s, t) { modos(m, s, 420, TABUA, 0.22, t); return modos(m, s, 520, TABUA, 0.16, t + 0.1); }],
  };
};
SonsDeUso.tempo = (function () {
  var cache = Object.create(null);
  /** A pauta do item. `gesto` só vale para o que não está na tabela das coisas. */
  function pauta(id, gesto) {
    var I = Coisas.item(id), F = I ? I.forma : '', modo = I ? I.modo : gesto, C = Coisas.CAMINHO[modo], S = C ? C.passo : [], L = [], i, p;
    if (modo === 'colher') for (i = 0; i < S.length; i++) { p = S[i]; L.push([p, F === 'lata' || F === 'sardinha' ? 'colher-lata' : 'colher-prato', 0.8, F === 'sardinha' ? 1.15 : F === 'tigela' ? 0.85 : 1], [p + 0.16, id === 'sopa-quente' ? 'sorve' : 'mastiga', 0.8, 1]); }
    else if (modo === 'beliscar') for (i = 0; i < S.length; i++) { p = S[i]; L.push([Math.max(0.01, p - 0.06), 'pacote', 0.7, 1], [p + 0.17, 'crocante', 0.9, 1]); }
    else if (modo === 'comer') { for (i = 0; i < S.length; i++) L.push([S[i] - 0.03, F === 'manga' ? 'fruta' : 'dentada', 0.9, F === 'tijolo' ? 1.15 : F === 'raiz' ? 1.25 : 1]); L.push([0.44, 'mastiga', 0.7, F === 'manga' ? 0.9 : 1], [0.73, 'mastiga', 0.6, 1]); }
    else if (modo === 'beber') { if (I && I.tampa) L.push([0.03, 'tampa', 0.8, F === 'vidro' ? 1.25 : 1]); for (i = 0; i < S.length; i++) L.push([S[i], 'gole', 0.9, F === 'coco' ? 0.88 : F === 'vidro' ? 1.2 : 1]); if (F !== 'vidro') L.push([0.87, 'alivio', 0.6, 1]); }
    else if (modo === 'engolir') L.push([0.27, 'cartela', 0.9, 1], [0.62, 'gole', 0.55, 1.2]);
    else if (modo === 'injetar') L.push([0.1, 'tampa', 0.5, 1.5], [0.42, 'injetor', 1, 1], [0.6, 'respiracao', 0.6, 1.15]);
    else if (modo === 'enfaixar') {
      if (F === 'pote') L.push([0.03, 'tampa', 0.7, 0.8], [0.24, 'pomada', 0.9, 1], [0.5, 'pomada', 0.9, 0.95], [0.75, 'pomada', 0.8, 1.05]);
      else { L.push(I && I.tala ? [0.03, 'tala', 0.9, 1] : [0.03, 'pano-rasga', 0.8, 1], [0.28, 'pano-enrola', 0.9, 1], [0.48, 'pano-enrola', 0.9, 1.06], [0.67, 'pano-enrola', 0.9, 0.95], [0.85, 'pano-aperta', 1, 1]); }
    }
    return L;
  }
  return function (id, gesto) { var k = id + '|' + gesto; return cache[k] || (cache[k] = pauta(id, gesto)); };
})();
/** O som curto de quem usa sem mostrar: a mochila aberta, o carro, a arma na mira. */
SonsDeUso.curto = function (id, tipo) { var L = SonsDeUso.tempo(id, tipo === 'beber' ? 'beber' : tipo === 'curar' ? 'enfaixar' : 'comer'), i; if (tipo === 'beber') return 'gole'; for (i = 0; i < L.length; i++) if (i || L.length < 2) return L[i][1]; return 'pegar'; };
