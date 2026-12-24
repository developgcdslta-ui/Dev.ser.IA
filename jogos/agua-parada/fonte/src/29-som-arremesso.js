// Sons do que se arremessa: pino, isqueiro e corda na mão; quique, vidro que quebra e despertador lá longe.
// Receitas no feitio de 25-som-base.js: fn(m, s, t) → fim. A explosão é a do 21; o fogo no chão é a `fogueira` do 25.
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
  var L = {
    // o pino sai com um tranco, a argola tilinta
    'pino': [[7, 1.1, 1, 0.4, undefined, 12000], 1, function (m, s, t) { sopro(m, s, 'bandpass', 3200, 2400, 2, 0.7, t, 0.001, 0.035); nota(m, s, 'triangle', 1500, 1350, 0.35, t, 0.001, 0.05); t += 0.09; sopro(m, s, 'bandpass', 4600, 3000, 2, 0.6, t, 0.001, 0.03); nota(m, s, 'sine', 4150, 0, 0.22, t, 0.001, 0.22); return nota(m, s, 'sine', 5320, 0, 0.12, t + 0.05, 0.001, 0.2); }],
    'quica': [[13, 1.2, 1, 0.16, undefined, 9000], 2, function (m, s, t) { nota(m, s, 'triangle', R(380, 460), 260, 0.8, t, 0.001, 0.07); nota(m, s, 'sine', R(1850, 2150), 0, 0.22, t, 0.001, 0.12); return sopro(m, s, 'bandpass', 1500, 700, 1, 0.8, t, 0.001, 0.05); }],
    // duas raspadas da pedra e a chama que pega no pano
    'isqueiro': [[7, 1.2, 1, 0.66, undefined, 11000], 1, function (m, s, t) { for (var i = 0; i < 2; i++) { sopro(m, s, 'bandpass', 5200, 3600, 1.4, 0.8, t, 0.004, 0.05); nota(m, s, 'square', 2300, 1700, 0.06, t, 0.001, 0.02); t += 0.17; } sopro(m, s, 'lowpass', 500, 1500, 0.7, 0.7, t, 0.06, 0.3); return sopro(m, s, 'bandpass', 2600, 1700, 0.8, 0.16, t + 0.05, 0.03, 0.26); }],
    'corda-de-relogio': [[7, 1.2, 1, 0.45, undefined, 9000], 1, function (m, s, t) { var i, f = t; for (i = 0; i < 9; i++) { sopro(m, s, 'bandpass', 2700 + i * 120, 2100, 3, 0.8, t, 0.001, 0.022); f = nota(m, s, 'triangle', 900 + i * 25, 760, 0.2, t, 0.001, 0.02); t += i === 4 ? 0.09 : 0.044; } return f; }],
    // o vidro: um estalo, os cacos que caem e, por baixo, a gasolina que acende
    'garrafa-quebra': [[22, 1.15, 2, 0.95, undefined, 16000], 1, function (m, s, t) {
      var i, f; sopro(m, s, 'highpass', 2600, 4200, 0.7, 0.9, t, 0.001, 0.09); sopro(m, s, 'bandpass', 1100, 700, 1, 0.7, t, 0.001, 0.06);
      for (i = 0; i < 15; i++) nota(m, s, 'sine', R(2300, 7600), 0, R(0.06, 0.2), t + R(0, 0.05) + i * i * 0.0016, 0.001, R(0.05, 0.16));
      sopro(m, s, 'lowpass', 260, 1100, 0.7, 1, t + 0.05, 0.1, 0.5); f = sopro(m, s, 'bandpass', 700, 420, 0.7, 0.55, t + 0.12, 0.12, 0.7); return f;
    }],
    // meio segundo de campainha de lata: quem toca repete, e emenda
    'isca-toca': [[34, 0.62, 2, 0.6, undefined, 11000], 1, function (m, s, t) { var i, f = t; for (i = 0; i < 13; i++) { var u = t + i * 0.0385, k = i & 1; f = nota(m, s, 'sine', k ? 2380 : 1990, 0, 0.42, u, 0.001, 0.1); nota(m, s, 'sine', k ? 5120 : 4390, 0, 0.16, u, 0.001, 0.05); nota(m, s, 'triangle', k ? 640 : 560, 0, 0.16, u, 0.001, 0.03); } return f; }],
  };
  for (var n in L) { SomReceitas[n] = L[n][2]; if (typeof Som.registrar === 'function') Som.registrar(n, L[n][0], L[n][1]); }
})();
