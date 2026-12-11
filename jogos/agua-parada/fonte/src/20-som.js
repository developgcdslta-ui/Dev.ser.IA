// Som 100% gerado no código (WebAudio): zero bytes de ativo. Num jogo grande, música gravada é o
// que mais come os 6 MB (3 min de OGG a 64 kbps ≈ 1,4 MB); sintetize ou use trechos curtos em loop.
var Som = (function () {
  var ctx = null;
  var mestre = null;
  var ligado = true;
  var pausado = false;
  var ruidoBuf = null;
  var relogioMusica = null;
  var proximaBatida = 0;
  var passo = 0;

  function garantir() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      mestre = ctx.createGain();
      mestre.gain.value = 0.55;
      mestre.connect(ctx.destination);
      ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      var d = ruidoBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  function podeTocar() { return ligado && !pausado && garantir() && ctx.state !== 'closed'; }

  function tom(freq, dur, tipo, vol, quando, freqFim) {
    if (!podeTocar()) return;
    var t0 = quando || ctx.currentTime;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (freqFim) o.frequency.exponentialRampToValueAtTime(freqFim, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(mestre);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function ruido(dur, vol, filtroHz) {
    if (!podeTocar()) return;
    var t0 = ctx.currentTime;
    var s = ctx.createBufferSource();
    s.buffer = ruidoBuf;
    var f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filtroHz || 900;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.1, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(mestre);
    s.start(t0); s.stop(t0 + dur);
  }

  // Música: arpejo pentatônico com baixo, 92 bpm, agendado à frente (sem engasgo quando o qps cai).
  var ESCALA = [0, 3, 5, 7, 10, 12, 15];
  var PADRAO = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 2, 3];
  function agendarMusica() {
    if (!podeTocar() || ctx.state !== 'running') return;
    var batida = 60 / 92 / 2;
    while (proximaBatida < ctx.currentTime + 0.25) {
      if (proximaBatida < ctx.currentTime) proximaBatida = ctx.currentTime + 0.02;
      var raiz = [57, 53, 55, 50][Math.floor(passo / 16) % 4];
      var nota = raiz + 12 + ESCALA[PADRAO[passo % 16]];
      tom(440 * Math.pow(2, (nota - 69) / 12), batida * 0.9, 'triangle', 0.045, proximaBatida);
      if (passo % 4 === 0) tom(440 * Math.pow(2, (raiz - 12 - 69) / 12), batida * 3.6, 'sine', 0.07, proximaBatida);
      proximaBatida += batida;
      passo++;
    }
  }
  function ligarMusica() {
    if (relogioMusica || !podeTocar()) return;
    proximaBatida = ctx.currentTime + 0.05;
    relogioMusica = setInterval(protegido(agendarMusica, 'musica'), 100);
  }
  function pararMusica() { if (relogioMusica) { clearInterval(relogioMusica); relogioMusica = null; } }

  function aplicar() {
    if (!ctx) return;
    if (ligado && !pausado) {
      if (ctx.state === 'suspended') ctx.resume().catch(function () { /* o navegador pede um toque */ });
      ligarMusica();
    } else {
      pararMusica();
      if (ctx.state === 'running') ctx.suspend().catch(function () {});
    }
  }

  /** Navegador: o áudio só nasce depois de um toque ou tecla. No Console pode tocar direto. */
  function desbloquear() { if (garantir()) aplicar(); }
  window.addEventListener('pointerdown', protegido(desbloquear, 'som'), true);
  window.addEventListener('keydown', protegido(desbloquear, 'som'), true);

  return {
    iniciar: function (somLigado) { ligado = somLigado !== false; if (NO_CONSOLE) desbloquear(); },
    ligado: function () { return ligado; },
    alternar: function () { ligado = !ligado; garantir(); aplicar(); if (ligado) tom(880, 0.08, 'square', 0.08); return ligado; },
    pausar: function (p) { pausado = !!p; aplicar(); },
    menu: function () { tom(660, 0.06, 'square', 0.06); },
    confirmar: function () { tom(523, 0.07, 'square', 0.07); tom(784, 0.09, 'square', 0.06, ctx ? ctx.currentTime + 0.06 : 0); },
    pulo: function () { tom(260, 0.18, 'square', 0.07, 0, 620); },
    passo: function () { ruido(0.05, 0.05, 500); },
    pouso: function () { ruido(0.09, 0.09, 380); },
    coletar: function () {
      if (!podeTocar()) return;
      var t0 = ctx.currentTime;
      [0, 4, 7, 12].forEach(function (s, i) { tom(784 * Math.pow(2, s / 12), 0.16, 'triangle', 0.09, t0 + i * 0.05); });
    },
    vitoria: function () {
      if (!podeTocar()) return;
      var t0 = ctx.currentTime;
      [0, 4, 7, 12, 7, 12, 16].forEach(function (s, i) { tom(523 * Math.pow(2, s / 12), 0.28, 'triangle', 0.1, t0 + i * 0.11); });
    },
  };
})();
