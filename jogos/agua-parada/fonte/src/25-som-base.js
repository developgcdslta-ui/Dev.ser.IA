// Sons da base: obra, batida nas peças, estruturas, fabricação, árvore e a horda ao longe. Só receitas, no feitio de
// 21-som-receitas.js: fn(m, s, t) → fim, registradas com `Som.registrar(nome, ficha, variantes)`.
//
// Cada material responde a seu modo, e é isso que diz de olhos fechados onde estão batendo:
//   madeira  oca e curta: nota grave abafada, corpo de 180 a 420 Hz e o estalo da fibra
//   metal    chapa que canta: parciais desafinados (1 · 1,47 · 2,09 · 2,76 · 3,9) por meio segundo
//   tijolo   seco e sem nota: baque curto e farelo que escorre
//   arame    a mola estica e volta: vibração de 90 a 40 Hz com harmônicos finos e os elos tinindo
//
// FOGUEIRA E GERADOR são contínuos sem laço, como a chuva de 24-som-clima: um trecho de 3 s que entra e sai macio.
// Quem toca repete a cada 2,3 s enquanto estiver aceso, com { tom: 0,96 a 1,04 }: Som.tocar('gerador', 1, x, z, op).
(function () {
  function R(a, b) { return a + Math.random() * (b - a); }
  /** Ruído filtrado de f0 a f1: sobe em `at`, cai a -60 dB em `t60`. */
  function ruido(m, s, tipo, f0, f1, q, vol, t, at, t60) {
    var c = m.c, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    b.buffer = m.branco; b.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + at + t60 * 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(vol * 0.001, t + at + t60); g.gain.linearRampToValueAtTime(0, t + at + t60 + 0.004);
    b.connect(f); f.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + at + t60 + 0.01);
    return t + at + t60 + 0.005;
  }
  function nota(m, s, tipo, f0, f1, vol, t, at, t60) {
    var c = m.c, o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + at + t60 * 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(vol * 0.001, t + at + t60); g.gain.linearRampToValueAtTime(0, t + at + t60 + 0.004);
    o.connect(g); g.connect(s); o.start(t); o.stop(t + at + t60 + 0.01);
    return t + at + t60 + 0.005;
  }
  /** Ruído parado com começo e fim em rampa: a base dos contínuos. */
  function manta(m, s, tipo, f, q, vol, t, d, borda) {
    var c = m.c, b = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain();
    b.buffer = m.branco; b.loop = true; k.type = tipo; k.frequency.value = f; k.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + borda); g.gain.setValueAtTime(vol, t + d - borda); g.gain.linearRampToValueAtTime(0, t + d);
    b.connect(k); k.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + d + 0.01);
    return g;
  }
  var CURVA = new Float32Array(257); for (var ic = 0; ic < 257; ic++) CURVA[ic] = Math.tanh(2.8 * (ic / 128 - 1));
  function suja(m, s, vol) { var w = m.c.createWaveShaper(), g = m.c.createGain(); w.curve = CURVA; g.gain.value = vol; w.connect(g); g.connect(s); return w; }   // o peso que o celular consegue tocar

  // ── os quatro materiais ──────────────────────────────────────────────────────────────────
  function madeira(m, s, t, f, v, t60) {
    var q = suja(m, s, 0.55 * v), k = R(0.93, 1.07);
    nota(m, q, 'triangle', f * k, f * 0.7 * k, 0.9, t, 0.001, t60 * 0.8);
    nota(m, s, 'sine', f * 2.3 * k, 0, 0.18 * v, t, 0.001, t60 * 0.6); nota(m, s, 'sine', f * 3.9 * k, 0, 0.2 * v, t, 0.001, t60 * 0.5); nota(m, s, 'sine', f * 6.2 * k, 0, 0.13 * v, t, 0.001, t60 * 0.35);
    ruido(m, q, 'bandpass', f * 5.2, f * 3, 0.9, 1.9, t, 0.001, t60 * 0.5);
    return ruido(m, s, 'bandpass', R(2200, 3000), 1400, 1.2, 0.5 * v, t, 0.0005, 0.045);
  }
  var CHAPA = [1, 1.47, 2.09, 2.76, 3.91];
  function metal(m, s, t, f, v, t60) {
    var i, k = R(0.95, 1.05), fim = t;
    for (i = 0; i < 5; i++) fim = Math.max(fim, nota(m, s, i ? 'sine' : 'triangle', f * CHAPA[i] * k * R(0.985, 1.015), 0, v * 0.3 / (1 + i * 0.7), t, 0.001, t60 / (1 + i * 0.35)));
    ruido(m, suja(m, s, 0.4 * v), 'bandpass', 900, 480, 0.8, 1.6, t, 0.001, 0.09);
    ruido(m, s, 'bandpass', R(3200, 4200), 2500, 1.5, 0.35 * v, t, 0.0005, 0.03);
    return fim;
  }
  function pedra(m, s, t, v) {
    var q = suja(m, s, 0.6 * v), i;
    nota(m, q, 'triangle', R(150, 180), 70, 0.8, t, 0.001, 0.12); ruido(m, q, 'bandpass', R(700, 900), 420, 0.7, 1.7, t, 0.001, 0.1);
    for (i = 0; i < 7; i++) ruido(m, s, 'bandpass', R(1500, 3600), 0, 2.5, v * R(0.06, 0.18), t + 0.05 + i * R(0.018, 0.04), 0.001, R(0.012, 0.035));
    return t + 0.4;
  }
  function mola(m, s, t, v) {
    var c = m.c, o = c.createOscillator(), l = c.createOscillator(), gl = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(), i, d = R(0.5, 0.62);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(R(150, 170), t); o.frequency.exponentialRampToValueAtTime(R(96, 108), t + d);
    l.frequency.setValueAtTime(34, t); l.frequency.exponentialRampToValueAtTime(13, t + d); gl.gain.value = 26; l.connect(gl); gl.connect(o.frequency);
    f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(1900, t); f.frequency.exponentialRampToValueAtTime(850, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.005);
    o.connect(f); f.connect(g); g.connect(s); o.start(t); l.start(t); o.stop(t + d + 0.01); l.stop(t + d + 0.01);
    for (i = 0; i < 9; i++) { var h = R(2300, 5200); nota(m, s, 'sine', h, h * 0.985, v * R(0.02, 0.07), t + i * R(0.012, 0.045), 0.0008, R(0.04, 0.11)); }
    ruido(m, s, 'bandpass', 1300, 800, 0.8, 0.45 * v, t, 0.001, 0.07);
    return t + d + 0.01;
  }
  function estalos(m, s, n, t, dur, fa, fb, vol) { for (var i = 0; i < n; i++) { var x = t + Math.pow(Math.random(), 1.4) * dur, f = R(fa, fb); ruido(m, s, 'bandpass', f, f * 0.7, 2, vol * R(0.3, 1), x, 0.0005, R(0.012, 0.05)); } return t + dur + 0.06; }
  /** Rangido: madeira sob esforço, pulsos que apertam até soltar. */
  function range(m, s, t, d, f0, f1, vol) {
    var c = m.c, o = c.createOscillator(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), g = c.createGain(), g2 = c.createGain(), i, n = 7;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); for (i = 1; i <= n; i++) o.frequency.linearRampToValueAtTime((f0 + (f1 - f0) * i / n) * R(0.88, 1.14), t + d * i / n);
    a.type = b.type = 'bandpass'; a.frequency.value = R(560, 680); a.Q.value = 5; b.frequency.value = R(1300, 1600); b.Q.value = 6; g2.gain.value = 0.6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + d * 0.6); g.gain.linearRampToValueAtTime(vol * 0.7, t + d * 0.9); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(a); o.connect(b); b.connect(g2); a.connect(g); g2.connect(g); g.connect(s); o.start(t); o.stop(t + d + 0.01);
    return t + d;
  }
  function martelo(m, s, t, v) { nota(m, s, 'triangle', R(1050, 1180), 0, 0.12 * v, t, 0.0006, 0.09); nota(m, s, 'sine', R(2500, 2800), 0, 0.09 * v, t, 0.0005, 0.06); return madeira(m, s, t, R(205, 240), v, 0.14); }
  function pano(m, s, fa, fb, vol, t, at, t60) { return ruido(m, s, 'bandpass', fa, fb, 0.7, vol, t, at, t60); }
  function bolha(m, s, f, vol, t) { return nota(m, s, 'sine', f, f * R(1.6, 2.1), vol, t, 0.004, R(0.05, 0.09)); }
  /** Voz de longe: glote rouca por dois formantes, com a encosta devolvendo. */
  function grito(m, s, t, d, f, vol) {
    var c = m.c, o = c.createOscillator(), l = c.createOscillator(), gl = c.createGain(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), g = c.createGain(), gb = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.7, t); o.frequency.linearRampToValueAtTime(f, t + d * 0.25); o.frequency.linearRampToValueAtTime(f * 0.93, t + d * 0.7); o.frequency.linearRampToValueAtTime(f * 0.6, t + d);
    l.frequency.value = R(17, 25); gl.gain.value = f * 0.07; l.connect(gl); gl.connect(o.frequency);
    a.type = b.type = 'bandpass'; a.frequency.value = R(640, 820); a.Q.value = 3; b.frequency.value = R(1150, 1450); b.Q.value = 5; gb.gain.value = 0.7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + d * 0.22); g.gain.linearRampToValueAtTime(vol * 0.75, t + d * 0.65); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(a); o.connect(b); b.connect(gb); a.connect(g); gb.connect(g); g.connect(s); o.start(t); l.start(t); o.stop(t + d + 0.01); l.stop(t + d + 0.01);
    return t + d;
  }

  var D = 3.05, B = 0.72;                                 // contínuos: a mesma emenda da chuva
  // nome: [ficha [alcance, volume, prioridade, duração, barramento, taxa], variantes, receita]
  var L = {
    'obra-coloca': [[12, 0.7, 2, 0.75], 2, function (m, s, t) { pano(m, s, 700, 420, 0.25, t, 0.01, 0.08); martelo(m, s, t + 0.1, 0.8); martelo(m, s, t + 0.29, 0.95); return martelo(m, s, t + 0.47, 1.1) + 0.1; }],
    'obra-desmonta': [[12, 0.75, 2, 0.9], 2, function (m, s, t) { range(m, s, t, 0.34, 70, 150, 0.7); estalos(m, s, 5, t + 0.26, 0.12, 900, 2600, 0.8); madeira(m, s, t + 0.4, 190, 0.9, 0.16); nota(m, s, 'triangle', 1900, 1700, 0.12, t + 0.5, 0.001, 0.12); return madeira(m, s, t + 0.62, 150, 0.7, 0.18) + 0.12; }],
    'obra-conserta': [[12, 0.7, 2, 0.75], 2, function (m, s, t) { martelo(m, s, t, 0.8); martelo(m, s, t + 0.16, 0.85); martelo(m, s, t + 0.32, 0.95); return nota(m, s, 'triangle', 660, 640, 0.1, t + 0.48, 0.002, 0.16); }],
    'obra-negado': [[1e9, 1, 2, 0.3, 'ui'], 1, function (m, s, t) { var q = suja(m, s, 0.3); nota(m, q, 'sawtooth', 415, 392, 0.8, t, 0.003, 0.1); return nota(m, q, 'sawtooth', 311, 294, 0.8, t + 0.11, 0.003, 0.14); }],
    'obra-cai': [[20, 0.7, 3, 1.3, undefined, 16000], 2, function (m, s, t) { var i; range(m, s, t, 0.2, 110, 60, 0.5); for (i = 0; i < 5; i++) { madeira(m, s, t + 0.14 + i * R(0.07, 0.12), R(105, 190), R(0.6, 1) * (1 - i * 0.1), 0.2); if (i < 3) pedra(m, s, t + 0.18 + i * R(0.1, 0.15), 0.55); } return pano(m, s, 900, 350, 0.4, t + 0.22, 0.06, 0.8); }],   // poeira que assenta
    'bate-madeira': [[15, 1.25, 2, 0.5], 3, function (m, s, t) { madeira(m, s, t, R(112, 132), 1.15, 0.24); estalos(m, s, 3, t + 0.02, 0.09, 1200, 3000, 0.35); return madeira(m, s, t + R(0.035, 0.06), R(165, 200), 0.4, 0.14); }],
    'bate-metal': [[19, 1.2, 2, 0.8, undefined, 16000], 2, function (m, s, t) { nota(m, suja(m, s, 0.4), 'triangle', 120, 70, 0.9, t, 0.001, 0.16); return metal(m, s, t, R(205, 240), 1, 0.7); }],
    'bate-tijolo': [[12, 1.2, 2, 0.45], 2, function (m, s, t) { return pedra(m, s, t, 1.05); }],
    'bate-arame': [[14, 1.1, 2, 0.65], 2, function (m, s, t) { return mola(m, s, t, 1); }],
    'quebra-madeira': [[24, 0.85, 3, 1.1, undefined, 16000], 2, function (m, s, t) { var i; madeira(m, s, t, 98, 1.25, 0.3); estalos(m, s, 16, t, 0.3, 800, 3400, 0.9); for (i = 0; i < 4; i++) madeira(m, s, t + 0.22 + i * R(0.09, 0.15), R(170, 300), 0.6 - i * 0.1, 0.13); return pano(m, s, 700, 300, 0.25, t + 0.1, 0.05, 0.7); }],
    'quebra-metal': [[28, 0.9, 3, 1.5, undefined, 12000], 2, function (m, s, t) { range(m, s, t, 0.26, 160, 340, 0.6); metal(m, s, t + 0.2, 150, 1.1, 0.95); metal(m, s, t + 0.4, 262, 0.7, 0.5); return Math.max(metal(m, s, t + 0.62, 205, 0.5, 0.6), t + 1.3); }],
    'fogueira': [[7, 0.95, 1, 3.1, 'ambiente', 16000], 2, function (m, s, t) { var i, x, v; manta(m, s, 'bandpass', 620, 0.5, 0.1, t, D, B); manta(m, s, 'bandpass', 1700, 0.5, 0.05, t, D, B); for (i = 0; i < 26; i++) { x = B * 0.4 + Math.random() * (D - B); v = Math.min(1, Math.min(x, D - x) / B); ruido(m, s, 'bandpass', R(900, 5200), 0, 2, v * (i % 6 ? R(0.1, 0.35) : R(0.7, 1.1)), t + x, 0.0005, R(0.006, 0.03)); } return t + D; }],
    'gerador': [[13, 0.34, 1, 3.1, 'ambiente', 12000], 1, function (m, s, t) { // dois tempos: 27 explosões por segundo, a lataria tremendo junto
      var c = m.c, g = c.createGain(), q = suja(m, g, 0.42), am = c.createGain(), l = c.createOscillator(), gl = c.createGain(), f = c.createBiquadFilter();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + B); g.gain.setValueAtTime(1, t + D - B); g.gain.linearRampToValueAtTime(0, t + D); g.connect(s);
      [[54, 0.5], [108, 0.45], [217, 0.3], [433, 0.16]].forEach(function (p) { var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = p[0] * R(0.997, 1.003); var k = c.createGain(); k.gain.value = p[1]; o.connect(k); k.connect(am); o.start(t); o.stop(t + D + 0.01); });
      am.gain.value = 0.6; l.type = 'sawtooth'; l.frequency.value = 27; gl.gain.value = 0.4; l.connect(gl); gl.connect(am.gain); l.start(t); l.stop(t + D + 0.01);
      f.type = 'lowpass'; f.frequency.value = 1500; am.connect(f); f.connect(q);
      manta(m, g, 'bandpass', 900, 0.8, 0.13, t, D, 0.05); manta(m, g, 'bandpass', 2600, 3, 0.05, t, D, 0.05);
      return t + D;
    }],
    'coletor-pinga': [[5, 1, 0, 0.5], 3, function (m, s, t) { bolha(m, s, R(620, 900), 0.4, t); ruido(m, s, 'bandpass', 2600, 1500, 2, 0.14, t, 0.0005, 0.02); if (Math.random() < 0.6) bolha(m, s, R(900, 1300), 0.2, t + R(0.09, 0.15)); return nota(m, s, 'sine', R(410, 460), 0, 0.1, t + 0.01, 0.002, 0.3); }],
    'purificador': [[6, 1, 1, 1.4, undefined, 12000], 2, function (m, s, t) { for (var i = 0; i < 13; i++) bolha(m, s, R(300, 720), R(0.14, 0.32), t + 0.05 + i * R(0.07, 0.1)); return manta(m, s, 'bandpass', 1300, 1.2, 0.07, t, 1.3, 0.3) && t + 1.35; }],
    'bau-abre': [[7, 1.1, 1, 0.65], 2, function (m, s, t) { nota(m, s, 'triangle', 1500, 1350, 0.14, t, 0.001, 0.05); ruido(m, s, 'bandpass', 2400, 1500, 2, 0.4, t, 0.001, 0.04); range(m, s, t + 0.08, 0.34, 85, 165, 0.42); return madeira(m, s, t + 0.44, 210, 0.45, 0.14); }],
    'bau-fecha': [[8, 1, 1, 0.45], 2, function (m, s, t) { madeira(m, s, t, 145, 0.95, 0.2); pano(m, s, 600, 300, 0.3, t, 0.004, 0.12); nota(m, s, 'triangle', 1420, 1300, 0.13, t + 0.13, 0.001, 0.05); return ruido(m, s, 'bandpass', 2300, 1500, 2, 0.35, t + 0.13, 0.001, 0.05) + 0.06; }],
    'porta-metal': [[12, 0.95, 1, 0.9, undefined, 16000], 2, function (m, s, t) { nota(m, s, 'square', 640, 480, 0.06, t, 0.001, 0.05); ruido(m, s, 'bandpass', 2100, 1300, 2.5, 0.5, t, 0.001, 0.05); range(m, s, t + 0.07, 0.3, 210, 300, 0.22); return metal(m, s, t + 0.36, 132, 0.75, 0.42); }],
    'portao': [[18, 0.85, 2, 1.7, undefined, 12000], 1, function (m, s, t) { for (var i = 0; i < 13; i++) { ruido(m, s, 'bandpass', R(1000, 1500), 700, 2, 0.45, t + i * 0.09, 0.002, 0.06); nota(m, s, 'triangle', R(330, 400), 300, 0.1, t + i * 0.09, 0.001, 0.07); } manta(m, s, 'bandpass', 520, 1.5, 0.22, t, 1.2, 0.12); return metal(m, s, t + 1.2, 118, 0.9, 0.42); }],
    'fabricar': [[6, 1.35, 1, 1.2], 1, function (m, s, t) { pano(m, s, 1500, 800, 0.35, t, 0.05, 0.16); pano(m, s, 1900, 1100, 0.3, t + 0.26, 0.04, 0.12); ruido(m, s, 'bandpass', 2600, 1700, 1.5, 0.35, t + 0.45, 0.001, 0.03); pano(m, s, 1100, 1900, 0.35, t + 0.56, 0.07, 0.16); estalos(m, s, 3, t + 0.82, 0.12, 1300, 2600, 0.4); return madeira(m, s, t + 0.98, 260, 0.3, 0.08); }],
    'fabricar-bancada': [[9, 0.6, 1, 1.4], 1, function (m, s, t) { for (var i = 0; i < 4; i++) ruido(m, s, 'bandpass', i % 2 ? 1500 : 2100, i % 2 ? 2300 : 1300, 1.6, 0.42, t + i * 0.16, 0.05, 0.11); martelo(m, s, t + 0.76, 0.8); martelo(m, s, t + 0.96, 0.95); return martelo(m, s, t + 1.14, 0.85) + 0.05; }],   // serrote e martelo
    'fabricar-metal': [[11, 0.85, 1, 1.5, undefined, 16000], 1, function (m, s, t) { for (var i = 0; i < 7; i++) ruido(m, s, 'bandpass', 3100, 2300, 5, 0.42, t + i * 0.055, 0.001, 0.025); metal(m, s, t + 0.5, 410, 0.65, 0.3); metal(m, s, t + 0.76, 425, 0.75, 0.32); return metal(m, s, t + 1.02, 400, 0.6, 0.42); }],
    'dormir': [[1e9, 0.9, 2, 2.1, undefined, 12000], 1, function (m, s, t) { pano(m, s, 700, 420, 0.32, t, 0.12, 0.35); range(m, s, t + 0.2, 0.3, 60, 92, 0.2); pano(m, s, 480, 900, 0.16, t + 0.7, 0.45, 0.25); return pano(m, s, 900, 380, 0.2, t + 1.2, 0.2, 0.6); }],   // o lençol, a cama e o fôlego que solta
    'arvore-corta': [[16, 1.15, 2, 0.45], 3, function (m, s, t) { madeira(m, s, t, R(140, 165), 1.05, 0.2); ruido(m, s, 'bandpass', 2500, 1500, 1.4, 0.7, t, 0.0005, 0.045); return estalos(m, s, 4, t + 0.03, 0.12, 1600, 3600, 0.35); }],
    'arvore-cai': [[34, 0.55, 3, 2.7, undefined, 12000], 1, function (m, s, t) { var i; estalos(m, s, 9, t, 0.7, 700, 2400, 0.7); range(m, s, t + 0.1, 0.85, 52, 120, 0.7); ruido(m, s, 'bandpass', 700, 2600, 0.6, 0.5, t + 0.75, 0.62, 0.4); madeira(m, s, t + 1.42, 84, 1.3, 0.4); pano(m, s, 1600, 600, 0.75, t + 1.42, 0.01, 0.8); for (i = 0; i < 4; i++) madeira(m, s, t + 1.55 + i * R(0.08, 0.16), R(150, 260), 0.4, 0.13); return t + 2.6; }],
    'horda-longe': [[70, 0.85, 3, 3.6, undefined, 12000], 2, function (m, s, t) { // muitas gargantas espalhadas; cada uma volta da encosta mais fraca
      for (var i = 0; i < 7; i++) { var a = t + i * R(0.18, 0.34), d = R(0.8, 1.5), f = R(170, 330) * (i % 3 === 2 ? 1.6 : 1), v = R(0.16, 0.34); grito(m, s, a, d, f, v); grito(m, s, a + R(0.28, 0.4), d, f, v * 0.3); }
      return t + 3.55;
    }],
  };
  for (var n in L) { SomReceitas[n] = L[n][2]; if (typeof Som.registrar === 'function') Som.registrar(n, L[n][0], L[n][1]); }
})();
