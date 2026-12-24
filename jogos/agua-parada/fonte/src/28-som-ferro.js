// Sons do capítulo 4: o cilindro de gás (ferro cheio, cheio de ressonância grave) e o maçarico.
// Receitas no feitio de 25-som-base.js: fn(m, s, t) → fim.
(function () {
  function R(a, b) { return a + Math.random() * (b - a); }
  function nota(m, s, tipo, f0, f1, vol, t, at, t60) {
    var c = m.c, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + at + t60 * 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(vol * 0.001, t + at + t60); g.gain.linearRampToValueAtTime(0, t + at + t60 + 0.004);
    o.connect(g); g.connect(s); o.start(t); o.stop(t + at + t60 + 0.01); return t + at + t60 + 0.005;
  }
  function sopro(m, s, tipo, f0, f1, q, vol, t, at, t60) {
    var c = m.c, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    b.buffer = m.branco; b.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + at + t60 * 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(vol * 0.001, t + at + t60); g.gain.linearRampToValueAtTime(0, t + at + t60 + 0.004);
    b.connect(f); f.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + at + t60 + 0.01); return t + at + t60 + 0.005;
  }
  /** Sopro de volume constante, com entrada e saída de `borda` segundos: emenda no seguinte. */
  function manta(m, s, tipo, f, q, vol, t, dura, borda) {
    var c = m.c, b = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); b.buffer = m.branco; b.loop = true; k.type = tipo; k.frequency.value = f; k.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + borda); g.gain.setValueAtTime(vol, t + dura - borda); g.gain.linearRampToValueAtTime(0, t + dura);
    b.connect(k); k.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + dura + 0.01); return t + dura;
  }
  var SINO = [1, 2.32, 3.86, 5.15];                       // cilindro grosso: poucos parciais e longe um do outro
  function sino(m, s, t, f, v, t60) { for (var i = 0; i < 4; i++) nota(m, s, 'sine', f * SINO[i] * R(0.99, 1.01), 0, v * [0.5, 0.36, 0.2, 0.1][i], t, 0.001, t60 / (1 + i * 0.4)); sopro(m, s, 'bandpass', 1500, 700, 0.9, v * 0.5, t, 0.001, 0.05); return t + t60 + 0.01; }
  var L = {
    'cilindro-pega': [[9, 0.6, 1, 0.7, undefined, 9000], 1, function (m, s, t) { sopro(m, s, 'bandpass', 900, 500, 0.8, 0.35, t, 0.05, 0.16); return sino(m, s, t + 0.1, R(235, 250), 0.42, 0.4); }],
    'cilindro-chao': [[24, 0.95, 2, 1.3, undefined, 12000], 2, function (m, s, t) { t += 0.3; nota(m, s, 'triangle', 92, 46, 0.9, t, 0.002, 0.2); sopro(m, s, 'lowpass', 700, 220, 0.7, 0.8, t, 0.002, 0.12); sino(m, s, t, R(222, 238), 0.8, 0.8); return sino(m, s, t + R(0.13, 0.17), R(224, 240), 0.32, 0.55); }],
    'cilindro-cacamba': [[24, 0.9, 2, 1.2, undefined, 12000], 2, function (m, s, t) { nota(m, s, 'triangle', 130, 70, 0.8, t, 0.002, 0.18); sopro(m, s, 'bandpass', 620, 380, 1.2, 0.9, t, 0.002, 0.16); sino(m, s, t, 228, 0.6, 0.7); sopro(m, s, 'bandpass', 1900, 1200, 2.5, 0.4, t + 0.2, 0.05, 0.22); return sino(m, s, t + 0.46, 232, 0.25, 0.5); }],
    'macarico-acende': [[22, 0.8, 1, 0.9, undefined, 16000], 1, function (m, s, t) { var i; for (i = 0; i < 3; i++) sopro(m, s, 'bandpass', 4200, 2600, 3, 0.5, t + i * 0.13, 0.001, 0.03); nota(m, s, 'sine', 150, 60, 0.7, t + 0.42, 0.004, 0.12); sopro(m, s, 'lowpass', 1800, 420, 0.7, 0.8, t + 0.42, 0.006, 0.2); return sopro(m, s, 'bandpass', 900, 3000, 0.8, 0.4, t + 0.5, 0.1, 0.3); }],
    // um segundo de chama azul; quem toca repete a cada 0,9 s
    'macarico-corta': [[30, 0.62, 2, 1.05, undefined, 12000], 1, function (m, s, t) { var i; manta(m, s, 'bandpass', 2600, 0.6, 0.3, t, 1.0, 0.09); manta(m, s, 'bandpass', 640, 0.8, 0.34, t, 1.0, 0.09); for (i = 0; i < 16; i++) sopro(m, s, 'bandpass', R(2600, 5600), 2200, 3, R(0.15, 0.6), t + R(0.02, 0.92), 0.0006, R(0.008, 0.026)); return t + 1.01; }],
    // a sirene da barragem: um ronco que sobe e desce; quem toca repete a cada 2,6 s
    'sirene-barragem': [[190, 0.35, 3, 2.7, undefined, 8000], 1, function (m, s, t) { [['sawtooth', 1, 0.13], ['triangle', 1.006, 0.5], ['triangle', 0.5, 0.25]].forEach(function (q) { var c = m.c, o = c.createOscillator(), g = c.createGain(); o.type = q[0]; o.frequency.setValueAtTime(205 * q[1], t); o.frequency.exponentialRampToValueAtTime(430 * q[1], t + 1.1); o.frequency.setValueAtTime(430 * q[1], t + 1.5); o.frequency.exponentialRampToValueAtTime(205 * q[1], t + 2.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(q[2], t + 0.12); g.gain.setValueAtTime(q[2], t + 2.45); g.gain.linearRampToValueAtTime(0, t + 2.62); o.connect(g); g.connect(s); o.start(t); o.stop(t + 2.63); }); return t + 2.64; }],
    'tunel-cai': [[55, 0.65, 1, 2.3, undefined, 8000], 1, function (m, s, t) { sopro(m, s, 'bandpass', 380, 210, 3, 0.6, t, 0.3, 0.4); t += 0.72; nota(m, s, 'triangle', 74, 34, 0.75, t, 0.003, 0.5); sopro(m, s, 'lowpass', 900, 160, 0.7, 1, t, 0.003, 0.45); sino(m, s, t, 96, 0.8, 1.3); sino(m, s, t + 0.24, 131, 0.35, 0.8); return sopro(m, s, 'bandpass', 1500, 700, 0.8, 0.46, t + 0.05, 0.01, 0.9); }],
  };
  for (var n in L) { SomReceitas[n] = L[n][2]; if (typeof Som.registrar === 'function') Som.registrar(n, L[n][0], L[n][1]); }
})();
