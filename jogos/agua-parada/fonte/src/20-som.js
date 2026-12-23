// Som 100% gerado no código (WebAudio): zero bytes de ativo. As receitas estão no 21-som-receitas.js; aqui ficam a
// mesa, as vozes, o espaço, o vale (vento, água, bichos) e a música que aperta na perseguição.
//
//   tiros ───────────────────────────────┐            ┌─ ui (menu, mochila: não param na pausa do jogador)
//   fx ─────────────┐                    ▼            ▼
//   ambiente+música ┴ cama ┴ limitador ─ soma ─ abafador ─ mundo ─ mestre ─ saturação suave ─ saída
//
// O tiro passa por fora do limitador e a cama cede a ele: é sempre o som mais forte. Cada receita é "assada" uma
// vez num AudioBuffer mono de 24 kHz (3 variantes), aos poucos, a partir do carregamento: tocar custa de 2 a 4 nós
// em vez de 20 a 40. O que ainda não assou toca pelos nós. `montar` serve a qualquer contexto: é como o teste mede.
var Som = (function () {
  var ctx = null, mesa = null;
  var ligado = true, pausado = false, volume = 0.8, nivelMundo = 1;
  var relogio = null;              // setInterval do ambiente e da música (só com o mundo tocando)
  var TAXA = 24000, VARIANTES = 3, MAX_VOZES = 20, MAX_IGUAIS = 4;
  var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;

  // nome: [alcance (m em que cai à metade), volume, prioridade, duração máxima (s), barramento]
  // Prioridade: 3 nunca é cortado (tiro, ataque, dano); 0 cede a vez a qualquer um (passo).
  var PERTO = 1e9;
  var LISTA = {
    'tiro-pistola': [30, 1, 3, 1.3, 'tiros'], 'tiro-escopeta': [38, 1, 3, 1.9, 'tiros'], 'tiro-fuzil': [40, 1, 3, 1.7, 'tiros'],
    'tiro-pistola-casa': [22, 1, 3, 0.6, 'tiros'], 'tiro-escopeta-casa': [28, 1, 3, 0.8, 'tiros'], 'tiro-fuzil-casa': [30, 1, 3, 0.7, 'tiros'],
    'explosao': [55, 1, 3, 2.5, 'tiros'],
    'pente-sai': [6, 1.7, 1, 0.3], 'pente-entra': [6, 1.7, 1, 0.3], 'ferrolho': [6, 1.9, 1, 0.3], 'cartucho': [6, 1.5, 1, 0.3], 'vazio': [6, 2.6, 1, 0.2], 'recarregar': [6, 1.5, 1, 1], 'trocar-arma': [5, 1.2, 1, 0.5],
    'golpe-ar': [5, 0.71, 1, 0.4], 'golpe-carne': [9, 1.3, 2, 0.4], 'golpe-metal': [14, 2.8, 2, 0.5], 'golpe-madeira': [10, 2.6, 2, 0.4], 'golpe-terra': [8, 1.0, 2, 0.4],
    'impacto-terra': [9, 2.3, 1, 0.5], 'impacto-madeira': [10, 2.5, 1, 0.4], 'impacto-metal': [14, 2.1, 1, 0.6],
    'acerto': [PERTO, 1.8, 2, 0.3], 'acerto-cabeca': [PERTO, 2.6, 2, 0.4],
    'passo-asfalto': [5, 3.0, 0, 0.3], 'passo-terra': [4, 1.8, 0, 0.3], 'passo-capim': [4, 1.5, 0, 0.3], 'passo-madeira': [5, 2.1, 0, 0.4], 'passo-agua': [6, 1.6, 0, 0.5], 'pulo': [4, 1.1, 0, 0.3], 'pouso': [5, 0.8, 1, 0.4],
    'afogado-gemido': [9, 1.5, 1, 2.8], 'afogado-alerta': [15, 1.4, 2, 1.6], 'afogado-ataque': [10, 1.3, 3, 1.1], 'afogado-ferido': [9, 1.5, 2, 0.9], 'afogado-passo': [6, 1.7, 0, 0.5], 'afogado-queda': [11, 0.62, 2, 1.1], 'sirene-grito': [32, 0.98, 3, 3],
    'porta-abre': [9, 2.3, 1, 0.8], 'porta-fecha': [11, 1.2, 1, 0.6], 'ranger': [12, 0.72, 0, 1.2, 'ambiente'], 'chapa': [20, 0.43, 0, 1.8, 'ambiente'],
    'dano': [PERTO, 1.0, 3, 0.7], 'morte': [PERTO, 0.72, 3, 3], 'coracao': [PERTO, 0.52, 1, 0.5], 'respiracao': [PERTO, 0.86, 1, 1.3],
    'mochila-abre': [PERTO, 2.6, 2, 0.5, 'ui'], 'mochila-fecha': [PERTO, 2.7, 2, 0.5, 'ui'], 'mochila-cheia': [PERTO, 1.3, 2, 0.4, 'ui'], 'pegar': [PERTO, 2.3, 2, 0.3, 'ui'], 'largar': [PERTO, 1.2, 2, 0.4, 'ui'],
    'vasculhar': [PERTO, 2.2, 2, 1.6, 'ui'], 'comer': [PERTO, 1.3, 2, 1.2, 'ui'], 'beber': [PERTO, 1.6, 2, 1.3, 'ui'], 'curativo': [PERTO, 1.9, 2, 1.1, 'ui'],
    'menu': [PERTO, 1.3, 2, 0.2, 'ui'], 'confirmar': [PERTO, 0.96, 2, 0.3, 'ui'], 'cancelar': [PERTO, 1.2, 2, 0.3, 'ui'],
    'passaro': [PERTO, 0.33, 0, 1.8, 'ambiente'], 'cigarra': [PERTO, 0.22, 0, 2.9, 'ambiente'], 'coruja': [PERTO, 0.3, 0, 1.6, 'ambiente'],
    'batida': [PERTO, 0.32, 0, 0.4, 'musica'], 'tique': [PERTO, 1.0, 0, 0.1, 'musica'], 'nota': [PERTO, 0.21, 0, 3.6, 'musica'],
  };
  var UMA_SO = { morte: 1, nota: 1, batida: 1, tique: 1, recarregar: 1, curativo: 1, cigarra: 1, coruja: 1, chapa: 2, ranger: 2, comer: 2, beber: 2, explosao: 2, 'tiro-escopeta-casa': 2, 'sirene-grito': 2 };   // longo ou raro: menos variantes
  // nomes antigos: continuam valendo
  var APELIDOS = { 'passo': 'passo-terra', 'passo-duro': 'passo-asfalto', 'porta': 'porta-abre', 'coletar': 'pegar' };
  var CASA = { 'tiro-pistola': 'tiro-pistola-casa', 'tiro-escopeta': 'tiro-escopeta-casa', 'tiro-fuzil': 'tiro-fuzil-casa' };
  // laços: nome → [segundos, taxa]. Durações que não casam entre si: o vale não se repete a cada volta.
  var LACOS = { 'ar-curto': [7.3, 24000], 'ar-longo': [11.9, 16000], 'laco-bordao': [13.1, 12000], 'laco-tenso': [8.7, 12000], 'laco-grilos': [9.1, 24000] };

  function garantir() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); mesa = montar(ctx); mesa.mestre.gain.value = volume; mesa.mundo.gain.value = nivelMundo; } catch (e) { ctx = null; mesa = null; }
    return ctx;
  }
  function podeTocar() { return ligado && !pausado && !!garantir() && ctx.state !== 'closed'; }

  // ── a mesa ──────────────────────────────────────────────────────────────────────────────────
  function ganho(c, v, destino) { var g = c.createGain(); g.gain.value = v; g.connect(destino); return g; }
  function montar(c) {
    var m = { c: c, branco: ruidoBranco(c) }, i, n = 4097, curva = new Float32Array(n);
    // saturação de saída: reta até 0,72 e daí encosta em 0,97. Nada passa de 1, some o que somar.
    for (i = 0; i < n; i++) { var x = (i / (n - 1) * 2 - 1) * 4, a = Math.abs(x); curva[i] = a <= 0.72 ? x : (x < 0 ? -1 : 1) * (0.72 + 0.25 * Math.tanh((a - 0.72) / 0.25)); }
    m.fim = c.createWaveShaper(); m.fim.curve = curva; m.fim.connect(c.destination);
    m.mestre = ganho(c, 1, ganho(c, 0.25, m.fim));       // a curva cobre de -4 a 4
    m.ui = ganho(c, 1, m.mestre);
    m.mundo = ganho(c, 1, m.mestre);
    m.abafador = c.createBiquadFilter(); m.abafador.type = 'lowpass'; m.abafador.frequency.value = 18000; m.abafador.Q.value = 0.3; m.abafador.connect(m.mundo);
    m.tiros = ganho(c, 1, m.abafador);
    m.folga = ganho(c, 0.74, m.abafador);                // o compressor soma ganho sozinho; isto devolve
    m.limitador = c.createDynamicsCompressor(); m.limitador.connect(m.folga);
    m.limitador.threshold.value = -6; m.limitador.knee.value = 3; m.limitador.ratio.value = 12; m.limitador.attack.value = 0.002; m.limitador.release.value = 0.16;
    m.fx = ganho(c, 1, m.limitador);
    m.cama = ganho(c, 1, m.limitador);
    var corta = c.createBiquadFilter(); corta.type = 'highpass'; corta.frequency.value = 85; corta.Q.value = 0.7; corta.connect(m.cama);   // abaixo disso só gasta folga
    m.ambiente = ganho(c, 1, corta);
    m.musica = ganho(c, 1, corta);
    return m;
  }
  var brancoComum = null;
  function ruidoBranco(c) {
    if (brancoComum) return brancoComum;
    var b = c.createBuffer(1, TAXA * 2, TAXA), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (brancoComum = b);
  }
  /** O vale e a música cedem ao tiro: 0,35 em 10 ms, volta em ~300 ms. */
  function ceder(m, t) {
    var g = m.cama.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(0.35, t, 0.0035); g.setTargetAtTime(1, t + 0.08, 0.085);
  }

  // ── assar: receita → AudioBuffer, um por vez, com folga entre um e outro ────────────────────
  var assados = Object.create(null), lacos = Object.create(null), fila = [], pedido = false, assando = false, bytes = 0, maiorTrecho = 0, falhas = 0;
  function encherFila() {
    var nomes = Object.keys(LISTA), k, i;
    pedirLaco('ar-curto'); pedirLaco('ar-longo');
    for (k = 0; k < VARIANTES; k++) {                                   // primeiro uma de cada
      for (i = 0; i < nomes.length; i++) if (k < (UMA_SO[nomes[i]] || VARIANTES)) fila.push([nomes[i], k]);
      if (!k) { pedirLaco('laco-bordao'); pedirLaco('laco-tenso'); }
    }
  }
  function pedirLaco(nome) { if (!lacos[nome]) { lacos[nome] = { b: null }; fila.push([nome, -1]); } }
  function assar() {
    if (assando || !OAC || !ligado) return;
    if (!pedido) { pedido = true; encherFila(); }
    if (!fila.length) return;
    assando = true;
    setTimeout(function () {
      var item = fila.shift(), t0 = agora(), p = null;
      try { p = item[0].indexOf('ar-') === 0 ? soprar(item[0]) : assarUm(item[0], item[1]); } catch (e) { falhas++; }
      maiorTrecho = Math.max(maiorTrecho, agora() - t0);
      Promise.resolve(p).catch(function () { falhas++; }).then(function () { assando = false; assar(); });   // o que falhou continua tocando pelos nós
    }, 12);
  }
  function assarUm(nome, k) {
    var L = k < 0 ? LACOS[nome] : null, taxa = L ? L[1] : LISTA[nome][5] || TAXA, sobra = L ? 0.6 : 0, seg = L ? L[0] + sobra : LISTA[nome][3];
    var c = new OAC(1, Math.ceil(seg * taxa), taxa), m = { c: c, branco: ruidoBranco(c) };
    SomReceitas[nome](m, c.destination, L ? 0 : 0.001, L ? L[0] : undefined);
    var p = c.startRendering();
    return p && p.then ? p.then(function (b) {
      var d = b.getChannelData(0);
      if (L) { lacos[nome].b = emendar(c, d, Math.floor(L[0] * taxa), taxa); if (ambiente) entrarLaco(ambiente, nome); return; }
      (assados[nome] || (assados[nome] = [])).push(aparar(c, d, taxa));
    }) : null;
  }
  /** Corta o silêncio do fim (-54 dB do pico) e fecha em 5 ms, sem clique. */
  function aparar(c, d, taxa) {
    var i, n = d.length, pico = 0, a;
    for (i = 0; i < n; i++) { a = d[i] < 0 ? -d[i] : d[i]; if (a > pico) pico = a; }
    var piso = pico * 0.002; while (n > 240 && Math.abs(d[n - 1]) < piso) n--;
    return guardar(c, d, Math.min(d.length, n), taxa, taxa / 200);
  }
  function guardar(c, d, n, taxa, fecho) {
    var b = c.createBuffer(1, n, taxa), s = b.getChannelData(0), i;
    s.set(d.subarray(0, n));
    for (i = 0; i < fecho; i++) s[n - 1 - i] *= i / fecho;
    bytes += n * 4;
    return b;
  }
  /** Laço sem salto: o que sobra depois do fim entra por cima do começo, em potência constante. */
  function emendar(c, d, n, taxa) {
    var b = c.createBuffer(1, n, taxa), s = b.getChannelData(0), sobra = d.length - n, i, k;
    s.set(d.subarray(0, n));
    for (i = 0; i < sobra; i++) { k = i / sobra * Math.PI / 2; s[i] = d[i] * Math.sin(k) + d[n + i] * Math.cos(k); }
    bytes += n * 4;
    return b;
  }
  /** Ruído rosa para vento, folhas e água, feito em fatias para não segurar o quadro. */
  function soprar(nome) {
    var L = LACOS[nome], n = Math.floor(L[0] * L[1]), total = n + Math.floor(L[1] * 0.5), d = new Float32Array(total), i = 0, a = 0, b = 0, e = 0;
    var c = ctx || new OAC(1, 128, L[1]);
    return new Promise(function (pronto, falhou) {
      (function fatia() {
        try {
          var t0 = agora();
          for (var fim = Math.min(total, i + 40000); i < fim; i++) {
            var w = Math.random() * 2 - 1;
            a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; e = 0.57 * e + w * 1.0526913;
            d[i] = (a + b + e + w * 0.1848) * 0.16;
          }
          maiorTrecho = Math.max(maiorTrecho, agora() - t0);
          if (i < total) { setTimeout(fatia, 8); return; }
          lacos[nome].b = emendar(c, d, n, L[1]);
          if (ambiente) entrarLaco(ambiente, nome);
          pronto();
        } catch (x) { falhou(x); }
      })();
    });
  }

  // ── tocar ───────────────────────────────────────────────────────────────────────────────────
  var vozes = [], ultimaVez = Object.create(null), ultimaVariante = Object.create(null), iv;
  for (iv = 0; iv < MAX_VOZES; iv++) vozes.push({ fim: 0, inicio: 0, prio: 0, nome: '', g: null, fonte: null });
  /**
   * Uma voz em `m`: volume, lado (-1..1), corte do agudo (Hz), hora e tom. Devolve quando termina. Com buffer são
   * 2 a 4 nós (fonte, ganho, e filtro e lado se precisar); sem buffer, a receita toca ao vivo. `voz` guarda o que
   * é preciso para cortar depois.
   */
  function soar(m, nome, vol, lado, corte, t0, tom, voz) {
    var c = m.c, D = LISTA[nome], s = c.createGain(), alvo = m[D[4] || 'fx'], prontos = assados[nome], fim, fonte = null;
    if (lado && c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = lado; p.connect(alvo); alvo = p; }
    if (corte < 11000) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; f.Q.value = 0.5; f.connect(alvo); alvo = f; }
    s.gain.value = vol * D[1];
    s.connect(alvo);
    if (prontos) {
      var n = prontos.length, u = ultimaVariante[nome], k = Math.floor(Math.random() * n);
      if (n > 1 && k === u) k = (k + 1 + Math.floor(Math.random() * (n - 1))) % n;
      ultimaVariante[nome] = k;
      fonte = c.createBufferSource(); fonte.buffer = prontos[k]; fonte.playbackRate.value = tom;
      fonte.connect(s); fonte.start(t0);
      fim = t0 + prontos[k].duration / tom;
    } else fim = SomReceitas[nome](m, s, t0);
    if (voz) { voz.g = s; voz.fonte = fonte; voz.fim = fim; voz.inicio = t0; voz.nome = nome; voz.prio = D[2]; }
    return fim;
  }
  function cortar(v, t, seg) {
    if (v.g) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, seg / 4); }
    if (v.fonte) try { v.fonte.stop(t + seg); } catch (e) { /* já tinha acabado */ }
    v.fim = 0; v.g = null; v.fonte = null;
  }
  /** Um lugar para um som de prioridade `prio`: livre, ou de quem vale menos. Quatro iguais ao mesmo tempo bastam. */
  function vaga(nome, prio, t) {
    var i, livre = null, fraca = null, velha = null, iguais = 0;
    for (i = 0; i < MAX_VOZES; i++) {
      var v = vozes[i];
      if (v.fim <= t) { livre = v; continue; }
      if (v.nome === nome) { iguais++; if (!velha || v.inicio < velha.inicio) velha = v; }
      if (v.prio < prio && (!fraca || v.prio < fraca.prio || (v.prio === fraca.prio && v.fim < fraca.fim))) fraca = v;
    }
    if (iguais >= MAX_IGUAIS) { cortar(velha, t, 0.05); return velha; }
    if (livre) return livre;
    if (fraca) cortar(fraca, t, 0.012);
    return fraca;
  }
  function dentroDe(x, y, z) { return typeof Construcoes !== 'undefined' && typeof Construcoes.dentro === 'function' ? !!Construcoes.dentro(x, y, z) : false; }

  /**
   * Toca `nome` com `vol` (0..1,5; padrão 1). Com (x, z) o som tem lugar: perde força e agudo com a distância, vem do
   * lado certo e se abafa atrás de parede. `opcoes` (pode ser um objeto fixo de quem chama):
   *   atras: true = há obstáculo no meio (o Afogado sem linha de visão); y: altura; tom: 0,5 a 2 (inchado 0,8,
   *   corredor 1,15); atraso: segundos à frente. Devolve false se não tocou (longe, repetido, sem voz, pausado).
   */
  function tocar(nome, vol, x, z, opcoes) {
    nome = APELIDOS[nome] || nome;
    var D = LISTA[nome];
    if (!D || !podeTocar() || ctx.state !== 'running') return false;
    if (nivelMundo <= 0 && D[4] !== 'ui') return false;      // jogo pausado: só o menu soa
    var t = ctx.currentTime, forca = Number.isFinite(vol) ? limitar(vol, 0, 1.5) : 1, lado = 0, corte = 20000, atraso = 0, tom = 1;
    if (ultimaVez[nome] !== undefined && t - ultimaVez[nome] < 0.045) return false;   // dois avisos do mesmo golpe são um som só
    if (opcoes) { if (Number.isFinite(opcoes.atraso)) atraso = limitar(opcoes.atraso, 0, 3); if (Number.isFinite(opcoes.tom)) tom = limitar(opcoes.tom, 0.5, 2); }
    if (Number.isFinite(x) && Number.isFinite(z) && D[0] < 1e8 && typeof Jogador !== 'undefined') {
      var dx = x - Jogador.pos.x, dz = z - Jogador.pos.z, d = Math.sqrt(dx * dx + dz * dz), r = d / D[0];
      forca /= 1 + r * r;
      if (forca < 0.012) return false;
      if (d > 0.6) lado = (Math.cos(Jogador.yaw) * dx - Math.sin(Jogador.yaw) * dz) / d * 0.85 * Math.min(1, d / 3);
      corte = 600 + 19000 * Math.exp(-d / (D[0] * 1.6));
      if (d > 1.2) {
        var y = opcoes && Number.isFinite(opcoes.y) ? opcoes.y : Jogador.pos.y;
        if ((opcoes && opcoes.atras) || dentroDe(x - dx / d * 0.6, y + 1, z - dz / d * 0.6) !== dentro) {   // 0,6 m para cá: a face da parede é deste lado
          forca *= 0.5; corte = Math.min(corte, 900); }
      }
    }
    var real = dentro && CASA[nome] ? CASA[nome] : nome, voz = vaga(real, D[2], t);
    if (!voz) return false;
    ultimaVez[nome] = t;
    soar(mesa, real, forca * (0.84 + Math.random() * 0.35), lado, corte, t + 0.002 + atraso, tom * (0.94 + Math.random() * 0.12), voz);   // ±1,5 dB
    if (D[4] === 'tiros' && forca > 0.2) ceder(mesa, t + atraso);
    return true;
  }
  function contarVozes() { var n = 0; if (ctx) for (var i = 0; i < MAX_VOZES; i++) if (vozes[i].fim > ctx.currentTime) n++; return n; }

  // ── passos ──────────────────────────────────────────────────────────────────────────────────
  var PASSOS = { asfalto: 'passo-asfalto', terra: 'passo-terra', capim: 'passo-capim', madeira: 'passo-madeira', agua: 'passo-agua' };
  /** Sem ajuda de quem chama: dentro de casa é tábua, estrada é asfalto, o resto é terra ou mato. */
  function chaoEm(x, z) {
    if (dentro) return 'madeira';
    var e = typeof Estradas !== 'undefined' && typeof Estradas.tipoEm === 'function' ? Estradas.tipoEm(x, z) : 'terra';
    return e === 'rodovia' || e === 'rua' ? 'asfalto' : e === 'terra' ? 'terra' : 'capim';
  }

  // ── o vale: laços compridos, bichos raros, música com hora marcada ──────────────────────────
  function montarAmbiente(m) {
    var c = m.c, A = { m: m, fontes: {}, vento: null, folhas: null, agua: null, grilos: null, bordao: null, tenso: null };
    function faixa(tipo, freq, q, v, destino) { var f = c.createBiquadFilter(), g = c.createGain(); f.type = tipo; f.frequency.value = freq; f.Q.value = q; g.gain.value = v; f.connect(g); g.connect(destino); return { f: f, g: g }; }
    A.vento = faixa('bandpass', 420, 0.45, 0, m.ambiente);
    A.assobio = faixa('bandpass', 900, 3.5, 0, m.ambiente);        // a rajada mais forte assobia
    A.folhas = faixa('bandpass', 3000, 0.5, 0, m.ambiente);
    A.agua = faixa('bandpass', 780, 0.9, 0, m.ambiente);
    A.grilos = ganho(c, 0, m.ambiente);
    A.bordao = ganho(c, 0, m.musica);
    A.tenso = ganho(c, 0, m.musica);
    A.entradas = { 'ar-curto': [A.vento.f, A.assobio.f], 'ar-longo': [A.folhas.f, A.agua.f, A.vento.f], 'laco-bordao': [A.bordao], 'laco-tenso': [A.tenso], 'laco-grilos': [A.grilos] };
    for (var n in A.entradas) entrarLaco(A, n);
    A.dentro = false; A.noite = -1; A.rajada = 0.4;
    A.proxVento = 0; A.proxNota = c.currentTime + 4; A.proxRangido = c.currentTime + 9; A.proxBicho = c.currentTime + 7; A.proxBatida = 0; A.batida = 0; A.intervalo = 0.3;
    return A;
  }
  function entrarLaco(A, nome) {
    var L = lacos[nome], c = A.m.c, i;
    if (!L || !L.b || A.fontes[nome]) return;
    var s = A.fontes[nome] = c.createBufferSource();
    s.buffer = L.b; s.loop = true;
    for (i = 0; i < A.entradas[nome].length; i++) s.connect(A.entradas[nome][i]);
    s.start(c.currentTime, Math.random() * L.b.duration);
  }
  /** Força do vento, da folha e da água agora. `seg`: em quanto tempo chega lá. */
  function soprarVento(A, t, seg) {
    var r = A.rajada, d = A.dentro, k = seg / 3;
    A.vento.g.gain.setTargetAtTime((0.028 + r * 0.075) * (d ? 0.25 : 1), t, k); A.vento.f.frequency.setTargetAtTime((d ? 240 : 380) + r * (d ? 120 : 420), t, k);
    A.assobio.g.gain.setTargetAtTime(d ? 0.03 * r * r : 0.06 * r * r * r, t, k); A.assobio.f.frequency.setTargetAtTime(700 + r * 520, t, k);
    A.folhas.g.gain.setTargetAtTime((0.005 + r * r * 0.034) * (d ? 0.08 : 1), t, k);
    A.agua.g.gain.setTargetAtTime(d ? 0.003 : 0.016, t, k);
  }
  var ESCALA = [1, 1.0595, 1.189, 1.3348, 1.4983, 1.5874, 2];   // lá frígio: nunca resolve
  /**
   * Anda o ambiente em `t`, deixando agendado tudo o que cai até `t + frente`. A batida soma sempre o mesmo
   * intervalo à hora anterior (nunca "agora mais um tanto"): o relógio do navegador treme, a música não.
   */
  function andarAmbiente(A, t, frente, aperto, noite, abrigado) {
    var m = A.m, x;
    if (abrigado !== A.dentro) { A.dentro = abrigado; soprarVento(A, t, abrigado ? 0.18 : 0.45); A.grilos.gain.setTargetAtTime(noite * (abrigado ? 0.25 : 1) * 0.09, t, 0.08); A.proxVento = t + 1.2; }
    if (t >= A.proxVento) { A.rajada = Math.random(); x = 2.2 + Math.random() * 3.5; soprarVento(A, t, x); A.proxVento = t + x; }
    if (Math.abs(noite - A.noite) > 0.02) { A.noite = noite; if (noite > 0) pedirLaco('laco-grilos'); A.grilos.gain.setTargetAtTime(noite * (abrigado ? 0.25 : 1) * 0.09, t, 1.5); }
    if (t >= A.proxBicho) {          // com perigo por perto os bichos calam: o silêncio também avisa
      if (aperto < 0.15) soar(m, noite > 0.5 ? 'coruja' : Math.random() < 0.7 ? 'passaro' : 'cigarra', (0.4 + Math.random() * 0.6) * (abrigado ? 0.3 : 1), Math.random() * 1.6 - 0.8, abrigado ? 1500 : 5200, t, 0.94 + Math.random() * 0.12, null);
      A.proxBicho = t + 16 + Math.random() * 34;
    }
    if (t >= A.proxRangido) { soar(m, Math.random() < 0.55 ? 'ranger' : 'chapa', abrigado ? 1 : 0.6, Math.random() * 1.4 - 0.7, abrigado ? 6000 : 2600, t, 0.85 + Math.random() * 0.3, null); A.proxRangido = t + 18 + Math.random() * 26; }
    A.bordao.gain.setTargetAtTime(0.06 + aperto * 0.05, t, 1.5);
    A.tenso.gain.setTargetAtTime(aperto > 0.02 ? aperto * 0.11 : 0, t, 1.2);
    if (t >= A.proxNota) { soar(m, 'nota', 0.5 + Math.random() * 0.4, Math.random() * 0.8 - 0.4, 20000, t, ESCALA[Math.floor(Math.random() * ESCALA.length)], null); A.proxNota = t + (aperto > 0.4 ? 4 + Math.random() * 3 : 8 + Math.random() * 10); }
    if (aperto <= 0.15) { A.proxBatida = 0; return; }
    if (!A.proxBatida) { A.proxBatida = t + 0.05; A.batida = 0; A.intervalo = passoDe(aperto); }
    while (A.proxBatida < t) { A.proxBatida += A.intervalo; A.batida = (A.batida + 1) % 8; }   // o jogo engasgou: pula, sem sair do compasso
    while (A.proxBatida < t + frente) {
      var b = A.batida;
      if (b === 0 || b === 3) soar(m, 'batida', (b ? 0.62 : 1) * (0.55 + aperto * 0.45), 0, 20000, A.proxBatida, 1, null);
      else if (b === 6 && aperto > 0.6) soar(m, 'batida', 0.45, 0, 20000, A.proxBatida, 1.12, null);
      if (aperto > 0.5 && b % 2) soar(m, 'tique', 0.35 + aperto * 0.4, b % 4 === 1 ? -0.3 : 0.3, 20000, A.proxBatida, 1, null);
      A.proxBatida += A.intervalo; A.batida = (b + 1) % 8;
      if (A.batida === 0) A.intervalo = passoDe(aperto);     // o andamento só muda na virada do compasso
    }
  }
  function passoDe(aperto) { return Math.round((0.33 - aperto * 0.11) * 50) / 50; }

  var ambiente = null, tensao = 0, alvoTensao = 0, dentro = false, submerso = false, noite = 0;
  function pulsar() {
    if (!podeTocar() || nivelMundo <= 0 || ctx.state !== 'running') return;
    if (!ambiente) ambiente = montarAmbiente(mesa);
    tensao += (alvoTensao - tensao) * (alvoTensao > tensao ? 0.18 : 0.026); // sobe logo, desce devagar
    andarAmbiente(ambiente, ctx.currentTime + 0.03, 0.45, submerso ? 0 : tensao, noite, dentro);
  }
  function ligarRelogio() { if (!relogio) relogio = setInterval(protegido(pulsar, 'ambiente'), 100); }
  function pararRelogio() { if (relogio) { clearInterval(relogio); relogio = null; } }

  function aplicar() {
    if (ligado) assar();
    if (!ctx) return;
    if (ligado && !pausado) {
      if (ctx.state === 'suspended') ctx.resume().catch(function () { /* o navegador pede um toque */ });
      if (nivelMundo > 0) ligarRelogio(); else pararRelogio();
    } else {
      pararRelogio();
      if (ctx.state === 'running') ctx.suspend().catch(function () {});
    }
  }
  /** Volume do mundo (0 a 1) sem parar o áudio: 0 na pausa do jogador, ~0,35 com a mochila aberta. Menu e mochila continuam. */
  function mundo(n) {
    nivelMundo = n === undefined || n === true ? 1 : n === false ? 0 : Number.isFinite(n) ? limitar(n, 0, 1) : 1;
    if (mesa) { var g = mesa.mundo.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(nivelMundo, t, nivelMundo < 0.5 ? 0.03 : 0.08); }
    aplicar();
  }
  /** Debaixo d'água: na morte tudo perde o agudo e o vale some. */
  function submergir(sim) {
    submerso = !!sim;
    if (!mesa) return;
    mesa.abafador.frequency.cancelScheduledValues(ctx.currentTime);
    mesa.abafador.frequency.setTargetAtTime(submerso ? 520 : 18000, ctx.currentTime, submerso ? 0.5 : 0.08);
  }

  /** Navegador: o áudio só nasce depois de um toque ou tecla. No Console pode tocar direto. */
  function desbloquear() { if (ligado && garantir()) aplicar(); }
  window.addEventListener('pointerdown', protegido(desbloquear, 'som'), true);
  window.addEventListener('keydown', protegido(desbloquear, 'som'), true);

  // ── o que o jogo conta ao som ──────────────────────────────────────────────────────────────
  var DEPOIS_DO_TIRO = { atraso: 0.055 };
  Eventos.ouvir('dano-jogador', function () { tocar('dano', 1); });
  Eventos.ouvir('afogado-morto', function (x, z) { tocar('afogado-queda', 1, x, z, { atraso: 0.18 }); }); // o baque cai no contato do corpo com o chão
  Eventos.ouvir('jogador-morto', function () { tocar('morte', 1); submergir(true); });
  Eventos.ouvir('acerto', function (x, z, dano, parte) { if (parte !== 'explosao') tocar(parte === 'cabeca' ? 'acerto-cabeca' : 'acerto', 1, undefined, undefined, DEPOIS_DO_TIRO); });
  Eventos.ouvir('sem-folego', function () { relogioFolego = Math.min(relogioFolego, 0.1); });
  Eventos.ouvir('tempo', function (hora) { if (Number.isFinite(hora)) noite = hora < 5 || hora >= 20 ? 1 : hora < 6.5 ? (6.5 - hora) / 1.5 : hora > 18 ? (hora - 18) / 2 : 0; });
  var relogioLento = 0, relogioAbrigo = 0, relogioCoracao = 0, relogioFolego = 0;
  Sistemas.registrar({
    nome: 'som', ordem: 98,
    novaPartida: function () { alvoTensao = 0; tensao = 0; noite = 0; submergir(false); },
    atualizar: function (dt) {
      relogioLento -= dt; relogioAbrigo -= dt; relogioCoracao -= dt; relogioFolego -= dt;
      var p = Jogador.pos;
      if (relogioAbrigo <= 0) { relogioAbrigo = 0.12; dentro = dentroDe(p.x, p.y + 1, p.z); }
      if (relogioLento <= 0) {
        relogioLento = 0.4;
        var n = 0;
        if (typeof Afogados !== 'undefined') {
          if (typeof Afogados.perseguindo === 'number') n = Afogados.perseguindo;
          else if (typeof Afogados.perseguindo === 'function') n = Afogados.perseguindo();
          else n = Afogados.perto(p.x, p.z, 12) * 0.7;   // sem a conta exata, perto demais já é perseguição
        }
        alvoTensao = n > 0 ? Math.min(1, 0.45 + n * 0.14) : 0;
      }
      if (typeof Sobrevivencia === 'undefined' || Sobrevivencia.morto) return;
      if (relogioCoracao <= 0 && Sobrevivencia.vida < 25) {
        relogioCoracao = 0.62 + Sobrevivencia.vida / 25 * 0.4;
        tocar('coracao', 1.2 - Sobrevivencia.vida / 50);
      }
      if (relogioFolego <= 0 && Sobrevivencia.folego < 18) { relogioFolego = 1.12; tocar('respiracao', 1 - Sobrevivencia.folego / 30); }
    },
  });

  var API = {
    /** Outro arquivo acrescenta um som: `ficha` = uma linha de LISTA; a receita entra em SomReceitas com o mesmo nome. Antes de `iniciar`. */
    registrar: function (nome, ficha, umaSo) { LISTA[nome] = ficha; if (umaSo) UMA_SO[nome] = umaSo; },
    /** A mesa e o contexto para um som contínuo (motor), ou null se agora não dá para tocar. */
    canal: function () { return podeTocar() && ctx.state === 'running' && nivelMundo > 0 ? mesa : null; },
    iniciar: function (somLigado, vol) { ligado = somLigado !== false; if (Number.isFinite(vol)) volume = limitar(vol, 0, 10) / 10; if (NO_CONSOLE) desbloquear(); if (ligado) assar(); },
    ligado: function () { return ligado; },
    alternar: function () { ligado = !ligado; if (ligado) garantir(); aplicar(); if (ligado) tocar('confirmar', 1); return ligado; },
    /** Volume geral, de 0 a 10. */
    volume: function (n) { volume = limitar(n, 0, 10) / 10; if (mesa) mesa.mestre.gain.setTargetAtTime(volume, ctx.currentTime, 0.03); },
    /** Pausa de fora (Console, aba oculta): suspende o áudio inteiro. Para a pausa do jogador use `mundo(0)`. */
    pausar: function (p) { pausado = !!p; aplicar(); },
    mundo: mundo,
    /** Ficha nova na lista (os arquivos 22 a 24 acrescentam as deles). `variantes`: menos, para som longo.
     *  O sexto número da ficha é a taxa de amostras: som comprido e grave cabe em metade da memória. */
    registrar: function (nome, ficha, variantes) { LISTA[nome] = ficha; if (variantes) UMA_SO[nome] = variantes; },
    submergir: submergir, tocar: tocar,
    menu: function () { tocar('menu', 1); },
    confirmar: function () { tocar('confirmar', 1); },
    cancelar: function () { tocar('cancelar', 1); },
    pulo: function () { tocar('pulo', 1); },
    /** Passo do jogador ou de outro: `chao` = 'asfalto', 'terra', 'capim', 'madeira' ou 'agua'; `forca` 0,4 agachado, 1 andando, 1,3 correndo. */
    passo: function (chao, forca, x, z) {
      var p = Jogador.pos;
      tocar(PASSOS[chao] || PASSOS[chaoEm(Number.isFinite(x) ? x : p.x, Number.isFinite(z) ? z : p.z)], Number.isFinite(forca) ? forca : 1, x, z);
    },
    pouso: function (forca) { tocar('pouso', Number.isFinite(forca) ? forca : 1); },
    porta: function (abriu, x, z) { tocar(abriu ? 'porta-abre' : 'porta-fecha', 1, x, z); },
    coletar: function () { tocar('pegar', 1); },
  };

  if (window.__PULSY_TEST__) {
    window.__PULSY_TEST__.som = {
      api: API, LISTA: LISTA, APELIDOS: APELIDOS, lacos: lacos, assados: assados,
      montar: montar, soar: soar, ceder: ceder, montarAmbiente: montarAmbiente, andarAmbiente: andarAmbiente, receita: function (n) { return SomReceitas[n]; },
      nomes: function () { return Object.keys(LISTA); }, tocar: tocar, vozes: contarVozes, chaoEm: chaoEm, pedirLaco: function (n) { pedirLaco(n); assar(); },
      forcar: function (o) { if ('dentro' in o) { dentro = o.dentro; relogioAbrigo = 1e9; } if ('noite' in o) noite = o.noite; if (o.solto) relogioAbrigo = 0; },
      forno: function () { return { faltam: fila.length + (assando ? 1 : 0), prontos: Object.keys(assados).length, bytes: bytes, maiorTrecho: maiorTrecho, falhas: falhas }; },
      mesa: function () { return mesa; }, listaVozes: function () { return vozes.map(function (v) { return { nome: v.nome, prio: v.prio, viva: !!ctx && v.fim > ctx.currentTime }; }); },
      estado: function () { return { ctx: ctx ? ctx.state : 'nenhum', ligado: ligado, pausado: pausado, mundo: nivelMundo, tensao: tensao, alvo: alvoTensao, submerso: submerso, dentro: dentro, noite: noite, relogio: !!relogio }; },
    };
  }
  return API;
})();
