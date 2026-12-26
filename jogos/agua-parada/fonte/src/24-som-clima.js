// Sons do clima: chuva no chão e no telhado, trovão de perto e de longe, vento que anuncia. Só receitas, no feitio
// de 21-som-receitas.js: fn(m, s, t) → fim. Quem as toca é o 53-clima, por `Som.tocar`.
//
// A chuva não é laço: é um trecho de 3 s que entra e sai macio, tocado a cada 2,3 s por cima do anterior; assim a
// força muda aos poucos e não há nada a desligar. O grilo e a coruja já são de 20-som, pelo evento `tempo`.
//
// Para soar, o nome precisa de ficha na lista de 20-som. Isto usa `Som.registrar(nome, ficha, variantes)`, se existir.
(function () {
  function R(a, b) { return a + Math.random() * (b - a); }
  function manta(m, s, tipo, f, q, vol, t, d, borda) { // ruído filtrado, com começo e fim em rampa
    var c = m.c, b = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain();
    b.buffer = m.branco; b.loop = true; k.type = tipo; k.frequency.value = f; k.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + borda); g.gain.setValueAtTime(vol, t + d - borda); g.gain.linearRampToValueAtTime(0, t + d);
    b.connect(k); k.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + d + 0.01);
    return g;
  }
  function gota(m, s, f, q, vol, t, t60) {
    var c = m.c, b = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain();
    b.buffer = m.branco; b.loop = true; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(vol * 0.001, t + t60);
    b.connect(k); k.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + t60 + 0.01);
  }
  var D = 3.05, B = 0.72;
  SomReceitas.chuva = function (m, s, t) {
    manta(m, s, 'bandpass', R(3600, 4200), 0.35, 0.34, t, D, B); manta(m, s, 'bandpass', R(900, 1100), 0.5, 0.2, t, D, B);
    for (var i = 0; i < 70; i++) { var x = B * 0.5 + Math.random() * (D - B), v = Math.min(1, Math.min(x, D - x) / B); gota(m, s, R(1600, 6200), 3, R(0.05, 0.26) * v, t + x, R(0.008, 0.03)); }
    return t + D;
  };
  SomReceitas['chuva-telhado'] = function (m, s, t) { // telha oca: o tamborilar tem nota
    manta(m, s, 'bandpass', R(620, 760), 0.8, 0.3, t, D, B); manta(m, s, 'bandpass', 1900, 0.6, 0.1, t, D, B);
    for (var i = 0; i < 90; i++) { var x = B * 0.5 + Math.random() * (D - B), v = Math.min(1, Math.min(x, D - x) / B); gota(m, s, R(480, 1500), 6, R(0.12, 0.5) * v, t + x, R(0.015, 0.05)); }
    return t + D;
  };
  // Chapa fina em cima da cabeça (teto de carro, telha de zinco): estala seco e a lata canta por baixo.
  SomReceitas['chuva-lata'] = function (m, s, t) {
    var c = m.c, f = c.createBiquadFilter(), g = c.createBiquadFilter(), i, x, v; f.type = 'peaking'; f.frequency.value = R(300, 360); f.Q.value = 1.6; f.gain.value = 8; g.type = 'peaking'; g.frequency.value = R(840, 980); g.Q.value = 2.2; g.gain.value = 6; f.connect(g); g.connect(s);
    manta(m, f, 'lowpass', 420, 0.5, 0.26, t, D, B); manta(m, f, 'bandpass', 1500, 0.5, 0.07, t, D, B);
    for (i = 0; i < 150; i++) { x = B * 0.5 + Math.random() * (D - B); v = Math.min(1, Math.min(x, D - x) / B); gota(m, f, R(260, 900), 4, R(0.12, 0.55) * v, t + x, R(0.02, 0.06)); if (i % 2) gota(m, f, R(1800, 4200), 2, R(0.04, 0.2) * v, t + x, R(0.003, 0.009)); }
    return t + D;
  };
  SomReceitas.limpador = function (m, s, t) { // a borracha arrasta no vidro molhado e bate no fim
    var g = manta(m, s, 'bandpass', R(520, 640), 1.4, 0.34, t, 0.42, 0.12), i; g.gain.setTargetAtTime(0.12, t + 0.2, 0.08); manta(m, s, 'bandpass', 2300, 2.5, 0.05, t + 0.05, 0.3, 0.1);
    for (i = 0; i < 6; i++) gota(m, s, R(900, 1300), 9, 0.1, t + 0.1 + i * 0.035, 0.03); gota(m, s, 190, 3, 0.7, t + 0.4, 0.07); return t + 0.5;
  };
  function ribombo(m, s, t, P) {
    var c = m.c, w = c.createWaveShaper(), curva = new Float32Array(257), i, k = c.createGain();
    for (i = 0; i < 257; i++) curva[i] = Math.tanh(3.2 * (i / 128 - 1));
    w.curve = curva; k.gain.value = P.vol; w.connect(k); k.connect(s);
    if (P.estalo) for (i = 0; i < 9; i++) gota(m, w, R(900, 3200), 0.7, P.estalo * R(0.5, 1), t + i * R(0.012, 0.035), R(0.05, 0.16));   // o céu rasga antes de roncar
    for (i = 0; i < P.ondas; i++) { // e o ronco volta de cada encosta, cada vez mais surdo
      var x = t + P.atraso + i * P.passo * R(0.7, 1.3), b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), v = Math.pow(0.78, i) * R(0.6, 1), d = R(0.6, 1.1);
      b.buffer = m.branco; b.loop = true; b.playbackRate.value = 0.6; f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(P.corte * Math.pow(0.86, i), x); f.frequency.exponentialRampToValueAtTime(120, x + d);
      g.gain.setValueAtTime(0, x); g.gain.linearRampToValueAtTime(v, x + 0.07); g.gain.exponentialRampToValueAtTime(0.001, x + d);
      b.connect(f); f.connect(g); g.connect(w); b.start(x, Math.random() * 1.5); b.stop(x + d + 0.02);
    }
    return t + P.atraso + P.ondas * P.passo + 0.9;
  }
  SomReceitas.trovao = function (m, s, t) { return ribombo(m, s, t, { vol: 0.85, estalo: 1, atraso: 0.12, ondas: 8, passo: 0.32, corte: 1300 }); };
  SomReceitas['trovao-longe'] = function (m, s, t) { return ribombo(m, s, t, { vol: 0.5, estalo: 0, atraso: 0, ondas: 8, passo: 0.36, corte: 520 }); };
  SomReceitas['vento-chuva'] = function (m, s, t) { var g = manta(m, s, 'bandpass', 520, 0.9, 0.5, t, 3.4, 1.4); g.gain.setTargetAtTime(0.2, t + 1.8, 0.5); manta(m, s, 'bandpass', 2600, 0.5, 0.12, t + 0.4, 2.8, 1.2); return t + 3.5; };

  // nome: [alcance, volume, prioridade, duração, barramento, taxa] e quantas variantes assar
  var FICHAS = {
    chuva: [[1e9, 0.5, 1, 3.1, 'ambiente', 16000], 2], 'chuva-telhado': [[1e9, 1.0, 1, 3.1, 'ambiente', 12000], 2], 'chuva-lata': [[1e9, 0.9, 1, 3.1, 'ambiente', 11025], 2], limpador: [[1e9, 0.42, 1, 0.55, 'fx', 11025], 1],
    trovao: [[1e9, 0.62, 3, 4.2, undefined, 12000], 2], 'trovao-longe': [[1e9, 0.6, 2, 4.4, undefined, 8000], 2], 'vento-chuva': [[1e9, 0.5, 1, 3.6, 'ambiente', 12000], 1],
  };
  if (typeof Som.registrar === 'function') for (var n in FICHAS) Som.registrar(n, FICHAS[n][0], FICHAS[n][1]);
})();
