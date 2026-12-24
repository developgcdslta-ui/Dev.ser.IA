// O papel na mão: abrir, guardar e virar a folha. Receitas no feitio de 25-som-base.js: fn(m, s, t) → fim.
// Papel é ruído em estalidos: a fibra que cede tem corpo de 900 a 2600 Hz, e a folha no ar é um sopro mais grave por baixo.
(function () {
  function R(a, b) { return a + Math.random() * (b - a); }
  function sopro(m, s, tipo, f0, f1, q, vol, t, at, t60) {
    var c = m.c, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    b.buffer = m.branco; b.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + at + t60 * 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(vol * 0.001, t + at + t60); g.gain.linearRampToValueAtTime(0, t + at + t60 + 0.004);
    b.connect(f); f.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + at + t60 + 0.01);
    return t + at + t60 + 0.005;
  }
  function estalidos(m, s, n, t, dur, vol) { for (var i = 0; i < n; i++) sopro(m, s, 'bandpass', R(1100, 2900), R(800, 1700), R(1.2, 3.5), vol * R(0.3, 1), t + dur * Math.pow(Math.random(), 1.3), 0.0008, R(0.008, 0.03)); return t + dur + 0.04; }
  var L = {
    'papel-abre': [[1e9, 1.1, 2, 0.5, 'ui', 16000], 2, function (m, s, t) { sopro(m, s, 'bandpass', 700, 1700, 0.7, 0.3, t, 0.06, 0.13); estalidos(m, s, 13, t + 0.02, 0.2, 0.6); return sopro(m, s, 'bandpass', 1500, 800, 0.8, 0.22, t + 0.2, 0.02, 0.12); }],
    'papel-fecha': [[1e9, 1, 2, 0.4, 'ui', 16000], 2, function (m, s, t) { sopro(m, s, 'bandpass', 1600, 700, 0.7, 0.3, t, 0.03, 0.14); estalidos(m, s, 7, t, 0.12, 0.5); return sopro(m, s, 'lowpass', 520, 240, 0.7, 0.4, t + 0.13, 0.004, 0.08); }],
    'papel-vira': [[1e9, 0.9, 2, 0.35, 'ui', 16000], 2, function (m, s, t) { estalidos(m, s, 5, t, 0.1, 0.4); return sopro(m, s, 'bandpass', 900, 2300, 0.8, 0.34, t, 0.07, 0.11); }],
  };
  for (var n in L) { SomReceitas[n] = L[n][2]; if (typeof Som.registrar === 'function') Som.registrar(n, L[n][0], L[n][1]); }
})();
