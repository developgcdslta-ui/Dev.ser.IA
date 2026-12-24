// O som do que se dirige: motor contínuo com rotação e carga, pneu no chão, derrapagem, vento, buzina, catraca da
// bicicleta, e os golpes avulsos (partida, porta, batida, ferramenta). Tudo gerado aqui, sem ativo.
//
// O motor é um laço curto de explosões do cilindro, calculado na carga, em duas camadas: a mansa e a de acelerador
// aberto. A rotação é só a velocidade de leitura (`playbackRate`), então o contínuo custa uns 12 nós e nenhuma conta
// por amostra. Nasce ao entrar e some ao sair.
var SomMotor = (function () {
  var TAXA = 22050;
  // explosões por segundo na marcha lenta do laço, quantas no laço, tom do escapamento (Hz), aspereza, volume
  var MOTORES = {
    moto: { base: 26, n: 26, tom: [96, 210, 640], rouco: 0.5, volta: 0.022, vol: 0.5, de: 0.75, ate: 4.4 },
    sedan: { base: 34, n: 40, tom: [74, 150, 420], rouco: 0.28, volta: 0.03, vol: 0.42, de: 0.72, ate: 3.7 },
    picape: { base: 27, n: 32, tom: [58, 118, 330], rouco: 0.6, volta: 0.034, vol: 0.5, de: 0.78, ate: 3.3 },
  };
  var dados = Object.create(null), S = null, sorte = Sorte.de(23, 5, 1);

  /** O laço de `n` explosões: cada uma é um estalo seguido do eco do cano. `duro` = acelerador aberto. */
  function cozinhar(M, duro) {
    var passo = Math.round(TAXA / M.base), N = passo * M.n, d = new Float32Array(N), i, j, k, pico = 0, cauda = Math.min(N, Math.round(TAXA * M.volta * 5)), rum = 0;
    for (k = 0; k < M.n; k++) {
      var q = 1 + (sorte() - 0.5) * (duro ? 0.35 : 0.5) * (0.4 + M.rouco), o = k * passo + Math.round((sorte() - 0.5) * passo * 0.05 * (1 + M.rouco)), f = 1 + (sorte() - 0.5) * 0.05;
      for (j = 0; j < cauda; j++) {
        var s = j / TAXA, e = Math.exp(-s / M.volta), w = Math.PI * 2 * s * f;
        rum = rum * 0.6 + (sorte() * 2 - 1) * 0.4;
        var v = e * (0.55 * Math.sin(w * M.tom[0]) + Math.sin(w * M.tom[1] + 0.6) * (duro ? 0.8 : 0.7)) + Math.exp(-s / (M.volta * 0.4)) * (Math.sin(w * M.tom[2]) * (duro ? 0.9 : 0.75) + rum * (duro ? 1.1 : 0.7) * (0.4 + M.rouco));
        i = (o + j) % N; if (i < 0) i += N; d[i] += v * q;
      }
    }
    for (i = 0; i < N; i++) { d[i] = Math.tanh(d[i] * (duro ? 0.95 : 0.6)); if (Math.abs(d[i]) > pico) pico = Math.abs(d[i]); }
    for (i = 0; i < N; i++) d[i] /= pico;
    return d;
  }
  function catraca() { // 24 estalinhos da roda livre
    var p = Math.round(TAXA / 24), d = new Float32Array(p * 24), k, j;
    for (k = 0; k < 24; k++) for (j = 0; j < 160; j++) d[k * p + j] += Math.exp(-j / 26) * (sorte() * 2 - 1) * (0.5 + sorte() * 0.2) + Math.exp(-j / 40) * Math.sin(j * 1.1) * 0.3;
    return d;
  }
  function preparar() { for (var id in MOTORES) if (!dados[id]) dados[id] = [cozinhar(MOTORES[id], false), cozinhar(MOTORES[id], true)]; if (!dados.bicicleta) dados.bicicleta = [catraca()]; }

  function noBuffer(c, d) { if (d.b) return d.b; var b = d.b = c.createBuffer(1, d.length, TAXA); b.getChannelData(0).set(d); return b; }
  function laco(c, buffer, destino, v) { var s = c.createBufferSource(), g = c.createGain(); s.buffer = buffer; s.loop = true; g.gain.value = v || 0; s.connect(g); g.connect(destino); s.start(0, Math.random() * buffer.duration); return { s: s, g: g.gain, r: s.playbackRate }; }
  function filtro(c, tipo, f, q, destino) { var b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(destino); return b; }
  function ligar(m, id) {
    var c = m.c, D = dados[id], bici = id === 'bicicleta';
    S = { c: c, id: id, fim: c.createGain(), nos: [] };
    S.fim.gain.value = 0; S.fim.connect(m.fx); S.fim.gain.setTargetAtTime(1, c.currentTime, 0.12);
    S.passa = filtro(c, 'lowpass', 900, 0.6, S.fim);
    S.manso = laco(c, noBuffer(c, D[0]), S.passa, 0); S.nos.push(S.manso.s);
    if (!bici) { S.duro = laco(c, noBuffer(c, D[1]), S.passa, 0); S.nos.push(S.duro.s); }
    // chão e vento: o mesmo ruído branco da mesa, em faixas diferentes
    S.chaoF = filtro(c, 'bandpass', 500, 0.5, S.fim); S.chao = laco(c, m.branco, S.chaoF, 0); S.nos.push(S.chao.s);
    S.ventoF = filtro(c, 'bandpass', 700, 0.4, S.fim); S.vento = laco(c, m.branco, S.ventoF, 0); S.vento.r.value = 0.7; S.nos.push(S.vento.s);
    S.gritoF = filtro(c, 'bandpass', 950, 9, S.fim); S.grito = laco(c, m.branco, S.gritoF, 0); S.nos.push(S.grito.s);
    if (!bici) { // buzina: duas notas que brigam um pouco
      S.buzG = c.createGain(); S.buzG.gain.value = 0; S.buzG.connect(filtro(c, 'lowpass', id === 'moto' ? 3200 : 2300, 0.8, S.fim));
      (id === 'moto' ? [612] : id === 'picape' ? [311, 392] : [415, 523]).forEach(function (f) { var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(S.buzG); o.start(); S.nos.push(o); });
    }
  }
  function parar() {
    if (!S) return;
    var X = S, t = X.c.currentTime; S = null;
    X.fim.gain.cancelScheduledValues(t); X.fim.gain.setTargetAtTime(0, t, 0.09);
    X.nos.forEach(function (n) { try { n.stop(t + 0.5); } catch (e) { /* já parado */ } });
    setTimeout(function () { try { X.fim.disconnect(); } catch (e) { /* contexto fechado */ } }, 700);
  }
  function ir(p, v, t, k) { p.setTargetAtTime(v, t, k); }
  var espera = 0;
  /** Uma vez por passo, com o veículo V de 64-veiculos. */
  function atualizar(V, dt, buzina, comando) {
    var m = Som.canal ? Som.canal() : null;
    if (!m) return;
    if (S && (S.id !== V.id || S.c !== m.c)) parar();
    if (!S) { preparar(); ligar(m, V.id); }
    espera -= dt; if (espera > 0 && !(buzina !== S.tocando)) return;
    espera = 0.03;
    var t = S.c.currentTime, v = Math.abs(V.vf), M = MOTORES[V.id], rapido = limitar(v / 24, 0, 1), dentro = V.carro && Veiculos.camera === 1 ? 1 : 0, chao = V.noAr ? 0 : 1, macio = V.solo !== 'asfalto';
    if (M) {
      var liga = V.motor ? (V.engasgo > 0 ? 0.25 : 1) : 0, carga = comando.acel > 0 && V.troca <= 0 ? 1 : 0, r = M.de + (M.ate - M.de) * limitar(V.rot, 0, 1.1);
      if (V.vida < V.D.vida * 0.2) r *= 0.94 + Math.random() * 0.1;
      ir(S.manso.r, r, t, 0.04); ir(S.duro.r, r * 1.003, t, 0.04);
      ir(S.manso.g, liga * M.vol * (0.75 - 0.35 * carga), t, 0.05); ir(S.duro.g, liga * M.vol * carga * (0.5 + 0.5 * V.rot), t, carga ? 0.05 : 0.09);
      ir(S.passa.frequency, (1100 + 2600 * V.rot * (0.35 + 0.65 * carga)) * (dentro ? 0.5 : 1), t, 0.06);
      if (buzina !== S.tocando) { S.tocando = buzina; ir(S.buzG.gain, buzina ? 0.17 : 0, t, 0.012); }
    } else { // bicicleta: a catraca estala quando se para de pedalar; pedalando, só a corrente
      ir(S.manso.r, limitar(v * 0.42, 0.2, 2.6), t, 0.05); ir(S.manso.g, v > 0.6 ? (comando.acel > 0 ? 0.03 : 0.13) : 0, t, 0.04); S.passa.frequency.value = 5200;
    }
    ir(S.chaoF.frequency, (macio ? 260 : 620) + 520 * rapido, t, 0.1); ir(S.chao.g, chao * rapido * (macio ? 0.34 : 0.17) * (V.carro ? 1 : 0.6) * (dentro ? 0.7 : 1), t, 0.07);
    ir(S.ventoF.frequency, 420 + 900 * rapido, t, 0.15); ir(S.vento.g, rapido * rapido * (V.carro ? (dentro ? 0.05 : 0.09) : 0.2), t, 0.12);
    ir(S.gritoF.frequency, macio ? 420 : 820 + 260 * limitar(v / 20, 0, 1) + Math.random() * 40, t, 0.05); S.gritoF.Q.value = macio ? 0.8 : 9; ir(S.grito.g, limitar(V.derrapa, 0, 1) * (macio ? 0.28 : 0.95) * limitar(v / 5, 0, 1), t, 0.04);
  }
  function pausar(p) { if (p && S && S.buzG) { S.tocando = false; S.buzG.gain.setTargetAtTime(0, S.c.currentTime, 0.02); } }

  // ── golpes avulsos: receitas para a LISTA de 20-som ─────────────────────────────────────
  function ruido(m, d, t, seg, tipo, f0, f1, q, v) { var c = m.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = m.branco; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + seg); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + seg); s.connect(f); f.connect(g); g.connect(d); s.start(t, Math.random()); s.stop(t + seg + 0.02); return t + seg; }
  function nota(m, d, t, seg, tipo, f0, f1, v, ataque) { var c = m.c, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + seg); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (ataque || 0.005)); g.gain.exponentialRampToValueAtTime(0.0005, t + seg); o.connect(g); g.connect(d); o.start(t); o.stop(t + seg + 0.02); return t + seg; }
  function arranque(m, d, t, seg, pega) { // o motorzinho de partida gira em soquinhos e cansa
    var n = Math.floor(seg / 0.105), i; for (i = 0; i < n; i++) { var u = t + i * 0.105, k = pega ? 1 : 1 - 0.35 * i / n; nota(m, d, u, 0.1, 'sawtooth', 150 * k, 112 * k, 0.16); ruido(m, d, u, 0.075, 'bandpass', 1500 * k, 900 * k, 1.5, 0.22); nota(m, d, u, 0.09, 'triangle', 124 * k, 96 * k, 0.26); }
    return t + n * 0.105;
  }
  var R = {
    'partida': [[12, 1.8, 2, 1.1], function (m, d, t) { var u = arranque(m, d, t, 0.42, true); nota(m, d, u, 0.5, 'sawtooth', 44, 88, 0.3, 0.05); ruido(m, d, u, 0.5, 'lowpass', 420, 1300, 0.6, 0.6); return u + 0.52; }],
    'partida-falha': [[12, 1.6, 2, 1.6], function (m, d, t) { var u = arranque(m, d, t, 1.15, false); nota(m, d, u, 0.22, 'sawtooth', 66, 34, 0.2); ruido(m, d, u, 0.16, 'bandpass', 800, 300, 0.8, 0.5); return u + 0.25; }],
    'motor-morre': [[12, 1, 2, 0.8, 0, 12000], function (m, d, t) { var i, u = t; for (i = 0; i < 6; i++) { nota(m, d, u, 0.09, 'sawtooth', 88 - i * 8, 48 - i * 3, 0.3 - i * 0.03); ruido(m, d, u, 0.05, 'bandpass', 900, 420, 0.8, 0.55); u += 0.05 + i * 0.02; } return u + 0.1; }],
    'motor-falha': [[12, 1, 1, 0.5, 0, 12000], function (m, d, t) { ruido(m, d, t, 0.09, 'bandpass', 500, 180, 0.8, 1); nota(m, d, t, 0.14, 'sawtooth', 90, 36, 0.4); return ruido(m, d, t + 0.17, 0.08, 'bandpass', 380, 150, 0.8, 0.7); }],
    'porta-carro': [[8, 2, 1, 0.5], function (m, d, t) { nota(m, d, t, 0.03, 'square', 900, 500, 0.12); ruido(m, d, t, 0.05, 'bandpass', 2400, 1300, 2, 0.5); nota(m, d, t + 0.07, 0.24, 'sawtooth', 190, 260, 0.035); return ruido(m, d, t + 0.07, 0.3, 'bandpass', 420, 640, 5, 0.18); }],
    'porta-carro-fecha': [[12, 1.3, 1, 0.5], function (m, d, t) { nota(m, d, t, 0.18, 'triangle', 190, 78, 0.5); ruido(m, d, t, 0.13, 'bandpass', 760, 330, 0.7, 1); ruido(m, d, t + 0.015, 0.06, 'bandpass', 2600, 1700, 2, 0.8); return nota(m, d, t + 0.02, 0.16, 'triangle', 310, 280, 0.06); }],
    'montar': [[6, 1.8, 1, 0.5], function (m, d, t) { ruido(m, d, t, 0.14, 'bandpass', 500, 280, 1, 0.4); nota(m, d, t + 0.16, 0.12, 'triangle', 170, 120, 0.2); return ruido(m, d, t + 0.16, 0.12, 'bandpass', 1900, 1200, 4, 0.25); }],
    'macaneta': [[6, 1.4, 1, 0.3], function (m, d, t) { ruido(m, d, t, 0.035, 'bandpass', 2700, 1900, 4, 0.8); nota(m, d, t + 0.09, 0.04, 'square', 420, 300, 0.12); return ruido(m, d, t + 0.09, 0.04, 'bandpass', 1900, 1300, 4, 0.8); }],
    'batida-carro': [[26, 1.5, 3, 1.1], function (m, d, t) { nota(m, d, t, 0.28, 'triangle', 170, 52, 0.6); ruido(m, d, t, 0.22, 'bandpass', 1300, 380, 0.5, 1); ruido(m, d, t + 0.01, 0.4, 'bandpass', 780, 420, 3.5, 0.75); [331, 547, 893].forEach(function (f, i) { nota(m, d, t + i * 0.008, 0.36 - i * 0.07, 'triangle', f * (0.96 + Math.random() * 0.08), f * 0.93, 0.12); }); var i; for (i = 0; i < 7; i++) ruido(m, d, t + 0.05 + i * 0.05 + Math.random() * 0.04, 0.03, 'bandpass', 4200 + Math.random() * 2600, 3600, 9, 0.35 - i * 0.035); return t + 0.6; }],
    'atropelo': [[14, 2.2, 3, 0.5], function (m, d, t) { nota(m, d, t, 0.15, 'triangle', 180, 74, 0.55); ruido(m, d, t, 0.11, 'bandpass', 700, 330, 0.7, 1); nota(m, d, t + 0.02, 0.2, 'triangle', 214, 170, 0.12); return ruido(m, d, t + 0.09, 0.15, 'bandpass', 520, 300, 1, 0.4); }],
    'pneu-fura': [[14, 1.3, 2, 1.2], function (m, d, t) { ruido(m, d, t, 0.06, 'lowpass', 2500, 500, 0.7, 1); ruido(m, d, t + 0.05, 1, 'bandpass', 4200, 1500, 1.2, 0.35); return t + 1.06; }],
    'campainha': [[22, 0.45, 2, 1.1], function (m, d, t) { [0, 0.15].forEach(function (a) { nota(m, d, t + a, 0.75, 'sine', 2350, 2343, 0.32, 0.002); nota(m, d, t + a, 0.4, 'sine', 5210, 5200, 0.12, 0.002); nota(m, d, t + a, 0.95, 'sine', 2371, 2368, 0.2, 0.002); }); return t + 1.1; }],
    'despejar': [[6, 1.2, 1, 0.9], function (m, d, t) { var i; ruido(m, d, t, 0.85, 'bandpass', 900, 1300, 1.2, 0.22); for (i = 0; i < 9; i++) nota(m, d, t + 0.05 + i * 0.085 + Math.random() * 0.03, 0.06, 'sine', 330 + Math.random() * 240, 620 + Math.random() * 260, 0.16); return t + 0.88; }],
    'ferramenta': [[8, 1.3, 1, 0.8], function (m, d, t) { var i; for (i = 0; i < 6; i++) ruido(m, d, t + i * 0.055, 0.025, 'bandpass', 3100, 2300, 5, 0.6); nota(m, d, t + 0.48, 0.18, 'triangle', 1240, 1180, 0.16); return ruido(m, d, t + 0.48, 0.09, 'bandpass', 1700, 900, 2, 0.8); }],
  };
  for (var nome in R) { SomReceitas[nome] = R[nome][1]; Som.registrar(nome, R[nome][0], R[nome][0][3] > 0.75 ? 1 : 2); }

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.motor = {
    estado: function () { return { tocando: S ? S.id : '', nos: S ? S.nos.length : 0, manso: S && S.manso.g.value, duro: S && S.duro ? S.duro.g.value : 0, volta: S && S.manso.r.value, buzina: S && S.buzG ? S.buzG.gain.value : 0 }; },
    /** Força média (RMS), pico e salto na emenda de cada laço. */
    lacos: function () { preparar(); var r = {}; for (var id in dados) r[id] = dados[id].map(function (d) { var s = 0, p = 0, i; for (i = 0; i < d.length; i++) { s += d[i] * d[i]; p = Math.max(p, Math.abs(d[i])); } return [Math.sqrt(s / d.length), p, Math.abs(d[0] - d[d.length - 1]), d.length / TAXA]; }); return r; },
  };
  Sistemas.registrar({ nome: 'som-motor', ordem: 23, iniciar: preparar, descartar: parar });
  return { atualizar: atualizar, parar: parar, pausar: pausar, get tocando() { return S ? S.id : ''; }, get nos() { return S ? S.nos.length : 0; } };
})();
