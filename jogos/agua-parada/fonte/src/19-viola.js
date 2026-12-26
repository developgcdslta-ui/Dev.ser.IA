// A música do vale: viola caipira, dedilhada nota a nota. Afinação rio abaixo (sol aberto), que é a do rio deste jogo.
//
// A corda é a de Karplus e Strong: um estalo de ruído que dá voltas numa linha de atraso e perde o agudo a cada volta. As
// cordas da viola andam em pares; as graves, com a parceira uma oitava acima. Três notas são assadas (sol grave, médio e
// agudo) e o resto é a velocidade de leitura. Todas as frases daqui são originais, escritas para este jogo.
//
// Frase = [[tempo em batidas, semitom a partir do sol médio (196 Hz), força 0..1], ...]
var Viola = (function () {
  /** Uma corda solta em `d`: f Hz, `morre` = quanto dura (0 abafada .. 1 solta), a partir da amostra `o`. */
  function corda(d, o, f, taxa, forca, morre, brilho) {
    var g = f < 150 ? 0.5 : f < 300 ? 0.36 : 0.2;             // quanto do agudo cada volta come: a corda fina dá mais voltas por segundo
    var N = taxa / f, n = Math.floor(N - g), frac = N - g - n, linha = new Float32Array(n + 2), i, a = 0, p = 0, velho = 0, saida, total = 0;
    for (i = 0; i <= n; i++) { a += ((Math.random() * 2 - 1) - a) * brilho; linha[i] = a; total += a; }
    for (i = 0; i <= n; i++) linha[i] -= total / (n + 1);
    var dedo = Math.max(1, Math.floor(n * 0.17)), perda = Math.pow(0.001, 1 / (f * (0.12 + morre * 3.4)));   // -60 dB em 0,12 a 3,5 s
    for (i = o; i < d.length; i++) {
      var q = (p + 1) % (n + 1), x = linha[p] * frac + linha[q] * (1 - frac);          // o atraso fica em n + frac: a corda sai afinada
      saida = (x * (1 - g) + velho * g) * perda; velho = x;
      d[i] += (linha[p] - linha[(p + dedo) % (n + 1)] * 0.55) * forca;                                       // dedo longe do cavalete: tira um harmônico
      linha[p] = saida; p = q;
    }
  }
  function tocada(f, seg, taxa, morre, brilho) {
    var d = new Float32Array(Math.floor(seg * taxa)), grave = f < 300, i, pico = 0, y = 0, z = 0;
    corda(d, 0, f * 0.9995, taxa, 0.6, morre, brilho); corda(d, Math.floor(taxa * 0.004), grave ? f * 2.002 : f * 1.0018, taxa, grave ? 0.42 : 0.5, morre * (grave ? 0.7 : 1), brilho);
    for (i = 0; i < d.length; i++) { y += (d[i] - y) * 0.16; z += (y - z) * 0.03; d[i] += (y - z) * 0.9; if (Math.abs(d[i]) > pico) pico = Math.abs(d[i]); }   // o bojo da viola reforça o médio
    for (i = 0; i < d.length; i++) d[i] *= 0.6 / pico * Math.min(1, (d.length - i) / (taxa * 0.15));
    return d;
  }
  function receita(f, seg, morre, brilho) {
    return function (m, s, t) {
      var c = m.c, taxa = 16000, D = tocada(f, seg, taxa, morre, brilho), b = c.createBuffer(1, D.length, taxa), o = c.createBufferSource();
      b.getChannelData(0).set(D); o.buffer = b; o.connect(s); o.start(t); return t + seg;
    };
  }
  var SOL = 196, SONS = {
    'viola-grave': [[1e9, 0.75, 0, 2.7, 'musica', 16000], 2, receita(SOL / 2, 2.65, 0.8, 0.45)],
    'viola-media': [[1e9, 0.62, 0, 2.5, 'musica', 16000], 2, receita(SOL, 2.45, 0.75, 0.5)],
    'viola-aguda': [[1e9, 0.9, 0, 2, 'musica', 16000], 2, receita(SOL * 2, 1.95, 0.7, 0.6)],
    'viola-surda': [[1e9, 1.05, 0, 0.45, 'musica', 16000], 2, receita(SOL * 0.8409, 0.42, 0.045, 0.4)],   // mi abafado com a palma: o pé da perseguição
  };

  // ── as modas ─────────────────────────────────────────────────────────────────────────────
  /** Compasso de três: baixo no um, a melodia em terças no resto. */
  function toada(compassos) {
    var F = [], i, j;
    for (i = 0; i < compassos.length; i++) for (j = 0; j < compassos[i].length; j++) F.push([i * 3 + compassos[i][j][0], compassos[i][j][1], compassos[i][j][2]]);
    return F;
  }
  var B = 0.95, M = 0.6, T = 0.34;                         // baixo, melodia, terça de baixo
  var MODAS = {
    // o título: mi menor que visita o dó e o sol e volta sem fechar
    titulo: { bpm: 74, descansa: 7, notas: toada([
      [[0, -15, B], [1, 4, T], [1.5, 9, T], [2, 16, M], [2.75, 14, M]], [[0, -3, B * 0.8], [0.5, 12, M], [1, 16, M], [1, 12, T], [2, 19, M], [2, 16, T]],
      [[0, -7, B], [1, 5, T], [1.5, 9, T], [2, 17, M], [2, 14, T], [2.75, 16, M]], [[0, -12, B], [0.5, 4, T], [1, 7, T], [2, 14, M], [2, 11, T], [2.75, 12, M]],
      [[0, -5, B], [1, 2, T], [1.5, 7, T], [2, 11, M], [2.75, 14, M]], [[0, -15, B], [0.5, 4, T], [1, 9, T], [2, 12, M], [2, 9, T]],
      [[0, -10, B], [1, 5, T], [1.5, 9, T], [2, 12, M], [2.5, 11, M], [2.75, 9, M]], [[0, -15, B], [0.12, -8, 0.5], [0.24, -3, 0.5], [0.36, 4, 0.5], [0.48, 9, M]], [[1, 16, T], [2, 19, T]],
      [[0, -7, B], [0.5, 9, M], [1, 12, M], [1, 9, T], [2, 16, M], [2, 12, T]], [[0, -12, B], [0.5, 7, T], [1, 11, M], [1, 7, T], [2, 14, M], [2, 11, T]],
      [[0, -5, B], [0.5, 7, T], [1, 9, M], [2, 11, M], [2.5, 7, T]], [[0, -15, B], [0.14, -8, 0.5], [0.28, -3, 0.5], [0.42, 4, 0.5], [0.56, 9, 0.5], [0.7, 12, 0.5]]]) },
    // dentro de casa, com o fogo aceso: a mesma moda, em sol, mais perto
    pouso: { bpm: 66, notas: toada([
      [[0, -12, B], [1, 4, T], [1.5, 7, T], [2, 12, M], [2, 9, T]], [[0, -5, B * 0.8], [1, 14, M], [1, 11, T], [2, 16, M], [2, 12, T]], [[0, -7, B], [1, 9, T], [1.5, 12, M], [2.5, 11, M]],
      [[0, -12, B], [1, 7, M], [1, 4, T], [2, 4, T]], [[0, -5, B], [1, 6, T], [1.5, 9, M], [2, 11, M]], [[0, -12, B], [0.15, -5, 0.5], [0.3, 0, 0.5], [0.45, 4, 0.5], [0.6, 7, M]]]) },
  };
  // pedaços soltos, para o vale: curtos, com muito ar em volta
  var DIA = [
    [[0, 4, M], [0.5, 9, M], [1, 12, M], [1, 9, T], [2.5, 11, M], [2.5, 7, T], [4, -3, B * 0.7]],
    [[0, -12, B * 0.7], [1, 11, M], [1, 7, T], [1.75, 12, M], [1.75, 9, T], [2.5, 14, M], [2.5, 11, T]],
    [[0, 16, M], [0.5, 14, M], [1, 12, M], [2, 9, M], [2, 5, T], [3.5, -7, B * 0.7]],
    [[0, -15, B * 0.7], [0.15, -8, 0.4], [0.3, -3, 0.4], [0.45, 4, 0.4], [2, 9, M], [2.75, 7, M]],
    [[0, 9, M], [0, 5, T], [1, 12, M], [1, 9, T], [2, 11, M], [2, 7, T], [3, 4, M]],
  ];
  var NOITE = [
    [[0, -15, B * 0.7], [2, 4, T], [3.5, 5, T]], [[0, -3, 0.5], [1.5, 1, T], [3, -3, T], [5, -15, 0.6]], [[0, 9, T], [1.5, 8, T], [3, 4, M], [5, -15, 0.5]],
    [[0, -10, 0.6], [2, 5, T], [3, 4, T], [5, -3, T]],
  ];
  /** O som e o tom que dão o semitom `n`. */
  function onde(n) { var g = n < -5 ? 'viola-grave' : n > 7 ? 'viola-aguda' : 'viola-media'; return [g, Math.pow(2, (n - (g === 'viola-grave' ? -12 : g === 'viola-aguda' ? 12 : 0)) / 12)]; }
  /** Marca a frase inteira a partir de `t` por `toca(nome, força, lado, t, tom)`. Devolve quando ela acaba. */
  function frase(F, bpm, t, forca, toca) {
    var passo = 60 / bpm, i, fim = t, x, q;
    for (i = 0; i < F.length; i++) { q = onde(F[i][1]); x = t + F[i][0] * passo + (Math.random() - 0.3) * 0.016; toca(q[0], F[i][2] * forca * (0.88 + Math.random() * 0.2), limitar(F[i][1] * 0.015, -0.25, 0.3), x, q[1]); if (x > fim) fim = x; }
    return fim + 1.6;
  }
  return { SONS: SONS, MODAS: MODAS, DIA: DIA, NOITE: NOITE, frase: frase, onde: onde, tocada: tocada };
})();
