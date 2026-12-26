// O rádio de pilha: o clique de quem aperta para falar, o chiado e as três vozes. Ninguém foi gravado: cada voz é uma
// garganta sintetizada (dente de serra por três formantes) que passa pelo alto-falante pequeno do aparelho. São sílabas
// soltas, sem palavra nenhuma: quem lê a legenda completa a fala. A cadência (sílaba, vírgula, ponto) é de 78-historia.js.
(function () {
  function R(a, b) { return a + Math.random() * (b - a); }
  var CURVA = new Float32Array(257); for (var i = 0; i < 257; i++) CURVA[i] = Math.tanh(3.2 * (i / 128 - 1));
  /** O alto-falante: só passa de 420 a 2900 Hz, e um pouco sujo. */
  function falante(m, s, vol) {
    var c = m.c, a = c.createBiquadFilter(), w = c.createWaveShaper(), b = c.createBiquadFilter(), g = c.createGain();
    a.type = 'highpass'; a.frequency.value = 420; w.curve = CURVA; b.type = 'lowpass'; b.frequency.value = 2900; b.Q.value = 1.1; g.gain.value = vol;
    a.connect(w); w.connect(b); b.connect(g); g.connect(s); return a;
  }
  function chiado(m, s, vol, t, sobe, d, desce, f) {
    var c = m.c, b = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain();
    b.buffer = m.branco; b.loop = true; k.type = 'bandpass'; k.frequency.value = f || 1900; k.Q.value = 0.6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + sobe); g.gain.setValueAtTime(vol, t + d - desce); g.gain.linearRampToValueAtTime(0, t + d);
    b.connect(k); k.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + d + 0.01); return t + d;
  }
  // a, é, i, ó, u do português: [F1, F2, F3]
  var VOGAIS = [[760, 1350, 2550], [560, 1850, 2600], [330, 2250, 2900], [560, 950, 2450], [380, 820, 2350], [450, 2050, 2700], [680, 1150, 2500]];
  function silaba(m, s, t, f0, d, corpo, sopro) {
    var c = m.c, fal = falante(m, s, 0.5), V = VOGAIS[Math.floor(Math.random() * VOGAIS.length)], W = VOGAIS[Math.floor(Math.random() * VOGAIS.length)], o = c.createOscillator(), e = c.createGain(), v = c.createOscillator(), gv = c.createGain(), j;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * R(0.94, 1.1), t); o.frequency.linearRampToValueAtTime(f0 * R(0.86, 1.02), t + d);
    v.frequency.value = 5.4; gv.gain.value = f0 * 0.018; v.connect(gv); gv.connect(o.frequency); v.start(t); v.stop(t + d + 0.02);   // a garganta nunca é reta
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + d * 0.22); e.gain.setValueAtTime(0.9, t + d * 0.55); e.gain.linearRampToValueAtTime(0, t + d); o.connect(e);
    for (j = 0; j < 3; j++) {
      var k = c.createBiquadFilter(), g = c.createGain(); k.type = 'bandpass'; k.Q.value = 7 + j * 2; g.gain.value = [1, 0.75, 0.32][j];
      k.frequency.setValueAtTime(V[j] * corpo, t); k.frequency.linearRampToValueAtTime((V[j] * 0.55 + W[j] * 0.45) * corpo, t + d); e.connect(k); k.connect(g); g.connect(fal);
    }
    if (Math.random() < 0.55) chiado(m, fal, R(0.12, 0.3) * sopro, t, 0.004, R(0.025, 0.05), 0.012, R(1800, 3600));    // a consoante
    chiado(m, fal, 0.05 * sopro, t, 0.02, d, 0.03, 2400);
    o.start(t); o.stop(t + d + 0.02); return t + d + 0.02;
  }
  var P = 1e9, L = {
    'radio-abre': [[P, 0.29, 2, 0.45, undefined, 12000], 2, function (m, s, t) { var f = falante(m, s, 0.6); chiado(m, s, 0.7, t, 0.0008, 0.012, 0.006, 2600); chiado(m, f, 1, t + 0.03, 0.01, 0.22, 0.14); return chiado(m, f, 0.4, t + 0.2, 0.05, 0.24, 0.2); }],
    'radio-fecha': [[P, 0.26, 2, 0.5, undefined, 12000], 2, function (m, s, t) { var f = falante(m, s, 0.6); chiado(m, f, 1.1, t, 0.004, 0.24, 0.05, 1500); return chiado(m, s, 0.7, t + 0.25, 0.0008, 0.014, 0.008, 2200); }],
    'radio-chiado': [[P, 0.24, 1, 2.3, undefined, 12000], 1, function (m, s, t) { var f = falante(m, s, 0.5), i; chiado(m, f, 0.4, t, 0.3, 2.3, 0.35); for (i = 0; i < 5; i++) chiado(m, f, R(0.5, 1), t + R(0.2, 2), 0.001, R(0.01, 0.05), 0.006, R(900, 2600)); return t + 2.3; }],
    'voz-marta': [[P, 0.85, 2, 0.2, undefined, 12000], 4, function (m, s, t) { return silaba(m, s, t, 188, R(0.13, 0.18), 1.12, 1.1); }],
    'voz-tiao': [[P, 0.85, 2, 0.2, undefined, 12000], 4, function (m, s, t) { return silaba(m, s, t, 108, R(0.12, 0.17), 0.94, 0.9); }],
    'voz-renan': [[P, 0.85, 2, 0.2, undefined, 12000], 4, function (m, s, t) { return silaba(m, s, t, 128, R(0.12, 0.15), 1, 0.7); }],
    'alarme-carro': [[60, 0.45, 3, 1.05, undefined, 12000], 1, function (m, s, t) { // buzina de duas notas, a do sedã que ninguém devia encostar
      var c = m.c, j; [[415, 0], [523, 0.5]].forEach(function (q) { for (j = 0; j < 2; j++) { var o = c.createOscillator(), g = c.createGain(), a = t + q[1]; o.type = 'square'; o.frequency.value = q[0] * (j ? 1.26 : 1); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.22, a + 0.01); g.gain.setValueAtTime(0.22, a + 0.4); g.gain.linearRampToValueAtTime(0, a + 0.44); o.connect(g); g.connect(s); o.start(a); o.stop(a + 0.46); } }); return t + 1; }],
    'registro-gira': [[30, 1, 2, 1.1, undefined, 12000], 2, function (m, s, t) { // volante emperrado: a rosca seca range e a água engasga no cano
      var c = m.c, o = c.createOscillator(), g = c.createGain(), k = c.createBiquadFilter(), f = R(190, 260); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.7, t + 0.5); o.frequency.linearRampToValueAtTime(f * 1.2, t + 0.95);
      k.type = 'bandpass'; k.Q.value = 9; k.frequency.setValueAtTime(900, t); k.frequency.linearRampToValueAtTime(1700, t + 0.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.12); g.gain.linearRampToValueAtTime(0, t + 1); o.connect(k); k.connect(g); g.connect(s); o.start(t); o.stop(t + 1.02);
      chiado(m, s, 0.16, t + 0.1, 0.2, 0.9, 0.3, 420); return t + 1.05; }],
    'capitulo': [[P, 0.55, 3, 3.4, 'ui', 16000], 1, function (m, s, t) { // um sino de fundo de poço, para virar a página
      var c = m.c; [[98, 0.34, 3.2], [196.6, 0.24, 3], [392, 0.2, 2.8], [588, 0.17, 2.4], [981, 0.09, 1.8], [1373, 0.05, 1.2]].forEach(function (q) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = q[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(q[1], t + 0.05); g.gain.exponentialRampToValueAtTime(q[1] * 0.002, t + q[2]); o.connect(g); g.connect(s); o.start(t); o.stop(t + q[2] + 0.02); });
      [-15, -3, 4, 9, 16].forEach(function (n, i) { var b = c.createBufferSource(), g = c.createGain(), D = Viola.tocada(196 * Math.pow(2, n / 12), 1.7, 16000, 0.7, 0.5); b.buffer = c.createBuffer(1, D.length, 16000); b.buffer.getChannelData(0).set(D); g.gain.value = 0.42 + i * 0.03; b.connect(g); g.connect(s); b.start(t + 0.45 + i * 0.085); });   // e a viola do título responde
      return t + 3.3; }],
  };
  for (var n in L) { SomReceitas[n] = L[n][2]; if (typeof Som.registrar === 'function') Som.registrar(n, L[n][0], L[n][1]); }
})();
