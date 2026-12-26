// As receitas dos sons: como cada um nasce do ruído e do oscilador. Quem toca, mistura e guarda em buffer é o
// 20-som.js; aqui só há fn(m, s, t) → fim, com m = { c: contexto, branco: ruído }, s = saída da voz, t = início (s).
// Regra da casa: o alto-falante do celular não toca quase nada abaixo de 400 Hz. O peso do grave vem da
// saturação (`sat`), que cria os harmônicos que ele consegue tocar. `t60` é o tempo até cair a -60 dB.
var SomReceitas = (function () {
  var S = {}, curvas = {};
  function R(a, b) { return a + Math.random() * (b - a); }

  // ── peças ───────────────────────────────────────────────────────────────────────────────────
  function env(m, s, vol, t, at, t60) {
    var g = m.c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at);
    g.gain.exponentialRampToValueAtTime(vol * 0.001, t + at + t60); g.gain.linearRampToValueAtTime(0, t + at + t60 + 0.004);
    g.connect(s);
    return g;
  }
  /** Ruído filtrado, de f0 a f1. */
  function ruido(m, s, tipo, f0, f1, q, vol, t, at, t60) {
    var c = m.c, b = c.createBufferSource(), f = c.createBiquadFilter();
    b.buffer = m.branco; b.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + at + t60 * 0.7);
    b.connect(f); f.connect(env(m, s, vol, t, at, t60)); b.start(t, Math.random() * 1.9); b.stop(t + at + t60 + 0.01);
    return t + at + t60;
  }
  /** Nota de f0 a f1 em `desce` segundos. */
  function nota(m, s, tipo, f0, f1, desce, vol, t, at, t60) {
    var o = m.c.createOscillator();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + desce);
    o.connect(env(m, s, vol, t, at, t60)); o.start(t); o.stop(t + at + t60 + 0.01);
    return t + at + t60;
  }
  function sat(m, s, k, vol) {
    var w = m.c.createWaveShaper(), g = m.c.createGain(), d = curvas[k], i;
    if (!d) { d = curvas[k] = new Float32Array(513); for (i = 0; i < 513; i++) d[i] = Math.tanh(k * (i / 256 - 1)) / Math.tanh(k); }
    w.curve = d; w.oversample = '2x'; g.gain.value = vol; w.connect(g); g.connect(s);
    return w;
  }
  /** Corpo que ressoa: lista de [razão, força, t60]. */
  function modos(m, s, base, lista, vol, t) {
    var fim = t;
    for (var i = 0; i < lista.length; i++) fim = Math.max(fim, nota(m, s, 'sine', base * lista[i][0] * R(0.985, 1.015), 0, 0, vol * lista[i][1], t, 0.0006, lista[i][2]));
    return fim;
  }
  function graos(m, s, n, t, dur, fa, fb, vol) { for (var i = 0; i < n; i++) ruido(m, s, 'bandpass', R(fa, fb), 0, 1.5, vol * R(0.35, 1), t + Math.random() * dur, 0.0005, R(0.006, 0.016)); return t + dur + 0.02; }
  function bolhas(m, s, n, t, dur, fa, fb, vol) { for (var i = 0; i < n; i++) { var f = R(fa, fb), d = R(0.02, 0.05); nota(m, s, 'sine', f, f * R(1.5, 2.2), d, vol * R(0.4, 1), t + Math.random() * dur, 0.004, d * 1.6); } return t + dur + 0.1; }
  /** Pancada surda com peso que o celular toca: nota que cai + ruído médio, tudo saturado. */
  function baque(m, s, f, fmeio, vol, t, t60) {
    var q = sat(m, s, 3, vol);
    nota(m, q, 'triangle', f, f * 0.45, 0.045, 0.7, t, 0.001, t60 * 0.8);
    return ruido(m, q, 'bandpass', fmeio * 1.25, fmeio * 0.75, 0.6, 2.6, t, 0.001, t60 * 0.8);
  }
  function pano(m, s, fa, fb, vol, t, at, t60) { ruido(m, s, 'bandpass', fa, fb, 0.7, vol, t, at, t60); return graos(m, s, 4, t + at * 0.4, at + t60 * 0.5, fa * 1.4, fb * 1.9, vol * 0.6); }

  /** Garganta: glote irregular com sopro, três formantes que andam, gargarejo de ruído e bolhas. */
  function garganta(m, s, t, P) {
    var c = m.c, n = 24, i, alta = new Float32Array(n), baixa = new Float32Array(n), anda = 0, d = P.d;
    for (i = 0; i < n; i++) {
      var u = i / (n - 1) * 3, k = Math.min(2, u | 0);
      anda = anda * 0.6 + R(-1, 1) * (P.treme || 0.045);
      alta[i] = P.f * (P.curva[k] + (P.curva[k + 1] - P.curva[k]) * (u - k)) * (1 + anda); baixa[i] = alta[i] / 2;
    }
    var o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), soma = c.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; g2.gain.value = P.rouco === undefined ? 0.35 : P.rouco;   // o2 = metade do tom: rouquidão
    o.frequency.setValueCurveAtTime(alta, t, d); o2.frequency.setValueCurveAtTime(baixa, t, d);
    o.connect(soma); o2.connect(g2); g2.connect(soma);
    var ar = c.createBufferSource(), gA = c.createGain();
    ar.buffer = m.branco; ar.loop = true; gA.gain.value = P.sopro; ar.connect(gA); gA.connect(soma);
    var g = c.createGain(), garg = c.createGain(), lfo = c.createBufferSource(), lp = c.createBiquadFilter(), gl = c.createGain(), sobe = P.sobe || 0.25;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(P.vol, t + d * sobe);
    g.gain.setTargetAtTime(P.vol * 0.75, t + d * (sobe + 0.05), d * 0.15); g.gain.setTargetAtTime(0, t + d * 0.68, d * 0.09);
    lfo.buffer = m.branco; lfo.loop = true; lp.type = 'lowpass'; lp.frequency.value = P.ritmo || 24; lp.Q.value = 0.7; gl.gain.value = P.gargarejo * 22; garg.gain.value = 1;
    lfo.connect(lp); lp.connect(gl); gl.connect(garg.gain);
    var Q = [5, 8, 11], G = P.G || [1, 0.8, 0.45];
    P.F.forEach(function (F, j) {
      var f = c.createBiquadFilter(), k = c.createGain();
      f.type = 'bandpass'; f.Q.value = Q[j]; k.gain.value = G[j];
      f.frequency.setValueAtTime(F[0], t); f.frequency.linearRampToValueAtTime(F[1], t + d * 0.4); f.frequency.linearRampToValueAtTime(F[2], t + d);
      soma.connect(f); f.connect(k); k.connect(garg);
    });
    garg.connect(g); g.connect(s);
    [o, o2].forEach(function (x) { x.start(t); x.stop(t + d + 0.3); });
    [ar, lfo].forEach(function (x) { x.start(t, Math.random() * 1.9); x.stop(t + d + 0.3); });
    if (P.bolhas) bolhas(m, s, P.bolhas, t + d * 0.2, d * 0.7, 380, 850, P.vol * 0.12);
    return t + d + 0.3;
  }

  var CHAPA = [[1, 0.7, 0.16], [1.47, 1, 0.22], [2.09, 0.8, 0.17], [2.56, 0.65, 0.13], [3.39, 0.55, 0.10], [4.86, 0.4, 0.07], [6.31, 0.28, 0.05]];
  var FERRO = [[1, 1, 0.045], [1.83, 0.8, 0.04], [2.71, 0.7, 0.03], [4.12, 0.5, 0.022]];
  var TABUA = [[1, 0.9, 0.09], [1.71, 1, 0.07], [2.63, 0.8, 0.05], [4.1, 0.5, 0.035]];

  // ── tiro: estalo (<1 ms) + sopro + corpo saturado + mecanismo + reflexões + cauda ───────────
  function tiro(P) {
    return function (m, s, t) {
      var q = sat(m, s, P.k, P.vol), v = R(0.95, 1.05), i;
      ruido(m, q, 'highpass', 1500, 0, 0.5, P.estalo, t, 0.0004, 0.03);
      ruido(m, q, 'lowpass', P.sopro * v, 900, 0.5, P.forca, t, 0.0006, P.corpo);
      ruido(m, q, 'bandpass', P.peito * v, P.peito * 0.55, 0.7, P.forca * 1.6, t, 0.0006, P.corpo * 1.15);  // o "soco" entre 500 e 1500 Hz
      nota(m, q, 'triangle', P.f0 * v, P.f1, 0.045, P.forca, t, 0.0006, P.corpo * 0.9);
      if (P.mec) for (i = 0; i < 2; i++) modos(m, s, (i ? 1350 : 1750) * v, FERRO, 0.05, t + P.mec * (i + 1));  // o ferrolho vai e volta
      for (i = 0; i < P.ecos.length; i++) { var e = P.ecos[i]; ruido(m, s, 'bandpass', e[1] * v, e[1] * 0.6, 0.5, e[2], t + e[0] * R(0.92, 1.08), 0.03 + e[0] * 0.09, 0.24 + e[0] * 0.6); }
      return ruido(m, s, 'lowpass', P.cauda[0], P.cauda[1], 0.3, P.cauda[2], t + 0.02, 0.03, P.cauda[3]);
    };
  }
  // fora: três encostas devolvem o tiro. Dentro: as paredes devolvem em milésimos e a sala fecha em 0,4 s.
  var CASA = [[0.007, 2600, 0.55], [0.013, 2100, 0.42], [0.023, 1700, 0.34], [0.041, 1300, 0.24]];
  function par(nome, P, casa) {
    S[nome] = tiro(P);
    var C = {}; for (var k in P) C[k] = P[k];
    C.ecos = CASA; C.cauda = casa;
    S[nome + '-casa'] = tiro(C);
  }
  par('tiro-pistola', { k: 3.2, vol: 0.86, estalo: 1, sopro: 5200, peito: 1250, forca: 0.85, f0: 330, f1: 95, corpo: 0.15, mec: 0.045, ecos: [[0.13, 1500, 0.17], [0.29, 1050, 0.13], [0.52, 750, 0.09]], cauda: [2200, 450, 0.26, 1.1] }, [3800, 1200, 0.36, 0.38]);
  par('tiro-escopeta', { k: 4.5, vol: 0.98, estalo: 0.8, sopro: 3600, peito: 800, forca: 1.15, f0: 230, f1: 62, corpo: 0.28, mec: 0, ecos: [[0.14, 1300, 0.27], [0.33, 900, 0.2], [0.6, 650, 0.15]], cauda: [1900, 320, 0.38, 1.6] }, [2600, 800, 0.46, 0.55]);
  par('tiro-fuzil', { k: 4, vol: 0.94, estalo: 1.4, sopro: 6500, peito: 1500, forca: 0.95, f0: 280, f1: 80, corpo: 0.17, mec: 0.032, ecos: [[0.16, 1700, 0.2], [0.35, 1150, 0.15], [0.62, 800, 0.11]], cauda: [2600, 420, 0.3, 1.4] }, [4200, 1100, 0.42, 0.45]);
  S.explosao = function (m, s, t) {
    var q = sat(m, s, 5, 0.95);
    ruido(m, q, 'highpass', 900, 0, 0.5, 1.2, t, 0.0006, 0.05);
    ruido(m, q, 'lowpass', 2600, 260, 0.4, 1.3, t, 0.002, 0.62);
    ruido(m, q, 'bandpass', 620, 300, 0.6, 1.5, t + 0.01, 0.01, 0.75);
    nota(m, q, 'triangle', 130, 46, 0.16, 1.0, t, 0.001, 0.6);
    graos(m, s, 40, t + 0.25, 1.4, 900, 4200, 0.34);                                     // terra e lasca caindo
    ruido(m, s, 'bandpass', 700, 420, 0.5, 0.2, t + 0.38, 0.06, 0.7);                    // volta da encosta
    return ruido(m, s, 'lowpass', 900, 160, 0.3, 0.5, t + 0.05, 0.06, 2.1);
  };

  // ── recarga em peças: cada uma na sua fração do gesto ───────────────────────────────────────
  S['pente-sai'] = function (m, s, t) { modos(m, s, 1500, FERRO, 0.16, t); ruido(m, s, 'bandpass', 1100, 1900, 1.2, 0.13, t + 0.022, 0.01, 0.10); return modos(m, s, 900, FERRO, 0.09, t + 0.10); };
  S['pente-entra'] = function (m, s, t) { ruido(m, s, 'bandpass', 1700, 1000, 1.2, 0.14, t, 0.02, 0.07); var q = sat(m, s, 2.5, 0.28); nota(m, q, 'triangle', 300, 150, 0.03, 0.8, t + 0.075, 0.0008, 0.05); ruido(m, q, 'bandpass', 1500, 0, 0.7, 1.4, t + 0.075, 0.0006, 0.04); return modos(m, s, 1180, FERRO, 0.13, t + 0.077); };
  S.ferrolho = function (m, s, t) { modos(m, s, 1650, FERRO, 0.12, t); ruido(m, s, 'bandpass', 2300, 3200, 1.5, 0.11, t + 0.012, 0.02, 0.07); ruido(m, s, 'highpass', 1800, 0, 0.6, 0.26, t + 0.115, 0.0005, 0.025); return modos(m, s, 1240, FERRO, 0.13, t + 0.115); };
  S.cartucho = function (m, s, t) { ruido(m, s, 'bandpass', 1300, 900, 1.4, 0.13, t, 0.015, 0.05); modos(m, s, 1050, FERRO, 0.10, t + 0.05); return modos(m, s, 1900, FERRO, 0.13, t + 0.085); };
  S.vazio = function (m, s, t) { ruido(m, s, 'highpass', 2200, 0, 0.7, 0.16, t, 0.0004, 0.012); modos(m, s, 1480, FERRO, 0.09, t + 0.001); return modos(m, s, 2050, FERRO, 0.04, t + 0.055); };   // cão bate, gatilho volta
  S.recarregar = function (m, s, t) { S['pente-sai'](m, s, t); S['pente-entra'](m, s, t + 0.32); return S.ferrolho(m, s, t + 0.62); };
  S['trocar-arma'] = function (m, s, t) { pano(m, s, 1200, 2100, 0.2, t, 0.05, 0.13); modos(m, s, 980, FERRO, 0.09, t + 0.15); baque(m, s, 260, 1100, 0.13, t + 0.2, 0.06); return modos(m, s, 1420, FERRO, 0.05, t + 0.235); };

  // ── golpes e impactos ───────────────────────────────────────────────────────────────────────
  S['golpe-ar'] = function (m, s, t) { ruido(m, s, 'bandpass', R(480, 620), 1500, 1.3, 0.75, t, 0.095, 0.10); return ruido(m, s, 'bandpass', 2600, 1200, 0.8, 0.2, t + 0.03, 0.07, 0.08); };   // auge em ~0,1 s: junto do contato
  S['golpe-carne'] = function (m, s, t) { var q = sat(m, s, 3, 0.55), v = R(0.9, 1.1); nota(m, q, 'triangle', 260 * v, 120, 0.04, 0.55, t, 0.001, 0.10); ruido(m, q, 'bandpass', 1000 * v, 560, 0.6, 2.2, t, 0.0008, 0.07); graos(m, s, 3, t, 0.02, 1500, 2600, 0.4); return ruido(m, s, 'bandpass', 1500 * v, 480, 2.2, 0.9, t + 0.022, 0.012, 0.17); };
  S['golpe-metal'] = function (m, s, t) { var q = sat(m, s, 2.5, 0.32); ruido(m, q, 'bandpass', 1900, 900, 0.5, 1.2, t, 0.0004, 0.035); nota(m, q, 'triangle', 240, 130, 0.04, 0.6, t, 0.0008, 0.08); return modos(m, s, R(560, 660), CHAPA, 0.17, t); };
  S['golpe-madeira'] = function (m, s, t) { var q = sat(m, s, 2.8, 0.42), v = R(0.9, 1.1); ruido(m, q, 'bandpass', 1500 * v, 800, 0.6, 1.6, t, 0.0005, 0.03); modos(m, q, 215 * v, TABUA, 0.5, t); return graos(m, s, 5, t + 0.012, 0.07, 1400, 3600, 0.2); };   // oco e curto, com farpa
  S['golpe-terra'] = function (m, s, t) { baque(m, s, 170, 620, 0.42, t, 0.10); return graos(m, s, 9, t + 0.015, 0.16, 900, 3200, 0.2); };
  S['impacto-terra'] = function (m, s, t) { ruido(m, s, 'bandpass', 1500, 520, 0.7, 0.75, t, 0.0006, 0.055); graos(m, s, 9, t + 0.03, 0.24, 1100, 4200, 0.17); return ruido(m, s, 'lowpass', 700, 300, 0.4, 0.4, t, 0.002, 0.09); };   // fura e chove terra
  S['impacto-madeira'] = function (m, s, t) { var v = R(0.85, 1.15); ruido(m, s, 'bandpass', 2300 * v, 1000, 0.7, 0.7, t, 0.0004, 0.03); modos(m, s, 430 * v, TABUA, 0.17, t); return graos(m, s, 6, t + 0.02, 0.14, 1800, 5200, 0.16); };
  S['impacto-metal'] = function (m, s, t) { var v = R(0.8, 1.25); ruido(m, s, 'highpass', 2600, 0, 0.6, 0.5, t, 0.0004, 0.018); if (Math.random() < 0.4) nota(m, s, 'sine', R(3000, 3600), R(1500, 1900), 0.28, 0.05, t + 0.012, 0.02, 0.32); return modos(m, s, 1050 * v, CHAPA, 0.12, t); };   // às vezes a bala ricocheteia
  // confirmação para quem atira: agudo e seco, na faixa que a cauda do tiro deixa livre
  S.acerto = function (m, s, t) { ruido(m, s, 'bandpass', 2700, 1900, 1.2, 0.8, t, 0.0006, 0.055); nota(m, s, 'triangle', 1250, 820, 0.03, 0.26, t, 0.001, 0.07); return ruido(m, s, 'bandpass', 1200, 750, 1.2, 0.6, t + 0.022, 0.004, 0.09); };
  S['acerto-cabeca'] = function (m, s, t) { ruido(m, s, 'highpass', 2200, 0, 0.6, 0.55, t, 0.0004, 0.022); modos(m, s, R(1900, 2050), [[1, 1, 0.10], [1.52, 0.75, 0.08], [2.2, 0.4, 0.05]], 0.2, t); baque(m, s, 300, 1200, 0.22, t + 0.006, 0.06); return ruido(m, s, 'bandpass', 1700, 700, 1.6, 0.5, t + 0.045, 0.01, 0.12); };   // osso que quebra e o que vem depois

  // ── passos: calcanhar e ponta ───────────────────────────────────────────────────────────────
  S['passo-asfalto'] = function (m, s, t) { var v = R(0.88, 1.12); ruido(m, s, 'bandpass', 1300 * v, 800, 0.7, 0.30, t, 0.0008, 0.035); nota(m, s, 'triangle', 330 * v, 190, 0.02, 0.13, t, 0.001, 0.035); graos(m, s, 5, t + 0.012, 0.075, 2400, 5200, 0.10); return ruido(m, s, 'bandpass', 2100 * v, 1300, 0.7, 0.13, t + 0.06, 0.004, 0.04); };
  S['passo-terra'] = function (m, s, t) { var v = R(0.88, 1.12); ruido(m, s, 'bandpass', 620 * v, 380, 0.6, 0.42, t, 0.003, 0.07); graos(m, s, 7, t + 0.01, 0.10, 900, 2600, 0.12); return ruido(m, s, 'bandpass', 850 * v, 500, 0.7, 0.17, t + 0.065, 0.008, 0.06); };
  S['passo-capim'] = function (m, s, t) { var v = R(0.88, 1.12); ruido(m, s, 'bandpass', 520 * v, 0, 0.6, 0.22, t, 0.004, 0.05); graos(m, s, 7, t + 0.01, 0.13, 2600, 6000, 0.09); return ruido(m, s, 'bandpass', 3400 * v, 2200, 0.5, 0.13, t, 0.028, 0.12); };
  S['passo-madeira'] = function (m, s, t) { var v = R(0.9, 1.1); ruido(m, s, 'bandpass', 1400 * v, 800, 0.7, 0.34, t, 0.001, 0.04); modos(m, s, 240 * v, TABUA, 0.032, t); if (Math.random() < 0.3) ranger(m, s, t + 0.05, 0.16, 0.3); return ruido(m, s, 'bandpass', 1150 * v, 700, 0.9, 0.2, t + 0.07, 0.003, 0.04); };
  S['passo-agua'] = function (m, s, t) { ruido(m, s, 'bandpass', 1500, 600, 0.7, 0.35, t, 0.006, 0.16); graos(m, s, 5, t + 0.05, 0.16, 2200, 5200, 0.09); return bolhas(m, s, 5, t + 0.03, 0.14, 450, 1100, 0.09); };
  S.pulo = function (m, s, t) { pano(m, s, 900, 1900, 0.22, t, 0.05, 0.10); return ruido(m, s, 'bandpass', 1100, 700, 1.6, 0.16, t + 0.01, 0.03, 0.09); };   // roupa e o ar que sai
  S.pouso = function (m, s, t) { baque(m, s, 190, 620, 0.42, t, 0.09); baque(m, s, 210, 700, 0.2, t + 0.035, 0.07); pano(m, s, 1400, 900, 0.14, t + 0.03, 0.02, 0.1); return modos(m, s, 1250, FERRO, 0.025, t + 0.06); };

  // ── o Afogado ───────────────────────────────────────────────────────────────────────────────
  S['afogado-gemido'] = function (m, s, t) { return garganta(m, s, t, { f: R(72, 104), d: R(1.3, 2.3), curva: [1, 1.13, 1.02, 0.8], F: [[380, 640, 430], [880, 1130, 760], [2350, 2500, 2300]], sopro: 0.5, gargarejo: 0.45, vol: 0.42, bolhas: 7 }); };
  S['afogado-alerta'] = function (m, s, t) { return garganta(m, s, t, { f: R(105, 135), d: R(0.75, 1.1), curva: [0.8, 1.75, 1.6, 1.0], F: [[450, 780, 600], [1000, 1420, 1150], [2500, 2750, 2500]], sopro: 0.7, gargarejo: 0.35, vol: 0.34, bolhas: 2 }); };
  S['afogado-ataque'] = function (m, s, t) { ruido(m, s, 'bandpass', 1300, 2300, 1, 0.12, t, 0.09, 0.08); return garganta(m, s, t + 0.03, { f: R(150, 185), d: R(0.42, 0.56), sobe: 0.14, curva: [0.95, 1.35, 1.15, 0.6], treme: 0.07, F: [[520, 860, 560], [1200, 1650, 1100], [2500, 2850, 2400]], G: [1, 0.95, 0.6], sopro: 1.1, gargarejo: 0.4, ritmo: 34, vol: 0.34, bolhas: 1 }); };
  S['afogado-ferido'] = function (m, s, t) { return garganta(m, s, t, { f: R(118, 150), d: R(0.26, 0.38), sobe: 0.08, curva: [1.35, 1.1, 0.85, 0.7], treme: 0.06, F: [[640, 560, 420], [1250, 1080, 850], [2500, 2400, 2300]], sopro: 0.9, gargarejo: 0.5, ritmo: 30, vol: 0.36, bolhas: 2 }); };
  S['afogado-passo'] = function (m, s, t) { ruido(m, s, 'bandpass', 700, 380, 0.6, 0.3, t, 0.004, 0.08); bolhas(m, s, 2, t + 0.05, 0.1, 500, 900, 0.05); return ruido(m, s, 'bandpass', 1900, 1100, 0.8, 0.12, t + 0.09, 0.05, 0.17); };   // pisa e arrasta molhado
  S['afogado-queda'] = function (m, s, t) {
    garganta(m, s, t, { f: R(95, 118), d: 0.44, sobe: 0.1, curva: [1.1, 0.95, 0.7, 0.5], F: [[520, 460, 360], [1000, 900, 700], [2350, 2300, 2200]], sopro: 0.6, gargarejo: 0.6, vol: 0.42, bolhas: 3 });
    baque(m, s, 150, 560, 0.6, t + 0.34, 0.15); ruido(m, s, 'bandpass', 1500, 600, 0.7, 0.4, t + 0.345, 0.006, 0.2);     // o corpo e a água que sai dele
    baque(m, s, 210, 700, 0.2, t + 0.5, 0.07);                                                                          // o braço bate depois
    return bolhas(m, s, 6, t + 0.42, 0.4, 420, 900, 0.07);
  };
  // cada tipo se conhece pela voz antes de se ver: o Inchado borbulha fundo, o Corredor arfa, a Sirene cantarola sem palavra
  S['inchado-gemido'] = function (m, s, t) { var q = sat(m, s, 2, 0.8); bolhas(m, s, 16, t + 0.2, 1.7, 260, 620, 0.09); return garganta(m, q, t, { f: R(52, 66), d: R(1.9, 2.5), curva: [1, 0.92, 1.08, 0.78], treme: 0.07, F: [[330, 470, 360], [720, 900, 640], [2100, 2200, 2000]], sopro: 0.45, gargarejo: 0.75, ritmo: 13, vol: 0.5, bolhas: 9 }); };
  S['corredor-arfa'] = function (m, s, t) { for (var i = 0, x = t; i < 4; i++, x += 0.3) { ruido(m, s, 'bandpass', i % 2 ? 1500 : 950, i % 2 ? 1150 : 1300, 1.8, i % 2 ? 0.5 : 0.3, x, 0.06, 0.2); if (i % 2) garganta(m, s, x, { f: R(130, 160), d: 0.24, sobe: 0.2, curva: [1.1, 1, 0.9, 0.8], treme: 0.06, F: [[560, 640, 500], [1300, 1450, 1200], [2600, 2700, 2500]], sopro: 0.9, gargarejo: 0.4, ritmo: 34, vol: 0.24 }); } return t + 1.4; };
  S['sirene-canta'] = function (m, s, t) { return garganta(m, s, t, { f: R(228, 252), d: R(2.0, 2.4), sobe: 0.3, curva: [1, 1.19, 1.06, 0.89], treme: 0.012, rouco: 0.06, F: [[420, 560, 380], [980, 1150, 900], [2700, 2800, 2650]], G: [1, 0.55, 0.25], sopro: 0.3, gargarejo: 0.09, ritmo: 7, vol: 0.36, bolhas: 3 }); };
  // Sirene: o grito é áspero (a amplitude treme entre 60 e 90 Hz, o que o ouvido lê como perigo) e sobe como sirene
  S['sirene-grito'] = function (m, s, t) {
    var c = m.c, d = 1.95, g = c.createGain(), as = c.createGain(), l = c.createOscillator(), gl = c.createGain(), soma = c.createGain(), f0 = R(470, 520), i;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.2); g.gain.linearRampToValueAtTime(0.32, t + 0.5); g.gain.setValueAtTime(0.32, t + 1.45); g.gain.linearRampToValueAtTime(0, t + d);
    l.frequency.setValueAtTime(58, t); l.frequency.linearRampToValueAtTime(88, t + 1.2); l.frequency.linearRampToValueAtTime(52, t + d);
    as.gain.value = 0.62; gl.gain.value = 0.38; l.connect(gl); gl.connect(as.gain);
    [1, 1.414, 0.503].forEach(function (r, j) {
      var o = c.createOscillator(), k = c.createGain(); o.type = 'sawtooth'; k.gain.value = [1, 0.4, 0.5][j];
      o.frequency.setValueAtTime(f0 * 0.62 * r, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.9 * r, t + 0.62);
      for (i = 0; i < 6; i++) o.frequency.linearRampToValueAtTime(f0 * (i % 2 ? 2.02 : 1.8) * r * R(0.98, 1.02), t + 0.75 + i * 0.13);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.8 * r, t + d); o.connect(k); k.connect(soma); o.start(t); o.stop(t + d + 0.02);
    });
    var ar = c.createBufferSource(), gA = c.createGain(); ar.buffer = m.branco; ar.loop = true; gA.gain.value = 0.7; ar.connect(gA); gA.connect(soma); ar.start(t, Math.random()); ar.stop(t + d + 0.02);
    [[1050, 3, 1], [1950, 5, 0.9], [3250, 7, 0.55]].forEach(function (p) { var f = c.createBiquadFilter(), k = c.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(p[0] * 0.75, t); f.frequency.linearRampToValueAtTime(p[0], t + 0.6); f.Q.value = p[1]; k.gain.value = p[2]; soma.connect(f); f.connect(k); k.connect(as); });
    as.connect(g); g.connect(s); l.start(t); l.stop(t + d + 0.02);
    for (i = 1; i < 4; i++) ruido(m, s, 'bandpass', 1500 - i * 220, 900, 0.8, 0.09 / i, t + d - 0.25 + i * 0.16, 0.05, 0.3);  // o vale responde
    bolhas(m, s, 8, t + 0.1, 1.6, 420, 900, 0.05);
    return t + d + 0.7;
  };

  // ── portas, madeira e chapa ─────────────────────────────────────────────────────────────────
  // madeira e dobradiça prendem e soltam: dente de serra lentíssimo excitando modos, não garganta
  function ranger(m, s, t, vol, d) {
    var c = m.c, o = c.createOscillator(), g = c.createGain(), f0 = R(46, 74), i, n = Math.max(3, Math.round(d / 0.07));
    g.connect(s); g.gain.setValueAtTime(0, t);
    for (i = 1; i < n; i++) g.gain.linearRampToValueAtTime(vol * R(0.35, 1), t + i * d / n);   // aperta e alivia, e para de uma vez
    g.gain.linearRampToValueAtTime(0, t + d);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t);
    for (i = 1; i <= n; i++) o.frequency.linearRampToValueAtTime(f0 * (0.8 + 0.8 * i / n) * R(0.75, 1.4), t + i * d / n);
    [[640, 9, 0.7], [1180, 12, 1], [2350, 14, 0.6]].forEach(function (p) { var f = c.createBiquadFilter(), k = c.createGain(); f.type = 'bandpass'; f.frequency.value = p[0] * R(0.9, 1.1); f.Q.value = p[1]; k.gain.value = p[2]; o.connect(f); f.connect(k); k.connect(g); });
    o.start(t); o.stop(t + d + 0.08);
    return t + d + 0.06;
  }
  S.ranger = function (m, s, t) { return ranger(m, s, t, 0.35, R(0.42, 0.9)); };
  S.chapa = function (m, s, t) { ranger(m, s, t, 0.12, 0.4); return modos(m, s, R(190, 260), [[1, 1, 1.1], [1.62, 0.9, 0.9], [2.41, 0.8, 0.8], [3.9, 0.5, 0.5], [5.2, 0.3, 0.4]], 0.09, t + 0.3); };
  S['porta-abre'] = function (m, s, t) { modos(m, s, 1300, FERRO, 0.10, t); modos(m, s, 1700, FERRO, 0.07, t + 0.05); ranger(m, s, t + 0.07, 0.5, 0.5); return ruido(m, s, 'bandpass', 700, 0, 0.8, 0.2, t + 0.5, 0.003, 0.06); };   // trinco, dobradiça, batente
  S['porta-fecha'] = function (m, s, t) { ruido(m, s, 'bandpass', 500, 900, 0.8, 0.09, t, 0.2, 0.06); var q = sat(m, s, 2.5, 0.42); nota(m, q, 'triangle', 190, 95, 0.05, 0.8, t + 0.25, 0.001, 0.12); ruido(m, q, 'bandpass', 950, 560, 0.6, 1.9, t + 0.25, 0.001, 0.09); modos(m, s, 240, TABUA, 0.09, t + 0.25); return modos(m, s, 1150, FERRO, 0.11, t + 0.275); };

  // ── o corpo do jogador ──────────────────────────────────────────────────────────────────────
  S.dano = function (m, s, t) { baque(m, s, 170, 640, 0.6, t, 0.13); return garganta(m, s, t + 0.02, { f: R(118, 136), d: 0.24, sobe: 0.1, curva: [1.25, 1.1, 0.95, 0.85], treme: 0.02, rouco: 0.12, F: [[580, 640, 480], [1080, 1120, 950], [2450, 2500, 2350]], sopro: 0.35, gargarejo: 0.05, vol: 0.2 }); };   // pancada e o ar que sai
  S.morte = function (m, s, t) {
    var q = sat(m, s, 3, 0.4), i;
    nota(m, q, 'triangle', 170, 36, 1.6, 0.9, t, 0.01, 2.2); ruido(m, s, 'bandpass', 1500, 260, 0.6, 0.7, t, 0.06, 2.1);
    for (i = 0; i < 16; i++) { var f = R(200, 620), x = t + 0.35 + i * 0.13 + Math.random() * 0.1; nota(m, s, 'sine', f, f * 2, 0.06, 0.13 * (1 - i / 22), x, 0.012, 0.09); }
    return t + 2.7;
  };
  S.coracao = function (m, s, t) { var q = sat(m, s, 3.5, 0.5); nota(m, q, 'triangle', 112, 62, 0.06, 0.6, t, 0.008, 0.11); ruido(m, q, 'bandpass', 560, 320, 0.9, 1.9, t, 0.007, 0.09); nota(m, q, 'triangle', 96, 56, 0.06, 0.4, t + 0.2, 0.008, 0.12); return ruido(m, q, 'bandpass', 480, 290, 0.9, 1.3, t + 0.2, 0.007, 0.10); };
  // sem fôlego: puxa pela boca (mais agudo) e solta (mais grave e mais forte). Só ar, sem voz.
  S.respiracao = function (m, s, t) {
    var d = R(0.95, 1.05);
    [[t, 0.24, 0.24, [780, 1750, 2900], 0.5], [t + 0.52 * d, 0.09, 0.5, [560, 1250, 2450], 0.8]].forEach(function (p) {
      p[3].forEach(function (f, i) { ruido(m, s, 'bandpass', f * R(0.95, 1.05), f * (p[4] > 0.6 ? 0.8 : 1.12), 2.6, p[4] * [0.6, 0.5, 0.28][i], p[0], p[1], p[2]); });
    });
    return t + 1.15;
  };

  // ── mochila e saque ─────────────────────────────────────────────────────────────────────────
  S['mochila-abre'] = function (m, s, t) { pano(m, s, 1400, 2400, 0.10, t, 0.03, 0.12); for (var i = 0; i < 16; i++) ruido(m, s, 'bandpass', 2400 + i * 130, 0, 4, 0.2, t + 0.08 + i * 0.0135 * (1 - i * 0.015), 0.0004, 0.011); return t + 0.32; };   // pano e zíper subindo
  S['mochila-fecha'] = function (m, s, t) { for (var i = 0; i < 14; i++) ruido(m, s, 'bandpass', 4300 - i * 140, 0, 4, 0.18, t + i * 0.0125, 0.0004, 0.011); return pano(m, s, 1500, 700, 0.16, t + 0.19, 0.01, 0.09); };
  S['mochila-cheia'] = function (m, s, t) { pano(m, s, 1700, 1100, 0.13, t, 0.03, 0.08); baque(m, s, 240, 720, 0.14, t + 0.05, 0.05); return baque(m, s, 200, 600, 0.14, t + 0.17, 0.06); };   // empurra duas vezes e não entra
  S.pegar = function (m, s, t) { ruido(m, s, 'bandpass', 1700, 2900, 0.8, 0.16, t, 0.02, 0.07); return modos(m, s, R(620, 760), [[1, 0.6, 0.05], [2.3, 0.4, 0.035]], 0.14, t + 0.06); };
  S.largar = function (m, s, t) { ruido(m, s, 'bandpass', 1500, 900, 0.7, 0.10, t, 0.02, 0.06); var q = sat(m, s, 2, 0.24); nota(m, q, 'triangle', 260, 140, 0.03, 0.7, t + 0.10, 0.001, 0.06); return ruido(m, q, 'bandpass', 1100, 650, 0.6, 2.4, t + 0.10, 0.001, 0.06); };
  S.vasculhar = function (m, s, t) { var x = t; for (var i = 0; i < 7; i++) { x += R(0.07, 0.17); if (Math.random() < 0.6) pano(m, s, R(1100, 2400), R(900, 1800), R(0.10, 0.19), x, 0.02, 0.08); else modos(m, s, R(900, 1600), FERRO, R(0.018, 0.04), x); } return x + 0.12; };   // ~1 s: repetir enquanto vasculha
  S.comer = function (m, s, t) { var x = t; for (var k = 0; k < 3; k++) { graos(m, s, 14, x, 0.085, 900, 3400, 0.6 - k * 0.1); ruido(m, s, 'bandpass', 620, 460, 1.2, 0.35, x + 0.08, 0.02, 0.08); x += R(0.27, 0.33); } return x + 0.06; };
  S.beber = function (m, s, t) { for (var k = 0; k < 3; k++) { var x = t + 0.05 + k * 0.36; nota(m, s, 'sine', R(290, 340), R(560, 650), 0.07, 0.16, x, 0.012, 0.10); ruido(m, s, 'bandpass', 720, 1050, 3, 0.4, x, 0.015, 0.09); bolhas(m, s, 3, x + 0.07, 0.10, 500, 950, 0.10); } return t + 1.1; };
  S.curativo = function (m, s, t) { for (var i = 0; i < 26; i++) ruido(m, s, 'bandpass', 1700 + i * 55, 0, 1.2, R(0.10, 0.2), t + i * 0.011, 0.0004, 0.015); pano(m, s, 1300, 2100, 0.14, t + 0.46, 0.06, 0.13); return pano(m, s, 1500, 1000, 0.14, t + 0.75, 0.05, 0.12); };   // rasga, enrola, aperta

  // ── interface: papel e carimbo ──────────────────────────────────────────────────────────────
  S.menu = function (m, s, t) { ruido(m, s, 'bandpass', 1500, 1200, 1.2, 0.2, t, 0.001, 0.025); return ruido(m, s, 'bandpass', 2500, 1800, 1.4, 0.5, t, 0.002, 0.05); };
  S.confirmar = function (m, s, t) { baque(m, s, 230, 800, 0.24, t, 0.07); return ruido(m, s, 'bandpass', 1900, 1200, 0.9, 0.2, t + 0.012, 0.004, 0.06); };
  S.cancelar = function (m, s, t) { ruido(m, s, 'bandpass', 2200, 900, 1.1, 0.4, t, 0.012, 0.07); return ruido(m, s, 'bandpass', 1000, 620, 1, 0.3, t + 0.06, 0.003, 0.05); };   // a folha volta

  // ── o vale: bichos e música ─────────────────────────────────────────────────────────────────
  S.passaro = function (m, s, t) {   // frase de assobios curtos que descem, com o eco da encosta
    var base = R(2300, 2900), n = 2 + Math.floor(Math.random() * 3), x = t, i, k;
    for (i = 0; i < n; i++) {
      var d = R(0.07, 0.17), f = base * R(0.92, 1.12), g = f * (i === n - 1 ? 0.78 : R(1.04, 1.2));
      for (k = 0; k < 3; k++) nota(m, s, 'sine', f, g, d, [0.2, 0.045, 0.02][k], x + k * 0.19, 0.012, d * 1.5);
      x += d + R(0.05, 0.12);
    }
    return x + 0.65;
  };
  S.cigarra = function (m, s, t) {   // asa que bate ~110 vezes por segundo, cresce e morre
    var c = m.c, o = c.createOscillator(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), g = c.createGain(), d = R(2.1, 2.7);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(96, t); o.frequency.linearRampToValueAtTime(118, t + d * 0.35); o.frequency.linearRampToValueAtTime(88, t + d);
    a.type = b.type = 'bandpass'; a.frequency.value = 4300; b.frequency.value = 5600; a.Q.value = b.Q.value = 5;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1, t + d * 0.4); g.gain.setTargetAtTime(0, t + d * 0.6, d * 0.12);
    o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(s); o.start(t); o.stop(t + d);
    return t + d;
  };
  S.coruja = function (m, s, t) { [[0, 0.16], [0.34, 0.14], [0.58, 0.42]].forEach(function (p) { for (var k = 1; k < 4; k++) nota(m, s, 'sine', 415 * k, 385 * k, p[1], 0.2 / (k * k), t + p[0], 0.05, p[1] * 1.7); }); return t + 1.35; };
  S.batida = function (m, s, t) { var q = sat(m, s, 4, 0.4); nota(m, q, 'triangle', 150, 62, 0.07, 0.8, t, 0.002, 0.16); nota(m, q, 'triangle', 470, 230, 0.05, 0.5, t, 0.002, 0.10); return ruido(m, q, 'bandpass', 780, 440, 0.8, 2.6, t, 0.002, 0.10); };   // couro molhado: o corpo está em 200–700 Hz, onde o celular ainda toca
  S.tique = function (m, s, t) { return ruido(m, s, 'bandpass', 3400, 2900, 3, 0.6, t, 0.001, 0.03); };
  S.nota = function (m, s, t) { nota(m, s, 'sine', 220, 0, 0, 0.3, t, 0.03, 3.4); nota(m, s, 'sine', 440.8, 0, 0, 0.16, t, 0.02, 2.4); nota(m, s, 'triangle', 661.6, 0, 0, 0.05, t, 0.01, 1.4); return nota(m, s, 'sine', 1107, 0, 0, 0.02, t, 0.004, 0.5); };   // sino afundado; o tom muda na hora de tocar

  // laços: enchem de t até t + d; quem os guarda faz a emenda. As ondas fecham um número inteiro de voltas em d.
  S['laco-grilos'] = function (m, s, t, d) {
    [[4480, 1, 0.45, 1.1], [3870, 0.45, 0.7, 1.9]].forEach(function (g) {     // um perto, outro longe
      for (var x = t + R(0, 0.4); x < t + d - 0.3; x += R(g[2], g[3])) for (var i = 0, n = 3 + Math.floor(Math.random() * 2), f = g[0] * R(0.985, 1.015); i < n; i++) nota(m, s, 'sine', f, f * 0.985, 0.018, 0.2 * g[1], x + i * 0.034, 0.006, 0.022);
    });
  };
  function volta(f, d) { return Math.max(1, Math.round(f * d)) / d; }
  S['laco-bordao'] = function (m, s, t, d) {   // mi menor aberto, o tom da viola: cada voz entra e sai no seu tempo
    var c = m.c;
    [[123.5, 1, 0, 0.24], [164.8, 2, 0.4, 0.30], [196, 1, 0.55, 0.16], [246.9, 3, 0.75, 0.10], [329.6, 2, 0.1, 0.10]].forEach(function (p) {
      var g = c.createGain(), f = c.createBiquadFilter(), l = c.createOscillator(), a = c.createGain(), af = c.createGain(), fase = p[2] * 6.2832;
      f.type = 'lowpass'; f.frequency.value = 780; f.Q.value = 0.8; g.gain.value = p[3] * 0.5;
      l.setPeriodicWave(c.createPeriodicWave(new Float32Array([0, Math.sin(fase)]), new Float32Array([0, Math.cos(fase)]), { disableNormalization: true })); l.frequency.value = p[1] / d; a.gain.value = p[3] * 0.42; af.gain.value = 340;
      l.connect(a); l.connect(af); a.connect(g.gain); af.connect(f.frequency);
      [-0.0021, 0.0024].forEach(function (x) { var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = volta(p[0] * (1 + x), d); o.connect(f); o.start(t); });
      f.connect(g); g.connect(s); l.start(t);
    });
  };
  // perseguição: um cacho agudo entre o 2º e o 3º formante do gemido (1130 e 2350 Hz), para não o cobrir
  S['laco-tenso'] = function (m, s, t, d) {
    var c = m.c, f = c.createBiquadFilter(), g = c.createGain(), f2 = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1580; f.Q.value = 2.2; f2.type = 'highpass'; f2.frequency.value = 1150; f2.Q.value = 0.7;
    [[1396.9, 9], [1480, 11], [1661.2, 14]].forEach(function (p) {
      var k = c.createGain(), l = c.createOscillator(), a = c.createGain(), o = c.createOscillator();
      k.gain.value = 0.16; l.type = 'triangle'; l.frequency.value = volta(p[1] * 0.62, d); a.gain.value = 0.13; l.connect(a); a.connect(k.gain);
      o.type = 'sawtooth'; o.frequency.value = volta(p[0], d); o.connect(k); k.connect(f); o.start(t); l.start(t);
    });
    var l2 = c.createOscillator(), a2 = c.createGain(); l2.frequency.value = 2 / d; a2.gain.value = 0.35; g.gain.value = 0.6; l2.connect(a2); a2.connect(g.gain); l2.start(t);
    f.connect(f2); f2.connect(g); g.connect(s);
  };
  S.pecas = { R: R, env: env, ruido: ruido, nota: nota, sat: sat, modos: modos, graos: graos, bolhas: bolhas, baque: baque, pano: pano, garganta: garganta, ranger: ranger, tiro: tiro, CASA: CASA, FERRO: FERRO, CHAPA: CHAPA, TABUA: TABUA };
  return S;
})();
// os sons dos arquivos 16 a 19, feitos com as peças daqui
[SonsDeArma(SomReceitas.pecas), SonsDeUso(SomReceitas.pecas), SonsDoLugar(SomReceitas.pecas), Viola.SONS].forEach(function (L) { for (var n in L) { SomReceitas[n] = L[n][2]; if (L[n][0]) Som.registrar(n, L[n][0], L[n][1]); } });
