// As vozes dos bichos, sintetizadas como as outras (21-som-receitas.js): fn(m, s, t) → fim. Entram na tabela do
// Som por `Som.registrar`, sem mexer na que existe.
//
// O que faz cada bicho soar como ele é a FONTE (glote rouca, siringe limpa, asa) e onde os formantes ficam:
//   cão       glote 400→700→300 Hz em 0,16 s, formantes 600/1100/2600, sopro no ataque
//   galinha   "có" curtos de 380 a 520 Hz com harmônicos até 4 kHz, o último longo; susto = mais agudo e rápido
//   galo      quatro notas, a terceira e a quarta longas, 700 a 950 Hz, quebrando no fim
//   boi       110→165→95 Hz em 1,7 s, boca que abre (300→650 Hz) e fecha
//   cavalo    900→1500→450 Hz tremido a 11 Hz; bufada = ar com os lábios batendo a 24 Hz
//   ave       assobio puro com varredura; bando = dezenas de batidas de asa que se afastam
//   sapo      pulsos de 32 por segundo em 480 e 1500 Hz; grilo = 4,6 kHz em trios
// Todas ficam abaixo do gemido do Afogado (9 m, 1,5): bicho avisa, não encobre.
(function () {
  var S = SomReceitas;
  function R(a, b) { return a + Math.random() * (b - a); }
  function ruido(m, s, tipo, f0, f1, q, vol, t, at, dec) {
    var c = m.c, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    b.buffer = m.branco; b.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + at + dec * 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(vol * 0.001, t + at + dec); g.gain.linearRampToValueAtTime(0, t + at + dec + 0.004);
    b.connect(f); f.connect(g); g.connect(s); b.start(t, Math.random() * 1.9); b.stop(t + at + dec + 0.01);
    return t + at + dec;
  }
  /**
   * Voz: glote (dente de serra, com a metade do tom para rouquidão e sopro) por formantes em paralelo.
   * V = { d, vol, f: [[u, Hz]...], F: [[Hz início, meio, fim, Q, força]...], env: [[u, 0..1]...], sopro, rouco, treme: [Hz, parte], limpo }
   */
  function voz(m, s, t, V) {
    var c = m.c, o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), soma = c.createGain(), g = c.createGain(), ar = c.createBufferSource(), gA = c.createGain(), k = R(0.96, 1.04), i, fim = t + V.d;
    o.type = V.onda || 'sawtooth'; o2.type = 'square'; g2.gain.value = V.rouco || 0;
    for (i = 0; i < V.f.length; i++) { var p = V.f[i], h = t + p[0] * V.d; if (i) { o.frequency.exponentialRampToValueAtTime(p[1] * k, h); o2.frequency.exponentialRampToValueAtTime(p[1] * k / 2, h); } else { o.frequency.setValueAtTime(p[1] * k, t); o2.frequency.setValueAtTime(p[1] * k / 2, t); } }
    if (V.treme) { var l = c.createOscillator(), gl = c.createGain(), gm = c.createGain(); l.frequency.value = V.treme[0] * R(0.93, 1.07); gl.gain.value = V.treme[1] * V.f[0][1]; l.connect(gl); gl.connect(o.frequency); gm.gain.value = V.treme[2] || 0; l.connect(gm); gm.connect(soma.gain); l.start(t); l.stop(fim + 0.02); }
    if (V.aspero) { var r = c.createBufferSource(), rf = c.createBiquadFilter(), rg = c.createGain(); r.buffer = m.branco; r.loop = true; rf.type = 'lowpass'; rf.frequency.value = 90; rg.gain.value = V.aspero * 9 * V.f[0][1]; r.connect(rf); rf.connect(rg); rg.connect(o.frequency); r.start(t, Math.random()); r.stop(fim + 0.02); }
    ar.buffer = m.branco; ar.loop = true; gA.gain.value = V.sopro || 0; ar.connect(gA); gA.connect(soma);
    o.connect(soma); o2.connect(g2); g2.connect(soma);
    g.gain.setValueAtTime(0, t);
    for (i = 0; i < V.env.length; i++) g.gain.linearRampToValueAtTime(V.env[i][1] * V.vol, t + V.env[i][0] * V.d);
    V.F.forEach(function (F) { var f = c.createBiquadFilter(), q = c.createGain(); f.type = 'bandpass'; f.Q.value = F[3]; f.frequency.setValueAtTime(F[0], t); f.frequency.linearRampToValueAtTime(F[1], t + V.d * 0.4); f.frequency.linearRampToValueAtTime(F[2], fim); q.gain.value = F[4]; soma.connect(f); f.connect(q); q.connect(g); });
    g.connect(s);
    [o, o2].forEach(function (x) { x.start(t); x.stop(fim + 0.01); }); ar.start(t, Math.random() * 1.8); ar.stop(fim + 0.01);
    return fim;
  }
  function assobio(m, s, f0, f1, f2, vol, t, d) { // siringe: quase um seno, com o 2º harmônico fraco
    for (var k = 1; k < 3; k++) {
      var o = m.c.createOscillator(), g = m.c.createGain(); o.frequency.setValueAtTime(f0 * k, t); o.frequency.exponentialRampToValueAtTime(f1 * k, t + d * 0.45); o.frequency.exponentialRampToValueAtTime(f2 * k, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / (k * k * 1.6), t + d * 0.2); g.gain.setValueAtTime(vol / (k * k * 1.6), t + d * 0.6); g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g); g.connect(s); o.start(t); o.stop(t + d + 0.01);
    }
    return t + d;
  }

  S['cao-late'] = function (m, s, t) {
    var v = R(0.93, 1.08);
    ruido(m, s, 'bandpass', 1500 * v, 900, 0.8, 0.30, t, 0.006, 0.09);
    return voz(m, s, t, { d: R(0.17, 0.21), vol: 1.15, f: [[0, 330 * v], [0.22, 640 * v], [0.5, 520 * v], [1, 250 * v]], F: [[520, 820, 520, 3, 1], [1050, 1450, 1050, 5, 0.75], [2500, 2900, 2500, 6, 0.32]], env: [[0.07, 1], [0.35, 0.85], [0.7, 0.3], [1, 0]], sopro: 0.35, rouco: 0.5, aspero: 0.13 });
  };
  S['cao-uiva'] = function (m, s, t) {
    var v = R(0.92, 1.08), d = R(2.3, 2.7);
    [0.16, 0.34].forEach(function (a, i) { voz(m, s, t + a, { d: d, vol: 0.10 / (i + 1), f: [[0, 330 * v], [0.2, 590 * v], [0.75, 560 * v], [1, 340 * v]], F: [[600, 700, 560, 2, 1]], env: [[0.2, 1], [0.8, 0.8], [1, 0]], onda: 'triangle' }); });       // a encosta devolve
    return voz(m, s, t, { d: d, vol: 0.42, f: [[0, 330 * v], [0.16, 575 * v], [0.3, 610 * v], [0.75, 565 * v], [1, 330 * v]], F: [[480, 640, 520, 3, 1], [1000, 1250, 1050, 5, 0.3], [2300, 2500, 2300, 6, 0.08]], env: [[0.14, 0.9], [0.4, 1], [0.8, 0.75], [1, 0]], sopro: 0.05, treme: [5.2, 0.018], onda: 'sawtooth' }) + 0.35;
  };
  function co(m, s, t, f, d, vol) { return voz(m, s, t, { d: d, vol: vol, f: [[0, f * 1.25], [0.25, f * 1.35], [1, f * 0.9]], F: [[900, 1150, 850, 4, 1], [1900, 2300, 1900, 5, 0.6], [3600, 3900, 3500, 6, 0.25]], env: [[0.12, 1], [0.5, 0.7], [1, 0]], sopro: 0.14, rouco: 0.55, aspero: 0.1 }); }
  S.galinha = function (m, s, t) { var x = t, n = 2 + Math.floor(R(0, 3)), f = R(330, 400), i; for (i = 0; i < n; i++) x = co(m, s, x, f * R(0.94, 1.06), R(0.06, 0.09), 0.7) + R(0.07, 0.17); return Math.random() < 0.5 ? co(m, s, x, f * 1.3, 0.24, 0.8) : x; };
  S['galinha-susto'] = function (m, s, t) { var x = t, f = R(470, 540), i; for (i = 0; i < 6; i++) x = co(m, s, x, f * (1 + 0.05 * i) * R(0.94, 1.06), i === 2 ? 0.22 : R(0.06, 0.09), 0.95) + R(0.025, 0.06); for (i = 0; i < 9; i++) ruido(m, s, 'bandpass', R(900, 1500), 600, 0.8, 0.32, t + 0.05 + i * 0.075, 0.012, 0.045); return x + 0.03; };
  S.galo = function (m, s, t) {
    var v = R(0.94, 1.06), F = [[1000, 1500, 1200, 3, 1], [2300, 2700, 2300, 5, 0.6], [3800, 4100, 3700, 7, 0.25]];
    voz(m, s, t, { d: 0.2, vol: 0.7, f: [[0, 520 * v], [0.4, 640 * v], [1, 600 * v]], F: F, env: [[0.15, 1], [0.7, 0.8], [1, 0]], sopro: 0.1, rouco: 0.3 });
    voz(m, s, t + 0.24, { d: 0.2, vol: 0.85, f: [[0, 680 * v], [1, 800 * v]], F: F, env: [[0.15, 1], [0.7, 0.9], [1, 0]], sopro: 0.1, rouco: 0.25 });
    voz(m, s, t + 0.46, { d: 0.42, vol: 1, f: [[0, 820 * v], [0.3, 950 * v], [1, 860 * v]], F: F, env: [[0.1, 1], [0.8, 0.9], [1, 0.1]], sopro: 0.1, rouco: 0.2, aspero: 0.05 });
    return voz(m, s, t + 0.9, { d: 0.85, vol: 0.95, f: [[0, 860 * v], [0.15, 900 * v], [0.55, 760 * v], [1, 400 * v]], F: F, env: [[0.06, 1], [0.55, 0.75], [1, 0]], sopro: 0.12, rouco: 0.45, aspero: 0.09 });
  };
  S['boi-muge'] = function (m, s, t) { var v = R(0.9, 1.12), d = R(1.5, 1.9); return voz(m, s, t, { d: d, vol: 1.1, f: [[0, 112 * v], [0.2, 138 * v], [0.6, 168 * v], [0.85, 150 * v], [1, 92 * v]], F: [[260, 610, 420, 3.5, 1], [700, 1080, 820, 5, 0.75], [2000, 2350, 2100, 6, 0.22]], env: [[0.14, 0.55], [0.4, 1], [0.8, 0.8], [1, 0]], sopro: 0.07, rouco: 0.22, treme: [4.6, 0.02], aspero: 0.03 }); };
  S['cavalo-relincha'] = function (m, s, t) {
    var v = R(0.93, 1.07);
    voz(m, s, t, { d: 1.35, vol: 0.85, f: [[0, 720 * v], [0.14, 1380 * v], [0.4, 1150 * v], [0.75, 760 * v], [1, 430 * v]], F: [[1100, 1500, 900, 2.2, 1], [2500, 2900, 2100, 4, 0.55], [3900, 4100, 3500, 6, 0.2]], env: [[0.07, 0.9], [0.35, 1], [0.8, 0.55], [1, 0]], sopro: 0.16, rouco: 0.12, treme: [11.5, 0.13, 0.3], aspero: 0.05 });
    return bufar(m, s, t + 1.38, 0.35, 0.45);
  };
  function bufar(m, s, t, d, vol) { for (var x = t; x < t + d; x += R(0.034, 0.046)) ruido(m, s, 'bandpass', R(650, 1000), 500, 0.7, vol * (1 - (x - t) / d * 0.6), x, 0.006, 0.04); return Math.max(t + d, ruido(m, s, 'bandpass', 1900, 900, 0.5, vol * 0.35, t, 0.05, d)); }
  S['cavalo-bufa'] = function (m, s, t) { return bufar(m, s, t, R(0.5, 0.7), 0.7); };
  S['bando-voa'] = function (m, s, t) { // cada ave bate ~11 vezes por segundo; elas saem uma atrás da outra e somem para cima
    for (var a = 0; a < 7; a++) { var x = t + a * R(0.015, 0.06), r = R(0.075, 0.1), f = R(750, 1500), i = 0; for (; i < 13; i++, x += r) { var k = Math.exp(-i * 0.17) * (i < 2 ? 1.2 : 1); ruido(m, s, 'bandpass', f * (1 + i * 0.05), f * 0.6, 0.9, 0.5 * k, x, 0.012, 0.05); if (i < 5) ruido(m, s, 'highpass', 2800, 0, 0.6, 0.12 * k, x + 0.012, 0.002, 0.018); } }
    return t + 1.55;
  };
  S.passarinho = function (m, s, t) { // piado de rolinha e tico-tico: dois ou três assobios e um trinado curto
    var f = R(2700, 3500), n = 2 + Math.floor(R(0, 2)), x = t, i;
    for (i = 0; i < n; i++) x = assobio(m, s, f * R(0.96, 1.04), f * 1.28, f * 0.9, 0.55, x, R(0.07, 0.11)) + R(0.04, 0.09);
    if (Math.random() < 0.6) for (i = 0; i < 6; i++) x = assobio(m, s, f * 1.1, f * 1.3, f * 1.05, 0.4 - i * 0.04, x, 0.032) + 0.014;
    return x;
  };
  S.garca = function (m, s, t) { voz(m, s, t, { d: 0.26, vol: 0.9, f: [[0, 230], [0.3, 285], [1, 190]], F: [[750, 950, 700, 3, 1], [1700, 2000, 1600, 4, 0.7], [3200, 3400, 3000, 6, 0.25]], env: [[0.1, 1], [0.6, 0.8], [1, 0]], sopro: 0.5, rouco: 0.8, aspero: 0.35 }); for (var i = 0; i < 5; i++) ruido(m, s, 'bandpass', 620, 380, 0.7, 0.5 * Math.exp(-i * 0.25), t + 0.12 + i * 0.27, 0.05, 0.14); return t + 1.4; };
  S.sapo = function (m, s, t) { // o papo enche e solta um trem de pulsos que ressoa em dois lugares
    var d = R(0.28, 0.5), r = R(27, 36), f = R(430, 560), n = Math.floor(d * r), i;
    for (i = 0; i < n; i++) { var k = Math.sin(Math.PI * (i + 0.6) / (n + 0.6)), x = t + i / r; for (var h = 0; h < 2; h++) { var o = m.c.createOscillator(), g = m.c.createGain(), v = (h ? 0.3 : 0.55) * k; o.type = 'triangle'; o.frequency.setValueAtTime((h ? f * 3.1 : f) * (0.9 + 0.2 * k), x); g.gain.setValueAtTime(0, x); g.gain.linearRampToValueAtTime(v, x + 0.003); g.gain.exponentialRampToValueAtTime(v * 0.01, x + 0.024); g.gain.linearRampToValueAtTime(0, x + 0.026); o.connect(g); g.connect(s); o.start(x); o.stop(x + 0.03); } }
    return t + n / r + 0.03;
  };
  S.grilo = function (m, s, t) { var f = R(4300, 4900), x = t, n = 3 + Math.floor(R(0, 3)), i, k; for (i = 0; i < n; i++, x += R(0.3, 0.36)) for (k = 0; k < 3; k++) assobio(m, s, f, f * 1.008, f * 0.99, 0.34, x + k * 0.034, 0.024); return x; };
  S.peixe = function (m, s, t) { // o peixe quebra a flor d'água: tapa, coluna de ar que fecha e pingos
    ruido(m, s, 'bandpass', 1400, 600, 0.8, 0.5, t, 0.004, 0.11);
    var o = m.c.createOscillator(), g = m.c.createGain(); o.frequency.setValueAtTime(R(320, 420), t + 0.03); o.frequency.exponentialRampToValueAtTime(R(800, 1000), t + 0.11); g.gain.setValueAtTime(0, t + 0.03); g.gain.linearRampToValueAtTime(0.4, t + 0.045); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); g.gain.linearRampToValueAtTime(0, t + 0.155); o.connect(g); g.connect(s); o.start(t + 0.03); o.stop(t + 0.16);
    for (var i = 0; i < 5; i++) ruido(m, s, 'bandpass', R(1800, 3600), 0, 3, 0.2, t + R(0.1, 0.34), 0.001, 0.02);
    return t + 0.4;
  };

  // [alcance, volume, prioridade, duração máxima, barramento]: prioridade 0 ou 1, nunca tira a vez do perigo
  if (!Som.registrar) return;
  var L = {
    'cao-late': [16, 0.37, 1, 0.3], 'cao-uiva': [60, 0.239, 0, 3.2], 'galinha': [6, 0.383, 0, 1.2], 'galinha-susto': [9, 0.389, 1, 1.1], 'galo': [22, 0.214, 0, 1.9], 'boi-muge': [20, 0.319, 0, 2], 'cavalo-relincha': [20, 0.169, 1, 1.9], 'cavalo-bufa': [7, 0.716, 0, 0.8],
    'bando-voa': [12, 0.747, 1, 1.7], 'passarinho': [8, 0.196, 0, 1], 'garca': [13, 0.367, 0, 1.5], 'sapo': [9, 0.422, 0, 0.7], 'grilo': [6, 0.31, 0, 2.2], 'peixe': [9, 0.635, 0, 0.6],
  };
  for (var n in L) Som.registrar(n, L[n], n === 'cao-late' ? 3 : n === 'cao-uiva' || n === 'grilo' || n === 'galo' || n === 'boi-muge' || n === 'bando-voa' ? 1 : 2);
})();
