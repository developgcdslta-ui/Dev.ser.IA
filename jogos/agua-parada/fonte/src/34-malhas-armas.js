// Malhas · armas e mãos. Toda arma tem a origem na EMPUNHADURA (onde a mão direita fecha), o cano
// para −Z e cima = +Y: serve presa à câmera em 1ª pessoa e na mão do boneco (`Malhas.armaNaMao`).
//
//   Malhas.arma(id)       3ª pessoa: tudo numa geometria só, até 260 triângulos (ids em Malhas.armas)
//   Malhas.armaPerto(id)  1ª pessoa: { corpo, movel, pente }, até ~700 triângulos somados. `movel` é o
//       ferrolho, a bomba, o tambor, o cano que dobra ou a corda; `pente` é o carregador, o cartucho, o
//       clipe ou o virote. Os dois nascem no lugar deles na arma, em repouso (null = a arma não tem)
//   Malhas.armaInfo(id)   { tipo, cano, apoio, maoD, maoE, mira, primeira, comprimento, ejeta, pente, movel, segura }
//       tipo: 'curta' | 'longa' | 'corpo' | 'arremesso'      cano: boca do cano (ou a ponta que bate)
//       maoD, maoE: qual geometria de `maos()` usar (maoE null = uma mão só)
//       apoio: onde vai a mão esquerda, no espaço da arma    mira: altura da linha de mira (topo da massa)
//       primeira: posição e giro sugeridos no espaço da câmera, sem mirar
//       ejeta: por onde a cápsula sai    pente: centro do que se recarrega   segura: onde a mão puxa o `movel`
//       movel: { curso: metros para trás, pivo: [x, y, z], eixo: 'z' | 'x', giro: radianos, miolo: eixo do tambor }
//   Malhas.maos()         { direita, direitaCabo, direitaPega, direitaPalma, esquerda, esquerdaCabo, esquerdaCurta, esquerdaPega, esquerdaCopo, esquerdaPalma, manga }
//       direita e direitaCabo ficam na mesma transformação da arma; as da esquerda vão em `apoio`;
//       as `Pega` fecham os dedos na origem delas (pente, cartucho, alavanca do ferrolho); `Copo` fecha em volta de um eixo em
//       pé na origem (lata, garrafa) e `Palma` fica virada para cima, com a origem no meio dela
//       Os dedos se mexem na placa: cada mão guarda a segunda posição em `mexe1`, `mexe2` e `normal2` (ver `viva`)
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, TOM = K.TOM, Obra = K.Obra, cl = K.cl, cil = K.cil, galho = K.galho, folha = K.folha;
  var ACO = 0x474d51, ACO_CLARO = 0x81898c, ACO_ESCURO = 0x2b2f32, GASTO = 0x9ba2a3, PRETO = 0x0d0e0f, PLASTICO = 0x232627;
  var NOGUEIRA = 0x5f4e3c, NOGUEIRA_ESCURA = 0x3f3226, NOGUEIRA_CLARA = 0x7f684f, LATAO = 0xb8913f, CARTUCHO = 0x7a3429, FITA = 0x2b2823, LUVA = 0x34434a /* do azul da jaqueta: marrom parecia manga de outra roupa */, MANGA = 0x4d6a78 /* o azul da jaqueta sob a luz quente da mão */, COSTURA = 0x7d6c52, UNHA = 0xd2a58a;
  var D_CANTO = 63 - 8;                                 // caixa apoiada em cima de outra: sem o fundo

  // DE QUE É FEITA CADA FACE: vai no comprimento da normal (1 + tipo) e o material de perto (56) desenha o veio, o fio
  // escovado, o grão do couro. 0 sem nada · 1 aço · 2 aço nu · 3 madeira · 4 plástico, borracha e fita · 5 couro · 6 pele ·
  // 7 pano da manga · 8 tinta e latão; + 10 = quina, onde o uso come a pintura.
  var FEITO = {}, QUINA = 0x1000000;
  (function (L) { for (var k in L) L[k].forEach(function (c) { FEITO[c] = +k; }); })({
    1: [ACO, ACO_ESCURO, 0x6d7578, 0x687073, 0x737b7e, 0x7b8386], 2: [ACO_CLARO, GASTO, 0x9da4a5, 0x6d6a66], 3: [NOGUEIRA, NOGUEIRA_ESCURA, NOGUEIRA_CLARA, 0xa98660],
    4: [PRETO, PLASTICO, FITA, 0x35312b, 0x23211e, 0x312d28, 0x3a3432, 0x4a423e], 5: [LUVA, COSTURA, 0x22292c], 6: [TOM.pele, UNHA], 7: [MANGA], 8: [LATAO, CARTUCHO, 0xd0ab58, 0x8e4a40, 0x6d5b34, 0xa58c50, 0xb89a45, 0xb9a36c, 0xc9b26a] });
  function feitoDe(h) {
    var q = h >= QUINA ? 10 : 0, t = FEITO[h & 0xffffff], c, a, b;
    if (t === undefined) {                                                // cor avulsa: cinza é metal, castanho é madeira, o resto é tinta
      c = K.rgb(h & 0xffffff); a = Math.max(c[0], c[1], c[2]); b = Math.min(c[0], c[1], c[2]);
      t = a < 0.02 ? 4 : (a - b) / a < 0.4 ? 1 : c[0] > c[1] && c[1] > c[2] && (a - b) / a < 0.82 && c[1] / c[0] > 0.45 ? 3 : 8;
      FEITO[h & 0xffffff] = t;
    }
    return t ? t + q : 0;
  }
  function marcar(o) { for (var i = 0; i < o.h.length; i++) { var f = 1 + feitoDe(o.h[i]); o.n[i * 3] *= f; o.n[i * 3 + 1] *= f; o.n[i * 3 + 2] *= f; } }
  // Contorno lateral convexo (z, y) com as quinas chanfradas: coronha, caixa, ferrolho, cabo.
  // `m` = meia largura; `ch` = chanfro (0 = quina viva, bem mais barato); `gasta` = cor da quina polida pelo uso.
  function talhe(o, pts, m, ch, cor, x, gasta) {
    var n = pts.length / 2, i, k, L = [], area = 0, D = [], x0 = x || 0;
    for (i = 0; i < n; i++) { k = (i + 1) % n; area += pts[i * 2] * pts[k * 2 + 1] - pts[k * 2] * pts[i * 2 + 1]; }
    var s = area > 0 ? 1 : -1;
    for (i = 0; i < n; i++) {                         // desloca cada ponto para dentro pela bissetriz
      var a = (i + n - 1) % n, b = (i + 1) % n, ux = pts[i * 2] - pts[a * 2], uy = pts[i * 2 + 1] - pts[a * 2 + 1], vx = pts[b * 2] - pts[i * 2], vy = pts[b * 2 + 1] - pts[i * 2 + 1];
      var lu = Math.sqrt(ux * ux + uy * uy) || 1, lv = Math.sqrt(vx * vx + vy * vy) || 1; ux /= lu; uy /= lu; vx /= lv; vy /= lv;
      var nx = -(uy + vy) * s, ny = (ux + vx) * s, d = nx * nx + ny * ny; if (d < 0.2) d = 0.2;
      L.push(pts[i * 2] + nx * ch * 2 / d, pts[i * 2 + 1] + ny * ch * 2 / d);
    }
    var cz = 0, cy = 0; for (i = 0; i < n; i++) { cz += pts[i * 2] / n; cy += pts[i * 2 + 1] / n; }
    if (!ch) { K.perfil(o, pts, x0 - m, x0 + m, 'x', cor); return; }
    K.perfil(o, pts, x0 - m + ch, x0 + m - ch, 'x', cor, cor, null, 0);
    for (var l = -1; l <= 1; l += 2) {
      for (i = 0; i < n; i++) {
        k = (i + 1) % n;
        var P = [x0 + l * (m - ch), pts[i * 2 + 1], pts[i * 2], x0 + l * (m - ch), pts[k * 2 + 1], pts[k * 2], x0 + l * m, L[k * 2 + 1], L[k * 2], x0 + l * m, L[i * 2 + 1], L[i * 2]];
        var h0 = o.h ? o.h.length : 0;
        K.face(o, P, 4, gasta && (pts[i * 2 + 1] + pts[k * 2 + 1]) / 2 > cy ? gasta : cor, x0, cy, cz);   // o uso gasta em cima, onde a mão e a roupa passam
        if (o.h) for (var hq = h0; hq < o.h.length; hq++) o.h[hq] += QUINA;
      }
      D.length = 0; for (i = 0; i < n; i++) D.push(x0 + l * m, L[i * 2 + 1], L[i * 2]);
      folha(o, D, cor, l, 0, 0);
    }
  }
  function cano(o, z0, z1, y, r, cor, lados) { cil(o, 0, y, z1, r, r, z0 - z1, lados || 7, cor, 'z', 1, 0, PRETO); }
  // Guarda-mato vazado (arco fino) e gatilho curvo no meio dele.
  function guarda(o, z0, z1, y, d) {
    var L = d ? [[0, y, z0, 0.0032], [0, y - 0.02, z0 + 0.001, 0.0032], [0, y - 0.029, z0 + 0.012, 0.0032], [0, y - 0.03, z1 - 0.014, 0.0032], [0, y - 0.016, z1 - 0.002, 0.0032]] : [[0, y, z0, 0.0036], [0, y - 0.029, z0 + 0.006, 0.0036], [0, y - 0.028, z1 - 0.004, 0.0036]];
    galho(o, L, d ? 5 : 3, ACO_ESCURO, { suave: 0.6 });
    var m = (z0 + z1) / 2 + 0.006;
    galho(o, d ? [[0, y, m, 0.0034], [0, y - 0.011, m - 0.001, 0.0028], [0, y - 0.021, m - 0.007, 0.0019]] : [[0, y, m, 0.003], [0, y - 0.02, m - 0.005, 0.002]], d ? 4 : 3, ACO_CLARO);
  }
  // Detalhes de superfície: folhas soltas meio milímetro acima da face lateral |x| = m. l: 1 direita, −1 esquerda.
  function placa(o, l, m, z0, y0, z1, y1, cor) { var x = l * (m + 0.0005); folha(o, [x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0], cor, l, 0, 0); }
  function pino(o, l, m, z, y, r, cor) {
    var P = [], F = [], i, x = l * (m + 0.0006), x2 = l * (m + 0.001);
    for (i = 0; i < 6; i++) P.push(x, y + Math.sin(i * 1.0472) * r, z + Math.cos(i * 1.0472) * r);
    folha(o, P, cor || ACO_CLARO, l, 0, 0);
    F.push(x2, y - r * 0.75, z - r * 0.12, x2, y - r * 0.75, z + r * 0.12, x2, y + r * 0.75, z + r * 0.12, x2, y + r * 0.75, z - r * 0.12);
    folha(o, F, PRETO, l, 0, 0);                        // fenda do parafuso
  }
  function risco(o, l, m, z0, y0, z1, y1, e, cor) {     // arranhão fino e claro
    var x = l * (m + 0.0004), dz = z1 - z0, dy = y1 - y0, c = Math.sqrt(dz * dz + dy * dy) || 1, nz = -dy / c * e, ny = dz / c * e;
    folha(o, [x, y0 - ny, z0 - nz, x, y1, z1, x, y0 + ny, z0 + nz], cor || GASTO, l, 0, 0);
  }
  function ranhuras(o, m, z0, passo, n, y0, y1, cor) { for (var i = 0; i < n; i++) for (var l = -1; l <= 1; l += 2) placa(o, l, m, z0 + i * passo, y0, z0 + i * passo + passo * 0.5, y1, cor || PRETO); }
  function veios(o, m, L, cor) { for (var i = 0; i < L.length; i++) for (var l = -1; l <= 1; l += 2) risco(o, l, m, L[i][0], L[i][1], L[i][2], L[i][3], L[i][4] || 0.0011, cor || NOGUEIRA_ESCURA); }
  // Alça de mira: dois dentes com vão no meio e um ponto claro em cada um. `y` = topo dos dentes = topo da massa.
  function alca(o, z, y0, y, vao, larg, d) {
    for (var l = -1; l <= 1; l += 2) {
      var a = l < 0 ? -vao / 2 - larg : vao / 2;
      cl(o, a, y0, z, a + larg, y, z + 0.007, ACO_ESCURO, d ? D_CANTO : D_CANTO - 32);
      if (d) cl(o, a + larg / 2 - 0.0009, y - 0.0042, z + 0.0065, a + larg / 2 + 0.0009, y - 0.0022, z + 0.0074, 0xd8d2b4, 16);
    }
    if (d) cl(o, -vao / 2, y0, z, vao / 2, y - 0.0065, z + 0.006, ACO_ESCURO, 4 + 16 + 32);
  }
  // Massa: poste com a face de trás clara, que é o que se lê contra o mato.
  function massa(o, z, y0, y, larg, cor) {
    cl(o, -larg / 2, y0, z - 0.008, larg / 2, y, z, ACO_ESCURO, D_CANTO - 16);
    cl(o, -larg / 2, y - 0.0045, z - 0.001, larg / 2, y, z, cor || 0xf0e2b0, 16); cl(o, -larg / 2, y0, z - 0.001, larg / 2, y - 0.0045, z, ACO_ESCURO, 16);
  }
  function capsulaEm(o, x, y, z, r, h, cor, eixo) { cil(o, x, y, z, r, r, h, 6, cor, eixo || 'z', 3); }
  // Coronha de madeira. De longe, a verdadeira. De perto ela cai depressa e sai por baixo da tela: a
  // verdadeira, encostada no rosto, taparia o centro da mira (é o que o olho deixa de ver).
  function coronha(o, d, longe, z0, y0, y1, m, cor) {
    if (!d) { talhe(o, longe, m, 0.005, cor); return; }
    var c = (y0 + y1) / 2, h = (y1 - y0) / 2;
    K.torno(o, 'z', 10, [[z0 - 0.002, 0, c, m, h, cor, 4.5], [z0 + 0.035, 0, c - 0.006, m, h, cor, 3.6], [z0 + 0.075, 0, c - 0.034, m * 0.86, h * 0.86, cor, 3], [z0 + 0.12, 0, c - 0.082, m * 0.7, h * 0.78, cor, 2.8], [z0 + 0.17, 0, c - 0.15, m * 0.58, h * 0.8, cor, 2.6]], { giro: Math.PI / 10, tampas: 2, suave: 0.75 });
    veios(o, m, [[z0 + 0.0, y0 + h * 0.9, z0 + 0.034, y0 + h * 0.6], [z0 + 0.0, y0 + h * 0.5, z0 + 0.03, y0 + h * 0.3]], NOGUEIRA_ESCURA);
  }

  // fazer(o, M, P, d): `o` corpo, `M` peça móvel, `P` o que se recarrega, `d` = de perto (com os detalhes).
  var ARMAS = {
    'pistola': {
      fazer: function (o, M, P, d) {
        var i, l;
        // ferrolho
        talhe(M, [-0.155, 0.007, -0.155, 0.031, -0.147, 0.04, 0.036, 0.04, 0.045, 0.031, 0.045, 0.007], 0.0145, 0.0042, ACO, 0, d ? 0x6d7578 : 0);
        massa(M, -0.14, 0.039, 0.049, 0.0032);
        alca(M, 0.029, 0.039, 0.049, 0.0066, 0.0045, d);
        // armação e cabo
        talhe(o, [-0.146, -0.011, -0.149, 0.007, 0.04, 0.007, 0.047, -0.002, 0.03, -0.014], 0.0122, d ? 0.002 : 0, ACO_ESCURO);
        talhe(o, [-0.02, -0.01, 0.026, -0.006, 0.056, -0.106, 0.016, -0.112], 0.0125, d ? 0.003 : 0.003, ACO_ESCURO);
        guarda(o, -0.072, -0.018, -0.012, d);
        if (d) {
          ranhuras(M, 0.0145, 0.008, 0.0052, 6, 0.0095, 0.0345);
          ranhuras(M, 0.0145, -0.142, 0.0052, 3, 0.0095, 0.0345);
          placa(M, 1, 0.0145, -0.078, 0.021, -0.032, 0.036, PRETO);             // janela de ejeção
          cl(M, -0.0065, 0.0398, -0.078, 0.0142, 0.0403, -0.032, PRETO, 4);
          for (l = -1; l <= 1; l += 2) { risco(M, l, 0.0145, -0.13, 0.031, -0.09, 0.0335, 0.0005); risco(M, l, 0.0145, -0.115, 0.012, -0.062, 0.0165, 0.0005); }
          risco(M, -1, 0.0145, -0.05, 0.026, -0.012, 0.0185, 0.0006); risco(M, -1, 0.0145, -0.144, 0.009, -0.05, 0.0085, 0.0007, 0x7b5a42);
          for (i = 0; i < 9; i++) placa(M, -1, 0.0145, -0.1 + i * 0.0045 + (i > 3 ? 0.004 : 0), 0.021, -0.1 + i * 0.0045 + (i > 3 ? 0.004 : 0) + 0.0022, 0.0245, 0x6d7578);   // número de série
          cil(M, 0, 0.0225, -0.1556, 0.0088, 0.0088, 0.001, 8, ACO_ESCURO, 'z', 1, 0, ACO_CLARO);
          cano(o, -0.03, -0.1575, 0.0225, 0.0066, ACO_CLARO, 8);                 // o cano fica quando o ferrolho recua
          cl(o, -0.008, 0.016, -0.075, 0.0125, 0.0375, -0.034, ACO_CLARO, 1 + 4);
          for (l = -1; l <= 1; l += 2) {                                          // placas de nogueira riscadas
            talhe(o, [-0.012, -0.018, 0.022, -0.015, 0.047, -0.1, 0.016, -0.105], 0.0018, 0.0014, NOGUEIRA, l * 0.0138, NOGUEIRA_CLARA);
            for (i = 0; i < 5; i++) risco(o, l, 0.0155, -0.003 + i * 0.0055, -0.034 - i * 0.012, 0.023 + i * 0.0035, -0.028 - i * 0.012, 0.0006, NOGUEIRA_ESCURA);
            pino(o, l, 0.0156, 0.011, -0.025, 0.0034); pino(o, l, 0.0156, 0.031, -0.092, 0.0034);
            pino(o, l, 0.0122, -0.055, -0.004, 0.0026); pino(o, l, 0.0122, 0.018, 0.0005, 0.0022);
          }
          cl(o, -0.0155, -0.001, 0.004, -0.012, 0.0055, 0.026, ACO_CLARO, 2 + 4 + 8 + 32);   // trava
          cl(o, -0.0155, 0.0005, -0.05, -0.012, 0.0048, -0.018, ACO, 2 + 4 + 8 + 16);         // retém do ferrolho
          cil(o, -0.0122, -0.023, -0.012, 0.0042, 0.0036, -0.004, 6, ACO_CLARO, 'x', 2);      // botão do pente
          K.barra(o, 0, 0.012, 0.046, 0, 0.03, 0.057, 0.006, 0.0065, ACO_CLARO); cil(o, -0.0045, 0.031, 0.056, 0.0048, 0.0048, 0.009, 6, ACO_ESCURO, 'x', 3);   // cão
          galho(o, [[0, 0.004, 0.045, 0.006], [0, -0.002, 0.058, 0.0045]], 5, ACO_ESCURO, { tampas: 2 });                                        // cauda de castor
        } else { K.barra(o, 0, 0.014, 0.043, 0, 0.032, 0.056, 0.007, 0.008, ACO_ESCURO); cl(o, 0.0146, 0.022, -0.075, 0.0152, 0.036, -0.03, PRETO, 1); }
        // pente
        if (d) {
          talhe(P, [-0.0135, -0.016, 0.0195, -0.013, 0.0475, -0.108, 0.0165, -0.113], 0.0095, 0.0015, ACO_ESCURO);
          talhe(P, [0.008, -0.1125, 0.0555, -0.1065, 0.0565, -0.1125, 0.01, -0.12], 0.0135, 0.0018, PLASTICO);
          for (i = 0; i < 4; i++) cil(P, 0.0097, -0.036 - i * 0.017, 0.012 + i * 0.0048, 0.0016, 0.0016, 0.0002, 5, LATAO, 'x', 2);
          capsulaEm(P, 0, -0.012, -0.011, 0.0045, 0.014, LATAO); cil(P, 0, -0.012, -0.02, 0.0012, 0.0042, 0.009, 6, 0x9a5f3c, 'z', 0);
        }
      },
      tipo: 'curta', cano: [0, 0.0225, -0.16], apoio: [0, 0, 0], mira: 0.049, comprimento: 0.21, ejeta: [0.014, 0.03, -0.05], pente: [0.03, -0.1, 0.03], segura: [0, 0.03, 0.02], movel: { curso: 0.036 },
    },
    'revolver': {
      fazer: function (o, M, P, d) {
        var i, l, a;
        cano(o, -0.055, -0.205, 0.028, 0.0095, ACO, d ? 10 : 7);
        talhe(o, [-0.2, 0.006, -0.202, 0.0185, -0.055, 0.02, -0.055, 0.002], 0.0065, d ? 0.0018 : 0, ACO, 0, d ? 0x687073 : 0);
        massa(o, -0.186, 0.036, 0.049, 0.003, 0xd8663a);
        cl(o, -0.0075, 0.0385, -0.06, 0.0075, 0.0435, 0.004, ACO, d ? 63 : D_CANTO); if (d) cl(o, -0.007, -0.008, -0.058, 0.007, -0.002, 0.0, ACO);
        talhe(o, [-0.011, -0.012, -0.011, 0.042, 0.012, 0.042, 0.03, 0.022, 0.027, -0.012], 0.0095, 0.002, ACO, 0, d ? 0x6d7578 : 0);
        alca(o, -0.002, 0.042, 0.049, 0.0062, 0.004, d);
        talhe(o, [-0.006, -0.01, 0.027, -0.006, 0.046, -0.06, 0.014, -0.066], 0.013, 0.004, NOGUEIRA);
        talhe(o, [0.014, -0.066, 0.046, -0.06, 0.07, -0.102, 0.034, -0.114], 0.0145, 0.005, NOGUEIRA);
        guarda(o, -0.052, -0.002, -0.006, d);
        K.barra(o, 0, 0.02, 0.022, 0, 0.039, 0.036, 0.006, 0.008, ACO_ESCURO);
        // tambor: canelado, com 6 câmaras
        cil(M, 0, 0.018, -0.0555, 0.0195, 0.0205, 0.0435, d ? 12 : 7, ACO, 'z', 3, 0.26, ACO_ESCURO);
        if (d) {
          for (i = 0; i < 6; i++) {
            a = 0.26 + 0.52 + i * Math.PI / 3; var ca = Math.cos(a), sa = Math.sin(a), r = 0.0201;
            folha(M, [ca * r - sa * 0.0036, 0.018 + sa * r + ca * 0.0036, -0.0552, ca * r + sa * 0.0036, 0.018 + sa * r - ca * 0.0036, -0.0552, ca * (r + 0.0006), 0.018 + sa * (r + 0.0006), -0.026], PRETO, ca, sa, 0);
            a -= 0.52; cil(M, Math.cos(a) * 0.0125, 0.018 + Math.sin(a) * 0.0125, -0.0561, 0.0046, 0.0046, 0.0004, 6, PRETO, 'z', 1);
            cil(M, Math.cos(a) * 0.0125, 0.018 + Math.sin(a) * 0.0125, -0.0122, 0.0046, 0.0046, 0.00001, 6, PRETO, 'z', 2);
          }
          cil(M, 0, 0.018, -0.085, 0.0032, 0.0032, 0.03, 6, ACO_CLARO, 'z', 1);                        // haste do extrator
          K.barra(M, -0.004, 0.012, -0.0575, -0.006, -0.004, -0.0575, 0.008, 0.005, ACO);              // braço do tambor
          cl(o, -0.0022, 0.0372, -0.185, 0.0022, 0.0395, -0.06, ACO_ESCURO, 1 + 2 + 4);
          for (i = 0; i < 5; i++) cl(o, -0.003, 0.0393, -0.168 + i * 0.02, 0.003, 0.0401, -0.158 + i * 0.02, PRETO, 4);
          for (l = -1; l <= 1; l += 2) {
            pino(o, l, 0.0095, 0.012, 0.032, 0.0028); pino(o, l, 0.0095, 0.006, 0.002, 0.0028); pino(o, l, 0.0132, 0.022, -0.045, 0.0042, LATAO);
            for (i = 0; i < 5; i++) risco(o, l, 0.013, -0.001 + i * 0.004, -0.02 - i * 0.008, 0.026 + i * 0.002, -0.016 - i * 0.008, 0.0006, NOGUEIRA_ESCURA);
            risco(o, l, 0.0145, 0.03, -0.074, 0.056, -0.1, 0.0009, NOGUEIRA_ESCURA); risco(o, l, 0.0065, -0.18, 0.011, -0.09, 0.015, 0.0006); risco(o, l, 0.0095, -0.006, 0.037, 0.012, 0.024, 0.0006);
          }
          cl(o, -0.013, 0.008, 0.002, -0.0095, 0.018, 0.018, ACO_CLARO, 2 + 4 + 8 + 16 + 32);          // solta o tambor
          cil(o, 0, -0.112, 0.052, 0.006, 0.006, -0.006, 6, ACO_CLARO, 'y', 2);
          for (i = 0; i < 6; i++) {                                                                       // seis cartuchos juntos, para a mão trazer
            a = 0.26 + i * Math.PI / 3; var x = Math.cos(a) * 0.0125, y = 0.018 + Math.sin(a) * 0.0125;
            cil(P, x, y, -0.046, 0.0043, 0.0043, 0.034, 5, LATAO, 'z', 0); cil(P, x, y, -0.012, 0.0052, 0.0052, 0.0016, 5, 0xd0ab58, 'z', 2); cil(P, x, y, -0.054, 0.0018, 0.0042, 0.008, 5, 0x6d6a66, 'z', 1);
          }
          cil(P, 0, 0.018, -0.0103, 0.017, 0.017, 0.006, 8, PLASTICO, 'z', 2); cil(P, 0, 0.018, -0.0043, 0.008, 0.007, 0.012, 6, ACO_CLARO, 'z', 2);
        } else for (i = 0; i < 6; i++) { a = 0.26 + i * Math.PI / 3; cil(M, Math.cos(a) * 0.0125, 0.018 + Math.sin(a) * 0.0125, -0.0575, 0.0042, 0.0042, 0.002, 3, PRETO, 'z', 1); }
      },
      tipo: 'curta', cano: [0, 0.028, -0.206], apoio: [0, 0, 0], mira: 0.049, comprimento: 0.28, ejeta: [-0.05, 0.0, -0.02], pente: [0, 0.018, -0.005], segura: [-0.03, 0.02, -0.03], movel: { curso: 0, pivo: [-0.006, -0.006, 0], eixo: 'z', giro: 1.45, miolo: [0, 0.018] },
    },
    'escopeta': {
      fazer: function (o, M, P, d) {
        var i, l;
        talhe(o, [0.045, 0.0, 0.045, 0.036, 0.11, 0.03, 0.12, -0.034, 0.075, -0.03], 0.0195, d ? 0.005 : 0, NOGUEIRA);
        if (d) coronha(o, 1, null, 0.105, -0.034, 0.03, 0.0205, NOGUEIRA);
        else { talhe(o, [0.11, -0.036, 0.11, 0.03, 0.365, 0.012, 0.37, -0.115], 0.021, 0.007, NOGUEIRA); talhe(o, [0.365, 0.013, 0.37, -0.117, 0.385, -0.117, 0.38, 0.013], 0.021, 0, PLASTICO); }
        talhe(o, [0.005, -0.015, 0.05, 0.004, 0.085, -0.055, 0.04, -0.075], 0.0165, d ? 0.004 : 0, NOGUEIRA);
        talhe(o, [-0.2, -0.014, -0.205, 0.03, -0.19, 0.042, 0.035, 0.042, 0.06, 0.028, 0.055, -0.008, 0.02, -0.014], 0.021, 0.0045, ACO, 0, d ? GASTO : 0);
        cano(o, -0.19, -0.76, 0.028, 0.0125, ACO, d ? 10 : 7); cano(o, -0.19, -0.66, -0.002, 0.0115, ACO_ESCURO, d ? 8 : 6);
        cl(o, -0.014, -0.012, -0.675, 0.014, 0.036, -0.655, ACO_ESCURO); guarda(o, -0.062, 0.006, -0.014, d);
        massa(o, -0.745, 0.038, 0.052, 0.0036, 0xf4e6ae); alca(o, -0.012, 0.0415, 0.052, 0.0085, 0.0042, d);
        // bomba de madeira canelada
        K.torno(M, 'z', d ? 10 : 7, [[-0.525, 0, -0.003, 0.019, 0.019, NOGUEIRA_ESCURA, 2.6], [-0.51, 0, -0.003, 0.0255, 0.0245, NOGUEIRA, 2.6], [-0.335, 0, -0.003, 0.0255, 0.0245, NOGUEIRA, 2.6], [-0.32, 0, -0.003, 0.02, 0.02, NOGUEIRA_ESCURA, 2.6]], { giro: d ? Math.PI / 10 : Math.PI / 7, tampas: d ? 3 : 0 });
        if (d) {
          for (i = 0; i < 7; i++) K.torno(M, 'z', 10, [[-0.492 + i * 0.022, 0, -0.003, 0.0258, 0.0248, NOGUEIRA_ESCURA, 2.6], [-0.484 + i * 0.022, 0, -0.003, 0.0258, 0.0248, NOGUEIRA_ESCURA, 2.6]], { giro: Math.PI / 10, tampas: 0, arco: i % 2 ? [6, 10] : [5, 10] });
          for (l = -1; l <= 1; l += 2) cl(M, l * 0.0135 - 0.0015, -0.008, -0.325, l * 0.0135 + 0.0015, 0.002, -0.17, ACO_CLARO, 1 + 2 + 4 + 8);   // hastes da bomba
          placa(o, 1, 0.021, -0.15, 0.006, -0.066, 0.031, PRETO); placa(o, 1, 0.0214, -0.138, 0.0115, -0.07, 0.0265, ACO_CLARO); risco(o, 1, 0.0218, -0.132, 0.016, -0.078, 0.0225, 0.0005, ACO_ESCURO);   // janela com o ferrolho dentro
          cl(o, -0.012, -0.0147, -0.17, 0.012, -0.0141, -0.075, PRETO, 8);                                          // boca de carregar, por baixo
          for (l = -1; l <= 1; l += 2) {
            pino(o, l, 0.021, -0.02, 0.0, 0.0036); pino(o, l, 0.021, 0.024, 0.0, 0.0036); pino(o, l, 0.021, -0.182, 0.006, 0.0036);
            risco(o, l, 0.021, -0.176, 0.034, -0.08, 0.0345, 0.0006); risco(o, l, 0.021, -0.045, 0.03, 0.02, 0.0225, 0.0007); risco(o, l, 0.021, -0.06, -0.004, 0.0, -0.0075, 0.0007, 0x7b5a42);
          }
          placa(o, -1, 0.021, -0.15, 0.009, -0.06, 0.0105, 0x6d7578); placa(o, -1, 0.021, -0.15, 0.0295, -0.06, 0.031, 0x6d7578);
          for (i = 0; i < 6; i++) cl(o, -0.003, 0.0398, -0.69 + i * 0.08, 0.003, 0.0424, -0.665 + i * 0.08, ACO_ESCURO, 1 + 2 + 4 + 16);   // fita ventilada
          cil(o, 0.012, -0.0148, -0.005, 0.0036, 0.0036, 0.0125, 6, 0x8e4a40, 'x', 2);                               // trava
          // porta-cartuchos do lado esquerdo: a chapa, a cinta de lona e quatro à mão
          cl(o, -0.0238, 0.004, -0.158, -0.021, 0.024, -0.052, PLASTICO, 2 + 4 + 8 + 16 + 32);
          for (i = 0; i < 4; i++) { var zc = -0.142 + i * 0.0265; cil(o, -0.0325, -0.022, zc, 0.0092, 0.0092, 0.052, 8, CARTUCHO, 'y', 0); cil(o, -0.0325, 0.03, zc, 0.0098, 0.0098, 0.013, 8, LATAO, 'y', 2); cil(o, -0.0325, 0.0431, zc, 0.0034, 0.0034, 0.0004, 6, ACO_ESCURO, 'y', 2); }
          cl(o, -0.0428, 0.006, -0.158, -0.0226, 0.018, -0.052, 0x3f4230, 2 + 16 + 32 + 4);
          for (i = 0; i < 2; i++) cil(o, 0, -0.002, -0.652 - i * 0.012, 0.0132, 0.0132, 0.005, 8, ACO_CLARO, 'z', 3);
          // um cartucho de 12
          cil(P, 0, -0.035, -0.128, 0.0098, 0.0098, 0.046, 8, CARTUCHO, 'z', 1, 0, 0x6c2c22); cil(P, 0, -0.035, -0.082, 0.0106, 0.0106, 0.013, 8, LATAO, 'z', 3);
        } else cl(o, 0.0212, 0.008, -0.15, 0.022, 0.032, -0.07, PRETO, 1);
      },
      tipo: 'longa', cano: [0, 0.028, -0.765], apoio: [0, -0.005, -0.42], mira: 0.052, comprimento: 1.14, ejeta: [0.022, 0.02, -0.1], pente: [0, -0.035, -0.1], segura: [0, -0.005, -0.42], movel: { curso: 0.1 },
    },
    'submetralhadora': {
      fazer: function (o, M, P, d) {
        var i, l;
        talhe(o, [-0.235, -0.004, -0.24, 0.03, -0.225, 0.043, 0.075, 0.043, 0.088, 0.034, 0.088, -0.004], 0.02, 0.005, ACO, 0, d ? 0x737b7e : 0);
        talhe(o, [-0.02, -0.004, 0.028, -0.004, 0.05, -0.105, 0.006, -0.11], 0.0145, 0.004, PLASTICO);
        talhe(o, [-0.158, -0.004, -0.158, -0.035, -0.1, -0.035, -0.1, -0.004], 0.0155, d ? 0.0025 : 0, ACO, 0, d ? 0x737b7e : 0);
        K.torno(o, 'z', 8, [[-0.36, 0, 0.022, 0.016, 0.016, ACO_ESCURO, 2], [-0.235, 0, 0.022, 0.0175, 0.0175, ACO_ESCURO, 2]], { giro: 0.39, tampas: 1 });
        cano(o, -0.355, -0.4, 0.022, 0.009, ACO_CLARO, d ? 8 : 6);
        for (l = -1; l <= 1; l += 2) {
          for (i = 0; i < 3; i++) if (d || l > 0) cl(o, l * 0.0158 - 0.0014, 0.018, -0.345 + i * 0.036, l * 0.0158 + 0.0014, 0.027, -0.325 + i * 0.036, PRETO, l > 0 ? 1 : 2);
          // coronha de arame; de perto ela mergulha para fora da tela
          galho(o, d ? [[l * 0.016, 0.02, 0.085, 0.0042], [l * 0.0165, 0.004, 0.115, 0.0042], [l * 0.018, -0.13, 0.25, 0.0042]] : [[l * 0.016, 0.03, 0.09, 0.0045], [l * 0.016, 0.026, 0.29, 0.0045], [l * 0.016, -0.075, 0.3, 0.0045]], d ? 5 : 3, ACO_CLARO, { suave: 0.8 });
        }
        if (!d) cl(o, -0.02, -0.085, 0.293, 0.02, -0.07, 0.307, ACO_ESCURO);
        guarda(o, -0.07, -0.016, -0.004, d);
        massa(o, -0.222, 0.042, 0.058, 0.0032); alca(o, 0.052, 0.042, 0.058, 0.0074, 0.0045, d);
        cl(M, 0.018, 0.0215, -0.16, 0.0365, 0.0285, -0.151, ACO_CLARO); if (d) cil(M, 0.0345, 0.025, -0.1555, 0.0062, 0.0062, 0.012, 7, ACO_CLARO, 'x', 3);
        if (d) {
          placa(M, 1, 0.0206, -0.165, 0.017, -0.105, 0.033, ACO_CLARO);                             // bloco do ferrolho na janela
          placa(o, 1, 0.02, -0.17, 0.0145, -0.028, 0.0355, PRETO);                                 // janela e trilho da alavanca
          for (l = -1; l <= 1; l += 2) {
            cl(o, l * 0.009 - 0.0012, 0.042, -0.232, l * 0.009 + 0.0012, 0.0575, -0.216, ACO_ESCURO, D_CANTO);           // orelhas da massa
            pino(o, l, 0.02, -0.085, 0.004, 0.0032); pino(o, l, 0.02, 0.03, 0.004, 0.0032); pino(o, l, 0.02, 0.075, 0.022, 0.003); pino(o, l, 0.0155, -0.129, -0.02, 0.0028);
            for (i = 0; i < 6; i++) placa(o, l, 0.0145, 0.002 + i * 0.0034, -0.03 - i * 0.0115, 0.031 + i * 0.0025, -0.0275 - i * 0.0115, PRETO);
            risco(o, l, 0.02, -0.22, 0.034, -0.176, 0.0365, 0.0007); risco(o, l, 0.02, 0.0, 0.034, 0.066, 0.0285, 0.0007); risco(o, l, 0.02, -0.06, 0.006, 0.0, 0.011, 0.0006); risco(o, l, 0.02, -0.21, 0.0, -0.17, 0.007, 0.001, 0x7b5a42);
          }
          placa(o, -1, 0.02, -0.2, 0.017, -0.02, 0.0185, ACO_ESCURO); placa(o, -1, 0.02, -0.2, 0.028, -0.02, 0.0295, ACO_ESCURO);          // nervuras da estampa
          cl(o, -0.0235, 0.002, -0.002, -0.0195, 0.0065, 0.018, ACO_CLARO, 2 + 4 + 8 + 32 + 16);
          galho(o, [[0, 0.0385, 0.0885, 0.0032], [0, 0.031, 0.0995, 0.0032], [0, 0.0185, 0.0885, 0.0032]], 4, ACO_CLARO);                      // zarelho
          for (i = 0; i < 6; i++) cil(o, 0, 0.022, -0.396 + i * 0.0068, 0.0102, 0.0102, 0.003, 8, ACO_ESCURO, 'z', 3);
        }
        talhe(P, [-0.151, -0.012, -0.107, -0.012, -0.111, -0.185, -0.152, -0.185], 0.0115, d ? 0.0022 : 0, ACO_ESCURO, 0, d ? ACO : 0);
        if (d) {
          talhe(P, [-0.1555, -0.182, -0.107, -0.182, -0.107, -0.19, -0.1555, -0.19], 0.0135, 0.0015, ACO);
          for (l = -1; l <= 1; l += 2) for (i = 0; i < 2; i++) placa(P, l, 0.0115, -0.143 + i * 0.016, -0.17, -0.1395 + i * 0.016, -0.045, PRETO);
          for (i = 0; i < 4; i++) cil(P, 0.0117, -0.062 - i * 0.03, -0.1165, 0.0024, 0.0024, 0.0002, 5, LATAO, 'x', 2);
          capsulaEm(P, 0, -0.008, -0.143, 0.0048, 0.026, LATAO);
        }
      },
      tipo: 'longa', cano: [0, 0.022, -0.405], apoio: [0, 0.0, -0.28], mira: 0.058, comprimento: 0.71, ejeta: [0.021, 0.026, -0.12], pente: [0, -0.15, -0.13], segura: [0.04, 0.025, -0.155], movel: { curso: 0.075 },
    },
    'fuzil': {
      fazer: function (o, M, P, d) {
        var i, l;
        if (d) coronha(o, 1, null, 0.07, 0.002, 0.034, 0.0185, NOGUEIRA);
        else { talhe(o, [0.075, 0.004, 0.075, 0.036, 0.34, 0.022, 0.345, -0.1, 0.3, -0.098], 0.019, 0.006, NOGUEIRA); talhe(o, [0.34, 0.023, 0.345, -0.102, 0.356, -0.102, 0.352, 0.023], 0.0195, 0, ACO_ESCURO); }
        talhe(o, d ? [-0.25, -0.012, -0.255, 0.028, -0.24, 0.042, 0.05, 0.042, 0.08, 0.03, 0.078, -0.004, 0.03, -0.012] : [-0.25, -0.012, -0.25, 0.042, 0.05, 0.042, 0.08, 0.03, 0.078, -0.012], 0.0195, 0.004, ACO, 0, d ? 0x7b8386 : 0);
        talhe(o, [-0.02, -0.01, 0.028, -0.008, 0.056, -0.1, 0.012, -0.108], 0.0145, 0.004, NOGUEIRA_ESCURA);
        talhe(o, [-0.5, -0.004, -0.505, 0.022, -0.49, 0.036, -0.25, 0.039, -0.25, -0.012], 0.0215, 0.006, NOGUEIRA, 0, d ? NOGUEIRA_CLARA : 0);
        cano(o, -0.5, -0.76, 0.016, 0.0095, ACO, d ? 9 : 6);
        K.torno(o, 'z', d ? 8 : 4, [[-0.815, 0, 0.016, 0.0125, 0.0125, ACO_ESCURO, 2], [-0.755, 0, 0.016, 0.0135, 0.0135, ACO_ESCURO, 2]], { tampas: 3 });
        massa(o, -0.7, 0.02, 0.06, 0.0034); alca(o, -0.03, 0.041, 0.06, 0.0078, 0.0045, d);
        guarda(o, -0.078, -0.018, -0.012, d);
        cl(M, 0.0185, 0.0235, -0.075, 0.037, 0.0325, -0.064, ACO_CLARO);
        if (d) {
          cil(M, 0.034, 0.028, -0.0695, 0.0068, 0.0062, 0.0125, 7, ACO_CLARO, 'x', 3);
          placa(M, 1, 0.0201, -0.168, 0.0165, -0.075, 0.0335, ACO_CLARO); risco(M, 1, 0.0205, -0.16, 0.02, -0.09, 0.0285, 0.0006, ACO_ESCURO);
          placa(o, 1, 0.0195, -0.172, 0.0135, -0.01, 0.0355, PRETO);
          for (i = 0; i < 7; i++) for (l = -1; l <= 1; l += 2) placa(o, l, 0.0215, -0.47 + i * 0.028, 0.006, -0.458 + i * 0.028, 0.0135, PRETO);                 // respiros da telha
          cil(o, 0, 0.0415, -0.5, 0.0078, 0.0078, 0.15, 7, ACO_ESCURO, 'z', 1);                                                                                         // tubo de gases
          for (l = -1; l <= 1; l += 2) {
            cl(o, l * 0.0105 - 0.0013, 0.022, -0.712, l * 0.0105 + 0.0013, 0.0565, -0.697, ACO_ESCURO, D_CANTO);
            pino(o, l, 0.0195, -0.205, 0.002, 0.0034); pino(o, l, 0.0195, -0.03, -0.004, 0.0034); pino(o, l, 0.0195, 0.03, 0.002, 0.0034); pino(o, l, 0.0147, 0.012, -0.035, 0.0038, LATAO);
            risco(o, l, 0.0195, -0.24, 0.0365, -0.18, 0.033, 0.0008); risco(o, l, 0.0195, -0.005, 0.0355, 0.06, 0.0255, 0.0008); risco(o, l, 0.0195, -0.15, -0.0065, -0.09, -0.001, 0.0006); risco(o, l, 0.0195, -0.235, 0.004, -0.21, 0.02, 0.0011, 0x7b5a42);
            for (i = 0; i < 5; i++) risco(o, l, 0.0145, 0.0 + i * 0.006, -0.03 - i * 0.013, 0.03 + i * 0.003, -0.026 - i * 0.013, 0.0007, PRETO);
          }
          veios(o, 0.0215, [[-0.49, 0.0, -0.3, -0.004], [-0.48, 0.019, -0.27, 0.024], [-0.4, 0.0265, -0.26, 0.029]], NOGUEIRA_ESCURA);
          cl(o, -0.0225, 0.004, 0.002, -0.0192, 0.009, 0.03, ACO_CLARO, 2 + 4 + 8 + 16 + 32);                                                                          // seletor
          placa(o, -1, 0.0195, -0.2, 0.0145, -0.04, 0.016, ACO_ESCURO); placa(o, -1, 0.0195, -0.2, 0.0275, -0.04, 0.029, ACO_ESCURO);
          cl(o, -0.013, 0.0415, -0.235, 0.013, 0.0455, -0.05, ACO_ESCURO, D_CANTO); for (i = 0; i < 6; i++) cl(o, -0.0131, 0.0454, -0.225 + i * 0.029, 0.0131, 0.0461, -0.212 + i * 0.029, ACO, 4);   // tampa nervurada
          for (i = 0; i < 3; i++) for (l = -1; l <= 1; l += 2) placa(o, l, 0.0119, -0.805 + i * 0.015, 0.011, -0.796 + i * 0.015, 0.021, PRETO);
          galho(o, [[0.0, -0.004, -0.46, 0.0028], [0, -0.02, -0.468, 0.0028], [0, -0.02, -0.492, 0.0028], [0, -0.003, -0.496, 0.0028]], 4, ACO_CLARO);                        // zarelho
          galho(o, [[0.0, 0.016, -0.53, 0.0125], [0, 0.016, -0.52, 0.0125]], 7, FITA, { tampas: 3 });
        } else cl(o, 0.0195, 0.014, -0.17, 0.0205, 0.034, -0.08, PRETO, 1);
        talhe(P, [-0.155, -0.004, -0.085, -0.004, -0.1, -0.1, -0.165, -0.09], 0.0125, d ? 0.0025 : 0, ACO_ESCURO, 0, d ? ACO : 0);
        talhe(P, [-0.165, -0.09, -0.1, -0.1, -0.13, -0.175, -0.19, -0.155], 0.0125, d ? 0.0025 : 0, ACO_ESCURO, 0, d ? ACO : 0);
        if (d) {
          for (l = -1; l <= 1; l += 2) for (i = 0; i < 2; i++) { K.face(P, [l * 0.013, -0.03, -0.142 + i * 0.022, l * 0.013, -0.03, -0.137 + i * 0.022, l * 0.013, -0.092, -0.143 + i * 0.021, l * 0.013, -0.092, -0.148 + i * 0.021], 4, PRETO, 0, -0.06, -0.13); K.face(P, [l * 0.013, -0.096, -0.149 + i * 0.021, l * 0.013, -0.096, -0.144 + i * 0.021, l * 0.013, -0.15, -0.166 + i * 0.02, l * 0.013, -0.15, -0.171 + i * 0.02], 4, PRETO, 0, -0.12, -0.15); }
          talhe(P, [-0.193, -0.153, -0.127, -0.174, -0.129, -0.181, -0.195, -0.16], 0.014, 0.0015, ACO); capsulaEm(P, 0, 0.0, -0.132, 0.0052, 0.036, LATAO); cil(P, 0, 0.0, -0.15, 0.001, 0.0042, 0.018, 6, 0x9a5f3c, 'z', 0);
        }
      },
      tipo: 'longa', cano: [0, 0.016, -0.818], apoio: [0, 0.004, -0.37], mira: 0.06, comprimento: 1.17, ejeta: [0.022, 0.026, -0.11], pente: [0, -0.12, -0.14], segura: [0.04, 0.028, -0.07], movel: { curso: 0.07 },
    },
    'rifle-de-caca': {
      fazer: function (o, M, P, d) {
        var i, l;
        talhe(o, [0.0, -0.022, 0.0, 0.022, 0.11, 0.022, 0.115, -0.05, 0.05, -0.05], 0.0175, 0.006, NOGUEIRA);
        if (d) coronha(o, 1, null, 0.1, -0.045, 0.022, 0.0185, NOGUEIRA);
        else { talhe(o, [0.115, -0.05, 0.11, 0.022, 0.2, 0.036, 0.375, 0.022, 0.38, -0.1], 0.0195, 0.007, NOGUEIRA); talhe(o, [0.375, 0.023, 0.38, -0.102, 0.393, -0.1, 0.388, 0.022], 0.0195, 0, 0x5a2f22); }
        talhe(o, [-0.58, 0.004, -0.585, 0.016, -0.2, 0.022, 0.0, 0.02, 0.0, -0.022, -0.2, -0.02], 0.0185, 0.0065, NOGUEIRA, 0, d ? NOGUEIRA_CLARA : 0);
        if (d) { cil(o, 0, 0.032, -0.19, 0.0145, 0.0145, 0.075, 9, ACO, 'z', 3); cil(o, 0, 0.032, -0.055, 0.0145, 0.0145, 0.05, 9, ACO, 'z', 3); } else cil(o, 0, 0.032, -0.19, 0.0145, 0.0145, 0.185, 5, ACO, 'z', 3);
        cil(o, 0, 0.03, -0.87, 0.0085, 0.012, 0.69, d ? 9 : 5, ACO, 'z', 1, 0, PRETO);
        // luneta com anéis, botões de ajuste e vidro
        var LU = [[-0.235, 0, 0.073, 0.0185, 0.0185, ACO_ESCURO, 2], [-0.19, 0, 0.073, 0.0185, 0.0185, ACO_ESCURO, 2], [-0.17, 0, 0.073, 0.0115, 0.0115, ACO_ESCURO, 2], [0.0, 0, 0.073, 0.0115, 0.0115, ACO_ESCURO, 2], [0.02, 0, 0.073, 0.0155, 0.0155, ACO_ESCURO, 2], [0.06, 0, 0.073, 0.0155, 0.0155, ACO_ESCURO, 2]];
        K.torno(o, 'z', d ? 9 : 5, d ? LU : [LU[0], LU[2], LU[3], LU[5]], { tampas: 0 });
        if (d) { cil(o, 0, 0.073, -0.2345, 0.0165, 0.0165, 0.001, 9, COR.vidroClaro, 'z', 1); cil(o, 0, 0.073, 0.059, 0.0135, 0.0135, 0.0008, 9, COR.vidro, 'z', 2); } else { cil(o, 0, 0.073, -0.2345, 0.0165, 0.0165, 0.0001, 3, COR.vidroClaro, 'z', 1); }
        cl(o, -0.006, 0.044, -0.15, 0.006, 0.064, -0.135, ACO_ESCURO, D_CANTO - 4); cl(o, -0.006, 0.044, -0.04, 0.006, 0.064, -0.025, ACO_ESCURO, D_CANTO - 4);
        guarda(o, -0.06, 0.004, -0.021, d);
        // ferrolho: corpo polido, alavanca para o lado e a bola
        if (d) cil(M, 0, 0.032, -0.115, 0.0092, 0.0092, 0.145, 8, 0x9da4a5, 'z', 3);
        galho(M, d ? [[0.006, 0.034, 0.012, 0.0052], [0.022, 0.03, 0.014, 0.0045], [0.038, 0.016, 0.018, 0.004], [0.043, 0.006, 0.02, 0.0045]] : [[0.006, 0.034, 0.012, 0.0045], [0.036, 0.018, 0.016, 0.004]], d ? 6 : 4, ACO_CLARO, { suave: 0.8, tampas: 2 });
        if (d) K.torno(M, 'y', 7, [[-0.011, 0.045, 0.021, 0.0045, 0.0045, ACO_CLARO, 2], [-0.006, 0.0445, 0.021, 0.0085, 0.0085, ACO_CLARO, 2], [0.002, 0.044, 0.0205, 0.0085, 0.0085, ACO_CLARO, 2], [0.008, 0.0435, 0.02, 0.0045, 0.0045, ACO_CLARO, 2]], { suave: 1.2 });
        if (d) {
          cil(M, 0, 0.032, 0.03, 0.0098, 0.0075, 0.016, 8, ACO_ESCURO, 'z', 2);
          cl(o, -0.0125, 0.0235, -0.115, 0.0125, 0.0245, -0.055, PRETO, 4);                          // câmara aberta sob o ferrolho
          for (l = -1; l <= 1; l += 2) cl(o, l * 0.0128 - 0.0016, 0.0215, -0.115, l * 0.0128 + 0.0016, 0.0285, -0.055, ACO, 1 + 2 + 4);
          for (i = 0; i < 2; i++) { var za = i ? -0.146 : -0.036; K.torno(o, 'z', 8, [[za, 0, 0.073, 0.0145, 0.0145, ACO, 2], [za + 0.0095, 0, 0.073, 0.0145, 0.0145, ACO, 2]], { tampas: 3 }); for (l = -1; l <= 1; l += 2) pino(o, l, 0.0146, za + 0.005, 0.0735, 0.0028); }
          cil(o, 0, 0.083, -0.09, 0.0085, 0.008, 0.013, 8, ACO_ESCURO, 'y', 2, 0, ACO); cil(o, 0.01, 0.073, -0.0835, 0.0085, 0.008, 0.013, 8, ACO_ESCURO, 'x', 2, 0, ACO);
          for (i = 0; i < 6; i++) { var q = i * 1.047; cl(o, Math.cos(q) * 0.0157 - 0.0012, 0.073 + Math.sin(q) * 0.0157 - 0.0012, 0.034, Math.cos(q) * 0.0157 + 0.0012, 0.073 + Math.sin(q) * 0.0157 + 0.0012, 0.05, ACO, 1 + 2 + 4 + 16); }
          veios(o, 0.0185, [[-0.56, 0.012, -0.3, 0.004], [-0.42, 0.006, -0.12, -0.008], [-0.3, 0.0135, -0.06, 0.012], [-0.17, -0.006, -0.01, -0.012]], NOGUEIRA_ESCURA);
          for (l = -1; l <= 1; l += 2) { for (i = 0; i < 6; i++) { risco(o, l, 0.0175, 0.034 + i * 0.008, -0.04, 0.052 + i * 0.008, -0.01, 0.0006, NOGUEIRA_ESCURA); risco(o, l, 0.0175, 0.052 + i * 0.008, -0.04, 0.034 + i * 0.008, -0.01, 0.0006, NOGUEIRA_ESCURA); } pino(o, l, 0.0185, -0.13, -0.006, 0.0036); }
          risco(o, 1, 0.0185, -0.24, 0.0, -0.2, 0.012, 0.0009, 0xa98660); risco(o, -1, 0.0185, -0.34, 0.012, -0.29, 0.002, 0.0009, 0xa98660);
          galho(o, [[0, -0.008, -0.5, 0.0026], [0, -0.023, -0.505, 0.0026], [0, -0.023, -0.53, 0.0026], [0, -0.004, -0.535, 0.0026]], 4, ACO_CLARO);
          cl(o, -0.0145, 0.027, 0.002, -0.0105, 0.033, 0.016, ACO_CLARO, 2 + 4 + 8 + 16 + 32);
          galho(o, [[-0.0185, 0.0, 0.06, 0.0205], [-0.0, 0.002, 0.06, 0.0]], 3, NOGUEIRA);
          for (i = 0; i < 5; i++) { capsulaEm(P, 0, 0.05 + i * 0.011, -0.103, 0.0055, 0.04, LATAO); cil(P, 0, 0.05 + i * 0.011, -0.119, 0.0011, 0.0045, 0.016, 5, 0x9a5f3c, 'z', 0); }   // clipe com cinco
          cl(P, -0.0045, 0.043, -0.066, 0.0045, 0.101, -0.0615, ACO_CLARO);
        }
      },
      tipo: 'longa', cano: [0, 0.03, -0.875], apoio: [0, -0.002, -0.34], mira: 0.073, comprimento: 1.27, luneta: true, ejeta: [0.012, 0.036, -0.085], pente: [0, 0.075, -0.08], segura: [0.044, 0.0, 0.021], movel: { curso: 0.085, pivo: [0, 0.032, 0], eixo: 'z', giro: 1.05 },
    },
    'besta': {
      fazer: function (o, M, P, d) {
        var i, s, l;
        if (d) { talhe(o, [0.03, -0.012, 0.03, 0.026, 0.11, 0.022, 0.12, -0.028], 0.0185, 0.005, NOGUEIRA); coronha(o, 1, null, 0.1, -0.026, 0.022, 0.0188, NOGUEIRA); }
        else talhe(o, [0.03, -0.012, 0.03, 0.026, 0.32, 0.02, 0.325, -0.09, 0.14, -0.03], 0.0185, 0.006, NOGUEIRA);
        talhe(o, [-0.42, 0.002, -0.42, 0.024, 0.03, 0.028, 0.03, -0.014, -0.1, -0.014], 0.017, 0.005, NOGUEIRA, 0, d ? NOGUEIRA_CLARA : 0);
        talhe(o, [-0.016, -0.012, 0.03, -0.01, 0.052, -0.1, 0.012, -0.106], 0.0145, d ? 0.004 : 0, NOGUEIRA_ESCURA);
        if (d) for (l = -1; l <= 1; l += 2) cl(o, l * 0.0078 - 0.0042, 0.026, -0.42, l * 0.0078 + 0.0042, 0.0335, 0.0, ACO_ESCURO, D_CANTO); else cl(o, -0.012, 0.026, -0.42, 0.012, 0.033, 0.0, ACO_ESCURO, D_CANTO);
        talhe(o, [-0.45, -0.006, -0.45, 0.032, -0.405, 0.032, -0.405, -0.006], 0.026, d ? 0.005 : 0, ACO, 0, d ? GASTO : 0);
        for (s = -1; s <= 1; s += 2) {                                                                // braços do arco: feixe de molas de carro
          if (d) { K.barra(o, s * 0.02, 0.013, -0.43, s * 0.2, 0.013, -0.405, 0.012, 0.026, ACO_ESCURO); K.barra(o, s * 0.2, 0.013, -0.405, s * 0.325, 0.013, -0.33, 0.009, 0.02, ACO_ESCURO); } else { K.barra(o, s * 0.02, 0.013, -0.43, s * 0.2, 0.013, -0.405, 0.012, 0.026, ACO_ESCURO); K.barra(o, s * 0.2, 0.013, -0.405, s * 0.325, 0.013, -0.33, 0.009, 0.02, ACO_ESCURO); }
          galho(M, [[s * 0.322, 0.015, -0.332, 0.0025], [s * 0.012, 0.037, -0.085, 0.0025]], d ? 4 : 3, 0xc4bba4);
          if (d) {
            K.barra(o, s * 0.02, 0.013, -0.42, s * 0.12, 0.013, -0.406, 0.01, 0.022, ACO); for (i = 0; i < 2; i++) K.barra(o, s * (0.06 + i * 0.05), 0.013, -0.428 + i * 0.006, s * (0.072 + i * 0.05), 0.013, -0.427 + i * 0.006, 0.03, 0.03, FITA);
            galho(o, [[s * 0.31, 0.014, -0.342, 0.0125], [s * 0.322, 0.014, -0.334, 0.0125]], 5, FITA, { tampas: 3 });
            pino(o, s, 0.026, -0.4275, 0.013, 0.0055); pino(o, s, 0.017, -0.05, 0.006, 0.0034); pino(o, s, 0.017, -0.25, 0.012, 0.0034);
            galho(M, [[s * 0.04, 0.0345, -0.1125, 0.0036], [s * 0.012, 0.037, -0.085, 0.0036]], 5, 0x5d4a35);
          }
        }
        if (d) galho(M, [[-0.012, 0.037, -0.085, 0.0036], [0.012, 0.037, -0.085, 0.0036]], 5, 0x5d4a35);
        galho(o, d ? [[-0.03, 0.0, -0.448, 0.0048], [-0.036, -0.012, -0.485, 0.0048], [-0.03, -0.03, -0.505, 0.0048], [0.03, -0.03, -0.505, 0.0048], [0.036, -0.012, -0.485, 0.0048], [0.03, 0.0, -0.448, 0.0048]] : [[-0.03, 0.0, -0.448, 0.005], [0, -0.035, -0.505, 0.005], [0.03, 0.0, -0.448, 0.005]], d ? 5 : 3, ACO_CLARO);  // estribo
        cl(o, -0.013, 0.028, -0.078, 0.013, 0.046, -0.04, ACO, D_CANTO); guarda(o, -0.07, -0.014, -0.012, d);
        massa(o, -0.425, 0.03, 0.058, 0.0034, 0xd8663a); alca(o, -0.055, 0.045, 0.058, 0.0085, 0.0045, d);
        cil(P, 0, 0.04, -0.43, 0.004, 0.004, 0.345, d ? 6 : 3, 0x9a7a4e, 'z', 2); cil(P, 0, 0.04, -0.475, 0, 0.0075, 0.045, d ? 6 : 4, ACO_CLARO, 'z', 2);   // virote
        for (i = 0; i < (d ? 3 : 1); i++) { var a = Math.PI / 2 + i * 2.094, c = Math.cos(a), n = Math.sin(a), F = [c * 0.004, 0.04 + n * 0.004, -0.092, c * 0.004, 0.04 + n * 0.004, -0.15, c * 0.017, 0.04 + n * 0.017, -0.125, c * 0.017, 0.04 + n * 0.017, -0.1]; folha(P, F, i ? 0xc4bba4 : COR.vermelhoVelho, n, -c, 0); folha(P, F, i ? 0xc4bba4 : COR.vermelhoVelho, -n, c, 0); }
        if (d) {
          veios(o, 0.017, [[-0.4, 0.012, -0.2, 0.018], [-0.3, 0.006, -0.1, 0.002], [-0.16, 0.017, 0.02, 0.015]], NOGUEIRA_ESCURA); risco(o, -1, 0.017, -0.35, 0.02, -0.31, 0.008, 0.0009, 0xa98660);
          for (i = 0; i < 3; i++) K.torno(o, 'z', 8, [[-0.33 + i * 0.03, 0, 0.012, 0.0185, 0.0145, i % 2 ? 0x35312b : FITA, 5], [-0.302 + i * 0.03, 0, 0.012, 0.0185, 0.0145, FITA, 5]], { tampas: 0, giro: 0.39 });      // fita na telha
        }
      },
      tipo: 'longa', cano: [0, 0.04, -0.48], apoio: [0, 0.004, -0.29], mira: 0.058, comprimento: 0.82, ejeta: null, pente: [0, 0.04, -0.13], segura: [0, 0.037, -0.085], movel: { curso: 0, corda: -0.332 },
    },
    'arma-de-cano': {                                    // feita em casa: dois canos de água, braçadeiras e um pé de cadeira
      fazer: function (o, M, P, d) {
        var i, l;
        cil(o, 0, 0.022, -0.075, 0.0165, 0.0165, 0.135, d ? 9 : 6, 0x5a5550, 'z', 3, 0, ACO_ESCURO);
        talhe(o, [-0.072, -0.016, -0.072, 0.006, 0.075, 0.008, 0.095, -0.004, 0.05, -0.02], 0.0145, 0.004, NOGUEIRA_ESCURA);
        talhe(o, [-0.012, -0.014, 0.03, -0.012, 0.056, -0.1, 0.018, -0.108], 0.0145, 0.004, NOGUEIRA);
        if (d) coronha(o, 1, null, 0.07, -0.014, 0.018, 0.0165, NOGUEIRA); else talhe(o, [0.07, -0.016, 0.07, 0.016, 0.3, 0.0, 0.31, -0.085], 0.0165, 0.005, NOGUEIRA);
        guarda(o, -0.055, 0.0, -0.014, d); cil(o, 0, 0.022, 0.06, 0.0105, 0.0085, 0.022, 7, ACO_CLARO, 'z', 2);     // percussor puxado à mão
        cano(M, -0.075, -0.52, 0.022, 0.0125, 0x625c55, d ? 9 : 6);
        talhe(M, [-0.4, -0.012, -0.405, 0.006, -0.16, 0.008, -0.155, -0.012], 0.0165, 0.005, NOGUEIRA);
        for (i = 0; i < 2; i++) cil(M, 0, 0.012, -0.375 + i * 0.17, 0.0245, 0.0245, 0.009, d ? 9 : 5, ACO_CLARO, 'z', 3);  // braçadeiras
        massa(M, -0.5, 0.033, 0.049, 0.004, 0xd8d2b4); alca(o, 0.03, 0.036, 0.049, 0.0085, 0.0045, d);
        if (d) {
          for (i = 0; i < 2; i++) K.barra(M, 0.0215, 0.022, -0.371 + i * 0.17, 0.031, 0.031, -0.371 + i * 0.17, 0.009, 0.008, ACO_CLARO);
          cil(M, 0, 0.022, -0.521, 0.0155, 0.0155, 0.03, 9, 0x6e675e, 'z', 3, 0, PRETO); cil(M, 0, 0.022, -0.105, 0.0158, 0.0158, 0.03, 9, 0x6e675e, 'z', 3, 0, PRETO);    // luvas de rosca
          for (i = 0; i < 4; i++) K.torno(o, 'z', 8, [[-0.05 + i * 0.013, 0, 0.004, 0.0185, 0.0225, i % 2 ? 0x35312b : FITA, 3], [-0.0385 + i * 0.013, 0, 0.004, 0.0185, 0.0225, FITA, 3]], { tampas: 0, giro: 0.39 + i * 0.1 });
          for (l = -1; l <= 1; l += 2) { pino(o, l, 0.0165, -0.066, 0.0, 0.0055); pino(o, l, 0.0145, 0.06, -0.005, 0.004); risco(M, l, 0.0165, -0.38, 0.0, -0.25, -0.004, 0.001, NOGUEIRA_ESCURA); risco(M, l, 0.0165, -0.33, -0.007, -0.18, -0.003, 0.001, NOGUEIRA_ESCURA); risco(o, l, 0.0145, 0.004, -0.03, 0.042, -0.09, 0.0008, NOGUEIRA_ESCURA); }
          galho(o, [[0, 0.036, 0.05, 0.003], [0, 0.046, 0.062, 0.003], [0, 0.036, 0.074, 0.003]], 4, ACO_CLARO);                                                    // argola do percussor
          cil(P, 0, 0.022, -0.115, 0.0098, 0.0098, 0.03, 8, CARTUCHO, 'z', 1); cil(P, 0, 0.022, -0.085, 0.0106, 0.0106, 0.0135, 8, LATAO, 'z', 3);
        }
      },
      tipo: 'longa', cano: [0, 0.022, -0.525], apoio: [0, -0.004, -0.29], mira: 0.049, comprimento: 0.83, desgaste: 0.5, ejeta: [0, 0.03, -0.06], pente: [0, 0.022, -0.09], segura: [0, -0.004, -0.29], movel: { curso: 0, pivo: [0, 0.0, -0.066], eixo: 'x', giro: -0.7 },
    },
    'lanca-chamas': {                                    // pistola de queimar mato: bico, registro, manômetro e o cilindro embaixo
      fazer: function (o, M, P, d) {
        var i, l;
        talhe(o, [-0.11, -0.012, -0.11, 0.034, -0.095, 0.044, 0.06, 0.044, 0.085, 0.026, 0.085, -0.012], 0.021, 0.005, 0x6d5b34, 0, d ? 0xa58c50 : 0);
        talhe(o, [-0.016, -0.01, 0.03, -0.01, 0.054, -0.1, 0.012, -0.107], 0.0145, d ? 0.004 : 0, PLASTICO);
        cano(o, -0.1, -0.52, 0.024, 0.0115, 0x59595a, d ? 9 : 5); guarda(o, -0.07, -0.014, -0.012, d);
        K.torno(o, 'z', d ? 10 : 5, [[-0.62, 0, 0.024, 0.026, 0.026, 0x3a3432, 2], [-0.6, 0, 0.024, 0.025, 0.025, 0x4a423e, 2], [-0.52, 0, 0.024, 0.0135, 0.0135, 0x59595a, 2]], { tampas: 0 });
        cil(o, 0, 0.024, -0.598, 0.0215, 0.0215, 0.002, d ? 10 : 6, PRETO, 'z', 1);
        K.torno(o, 'z', d ? 8 : 6, [[-0.37, 0, 0.022, 0.0215, 0.0215, FITA, 3], [-0.24, 0, 0.022, 0.0215, 0.0215, FITA, 3]], { tampas: d ? 3 : 0, giro: 0.39 });
        massa(o, -0.48, 0.034, 0.062, 0.0036, 0xd8663a); alca(o, 0.03, 0.043, 0.062, 0.0085, 0.0045, d);
        galho(o, [[0.012, 0.03, -0.42, 0.003], [0.026, 0.044, -0.5, 0.003], [0.02, 0.046, -0.6, 0.003]], d ? 5 : 3, LATAO);               // chama-piloto
        if (d) {
          coronha(o, 0, [0.085, -0.006, 0.085, 0.026, 0.1, 0.02, 0.1, -0.01], 0, 0, 0, 0.012, ACO_ESCURO);
          galho(o, [[0, 0.01, 0.09, 0.0065], [0, -0.04, 0.14, 0.0065], [0, -0.12, 0.2, 0.0065]], 6, ACO_CLARO, { suave: 0.8 });
          for (i = 0; i < 6; i++) K.torno(o, 'z', 9, [[-0.36 + i * 0.02, 0, 0.022, 0.0232, 0.0232, 0x35312b, 3], [-0.349 + i * 0.02, 0, 0.022, 0.0232, 0.0232, 0x35312b, 3]], { tampas: 0, giro: 0.35 });
          cil(o, -0.0215, 0.03, -0.055, 0.0145, 0.0145, -0.009, 10, LATAO, 'x', 2, 0, 0xe4dfcc); folha(o, [-0.0309, 0.03, -0.0562, -0.0309, 0.03, -0.0538, -0.0309, 0.0405, -0.049], 0xb23a28, -1, 0, 0);                    // manômetro
          cil(o, 0.021, 0.026, -0.06, 0.005, 0.005, 0.012, 6, LATAO, 'x', 0); for (i = 0; i < 5; i++) { var q = i * 1.2566; K.barra(o, 0.034, 0.026, -0.06, 0.034, 0.026 + Math.sin(q) * 0.0145, -0.06 + Math.cos(q) * 0.0145, 0.005, 0.006, 0x9a3a2c); }        // registro
          galho(o, [[0.012, -0.012, -0.09, 0.0058], [0.024, -0.03, -0.12, 0.0058], [0.014, -0.034, -0.16, 0.0058], [0, -0.03, -0.175, 0.0058]], 6, FITA, { suave: 0.9 });          // mangueira
          for (i = 0; i < 4; i++) { var a = i * 1.5708 + 0.6; galho(o, [[Math.cos(a) * 0.0258, 0.024 + Math.sin(a) * 0.0258, -0.612, 0.0022], [Math.cos(a) * 0.0215, 0.024 + Math.sin(a) * 0.0215, -0.576, 0.0022]], 3, PRETO); }
          for (l = -1; l <= 1; l += 2) { pino(o, l, 0.021, -0.098, 0.004, 0.0036); pino(o, l, 0.021, 0.05, 0.0, 0.0036); risco(o, l, 0.021, 0.0, 0.034, 0.056, 0.016, 0.0009, 0xb9a36c); }
        } else galho(o, [[0, 0.01, 0.09, 0.0065], [0, 0.0, 0.29, 0.0065], [0, -0.09, 0.3, 0.0065]], 3, ACO_CLARO);
        // cilindro deitado
        K.torno(P, 'z', d ? 11 : 5, [[-0.335, 0, -0.058, 0.014, 0.014, 0x7d3a2e, 2], [-0.318, 0, -0.058, 0.032, 0.032, 0x7d3a2e, 2], [-0.215, 0, -0.058, 0.034, 0.034, 0xc4bfb0, 2], [-0.185, 0, -0.058, 0.034, 0.034, 0x7d3a2e, 2], [-0.13, 0, -0.058, 0.031, 0.031, 0x7d3a2e, 2], [-0.112, 0, -0.058, 0.013, 0.013, LATAO, 2], [-0.095, 0, -0.058, 0.01, 0.01, LATAO, 2]], { suave: 0.7 });
        if (!d) cl(P, -0.004, -0.028, -0.25, 0.004, 0.012, -0.24, ACO_ESCURO, 1 + 2 + 16 + 32);
        else for (i = 0; i < 2; i++) { cil(o, 0, -0.058, -0.29 + i * 0.13, 0.036, 0.036, 0.01, 11, ACO_ESCURO, 'z', 0); cl(o, -0.006, -0.026, -0.29 + i * 0.13, 0.006, 0.012, -0.28 + i * 0.13, ACO_ESCURO, 1 + 2 + 16 + 32); }
      },
      tipo: 'longa', cano: [0, 0.024, -0.625], apoio: [0, 0.0, -0.33], mira: 0.062, comprimento: 0.92, desgaste: 0.34, ejeta: null, pente: [-0.02, -0.075, -0.2], segura: null, movel: null,
    },
    'lanca-granadas': {
      fazer: function (o, M, P, d) {
        var i, l;
        talhe(o, [-0.075, -0.016, -0.075, 0.012, -0.05, 0.05, 0.03, 0.052, 0.06, 0.03, 0.055, -0.01, 0.02, -0.016], 0.0215, 0.005, ACO, 0, d ? GASTO : 0);
        talhe(o, [-0.012, -0.012, 0.032, -0.01, 0.056, -0.1, 0.016, -0.108], 0.0145, 0.004, NOGUEIRA_ESCURA);
        if (d) coronha(o, 1, null, 0.05, -0.008, 0.03, 0.02, NOGUEIRA); else { talhe(o, [0.055, -0.01, 0.055, 0.032, 0.32, 0.012, 0.325, -0.11], 0.02, 0.007, NOGUEIRA); talhe(o, [0.32, 0.013, 0.325, -0.112, 0.342, -0.112, 0.337, 0.013], 0.02, 0, FITA); }
        guarda(o, -0.058, 0.004, -0.014, d);
        cil(M, 0, 0.03, -0.42, 0.0268, 0.0268, 0.35, d ? 12 : 8, ACO, 'z', 3, 0, PRETO);
        talhe(M, [-0.31, -0.014, -0.315, 0.012, -0.09, 0.016, -0.085, -0.014], 0.024, 0.007, NOGUEIRA);
        massa(M, -0.4, 0.055, 0.078, 0.0036, 0xd8663a); alca(o, -0.02, 0.05, 0.078, 0.0095, 0.004, d);
        if (d) {
          cil(M, 0, 0.03, -0.421, 0.0296, 0.0296, 0.022, 12, ACO_ESCURO, 'z', 3, 0, PRETO); cil(M, 0, 0.03, -0.09, 0.0285, 0.0285, 0.018, 12, ACO_CLARO, 'z', 2, 0, PRETO);
          for (i = 0; i < 5; i++) for (l = -1; l <= 1; l += 2) placa(M, l, 0.024, -0.29 + i * 0.035, -0.007, -0.275 + i * 0.035, 0.008, NOGUEIRA_ESCURA);
          for (l = -1; l <= 1; l += 2) { pino(o, l, 0.0215, -0.064, -0.004, 0.0065); pino(o, l, 0.0215, 0.0, 0.004, 0.004); pino(o, l, 0.0215, 0.038, 0.004, 0.004); risco(o, l, 0.0215, -0.035, 0.045, 0.025, 0.04, 0.0009); risco(o, l, 0.0215, -0.05, 0.016, -0.02, 0.028, 0.0007); for (i = 0; i < 5; i++) risco(o, l, 0.0145, 0.002 + i * 0.005, -0.03 - i * 0.012, 0.034 + i * 0.003, -0.026 - i * 0.012, 0.0007, PRETO); }
          for (i = 0; i < 3; i++) cl(o, -0.0105, 0.056 + i * 0.006, -0.0135, 0.0105, 0.0574 + i * 0.006, -0.0125, ACO_CLARO, 4 + 16);          // folha graduada
          cl(o, -0.006, 0.0515, 0.012, 0.006, 0.0555, 0.034, ACO_CLARO, D_CANTO);                                                                 // trava do cano
          K.torno(P, 'z', 10, [[-0.128, 0, 0.03, 0.006, 0.006, 0xb89a45, 2], [-0.115, 0, 0.03, 0.017, 0.017, 0xb89a45, 2], [-0.098, 0, 0.03, 0.0215, 0.0215, 0x5e6b52, 2], [-0.074, 0, 0.03, 0.0215, 0.0215, LATAO, 2], [-0.04, 0, 0.03, 0.0225, 0.0225, LATAO, 2]], { suave: 0.6 });
        }
      },
      tipo: 'longa', cano: [0, 0.03, -0.425], apoio: [0, -0.004, -0.22], mira: 0.078, comprimento: 0.76, ejeta: [0, 0.04, -0.05], pente: [0, 0.03, -0.08], segura: [0, -0.004, -0.22], movel: { curso: 0, pivo: [0, -0.004, -0.064], eixo: 'x', giro: -0.75 },
    },
    // ── arremesso: por enquanto só a malha (o arremesso chega com a mochila) ─────────────────
    'granada': {
      fazer: function (o, M, P, d) {
        var i, n = d ? 9 : 6, A = [[-0.034, 0.012, ACO_ESCURO], [-0.028, 0.024, 0x4c5638], [-0.012, 0.031, 0x55603f], [0.006, 0.0315, 0x4c5638], [0.022, 0.026, 0x55603f], [0.032, 0.014, 0x4c5638]], L = [];
        for (i = 0; i < A.length; i++) L.push([A[i][0], 0, 0, A[i][1], A[i][1], A[i][2], 2]);
        K.torno(o, 'y', n, L, { suave: 0.5 });
        cil(o, 0, 0.032, 0, 0.012, 0.01, 0.014, n, ACO_CLARO, 'y', 2); K.barra(o, 0.0, 0.049, 0.0, 0.026, 0.04, 0.0, 0.009, 0.004, ACO_CLARO); K.barra(o, 0.026, 0.041, 0.0, 0.034, -0.01, 0.0, 0.009, 0.0035, ACO_CLARO);
        galho(o, [[-0.012, 0.043, 0, 0.0016], [-0.026, 0.052, 0, 0.0016], [-0.034, 0.04, 0, 0.0016], [-0.024, 0.03, 0, 0.0016], [-0.012, 0.041, 0, 0.0016]], d ? 4 : 3, 0xc9b26a);
        if (d) K.torno(o, 'y', n, [[-0.004, 0, 0, 0.0319, 0.0319, 0xb89a45, 2], [0.0, 0, 0, 0.032, 0.032, 0xb89a45, 2]], { tampas: 0 });
      },
      tipo: 'arremesso', cano: [0, 0.03, 0], apoio: null, mira: 0, comprimento: 0.09,
    },
    'garrafa-incendiaria': {
      fazer: function (o, M, P, d) {
        var n = d ? 10 : 7;
        K.torno(o, 'y', n, [[-0.1, 0, 0, 0.03, 0.03, 0x4a3a1c, 2], [-0.095, 0, 0, 0.034, 0.034, 0x7a5a22, 2], [0.0, 0, 0, 0.034, 0.034, 0x55603a, 2], [0.035, 0, 0, 0.034, 0.034, 0x55603a, 2], [0.062, 0, 0, 0.0145, 0.0145, 0x6b7a4c, 2], [0.105, 0, 0, 0.0125, 0.0125, 0x55603a, 2], [0.112, 0, 0, 0.0145, 0.0145, 0x55603a, 2]], { suave: 0.8 });
        K.torno(o, 'y', n, [[-0.05, 0, 0, 0.0346, 0.0346, 0xc4bfa6, 2], [-0.012, 0, 0, 0.0346, 0.0346, 0xc4bfa6, 2]], { tampas: 0 });     // rótulo
        galho(o, [[0, 0.1, 0, 0.011], [0.002, 0.128, 0.002, 0.0125], [0.016, 0.148, 0.004, 0.0115], [0.034, 0.138, 0.006, 0.009], [0.04, 0.112, 0.006, 0.004]], d ? 6 : 4, 0xb8a888, { suave: 0.8 });
        if (d) galho(o, [[0.001, 0.118, 0, 0.0148], [0.001, 0.124, 0, 0.0148]], 7, 0x7d4636, { tampas: 3 });
      },
      tipo: 'arremesso', cano: [0.03, 0.14, 0], apoio: null, mira: 0, comprimento: 0.25,
    },
    'isca-sonora': {                                     // despertador amarrado numa lata
      fazer: function (o, M, P, d) {
        var i, n = d ? 10 : 7;
        cil(o, 0, -0.06, 0, 0.033, 0.033, 0.075, n, 0x8d9190, 'y', 3, 0, 0x6c7070); cil(o, 0, -0.045, 0, 0.0336, 0.0336, 0.042, n, 0x9a4a38, 'y', 0);
        cil(o, 0, 0.045, -0.018, 0.031, 0.031, 0.03, n, LATAO, 'z', 3, 0, 0xe4dfcc);
        K.barra(o, 0, 0.045, 0.0125, 0, 0.064, 0.0125, 0.0035, 0.002, PRETO); K.barra(o, 0, 0.045, 0.0125, 0.012, 0.038, 0.0125, 0.0035, 0.002, PRETO);
        for (i = -1; i <= 1; i += 2) { K.torno(o, 'y', d ? 8 : 5, [[0.072, i * 0.02, 0, 0.0145, 0.0145, ACO_CLARO, 2], [0.084, i * 0.02, 0, 0.0095, 0.0095, ACO_CLARO, 2]], { tampas: 3 }); }
        for (i = 0; i < 2; i++) K.torno(o, 'z', 8, [[-0.012 + i * 0.012, 0, 0.0, 0.036, 0.0775, FITA, 5], [-0.002 + i * 0.012, 0, 0.0, 0.036, 0.0775, FITA, 5]], { tampas: 0, giro: 0.39 });
        if (d) galho(o, [[0.02, -0.05, 0.026, 0.0022], [0.04, -0.01, 0.03, 0.0022], [0.024, 0.03, 0.016, 0.0022]], 4, 0xb23a28);
      },
      tipo: 'arremesso', cano: [0, 0.08, 0], apoio: null, mira: 0, comprimento: 0.15,
    },
    // ── corpo a corpo ────────────────────────────────────────────────────────────────────────
    'pe-de-cabra': {
      fazer: function (o, M, P, d) {
        var V = 0x6f3f35, i, s, n = d ? 8 : 6, g = 0.39;
        galho(o, [[0, 0, 0.13, 0.0115], [0, 0, -0.44, 0.0115], [0, 0.004, -0.49, 0.012], [0, 0.022, -0.53, 0.0125], [0, 0.052, -0.551, 0.0125], [0, 0.082, -0.545, 0.0125], [0, 0.105, -0.515, 0.012]], n, V, { giro: g, suave: d ? 0.5 : 0 });
        for (s = -1; s <= 1; s += 2) { K.barra(o, s * 0.006, 0.104, -0.518, s * 0.0125, 0.12, -0.49, 0.011, 0.0085, ACO_CLARO); K.barra(o, s * 0.0125, 0.12, -0.49, s * 0.0145, 0.127, -0.468, 0.0085, 0.0035, GASTO); }     // unha fendida
        galho(o, [[0, 0, 0.13, 0.012], [0, -0.004, 0.165, 0.0115], [0, -0.014, 0.19, 0.011]], n, V, { giro: g });
        K.perfil(o, [0.186, -0.021, 0.19, -0.003, 0.232, -0.03, 0.231, -0.034], -0.0165, 0.0165, 'x', ACO_CLARO);
        for (i = 0; i < (d ? 7 : 3); i++) { var z = 0.098 - i * (d ? 0.0225 : 0.05), e = d ? 0.0185 : 0.035; galho(o, [[0, 0, z, 0.0134], [0, 0, z - e * 0.5, 0.0143], [0, 0, z - e, 0.0134]], n, i % 2 ? 0x23211e : 0x312d28, { giro: g + i * 0.23, suave: d ? 0.9 : 0 }); }   // fita no cabo
        if (d) {
          for (i = 0; i < 11; i++) {                        // tinta lascada: aço claro nas arestas do sextavado
            var a = g + Math.PI / 4 * ((i * 3) % 8), za = -0.11 - i * 0.034, c = Math.cos(a) * 0.01195, sn = Math.sin(a) * 0.01195, L = 0.012 + (i * 7 % 5) * 0.006, t = 0.0024 + (i % 3) * 0.0009, px = -Math.sin(a) * t, py = Math.cos(a) * t;
            folha(o, [c - px * 0.5, sn - py * 0.5, za, c + px, sn + py, za - L * 0.4, c + px * 0.3, sn + py * 0.3, za - L, c - px, sn - py, za - L * 0.6], i % 3 ? GASTO : 0x8a5a3c, Math.cos(a), Math.sin(a), 0);
          }
          galho(o, [[0, 0.03, -0.538, 0.01285], [0, 0.044, -0.549, 0.01285]], n, GASTO, { giro: g });           // onde ela bate, sem tinta
        }
      },
      tipo: 'corpo', cano: [0, 0.07, -0.55], apoio: null, mira: 0, comprimento: 0.78, desgaste: 0.42,
    },
    'bastao': {
      fazer: function (o, M, P, d) {
        var i, n = d ? 10 : 8, R = [[0.1, 0.02], [0.088, 0.021], [0.08, 0.0125], [-0.12, 0.0145], [-0.36, 0.027], [-0.62, 0.0325], [-0.665, 0.029], [-0.685, 0.016]], A = [];
        for (i = 0; i < R.length; i++) A.push([R[i][0], 0, 0, R[i][1], R[i][1], i < 3 ? NOGUEIRA_ESCURA : 0x8f7857, 2]);
        K.torno(o, 'z', n, A, { suave: 0.7 });
        for (i = 0; i < (d ? 6 : 3); i++) { var p = d ? 0.025 : 0.05, w = d ? 0.022 : 0.042; K.torno(o, 'z', n, [[0.068 - i * p, 0, 0, 0.0155, 0.0155, i % 2 ? 0x35312b : FITA, 2], [0.068 - i * p - w, 0, 0, 0.0166, 0.0166, FITA, 2]], { tampas: 0, giro: i * 0.2 }); }
        for (i = 0; i < 7; i++) {                                                                         // pregos
          var a = i * 2.4, z = -0.46 - i * 0.027, c = Math.cos(a), s = Math.sin(a);
          galho(o, [[c * 0.024, s * 0.024, z, 0.0026], [c * 0.062, s * 0.062, z - 0.004, 0.0018]], 3, ACO_CLARO, { tampas: 2 });
          if (d) cil(o, -c * 0.033, -s * 0.033, z, 0.0045, 0.0045, 0.0001, 3, ACO_CLARO, 'z', 0);
        }
        if (d) {
          for (i = 0; i < 9; i++) { var b = i * 0.7 + 0.3, r = 0.0262 + 0.001, x = Math.cos(b), y = Math.sin(b), q = 0.0011, zz = -0.28 - (i % 3) * 0.05, r0 = 0.0145 + (-0.12 - zz) / 0.24 * 0.0125 + 0.0009, z1 = zz - 0.13, r1 = 0.027 + (-0.36 - Math.min(-0.36, z1)) / 0.26 * 0.0055 + 0.0009; folha(o, [x * r0 - y * q, y * r0 + x * q, zz, x * r0 + y * q, y * r0 - x * q, zz, x * r1, y * r1, z1], i % 2 ? 0x6b5638 : 0x5a462c, x, y, 0); }   // veios
          for (i = 0; i < 3; i++) K.torno(o, 'z', 10, [[-0.405 - i * 0.018, 0, 0, 0.0292 + i * 0.0004, 0.0292 + i * 0.0004, 0x6e7577, 2], [-0.411 - i * 0.018, 0, 0, 0.0294 + i * 0.0004, 0.0294 + i * 0.0004, 0x6e7577, 2]], { tampas: 0 });   // arame segurando a rachadura
        }
      },
      tipo: 'corpo', cano: [0, 0, -0.6], apoio: null, mira: 0, comprimento: 0.78,
    },
    'facao': {
      fazer: function (o, M, P, d) {
        var i, s;
        talhe(o, [0.1, -0.022, 0.108, 0.006, 0.09, 0.017, -0.03, 0.017, -0.034, -0.016, 0.06, -0.017], 0.0125, 0.004, NOGUEIRA_ESCURA, 0, d ? NOGUEIRA : 0);
        for (i = 0; i < 3; i++) for (s = -1; s <= 1; s += 2) cil(o, s * 0.0125 - (s < 0 ? 0.0018 : 0), 0, 0.075 - i * 0.04, 0.0045, 0.0045, 0.0018, d ? 7 : 4, LATAO, 'x', s > 0 ? 2 : 1);
        talhe(o, [-0.03, -0.03, -0.03, 0.026, -0.042, 0.026, -0.042, -0.03], 0.016, d ? 0.003 : 0, ACO_ESCURO);
        // lâmina: dorso grosso em cima, fio em baixo, barriga larga perto da ponta
        var D = [[-0.042, 0.018], [-0.18, 0.02], [-0.3, 0.022], [-0.45, 0.03], [-0.52, 0.012]], G = [[-0.042, -0.006], [-0.18, -0.007], [-0.3, -0.008], [-0.45, -0.01], [-0.515, 0.0]], F2 = [[-0.042, -0.02], [-0.18, -0.024], [-0.3, -0.028], [-0.45, -0.04], [-0.51, -0.02]];
        for (i = 0; i < 4; i++) {
          for (s = -1; s <= 1; s += 2) {
            var e = s * 0.0028;
            folha(o, [e, D[i][1], D[i][0], e, D[i + 1][1], D[i + 1][0], e, G[i + 1][1], G[i + 1][0], e, G[i][1], G[i][0]], i % 2 ? 0x767d7f : 0x5e6466, s, 0, 0);
            folha(o, [e, G[i][1], G[i][0], e, G[i + 1][1], G[i + 1][0], 0, F2[i + 1][1], F2[i + 1][0], 0, F2[i][1], F2[i][0]], 0xb4babb, s, -0.2, 0);
          }
          folha(o, [-0.0028, D[i][1], D[i][0], 0.0028, D[i][1], D[i][0], 0.0028, D[i + 1][1], D[i + 1][0], -0.0028, D[i + 1][1], D[i + 1][0]], ACO, 0, 1, 0);
        }
        folha(o, [-0.0028, 0.012, -0.52, 0.0028, 0.012, -0.52, 0, -0.02, -0.51], ACO, 0, 0, -1);
        if (d) {
          for (s = -1; s <= 1; s += 2) {
            placa(o, s, 0.0028, -0.4, 0.0135, -0.06, 0.0162, 0x3d4244);                                                  // sulco
            for (i = 0; i < 7; i++) risco(o, s, 0.0028, -0.07 - i * 0.055, 0.008 - (i % 3) * 0.003, -0.095 - i * 0.055, 0.002 + (i % 2) * 0.005, 0.0006, 0xc6cbcb);
            for (i = 0; i < 3; i++) risco(o, s, 0.0028, -0.09 - i * 0.12, 0.016, -0.12 - i * 0.12, 0.013, 0.0022, 0x7b4c32);
          }
          for (i = 0; i < 4; i++) { var zf = -0.13 - i * 0.085; folha(o, [0.0016, -0.0245 - i * 0.003, zf, 0.0016, -0.0245 - i * 0.003, zf - 0.008, 0.0014, -0.018 - i * 0.003, zf - 0.004], PRETO, 1, -0.2, 0); folha(o, [-0.0016, -0.0245 - i * 0.003, zf, -0.0016, -0.0245 - i * 0.003, zf - 0.008, -0.0014, -0.018 - i * 0.003, zf - 0.004], PRETO, -1, -0.2, 0); }   // dentes no fio
          for (i = 0; i < 4; i++) K.torno(o, 'z', 8, [[0.052 - i * 0.019, 0, 0.0, 0.0142, 0.0188, i % 2 ? 0x35312b : FITA, 4], [0.035 - i * 0.019, 0, 0.0, 0.0147, 0.0193, FITA, 4]], { tampas: 0, giro: 0.39 });
          galho(o, [[0, -0.012, 0.1, 0.0026], [0.004, -0.03, 0.125, 0.0026], [-0.004, -0.028, 0.15, 0.0026], [0, -0.006, 0.108, 0.0026]], 4, 0x8a7046);          // cordão
        }
      },
      tipo: 'corpo', cano: [0, 0, -0.5], apoio: null, mira: 0, comprimento: 0.63, desgaste: 0.3,
    },
    'machado': {
      fazer: function (o, M, P, d) {
        var cabo = [[0.15, -0.012, 0.017], [0.12, -0.008, 0.0135], [-0.05, 0.004, 0.0125], [-0.3, 0.004, 0.0125], [-0.52, 0, 0.0135]], i, L = [], n = d ? 9 : 7;
        for (i = 0; i < cabo.length; i++) L.push([cabo[i][0], 0, cabo[i][1], cabo[i][2] * 0.75, cabo[i][2] * 1.25, 0x80694c, 2]);
        K.torno(o, 'z', n, L, { suave: 0.8 });
        for (i = 0; i < (d ? 5 : 2); i++) { var p = d ? 0.023 : 0.055, w = d ? 0.0205 : 0.047; K.torno(o, 'z', n, [[0.085 - i * p, 0, -0.004 + i * p * 0.07, 0.0114, 0.0178, i % 2 ? 0x35312b : FITA, 2], [0.085 - i * p - w, 0, -0.003 + i * p * 0.07, 0.0122, 0.0186, FITA, 2]], { tampas: 0, giro: i * 0.3 }); }
        // cabeça: olho, corpo que afina e fio curvo (corta para −Y)
        talhe(o, [-0.515, 0.045, -0.445, 0.045, -0.44, -0.028, -0.52, -0.028], 0.0195, 0.004, ACO, 0, d ? GASTO : 0);
        var A = [[-0.52, -0.028, 0.016], [-0.44, -0.028, 0.016]], B = [[-0.55, -0.095, 0.008], [-0.42, -0.095, 0.008]], C = [[-0.565, -0.118, 0], [-0.485, -0.13, 0], [-0.405, -0.118, 0]], s;
        for (s = -1; s <= 1; s += 2) {
          folha(o, [s * A[0][2], A[0][1], A[0][0], s * A[1][2], A[1][1], A[1][0], s * B[1][2], B[1][1], B[1][0], s * B[0][2], B[0][1], B[0][0]], 0x6b352c, s, 0, 0);
          folha(o, [s * B[0][2], B[0][1], B[0][0], s * B[1][2], B[1][1], B[1][0], 0, C[2][1], C[2][0], 0, C[1][1], C[1][0], 0, C[0][1], C[0][0]], 0xb4babb, s, -0.1, 0);
        }
        for (i = 0; i < 2; i++) { folha(o, [-A[i][2], A[i][1], A[i][0], A[i][2], A[i][1], A[i][0], B[i][2], B[i][1], B[i][0], -B[i][2], B[i][1], B[i][0]], ACO, 0, 0.2, i ? 1 : -1); folha(o, [-B[i][2], B[i][1], B[i][0], B[i][2], B[i][1], B[i][0], 0, C[i * 2][1], C[i * 2][0]], ACO_CLARO, 0, 0.2, i ? 1 : -1); }
        cl(o, -0.004, 0.0, -0.532, 0.004, 0.02, -0.514, COR.madeira);
        if (d) {
          for (s = -1; s <= 1; s += 2) {
            for (i = 0; i < 6; i++) { var y = -0.036 - i * 0.0095, x = 0.016 - (0.008 * (i * 0.0095 + 0.008) / 0.067) + 0.0006, z = -0.505 + (i * 5 % 7) * 0.0125; folha(o, [s * x, y, z, s * (x - 0.0006), y - 0.006, z + 0.004, s * (x - 0.0006), y - 0.005, z + 0.014, s * x, y + 0.001, z + 0.011], i % 2 ? GASTO : 0x8a5a3c, s, 0, 0); }   // tinta lascada
            pino(o, s, 0.0195, -0.48, 0.012, 0.005);
            for (i = 0; i < 5; i++) { var zz = -0.1 - i * 0.075, e2 = 0.0096; folha(o, [s * e2, 0.006 - (i % 3) * 0.004, zz, s * e2, 0.0045 - (i % 3) * 0.004, zz, s * e2, 0.007 - (i % 2) * 0.005, zz - 0.09], 0x5d4a33, s, 0, 0); }
          }
          K.torno(o, 'z', 9, [[-0.41, 0, 0.003, 0.0112, 0.0176, 0x6e7577, 2], [-0.438, 0, 0.0025, 0.0115, 0.018, 0x6e7577, 2]], { tampas: 0 });                                 // reforço de chapa
          for (i = 0; i < 2; i++) { var zd = -0.53 + i * 0.07; for (s = -1; s <= 1; s += 2) folha(o, [s * 0.0012, -0.124, zd, s * 0.0012, -0.125, zd + 0.009, s * 0.0024, -0.115, zd + 0.005], PRETO, s, -0.1, 0); }
        }
      },
      tipo: 'corpo', cano: [0, -0.1, -0.485], apoio: null, mira: 0, comprimento: 0.72, desgaste: 0.25,
    },
  };
  // Onde a arma fica na câmera, sem mirar: x direita, y cima, z para trás; giros em radianos.
  var PRIMEIRA = { curta: { x: 0.13, y: -0.135, z: -0.36, rx: 0.03, ry: 0.05, rz: 0 }, longa: { x: 0.14, y: -0.16, z: -0.3, rx: 0.02, ry: 0.06, rz: 0 }, corpo: { x: 0.2, y: -0.2, z: -0.42, rx: 0.75, ry: 0.35, rz: 0.12 }, arremesso: { x: 0.16, y: -0.17, z: -0.38, rx: 0.2, ry: 0.2, rz: -0.1 } };

  function acabada(o, A) {
    if (!o.p.length) return null;
    K.acabar(o, { tom: 0.09, escala: 0.05, oc: 0.045, forca: 0.5, ferrugem: A.desgaste || 0.16, corFerrugem: 0x6b4630 });
    marcar(o);
    return K.geometria(o);
  }
  function nova() { var o = new Obra(); o.variacao = 0.04; o.h = []; return o; }
  function arma(id) {
    var A = ARMAS[id];
    if (!A) return null;
    return K.guardar('arma|' + id, function () { var o = nova(); A.fazer(o, o, o, false); return acabada(o, A); });
  }
  function armaPerto(id) {
    var A = ARMAS[id];
    if (!A) return null;
    return K.guardar('arma-perto|' + id, function () {
      var o = nova(), m = nova(), p = nova(), R;
      A.fazer(o, m, p, true);
      R = { corpo: acabada(o, A), movel: acabada(m, A), pente: acabada(p, A) };
      R.dispose = function () { R.corpo.dispose(); if (R.movel) R.movel.dispose(); if (R.pente) R.pente.dispose(); };
      return R;
    });
  }
  function ponto(v) { return v ? { x: v[0], y: v[1], z: v[2] } : null; }
  var infos = {};
  function armaInfo(id) {
    var A = ARMAS[id];
    if (!A) return null;
    return infos[id] || (infos[id] = { id: id, tipo: A.tipo, cano: ponto(A.cano), punho: { x: 0, y: 0, z: 0 }, apoio: ponto(A.apoio), maoD: A.tipo === 'corpo' ? 'direitaCabo' : A.tipo === 'arremesso' ? 'direitaPega' : 'direita', maoE: A.apoio ? (A.tipo === 'curta' ? 'esquerdaCurta' : 'esquerda') : null, mira: A.mira, primeira: PRIMEIRA[A.tipo], comprimento: A.comprimento,
      luneta: !!A.luneta, ejeta: ponto(A.ejeta), pente: ponto(A.pente), segura: ponto(A.segura), movel: A.movel || null });
  }

  // ── mãos em 1ª pessoa ────────────────────────────────────────────────────────────────────
  // Uma mão só, em espaço próprio: punho na origem, dedos para −Z, costas da mão para +Y, polegar para −X
  // (mão direita; a esquerda é a mesma, espelhada). Cada dedo dobra nas três juntas pelos ângulos pedidos.
  // Luva de couro sem dedos: a palma e o começo dos dedos em couro, o resto em pele.
  var DEDOS = [ // x do nó, comprimento das falanges, raio
    [-0.0305, 0.04, 0.026, 0.021, 0.0104], [-0.0102, 0.044, 0.029, 0.022, 0.0109], [0.0104, 0.041, 0.027, 0.021, 0.0105], [0.0295, 0.032, 0.02, 0.018, 0.0092]];
  var PALMA = [ // z, centro x, centro y, meia largura, meia altura
    [0.012, 0, 0.0, 0.0255, 0.0195], [-0.012, -0.001, 0.0, 0.03, 0.0195], [-0.04, -0.001, 0.0005, 0.0385, 0.0185], [-0.068, 0, 0.001, 0.0425, 0.0155], [-0.09, 0, 0.0005, 0.0405, 0.0115]];
  /** D = [[a1, a2, a3] × 4 dedos], T = pontos do polegar [x, y, z, raio], M = Matrix4 do espaço da mão ao da arma. */
  function mao(o, M, D, T, leque) {
    function de(id) { if (o.d) while (o.d.length < o.p.length / 3) o.d.push(id); }        // de que dedo é cada vértice
    var i, k, A = [], pele = TOM.pele, n = 6;
    o.m = M;
    for (i = 0; i < PALMA.length; i++) A.push([PALMA[i][0], PALMA[i][1], PALMA[i][2], PALMA[i][3], PALMA[i][4], LUVA, 2.7]);
    K.torno(o, 'z', 9, A, { suave: 1.1, tampas: 3 }); de(-1);
    for (i = 0; i < 4; i++) {
      var F = DEDOS[i], r = F[4], a = D[i][0], x = F[0], y = 0.0035, z = -0.084, f = (leque || 0) * (i - 1.5), P = [[x, y + 0.001, z + 0.016, r * 0.9], [x, y + 0.0032, z, r * 1.24]], Q = [];
      function anda(L, ang) { x += Math.sin(f) * L; y -= Math.sin(ang) * L * Math.cos(f); z -= Math.cos(ang) * L * Math.cos(f); }
      anda(F[1] * 0.52, a); P.push([x, y, z, r * 1.14]); Q.push([x, y, z, r]);
      galho(o, P, n, LUVA, { suave: 1.2 });
      galho(o, [[x + Math.sin(f) * -0.002, y + Math.sin(a) * 0.002, z + Math.cos(a) * 0.002, r * 1.2], [x, y, z, r * 1.2]], n, COSTURA, { tampas: 0 });   // bainha da luva
      anda(F[1] * 0.48, a); Q.push([x, y, z, r * 1.06]); a += D[i][1];
      anda(F[2], a); Q.push([x, y, z, r * 0.98]); a += D[i][2];
      anda(F[3] * 0.62, a); Q.push([x, y, z, r * 0.88]); anda(F[3] * 0.38, a); Q.push([x, y, z, r * 0.5]);
      var q3 = Q[Q.length - 2], cu = Math.cos(a), su = Math.sin(a), ux = Math.cos(f) * r * 0.62, uz = Math.sin(f) * r * 0.62, tz = -Math.cos(a) * Math.cos(f), ty = -Math.sin(a) * Math.cos(f), alto = r * 0.9, comp = r * 0.72;
      galho(o, Q, 7, pele, { suave: 1.4, tampas: 2, giro: 0.45 });
      function unha(e, k, w, h) { return [q3[0] + ux * w * e, q3[1] + cu * h + ty * comp * k, q3[2] - su * h + tz * comp * k + uz * w * e]; }
      K.face(o, unha(-1, -0.9, 0.8, alto).concat(unha(1, -0.9, 0.8, alto), unha(0.9, 0.75, 0.8, alto * 0.86), unha(0, 1.05, 1, alto * 0.8), unha(-0.9, 0.75, 0.8, alto * 0.86)), 5, UNHA, q3[0], q3[1] - cu * 0.05, q3[2] + su * 0.05);
      de(i);
    }
    // polegar: a base ainda é luva
    galho(o, [[-0.012, -0.004, -0.012, 0.0165], T[0], T[1]], n, LUVA, { suave: 1.2 });
    k = T[1]; galho(o, [[k[0], k[1], k[2], k[3] * 0.92]].concat(T.slice(2)), n, pele, { suave: 1.2, tampas: 2 }); de(4);
    // costura e tira do punho, do lado de cima
    folha(o, [-0.024, 0.0192, -0.04, -0.021, 0.0196, -0.04, -0.019, 0.0172, -0.072, -0.022, 0.0168, -0.072], COSTURA, 0, 1, 0); folha(o, [0.021, 0.0196, -0.04, 0.024, 0.0192, -0.04, 0.022, 0.0168, -0.072, 0.019, 0.0172, -0.072], COSTURA, 0, 1, 0);
    K.torno(o, 'z', 9, [[0.006, 0, 0, 0.0275, 0.0215, COSTURA, 2.7], [-0.006, 0, 0, 0.0295, 0.0215, COSTURA, 2.7]], { tampas: 0, suave: 1 });
    K.semTransformar(o);
  }
  /**
   * A mão com os dedos soltos: a posição D, T e a outra, D2, T2. O caminho entre as duas passa pela do meio (senão o dedo encolhe ao
   * dobrar): p(u) = p + mexe1.xyz·u + mexe2·u². `mexe1.w` = 2 + dedo (0 indicador .. 3 mínimo, 4 polegar), + 5 na mão esquerda;
   * 1 = não se mexe. `u` de cada dedo vem de uDedos (56-armas.js). `resto(o)` acrescenta a manga.
   */
  function viva(lado, M, A, B, resto) {
    var P = [A, null, B], G = [], i, k, q, n, j;
    function meio(a, b) { return a.map(function (v, z) { return typeof v === 'number' ? (v + b[z]) / 2 : meio(v, b[z]); }); }
    P[1] = [meio(A[0], B[0]), meio(A[1], B[1]), ((A[2] || 0) + (B[2] || 0)) / 2];
    for (i = 0; i < 3; i++) { var o = new Obra(); o.variacao = 0.012; o.h = []; o.d = []; mao(o, M, P[i][0], P[i][1], P[i][2] || 0); G.push(o); }
    o = G[0]; n = o.p.length / 3; if (resto) resto(o); while (o.d.length < o.p.length / 3) o.d.push(-1);
    K.acabar(o, { tom: 0.06, escala: 0.04, oc: 0.03, forca: 0.55 }); marcar(o);
    var g = K.geometria(o), t = o.p.length / 3, m1 = new Float32Array(t * 4), m2 = new Float32Array(t * 3), n2 = new Float32Array(t * 3);
    for (i = 0; i < t; i++) { m1[i * 4 + 3] = o.d[i] < 0 ? 1 : 2 + o.d[i] + (lado < 0 ? 5 : 0); for (q = 0; q < 3; q++) n2[i * 3 + q] = o.n[i * 3 + q]; }
    if (G[1].p.length === n * 3 && G[2].p.length === n * 3) for (i = 0; i < n; i += 3) {
      if (o.d[i] < 0) continue;
      var V = [0, 1, 2], W = [0, 1, 2], L = [V, W];
      for (k = 0; k < 2; k++) {                                       // a face pode ter nascido virada: casa os cantos pelo caminho mais curto
        var H = G[k + 1].p, a = 0, b = 0; for (j = 1; j < 3; j++) for (q = 0; q < 3; q++) { a += Math.abs(H[(i + j) * 3 + q] - o.p[(i + j) * 3 + q]); b += Math.abs(H[(i + 3 - j) * 3 + q] - o.p[(i + j) * 3 + q]); }
        if (b < a) { L[k][1] = 2; L[k][2] = 1; }
      }
      for (j = 0; j < 3; j++) for (q = 0; q < 3; q++) {
        var d1 = G[1].p[(i + V[j]) * 3 + q] - o.p[(i + j) * 3 + q], d2 = G[2].p[(i + W[j]) * 3 + q] - o.p[(i + j) * 3 + q];
        m1[(i + j) * 4 + q] = 4 * d1 - d2; m2[(i + j) * 3 + q] = 2 * d2 - 4 * d1; n2[(i + j) * 3 + q] = G[2].n[(i + W[j]) * 3 + q];
      }
    }
    g.setAttribute('mexe1', new THREE.BufferAttribute(m1, 4)); g.setAttribute('mexe2', new THREE.BufferAttribute(m2, 3)); g.setAttribute('normal2', new THREE.BufferAttribute(n2, 3));
    return g;
  }
  /** Para fundir com uma mão: a mesma geometria com as tiras dos dedos, paradas. */
  function semDedos(geo) {
    var g = geo.clone(), n = g.attributes.position.count, w = new Float32Array(n * 4); for (var i = 0; i < n; i++) w[i * 4 + 3] = 1;
    g.setAttribute('mexe1', new THREE.BufferAttribute(w, 4)); g.setAttribute('mexe2', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal2', new THREE.BufferAttribute(new Float32Array(g.attributes.normal.array), 3));
    return g;
  }
  /** A outra mão: espelha também o caminho dos dedos. */
  function outraMao(geo) {
    var g = Malhas.espelhada(geo), i, k, q, t, L = [['mexe1', 4], ['mexe2', 3], ['normal2', 3]];
    for (i = 0; i < 3; i++) {
      var a = g.attributes[L[i][0]].array, s = L[i][1];
      for (k = 0; k < a.length; k += s) { a[k] = -a[k]; if (s === 4 && a[k + 3] > 1.5) a[k + 3] += a[k + 3] > 6.5 ? -5 : 5; }
      for (k = 0; k < a.length; k += s * 3) for (q = 0; q < s; q++) { t = a[k + s + q]; a[k + s + q] = a[k + s * 2 + q]; a[k + s * 2 + q] = t; }
    }
    return g;
  }
  // Dedos e polegar em volta de um cilindro de raio R encostado na palma (eixo em x da mão).
  var COPO = -0.058;
  function emVolta(R) {
    var cy = -0.0175 - R, D = [], i, k, F, r, y, z, a, x, b, T = [[-0.0265, -0.0125, -0.03, 0.0155]], FI = [0.75, 1.35, 1.95, 2.2], RT = [0.0132, 0.0112, 0.0102, 0.006];
    for (i = 0; i < 4; i++) {
      F = DEDOS[i]; r = F[4]; y = 0.0035; z = -0.084; a = 0; D.push([]);
      for (k = 0; k < 3; k++) {
        for (x = Math.min(a + 1.5, 3.6); x > a; x -= 0.02) { b = [y - Math.sin(x) * F[k + 1], z - Math.cos(x) * F[k + 1]]; if (Math.sqrt((b[0] - cy) * (b[0] - cy) + (b[1] - COPO) * (b[1] - COPO)) >= R + r * 0.95) break; }
        y -= Math.sin(x) * F[k + 1]; z -= Math.cos(x) * F[k + 1]; D[i].push(x - a); a = x;
      }
    }
    for (i = 0; i < 4; i++) T.push([-0.033 + i * 0.002, cy + (R + RT[i]) * Math.cos(FI[i]), COPO + (R + RT[i]) * Math.sin(FI[i]), RT[i]]);
    return [D, T, 0];
  }
  function manga(o, P, Q) {                            // punho da jaqueta em P até perto do cotovelo em Q, com as pregas
    function em(t, r) { return [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t, r]; }
    galho(o, [em(-0.03, 0.0285), em(0.03, 0.0335), em(0.07, 0.035)], 8, 0x22292c, { tampas: 1, suave: 0.9 });
    galho(o, [em(0.06, 0.036), em(0.085, 0.041), em(0.18, 0.0385), em(0.26, 0.044), em(0.38, 0.0415), em(0.5, 0.048), em(1, 0.062)], 8, MANGA, { tampas: 1, suave: 1.0 });
  }
  var _g = new THREE.Matrix4(), _h = new THREE.Matrix4(), _b = new THREE.Matrix4();
  /** Matriz da mão: punho em p; `z` = para onde apontam os dedos (ao contrário), `y` = costas da mão. lado −1 espelha. */
  function pegar(p, dedos, costas, lado) {
    var z = new THREE.Vector3(-dedos[0], -dedos[1], -dedos[2]).normalize(), y = new THREE.Vector3(costas[0], costas[1], costas[2]), x = new THREE.Vector3();
    x.crossVectors(y, z).normalize(); y.crossVectors(z, x).normalize(); if (lado < 0) x.multiplyScalar(-1);
    return new THREE.Matrix4().makeBasis(x, y, z).setPosition(p[0], p[1], p[2]);
  }
  function maos() {
    return K.guardar('maos', function () {
      var o, R = {}, FECHADA = [[0.55, 1.45, 0.95], [0.6, 1.45, 0.95], [0.66, 1.4, 0.95], [0.75, 1.3, 0.95]];
      function nova1() { o = new Obra(); o.variacao = 0.012; o.h = []; }
      function pronta() { K.acabar(o, { tom: 0.06, escala: 0.04, oc: 0.03, forca: 0.55 }); marcar(o); return K.geometria(o); }
      // direita no cabo em pé: costas para a direita, dedos dando a volta pela frente, indicador no gatilho
      // (a outra posição: indicador esticado fora do gatilho, os outros frouxos)
      R.direita = viva(1, pegar([0.0335, -0.062, 0.0925], [-0.03, 0.22, -1], [1, 0.05, 0.05], 1), [[[0.2, 0.62, 0.35], [0.42, 1.5, 1.0], [0.42, 1.5, 1.0], [0.45, 1.45, 1.0]],
        [[-0.0265, -0.012, -0.034, 0.0155], [-0.041, -0.03, -0.052, 0.0132], [-0.046, -0.0515, -0.078, 0.0112], [-0.044, -0.055, -0.1, 0.0102], [-0.043, -0.0555, -0.112, 0.006]]],
        [[[0.03, 0.12, 0.08], [0.3, 1.2, 0.8], [0.3, 1.2, 0.8], [0.34, 1.15, 0.8]], [[-0.0265, -0.012, -0.034, 0.0155], [-0.045, -0.023, -0.05, 0.0132], [-0.055, -0.038, -0.075, 0.0112], [-0.055, -0.039, -0.097, 0.0102], [-0.054, -0.0385, -0.109, 0.006]]],
        function (o) { manga(o, [0.036, -0.067, 0.108], [0.115, -0.2, 0.44]); });
      // direita num cabo deitado ao longo de Z (corpo a corpo): costas para a direita, polegar para a ponta
      // (a outra posição: mão solta, meio aberta, que é a de quem não segura nada)
      R.direitaCabo = viva(1, pegar([0.031, 0.079, 0.012], [-0.05, -1, -0.12], [1, -0.05, 0], 1), [FECHADA,
        [[-0.0255, -0.0135, -0.03, 0.0155], [-0.034, -0.031, -0.05, 0.013], [-0.03, -0.049, -0.068, 0.0112], [-0.02, -0.058, -0.084, 0.0102], [-0.013, -0.059, -0.093, 0.006]]],
        [[[0.2, 0.42, 0.28], [0.26, 0.5, 0.32], [0.33, 0.56, 0.36], [0.42, 0.6, 0.4]], [[-0.0275, -0.0125, -0.03, 0.0155], [-0.044, -0.023, -0.05, 0.013], [-0.05, -0.033, -0.07, 0.0112], [-0.05, -0.039, -0.088, 0.0102], [-0.048, -0.041, -0.098, 0.006]], 0.06]);
      // o antebraço vai à parte: no golpe a mão gira muito e o braço tem de continuar vindo do ombro
      nova1(); manga(o, [0, 0, 0], [0, 0, 0.62]); R.manga = pronta();
      // esquerda na telha: palma para cima, dedos dando a volta pela direita
      R.esquerda = viva(-1, pegar([-0.062, -0.054, 0.028], [0.92, 0.3, -0.32], [0.18, -1, 0.05], -1), [[[0.32, 0.85, 0.6], [0.36, 0.88, 0.6], [0.42, 0.88, 0.6], [0.5, 0.85, 0.55]],
        [[-0.03, -0.017, -0.034, 0.0155], [-0.05, -0.034, -0.044, 0.0132], [-0.074, -0.043, -0.047, 0.0112], [-0.094, -0.045, -0.046, 0.0102], [-0.105, -0.045, -0.045, 0.006]], 0.05],
        [[[0.16, 0.5, 0.35], [0.18, 0.52, 0.36], [0.24, 0.54, 0.36], [0.32, 0.54, 0.35]], [[-0.03, -0.015, -0.034, 0.0155], [-0.052, -0.026, -0.046, 0.0132], [-0.077, -0.03, -0.052, 0.0112], [-0.098, -0.03, -0.054, 0.0102], [-0.109, -0.03, -0.054, 0.006]], 0.09],
        function (o) { manga(o, [-0.074, -0.058, 0.036], [-0.2, -0.235, 0.34]); });
      // esquerda na arma curta: por cima dos dedos da direita, os dois polegares para a frente
      R.esquerdaCurta = viva(-1, pegar([-0.049, -0.078, 0.083], [0.12, 0.2, -1], [-1, -0.12, -0.02], -1), [[[0.42, 1.12, 0.75], [0.45, 1.12, 0.75], [0.5, 1.1, 0.75], [0.55, 1.05, 0.7]],
        [[-0.03, -0.012, -0.036, 0.0155], [-0.0475, -0.02, -0.06, 0.0132], [-0.056, -0.0245, -0.088, 0.0112], [-0.0565, -0.024, -0.112, 0.0102], [-0.0555, -0.0235, -0.124, 0.006]]],
        [[[0.32, 0.86, 0.55], [0.34, 0.86, 0.55], [0.39, 0.84, 0.55], [0.45, 0.8, 0.5]], [[-0.03, -0.01, -0.036, 0.0155], [-0.051, -0.013, -0.06, 0.0132], [-0.063, -0.013, -0.087, 0.0112], [-0.065, -0.011, -0.111, 0.0102], [-0.064, -0.01, -0.123, 0.006]], 0.04],
        function (o) { manga(o, [-0.054, -0.083, 0.097], [-0.2, -0.24, 0.4]); });
      // pinça: a origem fica entre o polegar e os dedos. Traz o pente, o cartucho, o clipe; puxa o ferrolho
      R.esquerdaPega = viva(-1, pegar([-0.052, -0.052, 0.062], [0.62, 0.42, -0.66], [-0.25, -0.75, -0.6], -1), [[[0.5, 0.72, 0.4], [0.62, 0.82, 0.5], [0.78, 0.9, 0.55], [0.95, 0.95, 0.55]],
        [[-0.03, -0.014, -0.034, 0.0155], [-0.043, -0.031, -0.052, 0.013], [-0.04, -0.05, -0.072, 0.0112], [-0.031, -0.059, -0.089, 0.0102], [-0.025, -0.0615, -0.099, 0.006]], 0.03],
        [[[0.25, 0.4, 0.25], [0.3, 0.44, 0.28], [0.38, 0.48, 0.3], [0.5, 0.5, 0.32]], [[-0.031, -0.013, -0.034, 0.0155], [-0.053, -0.023, -0.05, 0.013], [-0.065, -0.034, -0.068, 0.0112], [-0.067, -0.042, -0.085, 0.0102], [-0.065, -0.0455, -0.094, 0.006]], 0.08],
        function (o) { manga(o, [-0.061, -0.058, 0.072], [-0.2, -0.24, 0.36]); });
      R.direitaPega = outraMao(R.esquerdaPega); R.esquerdaCabo = outraMao(R.direitaCabo);
      // em volta de uma lata ou garrafa: de 2 cm de raio (u = 0) a 5,5 cm (u = 1). O eixo anda com o raio: x = raio − 2 cm
      R.esquerdaCopo = viva(-1, pegar([-0.0375, 0, 0.058], [0, 0, -1], [-1, 0, 0], -1), emVolta(0.02), emVolta(0.055), function (o) { manga(o, [-0.041, -0.004, 0.072], [-0.2, -0.2, 0.36]); });
      // palma para cima, quase aberta; u = 1 fecha em concha
      R.esquerdaPalma = viva(-1, pegar([0, -0.016, 0.075], [0.12, 0.14, -1], [0, -1, -0.14], -1), [[[0.1, 0.22, 0.16], [0.12, 0.24, 0.18], [0.16, 0.26, 0.2], [0.24, 0.3, 0.22]], [[-0.029, -0.011, -0.03, 0.0155], [-0.05, -0.02, -0.048, 0.013], [-0.061, -0.028, -0.066, 0.0112], [-0.064, -0.034, -0.083, 0.0102], [-0.063, -0.037, -0.092, 0.006]], 0.07],
        [[[0.4, 0.62, 0.42], [0.42, 0.66, 0.44], [0.46, 0.66, 0.44], [0.54, 0.66, 0.44]], [[-0.028, -0.013, -0.03, 0.0155], [-0.043, -0.03, -0.046, 0.013], [-0.045, -0.046, -0.062, 0.0112], [-0.04, -0.056, -0.077, 0.0102], [-0.036, -0.06, -0.085, 0.006]], 0.0], function (o) { manga(o, [0, -0.02, 0.09], [-0.14, -0.2, 0.36]); });
      R.direitaPalma = outraMao(R.esquerdaPalma);
      R.dispose = function () { for (var k in R) if (R[k].isBufferGeometry) R[k].dispose(); };
      return R;
    });
  }

  // ── a textura do uso: 256 × 256, repete ──────────────────────────────────────────────────
  // R = arranhões finos (quase todos ao longo de u) · G = fibra esticada em u · B = manchas largas · A = grão de couro
  function uso() {
    return K.guardar('uso', function () {
      var N = 256, D = new Uint8Array(N * N * 4), x, y, i, k, cv = document.createElement('canvas'), g, L, C = 20, P = [], ac = K.acaso; cv.width = cv.height = N; g = cv.getContext('2d', { willReadFrequently: true });
      function h(i, j, p, q, s) { i = ((i % p) + p) % p; j = ((j % q) + q) % q; var v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }
      function r(u, v, p, q, s) { u *= p; v *= q; var i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h(i, j, p, q, s) * (1 - a) + h(i + 1, j, p, q, s) * a) * (1 - b) + (h(i, j + 1, p, q, s) * (1 - a) + h(i + 1, j + 1, p, q, s) * a) * b; }
      g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
      for (i = 0; i < 130; i++) {
        var a = ac(i) * N, b = ac(i + 0.3) * N, t = i % 5 ? (ac(i * 1.3) - 0.5) * 0.5 : ac(i * 1.7) * 6.28, c = 8 + ac(i * 2.1) * ac(i * 2.7) * 120, dx = Math.cos(t) * c, dy = Math.sin(t) * c, v = 70 + 185 * ac(i * 3.3) | 0;
        g.strokeStyle = 'rgb(' + v + ',0,0)'; g.lineWidth = 0.6 + ac(i * 4.1) * 0.9;
        for (k = 0; k < 9; k++) { var ox = (k % 3 - 1) * N, oy = ((k / 3 | 0) - 1) * N; g.beginPath(); g.moveTo(a + ox, b + oy); g.quadraticCurveTo(a + ox + dx * 0.5 + dy * 0.05, b + oy + dy * 0.5 - dx * 0.05, a + ox + dx, b + oy + dy); g.stroke(); }
      }
      L = g.getImageData(0, 0, N, N).data;
      for (i = 0; i < C * C; i++) P.push(0.15 + 0.7 * ac(i * 1.1 + 5), 0.15 + 0.7 * ac(i * 1.9 + 7));
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var u = x / N, w = y / N, o = (y * N + x) * 4, cx = u * C, cy = w * C, ix = cx | 0, iy = cy | 0, d1 = 9, d2 = 9, m, n;
        D[o] = L[o];
        D[o + 1] = 255 * Math.min(1, Math.max(0, (r(u, w, 2, 12, 1) * 0.3 + r(u, w, 4, 40, 2) * 0.35 + r(u, w, 8, 110, 3) * 0.35 - 0.5) * 1.7 + 0.5));
        D[o + 2] = 255 * Math.min(1, Math.max(0, (r(u, w, 4, 4, 11) * 0.5 + r(u, w, 9, 9, 12) * 0.28 + r(u, w, 21, 21, 13) * 0.15 + r(u, w, 60, 60, 14) * 0.07 - 0.5) * 1.6 + 0.5));
        for (m = -1; m <= 1; m++) for (n = -1; n <= 1; n++) { k = (((iy + n + C) % C) * C + (ix + m + C) % C) * 2; var ex = ix + m + P[k] - cx, ey = iy + n + P[k + 1] - cy, d = ex * ex + ey * ey; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        D[o + 3] = 255 * Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 2.2);
      }
      var tx = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.anisotropy = 4; tx.needsUpdate = true;
      return tx;
    });
  }

  Malhas.uso = uso;
  Malhas.arma = arma;
  Malhas.armaPerto = armaPerto;
  Malhas.armas = Object.keys(ARMAS);
  Malhas.armaInfo = armaInfo;
  Malhas.maos = maos;
  Malhas.maoSolta = { mao: mao, pegar: pegar, manga: manga, semDedos: semDedos };   // para quem carrega outra coisa (86-carga)
})();
