// Malhas · base: as 34 peças e estruturas que o jogador constrói (`pecas.json`), com cara de coisa feita à mão
// com o que sobrou: tábua de larguras e tons diferentes, chapa ondulada com ferrugem, tijolo em fiadas.
//
//   Malhas.pecaDeBase(id, variacao, nivel) → geometria em cache (não dê `dispose`)     Malhas.pecasDeBase → ids
//   Malhas.folhaDeBase(id, nivel)          → só a folha que se move (portas e portão), ou null
//   Malhas.FOLHAS[id] → { x, y, z, eixo, abre }     onde a folha entra na peça e como gira (abaixo)
//   Malhas.variacoesDeBase(id) → quantas   Malhas.niveisDeBase(lista, x, z, qualidade) → escreve `nivel` em cada item
//
// NÍVEL: 0 perto, 1 média, 2 longe. Quem escolhe é `niveisDeBase`: começa com tudo em 2 e melhora do mais perto para o
// mais longe enquanto couber no orçamento da qualidade (12, 8 e 5 mil triângulos). Assim a base cheia sempre cabe.
//
// CONVENÇÃO (a mesma de `Malhas.peca`): célula de (0,0,0) a (2,3,2), origem no canto; peça de aresta ao longo de X, em
// z = 0, com as duas faces à vista. A face de FORA é a +Z (tábua em pé, tijolo aparente); a −Z é a de dentro (travessas,
// reboco). Duas células: z de 0 a 4 (escada, cama, bancada mecânica). Duas arestas: x de 0 a 4 (portão).
//   piso          a face de cima em y = 0, o corpo para baixo        fundação   de y = 0 (chão) a y = 0,5 (piso),
//   rampa         de y = 0 em z = 0 a y = 0,5 em z = 2                          com pés que descem até −0,9
//   telhado       uma água: beiral em z = 0 (y = 0) e alto em z = 2 (y = 0,6). Duas células de costas (giro 0 e 2)
//                 fazem a cumeeira; várias seguidas no mesmo giro fazem dente de serra. Já vem com os oitões.
//   estruturas    no meio da célula (1, 0, 1), de frente para +Z; as de duas células, encostadas no lado −X
//
// FOLHAS: a geometria da folha tem a DOBRADIÇA na origem. Fechada, vai em (x, y, z) da peça, sem girar.
//   porta-de-madeira, porta-de-metal   eixo 'y', em x = 0,55: gire em Y de 0 (fechada) até `abre` (−1,75 rad: abre para
//                                      +Z; o sinal contrário abre para −Z). A folha fechada cobre 0,55..1,45.
//   portao-de-garagem                  eixo 'x', na verga (y = 2,55): basculante. Gire em X de 0 até `abre` (+1,45 rad: a
//                                      folha sobe e fica deitada para dentro, no lado −Z). Não varre o chão onde há carro.
// A peça inteira (`pecaDeBase` da porta) já vem com a folha fechada: serve ao fantasma da construção. No portão, ela traz
// também o quadro; `pecaDeBase('portao-de-garagem', 9)` é só o quadro, para quem põe a folha à parte.
// Variação 9 é estado, não sorteio: quadro sem folha no portão, estacas quebradas na armadilha (ver `Estruturas.variacao`).
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, G = Malhas.GRADE, Obra = K.Obra, cl = K.cl, cil = K.cil, barra = K.barra, folha = K.folha, dupla = K.folhaDupla, perfil = K.perfil, chanfrada = K.chanfrada, galho = K.galho, acaso = K.acaso;
  var MAD = [0x84745e, 0x766855, 0x8f806a, 0x7e776a, 0x6c5e4d, 0x897c67, 0x726b5f], FUNDO = 0x2a241e, VIGA = 0x5a4b3b, FERRO = 0x6f7678, PRETO = COR.preto;
  var CHAPA = [0x848c8d, 0x767f82, 0x90958f, 0x6d7d80, 0x7f7a72], TIJ = [0x855c4c, 0x7d574a, 0x8b6454, 0x765045, 0x825f51], MASSA = 0x89847a, REBOCO = 0xaea38c;
  var X0 = G.portaX, X1 = X0 + G.portaLargura, HP = G.portaAltura, JX0 = 0.5, JX1 = 1.5, JY0 = 1, JY1 = 2.1, SOBE = 0.6;
  var CHEIA = 0, JANELA = 1, VAO = 2;

  // ── tábuas, chapas e fiadas ──────────────────────────────────────────────────────────────
  /** Onde cortar [a, b] em `n` partes de larguras diferentes. */
  function cortes(a, b, n, sem) {
    var L = [0], s = 0, i; for (i = 0; i < n; i++) { s += 0.72 + 0.56 * acaso(i * 5 + sem * 13 + 2); L.push(s); }
    for (i = 0; i <= n; i++) L[i] = a + (b - a) * L[i] / s; return L;
  }
  function tom(i, sem, T) { T = T || MAD; return T[Math.floor(acaso(i * 7 + sem * 11 + 5) * T.length) % T.length]; }
  /** Multiplica a cor do que entrou desde o vértice `i0`. */
  function tingir(o, i0, f) { for (var i = i0 * 3; i < o.c.length; i++) o.c[i] *= f; }
  function vs(o) { return o.p.length / 3; }
  /** Tábuas em pé numa face virada para ±Z. op: folga (m), dente (m de ponta desigual), sem, T, claro. */
  function emPe(o, x0, x1, y0, y1, z, lado, n, op) {
    var L = cortes(x0, x1, n, op.sem), g = op.folga || 0, d = op.dente || 0, i;
    for (i = 0; i < n; i++) {
      var a = L[i] + (i ? g / 2 : 0), b = L[i + 1] - (i < n - 1 ? g / 2 : 0), r = acaso(i * 3 + op.sem), t = g * 0.7 * (acaso(i * 9 + op.sem) - 0.5), zi = z - lado * (g ? 0.012 * (i % 2) : 0);
      var yb = y0 + (y0 < 0.01 ? d * r : 0), yt = y1 - d * acaso(i * 17 + op.sem);
      folha(o, [a - t, yb, zi, b - t, yb, zi, b + t, yt - (g ? 0.02 * r : 0), zi, a + t, yt, zi], tom(i, op.sem, op.T), 0, 0, lado);
    }
  }
  /** Tábuas deitadas numa face virada para +Y (piso, estrado): correm ao longo de Z. */
  function noChao(o, x0, x1, z0, z1, y, n, op) {
    var L = cortes(x0, x1, n, op.sem), g = op.folga || 0, d = op.dente || 0, i;
    for (i = 0; i < n; i++) { var a = L[i] + g / 2, b = L[i + 1] - g / 2, r = acaso(i * 5 + op.sem) * d, q = acaso(i * 8 + op.sem) * d; folha(o, [a, y, z0 + r, b, y, z0 + r, b, y, z1 - q, a, y, z1 - q], tom(i, op.sem, op.T), 0, 1, 0); }
  }
  /** Chapa ondulada: dobras em pé entre x0 e x1. */
  function ondulada(o, x0, x1, y0, y1, z, lado, n, fundo, T, sem) {
    var i, p = (x1 - x0) / n, f0 = Math.round(x0 / p);
    for (i = 0; i < n; i++) { var par = (i + f0) % 2, za = z - lado * (par ? fundo : 0), zb = z - lado * (par ? 0 : fundo), a = x0 + i * p; folha(o, [a, y0, za, a + p, y0, zb, a + p, y1, zb, a, y1, za], T[Math.floor((a + 0.01) / 0.7 + sem) % T.length], 0, 0, lado); }
  }
  /** Tijolo aparente: fiadas compridas e curtas alternadas (amarração inglesa), com a massa no fundo. */
  function fiadas(o, x0, x1, y0, y1, z, lado, n, juntas, sem) {
    var h = (y1 - y0) / n, i, g = 0.014, s = lado, W = x1 - x0, m = Math.max(1, Math.round(W / 0.5));
    if (g) folha(o, [x0, y0, z - s * 0.012, x1, y0, z - s * 0.012, x1, y1, z - s * 0.012, x0, y1, z - s * 0.012], MASSA, 0, 0, s);
    for (i = 0; i < n; i++) { var zz = z - s * (i % 2 ? 0.008 : 0), a = y0 + i * h + g, b = y0 + (i + 1) * h; folha(o, [x0, a, zz, x1, a, zz, x1, b, zz, x0, b, zz], tom(i, sem, TIJ), 0, 0, s); }
    if (!juntas) return;
    for (i = 1; i < m * 2; i++) { var par = i % 2, x = x0 + W * i / (m * 2), zj = z + s * (par ? -0.004 : 0.002); folha(o, [x - 0.008, y0, zj, x + 0.008, y0, zj, x + 0.008, y1, zj, x - 0.008, y1, zj], MASSA, 0, 0, s); }
  }
  /** Cabeça de prego (um triângulo escuro) numa face ±Z. */
  function prego(o, x, y, z, lado) { folha(o, [x - 0.013, y - 0.009, z, x + 0.013, y - 0.009, z, x, y + 0.015, z], 0x2a2622, 0, 0, lado); }

  // As faces cheias em volta do vão. [x0, x1, y0, y1]
  var REGIOES = [[[0, 2, 0, 3]], [[0, JX0, 0, 3], [JX1, 2, 0, 3], [JX0, JX1, 0, JY0], [JX0, JX1, JY1, 3]], [[0, X0, 0, 3], [X1, 2, 0, 3], [X0, X1, HP, 3]]];
  function bordas(o, h, e, cor, tudo) { cl(o, 0, 0, -e, 2, h, e, cor, tudo ? 1 + 2 + 4 : 4); }
  /** Forro e guarnição de um vão: a espessura da parede e a moldura dos dois lados. */
  function guarnicao(o, tipo, e, cor, nivel, larg) {
    var x0 = tipo === JANELA ? JX0 : X0, x1 = tipo === JANELA ? JX1 : X1, y0 = tipo === JANELA ? JY0 : 0, y1 = tipo === JANELA ? JY1 : HP, l = larg || 0.09, s, f = e + 0.022;
    cl(o, x0 - 0.001, y0, -e, x0 + 0.02, y1, e, cor, 1); cl(o, x1 - 0.02, y0, -e, x1, y1, e, cor, 2); cl(o, x0, y1 - 0.02, -e, x1, y1, e, cor, 8); if (tipo === JANELA) cl(o, x0, y0 - 0.03, -e - 0.05, x1, y0 + 0.02, e + 0.05, cor, nivel ? 4 : 4 + 16 + 32);
    if (nivel > 1) return;
    for (s = -1; s <= 1; s += 2) {
      folha(o, [x0 - l, y0, s * f, x0 + 0.02, y0, s * f, x0 + 0.02, y1 + l, s * f, x0 - l, y1 + l * 0.8, s * f], cor, 0, 0, s); folha(o, [x1 - 0.02, y0, s * f, x1 + l, y0, s * f, x1 + l, y1 + l * 0.9, s * f, x1 - 0.02, y1 + l, s * f], cor, 0, 0, s);
      folha(o, [x0 + 0.02, y1 - 0.02, s * f, x1 - 0.02, y1 - 0.02, s * f, x1 - 0.02, y1 + l, s * f, x0 + 0.02, y1 + l, s * f], cor, 0, 0, s);
    }
  }
  /** Travessa deitada na face −Z, com a quina de cima clara. */
  function travessa(o, x0, x1, y, z, cor, nivel) { cl(o, x0, y - 0.06, z - 0.035, x1, y + 0.06, z, cor, nivel ? 32 : 32 + 4); }

  function parede(o, mat, tipo, v, nivel) {
    var R = REGIOES[tipo], i, r, e = mat === 'tijolo' ? 0.1 : mat === 'metal' ? 0.05 : 0.045, sem = v * 5 + tipo * 3 + 1;
    if (nivel === 2) { // duas faces e o topo; o vão da porta é vazado, a janela é um quadro escuro
      var C = mat === 'tijolo' ? 0x82604f : mat === 'metal' ? 0x7d8484 : 0x7c6f5a, D = mat === 'tijolo' ? REBOCO : mat === 'metal' ? 0x757b7a : 0x6c5f4c, L = tipo === JANELA ? REGIOES[0] : R;
      for (i = 0; i < L.length; i++) { r = L[i]; folha(o, [r[0], r[2], e, r[1], r[2], e, r[1], r[3], e, r[0], r[3], e], C, 0, 0, 1); folha(o, [r[0], r[2], -e, r[1], r[2], -e, r[1], r[3], -e, r[0], r[3], -e], D, 0, 0, -1); }
      if (tipo === JANELA) for (i = -1; i <= 1; i += 2) folha(o, [JX0, JY0, i * (e + 0.01), JX1, JY0, i * (e + 0.01), JX1, JY1, i * (e + 0.01), JX0, JY1, i * (e + 0.01)], 0x39474c, 0, 0, i);
      bordas(o, 3, e, C); return;
    }
    for (i = 0; i < R.length; i++) {
      r = R[i]; var W = r[1] - r[0], cheio = tipo === CHEIA, n;
      if (mat === 'madeira') {
        n = nivel ? (cheio ? 4 : W > 0.8 ? 2 : 1) : cheio ? 7 : W > 0.8 ? 3 : 2;
        if (cheio && !nivel) { folha(o, [0, 0, e - 0.03, 2, 0, e - 0.03, 2, 3, e - 0.03, 0, 3, e - 0.03], FUNDO, 0, 0, 1); folha(o, [0, 0, 0.03 - e, 2, 0, 0.03 - e, 2, 3, 0.03 - e, 0, 3, 0.03 - e], FUNDO, 0, 0, -1); }
        var op = { sem: sem + i, folga: nivel ? 0 : 0.016, dente: nivel ? 0 : r[3] > 2.9 ? 0.05 : 0 };
        emPe(o, r[0], r[1], r[2], r[3], e, 1, n, op); emPe(o, r[0], r[1], r[2], r[3], -e, -1, cheio && !nivel ? 6 : n, { sem: sem + i + 4, folga: op.folga, dente: op.dente, T: DENTRO });
      } else if (mat === 'metal') {
        n = Math.max(2, Math.round(W / (nivel ? 0.5 : 0.2)));
        ondulada(o, r[0], r[1], r[2], r[3], e, 1, n, 0.035, CHAPA, v + i); ondulada(o, r[0], r[1], r[2], r[3], -e, -1, nivel ? Math.max(1, Math.round(W / 0.5)) : Math.max(2, Math.round(W / 0.33)), 0.03, CHAPA, v + i + 2);
      } else {
        n = nivel ? (cheio ? 5 : Math.max(1, Math.round((r[3] - r[2]) / 0.75))) : Math.max(2, Math.round((r[3] - r[2]) / 0.25));
        if (nivel) for (n *= 1, W = 0; W < n; W++) folha(o, [r[0], r[2] + (r[3] - r[2]) * W / n, e, r[1], r[2] + (r[3] - r[2]) * W / n, e, r[1], r[2] + (r[3] - r[2]) * (W + 1) / n, e, r[0], r[2] + (r[3] - r[2]) * (W + 1) / n, e], tom(W, sem, TIJ), 0, 0, 1);
        else fiadas(o, r[0], r[1], r[2], r[3], e, 1, n, true, sem);
        folha(o, [r[0], r[2], -e, r[1], r[2], -e, r[1], r[3], -e, r[0], r[3], -e], REBOCO, 0, 0, -1);
      }
    }
    bordas(o, 3, e - 0.006, mat === 'tijolo' ? MASSA : mat === 'metal' ? 0x5d6466 : VIGA, true);
    if (mat === 'madeira') {
      if (tipo === CHEIA) { travessa(o, 0, 2, 0.55, -e, VIGA, nivel); if (!nivel) { travessa(o, 0, 2, 2.35, -e, VIGA, 0); if (v % 3 === 1) barra(o, 0.1, 0.65, -e - 0.018, 1.9, 2.25, -e - 0.018, 0.034, 0.11, VIGA); if (v % 3 === 2) remendo(o, 0.35, 1.15, 1.5, 1.42, e + 0.014); } }
      if (!nivel) for (i = 0; i < 6; i++) prego(o, 0.16 + i * 0.335, i % 2 ? 2.35 : 0.55, e + 0.003, 1);
    } else if (mat === 'metal' && !nivel) {
      if (tipo === CHEIA) { cl(o, 0, 1.42, -e - 0.05, 2, 1.54, -e, VIGA, 32 + 4); if (v % 3 !== 1) { folha(o, [0.3 + v * 0.2, 0.5, e + 0.012, 1.25, 0.46, e + 0.012, 1.28, 1.15, e + 0.012, 0.33 + v * 0.2, 1.2, e + 0.012], 0x6e4c3c, 0, 0, 1); } }
      for (i = 0; i < 6; i++) prego(o, 0.2 + i * 0.32, i % 2 ? 2.7 : 0.28, e + 0.014, 1);
    } else if (mat === 'tijolo' && !nivel && tipo === CHEIA) { // reboco caído por dentro
      var q = 0.12 + v * 0.42, w = 0.8; folha(o, [q - 0.06, 0.02, -e - 0.003, q + w + 0.05, 0.02, -e - 0.003, q + w * 0.86, 0.5, -e - 0.003, q + w * 0.45, 0.74, -e - 0.003, q + 0.07, 0.58, -e - 0.003], MASSA, 0, 0, -1);
      for (i = 0; i < 4; i++) { var qa = q + i * 0.03 + 0.05 * acaso(i + v), qb = q + w - i * i * 0.05 - 0.09 * acaso(i * 3 + v); folha(o, [qa, 0.05 + i * 0.145, -e - 0.006, qb, 0.05 + i * 0.145, -e - 0.006, qb - 0.05, 0.175 + i * 0.145, -e - 0.006, qa + 0.03, 0.175 + i * 0.145, -e - 0.006], tom(i, v + 2, TIJ), 0, 0, -1); }
    }
    if (tipo === CHEIA) return;
    var cg = mat === 'metal' ? 0x5a6163 : 0x4e4234;
    guarnicao(o, tipo, e, cg, nivel);
    if (tipo !== JANELA) return;
    if (mat === 'metal') { // grade
      n = nivel ? 3 : 5; for (i = 0; i < n; i++) { r = JX0 + (JX1 - JX0) * (i + 1) / (n + 1); cl(o, r - 0.013, JY0, -0.013, r + 0.013, JY1, 0.013, 0x4a4f50, 48); }
      if (!nivel) cl(o, JX0, 1.53, -0.018, JX1, 1.565, 0.018, 0x4a4f50, 52);
      return;
    }
    cl(o, 0.98, JY0, -0.02, 1.02, JY1, 0.02, cg, 48); cl(o, JX0, 1.54, -0.018, JX1, 1.58, 0.018, cg, 48);
    // o vidro: não tampa a vista, só os reflexos dele nos cantos
    if (!nivel) { dupla(o, [0.52, 1.6, 0, 0.72, 1.6, 0, 0.96, 2.06, 0, 0.8, 2.08, 0], 0x9db0b3, 0, 0, 1); dupla(o, [1.04, 1.04, 0, 1.2, 1.04, 0, 1.46, 1.5, 0, 1.36, 1.52, 0], 0x8fa3a8, 0, 0, 1); }
  }
  var DENTRO = [0x7d6f5a, 0x716350, 0x867862, 0x787166, 0x6a5d4c];
  /** Tábua de remendo pregada torta por cima da parede. */
  function remendo(o, xa, ya, xb, yb, z) { barra(o, xa, ya, z, xb, yb, z, 0.026, 0.17, 0xa08a68); prego(o, xa + 0.07, ya + 0.02, z + 0.015, 1); prego(o, xb - 0.07, yb, z + 0.015, 1); }

  // ── portas e portão ──────────────────────────────────────────────────────────────────────
  function folhaPorta(o, metal, nivel) { // dobradiça na origem; 0,9 × 2,1
    var l = G.portaLargura - 0.03, h = HP - 0.03, e = 0.026, s, i;
    cl(o, 0.015, 0.02, -e, l, h, e, metal ? 0x5a6163 : VIGA, nivel > 1 ? 1 + 2 + 48 : 1 + 2 + 4);
    if (nivel > 1) { tingir(o, 0, metal ? 1.25 : 1.4); return; }
    for (s = -1; s <= 1; s += 2) {
      if (metal) { ondulada(o, 0.015, l, 0.02, h, s * e, s, nivel ? 2 : 5, 0.016, s > 0 ? [0x6e7f86, 0x74858a] : CHAPA, 1); if (!nivel) { cl(o, 0.015, 0.14, s > 0 ? e : -e - 0.02, l, 0.3, s > 0 ? e + 0.02 : -e, 0x4f5557, s > 0 ? 16 + 4 : 32 + 4); cl(o, 0.015, 1.72, s > 0 ? e : -e - 0.02, l, 1.86, s > 0 ? e + 0.02 : -e, 0x4f5557, s > 0 ? 16 + 4 : 32 + 4); } } else {
        emPe(o, 0.015, l, 0.02, h, s * e, s, nivel ? 2 : 4, { sem: 9, folga: nivel ? 0 : 0.01, T: s > 0 ? MAD : DENTRO });
        if (nivel) continue;
        for (i = 0; i < 2; i++) cl(o, 0.05, 0.28 + i * 1.32, s > 0 ? e : -e - 0.03, l - 0.05, 0.42 + i * 1.32, s > 0 ? e + 0.03 : -e, 0x655745, (s > 0 ? 16 : 32) + 4 + 8);
        if (s < 0) barra(o, 0.1, 0.44, -e - 0.016, l - 0.1, 1.58, -e - 0.016, 0.03, 0.12, 0x736553);
      }
      if (nivel) continue;
      cil(o, l - 0.09, 1.02, s > 0 ? e : -e - 0.07, s > 0 ? 0.014 : 0.03, s > 0 ? 0.03 : 0.014, 0.07, 5, 0x8a8478, 'z', s > 0 ? 2 : 1);
      cl(o, 0, 0.3 + (metal ? -0.1 : 0.02), s > 0 ? e : -e - 0.036, 0.34, 0.35, s > 0 ? e + 0.036 : -e, 0x3c3530, s > 0 ? 16 : 32); cl(o, 0, 1.64, s > 0 ? e : -e - 0.036, 0.34, 1.7, s > 0 ? e + 0.036 : -e, 0x3c3530, s > 0 ? 16 : 32);
    }
    if (metal && !nivel) folha(o, [0.24, 1.36, e + 0.006, 0.64, 1.36, e + 0.006, 0.64, 1.52, e + 0.006, 0.24, 1.52, e + 0.006], 0x22282a, 0, 0, 1);   // a fresta de espiar
  }
  var PL = 3.7, PH = 2.53;      // folha do portão
  function folhaPortao(o, nivel) { // pendurada na origem (verga), centrada: x de 0 a 3,7, y de −2,53 a 0
    var s, e = 0.03, i, n = nivel ? 5 : 13;
    if (nivel > 1) { cl(o, 0, -PH, -e, PL, 0, e, 0x78807f, 48 + 8); return; }
    for (s = -1; s <= 1; s += 2) {
      ondulada(o, 0, PL, -PH, 0, s * e, s, s > 0 ? n : Math.ceil(n * 0.6), 0.03, CHAPA, s > 0 ? 0 : 3);
      var A = s > 0 ? e : -e - 0.03, B = s > 0 ? e + 0.03 : -e, q = s > 0 ? 16 : 32;
      if (s > 0 || !nivel) { cl(o, 0, -0.12, A, PL, 0, B, 0x545b5c, q + 8); cl(o, 0, -PH, A, PL, -PH + 0.14, B, 0x545b5c, q + 4); cl(o, 0, -1.36, A, PL, -1.24, B, 0x545b5c, q + 4); }
    }
    cl(o, -0.02, -PH, -e - 0.02, 0.09, 0, e + 0.02, 0x4a5051, 51); cl(o, PL - 0.09, -PH, -e - 0.02, PL + 0.02, 0, e + 0.02, 0x4a5051, 51);
    if (nivel) return;
    barra(o, 0.12, -PH + 0.16, -e - 0.02, PL / 2, -1.36, -e - 0.02, 0.03, 0.07, 0x4a5051); barra(o, PL - 0.12, -PH + 0.16, -e - 0.02, PL / 2, -1.36, -e - 0.02, 0.03, 0.07, 0x4a5051);
    for (i = 0; i < 6; i++) folha(o, [0.2 + i * 0.6, -PH + 0.02, e + 0.034, 0.42 + i * 0.6, -PH + 0.02, e + 0.034, 0.6 + i * 0.6, -PH + 0.12, e + 0.034, 0.38 + i * 0.6, -PH + 0.12, e + 0.034], 0xb29a3f, 0, 0, 1);   // faixa amarela gasta
    barra(o, PL / 2 - 0.12, -1.6, e + 0.07, PL / 2 + 0.12, -1.6, e + 0.07, 0.025, 0.03, 0x2f3335);
  }
  function quadroPortao(o, nivel) {
    var s, cor = 0x5c6365, q = nivel > 1 ? 16 + 32 : 63 - 8;
    cl(o, 0, 0, -0.08, 0.15, 3, 0.08, cor, nivel > 1 ? 48 + 1 : q - 4); cl(o, 3.85, 0, -0.08, 4, 3, 0.08, cor, nivel > 1 ? 48 + 2 : q - 4); cl(o, 0.15, 2.56, -0.07, 3.85, 3, 0.07, nivel > 1 ? 0x757b7a : cor, 48 + 4 + 8);
    if (nivel) return;
    ondulada(o, 0.15, 3.85, 2.66, 2.98, 0.095, 1, 10, 0.03, CHAPA, 2);
    for (s = 0; s < 2; s++) { cil(o, s ? 3.6 : 0.4, 2.68, -0.13, 0.12, 0.12, 0.05, 7, 0x6a4a35, 'z', 1, 0.2, 0x6f5647); cil(o, s ? 3.6 : 0.4, 2.68, -0.15, 0.035, 0.035, 0.03, 4, 0x2f3335, 'z', 1); cl(o, s ? 3.72 : 0.2, 2.5, -1.6, s ? 3.78 : 0.26, 2.56, -0.08, 0x4a5051, 63 - 16); }   // engrenagens e trilhos
    barra(o, 0.4, 2.68, -0.16, 3.6, 2.68, -0.16, 0.03, 0.03, 0x3c4043);
  }

  // ── o resto das peças ────────────────────────────────────────────────────────────────────
  var PECAS = {
    'parede-de-madeira': function (o, v, n) { parede(o, 'madeira', CHEIA, v, n); }, 'parede-de-metal': function (o, v, n) { parede(o, 'metal', CHEIA, v, n); }, 'parede-de-tijolo': function (o, v, n) { parede(o, 'tijolo', CHEIA, v, n); },
    'janela-de-madeira': function (o, v, n) { parede(o, 'madeira', JANELA, v, n); }, 'janela-de-metal': function (o, v, n) { parede(o, 'metal', JANELA, v, n); },
    'vao-de-madeira': function (o, v, n) { parede(o, 'madeira', VAO, v, n); }, 'vao-de-metal': function (o, v, n) { parede(o, 'metal', VAO, v, n); },
    'porta-de-madeira': function (o, v, n) { K.transformar(o, X0, 0, 0); folhaPorta(o, false, n); K.semTransformar(o); }, 'porta-de-metal': function (o, v, n) { K.transformar(o, X0, 0, 0); folhaPorta(o, true, n); K.semTransformar(o); },
    'portao-de-garagem': function (o, v, n) { quadroPortao(o, n); if (v) return; K.transformar(o, FOLHAS['portao-de-garagem'].x, FOLHAS['portao-de-garagem'].y, 0); folhaPortao(o, n); K.semTransformar(o); },
    'meia-parede-de-madeira': function (o, v, n) {
      var e = 0.045, i;
      if (n > 1) { cl(o, 0, 0, -e, 2, 1.5, e, 0x786b57, 48 + 4); return; }
      for (i = -1; i <= 1; i += 2) { if (!n) folha(o, [0, 0, i * 0.015, 2, 0, i * 0.015, 2, 1.42, i * 0.015, 0, 1.42, i * 0.015], FUNDO, 0, 0, i); emPe(o, 0, 2, 0, 1.44, i * e, i, n ? 3 : 6, { sem: v * 3 + 2 + (i < 0 ? 5 : 0), folga: n ? 0 : 0.018, dente: 0, T: i > 0 ? MAD : DENTRO }); }
      cl(o, 0, 1.42, -0.1, 2, 1.5, 0.1, 0x8f806a, n ? 48 + 4 : 63); if (n) return;
      travessa(o, 0, 2, 0.5, -e, VIGA, 0); for (i = 0; i < 5; i++) prego(o, 0.2 + i * 0.4, 0.5, e + 0.003, 1);
    },
    'fundacao-de-madeira': function (o, v, n) {
      var i, y = 0.5;
      if (n > 1) { cl(o, 0, -0.5, 0, 2, y, 2, 0x786b57, 63 - 8); return; }
      if (!n) folha(o, [0, y - 0.03, 0, 2, y - 0.03, 0, 2, y - 0.03, 2, 0, y - 0.03, 2], FUNDO, 0, 1, 0);
      noChao(o, 0, 2, 0, 2, y, n ? 3 : 6, { sem: v * 7 + 3, folga: n ? 0 : 0.018, dente: 0 });
      cl(o, 0.01, y - 0.2, 0.01, 1.99, n ? y : y - 0.02, 1.99, 0x655643, 1 + 2 + 16 + 32);
      if (n) { cl(o, 0.06, -0.6, 0.06, 1.94, y - 0.2, 1.94, 0x3a2f24, 1 + 2 + 16 + 32); return; }
      for (i = 0; i < 4; i++) { var x = i & 1 ? 1.76 : 0.06, z = i & 2 ? 1.76 : 0.06; cl(o, x, -0.9, z, x + 0.18, y - 0.2, z + 0.18, 0x55483a, 1 + 2 + 16 + 32); }
      barra(o, 0.15, -0.2, 0.05, 1.85, 0.24, 0.05, 0.03, 0.09, 0x655745); barra(o, 1.85, -0.2, 1.95, 0.15, 0.24, 1.95, 0.03, 0.09, 0x655745);
    },
    'fundacao-de-concreto': function (o, v, n) {
      var i, y = 0.5, C = 0x8d8a80;
      if (n > 1) { cl(o, 0, -0.6, 0, 2, y, 2, C, 63 - 8); return; }
      cl(o, 0, y - 0.13, 0, 2, y, 2, 0x99958a, 1 + 2 + 16 + 32);
      if (n) { folha(o, [0, y, 0, 2, y, 0, 2, y, 2, 0, y, 2], C, 0, 1, 0); cl(o, 0.02, -0.7, 0.02, 1.98, y - 0.13, 1.98, 0x7a6054, 1 + 2 + 16 + 32); return; }
      var m = 0.9 + v * 0.25; // laje em quatro panos, com as juntas
      [[0, 0, m, 1.05], [m, 0, 2, 0.95], [0, 1.05, m, 2], [m, 0.95, 2, 2]].forEach(function (q, k) { folha(o, [q[0], y, q[1], q[2] - 0.012, y, q[1], q[2] - 0.012, y, q[3] - 0.012, q[0], y, q[3] - 0.012], [C, 0x868377, 0x949086, 0x89857b][k], 0, 1, 0); });
      folha(o, [0, y - 0.012, 0, 2, y - 0.012, 0, 2, y - 0.012, 2, 0, y - 0.012, 2], 0x4f4d46, 0, 1, 0);
      for (i = 0; i < 3; i++) cl(o, 0.02 + i * 0.004, y - 0.13 - (i + 1) * 0.2, 0.02, 1.98 - i * 0.004, y - 0.145 - i * 0.2, 1.98, TIJ[i], 1 + 2 + 16 + 32);
      cl(o, 0.03, -0.75, 0.03, 1.97, y - 0.13, 1.97, 0x6f6a60, 1 + 2 + 16 + 32);
    },
    'piso-de-madeira': function (o, v, n) {
      if (n > 1) { cl(o, 0, -0.12, 0, 2, 0, 2, 0x786b57, 4 + 8); return; }
      if (!n) folha(o, [0, -0.02, 0, 2, -0.02, 0, 2, -0.02, 2, 0, -0.02, 2], FUNDO, 0, 1, 0);
      noChao(o, 0, 2, 0, 2, 0, n ? 2 : 6, { sem: v * 7 + 5, folga: n ? 0 : 0.016, dente: 0 }); cl(o, 0, -0.12, 0, 2, 0, 2, 0x655643, 1 + 2 + 16 + 32 + 8); if (n) return;
      cl(o, 0, -0.22, 0.42, 2, -0.12, 0.54, VIGA, 8 + 16 + 32); cl(o, 0, -0.22, 1.46, 2, -0.12, 1.58, VIGA, 8 + 16 + 32);
    },
    'piso-de-metal': function (o, v, n) {
      if (n > 1) { cl(o, 0, -0.1, 0, 2, 0, 2, 0x757c7b, 4 + 8); return; }
      var P = n ? [[0, 0, 2, 2]] : [[0, 0, 1, 1.25], [1, 0, 2, 0.75], [0, 1.25, 1, 2], [1, 0.75, 2, 2]], i;
      for (i = 0; i < P.length; i++) { var q = P[i]; folha(o, [q[0] + 0.01, 0, q[1] + 0.01, q[2] - 0.01, 0, q[1] + 0.01, q[2] - 0.01, 0, q[3] - 0.01, q[0] + 0.01, 0, q[3] - 0.01], CHAPA[(i + v) % 5], 0, 1, 0); }
      if (n) { cl(o, 0, -0.1, 0, 2, 0, 2, 0x5d6466, 1 + 2 + 16 + 32 + 8); return; }
      folha(o, [0, -0.012, 0, 2, -0.012, 0, 2, -0.012, 2, 0, -0.012, 2], 0x2c2f30, 0, 1, 0); cl(o, 0, -0.1, 0, 2, 0, 2, 0x5d6466, 1 + 2 + 16 + 32 + 8);
      cl(o, 0, -0.18, 0.95, 2, -0.1, 1.05, 0x4a5051, 8 + 16 + 32);
      for (i = 0; i < 8; i++) { var x = i & 1 ? 0.92 : 0.08, z = [0.1, 0.1, 1.15, 0.65, 1.35, 0.85, 1.9, 1.9][i]; if (i > 3) x += 1; if (x > 2) x = 1.92; folha(o, [x - 0.02, 0.004, z - 0.02, x + 0.02, 0.004, z - 0.02, x, 0.004, z + 0.024], 0x3b3f40, 0, 1, 0); }
    },
    'rampa-de-madeira': function (o, v, n) {
      var i, m = n ? 1 : 7;
      if (n > 1) { perfil(o, [0, -0.3, 2, -0.3, 2, 0.5, 0, 0.02], 0, 2, 'x', 0x786b57, 0x55483a, [false]); return; }
      if (n) m = 3; else folha(o, [0.05, 0, 0, 1.95, 0, 0, 1.95, 0.48, 2, 0.05, 0.48, 2], FUNDO, 0, 1, -0.25);
      for (i = 0; i < m; i++) { // tábuas atravessadas, uma por cima da outra
        var a = i / m * 2 + (n ? 0 : 0.012), b = (i + 1) / m * 2, w = n ? 0 : 0.03 * acaso(i + v), t = n ? 0 : 0.018; folha(o, [w, a * 0.24 + 0.02 + t, a, 2 - w, a * 0.24 + 0.02 + t, a, 2 - w * 0.5, b * 0.24 + 0.02, b, w * 0.5, b * 0.24 + 0.02, b], tom(i, v + 3), 0, 1, -0.25);
        if (!n) folha(o, [w, a * 0.24 + 0.005, a, 2 - w, a * 0.24 + 0.005, a, 2 - w, a * 0.24 + 0.02 + t, a, w, a * 0.24 + 0.02 + t, a], 0x4a3a2a, 0, 0, -1);
      }
      perfil(o, [0, -0.35, 2, -0.35, 2, 0.48, 0, 0.0], 0.05, 1.95, 'x', 0x4a3a2a, 0x655745, [false, null, false, false]);
      if (!n) { cl(o, 0.02, -0.5, 1.8, 0.16, 0.45, 1.96, 0x55483a, 2 + 16 + 32); cl(o, 1.84, -0.5, 1.8, 1.98, 0.45, 1.96, 0x55483a, 1 + 16 + 32); }
    },
    'telhado-de-madeira': function (o, v, n) { telhado(o, v, n, false); }, 'telhado-de-metal': function (o, v, n) { telhado(o, v, n, true); },
    'escada-de-madeira': function (o, v, n) {
      var i, m = n ? 6 : 12, s;
      if (n > 1) { perfil(o, [0, -0.25, 4, 2.7, 4, 3, 0, 0.1], 0.25, 1.75, 'x', 0x786b57, 0x55483a, [null, false, null, false]); return; }
      for (i = 0; i < m; i++) { // degraus soltos, de tábua grossa
        var y = 3 * (i + 1) / m, z = 4 * i / m, p = 4 / m + (n ? 0 : 0.05), t = n ? 0.1 : 0.055; cl(o, 0.2 + 0.02 * acaso(i), y - t, z, 1.8 - 0.02 * acaso(i + 5), y, z + p, tom(i, v + 1), n ? 4 + 32 : 4 + 32 + 8);
      }
      for (s = 0; s < 2; s++) { var x = s ? 1.74 : 0.16; perfil(o, [0, -0.12, 0.35, -0.12, 4, 2.62, 4, 2.96, 0, 0.18], x, x + 0.1, 'x', 0x655745, 0x736553, n ? [false, null, false, null, false] : [null, null, false, null, false]); }
      if (n) return;
      for (i = 0; i < 3; i++) cl(o, 0.13, i * 1.5 + 0.02, i * 1.93 + 0.02, 0.2, i * 1.45 + 1.0 + (i > 1 ? 0.05 : 0), i * 1.93 + 0.1, VIGA, 1 + 2 + 16 + 32);   // corrimão só de um lado
      barra(o, 0.165, 0.98, 0.02, 0.165, 3.95, 3.96, 0.05, 0.08, 0x8f806a);
    },
    'escada-de-mao': function (o, v, n) {
      var i, s, m = n ? (n > 1 ? 2 : 5) : 10;
      for (s = 0; s < 2; s++) { var x = s ? 1.27 : 0.67; cl(o, x, 0, 0.12, x + 0.06, 3.15, 0.2, s ? 0x736553 : 0x84745e, n > 1 ? 16 : 1 + 2 + 16 + 32); }
      for (i = 0; i < m; i++) { var y = 0.25 + i * 2.8 / m, d = n ? 0 : 0.025 * (acaso(i * 3 + 1) - 0.5); if (n) cl(o, 0.7, y, 0.14, 1.3, y + (n > 1 ? 0.1 : 0.05), 0.2, 0x897c67, 16 + 32); else cl(o, 0.66, y - 0.025 + d, 0.18, 1.34, y + 0.025 + d, 0.225, tom(i, 4), 52); }
      if (!n) { cl(o, 0.68, 0.12, 0.02, 0.72, 0.2, 0.14, 0x3c3530, 63 - 16); cl(o, 1.28, 2.7, 0.02, 1.32, 2.78, 0.14, 0x3c3530, 63 - 16); }
    },
    'cerca-de-madeira': function (o, v, n) {
      var i, s, L = cortes(0, 2, n ? 4 : 7, v * 3 + 1), m = L.length - 1;
      if (n > 1) { cl(o, 0, 0.05, -0.02, 2, 1.45, 0.02, 0x746853, 48); return; }
      for (i = 0; i < m; i++) { // estacas de ponta cortada, cada uma na sua altura
        var a = L[i] + 0.025, b = L[i + 1] - 0.025, h = 1.36 + 0.14 * acaso(i * 7 + v), p = (b - a) * (acaso(i + 3 + v) > 0.5 ? 0.28 : 0.72), t = 0.03 * (acaso(i * 5 + v) - 0.5), c = tom(i, v + 6);
        for (s = -1; s <= 1; s += 2) folha(o, n ? [a, 0.02, s * 0.018, b, 0.02, s * 0.018, b, h, s * 0.018, a, h, s * 0.018] : [a, 0.02, s * 0.018, b, 0.02, s * 0.018, b + t, h - 0.1, s * 0.018, a + p + t, h, s * 0.018, a + t, h - 0.08, s * 0.018], c, 0, 0, s);
      }
      cl(o, 0, 0.36, -0.06, 2, 0.47, -0.02, VIGA, n ? 32 + 16 : 32 + 4 + 16); cl(o, 0, 1.02, -0.06, 2, 1.13, -0.02, VIGA, n ? 32 + 16 : 32 + 4 + 16);
      if (n) return;
      galho(o, [[1, -0.5, -0.1, 0.07], [1.01, 1.5, -0.1, 0.055]], 5, 0x55483a, { tampas: 2, corTampa: 0x897c67 });
    },
    'cerca-de-arame': function (o, v, n) {
      var i, C = 0x868d8c, m = n ? (n > 1 ? 1 : 3) : 8, e = n ? 0.012 : 0.008;
      function fio(xa, ya, xb, yb, z) { var dx = xb - xa, dy = yb - ya, l = Math.sqrt(dx * dx + dy * dy), nx = -dy / l * e, ny = dx / l * e; dupla(o, [xa - nx, ya - ny, z, xb - nx, yb - ny, z, xb + nx, yb + ny, z, xa + nx, ya + ny, z], C, 0, 0, 1); }
      for (i = 0; i < 2; i++) { if (n > 1) cl(o, i * 1.94, -0.4, -0.03, i * 1.94 + 0.06, 2.05, 0.03, 0x5f6668, 48); else cil(o, i * 1.94 + 0.03, -0.4, 0, 0.032, 0.032, 2.48, n ? 3 : 5, 0x5f6668, 'y', n ? 0 : 2); }
      if (n > 1) { fio(0, 1.98, 2, 1.98, 0); fio(0, 0.1, 2, 1.9, 0); return; }
      barra(o, 0, 2.0, 0, 2, 2.0, 0, 0.035, 0.035, 0x6d7476); if (!n) barra(o, 0, 0.08, 0, 2, 0.08, 0, 0.02, 0.02, 0x5f6668);
      for (i = 0; i < m; i++) { // losangos: cada fio sobe a 45° e bate no topo
        var x = -1.9 + (i + 0.5) * 3.9 / m, xa = Math.max(0.05, x), xb = Math.min(1.95, x + 1.9); if (xb - xa < 0.1) continue;
        fio(xa, 0.08 + (xa - x), xb, 0.08 + (xb - x), 0.004); fio(xa, 1.98 - (xa - x), xb, 1.98 - (xb - x), -0.004);
      }
      if (!n && v) dupla(o, [0.5, 0.75, 0.03, 1.15, 0.72, 0.03, 1.17, 1.16, 0.03, 0.52, 1.2, 0.03], 0x8a4b2c, 0, 0, 1);   // chapa amarrada num furo
    },
    'cerca-farpada': function (o, v, n) {
      var i, k, C = 0x8b8a84, m = n ? 3 : 5, e = n ? 0.013 : 0.009;
      if (n > 1) cl(o, 0.94, -0.3, -0.05, 1.06, 1.55, 0.05, 0x55483a, 48); else { galho(o, [[1, -0.5, 0, 0.08], [1.03, 0.7, 0.01, 0.07], [1.0, 1.62, -0.03, 0.06]], n ? 3 : 4, 0x55483a, { tampas: n ? 0 : 2, corTampa: 0x897c67 }); if (!n) barra(o, 1.0, 0.5, 0.05, 1.0, -0.2, 0.62, 0.06, 0.06, 0x655745); }
      for (i = 0; i < m; i++) {
        var y = 0.22 + i * (n ? 0.55 : 0.31), b = 0.05 + 0.03 * acaso(i + v), z = 0.06;
        if (n > 1) { dupla(o, [0, y - e, z, 2, y - e, z, 2, y + e, z, 0, y + e, z], C, 0, 0, 1); continue; }
        dupla(o, [0, y - e, z, 1, y - b - e, z, 1, y - b + e, z, 0, y + e, z], C, 0, 0, 1); dupla(o, [1, y - b - e, z, 2, y - e, z, 2, y + e, z, 1, y - b + e, z], C, 0, 0, 1);
        if (n) continue;
        for (k = 0; k < 5; k++) { // farpa: dois espinhos cruzados
          var x = 0.14 + k * 0.4 + (i % 2) * 0.17, h = y - b * (x < 1 ? x : 2 - x), t = 0.04, g = acaso(i * 9 + k) * 0.03; if (x > 1.97) continue;
          folha(o, [x - t, h - t + g, z + 0.014, x + 0.008, h, z + 0.014, x + t, h + t, z - 0.014, x - 0.008, h, z - 0.014], 0xa9a79e, -0.3, 0.3, 1); folha(o, [x - t, h + t, z + 0.014, x + 0.008, h, z + 0.014, x + t, h - t + g, z - 0.014, x - 0.008, h, z - 0.014], 0x6e5a4a, 0.3, 0.3, -1);
        }
      }
      if (!n) { dupla(o, [0, 0.2, 0.07, 0, 0.215, 0.07, 1, 1.4, 0.07, 1, 1.385, 0.07], C, 0, 0, 1); dupla(o, [2, 0.2, 0.07, 2, 0.215, 0.07, 1, 1.4, 0.07, 1, 1.385, 0.07], C, 0, 0, 1); }
    },
    'barricada': function (o, v, n) {
      var T = [[0.02, 0.35, 1.98, 0.62, 0.2], [0.04, 1.02, 1.96, 0.86, 0.22], [0.0, 1.62, 1.98, 1.5, 0.19], [0.15, 0.1, 1.8, 1.95, 0.17], [1.86, 0.12, 0.3, 1.98, 0.17]], i, m = n > 1 ? 3 : 5;
      for (i = 0; i < m; i++) {
        var t = T[n > 1 ? [0, 2, 3][i] : i], z = 0.085 + (i > 2 ? 0.035 : 0);
        if (n > 1) { var h = t[4] / 2; dupla(o, [t[0], t[1] - h, z, t[2], t[3] - h, z, t[2], t[3] + h, z, t[0], t[1] + h, z], 0x7c6f5a, 0, 0, 1); continue; }
        if (n) { h = t[4] / 2; dupla(o, [t[0], t[1] - h, z, t[2], t[3] - h, z, t[2], t[3] + h, z, t[0], t[1] + h, z], tom(i, v + 2), 0, 0, 1); continue; }
        barra(o, t[0], t[1], z, t[2], t[3], z, 0.034, t[4], tom(i, v + 2)); prego(o, t[0] + 0.12, t[1] + 0.02, z + 0.02, 1); prego(o, t[2] + (t[2] > t[0] ? -0.12 : 0.12), t[3], z + 0.02, 1);
      }
      for (i = 0; i < 2; i++) cl(o, i ? 1.86 : 0.02, 0, -0.06, i ? 1.98 : 0.14, 2.05, 0.066, VIGA, n > 1 ? 48 : 1 + 2 + 16 + 32 + (n ? 0 : 4));
      if (!n) { barra(o, 0.08, 1.3, -0.06, 0.08, 0, -0.75, 0.08, 0.08, 0x655745); barra(o, 1.92, 1.3, -0.06, 1.92, 0, -0.75, 0.08, 0.08, 0x655745); }
    },
  };
  function telhado(o, v, n, metal) {
    var i, k, b = -0.34, nx = SOBE / 2, l = Math.sqrt(1 + nx * nx), s, C = metal ? CHAPA : TELHA;
    function pt(x, z, a) { return [x, z * nx + a, z]; }
    function q(xa, xb, za, zb, aa, ab, cor, baixo) { folha(o, pt(xa, za, aa).concat(pt(xb, za, aa), pt(xb, zb, ab), pt(xa, zb, ab)), cor, 0, baixo ? -1 : 1, baixo ? nx : -nx); }
    q(0, 2, b, 2, 0, 0, metal ? 0x5d6466 : 0x5a4836, true);
    if (n > 1) { q(0, 2, b, 2, 0.08, 0.08, metal ? 0x7a7f7c : 0x7b5440); return; }
    if (metal) { var m = n ? 4 : 10; for (i = 0; i < m; i++) { var za = i % 2 ? 0.05 : 0.09, zb = i % 2 ? 0.09 : 0.05, xa = 2 * i / m, xc = 2 * (i + 1) / m; folha(o, [xa, b * nx + za, b, xc, b * nx + zb, b, xc, 2 * nx + zb, 2, xa, 2 * nx + za, 2], C[Math.floor(xa / 0.7 + v) % 5], 0, 1, -nx); } } else {
      var F = n ? 2 : 4, D = n ? 2 : 3, dz = (2 - b) / F;
      for (i = 0; i < F; i++) { var X = cortes(0, 2, D, i * 3 + v); for (k = 0; k < D; k++) { var a = X[k], c = X[k + 1], t = n ? 0 : 0.012 * acaso(i * 4 + k); q(a, c, b + i * dz, b + (i + 1) * dz, 0.095 + t, n ? 0.095 : 0.055, C[Math.floor(acaso(i * 7 + k * 3 + v) * C.length)]); } if (!n && i) folha(o, pt(0, b + i * dz, 0.05).concat(pt(2, b + i * dz, 0.05), pt(2, b + i * dz, 0.1), pt(0, b + i * dz, 0.1)), 0x33241b, 0, 0, -1); }
    }
    folha(o, pt(0, b, -0.05).concat(pt(2, b, -0.05), pt(2, b, 0.09), pt(0, b, 0.09)), metal ? 0x4a5051 : VIGA, 0, 0, -1);    // testeira
    for (s = 0; s < 2; s++) dupla(o, [s ? 1.985 : 0.015, 0, 0, s ? 1.985 : 0.015, 0, 2, s ? 1.985 : 0.015, 2 * nx, 2], metal ? 0x6f7677 : 0x6f5b43, 1, 0, 0);   // oitões
    dupla(o, [0, 0, 1.985, 2, 0, 1.985, 2, 2 * nx, 1.985, 0, 2 * nx, 1.985], metal ? 0x6f7677 : 0x6f5b43, 0, 0, 1);
    if (n) return;
    cl(o, 0, 2 * nx + 0.03, 1.9, 2, 2 * nx + 0.12, 2, metal ? 0x5d6466 : 0x6a4434, 4 + 32); cl(o, 0.96, -0.1, 0, 1.04, 0, 2, VIGA, 1 + 2 + 8);
  }
  var TELHA = [0x72574a, 0x654d42, 0x7a5e50, 0x6f5d52, 0x625248];

  // ── estruturas ───────────────────────────────────────────────────────────────────────────
  // Centradas em (0, 0) aqui; `estrutura` leva para o meio da célula. n = nível.
  var AZUL = 0x4f7482, LONA = 0x6f7f86, VERM = 0x744a40;
  function pes(o, x, z, h, l, cor, faces) { for (var i = 0; i < 4; i++) { var a = i & 1 ? x - l : -x, b = i & 2 ? z - l : -z; cl(o, a, 0, b, a + l, h, b + l, cor, faces || 51); } }
  function tampo(o, x, z, y, e, n, sem) { cl(o, -x, y - e, -z, x, n ? y : y - 0.004, z, 0x5f4a34, n ? 63 : 59); if (!n) { var L = cortes(-z, z, 4, sem), i; for (i = 0; i < 4; i++) cl(o, -x - 0.015 * acaso(i + sem), y - e, L[i] + 0.005, x + 0.015 * acaso(i * 3 + sem), y, L[i + 1] - 0.005, tom(i, sem), 7); } }
  function roda(o, x, y, z, r, l, n) { cil(o, x - l / 2, y, z, r, r, l, n ? 6 : 9, 0x26272a, 'x', 3, 0, 0x4a4f50); }
  var ESTR = {
    'bau': function (o, v, n) {
      var x = 0.56, z = 0.36, h = 0.44, i, s, t;
      if (n > 1) { cl(o, -x, 0.03, -z, x, h, z, 0x736553, 51); perfil(o, [-z, h, z, h, z, h + 0.12, 0.14, h + 0.23, -0.14, h + 0.23, -z, h + 0.12], -x, x, 'x', 0x84745e, 0x655745, [false]); cl(o, -0.34, 0.03, z, -0.26, h, z + 0.01, 0x3c3530, 16); cl(o, 0.26, 0.03, z, 0.34, h, z + 0.01, 0x3c3530, 16); return; }
      cl(o, -x + 0.02, 0.05, -z + 0.02, x - 0.02, h, z - 0.02, FUNDO, 51);
      for (i = 0; i < 3; i++) { t = 0.05 + i * 0.13; for (s = -1; s <= 1; s += 2) cl(o, -x, t + 0.005, s > 0 ? z - 0.03 : -z, x, t + 0.125, s > 0 ? z : -z + 0.03, tom(i, 3 + s), s > 0 ? 16 + 4 : 32 + 4); cl(o, -x, t + 0.005, -z + 0.03, x, t + 0.125, z - 0.03, tom(i, 6), 3); }
      var P = [[-z - 0.02, h], [-z - 0.02, h + 0.1], [-0.2, h + 0.21], [0, h + 0.245], [0.2, h + 0.21], [z + 0.02, h + 0.1], [z + 0.02, h]], Q = []; for (i = 0; i < P.length; i++) Q.push(P[i][0], P[i][1]);
      for (i = 0; i < 6; i++) folha(o, [-x - 0.02, P[i][1], P[i][0], x + 0.02, P[i][1], P[i][0], x + 0.02, P[i + 1][1], P[i + 1][0], -x - 0.02, P[i + 1][1], P[i + 1][0]], tom(i, 8), 0, P[i][1] - 0.3, P[i][0] * 2);
      perfil(o, Q, -x - 0.02, x + 0.02, 'x', VIGA, 0x736553, [false, false, false, false, false, false, null]);
      for (s = -1; s <= 1; s += 2) { // cintas de ferro abraçando a tampa e o corpo
        for (i = 0; i < 6; i++) { var A = P[i], B = P[i + 1], f = 1.03; folha(o, [s * 0.34 - 0.035, h + (A[1] - h) * f + 0.006, A[0] * f, s * 0.34 + 0.035, h + (A[1] - h) * f + 0.006, A[0] * f, s * 0.34 + 0.035, h + (B[1] - h) * f + 0.006, B[0] * f, s * 0.34 - 0.035, h + (B[1] - h) * f + 0.006, B[0] * f], 0x4a4540, 0, A[1] - 0.3, A[0] * 2); }
        cl(o, s * 0.34 - 0.035, 0.04, z, s * 0.34 + 0.035, h, z + 0.012, 0x4a4540, 19); if (!n) { cl(o, s * 0.34 - 0.035, 0.04, -z - 0.012, s * 0.34 + 0.035, h, -z, 0x4a4540, 35); galho(o, [[s * (x + 0.01), 0.3, -0.1, 0.013], [s * (x + 0.06), 0.24, 0, 0.013], [s * (x + 0.01), 0.3, 0.1, 0.013]], 4, 0x8a7a5a); }
      }
      cl(o, -0.07, h - 0.09, z + 0.004, 0.07, h + 0.05, z + 0.03, 0x8a7a4a, 16 + 3 + 12); if (!n) { cl(o, -0.018, h - 0.05, z + 0.03, 0.018, h - 0.005, z + 0.034, PRETO, 16); pes(o, x, z, 0.05, 0.12, VIGA, 51); prego(o, -0.45, 0.2, z + 0.004, 1); prego(o, 0.45, 0.33, z + 0.004, 1); prego(o, 0.12, 0.12, z + 0.004, 1); }
    },
    'cama': function (o, v, n) { // duas células: aqui o centro é o meio delas; a cabeceira fica em −Z
      var i, s, x = 0.62, z0 = -1.55, z1 = 0.6, M = 0xb5ab94, C1 = 0x5c6f63, C2 = 0x7d5a45, C3 = 0x8a8468;
      K.transformar(o, -0.22, 0, -0.2);
      if (n > 1) { cl(o, -x, 0.12, z0, x, 0.36, z1, VIGA, 51); cl(o, -x + 0.03, 0.36, z0 + 0.02, x - 0.03, 0.54, z1 - 0.02, C1, 55); cl(o, -x + 0.1, 0.54, z0 + 0.06, x - 0.1, 0.62, z0 + 0.45, 0xc4bda9, 21); cl(o, -x - 0.03, 0.1, z0 - 0.05, x + 0.03, 1.05, z0, 0x736553, 48 + 4); return; }
      cl(o, -x, 0.2, z0, x, 0.36, z1, 0x655745, 51 + 4); for (s = 0; s < 4; s++) cl(o, s & 1 ? x - 0.09 : -x, 0, s & 2 ? z1 - 0.09 : z0, s & 1 ? x : -x + 0.09, 0.2, s & 2 ? z1 : z0 + 0.09, VIGA, 51);
      chanfrada(o, -x + 0.03, 0.36, z0 + 0.03, x - 0.03, 0.53, z1 - 0.03, 0.04, M);
      chanfrada(o, -0.4, 0.52, z0 + 0.1, 0.36, 0.65, z0 + 0.5, 0.06, 0xc9c2ae);
      // colcha de retalhos, com a borda caída e um canto dobrado
      var X = [-x - 0.01, -0.2, 0.22, x + 0.01], Z = [z0 + 0.75, -0.4, 0.05, z1], T = [C1, C2, C3, C2, C3, C1, C3, C1, C2], y = 0.555, k;
      for (i = 0; i < 3; i++) for (k = 0; k < 3; k++) { var h0 = y + 0.018 * acaso(i + k * 3), c = T[i * 3 + k]; folha(o, [X[k], h0, Z[i], X[k + 1], y + 0.02 * acaso(i * 5 + k), Z[i], X[k + 1], y, Z[i + 1], X[k], y + 0.012, Z[i + 1]], c, 0, 1, 0); }
      for (i = 0; i < 3; i++) for (s = -1; s <= 1; s += 2) { var xx = s * (x + 0.012), yb = 0.2 + 0.08 * acaso(i + s + 2); folha(o, [xx, y + 0.01, Z[i], xx, y + 0.01, Z[i + 1], xx + s * 0.03, yb, Z[i + 1] - 0.02, xx + s * 0.03, yb + 0.05, Z[i] + 0.02], T[i * 3 + (s > 0 ? 2 : 0)], s, 0.1, 0); }
      folha(o, [-x, y, z1 + 0.012, x, y, z1 + 0.012, x, 0.24, z1 + 0.03, -x, 0.2, z1 + 0.03], C1, 0, 0.1, 1); chanfrada(o, -x, y + 0.005, Z[0] - 0.12, x, y + 0.05, Z[0] + 0.05, 0.02, 0xb9b096);
      if (n) cl(o, -x - 0.03, 0.1, z0 - 0.05, x + 0.03, 1.1, z0, 0x736553, 48 + 7); else for (i = 0; i < 5; i++) cl(o, -x - 0.02 + i * 0.257, 0.12, z0 - 0.045, -x - 0.02 + i * 0.257 + 0.245, 1.0 + 0.13 * acaso(i * 3 + 1), z0, tom(i, 5), 55);
      if (!n) { cl(o, -x - 0.05, 0.62, z0 - 0.07, x + 0.05, 0.74, z0 - 0.04, VIGA, 63 - 16); cl(o, -x - 0.05, 0.86, z0, x + 0.05, 0.95, z0 + 0.03, VIGA, 63 - 32); }
      K.semTransformar(o);
      // caixote de cabeceira, vela na caneca, livro; botas e tapete ao pé
      K.transformar(o, 0.72, 0, -1.4, 0, 0.12, 0); chanfrada(o, -0.22, 0.02, -0.2, 0.22, 0.46, 0.2, 0.012, 0x7f7059); if (!n) { for (i = 0; i < 3; i++) cl(o, -0.235, 0.05 + i * 0.14, 0.2, 0.235, 0.16 + i * 0.14, 0.215, tom(i, 2), 16 + 4 + 8); cil(o, 0.06, 0.46, -0.03, 0.045, 0.045, 0.07, 6, 0x7f8a8a, 'y', 2); cil(o, 0.06, 0.52, -0.03, 0.022, 0.018, 0.09, 5, 0xd8cfb4, 'y', 2); cl(o, -0.16, 0.46, 0, -0.02, 0.485, 0.17, VERM, 63 - 8); } K.semTransformar(o);
      folha(o, [0.42, 0.012, -0.95, 0.95, 0.012, -1.0, 0.98, 0.012, 0.3, 0.45, 0.012, 0.34], 0x7a5f4d, 0, 1, 0); if (!n) { folha(o, [0.5, 0.016, -0.85, 0.88, 0.016, -0.88, 0.9, 0.016, 0.2, 0.53, 0.016, 0.23], 0x8f7d62, 0, 1, 0); folha(o, [0.58, 0.02, -0.5, 0.82, 0.02, -0.52, 0.83, 0.02, -0.1, 0.59, 0.02, -0.08], 0x6b4a3c, 0, 1, 0); }
    },
    'fogueira': function (o, v, n) {
      var i, m = n ? (n > 1 ? 4 : 7) : 10, g, r;
      for (i = 0; i < m; i++) { g = i / m * 6.283 + 0.2; r = 0.52 + 0.03 * (i % 3); var t = 0.13 + 0.05 * acaso(i * 3 + 1); cil(o, Math.cos(g) * r, -0.02, Math.sin(g) * r, t * 1.15, t * (0.5 + 0.25 * acaso(i)), t * 1.25, n > 1 ? 3 : n ? 4 : 5, [0x86827a, 0x77736a, 0x8f8a7e][i % 3], 'y', n > 1 ? 0 : 2, g + i, [0x969188, 0x88847a, 0x9d988c][i % 3]); }
      cil(o, 0, 0.03, 0, 0.5, 0.5, 0.001, n > 1 ? 5 : 8, 0x2e2a27, 'y', 2);
      for (i = 0; i < (n > 1 ? 2 : 5); i++) { g = i * 1.257 + 0.5; galho(o, [[Math.cos(g) * 0.4, 0.05, Math.sin(g) * 0.4, 0.055], [Math.cos(g) * -0.06, 0.34, Math.sin(g) * -0.06, 0.04]], n ? 3 : 4, i % 2 ? 0x3a2c20 : 0x2a201a, { tampas: n > 1 ? 0 : 1, corTampa: 0x7f7059 }); }
      if (n > 1) return;
      // tripé com a panela
      for (i = 0; i < 3; i++) { g = i * 2.094 + 0.9; galho(o, [[Math.cos(g) * 0.72, 0, Math.sin(g) * 0.72, 0.025], [Math.cos(g) * -0.04, 1.32, Math.sin(g) * -0.04, 0.018]], 3, 0x55483a); }
      cl(o, -0.006, 0.86, -0.006, 0.006, 1.24, 0.006, 0x3c3f40, 51); cil(o, 0, 0.6, 0, 0.12, 0.17, 0.2, n ? 6 : 9, 0x3a3d3e, 'y', 1); cil(o, 0, 0.77, 0, 0.155, 0.155, 0.001, n ? 6 : 9, 0x6a5b44, 'y', 2);
      if (!n) { galho(o, [[-0.16, 0.79, 0, 0.008], [-0.1, 0.88, 0, 0.008], [0.1, 0.88, 0, 0.008], [0.16, 0.79, 0, 0.008]], 3, 0x55595a); for (i = 0; i < 3; i++) galho(o, [[0.66 + i % 2 * 0.13, 0.06 + (i > 1 ? 0.1 : 0), -0.75, 0.055], [0.72 + i % 2 * 0.12, 0.06 + (i > 1 ? 0.1 : 0), -0.32, 0.05]], 4, tom(i, 1), { tampas: 3, corTampa: 0xa89470 }); }
    },
    'bancada': function (o, v, n) {
      var x = 0.86, z = 0.36, y = 0.88, i;
      K.transformar(o, 0, 0, -0.45);
      if (n > 1) { cl(o, -x, y - 0.07, -z, x, y, z, 0x84745e, 63); pes(o, x - 0.05, z - 0.04, y - 0.07, 0.09, VIGA, 51 - 2); folha(o, [-x, y, -z, x, y, -z, x, 1.75, -z, -x, 1.75, -z], 0x736553, 0, 0, 1); folha(o, [-x, y, -z, x, y, -z, x, 1.75, -z, -x, 1.75, -z], 0x655745, 0, 0, -1); K.semTransformar(o); return; }
      tampo(o, x, z, y, 0.07, n, 4); pes(o, x - 0.05, z - 0.04, y - 0.07, 0.1, VIGA, 51); cl(o, -x + 0.1, 0.2, -z + 0.08, x - 0.1, 0.24, z - 0.08, 0x736553, 63 - 8);
      for (i = 0; i < (n ? 2 : 4); i++) cl(o, -x, 0.92 + i * (n ? 0.42 : 0.21), -z - 0.03, x, 0.92 + (i + 0.95) * (n ? 0.42 : 0.21), -z, tom(i, 7), 48 + 4);     // painel de ferramentas
      if (n) cl(o, -0.45, 1.2, -z, 0.1, 1.5, -z + 0.02, 0x4a4f50, 16); else {
        barra(o, -0.62, 1.2, -z + 0.02, -0.62, 1.56, -z + 0.02, 0.03, 0.03, 0x8a6a45); cl(o, -0.7, 1.5, -z, -0.54, 1.57, -z + 0.05, 0x4a4f50, 63 - 32);                    // martelo
        folha(o, [-0.38, 1.36, -z + 0.012, 0.14, 1.28, -z + 0.012, 0.16, 1.33, -z + 0.012, -0.36, 1.52, -z + 0.012], 0x9aa0a0, 0, 0, 1); cl(o, -0.5, 1.36, -z, -0.37, 1.54, -z + 0.03, 0x7a5a3a, 63 - 32); // serrote
        for (i = 0; i < 3; i++) { barra(o, 0.36 + i * 0.14, 1.26 + i * 0.02, -z + 0.02, 0.36 + i * 0.14, 1.5, -z + 0.02, 0.018, 0.018, 0x8f9696); cl(o, 0.335 + i * 0.14, 1.48, -z, 0.385 + i * 0.14, 1.6, -z + 0.035, [VERM, 0xb29a3f, AZUL][i], 63 - 32); }     // chaves
        cil(o, 0.6, y, -0.18, 0.055, 0.055, 0.13, 7, 0x8a9490, 'y', 2, 0, 0x5b4d3b); cil(o, 0.72, y, -0.05, 0.045, 0.05, 0.1, 7, 0x8a4b2c, 'y', 2, 0, 0x33302c);          // latas de prego
        cl(o, -0.3, y, -0.05, 0.28, y + 0.035, 0.09, 0xa89470, 63 - 8); barra(o, 0.1, y + 0.05, -0.2, 0.34, y + 0.05, 0.12, 0.03, 0.03, 0x8a6a45); cl(o, 0.02, y, -0.27, 0.14, y + 0.06, -0.19, 0x4a4f50, 63 - 8);
        for (i = 0; i < 5; i++) folha(o, [-0.2 + i * 0.09, y + 0.003, 0.18, -0.16 + i * 0.09, y + 0.003, 0.16, -0.17 + i * 0.09, y + 0.003, 0.24], 0xc7ad80, 0, 1, 0);                                       // cavacos
      }
      cl(o, -0.76, y, 0.12, -0.5, y + 0.12, 0.3, 0x4d6068, 63 - 8); cl(o, -0.74, y + 0.02, 0.3, -0.52, y + 0.15, 0.42, 0x5a6d75, 63); if (!n) { barra(o, -0.63, y + 0.05, 0.42, -0.63, y + 0.05, 0.56, 0.03, 0.03, 0x8f9696); barra(o, -0.74, y + 0.05, 0.54, -0.52, y + 0.05, 0.54, 0.02, 0.02, 0x8f9696); }      // morsa
      K.semTransformar(o);
      if (!n) { cl(o, 0.36, 0.24, -0.62, 0.74, 0.46, -0.3, 0x7f7059, 63 - 8); chanfrada(o, -0.6, 0.24, -0.6, -0.15, 0.42, -0.32, 0.02, VERM); }
    },
    'bancada-mecanica': function (o, v, n) { // duas células: comprida em Z, encostada no lado −X, de frente para +X
      var z = 1.62, y = 0.9, i, F = 0x5c676a;
      K.transformar(o, -0.5, 0, 0);
      if (n > 1) { cl(o, -0.38, 0.05, -z, 0.34, y, z, F, 63 - 8); cl(o, -0.2, y, -1.2, 0.2, y + 0.42, -0.55, 0x4a4f50, 63 - 8); cl(o, -0.42, y, -z, -0.38, 1.8, z, 0x6f7a7c, 63 - 8); K.semTransformar(o); return; }
      cl(o, -0.4, y - 0.06, -z, 0.38, y, z, 0x7d8687, 63); for (i = 0; i < 4; i++) cl(o, i & 1 ? 0.24 : -0.36, 0, i & 2 ? z - 0.14 : -z + 0.04, i & 1 ? 0.34 : -0.26, y - 0.06, i & 2 ? z - 0.04 : -z + 0.14, 0x4a5254, 51);
      cl(o, -0.34, 0.22, -z + 0.1, 0.3, 0.26, 0.2, F, 63 - 8); chanfrada(o, -0.3, 0.06, 0.3, 0.33, y - 0.07, 1.4, 0.015, 0x694a43);                                       // gaveteiro vermelho
      for (i = 0; i < (n ? 2 : 4); i++) { cl(o, 0.33, 0.12 + i * (n ? 0.36 : 0.18), 0.35, 0.345, 0.12 + i * (n ? 0.36 : 0.18) + (n ? 0.32 : 0.155), 1.35, i % 2 ? 0x6f4f47 : 0x77564c, 1 + 4); if (!n) cl(o, 0.345, 0.22 + i * 0.18, 0.62, 0.365, 0.24 + i * 0.18, 1.08, 0xa3a9a8, 1 + 4); }
      // motor aberto no cavalete
      cl(o, -0.18, y + 0.04, -1.18, 0.2, y + 0.3, -0.58, 0x565c5d, 63 - 8); cl(o, -0.24, y, -1.24, 0.26, y + 0.04, -0.52, 0x3f4445, 63 - 8); cl(o, -0.12, y + 0.3, -1.12, 0.12, y + 0.4, -0.64, 0x747b7a, 63 - 8);
      if (!n) { for (i = 0; i < 4; i++) cil(o, 0, y + 0.4, -1.03 + i * 0.13, 0.03, 0, 0.09, 3, 0xb8b2a0, 'y', 0); cil(o, 0.2, y + 0.17, -0.88, 0.12, 0.12, 0.04, 8, 0x6a4a35, 'x', 2, 0, 0x6f5647); cil(o, 0.241, y + 0.17, -0.88, 0.04, 0.04, 0.001, 5, 0x9aa0a0, 'x', 2); galho(o, [[-0.1, y + 0.36, -0.6, 0.025], [-0.12, y + 0.42, -0.45, 0.025], [-0.2, y + 0.1, -0.36, 0.025]], 3, 0x2b2d2e); }
      cl(o, -0.44, y, -z, -0.4, 1.85, z, 0x67716f, n ? 1 + 2 + 4 : 63 - 8);                                                                                   // painel com chaves e engrenagens
      if (!n) {
        for (i = 0; i < 6; i++) { var zz = -1.4 + i * 0.22, h = 0.2 + i * 0.035; cl(o, -0.4, 1.62 - h, zz - 0.011, -0.38, 1.62, zz + 0.011, 0xa3a9a8, 1); folha(o, [-0.379, 1.6, zz - 0.03, -0.379, 1.6, zz + 0.03, -0.379, 1.67, zz + 0.022, -0.379, 1.67, zz - 0.022], 0xb0b5b3, 1, 0, 0); }
        for (i = 0; i < 3; i++) { var r = [0.17, 0.11, 0.08][i], zc = [0.35, 0.68, 0.9][i], yc = [1.45, 1.6, 1.42][i]; cil(o, -0.4, yc, zc, r, r, 0.03, 8, 0x6a4a35, 'x', 2, i * 0.3, [0x745b49, 0x767d7c, 0x7a5238][i]); cil(o, -0.368, yc, zc, r * 0.3, r * 0.3, 0.001, 5, 0x2c2f30, 'x', 2); }
        cil(o, 0.05, y, 0.75, 0.1, 0.1, 0.05, 8, 0x745b49, 'y', 2, 0, 0x826a55); cil(o, 0.14, y + 0.001, 0.98, 0.06, 0.06, 0.04, 6, 0x767d7c, 'y', 2); barra(o, 0.2, y + 0.02, 0.2, 0.02, y + 0.02, 0.5, 0.035, 0.02, 0xa3a9a8);
        for (i = 0; i < 2; i++) { roda(o, 0.05, 0.43, -1.1 + i * 0.5, 0.17, 0.4, n); }
      } else { cil(o, -0.4, 1.45, 0.4, 0.17, 0.17, 0.03, 7, 0x6a4a35, 'x', 2, 0, 0x745b49); cl(o, -0.4, 1.35, -1.4, -0.385, 1.65, -0.4, 0x949a99, 1); }
      cl(o, -0.02, y, 1.2, 0.24, y + 0.13, 1.42, AZUL, 63 - 8); cl(o, 0.24, y + 0.02, 1.22, 0.36, y + 0.17, 1.4, 0x5f8492, 63); if (!n) barra(o, 0.36, y + 0.06, 1.31, 0.5, y + 0.06, 1.31, 0.03, 0.03, 0xa3a9a8);
      K.semTransformar(o);
    },
    'coletor-de-chuva': function (o, v, n) { // tambor aberto debaixo de um funil de lona e chapa
      var i, s, m = n > 1 ? 5 : n ? 7 : 10, R = COLETOR.raio, H = COLETOR.alto;
      cil(o, 0, 0, 0, R * 0.98, R, H, m, AZUL, 'y', 0); // por dentro também se vê
      for (i = 0; i < m; i++) { var a = i / m * 6.283, b = (i + 1) / m * 6.283, r = R - 0.03; folha(o, [Math.cos(a) * r, 0.05, Math.sin(a) * r, Math.cos(b) * r, 0.05, Math.sin(b) * r, Math.cos(b) * r, H, Math.sin(b) * r, Math.cos(a) * r, H, Math.sin(a) * r], 0x34505a, -Math.cos((a + b) / 2), 0, -Math.sin((a + b) / 2)); if (n < 2) folha(o, [Math.cos(a) * r, H, Math.sin(a) * r, Math.cos(b) * r, H, Math.sin(b) * r, Math.cos(b) * (R + 0.015), H, Math.sin(b) * (R + 0.015), Math.cos(a) * (R + 0.015), H, Math.sin(a) * (R + 0.015)], 0x6f929e, 0, 1, 0); }
      cil(o, 0, 0, 0, R, R - 0.02, 0.04, m, 0x223238, 'y', 2);
      if (!n) for (i = 0; i < 2; i++) cil(o, 0, 0.27 + i * 0.3, 0, R + 0.015, R + 0.015, 0.035, m, 0x5f8592, 'y', 0);
      // quatro varas e as quatro águas do funil, caindo para o bico no meio
      var P = [[-0.86, 1.98, -0.86], [0.86, 2.06, -0.86], [0.86, 1.94, 0.86], [-0.86, 1.86, 0.86]], B = 0.1, y = 1.42, c = [LONA, 0x7d8c92, 0x64747b, 0x74848a];
      for (i = 0; i < 4; i++) { var p = P[i], q = P[(i + 1) % 4], bx = B * (p[0] < 0 ? -1 : 1), bz = B * (p[2] < 0 ? -1 : 1), cxx = B * (q[0] < 0 ? -1 : 1), cz = B * (q[2] < 0 ? -1 : 1); dupla(o, [p[0], p[1], p[2], q[0], q[1], q[2], cxx, y, cz, bx, y, bz], c[i], 0, 1, 0);
        if (n > 1) cl(o, p[0] - 0.03, 0, p[2] - 0.03, p[0] + 0.03, p[1], p[2] + 0.03, 0x55483a, 48); else { galho(o, [[p[0] * 1.02, -0.15, p[2] * 1.02, 0.04], [p[0], p[1] + 0.1, p[2], 0.03]], n ? 3 : 4, 0x655745, { tampas: n ? 0 : 2, corTampa: 0xa89470 }); if (!n) cil(o, p[0], p[1] - 0.05, p[2], 0.045, 0.045, 0.06, 4, 0xb5a98a, 'y', 0); } }
      if (n > 1) return;
      cil(o, 0, 1.1, 0, 0.055, 0.1, 0.33, n ? 4 : 6, 0x7c8487, 'y', 0);
      // torneira, régua do nível e as garrafas
      barra(o, 0, 0.14, R, 0, 0.14, R + 0.12, 0.035, 0.035, 0x8a7a4a); if (!n) { barra(o, 0, 0.14, R + 0.1, 0, 0.06, R + 0.1, 0.03, 0.03, 0x8a7a4a); barra(o, -0.05, 0.19, R + 0.06, 0.05, 0.19, R + 0.06, 0.018, 0.02, VERM); }
      for (i = 0; i < (n ? 2 : 3); i++) { s = 0.32 + i * 0.13; cil(o, s, 0, 0.62 - i % 2 * 0.05, 0.045, 0.045, 0.19, n ? 3 : 5, 0x8fa39a, 'y', 0); cil(o, s, 0.19, 0.62 - i % 2 * 0.05, 0.045, 0.018, 0.06, n ? 3 : 5, 0x9db0a6, 'y', 2, 0, AZUL); }
      cl(o, R * 0.72 - 0.05, 0.08, R * 0.72 - 0.012, R * 0.72 + 0.05, H - 0.04, R * 0.72 + 0.03, 0xb9b39e, 16 + 3);
    },
    'purificador': function (o, v, n) { // galão de água suja em cima, coluna de carvão no meio, bica e garrafão limpo embaixo
      var i, m = n > 1 ? 4 : n ? 6 : 9, C = 0x655745;
      pes(o, 0.42, 0.36, 1.12, 0.07, C, n > 1 ? 48 : 51); cl(o, -0.45, 1.08, -0.39, 0.45, 1.13, 0.39, 0x84745e, n > 1 ? 52 : 63); if (n < 2) cl(o, -0.44, 0.3, -0.37, 0.44, 0.34, 0.37, 0x736553, n ? 55 : 63);
      cil(o, -0.06, 1.13, 0, 0.25, 0.25, 0.42, m, 0x557987, 'y', 0); cil(o, -0.06, 1.55, 0, 0.25, 0.11, 0.1, m, 0x648a98, 'y', 2, 0, 0x2f474f);
      cil(o, -0.06, 0.56, 0, 0.12, 0.12, 0.52, m, 0x8f9794, 'y', 1); cil(o, 0.16, 0.34, 0.12, 0.13, 0.13, 0.24, m, 0x7f9f9f, 'y', 0); cil(o, 0.16, 0.58, 0.12, 0.13, 0.045, 0.08, m, 0x8fb0b0, 'y', 2, 0, AZUL);
      if (n > 1) return;
      for (i = 0; i < 3; i++) cil(o, -0.06, 0.6 + i * 0.17, 0, 0.128, 0.128, 0.05, m, [0x2b2b2a, 0x9a8a63, 0x5c5a52][i], 'y', 0);      // carvão, areia, pedrisco
      galho(o, [[-0.06, 0.56, 0, 0.022], [-0.06, 0.48, 0.04, 0.022], [0.1, 0.72, 0.13, 0.018], [0.16, 0.66, 0.12, 0.018]], 3, 0x3f5f5c);
      cl(o, -0.2, 1.24, 0.252, 0.1, 1.42, 0.256, 0xb9b39e, 16); if (n) return;
      folha(o, [-0.15, 1.36, 0.258, 0.05, 1.36, 0.258, 0.05, 1.375, 0.258, -0.15, 1.375, 0.258], 0x4a4540, 0, 0, 1); folha(o, [-0.15, 1.3, 0.258, -0.02, 1.3, 0.258, -0.02, 1.315, 0.258, -0.15, 1.315, 0.258], 0x4a4540, 0, 0, 1);
      cil(o, -0.06, 1.4, 0, 0.258, 0.258, 0.03, m, 0x3f5f6b, 'y', 0);
      barra(o, -0.42, 0.42, 0.35, 0.42, 1.0, 0.35, 0.02, 0.06, 0x736553); barra(o, -0.42, 0.45, -0.35, 0.42, 1.0, -0.35, 0.02, 0.06, 0x736553);
      for (i = 0; i < 3; i++) { cil(o, -0.32 + i * 0.12, 0, 0.18 - i * 0.1, 0.045, 0.045, 0.19, 5, 0x9fb8ae, 'y', 0); cil(o, -0.32 + i * 0.12, 0.19, 0.18 - i * 0.1, 0.045, 0.018, 0.06, 5, 0xb4c9bf, 'y', 2, 0, AZUL); }
      cil(o, 0.3, 1.13, -0.2, 0.07, 0.07, 0.17, 7, 0x3a3a38, 'y', 2, 0, 0x222221);
    },
    'gerador': function (o, v, n) {
      var i, s, Q = 0x3f4749, T = VERM;
      if (n > 1) { cl(o, -0.5, 0.12, -0.3, 0.5, 0.55, 0.3, 0x555c5c, 63 - 8); cl(o, -0.4, 0.55, -0.24, 0.32, 0.78, 0.24, T, 63 - 8); roda(o, 0.42, 0.12, 0.33, 0.13, 0.08, 1); roda(o, 0.42, 0.12, -0.33, 0.13, 0.08, 1); return; }
      for (s = -1; s <= 1; s += 2) { // gaiola de tubo
        galho(o, [[-0.56, 0.08, s * 0.31, 0.02], [-0.56, 0.84, s * 0.31, 0.02], [0.5, 0.84, s * 0.31, 0.02], [0.5, 0.08, s * 0.31, 0.02]], n ? 3 : 4, Q); barra(o, -0.56, 0.1, s * 0.31, 0.5, 0.1, s * 0.31, 0.04, 0.04, Q); roda(o, 0.44, 0.12, s * 0.37, 0.13, 0.07, n);
        barra(o, s < 0 ? -0.56 : 0.5, 0.84, -0.31, s < 0 ? -0.56 : 0.5, 0.84, 0.31, 0.035, 0.035, Q); cl(o, -0.58, 0, s * 0.31 - 0.03, -0.52, 0.1, s * 0.31 + 0.03, PRETO, 51);
      }
      chanfrada(o, -0.42, 0.56, -0.24, 0.3, 0.8, 0.24, 0.05, T, 0x7f564b); cil(o, -0.1, 0.8, 0, 0.055, 0.05, 0.035, 7, 0x2c2f30, 'y', 2);                                  // tanque
      cil(o, -0.46, 0.33, 0, 0.17, 0.17, 0.42, n ? 7 : 9, 0x626a6a, 'x', 2 + 1, 0, 0x74807f); cl(o, -0.02, 0.14, -0.2, 0.36, 0.54, 0.2, 0x4d5455, 63);                         // alternador e bloco
      cl(o, -0.5, 0.16, 0.2, -0.05, 0.5, 0.26, 0x7d8687, 63 - 32); cl(o, -0.46, 0.36, 0.26, -0.3, 0.46, 0.266, 0x232829, 16);                                            // painel e mostrador
      if (n) { cl(o, 0.36, 0.3, -0.12, 0.5, 0.5, 0.1, 0x7a4a31, 63 - 2); return; }
      for (i = 0; i < 4; i++) cl(o, 0.0, 0.2 + i * 0.08, -0.22, 0.38, 0.225 + i * 0.08, 0.22, 0x7b8483, 1 + 4 + 16);                                       // aletas
      cil(o, 0.36, 0.42, -0.06, 0.075, 0.075, 0.2, 6, 0x7a4a31, 'x', 2, 0, 0x2a2320); galho(o, [[0.5, 0.42, -0.06, 0.022], [0.62, 0.46, -0.06, 0.022], [0.66, 0.6, -0.06, 0.022]], 4, 0x5e3523, { tampas: 2, corTampa: PRETO });   // escapamento
      for (i = 0; i < 2; i++) { cl(o, -0.24 + i * 0.1, 0.24, 0.26, -0.17 + i * 0.1, 0.32, 0.272, 0xc4bfb0, 16); cl(o, -0.225 + i * 0.1, 0.26, 0.272, -0.185 + i * 0.1, 0.3, 0.274, PRETO, 16); }
      cl(o, -0.45, 0.24, 0.26, -0.38, 0.3, 0.28, 0xb29a3f, 63 - 32); cl(o, 0.02, 0.36, 0.2, 0.16, 0.5, 0.29, 0x33393a, 63 - 32); barra(o, 0.24, 0.48, 0.2, 0.24, 0.48, 0.3, 0.06, 0.035, PRETO);
      cl(o, -0.3, 0.64, 0.241, 0.18, 0.7, 0.245, 0xc4bfb0, 16); galho(o, [[-0.2, 0.28, 0.28, 0.012], [-0.24, 0.05, 0.42, 0.012], [-0.05, 0.02, 0.62, 0.012], [0.25, 0.015, 0.6, 0.012]], 3, 0x1c1d1e);
    },
    'holofote': function (o, v, n) { // farol num poste de cano com tripé; a lente fica em HOLOFOTE (veja Malhas.PONTOS)
      var i, g, y = HOLOFOTE.y, z = HOLOFOTE.z, C = 0x5f6668, a = 0.24;
      for (i = 0; i < 3; i++) { g = i * 2.094 + 0.52; galho(o, [[Math.sin(g) * 0.55, 0.02, Math.cos(g) * 0.55, 0.022], [0, 0.95, 0, 0.022]], n > 1 ? 2 : n ? 3 : 4, C); if (!n) { cil(o, Math.sin(g) * 0.55, 0, Math.cos(g) * 0.55, 0.06, 0.05, 0.04, 5, PRETO, 'y', 2); galho(o, [[Math.sin(g) * 0.3, 0.44, Math.cos(g) * 0.3, 0.012], [0, 0.36, 0, 0.012]], 3, C); } }
      cil(o, 0, 0.3, 0, 0.032, 0.028, y - 0.42, n ? (n > 1 ? 3 : 4) : 7, 0x7c8487, 'y', 0); if (!n) cil(o, 0, 0.9, 0, 0.05, 0.05, 0.09, 7, 0x3f4749, 'y', 3);
      K.transformar(o, 0, y, 0, a, 0, 0);
      if (n > 1) { cl(o, -0.24, -0.18, -0.08, 0.24, 0.18, 0.1, 0x4a5254, 63 - 16); cl(o, -0.22, -0.16, 0.1, 0.22, 0.16, 0.11, 0xd9d6c4, 16); K.semTransformar(o); return; }
      perfil(o, [-0.26, -0.2, 0.26, -0.2, 0.26, 0.2, -0.26, 0.2], 0.0, 0.12, 'z', 0x4a5254, 0x3f4749, null, 1); perfil(o, [-0.17, -0.12, 0.17, -0.12, 0.17, 0.12, -0.17, 0.12], -0.12, 0, 'z', 0x59625f, 0x4a5254, null, 1);
      K.moldura(o, [-0.26, -0.2, 0.12, 0.26, -0.2, 0.12, 0.26, 0.2, 0.12, -0.26, 0.2, 0.12], [0.09, 0.12], 0x7c8487, 0xdedbc8, 0.03, 0, 0, 1);
      if (!n) { cil(o, 0, 0, 0.095, 0.055, 0.03, 0.03, 7, 0xfff4d2, 'z', 2); for (i = -1; i <= 1; i += 2) { barra(o, i * 0.29, -0.02, 0.03, i * 0.29, -0.27, -0.02, 0.025, 0.03, 0x3f4749); cl(o, -0.22, i * 0.07 - 0.005, 0.125, 0.22, i * 0.07 + 0.005, 0.135, 0x3f4749, 16); } for (i = 0; i < 4; i++) cl(o, -0.13 + i * 0.075, -0.1, -0.16, -0.115 + i * 0.075, 0.1, -0.12, 0x3f4749, 63 - 16); folha(o, [-0.26, 0.2, 0.0, 0.26, 0.2, 0.0, 0.27, 0.25, 0.22, -0.27, 0.25, 0.22], 0x4a5254, 0, 1, 0); folha(o, [-0.26, 0.2, 0.0, 0.26, 0.2, 0.0, 0.27, 0.25, 0.22, -0.27, 0.25, 0.22], 0x2c3233, 0, -1, 0); }
      K.semTransformar(o);
      if (n) return;
      barra(o, -0.29, y - 0.27, -0.02, 0.29, y - 0.27, -0.02, 0.03, 0.03, 0x3f4749); galho(o, [[0, y - 0.1, -0.16, 0.011], [0.05, 1.5, -0.12, 0.011], [-0.04, 0.7, -0.08, 0.011], [0.12, 0.03, -0.3, 0.011], [0.5, 0.015, -0.55, 0.011]], 3, 0x1c1d1e);
    },
    'armadilha-de-espinhos': function (o, v, n) { // 1: gasta, com as estacas quebradas e caídas
      var i, k, e = 0.82, m = n > 1 ? 3 : n ? 4 : 5;
      if (n < 2) for (i = 0; i < 2; i++) { cl(o, -e, 0, i ? e - 0.13 : -e, e, 0.07, i ? e : -e + 0.13, tom(i, 2), n ? 16 + 32 + 4 : 63 - 8); cl(o, i ? e - 0.13 : -e, 0.02, -e + 0.13, i ? e : -e + 0.13, 0.085, e - 0.13, tom(i, 5), n ? 7 : 7); }
      cl(o, -e + 0.1, 0, -0.07, e - 0.1, 0.06, 0.07, VIGA, n > 1 ? 4 : 4 + 16 + 32); if (n < 2) { cl(o, -0.07, 0.01, -e + 0.1, 0.07, 0.075, e - 0.1, VIGA, 7); folha(o, [-e, 0.006, -e, e, 0.006, -e, e, 0.006, e, -e, 0.006, e], 0x3d3226, 0, 1, 0); }
      for (i = 0; i < m; i++) for (k = 0; k < m; k++) {
        if (n < 2 && (i + k) % 2 && !(n === 0 && i % 2)) continue;
        var s = acaso(i * 7 + k * 3 + 1), x = -0.62 + 1.24 * i / (m - 1) + 0.06 * (s - 0.5), z = -0.62 + 1.24 * k / (m - 1), h = 0.36 + 0.14 * s, tx = 0.16 * (acaso(i + k * 5) - 0.5), tz = 0.1 + 0.1 * s, c = tom(i + k, 6), l = n > 1 ? 3 : 4;
        if (v === 1) { if (s < 0.45) galho(o, [[x, 0.05, z, 0.04], [x + tx, 0.14 + s * 0.12, z + 0.02, 0.035]], l, c, { tampas: 2, corTampa: 0xb89a6c }); else galho(o, [[x, 0.09, z, 0.036], [x + 0.3 * (s - 0.3), 0.08, z + 0.26, 0.03], [x + 0.42 * (s - 0.3), 0.07, z + 0.36, 0]], l, c); continue; }
        if (n > 1) galho(o, [[x, 0.02, z, 0.05], [x + tx, h, z + tz, 0]], l, 0x8f806a); else galho(o, [[x, 0.02, z, 0.038], [x + tx * 0.62, h * 0.66, z + tz * 0.62, 0.034], [x + tx, h, z + tz, 0]], l, c);
      }
      if (!n) { for (i = -1; i <= 1; i += 2) { cil(o, i * (e - 0.065), 0.075, i * (e - 0.065), 0.085, 0.085, 0.03, 6, 0xb5a98a, 'y', 2); } }
    },
  };
  // Medidas que os sistemas também usam (67-estruturas), a partir do canto da célula.
  var COLETOR = { raio: 0.42, alto: 0.92 }, HOLOFOTE = { y: 2.2, z: 0.12 };
  var DUAS = { 'cama': 1, 'bancada-mecanica': 1 };

  // ── acabamento ───────────────────────────────────────────────────────────────────────────
  var LIMO = K.rgb(0x474a35), FERR = K.rgb(0x754a35), FERR2 = K.rgb(0x57402f);
  function envelhecer(o, id, v, nivel) {
    var i, k, n = vs(o), metal = /metal|garagem/.test(id), celula = /^(piso|fundacao|telhado|rampa)/.test(id), arame = /arame|farpada/.test(id), base = /^(fundacao|rampa)/.test(id) ? -0.35 : 0, umida = /^(parede|janela|vao|meia|cerca-de-m|barricada|fundacao|porta|escada)/.test(id) && !/garagem/.test(id), alto = /^(parede|janela|vao)/.test(id);
    for (i = 0; i < n; i++) {
      var j = i * 3, x = o.p[j], y = o.p[j + 1], z = o.p[j + 2], f = 1, u = acaso(Math.round(x * 23) + Math.round(z * 7) * 3 + v * 5 + 1);
      if (metal && o.c[j] + o.c[j + 1] + o.c[j + 2] > 0.2) { // a ferrugem escorre do pé e dos furos de cima, em faixas
        k = celula ? Math.max(0, (acaso(Math.round(x * 5) + Math.round(z * 2) * 7 + v * 3) - 0.55) * 1.9) : y < 0.35 ? 0.35 + 0.5 * u : (y > 2.4 && u > 0.62 ? (u - 0.5) * 1.5 : 0.05);
        if (/garagem/.test(id) && y < -2) k = 0.3 + 0.4 * u;
        k = Math.min(0.85, k); var F = u > 0.6 ? FERR2 : FERR; for (var e = 0; e < 3; e++) o.c[j + e] += (F[e] - o.c[j + e]) * k;
      }
      if (umida && y < base + 0.45) { k = (1 - Math.max(0, y - base) / 0.45) * (0.5 + 0.2 * u); for (e = 0; e < 3; e++) o.c[j + e] += (LIMO[e] - o.c[j + e]) * k; }
      if (alto && y > 2.6) f *= 1 - 0.3 * (y - 2.6) / 0.4;
      if (id.indexOf('telhado') === 0) f *= 0.86 + 0.14 * Math.min(1, Math.max(0, z + 0.2) / 1.6);
      if (arame) f *= 0.8 + 0.2 * Math.min(1, Math.max(0, y) / 0.6);
      if (!arame) f *= 1 + (nivel > 1 ? 0.24 : 0.13) * (K.ruido(x * 1.7 + 3 + v * 9, y * 1.3 + 1, z * 1.7 + 9) * 2 - 1);
      o.c[j] *= f; o.c[j + 1] *= f; o.c[j + 2] *= f;
    }
  }
  var FINO = { tom: 0.1, escala: 0.4, umido: 0.25, corUmida: 0x3d3528, forcaUmida: 0.4, oc: 0.3, forca: 0.8, chao: true };
  var FERREO = { tom: 0.1, escala: 0.4, umido: 0.22, corUmida: 0x3a332a, forcaUmida: 0.4, ferrugem: 0.3, oc: 0.28, forca: 0.75, chao: true };
  var ACABA = { 'bancada-mecanica': FERREO, 'gerador': FERREO, 'holofote': FERREO, 'coletor-de-chuva': { tom: 0.09, escala: 0.6, umido: 0.3, corUmida: 0x3d3528, forcaUmida: 0.4, oc: 0.5, forca: 0.7, chao: true } };

  var VARIA = { 'parede-de-madeira': 3, 'parede-de-metal': 3, 'parede-de-tijolo': 3, 'meia-parede-de-madeira': 2, 'janela-de-madeira': 2, 'janela-de-metal': 2, 'fundacao-de-madeira': 2, 'fundacao-de-concreto': 2, 'piso-de-madeira': 2, 'piso-de-metal': 2, 'telhado-de-madeira': 3, 'telhado-de-metal': 3, 'cerca-de-madeira': 3, 'cerca-de-arame': 2, 'cerca-farpada': 2, 'barricada': 2 };
  var FOLHAS = { 'porta-de-madeira': { x: X0, y: 0, z: 0, eixo: 'y', abre: -1.75 }, 'porta-de-metal': { x: X0, y: 0, z: 0, eixo: 'y', abre: -1.75 }, 'portao-de-garagem': { x: 0.15, y: 2.55, z: 0, eixo: 'x', abre: 1.45 } };

  function nivelDe(n) { return n >= 2 ? 2 : n >= 1 ? 1 : 0; }
  function pecaDeBase(id, variacao, nivel) {
    var est = !!ESTR[id]; if (!est && !PECAS[id]) return null;
    var n = nivelDe(nivel), v = variacao === 9 && (id === 'portao-de-garagem' || id === 'armadilha-de-espinhos') ? 1 : Number.isFinite(variacao) ? Math.abs(Math.floor(variacao)) % (VARIA[id] || 1) : 0;
    return K.guardar('base|' + id + '|' + v + '|' + n, function () {
      var o = new Obra(), g, i; o.variacao = 0.05;
      (est ? ESTR : PECAS)[id](o, v, n);
      if (est) K.acabar(o, ACABA[id] || FINO); else envelhecer(o, id, v, n);
      if (est) { var dz = DUAS[id] ? 2 : 1; for (i = 0; i < o.p.length; i += 3) { o.p[i] += 1; o.p[i + 2] += dz; } }
      g = K.geometria(o); return g;
    });
  }
  function folhaDeBase(id, nivel) {
    if (!FOLHAS[id]) return null; var n = nivelDe(nivel);
    return K.guardar('folha-de-base|' + id + '|' + n, function () { var o = new Obra(); o.variacao = 0.05; if (id === 'portao-de-garagem') folhaPortao(o, n); else folhaPorta(o, id === 'porta-de-metal', n); envelhecer(o, id, 0, n); return K.geometria(o); });
  }

  // ── que nível usar ───────────────────────────────────────────────────────────────────────
  // Até `perto` m a peça pode ser nível 0, até `medio` nível 1; o resto é 2. `teto` = triângulos da base inteira.
  var QUANTO = { alta: { perto: 11, medio: 26, teto: 11800 }, media: { perto: 6.5, medio: 16, teto: 7800 }, baixa: { perto: 0, medio: 8, teto: 4800 } };
  function custo(id, v, n) { return Malhas.triangulos(pecaDeBase(id, v, n)); }
  /**
   * Escolhe o nível de cada peça de um terreno para quem está em (x, z): escreve `nivel` (0 a 2) em cada item de `lista`
   * ({ id, variacao, x, z }) e devolve o total de triângulos, que nunca passa do teto da qualidade enquanto tudo em 2
   * couber nele. Chame ao refazer a malha (peça nova, ou quem olha andou uns 4 m): aloca, não é de cada quadro.
   */
  function niveisDeBase(lista, x, z, qualidade) {
    var Q = QUANTO[qualidade] || QUANTO.media, L = [], soma = 0, i, p;
    for (i = 0; i < lista.length; i++) { p = lista[i]; p.nivel = 2; soma += custo(p.id, p.variacao, 2); L.push([(p.x - x) * (p.x - x) + (p.z - z) * (p.z - z), p]); }
    L.sort(function (a, b) { return a[0] - b[0]; });
    if (Q.perto) subir(0, 4.5, soma + (Q.teto - soma) * 0.45);      // o que está ao alcance da mão vem primeiro, inteiro
    subir(1, Q.medio, Q.teto); subir(0, Q.perto, Q.teto);           // depois todo mundo que pode vai a 1, e a sobra leva os mais perto a 0
    function subir(alvo, raio, teto) {
      for (var k = 0; k < L.length && L[k][0] <= raio * raio; k++) {
        p = L[k][1]; if (p.nivel <= alvo) continue; var a = custo(p.id, p.variacao, alvo) - custo(p.id, p.variacao, p.nivel); if (soma + a > teto) break;
        soma += a; p.nivel = alvo;
      }
    }
    return soma;
  }

  Malhas.pecasDeBase = Object.keys(PECAS).concat(Object.keys(ESTR));
  Malhas.pecaDeBase = pecaDeBase; Malhas.folhaDeBase = folhaDeBase; Malhas.FOLHAS = FOLHAS; Malhas.niveisDeBase = niveisDeBase; Malhas.ORCAMENTO_DE_BASE = QUANTO;
  Malhas.variacoesDeBase = function (id) { return PECAS[id] || ESTR[id] ? VARIA[id] || 1 : 0; };
  /** Lugares das partes que se mexem ou brilham, a partir do meio da peça (o 67 desenha ali). */
  Malhas.PONTOS = { coletor: COLETOR, holofote: HOLOFOTE };

  if (window.__PULSY_TEST__) { // galeria: põe peças soltas na cena, na luz do jogo
    var vitrine = null;
    window.__PULSY_TEST__.malhasBase = {
      ids: function () { return Malhas.pecasDeBase; }, folhas: function () { return FOLHAS; }, variacoes: Malhas.variacoesDeBase,
      tri: function (id, v, n) { return custo(id, v, n); }, triFolha: function (id, n) { return Malhas.triangulos(folhaDeBase(id, n)); }, niveis: function (L, x, z, q) { var s = niveisDeBase(L, x, z, q); return [s, L.map(function (p) { return p.nivel; })]; },
      caixa: function (id, v, n) { var b = pecaDeBase(id, v, n).boundingBox; return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      /** L = [[id, variacao, nivel, x, y, z, quartos, 'folha'?, angulo?]] em coordenadas do mundo. Devolve triângulos. */
      mostrar: function (L) {
        if (vitrine) { Palco.cena.remove(vitrine); vitrine.geometry.dispose(); vitrine = null; } if (!L || !L.length) return 0;
        var M = L.map(function (p) { var g; if (p[7]) { g = folhaDeBase(p[0], p[2]).clone(); var F = FOLHAS[p[0]]; if (p[8]) { if (F.eixo === 'x') g.rotateX(p[8]); else g.rotateY(p[8]); } g.translate(F.x, F.y, F.z); } else g = pecaDeBase(p[0], p[1], p[2]); return Malhas.colocada(g, p[3], p[4], p[5], p[6]); });
        vitrine = new THREE.Mesh(Malhas.fundir(M), Malhas.material('cenario')); vitrine.name = 'vitrine'; Palco.cena.add(vitrine); return Malhas.triangulos(vitrine.geometry);
      },
    };
  }
})();
