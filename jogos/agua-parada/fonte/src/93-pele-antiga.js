// Pele das casas da estrada, da Vila e do campo (os arquétipos de 46-construcoes.js): o que o tempo e quem morou ali
// deixaram na parede de fora. Escorrido, tijolo à mostra, veneziana, calha, relógio de luz, número, cobogó, mato no pé,
// trepadeira, anúncio pintado e lenha encostada. Vai na malha de perto do prédio, num desenho só por lado; de longe some.
var Pele = (function () {
  var K = null, cl, folha, dupla, barra, cil, acaso, cor = null;
  var VENE = [0x4f6a5c, 0x6f4f3a, 0x4d6272, 0x7a6a49, 0x71453a], FOLHA = [0x4f6135, 0x627443, 0x43552f, 0x74804a], CAPIM = [0x6d7440, 0x59653a, 0x8a8450], ZINCO = 0x868c89, CANO = 0xa9a698;
  var ANUNCIO = { loja: [['TINTAS E', 'FERRAGENS'], ['SEMENTES', 'E ADUBOS']], mercadinho: [['SECOS E', 'MOLHADOS']], oficina: [['TROCA', 'DE OLEO']], posto: [['LANCHES', 'E CAFE']], 'casa-terrea': [['AGUA PARADA', 'E PERIGO'], ['FESTA DO', 'PADROEIRO']], sobrado: [['ALUGA SE', 'QUARTO']] };
  var FUNDO = [0x3f6076, 0x8a4438, 0x4c6a50, 0xa88a3e];

  function ligar() { K = Malhas.kit; cl = K.cl; folha = K.folha; dupla = K.folhaDupla; barra = K.barra; cil = K.cil; acaso = K.acaso; cor = new THREE.Color(); }
  function rgb(hex, f) { cor.set(hex); return [cor.r * f, cor.g * f, cor.b * f]; }
  // retângulo colado na parede, com um tom embaixo e outro em cima
  function pano(o, x0, x1, y0, y1, z, hex, f0, f1) {
    var i = o.p.length, a = rgb(hex, f0), b = rgb(hex, f1), e; folha(o, [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], hex, 0, 0, -1);
    for (; i < o.p.length; i += 3) { var t = (o.p[i + 1] - y0) / (y1 - y0); for (e = 0; e < 3; e++) o.c[i + e] = a[e] + (b[e] - a[e]) * t; }
  }
  var SECO = -1; // até onde a cheia subiu na parede: abaixo da linha do barro não há escorrido
  function escorrido(o, x, y, comp, larg, c) { // risco de sujeira: escuro em cima, some embaixo, estreitando
    var i = o.p.length, a = rgb(c, y > 2.4 ? 0.5 : 0.62), b = rgb(c, 0.9), e; if (y - comp < SECO + 0.05) { comp = y - SECO - 0.05; if (comp < 0.15) return; b = rgb(c, 0.78); }
    folha(o, [x - larg * 0.36, y - comp, -0.1045, x + larg * 0.4, y - comp, -0.1045, x + larg / 2, y, -0.1045, x - larg / 2, y, -0.1045], c, 0, 0, -1);
    for (; i < o.p.length; i += 3) { var t = Math.min(1, Math.max(0, (o.p[i + 1] - y + comp) / comp)); for (e = 0; e < 3; e++) o.c[i + e] = b[e] + (a[e] - b[e]) * t; }
  }
  function tijolo(o, x, y, n, sem) { // reboco caído: a argamassa funda e as fiadas, de borda irregular
    for (var i = 0; i < n; i++) {
      var m = Math.sqrt(1 - Math.pow((i + 0.5) / n * 2 - 1, 2) * 0.8), w = 0.92 * m + acaso(sem + i * 3) * 0.2, xa = x - w * (0.45 + acaso(sem + i) * 0.14), xb = xa + w, ya = y + i * 0.115, t = xa + (i % 2 ? 0.02 : 0.13), k = 0;
      pano(o, xa, xb, ya, ya + 0.118, -0.1055, 0x7b6f60, 0.62, 0.62);
      for (var u = xa + 0.012; u < xb - 0.05; u = t, t += 0.235) { if (t <= u + 0.03) continue; k++; pano(o, u, Math.min(t - 0.014, xb - 0.01), ya + 0.012, ya + 0.104, -0.108, [0x94604a, 0x86543f, 0xa06c53][(i * 2 + k) % 3], 0.86, 1); }
    }
  }
  function veneziana(o, x0, x1, y0, y1, c, torta) {
    var i, n = 5, z = -0.172, d = torta;
    cl(o, x0, y0 + d, -0.17, x1, y1 + d, -0.135, c, 4 + 32);
    for (i = 0; i < n; i++) { var y = y0 + d + 0.09 + i * (y1 - y0 - 0.16) / n; pano(o, x0 + 0.05, x1 - 0.05, y, y + (y1 - y0 - 0.16) / n * 0.62, z, c, 0.45, 0.82); }
  }
  function moita(o, x, z, chao, alto, sem) { // tufo de capim: lâminas que abrem para os lados
    for (var i = 0; i < 4; i++) {
      var a = acaso(sem + i) * 6.283, h = alto * (0.6 + acaso(sem + i * 5) * 0.6), ab = 0.1 + acaso(sem + i * 7) * 0.2, c = Math.cos(a), s = Math.sin(a), g = 0.03;
      dupla(o, [x - s * g, chao - 0.04, z + c * g, x + s * g, chao - 0.04, z - c * g, x + c * ab, chao + h, z + s * ab * 0.5], CAPIM[(i + (sem | 0)) % 3], s, 0.3, -c);
    }
  }
  function trepadeira(o, x, chao, topo, sem) { // sobe pela parede em três ramos, com folha de verdade só na frente
    for (var r = 0; r < 2; r++) {
      var px = x + (r - 0.5) * 0.22, y = chao, alto = (topo - chao) * (0.55 + acaso(sem + r) * 0.42), n = Math.round(alto / 0.2), d = (r - 0.5) * 0.07;
      for (var i = 0; i < n; i++) {
        var nx = px + d + (acaso(sem + r * 31 + i) - 0.5) * 0.16, ny = y + 0.2; folha(o, [px - 0.012, y, -0.112, px + 0.012, y, -0.112, nx + 0.012, ny, -0.112, nx - 0.012, ny, -0.112], 0x54432f, 0, 0, -1);
        for (var f = 0; f < 2; f++) { var s = 0.1 + acaso(sem + i * 3 + f * 11 + r) * 0.09, fx = nx + (acaso(sem + i * 7 + f * 5 + r) - 0.5) * 0.34, fy = ny + (acaso(sem + i + f * 17) - 0.5) * 0.16, fz = -0.13 - acaso(sem + i * 11 + f) * 0.07;
          folha(o, [fx - s, fy, fz + 0.02, fx, fy - s * 1.2, fz - 0.05, fx + s, fy, fz + 0.02, fx, fy + s * 0.9, fz + 0.035], FOLHA[(i + f * 2 + r) % 4], 0, 0.3, -1); }
        px = nx; y = ny;
      }
    }
  }
  function cobogo(o, x, y) { var i; pano(o, x - 0.3, x + 0.3, y, y + 0.42, -0.106, 0x23221f, 1, 0.8); for (i = 0; i < 4; i++) cl(o, x - 0.32 + i * 0.2, y - 0.02, -0.135, x - 0.28 + i * 0.2, y + 0.44, -0.1, 0xa59c88, 16 + 32); for (i = 0; i < 3; i++) cl(o, x - 0.32, y - 0.02 + i * 0.21, -0.13, x + 0.32, y + 0.02 + i * 0.21, -0.1, 0xa59c88, 32); }
  function encostado(o, qual, x, chao, sem) {
    var i, j;
    if (qual === 0) { // lenha empilhada
      for (j = 0; j < 3; j++) for (i = 0; i < 6 - (j > 1 ? 2 : 0); i++) { var r = 0.078 + acaso(sem + i + j * 9) * 0.022, lx = x - 0.45 + i * 0.18 + (j % 2) * 0.08, z1 = -0.56 - acaso(sem + i * 3 + j) * 0.09; cil(o, lx, chao + 0.08 + j * 0.16, z1, r, r, 0.44, 4, 0x5d4a37, 'z', 1, i, 0xa98d65); }
      return [0.58, 0.28, 0.62];
    }
    if (qual === 1) { for (i = 0; i < 2; i++) barra(o, x + (i ? 0.2 : -0.2), chao, -0.75, x + (i ? 0.17 : -0.17), chao + 2.7, -0.15, 0.05, 0.07, 0x80694a); for (i = 1; i < 9; i++) { var t = i / 9; barra(o, x - 0.2, chao + 2.7 * t, -0.75 + 0.6 * t, x + 0.2, chao + 2.7 * t, -0.75 + 0.6 * t, 0.035, 0.035, 0x6b563c); } return null; } // escada de mão
    if (qual === 2) { // enxada e pá
      barra(o, x - 0.12, chao, -0.42, x - 0.02, chao + 1.45, -0.14, 0.035, 0.035, 0x80694a); cl(o, x - 0.24, chao + 0.0, -0.5, x, chao + 0.04, -0.3, 0x5b5148, 32); barra(o, x + 0.22, chao + 0.25, -0.36, x + 0.16, chao + 1.4, -0.14, 0.035, 0.035, 0x8f7552); cl(o, x + 0.12, chao, -0.42, x + 0.33, chao + 0.28, -0.39, 0x6c706e, 0); return null;
    }
    if (qual === 3) { for (i = 0; i < 6; i++) cl(o, x - 0.34 + (i % 2) * 0.03, chao + i * 0.09, -0.62, x + 0.28 + (i % 2) * 0.03, chao + i * 0.09 + 0.07, -0.18, i % 3 ? 0x92573e : 0x7f4a35, 32); return [0.34, 0.24, 0.5]; } // telhas de sobra
    for (i = 0; i < 4; i++) barra(o, x - 0.3 + i * 0.19, chao, -0.62 + i * 0.03, x - 0.24 + i * 0.17, chao + 2.1 + (i % 2) * 0.25, -0.14, 0.15, 0.03, i % 2 ? 0x7a6247 : 0x8b7354); return null; // tábuas em pé
  }
  function anuncio(o, x0, x1, T, sem, base) {
    var c = FUNDO[Math.floor(acaso(sem) * 3.99)], xm = (x0 + x1) / 2, w = Math.min(5.4, x1 - x0 - 0.5), y0 = 0.98, y1 = 2.42, i, n = Math.max(T[0].length, T[1].length), alt = Math.min(0.42, w * 0.88 / (n * 0.725));
    pano(o, xm - w / 2, xm + w / 2, y0, y1, -0.106, c, 0.72, 0.95); pano(o, xm - w / 2 + 0.06, xm + w / 2 - 0.06, y1 - 0.1, y1 - 0.05, -0.108, 0xc9bfa6, 0.8, 0.8); pano(o, xm - w / 2 + 0.06, xm + w / 2 - 0.06, y0 + 0.05, y0 + 0.1, -0.108, 0xc9bfa6, 0.7, 0.7);
    var P = function (u, v, h) { return [xm - u, v, -0.109 - h]; };
    for (i = 0; i < 2; i++) Cenas.palavra(o, function (u, v, h) { return [xm + u * SENT, v, -0.109 - h]; }, T[i], 0, y1 - 0.42 - i * 0.6, alt, alt * 0.17, 0xd6ccb2, 0, [0, 0, -1], 0);
    for (i = 0; i < 5; i++) { var x = xm - w / 2 + 0.15 + acaso(sem + i * 3) * (w - 0.3), h = 0.12 + acaso(sem + i) * 0.35, y = y0 + acaso(sem + i * 7) * (y1 - y0 - h); pano(o, x - 0.07 - acaso(i + sem) * 0.18, x + 0.09, y, y + h, -0.111, base, 0.86, 0.95); } // onde a tinta soltou
    return P;
  }
  var SENT = -1; // visto de fora, o x da parede corre da direita para a esquerda

  /** Um lado do prédio. C = { p, pal, F, LX, LZ, topo, andares, telhado, varanda, tabua, molhado, arestas(a, lado) → [[tipo, tampada]…], chao(lx, lz), corpo(…) } */
  function lado(C, s) {
    if (!K) ligar(); if (window.__PULSY_TEST__) window.__PULSY_TEST__.pele = Pele;
    var p = C.p, sem = (p.i * 37 + s * 101) % 997 + 1, W = s < 2 ? C.LX : C.LZ, o = new K.Obra(), a, k, i, q, base = C.pal.base, bar = C.F.barrado, casa = p.arq === 'casa-terrea' || p.arq === 'sobrado', comercio = !casa && !C.tabua && p.arq !== 'igreja';
    var org = [[0, 0, 0], [C.LX, C.LZ, Math.PI], [0, C.LZ, Math.PI / 2], [C.LX, 0, -Math.PI / 2]][s], co = Math.round(Math.cos(org[2])), se = Math.round(Math.sin(org[2]));
    function sai(x, z) { return [org[0] + x * co + z * se, org[1] - x * se + z * co]; }
    function chao(x, z) { var L = sai(x, z); return C.chao(L[0], L[1]); }
    function sorte(n) { return acaso(sem + n * 13.7); }
    o.variacao = 0.02; SECO = C.agua; K.transformar(o, org[0], 0, org[1], 0, org[2], 0);
    var naVaranda = function (x) { return s === 0 && C.varanda && x > C.varanda[0] - 0.3 && x < C.varanda[1] + 0.3; };
    for (a = 0; a < C.andares; a++) {
      var A = C.arestas(a, s), y = a * 3, ult = a === C.andares - 1, cegas = [], ini = -1;
      for (k = 0; k <= A.length; k++) { var ce = k < A.length && A[k][0] === '#'; if (ce && ini < 0) ini = k; if (!ce && ini >= 0) { cegas.push([ini * 2, k * 2]); ini = -1; } }
      var anu = -1, T = ANUNCIO[p.arq];
      if (a === 0 && s > 1 && T && !C.molhado && !bar && (s === 2) === (p.i % 2 === 0) && (comercio || p.i % 3 === 0)) for (i = 0; i < cegas.length; i++) if (cegas[i][1] - cegas[i][0] >= 4 && anu < 0) { anu = i; anuncio(o, cegas[i][0], cegas[i][1], T[p.i % T.length], sem, base); }
      for (k = 0; k < A.length; k++) {
        var t = A[k][0], x = k * 2, tab = A[k][1], r = sorte(k + a * 20), livre = t === '#' && !(anu >= 0 && x >= cegas[anu][0] && x < cegas[anu][1]);
        if (a === 0 && bar) { // a barra pintada acompanha a parede até o batente da porta
          if (t === 'P' || t === 'V') { pano(o, x, x + 0.55, 0, 0.95, -0.104, bar, 0.7, 1); pano(o, x + 1.45, x + 2, 0, 0.95, -0.104, bar, 0.7, 1); }
          if (t !== 'G') pano(o, x + (t === 'P' || t === 'V' ? 1.45 : 0), x + 2, 0.95, 0.99, -0.106, C.pal.claro, 0.9, 0.9);
        }
        if (C.tabua) { if (t === '#' && r < 0.3) { var zx = x + 0.4 + sorte(k + 3) * 0.6, zy = y + 0.5 + sorte(k + 5) * 1.4; for (i = 0; i < 4; i++) pano(o, zx + i * 0.2, zx + i * 0.2 + 0.2, zy, zy + 0.72, -0.14 - (i % 2) * 0.012, i % 2 ? 0x7d5a46 : 0x8a7867, 0.5, 0.8); } else if (t === '#' && r < 0.55) { barra(o, x + 0.2, y + 0.7 + r, -0.15, x + 1.8, y + 1.1 + r, -0.15, 0.03, 0.16, 0x8a7354); barra(o, x + 0.3, y + 1.5 + r, -0.15, x + 1.9, y + 1.3 + r, -0.15, 0.03, 0.15, 0x75603f); } continue; }
        if (t !== 'G') for (i = 0; i < 2; i++) if (sorte(k * 3 + i + a) < 0.72) escorrido(o, x + 0.2 + sorte(k * 5 + i + 1) * 1.6, y + 3, t === '#' ? 0.4 + sorte(k + i * 9) * 1.1 : 0.3 + sorte(k + i) * 0.3, 0.05 + sorte(k + i * 4) * 0.1, base);
        if (t === 'J') {
          for (i = 0; i < 3; i++) if (!(a === 0 && bar)) escorrido(o, x + 0.5 + i * 0.45 + sorte(k + i * 2) * 0.12, y + 0.93, 0.25 + sorte(k * 7 + i) * 0.5, 0.045 + sorte(k + i) * 0.05, base);
          if (casa && !tab && r < 0.8) { var cv = VENE[p.cor % 5]; if (sorte(k + 40) > 0.12) veneziana(o, x + 0.03, x + 0.43, y + 1, y + 2.1, cv, 0); if (sorte(k + 41) > 0.12) veneziana(o, x + 1.57, x + 1.97, y + 1, y + 2.1, cv, sorte(k + 42) < 0.15 ? -0.12 : 0); }
          else if (!casa && !tab && p.arq !== 'igreja') { for (i = 0; i < 6; i++) dupla(o, [x + 0.52 + i * 0.19, y + 1, -0.16, x + 0.545 + i * 0.19, y + 1, -0.16, x + 0.545 + i * 0.19, y + 2.1, -0.16, x + 0.52 + i * 0.19, y + 2.1, -0.16], 0x4a4f4e, 0, 0, -1); barra(o, x + 0.42, y + 1.3, -0.165, x + 1.58, y + 1.3, -0.165, 0.02, 0.03, 0x4a4f4e); barra(o, x + 0.42, y + 1.85, -0.165, x + 1.58, y + 1.85, -0.165, 0.02, 0.03, 0x4a4f4e); }
          if (!tab) cl(o, x + 0.34, y + 2.2, -0.24, x + 1.66, y + 2.27, -0.1, C.pal.claro, 32); // pingadeira
        } else if (livre) {
          if (a === 0 && !bar && !C.molhado && r > 0.68) tijolo(o, x + 0.6 + sorte(k + 8) * 0.8, 0.12 + sorte(k + 9) * 1.1, 6 + Math.floor(sorte(k + 10) * 4), sem + k);
          else if (s && r > 0.3 && r < 0.46) cobogo(o, x + 1, y + 2.18);
        }
      }
    }
    if (bar) { pano(o, -0.15, 0.15, 0.2, 0.95, -0.1445, bar, 0.75, 1); pano(o, W - 0.15, W + 0.15, 0.2, 0.95, -0.1445, bar, 0.75, 1); }
    A = C.arestas(0, s);
    if (C.telhado && s < 2 && !(s === 0 && C.varanda) && !C.molhado) { // calha com o cano de descida; a de trás cedeu numa ponta
      var ty = C.topo - 0.2, cai = s === 1 && sorte(60) < 0.5 ? 0.22 : 0; barra(o, -0.28, ty - cai, -0.5, W + 0.28, ty, -0.5, 0.1, 0.09, ZINCO);
      var dx = W - 0.3; barra(o, dx, ty, -0.5, dx, ty - 0.36, -0.18, 0.07, 0.07, CANO); barra(o, dx, ty - 0.36, -0.18, dx, 0.2, -0.18, 0.07, 0.07, CANO); barra(o, dx, 0.2, -0.18, dx, 0.02, -0.4, 0.07, 0.07, CANO); for (i = 0; i < 3; i++) cl(o, dx - 0.06, 0.6 + i * (ty - 1.2) / 2, -0.225, dx + 0.06, 0.64 + i * (ty - 1.2) / 2, -0.1, 0x5c6563, 32);
    } else if (!C.telhado && !C.tabua && s) for (i = 0; i < 2; i++) { var bx = W * (0.28 + i * 0.44); barra(o, bx, C.topo + 0.12, -0.1, bx, C.topo + 0.08, -0.42, 0.08, 0.08, CANO); escorrido(o, bx, C.topo, 1.3 + sorte(i + 70), 0.2, base); }
    if (s === 0 && !C.tabua && p.arq !== 'igreja') for (k = A.length - 1; k >= 0; k--) if (A[k][0] === '#') { // relógio de luz, com o eletroduto até o beiral
      var mx0 = k * 2 + 1.35; cl(o, mx0 - 0.17, 1.3, -0.24, mx0 + 0.17, 1.76, -0.1, 0x8b918e, 32); pano(o, mx0 - 0.1, mx0 + 0.1, 1.5, 1.7, -0.246, 0x26302f, 1, 1.6); barra(o, mx0, 1.76, -0.14, mx0, C.topo - 0.06, -0.14, 0.05, 0.05, 0x6c706e); barra(o, mx0, 1.3, -0.14, mx0, 0, -0.14, 0.05, 0.05, 0x6c706e); break;
    }
    if (s === 0 && casa) for (k = 0; k < A.length; k++) if (A[k][0] === 'P') { // número da casa
      var nn = String(10 + (p.i * 17) % 380), nx = k * 2 + 0.24; cl(o, nx - 0.15, 1.72, -0.125, nx + 0.15, 1.9, -0.1, 0x35506b, 32); (function (cx) { Cenas.palavra(o, function (u, v) { return [cx + u * SENT, v, -0.128]; }, nn, 0, 1.81, 0.1, 0.018, 0xd9d3c3, 0, [0, 0, -1], 0); })(nx); break;
    }
    if (!C.molhado) {
      for (k = 0; k < W; k++) { // mato no pé da parede, mais alto nos fundos
        var tk = A[Math.min(A.length - 1, k >> 1)][0], xm = k + sorte(k + 90) * 0.8; if (tk === 'P' || tk === 'V' || tk === 'G' || naVaranda(xm) || sorte(k + 110) < (s ? 0.25 : 0.5) || p.arq === 'posto' && s === 0) continue;
        moita(o, xm, -0.24 - sorte(k + 130) * 0.25, chao(xm, -0.35), (s ? 0.42 : 0.26) * (0.7 + sorte(k + 140) * 0.7), sem + k);
      }
      var vagas = []; for (k = 0; k < A.length; k++) if (A[k][0] === '#') vagas.push(k * 2 + 1);
      if (s && vagas.length) {
        if (sorte(200) < 0.5) trepadeira(o, vagas[Math.floor(sorte(201) * vagas.length * 0.99)] - 0.3, chao(vagas[0], -0.2), Math.min(C.topo - 0.35, 4.2), sem);
        if (sorte(210) < 0.62) { var vx = vagas[Math.floor(sorte(211) * vagas.length * 0.99)] + 0.25, ch = chao(vx, -0.4), qual = C.telhado || C.tabua ? Math.floor(sorte(212) * 4.99) : [1, 3, 4, 4, 2][Math.floor(sorte(212) * 4.99)], H = encostado(o, qual, vx, ch, sem); if (H) { q = sai(vx, -0.4); C.corpo(q[0], q[1], s < 2 ? H[0] : H[1], s < 2 ? H[1] : H[0], ch, H[2]); } }
      }
    }
    K.semTransformar(o);
    return o.p.length ? K.geometria(o) : null;
  }

  // Muro baixo de quintal, em lances de 4 m: 0 rebocado, 1 caído, 2 com o tijolo à mostra, 3 com cobogó em cima.
  Malhas.kit.feitoDe(5.5, [0xa79d88, 0x8b816d]);
  Malhas.regUrbana('muro', 4, function (o, v, L) {
    var k = Malhas.kit, C = 0xa79d88, D = 0x8b816d, i, j, s, ac = k.acaso, bl = k.cl, fo = k.folha; o.variacao = 0.02;
    if (L) { if (v === 1) { bl(o, -2.11, -0.6, -0.1, -1.1, 0.62, 0.1, C, 8 + 16 + 32); bl(o, 1.2, -0.6, -0.1, 2.02, 0.5, 0.1, C, 8 + 16 + 32); } else bl(o, -2.11, -0.6, -0.1, 2.02, 1.16, 0.1, C, 8 + 16 + 32); return; }
    bl(o, -2.11, -0.6, -0.12, -1.87, v === 1 ? 0.7 : 1.22, 0.12, D, 63 - 8); if (v !== 1) bl(o, -2.15, 1.22, -0.16, -1.83, 1.3, 0.16, 0xb9b19d, 63);
    if (v === 1) {
      bl(o, -1.87, -0.6, -0.08, -1.1, 0.62, 0.08, C, 63 - 8); bl(o, -1.1, -0.6, -0.08, 1.2, 0.2, 0.08, 0x8f7c69, 4 + 16 + 32); bl(o, 1.2, -0.6, -0.08, 2.02, 0.5, 0.08, C, 63 - 8);
      for (i = 0; i < 13; i++) { var x0 = -1.2 + ac(i * 3) * 2.6, z0 = (i % 2 ? 1 : -1) * (0.18 + ac(i) * 0.5); k.transformar(o, x0, 0.02, z0, ac(i * 5) * 0.4, ac(i * 7) * 3, (ac(i * 9) - 0.5) * 0.5); bl(o, -0.12, 0, -0.055, 0.12, 0.09, 0.055, [0x8a5a45, 0x7d5341, 0x9a8f7b][i % 3], 63 - 4); k.semTransformar(o); }
      return;
    }
    var h = v === 3 ? 0.78 : 1.1; bl(o, -1.87, -0.6, -0.08, 2.02, h, 0.08, C, 8 + 16 + 32);
    if (v === 3) { bl(o, -1.87, 1.08, -0.08, 2.02, 1.16, 0.08, 0xb9b19d, 4 + 8 + 16 + 32); { for (i = 0; i < 9; i++) bl(o, -1.87 + i * 0.47, h, -0.06, -1.8 + i * 0.47, 1.08, 0.06, D, 1 + 2 + 16 + 32); bl(o, -1.87, 0.91, -0.045, 2.02, 0.95, 0.045, D, 4 + 8 + 16 + 32); } }
    else bl(o, -1.87, 1.1, -0.12, 2.02, 1.16, 0.12, 0xb9b19d, 4 + 8 + 16 + 32);
    for (s = -1; s <= 1; s += 2) {
      for (i = 0; i < 4; i++) { var x = -1.7 + i * 0.95 + ac(i * 3 + s + v) * 0.3, y0 = h - 0.25 - ac(i + v * 7) * 0.55, w = 0.05 + ac(i * 5 + s) * 0.1; fo(o, [x + w * 0.2, y0, s * 0.0815, x + w * 0.8, y0, s * 0.0815, x + w, h, s * 0.0815, x, h, s * 0.0815], 0x7a7263, 0, 0, s); }
      if (v === 2) for (j = 0; j < 6; j++) { var a = -0.9 + (s > 0 ? 0.5 : 0) + ac(j + 3 * s) * 0.2, n = 3 + (j > 0 && j < 5 ? 1 : 0); fo(o, [a - 0.02, 0.18 + j * 0.115, s * 0.082, a + n * 0.235 + 0.02, 0.18 + j * 0.115, s * 0.082, a + n * 0.235 + 0.02, 0.298 + j * 0.115, s * 0.082, a - 0.02, 0.298 + j * 0.115, s * 0.082], 0x5d5348, 0, 0, s); for (i = 0; i < n; i++) fo(o, [a + i * 0.235, 0.19 + j * 0.115, s * 0.086, a + i * 0.235 + 0.22, 0.19 + j * 0.115, s * 0.086, a + i * 0.235 + 0.22, 0.285 + j * 0.115, s * 0.086, a + i * 0.235, 0.285 + j * 0.115, s * 0.086], [0x94604a, 0x86543f, 0xa06c53][(i + j * 2) % 3], 0, 0, s); }
    }
  }, { tom: 0.16, escala: 1.1, umido: 0.55, corUmida: 0x4f523a, forcaUmida: 0.7, oc: 0.35, forca: 0.6, chao: true }, null, 1);
  Jogador.registrarInteracao(function (x, y, z) { return Construcoes.portaCaida(x, y, z); }); // a porta arrombada que se põe de volta
  return { lado: lado };
})();
