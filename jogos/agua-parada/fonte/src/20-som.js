// Som 100% gerado no código (WebAudio): zero bytes de ativo. Três camadas: efeitos com posição, o vale
// (vento, insetos, água longe, rangidos) e uma música tensa e baixa que cresce quando há perseguição.
// `montar` monta a mesa de som em QUALQUER contexto: o do jogo ou um OfflineAudioContext, que é como o
// teste mede nível, duração e estouro sem precisar ouvir.
var Som = (function () {
  var ctx = null, mesa = null;
  var ligado = true, pausado = false, volume = 0.8;
  var relogio = null;              // setInterval do ambiente e da música (só com o som tocando)
  var MAX_VOZES = 14, MAX_COM_PRIORIDADE = 18;
  var fimDaVoz = new Float64Array(MAX_COM_PRIORIDADE);
  var ultimaVez = Object.create(null); // nome → hora do último: dois avisos do mesmo golpe são um som só

  function garantir() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); mesa = montar(ctx); mesa.mestre.gain.value = volume; } catch (e) { ctx = null; mesa = null; }
    return ctx;
  }
  function podeTocar() { return ligado && !pausado && !!garantir() && ctx.state !== 'closed'; }

  // ── a mesa: mestre → abafador (debaixo d'água) → limitador → saída ──────────────────────────
  function montar(c) {
    var m = { c: c };
    m.mestre = c.createGain();
    m.abafador = c.createBiquadFilter(); m.abafador.type = 'lowpass'; m.abafador.frequency.value = 18000; m.abafador.Q.value = 0.3;
    m.limitador = c.createDynamicsCompressor();
    m.limitador.threshold.value = -12; m.limitador.knee.value = 8; m.limitador.ratio.value = 14; m.limitador.attack.value = 0.002; m.limitador.release.value = 0.16;
    m.teto = c.createGain(); m.teto.gain.value = 0.72;   // o compressor soma ganho sozinho: segura o pico abaixo de 1
    m.mestre.connect(m.abafador); m.abafador.connect(m.limitador); m.limitador.connect(m.teto); m.teto.connect(c.destination);
    m.fx = c.createGain(); m.fx.gain.value = 1; m.fx.connect(m.mestre);
    m.ambiente = c.createGain(); m.ambiente.gain.value = 0.6; m.ambiente.connect(m.mestre);
    m.musica = c.createGain(); m.musica.gain.value = 1; m.musica.connect(m.mestre);
    m.branco = ruidoBranco(c, 2); m.marrom = ruidoMarrom(c, 5);
    return m;
  }
  function ruidoBranco(c, seg) {
    var b = c.createBuffer(1, Math.floor(c.sampleRate * seg), c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  /** Ruído grave (vento, água): passeio aleatório com a emenda disfarçada para tocar em laço. */
  function ruidoMarrom(c, seg) {
    var n = Math.floor(c.sampleRate * seg), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), v = 0, i;
    for (i = 0; i < n; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; }
    var emenda = Math.floor(c.sampleRate * 0.25);
    for (i = 0; i < emenda; i++) { var k = i / emenda; d[n - emenda + i] = d[n - emenda + i] * (1 - k) + d[i] * k; }
    return b;
  }

  // ── peças: cada uma liga em `s` (a saída da voz) e devolve quando termina ───────────────────
  function envelope(c, s, vol, t0, ataque, dur) {
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + ataque + dur);
    g.connect(s);
    return g;
  }
  function tom(m, s, tipo, f0, f1, vol, t0, ataque, dur) {
    var c = m.c, o = c.createOscillator();
    o.type = tipo; o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + ataque + dur);
    o.connect(envelope(c, s, vol, t0, ataque, dur));
    o.start(t0); o.stop(t0 + ataque + dur + 0.02);
    return t0 + ataque + dur;
  }
  function chiado(m, s, filtro, f0, f1, q, vol, t0, ataque, dur) {
    var c = m.c, b = c.createBufferSource(), f = c.createBiquadFilter();
    b.buffer = m.branco; b.loop = true;
    f.type = filtro; f.Q.value = q; f.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + ataque + dur);
    b.connect(f); f.connect(envelope(c, s, vol, t0, ataque, dur));
    b.start(t0, Math.random() * 1.5); b.stop(t0 + ataque + dur + 0.02);
    return t0 + ataque + dur;
  }
  /** Garganta: dente de serra com tremor por dois filtros de vogal e um borbulhar por cima. */
  function voz(m, s, f0, f1, f2, vogalA, vogalB, vol, t0, dur, borbulha) {
    var c = m.c, o = c.createOscillator(), o2 = c.createOscillator(), tremor = c.createOscillator(), gT = c.createGain();
    var a = c.createBiquadFilter(), b = c.createBiquadFilter(), agua = c.createGain(), lfo = c.createOscillator(), gL = c.createGain();
    o.type = 'sawtooth'; o2.type = 'sawtooth'; o2.detune.value = 17;
    [o, o2].forEach(function (x) { x.frequency.setValueAtTime(f0, t0); x.frequency.linearRampToValueAtTime(f1, t0 + dur * 0.4); x.frequency.linearRampToValueAtTime(f2, t0 + dur); });
    tremor.frequency.value = 5 + Math.random() * 3; gT.gain.value = f0 * 0.05; tremor.connect(gT); gT.connect(o.frequency); gT.connect(o2.frequency);
    a.type = 'bandpass'; a.frequency.value = vogalA; a.Q.value = 5; b.type = 'bandpass'; b.frequency.value = vogalB; b.Q.value = 7;
    agua.gain.value = 1 - borbulha * 0.5; lfo.type = 'triangle'; lfo.frequency.setValueAtTime(9 + Math.random() * 4, t0); lfo.frequency.linearRampToValueAtTime(5, t0 + dur);
    gL.gain.value = borbulha * 0.5; lfo.connect(gL); gL.connect(agua.gain);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.22);
    g.gain.setValueAtTime(vol, t0 + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(a); o2.connect(a); o.connect(b); o2.connect(b); a.connect(agua); b.connect(agua); agua.connect(g); g.connect(s);
    [o, o2, tremor, lfo].forEach(function (x) { x.start(t0); x.stop(t0 + dur + 0.02); });
    return t0 + dur;
  }
  function metal(m, s, base, vol, t0, dur) {
    var parciais = [1, 2.32, 3.87, 5.61], fim = t0;
    for (var i = 0; i < 4; i++) fim = Math.max(fim, tom(m, s, i ? 'sine' : 'triangle', base * parciais[i], 0, vol / (1 + i * 0.9), t0, 0.002, dur / (1 + i * 0.6)));
    return fim;
  }
  function v(n) { return n * (0.94 + Math.random() * 0.12); } // cada disparo sai um pouco diferente

  // ── a lista de sons ─────────────────────────────────────────────────────────────────────────
  // fn(mesa, saída, início) → fim. `alcance`: metros em que o som cai à metade. `prioridade`: passa do teto de vozes.
  var SONS = {
    'tiro-pistola': { alcance: 26, prioridade: true, fn: function (m, s, t) {
      chiado(m, s, 'bandpass', v(2300), 700, 0.6, 1.5, t, 0.001, 0.09); tom(m, s, 'sine', v(210), 48, 0.95, t, 0.001, 0.13);
      chiado(m, s, 'highpass', 4200, 0, 0.5, 0.35, t, 0.001, 0.03);
      return chiado(m, s, 'lowpass', 900, 220, 0.4, 0.26, t + 0.03, 0.02, 0.62); } },   // o eco do vale
    'tiro-escopeta': { alcance: 34, prioridade: true, fn: function (m, s, t) {
      chiado(m, s, 'lowpass', v(3200), 380, 0.5, 1.6, t, 0.001, 0.22); tom(m, s, 'sine', v(135), 32, 1.25, t, 0.001, 0.3);
      chiado(m, s, 'highpass', 3000, 0, 0.5, 0.4, t, 0.001, 0.05);
      return chiado(m, s, 'lowpass', 620, 140, 0.4, 0.42, t + 0.05, 0.03, 1.05); } },
    'tiro-fuzil': { alcance: 36, prioridade: true, fn: function (m, s, t) {
      chiado(m, s, 'highpass', 2600, 0, 0.6, 0.85, t, 0.001, 0.045); chiado(m, s, 'bandpass', v(1500), 420, 0.6, 1.3, t, 0.001, 0.12);
      tom(m, s, 'sine', v(165), 42, 1.0, t, 0.001, 0.16);
      return chiado(m, s, 'lowpass', 760, 170, 0.4, 0.32, t + 0.04, 0.03, 0.85); } },
    'vazio': { alcance: 5, fn: function (m, s, t) { chiado(m, s, 'highpass', 3000, 0, 1, 0.28, t, 0.001, 0.018); return metal(m, s, v(1500), 0.11, t, 0.05); } },
    'recarregar': { alcance: 6, fn: function (m, s, t) {
      chiado(m, s, 'bandpass', 1900, 0, 2, 0.3, t, 0.002, 0.05); metal(m, s, v(820), 0.09, t + 0.01, 0.07);
      chiado(m, s, 'bandpass', 900, 0, 1.4, 0.34, t + 0.26, 0.002, 0.07); tom(m, s, 'triangle', 190, 90, 0.2, t + 0.26, 0.002, 0.07);
      chiado(m, s, 'bandpass', 2600, 1300, 2, 0.3, t + 0.5, 0.01, 0.06); return metal(m, s, v(1120), 0.12, t + 0.57, 0.1); } },
    'golpe-ar': { alcance: 5, fn: function (m, s, t) { return chiado(m, s, 'bandpass', v(420), 1500, 1.1, 0.42, t, 0.07, 0.13); } },
    'golpe-carne': { alcance: 8, fn: function (m, s, t) { tom(m, s, 'sine', v(150), 52, 0.8, t, 0.002, 0.13); chiado(m, s, 'lowpass', 1300, 300, 0.7, 0.55, t, 0.002, 0.11); return chiado(m, s, 'bandpass', 700, 260, 3, 0.35, t + 0.03, 0.01, 0.14); } },
    'golpe-metal': { alcance: 14, fn: function (m, s, t) { chiado(m, s, 'highpass', 2400, 0, 0.6, 0.3, t, 0.001, 0.03); return metal(m, s, v(430), 0.42, t, 0.55); } },
    'impacto-terra': { alcance: 7, fn: function (m, s, t) { tom(m, s, 'sine', v(120), 55, 0.35, t, 0.002, 0.07); return chiado(m, s, 'lowpass', v(1100), 260, 0.5, 0.42, t, 0.002, 0.16); } },
    'impacto-madeira': { alcance: 8, fn: function (m, s, t) { tom(m, s, 'triangle', v(330), 210, 0.4, t, 0.001, 0.07); tom(m, s, 'sine', v(640), 480, 0.18, t, 0.001, 0.04); return chiado(m, s, 'bandpass', 1700, 700, 1, 0.35, t, 0.001, 0.09); } },
    'impacto-metal': { alcance: 12, fn: function (m, s, t) { chiado(m, s, 'highpass', 3800, 0, 0.7, 0.24, t, 0.001, 0.02); tom(m, s, 'sine', v(2900), 1300, 0.09, t + 0.01, 0.01, 0.22); return metal(m, s, v(760), 0.26, t, 0.3); } },
    'afogado-gemido': { alcance: 9, fn: function (m, s, t) { var f = v(88), d = 1.3 + Math.random() * 0.8; chiado(m, s, 'bandpass', 520, 380, 3, 0.10, t + 0.1, 0.3, d * 0.6); return voz(m, s, f, f * 1.14, f * 0.78, 470, 860, 0.5, t, d, 0.9); } },
    'afogado-alerta': { alcance: 15, fn: function (m, s, t) { var f = v(118); chiado(m, s, 'bandpass', 900, 1900, 2, 0.2, t, 0.12, 0.45); return voz(m, s, f, f * 1.9, f * 1.25, 680, 1250, 0.72, t, 0.95, 0.5); } },
    'afogado-ataque': { alcance: 10, fn: function (m, s, t) { var f = v(165); chiado(m, s, 'bandpass', 1500, 600, 1.6, 0.34, t, 0.04, 0.3); return voz(m, s, f, f * 1.2, f * 0.55, 620, 1100, 0.75, t, 0.5, 0.7); } },
    'afogado-queda': { alcance: 11, fn: function (m, s, t) { voz(m, s, 110, 90, 48, 420, 760, 0.4, t, 0.55, 1); tom(m, s, 'sine', v(95), 40, 0.75, t + 0.34, 0.004, 0.2); chiado(m, s, 'lowpass', 900, 240, 0.5, 0.5, t + 0.34, 0.004, 0.24); return chiado(m, s, 'bandpass', 1400, 500, 1.2, 0.2, t + 0.42, 0.03, 0.4); } },
    'porta': { alcance: 9, fn: function (m, s, t) { voz(m, s, 62, 96, 74, 780, 1650, 0.22, t, 0.6, 0.35); tom(m, s, 'triangle', v(150), 80, 0.4, t + 0.6, 0.002, 0.09); return chiado(m, s, 'bandpass', 1200, 600, 1.4, 0.35, t + 0.6, 0.002, 0.08); } },
    'dano': { alcance: 1e9, prioridade: true, fn: function (m, s, t) { tom(m, s, 'sine', v(110), 38, 0.9, t, 0.003, 0.24); chiado(m, s, 'lowpass', 700, 200, 0.6, 0.55, t, 0.003, 0.15); return voz(m, s, 190, 150, 118, 600, 1050, 0.26, t + 0.04, 0.26, 0.1); } },
    'morte': { alcance: 1e9, prioridade: true, fn: function (m, s, t) {
      tom(m, s, 'sine', 150, 29, 0.85, t, 0.01, 2.2); chiado(m, s, 'lowpass', 1600, 110, 0.6, 0.5, t, 0.08, 2.4);
      for (var i = 0; i < 9; i++) { var b = 180 + Math.random() * 260; tom(m, s, 'sine', b, b * 2.1, 0.12, t + 0.5 + i * 0.19 + Math.random() * 0.1, 0.02, 0.07); }  // bolhas
      return t + 2.6; } },
    'coracao': { alcance: 1e9, fn: function (m, s, t) { tom(m, s, 'sine', 64, 40, 0.6, t, 0.012, 0.13); return tom(m, s, 'sine', 54, 36, 0.42, t + 0.21, 0.012, 0.15); } },
    'passo': { alcance: 4, fn: function (m, s, t) { tom(m, s, 'sine', v(92), 50, 0.12, t, 0.003, 0.05); return chiado(m, s, 'lowpass', v(820), 260, 0.5, 0.17, t, 0.006, 0.07); } },
    'passo-duro': { alcance: 5, fn: function (m, s, t) { tom(m, s, 'triangle', v(210), 120, 0.1, t, 0.001, 0.03); return chiado(m, s, 'bandpass', v(1500), 800, 0.8, 0.17, t, 0.002, 0.045); } },
    'pulo': { alcance: 4, fn: function (m, s, t) { return chiado(m, s, 'bandpass', 500, 1100, 1, 0.16, t, 0.05, 0.1); } },
    'pouso': { alcance: 5, fn: function (m, s, t) { tom(m, s, 'sine', v(105), 48, 0.4, t, 0.002, 0.1); return chiado(m, s, 'lowpass', 700, 220, 0.5, 0.34, t, 0.003, 0.12); } },
    'coletar': { alcance: 5, fn: function (m, s, t) { chiado(m, s, 'bandpass', 1600, 2600, 1.4, 0.16, t, 0.03, 0.07); return tom(m, s, 'triangle', 392, 523, 0.13, t + 0.05, 0.01, 0.16); } },
    // interface: papel e carimbo
    'menu': { alcance: 1e9, fn: function (m, s, t) { return chiado(m, s, 'bandpass', 2300, 1700, 1.6, 0.5, t, 0.002, 0.034); } },
    'confirmar': { alcance: 1e9, fn: function (m, s, t) { chiado(m, s, 'bandpass', 1100, 500, 1, 0.26, t, 0.002, 0.05); return tom(m, s, 'sine', 170, 90, 0.36, t, 0.002, 0.09); } },
  };

  /** Uma voz da lista em `mesa`, com volume, lado (-1..1) e abafamento da distância. Devolve quando termina. */
  function soar(m, nome, vol, lado, corte, t0) {
    var c = m.c, s = c.createGain(), alvo = m.fx;
    s.gain.value = vol;
    if (lado && c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = lado; p.connect(alvo); alvo = p; }
    if (corte < 15000) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; f.connect(alvo); alvo = f; }
    s.connect(alvo);
    return SONS[nome].fn(m, s, t0);
  }

  /**
   * Toca `nome` com `vol` (0..1, padrão 1). Com (x, z) o som tem lugar: perde força e agudo com a
   * distância e vem do lado certo do jogador. Devolve false se não tocou (longe, repetido, sem voz livre).
   */
  function tocar(nome, vol, x, z) {
    var S = SONS[nome];
    if (!S || !podeTocar() || ctx.state !== 'running') return false;
    var agoraA = ctx.currentTime, forca = Number.isFinite(vol) ? limitar(vol, 0, 1.5) : 1, lado = 0, corte = 20000;
    if (ultimaVez[nome] !== undefined && agoraA - ultimaVez[nome] < 0.045) return false;
    if (Number.isFinite(x) && Number.isFinite(z) && S.alcance < 1e8 && typeof Jogador !== 'undefined') {
      var dx = x - Jogador.pos.x, dz = z - Jogador.pos.z, d = Math.sqrt(dx * dx + dz * dz);
      var r = d / S.alcance;
      forca *= 1 / (1 + r * r);
      if (forca < 0.012) return false;
      if (d > 0.6) lado = (Math.cos(Jogador.yaw) * dx - Math.sin(Jogador.yaw) * dz) / d * 0.85 * Math.min(1, d / 3);
      corte = 600 + 19000 * Math.exp(-d / (S.alcance * 1.6));
    }
    var i, teto = S.prioridade ? MAX_COM_PRIORIDADE : MAX_VOZES;
    for (i = 0; i < teto; i++) if (fimDaVoz[i] <= agoraA) break;
    if (i >= teto) return false;
    ultimaVez[nome] = agoraA;
    fimDaVoz[i] = soar(mesa, nome, forca, lado, corte, agoraA + 0.002);
    return true;
  }
  function vozes() { var n = 0; if (ctx) for (var i = 0; i < fimDaVoz.length; i++) if (fimDaVoz[i] > ctx.currentTime) n++; return n; }

  // ── o vale: camadas em laço, ligadas uma vez, e o que acontece de vez em quando ─────────────
  function montarAmbiente(m) {
    var c = m.c, A = { m: m };
    function laco(buffer, tipo, freq, q, ganho) {
      var b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      b.buffer = buffer; b.loop = true; f.type = tipo; f.frequency.value = freq; f.Q.value = q; g.gain.value = ganho;
      b.connect(f); f.connect(g); g.connect(m.ambiente); b.start(0, Math.random());
      return { f: f, g: g };
    }
    A.vento = laco(m.marrom, 'lowpass', 340, 0.4, 0.16);
    A.folhas = laco(m.branco, 'bandpass', 2600, 0.5, 0.004);
    A.agua = laco(m.marrom, 'bandpass', 620, 0.8, 0.05);
    // insetos: dois agudos picotados, que respiram devagar
    A.insetos = c.createGain(); A.insetos.gain.value = 0; A.insetos.connect(m.ambiente);
    [[4150, 27], [4830, 21]].forEach(function (p) {
      var o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), gl = c.createGain();
      o.frequency.value = p[0]; g.gain.value = 0.5; l.type = 'square'; l.frequency.value = p[1]; gl.gain.value = 0.5;
      l.connect(gl); gl.connect(g.gain); o.connect(g); g.connect(A.insetos); o.start(); l.start();
    });
    // música: bordão grave que bate devagar e uma camada aguda que só abre na perseguição
    A.bordao = c.createGain(); A.bordao.gain.value = 0.014;
    var fb = c.createBiquadFilter(); fb.type = 'lowpass'; fb.frequency.value = 260; A.bordao.connect(fb); fb.connect(m.musica);
    [[55, 'triangle'], [55.45, 'triangle'], [82.2, 'sine'], [110.3, 'sine']].forEach(function (p) { var o = c.createOscillator(); o.type = p[1]; o.frequency.value = p[0]; o.connect(A.bordao); o.start(); });
    A.tenso = c.createGain(); A.tenso.gain.value = 0.0001;
    var ft = c.createBiquadFilter(); ft.type = 'bandpass'; ft.frequency.value = 900; ft.Q.value = 1.2; A.tenso.connect(ft); ft.connect(m.musica);
    [311.1, 329.6, 349.9].forEach(function (f) { var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(A.tenso); o.start(); });
    A.proxVento = 0; A.proxBatida = 0; A.proxNota = c.currentTime + 4; A.proxRangido = c.currentTime + 9; A.proxInseto = 0;
    return A;
  }
  var ESCALA = [220, 233.1, 261.6, 293.7, 329.6, 349.2, 440];   // lá frígio: nunca resolve
  /** Anda o ambiente até `ate`: rajadas, insetos, rangidos, notas soltas e o pulso da perseguição. */
  function andarAmbiente(A, t, tensao, dentro) {
    var m = A.m;
    if (t >= A.proxVento) {
      var rajada = Math.random(), dur = 2.2 + Math.random() * 3.5;
      A.vento.g.gain.setTargetAtTime((0.10 + rajada * 0.2) * (dentro ? 0.35 : 1), t, dur / 3);
      A.vento.f.frequency.setTargetAtTime((dentro ? 170 : 260) + rajada * 260, t, dur / 3);
      A.folhas.g.gain.setTargetAtTime((0.002 + rajada * rajada * 0.011) * (dentro ? 0.2 : 1), t, dur / 3);
      A.agua.g.gain.setTargetAtTime(dentro ? 0.018 : 0.045, t, 1.5);
      A.proxVento = t + dur;
    }
    if (t >= A.proxInseto) { A.insetos.gain.setTargetAtTime(Math.random() < 0.65 && tensao < 0.4 ? 0.0035 + Math.random() * 0.004 : 0.0003, t, 0.8); A.proxInseto = t + 3 + Math.random() * 6; }
    if (t >= A.proxRangido) {       // chapa e madeira cedendo, longe, de um lado qualquer
      var s = m.c.createGain(), alvo = m.ambiente;
      s.gain.value = 0.05 + Math.random() * 0.05;
      if (m.c.createStereoPanner) { var p = m.c.createStereoPanner(); p.pan.value = Math.random() * 1.4 - 0.7; p.connect(alvo); alvo = p; }
      s.connect(alvo);
      if (Math.random() < 0.5) voz(m, s, 58, 92 + Math.random() * 40, 66, 700, 1500, 0.9, t, 0.9 + Math.random() * 0.8, 0.3); else metal(m, s, 180 + Math.random() * 120, 0.5, t, 1.6);
      A.proxRangido = t + 14 + Math.random() * 22;
    }
    A.tenso.gain.setTargetAtTime(0.0001 + tensao * 0.028, t, 1.2);
    A.bordao.gain.setTargetAtTime(0.014 + tensao * 0.036, t, 1.5);
    if (t >= A.proxNota) {
      var f = ESCALA[Math.floor(Math.random() * ESCALA.length)];
      tom(m, m.musica, 'sine', f, 0, 0.034, t, 0.02, 3.2); tom(m, m.musica, 'triangle', f * 2.003, 0, 0.009, t, 0.02, 1.6);
      A.proxNota = t + (tensao > 0.4 ? 3 + Math.random() * 2 : 7 + Math.random() * 8);
    }
    if (tensao > 0.15 && t >= A.proxBatida) {
      tom(m, m.musica, 'sine', 74, 41, 0.10 + tensao * 0.16, t, 0.006, 0.24);
      if (tensao > 0.6) tom(m, m.musica, 'sine', 68, 40, 0.10, t + 0.3, 0.006, 0.18);
      A.proxBatida = t + 1.15 - tensao * 0.5;
    }
  }

  var ambiente = null, tensao = 0, alvoTensao = 0, dentro = false, submerso = false;
  function pulsar() {
    if (!podeTocar() || ctx.state !== 'running') return;
    if (!ambiente) ambiente = montarAmbiente(mesa);
    tensao += (alvoTensao - tensao) * (alvoTensao > tensao ? 0.3 : 0.05); // sobe logo, desce devagar
    andarAmbiente(ambiente, ctx.currentTime + 0.03, submerso ? 0 : tensao, dentro);
  }
  function ligarRelogio() { if (!relogio) relogio = setInterval(protegido(pulsar, 'ambiente'), 200); }
  function pararRelogio() { if (relogio) { clearInterval(relogio); relogio = null; } }

  function aplicar() {
    if (!ctx) return;
    if (ligado && !pausado) {
      if (ctx.state === 'suspended') ctx.resume().catch(function () { /* o navegador pede um toque */ });
      ligarRelogio();
    } else {
      pararRelogio();
      if (ctx.state === 'running') ctx.suspend().catch(function () {});
    }
  }
  /** Debaixo d'água: na morte tudo perde o agudo e o vale some. */
  function submergir(sim) {
    submerso = !!sim;
    if (!mesa) return;
    mesa.abafador.frequency.cancelScheduledValues(ctx.currentTime);
    mesa.abafador.frequency.setTargetAtTime(submerso ? 420 : 18000, ctx.currentTime, submerso ? 0.5 : 0.08);
  }

  /** Navegador: o áudio só nasce depois de um toque ou tecla. No Console pode tocar direto. */
  function desbloquear() { if (garantir()) aplicar(); }
  window.addEventListener('pointerdown', protegido(desbloquear, 'som'), true);
  window.addEventListener('keydown', protegido(desbloquear, 'som'), true);

  // ── o que o jogo conta ao som ──────────────────────────────────────────────────────────────
  Eventos.ouvir('dano-jogador', function () { tocar('dano', 1); });
  Eventos.ouvir('afogado-morto', function (x, z) { tocar('afogado-queda', 1, x, z); });
  Eventos.ouvir('jogador-morto', function () { tocar('morte', 1); submergir(true); });
  var relogioLento = 0, relogioCoracao = 0;
  Sistemas.registrar({
    nome: 'som', ordem: 98,
    novaPartida: function () { alvoTensao = 0; tensao = 0; submergir(false); },
    atualizar: function (dt) {
      relogioLento -= dt; relogioCoracao -= dt;
      if (relogioLento <= 0) {
        relogioLento = 0.4;
        var p = Jogador.pos, n = 0;
        if (typeof Afogados !== 'undefined') {
          if (typeof Afogados.perseguindo === 'number') n = Afogados.perseguindo;
          else if (typeof Afogados.perseguindo === 'function') n = Afogados.perseguindo();
          else n = Afogados.perto(p.x, p.z, 12) * 0.7;   // sem a conta exata, perto demais já é perseguição
        }
        alvoTensao = n > 0 ? Math.min(1, 0.45 + n * 0.14) : 0;
        dentro = typeof Construcoes !== 'undefined' && typeof Construcoes.dentro === 'function' ? !!Construcoes.dentro(p.x, p.y + 1, p.z) : false;
      }
      if (relogioCoracao <= 0 && typeof Sobrevivencia !== 'undefined' && !Sobrevivencia.morto && Sobrevivencia.vida < 25) {
        relogioCoracao = 0.62 + Sobrevivencia.vida / 25 * 0.4;
        tocar('coracao', 1.2 - Sobrevivencia.vida / 50);
      }
    },
  });

  if (window.__PULSY_TEST__) {
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    // Mede sem ouvir: { pico, rms, dur (até cair a -60 dB), nan }. `nome`: um som, 'ambiente', 'perseguicao' ou 'tumulto' (tudo junto).
    var medirSom = function (nome, seg) {
      var c = new OAC(2, Math.floor(44100 * seg), 44100), m = montar(c), i, t;
      if (nome === 'ambiente' || nome === 'perseguicao') { var A = montarAmbiente(m); A.proxNota = 1; A.proxRangido = 2; for (t = 0; t < seg - 0.5; t += 0.2) andarAmbiente(A, t, nome === 'ambiente' ? 0 : 1, false); }
      else if (nome === 'tumulto') {
        var B = montarAmbiente(m); for (t = 0; t < seg - 0.5; t += 0.2) andarAmbiente(B, t, 1, false);
        ['tiro-escopeta', 'tiro-fuzil', 'tiro-pistola', 'afogado-ataque', 'afogado-alerta', 'dano', 'golpe-metal', 'afogado-queda'].forEach(function (n) { for (i = 0; i < 2; i++) soar(m, n, 1, i ? 0.6 : -0.6, 20000, 0.3 + i * 0.05); });
      } else soar(m, nome, 1, 0, 20000, 0.01);
      return c.startRendering().then(function (b) {
        var pico = 0, soma = 0, nan = false, fim = 0, k, ch, d;
        for (ch = 0; ch < 2; ch++) { d = b.getChannelData(ch); for (k = 0; k < d.length; k++) { var a = Math.abs(d[k]); if (!(a >= 0)) nan = true; if (a > pico) pico = a; if (a > 0.001 && k > fim) fim = k; soma += a * a; } }
        return { nome: nome, pico: Math.round(pico * 1000) / 1000, rms: Math.round(Math.sqrt(soma / b.length / 2) * 10000) / 10000, dur: Math.round(fim / 441) / 100, nan: nan };
      });
    };
    window.__PULSY_TEST__.som = {
      nomes: function () { return Object.keys(SONS); }, medir: medirSom, tocar: tocar, vozes: vozes,
      estado: function () { return { ctx: ctx ? ctx.state : 'nenhum', ligado: ligado, pausado: pausado, tensao: tensao, alvo: alvoTensao, submerso: submerso, relogio: !!relogio }; },
    };
  }

  return {
    iniciar: function (somLigado, vol) { ligado = somLigado !== false; if (Number.isFinite(vol)) volume = limitar(vol, 0, 10) / 10; if (NO_CONSOLE) desbloquear(); },
    ligado: function () { return ligado; },
    alternar: function () { ligado = !ligado; garantir(); aplicar(); if (ligado) tocar('confirmar', 1); return ligado; },
    /** Volume geral, de 0 a 10. */
    volume: function (n) { volume = limitar(n, 0, 10) / 10; if (mesa) mesa.mestre.gain.setTargetAtTime(volume, ctx.currentTime, 0.03); },
    pausar: function (p) { pausado = !!p; aplicar(); },
    submergir: submergir, tocar: tocar,
    menu: function () { tocar('menu', 1); },
    confirmar: function () { tocar('confirmar', 1); },
    pulo: function () { tocar('pulo', 1); },
    /** Passo no chão em que o jogador está: seco no asfalto e no piso, abafado na terra. */
    passo: function () {
      var p = Jogador.pos, duro = dentro || (typeof Estradas !== 'undefined' && typeof Estradas.tipoEm === 'function' && /rua|rodovia/.test(Estradas.tipoEm(p.x, p.z)));
      tocar(duro ? 'passo-duro' : 'passo', 1);
    },
    pouso: function () { tocar('pouso', 1); },
    coletar: function () { tocar('coletar', 1); },
  };
})();
